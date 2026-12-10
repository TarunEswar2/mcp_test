// Turns a GIF (or any image) into a list of small frames the matrix can show.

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

export async function loadPicture(file) {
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
  return { frames, width: frames[0].image.width, height: frames[0].image.height };
}

// Which frame shows this many seconds after the start. Loops forever.
export function frameAt(frames, seconds) {
  let left = seconds % frames.reduce((total, f) => total + f.seconds, 0);
  const i = frames.findIndex((f) => (left -= f.seconds) < 0);
  return i < 0 ? 0 : i;
}
