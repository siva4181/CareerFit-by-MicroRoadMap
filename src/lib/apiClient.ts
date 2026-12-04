import type {
  AtsAuditResult,
  BuiltOptimizedResumeResult,
  FitCheckResult,
  OptimizeResult,
  PersonaMode,
} from '../types/careerfit';
import { anonymizePiiForAi } from './sanitize';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return payload as T;
}

export async function apiFitCheck(params: {
  resumeText: string;
  jobDescription: string;
  persona: PersonaMode;
}): Promise<FitCheckResult> {
  return postJson<FitCheckResult>('/api/fit-check', {
    resumeText: anonymizePiiForAi(params.resumeText),
    jobDescription: params.jobDescription,
    persona: params.persona,
  });
}

export async function apiOptimizeResume(params: {
  resumeText: string;
  jobDescription: string;
  persona: PersonaMode;
  extraAchievements?: string;
  pageLength?: 'auto' | '1-page' | '2-page';
}): Promise<OptimizeResult> {
  return postJson<OptimizeResult>('/api/optimize', {
    resumeText: anonymizePiiForAi(params.resumeText),
    jobDescription: params.jobDescription,
    persona: params.persona,
    extraAchievements: params.extraAchievements,
    pageLength: params.pageLength,
  });
}

export async function apiBuildOptimizedResume(params: {
  resumeText: string;
  jobDescription?: string;
  persona: PersonaMode;
}): Promise<BuiltOptimizedResumeResult> {
  return postJson<BuiltOptimizedResumeResult>('/api/build-optimized-resume', {
    resumeText: anonymizePiiForAi(params.resumeText),
    jobDescription: params.jobDescription,
    persona: params.persona,
  });
}

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
]);

function anonymizeForAtsAudit(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, (_m, domain: string) =>
      PERSONAL_EMAIL_DOMAINS.has(domain.toLowerCase())
        ? '[email-redacted (personal domain)]'
        : '[email-redacted (corporate/company domain)]'
    )
    .replace(/(\+?\d[\d\s()-]{7,15}\d)/g, '[phone-redacted]');
}

function normalizeAtsKeyText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim()
    .toLowerCase();
}

function hashStringPair(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}_${input.length}`;
}

const ATS_SESSION_CACHE_PREFIX = 'careerfit_ats_v2_';
const atsMemoryCache = new Map<string, AtsAuditResult>();

export async function apiAtsScore(params: {
  resumeText: string;
  jobDescription?: string;
  persona: PersonaMode;
}): Promise<AtsAuditResult> {
  const anonymized = anonymizeForAtsAudit(params.resumeText);
  const canonicalKeyInput = `${params.persona}::${normalizeAtsKeyText(anonymized)}::${normalizeAtsKeyText(
    params.jobDescription || ''
  )}`;
  const cacheHash = hashStringPair(canonicalKeyInput);

  const memCached = atsMemoryCache.get(cacheHash);
  if (memCached) {
    return memCached;
  }

  try {
    const rawSession = sessionStorage.getItem(`${ATS_SESSION_CACHE_PREFIX}${cacheHash}`);
    if (rawSession) {
      const parsed = JSON.parse(rawSession) as AtsAuditResult;
      atsMemoryCache.set(cacheHash, parsed);
      return parsed;
    }
  } catch {
    // ignore storage errors
  }

  const result = await postJson<AtsAuditResult>('/api/ats-score', {
    resumeText: anonymized,
    jobDescription: params.jobDescription,
    persona: params.persona,
  });

  atsMemoryCache.set(cacheHash, result);
  try {
    sessionStorage.setItem(`${ATS_SESSION_CACHE_PREFIX}${cacheHash}`, JSON.stringify(result));
  } catch {
    // ignore storage quota errors
  }

  return result;
}

export async function apiImproveBullet(params: {
  bullet: string;
  roleContext?: string;
  targetJob?: string;
  persona: PersonaMode;
}): Promise<{ improvedBullet: string; metricQuestion: string }> {
  return postJson<{ improvedBullet: string; metricQuestion: string }>('/api/improve-bullet', params);
}

export async function apiExtractResumeFromMedia(params: {
  mimeType: string;
  base64Data: string;
  fileName?: string;
}): Promise<{ text: string }> {
  return postJson<{ text: string }>('/api/extract-resume', params);
}

