import { smoothstep } from './mathCraft';
import { OPEN_SOURCE_MONUMENTS } from '../data/openSourceData';
export type EastPrecinctId =
  | 'vit-vellore-tower'
  | 'aniflow-studio'
  | 'agent-infra-monolith'
  | 'nova-experience-campus'
  | 'recruiter-beacon';

export interface PrecinctRectCollider {
  id: string;
  lx: number;
  lz: number;
  halfX: number;
  halfZ: number;
}

export interface PrecinctCircleCollider {
  id: string;
  lx: number;
  lz: number;
  radius: number;
}

export interface PrecinctGateSpec {
  side: 'west' | 'east' | 'north' | 'south';
  halfWidth: number;
}

export interface EastPortfolioPrecinctSpec {
  id: EastPrecinctId;
  centerX: number;
  centerZ: number;
  halfX: number;
  halfZ: number;
  groundY: number;
  plazaY: number;
  gateHalfW: number;
  connectedSides: ReadonlyArray<'west' | 'east' | 'north' | 'south'>;
  openPerimeter?: boolean;
  rects: ReadonlyArray<PrecinctRectCollider>;
  circles: ReadonlyArray<PrecinctCircleCollider>;
  raisedSteps?: ReadonlyArray<{
    lx: number;
    lz: number;
    halfX: number;
    halfZ: number;
    y: number;
  }>;
}

/**
 * Deterministic 16 open-source upstream organization sections arranged in quadrants
 * across the expanded far-east Open Source Sanctuary around (488, 96).
 */
export interface OpenSourceOrgSteleMeta {
  id: string;
  owner: string;
  repo: string;
  prs: number;
  accent: string;
  lx: number;
  lz: number;
  courtHalfX: number;
  courtHalfZ: number;
}

export const OPEN_SOURCE_ORG_STELES: ReadonlyArray<OpenSourceOrgSteleMeta> = OPEN_SOURCE_MONUMENTS
  .filter((m) => m.kind === 'org-stele')
  .map((m) => ({
    id: m.id,
    owner: m.owner,
    repo: m.repos.map((r) => r.shortName).join(' · '),
    prs: m.mergedPRs,
    accent: m.accent,
    lx: m.lx,
    lz: m.lz,
    courtHalfX: m.courtHalfX,
    courtHalfZ: m.courtHalfZ,
  }));

const OPEN_SOURCE_SECTION_WALL_RECTS: ReadonlyArray<PrecinctRectCollider> = (() => {
  const rects: PrecinctRectCollider[] = [];
  for (const m of OPEN_SOURCE_MONUMENTS) {
    if (m.kind === 'github-hub') continue;
    const doorHalfX = m.kind === 'org-stele' ? 2.8 : 3.6;
    const doorHalfZ = m.kind === 'org-stele' ? 2.6 : 3.2;
    const armHalfX = (m.courtHalfX - doorHalfX) * 0.5 + 0.12;
    const armMidX = (doorHalfX + m.courtHalfX) * 0.5;
    const armHalfZ = (m.courtHalfZ - doorHalfZ) * 0.5 + 0.12;
    const armMidZ = (doorHalfZ + m.courtHalfZ) * 0.5;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        rects.push({
          id: `oss-court-curb-ns-${m.id}-${sx}-${sz}`,
          lx: m.lx + sx * armMidX,
          lz: m.lz + sz * m.courtHalfZ,
          halfX: armHalfX,
          halfZ: 0.36,
        });
        rects.push({
          id: `oss-court-curb-ew-${m.id}-${sx}-${sz}`,
          lx: m.lx + sx * m.courtHalfX,
          lz: m.lz + sz * armMidZ,
          halfX: 0.36,
          halfZ: armHalfZ,
        });
      }
    }
  }
  return rects;
})();

export interface ProjectPavilionSpec {
  id: string;
  name: string;
  tag: string;
  stack: string;
  metric: string;
  accent: string;
  lx: number;
  lz: number;
  halfX: number;
  halfZ: number;
}

export const PROJECTS_FOUNDRY_PAVILIONS: ReadonlyArray<ProjectPavilionSpec> = [
  // NW Quadrant
  {
    id: 'aniflow',
    name: 'AniFlow',
    tag: 'v0.1.0 · Webtoon-to-Video',
    stack: 'Python · YOLOv8 · Ollama · FFmpeg',
    metric: 'Local OCR + Voice + Video Synth',
    accent: '#38bdf8',
    lx: -21.0,
    lz: -19.0,
    halfX: 4.1,
    halfZ: 3.7,
  },
  {
    id: 'agentvault',
    name: 'AgentVault',
    tag: 'v0.1.0 · AI Firewall',
    stack: 'Go · Seatbelt · Ed25519 · YAML',
    metric: '103 Attack Variants Blocked',
    accent: '#ef4444',
    lx: -11.0,
    lz: -19.0,
    halfX: 3.9,
    halfZ: 3.5,
  },
  // NE Quadrant
  {
    id: 'limen',
    name: 'Limen',
    tag: 'v0.1.1 PyPI · Proxy Gate',
    stack: 'Python · Zero-Dep · Laya Client',
    metric: 'System-One Policy Before Spend',
    accent: '#10b981',
    lx: 11.0,
    lz: -19.0,
    halfX: 3.9,
    halfZ: 3.5,
  },
  {
    id: 'burn',
    name: 'burn',
    tag: 'v1.0.0 · Token Ledger',
    stack: 'Node.js · Zero-Dep · ULP 1.0 · CLI',
    metric: 'Deterministic Budget Governance',
    accent: '#f59e0b',
    lx: 21.0,
    lz: -19.0,
    halfX: 4.1,
    halfZ: 3.7,
  },
  // SW Quadrant
  {
    id: 'originlayer',
    name: 'OriginLayer',
    tag: 'Forensics · Patent-Backed',
    stack: 'Next.js 14 · FastAPI · PyTorch · DCT',
    metric: '7 Parallel Forensic Signals',
    accent: '#a78bfa',
    lx: -21.0,
    lz: 18.0,
    halfX: 4.1,
    halfZ: 3.7,
  },
  {
    id: 'myna',
    name: 'Myna',
    tag: 'ONNX Decision Engine',
    stack: 'PyTorch · ONNX · Pointer Probe',
    metric: 'Zero-Re-Read In-Browser',
    accent: '#22d3ee',
    lx: -11.0,
    lz: 18.0,
    halfX: 3.9,
    halfZ: 3.5,
  },
  // SE Quadrant
  {
    id: 'spillover',
    name: 'Spillover',
    tag: 'v0.1.0 · Cloud Rebalancer',
    stack: 'Python · Drive API · SQLite',
    metric: 'Hash-Verified File Migration',
    accent: '#34d399',
    lx: 11.0,
    lz: 18.0,
    halfX: 3.9,
    halfZ: 3.5,
  },
  {
    id: 'stratmate',
    name: 'StratMate',
    tag: 'Mobile Alliance Planner',
    stack: 'Expo · React Native · TS · Neon',
    metric: 'Multi-Team Tactical Scheduler',
    accent: '#f472b6',
    lx: 21.0,
    lz: 18.0,
    halfX: 4.1,
    halfZ: 3.7,
  },
];

export const RESEARCH_HAND_STONE_WORLD = {
  x: 108 - 6.8,
  z: -28 + 5.2,
} as const;

export const EAST_PORTFOLIO_PRECINCTS: Record<EastPrecinctId, EastPortfolioPrecinctSpec> = {
  'vit-vellore-tower': {
    id: 'vit-vellore-tower',
    centerX: 108,
    centerZ: -28,
    halfX: 28,
    halfZ: 28,
    groundY: 0.2,
    plazaY: 0.3,
    gateHalfW: 3.8,
    connectedSides: ['west', 'east', 'south'],
    rects: [
      { id: 'vit-clock-tower-plinth', lx: 0, lz: 0, halfX: 4.5, halfZ: 4.5 },
      { id: 'vit-gate-main-monolith', lx: -13.9, lz: -15.8, halfX: 3.4, halfZ: 2.0 },
      { id: 'vit-degree-lectern', lx: -9.5, lz: -11.4, halfX: 1.9, halfZ: 0.9 },
      { id: 'kmss-stone-statue', lx: 14.8, lz: -16.0, halfX: 3.05, halfZ: 2.45 },
      { id: 'kmss-degree-lectern', lx: 18.4, lz: -11.2, halfX: 1.9, halfZ: 0.9 },
      { id: 'edu-lectern-systems', lx: -11.2, lz: 11.0, halfX: 1.65, halfZ: 0.85 },
      { id: 'patent-bsafe-stone-statue', lx: -14.5, lz: 15.5, halfX: 3.05, halfZ: 2.55 },
      { id: 'edu-bench-sw', lx: -14.5, lz: 20.2, halfX: 1.6, halfZ: 0.65 },
      { id: 'edu-lectern-vit-patents', lx: 14.5, lz: 9.8, halfX: 1.85, halfZ: 0.85 },
      { id: 'patent-origin-stone-statue', lx: 14.5, lz: 15.5, halfX: 3.05, halfZ: 2.55 },
      { id: 'edu-bench-se', lx: 20.2, lz: 15.5, halfX: 0.65, halfZ: 1.6 },
      { id: 'vit-entrance-stele', lx: -24.2, lz: -5.4, halfX: 1.5, halfZ: 0.9 },
    ],
    circles: [
      { id: 'research-hand-stone-pedestal', lx: -6.8, lz: 5.2, radius: 0.95 },
      { id: 'edu-tree-nw', lx: -22.8, lz: -22.8, radius: 0.85 },
      { id: 'edu-tree-ne', lx: 22.8, lz: -22.8, radius: 0.85 },
      { id: 'edu-tree-sw', lx: -22.8, lz: 22.8, radius: 0.85 },
      { id: 'edu-tree-se', lx: 22.8, lz: 22.8, radius: 0.85 },
    ],
  },

  'aniflow-studio': {
    id: 'aniflow-studio',
    centerX: 268,
    centerZ: -72,
    halfX: 34,
    halfZ: 32,
    groundY: 0.2,
    plazaY: 0.3,
    gateHalfW: 4.0,
    connectedSides: ['west', 'south'],
    rects: [
      { id: 'systems-foundry-atrium', lx: 0, lz: 0, halfX: 4.6, halfZ: 4.6 },
      ...PROJECTS_FOUNDRY_PAVILIONS.map((p) => ({
        id: `pavilion-${p.id}`,
        lx: p.lx,
        lz: p.lz,
        halfX: p.halfX,
        halfZ: p.halfZ,
      })),
      { id: 'projects-entrance-stele', lx: -30.2, lz: -5.6, halfX: 1.5, halfZ: 0.9 },
    ],
    circles: [
      { id: 'compute-rack-nw', lx: -6.8, lz: -6.8, radius: 1.15 },
      { id: 'compute-rack-ne', lx: 6.8, lz: -6.8, radius: 1.15 },
      { id: 'compute-rack-sw', lx: -6.8, lz: 6.8, radius: 1.15 },
      { id: 'compute-rack-se', lx: 6.8, lz: 6.8, radius: 1.15 },
    ],
  },

  'agent-infra-monolith': {
    id: 'agent-infra-monolith',
    centerX: 488,
    centerZ: 96,
    halfX: 94,
    halfZ: 78,
    groundY: 0.2,
    plazaY: 0.3,
    gateHalfW: 4.5,
    connectedSides: ['west', 'north'],
    rects: [
      { id: 'github-hub-altar', lx: 0, lz: 0, halfX: 4.6, halfZ: 4.6 },
      { id: 'oss-entrance-stele', lx: -89.2, lz: -6.2, halfX: 1.5, halfZ: 0.9 },
      ...OPEN_SOURCE_SECTION_WALL_RECTS,
    ],
    circles: [
      // 4 Grand Corner Sanctuary Wings (Joined Orgs: code-charity & locvel; Top Owners: NandhaKishorM & Meta)
      ...OPEN_SOURCE_MONUMENTS
        .filter((m) => m.kind === 'joined-org' || m.kind === 'hero-owner')
        .map((m) => ({
          id: `hero-monument-${m.id}`,
          lx: m.lx,
          lz: m.lz,
          radius: 4.6,
        })),
      // 16 Individual Upstream Organization Monuments
      ...OPEN_SOURCE_ORG_STELES.map((s) => ({
        id: `org-stele-${s.id}`,
        lx: s.lx,
        lz: s.lz,
        radius: 1.55,
      })),
      // 21 Interactive Fingerprint Verification Stone Pillars (1 Central GitHub + 4 Hero + 16 Org)
      ...OPEN_SOURCE_MONUMENTS.map((m) => ({
        id: `oss-fp-pillar-${m.id}`,
        lx: m.pillarLx,
        lz: m.pillarLz,
        radius: m.kind === 'org-stele' ? 0.78 : 0.85,
      })),
    ],
  },

  'nova-experience-campus': {
    id: 'nova-experience-campus',
    centerX: 132,
    centerZ: 146,
    halfX: 27,
    halfZ: 26,
    groundY: 0.2,
    plazaY: 0.3,
    gateHalfW: 3.8,
    connectedSides: ['west', 'east', 'south'],
    rects: [
      { id: 'nova-software-studio', lx: -14.5, lz: -12.5, halfX: 6.2, halfZ: 5.0 },
      { id: 'nepal-telecom-yard', lx: 14.5, lz: -12.5, halfX: 6.2, halfZ: 5.0 },
      { id: 'nepal-telecom-logo-statue', lx: 5.95, lz: -11.4, halfX: 1.65, halfZ: 1.35 },
      { id: 'experience-entrance-stele', lx: -23.2, lz: -5.2, halfX: 1.5, halfZ: 0.9 },
    ],
    circles: [
      { id: 'career-timeline-obelisk', lx: 0, lz: 0, radius: 3.3 },
      { id: 'ibm-ms-tata-certs-orrery', lx: -14.5, lz: 12.5, radius: 3.68 },
      { id: 'deloitte-triad-orrery', lx: 14.5, lz: 12.5, radius: 3.68 },
    ],
  },

  'recruiter-beacon': {
    id: 'recruiter-beacon',
    centerX: 142,
    centerZ: 296,
    halfX: 25,
    halfZ: 25,
    groundY: 0.2,
    plazaY: 0.3,
    gateHalfW: 3.8,
    connectedSides: ['west', 'north', 'south'],
    rects: [
      { id: 'diplomatic-postbox-portico', lx: -8.8, lz: 7.2, halfX: 2.3, halfZ: 1.9 },
      { id: 'contact-ledger-kiosk', lx: 8.8, lz: 7.2, halfX: 2.3, halfZ: 1.9 },
      { id: 'contact-entrance-stele', lx: -21.2, lz: -5.2, halfX: 1.5, halfZ: 0.9 },
    ],
    circles: [
      { id: 'signal-observatory-tower', lx: 0, lz: 0, radius: 4.1 },
      { id: 'channel-github', lx: -11.5, lz: -10.5, radius: 1.25 },
      { id: 'channel-linkedin', lx: -5.8, lz: -14.5, radius: 1.25 },
      { id: 'channel-leetcode', lx: 5.8, lz: -14.5, radius: 1.25 },
      { id: 'channel-youtube', lx: 11.5, lz: -10.5, radius: 1.25 },
      { id: 'channel-email', lx: -14.5, lz: 12.5, radius: 1.25 },
      { id: 'channel-website', lx: 14.5, lz: 12.5, radius: 1.25 },
    ],
  },
};

export const EAST_PORTFOLIO_PRECINCT_LIST: ReadonlyArray<EastPortfolioPrecinctSpec> =
  Object.values(EAST_PORTFOLIO_PRECINCTS);

/**
 * Returns the matching East portfolio precinct when (x, z) falls inside its
 * fenced compound footprint expanded uniformly by `pad` meters.
 */
export function findEastPortfolioPrecinctAt(
  x: number,
  z: number,
  pad = 0,
): EastPortfolioPrecinctSpec | null {
  for (let i = 0; i < EAST_PORTFOLIO_PRECINCT_LIST.length; i++) {
    const p = EAST_PORTFOLIO_PRECINCT_LIST[i];
    if (
      Math.abs(x - p.centerX) <= p.halfX + pad &&
      Math.abs(z - p.centerZ) <= p.halfZ + pad
    ) {
      return p;
    }
  }
  return null;
}

export function isInEastPortfolioPrecinct(x: number, z: number, pad = 0): boolean {
  return findEastPortfolioPrecinctAt(x, z, pad) !== null;
}

/**
 * Smoothly flattens terrain to `groundY = 0.20m` across the full rectangular footprint
 * and outer transition skirt of each East portfolio precinct.
 */
export function carveEastPortfolioGround(x: number, z: number, baseH: number): number {
  let h = baseH;
  for (let i = 0; i < EAST_PORTFOLIO_PRECINCT_LIST.length; i++) {
    const p = EAST_PORTFOLIO_PRECINCT_LIST[i];
    const lx = x - p.centerX;
    const lz = z - p.centerZ;
    const outX = Math.max(0, Math.abs(lx) - (p.halfX + 6.5));
    const outZ = Math.max(0, Math.abs(lz) - (p.halfZ + 6.5));
    const dist = Math.hypot(outX, outZ);
    if (dist < 22) {
      const blend = 1 - smoothstep(0, 22, dist);
      h = h + (p.groundY - h) * blend;
    }
  }
  return h;
}

function getConnectedApronElevation(
  p: EastPortfolioPrecinctSpec,
  lx: number,
  lz: number,
): number | null {
  for (let i = 0; i < p.connectedSides.length; i++) {
    const side = p.connectedSides[i];
    let along = 0;
    let perpAbs = 0;
    let halfSpan = 0;
    if (side === 'west') {
      along = -lx;
      perpAbs = Math.abs(lz);
      halfSpan = p.halfX;
    } else if (side === 'east') {
      along = lx;
      perpAbs = Math.abs(lz);
      halfSpan = p.halfX;
    } else if (side === 'north') {
      along = -lz;
      perpAbs = Math.abs(lx);
      halfSpan = p.halfZ;
    } else {
      along = lz;
      perpAbs = Math.abs(lx);
      halfSpan = p.halfZ;
    }

    if (perpAbs <= p.gateHalfW + 0.5 && along >= halfSpan && along <= halfSpan + 6.4) {
      if (along <= halfSpan + 4.8) return p.plazaY;
      const t = 1 - (along - (halfSpan + 4.8)) / 1.6;
      return p.groundY + (p.plazaY - p.groundY) * Math.max(0, Math.min(1, t));
    }
  }
  return null;
}

/**
 * Returns the exact paved plaza / step elevation inside any East portfolio complex
 * (or connected gate threshold aprons), or null when outside.
 */
export function getEastPortfolioSurfaceY(x: number, z: number): number | null {
  const p = findEastPortfolioPrecinctAt(x, z, 6.6);
  if (!p) return null;

  const lx = x - p.centerX;
  const lz = z - p.centerZ;

  if (Math.abs(lx) > p.halfX || Math.abs(lz) > p.halfZ) {
    return getConnectedApronElevation(p, lx, lz);
  }

  return p.plazaY;
}

export function isInEastPortfolioHardSurface(x: number, z: number): boolean {
  return getEastPortfolioSurfaceY(x, z) !== null;
}

/**
 * Exact architectural & perimeter fence collision checks for all 5 scaled-up
 * East portfolio campuses. Connected gate gaps remain open so roads and
 * interior cardinal cross-boulevards stay smoothly walkable.
 */
export function isEastPortfolioWalkable(x: number, z: number): boolean {
  const p = findEastPortfolioPrecinctAt(x, z, 5.2);
  if (!p) return true;

  const lx = x - p.centerX;
  const lz = z - p.centerZ;

  // Outer gate apron side bollards / curbs
  for (let i = 0; i < p.connectedSides.length; i++) {
    const side = p.connectedSides[i];
    const along =
      side === 'west'
        ? -lx
        : side === 'east'
          ? lx
          : side === 'north'
            ? -lz
            : lz;
    const perpAbs = side === 'west' || side === 'east' ? Math.abs(lz) : Math.abs(lx);
    const halfSpan = side === 'west' || side === 'east' ? p.halfX : p.halfZ;
    if (
      along >= halfSpan + 0.6 &&
      along <= halfSpan + 5.0 &&
      Math.abs(perpAbs - (p.gateHalfW + 0.35)) <= 0.36
    ) {
      return false;
    }
  }

  // Compound perimeter masonry-and-iron fence + gatehouse stone pylons (skipped for open-perimeter gardens)
  if (!p.openPerimeter) {
    const wallPad = 0.62;
    if (
      Math.abs(Math.abs(lx) - p.halfX) <= wallPad &&
      Math.abs(lz) <= p.halfZ + wallPad &&
      Math.abs(lz) > p.gateHalfW
    ) {
      return false;
    }
    if (
      Math.abs(Math.abs(lz) - p.halfZ) <= wallPad &&
      Math.abs(lx) <= p.halfX + wallPad &&
      Math.abs(lx) > p.gateHalfW
    ) {
      return false;
    }
  }

  if (Math.abs(lx) > p.halfX || Math.abs(lz) > p.halfZ) {
    return true;
  }

  // Internal building & pavilion footprints
  for (let i = 0; i < p.rects.length; i++) {
    const r = p.rects[i];
    if (Math.abs(lx - r.lx) <= r.halfX && Math.abs(lz - r.lz) <= r.halfZ) {
      return false;
    }
  }

  // Cylindrical / polygonal domes, steles, and towers
  for (let i = 0; i < p.circles.length; i++) {
    const c = p.circles[i];
    if (Math.hypot(lx - c.lx, lz - c.lz) <= c.radius) {
      return false;
    }
  }

  return true;
}
