import { sanitizePlainText } from './sanitize';
import { apiExtractResumeFromMedia } from './apiClient';
import type { AtsMetricRow, AtsTopFix } from '../types/careerfit';

export interface AtsCheckItem {
  label: string;
  status: string;
  pass: boolean;
  detail: string;
}

export interface BrowserAtsReport {
  score: number;
  verdict: string;
  summary: string;
  checks: AtsCheckItem[];
  matchedKeywords: string[];
  missingKeywords: string[];
  foundSections: string[];
  wordCount: number;
  bulletCount: number;
  metrics: AtsMetricRow[];
  topFixes: AtsTopFix[];
  strengths: string[];
  layoutTraps: string[];
}

export const ACCEPTED_RESUME_EXTENSIONS = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt,.md';

const SUPPORTED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
  '.md',
]);

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const STOP_WORDS = new Set([
  'with', 'that', 'this', 'from', 'have', 'your', 'will', 'work', 'team', 'years', 'experience',
  'about', 'role', 'skills', 'ability', 'strong', 'using', 'build', 'working', 'good', 'looking',
  'such', 'into', 'they', 'their', 'what', 'when', 'where', 'which', 'while', 'also', 'more',
  'some', 'must', 'should', 'would', 'could', 'other', 'than', 'then', 'only', 'make', 'like',
  'help', 'need', 'best', 'well', 'high', 'full', 'time', 'part', 'plus', 'bonus', 'preferred',
  'required', 'requirements', 'responsibilities', 'qualifications', 'candidate', 'company',
]);

function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function inflateBytes(bytes: Uint8Array, format: 'deflate' | 'deflate-raw'): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const stream = new DecompressionStream(format);
    const writer = stream.writable.getWriter();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    void writer.write(copy);
    void writer.close();
    const response = new Response(stream.readable);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

function stripWordXmlToText(xml: string): string {
  return xml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<w:tab\/>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();
}

async function extractDocxText(buffer: ArrayBuffer): Promise<string> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });

  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  for (let i = Math.max(0, bytes.length - 65557); i <= bytes.length - 22; i++) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) return '';

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let pos = cdOffset;
  const parts: string[] = [];

  for (let idx = 0; idx < totalEntries && pos + 46 <= bytes.length; idx++) {
    if (
      bytes[pos] !== 0x50 ||
      bytes[pos + 1] !== 0x4b ||
      bytes[pos + 2] !== 0x01 ||
      bytes[pos + 3] !== 0x02
    ) {
      break;
    }

    const compressionMethod = view.getUint16(pos + 10, true);
    const compressedSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localHeaderOffset = view.getUint32(pos + 42, true);

    const fileName = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    const isRelevantXml =
      fileName === 'word/document.xml' ||
      /^word\/header\d*\.xml$/.test(fileName) ||
      /^word\/footer\d*\.xml$/.test(fileName);

    if (isRelevantXml && localHeaderOffset + 30 < bytes.length) {
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

      let xmlBytes: Uint8Array | null = null;
      if (compressionMethod === 0) {
        xmlBytes = compressedData;
      } else if (compressionMethod === 8) {
        xmlBytes = await inflateBytes(compressedData, 'deflate-raw');
      }

      if (xmlBytes) {
        const parsed = stripWordXmlToText(decoder.decode(xmlBytes));
        if (parsed) parts.push(parsed);
      }
    }
  }

  return parts.join('\n').trim();
}

async function extractLegacyDocText(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  // Some .doc files (including HTML-based Word exports) are actually ZIP/DOCX or HTML/RTF
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return extractDocxText(buffer);
  }

  const utf8Sample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 4096)).toLowerCase();
  if (utf8Sample.includes('<html') || utf8Sample.includes('<body') || utf8Sample.includes('<!doctype')) {
    const fullHtml = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return fullHtml
      .replace(/<head[\s\S]*?<\/head>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<\/(p|div|li|tr|h[1-6]|br)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s+/g, '\n')
      .trim();
  }

  // Extract readable ASCII text runs from legacy binary .doc
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const asciiRuns = latin1.match(/[A-Za-z0-9][A-Za-z0-9\s.,;:'"()\/+\-@#%&|]{12,}/g) ?? [];
  const filtered = asciiRuns
    .filter((seg) => !/Microsoft|Word\.Document|Root Entry|SummaryInformation|Normal\.dotm|Times New Roman|Calibri/i.test(seg))
    .join('\n')
    .replace(/\s+\n/g, '\n')
    .trim();

  if (filtered.length >= 60) {
    return filtered;
  }

  // Try UTF-16LE runs common in Word 97-2003
  const utf16 = new TextDecoder('utf-16le', { fatal: false }).decode(bytes);
  const utf16Runs = utf16.match(/[A-Za-z0-9][A-Za-z0-9\s.,;:'"()\/+\-@#%&|]{12,}/g) ?? [];
  return utf16Runs
    .filter((seg) => !/Microsoft|Word\.Document|Root Entry|Normal\.dotm/i.test(seg))
    .join('\n')
    .trim();
}

function decodePdfLiteralStrings(chunk: string): string[] {
  const out: string[] = [];
  const regex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(chunk)) !== null) {
    const single = match[1];
    const arrayBody = match[2];
    if (single) {
      out.push(
        single
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, ' ')
          .replace(/\\t/g, ' ')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\')
      );
    } else if (arrayBody) {
      const inner = arrayBody.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) ?? [];
      const joined = inner
        .map((s) =>
          s
            .slice(1, -1)
            .replace(/\\\(/g, '(')
            .replace(/\\\)/g, ')')
            .replace(/\\\\/g, '\\')
        )
        .join('');
      if (joined.trim()) out.push(joined);
    }
  }
  return out;
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const collected: string[] = [];

  // Direct uncompressed text operators
  collected.push(...decodePdfLiteralStrings(latin1));

  // Try inflating FlateDecode streams
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  let streamCount = 0;
  while ((match = streamRegex.exec(latin1)) !== null && streamCount < 40) {
    streamCount++;
    const rawStream = match[1];
    const streamBytes = new Uint8Array(rawStream.length);
    for (let i = 0; i < rawStream.length; i++) {
      streamBytes[i] = rawStream.charCodeAt(i) & 0xff;
    }
    const inflated = await inflateBytes(streamBytes, 'deflate');
    if (inflated) {
      const decoded = new TextDecoder('latin1').decode(inflated);
      collected.push(...decodePdfLiteralStrings(decoded));
    }
  }

  const combined = collected
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (combined.length >= 40) {
    return combined;
  }

  // Fallback printable lines if PDF stores plain text segments
  const fallback = latin1
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return fallback.length >= 60 && !fallback.startsWith('%PDF-') ? fallback : '';
}

export async function extractResumeTextFromFile(file: File): Promise<{
  text: string;
  warning?: string;
}> {
  if (!file || typeof file.name !== 'string') {
    throw new Error('No file was received. Please select a valid resume file.');
  }

  if (file.size === 0) {
    throw new Error('The uploaded file is empty. Please choose a valid PDF, Word, or image resume.');
  }

  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('File exceeds the 5 MB limit. Please upload a smaller PDF, Word, or image resume.');
  }

  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (!SUPPORTED_EXTENSIONS.has(ext) && !Object.values(IMAGE_MIME_BY_EXT).includes(mime)) {
    throw new Error(
      `Unsupported file format (${ext || mime || 'unknown'}). Please upload a PDF (.pdf), Word (.doc, .docx), or Image (.png, .jpg, .jpeg, .webp) resume.`
    );
  }

  // 1. Word DOCX
  if (ext === '.docx' || mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const buf = await file.arrayBuffer();
    const text = sanitizePlainText(await extractDocxText(buf));
    if (text.length < 30) {
      throw new Error(
        `Could not extract readable text from "${file.name}". The file may be corrupted, password-protected, or image-only. Try saving as PDF or paste in Text mode.`
      );
    }
    return { text };
  }

  // 2. Legacy / HTML Word DOC
  if (ext === '.doc' || mime === 'application/msword') {
    const buf = await file.arrayBuffer();
    const text = sanitizePlainText(await extractLegacyDocText(buf));
    if (text.length < 30) {
      throw new Error(
        `Could not read binary content from "${file.name}". Please save it as .docx or .pdf, or paste your resume in Text mode.`
      );
    }
    return { text };
  }

  // 3. Image Resumes (PNG, JPG, JPEG, WEBP) -> Gemini multimodal extraction
  const resolvedImageMime = IMAGE_MIME_BY_EXT[ext] || (Object.values(IMAGE_MIME_BY_EXT).includes(mime) ? mime : '');
  if (resolvedImageMime) {
    const buf = await file.arrayBuffer();
    const base64Data = arrayBufferToBase64(buf);
    const { text: extracted } = await apiExtractResumeFromMedia({
      mimeType: resolvedImageMime,
      base64Data,
      fileName: file.name,
    });
    const cleaned = sanitizePlainText(extracted);
    if (cleaned.length < 20) {
      throw new Error(
        `Could not detect readable resume text inside "${file.name}". Please upload a clearer image or use Text mode.`
      );
    }
    return { text: cleaned };
  }

  // 4. PDF (fast browser extraction first, automatic Gemini OCR fallback for scanned/custom-font PDFs)
  if (ext === '.pdf' || mime === 'application/pdf') {
    const buf = await file.arrayBuffer();
    const header = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 8)));
    if (!header.includes('%PDF')) {
      throw new Error(`"${file.name}" does not appear to be a valid PDF file.`);
    }

    const browserText = sanitizePlainText(await extractPdfText(buf));
    if (browserText.length >= 40) {
      return { text: browserText };
    }

    const base64Data = arrayBufferToBase64(buf);
    const { text: extracted } = await apiExtractResumeFromMedia({
      mimeType: 'application/pdf',
      base64Data,
      fileName: file.name,
    });
    const cleaned = sanitizePlainText(extracted);
    if (cleaned.length < 20) {
      throw new Error(
        `Could not read text from "${file.name}". Try exporting a text-based PDF or paste your resume in Text mode.`
      );
    }
    return { text: cleaned };
  }

  // 5. Plain text (.txt, .md)
  const raw = await file.text();
  const cleaned = sanitizePlainText(raw);
  if (cleaned.length < 20) {
    throw new Error(
      `"${file.name}" contains too little text to scan. Please upload a full resume or switch to Text mode.`
    );
  }
  return { text: cleaned };
}

const CURRENT_SCAN_YEAR = new Date().getFullYear();

export const SAMPLE_SCAN_RESUME_TEXT = `Rahul Sharma
rahul.sharma@email.com | +91 9876543210 | linkedin.com/in/rahulsharma | Bengaluru, India

SUMMARY
Results-driven Software Engineer with 2 years of experience building scalable web applications and APIs.

SKILLS
JavaScript, TypeScript, React, Node.js, Python, SQL, REST APIs, Git, Agile, Docker

EXPERIENCE
Software Developer — TechNova Solutions (${CURRENT_SCAN_YEAR - 2} – Present)
- Developed responsive React and TypeScript web dashboards, improving page load speed by 38%.
- Built automated REST API integrations serving 50,000+ monthly active users with 99.9% uptime.

PROJECTS
ATS Resume Parser Tool
- Built keyword extraction engine using Python and NLP to compare resume terms against job postings.

EDUCATION
B.Tech in Computer Science — National Institute of Technology (${CURRENT_SCAN_YEAR - 6} – ${CURRENT_SCAN_YEAR - 2})`;

export function analyzeResumeTextForAts(
  rawText: string,
  _rawJobDescription = ''
): BrowserAtsReport {
  const text = sanitizePlainText(rawText);
  const lower = text.toLowerCase();
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const wordCount = words.length;
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const bulletCount = lines.filter((line) => /^[-*•▪●]/.test(line)).length;

  // 1. Contact & Essentials (personal email vs corporate email, phone, LinkedIn)
  const emailMatch = text.match(/[\w.-]+@([\w.-]+\.\w{2,})/);
  const hasEmail = Boolean(emailMatch);
  const emailDomain = (emailMatch?.[1] || '').toLowerCase();
  const isPersonalEmail = /^(gmail\.com|googlemail\.com|yahoo\.com|yahoo\.co\.in|outlook\.com|hotmail\.com|icloud\.com|proton\.me|protonmail\.com)$/.test(
    emailDomain
  );
  const hasPhone = /(\+?\d[\d\s()-]{7,15}\d)/.test(text);
  const hasLinkedIn = /linkedin\.com\/in\//i.test(text);
  const hasCerts = /\b(certifi|aws certified|azure|sap certified|pmp|scrum|gcp)\b/i.test(text);

  let contactScore = 40;
  if (hasEmail) contactScore += isPersonalEmail ? 25 : 15;
  if (hasPhone) contactScore += 15;
  if (hasLinkedIn) contactScore += 15;
  if (hasCerts) contactScore += 5;
  contactScore = Math.min(100, contactScore);

  const contactGaps: string[] = [];
  if (!hasEmail) contactGaps.push('email address');
  else if (!isPersonalEmail) contactGaps.push(`company email (@${emailDomain} — switch to personal)`);
  if (!hasPhone) contactGaps.push('phone number');
  if (!hasLinkedIn) contactGaps.push('LinkedIn URL');

  // 2. Formatting, Headers & Parser Safety
  const sections = ['experience', 'skills', 'education', 'projects', 'summary'];
  const foundSections = sections.filter((s) => lower.includes(s));
  const nonStandardHeaders: string[] = [];
  if (/summary professional/i.test(text)) nonStandardHeaders.push('SUMMARY PROFESSIONAL → PROFESSIONAL SUMMARY');
  if (/education qualification/i.test(text)) nonStandardHeaders.push('EDUCATION QUALIFICATION → EDUCATION');
  if (/courses\s*\/\s*certifications/i.test(text)) nonStandardHeaders.push('COURSES/CERTIFICATIONS → CERTIFICATIONS');

  // Detect glued tokens from table/multi-column extraction (e.g. ByDesign)Role:, ]Role:, (ECE)Jawaharlal)
  const gluedMatches = text.match(/(?:[)\]]|\b[a-z]{3,})[A-Z][a-z]{2,}:/g) || [];
  const gluedSamples = Array.from(new Set(gluedMatches)).slice(0, 3);
  const hasTables = /\|.*\|.*\|/.test(text);
  const hasSplitExpProj =
    /\b(experience|employment|work history)\b/i.test(text) &&
    /\bprojects?\b/i.test(text) &&
    !/\b(client|employer)\b/i.test(text);

  let formatScore = 52 + Math.min(25, foundSections.length * 5);
  if (wordCount >= 180 && wordCount <= 1050) formatScore += 12;
  if (nonStandardHeaders.length > 0) formatScore -= Math.min(12, nonStandardHeaders.length * 4);
  if (gluedSamples.length > 0) formatScore -= Math.min(14, gluedSamples.length * 5);
  if (hasTables) formatScore -= 12;
  if (hasSplitExpProj) formatScore -= 5;
  formatScore = Math.max(35, Math.min(96, formatScore));

  // 3. Experience & Dates (strictly verify employment Month/Year date ranges)
  const dateRangeMatches =
    text.match(
      /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}\s*(?:–|-|to|—)\s*(?:present|current|till date|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4})|\b(?:0?[1-9]|1[0-2])\/\d{4}\s*(?:–|-|to)\s*(?:present|current|(?:0?[1-9]|1[0-2])\/\d{4})|\b(?:19|20)\d{2}\s*(?:–|-|to|—)\s*(?:present|current|(?:19|20)\d{2})/gi
    ) || [];
  const hasExperienceSection = /\b(experience|employment|career history|work history)\b/i.test(text);
  let dateScore = 50;
  if (!hasExperienceSection && /\b(projects?|internship)\b/i.test(text)) {
    dateScore = dateRangeMatches.length >= 1 ? 80 : 62;
  } else if (dateRangeMatches.length >= 2) {
    dateScore = 92;
  } else if (dateRangeMatches.length === 1) {
    dateScore = 76;
  } else {
    dateScore = 52;
  }

  // 4. Measurable Impact (ignore version numbers like 7.4+, S/4HANA, or standalone dates)
  const impactMatches =
    text.match(
      /\b\d+(?:\.\d+)?%|\$[\d,.]+[kKmMbB]?|₹[\d,.]+[kKlLcCrR]?|\b\d+[kKmMbB]?\+?\s*(?:records|users|customers|clients|requests|transactions|reports|apis|tickets|tables|queries|engineers|developers|members|hours|hrs|days|ms|seconds|sec|x)\b|(?:reduced|improved|increased|accelerated|saved|optimized|cut)\b[^.\n]{0,45}\b\d+/gi
    ) || [];
  let impactScore = 46;
  if (impactMatches.length >= 4) impactScore = 90;
  else if (impactMatches.length >= 2) impactScore = 76;
  else if (impactMatches.length === 1) impactScore = 64;

  // 5. Keyword & Skill Depth (multi-domain technical, business, and action-verb coverage)
  const techTerms = Array.from(
    new Set(
      text.match(
        /\b(TypeScript|JavaScript|React|Angular|Vue|Next\.js|Node\.js|Python|Java|Spring|C#|C\+\+|\.NET|Go|Rust|SQL|PostgreSQL|MySQL|MongoDB|Redis|Oracle|AWS|Azure|GCP|Docker|Kubernetes|Terraform|Git|CI\/CD|Jenkins|REST|GraphQL|Microservices|ABAP|HANA|S\/4HANA|SAP|MM|SD|FICO|OData|CDS|AMDP|RAP|BTP|Fiori|UI5|ALV|BAPI|IDoc|RFC|ATC|Clean Core|Salesforce|Apex|Power BI|Tableau|Excel|Figma|Jira|Agile|Scrum|Kanban|Machine Learning|TensorFlow|PyTorch|Data Analysis|Project Management|SEO|CRM|ERP|GAAP|IFRS|Financial Modeling|Supply Chain|Procurement|QA|Selenium|Playwright)\b/gi
      ) || []
    )
  );
  const actionVerbs = Array.from(
    new Set(
      text.match(
        /\b(designed|developed|engineered|implemented|architected|led|managed|optimized|reduced|increased|automated|delivered|built|launched|migrated|integrated|mentored|configured|analyzed|streamlined|improved|deployed|tested)\b/gi
      ) || []
    )
  );
  const keywordScore = Math.min(
    96,
    Math.max(36, 38 + Math.min(36, techTerms.length * 4) + Math.min(22, actionVerbs.length * 3))
  );

  // Penalize very short/sparse resumes cleanly
  if (wordCount < 120) {
    formatScore = Math.max(32, formatScore - 18);
  }
  if (bulletCount === 0 && wordCount > 40) {
    formatScore = Math.max(35, formatScore - 10);
  }

  // Weighted realistic Overall Score
  const weighted = Math.round(
    keywordScore * 0.22 +
      formatScore * 0.22 +
      dateScore * 0.22 +
      impactScore * 0.20 +
      contactScore * 0.14
  );
  let capped = weighted;
  if (dateScore < 65 || impactScore < 55) {
    capped = Math.min(capped, 79);
  }
  const finalScore = Math.max(30, Math.min(96, capped));

  const statusFor = (s: number) =>
    s >= 86 ? 'Strong' : s >= 75 ? 'Good' : s >= 62 ? 'Needs Tweaks' : 'Critical Gap';

  const metrics = [
    {
      metric: 'Keyword & Skill Match',
      score: keywordScore,
      status: statusFor(keywordScore),
      keyFindings:
        techTerms.length > 0
          ? `Detected ${techTerms.length} core technical keywords (${techTerms.slice(0, 6).join(', ')}).`
          : 'Add clear domain-specific technical skills, frameworks, and tools in a dedicated Skills section.',
    },
    {
      metric: 'Formatting & Structure',
      score: formatScore,
      status: statusFor(formatScore),
      keyFindings: [
        nonStandardHeaders.length > 0 ? `Rename non-standard headers (${nonStandardHeaders[0]}).` : 'Standard section order.',
        gluedSamples.length > 0 ? `Fix run-together text tokens (${gluedSamples.join(', ')}).` : '',
        hasTables ? 'Avoid pipe/table syntax.' : '',
      ]
        .filter(Boolean)
        .join(' '),
    },
    {
      metric: 'Experience & Dates',
      score: dateScore,
      status: statusFor(dateScore),
      keyFindings:
        dateRangeMatches.length >= 2
          ? `Detected ${dateRangeMatches.length} formatted timeline date ranges across roles/education.`
          : 'Missing Month Year – Month Year employment dates on roles prevents ATS from calculating total years of experience.',
    },
    {
      metric: 'Measurable Impact',
      score: impactScore,
      status: statusFor(impactScore),
      keyFindings:
        impactMatches.length >= 2
          ? `Found ${impactMatches.length} quantified outcomes across experience or projects.`
          : 'Bullets describe duties well but lack concrete numbers (% runtime drop, data volume, user scale, or team size).',
    },
    {
      metric: 'Contact & Essentials',
      score: contactScore,
      status: statusFor(contactScore),
      keyFindings:
        contactGaps.length === 0
          ? 'Personal email, phone number, and LinkedIn profile are cleanly parseable.'
          : `Address missing/weak items: ${contactGaps.join(', ')}.`,
    },
  ];

  const topFixes: BrowserAtsReport['topFixes'] = [];
  if (dateScore < 75) {
    topFixes.push({
      title: 'Add Employment Dates & Link Projects Under Employers',
      priority: 'High',
      reason: 'ATS parsers compute years of experience from Month Year – Month Year ranges attached to each company.',
      actions: [
        'Attach Month Year – Month Year (e.g., Jun 2021 – Present) to every employer header.',
        'Group client projects beneath the employer you worked for rather than an unlinked separate list.',
      ],
      exampleBefore: 'Senior Software Developer — Company Name',
      exampleAfter: 'Senior Software Developer | Company Name | Mar 2021 – Present',
    });
  }
  if (impactScore < 75) {
    topFixes.push({
      title: 'Quantify Technical & Business Impact',
      priority: 'High',
      reason: 'Hiring managers and ranking algorithms prioritize measurable outcomes over duty descriptions.',
      actions: [
        'Add concrete scale, latency, throughput, or time-saved metrics to key bullets.',
      ],
      exampleBefore: 'Improved performance through code optimization and query refactoring.',
      exampleAfter: 'Reduced report execution time by [X]% across [N]+ records via query optimization.',
    });
  }
  if (nonStandardHeaders.length > 0 || contactGaps.length > 0 || gluedSamples.length > 0) {
    topFixes.push({
      title: 'Standardize Headers, Contact Info & Text Spacing',
      priority: 'Medium',
      reason: 'Non-standard titles, corporate emails, and table run-ons reduce ATS field extraction accuracy.',
      actions: [
        ...(nonStandardHeaders.length > 0 ? [`Standardize headers: ${nonStandardHeaders.join('; ')}.`] : []),
        ...(contactGaps.length > 0 ? [`Update contact block: ${contactGaps.join(', ')}.`] : []),
        ...(gluedSamples.length > 0 ? [`Add spacing around concatenated table text (${gluedSamples.join(', ')}).`] : []),
      ],
    });
  }

  const layoutTraps: string[] = [];
  if (gluedSamples.length > 0) layoutTraps.push(`Run-together text from layout/tables: ${gluedSamples.join(', ')}`);
  if (nonStandardHeaders.length > 0) layoutTraps.push(`Non-standard headings: ${nonStandardHeaders.join(', ')}`);
  if (hasTables) layoutTraps.push('Table delimiters detected; convert to clean single-column layout.');

  const checks: AtsCheckItem[] = metrics.map((m) => ({
    label: m.metric,
    status: `${m.score}/100 · ${m.status}`,
    pass: m.score >= 75,
    detail: m.keyFindings,
  }));

  const verdict =
    finalScore >= 85
      ? 'Strong ATS Ready'
      : finalScore >= 70
      ? 'Good Foundation'
      : finalScore >= 55
      ? 'Needs Tuning'
      : 'Critical ATS Gaps';

  const summary =
    finalScore >= 85
      ? 'Strong technical depth, clean timeline dates, and measurable impact across a parser-safe layout.'
      : `Solid domain foundation (${techTerms.slice(0, 3).join(', ') || `${wordCount} words`}), held back by ${
          dateScore < 75 ? 'missing employment date ranges' : 'formatting tweaks'
        }${impactScore < 75 ? ' and limited quantified metrics' : ''}.`;

  return {
    score: finalScore,
    verdict,
    summary,
    checks,
    matchedKeywords: techTerms,
    missingKeywords: [],
    foundSections,
    wordCount,
    bulletCount,
    metrics,
    topFixes,
    strengths: [
      techTerms.length > 0
        ? `Strong technical keyword presence (${techTerms.slice(0, 5).join(', ')}).`
        : `${wordCount} words of clear resume content parsed.`,
      foundSections.length >= 3
        ? `Core sections detected (${foundSections.map((s) => s[0].toUpperCase() + s.slice(1)).join(', ')}).`
        : 'Concise structure ready to expand with standard ATS headers.',
    ],
    layoutTraps,
  };
}
