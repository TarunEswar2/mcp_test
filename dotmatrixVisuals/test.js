// Run with: npm test
import assert from "node:assert/strict";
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

console.log("All tests passed");
