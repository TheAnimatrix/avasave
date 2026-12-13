export type SaveType = 'reel' | 'post' | 'tiktok' | 'video' | 'photo' | 'link';

export interface Category {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  updatedAt: number;
}

export interface Note {
  id: string;
  text: string;
  at: number;
}

export interface Place {
  name: string;
  lat: number;
  lon: number;
}

export interface Save {
  id: string;
  url: string;
  type: SaveType;
  title: string;
  creator: string;
  source: string;
  categoryId: string | null;
  subtopics: string[];
  tags: string[];
  notes: Note[];
  place: Place | null;
  favorite: boolean;
  remindAt: number | null;
  reminderId: number | null;
  createdAt: number;
  updatedAt: number;
  /** data: URL (stored on device) or a remote https URL */
  cover: string;
  coverIsCustom: boolean;
  /** a photo or video shared into the app: its copy in the app's own storage, and its kind */
  file?: string;
  fileMime?: string;
}

export interface Settings {
  weeklyNudge: boolean;
  lastBackupAt?: number | null;
}

export interface Library {
  version: 1;
  categories: Category[];
  saves: Save[];
  settings: Settings;
}

export const TYPE_LABEL: Record<SaveType, string> = {
  reel: 'Reel',
  post: 'Post',
  tiktok: 'TikTok',
  video: 'Video',
  photo: 'Photo',
  link: 'Link',
};
