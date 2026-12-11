import React from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';

interface WeaveAppCalloutProps {
  title?: string;
  description?: string;
  ctaLabel?: string;
  href?: string;
  compact?: boolean;
  className?: string;
}

export const WeaveAppCallout: React.FC<WeaveAppCalloutProps> = ({
  title = 'Draft & calculate this weave interactively',
  description = 'Test threading, tie-up, treadling, ombre or marled palettes, and automatic warp/weft yardage directly in Project Fibre: Weave.',
  ctaLabel = 'Open this draft in Project Fibre: Weave',
  href = 'https://weave.projectfibre.com',
  compact = false,
  className = '',
}) => {
  const safeHref = /^https?:\/\/(?:[\w-]+\.)?projectfibre\.com(?:\/.*)?$/i.test(href)
    ? href
    : 'https://weave.projectfibre.com';

  if (compact) {
    return (
      <aside
        aria-label="Project Fibre: Weave companion app callout"
        className={`mt-5 pt-4 border-t border-border/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
      >
        <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
          <Layers size={15} className="text-primary shrink-0" />
          <span>
            Want to edit this structure or calculate warp &amp; weft yardage?
          </span>
        </div>

        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full glossy-primary bg-primary text-primary-foreground hover:text-primary-foreground focus-visible:text-primary-foreground active:text-primary-foreground no-underline text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Project Fibre: Weave companion app callout"
      className={`my-8 rounded-2xl glossy-card p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 ${className}`}
    >
      <div className="space-y-2 max-w-xl">
        <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
          <Layers size={14} />
          <span>Project Fibre Ecosystem · Companion Studio</span>
        </div>
        <h3 className="font-heading text-xl sm:text-2xl text-foreground">
          {title}
        </h3>
        <p className="text-sm text-card-foreground/90 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glossy-primary bg-primary text-primary-foreground hover:text-primary-foreground focus-visible:text-primary-foreground active:text-primary-foreground no-underline text-xs sm:text-sm font-semibold whitespace-nowrap active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
        <a
          href="https://projectfibre.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full glossy-secondary text-secondary-foreground hover:text-secondary-foreground focus-visible:text-secondary-foreground active:text-secondary-foreground no-underline text-xs font-semibold whitespace-nowrap active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
        >
          <span>Project Fibre</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
};
