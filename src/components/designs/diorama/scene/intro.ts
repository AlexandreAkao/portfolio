/**
 * The arrival: the first minute of the day, played whole on the first visit or
 * the first switch of a session and quickly on every one after that (RETURN)
 * (SiteIntro arms it, the stage plays it, useArrival.ts runs its clock).
 * At 07:59, before the sun, only the table and its clock are there: the model is
 * put together on it, piece by piece from the floor up, its blind closed and him
 * asleep on the chair. Then the hour turns: the slats open and rise, the sun
 * comes in, he stretches and gets up, and the day's page is laid beside the
 * room. Pure: no three, no DOM.
 */
import { DAWN, mixLight, type DaySample } from '../day';

export interface IntroFrame {
  /** The hour to show instead of the scroll's: until it turns, 07:59. */
  hour?: number;
  /** How much of the model stands, 0 to 1. */
  built: number;
  /** How far the morning has come, 0 to 1: the blind first, then the light, then him. */
  waking: number;
}

/**
 * In seconds: when the model is put together, when the hour turns and the morning comes in (`wake`), when the day's
 * page comes in, and when the script hands the room back to the day.
 */
export interface ArrivalTiming {
  build: [from: number, to: number];
  wake: [from: number, to: number];
  page: number;
  end: number;
}
export const ARRIVAL: ArrivalTiming = { build: [0.1, 1.6], wake: [1.7, 4.5], page: 2.8, end: 4.5 };
/** The same minute for someone who has seen it: about half as long, so a switch back is not a wait. */
export const RETURN: ArrivalTiming = { build: [0.05, 0.8], wake: [0.8, 2.4], page: 1.3, end: 2.4 };

const BEFORE = 7 + 59 / 60;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const during = (t: number, [from, to]: [number, number]) => clamp((t - from) / (to - from));

/** The arrival at `t` seconds since the curtain went, or null once it is over. */
export function arrival(t: number, timing: ArrivalTiming = ARRIVAL): IntroFrame | null {
  if (t >= timing.end) return null;
  const waking = during(t, timing.wake);
  return { hour: waking > 0 ? undefined : BEFORE, built: during(t, timing.build), waking };
}

/** Lays a frame over the day's sample. The light runs ahead of him: it is what wakes him. */
export function applyIntro(s: DaySample, f: IntroFrame): void {
  if (f.hour !== undefined) s.hour = f.hour;
  s.light = mixLight(DAWN, s.light, smooth(clamp((f.waking - 0.05) / 0.7)));
  s.built = f.built;
  s.waking = f.waking;
}
