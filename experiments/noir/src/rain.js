import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Two slow, overlapping swells let the wet glass almost clear between showers.
export function showerStrength(seconds) {
  return 0.56 + 0.31 * Math.sin(seconds * 0.18) + 0.13 * Math.sin(seconds * 0.41 + 1.2);
}

// Refract the spotlight's mask once, before it falls across the instrument. The camera
// and the shadows cast by the keys themselves never pass through the wet glass.
export function createWetWindow() {
  const target = new THREE.WebGLRenderTarget(768, 768, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const uniforms = {
    pattern: { value: null },
    rain: { value: 0 },
    time: { value: 0 },
  };
  const pass = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 pane;
      void main() {
        pane = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      varying vec2 pane;
      uniform sampler2D pattern;
      uniform float rain;
      uniform float time;

      // Each rivulet follows a fixed path. Drops cling for a moment, then slip
      // down the pane, leaving a thinner lens of water behind them.
      vec3 rivulets(vec2 position, float seconds) {
        float column = floor(position.x);
        vec3 seed = fract(sin(column * vec3(37.1, 13.7, 71.3) + 4.2) * 4375.3);
        float phase = seconds * (0.09 + 0.19 * seed.x) + seed.y;
        float fall = phase - 0.135 * sin(6.283 * (phase + seed.z));
        float y = (fract(position.y / 5.0 + fall) - 0.2) * 5.0;
        float path = 0.5 + 0.47 * (seed.z - 0.5)
          + 0.055 * sin(position.y * 3.8 + column) + 0.018 * sin(position.y * 12.1);
        float x = fract(position.x) - path;
        vec2 lens = vec2(x, y * 0.68) / (0.08 + 0.06 * seed.y);
        float bead = exp(-dot(lens, lens));
        float streak = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.2, 2.2 + seed.x * 1.6, y));
        float side = x / (0.035 + 0.023 * streak);
        float trail = streak * exp(-side * side);
        vec2 bend = lens * bead + vec2(side, 0.32 * sin(position.y * 9.0)) * trail;
        float shade = bead * (1.1 - lens.x) + trail * (0.52 - side);
        return vec3(bend, shade);
      }

      void main() {
        vec3 water = rivulets(pane * 24.0, time)
          + 0.62 * rivulets(pane * 41.0 + 8.7, time * 0.72);
        // Some light passes straight through, keeping the original edge visible
        // as a drop pulls a second, softer edge across it.
        vec2 offset = water.xy * rain * 0.031;
        float direct = texture2D(pattern, pane).r;
        float bent = texture2D(pattern, pane + offset).r;
        float light = mix(direct, bent, 0.74) * max(0.12, 1.0 - rain * water.z);
        gl_FragColor = vec4(vec3(light), 1.0);
      }`,
  }));

  function project(renderer, pattern, rain, time) {
    if (uniforms.pattern.value === pattern && uniforms.rain.value === rain && uniforms.time.value === time) return;
    uniforms.pattern.value = pattern;
    uniforms.rain.value = rain;
    uniforms.time.value = time;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    pass.render(renderer);
    renderer.setRenderTarget(previous);
  }

  return { texture: target.texture, project };
}
