export type World = 'edge-cloud' | 'raft' | 'z3' | 'backtrace' | 'sidequest';

export type ProjectStatus = 'flagship' | 'sidequest' | 'smaller';

export type EvidenceType = 'verified' | 'unverified';

export interface Claim {
  text: string;
  plain?: string;
  evidence: EvidenceType;
  source: string | null;
  sourceUrl?: string;
}

export interface ProjectLinks {
  repo: string | null;
  architecture?: string | null;
  demo: string | null;
  liveDemoNote?: string;
  benchmark: string | null;
  proof?: string | null;
  recording?: string | null;
  caseStudy?: string | null;
}

export interface ProofAsset {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  source: string;
}

export interface SideQuestBullets {
  problem: string | null;
  built: string | null;
  learned: string | null;
}

export interface FlagshipEvidenceLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface FlagshipEvidenceItem {
  kind: string;
  text?: string;
  claimIndex?: number;
  link?: FlagshipEvidenceLink;
  links?: FlagshipEvidenceLink[];
}

export interface FlagshipCardSummary {
  problem: string;
  built: string;
  technology: string[];
  evidence: FlagshipEvidenceItem[];
  methodologyNote?: {
    text: string;
    linkLabel: string;
    href: string;
    external?: boolean;
  };
  limitIndex?: number;
}

export interface Project {
  id: string;
  title: string;
  status: ProjectStatus;
  world: World;
  oneLiner: string | null;
  plainLine?: string;
  cardSummary?: FlagshipCardSummary;
  claims: Claim[];
  limits: string[];
  plainLimits?: string[];
  links: ProjectLinks;
  costume: string;
  bullets?: SideQuestBullets;
  proofAsset?: ProofAsset;
  inDesign?: boolean;
  inProgress?: boolean;
  worldReady?: boolean;
  published: boolean;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  projectIds: string[];
}

export type SkillCategory =
  | "Backend & Software Engineering"
  | "Cloud & Infrastructure"
  | "Systems & Verification";

export type SkillEvidenceTag = "Used in projects" | "Familiar / coursework";

export interface Skill {
  name: string;
  category: SkillCategory;
  evidenceTag: SkillEvidenceTag;
  story: string | null;
  proofProjectIds: string[];
  resumeProof?: {
    label: string;
    href: string;
  };
  evidenceNote?: string;
}

export type ConstellationContext =
  | 'hero'
  | 'fast-scroll'
  | 'idle'
  | 'world'
  | 'skills'
  | 'hover'
  | 'time-night'
  | 'time-morning'
  | 'meta'
  | 'mobile'
  | 'end'
  | 'hidden';

export interface ConstellationLine {
  id: number;
  text: string;
  context: ConstellationContext;
}

export interface Identity {
  name: string;
  github: string;
  degree: string;
  institution: string;
  city: string;
  graduation: string;
  cgpa: number | null;
  targeting: string;
  contact: {
    formAvailable: boolean;
    github: string;
    linkedin: string | null;
    email?: string | null;
    resumePdf: string | null;
  };
}

export interface AboutSection {
  title: string;
  paragraphs: (string | null)[];
}
