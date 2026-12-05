import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createCurvedBracketGeometry,
  createCuspedArchSpandrelGeo,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import { getCachedMaterial } from './meshOptimization';
import { createSquareConcavePagodaCapGeo, createUvScaledBox } from './pashupatinathFenceCraft';
import { createNewariFlameGeo, createSculptedLotusPetalGeo } from './pashupatinathWestGate';
import { PUMDIKOT_COMPLEX, getPumdikot108LingamPlacements } from './pumdikotData';
import {
  PumdikotCobraRealisticMaterials,
  PumdikotPbrMaterials,
  getPumdikotCobraRealisticMaterials,
} from './pumdikotTextures';
import {
  createCobraCephalicPlatesGeometry,
  createCobraEyeCorneaGeometry,
  createCobraMouthPalateGeometry,
  createCobraUpperLabialScalesGeometry,
  createContinuousCobraNeckAndHood,
  createCurvedCobraFangGeometry,
  createFloatingRosePetalGeometry,
  createForkedCobraTongueGeometry,
  createMilkPoolMeniscusGeometry,
  createMultiPetalMarigoldGeometry,
  createRealisticBelLeafGeometry,
  createRealisticCobraDiademGeometry,
  createRealisticCobraHeadGeometry,
  createRealisticCobraJawGeometry,
  createRealisticJasmineBlossomGeometry,
  createRealisticSerpentBodyGeometry,
  createSculptedSerpentBifurcationHubGeometry,
  createSplashCrownGeometry,
} from './pashupatinathGarbhagrihaRealism';

function createStraightSegmentMesh(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  radialSegs = 8,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  mesh.userData.nonCollidable = true;
  return mesh;
}

function addMultiRailPolyline(
  parent: THREE.Group,
  pts: THREE.Vector3[],
  mat: THREE.Material,
  heights: number[] = [0.98, 0.64, 0.32],
  addPosts = true,
  postSpacing = 1.15,
  accentMat?: THREE.Material,
): void {
  if (pts.length < 2) return;
  const jointGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const flangeGeo = new THREE.CylinderGeometry(0.068, 0.075, 0.04, 10);
  const capGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const collarGeo = new THREE.TorusGeometry(0.042, 0.012, 6, 12);
  collarGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (addPosts) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, heights[0], 8), mat);
      post.position.set(p.x, p.y + heights[0] * 0.5, p.z);
      post.userData.nonCollidable = true;
      const flange = new THREE.Mesh(flangeGeo, accentMat ?? mat);
      flange.position.set(p.x, p.y + 0.02, p.z);
      flange.userData.nonCollidable = true;
      const cap = new THREE.Mesh(capGeo, accentMat ?? mat);
      cap.position.set(p.x, p.y + heights[0] + 0.015, p.z);
      cap.userData.nonCollidable = true;
      parent.add(post, flange, cap);
      if (accentMat) {
        const collar = new THREE.Mesh(collarGeo, accentMat);
        collar.position.set(p.x, p.y + heights[0] * 0.52, p.z);
        collar.userData.nonCollidable = true;
        parent.add(collar);
      }
    }

    if (i < pts.length - 1) {
      const q = pts[i + 1];
      const segLen = p.distanceTo(q);
      if (addPosts && segLen > postSpacing * 1.25) {
        const subCount = Math.floor(segLen / postSpacing);
        for (let s = 1; s < subCount; s++) {
          const t = s / subCount;
          const mPos = new THREE.Vector3().lerpVectors(p, q, t);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, heights[0], 8), mat);
          post.position.set(mPos.x, mPos.y + heights[0] * 0.5, mPos.z);
          post.userData.nonCollidable = true;
          const flange = new THREE.Mesh(flangeGeo, accentMat ?? mat);
          flange.position.set(mPos.x, mPos.y + 0.02, mPos.z);
          flange.userData.nonCollidable = true;
          parent.add(post, flange);
          if (accentMat) {
            const collar = new THREE.Mesh(collarGeo, accentMat);
            collar.position.set(mPos.x, mPos.y + heights[0] * 0.52, mPos.z);
            collar.userData.nonCollidable = true;
            parent.add(collar);
          }
        }
      }
      for (let hIdx = 0; hIdx < heights.length; hIdx++) {
        const h = heights[hIdx];
        const r = hIdx === 0 ? 0.042 : 0.024;
        const bar = createStraightSegmentMesh(
          new THREE.Vector3(p.x, p.y + h, p.z),
          new THREE.Vector3(q.x, q.y + h, q.z),
          r,
          mat,
          8,
        );
        parent.add(bar);
      }
      if (i > 0) {
        const elbow = new THREE.Mesh(jointGeo, mat);
        elbow.position.set(p.x, p.y + heights[0], p.z);
        elbow.userData.nonCollidable = true;
        parent.add(elbow);
      }
    }
  }
}

function createTurnedKalashUrn(mat: THREE.Material, scale = 1.0): THREE.Mesh {
  const spline = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.25, 0.03),
    new THREE.Vector2(0.18, 0.09),
    new THREE.Vector2(0.29, 0.24),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.25, 0.51),
    new THREE.Vector2(0.12, 0.64),
    new THREE.Vector2(0.19, 0.73),
    new THREE.Vector2(0.12, 0.80),
    new THREE.Vector2(0.05, 0.88),
    new THREE.Vector2(0.002, 0.98),
  ]);
  const pts = spline.getPoints(32).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const geo = new THREE.LatheGeometry(pts, 32);
  weldLatheSeamNormals(geo, 32);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  return mesh;
}

function prepDiyaGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function createDiyaCuppedPetalGeo(
  width: number,
  length: number,
  thickness: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.56, length * 0.18, width * 0.60, length * 0.62, width * 0.26, length * 0.85);
  s.quadraticCurveTo(width * 0.08, length * 0.96, 0, length);
  s.quadraticCurveTo(-width * 0.08, length * 0.96, -width * 0.26, length * 0.85);
  s.bezierCurveTo(-width * 0.60, length * 0.62, -width * 0.56, length * 0.18, 0, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.34,
    bevelSize: thickness * 0.30,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    const midrib = Math.max(0, 1 - Math.abs(x) / (width * 0.45)) * thickness * 0.45 * Math.sin(t * Math.PI);
    const cup = Math.sin(t * Math.PI * 0.88) * thickness * 0.85 - Math.pow(t, 2.2) * thickness * 0.65;
    pos.setZ(i, z + cup + (z > 0 ? midrib : 0));
  }
  geo.computeVertexNormals();
  return prepDiyaGeo(geo);
}

interface BrassLotusDiyaParts {
  bronzeFootGeo: THREE.BufferGeometry;
  brassCupGeo: THREE.BufferGeometry;
  giltPetalsGeo: THREE.BufferGeometry;
  gheeGeo: THREE.BufferGeometry;
  wickGeo: THREE.BufferGeometry;
  charGeo: THREE.BufferGeometry;
  emberGeo: THREE.BufferGeometry;
  volumetricFlameGeo: THREE.BufferGeometry;
  haloGeo: THREE.BufferGeometry;
  gheeMat: THREE.MeshPhysicalMaterial;
  wickMat: THREE.MeshStandardMaterial;
  charMat: THREE.MeshStandardMaterial;
  emberMat: THREE.MeshStandardMaterial;
  flameShaderMat: THREE.ShaderMaterial;
  haloShaderMat: THREE.ShaderMaterial;
}

let cachedBrassLotusDiyaParts: BrassLotusDiyaParts | null = null;

function getBrassLotusDiyaParts(mats: PumdikotPbrMaterials): BrassLotusDiyaParts {
  if (cachedBrassLotusDiyaParts) return cachedBrassLotusDiyaParts;

  // 1. Aged-bronze stepped pedestal foot + engraved rim collar + rear C-scroll handle loop
  const footSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.067, 0.009),
    new THREE.Vector2(0.056, 0.015),
    new THREE.Vector2(0.041, 0.024),
    new THREE.Vector2(0.053, 0.036),
    new THREE.Vector2(0.001, 0.036),
  ]);
  const footLathe = new THREE.LatheGeometry(
    footSpline.getPoints(20).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    32,
  );
  weldLatheSeamNormals(footLathe, 32);

  const lipRing = prepDiyaGeo(new THREE.TorusGeometry(0.086, 0.0038, 8, 28, Math.PI * 1.78));
  lipRing.rotateX(Math.PI * 0.5);
  lipRing.rotateY(Math.PI * 1.39);
  lipRing.translate(0, 0.073, 0);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.068, -0.074),
    new THREE.Vector3(0, 0.072, -0.102),
    new THREE.Vector3(0, 0.046, -0.112),
    new THREE.Vector3(0, 0.022, -0.095),
    new THREE.Vector3(0, 0.020, -0.044),
  ]);
  const handleGeo = prepDiyaGeo(new THREE.TubeGeometry(handleCurve, 16, 0.0052, 8, false));

  const bronzeParts: THREE.BufferGeometry[] = [prepDiyaGeo(footLathe), lipRing, handleGeo];

  // Outer 8 broad flared bronze lotus petals cradling the oil bowl
  const outerPetalBase = createDiyaCuppedPetalGeo(0.056, 0.084, 0.009);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = outerPetalBase.clone();
    p.rotateX(1.04);
    p.rotateY(a);
    p.translate(Math.sin(a) * 0.052, 0.030, Math.cos(a) * 0.052);
    bronzeParts.push(p);
  }
  outerPetalBase.dispose();
  const bronzeFootGeo = mergeGeometries(bronzeParts, false)!;
  bronzeParts.forEach((g) => g.dispose());

  // 2. Polished-brass turned oil cup + front V-channeled wick pouring spout + inner 8 cupped petals
  const cupSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.028),
    new THREE.Vector2(0.046, 0.028),
    new THREE.Vector2(0.066, 0.042),
    new THREE.Vector2(0.083, 0.064),
    new THREE.Vector2(0.089, 0.074),
    new THREE.Vector2(0.076, 0.074),
    new THREE.Vector2(0.066, 0.052),
    new THREE.Vector2(0.042, 0.038),
    new THREE.Vector2(0.001, 0.035),
  ]);
  const cupLathe = new THREE.LatheGeometry(
    cupSpline.getPoints(24).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    32,
  );
  weldLatheSeamNormals(cupLathe, 32);

  // Pinched front Batti-Naal spout extending smoothly along +Z
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.062, 0.068),
    new THREE.Vector3(0, 0.068, 0.096),
    new THREE.Vector3(0, 0.074, 0.124),
  ]);
  const spoutTube = prepDiyaGeo(new THREE.TubeGeometry(spoutCurve, 10, 0.011, 8, false));
  spoutTube.scale(1.15, 0.55, 1.0);

  const spoutWingShape = new THREE.Shape();
  spoutWingShape.moveTo(-0.022, 0.066);
  spoutWingShape.lineTo(0.022, 0.066);
  spoutWingShape.lineTo(0.006, 0.125);
  spoutWingShape.lineTo(-0.006, 0.125);
  spoutWingShape.closePath();
  const spoutFloor = prepDiyaGeo(
    new THREE.ExtrudeGeometry(spoutWingShape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
    }),
  );
  spoutFloor.rotateX(Math.PI * 0.5 - 0.14);
  spoutFloor.translate(0, 0.056, 0.002);

  const brassParts: THREE.BufferGeometry[] = [prepDiyaGeo(cupLathe), spoutTube, spoutFloor];
  for (const sgn of [-1, 1]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.025, 0.073, 0.076),
      new THREE.Vector3(sgn * 0.017, 0.077, 0.102),
      new THREE.Vector3(sgn * 0.008, 0.080, 0.125),
    ]);
    brassParts.push(prepDiyaGeo(new THREE.TubeGeometry(railCurve, 10, 0.0036, 6, false)));
  }

  const innerPetalBase = createDiyaCuppedPetalGeo(0.044, 0.072, 0.008);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const p = innerPetalBase.clone();
    p.rotateX(0.78);
    p.rotateY(a);
    p.translate(Math.sin(a) * 0.064, 0.038, Math.cos(a) * 0.064);
    brassParts.push(p);
  }
  innerPetalBase.dispose();
  const brassCupGeo = mergeGeometries(brassParts, false)!;
  brassParts.forEach((g) => g.dispose());

  // 3. Burnished-gold accent details: 16 beaded pedestal pearls + waist astragal + spout finial + inner calyx tips
  const giltParts: THREE.BufferGeometry[] = [];
  const pearlBase = prepDiyaGeo(new THREE.SphereGeometry(0.0048, 6, 5));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bead = pearlBase.clone();
    bead.translate(Math.sin(a) * 0.065, 0.0065, Math.cos(a) * 0.065);
    giltParts.push(bead);
  }
  pearlBase.dispose();

  const waistCollar = prepDiyaGeo(new THREE.TorusGeometry(0.043, 0.0042, 8, 28));
  waistCollar.rotateX(Math.PI * 0.5);
  waistCollar.translate(0, 0.023, 0);
  giltParts.push(waistCollar);

  const spoutTip = prepDiyaGeo(new THREE.SphereGeometry(0.0065, 8, 6));
  spoutTip.translate(0, 0.072, 0.125);
  giltParts.push(spoutTip);

  const handleKnob = prepDiyaGeo(new THREE.SphereGeometry(0.0068, 8, 6));
  handleKnob.translate(0, 0.074, -0.104);
  giltParts.push(handleKnob);

  const giltPetalsGeo = mergeGeometries(giltParts, false)!;
  giltParts.forEach((g) => g.dispose());

  // 4. Concave molten clarified ghee pool + coiled ghee-soaked twisted cotton wick + charred ember
  const gheeProfile = [
    new THREE.Vector2(0.001, 0.053),
    new THREE.Vector2(0.042, 0.054),
    new THREE.Vector2(0.068, 0.056),
    new THREE.Vector2(0.072, 0.058),
    new THREE.Vector2(0.072, 0.046),
    new THREE.Vector2(0.001, 0.046),
  ];
  const gheeLathe = new THREE.LatheGeometry(gheeProfile, 24);
  weldLatheSeamNormals(gheeLathe, 24);
  const gheeGeo = prepDiyaGeo(gheeLathe);

  const wickParts: THREE.BufferGeometry[] = [];
  for (const strandSign of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const twist = t * Math.PI * 4.0 + (strandSign < 0 ? 0 : Math.PI);
      const rTwist = 0.0018 * (1 - t * 0.4);
      const tailCurve = Math.sin(t * Math.PI) * 0.005 * (1 - t);
      const yLift = t < 0.35
        ? THREE.MathUtils.lerp(0.049, 0.056, t / 0.35)
        : 0.056 + Math.pow((t - 0.35) / 0.65, 1.3) * 0.024;
      pts.push(
        new THREE.Vector3(
          Math.cos(twist) * rTwist + tailCurve,
          yLift + Math.sin(twist) * rTwist * 0.45,
          THREE.MathUtils.lerp(-0.020, 0.097, t),
        ),
      );
    }
    wickParts.push(prepDiyaGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0029, 7, false)));
  }
  const wickGeo = mergeGeometries(wickParts, false)!;
  wickParts.forEach((g) => g.dispose());

  const charGeo = prepDiyaGeo(new THREE.CylinderGeometry(0.0026, 0.0034, 0.010, 8));
  charGeo.rotateX(Math.PI * 0.36);
  charGeo.translate(0, 0.0785, 0.0955);

  const emberGeo = prepDiyaGeo(new THREE.SphereGeometry(0.0034, 8, 6));
  emberGeo.translate(0, 0.081, 0.098);

  // 5. True 3D Lathe Teardrop Volumetric Flame Geometry (y in [0..0.082], normalized uv.y in [0..1])
  const flameH = 0.082;
  const flameSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.0005, 0.0),
    new THREE.Vector2(0.0145, flameH * 0.14),
    new THREE.Vector2(0.0175, flameH * 0.30),
    new THREE.Vector2(0.0130, flameH * 0.54),
    new THREE.Vector2(0.0072, flameH * 0.78),
    new THREE.Vector2(0.0024, flameH * 0.94),
    new THREE.Vector2(0.0004, flameH),
  ]);
  const flamePts = flameSpline.getPoints(20).map((p) => new THREE.Vector2(Math.max(0.0004, p.x), p.y));
  const volumetricFlameRaw = new THREE.LatheGeometry(flamePts, 24);
  weldLatheSeamNormals(volumetricFlameRaw, 24);
  const fUv = volumetricFlameRaw.getAttribute('uv');
  const fPos = volumetricFlameRaw.getAttribute('position');
  for (let i = 0; i < fPos.count; i++) {
    fUv.setY(i, THREE.MathUtils.clamp(fPos.getY(i) / flameH, 0, 1));
  }
  fUv.needsUpdate = true;
  const volumetricFlameGeo = prepDiyaGeo(volumetricFlameRaw);
  volumetricFlameGeo.translate(0, 0.077, 0.098);
  volumetricFlameRaw.dispose();

  const haloGeo = prepDiyaGeo(new THREE.SphereGeometry(0.038, 16, 12));
  haloGeo.scale(0.95, 1.42, 0.95);
  haloGeo.translate(0, 0.108, 0.098);

  const gheeMat = getCachedMaterial(mats, 'pumdikotDiya:ghee', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xc87406,
      emissive: 0x3a1800,
      emissiveIntensity: 0.14,
      roughness: 0.04,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.47,
    }),
  );
  const wickMat = getCachedMaterial(mats, 'pumdikotDiya:wick', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe6d6b4,
      roughness: 0.90,
      metalness: 0.0,
    }),
  );
  const charMat = getCachedMaterial(mats, 'pumdikotDiya:char', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1c110b,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const emberMat = getCachedMaterial(mats, 'pumdikotDiya:ember', () =>
    new THREE.MeshStandardMaterial({
      color: 0xff4c0a,
      emissive: 0xff3600,
      emissiveIntensity: 1.9,
      roughness: 0.45,
      toneMapped: false,
    }),
  );

  const flameShaderMat = getCachedMaterial(mats, 'pumdikotDiya:volumetricFlame', () =>
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying float vPhase;

        void main() {
          vUv = uv;
          float h = clamp(uv.y, 0.0, 1.0);

          #ifdef USE_INSTANCING
            vec4 worldPivot = modelMatrix * instanceMatrix * vec4(0.0, 0.077, 0.098, 1.0);
          #else
            vec4 worldPivot = modelMatrix * vec4(0.0, 0.077, 0.098, 1.0);
          #endif
          float phase = worldPivot.x * 13.7 + worldPivot.z * 17.3 + worldPivot.y * 5.1;
          vPhase = phase;

          float swayX = (sin(uTime * 5.2 + phase + h * 4.2) * 0.0040 + cos(uTime * 8.7 + phase * 1.4) * 0.0016) * h * h;
          float swayZ = (cos(uTime * 4.6 + phase * 0.8 + h * 3.8) * 0.0034 + sin(uTime * 7.9 + phase) * 0.0014) * h * h;
          float pulseY = 1.0 + 0.045 * sin(uTime * 6.8 + phase) * h;

          float relY = max(0.0, position.y - 0.077);
          vec3 displaced = vec3(
            position.x + swayX,
            0.077 + relY * pulseY,
            position.z + swayZ
          );

          #ifdef USE_INSTANCING
            vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(displaced, 1.0);
            vViewNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          #else
            vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
            vViewNormal = normalize(normalMatrix * normal);
          #endif

          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying float vPhase;

        void main() {
          float h = clamp(vUv.y, 0.0, 1.0);
          float nDotV = clamp(abs(dot(normalize(vViewNormal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0);
          float shimmer = 0.93 + 0.07 * sin(uTime * 11.0 + vPhase - h * 14.0);

          float blueCup = smoothstep(0.01, 0.08, h) * (1.0 - smoothstep(0.11, 0.25, h));
          float blueRimMask = blueCup * (1.0 - pow(nDotV, 1.3) * 0.55);
          float darkPocket = smoothstep(0.04, 0.13, h) * (1.0 - smoothstep(0.15, 0.30, h)) * pow(nDotV, 2.6) * 0.52;
          float coreMask = smoothstep(0.16, 0.34, h) * (1.0 - smoothstep(0.56, 0.80, h)) * pow(nDotV, 2.0);

          vec3 warmGold = vec3(1.0, 0.72, 0.22);
          vec3 saffron = vec3(1.0, 0.48, 0.06);
          vec3 emberRed = vec3(0.92, 0.18, 0.02);
          vec3 whiteHot = vec3(1.0, 0.97, 0.86);
          vec3 royalBlue = vec3(0.15, 0.45, 1.0);

          vec3 col = mix(warmGold, saffron, smoothstep(0.18, 0.58, h));
          col = mix(col, emberRed, smoothstep(0.68, 0.98, h));
          col = mix(col, whiteHot, clamp(coreMask * 1.15, 0.0, 1.0));
          col = mix(col, royalBlue, clamp(blueRimMask * 0.92, 0.0, 1.0));
          col *= (1.0 - darkPocket) * shimmer;

          float radialSoft = pow(nDotV, 1.55);
          float topTaper = 1.0 - smoothstep(0.74, 1.0, h);
          float botTaper = smoothstep(0.0, 0.07, h);
          float alpha = radialSoft * topTaper * botTaper * mix(0.68, 0.96, smoothstep(0.14, 0.38, h));
          alpha = mix(alpha, alpha * 1.05, coreMask);

          if (alpha < 0.005) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );

  const haloShaderMat = getCachedMaterial(mats, 'pumdikotDiya:softHalo', () =>
    new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vViewNormal;
        void main() {
          #ifdef USE_INSTANCING
            vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
            vViewNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          #else
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vViewNormal = normalize(normalMatrix * normal);
          #endif
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vViewNormal;
        void main() {
          float nDotV = clamp(abs(dot(normalize(vViewNormal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0);
          float falloff = pow(nDotV, 4.4);
          if (falloff < 0.004) discard;
          gl_FragColor = vec4(vec3(1.0, 0.58, 0.14), falloff * 0.20);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );

  cachedBrassLotusDiyaParts = {
    bronzeFootGeo,
    brassCupGeo,
    giltPetalsGeo,
    gheeGeo,
    wickGeo,
    charGeo,
    emberGeo,
    volumetricFlameGeo,
    haloGeo,
    gheeMat,
    wickMat,
    charMat,
    emberMat,
    flameShaderMat,
    haloShaderMat,
  };
  return cachedBrassLotusDiyaParts;
}

function createBrassLotusDiya(
  mats: PumdikotPbrMaterials,
  _flameGeo?: THREE.BufferGeometry,
  scale = 1.0,
): THREE.Group {
  const parts = getBrassLotusDiyaParts(mats);
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  const foot = new THREE.Mesh(parts.bronzeFootGeo, mats.agedBronzeMat);
  const cup = new THREE.Mesh(parts.brassCupGeo, mats.polishedBrassMat);
  const trim = new THREE.Mesh(parts.giltPetalsGeo, mats.burnishedGoldMat);
  const ghee = new THREE.Mesh(parts.gheeGeo, parts.gheeMat);
  const wick = new THREE.Mesh(parts.wickGeo, parts.wickMat);
  const charTip = new THREE.Mesh(parts.charGeo, parts.charMat);
  const ember = new THREE.Mesh(parts.emberGeo, parts.emberMat);

  const flamePivot = new THREE.Group();
  flamePivot.position.set(0, 0.077, 0.098);

  const flame = new THREE.Mesh(parts.volumetricFlameGeo, parts.flameShaderMat);
  const halo = new THREE.Mesh(parts.haloGeo, parts.haloShaderMat);

  for (const fm of [flame, halo]) {
    fm.position.set(0, -0.077, -0.098);
  }
  flame.renderOrder = 4;
  halo.renderOrder = 5;
  flamePivot.add(flame, halo);

  g.userData.flamePivot = flamePivot;
  g.add(foot, cup, trim, ghee, wick, charTip, ember, flamePivot);
  g.traverse((o) => {
    o.userData.nonCollidable = true;
  });
  return g;
}

function createHelicalSerpentCoil(
  radiusAtT: (t: number) => number,
  yBottom: number,
  yTop: number,
  turns: number,
  tubeRadius: number,
  mat: THREE.Material,
  darkMat: THREE.Material,
  accentMat: THREE.Material,
  startAngle = Math.PI,
  cobraMats?: PumdikotCobraRealisticMaterials,
): THREE.Group {
  const g = new THREE.Group();
  const tubSegs = 220;
  const radSegs = 16;

  const evalTubeRadius = (t: number): number => {
    const tailScale = t < 0.16 ? 0.14 + 0.86 * Math.sin((t / 0.16) * Math.PI * 0.5) : 1.0;
    const neckT = THREE.MathUtils.clamp((t - 0.82) / 0.18, 0, 1);
    const neckScale = 1.0 - 0.48 * (neckT * neckT * (3 - 2 * neckT));
    return tubeRadius * tailScale * neckScale;
  };

  const evalSpinProgress = (t: number): number => {
    const tc = THREE.MathUtils.clamp(t, 0, 1);
    const s0 = 0.84;
    if (tc <= s0) return tc / 0.92;
    const u = (tc - s0) / (1 - s0);
    return (s0 + 0.08 * (u + Math.sin(Math.PI * u) / Math.PI)) / 0.92;
  };

  // Evaluate analytic centerline strictly outside pillar shaft, easing smoothly to vertical (+Y) at t >= 1
  const evalCenter = (t: number, out: THREE.Vector3): THREE.Vector3 => {
    const tc = THREE.MathUtils.clamp(t, 0, 1);
    const a = startAngle + evalSpinProgress(tc) * Math.PI * 2 * turns;
    const baseY = THREE.MathUtils.lerp(yBottom, yTop, tc);
    const extraY = t > 1.0 ? (t - 1.0) * 0.65 : 0;
    const rTube = evalTubeRadius(tc);
    const r = radiusAtT(tc) + rTube * 1.05 + 0.004;
    return out.set(Math.sin(a) * r, baseY + extraY, Math.cos(a) * r);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const P = new THREE.Vector3();
  const pPrev = new THREE.Vector3();
  const pNext = new THREE.Vector3();
  const radialOut = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const orthoSide = new THREE.Vector3();
  const normalOut = new THREE.Vector3();

  const bodyEndT = 0.96;
  for (let i = 0; i <= tubSegs; i++) {
    const t = (i / tubSegs) * bodyEndT;
    evalCenter(t, P);
    evalCenter(Math.max(0, t - 0.0025), pPrev);
    evalCenter(Math.min(1.0, t + 0.0025), pNext);
    tan.subVectors(pNext, pPrev).normalize();

    radialOut.set(P.x, 0, P.z);
    if (radialOut.lengthSq() < 1e-6) radialOut.set(0, 0, 1);
    radialOut.normalize();
    orthoSide.crossVectors(tan, radialOut).normalize();
    normalOut.crossVectors(orthoSide, tan).normalize();

    const rTube = evalTubeRadius(Math.min(1, t));
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      // Subtle dorsal reptilian spine ridge on outward face (cos > 0)
      const dorsalRidge = cos > 0.35 ? 1.0 + 0.14 * Math.pow((cos - 0.35) / 0.65, 2) : 1.0;
      const rCross = rTube * dorsalRidge;
      const vx = P.x + (normalOut.x * cos + orthoSide.x * sin) * rCross;
      const vy = P.y + (normalOut.y * cos + orthoSide.y * sin) * rCross;
      const vz = P.z + (normalOut.z * cos + orthoSide.z * sin) * rCross;
      positions.push(vx, vy, vz);
      uvs.push(t * 16, j / radSegs);
    }
  }
  const stride = radSegs + 1;
  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeo.setIndex(indices);
  bodyGeo.computeVertexNormals();
  const bodyMat = cobraMats?.scaleMat ?? mat;
  const bellyScuteMat = cobraMats?.bellyMat ?? accentMat;
  const armorPlateMat = cobraMats?.headPlateMat ?? mat;
  const eyeSocketMat = cobraMats?.eyeMat ?? darkMat;
  const palateOralMat = cobraMats?.palateMat ?? accentMat;
  const fangIvoryMat = cobraMats?.fangMat ?? accentMat;
  const tongueCarmineMat = cobraMats?.tongueMat ?? accentMat;

  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  g.add(body);

  // Continuous seamless cervical S-arch -> flared ribbed cobra hood -> occipital skull transition
  const anchorPt = evalCenter(bodyEndT, new THREE.Vector3());
  const anchorPrev = evalCenter(bodyEndT - 0.004, new THREE.Vector3());
  const anchorNext = evalCenter(bodyEndT + 0.004, new THREE.Vector3());
  const anchorTan = new THREE.Vector3().subVectors(anchorNext, anchorPrev).normalize();
  const anchorFwd = new THREE.Vector3(anchorPt.x, 0, anchorPt.z).normalize();
  const topPt = evalCenter(1, new THREE.Vector3());
  const topAng = startAngle + Math.PI * 2 * turns;

  const continuous = createContinuousCobraNeckAndHood({
    hubOrigin: anchorPt,
    startTangent: anchorTan,
    startForward: anchorFwd,
    hoodBasePos: new THREE.Vector3(topPt.x, topPt.y + 0.055, topPt.z),
    hoodYaw: topAng,
    hoodPitch: 0.14,
    headPitch: 0.24,
    scale: 0.56,
    baseNeckRadius: evalTubeRadius(bodyEndT),
    waistNeckRadius: 0.036 * 0.56,
    sCurveArch: 0.72,
  });

  const hood = new THREE.Mesh(continuous.dorsalGeo, bodyMat);
  hood.castShadow = true;
  const bellyShield = new THREE.Mesh(continuous.bellyGeo, bellyScuteMat);
  const hoodRim = new THREE.Mesh(continuous.rimGeo, armorPlateMat);
  const spectacle = new THREE.Mesh(continuous.spectacleGeo, bellyScuteMat);
  g.add(hood, bellyShield, hoodRim, spectacle);

  const skullGroup = new THREE.Group();
  skullGroup.position.copy(continuous.headAnchor.position);
  skullGroup.quaternion.copy(continuous.headAnchor.quaternion);
  skullGroup.scale.setScalar(continuous.headAnchor.scale);

  const skull = new THREE.Mesh(createRealisticCobraHeadGeometry(), bodyMat);
  const plates = new THREE.Mesh(createCobraCephalicPlatesGeometry(), armorPlateMat);
  const labials = new THREE.Mesh(createCobraUpperLabialScalesGeometry(), armorPlateMat);
  const palate = new THREE.Mesh(createCobraMouthPalateGeometry(), palateOralMat);
  palate.position.set(0, -0.016, 0.034);
  const jaw = new THREE.Mesh(createRealisticCobraJawGeometry(), bellyScuteMat);
  jaw.position.set(0, -0.026, 0.012);
  jaw.rotation.x = 0.20;
  const diadem = new THREE.Mesh(createRealisticCobraDiademGeometry(), armorPlateMat);
  diadem.position.set(0, 0.044, 0.004);
  diadem.rotation.x = -0.14;
  const gemBezel = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 16), armorPlateMat);
  gemBezel.position.set(0, 0.066, 0.038);
  gemBezel.rotation.x = -0.16;
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 1), accentMat);
  jewel.scale.set(0.95, 1.15, 0.68);
  jewel.position.set(0, 0.066, 0.040);
  const tongue = new THREE.Mesh(createForkedCobraTongueGeometry(), tongueCarmineMat);
  tongue.position.set(0, -0.018, 0.096);
  tongue.rotation.x = 0.10;
  const eyeGeo = createCobraEyeCorneaGeometry(0.014);
  const fangGeo = createCurvedCobraFangGeometry();
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeSocketMat);
    eye.position.set(sx * 0.045, 0.008, 0.056);
    eye.rotation.y = sx * 0.64;
    eye.rotation.x = -0.06;
    const fang = new THREE.Mesh(fangGeo, fangIvoryMat);
    fang.position.set(sx * 0.022, -0.014, 0.094);
    fang.rotation.x = -0.12;
    skullGroup.add(eye, fang);
  }
  skullGroup.add(skull, plates, labials, palate, jaw, diadem, gemBezel, jewel, tongue);
  g.add(skullGroup);
  return g;
}

export function buildPumdikotRotundaAndPortico(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  heritageMats: PumdikotPbrMaterials,
  templeBells: THREE.Group[],
  beaconLights: THREE.PointLight[],
  cameraOccluders: THREE.Object3D[],
  createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): { rotundaGroup: THREE.Group; porticoHitTarget: THREE.Mesh; startA: number; endA: number } {
  const rotundaGroup = new THREE.Group();
  rotundaGroup.position.set(0, 0, c.rotundaCenterLocalZ);

  // -------------------------------------------------------------------------
  // 1. INLAID MARBLE SANCTUM FLOOR & LOTUS MANDALA RING
  // -------------------------------------------------------------------------
  const sanctumFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.0, 14.25, 0.24, 48),
    mats.garbhagrihaFloorMat,
  );
  sanctumFloor.position.y = c.garbhagrihaY - 0.12;
  sanctumFloor.receiveShadow = true;
  sanctumFloor.userData.nonCollidable = true;
  rotundaGroup.add(sanctumFloor);

  for (const [rIn, rOut, ringMat] of [
    [3.8, 4.12, mats.polishedBrassMat],
    [7.4, 7.68, mats.blushRotundaMat],
    [10.8, 11.15, mats.dressedGraniteMat],
  ] as Array<[number, number, THREE.Material]>) {
    const inlay = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 48), ringMat);
    inlay.rotation.x = -Math.PI * 0.5;
    inlay.position.y = c.garbhagrihaY + 0.005;
    inlay.userData.nonCollidable = true;
    rotundaGroup.add(inlay);
  }

  // -------------------------------------------------------------------------
  // 2. CURVED BLUSH-PINK ROTUNDA SHELL WITH PILASTERS, ARCHED JALI WINDOWS & CORNICE
  // -------------------------------------------------------------------------
  const wallH = c.upperTerraceY - c.garbhagrihaY;
  const wallCenterY = c.garbhagrihaY + wallH * 0.5;
  const doorHalfAngle = Math.asin(c.rotundaDoorHalfX / c.rotundaOuterR);
  const wallSegs = 28;
  const startA = doorHalfAngle + 0.02;
  const endA = Math.PI * 2 - doorHalfAngle - 0.02;
  const arcStep = (endA - startA) / wallSegs;
  const wallMidR = (c.rotundaInnerR + c.rotundaOuterR) * 0.5;
  const wallThick = c.rotundaOuterR - c.rotundaInnerR;

  const rotundaWallGroup = new THREE.Group();
  const cuspedWindowArchGeo = createCuspedArchSpandrelGeo(1.78, 1.05, 1.38, 0.85, 0.28);
  const winKeystoneShape = new THREE.Shape();
  winKeystoneShape.moveTo(-0.055, 0);
  winKeystoneShape.lineTo(0.055, 0);
  winKeystoneShape.lineTo(0.092, 0.148);
  winKeystoneShape.lineTo(-0.092, 0.148);
  winKeystoneShape.closePath();
  const winKeystoneGeo = new THREE.ExtrudeGeometry(winKeystoneShape, { depth: 0.18, bevelEnabled: false });
  const windowCorbelGeo = createCurvedBracketGeometry(0.14, 0.34, 0.28);
  const pilasterCorbelGeo = createCurvedBracketGeometry(0.22, 0.52, 0.42);
  const templeFlameGeo = createNewariFlameGeo(0.088, 0.028, 0.012);
  const templePetalGeo = createSculptedLotusPetalGeo(0.068, 0.115, 0.016);

  for (let i = 0; i < wallSegs; i++) {
    const a = startA + (i + 0.5) * arcStep;
    const absA = Math.min(a, Math.PI * 2 - a);
    const hiddenByStair = absA >= 0.34 && absA <= 0.86;
    const behindPortico = absA < 0.38;
    const behindPorticoOrStair = absA < 0.98;
    const segMidR = hiddenByStair ? c.rotundaInnerR + 0.36 : wallMidR;
    const segThick = hiddenByStair ? 0.72 : wallThick;
    const segH = hiddenByStair && absA < 0.62 ? 5.36 - c.garbhagrihaY : wallH - 0.08;
    const segLen = 2 * segMidR * Math.sin(arcStep * 0.5) + 0.24;
    const odd = i % 2 === 1;
    const seg = new THREE.Mesh(
      createUvScaledBox(segLen, segH - (odd ? 0.004 : 0), segThick - (odd ? 0.006 : 0), 0.35),
      mats.blushRotundaMat,
    );
    seg.position.set(Math.sin(a) * segMidR, c.garbhagrihaY + segH * 0.5, Math.cos(a) * segMidR);
    seg.rotation.y = a;
    seg.castShadow = true;
    seg.receiveShadow = true;
    rotundaWallGroup.add(seg);

    // Molded Stepped Adhishthana Plinth Base & Upper Entablature Cornice (skip inside stair masonry so zero poke-through)
    const outerSegLen = 2 * (c.rotundaOuterR + 0.06) * Math.sin(arcStep * 0.5) + 0.22;
    if (!hiddenByStair) {
      const basePlinth = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.12, 0.62, 0.46),
        mats.dressedGraniteMat,
      );
      basePlinth.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.02),
        c.garbhagrihaY + 0.31,
        Math.cos(a) * (c.rotundaOuterR + 0.02),
      );
      basePlinth.rotation.y = a;
      basePlinth.receiveShadow = true;
      basePlinth.userData.nonCollidable = true;

      const dadoMolding = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.08, 0.14, 0.22),
        mats.whitePlasterMat,
      );
      dadoMolding.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.04),
        c.garbhagrihaY + 1.48,
        Math.cos(a) * (c.rotundaOuterR + 0.04),
      );
      dadoMolding.rotation.y = a;
      dadoMolding.userData.nonCollidable = true;
      rotundaWallGroup.add(basePlinth, dadoMolding);
    }

    if (!behindPorticoOrStair) {
      const friezeBand = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.1, 0.38, 0.24),
        mats.whitePlasterMat,
      );
      friezeBand.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.05),
        c.upperTerraceY - 0.58,
        Math.cos(a) * (c.rotundaOuterR + 0.05),
      );
      friezeBand.rotation.y = a;
      friezeBand.userData.nonCollidable = true;

      const crownCornice = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.2, 0.28, 0.48),
        mats.whitePlasterMat,
      );
      crownCornice.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.18),
        c.upperTerraceY - 0.26,
        Math.cos(a) * (c.rotundaOuterR + 0.18),
      );
      crownCornice.rotation.y = a;
      crownCornice.userData.nonCollidable = true;
      rotundaWallGroup.add(friezeBand, crownCornice);
    }

    if (hiddenByStair || behindPortico) continue;

    // Alternating Sculpted Pilasters vs Ornate Recessed Arched Jali Window Bays
    if (i % 2 === 0) {
      const pilGroup = new THREE.Group();
      pilGroup.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.08),
        c.garbhagrihaY,
        Math.cos(a) * (c.rotundaOuterR + 0.08),
      );
      pilGroup.rotation.y = a;

      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.46), mats.whitePlasterMat);
      pBase.position.y = 0.39;
      const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, wallH - 1.2, 0.32), mats.whitePlasterMat);
      pShaft.position.y = wallH * 0.5;
      pShaft.castShadow = true;
      const pFlute = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH - 1.55, 0.36), mats.blushRotundaMat);
      pFlute.position.y = wallH * 0.5;
      const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.38), mats.warmSandstoneTrimMat);
      pNeck.position.y = wallH - 0.72;
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.48), mats.whitePlasterMat);
      pCap.position.y = wallH - 0.52;
      const pBracket = new THREE.Mesh(pilasterCorbelGeo, mats.whitePlasterMat);
      pBracket.rotation.y = Math.PI * 0.5;
      pBracket.position.set(0, wallH - 0.32, 0.26);
      pBracket.userData.nonCollidable = true;

      pilGroup.add(pBase, pShaft, pFlute, pNeck, pCap, pBracket);
      rotundaWallGroup.add(pilGroup);
    } else {
      const winBay = new THREE.Group();
      winBay.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.02),
        c.garbhagrihaY + 1.58,
        Math.cos(a) * (c.rotundaOuterR + 0.02),
      );
      winBay.rotation.y = a;

      // Projecting Sill + Twin Corbels
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, 0.48), mats.whitePlasterMat);
      sill.position.set(0, 0.04, 0.16);
      for (const cx of [-0.66, 0.66]) {
        const corbel = new THREE.Mesh(windowCorbelGeo, mats.whitePlasterMat);
        corbel.rotation.y = Math.PI * 0.5;
        corbel.position.set(cx, -0.18, 0.16);
        corbel.userData.nonCollidable = true;
        winBay.add(corbel);
      }

      // Recessed Glowing Stained-Glass Window Pane + Dark Timber Surround
      const backRecess = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.55, 0.16), mats.nicheBackstoneMat);
      backRecess.position.set(0, 1.38, -0.04);
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.34), mats.stainedWindowMat);
      glassPane.position.set(0, 1.38, 0.05);
      glassPane.userData.nonCollidable = true;

      // 3D Carved Timber Jali Latticework Mullions (offset Z depths to prevent coplanar grid crossings)
      for (const mx of [-0.34, 0, 0.34]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.34, 0.072), mats.carvedTimberMat);
        vBar.position.set(mx, 1.38, 0.098);
        vBar.userData.nonCollidable = true;
        winBay.add(vBar);
      }
      for (const my of [0.68, 1.24, 1.8]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.055, 0.060), mats.carvedTimberMat);
        hBar.position.set(0, my, 0.095);
        hBar.userData.nonCollidable = true;
        winBay.add(hBar);
      }

      // Flanking Colonnettes & Cusped Arch Spandrel
      for (const sx of [-0.82, 0.82]) {
        const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.48, 10), mats.whitePlasterMat);
        jamb.position.set(sx, 1.34, 0.14);
        jamb.userData.nonCollidable = true;
        winBay.add(jamb);
      }
      const archSpandrel = new THREE.Mesh(cuspedWindowArchGeo, mats.whitePlasterMat);
      archSpandrel.position.set(0, 1.66, 0.12);
      archSpandrel.userData.nonCollidable = true;
      const archHood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.36), mats.whitePlasterMat);
      archHood.position.set(0, 2.74, 0.14);
      archHood.userData.nonCollidable = true;

      // Carved White Marble & Gold Crown Medallion seated strictly within spandrel apex (no overhang, zero coplanar Z)
      const keystone = new THREE.Group();
      const keystoneWedge = new THREE.Mesh(winKeystoneGeo, mats.whitePlasterMat);
      keystoneWedge.position.set(0, 2.502, 0.108);
      const keystoneBoss = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.goldMat);
      keystoneBoss.scale.set(1, 1, 0.55);
      keystoneBoss.position.set(0, 2.578, 0.292);
      keystone.add(keystoneWedge, keystoneBoss);
      keystone.traverse((o) => {
        o.userData.nonCollidable = true;
      });
      const sillDiya = createBrassLotusDiya(mats, templeFlameGeo, 0.96);
      sillDiya.position.set(0, 0.13, 0.268);

      const rosette = new THREE.Group();
      rosette.position.set(0, 2.98, 0.12);
      const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 20), mats.burnishedGoldMat);
      const rBoss = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mats.goldMat);
      rBoss.scale.set(1, 1, 0.5);
      rosette.add(rRing, rBoss);
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const pet = new THREE.Mesh(templePetalGeo, mats.goldMat);
        pet.scale.set(0.85, 0.85, 0.7);
        pet.rotation.z = pa - Math.PI * 0.5;
        pet.position.set(Math.cos(pa) * 0.08, Math.sin(pa) * 0.08, 0.01);
        rosette.add(pet);
      }
      rosette.traverse((o) => {
        o.userData.nonCollidable = true;
      });

      winBay.add(sill, backRecess, glassPane, archSpandrel, archHood, keystone, sillDiya, rosette);
      rotundaWallGroup.add(winBay);
    }
  }

  // Grand South Sanctum Portal: Museum-Grade Carved Rosewood & Repoussé Brass Suvarna-Dwara + Kirtimukha Torana
  const sanctumRosewoodMat = getCachedMaterial(mats, 'pumdikot:sanctumRosewoodDoor', () =>
    new THREE.MeshStandardMaterial({
      normalMap: mats.carvedTimberMat.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      color: 0x5c2e16,
      roughness: 0.42,
      metalness: 0.06,
    }),
  );
  const darkRecessWoodMat = getCachedMaterial(mats, 'pumdikot:sanctumDoorRecess', () =>
    new THREE.MeshStandardMaterial({
      color: 0x33190b,
      roughness: 0.58,
      metalness: 0.08,
    }),
  );

  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, c.garbhagrihaY, c.rotundaOuterR - wallThick * 0.45);
  const doorLintel = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 2.40, wallThick + 0.24),
    mats.blushRotundaMat,
  );
  doorLintel.position.set(0, wallH - 1.28, 0);

  // Molded Brass & Granite Threshold
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.08, 1.18), mats.dressedGraniteMat);
  threshold.position.set(0, 0.04, 0.64);
  threshold.userData.nonCollidable = true;
  const thresholdBrass = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.025, 0.96), mats.polishedBrassMat);
  thresholdBrass.position.set(0, 0.088, 0.64);
  thresholdBrass.userData.nonCollidable = true;
  portalGroup.add(thresholdBrass);

  // Reusable sculpted brass Phul-Killa lotus boss & sculpted petal for medallions
  const phulKillaGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.0),
        new THREE.Vector2(0.052, 0.0),
        new THREE.Vector2(0.048, 0.012),
        new THREE.Vector2(0.032, 0.024),
        new THREE.Vector2(0.014, 0.044),
        new THREE.Vector2(0.001, 0.052),
      ],
      12,
    ),
    12,
  );
  const doorMedallionPetalGeo = createSculptedLotusPetalGeo(0.092, 0.048, 0.014);
  const archletGeo = createCuspedArchSpandrelGeo(0.92, 0.34, 0.68, 0.24, 0.036);

  for (const sideSign of [-1, 1] as const) {
    // 1. Multi-stepped Carved Rosewood & Brass Jamb Pillar
    const jambGroup = new THREE.Group();
    jambGroup.position.set(sideSign * 2.26, 0, 0.62);
    const jambStoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.72), mats.dressedGraniteMat);
    jambStoneBase.position.y = 0.19;
    const jambCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.04, 0.62), sanctumRosewoodMat);
    jambCore.position.y = 1.88;
    const jambBrassBead = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.08, 0.65), mats.burnishedGoldMat);
    jambBrassBead.position.y = 0.40;
    const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.70), mats.burnishedGoldMat);
    jambCap.position.y = 3.36;
    jambGroup.add(jambStoneBase, jambCore, jambBrassBead, jambCap);

    // Recessed gilded brass colonnette along inner jamb reveal + outer carved molding
    for (const cz of [-0.22, 0.22]) {
      const colStem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.78, 12), mats.polishedBrassMat);
      colStem.position.set(-sideSign * 0.175, 1.86, cz);
      const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 8, 14), mats.goldMat);
      colRing.rotation.x = Math.PI * 0.5;
      colRing.position.set(-sideSign * 0.175, 1.86, cz);
      jambGroup.add(colStem, colRing);
    }
    portalGroup.add(jambGroup);

    // 2. Swung-Open Hyper-Detailed Carved Rosewood & Gilded Brass Door Leaf (along Z in [-1.03 .. +0.53])
    const doorGroup = new THREE.Group();
    doorGroup.position.set(sideSign * 1.98, 0.04, -0.25);

    // Solid dark recessed inner panel core (1.54m wide along Z x 3.20m tall)
    const leafCore = new THREE.Mesh(new THREE.BoxGeometry(0.068, 3.16, 1.48), darkRecessWoodMat);
    leafCore.position.y = 1.60;
    doorGroup.add(leafCore);

    // Outer Vertical Hinge Stile (+Z) & Meeting Stile (-Z)
    for (const sz of [0.68, -0.68]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.142, 3.20, 0.18), sanctumRosewoodMat);
      stile.position.set(0, 1.60, sz);
      doorGroup.add(stile);
    }
    // Gilded brass astragal strip along meeting stile (-Z edge)
    const astragal = new THREE.Mesh(new THREE.BoxGeometry(0.156, 3.20, 0.042), mats.burnishedGoldMat);
    astragal.position.set(0, 1.60, -0.77);
    doorGroup.add(astragal);

    // Horizontal Rails (Bottom Kick, Lower-Mid, Upper-Mid, Top Header) dividing leaf into 3 deep coffer tiers
    const railSpecs: Array<[number, number]> = [
      [0.16, 0.32],
      [1.06, 0.15],
      [2.16, 0.15],
      [3.10, 0.20],
    ];
    for (const [ry, rh] of railSpecs) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.138, rh, 1.24), sanctumRosewoodMat);
      rail.position.set(0, ry, 0);
      const railBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.024, 1.24), mats.polishedBrassMat);
      railBrassTrim.position.set(0, ry + rh * 0.5 - 0.012, 0);
      doorGroup.add(rail, railBrassTrim);
    }

    // Repoussé brass kickplate at base on both faces
    for (const faceSign of [-1, 1]) {
      const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.28, 1.38), mats.agedBronzeMat);
      kickPlate.position.set(faceSign * 0.072, 0.16, 0);
      const kickRim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 1.40), mats.burnishedGoldMat);
      kickRim.position.set(faceSign * 0.074, 0.30, 0);
      doorGroup.add(kickPlate, kickRim);
    }

    // 3 Forged Brass Strap Hinges anchored cleanly at hinge stile (+Z = +0.68 -> +0.76)
    for (const hy of [0.54, 1.60, 2.74]) {
      const pintle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12), mats.burnishedGoldMat);
      pintle.position.set(0, hy, 0.77);
      doorGroup.add(pintle);
      for (const faceSign of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.078, 0.54), mats.polishedBrassMat);
        strap.position.set(faceSign * 0.074, hy, 0.50);
        const strapTip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.020, 8), mats.burnishedGoldMat);
        strapTip.rotation.z = Math.PI * 0.5;
        strapTip.position.set(faceSign * 0.075, hy, 0.22);
        doorGroup.add(strap, strapTip);
        for (const rz of [0.64, 0.46, 0.28]) {
          const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mats.goldMat);
          rivet.position.set(faceSign * 0.086, hy, rz);
          doorGroup.add(rivet);
        }
      }
    }

    // Build 3 Carved Architectural Coffer Tiers on BOTH sides of each door leaf
    for (const faceSign of [-1, 1]) {
      const fx = faceSign * 0.044;

      // -- TIER 1 (Upper Panel: y in [2.235..3.00]) Aankhijhyal Peacock/Diamond Lattice & Cusped Archlet --
      const upperFrame = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.72, 1.14), mats.agedBronzeMat);
      upperFrame.position.set(fx, 2.62, 0);
      const upperInner = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.64, 1.06), darkRecessWoodMat);
      upperInner.position.set(fx + faceSign * 0.008, 2.62, 0);
      doorGroup.add(upperFrame, upperInner);

      // Stepped brass frame molding & cusped Torana archlet inside upper panel
      for (const bz of [-0.53, 0.53]) {
        const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.70, 0.034), mats.burnishedGoldMat);
        vTrim.position.set(fx + faceSign * 0.012, 2.62, bz);
        doorGroup.add(vTrim);
      }
      const upperArchlet = new THREE.Mesh(archletGeo, mats.goldMat);
      upperArchlet.rotation.y = faceSign * Math.PI * 0.5;
      upperArchlet.position.set(fx + faceSign * 0.022, 2.62, 0);
      doorGroup.add(upperArchlet);

      // Diagonal Newari lattice bars (offset slightly in X to prevent Z-fighting at crossings)
      for (let li = -2; li <= 2; li++) {
        const barA = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.64), mats.polishedBrassMat);
        barA.position.set(fx + faceSign * 0.016, 2.54, li * 0.18);
        barA.rotation.x = Math.PI * 0.25;
        const barB = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.64), mats.burnishedGoldMat);
        barB.position.set(fx + faceSign * 0.020, 2.54, li * 0.18);
        barB.rotation.x = -Math.PI * 0.25;
        doorGroup.add(barA, barB);
      }

      // -- TIER 2 (Middle Hero Panel: y in [1.135..2.085]) Surya-Chakra Medallion, Simha-Mukha Ring Knocker & Phul-Killa Studs --
      const midBack = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.90, 1.14), mats.agedBronzeMat);
      midBack.position.set(fx, 1.61, 0);
      const midCoffer = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.80, 1.04), sanctumRosewoodMat);
      midCoffer.position.set(fx + faceSign * 0.008, 1.61, 0);
      doorGroup.add(midBack, midCoffer);

      // 16-Petal Surya-Chakra Brass Medallion
      const chakraOuter = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 28), mats.burnishedGoldMat);
      chakraOuter.rotation.y = Math.PI * 0.5;
      chakraOuter.position.set(fx + faceSign * 0.024, 1.61, 0);
      const chakraDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.020, 24), mats.agedBronzeMat);
      chakraDisc.rotation.z = Math.PI * 0.5;
      chakraDisc.position.set(fx + faceSign * 0.016, 1.61, 0);
      doorGroup.add(chakraOuter, chakraDisc);

      for (let mp = 0; mp < 16; mp++) {
        const ma = (mp / 16) * Math.PI * 2;
        const mPetal = new THREE.Mesh(doorMedallionPetalGeo, mats.polishedBrassMat);
        mPetal.rotation.order = 'YXZ';
        mPetal.rotation.y = faceSign * Math.PI * 0.5;
        mPetal.rotation.z = ma;
        mPetal.position.set(fx + faceSign * 0.026, 1.61 + Math.cos(ma) * 0.145, Math.sin(ma) * 0.145);
        doorGroup.add(mPetal);
      }

      // Sculpted Simha-Mukha (Lion-Mask) Brass Escutcheon & Heavy Knock Ring
      const lionMask = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), mats.goldMat);
      lionMask.scale.set(0.65, 1.05, 0.95);
      lionMask.position.set(fx + faceSign * 0.042, 1.63, 0);
      const lionRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 10, 22), mats.polishedBrassMat);
      lionRing.rotation.y = Math.PI * 0.5;
      lionRing.rotation.z = faceSign * 0.12;
      lionRing.position.set(fx + faceSign * 0.072, 1.50, 0);
      doorGroup.add(lionMask, lionRing);

      // 8 Brass Phul-Killa Temple Studs framing Middle Panel Corners & Edges
      for (const py of [1.28, 1.61, 1.94]) {
        for (const pz of [-0.42, 0.42]) {
          const stud = new THREE.Mesh(phulKillaGeo, mats.polishedBrassMat);
          stud.rotation.z = -faceSign * Math.PI * 0.5;
          stud.position.set(fx + faceSign * 0.018, py, pz);
          doorGroup.add(stud);
        }
      }
      for (const pz of [-0.20, 0.20]) {
        for (const py of [1.28, 1.94]) {
          const stud = new THREE.Mesh(phulKillaGeo, mats.burnishedGoldMat);
          stud.rotation.z = -faceSign * Math.PI * 0.5;
          stud.scale.setScalar(0.78);
          stud.position.set(fx + faceSign * 0.018, py, pz);
          doorGroup.add(stud);
        }
      }

      // -- TIER 3 (Lower Panel: y in [0.32..0.985]) Coffered Diamond-Star Relief Plaque --
      const lowBack = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.62, 1.14), mats.agedBronzeMat);
      lowBack.position.set(fx, 0.65, 0);
      const lowCoffer = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 1.04), darkRecessWoodMat);
      lowCoffer.position.set(fx + faceSign * 0.008, 0.65, 0);
      const lowDiamond = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.32, 0.32), sanctumRosewoodMat);
      lowDiamond.rotation.x = Math.PI * 0.25;
      lowDiamond.position.set(fx + faceSign * 0.016, 0.65, 0);
      const lowCenterStud = new THREE.Mesh(phulKillaGeo, mats.goldMat);
      lowCenterStud.rotation.z = -faceSign * Math.PI * 0.5;
      lowCenterStud.position.set(fx + faceSign * 0.028, 0.65, 0);
      doorGroup.add(lowBack, lowCoffer, lowDiamond, lowCenterStud);
    }

    doorGroup.traverse((o) => {
      o.userData.nonCollidable = true;
    });
    portalGroup.add(doorGroup);
  }

  // Ornate Gilded Makara-Torana Tympanum seated cleanly below portico soffit beams (top <= 4.10m)
  const toranaLintel = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.30, 0.58), sanctumRosewoodMat);
  toranaLintel.position.set(0, 3.38, 0.68);
  toranaLintel.userData.nonCollidable = true;
  const toranaLintelGold = new THREE.Mesh(new THREE.BoxGeometry(5.18, 0.06, 0.62), mats.burnishedGoldMat);
  toranaLintelGold.position.set(0, 3.24, 0.68);
  toranaLintelGold.userData.nonCollidable = true;
  const toranaGeo = createCuspedArchSpandrelGeo(4.85, 0.92, 4.05, 0.68, 0.22);
  const toranaArch = new THREE.Mesh(toranaGeo, mats.goldMat);
  toranaArch.position.set(0, 2.86, 0.80);
  toranaArch.userData.nonCollidable = true;
  const toranaCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 16), mats.burnishedGoldMat);
  toranaCrest.position.set(0, 3.64, 0.92);
  toranaCrest.userData.nonCollidable = true;
  const toranaGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 1), mats.crimsonGateMat);
  toranaGem.position.set(0, 3.64, 1.06);
  toranaGem.userData.nonCollidable = true;
  portalGroup.add(doorLintel, threshold, toranaLintel, toranaLintelGold, toranaArch, toranaCrest, toranaGem);
  rotundaWallGroup.add(portalGroup);

  rotundaGroup.add(rotundaWallGroup);
  cameraOccluders.push(rotundaWallGroup);

  // -------------------------------------------------------------------------
  // 3. EMERALD-GREEN SLOPED-ROOF MANDAPA PORTICO (SEATED CLEANLY BELOW SOUTH BALCONY)
  // -------------------------------------------------------------------------
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(0, 0, c.rotundaOuterR + 1.9);

  // Offset 6mm below sanctumFloor (-0.120 vs -0.126) & shifted south to avoid Z-fighting at threshold
  const porticoFloor = new THREE.Mesh(
    new THREE.BoxGeometry(c.porticoHalfX * 2, 0.24, 4.75),
    mats.garbhagrihaFloorMat,
  );
  porticoFloor.position.set(0, c.garbhagrihaY - 0.127, 0.18);
  porticoFloor.receiveShadow = true;
  porticoFloor.userData.nonCollidable = true;
  porticoGroup.add(porticoFloor);

  // Stepped Approach Stairs & Scrolled Cheek-Walls with Brass Kalash Urns
  for (let s = 0; s < 2; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(c.porticoHalfX * 1.92, 0.11, 0.55),
      mats.dressedGraniteMat,
    );
    step.position.set(0, c.plazaY + 0.055 + s * 0.095, 2.55 - s * 0.45);
    step.receiveShadow = true;
    step.userData.nonCollidable = true;
    porticoGroup.add(step);
  }
  for (const sx of [-4.55, 4.55]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.95), mats.whitePlasterMat);
    cheek.position.set(sx, c.plazaY + 0.36, 2.38);
    const urn = createTurnedKalashUrn(mats.copperMat, 0.62);
    urn.position.set(sx, c.plazaY + 0.72, 2.42);
    urn.userData.nonCollidable = true;
    porticoGroup.add(cheek, urn);
  }

  // 4 Sculpted Heritage Columns (exact positions [-4.35, -2.55, 2.55, 4.35] at z = 1.75)
  // Top reaches y = 0.88 + 3.28 = 4.16m -> seats cleanly beneath lowered porticoSoffit (y = 4.32m), keeping balcony clear!
  const colPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.32),
    new THREE.Vector2(0.305, 1.55),
    new THREE.Vector2(0.345, 1.64),
    new THREE.Vector2(0.275, 2.86),
    new THREE.Vector2(0.36, 3.06),
    new THREE.Vector2(0.46, 3.20),
    new THREE.Vector2(0.46, 3.28),
    new THREE.Vector2(0.001, 3.28),
  ];
  const colShaftGeo = new THREE.LatheGeometry(colPts, 32);
  weldLatheSeamNormals(colShaftGeo, 32);

  const rawColRadius = (localY: number): number => {
    if (localY < 0.32) return THREE.MathUtils.lerp(0.36, 0.34, Math.max(0, localY) / 0.32);
    if (localY < 1.55) return THREE.MathUtils.lerp(0.34, 0.305, (localY - 0.32) / 1.23);
    if (localY < 1.64) return THREE.MathUtils.lerp(0.305, 0.345, (localY - 1.55) / 0.09);
    return THREE.MathUtils.lerp(0.345, 0.275, Math.min(1, (localY - 1.64) / 1.22));
  };
  const colSnakeRadiusAtT = (t: number): number => {
    const localY = THREE.MathUtils.lerp(0.24, 2.62, t);
    return Math.max(
      rawColRadius(localY - 0.048),
      rawColRadius(localY),
      rawColRadius(localY + 0.048),
    );
  };

  for (const px of [-4.35, -2.55, 2.55, 4.35]) {
    const colBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.52, 0.40, 8),
      mats.dachiAppaBrickMat,
    );
    colBase.position.set(px, c.garbhagrihaY + 0.20, 1.75);
    const colShaft = new THREE.Mesh(colShaftGeo, mats.whitePlasterMat);
    colShaft.position.set(px, c.garbhagrihaY + 0.40, 1.75);
    colShaft.castShadow = true;

    const abacusCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), mats.warmSandstoneTrimMat);
    abacusCap.position.set(px, c.garbhagrihaY + 3.74, 1.75);

    // Tapered Helical Vasuki Serpent hugging outside shaft profile + sculpted 3D Cobra Hood facing +Z
    const porticoCobraMats = getPumdikotCobraRealisticMaterials(mats);
    const snakeCoil = createHelicalSerpentCoil(
      colSnakeRadiusAtT,
      c.garbhagrihaY + 0.64,
      c.garbhagrihaY + 3.02,
      2.5,
      0.044,
      mats.goldMat,
      mats.blackBasaltMat,
      mats.crimsonGateMat,
      Math.PI,
      porticoCobraMats,
    );
    snakeCoil.position.set(px, 0, 1.75);
    snakeCoil.traverse((o) => {
      o.userData.nonCollidable = true;
    });

    const garlandRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.055, 10, 24),
      mats.marigoldMat,
    );
    garlandRing.rotation.x = Math.PI * 0.5;
    garlandRing.position.set(px, c.garbhagrihaY + 3.42, 1.75);
    garlandRing.userData.nonCollidable = true;

    porticoGroup.add(colBase, colShaft, abacusCap, snakeCoil, garlandRing);
    cameraOccluders.push(colBase, colShaft);
  }

  // Pitched Emerald-Green Tiled Portico Roof tucked strictly below South Balcony (max Z = -6.42 < balconyMaxZ -6.72, ridge Y = 5.72 < 6.25)
  const porticoRoofCenterZ = 0.42;
  const porticoRoofDepth = 4.65;
  const eaveY = 4.50;
  const eaveBand = new THREE.Mesh(
    new THREE.BoxGeometry(10.3, 0.24, porticoRoofDepth),
    mats.emeraldRoofMat,
  );
  eaveBand.position.set(0, eaveY, porticoRoofCenterZ);
  cameraOccluders.push(eaveBand);
  const eaveGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(10.46, 0.11, porticoRoofDepth + 0.14),
    mats.goldMat,
  );
  eaveGoldTrim.position.set(0, eaveY - 0.14, porticoRoofCenterZ);
  eaveGoldTrim.userData.nonCollidable = true;

  // Sloped Left & Right Tiled Roof Planes
  const halfSpan = 5.15;
  const roofRise = 1.18;
  const slopeLen = Math.hypot(halfSpan, roofRise);
  const slopeAng = Math.atan2(roofRise, halfSpan);
  for (const sx of [-1, 1]) {
    const slope = new THREE.Mesh(
      createUvScaledBox(slopeLen, 0.16, porticoRoofDepth + 0.10, 0.3),
      mats.emeraldRoofMat,
    );
    slope.position.set(sx * (halfSpan * 0.5), eaveY + 0.08 + roofRise * 0.5, porticoRoofCenterZ);
    slope.rotation.z = -sx * slopeAng;
    slope.castShadow = true;
    cameraOccluders.push(slope);
    porticoGroup.add(slope);

    // Golden Gable Bargeboard & Hanging Kinkini Corner Bells
    const barge = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.16, 0.12, 0.22),
      mats.goldMat,
    );
    barge.position.set(sx * (halfSpan * 0.5), eaveY + 0.10 + roofRise * 0.5, porticoRoofCenterZ + porticoRoofDepth * 0.5 + 0.06);
    barge.rotation.z = -sx * slopeAng;
    barge.userData.nonCollidable = true;
    porticoGroup.add(barge);

    for (const bz of [porticoRoofCenterZ - 2.15, porticoRoofCenterZ + 2.15]) {
      const miniBell = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 12), mats.polishedBrassMat);
      miniBell.position.set(sx * 5.05, eaveY - 0.26, bz);
      miniBell.userData.nonCollidable = true;
      porticoGroup.add(miniBell);
    }
  }

  // Golden Ridge Crest & 3 Gajur Spire Finials (max tip ~ 6.18m < upperTerraceY 6.25m!)
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, porticoRoofDepth + 0.22), mats.goldMat);
  ridgeBeam.position.set(0, eaveY + 0.16 + roofRise, porticoRoofCenterZ);
  ridgeBeam.userData.nonCollidable = true;
  porticoGroup.add(ridgeBeam);
  for (const gz of [porticoRoofCenterZ - 1.65, porticoRoofCenterZ, porticoRoofCenterZ + 1.65]) {
    const gajur = createTurnedKalashUrn(mats.burnishedGoldMat, 0.38);
    gajur.position.set(0, eaveY + 0.26 + roofRise, gz);
    gajur.userData.nonCollidable = true;
    porticoGroup.add(gajur);
  }

  // Carved Timber Coffered Portico Ceiling + Hanging Sanctuary Bell & Twin Brass Filigree Lanterns
  const porticoSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(9.9, 0.06, porticoRoofDepth - 0.15),
    mats.carvedTimberMat,
  );
  porticoSoffit.position.set(0, eaveY - 0.20, porticoRoofCenterZ);
  cameraOccluders.push(porticoSoffit);
  for (const rx of [-3.4, -1.7, 0, 1.7, 3.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, porticoRoofDepth - 0.20), mats.carvedTimberMat);
    beam.position.set(rx, eaveY - 0.27, porticoRoofCenterZ);
    beam.userData.nonCollidable = true;
    porticoGroup.add(beam);
  }

  const porticoBell = createHangingBronzeBellFn(mats, 0.78);
  porticoBell.position.set(0, eaveY - 0.32, 0.55);
  templeBells.push(porticoBell);
  porticoGroup.add(porticoBell);

  for (const lx of [-2.85, 2.85]) {
    const lantern = new THREE.Group();
    lantern.position.set(lx, eaveY - 0.28, 0.75);
    for (let c = 0; c < 3; c++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12), mats.polishedBrassMat);
      link.position.y = -0.04 - c * 0.045;
      link.rotation.y = (c % 2) * (Math.PI * 0.5);
      lantern.add(link);
    }
    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.065, 0.055, 12), mats.burnishedGoldMat);
    cupola.position.y = -0.18;
    const hood = new THREE.Mesh(
      createSquareConcavePagodaCapGeo(0.22, 0.10, 0.075, 0.025, 4),
      mats.polishedBrassMat,
    );
    hood.position.y = -0.275;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.22, 12), mats.warmLampMat);
    glass.position.y = -0.39;
    const innerFlame = new THREE.Mesh(templeFlameGeo, mats.warmLampMat);
    innerFlame.scale.set(0.85, 1.15, 0.85);
    innerFlame.position.y = -0.44;
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.032, 0.055, 12), mats.burnishedGoldMat);
    dish.position.y = -0.52;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.burnishedGoldMat);
    finial.scale.set(0.85, 1.35, 0.85);
    finial.position.y = -0.565;
    lantern.add(cupola, hood, glass, innerFlame, dish, finial);
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 6), mats.wroughtIronMat);
      strut.position.set(Math.cos(sa) * 0.115, -0.39, Math.sin(sa) * 0.115);
      lantern.add(strut);
    }
    lantern.traverse((o) => {
      o.userData.nonCollidable = true;
    });
    porticoGroup.add(lantern);
  }

  // Pediment Gable Tympanum + Framed Radiant Om Plaque (sized strictly inside lowered gable slopes!)
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-4.85, 0);
  pedimentShape.lineTo(4.85, 0);
  pedimentShape.lineTo(0, 1.12);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.42, bevelEnabled: false });
  const pedimentMesh = new THREE.Mesh(pedimentGeo, mats.emeraldRoofMat);
  pedimentMesh.position.set(0, eaveY + 0.10, porticoRoofCenterZ + porticoRoofDepth * 0.5 - 0.28);
  cameraOccluders.push(pedimentMesh);

  const gableCornice = new THREE.Mesh(new THREE.BoxGeometry(9.86, 0.12, 0.22), mats.goldMat);
  gableCornice.position.set(0, eaveY + 0.08, porticoRoofCenterZ + porticoRoofDepth * 0.5 + 0.12);
  gableCornice.userData.nonCollidable = true;

  const omFrame = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.72, 0.12), mats.goldMat);
  omFrame.position.set(0, eaveY + 0.48, porticoRoofCenterZ + porticoRoofDepth * 0.5 + 0.14);
  omFrame.userData.nonCollidable = true;
  const omPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.56), mats.omPedimentMat);
  omPanel.position.set(0, eaveY + 0.48, porticoRoofCenterZ + porticoRoofDepth * 0.5 + 0.22);
  omPanel.userData.nonCollidable = true;

  const gablePeakCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), mats.burnishedGoldMat);
  gablePeakCrest.scale.set(1.15, 1.15, 0.45);
  gablePeakCrest.position.set(0, eaveY + 1.04, porticoRoofCenterZ + porticoRoofDepth * 0.5 + 0.16);
  gablePeakCrest.userData.nonCollidable = true;

  porticoGroup.add(
    eaveBand,
    eaveGoldTrim,
    porticoSoffit,
    pedimentMesh,
    gableCornice,
    omFrame,
    omPanel,
    gablePeakCrest,
  );
  rotundaGroup.add(porticoGroup);

  const porticoHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 4.8, 4.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  porticoHitTarget.position.set(0, c.garbhagrihaY + 2.4, c.rotundaOuterR + 1.5);
  porticoHitTarget.layers.set(2);
  porticoHitTarget.userData.noMerge = true;
  porticoHitTarget.userData.nonCollidable = true;
  rotundaGroup.add(porticoHitTarget);

  // Subtle warm portico welcome PointLight
  const porticoLight = new THREE.PointLight(0xffcb78, 1.8, 14, 1.4);
  porticoLight.position.set(0, c.upperTerraceY - 1.5, c.rotundaOuterR + 2.4);
  porticoLight.userData.intensityScale = 1.25;
  rotundaGroup.add(porticoLight);
  beaconLights.push(porticoLight);

  return { rotundaGroup, porticoHitTarget, startA, endA };
}

export function buildPumdikotInnerSanctum(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  startA: number,
  endA: number,
  templeBells: THREE.Group[],
  beaconLights: THREE.PointLight[],
  animatedNodes: THREE.Object3D[],
  createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): { sanctumGroup: THREE.Group; innerLingamHitTarget: THREE.Mesh; triggerInnerOffering: () => void } {
  const sanctumGroup = new THREE.Group();

  // Cached vertex-colored botanical flora material for marigold/jasmine/rose offerings
  const floraVertexMat = getCachedMaterial(mats, 'pumdikot-sanctum-flora-vertex-v1', () =>
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.54,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  // -------------------------------------------------------------------------
  // 1. CARVED DARK-TIMBER COFFERED CEILING & CENTRAL 16-PETAL LOTUS MANDALA
  // Strictly below upperDeck underside (5.83m) so zero terrace tiles poke through!
  // -------------------------------------------------------------------------
  const ceilingDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(c.rotundaInnerR + 0.14, c.rotundaInnerR + 0.14, 0.05, 48),
    mats.carvedTimberMat,
  );
  ceilingDeck.position.y = c.upperTerraceY - 0.455; // 5.77..5.82m
  sanctumGroup.add(ceilingDeck);

  const rafterSpan = c.rotundaInnerR - 2.15;
  const rafterMidR = 2.08 + rafterSpan * 0.5;
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2;
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, rafterSpan),
      mats.carvedTimberMat,
    );
    rafter.position.set(Math.sin(a) * rafterMidR, c.upperTerraceY - 0.54, Math.cos(a) * rafterMidR);
    rafter.rotation.y = a;

    const rafterFillet = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.022, rafterSpan - 0.10),
      mats.burnishedGoldMat,
    );
    rafterFillet.position.set(Math.sin(a) * rafterMidR, c.upperTerraceY - 0.615, Math.cos(a) * rafterMidR);
    rafterFillet.rotation.y = a;
    sanctumGroup.add(rafter, rafterFillet);

    // Sculpted ceiling bay rosette medallions between rafters
    const bayA = ((r + 0.5) / 16) * Math.PI * 2;
    const bayCenter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 0.045, 16),
      mats.agedBronzeMat,
    );
    bayCenter.position.set(Math.sin(bayA) * 6.85, c.upperTerraceY - 0.50, Math.cos(bayA) * 6.85);
    const bayBoss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mats.burnishedGoldMat);
    bayBoss.scale.set(1.0, 0.55, 1.0);
    bayBoss.position.set(Math.sin(bayA) * 6.85, c.upperTerraceY - 0.535, Math.cos(bayA) * 6.85);
    sanctumGroup.add(bayCenter, bayBoss);
  }

  for (const [ringR, tubeR, yOff, ringMat] of [
    [2.08, 0.12, -0.53, mats.carvedTimberMat],
    [1.94, 0.045, -0.56, mats.burnishedGoldMat],
    [5.25, 0.14, -0.53, mats.carvedTimberMat],
    [5.25, 0.036, -0.61, mats.goldMat],
    [8.40, 0.15, -0.53, mats.carvedTimberMat],
    [11.18, 0.16, -0.52, mats.carvedTimberMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(ringR, tubeR, 10, 48), ringMat);
    cRing.rotation.x = Math.PI * 0.5;
    cRing.position.y = c.upperTerraceY + yOff;
    sanctumGroup.add(cRing);
  }

  // Central Carved Lotus Mandala Cupola Medallion (replaces flat cone ceilingLotus)
  const cupolaBack = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 1.94, 0.04, 48),
    mats.agedBronzeMat,
  );
  cupolaBack.position.y = c.upperTerraceY - 0.51;
  sanctumGroup.add(cupolaBack);

  const ceilingBeadGeo = new THREE.SphereGeometry(0.035, 8, 6);
  for (let b = 0; b < 24; b++) {
    const ba = (b / 24) * Math.PI * 2;
    const bead = new THREE.Mesh(ceilingBeadGeo, mats.burnishedGoldMat);
    bead.position.set(Math.sin(ba) * 1.94, c.upperTerraceY - 0.59, Math.cos(ba) * 1.94);
    sanctumGroup.add(bead);
  }

  const outerMandalaPetalGeo = createSculptedLotusPetalGeo(0.24, 0.90, 0.045);
  for (let p = 0; p < 16; p++) {
    const pa = (p / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(
      outerMandalaPetalGeo,
      p % 2 === 0 ? mats.burnishedGoldMat : mats.polishedBrassMat,
    );
    petal.position.set(Math.sin(pa) * 0.68, c.upperTerraceY - 0.535, Math.cos(pa) * 0.68);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = pa;
    petal.rotation.x = Math.PI * 0.5 + 0.08;
    sanctumGroup.add(petal);
  }

  const innerMandalaPetalGeo = createSculptedLotusPetalGeo(0.16, 0.50, 0.034);
  for (let p = 0; p < 8; p++) {
    const pa = ((p + 0.5) / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(innerMandalaPetalGeo, mats.burnishedGoldMat);
    petal.position.set(Math.sin(pa) * 0.34, c.upperTerraceY - 0.565, Math.cos(pa) * 0.34);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = pa;
    petal.rotation.x = Math.PI * 0.5 + 0.14;
    sanctumGroup.add(petal);
  }

  const ceilingBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.24, 0.11, 24),
    mats.agedBronzeMat,
  );
  ceilingBoss.position.y = c.upperTerraceY - 0.58;
  const ceilingBossRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.44, 0.022, 8, 32),
    mats.burnishedGoldMat,
  );
  ceilingBossRim.rotation.x = Math.PI * 0.5;
  ceilingBossRim.position.y = c.upperTerraceY - 0.62;
  const ceilingBossDrop = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10),
    mats.burnishedGoldMat,
  );
  ceilingBossDrop.scale.set(1.0, 0.85, 1.0);
  ceilingBossDrop.position.y = c.upperTerraceY - 0.65;
  sanctumGroup.add(ceilingBoss, ceilingBossRim, ceilingBossDrop);

  // -------------------------------------------------------------------------
  // 2. INTERIOR WALL DADO, 9 FLUTED MARBLE PILASTERS, GILDED MURAL ALCOVES & FLOOR MANDALA
  // -------------------------------------------------------------------------
  const wallArcSegs = 28;
  const wallArcStep = (endA - startA) / wallArcSegs;
  const innerDadoR = c.rotundaInnerR - 0.04;
  for (let i = 0; i < wallArcSegs; i++) {
    const a = startA + (i + 0.5) * wallArcStep;
    const segLen = 2 * innerDadoR * Math.sin(wallArcStep * 0.5) + 0.12;
    const dadoBase = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.62, 0.20),
      mats.dressedGraniteMat,
    );
    dadoBase.position.set(Math.sin(a) * innerDadoR, c.garbhagrihaY + 0.31, Math.cos(a) * innerDadoR);
    dadoBase.rotation.y = a;

    const dadoCap = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.10, 0.24),
      mats.warmSandstoneTrimMat,
    );
    dadoCap.position.set(Math.sin(a) * innerDadoR, c.garbhagrihaY + 0.66, Math.cos(a) * innerDadoR);
    dadoCap.rotation.y = a;

    const upperFrieze = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.22, 0.22),
      mats.carvedTimberMat,
    );
    upperFrieze.position.set(Math.sin(a) * innerDadoR, c.upperTerraceY - 0.56, Math.cos(a) * innerDadoR);
    upperFrieze.rotation.y = a;

    const friezeGold = new THREE.Mesh(
      new THREE.BoxGeometry(segLen, 0.05, 0.24),
      mats.goldMat,
    );
    friezeGold.position.set(Math.sin(a) * innerDadoR, c.upperTerraceY - 0.68, Math.cos(a) * innerDadoR);
    friezeGold.rotation.y = a;
    sanctumGroup.add(dadoBase, dadoCap, upperFrieze, friezeGold);
  }

  // 9 Fluted White-Marble & Gold Pilasters dividing the 8 mural bays
  const pilasterCount = 9;
  for (let p = 0; p < pilasterCount; p++) {
    const a = startA + 0.16 + (p / (pilasterCount - 1)) * (endA - startA - 0.32);
    const pr = c.rotundaInnerR - 0.14;
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.32), mats.dressedGraniteMat);
    pBase.position.set(Math.sin(a) * pr, c.garbhagrihaY + 0.36, Math.cos(a) * pr);
    pBase.rotation.y = a;

    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.18, 0.24), mats.warmSandstoneTrimMat);
    pShaft.position.set(Math.sin(a) * pr, c.garbhagrihaY + 2.81, Math.cos(a) * pr);
    pShaft.rotation.y = a;

    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.34), mats.goldMat);
    pCap.position.set(Math.sin(a) * pr, c.garbhagrihaY + 5.02, Math.cos(a) * pr);
    pCap.rotation.y = a;
    sanctumGroup.add(pBase, pShaft, pCap);
  }

  // 8 Framed Ultra-Detailed Sacred Himalayan Murals with Symmetrical Gilded Torana Pediments & Brass Sconces
  const sconceFlames: THREE.Object3D[] = [];
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-1.38, 0);
  pedimentShape.quadraticCurveTo(-0.72, 0.08, -0.36, 0.28);
  pedimentShape.quadraticCurveTo(-0.14, 0.42, 0, 0.50);
  pedimentShape.quadraticCurveTo(0.14, 0.42, 0.36, 0.28);
  pedimentShape.quadraticCurveTo(0.72, 0.08, 1.38, 0);
  pedimentShape.closePath();
  const paintingPedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  paintingPedimentGeo.translate(0, 0, -0.0375);

  const cornerLotusGeo = createSculptedLotusPetalGeo(0.068, 0.042, 0.014);
  const muralGalleryMat = getCachedMaterial(mats, 'pumdikot:sanctumGalleryFrameWood', () =>
    new THREE.MeshStandardMaterial({
      normalMap: mats.carvedTimberMat.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      color: 0x5c2e16,
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  for (let i = 0; i < 8; i++) {
    const a = startA + 0.42 + (i / 7) * (endA - startA - 0.84);
    const rx = Math.sin(a) * (c.rotundaInnerR - 0.13);
    const rz = Math.cos(a) * (c.rotundaInnerR - 0.13);

    // Local frame group with +Z pointing strictly inward toward sanctum center
    const paintingGroup = new THREE.Group();
    paintingGroup.position.set(rx, c.garbhagrihaY + 2.65, rz);
    paintingGroup.rotation.y = a + Math.PI;

    // Backing panel
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(2.74, 2.08, 0.04), mats.agedBronzeMat);
    backBoard.position.z = 0.02;
    paintingGroup.add(backBoard);

    // 4 Carved Rosewood Outer Frame Moldings (no coplanar overlapping boxes!)
    for (const [fx, fy, fw, fh] of [
      [0, 1.07, 2.98, 0.16],
      [0, -1.07, 2.98, 0.16],
      [-1.41, 0, 0.16, 1.98],
      [1.41, 0, 0.16, 1.98],
    ] as Array<[number, number, number, number]>) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.11), muralGalleryMat);
      rail.position.set(fx, fy, 0.06);
      paintingGroup.add(rail);
    }

    // 4 Recessed Burnished Gold Inner Fillet Bars
    for (const [gx, gy, gw, gh] of [
      [0, 0.96, 2.66, 0.065],
      [0, -0.96, 2.66, 0.065],
      [-1.295, 0, 0.065, 1.855],
      [1.295, 0, 0.065, 1.855],
    ] as Array<[number, number, number, number]>) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.075), mats.burnishedGoldMat);
      bezel.position.set(gx, gy, 0.08);
      paintingGroup.add(bezel);
    }

    // 4 Corner Gilded Lotus Rosettes
    for (const [cx, cy] of [
      [-1.38, 1.05],
      [1.38, 1.05],
      [-1.38, -1.05],
      [1.38, -1.05],
    ]) {
      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.036, 14), mats.goldMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(cx, cy, 0.118);
      const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.crimsonGateMat);
      centerGem.scale.set(1, 1, 0.55);
      centerGem.position.set(cx, cy, 0.136);
      paintingGroup.add(rosette, centerGem);
    }

    // Symmetrical Carved Newari Makara-Torana Crown Arch + Golden Kalash Crest (zero cone skewing!)
    const pedimentArch = new THREE.Mesh(paintingPedimentGeo, mats.burnishedGoldMat);
    pedimentArch.position.set(0, 1.15, 0.08);
    const pedimentCrest = createTurnedKalashUrn(mats.goldMat, 0.24);
    pedimentCrest.position.set(0, 1.56, 0.09);
    const pedimentLeftCurl = new THREE.Mesh(cornerLotusGeo, mats.goldMat);
    pedimentLeftCurl.rotation.z = 0.65;
    pedimentLeftCurl.position.set(-0.34, 1.38, 0.11);
    const pedimentRightCurl = new THREE.Mesh(cornerLotusGeo, mats.goldMat);
    pedimentRightCurl.rotation.z = -0.65;
    pedimentRightCurl.position.set(0.34, 1.38, 0.11);
    paintingGroup.add(pedimentArch, pedimentCrest, pedimentLeftCurl, pedimentRightCurl);

    // High-Res 1024x768 Sacred Painting Canvas seated cleanly in front of backBoard
    const muralMat = mats.kailashMuralMats[i % mats.kailashMuralMats.length];
    const mural = new THREE.Mesh(new THREE.PlaneGeometry(2.52, 1.86), muralMat);
    mural.position.set(0, 0, 0.072);
    paintingGroup.add(mural);
    sanctumGroup.add(paintingGroup);

    // Sculpted Curved Brass Bracket Sconce with Multi-Layer Padma-Diyo Lamp
    const wallPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), mats.burnishedGoldMat);
    wallPlate.rotation.x = Math.PI * 0.5;
    wallPlate.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.14),
      c.garbhagrihaY + 1.24,
      Math.cos(a) * (c.rotundaInnerR - 0.14),
    );
    wallPlate.rotation.y = a;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.06, -0.18),
      new THREE.Vector3(0, 0.04, -0.34),
    ]);
    const sconceArm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.024, 8, false), mats.polishedBrassMat);
    sconceArm.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.16),
      c.garbhagrihaY + 1.24,
      Math.cos(a) * (c.rotundaInnerR - 0.16),
    );
    sconceArm.rotation.y = a;

    const sconceSaucer = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.032, 20), mats.polishedBrassMat);
    sconceSaucer.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.50),
      c.garbhagrihaY + 1.265,
      Math.cos(a) * (c.rotundaInnerR - 0.50),
    );

    const sconceDiya = createBrassLotusDiya(mats, undefined, 1.65);
    sconceDiya.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.50),
      c.garbhagrihaY + 1.281,
      Math.cos(a) * (c.rotundaInnerR - 0.50),
    );
    sconceDiya.rotation.y = a + Math.PI;
    const flamePivot = sconceDiya.userData.flamePivot as THREE.Object3D | undefined;
    if (flamePivot) {
      flamePivot.traverse((fm) => {
        fm.userData.noMerge = true;
      });
      sconceFlames.push(flamePivot);
    }
    sanctumGroup.add(wallPlate, sconceArm, sconceSaucer, sconceDiya);

    // Ornate Brass Wall-Side Ritual Kalash / Incense Urn tucked inside wall collision zone (r = 10.98m > 10.88m walkable limit)
    if (i % 2 === 1) {
      const urn = createTurnedKalashUrn(mats.agedBronzeMat, 0.72);
      urn.position.set(
        Math.sin(a) * (c.rotundaInnerR - 0.42),
        c.garbhagrihaY + 0.02,
        Math.cos(a) * (c.rotundaInnerR - 0.42),
      );
      const urnCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 8, 20), mats.goldMat);
      urnCollar.rotation.x = Math.PI * 0.5;
      urnCollar.position.set(urn.position.x, c.garbhagrihaY + 0.28, urn.position.z);
      sanctumGroup.add(urn, urnCollar);
    }
  }

  // Non-Overlapping 16-Petal Floor Lotus Mandala Inlay & Crimson-Gold Ceremonial Runner Carpet
  const floorPetalGeo = createSculptedLotusPetalGeo(0.56, 0.28, 0.010);
  for (const [mRin, mRout, mMat] of [
    [2.20, 2.30, mats.polishedBrassMat],
    [2.86, 2.95, mats.polishedBrassMat],
  ] as Array<[number, number, THREE.Material]>) {
    const mandalaFrame = new THREE.Mesh(new THREE.RingGeometry(mRin, mRout, 48), mMat);
    mandalaFrame.rotation.x = -Math.PI * 0.5;
    mandalaFrame.position.y = c.garbhagrihaY + 0.008;
    sanctumGroup.add(mandalaFrame);
  }
  for (let fp = 0; fp < 16; fp++) {
    const fa = (fp / 16) * Math.PI * 2;
    const fPetal = new THREE.Mesh(
      floorPetalGeo,
      fp % 2 === 0 ? mats.burnishedGoldMat : mats.blushRotundaMat,
    );
    fPetal.position.set(Math.sin(fa) * 2.30, c.garbhagrihaY + 0.014, Math.cos(fa) * 2.30);
    fPetal.rotation.order = 'YXZ';
    fPetal.rotation.y = fa;
    fPetal.rotation.x = Math.PI * 0.5;
    sanctumGroup.add(fPetal);
  }

  // Terminate runner carpet strictly outside outer lotus mandala ring (z = 2.98 .. 11.82)
  const runnerLen = 8.84;
  const runnerCenterZ = 2.98 + runnerLen * 0.5;
  const runnerCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.018, runnerLen),
    mats.crimsonGateMat,
  );
  runnerCarpet.position.set(0, c.garbhagrihaY + 0.015, runnerCenterZ);
  for (const sx of [-1.10, 1.10]) {
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.022, runnerLen),
      mats.goldMat,
    );
    border.position.set(sx, c.garbhagrihaY + 0.017, runnerCenterZ);
    sanctumGroup.add(border);
  }
  sanctumGroup.add(runnerCarpet);

  // -------------------------------------------------------------------------
  // 3. MULTI-TIER OCTAGONAL ALTAR, LOTUS YONI-PEETH, GOMUKHA JALAHARI & COPPER KUND
  // -------------------------------------------------------------------------
  const altarPlinthLower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.62, 0.18, 8),
    mats.dressedGraniteMat,
  );
  altarPlinthLower.position.y = c.garbhagrihaY + 0.09;
  const altarPlinthUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(1.26, 1.38, 0.32, 8),
    mats.garbhagrihaFloorMat,
  );
  altarPlinthUpper.position.y = c.garbhagrihaY + 0.34;
  const altarPlinthGoldBand = new THREE.Mesh(
    new THREE.CylinderGeometry(1.30, 1.30, 0.045, 8),
    mats.goldMat,
  );
  altarPlinthGoldBand.position.y = c.garbhagrihaY + 0.49;
  sanctumGroup.add(altarPlinthLower, altarPlinthUpper, altarPlinthGoldBand);

  const plinthBossGeo = new THREE.OctahedronGeometry(0.055, 0);
  plinthBossGeo.scale(1.0, 1.0, 0.45);
  for (let pb = 0; pb < 8; pb++) {
    const pa = ((pb + 0.5) / 8) * Math.PI * 2;
    const boss = new THREE.Mesh(plinthBossGeo, mats.burnishedGoldMat);
    boss.position.set(Math.sin(pa) * 1.24, c.garbhagrihaY + 0.34, Math.cos(pa) * 1.24);
    boss.rotation.y = pa;
    sanctumGroup.add(boss);
  }

  const yoniPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.08, 0.0),
    new THREE.Vector2(0.96, 0.14),
    new THREE.Vector2(0.80, 0.25),
    new THREE.Vector2(0.94, 0.39),
    new THREE.Vector2(0.80, 0.41),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const yoniGeo = new THREE.LatheGeometry(yoniPts, 36);
  weldLatheSeamNormals(yoniGeo, 36);
  const brassYoni = new THREE.Mesh(yoniGeo, mats.polishedBrassMat);
  brassYoni.position.y = c.garbhagrihaY + 0.50;

  const yoniPetalGeo = createSculptedLotusPetalGeo(0.14, 0.26, 0.028);
  for (let yp = 0; yp < 20; yp++) {
    const ya = (yp / 20) * Math.PI * 2;
    const yPetal = new THREE.Mesh(yoniPetalGeo, mats.burnishedGoldMat);
    yPetal.position.set(Math.sin(ya) * 0.88, c.garbhagrihaY + 0.62, Math.cos(ya) * 0.88);
    yPetal.rotation.order = 'YXZ';
    yPetal.rotation.y = ya;
    yPetal.rotation.x = 0.68;
    sanctumGroup.add(yPetal);
  }

  // Abhisheka Holy Water Pool inside Yoni Basin
  const yoniWaterPool = new THREE.Mesh(
    createMilkPoolMeniscusGeometry(0.76),
    mats.sphatikCrystalMat,
  );
  yoniWaterPool.position.y = c.garbhagrihaY + 0.86;
  sanctumGroup.add(yoniWaterPool);

  // Fluted Northward Soma-Sutra Jalahari Spout + Flowing Water Stream + Hammered Copper Kund
  const spoutBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.78), mats.agedBronzeMat);
  spoutBase.position.set(0, c.garbhagrihaY + 0.76, -1.12);
  sanctumGroup.add(spoutBase);
  for (const sx of [-0.14, 0.14]) {
    const spoutRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.82), mats.burnishedGoldMat);
    spoutRail.position.set(sx, c.garbhagrihaY + 0.82, -1.13);
    sanctumGroup.add(spoutRail);
  }
  const spoutLip = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 0.14, 14), mats.burnishedGoldMat);
  spoutLip.rotation.x = Math.PI * 0.5;
  spoutLip.position.set(0, c.garbhagrihaY + 0.78, -1.52);
  sanctumGroup.add(spoutLip);

  const kundPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.28, 0.14),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.30, 0.28),
    new THREE.Vector2(0.25, 0.28),
    new THREE.Vector2(0.23, 0.14),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.001, 0.04),
  ];
  const kundGeo = new THREE.LatheGeometry(kundPts, 28);
  weldLatheSeamNormals(kundGeo, 28);
  const copperKund = new THREE.Mesh(kundGeo, mats.copperMat);
  copperKund.position.set(0, c.garbhagrihaY + 0.01, -1.72);
  const kundWater = new THREE.Mesh(
    createMilkPoolMeniscusGeometry(0.235),
    mats.sphatikCrystalMat,
  );
  kundWater.position.set(0, c.garbhagrihaY + 0.23, -1.72);
  const kundStreamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, c.garbhagrihaY + 0.78, -1.52),
    new THREE.Vector3(0, c.garbhagrihaY + 0.68, -1.66),
    new THREE.Vector3(0, c.garbhagrihaY + 0.22, -1.72),
  ]);
  const kundStream = new THREE.Mesh(
    new THREE.TubeGeometry(kundStreamCurve, 14, 0.022, 8, false),
    mats.sphatikCrystalMat,
  );
  const kundSplash = new THREE.Mesh(createSplashCrownGeometry(), mats.sphatikCrystalMat);
  kundSplash.scale.setScalar(1.3);
  kundSplash.position.set(0, c.garbhagrihaY + 0.235, -1.72);
  sanctumGroup.add(copperKund, kundWater, kundStream, kundSplash);

  // -------------------------------------------------------------------------
  // 4. POLISHED BLACK SHALIGRAM BASALT SHIVA LINGAM WITH RUDRAKSHA MALA, VIBHUTI TRIPUNDRA & CHANDRA CRESCENT
  // -------------------------------------------------------------------------
  const innerBlackBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.54, 0.26, 28),
    mats.blackBasaltMat,
  );
  innerBlackBase.position.y = c.garbhagrihaY + 0.96;

  // Burnished Brass Lotus Collar at Lingam Base
  const lingamBaseCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.382, 0.020, 10, 32),
    mats.burnishedGoldMat,
  );
  lingamBaseCollar.rotation.x = Math.PI * 0.5;
  lingamBaseCollar.position.y = c.garbhagrihaY + 1.095;
  sanctumGroup.add(lingamBaseCollar);

  // 22-Bead Rudraksha Mala around Lingam pedestal collar
  const rudrakshaGeo = new THREE.SphereGeometry(0.032, 8, 6);
  for (let rk = 0; rk < 22; rk++) {
    const ra = (rk / 22) * Math.PI * 2;
    const bead = new THREE.Mesh(rudrakshaGeo, mats.rudrakshaMat);
    bead.position.set(Math.sin(ra) * 0.45, c.garbhagrihaY + 1.09, Math.cos(ra) * 0.45);
    sanctumGroup.add(bead);
  }

  const sanctumLingamSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.37, 0.0),
    new THREE.Vector2(0.372, 0.48),
    new THREE.Vector2(0.365, 0.72),
    new THREE.Vector2(0.338, 0.88),
    new THREE.Vector2(0.285, 1.00),
    new THREE.Vector2(0.205, 1.10),
    new THREE.Vector2(0.105, 1.16),
    new THREE.Vector2(0.001, 1.18),
  ]);
  const lingamPts = sanctumLingamSpline
    .getPoints(28)
    .map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const lingamGeo = new THREE.LatheGeometry(lingamPts, 36);
  weldLatheSeamNormals(lingamGeo, 36);
  const sanctumBlackLingamMat = getCachedMaterial(mats, 'pumdikot:sanctumBlackLingamBasalt', () =>
    new THREE.MeshPhysicalMaterial({
      map: mats.blackBasaltMat.map,
      normalMap: mats.blackBasaltMat.normalMap,
      normalScale: new THREE.Vector2(0.20, 0.20),
      color: 0x1e1c1b,
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 0.62,
      clearcoatRoughness: 0.12,
    }),
  );
  const sphatikLingam = new THREE.Mesh(lingamGeo, sanctumBlackLingamMat);
  sphatikLingam.position.y = c.garbhagrihaY + 1.06;
  sphatikLingam.userData.noMerge = true;

  // 3-Bar Sacred Vibhuti Tripundra & Crimson Kumkum Tilak Bindi on South (+Z) face
  for (let tb = 0; tb < 3; tb++) {
    const barGeo = new THREE.CylinderGeometry(0.376, 0.376, 0.022, 20, 1, true, -0.44, 0.88);
    const bar = new THREE.Mesh(barGeo, mats.ivoryMat);
    bar.position.y = c.garbhagrihaY + 1.64 + tb * 0.048;
    sanctumGroup.add(bar);
  }
  const tilakBindi = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.crimsonGateMat);
  tilakBindi.scale.set(1.0, 1.25, 0.35);
  tilakBindi.position.set(0, c.garbhagrihaY + 1.688, 0.378);
  sanctumGroup.add(tilakBindi);

  // -------------------------------------------------------------------------
  // 5. ANATOMICAL 5-HOODED GOLDEN VASUKI SHESHNAG CANOPY
  // -------------------------------------------------------------------------
  const cobraMats = getPumdikotCobraRealisticMaterials(mats);
  const sheshGroup = new THREE.Group();
  const sheshBaseCoil = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.056, 12, 32), cobraMats.scaleMat);
  sheshBaseCoil.rotation.x = Math.PI * 0.5;
  sheshBaseCoil.position.y = c.garbhagrihaY + 1.14;
  sheshGroup.add(sheshBaseCoil);

  const hubOrigin = new THREE.Vector3(0, c.garbhagrihaY + 2.26, -0.35);
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, c.garbhagrihaY + 1.14, -0.49),
    new THREE.Vector3(0, c.garbhagrihaY + 1.56, -0.58),
    new THREE.Vector3(0, c.garbhagrihaY + 1.98, -0.52),
    hubOrigin,
  ]);
  const spineBody = new THREE.Mesh(
    createRealisticSerpentBodyGeometry(spineCurve, 26, 14, (t) => 0.068 - t * 0.014),
    cobraMats.scaleMat,
  );
  const hubCollar = new THREE.Mesh(
    createSculptedSerpentBifurcationHubGeometry(0.058, 0.098, 0.115),
    cobraMats.headPlateMat,
  );
  hubCollar.position.copy(hubOrigin);
  sheshGroup.add(spineBody, hubCollar);

  const hoodConfigs = [
    { fanA: -0.56, scale: 0.76, lift: -0.05, spreadX: -0.35, backZ: -0.22 },
    { fanA: -0.28, scale: 0.88, lift: 0.02, spreadX: -0.18, backZ: -0.26 },
    { fanA: 0.0, scale: 1.02, lift: 0.08, spreadX: 0.0, backZ: -0.29 },
    { fanA: 0.28, scale: 0.88, lift: 0.02, spreadX: 0.18, backZ: -0.26 },
    { fanA: 0.56, scale: 0.76, lift: -0.05, spreadX: 0.35, backZ: -0.22 },
  ];
  const fangGeo = createCurvedCobraFangGeometry();
  const eyeCorneaGeo = createCobraEyeCorneaGeometry(0.0145);
  const headGeo = createRealisticCobraHeadGeometry();
  const platesGeo = createCobraCephalicPlatesGeometry();
  const labialGeo = createCobraUpperLabialScalesGeometry();
  const jawGeo = createRealisticCobraJawGeometry();
  const palateGeo = createCobraMouthPalateGeometry();
  const tongueGeo = createForkedCobraTongueGeometry();
  const diademGeo = createRealisticCobraDiademGeometry();

  for (const hc of hoodConfigs) {
    const hoodBasePos = new THREE.Vector3(hc.spreadX, c.garbhagrihaY + 2.46 + hc.lift, hc.backZ);
    const continuous = createContinuousCobraNeckAndHood({
      hubOrigin,
      hoodBasePos,
      hoodYaw: hc.fanA,
      hoodPitch: 0.24,
      hoodRoll: -hc.fanA * 0.12,
      headPitch: 0.24,
      scale: hc.scale,
      baseNeckRadius: 0.044 * (0.85 + 0.15 * hc.scale),
      waistNeckRadius: 0.036 * hc.scale,
      sCurveArch: 1.0,
    });

    const dorsalMesh = new THREE.Mesh(continuous.dorsalGeo, cobraMats.scaleMat);
    const bellyMesh = new THREE.Mesh(continuous.bellyGeo, cobraMats.bellyMat);
    const rimMesh = new THREE.Mesh(continuous.rimGeo, cobraMats.headPlateMat);
    const spectacleMesh = new THREE.Mesh(continuous.spectacleGeo, cobraMats.bellyMat);

    const headMount = new THREE.Group();
    headMount.position.copy(continuous.headAnchor.position);
    headMount.quaternion.copy(continuous.headAnchor.quaternion);
    headMount.scale.setScalar(continuous.headAnchor.scale);

    const skullMesh = new THREE.Mesh(headGeo, cobraMats.scaleMat);
    const platesMesh = new THREE.Mesh(platesGeo, cobraMats.headPlateMat);
    const labialMesh = new THREE.Mesh(labialGeo, cobraMats.headPlateMat);
    const jawMesh = new THREE.Mesh(jawGeo, cobraMats.bellyMat);
    jawMesh.position.set(0, -0.026, 0.012);
    jawMesh.rotation.x = 0.20;
    const palateMesh = new THREE.Mesh(palateGeo, cobraMats.palateMat);
    palateMesh.position.set(0, -0.016, 0.034);
    const diademMesh = new THREE.Mesh(diademGeo, cobraMats.headPlateMat);
    diademMesh.position.set(0, 0.044, 0.004);
    diademMesh.rotation.x = -0.14;
    const gemBezel = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 16), cobraMats.headPlateMat);
    gemBezel.position.set(0, 0.066, 0.038);
    gemBezel.rotation.x = -0.16;
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 1), mats.crimsonGateMat);
    crownGem.scale.set(0.95, 1.15, 0.68);
    crownGem.position.set(0, 0.066, 0.040);
    const tongueMesh = new THREE.Mesh(tongueGeo, cobraMats.tongueMat);
    tongueMesh.position.set(0, -0.018, 0.096);
    tongueMesh.rotation.x = 0.10;
    headMount.add(skullMesh, platesMesh, labialMesh, jawMesh, palateMesh, diademMesh, gemBezel, crownGem, tongueMesh);

    for (const sx of [-1, 1]) {
      const eyeMesh = new THREE.Mesh(eyeCorneaGeo, cobraMats.eyeMat);
      eyeMesh.position.set(sx * 0.045, 0.008, 0.056);
      eyeMesh.rotation.y = sx * 0.64;
      eyeMesh.rotation.x = -0.06;
      const fangMesh = new THREE.Mesh(fangGeo, cobraMats.fangMat);
      fangMesh.position.set(sx * 0.022, -0.014, 0.094);
      fangMesh.rotation.x = -0.12;
      headMount.add(eyeMesh, fangMesh);
    }

    sheshGroup.add(dorsalMesh, bellyMesh, rimMesh, spectacleMesh, headMount);
  }
  sanctumGroup.add(sheshGroup);

  // -------------------------------------------------------------------------
  // 6. AUTHENTIC 3-LEAFLET BEL-PATRA SPRIGS & LUSH MARIGOLD/JASMINE GARLANDS
  // -------------------------------------------------------------------------
  const saffronMarigoldGeo = createMultiPetalMarigoldGeometry(0.052, 'saffron');
  const goldMarigoldGeo = createMultiPetalMarigoldGeometry(0.050, 'gold');
  const jasmineGeo = createRealisticJasmineBlossomGeometry(0.034);
  const rosePetalGeo = createFloatingRosePetalGeometry(0.044, 0.054, 'crimson');

  // Lower Yoni Garland Ring (r = 0.77, y = garbhagrihaY + 0.91) + Neck Garland (r = 0.41, y = garbhagrihaY + 1.16)
  for (let gIdx = 0; gIdx < 36; gIdx++) {
    const ga = (gIdx / 36) * Math.PI * 2;
    const isGold = gIdx % 3 === 1;
    const isJas = gIdx % 6 === 5;
    const floret = new THREE.Mesh(
      isJas ? jasmineGeo : isGold ? goldMarigoldGeo : saffronMarigoldGeo,
      floraVertexMat,
    );
    floret.position.set(Math.sin(ga) * 0.77, c.garbhagrihaY + 0.90, Math.cos(ga) * 0.77);
    floret.rotation.set(0.32, ga, 0);
    floret.scale.setScalar(isJas ? 1.35 : 1.05);
    sanctumGroup.add(floret);
  }
  for (let ng = 0; ng < 24; ng++) {
    const na = (ng / 24) * Math.PI * 2;
    const nFloret = new THREE.Mesh(
      ng % 2 === 0 ? saffronMarigoldGeo : jasmineGeo,
      floraVertexMat,
    );
    nFloret.position.set(Math.sin(na) * 0.40, c.garbhagrihaY + 1.18, Math.cos(na) * 0.40);
    nFloret.rotation.set(0.45, na, 0);
    nFloret.scale.setScalar(ng % 2 === 0 ? 0.85 : 1.15);
    sanctumGroup.add(nFloret);
  }

  // Floating Rose Petals & Marigold Blossoms on Yoni & Copper Kund water pools
  for (let fp = 0; fp < 10; fp++) {
    const fa = (fp / 10) * Math.PI * 2 + 0.3;
    const fr = 0.48 + (fp % 3) * 0.09;
    const petal = new THREE.Mesh(
      fp % 4 === 0 ? jasmineGeo : rosePetalGeo,
      floraVertexMat,
    );
    petal.position.set(Math.sin(fa) * fr, c.garbhagrihaY + 0.865, Math.cos(fa) * fr);
    petal.rotation.y = fa * 1.7;
    sanctumGroup.add(petal);
  }
  for (let kp = 0; kp < 6; kp++) {
    const ka = (kp / 6) * Math.PI * 2;
    const kr = 0.12 + (kp % 2) * 0.05;
    const kpMesh = new THREE.Mesh(
      kp % 2 === 0 ? rosePetalGeo : jasmineGeo,
      floraVertexMat,
    );
    kpMesh.scale.setScalar(0.82);
    kpMesh.position.set(Math.sin(ka) * kr, c.garbhagrihaY + 0.236, -1.72 + Math.cos(ka) * kr);
    kpMesh.rotation.y = ka;
    sanctumGroup.add(kpMesh);
  }

  // 5 Authentic 3-Leaflet Bel-Patra (Bilva) Sprigs crowning the Sphatik dome
  const centerBelGeo = createRealisticBelLeafGeometry(0.14, 0.054);
  const sideBelGeo = createRealisticBelLeafGeometry(0.105, 0.042);
  for (let b = 0; b < 5; b++) {
    const ba = (b / 5) * Math.PI * 2 + 0.2;
    const sprig = new THREE.Group();
    sprig.position.set(Math.sin(ba) * 0.06, c.garbhagrihaY + 2.22, Math.cos(ba) * 0.06);
    sprig.rotation.set(0.24, ba, 0);

    const midLeaf = new THREE.Mesh(centerBelGeo, mats.belLeafMat);
    midLeaf.position.set(0, 0.005, 0.015);
    const leftLeaf = new THREE.Mesh(sideBelGeo, mats.belLeafMat);
    leftLeaf.rotation.y = 0.88;
    leftLeaf.position.set(-0.012, 0.002, 0.005);
    const rightLeaf = new THREE.Mesh(sideBelGeo, mats.belLeafMat);
    rightLeaf.rotation.y = -0.88;
    rightLeaf.position.set(0.012, 0.002, 0.005);
    sprig.add(midLeaf, leftLeaf, rightLeaf);
    sanctumGroup.add(sprig);
  }

  // -------------------------------------------------------------------------
  // 7. TURNED BRASS OCTAGONAL BALUSTRADE, PANCHA-DIYO STANDS & PUJA THALIS (r <= 2.30m)
  // -------------------------------------------------------------------------
  const balusterPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.072, 0.045),
    new THREE.Vector2(0.042, 0.08),
    new THREE.Vector2(0.058, 0.16),
    new THREE.Vector2(0.036, 0.34),
    new THREE.Vector2(0.056, 0.39),
    new THREE.Vector2(0.036, 0.44),
    new THREE.Vector2(0.046, 0.66),
    new THREE.Vector2(0.062, 0.72),
    new THREE.Vector2(0.022, 0.78),
    new THREE.Vector2(0.068, 0.83),
    new THREE.Vector2(0.042, 0.89),
    new THREE.Vector2(0.001, 0.93),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterPts, 18);
  weldLatheSeamNormals(balusterGeo, 18);
  const spindleGeo = new THREE.CylinderGeometry(0.015, 0.019, 0.60, 8);
  const railR = 2.22;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const nextA = ((i + 1) / 8) * Math.PI * 2;
    const px = Math.sin(a) * railR;
    const pz = Math.cos(a) * railR;
    const post = new THREE.Mesh(balusterGeo, mats.polishedBrassMat);
    post.position.set(px, c.garbhagrihaY, pz);
    sanctumGroup.add(post);

    const p1 = new THREE.Vector3(px, c.garbhagrihaY, pz);
    const p2 = new THREE.Vector3(Math.sin(nextA) * railR, c.garbhagrihaY, Math.cos(nextA) * railR);
    const topBar = createStraightSegmentMesh(
      new THREE.Vector3(p1.x, p1.y + 0.72, p1.z),
      new THREE.Vector3(p2.x, p2.y + 0.72, p2.z),
      0.030,
      mats.burnishedGoldMat,
    );
    const midBar = createStraightSegmentMesh(
      new THREE.Vector3(p1.x, p1.y + 0.39, p1.z),
      new THREE.Vector3(p2.x, p2.y + 0.39, p2.z),
      0.020,
      mats.polishedBrassMat,
    );
    const botBar = createStraightSegmentMesh(
      new THREE.Vector3(p1.x, p1.y + 0.11, p1.z),
      new THREE.Vector3(p2.x, p2.y + 0.11, p2.z),
      0.020,
      mats.polishedBrassMat,
    );
    sanctumGroup.add(topBar, midBar, botBar);

    for (const spT of [0.33, 0.67]) {
      const sp = new THREE.Vector3().lerpVectors(p1, p2, spT);
      const spindle = new THREE.Mesh(spindleGeo, mats.polishedBrassMat);
      spindle.position.set(sp.x, c.garbhagrihaY + 0.41, sp.z);
      sanctumGroup.add(spindle);
    }

    if (i % 2 === 0) {
      const mBell = createHangingBronzeBellFn(mats, 0.56);
      mBell.position.set(Math.sin(a) * 3.85, c.upperTerraceY - 0.625, Math.cos(a) * 3.85);
      templeBells.push(mBell);
      sanctumGroup.add(mBell);
    }
  }

  // 4 Ornate Brass Pancha-Diyo Lamp Stands at diagonal corners inside rail (r = 1.78m)
  for (let d = 0; d < 4; d++) {
    const da = ((d + 0.5) / 4) * Math.PI * 2;
    const dx = Math.sin(da) * 1.78;
    const dz = Math.cos(da) * 1.78;
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.12, 16), mats.agedBronzeMat);
    standBase.position.set(dx, c.garbhagrihaY + 0.06, dz);
    const standShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.72, 12), mats.polishedBrassMat);
    standShaft.position.set(dx, c.garbhagrihaY + 0.48, dz);
    const standDish = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.07, 0.055, 18), mats.burnishedGoldMat);
    standDish.position.set(dx, c.garbhagrihaY + 0.85, dz);
    const standDiya = createBrassLotusDiya(mats, undefined, 1.35);
    standDiya.position.set(dx, c.garbhagrihaY + 0.88, dz);
    standDiya.rotation.y = da;
    const sFlame = standDiya.userData.flamePivot as THREE.Object3D | undefined;
    if (sFlame) {
      sFlame.traverse((fm) => {
        fm.userData.noMerge = true;
      });
      sconceFlames.push(sFlame);
    }
    sanctumGroup.add(standBase, standShaft, standDish, standDiya);
  }

  // 2 Ceremonial Brass Puja Thalis & Achamani Kalashes at South (+Z) altar apron
  for (const sx of [-0.68, 0.68]) {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.025, 24), mats.polishedBrassMat);
    thali.position.set(sx, c.garbhagrihaY + 0.02, 1.66);
    const thaliRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 24), mats.burnishedGoldMat);
    thaliRim.rotation.x = Math.PI * 0.5;
    thaliRim.position.set(sx, c.garbhagrihaY + 0.032, 1.66);
    const lota = createTurnedKalashUrn(mats.copperMat, 0.22);
    lota.position.set(sx - 0.07, c.garbhagrihaY + 0.032, 1.62);
    const thaliDiya = createBrassLotusDiya(mats, undefined, 0.72);
    thaliDiya.position.set(sx + 0.06, c.garbhagrihaY + 0.032, 1.72);
    const tFlame = thaliDiya.userData.flamePivot as THREE.Object3D | undefined;
    if (tFlame) {
      tFlame.traverse((fm) => {
        fm.userData.noMerge = true;
      });
      sconceFlames.push(tFlame);
    }
    const kumkumBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, 0.025, 12), mats.crimsonGateMat);
    kumkumBowl.position.set(sx + 0.05, c.garbhagrihaY + 0.045, 1.56);
    sanctumGroup.add(thali, thaliRim, lota, thaliDiya, kumkumBowl);
  }

  // -------------------------------------------------------------------------
  // 8. ORNATE SILVER & GOLD GALANTIKA KALASH + 3 CONTINUOUS CATENARY INTERLOCKED CHAINS
  // -------------------------------------------------------------------------
  const kalashY = c.upperTerraceY - 1.68; // 4.57m
  const silverKalash = createTurnedKalashUrn(mats.silverMoonMat, 0.72);
  silverKalash.position.y = kalashY - 0.34;

  // Gold filigree belly/shoulder/neck/rim rings + sculpted lower lotus calyx + mango leaves + Abhisheka drip nozzle
  for (const [ky, kr, tr, kMat] of [
    [kalashY - 0.081, 0.232, 0.011, mats.burnishedGoldMat],
    [kalashY + 0.028, 0.184, 0.012, mats.burnishedGoldMat],
    [kalashY + 0.121, 0.090, 0.010, mats.goldMat],
    [kalashY + 0.186, 0.140, 0.009, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const kRing = new THREE.Mesh(new THREE.TorusGeometry(kr, tr, 8, 28), kMat);
    kRing.rotation.x = Math.PI * 0.5;
    kRing.position.y = ky;
    sanctumGroup.add(kRing);
  }

  const kalashLotusGeo = createSculptedLotusPetalGeo(0.055, 0.11, 0.014);
  for (let kp = 0; kp < 12; kp++) {
    const ka = (kp / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(kalashLotusGeo, mats.burnishedGoldMat);
    petal.position.set(Math.sin(ka) * 0.16, kalashY - 0.25, Math.cos(ka) * 0.16);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = ka;
    petal.rotation.x = 0.58;
    sanctumGroup.add(petal);
  }

  const mangoLeafGeo = createRealisticBelLeafGeometry(0.115, 0.036);
  for (let ml = 0; ml < 8; ml++) {
    const ma = (ml / 8) * Math.PI * 2;
    const mLeaf = new THREE.Mesh(mangoLeafGeo, mats.belLeafMat);
    mLeaf.position.set(Math.sin(ma) * 0.115, kalashY + 0.182, Math.cos(ma) * 0.115);
    mLeaf.rotation.order = 'YXZ';
    mLeaf.rotation.y = ma;
    mLeaf.rotation.x = -0.35;
    sanctumGroup.add(mLeaf);
  }

  const nozzleCup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.032, 0.06, 16), mats.burnishedGoldMat);
  nozzleCup.position.y = kalashY - 0.365;
  const nozzleTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.10, 12), mats.silverMoonMat);
  nozzleTip.rotation.x = Math.PI;
  nozzleTip.position.y = kalashY - 0.445;
  sanctumGroup.add(nozzleCup, nozzleTip);

  // 3 Continuous Catenary 3D Interlocked Link Chains connecting ceiling boss hooks directly to Kalash shoulder lugs
  const chainLinkGeo = new THREE.TorusGeometry(0.023, 0.0062, 6, 14);
  chainLinkGeo.scale(0.76, 1.32, 1.0);
  const upVec = new THREE.Vector3(0, 1, 0);
  const hookY = c.upperTerraceY - 0.625;
  const lugY = kalashY + 0.030;
  const chainLinkCount = 26;

  for (let ch = 0; ch < 3; ch++) {
    const ca = (ch / 3) * Math.PI * 2;
    const radDir = new THREE.Vector3(Math.sin(ca), 0, Math.cos(ca));
    const hookPos = new THREE.Vector3(radDir.x * 0.44, hookY, radDir.z * 0.44);
    const lugPos = new THREE.Vector3(radDir.x * 0.192, lugY, radDir.z * 0.192);

    const topHook = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 8, 16), mats.burnishedGoldMat);
    topHook.position.copy(hookPos);
    topHook.rotation.y = ca;
    const kalashLug = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 16), mats.burnishedGoldMat);
    kalashLug.position.copy(lugPos);
    kalashLug.rotation.y = ca;
    sanctumGroup.add(topHook, kalashLug);

    const chainPts: THREE.Vector3[] = [];
    for (let s = 0; s <= chainLinkCount; s++) {
      const t = s / chainLinkCount;
      const pt = new THREE.Vector3().lerpVectors(hookPos, lugPos, t);
      pt.addScaledVector(radDir, Math.sin(t * Math.PI) * 0.036);
      chainPts.push(pt);
    }

    for (let s = 0; s < chainLinkCount; s++) {
      const pA = chainPts[s];
      const pB = chainPts[s + 1];
      const tan = new THREE.Vector3().subVectors(pB, pA).normalize();
      const link = new THREE.Mesh(
        chainLinkGeo,
        s % 2 === 0 ? mats.silverMoonMat : mats.burnishedGoldMat,
      );
      link.position.addVectors(pA, pB).multiplyScalar(0.5);
      link.quaternion.setFromUnitVectors(upVec, tan);
      link.rotateY((s % 2) * (Math.PI * 0.5));
      sanctumGroup.add(link);
    }
  }

  const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mats.sphatikCrystalMat);
  droplet.scale.set(0.85, 1.45, 0.85);
  droplet.position.y = kalashY - 0.50;
  droplet.userData.noMerge = true;
  droplet.userData.noSpin = true;

  // Soft Volumetric Fresnel-Faded Divine Light Shaft (no sharp triangle cutout across murals)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewPos;
      varying vec3 vViewNorm;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vViewNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec3 vViewPos;
      varying vec3 vViewNorm;
      void main() {
        float fadeY = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
        float edgeFade = pow(clamp(abs(dot(normalize(vViewNorm), normalize(vViewPos))), 0.0, 1.0), 2.3);
        float shimmer = 0.78 + 0.22 * sin(uTime * 2.0 + vUv.x * 12.56);
        float alpha = fadeY * edgeFade * shimmer * (0.075 + uPulse * 0.14);
        gl_FragColor = vec4(1.0, 0.86, 0.56, alpha);
      }
    `,
  });
  const goldenCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 1.95, 4.7, 28, 1, true),
    beamMat,
  );
  goldenCone.position.y = c.garbhagrihaY + 2.65;
  goldenCone.userData.noMerge = true;
  goldenCone.userData.noSpin = true;

  let sanctumOfferBoost = 0;
  const triggerInnerOffering = () => {
    sanctumOfferBoost = 1.0;
  };
  droplet.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    sanctumOfferBoost = Math.max(0, sanctumOfferBoost - 0.015);
    getBrassLotusDiyaParts(mats).flameShaderMat.uniforms.uTime.value = env.elapsed;
    beamMat.uniforms.uTime.value = env.elapsed;
    beamMat.uniforms.uPulse.value = sanctumOfferBoost;
    const dropPhase = (env.elapsed * 0.65) % 1;
    droplet.position.y = THREE.MathUtils.lerp(kalashY - 0.48, c.garbhagrihaY + 2.26, dropPhase * dropPhase);
    for (let k = 0; k < sconceFlames.length; k++) {
      const f = sconceFlames[k];
      const sc = 0.96 + Math.sin(env.elapsed * 11.0 + k * 1.9) * 0.08 + sanctumOfferBoost * 0.25;
      f.scale.set(0.98, sc, 0.98);
    }
  };
  animatedNodes.push(droplet);

  sanctumGroup.add(
    brassYoni,
    innerBlackBase,
    sphatikLingam,
    silverKalash,
    droplet,
    goldenCone,
  );

  // Warm ambient sanctum light + soft warm-neutral rim light for glossy black stone Lingam highlights
  const sanctumLight = new THREE.PointLight(0xffbe66, 2.5, 22, 1.35);
  sanctumLight.position.set(0, c.garbhagrihaY + 3.15, 0);
  sanctumLight.userData.interiorSanctum = true;
  sanctumLight.userData.warmFlicker = true;
  sanctumLight.userData.flickerAmp = 0.07;
  sanctumLight.userData.intensityScale = 2.0;
  sanctumGroup.add(sanctumLight);
  beaconLights.push(sanctumLight);

  const sphatikAccentLight = new THREE.PointLight(0xffeed6, 0.95, 6.5, 1.6);
  sphatikAccentLight.position.set(0, c.garbhagrihaY + 2.35, 0.95);
  sphatikAccentLight.userData.interiorSanctum = true;
  sphatikAccentLight.userData.intensityScale = 0.9;
  sanctumGroup.add(sphatikAccentLight);
  beaconLights.push(sphatikAccentLight);

  const innerLingamHitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.35, 3.2, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  innerLingamHitTarget.position.y = c.garbhagrihaY + 1.6;
  innerLingamHitTarget.layers.set(2);
  innerLingamHitTarget.userData.noMerge = true;
  sanctumGroup.add(innerLingamHitTarget);
  sanctumGroup.traverse((o) => {
    o.userData.nonCollidable = true;
  });

  return { sanctumGroup, innerLingamHitTarget, triggerInnerOffering };
}

function applyBoxPlanarUvs(
  geo: THREE.BufferGeometry,
  scale = 0.35,
  recomputeNormals = true,
): void {
  if (recomputeNormals || !geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
    } else if (nx >= nz) {
      uv.setXY(i, pos.getZ(i) * scale, pos.getY(i) * scale);
    } else {
      uv.setXY(i, pos.getX(i) * scale, pos.getY(i) * scale);
    }
  }
  uv.needsUpdate = true;
}

function addStairWallArchedNiche(
  parent: THREE.Group,
  mats: PumdikotPbrMaterials,
  archGeo: THREE.BufferGeometry,
  x: number,
  yBase: number,
  z: number,
  rotY: number,
  height = 1.24,
  width = 1.04,
): void {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);
  g.rotation.y = rotY;

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), mats.nicheBackstoneMat);
  back.position.set(0, height * 0.5, 0.03);
  back.userData.nonCollidable = true;

  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.1, 0.34), mats.whitePlasterMat);
  sill.position.set(0, 0.05, 0.15);
  sill.userData.nonCollidable = true;

  for (const px of [-width * 0.52, width * 0.52]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, height + 0.06, 0.16), mats.whitePlasterMat);
    pil.position.set(px, height * 0.5 + 0.02, 0.07);
    pil.userData.nonCollidable = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), mats.warmSandstoneTrimMat);
    cap.position.set(px, height + 0.04, 0.08);
    cap.userData.nonCollidable = true;
    g.add(pil, cap);
  }

  const arch = new THREE.Mesh(archGeo, mats.whitePlasterMat);
  arch.scale.set(width / 1.04, 0.72, 0.55);
  arch.position.set(0, height * 0.56, 0.07);
  arch.userData.nonCollidable = true;

  // Nested strictly inside the arch crown so crests never poke through sloped cheek-wall coping
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.045, 16), mats.goldMat);
  crest.rotation.x = Math.PI * 0.5;
  crest.position.set(0, height + 0.04, 0.08);
  crest.userData.nonCollidable = true;

  const nicheDiya = createBrassLotusDiya(mats, undefined, 0.85);
  nicheDiya.position.set(0, 0.10, 0.195);

  g.add(back, sill, arch, crest, nicheDiya);
  parent.add(g);
}

function addSculptedNewelPier(
  parent: THREE.Group,
  mats: PumdikotPbrMaterials,
  x: number,
  yBase: number,
  z: number,
  width = 0.54,
  height = 1.08,
  withLantern = false,
): void {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, 0.24, width + 0.14),
    mats.dressedGraniteMat,
  );
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.userData.nonCollidable = true;

  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(width, height - 0.36, width),
    mats.whitePlasterMat,
  );
  shaft.position.y = 0.24 + (height - 0.36) * 0.5;
  shaft.castShadow = true;
  shaft.userData.nonCollidable = true;

  const insetPanel = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.02, height - 0.56, width * 0.56),
    mats.blushRotundaMat,
  );
  insetPanel.position.y = shaft.position.y;
  insetPanel.userData.nonCollidable = true;
  const insetPanel2 = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.56, height - 0.56, width + 0.02),
    mats.blushRotundaMat,
  );
  insetPanel2.position.y = shaft.position.y;
  insetPanel2.userData.nonCollidable = true;

  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.06, width + 0.08),
    mats.whitePlasterMat,
  );
  neck.position.y = height - 0.1;
  neck.userData.nonCollidable = true;

  const goldCollar = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.028, width + 0.04),
    mats.burnishedGoldMat,
  );
  goldCollar.position.y = height - 0.14;
  goldCollar.userData.nonCollidable = true;

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.18, 0.11, width + 0.18),
    mats.dressedGraniteMat,
  );
  cap.position.y = height - 0.025;
  cap.castShadow = true;
  cap.userData.nonCollidable = true;

  g.add(plinth, shaft, insetPanel, insetPanel2, neck, goldCollar, cap);

  if (withLantern) {
    const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 16), mats.burnishedGoldMat);
    postBase.position.y = height + 0.08;
    postBase.userData.nonCollidable = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.076, 1.12, 16), mats.burnishedGoldMat);
    post.position.y = height + 0.62;
    post.userData.nonCollidable = true;
    for (const ry of [0.32, 0.68, 1.04]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 18), mats.goldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = height + ry;
      ring.userData.nonCollidable = true;
      g.add(ring);
    }
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.09, 16), mats.burnishedGoldMat);
    dish.position.y = height + 1.18;
    dish.userData.nonCollidable = true;
    const glassCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.28, 12), mats.warmLampMat);
    glassCylinder.position.y = height + 1.36;
    glassCylinder.userData.nonCollidable = true;
    const flameCore = new THREE.Mesh(createNewariFlameGeo(0.16, 0.048, 0.02), mats.warmLampMat);
    flameCore.position.y = height + 1.28;
    flameCore.userData.nonCollidable = true;
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), mats.goldMat);
      strut.position.set(Math.sin(ca) * 0.165, height + 1.37, Math.cos(ca) * 0.165);
      strut.userData.nonCollidable = true;
      g.add(strut);
    }
    const roof = new THREE.Mesh(
      createSquareConcavePagodaCapGeo(0.27, 0.12, 0.11, 0.032, 4),
      mats.burnishedGoldMat,
    );
    roof.position.y = height + 1.50;
    roof.userData.nonCollidable = true;
    const spire = createTurnedKalashUrn(mats.goldMat, 0.22);
    spire.position.y = height + 1.61;
    spire.userData.nonCollidable = true;
    g.add(postBase, post, dish, glassCylinder, flameCore, roof, spire);
  } else {
    const finial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.36);
    finial.position.y = height + 0.02;
    finial.userData.nonCollidable = true;
    g.add(finial);
  }
  parent.add(g);
}

export function buildPumdikotStairsAndTerrace(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  cameraOccluders: THREE.Object3D[],
): THREE.Group {
  const stairsAndTerrace = new THREE.Group();
  const dummy = new THREE.Object3D();
  const nicheArchGeo = createCuspedArchSpandrelGeo(1.04, 0.62, 0.78, 0.48, 0.14);

  // -------------------------------------------------------------------------
  // 1. MONUMENTAL TWIN SPLIT STAIRCASES (MARBLE RISERS, GRANITE BULLNOSES,
  //    BRASS INLAYS, SLOPED COPING STRINGERS, ARCHED NICHES & NEWEL PIERS)
  // -------------------------------------------------------------------------
  for (const sx of [-1, 1]) {
    const outerSideX = sx * 16.2 + sx * 1.98;
    const innerSideX = sx * 16.2 - sx * 1.98;

    // 1a. Lower South-facing flight: |lx| in [14.2..18.2], lz in [-1.6 .. -6.8] (12 crisp steps)
    const lowerSteps = 12;
    const stepDepth = Math.abs(c.stairLowerEndZ - c.stairLowerStartZ) / lowerSteps;
    for (let s = 0; s < lowerSteps; s++) {
      const t0 = s / lowerSteps;
      const t1 = (s + 1) / lowerSteps;
      const sy = THREE.MathUtils.lerp(c.plazaY, c.stairMidY, t1);
      const sz = THREE.MathUtils.lerp(c.stairLowerStartZ, c.stairLowerEndZ, (t0 + t1) * 0.5);

      const riserH = sy - c.plazaY - 0.028;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(3.74, riserH, stepDepth - 0.004),
        mats.whitePlasterMat,
      );
      step.position.set(sx * 16.2, c.plazaY + riserH * 0.5, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;

      // Projecting Dressed Granite Bullnose Tread Slab
      const nosing = new THREE.Mesh(
        new THREE.BoxGeometry(3.78, 0.058, stepDepth + 0.04),
        mats.dressedGraniteMat,
      );
      nosing.position.set(sx * 16.2, sy - 0.024, sz + 0.018);
      nosing.receiveShadow = true;
      nosing.userData.nonCollidable = true;

      // Brushed Brass Anti-Slip Front Tread Nosing Strip (clear ahead of runner)
      const brassInlay = new THREE.Mesh(
        new THREE.BoxGeometry(3.64, 0.010, 0.028),
        mats.polishedBrassMat,
      );
      brassInlay.position.set(sx * 16.2, sy + 0.007, sz + stepDepth * 0.5 + 0.022);
      brassInlay.userData.nonCollidable = true;

      // Central Dark Granite & Gold-Piped Temple Carpet Runner Inlay (strictly behind brassInlay)
      const runner = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.012, stepDepth - 0.030),
        mats.blackBasaltMat,
      );
      runner.position.set(sx * 16.2, sy + 0.008, sz - 0.014);
      runner.receiveShadow = true;
      runner.userData.nonCollidable = true;
      for (const rx of [-0.765, 0.765]) {
        const pipe = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.014, stepDepth - 0.030),
          mats.burnishedGoldMat,
        );
        pipe.position.set(sx * 16.2 + rx, sy + 0.010, sz - 0.014);
        pipe.userData.nonCollidable = true;
        stairsAndTerrace.add(pipe);
      }

      // Twin Marble Side Skirting Caps along cheek-wall inner faces
      for (const skX of [outerSideX - sx * 0.21, innerSideX + sx * 0.21]) {
        const skirt = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.1, stepDepth + 0.04),
          mats.whitePlasterMat,
        );
        skirt.position.set(skX, sy + 0.045, sz);
        skirt.userData.nonCollidable = true;
        stairsAndTerrace.add(skirt);
      }

      stairsAndTerrace.add(step, nosing, brassInlay, runner);
    }

    // Smooth Sloped Cheek-Wall Stringers + Granite Base Plinth + Double-Molded Marble Coping (Lower Flight)
    const lowerWallShape = new THREE.Shape();
    lowerWallShape.moveTo(c.stairLowerStartZ + 0.08, c.plazaY);
    lowerWallShape.lineTo(c.stairLowerEndZ, c.plazaY);
    lowerWallShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.12);
    lowerWallShape.lineTo(c.stairLowerStartZ + 0.08, c.plazaY + 0.42);
    lowerWallShape.closePath();
    const lowerWallGeo = new THREE.ExtrudeGeometry(lowerWallShape, { depth: 0.34, bevelEnabled: false });
    lowerWallGeo.translate(0, 0, -0.17);
    lowerWallGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerWallGeo, 0.35);

    const lowerPlinthShape = new THREE.Shape();
    lowerPlinthShape.moveTo(c.stairLowerStartZ + 0.14, c.plazaY);
    lowerPlinthShape.lineTo(c.stairLowerEndZ, c.plazaY);
    lowerPlinthShape.lineTo(c.stairLowerEndZ, c.plazaY + 0.42);
    lowerPlinthShape.lineTo(c.stairLowerStartZ + 0.14, c.plazaY + 0.3);
    lowerPlinthShape.closePath();
    const lowerPlinthGeo = new THREE.ExtrudeGeometry(lowerPlinthShape, { depth: 0.44, bevelEnabled: false });
    lowerPlinthGeo.translate(0, 0, -0.22);
    lowerPlinthGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerPlinthGeo, 0.35);

    const lowerCopingShape = new THREE.Shape();
    lowerCopingShape.moveTo(c.stairLowerStartZ + 0.1, c.plazaY + 0.34);
    lowerCopingShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.02);
    lowerCopingShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.18);
    lowerCopingShape.lineTo(c.stairLowerStartZ + 0.1, c.plazaY + 0.5);
    lowerCopingShape.closePath();
    const lowerCopingGeo = new THREE.ExtrudeGeometry(lowerCopingShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    });
    lowerCopingGeo.translate(0, 0, -0.21);
    lowerCopingGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerCopingGeo, 0.35);

    const lowerTrimShape = new THREE.Shape();
    lowerTrimShape.moveTo(c.stairLowerStartZ + 0.12, c.plazaY + 0.24);
    lowerTrimShape.lineTo(c.stairLowerEndZ, c.stairMidY - 0.1);
    lowerTrimShape.lineTo(c.stairLowerEndZ, c.stairMidY - 0.01);
    lowerTrimShape.lineTo(c.stairLowerStartZ + 0.12, c.plazaY + 0.33);
    lowerTrimShape.closePath();
    const lowerTrimGeo = new THREE.ExtrudeGeometry(lowerTrimShape, { depth: 0.39, bevelEnabled: false });
    lowerTrimGeo.translate(0, 0, -0.195);
    lowerTrimGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerTrimGeo, 0.35);

    for (const sideX of [outerSideX, innerSideX]) {
      const cheekWall = new THREE.Mesh(lowerWallGeo, mats.blushRotundaMat);
      cheekWall.position.x = sideX;
      cheekWall.castShadow = true;
      cheekWall.receiveShadow = true;
      cameraOccluders.push(cheekWall);

      const cheekPlinth = new THREE.Mesh(lowerPlinthGeo, mats.dressedGraniteMat);
      cheekPlinth.position.x = sideX;
      cheekPlinth.receiveShadow = true;
      cheekPlinth.userData.nonCollidable = true;

      const cheekCoping = new THREE.Mesh(lowerCopingGeo, mats.whitePlasterMat);
      cheekCoping.position.x = sideX;
      cheekCoping.castShadow = true;
      cheekCoping.userData.nonCollidable = true;

      const cheekTrim = new THREE.Mesh(lowerTrimGeo, mats.dressedGraniteMat);
      cheekTrim.position.x = sideX;
      cheekTrim.userData.nonCollidable = true;

      stairsAndTerrace.add(cheekWall, cheekPlinth, cheekCoping, cheekTrim);
    }

    // Matching Carved Arched Heritage Niches & Diyas on BOTH Outer & Inner Lower Cheek-Walls (sized strictly below coping!)
    for (const [nicheX, rotY] of [
      [sx * 18.35, sx * Math.PI * 0.5],
      [sx * 14.05, -sx * Math.PI * 0.5],
    ] as Array<[number, number]>) {
      addStairWallArchedNiche(stairsAndTerrace, mats, nicheArchGeo, nicheX, c.plazaY + 0.42, -5.45, rotY, 0.72, 0.86);
      addStairWallArchedNiche(stairsAndTerrace, mats, nicheArchGeo, nicheX, c.plazaY + 0.34, -3.72, rotY, 0.44, 0.68);
    }

    // Grand Entry Newel Piers at Foot of Lower Stairs (z = -1.52)
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.plazaY, c.stairLowerStartZ + 0.08, 0.52, 1.24, false);
    addSculptedNewelPier(stairsAndTerrace, mats, innerSideX, c.plazaY, c.stairLowerStartZ + 0.08, 0.52, 1.24, false);

    // 1b. Monumental Mid-Landing Bastion (|lx| in [14.2..18.2], lz in [-10.8 .. -6.8], y = 2.45)
    const midPlinth = new THREE.Mesh(
      createUvScaledBox(4.32, 0.46, 4.32, 0.35),
      mats.dressedGraniteMat,
    );
    midPlinth.position.set(sx * 16.2, c.plazaY + 0.23, -8.8);
    midPlinth.receiveShadow = true;
    midPlinth.userData.nonCollidable = true;

    const midDado = new THREE.Mesh(
      createUvScaledBox(4.2, 0.12, 4.2, 0.35),
      mats.whitePlasterMat,
    );
    midDado.position.set(sx * 16.2, c.plazaY + 0.52, -8.8);
    midDado.userData.nonCollidable = true;

    const midBodyH = c.stairMidY - c.plazaY - 0.64;
    const midLanding = new THREE.Mesh(
      createUvScaledBox(4.08, midBodyH, 4.08, 0.35),
      mats.blushRotundaMat,
    );
    midLanding.position.set(sx * 16.2, c.plazaY + 0.58 + midBodyH * 0.5, -8.8);
    midLanding.castShadow = true;
    midLanding.receiveShadow = true;
    cameraOccluders.push(midLanding);

    const midCornice = new THREE.Mesh(
      createUvScaledBox(4.32, 0.18, 4.32, 0.35),
      mats.whitePlasterMat,
    );
    midCornice.position.set(sx * 16.2, c.stairMidY - 0.15, -8.8);
    midCornice.userData.nonCollidable = true;

    const midTopSlab = new THREE.Mesh(
      createUvScaledBox(4.14, 0.08, 4.14, 0.35),
      mats.terracePavingMat,
    );
    midTopSlab.position.set(sx * 16.2, c.stairMidY - 0.04, -8.8);
    midTopSlab.receiveShadow = true;
    midTopSlab.userData.nonCollidable = true;

    // Carved Granite & Brass Floor Lotus Compass Inlay on Mid-Landing Paving
    const midInlayOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.014, 24),
      mats.dressedGraniteMat,
    );
    midInlayOuter.position.set(sx * 16.2, c.stairMidY + 0.005, -8.8);
    midInlayOuter.receiveShadow = true;
    midInlayOuter.userData.nonCollidable = true;
    const midInlayRing = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 0.94, 24),
      mats.polishedBrassMat,
    );
    midInlayRing.rotation.x = -Math.PI * 0.5;
    midInlayRing.position.set(sx * 16.2, c.stairMidY + 0.016, -8.8);
    midInlayRing.userData.nonCollidable = true;

    stairsAndTerrace.add(midPlinth, midDado, midLanding, midCornice, midTopSlab, midInlayOuter, midInlayRing);

    // Classical Vertical Pilasters Framing Mid-Landing Bays (Outer & North Back Faces)
    for (const pz of [-6.92, -8.8, -10.68]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, midBodyH + 0.06, 0.22), mats.whitePlasterMat);
      pil.position.set(sx * 18.24, c.plazaY + 0.58 + midBodyH * 0.5, pz);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }
    for (const px of [14.32, 16.2, 18.08]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, midBodyH + 0.06, 0.14), mats.whitePlasterMat);
      pil.position.set(sx * px, c.plazaY + 0.58 + midBodyH * 0.5, -10.84);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }

    // Arched Heritage Niche Arcade along Mid-Landing Outer Face (2 bays) & North Back Face (2 bays)
    for (const nz of [-7.82, -9.78]) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * 18.24,
        c.plazaY + 0.56,
        nz,
        sx * Math.PI * 0.5,
        1.14,
        1.02,
      );
    }
    for (const nx of [15.22, 17.18]) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * nx,
        c.plazaY + 0.56,
        -10.84,
        Math.PI,
        1.14,
        0.98,
      );
    }

    // All 4 Mid-Landing Corner Piers + North Stair Mouth Transition Pier (plain Kalash finials, no stair lamps)
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.stairMidY, c.stairLowerEndZ, 0.48, 1.08, false);
    addSculptedNewelPier(stairsAndTerrace, mats, innerSideX, c.stairMidY, c.stairLowerEndZ, 0.46, 1.08, false);
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.stairMidY, -10.56, 0.52, 1.04, false);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairLowerInnerX, c.stairMidY, -10.56, 0.48, 1.08, false);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairLowerInnerX, c.stairMidY, c.stairUpperMinZ + 0.06, 0.44, 1.08, false);

    // Connected Multi-Rail Stainless Handrails terminating cleanly into pier shafts (never piercing Kalash urns!)
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(outerSideX, c.plazaY + 0.48, c.stairLowerStartZ + 0.08),
        new THREE.Vector3(outerSideX, c.stairMidY + 0.14, c.stairLowerEndZ),
        new THREE.Vector3(outerSideX, c.stairMidY + 0.04, -10.56),
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.04, -10.56),
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.72, 0.54, 0.36, 0.18],
      true,
      0.95,
      mats.polishedBrassMat,
    );
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(innerSideX, c.plazaY + 0.48, c.stairLowerStartZ + 0.08),
        new THREE.Vector3(innerSideX, c.stairMidY + 0.14, c.stairLowerEndZ),
      ],
      mats.stainlessRailMat,
      [0.72, 0.54, 0.36, 0.18],
      true,
      0.95,
      mats.polishedBrassMat,
    );

    // 1c. Upper Inward-Climbing Flight: |lx| 14.2 -> 5.4, lz in [stairUpperMinZ .. stairUpperMaxZ] (18 crisp steps)
    const upperSteps = 18;
    const upperStepW = (c.stairLowerInnerX - c.stairUpperInnerX) / upperSteps;
    const upperCenterZ = (c.stairUpperMinZ + c.stairUpperMaxZ) * 0.5; // -8.15m
    const upperClearZ = c.stairUpperMaxZ - c.stairUpperMinZ; // 2.70m
    const upperNorthWallZ = c.stairUpperMinZ + 0.04; // -9.46m
    for (let s = 0; s < upperSteps; s++) {
      const t = (s + 0.5) / upperSteps;
      const ux = THREE.MathUtils.lerp(c.stairLowerInnerX, c.stairUpperInnerX, t);
      const uy = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (s + 1) / upperSteps);

      const isTopUpperStep = s === upperSteps - 1;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW - 0.004, isTopUpperStep ? 0.41 : 0.42, upperClearZ - 0.14),
        mats.whitePlasterMat,
      );
      const stepTopOffset = isTopUpperStep ? 0.24 : 0.21;
      step.position.set(sx * ux, uy - stepTopOffset, upperCenterZ);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;

      const nosing = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.032, 0.056, upperClearZ - 0.1),
        mats.dressedGraniteMat,
      );
      nosing.position.set(sx * (ux + 0.014), uy - 0.024, upperCenterZ);
      nosing.receiveShadow = true;
      nosing.userData.nonCollidable = true;

      const brassInlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.010, upperClearZ - 0.24),
        mats.polishedBrassMat,
      );
      brassInlay.position.set(sx * (ux + upperStepW * 0.5 + 0.014), uy + 0.006, upperCenterZ);
      brassInlay.userData.nonCollidable = true;

      const runner = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW - 0.032, 0.012, 1.18),
        mats.blackBasaltMat,
      );
      runner.position.set(sx * (ux - 0.018), uy + 0.007, upperCenterZ);
      runner.receiveShadow = true;
      runner.userData.nonCollidable = true;
      for (const rz of [upperCenterZ + 0.616, upperCenterZ - 0.616]) {
        const pipe = new THREE.Mesh(
          new THREE.BoxGeometry(upperStepW - 0.032, 0.014, 0.042),
          mats.burnishedGoldMat,
        );
        pipe.position.set(sx * (ux - 0.018), uy + 0.009, rz);
        pipe.userData.nonCollidable = true;
        stairsAndTerrace.add(pipe);
      }

      for (const skZ of [c.stairUpperMaxZ - 0.22, c.stairUpperMinZ + 0.22]) {
        const skirt = new THREE.Mesh(
          new THREE.BoxGeometry(upperStepW + 0.04, 0.1, 0.08),
          mats.whitePlasterMat,
        );
        skirt.position.set(sx * ux, uy + 0.045, skZ);
        skirt.userData.nonCollidable = true;
        stairsAndTerrace.add(skirt);
      }

      // Seal underside cleanly inside cheek walls without coplanar Z-fighting
      const underBaseY = s <= 9 ? c.plazaY : s <= 13 ? uy - 1.25 : c.upperTerraceY - 0.85;
      const underH = Math.max(0.35, uy - 0.44 - underBaseY);
      const underFill = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.02, underH, upperClearZ - 0.50),
        mats.blushRotundaMat,
      );
      underFill.position.set(sx * ux, underBaseY + underH * 0.5, upperCenterZ);
      underFill.userData.nonCollidable = true;

      stairsAndTerrace.add(step, nosing, brassInlay, runner, underFill);
    }

    // Smooth Sloped Cheek-Wall Stringers & Coping Beams Flanking Upper Flight
    const upperSouthSpandrelShape = new THREE.Shape();
    upperSouthSpandrelShape.moveTo(sx * c.stairLowerInnerX, c.plazaY);
    upperSouthSpandrelShape.lineTo(sx * c.stairUpperInnerX, c.plazaY);
    upperSouthSpandrelShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.12);
    upperSouthSpandrelShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.12);
    upperSouthSpandrelShape.closePath();
    const upperSouthSpandrelGeo = new THREE.ExtrudeGeometry(upperSouthSpandrelShape, {
      depth: 0.32,
      bevelEnabled: false,
    });
    upperSouthSpandrelGeo.translate(0, 0, -0.16);
    applyBoxPlanarUvs(upperSouthSpandrelGeo, 0.35);
    const upperSouthWall = new THREE.Mesh(upperSouthSpandrelGeo, mats.blushRotundaMat);
    upperSouthWall.position.z = -6.84;
    upperSouthWall.castShadow = true;
    upperSouthWall.receiveShadow = true;
    cameraOccluders.push(upperSouthWall);

    const upperSouthPlinth = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.16, 0.46, 0.42, 0.35),
      mats.dressedGraniteMat,
    );
    upperSouthPlinth.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.23, -6.84);
    upperSouthPlinth.receiveShadow = true;
    upperSouthPlinth.userData.nonCollidable = true;

    const upperSouthDado = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.08, 0.12, 0.38, 0.35),
      mats.whitePlasterMat,
    );
    upperSouthDado.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.52, -6.84);
    upperSouthDado.userData.nonCollidable = true;

    // Extend North spandrel masonry solidly all the way into rotunda outer wall (no diagonal undercut gap)
    const upperNorthWallShape = new THREE.Shape();
    upperNorthWallShape.moveTo(sx * c.stairLowerInnerX, c.plazaY);
    upperNorthWallShape.lineTo(sx * c.stairUpperInnerX, c.plazaY);
    upperNorthWallShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.12);
    upperNorthWallShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.12);
    upperNorthWallShape.closePath();
    const upperNorthWallGeo = new THREE.ExtrudeGeometry(upperNorthWallShape, {
      depth: 0.32,
      bevelEnabled: false,
    });
    upperNorthWallGeo.translate(0, 0, -0.16);
    applyBoxPlanarUvs(upperNorthWallGeo, 0.35);
    const upperNorthWall = new THREE.Mesh(upperNorthWallGeo, mats.blushRotundaMat);
    upperNorthWall.position.z = upperNorthWallZ;
    upperNorthWall.castShadow = true;
    upperNorthWall.receiveShadow = true;
    cameraOccluders.push(upperNorthWall);

    const upperNorthPlinth = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.16, 0.46, 0.42, 0.35),
      mats.dressedGraniteMat,
    );
    upperNorthPlinth.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.23, upperNorthWallZ);
    upperNorthPlinth.userData.nonCollidable = true;
    const upperNorthDado = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.08, 0.12, 0.38, 0.35),
      mats.whitePlasterMat,
    );
    upperNorthDado.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.52, upperNorthWallZ);
    upperNorthDado.userData.nonCollidable = true;

    const upperCopingShape = new THREE.Shape();
    upperCopingShape.moveTo(sx * c.stairLowerInnerX, c.stairMidY + 0.02);
    upperCopingShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.02);
    upperCopingShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.16);
    upperCopingShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.18);
    upperCopingShape.closePath();
    const upperCopingGeo = new THREE.ExtrudeGeometry(upperCopingShape, {
      depth: 0.4,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    });
    upperCopingGeo.translate(0, 0, -0.2);
    applyBoxPlanarUvs(upperCopingGeo, 0.35);

    const upperSlopeTrimShape = new THREE.Shape();
    upperSlopeTrimShape.moveTo(sx * c.stairLowerInnerX, c.stairMidY - 0.12);
    upperSlopeTrimShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.16);
    upperSlopeTrimShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.06);
    upperSlopeTrimShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY - 0.02);
    upperSlopeTrimShape.closePath();
    const upperSlopeTrimGeo = new THREE.ExtrudeGeometry(upperSlopeTrimShape, { depth: 0.38, bevelEnabled: false });
    upperSlopeTrimGeo.translate(0, 0, -0.19);
    applyBoxPlanarUvs(upperSlopeTrimGeo, 0.35);

    const upperSouthCoping = new THREE.Mesh(upperCopingGeo, mats.whitePlasterMat);
    upperSouthCoping.position.z = -6.84;
    upperSouthCoping.castShadow = true;
    upperSouthCoping.userData.nonCollidable = true;
    const upperNorthCoping = new THREE.Mesh(upperCopingGeo, mats.whitePlasterMat);
    upperNorthCoping.position.z = upperNorthWallZ;
    upperNorthCoping.castShadow = true;
    upperNorthCoping.userData.nonCollidable = true;

    const upperSouthTrim = new THREE.Mesh(upperSlopeTrimGeo, mats.dressedGraniteMat);
    upperSouthTrim.position.z = -6.84;
    upperSouthTrim.userData.nonCollidable = true;
    const upperNorthTrim = new THREE.Mesh(upperSlopeTrimGeo, mats.dressedGraniteMat);
    upperNorthTrim.position.z = upperNorthWallZ;
    upperNorthTrim.userData.nonCollidable = true;

    stairsAndTerrace.add(
      upperSouthWall,
      upperSouthPlinth,
      upperSouthDado,
      upperNorthWall,
      upperNorthPlinth,
      upperNorthDado,
      upperSouthCoping,
      upperNorthCoping,
      upperSouthTrim,
      upperNorthTrim,
    );

    // Stair-side sconce lamps omitted per stair cleanup requirement.

    // Classical Framing Pilasters & 3 Graduated Ascending Arched Niches on South Spandrel Wall (z = -6.68)
    for (const px of [13.84, 11.48, 9.22, 6.84]) {
      const topY = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (14.2 - px) / 8.8) - 0.14;
      const pilH = Math.max(0.9, topY - (c.plazaY + 0.58));
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, pilH, 0.12), mats.whitePlasterMat);
      pil.position.set(sx * px, c.plazaY + 0.58 + pilH * 0.5, -6.68);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }
    const southNicheSpecs: Array<[number, number]> = [
      [12.64, 1.44],
      [10.35, 2.24],
      [8.04, 2.98],
    ];
    for (const [nx, nicheH] of southNicheSpecs) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * nx,
        c.plazaY + 0.56,
        -6.68,
        0,
        nicheH,
        1.08,
      );
    }
    // Exposed North Spandrel Arched Niche facing North
    addStairWallArchedNiche(
      stairsAndTerrace,
      mats,
      nicheArchGeo,
      sx * 12.6,
      c.plazaY + 0.56,
      c.stairUpperMinZ - 0.12,
      Math.PI,
      1.36,
      1.04,
    );

    // Upper Arrival Sculpted Newel Piers at (sx * 5.4, y = 6.25) keeping North passage wide open
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairUpperInnerX, c.upperTerraceY, -6.8, 0.44, 1.12, false);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairUpperInnerX, c.upperTerraceY, c.stairUpperMinZ + 0.06, 0.42, 1.12, false);

    // Connected Upper Flight Guardrails anchored flush onto the sloped coping beams & pier shafts
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, c.stairUpperMinZ + 0.06),
        new THREE.Vector3(sx * c.stairUpperInnerX, c.upperTerraceY + 0.08, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.82, 0.62, 0.42, 0.22],
      true,
      0.95,
      mats.polishedBrassMat,
    );
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, -6.82),
        new THREE.Vector3(sx * c.stairUpperInnerX, c.upperTerraceY + 0.08, -6.8),
      ],
      mats.stainlessRailMat,
      [0.82, 0.62, 0.42, 0.22],
      true,
      0.95,
      mats.polishedBrassMat,
    );
  }

  // -------------------------------------------------------------------------
  // 2. UPPER TERRACE PAVING SLABS, SACRED PARIKRAMA MANDALA TRACK & RAILS
  // -------------------------------------------------------------------------
  const dzRim = c.stairUpperMinZ - c.rotundaCenterLocalZ; // +10.5m south of rotunda center
  const rxRim = Math.sqrt(c.upperTerraceOuterR * c.upperTerraceOuterR - dzRim * dzRim); // 10.0m
  const cutAngle = Math.atan2(rxRim, dzRim); // ~0.761 rad
  const deckShape = new THREE.Shape();
  deckShape.moveTo(c.balconyHalfX, -(c.balconyMaxZ - c.rotundaCenterLocalZ));
  deckShape.lineTo(c.balconyHalfX, -dzRim);
  deckShape.lineTo(rxRim, -dzRim);
  deckShape.absarc(0, 0, c.upperTerraceOuterR, -Math.PI * 0.5 + cutAngle, Math.PI * 1.5 - cutAngle, false);
  deckShape.lineTo(-c.balconyHalfX, -dzRim);
  deckShape.lineTo(-c.balconyHalfX, -(c.balconyMaxZ - c.rotundaCenterLocalZ));
  deckShape.closePath();

  const upperDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 56,
  });
  upperDeckGeo.rotateX(-Math.PI * 0.5);
  applyBoxPlanarUvs(upperDeckGeo, 0.35);

  const upperDeck = new THREE.Mesh(upperDeckGeo, mats.terracePavingMat);
  upperDeck.position.set(0, c.upperTerraceY - 0.42, c.rotundaCenterLocalZ);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  cameraOccluders.push(upperDeck);

  // Concentric Upper Parikrama Sacred Walkway Track, Brass Track Bands & Radial Mandala Rays (stepped Y to eliminate Z-fighting)
  const parikramaThetaStart = -Math.PI * 0.5 + cutAngle + 0.02;
  const parikramaThetaLen = Math.PI * 2 - cutAngle * 2 - 0.04;
  for (const [rIn, rOut, yOff, ringMat] of [
    [10.42, 10.82, 0.010, mats.dressedGraniteMat],
    [10.82, 10.89, 0.015, mats.burnishedGoldMat],
    [11.35, 11.42, 0.015, mats.burnishedGoldMat],
    [11.42, 12.56, 0.010, mats.dachiAppaBrickMat],
    [12.56, 12.63, 0.015, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const rMesh = new THREE.Mesh(
      new THREE.RingGeometry(rIn, rOut, 56, 1, parikramaThetaStart, parikramaThetaLen),
      ringMat,
    );
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(0, c.upperTerraceY + yOff, c.rotundaCenterLocalZ);
    rMesh.receiveShadow = true;
    rMesh.userData.nonCollidable = true;
    stairsAndTerrace.add(rMesh);
  }

  // 20 Radial Brass Mandala Inlay Strips raised cleanly above brick & rings (zero Z-fighting)
  const rayCount = 20;
  for (let i = 0; i < rayCount; i++) {
    const ang = cutAngle + 0.14 + (i / (rayCount - 1)) * (Math.PI * 2 - cutAngle * 2 - 0.28);
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.006, 1.24), mats.polishedBrassMat);
    ray.position.set(
      Math.sin(ang) * 11.99,
      c.upperTerraceY + 0.021,
      c.rotundaCenterLocalZ + Math.cos(ang) * 11.99,
    );
    ray.rotation.y = ang;
    ray.userData.nonCollidable = true;
    stairsAndTerrace.add(ray);
  }

  // Continuous Carved White-Marble & Granite Lingam Shelf Curb supporting all 108 Lingams
  const shelfShape = new THREE.Shape();
  const sTheta0 = -Math.PI * 0.5 + cutAngle + 0.01;
  const sTheta1 = Math.PI * 1.5 - cutAngle - 0.01;
  shelfShape.absarc(0, 0, 14.3, sTheta0, sTheta1, false);
  shelfShape.absarc(0, 0, 13.42, sTheta1, sTheta0, true);
  shelfShape.closePath();
  const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, { depth: 0.055, bevelEnabled: false, curveSegments: 52 });
  shelfGeo.rotateX(-Math.PI * 0.5);
  applyBoxPlanarUvs(shelfGeo, 0.35);
  const outerLingamShelf = new THREE.Mesh(shelfGeo, mats.dressedGraniteMat);
  outerLingamShelf.position.set(0, c.upperTerraceY, c.rotundaCenterLocalZ);
  outerLingamShelf.receiveShadow = true;
  outerLingamShelf.userData.nonCollidable = true;

  const shelfTrim = new THREE.Mesh(
    new THREE.RingGeometry(13.37, 13.45, 56, 1, sTheta0, sTheta1 - sTheta0),
    mats.burnishedGoldMat,
  );
  shelfTrim.rotation.x = -Math.PI * 0.5;
  shelfTrim.position.set(0, c.upperTerraceY + 0.065, c.rotundaCenterLocalZ);
  shelfTrim.userData.nonCollidable = true;

  const frontLingamShelf = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.055, 0.68), mats.dressedGraniteMat);
  frontLingamShelf.position.set(0, c.upperTerraceY + 0.027, -7.14);
  frontLingamShelf.receiveShadow = true;
  frontLingamShelf.userData.nonCollidable = true;
  const frontShelfTrim = new THREE.Mesh(new THREE.BoxGeometry(7.94, 0.014, 0.06), mats.burnishedGoldMat);
  frontShelfTrim.position.set(0, c.upperTerraceY + 0.042, -7.495);
  frontShelfTrim.userData.nonCollidable = true;

  // Front Viewing Balcony Sacred Padma Mandala Medallion + Twin Ornamental Corner Kalash Urns
  for (const [mRIn, mROut, mY, mMat] of [
    [0.0, 0.438, 0.014, mats.dressedGraniteMat],
    [0.44, 0.518, 0.016, mats.polishedBrassMat],
    [0.52, 0.878, 0.014, mats.dachiAppaBrickMat],
    [0.88, 1.078, 0.014, mats.dressedGraniteMat],
    [1.08, 1.18, 0.016, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const disc = new THREE.Mesh(new THREE.RingGeometry(mRIn, mROut, 32), mMat);
    disc.rotation.x = -Math.PI * 0.5;
    disc.position.set(0, c.upperTerraceY + mY, -8.55);
    disc.userData.nonCollidable = true;
    stairsAndTerrace.add(disc);
  }
  for (const bx of [-4.72, 4.72]) {
    const cornerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 12), mats.dressedGraniteMat);
    cornerBase.position.set(bx, c.upperTerraceY + 0.12, -7.28);
    cornerBase.userData.nonCollidable = true;
    const cornerUrn = createTurnedKalashUrn(mats.burnishedGoldMat, 0.62);
    cornerUrn.position.set(bx, c.upperTerraceY + 0.24, -7.28);
    cornerUrn.userData.nonCollidable = true;
    stairsAndTerrace.add(cornerBase, cornerUrn);
  }

  stairsAndTerrace.add(outerLingamShelf, shelfTrim, frontLingamShelf, frontShelfTrim);

  // Outer Stone Curb Toe-Kick + White Carved Cornice Fascia around North/Outer Terrace Arc ONLY
  const curbArcLen = Math.PI * 2 - cutAngle * 2;
  const curbGeo = new THREE.TorusGeometry(c.upperTerraceOuterR - 0.14, 0.1, 8, 52, curbArcLen);
  curbGeo.rotateX(-Math.PI * 0.5);
  const outerCurbRing = new THREE.Mesh(curbGeo, mats.whitePlasterMat);
  outerCurbRing.rotation.y = cutAngle - Math.PI * 0.5;
  outerCurbRing.position.set(0, c.upperTerraceY + 0.06, c.rotundaCenterLocalZ);
  outerCurbRing.userData.nonCollidable = true;

  const fasciaGeo = new THREE.CylinderGeometry(
    c.upperTerraceOuterR + 0.08,
    c.upperTerraceOuterR + 0.02,
    0.34,
    52,
    1,
    true,
    cutAngle,
    curbArcLen,
  );
  const outerFascia = new THREE.Mesh(fasciaGeo, mats.whitePlasterMat);
  outerFascia.position.set(0, c.upperTerraceY - 0.22, c.rotundaCenterLocalZ);
  outerFascia.userData.nonCollidable = true;

  // Front Balcony Carved White Cornice Beam & Stairwell North Rim Fascia (overlapping 2cm past upperDeck top/bottom to avoid coplanar Y)
  const frontBalconyFascia = new THREE.Mesh(
    new THREE.BoxGeometry(c.balconyHalfX * 2 + 0.22, 0.46, 0.22),
    mats.whitePlasterMat,
  );
  frontBalconyFascia.position.set(0, c.upperTerraceY - 0.21, c.balconyMaxZ - 0.06);
  frontBalconyFascia.userData.nonCollidable = true;
  stairsAndTerrace.add(frontBalconyFascia);

  const balconyCorbelGeo = createCurvedBracketGeometry(0.18, 0.44, 0.36);
  for (const sx of [-1, 1]) {
    const wellNorthFascia = new THREE.Mesh(
      new THREE.BoxGeometry(rxRim - c.balconyHalfX + 0.1, 0.46, 0.24),
      mats.whitePlasterMat,
    );
    wellNorthFascia.position.set(sx * ((rxRim + c.balconyHalfX) * 0.5), c.upperTerraceY - 0.21, c.stairUpperMinZ - 0.04);
    wellNorthFascia.userData.nonCollidable = true;

    const bCorbel = new THREE.Mesh(balconyCorbelGeo, mats.whitePlasterMat);
    bCorbel.rotation.y = 0;
    bCorbel.position.set(sx * 5.26, c.upperTerraceY - 0.56, c.balconyMaxZ - 0.06);
    bCorbel.userData.nonCollidable = true;

    stairsAndTerrace.add(wellNorthFascia, bCorbel);
  }

  stairsAndTerrace.add(upperDeck, outerCurbRing, outerFascia);

  // Continuous Multi-Rail Stainless Guardrail around Upper Terrace Arc + Carved Stone Lamp Piers
  const terraceArcPts: THREE.Vector3[] = [];
  const a0 = cutAngle + 0.015;
  const a1 = Math.PI * 2 - a0;
  const railSegs = 44;
  for (let i = 0; i <= railSegs; i++) {
    const ang = a0 + (i / railSegs) * (a1 - a0);
    terraceArcPts.push(
      new THREE.Vector3(
        Math.sin(ang) * 14.32,
        c.upperTerraceY + 0.04,
        c.rotundaCenterLocalZ + Math.cos(ang) * 14.32,
      ),
    );
  }
  addMultiRailPolyline(
    stairsAndTerrace,
    terraceArcPts,
    mats.stainlessRailMat,
    [0.96, 0.72, 0.48, 0.24],
    true,
    1.35,
    mats.polishedBrassMat,
  );

  // Sculpted Stone Baluster Piers with Alternating Golden Kalash & Glowing Heritage Lanterns along Outer Arc
  const arcPierCount = 9;
  for (let p = 0; p < arcPierCount; p++) {
    const ang = a0 + 0.18 + (p / (arcPierCount - 1)) * (a1 - a0 - 0.36);
    addSculptedNewelPier(
      stairsAndTerrace,
      mats,
      Math.sin(ang) * 14.32,
      c.upperTerraceY,
      c.rotundaCenterLocalZ + Math.cos(ang) * 14.32,
      0.42,
      1.02,
      p % 2 === 1,
    );
  }

  // Guardrails along North rim of both Stairwell cutouts connecting terraceArcPts to upper stair arrival piers
  for (const sx of [-1, 1]) {
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * Math.sin(a0) * 14.32, c.upperTerraceY + 0.04, c.rotundaCenterLocalZ + Math.cos(a0) * 14.32),
        new THREE.Vector3(sx * c.balconyHalfX, c.upperTerraceY + 0.08, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.86, 0.64, 0.42, 0.20],
      true,
      1.25,
      mats.polishedBrassMat,
    );
  }

  // Complete South Viewing Balcony Multi-Rail Guardrail connecting both arrival piers flush at z = -6.8
  addMultiRailPolyline(
    stairsAndTerrace,
    [
      new THREE.Vector3(-c.balconyHalfX, c.upperTerraceY + 0.08, -6.8),
      new THREE.Vector3(c.balconyHalfX, c.upperTerraceY + 0.08, -6.8),
    ],
    mats.stainlessRailMat,
    [0.86, 0.64, 0.42, 0.20],
    true,
    1.25,
    mats.polishedBrassMat,
  );

  // -------------------------------------------------------------------------
  // 3. 108 ULTRA-DETAILED BLACK-STONE SHIVA LINGAMS (CARVED 16-PETAL YONI, GOMUKHA SPOUT, BRASS COLLAR, TRIPUNDRA & WATER)
  // -------------------------------------------------------------------------
  const lingamPlacements = getPumdikot108LingamPlacements();

  // A) Carved White-Marble Brahma-Bhaga Pedestal + 12 Molded Lotus Shoulder Petals (y = 0.048..0.382)
  const pedSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.048),
    new THREE.Vector2(0.268, 0.048),
    new THREE.Vector2(0.258, 0.088),
    new THREE.Vector2(0.175, 0.178),
    new THREE.Vector2(0.205, 0.258),
    new THREE.Vector2(0.232, 0.318),
    new THREE.Vector2(0.275, 0.362),
    new THREE.Vector2(0.268, 0.380),
    new THREE.Vector2(0.001, 0.380),
  ]);
  const pedBodyRaw = new THREE.LatheGeometry(
    pedSpline.getPoints(24).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    32,
  );
  weldLatheSeamNormals(pedBodyRaw, 32);
  const pedParts: THREE.BufferGeometry[] = [prepDiyaGeo(pedBodyRaw)];
  pedBodyRaw.dispose();

  const pedPetalBase = createDiyaCuppedPetalGeo(0.084, 0.105, 0.013);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = pedPetalBase.clone();
    p.rotateX(0.86);
    p.rotateY(a);
    p.translate(Math.sin(a) * 0.195, 0.275, Math.cos(a) * 0.195);
    pedParts.push(p);
  }
  pedPetalBase.dispose();
  const miniPedGeo = mergeGeometries(pedParts, false)!;
  pedParts.forEach((g) => g.dispose());
  applyBoxPlanarUvs(miniPedGeo, 0.85, false);

  // B) Dressed-Granite Octagonal Plinth Base, Waist Shadow Fillet & Yoni Bearing Pad
  const graniteBase = prepDiyaGeo(new THREE.CylinderGeometry(0.285, 0.305, 0.048, 8));
  graniteBase.rotateY(Math.PI / 8);
  graniteBase.translate(0, 0.024, 0);

  const graniteWaist = prepDiyaGeo(new THREE.TorusGeometry(0.180, 0.011, 8, 28));
  graniteWaist.rotateX(Math.PI * 0.5);
  graniteWaist.translate(0, 0.178, 0);

  const granitePad = prepDiyaGeo(new THREE.CylinderGeometry(0.242, 0.264, 0.022, 32));
  granitePad.translate(0, 0.391, 0);

  const miniPedGraniteGeo = mergeGeometries([graniteBase, graniteWaist, granitePad], false)!;
  graniteBase.dispose();
  graniteWaist.dispose();
  granitePad.dispose();
  applyBoxPlanarUvs(miniPedGraniteGeo, 1.4, false);

  // C) Carved Black-Basalt Yoni Peetha / Jaladhari: 16-Petal Vishva-Padma + Turned Basin + Notched Rim + Open U-Channel Gomukha Spout
  const yoniLowerSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.402),
    new THREE.Vector2(0.228, 0.402),
    new THREE.Vector2(0.236, 0.422),
    new THREE.Vector2(0.200, 0.448),
    new THREE.Vector2(0.232, 0.472),
    new THREE.Vector2(0.194, 0.476),
    new THREE.Vector2(0.122, 0.476),
    new THREE.Vector2(0.110, 0.486),
    new THREE.Vector2(0.001, 0.486),
  ]);
  const yoniLowerRaw = new THREE.LatheGeometry(
    yoniLowerSpline.getPoints(22).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    32,
  );
  weldLatheSeamNormals(yoniLowerRaw, 32);

  // Upper rim wall notched cleanly around +Z (phi = 0) so the spout channel opens unobstructed
  const yoniUpperSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.194, 0.470),
    new THREE.Vector2(0.228, 0.470),
    new THREE.Vector2(0.248, 0.494),
    new THREE.Vector2(0.238, 0.518),
    new THREE.Vector2(0.208, 0.518),
    new THREE.Vector2(0.194, 0.484),
    new THREE.Vector2(0.194, 0.470),
  ]);
  const yoniUpperRaw = new THREE.LatheGeometry(
    yoniUpperSpline.getPoints(16).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)),
    30,
    0.20,
    Math.PI * 2 - 0.40,
  );

  const yoniParts: THREE.BufferGeometry[] = [prepDiyaGeo(yoniLowerRaw), prepDiyaGeo(yoniUpperRaw)];
  yoniLowerRaw.dispose();
  yoniUpperRaw.dispose();

  const yoniPetalBase = createDiyaCuppedPetalGeo(0.052, 0.086, 0.012);
  for (let i = 1; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const p = yoniPetalBase.clone();
    p.rotateX(0.84);
    p.rotateY(a);
    p.translate(Math.sin(a) * 0.214, 0.416, Math.cos(a) * 0.214);
    yoniParts.push(p);
  }
  yoniPetalBase.dispose();

  // Contoured U-channel Pranala / Gomukha water spout extending +Z (bevel 0.005 shifts floor to 0.477, walls to ±0.033)
  const spoutShape = new THREE.Shape();
  spoutShape.moveTo(-0.076, 0.452);
  spoutShape.lineTo(0.076, 0.452);
  spoutShape.lineTo(0.068, 0.513);
  spoutShape.lineTo(0.042, 0.513);
  spoutShape.lineTo(0.038, 0.472);
  spoutShape.lineTo(-0.038, 0.472);
  spoutShape.lineTo(-0.042, 0.513);
  spoutShape.lineTo(-0.068, 0.513);
  spoutShape.closePath();
  const spoutRaw = new THREE.ExtrudeGeometry(spoutShape, {
    depth: 0.170,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  spoutRaw.translate(0, 0, 0.180);
  yoniParts.push(prepDiyaGeo(spoutRaw));
  spoutRaw.dispose();

  // Smooth curved under-spout basalt corbel bracket seated cleanly above granitePad (y >= 0.403)
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0.188, 0.408);
  corbelShape.lineTo(0.214, 0.408);
  corbelShape.quadraticCurveTo(0.280, 0.426, 0.350, 0.452);
  corbelShape.lineTo(0.350, 0.458);
  corbelShape.lineTo(0.188, 0.458);
  corbelShape.closePath();
  const spoutCorbelRaw = new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.098,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  spoutCorbelRaw.translate(0, 0, -0.049);
  spoutCorbelRaw.rotateY(-Math.PI * 0.5);
  yoniParts.push(prepDiyaGeo(spoutCorbelRaw));
  spoutCorbelRaw.dispose();

  // Beaded basalt side rims + Makara lip finials along Pranala spout
  for (const sgn of [-1, 1]) {
    const rimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sgn * 0.056, 0.518, 0.208),
      new THREE.Vector3(sgn * 0.054, 0.518, 0.280),
      new THREE.Vector3(sgn * 0.050, 0.515, 0.348),
    ]);
    yoniParts.push(prepDiyaGeo(new THREE.TubeGeometry(rimCurve, 10, 0.0075, 6, false)));
    const lipBead = prepDiyaGeo(new THREE.SphereGeometry(0.0105, 8, 6));
    lipBead.translate(sgn * 0.050, 0.515, 0.350);
    yoniParts.push(lipBead);
  }

  const miniYoniGeo = mergeGeometries(yoniParts, false)!;
  yoniParts.forEach((g) => g.dispose());
  applyBoxPlanarUvs(miniYoniGeo, 2.2, false);

  // D) Smooth Hemispherical-Domed Black Basalt / Shaligram Shiva Lingam (y = 0.478..0.776)
  const lingamSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.478),
    new THREE.Vector2(0.104, 0.478),
    new THREE.Vector2(0.104, 0.502),
    new THREE.Vector2(0.093, 0.516),
    new THREE.Vector2(0.094, 0.605),
    new THREE.Vector2(0.088, 0.675),
    new THREE.Vector2(0.080, 0.708),
    new THREE.Vector2(0.066, 0.738),
    new THREE.Vector2(0.046, 0.760),
    new THREE.Vector2(0.022, 0.772),
    new THREE.Vector2(0.001, 0.776),
  ]);
  const lingamPts = lingamSpline.getPoints(28).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const miniLingamGeo = new THREE.LatheGeometry(lingamPts, 32);
  weldLatheSeamNormals(miniLingamGeo, 32);
  const lingUv = miniLingamGeo.getAttribute('uv');
  for (let i = 0; i < lingUv.count; i++) {
    lingUv.setXY(i, lingUv.getX(i) * 1.4, lingUv.getY(i) * 0.65);
  }
  lingUv.needsUpdate = true;

  const polishedLingamMat = getCachedMaterial(mats, 'pumdikot108:polishedLingamBasalt', () =>
    new THREE.MeshPhysicalMaterial({
      map: mats.blackBasaltMat.map,
      normalMap: mats.blackBasaltMat.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      color: 0x22201f,
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 0.55,
      clearcoatRoughness: 0.14,
    }),
  );

  // E) Burnished Brass Collar, Pedestal Gold Rim Fillet, Yoni Lip Trim & Spout Inlay
  const brassShrineParts: THREE.BufferGeometry[] = [];
  const pedGoldFillet = prepDiyaGeo(new THREE.TorusGeometry(0.265, 0.006, 8, 32));
  pedGoldFillet.rotateX(Math.PI * 0.5);
  pedGoldFillet.translate(0, 0.384, 0);
  brassShrineParts.push(pedGoldFillet);

  const yoniRimGold = prepDiyaGeo(new THREE.TorusGeometry(0.223, 0.0055, 8, 32, Math.PI * 2 - 0.42));
  yoniRimGold.rotateX(Math.PI * 0.5);
  yoniRimGold.rotateY(Math.PI * 1.5 - 0.21);
  yoniRimGold.translate(0, 0.522, 0);
  brassShrineParts.push(yoniRimGold);

  const lingamCollar = prepDiyaGeo(new THREE.TorusGeometry(0.106, 0.0095, 10, 32));
  lingamCollar.rotateX(Math.PI * 0.5);
  lingamCollar.translate(0, 0.500, 0);
  brassShrineParts.push(lingamCollar);

  const collarStudBase = prepDiyaGeo(new THREE.SphereGeometry(0.0055, 6, 5));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const stud = collarStudBase.clone();
    stud.translate(Math.sin(a) * 0.109, 0.505, Math.cos(a) * 0.109);
    brassShrineParts.push(stud);
  }
  collarStudBase.dispose();

  const spoutInlay = prepDiyaGeo(new THREE.BoxGeometry(0.028, 0.008, 0.145));
  spoutInlay.translate(0, 0.479, 0.268);
  brassShrineParts.push(spoutInlay);

  const miniLingamBrassGeo = mergeGeometries(brassShrineParts, false)!;
  brassShrineParts.forEach((g) => g.dispose());

  // F) Sacred Silver-White Vibhuti Tripundra Stripes & Crimson Kumkum Tilak facing -Z (worshippers + diya)
  const tripundraParts: THREE.BufferGeometry[] = [];
  for (const ty of [0.625, 0.642, 0.659]) {
    const stripe = prepDiyaGeo(new THREE.TorusGeometry(0.0915, 0.0038, 6, 16, Math.PI * 0.44));
    stripe.rotateX(Math.PI * 0.5);
    stripe.rotateY(Math.PI * 0.72);
    stripe.translate(0, ty, 0);
    tripundraParts.push(stripe);
  }
  const miniTripundraGeo = mergeGeometries(tripundraParts, false)!;
  tripundraParts.forEach((g) => g.dispose());

  const miniTilakGeo = prepDiyaGeo(new THREE.SphereGeometry(0.011, 10, 8));
  miniTilakGeo.scale(0.85, 1.45, 0.45);
  miniTilakGeo.translate(0, 0.642, -0.0925);

  // G) Glistening Sacred Abhisheka Water Sheen inside Carved Yoni Basin & Pranala Channel (single seamless ShapeGeometry)
  const waterSpoutAng = Math.asin(0.026 / 0.194);
  const waterSpoutStartZ = Math.sqrt(0.194 * 0.194 - 0.026 * 0.026);
  const waterShape = new THREE.Shape();
  waterShape.moveTo(0.026, -waterSpoutStartZ);
  waterShape.absarc(
    0,
    0,
    0.194,
    -Math.PI * 0.5 + waterSpoutAng,
    Math.PI * 1.5 - waterSpoutAng,
    false,
  );
  waterShape.lineTo(-0.026, -0.348);
  waterShape.lineTo(0.026, -0.348);
  waterShape.closePath();
  const waterHole = new THREE.Path();
  waterHole.absarc(0, 0, 0.110, 0, Math.PI * 2, true);
  waterShape.holes.push(waterHole);

  const miniYoniWaterRaw = new THREE.ShapeGeometry(waterShape, 28);
  miniYoniWaterRaw.rotateX(-Math.PI * 0.5);
  miniYoniWaterRaw.translate(0, 0.492, 0);
  const miniYoniWaterGeo = prepDiyaGeo(miniYoniWaterRaw);
  miniYoniWaterRaw.dispose();

  const waterSheenMat = getCachedMaterial(mats, 'pumdikot108:abhishekaWater', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x6ec6e8,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.56,
    }),
  );

  const diyaParts = getBrassLotusDiyaParts(mats);
  const miniPedInst = new THREE.InstancedMesh(miniPedGeo, mats.whitePlasterMat, lingamPlacements.length);
  const miniPedGraniteInst = new THREE.InstancedMesh(miniPedGraniteGeo, mats.dressedGraniteMat, lingamPlacements.length);
  const miniYoniInst = new THREE.InstancedMesh(miniYoniGeo, mats.blackBasaltMat, lingamPlacements.length);
  const miniLingamInst = new THREE.InstancedMesh(miniLingamGeo, polishedLingamMat, lingamPlacements.length);
  const miniLingamBrassInst = new THREE.InstancedMesh(miniLingamBrassGeo, mats.burnishedGoldMat, lingamPlacements.length);
  const miniTripundraInst = new THREE.InstancedMesh(miniTripundraGeo, mats.silverMoonMat, lingamPlacements.length);
  const miniTilakInst = new THREE.InstancedMesh(miniTilakGeo, mats.crimsonGateMat, lingamPlacements.length);
  const miniYoniWaterInst = new THREE.InstancedMesh(miniYoniWaterGeo, waterSheenMat, lingamPlacements.length);

  const miniDiyoFootInst = new THREE.InstancedMesh(diyaParts.bronzeFootGeo, mats.agedBronzeMat, lingamPlacements.length);
  const miniDiyoInst = new THREE.InstancedMesh(diyaParts.brassCupGeo, mats.polishedBrassMat, lingamPlacements.length);
  const miniDiyoTrimInst = new THREE.InstancedMesh(diyaParts.giltPetalsGeo, mats.burnishedGoldMat, lingamPlacements.length);
  const miniDiyoGheeInst = new THREE.InstancedMesh(diyaParts.gheeGeo, diyaParts.gheeMat, lingamPlacements.length);
  const miniDiyoWickInst = new THREE.InstancedMesh(diyaParts.wickGeo, diyaParts.wickMat, lingamPlacements.length);
  const miniDiyoCharInst = new THREE.InstancedMesh(diyaParts.charGeo, diyaParts.charMat, lingamPlacements.length);
  const miniDiyoEmberInst = new THREE.InstancedMesh(diyaParts.emberGeo, diyaParts.emberMat, lingamPlacements.length);
  const miniFlameInst = new THREE.InstancedMesh(diyaParts.volumetricFlameGeo, diyaParts.flameShaderMat, lingamPlacements.length);
  const miniHaloInst = new THREE.InstancedMesh(diyaParts.haloGeo, diyaParts.haloShaderMat, lingamPlacements.length);

  const all108Insts = [
    miniPedInst,
    miniPedGraniteInst,
    miniYoniInst,
    miniLingamInst,
    miniLingamBrassInst,
    miniTripundraInst,
    miniTilakInst,
    miniYoniWaterInst,
    miniDiyoFootInst,
    miniDiyoInst,
    miniDiyoTrimInst,
    miniDiyoGheeInst,
    miniDiyoWickInst,
    miniDiyoCharInst,
    miniDiyoEmberInst,
    miniFlameInst,
    miniHaloInst,
  ];
  for (const inst of all108Insts) {
    inst.userData.nonCollidable = true;
  }

  const shelfBaseY = c.upperTerraceY + 0.055;
  lingamPlacements.forEach((lp, idx) => {
    dummy.rotation.set(0, lp.angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(lp.localX, shelfBaseY, lp.localZ);
    dummy.updateMatrix();
    miniPedInst.setMatrixAt(idx, dummy.matrix);
    miniPedGraniteInst.setMatrixAt(idx, dummy.matrix);
    miniYoniInst.setMatrixAt(idx, dummy.matrix);
    miniLingamInst.setMatrixAt(idx, dummy.matrix);
    miniLingamBrassInst.setMatrixAt(idx, dummy.matrix);
    miniTripundraInst.setMatrixAt(idx, dummy.matrix);
    miniTilakInst.setMatrixAt(idx, dummy.matrix);
    miniYoniWaterInst.setMatrixAt(idx, dummy.matrix);

    // Place ultra-detailed brass Padma-Diyos cleanly on the terrace floor facing each Shiva Lingam
    const inwardX = lp.localX - Math.sin(lp.angle) * 0.48;
    const inwardZ = lp.localZ - Math.cos(lp.angle) * 0.48;
    dummy.position.set(inwardX, c.upperTerraceY + 0.008, inwardZ);
    dummy.updateMatrix();
    miniDiyoFootInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoTrimInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoGheeInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoWickInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoCharInst.setMatrixAt(idx, dummy.matrix);
    miniDiyoEmberInst.setMatrixAt(idx, dummy.matrix);
    miniFlameInst.setMatrixAt(idx, dummy.matrix);
    miniHaloInst.setMatrixAt(idx, dummy.matrix);
  });
  for (const inst of all108Insts) {
    inst.computeBoundingSphere();
  }

  stairsAndTerrace.add(...all108Insts);
  return stairsAndTerrace;
}

export function buildPumdikotMainDomeAndGanesh(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  cameraOccluders: THREE.Object3D[],
): THREE.Group {
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, c.upperTerraceY, c.rotundaCenterLocalZ);

  // -------------------------------------------------------------------------
  // 1. ZERO-OVERLAP ARCHITECTURAL DRUM WITH 24 CARVED SHRINE BAYS & DIYAS
  // -------------------------------------------------------------------------
  const drumPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(c.domeRadius + 0.42, 0.0),
    new THREE.Vector2(c.domeRadius + 0.38, 0.28),
    new THREE.Vector2(c.domeRadius + 0.2, 0.38),
    new THREE.Vector2(c.domeRadius + 0.02, 0.4),
    new THREE.Vector2(c.domeRadius + 0.02, 1.42),
    new THREE.Vector2(c.domeRadius + 0.34, 1.46),
    new THREE.Vector2(c.domeRadius + 0.4, 1.66),
    new THREE.Vector2(0.0, 1.66),
  ];
  const drumGeo = new THREE.LatheGeometry(drumPts, 56);
  weldLatheSeamNormals(drumGeo, 56);
  const domeDrum = new THREE.Mesh(drumGeo, mats.whitePlasterMat);
  domeDrum.castShadow = true;
  domeDrum.receiveShadow = true;
  cameraOccluders.push(domeDrum);
  domeGroup.add(domeDrum);

  const drumGraniteBase = new THREE.Mesh(
    new THREE.CylinderGeometry(c.domeRadius + 0.44, c.domeRadius + 0.46, 0.28, 56, 1, true),
    mats.dressedGraniteMat,
  );
  drumGraniteBase.position.y = 0.14;
  cameraOccluders.push(drumGraniteBase);
  const drumLowerGoldFillet = new THREE.Mesh(
    new THREE.TorusGeometry(c.domeRadius + 0.22, 0.036, 8, 56),
    mats.burnishedGoldMat,
  );
  drumLowerGoldFillet.rotation.x = Math.PI * 0.5;
  drumLowerGoldFillet.position.y = 0.38;
  drumLowerGoldFillet.userData.nonCollidable = true;
  const drumGoldBelt = new THREE.Mesh(
    new THREE.TorusGeometry(c.domeRadius + 0.39, 0.056, 8, 56),
    mats.burnishedGoldMat,
  );
  drumGoldBelt.rotation.x = Math.PI * 0.5;
  drumGoldBelt.position.y = 1.54;
  cameraOccluders.push(drumGoldBelt);
  domeGroup.add(drumGraniteBase, drumLowerGoldFillet, drumGoldBelt);

  // 24 Strictly Bounded Carved Shrine Bays, Fluted Pilasters, Cusped Arches & Crown Kalash Finials
  const drumBayCount = 24;
  const drumArchGeo = createCuspedArchSpandrelGeo(1.32, 0.34, 1.04, 0.26, 0.08);
  for (let i = 0; i < drumBayCount; i++) {
    const a = (i / drumBayCount) * Math.PI * 2;
    const pilGroup = new THREE.Group();
    pilGroup.position.set(Math.sin(a) * (c.domeRadius + 0.14), 0.38, Math.cos(a) * (c.domeRadius + 0.14));
    pilGroup.rotation.y = a;

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), mats.dressedGraniteMat);
    pBase.position.y = 0.06;
    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.18), mats.whitePlasterMat);
    pShaft.position.y = 0.54;
    const pFlute = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.2), mats.blushRotundaMat);
    pFlute.position.y = 0.54;
    const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), mats.burnishedGoldMat);
    pNeck.position.y = 0.96;
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.24), mats.whitePlasterMat);
    pCap.position.y = 1.02;
    const pFinial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.22);
    pFinial.position.set(0, 1.28, 0.12);
    pFinial.userData.nonCollidable = true;
    pilGroup.add(pBase, pShaft, pFlute, pNeck, pCap, pFinial);
    domeGroup.add(pilGroup);
    cameraOccluders.push(pilGroup);

    const midA = a + Math.PI / drumBayCount;
    const bay = new THREE.Group();
    bay.position.set(Math.sin(midA) * (c.domeRadius + 0.08), 0.38, Math.cos(midA) * (c.domeRadius + 0.08));
    bay.rotation.y = midA;

    const frameBacking = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 0.04), mats.blushRotundaMat);
    frameBacking.position.set(0, 0.5, 0.01);
    const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.8, 0.05), mats.nicheBackstoneMat);
    nicheBack.position.set(0, 0.48, 0.03);
    for (const sx of [-0.62, 0.62]) {
      const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.84, 8), mats.whitePlasterMat);
      jamb.position.set(sx, 0.46, 0.07);
      jamb.userData.nonCollidable = true;
      bay.add(jamb);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.32), mats.whitePlasterMat);
    sill.position.set(0, 0.06, 0.14);
    const arch = new THREE.Mesh(drumArchGeo, mats.whitePlasterMat);
    arch.position.set(0, 0.64, 0.07);
    arch.userData.nonCollidable = true;
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), mats.burnishedGoldMat);
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(0, 0.44, 0.07);
    boss.userData.nonCollidable = true;
    const diya = createBrassLotusDiya(mats, undefined, 0.80);
    diya.position.set(0, 0.10, 0.185);

    bay.add(frameBacking, nicheBack, sill, arch, boss, diya);
    domeGroup.add(bay);
    cameraOccluders.push(bay);
  }

  // -------------------------------------------------------------------------
  // 2. WATERTIGHT RIBBED DOME, 3 ASTRAGAL BELTS & HARMIKA LOTUS CROWN
  // -------------------------------------------------------------------------
  const domeHemisphere = new THREE.Mesh(
    new THREE.SphereGeometry(c.domeRadius, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.515),
    mats.ribbedDomeMat,
  );
  domeHemisphere.position.y = 1.25;
  domeHemisphere.scale.set(1.0, 0.82, 1.0);
  domeHemisphere.castShadow = true;
  domeHemisphere.receiveShadow = true;
  cameraOccluders.push(domeHemisphere);
  domeGroup.add(domeHemisphere);

  // 3 Concentric Marble & Gold Molding Belts with Golden Lotus Bosses wrapping cleanly outside the Dome Ribs
  for (const beltPhi of [1.3, 1.08, 0.86]) {
    const baseR = c.domeRadius * Math.sin(beltPhi);
    const beltR = baseR + 0.042;
    const beltY = 1.25 + c.domeRadius * 0.82 * Math.cos(beltPhi);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(beltR, 0.082, 10, 60), mats.whitePlasterMat);
    belt.rotation.x = Math.PI * 0.5;
    belt.position.y = beltY;
    belt.userData.nonCollidable = true;
    const goldFillet = new THREE.Mesh(new THREE.TorusGeometry(baseR + 0.112, 0.028, 8, 60), mats.burnishedGoldMat);
    goldFillet.rotation.x = Math.PI * 0.5;
    goldFillet.position.y = beltY + 0.045;
    goldFillet.userData.nonCollidable = true;
    domeGroup.add(belt, goldFillet);

    const studCount = 40;
    for (let s = 0; s < studCount; s++) {
      const sa = (s / studCount) * Math.PI * 2 + 0.15;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.goldMat);
      stud.position.set(Math.sin(sa) * (baseR + 0.128), beltY + 0.005, Math.cos(sa) * (baseR + 0.128));
      stud.userData.nonCollidable = true;
      domeGroup.add(stud);
    }
  }

  // 20 Raised Double-Profiled Marble & Gold Meridian Ribs centered symmetrically between the 10 Dormer Skylights
  const ribCount = 20;
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2 + 0.15 + Math.PI / ribCount;
    const ribPts: THREE.Vector3[] = [];
    const spinePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = THREE.MathUtils.lerp(Math.PI * 0.495, 0.72, s / 14);
      const r = c.domeRadius * Math.sin(phi) + 0.018;
      const y = 1.25 + c.domeRadius * 0.82 * Math.cos(phi);
      ribPts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
      spinePts.push(new THREE.Vector3(Math.sin(a) * (r + 0.060), y, Math.cos(a) * (r + 0.060)));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 16, 0.068, 8, false),
      mats.whitePlasterMat,
    );
    rib.castShadow = true;
    rib.userData.nonCollidable = true;
    const goldSpine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 16, 0.020, 6, false),
      mats.burnishedGoldMat,
    );
    goldSpine.userData.nonCollidable = true;
    domeGroup.add(rib, goldSpine);
  }

  // Monumental Upper Harmika Crown Drum & Collar Skirt Seated Watertight onto the Dome Peak
  const crownBaseY = 7.22;
  const crownTopY = c.domeCrownY - c.upperTerraceY; // 9.35m
  const harmikaPts = [
    new THREE.Vector2(0.0, crownBaseY - 0.34),
    new THREE.Vector2(6.95, crownBaseY - 0.34),
    new THREE.Vector2(7.24, crownBaseY + 0.04),
    new THREE.Vector2(6.92, crownBaseY + 0.24),
    new THREE.Vector2(6.58, crownBaseY + 0.38),
    new THREE.Vector2(6.32, crownBaseY + 0.48),
    new THREE.Vector2(6.32, crownTopY - 0.48),
    new THREE.Vector2(6.58, crownTopY - 0.32),
    new THREE.Vector2(6.62, crownTopY - 0.1),
    new THREE.Vector2(6.14, crownTopY + 0.04),
    new THREE.Vector2(0.0, crownTopY + 0.04),
  ];
  const harmikaGeo = new THREE.LatheGeometry(harmikaPts, 56);
  weldLatheSeamNormals(harmikaGeo, 56);
  const harmikaDrum = new THREE.Mesh(harmikaGeo, mats.whitePlasterMat);
  harmikaDrum.castShadow = true;
  harmikaDrum.receiveShadow = true;
  cameraOccluders.push(harmikaDrum);
  domeGroup.add(harmikaDrum);

  for (const [ry, rr, rTube, rMat] of [
    [crownBaseY + 0.06, 7.25, 0.075, mats.burnishedGoldMat],
    [crownBaseY + 0.38, 6.62, 0.055, mats.goldMat],
    [crownTopY - 0.42, 6.56, 0.055, mats.goldMat],
    [crownTopY - 0.12, 6.64, 0.078, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, rTube, 10, 56), rMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    ring.userData.nonCollidable = true;
    domeGroup.add(ring);
  }

  // 24 Engaged Harmika Pilasters, Correctly Oriented Shrine Bays, Lamps & Lotus Guard-Finials
  const crownSegs = 24;
  const harmikaArchGeo = createCuspedArchSpandrelGeo(1.06, 0.28, 0.82, 0.22, 0.06);
  for (let i = 0; i < crownSegs; i++) {
    const a = (i / crownSegs) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.12, 0.22), mats.whitePlasterMat);
    pil.position.set(Math.sin(a) * 6.38, crownBaseY + 1.06, Math.cos(a) * 6.38);
    pil.rotation.y = a;
    pil.userData.nonCollidable = true;

    const kalashBoss = createTurnedKalashUrn(mats.burnishedGoldMat, 0.28);
    kalashBoss.position.set(Math.sin(a) * 6.48, crownTopY - 0.1, Math.cos(a) * 6.48);
    kalashBoss.userData.nonCollidable = true;

    const midA = a + Math.PI / crownSegs;
    const hBay = new THREE.Group();
    hBay.position.set(Math.sin(midA) * 6.35, crownBaseY + 0.52, Math.cos(midA) * 6.35);
    hBay.rotation.y = midA;

    const relief = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.88, 0.05), mats.blushRotundaMat);
    relief.position.set(0, 0.54, 0.0);
    const darkNiche = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.05), mats.nicheBackstoneMat);
    darkNiche.position.set(0, 0.52, 0.02);
    const hArch = new THREE.Mesh(harmikaArchGeo, mats.whitePlasterMat);
    hArch.position.set(0, 0.66, 0.05);
    const lotusChakra = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14), mats.goldMat);
    lotusChakra.rotation.x = Math.PI * 0.5;
    lotusChakra.position.set(0, 0.48, 0.06);
    const hSill = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 0.30), mats.whitePlasterMat);
    hSill.position.set(0, 0.115, 0.13);
    const crownDiya = createBrassLotusDiya(mats, undefined, 0.76);
    crownDiya.position.set(0, 0.15, 0.172);

    hBay.add(relief, darkNiche, hSill, hArch, lotusChakra, crownDiya);
    hBay.traverse((o) => {
      o.userData.nonCollidable = true;
    });
    domeGroup.add(pil, kalashBoss, hBay);
  }

  // -------------------------------------------------------------------------
  // 3. 10 FLUSH-SEATED ARCHITECTURAL GAVAKSHA DORMER SKYLIGHTS (MARBLE & GOLD)
  // -------------------------------------------------------------------------
  const dormerHoodShape = new THREE.Shape();
  dormerHoodShape.moveTo(-0.98, 0);
  dormerHoodShape.lineTo(0.98, 0);
  dormerHoodShape.lineTo(0, 0.68);
  dormerHoodShape.closePath();
  const dormerHoodGeo = new THREE.ExtrudeGeometry(dormerHoodShape, { depth: 2.35, bevelEnabled: false });
  dormerHoodGeo.translate(0, 0, -2.12);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const skGroup = new THREE.Group();
    const skR = c.domeRadius * 0.805;
    skGroup.position.set(Math.sin(a) * skR, 6.24, Math.cos(a) * skR);
    skGroup.rotation.y = a;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.31, 2.18), mats.whitePlasterMat);
    housing.position.set(0, 0.005, -0.94);
    housing.castShadow = true;

    // Seat gable hood cleanly above goldArchTrim with zero coplanar bottom/front faces or slope intersection
    const gableHood = new THREE.Mesh(dormerHoodGeo, mats.whitePlasterMat);
    gableHood.position.set(0, 0.655, 0.08);

    const frameRim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.24, 0.14), mats.whitePlasterMat);
    frameRim.position.set(0, -0.02, 0.18);

    const goldArchTrim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.085, 0.24), mats.burnishedGoldMat);
    goldArchTrim.position.set(0, 0.625, 0.22);

    for (const px of [-0.73, 0.73]) {
      const sPil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.16, 0.16), mats.whitePlasterMat);
      sPil.position.set(px, 0.01, 0.215);
      sPil.userData.nonCollidable = true;
      skGroup.add(sPil);
    }

    const sillLedge = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.38), mats.dressedGraniteMat);
    sillLedge.position.set(0, -0.64, 0.19);

    const skPane = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.96), mats.stainedWindowMat);
    skPane.position.set(0, 0, 0.265);

    for (const mx of [-0.32, 0, 0.32]) {
      const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.96, 0.052), mats.burnishedGoldMat);
      mBar.position.set(mx, 0, 0.294);
      mBar.userData.nonCollidable = true;
      skGroup.add(mBar);
    }
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.044), mats.burnishedGoldMat);
    hBar.position.set(0, 0, 0.292);

    const finial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.34);
    finial.position.set(0, 1.315, 0.14);

    for (const dec of [goldArchTrim, sillLedge, skPane, hBar, finial]) {
      dec.userData.nonCollidable = true;
    }
    skGroup.add(housing, gableHood, frameRim, goldArchTrim, sillLedge, skPane, hBar, finial);
    cameraOccluders.push(housing, gableHood, frameRim);
    domeGroup.add(skGroup);
  }

  return domeGroup;
}
