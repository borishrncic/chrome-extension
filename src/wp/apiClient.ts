import type { Category, DraftPost, StoredConfig } from '../types';
import { buildPostContent } from './contentBuilder';

const WP_NAMESPACE = '/wp-json/wp/v2';

function trimTrailingSlash(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

function buildBaseUrl(config: StoredConfig): string {
  return trimTrailingSlash(config.wpUrl) + WP_NAMESPACE;
}

function buildAuthHeaders(config: StoredConfig): HeadersInit {
  if (config.authType === 'applicationPassword') {
    const { user = '', password = '' } = config.authCredentials;
    const token = btoa(`${user}:${password}`);
    return { Authorization: `Basic ${token}` };
  }

  const { token = '' } = config.authCredentials;
  return { Authorization: `Bearer ${token}` };
}

async function wpRequest<T>(
  config: StoredConfig,
  endpoint: string,
  init?: RequestInit,
): Promise<T> {
  const url = `${buildBaseUrl(config)}${endpoint}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...buildAuthHeaders(config),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function testConnection(config: StoredConfig): Promise<void> {
  await wpRequest(config, '/posts?per_page=1');
}

export async function fetchCategories(config: StoredConfig): Promise<Category[]> {
  const categories = await wpRequest<Array<{ id: number; name: string; slug: string }>>(
    config,
    '/categories?per_page=100',
  );
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
  }));
}

export async function publishDraft(config: StoredConfig, draft: DraftPost): Promise<{ id: number; link: string }> {
  const body = {
    title: draft.title,
    content: buildPostContent(draft),
    status: draft.status,
    categories: draft.categoryIds,
  };

  const result = await wpRequest<{ id: number; link: string }>(config, '/posts', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return result;
}

