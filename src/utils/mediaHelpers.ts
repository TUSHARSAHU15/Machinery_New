import { MediaOverridesConfig } from '../types';

export interface ParsedVideoSource {
  kind: 'youtube' | 'vimeo' | 'video';
  src: string;
  embedUrl?: string;
  thumbUrl?: string;
  label: string;
}

/**
 * Extracts YouTube video ID from standard watch, short, shorts, or embed URLs.
 */
export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Extracts Vimeo video ID if URL points to Vimeo.
 */
export function extractVimeoId(url: string): string | null {
  const match = url.trim().match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match?.[1] || null;
}

/**
 * Parses a video URL or uploaded path into renderable player details.
 */
export function parseVideoSource(url: string, customThumb?: string): ParsedVideoSource {
  const ytId = extractYouTubeId(url);
  if (ytId) {
    return {
      kind: 'youtube',
      src: url,
      embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0`,
      thumbUrl: customThumb || `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      label: 'YouTube',
    };
  }

  const vimeoId = extractVimeoId(url);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      src: url,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      thumbUrl: customThumb || '',
      label: 'Vimeo',
    };
  }

  return {
    kind: 'video',
    src: url,
    thumbUrl: customThumb || '',
    label: 'MP4 Video',
  };
}

/**
 * Determines whether a media entry represents a video (uploaded file or embed URL).
 */
export function isVideoMedia(url: string, explicitType?: 'image' | 'video'): boolean {
  if (explicitType === 'video') return true;
  if (explicitType === 'image') return false;
  if (!url) return false;
  if (extractYouTubeId(url) || extractVimeoId(url)) return true;
  return (
    /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url) ||
    url.startsWith('data:video/') ||
    url.includes('/assets/uploads/videos/')
  );
}

/**
 * Generates a deterministic safe repo path for staging uploads when in Live Mode.
 */
export function buildSafeUploadPath(filename: string, folder: 'images' | 'videos'): string {
  const dotIdx = filename.lastIndexOf('.');
  const rawExt = dotIdx >= 0 ? filename.slice(dotIdx).toLowerCase() : '.bin';
  const ext = rawExt.replace(/[^a-z0-9.]/g, '') || '.bin';
  const rawBase = dotIdx >= 0 ? filename.slice(0, dotIdx) : filename;
  const base =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'upload';

  return `/assets/uploads/${folder}/${base}-${Date.now()}${ext}`;
}

/**
 * Converts a File object into base64 string (without data URL prefix) for GitHub Contents API.
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export interface StagedUploadFile {
  publicUrl: string; // e.g., /assets/uploads/images/photo-123.jpg
  previewUrl: string; // blob: or data: URL for instant browser preview
  file: File;
}

export interface GitHubPublishParams {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  config: MediaOverridesConfig;
  stagedFiles: Record<string, StagedUploadFile>; // keyed by previewUrl
  onProgress?: (msg: string) => void;
}

/**
 * Remaps any temporary preview URLs inside config to their final `/assets/uploads/...` paths.
 */
export function remapPreviewUrlsInConfig(
  config: MediaOverridesConfig,
  stagedFiles: Record<string, StagedUploadFile>
): MediaOverridesConfig {
  const replaceUrl = (u: string): string => stagedFiles[u]?.publicUrl || u;

  const nextMachines: MediaOverridesConfig['machines'] = {};
  for (const [slug, m] of Object.entries(config.machines || {})) {
    nextMachines[slug] = {
      ...m,
      ...(m.images ? { images: m.images.map(replaceUrl) } : {}),
      ...(m.videos
        ? {
            videos: m.videos.map((v) => ({
              ...v,
              url: replaceUrl(v.url),
              ...(v.thumbnail ? { thumbnail: replaceUrl(v.thumbnail) } : {}),
            })),
          }
        : {}),
    };
  }

  const nextHero: MediaOverridesConfig['heroSlides'] = {};
  for (const [idxStr, slide] of Object.entries(config.heroSlides || {})) {
    const idx = Number(idxStr);
    nextHero[idx] = {
      ...slide,
      ...(slide.img ? { img: replaceUrl(slide.img) } : {}),
    };
  }

  const nextHeroList = config.heroSlideList?.map((slide) => ({
    ...slide,
    img: replaceUrl(slide.img),
  }));

  const nextSiteImages = config.siteImages
    ? {
        ...(config.siteImages.directorHeidelberg
          ? { directorHeidelberg: replaceUrl(config.siteImages.directorHeidelberg) }
          : {}),
        ...(config.siteImages.directorPortrait
          ? { directorPortrait: replaceUrl(config.siteImages.directorPortrait) }
          : {}),
        ...(config.siteImages.aboutShowcase
          ? { aboutShowcase: replaceUrl(config.siteImages.aboutShowcase) }
          : {}),
        ...(config.siteImages.logo ? { logo: replaceUrl(config.siteImages.logo) } : {}),
      }
    : undefined;

  const nextCategories: Record<string, string> = {};
  for (const [slug, img] of Object.entries(config.categories || {})) {
    nextCategories[slug] = replaceUrl(img);
  }

  const nextOtherMachines = config.otherMachines
    ? {
        ...config.otherMachines,
        ...(config.otherMachines.photos
          ? {
              photos: config.otherMachines.photos.map((p) => ({
                ...p,
                url: replaceUrl(p.url),
              })),
            }
          : {}),
        ...(config.otherMachines.videos
          ? {
              videos: config.otherMachines.videos.map((v) => ({
                ...v,
                url: replaceUrl(v.url),
                ...(v.thumbnail ? { thumbnail: replaceUrl(v.thumbnail) } : {}),
              })),
            }
          : {}),
      }
    : undefined;

  return {
    ...config,
    updatedAt: new Date().toISOString(),
    machines: nextMachines,
    heroSlides: nextHero,
    ...(nextHeroList ? { heroSlideList: nextHeroList } : {}),
    ...(nextSiteImages ? { siteImages: nextSiteImages } : {}),
    categories: nextCategories,
    ...(nextOtherMachines ? { otherMachines: nextOtherMachines } : {}),
  };
}

/**
 * Publishes staged binary files and updated media-overrides.json directly to GitHub.
 */
export async function publishOverridesToGitHub({
  token,
  owner,
  repo,
  branch,
  config,
  stagedFiles,
  onProgress,
}: GitHubPublishParams): Promise<MediaOverridesConfig> {
  const cleanToken = token.trim();
  const headers: HeadersInit = {
    Authorization: `Bearer ${cleanToken}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };

  const getFileSha = async (repoPath: string): Promise<string | undefined> => {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}?ref=${encodeURIComponent(branch)}`,
      { headers }
    );
    if (res.status === 404) return undefined;
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `GitHub lookup failed (${res.status})`);
    }
    const data = await res.json();
    return data.sha;
  };

  const putFile = async (repoPath: string, contentBase64: string, message: string) => {
    const sha = await getFileSha(repoPath);
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message,
        content: contentBase64,
        branch,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.message || `Failed to upload ${repoPath} (${res.status})`);
    }
  };

  // Determine which staged files are actually referenced in config before uploading
  const serialized = JSON.stringify(config);
  const activeStaged = Object.values(stagedFiles).filter((item) => serialized.includes(item.previewUrl));

  for (let i = 0; i < activeStaged.length; i++) {
    const item = activeStaged[i];
    onProgress?.(`Uploading media file ${i + 1} of ${activeStaged.length}: ${item.file.name}...`);
    const b64 = await fileToBase64(item.file);
    const repoPath = `public${item.publicUrl}`; // public/assets/uploads/...
    await putFile(repoPath, b64, `Admin media upload: ${item.file.name}`);
  }

  const finalConfig = remapPreviewUrlsInConfig(config, stagedFiles);
  onProgress?.('Saving public/data/media-overrides.json to GitHub...');
  await putFile(
    'public/data/media-overrides.json',
    utf8ToBase64(JSON.stringify(finalConfig, null, 2)),
    'Admin panel: update machine photos, videos & media config'
  );

  return finalConfig;
}
