import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type NavDestination =
  | 'all-posts'
  | 'weaving'
  | 'handspun'
  | 'knitwear'
  | 'resources';

interface HeaderProps {
  activeNav: NavDestination;
  onNavigate: (dest: NavDestination) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeNav, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isNight, toggleTheme } = useTheme();

  const navItems: { id: NavDestination; label: string; href: string }[] = [
    { id: 'all-posts', label: 'Blog Posts', href: '#/' },
    { id: 'weaving', label: 'Weaving', href: '#/category/Weaving' },
    { id: 'handspun', label: 'Handspun', href: '#/category/Handspun' },
    { id: 'knitwear', label: 'Knitwear', href: '#/category/Knitwear' },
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
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#/"
          onClick={(e) => handleNavClick(e, 'all-posts')}
          className="font-heading text-xl sm:text-2xl text-foreground hover:text-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          Project Fibre
        </a>

        {/* Zone 2: Clean single-line links to blog posts & craft types */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-t-sm ${
                  isActive
                    ? 'text-foreground border-primary font-semibold'
                    : 'text-muted-foreground border-transparent hover:text-foreground hover:border-primary/50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Day/Night Switch + App Resources CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            title={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold glossy-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {isNight ? <Sun size={14} /> : <Moon size={14} />}
            <span className="hidden sm:inline">{isNight ? 'Day' : 'Night'}</span>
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
        <div className="md:hidden glossy-popover border-x-0 border-b px-4 py-4 space-y-1.5">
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
          <div className="pt-2">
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
