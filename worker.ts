import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

export interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_API_KEYS?: string;
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
}

function getConfiguredApiKeys(env: Env): string[] {
  const keys: string[] = [];
  const primary = env.GEMINI_API_KEY?.trim();
  if (primary && primary !== 'MY_GEMINI_API_KEY') {
    keys.push(primary);
  }

  const rawArray = env.GEMINI_API_KEYS?.trim();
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
      // Ignore
    }
  }

  return keys;
}

function sanitizeInput(value: unknown, maxLen = 28000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function parsePersona(value: unknown): 'fresher' | 'employee' {
  return value === 'employee' ? 'employee' : 'fresher';
}

async function generateStructuredJson<T>(
  env: Env,
  systemInstruction: string,
  userPrompt: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const keys = getConfiguredApiKeys(env);
  if (keys.length === 0) {
    throw new Error('Gemini API key is not configured in Cloudflare secrets (GEMINI_API_KEY).');
  }

  let lastError: unknown = null;

  for (let i = 0; i < keys.length; i++) {
    const apiKey = keys[i];
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'careerfit-cloudflare-worker',
        },
      },
    });

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Empty response received from Gemini model.');
      }

      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if ((msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) && i < keys.length - 1) {
        continue;
      }
      break;
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'AI processing failed.');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Serve static client assets (SPA) if running as a Cloudflare Worker with static assets
    if (!path.startsWith('/api/')) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response('Not found', { status: 404, headers: corsHeaders });
    }

    try {
      if (path === '/api/health') {
        return Response.json({ ok: true, service: 'careerfit-cloudflare-worker' }, { headers: corsHeaders });
      }

      if (request.method !== 'POST') {
        return new Response('Method not allowed', { status: 405, headers: corsHeaders });
      }

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

      if (path === '/api/fit-check') {
        const resumeText = sanitizeInput(body.resumeText);
        const jobDescription = sanitizeInput(body.jobDescription);
        const persona = parsePersona(body.persona);

        if (resumeText.length < 30 || jobDescription.length < 30) {
          return Response.json(
            { error: 'Please provide both resume and job description (at least 30 chars each).' },
            { status: 400, headers: corsHeaders }
          );
        }

        const systemInstruction = [
          'You are CareerFit by MicroRoadmap, an expert recruiter and ATS analyst.',
          `Persona: ${persona}. Evaluate match score, missing keywords, and eligibility red flags.`,
        ].join(' ');

        const prompt = `CANDIDATE RESUME:\n${resumeText}\n\nTARGET JOB DESCRIPTION:\n${jobDescription}`;
        const schema = {
          type: Type.OBJECT,
          properties: {
            fitScore: { type: Type.INTEGER },
            verdict: { type: Type.STRING },
            detectedPersona: { type: Type.STRING },
            summary: { type: Type.STRING },
            keywordMatchPercent: { type: Type.INTEGER },
            matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  keyword: { type: Type.STRING },
                  importance: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['keyword', 'importance', 'reason'],
              },
            },
            redFlags: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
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

        const result = await generateStructuredJson(env, systemInstruction, prompt, schema);
        return Response.json(result, { headers: corsHeaders });
      }

      if (path === '/api/optimize') {
        const resumeText = sanitizeInput(body.resumeText);
        const jobDescription = sanitizeInput(body.jobDescription);
        const extraAchievements = sanitizeInput(body.extraAchievements, 5000);
        const persona = parsePersona(body.persona);
        const pageLength = body.pageLength === '1-page' || body.pageLength === '2-page' ? body.pageLength : 'auto';

        if (resumeText.length < 30 || jobDescription.length < 30) {
          return Response.json(
            { error: 'Please provide resume and job description before optimizing.' },
            { status: 400, headers: corsHeaders }
          );
        }

        const systemInstruction = [
          'You are CareerFit Optimizer by MicroRoadmap.',
          'Rewrite resume bullets using honest STAR structure without inventing fake metrics.',
          `Persona: ${persona}. Page length: ${pageLength}.`,
        ].join(' ');

        const prompt = [
          `CANDIDATE RESUME:\n${resumeText}`,
          extraAchievements ? `EXTRA NOTES:\n${extraAchievements}` : '',
          `TARGET JOB DESCRIPTION:\n${jobDescription}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const schema = {
          type: Type.OBJECT,
          properties: {
            atsScoreBefore: { type: Type.INTEGER },
            atsScoreAfter: { type: Type.INTEGER },
            keywordCoverageBefore: { type: Type.INTEGER },
            keywordCoverageAfter: { type: Type.INTEGER },
            honestSummary: { type: Type.STRING },
            bulletRewrites: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  section: { type: Type.STRING },
                  before: { type: Type.STRING },
                  after: { type: Type.STRING },
                  missingMetricsPrompt: { type: Type.STRING },
                  addedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['section', 'before', 'after', 'missingMetricsPrompt', 'addedKeywords'],
              },
            },
            skillsToHighlight: { type: Type.ARRAY, items: { type: Type.STRING } },
            questionsForRealMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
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

        const result = await generateStructuredJson(env, systemInstruction, prompt, schema);
        return Response.json(result, { headers: corsHeaders });
      }

      if (path === '/api/build-optimized-resume') {
        const resumeText = sanitizeInput(body.resumeText);
        const jobDescription = sanitizeInput(body.jobDescription);
        const persona = parsePersona(body.persona);

        if (resumeText.length < 30) {
          return Response.json(
            { error: 'Please provide resume text (at least 30 chars).' },
            { status: 400, headers: corsHeaders }
          );
        }

        const systemInstruction = [
          'You are CareerFit ATS Resume Architect.',
          'Convert the uploaded raw resume text into a clean, single-column, strictly ATS-friendly structured resume JSON.',
          'Extract all real facts accurately and never fabricate data.',
        ].join(' ');

        const prompt = [
          `UPLOADED RESUME:\n${resumeText}`,
          jobDescription ? `TARGET JD:\n${jobDescription}` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const schema = {
          type: Type.OBJECT,
          properties: {
            atsScoreBefore: { type: Type.INTEGER },
            atsScoreAfter: { type: Type.INTEGER },
            detectedPersona: { type: Type.STRING },
            optimizationSummary: { type: Type.STRING },
            resume: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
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
                summary: { type: Type.STRING },
                experience: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      role: { type: Type.STRING },
                      company: { type: Type.STRING },
                      location: { type: Type.STRING },
                      duration: { type: Type.STRING },
                      bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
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
                      bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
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
                skills: { type: Type.ARRAY, items: { type: Type.STRING } },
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
            },
          },
          required: ['atsScoreBefore', 'atsScoreAfter', 'detectedPersona', 'optimizationSummary', 'resume', 'highlights'],
        };

        const result = await generateStructuredJson(env, systemInstruction, prompt, schema);
        return Response.json(result, { headers: corsHeaders });
      }

      if (path === '/api/ats-score') {
        const resumeText = sanitizeInput(body.resumeText);
        const jobDescription = sanitizeInput(body.jobDescription);
        const persona = parsePersona(body.persona);

        if (resumeText.length < 30) {
          return Response.json({ error: 'Please add resume content.' }, { status: 400, headers: corsHeaders });
        }

        const systemInstruction = 'You are CareerFit ATS Parser & Formatting Auditor.';
        const prompt = `RESUME CONTENT:\n${resumeText}\n\nTARGET JD:\n${jobDescription}`;
        const schema = {
          type: Type.OBJECT,
          properties: {
            overallScore: { type: Type.INTEGER },
            sectionCompleteness: { type: Type.INTEGER },
            readabilityScore: { type: Type.INTEGER },
            formattingSafetyScore: { type: Type.INTEGER },
            layoutTraps: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  section: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  tip: { type: Type.STRING },
                },
                required: ['section', 'priority', 'tip'],
              },
            },
          },
          required: [
            'overallScore',
            'sectionCompleteness',
            'readabilityScore',
            'formattingSafetyScore',
            'layoutTraps',
            'recommendations',
          ],
        };

        const result = await generateStructuredJson(env, systemInstruction, prompt, schema);
        return Response.json(result, { headers: corsHeaders });
      }

      if (path === '/api/improve-bullet') {
        const bullet = sanitizeInput(body.bullet);
        const roleContext = sanitizeInput(body.roleContext);
        const targetJob = sanitizeInput(body.targetJob);
        const persona = parsePersona(body.persona);

        const systemInstruction = 'You are CareerFit Bullet Editor. Rewrite a single resume bullet into punchy STAR format.';
        const prompt = `ORIGINAL: ${bullet}\nROLE: ${roleContext}\nJOB: ${targetJob}`;
        const schema = {
          type: Type.OBJECT,
          properties: {
            improvedBullet: { type: Type.STRING },
            metricQuestion: { type: Type.STRING },
          },
          required: ['improvedBullet', 'metricQuestion'],
        };

        const result = await generateStructuredJson(env, systemInstruction, prompt, schema);
        return Response.json(result, { headers: corsHeaders });
      }

      return new Response('Not found', { status: 404, headers: corsHeaders });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return Response.json({ error: msg }, { status: 500, headers: corsHeaders });
    }
  },
};
