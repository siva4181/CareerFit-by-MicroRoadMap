import type { PersonaMode, ResumeData, TemplateId } from '../types/careerfit';

const CURRENT_YEAR = new Date().getFullYear();
const NEXT_YEAR = CURRENT_YEAR + 1;

export const FRESHER_SAMPLE_RESUME: ResumeData = {
  id: 'sample-fresher-1',
  title: `Campus SDE Resume (${CURRENT_YEAR} Grad)`,
  persona: 'fresher',
  templateId: 'one-page-campus',
  sectionOrder: ['summary', 'education', 'experience', 'projects', 'skills'],
  updatedAt: new Date().toISOString(),
  personalInfo: {
    fullName: 'Ananya Verma',
    headline: 'Final-Year B.Tech Computer Science · Full-Stack & Backend',
    email: 'ananya.verma@example.edu',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/ananya-verma-dev',
    githubOrPortfolio: 'github.com/ananya-verma',
  },
  summary:
    'Final-year Computer Science undergraduate with hands-on internship experience building React and Node.js web applications. Strong foundation in data structures, REST APIs, and PostgreSQL schema design.',
  experience: [
    {
      id: 'exp-f1',
      role: 'Software Engineering Intern',
      company: 'FinStack Labs',
      location: 'Remote',
      duration: `May ${CURRENT_YEAR} – Jul ${CURRENT_YEAR}`,
      bullets: [
        'Worked on the internal merchant dashboard using React and TypeScript.',
        'Built REST API endpoints in Node.js and Express to fetch invoice records from PostgreSQL.',
        'Fixed UI bugs and improved table filtering speed for support teams.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-f1',
      name: 'CampusPlacement Tracker',
      techStack: 'React, TypeScript, Express, PostgreSQL, Tailwind CSS',
      link: 'github.com/ananya-verma/placement-tracker',
      bullets: [
        'Created a full-stack web app for students to track interview rounds and company deadlines.',
        'Implemented JWT authentication and role-based views for students and placement coordinators.',
      ],
    },
    {
      id: 'proj-f2',
      name: 'QueryCache CLI & Benchmark',
      techStack: 'Node.js, Redis, Docker',
      link: 'github.com/ananya-verma/querycache',
      bullets: [
        'Built an LRU + Redis caching wrapper for repetitive SQL read queries.',
        'Tested cache hit behavior under simulated concurrent requests using k6.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-f1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'National Institute of Technology, Surathkal',
      year: `${CURRENT_YEAR - 3} – ${NEXT_YEAR}`,
      score: '8.74 CGPA',
    },
  ],
  skills: [
    'TypeScript',
    'JavaScript',
    'React',
    'Node.js',
    'Express',
    'PostgreSQL',
    'SQL',
    'Redis',
    'Git',
    'Docker',
    'Tailwind CSS',
    'REST APIs',
  ],
};

export const EMPLOYEE_SAMPLE_RESUME: ResumeData = {
  id: 'sample-employee-1',
  title: 'Backend / Full-Stack Engineer (3.5 Yrs)',
  persona: 'employee',
  templateId: 'modern-tech',
  sectionOrder: ['summary', 'experience', 'projects', 'skills', 'education'],
  updatedAt: new Date().toISOString(),
  personalInfo: {
    fullName: 'Rohan Kulkarni',
    headline: 'Software Engineer II · Distributed Systems & TypeScript APIs',
    email: 'rohan.kulkarni@example.com',
    phone: '+91 98201 11420',
    location: 'Pune, India',
    linkedin: 'linkedin.com/in/rohan-kulkarni-swe',
    githubOrPortfolio: 'github.com/rohankulkarni',
  },
  summary:
    'Software Engineer with 3.5 years of experience architecting high-throughput TypeScript and Go services, relational data pipelines, and React operational consoles in B2B SaaS environments.',
  experience: [
    {
      id: 'exp-e1',
      role: 'Software Engineer II',
      company: 'LedgerFlow Systems',
      location: 'Pune (Hybrid)',
      duration: `Aug ${CURRENT_YEAR - 2} – Present`,
      bullets: [
        'Owned billing reconciliation APIs processing 180K+ daily webhook events with 99.95% delivery reliability.',
        'Reduced PostgreSQL reporting query latency by 42% using composite indexing and read-replica routing.',
        'Mentored 2 junior engineers through code reviews, incident runbooks, and CI/CD test hardening.',
      ],
    },
    {
      id: 'exp-e2',
      role: 'Software Engineer I',
      company: 'CloudDock Solutions',
      location: 'Bengaluru',
      duration: `Jun ${CURRENT_YEAR - 3} – Jul ${CURRENT_YEAR - 2}`,
      bullets: [
        'Built customer onboarding workflows in React, TypeScript, and Node.js across 14 enterprise tenants.',
        'Automated deployment checks in GitHub Actions, cutting release rollback incidents by 30%.',
      ],
    },
  ],
  projects: [
    {
      id: 'proj-e1',
      name: 'RateGuard API Gateway Middleware',
      techStack: 'TypeScript, Cloudflare Workers, Redis',
      link: 'github.com/rohankulkarni/rateguard',
      bullets: [
        'Open-source sliding-window rate limiter supporting multi-region token buckets with sub-4ms overhead.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-e1',
      degree: 'B.E. in Information Technology',
      institution: 'Pune Institute of Computer Technology',
      year: `${CURRENT_YEAR - 7} – ${CURRENT_YEAR - 3}`,
      score: '9.02 CGPA',
    },
  ],
  skills: [
    'TypeScript',
    'Node.js',
    'Go',
    'React',
    'PostgreSQL',
    'Redis',
    'AWS',
    'Docker',
    'Kubernetes',
    'CI/CD',
    'REST & GraphQL',
    'System Design',
  ],
};

export const FRESHER_SAMPLE_JD = `Role: Associate Software Engineer (${CURRENT_YEAR} / ${NEXT_YEAR} Campus Grad)
Location: Bengaluru (Hybrid)
Requirements:
- Strong fundamentals in Data Structures, Algorithms, and Object-Oriented Programming.
- Hands-on project or internship experience with React, TypeScript, Node.js, and SQL/PostgreSQL.
- Familiarity with Git, REST API design, unit testing (Jest/Vitest), and CI/CD basics.
- Bonus: Exposure to Docker, Redis caching, or cloud deployment (AWS/Cloudflare).
- Clear written communication and ability to collaborate in Agile sprints.`;

export const EMPLOYEE_SAMPLE_JD = `Role: Senior Backend / Full-Stack Engineer (3–5 Years Experience)
Location: Bengaluru / Remote (India)
Requirements:
- 3+ years of production experience building scalable services in TypeScript/Node.js or Go.
- Deep expertise in PostgreSQL performance tuning, query optimization, and Redis caching.
- Proven experience owning CI/CD pipelines, observability (OpenTelemetry / Prometheus), and incident response.
- Experience building modern frontend consoles in React and TypeScript.
- Experience with AWS or Kubernetes in multi-tenant SaaS environments.
- Bonus: Kafka or SQS event-driven architecture and automated integration testing.`;

export function detectPersonaFromText(resumeText: string, jdText = ''): PersonaMode {
  const combined = `${resumeText}\n${jdText}`.toLowerCase();
  const fresherSignals = [
    'b.tech',
    'b.e.',
    'undergraduate',
    'final year',
    'final-year',
    'cgpa',
    'gpa',
    'intern',
    'internship',
    'campus',
    'fresher',
    String(CURRENT_YEAR),
    String(NEXT_YEAR),
    'semester',
  ];
  const employeeSignals = [
    '3+ years',
    '4+ years',
    '5+ years',
    'senior',
    'staff engineer',
    'tech lead',
    'software engineer ii',
    'sde-2',
    'sde ii',
    'production',
    'mentored',
    'enterprise tenants',
    'on-call',
  ];

  let fresherScore = 0;
  let employeeScore = 0;

  for (const term of fresherSignals) {
    if (combined.includes(term)) fresherScore += 1;
  }
  for (const term of employeeSignals) {
    if (combined.includes(term)) employeeScore += 1;
  }

  return employeeScore > fresherScore ? 'employee' : 'fresher';
}

export interface LandingDiffExample {
  id: 'fresher' | 'software' | 'data';
  label: string;
  roleTitle: string;
  scoreBefore: number;
  scoreAfter: number;
  beforeBullet: string;
  afterBullet: string;
  honestMetricPrompt: string;
  addedKeywords: string[];
  missingKeywords: string[];
}

export const LANDING_DIFF_EXAMPLES: LandingDiffExample[] = [
  {
    id: 'fresher',
    label: 'Fresher / Campus',
    roleTitle: `Associate Software Engineer · ${CURRENT_YEAR} Batch`,
    scoreBefore: 54,
    scoreAfter: 86,
    beforeBullet:
      'Worked on a React project for college placement tracking and helped make the backend APIs.',
    afterBullet:
      'Built a full-stack placement tracker in React, TypeScript, and Node.js with PostgreSQL role-based auth for students and coordinators.',
    honestMetricPrompt:
      'Prompted for real numbers: "How many students or mock listings used your tracker, and did it cut manual spreadsheet steps?"',
    addedKeywords: ['TypeScript', 'PostgreSQL', 'Role-based auth', 'REST APIs'],
    missingKeywords: ['Unit Testing (Vitest)', 'Docker'],
  },
  {
    id: 'software',
    label: 'Software / IT',
    roleTitle: 'Backend / Full-Stack Engineer · 3+ Yrs',
    scoreBefore: 61,
    scoreAfter: 91,
    beforeBullet:
      'Responsible for fixing slow database queries and maintaining billing APIs in Node.js.',
    afterBullet:
      'Optimized PostgreSQL billing reconciliation queries with composite indexing and read-replica routing, maintaining 99.95% webhook delivery across 180K+ daily events.',
    honestMetricPrompt:
      'Verified against existing resume: kept your real 180K+ events & 99.95% uptime; asked only for exact p95 latency drop.',
    addedKeywords: ['PostgreSQL Optimization', 'Read Replicas', 'Webhook Reliability'],
    missingKeywords: ['OpenTelemetry', 'Kubernetes'],
  },
  {
    id: 'data',
    label: 'Data Role',
    roleTitle: 'Data Analyst / BI Engineer',
    scoreBefore: 52,
    scoreAfter: 85,
    beforeBullet:
      'Made SQL reports and Power BI dashboards for the operations team every week.',
    afterBullet:
      'Automated weekly SQL cohort transformations and Power BI KPI dashboards for regional operations, replacing manual CSV merges across [N] business units.',
    honestMetricPrompt:
      'Never invents fake metrics: leaves [N] for you to enter your exact team count or hours saved per week.',
    addedKeywords: ['SQL Cohort Analysis', 'Power BI', 'KPI Automation'],
    missingKeywords: ['dbt', 'Python (Pandas)'],
  },
];

export interface TemplateMetadata {
  id: TemplateId;
  name: string;
  audience: string;
  summary: string;
  layoutNotes: string[];
  bestForPersona: PersonaMode;
}

export const RESUME_TEMPLATES: TemplateMetadata[] = [
  {
    id: 'classic-ats',
    name: 'Classic ATS',
    audience: 'Enterprise & Consulting',
    summary: 'Single-column serif/sans hierarchy built to parse cleanly in Workday, Greenhouse, and Taleo.',
    layoutNotes: ['Zero tables or text boxes', 'Standard section headings', 'High contrast black-on-white'],
    bestForPersona: 'employee',
  },
  {
    id: 'modern-tech',
    name: 'Modern Tech',
    audience: 'Product & Engineering',
    summary: 'Sharp typographic dividers with clear technical stack grouping and scannable impact bullets.',
    layoutNotes: ['Single-column ATS-safe grid', 'Tabular dates right-aligned', 'Clean skill line grouping'],
    bestForPersona: 'employee',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    audience: 'Design, PM & Operations',
    summary: 'Restrained whitespace and crisp editorial headings that highlight concise ownership statements.',
    layoutNotes: ['Generous breathing room', 'No decorative icons', 'Print-ready A4 margins'],
    bestForPersona: 'employee',
  },
  {
    id: 'one-page-campus',
    name: '1-Page Campus',
    audience: 'Freshers & Internships',
    summary: 'Prioritizes Education, CGPA, Internships, and Projects cleanly within one single A4 page.',
    layoutNotes: ['Education-first option', 'Compact project blocks', 'Fits 1 A4 page cleanly'],
    bestForPersona: 'fresher',
  },
];

export function getBlankTemplateResume(templateId: TemplateId, persona: PersonaMode): ResumeData {
  const base = persona === 'fresher' ? FRESHER_SAMPLE_RESUME : EMPLOYEE_SAMPLE_RESUME;
  return {
    ...base,
    id: `draft-${Date.now()}`,
    title: `${RESUME_TEMPLATES.find((t) => t.id === templateId)?.name ?? 'Resume'} Draft`,
    persona,
    templateId,
    updatedAt: new Date().toISOString(),
  };
}
