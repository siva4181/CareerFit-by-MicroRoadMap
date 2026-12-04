export type PersonaMode = 'fresher' | 'employee';

export type TemplateId = 'classic-ats' | 'modern-tech' | 'minimal' | 'one-page-campus';

export type ResumeSectionKey = 'summary' | 'experience' | 'projects' | 'education' | 'skills';

export type PublicRoute =
  | '/'
  | '/builder'
  | '/features'
  | '/templates'
  | '/ats-checker'
  | '/resources';
export type WorkspaceTab = 'home' | 'builder' | 'optimizer' | 'ats-checker' | 'jd-match';

export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  githubOrPortfolio: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  duration: string;
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  techStack: string;
  link: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  year: string;
  score: string;
}

export interface ResumeData {
  id: string;
  title: string;
  persona: PersonaMode;
  templateId: TemplateId;
  sectionOrder: ResumeSectionKey[];
  updatedAt: string;
  personalInfo: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  skills: string[];
}

export interface MissingKeywordItem {
  keyword: string;
  importance: 'Must-have' | 'Good-to-have' | string;
  reason: string;
}

export interface FitCheckResult {
  fitScore: number;
  verdict: 'Strong Fit' | 'Tailor First' | 'Stretch Role' | string;
  detectedPersona: PersonaMode;
  summary: string;
  keywordMatchPercent: number;
  matchedKeywords: string[];
  missingKeywords: MissingKeywordItem[];
  redFlags: string[];
  nextSteps: string[];
}

export interface BulletRewriteItem {
  section: string;
  before: string;
  after: string;
  missingMetricsPrompt: string;
  addedKeywords: string[];
}

export interface OptimizeResult {
  atsScoreBefore: number;
  atsScoreAfter: number;
  keywordCoverageBefore: number;
  keywordCoverageAfter: number;
  honestSummary: string;
  bulletRewrites: BulletRewriteItem[];
  skillsToHighlight: string[];
  questionsForRealMetrics: string[];
}

export interface OptimizerHighlightItem {
  section: string;
  before: string;
  after: string;
  metricHint: string;
}

export interface BuiltOptimizedResumeResult {
  atsScoreBefore: number;
  atsScoreAfter: number;
  detectedPersona: PersonaMode;
  optimizationSummary: string;
  resume: Partial<ResumeData>;
  highlights: OptimizerHighlightItem[];
}

export interface AtsMetricRow {
  metric: string;
  score: number;
  status: 'Strong' | 'Good' | 'Needs Tweaks' | 'Critical Gap' | string;
  keyFindings: string;
}

export interface AtsTopFix {
  title: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  reason: string;
  actions: string[];
  exampleBefore?: string;
  exampleAfter?: string;
}

export interface AtsAuditResult {
  overallScore: number;
  verdict?: string;
  executiveSummary?: string;
  sectionCompleteness: number;
  readabilityScore: number;
  formattingSafetyScore: number;
  metrics?: AtsMetricRow[];
  topFixes?: AtsTopFix[];
  strengths?: string[];
  suggestedKeywords?: string[];
  layoutTraps: string[];
  recommendations: {
    section: string;
    priority: string;
    tip: string;
  }[];
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  method: 'google' | 'email-otp' | 'demo';
  signedInAt: string;
}
