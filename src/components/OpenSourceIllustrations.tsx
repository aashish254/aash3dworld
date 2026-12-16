import { motion } from 'motion/react';
import type { OpenSourceMonumentEntry } from '../data/openSourceData';

const EASE_APPLE: [number, number, number, number] = [0.32, 0.72, 0, 1];

/**
 * Architectural engineering diagram for the central GitHub Sovereign Hub (`aashish254`).
 * Visualizes 434 merged PRs (400 external + 34 own) and 21 upstream owners on an orthographic plate.
 */
export function HubTopologyIllustration({
  totalMerged,
  externalMerged,
  ownMerged,
  ownersCount,
}: {
  totalMerged: number;
  externalMerged: number;
  ownMerged: number;
  ownersCount: number;
}) {
  const externalRatio = totalMerged > 0 ? externalMerged / totalMerged : 0.92;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const extDash = circumference * externalRatio;

  // 21 deterministic orbital nodes arranged cleanly around two concentric rings
  const nodes = Array.from({ length: ownersCount }, (_, i) => {
    const ring = i < 9 ? 40 : 76;
    const countInRing = i < 9 ? 9 : ownersCount - 9;
    const idxInRing = i < 9 ? i : i - 9;
    const angle = (idxInRing / countInRing) * Math.PI * 2 - Math.PI / 2;
    return {
      cx: 120 + Math.cos(angle) * ring,
      cy: 92 + Math.sin(angle) * ring,
      r: i === 0 ? 4.2 : i < 5 ? 3 : 2.2,
      highlight: i < 4,
    };
  });

  return (
    <div
      className="relative rounded-xl border border-white/[0.08] bg-[#0e131e] p-4 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 184"
        className="w-full h-auto block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="hubPlateGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#34d399" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Precision blueprint grid */}
        <g stroke="rgba(255,255,255,0.045)" strokeWidth="0.75">
          <line x1="24" y1="0" x2="24" y2="184" />
          <line x1="120" y1="0" x2="120" y2="184" />
          <line x1="216" y1="0" x2="216" y2="184" />
          <line x1="0" y1="32" x2="240" y2="32" />
          <line x1="0" y1="92" x2="240" y2="92" />
          <line x1="0" y1="152" x2="240" y2="152" />
        </g>

        <circle cx="120" cy="92" r="78" fill="url(#hubPlateGlow)" />

        {/* Concentric reference rings */}
        <circle
          cx="120"
          cy="92"
          r="40"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <circle
          cx="120"
          cy="92"
          r="76"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="1"
          strokeDasharray="2 4"
        />

        {/* Radial spokes to outer owner nodes */}
        {nodes.map((node, idx) => (
          <motion.line
            key={`spoke-${idx}`}
            x1="120"
            y1="92"
            x2={node.cx}
            y2={node.cy}
            stroke={node.highlight ? 'rgba(52,211,153,0.28)' : 'rgba(255,255,255,0.08)'}
            strokeWidth={node.highlight ? '1.1' : '0.75'}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.04 + idx * 0.014, ease: EASE_APPLE }}
          />
        ))}

        {/* Merged PR ratio ring (external vs own) */}
        <circle
          cx="120"
          cy="92"
          r={radius}
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="3.5"
        />
        <motion.circle
          cx="120"
          cy="92"
          r={radius}
          stroke="#34d399"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={`${extDash} ${circumference}`}
          transform="rotate(-90 120 92)"
          initial={{ strokeDashoffset: extDash }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration: 0.65, ease: EASE_APPLE }}
        />

        {/* Owner nodes */}
        {nodes.map((node, idx) => (
          <motion.circle
            key={`node-${idx}`}
            cx={node.cx}
            cy={node.cy}
            r={node.r}
            fill={node.highlight ? '#34d399' : '#94a3b8'}
            stroke="#0e131e"
            strokeWidth="1.25"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.12 + idx * 0.015, ease: EASE_APPLE }}
          />
        ))}

        {/* Core Monolith Hub emblem */}
        <circle cx="120" cy="92" r="21" fill="#0b1019" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
        <text
          x="120"
          y="90"
          textAnchor="middle"
          fill="#f5f3ee"
          fontSize="13"
          fontWeight="700"
          fontFamily="var(--font-mono)"
        >
          {totalMerged}
        </text>
        <text
          x="120"
          y="102"
          textAnchor="middle"
          fill="#8c96a7"
          fontSize="7"
          fontFamily="var(--font-sans)"
        >
          merged PRs
        </text>
      </svg>

      <div className="mt-2.5 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
        <span>
          <span className="text-emerald-400 font-medium">{externalMerged}</span> external
        </span>
        <span>
          <span className="text-[#eae5da] font-medium">{ownMerged}</span> own
        </span>
        <span>
          <span className="text-[#eae5da] font-medium">{ownersCount}</span> owners
        </span>
      </div>
    </div>
  );
}

/**
 * Custom architectural plate SVG illustration bespoke to each upstream monument's
 * geometry, language stack, and repository count.
 */
export function MonumentBlueprintIllustration({ entry }: { entry: OpenSourceMonumentEntry }) {
  const accent = entry.accent || '#34d399';
  const style = entry.sculptureStyle;
  const primaryLanguage = entry.repos[0]?.language ?? 'Open Source';

  return (
    <div
      className="relative rounded-xl border border-white/[0.08] bg-[#0e131e] p-4 overflow-hidden select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 144"
        className="w-full h-auto block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`plate-${entry.id}`} cx="50%" cy="46%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Precision blueprint reticle */}
        <g stroke="rgba(255,255,255,0.045)" strokeWidth="0.75">
          <line x1="28" y1="0" x2="28" y2="144" />
          <line x1="110" y1="0" x2="110" y2="144" />
          <line x1="192" y1="0" x2="192" y2="144" />
          <line x1="0" y1="24" x2="220" y2="24" />
          <line x1="0" y1="72" x2="220" y2="72" />
          <line x1="0" y1="120" x2="220" y2="120" />
        </g>

        <circle cx="110" cy="70" r="62" fill={`url(#plate-${entry.id})`} />
        <circle
          cx="110"
          cy="70"
          r="50"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Monument-specific architectural illustration */}
        <motion.g
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.32, ease: EASE_APPLE }}
          style={{ transformOrigin: '110px 70px' }}
        >
          {renderStyleArtwork(style, accent)}
        </motion.g>

        {/* Clean architectural registration corner ticks */}
        <path d="M8 16V8H16" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <path d="M212 16V8H204" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <path d="M8 128V136H16" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <path d="M212 128V136H204" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      </svg>

      <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
        <span className="truncate text-[#eae5da]">{primaryLanguage}</span>
        <span className="shrink-0">
          {entry.repos.length} repo{entry.repos.length === 1 ? '' : 's'} · {entry.mergedPRs} PR
          {entry.mergedPRs === 1 ? '' : 's'}
        </span>
      </div>
    </div>
  );
}

function renderStyleArtwork(style: OpenSourceMonumentEntry['sculptureStyle'], accent: string) {
  switch (style) {
    case 'meta':
      return (
        <g>
          {/* Sculpted continuous Mobius / infinity spatial ribbon */}
          <path
            d="M68 70C68 51 89 47 110 70C131 93 152 89 152 70C152 51 131 47 110 70C89 93 68 89 68 70Z"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M75 70C75 57 91 54 110 70C129 86 145 83 145 70"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <circle cx="88" cy="70" r="3" fill="#f5f3ee" />
          <circle cx="132" cy="70" r="3" fill="#f5f3ee" />
        </g>
      );
    case 'apple':
      return (
        <g>
          {/* Apple geometric squircle tolerance frame + swift collection arcs */}
          <rect
            x="76"
            y="36"
            width="68"
            height="68"
            rx="18"
            fill="rgba(255,255,255,0.03)"
            stroke={accent}
            strokeWidth="1.8"
          />
          <path
            d="M92 78C104 82 117 76 125 65C119 79 104 87 88 83C97 89 114 91 129 77C133 72 135 64 134 57C127 65 113 71 96 68C106 67 116 61 124 52C112 58 99 61 88 57C98 66 101 73 92 78Z"
            fill={accent}
            fillOpacity="0.88"
          />
          <circle cx="110" cy="70" r="44" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        </g>
      );
    case 'microsoft':
      return (
        <g>
          {/* Isometric quad-pane engineering lattice */}
          <rect x="82" y="42" width="25" height="25" rx="3" fill="#f25022" fillOpacity="0.82" />
          <rect x="113" y="42" width="25" height="25" rx="3" fill="#7fba00" fillOpacity="0.82" />
          <rect x="82" y="73" width="25" height="25" rx="3" fill="#00a4ef" fillOpacity="0.85" />
          <rect x="113" y="73" width="25" height="25" rx="3" fill="#ffb900" fillOpacity="0.85" />
          <rect
            x="75"
            y="35"
            width="70"
            height="70"
            rx="8"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
        </g>
      );
    case 'laya':
      return (
        <g>
          {/* System-1 non-autoregressive single-pass decision lattice */}
          {[46, 70, 94].map((y, i) => (
            <g key={y}>
              <line x1="68" y1="70" x2="110" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
              <line x1="110" y1={y} x2="152" y2="70" stroke={accent} strokeWidth="1.5" strokeOpacity={0.9 - i * 0.15} />
              <circle cx="110" cy={y} r="4.5" fill="#0b1019" stroke={accent} strokeWidth="1.6" />
            </g>
          ))}
          <circle cx="68" cy="70" r="6" fill={accent} />
          <rect x="147" y="64" width="12" height="12" rx="3" fill="#f5f3ee" />
        </g>
      );
    case 'freecodecamp':
      return (
        <g>
          {/* Code brackets flanking architectural torch */}
          <path d="M84 52L68 70L84 88" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M136 52L152 70L136 88" stroke="#e2e8f0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M110 43C117 55 123 63 123 73C123 82 117 89 110 89C103 89 97 82 97 73C97 65 103 58 106 52C107 58 111 61 113 61C114 55 112 49 110 43Z"
            fill={accent}
            fillOpacity="0.9"
          />
        </g>
      );
    case 'mdn':
      return (
        <g>
          {/* Optical spec / compatibility prism */}
          <polygon
            points="110,36 146,96 74,96"
            fill="rgba(168,85,247,0.12)"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="60" y1="68" x2="94" y2="68" stroke="#f5f3ee" strokeWidth="2" strokeLinecap="round" />
          <line x1="126" y1="60" x2="164" y2="50" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="128" y1="68" x2="166" y2="68" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          <line x1="126" y1="76" x2="164" y2="86" stroke="#34d399" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'public-apis':
      return (
        <g>
          {/* Directory protocol tree */}
          <rect x="74" y="42" width="72" height="14" rx="4" stroke={accent} strokeWidth="1.5" fill="rgba(92,194,218,0.08)" />
          <rect x="86" y="65" width="60" height="12" rx="3" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <rect x="86" y="84" width="60" height="12" rx="3" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <path d="M80 56V90H86M80 71H86" stroke={accent} strokeWidth="1.4" />
        </g>
      );
    case 'locvel':
      return (
        <g>
          {/* Privacy-first encrypted acoustic waveform vault */}
          <rect x="72" y="44" width="76" height="52" rx="10" stroke={accent} strokeWidth="1.6" fill="rgba(24,196,212,0.06)" />
          {[86, 94, 102, 110, 118, 126, 134].map((x, idx) => {
            const heights = [12, 24, 18, 30, 20, 24, 10];
            const h = heights[idx] ?? 14;
            return (
              <rect
                key={x}
                x={x - 1.5}
                y={70 - h / 2}
                width="3"
                height={h}
                rx="1.5"
                fill={idx === 3 ? '#f5f3ee' : accent}
              />
            );
          })}
        </g>
      );
    case 'code-charity':
      return (
        <g>
          {/* Global open-source node weave */}
          <circle cx="110" cy="70" r="28" stroke={accent} strokeWidth="1.8" />
          <ellipse cx="110" cy="70" rx="13" ry="28" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <line x1="82" y1="70" x2="138" y2="70" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <circle cx="110" cy="42" r="3" fill={accent} />
          <circle cx="138" cy="70" r="3" fill="#f5f3ee" />
        </g>
      );
    default:
      return (
        <g>
          {/* Clean engineering verification gate & AST commit lattice */}
          <polygon
            points="110,36 140,53 140,87 110,104 80,87 80,53"
            fill="rgba(255,255,255,0.025)"
            stroke={accent}
            strokeWidth="1.8"
          />
          <polygon
            points="110,48 129,59 129,81 110,92 91,81 91,59"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.1"
          />
          <path
            d="M99 70L107 78L122 62"
            stroke="#f5f3ee"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

/**
 * Compact geometric emblem for the left navigation roster rows.
 */
export function OwnerEmblem({
  entry,
  selected,
}: {
  entry: OpenSourceMonumentEntry;
  selected: boolean;
}) {
  const accent = entry.accent || '#34d399';
  const initials = entry.owner
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-mono font-semibold tracking-tight transition-colors border ${
        selected
          ? 'border-white/25 bg-[#151d2e] text-[#f5f3ee]'
          : 'border-white/[0.08] bg-[#101624] text-slate-400'
      }`}
      style={{
        boxShadow: selected ? `inset 0 0 0 1px ${accent}33` : undefined,
      }}
      aria-hidden="true"
    >
      <span style={{ color: selected ? accent : undefined }}>{initials}</span>
    </div>
  );
}

/**
 * Clean minimal blueprint illustration for empty search results.
 */
export function EmptyFilterIllustration() {
  return (
    <svg
      viewBox="0 0 96 72"
      className="w-20 h-16 mx-auto text-slate-500"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="44" cy="34" r="20" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="44" cy="34" r="10" stroke="#34d399" strokeOpacity="0.6" strokeWidth="1.5" />
      <line x1="58" y1="48" x2="72" y2="62" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="39" y1="34" x2="49" y2="34" stroke="#eae5da" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
