import * as THREE from "three";
import painting from "./night-city.webp?url";

// A second image in the lacquer. The real keys still occlude it and their
// reflection shines through the dark paint, especially along the waterline.
export function createCity() {
  const texture = new THREE.TextureLoader().load(painting);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: {
      painting: { value: texture },
      reveal: { value: 0 },
      strength: { value: 0 },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec2 town;
      varying vec2 screen;
      void main() {
        town = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        screen = gl_Position.xw;
      }`,
    fragmentShader: `
      uniform sampler2D painting;
      uniform float reveal, strength, time;
      varying vec2 town;
      varying vec2 screen;
      void main() {
        // Short, broken strokes of movement only below the quay.
        float water = 1.0 - smoothstep(0.20, 0.30, town.y);
        float waves = sin(town.y * 143.0 + time * 1.4 + town.x * 6.0)
          + 0.48 * sin(town.y * 335.0 - time * 1.8);
        vec2 uv = town + water * vec2(0.0028, 0.0012) * waves;
        // Windows glow first. Roofs and the bridge coalesce as the lens settles.
        vec3 paint = texture2D(painting, uv, (1.0 - reveal) * 3.8).rgb;
        float glow = smoothstep(0.055, 0.65, paint.r);
        float amount = mix(0.045 * glow, 0.76, reveal * mix(reveal, 1.0, glow));
        float x = screen.x / screen.y * 0.5 + 0.5;
        float mask = smoothstep(0.0, 0.16, town.y) * (1.0 - smoothstep(0.93, 1.0, town.y));
        mask *= smoothstep(0.0, 0.11, town.x) * (1.0 - smoothstep(0.82, 1.0, town.x));
        mask *= smoothstep(0.34, 0.62, x);
        gl_FragColor = vec4(paint, strength * mask * amount);
      }`,
  });
  const city = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  city.renderOrder = 2;
  return city;
}

export function frameCity(city, phone, aspect) {
  // On phones keep the tower just to the right of the Listen caption.
  const height = phone ? 4.2 : 6.2;
  const width = phone ? 17 : 24;
  city.scale.set(width, height, 1);
  city.position.set(phone ? 0.2 + 6.8 * aspect : 2.5, 0.5 + height / 2, 0.055);
}
