/**
 * A light that does not reach a pixel is not worked out there. three.js runs every light of the scene through the whole
 * surface model at every pixel: by day his four lamps, switched off, took a third of the frame. The picture is the same.
 */
import * as THREE from 'three';

const chunk = THREE.ShaderChunk.lights_fragment_begin;
const CALL = 'RE_Direct( directLight,';
const SUN = 'getDirectionalLightInfo( directionalLight, directLight );';

/** Called once, before the room's shaders are made. */
export function skipUnlit() {
  THREE.ShaderChunk.lights_fragment_begin = chunk
    .replaceAll(CALL, `if ( directLight.visible ) ${CALL}`)
    // the sun and the front light: a face turned away from them is spared the shadow map too
    .replace(SUN, `${SUN}\n\t\tdirectLight.visible = max( dot( geometryNormal, directLight.direction ), dot( geometryClearcoatNormal, directLight.direction ) ) > 0.0;`);
}
