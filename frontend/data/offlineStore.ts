import type { WorkspaceState } from '../types';

const databaseName = 'lifeos-offline';
const storeName = 'workspaces';
const databaseVersion = 1;

export function isOfflineChangePending(serializedState: string, baseline: string, alreadyPending: boolean): boolean {
  return alreadyPending || serializedState !== baseline;
}

export interface OfflineWorkspace {
  userId: string;
  state: WorkspaceState;
  revision: string | null;
  pendingSync: boolean;
  savedLocallyAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Offline storage is unavailable in this browser.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'userId' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open offline storage.'));
    request.onblocked = () => reject(new Error('Offline storage is busy in another LifeOS tab. Close other tabs and retry.'));
  });
}

export async function readOfflineWorkspace(userId: string): Promise<OfflineWorkspace | null> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction(storeName, 'readonly').objectStore(storeName).get(userId);
      request.onsuccess = () => resolve((request.result as OfflineWorkspace | undefined) ?? null);
      request.onerror = () => reject(request.error ?? new Error('Unable to read the offline workspace.'));
    });
  } finally {
    database.close();
  }
}

export async function writeOfflineWorkspace(workspace: OfflineWorkspace): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const request = database.transaction(storeName, 'readwrite').objectStore(storeName).put(workspace);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error('Unable to save the offline workspace.'));
    });
  } finally {
    database.close();
  }
}

export async function clearOfflineWorkspace(userId: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const request = database.transaction(storeName, 'readwrite').objectStore(storeName).delete(userId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error('Unable to clear the offline workspace.'));
    });
  } finally {
    database.close();
  }
}
