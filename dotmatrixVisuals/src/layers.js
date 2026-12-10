// The patterns that can be stacked on the matrix. To add a new kind: describe it in TYPES,
// pack its settings in pack(), and draw it in the shader's patterns() (renderer.js).

import { shares } from "./patterns.js";

export const MOST_LAYERS = 8; // the shader has room for this many

const range = (key, label, min, max, value, step = 1, unit = "") => ({ key, label, min, max, value, step, unit });
const strength = (value) => range("strength", "Strength", 0, 100, value, 5, "%");
const SHAPES = ["rings", "spiral", "wobble", "pulse"];
const SOLIDS = ["cube", "octahedron", "pyramid", "donut"];
const FUNCTIONS = ["sine", "cosine", "tangent"];
const CURVES = ["lissajous", "flower"];
const AXES = ["off", "on"];
const choice = (key, label, options, value = options[0]) => ({ key, label, options, value });
const speed = (value) => range("speed", "Speed", 0, 1.5, value, 0.1, "/s");
const size = (value) => range("size", "Size", 10, 100, value, 5, "%");
const across = range("across", "Left–right", -100, 100, 0, 5);
const down = range("down", "Up–down", -100, 100, 0, 5);

export const TYPES = {
  media: {
    name: "GIF or video",
    once: true,
    file: true, // gets a file picker; the bright parts of the picture become the pattern
    params: [
      strength(100),
      range("size", "Size", 10, 100, 90, 5, "%"),
      range("across", "Left–right", -100, 100, 0, 5),
      range("down", "Up–down", -100, 100, 0, 5),
    ],
  },
  sphere: {
    name: "Sphere",
    params: [
      strength(100),
      { key: "shape", label: "Shape", options: SHAPES, value: "rings" },
      range("size", "Size", 10, 100, 70, 5, "%"),
      range("waves", "Waves", 1, 12, 5),
      range("speed", "Speed", 0, 1.5, 0.4, 0.1, "/s"),
      range("across", "Left–right", -100, 100, 0, 5),
      range("down", "Up–down", -100, 100, 0, 5),
    ],
  },
  waves: {
    name: "Flowing waves",
    params: [
      strength(50),
      range("width", "Width", 8, 120, 48, 2),
      range("speed", "Speed", 0, 1.5, 0.3, 0.1, "/s"),
      range("angle", "Direction", 0, 360, 30, 5, "°"),
    ],
  },
  solid: {
    name: "3D shape",
    params: [strength(100), choice("shape", "Shape", SOLIDS), size(55), speed(0.4), across, down],
  },
  graph: {
    name: "Graph (sin, cos, tan)",
    params: [
      strength(100),
      choice("wave", "Function", FUNCTIONS),
      range("wavelength", "Wavelength", 20, 200, 80, 5),
      range("height", "Height", 5, 100, 50, 5, "%"),
      range("thickness", "Thickness", 1, 8, 3),
      choice("axes", "Axes", AXES, "on"),
      speed(0.4),
    ],
  },
  curve: {
    name: "Curve",
    params: [strength(100), choice("curve", "Shape", CURVES), range("a", "Loops A", 1, 5, 3), range("b", "Loops B", 1, 5, 2), size(70), speed(0.3)],
  },
  bars: {
    name: "Bar chart",
    params: [strength(80), range("width", "Bar width", 3, 20, 8), range("height", "Height", 10, 100, 60, 5, "%"), speed(0.5)],
  },
  plasma: {
    name: "Plasma",
    params: [strength(60), range("scale", "Size", 8, 80, 28, 2), range("bands", "Bands", 0.5, 2, 1, 0.1), speed(0.5)],
  },
  tunnel: {
    name: "Tunnel",
    params: [strength(80), range("spokes", "Spokes", 2, 12, 6), range("twist", "Twist", 0, 3, 1, 0.5), speed(0.5), across, down],
  },
  rain: {
    name: "Rain",
    params: [
      strength(100),
      range("width", "Column width", 1, 6, 2),
      range("tail", "Tail", 10, 100, 50, 5, "%"),
      range("spacing", "Spacing", 30, 150, 70, 5),
      speed(0.5),
    ],
  },
  ripples: {
    name: "Ripples",
    params: [
      strength(100),
      range("wavelength", "Wavelength", 6, 48, 14),
      range("speed", "Speed", 0.3, 2.5, 1.5, 0.1, "/s"),
      range("rings", "Rings", 1, 8, 3),
      range("lasts", "Lasts", 1, 10, 4, 0.5, "s"),
      range("rain", "Rain", 0, 5, 1, 0.2, "/s"),
    ],
  },
};

export function newLayer(type, changes = {}) {
  const values = Object.fromEntries(TYPES[type].params.map((p) => [p.key, p.value]));
  // matrix and paint are the layer's own texture and colour; null means the whole screen's.
  return { type, matrix: null, paint: null, clip: false, ...values, ...changes, phase: 0 };
}

// What each kind sends the shader: its number, then up to five settings.
const SEND = {
  sphere: (l) => [1, SHAPES.indexOf(l.shape), l.size / 100, l.waves, l.across / 100, l.down / 100],
  waves: (l) => [2, l.width, (l.angle * Math.PI) / 180],
  ripples: (l) => [3, l.wavelength, l.speed, l.rings, l.lasts],
  media: () => [4], // its place on screen is passed separately
  solid: (l) => [5, SOLIDS.indexOf(l.shape), l.size / 100, 0, l.across / 100, l.down / 100],
  graph: (l) => [6, FUNCTIONS.indexOf(l.wave), l.wavelength, l.height / 100, l.thickness, AXES.indexOf(l.axes)],
  curve: (l) => [7, CURVES.indexOf(l.curve), l.a, l.b, l.size / 100],
  bars: (l) => [8, l.width, l.height / 100],
  plasma: (l) => [9, l.scale, l.bands],
  tunnel: (l) => [10, l.spokes, l.twist, 0, l.across / 100, l.down / 100],
  rain: (l) => [11, l.width, l.tail / 100, l.spacing],
};

// Eight numbers per layer for the shader: [kind, strength, a, b, c, d, e, phase]
export function pack(layers) {
  const data = new Float32Array(MOST_LAYERS * 8);
  layers.slice(0, MOST_LAYERS).forEach((l, i) => {
    const [kind, a = 0, b = 0, c = 0, d = 0, e = 0] = SEND[l.type](l);
    data.set([kind, l.strength / 100, a, b, c, d, e, l.phase], i * 8);
  });
  return data;
}

export const TINTS = ["white", "one", "gradient", "patches", "picture"];

// A clipped layer shows only inside the first unclipped layer above it (its mask).
// Returns that layer's position, or -1 if layer i isn't clipped.
export function maskOf(layers, i) {
  if (!layers[i].clip) return -1;
  let j = i + 1;
  while (layers[j]?.clip) j++;
  return j < layers.length ? j : -1;
}

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

// The layers to draw: not hidden, and (for media) with a file chosen. As in design
// tools, hiding a mask also hides whatever is clipped inside it.
export function visible(layers) {
  const on = (l) => !l.hidden && (l.type !== "media" || Boolean(l.media));
  return layers.filter((l, i) => {
    const mask = maskOf(layers, i);
    return on(l) && (mask < 0 || on(layers[mask]));
  });
}

// What the shader needs to know about each layer's look:
// shares: dots, ASCII, code, and 1 if the layer has its own mix.
// paint: colour mode (-1 = the screen's), gradient angle, patch coverage, its mask (-1 = none).
// colours: three per layer. masks: one bit for each layer that is a mask, so isn't drawn.
export function styles(all) {
  const layers = all.slice(0, MOST_LAYERS);
  const mixes = new Float32Array(MOST_LAYERS * 4), paint = new Float32Array(MOST_LAYERS * 4);
  const colours = new Float32Array(MOST_LAYERS * 9);
  let masks = 0;
  layers.forEach((l, i) => {
    const m = l.matrix, c = l.paint, mask = maskOf(layers, i);
    if (m) mixes.set([...shares(m.look, [m.mixDots, m.mixAscii, m.mixCode]), 1], i * 4);
    if (mask >= 0) masks |= 1 << mask;
    paint.set(c ? [TINTS.indexOf(c.tint), (c.tintAngle * Math.PI) / 180, c.cover / 100, mask] : [-1, 0, 0, mask], i * 4);
    if (c) colours.set([c.colour1, c.colour2, c.colour3].flatMap(rgb), i * 9);
  });
  return { shares: mixes, paint, colours, masks };
}
