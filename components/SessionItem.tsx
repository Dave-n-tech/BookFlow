import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Session } from '../types/index';
import { colors, spacing, radius } from '../constants/theme';
import { formatDuration, formatDate } from '../lib/utils';

interface SessionItemProps {
  session: Session;
}

export function SessionItem({ session }: SessionItemProps) {
  const durationText = session.durationMs ? formatDuration(session.durationMs) : 'In progress';
  const dateText = formatDate(session.startedAt);
  const pagesRead = session.endPage && session.startPage ? session.endPage - session.startPage : 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.date}>{dateText}</Text>
        <Text style={styles.duration}>{durationText}</Text>
      </View>
      <View style={styles.details}>
        <Text style={styles.pageRange}>
          Pages {session.startPage} - {session.endPage || '?'}
        </Text>
        {pagesRead > 0 && (
          <Text style={styles.pagesRead}>(+{pagesRead} pages)</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  date: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  duration: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '600',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pageRange: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  pagesRead: {
    fontSize: 12,
    color: colors.green,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
});
