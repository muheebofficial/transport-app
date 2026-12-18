import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import { STORY_MEDIA } from '../data/editorialContent';

type CameraPreset = 'convoy' | 'escort' | 'luxury' | 'bus';

interface WheelSet {
  wheelMeshes: THREE.Object3D[];
}

interface SecurityBeaconPair {
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.35, -3.2);

function createNigerianSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich golden-hour West-African sunrise gradient with harmattan atmospheric glow
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#07111f');
    grad.addColorStop(0.32, '#132840');
    grad.addColorStop(0.62, '#354259');
    grad.addColorStop(0.8, '#8a523e');
    grad.addColorStop(0.92, '#d48759');
    grad.addColorStop(1.0, '#eab381');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Warm diffused sunrise solar glow on the eastern horizon
    const sun = ctx.createRadialGradient(375, 420, 8, 375, 420, 210);
    sun.addColorStop(0, 'rgba(255, 248, 224, 0.94)');
    sun.addColorStop(0.24, 'rgba(253, 196, 128, 0.55)');
    sun.addColorStop(0.65, 'rgba(217, 119, 6, 0.16)');
    sun.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 512, 512);

    // Soft layered sunrise cloud streaks
    ctx.fillStyle = 'rgba(255, 232, 196, 0.14)';
    [
      [110, 325, 130, 14],
      [290, 300, 160, 16],
      [210, 355, 180, 12],
      [410, 340, 110, 12],
    ].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Weathered Nigerian expressway asphalt with rich micro-aggregate
    ctx.fillStyle = '#1d2229';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 18000; i++) {
      const x = (i * 137) % 1024;
      const y = (i * 313) % 1024;
      const shade = 24 + (i % 22);
      ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Polished tire wear bands across all 3 northbound lanes
    [130, 238, 460, 568, 790, 898].forEach((x) => {
      const grad = ctx.createLinearGradient(x - 24, 0, x + 24, 0);
      grad.addColorStop(0, 'rgba(10, 14, 19, 0)');
      grad.addColorStop(0.5, 'rgba(10, 14, 19, 0.42)');
      grad.addColorStop(1, 'rgba(10, 14, 19, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 24, 0, 48, 1024);
    });

    // Highway shoulder amber-yellow lines + crisp white outer edge lines
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(16, 0, 14, 1024);
    ctx.fillRect(994, 0, 14, 1024);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(40, 0, 8, 1024);
    ctx.fillRect(976, 0, 8, 1024);

    // Reflective dashed lane dividers + cat's-eye studs
    for (let y = 24; y < 1024; y += 128) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(344, y, 10, 68);
      ctx.fillRect(670, y, 10, 68);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(345, y + 96, 8, 8);
      ctx.fillRect(671, y + 96, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLateriteShoulderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich warm Nigerian red-ochre laterite earth + tropical verge tufts
    ctx.fillStyle = '#6c3823';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      const x = (i * 89) % 512;
      const y = (i * 223) % 512;
      const v = i % 4;
      ctx.fillStyle =
        v === 0
          ? '#82462d'
          : v === 1
            ? '#572b19'
            : v === 2
              ? '#2e4a24'
              : '#753f29';
      ctx.fillRect(x, y, v === 2 ? 3 : 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 256, 20, 128, 256, 225);
    grad.addColorStop(0, 'rgba(3, 6, 15, 0.92)');
    grad.addColorStop(0.55, 'rgba(3, 6, 15, 0.56)');
    grad.addColorStop(1, 'rgba(3, 6, 15, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
  }
  return new THREE.CanvasTexture(canvas);
}

function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 232, 8, 128, 108, 150);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
    grad.addColorStop(0.45, 'rgba(254, 240, 138, 0.14)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHighwaySignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 228);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Plus Jakarta Sans, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAGOS  ·  IBADAN  ·  ILE-IFE', 512, 104);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 32px DM Sans, Arial, sans-serif';
    ctx.fillText('CAMPUSRIDE SECURITY ESCORT CORRIDOR  |  A1 EXPRESS', 512, 174);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlateTexture(
  plateText: string,
  headerText = 'NIGERIA',
  headerHex = '#047857'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = headerHex;
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(headerText, 128, 13);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 34px JetBrains Mono, monospace';
    ctx.fillText(plateText, 128, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBusWindowStripTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#1e3a5f');
    g.addColorStop(0.55, '#0b1e30');
    g.addColorStop(1, '#06101b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);

    // Subtle passenger headrest silhouettes inside the 5 coach bays
    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    [85, 290, 490, 690, 890].forEach((x) => {
      ctx.fillRect(x, 128, 42, 72);
      ctx.fillRect(x + 8, 98, 26, 26);
    });

    // Dark rubber window seals and structural mullions
    ctx.fillStyle = '#111827';
    [0, 195, 395, 595, 795, 995].forEach((x) => {
      ctx.fillRect(x, 0, 26, 256);
    });
    ctx.fillRect(0, 0, 1024, 18);
    ctx.fillRect(0, 238, 1024, 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSecurityLiveryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);

    // Reflective gold & emerald tactical security stripe
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 20, 512, 16);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 40, 512, 10);

    // Chevron hazard tail hash
    ctx.fillStyle = '#facc15';
    for (let x = 390; x < 512; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x + 14, 60);
      ctx.lineTo(x + 2, 114);
      ctx.lineTo(x - 12, 114);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px Plus Jakarta Sans, Arial, sans-serif';
    ctx.fillText('SECURITY ESCORT', 24, 92);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 14px DM Sans, Arial, sans-serif';
    ctx.fillText('HIGHWAY PATROL  ·  ARMED RESPONSE UNIT', 24, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWheel(
  radius: number,
  width: number,
  caliperHex = 0x059669
): THREE.Group {
  const wheel = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0f141c,
    roughness: 0.9,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.85,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.32,
    metalness: 0.85,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: caliperHex,
    roughness: 0.3,
    metalness: 0.55,
  });

  // Main tire carcass + rounded shoulder ring
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheel.add(tire);

  // Outer machined alloy barrel lip
  const lipGeo = new THREE.CylinderGeometry(
    radius * 0.67,
    radius * 0.67,
    width + 0.018,
    22
  );
  lipGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(lipGeo, rimMat));

  // Dark brake recess & metallic disc rotor
  const innerDrumGeo = new THREE.CylinderGeometry(
    radius * 0.59,
    radius * 0.59,
    width + 0.02,
    20
  );
  innerDrumGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(innerDrumGeo, tireMat));

  const rotorGeo = new THREE.CylinderGeometry(
    radius * 0.45,
    radius * 0.45,
    width * 0.55,
    18
  );
  rotorGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(rotorGeo, rotorMat));

  // Painted brake caliper peeking through spokes
  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.48, radius * 0.24, radius * 0.16),
    caliperMat
  );
  caliper.position.set(0, radius * 0.24, -radius * 0.26);
  wheel.add(caliper);

  // Center emblem cap
  const hubGeo = new THREE.CylinderGeometry(
    radius * 0.16,
    radius * 0.16,
    width + 0.04,
    14
  );
  hubGeo.rotateZ(Math.PI / 2);
  wheel.add(new THREE.Mesh(hubGeo, caliperMat));

  // Twin-5-spoke luxury/performance alloy wheel pattern
  const spokeGeo = new THREE.BoxGeometry(width + 0.028, radius * 0.62, 0.036);
  for (let i = 0; i < 5; i++) {
    const baseAngle = (i * Math.PI * 2) / 5;
    [-0.14, 0.14].forEach((offset) => {
      const a = baseAngle + offset;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.rotation.x = a;
      spoke.position.set(
        0,
        Math.cos(a) * radius * 0.31,
        Math.sin(a) * radius * 0.31
      );
      wheel.add(spoke);
    });
  }

  return wheel;
}

function addWheelArches(
  group: THREE.Group,
  positions: [number, number, number][],
  archRadius: number,
  archMat: THREE.Material
) {
  const archGeo = new THREE.TorusGeometry(archRadius, 0.075, 8, 18, Math.PI);
  archGeo.rotateY(Math.PI / 2);
  positions.forEach(([wx, wy, wz]) => {
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(wx > 0 ? wx + 0.06 : wx - 0.06, wy + 0.02, wz);
    group.add(arch);
  });
}

function buildLuxurySuv(
  isSoftwareGl: boolean,
  shadowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture
): { group: THREE.Group; wheels: WheelSet; disposableTex: THREE.Texture[] } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const plateTex = createPlateTexture('EKY-105CR');

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.9,
    roughness: 0.13,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x081726,
    metalness: 0.18,
    roughness: 0.03,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.44,
    transparent: true,
    opacity: isSoftwareGl ? 0.86 : 0.94,
    ior: 1.52,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.97,
    roughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.58,
    metalness: 0.25,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 3.0,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.4,
  });

  // Ground contact shadow & additive headlight beam
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 6.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  const headBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.9, 9.2),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headBeam.rotation.x = -Math.PI / 2;
  headBeam.position.set(0, 0.022, -6.5);
  group.add(headBeam);

  // 1. Sculpted Executive Flagship SUV Lower Body with Hood Sculpt
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-2.45, 0.34);
  lowerShape.lineTo(2.38, 0.34);
  lowerShape.lineTo(2.5, 0.72);
  lowerShape.lineTo(2.42, 1.12);
  lowerShape.lineTo(1.14, 1.2);
  lowerShape.lineTo(-2.12, 1.22);
  lowerShape.lineTo(-2.42, 1.12);
  lowerShape.lineTo(-2.48, 0.7);
  lowerShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 1.92,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 4,
  });
  bodyGeo.translate(0, 0, -0.96);
  bodyGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(bodyGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // 2. Tapered Aerodynamic Greenhouse Cabin (sloped windshield + angled D-pillar)
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.32, 1.18);
  cabinShape.lineTo(1.62, 1.18);
  cabinShape.lineTo(0.84, 1.82);
  cabinShape.lineTo(-1.82, 1.82);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.64,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  cabinGeo.translate(0, 0, -0.82);
  cabinGeo.rotateY(Math.PI / 2);
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.castShadow = true;
  group.add(cabin);

  // Gloss roof cap, panoramic sunroof, shark-fin antenna, chrome rails & beltline
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 2.38), bodyMat);
  roofCap.position.set(0, 1.84, 0.42);
  const sunroof = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.02, 1.2),
    glassMat
  );
  sunroof.position.set(0, 1.87, 0.3);
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.24), bodyMat);
  sharkFin.position.set(0, 1.92, 1.38);

  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.1), chromeMat);
  leftRail.position.set(-0.75, 1.89, 0.44);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.1), chromeMat);
  rightRail.position.set(0.75, 1.89, 0.44);

  const chromeBelt = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.045, 2.95),
    chromeMat
  );
  chromeBelt.position.set(0, 1.22, 0.26);

  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.18), bodyMat);
  mirrorL.position.set(-1.12, 1.29, -0.85);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.18), bodyMat);
  mirrorR.position.set(1.12, 1.29, -0.85);

  group.add(
    roofCap,
    sunroof,
    sharkFin,
    leftRail,
    rightRail,
    chromeBelt,
    mirrorL,
    mirrorR
  );

  // Interior headrest silhouettes visible behind glass
  [
    [-0.42, 1.48, -0.15],
    [0.42, 1.48, -0.15],
    [-0.42, 1.48, 0.85],
    [0.42, 1.48, 0.85],
  ].forEach(([hx, hy, hz]) => {
    const headrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.12),
      trimMat
    );
    headrest.position.set(hx, hy, hz);
    group.add(headrest);
  });

  // 3. Executive Chrome Vertical-Slat Grille, Splitter, Plates & LED Signatures
  const grilleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.38, 0.08),
    chromeMat
  );
  grilleFrame.position.set(0, 0.84, -2.51);
  const grilleCore = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.3, 0.09),
    trimMat
  );
  grilleCore.position.set(0, 0.84, -2.52);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.1), chromeMat);
    slat.position.set(i * 0.16, 0.84, -2.53);
    group.add(slat);
  }

  const lowerValance = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.16, 0.18),
    trimMat
  );
  lowerValance.position.set(0, 0.43, -2.44);

  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.35,
  });
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.15, 0.03),
    plateMat
  );
  frontPlate.position.set(0, 0.56, -2.55);
  const rearPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.15, 0.03),
    plateMat
  );
  rearPlate.position.set(0, 0.72, 2.54);

  const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.1), drlMat);
  hlLeft.position.set(-0.78, 0.96, -2.5);
  const hlRight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.1), drlMat);
  hlRight.position.set(0.78, 0.96, -2.5);

  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.1, 0.09),
    tailLightMat
  );
  tailBar.position.set(0, 1.07, 2.51);

  const exhaustGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  [-0.72, -0.54, 0.54, 0.72].forEach((ex) => {
    const tip = new THREE.Mesh(exhaustGeo, chromeMat);
    tip.position.set(ex, 0.39, 2.49);
    group.add(tip);
  });

  group.add(
    grilleFrame,
    grilleCore,
    lowerValance,
    frontPlate,
    rearPlate,
    hlLeft,
    hlRight,
    tailBar
  );

  // 4. Multi-Spoke Wheels + Flared Fender Arches
  const wheelPositions: [number, number, number][] = [
    [-1.02, 0.44, -1.52],
    [1.02, 0.44, -1.52],
    [-1.02, 0.44, 1.54],
    [1.02, 0.44, 1.54],
  ];
  addWheelArches(group, wheelPositions, 0.5, trimMat);
  wheelPositions.forEach(([wx, wy, wz]) => {
    const w = createWheel(0.44, 0.28, 0x059669);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels: { wheelMeshes: wheels }, disposableTex: [plateTex] };
}

function buildSecurityEscortVehicle(
  isSoftwareGl: boolean,
  variant: 'pickup_lead' | 'suv_tail',
  plateCode: string,
  shadowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture,
  liveryTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  wheels: WheelSet;
  beacon: SecurityBeaconPair;
  disposableTex: THREE.Texture[];
} {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const plateTex = createPlateTexture(plateCode, 'ESCORT UNIT', '#1e3a8a');

  // Matte tactical charcoal-navy armored body
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x162032,
    metalness: 0.72,
    roughness: 0.34,
    clearcoat: 0.55,
    clearcoatRoughness: 0.24,
  });
  const bullbarMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.82,
    roughness: 0.42,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x07131e,
    metalness: 0.2,
    roughness: 0.05,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.25,
    transparent: true,
    opacity: 0.92,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    map: liveryTex,
    roughness: 0.35,
    metalness: 0.25,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 3.0,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.3,
  });
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff1e1e,
    emissiveIntensity: 3.5,
    roughness: 0.12,
  });
  const beaconBlueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 1.2,
    roughness: 0.12,
  });
  const amberFlashMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });

  // Contact shadow & bright xenon patrol headlight glow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.3, 6.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  const headBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 9.8),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headBeam.rotation.x = -Math.PI / 2;
  headBeam.position.set(0, 0.022, -6.7);
  group.add(headBeam);

  if (variant === 'pickup_lead') {
    // Tactical Double-Cab Hilux Patrol Escort Truck
    const truckShape = new THREE.Shape();
    truckShape.moveTo(-2.55, 0.42);
    truckShape.lineTo(2.45, 0.42);
    truckShape.lineTo(2.54, 0.78);
    truckShape.lineTo(2.48, 1.24);
    truckShape.lineTo(1.06, 1.28);
    truckShape.lineTo(-0.56, 1.28);
    truckShape.lineTo(-0.72, 1.26);
    truckShape.lineTo(-2.5, 1.22);
    truckShape.closePath();

    const truckGeo = new THREE.ExtrudeGeometry(truckShape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    truckGeo.translate(0, 0, -0.95);
    truckGeo.rotateY(Math.PI / 2);
    const hull = new THREE.Mesh(truckGeo, armorMat);
    hull.castShadow = true;
    group.add(hull);

    // Double-cab tapered greenhouse
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-1.3, 1.24);
    cabShape.lineTo(0.45, 1.24);
    cabShape.lineTo(0.32, 1.88);
    cabShape.lineTo(-0.7, 1.88);
    cabShape.closePath();
    const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cabGeo.translate(0, 0, -0.83);
    cabGeo.rotateY(Math.PI / 2);
    group.add(new THREE.Mesh(cabGeo, glassMat));

    const cabRoof = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.07, 1.15),
      armorMat
    );
    cabRoof.position.set(0, 1.9, 0.15);
    group.add(cabRoof);

    // Steel patrol roll-bar & comms whip antennas in truck bed
    const rollBarL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10),
      bullbarMat
    );
    rollBarL.position.set(-0.78, 1.62, 0.85);
    const rollBarR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.72, 10),
      bullbarMat
    );
    rollBarR.position.set(0.78, 1.62, 0.85);
    const rollTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.6, 10),
      bullbarMat
    );
    rollTop.rotation.z = Math.PI / 2;
    rollTop.position.set(0, 1.96, 0.85);
    group.add(rollBarL, rollBarR, rollTop);

    // Whip radio communications antennas
    const antGeo = new THREE.CylinderGeometry(0.012, 0.02, 1.35, 6);
    const antL = new THREE.Mesh(antGeo, bullbarMat);
    antL.position.set(-0.82, 2.35, 2.25);
    antL.rotation.x = -0.14;
    const antR = new THREE.Mesh(antGeo, bullbarMat);
    antR.position.set(0.82, 2.35, 2.25);
    antR.rotation.x = -0.14;
    group.add(antL, antR);
  } else {
    // Tactical Armored Patrol SUV Escort
    const suvShape = new THREE.Shape();
    suvShape.moveTo(-2.42, 0.42);
    suvShape.lineTo(2.38, 0.42);
    suvShape.lineTo(2.48, 0.78);
    suvShape.lineTo(2.4, 1.24);
    suvShape.lineTo(-2.1, 1.24);
    suvShape.lineTo(-2.44, 1.12);
    suvShape.closePath();

    const suvGeo = new THREE.ExtrudeGeometry(suvShape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    suvGeo.translate(0, 0, -0.95);
    suvGeo.rotateY(Math.PI / 2);
    const hull = new THREE.Mesh(suvGeo, armorMat);
    hull.castShadow = true;
    group.add(hull);

    const cabShape = new THREE.Shape();
    cabShape.moveTo(-1.32, 1.22);
    cabShape.lineTo(1.75, 1.22);
    cabShape.lineTo(1.25, 1.88);
    cabShape.lineTo(-1.72, 1.88);
    cabShape.closePath();
    const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cabGeo.translate(0, 0, -0.83);
    cabGeo.rotateY(Math.PI / 2);
    group.add(new THREE.Mesh(cabGeo, glassMat));

    const cabRoof = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.07, 2.3),
      armorMat
    );
    cabRoof.position.set(0, 1.9, 0.45);
    group.add(cabRoof);

    // Rear spare wheel carrier + tactical whip antenna
    const spareTire = createWheel(0.42, 0.24, 0xdc2626);
    spareTire.rotation.y = Math.PI / 2;
    spareTire.position.set(0, 1.05, 2.58);
    group.add(spareTire);

    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 1.25, 6),
      bullbarMat
    );
    ant.position.set(-0.78, 2.28, 2.1);
    ant.rotation.x = -0.12;
    group.add(ant);
  }

  // Side Security Escort Livery Panels
  const sideLivery = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.44, 2.65),
    liveryMat
  );
  sideLivery.position.set(0, 0.94, 0.2);
  group.add(sideLivery);

  // Heavy-duty Steel Bull Bar & Auxiliary Spotlights
  const bullBarBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.42, 0.16),
    bullbarMat
  );
  bullBarBase.position.set(0, 0.78, -2.6);
  const auxSpotL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
    headLightMat
  );
  auxSpotL.rotation.x = Math.PI / 2;
  auxSpotL.position.set(-0.34, 0.94, -2.67);
  const auxSpotR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12),
    headLightMat
  );
  auxSpotR.rotation.x = Math.PI / 2;
  auxSpotR.position.set(0.34, 0.94, -2.67);

  // Rooftop Tactical Red/Blue Police/Escort Lightbar
  const lightbarHousing = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.09, 0.28),
    bullbarMat
  );
  lightbarHousing.position.set(0, 1.98, 0.05);
  const podRed = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.13, 0.24),
    beaconRedMat
  );
  podRed.position.set(-0.44, 2.02, 0.05);
  const podCenter = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.12, 0.24),
    amberFlashMat
  );
  podCenter.position.set(0, 2.02, 0.05);
  const podBlue = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.13, 0.24),
    beaconBlueMat
  );
  podBlue.position.set(0.44, 2.02, 0.05);
  group.add(lightbarHousing, podRed, podCenter, podBlue);

  // Nigerian Escort Plates & Lights
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.35,
  });
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.15, 0.03),
    plateMat
  );
  frontPlate.position.set(0, 0.56, -2.62);
  const rearPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.15, 0.03),
    plateMat
  );
  rearPlate.position.set(0, 0.72, 2.55);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), headLightMat);
  hlL.position.set(-0.76, 1.0, -2.52);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.1), headLightMat);
  hlR.position.set(0.76, 1.0, -2.52);
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.09), tailLightMat);
  tlL.position.set(-0.88, 0.96, 2.51);
  const tlR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.09), tailLightMat);
  tlR.position.set(0.88, 0.96, 2.51);

  group.add(bullBarBase, auxSpotL, auxSpotR, frontPlate, rearPlate, hlL, hlR, tlL, tlR);

  // Raised off-road patrol wheels & arches
  const wheelPositions: [number, number, number][] = [
    [-1.02, 0.46, -1.55],
    [1.02, 0.46, -1.55],
    [-1.02, 0.46, 1.56],
    [1.02, 0.46, 1.56],
  ];
  addWheelArches(group, wheelPositions, 0.53, bullbarMat);
  wheelPositions.forEach(([wx, wy, wz]) => {
    const w = createWheel(0.46, 0.3, 0xdc2626);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  });

  return {
    group,
    wheels: { wheelMeshes: wheels },
    beacon: {
      redMat: beaconRedMat,
      blueMat: beaconBlueMat,
      phaseOffset: variant === 'pickup_lead' ? 0 : Math.PI * 0.65,
    },
    disposableTex: [plateTex],
  };
}

function buildShuttleBus18(
  isSoftwareGl: boolean,
  liveryHex: number,
  plateCode: string,
  shadowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture,
  windowStripTex: THREE.CanvasTexture
): { group: THREE.Group; wheels: WheelSet; disposableTex: THREE.Texture[] } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const plateTex = createPlateTexture(plateCode);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.24,
    roughness: 0.24,
    clearcoat: 0.94,
    clearcoatRoughness: 0.1,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: liveryHex,
    metalness: 0.32,
    roughness: 0.28,
  });
  const sideGlassMat = new THREE.MeshPhysicalMaterial({
    map: windowStripTex,
    metalness: 0.22,
    roughness: 0.05,
    clearcoat: 1.0,
  });
  const frontGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f2c,
    metalness: 0.15,
    roughness: 0.04,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.32,
    transparent: true,
    opacity: isSoftwareGl ? 0.86 : 0.95,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.62,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.12,
  });
  const acMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.4,
    metalness: 0.24,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 2.5,
  });
  const amberMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.1,
  });

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 8.8),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  const headBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.9, 9.2),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headBeam.rotation.x = -Math.PI / 2;
  headBeam.position.set(0, 0.022, -7.2);
  group.add(headBeam);

  // High-roof 18-seater coach profile
  const busProfile = new THREE.Shape();
  busProfile.moveTo(-3.55, 0.44);
  busProfile.lineTo(3.38, 0.44);
  busProfile.lineTo(3.58, 0.82);
  busProfile.lineTo(3.48, 1.38);
  busProfile.lineTo(2.96, 2.66);
  busProfile.lineTo(-3.36, 2.66);
  busProfile.lineTo(-3.64, 2.42);
  busProfile.lineTo(-3.64, 0.72);
  busProfile.closePath();

  const busGeo = new THREE.ExtrudeGeometry(busProfile, {
    depth: 2.14,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  busGeo.translate(0, 0, -1.07);
  busGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(busGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // CampusRide Emerald Livery Belt
  const liveryBelt = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.28, 6.88),
    stripeMat
  );
  liveryBelt.position.set(0, 1.18, 0.02);
  group.add(liveryBelt);

  const sideGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.92, 5.74),
    sideGlassMat
  );
  sideGlass.position.set(0, 1.98, 0.36);
  group.add(sideGlass);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.04, 0.98, 0.16),
    frontGlassMat
  );
  windshield.position.set(0, 2.0, -3.23);
  windshield.rotation.x = 0.24;
  group.add(windshield);

  // Twin Roof HVAC + Amber Clearance Marker Lights + Destination Matrix
  const hvacA = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.62), acMat);
  hvacA.position.set(0, 2.82, -0.75);
  const hvacB = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.62), acMat);
  hvacB.position.set(0, 2.82, 1.52);
  const destHeader = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.16, 0.12),
    stripeMat
  );
  destHeader.position.set(0, 2.54, -2.99);
  [-0.86, 0, 0.86].forEach((mx) => {
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.07, 0.08),
      amberMarkerMat
    );
    marker.position.set(mx, 2.71, -2.98);
    group.add(marker);
  });
  group.add(hvacA, hvacB, destHeader);

  // Grille, Bumpers, Mirrors, Plates & Lights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 0.1), chromeMat);
  grille.position.set(0, 1.0, -3.55);
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.32, 0.24),
    bumperMat
  );
  frontBumper.position.set(0, 0.58, -3.55);
  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.32, 0.2),
    bumperMat
  );
  rearBumper.position.set(0, 0.58, 3.61);

  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.35,
  });
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.16, 0.03),
    plateMat
  );
  frontPlate.position.set(0, 0.62, -3.68);
  const rearPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.16, 0.03),
    plateMat
  );
  rearPlate.position.set(0, 0.85, 3.71);

  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.14), bumperMat);
  mirrorL.position.set(-1.28, 1.85, -3.05);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.14), bumperMat);
  mirrorR.position.set(1.28, 1.85, -3.05);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.1), headLightMat);
  hlL.position.set(-0.84, 0.96, -3.57);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.1), headLightMat);
  hlR.position.set(0.84, 0.96, -3.57);
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.09), tailLightMat);
  tlL.position.set(-0.96, 1.15, 3.64);
  const tlR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.09), tailLightMat);
  tlR.position.set(0.96, 1.15, 3.64);

  group.add(
    grille,
    frontBumper,
    rearBumper,
    frontPlate,
    rearPlate,
    mirrorL,
    mirrorR,
    hlL,
    hlR,
    tlL,
    tlR
  );

  const wheelPositions: [number, number, number][] = [
    [-1.15, 0.46, -2.1],
    [1.15, 0.46, -2.1],
    [-1.15, 0.46, 2.1],
    [1.15, 0.46, 2.1],
  ];
  addWheelArches(group, wheelPositions, 0.52, bumperMat);
  wheelPositions.forEach(([wx, wy, wz]) => {
    const w = createWheel(0.46, 0.3, 0x059669);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels: { wheelMeshes: wheels }, disposableTex: [plateTex] };
}

function buildExecutiveSedan(
  isSoftwareGl: boolean,
  shadowTex: THREE.CanvasTexture,
  beamTex: THREE.CanvasTexture
): { group: THREE.Group; wheels: WheelSet; disposableTex: THREE.Texture[] } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const plateTex = createPlateTexture('ABJ-719KQ');

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f30,
    metalness: 0.15,
    roughness: 0.04,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.35,
    transparent: true,
    opacity: isSoftwareGl ? 0.84 : 0.94,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.6,
  });
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.96,
    roughness: 0.1,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 2.4,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 2.0,
  });

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 5.7),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  const headBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 7.8),
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  headBeam.rotation.x = -Math.PI / 2;
  headBeam.position.set(0, 0.022, -5.8);
  group.add(headBeam);

  // Fastback Sedan Lower Body
  const sedanShape = new THREE.Shape();
  sedanShape.moveTo(-2.26, 0.32);
  sedanShape.lineTo(2.18, 0.32);
  sedanShape.lineTo(2.28, 0.65);
  sedanShape.lineTo(2.16, 0.96);
  sedanShape.lineTo(-2.0, 1.04);
  sedanShape.lineTo(-2.26, 0.95);
  sedanShape.lineTo(-2.3, 0.62);
  sedanShape.closePath();

  const sedanGeo = new THREE.ExtrudeGeometry(sedanShape, {
    depth: 1.74,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  sedanGeo.translate(0, 0, -0.87);
  sedanGeo.rotateY(Math.PI / 2);
  const hull = new THREE.Mesh(sedanGeo, bodyMat);
  hull.castShadow = true;
  group.add(hull);

  // Tapered Fastback Cabin Greenhouse
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.08, 0.98);
  cabShape.lineTo(1.52, 0.98);
  cabShape.lineTo(0.84, 1.46);
  cabShape.lineTo(-0.34, 1.46);
  cabShape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  cabGeo.translate(0, 0, -0.76);
  cabGeo.rotateY(Math.PI / 2);
  group.add(new THREE.Mesh(cabGeo, glassMat));

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.2), bodyMat);
  roof.position.set(0, 1.47, 0.22);

  const mirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.14), bodyMat);
  mirrorL.position.set(-0.98, 1.05, -0.78);
  const mirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.14), bodyMat);
  mirrorR.position.set(0.98, 1.05, -0.78);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.08), chromeMat);
  grille.position.set(0, 0.72, -2.32);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 });
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.14, 0.03),
    plateMat
  );
  frontPlate.position.set(0, 0.48, -2.35);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.08), headLightMat);
  hlL.position.set(-0.62, 0.8, -2.32);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.08), headLightMat);
  hlR.position.set(0.62, 0.8, -2.32);
  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.08), tailLightMat);
  tlBar.position.set(0, 0.86, 2.32);
  group.add(roof, mirrorL, mirrorR, grille, frontPlate, hlL, hlR, tlBar);

  const wheelPositions: [number, number, number][] = [
    [-0.91, 0.36, -1.38],
    [0.91, 0.36, -1.38],
    [-0.91, 0.36, 1.4],
    [0.91, 0.36, 1.4],
  ];
  addWheelArches(group, wheelPositions, 0.41, trimMat);
  wheelPositions.forEach(([wx, wy, wz]) => {
    const w = createWheel(0.36, 0.24, 0x334155);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels: { wheelMeshes: wheels }, disposableTex: [plateTex] };
}

function buildPalmTreeMesh(
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  scaleFactor: number
): THREE.Group {
  const palm = new THREE.Group();

  const lowerTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.25, 3.2, 7),
    trunkMat
  );
  lowerTrunk.position.y = 1.6;
  lowerTrunk.rotation.z = 0.04;
  lowerTrunk.castShadow = true;

  const upperTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 2.9, 7),
    trunkMat
  );
  upperTrunk.position.set(-0.1, 4.45, 0);
  upperTrunk.rotation.z = 0.08;
  upperTrunk.castShadow = true;
  palm.add(lowerTrunk, upperTrunk);

  const frondGeo = new THREE.ConeGeometry(0.42, 2.9, 5);
  frondGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const frond = new THREE.Mesh(frondGeo, frondMat);
    const angle = (i * Math.PI * 2) / 8;
    frond.position.set(-0.18, 5.85, 0);
    frond.rotation.y = angle;
    frond.rotation.x = 0.34 + (i % 2) * 0.14;
    frond.translateZ(1.15);
    palm.add(frond);
  }

  palm.scale.setScalar(scaleFactor);
  return palm;
}

function buildSavannahCanopyTree(
  trunkMat: THREE.Material,
  foliageMat: THREE.Material,
  scaleFactor: number
): THREE.Group {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, 3.1, 8),
    trunkMat
  );
  trunk.position.y = 1.55;
  trunk.castShadow = true;
  tree.add(trunk);

  // Broad umbrella savannah / rainforest crown clusters
  [
    [0, 3.6, 0, 2.1, 0.9],
    [-0.95, 3.25, 0.55, 1.45, 0.72],
    [0.95, 3.3, -0.5, 1.5, 0.75],
  ].forEach(([cx, cy, cz, cr, sy]) => {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), foliageMat);
    puff.scale.set(1.15, sy, 1.05);
    puff.position.set(cx, cy, cz);
    puff.castShadow = true;
    tree.add(puff);
  });

  tree.scale.setScalar(scaleFactor);
  return tree;
}

export const Hero3DFleetScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const presetRef = useRef<CameraPreset>('convoy');
  const pausedRef = useRef(false);

  const [preset, setPreset] = useState<CameraPreset>('convoy');
  const [isPaused, setIsPaused] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) {
      pausedRef.current = true;
      setIsPaused(true);
    }

    let hasWebgl = false;
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (gl) {
        hasWebgl = true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
          gpu
        );
      }
    } catch {
      hasWebgl = false;
    }

    if (!hasWebgl) {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 1200, mount.clientHeight || 660);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => setWebglUnavailable(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyTex = createNigerianSkyTexture();
    scene.background = skyTex;
    scene.fog = new THREE.FogExp2(0x2a2736, 0.0082);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    const width = mount.clientWidth || 1200;
    const height = mount.clientHeight || 660;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 280);
    camera.position.set(11.6, 4.6, 13.8);
    camera.lookAt(_currentLook);

    // Warm golden Nigerian sunrise key + tropical hemisphere + cool fill + overhead softbox
    const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x1e3a23, 0.92);
    scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight(0xffedd5, 2.65);
    sunKey.position.set(24, 18, -32);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.width = 1024;
    sunKey.shadow.mapSize.height = 1024;
    sunKey.shadow.camera.near = 2;
    sunKey.shadow.camera.far = 100;
    sunKey.shadow.camera.left = -26;
    sunKey.shadow.camera.right = 26;
    sunKey.shadow.camera.top = 26;
    sunKey.shadow.camera.bottom = -26;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    scene.add(sunKey);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.78);
    fillLight.position.set(-18, 14, 20);
    scene.add(fillLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const skySoftbox = new THREE.RectAreaLight(0xfde68a, 1.35, 16, 28);
      skySoftbox.position.set(2, 11, -2);
      skySoftbox.lookAt(0, 0, -2);
      scene.add(skySoftbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const asphaltTex = createAsphaltTexture(maxAniso);
    const lateriteTex = createLateriteShoulderTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    const beamTex = createHeadlightBeamTexture();
    const signTex = createHighwaySignTexture();
    const busWindowTex = createBusWindowStripTexture();
    const securityLiveryTex = createSecurityLiveryTexture();

    // Lush Nigerian Rainforest/Savannah Terrain & Red Laterite Embankment
    const terrainGeo = new THREE.PlaneGeometry(320, 280);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x15311e,
      roughness: 0.94,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.position.y = -0.06;
    terrain.receiveShadow = true;
    scene.add(terrain);

    const shoulderGeo = new THREE.PlaneGeometry(46, 240);
    shoulderGeo.rotateX(-Math.PI / 2);
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: lateriteTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    shoulder.position.set(-6, -0.025, 0);
    shoulder.receiveShadow = true;
    scene.add(shoulder);

    // Main 3-Lane Northbound Nigerian Expressway Asphalt
    const roadGeo = new THREE.PlaneGeometry(16.2, 240);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.68,
      metalness: 0.1,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.0;
    road.receiveShadow = true;
    scene.add(road);

    // Opposite Southbound Divided Expressway Carriageway across the concrete median
    const oppRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 240).rotateX(-Math.PI / 2),
      roadMat
    );
    oppRoad.position.set(-16.2, -0.005, 0);
    oppRoad.receiveShadow = true;
    scene.add(oppRoad);

    // Concrete New-Jersey Expressway Center Median Barrier (Extruded tapered profile)
    const jerseyShape = new THREE.Shape();
    jerseyShape.moveTo(-0.34, 0);
    jerseyShape.lineTo(0.34, 0);
    jerseyShape.lineTo(0.24, 0.24);
    jerseyShape.lineTo(0.11, 0.84);
    jerseyShape.lineTo(-0.11, 0.84);
    jerseyShape.lineTo(-0.24, 0.24);
    jerseyShape.closePath();

    const jerseyGeo = new THREE.ExtrudeGeometry(jerseyShape, {
      depth: 240,
      bevelEnabled: false,
    });
    jerseyGeo.translate(0, 0, -120);
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.84,
      metalness: 0.05,
    });
    const centerMedian = new THREE.Mesh(jerseyGeo, concreteMat);
    centerMedian.position.set(-9.4, 0, 0);
    centerMedian.receiveShadow = true;
    scene.add(centerMedian);

    // Outer Steel Crash Barrier Guardrail (Right shoulder)
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.78,
      roughness: 0.3,
    });
    const rightBarrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.48, 240),
      railMat
    );
    rightBarrier.position.set(8.6, 0.24, 0);
    scene.add(rightBarrier);

    // Distant sculpted Nigerian inselberg granite hills along horizon
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x1e302a,
      roughness: 0.92,
    });
    [
      [-58, -102, 24, 12],
      [46, -116, 30, 15],
      [-16, -132, 38, 11],
    ].forEach(([hx, hz, hr, hh]) => {
      const hillGeo = new THREE.SphereGeometry(
        hr,
        18,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.5
      );
      hillGeo.scale(1.4, hh / hr, 1.0);
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.position.set(hx, -0.5, hz);
      scene.add(hill);
    });

    // Roadside Scrolling Nigerian Highway Spans (Solar Streetlights, Palms, Acacia Trees & Overhead Gantry)
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.26,
    });
    const solarPanelMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e3a8a,
      metalness: 0.5,
      roughness: 0.16,
      clearcoat: 0.9,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde68a,
      emissiveIntensity: 2.2,
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.9,
    });
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.72,
      metalness: 0.04,
    });
    const acaciaMat = new THREE.MeshStandardMaterial({
      color: 0x1f5f2f,
      roughness: 0.82,
    });
    const gantryFrameMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.7,
      roughness: 0.32,
    });
    const signBoardMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.4,
      metalness: 0.12,
    });
    const kmMarkerMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.5,
    });

    const scrollingSpans: THREE.Group[] = [];
    const spanSpacing = 26;
    const spanCount = 8;
    for (let i = 0; i < spanCount; i++) {
      const span = new THREE.Group();

      // Center median double-arm Nigerian solar highway streetlight mast
      const pMedian = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.13, 6.2, 8),
        poleMat
      );
      pMedian.position.set(-9.4, 3.1, 0);
      const crossArm = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.09, 0.09),
        poleMat
      );
      crossArm.position.set(-9.4, 5.9, 0);
      const solarTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.05, 0.55),
        solarPanelMat
      );
      solarTop.position.set(-9.4, 6.32, 0);
      solarTop.rotation.x = 0.25;
      const bulbEast = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.08, 0.22),
        lampMat
      );
      bulbEast.position.set(-7.9, 5.84, 0);
      const bulbWest = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.08, 0.22),
        lampMat
      );
      bulbWest.position.set(-10.9, 5.84, 0);
      span.add(pMedian, crossArm, solarTop, bulbEast, bulbWest);

      // Right-shoulder solar streetlight mast + kilometer post
      const pRight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 5.5, 8),
        poleMat
      );
      pRight.position.set(9.1, 2.75, 0);
      const armR = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.08), poleMat);
      armR.position.set(8.25, 5.45, 0);
      const bulbR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.22), lampMat);
      bulbR.position.set(7.55, 5.38, 0);
      const kmPost = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.9, 0.14),
        kmMarkerMat
      );
      kmPost.position.set(9.5, 0.45, 8);
      span.add(pRight, armR, bulbR, kmPost);

      // Alternating Tropical Palm Trees & Broad West-African Savannah Canopy Trees
      const rightPalm = buildPalmTreeMesh(
        trunkMat,
        frondMat,
        0.95 + ((i + 1) % 3) * 0.12
      );
      rightPalm.position.set(12.2 + (i % 2) * 1.6, 0, -4);
      rightPalm.rotation.y = i * 1.8;

      const rightAcacia = buildSavannahCanopyTree(
        trunkMat,
        acaciaMat,
        0.9 + (i % 2) * 0.22
      );
      rightAcacia.position.set(14.5 + ((i + 1) % 3) * 1.8, 0, 8);
      rightAcacia.rotation.y = i * 2.4;

      const farLeftPalm = buildPalmTreeMesh(trunkMat, frondMat, 1.02);
      farLeftPalm.position.set(-24.2 - (i % 2) * 1.4, 0, 3);
      farLeftPalm.rotation.y = i * 1.3;
      span.add(rightPalm, rightAcacia, farLeftPalm);

      // Authentic Green Nigerian Expressway Directional Overhead Gantry every 4 spans
      if (i % 4 === 0) {
        const legL = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 6.4, 8),
          gantryFrameMat
        );
        legL.position.set(-9.1, 3.2, 0);
        const legR = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 6.4, 8),
          gantryFrameMat
        );
        legR.position.set(9.1, 3.2, 0);
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(18.6, 0.36, 0.4),
          gantryFrameMat
        );
        beam.position.set(0, 6.0, 0);
        const signBoard = new THREE.Mesh(
          new THREE.BoxGeometry(12.0, 2.4, 0.18),
          signBoardMat
        );
        signBoard.position.set(0, 6.3, 0.26);
        span.add(legL, legR, beam, signBoard);
      }

      span.position.z = -104 + i * spanSpacing;
      scene.add(span);
      scrollingSpans.push(span);
    }

    // Distant oncoming headlights gliding along opposite carriageway for highway realism
    const oncomingStreakMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 3.2,
    });
    const oncomingCars: THREE.Group[] = [];
    [-38, -110].forEach((oz, idx) => {
      const ghostCar = new THREE.Group();
      const l1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.12),
        oncomingStreakMat
      );
      l1.position.set(-0.68, 0.7, 0);
      const l2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.12),
        oncomingStreakMat
      );
      l2.position.set(0.68, 0.7, 0);
      const hullSilhouette = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.9, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      hullSilhouette.position.set(0, 0.65, -2.1);
      ghostCar.add(l1, l2, hullSilhouette);
      ghostCar.position.set(-14.6 - idx * 3.0, 0, oz);
      scene.add(ghostCar);
      oncomingCars.push(ghostCar);
    });

    // Main CampusRide Convoy Formation + Security Escort Vehicles
    const luxurySuv = buildLuxurySuv(isSoftwareGl, shadowTex, beamTex);
    luxurySuv.group.position.set(0.1, 0, -2.0);
    scene.add(luxurySuv.group);

    const leadBus = buildShuttleBus18(
      isSoftwareGl,
      0x059669,
      'LND-482XA',
      shadowTex,
      beamTex,
      busWindowTex
    );
    leadBus.group.position.set(-4.9, 0, -5.8);
    scene.add(leadBus.group);

    const rearBus = buildShuttleBus18(
      isSoftwareGl,
      0x047857,
      'PHC-331BN',
      shadowTex,
      beamTex,
      busWindowTex
    );
    rearBus.group.position.set(-4.9, 0, 12.2);
    scene.add(rearBus.group);

    const shareSedan = buildExecutiveSedan(isSoftwareGl, shadowTex, beamTex);
    shareSedan.group.position.set(4.85, 0, 3.2);
    scene.add(shareSedan.group);

    // Lead Armed Security Escort Pickup (Vanguard ahead of convoy)
    const leadEscort = buildSecurityEscortVehicle(
      isSoftwareGl,
      'pickup_lead',
      'NPF-904CR',
      shadowTex,
      beamTex,
      securityLiveryTex
    );
    leadEscort.group.position.set(0.2, 0, -10.4);
    scene.add(leadEscort.group);

    // Tail Armed Security Escort SUV (Rear flank guard)
    const tailEscort = buildSecurityEscortVehicle(
      isSoftwareGl,
      'suv_tail',
      'ESC-218NG',
      shadowTex,
      beamTex,
      securityLiveryTex
    );
    tailEscort.group.position.set(4.85, 0, 11.4);
    scene.add(tailEscort.group);

    const allWheels = [
      ...luxurySuv.wheels.wheelMeshes,
      ...leadBus.wheels.wheelMeshes,
      ...rearBus.wheels.wheelMeshes,
      ...shareSedan.wheels.wheelMeshes,
      ...leadEscort.wheels.wheelMeshes,
      ...tailEscort.wheels.wheelMeshes,
    ];
    const securityBeacons: SecurityBeaconPair[] = [
      leadEscort.beacon,
      tailEscort.beacon,
    ];

    const extraTextures: THREE.Texture[] = [
      skyTex,
      asphaltTex,
      lateriteTex,
      shadowTex,
      beamTex,
      signTex,
      busWindowTex,
      securityLiveryTex,
      ...luxurySuv.disposableTex,
      ...leadBus.disposableTex,
      ...rearBus.disposableTex,
      ...shareSedan.disposableTex,
      ...leadEscort.disposableTex,
      ...tailEscort.disposableTex,
    ];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let elapsedSim = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const handleResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 1200;
      const h = mount.clientHeight || 660;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const tick = () => {
      if (disposed) return;
      const rawDelta = Math.min(clock.getDelta(), 0.05);
      const activeDelta = pausedRef.current ? 0 : rawDelta;
      elapsedSim += activeDelta;

      const speed = 17.5;
      if (!pausedRef.current) {
        asphaltTex.offset.y = (asphaltTex.offset.y + activeDelta * 1.02) % 1;
        lateriteTex.offset.y = (lateriteTex.offset.y + activeDelta * 1.54) % 1;

        for (let i = 0; i < scrollingSpans.length; i++) {
          scrollingSpans[i].position.z += activeDelta * speed;
          if (scrollingSpans[i].position.z > 74) {
            scrollingSpans[i].position.z -= spanSpacing * spanCount;
          }
        }

        // Opposite-carriageway traffic flowing south
        for (let i = 0; i < oncomingCars.length; i++) {
          oncomingCars[i].position.z += activeDelta * 36;
          if (oncomingCars[i].position.z > 48) {
            oncomingCars[i].position.z = -125 - i * 35;
          }
        }

        const wheelSpin = activeDelta * 15.5;
        for (let i = 0; i < allWheels.length; i++) {
          allWheels[i].rotation.x -= wheelSpin;
        }
      }

      // Alternating emergency strobe beacons on tactical security escort vehicles
      for (let i = 0; i < securityBeacons.length; i++) {
        const b = securityBeacons[i];
        const strobe = Math.sin(elapsedSim * 13.5 + b.phaseOffset);
        b.redMat.emissiveIntensity = strobe > 0 ? 4.4 : 0.45;
        b.blueMat.emissiveIntensity = strobe <= 0 ? 4.4 : 0.45;
      }

      // Coordinated highway convoy cruising & subtle suspension response
      luxurySuv.group.position.x = 0.12 + Math.sin(elapsedSim * 0.5) * 0.32;
      luxurySuv.group.position.z = -2.0 + Math.cos(elapsedSim * 0.42) * 1.1;
      luxurySuv.group.position.y = Math.sin(elapsedSim * 5.2) * 0.013;
      luxurySuv.group.rotation.z = Math.cos(elapsedSim * 0.5) * 0.01;

      leadEscort.group.position.x = 0.18 + Math.sin(elapsedSim * 0.48 + 0.4) * 0.25;
      leadEscort.group.position.z = -10.2 + Math.cos(elapsedSim * 0.4) * 0.9;
      leadEscort.group.position.y = Math.sin(elapsedSim * 5.5 + 0.7) * 0.014;

      leadBus.group.position.x = -4.9 + Math.sin(elapsedSim * 0.34 + 1.0) * 0.15;
      leadBus.group.position.z = -5.8 + Math.sin(elapsedSim * 0.36) * 1.45;
      leadBus.group.position.y = Math.sin(elapsedSim * 4.1 + 0.5) * 0.013;

      rearBus.group.position.x = -4.85 + Math.cos(elapsedSim * 0.32) * 0.14;
      rearBus.group.position.z = 12.2 + Math.sin(elapsedSim * 0.36 + 1.2) * 1.3;
      rearBus.group.position.y = Math.sin(elapsedSim * 4.0 + 1.1) * 0.013;

      shareSedan.group.position.x = 4.85 + Math.sin(elapsedSim * 0.58 + 2.0) * 0.22;
      shareSedan.group.position.z = 3.0 + Math.sin(elapsedSim * 0.46 + 0.8) * 1.6;
      shareSedan.group.position.y = Math.sin(elapsedSim * 5.8 + 0.3) * 0.011;

      tailEscort.group.position.x = 4.85 + Math.sin(elapsedSim * 0.42 + 1.2) * 0.18;
      tailEscort.group.position.z = 11.4 + Math.cos(elapsedSim * 0.38 + 0.5) * 1.1;
      tailEscort.group.position.y = Math.sin(elapsedSim * 5.0 + 1.4) * 0.013;

      const mode = presetRef.current;
      if (mode === 'escort') {
        _camTargetPos.set(
          leadEscort.group.position.x + 5.8,
          2.65,
          leadEscort.group.position.z + 6.4
        );
        _camTargetLook.set(
          leadEscort.group.position.x - 0.3,
          1.15,
          leadEscort.group.position.z - 0.5
        );
      } else if (mode === 'luxury') {
        _camTargetPos.set(
          luxurySuv.group.position.x + 5.2,
          2.45,
          luxurySuv.group.position.z + 5.6
        );
        _camTargetLook.set(
          luxurySuv.group.position.x,
          1.0,
          luxurySuv.group.position.z - 0.8
        );
      } else if (mode === 'bus') {
        _camTargetPos.set(
          leadBus.group.position.x + 7.6,
          3.4,
          leadBus.group.position.z + 8.6
        );
        _camTargetLook.set(
          leadBus.group.position.x + 0.6,
          1.4,
          leadBus.group.position.z - 0.4
        );
      } else {
        _camTargetPos.set(
          10.8 + Math.sin(elapsedSim * 0.22) * 1.3,
          4.6 + Math.cos(elapsedSim * 0.18) * 0.25,
          13.2
        );
        _camTargetLook.set(-0.6, 1.3, -3.4);
      }

      const dampDelta = Math.max(rawDelta, 0.016);
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        _camTargetPos.x,
        3.2,
        dampDelta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        _camTargetPos.y,
        3.2,
        dampDelta
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        _camTargetPos.z,
        3.2,
        dampDelta
      );

      _currentLook.x = THREE.MathUtils.damp(
        _currentLook.x,
        _camTargetLook.x,
        3.5,
        dampDelta
      );
      _currentLook.y = THREE.MathUtils.damp(
        _currentLook.y,
        _camTargetLook.y,
        3.5,
        dampDelta
      );
      _currentLook.z = THREE.MathUtils.damp(
        _currentLook.z,
        _camTargetLook.z,
        3.5,
        dampDelta
      );
      camera.lookAt(_currentLook);

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored
      );
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      extraTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-900">
        <img
          src={STORY_MEDIA.safetyHighway}
          alt="CampusRide executive SUV and 18-seater coach cruising on a Nigerian expressway with security escort"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/15" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={containerRef} className="h-full w-full" aria-hidden="true" />

      {/* Subtle directional scrim ensuring crisp headline readability on left */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/38 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/80 to-transparent" />

      {/* Collapsible Bottom Control Dock (solid dark backing, never backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-slate-700 bg-slate-900/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              3D Camera Controls
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              Hide 3D Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/95 p-1.5 shadow-xl">
            {(
              [
                { id: 'convoy', label: 'Highway Convoy' },
                { id: 'escort', label: 'Security Escort' },
                { id: 'luxury', label: 'Luxury SUV' },
                { id: 'bus', label: '18-Seater Coach' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPreset(btn.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === btn.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-slate-700" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={isPaused ? 'Resume 3D convoy animation' : 'Pause 3D convoy animation'}
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-emerald-400" />
                  Cruise
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
