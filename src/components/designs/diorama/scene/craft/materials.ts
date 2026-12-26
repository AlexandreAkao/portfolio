/**
 * The eight bare materials the room and his clothes start from, and the textures of their tiles. The textures exist at
 * once, one flat texel each, so shaders can be compiled while the tiles are still being painted; `fillTile` puts the
 * paint in.
 */
import * as THREE from 'three';
import type { Pixels, TileName } from './tiles';
import type { Tile } from './triplanar';

export type MaterialName = Exclude<TileName, 'knit' | 'twill'>;

const tiles = new Map<TileName, Tile>();

function blank(texel: number[], space: THREE.ColorSpace) {
  const t = new THREE.DataTexture(new Uint8Array(texel), 1, 1, THREE.RGBAFormat);
  t.colorSpace = space;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function tile(name: TileName): Tile {
  let t = tiles.get(name);
  if (!t) tiles.set(name, (t = { color: blank([255, 255, 255, 255], THREE.SRGBColorSpace), relief: blank([128, 128, 128, 255], THREE.NoColorSpace) }));
  return t;
}

export function fillTile(name: TileName, p: Pixels) {
  const t = tile(name);
  for (const [tex, data] of [[t.color, p.color], [t.relief, p.relief]] as const) {
    // A texture already on the GPU has its size fixed there: let it go, and the next frame uploads the painted one
    tex.dispose();
    tex.image = { data, width: p.size, height: p.size };
    tex.needsUpdate = true;
  }
}

/** Lets go of every tile, on leaving the world. */
export function forgetTiles() {
  for (const t of tiles.values()) {
    t.color.dispose();
    t.relief.dispose();
  }
  tiles.clear();
}

interface Recipe {
  /** Repeats of the tile per world unit. */
  scale: number;
  /** Strength of the relief. */
  strength: number;
  /** How much the tile moves the roughness. */
  rough: number;
  m: THREE.MeshPhysicalMaterialParameters;
}
export const recipes: Record<MaterialName, Recipe> = {
  wood: { scale: 0.9, strength: 1, rough: 0.35, m: { roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.35 } },
  brass: { scale: 1.6, strength: 1, rough: 0.3, m: { roughness: 0.26, metalness: 1 } },
  fabric: { scale: 2.6, strength: 1, rough: 0.2, m: { roughness: 0.88, sheen: 0.7, sheenRoughness: 0.5 } },
  plaster: { scale: 1.5, strength: 0.5, rough: 0.2, m: { roughness: 0.92 } },
  paper: { scale: 1.6, strength: 1, rough: 0.15, m: { roughness: 0.9 } },
  plastic: { scale: 2.2, strength: 1, rough: 0.25, m: { roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.18 } },
  metal: { scale: 1.4, strength: 1, rough: 0.28, m: { roughness: 0.34, metalness: 1 } },
  rubber: { scale: 2.4, strength: 1, rough: 0.15, m: { roughness: 0.86 } },
};
