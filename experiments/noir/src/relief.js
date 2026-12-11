import * as THREE from "three";

// A tile of tapered cuts. Stamp across the tile boundaries too, so the impression repeats seamlessly.
function carveBlock() {
  const canvas = document.createElement("canvas");
  const size = 512;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#151515";
  ctx.fillRect(0, 0, size, size);
  let seed = 1948;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 1300; i++) {
    const startX = random() * size;
    const startY = random() * size;
    const length = 8 + 70 * random() ** 2;
    const width = 0.7 + 4 * random() ** 2;
    const rise = length * (0.1 + 0.18 * Math.sin(startY / size * 2 * Math.PI));
    const value = Math.round(50 + random() * 202);
    ctx.fillStyle = `rgb(${value} ${value} ${value})`;
    for (const offsetX of [0, -size]) {
      for (const offsetY of [-size, 0, size]) {
        const x = startX + offsetX;
        const y = startY + offsetY;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + length * 0.37, y + rise * 0.5 - width, x + length, y + rise);
        ctx.quadraticCurveTo(x + length * 0.55, y + rise * 0.65 + width, x, y);
        ctx.fill();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Keep Three's animated key shadows and projected window light. Their brightness controls
// how much of each ink prints. The marks are fixed to the key even as it pivots.
export function makeReliefMaterials() {
  const block = carveBlock();
  function impression() {
    const material = new THREE.MeshStandardMaterial();
    material.onBeforeCompile = (shader) => {
      shader.uniforms.carvedBlock = { value: block };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vBlock;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vec3 p = position;
          p.x += modelMatrix[3].x;
          vBlock = vec2(p.z + p.y * 0.65, p.x + p.y * 0.85 - p.z * 0.16) / 4.2;`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D carvedBlock;\nvarying vec2 vBlock;")
        .replace("#include <fog_fragment>", `
          float value = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          float cut = texture2D(carvedBlock, vBlock).r;
          float nick = texture2D(carvedBlock, vBlock * 1.47 + vec2(0.32, 0.76)).r;
          float blue = smoothstep(0.09, 0.16, value + cut * 0.16);
          float paper = smoothstep(0.48, 0.56, value + cut * 0.38 - nick * 0.25);
          vec3 ink = mix(vec3(0.022, 0.037, 0.065), vec3(0.18, 0.26, 0.36), blue);
          gl_FragColor.rgb = mix(ink, vec3(0.91, 0.89, 0.82) - nick * 0.08, paper);
          #include <fog_fragment>`);
    };
    return material;
  }
  return [impression(), impression()];
}
