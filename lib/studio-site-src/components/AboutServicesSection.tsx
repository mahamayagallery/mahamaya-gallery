import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { StudioService, StudioSiteContent } from '../data/studioContent';

interface AboutServicesSectionProps {
  siteContent: StudioSiteContent;
  services: StudioService[];
  onSelectService: (serviceTitle: string) => void;
}

export function AboutServicesSection({
  siteContent,
  services,
  onSelectService,
}: AboutServicesSectionProps) {
  return (
    <>
      {/* About & Studio Philosophy */}
      <section id="about" className="border-b border-white/10 bg-[#070709] py-20 lg:py-28">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[380px] overflow-hidden rounded-2xl border border-white/10 bg-[#101014]">
                <img
                  src={siteContent.aboutImageSrc}
                  alt={`${siteContent.aboutImageTitle} by ${siteContent.brandName}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-xs text-[#D4A853]">{siteContent.aboutImageCaption}</p>
                  <p className="mt-1 font-display text-2xl font-medium text-[#F5F2EB]">
                    {siteContent.aboutImageTitle}
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
                {siteContent.aboutKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
                {siteContent.aboutHeadline}
              </h2>
              <p className="mt-6 text-base leading-relaxed text-[#E2DFD7]">
                {siteContent.aboutLead}
              </p>
              <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#A39E93]">
                <p>{siteContent.aboutParagraph1}</p>
                <p>{siteContent.aboutParagraph2}</p>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-6">
                <div>
                  <p className="text-xs text-[#A39E93]">Studio Base</p>
                  <p className="mt-1 text-sm font-semibold text-[#F5F2EB]">
                    {siteContent.studioBaseLabel}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A39E93]">Production Gear</p>
                  <p className="mt-1 text-sm font-semibold text-[#F5F2EB]">
                    {siteContent.productionGearLabel}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Services Directory */}
      <section id="services" className="border-b border-white/10 bg-[#0B0B0F] py-20 lg:py-28">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
              {siteContent.servicesKicker}
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
              {siteContent.servicesHeading}
            </h2>
            <p className="mt-4 text-base text-[#A39E93]">
              {siteContent.servicesSubheading}
            </p>
          </div>

          <div className="mt-12 divide-y divide-white/10 border-t border-b border-white/10">
            {services.map((service) => (
              <div
                key={service.id}
                className="group grid grid-cols-1 items-center gap-4 py-7 transition-colors md:grid-cols-12 md:gap-8"
              >
                <div className="flex items-baseline gap-4 md:col-span-5">
                  <span className="font-mono text-xs tabular-nums text-[#D4A853]">
                    {service.index}.
                  </span>
                  <h3 className="font-display text-2xl font-semibold text-[#F5F2EB] transition-colors group-hover:text-[#D4A853]">
                    {service.title}
                  </h3>
                </div>

                <div className="md:col-span-5">
                  <p className="text-sm leading-relaxed text-[#A39E93]">{service.summary}</p>
                  <p className="mt-2 text-xs text-[#7D786E]">{service.deliverables}</p>
                </div>

                <div className="flex md:col-span-2 md:justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectService(service.title)}
                    aria-label={`Inquire about ${service.title}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F5F2EB] transition-colors duration-150 hover:border-[#D4A853] hover:bg-[#D4A853] hover:text-[#070709] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                  >
                    <span>Inquire</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
