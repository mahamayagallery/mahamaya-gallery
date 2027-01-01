import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { GalleryItem } from '../data/studioContent';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  onStep: (direction: 'prev' | 'next') => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onSelectIndex,
  onStep,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
  const activeItem = isOpen ? items[activeIndex] : null;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        onStep('prev');
      } else if (event.key === 'ArrowRight') {
        onStep('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onStep]);

  return (
    <AnimatePresence>
      {activeItem && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#050507]/95 p-4 sm:p-6 backdrop-blur-md"
        >
          {/* Top Bar */}
          <div className="mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#D4A853]">{activeItem.category}</p>
              <h3 className="truncate font-display text-xl sm:text-2xl font-semibold text-[#F5F2EB]">
                {activeItem.title}
              </h3>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="font-mono text-xs tabular-nums text-[#A39E93]">
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(items.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#101014] text-[#F5F2EB] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Main Image Stage */}
          <div className="relative mx-auto my-4 flex min-h-0 w-full max-w-[1360px] flex-1 items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onStep('prev')}
              aria-label="Previous photograph"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#101014]/90 text-[#F5F2EB] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full max-h-[68vh] w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0B0B0F]"
            >
              <img
                src={activeItem.src}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="max-h-[68vh] w-auto max-w-full object-contain"
              />
            </motion.div>

            <button
              type="button"
              onClick={() => onStep('next')}
              aria-label="Next photograph"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#101014]/90 text-[#F5F2EB] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Caption + Thumbnail Filmstrip */}
          <div className="mx-auto w-full max-w-[1360px] border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A39E93] mb-3">
              <span>{activeItem.location}</span>
              <span className="font-mono tabular-nums">{activeItem.cameraSpec}</span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  aria-label={`View ${item.title}`}
                  className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'border-[#D4A853] opacity-100'
                      : 'border-white/10 opacity-45 hover:opacity-80'
                  }`}
                >
                  <img
                    src={item.src}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
