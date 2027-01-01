import { ArrowLeft, ExternalLink, Film, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { StudioFilm, StudioSiteContent, StudioSocialLink } from '../data/studioContent';
import { filterFilmsByFormat } from '../utils/studioLogic';
import { SocialLinksBar } from './SocialLinksBar';

interface FilmsPageProps {
  siteContent: StudioSiteContent;
  films: StudioFilm[];
  socials: StudioSocialLink[];
  onBackHome: () => void;
  onBookFilm: () => void;
}

export function FilmsPage({
  siteContent,
  films,
  socials,
  onBackHome,
  onBookFilm,
}: FilmsPageProps) {
  const [formatFilter, setFormatFilter] = useState('All Films');
  const [selectedId, setSelectedId] = useState<string>(films[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState(false);

  const formats = useMemo(() => {
    const unique = Array.from(new Set(films.map((f) => f.format).filter(Boolean)));
    return ['All Films', ...unique];
  }, [films]);

  const filteredFilms = useMemo(
    () => filterFilmsByFormat(films, formatFilter),
    [films, formatFilter]
  );

  const activeFilm =
    filteredFilms.find((f) => f.id === selectedId) || filteredFilms[0] || films[0];

  const youtubeSocial = socials.find((s) => s.platform === 'youtube' && s.enabled);

  const handleSelectAndPlay = (film: StudioFilm) => {
    setSelectedId(film.id);
    setIsPlaying(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="min-h-screen bg-[#070709] py-12 lg:py-16" data-testid="films-page">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        {/* Top Back Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-8">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#A39E93] transition-colors hover:text-[#D4A853] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Studio Home</span>
            </button>

            <p className="mt-5 text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
              {siteContent.filmsKicker}
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
              {siteContent.filmsPageHeading}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A39E93] sm:text-base">
              {siteContent.filmsPageLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {youtubeSocial && (
              <a
                href={youtubeSocial.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-white/15 px-4 py-2.5 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] whitespace-nowrap shrink-0"
              >
                <span>YouTube Channel</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onBookFilm}
              className="rounded-md bg-[#D4A853] px-5 py-2.5 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#E2BC6D] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book Wedding Film
            </button>
          </div>
        </div>

        {/* Main Theater Player */}
        {activeFilm && (
          <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B0F]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative aspect-video bg-black lg:col-span-8">
                {isPlaying ? (
                  <iframe
                    key={activeFilm.youtubeId}
                    src={`https://www.youtube.com/embed/${activeFilm.youtubeId}?autoplay=1&rel=0`}
                    title={activeFilm.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    aria-label={`Play film: ${activeFilm.title}`}
                    className="group relative h-full w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                  >
                    <img
                      src={activeFilm.thumbnail}
                      alt={activeFilm.title}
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
                  </button>
                )}
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#D4A853]">
                    <span>{activeFilm.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{activeFilm.duration}</span>
                  </div>
                  <h2 className="mt-3 font-display text-3xl font-semibold text-[#F5F2EB]">
                    {activeFilm.title}
                  </h2>
                  <p className="mt-2 text-xs font-medium text-[#D5D0C5]">
                    {activeFilm.couple} · {activeFilm.location}
                  </p>
                  {activeFilm.description && (
                    <p className="mt-4 text-sm leading-relaxed text-[#A39E93]">
                      {activeFilm.description}
                    </p>
                  )}
                </div>

                <div className="mt-8 border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>{isPlaying ? 'Reload Reel Player' : 'Watch Film Now'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Format Filter Tabs */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div role="tablist" aria-label="Film categories" className="flex flex-wrap items-center gap-2">
            {formats.map((format) => {
              const isActive = format === formatFilter;
              return (
                <button
                  key={format}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setFormatFilter(format)}
                  className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#D4A853] text-[#070709]'
                      : 'text-[#A39E93] hover:text-[#F5F2EB]'
                  }`}
                >
                  {format}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-xs tabular-nums text-[#A39E93]">
            {String(filteredFilms.length).padStart(2, '0')} films available
          </p>
        </div>

        {/* Full Films Catalog Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFilms.map((film) => {
            const isSelected = activeFilm?.id === film.id;
            return (
              <motion.button
                key={film.id}
                type="button"
                whileHover={{ y: -3 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => handleSelectAndPlay(film)}
                className={`group overflow-hidden rounded-2xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#D4A853] bg-[#14141A]'
                    : 'border-white/10 bg-[#101014] hover:border-white/25'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={film.thumbnail}
                    alt={film.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                  />
                  <span className="absolute right-3 bottom-3 rounded bg-black/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#F5F2EB]">
                    {film.duration}
                  </span>
                  <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#D4A853] text-[#070709] shadow-lg">
                      <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                    </span>
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#D4A853]">
                    <span>{film.format}</span>
                    <Film className="h-3.5 w-3.5 shrink-0 text-[#A39E93]" />
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-[#F5F2EB]">
                    {film.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#A39E93]">
                    {film.couple} · {film.location}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Social Follow Space */}
        <div className="mt-14 border-t border-white/10 pt-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
                Studio Channels
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#F5F2EB]">
                Follow New Teasers &amp; Wedding Releases
              </h2>
            </div>
            <SocialLinksBar socials={socials} variant="compact" />
          </div>
        </div>
      </div>
    </section>
  );
}
