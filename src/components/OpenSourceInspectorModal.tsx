import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FolderGit2,
  GitCommitHorizontal,
  GitPullRequest,
  Search,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  JOINED_ORGANIZATIONS,
  OPEN_SOURCE_MONUMENTS,
  OPEN_SOURCE_MONUMENTS_BY_ID,
  OPEN_SOURCE_SNAPSHOT,
  OWN_MERGED_REPOS,
  OpenSourceMonumentEntry,
} from '../data/openSourceData';
import { PORTFOLIO_OWNER } from '../data/portfolioData';
import { tactileHaptics } from '../utils/haptics';
import {
  EmptyFilterIllustration,
  OwnerEmblem,
} from './OpenSourceIllustrations';

interface OpenSourceInspectorModalProps {
  activeMonumentId: string | null;
  onSelectMonument: (id: string) => void;
  onClose: () => void;
}

const EASE_APPLE: [number, number, number, number] = [0.32, 0.72, 0, 1];
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Strips literal markdown backticks and redundant parenthetical handle suffixes
 * so headings read like crisp editorial typography (e.g. "Meta" instead of "Meta (`meta`)").
 */
function formatDisplayTitle(entry: OpenSourceMonumentEntry): string {
  if (entry.id === 'github-hub') return 'GitHub Sovereign Hub';
  const cleaned = entry.title
    .replace(/\s*\(`[^)]+`\)\s*/g, '')
    .replace(/`/g, '')
    .trim();
  return cleaned || entry.owner;
}

/**
 * Splits conventional PR prefixes (e.g. "fix(core): ...") cleanly for table typography.
 */
function splitPrPrefix(title: string): { prefix: string | null; body: string } {
  const match = title.match(/^([a-z]+(?:\([^)]+\))?:\s*|\[[^\]]+\](?:\[[^\]]+\])?\s*(?:Bug Fix:\s*)?)(.+)$/i);
  if (!match) return { prefix: null, body: title };
  return { prefix: match[1].trim(), body: match[2].trim() };
}

function formatRoleOnly(roleLabel: string): string {
  return roleLabel.split(' · ')[0]?.trim() || roleLabel;
}

export function OpenSourceInspectorModal({
  activeMonumentId,
  onSelectMonument,
  onClose,
}: OpenSourceInspectorModalProps) {
  const [query, setQuery] = useState('');
  const [direction, setDirection] = useState<1 | -1>(1);
  const [tactileEnabled, setTactileEnabled] = useState<boolean>(() => tactileHaptics.isEnabled());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeRepoJump, setActiveRepoJump] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const repoSectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const entry: OpenSourceMonumentEntry | null = useMemo(() => {
    if (!activeMonumentId) return null;
    return OPEN_SOURCE_MONUMENTS_BY_ID[activeMonumentId] ?? OPEN_SOURCE_MONUMENTS[0];
  }, [activeMonumentId]);

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return OPEN_SOURCE_MONUMENTS;
    return OPEN_SOURCE_MONUMENTS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        item.repos.some((r) => r.fullName.toLowerCase().includes(q)),
    );
  }, [query]);

  const activeIdx = useMemo(() => {
    if (!entry) return 0;
    const found = OPEN_SOURCE_MONUMENTS.findIndex((m) => m.id === entry.id);
    return found >= 0 ? found : 0;
  }, [entry]);

  const navigateTo = useCallback(
    (targetId: string, explicitDir?: 1 | -1) => {
      const targetIdx = OPEN_SOURCE_MONUMENTS.findIndex((m) => m.id === targetId);
      if (explicitDir) {
        setDirection(explicitDir);
      } else if (targetIdx >= 0) {
        setDirection(targetIdx >= activeIdx ? 1 : -1);
      }
      tactileHaptics.trigger(targetId === entry?.id ? 'boundary' : 'detent');
      onSelectMonument(targetId);
    },
    [activeIdx, entry?.id, onSelectMonument],
  );

  // Reset transient state when modal opens or switches monument
  useEffect(() => {
    if (!activeMonumentId) return;
    setActiveRepoJump(null);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeMonumentId]);

  useEffect(() => {
    if (!activeMonumentId) {
      setQuery('');
    }
  }, [activeMonumentId]);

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
          OPEN_SOURCE_MONUMENTS[
            (activeIdx - 1 + OPEN_SOURCE_MONUMENTS.length) % OPEN_SOURCE_MONUMENTS.length
          ];
        if (prev) navigateTo(prev.id, -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = OPEN_SOURCE_MONUMENTS[(activeIdx + 1) % OPEN_SOURCE_MONUMENTS.length];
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

  const handleJumpToRepo = useCallback((fullName: string) => {
    tactileHaptics.trigger('selection');
    setActiveRepoJump(fullName);
    const el = repoSectionRefs.current[fullName];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const prevMonument =
    OPEN_SOURCE_MONUMENTS[
      (activeIdx - 1 + OPEN_SOURCE_MONUMENTS.length) % OPEN_SOURCE_MONUMENTS.length
    ];
  const nextMonument =
    OPEN_SOURCE_MONUMENTS[(activeIdx + 1) % OPEN_SOURCE_MONUMENTS.length];

  const maxMonthMerges = Math.max(1, ...OPEN_SOURCE_SNAPSHOT.byMonth.map((m) => m.merged));
  const maxPrefixCount = Math.max(1, ...OPEN_SOURCE_SNAPSHOT.titlePrefixes.map((p) => p.count));

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {entry && (
          <motion.div
            key="oss-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_APPLE }}
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-[#04070d]/78 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="oss-inspector-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                tactileHaptics.trigger('navigation');
                onClose();
              }
            }}
          >
            <motion.div
              key="oss-sheet"
              initial={{ opacity: 0, scale: 0.968, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.975, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_APPLE }}
              className="relative w-full max-w-6xl max-h-[89vh] rounded-2xl border border-white/[0.1] bg-[#0b0f17] shadow-[0_32px_96px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.06)] flex flex-col overflow-hidden text-[#eae5da]"
            >
              {/* Top Inspector Bar */}
              <header className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0 bg-[#0d121c]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                    <span>Open Source Archive</span>
                    <span aria-hidden="true">·</span>
                    <span>Snapshot {OPEN_SOURCE_SNAPSHOT.snapshotLabel}</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5 min-w-0">
                    <h2
                      id="oss-inspector-title"
                      className="text-xl sm:text-2xl font-bold tracking-tight text-[#f5f3ee] truncate"
                      style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                    >
                      {formatDisplayTitle(entry)}
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleCopyText(entry.orgUrl, `org-${entry.id}`)}
                      title="Copy GitHub URL"
                      className="inline-flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-[#f5f3ee] transition-colors cursor-pointer shrink-0 active:scale-[0.97]"
                    >
                      <span>@{entry.owner}</span>
                      {copiedId === `org-${entry.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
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
                    title={tactileEnabled ? 'Tactile feedback on' : 'Tactile feedback muted'}
                    className="h-10 px-3 rounded-lg border border-white/[0.1] bg-white/[0.025] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                  >
                    {tactileEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    )}
                    <span className="hidden md:inline">
                      {tactileEnabled ? 'Haptics' : 'Muted'}
                    </span>
                  </button>

                  <a
                    href={entry.orgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => tactileHaptics.trigger('navigation')}
                    className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#f5f3ee] transition-colors whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                  >
                    <span>View on GitHub</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      tactileHaptics.trigger('navigation');
                      onClose();
                    }}
                    aria-label="Close Open Source Inspector"
                    className="w-10 h-10 rounded-lg border border-white/[0.1] text-slate-400 hover:text-[#f5f3ee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Two-Pane Body */}
              <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
                {/* Left Rail: Organization & Repository Roster */}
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
                        placeholder="Filter 21 owners or repos..."
                        aria-label="Filter organizations and repositories"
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
                        <EmptyFilterIllustration />
                        <p className="text-xs text-slate-400">
                          No organizations or repositories match “{query.trim()}”.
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
                      filteredList.map((item) => {
                        const selected = item.id === entry.id;
                        const subLabel =
                          item.kind === 'github-hub'
                            ? 'Summary · All totals'
                            : item.kind === 'joined-org'
                              ? formatRoleOnly(item.roleLabel)
                              : item.repos.map((r) => r.shortName).join(', ');

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => navigateTo(item.id)}
                            className={`relative w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2.5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
                              selected
                                ? 'text-[#f5f3ee]'
                                : 'text-slate-300 hover:bg-white/[0.035] hover:text-[#f5f3ee]'
                            }`}
                          >
                            {selected && (
                              <motion.div
                                layoutId="oss-sidebar-active"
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
                              <OwnerEmblem entry={item} selected={selected} />
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium truncate leading-tight">
                                  {item.owner}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {subLabel}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`relative z-10 text-xs font-mono tabular-nums shrink-0 ${
                                selected ? 'text-emerald-400 font-semibold' : 'text-slate-400'
                              }`}
                            >
                              {item.mergedPRs}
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
                      {/* Overview Strip */}
                      <section className="pb-6 border-b border-white/[0.08] space-y-3 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-medium text-emerald-400">
                              {formatRoleOnly(entry.roleLabel)}
                            </span>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#eae5da]">
                              <GitPullRequest className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                              {entry.mergedPRs} merged PR{entry.mergedPRs === 1 ? '' : 's'}
                            </span>
                            {entry.commits > 0 && entry.id !== 'github-hub' && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                                  <GitCommitHorizontal className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                  {entry.commits} commit{entry.commits === 1 ? '' : 's'}
                                </span>
                              </>
                            )}
                          </div>

                          <a
                            href={entry.orgUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => tactileHaptics.trigger('navigation')}
                            className="sm:hidden inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                          >
                            <span>GitHub</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>

                        <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                          {entry.summary}
                        </p>

                        {/* Repository Quick-Jump Tabs (Interactive Segment Control for Multi-Repo Owners) */}
                        {entry.id !== 'github-hub' && entry.repos.length > 1 && (
                          <div className="pt-1 flex flex-wrap items-center gap-1.5">
                            {entry.repos.map((repo) => {
                              const isFocused = activeRepoJump === repo.fullName;
                              return (
                                <button
                                  key={repo.fullName}
                                  type="button"
                                  onClick={() => handleJumpToRepo(repo.fullName)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] border ${
                                    isFocused
                                      ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                                      : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-[#f5f3ee]'
                                  }`}
                                >
                                  <FolderGit2 className="w-3 h-3 opacity-70" aria-hidden="true" />
                                  <span>{repo.shortName}</span>
                                  <span className="text-slate-500 tabular-nums">{repo.merged}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </section>

                      {entry.id === 'github-hub' ? (
                        /* CENTRAL GITHUB HUB LEDGER */
                        <div className="space-y-8">
                          {/* Unified Hairline KPI Strip */}
                          <section aria-label="Contribution metrics">
                            <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl divide-x divide-y divide-white/[0.08] bg-[#0e131e]">
                              {[
                                { label: 'Total merged PRs', value: String(OPEN_SOURCE_SNAPSHOT.totals.merged) },
                                {
                                  label: 'External merged PRs',
                                  value: String(OPEN_SOURCE_SNAPSHOT.totals.externalMerged),
                                },
                                { label: 'External repositories', value: String(OPEN_SOURCE_SNAPSHOT.totals.repos) },
                                { label: 'Upstream owners', value: String(OPEN_SOURCE_SNAPSHOT.totals.owners) },
                                {
                                  label: 'External lines changed',
                                  value: `+${OPEN_SOURCE_SNAPSHOT.totals.linesAdded.toLocaleString()} / −${OPEN_SOURCE_SNAPSHOT.totals.linesDeleted.toLocaleString()}`,
                                },
                                {
                                  label: 'External files touched',
                                  value: OPEN_SOURCE_SNAPSHOT.totals.filesTouched.toLocaleString(),
                                },
                                {
                                  label: 'Own repositories',
                                  value: `${OPEN_SOURCE_SNAPSHOT.totals.ownMerged} across ${OPEN_SOURCE_SNAPSHOT.totals.ownReposCount}`,
                                },
                                {
                                  label: '12-month contributions',
                                  value: OPEN_SOURCE_SNAPSHOT.totals.contributionsLast12M.toLocaleString(),
                                },
                              ].map((stat) => (
                                <div key={stat.label} className="p-4">
                                  <div className="text-xs text-slate-400">{stat.label}</div>
                                  <div className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-[#f5f3ee]">
                                    {stat.value}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </section>

                          {/* Joined Organizations */}
                          <section className="space-y-3">
                            <h3 className="text-sm font-semibold text-[#f5f3ee]">
                              Joined GitHub Organizations
                            </h3>
                            <div className="grid sm:grid-cols-2 gap-4">
                              {JOINED_ORGANIZATIONS.map((org) => (
                                <button
                                  key={org.login}
                                  type="button"
                                  onClick={() => navigateTo(org.login)}
                                  className="group text-left rounded-xl border border-white/[0.08] bg-[#0e131e] hover:border-white/20 hover:bg-[#121826] p-4 transition-colors cursor-pointer space-y-2 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="text-sm font-semibold text-[#f5f3ee] group-hover:text-emerald-300 transition-colors">
                                      {org.name}
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 whitespace-nowrap shrink-0">
                                      <span>
                                        {org.role} · {org.membership}
                                      </span>
                                      <ArrowUpRight
                                        className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                                        aria-hidden="true"
                                      />
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400 leading-relaxed">
                                    {org.description}
                                  </p>
                                  <div className="text-xs font-mono tabular-nums text-slate-300 pt-1">
                                    @{org.login} · {org.mergedInOrgRepos} merged PR
                                    {org.mergedInOrgRepos === 1 ? '' : 's'} · {org.repos.join(', ')}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </section>

                          {/* Monthly Cadence & Commit Taxonomy (Animated Proportional Ledger Bars) */}
                          <section className="grid sm:grid-cols-2 gap-6">
                            <div className="space-y-3">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="text-sm font-semibold text-[#f5f3ee]">Monthly Merges</h3>
                                <span className="text-xs text-slate-500 font-mono tabular-nums">
                                  {OPEN_SOURCE_SNAPSHOT.windowStart} to {OPEN_SOURCE_SNAPSHOT.windowEnd}
                                </span>
                              </div>
                              <div className="border-t border-white/[0.08] divide-y divide-white/[0.06]">
                                {OPEN_SOURCE_SNAPSHOT.byMonth.map((m, idx) => (
                                  <div
                                    key={m.month}
                                    className="py-2.5 flex items-center gap-4 text-xs"
                                  >
                                    <span className="w-20 font-mono text-slate-400 shrink-0">
                                      {m.month}
                                    </span>
                                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                      <motion.div
                                        className="h-full rounded-full bg-emerald-400/85 origin-left"
                                        initial={{ scaleX: 0 }}
                                        animate={{ scaleX: m.merged / maxMonthMerges }}
                                        transition={{
                                          duration: 0.42,
                                          delay: 0.04 + idx * 0.035,
                                          ease: EASE_OUT_EXPO,
                                        }}
                                      />
                                    </div>
                                    <span className="w-10 text-right font-mono tabular-nums font-medium text-[#f5f3ee]">
                                      {m.merged}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-baseline justify-between gap-2">
                                <h3 className="text-sm font-semibold text-[#f5f3ee]">
                                  External PR Categories
                                </h3>
                                <span className="text-xs text-slate-500 font-mono tabular-nums">
                                  400 external
                                </span>
                              </div>
                              <div className="border-t border-white/[0.08] divide-y divide-white/[0.06]">
                                {OPEN_SOURCE_SNAPSHOT.titlePrefixes.map((p, idx) => (
                                  <div
                                    key={p.prefix}
                                    className="py-2.5 flex items-center gap-4 text-xs"
                                  >
                                    <span className="w-20 font-mono text-slate-300 shrink-0">
                                      {p.prefix}
                                    </span>
                                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                      <motion.div
                                        className="h-full rounded-full bg-slate-300/75 origin-left"
                                        initial={{ scaleX: 0 }}
                                        animate={{ scaleX: p.count / maxPrefixCount }}
                                        transition={{
                                          duration: 0.42,
                                          delay: 0.04 + idx * 0.035,
                                          ease: EASE_OUT_EXPO,
                                        }}
                                      />
                                    </div>
                                    <span className="w-10 text-right font-mono tabular-nums font-medium text-[#f5f3ee]">
                                      {p.count}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </section>

                          {/* Own Repositories Hairline Ledger Table */}
                          <section className="space-y-3">
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#f5f3ee]">
                                Own Repositories
                              </h3>
                              <span className="text-xs text-slate-500 font-mono tabular-nums">
                                {OPEN_SOURCE_SNAPSHOT.totals.ownMerged} merged across{' '}
                                {OPEN_SOURCE_SNAPSHOT.totals.ownReposCount} repos
                              </span>
                            </div>
                            <div className="border-t border-b border-white/[0.08] divide-y divide-white/[0.06]">
                              {OWN_MERGED_REPOS.map((own) => (
                                <a
                                  key={own.fullName}
                                  href={own.representativePR.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => tactileHaptics.trigger('navigation')}
                                  className="group flex items-center justify-between gap-4 px-2 py-2.5 hover:bg-white/[0.03] transition-colors active:scale-[0.996]"
                                >
                                  <div className="min-w-0 flex-1 grid sm:grid-cols-[215px_1fr] gap-1 sm:gap-4 items-baseline">
                                    <span className="text-xs font-mono font-medium text-[#eae5da] group-hover:text-emerald-300 truncate transition-colors">
                                      {own.fullName}
                                    </span>
                                    <span className="text-xs text-slate-400 truncate">
                                      #{own.representativePR.n} {own.representativePR.title}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-xs font-mono tabular-nums text-slate-300">
                                      {own.merged} PR{own.merged === 1 ? '' : 's'}
                                    </span>
                                    <ArrowUpRight
                                      className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                                      aria-hidden="true"
                                    />
                                  </div>
                                </a>
                              ))}
                            </div>
                          </section>
                        </div>
                      ) : (
                        /* ORGANIZATION / REPOSITORY DETAIL LEDGER (Pure Hairline Architecture — Zero Nested Cards) */
                        <div className="space-y-8 divide-y divide-white/[0.08]">
                          {entry.repos.map((repo, idx) => (
                            <section
                              key={repo.fullName}
                              ref={(node) => {
                                repoSectionRefs.current[repo.fullName] = node;
                              }}
                              className={idx > 0 ? 'pt-8 space-y-4 scroll-mt-4' : 'space-y-4 scroll-mt-4'}
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <a
                                      href={`https://github.com/${repo.fullName}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => tactileHaptics.trigger('navigation')}
                                      className="group inline-flex items-center gap-1.5 text-base font-semibold font-mono text-[#f5f3ee] hover:text-emerald-300 transition-colors"
                                    >
                                      <span>{repo.fullName}</span>
                                      <ArrowUpRight
                                        className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                                        aria-hidden="true"
                                      />
                                    </a>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyText(repo.fullName, `repo-${repo.fullName}`)
                                      }
                                      aria-label={`Copy ${repo.fullName}`}
                                      title="Copy repository slug"
                                      className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors cursor-pointer"
                                    >
                                      {copiedId === `repo-${repo.fullName}` ? (
                                        <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                                      ) : (
                                        <Copy className="w-3 h-3" aria-hidden="true" />
                                      )}
                                    </button>
                                  </div>
                                  <p className="mt-1 text-xs text-slate-400">{repo.description}</p>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums text-slate-400 shrink-0">
                                  <span className="text-emerald-400 font-medium">
                                    {repo.merged} merged
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {repo.commits} commit{repo.commits === 1 ? '' : 's'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{repo.language}</span>
                                  {repo.stars > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Star className="w-3 h-3 text-amber-400/80" aria-hidden="true" />
                                        {repo.stars.toLocaleString()}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                                <span className="text-slate-400">Scope: </span>
                                {repo.theme}
                              </p>

                              <div className="space-y-2">
                                <div className="text-xs text-slate-400">
                                  Merged pull requests ({repo.samplePRs.length} shown
                                  {repo.merged > repo.samplePRs.length
                                    ? ` of ${repo.merged} total`
                                    : ''}
                                  )
                                </div>
                                <ul className="border-t border-b border-white/[0.08] divide-y divide-white/[0.06]">
                                  {repo.samplePRs.map((pr) => {
                                    const parsed = splitPrPrefix(pr.title);
                                    return (
                                      <li key={`${repo.fullName}#${pr.n}`}>
                                        <a
                                          href={pr.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={() => tactileHaptics.trigger('navigation')}
                                          className="group flex items-center justify-between gap-4 px-2 py-3 hover:bg-white/[0.03] transition-colors active:scale-[0.997]"
                                        >
                                          <div className="min-w-0 flex items-baseline gap-3">
                                            <span className="text-xs font-mono tabular-nums text-emerald-400 shrink-0 w-16">
                                              #{pr.n}
                                            </span>
                                            <span className="text-xs sm:text-sm text-[#eae5da] group-hover:text-white leading-snug">
                                              {parsed.prefix && (
                                                <span className="font-mono text-xs text-slate-400 mr-1.5">
                                                  {parsed.prefix}
                                                </span>
                                              )}
                                              {parsed.body}
                                            </span>
                                          </div>
                                          <ArrowUpRight
                                            className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0 transition-transform"
                                            aria-hidden="true"
                                          />
                                        </a>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            </section>
                          ))}
                        </div>
                      )}

                      {/* Trademark & Attribution Disclaimer */}
                      <footer className="pt-6 border-t border-white/[0.08] space-y-2 text-xs text-slate-400 leading-relaxed max-w-3xl">
                        <h3 className="text-xs font-semibold text-slate-300">
                          Trademark &amp; Attribution Disclaimer
                        </h3>
                        <p>
                          All product names, logos, and brands displayed in this experience are the
                          property of their respective owners. They are used strictly for
                          identification purposes to showcase verified, merged open-source
                          contributions and do not imply endorsement, sponsorship, affiliation, or
                          employment.
                        </p>
                        <p>
                          If you represent any of these organizations and would like a logo removed
                          or updated, please reach out through my email (
                          <a
                            href={`mailto:${PORTFOLIO_OWNER.email}`}
                            onClick={() => tactileHaptics.trigger('selection')}
                            className="text-slate-200 hover:text-white underline underline-offset-4 decoration-white/25 font-mono"
                          >
                            {PORTFOLIO_OWNER.email}
                          </a>
                          ) or any of the social links listed in the{' '}
                          <span className="text-slate-200 font-medium">Contact</span> section (
                          <a
                            href={PORTFOLIO_OWNER.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => tactileHaptics.trigger('selection')}
                            className="text-slate-200 hover:text-white underline underline-offset-4 decoration-white/25"
                          >
                            GitHub
                          </a>
                          {' · '}
                          <a
                            href={PORTFOLIO_OWNER.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => tactileHaptics.trigger('selection')}
                            className="text-slate-200 hover:text-white underline underline-offset-4 decoration-white/25"
                          >
                            LinkedIn
                          </a>
                          ), and I will promptly comply.
                        </p>
                      </footer>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Footer Navigator */}
              <div className="px-5 sm:px-6 py-3 border-t border-white/[0.08] bg-[#0d121c] flex items-center justify-between gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo(prevMonument.id, -1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.1] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span className="truncate max-w-[130px] sm:max-w-[200px]">
                    {prevMonument.owner}
                  </span>
                </button>

                <div className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {activeIdx + 1} of {OPEN_SOURCE_MONUMENTS.length}
                  <span className="hidden sm:inline"> · ← / → keys · / search</span>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo(nextMonument.id, 1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.1] hover:bg-white/[0.06] text-xs font-medium text-slate-300 hover:text-[#f5f3ee] transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
                >
                  <span className="truncate max-w-[130px] sm:max-w-[200px]">
                    {nextMonument.owner}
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
