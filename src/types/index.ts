export interface MachineVideoItem {
  id: string;
  title: string;
  url: string;
  thumbnail?: string;
  description?: string;
}

export interface OtherPhotoItem {
  id: string;
  url: string;
  mediaType?: 'image' | 'video';
  caption?: string;
  description?: string;
}

export interface OtherVariableMachinesConfig {
  heading?: string;
  subtitle?: string;
  description?: string;
  photos?: OtherPhotoItem[];
  videos?: MachineVideoItem[];
}

export interface MachineCategory {
  slug: string;
  name: string;
  short: string;
  image: string;
  subcategories?: string[];
}

export interface Machine {
  slug: string;
  name: string;
  model: string;
  category: string;
  condition: 'New' | 'Used';
  available: boolean;
  capacity: string;
  capacityValue: number;
  price: number | null;
  power: string;
  dimensions: string;
  description: string;
  images: string[];
  videos?: MachineVideoItem[];
  specs: [string, string][];
  support: string;
}

export interface MachineMediaOverride {
  images?: string[];
  videos?: MachineVideoItem[];
  name?: string;
  model?: string;
  category?: string;
  condition?: 'New' | 'Used';
  available?: boolean;
  capacity?: string;
  price?: number | null;
  power?: string;
  dimensions?: string;
  description?: string;
  specs?: [string, string][];
  support?: string;
  homeStatus?: 'default' | 'pinned' | 'hidden';
}

export interface HeroSlideItem {
  img: string;
  badge: string;
  title: string;
  subtitle: string;
}

export interface HeroSlideOverride {
  img?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
}

export interface SiteImagesOverride {
  directorHeidelberg?: string;
  directorPortrait?: string;
  aboutShowcase?: string;
  logo?: string;
}

export interface MediaOverridesConfig {
  version: number;
  updatedAt: string;
  machines: Record<string, MachineMediaOverride>;
  heroSlides?: Record<number, HeroSlideOverride>;
  heroSlideList?: HeroSlideItem[];
  siteImages?: SiteImagesOverride;
  categories?: Record<string, string>;
  otherMachines?: OtherVariableMachinesConfig;
}

export interface ServiceItem {
  title: string;
  desc: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface TestimonialItem {
  name: string;
  role: string;
  company?: string;
  location: string;
  quote: string;
  rating: number;
}

export interface CompanyInfo {
  name: string;
  tagline: string;
  about: string;
  establishedYear: string;
  natureOfBusiness: string;
  contactPerson: string;
  contactDesignation: string;
  phone: string;
  phones: string[];
  whatsapp: string;
  whatsappSecondary: string;
  email: string;
  address: string;
  mapsUrl: string;
  hours: string;
  facebook: string;
}
