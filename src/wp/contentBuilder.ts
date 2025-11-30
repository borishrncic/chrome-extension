import type { DraftPost } from '../types';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function buildPostContent(draft: DraftPost): string {
  const parts: string[] = [];

  if (draft.media) {
    if (draft.media.type === 'image') {
      parts.push(
        `<figure><img src="${draft.media.url}" alt="${escapeHtml(
          draft.title,
        )}" loading="lazy" /></figure>`,
      );
    } else {
      parts.push(`<p>${draft.media.url}</p>`);
    }
  }

  if (draft.credit.trim()) {
    parts.push(`<p>Credit: ${escapeHtml(draft.credit.trim())}</p>`);
  }

  if (draft.sourceUrl) {
    const link = escapeHtml(draft.sourceUrl);
    parts.push(
      `<p>Source: <a href="${link}" target="_blank" rel="noopener noreferrer">${link}</a></p>`,
    );
  }

  return parts.join('\n');
}

