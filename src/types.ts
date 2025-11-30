export type AuthType = 'applicationPassword' | 'token';
export type PostStatus = 'draft' | 'publish';

export interface AuthCredentials {
  user?: string;
  password?: string;
  token?: string;
}

export interface ExtensionConfig {
  wpUrl: string;
  authType: AuthType;
  defaultStatus: PostStatus;
  defaultCategoryId: number | null;
  lastCategorySync: number | null;
}

export interface StoredConfig extends ExtensionConfig {
  authCredentials: AuthCredentials;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export type MediaType = 'image' | 'video';

export interface MediaCandidate {
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  alt?: string;
}

export interface DetectionResult {
  title: string;
  sourceUrl: string;
  media: MediaCandidate[];
  authorSuggestion?: string;
}

export interface DraftPost {
  title: string;
  credit: string;
  status: PostStatus;
  categoryIds: number[];
  media: MediaCandidate | null;
  sourceUrl: string;
}

export interface PublishRequest {
  draft: DraftPost;
}

export interface PublishResponse {
  id: number;
  link: string;
}

