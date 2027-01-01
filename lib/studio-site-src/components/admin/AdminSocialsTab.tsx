import { Plus, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { SocialPlatform, StudioSocialLink } from '../../data/studioContent';

interface AdminSocialsTabProps {
  verifiedPin: string;
  socials: StudioSocialLink[];
  onUpdated: (socials: StudioSocialLink[]) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

const PLATFORMS: SocialPlatform[] = ['instagram', 'youtube', 'facebook', 'whatsapp', 'website'];

export function AdminSocialsTab({
  verifiedPin,
  socials,
  onUpdated,
  onStatus,
  onError,
}: AdminSocialsTabProps) {
  const [items, setItems] = useState<StudioSocialLink[]>(socials);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setItems(socials);
  }, [socials]);

  const handleAdd = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `social-${Date.now()}`,
        platform: 'instagram',
        label: 'New Social Link',
        handle: '',
        url: 'https://',
        enabled: true,
      },
    ]);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/socials', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({ socials: items }),
      });
      const data = (await res.json()) as { socials?: StudioSocialLink[]; error?: string };
      if (!res.ok || !data.socials) {
        throw new Error(data.error || 'Could not save social links.');
      }
      onUpdated(data.socials);
      onStatus('Social media opening links updated across the site.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save social links.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#101014] p-4">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
            Social Media Channels &amp; Opening Links
          </h3>
          <p className="text-xs text-[#A39E93]">
            Change the destination URLs opened by Instagram, YouTube, Facebook, WhatsApp, or custom links in the Hero, Contact section, Films page, and Footer.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F5F2EB] hover:border-[#D4A853] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Channel</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#D4A853] px-5 py-2 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving Links...' : 'Save Social Links'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="grid grid-cols-1 items-end gap-3 rounded-xl border border-white/10 bg-[#101014] p-4 sm:grid-cols-12"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[#A39E93]">Platform</label>
              <select
                value={item.platform}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, platform: e.target.value as SocialPlatform };
                  setItems(next);
                }}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-2.5 py-2 text-xs text-[#F5F2EB]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[#A39E93]">Display Name</label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, label: e.target.value };
                  setItems(next);
                }}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[#A39E93]">Handle / Subtitle</label>
              <input
                type="text"
                value={item.handle}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, handle: e.target.value };
                  setItems(next);
                }}
                placeholder="@mahamayastudio"
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] text-[#A39E93]">Opening URL</label>
              <input
                type="url"
                value={item.url}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, url: e.target.value };
                  setItems(next);
                }}
                placeholder="https://..."
                aria-label={`URL for ${item.label}`}
                className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs text-[#D5D0C5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, enabled: e.target.checked };
                    setItems(next);
                  }}
                  className="accent-[#D4A853]"
                />
                <span>Visible</span>
              </label>

              <button
                type="button"
                onClick={() => setItems(items.filter((_, i) => i !== idx))}
                aria-label={`Delete ${item.label}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-[#A39E93] hover:border-rose-500 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
