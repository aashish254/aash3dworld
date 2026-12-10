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
      'Open-air 56m × 56m landscaped Academic Heritage Quad east of Jhulunge Pul Suspension Bridge showcasing Aashish’s formal education without boxed walls: the towering central Indo-Saracenic VIT Vellore Clock Tower rising above manicured lawn parterres, a walk-through sandstone Convocation Arch and bronze B.Tech CSE lectern (Sep 2022 – May 2026), an open-sided Newari wooden Falcha shelter for KMSS Bagbazar (+2 Science, 2020–2022), a rotating Armillary Astronomical Garden, and a serene Lotus & Graduation Scroll reflecting pool.',
    highlights: [
      'Vellore Institute of Technology (VIT): B.Tech Computer Science & Engineering (Sept 2022 – May 2026)',
      'Kathmandu Model Secondary School (KMSS): Higher Secondary +2 Science, Bagbazar, Kathmandu (2020 – 2022)',
      'Open Indo-Saracenic Clock Tower, walk-through Convocation Arch, Newari Falcha pavilion & Lotus reflecting pool',
    ],
    stack: ['B.Tech CSE · VIT', '+2 Science · KMSS', 'OS & Compilers', 'Applied ML'],
    links: [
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
      'Expansive 68m × 64m architectural technology campus housing dedicated walk-up pavilions for all eight real-world systems built by Aashish: AniFlow (YOLOv8 + Ollama + FFmpeg webtoon-to-video pipeline), AgentVault (Go + Seatbelt + Ed25519 runtime permission firewall), Limen (zero-dep System-One proxy before spend), burn (local-first ULP 1.0 token budget ledger), OriginLayer (Next.js + FastAPI + DCT forensic image detector), Myna (ONNX pointer-probe zero-re-read decision engine), Spillover (hash-verified Google Drive storage rebalancer), and StratMate (Expo alliance strategy scheduler).',
    highlights: [
      'AniFlow (v0.1.0), Spillover (v0.1.0), Limen (v0.1.1 PyPI) & burn (v1.0.0) in full-scale dedicated pavilions',
      'AgentVault (103 attack variants blocked in Go/Seatbelt), OriginLayer (7-signal DCT forensics) & Myna (ONNX in-browser engine)',
      'StratMate Expo/Neon alliance scheduler surrounding the central Local-First Systems Foundry Atrium',
    ],
    stack: ['Python', 'Go', 'TypeScript', 'PyTorch', 'YOLOv8', 'ONNX', 'Ollama', 'FastAPI'],
    links: [
      { label: 'AniFlow Repo', url: 'https://github.com/aashish254/Aniflow' },
      { label: 'All Projects', url: 'https://www.aashishkumarmahato.com.np/projects' },
    ],
  },
  {
    id: 'breath-sensor-lab',
    title: 'Research & Patents Complex · B-SAFE.AI & OriginLayer',
    subtitle: 'Patents IN202641010439 A1 & IN202641117426 A1 · Forensic Paper',
    era: 'Indian Patent Office · Dual Applications 2026',
    category: 'research',
    zoneName: 'Research & Patents Sanctuary',
    position: { x: 242, z: -222 },
    approachOffset: { x: 0, z: 33 },
    interactRadius: 48,
    accentColor: '#a78bfa',
    summary:
      'Twin-wing 60m × 58m research sanctuary joined by an elevated glass skybridge and central Patent Seal Rotunda: the West Bio-Medical Geodesic Dome houses B-SAFE.AI (Indian Patent App No. 202641010439 / IN202641010439 A1, filed Feb 2026 with VIT & Dr. Yokesh Babu Sundaresan — secured breath sensor array + GenAI disease diagnosis), while the East Optical Forensics Hall houses the OriginLayer Patent (IN202641117426 A1, published Oct 2026 with Dr. E S Madhan) and the co-authored research paper with Rahul Yadav and Bibek Gami.',
    highlights: [
      'B-SAFE.AI (IN202641010439 A1): Secured breath sensor array & GenAI non-invasive diagnosis (Under examination)',
      'OriginLayer Patent (IN202641117426 A1): Forensic localization & source attribution of AI-generated/manipulated media',
      'Co-authored research paper on dynamic reliability-weighted fusion & disagreement-aware calibration (w/ Rahul Yadav & Bibek Gami)',
    ],
    stack: ['IN202641010439 A1', 'IN202641117426 A1', 'Sensor Arrays', 'DCT Forensics', 'Calibration'],
    links: [
      { label: 'Research Overview', url: 'https://www.aashishkumarmahato.com.np/research' },
      { label: 'Patents Record', url: 'https://www.aashishkumarmahato.com.np/patents' },
    ],
  },
  {
    id: 'agent-infra-monolith',
    title: 'Open Source Commons · 380+ Merged PRs',
    subtitle: '28 Repositories · 21 Owners · Laya, Apple, Meta, Microsoft & MDN',
    era: 'Upstream Open Source · As of 9 Nov 2026',
    category: 'opensource',
    zoneName: 'Open Source 21-Org Plaza',
    position: { x: 262, z: 96 },
    approachOffset: { x: -37, z: 0 },
    interactRadius: 50,
    accentColor: '#10b981',
    summary:
      'Monumental 66m × 62m Open Source plaza commemorating 380 merged pull requests across 28 repositories and 21 upstream owners: anchored by the soaring Commit-DAG Citadel Spire, the dedicated NandhaKishorM/laya 320-PR Guardian Pavilion, the code-charity Guild Hall, and 16 sculpted organization steles honoring upstream work in Meta (astryx · 9 PRs), Apple (swift-collections & pkl · 8 PRs), freeCodeCamp (8 PRs), Microsoft (gen-ai & ai-agents · 6 PRs), public-apis (5 PRs), MDN (4 PRs), StablyAI, OpenClaw, Andrew Ng openworker, Odysseus, MemPalace & PyCQA.',
    highlights: [
      'NandhaKishorM/laya (320 PRs): Lead outside contributor — fail-closed abstention, SHA-256 map pin checks & TS batch parity',
      'Upstream fixes shipped to Apple (swift-collections, pkl), Meta (astryx), Microsoft AI repos, freeCodeCamp & MDN Web Docs',
      'Member of code-charity org alongside PRs in openclaw, openworker, orca, headroomlabs-ai, paperclipai & MemPalace',
    ],
    stack: ['380 Merged PRs', '28 Repos', '21 Owners', 'code-charity', 'TypeScript / Python / Swift'],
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
    id: 'orbital-astrolabe',
    title: 'Orbital Astrolabe (Education)',
    subtitle: 'VIT Vellore (B.Tech CSE, 2022–2026) & KMSS Kathmandu (+2, 2020–2022)',
    era: 'Kathmandu & Vellore · Open-Air Sky Monument',
    category: 'education',
    zoneName: 'Orbital Astrolabe',
    position: { x: 68, z: 48 },
    approachOffset: { x: -12, z: 0 },
    interactRadius: 22,
    accentColor: '#22d3ee',
    summary:
      'Open-air, building-free astronomical monument connected to the heritage valley via a translucent cyan hard-light bridge over the Bagmati River—preserving unbroken Himalayan sightlines. Twin counter-rotating orbital rings (VIT Vellore cyan-gold outer ring and KMSS Kathmandu warm bronze-gold gyroscope) frame a glowing central crystal beam and twin glowing floor sensor pads that reveal formal qualifications.',
    highlights: [
      'Outer Ring — Vellore Institute of Technology (VIT), Vellore: B.Tech Computer Science & Engineering (Sept 2022 – May 2026)',
      'Inner Gyroscope — Kathmandu Model Secondary School (KMSS), Bagbazar: Higher Secondary Plus Two (+2), Class 11 & 12 (2020 – 2022)',
      'Step onto either luminous plaza sensor pad to ignite its energy tether and open the View Qualification showcase',
    ],
    stack: ['B.Tech CSE · VIT', '+2 · KMSS Bagbazar', 'Software Engineering', 'AI & Computer Vision'],
    links: [
      { label: 'VIT Vellore', url: 'https://vit.ac.in/' },
      { label: 'Portfolio Education', url: 'https://www.aashishkumarmahato.com.np/about' },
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

export interface QualificationCarouselItem {
  id: string;
  slotLabel: string;
  title: string;
  caption: string;
  metrics: string;
  accentHex: string;
}

export interface EducationQualificationRecord {
  id: 'vit' | 'kmss';
  padLabel: string;
  institution: string;
  degree: string;
  timeline: string;
  highlightsText: string;
  focusAreas: string[];
  accentHex: string;
  carousel: QualificationCarouselItem[];
}

export const EDUCATION_QUALIFICATIONS: Record<'vit' | 'kmss', EducationQualificationRecord> = {
  vit: {
    id: 'vit',
    padLabel: 'VIT Vellore · B.Tech CSE',
    institution: 'Vellore Institute of Technology (VIT), Vellore, India',
    degree: 'Bachelor of Technology (B.Tech), Computer Science & Engineering',
    timeline: 'September 2022 – May 2026',
    highlightsText:
      'Core focus on Software Engineering, AI & Computer Vision, Web Programming, and Capstone Projects',
    focusAreas: [
      'Software Engineering',
      'AI & Computer Vision',
      'Web Programming',
      'Capstone Projects',
    ],
    accentHex: '#22d3ee',
    carousel: [
      {
        id: 'vit-campus',
        slotLabel: '01 / 05 · Degree Overview',
        title: 'B.Tech Computer Science & Engineering',
        caption:
          'Four-year undergraduate engineering program at VIT Vellore centered on systems design, algorithms, operating systems, and applied machine intelligence.',
        metrics: 'Sept 2022 – May 2026 · VIT Vellore, Tamil Nadu',
        accentHex: '#22d3ee',
      },
      {
        id: 'vit-swe',
        slotLabel: '02 / 05 · Software Engineering',
        title: 'Local-First Systems & Security Tooling',
        caption:
          'Engineered deterministic runtime policies, agent guardrails (AgentVault, Limen), and zero-dependency token telemetry architecture (burn).',
        metrics: 'Go · Python · TypeScript · Ed25519 · CI/CD',
        accentHex: '#38bdf8',
      },
      {
        id: 'vit-vision',
        slotLabel: '03 / 05 · AI & Computer Vision',
        title: 'Forensic Vision & Multimodal Pipelines',
        caption:
          'Built DCT frequency-domain synthetic media detection (OriginLayer) and YOLOv8 + Ollama OCR panel-to-video synthesis (AniFlow).',
        metrics: 'PyTorch · YOLOv8 · ONNX · DCT Forensics',
        accentHex: '#818cf8',
      },
      {
        id: 'vit-web',
        slotLabel: '04 / 05 · Web Programming',
        title: 'Full-Stack & Spatial Web Engineering',
        caption:
          'Architected real-time WebGL/Three.js interactive environments alongside Next.js 14, React, FastAPI, and offline-resilient client interfaces.',
        metrics: 'React · Next.js · Three.js · FastAPI · WebGL',
        accentHex: '#2dd4bf',
      },
      {
        id: 'vit-capstone',
        slotLabel: '05 / 05 · Capstone Projects',
        title: 'Patent-Backed Research & Capstone Builds',
        caption:
          'Co-authored dual 2026 Indian Patent filings (B-SAFE.AI breath diagnostics IN202641010439 A1 & OriginLayer IN202641117426 A1) with VIT faculty.',
        metrics: '2 Published Patent Filings · Research & Fusion Calibration',
        accentHex: '#f5b942',
      },
    ],
  },
  kmss: {
    id: 'kmss',
    padLabel: 'KMSS · Higher Secondary +2',
    institution: 'Kathmandu Model Secondary School (KMSS), Bagbazar, Kathmandu, Nepal',
    degree: 'Higher Secondary — Plus Two (+2), Class 11 and Class 12',
    timeline: '2020 – 2022',
    highlightsText:
      'Foundation in Mathematics, Physics, Chemistry, and Computer Science in Kathmandu’s Bagbazar academic heartland.',
    focusAreas: ['Class 11 & Class 12', 'Higher Secondary (+2)', 'Mathematics & Physics', 'Computer Science'],
    accentHex: '#f5b942',
    carousel: [
      {
        id: 'kmss-bagbazar',
        slotLabel: '01 / 01 · Higher Secondary (+2)',
        title: 'Kathmandu Model Secondary School (KMSS)',
        caption:
          'Completed Higher Secondary Plus Two (+2), Class 11 and Class 12 at Bagbazar, Kathmandu, Nepal—establishing strong analytical foundations in Mathematics and Computer Science prior to VIT.',
        metrics: '2020 – 2022 · Bagbazar, Kathmandu, Nepal',
        accentHex: '#f5b942',
      },
    ],
  },
};

