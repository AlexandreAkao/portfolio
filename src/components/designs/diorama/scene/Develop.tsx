/**
 * How the picture is developed: the scene is drawn in high dynamic range with 4x antialiasing, only what glows
 * (lamps, screens, the lit window) blooms, and a last pass sets the exposure, the tone curve, the colour and a light
 * vignette. Also the reflections every varnish, glass and metal in the room shows.
 */
import { useEffect, useMemo, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { Bloom, CLEAN } from './craft/bloom';
import { makeReflections } from './craft/reflections';
import { patch } from './craft/triplanar';

/** The bloom starts here: reflected light is held just below it (containHighlights), so only emissive light passes. */
const THRESHOLD = 1.6;
const BLOOM = 0.21;
const EXPOSURE = 1.5;
const SATURATION = 1.04;
const VIGNETTE = 0.25;

const contained = new WeakSet<THREE.Material>();
/** Rolls the lit materials' highlights off below the bloom's threshold: a sunlit wall is bright, but it does not glow. */
export function containHighlights(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (!(m instanceof THREE.MeshStandardMaterial) || contained.has(m)) return;
    contained.add(m);
    patch(m, 'contained', (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        /* glsl */ `{
          vec3 reflected = max(outgoingLight - totalEmissiveRadiance, 0.);
          outgoingLight = mix(reflected, 1. + .58 * (1. - exp(-(reflected - 1.) / .58)), step(1., reflected)) + totalEmissiveRadiance;
        }
        #include <opaque_fragment>`,
      );
    });
  });
}

function printMaterial() {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { tScene: { value: null }, tBloom: { value: null }, uAspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tScene, tBloom; uniform float uAspect; varying vec2 vUv;
      ${CLEAN}
      // ACES (Stephen Hill's fit), its input lifted a little so the shadows stay open
      vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 aces(vec3 c){
        const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        return clamp(B * rrt(A * c), 0., 1.);
      }
      void main(){
        vec3 c = max(clean(texture2D(tScene, vUv).rgb), 0.);
        c = (c + texture2D(tBloom, vUv).rgb * ${BLOOM.toFixed(3)}) * ${EXPOSURE.toFixed(3)};
        vec2 q = (vUv - .5) * vec2(mix(1., uAspect, .5), 1.);
        c *= 1. - ${VIGNETTE.toFixed(3)} * smoothstep(.25, 1.05, length(q) * 1.25);
        c = aces(c);
        c = max(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, ${SATURATION.toFixed(3)}), 0.);
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
        // half a level of noise, so the dark wall's gradient shows no steps
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(c + (n - .5) / 255., 1.);
      }`,
  });
}

/** Where the scene is drawn before it is developed. Shaders are compiled against it too: its format is part of them. */
export function sceneTarget() {
  return new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
}

export default function Develop({ target, live }: { target: THREE.WebGLRenderTarget; live: RefObject<boolean> }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const reflections = makeReflections(gl);
    scene.environment = reflections.texture;
    return () => {
      scene.environment = null;
      reflections.dispose();
    };
  }, [gl, scene]);

  const chain = useMemo(() => {
    const print = printMaterial();
    return { bloom: new Bloom(THRESHOLD), print, screen: new FullScreenQuad(print) };
  }, []);
  useEffect(
    () => () => {
      chain.bloom.dispose();
      chain.print.dispose();
      chain.screen.dispose();
    },
    [chain],
  );

  // Taking the priority over from fiber: nothing is drawn until the room is ready
  useFrame(({ camera, size, viewport }) => {
    if (!live.current) return;
    const w = Math.floor(size.width * viewport.dpr);
    const h = Math.floor(size.height * viewport.dpr);
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      chain.bloom.setSize(w, h);
    }
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    chain.bloom.render(gl, target.texture, w, h);
    const u = chain.print.uniforms;
    u.tScene.value = target.texture;
    u.tBloom.value = chain.bloom.texture;
    u.uAspect.value = w / h;
    gl.setRenderTarget(null);
    chain.screen.render(gl);
  }, 1);
  return null;
}
