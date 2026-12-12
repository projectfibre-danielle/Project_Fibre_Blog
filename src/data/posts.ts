import {
  AuthorProfile,
  BlogFaqItem,
  BlogPost,
  CraftCategory,
  GaugeSpec,
} from '../types/blog';
import { resolvePostAssetUrl } from '../utils/media';
import { buildYouTubeVideoData } from '../utils/youtube';
import postsData from './posts.json';

export const DEFAULT_AUTHOR: AuthorProfile = {
  name: 'Danielle',
  role: 'Founder of Project Fibre: Blog · Weaver, Spinner, Knitter, Crocheter, Cross Stitcher, Needlepointer, Tambour Crocheter, Embroiderer & Bead Weaver',
};

const VALID_CATEGORIES: CraftCategory[] = [
  'Weaving',
  'Handspun',
  'Knitwear',
  'Crochet',
  'Cross Stitch',
  'Embroidery',
  'Natural Dye',
  'Pattern Notes',
];

function stripMarkdownAndHtml(raw: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  return raw
    .replace(/\[\[\s*(?:interactive-draft|weaving-draft|weave-callout|open-in-weave)\s*\]\]/gi, ' ')
    .replace(/\{\{\s*(?:interactive-draft|weaving-draft)\s*\}\}/gi, ' ')
    .replace(/^\s*(?:<p(?:\s+[^>]*)?>\s*)?(?:\[\s*toc\s*\]|<!--\s*toc\s*-->)(?:\s*<\/p>)?\s*$/gim, ' ')
    .replace(/<interactive-draft[^>]*>[\s\S]*?<\/interactive-draft>/gi, ' ')
    .replace(/<weave-callout[^>]*>[\s\S]*?<\/weave-callout>/gi, ' ')
    .replace(/<kit-embed[^>]*>[\s\S]*?<\/kit-embed>/gi, ' ')
    .replace(/<kit-form[^>]*>[\s\S]*?<\/kit-form>/gi, ' ')
    .replace(/<form[\s\S]*?<\/form>/gi, ' ')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, ' ')
    .replace(/<video[\s\S]*?<\/video>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/\[!(?:NOTE|TIP|WARNING|CAUTION|IMPORTANT|QUICK-ANSWER|SUMMARY)\]/gi, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*_]{3,}\s*$/gm, ' ')
    .replace(/[*_~]+/g, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const ABBREVIATIONS = new Set([
  'e.g',
  'i.e',
  'etc',
  'vs',
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'st',
  'no',
  'vol',
  'fig',
]);

function extractFirstTwoSentences(rawMarkdown: string, fallbackSummary: string): string {
  // Remove standalone Markdown heading lines before extracting opening prose sentences
  const proseCandidate = stripMarkdownAndHtml(
    rawMarkdown.replace(/^\s*#{1,6}\s+.*$/gm, ' ')
  );
  const prose = proseCandidate || stripMarkdownAndHtml(rawMarkdown) || fallbackSummary;
  if (!prose) return '';

  const terminatorRegex = /([.!?]+)(?:["')\]”’]*)(?=\s|$)/g;
  let sentenceCount = 0;
  let cutIndex = -1;
  let match: RegExpExecArray | null;

  while ((match = terminatorRegex.exec(prose)) !== null) {
    const punct = match[1];
    const endIdx = match.index + match[0].length;

    if (punct === '.') {
      const before = prose.slice(0, match.index);
      const tokenMatch = before.match(/([A-Za-z.]+)$/);
      const token = tokenMatch ? tokenMatch[1].toLowerCase() : '';
      if (token && (ABBREVIATIONS.has(token) || /^[a-z](?:\.[a-z])+$/.test(token))) {
        continue;
      }
    }

    sentenceCount += 1;
    cutIndex = endIdx;
    if (sentenceCount >= 2) {
      break;
    }
  }

  const rawSlice = (cutIndex > 0 ? prose.slice(0, cutIndex) : prose).trim();
  if (!rawSlice) return '';

  return `${rawSlice.replace(/\.+$/, '').trimEnd()}...`;
}

function extractFirstImageFromMarkdown(raw: string): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;

  const mdImgRegex = /!\[[^\]]*\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g;
  const htmlImgRegex = /<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;

  const mdMatch = mdImgRegex.exec(raw);
  const htmlMatch = htmlImgRegex.exec(raw);

  if (mdMatch && htmlMatch) {
    const chosen = mdMatch.index <= htmlMatch.index ? mdMatch[1] : htmlMatch[1];
    return resolvePostAssetUrl(chosen);
  }
  if (mdMatch) {
    return resolvePostAssetUrl(mdMatch[1]);
  }
  if (htmlMatch) {
    return resolvePostAssetUrl(htmlMatch[1]);
  }
  return undefined;
}

function normalizeCategory(rawCategory: unknown): CraftCategory {
  if (typeof rawCategory === 'string' && rawCategory.trim()) {
    const cleaned = rawCategory.trim().toLowerCase();
    const matched = VALID_CATEGORIES.find((c) => c.toLowerCase() === cleaned);
    if (matched) return matched;
    return rawCategory
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return 'Pattern Notes';
}

function normalizeSlug(rawSlug: unknown, title: string, index: number): string {
  if (typeof rawSlug === 'string' && rawSlug.trim()) {
    return rawSlug.trim();
  }
  const generated = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return generated || `post-${index + 1}`;
}

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatReadableDate(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(trimmed)) {
    return formatDisplayDate(trimmed.slice(0, 10));
  }
  return trimmed;
}

function normalizeIsoTimestamp(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return undefined;
}

function normalizeAuthor(rawAuthor: unknown): AuthorProfile {
  if (typeof rawAuthor === 'string' && rawAuthor.trim()) {
    return {
      name: rawAuthor.trim(),
      role: DEFAULT_AUTHOR.role,
    };
  }
  if (rawAuthor && typeof rawAuthor === 'object') {
    const obj = rawAuthor as Record<string, unknown>;
    return {
      name:
        typeof obj.name === 'string' && obj.name.trim()
          ? obj.name.trim()
          : DEFAULT_AUTHOR.name,
      role:
        typeof obj.role === 'string' && obj.role.trim()
          ? obj.role.trim()
          : DEFAULT_AUTHOR.role,
      avatar: resolvePostAssetUrl(obj.avatar),
    };
  }
  return DEFAULT_AUTHOR;
}

function normalizeSpecs(rawSpecs: unknown): GaugeSpec[] {
  if (!Array.isArray(rawSpecs)) return [];
  return rawSpecs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      label: typeof item.label === 'string' ? item.label : String(item.label ?? ''),
      value: typeof item.value === 'string' ? item.value : String(item.value ?? ''),
    }))
    .filter((item) => item.label.trim() !== '' || item.value.trim() !== '');
}

function normalizeTags(rawTags: unknown): string[] {
  if (Array.isArray(rawTags)) {
    return rawTags
      .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
      .map((t) => t.trim());
  }
  if (typeof rawTags === 'string' && rawTags.trim()) {
    return rawTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeFaqs(rawFaqs: unknown): BlogFaqItem[] | undefined {
  if (!Array.isArray(rawFaqs)) return undefined;
  const items = rawFaqs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      question:
        typeof item.question === 'string'
          ? item.question.trim()
          : typeof item.q === 'string'
          ? item.q.trim()
          : '',
      answer:
        typeof item.answer === 'string'
          ? item.answer.trim()
          : typeof item.a === 'string'
          ? item.a.trim()
          : '',
    }))
    .filter((item) => item.question !== '' && item.answer !== '');
  return items.length > 0 ? items : undefined;
}

function normalizePost(raw: unknown, index: number): BlogPost | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;

  const title =
    typeof record.title === 'string' && record.title.trim()
      ? record.title.trim()
      : 'Untitled Post';

  const slug = normalizeSlug(record.slug, title, index);
  const id =
    typeof record.id === 'string' && record.id.trim() ? record.id.trim() : slug;

  const markdownBody =
    typeof record.markdownBody === 'string'
      ? record.markdownBody
      : typeof record.content === 'string'
      ? record.content
      : typeof record.body === 'string'
      ? record.body
      : '';

  const rawExcerpt =
    typeof record.excerpt === 'string'
      ? record.excerpt
      : typeof record.summary === 'string'
      ? record.summary
      : typeof record.description === 'string'
      ? record.description
      : '';

  const cleanedExplicit = stripMarkdownAndHtml(rawExcerpt);
  const cleanedBody = stripMarkdownAndHtml(markdownBody);
  const sourceText = cleanedExplicit || cleanedBody;
  const excerpt =
    sourceText.length > 220 ? `${sourceText.slice(0, 217).trimEnd()}...` : sourceText;
  const dossierExcerpt = extractFirstTwoSentences(markdownBody, cleanedExplicit);

  const rawQuickAnswer =
    typeof record.quickAnswer === 'string'
      ? record.quickAnswer
      : typeof record.quickSummary === 'string'
      ? record.quickSummary
      : typeof record.aeoSummary === 'string'
      ? record.aeoSummary
      : typeof record.tldr === 'string'
      ? record.tldr
      : '';
  const quickAnswer = stripMarkdownAndHtml(rawQuickAnswer) || undefined;

  const rawPublishDate =
    typeof record.publishedDate === 'string' && record.publishedDate.trim()
      ? record.publishedDate.trim()
      : typeof record.date === 'string' && record.date.trim()
      ? record.date.trim()
      : typeof record.isoDate === 'string' && record.isoDate.trim()
      ? record.isoDate.trim()
      : '';

  const parsedDate = rawPublishDate ? new Date(rawPublishDate) : null;
  const rawIsoDate = /^\d{4}-\d{2}-\d{2}/.test(rawPublishDate)
    ? rawPublishDate.slice(0, 10)
    : parsedDate && !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const rawUpdatedDate =
    typeof record.updatedDate === 'string' && record.updatedDate.trim()
      ? record.updatedDate.trim()
      : undefined;

  const updatedIsoDate =
    normalizeIsoTimestamp(rawUpdatedDate) ||
    normalizeIsoTimestamp(record.updatedAt) ||
    normalizeIsoTimestamp(record.dateModified) ||
    normalizeIsoTimestamp(record.modified) ||
    rawIsoDate;

  const publishedDate = rawPublishDate || rawIsoDate;
  const publishedAt =
    typeof record.publishedAt === 'string' && record.publishedAt.trim()
      ? record.publishedAt.trim()
      : rawPublishDate
      ? formatReadableDate(rawPublishDate)
      : formatDisplayDate(rawIsoDate);
  const updatedDate = rawUpdatedDate
    ? formatReadableDate(rawUpdatedDate)
    : undefined;

  const rawReadTime = record.readTimeMinutes ?? record.readTime;
  const parsedReadTime =
    typeof rawReadTime === 'number' && Number.isFinite(rawReadTime)
      ? Math.max(1, Math.round(rawReadTime))
      : typeof rawReadTime === 'string' && parseInt(rawReadTime, 10) > 0
      ? parseInt(rawReadTime, 10)
      : Math.max(1, Math.round(markdownBody.trim().split(/\s+/).filter(Boolean).length / 180));

  const tierRaw = record.featuredTier;
  const featuredTier: BlogPost['featuredTier'] =
    tierRaw === 'lead' || tierRaw === 'featured' || tierRaw === 'dispatch'
      ? tierRaw
      : 'featured';

  const rawVideoObj =
    record.video && typeof record.video === 'object'
      ? (record.video as Record<string, unknown>)
      : undefined;

  const video = buildYouTubeVideoData({
    rawSource:
      record.youtubeUrl ??
      record.youtubeId ??
      record.videoUrl ??
      rawVideoObj?.url ??
      rawVideoObj?.id,
    markdownBody,
    postTitle: title,
    postDescription: quickAnswer || excerpt || title,
    uploadDate: updatedIsoDate || rawIsoDate,
    customTitle: record.videoTitle ?? rawVideoObj?.title ?? rawVideoObj?.name,
    customDescription:
      record.videoDescription ?? rawVideoObj?.description,
    customThumbnail:
      record.videoThumbnail ?? rawVideoObj?.thumbnailUrl,
    customUploadDate:
      record.videoUploadDate ?? rawVideoObj?.uploadDate,
    customDuration: record.videoDuration ?? rawVideoObj?.duration,
  });

  const coverImage = resolvePostAssetUrl(record.coverImage ?? record.image);

  const thumbnailImage =
    coverImage ||
    extractFirstImageFromMarkdown(markdownBody) ||
    video?.thumbnailUrl[1] ||
    video?.thumbnailUrl[0];

  return {
    id,
    slug,
    title,
    excerpt,
    dossierExcerpt,
    quickAnswer,
    category: normalizeCategory(record.category ?? record.type),
    publishedDate,
    updatedDate,
    publishedAt,
    isoDate: rawIsoDate,
    updatedIsoDate,
    readTimeMinutes: parsedReadTime,
    author: normalizeAuthor(record.author),
    coverImage,
    thumbnailImage,
    coverCaption:
      typeof record.coverCaption === 'string' && record.coverCaption.trim()
        ? record.coverCaption.trim()
        : undefined,
    featuredTier,
    specs: normalizeSpecs(record.specs),
    tags: normalizeTags(record.tags),
    video,
    faqs: normalizeFaqs(record.faqs ?? record.faq),
    butterTip:
      typeof record.butterTip === 'string' && record.butterTip.trim()
        ? record.butterTip.trim()
        : typeof record.patternTip === 'string' && record.patternTip.trim()
        ? record.patternTip.trim()
        : undefined,
    sageCheck:
      typeof record.sageCheck === 'string' && record.sageCheck.trim()
        ? record.sageCheck.trim()
        : typeof record.gaugeCheck === 'string' && record.gaugeCheck.trim()
        ? record.gaugeCheck.trim()
        : undefined,
    markdownBody,
  };
}

const rawList = Array.isArray(postsData)
  ? postsData
  : postsData &&
    typeof postsData === 'object' &&
    Array.isArray((postsData as Record<string, unknown>).posts)
  ? ((postsData as Record<string, unknown>).posts as unknown[])
  : [];

function getPublishSortTimestamp(post: BlogPost): number {
  const candidate = post.publishedDate || post.isoDate;
  if (!candidate) return 0;
  const parsed = Date.parse(candidate);
  if (!Number.isNaN(parsed)) return parsed;
  const isoParsed = Date.parse(post.isoDate);
  return Number.isNaN(isoParsed) ? 0 : isoParsed;
}

export const INITIAL_POSTS: BlogPost[] = rawList
  .map((item, idx) => normalizePost(item, idx))
  .filter((post): post is BlogPost => post !== null)
  .sort((a, b) => getPublishSortTimestamp(b) - getPublishSortTimestamp(a));

export const posts = INITIAL_POSTS;
export default INITIAL_POSTS;
