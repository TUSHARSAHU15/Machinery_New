import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  LogOut,
  Save,
  Upload,
  Image as ImageIcon,
  Video,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Star,
  RotateCcw,
  ExternalLink,
  Search,
  Settings,
  Download,
  UploadCloud,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  SlidersHorizontal,
  Film,
  X,
  RefreshCw,
  FileText,
  Layers,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  MACHINES as BASE_MACHINES,
  CATEGORIES as BASE_CATEGORIES,
} from '../data/machinery';
import {
  DEFAULT_HERO_SLIDES,
  DEFAULT_OTHER_MACHINES,
  DEFAULT_SITE_IMAGES,
  useMedia,
} from '../context/MediaContext';
import {
  HeroSlideItem,
  MachineMediaOverride,
  MachineVideoItem,
  MediaOverridesConfig,
  OtherPhotoItem,
  OtherVariableMachinesConfig,
  SiteImagesOverride,
} from '../types';
import {
  buildSafeUploadPath,
  isVideoMedia,
  parseVideoSource,
  publishOverridesToGitHub,
  StagedUploadFile,
} from '../utils/mediaHelpers';

const SESSION_KEY = 'mh_admin_unlocked';
const ID_STORAGE_KEY = 'mh_admin_id';
const PIN_STORAGE_KEY = 'mh_admin_pin';
const GH_SETTINGS_KEY = 'mh_admin_github_settings';

interface GitHubSettings {
  owner: string;
  repo: string;
  branch: string;
  token: string;
}

const DEFAULT_GH_SETTINGS: GitHubSettings = {
  owner: 'TUSHARSAHU15',
  repo: 'Machinery_New',
  branch: 'main',
  token: '',
};

export const AdminPage: React.FC = () => {
  const {
    overrides,
    isLocalStudio,
    hasBrowserDraft,
    applyOverrides,
    refreshMedia,
    clearBrowserDraft,
  } = useMedia();

  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [adminIdInput, setAdminIdInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);

  // Admin Workspace State
  const [activeTab, setActiveTab] = useState<'machines' | 'banners' | 'other'>('machines');
  const [draft, setDraft] = useState<MediaOverridesConfig>(overrides);
  const [stagedFiles, setStagedFiles] = useState<Record<string, StagedUploadFile>>({});
  const [selectedSlug, setSelectedSlug] = useState<string>(BASE_MACHINES[0]?.slug || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [quickFilter, setQuickFilter] = useState<'all' | 'videos' | 'edited'>('all');

  // Add Media Form State
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newOtherPhotoUrl, setNewOtherPhotoUrl] = useState('');
  const [newOtherVideoTitle, setNewOtherVideoTitle] = useState('');
  const [newOtherVideoUrl, setNewOtherVideoUrl] = useState('');
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [publishProgress, setPublishProgress] = useState<string | null>(null);

  // Settings Modal State
  const [showSettings, setShowSettings] = useState(false);
  const [newAdminIdValue, setNewAdminIdValue] = useState('');
  const [newPinValue, setNewPinValue] = useState('');
  const [ghSettings, setGhSettings] = useState<GitHubSettings>(() => {
    try {
      const saved = localStorage.getItem(GH_SETTINGS_KEY);
      return saved ? { ...DEFAULT_GH_SETTINGS, ...JSON.parse(saved) } : DEFAULT_GH_SETTINGS;
    } catch {
      return DEFAULT_GH_SETTINGS;
    }
  });

  // Sync draft when overrides finish loading initially
  useEffect(() => {
    setDraft(overrides);
  }, [overrides]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(overrides),
    [draft, overrides]
  );

  const getActiveAdminId = (): string => {
    try {
      return localStorage.getItem(ID_STORAGE_KEY) || import.meta.env.VITE_ADMIN_ID || 'machineryhub';
    } catch {
      return import.meta.env.VITE_ADMIN_ID || 'machineryhub';
    }
  };

  const getActivePin = (): string => {
    try {
      return localStorage.getItem(PIN_STORAGE_KEY) || import.meta.env.VITE_ADMIN_PIN || 'admin@2026';
    } catch {
      return import.meta.env.VITE_ADMIN_PIN || 'admin@2026';
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredId = adminIdInput.trim().toLowerCase();
    const expectedId = getActiveAdminId().trim().toLowerCase();
    const enteredPass = pinInput.trim();
    const expectedPass = getActivePin();

    if (enteredId === expectedId && enteredPass === expectedPass) {
      sessionStorage.setItem(SESSION_KEY, '1');
      setIsAuthenticated(true);
      setAdminIdInput('');
      setPinInput('');
      toast.success('Welcome to Machinery Hub Media Admin');
    } else {
      toast.error('Invalid Admin ID or Password. Please try again.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
    toast.info('Admin session locked');
  };

  // Resolve current machine data (merged with draft)
  const getMachineImages = (slug: string): string[] => {
    const custom = draft.machines?.[slug]?.images;
    if (custom && custom.length > 0) return custom;
    return BASE_MACHINES.find((m) => m.slug === slug)?.images || [];
  };

  const getMachineVideos = (slug: string): MachineVideoItem[] => {
    return draft.machines?.[slug]?.videos || [];
  };

  const isMachineCustomized = (slug: string): boolean => {
    const m = draft.machines?.[slug];
    return Boolean(m && Object.keys(m).length > 0);
  };

  const getResolvedField = <K extends keyof MachineMediaOverride>(
    slug: string,
    key: K
  ) => {
    const overrideVal = draft.machines?.[slug]?.[key];
    if (overrideVal !== undefined) return overrideVal;
    const base = BASE_MACHINES.find((m) => m.slug === slug);
    return base ? (base as any)[key] : undefined;
  };

  const updateMachineFields = (slug: string, patch: Partial<MachineMediaOverride>) => {
    setDraft((prev) => ({
      ...prev,
      machines: {
        ...prev.machines,
        [slug]: {
          ...(prev.machines?.[slug] || {}),
          ...patch,
        },
      },
    }));
  };

  const getMachineSpecs = (slug: string): [string, string][] => {
    const custom = draft.machines?.[slug]?.specs;
    if (custom !== undefined) return custom;
    return BASE_MACHINES.find((m) => m.slug === slug)?.specs || [];
  };

  const updateMachineSpec = (
    slug: string,
    index: number,
    col: 0 | 1,
    val: string
  ) => {
    const current = getMachineSpecs(slug).map((row) => [...row] as [string, string]);
    if (!current[index]) return;
    current[index][col] = val;
    updateMachineFields(slug, { specs: current });
  };

  const addMachineSpecRow = (slug: string) => {
    const current = getMachineSpecs(slug).map((row) => [...row] as [string, string]);
    updateMachineFields(slug, { specs: [...current, ['', '']] });
  };

  const moveMachineSpecRow = (slug: string, index: number, dir: -1 | 1) => {
    const current = getMachineSpecs(slug).map((row) => [...row] as [string, string]);
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateMachineFields(slug, { specs: current });
  };

  const removeMachineSpecRow = (slug: string, index: number) => {
    const current = getMachineSpecs(slug).filter((_, i) => i !== index);
    updateMachineFields(slug, { specs: current });
  };

  const updateMachineImages = (slug: string, nextImages: string[]) => {
    setDraft((prev) => {
      const prevEntry = prev.machines?.[slug] || {};
      return {
        ...prev,
        machines: {
          ...prev.machines,
          [slug]: {
            ...prevEntry,
            images: nextImages,
          },
        },
      };
    });
  };

  const updateMachineVideos = (slug: string, nextVideos: MachineVideoItem[]) => {
    setDraft((prev) => {
      const prevEntry = prev.machines?.[slug] || {};
      return {
        ...prev,
        machines: {
          ...prev.machines,
          [slug]: {
            ...prevEntry,
            videos: nextVideos,
          },
        },
      };
    });
  };

  // Generic Upload Handler (Local Studio -> real disk file; Live Mode -> staged File + preview URL)
  const handleFileUpload = async (
    file: File,
    folder: 'images' | 'videos'
  ): Promise<string | null> => {
    if (isLocalStudio) {
      const res = await fetch('/__admin_api/upload', {
        method: 'POST',
        headers: {
          'x-filename': encodeURIComponent(file.name),
          'x-folder': folder,
        },
        body: file,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Local upload failed');
      }
      return data.url as string;
    }

    // Live browser mode: check GitHub single-file API practical limit (~25MB)
    if (file.size > 24 * 1024 * 1024) {
      toast.warning(
        'File is over 24 MB. GitHub direct publish supports up to 24 MB per file; for large videos, paste a YouTube or Vimeo link instead.'
      );
      return null;
    }

    const previewUrl = URL.createObjectURL(file);
    const publicUrl = buildSafeUploadPath(file.name, folder);
    setStagedFiles((prev) => ({
      ...prev,
      [previewUrl]: { file, previewUrl, publicUrl },
    }));
    return previewUrl;
  };

  const handleAddPhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !selectedSlug) return;
    setUploadingSlot('add-photo');
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image file.`);
          continue;
        }
        const url = await handleFileUpload(file, 'images');
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        const current = getMachineImages(selectedSlug);
        updateMachineImages(selectedSlug, [...current, ...uploadedUrls]);
        toast.success(
          `Added ${uploadedUrls.length} ${uploadedUrls.length === 1 ? 'photo' : 'photos'}`
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Image upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleReplacePhotoFile = async (index: number, file: File | null) => {
    if (!file || !selectedSlug) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    setUploadingSlot(`replace-${index}`);
    try {
      const url = await handleFileUpload(file, 'images');
      if (url) {
        const current = [...getMachineImages(selectedSlug)];
        current[index] = url;
        updateMachineImages(selectedSlug, current);
        toast.success('Photo replaced');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to replace photo');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddPhotoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPhotoUrl.trim();
    if (!trimmed || !selectedSlug) return;
    const current = getMachineImages(selectedSlug);
    updateMachineImages(selectedSlug, [...current, trimmed]);
    setNewPhotoUrl('');
    toast.success('Image URL added to gallery');
  };

  const movePhoto = (index: number, dir: -1 | 1) => {
    const current = [...getMachineImages(selectedSlug)];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateMachineImages(selectedSlug, current);
  };

  const setAsCoverPhoto = (index: number) => {
    if (index === 0) return;
    const current = [...getMachineImages(selectedSlug)];
    const [picked] = current.splice(index, 1);
    updateMachineImages(selectedSlug, [picked, ...current]);
    toast.success('Updated primary cover photo');
  };

  const removePhoto = (index: number) => {
    const current = getMachineImages(selectedSlug);
    if (current.length <= 1) {
      toast.error('Each machine needs at least 1 photo. Replace or add another first.');
      return;
    }
    const next = current.filter((_, i) => i !== index);
    updateMachineImages(selectedSlug, next);
    toast.info('Photo removed');
  };

  const handleAddVideoFile = async (file: File | null) => {
    if (!file || !selectedSlug) return;
    if (!file.type.startsWith('video/')) {
      toast.error('Please choose a video file (.mp4, .webm, .mov).');
      return;
    }
    setUploadingSlot('add-video');
    try {
      const url = await handleFileUpload(file, 'videos');
      if (url) {
        const current = getMachineVideos(selectedSlug);
        const autoTitle =
          newVideoTitle.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        updateMachineVideos(selectedSlug, [
          ...current,
          { id: `vid-${Date.now()}`, title: autoTitle, url },
        ]);
        setNewVideoTitle('');
        toast.success('Video uploaded and attached to machine');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Video upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = newVideoUrl.trim();
    if (!url || !selectedSlug) return;
    const title =
      newVideoTitle.trim() || `${selectedMachine?.name || 'Machine'} Working Video`;
    const current = getMachineVideos(selectedSlug);
    updateMachineVideos(selectedSlug, [
      ...current,
      { id: `vid-${Date.now()}`, title, url },
    ]);
    setNewVideoTitle('');
    setNewVideoUrl('');
    toast.success('Video link added');
  };

  const updateVideoTitle = (videoId: string, title: string) => {
    const current = getMachineVideos(selectedSlug);
    updateMachineVideos(
      selectedSlug,
      current.map((v) => (v.id === videoId ? { ...v, title } : v))
    );
  };

  const moveVideo = (index: number, dir: -1 | 1) => {
    const current = [...getMachineVideos(selectedSlug)];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateMachineVideos(selectedSlug, current);
  };

  const removeVideo = (videoId: string) => {
    const current = getMachineVideos(selectedSlug);
    updateMachineVideos(
      selectedSlug,
      current.filter((v) => v.id !== videoId)
    );
    toast.info('Video removed');
  };

  const resetMachineToDefaults = (slug: string) => {
    setDraft((prev) => {
      const nextMachines = { ...prev.machines };
      delete nextMachines[slug];
      return { ...prev, machines: nextMachines };
    });
    toast.info('Machine reset to default photos (zero videos)');
  };

  // Hero Slider, Site Photos & Category helpers
  const getDraftHeroSlides = (): HeroSlideItem[] => {
    if (draft.heroSlideList && draft.heroSlideList.length > 0) {
      return draft.heroSlideList;
    }
    return DEFAULT_HERO_SLIDES.map((s, idx) => ({
      img: draft.heroSlides?.[idx]?.img || s.img,
      badge: draft.heroSlides?.[idx]?.badge || s.badge,
      title: draft.heroSlides?.[idx]?.title || s.title,
      subtitle: draft.heroSlides?.[idx]?.subtitle || s.subtitle,
    }));
  };

  const setDraftHeroList = (nextList: HeroSlideItem[]) => {
    setDraft((prev) => ({
      ...prev,
      heroSlideList: nextList,
      heroSlides: {},
    }));
  };

  const updateHeroSlide = (slideIndex: number, patch: Partial<HeroSlideItem>) => {
    const list = [...getDraftHeroSlides()];
    if (!list[slideIndex]) return;
    list[slideIndex] = { ...list[slideIndex], ...patch };
    setDraftHeroList(list);
  };

  const handleHeroImageUpload = async (slideIndex: number, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    setUploadingSlot(`hero-${slideIndex}`);
    try {
      const url = await handleFileUpload(file, 'images');
      if (url) {
        updateHeroSlide(slideIndex, { img: url });
        toast.success(`Home Slide #${slideIndex + 1} photo updated`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddHeroSlide = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    setUploadingSlot('hero-add');
    try {
      const url = await handleFileUpload(file, 'images');
      if (url) {
        const list = getDraftHeroSlides();
        setDraftHeroList([
          ...list,
          {
            img: url,
            badge: 'MACHINERY HUB · DIRECT IMPORT',
            title: 'Quality Printing & Paper Industry Machinery',
            subtitle: 'Pre-inspected machinery delivered & installed across Nepal',
          },
        ]);
        toast.success('Added new Home Screen slide');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const moveHeroSlide = (index: number, dir: -1 | 1) => {
    const list = [...getDraftHeroSlides()];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    setDraftHeroList(list);
  };

  const removeHeroSlide = (index: number) => {
    const list = getDraftHeroSlides();
    if (list.length <= 1) {
      toast.error('Home screen slider requires at least 1 slide.');
      return;
    }
    setDraftHeroList(list.filter((_, i) => i !== index));
    toast.info('Home Screen slide removed');
  };

  const resetAllHeroSlides = () => {
    setDraft((prev) => {
      const next = { ...prev, heroSlides: {} };
      delete next.heroSlideList;
      return next;
    });
    toast.info('Home Screen slides reset to defaults');
  };

  const updateSiteImage = (key: keyof SiteImagesOverride, url: string) => {
    setDraft((prev) => ({
      ...prev,
      siteImages: {
        ...prev.siteImages,
        [key]: url,
      },
    }));
  };

  const resetSiteImage = (key: keyof SiteImagesOverride) => {
    setDraft((prev) => {
      const nextSite = { ...(prev.siteImages || {}) };
      delete nextSite[key];
      return { ...prev, siteImages: nextSite };
    });
    toast.info('Photo reset to original default');
  };

  const handleSiteImageUpload = async (
    key: keyof SiteImagesOverride,
    file: File | null
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    setUploadingSlot(`site-${key}`);
    try {
      const url = await handleFileUpload(file, 'images');
      if (url) {
        updateSiteImage(key, url);
        toast.success('Site photo updated');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleCategoryImageUpload = async (catSlug: string, file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      return;
    }
    setUploadingSlot(`cat-${catSlug}`);
    try {
      const url = await handleFileUpload(file, 'images');
      if (url) {
        setDraft((prev) => ({
          ...prev,
          categories: {
            ...prev.categories,
            [catSlug]: url,
          },
        }));
        toast.success('Category cover image updated');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  // Discover More page helpers
  const getDraftOther = (): Required<OtherVariableMachinesConfig> => {
    const o = draft.otherMachines;
    const rawHeading = o?.heading?.trim();
    return {
      heading:
        rawHeading &&
        rawHeading !== 'Other Variable Machines' &&
        rawHeading !== 'Other Enlisters'
          ? rawHeading
          : DEFAULT_OTHER_MACHINES.heading,
      subtitle: o?.subtitle ?? DEFAULT_OTHER_MACHINES.subtitle,
      description: o?.description ?? DEFAULT_OTHER_MACHINES.description,
      photos: o?.photos ?? DEFAULT_OTHER_MACHINES.photos,
      videos: o?.videos ?? DEFAULT_OTHER_MACHINES.videos,
    };
  };

  const resetOtherSection = () => {
    setDraft((prev) => {
      const next = { ...prev };
      delete next.otherMachines;
      return next;
    });
    toast.info('Discover More page reset to defaults');
  };

  const updateOtherSection = (patch: Partial<OtherVariableMachinesConfig>) => {
    setDraft((prev) => ({
      ...prev,
      otherMachines: {
        ...DEFAULT_OTHER_MACHINES,
        ...(prev.otherMachines || {}),
        ...patch,
      },
    }));
  };

  const handleAddOtherPhotoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingSlot('other-add-photo');
    try {
      const added: OtherPhotoItem[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} is not an image file.`);
          continue;
        }
        const url = await handleFileUpload(file, 'images');
        if (url) {
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
          added.push({
            id: `other-img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url,
            mediaType: 'image',
            caption: cleanName,
            description: '',
          });
        }
      }
      if (added.length > 0) {
        const current = getDraftOther().photos;
        updateOtherSection({ photos: [...current, ...added] });
        toast.success(`Added ${added.length} ${added.length === 1 ? 'photo' : 'photos'}`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddOtherGalleryVideoFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingSlot('other-add-gallery-video');
    try {
      const added: OtherPhotoItem[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('video/')) {
          toast.error(`${file.name} is not a video file.`);
          continue;
        }
        const url = await handleFileUpload(file, 'videos');
        if (url) {
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
          added.push({
            id: `other-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            url,
            mediaType: 'video',
            caption: cleanName,
            description: '',
          });
        }
      }
      if (added.length > 0) {
        const current = getDraftOther().photos;
        updateOtherSection({ photos: [...current, ...added] });
        toast.success(`Uploaded ${added.length} ${added.length === 1 ? 'video' : 'videos'}`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Video upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddOtherPhotoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = newOtherPhotoUrl.trim();
    if (!url) return;
    const isVid = isVideoMedia(url);
    const current = getDraftOther().photos;
    updateOtherSection({
      photos: [
        ...current,
        {
          id: `other-${isVid ? 'vid' : 'img'}-${Date.now()}`,
          url,
          mediaType: isVid ? 'video' : 'image',
          caption: '',
          description: '',
        },
      ],
    });
    setNewOtherPhotoUrl('');
    toast.success(isVid ? 'Video URL added to showcase' : 'Photo URL added to showcase');
  };

  const handleReplaceOtherPhoto = async (photoId: string, file: File | null) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      toast.error('Please select a valid image or video file.');
      return;
    }
    setUploadingSlot(`other-replace-${photoId}`);
    try {
      const url = await handleFileUpload(file, isVideo ? 'videos' : 'images');
      if (url) {
        const current = getDraftOther().photos;
        updateOtherSection({
          photos: current.map((p) =>
            p.id === photoId ? { ...p, url, mediaType: isVideo ? 'video' : 'image' } : p
          ),
        });
        toast.success(isVideo ? 'Replaced with video' : 'Photo replaced');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Replace failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const updateOtherPhoto = (photoId: string, patch: Partial<OtherPhotoItem>) => {
    const current = getDraftOther().photos;
    updateOtherSection({
      photos: current.map((p) => (p.id === photoId ? { ...p, ...patch } : p)),
    });
  };

  const moveOtherPhoto = (index: number, dir: -1 | 1) => {
    const current = [...getDraftOther().photos];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateOtherSection({ photos: current });
  };

  const removeOtherPhoto = (photoId: string) => {
    const current = getDraftOther().photos;
    updateOtherSection({ photos: current.filter((p) => p.id !== photoId) });
    toast.info('Photo removed');
  };

  const handleAddOtherVideoFile = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      toast.error('Please upload a valid video file (.mp4, .webm, .mov).');
      return;
    }
    setUploadingSlot('other-add-video');
    try {
      const url = await handleFileUpload(file, 'videos');
      if (url) {
        const autoTitle =
          newOtherVideoTitle.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        const current = getDraftOther().videos;
        updateOtherSection({
          videos: [
            ...current,
            { id: `other-vid-${Date.now()}`, title: autoTitle, url, description: '' },
          ],
        });
        setNewOtherVideoTitle('');
        toast.success('Video uploaded to Discover More');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Video upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddOtherVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = newOtherVideoUrl.trim();
    if (!url) return;
    const title = newOtherVideoTitle.trim() || 'Discover More Working Video';
    const current = getDraftOther().videos;
    updateOtherSection({
      videos: [
        ...current,
        { id: `other-vid-${Date.now()}`, title, url, description: '' },
      ],
    });
    setNewOtherVideoTitle('');
    setNewOtherVideoUrl('');
    toast.success('Video link added');
  };

  const updateOtherVideo = (videoId: string, patch: Partial<MachineVideoItem>) => {
    const current = getDraftOther().videos;
    updateOtherSection({
      videos: current.map((v) => (v.id === videoId ? { ...v, ...patch } : v)),
    });
  };

  const moveOtherVideo = (index: number, dir: -1 | 1) => {
    const current = [...getDraftOther().videos];
    const target = index + dir;
    if (target < 0 || target >= current.length) return;
    [current[index], current[target]] = [current[target], current[index]];
    updateOtherSection({ videos: current });
  };

  const removeOtherVideo = (videoId: string) => {
    const current = getDraftOther().videos;
    updateOtherSection({ videos: current.filter((v) => v.id !== videoId) });
    toast.info('Video removed');
  };

  // Save Handlers
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const stamped: MediaOverridesConfig = {
        ...draft,
        updatedAt: new Date().toISOString(),
      };

      if (isLocalStudio) {
        const res = await fetch('/__admin_api/save-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stamped),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Failed to write config file');
        }
        applyOverrides(stamped, false);
        setDraft(stamped);
        toast.success('Saved cleanly to project files (public/data/media-overrides.json)!');
        return;
      }

      // Live Mode: save browser draft first
      applyOverrides(stamped, true);
      setDraft(stamped);
      if (ghSettings.token.trim()) {
        setPublishProgress('Starting GitHub publish...');
        const finalConfig = await publishOverridesToGitHub({
          token: ghSettings.token,
          owner: ghSettings.owner,
          repo: ghSettings.repo,
          branch: ghSettings.branch,
          config: stamped,
          stagedFiles,
          onProgress: (msg) => setPublishProgress(msg),
        });
        setStagedFiles({});
        applyOverrides(finalConfig, false);
        setDraft(finalConfig);
        toast.success('Published to GitHub! Vercel is updating the live site (~30s).');
      } else {
        toast.success(
          'Saved in browser preview! Configure GitHub Token in Settings to push changes live for all visitors.'
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Save failed');
    } finally {
      setIsSaving(false);
      setPublishProgress(null);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(GH_SETTINGS_KEY, JSON.stringify(ghSettings));
      if (newAdminIdValue.trim()) {
        if (newAdminIdValue.trim().length < 3) {
          toast.error('Admin ID must be at least 3 characters.');
          return;
        }
        localStorage.setItem(ID_STORAGE_KEY, newAdminIdValue.trim());
        setNewAdminIdValue('');
      }
      if (newPinValue.trim()) {
        if (newPinValue.trim().length < 4) {
          toast.error('Password must be at least 4 characters.');
          return;
        }
        localStorage.setItem(PIN_STORAGE_KEY, newPinValue.trim());
        setNewPinValue('');
      }
      setShowSettings(false);
      toast.success('Admin settings updated');
    } catch {
      toast.error('Failed to save settings in browser');
    }
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `machinery-hub-media-overrides-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported media-overrides.json backup');
  };

  const handleImportBackup = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object' || !parsed.machines) {
          throw new Error('Invalid media-overrides JSON structure');
        }
        setDraft({
          version: parsed.version || 1,
          updatedAt: parsed.updatedAt || '',
          machines: parsed.machines || {},
          heroSlides: parsed.heroSlides || {},
          ...(Array.isArray(parsed.heroSlideList) ? { heroSlideList: parsed.heroSlideList } : {}),
          siteImages: parsed.siteImages || {},
          categories: parsed.categories || {},
          ...(parsed.otherMachines ? { otherMachines: parsed.otherMachines } : {}),
        });
        toast.success('Imported backup into editor — click Save Changes to apply');
      } catch (err: any) {
        toast.error(err?.message || 'Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
  };

  // Stats & Filtering
  const filteredMachines = useMemo(() => {
    return BASE_MACHINES.filter((m) => {
      const activeCat = draft.machines?.[m.slug]?.category || m.category;
      const activeName = draft.machines?.[m.slug]?.name || m.name;
      const activeModel = draft.machines?.[m.slug]?.model || m.model;
      if (categoryFilter !== 'all' && activeCat !== categoryFilter) return false;
      if (quickFilter === 'videos' && getMachineVideos(m.slug).length === 0) return false;
      if (quickFilter === 'edited' && !isMachineCustomized(m.slug)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          activeName.toLowerCase().includes(q) ||
          activeModel.toLowerCase().includes(q) ||
          m.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, quickFilter, searchQuery, draft]);

  const draftFeaturedSlugs = useMemo(() => {
    const pinned: string[] = [];
    const standard: string[] = [];
    for (const m of BASE_MACHINES) {
      const status = draft.machines?.[m.slug]?.homeStatus || 'default';
      if (status === 'hidden') continue;
      if (status === 'pinned') pinned.push(m.slug);
      else standard.push(m.slug);
    }
    return new Set([...pinned, ...standard].slice(0, 8));
  }, [draft]);

  const totalVideosCount = useMemo(
    () =>
      Object.values(draft.machines || {}).reduce(
        (acc, m) => acc + (m.videos?.length || 0),
        0
      ),
    [draft]
  );

  const selectedMachine = BASE_MACHINES.find((m) => m.slug === selectedSlug) || BASE_MACHINES[0];
  const selectedImages = selectedMachine ? getMachineImages(selectedMachine.slug) : [];
  const selectedVideos = selectedMachine ? getMachineVideos(selectedMachine.slug) : [];

  // ----------------- LOGIN VIEW -----------------
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#002b40] via-[#003854] to-[#004669]">
        <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-[#e1e8ed] overflow-hidden">
          <div className="bg-[#003854] p-6 text-center border-b-4 border-[#e8b328]">
            <img
              src="/assets/logo.png"
              alt="Machinery Hub"
              className="h-16 w-auto mx-auto mb-3 bg-white rounded-lg p-1.5 shadow"
            />
            <h1 className="font-heading text-xl font-extrabold text-white">
              Machinery Hub Media Admin
            </h1>
            <p className="text-xs text-gray-300 mt-1">
              Manage machine photos, working videos & showcase banners
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#435363] mb-1.5">
                Admin ID
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-[#8997a5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="off"
                  value={adminIdInput}
                  onChange={(e) => setAdminIdInput(e.target.value)}
                  placeholder="Enter admin ID"
                  className="w-full h-11 pl-9 pr-3 border border-[#e1e8ed] rounded-lg text-sm text-[#435363] focus:outline-none focus:border-[#004669]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#435363] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#8997a5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPin ? 'text' : 'password'}
                  required
                  autoComplete="off"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-11 pl-9 pr-10 border border-[#e1e8ed] rounded-lg text-sm text-[#435363] focus:outline-none focus:border-[#004669]"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8997a5] hover:text-[#004669]"
                  title={showPin ? 'Hide' : 'Show'}
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 bg-[#004669] hover:bg-[#003854] text-white font-roboto font-bold text-xs uppercase tracking-wider rounded-lg transition shadow"
            >
              Login to Media Panel
            </button>

            <div className="pt-2 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8997a5] hover:text-[#004669]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Public Website
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ----------------- MAIN ADMIN WORKSPACE -----------------
  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fa]">
      {/* Sticky Top Header Bar */}
      <header className="sticky top-0 z-30 bg-[#003854] text-white border-b-4 border-[#e8b328] shadow-md">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo.png"
              alt="Machinery Hub"
              className="h-10 w-auto bg-white rounded p-1 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-base sm:text-lg font-extrabold text-white leading-none">
                  Media Admin Studio
                </h1>
                <span
                  className={`text-[10px] font-roboto font-bold uppercase px-2 py-0.5 rounded ${
                    isLocalStudio
                      ? 'bg-[#25D366] text-white'
                      : 'bg-[#e8b328] text-[#003854]'
                  }`}
                >
                  {isLocalStudio ? 'Local Studio Mode' : 'Browser / Live Mode'}
                </span>
              </div>
              <p className="text-[11px] text-gray-300 mt-1">
                {BASE_MACHINES.length} Machines · {totalVideosCount} Videos Attached
                {overrides.updatedAt && ` · Last saved ${new Date(overrides.updatedAt).toLocaleString()}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isDirty && (
              <span className="px-2.5 py-1 rounded bg-[#e8b328]/20 border border-[#e8b328] text-[#e8b328] text-[11px] font-bold">
                Unsaved Changes
              </span>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#25D366] hover:brightness-105 disabled:opacity-60 text-white font-roboto font-bold text-xs uppercase tracking-wider shadow transition"
            >
              {isSaving ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {isSaving
                ? publishProgress || 'Saving...'
                : isLocalStudio
                ? 'Save Changes'
                : ghSettings.token.trim()
                ? 'Save & Publish Live'
                : 'Save Preview'}
            </button>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
              title="Settings, GitHub Auto-Publish & Backups"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            <Link
              to="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-2 rounded bg-red-500/20 hover:bg-red-500/35 text-red-100 text-xs font-bold transition"
              title="Lock Admin Panel"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="bg-[#002b40] border-t border-white/10">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('machines')}
                className={`px-4 py-2.5 text-xs font-roboto font-bold uppercase tracking-wider border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'machines'
                    ? 'border-[#e8b328] text-[#e8b328]'
                    : 'border-transparent text-gray-300 hover:text-white'
                }`}
              >
                <Film className="h-3.5 w-3.5" /> Machine Photos & Videos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('banners')}
                className={`px-4 py-2.5 text-xs font-roboto font-bold uppercase tracking-wider border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'banners'
                    ? 'border-[#e8b328] text-[#e8b328]'
                    : 'border-transparent text-gray-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Home Screen &amp; Site Photos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('other')}
                className={`px-4 py-2.5 text-xs font-roboto font-bold uppercase tracking-wider border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'other'
                    ? 'border-[#e8b328] text-[#e8b328]'
                    : 'border-transparent text-gray-300 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> Discover More
                {(getDraftOther().photos.length > 0 || getDraftOther().videos.length > 0) && (
                  <span className="ml-1 px-1.5 py-0.2 bg-[#e8b328]/25 text-[#e8b328] rounded text-[10px]">
                    {getDraftOther().photos.length + getDraftOther().videos.length}
                  </span>
                )}
              </button>
            </div>

            {hasBrowserDraft && !isLocalStudio && (
              <button
                type="button"
                onClick={clearBrowserDraft}
                className="text-[11px] text-[#e8b328] hover:underline py-1"
              >
                Clear Local Browser Preview Draft
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto p-4 sm:p-6">
        {activeTab === 'machines' && selectedMachine && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT SIDEBAR: Machine Selector */}
            <aside className="lg:col-span-4 bg-white rounded-xl border border-[#e1e8ed] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#eef2f5] space-y-3 bg-[#F5FAFE]">
                <div className="relative">
                  <Search className="h-4 w-4 text-[#8997a5] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search machine name or model..."
                    className="w-full h-9 pl-9 pr-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                >
                  <option value="all">All Categories ({BASE_MACHINES.length})</option>
                  {BASE_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.short}
                    </option>
                  ))}
                </select>

                <div className="flex gap-1.5">
                  {(['all', 'videos', 'edited'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setQuickFilter(mode)}
                      className={`flex-1 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider transition ${
                        quickFilter === mode
                          ? 'bg-[#004669] text-white'
                          : 'bg-white border border-[#e1e8ed] text-[#666666] hover:border-[#004669]'
                      }`}
                    >
                      {mode === 'all' ? 'All' : mode === 'videos' ? 'Has Videos' : 'Edited'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[68vh] overflow-y-auto divide-y divide-[#eef2f5]">
                {filteredMachines.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#8997a5]">
                    No machines match your filter.
                  </p>
                ) : (
                  filteredMachines.map((m) => {
                    const imgs = getMachineImages(m.slug);
                    const vids = getMachineVideos(m.slug);
                    const displayName = String(getResolvedField(m.slug, 'name') ?? m.name);
                    const displayModel = String(getResolvedField(m.slug, 'model') ?? m.model);
                    const isSelected = m.slug === selectedMachine.slug;
                    const edited = isMachineCustomized(m.slug);
                    const isOnHome = draftFeaturedSlugs.has(m.slug);

                    return (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => setSelectedSlug(m.slug)}
                        className={`w-full p-3 flex items-center gap-3 text-left transition ${
                          isSelected
                            ? 'bg-[#004669]/10 border-l-4 border-[#004669]'
                            : 'hover:bg-[#F5FAFE] border-l-4 border-transparent'
                        }`}
                      >
                        <div className="h-12 w-14 rounded border border-[#e1e8ed] bg-white shrink-0 overflow-hidden flex items-center justify-center p-1">
                          <img
                            src={imgs[0]}
                            alt={displayName}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-heading text-xs font-bold text-[#435363] truncate">
                              {displayName}
                            </p>
                            {edited && (
                              <span
                                className="h-2 w-2 rounded-full bg-[#25D366] shrink-0"
                                title="Customized media or details"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-[#8997a5] truncate">{displayModel}</p>
                          <div className="flex items-center gap-2 mt-1 text-[10px] font-semibold">
                            <span className="text-[#004669] inline-flex items-center gap-0.5">
                              <ImageIcon className="h-3 w-3" /> {imgs.length}
                            </span>
                            {isOnHome && (
                              <span className="text-[#076290] bg-[#004669]/10 px-1.5 rounded">
                                Home
                              </span>
                            )}
                            {vids.length > 0 && (
                              <span className="text-[#b8860b] bg-[#e8b328]/20 px-1.5 rounded inline-flex items-center gap-0.5">
                                <Play className="h-2.5 w-2.5 fill-current" /> {vids.length} Video
                                {vids.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* RIGHT PANEL: Media Editor for Selected Machine */}
            <section className="lg:col-span-8 space-y-6">
              {/* Machine Header Card */}
              <div className="bg-white rounded-xl border border-[#e1e8ed] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-block text-[10px] font-roboto font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F5FAFE] border border-[#e1e8ed] text-[#004669] mb-1">
                    {BASE_CATEGORIES.find(
                      (c) =>
                        c.slug === String(getResolvedField(selectedMachine.slug, 'category') ?? '')
                    )?.name || selectedMachine.category}
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-[#435363]">
                    {String(getResolvedField(selectedMachine.slug, 'name') ?? selectedMachine.name)}
                  </h2>
                  <p className="text-xs text-[#8997a5] mt-0.5">
                    Model: {String(getResolvedField(selectedMachine.slug, 'model') ?? selectedMachine.model)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    to={`/machines/${selectedMachine.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#e1e8ed] hover:border-[#004669] text-xs font-bold text-[#004669] transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Machine Page
                  </Link>
                  {isMachineCustomized(selectedMachine.slug) && (
                    <button
                      type="button"
                      onClick={() => resetMachineToDefaults(selectedMachine.slug)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-red-200 hover:bg-red-50 text-xs font-bold text-red-600 transition"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                    </button>
                  )}
                </div>
              </div>

              {/* PHOTO GALLERY MANAGER */}
              <div className="bg-white rounded-xl border border-[#e1e8ed] p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-3">
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                      <ImageIcon className="h-4 w-4 text-[#004669]" />
                      Machine Photos ({selectedImages.length})
                    </h3>
                    <p className="text-xs text-[#8997a5] mt-0.5">
                      Photo #1 is the primary Cover Photo shown on the Home Page & Catalog cards.
                    </p>
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004669] hover:bg-[#003854] text-white text-xs font-roboto font-bold uppercase tracking-wider shadow-xs transition shrink-0">
                    {uploadingSlot === 'add-photo' ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Photo(s)
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleAddPhotoFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Photos Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {selectedImages.map((img, idx) => (
                    <div
                      key={`${selectedMachine.slug}-img-${idx}`}
                      className={`rounded-lg border overflow-hidden bg-[#F5FAFE] flex flex-col ${
                        idx === 0 ? 'border-[#004669] ring-2 ring-[#004669]/15' : 'border-[#e1e8ed]'
                      }`}
                    >
                      <div className="relative h-44 bg-white flex items-center justify-center p-2 border-b border-[#eef2f5]">
                        <img
                          src={img}
                          alt={`Machine slot ${idx + 1}`}
                          className="max-h-full max-w-full object-contain"
                        />
                        {idx === 0 && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#e8b328] text-[#003854] text-[10px] font-roboto font-extrabold uppercase inline-flex items-center gap-1 shadow">
                            <Star className="h-2.5 w-2.5 fill-current" /> Cover #1
                          </span>
                        )}
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono">
                          #{idx + 1}
                        </span>
                      </div>

                      <div className="p-2.5 space-y-2">
                        <p className="text-[10px] text-[#8997a5] truncate font-mono" title={img}>
                          {img}
                        </p>

                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => movePhoto(idx, -1)}
                              disabled={idx === 0}
                              className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] hover:border-[#004669] disabled:opacity-35"
                              title="Move Left"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePhoto(idx, 1)}
                              disabled={idx === selectedImages.length - 1}
                              className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] hover:border-[#004669] disabled:opacity-35"
                              title="Move Right"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            {idx !== 0 && (
                              <button
                                type="button"
                                onClick={() => setAsCoverPhoto(idx)}
                                className="px-2 py-1 rounded bg-white border border-[#e1e8ed] hover:border-[#e8b328] text-[10px] font-bold text-[#004669]"
                                title="Set as main card photo"
                              >
                                Make Cover
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <label
                              className="cursor-pointer px-2 py-1 rounded bg-[#004669]/10 hover:bg-[#004669] text-[#004669] hover:text-white text-[10px] font-bold transition"
                              title="Upload replacement file"
                            >
                              {uploadingSlot === `replace-${idx}` ? '...' : 'Replace'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  handleReplacePhotoFile(idx, e.target.files?.[0] || null);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => removePhoto(idx)}
                              className="p-1.5 rounded bg-red-50 hover:bg-red-500 text-red-600 hover:text-white transition"
                              title="Remove photo"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Photo By URL */}
                <form
                  onSubmit={handleAddPhotoUrl}
                  className="pt-3 border-t border-[#eef2f5] flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    placeholder="Or paste an image URL / path (e.g. https://... or /assets/...)"
                    className="flex-1 h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                  />
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-[#F5FAFE] border border-[#004669] text-[#004669] hover:bg-[#004669] hover:text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center justify-center gap-1 shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Image URL
                  </button>
                </form>
              </div>

              {/* WORKING VIDEOS MANAGER */}
              <div className="bg-white rounded-xl border border-[#e1e8ed] p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-3">
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                      <Video className="h-4 w-4 text-[#004669]" />
                      Working Machine Videos ({selectedVideos.length})
                    </h3>
                    <p className="text-xs text-[#8997a5] mt-0.5">
                      Upload MP4/WebM demo clips or paste YouTube / Vimeo links. They appear directly on this machine&apos;s page!
                    </p>
                  </div>
                </div>

                {/* Attached Videos List */}
                {selectedVideos.length === 0 ? (
                  <div className="p-6 rounded-lg border-2 border-dashed border-[#e1e8ed] bg-[#F5FAFE]/50 text-center space-y-1">
                    <Film className="h-8 w-8 text-[#8997a5] mx-auto" />
                    <p className="text-xs font-bold text-[#435363]">
                      No videos added for this machine yet
                    </p>
                    <p className="text-[11px] text-[#8997a5]">
                      Upload an MP4 file or paste a YouTube video link below to showcase this machine running.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedVideos.map((vid, vIdx) => {
                      const parsed = parseVideoSource(vid.url, vid.thumbnail);
                      return (
                        <div
                          key={vid.id}
                          className="p-3 rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                        >
                          <div className="md:col-span-5 aspect-video rounded overflow-hidden bg-black border border-[#e1e8ed]">
                            {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                              <iframe
                                src={parsed.embedUrl}
                                title={vid.title}
                                className="w-full h-full"
                                allowFullScreen
                              />
                            ) : (
                              <video
                                src={vid.url}
                                controls
                                preload="metadata"
                                className="w-full h-full object-contain"
                              />
                            )}
                          </div>

                          <div className="md:col-span-7 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-roboto font-bold uppercase px-2 py-0.5 rounded bg-[#004669] text-white">
                                Video #{vIdx + 1} · {parsed.label}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveVideo(vIdx, -1)}
                                  disabled={vIdx === 0}
                                  className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                                  title="Move Up"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveVideo(vIdx, 1)}
                                  disabled={vIdx === selectedVideos.length - 1}
                                  className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                                  title="Move Down"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeVideo(vid.id)}
                                  className="p-1.5 rounded bg-red-50 hover:bg-red-500 text-red-600 hover:text-white transition"
                                  title="Remove Video"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-[#8997a5] mb-1">
                                Video Title
                              </label>
                              <input
                                type="text"
                                value={vid.title}
                                onChange={(e) => updateVideoTitle(vid.id, e.target.value)}
                                className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                              />
                            </div>

                            <p className="text-[10px] text-[#8997a5] truncate font-mono" title={vid.url}>
                              Source: {vid.url}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add Video Form (Upload or URL) */}
                <form
                  onSubmit={handleAddVideoUrl}
                  className="p-4 rounded-lg bg-[#F5FAFE] border border-[#e1e8ed] space-y-3"
                >
                  <p className="text-xs font-bold text-[#004669]">Add New Working Video</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={newVideoTitle}
                      onChange={(e) => setNewVideoTitle(e.target.value)}
                      placeholder="Video title (e.g. Live Speedmaster Printing Demo)"
                      className="h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                    />
                    <input
                      type="text"
                      value={newVideoUrl}
                      onChange={(e) => setNewVideoUrl(e.target.value)}
                      placeholder="Paste YouTube, Vimeo, or MP4 video URL..."
                      className="h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={!newVideoUrl.trim()}
                      className="h-9 px-4 rounded-lg bg-[#004669] hover:bg-[#003854] disabled:opacity-50 text-white text-xs font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Video Link
                    </button>

                    <span className="text-xs text-[#8997a5] font-semibold">OR</span>

                    <label className="cursor-pointer h-9 px-4 rounded-lg bg-[#e8b328] hover:brightness-95 text-[#003854] text-xs font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition shadow-xs">
                      {uploadingSlot === 'add-video' ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      Upload Video File (.mp4 / .webm)
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          handleAddVideoFile(e.target.files?.[0] || null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </form>
              </div>

              {/* MACHINE DETAILS, PRICING, HOME FEATURED & TECHNICAL SPECS */}
              <div className="bg-white rounded-xl border border-[#e1e8ed] p-5 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-3">
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#004669]" />
                      Machine Details, Pricing &amp; Specifications
                    </h3>
                    <p className="text-xs text-[#8997a5] mt-0.5">
                      Edit card text, price, Home Page featured placement, and technical specification rows shown below photos.
                    </p>
                  </div>
                </div>

                {/* Title, Model, Category & Condition */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Machine Name / Title
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'name') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { name: e.target.value })
                      }
                      className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs font-semibold text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Model Number / Series
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'model') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { model: e.target.value })
                      }
                      className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Machinery Division / Category
                    </label>
                    <select
                      value={String(getResolvedField(selectedMachine.slug, 'category') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { category: e.target.value })
                      }
                      className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                    >
                      {BASE_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                        Condition
                      </label>
                      <select
                        value={
                          (getResolvedField(selectedMachine.slug, 'condition') as 'New' | 'Used') ||
                          'New'
                        }
                        onChange={(e) =>
                          updateMachineFields(selectedMachine.slug, {
                            condition: e.target.value as 'New' | 'Used',
                          })
                        }
                        className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                      >
                        <option value="New">New</option>
                        <option value="Used">Used</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                        Home Page Featured
                      </label>
                      <select
                        value={
                          draft.machines?.[selectedMachine.slug]?.homeStatus || 'default'
                        }
                        onChange={(e) =>
                          updateMachineFields(selectedMachine.slug, {
                            homeStatus: e.target.value as 'default' | 'pinned' | 'hidden',
                          })
                        }
                        className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                      >
                        <option value="default">Auto Order</option>
                        <option value="pinned">Pin to Home</option>
                        <option value="hidden">Hide from Home</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Price, Capacity, Power, Dimensions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Price (NPR)
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min={0}
                        placeholder="Request Quote"
                        value={
                          getResolvedField(selectedMachine.slug, 'price') === null ||
                          getResolvedField(selectedMachine.slug, 'price') === undefined
                            ? ''
                            : String(getResolvedField(selectedMachine.slug, 'price'))
                        }
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          updateMachineFields(selectedMachine.slug, {
                            price: raw === '' ? null : Number(raw),
                          });
                        }}
                        className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Capacity / Speed
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'capacity') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { capacity: e.target.value })
                      }
                      className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Power
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'power') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { power: e.target.value })
                      }
                      className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Dimensions
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'dimensions') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { dimensions: e.target.value })
                      }
                      className="w-full h-9 px-2.5 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>
                </div>

                {/* Description & Support */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Machine Description
                    </label>
                    <textarea
                      rows={3}
                      value={String(getResolvedField(selectedMachine.slug, 'description') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { description: e.target.value })
                      }
                      className="w-full p-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] leading-relaxed focus:outline-none focus:border-[#004669]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                      Installation &amp; Technical Support Note
                    </label>
                    <input
                      type="text"
                      value={String(getResolvedField(selectedMachine.slug, 'support') ?? '')}
                      onChange={(e) =>
                        updateMachineFields(selectedMachine.slug, { support: e.target.value })
                      }
                      className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                    />
                  </div>
                </div>

                {/* Technical Specifications Table Editor */}
                <div className="pt-3 border-t border-[#eef2f5] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#004669]">
                        Technical Specifications Rows ({getMachineSpecs(selectedMachine.slug).length})
                      </p>
                      <p className="text-[11px] text-[#8997a5]">
                        Rows #1 and #2 also appear as highlighted specs inside Home Page &amp; Catalog cards.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addMachineSpecRow(selectedMachine.slug)}
                      className="px-3 py-1.5 rounded-lg bg-[#004669] hover:bg-[#003854] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Spec Row
                    </button>
                  </div>

                  <div className="space-y-2">
                    {getMachineSpecs(selectedMachine.slug).map(([label, val], sIdx, arr) => (
                      <div
                        key={sIdx}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-lg bg-[#F5FAFE] border border-[#e1e8ed]"
                      >
                        <span className="text-[10px] font-mono font-bold text-[#004669] w-6 shrink-0 text-center">
                          #{sIdx + 1}
                        </span>
                        <input
                          type="text"
                          value={label}
                          onChange={(e) =>
                            updateMachineSpec(selectedMachine.slug, sIdx, 0, e.target.value)
                          }
                          placeholder="Spec Name (e.g. Max Sheet Size)"
                          className="sm:w-1/3 h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs font-semibold text-[#435363]"
                        />
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateMachineSpec(selectedMachine.slug, sIdx, 1, e.target.value)
                          }
                          placeholder="Spec Value (e.g. 28&quot; × 40&quot;)"
                          className="flex-1 h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs text-[#435363]"
                        />
                        <div className="flex items-center gap-1 shrink-0 justify-end">
                          <button
                            type="button"
                            onClick={() => moveMachineSpecRow(selectedMachine.slug, sIdx, -1)}
                            disabled={sIdx === 0}
                            className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                            title="Move Up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMachineSpecRow(selectedMachine.slug, sIdx, 1)}
                            disabled={sIdx === arr.length - 1}
                            className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                            title="Move Down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMachineSpecRow(selectedMachine.slug, sIdx)}
                            className="p-1.5 rounded bg-red-50 hover:bg-red-500 text-red-600 hover:text-white transition"
                            title="Remove Spec"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: HOME SCREEN HERO SLIDER, SITE PHOTOS & CATEGORY COVERS */}
        {activeTab === 'banners' && (
          <div className="space-y-8">
            {/* 1. Home Screen Hero Slider Banners */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-[#eef2f5] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#435363]">
                    Home Screen Hero Slider ({getDraftHeroSlides().length} Slides)
                  </h2>
                  <p className="text-xs text-[#8997a5] mt-0.5">
                    Change photos, reorder slides, add a new banner, or update the overlay badge &amp; headlines shown at the top of the Home Screen.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="cursor-pointer px-3.5 py-2 rounded-lg bg-[#004669] hover:bg-[#003854] text-white text-xs font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs transition">
                    {uploadingSlot === 'hero-add' ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Add Home Slide Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleAddHeroSlide(e.target.files?.[0] || null);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {(draft.heroSlideList || Object.keys(draft.heroSlides || {}).length > 0) && (
                    <button
                      type="button"
                      onClick={resetAllHeroSlides}
                      className="px-3 py-2 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Slides
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {getDraftHeroSlides().map((slide, idx, list) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] overflow-hidden flex flex-col"
                  >
                    <div className="relative h-48 bg-[#002b40]">
                      <img
                        src={slide.img}
                        alt={`Slide ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded bg-[#e8b328] text-[#003854] text-[10px] font-bold uppercase shadow">
                        Slide #{idx + 1}
                      </span>

                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveHeroSlide(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded bg-black/60 hover:bg-black/80 text-white disabled:opacity-35"
                          title="Move Earlier"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHeroSlide(idx, 1)}
                          disabled={idx === list.length - 1}
                          className="p-1.5 rounded bg-black/60 hover:bg-black/80 text-white disabled:opacity-35"
                          title="Move Later"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHeroSlide(idx)}
                          className="p-1.5 rounded bg-red-600 hover:bg-red-700 text-white"
                          title="Delete Slide"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex gap-2 items-center">
                        <label className="cursor-pointer px-3 py-1.5 rounded bg-[#004669] hover:bg-[#003854] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
                          {uploadingSlot === `hero-${idx}` ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Change Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleHeroImageUpload(idx, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <input
                          type="text"
                          value={slide.img}
                          onChange={(e) => updateHeroSlide(idx, { img: e.target.value })}
                          placeholder="Banner Image URL"
                          className="flex-1 h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-[11px] font-mono text-[#435363]"
                        />
                      </div>

                      <input
                        type="text"
                        value={slide.badge}
                        onChange={(e) => updateHeroSlide(idx, { badge: e.target.value })}
                        placeholder="Top Yellow Badge Label"
                        className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-[11px] font-bold uppercase text-[#076290]"
                      />

                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) => updateHeroSlide(idx, { title: e.target.value })}
                        placeholder="Slide Headline"
                        className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs font-bold text-[#435363]"
                      />

                      <input
                        type="text"
                        value={slide.subtitle}
                        onChange={(e) => updateHeroSlide(idx, { subtitle: e.target.value })}
                        placeholder="Slide Subtitle"
                        className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-[11px] text-[#666666]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Home Screen Director Spotlight, About Page & Official Logo */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-[#eef2f5] pb-3">
                <h2 className="font-heading text-base font-bold text-[#435363]">
                  Home Page Spotlight, Leadership &amp; Brand Photos
                </h2>
                <p className="text-xs text-[#8997a5] mt-0.5">
                  Replace the Director &amp; Heidelberg plant photo on the Home Screen, leadership portrait, About page showcase, or site logo.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(
                  [
                    {
                      key: 'directorHeidelberg',
                      label: 'Home Screen — Director & Plant Photo',
                      hint: 'Shown in Home Page Company Profile card',
                    },
                    {
                      key: 'directorPortrait',
                      label: 'About Page — Leadership Portrait',
                      hint: 'Shown in About Page Leadership & Vision card',
                    },
                    {
                      key: 'aboutShowcase',
                      label: 'About Page — Press Showcase',
                      hint: 'Shown in About Page top-right highlight box',
                    },
                    {
                      key: 'logo',
                      label: 'Official Site Logo (Header & Footer)',
                      hint: 'Transparent PNG recommended',
                    },
                  ] as const
                ).map((item) => {
                  const activeUrl =
                    draft.siteImages?.[item.key] || DEFAULT_SITE_IMAGES[item.key];
                  const isOverridden = Boolean(draft.siteImages?.[item.key]);
                  return (
                    <div
                      key={item.key}
                      className="rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative h-44 bg-white flex items-center justify-center p-2 border-b border-[#eef2f5]">
                          <img
                            src={activeUrl}
                            alt={item.label}
                            className="max-h-full max-w-full object-contain"
                          />
                          {isOverridden && (
                            <button
                              type="button"
                              onClick={() => resetSiteImage(item.key)}
                              className="absolute top-2 right-2 px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold inline-flex items-center gap-1"
                              title="Reset to default"
                            >
                              <RotateCcw className="h-3 w-3" /> Reset
                            </button>
                          )}
                        </div>
                        <div className="p-3 space-y-1">
                          <p className="font-heading text-xs font-bold text-[#435363]">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#8997a5]">{item.hint}</p>
                        </div>
                      </div>

                      <div className="p-3 pt-0 space-y-2">
                        <input
                          type="text"
                          value={activeUrl}
                          onChange={(e) => updateSiteImage(item.key, e.target.value)}
                          placeholder="Image URL"
                          className="w-full h-8 px-2 border border-[#e1e8ed] rounded bg-white text-[10px] font-mono text-[#435363]"
                        />
                        <label className="cursor-pointer w-full py-1.5 rounded bg-[#004669] hover:bg-[#003854] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition">
                          {uploadingSlot === `site-${item.key}` ? (
                            <RefreshCw className="h-3 w-3 animate-spin" />
                          ) : (
                            <Upload className="h-3 w-3" />
                          )}
                          Change Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleSiteImageUpload(item.key, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Category Cover Images */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-[#eef2f5] pb-3">
                <h2 className="font-heading text-base font-bold text-[#435363]">
                  Machinery Division Cover Images ({BASE_CATEGORIES.length} Categories)
                </h2>
                <p className="text-xs text-[#8997a5] mt-0.5">
                  Customize thumbnail images used for machinery category cards.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {BASE_CATEGORIES.map((cat) => {
                  const activeImg = draft.categories?.[cat.slug] || cat.image;
                  return (
                    <div
                      key={cat.slug}
                      className="rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] overflow-hidden flex flex-col"
                    >
                      <div className="relative h-36 bg-white flex items-center justify-center p-2 border-b border-[#eef2f5]">
                        <img
                          src={activeImg}
                          alt={cat.name}
                          className="max-h-full max-w-full object-contain"
                        />
                        {draft.categories?.[cat.slug] && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => {
                                const nextCats = { ...prev.categories };
                                delete nextCats[cat.slug];
                                return { ...prev, categories: nextCats };
                              })
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-red-600 text-white"
                            title="Reset category photo"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <div className="p-3 space-y-2">
                        <p className="font-heading text-xs font-bold text-[#435363] line-clamp-1">
                          {cat.short}
                        </p>
                        <label className="cursor-pointer w-full py-1.5 rounded bg-[#004669] hover:bg-[#003854] text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition">
                          {uploadingSlot === `cat-${cat.slug}` ? (
                            <RefreshCw className="h-3 w-3 animate-spin" />
                          ) : (
                            <Upload className="h-3 w-3" />
                          )}
                          Replace Cover
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              handleCategoryImageUpload(cat.slug, e.target.files?.[0] || null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: DISCOVER MORE (HEADING, DESCRIPTION BOX, PHOTOS & VIDEOS) */}
        {activeTab === 'other' && (
          <div className="space-y-6">
            {/* 1. Section Heading & Main Description Box */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-3">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#004669]" />
                    Discover More — Heading &amp; Description Content
                  </h2>
                  <p className="text-xs text-[#8997a5] mt-0.5">
                    Displayed as its own dedicated page at <span className="font-mono text-[#004669]">/discover-more</span> (linked in the main menu).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    to="/discover-more"
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e1e8ed] hover:border-[#004669] text-xs font-bold text-[#004669]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Page on Site
                  </Link>
                  {draft.otherMachines && (
                    <button
                      type="button"
                      onClick={resetOtherSection}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-red-200 hover:bg-red-50 text-xs font-bold text-red-600"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                    Section Heading
                  </label>
                  <input
                    type="text"
                    value={getDraftOther().heading}
                    onChange={(e) => updateOtherSection({ heading: e.target.value })}
                    placeholder="Discover More"
                    className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs font-bold text-[#435363] focus:outline-none focus:border-[#004669]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                    Section Subtitle
                  </label>
                  <input
                    type="text"
                    value={getDraftOther().subtitle}
                    onChange={(e) => updateOtherSection({ subtitle: e.target.value })}
                    placeholder="Short subtitle below heading"
                    className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#435363] mb-1">
                  Description / Content Box
                </label>
                <textarea
                  rows={5}
                  value={getDraftOther().description}
                  onChange={(e) => updateOtherSection({ description: e.target.value })}
                  placeholder="Write any details, machine lists, availability updates, sizes, specifications, or announcements for Discover More here..."
                  className="w-full p-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] leading-relaxed focus:outline-none focus:border-[#004669]"
                />
                <p className="text-[11px] text-[#8997a5] mt-1">
                  Line breaks and bullet formatting are preserved automatically on the page.
                </p>
              </div>
            </section>

            {/* 2. Photos & Videos Showcase Upload + Descriptions */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#eef2f5] pb-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-[#004669]" />
                    Photos &amp; Videos Showcase ({getDraftOther().photos.length})
                  </h3>
                  <p className="text-xs text-[#8997a5] mt-0.5">
                    Upload photos or working videos (.mp4 / .webm / .mov) and add a title &amp; description box under each card.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#004669] hover:bg-[#003854] text-white text-xs font-roboto font-bold uppercase tracking-wider shadow-xs transition">
                    {uploadingSlot === 'other-add-photo' ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Photo(s)
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleAddOtherPhotoFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e8b328] hover:brightness-95 text-[#003854] text-xs font-roboto font-bold uppercase tracking-wider shadow-xs transition">
                    {uploadingSlot === 'other-add-gallery-video' ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Video className="h-3.5 w-3.5" />
                    )}
                    Upload Video(s)
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleAddOtherGalleryVideoFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              {getDraftOther().photos.length === 0 ? (
                <div className="p-6 rounded-lg border-2 border-dashed border-[#e1e8ed] bg-[#F5FAFE]/50 text-center space-y-1">
                  <ImageIcon className="h-8 w-8 text-[#8997a5] mx-auto" />
                  <p className="text-xs font-bold text-[#435363]">No photos or videos uploaded yet</p>
                  <p className="text-[11px] text-[#8997a5]">
                    Click Upload Photo(s) or Upload Video(s) above, or paste an image / YouTube / MP4 link below.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getDraftOther().photos.map((photo, idx, arr) => {
                    const itemIsVideo = isVideoMedia(photo.url, photo.mediaType);
                    const parsedItemVideo = itemIsVideo ? parseVideoSource(photo.url) : null;
                    return (
                      <div
                        key={photo.id}
                        className="rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] overflow-hidden flex flex-col"
                      >
                        <div className={`relative h-44 flex items-center justify-center border-b border-[#eef2f5] ${itemIsVideo ? 'bg-black' : 'bg-white p-2'}`}>
                          {itemIsVideo && parsedItemVideo ? (
                            parsedItemVideo.kind === 'youtube' || parsedItemVideo.kind === 'vimeo' ? (
                              <iframe
                                src={parsedItemVideo.embedUrl}
                                title={photo.caption || `Video ${idx + 1}`}
                                className="w-full h-full"
                                allowFullScreen
                              />
                            ) : (
                              <video
                                src={photo.url}
                                controls
                                preload="metadata"
                                className="w-full h-full object-contain"
                              />
                            )
                          ) : (
                            <img
                              src={photo.url}
                              alt={photo.caption || `Photo ${idx + 1}`}
                              className="max-h-full max-w-full object-contain"
                            />
                          )}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                            #{idx + 1} {itemIsVideo ? '· VIDEO' : ''}
                          </span>
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveOtherPhoto(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                              title="Move Left"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveOtherPhoto(idx, 1)}
                              disabled={idx === arr.length - 1}
                              className="p-1 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                              title="Move Right"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeOtherPhoto(photo.id)}
                              className="p-1 rounded bg-red-600 text-white"
                              title="Delete Item"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="p-3 space-y-2">
                          <input
                            type="text"
                            value={photo.caption || ''}
                            onChange={(e) =>
                              updateOtherPhoto(photo.id, { caption: e.target.value })
                            }
                            placeholder="Title / Machine Name"
                            className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs font-bold text-[#435363]"
                          />
                          <textarea
                            rows={2}
                            value={photo.description || ''}
                            onChange={(e) =>
                              updateOtherPhoto(photo.id, { description: e.target.value })
                            }
                            placeholder="Description / details (optional)"
                            className="w-full p-2 border border-[#e1e8ed] rounded bg-white text-[11px] text-[#435363]"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-[#8997a5] truncate font-mono" title={photo.url}>
                              {photo.url}
                            </span>
                            <label className="cursor-pointer px-2.5 py-1 rounded bg-[#004669]/10 hover:bg-[#004669] text-[#004669] hover:text-white text-[10px] font-bold shrink-0 transition">
                              {uploadingSlot === `other-replace-${photo.id}` ? '...' : 'Replace Photo/Video'}
                              <input
                                type="file"
                                accept="image/*,video/*"
                                className="hidden"
                                onChange={(e) => {
                                  handleReplaceOtherPhoto(photo.id, e.target.files?.[0] || null);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <form
                onSubmit={handleAddOtherPhotoUrl}
                className="pt-3 border-t border-[#eef2f5] flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={newOtherPhotoUrl}
                  onChange={(e) => setNewOtherPhotoUrl(e.target.value)}
                  placeholder="Or paste an Image URL, YouTube link, or MP4 video URL..."
                  className="flex-1 h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] focus:outline-none focus:border-[#004669]"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#F5FAFE] border border-[#004669] text-[#004669] hover:bg-[#004669] hover:text-white text-xs font-bold uppercase tracking-wider transition inline-flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Media URL
                </button>
              </form>
            </section>

            {/* 3. Videos Upload & Descriptions */}
            <section className="bg-white rounded-xl border border-[#e1e8ed] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#eef2f5] pb-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#435363] flex items-center gap-2">
                    <Video className="h-4 w-4 text-[#004669]" />
                    Working Videos ({getDraftOther().videos.length})
                  </h3>
                  <p className="text-xs text-[#8997a5] mt-0.5">
                    Upload MP4/WebM demo clips or attach YouTube / Vimeo links with titles &amp; descriptions.
                  </p>
                </div>

                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#e8b328] hover:brightness-95 text-[#003854] text-xs font-roboto font-bold uppercase tracking-wider shadow-xs transition shrink-0">
                  {uploadingSlot === 'other-add-video' ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Upload Video File
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      handleAddOtherVideoFile(e.target.files?.[0] || null);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {getDraftOther().videos.length === 0 ? (
                <div className="p-6 rounded-lg border-2 border-dashed border-[#e1e8ed] bg-[#F5FAFE]/50 text-center space-y-1">
                  <Film className="h-8 w-8 text-[#8997a5] mx-auto" />
                  <p className="text-xs font-bold text-[#435363]">No videos uploaded yet</p>
                  <p className="text-[11px] text-[#8997a5]">
                    Upload a video file or paste a YouTube link below.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {getDraftOther().videos.map((vid, vIdx, arr) => {
                    const parsed = parseVideoSource(vid.url, vid.thumbnail);
                    return (
                      <div
                        key={vid.id}
                        className="p-3 rounded-lg border border-[#e1e8ed] bg-[#F5FAFE] grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                      >
                        <div className="md:col-span-5 aspect-video rounded overflow-hidden bg-black border border-[#e1e8ed]">
                          {parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                            <iframe
                              src={parsed.embedUrl}
                              title={vid.title}
                              className="w-full h-full"
                              allowFullScreen
                            />
                          ) : (
                            <video
                              src={vid.url}
                              controls
                              preload="metadata"
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>

                        <div className="md:col-span-7 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-roboto font-bold uppercase px-2 py-0.5 rounded bg-[#004669] text-white">
                              Video #{vIdx + 1} · {parsed.label}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveOtherVideo(vIdx, -1)}
                                disabled={vIdx === 0}
                                className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                                title="Move Up"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveOtherVideo(vIdx, 1)}
                                disabled={vIdx === arr.length - 1}
                                className="p-1.5 rounded bg-white border border-[#e1e8ed] text-[#435363] disabled:opacity-35"
                                title="Move Down"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeOtherVideo(vid.id)}
                                className="p-1.5 rounded bg-red-50 hover:bg-red-500 text-red-600 hover:text-white transition"
                                title="Remove Video"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={vid.title}
                            onChange={(e) =>
                              updateOtherVideo(vid.id, { title: e.target.value })
                            }
                            placeholder="Video Title"
                            className="w-full h-8 px-2.5 border border-[#e1e8ed] rounded bg-white text-xs font-bold text-[#435363]"
                          />

                          <textarea
                            rows={2}
                            value={vid.description || ''}
                            onChange={(e) =>
                              updateOtherVideo(vid.id, { description: e.target.value })
                            }
                            placeholder="Description / details for this video (optional)"
                            className="w-full p-2 border border-[#e1e8ed] rounded bg-white text-[11px] text-[#435363]"
                          />

                          <p className="text-[10px] text-[#8997a5] truncate font-mono" title={vid.url}>
                            Source: {vid.url}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <form
                onSubmit={handleAddOtherVideoUrl}
                className="p-4 rounded-lg bg-[#F5FAFE] border border-[#e1e8ed] space-y-3"
              >
                <p className="text-xs font-bold text-[#004669]">Add Photo / Machine Working Video</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newOtherVideoTitle}
                    onChange={(e) => setNewOtherVideoTitle(e.target.value)}
                    placeholder="Video title (e.g. Custom Slitter Trial Run)"
                    className="h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                  />
                  <input
                    type="text"
                    value={newOtherVideoUrl}
                    onChange={(e) => setNewOtherVideoUrl(e.target.value)}
                    placeholder="Paste YouTube, Vimeo, or MP4 video URL..."
                    className="h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363] bg-white focus:outline-none focus:border-[#004669]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={!newOtherVideoUrl.trim()}
                    className="h-9 px-4 rounded-lg bg-[#004669] hover:bg-[#003854] disabled:opacity-50 text-white text-xs font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Video Link
                  </button>

                  <span className="text-xs text-[#8997a5] font-semibold">OR</span>

                  <label className="cursor-pointer h-9 px-4 rounded-lg bg-[#e8b328] hover:brightness-95 text-[#003854] text-xs font-roboto font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition shadow-xs">
                    {uploadingSlot === 'other-add-video' ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload Video File (.mp4 / .webm)
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        handleAddOtherVideoFile(e.target.files?.[0] || null);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>

      {/* SETTINGS & BACKUP MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-[#e1e8ed] overflow-hidden">
            <div className="bg-[#003854] px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-heading text-sm font-bold flex items-center gap-2">
                <Settings className="h-4 w-4 text-[#e8b328]" /> Admin Studio Settings & Publishing
              </h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-gray-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
              {/* Login Credentials */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#004669]">
                  1. Change Admin Login Credentials
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    autoComplete="off"
                    value={newAdminIdValue}
                    onChange={(e) => setNewAdminIdValue(e.target.value)}
                    placeholder="New Admin ID (leave blank to keep)"
                    className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363]"
                  />
                  <input
                    type="password"
                    autoComplete="off"
                    value={newPinValue}
                    onChange={(e) => setNewPinValue(e.target.value)}
                    placeholder="New Password (leave blank to keep)"
                    className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs text-[#435363]"
                  />
                </div>
              </div>

              {/* GitHub Auto-Publish */}
              <div className="space-y-2.5 pt-3 border-t border-[#eef2f5]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#004669] flex items-center gap-1.5">
                  <UploadCloud className="h-4 w-4" /> 2. GitHub Auto-Publish (For Live Vercel Site)
                </h4>
                <p className="text-[11px] text-[#8997a5] leading-relaxed">
                  Optional: When using the live site on Vercel, paste a GitHub Personal Access Token (with repository write access) to push new images, videos &amp; config directly from the browser.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={ghSettings.owner}
                    onChange={(e) => setGhSettings({ ...ghSettings, owner: e.target.value })}
                    placeholder="Owner"
                    className="h-8 px-2.5 border border-[#e1e8ed] rounded text-xs"
                  />
                  <input
                    type="text"
                    value={ghSettings.repo}
                    onChange={(e) => setGhSettings({ ...ghSettings, repo: e.target.value })}
                    placeholder="Repository"
                    className="h-8 px-2.5 border border-[#e1e8ed] rounded text-xs"
                  />
                  <input
                    type="text"
                    value={ghSettings.branch}
                    onChange={(e) => setGhSettings({ ...ghSettings, branch: e.target.value })}
                    placeholder="Branch"
                    className="h-8 px-2.5 border border-[#e1e8ed] rounded text-xs"
                  />
                </div>
                <input
                  type="password"
                  value={ghSettings.token}
                  onChange={(e) => setGhSettings({ ...ghSettings, token: e.target.value })}
                  placeholder="GitHub Personal Access Token (stored in this browser only)"
                  className="w-full h-9 px-3 border border-[#e1e8ed] rounded-lg text-xs font-mono"
                />
              </div>

              {/* Export / Import Backup */}
              <div className="space-y-2.5 pt-3 border-t border-[#eef2f5]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#004669]">
                  3. JSON Backup & Restore
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="px-3 py-2 rounded border border-[#e1e8ed] hover:border-[#004669] text-xs font-bold text-[#435363] inline-flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5 text-[#004669]" /> Export media-overrides.json
                  </button>
                  <label className="cursor-pointer px-3 py-2 rounded border border-[#e1e8ed] hover:border-[#004669] text-xs font-bold text-[#435363] inline-flex items-center gap-1.5">
                    <Upload className="h-3.5 w-3.5 text-[#004669]" /> Import Backup JSON
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        handleImportBackup(e.target.files?.[0] || null);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={refreshMedia}
                    className="px-3 py-2 rounded border border-[#e1e8ed] hover:border-[#004669] text-xs font-bold text-[#435363] inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#004669]" /> Reload Saved Config
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[#eef2f5] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-4 py-2 rounded border border-[#e1e8ed] text-xs font-bold text-[#666666]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded bg-[#004669] hover:bg-[#003854] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
