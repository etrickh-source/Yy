import JSZip from 'jszip';

export interface AudioManifestInfo {
  updatedAt: number | null;
  sfxCount: number;
  musicCount: number;
  sfx: string[];
  music: string[];
}

export interface AudioUploadProgress {
  category: 'sfx' | 'music';
  phase: 'extracting' | 'uploading' | 'finalizing';
  current: number;
  total: number;
  fileName: string;
}

const AUDIO_EXT_RE = /\.(ogg|mp3|wav|m4a|aac|flac|webm|opus)$/i;
const MAX_BATCH_RAW_BYTES = 800 * 1024;
const MAX_CHUNK_RAW_BYTES = 800 * 1024;
const MAX_BATCH_FILES = 40;
const MAX_SINGLE_FILE_BYTES = 100 * 1024 * 1024;

function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const sub = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function stripSharedTopFolder(paths: string[]): (p: string) => string {
  if (paths.length === 0) return (p) => p;
  const firstSegs = paths.map((p) => {
    const parts = p.split('/').filter(Boolean);
    return parts.length > 1 ? parts[0] : '';
  });
  const candidate = firstSegs[0];
  if (candidate && firstSegs.every((s) => s === candidate)) {
    const prefix = candidate + '/';
    return (p) => (p.startsWith(prefix) ? p.slice(prefix.length) : p);
  }
  return (p) => p;
}

export async function fetchAudioManifest(): Promise<AudioManifestInfo> {
  try {
    const res = await fetch('/api/audio-pack/manifest', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      return {
        updatedAt: data.updatedAt ?? null,
        sfxCount: Array.isArray(data.sfx) ? data.sfx.length : 0,
        musicCount: Array.isArray(data.music) ? data.music.length : 0,
        sfx: Array.isArray(data.sfx) ? data.sfx : [],
        music: Array.isArray(data.music) ? data.music : [],
      };
    }
  } catch {
    // Fallback to static manifest
  }
  try {
    const res = await fetch('/audio/manifest.json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const sfx = Array.isArray(data.sfx) ? data.sfx : [];
      const music = Array.isArray(data.music) ? data.music : [];
      return {
        updatedAt: data.updatedAt ?? null,
        sfxCount: sfx.length,
        musicCount: music.length,
        sfx,
        music,
      };
    }
  } catch {
    // ignore
  }
  return { updatedAt: null, sfxCount: 0, musicCount: 0, sfx: [], music: [] };
}

export async function clearAudioPacks(category: 'sfx' | 'music' | 'all'): Promise<void> {
  const res = await fetch('/api/audio-pack/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category }),
  });
  if (!res.ok) {
    throw new Error('Failed to clear existing audio pack');
  }
}

interface ExtractedItem {
  path: string;
  getBytes: () => Promise<Uint8Array>;
}

async function collectAudioEntries(files: File[]): Promise<ExtractedItem[]> {
  const items: ExtractedItem[] = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(file);
      const rawEntries: { rel: string; entry: JSZip.JSZipObject }[] = [];
      zip.forEach((relPath, entry) => {
        if (entry.dir) return;
        const clean = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!clean || clean.includes('__MACOSX/') || clean.split('/').some((s) => s.startsWith('.'))) return;
        if (!AUDIO_EXT_RE.test(clean)) return;
        rawEntries.push({ rel: clean, entry });
      });
      const strip = stripSharedTopFolder(rawEntries.map((r) => r.rel));
      for (const r of rawEntries) {
        const finalRel = strip(r.rel);
        if (!finalRel) continue;
        items.push({
          path: finalRel,
          getBytes: () => r.entry.async('uint8array'),
        });
      }
    } else if (AUDIO_EXT_RE.test(lower)) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      items.push({
        path: rel.replace(/\\/g, '/').replace(/^\/+/, ''),
        getBytes: async () => new Uint8Array(await file.arrayBuffer()),
      });
    }
  }

  return items;
}

async function uploadLargeFileInChunks(category: 'sfx' | 'music', relPath: string, bytes: Uint8Array): Promise<void> {
  const totalChunks = Math.ceil(bytes.length / MAX_CHUNK_RAW_BYTES);
  const encodedPath = encodeURIComponent(relPath);
  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * MAX_CHUNK_RAW_BYTES;
    const end = Math.min(bytes.length, start + MAX_CHUNK_RAW_BYTES);
    const slice = bytes.subarray(start, end);
    const chunkCopy = new Uint8Array(slice.byteLength);
    chunkCopy.set(slice);

    const res = await fetch('/api/audio-pack/chunk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'x-audio-category': category,
        'x-audio-path': encodedPath,
        'x-chunk-index': String(chunkIndex),
        'x-total-chunks': String(totalChunks),
      },
      body: chunkCopy,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Chunk upload failed (${res.status}) for ${relPath}`);
    }
  }
}

async function uploadCategory(
  category: 'sfx' | 'music',
  files: File[],
  onProgress?: (p: AudioUploadProgress) => void
): Promise<number> {
  if (files.length === 0) return 0;

  onProgress?.({
    category,
    phase: 'extracting',
    current: 0,
    total: 1,
    fileName: files[0].name,
  });

  const entries = await collectAudioEntries(files);
  if (entries.length === 0) {
    throw new Error(`No supported audio files (.ogg, .mp3, .wav, .m4a, .flac, .opus) found in ${category} selection.`);
  }

  await clearAudioPacks(category);

  let batch: { path: string; dataBase64: string }[] = [];
  let batchBytes = 0;
  let uploadedCount = 0;

  const flushBatch = async () => {
    if (batch.length === 0) return;
    const res = await fetch('/api/audio-pack/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, files: batch }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Upload failed (${res.status}) for ${category}`);
    }
    batch = [];
    batchBytes = 0;
  };

  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    const bytes = await item.getBytes();
    if (bytes.length === 0 || bytes.length > MAX_SINGLE_FILE_BYTES) {
      uploadedCount++;
      continue;
    }

    if (bytes.length > MAX_BATCH_RAW_BYTES) {
      await flushBatch();
      await uploadLargeFileInChunks(category, item.path, bytes);
    } else {
      if (batch.length > 0 && (batchBytes + bytes.length > MAX_BATCH_RAW_BYTES || batch.length >= MAX_BATCH_FILES)) {
        await flushBatch();
      }

      batch.push({
        path: item.path,
        dataBase64: uint8ToBase64(bytes),
      });
      batchBytes += bytes.length;
    }

    uploadedCount++;

    onProgress?.({
      category,
      phase: 'uploading',
      current: uploadedCount,
      total: entries.length,
      fileName: item.path,
    });

    if (batchBytes >= MAX_BATCH_RAW_BYTES || batch.length >= MAX_BATCH_FILES) {
      await flushBatch();
    }
  }

  await flushBatch();
  return uploadedCount;
}

export async function uploadAudioPacks(
  params: {
    sfxFiles: File[];
    musicFiles: File[];
  },
  onProgress?: (p: AudioUploadProgress) => void
): Promise<AudioManifestInfo> {
  if (params.sfxFiles.length === 0 && params.musicFiles.length === 0) {
    throw new Error('Please choose a Sound Pack or Music Pack file first.');
  }

  if (params.sfxFiles.length > 0) {
    await uploadCategory('sfx', params.sfxFiles, onProgress);
  }
  if (params.musicFiles.length > 0) {
    await uploadCategory('music', params.musicFiles, onProgress);
  }

  onProgress?.({
    category: params.musicFiles.length > 0 ? 'music' : 'sfx',
    phase: 'finalizing',
    current: 1,
    total: 1,
    fileName: 'manifest.json',
  });

  const res = await fetch('/api/audio-pack/finalize', { method: 'POST' });
  if (!res.ok) {
    throw new Error('Failed to finalize audio manifest');
  }
  const data = await res.json();
  return {
    updatedAt: data.updatedAt ?? Date.now(),
    sfxCount: data.sfxCount ?? 0,
    musicCount: data.musicCount ?? 0,
    sfx: Array.isArray(data.sfx) ? data.sfx : [],
    music: Array.isArray(data.music) ? data.music : [],
  };
}

// ---------- IndexedDB Browser Backup & Offline Local Pack Extraction ----------

const BACKUP_DB_NAME = 'voxelcraft_audio_backup_v1';
const BACKUP_STORE = 'packs';

interface StoredPackRecord {
  updatedAt: number;
  files: { name: string; type: string; blob: Blob }[];
}

function openBackupDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(BACKUP_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BACKUP_STORE)) {
        db.createObjectStore(BACKUP_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio backup DB'));
  });
}

export async function saveBackupPacks(params: { sfxFiles: File[]; musicFiles: File[] }): Promise<void> {
  try {
    const db = await openBackupDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORE, 'readwrite');
      const store = tx.objectStore(BACKUP_STORE);
      if (params.sfxFiles.length > 0) {
        const rec: StoredPackRecord = {
          updatedAt: Date.now(),
          files: params.sfxFiles.map((f) => ({ name: f.name, type: f.type, blob: f })),
        };
        store.put(rec, 'sfx');
      }
      if (params.musicFiles.length > 0) {
        const rec: StoredPackRecord = {
          updatedAt: Date.now(),
          files: params.musicFiles.map((f) => ({ name: f.name, type: f.type, blob: f })),
        };
        store.put(rec, 'music');
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save audio backup'));
    });
    db.close();
  } catch {
    // Ignore storage quota or private-browsing IndexedDB restrictions
  }
}

export async function loadBackupPacks(): Promise<{ sfxFiles: File[]; musicFiles: File[]; updatedAt: number | null }> {
  try {
    const db = await openBackupDb();
    const result = await new Promise<{ sfxFiles: File[]; musicFiles: File[]; updatedAt: number | null }>((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORE, 'readonly');
      const store = tx.objectStore(BACKUP_STORE);
      const sfxReq = store.get('sfx');
      const musicReq = store.get('music');
      tx.oncomplete = () => {
        const sfxRec = sfxReq.result as StoredPackRecord | undefined;
        const musicRec = musicReq.result as StoredPackRecord | undefined;
        const toFiles = (rec?: StoredPackRecord) =>
          (rec?.files || []).map((f) => new File([f.blob], f.name, { type: f.type || 'application/octet-stream' }));
        const updatedAt = Math.max(sfxRec?.updatedAt || 0, musicRec?.updatedAt || 0) || null;
        resolve({
          sfxFiles: toFiles(sfxRec),
          musicFiles: toFiles(musicRec),
          updatedAt,
        });
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to read audio backup'));
    });
    db.close();
    return result;
  } catch {
    return { sfxFiles: [], musicFiles: [], updatedAt: null };
  }
}

export async function clearBackupPacks(category: 'sfx' | 'music' | 'all'): Promise<void> {
  try {
    const db = await openBackupDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BACKUP_STORE, 'readwrite');
      const store = tx.objectStore(BACKUP_STORE);
      if (category === 'sfx' || category === 'all') store.delete('sfx');
      if (category === 'music' || category === 'all') store.delete('music');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to clear audio backup'));
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function buildLocalAudioLoaders(params: {
  sfxFiles: File[];
  musicFiles: File[];
}): Promise<{
  manifest: AudioManifestInfo;
  loaders: Map<string, () => Promise<Uint8Array>>;
}> {
  const loaders = new Map<string, () => Promise<Uint8Array>>();
  const sfx: string[] = [];
  const music: string[] = [];

  if (params.sfxFiles.length > 0) {
    const entries = await collectAudioEntries(params.sfxFiles);
    for (const item of entries) {
      const vUrl = `/audio/sfx/${item.path}`;
      sfx.push(vUrl);
      loaders.set(vUrl, item.getBytes);
    }
    sfx.sort((a, b) => a.localeCompare(b));
  }

  if (params.musicFiles.length > 0) {
    const entries = await collectAudioEntries(params.musicFiles);
    for (const item of entries) {
      const vUrl = `/audio/music/${item.path}`;
      music.push(vUrl);
      loaders.set(vUrl, item.getBytes);
    }
    music.sort((a, b) => a.localeCompare(b));
  }

  return {
    manifest: {
      updatedAt: sfx.length > 0 || music.length > 0 ? Date.now() : null,
      sfxCount: sfx.length,
      musicCount: music.length,
      sfx,
      music,
    },
    loaders,
  };
}

