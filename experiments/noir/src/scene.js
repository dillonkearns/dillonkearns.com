import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Units: one white key is 1 wide. The keys' back edge sits on z = 0 (the fallboard) and they reach toward +z.
const FIRST_MIDI = 21; // A0
const LAST_MIDI = 108; // C8
const CENTER_WHITE = 27; // which white key sits at x = 0 (the G above middle C)
const WHITE_LENGTH = 6.4;
const BLACK_LENGTH = 4.1;
const INK = 0x05080d;
const WARM = new THREE.Color(0xffa64d);
// Extra light on played notes. Both off for now: the keys moving in the window light carry it on their own.
const NOTE_GLOW = false; // sounding keys glow amber and spill warm light on their neighbours
const NOTE_SMOKE = false; // a puff of warm smoke lifts off each sounding key
const BLACK_OFFSET = { 1: -0.1, 3: 0.1, 6: -0.14, 8: 0, 10: 0.14 };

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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 1200);

  // ---- The room's light -------------------------------------------------------------------------------------
  const sky = new THREE.HemisphereLight(0x6f8fc4, 0x020305, 0.22);
  scene.add(sky);

  const windowLight = new THREE.SpotLight(0xcfe0ff, 5.6, 0, 0.42, 0.12, 0);
  windowLight.position.set(-20, 30, 24);
  windowLight.target.position.set(1, 0, 1.5);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(2048, 2048);
  windowLight.shadow.camera.near = 8;
  windowLight.shadow.camera.far = 420;
  windowLight.shadow.bias = -0.0004;
  windowLight.shadow.radius = 1.5;
  windowLight.map = blindsTexture();
  scene.add(windowLight, windowLight.target);

  const rim = new THREE.DirectionalLight(0x7fa3e0, 0.35);
  rim.position.set(30, 8, -6);
  scene.add(rim);

  // Warm spill from whichever keys are sounding.
  const glow = new THREE.PointLight(WARM, 0, 9, 1.6);
  glow.position.set(0, 1.4, 1.2);
  scene.add(glow);

  // ---- The piano --------------------------------------------------------------------------------------------
  const whiteGeometry = new RoundedBoxGeometry(0.955, 1, WHITE_LENGTH, 3, 0.07);
  whiteGeometry.translate(0, -0.5, WHITE_LENGTH / 2);
  const blackGeometry = new RoundedBoxGeometry(0.56, 1, BLACK_LENGTH, 3, 0.09);
  blackGeometry.translate(0, 0, BLACK_LENGTH / 2);
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.32, metalness: 0, emissive: WARM, emissiveIntensity: 0 });
  const blackMaterial = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.22, metalness: 0.1, emissive: WARM, emissiveIntensity: 0 });

  const keys = new Map(); // midi -> { group, material, isBlack, x, press, glow, downUntil, vel }
  let whiteIndex = 0;
  for (let midi = FIRST_MIDI; midi <= LAST_MIDI; midi++) {
    const pitchClass = midi % 12;
    const isBlack = pitchClass in BLACK_OFFSET;
    const x = isBlack ? whiteIndex - CENTER_WHITE + BLACK_OFFSET[pitchClass] : whiteIndex - CENTER_WHITE + 0.5;
    const material = (isBlack ? blackMaterial : whiteMaterial).clone();
    const mesh = new THREE.Mesh(isBlack ? blackGeometry : whiteGeometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = new THREE.Group(); // pivots at the back of the key, like the real balance point
    group.position.set(x, 0, 0);
    group.add(mesh);
    scene.add(group);
    keys.set(midi, { group, material, isBlack, x, press: 0, glow: 0, downUntil: -1, vel: 0 });
    if (!isBlack) whiteIndex++;
  }
  const leftEdge = -CENTER_WHITE;
  const rightEdge = whiteIndex - CENTER_WHITE;
  const midX = (leftEdge + rightEdge) / 2;
  const span = rightEdge - leftEdge;

  const lacquer = new THREE.MeshStandardMaterial({ color: 0x0a0e15, roughness: 0.2, metalness: 0.15, transparent: true, emissive: 0x06090f, emissiveIntensity: 1 });
  const bedMaterial = new THREE.MeshStandardMaterial({ color: 0x06080c, roughness: 0.9, transparent: true, emissive: 0x05080d, emissiveIntensity: 1 });

  const backdrop = lacquer.clone();
  const fallboard = new THREE.Mesh(new THREE.PlaneGeometry(span + 60, 70), backdrop);
  fallboard.position.set(midX, 33, -0.02);
  fallboard.receiveShadow = true;

  const bed = new THREE.Mesh(new THREE.PlaneGeometry(span + 60, 40), bedMaterial);
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(midX, -1.02, 10);
  bed.receiveShadow = true;

  const rail = new THREE.Mesh(new RoundedBoxGeometry(span + 6, 1.4, 1.6, 3, 0.2), lacquer); // key slip in front of the keys
  rail.position.set(midX, -0.95, WHITE_LENGTH + 0.95);
  rail.castShadow = rail.receiveShadow = true;

  const cheekGeometry = new RoundedBoxGeometry(3, 2.6, WHITE_LENGTH + 1.8, 3, 0.25);
  const cheeks = [leftEdge - 1.56, rightEdge + 1.56].map((x) => {
    const cheek = new THREE.Mesh(cheekGeometry, lacquer);
    cheek.position.set(x, 0.1, (WHITE_LENGTH + 1.7) / 2);
    cheek.castShadow = cheek.receiveShadow = true;
    return cheek;
  });
  scene.add(fallboard, bed, rail, ...cheeks);

  // ---- The room at the end of the page: the rest of the grand piano, in a bar after closing ---------------------
  const FLOOR = -31; // the keys sit about 73cm off the floor
  const roomParts = [];
  const roomMaterial = (options) => {
    const material = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0, ...options });
    roomParts.push(material);
    return material;
  };
  const room = new THREE.Group();
  room.visible = false;
  scene.add(room);
  const place = (geometry, material, x, y, z, shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    room.add(mesh);
    return mesh;
  };

  const grandLacquer = roomMaterial({ color: 0x0a0d13, roughness: 0.16, metalness: 0.2 });
  const xl = leftEdge - 3.1;
  const xr = rightEdge + 3.1;
  const outline = new THREE.Shape(); // the case seen from above: straight bass side, round tail, curved treble side
  outline.moveTo(xl, 0);
  outline.lineTo(xl, 76);
  outline.quadraticCurveTo(xl, 88, xl + 11, 88);
  outline.quadraticCurveTo(xl + 23, 88, xl + 25, 74);
  outline.bezierCurveTo(xl + 28, 50, xr, 52, xr, 28);
  outline.lineTo(xr, 0);
  outline.closePath();
  const RIM_TOP = 4.6;
  const RIM_HEIGHT = 12.5;

  const caseGeometry = new THREE.ExtrudeGeometry(outline, { depth: RIM_HEIGHT, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 24 });
  caseGeometry.rotateX(-Math.PI / 2);
  place(caseGeometry, grandLacquer, 0, RIM_TOP - RIM_HEIGHT, 0);

  const plateGeometry = new THREE.ShapeGeometry(outline, 24); // the gold iron plate you see under the lid
  plateGeometry.rotateX(-Math.PI / 2);
  const plate = place(plateGeometry, roomMaterial({ color: 0x8c6a33, roughness: 0.45, metalness: 0.85 }), 0, RIM_TOP + 0.3, 0, false);
  plate.scale.set(0.95, 1, 0.95);
  plate.position.x = midX * 0.05;

  const lidGeometry = new THREE.ExtrudeGeometry(outline, { depth: 0.7, bevelEnabled: false, curveSegments: 24 });
  lidGeometry.rotateX(-Math.PI / 2);
  lidGeometry.translate(-xl, 0, 0); // hinge along the bass side
  const lid = place(lidGeometry, grandLacquer, xl, RIM_TOP + 0.45, 0);
  lid.rotation.z = 0.62;
  const prop = place(new THREE.CylinderGeometry(0.22, 0.22, 27, 8), grandLacquer, xr - 5, RIM_TOP + 12.5, -20);
  prop.rotation.z = 0.32;

  place(new THREE.BoxGeometry(xr - xl, 6.4, 8.6), grandLacquer, midX, -4.3, 4.3); // key bed under the keys
  const desk = place(new THREE.BoxGeometry(27, 9, 0.5), grandLacquer, midX, RIM_TOP + 4.6, -5);
  desk.rotation.x = -0.28;
  const legGeometry = new THREE.CylinderGeometry(2, 1.1, RIM_TOP - RIM_HEIGHT - FLOOR, 12);
  for (const [x, z] of [[xl + 4, -3], [xr - 4, -3], [xl + 12, -80]]) {
    place(legGeometry, grandLacquer, x, (RIM_TOP - RIM_HEIGHT + FLOOR) / 2, z);
  }
  place(new THREE.BoxGeometry(5, 21, 1.6), grandLacquer, midX, FLOOR + 12.5, -3.5); // pedal lyre
  place(new RoundedBoxGeometry(24, 2.2, 10, 3, 0.6), roomMaterial({ color: 0x0c0f15, roughness: 0.6 }), midX, FLOOR + 20, 20); // bench
  for (const [x, z] of [[-11, 16], [11, 16], [-11, 24], [11, 24]]) {
    place(new THREE.BoxGeometry(1.2, 19, 1.2), grandLacquer, midX + x, FLOOR + 9.5, z);
  }

  const floorMaterial = roomMaterial({ color: 0x141922, roughness: 0.38, metalness: 0.1 });
  const floor = place(new THREE.PlaneGeometry(900, 900), floorMaterial, 0, FLOOR, -40, false);
  floor.rotation.x = -Math.PI / 2;
  const wallMaterial = roomMaterial({ color: 0x0d1118, roughness: 0.85 });
  place(new THREE.PlaneGeometry(900, 190), wallMaterial, 0, FLOOR + 95, -185, false);

  // The bar along the back wall: counter, stools, bottles against a low amber light.
  const barDark = roomMaterial({ color: 0x07090d, roughness: 0.5 });
  const BAR_X = -245;
  place(new THREE.BoxGeometry(150, 47, 12), barDark, BAR_X, FLOOR + 23.5, -140);
  place(new THREE.BoxGeometry(154, 1.6, 16), roomMaterial({ color: 0x1a1410, roughness: 0.25, metalness: 0.3 }), BAR_X, FLOOR + 47.8, -139);
  const shelfGlow = new THREE.MeshBasicMaterial({ color: 0xff9a45, transparent: true, opacity: 0, toneMapped: false, fog: false });
  place(new THREE.PlaneGeometry(140, 30), shelfGlow, BAR_X, FLOOR + 72, -184, false);
  place(new THREE.BoxGeometry(146, 1.4, 6), barDark, BAR_X, FLOOR + 57, -181);
  for (let i = 0; i < 30; i++) {
    const tall = 10 + ((i * 7) % 5) * 1.6;
    place(new THREE.CylinderGeometry(0.7, 1.7, tall, 8), barDark, BAR_X - 66 + i * 4.55, FLOOR + 57.7 + tall / 2, -180.5, false);
  }
  for (let i = 0; i < 5; i++) {
    const x = BAR_X - 52 + i * 26;
    place(new THREE.CylinderGeometry(5.5, 5.5, 1.6, 20), barDark, x, FLOOR + 32, -124);
    place(new THREE.CylinderGeometry(0.6, 0.6, 32, 8), barDark, x, FLOOR + 16, -124);
    place(new THREE.CylinderGeometry(4.6, 4.6, 0.6, 20), barDark, x, FLOOR + 0.3, -124);
  }
  const barLight = new THREE.PointLight(0xff9a45, 0, 260, 1.4);
  barLight.position.set(BAR_X + 10, FLOOR + 70, -160);
  room.add(barLight);

  // Two small tables with a candle each, between the piano and the bar.
  const candles = [];
  for (const [x, z] of [[-125, -75], [-95, 5]]) {
    place(new THREE.CylinderGeometry(14, 14, 1.2, 28), barDark, x, FLOOR + 31, z);
    place(new THREE.CylinderGeometry(1, 1, 31, 8), barDark, x, FLOOR + 15.5, z);
    place(new THREE.CylinderGeometry(7, 7, 0.8, 20), barDark, x, FLOOR + 0.4, z);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0, toneMapped: false, fog: false }));
    flame.position.set(x, FLOOR + 33.4, z);
    room.add(flame);
    candles.push(flame);
  }
  const candleLight = new THREE.PointLight(0xffa050, 0, 60, 1.6);
  candleLight.position.set(-95, FLOOR + 36, 5);
  room.add(candleLight);

  // ---- Smoke hanging in the window light, and a soft warm breath of it over whichever keys are sounding --------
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
  const puffs = Array.from({ length: 28 }, () => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: smokeTexture, color: 0xff9a45, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })
    );
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, start: -10, vel: 0, drift: 0 };
  });
  let nextPuff = 0;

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

  // ---- Camera: a low look down the keyboard, easing on scroll to a flat band of keys under the page ----------
  const hero = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  const band = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  const wide = { position: new THREE.Vector3(), target: new THREE.Vector3() }; // the whole room, at the very end
  let aspect = 1;
  let width = 1;
  let height = 1;
  const shift = { x: 0, y: 0 }; // slides the opening shot aside so the name has dark room to sit in

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    aspect = width / height;
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    if (aspect >= 1) {
      hero.position.set(-17.5, 8.2, 15.5);
      hero.target.set(0.5, 0.2, 2.4);
      shift.x = 0.2;
      shift.y = 0.1;
    } else {
      shift.x = 0;
      shift.y = 0.2;
      hero.position.set(-17, 12.5, 16);
      hero.target.set(-0.5, 0.4, 2);
    }

    // Band: face the keys almost head-on and pull back until a comfortable stretch of keyboard spans the screen.
    const keysAcross = aspect >= 1 ? Math.min(52, 22 + aspect * 9) : 15;
    const distance = keysAcross / (2 * tanHalf * aspect);
    const viewHeight = 2 * tanHalf * distance;
    const lift = aspect >= 1 ? 0.375 : 0.46; // how far above the keys the camera aims, which drops them to the window's bottom edge
    band.target.set(0, viewHeight * lift, 0);
    band.position.set(0, viewHeight * lift + distance * 0.2, distance);

    wide.target.set(-22, -8, -42);
    wide.position.set(88, 26, 92).sub(wide.target).multiplyScalar(Math.max(1.22, 0.8 / aspect)).add(wide.target);
  }

  const lookAt = new THREE.Vector3();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let travel = 0; // 0 = hero, 1 = band
  let travelSmooth = 0;
  let finale = 0; // 0 = band, 1 = the whole room
  let finaleSmooth = 0;
  const lightHome = { position: new THREE.Vector3(), target: new THREE.Vector3(1, 0, 1.5) };
  const lightRoom = { position: new THREE.Vector3(150, 125, 30), target: new THREE.Vector3(-30, FLOOR, -40) };
  const scratch = new THREE.Vector3();

  function setPointer(x, y) {
    pointer.x = x;
    pointer.y = y;
  }

  function setScroll(progress, end = 0) {
    travel = THREE.MathUtils.clamp(progress, 0, 1);
    finale = THREE.MathUtils.clamp(end, 0, 1);
  }

  // ---- Playing ----------------------------------------------------------------------------------------------
  function noteOn(midi, vel, dur, sustain, now) {
    const key = keys.get(midi);
    if (!key) return;
    key.downUntil = now + dur;
    key.vel = vel;
    key.glow = Math.max(key.glow, 0.35 + vel * 0.65);

    if (!NOTE_SMOKE) return;
    const puff = puffs[nextPuff];
    nextPuff = (nextPuff + 1) % puffs.length;
    puff.start = now;
    puff.vel = vel;
    puff.drift = (midi % 5) * 0.12 - 0.24;
    puff.sprite.visible = true;
    puff.sprite.position.set(key.x, 1.3, key.isBlack ? 1.2 : 2.2);
    puff.sprite.material.rotation = midi * 0.9;
  }

  function holdStill(midis) {
    for (const midi of midis) {
      const key = keys.get(midi);
      if (key) {
        key.downUntil = Infinity;
        key.vel = 0.6;
        key.glow = 0.7;
      }
    }
  }

  function releaseAll() {
    for (const key of keys.values()) key.downUntil = -1;
  }

  function frame(now, dt, motion) {
    // Keys ease down fast and come back up a little slower.
    let glowX = 0;
    let glowWeight = 0;
    for (const key of keys.values()) {
      const down = now < key.downUntil;
      const target = down ? 1 : 0;
      key.press += (target - key.press) * (1 - Math.exp(-dt * (down ? 46 : 22)));
      key.group.rotation.x = key.press * (key.isBlack ? 0.11 : 0.09);
      if (!down) key.glow *= Math.exp(-dt * 2.6);
      else key.glow = Math.max(0.25, key.glow * Math.exp(-dt * 0.5));
      key.material.emissiveIntensity = NOTE_GLOW ? key.glow * (key.isBlack ? 0.55 : 0.5) : 0;
      if (key.glow > 0.02) {
        glowX += key.x * key.glow;
        glowWeight += key.glow;
      }
    }
    if (glowWeight > 0) glow.position.x += (glowX / glowWeight - glow.position.x) * (1 - Math.exp(-dt * 5));
    glow.intensity += ((NOTE_GLOW ? Math.min(glowWeight, 3) * 1.1 : 0) - glow.intensity) * (1 - Math.exp(-dt * 8));

    travelSmooth += (travel - travelSmooth) * (1 - Math.exp(-dt * 7));
    const p = travelSmooth * travelSmooth * (3 - 2 * travelSmooth);
    finaleSmooth += (finale - finaleSmooth) * (1 - Math.exp(-dt * 5));
    const q = finaleSmooth * finaleSmooth * (3 - 2 * finaleSmooth);

    // Warm smoke over the sounding keys: swells, drifts up a little, and is gone in a couple of seconds.
    for (const puff of puffs) {
      if (!puff.sprite.visible) continue;
      const age = (now - puff.start) / 2.4;
      if (age >= 1) {
        puff.sprite.visible = false;
        continue;
      }
      const size = 2.5 + age * 6.5;
      puff.sprite.scale.set(size * 1.25, size, 1);
      puff.sprite.position.y = 1.3 + age * 2.6;
      puff.sprite.position.x += puff.drift * dt;
      puff.sprite.material.opacity = (0.1 + puff.vel * 0.16) * Math.sin(Math.min(1, age * 5) * Math.PI * 0.5) * (1 - age) * (1 - age);
    }
    for (const wisp of smoke) {
      wisp.sprite.position.x = wisp.home + Math.sin(now * 0.05 + wisp.phase) * 6;
      wisp.sprite.material.rotation += dt * 0.012;
      wisp.sprite.material.opacity = (0.05 + 0.025 * Math.sin(now * 0.11 + wisp.phase)) * Math.max(1 - p, q);
    }

    if (motion) {
      lightHome.position.set(-20 + Math.sin(now * 0.09) * 5, 30, 24 + Math.cos(now * 0.07) * 2); // drifts, like traffic passing outside
      const positions = dustGeometry.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        let y = positions.getY(i) + dt * (0.05 + (i % 7) * 0.012);
        if (y > 14) y = 0;
        positions.setY(i, y);
        positions.setX(i, positions.getX(i) + Math.sin(now * 0.3 + i) * dt * 0.05);
      }
      positions.needsUpdate = true;
    }

    if (!motion) lightHome.position.set(-20, 30, 24);
    windowLight.position.lerpVectors(lightHome.position, lightRoom.position, q);
    windowLight.target.position.lerpVectors(lightHome.target, lightRoom.target, q);
    windowLight.angle = THREE.MathUtils.lerp(0.42, 0.62, q);
    windowLight.intensity = THREE.MathUtils.lerp(5.6, 7.5, q);
    sky.intensity = THREE.MathUtils.lerp(0.22, 0.55, q);
    scene.fog.density = THREE.MathUtils.lerp(0.011, 0.0017, q);

    // The casework belongs to the opening shot; over the page only the keys and their light remain,
    // until the very end, when the whole instrument and its room come up around them.
    backdrop.opacity = bedMaterial.opacity = 1 - p;
    fallboard.visible = bed.visible = p < 0.995;
    lacquer.opacity = Math.max(1 - p, q);
    rail.visible = cheeks[0].visible = cheeks[1].visible = lacquer.opacity > 0.005;
    room.visible = q > 0.005;
    for (const material of roomParts) material.opacity = q;
    shelfGlow.opacity = q * 0.75;
    barLight.intensity = q * 900;
    candleLight.intensity = q * (38 + Math.sin(now * 9) * 3 + Math.sin(now * 23) * 2);
    for (const flame of candles) flame.material.opacity = q;
    dust.material.opacity = 0.35 * (1 - p);

    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
    camera.position.lerpVectors(hero.position, band.position, p).lerp(wide.position, q);
    camera.position.x += pointer.sx * (1.1 * (1 - p) + 5 * q);
    camera.position.y += pointer.sy * (-0.5 * (1 - p) - 2 * q);
    lookAt.lerpVectors(hero.target, band.target, p).lerp(wide.target, q);
    camera.lookAt(lookAt);
    camera.setViewOffset(width, height, -shift.x * (1 - p) * width, -shift.y * (1 - p) * height, width, height);

    renderer.render(scene, camera);
  }

  resize();
  return { frame, resize, noteOn, holdStill, releaseAll, setScroll, setPointer, camera, hero, band };
}

// Light through window blinds: bright slats with soft edges, and the shadow of the pull cord.
function blindsTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  const slats = 20;
  const pitch = size / slats;
  c.filter = "blur(1px)";
  c.fillStyle = "#fff";
  for (let i = 0; i < slats; i++) c.fillRect(-10, i * pitch + pitch * 0.22, size + 20, pitch * 0.56);
  c.fillStyle = "#000";
  c.fillRect(size * 0.69, 0, 4, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.center.set(0.5, 0.5);
  texture.rotation = 0.5;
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
