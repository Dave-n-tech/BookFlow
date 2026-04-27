import { create } from 'zustand';
import { Book, ReadingState } from '../types/index';
import * as db from '../lib/db';
import * as files from '../lib/files';
import { generateUUID } from '../lib/utils';

interface LibraryStore {
  books: Book[];
  readingStates: Record<string, ReadingState>;
  activeSessionId: string | null;
  activeBookId: string | null;

  loadLibrary: () => Promise<void>;
  importBook: (uri: string, fileName: string, format: 'pdf' | 'epub') => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  updatePage: (bookId: string, page: number) => Promise<void>;
  updateTotalPages: (bookId: string, totalPages: number) => Promise<void>;

  startSession: (bookId: string, page: number) => Promise<void>;
  endSession: (bookId: string, page: number) => Promise<void>;
}

export const useLibraryStore = create<LibraryStore>((set, get) => ({
  books: [],
  readingStates: {},
  activeSessionId: null,
  activeBookId: null,

  loadLibrary: async () => {
    const books = await db.getAllBooks();
    const readingStates: Record<string, ReadingState> = {};

    for (const book of books) {
      const state = await db.getReadingState(book.id);
      if (state) {
        readingStates[book.id] = state;
      }
    }

    set({ books, readingStates });
  },

  importBook: async (uri: string, fileName: string, format: 'pdf' | 'epub') => {
    const bookId = generateUUID();
    const { title, author } = files.extractMetadataFromFileName(fileName);
    
    // Import file to app storage
    const filePath = await files.importFile(uri, fileName);
    
    // Generate placeholder cover path
    const coverPath = await files.generatePlaceholderCover(bookId, title);
    
    // Insert into database
    await db.insertBook(bookId, title, author, filePath, format, 0, coverPath);
    
    // Reload library
    await get().loadLibrary();
  },

  deleteBook: async (id: string) => {
    const book = await db.getBookById(id);
    if (book) {
      await files.deleteBook(book.filePath);
    }
    await db.deleteBook(id);
    await get().loadLibrary();
  },

  updatePage: async (bookId: string, page: number) => {
    await db.upsertReadingState(bookId, page, 'reading');
    await get().loadLibrary();
  },

  updateTotalPages: async (bookId: string, totalPages: number) => {
    await db.updateBookTotalPages(bookId, totalPages);
    await get().loadLibrary();
  },

  startSession: async (bookId: string, page: number) => {
    const sessionId = await db.startSession(bookId, page);
    set({ activeSessionId: sessionId, activeBookId: bookId });
  },

  endSession: async (bookId: string, page: number) => {
    const state = get();
    if (state.activeSessionId) {
      await db.endSession(state.activeSessionId, page);
    }
    await db.upsertReadingState(bookId, page, 'reading');
    set({ activeSessionId: null, activeBookId: null });
    await get().loadLibrary();
  },
}));
