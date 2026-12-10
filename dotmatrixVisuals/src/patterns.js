// What happens over time: ripples and glitch patches. No drawing here, so it can
// be tested without a browser. The water's maths lives in the shader (renderer.js).

export const MATRIX = {
  cell: 100 / 16, // pixels from one dot to the next
  dot: 0.61, // biggest dot, as a share of the cell
  smallest: 0.02, // dimmest dot, as a share of the biggest
  charDots: 2, // each corrupt-code character covers 2 x 2 dots
};

export const STYLES = {
  Code: "{}[]()<>;=/\\_+*&|!?01",
  Hex: "0123456789ABCDEF",
  Binary: "01",
  Symbols: "#@$%&*+=-:.",
  Blocks: "░▒▓█▌▐▀▄",
};

// Sets for the ASCII look, faintest first.
export const RAMPS = {
  Classic: ".:-=+*#%8@",
  Bubbles: ".oO0@",
  Rain: ".:|!I#",
  Binary: "01",
  Blocks: "░▒▓█",
};

// The three looks. The shader knows them by their position in this list.
export const LOOKS = ["ascii", "dots", "code"];
// Which looks a glitch patch may turn into: the one asked for, or else both of the others.
export const glitchLooks = (look, into) => {
  const others = LOOKS.filter((l) => l !== look);
  return others.includes(into) ? [into] : others;
};

export const characters = (text) => {
  const set = Array.from(text.replace(/\s/g, ""));
  return set.length ? set : ["0", "1"];
};

// ---------- Ripples ----------
export const MOST_DROPS = 30; // the shader has room for exactly this many
export const drops = []; // { x, y (pixels), at (seconds) }
export function drop(x, y, at) {
  drops.push({ x, y, at });
  if (drops.length > MOST_DROPS) drops.shift();
}

// ---------- Glitch patches ----------
export const MOST_BLOCKS = 30; // at 100% amount
export const blocks = [];

// A random number from 0 to 1 that is always the same for the same inputs.
export const hash = (a, b, c) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const newBlock = (born, w, h) => ({
  x: Math.random() * w, y: Math.random() * h,
  wide: 0.4 + Math.random(), tall: 0.4 + Math.random(), // each patch differs from the slider size
  born, life: 1.5 + Math.random() * 3, seed: Math.random() * 1000,
  pick: Math.random(), // which of the other looks it shows
});
// Keeps exactly `want` patches alive, replacing each one when its time is up.
export function keepBlocks(now, want, w, h) {
  if (blocks.length > want) blocks.length = want;
  for (let i = 0; i < blocks.length; i++) if (now - blocks[i].born >= blocks[i].life) blocks[i] = newBlock(now, w, h);
  while (blocks.length < want) blocks.push(newBlock(now - Math.random() * 0.5, w, h)); // staggered, so they don't blink together
}

// How far one cell has turned into the patch's look (0 = not at all, 1 = fully). `strength` is how
// strong the patch is there; `order` (0 to 1) is random per dot, so they change one by one.
export const morph = (strength, order) => Math.max(0, Math.min(1, (strength - order * 0.6) / 0.3));

// Fills `map` for the graphics card, three bytes per character cell: how far a glitch
// has taken it over (0 to 255), which code character it would show, and the glitch's look.
export function fillCodeMap(map, now, o, across, down, count) {
  const n = MATRIX.charDots;
  const choices = glitchLooks(o.look, o.into);
  // Each character changes on its own beat, so they never switch all at once.
  const character = (x, y, seed) => {
    const beat = o.scramble ? Math.floor(now * o.scramble + hash(seed, x, y)) : 0;
    return Math.floor(hash(seed + x, y, beat) * count);
  };
  for (let y = 0; y < down; y++)
    for (let x = 0; x < across; x++) map.set([0, character(x, y, 7), 0], (y * across + x) * 3);
  for (const b of blocks) {
    const age = now - b.born;
    const fade = Math.max(0, Math.min(1, age / 0.6, (b.life - age) / 0.6)); // dissolves in, then back out
    const look = LOOKS.indexOf(choices[Math.floor(b.pick * choices.length)]);
    const x0 = Math.floor(b.x / MATRIX.cell / n), y0 = Math.floor(b.y / MATRIX.cell / n);
    const lines = Math.max(1, Math.round((o.codeTall * b.tall) / n));
    for (let line = 0; line < lines; line++) {
      // Ragged right edge, like lines of code.
      const length = Math.max(1, Math.round(((o.codeWide * b.wide) / n) * (0.4 + 0.6 * hash(b.seed, line, 1))));
      for (let i = 0; i < length; i++) {
        const x = x0 + i, y = y0 + line;
        if (x >= across || y >= down) continue;
        // Weaker towards the edges, so a patch blends into the water around it.
        const edge = Math.min(i + 1, length - i, line + 1, lines - line);
        const amount = Math.round(255 * morph(fade * Math.min(1, 0.45 + edge * 0.2), hash(x, y, b.seed)));
        const at = (y * across + x) * 3;
        if (amount > map[at]) map.set([amount, character(x, y, b.seed), look], at);
      }
    }
  }
}
