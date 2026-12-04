import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  FileCheck2,
  FileText,
  Gauge,
  GraduationCap,
  Code2,
  Briefcase,
  Repeat2,
  ShieldCheck,
  Tag,
  Target,
} from 'lucide-react';
import type { PersonaMode, PublicRoute, TemplateId } from '../types/careerfit';
import {
  EMPLOYEE_SAMPLE_RESUME,
  FRESHER_SAMPLE_RESUME,
  LANDING_DIFF_EXAMPLES,
} from '../lib/personaSamples';
import { PublicFooter } from './PublicFooter';

interface PublicHomeViewProps {
  persona: PersonaMode;
  onNavigate: (route: PublicRoute) => void;
  onPersonaChange: (persona: PersonaMode) => void;
  onEnterWorkspace: (templatePref?: TemplateId) => void;
}

const FAQS = [
  {
    q: 'Do I need to pay to try it?',
    a: 'No. CareerFit ATS checks, resume optimizations, and PDF downloads are completely free with no card or sign-in required.',
  },
  {
    q: 'What happens to my resume data?',
    a: 'Your drafts stay saved in your browser under your control. You can mask email and phone details before AI requests and wipe all stored data in one click anytime.',
  },
  {
    q: 'Will the AI invent things I haven’t done?',
    a: 'Never. CareerFit rewrites bullets strictly from your experience and explicitly asks you for real metrics whenever numbers are missing.',
  },
  {
    q: 'Is the output really ATS-safe?',
    a: 'Yes. All layouts use clean single-column reading order, standard section headers, and zero nested tables or decorative icons that break enterprise parsers.',
  },
  {
    q: 'How is Fresher mode different from Working Employee mode?',
    a: 'Fresher mode defaults to the 1-Page Campus template with Education and Projects up front. Employee mode highlights production impact, system scale, and role ownership.',
  },
];

const SHOWCASE_FEATURES = [
  {
    id: 'tailoring',
    title: 'Resume tailoring',
    subtitle: 'Tailored to the exact job you’re applying for.',
    icon: FileText,
    score: 92,
    verdict: 'Strong Fit',
    delta: '+30 points',
    matched: ['Data analysis', 'SQL', 'Python', 'Power BI'],
    missing: 'Stakeholder comms — missing',
    docName: 'Data_Analyst_Resume.pdf',
  },
  {
    id: 'ats',
    title: 'ATS score checker',
    subtitle: 'See how well your resume passes ATS filters.',
    icon: Gauge,
    score: 94,
    verdict: 'Parse Ready',
    delta: '0 layout traps',
    matched: ['Single column', 'Standard headings', 'Action verbs', 'Clean text'],
    missing: 'Add 1 metric in Internships',
    docName: 'ATS_Format_Verified.pdf',
  },
  {
    id: 'keywords',
    title: 'Keyword tracker',
    subtitle: 'Know which terms you’re missing — and click to learn them.',
    icon: Tag,
    score: 86,
    verdict: '11 of 13 matched',
    delta: '+6 keywords',
    matched: ['TypeScript', 'React', 'PostgreSQL', 'REST APIs'],
    missing: 'Vitest · Docker — view guide',
    docName: 'SDE_Target_Match.pdf',
  },
  {
    id: 'rewrites',
    title: 'Bullet rewrites & skill roadmap',
    subtitle: 'Before/after examples, plus what to learn next on MicroRoadmap.',
    icon: Target,
    score: 89,
    verdict: 'Honest STAR',
    delta: '0 fake numbers',
    matched: ['Composite indexing', 'Webhook reliability', 'CI/CD', 'Go APIs'],
    missing: 'OpenTelemetry — roadmap ready',
    docName: 'STAR_Rewrites_Draft.pdf',
  },
  {
    id: 'templates',
    title: 'Templates & exports',
    subtitle: 'Free PDF downloads across four single-column ATS layouts.',
    icon: FileCheck2,
    score: 96,
    verdict: 'A4 Print Ready',
    delta: 'Free PDF export',
    matched: ['Classic Professional', 'Modern Tech', 'Minimal', '1-Page Campus'],
    missing: 'Zero watermarks on any plan',
    docName: 'Campus_1Page_Final.pdf',
  },
] as const;

export const PublicHomeView: React.FC<PublicHomeViewProps> = ({
  persona,
  onNavigate,
  onPersonaChange,
  onEnterWorkspace,
}) => {
  const [diffTab, setDiffTab] = useState<'fresher' | 'software' | 'data'>(
    persona === 'fresher' ? 'fresher' : 'data'
  );
  const [activeFeatureId, setActiveFeatureId] = useState<string>('tailoring');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeDiff =
    LANDING_DIFF_EXAMPLES.find((item) => item.id === diffTab) ?? LANDING_DIFF_EXAMPLES[0];
  const heroSample = persona === 'fresher' ? FRESHER_SAMPLE_RESUME : EMPLOYEE_SAMPLE_RESUME;
  const activeFeature =
    SHOWCASE_FEATURES.find((f) => f.id === activeFeatureId) ?? SHOWCASE_FEATURES[0];

  return (
    <main className="careerfit-wave-bg">
      {/* SECTION 1: HERO (cleanly framed at 100% zoom) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-[#111827] leading-[1.06] text-balance">
              Your resume,
              <br />
              <span className="text-[#5B46F6]">ready for the FUTURE.</span>
            </h1>

            <p className="mt-4 text-base sm:text-[17px] text-[#4B5563] leading-relaxed max-w-md">
              Match your resume to the job you&apos;re applying for. Review the changes and
              download a clean ATS-safe PDF for free.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/builder')}
                className="min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors inline-flex items-center gap-2 shadow-sm"
              >
                Build Resume Free →
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace()}
                className="min-h-[46px] px-4 py-2.5 text-sm font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg transition-colors"
              >
                Optimize my resume
              </button>
              <a
                href="#what-changes"
                className="min-h-[46px] px-4 py-2.5 text-sm font-medium text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg inline-flex items-center transition-colors"
              >
                See what changes
              </a>
            </div>

            <div className="mt-5 space-y-2">
              <p className="text-xs font-medium text-[#4B5563]">
                Built for freshers &amp; experienced engineers · CareerFit by MicroRoadmap
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7280]">
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#059669]" /> No card required
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#059669]" /> We never sell your data
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-[#059669]" /> 2 free optimizations to start
                </span>
              </div>
            </div>
          </div>

          {/* Right Interactive Product Showcase Card */}
          <div className="lg:col-span-6">
            <div className="bg-gradient-to-br from-[#F5F3FF] via-[#F9FAFB] to-[#EEF2FF] border border-[#E5E7EB] rounded-2xl p-4 sm:p-5">
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-xs space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
                  <div>
                    <p className="text-[11px] font-medium text-[#5B46F6]">
                      Live Fit &amp; ATS Preview · {heroSample.personalInfo.fullName}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      Target: Software / Full-Stack Engineer
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-2.5">
                    <p className="text-[10px] text-[#6B7280]">ATS Score</p>
                    <p className="font-mono text-lg font-bold text-[#059669] tabular-nums">
                      {persona === 'fresher' ? '86%' : '91%'}
                    </p>
                  </div>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-2.5">
                    <p className="text-[10px] text-[#6B7280]">Verdict</p>
                    <p className="font-display text-xs font-bold text-[#111827] mt-1">
                      Tailor First
                    </p>
                  </div>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-2.5">
                    <p className="text-[10px] text-[#6B7280]">Keywords</p>
                    <p className="font-mono text-lg font-bold text-[#5B46F6] tabular-nums">
                      {persona === 'fresher' ? '9/12' : '11/13'}
                    </p>
                  </div>
                </div>

                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-3">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[#111827]">Honest STAR rewrite</span>
                    <span className="text-[#059669] font-medium">Zero fake stats</span>
                  </div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    {persona === 'fresher'
                      ? 'Built full-stack placement tracker in React, TypeScript & Node.js; asks you for actual student count before exporting.'
                      : 'Optimized PostgreSQL reconciliation queries with composite indexing across 180K+ daily events; asks for p95 latency drop.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 4 STAT CARDS + BEFORE/AFTER DIFF */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12">
        <p className="text-center text-xs text-[#6B7280] mb-5">
          Designed for honest resumes, campus placements, and fast role tailoring
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {[
            {
              icon: FileText,
              iconBg: 'bg-[#EEF2FF] text-[#5B46F6]',
              value: '100%',
              label: 'ATS-safe single column',
            },
            {
              icon: ShieldCheck,
              iconBg: 'bg-[#ECFDF5] text-[#059669]',
              value: '0',
              label: 'Invented fake metrics',
            },
            {
              icon: Clock,
              iconBg: 'bg-[#FFFBEB] text-[#D97706]',
              value: '< 30 sec',
              label: 'Average fit & keyword scan',
            },
            {
              icon: FileCheck2,
              iconBg: 'bg-[#FEF2F2] text-[#DC2626]',
              value: 'PDF',
              label: 'Free exports on every plan',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex items-center gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${stat.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#111827] tabular-nums leading-tight">
                    {stat.value}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-0.5">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Before vs After Diff Card */}
        <div
          id="what-changes"
          className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-8"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Example rewrite
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] mt-1">
                What actually changes in your resume
              </h2>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] self-start">
              {LANDING_DIFF_EXAMPLES.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDiffTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    diffTab === tab.id
                      ? 'bg-[#111827] text-white'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
            <div className="lg:col-span-5 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Before
                </span>
                <span className="font-mono text-xs font-semibold text-[#DC2626] tabular-nums">
                  {activeDiff.scoreBefore}% match
                </span>
              </div>
              <p className="text-sm text-[#374151] leading-relaxed">{activeDiff.beforeBullet}</p>
              <div className="pt-3 border-t border-[#E5E7EB] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Role target</span>
                  <span className="font-medium text-[#111827]">{activeDiff.roleTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B7280]">Missing keywords</span>
                  <span className="font-medium text-[#B45309]">
                    {activeDiff.missingKeywords.join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1 flex justify-center">
              <div className="w-9 h-9 rounded-full bg-[#F5F3FF] border border-[#5B46F6]/25 flex items-center justify-center text-[#5B46F6]">
                <ArrowRight className="w-4 h-4 rotate-90 lg:rotate-0" />
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#ECFDF5]/40 border border-[#A7F3D0] rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#059669]">
                  After CareerFit
                </span>
                <span className="font-mono text-xs font-bold text-[#059669] tabular-nums">
                  {activeDiff.scoreAfter}% match (+{activeDiff.scoreAfter - activeDiff.scoreBefore})
                </span>
              </div>
              <p className="text-sm text-[#111827] leading-relaxed">{activeDiff.afterBullet}</p>
              <div className="pt-3 border-t border-[#A7F3D0]/70 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#4B5563]">Added verified terms</span>
                  <span className="font-semibold text-[#059669] text-right">
                    {activeDiff.addedKeywords.join(', ')}
                  </span>
                </div>
                <p className="text-[#374151] pt-1">{activeDiff.honestMetricPrompt}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: TAILOR, EDIT AND DOWNLOAD (INTERACTIVE 5-TAB SHOWCASE) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-[#E5E7EB]">
        <div className="max-w-lg mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827]">
            Tailor, edit and download
          </h2>
          <p className="mt-2 text-sm text-[#4B5563]">
            Match the job&apos;s requirements, improve your wording, and keep a separate resume for
            each application.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-2.5">
            {SHOWCASE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              const active = feat.id === activeFeatureId;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => setActiveFeatureId(feat.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                    active
                      ? 'bg-[#F5F3FF]/80 border-[#5B46F6]/40'
                      : 'bg-white border-[#E5E7EB] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#5B46F6] text-white' : 'bg-[#F3F4F6] text-[#4B5563]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-[#111827]">{feat.title}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{feat.subtitle}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${active ? 'text-[#5B46F6]' : 'text-[#9CA3AF]'}`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right Live Interactive Dashboard Mockup */}
          <div className="lg:col-span-7">
            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl p-5 sm:p-6">
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                  <div>
                    <p className="font-display text-base font-bold text-[#111827]">
                      {activeFeature.title}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5">{activeFeature.subtitle}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#5B46F6]">
                    {activeFeature.delta}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 text-center flex flex-col items-center justify-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Your ATS Score
                    </p>
                    <div className="mt-2 w-24 h-24 rounded-full border-4 border-[#059669] flex flex-col items-center justify-center bg-white">
                      <span className="font-mono text-2xl font-bold text-[#111827] tabular-nums">
                        {activeFeature.score}%
                      </span>
                      <span className="text-[10px] font-medium text-[#059669]">
                        {activeFeature.verdict}
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4 space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Top Matched Signals
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {activeFeature.matched.map((item) => (
                        <span
                          key={item}
                          className="px-2 py-1 text-xs font-medium bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] rounded-md"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                    <div className="px-2.5 py-1.5 text-xs font-medium bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] rounded-md">
                      {activeFeature.missing}
                    </div>
                  </div>
                </div>

                <div className="mt-4 bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl px-4 py-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111827]">{activeFeature.docName}</span>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace()}
                    className="font-semibold text-[#5B46F6] hover:underline"
                  >
                    Try in workspace →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: BUILT FOR WHOEVER YOU ARE RIGHT NOW */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 border-t border-[#E5E7EB]">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827]">
            Built for whoever you are right now
          </h2>
          <p className="text-xs text-[#6B7280]">
            Students, engineers, managers, career changers, and campus placement cells.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: GraduationCap,
              bg: 'bg-[#F5F3FF]',
              iconColor: 'text-[#5B46F6]',
              title: 'Students & freshers',
              desc: 'No experience? We surface projects, internships, and CGPA cleanly on 1 page.',
              targetPersona: 'fresher' as PersonaMode,
            },
            {
              icon: Code2,
              bg: 'bg-[#ECFDF5]',
              iconColor: 'text-[#059669]',
              title: 'IT professionals',
              desc: 'Align backend, frontend, and cloud keywords that survive Workday & Greenhouse.',
              targetPersona: 'employee' as PersonaMode,
            },
            {
              icon: Briefcase,
              bg: 'bg-[#FFFBEB]',
              iconColor: 'text-[#D97706]',
              title: 'Management',
              desc: 'Highlight ownership scope, team size, and operational impact without fluff.',
              targetPersona: 'employee' as PersonaMode,
            },
            {
              icon: Repeat2,
              bg: 'bg-[#FEF2F2]',
              iconColor: 'text-[#DC2626]',
              title: 'Career changers',
              desc: 'Translate transferable wins into the target role’s exact terminology.',
              targetPersona: 'employee' as PersonaMode,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => {
                  onPersonaChange(card.targetPersona);
                  onEnterWorkspace();
                }}
                className={`${card.bg} border border-[#E5E7EB] hover:border-[#5B46F6]/40 rounded-xl p-5 text-left transition-colors`}
              >
                <div className={`w-9 h-9 rounded-lg bg-white flex items-center justify-center ${card.iconColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-display text-sm font-bold text-[#111827] mt-3.5">{card.title}</h3>
                <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: FAQ ACCORDION + BOTTOM CTA */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] text-center mb-8">
          Frequently asked questions
        </h2>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={faq.q}
                className="border border-[#E5E7EB] rounded-xl bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F9FAFB] transition-colors"
                >
                  <span className="font-display font-semibold text-sm text-[#111827]">{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#5B46F6] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-[#4B5563] leading-relaxed">{faq.a}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Card */}
        <div className="mt-12 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827]">
              Have a job in mind?
            </h2>
            <p className="text-sm text-[#4B5563] mt-1">
              Start with your resume and the job description. Your first two optimizations are free.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/builder')}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg shadow-sm"
              >
                Build Resume Free →
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace()}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg"
              >
                Optimize my resume
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/ats-checker')}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] rounded-lg"
              >
                Check ATS Score →
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 text-center shrink-0">
            <p className="font-display text-2xl font-bold text-[#111827] tabular-nums">Free</p>
            <p className="text-xs text-[#6B7280] mt-0.5">ATS Builder + instant PDF</p>
            <p className="text-[11px] font-medium text-[#059669] mt-1">No sign-in required</p>
          </div>
        </div>
      </section>

      <PublicFooter onNavigate={onNavigate} onEnterWorkspace={() => onEnterWorkspace()} />
    </main>
  );
};
