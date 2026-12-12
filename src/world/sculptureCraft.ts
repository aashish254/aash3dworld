import * as THREE from 'three';

const _cavityTmp = new THREE.Color();
const _loftA = new THREE.Vector3();
const _loftB = new THREE.Vector3();
const _loftC = new THREE.Vector3();
const _loftColor = new THREE.Color();

/**
 * Paints a per-vertex gold/bronze cavity gradient onto a geometry. Shared by the
 * Deer sculpture and Pashupatinath Nandi, which previously carried identical copies.
 */
export function applyCavityGradient(
  geo: THREE.BufferGeometry,
  cavityAt: (i: number, pos: THREE.BufferAttribute) => number,
  darkC: THREE.Color,
  midC: THREE.Color,
  brightC: THREE.Color,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const cav = THREE.MathUtils.clamp(cavityAt(i, pos), 0, 1);
    if (cav > 0.5) {
      _cavityTmp.lerpColors(midC, darkC, (cav - 0.5) * 2.0);
    } else {
      _cavityTmp.lerpColors(brightC, midC, cav * 2.0);
    }
    colors[i * 3] = _cavityTmp.r;
    colors[i * 3 + 1] = _cavityTmp.g;
    colors[i * 3 + 2] = _cavityTmp.b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

/**
 * Lofts an anatomical tube along a Catmull-Rom spine with per-section dorsal/lateral
 * radii and a baked cavity colour gradient. Shared by the Deer and Nandi sculptures.
 */
export function createAnatomicalLoftGeo(
  curve: THREE.CatmullRomCurve3,
  uSteps: number,
  vSteps: number,
  sampleSection: (u: number, theta: number) => {
    dorsalR: number;
    lateralR: number;
    dorsalShift?: number;
    cavity?: number;
  },
  darkC: THREE.Color,
  midC: THREE.Color,
  brightC: THREE.Color,
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(uSteps);
  const rightRef = new THREE.Vector3(0, 0, 1);

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const p = pts[i];
    const tangent = curve.getTangentAt(u).normalize();
    const dorsal = _loftA.crossVectors(rightRef, tangent).normalize();
    const right = _loftB.crossVectors(tangent, dorsal).normalize();

    for (let j = 0; j <= vSteps; j++) {
      const v = j / vSteps;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const sec = sampleSection(u, theta);
      const dOff = sec.dorsalShift ?? 0;
      const dCoord = cosT * sec.dorsalR + dOff;
      const rCoord = sinT * sec.lateralR;

      _loftC
        .copy(p)
        .addScaledVector(dorsal, dCoord)
        .addScaledVector(right, rCoord);
      positions.push(_loftC.x, _loftC.y, _loftC.z);
      uvs.push(v, u);

      const cav = THREE.MathUtils.clamp(sec.cavity ?? 0.35, 0, 1);
      if (cav > 0.5) {
        _loftColor.lerpColors(midC, darkC, (cav - 0.5) * 2.0);
      } else {
        _loftColor.lerpColors(brightC, midC, cav * 2.0);
      }
      colors.push(_loftColor.r, _loftColor.g, _loftColor.b);
    }
  }

  const stride = vSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const startCenterIdx = positions.length / 3;
  const p0 = pts[0];
  const s0 = sampleSection(0, 0);
  const t0 = curve.getTangentAt(0).normalize();
  const d0 = _loftA.crossVectors(rightRef, t0).normalize();
  _loftC.copy(p0).addScaledVector(d0, s0.dorsalShift ?? 0);
  positions.push(_loftC.x, _loftC.y, _loftC.z);
  uvs.push(0.5, 0);
  colors.push(darkC.r, darkC.g, darkC.b);

  const endCenterIdx = positions.length / 3;
  const pN = pts[uSteps];
  const sN = sampleSection(1, 0);
  const tN = curve.getTangentAt(1).normalize();
  const dN = _loftA.crossVectors(rightRef, tN).normalize();
  _loftC.copy(pN).addScaledVector(dN, sN.dorsalShift ?? 0);
  positions.push(_loftC.x, _loftC.y, _loftC.z);
  uvs.push(0.5, 1);
  colors.push(midC.r, midC.g, midC.b);

  for (let j = 0; j < vSteps; j++) {
    indices.push(startCenterIdx, j + 1, j);
    const base = uSteps * stride;
    indices.push(endCenterIdx, base + j, base + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
/**
 * Generates a continuous smooth 3D limb loft with Bishop parallel-transport frames,
 * rounded hemispherical terminal domes (eliminating exposed flat cylinder cutoffs),
 * and welded seam normals.
 */
export function createContinuousLimbGeo(
  curve: THREE.CatmullRomCurve3,
  radiusAt: (t: number, theta: number) => number,
  tubularSegments = 38,
  radialSegments = 16,
  capStartDome = true,
  capEndDome = true,
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(tubularSegments);
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegments; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegments).normalize());
  }

  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const ref = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(tangents[0], ref).normalize();
  const b0 = new THREE.Vector3().crossVectors(tangents[0], n0).normalize();
  normals.push(n0);
  binormals.push(b0);

  const axis = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 1; i <= tubularSegments; i++) {
    const prevN = normals[i - 1].clone();
    axis.crossVectors(tangents[i - 1], tangents[i]);
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
      q.setFromAxisAngle(axis, angle);
      prevN.applyQuaternion(q).normalize();
    }
    const bi = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    normals.push(prevN);
    binormals.push(bi);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushRing = (
    center: THREE.Vector3,
    n: THREE.Vector3,
    b: THREE.Vector3,
    tCoord: number,
    radFn: (theta: number) => number,
  ) => {
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const r = Math.max(0.001, radFn(theta));
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      positions.push(
        center.x + r * (cosT * n.x + sinT * b.x),
        center.y + r * (cosT * n.y + sinT * b.y),
        center.z + r * (cosT * n.z + sinT * b.z),
      );
      uvs.push(v, tCoord);
    }
  };

  let ringCount = 0;
  if (capStartDome) {
    for (const frac of [0.25, 0.65]) {
      const c = pts[0].clone().addScaledVector(tangents[0], -radiusAt(0, 0) * (1 - frac) * 0.55);
      const scale = Math.sqrt(Math.max(0.05, 1 - (1 - frac) * (1 - frac)));
      pushRing(c, normals[0], binormals[0], 0, (th) => radiusAt(0, th) * scale);
      ringCount++;
    }
  }

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    pushRing(pts[i], normals[i], binormals[i], t, (th) => radiusAt(t, th));
    ringCount++;
  }

  if (capEndDome) {
    const last = tubularSegments;
    for (const frac of [0.65, 0.25]) {
      const c = pts[last].clone().addScaledVector(tangents[last], radiusAt(1, 0) * (1 - frac) * 0.55);
      const scale = Math.sqrt(Math.max(0.05, 1 - (1 - frac) * (1 - frac)));
      pushRing(c, normals[last], binormals[last], 1, (th) => radiusAt(1, th) * scale);
      ringCount++;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const startCenterIdx = positions.length / 3;
  const startCapOffset = capStartDome ? -radiusAt(0, 0) * 0.55 : 0;
  positions.push(
    pts[0].x + tangents[0].x * startCapOffset,
    pts[0].y + tangents[0].y * startCapOffset,
    pts[0].z + tangents[0].z * startCapOffset,
  );
  uvs.push(0.5, 0);

  const endCenterIdx = positions.length / 3;
  const lastPt = pts[tubularSegments];
  const endCapOffset = capEndDome ? radiusAt(1, 0) * 0.55 : 0;
  positions.push(
    lastPt.x + tangents[tubularSegments].x * endCapOffset,
    lastPt.y + tangents[tubularSegments].y * endCapOffset,
    lastPt.z + tangents[tubularSegments].z * endCapOffset,
  );
  uvs.push(0.5, 1);

  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
    const base = (ringCount - 1) * stride;
    indices.push(endCenterIdx, base + j, base + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldLoftSeamNormals(geo, ringCount - 1, radialSegments);
  return geo;
}

/** Welds seam vertex normals across j=0 and j=vSteps for any (uSteps+1)*(vSteps+1) UV-wrapped loft. */
export function weldLoftSeamNormals(geo: THREE.BufferGeometry, uSteps: number, vSteps: number): void {
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!norm) return;
  const stride = vSteps + 1;
  for (let i = 0; i <= uSteps; i++) {
    const idxA = i * stride;
    const idxB = i * stride + vSteps;
    if (idxB >= norm.count) break;
    const nx = norm.getX(idxA) + norm.getX(idxB);
    const ny = norm.getY(idxA) + norm.getY(idxB);
    const nz = norm.getZ(idxA) + norm.getZ(idxB);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(idxA, nx / len, ny / len, nz / len);
    norm.setXYZ(idxB, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}
