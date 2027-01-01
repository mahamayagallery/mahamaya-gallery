import {
  EnquiryStatus,
  GalleryCategory,
  GalleryItem,
  StudioEnquiry,
  StudioFilm,
  StudioSocialLink,
} from '../data/studioContent';

export interface BookingFormState {
  name: string;
  phone: string;
  email: string;
  service: string;
  eventDate: string;
  location: string;
  notes: string;
}

export interface BookingValidationErrors {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
}

export function filterGalleryItems(
  items: GalleryItem[],
  category: GalleryCategory
): GalleryItem[] {
  if (category === 'All Stories') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

export function getDrawerGalleryItems(
  items: GalleryItem[],
  isExpanded: boolean,
  collapsedLimit = 4
): { visibleItems: GalleryItem[]; hiddenCount: number; hasMore: boolean } {
  if (isExpanded || items.length <= collapsedLimit) {
    return {
      visibleItems: items,
      hiddenCount: 0,
      hasMore: items.length > collapsedLimit,
    };
  }
  return {
    visibleItems: items.slice(0, collapsedLimit),
    hiddenCount: items.length - collapsedLimit,
    hasMore: true,
  };
}

export function getWrappedIndex(
  currentIndex: number,
  total: number,
  direction: 'prev' | 'next'
): number {
  if (total <= 0) return -1;
  if (direction === 'next') {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

export function extractYoutubeVideoId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    const vParam = url.searchParams.get('v');
    if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
      return vParam;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const shortIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
    if (shortIdx >= 0 && parts[shortIdx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[shortIdx + 1])) {
      return parts[shortIdx + 1];
    }
    const last = parts[parts.length - 1];
    if (last && /^[A-Za-z0-9_-]{11}$/.test(last)) {
      return last;
    }
  } catch {
    // non-URL raw input
  }
  return trimmed;
}

export function filterFilmsByFormat(
  films: StudioFilm[],
  formatFilter: string
): StudioFilm[] {
  if (!formatFilter || formatFilter === 'All Films') {
    return films;
  }
  return films.filter((film) => film.format === formatFilter);
}

export function isValidExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|mailto:|tel:)/i.test(trimmed);
}

export function getEnabledSocialLinks(socials: StudioSocialLink[]): StudioSocialLink[] {
  return socials.filter((item) => item.enabled && isValidExternalUrl(item.url));
}

export function validateBookingForm(
  form: BookingFormState
): BookingValidationErrors {
  const errors: BookingValidationErrors = {};
  const trimmedName = form.name.trim();
  const trimmedPhone = form.phone.trim();
  const trimmedEmail = form.email.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  const digits = trimmedPhone.replace(/\D/g, '');
  if (digits.length < 10) {
    errors.phone = 'Please enter a valid 10-digit phone or WhatsApp number.';
  }

  if (trimmedEmail.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!form.service.trim()) {
    errors.service = 'Please select a photography or film service.';
  }

  return errors;
}

export function buildWhatsAppInquiryUrl(
  whatsappDigits: string,
  form: BookingFormState
): string {
  const lines = [
    'Hello Mahamaya Studio Puri,',
    `Name: ${form.name.trim()}`,
    `Phone: ${form.phone.trim()}`,
    `Service: ${form.service.trim()}`,
  ];
  if (form.eventDate.trim()) {
    lines.push(`Preferred Date: ${form.eventDate.trim()}`);
  }
  if (form.location.trim()) {
    lines.push(`Location: ${form.location.trim()}`);
  }
  if (form.notes.trim()) {
    lines.push(`Details: ${form.notes.trim()}`);
  }
  const text = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${whatsappDigits}?text=${text}`;
}

export function filterEnquiriesByStatus(
  enquiries: StudioEnquiry[],
  statusFilter: EnquiryStatus | 'All'
): StudioEnquiry[] {
  if (statusFilter === 'All') {
    return enquiries;
  }
  return enquiries.filter((item) => item.status === statusFilter);
}

export function isValidImageUpload(
  mimeType: string,
  sizeBytes: number,
  maxBytes = 3 * 1024 * 1024
): { valid: boolean; error?: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
  if (!allowed.includes(mimeType)) {
    return {
      valid: false,
      error: 'Please choose a JPG, PNG, WebP, or SVG image file.',
    };
  }
  if (sizeBytes <= 0 || sizeBytes > maxBytes) {
    return {
      valid: false,
      error: `Image size must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }
  return { valid: true };
}
