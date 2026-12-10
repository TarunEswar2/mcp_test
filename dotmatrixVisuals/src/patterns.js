// Presets and ripples. No drawing here, so it can be tested without a browser.
// Everything you see is worked out in the shader (renderer.js).

export const MATRIX = {
  cell: 100 / 16, // pixels from one dot to the next
  dot: 0.61, // biggest dot, as a share of the cell
  smallest: 0.02, // dimmest dot, as a share of the biggest
  charDots: 2, // each code character covers 2 x 2 dots
};

// Character sets, faintest first. ASCII uses them in order; Code picks at random.
export const SETS = {
  Classic: ".:-=+*#%8@",
  Code: "{}[]()<>;=/\\_+*&|!?01",
  Hex: "0123456789ABCDEF",
  Binary: "01",
  Bubbles: ".oO0@",
  Rain: ".:|!I#",
  Blocks: "░▒▓█",
};

// Three colours each. "Neon" is what the page starts with.
export const PALETTES = {
  Neon: ["#00e5ff", "#b46bff", "#ff4fd8"],
  Sunset: ["#ffd166", "#ff7a59", "#a45cff"],
  Ocean: ["#7dffcf", "#29b6f6", "#5a6dff"],
  Terminal: ["#c8ffc8", "#35e06a", "#12a65a"],
};

// The three textures. The shader knows them by their position in this list.
export const KINDS = ["dots", "ascii", "code"];
// How much of the screen each texture gets (they add up to 1). `mix` is how much of
// each one was asked for, 0 to 100; the main texture gets whatever is left over.
export function shares(main, mix) {
  const asked = KINDS.map((kind, i) => (kind === main ? 0 : mix[i] / 100));
  const total = asked.reduce((a, b) => a + b);
  return asked.map((v, i) => (KINDS[i] === main ? Math.max(0, 1 - total) : v / Math.max(1, total)));
}

// "0ff", "#00FFFF" -> "#00ffff". Anything that isn't a hex colour -> null.
export function hexColour(text) {
  const found = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!found) return null;
  const digits = found[1].length === 3 ? found[1].replace(/./g, "$&$&") : found[1];
  return "#" + digits.toLowerCase();
}

export const characters = (text) => {
  const set = Array.from(text.replace(/\s/g, ""));
  return set.length ? set : ["0", "1"];
};

// ---------- Ripples ----------
export const MOST_DROPS = 30; // the shader has room for exactly this many
export const drops = []; // { x, y (pixels), at (seconds), layer (null = every ripple layer) }
export function drop(x, y, at, layer = null) {
  drops.push({ x, y, at, layer });
  if (drops.length > MOST_DROPS) drops.shift();
}
