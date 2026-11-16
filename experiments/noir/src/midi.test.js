import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMidi } from "./midi.js";

// Builds a real Standard MIDI File in memory, the same bytes a DAW or digital piano would export.
function varLen(n) {
  const bytes = [n & 0x7f];
  while ((n >>= 7)) bytes.unshift((n & 0x7f) | 0x80);
  return bytes;
}

function chunk(id, data) {
  const len = data.length;
  return [...id].map((c) => c.charCodeAt(0)).concat([(len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255], data);
}

function midiFile({ format = 0, division = 480, tracks }) {
  const header = chunk("MThd", [0, format, 0, tracks.length, division >> 8, division & 255]);
  const body = tracks.flatMap((events) =>
    chunk("MTrk", events.flatMap(([delta, ...bytes]) => [...varLen(delta), ...bytes]).concat([0, 0xff, 0x2f, 0]))
  );
  return new Uint8Array([...header, ...body]).buffer;
}

const tempo = (usPerBeat) => [0xff, 0x51, 3, (usPerBeat >> 16) & 255, (usPerBeat >> 8) & 255, usPerBeat & 255];

test("reads note start, length and velocity in seconds", () => {
  const file = midiFile({
    tracks: [[
      [0, ...tempo(500000)], // 120 bpm: one beat = 0.5s
      [480, 0x90, 60, 100], // middle C after one beat
      [240, 0x80, 60, 0], // released half a beat later
    ]],
  });
  const { notes, duration } = parseMidi(file);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].midi, 60);
  assert.ok(Math.abs(notes[0].t - 0.5) < 1e-9);
  assert.ok(Math.abs(notes[0].dur - 0.25) < 1e-9);
  assert.ok(Math.abs(notes[0].vel - 100 / 127) < 1e-9);
  assert.ok(Math.abs(duration - 0.75) < 1e-9);
});

test("treats note-on with zero velocity as a release, and follows running status", () => {
  const file = midiFile({
    tracks: [[
      [0, 0x90, 64, 80],
      [480, 64, 0], // running status, velocity 0 = note off
      [0, 67, 90],
      [480, 67, 0],
    ]],
  });
  const { notes } = parseMidi(file);
  assert.deepEqual(notes.map((n) => n.midi), [64, 67]);
  assert.ok(Math.abs(notes[0].dur - 0.5) < 1e-9); // default tempo is 120 bpm
  assert.ok(Math.abs(notes[1].t - 0.5) < 1e-9);
});

test("follows tempo changes that happen mid-performance", () => {
  const file = midiFile({
    tracks: [[
      [0, ...tempo(500000)],
      [480, ...tempo(1000000)], // slows to 60 bpm after 0.5s
      [480, 0x90, 48, 64], // one slow beat later = 1.5s
      [480, 0x80, 48, 0],
    ]],
  });
  const { notes } = parseMidi(file);
  assert.ok(Math.abs(notes[0].t - 1.5) < 1e-9);
  assert.ok(Math.abs(notes[0].dur - 1.0) < 1e-9);
});

test("merges tracks and applies the tempo track to all of them", () => {
  const file = midiFile({
    format: 1,
    tracks: [
      [[0, ...tempo(1000000)]],
      [[480, 0x90, 72, 100], [480, 0x80, 72, 0]],
      [[0, 0x91, 36, 100], [960, 0x81, 36, 0]],
    ],
  });
  const { notes } = parseMidi(file);
  assert.deepEqual(notes.map((n) => [n.midi, n.t, n.dur]), [[36, 0, 2], [72, 1, 1]]);
});

test("keeps notes sounding while the sustain pedal is down", () => {
  const file = midiFile({
    tracks: [[
      [0, 0xb0, 64, 127], // pedal down
      [0, 0x90, 60, 100],
      [240, 0x80, 60, 0], // finger lifts at 0.25s
      [720, 0xb0, 64, 0], // pedal lifts at 1.0s
    ]],
  });
  const { notes } = parseMidi(file);
  assert.ok(Math.abs(notes[0].dur - 0.25) < 1e-9, "key goes back up when the finger lifts");
  assert.ok(Math.abs(notes[0].sustain - 1.0) < 1e-9, "sound rings until the pedal lifts");
});

test("rejects files that are not MIDI", () => {
  assert.throws(() => parseMidi(new TextEncoder().encode("not a midi file").buffer), /MIDI/);
});
