import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CHECK, FALL, RISE, hammerLift, stringLength } from "./motion.js";

// The working part of the piano, behind the keys: a hammer and a string for every note, and the dampers
// that lift while a note is held. Same units as the scene: one white key is 1 wide, the keys end at z = 0.

const STRING_Y = 2.45;
const STRING_START = -1.2;
const PIVOT_Y = 1.5;
const PIVOT_Z = -9;
const SHANK = 5.7; // hammer head sits this far in front of its pivot
const REST = 0.24; // how far a resting hammer hangs below the string, in radians
const DAMPER_Z = -6.6;
const LAST_DAMPER = 88; // the top notes have no dampers on a real piano either
const WOUND_BELOW = 48; // bass strings are copper-wound

function painted(geometry, hex) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const color = new THREE.Color(hex);
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return flat;
}

export function buildAction({ keys, leftEdge, rightEdge }) {
  const group = new THREE.Group();
  const midX = (leftEdge + rightEdge) / 2;
  const span = rightEdge - leftEdge;
  const notes = [...keys.entries()].map(([midi, key]) => ({ midi, x: key.x, key, struck: -10, vel: 0, lift: 0, ring: 0, damper: 0 }));
  const materials = [];
  const material = (options) => {
    const made = new THREE.MeshStandardMaterial({ transparent: true, ...options });
    materials.push(made);
    return made;
  };

  // The dark board everything sits over. It catches the window light and the hammers' shadows.
  const board = new THREE.Mesh(new THREE.PlaneGeometry(span + 160, 420), material({ color: 0x0b0e14, roughness: 0.62, metalness: 0.1 }));
  board.rotation.x = -Math.PI / 2;
  board.position.set(midX, -0.2, -205);
  board.receiveShadow = true;

  // A low strip of black behind the keys, and the rail the hammers hinge on.
  const lacquer = material({ color: 0x0a0e15, roughness: 0.22, metalness: 0.15 });
  const strip = new THREE.Mesh(new RoundedBoxGeometry(span + 3, 1.4, 0.7, 3, 0.12), lacquer);
  strip.position.set(midX, 0.5, -0.36);
  const hinge = new THREE.Mesh(new THREE.BoxGeometry(span + 1, 1.1, 1), material({ color: 0x1a1410, roughness: 0.6 }));
  hinge.position.set(midX, PIVOT_Y - 0.45, PIVOT_Z - 0.3);
  strip.castShadow = strip.receiveShadow = hinge.castShadow = hinge.receiveShadow = true;

  // One hammer: a maple shank, a wooden head, and the felt that meets the string.
  const shank = new THREE.BoxGeometry(0.13, 0.13, SHANK);
  shank.translate(0, 0, SHANK / 2);
  const head = new THREE.BoxGeometry(0.26, 0.85, 0.34);
  head.translate(0, 0.3, SHANK);
  const felt = new RoundedBoxGeometry(0.34, 0.5, 0.56, 3, 0.16);
  felt.translate(0, 0.68, SHANK);
  const hammerGeometry = mergeGeometries([painted(shank, 0x5f4a33), painted(head, 0x403123), painted(felt, 0xb9b3a4)]);
  const hammers = new THREE.InstancedMesh(hammerGeometry, material({ vertexColors: true, roughness: 0.85 }), notes.length);
  hammers.castShadow = hammers.receiveShadow = true;
  hammers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const strings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material({ color: 0xffffff, roughness: 0.38, metalness: 0.35 }), notes.length);
  strings.receiveShadow = true;
  strings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const steel = new THREE.Color(0x9aa7b8);
  const copper = new THREE.Color(0xa8663a);
  const bright = new THREE.Color(0xffffff);

  const damped = notes.filter((note) => note.midi <= LAST_DAMPER);
  const damperGeometry = new RoundedBoxGeometry(0.52, 0.42, 1.25, 2, 0.1);
  const dampers = new THREE.InstancedMesh(damperGeometry, material({ color: 0x0c0f15, roughness: 0.3, metalness: 0.1 }), damped.length);
  dampers.castShadow = true;
  dampers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  group.add(board, strip, hinge, strings, hammers, dampers);

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const axis = new THREE.Vector3(1, 0, 0);
  const tint = new THREE.Color();

  function placeString(note, index) {
    const length = stringLength(note.midi);
    const wound = note.midi < WOUND_BELOW;
    const width = (wound ? 0.1 : 0.05) * (1 + note.ring * 1.6); // a sounding string blurs wider
    position.set(note.x, STRING_Y + 0.03, STRING_START - length / 2);
    scale.set(width, wound ? 0.1 : 0.05, length);
    strings.setMatrixAt(index, matrix.compose(position, rotation.identity(), scale));
    strings.setColorAt(index, tint.copy(wound ? copper : steel).lerp(bright, note.ring * 0.5));
    scale.set(1, 1, 1);
  }

  function placeHammer(note, index) {
    position.set(note.x, PIVOT_Y, PIVOT_Z);
    rotation.setFromAxisAngle(axis, REST * (1 - note.lift));
    hammers.setMatrixAt(index, matrix.compose(position, rotation, scale));
  }

  function placeDamper(note, index) {
    position.set(note.x, STRING_Y + 0.27 + note.damper * 0.4, DAMPER_Z);
    dampers.setMatrixAt(index, matrix.compose(position, rotation.identity(), scale));
  }

  notes.forEach(placeString);
  notes.forEach(placeHammer);
  damped.forEach(placeDamper);

  function strike(midi, vel, now) {
    const note = notes[midi - notes[0].midi];
    if (!note) return;
    note.struck = now;
    note.vel = vel;
  }

  function frame(now, dt) {
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      const since = now - note.struck;
      const held = now < note.key.downUntil;
      const before = note.lift;
      if (since < RISE + FALL) {
        note.lift = hammerLift(since);
        if (since >= RISE && since - dt < RISE) note.ring = 0.45 + note.vel * 0.55;
      } else {
        note.lift += ((held ? CHECK : 0) - note.lift) * (1 - Math.exp(-dt * 16));
      }
      if (Math.abs(note.lift - before) > 0.0005) placeHammer(note, i);
      if (note.ring > 0.004) {
        note.ring *= Math.exp(-dt * (held ? 0.9 : 7));
        placeString(note, i);
      }
    }
    for (let i = 0; i < damped.length; i++) {
      const note = damped[i];
      const target = now < note.key.downUntil ? 1 : 0;
      if (Math.abs(target - note.damper) < 0.001) continue;
      note.damper += (target - note.damper) * (1 - Math.exp(-dt * 30));
      placeDamper(note, i);
    }
    hammers.instanceMatrix.needsUpdate = true;
    strings.instanceMatrix.needsUpdate = true;
    strings.instanceColor.needsUpdate = true;
    dampers.instanceMatrix.needsUpdate = true;
  }

  function setOpacity(opacity) {
    group.visible = opacity > 0.005;
    for (const made of materials) made.opacity = opacity;
  }

  return { group, strike, frame, setOpacity };
}
