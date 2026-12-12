import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronDown,
  HelpCircle,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import { BlogPost } from '../types/blog';
import { FolderCard } from './FolderCard';
import { GiscusComments } from './GiscusComments';
import { MarkdownRenderer } from './MarkdownRenderer';
import { NewsletterForm } from './NewsletterForm';
import { ResilientImage } from './ResilientImage';
import { WeaveAppCallout } from './WeaveAppCallout';

interface PostReaderProps {
  post: BlogPost;
  allPosts: BlogPost[];
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onBack: () => void;
  onSelectPost: (slug: string) => void;
}

export const PostReader: React.FC<PostReaderProps> = ({
  post,
  allPosts,
  isSaved,
  onToggleSave,
  onBack,
  onSelectPost,
}) => {
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [post.id]);

  useEffect(() => {
    const handleScroll = () => {
      const bar = progressBarRef.current;
      if (!bar) return;
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        bar.style.transform = 'scaleX(0)';
        return;
      }
      const ratio = Math.min(1, Math.max(0, scrollTop / docHeight));
      bar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [post.id]);

  const safeTitle = typeof post.title === 'string' ? post.title : 'Untitled Post';
  const safeExcerpt = typeof post.excerpt === 'string' ? post.excerpt : '';
  const safeQuickAnswer =
    typeof post.quickAnswer === 'string' && post.quickAnswer.trim()
      ? post.quickAnswer.trim()
      : '';
  const aeoAnswerText = safeQuickAnswer || safeExcerpt;
  const showSubtitleAboveQuickAnswer = Boolean(
    safeQuickAnswer && safeExcerpt && safeQuickAnswer !== safeExcerpt
  );

  const safeMarkdown = typeof post.markdownBody === 'string' ? post.markdownBody : '';
  const safeSpecs = Array.isArray(post.specs) ? post.specs : [];
  const safeTags = Array.isArray(post.tags) ? post.tags : [];
  const safeFaqs = Array.isArray(post.faqs) ? post.faqs : [];
  const hasInlineWeaveCallout = /<weave-callout|data-weave-callout|\[\[\s*(?:weave-callout|open-in-weave)\s*\]\]|<interactive-draft|\[\[\s*(?:interactive-draft|weaving-draft)\s*\]\]/i.test(
    safeMarkdown
  );
  const isWeavingPost =
    String(post.category || '').toLowerCase().includes('weav') ||
    safeTags.some((t) => t.toLowerCase().includes('weav'));

  const authorName =
    typeof post.author?.name === 'string' && post.author.name.trim()
      ? post.author.name.trim()
      : 'Danielle';
  const authorRole =
    typeof post.author?.role === 'string' && post.author.role.trim()
      ? post.author.role.trim()
      : 'Founder of Project Fibre: Blog · Weaver, Spinner, Knitter, Crocheter, Cross Stitcher, Needlepointer, Tambour Crocheter, Embroiderer & Bead Weaver';

  const currentIdx = allPosts.findIndex((p) => p.id === post.id);
  const prevPost = currentIdx > 0 ? allPosts[currentIdx - 1] : null;
  const nextPost =
    currentIdx >= 0 && currentIdx < allPosts.length - 1
      ? allPosts[currentIdx + 1]
      : null;

  return (
    <article className="relative pb-24">
      {/* Subtle top reading depth progress bar */}
      <div
        className="fixed top-16 left-0 right-0 h-[3px] bg-border/30 z-30 pointer-events-none"
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          className="h-full bg-primary transition-transform duration-100 origin-left"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Top Reader Controls Bar */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 pt-8 pb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold glossy-secondary py-2 px-4 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft size={16} />
          <span>Back to Blog Posts</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSaved ? 'glossy-primary' : 'glossy-secondary'
            }`}
          >
            <Bookmark size={14} className={isSaved ? 'fill-current' : ''} />
            <span>{isSaved ? 'Saved' : 'Save Post'}</span>
          </button>
        </div>
      </div>

      {/* Editorial Essay Header + Highlighted AEO Quick Answer Box */}
      <header className="max-w-[920px] mx-auto px-4 sm:px-6 text-center pt-4 pb-10">
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs font-mono tracking-wider text-muted-foreground mb-4">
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
          <span className="tabular-nums">{post.readTimeMinutes} min read</span>
          {safeTags.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{safeTags.join(' · ')}</span>
            </>
          )}
        </div>

        <h1 className="font-heading text-3xl sm:text-5xl text-foreground">
          {safeTitle}
        </h1>

        {showSubtitleAboveQuickAnswer && (
          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {safeExcerpt}
          </p>
        )}

        {aeoAnswerText && (
          <aside
            aria-label="Quick Answer Summary"
            data-aeo-quick-answer="true"
            className="mt-7 max-w-2xl mx-auto text-left rounded-2xl glossy-card p-5 sm:p-6 border-primary/40"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary mb-2">
              <Sparkles size={14} aria-hidden="true" />
              <span>Quick Answer</span>
            </div>
            <p className="text-sm sm:text-base text-card-foreground leading-relaxed">
              {aeoAnswerText}
            </p>
          </aside>
        )}
      </header>

      {/* Cover Media inside Manila Folder */}
      {post.coverImage && (
        <figure className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-12 mb-12">
          <FolderCard tabLabel="Studio Plate" bodyClassName="overflow-hidden">
            <ResilientImage
              src={post.coverImage}
              alt={safeTitle}
              className="w-full aspect-[16/9] object-cover"
            />
          </FolderCard>
          {post.coverCaption && (
            <figcaption className="mt-3 text-xs sm:text-sm text-muted-foreground italic text-center">
              {post.coverCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Optional Dedicated YouTube Video Walkthrough (when provided via post metadata) */}
      {post.video && !post.video.isInlineInMarkdown && (
        <section
          aria-label="Video walkthrough"
          className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-12 mb-10"
        >
          <FolderCard
            tabLabel={
              <span className="inline-flex items-center gap-1.5">
                <PlayCircle size={13} aria-hidden="true" />
                <span>Video Walkthrough</span>
              </span>
            }
            bodyClassName="p-4 sm:p-6"
          >
            <div className="aspect-video w-full overflow-hidden rounded-xl border border-border/70 bg-black shadow-md">
              <iframe
                src={post.video.embedUrl}
                title={post.video.title}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 block"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {post.video.title}
              </span>
              <a
                href={post.video.contentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-primary hover:underline"
              >
                Watch on YouTube →
              </a>
            </div>
          </FolderCard>
        </section>
      )}

      {/* Reading Canvas inside Manila Project File Folder */}
      {safeSpecs.length > 0 || post.butterTip || post.sageCheck ? (
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <FolderCard
            className="lg:col-span-8"
            tabLabel={`${post.category} · Project Notes`}
            bodyClassName="p-6 sm:p-10"
          >
            <div className="folder-crease pt-3 -mt-2">
              <MarkdownRenderer content={safeMarkdown} />
            </div>
          </FolderCard>

          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {safeSpecs.length > 0 && (
              <FolderCard tabLabel="Loom & Gauge Specs" bodyClassName="p-6">
                <dl className="divide-y divide-border/45">
                  {safeSpecs.map((spec) => (
                    <div
                      key={spec.label}
                      className="py-2.5 flex items-baseline justify-between gap-4"
                    >
                      <dt className="font-mono text-xs font-semibold text-muted-foreground tracking-wide">
                        {spec.label}
                      </dt>
                      <dd className="font-mono text-sm font-semibold text-foreground tabular-nums text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </FolderCard>
            )}

            {post.butterTip && (
              <FolderCard tabLabel="Atelier Pattern Note" bodyClassName="p-6">
                <p className="text-sm leading-relaxed text-card-foreground">
                  {post.butterTip}
                </p>
              </FolderCard>
            )}

            {post.sageCheck && (
              <FolderCard tabLabel="Gauge & Fibre Check" bodyClassName="p-6">
                <p className="text-sm leading-relaxed text-card-foreground">
                  {post.sageCheck}
                </p>
              </FolderCard>
            )}
          </aside>
        </div>
      ) : (
        <div className="max-w-[840px] mx-auto px-4 sm:px-6">
          <FolderCard
            tabLabel={`${post.category} · Project Notes`}
            bodyClassName="p-6 sm:p-10 lg:p-12"
          >
            <div className="folder-crease pt-3 -mt-2">
              <MarkdownRenderer content={safeMarkdown} />
            </div>
          </FolderCard>
        </div>
      )}

      {/* Companion App Subdomain Bridge Callout for Weaving Tutorials */}
      {isWeavingPost && !hasInlineWeaveCallout && (
        <div className="max-w-[840px] mx-auto px-4 sm:px-6 mt-8">
          <WeaveAppCallout />
        </div>
      )}

      {/* Optional Structured FAQ Section for AEO & Google Rich Results */}
      {safeFaqs.length > 0 && (
        <section
          aria-labelledby="post-faq-heading"
          className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 mt-12"
        >
          <FolderCard
            tabLabel={
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle size={13} aria-hidden="true" />
                <span>Frequently Asked Questions</span>
              </span>
            }
            bodyClassName="p-6 sm:p-8"
          >
            <h2
              id="post-faq-heading"
              className="font-heading text-2xl text-foreground mb-5"
            >
              Common Questions
            </h2>
            <dl className="divide-y divide-border/45">
              {safeFaqs.map((item, idx) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <dt className="font-semibold text-base text-foreground flex items-start justify-between gap-3">
                    <span>{item.question}</span>
                    <ChevronDown
                      size={16}
                      className="text-muted-foreground shrink-0 mt-1 opacity-60"
                      aria-hidden="true"
                    />
                  </dt>
                  <dd className="mt-2 text-sm sm:text-base text-card-foreground/90 leading-relaxed">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </FolderCard>
        </section>
      )}

      {/* Author Blurb moved to bottom of blog post content, right above comments */}
      <section
        aria-label="About the author"
        className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 mt-12"
      >
        <FolderCard
          tabLabel="Author Bio"
          bodyClassName="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-5"
        >
          {post.author?.avatar ? (
            <ResilientImage
              src={post.author.avatar}
              alt={authorName}
              className="w-14 h-14 rounded-full object-cover border border-border/60 shrink-0"
            />
          ) : (
            <div
              className="w-14 h-14 rounded-full glossy-primary flex items-center justify-center font-heading text-xl shrink-0"
              aria-hidden="true"
            >
              {authorName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="space-y-1">
            <div className="font-heading text-xl text-foreground">
              {authorName}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {authorRole}
            </p>
          </div>
        </FolderCard>
      </section>

      {/* Native Kit Newsletter Signup */}
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 mt-12">
        <NewsletterForm />
      </div>

      {/* Reader Comments via Giscus (GitHub Discussions) */}
      <GiscusComments
        key={post.slug || post.id}
        slug={post.slug || post.id}
        title={safeTitle}
      />

      {/* Previous / Next Essay Manila Folder Navigation */}
      <nav
        className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 mt-16 pt-10 border-t border-border/45 grid grid-cols-1 md:grid-cols-2 gap-6"
        aria-label="Adjacent essays"
      >
        {prevPost ? (
          <button
            type="button"
            onClick={() => onSelectPost(prevPost.slug)}
            className="folder-shell folder-shell-interactive text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
          >
            <div className="folder-back-flap" aria-hidden="true" />
            <div className="folder-tab">
              <ArrowLeft size={13} />
              <span>Previous Essay</span>
            </div>
            <div className="folder-body p-6 w-full">
              <div className="font-heading text-lg text-foreground group-hover:text-primary transition-colors">
                {prevPost.title}
              </div>
            </div>
          </button>
        ) : (
          <div />
        )}

        {nextPost && (
          <button
            type="button"
            onClick={() => onSelectPost(nextPost.slug)}
            className="folder-shell folder-shell-interactive text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl"
          >
            <div className="folder-back-flap" aria-hidden="true" />
            <div className="folder-tab">
              <span>Next Essay</span>
              <ArrowRight size={13} />
            </div>
            <div className="folder-body p-6 w-full md:text-right">
              <div className="font-heading text-lg text-foreground group-hover:text-primary transition-colors">
                {nextPost.title}
              </div>
            </div>
          </button>
        )}
      </nav>
    </article>
  );
};
