import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Book, ReadingState } from '../types/index';
import { ProgressRing } from './ProgressRing';
import { colors, spacing, radius } from '../constants/theme';
import { calculateProgress } from '../lib/utils';

interface BookCardProps {
  book: Book;
  readingState: ReadingState | null;
  onPress: () => void;
  onLongPress: () => void;
}

const screenWidth = Dimensions.get('window').width;
const cardWidth = (screenWidth - spacing.md * 4) / 3;

export function BookCard({
  book,
  readingState,
  onPress,
  onLongPress,
}: BookCardProps) {
  const progress = readingState
    ? calculateProgress(readingState.currentPage, book.totalPages)
    : 0;

  return (
    <TouchableOpacity
      style={[styles.container, { width: cardWidth }]}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
    >
      {/* Cover placeholder */}
      <View style={styles.cover}>
        <View style={[styles.coverPlaceholder, { backgroundColor: colors.warm }]}>
          <Text style={styles.coverInitial}>
            {book.title.charAt(0).toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Title */}
      <Text style={styles.title} numberOfLines={2}>
        {book.title}
      </Text>

      {/* Author */}
      {book.author && (
        <Text style={styles.author} numberOfLines={1}>
          {book.author}
        </Text>
      )}

      {/* Progress ring */}
      <View style={styles.progressContainer}>
        <ProgressRing
          percentage={progress}
          size={40}
          strokeWidth={2}
          showLabel={false}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.sm,
    marginBottom: spacing.lg,
  },
  cover: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    aspectRatio: 2 / 3,
    overflow: 'hidden',
  },
  coverPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverInitial: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.ink,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  author: {
    fontSize: 10,
    color: colors.inkSubtle,
    marginBottom: spacing.sm,
  },
  progressContainer: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
  },
});
