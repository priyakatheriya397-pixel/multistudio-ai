import * as THREE from 'three';
import { buildFighterRig } from './fighterMesh';
import { FIGHTER_ORDER, FIGHTER_PROFILES, FighterId } from './types';

const PORTRAIT_W = 240;
const PORTRAIT_H = 290;

/**
 * Generates crisp offscreen 3D portrait snapshot thumbnails directly from each fighter's
 * actual humanoid 3D rig using the existing WebGLRenderer (zero extra WebGL contexts).
 * Guarantees every locked and unlocked Store card always displays a real, clear 3D portrait.
 */
export function renderFighterPortraits(
  renderer: THREE.WebGLRenderer,
  envTexture: THREE.Texture | null,
  fabricMap: THREE.Texture,
  contactShadowMap: THREE.Texture
): Record<FighterId, string> {
  const portraits = {} as Record<FighterId, string>;

  const rt = new THREE.WebGLRenderTarget(PORTRAIT_W, PORTRAIT_H, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
  });

  const pScene = new THREE.Scene();
  if (envTexture) {
    pScene.environment = envTexture;
    pScene.environmentIntensity = 0.6;
  }

  // Dramatic 3-point underground fight club studio lighting
  const key = new THREE.DirectionalLight(0xffd699, 3.2);
  key.position.set(-1.6, 2.5, 2.8);
  pScene.add(key);

  const rimWarm = new THREE.DirectionalLight(0xffa947, 2.3);
  rimWarm.position.set(-2.2, 2.2, -2.0);
  pScene.add(rimWarm);

  const rimCool = new THREE.DirectionalLight(0x7cb4f5, 1.85);
  rimCool.position.set(2.2, 2.0, -1.8);
  pScene.add(rimCool);

  const hemi = new THREE.HemisphereLight(0x556c91, 0x241914, 0.72);
  pScene.add(hemi);

  const pCam = new THREE.PerspectiveCamera(32, PORTRAIT_W / PORTRAIT_H, 0.1, 20);

  // Subtle dark radial vignette backdrop plane behind each fighter
  const bgGeo = new THREE.PlaneGeometry(3.4, 3.8);
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      uCenter: { value: new THREE.Color(0x3a2820) },
      uEdge: { value: new THREE.Color(0x0c090b) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uCenter;
      uniform vec3 uEdge;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - vec2(0.5, 0.56)) * vec2(1.25, 1.0));
        vec3 col = mix(uCenter, uEdge, smoothstep(0.08, 0.92, d));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  bgMesh.position.set(0, 1.48, -1.35);
  pScene.add(bgMesh);

  const pixelBuf = new Uint8Array(PORTRAIT_W * PORTRAIT_H * 4);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = PORTRAIT_W;
  outCanvas.height = PORTRAIT_H;
  const ctx = outCanvas.getContext('2d')!;
  const imgData = ctx.createImageData(PORTRAIT_W, PORTRAIT_H);

  // Fast linear-to-sRGB lookup table for accurate vibrant portrait colors from RenderTarget
  const toSRGB = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const lin = i / 255;
    const srgb = lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.25) - 0.055;
    toSRGB[i] = Math.max(0, Math.min(255, Math.round(srgb * 255)));
  }

  const prevTarget = renderer.getRenderTarget();
  const prevTone = renderer.toneMapping;
  const prevExposure = renderer.toneMappingExposure;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  for (const id of FIGHTER_ORDER) {
    const profile = FIGHTER_PROFILES[id];
    const accent = new THREE.Color(profile.accentHex);
    bgMat.uniforms.uCenter.value.copy(accent).multiplyScalar(0.32).add(new THREE.Color(0x1f1715));

    const rig = buildFighterRig(profile, fabricMap, contactShadowMap, false);
    // Slight heroic three-quarter upper-body portrait pose
    rig.root.rotation.y = 0.24;
    rig.torso.rotation.y = -0.14;
    rig.head.rotation.set(-0.04, -0.06, 0);
    rig.armL.rotation.set(-0.48, 0.12, 0.26);
    rig.forearmL.rotation.x = -0.95;
    rig.armR.rotation.set(-0.42, -0.15, -0.26);
    rig.forearmR.rotation.x = -1.05;
    rig.contactShadow.visible = false;
    rig.weaponGroup.visible = id === 'kenji'; // Ronin flashes his katana hilt in portrait!
    pScene.add(rig.root);

    // Frame head, shoulders & upper chest accurately regardless of fighter height scale
    const s = profile.bodyScale;
    const focusY = 1.56 * s;
    pCam.position.set(0.05, focusY + 0.06, 1.88 * Math.max(0.96, s * 0.96));
    pCam.lookAt(0, focusY - 0.06, 0);

    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(pScene, pCam);
    renderer.readRenderTargetPixels(rt, 0, 0, PORTRAIT_W, PORTRAIT_H, pixelBuf);

    // Flip Y axis + apply sRGB gamma correction into 2D canvas
    const dst = imgData.data;
    for (let y = 0; y < PORTRAIT_H; y++) {
      const srcRow = (PORTRAIT_H - 1 - y) * PORTRAIT_W * 4;
      const dstRow = y * PORTRAIT_W * 4;
      for (let x = 0; x < PORTRAIT_W * 4; x += 4) {
        dst[dstRow + x] = toSRGB[pixelBuf[srcRow + x]];
        dst[dstRow + x + 1] = toSRGB[pixelBuf[srcRow + x + 1]];
        dst[dstRow + x + 2] = toSRGB[pixelBuf[srcRow + x + 2]];
        dst[dstRow + x + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    portraits[id] = outCanvas.toDataURL('image/jpeg', 0.9);

    pScene.remove(rig.root);
    rig.dispose();
  }

  // Restore main renderer state cleanly
  renderer.setRenderTarget(prevTarget);
  renderer.toneMapping = prevTone;
  renderer.toneMappingExposure = prevExposure;

  bgGeo.dispose();
  bgMat.dispose();
  rt.dispose();

  return portraits;
}
