import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLibraryStore } from '../store/library';
import * as files from '../lib/files';
import { colors, spacing, radius } from '../constants/theme';

interface ImportButtonProps {
  onSuccess?: () => void;
}

export function ImportButton({ onSuccess }: ImportButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const importBook = useLibraryStore(state => state.importBook);

  const handleImport = async () => {
    setIsLoading(true);
    try {
      const result = await files.pickDocument();
      if (result) {
        await importBook(result.uri, result.fileName, result.format);
        onSuccess?.();
      }
    } catch (error) {
      console.error('Import error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, isLoading && styles.buttonDisabled]}
      onPress={handleImport}
      disabled={isLoading}
    >
      {isLoading ? (
        <ActivityIndicator color={colors.surface} size="small" />
      ) : (
        <>
          <Ionicons name="add-circle" size={20} color={colors.surface} />
          <Text style={styles.text}>Import</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  text: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: 14,
  },
});
