// Connects the panels, the mouse and the clock to the renderer.
import { MATRIX, SETS, PALETTES, characters, drops, drop, KINDS, shares, hexColour } from "./patterns.js";
import { createRenderer } from "./renderer.js";
import { loadMedia } from "./picture.js";
import { layerPanel } from "./layerPanel.js";
import { TYPES, visible } from "./layers.js";

const $ = (id) => document.getElementById(id);
for (const name of [...Object.keys(SETS), "Custom"]) $("set").add(new Option(name));
for (const name of [...Object.keys(PALETTES), "Custom"]) $("palette").add(new Option(name));
const COLOURS = ["colour1", "colour2", "colour3"];
const colour = {}; // the last complete hex code typed in each field

// ---------- Settings ----------
const SAVED = "dotmatrix";
const fields = [...document.querySelectorAll(".panel input:not([type=file]), .panel select:not(.target)")];
const read = () => Object.fromEntries(fields.map((i) => [i.id, i.type === "range" ? Number(i.value) : i.value]));
// The settings a layer can have of its own: texture on the right, colour on the left.
const OWN = {
  matrix: ["look", "mixDots", "mixAscii", "mixCode"],
  paint: ["tint", "colour1", "colour2", "colour3", "tintAngle", "cover"],
};
const groupOf = (id) => (id === "palette" ? "paint" : Object.keys(OWN).find((group) => OWN[group].includes(id)));
const pick = (from, keys) => Object.fromEntries(keys.map((key) => [key, from[key]]));
let view; // what the panels show right now
let o; // the whole screen's settings
let target = null; // the layer being edited, or null for the whole screen

function apply() {
  // The menu always names whatever is in the box.
  $("set").value = Object.keys(SETS).find((name) => SETS[name] === $("chars").value) ?? "Custom";
  // While a code is half typed, keep showing the last complete one.
  for (const id of COLOURS) {
    const hex = hexColour($(id).value);
    colour[id] = hex ?? colour[id] ?? $(id).defaultValue;
    $(id).style.borderLeftColor = colour[id];
    $(id).setAttribute("aria-invalid", !hex);
  }
  $("palette").value = Object.keys(PALETTES).find((name) => PALETTES[name].every((c, i) => c === colour[COLOURS[i]])) ?? "Custom";
  view = { ...read(), ...colour };
  const several = view.tint === "gradient" || view.tint === "patches";
  $("palette").parentElement.hidden = $("colour2").parentElement.hidden = $("colour3").parentElement.hidden = !several;
  $("colour1").parentElement.hidden = view.tint === "white" || view.tint === "picture";
  $("tintAngle").parentElement.hidden = view.tint !== "gradient";
  $("cover").parentElement.hidden = view.tint !== "patches";
  for (const id of ["file", "picSize"]) $(id).parentElement.hidden = view.tint !== "picture";
  $("picNote").hidden = view.tint !== "picture";
  // The main texture needs no slider of its own.
  ["mixDots", "mixAscii", "mixCode"].forEach((id, i) => ($(id).parentElement.hidden = KINDS[i] === view.look));
  for (const i of fields) if (i.type === "range") i.nextElementSibling.textContent = i.value + (i.dataset.unit || "");
}
function save() {
  try { localStorage.setItem(SAVED, JSON.stringify(o)); } catch {} // some previews block storage
}
try {
  const saved = JSON.parse(localStorage.getItem(SAVED));
  for (const i of fields) {
    const v = saved?.[i.id];
    if (i.type === "range" ? Number.isFinite(v) : typeof v === "string") i.value = v;
  }
} catch {}
// The file itself isn't remembered, so don't start on an empty picture.
if ($("tint").value === "picture") $("tint").value = $("tint").querySelector("[selected]").value;
apply();
o = { ...view };

// Fills both side panels with a layer's settings, or the whole screen's.
function edit(layer) {
  target = layer;
  for (const [group, keys] of Object.entries(OWN))
    for (const key of keys) {
      const value = (target?.[group] ?? o)[key];
      $(key).value = value;
      if (COLOURS.includes(key)) colour[key] = value;
    }
  apply();
  showTargets();
}
function showTargets() {
  const { layers } = stack;
  for (const menu of document.querySelectorAll(".target")) {
    const choices = layers.map((l, i) => new Option(`${i + 1}. ${TYPES[l.type].name}`, i)).reverse();
    menu.replaceChildren(new Option("Whole screen", ""), ...choices);
    menu.value = target ? layers.indexOf(target) : "";
  }
  $("matrixFollow").hidden = !target?.matrix;
  $("colourFollow").hidden = !target?.paint;
}
function changed(id) {
  apply();
  const group = groupOf(id);
  if (target && group) {
    target[group] = pick(view, OWN[group]);
    showTargets();
  } else {
    // Anything a layer can't own is always the screen's.
    o = { ...view, ...(target ? pick(o, Object.values(OWN).flat()) : {}) };
    save();
  }
}

function onInput(event) {
  if (event.target.classList.contains("target")) return edit(stack.layers[event.target.value || -1] ?? null);
  // Picking a set fills in its characters; typing your own switches the menu to Custom.
  if (event.target.id === "set") {
    if (SETS[event.target.value]) $("chars").value = SETS[event.target.value];
    else return $("chars").select(); // Custom: ready to type your own
  }
  if (event.target.id === "palette") PALETTES[event.target.value]?.forEach((c, i) => ($(COLOURS[i]).value = c));
  changed(event.target.id);
}
for (const id of ["debug", "colours"]) $(id).addEventListener("input", onInput);
// Leaving a colour field tidies it up ("0ff" becomes "#00ffff").
$("colours").addEventListener("change", (event) => {
  if (COLOURS.includes(event.target.id)) event.target.value = colour[event.target.id];
});
for (const [id, group] of [["matrixFollow", "matrix"], ["colourFollow", "paint"]])
  $(id).addEventListener("click", () => {
    target[group] = null;
    edit(target);
  });
// "Reset to default" resets all the panels. Values change just after this event.
$("debug").addEventListener("reset", () => {
  $("colours").reset();
  stack.reset();
  setTimeout(() => {
    apply();
    o = { ...view };
    save();
    showTargets();
  });
});

// ---------- The stack of patterns ----------
// Built after the settings above are read, so its controls stay separate from them.
// So layers can be told apart, each one added on top of another gets its own colour.
// "Same as whole screen" in the Colour panel undoes it.
const LAYER_COLOURS = ["#ff4fd8", "#ffd166", "#7dff8a", "#ff7a59", "#b46bff", "#ffffff", "#00e5ff"];
let coloured = 0;
const stack = layerPanel($("layers"), $("addLayer"), {
  add: (layer) => {
    if (stack.layers.length > 1) layer.paint = { ...pick(o, OWN.paint), tint: "one", colour1: LAYER_COLOURS[coloured++ % LAYER_COLOURS.length] };
  },
  select: edit,
  change: () => edit(stack.layers.includes(target) ? target : null),
});
showTargets();
$("patternForm").addEventListener("submit", (event) => event.preventDefault());
// Both right-hand panels open into the same space, so opening one closes the other.
for (const [id, other] of [["matrixPanel", "patternPanel"], ["patternPanel", "matrixPanel"]])
  $(id).addEventListener("toggle", (event) => {
    if (event.target === $(id) && $(id).open) $(other).open = false;
  });

// ---------- Clicking and dragging ----------
const canvas = $("screen");
const clock = () => performance.now() / 1000;
const SPACING = 36; // pixels between ripples while dragging
const trails = new Map(); // pointer id -> where its last ripple was dropped
// Clicks go to the ripple layer being edited, or to all of them.
const clicked = () => (target?.type === "ripples" ? target : null);

canvas.addEventListener("pointerdown", (event) => {
  try { canvas.setPointerCapture(event.pointerId); } catch {} // fails only for made-up events
  trails.set(event.pointerId, { x: event.clientX, y: event.clientY });
  drop(event.clientX, event.clientY, clock(), clicked());
});
canvas.addEventListener("pointermove", (event) => {
  const last = trails.get(event.pointerId);
  if (!last) return;
  const dx = event.clientX - last.x, dy = event.clientY - last.y;
  const steps = Math.floor(Math.hypot(dx, dy) / SPACING); // fill in along the path, so a fast drag has no holes
  if (!steps) return;
  for (let i = 1; i <= steps; i++) drop(last.x + (dx * i) / steps, last.y + (dy * i) / steps, clock(), clicked());
  trails.set(event.pointerId, { x: event.clientX, y: event.clientY });
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => trails.delete(event.pointerId));

// ---------- A picture or video to colour the patterns ----------
let picture = null;
$("file").addEventListener("change", async () => {
  const file = $("file").files[0];
  if (!file) return;
  $("picNote").textContent = "Loading…";
  try {
    const media = await loadMedia(file);
    picture?.close();
    picture = media;
    $("picNote").textContent = "Its colours paint your patterns.";
  } catch {
    $("picNote").textContent = "Couldn't read that file. Try a GIF, MP4, WebM, PNG or JPEG.";
  }
});
// Dropping a file anywhere on the page makes it a pattern.
addEventListener("dragover", (event) => event.preventDefault());
addEventListener("drop", (event) => {
  event.preventDefault();
  const file = event.dataTransfer.files[0];
  if (!file) return;
  $("patternPanel").open = true;
  stack.addMedia(file);
});

// ---------- Every frame ----------
let renderer;
try {
  renderer = createRenderer(canvas);
} catch (error) {
  document.body.insertAdjacentText("afterbegin", `Couldn't start the visuals: ${error.message}`);
  throw error;
}

let last = clock();
let frames = 0, countedFrom = clock();
const wanted = () => shares(o.look, [o.mixDots, o.mixAscii, o.mixCode]);
let showing = wanted(); // eases towards what's wanted, so changes dissolve instead of jumping

function loop() {
  const now = clock();
  // Added up step by step, so changing the speed doesn't make the waves jump.
  const passed = Math.min(now - last, 0.1);
  const { layers } = stack;
  for (const layer of layers) if (layer.type !== "ripples") layer.phase += passed * (layer.speed ?? 0);
  showing = wanted().map((v, i) => showing[i] + Math.max(-passed, Math.min(passed, v - showing[i])));
  last = now;
  const width = canvas.clientWidth, height = canvas.clientHeight;

  // Each ripple layer's rain lands in random places, on average "Rain" times a second.
  const ripples = layers.filter((l) => l.type === "ripples");
  for (const layer of ripples) {
    if (!layer.rain || now < (layer.nextRain ?? 0)) continue;
    drop(Math.random() * width, Math.random() * height, now, layer);
    layer.nextRain = now + (0.5 + Math.random()) / layer.rain; // uneven gaps, so it doesn't tick like a clock
  }
  // Clear away ripples that have faded, or whose layer is gone.
  const longest = Math.max(0, ...ripples.map((l) => l.lasts));
  for (let i = drops.length - 1; i >= 0; i--) {
    const { layer, at } = drops[i];
    if ((layer && !ripples.includes(layer)) || now - at >= (layer?.lasts ?? longest)) drops.splice(i, 1);
  }

  const cell = MATRIX.cell;
  const cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
  const origin = { x: (width - cell * cols) / 2, y: (height - cell * rows) / 2 };

  const set = characters(o.chars);
  renderer.setCharacters(set);

  // Where an image goes: scaled to fit or fill the screen, centred unless moved.
  const place = (media, size, fit, across = 0, down = 0) => {
    const scale = (size / 100) * fit(width / media.width, height / media.height);
    const w = media.width * scale, h = media.height * scale;
    return [(width * (1 + across / 100) - w) / 2, (height * (1 + down / 100) - h) / 2, w, h];
  };
  let pictureBox = null, shapeBox = null;
  if (picture && (o.tint === "picture" || layers.some((l) => l.paint?.tint === "picture"))) {
    renderer.setPicture(picture.at());
    pictureBox = place(picture, o.picSize, Math.max); // a colour layer should fill the screen
  }
  const shape = layers.find((l) => l.media);
  if (shape) {
    renderer.setShape(shape.media.at());
    shapeBox = place(shape.media, shape.size, Math.min, shape.across, shape.down); // a shape should be seen whole
  }

  const drawn = visible(layers);

  renderer.draw({
    pictureBox, shapeBox,
    width, height, origin,
    layers: drawn,
    time: now,
    dpr: devicePixelRatio || 1,
    settings: o,
    count: set.length,
    shares: showing,
    drops: drops.filter((d) => !d.layer || drawn.includes(d.layer)).map((d) => ({
      x: (d.x - origin.x) / cell - 0.5,
      y: (d.y - origin.y) / cell - 0.5,
      age: now - d.at,
      layer: d.layer ? drawn.indexOf(d.layer) : -1,
    })),
  });

  frames++;
  if (now - countedFrom >= 0.5) {
    $("fps").textContent = `${Math.round(frames / (now - countedFrom))} frames a second`;
    frames = 0;
    countedFrom = now;
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
