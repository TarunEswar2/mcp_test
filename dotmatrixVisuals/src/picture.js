// Reads a GIF, picture or video into something the matrix can show. loadMedia() gives
// { width, height, at() -> the frame to show now, close() }.

const LARGEST = 384; // pixels along the long side: the matrix has fewer dots than that
// shortcut: all frames are decoded up front and long GIFs are cut here; decode as it plays if that bites
const MOST_FRAMES = 300;

// Draws a decoded image into a small canvas of its own.
function shrink(source, width, height) {
  const scale = Math.min(1, LARGEST / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function loadMedia(file) {
  return file.type.startsWith("video/") ? loadVideo(file) : loadImage(file);
}

// Videos play muted on a loop; the browser does the frame timing.
async function loadVideo(file) {
  const url = URL.createObjectURL(file);
  const video = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, src: url });
  const close = () => {
    video.pause();
    video.removeAttribute("src");
    URL.revokeObjectURL(url);
  };
  try {
    await new Promise((resolve, reject) => {
      video.onloadeddata = resolve;
      video.onerror = () => reject(new Error("This browser can't play that video."));
    });
    await video.play();
  } catch (error) {
    close();
    throw error;
  }
  return { width: video.videoWidth, height: video.videoHeight, at: () => video, close };
}

async function loadImage(file) {
  const frames = []; // { image, seconds }
  if (globalThis.ImageDecoder && (await ImageDecoder.isTypeSupported(file.type))) {
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
    await decoder.completed;
    await decoder.tracks.ready;
    const count = Math.min(MOST_FRAMES, decoder.tracks.selectedTrack.frameCount);
    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      // GIFs often say 0 for "as fast as possible"; browsers show those for a tenth of a second.
      const seconds = (image.duration ?? 0) / 1e6;
      frames.push({ image: shrink(image, image.displayWidth, image.displayHeight), seconds: seconds > 0.01 ? seconds : 0.1 });
      image.close();
    }
    decoder.close();
  } else {
    // Older browsers: just the first frame.
    const image = await createImageBitmap(file);
    frames.push({ image: shrink(image, image.width, image.height), seconds: 1 });
  }
  const started = performance.now();
  return {
    width: frames[0].image.width,
    height: frames[0].image.height,
    at: () => frames[frameAt(frames, Math.max(0, performance.now() - started) / 1000)].image,
    close() {},
  };
}

// Which frame shows this many seconds after the start. Loops forever.
export function frameAt(frames, seconds) {
  let left = seconds % frames.reduce((total, f) => total + f.seconds, 0);
  const i = frames.findIndex((f) => (left -= f.seconds) < 0);
  return i < 0 ? 0 : i;
}
