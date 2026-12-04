import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileText,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import type { ResumeData, WorkspaceTab } from '../types/careerfit';
import { evaluateLocalAts } from '../lib/atsEngine';
import { RESUME_TEMPLATES } from '../lib/personaSamples';

interface WorkspaceHomeProps {
  activeResume: ResumeData;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const WorkspaceHome: React.FC<WorkspaceHomeProps> = ({
  activeResume,
  onNavigateTab,
}) => {
  const liveAts = useMemo(() => evaluateLocalAts(activeResume), [activeResume]);
  const templateName =
    RESUME_TEMPLATES.find((t) => t.id === activeResume.templateId)?.name ?? 'Classic ATS';

  const sections = [
    {
      id: 'builder' as WorkspaceTab,
      title: 'AI Builder',
      description:
        'Edit structured sections, reorder experience and projects, and export an ATS-safe A4 PDF.',
      metricLabel: 'Sections complete',
      metricValue: `${liveAts.sectionCompleteness}%`,
      cta: 'Open AI Builder',
      icon: FileText,
      accentBorder: 'hover:border-[#4B8BF5]',
      circleBg: 'bg-[#243B6B]',
      circleText: 'text-white',
      buttonText: 'text-[#243B6B]',
    },
    {
      id: 'optimizer' as WorkspaceTab,
      title: 'AI Optimizer',
      description:
        'Rewrite resume bullets into honest STAR statements aligned to your target job without fake metrics.',
      metricLabel: 'Readability',
      metricValue: `${liveAts.readabilityScore}%`,
      cta: 'Open AI Optimizer',
      icon: Sparkles,
      accentBorder: 'hover:border-[#9B72F8]',
      circleBg: 'bg-[#4A267E]',
      circleText: 'text-white',
      buttonText: 'text-[#4A267E]',
    },
    {
      id: 'ats-checker' as WorkspaceTab,
      title: 'AI ATS Score',
      description:
        'Audit parser safety, contact fields, and section structure before sending applications.',
      metricLabel: 'Current ATS Score',
      metricValue: `${liveAts.overallScore}/100`,
      cta: 'Run AI ATS Score',
      icon: FileSearch,
      accentBorder: 'hover:border-[#2BC48A]',
      circleBg: 'bg-[#0F523D]',
      circleText: 'text-white',
      buttonText: 'text-[#0F523D]',
    },
    {
      id: 'jd-match' as WorkspaceTab,
      title: 'AI Job Fit',
      description:
        'Compare your resume against a job description to see fit verdict, matched terms, and missing skills.',
      metricLabel: 'Format safety',
      metricValue: `${liveAts.formattingSafetyScore}%`,
      cta: 'Check AI Job Fit',
      icon: Target,
      accentBorder: 'hover:border-[#F98B3B]',
      circleBg: 'bg-[#6B2D13]',
      circleText: 'text-white',
      buttonText: 'text-[#6B2D13]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] leading-[1.1]">
              Your resume, <span className="text-[#2563EB]">ready for the FUTURE.</span>
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] max-w-xl leading-relaxed">
              Build an ATS-safe resume, check formatting readability, match real job descriptions,
              and refine bullets honestly in one workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('builder')}
                className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg inline-flex items-center gap-2 transition-colors"
              >
                Open AI Builder
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('ats-checker')}
                className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#111827] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg transition-colors"
              >
                Check AI ATS Score
              </button>
            </div>
          </div>

          {/* Active Draft Snapshot */}
          <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6B7280]">Active Resume Draft</p>
                <h2 className="font-display text-base font-bold text-[#111827] truncate mt-0.5">
                  {activeResume.title}
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5 truncate">
                  {activeResume.personalInfo.fullName} · Template: {templateName}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-[#6B7280]">Live ATS</p>
                <p className="font-mono text-2xl font-bold text-[#059669] tabular-nums">
                  {liveAts.overallScore}%
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {(liveAts?.checks || []).slice(0, 3).map((chk) => (
                <div key={chk.label} className="flex items-start gap-2 text-xs">
                  {chk.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  )}
                  <span className="text-[#374151]">
                    <strong className="text-[#111827]">{chk.label}:</strong> {chk.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Workspace Sections */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#111827]">CareerFit Tools</h2>
          <p className="text-xs text-[#6B7280]">Choose a workspace tool to continue</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onNavigateTab(sec.id)}
                className={`text-left bg-white border border-[#E5E7EB] ${sec.accentBorder} rounded-xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-md group`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${sec.circleBg} ${sec.circleText} shadow-sm`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                      {sec.metricValue}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-[#111827]">
                      {sec.title}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{sec.description}</p>
                  </div>
                </div>

                <div className={`pt-3 border-t border-[#E5E7EB] flex items-center justify-between text-xs font-bold ${sec.buttonText}`}>
                  <span>{sec.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
