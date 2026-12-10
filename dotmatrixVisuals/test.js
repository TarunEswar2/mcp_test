// Run with: npm test
import assert from "node:assert/strict";
import { TYPES, newLayer, pack, styles, maskOf, visible } from "./src/layers.js";
import { frameAt } from "./src/picture.js";
import { drops, drop, MOST_DROPS, characters, SETS, shares, hexColour } from "./src/patterns.js";

for (let i = 0; i < MOST_DROPS + 5; i++) drop(0, 0, i);
assert.equal(drops.length, MOST_DROPS, "old ripples are dropped");

assert.equal(characters("  ").join(""), "01", "empty text still shows something");
assert.equal(characters("a b").join(""), "ab");
assert.ok(SETS.Code.includes("\\"), "the backslash survived");

assert.deepEqual(shares("ascii", [0, 50, 25]), [0, 0.75, 0.25], "the main texture's own slider is ignored");
assert.deepEqual(shares("code", [100, 100, 0]), [0.5, 0.5, 0], "over 100% in total, the two split the screen");

assert.equal(hexColour("0FF"), "#00ffff");
assert.equal(hexColour(" #A45cff "), "#a45cff");
assert.equal(hexColour("#12"), null, "half-typed codes are ignored");

const frames = [{ seconds: 0.1 }, { seconds: 0.3 }];
assert.deepEqual([0, 0.05, 0.15, 0.39, 0.45].map((t) => frameAt(frames, t)), [0, 0, 1, 1, 0], "frames keep their own timing and loop");

const data = pack([newLayer("waves", { strength: 50 }), newLayer("sphere", { shape: "pulse" })]);
assert.deepEqual([data[0], data[1], data[8], data[10]], [2, 0.5, 1, 3], "each layer packs into its own eight numbers");

assert.equal(pack([newLayer("media")])[0], 4, "the GIF or video pattern has its own kind");

const all = Object.keys(TYPES).map((type) => pack([newLayer(type)]));
assert.equal(new Set(all.map((d) => d[0])).size, all.length, "every pattern has its own kind number");
assert.ok(all.every((d) => d[0] > 0 && d.every(Number.isFinite)), "every pattern's settings are numbers");

const stacked = [newLayer("plasma", { clip: true }), newLayer("rain", { clip: true }), newLayer("solid")];
assert.deepEqual(stacked.map((_, i) => maskOf(stacked, i)), [2, 2, -1], "clipped layers share the first unclipped layer above");
assert.equal(maskOf([newLayer("solid", { clip: true })], 0), -1, "nothing above, nothing to clip to");
stacked[0].matrix = { look: "code", mixDots: 0, mixAscii: 0, mixCode: 0 };
stacked[1].paint = { tint: "one", colour1: "#ff0000", colour2: "#000000", colour3: "#000000", tintAngle: 0, cover: 0 };
const looks = styles(stacked);
assert.equal(looks.masks, 4, "only the third layer is a mask");
assert.deepEqual([...looks.shares.slice(0, 4)], [0, 0, 1, 1], "own texture");
assert.deepEqual([looks.paint[0], looks.paint[4], looks.colours[9]], [-1, 1, 1], "own colour, or the screen's");

const group = [newLayer("rain", { clip: true }), newLayer("solid"), newLayer("graph")];
assert.equal(visible(group).length, 3);
group[2].hidden = true;
assert.deepEqual(visible(group), group.slice(0, 2), "a hidden layer isn't drawn");
group[1].hidden = true;
assert.deepEqual(visible(group), [], "hiding a mask hides what's clipped inside it");

console.log("All tests passed");
