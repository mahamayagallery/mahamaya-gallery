"use client";

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutServicesSection } from './components/AboutServicesSection';
import { AiPlannerSection } from './components/AiPlannerSection';
import { ContactSection, PrefilledBrief } from './components/ContactSection';
import { FilmsPage } from './components/FilmsPage';
import { FilmsSection } from './components/FilmsSection';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { GuestEventsSection } from './components/GuestEventsSection';
import { MarqueeRibbon } from './components/MarqueeRibbon';
import { Navbar, StudioView } from './components/Navbar';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SOCIAL_LINKS,
  GALLERY_ITEMS,
  GalleryCategory,
  GalleryItem,
  STUDIO_FILMS,
  STUDIO_SERVICES,
  StudioFilm,
  StudioLogo,
  StudioService,
  StudioSiteContent,
  StudioSocialLink,
} from './data/studioContent';
import { filterGalleryItems, getWrappedIndex } from './utils/studioLogic';

function getViewFromPathname(): StudioView {
  return window.location.pathname === '/films' ? 'films' : 'home';
}

export default function App({ initialView = 'home' }: { initialView?: StudioView }) {
  const [photos, setPhotos] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [films, setFilms] = useState<StudioFilm[]>(STUDIO_FILMS);
  const [services, setServices] = useState<StudioService[]>(STUDIO_SERVICES);
  const [socials, setSocials] = useState<StudioSocialLink[]>(DEFAULT_SOCIAL_LINKS);
  const [siteContent, setSiteContent] = useState<StudioSiteContent>(DEFAULT_SITE_CONTENT);
  const [logo, setLogo] = useState<StudioLogo>({
    url: null,
    alt: 'Mahamaya Studio',
    updatedAt: null,
  });

  const [activeView, setActiveView] = useState<StudioView>(initialView);
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('All Stories');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxItems, setLightboxItems] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [prefilledBrief, setPrefilledBrief] = useState<PrefilledBrief | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  // Load persisted studio state from server
  useEffect(() => {
    let active = true;
    fetch('/api/studio')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            photos?: GalleryItem[];
            films?: StudioFilm[];
            services?: StudioService[];
            socials?: StudioSocialLink[];
            siteContent?: StudioSiteContent;
            logo?: StudioLogo;
          } | null
        ) => {
          if (!active || !data) return;
          if (Array.isArray(data.photos)) setPhotos(data.photos);
          if (Array.isArray(data.films)) setFilms(data.films);
          if (Array.isArray(data.services)) setServices(data.services);
          if (Array.isArray(data.socials)) setSocials(data.socials);
          if (data.siteContent) setSiteContent(data.siteContent);
          if (data.logo) setLogo(data.logo);
        }
      )
      .catch(() => {
        // Fallback to initial studio content if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Browser back/forward routing between / and /films
  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getViewFromPathname());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateView = useCallback((view: StudioView, hash?: string) => {
    setActiveView(view);
    const targetUrl = view === 'films' ? '/films' : hash ? `/${hash}` : '/';
    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    if (view === 'films') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (hash) {
      window.setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const filteredGallery = useMemo(
    () => filterGalleryItems(photos, activeCategory),
    [photos, activeCategory]
  );

  const scrollToContact = useCallback(() => {
    if (activeView !== 'home') {
      setActiveView('home');
      window.history.pushState({}, '', '/#contact');
      window.setTimeout(() => {
        const target = document.getElementById('contact');
        target?.scrollIntoView({ behavior: 'smooth' });
        window.setTimeout(() => nameInputRef.current?.focus(), 350);
      }, 100);
      return;
    }
    const target = document.getElementById('contact');
    target?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nameInputRef.current?.focus(), 350);
  }, [activeView]);

  const handleOpenFromHero = useCallback(
    (galleryId: string) => {
      const index = photos.findIndex((item) => item.id === galleryId);
      setLightboxItems(photos);
      setLightboxIndex(index >= 0 ? index : 0);
    },
    [photos]
  );

  const handleOpenFromGallery = useCallback(
    (index: number) => {
      setLightboxItems(filteredGallery);
      setLightboxIndex(index);
    },
    [filteredGallery]
  );

  const handleStepLightbox = useCallback(
    (direction: 'prev' | 'next') => {
      setLightboxIndex((prev) => {
        if (prev === null) return null;
        return getWrappedIndex(prev, lightboxItems.length, direction);
      });
    },
    [lightboxItems.length]
  );

  const handleSelectService = useCallback(
    (serviceTitle: string) => {
      setPrefilledBrief({
        service: serviceTitle || services[0]?.title || STUDIO_SERVICES[0].title,
        nonce: Date.now(),
      });
      scrollToContact();
    },
    [scrollToContact, services]
  );

  const handleApplyAiBrief = useCallback(
    (brief: { service: string; location: string; notes: string }) => {
      setPrefilledBrief({
        service: brief.service,
        location: brief.location,
        notes: brief.notes,
        nonce: Date.now(),
      });
      scrollToContact();
    },
    [scrollToContact]
  );

  return (
    <div className="min-h-screen bg-[#070709] text-[#F5F2EB] antialiased selection:bg-[#D4A853] selection:text-[#070709]">
      <Navbar
        logo={logo}
        brandName={siteContent.brandName}
        activeView={activeView}
        onNavigateView={navigateView}
        onBookClick={scrollToContact}
      />

      <main>
        {activeView === 'films' ? (
          <FilmsPage
            siteContent={siteContent}
            films={films}
            socials={socials}
            onBackHome={() => navigateView('home', '#showcase')}
            onBookFilm={() => {
              setPrefilledBrief({
                service:
                  services.find((s) => s.title.toLowerCase().includes('cinema'))?.title ||
                  services[0]?.title ||
                  STUDIO_SERVICES[1].title,
                nonce: Date.now(),
              });
              scrollToContact();
            }}
          />
        ) : (
          <>
            <HeroSection
              siteContent={siteContent}
              socials={socials}
              totalPhotosCount={photos.length}
              totalFilmsCount={films.length}
              onOpenGalleryItem={handleOpenFromHero}
              onOpenFilmsPage={() => navigateView('films')}
            />

            <MarqueeRibbon items={siteContent.marqueeItems} />

            <GallerySection
              kicker={siteContent.galleryKicker}
              heading={siteContent.galleryHeading}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              items={filteredGallery}
              onOpenItem={handleOpenFromGallery}
            />

            <FilmsSection
              kicker={siteContent.filmsKicker}
              heading={siteContent.filmsHeading}
              films={films}
              socials={socials}
              onOpenFilmsPage={() => navigateView('films')}
            />

            <GuestEventsSection />

            <AiPlannerSection onApplyPlanToBooking={handleApplyAiBrief} />

            <AboutServicesSection
              siteContent={siteContent}
              services={services}
              onSelectService={handleSelectService}
            />

            <ContactSection
              siteContent={siteContent}
              services={services}
              socials={socials}
              prefilledBrief={prefilledBrief}
              nameInputRef={nameInputRef}
            />
          </>
        )}
      </main>

      <Footer
        siteContent={siteContent}
        socials={socials}
        onNavigateView={navigateView}
      />

      <LightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={setLightboxIndex}
        onStep={handleStepLightbox}
      />

    </div>
  );
}
