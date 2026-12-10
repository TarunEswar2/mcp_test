// Connects the debug panel, the mouse and the clock to the renderer.
import { MATRIX, STYLES, RAMPS, MOST_BLOCKS, characters, glitchLooks, drops, drop, keepBlocks, fillCodeMap } from "./patterns.js";
import { createRenderer } from "./renderer.js";

const $ = (id) => document.getElementById(id);
for (const name of [...Object.keys(STYLES), "Custom"]) $("style").add(new Option(name));
for (const name of [...Object.keys(RAMPS), "Custom"]) $("ramps").add(new Option(name));

// ---------- Settings ----------
const SAVED = "dotmatrix";
const fields = [...document.querySelectorAll("#debug input, #debug select")];
const read = () => Object.fromEntries(fields.map((i) => [i.id, i.type === "range" ? Number(i.value) : i.value]));
let o;

function apply() {
  // A look can't glitch into itself.
  for (const option of $("into").options) option.hidden = option.disabled = option.value === $("look").value;
  if ($("into").value === $("look").value) $("into").value = "both";
  // The menu always names whatever is in the box.
  $("ramps").value = Object.keys(RAMPS).find((name) => RAMPS[name] === $("ramp").value) ?? "Custom";
  o = read();
  // Only show what the chosen look uses.
  $("ramps").parentElement.hidden = $("ramp").parentElement.hidden = o.look !== "ascii";
  $("codeGroup").hidden = o.look !== "code" && !glitchLooks(o.look, o.into).includes("code");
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

$("debug").addEventListener("input", (event) => {
  // Picking a style fills in its characters; typing your own switches to Custom.
  if (event.target.id === "style" && STYLES[event.target.value]) $("chars").value = STYLES[event.target.value];
  if (event.target.id === "ramps") {
    if (RAMPS[event.target.value]) $("ramp").value = RAMPS[event.target.value];
    else return $("ramp").select(); // Custom: ready to type your own
  }
  if (event.target.id === "chars") $("style").value = "Custom";
  changed();
});
$("debug").addEventListener("reset", () => setTimeout(changed)); // values change just after this event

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

// ---------- Every frame ----------
let renderer;
try {
  renderer = createRenderer(canvas);
} catch (error) {
  document.body.insertAdjacentText("afterbegin", `Couldn't start the visuals: ${error.message}`);
  throw error;
}

let codeMap = new Uint8Array(0);
let travelled = 0, last = clock(), nextRain = 0;
let frames = 0, countedFrom = clock();
let from = o.look, to = o.look, switched = 1; // for dissolving from one look to the next

function loop() {
  const now = clock();
  // Added up step by step, so changing the speed doesn't make the waves jump.
  const passed = Math.min(now - last, 0.1);
  travelled += passed * o.flowSpeed;
  if (o.look !== to) [from, to, switched] = [to, o.look, 0];
  switched = Math.min(1, switched + passed); // about a second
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

  const shades = characters(o.ramp), code = characters(o.chars);
  renderer.setCharacters([...shades, ...code]);
  const across = Math.max(1, Math.ceil(cols / MATRIX.charDots)), down = Math.max(1, Math.ceil(rows / MATRIX.charDots));
  if (codeMap.length !== across * down * 3) codeMap = new Uint8Array(across * down * 3);
  keepBlocks(now, Math.round((o.glitch / 100) * MOST_BLOCKS), width, height);
  fillCodeMap(codeMap, now, o, across, down, code.length);

  renderer.draw({
    width, height, origin, travelled, codeMap, across, down,
    dpr: devicePixelRatio || 1,
    settings: o,
    from, switched,
    shades: shades.length,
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
