import { Upload } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { StudioSiteContent } from '../../data/studioContent';
import { isValidImageUpload } from '../../utils/studioLogic';

interface AdminSiteContentTabProps {
  verifiedPin: string;
  siteContent: StudioSiteContent;
  onUpdated: (nextContent: StudioSiteContent) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminSiteContentTab({
  verifiedPin,
  siteContent,
  onUpdated,
  onStatus,
  onError,
}: AdminSiteContentTabProps) {
  const [form, setForm] = useState<StudioSiteContent>(siteContent);
  const [aboutImageDataUrl, setAboutImageDataUrl] = useState<string>('');
  const [slideUploads, setSlideUploads] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(siteContent);
  }, [siteContent]);

  const handleAboutImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = isValidImageUpload(file.type, file.size);
    if (!check.valid) {
      onError(check.error || 'Invalid image file.');
      return;
    }
    const url = await readFileAsDataUrl(file);
    setSlideUploads({});
    setAboutImageDataUrl(url);
  };

  const handleSlideUpload = async (slideId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = isValidImageUpload(file.type, file.size);
    if (!check.valid) {
      onError(check.error || 'Invalid image file.');
      return;
    }
    const url = await readFileAsDataUrl(file);
    setAboutImageDataUrl('');
    setSlideUploads({ [slideId]: url });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/site-content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({
          siteContent: form,
          aboutImageDataUrl: aboutImageDataUrl || undefined,
          slideUploads,
        }),
      });
      const data = (await res.json()) as { siteContent?: StudioSiteContent; error?: string };
      if (!res.ok || !data.siteContent) {
        throw new Error(data.error || 'Unable to save site content.');
      }
      setAboutImageDataUrl('');
      setSlideUploads({});
      onUpdated(data.siteContent);
      onStatus('All website content & copy saved live.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save site content.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#101014] p-4">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            Full Website Copy, Showcase &amp; Studio Info
          </h3>
          <p className="text-xs text-[#A39E93]">
            Edit any headline, hero frame, About story, marquee label, phone number, address, or map link shown on the site.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[#D4A853] px-5 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving All Changes...' : 'Save All Site Content'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Brand & Hero Section */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5">
          <h4 className="font-display text-xl font-semibold text-[#D4A853]">Brand &amp; Hero Showcase</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Studio Name</label>
              <input
                type="text"
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">Footer Location</label>
              <input
                type="text"
                value={form.footerLocation}
                onChange={(e) => setForm({ ...form, footerLocation: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Studio Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Hero Location Kicker</label>
            <input
              type="text"
              value={form.heroKicker}
              onChange={(e) => setForm({ ...form, heroKicker: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Hero Headline</label>
            <input
              type="text"
              value={form.heroHeadline}
              onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Hero Description</label>
            <textarea
              rows={3}
              value={form.heroDescription}
              onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Primary CTA Label</label>
              <input
                type="text"
                value={form.heroPrimaryCtaLabel}
                onChange={(e) => setForm({ ...form, heroPrimaryCtaLabel: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">Secondary CTA Label</label>
              <input
                type="text"
                value={form.heroSecondaryCtaLabel}
                onChange={(e) => setForm({ ...form, heroSecondaryCtaLabel: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">
              Marquee Ribbon Phrases (comma separated)
            </label>
            <input
              type="text"
              value={form.marqueeItems.join(', ')}
              onChange={(e) =>
                setForm({
                  ...form,
                  marqueeItems: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
        </div>

        {/* Section Headings & Contact Info */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5">
          <h4 className="font-display text-xl font-semibold text-[#D4A853]">Section Headings &amp; Contact</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Gallery Heading</label>
              <input
                type="text"
                value={form.galleryHeading}
                onChange={(e) => setForm({ ...form, galleryHeading: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">Films Section Heading</label>
              <input
                type="text"
                value={form.filmsHeading}
                onChange={(e) => setForm({ ...form, filmsHeading: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Dedicated Films Page Heading</label>
            <input
              type="text"
              value={form.filmsPageHeading}
              onChange={(e) => setForm({ ...form, filmsPageHeading: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Dedicated Films Page Subtitle</label>
            <input
              type="text"
              value={form.filmsPageLead}
              onChange={(e) => setForm({ ...form, filmsPageLead: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Services Heading</label>
              <input
                type="text"
                value={form.servicesHeading}
                onChange={(e) => setForm({ ...form, servicesHeading: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">Contact Heading</label>
              <input
                type="text"
                value={form.contactHeading}
                onChange={(e) => setForm({ ...form, contactHeading: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Studio Address</label>
            <input
              type="text"
              value={form.addressLine}
              onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Phones (comma separated)</label>
              <input
                type="text"
                value={form.phones.join(', ')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    phones: e.target.value
                      .split(',')
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })
                }
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">WhatsApp Digits (no +)</label>
              <input
                type="text"
                value={form.whatsappDigits}
                onChange={(e) => setForm({ ...form, whatsappDigits: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#D5D0C5]">Studio Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D5D0C5]">Coordinates Label</label>
              <input
                type="text"
                value={form.coordinatesLabel}
                onChange={(e) => setForm({ ...form, coordinatesLabel: e.target.value })}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#D5D0C5]">Google Maps Directions URL</label>
            <input
              type="url"
              value={form.mapDirectionsUrl}
              onChange={(e) => setForm({ ...form, mapDirectionsUrl: e.target.value })}
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
        </div>

        {/* About Story Section */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5 lg:col-span-2">
          <h4 className="font-display text-xl font-semibold text-[#D4A853]">About Studio Story &amp; Feature Image</h4>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div>
                <label className="block text-xs text-[#D5D0C5]">About Headline</label>
                <input
                  type="text"
                  value={form.aboutHeadline}
                  onChange={(e) => setForm({ ...form, aboutHeadline: e.target.value })}
                  className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D5D0C5]">Lead Statement</label>
                <textarea
                  rows={2}
                  value={form.aboutLead}
                  onChange={(e) => setForm({ ...form, aboutLead: e.target.value })}
                  className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#D5D0C5]">Paragraph 1</label>
                  <textarea
                    rows={3}
                    value={form.aboutParagraph1}
                    onChange={(e) => setForm({ ...form, aboutParagraph1: e.target.value })}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D5D0C5]">Paragraph 2</label>
                  <textarea
                    rows={3}
                    value={form.aboutParagraph2}
                    onChange={(e) => setForm({ ...form, aboutParagraph2: e.target.value })}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#D5D0C5]">Studio Base</label>
                  <input
                    type="text"
                    value={form.studioBaseLabel}
                    onChange={(e) => setForm({ ...form, studioBaseLabel: e.target.value })}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D5D0C5]">Production Gear</label>
                  <input
                    type="text"
                    value={form.productionGearLabel}
                    onChange={(e) => setForm({ ...form, productionGearLabel: e.target.value })}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-4">
              <img
                src={aboutImageDataUrl || form.aboutImageSrc}
                alt="About section feature preview"
                className="h-44 w-full rounded-lg border border-white/10 object-cover"
              />
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-white/20 bg-[#070709] px-3 py-2.5 text-xs text-[#D5D0C5] hover:border-[#D4A853]">
                <Upload className="h-3.5 w-3.5 text-[#D4A853]" />
                <span>Replace About Image</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAboutImageUpload}
                  className="sr-only"
                />
              </label>
              <input
                type="text"
                value={form.aboutImageCaption}
                onChange={(e) => setForm({ ...form, aboutImageCaption: e.target.value })}
                placeholder="Image caption"
                className="w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
              <input
                type="text"
                value={form.aboutImageTitle}
                onChange={(e) => setForm({ ...form, aboutImageTitle: e.target.value })}
                placeholder="Image title"
                className="w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>
          </div>
        </div>

        {/* Hero 5 Showcase Accordion Frames */}
        <div className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5 lg:col-span-2">
          <h4 className="font-display text-xl font-semibold text-[#D4A853]">Hero 5 Showcase Frames</h4>
          <p className="text-xs leading-6 text-[#A39E93]">For reliable uploads, replace one website image at a time and save before selecting another.</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {form.heroSlides.map((slide, idx) => (
              <div key={slide.id} className="space-y-2 rounded-lg border border-white/10 bg-[#070709] p-3">
                <img
                  src={slideUploads[slide.id] || slide.src}
                  alt={slide.title}
                  className="h-28 w-full rounded object-cover object-top"
                />
                <label className="flex cursor-pointer items-center justify-center gap-1 rounded border border-dashed border-white/15 py-1.5 text-[11px] text-[#D4A853] hover:border-[#D4A853]">
                  <Upload className="h-3 w-3" />
                  <span>Change Photo #{idx + 1}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleSlideUpload(slide.id, e)}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) => {
                    const next = [...form.heroSlides];
                    next[idx] = { ...slide, title: e.target.value };
                    setForm({ ...form, heroSlides: next });
                  }}
                  placeholder="Title"
                  className="w-full rounded border border-white/15 bg-[#101014] px-2.5 py-1.5 text-xs text-[#F5F2EB]"
                />
                <input
                  type="text"
                  value={slide.subtitle}
                  onChange={(e) => {
                    const next = [...form.heroSlides];
                    next[idx] = { ...slide, subtitle: e.target.value };
                    setForm({ ...form, heroSlides: next });
                  }}
                  placeholder="Subtitle"
                  className="w-full rounded border border-white/15 bg-[#101014] px-2.5 py-1.5 text-xs text-[#F5F2EB]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[#D4A853] px-6 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving All Changes...' : 'Save All Site Content'}
        </button>
      </div>
    </form>
  );
}
