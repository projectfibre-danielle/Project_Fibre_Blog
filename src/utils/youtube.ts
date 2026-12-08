import { BlogVideoData } from '../types/blog';

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export function extractYouTubeId(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();

    if (host === 'youtu.be' || host === 'www.youtu.be') {
      const candidate = url.pathname.replace(/^\/+/, '').split('/')[0];
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }
      const parts = url.pathname.replace(/^\/+/, '').split('/');
      if (
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') &&
        parts[1] &&
        YOUTUBE_ID_REGEX.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function extractFirstYouTubeFromMarkdown(markdown: string): string | null {
  if (typeof markdown !== 'string' || !markdown.trim()) return null;

  const iframeRegex = /<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = iframeRegex.exec(markdown)) !== null) {
    const id = extractYouTubeId(match[1]);
    if (id) return id;
  }

  return null;
}

export function buildYouTubeVideoData(options: {
  rawSource?: unknown;
  markdownBody: string;
  postTitle: string;
  postDescription: string;
  uploadDate: string;
  customTitle?: unknown;
  customDescription?: unknown;
  customThumbnail?: unknown;
  customUploadDate?: unknown;
  customDuration?: unknown;
}): BlogVideoData | undefined {
  const explicitId = extractYouTubeId(options.rawSource);
  const inlineId = extractFirstYouTubeFromMarkdown(options.markdownBody);
  const id = explicitId || inlineId;
  if (!id) return undefined;

  const isInlineInMarkdown =
    Boolean(inlineId && inlineId === id) ||
    new RegExp(
      `<iframe\\b[^>]*\\bsrc=["'][^"']*${id}[^"']*["']`,
      'i'
    ).test(options.markdownBody);

  const customThumb =
    typeof options.customThumbnail === 'string' &&
    /^https?:\/\//i.test(options.customThumbnail.trim())
      ? [options.customThumbnail.trim()]
      : [];

  const thumbnailUrl = [
    ...customThumb,
    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  ];

  return {
    id,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    contentUrl: `https://www.youtube.com/watch?v=${id}`,
    thumbnailUrl,
    title:
      typeof options.customTitle === 'string' && options.customTitle.trim()
        ? options.customTitle.trim()
        : `${options.postTitle} — Video Walkthrough`,
    description:
      typeof options.customDescription === 'string' &&
      options.customDescription.trim()
        ? options.customDescription.trim()
        : options.postDescription,
    uploadDate:
      typeof options.customUploadDate === 'string' &&
      options.customUploadDate.trim()
        ? options.customUploadDate.trim()
        : options.uploadDate,
    duration:
      typeof options.customDuration === 'string' &&
      options.customDuration.trim()
        ? options.customDuration.trim()
        : undefined,
    isInlineInMarkdown,
  };
}
