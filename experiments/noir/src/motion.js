// How the piano's moving parts behave, kept apart from the 3D code so it can be tested.

const FIRST_MIDI = 21;
const LAST_MIDI = 108;

export const RISE = 0.07; // seconds for a hammer to reach the string
export const FALL = 0.16; // seconds to drop back to where the key catches it
export const CHECK = 0.42; // how high a caught hammer sits while its key is held (0 = at rest, 1 = on the string)

// Height of a hammer, 0 to 1, a given number of seconds after its note starts.
export function hammerLift(since) {
  if (since <= 0) return 0;
  if (since < RISE) {
    const t = since / RISE;
    return 1 - (1 - t) * (1 - t);
  }
  if (since < RISE + FALL) {
    const t = (since - RISE) / FALL;
    return 1 + (CHECK - 1) * t * t * (3 - 2 * t);
  }
  return CHECK;
}

// Length of a note's string in key widths: long in the bass, curving down to a few inches at the top.
export function stringLength(midi) {
  const t = (midi - FIRST_MIDI) / (LAST_MIDI - FIRST_MIDI);
  return 4.5 + 58 * Math.pow(1 - t, 1.7);
}
