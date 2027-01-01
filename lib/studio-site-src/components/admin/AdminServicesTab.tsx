import { Pencil, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { StudioService } from '../../data/studioContent';

interface AdminServicesTabProps {
  verifiedPin: string;
  services: StudioService[];
  onUpdated: (services: StudioService[]) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminServicesTab({
  verifiedPin,
  services,
  onUpdated,
  onStatus,
  onError,
}: AdminServicesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [index, setIndex] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setIndex('');
    setTitle('');
    setSummary('');
    setDeliverables('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      onError('Service title and description are required.');
      return;
    }
    setSaving(true);
    try {
      const endpoint = editingId ? `/api/admin/services/${editingId}` : '/api/admin/services';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({
          index: index.trim() || undefined,
          title: title.trim(),
          summary: summary.trim(),
          deliverables: deliverables.trim(),
        }),
      });
      const data = (await res.json()) as { services?: StudioService[]; error?: string };
      if (!res.ok || !data.services) {
        throw new Error(data.error || 'Could not save service.');
      }
      onUpdated(data.services);
      onStatus(editingId ? 'Service updated live.' : 'New studio service added.');
      resetForm();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/services/${id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': verifiedPin },
    });
    const data = (await res.json()) as { services?: StudioService[]; error?: string };
    if (!res.ok || !data.services) {
      onError(data.error || 'Unable to delete service.');
      return;
    }
    onUpdated(data.services);
    onStatus('Service removed.');
    if (editingId === id) resetForm();
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5 lg:col-span-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-semibold">
            {editingId ? 'Edit Studio Service' : 'Add Studio Service'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#A39E93] hover:text-[#F5F2EB] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-[#D5D0C5]">No.</label>
            <input
              type="text"
              value={index}
              onChange={(e) => setIndex(e.target.value)}
              placeholder="07"
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB]"
            />
          </div>
          <div className="col-span-3">
            <label className="block text-xs text-[#D5D0C5]">Service Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Drone Aerial Wedding Coverage"
              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#D5D0C5]">Description *</label>
          <textarea
            rows={3}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Describe coverage, team, and deliverables..."
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#D5D0C5]">Deliverables Line</label>
          <input
            type="text"
            value={deliverables}
            onChange={(e) => setDeliverables(e.target.value)}
            placeholder="4K RAW · Curated album · Digital gallery"
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-md bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving Service...' : editingId ? 'Update Service' : 'Add Service'}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        <p className="text-xs text-[#A39E93]">
          Services populate both the Craft &amp; Services section and the Booking Form dropdown.
        </p>
        <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#101014] p-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-mono text-[#D4A853]">{svc.index}.</p>
                <p className="text-sm font-semibold text-[#F5F2EB]">{svc.title}</p>
                <p className="mt-1 text-xs text-[#A39E93]">{svc.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(svc.id);
                    setIndex(svc.index);
                    setTitle(svc.title);
                    setSummary(svc.summary);
                    setDeliverables(svc.deliverables);
                  }}
                  aria-label={`Edit service ${svc.title}`}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F2EB] hover:border-[#D4A853] hover:text-[#D4A853] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(svc.id)}
                  aria-label={`Delete service ${svc.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-[#A39E93] hover:border-rose-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
