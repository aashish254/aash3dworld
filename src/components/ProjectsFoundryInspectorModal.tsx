import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  PROJECTS_FOUNDRY_BY_ID,
  PROJECTS_FOUNDRY_ENTRIES,
  ProjectFoundryEntry,
} from '../data/projectsFoundryData';
import { tactileHaptics } from '../utils/haptics';
import {
  ProjectSchematicIllustration,
  ProjectSystemEmblem,
} from './ProjectsFoundryIllustrations';

interface ProjectsFoundryInspectorModalProps {
  activeProjectId: string | null;
  onSelectProject: (id: string) => void;
  onClose: () => void;
}

const EASE_APPLE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function ProjectsFoundryInspectorModal({
  activeProjectId,
  onSelectProject,
  onClose,
}: ProjectsFoundryInspectorModalProps) {
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [tactileEnabled, setTactileEnabled] = useState<boolean>(() => tactileHaptics.isEnabled());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const entry: ProjectFoundryEntry | null = useMemo(() => {
    if (!activeProjectId) return null;
    return PROJECTS_FOUNDRY_BY_ID[activeProjectId] ?? PROJECTS_FOUNDRY_ENTRIES[0];
  }, [activeProjectId]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PROJECTS_FOUNDRY_ENTRIES;
    return PROJECTS_FOUNDRY_ENTRIES.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.stack.some((s) => s.toLowerCase().includes(q)) ||
        item.architectureSummary.toLowerCase().includes(q),
    );
  }, [query]);

  const activeIdx = useMemo(() => {
    if (!entry) return 0;
    const found = PROJECTS_FOUNDRY_ENTRIES.findIndex((p) => p.id === entry.id);
    return found >= 0 ? found : 0;
  }, [entry]);

  const navigateTo = useCallback(
    (targetId: string, explicitDir?: 1 | -1) => {
      const targetIdx = PROJECTS_FOUNDRY_ENTRIES.findIndex((p) => p.id === targetId);
      if (explicitDir) {
        setDirection(explicitDir);
      } else if (targetIdx >= 0) {
        setDirection(targetIdx >= activeIdx ? 1 : -1);
      }
      tactileHaptics.trigger(targetId === entry?.id ? 'boundary' : 'detent');
      onSelectProject(targetId);
    },
    [activeIdx, entry?.id, onSelectProject],
  );

  useEffect(() => {
    if (!activeProjectId) return;
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeProjectId]);

  useEffect(() => {
    if (!activeProjectId) {
      setQuery('');
    }
  }, [activeProjectId]);

  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        if (isInput && query.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          setQuery('');
          tactileHaptics.trigger('selection');
          return;
        }
        tactileHaptics.trigger('navigation');
        onClose();
        return;
      }

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
        tactileHaptics.trigger('selection');
        return;
      }

      if (isInput) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev =
          PROJECTS_FOUNDRY_ENTRIES[
            (activeIdx - 1 + PROJECTS_FOUNDRY_ENTRIES.length) % PROJECTS_FOUNDRY_ENTRIES.length
          ];
        if (prev) navigateTo(prev.id, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = PROJECTS_FOUNDRY_ENTRIES[(activeIdx + 1) % PROJECTS_FOUNDRY_ENTRIES.length];
        if (next) navigateTo(next.id, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, activeIdx, navigateTo, onClose, query.length]);

  const handleCopyText = useCallback((value: string, key: string) => {
    tactileHaptics.trigger('success');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => undefined);
    }
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === key ? null : cur));
    }, 1600);
  }, []);

  const handleToggleTactile = useCallback(() => {
    const next = !tactileEnabled;
    tactileHaptics.setEnabled(next);
    setTactileEnabled(next);
  }, [tactileEnabled]);

  const prevEntry =
    PROJECTS_FOUNDRY_ENTRIES[
      (activeIdx - 1 + PROJECTS_FOUNDRY_ENTRIES.length) % PROJECTS_FOUNDRY_ENTRIES.length
    ];
  const nextEntry =
    PROJECTS_FOUNDRY_ENTRIES[(activeIdx + 1) % PROJECTS_FOUNDRY_ENTRIES.length];

  const primaryLink = entry?.links[0]?.url ?? 'https://www.aashishkumarmahato.com.np/projects';

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {entry && (
          <motion.div
            key="foundry-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_APPLE }}
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-[#04070d]/78 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="foundry-inspector-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                tactileHaptics.trigger('navigation');
                onClose();
              }
            }}
          >
            <motion.div
              key="foundry-sheet"
              initial={{ opacity: 0, scale: 0.968, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.975, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_APPLE }}
              className="relative w-full max-w-6xl max-h-[89vh] rounded-2xl border border-white/[0.1] bg-[#0b0f17] shadow-[0_32px_96px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.06)] flex flex-col overflow-hidden text-[#eae5da]"
            >
              {/* Top Inspector Header */}
              <header className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0 bg-[#0d121c]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                    <span>Systems &amp; Projects Foundry</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.tag}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5 min-w-0">
                    <h2
                      id="foundry-inspector-title"
                      className="text-xl sm:text-2xl font-bold tracking-tight text-[#f5f3ee] truncate"
                      style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                    >
                      {entry.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleCopyText(primaryLink, `link-${entry.id}`)}
                      title="Copy project URL"
                      className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-[#f5f3ee] transition-colors cursor-pointer shrink-0 active:scale-[0.97]"
                    >
                      <span>{entry.metric}</span>
                      {copiedId === `link-${entry.id}` ? (
                        <Check className="w-3 h-3 text-sky-400" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleTactile}
                    aria-pressed={tactileEnabled}
                    aria-label={tactileEnabled ? 'Mute tactile haptic clicks' : 'Enable tactile haptic clicks'}
                    className="h-10 px-3 rounded-lg border border-white/[0.1] bg-white/[0.025] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                  >
                    {tactileEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    )}
                    <span className="hidden md:inline">{tactileEnabled ? 'Haptics' : 'Muted'}</span>
                  </button>

                  <a
                    href={primaryLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => tactileHaptics.trigger('navigation')}
                    className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#f5f3ee] transition-colors whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                  >
                    <span>{entry.links[0]?.label ?? 'Open Source'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      tactileHaptics.trigger('navigation');
                      onClose();
                    }}
                    aria-label="Close Projects Foundry Inspector"
                    className="w-10 h-10 rounded-lg border border-white/[0.1] text-slate-400 hover:text-[#f5f3ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Two-Pane Body */}
              <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
                {/* Left Rail: Systems Roster */}
                <aside className="md:w-[292px] border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#090d14] flex flex-col shrink-0 max-h-52 md:max-h-none">
                  <div className="p-3.5 border-b border-white/[0.07]">
                    <div className="relative flex items-center">
                      <Search
                        className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Filter 8 builds or stacks..."
                        aria-label="Filter flagship systems"
                        className="w-full pl-8 pr-11 py-2 rounded-lg bg-[#101622] border border-white/[0.09] text-xs text-[#f5f3ee] placeholder:text-slate-500 focus:outline-none focus:border-white/30 transition-colors"
                      />
                      {query.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            tactileHaptics.trigger('selection');
                            setQuery('');
                            searchInputRef.current?.focus();
                          }}
                          aria-label="Clear filter"
                          className="absolute right-2 w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-[#f5f3ee] hover:bg-white/[0.06] cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ) : (
                        <kbd
                          className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono text-slate-500 border border-white/[0.08] rounded bg-white/[0.02] absolute right-2.5 pointer-events-none"
                          aria-hidden="true"
                        >
                          /
                        </kbd>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                    {filteredList.length === 0 ? (
                      <div className="px-4 py-8 text-center space-y-3">
                        <p className="text-xs text-slate-400">
                          No systems match “{query.trim()}”.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            tactileHaptics.trigger('selection');
                            setQuery('');
                          }}
                          className="px-3.5 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] text-xs font-medium text-[#eae5da] hover:bg-white/[0.07] transition-colors cursor-pointer active:scale-[0.97]"
                        >
                          Reset search
                        </button>
                      </div>
                    ) : (
                      filteredList.map((item, idx) => {
                        const selected = item.id === entry.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => navigateTo(item.id)}
                            className={`relative w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2.5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
                              selected
                                ? 'text-[#f5f3ee]'
                                : 'text-slate-300 hover:bg-white/[0.035] hover:text-[#f5f3ee]'
                            }`}
                          >
                            {selected && (
                              <motion.div
                                layoutId="foundry-sidebar-active"
                                transition={{
                                  type: 'spring',
                                  stiffness: 520,
                                  damping: 38,
                                  mass: 0.75,
                                }}
                                className="absolute inset-0 rounded-lg bg-white/[0.08] border border-white/[0.09] pointer-events-none"
                              />
                            )}
                            <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                              <ProjectSystemEmblem entry={item} selected={selected} />
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium truncate leading-tight">
                                  {item.name}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {item.category}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`relative z-10 text-[11px] font-mono tabular-nums shrink-0 ${
                                selected ? 'text-sky-400 font-semibold' : 'text-slate-500'
                              }`}
                            >
                              {item.id === 'foundry-hub' ? 'ALL' : `0${idx}`}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </aside>

                {/* Right Detail Canvas */}
                <div
                  ref={mainScrollRef}
                  className="flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7"
                >
                  <AnimatePresence mode="wait" initial={false} custom={direction}>
                    <motion.div
                      key={entry.id}
                      custom={direction}
                      initial={{ opacity: 0, x: direction * 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: direction * -8 }}
                      transition={{ duration: 0.16, ease: EASE_APPLE }}
                      className="space-y-8"
                    >
                      {/* Editorial Overview */}
                      <section className="pb-6 border-b border-white/[0.08] space-y-3 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono">
                            <span className="text-sky-400 font-medium">{entry.sculptureTitle}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span>{entry.stack.join(' · ')}</span>
                          </div>
                        </div>

                        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                          {entry.architectureSummary}
                        </p>
                      </section>

                      {/* Unified Hairline Metrics Grid */}
                      <section aria-label="System metrics">
                        <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl divide-x divide-y divide-white/[0.08] bg-[#0e131e]">
                          {entry.metrics.map((stat) => (
                            <div key={stat.label} className="p-4">
                              <div className="text-xs text-slate-400">{stat.label}</div>
                              <div className="mt-1.5 text-base sm:text-lg font-semibold font-mono tabular-nums text-[#f5f3ee]">
                                {stat.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Blueprint Architectural Schematic */}
                      <section className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#f5f3ee] inline-flex items-center gap-2">
                            <Layers className="w-4 h-4 text-sky-400" aria-hidden="true" />
                            <span>Execution Pipeline &amp; Topology</span>
                          </h3>
                          <span className="text-xs font-mono text-slate-500">
                            {entry.pipeline.length} Stages
                          </span>
                        </div>
                        <ProjectSchematicIllustration entry={entry} />
                      </section>

                      {/* Stage-by-Stage Engineering Ledger */}
                      <section className="space-y-3">
                        <h3 className="text-sm font-semibold text-[#f5f3ee]">
                          Module Architecture Breakdown
                        </h3>
                        <div className="border-t border-b border-white/[0.08] divide-y divide-white/[0.06]">
                          {entry.pipeline.map((stage) => (
                            <div
                              key={stage.stage}
                              className="py-3.5 px-2 grid sm:grid-cols-[230px_1fr] gap-2 sm:gap-5 items-baseline"
                            >
                              <div>
                                <div className="text-xs font-semibold text-[#f5f3ee]">
                                  {stage.stage}
                                </div>
                                <div className="text-xs font-mono text-sky-400 mt-0.5">
                                  {stage.module}
                                </div>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                                {stage.detail}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* Engineering Highlights & External Links */}
                      <section className="space-y-4">
                        <h3 className="text-sm font-semibold text-[#f5f3ee]">
                          Engineering Guarantees
                        </h3>
                        <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
                          {entry.highlights.map((hl) => (
                            <li key={hl} className="flex items-start gap-2.5 leading-relaxed">
                              <span className="text-sky-400 font-semibold shrink-0" aria-hidden="true">
                                —
                              </span>
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-2 flex flex-wrap items-center gap-3">
                          {entry.links.map((lnk) => (
                            <a
                              key={lnk.label}
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => tactileHaptics.trigger('navigation')}
                              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#f5f3ee] transition-colors whitespace-nowrap active:scale-[0.97]"
                            >
                              <span>{lnk.label}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </section>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Footer Navigator */}
              <div className="px-5 sm:px-6 py-3 border-t border-white/[0.08] bg-[#0d121c] flex items-center justify-between gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo(prevEntry.id, -1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.1] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span className="truncate max-w-[130px] sm:max-w-[200px]">
                    {prevEntry.name}
                  </span>
                </button>

                <div className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {activeIdx + 1} of {PROJECTS_FOUNDRY_ENTRIES.length}
                  <span className="hidden sm:inline"> · ← / → keys · / search</span>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo(nextEntry.id, 1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.1] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                >
                  <span className="truncate max-w-[130px] sm:max-w-[200px]">
                    {nextEntry.name}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
