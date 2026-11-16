// Everything about the look that the style panel can change. The defaults are the look we settled on.

export const DEFAULT_STYLE = {
  // Light
  pattern: "blinds", // what the light shines through
  slats: 20, // how many blind slats or window panes cross the light
  patternAngle: 0.5, // radians
  softness: 1, // blur on the shadow edges
  lightColor: "#cfe0ff",
  lightIntensity: 5.6,
  spread: 0.42, // how wide the pool of light is
  ambient: 0.22, // how much the shadows are filled in
  drift: true, // the light moves slowly, like traffic passing outside
  // Atmosphere
  haze: 1,
  dust: true,
  grain: 0.07,
  // Keys
  keys: "ivory",
  render: "lit",
  keyTravel: 1,
  // Opening shot
  camera: "threeQuarter",
  // Hammers and strings behind the keys
  action: false,
  actionOverPage: false,
};

export const CHOICES = {
  pattern: ["blinds", "window", "slit", "leaves", "plain"],
  keys: ["ivory", "bone", "black", "reversed"],
  render: ["lit", "lines", "both"],
  camera: ["threeQuarter", "downTheKeys", "overhead", "headOn"],
};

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
