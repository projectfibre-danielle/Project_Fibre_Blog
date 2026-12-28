/**
 * Copyright (c) 2026 Project Fibre. All rights reserved.
 */

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Heart,
  Layers,
  Search,
} from 'lucide-react';
import { FolderCard } from './components/FolderCard';
import { Header, NavDestination } from './components/Header';
import { NewsletterForm } from './components/NewsletterForm';
import { ResilientImage } from './components/ResilientImage';
import { LoadingScreen, NotFound404 } from './components/SquirrelIllustrations';
import { useTheme } from './context/ThemeContext';
import { DEFAULT_AUTHOR, INITIAL_POSTS } from './data/posts';
import { BlogPost, CraftCategory } from './types/blog';
import {
  applyHomeSeo,
  applyNotFoundSeo,
  applyPostSeo,
  applyResourcesSeo,
} from './utils/seo';

const PostReader = React.lazy(() =>
  import('./components/PostReader').then((m) => ({ default: m.PostReader }))
);
const ResourcesPage = React.lazy(() =>
  import('./components/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);

type FilterTab = 'All' | CraftCategory | 'Saved';
type RouteView =
  | { type: 'home' }
  | { type: 'resources' }
  | { type: 'post'; slug: string }
  | { type: 'not-found' };

const STORAGE_SAVED_KEY = 'project_fibre_saved_ids_v1';

const SITE_DESCRIPTION =
  'Project Fibre: Blog is a fibre arts blog dedicated to all things fibre and equipping fibre artists with good resources and apps to make all things fibre easier and more enjoyable.';

function formatTopicLabel(raw: string): string {
  return raw
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const ACTIVE_POST_TOPICS: string[] = (() => {
  const seen = new Map<string, string>();
  const addTopic = (raw?: string) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, formatTopicLabel(trimmed));
    }
  };
  for (const post of INITIAL_POSTS) {
    addTopic(post.category);
    if (Array.isArray(post.tags)) {
      for (const tag of post.tags) {
        addTopic(tag);
      }
    }
  }
  return Array.from(seen.values());
})();

function findMatchingTopic(raw: string): string | undefined {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return undefined;
  return ACTIVE_POST_TOPICS.find((t) => t.toLowerCase() === normalized);
}

function getNormalizedPathname(): string {
  if (typeof window === 'undefined') return '/';
  const rawPath = window.location.pathname || '/';
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  let normalized = rawPath;
  if (base && base !== '/' && normalized.startsWith(base)) {
    normalized = normalized.slice(base.length) || '/';
  }
  return normalized || '/';
}

function isUnknownPathname(): boolean {
  const normalized = getNormalizedPathname();
  return (
    normalized !== '/' &&
    normalized !== '' &&
    normalized !== '/index.html' &&
    normalized !== '/resources' &&
    !normalized.startsWith('/post/')
  );
}

function parseHashRoute(): { route: RouteView; category?: CraftCategory } {
  const hash = window.location.hash;

  if (!hash) {
    const pathname = getNormalizedPathname();
    if (pathname === '/resources') {
      return { route: { type: 'resources' } };
    }
    if (pathname.startsWith('/post/')) {
      const slug = decodeURIComponent(pathname.slice('/post/'.length)).trim();
      return slug ? { route: { type: 'post', slug } } : { route: { type: 'not-found' } };
    }
    if (isUnknownPathname()) {
      return { route: { type: 'not-found' } };
    }
  }

  if (!hash || hash === '#' || hash === '#/') {
    return { route: { type: 'home' } };
  }
  if (hash === '#/resources') {
    return { route: { type: 'resources' } };
  }
  if (hash.startsWith('#/post/')) {
    const slug = decodeURIComponent(hash.slice('#/post/'.length)).trim();
    if (!slug) return { route: { type: 'not-found' } };
    return {
      route: {
        type: 'post',
        slug,
      },
    };
  }
  if (hash.startsWith('#/category/')) {
    const rawCat = decodeURIComponent(hash.slice('#/category/'.length));
    const matchedTopic = findMatchingTopic(rawCat);
    if (matchedTopic) {
      return { route: { type: 'home' }, category: matchedTopic };
    }
    return { route: { type: 'not-found' } };
  }
  return { route: { type: 'not-found' } };
}

export default function App() {
  const { isKraken } = useTheme();
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const initialParsed = parseHashRoute();
  const [route, setRoute] = useState<RouteView>(initialParsed.route);
  const [filterTab, setFilterTab] = useState<FilterTab>(
    initialParsed.category || 'All'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const archiveSectionRef = useRef<HTMLElement | null>(null);
  const aboutSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      if (parsed.category) {
        setFilterTab(parsed.category);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  const allPosts: BlogPost[] = INITIAL_POSTS;

  const activePost = useMemo(
    () =>
      route.type === 'post'
        ? allPosts.find((p) => p.slug === route.slug) || null
        : null,
    [route, allPosts]
  );

  const isNotFound =
    route.type === 'not-found' || (route.type === 'post' && !activePost);

  // Dynamic SEO updates per view / blog post
  useEffect(() => {
    if (isNotFound) {
      applyNotFoundSeo();
      return;
    }
    if (route.type === 'resources') {
      applyResourcesSeo();
      return;
    }
    if (route.type === 'post' && activePost) {
      applyPostSeo(activePost);
      return;
    }
    applyHomeSeo(allPosts.length);
  }, [route, activePost, isNotFound, allPosts.length]);

  const leadPost = useMemo(
    () =>
      allPosts.length > 0
        ? allPosts.find((p) => p.featuredTier === 'lead') || allPosts[0]
        : null,
    [allPosts]
  );

  const featuredPosts = useMemo(
    () =>
      leadPost ? allPosts.filter((p) => p.id !== leadPost.id).slice(0, 3) : [],
    [allPosts, leadPost]
  );

  const filteredArchivePosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allPosts.filter((post) => {
      if (filterTab === 'Saved' && !savedIds.includes(post.id)) {
        return false;
      }
      if (filterTab !== 'All' && filterTab !== 'Saved') {
        const target = String(filterTab).trim().toLowerCase();
        const matchesCategory =
          typeof post.category === 'string' &&
          post.category.trim().toLowerCase() === target;
        const matchesTag =
          Array.isArray(post.tags) &&
          post.tags.some((t) => String(t).trim().toLowerCase() === target);
        if (!matchesCategory && !matchesTag) {
          return false;
        }
      }
      if (!query) return true;
      const safeTitle = typeof post.title === 'string' ? post.title : '';
      const safeExcerpt = typeof post.excerpt === 'string' ? post.excerpt : '';
      const safeDossier =
        typeof post.dossierExcerpt === 'string' ? post.dossierExcerpt : '';
      const safeCategory = typeof post.category === 'string' ? post.category : '';
      const safeSpecs = Array.isArray(post.specs) ? post.specs : [];
      const safeTags = Array.isArray(post.tags) ? post.tags : [];
      return (
        safeTitle.toLowerCase().includes(query) ||
        safeExcerpt.toLowerCase().includes(query) ||
        safeDossier.toLowerCase().includes(query) ||
        safeCategory.toLowerCase().includes(query) ||
        safeSpecs.some((s) => String(s?.value ?? '').toLowerCase().includes(query)) ||
        safeTags.some((t) => String(t ?? '').toLowerCase().includes(query))
      );
    });
  }, [allPosts, filterTab, savedIds, searchQuery]);

  const openPost = (slug: string) => {
    window.location.hash = `#/post/${encodeURIComponent(slug)}`;
    setRoute({ type: 'post', slug });
  };

  const openCategoryPosts = (category: FilterTab, shouldScroll = true) => {
    setFilterTab(category);
    if (category === 'All' || category === 'Saved') {
      window.location.hash = '#/';
    } else {
      window.location.hash = `#/category/${encodeURIComponent(category)}`;
    }
    setRoute({ type: 'home' });
    if (shouldScroll) {
      setTimeout(() => {
        archiveSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const openResources = () => {
    window.location.hash = '#/resources';
    setRoute({ type: 'resources' });
  };

  const goHome = () => {
    if (isUnknownPathname()) {
      const base = import.meta.env.BASE_URL || '/';
      window.history.replaceState(null, '', base);
    }
    window.location.hash = '#/';
    setRoute({ type: 'home' });
    setFilterTab('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNavigate = (dest: NavDestination) => {
    if (dest === 'resources') {
      openResources();
      return;
    }
    if (dest === 'all-posts') {
      goHome();
    }
  };

  const activeNav: NavDestination = useMemo(() => {
    if (route.type === 'resources') return 'resources';
    return 'all-posts';
  }, [route.type]);

  const filterTabs: FilterTab[] = ['All', ...ACTIVE_POST_TOPICS, 'Saved'];

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-foreground font-body">
      <Header activeNav={activeNav} onNavigate={handleNavigate} />

      <main className="flex-1">
        {isNotFound ? (
          <NotFound404 onReturnHome={goHome} />
        ) : route.type === 'resources' ? (
          <Suspense fallback={<LoadingScreen message="Opening studio app resources..." />}>
            <ResourcesPage onBack={goHome} />
          </Suspense>
        ) : route.type === 'post' && activePost ? (
          <Suspense fallback={<LoadingScreen message="Unwinding post notes..." />}>
            <PostReader
              post={activePost}
              allPosts={allPosts}
              isSaved={savedIds.includes(activePost.id)}
              onToggleSave={toggleSave}
              onBack={goHome}
              onSelectPost={openPost}
            />
          </Suspense>
        ) : (
          <>
            {/* Tier 1: Hero on Glossy Knitted Dot Mesh Canvas */}
            <section className="knitted-dot-mesh border-b border-border/50 relative overflow-hidden">
              <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 py-12 sm:py-16 lg:py-20">
                {leadPost ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                    <div className="lg:col-span-7 flex flex-col justify-center">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tracking-wider text-muted-foreground mb-4">
                        <span>Lead Post</span>
                        <span aria-hidden="true">·</span>
                        <span>{leadPost.category}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={leadPost.isoDate}>{leadPost.publishedAt}</time>
                        {leadPost.updatedDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Updated{' '}
                              <time dateTime={leadPost.updatedIsoDate || leadPost.isoDate}>
                                {leadPost.updatedDate}
                              </time>
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {leadPost.readTimeMinutes} min read
                        </span>
                      </div>

                      <h1 className="font-heading text-[36px] sm:text-[46px] lg:text-[54px] text-foreground">
                        {leadPost.title}
                      </h1>

                      <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-[54ch] line-clamp-3">
                        {leadPost.excerpt}
                      </p>

                      <div className="mt-7 flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => openPost(leadPost.slug)}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
                        >
                          <span>Read Post</span>
                          <ArrowRight size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSave(leadPost.id)}
                          className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            savedIds.includes(leadPost.id)
                              ? 'glossy-primary ring-2 ring-primary/35'
                              : 'glossy-secondary'
                          }`}
                        >
                          <Bookmark
                            size={15}
                            className={
                              savedIds.includes(leadPost.id) ? 'fill-current' : ''
                            }
                          />
                          <span>
                            {savedIds.includes(leadPost.id) ? 'Saved' : 'Save Post'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <FolderCard
                      className="lg:col-span-5"
                      tabLabel={
                        (Array.isArray(leadPost.specs) ? leadPost.specs : []).length > 0
                          ? 'Post Dossier · Specs'
                          : 'Post Dossier'
                      }
                      bodyClassName="p-7 sm:p-8 flex flex-col justify-between"
                    >
                      <div className="folder-crease pt-3 -mt-2 space-y-4">
                        {/* Scaled thumbnail + concise excerpt in Post Dossier */}
                        <div className="flex items-start gap-4">
                          {leadPost.thumbnailImage && (
                            <button
                              type="button"
                              onClick={() => openPost(leadPost.slug)}
                              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-border/60 bg-muted shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <ResilientImage
                                src={leadPost.thumbnailImage}
                                alt={leadPost.title}
                                hideOnError
                                className="w-full h-full object-cover"
                              />
                            </button>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-card-foreground/90 leading-relaxed">
                              {leadPost.dossierExcerpt}
                            </p>
                          </div>
                        </div>

                        {(Array.isArray(leadPost.specs) ? leadPost.specs : []).length > 0 ? (
                          <dl className="divide-y divide-border/45">
                            {(Array.isArray(leadPost.specs) ? leadPost.specs : [])
                              .slice(0, 4)
                              .map((spec) => (
                                <div
                                  key={spec.label}
                                  className="py-2 flex items-baseline justify-between gap-4"
                                >
                                  <dt className="font-mono text-xs text-muted-foreground">
                                    {spec.label}
                                  </dt>
                                  <dd className="font-mono text-sm font-semibold text-foreground tabular-nums">
                                    {spec.value}
                                  </dd>
                                </div>
                              ))}
                          </dl>
                        ) : (
                          <p className="font-mono text-xs text-muted-foreground leading-relaxed">
                            {(Array.isArray(leadPost.tags) ? leadPost.tags : []).length > 0
                              ? (leadPost.tags || []).slice(0, 6).join(' · ')
                              : `${leadPost.category} · ${leadPost.readTimeMinutes} min read`}
                          </p>
                        )}
                      </div>

                      <div className="mt-6 pt-5 border-t border-border/45 flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-full glossy-primary flex items-center justify-center font-heading text-sm"
                          aria-hidden="true"
                        >
                          {(leadPost.author?.name || 'D').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-foreground">
                            {leadPost.author?.name || DEFAULT_AUTHOR.name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {leadPost.author?.role || DEFAULT_AUTHOR.role}
                          </div>
                        </div>
                      </div>
                    </FolderCard>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                    {/* Empty Blog Editorial Welcome Split */}
                    <div className="lg:col-span-7 flex flex-col justify-center">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tracking-wider text-muted-foreground mb-4">
                        <span>Founded by Danielle</span>
                        <span aria-hidden="true">·</span>
                        <span>Weaving, Spinning, Knitting, Crochet &amp; Stitch</span>
                      </div>

                      <h1 className="font-heading text-[38px] sm:text-[48px] lg:text-[56px] text-foreground">
                        Project Fibre: Blog
                      </h1>

                      <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed max-w-[56ch]">
                        {SITE_DESCRIPTION}
                      </p>

                      <div className="mt-8 flex flex-wrap items-center gap-4">
                        <a
                          href="#/resources"
                          onClick={(e) => {
                            e.preventDefault();
                            openResources();
                          }}
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
                        >
                          <Layers size={16} />
                          <span>Explore App Resources</span>
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            archiveSectionRef.current?.scrollIntoView({
                              behavior: 'smooth',
                            })
                          }
                          className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold glossy-secondary whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
                        >
                          <span>Browse by Craft</span>
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Right Column: Featured Companion App Manila Folder */}
                    <FolderCard
                      className="lg:col-span-5"
                      tabLabel="Featured Studio Tool"
                      bodyClassName="p-7 sm:p-8 flex flex-col justify-between"
                    >
                      <div className="space-y-3 folder-crease pt-3 -mt-2">
                        <div className="font-heading text-2xl sm:text-3xl text-foreground">
                          <a
                            href="https://weave.projectfibre.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary transition-colors underline decoration-[#e8b4c8] decoration-2 underline-offset-4"
                          >
                            Project Fibre: Weave
                          </a>
                        </div>

                        <h2 className="font-heading text-base sm:text-lg text-muted-foreground">
                          A weaving draft making application
                        </h2>

                        <p className="text-sm sm:text-base text-card-foreground/90 leading-relaxed pt-1">
                          Project Fibre: Weave is a free, browser-based weaving draft editor built for fiddly handed fiber fanatics and weavers who think in grids. Draft 2–16 shaft, 2–18 treadle patterns across interactive threading, tie-up, and treadling grids, import and export .WIF files, simulate live drawdowns, and calculate warp and weft yardage with the yarn stash calculator.
                        </p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-border/45 flex flex-wrap items-center justify-between gap-3">
                        <a
                          href="https://weave.projectfibre.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glossy-primary text-xs font-semibold"
                        >
                          <span>Try Project Fibre: Weave today</span>
                          <ArrowUpRight size={14} />
                        </a>

                        <a
                          href="#/resources"
                          onClick={(e) => {
                            e.preventDefault();
                            openResources();
                          }}
                          className="text-xs font-mono font-semibold text-primary hover:underline"
                        >
                          All Resources →
                        </a>
                      </div>
                    </FolderCard>
                  </div>
                )}

                {/* Full-Width 4-Column Studio Overview Manila Folder */}
                <FolderCard
                  className="mt-10"
                  tabLabel="Studio Index"
                  bodyClassName="p-5 sm:p-6"
                >
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    <div className="px-2">
                      <div className="font-mono text-xs font-semibold text-muted-foreground">
                        Published Posts
                      </div>
                      <div className="mt-1 font-heading text-2xl text-foreground tabular-nums">
                        {allPosts.length} {allPosts.length === 1 ? 'Post' : 'Posts'}
                      </div>
                    </div>

                    <div className="px-2">
                      <div className="font-mono text-xs font-semibold text-muted-foreground">
                        Topics &amp; Tags
                      </div>
                      <div className="mt-1 font-heading text-2xl text-foreground tabular-nums">
                        {ACTIVE_POST_TOPICS.length}{' '}
                        {ACTIVE_POST_TOPICS.length === 1 ? 'Tag' : 'Tags'}
                      </div>
                    </div>

                    <div className="px-2">
                      <div className="font-mono text-xs font-semibold text-muted-foreground">
                        Saved Reading List
                      </div>
                      <div className="mt-1 font-heading text-2xl text-foreground tabular-nums">
                        {savedIds.length} Saved
                      </div>
                    </div>

                    <div className="px-2">
                      <div className="font-mono text-xs font-semibold text-muted-foreground">
                        App Resources
                      </div>
                      <a
                        href="#/resources"
                        onClick={(e) => {
                          e.preventDefault();
                          openResources();
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 font-heading text-lg sm:text-xl text-foreground underline decoration-primary/60 decoration-2 underline-offset-4 hover:text-primary transition-colors"
                      >
                        <Layers size={18} />
                        <span>Project Fibre: Weave</span>
                      </a>
                    </div>
                  </div>
                </FolderCard>
              </div>
            </section>

            {/* Tier 2: Post Dossiers (shown once Danielle adds posts) */}
            {featuredPosts.length > 0 && (
              <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 py-14 sm:py-16">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-heading text-2xl sm:text-4xl text-foreground">
                      Post Dossiers
                    </h2>
                    <p className="mt-2 text-sm sm:text-base text-muted-foreground">
                      Pattern notebooks, yarn studies, and textile guides from the studio bench.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      archiveSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="text-sm font-semibold text-foreground underline decoration-primary/60 decoration-2 underline-offset-4 hover:text-primary inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Browse All Posts</span>
                    <ArrowRight size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                  {featuredPosts.map((post) => {
                    const isSaved = savedIds.includes(post.id);
                    const thumbSrc = post.thumbnailImage;
                    return (
                      <FolderCard
                        key={post.id}
                        as="article"
                        interactive
                        tabLabel={`${post.category} · ${post.publishedAt}`}
                        bodyClassName="flex flex-col overflow-hidden"
                      >
                        {thumbSrc && (
                          <button
                            type="button"
                            onClick={() => openPost(post.slug)}
                            className="block w-full h-44 overflow-hidden bg-muted border-b border-border/45 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ResilientImage
                              src={thumbSrc}
                              alt={post.title}
                              hideOnError
                              className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                            />
                          </button>
                        )}

                        <div className="p-6 flex-1 flex flex-col">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-foreground mb-2.5">
                            <time dateTime={post.isoDate}>{post.publishedAt}</time>
                            {post.updatedDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  Updated{' '}
                                  <time dateTime={post.updatedIsoDate || post.isoDate}>
                                    {post.updatedDate}
                                  </time>
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {post.readTimeMinutes} min read
                            </span>
                          </div>

                          <h3 className="font-heading text-xl text-foreground">
                            <button
                              type="button"
                              onClick={() => openPost(post.slug)}
                              className="text-left hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                            >
                              {post.title}
                            </button>
                          </h3>

                          <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed flex-1">
                            {post.dossierExcerpt}
                          </p>

                          <div className="mt-5 pt-4 border-t border-border/45 flex items-center justify-between gap-3">
                            <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums truncate">
                              {Array.isArray(post.specs) && post.specs[0]
                                ? `${post.specs[0].label}: ${post.specs[0].value}`
                                : Array.isArray(post.tags) && post.tags.length > 0
                                ? post.tags.slice(0, 2).join(' · ')
                                : post.category}
                            </span>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleSave(post.id)}
                                aria-label={
                                  isSaved ? 'Remove bookmark' : 'Bookmark post'
                                }
                                className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                                  isSaved
                                    ? 'glossy-primary'
                                    : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                                }`}
                              >
                                <Bookmark
                                  size={14}
                                  className={isSaved ? 'fill-current' : ''}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => openPost(post.slug)}
                                className="px-3.5 py-1.5 rounded-full glossy-secondary text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <span>Read</span>
                                <ArrowRight size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </FolderCard>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Tier 3: Blog Posts by Type & Archive Manila Folder */}
            <section
              ref={archiveSectionRef}
              id="blog-posts"
              className="border-y border-border/45 py-14 sm:py-16"
            >
              <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
                  <div>
                    <h2 className="font-heading text-2xl sm:text-3xl text-foreground">
                      Blog Posts by Type
                    </h2>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Browse published posts by topic and craft tag.
                    </p>
                  </div>

                  {/* Search Input */}
                  <div className="relative w-full lg:w-80">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search posts, fibres, or tools..."
                      aria-label="Search blog archive"
                      className="w-full pl-10 pr-4 py-2.5 rounded-full bg-card/90 border border-border/75 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                {/* Interactive Filter Tabs */}
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6"
                  role="tablist"
                  aria-label="Filter blog posts by craft type"
                >
                  {filterTabs.map((tab) => {
                    const active = filterTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => openCategoryPosts(tab, false)}
                        className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active ? 'glossy-primary' : 'glossy-secondary'
                        }`}
                      >
                        {tab === 'All'
                          ? 'All Posts'
                          : tab === 'Saved'
                          ? `Saved (${savedIds.length})`
                          : tab}
                      </button>
                    );
                  })}
                </div>

                {/* Archive Dossier List / Clean Empty State inside Manila Folder */}
                <FolderCard
                  tabLabel={
                    filterTab === 'All'
                      ? 'Project Archive · All Posts'
                      : `Project Archive · ${filterTab}`
                  }
                  bodyClassName="divide-y divide-border/40 overflow-hidden"
                >
                  {allPosts.length === 0 ? (
                    <div className="p-10 sm:p-14 text-center max-w-xl mx-auto">
                      <h3 className="font-heading text-2xl text-foreground">
                        No blog posts published yet
                      </h3>
                      <p className="mt-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed">
                        New articles on weaving, spinning, knitting, crochet, cross stitch, and embroidery will appear here as Danielle publishes them.
                      </p>
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <a
                          href="#/resources"
                          onClick={(e) => {
                            e.preventDefault();
                            openResources();
                          }}
                          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full glossy-primary text-sm font-semibold"
                        >
                          <Layers size={15} />
                          <span>Visit App Resources</span>
                        </a>
                      </div>
                    </div>
                  ) : filteredArchivePosts.length === 0 ? (
                    <div className="p-10 text-center">
                      <p className="font-heading text-lg text-foreground">
                        No posts in {filterTab === 'All' ? 'this search' : filterTab} yet
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try clearing your filters or selecting another craft category.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterTab('All');
                          setSearchQuery('');
                          window.location.hash = '#/';
                        }}
                        className="mt-4 px-5 py-2 rounded-full glossy-primary text-xs font-semibold cursor-pointer"
                      >
                        Show All Posts
                      </button>
                    </div>
                  ) : (
                    filteredArchivePosts.map((post) => {
                      const isSaved = savedIds.includes(post.id);
                      const thumbSrc = post.thumbnailImage;
                      return (
                        <div
                          key={post.id}
                          className="p-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-secondary/25 transition-colors"
                        >
                          <div className="flex items-start gap-4 max-w-2xl min-w-0">
                            {thumbSrc && (
                              <button
                                type="button"
                                onClick={() => openPost(post.slug)}
                                className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-border/60 bg-muted shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <ResilientImage
                                  src={thumbSrc}
                                  alt={post.title}
                                  hideOnError
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            )}

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted-foreground mb-1.5">
                                <span>{post.category}</span>
                                <span aria-hidden="true">·</span>
                                <time dateTime={post.isoDate}>{post.publishedAt}</time>
                                {post.updatedDate && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      Updated{' '}
                                      <time dateTime={post.updatedIsoDate || post.isoDate}>
                                        {post.updatedDate}
                                      </time>
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {post.readTimeMinutes} min read
                                </span>
                              </div>

                              <h3 className="font-heading text-lg sm:text-xl text-foreground">
                                <button
                                  type="button"
                                  onClick={() => openPost(post.slug)}
                                  className="text-left hover:text-primary transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
                                >
                                  {post.title}
                                </button>
                              </h3>

                              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                                {post.dossierExcerpt}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            {Array.isArray(post.specs) && post.specs[0] && (
                              <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                                {post.specs[0].value}
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => toggleSave(post.id)}
                              aria-label={
                                isSaved ? 'Remove bookmark' : 'Bookmark post'
                              }
                              className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                                isSaved
                                  ? 'glossy-primary'
                                  : 'glossy-secondary'
                              }`}
                            >
                              <Bookmark
                                size={14}
                                className={isSaved ? 'fill-current' : ''}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => openPost(post.slug)}
                              className="px-4 py-2 rounded-full glossy-primary text-xs font-semibold whitespace-nowrap cursor-pointer"
                            >
                              Read Post
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </FolderCard>
              </div>
            </section>

            {/* About Danielle Section inside Manila Project Folder */}
            <section
              ref={aboutSectionRef}
              className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 py-16 sm:py-20"
            >
              <FolderCard
                tabLabel="Studio File · Founded by Danielle"
                bodyClassName="p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                <div className="lg:col-span-8 space-y-5">
                  <h2 className="font-heading text-3xl sm:text-4xl text-foreground">
                    A quiet home for every strand, stitch, and shuttle.
                  </h2>

                  <p className="text-base text-card-foreground/90 leading-relaxed max-w-2xl">
                    Hi, I’m Danielle—founder of Project Fibre: Blog and a weaver, spinner, knitter, crocheter, cross stitcher, needlepointer, tambour crocheter, embroiderer, and bead weaver. Project Fibre: Blog is a fibre arts blog and online resource dedicated to all things fibre and equipping fibre artists with good apps to make all things fibre easier and more enjoyable.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <a
                      href="#/resources"
                      onClick={(e) => {
                        e.preventDefault();
                        openResources();
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold whitespace-nowrap"
                    >
                      <Layers size={15} />
                      <span>App Resources</span>
                    </a>

                    <a
                      href="https://weave.projectfibre.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full glossy-secondary text-sm font-semibold whitespace-nowrap"
                    >
                      <span>Project Fibre: Weave</span>
                      <ArrowUpRight size={15} />
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-4 space-y-5">
                  <FolderCard tabLabel="Crafts Explored" bodyClassName="p-5">
                    <p className="text-sm text-foreground leading-relaxed">
                      {DEFAULT_AUTHOR.role.replace(
                        'Founder of Project Fibre: Blog · ',
                        ''
                      )}
                    </p>
                  </FolderCard>

                  <FolderCard
                    variant="plum"
                    tabLabel="Project Fibre: Weave"
                    bodyClassName="p-5"
                  >
                    <p className="text-sm leading-relaxed opacity-90">
                      Project Fibre: Weave is a free, browser-based weaving draft editor built for fiddly handed fiber fanatics and weavers who think in grids. Draft 2–16 shaft, 2–18 treadle patterns across interactive threading, tie-up, and treadling grids, import and export .WIF files, simulate live drawdowns, and calculate warp and weft yardage with the yarn stash calculator.
                    </p>
                  </FolderCard>
                </div>
              </FolderCard>
            </section>

            {/* Kit Newsletter Signup inside Manila Folder */}
            <section
              aria-label="Newsletter signup"
              className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 pb-16 sm:pb-20"
            >
              <NewsletterForm />
            </section>
          </>
        )}
      </main>

      {/* Deep Mulberry Plum Glossy Footer (Copyright keeps "Project Fibre", Giving Fibre is a button) */}
      <footer
        role="contentinfo"
        className="glossy-plum-panel border-x-0 border-b-0 pt-12 pb-8"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-8 pb-8 border-b border-current/20">
            <div className="flex items-start gap-4 max-w-lg">
              <img
                src={
                  isKraken
                    ? `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Kraken_Style_Logo_61e8e8b8.jpeg`
                    : `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Brand_Logo_19b3c9c3.jpeg`
                }
                alt="Project Fibre — Free Your Fiber seal logo"
                width={72}
                height={72}
                className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full object-cover border border-border/60 shadow-sm shrink-0 mt-0.5"
              />
              <div>
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    goHome();
                  }}
                  className="font-heading text-xl footer-accent hover:opacity-80 transition-opacity"
                >
                  Project Fibre: Blog
                </a>
                <p className="mt-2 text-sm opacity-80 max-w-sm leading-relaxed">
                  {SITE_DESCRIPTION}
                </p>
              </div>
            </div>

            <div className="md:min-w-[240px] space-y-4">
              <div>
                <div className="font-mono text-xs font-semibold footer-accent uppercase tracking-wider mb-3">
                  Project Fibre Ecosystem
                </div>
                <div className="flex flex-col gap-2 text-xs font-medium opacity-90">
                  <a
                    href="https://projectfibre.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline transition-colors"
                  >
                    Project Fibre (projectfibre.com)
                  </a>
                  <a
                    href="https://weave.projectfibre.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline transition-colors"
                  >
                    Project Fibre: Weave (weave.projectfibre.com)
                  </a>
                  <a
                    href="#/resources"
                    onClick={(e) => {
                      e.preventDefault();
                      openResources();
                    }}
                    className="hover:underline transition-colors"
                  >
                    App Resources
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      if (route.type !== 'home') {
                        goHome();
                        setTimeout(() => {
                          aboutSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                        }, 80);
                      } else {
                        aboutSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="text-left hover:underline transition-colors cursor-pointer"
                  >
                    About Danielle
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <a
                  href="https://ko-fi.com/projectfibre"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-giving-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full active:scale-[0.98] text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
                >
                  <Heart size={14} className="fill-current" />
                  <span>Giving Fibre</span>
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 text-xs font-mono opacity-75">
            <p>© {new Date().getFullYear()} Project Fibre. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
