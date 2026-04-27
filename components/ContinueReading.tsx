import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Book, ReadingState } from '../types/index';
import { colors, spacing, radius } from '../constants/theme';
import { calculateProgress } from '../lib/utils';

interface ContinueReadingProps {
  book: Book;
  readingState: ReadingState;
  onPress: () => void;
}

export function ContinueReading({ book, readingState, onPress }: ContinueReadingProps) {
  const progress = calculateProgress(readingState.currentPage, book.totalPages);

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="bookmark" size={16} color={colors.accent} />
          <Text style={styles.label}>Continue Reading</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {book.title}
        </Text>
        {book.author && (
          <Text style={styles.author} numberOfLines={1}>
            {book.author}
          </Text>
        )}
        <View style={styles.footer}>
          <Text style={styles.pageInfo}>
            Page {readingState.currentPage}
            {book.totalPages > 0 ? ` of ${book.totalPages}` : ''}
          </Text>
          <Text style={styles.percentage}>{progress}%</Text>
        </View>
      </View>
      <View style={styles.arrow}>
        <Ionicons name="chevron-forward" size={24} color={colors.accent} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.md,
    marginVertical: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.surface,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.surface,
    marginBottom: spacing.xs,
  },
  author: {
    fontSize: 12,
    color: colors.accentLight,
    marginBottom: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pageInfo: {
    fontSize: 12,
    color: colors.surface,
  },
  percentage: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.surface,
  },
  arrow: {
    marginLeft: spacing.md,
  },
});
