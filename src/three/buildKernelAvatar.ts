import * as THREE from 'three';
import { AvatarMood } from '../utils/avatarAssistantLogic';

export interface ProceduralAvatarRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  leftArmGroup: THREE.Group;
  rightArmGroup: THREE.Group;
  chestCoreMat: THREE.MeshStandardMaterial;
  visorGlowMat: THREE.MeshStandardMaterial;
  voiceBars: THREE.Mesh[];
  dispose: () => void;
}

export interface WorkstationStageRig {
  stageGroup: THREE.Group;
  haloRing: THREE.Mesh;
  dispose: () => void;
}

function createPedestalGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    // Concentric technical rings
    const radii = [70, 130, 190, 238];
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 2;
    for (const r of radii) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const inner = i % 3 === 0 ? 150 : 175;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * 238, cy + Math.sin(angle) * 238);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.28)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorkstationStage(maxAnisotropy: number): WorkstationStageRig {
  const stageGroup = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Ground floor plane
  const floorGeo = new THREE.CircleGeometry(18, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1222,
    roughness: 0.88,
    metalness: 0.12,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.14;
  floor.receiveShadow = true;
  stageGroup.add(floor);
  disposables.push(floorGeo, floorMat);

  // Pedestal base cylinder
  const baseGeo = new THREE.CylinderGeometry(1.22, 1.38, 0.14, 48);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.78,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = -0.07;
  base.receiveShadow = true;
  stageGroup.add(base);
  disposables.push(baseGeo, baseMat);

  // Pedestal top dial surface (offset >= 0.02 above base top or polygonOffset)
  const gridTex = createPedestalGridTexture(maxAnisotropy);
  const dialGeo = new THREE.CircleGeometry(1.16, 48);
  const dialMat = new THREE.MeshStandardMaterial({
    map: gridTex,
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dial.rotation.x = -Math.PI / 2;
  dial.position.y = 0.002;
  dial.receiveShadow = true;
  stageGroup.add(dial);
  disposables.push(gridTex, dialGeo, dialMat);

  // Beveled metallic pedestal rim
  const rimGeo = new THREE.TorusGeometry(1.2, 0.028, 16, 64);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.85,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.005;
  stageGroup.add(rim);
  disposables.push(rimGeo, rimMat);

  // Radial contact shadow disc directly on pedestal surface
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.CircleGeometry(0.92, 32);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  stageGroup.add(contactShadow);
  disposables.push(shadowTex, shadowGeo, shadowMat);

  // Architectural full rear halo ring behind the avatar
  const haloGeo = new THREE.TorusGeometry(1.48, 0.02, 12, 72);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.8,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.set(0, 1.32, -0.78);
  stageGroup.add(haloRing);
  disposables.push(haloGeo, haloMat);

  return {
    stageGroup,
    haloRing,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}

export function buildKernelAvatar(variant: 'companion' | 'sentinel' = 'companion'): ProceduralAvatarRig {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const shellPrimaryColor = variant === 'companion' ? 0xe2e8f0 : 0x1e293b;
  const accentColor = variant === 'companion' ? 0x0ea5e9 : 0x10b981;

  // Varied PBR materials (>= 0.25 roughness delta between shell, joint, visor)
  const shellMat = new THREE.MeshStandardMaterial({
    color: shellPrimaryColor,
    roughness: 0.34,
    metalness: 0.18,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.35,
  });
  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.86,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x090f1c,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const chestCoreMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.2,
  });
  const visorGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: accentColor,
    emissiveIntensity: 1.75,
    roughness: 0.2,
    metalness: 0.1,
  });
  disposables.push(
    shellMat,
    jointMat,
    brushedMetalMat,
    visorMat,
    chestCoreMat,
    visorGlowMat
  );

  // 1. Lower Stabilizer Boots & Legs (grounded at y = 0)
  const legGeo = new THREE.CylinderGeometry(0.085, 0.1, 0.56, 20);
  const footGeo = new THREE.BoxGeometry(0.18, 0.1, 0.28);
  const hipGeo = new THREE.CylinderGeometry(0.2, 0.16, 0.16, 24);
  disposables.push(legGeo, footGeo, hipGeo);

  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(footGeo, brushedMetalMat);
    foot.position.set(side * 0.16, 0.05, 0.03);
    foot.castShadow = true;
    root.add(foot);

    const leg = new THREE.Mesh(legGeo, jointMat);
    leg.position.set(side * 0.15, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
  }

  const hip = new THREE.Mesh(hipGeo, jointMat);
  hip.position.set(0, 0.68, 0);
  hip.castShadow = true;
  root.add(hip);

  // 2. Sculpted Lathe Torso Chassis
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.74, 0);
  root.add(torsoGroup);

  const torsoProfile = [
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.28, 0.38),
    new THREE.Vector2(0.25, 0.5),
    new THREE.Vector2(0.13, 0.56),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 32);
  const torsoMesh = new THREE.Mesh(torsoGeo, shellMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);
  disposables.push(torsoGeo);

  // Collar Gimbal Ring
  const collarGeo = new THREE.TorusGeometry(0.145, 0.025, 14, 32);
  const collar = new THREE.Mesh(collarGeo, brushedMetalMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.55, 0);
  torsoGroup.add(collar);
  disposables.push(collarGeo);

  // Chest Core Emblem
  const coreFrameGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.035, 24);
  const coreFrame = new THREE.Mesh(coreFrameGeo, brushedMetalMat);
  coreFrame.rotation.x = Math.PI / 2;
  coreFrame.position.set(0, 0.36, 0.255);
  torsoGroup.add(coreFrame);

  const coreGemGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.042, 24);
  const coreGem = new THREE.Mesh(coreGemGeo, chestCoreMat);
  coreGem.rotation.x = Math.PI / 2;
  coreGem.position.set(0, 0.36, 0.26);
  torsoGroup.add(coreGem);
  disposables.push(coreFrameGeo, coreGemGeo);

  // Rear Thermal Spine Fins (ExtrudeGeometry)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.14, 0.04);
  finShape.lineTo(0.1, 0.32);
  finShape.lineTo(0, 0.36);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const finMesh = new THREE.Mesh(finGeo, brushedMetalMat);
  finMesh.position.set(-0.015, 0.14, -0.27);
  finMesh.rotation.y = Math.PI / 2;
  torsoGroup.add(finMesh);
  disposables.push(finGeo);

  // 3. Articulated Arms (Left & Right)
  const shoulderGeo = new THREE.SphereGeometry(0.085, 20, 16);
  const upperArmGeo = new THREE.CapsuleGeometry(0.055, 0.18, 8, 16);
  const forearmGeo = new THREE.CapsuleGeometry(0.048, 0.18, 8, 16);
  const handGeo = new THREE.SphereGeometry(0.058, 16, 12);
  disposables.push(shoulderGeo, upperArmGeo, forearmGeo, handGeo);

  const buildArm = (side: -1 | 1): THREE.Group => {
    const armRoot = new THREE.Group();
    armRoot.position.set(side * 0.31, 0.45, 0);

    const shoulder = new THREE.Mesh(shoulderGeo, brushedMetalMat);
    shoulder.castShadow = true;
    armRoot.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, shellMat);
    upperArm.position.set(side * 0.02, -0.15, 0);
    upperArm.rotation.z = side * 0.12;
    upperArm.castShadow = true;
    armRoot.add(upperArm);

    const forearm = new THREE.Mesh(forearmGeo, jointMat);
    forearm.position.set(side * 0.04, -0.36, 0.05);
    forearm.rotation.x = -0.35;
    forearm.castShadow = true;
    armRoot.add(forearm);

    const hand = new THREE.Mesh(handGeo, brushedMetalMat);
    hand.position.set(side * 0.04, -0.49, 0.11);
    hand.castShadow = true;
    armRoot.add(hand);

    return armRoot;
  };

  const leftArmGroup = buildArm(-1);
  const rightArmGroup = buildArm(1);
  torsoGroup.add(leftArmGroup, rightArmGroup);

  // 4. Articulated Head, Optical Visor, Eyes, Antennas & Speaking Jaw Bar
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.65, 0);
  torsoGroup.add(headGroup);

  const neckGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.12, 16);
  const neck = new THREE.Mesh(neckGeo, jointMat);
  neck.position.set(0, 0.01, 0);
  headGroup.add(neck);

  const craniumGeo = new THREE.SphereGeometry(0.24, 32, 24);
  const cranium = new THREE.Mesh(craniumGeo, shellMat);
  cranium.scale.set(1.06, 0.96, 1.02);
  cranium.position.set(0, 0.22, 0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const visorGeo = new THREE.SphereGeometry(0.218, 28, 20, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.28, Math.PI * 0.42);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.22, 0.04);
  visor.rotation.y = Math.PI / 2;
  headGroup.add(visor);
  disposables.push(neckGeo, craniumGeo, visorGeo);

  // Expressive Eyes inside Visor
  const eyeGeo = new THREE.SphereGeometry(0.036, 16, 12);
  disposables.push(eyeGeo);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, visorGlowMat);
    eye.scale.set(1.3, 0.88, 0.48);
    eye.position.set(side * 0.082, 0.245, 0.228);
    headGroup.add(eye);
  }

  // Ear sensor pods & antennas
  const earGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.04, 20);
  const antennaGeo = new THREE.CylinderGeometry(0.008, 0.016, 0.16, 12);
  disposables.push(earGeo, antennaGeo);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, brushedMetalMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.25, 0.22, 0);
    headGroup.add(ear);

    const antenna = new THREE.Mesh(antennaGeo, brushedMetalMat);
    antenna.position.set(side * 0.26, 0.34, -0.02);
    antenna.rotation.z = -side * 0.14;
    headGroup.add(antenna);
  }

  // Articulated Jaw / Voice Equalizer Grille (animates vertically & scales bars on speech)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, 0.125, 0.215);
  headGroup.add(jawGroup);

  const jawFrameGeo = new THREE.BoxGeometry(0.15, 0.036, 0.04);
  const jawFrame = new THREE.Mesh(jawFrameGeo, jointMat);
  jawGroup.add(jawFrame);

  const barGeo = new THREE.BoxGeometry(0.014, 0.022, 0.014);
  const voiceBars: THREE.Mesh[] = [];
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(barGeo, visorGlowMat);
    bar.position.set(i * 0.024, 0, 0.018);
    jawGroup.add(bar);
    voiceBars.push(bar);
  }
  disposables.push(jawFrameGeo, barGeo);

  return {
    root,
    torsoGroup,
    headGroup,
    jawGroup,
    leftArmGroup,
    rightArmGroup,
    chestCoreMat,
    visorGlowMat,
    voiceBars,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}

export function applyAvatarMoodColors(
  rig: ProceduralAvatarRig,
  mood: AvatarMood,
  isSpeaking: boolean,
  isListening: boolean
) {
  let targetHex = 0x0ea5e9;
  if (isListening) {
    targetHex = 0x10b981;
  } else if (isSpeaking) {
    targetHex = 0x38bdf8;
  } else if (mood === 'focused') {
    targetHex = 0xf59e0b;
  } else if (mood === 'happy') {
    targetHex = 0x10b981;
  } else if (mood === 'alert') {
    targetHex = 0xef4444;
  }
  rig.chestCoreMat.color.setHex(targetHex);
  rig.chestCoreMat.emissive.setHex(targetHex);
  rig.visorGlowMat.color.setHex(targetHex);
  rig.visorGlowMat.emissive.setHex(targetHex);
}
