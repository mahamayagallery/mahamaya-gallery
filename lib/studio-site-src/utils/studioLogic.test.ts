import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SOCIAL_LINKS,
  GALLERY_ITEMS,
  STUDIO_FILMS,
  StudioEnquiry,
} from '../data/studioContent';
import {
  buildWhatsAppInquiryUrl,
  extractYoutubeVideoId,
  filterEnquiriesByStatus,
  filterFilmsByFormat,
  filterGalleryItems,
  getDrawerGalleryItems,
  getEnabledSocialLinks,
  getWrappedIndex,
  isValidExternalUrl,
  isValidImageUpload,
  validateBookingForm,
} from './studioLogic';

test('filterGalleryItems returns all items for All Stories and filters cleanly by category', () => {
  const all = filterGalleryItems(GALLERY_ITEMS, 'All Stories');
  assert.equal(all.length, GALLERY_ITEMS.length);

  const haldi = filterGalleryItems(GALLERY_ITEMS, 'Haldi & Mehndi');
  assert.ok(haldi.length > 0);
  assert.ok(haldi.every((item) => item.category === 'Haldi & Mehndi'));
});

test('getDrawerGalleryItems collapses gallery to compact preview and expands cleanly', () => {
  const collapsed = getDrawerGalleryItems(GALLERY_ITEMS, false, 4);
  assert.equal(collapsed.visibleItems.length, 4);
  assert.equal(collapsed.hiddenCount, GALLERY_ITEMS.length - 4);
  assert.equal(collapsed.hasMore, true);

  const expanded = getDrawerGalleryItems(GALLERY_ITEMS, true, 4);
  assert.equal(expanded.visibleItems.length, GALLERY_ITEMS.length);
  assert.equal(expanded.hiddenCount, 0);
  assert.equal(expanded.hasMore, true);

  const smallCategory = GALLERY_ITEMS.slice(0, 2);
  const smallCollapsed = getDrawerGalleryItems(smallCategory, false, 4);
  assert.equal(smallCollapsed.visibleItems.length, 2);
  assert.equal(smallCollapsed.hiddenCount, 0);
  assert.equal(smallCollapsed.hasMore, false);
});

test('extractYoutubeVideoId extracts 11-char IDs from URLs and raw IDs', () => {
  assert.equal(extractYoutubeVideoId('_Ddznk_oZTg'), '_Ddznk_oZTg');
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/watch?v=KrdN_86rkrQ&t=5s'), 'KrdN_86rkrQ');
  assert.equal(extractYoutubeVideoId('https://youtu.be/dc01m7QEUv0'), 'dc01m7QEUv0');
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/shorts/YCwFbtu21gM'), 'YCwFbtu21gM');
  assert.equal(extractYoutubeVideoId('https://www.youtube.com/embed/eZUtIpqJJc8'), 'eZUtIpqJJc8');
});

test('filterFilmsByFormat filters cleanly by film format', () => {
  assert.equal(filterFilmsByFormat(STUDIO_FILMS, 'All Films').length, STUDIO_FILMS.length);
  const teasers = filterFilmsByFormat(STUDIO_FILMS, 'Cinematic Teaser');
  assert.equal(teasers.length, 1);
  assert.equal(teasers[0].id, 'film-2');
});

test('getEnabledSocialLinks filters disabled or invalid URLs', () => {
  assert.equal(isValidExternalUrl('https://instagram.com/mahamayastudio'), true);
  assert.equal(isValidExternalUrl('javascript:alert(1)'), false);

  const links = getEnabledSocialLinks([
    ...DEFAULT_SOCIAL_LINKS,
    {
      id: 'bad',
      platform: 'website',
      label: 'Disabled',
      handle: '',
      url: 'https://example.com',
      enabled: false,
    },
    {
      id: 'empty',
      platform: 'website',
      label: 'Empty',
      handle: '',
      url: '',
      enabled: true,
    },
  ]);
  assert.equal(links.length, DEFAULT_SOCIAL_LINKS.length);
});

test('getWrappedIndex wraps seamlessly in both directions', () => {
  assert.equal(getWrappedIndex(0, 5, 'prev'), 4);
  assert.equal(getWrappedIndex(4, 5, 'next'), 0);
  assert.equal(getWrappedIndex(2, 5, 'next'), 3);
  assert.equal(getWrappedIndex(0, 0, 'next'), -1);
});

test('validateBookingForm rejects empty required fields and accepts valid input', () => {
  const emptyErrors = validateBookingForm({
    name: '',
    phone: '123',
    email: 'bad-email',
    service: '',
    eventDate: '',
    location: '',
    notes: '',
  });
  assert.ok(emptyErrors.name);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.service);

  const validErrors = validateBookingForm({
    name: 'Ananya Das',
    phone: '+91 9040138393',
    email: 'ananya@example.com',
    service: 'Indian Wedding & Candid Photography',
    eventDate: '2026-12-10',
    location: 'Puri',
    notes: 'Two-day coastal celebration',
  });
  assert.deepEqual(validErrors, {});
});

test('buildWhatsAppInquiryUrl encodes message with studio digits and fields', () => {
  const url = buildWhatsAppInquiryUrl('919040138393', {
    name: 'Rohan Mohanty',
    phone: '9876543210',
    email: '',
    service: '4K Wedding Cinematography & Teasers',
    eventDate: '2026-11-28',
    location: 'Puri Sea Beach',
    notes: 'Sunset shoot',
  });
  assert.ok(url.startsWith('https://wa.me/919040138393?text='));
  assert.ok(url.includes('Rohan%20Mohanty'));
  assert.ok(url.includes('Sunset%20shoot'));
});

test('filterEnquiriesByStatus filters accurately by status or All', () => {
  const sample: StudioEnquiry[] = [
    {
      id: '1',
      name: 'A',
      phone: '9040138393',
      email: '',
      service: 'Wedding',
      eventDate: '',
      location: 'Puri',
      notes: '',
      status: 'New',
      adminNote: '',
      createdAt: '2026-11-15T10:00:00Z',
    },
    {
      id: '2',
      name: 'B',
      phone: '9583138393',
      email: '',
      service: 'Cinema',
      eventDate: '',
      location: 'Konark',
      notes: '',
      status: 'Confirmed',
      adminNote: 'Booked',
      createdAt: '2026-11-14T10:00:00Z',
    },
  ];
  assert.equal(filterEnquiriesByStatus(sample, 'All').length, 2);
  assert.equal(filterEnquiriesByStatus(sample, 'Confirmed').length, 1);
  assert.equal(filterEnquiriesByStatus(sample, 'Confirmed')[0].id, '2');
});

test('isValidImageUpload validates mime types and byte caps', () => {
  assert.equal(isValidImageUpload('image/jpeg', 1024 * 500).valid, true);
  assert.equal(isValidImageUpload('image/svg+xml', 2048).valid, true);
  assert.equal(isValidImageUpload('application/pdf', 1024).valid, false);
  assert.equal(isValidImageUpload('image/png', 10 * 1024 * 1024).valid, false);
});
