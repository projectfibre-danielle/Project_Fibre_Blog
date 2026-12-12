import { BlogPost } from '../types/blog';
import { resolvePostAssetUrl } from './media';

export const PARENT_BRAND_ORIGIN = 'https://projectfibre.com';
export const WEAVE_APP_ORIGIN = 'https://weave.projectfibre.com';
export const SITE_ORIGIN = 'https://blog.projectfibre.com';
export const DEFAULT_BRAND_IMAGE = `${SITE_ORIGIN}/assets/aistudio/Project_Fibre_Brand_Logo_19b3c9c3.jpeg`;

export const SITE_TITLE =
  'Project Fibre: Blog — Weaving Tutorials, Drafts & Fiber Arts';
export const SITE_META_DESCRIPTION =
  'Project Fibre: Blog is a fibre arts blog and resource by Danielle featuring weaving drafts, handspinning, embroidery, cross stitch, and maker tools.';

const INDEXABLE_ROBOTS =
  'index, follow, max-image-preview:large, max-video-preview:-1, max-snippet:-1';

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string) {
  const el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (el) el.remove();
}

function setCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function setJsonLd(schema: Record<string, unknown>) {
  const id = 'project-fibre-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schema);
}

function buildParentOrganizationNode() {
  return {
    '@type': 'Organization',
    '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
    name: 'Project Fibre',
    url: PARENT_BRAND_ORIGIN,
    logo: {
      '@type': 'ImageObject',
      url: DEFAULT_BRAND_IMAGE,
    },
    sameAs: [
      SITE_ORIGIN,
      WEAVE_APP_ORIGIN,
      'https://ko-fi.com/projectfibre',
    ],
  };
}

function buildWebSiteNode() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    name: 'Project Fibre: Blog',
    url: `${SITE_ORIGIN}/`,
    description: SITE_META_DESCRIPTION,
    inLanguage: 'en-US',
    publisher: {
      '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
    },
  };
}

function resolveAbsoluteImage(image?: string): string {
  const resolved = resolvePostAssetUrl(image);
  if (!resolved) return DEFAULT_BRAND_IMAGE;
  if (/^https?:\/\//i.test(resolved)) return resolved;
  if (resolved.startsWith('/')) return `${SITE_ORIGIN}${resolved}`;
  return `${SITE_ORIGIN}/${resolved}`;
}

export function applyHomeSeo(postsCount: number) {
  document.title = SITE_TITLE;
  setCanonical(`${SITE_ORIGIN}/`);
  setMetaTag('name', 'robots', INDEXABLE_ROBOTS);
  setMetaTag('name', 'description', SITE_META_DESCRIPTION);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', SITE_TITLE);
  setMetaTag('property', 'og:description', SITE_META_DESCRIPTION);
  setMetaTag('property', 'og:url', `${SITE_ORIGIN}/`);
  setMetaTag('property', 'og:image', DEFAULT_BRAND_IMAGE);
  removeMetaTag('property', 'article:published_time');
  removeMetaTag('property', 'article:modified_time');

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', SITE_TITLE);
  setMetaTag('name', 'twitter:description', SITE_META_DESCRIPTION);
  setMetaTag('name', 'twitter:image', DEFAULT_BRAND_IMAGE);

  setJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      buildParentOrganizationNode(),
      buildWebSiteNode(),
      {
        '@type': 'Blog',
        '@id': `${SITE_ORIGIN}/#blog`,
        name: 'Project Fibre: Blog',
        url: `${SITE_ORIGIN}/`,
        description: SITE_META_DESCRIPTION,
        inLanguage: 'en-US',
        isPartOf: {
          '@id': `${SITE_ORIGIN}/#website`,
        },
        author: {
          '@type': 'Person',
          name: 'Danielle',
          url: `${SITE_ORIGIN}/`,
        },
        publisher: {
          '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
        },
        blogPostCount: postsCount,
      },
    ],
  });
}

export function applyResourcesSeo() {
  const title = 'App Resources — Project Fibre: Blog';
  const desc =
    'Interactive fibre arts apps and weaving draft tools curated by Danielle on Project Fibre: Blog, including Project Fibre: Weave.';
  const url = `${SITE_ORIGIN}/#/resources`;

  document.title = title;
  setCanonical(url);
  setMetaTag('name', 'robots', INDEXABLE_ROBOTS);
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', url);
  setMetaTag('property', 'og:image', DEFAULT_BRAND_IMAGE);
  removeMetaTag('property', 'article:published_time');
  removeMetaTag('property', 'article:modified_time');

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setMetaTag('name', 'twitter:image', DEFAULT_BRAND_IMAGE);

  setJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      buildParentOrganizationNode(),
      buildWebSiteNode(),
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        name: title,
        url,
        description: desc,
        isPartOf: {
          '@id': `${SITE_ORIGIN}/#website`,
        },
        publisher: {
          '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
        },
      },
    ],
  });
}

export function applyPostSeo(post: BlogPost) {
  const title = `${post.title} — Project Fibre: Blog`;
  const description = post.quickAnswer || post.excerpt || SITE_META_DESCRIPTION;
  const url = `${SITE_ORIGIN}/#/post/${encodeURIComponent(post.slug)}`;
  const rawImage =
    post.coverImage || post.thumbnailImage || post.video?.thumbnailUrl[0];
  const absoluteImage = resolveAbsoluteImage(rawImage);
  const dateModified = post.updatedIsoDate || post.isoDate;

  document.title = title;
  setCanonical(url);
  setMetaTag('name', 'robots', INDEXABLE_ROBOTS);
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:type', 'article');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:url', url);
  setMetaTag('property', 'og:image', absoluteImage);
  setMetaTag('property', 'article:published_time', post.isoDate);
  setMetaTag('property', 'article:modified_time', dateModified);

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', absoluteImage);

  const blogPosting: Record<string, unknown> = {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description,
    abstract: post.quickAnswer || post.excerpt,
    datePublished: post.isoDate,
    dateModified,
    inLanguage: 'en-US',
    url,
    articleSection: post.category,
    keywords: Array.isArray(post.tags) ? post.tags.join(', ') : post.category,
    image: absoluteImage,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', '[data-aeo-quick-answer]'],
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    isPartOf: {
      '@id': `${SITE_ORIGIN}/#blog`,
    },
    author: {
      '@type': 'Person',
      name: post.author?.name || 'Danielle',
      url: `${SITE_ORIGIN}/`,
    },
    publisher: {
      '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
    },
  };

  const graph: Record<string, unknown>[] = [
    buildParentOrganizationNode(),
    buildWebSiteNode(),
    {
      '@type': 'Blog',
      '@id': `${SITE_ORIGIN}/#blog`,
      name: 'Project Fibre: Blog',
      url: `${SITE_ORIGIN}/`,
      publisher: {
        '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
      },
    },
    blogPosting,
  ];

  if (post.video) {
    const videoNodeId = `${url}#video`;
    const videoObject: Record<string, unknown> = {
      '@type': 'VideoObject',
      '@id': videoNodeId,
      name: post.video.title,
      description: post.video.description,
      thumbnailUrl: post.video.thumbnailUrl,
      uploadDate: post.video.uploadDate,
      embedUrl: post.video.embedUrl,
      contentUrl: post.video.contentUrl,
      publisher: {
        '@id': `${PARENT_BRAND_ORIGIN}/#organization`,
      },
    };
    if (post.video.duration) {
      videoObject.duration = post.video.duration;
    }
    blogPosting.video = { '@id': videoNodeId };
    graph.push(videoObject);
  }

  if (Array.isArray(post.faqs) && post.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: post.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  setJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function applyNotFoundSeo() {
  const title = '404: Page Not Found — Project Fibre: Blog';
  const desc =
    'The page you were looking for on Project Fibre: Blog could not be found.';
  document.title = title;
  setCanonical(`${SITE_ORIGIN}/`);
  setMetaTag('name', 'robots', 'noindex, nofollow');
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:image', DEFAULT_BRAND_IMAGE);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setMetaTag('name', 'twitter:image', DEFAULT_BRAND_IMAGE);
  removeMetaTag('property', 'article:published_time');
  removeMetaTag('property', 'article:modified_time');
}
