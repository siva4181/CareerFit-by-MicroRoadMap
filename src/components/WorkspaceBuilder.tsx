import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Download,
  FileCode2,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AtsAuditResult,
  PersonaMode,
  PublicRoute,
  ResumeData,
  ResumeSectionKey,
  TemplateId,
  UserSession,
  WorkspaceTab,
} from '../types/careerfit';
import { evaluateLocalAts, resumeToPlainText } from '../lib/atsEngine';
import { apiAtsScore, apiImproveBullet } from '../lib/apiClient';
import { RESUME_TEMPLATES } from '../lib/personaSamples';
import { downloadResumePdf } from '../lib/pdfGenerator';
import { downloadResumeWord } from '../lib/wordGenerator';
import { ResumeSheetPreview } from './ResumeSheetPreview';
import { ToolInfoSections } from './ToolInfoSections';
import { ToolQuickSwitcher } from './ToolQuickSwitcher';

interface WorkspaceBuilderProps {
  resume: ResumeData;
  persona: PersonaMode;
  onUpdateResume: (next: ResumeData) => void;
  onPersonaChange?: (next: PersonaMode) => void;
  session?: UserSession | null;
  onRequireLogin?: () => void;
  onNavigatePublic?: (route: PublicRoute) => void;
  onEnterBuilder?: (templatePref?: TemplateId) => void;
  onNavigateTool?: (tab: WorkspaceTab) => void;
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Summary / Objective',
  experience: 'Experience / Internships',
  projects: 'Projects',
  education: 'Education',
  skills: 'Technical Skills',
};

const normalizeResume = (r: ResumeData | undefined): ResumeData => ({
  id: r?.id || 'resume-default',
  title: r?.title || 'My Resume',
  persona: r?.persona || 'fresher',
  templateId: r?.templateId || 'classic-ats',
  personalInfo: r?.personalInfo || {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    githubOrPortfolio: '',
  },
  summary: typeof r?.summary === 'string' ? r.summary : '',
  experience: Array.isArray(r?.experience) ? r.experience : [],
  projects: Array.isArray(r?.projects) ? r.projects : [],
  education: Array.isArray(r?.education) ? r.education : [],
  skills: Array.isArray(r?.skills) ? r.skills : [],
  sectionOrder:
    Array.isArray(r?.sectionOrder) && r.sectionOrder.length > 0
      ? r.sectionOrder
      : ['summary', 'experience', 'projects', 'education', 'skills'],
  updatedAt: r?.updatedAt || new Date().toISOString(),
});

export const WorkspaceBuilder: React.FC<WorkspaceBuilderProps> = ({
  resume,
  persona,
  onUpdateResume,
  onPersonaChange,
  session,
  onRequireLogin,
  onNavigatePublic,
  onEnterBuilder,
  onNavigateTool,
}) => {
  const [draft, setDraft] = useState<ResumeData>(() => normalizeResume(resume));
  const [debouncedPreview, setDebouncedPreview] = useState<ResumeData>(() => normalizeResume(resume));
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');

  const [improvingKey, setImprovingKey] = useState<string | null>(null);
  const [improvingSummary, setImprovingSummary] = useState(false);
  const [bulletPromptNote, setBulletPromptNote] = useState<{ key: string; question: string } | null>(
    null
  );
  const [builderError, setBuilderError] = useState('');

  const [deepAudit, setDeepAudit] = useState<AtsAuditResult | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [pdfNotice, setPdfNotice] = useState('');
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePersonaSwitch = (target: PersonaMode) => {
    onPersonaChange?.(target);
    const updatedOrder: ResumeSectionKey[] =
      target === 'fresher'
        ? ['summary', 'education', 'projects', 'skills', 'experience']
        : ['summary', 'experience', 'projects', 'skills', 'education'];
    const updatedTemplate: TemplateId = target === 'fresher' ? 'one-page-campus' : 'classic-ats';
    setDraft((prev) => ({
      ...prev,
      persona: target,
      templateId: updatedTemplate,
      sectionOrder: updatedOrder,
      updatedAt: new Date().toISOString(),
    }));
  };

  const skipNextSaveRef = useRef(true);

  // Sync incoming active resume changes (e.g., switching saved draft or applying optimizer updates)
  useEffect(() => {
    skipNextSaveRef.current = true;
    const normalized = normalizeResume(resume);
    setDraft(normalized);
    setDebouncedPreview(normalized);
  }, [resume?.id, resume?.updatedAt]);

  // 300ms debounced live A4 preview
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPreview(draft);
    }, 300);
    return () => clearTimeout(timer);
  }, [draft]);

  // 1.5s debounced autosave without expensive per-keystroke JSON serialization
  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      setSaveState('saved');
      return;
    }
    setSaveState('saving');
    const timer = setTimeout(() => {
      skipNextSaveRef.current = true;
      onUpdateResume({
        ...draft,
        updatedAt: new Date().toISOString(),
      });
      setSaveState('saved');
    }, 1500);
    return () => clearTimeout(timer);
  }, [draft]);

  const liveAts = useMemo(() => evaluateLocalAts(debouncedPreview), [debouncedPreview]);

  const moveSection = (idx: number, dir: -1 | 1) => {
    const order: ResumeSectionKey[] =
      Array.isArray(draft.sectionOrder) && draft.sectionOrder.length > 0
        ? draft.sectionOrder
        : ['summary', 'experience', 'projects', 'education', 'skills'];
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    const nextOrder = [...order];
    const [removed] = nextOrder.splice(idx, 1);
    nextOrder.splice(target, 0, removed);
    setDraft({ ...draft, sectionOrder: nextOrder });
  };

  const handleImproveBullet = async (
    key: string,
    bulletText: string,
    roleContext: string,
    onReplace: (improved: string) => void
  ) => {
    if (!session) {
      onRequireLogin?.();
      return;
    }
    const safeText = typeof bulletText === 'string' ? bulletText : '';
    if (safeText.trim().length < 8) {
      setBuilderError('Write at least a short phrase (8+ chars) before using AI Magic.');
      return;
    }
    setImprovingKey(key);
    setBuilderError('');
    try {
      const res = await apiImproveBullet({
        bullet: safeText,
        roleContext,
        targetJob: draft.personalInfo.headline,
        persona,
      });
      if (typeof res?.improvedBullet === 'string' && res.improvedBullet.trim()) {
        onReplace(res.improvedBullet);
      }
      if (res?.metricQuestion) {
        setBulletPromptNote({ key, question: res.metricQuestion });
      } else {
        setBulletPromptNote(null);
      }
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to improve bullet.');
    } finally {
      setImprovingKey(null);
    }
  };

  const handleImproveSummary = async () => {
    if (!session) {
      onRequireLogin?.();
      return;
    }
    const currentSummary = typeof draft.summary === 'string' ? draft.summary.trim() : '';
    setImprovingSummary(true);
    setBuilderError('');
    try {
      const headline =
        draft.personalInfo.headline ||
        ((draft.persona || persona) === 'fresher'
          ? 'Software Engineer Fresher'
          : 'Senior Full-Stack Engineer');
      const seedText =
        currentSummary.length > 8
          ? currentSummary
          : `Dedicated ${headline} with core expertise in ${draft.skills.slice(0, 4).join(', ') || 'modern full-stack web and backend architecture'}.`;
      const res = await apiImproveBullet({
        bullet: seedText,
        roleContext: `Professional summary for ${headline} (${(draft.persona || persona) === 'fresher' ? 'Campus Fresher / Entry Level' : 'Experienced Professional'})`,
        targetJob: headline,
        persona: draft.persona || persona,
      });
      if (typeof res?.improvedBullet === 'string' && res.improvedBullet.trim()) {
        setDraft((prev) => ({ ...prev, summary: res.improvedBullet }));
      }
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to improve summary.');
    } finally {
      setImprovingSummary(false);
    }
  };

  const handleRunDeepAudit = async () => {
    if (!session) {
      onRequireLogin?.();
      return;
    }
    setAuditing(true);
    setBuilderError('');
    try {
      const result = await apiAtsScore({
        resumeText: resumeToPlainText(draft),
        persona: draft.persona || persona,
      });
      setDeepAudit(result);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to run AI ATS audit.');
    } finally {
      setAuditing(false);
    }
  };

  const handleExportPdf = (forceWatermark?: boolean) => {
    try {
      setBuilderError('');
      const shouldWatermark = forceWatermark !== undefined ? forceWatermark : !session;
      const fileName = downloadResumePdf(draft, { watermark: shouldWatermark });
      setPdfNotice(
        shouldWatermark
          ? `Downloaded ${fileName} (MicroRoadMap watermark)`
          : `Downloaded ${fileName} (Verified ATS single-column)`
      );
      setTimeout(() => setPdfNotice(''), 3500);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to generate PDF.');
    }
  };

  const handleExportWord = () => {
    try {
      setBuilderError('');
      const fileName = downloadResumeWord(draft);
      setPdfNotice(`Downloaded ${fileName} (Word .doc format)`);
      setTimeout(() => setPdfNotice(''), 3500);
    } catch (err) {
      setBuilderError(err instanceof Error ? err.message : 'Unable to generate Word document.');
    }
  };

  const addExperience = () => {
    const currentYear = new Date().getFullYear();
    setDraft({
      ...draft,
      experience: [
        ...draft.experience,
        {
          id: `exp-${Date.now()}`,
          role: 'Software Engineer',
          company: 'Company Name',
          location: 'Remote',
          duration: `${currentYear} – Present`,
          bullets: ['Built feature or component using core stack.'],
        },
      ],
    });
  };

  const addProject = () => {
    setDraft({
      ...draft,
      projects: [
        ...draft.projects,
        {
          id: `proj-${Date.now()}`,
          name: 'New Project',
          techStack: 'TypeScript, React',
          link: '',
          bullets: ['Implemented end-to-end workflow and automated tests.'],
        },
      ],
    });
  };

  const addEducation = () => {
    const currentYear = new Date().getFullYear();
    setDraft({
      ...draft,
      education: [
        ...draft.education,
        {
          id: `edu-${Date.now()}`,
          degree: 'B.Tech in Computer Science',
          institution: 'University Name',
          year: `${currentYear - 3} – ${currentYear + 1}`,
          score: '8.5 CGPA',
        },
      ],
    });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSkill.trim();
    if (!cleaned) return;
    if (!draft.skills.includes(cleaned)) {
      setDraft({ ...draft, skills: [...draft.skills, cleaned] });
    }
    setNewSkill('');
  };

  const currentPersona = draft.persona || persona;
  const builderBusy = auditing || improvingSummary || improvingKey !== null;

  return (
    <main className="careerfit-wave-bg">
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-7 pb-4 space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] text-center">
          AI Builder
        </h1>

        {/* AI Builder Box: Light Royal Blue (#4B8BF5) + Light Deep Navy (#243B6B) big circle touching edges */}
        <div className="no-print relative w-full max-w-[1060px] mx-auto h-[300px] sm:h-[312px] rounded-xl overflow-hidden bg-[#4B8BF5] px-4 py-0 flex items-center justify-center text-white shadow-sm">
          <div className="group relative w-[300px] h-[300px] sm:w-[312px] sm:h-[312px] mx-auto rounded-full shrink-0 bg-[#243B6B] hover:bg-[#1E335E] px-6 flex flex-col items-center justify-center text-center transition-all duration-200 hover:scale-[1.018] hover:shadow-[0_0_0_6px_rgba(255,255,255,0.22)] shadow-xl">
            {/* Rotating perimeter ring when AI Magic / ATS audit action is in progress */}
            {builderBusy && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-[4px] border-white/20 border-t-white border-r-white/75 animate-spin"
              />
            )}

            {/* Enhanced Resume Layout Builder Icon (no magnifying glass) */}
            <div
              aria-hidden="true"
              className="mb-2.5 inline-flex items-center justify-center rounded-full p-1.5 bg-white/15 ring-2 ring-white/35 group-hover:ring-4 group-hover:ring-white/60 group-hover:bg-white/25 transition-all duration-200 group-hover:scale-105 shadow-md"
            >
              <div className="w-[72px] h-[72px] rounded-full bg-white group-hover:bg-[#F8FAFC] flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105">
                {builderBusy ? (
                  <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin" />
                ) : (
                  <svg
                    viewBox="0 0 48 48"
                    fill="none"
                    className="w-10 h-10 text-[#2563EB]"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 8C12 6.89543 12.8954 6 14 6H27L36 15V40C36 41.1046 35.1046 42 34 42H14C12.8954 42 12 41.1046 12 40V8Z"
                      fill="#EFF6FF"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M27 6V15H36"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect x="17" y="19" width="14" height="3.5" rx="1.2" fill="currentColor" />
                    <path
                      d="M17 27H31M17 32.5H27"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M32 33.5L38.5 27C39.3 26.2 40.6 26.2 41.4 27C42.2 27.8 42.2 29.1 41.4 29.9L34.9 36.4L31 37.4L32 33.5Z"
                      fill="#2563EB"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            </div>

            <h2 className="font-display font-bold text-lg text-white leading-tight">
              AI Builder
            </h2>
            <p className="text-[11px] font-medium text-white/85 mt-1 mb-3 tabular-nums">
              {currentPersona === 'fresher' ? 'Fresher · 1-Page ATS' : 'Professional · ATS Ready'} ·{' '}
              <span className="font-mono font-bold text-white">{liveAts.overallScore}/100</span>
            </p>

            {/* Fresher & Professional Mode Toggles */}
            <div className="inline-flex items-center p-1 bg-black/20 rounded-xl shadow-xs">
              <button
                type="button"
                onClick={() => handlePersonaSwitch('fresher')}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer hover:-translate-y-0.5 ${
                  currentPersona === 'fresher'
                    ? 'bg-white text-[#243B6B] shadow-sm'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-[#2563EB]" />
                Fresher
              </button>
              <button
                type="button"
                onClick={() => handlePersonaSwitch('employee')}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer hover:-translate-y-0.5 ${
                  currentPersona === 'employee'
                    ? 'bg-white text-[#243B6B] shadow-sm'
                    : 'text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                <Briefcase className="w-4 h-4 text-[#2563EB]" />
                Professional
              </button>
            </div>
          </div>
        </div>

        <ToolQuickSwitcher currentTool="builder" onSelectTool={onNavigateTool} />
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 pb-8 space-y-4">
        {/* Builder Top Toolbar */}
      <div className="no-print bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            aria-label="Resume title"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="min-h-[38px] px-3 py-1.5 text-sm font-display font-bold text-[#111827] bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
          <span className="text-xs text-[#6B7280]">
            {saveState === 'saving' ? 'Autosaving…' : 'Saved locally'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mobile split toggle */}
          <div className="lg:hidden inline-flex p-0.5 bg-white border border-[#E5E7EB] rounded-lg">
            <button
              type="button"
              onClick={() => setMobileView('editor')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mobileView === 'editor' ? 'bg-[#2563EB] text-white' : 'text-[#4B5563]'
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileView('preview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mobileView === 'preview' ? 'bg-[#2563EB] text-white' : 'text-[#4B5563]'
              }`}
            >
              A4 Preview
            </button>
          </div>

          <select
            aria-label="Select resume template"
            value={draft.templateId}
            onChange={(e) => setDraft({ ...draft, templateId: e.target.value as TemplateId })}
            className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
          >
            {RESUME_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                Template: {tpl.name}
              </option>
            ))}
          </select>

          {/* Export Action: Single Free PDF button for Public users, Dropdown with Word (.docx) for Logged-in users */}
          {!session ? (
            <button
              type="button"
              onClick={() => handleExportPdf(true)}
              title="Download free ATS PDF with MicroRoadMap watermark"
              className="min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Export Free PDF
            </button>
          ) : (
            <div className="relative inline-block text-left" ref={exportMenuRef}>
              <div className="inline-flex rounded-lg shadow-sm">
                <button
                  type="button"
                  onClick={() => handleExportPdf(false)}
                  className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-l-lg inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Free PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowExportDropdown((prev) => !prev)}
                  aria-label="Export options"
                  className="min-h-[40px] px-2 text-white bg-[#1D4ED8] hover:bg-[#1E40AF] border-l border-white/20 rounded-r-lg inline-flex items-center"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {showExportDropdown && (
                <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-[#E5E7EB] py-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportDropdown(false);
                      handleExportPdf(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] flex items-center gap-2.5"
                  >
                    <Download className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#111827]">Export Free PDF</p>
                      <p className="text-[10px] text-[#6B7280]">Single-column ATS (No watermark)</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportDropdown(false);
                      handleExportWord();
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] flex items-center gap-2.5 border-t border-[#F3F4F6]"
                  >
                    <FileCode2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <div>
                      <p className="font-semibold text-[#111827]">Export Free Word (.docx)</p>
                      <p className="text-[10px] text-[#6B7280]">Editable Word document format</p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {pdfNotice && (
        <div className="no-print bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-4 py-2.5 text-xs font-medium text-[#065F46] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
          {pdfNotice}
        </div>
      )}

      {builderError && (
        <div className="no-print bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-2.5 text-xs text-[#991B1B]">
          {builderError}
        </div>
      )}

      {/* Split-Screen Editor + Live A4 Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE: Live ATS Score + Structured Section Editors */}
        <div
          className={`no-print lg:col-span-6 space-y-5 ${
            mobileView === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Live ATS Score Checker Card */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <div>
                <h2 className="font-display text-sm font-bold text-[#111827]">
                  Live ATS Score Checker
                </h2>
                <p className="text-[11px] text-[#6B7280]">
                  Updates automatically as you type · Completeness, readability &amp; format safety
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-2xl font-bold text-[#059669] tabular-nums">
                  {liveAts.overallScore}/100
                </span>
                <button
                  type="button"
                  onClick={handleRunDeepAudit}
                  disabled={auditing}
                  className="min-h-[34px] px-3 py-1 text-xs font-medium text-[#5B46F6] bg-[#F5F3FF] hover:bg-[#EEF2FF] border border-[#5B46F6]/25 rounded-lg inline-flex items-center gap-1.5"
                >
                  {auditing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  AI Audit
                </button>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#F9FAFB] rounded-lg p-2">
                <p className="text-[10px] text-[#6B7280]">Sections</p>
                <p className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                  {liveAts.sectionCompleteness}%
                </p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-2">
                <p className="text-[10px] text-[#6B7280]">Readability</p>
                <p className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                  {liveAts.readabilityScore}%
                </p>
              </div>
              <div className="bg-[#F9FAFB] rounded-lg p-2">
                <p className="text-[10px] text-[#6B7280]">Format Safety</p>
                <p className="font-mono text-sm font-bold text-[#059669] tabular-nums">
                  {liveAts.formattingSafetyScore}%
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              {liveAts.checks.map((chk) => (
                <div key={chk.label} className="flex items-start gap-2 text-xs">
                  {chk.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                  )}
                  <span className="text-[#374151]">
                    <strong>{chk.label}:</strong> {chk.detail}
                  </span>
                </div>
              ))}
            </div>

            {deepAudit && (
              <div className="mt-3 pt-3 border-t border-[#E5E7EB] space-y-2">
                <p className="text-xs font-semibold text-[#2563EB]">
                  AI ATS Audit ({deepAudit.overallScore ?? 0}/100)
                </p>
                {Array.isArray(deepAudit.recommendations) && deepAudit.recommendations.length > 0 ? (
                  deepAudit.recommendations.slice(0, 3).map((rec, i) => (
                    <p key={i} className="text-xs text-[#374151]">
                      <strong>[{rec?.priority || 'Tip'}] {rec?.section || 'ATS'}:</strong> {rec?.tip || ''}
                    </p>
                  ))
                ) : (
                  <p className="text-xs text-[#059669]">No critical issues found in ATS audit.</p>
                )}
              </div>
            )}
          </div>

          {/* Personal Info */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#111827]">Personal Info</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full Name"
                value={draft.personalInfo.fullName}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, fullName: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="text"
                placeholder="Role Headline"
                value={draft.personalInfo.headline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, headline: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="email"
                placeholder="Email"
                value={draft.personalInfo.email}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, email: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="text"
                placeholder="Phone"
                value={draft.personalInfo.phone}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, phone: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="text"
                placeholder="City, Country"
                value={draft.personalInfo.location}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, location: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="text"
                placeholder="LinkedIn URL"
                value={draft.personalInfo.linkedin}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, linkedin: e.target.value },
                  })
                }
                className="min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <input
                type="text"
                placeholder="GitHub / Portfolio URL"
                value={draft.personalInfo.githubOrPortfolio}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    personalInfo: { ...draft.personalInfo, githubOrPortfolio: e.target.value },
                  })
                }
                className="sm:col-span-2 min-h-[40px] px-3 py-1.5 text-sm border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </section>

          {/* Reorderable Sections */}
          {(Array.isArray(draft.sectionOrder) && draft.sectionOrder.length > 0
            ? draft.sectionOrder
            : ['summary', 'experience', 'projects', 'education', 'skills']
          ).map((rawKey, secIdx) => {
            const secKey = rawKey as ResumeSectionKey;
            const currentOrder =
              Array.isArray(draft.sectionOrder) && draft.sectionOrder.length > 0
                ? draft.sectionOrder
                : ['summary', 'experience', 'projects', 'education', 'skills'];
            return (
              <section key={secKey} className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E7EB]">
                  <h3 className="font-display text-sm font-bold text-[#111827]">
                    {SECTION_LABELS[secKey]}
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={secIdx === 0}
                      onClick={() => moveSection(secIdx, -1)}
                      aria-label={`Move ${SECTION_LABELS[secKey]} up`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] disabled:opacity-30 hover:bg-[#F9FAFB]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={secIdx === currentOrder.length - 1}
                      onClick={() => moveSection(secIdx, 1)}
                      aria-label={`Move ${SECTION_LABELS[secKey]} down`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] disabled:opacity-30 hover:bg-[#F9FAFB]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              {secKey === 'summary' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#6B7280]">
                      Highlight your core stack, years of impact, or academic focus.
                    </span>
                    <button
                      type="button"
                      disabled={improvingSummary}
                      onClick={handleImproveSummary}
                      className="min-h-[32px] px-3 py-1 text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg inline-flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      {improvingSummary ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                      )}
                      <span>AI Magic</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                    placeholder="2-3 concise lines highlighting your target stack, scale, or academic focus..."
                    className="w-full p-2.5 text-sm border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              )}

              {secKey === 'experience' && (
                <div className="space-y-4">
                  {draft.experience.map((exp, eIdx) => (
                    <div key={exp.id} className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Role"
                          value={exp.role}
                          onChange={(e) => {
                            const next = [...draft.experience];
                            next[eIdx] = { ...exp, role: e.target.value };
                            setDraft({ ...draft, experience: next });
                          }}
                          className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="Company"
                          value={exp.company}
                          onChange={(e) => {
                            const next = [...draft.experience];
                            next[eIdx] = { ...exp, company: e.target.value };
                            setDraft({ ...draft, experience: next });
                          }}
                          className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="Duration"
                          value={exp.duration}
                          onChange={(e) => {
                            const next = [...draft.experience];
                            next[eIdx] = { ...exp, duration: e.target.value };
                            setDraft({ ...draft, experience: next });
                          }}
                          className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Location"
                            value={exp.location}
                            onChange={(e) => {
                              const next = [...draft.experience];
                              next[eIdx] = { ...exp, location: e.target.value };
                              setDraft({ ...draft, experience: next });
                            }}
                            className="flex-1 min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                          />
                          <button
                            type="button"
                            aria-label="Remove experience"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                experience: draft.experience.filter((item) => item.id !== exp.id),
                              })
                            }
                            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:text-[#DC2626] bg-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {exp.bullets.map((bullet, bIdx) => {
                          const key = `exp-${exp.id}-${bIdx}`;
                          return (
                            <div key={key} className="space-y-1">
                              <div className="flex items-start gap-2">
                                <textarea
                                  rows={2}
                                  value={bullet}
                                  onChange={(e) => {
                                    const next = [...draft.experience];
                                    const nextBullets = [...exp.bullets];
                                    nextBullets[bIdx] = e.target.value;
                                    next[eIdx] = { ...exp, bullets: nextBullets };
                                    setDraft({ ...draft, experience: next });
                                  }}
                                  className="flex-1 p-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
                                />
                                <button
                                  type="button"
                                  disabled={improvingKey === key}
                                  onClick={() =>
                                    handleImproveBullet(
                                      key,
                                      bullet,
                                      `${exp.role} at ${exp.company}`,
                                      (improved) => {
                                        const next = [...draft.experience];
                                        const nextBullets = [...exp.bullets];
                                        nextBullets[bIdx] = improved;
                                        next[eIdx] = { ...exp, bullets: nextBullets };
                                        setDraft({ ...draft, experience: next });
                                      }
                                    )
                                  }
                                  className="min-h-[34px] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-md whitespace-nowrap shrink-0 inline-flex items-center gap-1 shadow-xs"
                                >
                                  {improvingKey === key ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3 h-3 text-[#2563EB]" />
                                  )}
                                  <span>AI Magic</span>
                                </button>
                              </div>
                              {bulletPromptNote?.key === key && (
                                <p className="text-[11px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded px-2.5 py-1">
                                  Metric prompt: {bulletPromptNote.question}
                                </p>
                              )}
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...draft.experience];
                            next[eIdx] = { ...exp, bullets: [...exp.bullets, ''] };
                            setDraft({ ...draft, experience: next });
                          }}
                          className="text-xs font-medium text-[#5B46F6] hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Add bullet
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addExperience}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Experience
                  </button>
                </div>
              )}

              {secKey === 'projects' && (
                <div className="space-y-4">
                  {draft.projects.map((proj, pIdx) => (
                    <div key={proj.id} className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Project Name"
                          value={proj.name}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[pIdx] = { ...proj, name: e.target.value };
                            setDraft({ ...draft, projects: next });
                          }}
                          className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="Tech Stack"
                          value={proj.techStack}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[pIdx] = { ...proj, techStack: e.target.value };
                            setDraft({ ...draft, projects: next });
                          }}
                          className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Repo / Demo URL"
                            value={proj.link}
                            onChange={(e) => {
                              const next = [...draft.projects];
                              next[pIdx] = { ...proj, link: e.target.value };
                              setDraft({ ...draft, projects: next });
                            }}
                            className="flex-1 min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                          />
                          <button
                            type="button"
                            aria-label="Remove project"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                projects: draft.projects.filter((item) => item.id !== proj.id),
                              })
                            }
                            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:text-[#DC2626] bg-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {proj.bullets.map((bullet, bIdx) => {
                        const key = `proj-${proj.id}-${bIdx}`;
                        return (
                          <div key={key} className="space-y-1">
                            <div className="flex items-start gap-2">
                              <textarea
                                rows={2}
                                value={bullet}
                                onChange={(e) => {
                                  const next = [...draft.projects];
                                  const nextBullets = [...proj.bullets];
                                  nextBullets[bIdx] = e.target.value;
                                  next[pIdx] = { ...proj, bullets: nextBullets };
                                  setDraft({ ...draft, projects: next });
                                }}
                                className="flex-1 p-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
                              />
                              <button
                                type="button"
                                disabled={improvingKey === key}
                                onClick={() =>
                                  handleImproveBullet(
                                    key,
                                    bullet,
                                    `Project: ${proj.name} (${proj.techStack})`,
                                    (improved) => {
                                      const next = [...draft.projects];
                                      const nextBullets = [...proj.bullets];
                                      nextBullets[bIdx] = improved;
                                      next[pIdx] = { ...proj, bullets: nextBullets };
                                      setDraft({ ...draft, projects: next });
                                    }
                                  )
                                }
                                className="min-h-[34px] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-md whitespace-nowrap shrink-0 inline-flex items-center gap-1 shadow-xs"
                              >
                                {improvingKey === key ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3 h-3 text-[#2563EB]" />
                                )}
                                <span>AI Magic</span>
                              </button>
                            </div>
                            {bulletPromptNote?.key === key && (
                              <p className="text-[11px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded px-2.5 py-1">
                                Metric prompt: {bulletPromptNote.question}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addProject}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                </div>
              )}

              {secKey === 'education' && (
                <div className="space-y-3">
                  {draft.education.map((edu, edIdx) => (
                    <div key={edu.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-[#F9FAFB] p-2.5 rounded-lg border border-[#E5E7EB]">
                      <input
                        type="text"
                        placeholder="Degree"
                        value={edu.degree}
                        onChange={(e) => {
                          const next = [...draft.education];
                          next[edIdx] = { ...edu, degree: e.target.value };
                          setDraft({ ...draft, education: next });
                        }}
                        className="sm:col-span-2 min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                      />
                      <input
                        type="text"
                        placeholder="Institution"
                        value={edu.institution}
                        onChange={(e) => {
                          const next = [...draft.education];
                          next[edIdx] = { ...edu, institution: e.target.value };
                          setDraft({ ...draft, education: next });
                        }}
                        className="min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Year / CGPA"
                          value={`${edu.year}${edu.score ? ` · ${edu.score}` : ''}`}
                          onChange={(e) => {
                            const [yr, sc] = e.target.value.split('·').map((s) => s.trim());
                            const next = [...draft.education];
                            next[edIdx] = { ...edu, year: yr || '', score: sc || '' };
                            setDraft({ ...draft, education: next });
                          }}
                          className="flex-1 min-h-[38px] px-2 py-1 text-xs bg-white border border-[#E5E7EB] rounded-md"
                        />
                        <button
                          type="button"
                          aria-label="Remove education"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              education: draft.education.filter((item) => item.id !== edu.id),
                            })
                          }
                          className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:text-[#DC2626] bg-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addEducation}
                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Education
                  </button>
                </div>
              )}

              {secKey === 'skills' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {draft.skills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            skills: draft.skills.filter((s) => s !== skill),
                          })
                        }
                        title="Click to remove skill"
                        className="px-2.5 py-1 text-xs font-medium bg-[#F9FAFB] hover:bg-[#FEF2F2] text-[#374151] hover:text-[#DC2626] border border-[#E5E7EB] rounded-md transition-colors"
                      >
                        {skill} ×
                      </button>
                    ))}
                  </div>
                  <form onSubmit={handleAddSkill} className="flex gap-2">
                    <input
                      type="text"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      placeholder="Add a verified skill (e.g., Docker, PostgreSQL)"
                      className="flex-1 min-h-[38px] px-3 py-1.5 text-xs border border-[#E5E7EB] rounded-lg"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#5B46F6] bg-[#F5F3FF] border border-[#5B46F6]/25 rounded-lg"
                    >
                      Add
                    </button>
                  </form>
                </div>
              )}
            </section>
          );
        })}
        </div>

        {/* RIGHT PANE: Live A4 Preview */}
        <div
          className={`lg:col-span-6 lg:sticky lg:top-20 ${
            mobileView === 'editor' ? 'hidden lg:block' : 'block'
          }`}
        >
          <ResumeSheetPreview resume={debouncedPreview} />
        </div>
      </div>
      </section>

      <ToolInfoSections
        variant="builder"
        onNavigate={onNavigatePublic}
        onEnterWorkspace={onEnterBuilder}
      />
    </main>
  );
};
