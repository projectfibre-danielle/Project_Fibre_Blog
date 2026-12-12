export function resolvePostAssetUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Reject protocol-relative URLs and unsafe protocols (javascript:, data:, vbscript:, etc.)
  if (trimmed.startsWith('//')) return undefined;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
  }

  // Normalize Windows slashes, leading ./, and optional public/ prefix
  let cleanPath = trimmed.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
  if (cleanPath.startsWith('/public/')) {
    cleanPath = cleanPath.slice('/public/'.length);
  } else if (cleanPath.startsWith('public/')) {
    cleanPath = cleanPath.slice('public/'.length);
  }

  const withoutLeadingSlashes = cleanPath.replace(/^\/+/, '');
  if (!withoutLeadingSlashes) return undefined;

  const segments = withoutLeadingSlashes.split('/');
  if (segments.some((seg) => seg === '..' || seg === '.')) {
    return undefined;
  }

  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  return `${base}/${withoutLeadingSlashes}`;
}
