import { ArrowRight, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { StudioSiteContent, StudioSocialLink } from '../data/studioContent';
import { SocialLinksBar } from './SocialLinksBar';

interface HeroSectionProps {
  siteContent: StudioSiteContent;
  socials: StudioSocialLink[];
  totalPhotosCount: number;
  totalFilmsCount: number;
  onOpenGalleryItem: (galleryId: string) => void;
  onOpenFilmsPage: () => void;
}

export function HeroSection({
  siteContent,
  socials,
  totalPhotosCount,
  totalFilmsCount,
  onOpenGalleryItem,
  onOpenFilmsPage,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const slides = siteContent.heroSlides;
  const safeIndex = activeIndex < slides.length ? activeIndex : 0;
  const currentSlide = slides[safeIndex];

  return (
    <section
      id="showcase"
      className="relative overflow-hidden border-b border-white/10 bg-[#070709] pt-10 pb-14 lg:pt-14 lg:pb-20"
    >
      {/* Subtle atmospheric golden studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-[460px] w-[560px] rounded-full bg-[#D4A853]/[0.07] blur-[120px]"
      />

      <div className="relative mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Typographic Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between lg:col-span-5"
          >
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
                {siteContent.heroKicker}
              </p>

              <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.06] tracking-tight text-[#F5F2EB] sm:text-5xl xl:text-[3.75rem] [text-wrap:balance]">
                {siteContent.heroHeadline}
              </h1>

              <p className="mt-6 max-w-lg text-base leading-relaxed text-[#A39E93]">
                {siteContent.heroDescription}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#gallery"
                  className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-5 py-3 text-sm font-semibold text-[#070709] transition-colors duration-150 hover:bg-[#E2BC6D] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB]"
                >
                  <span>{siteContent.heroPrimaryCtaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>

                <button
                  type="button"
                  onClick={onOpenFilmsPage}
                  className="inline-flex items-center gap-2 rounded-md border border-white/15 px-5 py-3 text-sm font-medium text-[#F5F2EB] transition-colors duration-150 hover:border-[#D4A853] hover:text-[#D4A853] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>{siteContent.heroSecondaryCtaLabel}</span>
                </button>
              </div>

              {/* Dedicated Social Media Channels Space */}
              <SocialLinksBar socials={socials} variant="hero" />
            </div>

            {/* Active Frame Caption Strip */}
            {currentSlide && (
              <div className="mt-10 border-t border-white/10 pt-5">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#A39E93]">
                      Featured Frame · {currentSlide.category}
                    </p>
                    <p className="mt-1 font-display text-xl font-medium text-[#F5F2EB]">
                      {currentSlide.title} —{' '}
                      <span className="text-[#A39E93]">{currentSlide.subtitle}</span>
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#D4A853] whitespace-nowrap shrink-0">
                    {String(safeIndex + 1).padStart(2, '0')} /{' '}
                    {String(slides.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
          </motion.div>

          {/* Right Interactive 5-Slice Accordion Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
            className="lg:col-span-7"
          >
            <div
              data-testid="hero-accordion"
              className="flex h-[430px] sm:h-[500px] lg:h-[540px] w-full gap-2.5 overflow-hidden"
            >
              {slides.map((slide, index) => {
                const isActive = index === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`${slide.title} — ${slide.subtitle}`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => {
                      if (isActive) {
                        onOpenGalleryItem(slide.galleryId);
                      } else {
                        setActiveIndex(index);
                      }
                    }}
                    style={{ flexGrow: isActive ? 3.8 : 1 }}
                    className="group relative h-full min-w-[44px] flex-1 basis-0 overflow-hidden rounded-xl border border-white/10 bg-[#101014] text-left transition-[flex-grow,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#D4A853]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
                  >
                    <img
                      src={slide.src}
                      alt={`${slide.title} — ${slide.subtitle} by ${siteContent.brandName}`}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive ? 'scale-100 brightness-100' : 'scale-105 brightness-65 group-hover:brightness-85'
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent transition-opacity duration-300 ${
                        isActive ? 'opacity-100' : 'opacity-60'
                      }`}
                    />

                    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5">
                      <span className="font-mono text-[11px] tabular-nums text-[#D4A853]">
                        0{index + 1}
                      </span>
                      <div
                        className={`overflow-hidden transition-opacity duration-300 ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <p className="mt-1 truncate font-display text-lg sm:text-2xl font-semibold text-[#F5F2EB]">
                          {slide.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] sm:text-xs text-[#D5D0C5]">
                          {slide.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Full-Width Studio Proof Strip below Hero Split */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
          <div>
            <p className="font-display text-3xl font-semibold tabular-nums text-[#F5F2EB]">4K</p>
            <p className="mt-1 text-xs text-[#A39E93]">{siteContent.productionGearLabel}</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold tabular-nums text-[#F5F2EB]">
              {String(totalPhotosCount).padStart(2, '0')}+
            </p>
            <p className="mt-1 text-xs text-[#A39E93]">Curated Signature Stories</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold tabular-nums text-[#F5F2EB]">
              {String(totalFilmsCount).padStart(2, '0')}
            </p>
            <p className="mt-1 text-xs text-[#A39E93]">Featured Wedding Films</p>
          </div>
          <div>
            <p className="font-display text-3xl font-semibold text-[#F5F2EB]">Puri</p>
            <p className="mt-1 text-xs text-[#A39E93]">Coastal &amp; Destination Coverage</p>
          </div>
        </div>
      </div>
    </section>
  );
}
