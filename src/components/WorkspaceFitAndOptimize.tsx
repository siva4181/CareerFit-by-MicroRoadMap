import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import { SmallpdfBlueBox } from './SmallpdfBlueBox';
import type {
  FitCheckResult,
  OptimizeResult,
  PersonaMode,
  PublicRoute,
  ResumeData,
  TemplateId,
  WorkspaceTab,
} from '../types/careerfit';
import { EMPLOYEE_SAMPLE_JD } from '../lib/personaSamples';
import { resumeToPlainText } from '../lib/atsEngine';
import { extractResumeTextFromFile } from '../lib/atsFileScanner';
import { apiFitCheck, apiOptimizeResume } from '../lib/apiClient';
import { sanitizePlainText } from '../lib/sanitize';
import { storageService } from '../lib/storage';
import { ToolInfoSections } from './ToolInfoSections';
import { ToolQuickSwitcher } from './ToolQuickSwitcher';

interface WorkspaceFitAndOptimizeProps {
  mode: 'jd-match' | 'optimizer';
  persona: PersonaMode;
  activeResume: ResumeData;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onApplySummaryAndSkills: (summary: string, skills: string[]) => void;
  onApplyBulletUpdate: (beforeText: string, afterText: string) => void;
  onNavigatePublic?: (route: PublicRoute) => void;
  onEnterBuilder?: (templatePref?: TemplateId) => void;
  onNavigateTool?: (tab: WorkspaceTab) => void;
}

export const WorkspaceFitAndOptimize: React.FC<WorkspaceFitAndOptimizeProps> = ({
  mode,
  persona,
  activeResume,
  onNavigateTab,
  onApplySummaryAndSkills,
  onApplyBulletUpdate,
  onNavigatePublic,
  onEnterBuilder,
  onNavigateTool,
}) => {
  const savedDraft = storageService.getFormDraft();
  const [resumeText, setResumeText] = useState<string>(
    () => savedDraft?.resumeText || resumeToPlainText(activeResume)
  );
  const [jobDescription, setJobDescription] = useState<string>(
    () => savedDraft?.jobDescription || EMPLOYEE_SAMPLE_JD
  );
  const [extraAchievements, setExtraAchievements] = useState(
    () => savedDraft?.extraAchievements || ''
  );
  const [pageLength, setPageLength] = useState<'auto' | '1-page' | '2-page'>(
    () => savedDraft?.pageLength || 'auto'
  );

  const [fitResult, setFitResult] = useState<FitCheckResult | null>(null);
  const [optimizeResult, setOptimizeResult] = useState<OptimizeResult | null>(null);
  const [metricDrafts, setMetricDrafts] = useState<Record<number, string>>({});
  const [appliedFlags, setAppliedFlags] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resumeBoxError, setResumeBoxError] = useState('');
  const [jdBoxError, setJdBoxError] = useState('');

  const [resumeBoxMode, setResumeBoxMode] = useState<'upload' | 'text'>(() =>
    mode === 'jd-match' ? 'upload' : 'text'
  );
  const [jdBoxMode, setJdBoxMode] = useState<'upload' | 'text'>(() =>
    mode === 'jd-match' ? 'upload' : 'text'
  );
  const [resumeFileLabel, setResumeFileLabel] = useState('');
  const [jdFileLabel, setJdFileLabel] = useState('');
  const [fileReadingSide, setFileReadingSide] = useState<'resume' | 'jd' | null>(null);

  useEffect(() => {
    const nextDefault = mode === 'jd-match' ? 'upload' : 'text';
    setResumeBoxMode(nextDefault);
    setJdBoxMode(nextDefault);
  }, [mode]);

  useEffect(() => {
    const timer = setTimeout(() => {
      storageService.saveFormDraft({
        resumeText,
        jobDescription,
        extraAchievements,
        pageLength,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [resumeText, jobDescription, extraAchievements, pageLength]);

  const handleBoxFile = async (side: 'resume' | 'jd', file: File) => {
    setError('');
    if (side === 'resume') {
      setResumeBoxError('');
    } else {
      setJdBoxError('');
    }
    setFileReadingSide(side);
    try {
      const { text, warning } = await extractResumeTextFromFile(file);
      if (!text.trim()) {
        const msg =
          warning ||
          `Could not extract readable text from "${file.name}". Switch to Text mode to paste directly.`;
        if (side === 'resume') setResumeBoxError(msg);
        else setJdBoxError(msg);
        return;
      }
      if (side === 'resume') {
        setResumeText(text);
        setResumeFileLabel(file.name);
        if (warning) setResumeBoxError(warning);
      } else {
        setJobDescription(text);
        setJdFileLabel(file.name);
        if (warning) setJdBoxError(warning);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Unable to read "${file.name}".`;
      if (side === 'resume') setResumeBoxError(msg);
      else setJdBoxError(msg);
    } finally {
      setFileReadingSide(null);
    }
  };

  const handleRunFitCheck = async () => {
    const cleanedResume = sanitizePlainText(resumeText);
    const cleanedJd = sanitizePlainText(jobDescription);
    if (cleanedResume.trim().length < 30 || cleanedJd.trim().length < 30) {
      setError(
        'Please upload or paste at least 30 characters for both your resume and the target job description.'
      );
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await apiFitCheck({
        resumeText: cleanedResume,
        jobDescription: cleanedJd,
        persona,
      });
      setFitResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI Job Fit check.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunOptimize = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiOptimizeResume({
        resumeText: sanitizePlainText(resumeText),
        jobDescription: sanitizePlainText(jobDescription),
        persona,
        extraAchievements: sanitizePlainText(extraAchievements, 4000),
        pageLength,
      });
      setOptimizeResult(res);
      setAppliedFlags({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to optimize resume.');
    } finally {
      setLoading(false);
    }
  };

  const verdictStyle = (verdict: string) => {
    if (verdict.toLowerCase().includes('strong')) {
      return 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]';
    }
    if (verdict.toLowerCase().includes('stretch')) {
      return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    }
    return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
  };

  const resumeReady = resumeText.trim().length >= 30;
  const jdReady = jobDescription.trim().length >= 30;

  return (
    <main className="careerfit-wave-bg">
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-7 pb-4 space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] text-center">
          {mode === 'jd-match' ? 'AI Job Fit' : 'AI ATS Resume Optimizer'}
        </h1>

        {/* Side-by-Side Dual Boxes: Left = Upload Your Resume | Right = Upload Job Description */}
        <div className="max-w-[1060px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 items-stretch">
          {/* LEFT BOX: Upload Your Resume */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-2.5 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-md bg-[#FFF7ED] border border-[#FDBA74] text-[#6B2D13] font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0">
                  1
                </span>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#111827] truncate">
                  Upload Your Resume
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Resume input mode"
                className="inline-flex items-center p-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={resumeBoxMode === 'upload'}
                  onClick={() => {
                    setResumeBoxError('');
                    setResumeBoxMode('upload');
                  }}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    resumeBoxMode === 'upload'
                      ? 'bg-white text-[#6B2D13] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={resumeBoxMode === 'text'}
                  onClick={() => {
                    setResumeBoxError('');
                    setResumeBoxMode('text');
                  }}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    resumeBoxMode === 'text'
                      ? 'bg-white text-[#6B2D13] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Text
                </button>
              </div>
            </div>

            <SmallpdfBlueBox
              compact
              hideModeToggle
              theme="orange"
              iconVariant="resume-search"
              inputMode={resumeBoxMode}
              onInputModeChange={setResumeBoxMode}
              onFileSelect={(file) => handleBoxFile('resume', file)}
              loading={loading || fileReadingSide === 'resume'}
              loadingLabel={fileReadingSide === 'resume' ? 'READING...' : 'MATCHING...'}
              dropHint="Drop your resume here"
              formatHint="PDF, Word & Image · 1 resume at a time"
              statusLine={
                resumeFileLabel
                  ? `Loaded: ${resumeFileLabel}`
                  : resumeReady
                  ? `Resume ready (${resumeText.trim().length} chars) · Edit text`
                  : 'Click circle or switch to Text'
              }
              onStatusClick={() => setResumeBoxMode('text')}
              textValue={resumeText}
              onTextChange={setResumeText}
              textId="cf-resume-text"
              textLabel="Paste or Edit Your Resume"
              textPlaceholder="Paste your resume text here..."
              errorMessage={resumeBoxError}
              onClearError={() => setResumeBoxError('')}
              ariaLabel="Resume input mode"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-0.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                  resumeReady ? 'text-[#059669]' : 'text-[#B45309]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {resumeReady
                  ? `Ready · ${resumeText.trim().length} chars`
                  : 'Add at least 30 characters'}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                <Lock className="w-3 h-3 shrink-0" />
                Email &amp; phone masked
              </span>
            </div>
          </div>

          {/* RIGHT BOX: Upload Job Description */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-2.5 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-md bg-[#FFF7ED] border border-[#FDBA74] text-[#6B2D13] font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0">
                  2
                </span>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#111827] truncate">
                  Upload Job Description
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Job description input mode"
                className="inline-flex items-center p-0.5 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={jdBoxMode === 'upload'}
                  onClick={() => {
                    setJdBoxError('');
                    setJdBoxMode('upload');
                  }}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    jdBoxMode === 'upload'
                      ? 'bg-white text-[#6B2D13] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={jdBoxMode === 'text'}
                  onClick={() => {
                    setJdBoxError('');
                    setJdBoxMode('text');
                  }}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    jdBoxMode === 'text'
                      ? 'bg-white text-[#6B2D13] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Text
                </button>
              </div>
            </div>

            <SmallpdfBlueBox
              compact
              hideModeToggle
              theme="orange"
              iconVariant="resume-search"
              inputMode={jdBoxMode}
              onInputModeChange={setJdBoxMode}
              onFileSelect={(file) => handleBoxFile('jd', file)}
              loading={loading || fileReadingSide === 'jd'}
              loadingLabel={fileReadingSide === 'jd' ? 'READING...' : 'MATCHING...'}
              dropHint="Drop job description here"
              formatHint="PDF, Word & Image · 1 file at a time"
              statusLine={
                jdFileLabel
                  ? `Loaded: ${jdFileLabel}`
                  : jdReady
                  ? `JD ready (${jobDescription.trim().length} chars) · Edit text`
                  : 'Click circle or switch to Text'
              }
              onStatusClick={() => setJdBoxMode('text')}
              textValue={jobDescription}
              onTextChange={setJobDescription}
              textId="cf-jd-text"
              textLabel="Paste Target Job Description"
              textPlaceholder="Paste the job description you are targeting..."
              errorMessage={jdBoxError}
              onClearError={() => setJdBoxError('')}
              ariaLabel="Job description input mode"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-0.5 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-medium tabular-nums ${
                  jdReady ? 'text-[#059669]' : 'text-[#B45309]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {jdReady
                  ? `Ready · ${jobDescription.trim().length} chars`
                  : 'Add at least 30 characters'}
              </span>
              {jdFileLabel ? (
                <span className="text-[11px] text-[#6B7280] truncate max-w-[180px]">
                  {jdFileLabel}
                </span>
              ) : (
                <span className="text-[11px] text-[#6B7280]">
                  Role keywords &amp; eligibility criteria
                </span>
              )}
            </div>
          </div>
        </div>

      {mode === 'optimizer' && (
        <div className="max-w-[1060px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4">
          <div className="lg:col-span-8">
            <label htmlFor="cf-extra-ach" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Extra achievements or project notes (optional)
            </label>
            <input
              id="cf-extra-ach"
              type="text"
              value={extraAchievements}
              onChange={(e) => setExtraAchievements(e.target.value)}
              placeholder="e.g., Built CI pipeline with GitHub Actions; led 4-person hackathon team..."
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#5B46F6]"
            />
          </div>
          <div className="lg:col-span-4">
            <span className="block text-xs font-semibold text-[#111827] mb-1.5">Target Page Length</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: '1-page', label: '1 Page' },
                  { id: '2-page', label: '2 Pages' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPageLength(opt.id)}
                  className={`min-h-[34px] text-xs font-medium rounded-md transition-colors ${
                    pageLength === opt.id
                      ? 'bg-[#5B46F6] text-white'
                      : 'text-[#4B5563] hover:bg-[#F3F4F6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="max-w-[1060px] mx-auto bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="flex flex-col items-center gap-2.5 pt-1">
        <button
          type="button"
          disabled={loading}
          onClick={mode === 'jd-match' ? handleRunFitCheck : handleRunOptimize}
          className="min-h-[48px] px-8 py-2.5 text-sm font-bold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {mode === 'jd-match' ? 'Checking AI Job Fit...' : 'Optimizing Resume...'}
            </>
          ) : mode === 'jd-match' ? (
            <>
              <Target className="w-4 h-4" />
              Run AI Job Fit Analysis
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Optimize Resume Bullets
            </>
          )}
        </button>

        {mode === 'jd-match' && (
          <p className="text-xs text-[#6B7280] flex flex-wrap items-center justify-center gap-2">
            <span className={resumeReady ? 'text-[#059669] font-medium' : 'text-[#B45309]'}>
              1. Resume {resumeReady ? '✓' : 'pending'}
            </span>
            <span aria-hidden="true">·</span>
            <span className={jdReady ? 'text-[#059669] font-medium' : 'text-[#B45309]'}>
              2. Job Description {jdReady ? '✓' : 'pending'}
            </span>
          </p>
        )}
      </div>

      <ToolQuickSwitcher
        currentTool="jd-match"
        onSelectTool={onNavigateTool || onNavigateTab}
      />

      {/* JDMATCH RESULTS */}
      {mode === 'jd-match' && fitResult && (
        <div className="max-w-[1060px] mx-auto border-t border-[#E5E7EB] pt-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5">
              <p className="text-xs font-medium text-[#6B7280]">Role Fit Score</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-[#111827] tabular-nums">
                  {fitResult.fitScore}%
                </span>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold border rounded-md ${verdictStyle(
                    fitResult.verdict
                  )}`}
                >
                  {fitResult.verdict}
                </span>
              </div>
            </div>

            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5">
              <p className="text-xs font-medium text-[#6B7280]">Keyword Coverage</p>
              <p className="font-mono text-3xl font-bold text-[#5B46F6] tabular-nums mt-1">
                {fitResult.keywordMatchPercent}%
              </p>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {fitResult.matchedKeywords.length} matched · {fitResult.missingKeywords.length} missing
              </p>
            </div>

            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#6B7280]">Assessment</p>
                <p className="text-xs text-[#374151] mt-1 leading-relaxed">{fitResult.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('optimizer')}
                className="mt-3 text-xs font-semibold text-[#5B46F6] hover:underline inline-flex items-center gap-1 self-start"
              >
                Open Optimizer <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-[#111827]">Matched Keywords</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Verified skills already present in your resume.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {fitResult.matchedKeywords.length > 0 ? (
                  fitResult.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] rounded-md"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {kw}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-[#6B7280]">No strong keyword matches found yet.</p>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-[#111827]">
                Missing Keywords (Learn on MicroRoadmap)
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Add only skills you truly have, or open a MicroRoadmap guide to close real gaps.
              </p>
              <div className="mt-3 space-y-2">
                {fitResult.missingKeywords.map((item) => (
                  <a
                    key={item.keyword}
                    href={`https://microroadmap.com/?skill=${encodeURIComponent(item.keyword)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 rounded-lg bg-[#FFFBEB]/60 border border-[#FDE68A] hover:border-[#D97706] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5">
                        {item.keyword}
                        <ExternalLink className="w-3 h-3 text-[#B45309]" />
                      </span>
                      <span className="text-[11px] font-medium text-[#B45309]">
                        {item.importance}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B5563] mt-1">{item.reason}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-[#111827] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                JD Red Flags &amp; Eligibility Checks
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[#374151]">
                {fitResult.redFlags.length > 0 ? (
                  fitResult.redFlags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#D97706] font-bold">·</span>
                      <span>{flag}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-xs text-[#059669]">No major eligibility red flags detected.</li>
                )}
              </ul>
            </div>

            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5">
              <h2 className="font-display text-base font-bold text-[#111827]">
                Recommended Next Steps
              </h2>
              <ol className="mt-3 space-y-2 text-sm text-[#374151] list-decimal pl-5">
                {fitResult.nextSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* OPTIMIZER RESULTS */}
      {mode === 'optimizer' && optimizeResult && (
        <div className="border-t border-[#E5E7EB] pt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#6B7280]">Projected ATS Score</p>
                <p className="text-xs text-[#4B5563] mt-0.5">After applying STAR bullet updates</p>
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                <span className="text-[#6B7280]">{optimizeResult.atsScoreBefore}%</span>
                <span className="mx-2 text-[#9CA3AF]">→</span>
                <span className="text-[#059669]">{optimizeResult.atsScoreAfter}%</span>
              </div>
            </div>

            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#6B7280]">JD Keyword Coverage</p>
                <p className="text-xs text-[#4B5563] mt-0.5">Using verified skills only</p>
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums">
                <span className="text-[#6B7280]">{optimizeResult.keywordCoverageBefore}%</span>
                <span className="mx-2 text-[#9CA3AF]">→</span>
                <span className="text-[#5B46F6]">{optimizeResult.keywordCoverageAfter}%</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-[#111827]">
                Tailored Summary &amp; Prioritized Skills
              </h2>
              <button
                type="button"
                onClick={() => {
                  onApplySummaryAndSkills(
                    optimizeResult.honestSummary,
                    optimizeResult.skillsToHighlight
                  );
                  setAppliedFlags((prev) => ({ ...prev, summary: true }));
                }}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg"
              >
                {appliedFlags.summary ? 'Applied to Builder ✓' : 'Apply Summary & Skills to Builder'}
              </button>
            </div>
            <p className="mt-2.5 text-sm text-[#374151] leading-relaxed">
              {optimizeResult.honestSummary}
            </p>
            <p className="mt-3 text-xs text-[#6B7280]">
              <strong>Skills to surface first:</strong> {optimizeResult.skillsToHighlight.join(' · ')}
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Before vs. After Bullet Rewrites
            </h2>
            {optimizeResult.bulletRewrites.map((rw, idx) => {
              const metricVal = metricDrafts[idx] ?? '';
              const finalText = metricVal.trim()
                ? `${rw.after} (${metricVal.trim()})`
                : rw.after;
              const isApplied = Boolean(appliedFlags[`bullet-${idx}`]);

              return (
                <div
                  key={idx}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5B46F6]">{rw.section}</span>
                    {rw.addedKeywords.length > 0 && (
                      <span className="text-xs text-[#059669]">
                        Added: {rw.addedKeywords.join(', ')}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3.5">
                      <p className="text-[11px] font-semibold text-[#6B7280] mb-1">Before</p>
                      <p className="text-sm text-[#4B5563]">{rw.before}</p>
                    </div>
                    <div className="bg-[#F5F3FF]/60 border border-[#5B46F6]/30 rounded-lg p-3.5">
                      <p className="text-[11px] font-semibold text-[#5B46F6] mb-1">
                        After (Honest STAR)
                      </p>
                      <p className="text-sm text-[#111827]">{finalText}</p>
                    </div>
                  </div>

                  {rw.missingMetricsPrompt && (
                    <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-[#92400E]">
                          Real metric check (we never invent numbers):
                        </p>
                        <p className="text-xs text-[#78350F] mt-0.5">{rw.missingMetricsPrompt}</p>
                      </div>
                      <input
                        type="text"
                        value={metricVal}
                        onChange={(e) =>
                          setMetricDrafts((prev) => ({ ...prev, [idx]: e.target.value }))
                        }
                        placeholder="Add your real metric..."
                        className="sm:w-56 min-h-[38px] px-2.5 py-1 text-xs bg-white border border-[#FCD34D] rounded-md focus:outline-none focus:border-[#D97706]"
                      />
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyBulletUpdate(rw.before, finalText);
                        setAppliedFlags((prev) => ({ ...prev, [`bullet-${idx}`]: true }));
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#5B46F6] bg-[#F5F3FF] hover:bg-[#EEF2FF] border border-[#5B46F6]/25 rounded-lg"
                    >
                      {isApplied ? 'Updated in Builder ✓' : 'Apply Bullet to Builder'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </section>

      <ToolInfoSections
        variant="jd-match"
        onNavigate={onNavigatePublic}
        onEnterWorkspace={onEnterBuilder}
      />
    </main>
  );
};
