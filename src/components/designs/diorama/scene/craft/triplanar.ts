/**
 * Texture with no UVs: colour, relief and roughness are projected from the object's three sides (local position at
 * rest, already at the world's scale), so a box, a lathe, an extrusion and the figure take the same weave at the same
 * size, unstretched. It works on plain, instanced and skinned meshes.
 */
import * as THREE from 'three';

export interface Tile {
  /** RGB: colour factor (sRGB, white = no change). */
  color: THREE.Texture;
  /** RG: the relief's normal, B: roughness (0.5 = no change). */
  relief: THREE.Texture;
}

export interface Projection {
  tile: Tile;
  /** Repeats per world unit. */
  scale: number;
  /** Strength of the relief. */
  strength: number;
  /** How much the map moves the roughness. */
  rough: number;
  /** The axis the grain runs along. */
  axis?: 'x' | 'y' | 'z';
  /** Ignores the object's scale (for what grows on stage). */
  fixed?: boolean;
}

/** Chains a shader patch to what the material already has. */
export function patch(m: THREE.Material, key: string, f: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const before = m.onBeforeCompile;
  const keyBefore = m.customProgramCacheKey.bind(m);
  const hadOne = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
  m.onBeforeCompile = (s, r) => {
    if (hadOne) before.call(m, s, r);
    f(s);
  };
  m.customProgramCacheKey = () => `${hadOne ? keyBefore() : ''}|${key}`;
  m.needsUpdate = true;
  return m;
}

const VERT_PARS = /* glsl */ `
#ifndef TRIPLANAR_REST
#define TRIPLANAR_REST
varying vec3 vTriPos; varying vec3 vTriNormal; varying mat3 vTriTurn;
#endif
`;
const VERT = (fixed: boolean) => /* glsl */ `
#include <begin_vertex>
{
  mat4 kMod = modelMatrix;
  mat3 kRot = mat3(1.0);
  #ifdef USE_INSTANCING
    kMod = modelMatrix * instanceMatrix;
    kRot = mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz));
  #endif
  #ifdef USE_SKINNING
    kRot = mat3(skinMatrix);
  #endif
  vec3 kSize = ${fixed ? 'vec3(1.0)' : 'vec3(length(kMod[0].xyz), length(kMod[1].xyz), length(kMod[2].xyz))'};
  vTriPos = position * kSize;
  vTriNormal = normal;
  vTriTurn = normalMatrix * kRot;
}
`;

const SWAP = { x: '', y: 'p = p.yxz; n = n.yxz;', z: 'p = p.zyx; n = n.zyx;' };
const UNSWAP = { x: '', y: 'd = d.yxz;', z: 'd = d.zyx;' };

/** Turns the projection on in the material. */
export function project<T extends THREE.MeshStandardMaterial>(m: T, o: Projection): T {
  const axis = o.axis ?? 'x';
  const u = {
    kColor: { value: o.tile.color },
    kRelief: { value: o.tile.relief },
    kScale: { value: o.scale },
    kStrength: { value: o.strength },
    kRough: { value: o.rough },
  };
  m.userData.projection = u;
  patch(m, `proj-${axis}-${o.fixed ? 1 : 0}`, (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', VERT(!!o.fixed));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}\nuniform sampler2D kColor, kRelief; uniform float kScale, kStrength, kRough;`)
      .replace(
        '#include <map_fragment>',
        /* glsl */ `#include <map_fragment>
        vec3 kOffset; float kRoughAt;
        {
          vec3 p = vTriPos * kScale; vec3 n = normalize(vTriNormal);
          ${SWAP[axis]}
          vec3 w = pow(abs(n), vec3(8.0)); w /= (w.x + w.y + w.z);
          vec2 ux = p.zy + vec2(.37, .11), uy = p.xz + vec2(.0, .53), uz = p.xy;
          vec3 color = texture2D(kColor, ux).rgb * w.x + texture2D(kColor, uy).rgb * w.y + texture2D(kColor, uz).rgb * w.z;
          vec3 rx = texture2D(kRelief, ux).rgb, ry = texture2D(kRelief, uy).rgb, rz = texture2D(kRelief, uz).rgb;
          vec3 d = vec3(0.0);
          d += vec3(0.0, rx.y * 2. - 1., rx.x * 2. - 1.) * w.x;
          d += vec3(ry.x * 2. - 1., 0.0, ry.y * 2. - 1.) * w.y;
          d += vec3(rz.x * 2. - 1., rz.y * 2. - 1., 0.0) * w.z;
          ${UNSWAP[axis]}
          kOffset = d * kStrength;
          kRoughAt = (rx.z * w.x + ry.z * w.y + rz.z * w.z - .5) * 2. * kRough;
          diffuseColor.rgb *= color;
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + kRoughAt, .04, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + normalize(vTriTurn * normalize(vTriNormal + kOffset)) * faceDirection - normalize(vTriTurn * normalize(vTriNormal)) * faceDirection);');
  });
  return m;
}
