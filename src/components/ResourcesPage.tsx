import React, { useEffect } from 'react';
import { ArrowLeft, ArrowUpRight, Layers } from 'lucide-react';
import { FolderCard } from './FolderCard';

interface ResourcesPageProps {
  onBack: () => void;
}

export const ResourcesPage: React.FC<ResourcesPageProps> = ({ onBack }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <section className="knitted-dot-mesh min-h-[75vh] py-10 sm:py-16">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-12">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold glossy-secondary py-2 px-4 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft size={16} />
          <span>Back to Blog Posts</span>
        </button>

        <header className="mt-7 max-w-2xl">
          <div className="font-mono text-xs font-semibold text-muted-foreground tracking-wide mb-3">
            Project Fibre: Blog · Studio Companion Tools
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl text-foreground">
            App Resources
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            Interactive tools and browser-based applications built to support your weaving, spinning, and fibre arts practice.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-6">
          <FolderCard
            as="article"
            tabLabel="Browser App · Weaving"
            bodyClassName="p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div className="space-y-3 max-w-xl folder-crease pt-3 -mt-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-primary">
                <Layers size={15} />
                <span>Multishaft Draft Studio</span>
              </div>

              <div>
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

                <h2 className="mt-1.5 font-heading text-lg sm:text-xl text-muted-foreground">
                  A weaving draft making application
                </h2>
              </div>

              <p className="text-base text-card-foreground/90 leading-relaxed">
                A web based browser application for making weaving drafts for multishaft looms. Project Fibre: Weave does have options for ombre and marled yarn. Make your own drafts today, save it as a png image or as an editable .wif file, or save it to your own account to store it on the cloud.
              </p>
            </div>

            <div className="shrink-0 flex flex-col sm:items-end gap-2.5">
              <a
                href="https://weave.projectfibre.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full glossy-primary text-sm font-semibold active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring"
              >
                <span>Try Project Fibre: Weave today</span>
                <ArrowUpRight size={16} />
              </a>
              <a
                href="https://projectfibre.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-muted-foreground hover:text-primary hover:underline"
              >
                Visit projectfibre.com →
              </a>
            </div>
          </FolderCard>
        </div>
      </div>
    </section>
  );
};
