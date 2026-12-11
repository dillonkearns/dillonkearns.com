import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { buildAction } from "./action.js";
import { makeAgedMaterials } from "./aged.js";
import { createCity, frameCity } from "./city.js";
import { createLacquerReflection, createLens, resizeReflection } from "./optics.js";
import { createWetWindow, showerStrength } from "./rain.js";
import { makeReliefMaterials } from "./relief.js";
import { CITY_FOCUS, CITY_START, DEFAULT_STYLE } from "./style.js";

// Units: one white key is 1 wide. The keys' back edge sits on z = 0 (the fallboard) and they reach toward +z.
const FIRST_MIDI = 21; // A0
const LAST_MIDI = 108; // C8
const CENTER_WHITE = 27; // which white key sits at x = 0 (the G above middle C)
const WHITE_LENGTH = 6.4;
const BLACK_LENGTH = 4.1;
const INK = 0x05080d;
const BLACK_OFFSET = { 1: -0.1, 3: 0.1, 6: -0.14, 8: 0, 10: 0.14 };

// What the keys are made of, by name. [white keys, black keys] as { color, roughness, metalness }.
const KEY_LOOKS = {
  aged: [{ color: 0xf2ebdc, roughness: 0.43, metalness: 0 }, { color: 0x15151a, roughness: 0.32, metalness: 0.1 }],
  ivory: [{ color: 0xe8e6df, roughness: 0.32, metalness: 0 }, { color: 0x0b0c0f, roughness: 0.22, metalness: 0.1 }],
  bone: [{ color: 0xd6cfbf, roughness: 0.85, metalness: 0 }, { color: 0x15130f, roughness: 0.7, metalness: 0 }],
  black: [{ color: 0x111319, roughness: 0.24, metalness: 0.15 }, { color: 0x050608, roughness: 0.18, metalness: 0.2 }],
  reversed: [{ color: 0x0b0c0f, roughness: 0.22, metalness: 0.1 }, { color: 0xe8e6df, roughness: 0.32, metalness: 0 }],
};

// Opening shots, by name: where the camera sits, what it looks at, and how far the picture is slid aside
// (as a share of the window) so the name has dark room to sit in. "tall" is for phones held upright.
const SHOTS = {
  highDiagonal: {
    wide: { position: [-11, 16, 9], target: [2, 0, 2], shift: [0.22, 0.14] },
    tall: { position: [-9, 17, 14], target: [0, 0, 2], shift: [0.04, 0.30], minCenterY: 620 },
  },
  threeQuarter: {
    wide: { position: [-17.5, 8.2, 15.5], target: [0.5, 0.2, 2.4], shift: [0.2, 0.1] },
    tall: { position: [-17, 12.5, 16], target: [-0.5, 0.4, 2], shift: [0, 0.2], minCenterY: 525 },
  },
  downTheKeys: {
    wide: { position: [-24.5, 3.1, 6.2], target: [4, -0.6, 2.4], shift: [0.1, 0.2] },
    tall: { position: [-22, 4.2, 7], target: [2, -0.6, 2.4], shift: [0, 0.28] },
  },
  overhead: {
    wide: { position: [0, 31, 4.2], target: [0, 0, 3.4], shift: [0, 0.3] },
    tall: { position: [0, 30, 4.2], target: [0, 0, 3.4], shift: [0, 0.3] },
  },
  headOn: {
    wide: { position: [4, 6.2, 20], target: [0, 0.4, 1], shift: [0, 0.26] },
    tall: { position: [2, 7, 22], target: [0, 0.4, 1], shift: [0, 0.28] },
  },
};

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(INK, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(INK, 0.011);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
  let style = { ...DEFAULT_STYLE };

  // ---- The room's light -------------------------------------------------------------------------------------
  const sky = new THREE.HemisphereLight(0x6f8fc4, 0x020305, 0.22);
  scene.add(sky);

  const windowLight = new THREE.SpotLight(0xcfe0ff, 5.6, 0, 0.42, 0.12, 0);
  windowLight.position.set(-20, 30, 24);
  windowLight.target.position.set(1, 0, 1.5);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(2048, 2048);
  windowLight.shadow.camera.near = 8;
  windowLight.shadow.camera.far = 220;
  windowLight.shadow.bias = -0.0004;
  windowLight.shadow.radius = 1.5;
  scene.add(windowLight, windowLight.target);

  const rim = new THREE.DirectionalLight(0x7fa3e0, 0.35);
  rim.position.set(30, 8, -6);
  scene.add(rim);

  // ---- The piano --------------------------------------------------------------------------------------------
  const whiteGeometry = new RoundedBoxGeometry(0.955, 1, WHITE_LENGTH, 3, 0.07);
  whiteGeometry.translate(0, -0.5, WHITE_LENGTH / 2);
  const blackGeometry = new RoundedBoxGeometry(0.56, 1, BLACK_LENGTH, 3, 0.09);
  blackGeometry.translate(0, 0, BLACK_LENGTH / 2);
  const whiteMaterial = new THREE.MeshStandardMaterial();
  const blackMaterial = new THREE.MeshStandardMaterial();
  let reliefMaterials;
  let agedMaterials;

  // Outlines of the keys, for the drawn looks.
  const outline = (width, length, lift) => {
    const box = new THREE.BoxGeometry(width, 1, length);
    box.translate(0, lift, length / 2);
    return new THREE.EdgesGeometry(box);
  };
  const whiteOutline = outline(0.955, WHITE_LENGTH, -0.5);
  const blackOutline = outline(0.56, BLACK_LENGTH, 0);
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xe9eef5, transparent: true, opacity: 0.85 });

  const keys = new Map(); // midi -> { group, isBlack, x, press, downUntil }
  const outlines = new THREE.Group();
  let whiteIndex = 0;
  for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
    const pitchClass = midi % 12;
    const isBlack = pitchClass in BLACK_OFFSET;
    const x = isBlack ? whiteIndex - CENTER_WHITE + BLACK_OFFSET[pitchClass] : whiteIndex - CENTER_WHITE + 0.5;
    const mesh = new THREE.Mesh(isBlack ? blackGeometry : whiteGeometry, isBlack ? blackMaterial : whiteMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const lines = new THREE.LineSegments(isBlack ? blackOutline : whiteOutline, lineMaterial);
    lines.visible = false;
    const group = new THREE.Group(); // pivots at the back of the key, like the real balance point
    group.position.set(x, 0, 0);
    group.add(mesh, lines);
    scene.add(group);
    keys.set(midi, { group, mesh, lines, isBlack, x, press: 0, downUntil: -1 });
    if (!isBlack) whiteIndex++;
  }
  const leftEdge = -CENTER_WHITE;
  const rightEdge = whiteIndex - CENTER_WHITE;
  const midX = (leftEdge + rightEdge) / 2;
  const span = rightEdge - leftEdge;

  // Solid black under and between the keys, so nothing behind the piano shows through the gaps.
  const underKeys = new THREE.Mesh(
    new THREE.BoxGeometry(span - 0.06, 0.34, WHITE_LENGTH - 0.12),
    new THREE.MeshBasicMaterial({ color: 0x020304 })
  );
  underKeys.position.set(midX, -0.83, WHITE_LENGTH / 2);
  // And a low black wall along their back edge, as tall as the black keys, so the page can't show between those either.
  const behindKeys = new THREE.Mesh(new THREE.BoxGeometry(span, 1.49, 0.1), underKeys.material);
  behindKeys.position.set(midX, -0.255, -0.03);
  scene.add(underKeys, behindKeys);

  const lacquer = new THREE.MeshStandardMaterial({ color: 0x0a0e15, roughness: 0.2, metalness: 0.15, transparent: true, emissive: 0x06090f, emissiveIntensity: 1 });
  const bedMaterial = new THREE.MeshStandardMaterial({ color: 0x06080c, roughness: 0.9, transparent: true, emissive: 0x05080d, emissiveIntensity: 1 });

  const backdrop = lacquer.clone();
  const fallboard = new THREE.Mesh(new THREE.PlaneGeometry(span + 60, 70), backdrop);
  let reflection;
  let city;
  let lens;
  fallboard.position.set(midX, 33, -0.02);
  fallboard.receiveShadow = true;

  const bed = new THREE.Mesh(new THREE.PlaneGeometry(span + 60, 40), bedMaterial);
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(midX, -1.02, 10);
  bed.receiveShadow = true;

  const rail = new THREE.Mesh(new RoundedBoxGeometry(span + 6, 1.4, 1.6, 3, 0.2), lacquer); // key slip in front of the keys
  rail.position.set(midX, -0.95, WHITE_LENGTH + 0.95);
  rail.castShadow = rail.receiveShadow = true;

  const cheekGeometry = new RoundedBoxGeometry(3, 6.6, WHITE_LENGTH + 1.8, 3, 0.25); // the blocks at each end of the keyboard
  const cheeks = [leftEdge - 1.56, rightEdge + 1.56].map((x) => {
    const cheek = new THREE.Mesh(cheekGeometry, lacquer);
    cheek.position.set(x, 1.3, (WHITE_LENGTH + 1.8) / 2 - 0.02);
    cheek.castShadow = cheek.receiveShadow = true;
    return cheek;
  });
  scene.add(fallboard, bed, rail, ...cheeks);

  // The hammers and strings behind the keys. Built the first time they are switched on.
  let action = null;

  // ---- Smoke hanging in the window light ----------------------------------------------------------------------
  const smokeTexture = smokeMap();
  const smoke = Array.from({ length: 7 }, (_, i) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: smokeTexture, color: 0x9fb6de, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, rotation: i * 1.7 })
    );
    sprite.position.set(midX - 30 + i * 10, 3 + (i % 3) * 2.2, 1 + (i % 2) * 3);
    sprite.scale.set(34 + (i % 3) * 8, 15 + (i % 2) * 6, 1);
    scene.add(sprite);
    return { sprite, home: sprite.position.x, phase: i * 2.1 };
  });

  // ---- Dust in the window light -----------------------------------------------------------------------------
  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = midX + (Math.random() - 0.5) * 46;
    dustPositions[i * 3 + 1] = Math.random() * 14;
    dustPositions[i * 3 + 2] = Math.random() * 12 - 1;
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({ color: 0xbfd2f5, size: 0.07, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(dust);

  // ---- Camera: the opening shot, easing on scroll to a flat band of keys under the page ------------------------
  const hero = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  const band = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  let aspect = 1;
  let width = 1;
  let height = 1;
  let frameHeight = 1;
  const shift = { x: 0, y: 0 };

  function resize() {
    width = style.heroOnly ? canvas.clientWidth : window.innerWidth;
    height = style.heroOnly ? canvas.clientHeight : window.innerHeight;
    // The canvas can continue behind Safari's toolbar. Compose for the
    // unobstructed area, then draw the extra rows below that same shot.
    frameHeight = Math.min(height, window.innerHeight);
    aspect = width / frameHeight;
    renderer.setSize(width, height, false);
    if (lens) lens.resize(canvas.width, canvas.height);
    if (reflection) resizeReflection(reflection, canvas.width, canvas.height);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    const shot = SHOTS[style.camera][aspect >= 1 ? "wide" : "tall"];
    hero.position.fromArray(shot.position);
    hero.target.fromArray(shot.target);
    [shift.x, shift.y] = shot.shift;
    // The calling card scales the type with the screen, so its keys can
    // stay at the same fraction of the frame even on a short phone.
    if (!style.heroOnly && shot.minCenterY) shift.y = Math.max(shift.y, shot.minCenterY / height - 0.5);
    if (style.heroOnly && style.camera === "threeQuarter" && aspect >= 1) {
      // On a rotated phone, lift the keys toward the open space beside the name.
      const lift = 0.05 * (1 - THREE.MathUtils.smoothstep(frameHeight, 360, 640));
      shift.x += lift;
      shift.y -= lift;
    }
    if (city && style.city) {
      const phone = width <= 720 && aspect < 1;
      if (phone) shift.y = Math.max(0.28, Math.min(0.4, 550 / height - 0.5));
      frameCity(city, phone, aspect);
    }

    // Band: face the keys almost head-on and pull back until a comfortable stretch of keyboard spans the screen.
    const keysAcross = aspect >= 1 ? Math.min(52, 22 + aspect * 9) : 15;
    const distance = keysAcross / (2 * tanHalf * aspect);
    const viewHeight = 2 * tanHalf * distance;
    const lift = aspect >= 1 ? 0.375 : 0.46; // how far above the keys the camera aims, which drops them to the window's bottom edge
    band.target.set(0, viewHeight * lift, 0);
    band.position.set(0, viewHeight * lift + distance * 0.2, distance);
  }

  // ---- Style: everything the panel can change ------------------------------------------------------------------
  let patternKey = "";
  let pattern;
  let wetWindow;
  let print = null;
  function setPrint(palette) {
    print = palette;
    if (print && !lens) {
      lens = createLens(camera);
      lens.resize(canvas.width, canvas.height);
    }
    lens?.setPrint(print);
  }
  function applyStyle(next) {
    style = { ...DEFAULT_STYLE, ...next };

    const key = [style.pattern, style.slats, style.softness].join("|");
    if (key !== patternKey) {
      pattern?.dispose();
      pattern = lightPattern(style.pattern, style.slats, style.softness);
      patternKey = key;
    }
    const outdoors = style.rain > 0 || style.palm > 0;
    if (outdoors && !wetWindow) wetWindow = createWetWindow();
    windowLight.map = outdoors ? wetWindow.texture : pattern;
    windowLight.map.rotation = style.patternAngle;
    windowLight.color.set(style.lightColor);
    windowLight.intensity = style.lightIntensity;
    windowLight.angle = style.spread;
    windowLight.penumbra = style.pattern === "plain" ? 0.7 : 0.12;
    sky.intensity = style.ambient;
    dust.visible = style.dust;

    const relief = style.render === "relief print";
    if (relief && !reliefMaterials) reliefMaterials = makeReliefMaterials();
    const aged = style.keys === "aged" && style.render !== "lines" && !relief;
    if (aged && !agedMaterials) agedMaterials = makeAgedMaterials(WHITE_LENGTH, BLACK_LENGTH);
    let surfaces = [whiteMaterial, blackMaterial];
    if (aged) surfaces = agedMaterials;
    if (relief) surfaces = reliefMaterials;
    const [whiteSurface, blackSurface] = surfaces;
    const [white, black] = KEY_LOOKS[style.keys];
    for (const [material, look] of [[whiteSurface, white], [blackSurface, black]]) {
      material.color.set(style.render === "lines" ? 0x000000 : look.color);
      material.roughness = style.render === "lines" ? 1 : look.roughness;
      material.metalness = style.render === "lines" ? 0 : look.metalness;
    }
    for (const entry of keys.values()) {
      entry.mesh.material = entry.isBlack ? blackSurface : whiteSurface;
      entry.lines.visible = style.render === "lines" || style.render === "both";
    }

    if (style.reflection > 0 && !reflection) {
      reflection = createLacquerReflection(span);
      reflection.position.set(midX, 2.5, 0.04);
      scene.add(reflection);
    }
    if (style.aperture > 0 && !lens) lens = createLens(camera);
    if (style.city && !city) {
      city = createCity();
      scene.add(city);
    }
    if (style.action && !action) {
      action = buildAction({ keys, leftEdge, rightEdge });
      scene.add(action.group);
    }
    lightHome.target.set(1, 0, style.action ? -3 : 1.5); // reach back over the hammers when they are showing
    resize();
  }

  const lookAt = new THREE.Vector3();
  const keyMeshes = Array.from(keys.values(), (key) => key.mesh);
  let focusOffset = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let travel = 0; // 0 = opening shot, 1 = band
  let travelSmooth = 0;
  const lightHome = { position: new THREE.Vector3(), target: new THREE.Vector3(1, 0, 1.5) };

  function setPointer(x, y) {
    pointer.x = x;
    pointer.y = y;
  }

  function setScroll(progress) {
    travel = THREE.MathUtils.clamp(progress, 0, 1);
  }

  function middleFocus() {
    return camera.position.distanceTo(lookAt) - 2.6;
  }

  function focusAt(x, y) {
    if (style.aperture <= 0 || travelSmooth > 0.05) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera({ x: 2 * x / width - 1, y: 1 - 2 * y / height }, camera);
    const [hit] = ray.intersectObjects(keyMeshes, false);
    if (!hit) {
      if (city?.visible && ray.intersectObject(city).length) return CITY_FOCUS;
      return null;
    }
    // The lens measures depth along the camera axis, not distance along the ray.
    const depth = -hit.point.applyMatrix4(camera.matrixWorldInverse).z;
    const offset = THREE.MathUtils.clamp(depth - middleFocus(), -12, 12);
    // A tap on a distant key while looking into the city should still bring us back.
    if (style.city && style.focusOffset > CITY_START && offset > CITY_START) return 0;
    return Math.round(offset * 10) / 10;
  }

  // ---- Playing ----------------------------------------------------------------------------------------------
  function noteOn(midi, vel, dur, sustain, now) {
    const key = keys.get(midi);
    if (!key) return;
    key.downUntil = now + dur;
    if (action && style.action) action.strike(midi, vel, now);
  }

  function holdStill(midis) {
    for (const midi of midis) {
      const key = keys.get(midi);
      if (key) key.downUntil = Infinity;
    }
  }

  function releaseAll() {
    for (const key of keys.values()) key.downUntil = -1;
  }

  function frame(now, dt, motion) {
    // Keys ease down fast and come back up a little slower.
    for (const key of keys.values()) {
      const down = now < key.downUntil;
      key.press += ((down ? 1 : 0) - key.press) * (1 - Math.exp(-dt * (down ? 46 : 22)));
      key.group.rotation.x = key.press * (key.isBlack ? 0.11 : 0.09) * style.keyTravel;
    }

    travelSmooth += (travel - travelSmooth) * (1 - Math.exp(-dt * 7));
    const p = travelSmooth * travelSmooth * (3 - 2 * travelSmooth);

    for (const wisp of smoke) {
      wisp.sprite.position.x = wisp.home + Math.sin(now * 0.05 + wisp.phase) * 6;
      wisp.sprite.material.rotation += dt * 0.012;
      wisp.sprite.material.opacity = (0.05 + 0.025 * Math.sin(now * 0.11 + wisp.phase)) * (1 - p) * style.haze;
    }

    if (motion && style.dust) {
      const positions = dustGeometry.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let y = positions.getY(i) + dt * (0.05 + (i % 7) * 0.012);
        if (y > 14) y = 0;
        positions.setY(i, y);
        positions.setX(i, positions.getX(i) + Math.sin(now * 0.3 + i) * dt * 0.05);
      }
      positions.needsUpdate = true;
    }

    if (motion && style.drift) lightHome.position.set(-20 + Math.sin(now * 0.09) * 5, 30, 24 + Math.cos(now * 0.07) * 2); // like traffic passing outside
    else lightHome.position.set(-20, 30, 24);
    windowLight.position.copy(lightHome.position);
    windowLight.target.position.copy(lightHome.target);

    // The casework belongs to the opening shot; over the page only the keys and their light remain.
    const showAction = Boolean(action && style.action);
    backdrop.opacity = bedMaterial.opacity = lacquer.opacity = 1 - p;
    fallboard.visible = !showAction && p < 0.995;
    if (reflection) {
      reflection.visible = fallboard.visible && style.reflection > 0;
      reflection.material.uniforms.strength.value = style.reflection * (1 - p) ** 2;
    }
    bed.visible = rail.visible = cheeks[0].visible = cheeks[1].visible = p < 0.995;
    dust.material.opacity = 0.35 * (1 - p);
    if (action) {
      action.setOpacity(showAction ? (style.actionOverPage ? 1 : 1 - p) : 0);
      if (showAction) action.frame(now, dt);
    }

    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
    camera.position.lerpVectors(hero.position, band.position, p);
    camera.position.x += pointer.sx * 1.1 * (1 - p);
    camera.position.y += pointer.sy * -0.5 * (1 - p);
    if (motion && style.handheld > 0) {
      // Never perfectly still: a slow, small sway, as if the camera were held rather than bolted down.
      const sway = style.handheld * (0.35 - 0.2 * p);
      camera.position.x += (Math.sin(now * 0.43) + Math.sin(now * 1.07 + 1.3) * 0.5) * sway;
      camera.position.y += (Math.sin(now * 0.37 + 2.1) + Math.sin(now * 0.91) * 0.5) * sway * 0.6;
    }
    lookAt.lerpVectors(hero.target, band.target, p);
    camera.lookAt(lookAt);
    // Gate weave: the whole picture sits a fraction of a pixel differently on each frame.
    const weave = motion ? style.weave * 1.6 : 0;
    camera.setViewOffset(
      width,
      frameHeight,
      -shift.x * (1 - p) * width + (Math.random() - 0.5) * weave,
      -shift.y * (1 - p) * frameHeight + (Math.random() - 0.5) * weave,
      width,
      height
    );
    // Lamp flicker: the exposure wavers a few percent.
    renderer.toneMappingExposure = 1.05 * (1 + (motion ? style.flicker * 0.09 * (Math.random() - 0.5 + Math.sin(now * 7.3) * 0.4) : 0));

    if (style.rain > 0 || style.palm > 0) {
      const time = motion ? now : 0;
      const rain = style.showers ? style.rain * showerStrength(time) : style.rain;
      wetWindow.project(renderer, pattern, rain, time, style.palm);
    }
    // Give the eye a moment to follow the longer pull into the reflection.
    const pulling = style.city && Math.max(style.focusOffset, focusOffset) > CITY_START;
    const nextFocus = THREE.MathUtils.damp(focusOffset, style.focusOffset, 5, dt);
    if (!motion) focusOffset = style.focusOffset;
    else if (pulling) focusOffset += THREE.MathUtils.clamp(nextFocus - focusOffset, -4 * dt, 4 * dt);
    else focusOffset = nextFocus;
    if (city) {
      city.visible = style.city && reflection?.visible && style.aperture > 0;
      const uniforms = city.material.uniforms;
      uniforms.reveal.value = THREE.MathUtils.smoothstep(focusOffset, CITY_START, CITY_FOCUS);
      uniforms.strength.value = style.reflection * (1 - p) ** 2;
      uniforms.time.value = motion ? now : 0;
    }
    if (style.aperture > 0 || print) {
      lens.render(renderer, scene, middleFocus() + focusOffset, style.aperture * (1 - p));
    } else {
      renderer.render(scene, camera);
    }
  }

  applyStyle(style);
  function setFocus(offset) {
    style.focusOffset = offset;
  }

  return { frame, resize, noteOn, holdStill, releaseAll, setScroll, setPointer, focusAt, setFocus, setPrint, applyStyle, camera, hero, band };
}

// What the window light shines through, as a picture the light projects: white lets light through, black blocks it.
function lightPattern(pattern, count, softness) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  c.filter = `blur(${softness}px)`;
  c.fillStyle = "#fff";

  if (pattern === "blinds") {
    // Bright slats with soft edges, and the shadow of the pull cord.
    const pitch = size / count;
    for (let i = 0; i < count; i++) c.fillRect(-10, i * pitch + pitch * 0.22, size + 20, pitch * 0.56);
    c.fillStyle = "#000";
    c.fillRect(size * 0.69, 0, 4, size);
  } else if (pattern === "window") {
    // A tall paned window: a bright rectangle crossed by its glazing bars.
    const columns = Math.max(2, Math.round(count / 6));
    const rows = Math.max(2, Math.round(count / 4));
    const left = size * 0.22;
    const top = size * 0.1;
    const w = size * 0.56;
    const h = size * 0.8;
    c.fillRect(left, top, w, h);
    c.fillStyle = "#000";
    for (let i = 1; i < columns; i++) c.fillRect(left + (w * i) / columns - 5, top, 10, h);
    for (let i = 1; i < rows; i++) c.fillRect(left, top + (h * i) / rows - 5, w, 10);
  } else if (pattern === "slit") {
    // One blade of light, as through a door left ajar.
    const thickness = size * Math.min(0.3, 1.6 / count);
    c.fillRect(-10, size / 2 - thickness / 2, size + 20, thickness);
  } else if (pattern === "leaves") {
    // Light through a tree outside: bright, broken up by overlapping leaf shadows.
    c.fillRect(0, 0, size, size);
    c.fillStyle = "#000";
    let seed = 5;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < count * 34; i++) {
      c.beginPath();
      c.ellipse(random() * size, random() * size, 5 + random() * 13, 3 + random() * 6, random() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    c.fillRect(0, 0, size, size); // plain: a bare pool of light
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.center.set(0.5, 0.5);
  return texture;
}

// Soft uneven smoke: a handful of blurred blobs that fade to nothing at the edges.
function smokeMap() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  let seed = 11;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 26; i++) {
    const x = size * (0.28 + random() * 0.44);
    const y = size * (0.3 + random() * 0.4);
    const r = size * (0.1 + random() * 0.16);
    const blob = c.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, "rgba(255,255,255,0.13)");
    blob.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = blob;
    c.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
