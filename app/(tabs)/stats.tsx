import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLibraryStore } from '../../store/library';
import { colors, spacing, radius } from '../../constants/theme';
import { formatDuration } from '../../lib/utils';
import * as db from '../../lib/db';

export default function StatsScreen() {
  const { books } = useLibraryStore();
  const [totalBooks, setTotalBooks] = useState(0);
  const [totalReadTime, setTotalReadTime] = useState(0);
  const [booksCompleted, setBooksCompleted] = useState(0);
  const [weeklyPages, setWeeklyPages] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [books])
  );

  const loadStats = async () => {
    try {
      let totalTime = 0;
      let completed = 0;
      const dailyPages = [0, 0, 0, 0, 0, 0, 0];

      // Calculate stats for all books
      for (const book of books) {
        const stats = await db.getBookStats(book.id);
        totalTime += stats.totalReadTimeMs;

        const readingState = await db.getReadingState(book.id);
        if (readingState?.status === 'completed') {
          completed++;
        }

        // Get sessions for weekly pages
        const sessions = await db.getSessionsForBook(book.id);
        const today = new Date();

        sessions.forEach(session => {
          const sessionDate = new Date(session.startedAt);
          const daysDiff = Math.floor(
            (today.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24)
          );

          if (daysDiff >= 0 && daysDiff < 7) {
            const dayIndex = 6 - daysDiff;
            const pagesRead = session.endPage ? Math.max(0, session.endPage - session.startPage) : 0;
            dailyPages[dayIndex] += pagesRead;
          }
        });
      }

      setTotalBooks(books.length);
      setTotalReadTime(totalTime);
      setBooksCompleted(completed);
      setWeeklyPages(dailyPages);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const maxDailyPages = Math.max(...weeklyPages, 1);
  const avgReadingStreak = booksCompleted; // Simplified for v1

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Your Reading Stats</Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.cardsContainer}>
        <SummaryCard
          label="Books Read"
          value={totalBooks.toString()}
          icon="book"
          color={colors.accent}
        />
        <SummaryCard
          label="Total Read Time"
          value={formatDuration(totalReadTime)}
          icon="time"
          color={colors.green}
        />
      </View>

      <View style={styles.cardsContainer}>
        <SummaryCard
          label="Completed"
          value={booksCompleted.toString()}
          icon="checkmark-circle"
          color={colors.accent}
        />
        <SummaryCard
          label="Reading Streak"
          value={`${avgReadingStreak} books`}
          icon="flame"
          color={colors.accentLight}
        />
      </View>

      {/* Weekly Chart */}
      <View style={styles.chartSection}>
        <Text style={styles.chartTitle}>Pages This Week</Text>
        <View style={styles.chartContainer}>
          <View style={styles.chart}>
            {weeklyPages.map((pages, index) => {
              const height = maxDailyPages > 0 ? (pages / maxDailyPages) * 150 : 0;
              const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
              return (
                <View key={index} style={styles.barContainer}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: Math.max(height, 20),
                        backgroundColor: pages > 0 ? colors.accent : colors.border,
                      },
                    ]}
                  />
                  <Text style={styles.barLabel}>{dayLabels[index]}</Text>
                </View>
              );
            })}
          </View>
        </View>
        <Text style={styles.chartSubtext}>
          Total this week: {weeklyPages.reduce((a, b) => a + b, 0)} pages
        </Text>
      </View>

      {/* Completed Books */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Completed Books</Text>
        {booksCompleted > 0 ? (
          <Text style={styles.completedText}>
            You've completed {booksCompleted} book{booksCompleted !== 1 ? 's' : ''}!
          </Text>
        ) : (
          <Text style={styles.emptyText}>
            Start reading to complete your first book
          </Text>
        )}
      </View>

      {/* Bottom padding */}
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: string;
  color: string;
}) {
  return (
    <View style={styles.card}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={28} color={color} />
      </View>
      <Text style={styles.cardValue}>{value}</Text>
      <Text style={styles.cardLabel}>{label}</Text>
    </View>
  );
}

const screenWidth = Dimensions.get('window').width;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.ink,
  },
  cardsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.ink,
  },
  cardLabel: {
    fontSize: 12,
    color: colors.inkSubtle,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  chartSection: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginVertical: spacing.lg,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  chartContainer: {
    marginBottom: spacing.md,
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 200,
  },
  barContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
    gap: spacing.sm,
  },
  bar: {
    width: '80%',
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
  },
  barLabel: {
    fontSize: 11,
    color: colors.inkSubtle,
    fontWeight: '500',
  },
  chartSubtext: {
    fontSize: 12,
    color: colors.inkSubtle,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  section: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.md,
  },
  completedText: {
    fontSize: 14,
    color: colors.green,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: colors.inkSubtle,
  },
});
