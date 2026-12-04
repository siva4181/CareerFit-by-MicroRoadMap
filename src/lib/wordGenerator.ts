import type { ResumeData, ResumeSectionKey } from '../types/careerfit';

function escapeXml(unsafe: string): string {
  return (unsafe || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateResumeWordHtml(resume: ResumeData): string {
  const p = resume.personalInfo || {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    githubOrPortfolio: '',
  };

  const contactItems = [
    p.email ? `<a href="mailto:${escapeXml(p.email)}">${escapeXml(p.email)}</a>` : '',
    p.phone ? escapeXml(p.phone) : '',
    p.location ? escapeXml(p.location) : '',
    p.linkedin ? `<a href="${escapeXml(p.linkedin)}">LinkedIn</a>` : '',
    p.githubOrPortfolio ? `<a href="${escapeXml(p.githubOrPortfolio)}">Portfolio</a>` : '',
  ].filter(Boolean);

  const sectionsHtml: string[] = [];

  const sectionOrder: ResumeSectionKey[] =
    Array.isArray(resume.sectionOrder) && resume.sectionOrder.length > 0
      ? resume.sectionOrder
      : ['summary', 'experience', 'projects', 'education', 'skills'];

  for (const secKey of sectionOrder) {
    if (secKey === 'summary' && resume.summary && resume.summary.trim()) {
      sectionsHtml.push(`
        <div class="section-title">Professional Summary</div>
        <div class="paragraph">${escapeXml(resume.summary)}</div>
      `);
    }

    if (secKey === 'experience' && Array.isArray(resume.experience) && resume.experience.length > 0) {
      const expItems = resume.experience
        .map((exp) => {
          const bulletsHtml = (Array.isArray(exp.bullets) ? exp.bullets : [])
            .filter((b) => b && b.trim())
            .map((b) => `<li>${escapeXml(b)}</li>`)
            .join('');

          return `
            <div class="entry">
              <table class="entry-header">
                <tr>
                  <td class="entry-left"><strong>${escapeXml(exp.role || 'Role')}</strong> — ${escapeXml(exp.company || '')}</td>
                  <td class="entry-right">${escapeXml([exp.location, exp.duration].filter(Boolean).join(' | '))}</td>
                </tr>
              </table>
              ${bulletsHtml ? `<ul class="bullet-list">${bulletsHtml}</ul>` : ''}
            </div>
          `;
        })
        .join('');

      sectionsHtml.push(`
        <div class="section-title">Experience &amp; Internships</div>
        ${expItems}
      `);
    }

    if (secKey === 'projects' && Array.isArray(resume.projects) && resume.projects.length > 0) {
      const projItems = resume.projects
        .map((proj) => {
          const bulletsHtml = (Array.isArray(proj.bullets) ? proj.bullets : [])
            .filter((b) => b && b.trim())
            .map((b) => `<li>${escapeXml(b)}</li>`)
            .join('');

          return `
            <div class="entry">
              <table class="entry-header">
                <tr>
                  <td class="entry-left"><strong>${escapeXml(proj.name || 'Project')}</strong>${proj.techStack ? ` <span class="tech-stack">(${escapeXml(proj.techStack)})</span>` : ''}</td>
                  <td class="entry-right">${proj.link ? `<a href="${escapeXml(proj.link)}">${escapeXml(proj.link)}</a>` : ''}</td>
                </tr>
              </table>
              ${bulletsHtml ? `<ul class="bullet-list">${bulletsHtml}</ul>` : ''}
            </div>
          `;
        })
        .join('');

      sectionsHtml.push(`
        <div class="section-title">Technical Projects</div>
        ${projItems}
      `);
    }

    if (secKey === 'education' && Array.isArray(resume.education) && resume.education.length > 0) {
      const eduItems = resume.education
        .map((edu) => `
          <div class="entry">
            <table class="entry-header">
              <tr>
                <td class="entry-left"><strong>${escapeXml(edu.degree || 'Degree')}</strong> — ${escapeXml(edu.institution || '')}</td>
                <td class="entry-right">${escapeXml([edu.year, edu.score].filter(Boolean).join(' | '))}</td>
              </tr>
            </table>
          </div>
        `)
        .join('');

      sectionsHtml.push(`
        <div class="section-title">Education</div>
        ${eduItems}
      `);
    }

    if (secKey === 'skills' && Array.isArray(resume.skills) && resume.skills.length > 0) {
      sectionsHtml.push(`
        <div class="section-title">Technical Skills</div>
        <div class="paragraph">${escapeXml(resume.skills.join('  •  '))}</div>
      `);
    }
  }

  return `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office'
      xmlns:w='urn:schemas-microsoft-com:office:word'
      xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset="utf-8">
  <title>${escapeXml(resume.title || 'Resume')}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page {
      size: 8.5in 11in;
      margin: 0.6in 0.65in 0.6in 0.65in;
      mso-header-margin: 0.4in;
      mso-footer-margin: 0.4in;
    }
    body {
      font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.35;
      color: #111827;
      background-color: #FFFFFF;
      margin: 0;
      padding: 0;
    }
    .header {
      text-align: center;
      margin-bottom: 12pt;
      padding-bottom: 6pt;
    }
    .full-name {
      font-size: 19pt;
      font-weight: bold;
      color: #111827;
      letter-spacing: 0.5pt;
      margin: 0 0 2pt 0;
      text-transform: uppercase;
    }
    .headline {
      font-size: 11pt;
      font-weight: 600;
      color: #2563EB;
      margin: 0 0 4pt 0;
    }
    .contact-line {
      font-size: 9.5pt;
      color: #4B5563;
      margin: 0;
    }
    .contact-line a {
      color: #2563EB;
      text-decoration: none;
    }
    .section-title {
      font-size: 11pt;
      font-weight: bold;
      color: #111827;
      text-transform: uppercase;
      letter-spacing: 0.6pt;
      border-bottom: 1.5pt solid #2563EB;
      padding-bottom: 2pt;
      margin-top: 10pt;
      margin-bottom: 6pt;
    }
    .paragraph {
      font-size: 10pt;
      color: #374151;
      line-height: 1.4;
      margin-bottom: 6pt;
      text-align: justify;
    }
    .entry {
      margin-bottom: 6pt;
    }
    .entry-header {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 2pt;
    }
    .entry-left {
      text-align: left;
      font-size: 10pt;
      color: #111827;
      vertical-align: top;
    }
    .entry-right {
      text-align: right;
      font-size: 9.5pt;
      color: #6B7280;
      vertical-align: top;
      white-space: nowrap;
    }
    .tech-stack {
      font-size: 9.5pt;
      color: #4B5563;
      font-weight: normal;
    }
    .bullet-list {
      margin: 2pt 0 4pt 16pt;
      padding: 0;
    }
    .bullet-list li {
      font-size: 9.5pt;
      color: #374151;
      line-height: 1.38;
      margin-bottom: 2pt;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="full-name">${escapeXml(p.fullName || resume.title || 'Your Name')}</div>
    ${p.headline ? `<div class="headline">${escapeXml(p.headline)}</div>` : ''}
    <div class="contact-line">${contactItems.join(' &nbsp;•&nbsp; ')}</div>
  </div>

  ${sectionsHtml.join('\n')}
</body>
</html>`;
}

export function downloadResumeWord(resume: ResumeData): string {
  const htmlContent = generateResumeWordHtml(resume);
  const blob = new Blob([htmlContent], {
    type: 'application/msword;charset=utf-8',
  });

  const baseName = (resume.personalInfo.fullName || resume.title || 'CareerFit-Resume')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const fileName = `${baseName || 'CareerFit-Resume'}.doc`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 1500);

  return fileName;
}
