import { ArrowRight, ExternalLink, Film, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { StudioFilm, StudioSocialLink } from '../data/studioContent';

interface FilmsSectionProps {
  kicker: string;
  heading: string;
  films: StudioFilm[];
  socials: StudioSocialLink[];
  onOpenFilmsPage: () => void;
}

export function FilmsSection({
  kicker,
  heading,
  films,
  socials,
  onOpenFilmsPage,
}: FilmsSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(films[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState(false);

  const selectedFilm = films.find((f) => f.id === selectedId) || films[0];
  const youtubeSocial = socials.find((s) => s.platform === 'youtube' && s.enabled);

  if (!selectedFilm) return null;

  const handleSelectFilm = (film: StudioFilm) => {
    setSelectedId(film.id);
    setIsPlaying(false);
  };

  return (
    <section id="films" className="border-b border-white/10 bg-[#0B0B0F] py-20 lg:py-24">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
              {kicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
              {heading}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenFilmsPage}
              className="inline-flex items-center gap-2 rounded-md border border-[#D4A853]/60 px-4 py-2 text-xs font-semibold text-[#D4A853] transition-colors hover:bg-[#D4A853] hover:text-[#070709] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Full Films Page ({films.length})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {youtubeSocial && (
              <a
                href={youtubeSocial.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#A39E93] hover:text-[#D4A853] transition-colors whitespace-nowrap shrink-0"
              >
                <span>YouTube Channel</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Active Theater Player */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#070709]">
              <div className="relative aspect-video w-full bg-black">
                {isPlaying ? (
                  <iframe
                    key={selectedFilm.youtubeId}
                    src={`https://www.youtube.com/embed/${selectedFilm.youtubeId}?autoplay=1&rel=0`}
                    title={selectedFilm.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    aria-label={`Play film: ${selectedFilm.title}`}
                    className="group relative h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                  >
                    <img
                      src={selectedFilm.thumbnail}
                      alt={selectedFilm.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15"
                    />

                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#D4A853] text-[#070709] shadow-lg transition-transform duration-200 group-hover:scale-110">
                        <Play className="h-6 w-6 translate-x-0.5 fill-current" />
                      </span>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <div className="flex items-center gap-2 text-xs text-[#D4A853]">
                        <span>{selectedFilm.format}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D5D0C5]">{selectedFilm.location}</span>
                      </div>
                      <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#F5F2EB]">
                        {selectedFilm.title}
                      </h3>
                    </div>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-[#F5F2EB]" data-testid="active-film-title">
                    {selectedFilm.title}
                  </p>
                  <p className="text-xs text-[#A39E93]">
                    {selectedFilm.couple} · {selectedFilm.format}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs tabular-nums text-[#A39E93]">
                    {selectedFilm.duration}
                  </span>
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={() => setIsPlaying(true)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-[#F5F2EB] transition-colors hover:bg-[#D4A853] hover:text-[#070709] cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Reel</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Playlist Selector */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {films.slice(0, 5).map((film, idx) => {
              const isSelected = film.id === selectedFilm.id;
              return (
                <motion.button
                  key={film.id}
                  type="button"
                  onClick={() => handleSelectFilm(film)}
                  whileHover={{ x: 4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex items-center gap-4 rounded-xl border p-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853] ${
                    isSelected
                      ? 'border-[#D4A853] bg-[#14141A]'
                      : 'border-white/10 bg-[#101014] hover:border-white/25'
                  }`}
                >
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-black">
                    <img
                      src={film.thumbnail}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 bottom-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#F5F2EB]"
                    >
                      {film.duration}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px] text-[#A39E93]">
                      <span className="font-mono tabular-nums text-[#D4A853]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{film.format}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-[#F5F2EB]">
                      {film.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#A39E93]">{film.location}</p>
                  </div>

                  <Film
                    className={`h-4 w-4 shrink-0 ${
                      isSelected ? 'text-[#D4A853]' : 'text-[#A39E93]/60'
                    }`}
                  />
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
