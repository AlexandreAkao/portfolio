/**
 * The room's materials. They use the painted tiles, with three things more, baked into each vertex by `Assembly`:
 * the piece's colour, its place "at rest" (every board has a grain of its own, along its length) and how worn its
 * edge is. So a whole piece of furniture is one mesh, and every part of it looks made apart.
 */
import * as THREE from 'three';
import { recipes, tile, type MaterialName } from '../craft/materials';
import { patch } from '../craft/triplanar';
import { BUILD_PARS, building } from './assembly';

export interface SurfaceOptions {
  /** Repeats of the weave, against the usual. */
  scale?: number;
  relief?: number;
  roughness?: number;
  /** How much the edge lightens (1 = worn paint, 0 = not at all). */
  worn?: number;
  varnish?: number;
  metal?: number;
  map?: THREE.Texture;
  /** Its own glow, in the piece's colour (or the map's). */
  light?: number;
  twoSided?: boolean;
  /** Lets light through: adds some of the colour when the light is on the other side (leaf, curtain, lampshade). */
  thin?: number;
  sheen?: number;
  /** Contrast of the weave's drawing: 1 whole, 0 a flat colour. */
  contrast?: number;
}

const VERT_PARS = /* glsl */ `
attribute vec3 rPos; attribute vec4 rRest; attribute vec4 rTint;
${BUILD_PARS}
varying vec3 vRestPos; varying vec3 vRestNormal; varying mat3 vRestTurn; varying vec4 vTint;
vec3 rTurn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
const VERT = /* glsl */ `
#include <begin_vertex>
{
  vec4 q = normalize(rRest);
  vRestPos = rPos;
  vRestNormal = rTurn(vec4(-q.xyz, q.w), normal);
  vRestTurn = normalMatrix * mat3(rTurn(q, vec3(1., 0., 0.)), rTurn(q, vec3(0., 1., 0.)), rTurn(q, vec3(0., 0., 1.)));
  vTint = rTint;
  transformed = inPlace(transformed);
}
`;
const FRAG_PARS = /* glsl */ `
varying vec3 vRestPos; varying vec3 vRestNormal; varying mat3 vRestTurn; varying vec4 vTint;
uniform sampler2D kColor, kRelief; uniform float kScale, kStrength, kRough, kWorn, kThin, kContrast;
`;
const FRAG_COLOR = /* glsl */ `
#include <map_fragment>
vec3 kOffset; float kRoughAt;
{
  vec3 p = vRestPos * kScale; vec3 n = normalize(vRestNormal);
  vec3 w = pow(abs(n), vec3(8.)); w /= (w.x + w.y + w.z);
  vec2 ux = p.zy + vec2(.37, .11), uy = p.xz + vec2(0., .53), uz = p.xy;
  vec3 color = texture2D(kColor, ux).rgb * w.x + texture2D(kColor, uy).rgb * w.y + texture2D(kColor, uz).rgb * w.z;
  color = mix(vec3(.74), color, kContrast);
  vec3 rx = texture2D(kRelief, ux).rgb, ry = texture2D(kRelief, uy).rgb, rz = texture2D(kRelief, uz).rgb;
  vec3 d = vec3(0., rx.y * 2. - 1., rx.x * 2. - 1.) * w.x + vec3(ry.x * 2. - 1., 0., ry.y * 2. - 1.) * w.y + vec3(rz.x * 2. - 1., rz.y * 2. - 1., 0.) * w.z;
  kOffset = d * kStrength;
  float r3 = rx.z * w.x + ry.z * w.y + rz.z * w.z;
  kRoughAt = (r3 - .5) * 2. * kRough;
  vec3 tone = pow(vTint.rgb, vec3(2.2));
  diffuseColor.rgb *= tone * color;
  // worn edge: where the face turns, the paint has thinned; the noise breaks the line
  vec3 a = abs(n);
  float edgeAt = smoothstep(.06, .24, 1. - max(a.x, max(a.y, a.z)));
  float gapAt = smoothstep(.25, .75, r3 + (color.g - .7) * .9 + sin(p.x * 9. + p.y * 7. + p.z * 11.) * .12);
  float u = vTint.a * kWorn * edgeAt * mix(.35, 1., gapAt);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.55 + vec3(.035, .03, .024), u);
}
`;

const cache = new Map<string, THREE.MeshPhysicalMaterial>();

export function surface(name: MaterialName, o: SurfaceOptions = {}): THREE.MeshPhysicalMaterial {
  const key = JSON.stringify([name, { ...o, map: o.map?.uuid }]);
  const found = cache.get(key);
  if (found) return found;
  const r = recipes[name];
  const t = tile(name);
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: o.roughness ?? r.m.roughness,
    metalness: o.metal ?? r.m.metalness ?? 0,
    clearcoat: o.varnish ?? r.m.clearcoat ?? 0,
    clearcoatRoughness: r.m.clearcoatRoughness ?? 0,
    side: o.twoSided ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (name === 'fabric' || o.sheen) {
    m.sheen = o.sheen ?? 0.5;
    m.sheenRoughness = 0.55;
    m.sheenColor = new THREE.Color('#fff2e0').multiplyScalar(0.55);
  }
  if (o.map) m.map = o.map;
  if (o.light) {
    m.emissive = new THREE.Color('#ffffff');
    m.emissiveIntensity = o.light;
    if (o.map) m.emissiveMap = o.map;
  }
  const u = {
    kColor: { value: t.color },
    kRelief: { value: t.relief },
    kScale: { value: r.scale * (o.scale ?? 1) },
    kStrength: { value: r.strength * (o.relief ?? 1) },
    kRough: { value: r.rough },
    kWorn: { value: o.worn ?? 0.6 },
    kThin: { value: o.thin ?? 0 },
    kContrast: { value: o.contrast ?? 1 },
  };
  patch(m, `room-${o.thin ? 1 : 0}-${o.light ? 1 : 0}`, (s) => {
    Object.assign(s.uniforms, u, building);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_PARS}`).replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <map_fragment>', FRAG_COLOR)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + kRoughAt, .04, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (normalize(vRestTurn * normalize(vRestNormal + kOffset)) - normalize(vRestTurn * normalize(vRestNormal))) * faceDirection);');
    if (o.light) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= pow(vTint.rgb, vec3(2.2));');
    // thin material: the light that hits its other side comes through, in its colour
    if (o.thin)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        /* glsl */ `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          float backLit = saturate(dot(-normal, directionalLights[0].direction));
          float through = 1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            through = receiveShadow ? getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]) : 1.;
          #endif
          reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * backLit * through * kThin * RECIPROCAL_PI;
        }
        #endif`,
      );
  });
  m.name = `room-${name}`;
  cache.set(key, m);
  return m;
}

/** The materials the whole room shares. Few: each one is a mesh per group. */
export function surfaces() {
  return {
    wood: surface('wood', { worn: 0.5, scale: 2.1, contrast: 0.55 }),
    floorboard: surface('wood', { worn: 0.35, varnish: 0.5, roughness: 0.42, scale: 1.9, contrast: 0.55 }),
    paintwork: surface('plaster', { scale: 2.6, relief: 0.35, roughness: 0.52, worn: 0.9, varnish: 0 }),
    wall: surface('plaster', { worn: 0.2, relief: 0.9 }),
    fabric: surface('fabric', { worn: 0.15 }),
    thick: surface('fabric', { worn: 0, scale: 0.55, relief: 1.5 }),
    leather: surface('rubber', { worn: 0.7, roughness: 0.5, scale: 0.7 }),
    paper: surface('paper', { worn: 0.4 }),
    plastic: surface('plastic', { worn: 0.45, roughness: 0.42 }),
    enamel: surface('plastic', { worn: 0.25, roughness: 0.2, varnish: 0.8 }),
    metal: surface('metal', { worn: 0.3 }),
    brass: surface('brass', { worn: 0.3 }),
    iron: surface('metal', { worn: 0.9, metal: 0.55, roughness: 0.52 }),
    rubber: surface('rubber', { worn: 0.5 }),
    clay: surface('plaster', { scale: 3.4, relief: 1.1, worn: 0.8, roughness: 0.8 }),
    leaf: surface('rubber', { worn: 0, roughness: 0.44, relief: 0.35, twoSided: true, thin: 0.7 }),
    cloth: surface('fabric', { worn: 0, scale: 1.3, twoSided: true, thin: 0.85 }),
    soil: surface('rubber', { worn: 0, scale: 0.5, relief: 3, roughness: 1 }),
  };
}
export type Surfaces = ReturnType<typeof surfaces>;
export type SurfaceName = keyof Surfaces;

/** Lets go of every material, on leaving the world. */
export function forgetSurfaces() {
  for (const m of cache.values()) m.dispose();
  cache.clear();
}
