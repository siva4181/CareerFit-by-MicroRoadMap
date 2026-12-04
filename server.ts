import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiServiceError,
  runAtsScore,
  runBuildOptimizedResume,
  runExtractResumeFromMedia,
  runFitCheck,
  runImproveBullet,
  runResumeOptimize,
  type PersonaMode,
} from './server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_LENGTH = 28000;

function sanitizeTextInput(value: unknown, maxLen = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function parsePersona(value: unknown): PersonaMode {
  return value === 'employee' ? 'employee' : 'fresher';
}

async function startServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'careerfit-api' });
  });

  app.post('/api/fit-check', async (req, res) => {
    try {
      const resumeText = sanitizeTextInput(req.body?.resumeText);
      const jobDescription = sanitizeTextInput(req.body?.jobDescription);
      const persona = parsePersona(req.body?.persona);

      if (resumeText.length < 30 || jobDescription.length < 30) {
        res.status(400).json({
          error: 'Please provide both your resume text and the target job description (at least 30 characters each).',
        });
        return;
      }

      const result = await runFitCheck({ resumeText, jobDescription, persona });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to analyze fit check right now.' });
    }
  });

  app.post('/api/optimize', async (req, res) => {
    try {
      const resumeText = sanitizeTextInput(req.body?.resumeText);
      const jobDescription = sanitizeTextInput(req.body?.jobDescription);
      const extraAchievements = sanitizeTextInput(req.body?.extraAchievements, 5000);
      const persona = parsePersona(req.body?.persona);
      const rawLen = req.body?.pageLength;
      const pageLength = rawLen === '1-page' || rawLen === '2-page' ? rawLen : 'auto';

      if (resumeText.length < 30 || jobDescription.length < 30) {
        res.status(400).json({
          error: 'Please provide both your resume text and the target job description before optimizing.',
        });
        return;
      }

      const result = await runResumeOptimize({
        resumeText,
        jobDescription,
        persona,
        extraAchievements,
        pageLength,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to optimize resume right now.' });
    }
  });

  app.post('/api/build-optimized-resume', async (req, res) => {
    try {
      const resumeText = sanitizeTextInput(req.body?.resumeText);
      const jobDescription = sanitizeTextInput(req.body?.jobDescription);
      const persona = parsePersona(req.body?.persona);

      if (resumeText.length < 30) {
        res.status(400).json({
          error: 'Please upload or paste resume content (at least 30 characters) to optimize.',
        });
        return;
      }

      const result = await runBuildOptimizedResume({
        resumeText,
        jobDescription,
        persona,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to build optimized ATS resume right now.' });
    }
  });

  app.post('/api/ats-score', async (req, res) => {
    try {
      const resumeText = sanitizeTextInput(req.body?.resumeText);
      const jobDescription = sanitizeTextInput(req.body?.jobDescription);
      const persona = parsePersona(req.body?.persona);

      if (resumeText.length < 30) {
        res.status(400).json({
          error: 'Please add resume content before running an ATS score audit.',
        });
        return;
      }

      const result = await runAtsScore({ resumeText, jobDescription, persona });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to run ATS audit right now.' });
    }
  });

  app.post('/api/improve-bullet', async (req, res) => {
    try {
      const bullet = sanitizeTextInput(req.body?.bullet, 1200);
      const roleContext = sanitizeTextInput(req.body?.roleContext, 400);
      const targetJob = sanitizeTextInput(req.body?.targetJob, 400);
      const persona = parsePersona(req.body?.persona);

      if (bullet.length < 8) {
        res.status(400).json({
          error: 'Please enter a bullet point with at least 8 characters to improve.',
        });
        return;
      }

      const result = await runImproveBullet({ bullet, roleContext, targetJob, persona });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to improve bullet right now.' });
    }
  });

  app.post('/api/extract-resume', async (req, res) => {
    try {
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
      const fileName = sanitizeTextInput(req.body?.fileName, 200);

      if (!mimeType || !base64Data) {
        res.status(400).json({
          error: 'Missing file payload for resume extraction.',
        });
        return;
      }

      // Base64 of 5MB binary file is ~6.8MB
      if (base64Data.length > 7_500_000) {
        res.status(413).json({
          error: 'File exceeds the 5 MB limit. Please upload a smaller resume file.',
        });
        return;
      }

      const result = await runExtractResumeFromMedia({ mimeType, base64Data, fileName });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Unable to extract text from this file right now.' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrEnabled =
      process.env.ENABLE_HMR === 'true' && process.env.DISABLE_HMR !== 'true';

    if (!hmrEnabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled ? { server: httpServer } : false,
        ws: hmrEnabled ? undefined : false,
        watch: hmrEnabled ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const fs = await import('fs');
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const baseHtml = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, 'utf-8') : '';

    const routeSeoMap: Record<string, { title: string; description: string }> = {
      '/features': {
        title: 'Features – Fit Score, Keyword Tracker & Live ATS Builder',
        description:
          'Explore Should I Apply fit scoring, honest STAR bullet rewrites, MicroRoadmap skill-gap links, and split-screen ATS resume building.',
      },
      '/templates': {
        title: 'Free ATS-Safe Resume Templates – No Sign-Up PDF Download',
        description:
          'Preview and download 4 single-column ATS-safe resume templates including Classic Professional, Modern Tech, Minimal, and 1-Page Campus.',
      },
      '/ats-checker': {
        title: 'AI ATS Resume Score Online | Instant Resume & CV Scanner',
        description:
          'Check your ATS resume score online for free. Upload your PDF, Word, or image resume to get an instant ATS compatibility score, keyword gap report, and formatting tips.',
      },
      '/resources': {
        title: 'CareerFit Resources – Practical ATS & Resume Guides',
        description:
          'Actionable guides on beating ATS screening, improving your ATS score, fresher resume formats in India, SWE resumes, and cover letter fixes.',
      },
    };

    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const seo = routeSeoMap[req.path];
      if (!seo || !baseHtml) {
        res.sendFile(indexHtmlPath);
        return;
      }
      const origin = process.env.APP_URL?.trim() || `${req.protocol}://${req.get('host') || 'resume.microroadmap.com'}`;
      const canonical = `${origin.replace(/\/$/, '')}${req.path}`;
      const safeTitle = seo.title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const safeDesc = seo.description.replace(/"/g, '&quot;');
      const html = baseHtml
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
        .replace(
          /<meta name="description" content="[^"]*" \/>/,
          `<meta name="description" content="${safeDesc}" />`
        )
        .replace(
          /<link rel="canonical" href="[^"]*" \/>/,
          `<link rel="canonical" href="${canonical}" />`
        );
      res.type('html').send(html);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerFit server listening on http://localhost:${PORT}`);
  });
}

startServer();
