// Run with: npm test
import assert from "node:assert/strict";
import { drops, drop, MOST_DROPS, blocks, keepBlocks, morph, characters, fillCodeMap, glitchLooks, LOOKS } from "./src/patterns.js";

for (let i = 0; i < MOST_DROPS + 5; i++) drop(0, 0, i);
assert.equal(drops.length, MOST_DROPS, "old ripples are dropped");

keepBlocks(0, 5, 100, 100);
assert.equal(blocks.length, 5);
keepBlocks(100, 2, 100, 100);
assert.equal(blocks.length, 2);
assert.ok(blocks.every((b) => b.born === 100), "old patches are replaced");

assert.equal(morph(0, 0), 0);
assert.equal(morph(1, 1), 1);
assert.equal(characters("  ").join(""), "01", "empty text still shows something");
assert.equal(characters("a b").join(""), "ab");

assert.deepEqual(glitchLooks("ascii", "both"), ["dots", "code"]);
assert.deepEqual(glitchLooks("dots", "code"), ["code"]);
assert.deepEqual(glitchLooks("code", "code"), ["ascii", "dots"], "a look can't glitch into itself");

const map = new Uint8Array(50 * 50 * 3);
for (const look of LOOKS) {
  fillCodeMap(map, 101, { look, into: "both", codeWide: 36, codeTall: 12, scramble: 5 }, 50, 50, 4);
  let patched = 0;
  for (let at = 0; at < map.length; at += 3) {
    assert.ok(map[at + 1] < 4, "only existing characters are chosen");
    if (!map[at]) continue;
    patched++;
    assert.notEqual(LOOKS[map[at + 2]], look, "patches show a different look");
  }
  assert.ok(patched > 0, "patches appear in the map");
}

console.log("All tests passed");
