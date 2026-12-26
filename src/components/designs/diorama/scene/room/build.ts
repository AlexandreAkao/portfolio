/**
 * The room put together: every piece on its material's mesh, the parts that move apart from the rest. It is a generator
 * so the caller can spread the work over many turns of the event loop and keep the page responsive.
 */
import * as THREE from 'three';
import { ScreenCanvas } from '../screens';
import { Assembly, building, BUILD_PARS } from './assembly';
import { armchair, desk, deskLamp, deskThings, FRONT, keyboard, ledStripUnderRiser, SCREENS, screens, speakers, tower, type Bench } from './desk';
import { prints, view } from './drawings';
import { backpack, bin, chessTable, curtains, DISC_AT, figTree, floorLamp, monstera, pouf, shelf, sideboard, slippers, vinyl, wall, WALL_CLOCK, windowsill, woolRug } from './furniture';
import { CLOCK, flipClockModel, outsideMaterials, realTable, realWall, TABLE_Y, tableThings, TURN } from './outside';
import { at, bend, box, rod, setCoarse } from './shapes';
import { base, floor, plaque, shadowCeiling, walls, windowFrame } from './shell';
import { COLOR, Q, SEAT, WINDOW } from './sizes';
import { surface, surfaces } from './surfaces';

export const SLATS = 17;

/** The bulbs and the strip have no weave; the piece's colour still comes in its tint. */
function glowing() {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, building);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 rTint; varying vec3 vT;\n${BUILD_PARS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = pow(rTint.rgb, vec3(2.2)); transformed = inPlace(transformed);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <map_fragment>', 'diffuseColor.rgb *= vT;');
  };
  return m;
}

/** The sky and the town, on a card outside the window: drawn once in masks, coloured by the hour. */
function skyMaterial() {
  return new THREE.ShaderMaterial({
    toneMapped: false,
    uniforms: { t: { value: view() }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 }, strength: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D t; uniform vec3 high, low; uniform float night, strength; varying vec2 v;
      void main(){
        vec4 k = texture2D(t, v);
        vec3 c = mix(low, high, smoothstep(.22, .95, v.y));
        vec3 far = mix(low, high, .55) * mix(.72, .5, night);
        vec3 near = mix(high * vec3(.42, .5, .5), high * .28, night);
        c = mix(c, far, smoothstep(.4, .6, k.r) * k.a);
        c = mix(c, near, smoothstep(.4, .6, k.g) * k.a);
        c = mix(c, vec3(1.7, 1.05, .45), smoothstep(.5, .8, k.b) * night);
        c = mix(c, low * .9, smoothstep(.5, .8, k.b) * (1. - night) * .6);
        gl_FragColor = vec4(c * strength, 1.);
      }`,
  });
}

/** `lite` for phones: fewer sides to round things. */
export function* buildRoom(lite = false) {
  setCoarse(lite);
  const o = new Assembly(surfaces());
  const I = prints();
  yield;
  const shade = surface('fabric', { worn: 0, twoSided: true, thin: 0.6, light: 0.001 });
  const [ember, ledStrip] = [glowing(), glowing()];
  const b: Bench = {
    o,
    I,
    paper: surface('paper', { map: I.sheet.texture(), worn: 0, twoSided: true }),
    smoothPrint: surface('plastic', { map: I.sheet.texture(), worn: 0 }),
    ember,
    ledStrip,
    shade,
  };
  const root = new THREE.Group();
  const room = new THREE.Group();
  room.name = 'room';
  root.add(room);

  const fixed: (() => void)[] = [
    () => base(o),
    () => floor(o),
    () => walls(o),
    () => windowFrame(o),
    () => plaque(b),
    () => desk(b),
    () => screens(b),
    () => speakers(b),
    () => keyboard(b),
    () => deskThings(b),
    () => deskLamp(b),
    () => tower(b),
    () => shelf(b),
    () => monstera(b),
    () => sideboard(b),
    () => floorLamp(b),
    () => windowsill(b),
    () => curtains(b),
    () => wall(b),
    () => woolRug(b, -0.1, 0.27),
    () => pouf(b, 0.62, 0.98),
    () => chessTable(b, -0.78, 1.16),
    () => figTree(b, -1.42, 0.92),
    () => bin(b, 0.98, -0.92),
    () => slippers(b, 0.18, 1.2),
    () => backpack(b, at(-0.98, 0, -0.72, -0.16, -0.5)),
    () => ledStripUnderRiser(b),
  ];
  for (const piece of fixed) {
    piece();
    yield;
  }
  const still = new THREE.Group();
  room.add(still);
  for (const mesh of o.meshes()) {
    still.add(mesh);
    yield;
  }

  armchair(b, SEAT);
  const chair = o.group('chair');
  room.add(chair);

  vinyl(b);
  const disc = o.group('disc');
  disc.position.set(...DISC_AT);
  room.add(disc);

  // the wall clock's hands
  const hands = [0.066, 0.098].map((c, i) => {
    o.put(box(i ? 0.006 : 0.0095, c, 0.004, 0.002, 2), 'plastic', '#2c2420', at(0, c / 2 - 0.014, 0));
    const g = o.group('hand');
    g.position.set(WALL_CLOCK[0], WALL_CLOCK[1], WALL_CLOCK[2] + 0.031 + i * 0.005);
    room.add(g);
    return g;
  });
  yield;

  // the wooden blind: instanced slats, rail, bottom bar, tapes and the cord with its pendant
  const blind = new THREE.Group();
  room.add(blind);
  const [z, long] = [(WINDOW.z0 + WINDOW.z1) / 2, WINDOW.z1 - WINDOW.z0 - 0.03];
  const x = Q.x1 + 0.006;
  const [pale, tape] = ['#ecdcbb', '#d8c49a'];
  const part = (name: string) => {
    const g = o.group(name);
    blind.add(g);
    return g;
  };
  o.put(bend(box(0.052, 0.0042, long, 0.0018, 1, [0.017, 0, 0]), (p) => { p.y -= (p.x / 0.026) ** 2 * 0.0045; }), 'paintwork', pale, undefined, { grainAxis: 'z', worn: 0.5 });
  const slat = o.group().children[0] as THREE.Mesh;
  const slats = new THREE.InstancedMesh(slat.geometry, slat.material, SLATS);
  slats.castShadow = slats.receiveShadow = true;
  slats.frustumCulled = false;
  blind.add(slats);
  o.put(box(0.058, 0.05, long, 0.008, 2), 'paintwork', pale, at(x, WINDOW.y1 - 0.034, z));
  part('rail');
  o.put(box(0.05, 0.022, long, 0.008, 3), 'paintwork', pale, at(x, 0, z));
  const bar = part('bar');
  for (const off of [-0.36, 0, 0.36]) for (const s of [-1, 1]) o.put(box(0.0015, 1, 0.014, 0.0005, 1), 'fabric', tape, at(x + s * 0.0275, -0.5, z + off));
  const tapes = part('tapes');
  o.put(rod([0, 0, 0], [0, 1, 0], 0.0034), 'fabric', tape);
  const cord = part('cord');
  o.put(bend(new THREE.SphereGeometry(1, 22, 16), (p) => { p.x *= 1 - p.y * 0.3; p.z *= 1 - p.y * 0.3; }), 'enamel', COLOR.terracotta, at(0, -0.032, 0, 0, 0, 0, 0.026, 0.04, 0.026));
  const pendant = part('pendant');
  yield;

  const sky = skyMaterial();
  const card = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.7), sky);
  card.position.set(Q.x1 + 0.4, 0.98, z - 0.4);
  card.rotation.y = -Math.PI / 2;
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(WINDOW.z1 - WINDOW.z0, WINDOW.y1 - WINDOW.y0),
    new THREE.MeshPhysicalMaterial({ color: '#0c1418', roughness: 0.06, transparent: true, opacity: 0.1, envMapIntensity: 1.6, depthWrite: false }),
  );
  glass.position.set(Q.x1 + 0.05, (WINDOW.y0 + WINDOW.y1) / 2, z);
  glass.rotation.y = -Math.PI / 2;
  room.add(card, glass);

  // the live pictures on the three screens
  const live = (['main', 'upper', 'tablet'] as const).map((name) => {
    const { l, a, m } = SCREENS[name];
    const w = name === 'tablet' ? 640 : 1280;
    const screen = new ScreenCanvas(w, Math.round(w * (a / l)));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false }));
    mesh.applyMatrix4(m.clone().multiply(at(0, 0, FRONT[name])));
    room.add(mesh);
    return { name, screen, mesh };
  });
  yield;

  const ceiling = shadowCeiling();
  room.add(ceiling);

  // the table, the wall behind it and what lies about: there before the model is
  o.standing = true;
  const outside = new THREE.Group();
  outside.rotation.y = TURN;
  const backdrop = outsideMaterials();
  realTable(b, backdrop);
  tableThings(b);
  const table = o.group('table');
  realWall(b, backdrop);
  const behind = o.group('behind');
  const flipClock = flipClockModel(b, () => o.group('flip clock'));
  flipClock.group.position.set(CLOCK.x, TABLE_Y, CLOCK.z);
  flipClock.group.rotation.y = CLOCK.turn;
  flipClock.group.scale.setScalar(CLOCK.scale);
  outside.add(table, behind, flipClock.group);
  root.add(outside);
  // walls, table and backdrop last: nearly everything stands in front of them, and what is covered is not shaded
  for (const g of [table, behind]) g.traverse((m) => (m.renderOrder = 5));
  for (const m of still.children) if (((m as THREE.Mesh).material as THREE.Material).name === 'room-plaster') m.renderOrder = 5;

  return { root, chair, disc, hands, blind, slats, bar, tapes, cord, pendant, x, z, sky, card, glass, live, ceiling, flipClock, wall: backdrop.wall, ember, ledStrip, shade, sheet: I.sheet.texture() };
}
export type BuiltRoom = ReturnType<typeof buildRoom> extends Generator<unknown, infer R> ? R : never;
