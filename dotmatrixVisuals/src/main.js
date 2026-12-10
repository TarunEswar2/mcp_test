// Connects the debug panel, the mouse and the clock to the renderer.
import { MATRIX, SETS, PALETTES, characters, drops, drop, KINDS, shares, hexColour } from "./patterns.js";
import { createRenderer } from "./renderer.js";
import { loadPicture, frameAt } from "./picture.js";

const $ = (id) => document.getElementById(id);
for (const name of [...Object.keys(SETS), "Custom"]) $("set").add(new Option(name));
for (const name of [...Object.keys(PALETTES), "Custom"]) $("palette").add(new Option(name));
const COLOURS = ["colour1", "colour2", "colour3"];
const colour = {}; // the last complete hex code typed in each field

// ---------- Settings ----------
const SAVED = "dotmatrix";
const fields = [...document.querySelectorAll(".panel input:not([type=file]), .panel select")];
const read = () => Object.fromEntries(fields.map((i) => [i.id, i.type === "range" ? Number(i.value) : i.value]));
let o;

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
  o = { ...read(), ...colour };
  const several = o.tint === "gradient" || o.tint === "patches";
  $("palette").parentElement.hidden = $("colour2").parentElement.hidden = $("colour3").parentElement.hidden = !several;
  $("colour1").parentElement.hidden = o.tint === "white";
  $("tintAngle").parentElement.hidden = o.tint !== "gradient";
  $("cover").parentElement.hidden = o.tint !== "patches";
  for (const id of ["ballSize", "ballWaves", "ballSpeed", "behind"]) $(id).parentElement.hidden = o.ball === "off";
  // Only show settings that change something. The main texture needs no slider of its own.
  const mix = [o.mixDots, o.mixAscii, o.mixCode];
  ["mixDots", "mixAscii", "mixCode"].forEach((id, i) => ($(id).parentElement.hidden = KINDS[i] === o.look));
  const [, ascii, code] = shares(o.look, mix);
  for (const id of ["set", "chars"]) $(id).parentElement.hidden = !ascii && !code;
  $("scramble").parentElement.hidden = !code;
  $("patch").parentElement.hidden = shares(o.look, mix)[KINDS.indexOf(o.look)] === 1; // no mix, no patches
  if (o.tint === "patches") $("patch").parentElement.hidden = false; // it sizes the colours too
  for (const i of fields) if (i.type === "range") i.nextElementSibling.textContent = i.value + (i.dataset.unit || "");
}
function changed() {
  apply();
  try { localStorage.setItem(SAVED, JSON.stringify(o)); } catch {} // some previews block storage
}
try {
  const saved = JSON.parse(localStorage.getItem(SAVED));
  for (const i of fields) {
    const v = saved?.[i.id];
    if (i.type === "range" ? Number.isFinite(v) : typeof v === "string") i.value = v;
  }
} catch {}
apply();

function onInput(event) {
  // Picking a set fills in its characters; typing your own switches the menu to Custom.
  if (event.target.id === "set") {
    if (SETS[event.target.value]) $("chars").value = SETS[event.target.value];
    else return $("chars").select(); // Custom: ready to type your own
  }
  if (event.target.id === "palette") PALETTES[event.target.value]?.forEach((c, i) => ($(COLOURS[i]).value = c));
  changed();
}
for (const id of ["debug", "colours", "sphere", "pictureForm"]) $(id).addEventListener("input", onInput);
// Leaving a colour field tidies it up ("0ff" becomes "#00ffff").
$("colours").addEventListener("change", (event) => {
  if (COLOURS.includes(event.target.id)) event.target.value = colour[event.target.id];
});
// "Reset to default" resets all the panels. Values change just after this event.
$("debug").addEventListener("reset", () => {
  $("colours").reset();
  $("sphere").reset();
  $("pictureForm").reset();
  setTimeout(changed);
});

// ---------- Clicking and dragging ----------
const canvas = $("screen");
const clock = () => performance.now() / 1000;
const SPACING = 36; // pixels between ripples while dragging
const trails = new Map(); // pointer id -> where its last ripple was dropped

canvas.addEventListener("pointerdown", (event) => {
  try { canvas.setPointerCapture(event.pointerId); } catch {} // fails only for made-up events
  trails.set(event.pointerId, { x: event.clientX, y: event.clientY });
  drop(event.clientX, event.clientY, clock());
});
canvas.addEventListener("pointermove", (event) => {
  const last = trails.get(event.pointerId);
  if (!last) return;
  const dx = event.clientX - last.x, dy = event.clientY - last.y;
  const steps = Math.floor(Math.hypot(dx, dy) / SPACING); // fill in along the path, so a fast drag has no holes
  if (!steps) return;
  for (let i = 1; i <= steps; i++) drop(last.x + (dx * i) / steps, last.y + (dy * i) / steps, clock());
  trails.set(event.pointerId, { x: event.clientX, y: event.clientY });
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => trails.delete(event.pointerId));

// ---------- A picture or GIF ----------
let picture = null; // { frames, width, height, started }
async function usePicture(file) {
  if (!file) return;
  $("picNote").textContent = "Loading…";
  try {
    picture = { ...(await loadPicture(file)), started: clock() };
    $("picNote").textContent = picture.frames.length > 1 ? `Playing ${picture.frames.length} frames.` : "Showing a still picture.";
  } catch {
    $("picNote").textContent = "Couldn't read that file. Try a GIF, PNG or JPEG.";
    $("picturePanel").open = true;
  }
}
$("file").addEventListener("change", () => usePicture($("file").files[0]));
$("removePicture").addEventListener("click", () => {
  picture = null;
  $("file").value = "";
  $("picNote").textContent = "Or drag a file onto the screen.";
});
// Dropping a file anywhere on the page works too.
addEventListener("dragover", (event) => event.preventDefault());
addEventListener("drop", (event) => {
  event.preventDefault();
  usePicture(event.dataTransfer.files[0]);
});

// ---------- Every frame ----------
let renderer;
try {
  renderer = createRenderer(canvas);
} catch (error) {
  document.body.insertAdjacentText("afterbegin", `Couldn't start the visuals: ${error.message}`);
  throw error;
}

let travelled = 0, last = clock(), nextRain = 0;
let frames = 0, countedFrom = clock();
let ballPhase = 0; // how many waves have passed over the sphere
const wanted = () => shares(o.look, [o.mixDots, o.mixAscii, o.mixCode]);
let showing = wanted(); // eases towards what's wanted, so changes dissolve instead of jumping

function loop() {
  const now = clock();
  // Added up step by step, so changing the speed doesn't make the waves jump.
  const passed = Math.min(now - last, 0.1);
  travelled += passed * o.flowSpeed;
  ballPhase += passed * o.ballSpeed;
  showing = wanted().map((v, i) => showing[i] + Math.max(-passed, Math.min(passed, v - showing[i])));
  last = now;
  const width = canvas.clientWidth, height = canvas.clientHeight;

  // Rain lands in random places, on average "Rain" times a second.
  if (o.rain && now >= nextRain) {
    drop(Math.random() * width, Math.random() * height, now);
    nextRain = now + (0.5 + Math.random()) / o.rain; // uneven gaps, so it doesn't tick like a clock
  }
  while (drops.length && now - drops[0].at >= o.lasts) drops.shift();

  const cell = MATRIX.cell;
  const cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
  const origin = { x: (width - cell * cols) / 2, y: (height - cell * rows) / 2 };

  const set = characters(o.chars);
  renderer.setCharacters(set);

  let pictureBox = null; // centred, as big as fits
  if (picture) {
    renderer.setPicture(picture.frames[frameAt(picture.frames, Math.max(0, now - picture.started))].image);
    const scale = (o.picSize / 100) * Math.min(width / picture.width, height / picture.height);
    const w = picture.width * scale, h = picture.height * scale;
    pictureBox = [(width - w) / 2, (height - h) / 2, w, h];
  }

  renderer.draw({
    pictureBox,
    width, height, origin, travelled, ballPhase,
    time: now,
    dpr: devicePixelRatio || 1,
    settings: o,
    count: set.length,
    shares: showing,
    drops: drops.map((d) => ({ x: (d.x - origin.x) / cell - 0.5, y: (d.y - origin.y) / cell - 0.5, age: now - d.at })),
  });

  frames++;
  if (now - countedFrom >= 0.5) {
    $("fps").textContent = `${Math.round(frames / (now - countedFrom))} frames a second`;
    frames = 0;
    countedFrom = now;
  }
  requestAnimationFrame(loop);
}

drop(innerWidth / 2, innerHeight / 2, clock()); // one to start, so the screen isn't blank
requestAnimationFrame(loop);
