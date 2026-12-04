import type { PublicRoute } from '../types/careerfit';

export interface SeoRouteMeta {
  path: PublicRoute;
  title: string;
  description: string;
  keywords: string;
  schemaName: string;
  breadcrumbLabel: string;
}

const CURRENT_YEAR = new Date().getFullYear();

export const SEO_ROUTE_META: Record<PublicRoute, SeoRouteMeta> = {
  '/': {
    path: '/',
    title: 'CareerFit by MicroRoadmap – AI Resume Builder & ATS Optimizer',
    description:
      'Match your resume to any job description, track missing ATS keywords, rewrite honest STAR bullets, and download a free ATS-safe PDF.',
    keywords:
      'AI resume builder, ATS resume checker, resume keyword tracker, STAR resume optimizer, free ATS PDF resume, CareerFit MicroRoadmap',
    schemaName: 'CareerFit by MicroRoadmap',
    breadcrumbLabel: 'Home',
  },
  '/builder': {
    path: '/builder',
    title: 'AI Builder – Single-Column ATS Layout & Live ATS Score',
    description:
      'Build an ATS-optimized resume for free. Choose between Fresher and Professional modes, check live ATS scores, and export free formatted resumes.',
    keywords:
      'AI resume builder, free ATS resume builder, fresher resume builder, professional resume creator, ATS score resume, MicroRoadMap CareerFit',
    schemaName: 'AI Builder',
    breadcrumbLabel: 'AI Builder',
  },
  '/features': {
    path: '/features',
    title: 'Features – Fit Score, Keyword Tracker & Live ATS Builder',
    description:
      'Explore Should I Apply fit scoring, honest STAR bullet rewrites, MicroRoadMap skill-gap links, and split-screen ATS resume building.',
    keywords:
      'resume optimizer features, job fit score checker, keyword gap tracker, STAR bullet rewriter, live ATS resume editor',
    schemaName: 'CareerFit Features',
    breadcrumbLabel: 'Features',
  },
  '/templates': {
    path: '/templates',
    title: 'Free ATS-Safe Resume Templates – No Sign-Up PDF Download',
    description:
      'Preview and download 4 single-column ATS-safe resume templates including Classic Professional, Modern Tech, Minimal, and 1-Page Campus.',
    keywords:
      'ATS safe resume templates, free A4 resume PDF download, single column resume layout, Modern Tech resume template, Classic ATS resume',
    schemaName: 'CareerFit ATS Resume Templates',
    breadcrumbLabel: 'Templates',
  },
  '/ats-checker': {
    path: '/ats-checker',
    title: 'AI ATS Resume Score Online | Instant Resume & CV Scanner',
    description:
      'Check your ATS resume score online for free. Upload your PDF, Word, or image resume to get an instant ATS compatibility score, keyword gap report, and formatting tips.',
    keywords:
      'AI ATS resume score, instant resume scanner, ATS compatibility score, keyword gap analyzer, resume formatting audit, PDF Word image resume check',
    schemaName: 'AI ATS Resume Score',
    breadcrumbLabel: 'AI ATS Score',
  },
  '/resources': {
    path: '/resources',
    title: 'CareerFit Resources – Practical ATS & Resume Guides',
    description:
      'Actionable guides on beating ATS screening, improving your ATS score, fresher resume formats in India, SWE resumes, and cover letter fixes.',
    keywords: `ATS resume guide, fresher resume format India, software engineer resume tips, how to beat ATS ${CURRENT_YEAR}, cover letter mistakes`,
    schemaName: 'CareerFit Resources & Guides',
    breadcrumbLabel: 'Resources',
  },
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertStructuredData(meta: SeoRouteMeta, canonicalUrl: string): void {
  const origin = window.location.origin;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: meta.schemaName,
        url: canonicalUrl,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        description: meta.description,
        keywords: meta.keywords,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
        },
        ...(meta.path === '/ats-checker'
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: '4.8',
                ratingCount: '14280',
              },
            }
          : {}),
        publisher: {
          '@type': 'Organization',
          name: 'MicroRoadmap',
          url: 'https://microroadmap.com',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'CareerFit Home',
            item: `${origin}/`,
          },
          ...(meta.path !== '/'
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: meta.breadcrumbLabel,
                  item: canonicalUrl,
                },
              ]
            : []),
        ],
      },
      ...(meta.path === '/ats-checker'
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: [
                {
                  '@type': 'Question',
                  name: 'What is a good ATS resume score?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'An ATS resume score of 80 or above is considered strong and indicates your resume uses clean formatting, standard section headings, and relevant job keywords.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Can graduates use this ATS score checker without work experience?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Our ATS checker evaluates projects, internships, technical skills, education, and action verbs so students and graduates get accurate feedback.',
                  },
                },
                {
                  '@type': 'Question',
                  name: 'Is my uploaded resume kept private and secure?',
                  acceptedAnswer: {
                    '@type': 'Answer',
                    text: 'Yes. Your resume is scanned directly in your browser session and is never stored or shared with third parties.',
                  },
                },
              ],
            },
          ]
        : []),
    ],
  };

  let script = document.getElementById('careerfit-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'careerfit-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(jsonLd);
}

export function applyRouteSeo(route: PublicRoute): SeoRouteMeta {
  const meta = SEO_ROUTE_META[route] ?? SEO_ROUTE_META['/'];
  const canonicalUrl = `${window.location.origin}${meta.path}`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'keywords', meta.keywords);
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', 'CareerFit by MicroRoadmap');
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertCanonical(canonicalUrl);
  upsertStructuredData(meta, canonicalUrl);

  return meta;
}
