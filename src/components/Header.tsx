import React, { useState } from 'react';
import { Menu, Moon, Sun, Terminal, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type NavDestination =
  | 'all-posts'
  | 'resources';

interface HeaderProps {
  activeNav: NavDestination;
  onNavigate: (dest: NavDestination) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeNav, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isNight, isKraken, toggleTheme, toggleUiTheme } = useTheme();
  const logoSrc = isKraken
    ? `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Kraken_Style_Logo_61e8e8b8.jpeg`
    : `${import.meta.env.BASE_URL}assets/aistudio/Project_Fibre_Brand_Logo_19b3c9c3.jpeg`;

  const navItems: { id: NavDestination; label: string; href: string }[] = [
    { id: 'all-posts', label: 'Blog Posts', href: '#/' },
  ];

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: NavDestination
  ) => {
    e.preventDefault();
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 glossy-popover border-x-0 border-t-0 rounded-none">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark + Theme-Aware Seal Logo */}
        <a
          href="#/"
          onClick={(e) => handleNavClick(e, 'all-posts')}
          className="inline-flex items-center gap-2.5 font-heading text-lg sm:text-2xl text-foreground hover:text-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          <img
            src={logoSrc}
            alt="Project Fibre"
            width={34}
            height={34}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border border-border/70 shrink-0"
          />
          <span>Project Fibre: Blog</span>
        </a>

        {/* Zone 2: Clean single-line links + Ecosystem Subdomain Bridge */}
        <nav
          className="hidden md:flex items-center gap-4 lg:gap-6"
          aria-label="Primary navigation"
        >
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm ${
                  isActive
                    ? 'text-foreground border-primary font-semibold'
                    : 'text-muted-foreground border-transparent hover:text-foreground hover:border-primary/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="https://weave.projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm"
          >
            Weave App
          </a>
          <a
            href="https://projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs lg:text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm"
          >
            Project Fibre
          </a>
        </nav>

        {/* Zone 3: Let's get kraken Toggle, Day/Night Switch & App Resources CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleUiTheme}
            aria-pressed={isKraken}
            title={
              isKraken
                ? 'Switch back to Brand Theme'
                : "Activate Let's get kraken theme"
            }
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isKraken
                ? 'glossy-primary ring-2 ring-ring/50'
                : 'glossy-secondary'
            }`}
          >
            <Terminal size={13} />
            <span>Let&apos;s get kraken</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            title={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold glossy-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isNight ? <Sun size={14} /> : <Moon size={14} />}
            <span className="hidden lg:inline">{isNight ? 'Day' : 'Night'}</span>
          </button>

          <a
            href="#/resources"
            onClick={(e) => handleNavClick(e, 'resources')}
            className={`hidden sm:inline-flex items-center justify-center px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring ${
              activeNav === 'resources'
                ? 'glossy-secondary ring-2 ring-primary/40'
                : 'glossy-primary'
            }`}
          >
            App Resources
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full text-foreground hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glossy-popover border-x-0 border-b px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-secondary text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="https://weave.projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
          >
            Project Fibre: Weave
          </a>
          <a
            href="https://projectfibre.com"
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary/50 hover:text-foreground transition-colors"
          >
            Project Fibre Home
          </a>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => toggleUiTheme()}
              aria-pressed={isKraken}
              className={`inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-full text-xs font-semibold cursor-pointer ${
                isKraken ? 'glossy-primary' : 'glossy-secondary'
              }`}
            >
              <Terminal size={14} />
              <span>
                {isKraken ? "Let's get kraken: On" : "Let's get kraken"}
              </span>
            </button>

            <a
              href="#/resources"
              onClick={(e) => handleNavClick(e, 'resources')}
              className="block w-full py-2.5 px-4 rounded-full glossy-primary text-sm font-semibold text-center"
            >
              App Resources
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
