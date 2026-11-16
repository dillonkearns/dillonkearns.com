import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// The rest of the grand piano, built around the keyboard that is already in the scene.
// Units: one white key is 1 wide (about 2.35cm). The keys' back edge is z = 0; the case runs back toward -z.
//
//   group      where the parts go
//   fade       registers a material so the scene can fade the whole room in
//   envMap     soft reflections for the lacquer and brass
//   xl, xr     outer left (bass) and right (treble) edges of the case
//   rimTop     height of the top of the rim; rimHeight its depth; floor the floor's height

const LENGTH = 72; // about a six-foot grand, measured from the back of the keys
const LID_ANGLE = 0.6;
const WALL = 1.7;

export function buildGrand({ group, fade, envMap, xl, xr, rimTop, rimHeight, floor }) {
  const midX = (xl + xr) / 2;
  const rimBottom = rimTop - rimHeight;

  const lacquer = fade(new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 0.07, metalness: 0, envMap, envMapIntensity: 0.85 }));
  const brass = fade(new THREE.MeshStandardMaterial({ color: 0xb08a45, roughness: 0.3, metalness: 1, envMap, envMapIntensity: 0.9 }));
  const gold = fade(new THREE.MeshStandardMaterial({ color: 0x9a7434, roughness: 0.42, metalness: 0.9, envMap, envMapIntensity: 0.5 }));
  const spruce = fade(new THREE.MeshStandardMaterial({ color: 0x4d3417, roughness: 0.7 }));
  const felt = fade(new THREE.MeshStandardMaterial({ color: 0x4a1014, roughness: 1 }));
  const leather = fade(new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.6, envMap, envMapIntensity: 0.15 }));
  const matte = fade(new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9 }));

  const add = (geometry, material, x = 0, y = 0, z = 0, castShadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // A round bar between two points: lid prop, braces, pedal rods.
  const rod = (from, to, radius, material) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const mesh = add(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return mesh;
  };

  // Shapes are drawn from above as (x, depth) and then laid flat: depth runs back into the room.
  const flat = (geometry) => geometry.rotateX(-Math.PI / 2);

  // ---- Case: a hollow rim, with the soundboard, iron plate and strings down inside it ------------------------
  const outer = outline(xl, xr, LENGTH, 0);
  const inner = inset(outer, WALL);

  const rimShape = new THREE.Shape(outer);
  rimShape.holes.push(new THREE.Path(inner));
  add(flat(new THREE.ExtrudeGeometry(rimShape, { depth: rimHeight, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, bevelSegments: 3 })), lacquer, 0, rimBottom, 0);
  add(flat(new THREE.ExtrudeGeometry(new THREE.Shape(outer), { depth: 0.8, bevelEnabled: false })), matte, 0, rimBottom, 0); // underside

  const boardY = rimTop - 4.2;
  add(flat(new THREE.ShapeGeometry(new THREE.Shape(inner))), spruce, 0, boardY, 0, false);

  const plateOutline = inset(outer, WALL + 1.3);
  const plateShape = new THREE.Shape(plateOutline);
  for (const [x, depth, r] of [[xl + 13, LENGTH - 13, 3.1], [xl + 9.5, LENGTH - 25, 2.5], [xl + 19, LENGTH - 26, 2.7], [xl + 14, LENGTH - 37, 2.1], [xl + 31, 33, 2.4], [xl + 43, 27, 2.2]]) {
    const hole = new THREE.Path();
    hole.absarc(x, depth, r, 0, Math.PI * 2, true);
    plateShape.holes.push(hole);
  }
  const plateY = boardY + 0.7;
  add(flat(new THREE.ExtrudeGeometry(plateShape, { depth: 0.45, bevelEnabled: false, curveSegments: 20 })), gold, 0, plateY, 0);

  // Struts of the plate, fanning from the pin block to the tail and the curved side.
  const strutY = plateY + 0.95;
  for (const [x0, x1, depth] of [[xl + 19, xl + 15, LENGTH - 9], [xl + 34, xl + 24, LENGTH - 20], [xl + 47, xr - 7, 34]]) {
    rod([x0, strutY, -8.5], [x1, strutY, -depth], 0.75, gold);
  }
  add(new THREE.BoxGeometry(xr - xl - 2 * WALL - 2.6, 1.3, 7), gold, midX, plateY + 0.6, -4.9); // pin block cover

  // Strings: steel running straight back, and the copper-wound bass strings crossing over them on a diagonal.
  const stringY = plateY + 1.25;
  const steel = [];
  for (let i = 0; i < 58; i++) {
    const x = xl + 21 + (i / 57) * (xr - xl - 26.5);
    steel.push(x, stringY, -9.5, x, stringY, -(depthAt(plateOutline, x) - 3.5));
  }
  const copper = [];
  for (let i = 0; i < 20; i++) {
    const x0 = xl + 5 + i * 0.85;
    const x1 = x0 + 11 + i * 0.25;
    copper.push(x0, stringY + 0.5, -9.5, x1, stringY + 0.5, -Math.min(depthAt(plateOutline, x1) - 4, LENGTH - 7));
  }
  for (const [positions, color] of [[steel, 0x8f97a6], [copper, 0x9c6238]]) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    group.add(new THREE.LineSegments(geometry, fade(new THREE.LineBasicMaterial({ color }))));
  }

  const pins = [];
  for (let x = xl + 5; x < xr - 5; x += 0.85) for (const z of [-2.6, -3.7, -4.8]) pins.push(x + (z % 1) * 0.4, plateY + 1.35, z);
  const pinGeometry = new THREE.BufferGeometry();
  pinGeometry.setAttribute("position", new THREE.Float32BufferAttribute(pins, 3));
  group.add(new THREE.Points(pinGeometry, fade(new THREE.PointsMaterial({ color: 0xb9bec8, size: 0.32 }))));

  add(new THREE.BoxGeometry(xr - xl - 20, 0.9, 1.3), matte, midX - 3, stringY + 0.75, -11.2); // dampers
  add(new THREE.BoxGeometry(xr - xl - 2 * WALL - 4, 0.5, 0.5), felt, midX, stringY + 0.1, -8.6, false);

  // ---- Lid: hinged along the bass side, front flap folded back on top, held up by the long prop ---------------
  const lid = new THREE.Group();
  lid.position.set(xl + 0.2, rimTop + 0.3, 0);
  lid.rotation.z = LID_ANGLE;
  group.add(lid);
  const FLAP = 15;
  const lidPoints = outline(xl, xr, LENGTH + 0.4, FLAP).map((p) => new THREE.Vector2(p.x - xl, p.y));
  const lidMesh = new THREE.Mesh(flat(new THREE.ExtrudeGeometry(new THREE.Shape(lidPoints), { depth: 0.75, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2 })), lacquer);
  const flap = new THREE.Mesh(new RoundedBoxGeometry(xr - xl, 0.75, FLAP - 0.3, 2, 0.15), lacquer);
  flap.position.set((xr - xl) / 2, 1.3, -(FLAP + FLAP / 2));
  for (const mesh of [lidMesh, flap]) {
    mesh.castShadow = mesh.receiveShadow = true;
    lid.add(mesh);
  }
  for (const depth of [22, 44]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 8), brass);
    hinge.rotation.x = Math.PI / 2;
    hinge.position.set(0, 0, -depth);
    lid.add(hinge);
  }
  const reach = 50; // how far along the lid's underside the prop meets it
  rod([xr - 3, rimTop, -23], [lid.position.x + Math.cos(LID_ANGLE) * reach, lid.position.y + Math.sin(LID_ANGLE) * reach, -20], 0.28, lacquer);

  // ---- Front: key bed, red felt behind the keys, music desk ------------------------------------------------
  add(new THREE.BoxGeometry(xr - xl - 0.6, 6.2, 9.2), lacquer, midX, rimBottom + 3.3, 4.7);
  add(new THREE.BoxGeometry(xr - xl - 6.4, 0.35, 0.5), felt, midX, 0.75, 0.2, false);
  const desk = add(new RoundedBoxGeometry(31, 10.5, 0.45, 2, 0.15), lacquer, midX, rimTop + 5.6, -8.2);
  desk.rotation.x = -0.3;
  add(new RoundedBoxGeometry(33, 0.5, 2.2, 2, 0.15), lacquer, midX, rimTop + 0.9, -5.6);
  for (const dx of [-13, 13]) rod([midX + dx, rimTop + 1, -6.5], [midX + dx, rimTop + 6, -11.5], 0.25, lacquer);

  // ---- Legs, on brass casters ------------------------------------------------------------------------------
  const legHeight = rimBottom - floor - 2.4;
  const legGeometry = new THREE.CylinderGeometry(2.7, 1.55, legHeight, 4);
  legGeometry.rotateY(Math.PI / 4); // four flat faces, square to the case
  for (const [x, z] of [[xl + 5, -6], [xr - 5, -6], [xl + 13.5, -(LENGTH - 9)]]) {
    add(new RoundedBoxGeometry(6.2, 2.2, 6.2, 2, 0.3), lacquer, x, rimBottom - 1.1, z);
    add(legGeometry, lacquer, x, floor + 2.4 + legHeight / 2, z);
    add(new THREE.CylinderGeometry(1.25, 1.5, 0.9, 12), brass, x, floor + 2.1, z);
    const wheel = add(new THREE.CylinderGeometry(1.05, 1.05, 0.9, 14), brass, x, floor + 1.05, z);
    wheel.rotation.z = Math.PI / 2;
  }

  // ---- Pedal lyre ------------------------------------------------------------------------------------------
  const lyreTop = rimBottom;
  const boxY = floor + 3.6;
  for (const dx of [-3.4, 3.4]) rod([midX + dx * 1.25, lyreTop, 1.5], [midX + dx, boxY + 1, 1.5], 0.6, lacquer);
  add(new RoundedBoxGeometry(10.5, 2.4, 3.6, 2, 0.4), lacquer, midX, boxY, 1.5);
  for (const dx of [-2.7, 0, 2.7]) {
    const pedal = add(new RoundedBoxGeometry(1.25, 0.4, 5.2, 2, 0.18), brass, midX + dx, boxY - 0.5, 4.6);
    pedal.rotation.x = 0.16;
  }
  for (const dx of [-2.2, 2.2]) rod([midX + dx, boxY + 0.6, 0.4], [midX + dx, lyreTop - 0.4, -11], 0.22, brass);

  // ---- Bench -----------------------------------------------------------------------------------------------
  const seatY = floor + 20.5;
  add(new RoundedBoxGeometry(27, 2.6, 12, 4, 0.9), leather, midX, seatY, 21);
  add(new RoundedBoxGeometry(25.4, 1.8, 10.4, 2, 0.2), lacquer, midX, seatY - 2, 21);
  const benchLeg = new THREE.CylinderGeometry(1.05, 0.65, seatY - 2.9 - floor, 4);
  benchLeg.rotateY(Math.PI / 4);
  for (const [dx, dz] of [[-11.4, -4.2], [11.4, -4.2], [-11.4, 4.2], [11.4, 4.2]]) {
    add(benchLeg, lacquer, midX + dx, (seatY - 2.9 + floor) / 2, 21 + dz);
  }
}

// The arms that close the case around each end of the keyboard: full height at the back, sweeping down to the front.
export function armGeometry(rimTop, rimBottom, width = 3) {
  const side = new THREE.Shape();
  side.moveTo(-0.2, rimTop);
  side.lineTo(2.4, rimTop);
  side.quadraticCurveTo(5.6, rimTop, 6.3, 2.5);
  side.lineTo(8.5, 2.1);
  side.quadraticCurveTo(9.5, 2.1, 9.5, 1);
  side.lineTo(9.5, rimBottom);
  side.lineTo(-0.2, rimBottom);
  side.closePath();
  const geometry = new THREE.ExtrudeGeometry(side, { depth: width, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 12 });
  geometry.rotateY(-Math.PI / 2); // the profile's length now runs toward the player
  geometry.translate(width / 2, 0, 0);
  return geometry;
}

// The case seen from above: straight bass side, rounded tail, and the long S-curve of the treble side.
function outline(xl, xr, length, front) {
  const shape = new THREE.Shape();
  shape.moveTo(xl, front);
  shape.lineTo(xl, length - 13);
  shape.bezierCurveTo(xl, length - 4, xl + 5, length, xl + 13, length);
  shape.bezierCurveTo(xl + 21, length, xl + 26, length - 5, xl + 27, length - 16);
  shape.bezierCurveTo(xl + 29, length - 38, xr, length - 36, xr, length - 54);
  shape.lineTo(xr, front);
  const points = shape.getPoints(20);
  return points.filter((p, i) => i === 0 || p.distanceTo(points[i - 1]) > 1e-3);
}

// The same outline, moved inward by a fixed distance all the way round.
function inset(points, distance) {
  const area = THREE.ShapeUtils.area(points);
  const sign = area > 0 ? 1 : -1; // which side of each edge is "inside"
  const n = points.length;
  return points.map((p, i) => {
    const before = points[(i - 1 + n) % n];
    const after = points[(i + 1) % n];
    const inward = (a, b) => new THREE.Vector2(-(b.y - a.y), b.x - a.x).normalize().multiplyScalar(sign);
    const n1 = inward(before, p);
    const n2 = inward(p, after);
    const mid = n1.clone().add(n2).normalize();
    const scale = distance / Math.max(0.5, mid.dot(n1));
    return new THREE.Vector2(p.x + mid.x * scale, p.y + mid.y * scale);
  });
}

// How far back the outline reaches at a given x.
function depthAt(points, x) {
  let deepest = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if ((a.x - x) * (b.x - x) <= 0 && a.x !== b.x) {
      deepest = Math.max(deepest, a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y));
    }
  }
  return deepest;
}
