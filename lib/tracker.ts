// Session tracking logic
// In Phase 1, this module handles session start/stop and page change tracking
// Phase 2 will add sync to Supabase

import { AppState, AppStateStatus } from 'react-native';
import * as db from './db';

export interface SessionTracker {
  activeSessionId: string | null;
  activeBookId: string | null;
  currentPage: number;
}

export async function beginSession(bookId: string, currentPage: number): Promise<string> {
  const sessionId = await db.startSession(bookId, currentPage);
  return sessionId;
}

export async function finishSession(sessionId: string, finalPage: number): Promise<void> {
  await db.endSession(sessionId, finalPage);
}

export function setupAppStateListener(
  onStateChange: (state: AppStateStatus) => void
): () => void {
  const subscription = AppState.addEventListener('change', onStateChange);
  return () => subscription.remove();
}
