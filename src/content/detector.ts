import type { DetectionResult, MediaCandidate } from '../types';

const META_KEYS = [
  'og:title',
  'twitter:title',
  'title',
];

const AUTHOR_KEYS = ['og:site_name', 'author', 'twitter:creator'];

const IMAGE_META_KEYS = ['og:image', 'twitter:image', 'twitter:image:src'];
const VIDEO_META_KEYS = ['og:video', 'og:video:url', 'twitter:player'];

function getMetaContent(name: string): string | null {
  const element =
    document.querySelector<HTMLMetaElement>(`meta[property="${name}"]`) ??
    document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  return element?.content ?? null;
}

function collectTitle(): string {
  for (const key of META_KEYS) {
    const value = getMetaContent(key);
    if (value) {
      return value;
    }
  }
  return document.title || '';
}

function collectAuthor(): string | undefined {
  for (const key of AUTHOR_KEYS) {
    const value = getMetaContent(key);
    if (value) {
      return value;
    }
  }
  const byline = document.querySelector('[itemprop=\"author\"], [rel=\"author\"]');
  if (byline?.textContent) {
    return byline.textContent.trim();
  }
  return undefined;
}

function pushUnique(target: MediaCandidate[], candidate: MediaCandidate): void {
  if (candidate.url && !target.some((item) => item.url === candidate.url)) {
    target.push(candidate);
  }
}

function collectMetaMedia(): MediaCandidate[] {
  const candidates: MediaCandidate[] = [];

  for (const key of IMAGE_META_KEYS) {
    const url = getMetaContent(key);
    if (url) {
      pushUnique(candidates, { type: 'image', url });
    }
  }

  for (const key of VIDEO_META_KEYS) {
    const url = getMetaContent(key);
    if (url) {
      pushUnique(candidates, { type: 'video', url, thumbnailUrl: getMetaContent('og:image') ?? undefined });
    }
  }

  return candidates;
}

function collectInlineImages(): MediaCandidate[] {
  const candidates: MediaCandidate[] = [];
  const images = Array.from(document.querySelectorAll<HTMLImageElement>('img'));
  const sorted = images.sort((a, b) => (b.width * b.height) - (a.width * a.height));

  for (const img of sorted) {
    if (!img.src) continue;
    pushUnique(candidates, {
      type: 'image',
      url: img.currentSrc || img.src,
      alt: img.alt,
    });
    if (candidates.length >= 10) break;
  }

  return candidates;
}

function collectPageMedia(): MediaCandidate[] {
  const fromMeta = collectMetaMedia();
  const inlineImages = collectInlineImages();
  return [...fromMeta, ...inlineImages];
}

export function detectContent(): DetectionResult {
  const title = collectTitle();
  const authorSuggestion = collectAuthor();
  const media = collectPageMedia();
  const sourceUrl = window.location.href;

  return {
    title,
    authorSuggestion,
    media,
    sourceUrl,
  };
}

