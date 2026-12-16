import { PROJECTS_FOUNDRY_PILLAR_SPOTS } from '../world/portfolioCampusData';

export const FOUNDRY_PRECINCT_CENTER = {
  x: 268,
  z: -72,
} as const;

export interface ProjectPipelineStage {
  stage: string;
  module: string;
  detail: string;
}

export interface ProjectMetricItem {
  label: string;
  value: string;
}

export interface ProjectLinkItem {
  label: string;
  url: string;
}

export interface ProjectFoundryEntry {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  category: string;
  stack: string[];
  metric: string;
  accent: string;
  sculptureTitle: string;
  architectureSummary: string;
  highlights: string[];
  metrics: ProjectMetricItem[];
  pipeline: ProjectPipelineStage[];
  links: ProjectLinkItem[];
  pillarLx: number;
  pillarLz: number;
  lookAtLx: number;
  lookAtLz: number;
  pillarScale: number;
}

const PILLAR_SPOT_BY_ID = Object.fromEntries(
  PROJECTS_FOUNDRY_PILLAR_SPOTS.map((p) => [p.id, p]),
);

function getCourtPillarPlacement(id: string): {
  pillarLx: number;
  pillarLz: number;
  lookAtLx: number;
  lookAtLz: number;
  pillarScale: number;
} {
  const spot = PILLAR_SPOT_BY_ID[id];
  if (!spot) {
    return { pillarLx: -5.85, pillarLz: 2.65, lookAtLx: 0, lookAtLz: 0, pillarScale: 1.04 };
  }
  return {
    pillarLx: spot.pillarLx,
    pillarLz: spot.pillarLz,
    lookAtLx: spot.lookAtLx,
    lookAtLz: spot.lookAtLz,
    pillarScale: spot.pillarScale,
  };
}

export const PROJECTS_FOUNDRY_ENTRIES: ProjectFoundryEntry[] = [
  {
    id: 'foundry-hub',
    name: 'Systems & Projects Foundry',
    subtitle: '8 Flagship Local-First AI, Security, Forensics & Developer Systems',
    tag: 'Sovereign Index · 8 Builds',
    category: 'Systems Architecture',
    stack: ['Python', 'Go', 'TypeScript', 'Rust/ONNX', 'PyTorch', 'FastAPI', 'Expo'],
    metric: '8 Production Systems · Zero Cloud Lock-In',
    accent: '#38bdf8',
    sculptureTitle: 'Sovereign Foundry Astrolabe Rotunda & Cryo-Bus Array',
    architectureSummary:
      'Open-air kinetic systems showcase anchored by the parabolic-ribbed Sovereign Astrolabe Rotunda and four liquid-cooled cryo-telemetry spires. Every court represents a real engineered codebase spanning autonomous security firewalls, deterministic LLM token governance, local webtoon-to-video synthesis, image forensics, in-browser ONNX routing, cloud drive rebalancing, and mobile scheduling.',
    highlights: [
      'Deterministic safety & governance: fail-closed local proxies (AgentVault, Limen) and ULP 1.0 token budget ledger (burn)',
      'Applied computer vision & zero-re-read ML: local manga/video synthesis (AniFlow), 7-signal DCT forensics (OriginLayer), and ONNX pointer probing (Myna)',
      'Cross-platform personal & operational tools: hash-verified Google Drive rebalancer (Spillover) and Expo tactical alliance planner (StratMate)',
    ],
    metrics: [
      { label: 'Flagship Systems', value: '8 Builds' },
      { label: 'Primary Languages', value: 'Python · Go · TS' },
      { label: 'Core Philosophy', value: 'Local-First' },
      { label: 'Verification Pillars', value: '9 Interactive' },
    ],
    pipeline: [
      {
        stage: '01. Agent Governance & Firewalls',
        module: 'AgentVault · Limen · burn',
        detail:
          'Pre-execution policy gates, macOS Seatbelt / Ed25519 signing, and ULP 1.0 deterministic spend caps before tokens leave local boundaries.',
      },
      {
        stage: '02. Local Inference & Media Synthesis',
        module: 'AniFlow · Myna · OriginLayer',
        detail:
          'YOLOv8 + Ollama voice/video rendering, zero-re-read ONNX pointer probes inside the browser, and 7-signal frequency/DCT forgery forensics.',
      },
      {
        stage: '03. Cloud & Field Coordination',
        module: 'Spillover · StratMate',
        detail:
          'SQLite-journaled SHA-256 cloud storage rebalancing across Drive accounts plus offline-resilient Expo mobile team strategy coordination.',
      },
    ],
    links: [
      { label: 'All Projects · Portfolio', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('foundry-hub'),
  },
  {
    id: 'aniflow',
    name: 'AniFlow',
    subtitle: 'Local Webtoon-to-Video Synthesis Pipeline with Vision OCR & Voice Acting',
    tag: 'v0.1.0 · Webtoon-to-Video',
    category: 'Local Multimodal Media',
    stack: ['Python', 'YOLOv8', 'MangaOCR', 'Ollama', 'Kokoro TTS', 'FFmpeg'],
    metric: '100% Local OCR + Voice + 1080p Render',
    accent: '#38bdf8',
    sculptureTitle: 'Kinetic Storyboard Zoetrope & Twin-Reel Cinema Projector',
    architectureSummary:
      'End-to-end offline pipeline that slices vertical webtoon & manga strips into individual panels, detects speech bubbles via YOLOv8, extracts Japanese/English dialogue with MangaOCR, assigns character-consistent dialogue attribution via local Ollama models, synthesizes expressive speech audio, and composites animated Ken Burns camera pans with FFmpeg.',
    highlights: [
      'Automated vertical strip slicing with white-gutter seam detection so panels never tear mid-artwork',
      'YOLOv8 speech-bubble bounding detection paired with MangaOCR & local LLM speaker disambiguation',
      'Deterministic FFmpeg timeline assembly with subtitles, multi-voice audio tracks, and zero external cloud API costs',
    ],
    metrics: [
      { label: 'Vision Detector', value: 'YOLOv8' },
      { label: 'Dialogue Reasoner', value: 'Ollama Local' },
      { label: 'Video Compositor', value: 'FFmpeg' },
      { label: 'Cloud Dependency', value: 'Zero (Offline)' },
    ],
    pipeline: [
      {
        stage: '01. Panel Segmentation',
        module: 'Strip Slicer & Gutter Analyzer',
        detail: 'Detects horizontal gutter transitions across high-res vertical webtoon chapters to isolate individual frames cleanly.',
      },
      {
        stage: '02. Bubble Detection & OCR',
        module: 'YOLOv8 + MangaOCR',
        detail: 'Locates speech balloons in reading order and transcribes clean text lines while filtering SFX noise.',
      },
      {
        stage: '03. Dialogue Attribution',
        module: 'Ollama Local LLM',
        detail: 'Infers character speaker turns, narrative captions, and pacing durations from scene context.',
      },
      {
        stage: '04. Voice & FFmpeg Render',
        module: 'Neural TTS + Motion Panning',
        detail: 'Generates per-character voice clips and renders smooth 60fps zoom/pan camera tracks synchronized to subtitles.',
      },
    ],
    links: [
      { label: 'GitHub Repository', url: 'https://github.com/aashish254/Aniflow' },
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
    ],
    ...getCourtPillarPlacement('aniflow'),
  },
  {
    id: 'agentvault',
    name: 'AgentVault',
    subtitle: 'Zero-Trust Cryptographic Firewall & Sandboxed Execution Guard for AI Agents',
    tag: 'v0.1.0 · AI Firewall',
    category: 'Agent Security',
    stack: ['Go', 'macOS Seatbelt', 'Ed25519', 'YAML Policy', 'Audit Ledger'],
    metric: '103 Attack Variants Blocked',
    accent: '#ef4444',
    sculptureTitle: 'Orbital Aegis Containment Ring & 6-Blade Iris Firewall',
    architectureSummary:
      'High-assurance execution boundary built in Go that intercepts agent tool calls, shell spawns, filesystem writes, and outbound network egress before an autonomous runtime can touch host resources. Every allowed invocation is verified against declarative YAML capabilities, wrapped in OS-level Seatbelt/sandbox profiles, and attested with Ed25519 cryptographic receipts.',
    highlights: [
      'Validated against a red-team suite of 103 prompt-injection, path-traversal, and data-exfiltration attack variants',
      'Single-binary Go daemon with sub-millisecond YAML capability matching & deny-by-default path rules',
      'Tamper-evident Ed25519 signed execution audit trail paired with native OS sandbox enforcement',
    ],
    metrics: [
      { label: 'Attacks Blocked', value: '103 Variants' },
      { label: 'Runtime Engine', value: 'Go Binary' },
      { label: 'Attestation', value: 'Ed25519' },
      { label: 'Policy Format', value: 'YAML Strict' },
    ],
    pipeline: [
      {
        stage: '01. Call Interception',
        module: 'Capability Proxy Gate',
        detail: 'Intercepts every tool, shell, and HTTP request emitted by local or frontier coding agents.',
      },
      {
        stage: '02. Policy Evaluation',
        module: 'Declarative YAML Engine',
        detail: 'Evaluates path canonicalization, SSRF CIDR blocks, env-secret redaction, and allowlisted binaries.',
      },
      {
        stage: '03. OS Sandbox Binding',
        module: 'macOS Seatbelt Isolation',
        detail: 'Spawns approved child processes inside least-privilege sandbox profiles with read/write scope locks.',
      },
      {
        stage: '04. Cryptographic Receipt',
        module: 'Ed25519 Signed Ledger',
        detail: 'Appends immutable action hashes & decision signatures for reproducible post-run incident forensics.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('agentvault'),
  },
  {
    id: 'limen',
    name: 'Limen',
    subtitle: 'Zero-Dependency System-One Proxy Threshold Before Spend or Execution',
    tag: 'v0.1.1 PyPI · Proxy Gate',
    category: 'LLM Governance',
    stack: ['Python', 'PyPI Package', 'Zero-Dep Stdlib', 'Laya Client'],
    metric: 'System-One Policy Before Spend',
    accent: '#10b981',
    sculptureTitle: 'System-One Threshold Gate & Bifurcated Signal Pendulum',
    architectureSummary:
      'Published Python PyPI library (`limen`) acting as a lightweight System-One threshold proxy between autonomous agent loops and expensive upstream model APIs. Runs pure-stdlib invariant checks, token/cost estimation, and fail-closed abstention guards before a single remote API byte is billed.',
    highlights: [
      'Zero external runtime dependencies — pure Python standard library for instant cold starts and supply-chain safety',
      'First-class integration with Laya abstention/routing flows to halt low-confidence or out-of-policy prompts locally',
      'Drop-in transparent HTTP/client wrapper with deterministic request/response ledger hooks',
    ],
    metrics: [
      { label: 'Distribution', value: 'PyPI v0.1.1' },
      { label: 'Dependencies', value: '0 External' },
      { label: 'Decision Stage', value: 'Pre-Spend' },
      { label: 'Companion', value: 'Laya Client' },
    ],
    pipeline: [
      {
        stage: '01. Envelope Inspection',
        module: 'Zero-Dep Request Parser',
        detail: 'Parses model payload, prompt length, and tool schema using zero third-party packages.',
      },
      {
        stage: '02. Threshold Verification',
        module: 'Fail-Closed Gate',
        detail: 'Applies deterministic token ceilings, schema assertions, and abstention checks prior to network dial.',
      },
      {
        stage: '03. Bifurcated Dispatch',
        module: 'Pass / Abstain Bifurcation',
        detail: 'Routes verified traffic cleanly upstream while short-circuiting unsafe or over-budget calls locally.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('limen'),
  },
  {
    id: 'burn',
    name: 'burn',
    subtitle: 'Deterministic ULP 1.0 Token Budget Ledger & Spend Circuit Breaker',
    tag: 'v1.0.0 · Token Ledger',
    category: 'FinOps & Metering',
    stack: ['Node.js', 'Zero-Dep CLI', 'ULP 1.0 Spec', 'Atomic Ledger'],
    metric: 'Deterministic Budget Governance',
    accent: '#f59e0b',
    sculptureTitle: 'ULP 1.0 Chronometer Token Ledger Orrery & Abacus Columns',
    architectureSummary:
      'Zero-dependency Node.js CLI and library implementing the ULP 1.0 deterministic token budget specification. Tracks multi-provider LLM spend with integer micro-unit precision, enforces hard session/daily circuit breakers, and produces reproducible usage receipts across CI pipelines and local coding agents.',
    highlights: [
      'Zero external npm dependencies (`v1.0.0`) with strict integer accounting free from floating-point billing drift',
      'Supports hard spend caps, sliding time windows, and atomic file-locked ledger appends across concurrent workers',
      'Structured JSON/CLI reporting built for automated CI budgets and autonomous agent guardrails',
    ],
    metrics: [
      { label: 'Specification', value: 'ULP 1.0' },
      { label: 'Release', value: 'v1.0.0' },
      { label: 'Runtime', value: 'Node Zero-Dep' },
      { label: 'Accounting', value: 'Deterministic' },
    ],
    pipeline: [
      {
        stage: '01. Pre-Flight Reservation',
        module: 'Atomic Quota Lock',
        detail: 'Reserves worst-case token cost bounds in the local append-only ledger before invoking a provider.',
      },
      {
        stage: '02. Exact Settlement',
        module: 'ULP 1.0 Micro-Ledger',
        detail: 'Reconciles actual prompt + completion + cached token counts using fixed-point integer arithmetic.',
      },
      {
        stage: '03. Circuit Breaker',
        module: 'Hard Spend Cutoff',
        detail: 'Trips non-bypassable exit codes once soft/hard budget thresholds are crossed during unattended runs.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('burn'),
  },
  {
    id: 'originlayer',
    name: 'OriginLayer',
    subtitle: 'Patent-Backed 7-Signal Spectral & DCT Image Forensics Platform',
    tag: 'Forensics · Patent-Backed',
    category: 'Media Forensics',
    stack: ['Next.js 14', 'FastAPI', 'PyTorch', '2D DCT Analysis', 'VIT Patent'],
    metric: '7 Parallel Forensic Signals',
    accent: '#a78bfa',
    sculptureTitle: '7-Signal DCT Spectral Interferometer & Frequency Matrix',
    architectureSummary:
      'Multi-signal synthetic media and tampering detector backing VIT patent filing #202641117426. Combines classical 2D Discrete Cosine Transform (DCT) frequency residual extraction, PRNU sensor noise footprints, ELA compression inconsistency maps, and PyTorch spectral embeddings behind a Next.js 14 + FastAPI inspection workbench.',
    highlights: [
      'Fuses 7 independent orthogonal forensic detectors (DCT spectrum, PRNU noise, ELA, chroma subsampling, metadata, frequency rolloff, neural classifier)',
      'Explainable heatmaps & spectral charts instead of brittle opaque confidence scores',
      'Patent-backed architecture (Indian Patent App #202641117426 filed via VIT Vellore)',
    ],
    metrics: [
      { label: 'Forensic Signals', value: '7 Parallel' },
      { label: 'Spectral Core', value: '2D DCT + PyTorch' },
      { label: 'Patent App', value: '202641117426' },
      { label: 'Stack', value: 'Next.js + FastAPI' },
    ],
    pipeline: [
      {
        stage: '01. Ingestion & Metadata Audit',
        module: 'EXIF / Container Parser',
        detail: 'Extracts camera quantization tables, software encoders, and C2PA provenance signatures cleanly.',
      },
      {
        stage: '02. Frequency & Noise Decomposition',
        module: '2D DCT + PRNU Residuals',
        detail: 'Isolates synthetic diffusion high-frequency artifacts and missing physical CMOS sensor patterns.',
      },
      {
        stage: '03. 7-Signal Fusion',
        module: 'Calibrated Ensemble Head',
        detail: 'Aggregates per-signal anomaly evidence into an auditable visual report inside Next.js 14.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('originlayer'),
  },
  {
    id: 'myna',
    name: 'Myna',
    subtitle: 'In-Browser ONNX Pointer-Probe Decision Engine with Zero File Re-Reads',
    tag: 'ONNX Decision Engine',
    category: 'Edge Inference',
    stack: ['PyTorch', 'ONNX Runtime Web', 'Pointer Probe', 'TypeScript'],
    metric: 'Zero-Re-Read In-Browser',
    accent: '#22d3ee',
    sculptureTitle: 'Kinetic Avian Wing-Arch & Zero-Re-Read Pointer-Probe',
    architectureSummary:
      'High-speed client-side classification and routing engine trained in PyTorch and exported cleanly to quantized ONNX for browser execution. Uses byte-offset pointer probing to inspect structural tensor/header slices in a single pass with zero redundant file buffering or server round-trips.',
    highlights: [
      'Runs deterministic ONNX inference directly inside the browser tab with zero server GPU latency',
      'Single-pass pointer-probe reader inspects targeted offsets without loading or re-reading multi-megabyte payloads',
      'Tiny quantized footprint engineered for instantaneous interactive routing and offline resilience',
    ],
    metrics: [
      { label: 'Inference Runtime', value: 'ONNX Web' },
      { label: 'I/O Pattern', value: 'Zero Re-Read' },
      { label: 'Training', value: 'PyTorch Export' },
      { label: 'Execution', value: '100% Client' },
    ],
    pipeline: [
      {
        stage: '01. Pointer-Probe Slice',
        module: 'Single-Pass Offset Reader',
        detail: 'Samples targeted byte ranges directly via DataView offsets without full-file allocations.',
      },
      {
        stage: '02. Feature Normalization',
        module: 'TypedArray Tensor Prep',
        detail: 'Packs extracted histograms and structural indicators into contiguous Float32 buffers.',
      },
      {
        stage: '03. ONNX Edge Routing',
        module: 'In-Browser Session',
        detail: 'Evaluates calibrated routing probabilities locally in under a few milliseconds.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('myna'),
  },
  {
    id: 'spillover',
    name: 'Spillover',
    subtitle: 'Hash-Verified Multi-Account Google Drive Storage Rebalancer',
    tag: 'v0.1.0 · Cloud Rebalancer',
    category: 'Storage & Sync',
    stack: ['Python', 'Google Drive API v3', 'SQLite WAL', 'SHA-256 Verify'],
    metric: 'Hash-Verified File Migration',
    accent: '#34d399',
    sculptureTitle: 'Kinetic Hydro-Siphon Cascade & Dual-Vault Hash Rebalancer',
    architectureSummary:
      'Resilient Python storage orchestrator that monitors free quota across multiple Google Drive vaults, computes optimal bin-packing transfer plans, streams files safely across accounts, and verifies cryptographic MD5/SHA-256 checksums in an atomic SQLite journal before reclaiming source space.',
    highlights: [
      'Two-phase commit design: source files are never trashed until destination hashes match bit-for-bit',
      'Crash-recoverable SQLite state machine resumes interrupted multi-gigabyte migrations cleanly',
      'Automated cross-account quota balancing with rate-limit backoff and dry-run audit previews',
    ],
    metrics: [
      { label: 'Release', value: 'v0.1.0' },
      { label: 'State Journal', value: 'SQLite Atomic' },
      { label: 'Integrity', value: 'Hash-Verified' },
      { label: 'API Target', value: 'Drive API v3' },
    ],
    pipeline: [
      {
        stage: '01. Vault Telemetry & Plan',
        module: 'Quota Bin-Packer',
        detail: 'Inventories free gigabytes and file trees across source and overflow Drive accounts.',
      },
      {
        stage: '02. Resumable Stream',
        module: 'Chunked Relay Transfer',
        detail: 'Streams blobs with exponential backoff and logs transfer offsets in SQLite WAL.',
      },
      {
        stage: '03. Cryptographic Reconciliation',
        module: 'Bit-Exact Hash Check',
        detail: 'Verifies remote checksum parity prior to committing pointer updates and freeing source storage.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('spillover'),
  },
  {
    id: 'stratmate',
    name: 'StratMate',
    subtitle: 'Mobile Multi-Team Tactical Strategy & Alliance Operations Planner',
    tag: 'Mobile Alliance Planner',
    category: 'Mobile & Coordination',
    stack: ['Expo', 'React Native', 'TypeScript', 'Neon Postgres', 'Real-Time Sync'],
    metric: 'Multi-Team Tactical Scheduler',
    accent: '#f472b6',
    sculptureTitle: 'Hex-Grid Tactical War-Table & Orbital Alliance Relay',
    architectureSummary:
      'Cross-platform Expo + React Native coordination app backed by TypeScript APIs and Neon serverless Postgres. Enables multi-team alliance commanders to assign sector schedules, synchronize UTC countdown windows across timezones, and coordinate tactical roles smoothly on mobile.',
    highlights: [
      'Responsive offline-first Expo UI with conflict-aware slot assignment and live UTC timeline normalization',
      'Typed end-to-end TypeScript contracts connecting mobile views to Neon Postgres state',
      'Built for rapid field coordination across distributed squads with instant role filtering',
    ],
    metrics: [
      { label: 'Mobile Stack', value: 'Expo · RN' },
      { label: 'Language', value: 'TypeScript' },
      { label: 'Database', value: 'Neon Postgres' },
      { label: 'Workflow', value: 'Multi-Team Sync' },
    ],
    pipeline: [
      {
        stage: '01. Sector & Squad Roster',
        module: 'Role Assignment Matrix',
        detail: 'Maps squad availability, capabilities, and sector priorities on an interactive hex/slot board.',
      },
      {
        stage: '02. Timezone Conflict Solver',
        module: 'UTC Window Engine',
        detail: 'Resolves scheduling overlaps across global members with instant local-time previews.',
      },
      {
        stage: '03. Live Alliance Broadcast',
        module: 'Neon Sync Relay',
        detail: 'Persists confirmed operational orders in Neon Postgres and pushes live diffs to active clients.',
      },
    ],
    links: [
      { label: 'Portfolio Case Study', url: 'https://www.aashishkumarmahato.com.np/projects' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
    ...getCourtPillarPlacement('stratmate'),
  },
];

export const PROJECTS_FOUNDRY_BY_ID: Record<string, ProjectFoundryEntry> = Object.fromEntries(
  PROJECTS_FOUNDRY_ENTRIES.map((e) => [e.id, e]),
);

export interface ProjectFoundryInspectSpot {
  id: string;
  label: string;
  worldX: number;
  worldZ: number;
  maxDist: number;
}

export const PROJECTS_FOUNDRY_INSPECT_SPOTS: ReadonlyArray<ProjectFoundryInspectSpot> =
  PROJECTS_FOUNDRY_ENTRIES.map((entry) => ({
    id: entry.id,
    label:
      entry.id === 'foundry-hub'
        ? 'Inspect Systems & Projects Foundry (8 Builds · Hand-Sign Pillar)'
        : `Inspect ${entry.name} (${entry.tag})`,
    worldX: FOUNDRY_PRECINCT_CENTER.x + entry.pillarLx,
    worldZ: FOUNDRY_PRECINCT_CENTER.z + entry.pillarLz,
    maxDist: entry.id === 'foundry-hub' ? 4.2 : 3.6,
  }));
