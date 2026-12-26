/**
 * Runs the arrival (intro.ts) on the live room. SiteIntro arms it on a first
 * visit (<html data-dio-intro="play">: the room alone on its table, the whole
 * window, no header, no page; see worlds/diorama.css) and lifts its curtain once
 * the stage has drawn. The script holds its first frame (07:59, the bare table)
 * until the curtain has gone, then runs; at ARRIVAL.page the flag turns to
 * "page" and the day's page is laid beside the room, and once that has settled
 * the flag drops. A session that has already seen it (data-dio-again) gets the
 * quick one. A reload at the top of the day has no curtain and no flag: the page
 * is there to read and the panel runs the loading (data-dio-top), so the quick
 * one plays in the panel once the room has drawn (data-dio-panel). A scroll, a
 * key or a pointer anywhere means "let me read": the page is there at once, and
 * what is left of the morning runs out in a moment. Returns the frame to lay
 * over the day's sample, or null.
 */
import { useCallback, useEffect, useRef } from 'react';
import { ARRIVAL, RETURN, arrival, type IntroFrame } from './intro';

/** The page's own entrance after the cue: the paper and the room's glide (0.8s), the copy's fade (0.35s + 0.5s). */
const SETTLE = 0.9;
const SKIP = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
/** A room this late comes in as it is: the still has been standing in for it (worlds/diorama.css), in ms since the page began. */
const LATE = 10_000;
/** How long the rest of the morning takes once the reader has asked for the page, in seconds. */
const RUSH = 0.6;

/** A load at the top of the day with no curtain over it, while the room is still expected and not late. */
function inPanel(html: HTMLElement): boolean {
  return (
    !html.dataset.dioIntro &&
    'dioTop' in html.dataset &&
    'dioRoom' in html.dataset &&
    (!html.dataset.intro || html.dataset.intro === 'done') &&
    window.scrollY < window.innerHeight / 2 &&
    performance.now() < LATE
  );
}

export function useArrival(still: boolean): () => IntroFrame | null {
  const state = useRef({ armed: false, start: null as number | null, rushed: null as number | null, timing: ARRIVAL });

  useEffect(() => {
    const html = document.documentElement;
    if (still) return;
    const panel = inPanel(html);
    if (!panel && html.dataset.dioIntro !== 'play') return;
    const s = state.current;
    s.armed = true;
    s.start = null;
    s.rushed = null;
    s.timing = panel || 'dioAgain' in html.dataset ? RETURN : ARRIVAL;
    if (panel) html.dataset.dioPanel = '';
    const opened = panel ? 'site-hero:ready' : 'site-intro:done';
    const timers: number[] = [];

    const off = () => {
      SKIP.forEach((type) => window.removeEventListener(type, skip, true));
      document.removeEventListener(opened, begin);
      timers.forEach(clearTimeout);
    };
    /** The page is the reader's from here on; the room's own script runs out by itself. */
    function end() {
      off();
      delete html.dataset.dioIntro;
      delete html.dataset.dioPanel;
    }
    function begin() {
      if (s.start !== null || !s.armed) return;
      if (panel && performance.now() >= LATE) {
        s.armed = false;
        end();
        return;
      }
      s.start = performance.now();
      if (panel) {
        // The page is already there: nothing to lay beside the room
        timers.push(window.setTimeout(end, s.timing.end * 1000));
        return;
      }
      timers.push(window.setTimeout(() => {
        if (html.dataset.dioIntro) html.dataset.dioIntro = 'page';
      }, s.timing.page * 1000));
      timers.push(window.setTimeout(end, (s.timing.page + SETTLE) * 1000));
    }

    function skip() {
      // Before the curtain has gone there is nothing to run out: straight to the day
      if (s.start === null) s.armed = false;
      else s.rushed = performance.now();
      end();
    }

    SKIP.forEach((type) => window.addEventListener(type, skip, { capture: true, passive: true }));
    if (!panel && html.dataset.intro === 'done') begin();
    else document.addEventListener(opened, begin, { once: true });
    // Leaving mid-arrival (a lost context, a switch of world) hands the page back
    return () => {
      s.armed = false;
      end();
    };
  }, [still]);

  return useCallback(() => {
    const s = state.current;
    if (!s.armed) return null;
    let t = s.start === null ? 0 : ((s.rushed ?? performance.now()) - s.start) / 1000;
    if (s.rushed !== null) t += ((performance.now() - s.rushed) / 1000) * Math.max(1, (s.timing.end - t) / RUSH);
    const f = arrival(t, s.timing);
    // The script is over; the page's flag drops on its own timer, once the page has settled
    if (!f) s.armed = false;
    return f;
  }, []);
}
