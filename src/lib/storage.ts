import type { PersonaMode, ResumeData, UserSession } from '../types/careerfit';
import { EMPLOYEE_SAMPLE_RESUME, FRESHER_SAMPLE_RESUME } from './personaSamples';

const KEYS = {
  SESSION: 'careerfit_v1_session',
  RESUMES: 'careerfit_v1_resumes',
  ACTIVE_RESUME_ID: 'careerfit_v1_active_resume_id',
  PERSONA: 'careerfit_v1_persona',
  FORM_DRAFT: 'careerfit_v1_form_draft',
} as const;

export interface FormInputsDraft {
  resumeText: string;
  jobDescription: string;
  extraAchievements: string;
  pageLength: 'auto' | '1-page' | '2-page';
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function normalizeResumeData(raw: Partial<ResumeData>, fallbackIdx: number): ResumeData {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const strArr = (v: unknown) =>
    Array.isArray(v) ? v.filter((item): item is string => typeof item === 'string') : [];
  const p = raw.personalInfo ?? ({} as Partial<ResumeData['personalInfo']>);

  return {
    id: str(raw.id) || `resume-${fallbackIdx}`,
    title: str(raw.title) || 'Untitled Resume',
    persona: raw.persona === 'employee' ? 'employee' : 'fresher',
    templateId: raw.templateId || 'classic-ats',
    updatedAt: str(raw.updatedAt) || new Date().toISOString(),
    personalInfo: {
      fullName: str(p.fullName),
      headline: str(p.headline),
      email: str(p.email),
      phone: str(p.phone),
      location: str(p.location),
      linkedin: str(p.linkedin),
      githubOrPortfolio: str(p.githubOrPortfolio),
    },
    summary: str(raw.summary),
    experience: Array.isArray(raw.experience)
      ? raw.experience.filter(Boolean).map((exp, idx) => ({
          id: str(exp?.id) || `exp-${idx}`,
          role: str(exp?.role),
          company: str(exp?.company),
          location: str(exp?.location),
          duration: str(exp?.duration),
          bullets: strArr(exp?.bullets),
        }))
      : [],
    projects: Array.isArray(raw.projects)
      ? raw.projects.filter(Boolean).map((proj, idx) => ({
          id: str(proj?.id) || `proj-${idx}`,
          name: str(proj?.name),
          techStack: str(proj?.techStack),
          link: str(proj?.link),
          bullets: strArr(proj?.bullets),
        }))
      : [],
    education: Array.isArray(raw.education)
      ? raw.education.filter(Boolean).map((edu, idx) => ({
          id: str(edu?.id) || `edu-${idx}`,
          degree: str(edu?.degree),
          institution: str(edu?.institution),
          year: str(edu?.year),
          score: str(edu?.score),
        }))
      : [],
    skills: strArr(raw.skills),
    sectionOrder:
      Array.isArray(raw.sectionOrder) && raw.sectionOrder.length > 0
        ? raw.sectionOrder
        : ['summary', 'experience', 'projects', 'education', 'skills'],
  };
}

export const storageService = {
  getSession(): UserSession | null {
    return safeParse<UserSession | null>(localStorage.getItem(KEYS.SESSION), null);
  },

  setSession(session: UserSession | null): void {
    if (!session) {
      localStorage.removeItem(KEYS.SESSION);
      return;
    }
    localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
  },

  getPersona(): PersonaMode {
    const val = localStorage.getItem(KEYS.PERSONA);
    return val === 'employee' ? 'employee' : 'fresher';
  },

  setPersona(persona: PersonaMode): void {
    localStorage.setItem(KEYS.PERSONA, persona);
  },

  getSavedResumes(): ResumeData[] {
    const stored = safeParse<ResumeData[] | null>(localStorage.getItem(KEYS.RESUMES), null);
    if (stored && Array.isArray(stored) && stored.length > 0) {
      return stored.filter(Boolean).map((item, idx) => normalizeResumeData(item, idx));
    }
    const defaults = [FRESHER_SAMPLE_RESUME, EMPLOYEE_SAMPLE_RESUME];
    localStorage.setItem(KEYS.RESUMES, JSON.stringify(defaults));
    return defaults;
  },

  saveAllResumes(resumes: ResumeData[]): void {
    localStorage.setItem(KEYS.RESUMES, JSON.stringify(resumes));
  },

  getActiveResumeId(): string {
    const stored = localStorage.getItem(KEYS.ACTIVE_RESUME_ID);
    if (stored) return stored;
    const persona = this.getPersona();
    return persona === 'employee' ? EMPLOYEE_SAMPLE_RESUME.id : FRESHER_SAMPLE_RESUME.id;
  },

  setActiveResumeId(id: string): void {
    localStorage.setItem(KEYS.ACTIVE_RESUME_ID, id);
  },

  getFormDraft(): FormInputsDraft | null {
    return safeParse<FormInputsDraft | null>(localStorage.getItem(KEYS.FORM_DRAFT), null);
  },

  saveFormDraft(draft: FormInputsDraft): void {
    localStorage.setItem(KEYS.FORM_DRAFT, JSON.stringify(draft));
  },

  deleteAllMyData(): void {
    for (const key of Object.values(KEYS)) {
      localStorage.removeItem(key);
    }
  },
};
