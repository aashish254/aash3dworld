export type LandmarkCategory =
  | 'heritage'
  | 'education'
  | 'project'
  | 'research'
  | 'opensource'
  | 'experience'
  | 'contact';

export interface LandmarkLink {
  label: string;
  url: string;
}

export interface LandmarkData {
  id: string;
  title: string;
  subtitle: string;
  era: string;
  category: LandmarkCategory;
  zoneName: string;
  position: { x: number; z: number };
  approachOffset?: { x: number; z: number };
  interactRadius: number;
  accentColor: string;
  summary: string;
  highlights: string[];
  stack: string[];
  links: LandmarkLink[];
}

export const PORTFOLIO_OWNER = {
  name: 'Aashish Kumar Mahato',
  role: 'Systems Architect · AI Integration Engineer',
  location: 'Gaighat & Kathmandu, Nepal',
  timezone: 'UTC+05:45 (Asia/Kathmandu)',
  education: 'B.Tech CSE · VIT Vellore, India',
  email: 'aashishmahato254@gmail.com',
  website: 'https://www.aashishkumarmahato.com.np/',
  github: 'https://github.com/aashish254',
  linkedin: 'https://www.linkedin.com/in/aashish-mahato-572611257/',
  leetcode: 'https://leetcode.com/u/aashish124/',
  youtube: 'https://www.youtube.com/@Altosity',
};

export const LANDMARKS: LandmarkData[] = [
  {
    id: 'kathmandu-stupa',
    title: 'Pashupatinath Temple · Sacred Bagmati Complex',
    subtitle: 'UNESCO World Heritage · Kathmandu, Nepal',
    era: 'Kathmandu, Nepal · 5th Century CE',
    category: 'heritage',
    zoneName: 'Pashupatinath Sacred Precinct',
    position: { x: -28, z: 300 },
    approachOffset: { x: -64, z: 0 },
    interactRadius: 68,
    accentColor: '#d97706',
    summary:
      'Authentic 108m × 124m UNESCO World Heritage recreation of Kathmandu’s sacred Pashupatinath complex set along the flowing Bagmati River: enter via the three-bay Paschim Dwar flanked by Guardian Simha Lions and twin Deepstambhas, pause before the monumental Gilded Nandi Bull, ascend the three-tier granite Peti to walk the carved Sal-wood Pradakshina gallery around the four-faced Chaturmukha Shiva Lingam inside its four silver doorways, and cross the stepped Aryaghat and Bagmati Sandhya Aarati terrace over the arched bridge to the fifteen white domes of Pandra Shivalaya and Sleshmantak Forest.',
    highlights: [
      'Monumental 24m × 24m × 26m two-tier gilded copper Pagoda with 88 bronze Kinkini bells & walkable Garbhagriha sanctum',
      'Western Paschim Dwar Torana gate, Golden Nandi Bull, 7.5m Golden Trishul, Vasuki Nath shrine, 8 Shikhara shrines & Ghanta Pavilion',
      'Flowing Bagmati River ghats, interactive Sandhya Aarati terrace, arched Newari bridge & 15 Pandra Shivalaya stone domes',
    ],
    stack: ['Newari Pagoda', 'Chaturmukha Lingam', 'Bagmati Ghats', 'UNESCO Kathmandu'],
    links: [
      { label: 'Portfolio Home', url: 'https://www.aashishkumarmahato.com.np/' },
      { label: 'GitHub Profile', url: 'https://github.com/aashish254' },
    ],
  },
  {
    id: 'boudhanath-stupa',
    title: 'Boudhanath Stupa & Kora Plaza',
    subtitle: 'Three-Tier Mandala Plinth, 108 Prayer Wheels & Tibetan Gompa',
    era: 'Kathmandu, Nepal · UNESCO World Heritage',
    category: 'heritage',
    zoneName: 'Boudha Kora Plaza',
    position: { x: -308, z: 302 },
    approachOffset: { x: 0, z: 72 },
    interactRadius: 76,
    accentColor: '#eab308',
    summary:
      'Monumental 116m × 116m UNESCO World Heritage Mandala plaza of Kathmandu’s Great Stupa: enter beneath the Tibetan-Newari Kora Dwar guarded by Snow Lions, spin the 108 brass Mani prayer wheels lining the Kora circumference, climb the four cardinal stairways across the three-tier indented Medhi plinth with 108 niche Dhyani Buddhas up to the Chhyon saffron-washed dome and Wisdom Eyes Harmika beneath 64 sweeping Lungta cables, and step inside the Northern Tibetan Gompa altar illuminated by 108 butter lamps and a ceremonial bronze singing bowl.',
    highlights: [
      'Monumental 44m climbable three-tier Mandala plinth with 108 carved Dhyani Buddha niches & 4 cardinal stairways',
      '108 cascading-wave brass Kora prayer wheels, Wisdom Eyes Harmika with Nepali "१", 13-step golden spire & 64 radial Lungta flags',
      'Walkable Northern Tibetan Gompa with Shakyamuni & Guru Rinpoche altar, 108 flickering butter lamps, giant wheel & Ajima Pagoda',
    ],
    stack: ['Boudhanath Kora', '108 Prayer Wheels', 'Mandala Plinth', 'UNESCO Kathmandu'],
    links: [{ label: 'Portfolio Home', url: 'https://www.aashishkumarmahato.com.np/' }],
  },
  {
    id: 'pumdikot-shiva',
    title: 'Pumdikot Mahadev Temple · Pokhara',
    subtitle: '108-ft Colossal Lord Shiva, Two-Tier Rotunda & 108 Lingams',
    era: 'Pokhara, Nepal · Himalayan Ridge',
    category: 'heritage',
    zoneName: 'Pumdikot Sacred Sanctuary',
    position: { x: -50, z: -88 },
    approachOffset: { x: 0, z: 66 },
    interactRadius: 68,
    accentColor: '#38bdf8',
    summary:
      'Monumental 96m × 120m recreation of Pokhara’s iconic Pumdikot Mahadev hilltop sanctuary anchored west of the river: enter beneath the crimson wrought-iron gate and heritage signboard onto the diagonal diamond-patterned granite plaza, sprinkle sacred water at the turquoise-tiled Shivakunda pond, ring the bronze temple bell beside the polished brass Nandi Bull and stone Ganesh pagoda, step beneath the emerald Om portico into the walkable blush-pink Garbhagriha housing the glowing Sphatik crystal Shiva Lingam and Kailash murals, and ascend the twin curved staircases to circumambulate 108 miniature Shiva Lingams around the white ribbed dome crowned by the colossal sky-blue Lord Shiva with golden Trishul and Damaru.',
    highlights: [
      'Monumental 96m × 120m diamond-tiled plaza with crimson gate, turquoise Shivakunda pond, brass Nandi & stone Ganesh pagoda',
      'Walkable two-tier blush-pink rotunda & emerald Om portico housing a glowing Sphatik crystal Lingam and Kailash gallery',
      'Twin curved staircases rising to 108 Pradakshina Shiva Lingams, white ribbed skylight dome & 108-ft seated Lord Shiva',
    ],
    stack: ['Pokhara', '108-ft Shiva', '108 Lingams', 'Nepal Heritage'],
    links: [{ label: 'Portfolio Home', url: 'https://www.aashishkumarmahato.com.np/' }],
  },
  {
    id: 'janaki-mandir',
    title: 'Janaki Mandir · Janakpur Palace',
    subtitle: 'Mithila Heritage & Terai Homeland Architecture',
    era: 'Janakpurdham, Nepal · Mithila',
    category: 'heritage',
    zoneName: 'Mithila Courtyard',
    position: { x: -92, z: 92 },
    approachOffset: { x: 0, z: 34 },
    interactRadius: 42,
    accentColor: '#f59e0b',
    summary:
      'The marble-white Nau Lakha palace of Janakpur in Nepal’s Terai plains—built at monumental scale with three-story Mughal-Rajput colonnades, scalloped cusped arches, cantilevered terracotta Jharokha balconies, saffron lattice jali screens, and octagonal onion-domed pavilion towers surrounding a walkable inner sanctuary courtyard.',
    highlights: [
      'Honors Nepal’s Madhesh & Mithila cultural heartland alongside the Himalayas',
      'Symmetrical 3-story palace wings enclosing a walkable marble Prangan courtyard',
      'Connects southern Nepal’s warmth and heritage directly into this open world',
    ],
    stack: ['Janakpur', 'Mithila Culture', 'Architecture', 'Madhesh Nepal'],
    links: [{ label: 'Portfolio Home', url: 'https://www.aashishkumarmahato.com.np/' }],
  },
  {
    id: 'lumbini-buddha',
    title: 'Lumbini · Maya Devi Temple & Sanctuary',
    subtitle: 'Birthplace of Gautama Buddha · Sacred Peace Garden',
    era: 'Lumbini, Nepal · UNESCO World Heritage',
    category: 'heritage',
    zoneName: 'Lumbini Sacred Garden',
    position: { x: -280, z: 96 },
    approachOffset: { x: 0, z: 76.5 },
    interactRadius: 88,
    accentColor: '#10b981',
    summary:
      'True-to-life 88m × 96m recreation of UNESCO Lumbini’s Sacred Garden across a generous green parkland west of Janaki Mandir: the monumental 36m × 24m white-painted brick Maya Devi Temple with 12×8 multi-pane clerestory windows, terracotta-capped parapet piers, central skylight dome and golden Chaitya spire, sloped Dharmachakra ramp, and walkable interior boardwalk overlooking the 21-chamber Mauryan ruins and Marker Stone, fronted by the 26m Pushkarini Sacred Pond, Ashoka Pillar, Baby Buddha monument, Myanmar Golden Pagoda, Royal Thai Marble Pavilion, Bodhi Tree, Eternal Peace Flame, and enclosed Central Reflection Peace Canal.',
    highlights: [
      'Monumental 36m × 24m Maya Devi Temple with walkable interior boardwalk over 21-chamber Mauryan ruins & Marker Stone',
      'Authentic 26m stepped Pushkarini Sacred Pond, 249 BCE Ashoka Pillar & skyward-pointing Golden Baby Buddha',
      'Myanmar Golden Pagoda, Royal Thai Marble Pavilion, Sacred Bodhi Chautara & Eternal Peace Flame',
    ],
    stack: ['Lumbini', 'Maya Devi Temple', 'Peace Sanctuary', 'UNESCO Nepal'],
    links: [{ label: 'Portfolio Home', url: 'https://www.aashishkumarmahato.com.np/' }],
  },
  {
    id: 'vit-vellore-tower',
    title: 'Education Precinct · VIT Vellore & KMSS',
    subtitle: 'B.Tech CSE (VIT, 2022–2026) & +2 Science (KMSS Kathmandu, 2020–2022)',
    era: 'Vellore & Kathmandu · Academic Campus',
    category: 'education',
    zoneName: 'Education Academic Campus',
    position: { x: 108, z: -28 },
    approachOffset: { x: -32, z: 0 },
    interactRadius: 42,
    accentColor: '#e05d44',
    summary:
      'Open-air 56m × 56m landscaped Academic & Research Heritage Quad east of Jhulunge Pul Suspension Bridge showcasing Aashish’s formal education, VIT-filed patents, and unpublished works in progress: the towering silver-limestone & claret-brick VIT Research Clock Tower crowned with a hovering open book, its interactive Carved Hand-Sign Hologram Stone displaying in-review manuscripts (Zenodo #24552593), the stepped granite VIT University Main Gate Monolith, KMC Bagbazar Stone Statue, and dedicated B-SAFE.AI (202641010439) & OriginLayer (202641117426) stone monuments.',
    highlights: [
      'VIT Research & Clock Tower: Hovering Open Book + Interactive Hand-Sign Hologram Stone for in-review preprints',
      'Vellore Institute of Technology (VIT): B.Tech CSE (2022–2026) & KMSS Bagbazar +2 Science (2020–2022)',
      'Sculpted Granite Patent Statues: B-SAFE.AI Breath Sensor Array (202641010439) & OriginLayer Forensics (202641117426)',
    ],
    stack: ['Research Tower', 'In-Review WIP', 'B.Tech CSE · VIT', 'Applied ML'],
    links: [
      { label: 'WIP Zenodo Preprint', url: 'https://zenodo.org/records/24552593' },
      { label: 'VIT Vellore', url: 'https://vit.ac.in/' },
      { label: 'Portfolio Education', url: 'https://www.aashishkumarmahato.com.np/about' },
    ],
  },
  {
    id: 'aniflow-studio',
    title: 'Systems & Projects Foundry · 8 Builds',
    subtitle: 'AniFlow, AgentVault, Limen, burn, OriginLayer, Myna, Spillover & StratMate',
    era: 'Local-First Infrastructure · 8 Flagship Systems',
    category: 'project',
    zoneName: 'Projects Innovation Campus',
    position: { x: 268, z: -72 },
    approachOffset: { x: -38, z: 0 },
    interactRadius: 52,
    accentColor: '#38bdf8',
    summary:
      'Open-air 68m × 64m Kinetic Systems Arboretum connected by brass-inlaid optical data conduits and 4 glass cryo-telemetry spires: anchored by the parabolic-ribbed Sovereign Foundry Astrolabe Rotunda and 8 bespoke kinetic sculptures with angled spec consoles for AniFlow (spinning manga zoetrope & twin-reel projector), AgentVault (6-blade Ed25519 iris vault ring), Limen (threshold gate & signal pendulum), burn (ULP 1.0 chronometer ledger orrery & token abacus), OriginLayer (7-signal spectral interferometer & 3D DCT wave matrix), Myna (kinetic avian wing-arch & ONNX pointer-probe), Spillover (dual-vault hydro-siphon shard cascade), and StratMate (hex-grid tactical table & trajectory relay).',
    highlights: [
      'AniFlow (kinetic storyboard zoetrope), AgentVault (6-blade iris containment ring), Limen (threshold prism gate) & burn (chronometer token abacus)',
      'OriginLayer (7-signal DCT wave interferometer), Myna (avian wing-arch ONNX probe), Spillover (hydro-siphon shard cascade) & StratMate (hex war-table)',
      'Parabolic-ribbed Sovereign Foundry Astrolabe Rotunda & 4 liquid-cooled copper/glass Cryo-Telemetry Spires wired across the plaza',
    ],
    stack: ['Python', 'Go', 'TypeScript', 'PyTorch', 'YOLOv8', 'ONNX', 'Ollama', 'FastAPI'],
    links: [
      { label: 'AniFlow Repo', url: 'https://github.com/aashish254/Aniflow' },
      { label: 'All Projects', url: 'https://www.aashishkumarmahato.com.np/projects' },
    ],
  },
  {
    id: 'agent-infra-monolith',
    title: 'Open Source Commons · 434 Merged PRs',
    subtitle: '21 Dedicated Sections · 400 External PRs · 32 Repos · code-charity & locvel',
    era: 'GitHub REST API · 13 Dec 2026',
    category: 'opensource',
    zoneName: 'Open Source Sanctuary Park',
    position: { x: 488, z: 96 },
    approachOffset: { x: -87, z: 0 },
    interactRadius: 96,
    accentColor: '#10b981',
    summary:
      'Compact 155m × 99m far-east Open Source Sculpture Sanctuary featuring 21 individually bordered courts commemorating 434 merged pull requests (400 external merges across 32 repositories & 21 owners plus 34 across 13 own repos; +57,873/−4,536 lines across 1,321 files, Sep–Dec 2026): anchored by the central GitHub Sovereign Rotunda, two joined-org corner sanctuary wings for code-charity (Member) and locvel (Admin · 7 PRs), and 18 uniform upstream organization PR courts—including NandhaKishorM/laya (323 PRs · 533 commits) and Meta (18 PRs)—each with bespoke sculpted emblems and interactive Fingerprint Verification Stone Pillars.',
    highlights: [
      'NandhaKishorM/laya (322 PRs · 532 commits): Lead outside contributor — fail-closed abstention, evals, TypeScript batch parity & MCP',
      'Joined Orgs: Admin of locvel (7 PRs in voite & .github) and Member of code-charity (code-charity/youtube #4364)',
      'Individual dedicated courts across Meta (18), Apple (9), Microsoft (9), freeCodeCamp (8), public-apis (5), MDN (4), odysseus-dev (3) & stablyai (3)',
    ],
    stack: ['434 Merged PRs', '21 Sections', '32 Ext Repos', 'locvel Admin', 'code-charity Member'],
    links: [
      { label: 'Open Source Ledger', url: 'https://www.aashishkumarmahato.com.np/open-source' },
      { label: 'GitHub @aashish254', url: 'https://github.com/aashish254' },
    ],
  },
  {
    id: 'nova-experience-campus',
    title: 'Experience & Credentials Hall · Nova & Telecom',
    subtitle: 'Nova Software Company · Nepal Telecom FTTH/ODN · 6 Certifications',
    era: 'Career & Certifications · 2024 – Present',
    category: 'experience',
    zoneName: 'Career & Credentials Precinct',
    position: { x: 132, z: 146 },
    approachOffset: { x: -31, z: 0 },
    interactRadius: 42,
    accentColor: '#06b6d4',
    summary:
      'Dedicated 54m × 52m engineering & credentials compound linked directly to the Mid-Valley river footbridge: features the Nova Software Company Pvt. Ltd. brick-and-glass studio (Full-Time Software Developer, joined 17 July 2026), the Nepal Telecom Wire Line Directorate FTTH/ODN fiber splice yard & microwave relay tower (Chhauni Intern, May–June 2025, Ref No. 203), and twin Credentials Colonnades displaying 6 verified certifications from IBM Watsonx, Microsoft, Tata & Deloitte Forage.',
    highlights: [
      'Nova Software Company Pvt. Ltd.: Software Developer (Full-Time, July 2026 – Present) — shipping core features, reviews & security',
      'Nepal Telecom (Chhauni, Kathmandu): Wire Line & Customer Service Intern — FTTH/ODN splicing, mux routing & DC power ops',
      'Certifications: GEN AI Using IBM Watsonx, Microsoft System Admin, Tata GenAI Analytics & Deloitte Data/Tech/Cyber',
    ],
    stack: ['Software Dev · Nova', 'FTTH / ODN · Telecom', 'IBM Watsonx', 'Microsoft', 'Deloitte · Tata'],
    links: [
      { label: 'Experience Record', url: 'https://www.aashishkumarmahato.com.np/experience' },
      { label: 'Certifications', url: 'https://www.aashishkumarmahato.com.np/certifications' },
    ],
  },
  {
    id: 'recruiter-beacon',
    title: 'Kathmandu Signal Hub · Contact & Channels',
    subtitle: 'UTC+05:45 Diplomatic Postbox, Parabolic Uplink & Social Pylons',
    era: 'Gaighat & Kathmandu · Open for Roles',
    category: 'contact',
    zoneName: 'Signal Hub & Contact Plaza',
    position: { x: 142, z: 296 },
    approachOffset: { x: -29, z: 0 },
    interactRadius: 40,
    accentColor: '#f59e0b',
    summary:
      'Monumental 50m × 50m communication plaza on the southern East Bank across from Sleshmantak: anchored by the Kathmandu UTC+05:45 Meridian Sundial Court, parabolic signal observatory tower, crimson-and-brass Diplomatic Postbox dispatching directly to aashishmahato254@gmail.com, and six channel pylons connecting GitHub, LinkedIn, LeetCode (@aashish124), YouTube (@Altosity), and aashishkumarmahato.com.np.',
    highlights: [
      'Direct message dispatch & recruiter notification form connected straight to aashishmahato254@gmail.com',
      'Interactive channel monoliths: GitHub (aashish254), LinkedIn, LeetCode (aashish124), YouTube (@Altosity) & Web',
      'Located East of the river with every portfolio precinct — leaving all West-bank ground pure Nepal heritage',
    ],
    stack: ['aashishmahato254@gmail.com', 'UTC+05:45', 'Systems & AI', 'Open to Impactful Roles'],
    links: [{ label: 'Open Contact Form', url: '#contact' }],
  },
];

