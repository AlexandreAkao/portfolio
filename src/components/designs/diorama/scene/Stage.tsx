/**
 * The fixed stage: one canvas for the whole home page. A driver reads the
 * Diorama chapters on the page ([data-diorama-chapter]), turns the scroll into
 * a day sample (day.ts), glides the camera between stations, writes the hour
 * on the page's clock and tints the page ground with it.
 * The room is framed in a rectangle of the window. Wide screens: the panel left
 * of the day's page. Phones and tablets: a band under the header, with the day's
 * links pinned as labels over their objects (only the hour on screen shows). The
 * wide shots (08:00, 22:00) fit the whole model and the clock on its table; close
 * shots look at their object.
 * On a first visit the arrival plays before the day takes over (intro.ts,
 * useArrival.ts): the canvas is the whole window, and as the page is laid beside
 * the room the frame glides from the window to its rectangle.
 * Loaded lazily by DioramaHero, only while Diorama is the active world.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Locale } from '@i18n/utils';
import { STATIONS, cameraAt, clockText, locate, mixHex, sampleDay, type DaySample, type Located, type Station, type V3 } from '../day';
import Develop, { sceneTarget } from './Develop';
import Room from './Room';
import { eachLabel } from './labels';
import { applyIntro } from './intro';
import { useArrival } from './useArrival';
import { CLOCK, TABLE_Y, TURN } from './room/outside';

interface Props {
  lite: boolean;
  still: boolean;
  onReady: () => void;
  clock: RefObject<HTMLElement | null>;
  locale: Locale;
}

const HEADER = 64;
/** Phones and tablets: the room is a band under the header (diorama.css). */
const BAND = '(max-width: 1023px)';
/** The camera travels to the next station over the last 60% of a viewport of scroll. */
const TRAVEL = 0.6;
const DAMP = 4.5;
/** The page's paper is laid in 0.8s along this curve (diorama.css): the frame travels with it. */
const LAID = 0.8;
const laid = (t: number) => 1 - 2 ** (-10 * Math.min(1, t)) * (t < 1 ? 1 : 0);
/** Room kept around the model on the wide shots, in pixels: the panel's, the band's. */
const PANEL_MARGIN = 26;
const BAND_MARGIN = 10;
/** The close shots are composed for frames about this wide for their height; a narrower one steps back. */
const PANEL_ASPECT = 0.88;
const BAND_ASPECT = 1.05;
/** The page's ground is the table's wood in the hour's light: before the sun, by day, by night. */
const GROUND = { dawn: '#171c2d', day: '#2a1c14', night: '#1a1620' };
/** A label this far off the band, in pixels, has lost its object. */
const FAR = 90;
const REST: Located = { i: 0, u: 0, move: 0 };
/** A sharper picture than this is not worth its cost: at most 1.5 pixels to one of CSS, and 5 million in all. */
const DPR = 1.5;
const PIXELS = 5e6;

/** A point of the clock on the table (its own axes, before its size), in the room's space. */
function onClock(x: number, y: number, z: number): V3 {
  const spin = (px: number, pz: number, a: number): [number, number] => [px * Math.cos(a) + pz * Math.sin(a), pz * Math.cos(a) - px * Math.sin(a)];
  const [cx, cz] = spin(x * CLOCK.scale, z * CLOCK.scale, CLOCK.turn);
  const [wx, wz] = spin(CLOCK.x + cx, CLOCK.z + cz, TURN);
  return [wx, TABLE_Y + y * CLOCK.scale, wz];
}
/** The face of the clock on the table: its corners, left to right and top to bottom. */
const FACE: V3[] = [onClock(-1.07, 1.1, 0.3), onClock(1.07, 1.1, 0.3), onClock(-1.07, 0.2, 0.3), onClock(1.07, 0.2, 0.3)];
/** What the wide shots keep in frame: the model's base and the walls' top edges, and the clock beside it. */
const OUTLINE: V3[] = [
  [-1.96, TABLE_Y, -1.9],
  [2.09, TABLE_Y, -1.9],
  [2.09, TABLE_Y, 1.76],
  [-1.96, TABLE_Y, 1.76],
  [-1.72, 2.1, -1.65],
  [1.85, 2.1, -1.65],
  [1.85, 2.1, 1.52],
  onClock(-1.3, 0, 0.36),
  onClock(1.3, 0, 0.36),
  onClock(-1.3, 1.3, 0),
];

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const mixBox = (a: Box, b: Box, t: number): Box => ({ x0: a.x0 + (b.x0 - a.x0) * t, y0: a.y0 + (b.y0 - a.y0) * t, x1: a.x1 + (b.x1 - a.x1) * t, y1: a.y1 + (b.y1 - a.y1) * t });
const half = (degrees: number) => Math.tan((degrees * Math.PI) / 360);

interface Layout {
  /** False until the chapters have been read: no frame samples the day before that. */
  measured: boolean;
  anchors: number[];
  stations: Station[];
  /** Phones and tablets: the room is a band, and the day's links are pinned over their objects. */
  band: boolean;
  /** Where the page leaves the room, in the window's pixels: under the header, beside or above the day's page. */
  frame: Box;
  window: Box;
  /** The page's clock, which the labels keep clear of. */
  clock: Box;
}

function Driver({ sample, still, clock, live, onReady }: { sample: RefObject<DaySample>; still: boolean; clock: RefObject<HTMLElement | null>; live: RefObject<boolean>; onReady: () => void }) {
  const gl = useThree((s) => s.gl);

  const layout = useRef<Layout>({
    measured: false,
    anchors: [0],
    stations: [STATIONS[0]],
    band: false,
    frame: { x0: 0, y0: 0, x1: 1, y1: 1 },
    window: { x0: 0, y0: 0, x1: 1, y1: 1 },
    clock: { x0: 0, y0: 0, x1: 0, y1: 0 },
  });
  /** What the camera glides through: where it is, what it looks at, its lens (half the frame's height at 1 away), and how whole the shot is. */
  const cur = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3(), lens: 0.2, fit: 1, init: false });
  /** The page being laid beside the room: since when. */
  const laying = useRef<number | null>(null);
  const written = useRef({ clock: '', active: '', ground: '', table: false, pinned: false, frames: 0 });
  const ready = useRef(onReady);
  ready.current = onReady;
  const work = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      p: new THREE.Vector3(),
      outline: OUTLINE.map((v) => new THREE.Vector3(...v)),
      face: FACE.map((v) => new THREE.Vector3(...v)),
      labels: STATIONS.filter((s) => s.label).map((s) => [s.id, new THREE.Vector3(...(s.label as V3))] as const),
    }),
    [],
  );
  const arrivalFrame = useArrival(still);

  useEffect(() => {
    const html = document.documentElement;
    const stage = gl.domElement.closest<HTMLElement>('.dio-stage');
    const band = window.matchMedia(BAND);
    // Re-read whenever the page's layout changes (a role opening its details grows the page)
    const resize = new ResizeObserver(() => measure());

    // A chapter is reached when its top meets the top of the page: the header on wide screens, the band's
    // bottom on phones, or where scroll-padding-top lands a scrolled-to chapter if that is lower, so a
    // deep link or a link of the day's index arrives on the chapter's own hour (20:00, not 19:59)
    const measure = () => {
      const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
      const width = html.clientWidth;
      // The day's links lie over the band and are always its size (the stage is the whole window while the arrival plays)
      const bandEnd = document.querySelector('.dio-day')?.getBoundingClientRect().bottom ?? HEADER;
      const page = document.querySelector('#main-content')?.getBoundingClientRect().left ?? width;
      const edge = Math.max(band.matches ? bandEnd : HEADER, parseFloat(getComputedStyle(html).scrollPaddingTop) || 0);
      const maxScroll = Math.max(0, html.scrollHeight - window.innerHeight);
      const stations: Station[] = [];
      const anchors: number[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('[data-diorama-chapter]')) {
        if (el.getClientRects().length === 0) continue;
        const station = STATIONS.find((s) => s.id === el.dataset.dioramaChapter);
        if (!station) continue;
        // A chapter too near the end to reach the top is reached when the page bottoms out
        const at = Math.min(el.getBoundingClientRect().top + window.scrollY - edge, maxScroll);
        stations.push(station);
        // The first chapter (the hero) stands at its station at scrollY 0, wherever the band puts its top
        anchors.push(anchors.length ? Math.max(at, anchors[anchors.length - 1]) : 0);
      }
      const plate = clock.current?.getBoundingClientRect();
      layout.current = {
        measured: true,
        anchors: anchors.length ? anchors : [0],
        stations: stations.length ? stations : [STATIONS[0]],
        band: band.matches,
        frame: band.matches ? { x0: 0, y0: header, x1: width, y1: bandEnd } : { x0: 0, y0: header, x1: page, y1: window.innerHeight },
        window: { x0: 0, y0: 0, x1: width, y1: window.innerHeight },
        // The plate reaches 0.2em past the digits' sides and 0.12em past their top and bottom (diorama.css)
        clock: plate ? { x0: plate.left - plate.height * 0.2, y0: plate.top - plate.height * 0.12, x1: plate.right + plate.height * 0.2, y1: plate.bottom + plate.height * 0.12 } : { x0: 0, y0: 0, x1: 0, y1: 0 },
      };
    };
    measure();
    const main = document.querySelector('main');
    if (main) resize.observe(main);
    if (stage) resize.observe(stage);
    // Content mounted or swapped in the page (not the stage's own writes: the clock, the day's links)
    const mounts = new MutationObserver((list) => {
      const outside = list.some((m) => {
        const el = m.target instanceof Element ? m.target : m.target.parentElement;
        return !el?.closest('.dio-clock, .dio-day, .dio-stage');
      });
      if (outside) measure();
    });
    if (main) mounts.observe(main, { childList: true, subtree: true });
    let alive = true;
    document.fonts?.ready.then(() => alive && measure());
    window.addEventListener('resize', measure);
    band.addEventListener('change', measure);

    return () => {
      alive = false;
      resize.disconnect();
      mounts.disconnect();
      window.removeEventListener('resize', measure);
      band.removeEventListener('change', measure);
      // Without the live room the 08:00 still stands in, so the page returns to that hour
      delete html.dataset.dioActive;
      delete html.dataset.dioTable;
      html.style.removeProperty('--dio-ground');
      html.style.removeProperty('--dio-face');
      if (clock.current) clock.current.textContent = '08:00';
      eachLabel((_, el) => {
        el.removeAttribute('aria-current');
        el.removeAttribute('data-out');
        el.style.removeProperty('transform');
      });
    };
  }, [gl, clock]);

  useFrame((state, dt) => {
    // The first sampled frame snaps the camera: it must already know where the chapters are, or a
    // deep link (/#skills) would start at 08:00 and glide through the day
    if (!layout.current.measured) return;
    const { anchors, stations, band } = layout.current;
    const html = document.documentElement;
    const camera = state.camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = state.size;

    // The day at this scroll position (one chapter alone holds its station)
    const loc = anchors.length < 2 ? REST : locate(window.scrollY, anchors, TRAVEL * window.innerHeight);
    const s = sampleDay(loc, stations.length < 2 ? [stations[0], stations[0]] : stations);
    // The arrival holds the hour, the light, the blind and him while it plays, and puts the model together
    const intro = arrivalFrame();
    if (intro) applyIntro(s, intro);
    sample.current = s;

    // The camera between the two stations' shots, gliding (reduced motion cuts)
    const [a, b] = band ? [s.from.band, s.to.band] : [s.from.panel, s.to.panel];
    work.pos.set(...cameraAt(a)).lerp(work.p.set(...cameraAt(b)), s.move);
    work.target.set(...a.target).lerp(work.p.set(...b.target), s.move);
    const lens = half(a.fov) + (half(b.fov) - half(a.fov)) * s.move;
    const fit = (s.from.wide ? 1 - s.move : 0) + (s.to.wide ? s.move : 0);
    const c = cur.current;
    const glide = still || !c.init ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * DAMP);
    c.init = true;
    c.pos.lerp(work.pos, glide);
    c.target.lerp(work.target, glide);
    c.lens += (lens - c.lens) * glide;
    c.fit += (fit - c.fit) * glide;
    camera.position.copy(c.pos);
    camera.lookAt(c.target);
    camera.updateMatrixWorld();

    // The rectangle the room is framed in: the whole window while the arrival plays, gliding to the page's as it is laid
    const phase = html.dataset.dioIntro;
    if (phase !== 'page') laying.current = null;
    else laying.current ??= performance.now();
    const settled = phase === 'play' ? 0 : phase === 'page' ? laid((performance.now() - laying.current!) / 1000 / LAID) : 1;
    const frame = mixBox(layout.current.window, layout.current.frame, settled);
    const fw = frame.x1 - frame.x0;
    const fh = frame.y1 - frame.y0;

    // How much of the view a pixel takes (at distance 1), and the pixel the camera's axis goes through. Close shots fill
    // the frame's height round its centre; the wide ones fit the outline, seen from this very camera, into the frame.
    let scale = ((2 * c.lens) / fh) * Math.max(1, (band ? BAND_ASPECT : PANEL_ASPECT) / (fw / fh));
    let ax = (frame.x0 + frame.x1) / 2;
    let ay = (frame.y0 + frame.y1) / 2;
    if (c.fit > 0.001) {
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const v of work.outline) {
        const p = work.p.copy(v).applyMatrix4(camera.matrixWorldInverse);
        x0 = Math.min(x0, p.x / -p.z);
        x1 = Math.max(x1, p.x / -p.z);
        y0 = Math.min(y0, p.y / -p.z);
        y1 = Math.max(y1, p.y / -p.z);
      }
      const m = band ? BAND_MARGIN : PANEL_MARGIN + (1 - settled) * 0.05 * fh;
      const whole = Math.max((x1 - x0) / (fw - 2 * m), (y1 - y0) / (fh - 2 * m));
      scale = Math.exp(Math.log(scale) + (Math.log(whole) - Math.log(scale)) * c.fit);
      ax -= ((x0 + x1) / 2 / whole) * c.fit;
      ay += ((y0 + y1) / 2 / whole) * c.fit;
    }
    camera.fov = (Math.atan((scale * h) / 2) * 360) / Math.PI;
    camera.aspect = w / h;
    // The stage starts at the window's top left corner in every layout, so the window's pixels are the canvas's
    camera.setViewOffset(w, h, w / 2 - ax, h / 2 - ay, w, h);

    if (!live.current) return;
    const wr = written.current;

    // The page around the stage: ground, clock, the active chapter
    const night = Math.min(1, Math.max(0, (s.hour - 17) / 2.2));
    const ground = mixHex(GROUND.dawn, mixHex(GROUND.day, GROUND.night, night), Math.min(1, s.waking * 1.4));
    if (ground !== wr.ground) {
      html.style.setProperty('--dio-ground', ground);
      wr.ground = ground;
    }
    const time = clockText(s.hour);
    if (time !== wr.clock && clock.current) {
      clock.current.textContent = time;
      wr.clock = time;
    }
    // The hour being read: the page lights its chapter and the day's index marks its link
    if (s.now.id !== wr.active) {
      html.dataset.dioActive = s.now.id;
      eachLabel((id, el) => {
        if (id === s.now.id) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      });
      wr.active = s.now.id;
    }
    // The clock on the table tells the hour while it is in the frame; past that, the page's own does
    const onScreen = (v: THREE.Vector3) => {
      const p = work.p.copy(v).project(camera);
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, ahead: p.z < 1 };
    };
    const face = work.face.map(onScreen);
    const table = face.every((p) => p.ahead && p.x > frame.x0 && p.x < frame.x1 && p.y > frame.y0 && p.y < frame.y1);
    if (table !== wr.table) {
      html.toggleAttribute('data-dio-table', table);
      wr.table = table;
    }

    // Wide screens: the day's links are the page's index, where the page put them
    if (!band) {
      if (wr.pinned) {
        eachLabel((_, el) => {
          el.removeAttribute('data-out');
          el.style.removeProperty('transform');
        });
        wr.pinned = false;
      }
    } else {
      // Phones and tablets: each link over its object (only the hour on screen shows, diorama.css), kept inside the band
      // and off the clock. A link far from its object (the camera still on its way) is out of sight; reached by keyboard
      // it still shows.
      wr.pinned = true;
      const byId = new Map<string, HTMLElement>();
      eachLabel((id, el) => byId.set(id, el));
      const { frame: to, clock: plate } = layout.current;
      for (const [id, at] of work.labels) {
        const el = byId.get(id);
        if (!el || el.offsetWidth === 0) continue;
        const bw = el.offsetWidth;
        const bh = el.offsetHeight;
        const p = onScreen(at);
        const out = !p.ahead || p.x < to.x0 - FAR || p.x > to.x1 + FAR || p.y < to.y0 - FAR || p.y > to.y1 + FAR;
        const y = Math.min(Math.max(p.y, to.y0 + 8 + bh / 2), to.y1 - bh / 2 - 8);
        const right = !table && y - bh / 2 < plate.y1 && y + bh / 2 > plate.y0 ? plate.x0 : to.x1;
        const x = Math.max(Math.min(p.x, right - bw / 2 - 8), bw / 2 + 8);
        el.style.transform = `translate(${(x - bw / 2).toFixed(1)}px, ${(y - bh / 2).toFixed(1)}px)`;
        el.toggleAttribute('data-out', out);
      }
    }

    if (++wr.frames === 2) {
      // Where the curtain's clock lands: the middle of the table's, and the width of its face (SiteIntro)
      const [l, r] = [(face[0].x + face[2].x) / 2, (face[1].x + face[3].x) / 2];
      const y = face.reduce((sum, p) => sum + p.y, 0) / 4;
      html.style.setProperty('--dio-face', `${((l + r) / 2).toFixed(1)} ${y.toFixed(1)} ${(r - l).toFixed(1)}`);
      ready.current();
    }
  });

  return null;
}

/** As sharp as the screen, within reason: the canvas is the whole window while the arrival plays. */
const sharpness = () => Math.min(window.devicePixelRatio || 1, DPR, Math.sqrt(PIXELS / (window.innerWidth * window.innerHeight)));

/** A machine that cannot keep up gets fewer pixels, in two steps: motion before sharpness. */
function KeepUp({ onSlow }: { onSlow: () => void }) {
  const seen = useRef({ frames: 0, ms: 0, steps: 0 });
  useFrame((_, dt) => {
    const s = seen.current;
    if (s.steps >= 2) return;
    s.frames++;
    // One pause (a hidden tab, a long task) weighs little in the average; a machine that takes this long every time is slow
    s.ms += Math.min(dt * 1000, 250);
    if (s.frames < 90 && s.ms < 2500) return;
    if (s.ms / s.frames > 27) {
      s.steps++;
      onSlow();
    }
    s.frames = s.ms = 0;
  });
  return null;
}

export default function Stage({ lite, still, onReady, clock, locale }: Props) {
  const sample = useRef<DaySample>(sampleDay(REST));
  const live = useRef(false);
  const target = useMemo(sceneTarget, []);
  useEffect(() => () => target.dispose(), [target]);
  const [frameloop, setFrameloop] = useState<'always' | 'never'>('always');
  const [dpr, setDpr] = useState(sharpness);
  const [less, setLess] = useState(1);
  const [made, setMade] = useState(false);
  const onBuilt = useCallback(() => {
    live.current = true;
    setMade(true);
  }, []);
  const onSlow = useCallback(() => setLess((k) => k * 0.75), []);

  // A hidden tab stops drawing
  useEffect(() => {
    const onVisibility = () => setFrameloop(document.hidden ? 'never' : 'always');
    const onResize = () => setDpr(sharpness());
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={dpr * less}
      // The scene's own target is antialiased and Develop sets the tone: the canvas only receives the finished picture
      gl={{ antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping }}
      camera={{ fov: 20, near: 0.1, far: 90, manual: true }}
      frameloop={frameloop}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Driver sample={sample} still={still} clock={clock} live={live} onReady={onReady} />
      <Develop target={target} live={live} />
      <Room sample={sample} locale={locale} lite={lite} still={still} target={target} onBuilt={onBuilt} />
      {made && <KeepUp onSlow={onSlow} />}
    </Canvas>
  );
}
