import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { SmallpdfBlueBox } from './SmallpdfBlueBox';
import type {
  BuiltOptimizedResumeResult,
  PersonaMode,
  PublicRoute,
  ResumeData,
  TemplateId,
  WorkspaceTab,
} from '../types/careerfit';
import { apiBuildOptimizedResume } from '../lib/apiClient';
import { resumeToPlainText } from '../lib/atsEngine';
import { extractResumeTextFromFile } from '../lib/atsFileScanner';
import { downloadResumePdf } from '../lib/pdfGenerator';
import { RESUME_TEMPLATES } from '../lib/personaSamples';
import { sanitizePlainText } from '../lib/sanitize';
import { normalizeResumeData } from '../lib/storage';
import { ResumeSheetPreview } from './ResumeSheetPreview';
import { ToolInfoSections } from './ToolInfoSections';
import { ToolQuickSwitcher } from './ToolQuickSwitcher';

interface WorkspaceOptimizerProps {
  persona: PersonaMode;
  activeResume: ResumeData;
  onApplyOptimizedResume: (resume: ResumeData) => void;
  onNavigatePublic?: (route: PublicRoute) => void;
  onEnterBuilder?: (templatePref?: TemplateId) => void;
  onNavigateTool?: (tab: WorkspaceTab) => void;
}

function restoreMaskedContact(rawSource: string, parsed: ResumeData): ResumeData {
  const emailMatch = rawSource.match(/[\w.-]+@[\w.-]+\.\w{2,}/);
  const phoneMatch = rawSource.match(/(\+?\d[\d\s()-]{7,16}\d)/);

  const email =
    !parsed.personalInfo.email || parsed.personalInfo.email.includes('[EMAIL]')
      ? emailMatch?.[0] || ''
      : parsed.personalInfo.email;

  const phone =
    !parsed.personalInfo.phone || parsed.personalInfo.phone.includes('[PHONE]')
      ? phoneMatch?.[0]?.trim() || ''
      : parsed.personalInfo.phone;

  return {
    ...parsed,
    personalInfo: {
      ...parsed.personalInfo,
      email,
      phone,
    },
  };
}

export const WorkspaceOptimizer: React.FC<WorkspaceOptimizerProps> = ({
  persona,
  activeResume,
  onApplyOptimizedResume,
  onNavigatePublic,
  onEnterBuilder,
  onNavigateTool,
}) => {
  const [inputMode, setInputMode] = useState<'upload' | 'text'>('upload');
  const [sourceText, setSourceText] = useState<string>(() => resumeToPlainText(activeResume));

  const [uploadedFileName, setUploadedFileName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>(activeResume.templateId || 'classic-ats');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pdfNotice, setPdfNotice] = useState('');

  const [result, setResult] = useState<BuiltOptimizedResumeResult | null>(null);
  const [optimizedResume, setOptimizedResume] = useState<ResumeData | null>(null);
  const [rightTab, setRightTab] = useState<'resume' | 'changes'>('resume');

  const runOptimization = async (rawResume: string, templateOverride?: TemplateId) => {
    const cleaned = sanitizePlainText(rawResume);
    if (cleaned.trim().length < 30) {
      setError('Please upload or paste at least 30 characters of resume content to optimize.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await apiBuildOptimizedResume({
        resumeText: cleaned,
        persona,
      });

      const templateToUse = templateOverride || selectedTemplate;
      const detectedPersona: PersonaMode =
        response.detectedPersona === 'employee' ? 'employee' : response.detectedPersona === 'fresher' ? 'fresher' : persona;

      const normalized = normalizeResumeData(
        {
          ...response.resume,
          id: `opt-${Date.now()}`,
          persona: detectedPersona,
          templateId: templateToUse,
          sectionOrder:
            detectedPersona === 'fresher'
              ? ['summary', 'education', 'experience', 'projects', 'skills']
              : ['summary', 'experience', 'projects', 'skills', 'education'],
          updatedAt: new Date().toISOString(),
        },
        0
      );

      const withRealContact = restoreMaskedContact(rawResume, normalized);
      setResult(response);
      setOptimizedResume(withRealContact);
      setRightTab('resume');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to optimize resume right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setError('');
    setLoading(true);
    setUploadedFileName(file.name);
    try {
      const { text, warning } = await extractResumeTextFromFile(file);
      if (!text.trim()) {
        setError(
          warning ||
            `Could not read text from "${file.name}". Switch to Text mode to paste your resume.`
        );
        setLoading(false);
        return;
      }
      setSourceText(text);
      if (warning) setError(warning);
      await runOptimization(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to read "${file.name}".`);
      setLoading(false);
    }
  };

  const handleTemplateChange = (nextTemplate: TemplateId) => {
    setSelectedTemplate(nextTemplate);
    if (optimizedResume) {
      setOptimizedResume({ ...optimizedResume, templateId: nextTemplate });
    }
  };

  const displayResume: ResumeData = optimizedResume
    ? { ...optimizedResume, templateId: selectedTemplate }
    : { ...activeResume, templateId: selectedTemplate };

  const handleDownloadPdf = () => {
    try {
      setError('');
      const fileName = downloadResumePdf(displayResume);
      setPdfNotice(`Downloaded ${fileName}`);
      setTimeout(() => setPdfNotice(''), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate PDF.');
    }
  };

  return (
    <main className="careerfit-wave-bg">
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-7 pb-4 space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] text-center">
          AI ATS Resume Optimizer
        </h1>

        {/* Centered Vibrant Violet Box with Deep Plum edge-touching circle */}
        <SmallpdfBlueBox
          theme="violet"
          iconVariant="upload-plus"
          inputMode={inputMode}
          onInputModeChange={setInputMode}
          onFileSelect={handleFileUpload}
          loading={loading}
          loadingLabel="OPTIMIZING..."
          dropHint="Drop resumes here"
          statusLine={
            uploadedFileName && !error
              ? loading
                ? `Processing ${uploadedFileName}...`
                : `Optimized: ${uploadedFileName}`
              : undefined
          }
          textValue={sourceText}
          onTextChange={setSourceText}
          textId="opt-resume-text"
          textLabel="Paste or Edit Resume Content"
          textPlaceholder="Paste your current resume text here..."
          textActionLabel={loading ? 'Optimizing...' : 'Optimize Resume'}
          onTextAction={() => void runOptimization(sourceText)}
          errorMessage={error}
          onClearError={() => setError('')}
          ariaLabel="Optimizer resume input mode"
        />

        <ToolQuickSwitcher currentTool="optimizer" onSelectTool={onNavigateTool} />

      {/* Optimized ATS-Friendly Resume Output Section */}
      <div className="w-full max-w-[1060px] mx-auto space-y-4">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {result ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#059669] tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    ATS Score: {result.atsScoreBefore} → {result.atsScoreAfter}/100
                  </span>
                  <span className="text-xs font-semibold text-[#111827]">
                    ATS-Friendly Resume Ready
                  </span>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-bold text-[#111827]">
                    ATS-Friendly Optimized Resume Preview
                  </p>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Upload any resume above or optimize your current Builder draft automatically.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="ATS Resume Template"
                value={selectedTemplate}
                onChange={(e) => handleTemplateChange(e.target.value as TemplateId)}
                className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
              >
                {RESUME_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    Template: {tpl.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download ATS PDF
              </button>

              {optimizedResume && (
                <button
                  type="button"
                  onClick={() => onApplyOptimizedResume(displayResume)}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#5B46F6] bg-[#F5F3FF] hover:bg-[#EEF2FF] border border-[#5B46F6]/25 rounded-lg inline-flex items-center gap-1"
                >
                  Edit in Builder
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {pdfNotice && (
            <div className="px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#065F46]">
              {pdfNotice} (with MicroRoadMap.com watermark)
            </div>
          )}

          {result?.optimizationSummary && (
            <p className="text-xs text-[#4B5563] leading-relaxed border-t border-[#F3F4F6] pt-2.5">
              {result.optimizationSummary}
            </p>
          )}

          {result?.highlights && result.highlights.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRightTab('resume')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  rightTab === 'resume'
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Optimized Resume
              </button>
              <button
                type="button"
                onClick={() => setRightTab('changes')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  rightTab === 'changes'
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                STAR Improvements ({result.highlights.length})
              </button>
            </div>
          )}
        </div>

        {/* Preview or Improvements Body */}
        {loading ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[380px]">
            <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mb-3" />
            <p className="font-display text-base font-bold text-[#111827]">
              Creating your ATS-friendly resume...
            </p>
            <p className="text-xs text-[#6B7280] mt-1 max-w-sm">
              Extracting experience, structuring standard single-column ATS headings, and strengthening STAR bullets without inventing metrics.
            </p>
          </div>
        ) : rightTab === 'changes' && result ? (
          <div className="space-y-3">
            {(result?.highlights || []).map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-2.5"
              >
                <p className="text-xs font-bold text-[#2563EB]">{item.section}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-[#6B7280] mb-1">Original</p>
                    <p className="text-xs text-[#4B5563] leading-relaxed">{item.before}</p>
                  </div>
                  <div className="bg-[#EFF6FF]/60 border border-[#BFDBFE] rounded-lg p-3">
                    <p className="text-[11px] font-semibold text-[#1D4ED8] mb-1">
                      Optimized (ATS STAR)
                    </p>
                    <p className="text-xs text-[#111827] leading-relaxed">{item.after}</p>
                  </div>
                </div>
                {item.metricHint && (
                  <p className="text-[11px] text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-1.5">
                    Tip: {item.metricHint}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {!optimizedResume && (
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#1E3A8A] font-medium">
                  Showing your current AI Builder draft below. Upload a PDF, Word, or image resume above or click Optimize Now to generate an ATS-upgraded version.
                </p>
                <button
                  type="button"
                  onClick={() => void runOptimization(sourceText)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-1.5 shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Optimize Now
                </button>
              </div>
            )}

            <ResumeSheetPreview resume={displayResume} />
          </div>
        )}
      </div>
      </section>

      <ToolInfoSections
        variant="optimizer"
        onNavigate={onNavigatePublic}
        onEnterWorkspace={onEnterBuilder}
      />
    </main>
  );
};
