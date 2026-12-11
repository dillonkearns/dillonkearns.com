// A performance is what the piano plays: { title, synthetic, notes, duration, audioUrl? }.
// Notes use the same shape parseMidi() returns, so a real recording drops in with:
//
//   const midi = await fetch("/performances/my-take.mid").then((r) => r.arrayBuffer());
//   const performance = { title: "My take", ...parseMidi(midi), audioUrl: "/performances/my-take.mp3" };
//
// Until a real take exists, this file writes a short original ballad sketch so the scene has something to play.

const BPM = 63;
const BEAT = 60 / BPM;
const SWING = 0.14; // how late the off-beat eighths land, in beats

// Small repeatable random so the "human" timing is the same on every visit.
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// One entry per bar: bass note, left-hand voicing (optionally a second chord on beat 3), right-hand line.
// Melody entries are [beat, midi, length in beats].
const BARS = [
  { bass: 38, voicing: [53, 57, 60, 64], melody: [[1, 76, 1], [2, 77, 0.5], [2.5, 81, 1.5]] }, // Dm9
  { bass: 43, voicing: [53, 57, 59, 64], melody: [[0.5, 76, 1], [1.5, 74, 0.5], [2, 71, 2]] }, // G13
  { bass: 36, voicing: [52, 55, 59, 62], melody: [[1, 67, 0.5], [1.5, 71, 0.5], [2, 74, 0.5], [2.5, 76, 1.5]] }, // Cmaj9
  { bass: 33, voicing: [55, 58, 61, 65], melody: [[0.5, 77, 1], [1.5, 72, 0.5], [2, 70, 0.5], [2.5, 73, 0.5], [3, 69, 1]] }, // A7b9b13
  { bass: 38, voicing: [53, 57, 60, 64], melody: [[0.5, 69, 0.5], [1, 72, 0.5], [1.5, 76, 0.5], [2, 79, 1], [3, 77, 0.5], [3.5, 76, 0.5]] }, // Dm9
  { bass: 37, voicing: [53, 55, 59, 63], melody: [[0, 75, 1.5], [1.5, 79, 0.5], [2, 77, 1], [3, 73, 0.5], [3.5, 71, 0.5]] }, // Db7#11
  { bass: 36, voicing: [52, 55, 57, 62], melody: [[0, 69, 2], [2.5, 74, 0.5], [3, 79, 1]] }, // C6/9
  {
    bass: 40, voicing: [55, 58, 62], // Em7b5
    bass2: 33, voicing2: [55, 58, 61, 65], // A7b9b13
    melody: [[0, 82, 0.5], [0.5, 81, 0.5], [1, 79, 0.5], [1.5, 76, 0.5], [2, 73, 1], [3, 70, 0.75]],
  },
];

export function demoPerformance() {
  const random = seeded(7);
  const notes = [];
  const swing = (beat) => (Math.abs((beat % 1) - 0.5) < 0.01 ? beat + SWING : beat);

  const add = (bar, beat, midi, length, vel) => {
    const t = (bar * 4 + swing(beat)) * BEAT + (random() - 0.5) * 0.024;
    const dur = Math.max(0.12, length * BEAT * 0.92);
    notes.push({ t: Math.max(0, t), midi, dur, vel: Math.min(1, vel + (random() - 0.5) * 0.12), sustain: dur + 0.5 });
  };

  const chord = (bar, beat, voicing, length) =>
    voicing.forEach((midi, i) => add(bar, beat + i * 0.022, midi, length, 0.4 - i * 0.02)); // rolled slightly, bottom up

  BARS.forEach((b, bar) => {
    const lead = 0.5; // half a beat of air before the first note
    if (b.bass2) {
      add(bar, lead, b.bass, 1.5, 0.52);
      chord(bar, lead + 0.5, b.voicing, 1.2);
      add(bar, lead + 2, b.bass2, 1.6, 0.52);
      chord(bar, lead + 2.5, b.voicing2, 1.2);
    } else {
      add(bar, lead, b.bass, 3.4, 0.52);
      chord(bar, lead + 1, b.voicing, 2.3);
    }
    b.melody.forEach(([beat, midi, length], i) => add(bar, lead + beat, midi, length, 0.62 + (i % 3) * 0.07));
  });

  notes.sort((a, b) => a.t - b.t || a.midi - b.midi);
  return {
    title: "Placeholder sketch",
    synthetic: true,
    notes,
    duration: BARS.length * 4 * BEAT + 0.5 * BEAT,
  };
}
