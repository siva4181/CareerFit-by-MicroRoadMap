import React from 'react';
import type { ResumeData } from '../types/careerfit';
import { sanitizeSafeHref } from '../lib/sanitize';

interface ResumeSheetPreviewProps {
  resume: ResumeData;
  compact?: boolean;
}

export const ResumeSheetPreview: React.FC<ResumeSheetPreviewProps> = React.memo(({ resume, compact = false }) => {
  const safeResume = resume || {};
  const personalInfo = safeResume.personalInfo || {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    githubOrPortfolio: '',
  };
  const summary = typeof safeResume.summary === 'string' ? safeResume.summary : '';
  const experience = Array.isArray(safeResume.experience) ? safeResume.experience : [];
  const projects = Array.isArray(safeResume.projects) ? safeResume.projects : [];
  const education = Array.isArray(safeResume.education) ? safeResume.education : [];
  const skills = Array.isArray(safeResume.skills) ? safeResume.skills : [];
  const templateId = safeResume.templateId || 'classic-ats';
  const sectionOrder =
    Array.isArray(safeResume.sectionOrder) && safeResume.sectionOrder.length > 0
      ? safeResume.sectionOrder
      : ['summary', 'experience', 'projects', 'education', 'skills'];
  const persona = safeResume.persona || 'fresher';

  const isModern = templateId === 'modern-tech';
  const isMinimal = templateId === 'minimal';
  const isCampus = templateId === 'one-page-campus';
  const isClassic = templateId === 'classic-ats';

  const contactItems = [
    personalInfo.email ? { label: personalInfo.email, href: `mailto:${personalInfo.email}` } : null,
    personalInfo.phone ? { label: personalInfo.phone, href: null } : null,
    personalInfo.location ? { label: personalInfo.location, href: null } : null,
    personalInfo.linkedin
      ? { label: personalInfo.linkedin, href: sanitizeSafeHref(personalInfo.linkedin) }
      : null,
    personalInfo.githubOrPortfolio
      ? { label: personalInfo.githubOrPortfolio, href: sanitizeSafeHref(personalInfo.githubOrPortfolio) }
      : null,
  ].filter(Boolean) as { label: string; href: string | null }[];

  const sectionHeadingClass = isModern
    ? 'text-[11px] font-bold tracking-[0.08em] uppercase text-[#5B46F6] border-b border-[#E5E7EB] pb-1 mb-2'
    : isMinimal
      ? 'text-[11px] font-semibold tracking-[0.06em] uppercase text-[#374151] mb-2'
      : 'text-[11px] font-bold tracking-[0.06em] uppercase text-[#111827] border-b border-[#111827]/20 pb-0.5 mb-2';

  const bodyFontSize = isCampus || compact ? 'text-[11px] leading-[1.42]' : 'text-[11.5px] leading-[1.48]';

  const renderSection = (key: string) => {
    switch (key) {
      case 'summary':
        if (typeof summary !== 'string' || !summary.trim()) return null;
        return (
          <section key="summary" className="mb-3.5">
            <h2 className={sectionHeadingClass}>
              {persona === 'fresher' ? 'Career Objective' : 'Professional Summary'}
            </h2>
            <p className={`${bodyFontSize} text-[#374151]`}>{summary}</p>
          </section>
        );

      case 'experience':
        if (!Array.isArray(experience) || experience.length === 0) return null;
        return (
          <section key="experience" className="mb-3.5">
            <h2 className={sectionHeadingClass}>
              {persona === 'fresher' ? 'Internships & Experience' : 'Experience'}
            </h2>
            <div className="space-y-2.5">
              {experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <div className="font-semibold text-[12px] text-[#111827]">
                      {exp.role || 'Role Title'}
                      {exp.company ? (
                        <span className="font-normal text-[#4B5563]"> · {exp.company}</span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-[#6B7280] tabular-nums shrink-0">
                      {[exp.location, exp.duration].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-1 space-y-1 pl-4 list-disc marker:text-[#6B7280]">
                      {Array.isArray(exp.bullets) &&
                        exp.bullets
                          .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
                        .map((bullet, idx) => (
                          <li key={idx} className={`${bodyFontSize} text-[#374151]`}>
                            {bullet}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'projects':
        if (projects.length === 0) return null;
        return (
          <section key="projects" className="mb-3.5">
            <h2 className={sectionHeadingClass}>Projects</h2>
            <div className="space-y-2.5">
              {projects.map((proj) => {
                const safeLink = proj.link ? sanitizeSafeHref(proj.link) : null;
                return (
                  <div key={proj.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <div className="font-semibold text-[12px] text-[#111827]">
                        {proj.name || 'Project Title'}
                        {proj.techStack ? (
                          <span className="font-normal text-[#4B5563]"> · {proj.techStack}</span>
                        ) : null}
                      </div>
                      {proj.link && (
                        <div className="text-[10.5px] text-[#5B46F6] shrink-0">
                          {safeLink ? (
                            <a
                              href={safeLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline"
                            >
                              {proj.link}
                            </a>
                          ) : (
                            <span>{proj.link}</span>
                          )}
                        </div>
                      )}
                    </div>
                    {proj.bullets.length > 0 && (
                      <ul className="mt-1 space-y-1 pl-4 list-disc marker:text-[#6B7280]">
                        {Array.isArray(proj.bullets) &&
                        proj.bullets
                          .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
                          .map((bullet, idx) => (
                            <li key={idx} className={`${bodyFontSize} text-[#374151]`}>
                              {bullet}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'education':
        if (education.length === 0) return null;
        return (
          <section key="education" className="mb-3.5">
            <h2 className={sectionHeadingClass}>Education</h2>
            <div className="space-y-1.5">
              {education.map((edu) => (
                <div key={edu.id} className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <div>
                    <span className="font-semibold text-[12px] text-[#111827]">
                      {edu.degree || 'Degree'}
                    </span>
                    {edu.institution && (
                      <span className="text-[11.5px] text-[#4B5563]"> — {edu.institution}</span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#6B7280] tabular-nums shrink-0">
                    {[edu.year, edu.score].filter(Boolean).join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'skills':
        if (skills.length === 0) return null;
        return (
          <section key="skills" className="mb-1">
            <h2 className={sectionHeadingClass}>Technical Skills</h2>
            <p className={`${bodyFontSize} text-[#374151]`}>{skills.join(' · ')}</p>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`print-only-sheet bg-white text-[#111827] border border-[#E5E7EB] shadow-sm rounded-lg ${
        compact ? 'p-5' : 'p-7 sm:p-9'
      } ${isClassic ? 'font-serif' : 'font-sans'}`}
    >
      {/* Header block — strictly single-column ATS parseable */}
      <header
        className={`pb-3 mb-3.5 ${
          isMinimal ? 'border-b border-[#E5E7EB]' : 'border-b-2 border-[#111827]/15'
        } ${isClassic ? 'text-center' : 'text-left'}`}
      >
        <h1 className="text-[20px] font-bold tracking-tight text-[#111827] font-display">
          {personalInfo.fullName || 'Your Name'}
        </h1>
        {personalInfo.headline && (
          <p className="text-[12px] font-medium text-[#4B5563] mt-0.5">{personalInfo.headline}</p>
        )}
        {contactItems.length > 0 && (
          <div
            className={`mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10.5px] text-[#4B5563] ${
              isClassic ? 'justify-center' : 'justify-start'
            }`}
          >
            {contactItems.map((item, index) => (
              <React.Fragment key={index}>
                {index > 0 && <span aria-hidden="true">·</span>}
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#5B46F6] hover:underline"
                  >
                    {item.label}
                  </a>
                ) : (
                  <span>{item.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      <div>{sectionOrder.map((key) => renderSection(key))}</div>
    </div>
  );
});
