export interface KitScriptSpec {
  src: string;
  async: boolean;
  dataAttrs: Record<string, string>;
}

export interface KitEmbedData {
  id: string;
  formHtml?: string;
  scripts: KitScriptSpec[];
}

const KIT_SCRIPT_HOST_SUFFIXES = ['kit.com', 'convertkit.com', 'ck.page'];
const KIT_FORM_HOSTS = new Set(['app.kit.com', 'app.convertkit.com']);
const KIT_ASSET_HOST_SUFFIXES = [
  'embed.filekitcdn.com',
  'filekitcdn.com',
  'kit.com',
  'convertkit.com',
];

function matchesAllowedDomain(hostname: string, domains: string[]): boolean {
  const host = hostname.toLowerCase();
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isAllowedKitScriptUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return undefined;
    if (!matchesAllowedDomain(url.hostname, KIT_SCRIPT_HOST_SUFFIXES)) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

export function isAllowedKitFormAction(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return undefined;
    if (!KIT_FORM_HOSTS.has(url.hostname.toLowerCase())) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

export function isAllowedKitAssetUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:') return undefined;
    if (!matchesAllowedDomain(url.hostname, KIT_ASSET_HOST_SUFFIXES)) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

function decodeHtmlEntitiesBasic(str: string): string {
  return str
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function parseTagAttributes(attrText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrText)) !== null) {
    const name = match[1].toLowerCase();
    const rawVal = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = decodeHtmlEntitiesBasic(rawVal);
  }
  return attrs;
}

function parseVerifiedKitScriptTag(tagHtml: string): KitScriptSpec | null {
  const match = tagHtml.match(/^<script\b([^>]*)>([\s\S]*?)<\/script>$/i);
  if (!match) return null;

  // Reject inline scripts; only allow external Kit script src embeds
  if (match[2].trim() !== '') return null;

  const attrs = parseTagAttributes(match[1]);
  const verifiedSrc = isAllowedKitScriptUrl(attrs.src);
  if (!verifiedSrc) return null;

  const dataAttrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('data-') && v !== undefined) {
      dataAttrs[k.slice('data-'.length)] = v;
    }
  }

  return {
    src: verifiedSrc,
    async: 'async' in attrs || !('defer' in attrs),
    dataAttrs,
  };
}

function sanitizeCssUrlCalls(cssText: string): string {
  // Remove dangerous CSS directives and prevent </style breakout
  let cleaned = cssText
    .replace(/<\/style/gi, '')
    .replace(/@import\b[^;]*(?:;|$)/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/behavior\s*:[^;]*(?:;|$)/gi, '')
    .replace(/-moz-binding\s*:[^;]*(?:;|$)/gi, '');

  // Validate url(...) targets: allow verified Kit asset HTTPS URLs and Kit's built-in SVG badge data URIs
  cleaned = cleaned.replace(
    /url\(\s*(?:(["'])([\s\S]*?)\1|([^)"'\s]+))\s*\)/gi,
    (_full, _quote, quotedUrl, bareUrl) => {
      const target = decodeHtmlEntitiesBasic((quotedUrl ?? bareUrl ?? '').trim());
      if (isAllowedKitAssetUrl(target)) {
        return `url("${target}")`;
      }
      if (/^data:image\/svg\+xml[,;]/i.test(target) && !/<script/i.test(target)) {
        return `url("${target.replace(/"/g, '%22')}")`;
      }
      return 'none';
    }
  );

  return cleaned;
}

const ALLOWED_KIT_TAGS = new Set([
  'form',
  'div',
  'span',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'label',
  'input',
  'button',
  'select',
  'option',
  'textarea',
  'fieldset',
  'legend',
  'a',
  'img',
  'strong',
  'em',
  'b',
  'i',
  'u',
  'small',
  'br',
  'hr',
  'style',
]);

export function sanitizeKitFormHtml(rawFormHtml: string): string | null {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return null;
  }

  const doc = new DOMParser().parseFromString(rawFormHtml, 'text/html');
  const formEl = doc.body.querySelector('form');
  if (!formEl) return null;

  const verifiedAction = isAllowedKitFormAction(formEl.getAttribute('action'));
  if (!verifiedAction) return null;
  formEl.setAttribute('action', verifiedAction);
  formEl.setAttribute('method', 'post');

  const sanitizeNode = (el: Element): void => {
    const tag = el.tagName.toLowerCase();
    if (!ALLOWED_KIT_TAGS.has(tag)) {
      el.remove();
      return;
    }

    if (tag === 'style') {
      el.textContent = sanitizeCssUrlCalls(el.textContent || '');
      return;
    }

    // Strip inline event handlers and unsafe attributes
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }

      if (name === 'style') {
        const cleanedStyle = sanitizeCssUrlCalls(attr.value);
        if (cleanedStyle.trim()) {
          el.setAttribute('style', cleanedStyle);
        } else {
          el.removeAttribute('style');
        }
        continue;
      }

      if (name === 'href') {
        try {
          const parsed = new URL(attr.value.trim());
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            el.removeAttribute('href');
          }
        } catch {
          el.removeAttribute('href');
        }
        continue;
      }

      if (name === 'src') {
        if (!isAllowedKitAssetUrl(attr.value)) {
          el.removeAttribute('src');
        }
      }
    }

    for (const child of Array.from(el.children)) {
      sanitizeNode(child);
    }
  };

  // Preserve any sibling <style> rules placed adjacent to <form>
  const extraStyles: string[] = [];
  for (const child of Array.from(doc.body.children)) {
    if (child.tagName.toLowerCase() === 'style') {
      extraStyles.push(`<style>${sanitizeCssUrlCalls(child.textContent || '')}</style>`);
    }
  }

  sanitizeNode(formEl);
  return `${extraStyles.join('')}${formEl.outerHTML}`;
}

interface FenceRange {
  start: number;
  end: number;
}

function findFencedCodeRanges(markdown: string): FenceRange[] {
  const ranges: FenceRange[] = [];
  const lines = markdown.split(/\r?\n/);
  let offset = 0;
  let activeFence: { char: '`' | '~'; len: number; start: number } | null = null;

  for (const line of lines) {
    const match = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (match) {
      const marker = match[1];
      const char = marker[0] as '`' | '~';
      if (!activeFence) {
        activeFence = { char, len: marker.length, start: offset };
      } else if (activeFence.char === char && marker.length >= activeFence.len) {
        ranges.push({ start: activeFence.start, end: offset + line.length });
        activeFence = null;
      }
    }
    offset += line.length + 1;
  }

  if (activeFence) {
    ranges.push({ start: activeFence.start, end: markdown.length });
  }

  return ranges;
}

function isInsideRanges(idx: number, ranges: FenceRange[]): boolean {
  return ranges.some((r) => idx >= r.start && idx <= r.end);
}

/**
 * Extracts verified Kit JS embeds (<script src="https://*.kit.com/.../index.js">)
 * and Kit HTML form blocks (<script ck.5.js> + <form action="https://app.kit.com/...">)
 * before ReactMarkdown runs, replacing them with <kit-embed data-kit-idx="N"></kit-embed>.
 */
export function extractVerifiedKitEmbeds(markdown: string): {
  markdown: string;
  embeds: KitEmbedData[];
} {
  if (!markdown || (!markdown.includes('<script') && !markdown.includes('<form'))) {
    return { markdown, embeds: [] };
  }

  const fenceRanges = findFencedCodeRanges(markdown);
  const embeds: KitEmbedData[] = [];

  const tokenRegex =
    /(?:<style\b[^>]*>[\s\S]*?<\/style>\s*)?(?:<script\b[^>]*>[\s\S]*?<\/script>(?:\s*(?:<style\b[^>]*>[\s\S]*?<\/style>\s*)?<form\b[^>]*>[\s\S]*?<\/form>(?:\s*<style\b[^>]*>[\s\S]*?<\/style>)?)?|<form\b[^>]*>[\s\S]*?<\/form>(?:\s*<style\b[^>]*>[\s\S]*?<\/style>)?(?:\s*<script\b[^>]*>[\s\S]*?<\/script>)?)/gi;

  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(markdown)) !== null) {
    if (isInsideRanges(match.index, fenceRanges)) {
      continue;
    }

    const fullBlock = match[0];
    if (!fullBlock.trim()) continue;

    const scripts: KitScriptSpec[] = [];
    let formHtml: string | undefined;

    const scriptMatches = fullBlock.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
    for (const rawScript of scriptMatches) {
      const parsed = parseVerifiedKitScriptTag(rawScript);
      if (parsed) {
        scripts.push(parsed);
      }
    }

    const formMatch = fullBlock.match(/<form\b([^>]*)>[\s\S]*?<\/form>/i);
    if (formMatch) {
      const formAttrs = parseTagAttributes(formMatch[1]);
      if (isAllowedKitFormAction(formAttrs.action)) {
        // Remove any nested scripts from formHtml; verified ones are executed via scripts[]
        const nestedScripts =
          formMatch[0].match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
        for (const ns of nestedScripts) {
          const parsed = parseVerifiedKitScriptTag(ns);
          if (parsed && !scripts.some((s) => s.src === parsed.src)) {
            scripts.push(parsed);
          }
        }
        formHtml = fullBlock.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').trim();
      }
    }

    if (!formHtml && scripts.length === 0) {
      continue;
    }

    const idx = embeds.length;
    embeds.push({
      id: `kit-embed-${idx}`,
      formHtml,
      scripts,
    });

    result += markdown.slice(lastIndex, match.index);
    const lastNl = result.lastIndexOf('\n');
    const linePrefix = result.slice(lastNl + 1);
    const isBlockquoteLine = /^\s*(?:>[ \t]*)+$/.test(linePrefix);
    const placeholder = `<kit-embed data-kit-idx="${idx}"></kit-embed>`;

    if (isBlockquoteLine) {
      result += placeholder;
    } else if (linePrefix.trim() === '') {
      result += `${placeholder}`;
    } else {
      result += `\n${placeholder}\n`;
    }
    lastIndex = match.index + fullBlock.length;
  }

  if (embeds.length === 0) {
    return { markdown, embeds: [] };
  }

  result += markdown.slice(lastIndex);
  return { markdown: result, embeds };
}
