/**
 * Strict input & URL sanitization helpers to prevent XSS or unsafe link injection.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizePlainText(input: string, maxLength = 25000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_RE, '')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '‹' : '›'))
    .slice(0, maxLength);
}

export function sanitizeSingleLine(input: string, maxLength = 300): string {
  return sanitizePlainText(input, maxLength).replace(/[\r\n]+/g, ' ').trim();
}

export function sanitizeSafeHref(rawUrl: string): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject dangerous schemes explicitly
  const lowered = trimmed.toLowerCase().replace(/\s+/g, '');
  if (
    lowered.startsWith('javascript:') ||
    lowered.startsWith('data:') ||
    lowered.startsWith('vbscript:')
  ) {
    return null;
  }

  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return trimmed;
  }

  // Handle domain-like inputs such as linkedin.com/in/user or github.com/user
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return null;
}

export function anonymizePiiForAi(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email-redacted]')
    .replace(/(\+?\d[\d\s-]{7,14}\d)/g, '[phone-redacted]');
}
