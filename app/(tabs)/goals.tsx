import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLibraryStore } from '../../store/library';
import { ProgressRing } from '../../components/ProgressRing';
import { colors, spacing, radius } from '../../constants/theme';
import * as db from '../../lib/db';

export default function GoalsScreen() {
  const { books } = useLibraryStore();
  const [dailyGoal, setDailyGoal] = useState('20');
  const [todayPages, setTodayPages] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadGoalProgress();
    }, [books])
  );

  const loadGoalProgress = async () => {
    try {
      let pagesReadToday = 0;

      // Calculate pages read today
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      for (const book of books) {
        const sessions = await db.getSessionsForBook(book.id);
        
        sessions.forEach(session => {
          const sessionDate = new Date(session.startedAt);
          sessionDate.setHours(0, 0, 0, 0);

          if (sessionDate.getTime() === today.getTime()) {
            const pagesRead = session.endPage ? Math.max(0, session.endPage - session.startPage) : 0;
            pagesReadToday += pagesRead;
          }
        });
      }

      setTodayPages(pagesReadToday);

      // Calculate streaks (simplified)
      // In a real app, you'd track this in the database
      const readingStateList = [];
      for (const book of books) {
        const state = await db.getReadingState(book.id);
        if (state) readingStateList.push(state);
      }

      // For v1, set streak based on recent activity
      if (pagesReadToday > 0) {
        setCurrentStreak(1);
      }
    } catch (error) {
      console.error('Error loading goal progress:', error);
    }
  };

  const goalNum = parseInt(dailyGoal) || 20;
  const progress = Math.min(100, (todayPages / goalNum) * 100);

  const handleSaveGoal = () => {
    Alert.alert('Goal Updated', `Daily goal set to ${dailyGoal} pages`);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Your Reading Goals</Text>
        <Text style={styles.subtitle}>Track your daily reading progress</Text>
      </View>

      {/* Today's Progress */}
      <View style={styles.todaySection}>
        <View style={styles.todayHeader}>
          <Text style={styles.todayTitle}>Today's Progress</Text>
          <Text style={styles.todayDate}>
            {new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <ProgressRing
            percentage={progress}
            size={140}
            color={todayPages >= goalNum ? colors.green : colors.accent}
            showLabel={true}
          />
        </View>

        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            {todayPages} of {goalNum} pages
          </Text>
          {todayPages >= goalNum && (
            <View style={styles.goalMet}>
              <Ionicons name="checkmark-circle" size={16} color={colors.green} />
              <Text style={styles.goalMetText}>Goal reached! 🎉</Text>
            </View>
          )}
        </View>
      </View>

      {/* Daily Goal Setting */}
      <View style={styles.settingsSection}>
        <Text style={styles.settingsTitle}>Daily Goal</Text>
        <View style={styles.goalInputContainer}>
          <Text style={styles.goalLabel}>Pages per day</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.goalInput}
              value={dailyGoal}
              onChangeText={setDailyGoal}
              keyboardType="number-pad"
              maxLength={3}
            />
            <Text style={styles.inputSuffix}>pages</Text>
          </View>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveGoal}
          >
            <Text style={styles.saveButtonText}>Save Goal</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Streaks */}
      <View style={styles.streaksSection}>
        <View style={styles.streakCard}>
          <View style={[styles.streakIcon, { backgroundColor: colors.accent + '20' }]}>
            <Ionicons name="star" size={28} color={colors.accent} />
          </View>
          <Text style={styles.streakValue}>{currentStreak}</Text>
          <Text style={styles.streakLabel}>Current Streak</Text>
          <Text style={styles.streakSubtext}>days</Text>
        </View>

        <View style={styles.streakCard}>
          <View style={[styles.streakIcon, { backgroundColor: colors.accent + '20' }]}>
            <Ionicons name="trophy" size={28} color={colors.accent} />
          </View>
          <Text style={styles.streakValue}>{longestStreak}</Text>
          <Text style={styles.streakLabel}>Longest Streak</Text>
          <Text style={styles.streakSubtext}>days</Text>
        </View>
      </View>

      {/* Tips */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipsTitle}>Reading Tips</Text>
        <Tip
          icon="bulb"
          title="Set a realistic daily goal"
          description="Start with 10-20 pages and increase as you build the habit"
        />
        <Tip
          icon="calendar"
          title="Read at the same time"
          description="Try to read at a consistent time each day"
        />
        <Tip
          icon="book"
          title="Rotate between books"
          description="Switching between books can help maintain your reading pace"
        />
      </View>

      {/* Bottom padding */}
      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

function Tip({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.tipCard}>
      <Ionicons name={icon as any} size={20} color={colors.accent} />
      <View style={styles.tipContent}>
        <Text style={styles.tipTitle}>{title}</Text>
        <Text style={styles.tipDescription}>{description}</Text>
      </View>
    </View>
  );
}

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
  subtitle: {
    fontSize: 14,
    color: colors.inkSubtle,
    marginTop: spacing.xs,
  },
  todaySection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.lg,
  },
  todayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  todayTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.ink,
  },
  todayDate: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  progressInfo: {
    alignItems: 'center',
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
  },
  goalMet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  goalMetText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.green,
  },
  settingsSection: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  goalInputContainer: {
    gap: spacing.md,
  },
  goalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  goalInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.ink,
  },
  inputSuffix: {
    fontSize: 14,
    color: colors.inkSubtle,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  saveButtonText: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: 14,
  },
  streaksSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  streakCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  streakIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  streakValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.ink,
  },
  streakLabel: {
    fontSize: 12,
    color: colors.inkSubtle,
    marginTop: spacing.xs,
  },
  streakSubtext: {
    fontSize: 10,
    color: colors.inkSubtle,
  },
  tipsSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.ink,
    marginBottom: spacing.lg,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  tipDescription: {
    fontSize: 12,
    color: colors.inkSubtle,
  },
});
