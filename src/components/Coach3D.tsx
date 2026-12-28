import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MOVE_MAP } from '../data/moves';
import type { CameraPreset, MoveId, MuscleId, Stance } from '../types';

export interface Coach3DProps {
  move: MoveId;
  stance?: Stance;
  speed?: number;
  paused?: boolean;
  /** Optional 0..1 manual scrub position for Teach Mode step-by-step */
  manualProgress?: number | null;
  cameraPreset?: CameraPreset;
  showMuscles?: boolean;
  showRing?: boolean;
  className?: string;
  /** Called whenever a full move cycle completes during continuous playback */
  onCycleComplete?: () => void;
  /** Optional compact badge overlay in corner */
  label?: string;
  sublabel?: string;
  accentColor?: string;
}

interface JointRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  muscles: Record<MuscleId, THREE.Mesh[]>;
}

interface PoseState {
  rootX: number;
  rootY: number;
  rootZ: number;
  rootRotY: number;
  hipRotX: number;
  hipRotY: number;
  hipRotZ: number;
  spineRotX: number;
  spineRotY: number;
  spineRotZ: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  lShX: number;
  lShY: number;
  lShZ: number;
  lElX: number;
  lElY: number;
  rShX: number;
  rShY: number;
  rShZ: number;
  rElX: number;
  rElY: number;
  lHipX: number;
  lHipZ: number;
  lKneeX: number;
  lAnkleX: number;
  rHipX: number;
  rHipZ: number;
  rKneeX: number;
  rAnkleX: number;
}

const GUARD_POSE: PoseState = {
  rootX: 0,
  rootY: 0,
  rootZ: 0,
  rootRotY: 0.42, // angled orthodox stance (left side forward)
  hipRotX: 0.06,
  hipRotY: -0.08,
  hipRotZ: 0,
  spineRotX: 0.14,
  spineRotY: 0.06,
  spineRotZ: 0,
  headRotX: 0.12,
  headRotY: -0.42,
  headRotZ: 0,
  // Lead (left) hand forward high guard
  lShX: -0.88,
  lShY: 0.15,
  lShZ: 0.24,
  lElX: -1.85,
  lElY: -0.1,
  // Rear (right) hand tight to cheek
  rShX: -0.78,
  rShY: -0.18,
  rShZ: -0.28,
  rElX: -2.05,
  rElY: 0.12,
  // Athletic staggered knees
  lHipX: -0.34,
  lHipZ: 0.16,
  lKneeX: 0.46,
  lAnkleX: -0.12,
  rHipX: 0.18,
  rHipZ: -0.18,
  rKneeX: 0.36,
  rAnkleX: -0.28,
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function blendPose(a: PoseState, b: Partial<PoseState>, t: number): PoseState {
  const out: PoseState = { ...a };
  (Object.keys(b) as Array<keyof PoseState>).forEach((k) => {
    const target = b[k];
    if (target !== undefined) {
      out[k] = lerp(a[k], target, t);
    }
  });
  return out;
}

/** Envelope peaking smoothly around impact (0.48–0.65) and returning to guard */
function punchEnvelope(p: number, loadEnd = 0.22, impactStart = 0.48, impactEnd = 0.64): { load: number; hit: number } {
  if (p <= loadEnd) {
    return { load: easeInOutQuad(p / loadEnd), hit: 0 };
  }
  if (p <= impactStart) {
    const u = (p - loadEnd) / (impactStart - loadEnd);
    return { load: 1 - u, hit: easeOutCubic(u) };
  }
  if (p <= impactEnd) {
    return { load: 0, hit: 1 };
  }
  const u = (p - impactEnd) / (1 - impactEnd);
  return { load: 0, hit: 1 - easeInOutQuad(u) };
}

function computePose(move: MoveId, p: number, timeSec: number): PoseState {
  const bounce = Math.sin(timeSec * 6.5) * 0.025;
  const breathe = Math.sin(timeSec * 3.1) * 0.015;
  const base: PoseState = {
    ...GUARD_POSE,
    rootY: GUARD_POSE.rootY + bounce,
    spineRotX: GUARD_POSE.spineRotX + breathe,
    lKneeX: GUARD_POSE.lKneeX - bounce * 2.2,
    rKneeX: GUARD_POSE.rKneeX - bounce * 2.2,
  };

  if (move === 'idle') {
    const sway = Math.sin(timeSec * 2.3) * 0.06;
    return blendPose(base, {
      rootX: sway,
      spineRotY: 0.06 + Math.sin(timeSec * 1.9) * 0.05,
      lShX: GUARD_POSE.lShX + Math.sin(timeSec * 4.2) * 0.04,
      rShX: GUARD_POSE.rShX - Math.sin(timeSec * 4.2) * 0.04,
    }, 1);
  }

  if (move === 'jab') {
    const { load, hit } = punchEnvelope(p, 0.16, 0.44, 0.62);
    let pose = blendPose(base, {
      rootZ: 0.08,
      spineRotY: -0.06,
      lShX: -0.92,
      lElX: -1.9,
    }, load);
    pose = blendPose(pose, {
      rootZ: 0.24,
      rootY: -0.03,
      hipRotY: -0.18,
      spineRotY: -0.34,
      spineRotX: 0.22,
      headRotY: -0.1,
      headRotX: 0.16,
      // Left arm shoots straight forward down pipe
      lShX: -1.52,
      lShY: 0.36,
      lShZ: 0.04,
      lElX: -0.12,
      lElY: 0.1,
      // Right glove locked tightly to chin
      rShX: -0.82,
      rShY: -0.25,
      rShZ: -0.22,
      rElX: -2.18,
      lHipX: -0.44,
      lKneeX: 0.56,
      rHipX: 0.28,
      rKneeX: 0.24,
    }, hit);
    return pose;
  }

  if (move === 'cross') {
    const { load, hit } = punchEnvelope(p, 0.2, 0.46, 0.64);
    let pose = blendPose(base, {
      hipRotY: -0.28,
      spineRotY: -0.22,
      rootZ: -0.04,
      rShX: -0.74,
      rElX: -2.1,
    }, load);
    pose = blendPose(pose, {
      rootZ: 0.26,
      rootY: -0.05,
      rootRotY: 0.24,
      hipRotY: 0.56,
      spineRotY: 0.62,
      spineRotX: 0.26,
      headRotY: -0.86,
      headRotX: 0.18,
      // Right arm drives full straight extension
      rShX: -1.54,
      rShY: -0.42,
      rShZ: -0.05,
      rElX: -0.1,
      // Lead glove pulls tightly to jawline
      lShX: -0.84,
      lShY: 0.24,
      lShZ: 0.3,
      lElX: -2.2,
      // Rear foot pivots outward & lifts heel
      lHipX: -0.48,
      lKneeX: 0.62,
      rHipX: 0.34,
      rKneeX: 0.28,
      rAnkleX: -0.58,
    }, hit);
    return pose;
  }

  if (move === 'lead-hook') {
    const { load, hit } = punchEnvelope(p, 0.22, 0.5, 0.66);
    let pose = blendPose(base, {
      hipRotY: -0.34,
      spineRotY: -0.36,
      rootX: -0.06,
      lShX: -1.15,
      lShZ: 0.85,
      lElX: -1.45,
      lHipX: -0.42,
      lKneeX: 0.54,
    }, load);
    pose = blendPose(pose, {
      rootX: 0.08,
      rootZ: 0.14,
      rootY: -0.04,
      hipRotY: 0.38,
      spineRotY: 0.66,
      spineRotX: 0.2,
      headRotY: -0.78,
      // Lead arm horizontal 90° hook sweeping across
      lShX: -1.48,
      lShY: -0.48,
      lShZ: 0.65,
      lElX: -1.52,
      lElY: 0.35,
      rShX: -0.82,
      rShZ: -0.22,
      rElX: -2.22,
      lHipX: -0.36,
      lKneeX: 0.52,
      lAnkleX: -0.24,
    }, hit);
    return pose;
  }

  if (move === 'rear-hook') {
    const { load, hit } = punchEnvelope(p, 0.22, 0.5, 0.66);
    let pose = blendPose(base, {
      hipRotY: -0.3,
      spineRotY: -0.35,
      rShX: -1.2,
      rShZ: -0.82,
      rElX: -1.5,
    }, load);
    pose = blendPose(pose, {
      rootZ: 0.14,
      rootY: -0.05,
      hipRotY: 0.58,
      spineRotY: 0.58,
      spineRotX: 0.2,
      headRotY: -0.82,
      rShX: -1.46,
      rShY: 0.52,
      rShZ: -0.62,
      rElX: -1.54,
      lShX: -0.88,
      lElX: -2.18,
      rAnkleX: -0.5,
      lKneeX: 0.58,
    }, hit);
    return pose;
  }

  if (move === 'lead-uppercut') {
    const { load, hit } = punchEnvelope(p, 0.24, 0.52, 0.68);
    let pose = blendPose(base, {
      rootY: -0.18,
      spineRotX: 0.28,
      spineRotY: -0.3,
      hipRotY: -0.22,
      lShX: -0.4,
      lShZ: 0.28,
      lElX: -1.48,
      lHipX: -0.58,
      lKneeX: 0.88,
      rKneeX: 0.68,
    }, load);
    pose = blendPose(pose, {
      rootY: 0.04,
      rootZ: 0.12,
      hipRotY: 0.24,
      spineRotX: -0.02,
      spineRotY: 0.36,
      headRotY: -0.55,
      headRotX: 0.2,
      lShX: -1.42,
      lShY: -0.12,
      lShZ: 0.16,
      lElX: -1.28,
      rElX: -2.2,
      lKneeX: 0.28,
      rKneeX: 0.26,
    }, hit);
    return pose;
  }

  if (move === 'rear-uppercut') {
    const { load, hit } = punchEnvelope(p, 0.24, 0.52, 0.68);
    let pose = blendPose(base, {
      rootY: -0.2,
      spineRotX: 0.32,
      spineRotY: -0.34,
      hipRotY: -0.34,
      rShX: -0.34,
      rShZ: -0.26,
      rElX: -1.45,
      rHipX: 0.1,
      rKneeX: 0.82,
      lKneeX: 0.72,
    }, load);
    pose = blendPose(pose, {
      rootY: 0.05,
      rootZ: 0.14,
      hipRotY: 0.46,
      spineRotX: -0.04,
      spineRotY: 0.52,
      headRotY: -0.78,
      headRotX: 0.2,
      rShX: -1.48,
      rShY: 0.14,
      rShZ: -0.14,
      rElX: -1.22,
      lElX: -2.2,
      rAnkleX: -0.52,
      rKneeX: 0.24,
      lKneeX: 0.3,
    }, hit);
    return pose;
  }

  if (move === 'slip-left') {
    const { hit } = punchEnvelope(p, 0.18, 0.42, 0.68);
    return blendPose(base, {
      rootX: -0.22,
      rootY: -0.14,
      hipRotZ: -0.08,
      spineRotX: 0.34,
      spineRotY: -0.34,
      spineRotZ: -0.28,
      headRotZ: 0.16,
      headRotY: -0.12,
      lKneeX: 0.78,
      rKneeX: 0.54,
      lElX: -2.15,
      rElX: -2.15,
    }, hit);
  }

  if (move === 'slip-right') {
    const { hit } = punchEnvelope(p, 0.18, 0.42, 0.68);
    return blendPose(base, {
      rootX: 0.22,
      rootY: -0.14,
      hipRotZ: 0.08,
      spineRotX: 0.3,
      spineRotY: 0.36,
      spineRotZ: 0.28,
      headRotZ: -0.16,
      headRotY: -0.68,
      rKneeX: 0.76,
      lKneeX: 0.56,
      lElX: -2.15,
      rElX: -2.15,
    }, hit);
  }

  if (move === 'roll') {
    const wave = Math.sin(p * Math.PI); // 0 -> 1 -> 0 vertical drop
    const lat = -Math.sin(p * Math.PI * 2) * 0.28; // smooth U-shape side to side
    return blendPose(base, {
      rootX: lat,
      rootY: -0.32 * wave,
      spineRotX: 0.42 * wave + 0.12,
      spineRotZ: lat * 0.6,
      spineRotY: lat * 0.9,
      headRotX: 0.05,
      lHipX: -0.68 * wave - 0.34,
      lKneeX: 0.92 * wave + 0.42,
      rHipX: -0.45 * wave + 0.15,
      rKneeX: 0.88 * wave + 0.34,
      lElX: -2.18,
      rElX: -2.18,
    }, 1);
  }

  // Footwork: step-in + 45° pivot + reset
  if (move === 'footwork') {
    const step = Math.sin(p * Math.PI);
    const pivot = Math.sin(Math.max(0, (p - 0.25) / 0.55) * Math.PI);
    return blendPose(base, {
      rootZ: 0.24 * step,
      rootX: -0.18 * pivot,
      rootY: Math.abs(Math.sin(p * Math.PI * 3)) * 0.06,
      rootRotY: 0.42 + 0.48 * pivot,
      headRotY: -0.42 - 0.24 * pivot,
      lAnkleX: -0.36 * step,
      rAnkleX: -0.42 * step,
      lKneeX: 0.52 + 0.12 * step,
      rKneeX: 0.42 + 0.14 * step,
    }, 1);
  }

  return base;
}

function createRingLogoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Dark matte canvas texture
    ctx.fillStyle = '#181a22';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle canvas weave lines
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    // Center rings
    ctx.strokeStyle = 'rgba(255,59,48,0.65)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 256, 148, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245,185,66,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 256, 128, 0, Math.PI * 2);
    ctx.stroke();

    // Wordmark
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '800 44px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOXMAXXING', 256, 244);

    ctx.fillStyle = 'rgba(255,59,48,0.9)';
    ctx.font = '700 18px "Inter", sans-serif';
    ctx.fillText('AI FIGHT CAMP', 256, 282);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function buildBoxerRig(): JointRig {
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc98f6b,
    roughness: 0.42,
    metalness: 0.08,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x151720,
    roughness: 0.55,
    metalness: 0.25,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b942,
    roughness: 0.3,
    metalness: 0.72,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0xe02822,
    roughness: 0.24,
    metalness: 0.18,
  });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xebebef,
    roughness: 0.85,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x181920,
    roughness: 0.48,
    metalness: 0.2,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x171414,
    roughness: 0.9,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    roughness: 0.4,
    metalness: 0.2,
  });

  const makeMuscleMat = () =>
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
      roughness: 0.25,
      depthWrite: false,
    });

  const muscles: Record<MuscleId, THREE.Mesh[]> = {
    delts: [],
    chest: [],
    core: [],
    obliques: [],
    lats: [],
    biceps: [],
    triceps: [],
    forearms: [],
    glutes: [],
    quads: [],
    calves: [],
  };

  const addMuscle = (
    parent: THREE.Object3D,
    id: MuscleId,
    geo: THREE.BufferGeometry,
    pos: [number, number, number],
    rot: [number, number, number] = [0, 0, 0]
  ) => {
    const mesh = new THREE.Mesh(geo, makeMuscleMat());
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    muscles[id].push(mesh);
  };

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.set(0, 0.98, 0);
  root.add(hips);

  // Pelvis / boxing shorts (lowered & tapered so waistband never z-fights)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.192, 0.2, 24), shortsMat);
  pelvis.scale.set(1.12, 1, 0.82);
  pelvis.position.y = -0.015;
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Championship waistband — clearly proud of shorts & abdomen to prevent z-fighting
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.178, 0.072, 28), trimGoldMat);
  waist.scale.set(1.13, 1, 0.84);
  waist.position.y = 0.098;
  hips.add(waist);

  const beltPlate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.056, 0.028), bandMat);
  beltPlate.position.set(0, 0.098, 0.156);
  hips.add(beltPlate);

  // Glutes muscle highlights (snug back contours)
  addMuscle(hips, 'glutes', new THREE.SphereGeometry(0.082, 14, 12), [-0.082, -0.03, -0.095]);
  addMuscle(hips, 'glutes', new THREE.SphereGeometry(0.082, 14, 12), [0.082, -0.03, -0.095]);

  // Spine & torso
  const spine = new THREE.Group();
  spine.position.set(0, 0.12, 0);
  hips.add(spine);

  // Lower abdomen / core — smooth tapered capsule-like profile
  const abs = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.156, 0.28, 22), skinMat);
  abs.scale.set(1.06, 1, 0.78);
  abs.position.y = 0.14;
  abs.castShadow = true;
  spine.add(abs);

  // Core & oblique highlights (tucked tightly against torso above waistband)
  addMuscle(spine, 'core', new THREE.BoxGeometry(0.12, 0.16, 0.03), [0, 0.165, 0.128]);
  addMuscle(spine, 'obliques', new THREE.CapsuleGeometry(0.036, 0.1, 6, 10), [-0.145, 0.155, 0.04], [0, 0, -0.1]);
  addMuscle(spine, 'obliques', new THREE.CapsuleGeometry(0.036, 0.1, 6, 10), [0.145, 0.155, 0.04], [0, 0, 0.1]);

  const chest = new THREE.Group();
  chest.position.set(0, 0.25, 0);
  spine.add(chest);

  // Athletic V-taper upper torso (smooth blend over abdomen)
  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.18, 0.32, 24), skinMat);
  upperTorso.scale.set(1.12, 1, 0.74);
  upperTorso.position.y = 0.145;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  // Trapezius slope so neck flows athletically into shoulders
  const traps = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.21, 0.095, 20), skinMat);
  traps.scale.set(1.08, 1, 0.72);
  traps.position.y = 0.31;
  traps.castShadow = true;
  chest.add(traps);

  // Integrated sculpted pecs (subtle broad plates, not protruding domes)
  const pecGeo = new THREE.SphereGeometry(0.098, 16, 12);
  [-0.092, 0.092].forEach((x) => {
    const pec = new THREE.Mesh(pecGeo, skinMat);
    pec.scale.set(1.18, 0.62, 0.42);
    pec.position.set(x, 0.18, 0.118);
    chest.add(pec);
  });

  // Chest & Lats highlights (snug anatomical shells)
  const chestGlowGeoL = new THREE.SphereGeometry(0.096, 14, 10);
  const chestGlowL = new THREE.Mesh(chestGlowGeoL, makeMuscleMat());
  chestGlowL.scale.set(1.16, 0.6, 0.32);
  chestGlowL.position.set(-0.092, 0.18, 0.132);
  chest.add(chestGlowL);
  muscles.chest.push(chestGlowL);

  const chestGlowR = new THREE.Mesh(chestGlowGeoL, makeMuscleMat());
  chestGlowR.scale.set(1.16, 0.6, 0.32);
  chestGlowR.position.set(0.092, 0.18, 0.132);
  chest.add(chestGlowR);
  muscles.chest.push(chestGlowR);

  const latGeo = new THREE.SphereGeometry(0.105, 14, 10);
  const latL = new THREE.Mesh(latGeo, makeMuscleMat());
  latL.scale.set(0.95, 1.15, 0.32);
  latL.position.set(-0.135, 0.145, -0.118);
  chest.add(latL);
  muscles.lats.push(latL);

  const latR = new THREE.Mesh(latGeo, makeMuscleMat());
  latR.scale.set(0.95, 1.15, 0.32);
  latR.position.set(0.135, 0.145, -0.118);
  chest.add(latR);
  muscles.lats.push(latR);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.084, 0.12, 16), skinMat);
  neck.position.y = 0.35;
  chest.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.38, 0.02);
  chest.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.122, 20, 18), skinMat);
  skull.scale.set(0.92, 1.12, 1.0);
  skull.position.y = 0.08;
  skull.castShadow = true;
  head.add(skull);

  // Athletic jawline
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.08, 0.11), skinMat);
  jaw.position.set(0, 0.0, 0.04);
  head.add(jaw);

  // Hair / fade cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.scale.set(0.94, 1.06, 1.02);
  hair.position.set(0, 0.095, -0.008);
  head.add(hair);

  // Crimson headband
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.015, 8, 24), bandMat);
  headband.rotation.x = Math.PI / 2 + 0.06;
  headband.position.set(0, 0.125, 0.0);
  headband.scale.set(0.94, 1.05, 1);
  head.add(headband);

  // Focused athletic eyes & nose bridge
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.018, 0.022), hairMat);
  brow.position.set(0, 0.092, 0.112);
  head.add(brow);
  const eyeGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x15151a });
  [-0.036, 0.036].forEach((x) => {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(x, 0.072, 0.114);
    head.add(e);
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 6), skinMat);
  nose.rotation.x = Math.PI / 2 - 0.15;
  nose.position.set(0, 0.046, 0.124);
  head.add(nose);

  // Build arms helper
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.245, 0);
    chest.add(shoulder);

    // Deltoid sphere
    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 14), skinMat);
    delt.scale.set(1.05, 1.08, 1.02);
    delt.castShadow = true;
    shoulder.add(delt);
    addMuscle(shoulder, 'delts', new THREE.SphereGeometry(0.088, 14, 12), [side * 0.01, 0.01, 0]);

    // Upper arm
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.2, 8, 12), skinMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Bicep (front) & Tricep (back) highlights
    addMuscle(shoulder, 'biceps', new THREE.CapsuleGeometry(0.044, 0.11, 6, 10), [0, -0.145, 0.044]);
    addMuscle(shoulder, 'triceps', new THREE.CapsuleGeometry(0.044, 0.11, 6, 10), [0, -0.145, -0.044]);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.285, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 8, 12), skinMat);
    forearm.position.y = -0.11;
    forearm.castShadow = true;
    elbow.add(forearm);
    addMuscle(elbow, 'forearms', new THREE.CapsuleGeometry(0.052, 0.11, 6, 10), [0, -0.1, 0.006]);

    // Wrist wrap & gold strap cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.075, 14), wrapMat);
    cuff.position.y = -0.22;
    elbow.add(cuff);
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 14), trimGoldMat);
    strap.position.y = -0.23;
    elbow.add(strap);

    // Sculpted Crimson Boxing Glove
    const glove = new THREE.Group();
    glove.position.set(0, -0.295, 0.01);
    elbow.add(glove);

    const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.086, 18, 16), gloveMat);
    mainPad.scale.set(0.95, 1.12, 1.08);
    mainPad.castShadow = true;
    glove.add(mainPad);

    // Glove highlight stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.09, 0.022), trimGoldMat);
    stripe.position.set(0, -0.02, 0.082);
    glove.add(stripe);

    // Glove thumb
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.052, 6, 10), gloveMat);
    thumb.position.set(-side * 0.07, 0.005, 0.026);
    thumb.rotation.z = side * 0.55;
    glove.add(thumb);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Build legs helper
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.09, 0);
    hips.add(hip);

    // Shorts leg cuff
    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.098, 0.22, 14), shortsMat);
    shortLeg.position.y = -0.08;
    shortLeg.castShadow = true;
    hip.add(shortLeg);
    const shortTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.025, 14), bandMat);
    shortTrim.position.y = -0.18;
    hip.add(shortTrim);

    // Quad / thigh
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.26, 8, 14), skinMat);
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    hip.add(thigh);
    addMuscle(hip, 'quads', new THREE.CapsuleGeometry(0.064, 0.17, 6, 12), [0, -0.27, 0.044]);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    // Calf / shin
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.26, 8, 12), skinMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);
    addMuscle(knee, 'calves', new THREE.CapsuleGeometry(0.056, 0.14, 6, 10), [0, -0.16, -0.042]);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.37, 0);
    knee.add(ankle);

    // High-top boxing boot
    const bootUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.13, 12), bootMat);
    bootUpper.position.y = 0.04;
    bootUpper.castShadow = true;
    ankle.add(bootUpper);

    const bootAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.02, 12), bandMat);
    bootAccent.position.y = 0.095;
    ankle.add(bootAccent);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.055, 0.21), bootMat);
    foot.position.set(0, -0.04, 0.055);
    foot.castShadow = true;
    ankle.add(foot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.015, 0.215), trimGoldMat);
    sole.position.set(0, -0.065, 0.055);
    ankle.add(sole);

    return { hip, knee, ankle };
  };

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  return {
    root,
    hips,
    spine,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    muscles,
  };
}

function buildBoxingRing(scene: THREE.Scene): THREE.Group {
  const ring = new THREE.Group();

  // Ring mat with procedural logo
  const matTex = createRingLogoTexture();
  const matGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const mat = new THREE.Mesh(
    matGeo,
    new THREE.MeshStandardMaterial({
      map: matTex,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  mat.rotation.x = -Math.PI / 2;
  mat.receiveShadow = true;
  ring.add(mat);

  // Ring outer platform apron
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.36, 6.0),
    new THREE.MeshStandardMaterial({ color: 0x0f1016, roughness: 0.65, metalness: 0.2 })
  );
  apron.position.y = -0.185;
  ring.add(apron);

  // Subtle floor grid glow skirt
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ color: 0x08080b, roughness: 0.96 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.37;
  ring.add(floor);

  // Back two corner posts & rear ropes so front view stays unobstructed
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.35, metalness: 0.7 });
  const padMatRed = new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.38 });
  const padMatGold = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.38 });
  const ropeMatWhite = new THREE.MeshStandardMaterial({ color: 0x2f3445, roughness: 0.5 });
  const ropeMatRed = new THREE.MeshStandardMaterial({ color: 0xd9261c, roughness: 0.45 });

  const corners: Array<[number, number, THREE.Material]> = [
    [-2.75, -2.75, padMatRed],
    [2.75, -2.75, padMatGold],
    [-2.75, 2.75, padMatGold],
    [2.75, 2.75, padMatRed],
  ];

  corners.forEach(([x, z, padMat]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.55, 12), postMat);
    post.position.set(x, 0.75, z);
    ring.add(post);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.12, 12), padMat);
    pad.position.set(x, 0.86, z);
    ring.add(pad);
  });

  // Back & side ropes (avoid blocking front Z+)
  const ropeHeights = [0.46, 0.82, 1.18];
  ropeHeights.forEach((h, i) => {
    const matUsed = i === 1 ? ropeMatRed : ropeMatWhite;
    const backRope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 5.5, 8), matUsed);
    backRope.rotation.z = Math.PI / 2;
    backRope.position.set(0, h, -2.75);
    ring.add(backRope);

    [-2.75, 2.75].forEach((x) => {
      const sideRope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 5.5, 8), matUsed);
      sideRope.rotation.x = Math.PI / 2;
      sideRope.position.set(x, h, 0);
      ring.add(sideRope);
    });
  });

  // Floating subtle chalk dust particles
  const particleCount = 70;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 5.2;
    positions[i * 3 + 1] = Math.random() * 2.8 + 0.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xf5d6a0, size: 0.025, transparent: true, opacity: 0.35 })
  );
  ring.add(dust);

  scene.add(ring);
  return ring;
}

const CAMERA_PRESETS: Record<CameraPreset, { theta: number; phi: number; radius: number; targetY: number }> = {
  front: { theta: 0.24, phi: 1.42, radius: 4.15, targetY: 0.96 },
  side: { theta: 1.48, phi: 1.43, radius: 4.1, targetY: 0.96 },
  rear: { theta: Math.PI + 0.22, phi: 1.4, radius: 4.2, targetY: 0.96 },
  overhead: { theta: 0.28, phi: 0.58, radius: 4.4, targetY: 0.85 },
  dynamic: { theta: -0.36, phi: 1.38, radius: 4.2, targetY: 0.96 },
};

export function Coach3D({
  move,
  stance = 'orthodox',
  speed = 1.0,
  paused = false,
  manualProgress = null,
  cameraPreset = 'front',
  showMuscles = false,
  showRing = true,
  className = '',
  onCycleComplete,
  label,
  sublabel,
  accentColor = '#FF3B30',
}: Coach3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  // Store latest props in refs so the animation loop never re-creates the WebGL context
  const propsRef = useRef({
    move,
    stance,
    speed,
    paused,
    manualProgress,
    cameraPreset,
    showMuscles,
    onCycleComplete,
  });
  useEffect(() => {
    propsRef.current = {
      move,
      stance,
      speed,
      paused,
      manualProgress,
      cameraPreset,
      showMuscles,
      onCycleComplete,
    };
  });

  const orbitRef = useRef({
    ...CAMERA_PRESETS[cameraPreset],
    dragging: false,
    lastX: 0,
    lastY: 0,
    userOverride: false,
  });

  useEffect(() => {
    const target = CAMERA_PRESETS[cameraPreset];
    orbitRef.current.userOverride = false;
    orbitRef.current.theta = target.theta;
    orbitRef.current.phi = target.phi;
    orbitRef.current.radius = target.radius;
    orbitRef.current.targetY = target.targetY;
  }, [cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 480, container.clientHeight || 420);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c12);
    scene.fog = new THREE.FogExp2(0x0b0c12, 0.085);

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 480) / Math.max(1, container.clientHeight || 420),
      0.1,
      50
    );
    // Position camera IMMEDIATELY on mount so it never starts inside the boxer at (0,0,0)!
    const initOrb = orbitRef.current;
    camera.position.set(
      Math.sin(initOrb.theta) * Math.sin(initOrb.phi) * initOrb.radius,
      initOrb.targetY + Math.cos(initOrb.phi) * initOrb.radius,
      Math.cos(initOrb.theta) * Math.sin(initOrb.phi) * initOrb.radius
    );
    camera.lookAt(0, initOrb.targetY, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Lighting: Championship overhead ring spotlight + crimson & cyan rim lights
    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x1a151c, 0.65);
    scene.add(hemi);

    const keySpot = new THREE.SpotLight(0xfff1dc, 55, 16, Math.PI * 0.3, 0.6, 1.4);
    keySpot.position.set(1.6, 5.2, 2.8);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(1024, 1024);
    keySpot.shadow.bias = -0.0005;
    scene.add(keySpot);

    const rimCrimson = new THREE.DirectionalLight(0xff4a3d, 2.1);
    rimCrimson.position.set(-2.8, 2.6, -2.4);
    scene.add(rimCrimson);

    const rimIce = new THREE.DirectionalLight(0x38bdf8, 1.65);
    rimIce.position.set(3.1, 2.2, -1.8);
    scene.add(rimIce);

    const frontFill = new THREE.PointLight(0xffffff, 4, 8);
    frontFill.position.set(0, 1.4, 2.8);
    scene.add(frontFill);

    if (showRing) {
      buildBoxingRing(scene);
    }

    const rig = buildBoxerRig();
    scene.add(rig.root);

    // Pointer orbit interaction
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.userOverride = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.theta -= dx * 0.008;
      orbitRef.current.phi = Math.max(0.35, Math.min(1.56, orbitRef.current.phi - dy * 0.007));
    };
    const onPointerUp = () => {
      orbitRef.current.dragging = false;
    };
      const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.radius = Math.max(2.9, Math.min(5.8, orbitRef.current.radius + e.deltaY * 0.002));
    };

    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 300;
      const h = Math.max(180, container.clientHeight || 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop
    let animFrame = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let progress = 0;
    let prevMove: MoveId = propsRef.current.move;
    const camPos = new THREE.Vector3();

    const animate = (now: number) => {
      animFrame = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const cur = propsRef.current;
      if (cur.move !== prevMove) {
        prevMove = cur.move;
        progress = 0;
      }

      if (!cur.paused) {
        elapsedSec += dt;
        if (cur.manualProgress === null || cur.manualProgress === undefined) {
          const baseMs = cur.move === 'idle' ? 1600 : MOVE_MAP[cur.move]?.baseDurationMs ?? 780;
          const step = (dt * 1000 * cur.speed) / Math.max(280, baseMs);
          progress += step;
          if (progress >= 1) {
            progress = progress % 1;
            if (cur.move !== 'idle' && cur.onCycleComplete) {
              cur.onCycleComplete();
            }
          }
        }
      }

      const activeProgress =
        cur.manualProgress !== null && cur.manualProgress !== undefined
          ? Math.max(0, Math.min(1, cur.manualProgress))
          : progress;

      const pose = computePose(cur.move, activeProgress, elapsedSec);

      // Mirror cleanly across X for southpaw stance!
      const mirror = cur.stance === 'southpaw' ? -1 : 1;

      rig.root.position.set(pose.rootX * mirror, pose.rootY, pose.rootZ);
      rig.root.rotation.y = pose.rootRotY * mirror;
      rig.hips.rotation.set(pose.hipRotX, pose.hipRotY * mirror, pose.hipRotZ * mirror);
      rig.spine.rotation.set(pose.spineRotX, pose.spineRotY * mirror, pose.spineRotZ * mirror);
      rig.head.rotation.set(pose.headRotX, pose.headRotY * mirror, pose.headRotZ * mirror);

      if (mirror === 1) {
        rig.leftShoulder.rotation.set(pose.lShX, pose.lShY, pose.lShZ);
        rig.leftElbow.rotation.set(pose.lElX, pose.lElY, 0);
        rig.rightShoulder.rotation.set(pose.rShX, pose.rShY, pose.rShZ);
        rig.rightElbow.rotation.set(pose.rElX, pose.rElY, 0);
        rig.leftHip.rotation.set(pose.lHipX, 0, pose.lHipZ);
        rig.leftKnee.rotation.set(pose.lKneeX, 0, 0);
        rig.leftAnkle.rotation.set(pose.lAnkleX, 0, 0);
        rig.rightHip.rotation.set(pose.rHipX, 0, pose.rHipZ);
        rig.rightKnee.rotation.set(pose.rKneeX, 0, 0);
        rig.rightAnkle.rotation.set(pose.rAnkleX, 0, 0);
      } else {
        rig.leftShoulder.rotation.set(pose.rShX, -pose.rShY, -pose.rShZ);
        rig.leftElbow.rotation.set(pose.rElX, -pose.rElY, 0);
        rig.rightShoulder.rotation.set(pose.lShX, -pose.lShY, -pose.lShZ);
        rig.rightElbow.rotation.set(pose.lElX, -pose.lElY, 0);
        rig.leftHip.rotation.set(pose.rHipX, 0, -pose.rHipZ);
        rig.leftKnee.rotation.set(pose.rKneeX, 0, 0);
        rig.leftAnkle.rotation.set(pose.rAnkleX, 0, 0);
        rig.rightHip.rotation.set(pose.lHipX, 0, -pose.lHipZ);
        rig.rightKnee.rotation.set(pose.lKneeX, 0, 0);
        rig.rightAnkle.rotation.set(pose.lAnkleX, 0, 0);
      }

      // Dynamic muscle highlight glow
      const activeDef = cur.move === 'idle' ? null : MOVE_MAP[cur.move];
      const pulse = 0.55 + 0.45 * Math.sin(activeProgress * Math.PI);
      (Object.keys(rig.muscles) as MuscleId[]).forEach((mId) => {
        const isPrimary = cur.showMuscles && activeDef?.primaryMuscles.includes(mId);
        const isSecondary = cur.showMuscles && activeDef?.secondaryMuscles.includes(mId);
        const targetOpacity = isPrimary ? 0.58 * pulse + 0.18 : isSecondary ? 0.34 * pulse + 0.08 : 0;
        const targetColor = isPrimary ? 0xff453a : 0x38bdf8;
        const targetIntensity = isPrimary ? 1.8 : isSecondary ? 1.1 : 0;

        rig.muscles[mId].forEach((mesh) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.color.setHex(targetColor);
          mat.emissive.setHex(targetColor);
          mat.emissiveIntensity = lerp(mat.emissiveIntensity, targetIntensity, 0.2);
          mat.opacity = lerp(mat.opacity, targetOpacity, 0.2);
          mesh.visible = mat.opacity > 0.02;
        });
      });

      // Dynamic subtle camera drift
      const orb = orbitRef.current;
      let theta = orb.theta;
      if (cur.cameraPreset === 'dynamic' && !orb.userOverride) {
        theta = -0.35 + Math.sin(elapsedSec * 0.45) * 0.42;
      }

      camPos.set(
        Math.sin(theta) * Math.sin(orb.phi) * orb.radius,
        orb.targetY + Math.cos(orb.phi) * orb.radius,
        Math.cos(theta) * Math.sin(orb.phi) * orb.radius
      );
      camera.position.lerp(camPos, 0.14);
      camera.lookAt(0, orb.targetY, 0);

      renderer.render(scene, camera);
    };

    animFrame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrame);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [showRing]);

  if (webglError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0d0e14] p-6 text-center ${className}`}
      >
        <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#FF3B30]/40 bg-[#FF3B30]/15 font-display text-3xl font-extrabold text-[#FF3B30]">
          {move === 'idle' ? 'GX' : MOVE_MAP[move]?.code ?? '1'}
        </div>
        <p className="font-display text-xl font-bold uppercase tracking-wide text-white">
          {move === 'idle' ? '3D Coach Ready' : MOVE_MAP[move]?.name}
        </p>
        <p className="mt-1 max-w-xs text-xs text-zinc-400">
          WebGL hardware context is unavailable in this browser window. Enable hardware acceleration to inspect the live 3D boxer model.
        </p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c12] ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Subtle corner vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0c12]/70 via-transparent to-[#0b0c12]/25" />

      {/* Optional HUD overlay */}
      {(label || sublabel) && (
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          {label && (
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3 py-1 backdrop-blur-md">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: accentColor, boxShadow: `0 0 8px ${accentColor}` }}
              />
              <span className="font-display text-sm font-bold uppercase tracking-wider text-white">
                {label}
              </span>
            </div>
          )}
          {sublabel && (
            <span className="ml-1 text-[11px] font-medium text-zinc-300/90 drop-shadow">
              {sublabel}
            </span>
          )}
        </div>
      )}

      {/* Drag hint pill */}
      <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-full border border-white/10 bg-black/45 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400 backdrop-blur-sm">
        {stance} · Drag to orbit
      </div>
    </div>
  );
}
