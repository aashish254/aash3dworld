export interface OpenSourceSamplePR {
  n: number;
  title: string;
  url: string;
}

export interface OpenSourceRepoRecord {
  fullName: string;
  shortName: string;
  merged: number;
  commits: number;
  language: string;
  stars: number;
  description: string;
  theme: string;
  samplePRs: ReadonlyArray<OpenSourceSamplePR>;
}

export interface OpenSourceJoinedOrgRecord {
  login: string;
  name: string;
  role: 'member' | 'admin';
  membership: 'public' | 'private';
  created: string;
  description: string;
  mergedInOrgRepos: number;
  repos: ReadonlyArray<string>;
  url: string;
}

export interface OpenSourceOwnRepoRecord {
  fullName: string;
  merged: number;
  representativePR: OpenSourceSamplePR;
}

export type OpenSourceMonumentKind =
  | 'github-hub'
  | 'joined-org'
  | 'hero-owner'
  | 'org-stele';

export interface OpenSourceMonumentEntry {
  id: string;
  title: string;
  owner: string;
  badgeText: string;
  kind: OpenSourceMonumentKind;
  roleLabel: string;
  mergedPRs: number;
  commits: number;
  accent: string;
  summary: string;
  sculptureStyle:
    | 'github'
    | 'code-charity'
    | 'locvel'
    | 'laya'
    | 'meta'
    | 'apple'
    | 'microsoft'
    | 'freecodecamp'
    | 'public-apis'
    | 'mdn'
    | 'odysseus'
    | 'stablyai'
    | 'openclaw'
    | 'openworker'
    | 'mempalace'
    | 'headroom'
    | 'paperclipai'
    | 'pycqa'
    | 'stellarcanary'
    | 'tt-a1i'
    | 'bureado-chuckwondo';
  /** Local precinct coordinates of the sculpture base */
  lx: number;
  lz: number;
  /** Local precinct coordinates where the interactive Fingerprint Stone Pillar / Prompt centers */
  pillarLx: number;
  pillarLz: number;
  /** Dedicated individual section courtyard half-extents (meters) */
  courtHalfX: number;
  courtHalfZ: number;
  orgUrl: string;
  repos: ReadonlyArray<OpenSourceRepoRecord>;
}

export const OPEN_SOURCE_PRECINCT_CENTER = {
  x: 488,
  z: 96,
} as const;

export const OPEN_SOURCE_SNAPSHOT = {
  snapshotDate: '2026-12-13',
  snapshotLabel: '13 December 2026',
  login: 'aashish254',
  profileUrl: 'https://github.com/aashish254',
  windowStart: '2026-09-18',
  windowEnd: '2026-12-12',
  totals: {
    authored: 552,
    merged: 434,
    externalMerged: 400,
    ownMerged: 34,
    ownReposCount: 13,
    repos: 32,
    owners: 21,
    reviewedPRs: 31,
    commentedPRs: 183,
    linesAdded: 57873,
    linesDeleted: 4536,
    filesTouched: 1321,
    contributionsLast12M: 2038,
    followers: 85,
    publicRepos: 101,
  },
  byMonth: [
    { month: 'Sep 2026', merged: 97 },
    { month: 'Oct 2026', merged: 265 },
    { month: 'Nov 2026', merged: 66 },
    { month: 'Dec 2026', merged: 6 },
  ],
  titlePrefixes: [
    { prefix: 'fix(', count: 192 },
    { prefix: 'docs(', count: 90 },
    { prefix: 'feat(', count: 60 },
    { prefix: 'other', count: 58 },
  ],
} as const;

export const JOINED_ORGANIZATIONS: ReadonlyArray<OpenSourceJoinedOrgRecord> = [
  {
    login: 'code-charity',
    name: 'Code Charity',
    role: 'member',
    membership: 'public',
    created: '2021-02-12',
    description:
      'Thinkers & friends - Pick a Global To-Do or help us fulfill wishes for 850k users.',
    mergedInOrgRepos: 1,
    repos: ['code-charity/youtube'],
    url: 'https://github.com/code-charity',
  },
  {
    login: 'locvel',
    name: 'Locvel',
    role: 'admin',
    membership: 'private',
    created: '2026-11-15',
    description: 'Open source, privacy-first, local-first software.',
    mergedInOrgRepos: 7,
    repos: ['locvel/voite', 'locvel/.github'],
    url: 'https://github.com/locvel',
  },
];

export const OWN_MERGED_REPOS: ReadonlyArray<OpenSourceOwnRepoRecord> = [
  {
    fullName: 'aashish254/Aniflow',
    merged: 5,
    representativePR: {
      n: 22,
      title: 'chore(deps): group codeql-action updates and ignore incompatible bumps',
      url: 'https://github.com/aashish254/Aniflow/pull/22',
    },
  },
  {
    fullName: 'aashish254/ai-image-detection',
    merged: 3,
    representativePR: {
      n: 8,
      title: 'ci: validate frontend dependency changes',
      url: 'https://github.com/aashish254/ai-image-detection/pull/8',
    },
  },
  {
    fullName: 'aashish254/limen',
    merged: 3,
    representativePR: {
      n: 9,
      title: 'ci: pin Python 3.9 jobs to Ubuntu 24.04',
      url: 'https://github.com/aashish254/limen/pull/9',
    },
  },
  {
    fullName: 'aashish254/burn',
    merged: 3,
    representativePR: {
      n: 5,
      title: 'test: make budget period fixtures independent of the current month',
      url: 'https://github.com/aashish254/burn/pull/5',
    },
  },
  {
    fullName: 'aashish254/myna',
    merged: 3,
    representativePR: {
      n: 10,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/myna/pull/10',
    },
  },
  {
    fullName: 'aashish254/flash-coder',
    merged: 3,
    representativePR: {
      n: 8,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/flash-coder/pull/8',
    },
  },
  {
    fullName: 'aashish254/stratmate',
    merged: 3,
    representativePR: {
      n: 13,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/stratmate/pull/13',
    },
  },
  {
    fullName: 'aashish254/synthverify',
    merged: 2,
    representativePR: {
      n: 5,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/synthverify/pull/5',
    },
  },
  {
    fullName: 'aashish254/loomswitch',
    merged: 2,
    representativePR: {
      n: 2,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/loomswitch/pull/2',
    },
  },
  {
    fullName: 'aashish254/sealvra',
    merged: 2,
    representativePR: {
      n: 6,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/sealvra/pull/6',
    },
  },
  {
    fullName: 'aashish254/agentvault',
    merged: 2,
    representativePR: {
      n: 9,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/agentvault/pull/9',
    },
  },
  {
    fullName: 'aashish254/Spillover',
    merged: 2,
    representativePR: {
      n: 3,
      title: 'chore: add pre-commit and zizmor automation',
      url: 'https://github.com/aashish254/Spillover/pull/3',
    },
  },
  {
    fullName: 'aashish254/awesome-selfhosted',
    merged: 1,
    representativePR: {
      n: 1,
      title: 'Spillover to File Transfer & Synchronization',
      url: 'https://github.com/aashish254/awesome-selfhosted/pull/1',
    },
  },
];

export const OPEN_SOURCE_MONUMENTS: ReadonlyArray<OpenSourceMonumentEntry> = [
  {
    id: 'github-hub',
    title: 'GitHub Sovereign Hub · @aashish254',
    owner: 'aashish254',
    badgeText: '434 Merged · 400 External · 32 Repos · 21 Owners',
    kind: 'github-hub',
    roleLabel: 'Central Open-Source Hub · 13 Dec 2026',
    mergedPRs: 434,
    commits: 2038,
    accent: '#10b981',
    summary:
      '400 external merged pull requests to 32 external repositories across 21 owners (18 Sep – 12 Dec 2026), +57,873/−4,536 lines across 1,321 files, plus 34 merged PRs across 13 own aashish254/* repositories (434 total merged out of 552 authored).',
    sculptureStyle: 'github',
    lx: 0,
    lz: 0,
    pillarLx: -6.2,
    pillarLz: -3.0,
    courtHalfX: 10.5,
    courtHalfZ: 10.5,
    orgUrl: 'https://github.com/aashish254',
    repos: [],
  },
  {
    id: 'code-charity',
    title: 'Code Charity (`code-charity`)',
    owner: 'code-charity',
    badgeText: 'Joined Org · Member · 1 Merged PR',
    kind: 'joined-org',
    roleLabel: 'Member (Public · Est. 2021-02-12)',
    mergedPRs: 1,
    commits: 1,
    accent: '#f59e0b',
    summary:
      'Member of Code Charity ("Thinkers & friends - Pick a Global To-Do or help us fulfill wishes for 850k users"). Shipped OPUS audio-codec blocking option in code-charity/youtube.',
    sculptureStyle: 'code-charity',
    lx: -74.5,
    lz: -64.5,
    pillarLx: -79.1,
    pillarLz: -58.1,
    courtHalfX: 12.5,
    courtHalfZ: 10.0,
    orgUrl: 'https://github.com/code-charity',
    repos: [
      {
        fullName: 'code-charity/youtube',
        shortName: 'youtube',
        merged: 1,
        commits: 1,
        language: 'JavaScript',
        stars: 4717,
        description: 'YouTube (Video) Browser-Extension. [Top1 FOSS.] Enrich your experience & choice!',
        theme: 'Feature contribution — option to block the OPUS audio codec.',
        samplePRs: [
          {
            n: 4364,
            title: 'feat(player): add option to block the OPUS audio codec (#4363)',
            url: 'https://github.com/code-charity/youtube/pull/4364',
          },
        ],
      },
    ],
  },
  {
    id: 'locvel',
    title: 'Locvel (`locvel`)',
    owner: 'locvel',
    badgeText: 'Joined Org · Admin · 7 Merged PRs',
    kind: 'joined-org',
    roleLabel: 'Admin (Est. 2026-11-15)',
    mergedPRs: 7,
    commits: 34,
    accent: '#22d3ee',
    summary:
      'Administrator of Locvel ("Open source, privacy-first, local-first software"). Maintains locvel/voite (offline encrypted voice recorder & diary) and locvel/.github governance (role ladder, backup-owner seat, AI-usage policy).',
    sculptureStyle: 'locvel',
    lx: -74.5,
    lz: 64.5,
    pillarLx: -79.1,
    pillarLz: 58.1,
    courtHalfX: 12.5,
    courtHalfZ: 10.0,
    orgUrl: 'https://github.com/locvel',
    repos: [
      {
        fullName: 'locvel/voite',
        shortName: 'voite',
        merged: 4,
        commits: 26,
        language: 'Dart',
        stars: 153,
        description:
          'Offline-first encrypted voice recorder and diary with local speech-to-text transcription',
        theme:
          'Org-maintainer work on a local-first app — screenshot/asset fixes, asset and doc cleanup, AI-usage policy.',
        samplePRs: [
          {
            n: 5,
            title: 'Update AI policy: welcome AI assistance with responsible use',
            url: 'https://github.com/locvel/voite/pull/5',
          },
          {
            n: 6,
            title: 'Clean up unused assets and documentation',
            url: 'https://github.com/locvel/voite/pull/6',
          },
          {
            n: 7,
            title: 'Fix missing iphone-home.png screenshot',
            url: 'https://github.com/locvel/voite/pull/7',
          },
          {
            n: 8,
            title: 'Fix: Use actual iPhone home screenshot (not iPad version)',
            url: 'https://github.com/locvel/voite/pull/8',
          },
        ],
      },
      {
        fullName: 'locvel/.github',
        shortName: '.github',
        merged: 3,
        commits: 8,
        language: 'Governance',
        stars: 0,
        description: 'Locvel organization profile & shared community governance.',
        theme: 'Org governance — role ladder, backup-owner seat and AI-usage policy in the org-wide repo.',
        samplePRs: [
          {
            n: 1,
            title: 'Update AI policy: welcome AI assistance with responsible use',
            url: 'https://github.com/locvel/.github/pull/1',
          },
          {
            n: 2,
            title: 'Add role ladder docs',
            url: 'https://github.com/locvel/.github/pull/2',
          },
          {
            n: 3,
            title: 'Document backup-owner seat in ROLES.md and GOVERNANCE.md',
            url: 'https://github.com/locvel/.github/pull/3',
          },
        ],
      },
    ],
  },
  {
    id: 'nandhakishorm',
    title: 'NandhaKishorM (`laya` & `vegaml`)',
    owner: 'NandhaKishorM',
    badgeText: 'Lead Outside Contributor · 323 Merged PRs',
    kind: 'hero-owner',
    roleLabel: 'Lead Outside Contributor · 533 Commits',
    mergedPRs: 323,
    commits: 533,
    accent: '#10b981',
    summary:
      'Lead outside contributor to NandhaKishorM/laya (322 merged PRs, 532 of ~3,188 commits) plus NandhaKishorM/vegaml (1 PR): fail-closed malformed input refusal, evals, hooks, TypeScript batch parity, MCP tools, calibration, and CLI parsing.',
    sculptureStyle: 'laya',
    lx: 74.5,
    lz: -64.5,
    pillarLx: 69.9,
    pillarLz: -58.1,
    courtHalfX: 12.5,
    courtHalfZ: 10.0,
    orgUrl: 'https://github.com/NandhaKishorM/laya',
    repos: [
      {
        fullName: 'NandhaKishorM/laya',
        shortName: 'laya',
        merged: 322,
        commits: 532,
        language: 'Python',
        stars: 36332,
        description:
          'Non-autoregressive System 1 decision engine — typed choice, score & yes/no decisions in a single forward pass across 100+ languages.',
        theme:
          'Lead outside contributor (532 of ~3,188 commits) — hardening model decisions so malformed input fails closed, with work across evals, hooks, TypeScript batch parity, MCP, calibration and video evidence.',
        samplePRs: [
          {
            n: 339,
            title: 'feat(ts): port structured decisions (decide) to laya-ts',
            url: 'https://github.com/NandhaKishorM/laya/pull/339',
          },
          {
            n: 513,
            title: 'feat(mcp): add laya_predict_batch and laya_route_batch tools',
            url: 'https://github.com/NandhaKishorM/laya/pull/513',
          },
          {
            n: 497,
            title: 'feat(router): predict_long — route, then scan the whole state in windows',
            url: 'https://github.com/NandhaKishorM/laya/pull/497',
          },
          {
            n: 520,
            title: 'feat(structured): add decide_batch, the throughput form of decide',
            url: 'https://github.com/NandhaKishorM/laya/pull/520',
          },
          {
            n: 1476,
            title: "fix(vega): refuse a malformed question by name, through laya's own question check",
            url: 'https://github.com/NandhaKishorM/laya/pull/1476',
          },
          {
            n: 1519,
            title: "fix(vega): translate engine's string-keyed choice labels back to caller's labels",
            url: 'https://github.com/NandhaKishorM/laya/pull/1519',
          },
        ],
      },
      {
        fullName: 'NandhaKishorM/vegaml',
        shortName: 'vegaml',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 327,
        description: 'Typed decisions from a frozen language model and a small physics engine.',
        theme: "CLI parsing — '=' inside question instructions is prose, not a separator.",
        samplePRs: [
          {
            n: 41,
            title: "fix(cli): an `=` inside a question's instructions is prose, not a separator",
            url: 'https://github.com/NandhaKishorM/vegaml/pull/41',
          },
        ],
      },
    ],
  },
  {
    id: 'meta',
    title: 'Meta (`meta`)',
    owner: 'meta',
    badgeText: '18 Merged PRs · 4 Repos',
    kind: 'hero-owner',
    roleLabel: 'Upstream Organization · 18 Merged PRs',
    mergedPRs: 18,
    commits: 19,
    accent: '#3b82f6',
    summary:
      '18 merged pull requests across 4 Meta repositories: recurring bug-fix work in Meta’s design system astryx (13), editor accessibility & playground fixes in lexical (3), AST attribute matching in jscodeshift (1), and input sanitization in prophet (1).',
    sculptureStyle: 'meta',
    lx: 74.5,
    lz: 64.5,
    pillarLx: 69.9,
    pillarLz: 58.1,
    courtHalfX: 12.5,
    courtHalfZ: 10.0,
    orgUrl: 'https://github.com/meta',
    repos: [
      {
        fullName: 'meta/astryx',
        shortName: 'astryx',
        merged: 13,
        commits: 13,
        language: 'TypeScript',
        stars: 36185,
        description: "An open source design system that's fully customizable and agent ready.",
        theme:
          'Recurring bug-fix contributor to Meta’s design system — core parsing/clamping correctness (parseColor, date/time bounds), accessibility (Toast announcements, keyboard-reachable disabled actions) and CLI/test coverage.',
        samplePRs: [
          {
            n: 10468,
            title: 'fix(core): parseColor answers null for names the prototype chain supplies',
            url: 'https://github.com/meta/astryx/pull/10468',
          },
          {
            n: 10159,
            title: 'fix(core): a time clamp with no whole minute inside the range keeps the bound',
            url: 'https://github.com/meta/astryx/pull/10159',
          },
          {
            n: 11175,
            title: 'fix(Toast): announce rendered message text',
            url: 'https://github.com/meta/astryx/pull/11175',
          },
          {
            n: 11169,
            title: 'fix(Item): keep disabled actions keyboard-reachable',
            url: 'https://github.com/meta/astryx/pull/11169',
          },
          {
            n: 11520,
            title: 'test(cli): cover fresh gather fallback on minimum Node',
            url: 'https://github.com/meta/astryx/pull/11520',
          },
        ],
      },
      {
        fullName: 'meta/lexical',
        shortName: 'lexical',
        merged: 3,
        commits: 3,
        language: 'TypeScript',
        stars: 24094,
        description: 'Extensible text editor framework focused on reliability, accessibility & performance.',
        theme:
          'Editor accessibility and playground correctness — roving-focus matching, read-only toggle via setEditable, percent-decoded checkout paths.',
        samplePRs: [
          {
            n: 9416,
            title: '[lexical-a11y] Bug Fix: Match a roving item by its composed focus target',
            url: 'https://github.com/meta/lexical/pull/9416',
          },
          {
            n: 9417,
            title: '[lexical-react] Bug Fix: Route the time-travel read-only toggle through setEditable',
            url: 'https://github.com/meta/lexical/pull/9417',
          },
          {
            n: 9415,
            title: '[lexical-playground][*] Bug Fix: Build the playground from a checkout whose path needs percent-decoding',
            url: 'https://github.com/meta/lexical/pull/9415',
          },
        ],
      },
      {
        fullName: 'meta/jscodeshift',
        shortName: 'jscodeshift',
        merged: 1,
        commits: 2,
        language: 'JavaScript',
        stars: 10057,
        description: 'A JavaScript codemod toolkit.',
        theme: 'AST matching — handling JSX attributes whose value is an expression in hasAttributes.',
        samplePRs: [
          {
            n: 755,
            title: 'match JSX attributes whose value is an expression in hasAttributes',
            url: 'https://github.com/meta/jscodeshift/pull/755',
          },
        ],
      },
      {
        fullName: 'meta/prophet',
        shortName: 'prophet',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 20547,
        description: 'Tool for producing high quality forecasts for time series data with multiple seasonality.',
        theme: 'Input sanitization — accepting partial and list-valued init dicts in sanitize_custom_inits.',
        samplePRs: [
          {
            n: 2762,
            title: 'fix: accept partial and list-valued init dicts in sanitize_custom_inits',
            url: 'https://github.com/meta/prophet/pull/2762',
          },
        ],
      },
    ],
  },
  // ---------------------------------------------------------------------------
  // 16 Radial Sculpted Organization Monuments (exact OPEN_SOURCE_ORG_STELES set)
  // ---------------------------------------------------------------------------
  {
    id: 'apple',
    title: 'Apple (`apple`)',
    owner: 'apple',
    badgeText: '9 Merged PRs · 2 Repos',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 9 Merged PRs',
    mergedPRs: 9,
    commits: 10,
    accent: '#e2e8f0',
    summary:
      'Correctness and boundary-safety pull requests in Apple open-source projects: swift-collections (7 merged across Deque, BitCollections, BasicContainers & CMake) and pkl (2 merged covering Duration/DataSize saturation & negative-zero hashCode consistency).',
    sculptureStyle: 'apple',
    lx: -23.0,
    lz: -19.5,
    pillarLx: -19.49,
    pillarLz: -16.53,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/apple',
    repos: [
      {
        fullName: 'apple/swift-collections',
        shortName: 'swift-collections',
        merged: 7,
        commits: 7,
        language: 'Swift',
        stars: 4569,
        description: 'Commonly used data structures for Swift.',
        theme:
          'Correctness fixes across Deque, BitCollections and BasicContainers — stale bits, non-terminating batch insertion, subrange/iterator bounds, plus doc-example and CMake list fixes.',
        samplePRs: [
          {
            n: 782,
            title: '[BasicContainers] Fix RigidSet/UniqueSet batch insertion never terminating without the preview trait',
            url: 'https://github.com/apple/swift-collections/pull/782',
          },
          {
            n: 798,
            title: '[BitCollections] Fix BitArray.resizingShiftRight leaving stale bits',
            url: 'https://github.com/apple/swift-collections/pull/798',
          },
          {
            n: 845,
            title: 'Fix ContainerIterator skip bounds',
            url: 'https://github.com/apple/swift-collections/pull/845',
          },
          {
            n: 781,
            title: '[BasicContainers] Fix returned range of replaceSubrange(_:addingCount:initializingWith:)',
            url: 'https://github.com/apple/swift-collections/pull/781',
          },
          {
            n: 797,
            title: '[ContainersPreview] Add missing RigidSet+Extras.swift to CMake source list',
            url: 'https://github.com/apple/swift-collections/pull/797',
          },
        ],
      },
      {
        fullName: 'apple/pkl',
        shortName: 'pkl',
        merged: 2,
        commits: 3,
        language: 'Java',
        stars: 11601,
        description: 'A configuration as code language with rich validation and tooling.',
        theme: 'Numeric edge cases — Duration/DataSize toString saturation and hashCode/equals consistency for negative zero.',
        samplePRs: [
          {
            n: 1935,
            title: 'Fix toString/.value saturation for Duration and DataSize values too large for a long',
            url: 'https://github.com/apple/pkl/pull/1935',
          },
          {
            n: 1932,
            title: 'Fix hashCode/equals inconsistency for negative zero in Duration and DataSize',
            url: 'https://github.com/apple/pkl/pull/1932',
          },
        ],
      },
    ],
  },
  {
    id: 'microsoft',
    title: 'Microsoft (`microsoft`)',
    owner: 'microsoft',
    badgeText: '9 Merged PRs · 5 Repos',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 9 Merged PRs',
    mergedPRs: 9,
    commits: 11,
    accent: '#22d3ee',
    summary:
      '9 merged pull requests across 5 Microsoft open-source curriculum & engineering repositories: generative-ai-for-beginners (3), ML-For-Beginners (2), ai-agents-for-beginners (2), AI-For-Beginners (1), and Web-Dev-For-Beginners (1).',
    sculptureStyle: 'microsoft',
    lx: 23.0,
    lz: -19.5,
    pillarLx: 19.49,
    pillarLz: -16.53,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/microsoft',
    repos: [
      {
        fullName: 'microsoft/generative-ai-for-beginners',
        shortName: 'generative-ai-for-beginners',
        merged: 3,
        commits: 4,
        language: 'Jupyter Notebook',
        stars: 125345,
        description: '21 Lessons, Get Started Building with Generative AI.',
        theme:
          'Shared-helper hardening — prompt sanitization preserving whitespace, URL validation with ports, retry-once request guarantees.',
        samplePRs: [
          {
            n: 1402,
            title: 'fix(shared): sanitize_prompt_input no longer flattens newlines/tabs',
            url: 'https://github.com/microsoft/generative-ai-for-beginners/pull/1402',
          },
          {
            n: 1403,
            title: 'fix(shared): validate_url accepts URLs with a port (local model servers)',
            url: 'https://github.com/microsoft/generative-ai-for-beginners/pull/1403',
          },
          {
            n: 1405,
            title: 'fix(shared): make_safe_request always attempts at least once',
            url: 'https://github.com/microsoft/generative-ai-for-beginners/pull/1405',
          },
        ],
      },
      {
        fullName: 'microsoft/ML-For-Beginners',
        shortName: 'ML-For-Beginners',
        merged: 2,
        commits: 2,
        language: 'Jupyter Notebook',
        stars: 92792,
        description: '12 weeks, 26 lessons, 52 quizzes, classic Machine Learning for all.',
        theme: 'Link maintenance — pointing retired/redirected lesson links at current pages.',
        samplePRs: [
          {
            n: 1047,
            title: 'Point the STAT 501 Polynomial Regression Examples link at the current page',
            url: 'https://github.com/microsoft/ML-For-Beginners/pull/1047',
          },
          {
            n: 1046,
            title: '[Fairness] Replace retired Microsoft Responsible AI link',
            url: 'https://github.com/microsoft/ML-For-Beginners/pull/1046',
          },
        ],
      },
      {
        fullName: 'microsoft/ai-agents-for-beginners',
        shortName: 'ai-agents-for-beginners',
        merged: 2,
        commits: 3,
        language: 'Jupyter Notebook',
        stars: 83098,
        description: '18 Lessons to Get Started Building AI Agents.',
        theme: 'MCP agent stream-resumption correctness — recording resumption tokens, resuming with no later events.',
        samplePRs: [
          {
            n: 786,
            title: 'fix(mcp-agents): keep recording resumption tokens while a request is resumed',
            url: 'https://github.com/microsoft/ai-agents-for-beginners/pull/786',
          },
          {
            n: 782,
            title: 'fix(mcp-agents): PersistentEventStore resumes stream when no later events exist',
            url: 'https://github.com/microsoft/ai-agents-for-beginners/pull/782',
          },
        ],
      },
      {
        fullName: 'microsoft/AI-For-Beginners',
        shortName: 'AI-For-Beginners',
        merged: 1,
        commits: 1,
        language: 'Jupyter Notebook',
        stars: 71806,
        description: '12 Weeks, 24 Lessons, AI for All!',
        theme: 'README link and core-contributor credit repair.',
        samplePRs: [
          {
            n: 758,
            title: 'fix: repair the AI Business School link and the core-contributor credit in README',
            url: 'https://github.com/microsoft/AI-For-Beginners/pull/758',
          },
        ],
      },
      {
        fullName: 'microsoft/Web-Dev-For-Beginners',
        shortName: 'Web-Dev-For-Beginners',
        merged: 1,
        commits: 1,
        language: 'JavaScript',
        stars: 97321,
        description: '24 Lessons, 12 Weeks, Get Started as a Web Developer.',
        theme: 'Docs — CodePen URL typo fix in the bank-project assignment.',
        samplePRs: [
          {
            n: 1931,
            title: 'docs: fix the CodePen URL typo (codepen.com -> codepen.io) in the bank-project assignment',
            url: 'https://github.com/microsoft/Web-Dev-For-Beginners/pull/1931',
          },
        ],
      },
    ],
  },
  {
    id: 'freecodecamp',
    title: 'freeCodeCamp (`freeCodeCamp`)',
    owner: 'freeCodeCamp',
    badgeText: '8 Merged PRs',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 8 Merged PRs',
    mergedPRs: 8,
    commits: 8,
    accent: '#38bdf8',
    summary:
      '8 merged pull requests aligning curriculum challenge hint prose with actual test assertions across Python and JavaScript learning blocks.',
    sculptureStyle: 'freecodecamp',
    lx: -23.0,
    lz: 19.5,
    pillarLx: -19.49,
    pillarLz: 16.53,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/freeCodeCamp',
    repos: [
      {
        fullName: 'freeCodeCamp/freeCodeCamp',
        shortName: 'freeCodeCamp',
        merged: 8,
        commits: 8,
        language: 'TypeScript',
        stars: 460221,
        description: "freeCodeCamp.org's open-source codebase and curriculum.",
        theme: 'Curriculum correctness — aligning challenge hint prose with what the tests actually assert across Python and JS blocks.',
        samplePRs: [
          {
            n: 70442,
            title: 'fix(curriculum): match hint prose to its assertion in Curling',
            url: 'https://github.com/freeCodeCamp/freeCodeCamp/pull/70442',
          },
          {
            n: 70444,
            title: 'fix(curriculum): align Reverse Sentence hint prose with its assertion',
            url: 'https://github.com/freeCodeCamp/freeCodeCamp/pull/70444',
          },
          {
            n: 70447,
            title: 'fix(curriculum): make Python Vowels and Consonants hints test their own cases',
            url: 'https://github.com/freeCodeCamp/freeCodeCamp/pull/70447',
          },
          {
            n: 70440,
            title: 'fix(curriculum): clarify medication tuple description',
            url: 'https://github.com/freeCodeCamp/freeCodeCamp/pull/70440',
          },
        ],
      },
    ],
  },
  {
    id: 'public-apis',
    title: 'public-apis (`public-apis`)',
    owner: 'public-apis',
    badgeText: '5 Merged PRs',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 5 Merged PRs',
    mergedPRs: 5,
    commits: 5,
    accent: '#f59e0b',
    summary:
      '5 merged pull requests maintaining the canonical collective index of free APIs: pruning dead links, fixing markdown table integrity, and normalizing Auth/HTTPS fields.',
    sculptureStyle: 'public-apis',
    lx: 23.0,
    lz: 19.5,
    pillarLx: 19.49,
    pillarLz: 16.53,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/public-apis',
    repos: [
      {
        fullName: 'public-apis/public-apis',
        shortName: 'public-apis',
        merged: 5,
        commits: 5,
        language: 'Python',
        stars: 504670,
        description: 'A collective list of free APIs.',
        theme: 'README hygiene — removing dead API links, fixing broken tables and normalizing Auth/HTTPS cell values.',
        samplePRs: [
          {
            n: 7551,
            title: 'docs(readme): remove dead API links (18F, UK FSA, Numbers)',
            url: 'https://github.com/public-apis/public-apis/pull/7551',
          },
          {
            n: 7552,
            title: 'fix(README): drop the trailing empty cell that breaks the Animals table',
            url: 'https://github.com/public-apis/public-apis/pull/7552',
          },
          {
            n: 7556,
            title: 'fix(README): normalize Auth/HTTPS cell values to the documented vocabulary',
            url: 'https://github.com/public-apis/public-apis/pull/7556',
          },
        ],
      },
    ],
  },
  {
    id: 'mdn',
    title: 'MDN Web Docs (`mdn`)',
    owner: 'mdn',
    badgeText: '4 Merged PRs · 2 Repos',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 4 Merged PRs',
    mergedPRs: 4,
    commits: 4,
    accent: '#a855f7',
    summary:
      '4 merged pull requests across MDN Web Docs: fixing HTML/CSS reference code typos in mdn/content (3) and updating Safari 27 sizes="auto" data in mdn/browser-compat-data (1).',
    sculptureStyle: 'mdn',
    lx: -46.75,
    lz: -19.5,
    pillarLx: -42.5,
    pillarLz: -17.73,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/mdn',
    repos: [
      {
        fullName: 'mdn/content',
        shortName: 'content',
        merged: 3,
        commits: 3,
        language: 'Markdown',
        stars: 11208,
        description: 'Official source for MDN Web Docs content.',
        theme: 'Documentation typo fixes in HTML and CSS reference examples.',
        samplePRs: [
          {
            n: 45816,
            title: 'Fix getElementByID typos in HTMLAreaElement/HTMLAnchorElement examples',
            url: 'https://github.com/mdn/content/pull/45816',
          },
          {
            n: 45786,
            title: 'Fix typos in CSS animation shorthand reference',
            url: 'https://github.com/mdn/content/pull/45786',
          },
          {
            n: 45778,
            title: 'Fix typo setAttributes() -> setAttribute()',
            url: 'https://github.com/mdn/content/pull/45778',
          },
        ],
      },
      {
        fullName: 'mdn/browser-compat-data',
        shortName: 'browser-compat-data',
        merged: 1,
        commits: 1,
        language: 'JSON',
        stars: 5799,
        description: 'Browser compatibility data for Web technologies as displayed on MDN.',
        theme: 'Browser-compat data — Safari 27 sizes="auto" support for <img>.',
        samplePRs: [
          {
            n: 30629,
            title: 'Safari 27 supports sizes="auto" for <img>',
            url: 'https://github.com/mdn/browser-compat-data/pull/30629',
          },
        ],
      },
    ],
  },
  {
    id: 'odysseus',
    title: 'Odysseus (`odysseus-dev`)',
    owner: 'odysseus-dev',
    badgeText: '3 Merged PRs',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 3 Merged PRs',
    mergedPRs: 3,
    commits: 3,
    accent: '#10b981',
    summary:
      '3 merged PRs in odysseus-dev/odysseus implementing fail-closed input validation on file-write & memory APIs plus cookbook exception handler fixes.',
    sculptureStyle: 'odysseus',
    lx: 46.75,
    lz: -19.5,
    pillarLx: 42.5,
    pillarLz: -17.73,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/odysseus-dev',
    repos: [
      {
        fullName: 'odysseus-dev/odysseus',
        shortName: 'odysseus',
        merged: 3,
        commits: 3,
        language: 'Python',
        stars: 96411,
        description: 'Self-hosted AI workspace.',
        theme: 'Fail-closed input validation — refusing empty write_file bodies and blank memory ids; cookbook NameError fix.',
        samplePRs: [
          {
            n: 6369,
            title: 'fix(cookbook): resolve NameError in hf-gguf-files exception handler',
            url: 'https://github.com/odysseus-dev/odysseus/pull/6369',
          },
          {
            n: 6415,
            title: 'fix(tools): refuse an empty write_file body that would truncate a file',
            url: 'https://github.com/odysseus-dev/odysseus/pull/6415',
          },
          {
            n: 6370,
            title: 'fix(memory): reject blank memory_id on edit and delete',
            url: 'https://github.com/odysseus-dev/odysseus/pull/6370',
          },
        ],
      },
    ],
  },
  {
    id: 'stablyai',
    title: 'StablyAI (`stablyai/orca`)',
    owner: 'stablyai',
    badgeText: '3 Merged PRs',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 3 Merged PRs',
    mergedPRs: 3,
    commits: 3,
    accent: '#f43f5e',
    summary:
      '3 merged PRs in stablyai/orca improving packaged-launch env seeding, macOS tty handling, and PATH-shadowed forge CLI recovery.',
    sculptureStyle: 'stablyai',
    lx: -46.75,
    lz: 19.5,
    pillarLx: -42.5,
    pillarLz: 17.73,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/stablyai',
    repos: [
      {
        fullName: 'stablyai/orca',
        shortName: 'orca',
        merged: 3,
        commits: 3,
        language: 'TypeScript',
        stars: 179619,
        description: 'Run a fleet of coding bots across desktop, mobile and remote runtimes.',
        theme: "Terminal/launch robustness — packaged-launch env seeding, macOS '??' tty handling, recovering PATH-shadowed forge CLIs.",
        samplePRs: [
          {
            n: 23285,
            title: "fix(preflight): seed HOME and the distro bins into a packaged launch's env",
            url: 'https://github.com/stablyai/orca/pull/23285',
          },
          {
            n: 23251,
            title: "fix(terminal): treat macOS '??' tty as no terminal in spawn-file and tmux readers",
            url: 'https://github.com/stablyai/orca/pull/23251',
          },
          {
            n: 23275,
            title: 'fix: recover local forge CLIs shadowed by broken PATH shims',
            url: 'https://github.com/stablyai/orca/pull/23275',
          },
        ],
      },
    ],
  },
  {
    id: 'openclaw',
    title: 'OpenClaw (`openclaw`)',
    owner: 'openclaw',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#fb923c',
    summary:
      'Renderer correctness fix in openclaw/openclaw ensuring tool text rendered as inline code preserves meaningful edge whitespace.',
    sculptureStyle: 'openclaw',
    lx: 46.75,
    lz: 19.5,
    pillarLx: 42.5,
    pillarLz: 17.73,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/openclaw',
    repos: [
      {
        fullName: 'openclaw/openclaw',
        shortName: 'openclaw',
        merged: 1,
        commits: 1,
        language: 'TypeScript',
        stars: 396121,
        description: 'The AI that really does things. Any OS. Any Platform.',
        theme: 'Renderer correctness — tool text as inline code keeping meaningful edge spaces.',
        samplePRs: [
          {
            n: 158523,
            title: 'fix: tool text rendered as inline code loses meaningful edge spaces',
            url: 'https://github.com/openclaw/openclaw/pull/158523',
          },
        ],
      },
    ],
  },
  {
    id: 'openworker',
    title: 'Andrew Ng (`andrewyng/openworker`)',
    owner: 'andrewyng',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Individual · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#14b8a6',
    summary:
      "Crash fix in andrewyng/openworker handling unlisted model IDs safely in effort mapping.",
    sculptureStyle: 'openworker',
    lx: -23.0,
    lz: -41.0,
    pillarLx: -20.75,
    pillarLz: -36.99,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/andrewyng/openworker',
    repos: [
      {
        fullName: 'andrewyng/openworker',
        shortName: 'openworker',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 23466,
        description: 'OpenWorker AI agent execution tooling.',
        theme: 'Crash fix — KeyError on unlisted model ids in effort mapping.',
        samplePRs: [
          {
            n: 677,
            title: "Fix KeyError 'none' crash in openai_compat_effort for unlisted model ids",
            url: 'https://github.com/andrewyng/openworker/pull/677',
          },
        ],
      },
    ],
  },
  {
    id: 'mempalace',
    title: 'MemPalace (`MemPalace`)',
    owner: 'MemPalace',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#818cf8',
    summary:
      'Knowledge-graph idempotency fix in MemPalace/mempalace deduplicating identical closed-interval add_triple replays.',
    sculptureStyle: 'mempalace',
    lx: 23.0,
    lz: -41.0,
    pillarLx: 20.75,
    pillarLz: -36.99,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/MemPalace',
    repos: [
      {
        fullName: 'MemPalace/mempalace',
        shortName: 'mempalace',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 60931,
        description: 'Open-source AI memory system.',
        theme: 'Knowledge-graph idempotency — dedupe identical closed-interval add_triple replays.',
        samplePRs: [
          {
            n: 2605,
            title: 'fix(kg): dedupe identical closed-interval add_triple replays (#2598)',
            url: 'https://github.com/MemPalace/mempalace/pull/2605',
          },
        ],
      },
    ],
  },
  {
    id: 'headroom',
    title: 'Headroom (`headroomlabs-ai`)',
    owner: 'headroomlabs-ai',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#ec4899',
    summary:
      'Reporting honesty fix in headroomlabs-ai/headroom ensuring savings tiles price actual savings rather than fabricating $0.00.',
    sculptureStyle: 'headroom',
    lx: -23.0,
    lz: 41.0,
    pillarLx: -20.75,
    pillarLz: 36.99,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/headroomlabs-ai',
    repos: [
      {
        fullName: 'headroomlabs-ai/headroom',
        shortName: 'headroom',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 82033,
        description: 'Compress tool outputs, logs, files, and RAG chunks before they reach the LLM.',
        theme: 'Reporting honesty — price the savings tile instead of fabricating $0.00.',
        samplePRs: [
          {
            n: 3821,
            title: 'fix(reporting): price the savings tile instead of fabricating $0.00',
            url: 'https://github.com/headroomlabs-ai/headroom/pull/3821',
          },
        ],
      },
    ],
  },
  {
    id: 'paperclipai',
    title: 'PaperclipAI (`paperclipai`)',
    owner: 'paperclipai',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#eab308',
    summary:
      'Diagnostics fix in paperclipai/paperclip naming the true cause when a connection request expires upon reassignment.',
    sculptureStyle: 'paperclipai',
    lx: 23.0,
    lz: 41.0,
    pillarLx: 20.75,
    pillarLz: 36.99,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/paperclipai',
    repos: [
      {
        fullName: 'paperclipai/paperclip',
        shortName: 'paperclip',
        merged: 1,
        commits: 1,
        language: 'TypeScript',
        stars: 121597,
        description: 'The open-source app everyone uses to manage agents at work.',
        theme: 'Correct error messaging for connection-request expiry on reassignment.',
        samplePRs: [
          {
            n: 14067,
            title: 'fix: name the real reason a connection request expires on reassignment',
            url: 'https://github.com/paperclipai/paperclip/pull/14067',
          },
        ],
      },
    ],
  },
  {
    id: 'pycqa',
    title: 'PyCQA (`PyCQA/flake8-bugbear`)',
    owner: 'PyCQA',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#4ade80',
    summary:
      'Lint false-positive fix in PyCQA/flake8-bugbear preventing B020 from flagging names bound inside nested destructuring patterns.',
    sculptureStyle: 'pycqa',
    lx: -46.75,
    lz: -41.0,
    pillarLx: -43.29,
    pillarLz: -37.97,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/PyCQA',
    repos: [
      {
        fullName: 'PyCQA/flake8-bugbear',
        shortName: 'flake8-bugbear',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 1127,
        description: 'A plugin for Flake8 finding likely bugs and design problems in Python programs.',
        theme: "Lint false positive — B020 no longer flags names bound in nested destructuring patterns.",
        samplePRs: [
          {
            n: 581,
            title: "B020: don't flag names bound in nested destructuring patterns (#521)",
            url: 'https://github.com/PyCQA/flake8-bugbear/pull/581',
          },
        ],
      },
    ],
  },
  {
    id: 'stellarcanary',
    title: 'StellarCanary (`StellarCanary`)',
    owner: 'StellarCanary',
    badgeText: '1 Merged PR',
    kind: 'org-stele',
    roleLabel: 'Upstream Organization · 1 Merged PR',
    mergedPRs: 1,
    commits: 1,
    accent: '#c084fc',
    summary:
      'Test coverage contribution in StellarCanary/ProtocolCanary-Fixtures verifying recursive fixture discovery across nested directories.',
    sculptureStyle: 'stellarcanary',
    lx: 46.75,
    lz: -41.0,
    pillarLx: 43.29,
    pillarLz: -37.97,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/StellarCanary',
    repos: [
      {
        fullName: 'StellarCanary/ProtocolCanary-Fixtures',
        shortName: 'ProtocolCanary-Fixtures',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 7,
        description: 'Versioned protocol compatibility fixtures for Protocol-Canary.',
        theme: 'Test coverage — recursive fixture discovery in nested directories.',
        samplePRs: [
          {
            n: 90,
            title: 'test(validate): cover recursive fixture discovery in nested directories',
            url: 'https://github.com/StellarCanary/ProtocolCanary-Fixtures/pull/90',
          },
        ],
      },
    ],
  },
  {
    id: 'tt-a1i',
    title: 'Archify (`tt-a1i/archify`)',
    owner: 'tt-a1i',
    badgeText: '1 Merged PR · 2 Commits',
    kind: 'org-stele',
    roleLabel: 'Upstream Individual · 1 Merged PR',
    mergedPRs: 1,
    commits: 2,
    accent: '#38bdf8',
    summary:
      'Geometry precision fix in tt-a1i/archify clearing floating-point rounding drift at the layout solver’s exact node minimum.',
    sculptureStyle: 'tt-a1i',
    lx: -46.75,
    lz: 41.0,
    pillarLx: -43.29,
    pillarLz: 37.97,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/tt-a1i/archify',
    repos: [
      {
        fullName: 'tt-a1i/archify',
        shortName: 'archify',
        merged: 1,
        commits: 2,
        language: 'JavaScript',
        stars: 109639,
        description: 'Turn any idea, plan, or codebase into interactive architecture diagrams.',
        theme: "Geometry — clearing float rounding at the solver's exact node minimum.",
        samplePRs: [
          {
            n: 591,
            title: "fix(geometry): clear float rounding at the solver's exact node minimum",
            url: 'https://github.com/tt-a1i/archify/pull/591',
          },
        ],
      },
    ],
  },
  {
    id: 'bureado-chuckwondo',
    title: 'bureado & chuckwondo',
    owner: 'bureado · chuckwondo',
    badgeText: '2 Merged PRs · 2 Owners',
    kind: 'org-stele',
    roleLabel: 'Upstream Individuals · 2 Merged PRs',
    mergedPRs: 2,
    commits: 2,
    accent: '#60a5fa',
    summary:
      'Ecosystem and test-refactor pull requests across bureado/awesome-agent-runtime-security (AgentVault listing) and chuckwondo/covjson-msgspec (self-documenting test assertions).',
    sculptureStyle: 'bureado-chuckwondo',
    lx: 46.75,
    lz: 41.0,
    pillarLx: 43.29,
    pillarLz: 37.97,
    courtHalfX: 8.5,
    courtHalfZ: 7.5,
    orgUrl: 'https://github.com/bureado/awesome-agent-runtime-security',
    repos: [
      {
        fullName: 'bureado/awesome-agent-runtime-security',
        shortName: 'awesome-agent-runtime-security',
        merged: 1,
        commits: 1,
        language: 'Security Catalogue',
        stars: 136,
        description: 'Collection of solutions, tools, protocols and techniques for agent runtime security.',
        theme: 'Ecosystem listing — added AgentVault (sandboxing & isolation).',
        samplePRs: [
          {
            n: 44,
            title: 'Add AgentVault (Sandboxing & Isolation)',
            url: 'https://github.com/bureado/awesome-agent-runtime-security/pull/44',
          },
        ],
      },
      {
        fullName: 'chuckwondo/covjson-msgspec',
        shortName: 'covjson-msgspec',
        merged: 1,
        commits: 1,
        language: 'Python',
        stars: 1,
        description: 'Fast, full-spec msgspec-based CoverageJSON library with xarray / pandas bridges.',
        theme: 'Test refactor — self-documenting assertions replacing assert all()/any().',
        samplePRs: [
          {
            n: 248,
            title: 'refactor(tests): replace assert all()/any() with self-documenting assertions',
            url: 'https://github.com/chuckwondo/covjson-msgspec/pull/248',
          },
        ],
      },
    ],
  },
];

export const OPEN_SOURCE_MONUMENTS_BY_ID: Record<string, OpenSourceMonumentEntry> =
  Object.fromEntries(OPEN_SOURCE_MONUMENTS.map((m) => [m.id, m]));

export interface OpenSourceInspectSpot {
  id: string;
  label: string;
  worldX: number;
  worldZ: number;
  maxDist: number;
}

export const OPEN_SOURCE_INSPECT_SPOTS: ReadonlyArray<OpenSourceInspectSpot> =
  OPEN_SOURCE_MONUMENTS.map((m) => ({
    id: m.id,
    label:
      m.id === 'github-hub'
        ? 'Inspect GitHub Sovereign Ledger (434 Merged PRs)'
        : m.kind === 'joined-org'
          ? `Inspect ${m.owner} Org (${m.roleLabel.split(' ')[0]} · ${m.mergedPRs} PR${m.mergedPRs === 1 ? '' : 's'})`
          : `Inspect ${m.owner} Merged PRs (${m.mergedPRs} PR${m.mergedPRs === 1 ? '' : 's'})`,
    worldX: OPEN_SOURCE_PRECINCT_CENTER.x + m.pillarLx,
    worldZ: OPEN_SOURCE_PRECINCT_CENTER.z + m.pillarLz,
    maxDist: m.id === 'github-hub' ? 4.4 : 3.6,
  }));
