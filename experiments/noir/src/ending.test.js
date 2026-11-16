import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseEnding, roomProgress } from "./ending.js";

const page = { viewport: 1000, roomTop: 4000, pageHeight: 5700 };

test("the room ending pulls back as the visitor scrolls past the footer", () => {
  assert.equal(roomProgress({ ending: "room", scrollY: 0, ...page }), 0);
  assert.equal(roomProgress({ ending: "room", scrollY: 4700, ...page }), 1);
  const halfway = roomProgress({ ending: "room", scrollY: 4075, ...page });
  assert.ok(halfway > 0.45 && halfway < 0.55, `expected about half, got ${halfway}`);
});

test("the keys ending never pulls back, however far the page scrolls", () => {
  assert.equal(roomProgress({ ending: "keys", scrollY: 4700, ...page }), 0);
});

test("progress stays between 0 and 1", () => {
  assert.equal(roomProgress({ ending: "room", scrollY: 99999, ...page }), 1);
  assert.equal(roomProgress({ ending: "room", scrollY: -50, ...page }), 0);
});

test("a link can pick the ending, then the saved choice, then the room by default", () => {
  assert.equal(chooseEnding("?ending=keys", "room"), "keys");
  assert.equal(chooseEnding("", "keys"), "keys");
  assert.equal(chooseEnding("", null), "room");
  assert.equal(chooseEnding("?ending=nonsense", "also-nonsense"), "room");
});
