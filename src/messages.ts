import type { Category, DetectionResult, DraftPost, StoredConfig } from './types';

export type RuntimeMessage =
  | { type: 'GET_CONFIG' }
  | { type: 'SAVE_CONFIG'; payload: Partial<StoredConfig> }
  | { type: 'TEST_CONNECTION' }
  | { type: 'REFRESH_CATEGORIES' }
  | { type: 'GET_CATEGORIES' }
  | { type: 'PUBLISH_POST'; payload: DraftPost }
  | { type: 'REQUEST_PAGE_DATA' };

export interface BackgroundResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface RuntimeResponsePayloads {
  GET_CONFIG: StoredConfig | null;
  SAVE_CONFIG: StoredConfig;
  TEST_CONNECTION: true;
  REFRESH_CATEGORIES: Category[];
  GET_CATEGORIES: Category[];
  PUBLISH_POST: { id: number; link: string };
  REQUEST_PAGE_DATA: DetectionResult | null;
}

export type ContentScriptMessage =
  | { type: 'COLLECT_PAGE_DATA' }
  | { type: 'PAGE_DATA_RESPONSE'; payload: DetectionResult | null };

