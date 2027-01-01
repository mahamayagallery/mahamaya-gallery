import {
  Aperture,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  MessageCircle,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  DEFAULT_SITE_CONTENT,
  EnquiryStatus,
  GALLERY_CATEGORIES,
  GalleryItem,
  StudioEnquiry,
  StudioFilm,
  StudioLogo,
  StudioService,
  StudioSiteContent,
  StudioSocialLink,
} from '../data/studioContent';
import { filterEnquiriesByStatus, isValidImageUpload } from '../utils/studioLogic';
import { AdminFilmsTab } from './admin/AdminFilmsTab';
import { AdminServicesTab } from './admin/AdminServicesTab';
import { AdminSiteContentTab } from './admin/AdminSiteContentTab';
import { AdminSocialsTab } from './admin/AdminSocialsTab';

export interface StudioStateUpdate {
  photos?: GalleryItem[];
  films?: StudioFilm[];
  services?: StudioService[];
  socials?: StudioSocialLink[];
  siteContent?: StudioSiteContent;
  logo?: StudioLogo;
}

interface AdminPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStudioUpdated: (payload: StudioStateUpdate) => void;
}

type AdminTab = 'site' | 'photos' | 'films' | 'services' | 'socials' | 'logo' | 'enquiries';

const PHOTO_CATEGORIES = GALLERY_CATEGORIES.filter(
  (c): c is GalleryItem['category'] => c !== 'All Stories'
);

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Quoted',
  'Confirmed',
  'Archived',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminPortalModal({
  isOpen,
  onClose,
  onStudioUpdated,
}: AdminPortalModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState<string | null>("supabase-session");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('photos');
  const [photos, setPhotos] = useState<GalleryItem[]>([]);
  const [films, setFilms] = useState<StudioFilm[]>([]);
  const [services, setServices] = useState<StudioService[]>([]);
  const [socials, setSocials] = useState<StudioSocialLink[]>([]);
  const [siteContent, setSiteContent] = useState<StudioSiteContent>(DEFAULT_SITE_CONTENT);
  const [logo, setLogo] = useState<StudioLogo>({
    url: null,
    alt: 'Mahamaya Studio',
    updatedAt: null,
  });
  const [enquiries, setEnquiries] = useState<StudioEnquiry[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add / Edit Photo state
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] =
    useState<GalleryItem['category']>('Bridal & Couture');
  const [photoLocation, setPhotoLocation] = useState('Puri, Odisha');
  const [photoSpec, setPhotoSpec] = useState('85mm · f/1.8 · 1/250s');
  const [photoOrientation, setPhotoOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [photoFeatured, setPhotoFeatured] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoPreviewSrc, setPhotoPreviewSrc] = useState<string>('');
  const [photoSaving, setPhotoSaving] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);

  // Logo state
  const [logoDataUrl, setLogoDataUrl] = useState<string>('');
  const [logoAlt, setLogoAlt] = useState('Mahamaya Studio');
  const [logoSaving, setLogoSaving] = useState(false);

  // Enquiries state
  const [enquiryFilter, setEnquiryFilter] = useState<EnquiryStatus | 'All'>('All');
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [draftingId, setDraftingId] = useState<string | null>(null);

  const loadOverview = async (pin: string) => {
    const res = await fetch('/api/admin/overview', {
      headers: { 'x-admin-pin': pin },
    });
    if (!res.ok) {
      throw new Error('Could not load studio admin data.');
    }
    const data = (await res.json()) as {
      photos: GalleryItem[];
      films?: StudioFilm[];
      services?: StudioService[];
      socials?: StudioSocialLink[];
      siteContent?: StudioSiteContent;
      logo: StudioLogo;
      enquiries: StudioEnquiry[];
    };
    setPhotos(data.photos);
    if (Array.isArray(data.films)) setFilms(data.films);
    if (Array.isArray(data.services)) setServices(data.services);
    if (Array.isArray(data.socials)) setSocials(data.socials);
    if (data.siteContent) setSiteContent(data.siteContent);
    setLogo(data.logo);
    setLogoAlt(data.logo.alt || 'Mahamaya Studio');
    setEnquiries(data.enquiries);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && verifiedPin) {
      void loadOverview(verifiedPin);
    }
  }, [isOpen, verifiedPin]);

  const handleUnlock = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Incorrect passcode.');
      }
      setVerifiedPin(pinInput);
      await loadOverview(pinInput);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify passcode.');
    } finally {
      setAuthLoading(false);
    }
  };

  const resetPhotoForm = () => {
    setEditingPhotoId(null);
    setPhotoTitle('');
    setPhotoCategory('Bridal & Couture');
    setPhotoLocation('Puri, Odisha');
    setPhotoSpec('85mm · f/1.8 · 1/250s');
    setPhotoOrientation('portrait');
    setPhotoFeatured(false);
    setPhotoDataUrl('');
    setPhotoPreviewSrc('');
  };

  const startEditPhoto = (photo: GalleryItem) => {
    setEditingPhotoId(photo.id);
    setPhotoTitle(photo.title);
    setPhotoCategory(photo.category);
    setPhotoLocation(photo.location);
    setPhotoSpec(photo.cameraSpec);
    setPhotoOrientation(photo.orientation);
    setPhotoFeatured(Boolean(photo.featured));
    setPhotoDataUrl('');
    setPhotoPreviewSrc(photo.src);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handlePhotoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    const check = isValidImageUpload(file.type, file.size);
    if (!check.valid) {
      setErrorMessage(check.error || 'Invalid image file.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setPhotoDataUrl(dataUrl);
    setPhotoPreviewSrc(dataUrl);
  };

  const handleAiAnalyzePhoto = async () => {
    if (!verifiedPin) return;
    if (!photoDataUrl && !photoPreviewSrc) {
      setErrorMessage('Choose or edit a photo first so AI can analyze it.');
      return;
    }
    setAiAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/ai/analyze-photo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({
          imageDataUrl: photoDataUrl || undefined,
          src: photoDataUrl ? undefined : photoPreviewSrc,
        }),
      });
      const data = (await res.json()) as {
        suggestion?: {
          title?: string;
          category?: string;
          location?: string;
          cameraSpec?: string;
        };
        error?: string;
      };
      if (!res.ok || !data.suggestion) {
        throw new Error(data.error || 'AI analysis failed.');
      }
      if (data.suggestion.title) setPhotoTitle(data.suggestion.title);
      if (
        data.suggestion.category &&
        PHOTO_CATEGORIES.includes(data.suggestion.category as GalleryItem['category'])
      ) {
        setPhotoCategory(data.suggestion.category as GalleryItem['category']);
      }
      if (data.suggestion.location) setPhotoLocation(data.suggestion.location);
      if (data.suggestion.cameraSpec) setPhotoSpec(data.suggestion.cameraSpec);
      setStatusMessage('AI generated title, category, location, and lens suggestion.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to analyze photo.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleSavePhoto = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!verifiedPin) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setPhotoSaving(true);

    try {
      const endpoint = editingPhotoId
        ? `/api/admin/photos/${editingPhotoId}`
        : '/api/admin/photos';
      const method = editingPhotoId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({
          title: photoTitle,
          category: photoCategory,
          location: photoLocation,
          cameraSpec: photoSpec,
          orientation: photoOrientation,
          featured: photoFeatured,
          imageDataUrl: photoDataUrl || undefined,
        }),
      });

      const data = (await res.json()) as { photos?: GalleryItem[]; error?: string };
      if (!res.ok || !data.photos) {
        throw new Error(data.error || 'Failed to save photograph.');
      }
      setPhotos(data.photos);
      onStudioUpdated({ photos: data.photos });
      setStatusMessage(editingPhotoId ? 'Photograph updated.' : 'New photograph added to gallery.');
      resetPhotoForm();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save photograph.');
    } finally {
      setPhotoSaving(false);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    if (!verifiedPin) return;
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/photos/${id}`, {
        method: 'DELETE',
        headers: { 'x-admin-pin': verifiedPin },
      });
      const data = (await res.json()) as { photos?: GalleryItem[]; error?: string };
      if (!res.ok || !data.photos) {
        throw new Error(data.error || 'Failed to delete photograph.');
      }
      setPhotos(data.photos);
      onStudioUpdated({ photos: data.photos });
      if (editingPhotoId === id) resetPhotoForm();
      setStatusMessage('Photograph removed from gallery.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleLogoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    const check = isValidImageUpload(file.type, file.size);
    if (!check.valid) {
      setErrorMessage(check.error || 'Invalid logo file.');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setLogoDataUrl(dataUrl);
  };

  const handleSaveLogo = async (presetUrl?: string | null) => {
    if (!verifiedPin) return;
    setLogoSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const payload =
        presetUrl !== undefined
          ? { presetUrl, alt: logoAlt }
          : { imageDataUrl: logoDataUrl, alt: logoAlt };

      const res = await fetch('/api/admin/logo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { logo?: StudioLogo; error?: string };
      if (!res.ok || !data.logo) {
        throw new Error(data.error || 'Failed to update studio logo.');
      }
      setLogo(data.logo);
      setLogoDataUrl('');
      onStudioUpdated({ logo: data.logo });
      setStatusMessage(
        data.logo.url
          ? 'Header studio logo updated live.'
          : 'Header logo slot reset to blank space.'
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Logo update failed.');
    } finally {
      setLogoSaving(false);
    }
  };

  const handleUpdateEnquiry = async (
    id: string,
    status: EnquiryStatus,
    adminNote: string
  ) => {
    if (!verifiedPin) return;
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({ status, adminNote }),
      });
      const data = (await res.json()) as { enquiries?: StudioEnquiry[]; error?: string };
      if (!res.ok || !data.enquiries) {
        throw new Error(data.error || 'Failed to update enquiry.');
      }
      setEnquiries(data.enquiries);
      setStatusMessage('Enquiry status and notes saved.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update enquiry.');
    }
  };

  const handleAiDraftReply = async (enquiry: StudioEnquiry) => {
    if (!verifiedPin) return;
    setDraftingId(enquiry.id);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/ai/draft-reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': verifiedPin,
        },
        body: JSON.stringify({ enquiry }),
      });
      const data = (await res.json()) as { draft?: string; error?: string };
      if (!res.ok || !data.draft) {
        throw new Error(data.error || 'Unable to generate AI reply.');
      }
      setDraftReplies((prev) => ({ ...prev, [enquiry.id]: data.draft || '' }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'AI reply draft failed.');
    } finally {
      setDraftingId(null);
    }
  };

  const filteredEnquiries = filterEnquiriesByStatus(enquiries, enquiryFilter);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Mahamaya Studio Admin Portal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0B0B0F] text-[#F5F2EB] shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <Lock className="h-4 w-4 text-[#D4A853]" />
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                    Mahamaya Studio Workspace
                  </h2>
                  <p className="text-xs text-[#A39E93]">
                    Private studio console · Gallery, Brand Logo &amp; Client Enquiries
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close admin portal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-[#F5F2EB] hover:border-[#D4A853] hover:text-[#D4A853] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {!verifiedPin ? (
                <form onSubmit={handleUnlock} className="mx-auto max-w-sm space-y-5 py-10">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-[#D4A853]">
                      Restricted Access
                    </p>
                    <h3 className="mt-2 font-display text-3xl font-semibold text-[#F5F2EB]">
                      Enter Studio Passcode
                    </h3>
                    <p className="mt-2 text-xs text-[#A39E93]">
                      Unlock photo uploads, header logo settings, and client enquiry management.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="admin-pin-input" className="block text-xs font-medium text-[#D5D0C5]">
                      Passcode
                    </label>
                    <input
                      id="admin-pin-input"
                      type="password"
                      autoFocus
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="Enter studio passcode"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#070709] px-3.5 py-2.5 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                    />
                  </div>

                  {authError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full rounded-md bg-[#D4A853] px-4 py-2.5 text-sm font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
                  >
                    {authLoading ? 'Verifying...' : 'Unlock Studio Console'}
                  </button>
                </form>
              ) : (
                <div className="space-y-6">
                  {/* Tab Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div role="tablist" aria-label="Admin sections" className="flex flex-wrap items-center gap-2">
                      {(
                        [
                          { id: 'site', label: 'Site Content' },
                          { id: 'photos', label: `Photos (${photos.length})` },
                          { id: 'films', label: `Films (${films.length})` },
                          { id: 'services', label: `Services (${services.length})` },
                          { id: 'socials', label: `Social Links (${socials.length})` },
                          { id: 'logo', label: 'Header Logo' },
                          { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
                        ] as Array<{ id: AdminTab; label: string }>
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={activeTab === tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setStatusMessage(null);
                            setErrorMessage(null);
                          }}
                          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === tab.id
                              ? 'bg-[#D4A853] text-[#070709]'
                              : 'border border-white/10 text-[#A39E93] hover:text-[#F5F2EB]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {statusMessage && (
                      <p className="text-xs font-medium text-emerald-400">{statusMessage}</p>
                    )}
                    {errorMessage && (
                      <p role="alert" className="text-xs font-medium text-rose-400">
                        {errorMessage}
                      </p>
                    )}
                  </div>

                  {/* TAB: FULL SITE CONTENT & HERO SHOWCASE */}
                  {activeTab === 'site' && verifiedPin && (
                    <AdminSiteContentTab
                      verifiedPin={verifiedPin}
                      siteContent={siteContent}
                      onUpdated={(nextContent) => {
                        setSiteContent(nextContent);
                        onStudioUpdated({ siteContent: nextContent });
                      }}
                      onStatus={(msg) => {
                        setErrorMessage(null);
                        setStatusMessage(msg);
                      }}
                      onError={(msg) => {
                        setStatusMessage(null);
                        setErrorMessage(msg);
                      }}
                    />
                  )}

                  {/* TAB: FILMS MANAGER */}
                  {activeTab === 'films' && verifiedPin && (
                    <AdminFilmsTab
                      verifiedPin={verifiedPin}
                      films={films}
                      onUpdated={(nextFilms) => {
                        setFilms(nextFilms);
                        onStudioUpdated({ films: nextFilms });
                      }}
                      onStatus={(msg) => {
                        setErrorMessage(null);
                        setStatusMessage(msg);
                      }}
                      onError={(msg) => {
                        setStatusMessage(null);
                        setErrorMessage(msg);
                      }}
                    />
                  )}

                  {/* TAB: SERVICES MANAGER */}
                  {activeTab === 'services' && verifiedPin && (
                    <AdminServicesTab
                      verifiedPin={verifiedPin}
                      services={services}
                      onUpdated={(nextServices) => {
                        setServices(nextServices);
                        onStudioUpdated({ services: nextServices });
                      }}
                      onStatus={(msg) => {
                        setErrorMessage(null);
                        setStatusMessage(msg);
                      }}
                      onError={(msg) => {
                        setStatusMessage(null);
                        setErrorMessage(msg);
                      }}
                    />
                  )}

                  {/* TAB: SOCIAL MEDIA LINKS */}
                  {activeTab === 'socials' && verifiedPin && (
                    <AdminSocialsTab
                      verifiedPin={verifiedPin}
                      socials={socials}
                      onUpdated={(nextSocials) => {
                        setSocials(nextSocials);
                        onStudioUpdated({ socials: nextSocials });
                      }}
                      onStatus={(msg) => {
                        setErrorMessage(null);
                        setStatusMessage(msg);
                      }}
                      onError={(msg) => {
                        setStatusMessage(null);
                        setErrorMessage(msg);
                      }}
                    />
                  )}

                  {/* TAB 1: PHOTOS MANAGER */}
                  {activeTab === 'photos' && (
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                      {/* Upload / Edit Form */}
                      <form
                        onSubmit={handleSavePhoto}
                        className="space-y-4 rounded-xl border border-white/10 bg-[#101014] p-5 lg:col-span-5"
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-2xl font-semibold">
                            {editingPhotoId ? 'Edit Photograph' : 'Upload Photograph'}
                          </h3>
                          {editingPhotoId && (
                            <button
                              type="button"
                              onClick={resetPhotoForm}
                              className="text-xs text-[#A39E93] hover:text-[#F5F2EB] cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="admin-photo-file"
                            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#070709] px-4 py-4 text-xs text-[#D5D0C5] hover:border-[#D4A853]"
                          >
                            <ImagePlus className="h-4 w-4 text-[#D4A853]" />
                            <span>
                              {photoPreviewSrc
                                ? 'Change image file (JPG, PNG, WebP)'
                                : 'Choose image file to upload'}
                            </span>
                          </label>
                          <input
                            id="admin-photo-file"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handlePhotoFileChange}
                            className="sr-only"
                          />
                        </div>

                        {photoPreviewSrc && (
                          <div className="space-y-2">
                            <img
                              src={photoPreviewSrc}
                              alt="Upload preview"
                              className="h-40 w-full rounded-lg border border-white/10 object-cover object-top"
                            />
                            <button
                              type="button"
                              onClick={handleAiAnalyzePhoto}
                              disabled={aiAnalyzing}
                              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#D4A853]/60 px-3 py-2 text-xs font-medium text-[#D4A853] hover:bg-[#D4A853] hover:text-[#070709] disabled:opacity-60 cursor-pointer"
                            >
                              {aiAnalyzing ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>Analyzing Photograph...</span>
                                </>
                              ) : (
                                <>
                                  <Aperture className="h-3.5 w-3.5" />
                                  <span>AI Auto-Tag &amp; Caption</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        <div>
                          <label htmlFor="admin-photo-title" className="block text-xs text-[#D5D0C5]">
                            Title *
                          </label>
                          <input
                            id="admin-photo-title"
                            type="text"
                            required
                            value={photoTitle}
                            onChange={(e) => setPhotoTitle(e.target.value)}
                            placeholder="e.g. Crimson Mandap Vows"
                            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="admin-photo-cat" className="block text-xs text-[#D5D0C5]">
                              Category
                            </label>
                            <select
                              id="admin-photo-cat"
                              value={photoCategory}
                              onChange={(e) =>
                                setPhotoCategory(e.target.value as GalleryItem['category'])
                              }
                              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                            >
                              {PHOTO_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label htmlFor="admin-photo-orient" className="block text-xs text-[#D5D0C5]">
                              Orientation
                            </label>
                            <select
                              id="admin-photo-orient"
                              value={photoOrientation}
                              onChange={(e) =>
                                setPhotoOrientation(e.target.value as 'portrait' | 'landscape')
                              }
                              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                            >
                              <option value="portrait">Portrait</option>
                              <option value="landscape">Landscape</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="admin-photo-loc" className="block text-xs text-[#D5D0C5]">
                              Location
                            </label>
                            <input
                              id="admin-photo-loc"
                              type="text"
                              value={photoLocation}
                              onChange={(e) => setPhotoLocation(e.target.value)}
                              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label htmlFor="admin-photo-spec" className="block text-xs text-[#D5D0C5]">
                              Camera Spec
                            </label>
                            <input
                              id="admin-photo-spec"
                              type="text"
                              value={photoSpec}
                              onChange={(e) => setPhotoSpec(e.target.value)}
                              className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs font-mono text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs text-[#D5D0C5] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={photoFeatured}
                            onChange={(e) => setPhotoFeatured(e.target.checked)}
                            className="accent-[#D4A853]"
                          />
                          <span>Feature prominently in gallery</span>
                        </label>

                        <button
                          type="submit"
                          disabled={photoSaving}
                          className="w-full rounded-md bg-[#D4A853] px-4 py-2.5 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-60 cursor-pointer"
                        >
                          {photoSaving
                            ? 'Saving...'
                            : editingPhotoId
                              ? 'Update Photograph'
                              : 'Publish to Gallery'}
                        </button>
                      </form>

                      {/* Existing Photos List */}
                      <div className="space-y-3 lg:col-span-7">
                        <p className="text-xs text-[#A39E93]">
                          Click Edit on any uploaded photograph to update its title, category,
                          location, or image file.
                        </p>
                        <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
                          {photos.map((photo) => (
                            <div
                              key={photo.id}
                              className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#101014] p-3"
                            >
                              <img
                                src={photo.src}
                                alt={photo.title}
                                className="h-14 w-14 shrink-0 rounded-lg object-cover object-top"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-[#F5F2EB]">
                                  {photo.title}
                                </p>
                                <p className="truncate text-xs text-[#A39E93]">
                                  {photo.category} · {photo.location}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditPhoto(photo)}
                                  aria-label={`Edit ${photo.title}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1.5 text-xs text-[#F5F2EB] hover:border-[#D4A853] hover:text-[#D4A853] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePhoto(photo.id)}
                                  aria-label={`Delete ${photo.title}`}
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
                  )}

                  {/* TAB 2: BRAND & HEADER LOGO */}
                  {activeTab === 'logo' && (
                    <div className="mx-auto max-w-2xl space-y-6 rounded-xl border border-white/10 bg-[#101014] p-6">
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#F5F2EB]">
                          Header Brand Logo Uploader
                        </h3>
                        <p className="mt-1 text-xs text-[#A39E93]">
                          Upload a transparent PNG, SVG, or image logo to display inside the
                          reserved header space beside Mahamaya Studio.
                        </p>
                      </div>

                      {/* Live Header Preview */}
                      <div className="rounded-lg border border-white/10 bg-[#070709] p-4">
                        <p className="mb-3 text-[11px] uppercase tracking-wider text-[#A39E93]">
                          Live Header Preview
                        </p>
                        <div className="flex items-center gap-3">
                          <span
                            data-testid="admin-logo-preview-slot"
                            className={`inline-flex h-10 items-center justify-center overflow-hidden ${
                              logoDataUrl || logo.url
                                ? 'w-auto max-w-[120px] bg-transparent'
                                : 'w-10 rounded-md border border-dashed border-white/25 bg-transparent'
                            }`}
                          >
                            {logoDataUrl || logo.url ? (
                              <img
                                src={logoDataUrl || logo.url || ''}
                                alt={logoAlt}
                                className="h-full w-auto max-w-[120px] bg-transparent object-contain"
                              />
                            ) : (
                              <span className="text-[10px] text-[#7D786E]">Blank</span>
                            )}
                          </span>
                          <span className="font-display text-2xl font-semibold text-[#F5F2EB]">
                            {siteContent.brandName}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label
                            htmlFor="admin-logo-file"
                            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-white/20 bg-[#070709] px-4 py-4 text-xs text-[#D5D0C5] hover:border-[#D4A853]"
                          >
                            <Upload className="h-4 w-4 text-[#D4A853]" />
                            <span>Select Logo File (PNG, SVG, JPG, WebP)</span>
                          </label>
                          <input
                            id="admin-logo-file"
                            type="file"
                            accept="image/png,image/svg+xml,image/jpeg,image/webp"
                            onChange={handleLogoFileChange}
                            className="sr-only"
                          />
                        </div>

                        <div>
                          <label htmlFor="admin-logo-alt" className="block text-xs text-[#D5D0C5]">
                            Logo Alt Text
                          </label>
                          <input
                            id="admin-logo-alt"
                            type="text"
                            value={logoAlt}
                            onChange={(e) => setLogoAlt(e.target.value)}
                            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-sm text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            type="button"
                            disabled={!logoDataUrl || logoSaving}
                            onClick={() => handleSaveLogo()}
                            className="rounded-md bg-[#D4A853] px-4 py-2 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] disabled:opacity-50 cursor-pointer"
                          >
                            {logoSaving ? 'Saving...' : 'Save Uploaded Logo'}
                          </button>

                          <button
                            type="button"
                            disabled={logoSaving}
                            onClick={() => handleSaveLogo('/media/logo.png')}
                            className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#F5F2EB] hover:border-[#D4A853] cursor-pointer"
                          >
                            Apply Original Studio Emblem
                          </button>

                          <button
                            type="button"
                            disabled={logoSaving}
                            onClick={() => handleSaveLogo(null)}
                            className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#A39E93] hover:text-[#F5F2EB] cursor-pointer"
                          >
                            Reset to Blank Space
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ENQUIRIES INBOX */}
                  {activeTab === 'enquiries' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center gap-2">
                        {(['All', ...ENQUIRY_STATUSES] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setEnquiryFilter(status)}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                              enquiryFilter === status
                                ? 'bg-[#D4A853] text-[#070709]'
                                : 'border border-white/10 text-[#A39E93] hover:text-[#F5F2EB]'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>

                      {filteredEnquiries.length === 0 ? (
                        <p className="rounded-xl border border-white/10 bg-[#101014] p-8 text-center text-sm text-[#A39E93]">
                          No enquiries match this status filter yet.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {filteredEnquiries.map((enquiry) => (
                            <EnquiryCard
                              key={enquiry.id}
                              enquiry={enquiry}
                              draftReply={draftReplies[enquiry.id]}
                              drafting={draftingId === enquiry.id}
                              onSave={handleUpdateEnquiry}
                              onAiDraft={() => handleAiDraftReply(enquiry)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface EnquiryCardProps {
  enquiry: StudioEnquiry;
  draftReply?: string;
  drafting: boolean;
  onSave: (id: string, status: EnquiryStatus, adminNote: string) => Promise<void>;
  onAiDraft: () => void;
}

function EnquiryCard({
  enquiry,
  draftReply,
  drafting,
  onSave,
  onAiDraft,
}: EnquiryCardProps) {
  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [note, setNote] = useState(enquiry.adminNote);
  const [saving, setSaving] = useState(false);

  const phoneDigits = enquiry.phone.replace(/\D/g, '');
  const replyText = draftReply || `Hello ${enquiry.name}, thank you for contacting Mahamaya Studio Puri regarding ${enquiry.service}.`;

  return (
    <div className="rounded-xl border border-white/10 bg-[#101014] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-[#D4A853]">
            {enquiry.service} · {enquiry.status}
          </p>
          <h4 className="mt-1 font-display text-2xl font-semibold text-[#F5F2EB]">
            {enquiry.name}
          </h4>
          <p className="mt-1 text-xs text-[#A39E93] tabular-nums">
            {enquiry.phone}
            {enquiry.email ? ` · ${enquiry.email}` : ''}
            {enquiry.eventDate ? ` · Event: ${enquiry.eventDate}` : ''}
            {enquiry.location ? ` · ${enquiry.location}` : ''}
          </p>
        </div>

        <span className="font-mono text-[11px] text-[#7D786E]">
          {new Date(enquiry.createdAt).toLocaleDateString()}
        </span>
      </div>

      {enquiry.notes && (
        <p className="border-t border-white/10 pt-3 text-sm text-[#D5D0C5]">{enquiry.notes}</p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label className="block text-[11px] text-[#A39E93]">Update Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EnquiryStatus)}
            aria-label={`Status for ${enquiry.name}`}
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
          >
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-8">
          <label className="block text-[11px] text-[#A39E93]">Admin Follow-Up Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Quote shared, package details, callback time..."
            className="mt-1 w-full rounded-md border border-white/15 bg-[#070709] px-3 py-2 text-xs text-[#F5F2EB] focus:border-[#D4A853] focus:outline-none"
          />
        </div>
      </div>

      {draftReply && (
        <div className="rounded-lg border border-[#D4A853]/30 bg-[#070709] p-3 text-xs leading-relaxed text-[#E2DFD7]">
          <p className="mb-1 font-medium text-[#D4A853]">AI Suggested Reply</p>
          <p>{draftReply}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await onSave(enquiry.id, status, note);
            setSaving(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#D4A853] px-3.5 py-2 text-xs font-semibold text-[#070709] hover:bg-[#E2BC6D] cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save Update'}</span>
        </button>

        <button
          type="button"
          disabled={drafting}
          onClick={onAiDraft}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F5F2EB] hover:border-[#D4A853] cursor-pointer"
        >
          {drafting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Aperture className="h-3.5 w-3.5 text-[#D4A853]" />
          )}
          <span>{drafting ? 'Drafting...' : 'AI Draft Reply'}</span>
        </button>

        {phoneDigits.length >= 10 && (
          <a
            href={`https://wa.me/${phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits}?text=${encodeURIComponent(
              replyText
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#D4A853] hover:border-[#D4A853]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp Client</span>
          </a>
        )}
      </div>
    </div>
  );
}
