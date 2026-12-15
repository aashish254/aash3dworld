import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Sparkles, X } from 'lucide-react';
import { RESEARCH_WIP_WORKS } from '../data/researchWipData';

interface ResearchHologramModalProps {
  open: boolean;
  onClose: () => void;
}

export function ResearchHologramModal({ open, onClose }: ResearchHologramModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const count = RESEARCH_WIP_WORKS.length;
  const safeIndex = ((activeIndex % count) + count) % count;
  const work = RESEARCH_WIP_WORKS[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % count);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + count) % count);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % count);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, count]);

  if (!open || !work) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="research-hologram-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl border border-cyan-400/60 shadow-[0_0_55px_rgba(34,211,238,0.22)] overflow-hidden text-slate-100"
        style={{
          background:
            'linear-gradient(165deg, rgba(8, 25, 44, 0.96) 0%, rgba(11, 18, 34, 0.98) 100%)',
        }}
      >
        {/* Subtle Holographic Top Emitter Accent */}
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500/20 via-cyan-400 to-amber-300/60" />

        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-cyan-400/25 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              <span>Research Tower · Holographic WIP Archive</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/45 text-[11px] font-bold tracking-wider text-cyan-200">
                {work.code}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-400/15 border border-amber-300/45 text-[11px] font-semibold tracking-wider text-amber-200">
                {work.status}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close research hologram"
            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-200 hover:bg-cyan-400/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Main Hologram Content + Left / Right Switchers */}
        <div className="p-5 sm:p-6">
          <div className="flex items-stretch gap-3">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous work in progress"
              data-testid="hologram-prev-btn"
              className="shrink-0 self-center p-2.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-400/25 hover:border-cyan-300 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="flex-1 min-w-0 rounded-xl border border-cyan-400/30 bg-slate-950/55 p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <FileText className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <h2
                    id="research-hologram-title"
                    className="text-base sm:text-lg font-bold text-white leading-snug"
                  >
                    {work.title}
                  </h2>
                  <p className="mt-0.5 text-xs sm:text-sm font-medium text-cyan-200/85">
                    {work.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-3 text-xs text-slate-300/90 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  <strong className="text-cyan-200">Author:</strong> {work.authors}
                </span>
                <span>
                  <strong className="text-cyan-200">Archive:</strong> {work.repository}
                </span>
              </div>

              <p className="mt-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
                {work.summary}
              </p>

              <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                {work.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                    <span className="break-all sm:break-normal">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {work.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md border border-cyan-400/30 bg-cyan-500/10 text-[11px] font-medium text-cyan-100"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-cyan-400/20 flex flex-wrap items-center justify-between gap-3">
                {work.recordUrl ? (
                  <a
                    href={work.recordUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cyan-400 text-slate-950 hover:bg-cyan-300 text-xs sm:text-sm font-bold transition-colors"
                  >
                    <span>Open Zenodo Preprint</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-xs font-medium text-amber-200/90">
                    Awaiting second preprint record link
                  </span>
                )}

                <span className="text-[11px] text-slate-400 font-mono">
                  {safeIndex + 1} / {count} · ← / → keys switch
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next work in progress"
              data-testid="hologram-next-btn"
              className="shrink-0 self-center p-2.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-400/25 hover:border-cyan-300 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Step Dots Footer */}
          <div className="mt-4 flex items-center justify-center gap-2">
            {RESEARCH_WIP_WORKS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? 'bg-cyan-400/25 border-cyan-300 text-cyan-100'
                    : 'bg-slate-900/70 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.code}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
