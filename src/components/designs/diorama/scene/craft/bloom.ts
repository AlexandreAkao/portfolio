/**
 * A pyramid bloom: halves the scene five times, keeps only what passes the threshold and adds it back through a tent
 * filter. It costs a fraction of UnrealBloomPass and leaves the multisampled target alone.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/** Turns NaN and infinity to black. By the bits: some drivers' optimisers drop `isnan` and comparisons. */
export const CLEAN = /* glsl */ `
  vec3 clean(vec3 c) { return mix(c, vec3(0.), equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))); }`;

const LEVELS = 6;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const shared = { vertexShader: VERT, depthTest: false, depthWrite: false, toneMapped: false } as const;

export class Bloom {
  private targets: THREE.WebGLRenderTarget[];
  private lower: THREE.ShaderMaterial;
  private rise: THREE.ShaderMaterial;
  private screen: FullScreenQuad;
  constructor(threshold: number) {
    this.targets = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }));
    this.lower = new THREE.ShaderMaterial({
      ...shared,
      uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 1 }, threshold: { value: threshold } },
      fragmentShader: /* glsl */ `
        uniform sampler2D t; uniform vec2 px; uniform float cut, threshold; varying vec2 vUv;
        ${CLEAN}
        // one bad pixel in the scene must not spread down the pyramid and black out the screen
        vec3 s(vec2 o) { vec3 c = texture2D(t, vUv + o * px).rgb; if (cut > .5) { c = min(clean(c), vec3(24.)); float m = max(c.r, max(c.g, c.b)); c *= smoothstep(threshold, threshold * 1.35, m); c /= 1. + m * .12; } return c; }
        void main(){
          vec3 a = s(vec2(-1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1.));
          vec3 b = s(vec2(-2., 0.)) + s(vec2(2., 0.)) + s(vec2(0., -2.)) + s(vec2(0., 2.));
          gl_FragColor = vec4(a * .1875 + b * .0625, 1.);
        }`,
    });
    this.rise = new THREE.ShaderMaterial({
      ...shared,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } },
      fragmentShader: /* glsl */ `
        uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
        vec3 s(float x, float y) { return texture2D(t, vUv + vec2(x, y) * px).rgb; }
        void main(){
          vec3 c = s(0., 0.) * 4. + (s(1., 0.) + s(-1., 0.) + s(0., 1.) + s(0., -1.)) * 2. + s(1., 1.) + s(-1., 1.) + s(1., -1.) + s(-1., -1.);
          gl_FragColor = vec4(c / 16. * k, 1.);
        }`,
    });
    this.screen = new FullScreenQuad(this.lower);
  }
  get texture() {
    return this.targets[0].texture;
  }
  setSize(w: number, h: number) {
    this.targets.forEach((a, i) => a.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
  }
  render(gl: THREE.WebGLRenderer, source: THREE.Texture, w: number, h: number) {
    const cleans = gl.autoClear;
    gl.autoClear = false;
    this.screen.material = this.lower;
    const d = this.lower.uniforms;
    this.targets.forEach((a, i) => {
      d.t.value = i ? this.targets[i - 1].texture : source;
      d.cut.value = i ? 0 : 1;
      if (i) d.px.value.set(1 / this.targets[i - 1].width, 1 / this.targets[i - 1].height);
      else d.px.value.set(1 / w, 1 / h);
      gl.setRenderTarget(a);
      this.screen.render(gl);
    });
    this.screen.material = this.rise;
    const s = this.rise.uniforms;
    for (let i = LEVELS - 1; i > 0; i--) {
      s.t.value = this.targets[i].texture;
      s.px.value.set(1 / this.targets[i].width, 1 / this.targets[i].height);
      s.k.value = 0.82;
      gl.setRenderTarget(this.targets[i - 1]);
      this.screen.render(gl);
    }
    gl.autoClear = cleans;
  }
  dispose() {
    this.targets.forEach((a) => a.dispose());
    this.lower.dispose();
    this.rise.dispose();
    this.screen.dispose();
  }
}
