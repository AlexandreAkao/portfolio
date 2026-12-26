/**
 * What takes long to compute for the room, off the main thread: the painted tiles and his meshes, shared out among a few
 * workers, the slowest jobs first. It starts as soon as Diorama is the world on screen, while three.js is still on its
 * way, and the page stays free all along. No three.js here: the hero imports this eagerly.
 */
import type { Piece, PieceName } from './akira/figure';
import type { Pixels, TileName } from './craft/tiles';
import type { Job } from './bake.worker';

export interface Baked {
  tiles: Record<TileName, Pixels>;
  figure: Record<PieceName, Piece>;
}

/** Slowest first, so the last job to end is a short one. */
const JOBS: Pick<Job, 'kind' | 'name'>[] = [
  { kind: 'piece', name: 'hair' },
  { kind: 'tile', name: 'fabric' },
  { kind: 'tile', name: 'wood' },
  { kind: 'piece', name: 'hoodie' },
  { kind: 'tile', name: 'metal' },
  { kind: 'tile', name: 'plaster' },
  { kind: 'piece', name: 'trousers' },
  { kind: 'piece', name: 'sneakers' },
  { kind: 'piece', name: 'hands' },
  { kind: 'piece', name: 'head' },
  { kind: 'tile', name: 'paper' },
  { kind: 'tile', name: 'rubber' },
  { kind: 'tile', name: 'knit' },
  { kind: 'tile', name: 'twill' },
  { kind: 'tile', name: 'plastic' },
  { kind: 'tile', name: 'brass' },
  { kind: 'piece', name: 'drawstrings' },
  { kind: 'piece', name: 'sole' },
  { kind: 'piece', name: 'print' },
];

async function run(lite: boolean): Promise<Baked> {
  const baked = { tiles: {}, figure: {} } as Baked;
  const jobs = [...JOBS];
  const keep = (job: (typeof JOBS)[number], result: Pixels | Piece) => Object.assign(job.kind === 'tile' ? baked.tiles : baked.figure, { [job.name]: result });

  const crew = Array.from({ length: Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) }, async () => {
    const worker = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
    try {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const mine = job;
        try {
          keep(
            mine,
            await new Promise<Pixels | Piece>((done, fail) => {
              worker.onmessage = (e) => done(e.data);
              worker.onerror = fail;
              worker.postMessage({ ...mine, lite });
            }),
          );
        } catch (e) {
          jobs.unshift(mine);
          throw e;
        }
      }
    } finally {
      worker.terminate();
    }
  });
  await Promise.allSettled(crew);
  // No worker to be had, or one that broke: the jobs left are done here, one at a time
  if (jobs.length) {
    const { work } = await import('./bake.worker');
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      keep(job, work({ ...job, lite } as Job));
      await new Promise((next) => setTimeout(next));
    }
  }
  return baked;
}

let baking: Promise<Baked> | null = null;

/** The room's bake: starts it, or gives back the one under way. */
export function bake(): Promise<Baked> {
  return (baking ??= run(isLite()));
}

/** Drops the result once the room has taken it: some 60 MB nobody needs twice. The next visit bakes again. */
export function forgetBake() {
  baking = null;
}

/** Phones: smaller tiles, coarser meshes, lighter shadows. */
export const isLite = () => window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-width: 1023px)').matches;
