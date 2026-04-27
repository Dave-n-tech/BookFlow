import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { BookFormat } from '../types/index';

const BOOKS_DIR = FileSystem.documentDirectory + 'books/';
const COVERS_DIR = FileSystem.documentDirectory + 'covers/';

export async function ensureDirectories(): Promise<void> {
  await FileSystem.makeDirectoryAsync(BOOKS_DIR, { intermediates: true });
  await FileSystem.makeDirectoryAsync(COVERS_DIR, { intermediates: true });
}

export async function pickDocument(): Promise<{ uri: string; fileName: string; format: BookFormat } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'application/epub+zip'],
    copyToCacheDirectory: true,
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  const format: BookFormat = asset.name.endsWith('.pdf') ? 'pdf' : 'epub';

  return {
    uri: asset.uri,
    fileName: asset.name,
    format,
  };
}

export async function importFile(tempUri: string, fileName: string): Promise<string> {
  await ensureDirectories();
  const dest = BOOKS_DIR + fileName;
  
  try {
    await FileSystem.copyAsync({ from: tempUri, to: dest });
  } catch (error) {
    console.error('Error copying file:', error);
    throw error;
  }
  
  return dest;
}

export function extractMetadataFromFileName(fileName: string): { title: string; author: string | null } {
  // Remove extension
  const nameWithoutExt = fileName.replace(/\.(pdf|epub)$/i, '');
  
  // Try to split by " - " (Author - Title format)
  const parts = nameWithoutExt.split(' - ');
  
  if (parts.length >= 2) {
    return {
      title: parts[parts.length - 1].trim(),
      author: parts.slice(0, -1).join(' - ').trim(),
    };
  }
  
  // Fallback: just use the filename
  return {
    title: nameWithoutExt,
    author: null,
  };
}

export async function getCoverPath(bookId: string): Promise<string> {
  return COVERS_DIR + `${bookId}.jpg`;
}

export async function generatePlaceholderCover(bookId: string, title: string): Promise<string> {
  const coverPath = await getCoverPath(bookId);
  
  // For now, we'll create a simple text-based placeholder
  // In a real app, you'd use a canvas library to draw
  // For Phase 1, we'll just return a path that the UI can handle
  return coverPath;
}

export async function deleteBook(filePath: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(filePath);
  } catch (error) {
    console.error('Error deleting book file:', error);
  }
}
