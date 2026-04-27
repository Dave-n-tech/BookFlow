// Sync layer stub - implemented in Phase 2
// In Phase 1, all data is stored locally on the device

export interface SyncConfig {
  enabled: boolean;
  autoSync: boolean;
}

export const defaultSyncConfig: SyncConfig = {
  enabled: false,
  autoSync: false,
};

export async function initSync(): Promise<void> {
  // STUB: Will be implemented in Phase 2
  console.log('Sync not yet implemented in Phase 1');
}

export async function syncLibrary(): Promise<void> {
  // STUB: Will be implemented in Phase 2
  console.log('Sync not yet implemented in Phase 1');
}

export async function shouldSync(): Promise<boolean> {
  return false; // Phase 1: never sync
}
