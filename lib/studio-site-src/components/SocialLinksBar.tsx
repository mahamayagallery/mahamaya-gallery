import { ArrowUpRight, Globe, MessageCircle } from 'lucide-react';
import { SocialPlatform, StudioSocialLink } from '../data/studioContent';
import { getEnabledSocialLinks } from '../utils/studioLogic';

interface SocialLinksBarProps {
  socials: StudioSocialLink[];
  variant?: 'compact' | 'hero' | 'cards';
}

function PlatformIcon({ platform, className = 'h-4 w-4' }: { platform: SocialPlatform; className?: string }) {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
          <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'whatsapp':
      return <MessageCircle className={className} aria-hidden="true" />;
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

export function SocialLinksBar({ socials, variant = 'compact' }: SocialLinksBarProps) {
  const activeLinks = getEnabledSocialLinks(socials);
  if (activeLinks.length === 0) return null;

  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-testid="social-links-cards">
        {activeLinks.map((social) => (
          <a
            key={social.id}
            href={social.url}
            target="_blank"
            rel="noreferrer"
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101014] px-4 py-3 text-left transition-colors duration-150 hover:border-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#070709] text-[#D4A853] transition-colors group-hover:border-[#D4A853]/50">
                <PlatformIcon platform={social.platform} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#F5F2EB] group-hover:text-[#D4A853]">
                  {social.label}
                </p>
                {social.handle && (
                  <p className="truncate text-xs text-[#A39E93]">{social.handle}</p>
                )}
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#A39E93] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#D4A853]" />
          </a>
        ))}
      </div>
    );
  }

  if (variant === 'hero') {
    return (
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5" data-testid="hero-social-links">
        <span className="text-xs font-medium tracking-[0.16em] uppercase text-[#7D786E]">
          Connect
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {activeLinks.map((social) => (
            <a
              key={social.id}
              href={social.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open Mahamaya Studio ${social.label}`}
              className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#101014]/80 px-3 py-1.5 text-xs font-medium text-[#D5D0C5] transition-colors duration-150 hover:border-[#D4A853] hover:text-[#D4A853] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            >
              <PlatformIcon platform={social.platform} className="h-3.5 w-3.5 text-[#D4A853]" />
              <span>{social.label}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3" data-testid="footer-social-links">
      {activeLinks.map((social) => (
        <a
          key={social.id}
          href={social.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${social.label}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 text-xs text-[#A39E93] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] whitespace-nowrap shrink-0"
        >
          <PlatformIcon platform={social.platform} className="h-3.5 w-3.5 text-[#D4A853]" />
          <span>{social.label}</span>
        </a>
      ))}
    </div>
  );
}
