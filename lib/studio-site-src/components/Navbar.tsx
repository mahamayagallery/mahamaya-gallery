import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { StudioLogo } from '../data/studioContent';

export type StudioView = 'home' | 'films';

interface NavbarProps {
  logo: StudioLogo;
  brandName: string;
  activeView: StudioView;
  onNavigateView: (view: StudioView, hash?: string) => void;
  onBookClick: () => void;
}

const NAV_ITEMS: Array<{ label: string; view: StudioView; hash?: string; href?: string }> = [
  { label: 'Showcase', view: 'home', hash: '#showcase' },
  { label: 'Gallery', view: 'home', hash: '#gallery' },
  { label: 'Films', view: 'films' },
  { label: 'Library', view: 'home', hash: '#library', href: '/my-library' },
  { label: 'Shoot Planner', view: 'home', hash: '#planner' },
  { label: 'Services', view: 'home', hash: '#services' },
];

export function Navbar({
  logo,
  brandName,
  activeView,
  onNavigateView,
  onBookClick,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const handleNavClick = (item: { view: StudioView; hash?: string }) => {
    setMobileOpen(false);
    onNavigateView(item.view, item.hash);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070709]/85 backdrop-blur-md">
      {/* Scroll progress hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-[#D4A853]"
      />

      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-6 lg:px-10">
        
{/* Zone 1: Brand logo + wordmark */}
<a
  href="/"
  onClick={(e) => {
    e.preventDefault();
    onNavigateView("home", "#showcase");
  }}
  aria-label="Mahamaya Studio home"
  className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
>
  <img
    src={logo.url || "/media/mahamaya-studio-logo.webp"}
    alt={logo.alt || brandName}
    referrerPolicy="no-referrer"
    className="h-9 w-9 shrink-0 object-contain"
  />

  <span className="font-display text-2xl font-semibold tracking-tight text-[#F5F2EB]">
    {brandName}
  </span>
</a>


        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A39E93]"
        >
          {NAV_ITEMS.map((item) => {
            const isFilmsActive = item.view === 'films' && activeView === 'films';
            return (
              <a
                key={item.label}
                href={item.href || (item.view === 'films' ? '/films' : item.hash || '/')}
                aria-current={isFilmsActive ? 'page' : undefined}
                onClick={item.href ? undefined : (e) => {
                  e.preventDefault();
                  handleNavClick(item);
                }}
                className={`group relative py-1 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] rounded-sm ${
                  isFilmsActive ? 'text-[#D4A853]' : 'hover:text-[#F5F2EB]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-[#D4A853] transition-transform duration-200 ease-out ${
                    isFilmsActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#D4A853] px-4 py-2 text-xs font-semibold tracking-wide text-[#070709] transition-colors duration-150 hover:bg-[#E2BC6D] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB] cursor-pointer"
          >
            Book Session
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-md border border-white/15 text-[#F5F2EB] transition-colors hover:border-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-white/10 bg-[#0B0B0F] px-6 py-5"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-3">
              {NAV_ITEMS.map((item) => {
                const isFilmsActive = item.view === 'films' && activeView === 'films';
                return (
                  <a
                    key={item.label}
                    href={item.href || (item.view === 'films' ? '/films' : item.hash || '/')}
                    onClick={item.href ? undefined : (e) => {
                      e.preventDefault();
                      handleNavClick(item);
                    }}
                    className={`py-2 text-base font-medium transition-colors ${
                      isFilmsActive ? 'text-[#D4A853]' : 'text-[#F5F2EB] hover:text-[#D4A853]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onBookClick();
                }}
                className="mt-2 w-full rounded-md bg-[#D4A853] px-4 py-2.5 text-sm font-semibold text-[#070709] hover:bg-[#E2BC6D] transition-colors cursor-pointer"
              >
                Book Session
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
