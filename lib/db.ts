import * as SQLite from 'expo-sqlite';
import { Book, ReadingState, Session, Bookmark, BookStats, BookFormat, ReadingStatus } from '../types/index';

let db: SQLite.SQLiteDatabase | null = null;

export async function initDB(): Promise<void> {
  db = await SQLite.openDatabaseAsync('bookflow.db');
  
  // Create tables
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS books (
      id           TEXT PRIMARY KEY,
      user_id      TEXT,
      title        TEXT NOT NULL,
      author       TEXT,
      file_path    TEXT NOT NULL,
      format       TEXT NOT NULL,
      total_pages  INTEGER DEFAULT 0,
      cover_path   TEXT,
      date_added   INTEGER NOT NULL,
      updated_at   INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reading_state (
      book_id       TEXT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
      current_page  INTEGER DEFAULT 1,
      last_read_at  INTEGER,
      status        TEXT DEFAULT 'unread',
      updated_at    INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id           TEXT PRIMARY KEY,
      book_id      TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      started_at   INTEGER NOT NULL,
      ended_at     INTEGER,
      start_page   INTEGER NOT NULL,
      end_page     INTEGER,
      duration_ms  INTEGER,
      updated_at   INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookmarks (
      id          TEXT PRIMARY KEY,
      book_id     TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      page        INTEGER NOT NULL,
      label       TEXT,
      created_at  INTEGER NOT NULL,
      updated_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_state (
      table_name     TEXT PRIMARY KEY,
      last_synced_at INTEGER NOT NULL DEFAULT 0
    );
  `);
}

// Books
export async function getAllBooks(): Promise<Book[]> {
  if (!db) throw new Error('Database not initialized');
  
  const rows = await db.getAllAsync<any>(`
    SELECT * FROM books ORDER BY updated_at DESC
  `);
  
  return rows.map((row: any) => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    author: row.author,
    filePath: row.file_path,
    format: row.format as BookFormat,
    totalPages: row.total_pages,
    coverPath: row.cover_path,
    dateAdded: row.date_added,
    updatedAt: row.updated_at,
  }));
}

export async function getBookById(id: string): Promise<Book | null> {
  if (!db) throw new Error('Database not initialized');
  
  const row = await db.getFirstAsync<any>(`
    SELECT * FROM books WHERE id = ?
  `, [id]);
  
  if (!row) return null;
  
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    author: row.author,
    filePath: row.file_path,
    format: row.format as BookFormat,
    totalPages: row.total_pages,
    coverPath: row.cover_path,
    dateAdded: row.date_added,
    updatedAt: row.updated_at,
  };
}

export async function insertBook(
  id: string,
  title: string,
  author: string | null,
  filePath: string,
  format: BookFormat,
  totalPages: number,
  coverPath: string | null
): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  const now = Date.now();
  await db.runAsync(`
    INSERT INTO books (id, title, author, file_path, format, total_pages, cover_path, date_added, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [id, title, author, filePath, format, totalPages, coverPath, now, now]);
  
  // Create reading state
  await db.runAsync(`
    INSERT INTO reading_state (book_id, current_page, status, updated_at)
    VALUES (?, 1, 'unread', ?)
  `, [id, now]);
}

export async function deleteBook(id: string): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  await db.runAsync(`
    DELETE FROM books WHERE id = ?
  `, [id]);
}

export async function updateBookTotalPages(id: string, totalPages: number): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  const now = Date.now();
  await db.runAsync(`
    UPDATE books SET total_pages = ?, updated_at = ? WHERE id = ?
  `, [totalPages, now, id]);
}

// Reading state
export async function getReadingState(bookId: string): Promise<ReadingState | null> {
  if (!db) throw new Error('Database not initialized');
  
  const row = await db.getFirstAsync<any>(`
    SELECT * FROM reading_state WHERE book_id = ?
  `, [bookId]);
  
  if (!row) return null;
  
  return {
    bookId: row.book_id,
    currentPage: row.current_page,
    lastReadAt: row.last_read_at,
    status: row.status as ReadingStatus,
    updatedAt: row.updated_at,
  };
}

export async function upsertReadingState(
  bookId: string,
  page: number,
  status?: ReadingStatus
): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  const now = Date.now();
  const existingState = await getReadingState(bookId);
  
  if (existingState) {
    const newStatus = status || existingState.status;
    await db.runAsync(`
      UPDATE reading_state
      SET current_page = ?, last_read_at = ?, status = ?, updated_at = ?
      WHERE book_id = ?
    `, [page, now, newStatus, now, bookId]);
  } else {
    await db.runAsync(`
      INSERT INTO reading_state (book_id, current_page, last_read_at, status, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `, [bookId, page, now, status || 'reading', now]);
  }
}

// Sessions
export async function startSession(bookId: string, startPage: number): Promise<string> {
  if (!db) throw new Error('Database not initialized');
  
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = Date.now();
  
  await db.runAsync(`
    INSERT INTO sessions (id, book_id, started_at, start_page, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `, [sessionId, bookId, now, startPage, now]);
  
  return sessionId;
}

export async function endSession(sessionId: string, endPage: number): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  const now = Date.now();
  
  const session = await db.getFirstAsync<any>(`
    SELECT started_at, start_page FROM sessions WHERE id = ?
  `, [sessionId]);
  
  if (!session) throw new Error('Session not found');
  
  const durationMs = now - session.started_at;
  
  await db.runAsync(`
    UPDATE sessions
    SET ended_at = ?, end_page = ?, duration_ms = ?, updated_at = ?
    WHERE id = ?
  `, [now, endPage, durationMs, now, sessionId]);
  
  // Update reading state status
  const sessionData = await db.getFirstAsync<any>('SELECT book_id FROM sessions WHERE id = ?', [sessionId]);
  if (sessionData) {
    await upsertReadingState(sessionData.book_id, endPage, 'reading');
  }
}

export async function getSessionsForBook(bookId: string): Promise<Session[]> {
  if (!db) throw new Error('Database not initialized');
  
  const rows = await db.getAllAsync<any>(`
    SELECT * FROM sessions WHERE book_id = ? ORDER BY started_at DESC
  `, [bookId]);
  
  return rows.map((row: any) => ({
    id: row.id,
    bookId: row.book_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    startPage: row.start_page,
    endPage: row.end_page,
    durationMs: row.duration_ms,
    updatedAt: row.updated_at,
  }));
}

export async function getBookStats(bookId: string): Promise<BookStats> {
  if (!db) throw new Error('Database not initialized');
  
  const sessions = await getSessionsForBook(bookId);
  
  const completedSessions = sessions.filter(s => s.endedAt !== null);
  const totalReadTimeMs = completedSessions.reduce((acc, s) => acc + (s.durationMs || 0), 0);
  const sessionCount = completedSessions.length;
  
  let avgPagesPerSession = 0;
  if (sessionCount > 0) {
    const totalPages = completedSessions.reduce((acc, s) => acc + (s.endPage ? Math.max(0, s.endPage - s.startPage) : 0), 0);
    avgPagesPerSession = Math.round(totalPages / sessionCount);
  }
  
  const bookmarks = await getBookmarks(bookId);
  const bookmarkCount = bookmarks.length;
  
  return {
    totalReadTimeMs,
    sessionCount,
    avgPagesPerSession,
    bookmarkCount,
  };
}

// Bookmarks
export async function getBookmarks(bookId: string): Promise<Bookmark[]> {
  if (!db) throw new Error('Database not initialized');
  
  const rows = await db.getAllAsync<any>(`
    SELECT * FROM bookmarks WHERE book_id = ? ORDER BY page ASC
  `, [bookId]);
  
  return rows.map((row: any) => ({
    id: row.id,
    bookId: row.book_id,
    page: row.page,
    label: row.label,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function addBookmark(bookId: string, page: number, label?: string): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  const bookmarkId = `bookmark_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = Date.now();
  
  await db.runAsync(`
    INSERT INTO bookmarks (id, book_id, page, label, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [bookmarkId, bookId, page, label || null, now, now]);
}

export async function deleteBookmark(id: string): Promise<void> {
  if (!db) throw new Error('Database not initialized');
  
  await db.runAsync(`
    DELETE FROM bookmarks WHERE id = ?
  `, [id]);
}
