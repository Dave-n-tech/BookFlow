# Bookflow → ReadNest — Product Requirements Document

> **Phase 1: Bookflow** — Offline document reader + reading tracker for iOS & Android.
> **Phase 2: Bookflow** — Cloud sync across mobile, desktop, and web.
> **Phase 3: ReadNest** — The collaborative reading platform.
>
> This document is the complete implementation guide. Phase 1 is the active build target.
> Phases 2 and 3 are specified to ensure Phase 1 architecture decisions don't create migration debt.

---

## Table of Contents

1. [Product Vision & Phases](#1-product-vision--phases)
2. [Tech Stack](#2-tech-stack)
3. [Project Setup](#3-project-setup)
4. [Architecture Overview](#4-architecture-overview)
5. [Data Layer — SQLite Schema](#5-data-layer--sqlite-schema)
6. [File System Strategy](#6-file-system-strategy)
7. [State Management](#7-state-management)
8. [Navigation Structure](#8-navigation-structure)
9. [Screen Specifications](#9-screen-specifications)
10. [Core Components](#10-core-components)
11. [Reading Progress Tracking Logic](#11-reading-progress-tracking-logic)
12. [ePub Support](#12-epub-support)
13. [Build Order](#13-build-order)
14. [Environment & Config](#14-environment--config)
15. [Phase 2 — Cloud Sync Architecture](#15-phase-2--cloud-sync-architecture)
16. [Phase 3 — ReadNest Collaborative Platform](#16-phase-3--readnest-collaborative-platform)

---

## 1. Product Vision & Phases

### The Problem

Document readers and reading trackers have always been separate tools. Readers like Apple Books or PDF Expert are excellent for reading but treat progress as an afterthought. Tracking apps like Goodreads or StoryGraph are great for logging books but require manual input and have no connection to what you're actually reading. No single product closes this gap.

### The Vision

Build a reading product that starts as a focused local tool and grows into a collaborative platform — always keeping the reading experience and the tracking experience as one unified thing.

---

### Phase 1 — Bookflow (Local, Mobile)

**Tagline:** *Read smarter. Track automatically.*

**Platforms:** iOS, Android

**Core idea:** A document reader where progress tracking is invisible infrastructure, not a feature you have to remember to use. Open a book → session starts. Turn a page → progress saves. Close the book → session ends. Your library always reflects reality.

**Key features:**
- Import and read PDF and ePub files
- Automatic reading progress tracking (page-change events → SQLite)
- Automatic session logging (open/close lifecycle)
- Library with per-book progress and "continue reading" shortcut
- Book detail screen with reading stats and session history
- Bookmarks
- Fully offline, no accounts, no network

**Out of scope for Phase 1:**
- Accounts / authentication
- Cloud sync
- Highlights and annotations
- Social features
- Desktop app

---

### Phase 2 — Bookflow (Cloud Sync, Multi-Platform)

**Platforms:** iOS, Android, Desktop (macOS/Windows), Web

**Core idea:** Everything from Phase 1, now seamlessly synced across all your devices. Open a book on your phone, pick it up exactly where you left off on your desktop.

**Key features:**
- User accounts (email + OAuth via Supabase Auth)
- Full sync of library, reading state, sessions, and bookmarks across devices
- Desktop app (Electron or Tauri, reusing Phase 1 business logic)
- Web reader (React + react-pdf, same Supabase backend)
- Conflict resolution: last-write-wins on `updated_at` timestamp
- Offline-first: local SQLite remains the source of truth; sync is additive
- File sync: documents stored in Supabase Storage, downloaded on demand per device

**Backend:** Supabase (PostgreSQL + Auth + Storage + Realtime)

**Migration from Phase 1:** Non-breaking. The Phase 1 schema includes `updated_at` and a nullable `user_id` on every table precisely to enable this migration. Existing local data is uploaded on first sign-in.

---

### Phase 3 — ReadNest (Collaborative Reading Platform)

**Tagline:** *Read together.*

**Platforms:** All Phase 2 platforms + enhanced web experience

**Core idea:** ReadNest rebrands and expands the product into a social reading platform. The personal reading layer built in Phases 1 and 2 becomes the foundation for shared reading experiences — book clubs, reading challenges, shared annotations, and community discussion.

**Key features:**
- Book clubs: invite others to read the same book on a shared timeline
- Reading challenges: personal and community goals (e.g. "Read 24 books this year")
- Shared annotations: highlight passages, leave notes, see what others marked
- Social profiles: public reading activity, shelves, stats
- Spoiler-safe discussions: comments gated by reader progress
- Activity feed: see what people in your reading circles are reading
- Discovery: books surfaced from your network, curated lists

**Architecture note:** Phase 3 adds a social layer on top of the Phase 2 data model. The `books`, `reading_state`, `sessions`, and `bookmarks` tables are unchanged. New tables (`book_clubs`, `memberships`, `annotations`, `discussions`, etc.) reference existing entities by ID. No migration is destructive.

**Brand transition:** The app is rebranded from Bookflow to ReadNest at this phase. The Bookflow identity is retained as "Reader mode" for users who prefer a distraction-free experience.

---

## 2. Tech Stack

### Phase 1

| Concern | Library | Notes |
|---|---|---|
| Framework | React Native + Expo SDK 52 | Cross-platform iOS/Android |
| Language | TypeScript (strict mode) | All files `.tsx` or `.ts` |
| Package manager | pnpm | Requires `node-linker=hoisted` in `.npmrc` |
| Navigation | Expo Router (file-based) | Built on React Navigation v6 |
| PDF rendering | `react-native-pdf` | Native renderer, fires `onPageChanged` |
| ePub rendering | `react-native-webview` + `epub.js` | ePub served via local WebView |
| Local DB | `expo-sqlite` (v14+) | SQLite on-device, no server |
| File access | `expo-document-picker` + `expo-file-system` | Import files, copy to app storage |
| State | Zustand | Lightweight, no boilerplate |
| UI components | Custom only | No UI library dependency |
| Icons | `@expo/vector-icons` (Ionicons) | Bundled with Expo |

### Phase 2 additions

| Concern | Library | Notes |
|---|---|---|
| Backend | Supabase | PostgreSQL + Auth + Storage + Realtime |
| Supabase client | `@supabase/supabase-js` | Same client on all platforms |
| Desktop shell | Electron or Tauri | Wraps the React/RN web output |
| Web PDF | `react-pdf` | Web equivalent of react-native-pdf |
| Auth UI | Custom (Supabase Auth) | Email + Google + Apple sign-in |

### Phase 3 additions

| Concern | Library | Notes |
|---|---|---|
| Realtime | Supabase Realtime | Live activity feed, club updates |
| Push notifications | Expo Notifications | Club updates, reading reminders |
| Rich text | `@tiptap/react` | Annotation and discussion editor |

---

## 3. Project Setup

### Initial scaffold

```bash
npx create-expo-app bookflow --template blank-typescript
cd bookflow
```

### `.npmrc` (required for pnpm + React Native)

Create this file at the project root **before installing anything**:

```
node-linker=hoisted
shamefully-hoist=true
```

### Install dependencies

```bash
pnpm install

pnpm add expo-sqlite expo-document-picker expo-file-system react-native-pdf react-native-webview zustand react-native-svg

pnpm add -D @types/react @types/react-native
```

### Prebuild (required for react-native-pdf)

`react-native-pdf` requires native code. Run:

```bash
npx expo prebuild
```

This generates the `ios/` and `android/` directories. After this, use:

```bash
npx expo run:ios
npx expo run:android
```

instead of `npx expo start`.

### Required permissions

In `app.json`:

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "UIFileSharingEnabled": true,
        "LSSupportsOpeningDocumentsInPlace": true
      }
    },
    "android": {
      "permissions": [
        "READ_EXTERNAL_STORAGE"
      ]
    }
  }
}
```

---

## 4. Architecture Overview

```
bookflow/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx           # Library screen
│   │   ├── stats.tsx           # Reading stats
│   │   └── goals.tsx           # Daily goals
│   ├── reader/[id].tsx         # Full-screen reader (modal)
│   ├── book/[id].tsx           # Book details + session log
│   └── _layout.tsx             # Root layout — DB init here
│
├── components/
│   ├── BookCard.tsx
│   ├── ContinueReading.tsx
│   ├── ProgressRing.tsx
│   ├── SessionItem.tsx
│   └── ImportButton.tsx
│
├── lib/
│   ├── db.ts                   # SQLite schema + all query functions
│   ├── files.ts                # File import, copy to app storage, metadata
│   ├── tracker.ts              # Session start/stop, page-change handler
│   ├── epub.ts                 # epub.js bridge utilities
│   └── sync.ts                 # STUB in Phase 1 — implemented in Phase 2
│
├── store/
│   └── library.ts              # Zustand store
│
├── constants/
│   └── theme.ts
│
└── assets/
    └── covers/
```

### Offline-first principle (all phases)

SQLite on the device is always the source of truth. In Phase 1 it is the only store. In Phase 2, Supabase is a sync target — reads always hit SQLite first, writes go to SQLite first and sync to Supabase in the background. The app must be fully functional with no network connection in all phases.

### Cross-platform migration path (Phase 2)

The `lib/` and `store/` directories are framework-agnostic TypeScript. When adding desktop and web:

| Layer | Mobile (Phase 1) | Desktop/Web (Phase 2) |
|---|---|---|
| Router | Expo Router | React Router |
| SQLite | `expo-sqlite` | `better-sqlite3` (desktop) / Supabase direct (web) |
| PDF renderer | `react-native-pdf` | `react-pdf` |
| File system | `expo-file-system` | Node.js `fs` / browser File API |
| State (Zustand) | **unchanged** | **unchanged** |
| DB query functions (`lib/db.ts`) | **unchanged** | **unchanged** |
| Tracker logic (`lib/tracker.ts`) | **unchanged** | **unchanged** |

---

## 5. Data Layer — SQLite Schema

> **Important:** The schema is sync-ready from day one. `updated_at` timestamps and a nullable
> `user_id` are included in Phase 1 even though they are unused until Phase 2. This avoids a
> destructive migration later.

### Initialization

Call `initDB()` once in the root layout (`app/_layout.tsx`) before rendering any screen.

### Schema

```sql
-- Books imported into the library
CREATE TABLE IF NOT EXISTS books (
  id           TEXT PRIMARY KEY,
  user_id      TEXT,                   -- NULL in Phase 1; populated after sign-in in Phase 2
  title        TEXT NOT NULL,
  author       TEXT,
  file_path    TEXT NOT NULL,
  format       TEXT NOT NULL,          -- 'pdf' | 'epub'
  total_pages  INTEGER DEFAULT 0,      -- 0 = unknown (ePub)
  cover_path   TEXT,
  date_added   INTEGER NOT NULL,       -- Unix timestamp (ms)
  updated_at   INTEGER NOT NULL        -- Unix timestamp (ms) — updated on every write
);

-- Live reading state — one row per book
CREATE TABLE IF NOT EXISTS reading_state (
  book_id       TEXT PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
  current_page  INTEGER DEFAULT 1,
  last_read_at  INTEGER,
  status        TEXT DEFAULT 'unread', -- 'unread' | 'reading' | 'completed'
  updated_at    INTEGER NOT NULL
);

-- Reading sessions — one row per open/close cycle
CREATE TABLE IF NOT EXISTS sessions (
  id           TEXT PRIMARY KEY,
  book_id      TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  started_at   INTEGER NOT NULL,
  ended_at     INTEGER,                -- NULL = session still open
  start_page   INTEGER NOT NULL,
  end_page     INTEGER,
  duration_ms  INTEGER,
  updated_at   INTEGER NOT NULL
);

-- Bookmarks
CREATE TABLE IF NOT EXISTS bookmarks (
  id          TEXT PRIMARY KEY,
  book_id     TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page        INTEGER NOT NULL,
  label       TEXT,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

-- Unused in Phase 1. Phase 2: tracks last successful sync timestamp per table.
CREATE TABLE IF NOT EXISTS sync_state (
  table_name     TEXT PRIMARY KEY,
  last_synced_at INTEGER NOT NULL DEFAULT 0
);
```

### Query functions in `lib/db.ts`

```ts
// Books
getAllBooks(): Promise<Book[]>
getBookById(id: string): Promise<Book | null>
insertBook(book: Omit<Book, 'date_added' | 'updated_at'>): Promise<void>
deleteBook(id: string): Promise<void>

// Reading state
getReadingState(bookId: string): Promise<ReadingState | null>
upsertReadingState(bookId: string, page: number, status?: ReadingStatus): Promise<void>

// Sessions
startSession(bookId: string, startPage: number): Promise<string>
endSession(sessionId: string, endPage: number): Promise<void>
getSessionsForBook(bookId: string): Promise<Session[]>
getBookStats(bookId: string): Promise<BookStats>

// Bookmarks
getBookmarks(bookId: string): Promise<Bookmark[]>
addBookmark(bookId: string, page: number, label?: string): Promise<void>
deleteBookmark(id: string): Promise<void>
```

All writes must set `updated_at = Date.now()`. This is critical for Phase 2 sync correctness.

### TypeScript types

```ts
// types/index.ts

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
```

---

## 6. File System Strategy

### Import flow

1. User taps "Import" → `expo-document-picker` opens native file picker (PDF/ePub MIME types).
2. Copy from temporary URI to permanent app storage:

```ts
// lib/files.ts
import * as FileSystem from 'expo-file-system';

const BOOKS_DIR = FileSystem.documentDirectory + 'books/';

export async function importFile(tempUri: string, fileName: string): Promise<string> {
  await FileSystem.makeDirectoryAsync(BOOKS_DIR, { intermediates: true });
  const dest = BOOKS_DIR + fileName;
  await FileSystem.copyAsync({ from: tempUri, to: dest });
  return dest;
}
```

3. Generate UUID, insert into `books` and `reading_state`.

### Metadata extraction

- PDF: use `react-native-pdf`'s `numberOfPages` callback for `total_pages`. Parse title/author from filename as fallback.
- ePub: parse `content.opf` inside the ZIP for `<dc:title>` and `<dc:creator>`. Store `total_pages = 0`.

### Cover extraction

- PDF: render page 1 at low resolution → save as `covers/{bookId}.jpg`
- ePub: extract cover from `content.opf` → `<meta name="cover">`
- Fallback: colored rectangle + first letter of title, generated from book ID hash

### Phase 2 note

In Phase 2, files are also uploaded to Supabase Storage at `{userId}/books/{bookId}.{ext}`. On a new device, the file downloads on demand when the user first opens the book. A `file_synced` boolean on `books` tracks upload status.

---

## 7. State Management

### Zustand store — `store/library.ts`

```ts
interface LibraryStore {
  books: Book[];
  readingStates: Record<string, ReadingState>;

  loadLibrary: () => Promise<void>;
  importBook: (uri: string, fileName: string) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  updatePage: (bookId: string, page: number) => void;

  activeSessionId: string | null;
  startSession: (bookId: string, page: number) => Promise<void>;
  endSession: (bookId: string, page: number) => Promise<void>;
}
```

The store mirrors the DB and handles optimistic UI updates. All persistence goes through `lib/db.ts`. The sync layer (`lib/sync.ts`) runs independently.

---

## 8. Navigation Structure

```
/ (root layout)
└── (tabs)/
    ├── index       → Library
    ├── stats       → Reading stats
    └── goals       → Goals
└── reader/[id]     → Full-screen reader (fullScreenModal)
└── book/[id]       → Book details
```

```tsx
// app/_layout.tsx
<Stack>
  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
  <Stack.Screen name="reader/[id]" options={{ presentation: 'fullScreenModal', headerShown: false }} />
  <Stack.Screen name="book/[id]"   options={{ headerShown: false }} />
</Stack>
```

---

## 9. Screen Specifications

### 9.1 Library Screen (`app/(tabs)/index.tsx`)

**Layout:**
- Header: "Bookflow" title, "N books in progress" subtitle, Import button
- Search bar (client-side filter on title/author)
- Filter tabs: All · Reading · Completed · Want to read
- "Continue reading" card (most recently read book) — hidden if none started
- 3-column book grid with ProgressRing on each card

**Behaviors:**
- Tap "Continue reading" → `reader/[id]`
- Tap BookCard → `book/[id]`
- Long-press BookCard → action sheet: Open · Book details · Delete
- Re-fetch library on screen focus via `useFocusEffect`
- Empty state: illustration + "No books yet. Tap Import to add your first."

---

### 9.2 Reader Screen (`app/reader/[id].tsx`)

**Layout:**
- Minimal header: back, title (truncated), menu (⋯)
- Full-screen document (PDF or ePub)
- Footer: progress bar, page counter, session timer badge, bookmark button

**Behaviors:**
- Mount → `store.startSession(bookId, currentPage)`
- Unmount → `store.endSession(bookId, currentPage)`
- Page change → `debouncedSave(newPage)` (1s debounce)
- App background → end session; app foreground → start new session (see Section 11)
- Menu reveals: bookmarks list, go-to-page input

**PDF renderer:**

```tsx
<Pdf
  source={{ uri: book.filePath, cache: false }}
  page={readingState.currentPage}
  onPageChanged={(page, totalPages) => {
    handlePageChange(page);
    if (book.totalPages === 0) updateTotalPages(totalPages);
  }}
  style={{ flex: 1 }}
/>
```

---

### 9.3 Book Details Screen (`app/book/[id].tsx`)

- Cover, title, author, large progress %, progress bar
- Stats grid (2×2): Total read time · Sessions · Avg pages/session · Bookmarks
- Session history list (newest first): date, page range, duration, pages gained
- "Continue reading" button

---

### 9.4 Stats Screen (`app/(tabs)/stats.tsx`)

- Summary cards: total books, total read time, reading streak, books completed
- "This week" bar chart: pages per day (7 bars) — custom `View`-based component, no library needed
- Completed books list with completion date

---

### 9.5 Goals Screen (`app/(tabs)/goals.tsx`)

- Daily page goal input
- Today's progress vs. goal (large ProgressRing)
- Current streak + longest streak

"Pages read today" = sum of `(end_page - start_page)` for sessions where `started_at` falls within today.

---

## 10. Core Components

### `ProgressRing.tsx`

```tsx
interface ProgressRingProps {
  percentage: number;   // 0–100
  size: number;
  strokeWidth?: number; // default 3
  color?: string;
  showLabel?: boolean;
}
```

Uses `react-native-svg`. Circumference = `2 * Math.PI * radius`. Dash offset = `circumference * (1 - pct / 100)`.

### `BookCard.tsx`

```tsx
interface BookCardProps {
  book: Book;
  readingState: ReadingState | null;
  onPress: () => void;
  onLongPress: () => void;
}
```

Width = `(screenWidth - horizontalPadding) / 3`. Shows cover (or placeholder), title, author, ProgressRing bottom-right.

### `SessionItem.tsx`

```tsx
interface SessionItemProps {
  session: Session;
}
```

Formats duration as "Xh Ym" or "Xm". Date formatted relative: Today / Yesterday / Apr 22.

---

## 11. Reading Progress Tracking Logic

Implemented in `lib/tracker.ts`. This is the product's core differentiator.

### Session lifecycle

```ts
export async function beginSession(bookId: string, currentPage: number): Promise<string> {
  const sessionId = generateUUID();
  await db.startSession(bookId, currentPage);
  return sessionId;
}

export async function finishSession(sessionId: string, finalPage: number): Promise<void> {
  await db.endSession(sessionId, finalPage);
}
```

### App backgrounding

```ts
useEffect(() => {
  const sub = AppState.addEventListener('change', (nextState) => {
    if (nextState === 'background' || nextState === 'inactive') {
      finishSession(sessionId, currentPage);
      setSessionActive(false);
    } else if (nextState === 'active' && !sessionActive) {
      beginSession(bookId, currentPage).then(id => {
        setSessionId(id);
        setSessionActive(true);
      });
    }
  });
  return () => sub.remove();
}, [currentPage, sessionId, sessionActive]);
```

### Page change debounce

```ts
const debouncedSave = useMemo(
  () => debounce((page: number) => {
    db.upsertReadingState(bookId, page);
    store.updatePage(bookId, page);
  }, 1000),
  [bookId]
);
```

---

## 12. ePub Support

`WebView` + local `epub.min.js` asset. Download from [epub.js releases](https://github.com/futurepress/epub.js/) → place at `assets/epub.min.js`.

```tsx
<WebView
  source={{ html: getEpubHtml(book.filePath) }}
  originWhitelist={['*']}
  allowFileAccess
  allowFileAccessFromFileURLs
  onMessage={(e) => {
    const { type, page } = JSON.parse(e.nativeEvent.data);
    if (type === 'pageChanged') onPageChange(page);
  }}
/>
```

Map CFI location strings to sequential integers for consistency with the PDF tracker. Display progress as "Location X of Y". Scope v1 to reflowable ePubs only.

---

## 13. Build Order

1. DB schema + query functions (`lib/db.ts`)
2. File import (`lib/files.ts`) — test without UI first
3. Library screen — grid, import, placeholder covers
4. PDF reader — render, page events, confirm DB writes
5. Progress tracking — session lifecycle, verify `sessions` rows
6. Book details screen — stats, session list
7. Continue reading — wire hero card
8. ePub reader — WebView + epub.js bridge
9. Stats screen — bar chart from sessions
10. Goals screen — daily goal, streak
11. Polish — animations, empty states, error states, loading skeletons

---

## 14. Environment & Config

### `constants/theme.ts`

```ts
export const colors = {
  background:  '#FAF7F2',
  surface:     '#FFFFFF',
  ink:         '#1A1714',
  inkMuted:    '#4A4540',
  inkSubtle:   '#8A847E',
  warm:        '#E8DFD0',
  border:      '#E2D9CE',
  accent:      '#C4622D',
  accentLight: '#E8A87C',
  green:       '#3D6B4F',
};

export const fonts  = { serif: 'Lora', sans: 'DMSans' };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius  = { sm: 8, md: 12, lg: 16, xl: 24 };
```

Load `Lora` and `DM_Sans` via `expo-font` in the root layout. Show `SplashScreen` until fonts are ready. No `.env` needed in Phase 1 — no secrets or API keys.

---

## 15. Phase 2 — Cloud Sync Architecture

> Not built in Phase 1. Documented here so Phase 1 decisions (UUIDs, `updated_at`,
> nullable `user_id`) make sense in context.

### Backend: Supabase

- **Database:** PostgreSQL — same schema as SQLite, same SQL queries
- **Auth:** Email + Google + Apple via Supabase Auth
- **Storage:** Book files at `{userId}/books/{bookId}.{ext}`
- **Realtime:** Postgres CDC — used in Phase 3 for live activity

### Sync strategy: offline-first, last-write-wins

1. SQLite is always the source of truth. All reads and writes hit SQLite first.
2. A background worker (`lib/sync.ts`) runs on app open and when network becomes available.
3. **Push:** `SELECT * FROM <table> WHERE updated_at > last_synced_at` → upsert to Supabase
4. **Pull:** fetch remote rows newer than `last_synced_at` → upsert into SQLite
5. **Conflict:** row with higher `updated_at` wins
6. **After sync:** update `sync_state.last_synced_at` per table

### First sign-in migration

When a Phase 1 user creates an account: populate `user_id` on all local rows, run full push sync, initialize `sync_state`.

### File sync

Files download on demand — show the book in the library immediately (metadata syncs first), download the file only when the user first opens it on a new device.

### Desktop app

Electron or Tauri shell. Replace `expo-sqlite` with `better-sqlite3` and `expo-file-system` with Node.js `fs`. All Zustand stores, `lib/db.ts`, and `lib/tracker.ts` are unchanged.

---

## 16. Phase 3 — ReadNest Collaborative Platform

> Not built in Phase 2. Documented here to show how the Phase 1/2 schema
> serves as the foundation for the social layer.

### Brand

Rebranded from **Bookflow** to **ReadNest**. The reader/tracker experience becomes "Reader mode" within ReadNest.

### Additional tables (Supabase only — not in SQLite)

```sql
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id),
  username      TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  avatar_url    TEXT,
  bio           TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE follows (
  follower_id   UUID REFERENCES profiles(id),
  following_id  UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (follower_id, following_id)
);

CREATE TABLE book_clubs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT,
  owner_id        UUID REFERENCES profiles(id),
  book_id         TEXT NOT NULL,   -- references books.id
  target_end_date DATE,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE memberships (
  club_id    UUID REFERENCES book_clubs(id),
  user_id    UUID REFERENCES profiles(id),
  role       TEXT DEFAULT 'member',  -- 'owner' | 'member'
  joined_at  TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (club_id, user_id)
);

CREATE TABLE annotations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES profiles(id),
  book_id       TEXT NOT NULL,
  page          INTEGER NOT NULL,
  selected_text TEXT,
  note          TEXT,
  color         TEXT DEFAULT 'yellow',
  is_public     BOOLEAN DEFAULT false,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- Discussion threads, optionally scoped to a club
CREATE TABLE discussions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id      TEXT NOT NULL,
  club_id      UUID REFERENCES book_clubs(id),  -- NULL = general book discussion
  author_id    UUID REFERENCES profiles(id),
  body         TEXT NOT NULL,
  spoiler_page INTEGER,   -- discussion hidden until reader's current_page >= this value
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE replies (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discussion_id  UUID REFERENCES discussions(id),
  author_id      UUID REFERENCES profiles(id),
  body           TEXT NOT NULL,
  created_at     TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE challenges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT,
  goal_type   TEXT NOT NULL,  -- 'books_count' | 'pages_count' | 'specific_books'
  goal_value  INTEGER,
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  is_public   BOOLEAN DEFAULT true,
  creator_id  UUID REFERENCES profiles(id)
);

CREATE TABLE challenge_participants (
  challenge_id  UUID REFERENCES challenges(id),
  user_id       UUID REFERENCES profiles(id),
  joined_at     TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (challenge_id, user_id)
);
```

### Spoiler-safe discussions

The `spoiler_page` column means a discussion is only visible to a reader once `reading_state.current_page >= spoiler_page`. Enforced at query time — the API returns only discussions the reader is allowed to see based on their progress. This is ReadNest's signature social feature.

### Activity feed

Derived from public `reading_state` updates, `annotations`, and `discussions` from followed users. Powered by Supabase Realtime subscriptions on those tables.

---

*End of PRD. This document covers all three product phases. Only Phase 1 is the active build target. Phases 2 and 3 are documented here to ensure no architectural decisions made in Phase 1 create unnecessary migration debt.*
