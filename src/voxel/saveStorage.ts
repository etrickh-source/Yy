import { GameSettings, SavedWorldData } from './types';

export const WORLDS_KEY = 'voxelcraft_vr_worlds_v1';
export const SETTINGS_KEY = 'voxelcraft_vr_settings_v1';
export const HEIGHT_OFFSET_KEY = 'voxelcraft_vr_height_v1';
export const FLAT_CTRL_KEY = 'voxelcraft_flat_ctrl_v1';
const DELETED_WORLDS_KEY = 'voxelcraft_vr_deleted_v1';

const DB_NAME = 'voxelcraft_saves_v1';
const DB_VERSION = 1;
const STORE_NAME = 'state';

export interface HydratedSaveState {
  worlds: SavedWorldData[];
  deletedMap: Record<string, number>;
  settings?: Partial<GameSettings>;
  heightOffset?: number;
  flatControlMode?: string;
}

function openSaveDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open save DB'));
  });
}

async function idbPut(key: string, value: unknown): Promise<void> {
  try {
    const db = await openSaveDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    });
    db.close();
  } catch {
    // Fallback gracefully if IndexedDB is blocked
  }
}

export function requestPersistentBrowserStorage() {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function loadDeletedWorldMapSync(): Record<string, number> {
  try {
    const raw = localStorage.getItem(DELETED_WORLDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, number>;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

export function saveDeletedWorldMap(deletedMap: Record<string, number>) {
  // Prune tombstones older than 30 days to stay tiny
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const clean: Record<string, number> = {};
  for (const [id, ts] of Object.entries(deletedMap)) {
    if (typeof ts === 'number' && ts > cutoff) clean[id] = ts;
  }
  try {
    localStorage.setItem(DELETED_WORLDS_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  void idbPut('deletedMap', clean);
}

export function loadWorldsSync(): SavedWorldData[] {
  try {
    const raw = localStorage.getItem(WORLDS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function persistWorldsEverywhere(worlds: SavedWorldData[]) {
  // Always persist full list to IndexedDB (no 5MB localStorage ceiling)
  void idbPut('worlds', worlds);

  // Also mirror as much as fits into localStorage under the legacy key
  try {
    localStorage.setItem(WORLDS_KEY, JSON.stringify(worlds));
  } catch {
    // If localStorage hits quota with many huge worlds, keep the most recently played ones in localStorage
    for (let keep = worlds.length - 1; keep >= 1; keep--) {
      try {
        localStorage.setItem(WORLDS_KEY, JSON.stringify(worlds.slice(0, keep)));
        break;
      } catch {
        // try fewer
      }
    }
  }
}

export function persistSettingsEverywhere(settings: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
  void idbPut('settings', settings);
}

export function persistHeightOffsetEverywhere(offset: number) {
  try {
    localStorage.setItem(HEIGHT_OFFSET_KEY, String(offset));
  } catch {
    // ignore
  }
  void idbPut('heightOffset', offset);
}

export function persistFlatControlModeEverywhere(mode: string) {
  try {
    localStorage.setItem(FLAT_CTRL_KEY, mode);
  } catch {
    // ignore
  }
  void idbPut('flatControlMode', mode);
}

export async function hydrateFromIndexedDB(): Promise<HydratedSaveState | null> {
  try {
    const db = await openSaveDb();
    const res = await new Promise<HydratedSaveState>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const wReq = store.get('worlds');
      const dReq = store.get('deletedMap');
      const sReq = store.get('settings');
      const hReq = store.get('heightOffset');
      const fReq = store.get('flatControlMode');
      tx.oncomplete = () => {
        resolve({
          worlds: Array.isArray(wReq.result) ? (wReq.result as SavedWorldData[]) : [],
          deletedMap:
            dReq.result && typeof dReq.result === 'object' && !Array.isArray(dReq.result)
              ? (dReq.result as Record<string, number>)
              : {},
          settings:
            sReq.result && typeof sReq.result === 'object'
              ? (sReq.result as Partial<GameSettings>)
              : undefined,
          heightOffset: typeof hReq.result === 'number' ? hReq.result : undefined,
          flatControlMode: typeof fReq.result === 'string' ? fReq.result : undefined,
        });
      };
      tx.onerror = () => reject(tx.error || new Error('IndexedDB read failed'));
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}
