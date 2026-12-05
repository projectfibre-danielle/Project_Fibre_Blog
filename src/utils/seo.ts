import { BlogPost } from '../types/blog';

export const SITE_ORIGIN = 'https://blog.projectfibre.com';
export const SITE_TITLE =
  'Project Fibre: Blog — Weaving Tutorials, Drafts & Fiber Arts';
export const SITE_META_DESCRIPTION =
  'Project Fibre: Blog is a fibre arts blog and resource by Danielle featuring weaving drafts, handspinning, embroidery, cross stitch, and maker tools.';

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

export function applyHomeSeo(postsCount: number) {
  document.title = SITE_TITLE;
  setCanonical(`${SITE_ORIGIN}/`);
  setMetaTag('name', 'description', SITE_META_DESCRIPTION);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', SITE_TITLE);
  setMetaTag('property', 'og:description', SITE_META_DESCRIPTION);
  setMetaTag('property', 'og:url', `${SITE_ORIGIN}/`);
  removeMetaTag('property', 'og:image');

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', SITE_TITLE);
  setMetaTag('name', 'twitter:description', SITE_META_DESCRIPTION);
  removeMetaTag('name', 'twitter:image');

  setJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Project Fibre: Blog',
    url: `${SITE_ORIGIN}/`,
    description: SITE_META_DESCRIPTION,
    author: {
      '@type': 'Person',
      name: 'Danielle',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Project Fibre: Blog',
    },
    blogPostCount: postsCount,
  });
}

export function applyResourcesSeo() {
  const title = 'App Resources — Project Fibre: Blog';
  const desc =
    'Interactive fibre arts apps and weaving draft tools curated by Danielle on Project Fibre: Blog, including Project Fibre: Weave.';
  const url = `${SITE_ORIGIN}/#/resources`;

  document.title = title;
  setCanonical(url);
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', url);
  removeMetaTag('property', 'og:image');

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  removeMetaTag('name', 'twitter:image');

  setJsonLd({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    url,
    description: desc,
    isPartOf: {
      '@type': 'Blog',
      name: 'Project Fibre: Blog',
      url: `${SITE_ORIGIN}/`,
    },
  });
}

export function applyPostSeo(post: BlogPost) {
  const title = `${post.title} — Project Fibre: Blog`;
  const description = post.excerpt || SITE_META_DESCRIPTION;
  const url = `${SITE_ORIGIN}/#/post/${encodeURIComponent(post.slug)}`;
  const image = post.coverImage || post.thumbnailImage;

  document.title = title;
  setCanonical(url);
  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:type', 'article');
  setMetaTag('property', 'og:site_name', 'Project Fibre: Blog');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:url', url);

  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);

  if (image) {
    setMetaTag('property', 'og:image', image);
    setMetaTag('name', 'twitter:image', image);
  } else {
    removeMetaTag('property', 'og:image');
    removeMetaTag('name', 'twitter:image');
  }

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    datePublished: post.isoDate,
    url,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    author: {
      '@type': 'Person',
      name: post.author?.name || 'Danielle',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Project Fibre: Blog',
    },
  };
  if (image) {
    schema.image = image;
  }

  setJsonLd(schema);
}

export function applyNotFoundSeo() {
  const title = '404: Page Not Found — Project Fibre: Blog';
  const desc = 'The page you were looking for on Project Fibre: Blog could not be found.';
  document.title = title;
  setCanonical(`${SITE_ORIGIN}/`);
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
}
