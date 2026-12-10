import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GraduationCap,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { EDUCATION_QUALIFICATIONS } from '../data/portfolioData';
import type { EducationPadId } from '../world/orbitalAstrolabeData';

interface QualificationModalProps {
  open: boolean;
  activePad: EducationPadId;
  visitedPads: readonly EducationPadId[];
  onSelectPad: (padId: EducationPadId) => void;
  onClose: () => void;
}

const QualificationSlideArt: React.FC<{ slideId: string; accentHex: string }> = ({
  slideId,
  accentHex,
}) => {
  switch (slideId) {
    case 'vit-campus':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="vitBg1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#081426" />
              <stop offset="55%" stopColor="#0f2542" />
              <stop offset="100%" stopColor="#091728" />
            </linearGradient>
            <radialGradient id="vitGlow1" cx="50%" cy="46%" r="52%">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.34" />
              <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="280" fill="url(#vitBg1)" />
          <rect width="640" height="280" fill="url(#vitGlow1)" />
          <g stroke="#22d3ee" strokeOpacity="0.14" strokeWidth="1">
            <path d="M0 220 H640 M0 245 H640 M80 180 L40 280 M560 180 L600 280 M320 180 V280" />
          </g>
          {/* VIT Clock Tower & Academic Silhouette */}
          <g fill="#122845" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.2">
            <rect x="130" y="138" width="128" height="72" rx="4" />
            <rect x="382" y="138" width="128" height="72" rx="4" />
            <rect x="284" y="68" width="72" height="142" rx="4" />
            <path d="M294 68 C294 42, 346 42, 346 68 Z" fill="#173a5e" />
            <line x1="320" y1="30" x2="320" y2="48" stroke="#f5b942" strokeWidth="2.5" />
          </g>
          {/* Clock dial & glowing orbital ring */}
          <circle cx="320" cy="100" r="18" fill="#091a30" stroke="#f5b942" strokeWidth="2" />
          <line x1="320" y1="100" x2="320" y2="88" stroke="#67e8f9" strokeWidth="2" />
          <line x1="320" y1="100" x2="329" y2="104" stroke="#f5b942" strokeWidth="2" />
          <ellipse
            cx="320"
            cy="140"
            rx="190"
            ry="64"
            fill="none"
            stroke="#22d3ee"
            strokeOpacity="0.55"
            strokeWidth="1.8"
            transform="rotate(-12 320 140)"
          />
          <ellipse
            cx="320"
            cy="140"
            rx="132"
            ry="44"
            fill="none"
            stroke="#f5b942"
            strokeOpacity="0.65"
            strokeWidth="1.5"
            transform="rotate(14 320 140)"
          />
          <text
            x="320"
            y="252"
            textAnchor="middle"
            fill="#bae6fd"
            fontSize="12"
            fontWeight="700"
            letterSpacing="3"
          >
            VELLORE INSTITUTE OF TECHNOLOGY · B.TECH CSE
          </text>
        </svg>
      );

    case 'vit-swe':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="640" height="280" fill="#071222" />
          <g stroke="#38bdf8" strokeOpacity="0.16" strokeWidth="1">
            {[40, 80, 120, 160, 200, 240].map((y) => (
              <line key={y} x1="0" y1={y} x2="640" y2={y} />
            ))}
            {[80, 160, 240, 320, 400, 480, 560].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="280" />
            ))}
          </g>
          {/* Modular architecture diagram */}
          <g transform="translate(86, 48)">
            <rect
              x="0"
              y="32"
              width="136"
              height="92"
              rx="10"
              fill="#0d223d"
              stroke="#38bdf8"
              strokeWidth="1.8"
            />
            <text x="68" y="68" textAnchor="middle" fill="#7dd3fc" fontSize="12" fontWeight="700">
              AGENT VAULT
            </text>
            <text x="68" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="10">
              Ed25519 Signed Policy
            </text>
            <rect
              x="168"
              y="12"
              width="144"
              height="132"
              rx="12"
              fill="#112b4a"
              stroke="#22d3ee"
              strokeWidth="2.2"
            />
            <text x="240" y="54" textAnchor="middle" fill="#67e8f9" fontSize="13" fontWeight="800">
              RUNTIME KERNEL
            </text>
            <text x="240" y="76" textAnchor="middle" fill="#94a3b8" fontSize="10">
              Zero-Trust Sandbox
            </text>
            <rect x="192" y="94" width="96" height="28" rx="6" fill="#082f49" stroke="#38bdf8" strokeOpacity="0.6" />
            <text x="240" y="112" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontWeight="700">
              VERIFY · LOG · SEAL
            </text>
            <rect
              x="342"
              y="32"
              width="136"
              height="92"
              rx="10"
              fill="#0d223d"
              stroke="#f5b942"
              strokeWidth="1.8"
            />
            <text x="410" y="68" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="700">
              BURN TELEMETRY
            </text>
            <text x="410" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="10">
              Deterministic Metering
            </text>
            <path d="M136 78 H168 M312 78 H342" stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="4 4" />
          </g>
          <text
            x="320"
            y="246"
            textAnchor="middle"
            fill="#7dd3fc"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.5"
          >
            SYSTEMS ENGINEERING · GO · PYTHON · TYPESCRIPT
          </text>
        </svg>
      );

    case 'vit-vision':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="640" height="280" fill="#091124" />
          {/* Vision reticle & frequency spectrum waves */}
          <g stroke="#818cf8" strokeWidth="1.4" fill="none">
            <rect x="64" y="42" width="210" height="156" rx="8" fill="#111d3a" strokeOpacity="0.65" />
            <path d="M84 58 H74 V72 M254 58 H264 V72 M84 182 H74 V168 M254 182 H264 V168" stroke="#22d3ee" strokeWidth="2" />
            <circle cx="169" cy="120" r="42" stroke="#38bdf8" strokeDasharray="5 4" />
            <circle cx="169" cy="120" r="18" stroke="#f5b942" />
            <line x1="110" y1="120" x2="228" y2="120" stroke="#38bdf8" strokeOpacity="0.45" />
            <line x1="169" y1="62" x2="169" y2="178" stroke="#38bdf8" strokeOpacity="0.45" />
          </g>
          {/* Spectrum bars */}
          <g transform="translate(310, 54)">
            <rect x="0" y="0" width="268" height="144" rx="8" fill="#0f1b34" stroke="#6366f1" strokeOpacity="0.55" />
            {[28, 66, 94, 48, 108, 82, 56, 74, 38].map((h, idx) => (
              <rect
                key={idx}
                x={22 + idx * 25}
                y={122 - h}
                width="14"
                height={h}
                rx="3"
                fill={idx % 3 === 0 ? '#22d3ee' : idx % 3 === 1 ? '#818cf8' : '#f5b942'}
                fillOpacity="0.85"
              />
            ))}
            <text x="134" y="24" textAnchor="middle" fill="#c7d2fe" fontSize="11" fontWeight="700">
              DCT FREQUENCY &amp; YOLOV8 INFERENCE
            </text>
          </g>
          <text
            x="320"
            y="246"
            textAnchor="middle"
            fill="#a5b4fc"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.5"
          >
            AI &amp; COMPUTER VISION · ORIGINLAYER &amp; ANIFLOW
          </text>
        </svg>
      );

    case 'vit-web':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="640" height="280" fill="#071923" />
          {/* Holographic browser + WebGL wireframe sphere */}
          <rect x="74" y="34" width="492" height="184" rx="12" fill="#0d2634" stroke="#2dd4bf" strokeOpacity="0.6" strokeWidth="1.6" />
          <line x1="74" y1="62" x2="566" y2="62" stroke="#2dd4bf" strokeOpacity="0.3" />
          <circle cx="96" cy="48" r="5" fill="#fb7185" />
          <circle cx="114" cy="48" r="5" fill="#fbbf24" />
          <circle cx="132" cy="48" r="5" fill="#34d399" />
          {/* WebGL viewport preview */}
          <g transform="translate(96, 78)">
            <rect width="230" height="122" rx="8" fill="#071a24" stroke="#38bdf8" strokeOpacity="0.45" />
            <circle cx="115" cy="61" r="42" fill="none" stroke="#2dd4bf" strokeWidth="1.6" />
            <ellipse cx="115" cy="61" rx="42" ry="18" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
            <ellipse cx="115" cy="61" rx="18" ry="42" fill="none" stroke="#f5b942" strokeWidth="1.2" />
          </g>
          {/* Component stack lines */}
          <g transform="translate(348, 82)">
            <rect width="194" height="26" rx="6" fill="#133a4e" stroke="#2dd4bf" strokeOpacity="0.5" />
            <text x="14" y="17" fill="#99f6e4" fontSize="11" fontWeight="700">
              React 19 + TypeScript UI
            </text>
            <rect y="38" width="194" height="26" rx="6" fill="#133a4e" stroke="#38bdf8" strokeOpacity="0.5" />
            <text x="14" y="55" fill="#bae6fd" fontSize="11" fontWeight="700">
              Three.js 60 FPS Spatial Core
            </text>
            <rect y="76" width="194" height="26" rx="6" fill="#133a4e" stroke="#f5b942" strokeOpacity="0.5" />
            <text x="14" y="93" fill="#fde68a" fontSize="11" fontWeight="700">
              Next.js 14 · FastAPI Routes
            </text>
          </g>
          <text
            x="320"
            y="252"
            textAnchor="middle"
            fill="#5eead4"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.5"
          >
            WEB PROGRAMMING · INTERACTIVE SPATIAL WEB
          </text>
        </svg>
      );

    case 'vit-capstone':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="640" height="280" fill="#111528" />
          {/* Dual Patent Seals & Capstone Sensor Array */}
          <g transform="translate(76, 46)">
            <rect width="222" height="156" rx="12" fill="#19213c" stroke="#f5b942" strokeWidth="1.8" />
            <circle cx="44" cy="46" r="20" fill="#2a1f0b" stroke="#f5b942" strokeWidth="2" />
            <text x="44" y="50" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">
              PAT 1
            </text>
            <text x="78" y="42" fill="#fef3c7" fontSize="13" fontWeight="700">
              B-SAFE.AI
            </text>
            <text x="78" y="58" fill="#cbd5e1" fontSize="10">
              IN202641010439 A1
            </text>
            <path d="M24 106 Q70 72, 112 106 T198 106" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
            <text x="24" y="136" fill="#94a3b8" fontSize="10">
              12-Channel Breath Biosensor + Edge AI
            </text>
          </g>
          <g transform="translate(342, 46)">
            <rect width="222" height="156" rx="12" fill="#19213c" stroke="#22d3ee" strokeWidth="1.8" />
            <circle cx="44" cy="46" r="20" fill="#082f49" stroke="#22d3ee" strokeWidth="2" />
            <text x="44" y="50" textAnchor="middle" fill="#bae6fd" fontSize="11" fontWeight="800">
              PAT 2
            </text>
            <text x="78" y="42" fill="#e0f2fe" fontSize="13" fontWeight="700">
              ORIGINLAYER
            </text>
            <text x="78" y="58" fill="#cbd5e1" fontSize="10">
              IN202641117426 A1
            </text>
            <rect x="24" y="84" width="174" height="32" rx="6" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.45" />
            <text x="111" y="104" textAnchor="middle" fill="#67e8f9" fontSize="11" fontWeight="700">
              CALIBRATED FUSION SCORER
            </text>
            <text x="24" y="136" fill="#94a3b8" fontSize="10">
              2026 Published Research &amp; Capstone
            </text>
          </g>
          <text
            x="320"
            y="246"
            textAnchor="middle"
            fill="#fde68a"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.5"
          >
            CAPSTONE PROJECTS · PUBLISHED PATENTS 2026
          </text>
        </svg>
      );

    case 'kmss-bagbazar':
    default:
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="kmssSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12182b" />
              <stop offset="65%" stopColor="#261f18" />
              <stop offset="100%" stopColor="#141926" />
            </linearGradient>
          </defs>
          <rect width="640" height="280" fill="url(#kmssSky)" />
          {/* Himalayan horizon & bronze gyroscope rings */}
          <path
            d="M0 198 L95 140 L170 168 L265 110 L365 162 L458 118 L555 156 L640 132 L640 280 L0 280 Z"
            fill="#1f2937"
            fillOpacity="0.72"
          />
          <ellipse
            cx="320"
            cy="132"
            rx="145"
            ry="52"
            fill="none"
            stroke="#f5b942"
            strokeWidth="2.4"
            transform="rotate(-14 320 132)"
          />
          <ellipse
            cx="320"
            cy="132"
            rx="105"
            ry="38"
            fill="none"
            stroke="#fb923c"
            strokeWidth="1.8"
            transform="rotate(18 320 132)"
          />
          <polygon
            points="320,92 344,132 320,172 296,132"
            fill="#f59e0b"
            fillOpacity="0.24"
            stroke="#fde68a"
            strokeWidth="1.8"
          />
          <text
            x="320"
            y="246"
            textAnchor="middle"
            fill="#fde68a"
            fontSize="12"
            fontWeight="700"
            letterSpacing="2.4"
          >
            KMSS BAGBAZAR · HIGHER SECONDARY (+2) · 2020 – 2022
          </text>
        </svg>
      );
  }
};

export const QualificationModal: React.FC<QualificationModalProps> = ({
  open,
  activePad,
  visitedPads,
  onSelectPad,
  onClose,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    setSlideIndex(0);
  }, [activePad, open]);

  if (!open) return null;

  const record = EDUCATION_QUALIFICATIONS[activePad];
  const slides = record.carousel;
  const currentSlide = slides[Math.min(slideIndex, slides.length - 1)];
  const visitedSet = new Set(visitedPads);
  const badgeUnlocked = visitedSet.has('vit') && visitedSet.has('kmss');

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050a14]/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qualification-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-2xl border border-cyan-400/25 bg-[#0b1322]/90 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden"
        style={{
          boxShadow:
            activePad === 'vit'
              ? '0 24px 80px rgba(6, 182, 212, 0.22)'
              : '0 24px 80px rgba(245, 158, 11, 0.22)',
        }}
      >
        {/* Header Bar */}
        <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View Qualification · The Orbital Astrolabe</span>
            </div>
            <h2
              id="qualification-modal-title"
              className="mt-1 text-xl font-bold text-slate-50 leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {record.institution}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Qualification Modal"
            className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:text-white hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sensor Pad Selector & Academic Odyssey Progress */}
        <div className="px-6 py-3 border-b border-white/10 bg-slate-950/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(['vit', 'kmss'] as const).map((padId) => {
              const padRec = EDUCATION_QUALIFICATIONS[padId];
              const isSelected = padId === activePad;
              const isVisited = visitedSet.has(padId);
              return (
                <button
                  key={padId}
                  type="button"
                  onClick={() => onSelectPad(padId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isSelected
                      ? padId === 'vit'
                        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                        : 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{padRec.padLabel}</span>
                  {isVisited && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium">
            <Award
              className={`w-4 h-4 ${badgeUnlocked ? 'text-amber-300' : 'text-slate-400'}`}
              aria-hidden="true"
            />
            <span className={badgeUnlocked ? 'text-amber-300 font-semibold' : 'text-slate-300'}>
              {badgeUnlocked
                ? 'Academic Odyssey Unlocked!'
                : `Academic Odyssey (${visitedSet.size}/2 Pads Visited)`}
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Structured Institution / Degree / Timeline / Highlights Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>Institution</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{record.institution}</div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Calendar className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Timeline</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-100">{record.timeline}</div>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <GraduationCap className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>Degree</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-50">{record.degree}</div>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-cyan-400/20 bg-cyan-950/20 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Highlights</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{record.highlightsText}</p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {record.focusAreas.map((area) => (
                  <span
                    key={area}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/8 border border-white/12 text-slate-200"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Qualification Photo Carousel (5 slots for VIT, 1 for KMSS) */}
          <div className="rounded-xl border border-white/12 bg-[#080f1d] overflow-hidden">
            <div className="relative h-56 sm:h-64 w-full overflow-hidden">
              <QualificationSlideArt
                slideId={currentSlide.id}
                accentHex={currentSlide.accentHex}
              />

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous qualification photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/20 text-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next qualification photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/20 text-slate-100 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </>
              )}

              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/75 border border-white/15 text-[11px] font-mono font-semibold text-cyan-200">
                {currentSlide.slotLabel}
              </div>
            </div>

            <div className="p-4 border-t border-white/10 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-50">{currentSlide.title}</h3>
                <span className="text-[11px] font-mono text-amber-300">{currentSlide.metrics}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{currentSlide.caption}</p>

              {slides.length > 1 && (
                <div className="pt-2 grid grid-cols-5 gap-2" role="tablist" aria-label="Qualification Photo Carousel Slots">
                  {slides.map((item, idx) => {
                    const selected = idx === slideIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSlideIndex(idx)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border text-left transition-colors cursor-pointer truncate ${
                          selected
                            ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100'
                            : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/[0.08]'
                        }`}
                        title={item.title}
                      >
                        0{idx + 1}. {item.title.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
