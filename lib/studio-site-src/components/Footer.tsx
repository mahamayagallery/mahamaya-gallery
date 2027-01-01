import { StudioSiteContent, StudioSocialLink } from '../data/studioContent';
import { StudioView } from './Navbar';
import { SocialLinksBar } from './SocialLinksBar';

interface FooterProps {
  siteContent: StudioSiteContent;
  socials: StudioSocialLink[];
  onNavigateView: (view: StudioView, hash?: string) => void;
}

export function Footer({
  siteContent,
  socials,
  onNavigateView,
}: FooterProps) {
  return (
    <footer className="border-t border-white/10 bg-[#050507] py-12">
      <div className="mx-auto max-w-[1360px] space-y-8 px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="font-display text-2xl font-semibold text-[#F5F2EB]">
              {siteContent.brandName}
            </p>
            <p className="mt-1 text-xs text-[#A39E93]">{siteContent.tagline}</p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs text-[#A39E93]"
          >
            <a
              href="/#showcase"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('home', '#showcase');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Showcase
            </a>
            <a
              href="/#gallery"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('home', '#gallery');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Gallery
            </a>
            <a
              href="/films"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('films');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Films
            </a>
            <a
              href="/#planner"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('home', '#planner');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Shoot Planner
            </a>
            <a
              href="/#services"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('home', '#services');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Services
            </a>
            <a
              href="/#contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigateView('home', '#contact');
              }}
              className="hover:text-[#F5F2EB] transition-colors"
            >
              Contact
            </a>
          </nav>

          <SocialLinksBar socials={socials} variant="compact" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <p className="text-xs text-[#7D786E]">{siteContent.addressLine}</p>
          <p className="text-xs text-[#7D786E]">
            © {new Date().getFullYear()} {siteContent.brandName} · {siteContent.footerLocation}
          </p>
        </div>
      </div>
    </footer>
  );
}
