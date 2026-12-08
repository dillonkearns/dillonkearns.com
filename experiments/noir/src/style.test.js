import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_STYLE, getStudy, loadStyle } from "./style.js";
import { CHECK, hammerLift, stringLength } from "./motion.js";
import { showerStrength } from "./rain.js";
import { SLEEVES, sleeveChoice } from "./sleeve.js";

test("with nothing saved, the style is the default look", () => {
  assert.deepEqual(loadStyle(null), DEFAULT_STYLE);
  assert.deepEqual(loadStyle("not json"), DEFAULT_STYLE);
});

test("each art study reopens with its own complete starting look", () => {
  for (const name of ["relief", "slit", "rain", "rain-slit", "nocturne", "calling-card", "palm", "sleeve", "city"]) {
    const proof = getStudy(name);
    assert.deepEqual(loadStyle(JSON.stringify(proof)), proof);
    proof.slats = 40;
    assert.notEqual(getStudy(name).slats, 40);
  }
  assert.equal(getStudy("unknown"), null);
});

test("the palm only changes the shadow on the calling card", () => {
  const card = getStudy("calling-card");
  const palm = getStudy("palm");
  assert.equal(card.palm, 0);
  assert.ok(palm.palm > 0 && palm.palm < 1);
  assert.deepEqual(palm, { ...card, palm: palm.palm });
});

test("sleeve proofs use the Palm scene and keep their inks separate from saved styles", () => {
  assert.deepEqual(getStudy("sleeve"), getStudy("palm"));
  for (const ink of Object.keys(SLEEVES)) {
    assert.deepEqual(sleeveChoice(new URLSearchParams({ ink, type: "white" })), { ink, white: true });
  }
  assert.equal(SLEEVES.palm, null);
});

test("both liner editions keep the Silver opening and its scroll-away piano", () => {
  for (const name of ["liner", "paper"]) {
    assert.deepEqual(getStudy(name), getStudy("sleeve"));
    assert.deepEqual(sleeveChoice(new URLSearchParams({ study: name })), { ink: "silver", white: true });
  }
});

test("Silver opens with white type, and explicit proofs preserve contrasting type", () => {
  for (const query of ["", "compare", "ink=silver", "ink=toString", "ink=unknown&type=blue"]) {
    assert.deepEqual(sleeveChoice(new URLSearchParams(query)), { ink: "silver", white: true });
  }
  assert.deepEqual(sleeveChoice(new URLSearchParams("ink=silver&type=accent")), { ink: "silver", white: false });
  assert.deepEqual(sleeveChoice(new URLSearchParams("ink=cyan")), { ink: "cyan", white: false });
});

test("the calling card keeps Nocturne's opening shot and leaves the page free of the piano", () => {
  assert.deepEqual(getStudy("calling-card"), { ...getStudy("nocturne"), heroOnly: true });
  assert.equal(getStudy("nocturne").heroOnly, false);
  assert.equal(DEFAULT_STYLE.heroOnly, false);
});

test("the city starts on the keys with Nocturne's lighting and its own painted reflection", () => {
  const city = getStudy("city");
  assert.deepEqual(city, { ...getStudy("nocturne"), city: true });
  assert.equal(city.focusOffset, 0);
  assert.equal(getStudy("nocturne").city, false);
  assert.equal(DEFAULT_STYLE.city, false);
});

test("Nocturne keeps the original blinds and camera while the rain builds and clears", () => {
  const { keys, reflection, aperture, rain, showers, ...room } = getStudy("nocturne");
  assert.deepEqual({ ...DEFAULT_STYLE, ...room }, DEFAULT_STYLE);
  assert.equal(keys, "aged");
  assert.ok(reflection > 0 && aperture > 0 && rain > 0 && showers);
  const weather = Array.from({ length: 120 }, (_, second) => showerStrength(second));
  assert.ok(weather.every((value) => value >= 0 && value <= 1));
  assert.ok(Math.min(...weather) < 0.2 && Math.max(...weather) > 0.9);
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

test("the default look is the one Dillon settled on", () => {
  const style = loadStyle(null);
  assert.equal(style.lightColor, "#878787");
  assert.equal(style.grain, 0.11);
  assert.equal(style.dust, false);
  assert.equal(style.haze, 0);
  assert.equal(style.keys, "ivory");
  assert.equal(style.action, false);
});

test("film options are saved and checked like the rest", () => {
  const style = loadStyle(JSON.stringify({ frameRate: "24", halation: 0.4, vignette: 0.6, grainSpeed: 3, focusOffset: -2.6 }));
  assert.equal(style.focusOffset, -2.6);
  assert.equal(getStudy("nocturne").focusOffset, 0);
  assert.equal(style.frameRate, "24");
  assert.equal(style.halation, 0.4);
  assert.equal(style.vignette, 0.6);
  assert.equal(style.grainSpeed, 3);
  assert.equal(loadStyle(JSON.stringify({ frameRate: "60" })).frameRate, "smooth");
});
