// Draws the matrix on the graphics card (WebGL2). The fragment shader runs once for every
// pixel, all at the same time: it finds which dot the pixel belongs to, how bright the water
// is there, and which look to paint: a shade character, a dot or a corrupt-code character.
import { MATRIX, MOST_DROPS, LOOKS } from "./patterns.js";

const VERTEX = `#version 300 es
void main() { // one triangle that covers the whole screen
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uSize;        // screen size in CSS pixels
uniform float uDpr;        // screen pixels per CSS pixel
uniform vec2 uOrigin;      // where the first dot's cell starts
uniform float uCell, uDot, uSmallest;
uniform vec3 uDrops[${MOST_DROPS}]; // x, y (in dots), age (seconds)
uniform int uDropCount;
uniform float uWavelength, uSpeed, uRings, uLasts;
uniform float uFlow, uFlowWidth, uFlowAngle, uTravelled;
uniform int uFrom, uTo;    // looks: 0 ASCII, 1 dots, 2 corrupt code
uniform float uSwitch;     // how far the change from uFrom to uTo has got (0 to 1)
uniform float uCharDots;
uniform int uShades;       // how many shade characters come first in the atlas
uniform sampler2D uAtlas;  // every character, ${16} to a row
uniform sampler2D uCode;   // per character cell: glitch amount, code character, glitch look
uniform vec2 uAtlasGrid;
out vec4 colour;

const float PI = 3.14159265;
const float TILE = 32.0;

// A few rings spreading from where something was dropped, fading with distance and age.
float ripple(float distance_, float age) {
  float behind = age * uSpeed * uWavelength - distance_;
  float length_ = uRings * uWavelength;
  if (age >= uLasts || behind <= 0.0 || behind >= length_) return 0.0;
  float a = behind / length_, b = age / uLasts;
  return sin(2.0 * PI * behind / uWavelength) * (1.0 - a * a) * (1.0 - b * b);
}

// Brightness (0 to 1) of the water at a dot: flowing waves plus every ripple.
float water(vec2 dot_) {
  float level = 0.0;
  if (uFlow > 0.0) {
    float along = (dot_.x * cos(uFlowAngle) + dot_.y * sin(uFlowAngle)) / uFlowWidth;
    float across = (dot_.y * cos(uFlowAngle) - dot_.x * sin(uFlowAngle)) / uFlowWidth;
    level = uFlow * sin(2.0 * PI * (along - uTravelled + 0.15 * sin(PI * across + uTravelled)));
  }
  for (int i = 0; i < uDropCount; i++) level += ripple(distance(dot_, uDrops[i].xy), uDrops[i].z);
  return clamp(level, 0.0, 1.0);
}

// How much of character \`index\` covers this spot. \`uv\` runs 0 to 1 across its square.
float glyph(int index, vec2 uv, float box) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  vec2 tile = vec2(index % 16, index / 16);
  float blur = max(0.0, log2(TILE / (box * uDpr)) - 0.8); // the -0.8 keeps tiny characters crisp
  return textureLod(uAtlas, (tile + uv) / uAtlasGrid, blur).a;
}

float square(vec2 from, float size) {
  vec2 d = clamp((size * 0.5 - abs(from)) * uDpr + 0.5, 0.0, 1.0);
  return d.x * d.y;
}

// One look at this pixel, at "weight" strength (0 to 1).
float paint(int look, float weight, vec2 p, vec2 cellAt, int character) {
  if (weight <= 0.0) return 0.0;
  if (look == 2) { // corrupt code: one big character that follows the water
    vec2 group = floor(cellAt / uCharDots);
    float level = water(group * uCharDots + (uCharDots - 1.0) * 0.5);
    float box = uCell * uCharDots * 1.5 * (0.4 + 0.6 * weight) * (0.75 + 0.25 * level);
    vec2 middle = uOrigin + (group + 0.5) * uCharDots * uCell;
    return glyph(uShades + character, (p - middle) / box + 0.5, box) * weight * (0.3 + 0.7 * level);
  }
  vec2 centre = uOrigin + (cellAt + 0.5) * uCell;
  float level = water(cellAt);
  if (level < 0.06) return square(p - centre, 1.0) * 0.18 * weight; // unlit dots stay faintly visible
  if (look == 0) { // ASCII: a heavier character for brighter water
    int shade = min(uShades - 1, int(level * float(uShades)));
    float box = uCell * 1.3;
    return glyph(shade, (p - centre) / box + 0.5, box) * (0.3 + 0.55 * level) * weight;
  }
  float size = uCell * uDot * (uSmallest + (1.0 - uSmallest) * level) * weight;
  float shape = size < 3.0
    ? square(p - centre, size)
    : clamp((size * 0.5 - distance(p, centre)) * uDpr + 0.5, 0.0, 1.0);
  return shape * (0.35 + 0.65 * level) * weight;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 cellAt = floor((p - uOrigin) / uCell);
  vec2 group = floor(cellAt / uCharDots);
  ivec2 g = ivec2(group);
  ivec2 mapSize = textureSize(uCode, 0);
  vec3 cell = (g.x >= 0 && g.y >= 0 && g.x < mapSize.x && g.y < mapSize.y) ? texelFetch(uCode, g, 0).rgb : vec3(0.0);
  float glitch = cell.r;
  int character = int(cell.g * 255.0 + 0.5);

  // When the look changes, cells cross over one by one, in a random order.
  float order = fract(sin(dot(group, vec2(127.1, 311.7))) * 43758.5453);
  float changed = clamp((uSwitch - order * 0.6) / 0.3, 0.0, 1.0);

  float light = max(
    paint(uFrom, (1.0 - changed) * (1.0 - glitch), p, cellAt, character),
    paint(uTo, changed * (1.0 - glitch), p, cellAt, character));
  light = max(light, paint(int(cell.b * 255.0 + 0.5), glitch, p, cellAt, character));
  colour = vec4(vec3(light), 1.0);
}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) throw new Error("This browser can't use WebGL2.");

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const locations = {};
  const at = (name) => (locations[name] ??= gl.getUniformLocation(program, name));

  const texture = (unit, filter) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const atlas = texture(0, gl.LINEAR_MIPMAP_LINEAR);
  const code = texture(1, gl.NEAREST);
  gl.uniform1i(at("uAtlas"), 0);
  gl.uniform1i(at("uCode"), 1);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  // Draws each character once into a grid picture that the shader copies from.
  let atlasKey = "";
  function setCharacters(list) {
    const key = list.join("");
    if (key === atlasKey) return;
    atlasKey = key;
    const sheet = document.createElement("canvas");
    sheet.width = 16 * 32;
    sheet.height = Math.ceil(list.length / 16) * 32;
    const c = sheet.getContext("2d");
    c.fillStyle = "#fff";
    c.font = "bold 25px ui-monospace, Consolas, monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    list.forEach((ch, i) => c.fillText(ch, (i % 16) * 32 + 16, Math.floor(i / 16) * 32 + 16));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(at("uAtlasGrid"), 16, sheet.height / 32);
  }

  const dropData = new Float32Array(MOST_DROPS * 3);

  // frame: { width, height, dpr, origin, settings, from, switched, drops (in dots), travelled, shades, codeMap, across, down }
  function draw(f) {
    const o = f.settings;
    const w = Math.round(f.width * f.dpr), h = Math.round(f.height * f.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, code);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, f.across, f.down, 0, gl.RGB, gl.UNSIGNED_BYTE, f.codeMap);

    f.drops.forEach((d, i) => dropData.set([d.x, d.y, d.age], i * 3));
    gl.uniform3fv(at("uDrops"), dropData);
    gl.uniform1i(at("uDropCount"), f.drops.length);
    gl.uniform2f(at("uSize"), f.width, f.height);
    gl.uniform1f(at("uDpr"), f.dpr);
    gl.uniform2f(at("uOrigin"), f.origin.x, f.origin.y);
    gl.uniform1f(at("uCell"), MATRIX.cell);
    gl.uniform1f(at("uDot"), MATRIX.dot);
    gl.uniform1f(at("uSmallest"), MATRIX.smallest);
    gl.uniform1f(at("uWavelength"), o.wavelength);
    gl.uniform1f(at("uSpeed"), o.speed);
    gl.uniform1f(at("uRings"), o.rings);
    gl.uniform1f(at("uLasts"), o.lasts);
    gl.uniform1f(at("uFlow"), o.flow / 100);
    gl.uniform1f(at("uFlowWidth"), o.flowSize);
    gl.uniform1f(at("uFlowAngle"), (o.flowAngle * Math.PI) / 180);
    gl.uniform1f(at("uTravelled"), f.travelled);
    gl.uniform1i(at("uFrom"), LOOKS.indexOf(f.from));
    gl.uniform1i(at("uTo"), LOOKS.indexOf(o.look));
    gl.uniform1f(at("uSwitch"), f.switched);
    gl.uniform1f(at("uCharDots"), MATRIX.charDots);
    gl.uniform1i(at("uShades"), f.shades);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { gl, draw, setCharacters };
}
