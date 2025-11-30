import type { Category, StoredConfig } from '../types';

const CONFIG_KEY = 'wpDropShotConfig';
const CATEGORY_KEY = 'wpDropShotCategories';

const defaultConfig: StoredConfig = {
  wpUrl: '',
  authType: 'applicationPassword',
  defaultStatus: 'draft',
  defaultCategoryId: null,
  lastCategorySync: null,
  authCredentials: {},
};

type StoredCategories = {
  categories: Category[];
  updatedAt: number;
};

async function readSyncStorage<T>(key: string): Promise<T | null> {
  return new Promise((resolve) => {
    chrome.storage.sync.get([key], (result) => {
      resolve((result[key] as T) ?? null);
    });
  });
}

async function writeSyncStorage<T>(key: string, value: T): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ [key]: value }, () => resolve());
  });
}

export async function getConfig(): Promise<StoredConfig> {
  const stored = await readSyncStorage<StoredConfig>(CONFIG_KEY);
  if (!stored) {
    return { ...defaultConfig };
  }

  return {
    ...defaultConfig,
    ...stored,
    authCredentials: {
      ...defaultConfig.authCredentials,
      ...stored.authCredentials,
    },
  };
}

export async function saveConfig(partial: Partial<StoredConfig>): Promise<StoredConfig> {
  const current = await getConfig();
  const next: StoredConfig = {
    ...current,
    ...partial,
    authCredentials: partial.authCredentials
      ? { ...partial.authCredentials }
      : { ...current.authCredentials },
  };

  await writeSyncStorage(CONFIG_KEY, next);
  return next;
}

export async function getCachedCategories(): Promise<StoredCategories | null> {
  return readSyncStorage<StoredCategories>(CATEGORY_KEY);
}

export async function saveCategories(categories: Category[]): Promise<void> {
  const payload: StoredCategories = {
    categories,
    updatedAt: Date.now(),
  };
  await writeSyncStorage(CATEGORY_KEY, payload);
}

export async function clearCategories(): Promise<void> {
  await writeSyncStorage(CATEGORY_KEY, { categories: [], updatedAt: 0 });
}

