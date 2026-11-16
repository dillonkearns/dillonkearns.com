import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STYLE, loadStyle } from "./style.js";
import { CHECK, hammerLift, stringLength } from "./motion.js";

test("with nothing saved, the style is the default look", () => {
  assert.deepEqual(loadStyle(null), DEFAULT_STYLE);
  assert.deepEqual(loadStyle("not json"), DEFAULT_STYLE);
});

test("saved choices are kept and everything else stays default", () => {
  const style = loadStyle(JSON.stringify({ pattern: "leaves", slats: 9, action: true }));
  assert.equal(style.pattern, "leaves");
  assert.equal(style.slats, 9);
  assert.equal(style.action, true);
  assert.equal(style.keys, DEFAULT_STYLE.keys);
});

test("saved values that make no sense are ignored", () => {
  const style = loadStyle(JSON.stringify({ pattern: "disco", slats: "many", grain: null, madeUp: 1 }));
  assert.equal(style.pattern, DEFAULT_STYLE.pattern);
  assert.equal(style.slats, DEFAULT_STYLE.slats);
  assert.equal(style.grain, DEFAULT_STYLE.grain);
  assert.equal("madeUp" in style, false);
});

test("a hammer rests, flies up to the string, then falls back to where the key catches it", () => {
  assert.equal(hammerLift(-0.5), 0);
  assert.equal(hammerLift(0), 0);
  assert.ok(hammerLift(0.02) > 0 && hammerLift(0.02) < 1);
  const peak = Math.max(...Array.from({ length: 100 }, (_, i) => hammerLift(i / 500)));
  assert.ok(peak > 0.99, `expected the hammer to reach the string, got ${peak}`);
  assert.equal(hammerLift(2), CHECK);
  assert.ok(CHECK > 0 && CHECK < 1);
});

test("strings get shorter all the way up the piano", () => {
  for (let midi = 22; midi <= 108; midi++) assert.ok(stringLength(midi) < stringLength(midi - 1));
  assert.ok(stringLength(108) > 0);
  assert.ok(stringLength(21) > stringLength(108) * 8);
});
