# Bookflow - Phase 1 Implementation

A React Native mobile app for tracking PDF and ePub book reading progress with reading sessions, statistics, and reading goals.

## Quick Start

### Prerequisites
- **Node.js** (v18+) - [Download](https://nodejs.org/)
- **pnpm** (v10.27.0+) - `npm install -g pnpm`
- All dependencies installed: `pnpm install`

### Installation
```bash
cd bookflow
pnpm install
```

## Running the App

### Option 1: Full Native Build (Recommended for Complete Testing)

This option gives you access to all features including PDF reading via `react-native-pdf`.

#### Prerequisites
- **Android**: Android Studio with an emulator running OR a connected Android device
- **iOS** (macOS only): Xcode with an iOS simulator or connected device

#### Steps
```bash
# Generate native code (one-time setup)
pnpm prebuild

# Run on your platform
pnpm ios      # macOS only - runs on iOS Simulator
pnpm android  # Windows/Mac/Linux - runs on Android Emulator or device
```

### Option 2: Expo Development Server (Quick Preview)

Faster to set up but **no PDF support** (react-native-pdf requires native compilation).

#### Prerequisites
- **Mobile Device or Emulator**:
  - **iOS**: iPhone with Expo Go app installed OR iOS Simulator
  - **Android**: Expo Go app installed OR Android Emulator

#### Steps
```bash
# Start the dev server
pnpm start

# Scan QR code with:
# - iPhone Camera app → tap notification
# - Android: Expo Go app
```

### Option 3: Web Preview

Quick visual test in browser (PDF rendering limited, no page tracking):

```bash
pnpm web
```

Opens at `http://localhost:8081` (or next available port)

## Platform-Specific Setup

### Windows Users
| Platform | Tool Required | Installation |
|----------|---------------|--------------|
| **Android** | Android Studio | [Download](https://developer.android.com/studio) |
| **iOS** | Not supported | Need a Mac to test iOS |
| **Web** | None | Works out of the box |

### macOS Users
| Platform | Tool Required | Installation |
|----------|---------------|--------------|
| **Android** | Android Studio | [Download](https://developer.android.com/studio) |
| **iOS** | Xcode | App Store or [Download](https://developer.apple.com/xcode/) |
| **Web** | None | Works out of the box |

### Linux Users
| Platform | Tool Required | Installation |
|----------|---------------|--------------|
| **Android** | Android Studio | [Download](https://developer.android.com/studio) |
| **iOS** | Not supported | Need a Mac to test iOS |
| **Web** | None | Works out of the box |

## Testing Checklist

Once the app is running:

- [ ] **Import a Book**: Tap the "Import" button and select a PDF file
- [ ] **View Library**: See imported books displayed in a grid
- [ ] **Open Reader**: Tap a book card to open and read the PDF
- [ ] **Track Progress**: Navigate between pages - session should auto-track
- [ ] **View Details**: Tap a book card from library to see progress and stats
- [ ] **Stats Tab**: Check weekly reading chart and summary metrics
- [ ] **Goals Tab**: Set a daily reading goal and track progress

## TypeScript Compilation

Verify the project compiles without errors:
```bash
pnpm tsc --noEmit
```

Should exit with code `0` if no errors.

## Project Structure

```
├── app/                          # Expo Router screens
│   ├── (tabs)/                   # Tabbed navigation
│   │   ├── index.tsx            # Library screen
│   │   ├── stats.tsx            # Statistics screen
│   │   └── goals.tsx            # Goals screen
│   ├── reader/[id].tsx          # PDF reader
│   ├── book/[id].tsx            # Book details
│   └── _layout.tsx              # Root layout & initialization
├── lib/                          # Core utilities
│   ├── db.ts                    # SQLite database layer
│   ├── files.ts                 # File import/export
│   ├── tracker.ts               # Session tracking
│   ├── sync.ts                  # Cloud sync (Phase 2)
│   └── utils.ts                 # Helper functions
├── store/                        # State management
│   └── library.ts               # Zustand store
├── components/                   # Reusable UI components
│   ├── ProgressRing.tsx
│   ├── BookCard.tsx
│   ├── ContinueReading.tsx
│   ├── SessionItem.tsx
│   └── ImportButton.tsx
├── types/                        # TypeScript type definitions
│   └── index.ts
├── constants/                    # App constants
│   └── theme.ts
└── package.json
```

## Troubleshooting

### "No suitable Android SDK found" (Android)
- Install Android SDK via Android Studio's SDK Manager
- Set `ANDROID_HOME` environment variable pointing to SDK location

### PDF not rendering
- Ensure you're using the full native build (`pnpm prebuild && pnpm android/ios`)
- Using Expo Go doesn't support `react-native-pdf`

### Font loading issues
- App gracefully falls back to system fonts if Lora/DMSans fail to load
- Check `asets/fonts/` directory for font files

### Build errors after updating dependencies
- Clear cache: `pnpm install --force`
- Rebuild: `pnpm prebuild --clean`

## Phase 1 Features

✅ **Implemented**:
- SQLite local database with 5 tables
- Book import (PDF/ePub filenames)
- Reading session tracking with page history
- Progress visualization (rings, percentages)
- Weekly reading statistics
- Daily reading goals with streak tracking
- Responsive UI for phones and tablets
- Full TypeScript strict mode

⏸️ **Partially Complete**:
- ePub rendering (Phase 2 - needs epub.js)

❌ **Not Implemented (Phase 2+)**:
- Cloud sync with Supabase
- User authentication
- Highlights and annotations
- Collaborative reading

## Development Commands

```bash
pnpm install          # Install dependencies
pnpm start            # Start Expo dev server
pnpm ios              # Build & run on iOS Simulator
pnpm android          # Build & run on Android Emulator
pnpm web              # Run on web
pnpm prebuild         # Generate native code
pnpm tsc --noEmit     # Type check without emitting
```

## Notes

- **Android Emulator**: Requires at least 2GB RAM allocated. Start from Android Studio.
- **iOS Simulator**: Requires macOS with Xcode installed.
- **Web**: Good for quick UI testing but some features (PDF, file system) have limited support.
- **Custom Fonts**: If fonts don't load, the app uses system defaults gracefully.
