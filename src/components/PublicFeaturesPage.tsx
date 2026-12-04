import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Gauge,
  Lock,
  Printer,
  Sparkles,
  Tag,
  Target,
} from 'lucide-react';
import type { PersonaMode, PublicRoute, TemplateId } from '../types/careerfit';
import { PublicFooter } from './PublicFooter';

interface PublicFeaturesPageProps {
  persona: PersonaMode;
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: (templatePref?: TemplateId) => void;
}

const FEATURE_TABS = [
  {
    id: 'fit',
    label: 'Should I Apply?',
    icon: Target,
    headline: 'Know your real odds before you spend 30 minutes applying.',
    desc: 'Compare your resume against any job description for an instant 0–100% Fit Score, realistic verdict (Strong Fit, Tailor First, or Stretch Role), and practical JD red flags.',
    bullets: [
      'Detects Fresher vs. Working Employee stage automatically',
      'Highlights hard blockers like mandatory years of experience or location',
      'Gives 3 concrete actions to fix before submitting',
    ],
  },
  {
    id: 'keywords',
    label: 'Keyword Tracker',
    icon: Tag,
    headline: 'Spot missing JD keywords and close real skill gaps.',
    desc: 'See exact matched vs. missing keywords weighted by Must-have vs. Good-to-have priority. Every missing skill links directly to MicroRoadmap learning guides.',
    bullets: [
      'Separates core must-have stack from nice-to-have tools',
      'Clickable missing skills link to https://microroadmap.com',
      'Never stuffs unrelated keywords you cannot defend in an interview',
    ],
  },
  {
    id: 'optimizer',
    label: 'STAR Optimizer',
    icon: Sparkles,
    headline: 'Honest STAR bullet rewrites that never invent fake numbers.',
    desc: 'Transforms vague duty bullets into crisp Situation-Action-Result statements tailored to the target role, and explicitly asks you for real metrics where numbers are missing.',
    bullets: [
      'Side-by-side Before vs. After diffs with added keyword markers',
      'Inline real-metric input boxes so you verify every figure',
      'Supports Auto, 1-Page, and 2-Page length targets',
    ],
  },
  {
    id: 'templates',
    label: 'ATS Templates',
    icon: FileText,
    headline: 'Four professional single-column ATS templates designed for guaranteed parser safety.',
    desc: 'Choose from Classic ATS, Modern Tech, Minimal, or One-Page Campus formats. Each template is meticulously crafted with standard headings, clear typography, and zero hidden tables that trip up enterprise ATS parsers.',
    bullets: [
      'Classic ATS & Clean Modern Tech formats',
      'One-Page Campus tailored specifically for freshers and recent grads',
      'Instant preview and free download with no sign-up required',
    ],
  },
] as const;

export const PublicFeaturesPage: React.FC<PublicFeaturesPageProps> = ({
  persona,
  onNavigate,
  onEnterWorkspace,
}) => {
  const [selectedTab, setSelectedTab] = useState<string>('fit');
  const current = FEATURE_TABS.find((t) => t.id === selectedTab) ?? FEATURE_TABS[0];

  return (
    <main className="careerfit-wave-bg">
      {/* Header */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B46F6] mb-2">
            Platform Features · {persona === 'fresher' ? 'Fresher & Campus' : 'Working Professionals'}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.08] text-balance">
            Everything you need to pass ATS and{' '}
            <span className="text-[#5B46F6]">tailor honestly.</span>
          </h1>
          <p className="mt-4 text-base text-[#4B5563] leading-relaxed">
            Built around real recruiter screening workflows: check role fit first, track missing
            skills, rewrite bullets truthfully, and export clean PDFs without paywalls.
          </p>
        </div>

        {/* Interactive Feature Explorer */}
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-2">
            {FEATURE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = tab.id === selectedTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedTab(tab.id)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border flex items-center gap-3 transition-colors ${
                    active
                      ? 'bg-[#F5F3FF] border-[#5B46F6]/40 text-[#111827]'
                      : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#4B5563] hover:bg-white'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#5B46F6] text-white' : 'bg-white border border-[#E5E7EB] text-[#4B5563]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-display text-sm font-bold">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#F9FAFB] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-[#111827]">{current.headline}</h2>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#4B5563] leading-relaxed">
              {current.desc}
            </p>

            <ul className="mt-5 space-y-2.5">
              {current.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm text-[#111827]">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 pt-5 border-t border-[#E5E7EB] flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace()}
                className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg inline-flex items-center gap-2"
              >
                Try {current.label} Free <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/templates')}
                className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#374151] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] rounded-lg"
              >
                Browse ATS Templates
              </button>
            </div>
          </div>
        </div>

        {/* 3 Core Architectural Guarantees */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: Gauge,
              title: 'Zero-Bloat Performance',
              desc: 'Instant page transitions with local draft autosave so you never lose edits mid-application.',
            },
            {
              icon: Lock,
              title: 'Privacy Under Your Control',
              desc: 'Mask email and phone numbers before AI calls, or delete all stored data with one click.',
            },
            {
              icon: Printer,
              title: 'Free Print-Ready A4 PDFs',
              desc: 'Every template exports to crisp vector text PDF without watermarks or locked downloads.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                <Icon className="w-5 h-5 text-[#5B46F6]" />
                <h3 className="font-display text-base font-bold text-[#111827] mt-3">
                  {card.title}
                </h3>
                <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter onNavigate={onNavigate} onEnterWorkspace={() => onEnterWorkspace()} />
    </main>
  );
};
