import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_CACHE_ENTRIES = 250;

export type PersonaMode = 'fresher' | 'employee';

interface CachedAtsAuditResult {
  overallScore: number;
  verdict: string;
  executiveSummary: string;
  sectionCompleteness: number;
  readabilityScore: number;
  formattingSafetyScore: number;
  metrics: {
    metric: string;
    score: number;
    status: string;
    keyFindings: string;
  }[];
  topFixes: {
    title: string;
    priority: string;
    reason: string;
    actions: string[];
    exampleBefore: string;
    exampleAfter: string;
  }[];
  strengths: string[];
  suggestedKeywords: string[];
  layoutTraps: string[];
  recommendations: {
    section: string;
    priority: string;
    tip: string;
  }[];
}

const atsScoreCache = new Map<string, CachedAtsAuditResult>();
const mediaExtractCache = new Map<string, { text: string }>();

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, value);
}

function normalizeCacheText(value: string): string {
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n+/g, '\n')
    .trim()
    .toLowerCase();
}

function deriveCanonicalStatus(score: number): string {
  if (score >= 86) return 'Strong';
  if (score >= 75) return 'Good';
  if (score >= 62) return 'Needs Tweaks';
  return 'Critical Gap';
}

function deriveCanonicalVerdict(score: number): string {
  if (score >= 85) return 'Strong ATS Ready';
  if (score >= 70) return 'Good Foundation';
  if (score >= 55) return 'Needs Tuning';
  return 'Critical ATS Gaps';
}

function normalizeAtsAuditResult(raw: CachedAtsAuditResult): CachedAtsAuditResult {
  const metrics = Array.isArray(raw.metrics)
    ? raw.metrics.map((m) => {
        const clampedScore = Math.max(0, Math.min(100, Math.round(Number(m.score) || 0)));
        return {
          ...m,
          score: clampedScore,
          status: deriveCanonicalStatus(clampedScore),
        };
      })
    : [];

  let computedOverall = Math.max(0, Math.min(100, Math.round(Number(raw.overallScore) || 0)));

  if (metrics.length >= 5) {
    const findMetric = (needle: string, fallbackIdx: number) =>
      metrics.find((m) => m.metric.toLowerCase().includes(needle)) ?? metrics[fallbackIdx];

    const keywordScore = findMetric('keyword', 0)?.score ?? computedOverall;
    const formatScore = findMetric('format', 1)?.score ?? computedOverall;
    const dateScore = findMetric('date', 2)?.score ?? computedOverall;
    const impactScore = findMetric('impact', 3)?.score ?? computedOverall;
    const contactScore = findMetric('contact', 4)?.score ?? computedOverall;

    let weighted = Math.round(
      keywordScore * 0.22 +
        formatScore * 0.22 +
        dateScore * 0.22 +
        impactScore * 0.2 +
        contactScore * 0.14
    );
    if (dateScore < 65 || impactScore < 55) {
      weighted = Math.min(weighted, 79);
    }
    computedOverall = Math.max(0, Math.min(100, weighted));
  }

  return {
    ...raw,
    overallScore: computedOverall,
    verdict: deriveCanonicalVerdict(computedOverall),
    metrics,
  };
}

function getConfiguredApiKeys(): string[] {
  const keys: string[] = [];
  const primary = process.env.GEMINI_API_KEY?.trim();
  if (primary && primary !== 'MY_GEMINI_API_KEY') {
    keys.push(primary);
  }

  const rawArray = process.env.GEMINI_API_KEYS?.trim();
  if (rawArray) {
    try {
      const parsed = JSON.parse(rawArray);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item.trim() && item.trim() !== 'MY_GEMINI_API_KEY') {
            if (!keys.includes(item.trim())) {
              keys.push(item.trim());
            }
          }
        }
      }
    } catch {
      // Ignore malformed GEMINI_API_KEYS JSON
    }
  }

  return keys;
}

function extractCleanAiErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const rawMsg = typeof (err as { message?: unknown }).message === 'string'
    ? (err as { message: string }).message.trim()
    : '';
  if (!rawMsg) return fallback;

  if (rawMsg.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMsg) as { error?: { message?: string }; message?: string };
      const nested = parsed?.error?.message || parsed?.message;
      if (typeof nested === 'string' && nested.trim()) {
        return nested.trim();
      }
    } catch {
      // ignore non-json message
    }
  }
  return rawMsg;
}

function getHttpStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 500;
  const e = err as { status?: number; code?: number; message?: string };
  if (typeof e.status === 'number' && e.status >= 400) return e.status;
  if (typeof e.code === 'number' && e.code >= 400) return e.code;
  const msg = (e.message || '').toLowerCase();
  if (msg.includes('503') || msg.includes('unavailable') || msg.includes('high demand')) return 503;
  if (msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('rate limit')) return 429;
  return 500;
}

function isTransientAiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const status = getHttpStatus(err);
  if (status === 429 || status === 503 || status === 502 || status === 504) return true;
  const msg = ((err as { message?: string }).message || '').toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('resource_exhausted') ||
    msg.includes('rate limit') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily') ||
    msg.includes('timeout')
  );
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AiServiceError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

async function generateWithResilience(params: {
  contents: unknown;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  primaryThinking?: ThinkingLevel;
}): Promise<string> {
  const keys = getConfiguredApiKeys();
  if (keys.length === 0) {
    throw new AiServiceError(
      'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      503
    );
  }

  const attempts: { model: string; thinkingLevel: ThinkingLevel }[] = [
    { model: MODEL_NAME, thinkingLevel: params.primaryThinking ?? ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastError: unknown = null;

  for (let keyIdx = 0; keyIdx < keys.length; keyIdx++) {
    const apiKey = keys[keyIdx];
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    for (let attemptIdx = 0; attemptIdx < attempts.length; attemptIdx++) {
      const target = attempts[attemptIdx];

      for (let retry = 0; retry < 2; retry++) {
        try {
          const response = await ai.models.generateContent({
            model: target.model,
            contents: params.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
            config: {
              systemInstruction: params.systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: params.responseSchema,
              thinkingConfig: {
                thinkingLevel: target.thinkingLevel,
              },
              seed: 42,
            },
          });

          const rawText = response.text?.trim();
          if (!rawText) {
            throw new AiServiceError('Empty response received from Gemini model.', 502);
          }
          return rawText;
        } catch (err) {
          lastError = err;
          if (!isTransientAiError(err)) {
            throw new AiServiceError(
              extractCleanAiErrorMessage(err, 'AI processing failed.'),
              getHttpStatus(err)
            );
          }
          if (retry === 0) {
            await sleepMs(650);
            continue;
          }
        }
      }
    }
  }

  const finalStatus = getHttpStatus(lastError);
  if (finalStatus === 429) {
    throw new AiServiceError(
      'AI rate limit reached (HTTP 429). Please wait a moment and try again.',
      429
    );
  }
  if (finalStatus === 503) {
    throw new AiServiceError(
      'AI service is temporarily experiencing high demand (HTTP 503). Please try again in a few seconds.',
      503
    );
  }
  throw new AiServiceError(
    extractCleanAiErrorMessage(lastError, 'AI processing failed.'),
    finalStatus
  );
}

async function generateStructuredJson<T>(
  systemInstruction: string,
  userPrompt: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const rawText = await generateWithResilience({
    contents: userPrompt,
    systemInstruction,
    responseSchema,
    primaryThinking: ThinkingLevel.LOW,
  });
  return JSON.parse(rawText) as T;
}

export async function runFitCheck(params: {
  resumeText: string;
  jobDescription: string;
  persona: PersonaMode;
}) {
  const { resumeText, jobDescription, persona } = params;

  const systemInstruction = [
    'You are CareerFit by MicroRoadmap, an expert technical and corporate recruiter and ATS analyst.',
    'Evaluate how well the candidate resume matches the target job description.',
    `The user currently selected the "${persona}" persona (${persona === 'fresher' ? 'student / campus / entry-level' : 'working professional'}).`,
    'Also detect the true career stage from the resume text (fresher vs employee).',
    'Be direct, realistic, and never hallucinate skills or metrics that are not in the resume.',
    'Identify exact matched keywords, important missing keywords from the JD, and practical JD red flags (e.g., strict years-of-experience mismatch, location/shift requirements, missing must-have certification or core stack).',
    'Keep summary to 2 clear sentences and nextSteps to 3 crisp, actionable items.',
  ].join(' ');

  const prompt = `CANDIDATE RESUME:\n${resumeText}\n\nTARGET JOB DESCRIPTION:\n${jobDescription}`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      fitScore: { type: Type.INTEGER, description: 'Overall fit score from 0 to 100.' },
      verdict: {
        type: Type.STRING,
        description: 'Must be exactly one of: Strong Fit, Tailor First, Stretch Role',
      },
      detectedPersona: {
        type: Type.STRING,
        description: 'Must be either fresher or employee based on resume evidence.',
      },
      summary: { type: Type.STRING, description: 'Two concise sentences summarizing candidate fit.' },
      keywordMatchPercent: { type: Type.INTEGER, description: 'Percentage of JD keywords covered (0-100).' },
      matchedKeywords: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Top matched skills, tools, and domain keywords found in both resume and JD.',
      },
      missingKeywords: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            keyword: { type: Type.STRING },
            importance: { type: Type.STRING, description: 'Must-have or Good-to-have' },
            reason: { type: Type.STRING, description: 'Short 1-sentence reason why the role asks for it.' },
          },
          required: ['keyword', 'importance', 'reason'],
        },
        description: 'Up to 10 important missing keywords from the JD.',
      },
      redFlags: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Up to 4 realistic JD red flags or eligibility blockers.',
      },
      nextSteps: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '3 concrete next steps before applying.',
      },
    },
    required: [
      'fitScore',
      'verdict',
      'detectedPersona',
      'summary',
      'keywordMatchPercent',
      'matchedKeywords',
      'missingKeywords',
      'redFlags',
      'nextSteps',
    ],
  };

  return generateStructuredJson(systemInstruction, prompt, schema);
}

export async function runResumeOptimize(params: {
  resumeText: string;
  jobDescription: string;
  persona: PersonaMode;
  extraAchievements?: string;
  pageLength?: 'auto' | '1-page' | '2-page';
}) {
  const { resumeText, jobDescription, persona, extraAchievements, pageLength = 'auto' } = params;

  const systemInstruction = [
    'You are CareerFit Optimizer by MicroRoadmap.',
    'Rewrite resume bullets using honest STAR structure (Situation/Task, Action, Result) tailored to the target job description.',
    'CRITICAL INTEGRITY RULE: NEVER invent fake metrics, fake percentages, fake revenue numbers, or fake user counts.',
    'If an original bullet lacks quantitative impact, keep the rewrite truthful using clear action + scope, and populate missingMetricsPrompt with a concrete question asking the user for their real numbers (and use a bracketed placeholder like [X% / N users] only if helpful, or keep phrasing clean and ask in missingMetricsPrompt).',
    `Target persona: ${persona}. Target page length preference: ${pageLength}.`,
    'Incorporate genuine missing keywords ONLY where the candidate actually has relevant experience or projects.',
  ].join(' ');

  const prompt = [
    `CANDIDATE RESUME:\n${resumeText}`,
    extraAchievements?.trim() ? `EXTRA ACHIEVEMENTS / NOTES PROVIDED BY USER:\n${extraAchievements.trim()}` : '',
    `TARGET JOB DESCRIPTION:\n${jobDescription}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      atsScoreBefore: { type: Type.INTEGER, description: 'Estimated ATS score before optimization (0-100).' },
      atsScoreAfter: { type: Type.INTEGER, description: 'Estimated ATS score after applying rewrites (0-100).' },
      keywordCoverageBefore: { type: Type.INTEGER, description: 'Keyword coverage % before (0-100).' },
      keywordCoverageAfter: { type: Type.INTEGER, description: 'Keyword coverage % after (0-100).' },
      honestSummary: {
        type: Type.STRING,
        description: 'Tailored 2-3 sentence summary grounded strictly in the user resume.',
      },
      bulletRewrites: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING, description: 'Experience, Internship, or Project name' },
            before: { type: Type.STRING, description: 'Original bullet text' },
            after: { type: Type.STRING, description: 'Honest STAR rewrite tailored to JD' },
            missingMetricsPrompt: {
              type: Type.STRING,
              description: 'Question asking user for real metric if none existed, or empty string if metric was already present.',
            },
            addedKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['section', 'before', 'after', 'missingMetricsPrompt', 'addedKeywords'],
        },
        description: '4 to 6 high-impact Before vs After bullet rewrites.',
      },
      skillsToHighlight: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Ordered list of verified skills to move higher in the Skills section.',
      },
      questionsForRealMetrics: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '3 specific questions prompting the candidate to supply real numbers before exporting.',
      },
    },
    required: [
      'atsScoreBefore',
      'atsScoreAfter',
      'keywordCoverageBefore',
      'keywordCoverageAfter',
      'honestSummary',
      'bulletRewrites',
      'skillsToHighlight',
      'questionsForRealMetrics',
    ],
  };

  return generateStructuredJson(systemInstruction, prompt, schema);
}

export async function runBuildOptimizedResume(params: {
  resumeText: string;
  jobDescription?: string;
  persona: PersonaMode;
}) {
  const { resumeText, jobDescription, persona } = params;

  const systemInstruction = [
    'You are CareerFit ATS Resume Architect by MicroRoadmap.',
    'Convert the candidate raw resume text into a clean, single-column, strictly ATS-friendly structured resume.',
    'Optimize every bullet point using crisp STAR structure (strong action verb + architecture/scope + real measurable outcome if stated in the source).',
    'CRITICAL INTEGRITY RULE: Extract all real identity/education/experience/project facts faithfully from the uploaded resume and NEVER fabricate fake percentages, metrics, employers, job titles, or degrees.',
    'Keep contact tokens like [EMAIL] or [PHONE] unchanged if present so client-side privacy masking stays intact.',
    'Deduplicate and prioritize verified technical skills cleanly.',
    jobDescription?.trim()
      ? 'Align phrasing and skill ordering toward the optional target job description using only skills supported by the resume.'
      : 'Optimize for broad ATS readability, standard section headings, and recruiter clarity.',
    `Fallback persona hint if unclear: ${persona}.`,
  ].join(' ');

  const prompt = [
    `UPLOADED RESUME CONTENT:\n${resumeText}`,
    jobDescription?.trim() ? `OPTIONAL TARGET JOB DESCRIPTION:\n${jobDescription.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      atsScoreBefore: { type: Type.INTEGER, description: 'Estimated ATS score of the raw resume (0-100).' },
      atsScoreAfter: { type: Type.INTEGER, description: 'Estimated ATS score of the optimized structured resume (0-100).' },
      detectedPersona: {
        type: Type.STRING,
        description: 'Must be either fresher or employee based on the uploaded resume.',
      },
      optimizationSummary: {
        type: Type.STRING,
        description: '1-2 concise sentences explaining how the resume was restructured and strengthened for ATS.',
      },
      resume: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Short resume document title, e.g., Full-Stack Engineer ATS Resume' },
          personalInfo: {
            type: Type.OBJECT,
            properties: {
              fullName: { type: Type.STRING },
              headline: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              location: { type: Type.STRING },
              linkedin: { type: Type.STRING },
              githubOrPortfolio: { type: Type.STRING },
            },
            required: ['fullName', 'headline', 'email', 'phone', 'location', 'linkedin', 'githubOrPortfolio'],
          },
          summary: {
            type: Type.STRING,
            description: 'ATS-ready 2-3 sentence professional summary or career objective.',
          },
          experience: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                company: { type: Type.STRING },
                location: { type: Type.STRING },
                duration: { type: Type.STRING },
                bullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['role', 'company', 'location', 'duration', 'bullets'],
            },
          },
          projects: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                techStack: { type: Type.STRING },
                link: { type: Type.STRING },
                bullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['name', 'techStack', 'link', 'bullets'],
            },
          },
          education: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                degree: { type: Type.STRING },
                institution: { type: Type.STRING },
                year: { type: Type.STRING },
                score: { type: Type.STRING },
              },
              required: ['degree', 'institution', 'year', 'score'],
            },
          },
          skills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'personalInfo', 'summary', 'experience', 'projects', 'education', 'skills'],
      },
      highlights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING },
            before: { type: Type.STRING },
            after: { type: Type.STRING },
            metricHint: { type: Type.STRING },
          },
          required: ['section', 'before', 'after', 'metricHint'],
        },
        description: 'Top 3-5 before/after bullet improvements.',
      },
    },
    required: [
      'atsScoreBefore',
      'atsScoreAfter',
      'detectedPersona',
      'optimizationSummary',
      'resume',
      'highlights',
    ],
  };

  return generateStructuredJson(systemInstruction, prompt, schema);
}

export async function runAtsScore(params: {
  resumeText: string;
  jobDescription?: string;
  persona: PersonaMode;
}) {
  const { resumeText, jobDescription, persona } = params;

  const cacheKey = [
    'v2',
    persona,
    normalizeCacheText(resumeText),
    normalizeCacheText(jobDescription || ''),
  ].join('::');

  const cached = atsScoreCache.get(cacheKey);
  if (cached) {
    setBoundedCache(atsScoreCache, cacheKey, cached);
    return cached;
  }

  const systemInstruction = [
    'You are CareerFit Senior ATS Parser & Multi-Perspective Resume Auditor by MicroRoadmap.',
    'Audit the uploaded resume strictly and realistically from 5 independent perspectives—NEVER inflate scores (do not rubber-stamp 90+ when critical gaps exist):',
    '1) Keyword & Skill Match: evaluate technical/domain keyword depth and currency for the candidate target role.',
    '2) Formatting & Structure: detect single-column readability, non-standard headers (e.g. SUMMARY PROFESSIONAL instead of PROFESSIONAL SUMMARY), separated Experience vs Projects sections that hide employer context, and concatenated/glued words from table extraction (e.g. Role: or Degree)University).',
    '3) Experience & Dates: strictly verify whether Month Year – Month Year (or YYYY – YYYY) employment start/end dates are attached to every employer so ATS timeline parsers can compute total years of experience. Missing employer dates is a Critical Gap and must pull down Experience & Dates (<= 60) and Overall Score.',
    '4) Measurable Impact: strictly check for real business/engineering outcomes (% improvement, runtime reduction, data volume, team size, revenue/cost, latency). NEVER mistake software version numbers (e.g. 7.4+, S/4HANA), years, or phone/date digits for quantified metrics.',
    '5) Contact & Essentials: check full name, target title, location, personal email vs corporate/work email, mobile number, LinkedIn URL, and formal certifications.',
    'Calibration rule: only give Overall Score >= 85 when employment dates are attached to roles, measurable metrics exist in bullets, formatting is clean, and contact essentials are complete. If dates OR metrics are missing on an experienced resume, Overall Score typically belongs in 65–79.',
    'Keep every finding, fix, and before/after example strictly grounded in the actual resume text. Never invent metrics in exampleAfter—use bracketed placeholders like [X]% or [N]+ if numbers are absent.',
    `Fallback persona context: ${persona}.`,
  ].join(' ');

  const prompt = [
    `RESUME CONTENT:\n${resumeText}`,
    jobDescription?.trim() ? `OPTIONAL TARGET JD:\n${jobDescription.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      overallScore: { type: Type.INTEGER, description: 'Honest calibrated overall ATS score 0-100.' },
      verdict: {
        type: Type.STRING,
        description: 'Short label: Strong ATS Ready, Good Foundation, Needs Tuning, or Critical ATS Gaps',
      },
      executiveSummary: {
        type: Type.STRING,
        description: '2 direct sentences stating the estimated score rationale, strongest aspect, and main blockers.',
      },
      sectionCompleteness: { type: Type.INTEGER, description: 'Section & date completeness score 0-100.' },
      readabilityScore: { type: Type.INTEGER, description: 'Measurable impact & bullet scannability score 0-100.' },
      formattingSafetyScore: { type: Type.INTEGER, description: 'ATS parser formatting safety score 0-100.' },
      metrics: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            metric: {
              type: Type.STRING,
              description:
                'One of: Keyword & Skill Match, Formatting & Structure, Experience & Dates, Measurable Impact, Contact & Essentials',
            },
            score: { type: Type.INTEGER, description: '0-100 score for this perspective.' },
            status: {
              type: Type.STRING,
              description: 'Exactly one of: Strong, Good, Needs Tweaks, Critical Gap',
            },
            keyFindings: {
              type: Type.STRING,
              description: 'Specific, evidence-based finding referencing terms/sections from this resume.',
            },
          },
          required: ['metric', 'score', 'status', 'keyFindings'],
        },
        description: 'Exactly 5 multi-perspective audit rows covering all 5 dimensions.',
      },
      topFixes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Actionable fix headline.' },
            priority: { type: Type.STRING, description: 'High, Medium, or Low' },
            reason: { type: Type.STRING, description: 'Why ATS systems or recruiters penalize this gap.' },
            actions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2-3 specific steps referencing exact companies, headers, or lines in the resume.',
            },
            exampleBefore: {
              type: Type.STRING,
              description: 'Actual phrase, header, or snippet from the resume needing improvement (or empty string).',
            },
            exampleAfter: {
              type: Type.STRING,
              description: 'Improved ATS-friendly rewrite or standardized format using honest [X]% placeholders if metrics missing (or empty string).',
            },
          },
          required: ['title', 'priority', 'reason', 'actions', 'exampleBefore', 'exampleAfter'],
        },
        description: '3 to 5 prioritized fixes to push score above 90.',
      },
      strengths: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '2 to 4 concrete strengths found in the resume.',
      },
      suggestedKeywords: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: '4 to 8 high-search complementary keywords for this candidate domain if applicable to their work.',
      },
      layoutTraps: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Detected formatting, glued-text, or timeline traps.',
      },
      recommendations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING },
            priority: { type: Type.STRING, description: 'High, Medium, or Low' },
            tip: { type: Type.STRING },
          },
          required: ['section', 'priority', 'tip'],
        },
      },
    },
    required: [
      'overallScore',
      'verdict',
      'executiveSummary',
      'sectionCompleteness',
      'readabilityScore',
      'formattingSafetyScore',
      'metrics',
      'topFixes',
      'strengths',
      'suggestedKeywords',
      'layoutTraps',
      'recommendations',
    ],
  };

  const rawText = await generateWithResilience({
    contents: prompt,
    systemInstruction,
    responseSchema: schema,
    primaryThinking: ThinkingLevel.LOW,
  });
  const parsed = JSON.parse(rawText) as CachedAtsAuditResult;
  const normalized = normalizeAtsAuditResult(parsed);
  setBoundedCache(atsScoreCache, cacheKey, normalized);
  return normalized;
}

export async function runImproveBullet(params: {
  bullet: string;
  roleContext?: string;
  targetJob?: string;
  persona: PersonaMode;
}) {
  const { bullet, roleContext, targetJob, persona } = params;

  const systemInstruction = [
    'You are CareerFit Bullet Editor.',
    'Rewrite a single resume bullet into concise, punchy STAR format (1-2 lines max).',
    'NEVER invent numbers, percentages, or dollar amounts that are not in the input.',
    'If no metric is given, improve verb strength and clarity, and provide a short metricQuestion asking the user for real scale or outcome.',
    `Persona: ${persona}.`,
  ].join(' ');

  const prompt = [
    `ORIGINAL BULLET: ${bullet}`,
    roleContext ? `ROLE / PROJECT CONTEXT: ${roleContext}` : '',
    targetJob ? `TARGET JOB TITLE / CONTEXT: ${targetJob}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      improvedBullet: { type: Type.STRING, description: 'Improved single resume bullet point.' },
      metricQuestion: {
        type: Type.STRING,
        description: 'Short question asking for a real metric if missing, or empty string if already quantified.',
      },
    },
    required: ['improvedBullet', 'metricQuestion'],
  };

  return generateStructuredJson(systemInstruction, prompt, schema);
}

const SUPPORTED_MEDIA_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
]);

export async function runExtractResumeFromMedia(params: {
  mimeType: string;
  base64Data: string;
  fileName?: string;
}): Promise<{ text: string }> {
  const { mimeType, base64Data, fileName } = params;

  if (!SUPPORTED_MEDIA_MIME_TYPES.has(mimeType)) {
    throw new AiServiceError(
      'Unsupported file format for visual extraction. Please upload a PDF, PNG, JPG, JPEG, or WEBP file.',
      400
    );
  }

  const mediaCacheKey = `${mimeType}::${base64Data.length}::${base64Data}`;
  const cachedMedia = mediaExtractCache.get(mediaCacheKey);
  if (cachedMedia) {
    setBoundedCache(mediaExtractCache, mediaCacheKey, cachedMedia);
    return cachedMedia;
  }

  const systemInstruction = [
    'You are an accurate OCR and resume text extraction engine.',
    'Transcribe all visible resume content from the attached image or PDF document verbatim into clean plain text.',
    'Preserve logical section order (Name, Contact Info, Summary, Skills, Experience, Projects, Education, Certifications) and bullet points.',
    'Do not summarize, invent, or add commentary. If the file contains no readable resume or document text (for example a blank page or unrelated photo), return {"isReadableResume": false, "extractedText": "", "reason": "No readable resume text was detected in this file."}.',
  ].join(' ');

  const schema = {
    type: Type.OBJECT,
    properties: {
      isReadableResume: {
        type: Type.BOOLEAN,
        description: 'True if readable resume or job document text is present.',
      },
      extractedText: {
        type: Type.STRING,
        description: 'Clean verbatim plain-text transcription of the document.',
      },
      reason: {
        type: Type.STRING,
        description: 'Short explanation if isReadableResume is false.',
      },
    },
    required: ['isReadableResume', 'extractedText', 'reason'],
  };

  const rawText = await generateWithResilience({
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: `Extract all readable text from this uploaded file (${fileName || 'resume'}). Return strictly structured JSON.`,
        },
      ],
    },
    systemInstruction,
    responseSchema: schema,
    primaryThinking: ThinkingLevel.LOW,
  });

  const parsed = JSON.parse(rawText) as {
    isReadableResume?: boolean;
    extractedText?: string;
    reason?: string;
  };

  const extracted = (parsed.extractedText || '').trim();
  if (!parsed.isReadableResume || extracted.length < 20) {
    throw new AiServiceError(
      parsed.reason?.trim() ||
        'Could not detect readable resume text in this image/PDF. Please upload a clearer image or paste text manually.',
      422
    );
  }

  const result = { text: extracted };
  setBoundedCache(mediaExtractCache, mediaCacheKey, result);
  return result;
}

