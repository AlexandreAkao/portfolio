/**
 * What the glass, the varnish and the metal reflect: a small room of glowing panels, photographed by PMREM from the
 * middle of the scene. A tall window with glazing bars on the left, a warm lamp on the right, a ceiling and a floor that
 * say where the colour comes from. No HDR, nothing to download.
 */
import * as THREE from 'three';

type Vec = [number, number, number];

function glow(color: string, strength: number, wide: number, tall: number) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), m);
}

function panel(scene: THREE.Scene, color: string, strength: number, pos: Vec, wide: number, tall: number) {
  const p = glow(color, strength, wide, tall);
  p.position.set(...pos);
  p.lookAt(0, 0, 0);
  scene.add(p);
}

/** A window of `cols` × `rows` panes with dark bars between them, brighter toward the top. */
function panes(scene: THREE.Scene, color: string, strength: number, pos: Vec, wide: number, tall: number, cols: number, rows: number) {
  const g = new THREE.Group();
  const [w, h] = [wide / cols, tall / rows];
  const bar = Math.min(w, h) * 0.16;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const p = glow(color, strength * (1 + (0.25 * j) / (rows - 1)), w - bar, h - bar);
      p.position.set((i + 0.5) * w - wide / 2, (j + 0.5) * h - tall / 2, 0);
      g.add(p);
    }
  }
  g.position.set(...pos);
  g.lookAt(0, pos[1] * 0.3, 0);
  scene.add(g);
}

/** The walls around it all: a blend from the floor's colour to the ceiling's. */
function shell(scene: THREE.Scene, floor: string, middle: string, ceiling: string, strength: number) {
  const tone = (c: string) => ({ value: new THREE.Color(c).multiplyScalar(strength) });
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: { a: tone(floor), b: tone(middle), c: tone(ceiling) },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader:
      'uniform vec3 a,b,c; varying vec3 d; void main(){ float y = normalize(d).y; vec3 k = y < 0. ? mix(b, a, smoothstep(0., .55, -y)) : mix(b, c, smoothstep(0., .8, y)); gl_FragColor = vec4(k, 1.); }',
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 24), m));
}

/** The reflections, as an environment map. The caller disposes of the target. */
export function makeReflections(gl: THREE.WebGLRenderer, size = 512) {
  const scene = new THREE.Scene();
  shell(scene, '#2b1c14', '#3a3f45', '#23282e', 0.75);
  panes(scene, '#cfe4f5', 9, [-7, 5, 5], 6, 8, 2, 3);
  panel(scene, '#ffb46b', 4.5, [9, 2.4, 3], 3.2, 4.2);
  panel(scene, '#fff1dc', 1.6, [2, 9, -2], 9, 5);
  panel(scene, '#8fb3cc', 1.2, [0, 3, -11], 12, 5);
  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.006, 0.1, 100, { size });
  pmrem.dispose();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (o.material as THREE.Material).dispose();
  });
  return target;
}
