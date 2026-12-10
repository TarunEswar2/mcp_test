// Draws the matrix on the graphics card (WebGL2). The fragment shader runs once for every
// pixel, all at the same time: it finds which dot the pixel belongs to, how bright the water
// is there, and which texture to paint: a dot, an ASCII character or a code character.
import { MATRIX, MOST_DROPS } from "./patterns.js";
import { MOST_LAYERS, TINTS, pack, styles } from "./layers.js";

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
uniform vec4 uDrops[${MOST_DROPS}]; // x, y (in dots), age (seconds), which layer (-1 = all)
uniform int uDropCount;
uniform vec4 uLayers[${MOST_LAYERS * 2}]; // the stack of patterns, two vec4 each (see pack() in layers.js)
uniform int uLayerCount;
// Each layer's own look (see styles() in layers.js).
uniform vec4 uMixOf[${MOST_LAYERS}];
uniform vec4 uPaintOf[${MOST_LAYERS}];
uniform vec3 uColoursOf[${MOST_LAYERS * 3}];
uniform int uMasks;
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
uniform bool uPicOn;       // a picture is colouring the pattern
uniform sampler2D uPic;
uniform vec4 uPicBox;      // where the picture sits: x, y, width, height in CSS pixels
uniform sampler2D uShape;  // the GIF or video pattern
uniform vec4 uShapeBox;    // where it sits, like uPicBox
uniform float uCover;      // how much of the screen coloured patches take (0 to 1)
out vec4 colour;

const float PI = 3.14159265;
const float TILE = 32.0;

// A few rings spreading from where something was dropped, fading with distance and age.
float ripple(float distance_, float age, float wavelength, float speed, float rings, float lasts) {
  float behind = age * speed * wavelength - distance_;
  float length_ = rings * wavelength;
  if (age >= lasts || behind <= 0.0 || behind >= length_) return 0.0;
  float a = behind / length_, b = age / lasts;
  return sin(2.0 * PI * behind / wavelength) * (1.0 - a * a) * (1.0 - b * b);
}

// The colour of an image placed in "box", under a point on screen (CSS pixels). Alpha is 0 outside it.
vec4 sampleIn(sampler2D image, vec4 box, vec2 screen) {
  vec2 uv = (screen - box.xy) / box.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  float blur = max(0.0, log2(float(textureSize(image, 0).x) * uCell / box.z)); // average the pixels under one dot
  return textureLod(image, uv, blur);
}

// A sphere with sine waves running over it. Returns its brightness at a dot, or 0 outside it.
// shape: 0 rings, 1 spiral, 2 wobble, 3 pulse. offset: -1 to 1 moves it from edge to edge.
float sphere(vec2 dot_, int shape, float size, float waves, vec2 offset, float phase) {
  vec2 middle = (uSize * 0.5 * (1.0 + offset) - uOrigin) / uCell;
  float radius = size * 0.5 * min(uSize.x, uSize.y) / uCell;
  vec2 at = (dot_ - middle) / radius;
  float turn = 2.0 * PI * phase;
  if (shape == 2) at /= 1.0 + 0.1 * sin(waves * atan(at.y, at.x + 0.00001) + turn); // wobbly outline
  float r = dot(at, at);
  if (r > 1.0) return 0.0;
  vec3 front = vec3(at.x, -at.y, sqrt(1.0 - r)); // the point of the sphere facing this dot

  // Tip it towards the viewer, then spin it.
  vec3 n = vec3(front.x, 0.9 * front.y - 0.436 * front.z, 0.436 * front.y + 0.9 * front.z);
  float spin = turn * 0.2;
  n = vec3(n.x * cos(spin) - n.z * sin(spin), n.y, n.x * sin(spin) + n.z * cos(spin));
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float lon = atan(n.x, n.z + 0.00001);

  float wave;
  if (shape == 0) wave = sin(lat * waves * 2.0 - turn);
  else if (shape == 1) wave = sin(lat * waves * 2.0 + lon * 3.0 - turn);
  else if (shape == 2) wave = sin(lat * waves + turn) * sin(lon * waves);
  else wave = sin(acos(front.z) * waves * 4.0 - turn); // pulse: circles out from the front

  float lit = 0.35 + 0.65 * max(dot(front, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
  return 0.07 + smoothstep(-0.2, 1.0, wave) * lit;
}

// Long bands that roll across the screen, with gently bent crests.
float flowing(vec2 dot_, float width, float angle, float phase) {
  float along = (dot_.x * cos(angle) + dot_.y * sin(angle)) / width;
  float across = (dot_.y * cos(angle) - dot_.x * sin(angle)) / width;
  return sin(2.0 * PI * (along - phase + 0.15 * sin(PI * across + phase)));
}

float random(vec3 v); // defined further down

// Where a pattern's middle is, in dots. offset: -1 to 1 moves it from edge to edge.
vec2 middleAt(vec2 offset) { return (uSize * 0.5 * (1.0 + offset) - uOrigin) / uCell; }

// Half the screen's shorter side, in dots.
float halfScreen() { return 0.5 * min(uSize.x, uSize.y) / uCell; }

// A soft-edged line reaching "reach" dots either side, for something "d" dots away.
float stroke(float d, float reach) { return clamp(reach + 0.5 - d, 0.0, 1.0); }

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 q = p - a, e = b - a;
  return length(q - e * clamp(dot(q, e) / max(dot(e, e), 0.0001), 0.0, 1.0));
}

vec3 spun(vec3 v, float phase) {
  float a = phase * 2.0, b = phase * 1.3 + 0.5;
  v.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.xz;
  v.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * v.yz;
  return v;
}

// One edge of a spinning wireframe. Far edges are dimmer, so you can tell front from back.
float edge(vec2 p, vec3 from, vec3 to, float radius, float phase) {
  vec3 a = spun(from, phase), b = spun(to, phase);
  vec2 pa = a.xy * radius * 3.0 / (3.0 - a.z), pb = b.xy * radius * 3.0 / (3.0 - b.z);
  vec2 q = p - pa, e = pb - pa;
  float h = clamp(dot(q, e) / max(dot(e, e), 0.0001), 0.0, 1.0);
  return stroke(length(q - e * h), 1.3) * clamp(0.65 + 0.45 * mix(a.z, b.z, h), 0.25, 1.0);
}

// shape: 0 cube, 1 octahedron, 2 pyramid, 3 donut
float solid(vec2 dot_, int shape, float size, vec2 offset, float phase) {
  float radius = size * halfScreen();
  vec2 p = dot_ - middleAt(offset);
  p.y = -p.y;
  if (length(p) > radius * 1.7) return 0.0;
  float level = 0.0;
  if (shape == 0) {
    float s = 0.62;
    for (int i = 0; i < 4; i++) {
      vec2 c = (vec2(i & 1, i >> 1) * 2.0 - 1.0) * s;
      level = max(level, edge(p, vec3(-s, c), vec3(s, c), radius, phase));
      level = max(level, edge(p, vec3(c.x, -s, c.y), vec3(c.x, s, c.y), radius, phase));
      level = max(level, edge(p, vec3(c, -s), vec3(c, s), radius, phase));
    }
  } else if (shape < 3) {
    for (int i = 0; i < 4; i++) {
      float q = float(i) * PI * 0.5;
      float y = shape == 1 ? 0.0 : -0.55;
      vec3 a = vec3(cos(q), y, sin(q)), b = vec3(cos(q + PI * 0.5), y, sin(q + PI * 0.5));
      level = max(level, edge(p, a, b, radius, phase));
      level = max(level, edge(p, a, vec3(0.0, 1.0, 0.0), radius, phase));
      if (shape == 1) level = max(level, edge(p, a, vec3(0.0, -1.0, 0.0), radius, phase));
    }
  } else {
    // The donut is solid and lit: step along a line into the screen until it hits.
    vec3 from = spun(vec3(p / radius, 3.0), phase), way = spun(vec3(0.0, 0.0, -1.0), phase);
    float gone = 0.0;
    for (int i = 0; i < 32 && gone < 6.0; i++) {
      vec3 x = from + way * gone;
      float h = length(vec2(length(x.xz) - 0.75, x.y)) - 0.34;
      if (h < 0.02) {
        vec2 ring = normalize(x.xz) * 0.75;
        vec3 n = normalize(x - vec3(ring.x, 0.0, ring.y));
        return 0.1 + 0.9 * max(dot(n, spun(normalize(vec3(-0.5, 0.7, 0.6)), phase)), 0.0);
      }
      gone += h;
    }
  }
  return level;
}

// A scrolling plot. wave: 0 sine, 1 cosine, 2 tangent.
float graph(vec2 dot_, int wave, float wavelength, float height, float thickness, bool axes, float phase) {
  vec2 p = dot_ - middleAt(vec2(0.0));
  float y = -p.y, k = 2.0 * PI / wavelength, u = p.x * k + phase * PI;
  float tall = height * halfScreen();
  float d;
  if (wave < 2) {
    float f = wave == 0 ? sin(u) : cos(u);
    float slope = tall * k * (wave == 0 ? cos(u) : -sin(u));
    d = abs(y - tall * f) / length(vec2(1.0, slope)); // distance to the curve, not just up and down
  } else {
    // tan multiplied through by cos, so nothing runs off to infinity.
    tall *= 0.3;
    float off = y * cos(u) - tall * sin(u);
    d = abs(off) / max(length(vec2(k * (y * sin(u) + tall * cos(u)), cos(u))), 0.0001);
  }
  float level = stroke(d, thickness * 0.5);
  if (axes) level = max(level, 0.35 * stroke(min(abs(p.x), abs(p.y)), 0.4));
  return level;
}

// A looping line that slowly changes shape. kind: 0 Lissajous, 1 flower.
float curve(vec2 dot_, int kind, float a, float b, float size, float phase) {
  float radius = size * halfScreen();
  vec2 p = dot_ - middleAt(vec2(0.0));
  if (length(p) > radius * 1.5) return 0.0;
  float d = 100000.0;
  vec2 last = vec2(0.0);
  for (int i = 0; i <= 80; i++) {
    float s = float(i) / 80.0 * 2.0 * PI;
    vec2 next = kind == 0
      ? vec2(sin(a * s + phase * 2.0), sin(b * s))
      : (0.7 * cos(a * s) + 0.3 * cos(b * s + phase * 3.0)) * vec2(cos(s + phase), sin(s + phase));
    next *= radius;
    if (i > 0) d = min(d, segment(p, last, next));
    last = next;
  }
  return stroke(d, 1.3);
}

// Bouncing columns, like a music equaliser (no sound involved).
float bars(vec2 dot_, float width, float height, float phase) {
  float i = floor(dot_.x / width);
  float tallest = height * uSize.y / uCell;
  float h = tallest * (0.5 + 0.3 * sin(phase * 5.0 + i * 0.7) + 0.2 * sin(phase * 8.0 + i * 1.9));
  float up = middleAt(vec2(0.0)).y + tallest * 0.5 - dot_.y; // the chart sits in the middle
  if (mod(dot_.x, width) >= width - 1.0 || up < 0.0 || up > h) return 0.0;
  return 0.3 + 0.7 * up / tallest;
}

float plasma(vec2 dot_, float scale, float bands, float phase) {
  vec2 q = (dot_ - middleAt(vec2(0.0))) / scale;
  float v = sin(q.x + phase) + sin(q.y * 1.3 - phase * 0.7) + sin((q.x + q.y) * 0.7 + phase * 0.5) + sin(length(q) - phase * 0.5);
  return pow(0.5 + 0.5 * sin(v * bands * 1.57), 2.0);
}

// Checkered rings rushing towards you.
float tunnel(vec2 dot_, float spokes, float twist, vec2 offset, float phase) {
  vec2 q = (dot_ - middleAt(offset)) / halfScreen();
  float r = length(q), around = atan(q.y, q.x + 0.00001) / (2.0 * PI);
  float deep = 0.5 / max(r, 0.02);
  float v = sin(2.0 * PI * (deep + phase)) * sin(2.0 * PI * (around * spokes + deep * twist * 0.5));
  return smoothstep(-0.2, 0.6, v) * smoothstep(0.08, 0.35, r); // the middle is too fine to draw
}

// Drops falling down columns, each with a fading tail.
float rain(vec2 dot_, float width, float tail, float spacing, float phase) {
  float own = random(vec3(floor(dot_.x / width), 7.0, 1.0));
  float behind = fract(phase * (0.5 + 0.5 * own) + own * 7.0 - dot_.y / spacing);
  float left = max(0.0, 1.0 - behind / tail);
  return left * left;
}

// How brightly layer "i" lights a dot, before any clipping.
float layerShape(int i, vec2 dot_) {
  vec4 a = uLayers[i * 2], b = uLayers[i * 2 + 1];
  int kind = int(a.x);
  float level = 0.0;
  if (kind == 1) {
    level = sphere(dot_, int(a.z), a.w, b.x, vec2(b.y, b.z), b.w);
  } else if (kind == 2) {
    level = flowing(dot_, a.z, a.w, b.w);
  } else if (kind == 3) {
    for (int d = 0; d < uDropCount; d++)
      if (uDrops[d].w < 0.0 || int(uDrops[d].w) == i)
        level += ripple(distance(dot_, uDrops[d].xy), uDrops[d].z, a.z, a.w, b.x, b.y);
  } else if (kind == 4) { // the bright parts of the GIF or video
    vec4 shape = sampleIn(uShape, uShapeBox, uOrigin + (dot_ + 0.5) * uCell);
    // Pure red or blue should count as bright as white.
    level = max(shape.r, max(shape.g, shape.b)) * shape.a;
  } else if (kind == 5) {
    level = solid(dot_, int(a.z), a.w, vec2(b.y, b.z), b.w);
  } else if (kind == 6) {
    level = graph(dot_, int(a.z), a.w, b.x, b.y, b.z > 0.5, b.w);
  } else if (kind == 7) {
    level = curve(dot_, int(a.z), a.w, b.x, b.y, b.w);
  } else if (kind == 8) {
    level = bars(dot_, a.z, a.w, b.w);
  } else if (kind == 9) {
    level = plasma(dot_, a.z, a.w, b.w);
  } else if (kind == 10) {
    level = tunnel(dot_, a.z, a.w, vec2(b.y, b.z), b.w);
  } else if (kind == 11) {
    level = rain(dot_, a.z, a.w, b.x, b.w);
  }
  return clamp(a.y * level, 0.0, 1.0);
}

// The same, cut down to its mask's shape if it's clipped.
float layerAt(int i, vec2 dot_) {
  float level = layerShape(i, dot_);
  int mask = int(uPaintOf[i].w);
  if (mask >= 0 && level > 0.0) level *= smoothstep(0.05, 0.2, layerShape(mask, dot_));
  return level;
}

int front = -1; // the layer showing at this pixel

// Layers sit on top of each other: the highest one that shows here at all wins. Where
// none does, the brightest (barely lit) one does.
void pickLayer(vec2 cellAt, vec2 groupAt) {
  float best = 0.0;
  for (int i = uLayerCount - 1; i >= 0; i--) {
    if ((uMasks & (1 << i)) != 0) continue; // a mask only shapes the layers under it
    bool code = uMixOf[i].w > 0.5 && uMixOf[i].z > 0.5; // code is drawn a group at a time
    float level = layerAt(i, code ? groupAt : cellAt);
    if (level > 0.05) {
      front = i;
      return;
    }
    if (level > best) {
      best = level;
      front = i;
    }
  }
}

// Brightness (0 to 1) of a dot, in the layer showing here.
float water(vec2 dot_) {
  return front < 0 ? 0.0 : layerAt(front, dot_);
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

// The colouring in use at this pixel: the screen's, or the front layer's own.
int tintNow;
float angleNow, coverNow;
vec3 shades[3];

// The colour of everything that isn't a coloured patch.
vec3 tint(vec2 p) {
  if (tintNow == 1) return shades[0];
  if (tintNow != 2) return vec3(1.0);
  vec2 way = vec2(cos(angleNow), sin(angleNow));
  float t = clamp(dot(p / uSize - 0.5, way) / (abs(way.x) + abs(way.y)) + 0.5, 0.0, 1.0);
  return t < 0.5 ? mix(shades[0], shades[1], t * 2.0) : mix(shades[1], shades[2], t * 2.0 - 1.0);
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

  // Nothing to show yet: just the faint grid, whatever textures are mixed in.
  if (uLayerCount == 0) {
    colour = vec4(vec3(paint(0, 1.0, p, cellAt)), 1.0);
    return;
  }

  float order = blobs(group * uCharDots, 0.0);

  // Each patch goes to one texture, in proportion to their shares.
  float dotsEnd = upto(uShares.x, order), asciiEnd = upto(uShares.x + uShares.y, order);
  vec3 weight = vec3(dotsEnd, asciiEnd - dotsEnd, 1.0 - asciiEnd);

  pickLayer(cellAt, group * uCharDots + (uCharDots - 1.0) * 0.5);
  tintNow = uTint;
  angleNow = uTintAngle;
  coverNow = uCover;
  for (int k = 0; k < 3; k++) shades[k] = uColours[k];
  if (front < 0) weight = vec3(1.0, 0.0, 0.0); // nothing here: just the faint grid
  else {
    if (uMixOf[front].w > 0.5) weight = uMixOf[front].xyz;
    vec4 own = uPaintOf[front];
    if (own.x >= 0.0) {
      tintNow = int(own.x);
      angleNow = own.y;
      coverNow = own.z;
      for (int k = 0; k < 3; k++) shades[k] = uColoursOf[front * 3 + k];
    }
  }

  // Coloured patches are shuffled separately, so they show up whatever the textures are.
  vec3 ink = tint(p);
  if (tintNow == 3) {
    float pick = blobs(cellAt * 0.8, 40.0); // which colour, blending where two meet
    vec3 paintColour = mix(mix(shades[0], shades[1], smoothstep(0.3, 0.45, pick)), shades[2], smoothstep(0.55, 0.7, pick));
    ink = mix(ink, paintColour, upto(coverNow, blobs(cellAt, 80.0)));
  }
  if (uPicOn && tintNow == 4) {
    // Keep the picture's light and dark, but never so dark the pattern vanishes.
    vec4 pic = sampleIn(uPic, uPicBox, uOrigin + (cellAt + 0.5) * uCell);
    ink = mix(vec3(1.0), 0.15 + 0.85 * pic.rgb, pic.a);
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
  // Two image slots: one colours the patterns, one is a pattern.
  const slot = (unit, uniform) => {
    const t = texture(unit, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(at(uniform), unit);
    let shown = null;
    return (image) => {
      // A video is the same object every time, so go by how far it has played.
      const key = image instanceof HTMLVideoElement ? `${image.src} ${image.currentTime}` : image;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (key === shown) return;
      shown = key;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
  };
  const setPicture = slot(1, "uPic");
  const setShape = slot(2, "uShape");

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

  const dropData = new Float32Array(MOST_DROPS * 4);

  // frame: { width, height, dpr, origin, settings, drops (in dots), layers, pictureBox, shapeBox, time, count, shares }
  function draw(f) {
    const o = f.settings;
    const w = Math.round(f.width * f.dpr), h = Math.round(f.height * f.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    f.drops.forEach((d, i) => dropData.set([d.x, d.y, d.age, d.layer], i * 4));
    gl.uniform4fv(at("uDrops"), dropData);
    gl.uniform1i(at("uDropCount"), f.drops.length);
    gl.uniform2f(at("uSize"), f.width, f.height);
    gl.uniform1f(at("uDpr"), f.dpr);
    gl.uniform2f(at("uOrigin"), f.origin.x, f.origin.y);
    gl.uniform1f(at("uCell"), MATRIX.cell);
    gl.uniform1f(at("uDot"), MATRIX.dot);
    gl.uniform1f(at("uSmallest"), MATRIX.smallest);
    gl.uniform4fv(at("uLayers"), pack(f.layers));
    const looks = styles(f.layers);
    gl.uniform4fv(at("uMixOf"), looks.shares);
    gl.uniform4fv(at("uPaintOf"), looks.paint);
    gl.uniform3fv(at("uColoursOf"), looks.colours);
    gl.uniform1i(at("uMasks"), looks.masks);
    gl.uniform1i(at("uLayerCount"), Math.min(MOST_LAYERS, f.layers.length));
    gl.uniform3fv(at("uShares"), f.shares);
    gl.uniform1f(at("uPatch"), o.patch);
    gl.uniform1f(at("uTime"), f.time);
    gl.uniform1f(at("uScramble"), o.scramble);
    gl.uniform1f(at("uCharDots"), MATRIX.charDots);
    gl.uniform1i(at("uCount"), f.count);
    gl.uniform1i(at("uTint"), TINTS.indexOf(o.tint));
    gl.uniform3fv(at("uColours"), [o.colour1, o.colour2, o.colour3].flatMap(rgb));
    gl.uniform1i(at("uPicOn"), f.pictureBox ? 1 : 0);
    if (f.pictureBox) gl.uniform4fv(at("uPicBox"), f.pictureBox);
    if (f.shapeBox) gl.uniform4fv(at("uShapeBox"), f.shapeBox);
    gl.uniform1f(at("uCover"), o.cover / 100);
    gl.uniform1f(at("uTintAngle"), (o.tintAngle * Math.PI) / 180);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return { gl, draw, setCharacters, setPicture, setShape };
}
