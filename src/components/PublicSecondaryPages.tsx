import React, { useState } from 'react';
import {
  ArrowRight,
  Download,
  X,
} from 'lucide-react';
import type { PersonaMode, PublicRoute, TemplateId, WorkspaceTab } from '../types/careerfit';
import { RESUME_TEMPLATES, getBlankTemplateResume } from '../lib/personaSamples';
import { downloadResumePdf } from '../lib/pdfGenerator';
import { ResumeSheetPreview } from './ResumeSheetPreview';
import { PublicFooter } from './PublicFooter';
import { PublicAtsCheckerPage } from './PublicAtsCheckerPage';

interface PublicSecondaryPagesProps {
  route: '/templates' | '/ats-checker';
  persona: PersonaMode;
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: (templatePref?: TemplateId) => void;
  onNavigateTool?: (tab: WorkspaceTab) => void;
}

export const PublicSecondaryPages: React.FC<PublicSecondaryPagesProps> = ({
  route,
  persona,
  onNavigate,
  onEnterWorkspace,
  onNavigateTool,
}) => {
  const [previewTemplateId, setPreviewTemplateId] = useState<TemplateId | null>(null);

  const handleGuestPdfPrint = (tplId: TemplateId) => {
    const sample = getBlankTemplateResume(tplId, persona);
    downloadResumePdf(sample);
  };

  if (route === '/templates') {
    const activePreviewResume = previewTemplateId
      ? getBlankTemplateResume(previewTemplateId, persona)
      : null;

    return (
      <main className="careerfit-wave-bg">
        <div className="no-print max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-12">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B46F6] mb-2">
              Free Templates
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.08] text-balance">
              Free resume templates —{' '}
              <span className="text-[#5B46F6]">ATS-safe, no sign-up</span>
            </h1>
            <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
              Four single-column layouts, each built to parse cleanly. Download a template as a PDF
              with no account, or sign in to tailor your own bullets against a real job.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {RESUME_TEMPLATES.map((tpl) => {
              const sampleResume = getBlankTemplateResume(tpl.id, tpl.bestForPersona);
              return (
                <div
                  key={tpl.id}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col justify-between"
                >
                  <div>
                    {/* Miniature scaled live resume card */}
                    <div className="bg-[#F3F4F6] border border-[#E5E7EB] rounded-xl p-3 h-64 overflow-hidden relative">
                      <div className="origin-top-left scale-[0.42] w-[238%] pointer-events-none select-none">
                        <ResumeSheetPreview resume={sampleResume} compact />
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-base font-bold text-[#111827]">
                          {tpl.name}
                        </h2>
                        {tpl.bestForPersona === persona && (
                          <span className="text-[11px] font-semibold text-[#5B46F6]">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">{tpl.summary}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => handleGuestPdfPrint(tpl.id)}
                      className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Free Template
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTemplateId(tpl.id)}
                      className="w-full min-h-[40px] px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F9FAFB] rounded-lg transition-colors"
                    >
                      Preview
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Strip */}
          <div className="mt-10 bg-gradient-to-r from-[#F9FAFB] to-[#F5F3FF]/60 border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827]">
                A blank template is step one of two
              </h2>
              <p className="text-xs text-[#4B5563] mt-1">
                A good layout gets you read. The right keywords get you past the filter. Paste your
                content and a real posting — free to start, no card.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace()}
              className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg inline-flex items-center gap-2 shrink-0"
            >
              Fill it against a job <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Guest Preview Modal */}
        {activePreviewResume && previewTemplateId && (
          <div className="fixed inset-0 z-50 bg-[#111827]/50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-xl border border-[#E5E7EB] max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="no-print px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-base text-[#111827]">
                    {RESUME_TEMPLATES.find((t) => t.id === previewTemplateId)?.name} Preview
                  </h3>
                  <p className="text-xs text-[#6B7280]">
                    Sample layout for {persona === 'fresher' ? 'Fresher / Campus' : 'Working Employee'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadResumePdf(activePreviewResume)}
                    className="min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-[#374151] border border-[#E5E7EB] rounded-lg hover:bg-[#F9FAFB] inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = previewTemplateId;
                      setPreviewTemplateId(null);
                      onEnterWorkspace(chosen);
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#5B46F6] rounded-lg hover:bg-[#4935E2]"
                  >
                    Use in Builder →
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTemplateId(null)}
                    aria-label="Close preview"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 sm:p-6 overflow-y-auto bg-[#F9FAFB]">
                <ResumeSheetPreview resume={activePreviewResume} />
              </div>
            </div>
          </div>
        )}

        <PublicFooter onNavigate={onNavigate} onEnterWorkspace={() => onEnterWorkspace()} />
      </main>
    );
  }

  return (
    <PublicAtsCheckerPage
      onNavigate={onNavigate}
      onEnterWorkspace={onEnterWorkspace}
      onNavigateTool={onNavigateTool}
    />
  );
};
