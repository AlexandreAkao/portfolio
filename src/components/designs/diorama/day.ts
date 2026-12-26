/**
 * The day model: scroll position in; hour, light, camera shot, screens and what he is doing out.
 * Pure (no three, no DOM) so islands and node tests can import it cheaply.
 */
import type { Gesture } from './scene/akira/poses';
import type { Mood } from './scene/akira/face';
import type { Place } from './scene/akira/movement';

export type StationId = 'arrival' | 'coffee' | 'seva' | 'wms' | 'bees' | 'uikit' | 'nati' | 'funcap' | 'study' | 'skills' | 'projects' | 'night';
export type ScreenId = 'wall' | 'lock' | 'off' | 'code' | 'arch' | 'trace' | 'store' | 'storybook' | 'athena' | 'chart' | 'projects';
export type LooksAt = 'you' | 'screen' | 'upper' | 'tablet' | 'shelf' | 'pegboard';
export type V3 = [number, number, number];

/**
 * A camera on a sphere round its target: `yaw` 0 looks straight into the room's corner, `elev` is the height, both
 * in radians. `fov` is the angle the frame's height takes, in degrees.
 */
export interface Shot {
  target: V3;
  dist: number;
  yaw: number;
  elev: number;
  fov: number;
}

/** One hour of the day: the light is the hour's (lightAt); the rest is what the room shows and what he does in it. */
export interface Station {
  id: StationId;
  hour: number;
  /** The whole room, fitted to its frame, instead of a close shot. */
  wide: boolean;
  /** The shot in the panel (wide screens) and in the band (phones and tablets: from further off, through a longer lens). */
  panel: Shot;
  band: Shot;
  place: Place;
  gesture: Gesture;
  mood: Mood;
  looksAt: LooksAt;
  /** The chair, when he is on it: 0 at the desk, 1 turned to the reader. */
  turned: 0 | 1;
  screens: { main: ScreenId; upper: ScreenId; tablet: ScreenId };
  /** Where the hour's label is pinned in the band. */
  label?: V3;
}

/**
 * `sun` is the window's directional light (by night the moon's); `front` a soft light from the reader's side; `ambient`
 * the strength of the reflections; `lamps` the room's own lights, 0 to 1; `sky` and `horizon` what the window shows;
 * `outside` the colour of the wall behind the model.
 */
export interface Light {
  sun: number; sunColor: string; dir: V3; sky: string; horizon: string;
  hemi: number; hemiColor: string; groundColor: string; front: number; frontColor: string; ambient: number; lamps: number; outside: string;
}
export interface Located { i: number; u: number; move: number }
export interface DaySample {
  /** The two stations the camera is between, and how far it has gone from one to the other. */
  from: Station;
  to: Station;
  move: number;
  /** The station the room is at: its screens, his place and his gesture. */
  now: Station;
  hour: number;
  light: Light;
  /** How far he has woken (0 asleep behind the closed blind, 1 up) and how much of the model stands (see scene/intro.ts). */
  waking: number;
  built: number;
}

const WIDE: Pick<Station, 'panel' | 'band'> = {
  panel: { target: [0.02, 0.56, 0], dist: 17.2, yaw: 0, elev: 0.46, fov: 20 },
  band: { target: [0.02, 0.62, 0], dist: 31, yaw: 0, elev: 0.5, fov: 20 },
};
/** A close shot: in the band the same view from 1.6 times as far, unless it needs one of its own. */
const close = (target: V3, dist: number, yaw: number, elev: number, band: Partial<Shot> = {}): Pick<Station, 'panel' | 'band'> => ({
  panel: { target, dist, yaw, elev, fov: 22 },
  band: { target, dist: dist * 1.6, yaw, elev, fov: 9.2, ...band },
});

const st = (
  id: StationId, hour: number, shots: Pick<Station, 'panel' | 'band'>, place: Place, gesture: Gesture, mood: Mood, looksAt: LooksAt, turned: 0 | 1,
  main: ScreenId, upper: ScreenId, tablet: ScreenId, label?: V3,
): Station => ({ id, hour, wide: shots === WIDE, ...shots, place, gesture, mood, looksAt, turned, screens: { main, upper, tablet }, label });

/** Above the main monitor: the pin its hours share. */
const MONITOR: V3 = [-0.1, 1.24, -1.34];

export const STATIONS: Station[] = [
  st('arrival', 8, WIDE, 'rug', 'wave', 'happy', 'you', 1, 'wall', 'off', 'off'),
  st('coffee', 9, close([-0.12, 0.62, -0.5], 5.9, 0.02, 0.24), 'armchair', 'sit', 'happy', 'you', 1, 'code', 'wall', 'off', [-0.1, 1.2, -0.4]),
  st('wms', 10.5, close([-0.02, 0.82, -1.1], 4.7, -0.1, 0.3), 'armchair', 'type', 'focused', 'screen', 0, 'trace', 'wall', 'off', MONITOR),
  st('bees', 13, close([0.36, 0.7, -1.1], 3.3, -0.42, 0.42), 'armchair', 'type', 'neutral', 'tablet', 0, 'code', 'wall', 'store', [0.47, 0.78, -1.12]),
  st('uikit', 14.5, close([-0.06, 0.66, -1.05], 3.4, 0.28, 0.66), 'armchair', 'type', 'focused', 'screen', 0, 'storybook', 'wall', 'off', MONITOR),
  st('seva', 16, close([-0.02, 1.2, -1.35], 4.1, -0.16, 0.16, { target: [0, 1.3, -1.35], dist: 6.8, yaw: -0.1 }), 'armchair', 'type', 'surprised', 'upper', 0, 'code', 'arch', 'off', [-0.1, 1.74, -1.42]),
  st('nati', 17, close([-0.02, 0.9, -1.2], 3.9, 0, 0.24), 'armchair', 'type', 'happy', 'screen', 0, 'athena', 'code', 'off', MONITOR),
  st('funcap', 17.75, close([0.14, 0.86, -1.15], 4.1, 0.12, 0.34), 'armchair', 'type', 'focused', 'screen', 0, 'chart', 'code', 'off', MONITOR),
  st('study', 19, close([-1.32, 0.82, -1.1], 4.8, -0.2, 0.2, { target: [-1.36, 0.86, -1], dist: 8 }), 'shelf', 'lookUp', 'neutral', 'shelf', 0, 'wall', 'off', 'off', [-1.42, 1.34, -1.3]),
  st('skills', 20, close([0.92, 1.06, -1.2], 4.5, -0.1, 0.16, { target: [0.86, 1.12, -1.1], dist: 7.2 }), 'tools', 'stay', 'happy', 'pegboard', 0, 'code', 'off', 'off', [0.98, 1.64, -1.46]),
  st('projects', 21, close([-0.1, 0.8, -0.8], 5.2, -0.06, 0.3), 'armchair', 'type', 'happy', 'screen', 0, 'projects', 'code', 'off', MONITOR),
  st('night', 22, WIDE, 'rug', 'wave', 'happy', 'you', 1, 'lock', 'lock', 'off'),
];

/** The hour each role is told at, by the company's name in the experience data. */
export const COMPANY_STATION: Record<string, StationId> = {
  'Seva / Appointally': 'seva',
  'AmbevTech - WMS': 'wms',
  'AmbevTech - BEES': 'bees',
  'AmbevTech - UIKit': 'uikit',
  'NATI - UNIFOR': 'nati',
  FUNCAP: 'funcap',
};

export function stationForCompany(company: string): StationId {
  const id = COMPANY_STATION[company];
  if (!id) throw new Error(`Diorama: no station for "${company}"`);
  return id;
}

/** Where a shot puts the camera. */
export function cameraAt(shot: Shot): V3 {
  const around = -Math.PI / 4 - shot.yaw;
  const flat = Math.cos(shot.elev) * shot.dist;
  return [shot.target[0] + Math.sin(around) * flat, shot.target[1] + Math.sin(shot.elev) * shot.dist, shot.target[2] + Math.cos(around) * flat];
}

/* ------------------------------------------------------------ helpers */

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const encoded = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** Two colours blended as light is, in linear RGB. */
export function mixHex(a: string, b: string, t: number): string {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  const part = (shift: number) => Math.round(encoded(mix(linear(((x >> shift) & 255) / 255), linear(((y >> shift) & 255) / 255), t)) * 255);
  return `#${((1 << 24) | (part(16) << 16) | (part(8) << 8) | part(0)).toString(16).slice(1)}`;
}

/* ------------------------------------------------------------ light */

const li = (
  sun: number, sunColor: string, dir: V3, sky: string, horizon: string, hemi: number, hemiColor: string, groundColor: string,
  front: number, frontColor: string, ambient: number, lamps: number, outside: string,
): Light => ({ sun, sunColor, dir, sky, horizon, hemi, hemiColor, groundColor, front, frontColor, ambient, lamps, outside });

/** Before the sun, the blind closed: a blue hour with the model still in sight. */
export const DAWN = li(1.1, '#ffc58a', [1, 0.62, -0.32], '#5f86b5', '#f0b98c', 0.62, '#7fa3c9', '#2b2f38', 0.55, '#7ea6d2', 0.4, 0, '#33526a');

// By day the sun comes in through the window and its patch stays the drama; the evening is lit like a lived-in room,
// never a black box (user, 2026-11-02: "quando fica a noite ele fica muito escuro"): his lamps are on until the end.
const HOURS: [number, Light][] = [
  [8, li(14, '#ffcf98', [1, 0.62, -0.32], '#79aede', '#ffe2bd', 1.1, '#dbe6f0', '#a4794f', 0.8, '#ffe9d2', 0.8, 0.1, '#7fa09f')],
  [10.5, li(13, '#ffe6c4', [1, 0.72, 0], '#6eb0ea', '#dff0fa', 1.3, '#e4edf5', '#b3875a', 0.9, '#fff1df', 0.9, 0, '#8fb0ab')],
  [13, li(10.5, '#fff3e0', [0.9, 1, 0.12], '#5aa6ea', '#d9f0fb', 1.55, '#e9f1f7', '#b98c5e', 1.05, '#fff6ea', 0.95, 0, '#9ab9b1')],
  [16, li(11, '#ffbd74', [1, 0.42, 0.34], '#7db0dc', '#ffdca6', 1.2, '#ecdcc8', '#b3794a', 0.9, '#ffdcb4', 0.8, 0.25, '#a49a7e')],
  [17.75, li(9, '#ff8f4c', [1, 0.24, 0.42], '#6a7fb8', '#ff9f63', 1.1, '#d9b9b4', '#8f5c3e', 0.85, '#ffc79e', 0.62, 0.6, '#8d6a62')],
  [19, li(0.9, '#ff7a52', [1, 0.2, 0.4], '#38406f', '#c9688a', 0.85, '#a79cc9', '#6b4636', 0.62, '#d9b2c4', 0.48, 1, '#4f4d6b')],
  [22, li(2.4, '#9dbcf2', [1, 0.8, -0.3], '#1b2d5c', '#3d5f92', 0.85, '#8aa0d4', '#6b4630', 0.55, '#a9bbe6', 0.42, 1, '#2d4660')],
];

/** The light of an hour of the day. */
export function lightAt(hour: number): Light {
  const h = Math.min(HOURS[HOURS.length - 1][0], Math.max(HOURS[0][0], hour));
  let k = 0;
  while (k < HOURS.length - 2 && h > HOURS[k + 1][0]) k++;
  const [h0, a] = HOURS[k];
  const [h1, b] = HOURS[k + 1];
  return mixLight(a, b, (h - h0) / (h1 - h0));
}

/** Two lights blended, every term at once (`t` 0 is `a`, 1 is `b`). */
export function mixLight(a: Light, b: Light, t: number): Light {
  return {
    sun: mix(a.sun, b.sun, t),
    sunColor: mixHex(a.sunColor, b.sunColor, t),
    dir: mixV(a.dir, b.dir, t),
    sky: mixHex(a.sky, b.sky, t),
    horizon: mixHex(a.horizon, b.horizon, t),
    hemi: mix(a.hemi, b.hemi, t),
    hemiColor: mixHex(a.hemiColor, b.hemiColor, t),
    groundColor: mixHex(a.groundColor, b.groundColor, t),
    front: mix(a.front, b.front, t),
    frontColor: mixHex(a.frontColor, b.frontColor, t),
    ambient: mix(a.ambient, b.ambient, t),
    lamps: mix(a.lamps, b.lamps, t),
    outside: mixHex(a.outside, b.outside, t),
  };
}

/* ------------------------------------------------------------ scroll */

/**
 * Which chapter the scroll is in, how far through it (`u`), and how far the
 * camera has travelled toward the next one (`move`, only in the last `travel` px).
 */
export function locate(scrollY: number, anchors: number[], travel: number): Located {
  if (anchors.length < 2 || scrollY < anchors[0]) return { i: 0, u: 0, move: 0 };
  let i = 0;
  while (i < anchors.length - 2 && anchors[i + 1] <= scrollY) i++;
  const span = anchors[i + 1] - anchors[i];
  const u = span > 0 ? clamp((scrollY - anchors[i]) / span) : 1;
  // A chapter shorter than the travel moves through its whole length, never before it starts
  const run = Math.min(travel, Math.max(0, span));
  const move = run > 0 ? smooth(clamp((scrollY - (anchors[i + 1] - run)) / run)) : scrollY >= anchors[i + 1] ? 1 : 0;
  return { i, u, move };
}

export function sampleDay(loc: Located, stations: Station[] = STATIONS): DaySample {
  const i = Math.min(Math.max(loc.i, 0), stations.length - 2);
  const from = stations[i];
  const to = stations[i + 1];
  const { u, move } = loc;
  return {
    from,
    to,
    move,
    now: move >= 0.5 ? to : from,
    hour: mix(from.hour, to.hour, u),
    light: lightAt(mix(from.hour, to.hour, smooth(u))),
    waking: 1,
    built: 1,
  };
}

/** "HH:MM" to the nearest minute, on a 24-hour dial (24:00 reads 00:00). */
export function clockText(hour: number): string {
  const total = ((Math.round(hour * 60) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
