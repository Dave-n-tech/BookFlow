export type BookFormat = 'pdf' | 'epub';
export type ReadingStatus = 'unread' | 'reading' | 'completed';

export interface Book {
  id: string;
  userId: string | null;        // null in Phase 1
  title: string;
  author: string | null;
  filePath: string;
  format: BookFormat;
  totalPages: number;
  coverPath: string | null;
  dateAdded: number;
  updatedAt: number;
}

export interface ReadingState {
  bookId: string;
  currentPage: number;
  lastReadAt: number | null;
  status: ReadingStatus;
  updatedAt: number;
}

export interface Session {
  id: string;
  bookId: string;
  startedAt: number;
  endedAt: number | null;
  startPage: number;
  endPage: number | null;
  durationMs: number | null;
  updatedAt: number;
}

export interface Bookmark {
  id: string;
  bookId: string;
  page: number;
  label: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface BookStats {
  totalReadTimeMs: number;
  sessionCount: number;
  avgPagesPerSession: number;
  bookmarkCount: number;
}
