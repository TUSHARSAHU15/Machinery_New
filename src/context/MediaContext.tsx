import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  MACHINES as BASE_MACHINES,
  CATEGORIES as BASE_CATEGORIES,
  IMAGES,
} from '../data/machinery';
import {
  Machine,
  MachineCategory,
  MediaOverridesConfig,
  HeroSlideOverride,
  HeroSlideItem,
  SiteImagesOverride,
  OtherVariableMachinesConfig,
} from '../types';

export type { HeroSlideItem };

export const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  {
    img: IMAGES.heidelbergHero,
    badge: 'HEIDELBERG SPEEDMASTER · DIRECT IMPORT',
    title: 'Heidelberg Multi-Colour Offset Printing Machinery',
    subtitle:
      'Available to Import on Order: 28×40 (1-8 Colours), 20×29 (1-8 Colours), 19×26 (1-4 Colours) & Small Sizes (Autoprint & Sahil)',
  },
  {
    img: IMAGES.komoriHero,
    badge: 'KOMORI LITHRONE · DIRECT IMPORT FROM JAPAN',
    title: 'Komori Multi-Colour High-Speed Offset Presses',
    subtitle:
      'Available to Import on Order: Lithrone G37, 28/29 & 40 (4, 5, 6 & 8 Colours) with PQC-S Automation & Pre-Shipment Inspection',
  },
  {
    img: IMAGES.notebook,
    badge: 'Notebook Manufacturing',
    title: 'Stallion 3-in-1 Notebook Machines with German Heads',
    subtitle:
      'Also Supplying Proven Economical Solutions from Chetan & Harbhajan for Notebook Manufacturers',
  },
  {
    img: IMAGES.processing,
    badge: 'Authorized Dealership',
    title: 'Authorized Dealer in Nepal for Autoprint & Sahil',
    subtitle:
      'Official Printing & Allied Machinery Solutions with Factory-Backed Support and Genuine Spare Parts',
  },
  {
    img: IMAGES.cutting,
    badge: 'Post-Press & Bindery',
    title: 'Paper Cutting, Reel-to-Sheet, Slitting & Folding Machinery',
    subtitle:
      'Polar, Stahl, MBO, Shoei, Itoh & Nagai — Precision Tested Before Dispatch Across Nepal',
  },
];

export const DEFAULT_SITE_IMAGES: Required<SiteImagesOverride> = {
  directorHeidelberg: IMAGES.directorHeidelberg,
  directorPortrait: IMAGES.directorPortrait,
  aboutShowcase: IMAGES.hero,
  logo: '/assets/logo.png',
};

export const DEFAULT_OTHER_MACHINES: Required<OtherVariableMachinesConfig> = {
  heading: 'Discover More',
  subtitle:
    'Specialized bookbinding, lamination, rotary creasing, sewing, filing & packaging equipment sourced to your custom factory requirements',
  description:
    'Alongside our core offset printing presses, paper guillotines, and 3-in-1 notebook lines, Machinery Hub imports and supplies a wide range of variable finishing, converting, and binding machines across Nepal.\n\nWhether you run a commercial printing press, rigid box unit, stationery factory, or bookbinding workshop, we inspect, source, deliver, and install specialized machinery tailored to your exact paper GSM, size, and daily output targets.',
  photos: [
    {
      id: 'other-img-sewing',
      url: '/assets/machines/paper-sewing-machine.jpg',
      caption: 'Book & Notebook Thread Sewing Machine',
      description:
        'Heavy-duty motorized thread sewing machine for textbooks, hardcover ledgers, library volumes, and premium stitched registers with strong lock-stitch binding.',
    },
    {
      id: 'other-img-lamination',
      url: '/assets/machines/lamination-machine.jpg',
      caption: 'Thermal & Cold Film Lamination Machine',
      description:
        'Mirror-chrome heated roller lamination unit supporting gloss, matt, velvet, and metallic BOPP films for notebook covers, packaging cartons, and commercial prints.',
    },
    {
      id: 'other-img-creasing',
      url: '/assets/machines/rotary-creasing-machine.jpg',
      caption: 'Rotary Paper & Board Creasing Cutting Machine',
      description:
        'High-speed 4-bar rotary creaser and slitter engineered for clean creasing, scoring, and edge trimming of duplex board, kraft sheets, and corrugated cartons.',
    },
    {
      id: 'other-img-hardcase',
      url: '/assets/machines/hard-case-making-machine.jpg',
      caption: 'Semi-Automatic Hard Case Making Machine (Casemaker)',
      description:
        'Precision gluing, suction registration table, and 4-side edge turn-in system for rigid book covers, executive diaries, calendars, and box files.',
    },
    {
      id: 'other-img-filemaster',
      url: '/assets/machines/file-master-machine.jpg',
      caption: 'Motorized File Master Machine (Folder Maker)',
      description:
        'Multi-tool workstation combining spine creasing, tab punching, and flap cutting for high-volume office cobra files, box files, and document folders.',
    },
    {
      id: 'other-img-eyeleting',
      url: '/assets/machines/file-eyeleting-machine.jpg',
      caption: 'Automatic Dual-Hopper File Eyeleting Machine',
      description:
        'High-speed rotary sorting hopper with foot-pedal actuation for automatic punching and eyelet riveting on lever arch files, tags, and stationery binders.',
    },
  ],
  videos: [],
};

export const EMPTY_MEDIA_OVERRIDES: MediaOverridesConfig = {
  version: 1,
  updatedAt: '',
  machines: {},
  heroSlides: {},
  siteImages: {},
  categories: {},
  otherMachines: DEFAULT_OTHER_MACHINES,
};

const DRAFT_STORAGE_KEY = 'mh_media_overrides_draft';

interface MediaContextValue {
  machines: Machine[];
  featuredMachines: Machine[];
  categories: MachineCategory[];
  heroSlides: HeroSlideItem[];
  siteImages: Required<SiteImagesOverride>;
  otherMachines: Required<OtherVariableMachinesConfig>;
  overrides: MediaOverridesConfig;
  isLocalStudio: boolean;
  isLoading: boolean;
  hasBrowserDraft: boolean;
  refreshMedia: () => Promise<void>;
  applyOverrides: (next: MediaOverridesConfig, saveBrowserDraft?: boolean) => void;
  clearBrowserDraft: () => Promise<void>;
}

const MediaContext = createContext<MediaContextValue | null>(null);

export const MediaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [overrides, setOverrides] = useState<MediaOverridesConfig>(EMPTY_MEDIA_OVERRIDES);
  const [isLocalStudio, setIsLocalStudio] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasBrowserDraft, setHasBrowserDraft] = useState(false);

  const loadOverrides = useCallback(async () => {
    setIsLoading(true);
    try {
      let localActive = false;
      try {
        const pingRes = await fetch('/__admin_api/ping', { cache: 'no-store' });
        const contentType = pingRes.headers.get('content-type') || '';
        if (pingRes.ok && contentType.includes('application/json')) {
          const pingData = await pingRes.json();
          localActive = Boolean(pingData?.ok && pingData?.mode === 'local-studio');
        }
      } catch {
        localActive = false;
      }
      setIsLocalStudio(localActive);

      let fileConfig: MediaOverridesConfig = EMPTY_MEDIA_OVERRIDES;
      try {
        const res = await fetch(`/data/media-overrides.json?t=${Date.now()}`, { cache: 'no-store' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (data && typeof data === 'object') {
            fileConfig = {
              version: data.version || 1,
              updatedAt: data.updatedAt || '',
              machines: data.machines || {},
              heroSlides: data.heroSlides || {},
              ...(Array.isArray(data.heroSlideList) ? { heroSlideList: data.heroSlideList } : {}),
              siteImages: data.siteImages || {},
              categories: data.categories || {},
              otherMachines: data.otherMachines || DEFAULT_OTHER_MACHINES,
            };
          }
        }
      } catch {
        // Use empty defaults if config file unavailable
      }

      let finalConfig = fileConfig;
      try {
        const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (rawDraft && !localActive) {
          const parsedDraft = JSON.parse(rawDraft) as MediaOverridesConfig;
          if (parsedDraft && typeof parsedDraft === 'object') {
            finalConfig = parsedDraft;
            setHasBrowserDraft(true);
          }
        } else {
          setHasBrowserDraft(false);
        }
      } catch {
        setHasBrowserDraft(false);
      }

      setOverrides(finalConfig);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverrides();
  }, [loadOverrides]);

  const applyOverrides = useCallback((next: MediaOverridesConfig, saveBrowserDraft = false) => {
    setOverrides(next);
    if (saveBrowserDraft) {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
        setHasBrowserDraft(true);
      } catch {
        // Ignore storage quota errors
      }
    } else {
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setHasBrowserDraft(false);
      } catch {
        // Ignore
      }
    }
  }, []);

  const clearBrowserDraft = useCallback(async () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setHasBrowserDraft(false);
    await loadOverrides();
  }, [loadOverrides]);

  const machines = useMemo<Machine[]>(() => {
    return BASE_MACHINES.map((base) => {
      const override = overrides.machines?.[base.slug];
      if (!override) return base;
      return {
        ...base,
        ...(override.name !== undefined ? { name: override.name } : {}),
        ...(override.model !== undefined ? { model: override.model } : {}),
        ...(override.category !== undefined ? { category: override.category } : {}),
        ...(override.condition !== undefined ? { condition: override.condition } : {}),
        ...(override.available !== undefined ? { available: override.available } : {}),
        ...(override.capacity !== undefined ? { capacity: override.capacity } : {}),
        ...(override.price !== undefined ? { price: override.price } : {}),
        ...(override.power !== undefined ? { power: override.power } : {}),
        ...(override.dimensions !== undefined ? { dimensions: override.dimensions } : {}),
        ...(override.description !== undefined ? { description: override.description } : {}),
        ...(override.specs !== undefined ? { specs: override.specs } : {}),
        ...(override.support !== undefined ? { support: override.support } : {}),
        images:
          override.images && override.images.length > 0 ? override.images : base.images,
        videos: override.videos && override.videos.length > 0 ? override.videos : base.videos,
      };
    });
  }, [overrides]);

  const featuredMachines = useMemo<Machine[]>(() => {
    const pinned: Machine[] = [];
    const standard: Machine[] = [];
    for (const m of machines) {
      const status = overrides.machines?.[m.slug]?.homeStatus || 'default';
      if (status === 'hidden') continue;
      if (status === 'pinned') pinned.push(m);
      else standard.push(m);
    }
    return [...pinned, ...standard].slice(0, 8);
  }, [machines, overrides]);

  const categories = useMemo<MachineCategory[]>(() => {
    return BASE_CATEGORIES.map((cat) => {
      const customImage = overrides.categories?.[cat.slug];
      return customImage ? { ...cat, image: customImage } : cat;
    });
  }, [overrides]);

  const heroSlides = useMemo<HeroSlideItem[]>(() => {
    if (overrides.heroSlideList && overrides.heroSlideList.length > 0) {
      return overrides.heroSlideList;
    }
    return DEFAULT_HERO_SLIDES.map((slide, idx) => {
      const custom: HeroSlideOverride | undefined = overrides.heroSlides?.[idx];
      if (!custom) return slide;
      return {
        img: custom.img || slide.img,
        badge: custom.badge || slide.badge,
        title: custom.title || slide.title,
        subtitle: custom.subtitle || slide.subtitle,
      };
    });
  }, [overrides]);

  const siteImages = useMemo<Required<SiteImagesOverride>>(() => {
    return {
      directorHeidelberg:
        overrides.siteImages?.directorHeidelberg || DEFAULT_SITE_IMAGES.directorHeidelberg,
      directorPortrait:
        overrides.siteImages?.directorPortrait || DEFAULT_SITE_IMAGES.directorPortrait,
      aboutShowcase: overrides.siteImages?.aboutShowcase || DEFAULT_SITE_IMAGES.aboutShowcase,
      logo: overrides.siteImages?.logo || DEFAULT_SITE_IMAGES.logo,
    };
  }, [overrides]);

  const otherMachines = useMemo<Required<OtherVariableMachinesConfig>>(() => {
    const o = overrides.otherMachines;
    const rawHeading = o?.heading?.trim();
    const normalizedHeading =
      rawHeading &&
      rawHeading !== 'Other Variable Machines' &&
      rawHeading !== 'Other Enlisters'
        ? rawHeading
        : DEFAULT_OTHER_MACHINES.heading;
    return {
      heading: normalizedHeading,
      subtitle: o?.subtitle !== undefined ? o.subtitle : DEFAULT_OTHER_MACHINES.subtitle,
      description: o?.description ?? DEFAULT_OTHER_MACHINES.description,
      photos: o?.photos ?? DEFAULT_OTHER_MACHINES.photos,
      videos: o?.videos ?? DEFAULT_OTHER_MACHINES.videos,
    };
  }, [overrides]);

  const value = useMemo<MediaContextValue>(
    () => ({
      machines,
      featuredMachines,
      categories,
      heroSlides,
      siteImages,
      otherMachines,
      overrides,
      isLocalStudio,
      isLoading,
      hasBrowserDraft,
      refreshMedia: loadOverrides,
      applyOverrides,
      clearBrowserDraft,
    }),
    [
      machines,
      featuredMachines,
      categories,
      heroSlides,
      siteImages,
      otherMachines,
      overrides,
      isLocalStudio,
      isLoading,
      hasBrowserDraft,
      loadOverrides,
      applyOverrides,
      clearBrowserDraft,
    ]
  );

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
};

export function useMedia(): MediaContextValue {
  const ctx = useContext(MediaContext);
  if (!ctx) {
    throw new Error('useMedia must be used within a MediaProvider');
  }
  return ctx;
}
