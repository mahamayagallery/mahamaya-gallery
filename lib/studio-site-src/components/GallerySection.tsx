import { ChevronDown, ChevronUp, Expand } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import {
  GALLERY_CATEGORIES,
  GalleryCategory,
  GalleryItem,
} from '../data/studioContent';
import { getDrawerGalleryItems } from '../utils/studioLogic';

interface GallerySectionProps {
  kicker: string;
  heading: string;
  activeCategory: GalleryCategory;
  onCategoryChange: (category: GalleryCategory) => void;
  items: GalleryItem[];
  onOpenItem: (index: number) => void;
}

const COLLAPSED_VISIBLE_LIMIT = 4;
const PEEK_RENDER_LIMIT = 8;

function GalleryCard({
  item,
  index,
  onOpen,
  dimForFade = false,
}: {
  item: GalleryItem;
  index: number;
  onOpen: (index: number) => void;
  dimForFade?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      tabIndex={dimForFade ? -1 : 0}
      aria-label={`Open ${item.title} (${item.category})`}
      className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-[#101014] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
    >
      <img
        src={item.src}
        alt={`${item.title} — ${item.location}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95"
      />

      <span
        aria-hidden="true"
        className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-black/50 text-[#F5F2EB] opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100"
      >
        <Expand className="h-4 w-4" />
      </span>

      <div className="absolute inset-x-0 bottom-0 p-4">
        <div className="flex items-center gap-2 text-[11px] text-[#D4A853]">
          <span className="truncate">{item.category}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate text-[#D5D0C5]">{item.location}</span>
        </div>
        <h3 className="mt-1 font-display text-xl font-semibold text-[#F5F2EB]">
          {item.title}
        </h3>
        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#A39E93]">
          {item.cameraSpec}
        </p>
      </div>
    </button>
  );
}

export function GallerySection({
  kicker,
  heading,
  activeCategory,
  onCategoryChange,
  items,
  onOpenItem,
}: GallerySectionProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  const peekItems = items.slice(0, PEEK_RENDER_LIMIT);
  const extraItems = items.slice(PEEK_RENDER_LIMIT);
  const { visibleItems, hasMore } = getDrawerGalleryItems(
    items,
    isDrawerOpen,
    COLLAPSED_VISIBLE_LIMIT
  );

  const handleCollapse = () => {
    setIsDrawerOpen(false);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={sectionRef}
      id="gallery"
      className="border-b border-white/10 bg-[#070709] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        {/* Header Row */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
              {kicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
              {heading}
            </h2>
          </div>

          <p className="font-mono text-xs tabular-nums text-[#A39E93]" data-testid="gallery-count">
            Showing {String(visibleItems.length).padStart(2, '0')} of{' '}
            {String(items.length).padStart(2, '0')} photographs
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Gallery categories"
          className="mt-8 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4"
        >
          {GALLERY_CATEGORIES.map((category) => {
            const isActive = category === activeCategory;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onCategoryChange(category)}
                className={`relative rounded-md px-4 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] ${
                  isActive ? 'text-[#070709]' : 'text-[#A39E93] hover:text-[#F5F2EB]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="gallery-active-tab"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[#D4A853]"
                  />
                )}
                <span className="relative z-10">{category}</span>
              </button>
            );
          })}
        </div>

        {/* Genuine Fading Gallery Curtain & Expandable Drawer */}
        <div
          id="gallery-expanded-drawer"
          data-testid={isDrawerOpen ? 'gallery-expanded-drawer' : undefined}
          className="relative mt-8"
        >
          {/* Base preview + peeking row when collapsed (overflow-clip prevents internal scroll drift) */}
          <div
            className={
              !isDrawerOpen && hasMore
                ? 'relative max-h-[580px] sm:max-h-[630px] lg:max-h-[600px] overflow-clip'
                : 'relative'
            }
          >
            <div
              data-testid="gallery-grid"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {peekItems.map((item, idx) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  index={idx}
                  onOpen={onOpenItem}
                  dimForFade={!isDrawerOpen && hasMore && idx >= COLLAPSED_VISIBLE_LIMIT}
                />
              ))}
            </div>

            {/* Gradual bottom fade dissolving into page background + centered Show All container */}
            {!isDrawerOpen && hasMore && (
              <>
                <div
                  aria-hidden="true"
                  data-testid="gallery-fade-veil"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-60 sm:h-68 bg-[linear-gradient(to_bottom,rgba(7,7,9,0)_0%,rgba(7,7,9,0.22)_24%,rgba(7,7,9,0.68)_56%,rgba(7,7,9,0.94)_82%,#070709_100%)]"
                />

                <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center px-4">
                  <button
                    type="button"
                    data-testid="gallery-drawer-toggle"
                    aria-expanded={false}
                    aria-controls="gallery-expanded-drawer"
                    onClick={() => setIsDrawerOpen(true)}
                    className="pointer-events-auto group relative inline-flex items-center gap-3 rounded-full border border-[#D4A853]/50 bg-[#0D0D12]/90 px-7 py-3.5 text-sm font-medium text-[#F5F2EB] shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_32px_rgba(212,168,83,0.18)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4A853] hover:bg-[#14141B] hover:shadow-[0_18px_48px_rgba(0,0,0,0.9),0_0_40px_rgba(212,168,83,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rotate-45 bg-[#D4A853] transition-transform duration-300 group-hover:scale-125"
                    />
                    <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#F5F2EB]">
                      Show All
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#D4A853]">
                      ({items.length})
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#D4A853] transition-transform duration-300 group-hover:translate-y-0.5" />
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Remaining photographs smoothly unfolded underneath when expanded */}
          <AnimatePresence initial={false}>
            {isDrawerOpen && hasMore && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                {extraItems.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {extraItems.map((item, offsetIdx) => (
                      <GalleryCard
                        key={item.id}
                        item={item}
                        index={PEEK_RENDER_LIMIT + offsetIdx}
                        onOpen={onOpenItem}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    data-testid="gallery-drawer-toggle"
                    aria-expanded={true}
                    aria-controls="gallery-expanded-drawer"
                    onClick={handleCollapse}
                    className="group inline-flex items-center gap-3 rounded-full border border-white/20 bg-[#0D0D12]/90 px-7 py-3 text-xs font-semibold tracking-[0.14em] uppercase text-[#D5D0C5] backdrop-blur-md transition-all duration-200 hover:border-[#D4A853] hover:text-[#F5F2EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D4A853]" />
                    <span>Show Less</span>
                    <ChevronUp className="h-4 w-4 text-[#D4A853] transition-transform duration-200 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
