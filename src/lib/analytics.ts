/**
 * Non-blocking multi-provider analytics integration.
 * Loads configured tags asynchronously after first paint and tracks zero-reload SPA route changes.
 * Supported providers: Google Analytics (GA4), Microsoft Clarity, LinkedIn Insight Tag,
 * Meta/Facebook Pixel, Naver Analytics, and Adobe Analytics.
 */

interface WindowWithAnalytics extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
  _linkedin_data_partner_ids?: string[];
  lintrk?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string };
  wcs?: { inflow: () => void };
  wcs_do?: () => void;
  wcs_add?: Record<string, string>;
  adobeDataLayer?: unknown[];
}

const VALID_GA_RE = /^G-[A-Z0-9]{6,16}$/;
const VALID_ALNUM_RE = /^[A-Za-z0-9_-]{4,32}$/;
const VALID_DIGITS_RE = /^\d{5,20}$/;

let initialized = false;

function injectScriptOnce(id: string, src: string): void {
  if (document.getElementById(id)) return;
  const s = document.createElement('script');
  s.id = id;
  s.async = true;
  s.defer = true;
  s.src = src;
  document.head.appendChild(s);
}

export function initAnalyticsOnIdle(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const boot = () => {
    const w = window as WindowWithAnalytics;

    // 1. Google Analytics 4
    const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
    if (VALID_GA_RE.test(gaId)) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };
      w.gtag('js', new Date());
      w.gtag('config', gaId, { send_page_view: false });
      injectScriptOnce('cf-ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`);
    }

    // 2. Microsoft Clarity
    const clarityId = (import.meta.env.VITE_CLARITY_ID || '').trim();
    if (VALID_ALNUM_RE.test(clarityId)) {
      w.clarity =
        w.clarity ||
        function clarityQueue(...args: unknown[]) {
          const fn = w.clarity as unknown as { q?: unknown[] };
          fn.q = fn.q || [];
          fn.q.push(args);
        };
      injectScriptOnce('cf-clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`);
    }

    // 3. LinkedIn Insight Tag
    const liPartnerId = (import.meta.env.VITE_LINKEDIN_PARTNER_ID || '').trim();
    if (VALID_DIGITS_RE.test(liPartnerId)) {
      w._linkedin_data_partner_ids = w._linkedin_data_partner_ids || [];
      w._linkedin_data_partner_ids.push(liPartnerId);
      injectScriptOnce('cf-linkedin', 'https://snap.licdn.com/li.lms-analytics/insight.min.js');
    }

    // 4. Meta / Facebook Pixel
    const fbPixelId = (import.meta.env.VITE_META_PIXEL_ID || '').trim();
    if (VALID_DIGITS_RE.test(fbPixelId)) {
      if (!w.fbq) {
        const queue: unknown[] = [];
        const fbqFn: NonNullable<WindowWithAnalytics['fbq']> = Object.assign(
          (...args: unknown[]) => {
            queue.push(args);
          },
          { queue, loaded: true, version: '2.0' }
        );
        w.fbq = fbqFn;
      }
      w.fbq('init', fbPixelId);
      injectScriptOnce('cf-fbpixel', 'https://connect.facebook.net/en_US/fbevents.js');
    }

    // 5. Naver Analytics
    const naverId = (import.meta.env.VITE_NAVER_ANALYTICS_ID || '').trim();
    if (VALID_ALNUM_RE.test(naverId)) {
      w.wcs_add = w.wcs_add || {};
      w.wcs_add['wa'] = naverId;
      injectScriptOnce('cf-naver', 'https://wcs.naver.net/wcslog.js');
    }

    // 6. Adobe Analytics (Launch / Data Layer)
    const adobeUrl = (import.meta.env.VITE_ADOBE_ANALYTICS_URL || '').trim();
    if (adobeUrl.startsWith('https://')) {
      w.adobeDataLayer = w.adobeDataLayer || [];
      injectScriptOnce('cf-adobe', adobeUrl);
    }
  };

  if ('requestIdleCallback' in window) {
    (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(boot);
  } else {
    setTimeout(boot, 800);
  }
}

export function trackPageView(path: string, title: string): void {
  if (typeof window === 'undefined') return;
  const w = window as WindowWithAnalytics;

  // Google Analytics
  if (typeof w.gtag === 'function') {
    w.gtag('event', 'page_view', {
      page_path: path,
      page_title: title,
      page_location: window.location.href,
    });
  }

  // Microsoft Clarity custom route tag
  if (typeof w.clarity === 'function') {
    w.clarity('set', 'route', path);
  }

  // LinkedIn Insight
  if (typeof w.lintrk === 'function') {
    w.lintrk('track', { conversion_id: path });
  }

  // Facebook Pixel
  if (typeof w.fbq === 'function') {
    w.fbq('track', 'PageView');
  }

  // Naver Analytics
  if (w.wcs && typeof w.wcs_do === 'function') {
    w.wcs.inflow();
    w.wcs_do();
  }

  // Adobe Analytics Data Layer
  if (Array.isArray(w.adobeDataLayer)) {
    w.adobeDataLayer.push({
      event: 'pageView',
      page: { path, title },
    });
  }
}
