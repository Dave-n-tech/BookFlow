import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  FlatList,
  Dimensions,
  Alert,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLibraryStore } from '../../store/library';
import { BookCard } from '../../components/BookCard';
import { ContinueReading } from '../../components/ContinueReading';
import { ImportButton } from '../../components/ImportButton';
import { colors, spacing, radius } from '../../constants/theme';
import { ReadingStatus } from '../../types/index';

type FilterStatus = 'all' | 'reading' | 'completed' | 'want-to-read';

export default function LibraryScreen() {
  const router = useRouter();
  const { books, readingStates, loadLibrary, deleteBook } = useLibraryStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, [loadLibrary])
  );

  // Filter books based on search and status
  const filteredBooks = books.filter(book => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (book.author && book.author.toLowerCase().includes(searchQuery.toLowerCase()));

    const readingState = readingStates[book.id];
    if (!readingState) return false;

    if (filterStatus === 'all') return matchesSearch;
    if (filterStatus === 'reading') return matchesSearch && readingState.status === 'reading';
    if (filterStatus === 'completed') return matchesSearch && readingState.status === 'completed';
    if (filterStatus === 'want-to-read') return matchesSearch && readingState.status === 'unread';

    return matchesSearch;
  });

  // Get most recently read book for "continue reading"
  const mostRecentlyRead = books.find(book => {
    const state = readingStates[book.id];
    return state && state.status === 'reading';
  });

  const handleBookPress = (bookId: string) => {
    router.push(`/reader/${bookId}`);
  };

  const handleBookLongPress = (bookId: string) => {
    Alert.alert('Book Options', 'What would you like to do?', [
      {
        text: 'View Details',
        onPress: () => router.push(`/book/${bookId}`),
      },
      {
        text: 'Delete',
        onPress: () => {
          Alert.alert('Delete Book', 'Are you sure you want to delete this book?', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              onPress: () => deleteBook(bookId),
              style: 'destructive',
            },
          ]);
        },
        style: 'destructive',
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const screenWidth = Dimensions.get('window').width;
  const numColumns = 3;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Bookflow</Text>
          <Text style={styles.subtitle}>
            {books.length} book{books.length !== 1 ? 's' : ''} in your library
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Import button */}
        <View style={styles.importContainer}>
          <ImportButton onSuccess={loadLibrary} />
        </View>

        {/* Continue Reading */}
        {mostRecentlyRead && readingStates[mostRecentlyRead.id] && (
          <ContinueReading
            book={mostRecentlyRead}
            readingState={readingStates[mostRecentlyRead.id]}
            onPress={() => handleBookPress(mostRecentlyRead.id)}
          />
        )}

        {/* Search bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.inkSubtle} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search books..."
            placeholderTextColor={colors.inkSubtle}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Filter tabs */}
        <View style={styles.filterContainer}>
          <FilterTab
            label="All"
            isActive={filterStatus === 'all'}
            onPress={() => setFilterStatus('all')}
          />
          <FilterTab
            label="Reading"
            isActive={filterStatus === 'reading'}
            onPress={() => setFilterStatus('reading')}
          />
          <FilterTab
            label="Completed"
            isActive={filterStatus === 'completed'}
            onPress={() => setFilterStatus('completed')}
          />
          <FilterTab
            label="Want to read"
            isActive={filterStatus === 'want-to-read'}
            onPress={() => setFilterStatus('want-to-read')}
          />
        </View>

        {/* Books grid */}
        {filteredBooks.length > 0 ? (
          <View style={styles.gridContainer}>
            <FlatList
              data={filteredBooks}
              numColumns={numColumns}
              scrollEnabled={false}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <BookCard
                  book={item}
                  readingState={readingStates[item.id] || null}
                  onPress={() => handleBookPress(item.id)}
                  onLongPress={() => handleBookLongPress(item.id)}
                />
              )}
              columnWrapperStyle={styles.columnWrapper}
            />
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="book" size={48} color={colors.border} />
            <Text style={styles.emptyStateText}>No books yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Tap Import to add your first book
            </Text>
          </View>
        )}

        {/* Bottom padding */}
        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </View>
  );
}

function FilterTab({
  label,
  isActive,
  onPress,
}: {
  label: string;
  isActive: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.filterTab, isActive && styles.filterTabActive]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.filterTabText,
          isActive && styles.filterTabTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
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
  importContainer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingLeft: spacing.sm,
    fontSize: 14,
    color: colors.ink,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  filterTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterTabActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSubtle,
  },
  filterTabTextActive: {
    color: colors.surface,
  },
  gridContainer: {
    paddingHorizontal: spacing.md,
  },
  columnWrapper: {
    justifyContent: 'flex-start',
  },
  emptyState: {
    marginTop: spacing.xl * 2,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.ink,
    marginTop: spacing.lg,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.inkSubtle,
    marginTop: spacing.sm,
  },
});
