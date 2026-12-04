import type { ResumeData } from '../types/careerfit';

export interface LocalAtsCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface LocalAtsReport {
  overallScore: number;
  sectionCompleteness: number;
  readabilityScore: number;
  formattingSafetyScore: number;
  checks: LocalAtsCheck[];
}

const STRONG_ACTION_VERBS = new Set([
  'architected',
  'automated',
  'built',
  'created',
  'cut',
  'designed',
  'developed',
  'engineered',
  'established',
  'implemented',
  'improved',
  'increased',
  'launched',
  'led',
  'mentored',
  'migrated',
  'optimized',
  'owned',
  'reduced',
  'refactored',
  'shipped',
  'streamlined',
  'tested',
]);

function safeStr(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

function safeStrArray(val: unknown): string[] {
  return Array.isArray(val) ? val.filter((item): item is string => typeof item === 'string') : [];
}

export function resumeToPlainText(resume: ResumeData): string {
  const lines: string[] = [];
  const p = resume?.personalInfo ?? {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    githubOrPortfolio: '',
  };
  if (safeStr(p.fullName)) lines.push(safeStr(p.fullName));
  if (safeStr(p.headline)) lines.push(safeStr(p.headline));
  lines.push(
    [p.email, p.phone, p.location, p.linkedin, p.githubOrPortfolio]
      .map(safeStr)
      .filter(Boolean)
      .join(' | ')
  );

  const sectionOrder = Array.isArray(resume?.sectionOrder)
    ? resume.sectionOrder
    : ['summary', 'experience', 'projects', 'education', 'skills'];
  const summary = safeStr(resume?.summary);
  const experience = Array.isArray(resume?.experience) ? resume.experience : [];
  const projects = Array.isArray(resume?.projects) ? resume.projects : [];
  const education = Array.isArray(resume?.education) ? resume.education : [];
  const skills = safeStrArray(resume?.skills);

  for (const section of sectionOrder) {
    if (section === 'summary' && summary.trim()) {
      lines.push('\nSUMMARY');
      lines.push(summary.trim());
    }
    if (section === 'experience' && experience.length > 0) {
      lines.push(`\n${resume.persona === 'fresher' ? 'INTERNSHIPS & EXPERIENCE' : 'EXPERIENCE'}`);
      for (const exp of experience) {
        if (!exp) continue;
        lines.push(
          `${safeStr(exp.role)} — ${safeStr(exp.company)} (${safeStr(exp.duration)}) ${safeStr(exp.location)}`
        );
        for (const b of safeStrArray(exp.bullets)) {
          if (b.trim()) lines.push(`- ${b.trim()}`);
        }
      }
    }
    if (section === 'projects' && projects.length > 0) {
      lines.push('\nPROJECTS');
      for (const proj of projects) {
        if (!proj) continue;
        lines.push(`${safeStr(proj.name)} [${safeStr(proj.techStack)}] ${safeStr(proj.link)}`);
        for (const b of safeStrArray(proj.bullets)) {
          if (b.trim()) lines.push(`- ${b.trim()}`);
        }
      }
    }
    if (section === 'education' && education.length > 0) {
      lines.push('\nEDUCATION');
      for (const edu of education) {
        if (!edu) continue;
        lines.push(
          `${safeStr(edu.degree)} — ${safeStr(edu.institution)} (${safeStr(edu.year)}) ${safeStr(edu.score)}`
        );
      }
    }
    if (section === 'skills' && skills.length > 0) {
      lines.push('\nSKILLS');
      lines.push(skills.join(', '));
    }
  }

  return lines.join('\n').trim();
}

export function evaluateLocalAts(resume: ResumeData): LocalAtsReport {
  const p = resume?.personalInfo ?? {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    githubOrPortfolio: '',
  };
  const summary = safeStr(resume?.summary);
  const experience = Array.isArray(resume?.experience) ? resume.experience : [];
  const projects = Array.isArray(resume?.projects) ? resume.projects : [];
  const education = Array.isArray(resume?.education) ? resume.education : [];
  const skills = safeStrArray(resume?.skills);

  const hasContact = Boolean(
    safeStr(p.fullName).trim() && safeStr(p.email).trim() && safeStr(p.phone).trim()
  );
  const hasSummary = summary.trim().length >= 40;
  const hasExperienceOrProjects = experience.length > 0 || projects.length > 0;
  const hasEducation = education.length > 0;
  const hasSkills = skills.length >= 5;

  const completenessItems = [
    hasContact,
    hasSummary,
    hasExperienceOrProjects,
    hasEducation,
    hasSkills,
  ];
  const sectionCompleteness = Math.round(
    (completenessItems.filter(Boolean).length / completenessItems.length) * 100
  );

  const allBullets = [
    ...experience.flatMap((e) => safeStrArray(e?.bullets)),
    ...projects.flatMap((pr) => safeStrArray(pr?.bullets)),
  ]
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  let verbCount = 0;
  let quantifiedCount = 0;
  let longBulletCount = 0;

  for (const bullet of allBullets) {
    const firstWord = bullet.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || '';
    if (STRONG_ACTION_VERBS.has(firstWord)) verbCount += 1;
    if (/\d+%|\d+[kKmMbB+]|\d+x|\$\d+|₹\d+|\b\d+\b/.test(bullet)) quantifiedCount += 1;
    if (bullet.length > 190) longBulletCount += 1;
  }

  const verbRatio = allBullets.length ? verbCount / allBullets.length : 0;
  const quantRatio = allBullets.length ? quantifiedCount / allBullets.length : 0;
  const longPenalty = allBullets.length ? (longBulletCount / allBullets.length) * 20 : 0;

  const readabilityScore = Math.max(
    35,
    Math.min(100, Math.round(50 + verbRatio * 28 + quantRatio * 22 - longPenalty))
  );

  const plainText = resumeToPlainText(resume);
  const hasTableSyntax = /\|.*\|.*\|/.test(plainText);
  const hasUnicodeDecor = /[\u{1F300}-\u{1FAFF}★☆✓✔•●]/u.test(plainText);
  const missingDates = experience.some((e) => !safeStr(e?.duration).trim());

  let formattingSafetyScore = 98;
  if (hasTableSyntax) formattingSafetyScore -= 14;
  if (hasUnicodeDecor) formattingSafetyScore -= 10;
  if (missingDates) formattingSafetyScore -= 8;
  formattingSafetyScore = Math.max(50, formattingSafetyScore);

  const overallScore = Math.round(
    sectionCompleteness * 0.35 + readabilityScore * 0.35 + formattingSafetyScore * 0.3
  );

  const checks: LocalAtsCheck[] = [
    {
      label: 'Contact header complete',
      passed: hasContact,
      detail: hasContact
        ? 'Name, email, and phone detected in parseable text.'
        : 'Add full name, email, and phone number.',
    },
    {
      label: 'Action-verb bullet openings',
      passed: verbRatio >= 0.6,
      detail: `${verbCount} of ${allBullets.length || 0} bullets lead with strong action verbs.`,
    },
    {
      label: 'Quantified outcomes present',
      passed: quantifiedCount >= 2,
      detail:
        quantifiedCount >= 2
          ? `${quantifiedCount} bullets include measurable numbers or scale.`
          : 'Add real metrics (latency, users, hours saved, or score) to at least 2 bullets.',
    },
    {
      label: 'Single-column ATS layout',
      passed: !hasTableSyntax && !hasUnicodeDecor,
      detail:
        !hasTableSyntax && !hasUnicodeDecor
          ? 'No tables, text boxes, or decorative symbols detected.'
          : 'Avoid pipe tables or emojis that confuse older ATS parsers.',
    },
    {
      label: 'Core skills density',
      passed: hasSkills,
      detail: `${skills.length} skills listed (target 8–14 crisp keywords).`,
    },
  ];

  return {
    overallScore,
    sectionCompleteness,
    readabilityScore,
    formattingSafetyScore,
    checks,
  };
}
