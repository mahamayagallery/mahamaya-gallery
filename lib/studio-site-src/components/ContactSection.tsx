import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FormEvent, RefObject, useEffect, useState } from 'react';
import { StudioService, StudioSiteContent, StudioSocialLink } from '../data/studioContent';
import {
  BookingFormState,
  BookingValidationErrors,
  buildWhatsAppInquiryUrl,
  validateBookingForm,
} from '../utils/studioLogic';
import { SocialLinksBar } from './SocialLinksBar';

export interface PrefilledBrief {
  service: string;
  location?: string;
  notes?: string;
  nonce: number;
}

interface ContactSectionProps {
  siteContent: StudioSiteContent;
  services: StudioService[];
  socials: StudioSocialLink[];
  prefilledBrief: PrefilledBrief | null;
  nameInputRef: RefObject<HTMLInputElement | null>;
}

export function ContactSection({
  siteContent,
  services,
  socials,
  prefilledBrief,
  nameInputRef,
}: ContactSectionProps) {
  const defaultService = services[0]?.title || 'Indian Wedding & Candid Photography';
  const [form, setForm] = useState<BookingFormState>({
    name: '',
    phone: '',
    email: '',
    service: defaultService,
    eventDate: '',
    location: '',
    notes: '',
  });
  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedForm, setSubmittedForm] = useState<BookingFormState | null>(null);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    if (!prefilledBrief) return;
    const matchedService =
      services.find((s) => s.title === prefilledBrief.service)?.title ||
      services[0]?.title ||
      defaultService;
    setForm((prev) => ({
      ...prev,
      service: matchedService,
      location: prefilledBrief.location ?? prev.location,
      notes: prefilledBrief.notes ?? prev.notes,
    }));
    setSubmittedForm(null);
  }, [prefilledBrief, services, defaultService]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    const validation = validateBookingForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Could not submit inquiry.');
      }
      setSubmittedForm(form);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save inquiry. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedForm(null);
    setErrors({});
    setSubmitError(null);
    setForm({
      name: '',
      phone: '',
      email: '',
      service: services[0]?.title || defaultService,
      eventDate: '',
      location: '',
      notes: '',
    });
  };

  return (
    <section id="contact" className="bg-[#070709] py-20 lg:py-28">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Studio Information, Social Links Space & Puri Map */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4A853]">
                {siteContent.contactKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EB] sm:text-5xl [text-wrap:balance]">
                {siteContent.contactHeading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#A39E93]">
                {siteContent.contactLead}
              </p>

              <div className="mt-8 space-y-5 border-t border-white/10 pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A853]" />
                  <div>
                    <p className="font-semibold text-[#F5F2EB]">{siteContent.brandName}</p>
                    <p className="text-[#A39E93]">{siteContent.addressLine}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A853]" />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                    {siteContent.phones.map((phone) => (
                      <a
                        key={phone}
                        href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                        className="text-[#F5F2EB] hover:text-[#D4A853] transition-colors"
                      >
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A853]" />
                  <a
                    href={`mailto:${siteContent.email}`}
                    className="text-[#F5F2EB] hover:text-[#D4A853] transition-colors"
                  >
                    {siteContent.email}
                  </a>
                </div>
              </div>

              {/* Dedicated Social Media Channels Space */}
              <div className="mt-8 border-t border-white/10 pt-6">
                <p className="mb-3 text-xs font-medium tracking-[0.18em] uppercase text-[#D4A853]">
                  Follow &amp; Connect
                </p>
                <SocialLinksBar socials={socials} variant="cards" />
              </div>
            </div>

            {/* Map Panel */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101014]">
              {showMap ? (
                <iframe
                  title={`${siteContent.brandName} Location Map`}
                  src={siteContent.mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-56 w-full border-0"
                />
              ) : (
                <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-[#F5F2EB]">
                      {siteContent.addressLine}
                    </p>
                    <p className="mt-0.5 text-xs text-[#A39E93]">
                      {siteContent.coordinatesLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowMap(true)}
                      className="rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F5F2EB] transition-colors hover:border-[#D4A853] hover:text-[#D4A853] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Show Map
                    </button>
                    <a
                      href={siteContent.mapDirectionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-[#D4A853] hover:underline whitespace-nowrap shrink-0"
                    >
                      Directions
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Validated Booking Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#101014] p-6 sm:p-8">
              {submittedForm ? (
                <div data-testid="booking-confirmation" className="space-y-6 py-4">
                  <div className="flex items-center gap-3 text-[#D4A853]">
                    <CheckCircle2 className="h-6 w-6 shrink-0" />
                    <h3 className="font-display text-3xl font-semibold text-[#F5F2EB]">
                      Inquiry Received for {submittedForm.name}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-[#A39E93]">
                    Your enquiry has been saved with {siteContent.brandName}. You can also message
                    our studio team directly on WhatsApp for immediate date availability.
                  </p>

                  <dl className="grid grid-cols-1 gap-4 border-t border-b border-white/10 py-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#A39E93]">Service</dt>
                      <dd className="mt-1 font-medium text-[#F5F2EB]">{submittedForm.service}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#A39E93]">Phone / WhatsApp</dt>
                      <dd className="mt-1 font-mono text-[#F5F2EB]">{submittedForm.phone}</dd>
                    </div>
                    {submittedForm.eventDate && (
                      <div>
                        <dt className="text-xs text-[#A39E93]">Preferred Date</dt>
                        <dd className="mt-1 font-mono text-[#F5F2EB]">
                          {submittedForm.eventDate}
                        </dd>
                      </div>
                    )}
                    {submittedForm.location && (
                      <div>
                        <dt className="text-xs text-[#A39E93]">Event Location</dt>
                        <dd className="mt-1 text-[#F5F2EB]">{submittedForm.location}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center gap-4">
                    <a
                      href={buildWhatsAppInquiryUrl(
                        siteContent.whatsappDigits,
                        submittedForm
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-md bg-[#D4A853] px-5 py-3 text-sm font-semibold text-[#070709] transition-colors hover:bg-[#E2BC6D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Send via WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-md border border-white/15 px-5 py-3 text-sm font-medium text-[#F5F2EB] transition-colors hover:border-[#D4A853] cursor-pointer"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                      Session &amp; Wedding Inquiry
                    </h3>
                    <p className="mt-1 text-xs text-[#A39E93]">Fields marked * are required.</p>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="booking-name" className="block text-xs font-medium text-[#D5D0C5]">
                        Full Name *
                      </label>
                      <input
                        ref={nameInputRef}
                        id="booking-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Subham & Priyanka"
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                      />
                      {errors.name && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-400">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="booking-phone" className="block text-xs font-medium text-[#D5D0C5]">
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 90401 38393"
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                      />
                      {errors.phone && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-400">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="booking-email" className="block text-xs font-medium text-[#D5D0C5]">
                        Email Address
                      </label>
                      <input
                        id="booking-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-400">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="booking-service" className="block text-xs font-medium text-[#D5D0C5]">
                        Service Type *
                      </label>
                      <select
                        id="booking-service"
                        value={form.service}
                        onChange={(e) => setForm({ ...form, service: e.target.value })}
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                      >
                        {services.map((service) => (
                          <option key={service.id} value={service.title}>
                            {service.title}
                          </option>
                        ))}
                      </select>
                      {errors.service && (
                        <p role="alert" className="mt-1.5 text-xs text-rose-400">
                          {errors.service}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="booking-date" className="block text-xs font-medium text-[#D5D0C5]">
                        Preferred Event Date
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        value={form.eventDate}
                        onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none [color-scheme:dark]"
                      />
                    </div>

                    <div>
                      <label htmlFor="booking-location" className="block text-xs font-medium text-[#D5D0C5]">
                        Venue / City
                      </label>
                      <input
                        id="booking-location"
                        type="text"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        placeholder="Puri / Bhubaneswar / Destination"
                        className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="booking-notes" className="block text-xs font-medium text-[#D5D0C5]">
                      Tell Us About Your Celebration
                    </label>
                    <textarea
                      id="booking-notes"
                      rows={3}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Ceremony schedule, pre-wedding vision, or custom photography requirements..."
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] placeholder:text-[#6B665D] focus:border-[#D4A853] focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {submitError}
                    </p>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto rounded-md bg-[#D4A853] px-6 py-3 text-sm font-semibold text-[#070709] transition-colors duration-150 hover:bg-[#E2BC6D] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB] cursor-pointer"
                    >
                      {submitting ? 'Saving Inquiry...' : 'Submit Session Inquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
