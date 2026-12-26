/** A worker that paints one tile or models one piece of him at a time (see bake.ts). */
import { FIGURE, type PieceName } from './akira/figure';
import { paintTile, type TileName } from './craft/tiles';

/** `lite` for phones: smaller tiles and a coarser mesh. */
export type Job = { kind: 'tile'; name: TileName; lite: boolean } | { kind: 'piece'; name: PieceName; lite: boolean };

/** Phones take a coarser grid: about half the triangles, on a figure some 100 px tall. */
const COARSE = 1.35;

export const work = (job: Job) => (job.kind === 'tile' ? paintTile(job.name, job.lite) : FIGURE[job.name](job.lite ? COARSE : 1));

// This module is also imported by bake.ts, for browsers that will not start a worker
if (typeof document === 'undefined' && typeof self !== 'undefined') {
  self.onmessage = (e: MessageEvent<Job>) => {
    const result = work(e.data);
    const buffers = Object.values(result).flatMap((v) => (ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : []));
    (self as unknown as Worker).postMessage(result, buffers);
  };
}
