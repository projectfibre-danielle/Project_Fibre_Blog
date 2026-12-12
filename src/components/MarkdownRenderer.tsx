import React, { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeKatex from 'rehype-katex';
import { AlertOctagon, AlertTriangle, ImageOff, Info, Lightbulb, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { extractVerifiedKitEmbeds } from '../utils/kitEmbed';
import { resolvePostAssetUrl } from '../utils/media';
import { InteractiveWeavingDraft } from './InteractiveWeavingDraft';
import { KitEmbed } from './KitEmbed';
import { WeaveAppCallout } from './WeaveAppCallout';

interface MarkdownRendererProps {
  content: string;
}

interface TocItem {
  id: string;
  text: string;
}

const TOC_MARKER_REGEX =
  /^\s*(?:<p(?:\s+[^>]*)?>\s*)?(?:\[\s*toc\s*\]|<!--\s*toc\s*-->)(?:\s*<\/p>)?\s*$/i;
const ATX_HEADING_REGEX = /^(#{2,3})[ \t]+(.+?)[ \t]*#*[ \t]*$/;
const HTML_HEADING_REGEX = /<h([23])(?:\s+[^>]*)?>([\s\S]*?)<\/h\1>/gi;
const BLOCKQUOTE_INDENTED_HTML_REGEX =
  /^(\s{0,3}(?:>[ \t]?)+)(?:[ \t]{4,}|\t+)(<\/?[a-zA-Z!][\s\S]*)$/;

function slugifyHeading(plainText: string): string {
  const cleaned = plainText
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'section';
}

function nextHeadingId(plainText: string, seenCounts: Map<string, number>): string {
  const base = slugifyHeading(plainText);
  const count = (seenCounts.get(base) || 0) + 1;
  seenCounts.set(base, count);
  return count === 1 ? base : `${base}-${count}`;
}

function stripInlineMarkdownAndHtmlForHeading(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\$([^$\n]+)\$/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*\*|___|\*\*|__|\*|_|~~)/g, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function prepareMarkdownAndToc(rawMarkdown: string): {
  cleanedMarkdown: string;
  tocItems: TocItem[];
  hasTocMarker: boolean;
} {
  if (!rawMarkdown) {
    return { cleanedMarkdown: '', tocItems: [], hasTocMarker: false };
  }

  const lines = rawMarkdown.split(/\r?\n/);
  const outputLines: string[] = [];
  const tocItems: TocItem[] = [];
  const seenCounts = new Map<string, number>();

  let hasTocMarker = false;
  let activeFence: { char: '`' | '~'; len: number } | null = null;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const char = marker[0] as '`' | '~';
      if (!activeFence) {
        activeFence = { char, len: marker.length };
      } else if (activeFence.char === char && marker.length >= activeFence.len) {
        activeFence = null;
      }
      outputLines.push(line);
      continue;
    }

    if (activeFence) {
      outputLines.push(line);
      continue;
    }

    if (TOC_MARKER_REGEX.test(line)) {
      hasTocMarker = true;
      continue;
    }

    // Prevent indented HTML inside blockquotes (e.g. `>     <img ... />`) from becoming code blocks
    const blockquoteHtmlMatch = line.match(BLOCKQUOTE_INDENTED_HTML_REGEX);
    const normalizedLine = blockquoteHtmlMatch
      ? `${blockquoteHtmlMatch[1]}${blockquoteHtmlMatch[2]}`
      : line;

    outputLines.push(normalizedLine);

    const atxMatch = normalizedLine.match(ATX_HEADING_REGEX);
    if (atxMatch) {
      const level = atxMatch[1].length as 2 | 3;
      const plainText = stripInlineMarkdownAndHtmlForHeading(atxMatch[2]);
      const id = nextHeadingId(plainText, seenCounts);
      if (level === 2 && plainText) {
        tocItems.push({ id, text: plainText });
      }
      continue;
    }

    HTML_HEADING_REGEX.lastIndex = 0;
    let htmlMatch: RegExpExecArray | null;
    while ((htmlMatch = HTML_HEADING_REGEX.exec(normalizedLine)) !== null) {
      const level = Number(htmlMatch[1]) as 2 | 3;
      const plainText = stripInlineMarkdownAndHtmlForHeading(htmlMatch[2]);
      const id = nextHeadingId(plainText, seenCounts);
      if (level === 2 && plainText) {
        tocItems.push({ id, text: plainText });
      }
    }
  }

  return {
    cleanedMarkdown: outputLines.join('\n'),
    tocItems,
    hasTocMarker,
  };
}

function extractHastText(node: any): string {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text' && typeof node.value === 'string') {
    return node.value;
  }
  if (Array.isArray(node.children)) {
    return node.children.map(extractHastText).join('');
  }
  return '';
}

function rehypeHeadingIds() {
  return (tree: any) => {
    const seenCounts = new Map<string, number>();
    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'element' && (node.tagName === 'h2' || node.tagName === 'h3')) {
        const plainText = extractHastText(node).replace(/\s+/g, ' ').trim();
        const id = nextHeadingId(plainText, seenCounts);
        node.properties = {
          ...(node.properties || {}),
          id,
        };
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          walk(child);
        }
      }
    };
    walk(tree);
  };
}

function scrollToHeadingId(id: string) {
  if (!id || typeof document === 'undefined') return;
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

type CalloutType =
  | 'note'
  | 'tip'
  | 'warning'
  | 'caution'
  | 'important'
  | 'quick-answer'
  | 'summary';

const CALLOUT_REGEX =
  /^\[!(NOTE|TIP|WARNING|CAUTION|IMPORTANT|QUICK-ANSWER|SUMMARY)\](?:[ \t]*\r?\n|[ \t]+)?/i;
const INTERACTIVE_DRAFT_TAG_REGEX =
  /^(?:\[\[\s*(?:interactive-draft|weaving-draft)\s*\]\]|\{\{\s*(?:interactive-draft|weaving-draft)\s*\}\}|::\s*(?:interactive-draft|weaving-draft)\s*::)$/i;
const WEAVE_CALLOUT_TAG_REGEX =
  /^(?:\[\[\s*(?:weave-callout|open-in-weave)\s*\]\]|\{\{\s*(?:weave-callout|open-in-weave)\s*\}\}|::\s*(?:weave-callout|open-in-weave)\s*::)$/i;

function remarkInteractiveDraft() {
  return (tree: any) => {
    const visit = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node.children)) {
        for (let i = 0; i < node.children.length; i++) {
          const child = node.children[i];
          if (
            child?.type === 'paragraph' &&
            Array.isArray(child.children) &&
            child.children.length === 1 &&
            child.children[0]?.type === 'text' &&
            typeof child.children[0].value === 'string'
          ) {
            const trimmed = child.children[0].value.trim();
            if (INTERACTIVE_DRAFT_TAG_REGEX.test(trimmed)) {
              node.children[i] = {
                type: 'interactiveDraftNode',
                data: {
                  hName: 'interactive-draft',
                  hProperties: {
                    'data-draft': 'featured',
                  },
                },
              };
              continue;
            }
            if (WEAVE_CALLOUT_TAG_REGEX.test(trimmed)) {
              node.children[i] = {
                type: 'weaveCalloutNode',
                data: {
                  hName: 'weave-callout',
                  hProperties: {},
                },
              };
              continue;
            }
          }
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

function remarkCallouts() {
  return (tree: any) => {
    const visit = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'blockquote' && Array.isArray(node.children) && node.children.length > 0) {
        const firstChild = node.children[0];
        if (firstChild?.type === 'paragraph' && Array.isArray(firstChild.children) && firstChild.children.length > 0) {
          const firstText = firstChild.children[0];
          if (firstText?.type === 'text' && typeof firstText.value === 'string') {
            const match = firstText.value.match(CALLOUT_REGEX);
            if (match) {
              const calloutType = match[1].toLowerCase() as CalloutType;
              firstText.value = firstText.value.slice(match[0].length);
              if (firstText.value === '') {
                firstChild.children.shift();
              }
              if (firstChild.children[0]?.type === 'break') {
                firstChild.children.shift();
              }
              if (firstChild.children.length === 0) {
                node.children.shift();
              }
              node.data = node.data || {};
              node.data.hProperties = {
                ...(node.data.hProperties || {}),
                dataCallout: calloutType,
              };
            }
          }
        }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

const ALLOWED_TEXT_ALIGN = new Set(['left', 'center', 'right', 'justify']);
const SAFE_COLOR_REGEX =
  /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|0?\.\d+)\s*\)|[a-zA-Z]{3,20})$/;
const ALLOWED_DECORATION = new Set(['none', 'underline', 'line-through', 'overline']);
const ALLOWED_FONT_STYLE = new Set(['normal', 'italic']);
const SAFE_FONT_WEIGHT_REGEX = /^(?:normal|bold|[1-9]00)$/i;
const SAFE_LENGTH_REGEX =
  /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|%|ch|ex)$|^0$/i;
const SAFE_FONT_SIZE_REGEX =
  /^(?:(?:\d+(?:\.\d+)?|\.\d+)(?:px|em|rem|%)|xx-small|x-small|small|smaller|medium|large|larger|x-large|xx-large)$/i;

function sanitizeInlineStyle(rawStyle: unknown): React.CSSProperties | undefined {
  if (rawStyle && typeof rawStyle === 'object' && !Array.isArray(rawStyle)) {
    const styleObj = rawStyle as Record<string, unknown>;
    const clean: React.CSSProperties = {};
    if (typeof styleObj.textAlign === 'string' && ALLOWED_TEXT_ALIGN.has(styleObj.textAlign.trim().toLowerCase())) {
      clean.textAlign = styleObj.textAlign.trim().toLowerCase() as React.CSSProperties['textAlign'];
    }
    if (typeof styleObj.textIndent === 'string' && SAFE_LENGTH_REGEX.test(styleObj.textIndent.trim())) {
      clean.textIndent = styleObj.textIndent.trim();
    }
    if (typeof styleObj.paddingLeft === 'string' && SAFE_LENGTH_REGEX.test(styleObj.paddingLeft.trim())) {
      clean.paddingLeft = styleObj.paddingLeft.trim();
    }
    if (typeof styleObj.paddingRight === 'string' && SAFE_LENGTH_REGEX.test(styleObj.paddingRight.trim())) {
      clean.paddingRight = styleObj.paddingRight.trim();
    }
    if (typeof styleObj.color === 'string' && SAFE_COLOR_REGEX.test(styleObj.color.trim())) {
      clean.color = styleObj.color.trim();
    }
    if (typeof styleObj.backgroundColor === 'string' && SAFE_COLOR_REGEX.test(styleObj.backgroundColor.trim())) {
      clean.backgroundColor = styleObj.backgroundColor.trim();
    }
    if (typeof styleObj.textDecoration === 'string' && ALLOWED_DECORATION.has(styleObj.textDecoration.trim().toLowerCase())) {
      clean.textDecoration = styleObj.textDecoration.trim().toLowerCase();
    }
    if (typeof styleObj.fontStyle === 'string' && ALLOWED_FONT_STYLE.has(styleObj.fontStyle.trim().toLowerCase())) {
      clean.fontStyle = styleObj.fontStyle.trim().toLowerCase() as React.CSSProperties['fontStyle'];
    }
    if (typeof styleObj.fontWeight === 'string' && SAFE_FONT_WEIGHT_REGEX.test(styleObj.fontWeight.trim())) {
      clean.fontWeight = styleObj.fontWeight.trim() as React.CSSProperties['fontWeight'];
    }
    if (typeof styleObj.fontSize === 'string' && SAFE_FONT_SIZE_REGEX.test(styleObj.fontSize.trim())) {
      clean.fontSize = styleObj.fontSize.trim();
    }
    return Object.keys(clean).length > 0 ? clean : undefined;
  }

  if (typeof rawStyle !== 'string' || !rawStyle.trim()) return undefined;
  const clean: React.CSSProperties = {};
  const declarations = rawStyle.split(';');
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!val) continue;
    if (prop === 'text-align' && ALLOWED_TEXT_ALIGN.has(val.toLowerCase())) {
      clean.textAlign = val.toLowerCase() as React.CSSProperties['textAlign'];
    } else if (prop === 'text-indent' && SAFE_LENGTH_REGEX.test(val)) {
      clean.textIndent = val;
    } else if (prop === 'padding-left' && SAFE_LENGTH_REGEX.test(val)) {
      clean.paddingLeft = val;
    } else if (prop === 'padding-right' && SAFE_LENGTH_REGEX.test(val)) {
      clean.paddingRight = val;
    } else if (prop === 'color' && SAFE_COLOR_REGEX.test(val)) {
      clean.color = val;
    } else if (prop === 'background-color' && SAFE_COLOR_REGEX.test(val)) {
      clean.backgroundColor = val;
    } else if (prop === 'text-decoration' && ALLOWED_DECORATION.has(val.toLowerCase())) {
      clean.textDecoration = val.toLowerCase();
    } else if (prop === 'font-style' && ALLOWED_FONT_STYLE.has(val.toLowerCase())) {
      clean.fontStyle = val.toLowerCase() as React.CSSProperties['fontStyle'];
    } else if (prop === 'font-weight' && SAFE_FONT_WEIGHT_REGEX.test(val)) {
      clean.fontWeight = val as React.CSSProperties['fontWeight'];
    } else if (prop === 'font-size' && SAFE_FONT_SIZE_REGEX.test(val)) {
      clean.fontSize = val;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

function rehypeSafeInlineStyles() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'element' && node.properties) {
        const cleaned =
          'style' in node.properties
            ? sanitizeInlineStyle(node.properties.style) || {}
            : {};

        // Convert deprecated HTML `align` attribute on block/cell elements into safe inline textAlign
        if (node.tagName !== 'img' && typeof node.properties.align === 'string') {
          const alignVal = node.properties.align.trim().toLowerCase();
          if (ALLOWED_TEXT_ALIGN.has(alignVal) && !cleaned.textAlign) {
            cleaned.textAlign = alignVal as React.CSSProperties['textAlign'];
          }
          delete node.properties.align;
        }

        if (Object.keys(cleaned).length > 0) {
          const cssText = Object.entries(cleaned)
            .map(([k, v]) => {
              const kebab = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
              return `${kebab}: ${v}`;
            })
            .join('; ');
          node.properties.style = cssText;
        } else if ('style' in node.properties) {
          delete node.properties.style;
        }
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          walk(child);
        }
      }
    };
    walk(tree);
  };
}

function isAllowedIframeSrc(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:') return false;
    const allowedHosts = new Set([
      'www.youtube.com',
      'youtube.com',
      'www.youtube-nocookie.com',
      'player.vimeo.com',
      'vimeo.com',
    ]);
    return allowedHosts.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: Array.from(
    new Set([
      ...(defaultSchema.tagNames || []),
      'iframe',
      'video',
      'source',
      'div',
      'span',
      'small',
      'u',
      'mark',
      'del',
      'sup',
      'sub',
      'kbd',
      'details',
      'summary',
      'figure',
      'figcaption',
      'table',
      'thead',
      'tbody',
      'tfoot',
      'tr',
      'th',
      'td',
      'caption',
      'kit-embed',
      'interactive-draft',
      'weave-callout',
    ])
  ),
  attributes: {
    ...defaultSchema.attributes,
    div: [
      ...(defaultSchema.attributes?.div || []),
      'style',
      'align',
      'className',
      'dataDraft',
      'data-draft',
      'dataWeavingDraft',
      'data-weaving-draft',
      'dataWeaveCallout',
      'data-weave-callout',
    ],
    span: [...(defaultSchema.attributes?.span || []), 'style', 'className'],
    p: [...(defaultSchema.attributes?.p || []), 'style', 'align'],
    img: [...(defaultSchema.attributes?.img || []), 'style', 'align', 'width', 'height'],
    small: ['style'],
    u: ['style'],
    mark: ['style'],
    del: ['style'],
    sup: ['style'],
    sub: ['style'],
    kbd: ['style'],
    details: ['open', 'style'],
    summary: ['style'],
    figure: ['style', 'align'],
    figcaption: ['style', 'align'],
    table: [...(defaultSchema.attributes?.table || []), 'style', 'align'],
    thead: [...(defaultSchema.attributes?.thead || []), 'style'],
    tbody: [...(defaultSchema.attributes?.tbody || []), 'style'],
    tfoot: [...(defaultSchema.attributes?.tfoot || []), 'style'],
    tr: [...(defaultSchema.attributes?.tr || []), 'style'],
    th: [...(defaultSchema.attributes?.th || []), 'style', 'align', 'colSpan', 'rowSpan'],
    td: [...(defaultSchema.attributes?.td || []), 'style', 'align', 'colSpan', 'rowSpan'],
    caption: ['style', 'align'],
    h1: [...(defaultSchema.attributes?.h1 || []), 'style', 'align'],
    h2: [...(defaultSchema.attributes?.h2 || []), 'style', 'align'],
    h3: [...(defaultSchema.attributes?.h3 || []), 'style', 'align'],
    h4: [...(defaultSchema.attributes?.h4 || []), 'style', 'align'],
    ul: [...(defaultSchema.attributes?.ul || []), 'style'],
    ol: [...(defaultSchema.attributes?.ol || []), 'style'],
    li: [...(defaultSchema.attributes?.li || []), 'style'],
    blockquote: [
      ...(defaultSchema.attributes?.blockquote || []),
      'style',
      'dataCallout',
      'data-callout',
    ],
    'kit-embed': ['dataKitIdx', 'data-kit-idx'],
    'interactive-draft': ['dataDraft', 'data-draft'],
    'weave-callout': ['title', 'description', 'label', 'href', 'compact'],
    code: [
      ...(defaultSchema.attributes?.code || []),
      ['className', 'language-math', 'math-inline', 'math-display'],
    ],
    iframe: [
      'src',
      'title',
      'width',
      'height',
      'allow',
      'allowFullScreen',
      'allowfullscreen',
      'frameBorder',
      'frameborder',
    ],
    video: [
      'src',
      'title',
      'controls',
      'autoPlay',
      'autoplay',
      'muted',
      'loop',
      'playsInline',
      'playsinline',
      'poster',
      'preload',
      'width',
      'height',
      'style',
    ],
    source: ['src', 'type'],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: ['https', 'http'],
    poster: ['https', 'http'],
  },
};

const CALLOUT_STYLES: Record<
  CalloutType,
  {
    container: string;
    titleColor: string;
    label: string;
    Icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  note: {
    container:
      'bg-accent/70 border-border text-foreground dark:bg-accent/55 dark:border-border dark:text-foreground',
    titleColor: 'text-primary',
    label: 'Note',
    Icon: Info,
  },
  important: {
    container:
      'bg-secondary/65 border-primary/35 text-foreground dark:bg-secondary/75 dark:border-primary/40 dark:text-foreground',
    titleColor: 'text-primary',
    label: 'Important',
    Icon: Info,
  },
  tip: {
    container:
      'bg-emerald-500/12 border-emerald-600/35 text-foreground dark:bg-emerald-400/12 dark:border-emerald-400/35 dark:text-foreground',
    titleColor: 'text-emerald-800 dark:text-emerald-300',
    label: 'Tip',
    Icon: Lightbulb,
  },
  warning: {
    container:
      'bg-amber-500/15 border-amber-600/40 text-foreground dark:bg-amber-400/14 dark:border-amber-400/35 dark:text-foreground',
    titleColor: 'text-amber-900 dark:text-amber-300',
    label: 'Warning',
    Icon: AlertTriangle,
  },
  caution: {
    container:
      'bg-rose-500/15 border-rose-600/40 text-foreground dark:bg-rose-400/15 dark:border-rose-400/40 dark:text-foreground',
    titleColor: 'text-rose-900 dark:text-rose-300',
    label: 'Caution',
    Icon: AlertOctagon,
  },
  'quick-answer': {
    container:
      'bg-secondary/75 border-primary/45 text-foreground dark:bg-secondary/80 dark:border-primary/45 dark:text-foreground shadow-sm',
    titleColor: 'text-primary',
    label: 'Quick Answer',
    Icon: Sparkles,
  },
  summary: {
    container:
      'bg-secondary/75 border-primary/45 text-foreground dark:bg-secondary/80 dark:border-primary/45 dark:text-foreground shadow-sm',
    titleColor: 'text-primary',
    label: 'Quick Summary',
    Icon: Sparkles,
  },
};

const PreviewImage: React.FC<{
  src?: string;
  alt?: string;
  imgProps?: React.ImgHTMLAttributes<HTMLImageElement> & { align?: string };
}> = ({ src, alt, imgProps }) => {
  const resolvedSrc = resolvePostAssetUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  const label = typeof alt === 'string' && alt.trim() ? alt.trim() : '';

  if (!resolvedSrc || failed) {
    return (
      <span className="my-5 flex items-center justify-center gap-2 rounded-2xl border border-border/65 bg-muted px-4 py-8 text-xs text-muted-foreground">
        <ImageOff className="h-4 w-4 shrink-0" />
        <span>{label || 'Image preview unavailable'}</span>
      </span>
    );
  }

  const {
    align,
    className: extraClassName,
    ...restImgProps
  } = imgProps || {};
  const normalizedAlign =
    typeof align === 'string' ? align.trim().toLowerCase() : 'center';
  const alignMarginClass =
    normalizedAlign === 'left'
      ? 'mr-auto ml-0'
      : normalizedAlign === 'right'
      ? 'ml-auto mr-0'
      : 'mx-auto';

  return (
    <span className="block my-6">
      <img
        {...restImgProps}
        src={resolvedSrc}
        alt={label || 'Article illustration'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${alignMarginClass} block max-h-[480px] max-w-full h-auto rounded-2xl border border-border/60 shadow-sm object-contain ${extraClassName || ''}`.trim()}
      />
      {label && label !== 'Image' && label !== 'Article illustration' && (
        <span className="block mt-2 text-xs text-muted-foreground text-center">
          {label}
        </span>
      )}
    </span>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const { isKraken } = useTheme();
  const safeContent = typeof content === 'string' ? content : '';

  const { markdown: markdownWithKitPlaceholders, embeds: kitEmbeds } = useMemo(
    () => extractVerifiedKitEmbeds(safeContent),
    [safeContent]
  );

  const { cleanedMarkdown, tocItems, hasTocMarker } = useMemo(
    () => prepareMarkdownAndToc(markdownWithKitPlaceholders),
    [markdownWithKitPlaceholders]
  );

  const showToc =
    tocItems.length >= 3 || (hasTocMarker && tocItems.length >= 1);

  return (
    <div>
      {showToc && (
        <nav
          aria-label="In This Guide"
          data-toc="in-this-guide"
          className={
            isKraken
              ? 'mb-8 rounded-2xl border border-border bg-card p-5 sm:p-6'
              : 'mb-8 rounded-2xl border border-[#e8b4c8]/75 bg-[#fdf9fb] p-5 sm:p-6 shadow-xs'
          }
        >
          <div
            className={
              isKraken
                ? 'font-heading text-lg sm:text-xl text-foreground'
                : 'font-heading text-lg sm:text-xl text-[#2d1f3d]'
            }
          >
            In This Guide
          </div>
          <ol className="mt-3.5 space-y-2 list-none pl-0 m-0">
            {tocItems.map((item, idx) => (
              <li key={item.id} className="flex items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className={
                    isKraken
                      ? 'font-mono text-xs font-semibold tabular-nums text-muted-foreground shrink-0'
                      : 'font-mono text-xs font-semibold tabular-nums text-[#2d1f3d]/70 shrink-0'
                  }
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToHeadingId(item.id);
                  }}
                  className={
                    isKraken
                      ? 'font-heading text-base text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:opacity-80 transition-opacity'
                      : 'font-heading text-base text-[#2d1f3d] underline decoration-[#e8b4c8] decoration-2 underline-offset-4 hover:decoration-[#2d1f3d] transition-colors'
                  }
                >
                  {item.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="prose-fibre">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath, remarkInteractiveDraft, remarkCallouts]}
          rehypePlugins={[
            rehypeRaw,
            [rehypeSanitize, SANITIZE_SCHEMA],
            rehypeHeadingIds,
            rehypeSafeInlineStyles,
            [rehypeKatex, { throwOnError: false, strict: false }],
          ]}
          components={{
            // Interactive weaving draft, Weave app CTA & verified Kit newsletter embeds
            ...({
              'kit-embed': (props: Record<string, unknown>) => {
                const rawIdx = props['data-kit-idx'] ?? props.dataKitIdx;
                const idx =
                  typeof rawIdx === 'string' || typeof rawIdx === 'number'
                    ? Number(rawIdx)
                    : -1;
                const embed =
                  Number.isInteger(idx) && idx >= 0 ? kitEmbeds[idx] : undefined;
                if (!embed) return null;
                return <KitEmbed embed={embed} />;
              },
              'interactive-draft': () => <InteractiveWeavingDraft />,
              'weave-callout': (props: Record<string, unknown>) => (
                <WeaveAppCallout
                  title={typeof props.title === 'string' ? props.title : undefined}
                  description={
                    typeof props.description === 'string' ? props.description : undefined
                  }
                  ctaLabel={typeof props.label === 'string' ? props.label : undefined}
                  href={typeof props.href === 'string' ? props.href : undefined}
                  compact={props.compact === 'true' || props.compact === true}
                />
              ),
            } as Record<string, React.ComponentType<any>>),
            p: ({ node, children, ...props }) => {
              const hasCustomBlockEmbed =
                Array.isArray(node?.children) &&
                node.children.some(
                  (c: any) =>
                    c?.type === 'element' &&
                    (c.tagName === 'kit-embed' ||
                      c.tagName === 'interactive-draft' ||
                      c.tagName === 'weave-callout')
                );
              if (hasCustomBlockEmbed) {
                return <>{children}</>;
              }
              return <p {...props}>{children}</p>;
            },
            div: ({ children, ...props }) => {
              const record = props as Record<string, unknown>;
              if (
                record['data-draft'] !== undefined ||
                record['data-weaving-draft'] !== undefined
              ) {
                return <InteractiveWeavingDraft />;
              }
              if (record['data-weave-callout'] !== undefined) {
                return <WeaveAppCallout />;
              }
              return <div {...props}>{children}</div>;
            },
            table: ({ children, ...props }) => (
              <div className="my-6 overflow-x-auto">
                <table {...props}>{children}</table>
              </div>
            ),
            h1: ({ children, ...props }) => (
              <h1 {...props} className="prose-h1">
                {children}
              </h1>
            ),
            h2: ({ children, ...props }) => (
              <h2 {...props} className="prose-h2 scroll-mt-24">
                {children}
              </h2>
            ),
            h3: ({ children, ...props }) => (
              <h3 {...props} className="prose-h3 scroll-mt-24">
                {children}
              </h3>
            ),
            h4: ({ children, ...props }) => (
              <h4 {...props} className="prose-h4">
                {children}
              </h4>
            ),
            small: ({ children, ...props }) => (
              <small {...props} className="text-[0.72em] leading-[1.4]">
                {children}
              </small>
            ),
            a: ({ href, children, onClick, ...props }) => {
              const safeHref =
                typeof href === 'string' &&
                (/^https?:\/\//i.test(href) || href.startsWith('#') || href.startsWith('/'))
                  ? href
                  : '#';
              const sameBlogHashMatch = safeHref.match(
                /^https?:\/\/blog\.projectfibre\.com\/(#\/.*)$/i
              );
              const isRouteHash = Boolean(sameBlogHashMatch) || safeHref.startsWith('#/');
              const isSectionAnchor =
                safeHref.startsWith('#') && !safeHref.startsWith('#/');
              const external = safeHref.startsWith('http') && !sameBlogHashMatch;

              return (
                <a
                  {...props}
                  href={sameBlogHashMatch ? sameBlogHashMatch[1] : safeHref}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  onClick={(e) => {
                    onClick?.(e);
                    if (e.defaultPrevented) return;
                    if (sameBlogHashMatch) {
                      e.preventDefault();
                      window.location.hash = sameBlogHashMatch[1];
                    } else if (isRouteHash) {
                      window.location.hash = safeHref;
                    } else if (isSectionAnchor) {
                      e.preventDefault();
                      scrollToHeadingId(safeHref.slice(1));
                    }
                  }}
                >
                  {children}
                </a>
              );
            },
          img: ({ src, alt, ...props }) => (
            <PreviewImage src={src} alt={alt} imgProps={props} />
          ),
          iframe: ({ src, title, width, height }) => {
            if (!isAllowedIframeSrc(src)) {
              return null;
            }
            const parsedHeight =
              typeof height === 'string' || typeof height === 'number'
                ? Number(height)
                : 0;
            const safeTitle =
              typeof title === 'string' && title.trim()
                ? title.trim()
                : 'Embedded video';
            return (
              <div className="my-6">
                <div
                  className={
                    parsedHeight > 0
                      ? 'overflow-hidden rounded-2xl border border-border/70 bg-black shadow-md'
                      : 'aspect-video w-full overflow-hidden rounded-2xl border border-border/70 bg-black shadow-md'
                  }
                >
                  <iframe
                    src={src}
                    title={safeTitle}
                    width={width || '100%'}
                    height={
                      parsedHeight > 0
                        ? Math.min(Math.max(parsedHeight, 200), 720)
                        : undefined
                    }
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full block border-0"
                  />
                </div>
                {safeTitle !== 'Embedded video' && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    {safeTitle}
                  </p>
                )}
              </div>
            );
          },
          video: ({ src, title, poster, children, ...props }) => {
            const safeSrc = resolvePostAssetUrl(src);
            const safePoster = resolvePostAssetUrl(poster);
            if (!safeSrc && !children) {
              return null;
            }
            const safeTitle =
              typeof title === 'string' && title.trim() ? title.trim() : '';
            return (
              <div className="my-6">
                <video
                  {...props}
                  controls
                  src={safeSrc}
                  poster={safePoster}
                  className="w-full rounded-2xl border border-border/70 bg-black shadow-md"
                >
                  {children}
                </video>
                {safeTitle && safeTitle !== 'Embedded video' && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    {safeTitle}
                  </p>
                )}
              </div>
            );
          },
          source: ({ src, type }) => {
            const safeSrc = resolvePostAssetUrl(src);
            if (!safeSrc) return null;
            return <source src={safeSrc} type={type} />;
          },
          blockquote: ({ children, ...props }) => {
            const rawCallout = (props as Record<string, unknown>)['data-callout'];
            if (typeof rawCallout === 'string' && rawCallout in CALLOUT_STYLES) {
              const style = CALLOUT_STYLES[rawCallout as CalloutType];
              const Icon = style.Icon;
              return (
                <aside
                  aria-label={style.label}
                  data-callout={rawCallout}
                  className={`my-6 p-5 sm:p-6 rounded-2xl border backdrop-blur-sm ${style.container}`}
                >
                  <div
                    className={`flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider mb-2 ${style.titleColor}`}
                  >
                    <Icon size={15} />
                    <span>{style.label}</span>
                  </div>
                  <div className="text-[15px] leading-relaxed [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">
                    {children}
                  </div>
                </aside>
              );
            }

            return <blockquote {...props}>{children}</blockquote>;
          },
          code: ({ className, children, ...props }) => (
            <code {...props} className={className}>
              {children}
            </code>
          ),
          pre: ({ children, ...props }) => <pre {...props}>{children}</pre>,
        }}
        >
          {cleanedMarkdown}
        </ReactMarkdown>
      </div>
    </div>
  );
};
