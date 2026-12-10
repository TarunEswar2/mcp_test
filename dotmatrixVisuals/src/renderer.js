// Draws the matrix on the graphics card (WebGL2). The fragment shader runs once for every
// pixel, all at the same time: it finds which dot the pixel belongs to, how bright the water
// is there, and which texture to paint: a dot, an ASCII character or a code character.
import { MATRIX, MOST_DROPS } from "./patterns.js";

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
uniform vec3 uShares;      // how much of the screen is dots, ASCII and code (adds up to 1)
uniform float uPatch;      // patch width in dots
uniform float uTime, uScramble;
uniform float uCharDots;
uniform int uCount;        // how many characters are in the atlas
uniform sampler2D uAtlas;  // every character, 16 to a row
uniform vec2 uAtlasGrid;
uniform int uTint;         // 0 white, 1 one colour, 2 gradient, 3 coloured patches
uniform vec3 uColours[3];
uniform float uTintAngle;
uniform int uBall;         // sphere: 0 off, 1 rings, 2 spiral, 3 wobble, 4 pulse
uniform float uBallSize, uBallWaves, uBallPhase, uBehind;
uniform bool uPicOn, uPicOwnColour;
uniform sampler2D uPic;
uniform vec4 uPicBox;      // where the picture sits: x, y, width, height in CSS pixels
uniform float uPicWater;
uniform float uCover;      // how much of the screen coloured patches take (0 to 1)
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

// A sphere with sine waves running over it. Returns its brightness at a dot, or -1 outside it.
float sphere(vec2 dot_) {
  vec2 middle = (uSize * 0.5 - uOrigin) / uCell;
  float radius = uBallSize * 0.5 * min(uSize.x, uSize.y) / uCell;
  vec2 at = (dot_ - middle) / radius;
  float turn = 2.0 * PI * uBallPhase;
  if (uBall == 3) at /= 1.0 + 0.1 * sin(uBallWaves * atan(at.y, at.x + 0.00001) + turn); // wobbly outline
  float r = dot(at, at);
  if (r > 1.0) return -1.0;
  vec3 front = vec3(at.x, -at.y, sqrt(1.0 - r)); // the point of the sphere facing this dot

  // Tip it towards the viewer, then spin it.
  vec3 n = vec3(front.x, 0.9 * front.y - 0.436 * front.z, 0.436 * front.y + 0.9 * front.z);
  float spin = turn * 0.2;
  n = vec3(n.x * cos(spin) - n.z * sin(spin), n.y, n.x * sin(spin) + n.z * cos(spin));
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float lon = atan(n.x, n.z + 0.00001);

  float wave;
  if (uBall == 1) wave = sin(lat * uBallWaves * 2.0 - turn);
  else if (uBall == 2) wave = sin(lat * uBallWaves * 2.0 + lon * 3.0 - turn);
  else if (uBall == 3) wave = sin(lat * uBallWaves + turn) * sin(lon * uBallWaves);
  else wave = sin(acos(front.z) * uBallWaves * 4.0 - turn); // pulse: circles out from the front

  float lit = 0.35 + 0.65 * max(dot(front, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
  return 0.07 + smoothstep(-0.2, 1.0, wave) * lit;
}

// The picture's colour under a point on screen (CSS pixels). Alpha is 0 outside it.
vec4 picture(vec2 screen) {
  vec2 uv = (screen - uPicBox.xy) / uPicBox.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  float blur = max(0.0, log2(float(textureSize(uPic, 0).x) * uCell / uPicBox.z)); // average the pixels under one dot
  return textureLod(uPic, uv, blur);
}

// Brightness (0 to 1) of a dot: flowing waves plus every ripple, and the sphere if it's on.
float water(vec2 dot_) {
  float level = 0.0;
  if (uFlow > 0.0) {
    float along = (dot_.x * cos(uFlowAngle) + dot_.y * sin(uFlowAngle)) / uFlowWidth;
    float across = (dot_.y * cos(uFlowAngle) - dot_.x * sin(uFlowAngle)) / uFlowWidth;
    level = uFlow * sin(2.0 * PI * (along - uTravelled + 0.15 * sin(PI * across + uTravelled)));
  }
  for (int i = 0; i < uDropCount; i++) level += ripple(distance(dot_, uDrops[i].xy), uDrops[i].z);
  if (uPicOn) {
    level *= uPicWater;
    vec4 pic = picture(uOrigin + (dot_ + 0.5) * uCell);
    // In its own colours, pure red or blue should be as bright as white; the hue tells them apart.
    float bright = uPicOwnColour ? max(pic.r, max(pic.g, pic.b)) : dot(pic.rgb, vec3(0.299, 0.587, 0.114));
    level = bright * pic.a + level * 0.5;
  } else if (uBall > 0) {
    level *= uBehind; // the water fades back so the sphere stands out
    float ball = sphere(dot_);
    if (ball >= 0.0) level = ball + level * 0.4;
  }
  return clamp(level, 0.0, 1.0);
}

// A random number from 0 to 1 that is always the same for the same input.
float random(vec3 v) {
  v = fract(v * 0.1031);
  v += dot(v, v.zyx + 31.32);
  return fract((v.x + v.y) * v.z);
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

// The colour of everything that isn't a coloured patch.
vec3 tint(vec2 p) {
  if (uTint == 1) return uColours[0];
  if (uTint != 2) return vec3(1.0);
  vec2 way = vec2(cos(uTintAngle), sin(uTintAngle));
  float t = clamp(dot(p / uSize - 0.5, way) / (abs(way.x) + abs(way.y)) + 0.5, 0.0, 1.0);
  return t < 0.5 ? mix(uColours[0], uColours[1], t * 2.0) : mix(uColours[1], uColours[2], t * 2.0 - 1.0);
}

// One texture at this pixel, at "weight" strength (0 to 1). 0 dots, 1 ASCII, 2 code.
float paint(int kind, float weight, vec2 p, vec2 cellAt) {
  if (weight <= 0.0) return 0.0;
  if (kind == 2) { // code: one big random character that follows the water
    vec2 group = floor(cellAt / uCharDots);
    float level = water(group * uCharDots + (uCharDots - 1.0) * 0.5);
    // Each character changes on its own beat, so they never switch all at once.
    float beat = uScramble > 0.0 ? floor(uTime * uScramble + random(vec3(group, 1.0))) : 0.0;
    int character = int(random(vec3(group, mod(beat, 997.0) + 2.0)) * float(uCount));
    float box = uCell * uCharDots * 1.5 * (0.4 + 0.6 * weight) * (0.75 + 0.25 * level);
    vec2 middle = uOrigin + (group + 0.5) * uCharDots * uCell;
    return glyph(character, (p - middle) / box + 0.5, box) * weight * (0.3 + 0.7 * level);
  }
  vec2 centre = uOrigin + (cellAt + 0.5) * uCell;
  float level = water(cellAt);
  if (level < 0.06) return square(p - centre, 1.0) * 0.18 * weight; // unlit dots stay faintly visible
  if (kind == 1) { // ASCII: a later character in the set for brighter water
    int shade = min(uCount - 1, int(level * float(uCount)));
    float box = uCell * 1.3;
    return glyph(shade, (p - centre) / box + 0.5, box) * (0.3 + 0.55 * level) * weight;
  }
  float size = uCell * uDot * (uSmallest + (1.0 - uSmallest) * level) * weight;
  float shape = size < 3.0
    ? square(p - centre, size)
    : clamp((size * 0.5 - distance(p, centre)) * uDpr + 0.5, 0.0, 1.0);
  return shape * (0.35 + 0.65 * level) * weight;
}

// How much of this cell falls below "edge": 0 or 1, with a short fade in between.
float upto(float edge, float order) {
  return clamp((edge * 1.15 - order) / 0.15, 0.0, 1.0);
}

// Random values on a coarse grid, blended smoothly, so neighbours are alike.
float noise(vec3 v) {
  vec3 i = floor(v), f = smoothstep(0.0, 1.0, fract(v));
  vec2 o = vec2(0.0, 1.0);
  return mix(
    mix(mix(random(i + o.xxx), random(i + o.yxx), f.x), mix(random(i + o.xyx), random(i + o.yyx), f.x), f.y),
    mix(mix(random(i + o.xxy), random(i + o.yxy), f.x), mix(random(i + o.xyy), random(i + o.yyy), f.x), f.y),
    f.z);
}

// A number from 0 to 1 that forms soft, slowly changing blobs about uPatch dots across.
float blobs(vec2 at, float seed) {
  vec2 q = at / (uPatch * 0.6);
  float t = uTime / 4.0;
  float n = 0.75 * noise(vec3(q + seed, t)) + 0.25 * noise(vec3(q * 2.3 - seed, t * 1.4));
  return smoothstep(0.22, 0.78, n); // spread out, so "30%" covers about 30% of the screen
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uSize.y - gl_FragCoord.y / uDpr);
  vec2 cellAt = floor((p - uOrigin) / uCell);
  vec2 group = floor(cellAt / uCharDots);

  float order = blobs(group * uCharDots, 0.0);

  // Each patch goes to one texture, in proportion to their shares.
  float dotsEnd = upto(uShares.x, order), asciiEnd = upto(uShares.x + uShares.y, order);
  vec3 weight = vec3(dotsEnd, asciiEnd - dotsEnd, 1.0 - asciiEnd);

  // Coloured patches are shuffled separately, so they show up whatever the textures are.
  vec3 ink = tint(p);
  if (uTint == 3) {
    float pick = blobs(cellAt * 0.8, 40.0); // which colour, blending where two meet
    vec3 paintColour = mix(mix(uColours[0], uColours[1], smoothstep(0.3, 0.45, pick)), uColours[2], smoothstep(0.55, 0.7, pick));
    ink = mix(ink, paintColour, upto(uCover, blobs(cellAt, 80.0)));
  }
  if (uPicOn && uPicOwnColour) {
    // The picture's hue at full strength; the size of the dot already shows how bright it is.
    vec4 pic = picture(uOrigin + (cellAt + 0.5) * uCell);
    float strongest = max(pic.r, max(pic.g, pic.b));
    ink = pic.a > 0.5 && strongest > 0.0 ? pic.rgb / strongest : vec3(1.0);
  }
  float light = 0.0;
  for (int kind = 0; kind < 3; kind++) light = max(light, paint(kind, weight[kind], p, cellAt));
  colour = vec4(light * ink, 1.0);
}`;

// "#ff8000" -> [1, 0.5, 0]
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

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
  gl.uniform1i(at("uAtlas"), 0);
  const photo = texture(1, gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(at("uPic"), 1);

  let shown = null;
  function setPicture(image) {
    if (image === shown) return;
    shown = image;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, photo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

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

  // frame: { width, height, dpr, origin, settings, drops (in dots), travelled, ballPhase, pictureBox, time, count, shares }
  function draw(f) {
    const o = f.settings;
    const w = Math.round(f.width * f.dpr), h = Math.round(f.height * f.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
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
    gl.uniform3fv(at("uShares"), f.shares);
    gl.uniform1f(at("uPatch"), o.patch);
    gl.uniform1f(at("uTime"), f.time);
    gl.uniform1f(at("uScramble"), o.scramble);
    gl.uniform1f(at("uCharDots"), MATRIX.charDots);
    gl.uniform1i(at("uCount"), f.count);
    gl.uniform1i(at("uTint"), ["white", "one", "gradient", "patches"].indexOf(o.tint));
    gl.uniform3fv(at("uColours"), [o.colour1, o.colour2, o.colour3].flatMap(rgb));
    gl.uniform1i(at("uBall"), ["off", "rings", "spiral", "wobble", "pulse"].indexOf(o.ball));
    gl.uniform1f(at("uBallSize"), o.ballSize / 100);
    gl.uniform1f(at("uBallWaves"), o.ballWaves);
    gl.uniform1f(at("uBallPhase"), f.ballPhase);
    gl.uniform1f(at("uBehind"), o.behind / 100);
    gl.uniform1i(at("uPicOn"), f.pictureBox ? 1 : 0);
    if (f.pictureBox) gl.uniform4fv(at("uPicBox"), f.pictureBox);
    gl.uniform1i(at("uPicOwnColour"), o.picColour === "own" ? 1 : 0);
    gl.uniform1f(at("uPicWater"), o.picWater / 100);
    gl.uniform1f(at("uCover"), o.cover / 100);
    gl.uniform1f(at("uTintAngle"), (o.tintAngle * Math.PI) / 180);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { gl, draw, setCharacters, setPicture };
}
