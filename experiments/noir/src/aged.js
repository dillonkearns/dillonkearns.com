import * as THREE from "three";

// One block of fine longitudinal grain, crossed by short hairline scratches.
// Every key samples a different part of it and carries those marks as it pivots.
export function makeAgedMaterials(whiteLength, blackLength) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d");
  c.fillStyle = "#808080";
  c.fillRect(0, 0, 1024, 1024);
  let seed = 1959;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 5400; i++) {
    const scratch = i < 350;
    const x = random() * 1024;
    const y = random() * 1200 - 90;
    c.strokeStyle = random() > 0.5 ? "#fff" : "#000";
    c.globalAlpha = scratch ? 0.3 + random() * 0.5 : 0.035 + random() * 0.08;
    c.lineWidth = scratch ? 0.8 : 0.5 + random() * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (random() - 0.5) * (scratch ? 55 : 5), y + random() * (scratch ? 40 : 240));
    c.stroke();
  }
  const grain = new THREE.CanvasTexture(canvas);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = 4;

  function wornSurface(length) {
    const material = new THREE.MeshStandardMaterial();
    material.onBeforeCompile = (shader) => {
      shader.uniforms.keyGrain = { value: grain };
      shader.uniforms.keyLength = { value: length };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec4 vKey;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float age = fract(sin(modelMatrix[3].x * 73.17 + 0.3) * 943.57);
          vKey = vec4(position, age);`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D keyGrain;\nuniform float keyLength;\nvarying vec4 vKey;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          float age = vKey.w;
          vec2 grainUV = (vKey.xz + vKey.y * vec2(0.45, -0.7)) / 7.0 + vec2(age, age * 3.7);
          float marks = texture2D(keyGrain, grainUV).r - 0.5;
          // Fingers polish an oval at the playing end. The edges retain more stain.
          vec2 touch = vec2(vKey.x * 2.8, (vKey.z - keyLength + 1.1) * 0.75);
          float polish = exp(-dot(touch, touch));
          diffuseColor.rgb *= 1.0 - vec3(0.105, 0.18, 0.29) * (age + 0.4 - 0.4 * polish);
          diffuseColor.rgb *= 1.0 + marks * 0.72;`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + age * 0.1 - polish * 0.19 + marks * 0.7, 0.14, 0.9);`);
    };
    return material;
  }
  return [wornSurface(whiteLength), wornSurface(blackLength)];
}
