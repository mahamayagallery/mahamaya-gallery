export type GalleryCategory =
  | 'All Stories'
  | 'Bridal & Couture'
  | 'Haldi & Mehndi'
  | 'Couples & Pre-Wedding'
  | 'Ritual Details';

export interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'All Stories'>;
  src: string;
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape';
  location: string;
  cameraSpec: string;
  featured?: boolean;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  src: string;
  galleryId: string;
}

export interface StudioFilm {
  id: string;
  youtubeId: string;
  title: string;
  couple: string;
  format: string;
  duration: string;
  thumbnail: string;
  location: string;
  description?: string;
}

export type EnquiryStatus = 'New' | 'Contacted' | 'Quoted' | 'Confirmed' | 'Archived';

export interface StudioEnquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: string;
  eventDate: string;
  location: string;
  notes: string;
  status: EnquiryStatus;
  adminNote: string;
  createdAt: string;
}

export interface StudioLogo {
  url: string | null;
  alt: string;
  updatedAt: string | null;
}

export type SocialPlatform = 'instagram' | 'youtube' | 'facebook' | 'whatsapp' | 'website';

export interface StudioSocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  enabled: boolean;
}

export interface StudioService {
  id: string;
  index: string;
  title: string;
  summary: string;
  deliverables: string;
}

export interface StudioSiteContent {
  brandName: string;
  tagline: string;
  heroKicker: string;
  heroHeadline: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  heroSlides: HeroSlide[];
  marqueeItems: string[];
  galleryKicker: string;
  galleryHeading: string;
  filmsKicker: string;
  filmsHeading: string;
  filmsPageHeading: string;
  filmsPageLead: string;
  aboutKicker: string;
  aboutHeadline: string;
  aboutLead: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  aboutImageSrc: string;
  aboutImageCaption: string;
  aboutImageTitle: string;
  studioBaseLabel: string;
  productionGearLabel: string;
  servicesKicker: string;
  servicesHeading: string;
  servicesSubheading: string;
  contactKicker: string;
  contactHeading: string;
  contactLead: string;
  addressLine: string;
  phones: string[];
  email: string;
  whatsappDigits: string;
  coordinatesLabel: string;
  mapDirectionsUrl: string;
  mapEmbedUrl: string;
  footerLocation: string;
}

export interface AiShootPlan {
  conceptTitle: string;
  goldenHourWindow: string;
  aestheticNotes: string;
  wardrobePalette: string[];
  signatureShots: string[];
  recommendedService: string;
}

export const STUDIO_CONTACT = {
  brandName: 'Mahamaya Studio',
  tagline: 'Photography is not just a skill; it is an art.',
  addressLine: 'Penthakata, Puri, Odisha 752003',
  phones: ['+91-9040138393', '+91-9583138393'],
  whatsappDigits: '919040138393',
  email: 'mahamayastudiopuri@gmail.com',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3753.807824935589!2d85.84985921486295!3d19.80574378667341!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a19c3607eb7ab93%3A0x1c67cf55be539bdf!2sMahamaya%20Studio%20Puri!5e0!3m2!1sen!2sin!4v1583930958625!5m2!1sen!2sin',
  mapDirectionsUrl:
    'https://www.google.com/maps/search/?api=1&query=Mahamaya+Studio+Penthakata+Puri+Odisha+752003',
  socials: {
    instagram: 'https://instagram.com/mahamayastudio?igshid=pihrk8gq7fkd',
    facebook: 'https://www.facebook.com/mahamayastudiosjsv/',
    youtube: 'https://www.youtube.com/channel/UCelC-AXj-3EdyCJdDZUAVIA',
    whatsapp: 'https://wa.me/919040138393',
  },
} as const;

export const DEFAULT_SOCIAL_LINKS: StudioSocialLink[] = [
  {
    id: 'social-instagram',
    platform: 'instagram',
    label: 'Instagram',
    handle: '@mahamayastudio',
    url: STUDIO_CONTACT.socials.instagram,
    enabled: true,
  },
  {
    id: 'social-youtube',
    platform: 'youtube',
    label: 'YouTube',
    handle: '4K Wedding Films',
    url: STUDIO_CONTACT.socials.youtube,
    enabled: true,
  },
  {
    id: 'social-facebook',
    platform: 'facebook',
    label: 'Facebook',
    handle: 'Mahamaya Studio Puri',
    url: STUDIO_CONTACT.socials.facebook,
    enabled: true,
  },
  {
    id: 'social-whatsapp',
    platform: 'whatsapp',
    label: 'WhatsApp',
    handle: '+91-9040138393',
    url: STUDIO_CONTACT.socials.whatsapp,
    enabled: true,
  },
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'hero-1',
    title: 'Kundan & Silk',
    subtitle: 'Bridal Jewelry Detail',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic11.jpg',
    galleryId: 'pic11',
  },
  {
    id: 'hero-2',
    title: 'Lanterns & Vows',
    subtitle: 'Evening Reception',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic8.jpg',
    galleryId: 'pic8',
  },
  {
    id: 'hero-3',
    title: 'Saffron & Hibiscus',
    subtitle: 'Morning Haldi Joy',
    category: 'Haldi & Mehndi',
    src: '/media/gallery/pic1.jpg',
    galleryId: 'pic1',
  },
  {
    id: 'hero-4',
    title: 'Turquoise Grace',
    subtitle: 'Sangeet Portrait',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic14.jpg',
    galleryId: 'pic14',
  },
  {
    id: 'hero-5',
    title: 'Ivory Sherwani',
    subtitle: 'Royal Groom Portrait',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic7.jpg',
    galleryId: 'pic7',
  },
];

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'All Stories',
  'Bridal & Couture',
  'Haldi & Mehndi',
  'Couples & Pre-Wedding',
  'Ritual Details',
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'pic9',
    title: 'Golden Tide at Dawn',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic9_lc.jpg',
    width: 736,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri Sea Beach, Odisha',
    cameraSpec: '85mm · f/2.0 · 1/1600s',
    featured: true,
  },
  {
    id: 'pic13',
    title: 'Circle of Blessings',
    category: 'Haldi & Mehndi',
    src: '/media/gallery/pic13_lc.jpg',
    width: 1024,
    height: 683,
    orientation: 'landscape',
    location: 'Puri Courtyard',
    cameraSpec: '24mm · f/2.8 · 1/250s',
    featured: true,
  },
  {
    id: 'pic11',
    title: 'Kundan & Sindoor Glow',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic11.jpg',
    width: 684,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri Bridal Suite',
    cameraSpec: '85mm · f/1.8 · 1/320s',
  },
  {
    id: 'pic1',
    title: 'Saffron Morning Smile',
    category: 'Haldi & Mehndi',
    src: '/media/gallery/pic1.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri, Odisha',
    cameraSpec: '85mm · f/1.8 · 1/500s',
  },
  {
    id: 'pic12',
    title: 'Henna & Frangipani Steps',
    category: 'Ritual Details',
    src: '/media/gallery/pic12.jpg',
    width: 1024,
    height: 683,
    orientation: 'landscape',
    location: 'Bridal Preparation',
    cameraSpec: '50mm · f/1.4 · 1/400s',
  },
  {
    id: 'pic17',
    title: 'Under the Fairy Curtain',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic17.jpg',
    width: 1024,
    height: 683,
    orientation: 'landscape',
    location: 'Bhubaneswar Lawns',
    cameraSpec: '50mm · f/1.8 · 1/200s',
  },
  {
    id: 'pic3',
    title: 'Crimson Banarasi Poise',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic3.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Heritage Verandah, Puri',
    cameraSpec: '85mm · f/1.8 · 1/250s',
  },
  {
    id: 'pic5',
    title: 'Marigold & Turmeric Laugh',
    category: 'Haldi & Mehndi',
    src: '/media/gallery/pic5.jpg',
    width: 1024,
    height: 683,
    orientation: 'landscape',
    location: 'Puri Beach Resort',
    cameraSpec: '35mm · f/2.0 · 1/640s',
  },
  {
    id: 'pic8',
    title: 'Lanterns & Sacred Promise',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic8.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Mandap Stage, Puri',
    cameraSpec: '50mm · f/1.8 · 1/200s',
  },
  {
    id: 'pic10',
    title: 'Starlight Red Lehenga',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic10.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Evening Lawns, Odisha',
    cameraSpec: '85mm · f/1.4 · 1/160s',
  },
  {
    id: 'pic15',
    title: 'Bonfire Night Whispers',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic15_lc.jpg',
    width: 1024,
    height: 683,
    orientation: 'landscape',
    location: 'Coastal Pines, Puri',
    cameraSpec: '35mm · f/1.8 · 1/125s',
  },
  {
    id: 'pic2',
    title: 'Jasmine Crown & Emerald Silk',
    category: 'Haldi & Mehndi',
    src: '/media/gallery/pic2.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri, Odisha',
    cameraSpec: '85mm · f/1.8 · 1/500s',
  },
  {
    id: 'pic4',
    title: 'Quiet Moment in Crimson',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic4.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Heritage Corridor',
    cameraSpec: '85mm · f/1.8 · 1/200s',
  },
  {
    id: 'pic6',
    title: 'Velvet Gold & Midnight Lights',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic6.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Reception Stage, Puri',
    cameraSpec: '50mm · f/1.8 · 1/160s',
  },
  {
    id: 'pic7',
    title: 'Groom in Ivory & Velvet',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic7.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri Suite',
    cameraSpec: '50mm · f/2.0 · 1/160s',
  },
  {
    id: 'pic14',
    title: 'Sangeet Teal & Gold',
    category: 'Bridal & Couture',
    src: '/media/gallery/pic14.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Puri, Odisha',
    cameraSpec: '85mm · f/2.0 · 1/250s',
  },
  {
    id: 'pic16',
    title: 'Color Smoke Silhouette',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic16_lc.jpg',
    width: 1024,
    height: 601,
    orientation: 'landscape',
    location: 'Twilight Pre-Wedding',
    cameraSpec: '50mm · f/2.2 · 1/320s',
  },
  {
    id: 'pic18',
    title: 'Golden Bokeh & Turban',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic18.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Wedding Night, Puri',
    cameraSpec: '85mm · f/1.8 · 1/200s',
  },
  {
    id: 'pic19',
    title: 'Warm Timber & Edison Glow',
    category: 'Couples & Pre-Wedding',
    src: '/media/gallery/pic19.jpg',
    width: 683,
    height: 1024,
    orientation: 'portrait',
    location: 'Studio Set, Puri',
    cameraSpec: '50mm · f/1.8 · 1/160s',
  },
];

export const STUDIO_FILMS: StudioFilm[] = [
  {
    id: 'film-1',
    youtubeId: '_Ddznk_oZTg',
    title: 'Padmaja Weds Balram',
    couple: 'Padmaja & Balram',
    format: '4K Wedding Cinema',
    duration: '04:18',
    thumbnail: '/media/videos/_Ddznk_oZTg.jpg',
    location: 'Puri, Odisha',
    description:
      'A luminous multi-day Puri celebration graded in warm archival tones with live mandap vows and reception music.',
  },
  {
    id: 'film-2',
    youtubeId: 'KrdN_86rkrQ',
    title: 'Anil Weds Deeptoshee — Wedding Teaser',
    couple: 'Anil & Deeptoshee',
    format: 'Cinematic Teaser',
    duration: '02:45',
    thumbnail: '/media/videos/KrdN_86rkrQ.jpg',
    location: 'Odisha',
    description:
      'Fast-cut editorial teaser blending morning Haldi joy, bridal reveals, and atmospheric gimbal sequences.',
  },
  {
    id: 'film-3',
    youtubeId: 'dc01m7QEUv0',
    title: 'Ring Ceremony of Brim & Sambit',
    couple: 'Brim & Sambit',
    format: 'Engagement Film',
    duration: '03:52',
    thumbnail: '/media/videos/dc01m7QEUv0.jpg',
    location: 'Puri, Odisha',
    description:
      'Intimate engagement film capturing family blessings, candid smiles, and evening stage portraits.',
  },
  {
    id: 'film-4',
    youtubeId: 'YCwFbtu21gM',
    title: 'Padmaja & Balram — Ring Ceremony Teaser',
    couple: 'Padmaja & Balram',
    format: '4K Highlight Reel',
    duration: '02:14',
    thumbnail: '/media/videos/YCwFbtu21gM.jpg',
    location: 'Puri, Odisha',
    description:
      'Crisp 4K highlight edit featuring ring exchange frames and warm twilight reception lighting.',
  },
  {
    id: 'film-5',
    youtubeId: 'eZUtIpqJJc8',
    title: "Valentine's Special — Nikhil & Priya",
    couple: 'Nikhil & Priya',
    format: 'Pre-Wedding Story',
    duration: '03:10',
    thumbnail: '/media/videos/eZUtIpqJJc8.jpg',
    location: 'Coastal Odisha',
    description:
      'Golden-hour coastal pre-wedding motion portrait along Bay of Bengal sands and palm groves.',
  },
  {
    id: 'film-6',
    youtubeId: 'K3pVtpwYek4',
    title: 'Mahamaya Signature Wedding Showcase',
    couple: 'Studio Anthology',
    format: 'Full-Frame Showreel',
    duration: '03:35',
    thumbnail: '/media/gallery/pic17.jpg',
    location: 'Penthakata, Puri',
    description:
      'Curated montage of Mahamaya Studio’s signature 4K wedding cinematography across Odisha.',
  },
];

export const STUDIO_SERVICES: StudioService[] = [
  {
    id: 'wedding-candid',
    index: '01',
    title: 'Indian Wedding & Candid Photography',
    summary:
      'Dedicated teams of traditional and candid wedding photographers capturing every ritual, emotion, and unscripted smile across multi-day celebrations.',
    deliverables: 'Full-frame RAW capture · Curated heirloom albums · Online gallery',
  },
  {
    id: 'wedding-cinema',
    index: '02',
    title: '4K Wedding Cinematography & Teasers',
    summary:
      'Dedicated wedding cinematographers crafting 4K highlight films, ring ceremony teasers, and timeless storytelling with stabilized gimbal motion.',
    deliverables: '4K cinema edit · Wedding teaser · Master archival transfer',
  },
  {
    id: 'prewedding-coastal',
    index: '03',
    title: 'Pre-Wedding & Coastal Shoots',
    summary:
      'Golden-hour sunrise portraits along Puri Sea Beach, heritage architecture backdrops, and custom-timed couple storytelling sessions.',
    deliverables: 'Custom location scouting · Guided styling · Fine-art retouching',
  },
  {
    id: 'portfolios-fashion',
    index: '04',
    title: 'Portfolios, Bridal & Fashion',
    summary:
      'Editorial studio and on-location portrait sessions tailored to your wardrobe, makeup, and lighting mood.',
    deliverables: 'Studio lighting setup · High-end retouching · Print-ready masters',
  },
  {
    id: 'events-corporate',
    index: '05',
    title: 'Corporate, Private & Cultural Events',
    summary:
      'Full photographic and digital video coverage for private gatherings, government functions, conferences, and milestone celebrations.',
    deliverables: 'Multi-camera coverage · Rapid press selects · Event highlight film',
  },
  {
    id: 'commercial-interior',
    index: '06',
    title: 'Interior, Exterior & Product Photography',
    summary:
      'Precision architectural, hospitality, and commercial product photography tailored for layout and print/digital campaigns.',
    deliverables: 'Color-calibrated plates · Graphic layout prep · High-res licensing',
  },
];

export const STUDIO_STORY = {
  headline: 'More than a portrait studio — a window to your story.',
  lead: 'Established in Penthakata, Puri, Odisha, Mahamaya Studio brought a fresh visual standard to Indian wedding photography and 4K cinematography.',
  paragraphs: [
    'We are a dedicated collective of Indian wedding photographers, candid storytellers, and cinematographers driven by the conviction that photography is not merely a skill — it is an enduring art.',
    'From sunrise coastal pre-weddings on the Bay of Bengal to luminous multi-day wedding ceremonies, corporate gatherings, and bespoke studio portfolios, our full-frame and 4K camera teams shape fleeting moments into living heirlooms.',
  ],
};

export const DEFAULT_SITE_CONTENT: StudioSiteContent = {
  brandName: STUDIO_CONTACT.brandName,
  tagline: STUDIO_CONTACT.tagline,
  heroKicker: 'Penthakata, Puri · Odisha',
  heroHeadline: 'Stories Shaped in Light, Motion & Sacred Color.',
  heroDescription:
    'Mahamaya Studio captures Indian weddings, coastal pre-weddings, and timeless portraits with full-frame artistry and 4K cinematography from Puri to destinations across India.',
  heroPrimaryCtaLabel: 'Explore Portfolio',
  heroSecondaryCtaLabel: 'Watch Wedding Films',
  heroSlides: HERO_SLIDES,
  marqueeItems: [
    'Indian Wedding Photography',
    '4K Wedding Cinematography',
    'Puri Coastal Pre-Weddings',
    'Candid Storytelling',
    'Bridal Couture Portraits',
    'Corporate & Cultural Events',
  ],
  galleryKicker: 'Selected Photography',
  galleryHeading: 'Moments Captured Across Odisha & Beyond',
  filmsKicker: '4K Cinematography & Showreels',
  filmsHeading: 'Wedding Films Crafted to Be Relived',
  filmsPageHeading: 'Mahamaya 4K Wedding Films & Showreels',
  filmsPageLead:
    'Explore full-frame 4K wedding highlights, ring ceremony teasers, and coastal pre-wedding stories produced by our Puri cinema unit.',
  aboutKicker: 'About Mahamaya Studio',
  aboutHeadline: STUDIO_STORY.headline,
  aboutLead: STUDIO_STORY.lead,
  aboutParagraph1: STUDIO_STORY.paragraphs[0],
  aboutParagraph2: STUDIO_STORY.paragraphs[1],
  aboutImageSrc: '/media/gallery/pic9_lc.jpg',
  aboutImageCaption: 'Puri Sea Beach · Sunrise Pre-Wedding',
  aboutImageTitle: 'Golden Tide at Dawn',
  studioBaseLabel: 'Penthakata, Puri, Odisha',
  productionGearLabel: '4K Cinema & Full-Frame Systems',
  servicesKicker: 'Craft & Services',
  servicesHeading: 'Tailored Photography & Film Production',
  servicesSubheading:
    'Select any discipline below to pre-fill a custom session inquiry for your celebration or commercial shoot.',
  contactKicker: 'Visit or Reach Out',
  contactHeading: 'Reserve Your Dates in Puri & Beyond',
  contactLead:
    'Whether you are planning an intimate coastal pre-wedding or a multi-day celebration, connect directly with our studio team in Penthakata, Puri.',
  addressLine: STUDIO_CONTACT.addressLine,
  phones: [...STUDIO_CONTACT.phones],
  email: STUDIO_CONTACT.email,
  whatsappDigits: STUDIO_CONTACT.whatsappDigits,
  coordinatesLabel: '19.8057° N, 85.8498° E · Studio Showroom',
  mapDirectionsUrl: STUDIO_CONTACT.mapDirectionsUrl,
  mapEmbedUrl: STUDIO_CONTACT.mapEmbedUrl,
  footerLocation: 'Puri, Odisha',
};
