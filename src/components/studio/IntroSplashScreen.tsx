import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight } from 'lucide-react';
import { startAmbientLoop } from '../../studio/uiSounds';

interface IntroSplashScreenProps {
  onEnter: () => void;
}

function createGripTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f121a';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < size; y += 6) {
      for (let x = (y % 12 === 0 ? 0 : 3); x < size; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createGlowFloorTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    g.addColorStop(0.38, 'rgba(168, 85, 247, 0.34)');
    g.addColorStop(0.75, 'rgba(76, 29, 149, 0.12)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDualSenseShellShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Symmetrical sleek PS5 DualSense top silhouette
  s.moveTo(-1.05, 0.88);
  s.lineTo(1.05, 0.88);
  s.quadraticCurveTo(1.75, 0.88, 2.02, 0.36);
  // Right outer wing curving into tapered ergonomic grip
  s.bezierCurveTo(2.22, -0.05, 2.48, -0.95, 2.38, -1.48);
  s.quadraticCurveTo(2.3, -1.86, 1.94, -1.82);
  s.quadraticCurveTo(1.6, -1.78, 1.42, -1.25);
  s.bezierCurveTo(1.26, -0.78, 1.05, -0.58, 0.72, -0.58);
  // Bottom center bridge
  s.lineTo(-0.72, -0.58);
  s.bezierCurveTo(-1.05, -0.58, -1.26, -0.78, -1.42, -1.25);
  s.quadraticCurveTo(-1.6, -1.78, -1.94, -1.82);
  s.quadraticCurveTo(-2.3, -1.86, -2.38, -1.48);
  // Left outer wing up to shoulder
  s.bezierCurveTo(-2.48, -0.95, -2.22, -0.05, -2.02, 0.36);
  s.quadraticCurveTo(-1.75, 0.88, -1.05, 0.88);
  return s;
}

function createTouchpadShape(): THREE.Shape {
  const t = new THREE.Shape();
  t.moveTo(-0.82, 0.74);
  t.lineTo(0.82, 0.74);
  t.quadraticCurveTo(0.95, 0.74, 0.91, 0.6);
  t.lineTo(0.76, 0.08);
  t.quadraticCurveTo(0.73, 0.0, 0.63, 0.0);
  t.lineTo(-0.63, 0.0);
  t.quadraticCurveTo(-0.73, 0.0, -0.76, 0.08);
  t.lineTo(-0.91, 0.6);
  t.quadraticCurveTo(-0.95, 0.74, -0.82, 0.74);
  return t;
}

export const IntroSplashScreen: React.FC<IntroSplashScreenProps> = ({ onEnter }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [leaving, setLeaving] = useState(false);
  const enteredRef = useRef(false);

  const triggerEnter = () => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    startAmbientLoop();
    setLeaving(true);
    window.setTimeout(() => {
      onEnter();
    }, 520);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let rafId = 0;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    const disposables: { dispose: () => void }[] = [];

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    try {
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x16072d, 0.036);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.55, 8.6);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.22;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);

      // Studio environment reflections for pearl-white shell, chrome bumpers & clearcoat touchpad
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
      disposables.push(envTex);

      // Balanced 3-point + violet/cyan PS5 rim lighting
      const hemi = new THREE.HemisphereLight(0xd8b4fe, 0x16072e, 0.95);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.25);
      keyLight.position.set(5.5, 7, 7.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimBlue = new THREE.DirectionalLight(0x38bdf8, 2.6);
      rimBlue.position.set(-6.5, 2.5, -3.5);
      scene.add(rimBlue);

      const rimPurple = new THREE.DirectionalLight(0xc084fc, 2.6);
      rimPurple.position.set(6.5, -1.5, -3.5);
      scene.add(rimPurple);

      const underGlow = new THREE.PointLight(0x0ea5e9, 2.4, 14, 2);
      underGlow.position.set(0, -2.5, 2.2);
      scene.add(underGlow);

      // DualSense PBR Materials
      const gripTex = createGripTexture();
      gripTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      disposables.push(gripTex);

      const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
        color: 0xf1f5f9,
        metalness: 0.08,
        roughness: 0.24,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      });

      const matteBlackMat = new THREE.MeshStandardMaterial({
        color: 0x0f1219,
        map: gripTex,
        metalness: 0.16,
        roughness: 0.72,
      });

      const glossyBlackMat = new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        metalness: 0.35,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });

      const touchpadMat = new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.08,
        roughness: 0.22,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
      });

      const chromeMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        metalness: 0.95,
        roughness: 0.14,
      });

      const ledBlueMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0284c7,
        emissiveIntensity: 3.0,
        roughness: 0.1,
        metalness: 0.1,
      });

      const ledPurpleMat = new THREE.MeshStandardMaterial({
        color: 0xe9d5ff,
        emissive: 0x9333ea,
        emissiveIntensity: 2.6,
        roughness: 0.1,
        metalness: 0.1,
      });

      const crystalBtnMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        metalness: 0.12,
        roughness: 0.08,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
      });

      disposables.push(
        pearlWhiteMat,
        matteBlackMat,
        glossyBlackMat,
        touchpadMat,
        chromeMat,
        ledBlueMat,
        ledPurpleMat,
        crystalBtnMat
      );

      // Composite 3D PS5 DualSense Controller Group
      const pad = new THREE.Group();
      pad.position.y = 0.68;
      pad.scale.setScalar(0.65);
      scene.add(pad);

      // 1) Pearl-White DualSense Outer Wings (Extruded with sculpted bevels)
      const shellGeo = new THREE.ExtrudeGeometry(createDualSenseShellShape(), {
        depth: 0.52,
        bevelEnabled: true,
        bevelThickness: 0.19,
        bevelSize: 0.14,
        bevelSegments: 6,
      });
      shellGeo.center();
      const shellMesh = new THREE.Mesh(shellGeo, pearlWhiteMat);
      shellMesh.castShadow = !isSoftwareGl;
      shellMesh.receiveShadow = !isSoftwareGl;
      pad.add(shellMesh);
      disposables.push(shellGeo);

      // 2) Matte Black Curved Inner Core Faceplate (PS5 two-tone signature!)
      const coreGeo = new THREE.CylinderGeometry(0.95, 0.85, 0.62, 32);
      coreGeo.scale(1.22, 1, 0.92);
      const coreMesh = new THREE.Mesh(coreGeo, matteBlackMat);
      coreMesh.rotation.x = Math.PI / 2;
      coreMesh.position.set(0, -0.18, 0.02);
      pad.add(coreMesh);
      disposables.push(coreGeo);

      // Lower matte black inner grip contours
      const innerGripGeo = new THREE.CylinderGeometry(0.32, 0.25, 1.35, 20);
      const innerGripL = new THREE.Mesh(innerGripGeo, matteBlackMat);
      innerGripL.position.set(-1.32, -0.78, -0.02);
      innerGripL.rotation.z = -0.34;
      const innerGripR = new THREE.Mesh(innerGripGeo, matteBlackMat);
      innerGripR.position.set(1.32, -0.78, -0.02);
      innerGripR.rotation.z = 0.34;
      pad.add(innerGripL, innerGripR);
      disposables.push(innerGripGeo);

      // 3) Sculpted Angled Touchpad with Flanking DualSense Cyan/Blue LED Light Bars
      const tpGeo = new THREE.ExtrudeGeometry(createTouchpadShape(), {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 3,
      });
      tpGeo.center();
      const touchpad = new THREE.Mesh(tpGeo, touchpadMat);
      touchpad.position.set(0, 0.56, 0.44);
      touchpad.rotation.x = -0.16;
      pad.add(touchpad);
      disposables.push(tpGeo);

      // Glowing DualSense LED strips flanking touchpad
      const ledStripGeo = new THREE.BoxGeometry(0.055, 0.72, 0.06);
      const ledL = new THREE.Mesh(ledStripGeo, ledBlueMat);
      ledL.position.set(-0.88, 0.54, 0.44);
      ledL.rotation.z = -0.22;
      ledL.rotation.x = -0.16;
      const ledR = new THREE.Mesh(ledStripGeo, ledBlueMat);
      ledR.position.set(0.88, 0.54, 0.44);
      ledR.rotation.z = 0.22;
      ledR.rotation.x = -0.16;
      pad.add(ledL, ledR);
      disposables.push(ledStripGeo);

      // 4) Symmetric PS5 Dual Analog Sticks (Bottom Center)
      const stickRingGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.12, 28);
      const stickShaftGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.24, 16);
      const stickCapGeo = new THREE.CylinderGeometry(0.24, 0.21, 0.12, 28);
      const stickGlowGeo = new THREE.TorusGeometry(0.32, 0.018, 8, 32);
      disposables.push(stickRingGeo, stickShaftGeo, stickCapGeo, stickGlowGeo);

      const addThumbstick = (x: number, glowMat: THREE.Material) => {
        const ring = new THREE.Mesh(stickRingGeo, glossyBlackMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, -0.34, 0.42);
        const shaft = new THREE.Mesh(stickShaftGeo, chromeMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.set(x, -0.34, 0.52);
        const cap = new THREE.Mesh(stickCapGeo, matteBlackMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(x, -0.34, 0.65);
        const glow = new THREE.Mesh(stickGlowGeo, glowMat);
        glow.position.set(x, -0.34, 0.46);
        pad.add(ring, shaft, cap, glow);
      };
      addThumbstick(-0.62, ledBlueMat);
      addThumbstick(0.62, ledPurpleMat);

      // 5) Translucent Crystalline D-Pad (Left Side)
      const dpadHGeo = new THREE.BoxGeometry(0.64, 0.2, 0.13);
      const dpadVGeo = new THREE.BoxGeometry(0.2, 0.64, 0.13);
      const dpadCenterGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.15, 16);
      const dpadH = new THREE.Mesh(dpadHGeo, crystalBtnMat);
      const dpadV = new THREE.Mesh(dpadVGeo, crystalBtnMat);
      const dpadC = new THREE.Mesh(dpadCenterGeo, glossyBlackMat);
      dpadH.position.set(-1.38, 0.34, 0.44);
      dpadV.position.set(-1.38, 0.34, 0.44);
      dpadC.rotation.x = Math.PI / 2;
      dpadC.position.set(-1.38, 0.34, 0.43);
      pad.add(dpadH, dpadV, dpadC);
      disposables.push(dpadHGeo, dpadVGeo, dpadCenterGeo);

      // 6) 4 DualSense Face Buttons with Subtle Luminous Accent Cores (Right Side)
      const faceBtnGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.15, 24);
      const btnDotGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 16);
      disposables.push(faceBtnGeo, btnDotGeo);

      const faceSpecs: { dx: number; dy: number; color: number; em: number }[] = [
        { dx: 0, dy: 0.3, color: 0x34d399, em: 0x059669 }, // Triangle
        { dx: 0.3, dy: 0, color: 0xfb7185, em: 0xe11d48 }, // Circle
        { dx: 0, dy: -0.3, color: 0x60a5fa, em: 0x2563eb }, // Cross
        { dx: -0.3, dy: 0, color: 0xf472b6, em: 0xdb2777 }, // Square
      ];
      faceSpecs.forEach((f) => {
        const cap = new THREE.Mesh(faceBtnGeo, crystalBtnMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(1.38 + f.dx, 0.34 + f.dy, 0.44);
        const dotMat = new THREE.MeshStandardMaterial({
          color: f.color,
          emissive: f.em,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        });
        disposables.push(dotMat);
        const dot = new THREE.Mesh(btnDotGeo, dotMat);
        dot.rotation.x = Math.PI / 2;
        dot.position.set(1.38 + f.dx, 0.34 + f.dy, 0.445);
        pad.add(cap, dot);
      });

      // 7) L1 / R1 Bumpers & L2 / R2 Curved Adaptive Triggers on Top
      const bumperGeo = new THREE.BoxGeometry(0.88, 0.15, 0.36);
      const triggerGeo = new THREE.BoxGeometry(0.68, 0.28, 0.24);
      const l1 = new THREE.Mesh(bumperGeo, glossyBlackMat);
      l1.position.set(-1.35, 1.04, 0.04);
      l1.rotation.z = 0.09;
      const r1 = new THREE.Mesh(bumperGeo, glossyBlackMat);
      r1.position.set(1.35, 1.04, 0.04);
      r1.rotation.z = -0.09;
      const l2 = new THREE.Mesh(triggerGeo, matteBlackMat);
      l2.position.set(-1.35, 1.06, -0.22);
      l2.rotation.x = 0.32;
      const r2 = new THREE.Mesh(triggerGeo, matteBlackMat);
      r2.position.set(1.35, 1.06, -0.22);
      r2.rotation.x = 0.32;
      pad.add(l1, r1, l2, r2);
      disposables.push(bumperGeo, triggerGeo);

      // 8) PS Center Button, Create/Options Pill Buttons, & USB-C Port Accent
      const psBtnGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20);
      const psBtn = new THREE.Mesh(psBtnGeo, ledBlueMat);
      psBtn.rotation.x = Math.PI / 2;
      psBtn.position.set(0, -0.28, 0.45);
      const miniPillGeo = new THREE.BoxGeometry(0.08, 0.2, 0.08);
      const createBtn = new THREE.Mesh(miniPillGeo, chromeMat);
      createBtn.position.set(-1.02, 0.72, 0.45);
      createBtn.rotation.z = -0.22;
      const optionsBtn = new THREE.Mesh(miniPillGeo, chromeMat);
      optionsBtn.position.set(1.02, 0.72, 0.45);
      optionsBtn.rotation.z = 0.22;
      const usbGeo = new THREE.BoxGeometry(0.32, 0.08, 0.14);
      const usbPort = new THREE.Mesh(usbGeo, chromeMat);
      usbPort.position.set(0, 1.05, 0.0);
      pad.add(psBtn, createBtn, optionsBtn, usbPort);
      disposables.push(psBtnGeo, miniPillGeo, usbGeo);

      // Back light-bar detail so 360° back rotation looks just as realistic
      const backTrimGeo = new THREE.BoxGeometry(1.75, 0.14, 0.06);
      const backGlow = new THREE.Mesh(backTrimGeo, ledPurpleMat);
      backGlow.position.set(0, 0.48, -0.45);
      pad.add(backGlow);
      disposables.push(backTrimGeo);

      // Soft Floating Glow Ring & Radial Shadow under the controller
      const haloGeo = new THREE.TorusGeometry(3.2, 0.032, 12, 100);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 1.5,
        metalness: 0.8,
        roughness: 0.2,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI * 0.44;
      halo.position.y = 0.56;
      halo.scale.setScalar(0.68);
      scene.add(halo);
      disposables.push(haloGeo, haloMat);

      const floorTex = createGlowFloorTexture();
      const floorGeo = new THREE.PlaneGeometry(6.8, 6.8);
      const floorMat = new THREE.MeshBasicMaterial({
        map: floorTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.65;
      floor.scale.setScalar(0.75);
      scene.add(floor);
      disposables.push(floorTex, floorGeo, floorMat);

      // Stardust Field
      const pCount = 420;
      const positions = new Float32Array(pCount * 3);
      const colors = new Float32Array(pCount * 3);
      const cPurple = new THREE.Color(0xc084fc);
      const cCyan = new THREE.Color(0x38bdf8);
      const cAmber = new THREE.Color(0xfbbf24);
      for (let i = 0; i < pCount; i++) {
        const i3 = i * 3;
        const rad = 4.2 + Math.random() * 10;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i3] = rad * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = rad * Math.sin(phi) * Math.sin(theta) * 0.68;
        positions[i3 + 2] = rad * Math.cos(phi) - 1.5;
        const col = i % 5 === 0 ? cAmber : i % 2 === 0 ? cPurple : cCyan;
        colors[i3] = col.r;
        colors[i3 + 1] = col.g;
        colors[i3 + 2] = col.b;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const pMat = new THREE.PointsMaterial({
        size: 0.08,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);
      disposables.push(pGeo, pMat);

      if (!isSoftwareGl) renderer.compile(scene, camera);

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      let angle = 0;

      const afterDraw = (cb: () => void) => {
        const gl = renderer?.getContext() as WebGL2RenderingContext | undefined;
        if (!gl || !gl.fenceSync) {
          rafId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) rafId = window.setTimeout(poll, 5);
          else {
            if (sync) gl.deleteSync(sync);
            rafId = window.setTimeout(cb, 80);
          }
        };
        rafId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed || !renderer) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;
        angle += dt * 1.45; // Crisp continuous 360-degree showcase spin

        pad.rotation.y = angle;
        pad.rotation.x = Math.sin(elapsed * 1.1) * 0.16 + 0.12;
        pad.position.y = 0.68 + Math.sin(elapsed * 1.8) * 0.12;
        halo.rotation.z = elapsed * 0.35;
        particles.rotation.y = elapsed * 0.08;

        renderer.render(scene, camera);
        if (isSoftwareGl) afterDraw(tick);
        else rafId = requestAnimationFrame(tick);
      };
      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(rafId);
        window.removeEventListener('resize', onResize);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
      };
    }
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-end pb-14 sm:pb-16 overflow-hidden transition-opacity duration-500 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } bg-[radial-gradient(ellipse_at_50%_40%,#4c1d95_0%,#2e1065_42%,#14062b_78%,#070214_100%)]`}
      style={{ zIndex: 9999 }}
      role="dialog"
      aria-label="MULTI STUDIO Intro"
    >
      {/* Glowing deep-purple cosmic nebula blooms */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_28%,rgba(192,132,252,0.36),transparent_48%),radial-gradient(circle_at_76%_68%,rgba(56,189,248,0.24),transparent_46%),radial-gradient(circle_at_50%_48%,rgba(168,85,247,0.3),transparent_56%)]"
      />

      {/* Full-screen 3D PS5 DualSense Controller Canvas */}
      <div ref={containerRef} className="absolute inset-0 z-[1] pointer-events-none" aria-hidden="true" />

      {/* Brand Title & Enter Studio Button anchored cleanly below the hovering 3D controller */}
      <div className="relative z-10 text-center px-6 flex flex-col items-center gap-4">
        <h1
          className="font-display font-extrabold tracking-[0.14em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-fuchsia-300 drop-shadow-[0_0_28px_rgba(168,85,247,0.75)]"
          style={{ fontSize: 'clamp(2.2rem, 5.2vw, 4rem)', lineHeight: 1.05 }}
        >
          MULTI STUDIO
        </h1>

        <p className="text-[13px] sm:text-[15px] tracking-[0.16em] uppercase text-purple-200/90 font-medium">
          Websites · Interactive Design · Live Preview
        </p>

        <button
          type="button"
          onClick={triggerEnter}
          className="mt-2 group inline-flex items-center justify-center gap-2.5 px-10 py-4 rounded-2xl font-display font-bold text-[17px] text-[#050811] bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-300 shadow-[0_0_44px_rgba(192,132,252,0.6),0_12px_36px_rgba(34,211,238,0.35)] hover:scale-[1.04] transition-all cursor-pointer"
        >
          <span>Enter Studio</span>
          <ArrowRight size={19} strokeWidth={2.5} className="transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};
