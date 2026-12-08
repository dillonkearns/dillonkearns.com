import * as THREE from "three";

// One backlit feather palm, drawn once. The spine stays mostly above the
// keyboard. Only the loose, uneven tips of the leaflets reach into the light.
export function makeFrond() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.scale(1.024, 1.024);
  c.fillStyle = "#fff";
  c.fill(new Path2D("M 980 220 Q 460 125 228 595 Q 460 146 980 240 Z"));

  // Position along the arch, reach, drop and width. Some blades overlap,
  // others split away from their neighbours, leaving little gaps of sky.
  const blades = [
    [0.05, 38, 231, 19], [0.10, 25, 249, 24], [0.14, 33, 196, 16],
    [0.19, 39, 254, 25], [0.23, 72, 281, 19], [0.25, 46, 252, 16],
    [0.31, 83, 165, 22], [0.36, 74, 314, 26], [0.40, 64, 267, 16],
    [0.46, 95, 306, 28], [0.49, 112, 258, 17], [0.51, 81, 281, 15],
    [0.56, 118, 191, 20], [0.60, 108, 215, 15], [0.65, 124, 255, 21],
    [0.68, 128, 217, 12], [0.73, 113, 186, 15], [0.78, 118, 189, 13],
    [0.82, 116, 147, 12], [0.87, 98, 123, 10], [0.92, 79, 93, 8],
  ];
  for (const [t, reach, drop, width] of blades) {
    const x = 980 - 1040 * t + 288 * t * t;
    const y = 230 - 190 * t + 555 * t * t;
    const bend = reach * 0.8 + 24;
    const tip = x - reach;
    const curl = 0.18 * drop * (1 - t);
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x - bend - width, y + drop * 0.23, tip - curl, y + drop * 0.68, tip, y + drop);
    c.bezierCurveTo(tip - curl + 12, y + drop * 0.72, x - bend + width, y + drop * 0.27, x, y);
    c.fill();
  }
  return new THREE.CanvasTexture(canvas);
}
