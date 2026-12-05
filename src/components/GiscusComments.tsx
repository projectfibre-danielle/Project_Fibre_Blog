import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { FolderCard } from './FolderCard';
import { SquirrelLoading } from './SquirrelIllustrations';

export const GISCUS_CONFIG = {
  repo: 'projectfibre-danielle/Project_Fibre_Blog',
  repoId: 'R_kgDOV68Dew',
  category: 'General',
  categoryId: 'DIC_kwDOV68De84DL-Gv',
};

interface GiscusCommentsProps {
  slug: string;
  title: string;
}

export const GiscusComments: React.FC<GiscusCommentsProps> = ({
  slug,
  title,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isNight } = useTheme();
  const giscusTheme = isNight ? 'transparent_dark' : 'light';

  const isConfigured =
    Boolean(GISCUS_CONFIG.repoId.trim()) &&
    Boolean(GISCUS_CONFIG.categoryId.trim()) &&
    !GISCUS_CONFIG.repo.includes('YOUR_GITHUB_USERNAME');

  const discussionTerm = `post/${slug}`;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    if (!isConfigured) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';

    script.setAttribute('data-repo', GISCUS_CONFIG.repo);
    script.setAttribute('data-repo-id', GISCUS_CONFIG.repoId);
    script.setAttribute('data-category', GISCUS_CONFIG.category);
    script.setAttribute('data-category-id', GISCUS_CONFIG.categoryId);
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', discussionTerm);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', giscusTheme);
    script.setAttribute('data-lang', 'en');

    const observer = new MutationObserver(() => {
      const iframe = container.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
      if (iframe) {
        iframe.addEventListener('load', () => setIsLoading(false), { once: true });
        observer.disconnect();
      }
    });
    observer.observe(container, { childList: true, subtree: true });

    const fallbackTimer = window.setTimeout(() => {
      setIsLoading(false);
    }, 3500);

    container.appendChild(script);

    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
      container.innerHTML = '';
    };
  }, [discussionTerm, isConfigured]);

  useEffect(() => {
    const iframe = containerRef.current?.querySelector<HTMLIFrameElement>(
      'iframe.giscus-frame'
    );
    iframe?.contentWindow?.postMessage(
      { giscus: { setConfig: { theme: giscusTheme } } },
      'https://giscus.app'
    );
  }, [giscusTheme]);

  return (
    <section
      aria-label="Reader comments"
      className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-12 mt-12"
    >
      <FolderCard tabLabel="GitHub Discussions" bodyClassName="p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary/75 border border-border/60 flex items-center justify-center text-foreground">
              <MessageSquare size={18} />
            </div>
            <div>
              <h2 className="font-heading text-xl sm:text-2xl text-foreground">
                Reader Comments
              </h2>
              <p className="text-xs text-muted-foreground">
                Discussion thread for{' '}
                <span className="font-semibold text-foreground">{title}</span> via
                GitHub Discussions
              </p>
            </div>
          </div>

          <span className="font-mono text-xs font-medium text-muted-foreground">
            Thread: {discussionTerm}
          </span>
        </div>

        {isConfigured ? (
          <div className="relative min-h-[160px]">
            {isLoading && (
              <SquirrelLoading compact message="Fetching reader comments..." />
            )}
            <div ref={containerRef} className="giscus" />
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-muted/60 border border-border/60 space-y-3">
            <div className="font-mono text-xs font-bold text-foreground uppercase tracking-wide">
              Giscus Setup Needed
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connect comments to your{' '}
              <strong className="text-foreground">Project_Fibre_Blog</strong>{' '}
              GitHub Discussions by adding your{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-secondary/60 text-foreground">
                repo
              </code>
              ,{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-secondary/60 text-foreground">
                repoId
              </code>
              , and{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-secondary/60 text-foreground">
                categoryId
              </code>{' '}
              from{' '}
              <a
                href="https://giscus.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline decoration-primary/50 decoration-2 underline-offset-4"
              >
                giscus.app
              </a>{' '}
              into{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-secondary/60 text-foreground">
                src/components/GiscusComments.tsx
              </code>
              .
            </p>
          </div>
        )}
      </FolderCard>
    </section>
  );
};
