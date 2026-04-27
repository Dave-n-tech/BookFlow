import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLibraryStore } from '../../store/library';
import { SessionItem } from '../../components/SessionItem';
import { ProgressRing } from '../../components/ProgressRing';
import { colors, spacing, radius } from '../../constants/theme';
import { calculateProgress, formatDuration } from '../../lib/utils';
import * as db from '../../lib/db';
import { BookStats } from '../../types/index';

export default function BookDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { books, readingStates, loadLibrary } = useLibraryStore();
  const [stats, setStats] = useState<BookStats | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);

  const book = books.find(b => b.id === id);
  const readingState = book ? readingStates[book.id] : null;

  useFocusEffect(
    useCallback(() => {
      if (book) {
        loadStats();
      }
    }, [book])
  );

  const loadStats = async () => {
    if (!book) return;
    
    try {
      const bookStats = await db.getBookStats(book.id);
      const bookSessions = await db.getSessionsForBook(book.id);
      
      setStats(bookStats);
      setSessions(bookSessions);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  if (!book || !readingState) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Book not found</Text>
      </View>
    );
  }

  const progress = calculateProgress(readingState.currentPage, book.totalPages);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Cover & Title */}
      <View style={styles.headerSection}>
        <View style={styles.coverPlaceholder}>
          <Text style={styles.coverInitial}>
            {book.title.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.titleSection}>
          <Text style={styles.title}>{book.title}</Text>
          {book.author && (
            <Text style={styles.author}>{book.author}</Text>
          )}
          <View style={styles.formatBadge}>
            <Text style={styles.formatText}>
              {book.format.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      {/* Progress */}
      <View style={styles.progressSection}>
        <View style={styles.progressVisualization}>
          <ProgressRing
            percentage={progress}
            size={120}
            color={colors.accent}
            showLabel={true}
          />
        </View>
        <View style={styles.progressDetails}>
          <Text style={styles.progressText}>
            {readingState.currentPage} of {book.totalPages || '?'} pages
          </Text>
          <Text style={styles.statusText}>
            Status: <Text style={styles.statusValue}>{readingState.status}</Text>
          </Text>
          {readingState.lastReadAt && (
            <Text style={styles.lastReadText}>
              Last read: {new Date(readingState.lastReadAt).toLocaleDateString()}
            </Text>
          )}
        </View>
      </View>

      {/* Stats Grid */}
      {stats && (
        <View style={styles.statsGrid}>
          <StatCard
            label="Total Read Time"
            value={formatDuration(stats.totalReadTimeMs)}
            icon="time"
          />
          <StatCard
            label="Sessions"
            value={stats.sessionCount.toString()}
            icon="list"
          />
          <StatCard
            label="Avg Pages/Session"
            value={stats.avgPagesPerSession.toString()}
            icon="trending-up"
          />
          <StatCard
            label="Bookmarks"
            value={stats.bookmarkCount.toString()}
            icon="bookmark"
          />
        </View>
      )}

      {/* Continue Reading Button */}
      <TouchableOpacity
        style={styles.continueButton}
        onPress={() => router.push(`/reader/${book.id}`)}
      >
        <Ionicons name="play" size={20} color={colors.surface} />
        <Text style={styles.continueButtonText}>Continue Reading</Text>
      </TouchableOpacity>

      {/* Session History */}
      <View style={styles.sessionsSection}>
        <Text style={styles.sectionTitle}>Session History</Text>
        {sessions.length > 0 ? (
          sessions.map(session => (
            <SessionItem key={session.id} session={session} />
          ))
        ) : (
          <Text style={styles.noSessionsText}>No sessions yet</Text>
        )}
      </View>

      {/* Bottom padding */}
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <View style={styles.statCard}>
      <Ionicons name={icon as any} size={24} color={colors.accent} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
  },
  headerSection: {
    flexDirection: 'row',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.lg,
  },
  coverPlaceholder: {
    width: 100,
    height: 150,
    backgroundColor: colors.warm,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverInitial: {
    fontSize: 40,
    fontWeight: 'bold',
    color: colors.ink,
  },
  titleSection: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  author: {
    fontSize: 14,
    color: colors.inkSubtle,
    marginBottom: spacing.sm,
  },
  formatBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  formatText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.surface,
  },
  progressSection: {
    flexDirection: 'row',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    gap: spacing.lg,
  },
  progressVisualization: {
    alignItems: 'center',
  },
  progressDetails: {
    flex: 1,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  statusText: {
    fontSize: 12,
    color: colors.inkMuted,
    marginBottom: spacing.xs,
  },
  statusValue: {
    fontWeight: '600',
    color: colors.accent,
  },
  lastReadText: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.ink,
    marginTop: spacing.sm,
  },
  statLabel: {
    fontSize: 11,
    color: colors.inkSubtle,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  continueButton: {
    marginHorizontal: spacing.md,
    marginVertical: spacing.lg,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
  },
  continueButtonText: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: 16,
  },
  sessionsSection: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  noSessionsText: {
    fontSize: 14,
    color: colors.inkSubtle,
    textAlign: 'center',
    marginVertical: spacing.lg,
  },
});
