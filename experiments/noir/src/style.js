// Everything about the look that the style panel can change. The defaults are the look we settled on.

export const DEFAULT_STYLE = {
  // Light
  pattern: "blinds", // what the light shines through
  slats: 20, // how many blind slats or window panes cross the light
  patternAngle: 0.49, // radians
  softness: 0.5, // blur on the shadow edges
  rain: 0, // refraction from rain running down the window
  showers: false, // let the rain build and recede
  palm: 0, // how much window light the frond cuts out
  reflection: 0, // the keys reflected in the fallboard
  city: false, // a painted waterfront beyond the reflected keys
  lightColor: "#878787",
  lightIntensity: 5.6,
  spread: 0.51, // how wide the pool of light is
  ambient: 0.08, // how much the shadows are filled in
  drift: true, // the light moves slowly, like traffic passing outside
  // Atmosphere
  haze: 0,
  dust: false,
  // Film: the small imperfections that keep the picture from looking computer-perfect
  grain: 0.11,
  grainSize: 1, // 1 is fine grain, bigger is coarser
  grainSpeed: 6, // how many times a second the grain changes; 0 holds it still
  vignette: 0.3, // darker corners
  halation: 0, // bright areas bleed a soft glow, as light does inside film
  softFocus: 0, // pixels of blur on the scene, to take the hard edge off
  aperture: 0, // how quickly the keyboard falls out of focus
  focusOffset: 0, // shift focus from the middle register, in white-key widths
  flicker: 0, // the exposure wavers slightly, like a projector lamp
  weave: 0, // the picture shifts a hair from frame to frame, like film in a gate
  handheld: 0, // the camera is never perfectly still
  frameRate: "smooth", // "24" and "12" step the scene like film and animation
  // Keys
  keys: "ivory",
  render: "lit",
  keyTravel: 1.05,
  // Opening shot
  camera: "threeQuarter",
  heroOnly: false, // let the piano leave with the name instead of following the page
  // Hammers and strings behind the keys. Off: interesting, but too busy for now.
  action: false,
  actionOverPage: false,
};

export const CHOICES = {
  pattern: ["blinds", "window", "slit", "leaves", "plain"],
  keys: ["ivory", "aged", "bone", "black", "reversed"],
  render: ["lit", "lines", "both", "relief print"],
  camera: ["threeQuarter", "downTheKeys", "overhead", "headOn", "highDiagonal"],
  frameRate: ["smooth", "24", "12"],
};

// Each study opens with the same composition, independent of saved panel experiments.
const slit = {
  pattern: "slit",
  slats: 27,
  patternAngle: -0.95,
  spread: 0.4,
  ambient: 0.06,
  lightColor: "#e1e5ed",
  drift: false,
};

// Focus offsets in white-key widths, from the first lights to the tower.
export const CITY_START = 2;
export const CITY_FOCUS = 6.5;

const nocturne = {
  keys: "aged",
  reflection: 0.72,
  aperture: 0.65,
  rain: 0.72,
  showers: true,
};
const callingCard = { ...nocturne, heroOnly: true };
const palm = { ...callingCard, palm: 0.55 };

const STUDIES = {
  relief: {
    render: "relief print",
    camera: "highDiagonal",
    keys: "bone",
    slats: 6,
    patternAngle: 0.63,
    spread: 0.37,
    ambient: 0.36,
    lightColor: "#9ca9bc",
    drift: false,
    grain: 0.055,
    grainSpeed: 0,
  },
  slit,
  rain: { rain: 0.55, drift: false },
  "rain-slit": { ...slit, rain: 0.65 },
  nocturne,
  "calling-card": callingCard,
  palm,
  sleeve: palm,
  liner: palm,
  paper: palm,
  city: { ...nocturne, city: true },
};

export function getStudy(name) {
  return Object.hasOwn(STUDIES, name) ? { ...DEFAULT_STYLE, ...STUDIES[name] } : null;
}

// Turns whatever was saved (a JSON string, or nothing) into a complete, valid style.
export function loadStyle(saved) {
  let parsed = {};
  try {
    parsed = JSON.parse(saved) || {};
  } catch {}
  const style = { ...DEFAULT_STYLE };
  for (const key of Object.keys(DEFAULT_STYLE)) {
    const value = parsed[key];
    if (typeof value !== typeof DEFAULT_STYLE[key]) continue;
    if (typeof value === "number" && !Number.isFinite(value)) continue;
    if (key in CHOICES && !CHOICES[key].includes(value)) continue;
    style[key] = value;
  }
  return style;
}
