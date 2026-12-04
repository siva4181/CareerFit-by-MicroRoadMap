import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  AtsAuditResult,
  AtsMetricRow,
  AtsTopFix,
  PublicRoute,
  TemplateId,
  WorkspaceTab,
} from '../types/careerfit';
import {
  analyzeResumeTextForAts,
  extractResumeTextFromFile,
} from '../lib/atsFileScanner';
import { apiAtsScore } from '../lib/apiClient';
import { SmallpdfBlueBox } from './SmallpdfBlueBox';
import { ToolInfoSections } from './ToolInfoSections';
import { ToolQuickSwitcher } from './ToolQuickSwitcher';

interface PublicAtsCheckerPageProps {
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: (templatePref?: TemplateId) => void;
  onNavigateTool?: (tab: WorkspaceTab) => void;
}

interface EnhancedAtsReport {
  overallScore: number;
  verdict: string;
  executiveSummary: string;
  wordCount: number;
  foundSections: string[];
  metrics: AtsMetricRow[];
  topFixes: AtsTopFix[];
  strengths: string[];
  suggestedKeywords: string[];
  layoutTraps: string[];
  source: 'ai' | 'local-fallback';
}

function getScoreTone(score: number) {
  if (score >= 85) {
    return {
      ring: 'border-[#059669] bg-[#ECFDF5]',
      text: 'text-[#059669]',
    };
  }
  if (score >= 70) {
    return {
      ring: 'border-[#2563EB] bg-[#EFF6FF]',
      text: 'text-[#2563EB]',
    };
  }
  return {
    ring: 'border-[#D97706] bg-[#FFFBEB]',
    text: 'text-[#B45309]',
  };
}

function getStatusBadgeClass(status: string, score: number): string {
  const lower = status.toLowerCase();
  if (lower.includes('strong') || score >= 86) {
    return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
  }
  if (lower.includes('good') || score >= 75) {
    return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
  }
  if (lower.includes('critical') || score < 62) {
    return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
  }
  return 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
}

function getPriorityStyle(priority: string): string {
  const lower = priority.toLowerCase();
  if (lower === 'high') {
    return 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]';
  }
  if (lower === 'low') {
    return 'text-[#4B5563] bg-[#F3F4F6] border-[#E5E7EB]';
  }
  return 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]';
}

function deriveDefaultVerdict(score: number): string {
  if (score >= 85) return 'Strong ATS Ready';
  if (score >= 70) return 'Good Foundation';
  if (score >= 55) return 'Needs Tuning';
  return 'Critical ATS Gaps';
}

export const PublicAtsCheckerPage: React.FC<PublicAtsCheckerPageProps> = ({
  onNavigate,
  onEnterWorkspace,
  onNavigateTool,
}) => {
  const [inputMode, setInputMode] = useState<'upload' | 'text'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [aiWarning, setAiWarning] = useState('');
  const [report, setReport] = useState<EnhancedAtsReport | null>(null);

  const runScan = async (text: string, label: string) => {
    setScanError('');
    setAiWarning('');
    setFileName(label);

    const localBaseline = analyzeResumeTextForAts(text, '');

    try {
      const aiResult: AtsAuditResult = await apiAtsScore({
        resumeText: text,
        persona: 'employee',
      });

      const resolvedScore =
        typeof aiResult.overallScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(aiResult.overallScore)))
          : localBaseline.score;

      const resolvedMetrics =
        Array.isArray(aiResult.metrics) && aiResult.metrics.length > 0
          ? aiResult.metrics
          : localBaseline.metrics;

      const resolvedFixes: AtsTopFix[] =
        Array.isArray(aiResult.topFixes) && aiResult.topFixes.length > 0
          ? aiResult.topFixes
          : Array.isArray(aiResult.recommendations) && aiResult.recommendations.length > 0
          ? aiResult.recommendations.map((rec) => ({
              title: `${rec.section} Improvement`,
              priority: rec.priority || 'Medium',
              reason: rec.tip,
              actions: [rec.tip],
            }))
          : localBaseline.topFixes;

      setReport({
        overallScore: resolvedScore,
        verdict: aiResult.verdict?.trim() || deriveDefaultVerdict(resolvedScore),
        executiveSummary: aiResult.executiveSummary?.trim() || localBaseline.summary,
        wordCount: localBaseline.wordCount,
        foundSections: localBaseline.foundSections,
        metrics: resolvedMetrics,
        topFixes: resolvedFixes,
        strengths:
          Array.isArray(aiResult.strengths) && aiResult.strengths.length > 0
            ? aiResult.strengths
            : localBaseline.strengths,
        suggestedKeywords: Array.isArray(aiResult.suggestedKeywords)
          ? aiResult.suggestedKeywords.filter(Boolean)
          : [],
        layoutTraps:
          Array.isArray(aiResult.layoutTraps) && aiResult.layoutTraps.length > 0
            ? aiResult.layoutTraps
            : localBaseline.layoutTraps,
        source: 'ai',
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Live AI ATS audit service is currently unavailable.';
      setAiWarning(
        `AI deep audit unavailable (${msg}). Showing calibrated structural parser baseline below.`
      );
      setReport({
        overallScore: localBaseline.score,
        verdict: localBaseline.verdict,
        executiveSummary: localBaseline.summary,
        wordCount: localBaseline.wordCount,
        foundSections: localBaseline.foundSections,
        metrics: localBaseline.metrics,
        topFixes: localBaseline.topFixes,
        strengths: localBaseline.strengths,
        suggestedKeywords: [],
        layoutTraps: localBaseline.layoutTraps,
        source: 'local-fallback',
      });
    }
  };

  const handleFile = async (file: File) => {
    setScanError('');
    setAiWarning('');
    setScanning(true);
    try {
      const { text, warning } = await extractResumeTextFromFile(file);
      if (warning) {
        setScanError(warning);
        return;
      }
      if (!text.trim()) {
        setScanError(`Could not extract readable text from "${file.name}".`);
        return;
      }
      setPastedText(text);
      await runScan(text, file.name);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to read this file.');
    } finally {
      setScanning(false);
    }
  };

  const handlePasteScan = async () => {
    if (pastedText.trim().length < 20) {
      setScanError('Please paste at least 20 characters of your resume text.');
      return;
    }
    setScanning(true);
    try {
      await runScan(pastedText, 'Pasted_Resume_Text.txt');
    } finally {
      setScanning(false);
    }
  };

  const resetTool = () => {
    setReport(null);
    setScanError('');
    setAiWarning('');
  };

  const tone = report ? getScoreTone(report.overallScore) : getScoreTone(75);

  return (
    <main className="careerfit-wave-bg">
      {/* Hero Tool Section */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-7 pb-4 space-y-5">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] text-center">
          AI ATS Resume Score
        </h1>

        <SmallpdfBlueBox
          theme="emerald"
          iconVariant="resume-search"
          inputMode={inputMode}
          onInputModeChange={setInputMode}
          onFileSelect={handleFile}
          loading={scanning}
          loadingLabel="AUDITING RESUME..."
          dropHint="Drop resumes here"
          statusLine={fileName && !scanError ? `Scanned: ${fileName}` : undefined}
          textValue={pastedText}
          onTextChange={setPastedText}
          textId="public-ats-paste"
          textLabel="Paste or Edit Your Resume Text (all spaces & line breaks preserved)"
          textPlaceholder="Paste your resume text here..."
          textActionLabel="Check ATS Score"
          onTextAction={() => void handlePasteScan()}
          errorMessage={scanError}
          onClearError={() => setScanError('')}
          ariaLabel="Resume input mode"
        />

        <ToolQuickSwitcher currentTool="ats-checker" onSelectTool={onNavigateTool} />

        {aiWarning && (
          <div className="w-full max-w-[1060px] mx-auto bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#92400E]">
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <span>{aiWarning}</span>
          </div>
        )}

        {report && (
          <div id="ats-score-report" className="w-full max-w-[1060px] mx-auto mt-5 space-y-5">
            {/* 1. Executive Score Card */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
                <div className="md:col-span-4 flex flex-col items-center text-center">
                  <div
                    className={`w-44 h-44 rounded-full border-[12px] flex flex-col items-center justify-center ${tone.ring}`}
                  >
                    <span
                      className={`font-mono text-4xl font-extrabold tabular-nums leading-none ${tone.text}`}
                    >
                      {report.overallScore}
                    </span>
                    <span className="text-xs font-semibold text-[#4B5563] mt-1.5">
                      ATS SCORE / 100
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#111827]">{report.verdict}</p>
                  <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                    {report.wordCount} words · {report.foundSections.length}/5 sections
                  </p>
                  {report.source === 'local-fallback' && (
                    <span className="mt-1.5 text-[11px] font-medium text-[#B45309]">
                      Structural baseline mode
                    </span>
                  )}
                </div>

                <div className="md:col-span-8 space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-[#111827]">
                        Report for: {fileName}
                      </h2>
                    </div>
                    <p className="text-sm text-[#374151] mt-1.5 leading-relaxed">
                      {report.executiveSummary}
                    </p>
                  </div>

                  {report.strengths.length > 0 && (
                    <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#047857] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Key Strengths Detected
                      </p>
                      <ul className="space-y-1.5">
                        {report.strengths.map((item, idx) => (
                          <li
                            key={idx}
                            className="text-xs sm:text-sm text-[#1F2937] flex items-start gap-2"
                          >
                            <span className="text-[#059669] font-bold mt-0.5">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={resetTool}
                      className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#374151] bg-[#F9FAFB] hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Scan Another Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace()}
                      className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-1.5"
                    >
                      Fix Issues in AI Builder
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {onNavigateTool && (
                      <button
                        type="button"
                        onClick={() => onNavigateTool('optimizer')}
                        className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#5B46F6] bg-[#F5F3FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Rewrite in AI Optimizer
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Multi-Perspective ATS Resume Score Dashboard */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 bg-[#F9FAFB]">
                <div>
                  <h3 className="font-display text-base font-bold text-[#111827]">
                    ATS Resume Score Dashboard
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Multi-perspective audit across keywords, parser structure, timeline dates, measurable impact, and contact essentials.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#FCFCFD] text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      <th className="py-3 px-6">Metric</th>
                      <th className="py-3 px-4 whitespace-nowrap">Score</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3 px-6">Key Findings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] text-sm">
                    <tr className="bg-[#F9FAFB]/70 font-semibold">
                      <td className="py-3.5 px-6 text-[#111827]">Overall ATS Score</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#111827] whitespace-nowrap">
                        {report.overallScore} / 100
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-semibold border rounded-md ${getStatusBadgeClass(
                            report.verdict,
                            report.overallScore
                          )}`}
                        >
                          {report.verdict}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-xs sm:text-sm font-normal text-[#374151]">
                        {report.executiveSummary}
                      </td>
                    </tr>
                    {report.metrics.map((row) => (
                      <tr key={row.metric} className="hover:bg-[#F9FAFB]/50 transition-colors">
                        <td className="py-3.5 px-6 font-medium text-[#111827] whitespace-nowrap">
                          {row.metric}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#111827] whitespace-nowrap">
                          {row.score} / 100
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 text-xs font-semibold border rounded-md ${getStatusBadgeClass(
                              row.status,
                              row.score
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                          {row.keyFindings}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. Top Fixes to Push Score Above 90 */}
            {report.topFixes.length > 0 && (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-[#059669]" />
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#111827]">
                      Top Fixes to Push Your Score Above 90
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-[#6B7280]">
                    {report.topFixes.length} prioritized recommendations
                  </span>
                </div>

                <div className="space-y-4">
                  {report.topFixes.map((fix, idx) => (
                    <div
                      key={`${fix.title}-${idx}`}
                      className="border border-[#E5E7EB] rounded-xl p-4 sm:p-5 bg-[#FCFCFD] space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="w-7 h-7 rounded-full bg-[#059669] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <div>
                            <h4 className="font-display text-sm sm:text-base font-bold text-[#111827]">
                              {fix.title}
                            </h4>
                            <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5 leading-relaxed">
                              {fix.reason}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border shrink-0 ${getPriorityStyle(
                            fix.priority
                          )}`}
                        >
                          {fix.priority} Priority
                        </span>
                      </div>

                      {Array.isArray(fix.actions) && fix.actions.length > 0 && (
                        <ul className="pl-10 space-y-1.5">
                          {fix.actions.map((action, aIdx) => (
                            <li
                              key={aIdx}
                              className="text-xs sm:text-sm text-[#1F2937] flex items-start gap-2"
                            >
                              <span className="text-[#059669] font-bold mt-0.5">•</span>
                              <span>{action}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {(fix.exampleBefore || fix.exampleAfter) && (
                        <div className="pl-0 sm:pl-10 grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {fix.exampleBefore && (
                            <div className="bg-[#FEF2F2]/70 border border-[#FECACA] rounded-lg p-3 text-xs">
                              <p className="font-bold text-[#B91C1C] uppercase tracking-wider text-[10px] mb-1">
                                Instead of
                              </p>
                              <p className="text-[#374151] leading-relaxed">{fix.exampleBefore}</p>
                            </div>
                          )}
                          {fix.exampleAfter && (
                            <div className="bg-[#ECFDF5]/70 border border-[#A7F3D0] rounded-lg p-3 text-xs">
                              <p className="font-bold text-[#047857] uppercase tracking-wider text-[10px] mb-1">
                                Try
                              </p>
                              <p className="text-[#111827] font-medium leading-relaxed">
                                {fix.exampleAfter}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Complementary Role Keywords & Parser Flags */}
            {(report.suggestedKeywords.length > 0 || report.layoutTraps.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {report.suggestedKeywords.length > 0 && (
                  <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-[#2563EB]" />
                      <h3 className="font-display text-sm font-bold text-[#111827]">
                        Suggested Complementary Role Keywords
                      </h3>
                    </div>
                    <p className="text-xs text-[#6B7280]">
                      Consider adding these terms where they truthfully match your real project and work background:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {report.suggestedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2.5 py-1 bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs font-medium rounded-md"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {report.layoutTraps.length > 0 && (
                  <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#D97706]" />
                      <h3 className="font-display text-sm font-bold text-[#111827]">
                        Formatting &amp; Parser Traps Flagged
                      </h3>
                    </div>
                    <ul className="space-y-2">
                      {report.layoutTraps.map((trap, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2"
                        >
                          {trap}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <ToolInfoSections
        variant="ats-score"
        onNavigate={onNavigate}
        onEnterWorkspace={onEnterWorkspace}
      />
    </main>
  );
};
