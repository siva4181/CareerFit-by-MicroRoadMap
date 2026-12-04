import React, { useState } from 'react';
import { ArrowRight, BookOpen, FileCheck2, GraduationCap, X } from 'lucide-react';
import type { PublicRoute } from '../types/careerfit';
import { PublicFooter } from './PublicFooter';

interface ResourceArticle {
  id: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  icon: 'ats' | 'guide' | 'india';
  sections: { heading: string; body: string }[];
}

const CURRENT_YEAR = new Date().getFullYear();

const ARTICLES: ResourceArticle[] = [
  {
    id: 'beat-ats-current',
    category: 'ATS',
    date: `10 Jun ${CURRENT_YEAR}`,
    readTime: '7 min read',
    title: `How to Beat ATS Resume Screening in ${CURRENT_YEAR} (Step-by-Step)`,
    excerpt:
      'Over 70% of resumes fail automated screening before a human ever reads them. Here is how to structure and tailor your resume cleanly.',
    icon: 'ats',
    sections: [
      {
        heading: '1. Use a strictly single-column reading order',
        body: 'Enterprise parsers like Workday, Greenhouse, and Taleo extract PDF text sequentially left-to-right. Multi-column sidebars, tables, and text boxes frequently scramble employment dates into your skill list.',
      },
      {
        heading: '2. Mirror exact job description terminology',
        body: 'If a posting specifies "PostgreSQL" and "TypeScript", list those exact terms alongside broader labels. Automated keyword filters check exact phrases first before semantic similarity.',
      },
      {
        heading: '3. Keep contact details inside the document body',
        body: 'Never place your email, phone, or LinkedIn inside PDF header/footer margins—many older parsers skip header frames entirely.',
      },
    ],
  },
  {
    id: 'what-is-ats-score',
    category: 'ATS',
    date: `05 Jun ${CURRENT_YEAR}`,
    readTime: '5 min read',
    title: 'What Is an ATS Score? (And How to Improve Yours)',
    excerpt:
      'Your ATS score measures keyword alignment, section completeness, and parser safety. Learn what good looks like and how to raise it honestly.',
    icon: 'guide',
    sections: [
      {
        heading: 'What goes into a realistic ATS score',
        body: 'A trustworthy score evaluates three pillars: section completeness (Contact, Summary, Experience/Projects, Education, Skills), exact JD keyword coverage, and formatting safety.',
      },
      {
        heading: 'Why 80%+ beats chasing 100%',
        body: 'Stuffing white-text keywords or claiming tools you have never used backfires in technical interviews. Aim for 80–90% coverage using verified skills and close remaining gaps with targeted projects.',
      },
    ],
  },
  {
    id: 'fresher-format-india',
    category: 'India',
    date: `28 May ${CURRENT_YEAR}`,
    readTime: '6 min read',
    title: `Best Resume Format for Freshers in India (${CURRENT_YEAR} Guide)`,
    excerpt:
      'A practical guide to writing your first resume for campus placements and off-campus drives — what sections to include, what to skip, and ideal length.',
    icon: 'india',
    sections: [
      {
        heading: 'Stick strictly to 1 A4 page',
        body: 'For 0–2 years of experience, recruiters expect a crisp single page: Header -> Career Objective -> Education (with CGPA/Year) -> Internships -> 2–3 Technical Projects -> Skills.',
      },
      {
        heading: 'Skip photos, declarations, and star ratings',
        body: 'Remove passport photos, "I hereby declare..." footers, marital status, and 4/5-star skill bars. Replace them with concrete project bullets describing stack, architecture, and real scale.',
      },
    ],
  },
  {
    id: 'swe-resume-guide',
    category: 'Resume Tips',
    date: `20 May ${CURRENT_YEAR}`,
    readTime: '7 min read',
    title: 'How to Write a Software Engineer Resume That Gets Interviews',
    excerpt:
      'Concrete tips for writing engineering bullets that pass ATS filters and impress hiring managers — with honest STAR before/after examples.',
    icon: 'ats',
    sections: [
      {
        heading: 'Lead with action + architecture + real outcome',
        body: 'Instead of "Worked on backend APIs", write "Built Node.js billing reconciliation endpoints with PostgreSQL composite indexing, serving 180K+ daily webhook events."',
      },
      {
        heading: 'Never fabricate metrics',
        body: 'If you do not know the exact percentage speedup, describe the concrete scope (e.g., number of services, endpoints, users, or test suites) truthfully.',
      },
    ],
  },
  {
    id: 'cover-letter-mistakes',
    category: 'Resume Tips',
    date: `12 May ${CURRENT_YEAR}`,
    readTime: '6 min read',
    title: '7 Cover Letter Mistakes That Get You Rejected (and How to Fix Them)',
    excerpt:
      'Most short application notes are ignored because they repeat generic templates. Here is how to write 4 direct sentences that recruiters read.',
    icon: 'guide',
    sections: [
      {
        heading: 'Skip "To Whom It May Concern" fluff',
        body: 'Lead immediately with the role name, one concrete project or production win matching their core requirement, and a link to your live portfolio or GitHub.',
      },
      {
        heading: 'Match the job description’s top priority',
        body: 'Pick the single hardest problem mentioned in the JD and cite the closest system or project you built.',
      },
    ],
  },
];

interface PublicResourcesPageProps {
  onNavigate: (route: PublicRoute) => void;
  onEnterWorkspace: () => void;
}

export const PublicResourcesPage: React.FC<PublicResourcesPageProps> = ({
  onNavigate,
  onEnterWorkspace,
}) => {
  const [selectedArticle, setSelectedArticle] = useState<ResourceArticle | null>(null);

  const renderIconBox = (kind: ResourceArticle['icon']) => {
    if (kind === 'ats') {
      return (
        <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] text-[#5B46F6] flex items-center justify-center shrink-0">
          <FileCheck2 className="w-5 h-5" />
        </div>
      );
    }
    if (kind === 'india') {
      return (
        <div className="w-12 h-12 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className="w-12 h-12 rounded-xl bg-[#F5F3FF] text-[#5B46F6] flex items-center justify-center shrink-0">
        <BookOpen className="w-5 h-5" />
      </div>
    );
  };

  return (
    <main className="careerfit-wave-bg">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-12 pb-12">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5B46F6] mb-2">
            CareerFit Resources
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.08] text-balance">
            Writing that actually helps
          </h1>
          <p className="mt-3 text-base text-[#4B5563] leading-relaxed">
            5 guides on ATS screening, resume structure, cover letters, and the Indian job market.
            No fluff, no filler — practical rules backed by parser behavior.
          </p>
        </div>

        {/* 5 Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ARTICLES.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedArticle(article)}
              className="text-left bg-white border border-[#E5E7EB] hover:border-[#5B46F6]/45 rounded-2xl p-6 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-start gap-3.5 mb-4">
                  {renderIconBox(article.icon)}
                  <div className="text-xs text-[#6B7280] pt-1">
                    <span className="font-semibold text-[#5B46F6]">{article.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{article.date}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{article.readTime}</span>
                  </div>
                </div>

                <h2 className="font-display text-base font-bold text-[#111827] leading-snug">
                  {article.title}
                </h2>
                <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">{article.excerpt}</p>
              </div>

              <span className="mt-5 text-xs font-semibold text-[#5B46F6] inline-flex items-center gap-1">
                Read guide <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-10 bg-gradient-to-r from-[#F9FAFB] to-[#F5F3FF]/60 border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Reading is step one of two
            </h2>
            <p className="text-xs text-[#4B5563] mt-1">
              Paste your resume and a real job posting — we&apos;ll show what&apos;s missing in under
              30 seconds. 2 free runs, no card.
            </p>
          </div>
          <button
            type="button"
            onClick={onEnterWorkspace}
            className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg inline-flex items-center gap-2 shrink-0"
          >
            Check my resume <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#E5E7EB] rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#6B7280]">
                  <span className="font-semibold text-[#5B46F6]">{selectedArticle.category}</span>
                  {' · '}
                  {selectedArticle.date}
                  {' · '}
                  {selectedArticle.readTime}
                </p>
                <h3 className="font-display text-lg font-bold text-[#111827] mt-1">
                  {selectedArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="Close guide"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <p className="text-sm text-[#4B5563] leading-relaxed">{selectedArticle.excerpt}</p>
              {selectedArticle.sections.map((sec) => (
                <div key={sec.heading} className="space-y-1.5">
                  <h4 className="font-display text-sm font-bold text-[#111827]">{sec.heading}</h4>
                  <p className="text-sm text-[#374151] leading-relaxed">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-[#E5E7EB] bg-[#F9FAFB] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#6B7280]">
                Ready to test your own resume against a job?
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  onEnterWorkspace();
                }}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#5B46F6] hover:bg-[#4935E2] rounded-lg"
              >
                Run Free Fit Check →
              </button>
            </div>
          </div>
        </div>
      )}

      <PublicFooter onNavigate={onNavigate} onEnterWorkspace={onEnterWorkspace} />
    </main>
  );
};
