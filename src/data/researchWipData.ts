export interface ResearchWipWork {
  id: string;
  code: string;
  status: string;
  title: string;
  subtitle: string;
  authors: string;
  repository: string;
  recordUrl?: string;
  summary: string;
  highlights: string[];
  tags: string[];
}

export const RESEARCH_WIP_WORKS: ReadonlyArray<ResearchWipWork> = [
  {
    id: 'zenodo-24552593',
    code: 'WIP · 01',
    status: 'IN REVIEW · WORK IN PROGRESS',
    title: 'Research Manuscript · Zenodo Record #24552593',
    subtitle: 'Active Preprint Under Peer Review (Unpublished Work in Progress)',
    authors: 'Aashish Kumar Mahato · Research Tower Archive',
    repository: 'Zenodo Open Research Repository',
    recordUrl: 'https://zenodo.org/records/24552593',
    summary:
      'Active work-in-progress research manuscript currently undergoing formal peer review and revision prior to publication. Archived on Zenodo as Record #24552593 inside the VIT Research Tower Holographic Archive.',
    highlights: [
      'Stage: Under Peer Review & Manuscript Refinement (Not Yet Published)',
      'Archive URI: https://zenodo.org/records/24552593',
      'Use Left / Right controls to switch between archived work-in-progress manuscripts',
    ],
    tags: ['Work in Progress', 'In Review', 'Zenodo #24552593', 'Preprint'],
  },
  {
    id: 'wip-manuscript-02',
    code: 'WIP · 02',
    status: 'IN REVIEW · SLOT 02',
    title: 'Upcoming Work-in-Progress Manuscript · Slot 02',
    subtitle: 'Second In-Review Research Paper (Preprint Link Pending)',
    authors: 'Aashish Kumar Mahato · Research Tower Archive',
    repository: 'Research Tower Preprint Vault',
    summary:
      'Reserved slot for the second unpublished work-in-progress research paper currently in review. Once the preprint record link is provided, it will open directly from this hologram switcher.',
    highlights: [
      'Stage: In Review / Preprint Preparation (Awaiting Record URL)',
      'Supports instant Left / Right switching across all archived works',
    ],
    tags: ['Work in Progress', 'In Review', 'Slot 02', 'Awaiting Link'],
  },
];
