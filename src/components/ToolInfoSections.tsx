import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileSearch,
  FileText,
  FileUp,
  Gauge,
  Layers,
  Lock,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  Wand2,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { PublicRoute, TemplateId } from '../types/careerfit';
import { PublicFooter } from './PublicFooter';

export type ToolInfoVariant = 'builder' | 'optimizer' | 'ats-score' | 'jd-match';

interface WorkflowStep {
  step: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  progressWidth: string;
}

interface ToolInfoConfig {
  summaryText: string;
  trustPoints: string[];
  workflowTitle: string;
  workflowSubtitle: string;
  workflowAccent: {
    badgeBg: string;
    badgeText: string;
    iconBg: string;
    iconText: string;
    barFill: string;
    hoverBorder: string;
  };
  workflowSteps: WorkflowStep[];
  benefits: { icon: LucideIcon; title: string; desc: string }[];
  howToTitle: string;
  howToSteps: string[];
  previewTitle: string;
  previewScore: string;
  previewPercent: number;
  previewChecks: { text: string; warn?: boolean }[];
  faqTitle: string;
  faqs: { q: string; a: string }[];
  guidesTitle: string;
  guides: { tag: string; title: string; desc: string; accent: string }[];
  ratingVotes: string;
  ratingVotesAfter: string;
}

const SHARED_GUIDES = [
  {
    tag: 'Early Career Guide',
    title: 'Resume Format That Passes ATS Filters',
    desc: 'Learn how to structure projects, internships, and skills when you have limited full-time experience.',
    accent: 'from-[#F5F3FF] to-[#EEF2FF]',
  },
  {
    tag: 'ATS Optimization',
    title: '10 Formatting Mistakes That Break ATS Parsers',
    desc: 'Why multi-column tables, icons, and text boxes can hide your best experience from recruiters.',
    accent: 'from-[#EFF6FF] to-[#DBEAFE]',
  },
  {
    tag: 'Job Seekers',
    title: 'How to Match Job Description Keywords Naturally',
    desc: 'Step-by-step method to boost your resume match score without keyword stuffing.',
    accent: 'from-[#ECFDF5] to-[#D1FAE5]',
  },
  {
    tag: 'Action Verbs',
    title: '120+ Strong Action Verbs & Impact Metrics',
    desc: 'Turn passive job duties into measurable bullet points that recruiters notice immediately.',
    accent: 'from-[#FFFBEB] to-[#FEF3C7]',
  },
  {
    tag: 'Recruiters & Teams',
    title: 'Standardizing Candidate Resumes for Hiring Teams',
    desc: 'How talent teams evaluate CVs faster with consistent skill and role benchmarks.',
    accent: 'from-[#F5F3FF] to-[#E0E7FF]',
  },
  {
    tag: 'Templates',
    title: 'PDF vs. Word: Which File Format Is Best for ATS?',
    desc: 'Understand when to submit a text-based PDF versus a Word document for online portals.',
    accent: 'from-[#FEF2F2] to-[#FCE7F3]',
  },
];

const TOOL_INFO_MAP: Record<ToolInfoVariant, ToolInfoConfig> = {
  builder: {
    summaryText:
      'Build an ATS-safe, single-column resume online in minutes. Switch effortlessly between Fresher and Professional modes, polish bullets with AI Magic, monitor your live ATS score while typing, and download clean A4 PDF or Word exports.',
    trustPoints: [
      'Live A4 split-screen ATS preview',
      'Fresher & Professional layout modes',
      'Free single-column PDF & Word exports',
    ],
    workflowTitle: 'How AI Builder works',
    workflowSubtitle: 'Four steps. Pick your stage, structure sections, polish honestly, and export A4 PDF.',
    workflowAccent: {
      badgeBg: 'bg-[#EFF6FF]',
      badgeText: 'text-[#0A2A66]',
      iconBg: 'bg-[#DBEAFE]',
      iconText: 'text-[#2563EB]',
      barFill: 'bg-[#5B92FF]',
      hoverBorder: 'hover:border-[#5B92FF]',
    },
    workflowSteps: [
      {
        step: '1',
        title: 'Choose career stage',
        desc: 'Select Fresher or Professional mode and pick from 4 single-column ATS templates.',
        icon: SlidersHorizontal,
        progressWidth: 'w-1/4',
      },
      {
        step: '2',
        title: 'Structure your sections',
        desc: 'Fill Summary, Experience, Projects, Education, and Skills—or reorder sections anytime.',
        icon: Layers,
        progressWidth: 'w-2/4',
      },
      {
        step: '3',
        title: 'Polish with AI Magic',
        desc: 'Refine weak bullet phrasing into clear STAR statements while watching your live ATS score.',
        icon: Wand2,
        progressWidth: 'w-3/4',
      },
      {
        step: '4',
        title: 'Export ATS PDF or Word',
        desc: 'Preview your live A4 page and download a parser-safe PDF or editable Word document.',
        icon: Download,
        progressWidth: 'w-full',
      },
    ],
    benefits: [
      {
        icon: Layers,
        title: 'Strict Single-Column ATS Structure',
        desc: 'Every template enforces clean linear reading order with zero sidebars or nested tables so enterprise parsers read every section accurately.',
      },
      {
        icon: Wand2,
        title: 'Inline AI Magic Bullet Polish',
        desc: 'Refine weak experience or project descriptions into crisp STAR statements without inventing fake metrics or fabricated numbers.',
      },
      {
        icon: Gauge,
        title: 'Real-Time Live ATS Meter',
        desc: 'Watch section completeness, bullet readability, and parser safety update automatically on every edit.',
      },
      {
        icon: Sparkles,
        title: '4 Recruiter-Approved Templates',
        desc: 'Switch instantly between Classic ATS, Modern Tech, Minimal Clean, and 1-Page Campus without retyping a single line.',
      },
      {
        icon: FileText,
        title: 'Reorder Sections for Your Stage',
        desc: 'Move Education and Projects up front for campus placements, or lead with Work Experience for mid-to-senior roles.',
      },
      {
        icon: Lock,
        title: 'Private Browser Autosave',
        desc: 'Your resume drafts save automatically inside your browser session and can be cleared anytime in one click.',
      },
    ],
    howToTitle: 'How to Build an ATS-Safe Resume Online',
    howToSteps: [
      'Choose Fresher or Professional mode inside AI Builder to set your ideal section order.',
      'Fill in Personal Info, Summary, Experience, Projects, Education, and verified Skills.',
      'Click AI Magic on any bullet to sharpen action verbs and surface real metric prompts.',
      'Pick your preferred ATS template and click Export Free PDF or Word (.docx).',
    ],
    previewTitle: 'AI Builder Live Status',
    previewScore: '94 / 100',
    previewPercent: 94,
    previewChecks: [
      { text: 'Single-column A4 reading order verified' },
      { text: 'Standard ATS headings ordered cleanly' },
      { text: 'Action verbs & real scope quantified' },
      { text: 'Ready for instant PDF & Word export' },
    ],
    faqTitle: 'FAQs About AI Builder',
    faqs: [
      {
        q: 'Are resumes created in AI Builder truly ATS-compatible?',
        a: 'Yes. All four templates use single-column HTML/print typography with standard headings, clean spacing, and zero multi-column traps that scramble Workday or Greenhouse parsers.',
      },
      {
        q: 'What is the difference between Fresher and Professional mode?',
        a: 'Fresher mode puts Education and Projects first with the 1-Page Campus template, while Professional mode prioritizes Work Experience and production metrics.',
      },
      {
        q: 'Does AI Magic invent fake percentages on my resume?',
        a: 'Never. AI Magic improves action verbs and phrasing from your real text and asks you to enter real numbers whenever quantitative impact is missing.',
      },
      {
        q: 'Can I export both PDF and Word formats?',
        a: 'Yes. Public visitors can download free ATS PDFs right away, and workspace members can export both watermark-free PDFs and editable Word documents.',
      },
      {
        q: 'Are my resume edits saved automatically?',
        a: 'Yes. Edits autosave locally in your browser so you never lose progress between tabs or refreshes.',
      },
    ],
    guidesTitle: 'ATS Resume & Career Guides',
    guides: SHARED_GUIDES,
    ratingVotes: '4.9 / 5 (11,420 votes)',
    ratingVotesAfter: '4.9 / 5 (11,421 votes) — Thank you!',
  },
  optimizer: {
    summaryText:
      'Transform any uploaded PDF, Word, or image resume into a structured, ATS-ready document in seconds. AI ATS Resume Optimizer extracts your experience, rewrites bullets using honest STAR structure, and prioritizes verified skills for your target role.',
    trustPoints: [
      'Supports PDF, Word (.doc/.docx) & Images',
      'Honest STAR bullet upgrades — zero fake stats',
      'One-click send to AI Builder for editing',
    ],
    workflowTitle: 'How AI Optimizer works',
    workflowSubtitle: 'Four steps. One resume scan, honest STAR upgrades, score delta, and clean export.',
    workflowAccent: {
      badgeBg: 'bg-[#F5F3FF]',
      badgeText: 'text-[#47236D]',
      iconBg: 'bg-[#EDE9FE]',
      iconText: 'text-[#7C3AED]',
      barFill: 'bg-[#8C5BFF]',
      hoverBorder: 'hover:border-[#8C5BFF]',
    },
    workflowSteps: [
      {
        step: '1',
        title: 'Upload one resume',
        desc: 'Drop a PDF, Word file, or resume image—or paste plain text—while keeping contacts private.',
        icon: FileUp,
        progressWidth: 'w-1/4',
      },
      {
        step: '2',
        title: 'Target a role (optional)',
        desc: 'Paste a job description so AI Optimizer aligns wording and verified technical skills.',
        icon: Target,
        progressWidth: 'w-2/4',
      },
      {
        step: '3',
        title: 'Review STAR upgrades',
        desc: 'Inspect side-by-side before/after bullet rewrites, metric prompts, and ATS score delta.',
        icon: Sparkles,
        progressWidth: 'w-3/4',
      },
      {
        step: '4',
        title: 'Download or edit live',
        desc: 'Export the restructured single-column ATS PDF or open directly inside AI Builder.',
        icon: Download,
        progressWidth: 'w-full',
      },
    ],
    benefits: [
      {
        icon: Zap,
        title: 'Multi-Format Resume Extraction',
        desc: 'Upload a single PDF, Word document, or clear resume image—or switch to Text mode—to restructure messy layouts automatically.',
      },
      {
        icon: Sparkles,
        title: 'Honest Before & After STAR Rewrites',
        desc: 'Review side-by-side bullet upgrades showing clearer scope, stronger verbs, and prompts for real metrics you can verify.',
      },
      {
        icon: Target,
        title: 'Optional Target Job Tailoring',
        desc: 'Paste a job description below the scanner box to align phrasing and surface verified technical skills recruiters scan for.',
      },
      {
        icon: FileCheck2,
        title: 'Before & After ATS Score Delta',
        desc: 'See your estimated ATS readiness score before optimization alongside your upgraded score once restructured.',
      },
      {
        icon: FileSearch,
        title: 'Clean Template Switching',
        desc: 'Preview your newly optimized resume across Classic ATS, Modern Tech, Minimal Clean, and 1-Page Campus layouts.',
      },
      {
        icon: Lock,
        title: 'Privacy Masking Before AI Calls',
        desc: 'Personal email and phone identifiers are automatically masked prior to optimization and restored locally for your download.',
      },
    ],
    howToTitle: 'How to Optimize Your Resume with AI',
    howToSteps: [
      'Drop one resume (PDF, Word, or image) into the AI Optimizer box above or switch to Text mode.',
      'Optionally paste a target job description to prioritize relevant verified skills.',
      'Compare your Before vs. After STAR bullet improvements and score boost.',
      'Download the clean ATS PDF or click Edit in Builder to customize further.',
    ],
    previewTitle: 'AI Optimization Summary',
    previewScore: '64 → 91',
    previewPercent: 91,
    previewChecks: [
      { text: 'Extracted experience into single-column ATS layout' },
      { text: 'Upgraded 5 bullets to crisp STAR structure' },
      { text: 'Deduplicated & ordered verified skills' },
      { text: 'Add real scale metric on 1 bullet', warn: true },
    ],
    faqTitle: 'FAQs About AI ATS Resume Optimizer',
    faqs: [
      {
        q: 'Which resume file formats can I upload to AI Optimizer?',
        a: 'You can upload one PDF (.pdf), Word document (.doc or .docx), or resume image (.png, .jpg, .jpeg, .webp) at a time, or paste plain text directly.',
      },
      {
        q: 'Will AI Optimizer fabricate skills or achievements I do not have?',
        a: 'No. Our optimizer strictly preserves your real employers, degrees, projects, and skills, flagging any missing quantitative metrics for you to confirm.',
      },
      {
        q: 'Can I edit the optimized resume afterward?',
        a: 'Yes. Click Edit in Builder after optimization to load the structured draft directly into AI Builder for manual fine-tuning and export.',
      },
      {
        q: 'Why can I only upload one resume at a time?',
        a: 'Scanning one resume per run ensures accurate section parsing, strict PII privacy masking, and clear error feedback without mixing candidate files.',
      },
      {
        q: 'Is my contact information sent to external models?',
        a: 'Email and phone fields are masked locally before optimization and restored cleanly on your client preview.',
      },
    ],
    guidesTitle: 'ATS Resume & Career Guides',
    guides: SHARED_GUIDES,
    ratingVotes: '4.8 / 5 (9,840 votes)',
    ratingVotesAfter: '4.8 / 5 (9,841 votes) — Thank you!',
  },
  'ats-score': {
    summaryText:
      'Scan your resume online for free in seconds. Our AI ATS Resume Score audits your formatting, timeline dates, section structure, action verbs, and measurable impact so graduates, experienced job seekers, and recruiters get honest, actionable feedback.',
    trustPoints: [
      'Instant ATS compatibility score (0–100)',
      'Supports PDF, Word & Image resumes',
      'Privacy-first — one resume scanned at a time',
    ],
    workflowTitle: 'How AI ATS Score works',
    workflowSubtitle: 'Four steps. Scan one resume, audit 5 ATS dimensions, review top fixes, and improve fast.',
    workflowAccent: {
      badgeBg: 'bg-[#ECFDF5]',
      badgeText: 'text-[#0C4E32]',
      iconBg: 'bg-[#D1FAE5]',
      iconText: 'text-[#059669]',
      barFill: 'bg-[#0BA360]',
      hoverBorder: 'hover:border-[#0BA360]',
    },
    workflowSteps: [
      {
        step: '1',
        title: 'Drop your resume',
        desc: 'Scan one PDF, Word document, or clear image—or paste text—for instant ATS parsing.',
        icon: FileSearch,
        progressWidth: 'w-1/4',
      },
      {
        step: '2',
        title: 'Multi-aspect ATS parse',
        desc: 'Audits keyword depth, employment timelines, section headers, measurable impact, and parser traps.',
        icon: ClipboardCheck,
        progressWidth: 'w-2/4',
      },
      {
        step: '3',
        title: 'Audit 0–100 score',
        desc: 'Check section completeness, action verbs, measurable impact, and prioritized tips to push above 90.',
        icon: Gauge,
        progressWidth: 'w-3/4',
      },
      {
        step: '4',
        title: 'Fix & export clean PDF',
        desc: 'Apply the prioritized recommendations in AI Builder and download an ATS-safe resume.',
        icon: Rocket,
        progressWidth: 'w-full',
      },
    ],
    benefits: [
      {
        icon: Zap,
        title: 'Instant ATS Score Without Signup',
        desc: 'Upload your resume and view your ATS readiness score immediately—no mandatory account creation or paywall blocking your results.',
      },
      {
        icon: Target,
        title: 'Multi-Perspective Scoring Dashboard',
        desc: 'Evaluates Keywords, Formatting, Experience Dates, Measurable Impact, and Contact Essentials in one clear breakdown.',
      },
      {
        icon: FileSearch,
        title: 'Section & Formatting Audit',
        desc: 'Verify essential resume sections (Summary, Skills, Experience, Projects, Education) and catch layout issues that break ATS parsers.',
      },
      {
        icon: Sparkles,
        title: 'Tailored for Early-Career & Experienced Pros',
        desc: 'Whether you highlight academic projects and internships or production leadership metrics, our scoring rules verify real evidence.',
      },
      {
        icon: Users,
        title: 'Recruiter & Team Screening Mode',
        desc: 'Corporate recruiters and hiring teams can quickly benchmark candidate CVs against standardized role criteria in seconds.',
      },
      {
        icon: Lock,
        title: 'Privacy-First Session Processing',
        desc: 'Your personal contact details and work history stay private—resumes are masked before scanning and never stored externally.',
      },
    ],
    howToTitle: 'How to Check Your ATS Resume Score Online',
    howToSteps: [
      'Click the scanner circle or drag and drop one resume (.PDF, .DOC, .DOCX, .PNG, .JPG) into the box above.',
      'Our multi-perspective AI audits experience dates, formatting structure, headers, and measurable impact.',
      'Review your 0–100 ATS score dashboard, priority gaps, and concrete Before/After improvement examples.',
      'Apply the suggested fixes or export a clean ATS-friendly PDF in AI Builder.',
    ],
    previewTitle: 'ATS Compatibility Report',
    previewScore: '88 / 100',
    previewPercent: 88,
    previewChecks: [
      { text: 'Contact & LinkedIn detected' },
      { text: 'Standard section headings found' },
      { text: 'Measurable impact metrics included' },
      { text: 'Attach Month/Year dates & metrics', warn: true },
    ],
    faqTitle: 'FAQs About AI ATS Resume Score',
    faqs: [
      {
        q: 'What is a good ATS resume score?',
        a: 'An ATS score of 80 or higher is considered strong. It means your resume uses clean, readable structure, standard section titles, measurable achievements, and complete employment date ranges.',
      },
      {
        q: 'Can graduates and first-time applicants use this ATS checker with no work experience?',
        a: 'Yes! Students and graduates can upload resumes featuring academic projects, internships, certifications, and technical skills to check ATS readiness before applying.',
      },
      {
        q: 'Which file types are supported for scanning?',
        a: 'You can scan PDF (.pdf), Word (.doc, .docx), image resumes (.png, .jpg, .jpeg, .webp), or plain text—one resume at a time for maximum accuracy.',
      },
      {
        q: 'Is my uploaded resume kept private and secure?',
        a: 'Yes. Personal email and phone fields are masked locally before analysis and your resume is never saved to external databases.',
      },
      {
        q: 'How can I improve a low ATS score quickly?',
        a: 'Use standard headings (Experience, Skills, Education, Projects), add Month Year – Month Year employment dates, add numbers and metrics to bullet points, and stick to a clean single-column layout.',
      },
    ],
    guidesTitle: 'ATS Resume & Career Guides',
    guides: SHARED_GUIDES,
    ratingVotes: '4.8 / 5 (14,280 votes)',
    ratingVotesAfter: '4.8 / 5 (14,281 votes) — Thank you!',
  },
  'jd-match': {
    summaryText:
      'Compare your resume against any real job posting before you apply. AI Job Fit scores overall role compatibility, highlights matched and missing keywords, flags eligibility blockers, and links skill gaps directly to MicroRoadMap learning guides.',
    trustPoints: [
      'Honest Fit Score & Role Verdict',
      'Matched vs. Missing JD Keyword Breakdown',
      'Direct MicroRoadMap learning links for gaps',
    ],
    workflowTitle: 'How AI Job Fit works',
    workflowSubtitle: 'Four steps. One resume, one job posting, clear fit verdict, and targeted skill growth.',
    workflowAccent: {
      badgeBg: 'bg-[#FFF7ED]',
      badgeText: 'text-[#6B2D13]',
      iconBg: 'bg-[#FFEDD5]',
      iconText: 'text-[#EA580C]',
      barFill: 'bg-[#F98B3B]',
      hoverBorder: 'hover:border-[#F98B3B]',
    },
    workflowSteps: [
      {
        step: '1',
        title: 'Add your resume',
        desc: 'Drop one PDF, Word, or image resume—or switch to Text mode—to extract verified skills.',
        icon: FileUp,
        progressWidth: 'w-1/4',
      },
      {
        step: '2',
        title: 'Add the job posting',
        desc: 'Upload or paste the target job description so AI Job Fit maps required & bonus criteria.',
        icon: Target,
        progressWidth: 'w-2/4',
      },
      {
        step: '3',
        title: 'Review fit & gaps',
        desc: 'Inspect your Fit Verdict, matched vs. missing keywords, and eligibility red-flag checks.',
        icon: FileCheck2,
        progressWidth: 'w-3/4',
      },
      {
        step: '4',
        title: 'Tailor or upskill fast',
        desc: 'Tailor bullets in AI Optimizer or click linked MicroRoadMap guides to close missing skills.',
        icon: Rocket,
        progressWidth: 'w-full',
      },
    ],
    benefits: [
      {
        icon: Target,
        title: 'Clear Apply Verdict Before Tailoring',
        desc: 'Know instantly whether the role is a Strong Fit, Tailor First, or Stretch Role based on real evidence in your resume.',
      },
      {
        icon: FileSearch,
        title: 'Must-Have vs. Good-to-Have Gaps',
        desc: 'Separate critical missing technical requirements from optional bonus skills so you prioritize fixes that actually move interviews.',
      },
      {
        icon: Zap,
        title: 'Upload Resume & Job Description Files',
        desc: 'Drop a PDF, Word, or image file in either box or switch directly to Text mode to paste postings quickly.',
      },
      {
        icon: Sparkles,
        title: 'Eligibility & Red-Flag Detection',
        desc: 'Catch hidden mismatches like strict years-of-experience thresholds, mandatory certifications, or location constraints early.',
      },
      {
        icon: FileCheck2,
        title: 'Actionable 3-Step Pre-Apply Plan',
        desc: 'Get concrete next actions tailored to your career stage before clicking submit on any portal.',
      },
      {
        icon: Lock,
        title: 'Automatic Contact Privacy Masking',
        desc: 'Email addresses and phone numbers are stripped out automatically before AI job-fit comparison runs.',
      },
    ],
    howToTitle: 'How to Check Your AI Job Fit Score',
    howToSteps: [
      'Drop one resume (PDF, Word, or image) into the left Upload Your Resume box or switch to Text mode.',
      'Upload or paste the target job description in the right Upload Job Description box.',
      'Click Run AI Job Fit Analysis to calculate your fit score, verdict, and keyword coverage.',
      'Close verified gaps in AI Optimizer or learn missing skills via MicroRoadMap links.',
    ],
    previewTitle: 'AI Job Fit Report',
    previewScore: '89 / 100',
    previewPercent: 89,
    previewChecks: [
      { text: 'Strong Fit verdict · 11 of 13 JD keywords matched' },
      { text: 'Core backend & cloud stack verified' },
      { text: 'No eligibility red flags detected' },
      { text: 'Review 2 missing skills on MicroRoadMap', warn: true },
    ],
    faqTitle: 'FAQs About AI Job Fit',
    faqs: [
      {
        q: 'How does AI Job Fit calculate my match percentage?',
        a: 'It compares required and preferred skills, role scope, tools, and eligibility criteria from the job description against verified evidence in your resume.',
      },
      {
        q: 'What should I do if important keywords are missing?',
        a: 'If you already have hands-on experience with a listed skill, surface it truthfully in AI Optimizer. If it is genuinely new to you, use the linked MicroRoadMap guide to learn it.',
      },
      {
        q: 'Can I upload screenshots or scanned PDFs of job descriptions or resumes?',
        a: 'Yes. Both boxes accept PDF, Word (.doc/.docx), and image (.png/.jpg/.jpeg/.webp) files one at a time, plus direct Text input.',
      },
      {
        q: 'Are email and phone numbers hidden during the analysis?',
        a: 'Yes. Personal contact identifiers are masked automatically before sending text for job-fit comparison.',
      },
      {
        q: 'What happens after I review my AI Job Fit verdict?',
        a: 'You can jump directly to AI Optimizer or AI Builder to tailor your bullets and export an updated ATS-friendly resume.',
      },
    ],
    guidesTitle: 'ATS Resume & Career Guides',
    guides: SHARED_GUIDES,
    ratingVotes: '4.8 / 5 (8,615 votes)',
    ratingVotesAfter: '4.8 / 5 (8,616 votes) — Thank you!',
  },
};

interface ToolInfoSectionsProps {
  variant: ToolInfoVariant;
  onNavigate?: (route: PublicRoute) => void;
  onEnterWorkspace?: (templatePref?: TemplateId) => void;
}

export const ToolInfoSections: React.FC<ToolInfoSectionsProps> = ({
  variant,
  onNavigate,
  onEnterWorkspace,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [voted, setVoted] = useState(false);

  const config = TOOL_INFO_MAP[variant];
  const safeNavigate = onNavigate ?? (() => {});
  const safeEnterWorkspace = onEnterWorkspace ?? (() => {});

  return (
    <div className="w-full">
      {/* 1. Value Summary + 3 Trust Checkmarks */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6">
        <div className="mt-8 pb-7 border-b border-[#E5E7EB] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <p className="md:col-span-7 text-sm sm:text-base text-[#4B5563] leading-relaxed">
            {config.summaryText}
          </p>
          <ul className="md:col-span-5 space-y-2.5 text-sm font-medium text-[#111827]">
            {config.trustPoints.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. Enhanced 4-Step Tool Workflow Grid */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pt-10 pb-4">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            {config.workflowTitle}
          </h2>
          <p className="mt-2 text-sm text-[#6B7280]">{config.workflowSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {config.workflowSteps.map((item) => {
            const StepIcon = item.icon;
            return (
              <div
                key={item.step}
                className={`bg-white border border-[#E5E7EB] ${config.workflowAccent.hoverBorder} rounded-2xl p-6 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-sm`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div
                      className={`w-8 h-8 rounded-lg font-mono text-xs font-bold tabular-nums flex items-center justify-center ${config.workflowAccent.badgeBg} ${config.workflowAccent.badgeText}`}
                    >
                      {item.step}
                    </div>
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${config.workflowAccent.iconBg} ${config.workflowAccent.iconText}`}
                    >
                      <StepIcon className="w-4 h-4" />
                    </div>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#111827]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-5 h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${config.workflowAccent.barFill} ${item.progressWidth}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 2-Column 6-Item Benefits Grid */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {config.benefits.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] text-[#5B46F6] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#111827]">{item.title}</h2>
                  <p className="text-sm text-[#4B5563] mt-1 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. How-To Card with Preview Report */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8">
        <div className="bg-[#EEF2FF]/70 border border-[#5B46F6]/15 rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827]">
              {config.howToTitle}
            </h2>
            <ol className="space-y-3.5">
              {config.howToSteps.map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm text-[#111827]">
                  <span className="w-6 h-6 rounded-full bg-[#5B46F6] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#111827]">
                {config.previewTitle}
              </span>
              <span className="font-mono text-lg font-extrabold text-[#059669] tabular-nums">
                {config.previewScore}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#059669] rounded-full"
                style={{ width: `${config.previewPercent}%` }}
              />
            </div>
            <ul className="space-y-2 text-xs text-[#374151] pt-1">
              {config.previewChecks.map((chk) => (
                <li
                  key={chk.text}
                  className={`flex items-center gap-2 ${
                    chk.warn ? 'text-[#B45309] font-medium' : ''
                  }`}
                >
                  {chk.warn ? (
                    <FileCheck2 className="w-4 h-4 text-[#D97706] shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 text-[#059669] shrink-0" />
                  )}
                  {chk.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. FAQ Accordion */}
      <section className="max-w-[820px] mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] text-center mb-7">
          {config.faqTitle}
        </h2>
        <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
          {config.faqs.map((faq, idx) => {
            const open = openFaqIdx === idx;
            return (
              <div key={faq.q} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-4 text-left font-display text-sm sm:text-base font-bold text-[#111827]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#5B46F6] shrink-0 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && <p className="mt-2.5 text-sm text-[#4B5563] leading-relaxed">{faq.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. 6-Card ATS Resume & Career Guides */}
      <section className="max-w-[1140px] mx-auto px-4 sm:px-6 pb-12">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] text-center mb-7">
          {config.guidesTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {config.guides.map((guide) => (
            <button
              key={guide.title}
              type="button"
              onClick={() => safeNavigate('/resources')}
              className="text-left border border-[#E5E7EB] hover:border-[#5B46F6]/40 rounded-xl overflow-hidden bg-white transition-all hover:-translate-y-0.5"
            >
              <div className={`h-24 bg-gradient-to-br ${guide.accent} px-4 flex items-end pb-3`}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B46F6]">
                  {guide.tag}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-display text-sm font-bold text-[#111827]">{guide.title}</h3>
                <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">{guide.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. Interactive Rating Bar */}
      <section className="border-t border-[#E5E7EB] py-5 px-4 text-center text-sm font-semibold text-[#111827]">
        <span>Rate this tool:</span>
        <button
          type="button"
          onClick={() => setVoted(true)}
          aria-label="Rate this tool 5 stars"
          className="mx-2 text-[#F59E0B] tracking-widest text-base hover:scale-105 transition-transform"
        >
          ★★★★★
        </button>
        <span className="text-[#4B5563] font-medium">
          {voted ? config.ratingVotesAfter : config.ratingVotes}
        </span>
      </section>

      {/* 7. Uniform Public Footer */}
      <PublicFooter onNavigate={safeNavigate} onEnterWorkspace={() => safeEnterWorkspace()} />
    </div>
  );
};
