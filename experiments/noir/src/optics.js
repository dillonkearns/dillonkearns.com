import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// A narrow strip of lacquer just above the backs of the keys. Reflector supplies
// a mirrored camera, including the off-centre framing of the opening shot.
export function createLacquerReflection(span) {
  const mirror = new Reflector(new THREE.PlaneGeometry(span, 4), {
    multisample: 0,
    shader: {
      uniforms: { ...Reflector.ReflectorShader.uniforms, strength: { value: 0 } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 projected;
        varying vec2 surface;
        void main() {
          projected = textureMatrix * vec4(position, 1.0);
          surface = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float strength;
        varying vec4 projected;
        varying vec2 surface;
        void main() {
          vec2 uv = projected.xy / projected.w;
          // Slight waves in the finish stay fixed to the wood as the eye moves.
          float ripple = sin(surface.x * 3.2 + surface.y * 1.7)
            + 0.22 * sin(surface.y * 9.0 + surface.x * 2.0);
          uv.y += ripple * 0.0012;
          float height = surface.y + 2.0;
          // Use a soft 1-2-1 filter in each direction. A single coarse mip leaves
          // visible steps along the long, almost horizontal edges of the keys.
          vec2 size = vec2(textureSize(tDiffuse, 0));
          float sigma = (0.00125 + height * 0.00115) * size.y;
          vec2 stride = 1.28 * sigma / size;
          float level = log2(max(1.0, sigma * 0.82));
          vec3 ghost = vec3(0.0);
          for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
              float weight = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
              ghost += weight * textureLod(tDiffuse, uv + vec2(x, y) * stride, level).rgb;
            }
          }
          ghost /= 16.0;
          float fade = 1.0 - smoothstep(0.4, 3.7, height);
          // Reflected UVs run right to left. Hold back the light under the Listen caption.
          fade *= mix(0.42, 1.0, smoothstep(0.14, 0.49, 1.0 - uv.x));
          gl_FragColor = vec4(ghost * vec3(0.32, 0.41, 0.55), strength * fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  const target = mirror.getRenderTarget();
  target.texture.generateMipmaps = true;
  target.texture.minFilter = THREE.LinearMipmapLinearFilter;
  mirror.material.transparent = true;
  mirror.material.depthWrite = false;
  mirror.renderOrder = 1;
  return mirror;
}

// Match the drawing buffer on small displays, with a two-megapixel budget for
// the second camera on larger ones. The filter above scales with the texture.
export function resizeReflection(mirror, width, height) {
  const scale = Math.min(1, Math.sqrt((1920 * 1080) / (width * height)));
  mirror.getRenderTarget().setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
}

// Sample the scene and its depth together. Blurring linear light lets a bright
// key spread into the surrounding dark, while the DOM above the piano stays sharp.
export function createLens(camera) {
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(1, 1),
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const uniforms = {
    picture: { value: frame.texture },
    depth: { value: frame.depthTexture },
    near: { value: camera.near },
    far: { value: camera.far },
    focus: { value: 0 },
    aperture: { value: 0 },
    shadowInk: { value: new THREE.Color() },
    lightInk: { value: new THREE.Color() },
    printCurve: { value: 0 },
  };
  const pass = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 screenUV;
      void main() {
        screenUV = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      #include <packing>
      uniform sampler2D picture, depth;
      uniform float near, far, focus, aperture;
      uniform vec3 shadowInk, lightInk;
      uniform float printCurve;
      varying vec2 screenUV;

      // Separate the finished photograph into two inks. Work in display
      // space so the paper and the CSS lettering share the same colours.
      vec3 duotone(vec3 rgb) {
        float grey = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
        float tone = pow(clamp((grey - 0.024) / 0.745, 0.0, 1.0), printCurve);
        // A fixed, angled printing screen and fine stipple show through
        // most in the midtones. The rain and key reflections move under it.
        vec2 p = gl_FragCoord.xy;
        vec2 cell = mat2(0.8, -0.6, 0.6, 0.8) * p * 1.48;
        float dots = cos(cell.x) * cos(cell.y);
        float grain = fract(52.982 * fract(dot(p, vec2(0.06711, 0.00584)))) - 0.5;
        tone += (0.20 * dots + 0.52 * grain) * tone * (1.0 - tone);
        return mix(shadowInk, lightInk, tone);
      }

      void main() {
        float distanceToEye = -perspectiveDepthToViewZ(texture2D(depth, screenUV).r, near, far);
        vec2 size = vec2(textureSize(picture, 0));
        float defocus = max(abs(1.0 - focus / distanceToEye) - 0.045, 0.0);
        float radius = min(defocus * 0.035, 0.014) * aperture * size.y;
        float level = log2(max(1.0, radius * 0.65));
        vec4 light = textureLod(picture, screenUV, level);
        if (radius > 0.5) {
          // Six samples around the aperture plus the centre, with mipmaps
          // filling the gaps between them even on high-density screens.
          for (int i = 0; i < 6; i++) {
            float angle = float(i) * 1.047198;
            vec2 offset = vec2(cos(angle), sin(angle)) * radius * 0.7 / size;
            light += textureLod(picture, screenUV + offset, level);
          }
          light /= 7.0;
        }
        // The transparent canvas sits in front of the page. Convert to display
        // colour before premultiplying again for the browser compositor.
        gl_FragColor = vec4(light.rgb / max(light.a, 0.0001), light.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        if (printCurve > 0.0) gl_FragColor.rgb = duotone(gl_FragColor.rgb);
        gl_FragColor.rgb *= light.a;
      }`,
  }));

  function resize(width, height) {
    frame.setSize(width, height);
  }

  function render(renderer, scene, focus, aperture) {
    uniforms.focus.value = focus;
    uniforms.aperture.value = aperture;
    renderer.setRenderTarget(frame);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    pass.render(renderer);
  }

  function setPrint(palette) {
    uniforms.printCurve.value = palette?.curve ?? 0;
    if (!palette) return;
    uniforms.shadowInk.value.set(palette.dark).convertLinearToSRGB();
    uniforms.lightInk.value.set(palette.light).convertLinearToSRGB();
  }

  return { render, resize, setPrint };
}
