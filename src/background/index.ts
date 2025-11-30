import type { RuntimeMessage } from '../messages';
import type { Category, DraftPost, StoredConfig } from '../types';
import {
  getCachedCategories,
  getConfig,
  saveCategories as persistCategories,
  saveConfig,
} from '../storage/configStore';
import { fetchCategories, publishDraft, testConnection } from '../wp/apiClient';

type Response<T> = { ok: boolean; data?: T; error?: string };

const success = <T>(data?: T): Response<T> => ({ ok: true, data });
const failure = <T>(error: unknown): Response<T> => ({
  ok: false,
  error: error instanceof Error ? error.message : String(error),
});

async function ensureConfigReady(): Promise<StoredConfig> {
  const config = await getConfig();
  if (!config.wpUrl) {
    throw new Error('Configure your WordPress URL in Settings first.');
  }
  return config;
}

async function refreshCategories(): Promise<Category[]> {
  const config = await ensureConfigReady();
  const categories = await fetchCategories(config);
  await persistCategories(categories);
  await saveConfig({ lastCategorySync: Date.now() } as Partial<StoredConfig>);
  return categories;
}

async function handleMessage(message: RuntimeMessage): Promise<Response<unknown>> {
  switch (message.type) {
    case 'GET_CONFIG': {
      const config = await getConfig();
      return success(config);
    }
    case 'SAVE_CONFIG': {
      const updated = await saveConfig(message.payload);
      return success(updated);
    }
    case 'TEST_CONNECTION': {
      const config = await ensureConfigReady();
      await testConnection(config);
      return success(true);
    }
    case 'REFRESH_CATEGORIES': {
      const categories = await refreshCategories();
      return success(categories);
    }
    case 'GET_CATEGORIES': {
      const cache = await getCachedCategories();
      return success(cache?.categories ?? []);
    }
    case 'PUBLISH_POST': {
      const config = await ensureConfigReady();
      const draft: DraftPost = message.payload;
      if (!draft.title.trim()) {
        throw new Error('Title is required.');
      }
      if (!draft.categoryIds.length) {
        throw new Error('Select at least one category.');
      }
      const result = await publishDraft(config, draft);
      return success(result);
    }
    case 'REQUEST_PAGE_DATA': {
      const pageData = await requestPageData();
      return success(pageData);
    }
    default:
      return success(undefined);
  }
}

function sendMessageToTab<T>(tabId: number, payload: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, payload, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response as T);
    });
  });
}

function queryActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(tabs[0]);
    });
  });
}

async function requestPageData() {
  const tab = await queryActiveTab();
  if (!tab?.id) {
    throw new Error('No active tab detected.');
  }
  const response = await sendMessageToTab<{ payload: unknown }>(tab.id, { type: 'COLLECT_PAGE_DATA' });
  return response?.payload ?? null;
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  handleMessage(message)
    .then((result) => sendResponse(result))
    .catch((error) => sendResponse(failure(error)));
  return true;
});

