import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Fingerprint,
  GitMerge,
  GitPullRequest,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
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

interface OpenSourceInspectorModalProps {
  activeMonumentId: string | null;
  onSelectMonument: (id: string) => void;
  onClose: () => void;
}

export function OpenSourceInspectorModal({
  activeMonumentId,
  onSelectMonument,
  onClose,
}: OpenSourceInspectorModalProps) {
  const [query, setQuery] = useState('');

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

  useEffect(() => {
    if (!activeMonumentId) return;
    setQuery('');
  }, [activeMonumentId]);

  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev =
          OPEN_SOURCE_MONUMENTS[
            (activeIdx - 1 + OPEN_SOURCE_MONUMENTS.length) % OPEN_SOURCE_MONUMENTS.length
          ];
        if (prev) onSelectMonument(prev.id);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const next = OPEN_SOURCE_MONUMENTS[(activeIdx + 1) % OPEN_SOURCE_MONUMENTS.length];
        if (next) onSelectMonument(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, activeIdx, onSelectMonument]);

  if (!entry) return null;

  const prevMonument =
    OPEN_SOURCE_MONUMENTS[
      (activeIdx - 1 + OPEN_SOURCE_MONUMENTS.length) % OPEN_SOURCE_MONUMENTS.length
    ];
  const nextMonument =
    OPEN_SOURCE_MONUMENTS[(activeIdx + 1) % OPEN_SOURCE_MONUMENTS.length];

  const isHub = entry.id === 'github-hub';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oss-inspector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-5xl max-h-[88vh] rounded-2xl border border-emerald-400/50 shadow-[0_0_65px_rgba(16,185,129,0.22)] flex flex-col overflow-hidden text-slate-100"
        style={{
          background:
            'linear-gradient(168deg, rgba(8, 22, 32, 0.98) 0%, rgba(9, 15, 26, 0.99) 100%)',
        }}
      >
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${entry.accent}33 0%, ${entry.accent} 50%, #10b98166 100%)`,
          }}
        />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-emerald-400/20 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              <Fingerprint className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Open Source Commons · Biometric Record Verification</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-mono">
                Snapshot: {OPEN_SOURCE_SNAPSHOT.snapshotLabel}
              </span>
            </div>
            <h2
              id="oss-inspector-title"
              className="mt-1 text-lg sm:text-2xl font-bold text-white truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {entry.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={entry.orgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-100 transition-colors"
            >
              <span>Open on GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Open Source Inspector"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Left Rail: Interactive Plaza Roster */}
          <aside className="md:w-72 border-b md:border-b-0 md:border-r border-slate-400/15 bg-slate-950/55 flex flex-col shrink-0 max-h-48 md:max-h-none">
            <div className="p-3 border-b border-slate-400/10">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter 21 owners or repos..."
                  aria-label="Filter organizations and repositories"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredList.map((item) => {
                const selected = item.id === entry.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectMonument(item.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-white'
                        : 'border-transparent hover:bg-slate-800/70 text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.accent }}
                        />
                        <span className="text-xs font-semibold truncate">{item.owner}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 truncate pl-3.5">
                        {item.kind === 'github-hub'
                          ? 'Central Hub · All Totals'
                          : item.kind === 'joined-org'
                            ? item.roleLabel.split(' ')[0] + ' Org'
                            : item.repos.map((r) => r.shortName).join(', ')}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700/70 text-emerald-300 shrink-0">
                      {item.mergedPRs}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Main Pane: Selected Organization / Repo / Merged PRs */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Role & Badge Banner */}
            <div className="rounded-xl border border-slate-700/70 bg-slate-900/65 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-md text-xs font-bold border"
                    style={{
                      borderColor: `${entry.accent}66`,
                      backgroundColor: `${entry.accent}22`,
                      color: entry.accent,
                    }}
                  >
                    {entry.roleLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-200">
                    <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{entry.mergedPRs} Merged PRs</span>
                  </span>
                  {entry.commits > 0 && !isHub && (
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-xs font-mono text-slate-300">
                      {entry.commits} Commit{entry.commits === 1 ? '' : 's'}
                    </span>
                  )}
                </div>

                <a
                  href={entry.orgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-emerald-300"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{entry.summary}</p>
            </div>

            {isHub ? (
              /* CENTRAL GITHUB HUB DASHBOARD */
              <div className="space-y-5">
                {/* Authoritative Hard Numbers Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Total Merged PRs', value: String(OPEN_SOURCE_SNAPSHOT.totals.merged) },
                    { label: 'External Merged PRs', value: String(OPEN_SOURCE_SNAPSHOT.totals.externalMerged) },
                    { label: 'External Repos', value: String(OPEN_SOURCE_SNAPSHOT.totals.repos) },
                    { label: 'External Owners', value: String(OPEN_SOURCE_SNAPSHOT.totals.owners) },
                    {
                      label: 'Lines Changed (Ext)',
                      value: `+${OPEN_SOURCE_SNAPSHOT.totals.linesAdded.toLocaleString()} / −${OPEN_SOURCE_SNAPSHOT.totals.linesDeleted.toLocaleString()}`,
                    },
                    {
                      label: 'Files Touched (Ext)',
                      value: OPEN_SOURCE_SNAPSHOT.totals.filesTouched.toLocaleString(),
                    },
                    {
                      label: 'Own Repos Merged',
                      value: `${OPEN_SOURCE_SNAPSHOT.totals.ownMerged} (${OPEN_SOURCE_SNAPSHOT.totals.ownReposCount} repos)`,
                    },
                    {
                      label: '12m Contributions',
                      value: OPEN_SOURCE_SNAPSHOT.totals.contributionsLast12M.toLocaleString(),
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-slate-700/70 bg-slate-900/75 p-3"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {stat.label}
                      </div>
                      <div className="mt-1 text-base sm:text-lg font-bold font-mono text-emerald-300">
                        {stat.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Joined Organizations Cards */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Joined GitHub Organizations (Flanking Guardians)</span>
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {JOINED_ORGANIZATIONS.map((org) => (
                      <button
                        key={org.login}
                        type="button"
                        onClick={() => onSelectMonument(org.login)}
                        className="text-left rounded-xl border border-cyan-400/35 bg-slate-900/80 hover:border-cyan-300 p-3.5 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{org.name} (@{org.login})</span>
                          <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-bold uppercase text-cyan-200">
                            {org.role} · {org.membership}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-snug">{org.description}</p>
                        <div className="text-[11px] font-mono text-emerald-300">
                          {org.mergedInOrgRepos} merged PR{org.mergedInOrgRepos === 1 ? '' : 's'} · {org.repos.join(', ')} → Inspect
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Window, Prefixes & Monthly Cadence */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-700/70 bg-slate-900/65 p-3.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Monthly Merges ({OPEN_SOURCE_SNAPSHOT.windowStart} → {OPEN_SOURCE_SNAPSHOT.windowEnd})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {OPEN_SOURCE_SNAPSHOT.byMonth.map((m) => (
                        <div
                          key={m.month}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-mono"
                        >
                          <span className="text-slate-400">{m.month}:</span>{' '}
                          <span className="text-emerald-300 font-bold">{m.merged}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-700/70 bg-slate-900/65 p-3.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      External PR Title Prefixes (400 External)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {OPEN_SOURCE_SNAPSHOT.titlePrefixes.map((p) => (
                        <div
                          key={p.prefix}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-mono"
                        >
                          <span className="text-cyan-300">{p.prefix}</span>{' '}
                          <span className="text-white font-bold">{p.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Own Repos List (34 merged across 13 aashish254/* repos) */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>Own Repositories ({OPEN_SOURCE_SNAPSHOT.totals.ownMerged} Merged across 13 repos)</span>
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {OWN_MERGED_REPOS.map((own) => (
                      <a
                        key={own.fullName}
                        href={own.representativePR.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-700/60 bg-slate-900/65 hover:border-emerald-400/50 p-2.5 transition-colors flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate font-mono">
                            {own.fullName}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                            #{own.representativePR.n} {own.representativePR.title}
                          </div>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-[11px] font-mono text-emerald-300 shrink-0">
                          {own.merged} PR{own.merged === 1 ? '' : 's'}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ORGANIZATION / OWNER REPOS & MERGED PRs */
              <div className="space-y-4">
                {entry.repos.map((repo) => (
                  <div
                    key={repo.fullName}
                    className="rounded-xl border border-slate-700/75 bg-slate-900/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <a
                          href={`https://github.com/${repo.fullName}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold font-mono text-emerald-300 hover:text-emerald-200"
                        >
                          <span>{repo.fullName}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <p className="mt-0.5 text-xs text-slate-400">{repo.description}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 font-bold">
                          {repo.merged} merged
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                          {repo.commits} commit{repo.commits === 1 ? '' : 's'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                          {repo.language}
                        </span>
                        {repo.stars > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-200">
                            <Star className="w-3 h-3" aria-hidden="true" />
                            <span>{repo.stars.toLocaleString()}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-200 leading-relaxed">
                      <span className="font-semibold text-cyan-300">Focus: </span>
                      {repo.theme}
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                        <GitPullRequest className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                        <span>
                          Merged Pull Requests ({repo.samplePRs.length} recorded
                          {repo.merged > repo.samplePRs.length
                            ? ` of ${repo.merged} total`
                            : ''}
                          )
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {repo.samplePRs.map((pr) => (
                          <li key={`${repo.fullName}#${pr.n}`}>
                            <a
                              href={pr.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-800/90 hover:border-emerald-400/60 bg-slate-950/75 hover:bg-emerald-500/10 px-3 py-2 transition-colors"
                            >
                              <div className="min-w-0 flex items-baseline gap-2">
                                <span className="text-xs font-mono font-bold text-emerald-300 shrink-0">
                                  #{pr.n}
                                </span>
                                <span className="text-xs sm:text-sm text-slate-200 group-hover:text-white leading-snug">
                                  {pr.title}
                                </span>
                              </div>
                              <ExternalLink
                                className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-300 shrink-0"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Navigator */}
        <div className="px-5 py-3 border-t border-emerald-400/20 bg-slate-950/75 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelectMonument(prevMonument.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-400/50 text-xs font-semibold text-slate-200 hover:text-emerald-200 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span className="truncate max-w-[140px] sm:max-w-[200px]">{prevMonument.owner}</span>
          </button>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 hidden sm:inline" aria-hidden="true" />
            <span>
              {activeIdx + 1} / {OPEN_SOURCE_MONUMENTS.length} Monuments · ← / → switch
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectMonument(nextMonument.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-400/50 text-xs font-semibold text-slate-200 hover:text-emerald-200 transition-colors cursor-pointer"
          >
            <span className="truncate max-w-[140px] sm:max-w-[200px]">{nextMonument.owner}</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
