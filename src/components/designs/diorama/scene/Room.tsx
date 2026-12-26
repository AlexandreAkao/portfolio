/**
 * The room on its table, at the hour the sample says: made once, piece by piece, while the page goes on, then followed
 * every frame by the light, the blind, the clocks, the screens and him. Everything here is modelled and painted in
 * code: nothing is downloaded.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale } from '@i18n/utils';
import { clockText, type DaySample, type LooksAt, type V3 } from '../day';
import { Akira } from './akira/movement';
import { bake, forgetBake } from './bake';
import { skipUnlit } from './craft/lights';
import { fillTile, forgetTiles, tile } from './craft/materials';
import { containHighlights } from './Develop';
import { building } from './room/assembly';
import { buildRoom, SLATS, type BuiltRoom } from './room/build';
import { CENTER_X, SPOT } from './room/desk';
import { LETTERING, MONO } from './room/drawings';
import { FLOOR_LAMP, PEGBOARD } from './room/furniture';
import { outsideWindow } from './room/outside';
import { clamp, lerp, smooth, span } from './room/shapes';
import { Q, WINDOW } from './room/sizes';
import { forgetSurfaces } from './room/surfaces';

interface Props {
  sample: RefObject<DaySample>;
  locale: Locale;
  lite: boolean;
  still: boolean;
  /** What the scene is drawn into: the shaders are compiled for it. */
  target: THREE.WebGLRenderTarget;
  /** The room is made and its shaders are compiled: it can be drawn. */
  onBuilt: () => void;
}
interface Made {
  room: BuiltRoom;
  akira: Akira;
}

const LOOK_AT: Record<Exclude<LooksAt, 'you'>, V3> = {
  screen: [CENTER_X, 0.95, -1.34],
  upper: [CENTER_X, 1.5, -1.42],
  tablet: [0.47, 0.6, -1.12],
  shelf: [-1.45, 0.95, -1.3],
  pegboard: PEGBOARD,
};
const BOUNCE = new THREE.Color('#d79a62');
skipUnlit();

const breath = () => new Promise<void>((next) => setTimeout(next));
/** Runs a generator to its end in slices of about 10 ms, with the page free between them. */
async function inSlices<T>(work: Generator<unknown, T>, alive: () => boolean): Promise<T | null> {
  let since = performance.now();
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    if (performance.now() - since > 10) {
      await breath();
      since = performance.now();
    }
    if (!alive()) return null;
  }
}

/** The prints are set in the page's own faces: wait for them, but not for long. */
const faces = () =>
  Promise.race([Promise.allSettled([document.fonts.load(`700 20px ${LETTERING}`), document.fonts.load(`500 20px ${MONO}`)]), new Promise((late) => setTimeout(late, 1500))]);

function discard(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.map?.dispose();
    mat.dispose();
    if (m instanceof THREE.InstancedMesh) m.dispose();
  });
}

const m4 = new THREE.Matrix4();
const turn = new THREE.Quaternion();
const euler = new THREE.Euler();
const place = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

export default function Room({ sample, locale, lite, still, target, onBuilt }: Props) {
  const { gl, scene, camera } = useThree();
  const [made, setMade] = useState<Made | null>(null);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const front = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const spot = useRef<THREE.SpotLight>(null!);
  const floorLight = useRef<THREE.PointLight>(null!);
  const screenGlow = useRef<THREE.PointLight>(null!);
  const bounce = useRef<THREE.PointLight>(null!);
  const gaze = useMemo(() => new THREE.Vector3(), []);
  const built = useRef(onBuilt);
  built.current = onBuilt;

  useEffect(() => {
    let on = true;
    const alive = () => on;
    let room: BuiltRoom | null = null;
    let akira: Akira | null = null;
    const compile = (o: THREE.Object3D) => {
      const before = gl.getRenderTarget();
      gl.setRenderTarget(target);
      const done = gl.compileAsync(o, camera, scene);
      gl.setRenderTarget(before);
      return done;
    };
    (async () => {
      const baking = bake();
      await faces();
      if (!on) return;
      room = await inSlices(buildRoom(lite), alive);
      if (!on || !room) return;
      containHighlights(room.root);
      const compiling = compile(room.root);
      const { tiles, figure } = await baking;
      if (!on) return;
      for (const name of Object.keys(tiles) as (keyof typeof tiles)[]) {
        fillTile(name, tiles[name]);
        gl.initTexture(tile(name).color);
        gl.initTexture(tile(name).relief);
        await breath();
        if (!on) return;
      }
      akira = new Akira(figure);
      forgetBake();
      containHighlights(akira.group);
      await Promise.all([compiling, compile(akira.group)]);
      if (!on) return;
      setMade({ room, akira });
      built.current();
    })();
    return () => {
      on = false;
      if (room) discard(room.root);
      room?.live.forEach(({ screen }) => screen.texture.dispose());
      akira?.dispose();
      forgetBake();
      forgetSurfaces();
      forgetTiles();
    };
  }, [gl, scene, camera, target]);

  // The unseen ceiling is for the sun only: the front light comes in from above, as over an open model
  useEffect(() => {
    if (!made) return;
    const { ceiling } = made.room;
    const g = ceiling.geometry;
    ceiling.onBeforeShadow = (_r, _o, _c, shadowCamera) => g.setDrawRange(0, shadowCamera === sun.current.shadow.camera ? Infinity : 0);
    ceiling.onAfterShadow = () => g.setDrawRange(0, Infinity);
  }, [made]);

  const frame = useRef(0);
  useFrame(({ clock }, rawDt) => {
    if (!made) return;
    const { room, akira } = made;
    const { from, move, now, hour, light: L, waking, built: up } = sample.current;
    const dt = Math.min(rawDt, 0.05);
    const t = still ? 2 : clock.elapsedTime;

    /* one shadow map a frame, in turns: the whole room is drawn again for each light, and neither changes much in 16 ms */
    const n = frame.current++;
    [sun.current, front.current].forEach((light, k) => {
      light.shadow.autoUpdate = false;
      if (light.castShadow && (n < 4 || n % 2 === k)) light.shadow.needsUpdate = true;
      // the shadows are the finished model's: they come in as the last pieces land
      light.shadow.intensity = smooth(span(up, 0.55, 1));
    });

    /* the hour's light */
    const D = sun.current;
    D.position.set(...L.dir).normalize().multiplyScalar(7);
    outsideWindow.uDir.value.copy(D.position);
    D.color.set(L.sunColor);
    D.intensity = L.sun;
    hemi.current.intensity = L.hemi;
    hemi.current.color.set(L.hemiColor);
    hemi.current.groundColor.set(L.groundColor);
    front.current.intensity = L.front;
    front.current.color.set(L.frontColor);
    scene.environmentIntensity = L.ambient;
    const night = smooth(span(hour, 17.4, 19.2));
    const dawn = smooth(span(waking, 0.05, 0.75));
    const u = room.sky.uniforms;
    u.high.value.set(L.sky);
    u.low.value.set(L.horizon);
    u.night.value = Math.max(night, (1 - dawn) * 0.4);
    u.strength.value = lerp(1.5, 1, night);
    room.wall.color.set(L.outside);
    room.ember.color.setRGB(1, 0.72, 0.38).multiplyScalar(0.32 + L.lamps * 3.4);
    room.ledStrip.color.setRGB(1, 0.86, 0.66).multiplyScalar(0.5 + L.lamps * 1.9);
    room.shade.emissiveIntensity = L.lamps * 0.85;
    room.shade.emissive.setRGB(1, 0.68, 0.36);
    const standing = smooth(span(up, 0.6, 1));
    spot.current.intensity = L.lamps * 5.5 * standing;
    floorLight.current.intensity = L.lamps * 2.6 * standing;
    // by day it is the sun coming back from the floor; by night the same light becomes the string of bulbs
    bounce.current.intensity = (L.sun * 0.13 * dawn * (1 - night) + night * L.lamps * 0.55) * standing;
    bounce.current.color.set(L.sunColor).lerp(BOUNCE, lerp(0.35, 0.9, night));
    bounce.current.position.set(lerp(-0.1, -0.85, night), lerp(0.35, 1.62, night), lerp(0.1, -1.2, night));

    /* the arrival's build: the shader drops the pieces into place; what is not a piece comes in with its neighbours */
    building.uBuilt.value = up;
    room.blind.visible = room.card.visible = room.glass.visible = up > 0.7;
    for (const g of [room.disc, ...room.hands]) g.visible = up > 0.85;
    for (const { mesh } of room.live) mesh.visible = up > 0.85;

    /* the blind: the slats turn, then rise */
    const opened = smooth(span(waking, 0.04, 0.4));
    const rise = smooth(span(waking, 0.34, 0.78));
    const [top, bottom] = [WINDOW.y1 - 0.066, WINDOW.y0 + 0.028];
    const stride = (top - bottom) / SLATS;
    const bar = lerp(bottom, top - SLATS * 0.0068 - 0.012, rise);
    turn.setFromEuler(euler.set(0, 0, lerp(1.24, 0.1, opened) * (1 - rise * 0.6) + (still ? 0 : Math.sin(t * 1.3) * 0.012 * (1 - rise))));
    for (let k = 0; k < SLATS; k++) {
      const y = Math.max(top - (k + 0.6) * stride, bar + 0.014 + (SLATS - 1 - k) * 0.0068);
      room.slats.setMatrixAt(k, m4.compose(place.set(room.x, y, room.z), turn, ONE));
    }
    room.slats.instanceMatrix.needsUpdate = true;
    room.bar.position.y = bar;
    room.tapes.position.y = top;
    room.tapes.scale.y = Math.max(0.01, top - bar);
    const pulled = lerp(0.34, 0.86, rise) + (waking > 0 && waking < 0.1 ? Math.sin(waking * 31) * 0.05 : 0);
    room.cord.position.set(Q.x1 - 0.05, top - pulled, WINDOW.z1 - 0.045);
    room.cord.scale.y = pulled;
    room.pendant.position.copy(room.cord.position);
    room.pendant.rotation.x = still ? 0 : Math.sin(t * 2.1) * 0.05 * (1 - waking);

    /* the clocks, the record and the screens */
    const text = clockText(hour);
    room.hands[0].rotation.z = -((hour % 12) / 12) * Math.PI * 2;
    room.hands[1].rotation.z = -(hour % 1) * Math.PI * 2;
    room.flipClock.show(text, dt, still);
    if (!still && waking > 0.8) room.disc.rotation.y -= dt * 3.2;
    const lit = waking > 0.62;
    const blink = still || Math.floor(t * 1.7) % 2 === 0;
    for (const { name, screen, mesh } of room.live) {
      screen.draw(lit ? now.screens[name] : 'off', { clock: text, blink, locale });
      (mesh.material as THREE.MeshBasicMaterial).color.setScalar(lerp(1.05, 0.92, night));
    }
    screenGlow.current.intensity = lit ? lerp(0.12, 0.7, night) : 0;

    /* him: the day says the place and the gesture; how to get there is his body's business */
    const inChair = waking < 0.76 && from.id === 'arrival' && move < 0.5;
    const asleep = inChair && waking < 0.42;
    if (now.looksAt === 'you' || inChair) gaze.copy(camera.position);
    else gaze.set(...LOOK_AT[now.looksAt]);
    akira.update(
      {
        place: inChair ? 'armchair' : now.place,
        gesture: asleep ? 'sleep' : inChair ? 'stretch' : now.gesture,
        mood: asleep ? 'sleepy' : inChair ? (waking < 0.66 ? 'yawn' : 'neutral') : now.mood,
        turned: inChair ? 1 : now.turned,
        gaze: waking < 0.66 ? null : gaze,
      },
      t,
      dt,
      still,
    );
    room.chair.position.set(akira.armchair.x, 0, akira.armchair.z);
    room.chair.rotation.y = akira.armchair.g;
    // the figure is put on its chair last
    const set = span(up, 0.82, 1);
    akira.group.visible = up > 0.82;
    akira.group.position.y += 0.5 * (1 - clamp(set)) ** 2;
  });

  return (
    <>
      <directionalLight ref={sun} castShadow shadow-mapSize={lite ? [1536, 1536] : [3072, 3072]} shadow-bias={-0.0004} shadow-normalBias={0.01} shadow-radius={2.2}>
        <orthographicCamera attach="shadow-camera" args={[-3.4, 3.4, 3.4, -3.4, 0.5, 15]} />
      </directionalLight>
      <directionalLight ref={front} position={[-4, 6.5, 4.4]} castShadow={!lite} shadow-mapSize={[1536, 1536]} shadow-bias={-0.0006} shadow-normalBias={0.016} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-3.2, 3.2, 3.2, -3.2, 0.5, 16]} />
      </directionalLight>
      <hemisphereLight ref={hemi} />
      <spotLight ref={spot} position={SPOT.from} target-position={SPOT.to} angle={0.95} penumbra={0.7} distance={3} decay={1.6} color="#ffbe78" />
      <pointLight ref={floorLight} position={[FLOOR_LAMP[0] - 0.02, FLOOR_LAMP[1] + 0.02, FLOOR_LAMP[2]]} distance={4} decay={1.7} color="#ffae66" />
      <pointLight ref={screenGlow} position={[CENTER_X, 0.95, -1.02]} distance={1.7} decay={1.5} color="#bcd8ff" />
      <pointLight ref={bounce} position={[-0.1, 0.35, 0.1]} distance={3.4} decay={1.2} />
      {made && (
        <>
          <primitive object={made.room.root} />
          <primitive object={made.akira.group} />
        </>
      )}
    </>
  );
}
