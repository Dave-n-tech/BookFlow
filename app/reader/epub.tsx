import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  AppState,
  AppStateStatus,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useLibraryStore } from '../../store/library';
import { colors, spacing, radius } from '../../constants/theme';
import { debounce } from '../../lib/utils';
import * as tracker from '../../lib/tracker';

const EPUB_HTML = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            font-family: Georgia, serif;
            font-size: 18px;
            line-height: 1.6;
            color: #1A1714;
            background-color: #FAF7F2;
            padding: 20px;
            margin: 0;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
        }
    </style>
</head>
<body>
    <div class="container">
        <p>ePub reader support is coming soon. For now, please open PDF files or use a dedicated ePub reader.</p>
    </div>
</body>
</html>
`;

export default function EpubReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { books, readingStates, updatePage, startSession, endSession } = useLibraryStore();

  const book = books.find(b => b.id === id);
  const readingState = book ? readingStates[book.id] : null;

  const [currentPage, setCurrentPage] = useState(readingState?.currentPage || 1);
  const [sessionActive, setSessionActive] = useState(true);
  const appState = useRef(AppState.currentState);
  const sessionIdRef = useRef<string | null>(null);

  // Debounced page save
  const debouncedSave = useMemo(
    () => debounce((page: number) => {
      if (book) {
        updatePage(book.id, page);
      }
    }, 1000),
    [book, updatePage]
  );

  // Start session on mount
  useEffect(() => {
    async function initSession() {
      if (book && currentPage) {
        const sessionId = await tracker.beginSession(book.id, currentPage);
        sessionIdRef.current = sessionId;
        await startSession(book.id, currentPage);
      }
    }
    initSession();

    return () => {
      // Cleanup is handled by AppState listener
    };
  }, [book]);

  // Handle app backgrounding
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  const handleAppStateChange = useCallback(async (nextAppState: AppStateStatus) => {
    if (
      appState.current.match(/inactive|background/) &&
      nextAppState === 'active'
    ) {
      // App has come to foreground
      if (!sessionActive && book && currentPage) {
        const sessionId = await tracker.beginSession(book.id, currentPage);
        sessionIdRef.current = sessionId;
        await startSession(book.id, currentPage);
        setSessionActive(true);
      }
    } else if (
      appState.current === 'active' &&
      nextAppState.match(/inactive|background/)
    ) {
      // App has gone to background
      if (sessionActive && sessionIdRef.current && book) {
        await tracker.finishSession(sessionIdRef.current, currentPage);
        await endSession(book.id, currentPage);
        setSessionActive(false);
      }
    }

    appState.current = nextAppState;
  }, [book, currentPage, sessionActive, startSession, endSession]);

  if (!book || !readingState) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Book not found</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // For v1, show placeholder
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {book.title}
        </Text>
        <TouchableOpacity onPress={() => Alert.alert('Menu', 'More options coming soon')}>
          <Ionicons name="ellipsis-vertical" size={24} color={colors.ink} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Ionicons name="file-tray" size={64} color={colors.border} />
        <Text style={styles.placeholderTitle}>ePub Support Coming Soon</Text>
        <Text style={styles.placeholderText}>
          Please use a dedicated ePub reader or open PDF files with Bookflow.
        </Text>
        <Text style={styles.placeholderSubtext}>
          ePub support will be available in the next update.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  errorText: {
    fontSize: 16,
    color: colors.ink,
    marginBottom: spacing.md,
  },
  backButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
  },
  backButtonText: {
    color: colors.surface,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
    marginHorizontal: spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  placeholderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.ink,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  placeholderText: {
    fontSize: 14,
    color: colors.inkMuted,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  placeholderSubtext: {
    fontSize: 12,
    color: colors.inkSubtle,
    textAlign: 'center',
  },
});
