import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import type { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { attachVirtualBeaconLight } from './heritageLanternCraft';
import {
  addGroundedLeafyShrub,
  getBotanicalMaterialBundle,
} from './botanicalCraft';

export interface CertPlaqueEntry {
  id: string;
  title: string;
  issuer: string;
  date: string;
  accent: string;
}

export interface CredentialsOrreryConfig {
  triadLabel: string;
  triadSubtitle: string;
  primaryAccentHex: string;
  secondaryAccentHex: string;
  certs: [CertPlaqueEntry, CertPlaqueEntry, CertPlaqueEntry];
  seed: number;
}

function addStrutBetween(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  radialSegments = 8,
  castShadow = true,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegments);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function createOrreryMaterials(
  textures: ProceduralTextureSet,
  wingKey: string,
  primaryAccentHex: string,
  triadLabel: string,
  triadSubtitle: string,
) {
  const basaltTex = getCachedTexture('nova-orrery-basalt-tex-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9101);
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6400; i++) {
      const v = rand() > 0.45 ? Math.floor(42 + rand() * 24) : Math.floor(14 + rand() * 14);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.34)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.8, 1.8);
    }
    ctx.strokeStyle = 'rgba(8, 10, 16, 0.55)';
    ctx.lineWidth = 2;
    for (let g = 64; g < 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const travertineTex = getCachedTexture('nova-orrery-travertine-tex-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9102);
    ctx.fillStyle = '#d4cab8';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = `rgba(182, 168, 145, ${0.14 + rand() * 0.14})`;
      ctx.fillRect(0, y, 512, 62);
      ctx.fillStyle = 'rgba(118, 106, 88, 0.38)';
      ctx.fillRect(0, y + 62, 512, 2);
    }
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(160 + rand() * 64);
      ctx.fillStyle = `rgba(${v}, ${v - 8}, ${v - 18}, 0.22)`;
      ctx.fillRect(rand() * 512, rand() * 512, 4 + rand() * 10, 1.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkBasaltMat = getCachedMaterial(textures, 'nova-orrery-basalt-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: basaltTex,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );

  const travertineMat = getCachedMaterial(textures, 'nova-orrery-travertine-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: travertineTex,
      roughness: 0.68,
      metalness: 0.06,
    }),
  );

  const obsidianSteelMat = getCachedMaterial(textures, 'nova-orrery-obsidian-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1b222e,
      roughness: 0.34,
      metalness: 0.84,
    }),
  );

  const brushedTitaniumMat = getCachedMaterial(textures, 'nova-orrery-titanium-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xbac4d1,
      roughness: 0.24,
      metalness: 0.90,
    }),
  );

  const clockworkBrassMat = getCachedMaterial(textures, 'nova-orrery-brass-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd4a44a,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const antiqueBronzeMat = getCachedMaterial(textures, 'nova-orrery-bronze-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x8b6236,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const copperConduitMat = getCachedMaterial(textures, 'nova-orrery-copper-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb96d3b,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const museumGlassMat = getCachedMaterial(textures, 'nova-orrery-glass-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );

  const fountainWaterMat = getCachedMaterial(textures, 'nova-orrery-water-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0e4f6e,
      roughness: 0.06,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
  );

  const waterJetMat = getCachedMaterial(textures, 'nova-orrery-waterjet-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      emissive: new THREE.Color(0x0891b2),
      emissiveIntensity: 0.24,
    }),
  );

  const warmSpotMat = getCachedMaterial(textures, 'nova-orrery-warm-spot-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xfff3d4,
      roughness: 0.2,
      metalness: 0.05,
      emissive: new THREE.Color(0xffd28a),
      emissiveIntensity: 0.95,
    }),
  );

  const walnutBenchMat = getCachedMaterial(textures, 'nova-orrery-walnut-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x6f4528,
      roughness: 0.52,
      metalness: 0.05,
    }),
  );

  const lotusPetalMat = getCachedMaterial(textures, 'nova-orrery-lotus-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.42,
      metalness: 0.04,
      emissive: new THREE.Color(0xbe185d),
      emissiveIntensity: 0.18,
    }),
  );

  const lilyPadMat = getCachedMaterial(textures, 'nova-orrery-lily-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );

  const crestPlaqueMat = getCachedMaterial(textures, `nova-orrery-crest-${wingKey}-v1`, () => {
    const tex = getCachedTexture(`nova-orrery-crest-tex-${wingKey}-v1`, () => {
      const [c, ctx] = makeCanvas(512, 192);
      ctx.fillStyle = '#0c1421';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#d4a44a';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, 496, 176);
      ctx.strokeStyle = primaryAccentHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, 476, 156);
      ctx.textAlign = 'center';
      ctx.fillStyle = primaryAccentHex;
      ctx.font = 'bold 20px monospace';
      ctx.fillText(triadSubtitle.toUpperCase(), 256, 66);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText(triadLabel.toUpperCase(), 256, 126, 440);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.30,
      metalness: 0.22,
      emissive: new THREE.Color(primaryAccentHex),
      emissiveIntensity: 0.22,
    });
  });

  const wingAccentMat = getCachedMaterial(textures, `nova-orrery-accent-${wingKey}-v1`, () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(primaryAccentHex),
      roughness: 0.22,
      metalness: 0.45,
      emissive: new THREE.Color(primaryAccentHex),
      emissiveIntensity: 0.72,
    }),
  );

  return {
    darkBasaltMat,
    travertineMat,
    obsidianSteelMat,
    brushedTitaniumMat,
    clockworkBrassMat,
    antiqueBronzeMat,
    copperConduitMat,
    museumGlassMat,
    fountainWaterMat,
    waterJetMat,
    warmSpotMat,
    walnutBenchMat,
    lotusPetalMat,
    lilyPadMat,
    crestPlaqueMat,
    wingAccentMat,
  };
}

/**
 * Builds a precision machined spoked clockwork gear wheel lying in the X-Y plane (axle along Z).
 */
function buildMachinedGear(
  radius: number,
  teeth: number,
  thickness: number,
  gearMat: THREE.Material,
  hubMat: THREE.Material,
): THREE.Group {
  const gear = new THREE.Group();

  // Outer toothed rim ring
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, radius * 0.08, 8, Math.max(18, teeth * 2)),
    gearMat,
  );
  gear.add(rim);

  // Inner chamfered rim plate for visual solidity
  const innerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, thickness * 0.65, 24, 1, true),
    gearMat,
  );
  innerRing.rotation.x = Math.PI / 2;
  gear.add(innerRing);

  // Machined involute-style gear teeth around perimeter
  const toothW = (Math.PI * 2 * radius) / (teeth * 2.2);
  const toothH = radius * 0.16;
  const toothGeo = new THREE.BoxGeometry(toothW, toothH, thickness);
  for (let ti = 0; ti < teeth; ti++) {
    const ta = (ti / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(toothGeo, gearMat);
    tooth.position.set(Math.cos(ta) * (radius * 0.96), Math.sin(ta) * (radius * 0.96), 0);
    tooth.rotation.z = ta - Math.PI / 2;
    gear.add(tooth);
  }

  // 6 Radial Tapered Spokes + Riveted Center Hub & Axle Pin
  for (let si = 0; si < 6; si++) {
    const sa = (si / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.08, radius * 0.84, thickness * 0.68),
      gearMat,
    );
    spoke.position.set(Math.cos(sa) * radius * 0.44, Math.sin(sa) * radius * 0.44, 0);
    spoke.rotation.z = sa - Math.PI / 2;
    gear.add(spoke);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.24, thickness * 1.35, 14),
    hubMat,
  );
  hub.rotation.x = Math.PI / 2;
  const axleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.10, radius * 0.10, thickness * 1.85, 10),
    gearMat,
  );
  axleCap.rotation.x = Math.PI / 2;
  gear.add(hub, axleCap);

  return gear;
}

/**
 * Builds one museum-grade, double-sided illuminated certificate vitrine mounted on a hydraulic
 * bronze & titanium pedestal with shock dampers, copper conduits, gooseneck gallery lamps,
 * and a crystalline holographic accent finial.
 */
function buildCertificateVitrineEasel(
  cert: CertPlaqueEntry,
  certMat: THREE.MeshStandardMaterial,
  oMats: ReturnType<typeof createOrreryMaterials>,
  textures: ProceduralTextureSet,
  animatedNodes: THREE.Object3D[],
  phaseSeed: number,
): THREE.Group {
  const easel = new THREE.Group();

  const accentGlowMat = getCachedMaterial(textures, `nova-vitrine-accent-${cert.id}-v1`, () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cert.accent),
      roughness: 0.20,
      metalness: 0.40,
      emissive: new THREE.Color(cert.accent),
      emissiveIntensity: 0.85,
    }),
  );

  // 1. Stone Island Pier submerged cleanly into the reflecting basin (y = 0.34 .. 0.90)
  const islandPier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.50, 0.56, 14),
    oMats.darkBasaltMat,
  );
  islandPier.position.y = 0.62;
  islandPier.castShadow = true;
  islandPier.receiveShadow = true;

  const pierCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.44, 0.08, 14),
    oMats.travertineMat,
  );
  pierCap.position.y = 0.92;

  const rotaryTurntable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.08, 16),
    oMats.clockworkBrassMat,
  );
  rotaryTurntable.position.y = 1.00;
  easel.add(islandPier, pierCap, rotaryTurntable);

  // 2. Twin Articulated Hydraulic Damper Struts + Copper Power Conduits (y = 1.02 .. 1.72)
  const mainMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.11, 0.68, 12),
    oMats.obsidianSteelMat,
  );
  mainMast.position.y = 1.36;
  const mastCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.018, 8, 16),
    oMats.clockworkBrassMat,
  );
  mastCollar.rotation.x = Math.PI / 2;
  mastCollar.position.y = 1.62;
  easel.add(mainMast, mastCollar);

  for (const sx of [-0.26, 0.26]) {
    // Lower hydraulic cylinder + upper chrome piston rod bolted cleanly into yokeBeam (y = 1.65)
    addStrutBetween(
      easel,
      new THREE.Vector3(sx * 0.92, 1.03, 0.12),
      new THREE.Vector3(sx * 2.05, 1.65, 0.0),
      0.024,
      0.034,
      oMats.antiqueBronzeMat,
      8,
      true,
    );
    addStrutBetween(
      easel,
      new THREE.Vector3(sx * 0.92, 1.03, -0.12),
      new THREE.Vector3(sx * 2.05, 1.65, 0.0),
      0.024,
      0.034,
      oMats.brushedTitaniumMat,
      8,
      false,
    );
    // Braided copper conduit tube routing into yoke underside
    const conduitPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.55, 1.04, 0.04),
      new THREE.Vector3(sx * 0.95, 1.28, 0.14),
      new THREE.Vector3(sx * 1.45, 1.63, 0.04),
    ]);
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(conduitPath, 12, 0.014, 6, false),
      oMats.copperConduitMat,
    );
    easel.add(conduit);
  }

  // Machined Cross-Yoke Cradle Bar supporting the Glass Vitrine cleanly from underneath
  const yokeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.08, 0.18),
    oMats.obsidianSteelMat,
  );
  yokeBeam.position.y = 1.66;
  easel.add(yokeBeam);

  // 3. Double-Sided Museum Glass Vitrine Frame (centered at y = 2.48, front faces -Z locally)
  const frameCenterY = 2.48;
  const plaqueW = 2.02;
  const plaqueH = 1.26;
  const chassisW = 2.18;
  const chassisH = 1.42;

  const vitrineGroup = new THREE.Group();
  vitrineGroup.position.set(0, frameCenterY, 0);

  // Inner dark obsidian core backing (z in [-0.055 .. +0.055])
  const coreChassis = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW, chassisH, 0.11),
    oMats.obsidianSteelMat,
  );
  coreChassis.castShadow = true;
  coreChassis.receiveShadow = true;
  vitrineGroup.add(coreChassis);

  // Stepped Brushed-Brass Perimeter Frame Bars (strictly deeper z in [-0.092 .. +0.092] outside plaque)
  const frameDepth = 0.184;
  const frameBarT = 0.075;
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW + frameBarT * 2, frameBarT, frameDepth),
    oMats.clockworkBrassMat,
  );
  topBar.position.y = (chassisH + frameBarT) * 0.5;
  const botBar = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW + frameBarT * 2, frameBarT, frameDepth),
    oMats.clockworkBrassMat,
  );
  botBar.position.y = -(chassisH + frameBarT) * 0.5;
  const leftBar = new THREE.Mesh(
    new THREE.BoxGeometry(frameBarT, chassisH, frameDepth),
    oMats.clockworkBrassMat,
  );
  leftBar.position.x = -(chassisW + frameBarT) * 0.5;
  const rightBar = new THREE.Mesh(
    new THREE.BoxGeometry(frameBarT, chassisH, frameDepth),
    oMats.clockworkBrassMat,
  );
  rightBar.position.x = (chassisW + frameBarT) * 0.5;
  vitrineGroup.add(topBar, botBar, leftBar, rightBar);

  // Ornate Brushed-Titanium Corner Clasp Brackets + Accent Jewel Pins
  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      const cornerClasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, frameDepth + 0.016),
        oMats.brushedTitaniumMat,
      );
      cornerClasp.position.set(cx * (chassisW * 0.5 + 0.04), cy * (chassisH * 0.5 + 0.04), 0);
      vitrineGroup.add(cornerClasp);
      for (const fz of [-1, 1]) {
        const rivet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.020, 0.020, 0.018, 8),
          accentGlowMat,
        );
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(
          cx * (chassisW * 0.5 + 0.04),
          cy * (chassisH * 0.5 + 0.04),
          fz * (frameDepth * 0.5 + 0.012),
        );
        vitrineGroup.add(rivet);
      }
    }
  }

  // Front (-Z) and Back (+Z) High-Res Illuminated Diploma Plaques + Recessed Museum Glass Panes
  for (const dirZ of [-1, 1]) {
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      certMat,
    );
    plaque.position.z = dirZ * 0.060;
    if (dirZ < 0) plaque.rotation.y = Math.PI;
    vitrineGroup.add(plaque);

    // Museum glass pane offset strictly 2.8cm proud of plaque (0.088) — zero Z-fighting
    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW + 0.06, plaqueH + 0.06),
      oMats.museumGlassMat,
    );
    glassPane.position.z = dirZ * 0.088;
    if (dirZ < 0) glassPane.rotation.y = Math.PI;
    vitrineGroup.add(glassPane);

    // Sculpted Lower Center Brass Seal Medallion on Bezel Bottom Bar
    const sealMedallion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.022, 14),
      oMats.antiqueBronzeMat,
    );
    sealMedallion.rotation.x = Math.PI / 2;
    sealMedallion.position.set(0, -(chassisH + frameBarT) * 0.5, dirZ * (frameDepth * 0.5 + 0.010));
    const sealGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      accentGlowMat,
    );
    sealGem.position.set(0, -(chassisH + frameBarT) * 0.5, dirZ * (frameDepth * 0.5 + 0.024));
    vitrineGroup.add(sealMedallion, sealGem);

    // Twin Gooseneck Brass Museum Gallery Picture Lamps curving over Top Bezel
    for (const lx of [-0.52, 0.52]) {
      const lampNeck = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, (chassisH + frameBarT) * 0.5 + 0.03, dirZ * 0.04),
        new THREE.Vector3(lx, (chassisH + frameBarT) * 0.5 + 0.14, dirZ * 0.16),
        new THREE.Vector3(lx, (chassisH + frameBarT) * 0.5 + 0.08, dirZ * 0.28),
      ]);
      const neckMesh = new THREE.Mesh(
        new THREE.TubeGeometry(lampNeck, 10, 0.012, 6, false),
        oMats.clockworkBrassMat,
      );
      const hood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.030, 0.048, 0.09, 10),
        oMats.obsidianSteelMat,
      );
      hood.position.set(lx, (chassisH + frameBarT) * 0.5 + 0.075, dirZ * 0.28);
      hood.rotation.x = dirZ * -0.45;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        oMats.warmSpotMat,
      );
      bulb.position.set(lx, (chassisH + frameBarT) * 0.5 + 0.048, dirZ * 0.265);
      vitrineGroup.add(neckMesh, hood, bulb);
    }
  }

  // 4. Floating Accent Crystal & Brass Finial Crown above each Vitrine
  const crownPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.075, 0.12, 10),
    oMats.clockworkBrassMat,
  );
  crownPedestal.position.y = (chassisH + frameBarT) * 0.5 + 0.09;
  vitrineGroup.add(crownPedestal);

  const kineticFinial = new THREE.Group();
  kineticFinial.position.y = (chassisH + frameBarT) * 0.5 + 0.34;
  kineticFinial.userData.noMerge = true;

  const finialRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.014, 8, 24),
    oMats.clockworkBrassMat,
  );
  const finialGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    accentGlowMat,
  );
  kineticFinial.add(finialRing, finialGem);
  kineticFinial.userData.onFlickerUpdate = (elapsed: number) => {
    kineticFinial.rotation.y = elapsed * 0.85 + phaseSeed;
    finialGem.rotation.x = Math.sin(elapsed * 1.4 + phaseSeed) * 0.35;
  };
  vitrineGroup.add(kineticFinial);
  animatedNodes.push(kineticFinial);

  easel.add(vitrineGroup);
  return easel;
}

/**
 * Builds an extraordinary, non-building 3D Kinetic Horological Certificate Orrery & Illuminated
 * Museum Glass-Vitrine Crescent Monument replacing boxy certificate pavilions.
 */
export function buildCredentialsOrreryMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  lx: number,
  lz: number,
  yaw: number,
  config: CredentialsOrreryConfig,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const oMats = createOrreryMaterials(
    textures,
    config.certs[0].id,
    config.primaryAccentHex,
    config.triadLabel,
    config.triadSubtitle,
  );
  const botMats = getBotanicalMaterialBundle(textures);
  const root = new THREE.Group();
  root.position.set(lx, 0.1, lz);
  root.rotation.y = yaw;
  const animatedNodes: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. STEPPED BASALT & TRAVERTINE REFLECTING WATER BASIN (radius <= 4.74m)
  // ---------------------------------------------------------------------------
  const outerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.66, 4.74, 0.14, 24),
    oMats.darkBasaltMat,
  );
  outerPlinth.position.y = 0.07;
  outerPlinth.castShadow = true;
  outerPlinth.receiveShadow = true;

  const promenadeDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.42, 4.50, 0.18, 24),
    oMats.travertineMat,
  );
  promenadeDeck.position.y = 0.23;
  promenadeDeck.castShadow = true;
  promenadeDeck.receiveShadow = true;
  root.add(outerPlinth, promenadeDeck);

  // Front & Side 2-Step Access Risers along Cardinal Approaches
  for (const [sx, sz, sYaw] of [
    [0, -4.56, 0],
    [-4.56, 0, Math.PI / 2],
    [4.56, 0, -Math.PI / 2],
  ]) {
    const stepG = new THREE.Group();
    stepG.position.set(sx, 0, sz);
    stepG.rotation.y = sYaw;
    const step1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.11, 0.30),
      oMats.darkBasaltMat,
    );
    step1.position.set(0, 0.055, -0.06);
    const step2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.72, 0.11, 0.24),
      oMats.travertineMat,
    );
    step2.position.set(0, 0.165, 0.08);
    const brassStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.016, 0.025),
      oMats.clockworkBrassMat,
    );
    brassStrip.position.set(0, 0.222, -0.03);
    stepG.add(step1, step2, brassStrip);
    root.add(stepG);
  }

  // Hollow Lathe Fountain Curb Wall + Overhanging Bullnose Coping Lip (r = 3.16 .. 3.64)
  const curbProfile = [
    new THREE.Vector2(3.20, 0.32),
    new THREE.Vector2(3.56, 0.32),
    new THREE.Vector2(3.56, 0.56),
    new THREE.Vector2(3.64, 0.58),
    new THREE.Vector2(3.64, 0.65),
    new THREE.Vector2(3.16, 0.65),
    new THREE.Vector2(3.16, 0.58),
    new THREE.Vector2(3.20, 0.56),
    new THREE.Vector2(3.20, 0.32),
  ];
  const curbMesh = new THREE.Mesh(
    new THREE.LatheGeometry(curbProfile, 32),
    oMats.travertineMat,
  );
  curbMesh.castShadow = true;
  curbMesh.receiveShadow = true;

  // Recessed Dark Basalt Basin Bed (y = 0.325) + Shimmering Mirrored Water Surface (y = 0.50)
  const basinFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(3.19, 3.19, 0.04, 32),
    oMats.darkBasaltMat,
  );
  basinFloor.position.y = 0.325;
  basinFloor.receiveShadow = true;

  const waterSurface = new THREE.Mesh(
    new THREE.CircleGeometry(3.18, 32),
    oMats.fountainWaterMat,
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.y = 0.50;
  root.add(curbMesh, basinFloor, waterSurface);

  // 4 Bronze Fountain Spouts with Arcing Translucent Water Streams & Concentric Ripple Rings
  for (let fi = 0; fi < 4; fi++) {
    const fa = Math.PI * 0.25 + (fi / 4) * Math.PI * 2;
    const spX = Math.sin(fa) * 3.18;
    const spZ = Math.cos(fa) * 3.18;

    const spoutHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.085, 0.16, 10),
      oMats.antiqueBronzeMat,
    );
    spoutHead.position.set(spX, 0.60, spZ);
    spoutHead.rotation.x = Math.PI / 2;
    spoutHead.rotation.z = -fa;
    root.add(spoutHead);

    const streamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(fa) * 3.12, 0.60, Math.cos(fa) * 3.12),
      new THREE.Vector3(Math.sin(fa) * 2.74, 0.72, Math.cos(fa) * 2.74),
      new THREE.Vector3(Math.sin(fa) * 2.32, 0.50, Math.cos(fa) * 2.32),
    ]);
    const streamMesh = new THREE.Mesh(
      new THREE.TubeGeometry(streamCurve, 14, 0.022, 8, false),
      oMats.waterJetMat,
    );
    root.add(streamMesh);

    for (const rr of [0.14, 0.25]) {
      const ripple = new THREE.Mesh(
        new THREE.TorusGeometry(rr, 0.008, 6, 18),
        oMats.waterJetMat,
      );
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(Math.sin(fa) * 2.32, 0.504, Math.cos(fa) * 2.32);
      root.add(ripple);
    }
  }

  // Floating Carved Lily Pads & Pink Lotus Blossoms on Water Pool
  for (const [la, lr, hasFlower] of [
    [0.55, 1.85, true],
    [0.72, 2.08, false],
    [-0.68, 1.92, true],
    [2.45, 2.15, true],
    [-2.35, 2.02, false],
  ] as Array<[number, number, boolean]>) {
    const lxPos = Math.sin(la) * lr;
    const lzPos = Math.cos(la) * lr;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.012, 12, 1, false, 0.25, Math.PI * 1.82),
      oMats.lilyPadMat,
    );
    pad.position.set(lxPos, 0.507, lzPos);
    pad.rotation.y = la;
    root.add(pad);

    if (hasFlower) {
      const lotus = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.08, 7),
        oMats.lotusPetalMat,
      );
      lotus.rotation.x = Math.PI;
      lotus.position.set(lxPos, 0.545, lzPos);
      root.add(lotus);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. CENTRAL CLOCKWORK PLANETARY GEAR-TRAIN & CELESTIAL ARMILLARY SPIRE (z = +0.72)
  // ---------------------------------------------------------------------------
  const spireG = new THREE.Group();
  spireG.position.set(0, 0, 0.72);

  // Octagonal Basalt & Travertine Fountain Pier rising out of Pool (y = 0.34 .. 1.32)
  const spireBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.28, 0.36, 8),
    oMats.darkBasaltMat,
  );
  spireBase.position.y = 0.52;
  spireBase.castShadow = true;
  const spireMid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.06, 0.52, 8),
    oMats.travertineMat,
  );
  spireMid.position.y = 0.96;
  const spireCornice = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 0.96, 0.12, 8),
    oMats.clockworkBrassMat,
  );
  spireCornice.position.y = 1.28;
  spireG.add(spireBase, spireMid, spireCornice);

  // Front Engraved Wing Triad Medallion Sign facing Central Plaza (-Z)
  const crestFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.54, 0.08),
    oMats.clockworkBrassMat,
  );
  crestFrame.position.set(0, 0.96, -1.04);
  const crestFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.44),
    oMats.crestPlaqueMat,
  );
  crestFace.rotation.y = Math.PI;
  crestFace.position.set(0, 0.96, -1.084);
  spireG.add(crestFrame, crestFace);

  // Open Steel & Brass Clockwork Yoke Frame + 4 Curved Buttresses (y = 1.32 .. 2.86)
  for (let bi = 0; bi < 4; bi++) {
    const ba = Math.PI * 0.25 + (bi / 4) * Math.PI * 2;
    const pBot = new THREE.Vector3(Math.sin(ba) * 0.88, 1.32, Math.cos(ba) * 0.88);
    const pMid = new THREE.Vector3(Math.sin(ba) * 0.72, 2.08, Math.cos(ba) * 0.72);
    const pTop = new THREE.Vector3(Math.sin(ba) * 0.52, 2.84, Math.cos(ba) * 0.52);
    addStrutBetween(spireG, pBot, pMid, 0.048, 0.065, oMats.obsidianSteelMat, 8, true);
    addStrutBetween(spireG, pMid, pTop, 0.042, 0.052, oMats.brushedTitaniumMat, 8, true);

    const gusset = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.08, 8),
      oMats.clockworkBrassMat,
    );
    gusset.position.copy(pBot);
    spireG.add(gusset);
  }

  // Glowing Fiber-Optic Core Pillar inside Clockwork Cage
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 1.56, 12),
    oMats.wingAccentMat,
  );
  coreColumn.position.y = 2.08;
  const gearDeckRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.76, 0.14, 16),
    oMats.obsidianSteelMat,
  );
  gearDeckRing.position.y = 2.88;
  const gearDeckTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.70, 0.025, 8, 24),
    oMats.clockworkBrassMat,
  );
  gearDeckTrim.rotation.x = Math.PI / 2;
  gearDeckTrim.position.y = 2.94;
  spireG.add(coreColumn, gearDeckRing, gearDeckTrim);

  // Exposed Meshing Planetary Brass & Titanium Gear-Train + Bearing Shafts (Animated!)
  const gearPlaneZ = -0.38;
  const masterSunGear = buildMachinedGear(0.42, 16, 0.08, oMats.clockworkBrassMat, oMats.obsidianSteelMat);
  masterSunGear.position.set(0, 2.08, gearPlaneZ);
  masterSunGear.userData.noMerge = true;
  masterSunGear.userData.onFlickerUpdate = (elapsed: number) => {
    masterSunGear.rotation.z = elapsed * 0.55;
  };
  spireG.add(masterSunGear);
  animatedNodes.push(masterSunGear);

  // Horizontal bearing carriage strut anchoring gear train back to central column
  addStrutBetween(
    spireG,
    new THREE.Vector3(0, 2.08, 0),
    new THREE.Vector3(0, 2.08, gearPlaneZ),
    0.042,
    0.048,
    oMats.obsidianSteelMat,
    8,
    false,
  );

  for (const [gx, gy, gr, teeth, speed, gMat] of [
    [-0.50, 2.38, 0.24, 10, -0.88, oMats.brushedTitaniumMat],
    [0.50, 2.38, 0.24, 10, -0.88, oMats.brushedTitaniumMat],
    [0, 1.54, 0.20, 10, -1.10, oMats.antiqueBronzeMat],
  ] as Array<[number, number, number, number, number, THREE.Material]>) {
    const pGear = buildMachinedGear(gr, teeth, 0.07, gMat, oMats.clockworkBrassMat);
    pGear.position.set(gx, gy, gearPlaneZ);
    pGear.userData.noMerge = true;
    pGear.userData.onFlickerUpdate = (elapsed: number) => {
      pGear.rotation.z = elapsed * speed + 0.31;
    };
    spireG.add(pGear);
    animatedNodes.push(pGear);
    addStrutBetween(
      spireG,
      new THREE.Vector3(0, gy, 0),
      new THREE.Vector3(gx, gy, gearPlaneZ),
      0.022,
      0.026,
      oMats.obsidianSteelMat,
      6,
      false,
    );
  }

  // Twin-Helix Brushed-Titanium Lattice Mast rising to Celestial Armillary (y = 2.94 .. 5.10)
  const mastH = 2.16;
  const mastBaseY = 2.94;
  for (let si = 0; si < 4; si++) {
    const a0 = (si / 4) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let step = 0; step <= 10; step++) {
      const t = step / 10;
      const a = a0 + t * Math.PI * 0.75;
      const r = 0.54 * (1 - t * 0.42);
      pts.push(new THREE.Vector3(Math.sin(a) * r, mastBaseY + t * mastH, Math.cos(a) * r));
    }
    const helix = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.032, 8, false),
      si % 2 === 0 ? oMats.brushedTitaniumMat : oMats.clockworkBrassMat,
    );
    spireG.add(helix);
  }
  for (const ry of [3.55, 4.25, 4.95]) {
    const t = (ry - mastBaseY) / mastH;
    const rr = 0.54 * (1 - t * 0.42);
    const collarRing = new THREE.Mesh(
      new THREE.TorusGeometry(rr, 0.022, 8, 20),
      oMats.obsidianSteelMat,
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = ry;
    spireG.add(collarRing);
  }

  // Celestial Armillary & Gyroscope Ring Assembly (centered at y = 6.22m, apex = 8.45m)
  const armillaryY = 6.22;
  const cradleRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.76, 0.055, 10, 48),
    oMats.obsidianSteelMat,
  );
  cradleRing.position.y = armillaryY;
  spireG.add(cradleRing);

  // Outer Meridian Brass Ring with 16 Degree Calibration Studs
  const outerMeridian = new THREE.Group();
  outerMeridian.position.y = armillaryY;
  const meridianBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.044, 10, 48),
    oMats.clockworkBrassMat,
  );
  outerMeridian.add(meridianBand);
  for (let di = 0; di < 16; di++) {
    const da = (di / 16) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.14, 6),
      oMats.brushedTitaniumMat,
    );
    tick.position.set(Math.cos(da) * 1.56, Math.sin(da) * 1.56, 0);
    tick.rotation.z = da + Math.PI / 2;
    outerMeridian.add(tick);
  }
  outerMeridian.userData.noMerge = true;
  outerMeridian.userData.onFlickerUpdate = (elapsed: number) => {
    outerMeridian.rotation.y = elapsed * 0.24 + config.seed * 0.1;
  };
  spireG.add(outerMeridian);
  animatedNodes.push(outerMeridian);

  // Inner Counter-Rotating Ecliptic & Equatorial Gimbal Rings + Jewel Satellites
  const innerGimbals = new THREE.Group();
  innerGimbals.position.y = armillaryY;
  innerGimbals.userData.noMerge = true;

  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.036, 10, 40),
    oMats.brushedTitaniumMat,
  );
  eqRing.rotation.x = Math.PI / 2.6;
  const ecRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.030, 8, 36),
    oMats.clockworkBrassMat,
  );
  ecRing.rotation.y = Math.PI / 3;

  for (let ji = 0; ji < 4; ji++) {
    const ja = (ji / 4) * Math.PI * 2;
    const sat = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      oMats.wingAccentMat,
    );
    sat.position.set(Math.cos(ja) * 1.24, 0, Math.sin(ja) * 1.24);
    eqRing.add(sat);
  }

  // Levitating Faceted Holographic Prism Core inside Armillary
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    oMats.wingAccentMat,
  );
  const coreCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.54, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, wireframe: true }),
  );
  innerGimbals.add(eqRing, ecRing, coreCrystal, coreCage);
  innerGimbals.userData.onFlickerUpdate = (elapsed: number) => {
    eqRing.rotation.y = elapsed * 0.62;
    ecRing.rotation.x = -elapsed * 0.78;
    coreCrystal.rotation.y = elapsed * 1.15;
    coreCrystal.rotation.z = Math.sin(elapsed * 0.9) * 0.25;
    coreCage.rotation.y = -elapsed * 0.75;
  };
  spireG.add(innerGimbals);
  animatedNodes.push(innerGimbals);

  // Astronomical Brass Gnomon Apex Finial (y = 7.78 .. 8.55)
  const apexNeedle = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.78, 12),
    oMats.clockworkBrassMat,
  );
  apexNeedle.position.y = armillaryY + 1.98;
  const apexOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    oMats.wingAccentMat,
  );
  apexOrb.position.y = armillaryY + 1.56;
  spireG.add(apexNeedle, apexOrb);

  root.add(spireG);

  // ---------------------------------------------------------------------------
  // 3. THREE UNOBSTRUCTED DOUBLE-SIDED CERTIFICATE VITRINE EASELS (ARC r = 3.22m)
  // ---------------------------------------------------------------------------
  const vitrineAngles = [-0.88, 0, 0.88] as const;
  const vitrineR = 3.22;
  const vitrinePositions: THREE.Vector3[] = [];

  config.certs.forEach((cert, idx) => {
    const angle = vitrineAngles[idx];
    const vx = Math.sin(angle) * vitrineR;
    const vz = -Math.cos(angle) * vitrineR;
    vitrinePositions.push(new THREE.Vector3(vx, 0.96, vz));

    const certMat = mats.getCertPlaqueMat(
      cert.id,
      cert.title,
      cert.issuer,
      cert.date,
      cert.accent,
    );
    const easel = buildCertificateVitrineEasel(
      cert,
      certMat,
      oMats,
      textures,
      animatedNodes,
      config.seed + idx * 1.7,
    );
    easel.position.set(vx, 0, vz);
    easel.rotation.y = -angle;
    root.add(easel);
  });

  // Curved Braided Brass Guard Chains linking the 3 Vitrine Pedestals cleanly
  for (let ci = 0; ci < 2; ci++) {
    const pA = vitrinePositions[ci];
    const pB = vitrinePositions[ci + 1];
    const pMid = new THREE.Vector3()
      .addVectors(pA, pB)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, -0.18, 0));
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, pMid, pB]), 14, 0.016, 6, false),
      oMats.clockworkBrassMat,
    );
    root.add(chain);
  }

  // ---------------------------------------------------------------------------
  // 4. PROMENADE DETAILS: CURVED BENCHES, BOTANICAL URNS & UPLIGHTS (ALL INSIDE r <= 4.40m)
  // ---------------------------------------------------------------------------
  // Twin Walnut & Cast-Steel Viewing Benches seated squarely on promenade ring (r = 3.98m)
  for (const [bx, bz, bYaw] of [
    [-3.69, -1.48, 1.18],
    [3.69, -1.48, -1.18],
  ]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0.322, bz);
    bench.rotation.y = bYaw;
    for (const lxOff of [-0.42, 0.42]) {
      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.022, 0.36),
        oMats.brushedTitaniumMat,
      );
      foot.position.set(lxOff, 0.011, 0);
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.36, 0.30),
        oMats.obsidianSteelMat,
      );
      post.position.set(lxOff, 0.20, 0);
      bench.add(foot, post);
    }
    for (let si = 0; si < 4; si++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.032, 0.062),
        oMats.walnutBenchMat,
      );
      slat.position.set(0, 0.39, -0.105 + si * 0.07);
      slat.castShadow = true;
      bench.add(slat);
    }
    root.add(bench);
  }

  // Flanking Carved Basalt Planter Urns with Photorealistic Blossoming Leafy Shrubs (r = 4.04m)
  for (const [idx, px, pz] of [
    [0, -3.79, 1.39],
    [1, 3.79, 1.39],
  ] as Array<[number, number, number]>) {
    const urn = new THREE.Group();
    urn.position.set(px, 0.322, pz);
    const potBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.28, 0.36, 16),
      oMats.darkBasaltMat,
    );
    potBody.position.y = 0.18;
    potBody.castShadow = true;
    const potRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.032, 8, 20),
      oMats.travertineMat,
    );
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.36;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.06, 16),
      botMats.soilMulchMat,
    );
    soil.position.y = 0.33;
    urn.add(potBody, potRim, soil);
    addGroundedLeafyShrub(urn, 0, 0.36, 0, 0.70, botMats, config.seed + idx * 41, {
      withMulchMound: true,
      withRocks: true,
      flowerKind: idx === 0 ? 'hibiscus' : 'marigold',
      flowerCount: 7,
      cardCount: 22,
    });
    root.add(urn);
  }

  // 6 Perimeter Brass Uplight Bollards cleanly spaced away from stairs, benches & urns (r = 3.84m)
  for (const ua of [-2.72, 2.72, -0.92, 0.92, -0.42, 0.42]) {
    const ux = Math.sin(ua) * 3.84;
    const uz = Math.cos(ua) * 3.84;
    const lamp = new THREE.Group();
    lamp.position.set(ux, 0.322, uz);
    const lBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.10, 0.05, 10),
      oMats.clockworkBrassMat,
    );
    lBase.position.y = 0.025;
    const lShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.064, 0.32, 10),
      oMats.obsidianSteelMat,
    );
    lShaft.position.y = 0.21;
    const lBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.08, 10),
      oMats.warmSpotMat,
    );
    lBulb.position.y = 0.40;
    const lCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.072, 0.05, 10),
      oMats.clockworkBrassMat,
    );
    lCap.position.y = 0.465;
    lamp.add(lBase, lShaft, lBulb, lCap);
    root.add(lamp);
  }

  // Virtual beacon glow (0 THREE.PointLight instances added)
  attachVirtualBeaconLight(root, 0, 4.6, 0, {
    color: new THREE.Color(config.primaryAccentHex).getHex(),
    distance: 14,
    decay: 1.5,
    intensityScale: 0.95,
    warmFlicker: false,
  });

  return { group: root, animatedNodes };
}
