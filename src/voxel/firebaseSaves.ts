import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ActiveSessionRecord,
  DEFAULT_WORLD_SETTINGS,
  Difficulty,
  Dimension,
  FriendshipRecord,
  GameMode,
  GameSettings,
  InventorySlot,
  ItemId,
  PlayerProfileRecord,
  SavedWorldData,
  WorldAccessMode,
  WorldInviteRecord,
  WorldMultiplayerSettings,
} from './types';

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const VALID_FRIEND_CODE_RE = /^[A-Z0-9]{6,16}$/;
const VALID_MODES: GameMode[] = ['survival', 'creative'];
const VALID_DIFFICULTIES: Difficulty[] = ['peaceful', 'easy', 'normal', 'hard'];
const VALID_DIMENSIONS: Dimension[] = ['overworld', 'nether', 'end'];
const VALID_ACCESS_MODES: WorldAccessMode[] = ['friends', 'invite', 'private'];
const VALID_SNAP_ANGLES = [0, 30, 45, 90];
const MAX_MODS_PER_DIM = 4000;
const MAX_WORLDS_FETCH = 50;

const knownCloudWorldIds = new Set<string>();
const foreignCloudWorldIds = new Set<string>();
const lastSyncedDigests = new Map<string, string>();
let knownSettingsOwnerId: string | null = null;
let lastSyncedSettingsDigest: string | null = null;
let cachedDisplayName: string | null = null;

function clampNumber(val: unknown, fallback: number, min?: number, max?: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  const lo = min !== undefined ? Math.max(min, n) : n;
  return max !== undefined ? Math.min(max, lo) : lo;
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  return Math.round(clampNumber(val, fallback, min, max));
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned.length > 0 && VALID_ID_RE.test(cleaned) ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'Player'): string {
  const cleaned = (raw || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 48);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function deriveSafePlayerName(): string {
  if (cachedDisplayName && cachedDisplayName.trim()) {
    return cachedDisplayName;
  }
  const user = auth.currentUser;
  if (!user) return 'Steve';
  if (user.displayName && user.displayName.trim()) {
    return sanitizeDisplayName(user.displayName, 'Player');
  }
  if (user.email) {
    const prefix = user.email.split('@')[0] || 'Player';
    return sanitizeDisplayName(prefix, 'Player');
  }
  return `Player_${user.uid.slice(0, 5)}`;
}

export function sanitizeWorldSettings(raw?: Partial<WorldMultiplayerSettings> | null): WorldMultiplayerSettings {
  const access: WorldAccessMode =
    raw?.access && VALID_ACCESS_MODES.includes(raw.access) ? raw.access : DEFAULT_WORLD_SETTINGS.access;
  return {
    access,
    pvp: typeof raw?.pvp === 'boolean' ? raw.pvp : DEFAULT_WORLD_SETTINGS.pvp,
    keepInventory: typeof raw?.keepInventory === 'boolean' ? raw.keepInventory : DEFAULT_WORLD_SETTINGS.keepInventory,
    mobSpawning: typeof raw?.mobSpawning === 'boolean' ? raw.mobSpawning : DEFAULT_WORLD_SETTINGS.mobSpawning,
    daylightCycle: typeof raw?.daylightCycle === 'boolean' ? raw.daylightCycle : DEFAULT_WORLD_SETTINGS.daylightCycle,
    naturalRegen: typeof raw?.naturalRegen === 'boolean' ? raw.naturalRegen : DEFAULT_WORLD_SETTINGS.naturalRegen,
  };
}

function sanitizeSlots(slots: InventorySlot[] | undefined, maxCount: number): InventorySlot[] {
  const src = Array.isArray(slots) ? slots.slice(0, maxCount) : [];
  return src.map((s) => {
    const id = clampInt(s?.id, ItemId.Air, 0, 1000) as ItemId;
    const count = clampInt(s?.count, 0, 0, 999);
    const out: InventorySlot = { id, count };
    if (typeof s?.enchant === 'string' && s.enchant.trim().length > 0) {
      out.enchant = s.enchant.trim().slice(0, 16);
    }
    return out;
  });
}

function encodeMods(mods?: [string, number][]): string[] {
  if (!Array.isArray(mods) || mods.length === 0) return [];
  const slice = mods.slice(-MAX_MODS_PER_DIM);
  const encoded: string[] = [];
  for (const entry of slice) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const key = typeof entry[0] === 'string' ? entry[0].trim() : '';
    const blockId = clampInt(entry[1], 0, 0, 1000);
    if (!key) continue;
    const str = `${key}:${blockId}`;
    if (str.length >= 3 && str.length <= 48) {
      encoded.push(str);
    }
  }
  return encoded;
}

function decodeMods(raw: unknown): [string, number][] {
  if (!Array.isArray(raw)) return [];
  const out: [string, number][] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const idx = item.lastIndexOf(':');
      if (idx > 0) {
        const key = item.slice(0, idx);
        const val = Number(item.slice(idx + 1));
        if (key && Number.isFinite(val)) {
          out.push([key, Math.round(val)]);
        }
      }
    } else if (Array.isArray(item) && item.length >= 2 && typeof item[0] === 'string') {
      out.push([item[0], Math.round(Number(item[1]) || 0)]);
    }
  }
  return out.slice(-MAX_MODS_PER_DIM);
}

function sanitizeVec3(v: { x: number; y: number; z: number } | undefined, fallback: { x: number; y: number; z: number }) {
  return {
    x: clampNumber(v?.x, fallback.x),
    y: clampNumber(v?.y, fallback.y),
    z: clampNumber(v?.z, fallback.z),
  };
}

function buildProgressPayload(world: SavedWorldData) {
  const mode: GameMode = VALID_MODES.includes(world.mode) ? world.mode : 'survival';
  const difficulty: Difficulty = VALID_DIFFICULTIES.includes(world.difficulty) ? world.difficulty : 'normal';
  const dimension: Dimension = world.dimension && VALID_DIMENSIONS.includes(world.dimension) ? world.dimension : 'overworld';
  const worldSettings = sanitizeWorldSettings(world.worldSettings);
  const x = clampNumber(world.x, 0);
  const y = clampNumber(world.y, 26);
  const z = clampNumber(world.z, 0);

  return {
    name: (typeof world.name === 'string' && world.name.trim().length > 0 ? world.name.trim() : 'New World').slice(0, 64),
    mode,
    difficulty,
    dimension,
    worldSettings,
    armorTier: clampNumber(world.armorTier, 0, 0, 20),
    armorSlots: sanitizeSlots(world.armorSlots, 5),
    xp: clampNumber(world.xp, 0, 0, 100000000),
    dragonDefeated: Boolean(world.dragonDefeated),
    lastPlayed: Math.max(0, Math.round(clampNumber(world.lastPlayed, Date.now(), 0))),
    hp: clampNumber(world.hp, 20, 0, 100),
    hunger: clampNumber(world.hunger, 20, 0, 100),
    x,
    y,
    z,
    respawn: sanitizeVec3(world.respawn, { x, y, z }),
    worldTime: clampNumber(world.worldTime, 110, 0),
    hotbar: sanitizeSlots(world.hotbar, 9),
    backpack: sanitizeSlots(world.backpack, 27),
    chestItems: sanitizeSlots(world.chestItems, 27),
    mods: encodeMods(world.mods),
    netherMods: encodeMods(world.netherMods),
    endMods: encodeMods(world.endMods),
  };
}

function computeWorldDigest(progress: ReturnType<typeof buildProgressPayload>): string {
  const { lastPlayed: _ignored, ...rest } = progress;
  return JSON.stringify(rest);
}

export function resetCloudSaveCache() {
  knownCloudWorldIds.clear();
  foreignCloudWorldIds.clear();
  lastSyncedDigests.clear();
  knownSettingsOwnerId = null;
  lastSyncedSettingsDigest = null;
  cachedDisplayName = null;
}

export async function loadCloudWorlds(): Promise<SavedWorldData[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const path = 'worlds';
  try {
    const q = query(collection(db, path), where('ownerId', '==', user.uid), limit(MAX_WORLDS_FETCH));
    const snap = await getDocs(q);
    const list: SavedWorldData[] = [];
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const id = typeof d.id === 'string' ? d.id : docSnap.id;
      knownCloudWorldIds.add(id);

      const x = clampNumber(d.x, 0);
      const y = clampNumber(d.y, 26);
      const z = clampNumber(d.z, 0);
      const world: SavedWorldData = {
        id,
        name: typeof d.name === 'string' && d.name.trim() ? d.name : 'Saved World',
        seed: clampNumber(d.seed, 0),
        ...(typeof d.seedRaw === 'string' ? { seedRaw: d.seedRaw } : {}),
        mode: VALID_MODES.includes(d.mode) ? d.mode : 'survival',
        difficulty: VALID_DIFFICULTIES.includes(d.difficulty) ? d.difficulty : 'normal',
        dimension: VALID_DIMENSIONS.includes(d.dimension) ? d.dimension : 'overworld',
        worldSettings: sanitizeWorldSettings(d.worldSettings as Partial<WorldMultiplayerSettings> | undefined),
        armorTier: clampNumber(d.armorTier, 0, 0, 20),
        armorSlots: sanitizeSlots(d.armorSlots as InventorySlot[] | undefined, 5),
        xp: clampNumber(d.xp, 0, 0),
        dragonDefeated: Boolean(d.dragonDefeated),
        lastPlayed: clampNumber(d.lastPlayed, Date.now(), 0),
        hp: clampNumber(d.hp, 20, 0, 100),
        hunger: clampNumber(d.hunger, 20, 0, 100),
        x,
        y,
        z,
        respawn: sanitizeVec3(d.respawn as { x: number; y: number; z: number } | undefined, { x, y, z }),
        worldTime: clampNumber(d.worldTime, 110, 0),
        hotbar: sanitizeSlots(d.hotbar as InventorySlot[] | undefined, 9),
        backpack: sanitizeSlots(d.backpack as InventorySlot[] | undefined, 27),
        chestItems: sanitizeSlots(d.chestItems as InventorySlot[] | undefined, 27),
        mods: decodeMods(d.mods),
        netherMods: decodeMods(d.netherMods),
        endMods: decodeMods(d.endMods),
      };
      lastSyncedDigests.set(id, computeWorldDigest(buildProgressPayload(world)));
      list.push(world);
    }
    list.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudWorld(world: SavedWorldData): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const worldId = sanitizeId(world.id, 'w');
  if (foreignCloudWorldIds.has(worldId)) {
    return;
  }

  const progress = buildProgressPayload(world);
  const digest = computeWorldDigest(progress);
  if (lastSyncedDigests.get(worldId) === digest && knownCloudWorldIds.has(worldId)) {
    return;
  }

  const docPath = `worlds/${worldId}`;
  const ref = doc(db, 'worlds', worldId);

  const createDocPayload = () => {
    const base: Record<string, unknown> = {
      id: worldId,
      ownerId: user.uid,
      seed: clampNumber(world.seed, 0),
      ...progress,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof world.seedRaw === 'string') {
      base.seedRaw = world.seedRaw.slice(0, 64);
    }
    return base;
  };

  const updateProgressPayload = () => {
    const { name: _name, mode: _mode, difficulty: _difficulty, ...stateFields } = progress;
    return {
      ...stateFields,
      updatedAt: serverTimestamp(),
    };
  };

  const updateOrMigrate = async () => {
    try {
      await updateDoc(ref, updateProgressPayload());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/not-found|No document to update/i.test(msg)) {
        await setDoc(ref, createDocPayload());
      } else if (/permission|insufficient/i.test(msg) && knownCloudWorldIds.has(worldId)) {
        // Legacy owned document may lack newly required fields or contain deprecated fields; recreate cleanly.
        await deleteDoc(ref);
        await setDoc(ref, createDocPayload());
      } else {
        throw err;
      }
    }
  };

  try {
    if (!knownCloudWorldIds.has(worldId)) {
      let existingSnap;
      try {
        existingSnap = await getDoc(ref);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/permission|insufficient/i.test(msg)) {
          // LocalStorage world ID already exists in Firestore under another account; keep local copy without overwriting.
          foreignCloudWorldIds.add(worldId);
          return;
        }
        throw err;
      }
      if (existingSnap.exists()) {
        knownCloudWorldIds.add(worldId);
        await updateOrMigrate();
      } else {
        await setDoc(ref, createDocPayload());
        knownCloudWorldIds.add(worldId);
      }
    } else {
      await updateOrMigrate();
    }
    lastSyncedDigests.set(worldId, digest);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCloudWorld(worldId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanId = sanitizeId(worldId, 'w');
  const docPath = `worlds/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'worlds', cleanId));
    knownCloudWorldIds.delete(cleanId);
    lastSyncedDigests.delete(cleanId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function loadCloudSettings(): Promise<GameSettings | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const docPath = `userSettings/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'userSettings', user.uid));
    if (!snap.exists()) {
      knownSettingsOwnerId = null;
      return null;
    }
    knownSettingsOwnerId = user.uid;
    const d = snap.data();
    const rawSnap = Number(d.snapAngle);
    const snapAngle = VALID_SNAP_ANGLES.includes(rawSnap) ? rawSnap : 45;
    const sfxVolume = clampNumber(d.sfxVolume, 0.7, 0, 1);
    const renderDistance = clampInt(d.renderDistance, 4, 2, 8);
    const settings: GameSettings = { snapAngle, sfxVolume, renderDistance };
    lastSyncedSettingsDigest = JSON.stringify(settings);
    return settings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveCloudSettings(settings: GameSettings): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const snapAngle = VALID_SNAP_ANGLES.includes(settings.snapAngle) ? settings.snapAngle : 45;
  const sfxVolume = clampNumber(settings.sfxVolume, 0.7, 0, 1);
  const renderDistance = clampInt(settings.renderDistance, 4, 2, 8);
  const clean = { snapAngle, sfxVolume, renderDistance };
  const digest = JSON.stringify(clean);
  if (lastSyncedSettingsDigest === digest && knownSettingsOwnerId === user.uid) return;

  const docPath = `userSettings/${user.uid}`;
  const ref = doc(db, 'userSettings', user.uid);
  try {
    if (knownSettingsOwnerId !== user.uid) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        knownSettingsOwnerId = user.uid;
        await updateDoc(ref, {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: user.uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        knownSettingsOwnerId = user.uid;
      }
    } else {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
    lastSyncedSettingsDigest = digest;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ---------- Friends, Presence, Active Sessions & World Invites ----------

function makeFriendCodeFromUid(uid: string, salt = 0): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < uid.length; i++) {
    h ^= uid.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let code = 'VC';
  let v = h >>> 0;
  for (let i = 0; i < 6; i++) {
    code += alphabet[v % alphabet.length];
    v = (Math.floor(v / alphabet.length) ^ (((h >>> (i * 4)) + i * 17) >>> 0)) >>> 0;
  }
  return code;
}

export function friendshipPairId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}__${uid2}` : `${uid2}__${uid1}`;
}

export async function loadPlayerProfile(): Promise<PlayerProfileRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const profileRef = doc(db, 'playerProfiles', user.uid);
  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) return null;
    const d = snap.data();
    const displayName = sanitizeDisplayName(
      typeof d.displayName === 'string' ? d.displayName : deriveSafePlayerName(),
      'Player'
    );
    const usernameSet = Boolean(d.usernameSet);
    if (usernameSet) {
      cachedDisplayName = displayName;
    }
    const friendCode =
      typeof d.friendCode === 'string' && VALID_FRIEND_CODE_RE.test(d.friendCode)
        ? d.friendCode
        : makeFriendCodeFromUid(user.uid);
    return {
      uid: user.uid,
      displayName,
      friendCode,
      online: Boolean(d.online),
      usernameSet,
      lastSeen: clampNumber(d.lastSeen, Date.now(), 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `playerProfiles/${user.uid}`);
  }
}

export async function ensurePlayerProfile(
  displayNameOverride?: string,
  markUsernameSet = false
): Promise<PlayerProfileRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const displayName = sanitizeDisplayName(displayNameOverride || deriveSafePlayerName(), 'Player');
  const profileRef = doc(db, 'playerProfiles', user.uid);

  let snap;
  try {
    snap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `playerProfiles/${user.uid}`);
  }

  let friendCode = '';
  let usernameSet = markUsernameSet;
  if (snap.exists()) {
    const d = snap.data();
    usernameSet = markUsernameSet || Boolean(d.usernameSet);
    friendCode =
      typeof d.friendCode === 'string' && VALID_FRIEND_CODE_RE.test(d.friendCode)
        ? d.friendCode
        : makeFriendCodeFromUid(user.uid);
    try {
      await updateDoc(profileRef, {
        displayName,
        online: true,
        usernameSet,
        lastSeen: Date.now(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `playerProfiles/${user.uid}`);
    }
  } else {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = makeFriendCodeFromUid(user.uid, attempt);
      if (!VALID_FRIEND_CODE_RE.test(candidate)) continue;
      try {
        const codeSnap = await getDoc(doc(db, 'friendCodes', candidate));
        if (!codeSnap.exists() || codeSnap.data().ownerId === user.uid) {
          friendCode = candidate;
          break;
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `friendCodes/${candidate}`);
      }
    }
    if (!friendCode) friendCode = `VC${Date.now().toString(36).toUpperCase().slice(-6)}`;

    try {
      await setDoc(profileRef, {
        uid: user.uid,
        displayName,
        friendCode,
        online: true,
        usernameSet,
        lastSeen: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `playerProfiles/${user.uid}`);
    }
  }

  if (usernameSet) {
    cachedDisplayName = displayName;
  }

  const codeRef = doc(db, 'friendCodes', friendCode);
  try {
    const codeSnap = await getDoc(codeRef);
    if (!codeSnap.exists()) {
      await setDoc(codeRef, {
        code: friendCode,
        ownerId: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (codeSnap.data().ownerId === user.uid && codeSnap.data().displayName !== displayName) {
      await updateDoc(codeRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendCodes/${friendCode}`);
  }

  return {
    uid: user.uid,
    displayName,
    friendCode,
    online: true,
    usernameSet,
    lastSeen: Date.now(),
  };
}

export async function lookupFriendCode(codeRaw: string): Promise<{ uid: string; displayName: string; code: string } | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const clean = codeRaw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!VALID_FRIEND_CODE_RE.test(clean)) return null;

  try {
    const snap = await getDoc(doc(db, 'friendCodes', clean));
    if (!snap.exists()) return null;
    const d = snap.data();
    if (typeof d.ownerId !== 'string') return null;
    return {
      uid: d.ownerId,
      displayName: sanitizeDisplayName(typeof d.displayName === 'string' ? d.displayName : 'Friend'),
      code: clean,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `friendCodes/${clean}`);
  }
}

export async function sendFriendRequest(
  targetUid: string,
  targetName: string
): Promise<'sent' | 'already_friends' | 'already_pending' | 'self'> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in with Google first.');
  if (targetUid === user.uid) return 'self';

  const pid = friendshipPairId(user.uid, targetUid);
  const myName = deriveSafePlayerName();
  const otherName = sanitizeDisplayName(targetName, 'Friend');
  const userA = user.uid < targetUid ? user.uid : targetUid;
  const userB = user.uid < targetUid ? targetUid : user.uid;
  const nameA = user.uid < targetUid ? myName : otherName;
  const nameB = user.uid < targetUid ? otherName : myName;

  const ref = doc(db, 'friendships', pid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const st = snap.data().status;
      return st === 'accepted' ? 'already_friends' : 'already_pending';
    }
    await setDoc(ref, {
      id: pid,
      userA,
      userB,
      nameA,
      nameB,
      requesterId: user.uid,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `friendships/${pid}`);
  }
}

export async function acceptFriendRequest(pairId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const ref = doc(db, 'friendships', pairId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const d = snap.data();
    const myName = deriveSafePlayerName();
    await updateDoc(ref, {
      status: 'accepted',
      nameA: d.userA === user.uid ? myName : d.nameA,
      nameB: d.userB === user.uid ? myName : d.nameB,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendships/${pairId}`);
  }
}

export async function removeFriendship(pairId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${pairId}`);
  }
}

function parseFriendshipDoc(docSnap: { id: string; data: () => Record<string, unknown> }): FriendshipRecord {
  const d = docSnap.data();
  return {
    id: typeof d.id === 'string' ? d.id : docSnap.id,
    userA: String(d.userA || ''),
    userB: String(d.userB || ''),
    nameA: String(d.nameA || 'Player'),
    nameB: String(d.nameB || 'Player'),
    requesterId: String(d.requesterId || ''),
    status: d.status === 'accepted' ? 'accepted' : 'pending',
  };
}

export async function listFriendships(): Promise<FriendshipRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  try {
    const qA = query(collection(db, 'friendships'), where('userA', '==', user.uid), limit(50));
    const qB = query(collection(db, 'friendships'), where('userB', '==', user.uid), limit(50));
    const [sA, sB] = await Promise.all([getDocs(qA), getDocs(qB)]);
    const map = new Map<string, FriendshipRecord>();
    for (const d of sA.docs) map.set(d.id, parseFriendshipDoc(d));
    for (const d of sB.docs) map.set(d.id, parseFriendshipDoc(d));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'friendships');
  }
}

export function subscribeFriendships(onUpdate: (list: FriendshipRecord[]) => void): () => void {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return () => {};
  const mapA = new Map<string, FriendshipRecord>();
  const mapB = new Map<string, FriendshipRecord>();
  const emit = () => {
    const combined = new Map<string, FriendshipRecord>([...mapA, ...mapB]);
    onUpdate(Array.from(combined.values()));
  };

  const qA = query(collection(db, 'friendships'), where('userA', '==', user.uid), limit(50));
  const qB = query(collection(db, 'friendships'), where('userB', '==', user.uid), limit(50));

  const unsubA = onSnapshot(
    qA,
    (snap) => {
      mapA.clear();
      for (const d of snap.docs) mapA.set(d.id, parseFriendshipDoc(d));
      emit();
    },
    (err) => console.warn('Friendships A listener:', err.message)
  );

  const unsubB = onSnapshot(
    qB,
    (snap) => {
      mapB.clear();
      for (const d of snap.docs) mapB.set(d.id, parseFriendshipDoc(d));
      emit();
    },
    (err) => console.warn('Friendships B listener:', err.message)
  );

  return () => {
    unsubA();
    unsubB();
  };
}

export async function publishActiveSession(session: {
  roomId: string;
  worldName: string;
  mode: GameMode;
  difficulty: Difficulty;
  access: WorldAccessMode;
  playerCount: number;
  maxPlayers?: number;
  active: boolean;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const ref = doc(db, 'activeSessions', user.uid);
  const payload = {
    ownerId: user.uid,
    hostName: deriveSafePlayerName(),
    roomId: sanitizeId(session.roomId, 'room'),
    worldName: (session.worldName || 'Multiplayer World').trim().slice(0, 64),
    mode: VALID_MODES.includes(session.mode) ? session.mode : 'survival',
    difficulty: VALID_DIFFICULTIES.includes(session.difficulty) ? session.difficulty : 'normal',
    access: VALID_ACCESS_MODES.includes(session.access) ? session.access : 'friends',
    playerCount: clampInt(session.playerCount, 1, 0, 16),
    maxPlayers: clampInt(session.maxPlayers ?? 8, 8, 1, 16),
    active: Boolean(session.active),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        hostName: payload.hostName,
        roomId: payload.roomId,
        worldName: payload.worldName,
        mode: payload.mode,
        difficulty: payload.difficulty,
        access: payload.access,
        playerCount: payload.playerCount,
        maxPlayers: payload.maxPlayers,
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `activeSessions/${user.uid}`);
  }
}

export async function clearActiveSession(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const ref = doc(db, 'activeSessions', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        active: false,
        playerCount: 0,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // non-fatal during unload/signout
  }
}

export async function loadFriendActiveSessions(friendUids: string[]): Promise<ActiveSessionRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || friendUids.length === 0) return [];
  const results: ActiveSessionRecord[] = [];
  const now = Date.now();

  await Promise.all(
    friendUids.slice(0, 30).map(async (fUid) => {
      try {
        const snap = await getDoc(doc(db, 'activeSessions', fUid));
        if (!snap.exists()) return;
        const d = snap.data();
        const updatedAtMs =
          d.updatedAt && typeof d.updatedAt.toMillis === 'function' ? d.updatedAt.toMillis() : now;
        // Ignore stale sessions older than 15 minutes
        if (!d.active || now - updatedAtMs > 15 * 60 * 1000) return;
        results.push({
          ownerId: String(d.ownerId || fUid),
          hostName: String(d.hostName || 'Player'),
          roomId: String(d.roomId || ''),
          worldName: String(d.worldName || 'World'),
          mode: VALID_MODES.includes(d.mode) ? d.mode : 'survival',
          difficulty: VALID_DIFFICULTIES.includes(d.difficulty) ? d.difficulty : 'normal',
          access: VALID_ACCESS_MODES.includes(d.access) ? d.access : 'friends',
          playerCount: clampInt(d.playerCount, 1, 0, 16),
          maxPlayers: clampInt(d.maxPlayers, 8, 1, 16),
          active: true,
          updatedAtMs,
        });
      } catch {
        // friend has no active session or permission not yet granted
      }
    })
  );
  return results;
}

export async function loadOpenActiveSessions(): Promise<ActiveSessionRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  try {
    const q = query(
      collection(db, 'activeSessions'),
      where('active', '==', true),
      where('access', '==', 'friends'),
      limit(20)
    );
    const snap = await getDocs(q);
    const now = Date.now();
    const results: ActiveSessionRecord[] = [];
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const ownerId = String(d.ownerId || docSnap.id);
      if (ownerId === user.uid) continue;
      const updatedAtMs =
        d.updatedAt && typeof d.updatedAt.toMillis === 'function' ? d.updatedAt.toMillis() : now;
      if (!d.active || now - updatedAtMs > 15 * 60 * 1000) continue;
      results.push({
        ownerId,
        hostName: String(d.hostName || 'Player'),
        roomId: String(d.roomId || ''),
        worldName: String(d.worldName || 'World'),
        mode: VALID_MODES.includes(d.mode) ? d.mode : 'survival',
        difficulty: VALID_DIFFICULTIES.includes(d.difficulty) ? d.difficulty : 'normal',
        access: VALID_ACCESS_MODES.includes(d.access) ? d.access : 'friends',
        playerCount: clampInt(d.playerCount, 1, 0, 16),
        maxPlayers: clampInt(d.maxPlayers, 8, 1, 16),
        active: true,
        updatedAtMs,
      });
    }
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activeSessions');
  }
}

export async function loadOnlinePlayerProfiles(): Promise<PlayerProfileRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  try {
    const q = query(
      collection(db, 'playerProfiles'),
      where('online', '==', true),
      limit(25)
    );
    const snap = await getDocs(q);
    const now = Date.now();
    const results: PlayerProfileRecord[] = [];
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const uid = String(d.uid || docSnap.id);
      if (uid === user.uid) continue;
      const lastSeen = clampNumber(d.lastSeen, 0, 0);
      if (now - lastSeen > 20 * 60 * 1000) continue;
      results.push({
        uid,
        displayName: sanitizeDisplayName(typeof d.displayName === 'string' ? d.displayName : 'Player', 'Player'),
        friendCode: typeof d.friendCode === 'string' ? d.friendCode : '',
        online: true,
        usernameSet: Boolean(d.usernameSet),
        lastSeen,
      });
    }
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'playerProfiles');
  }
}

export async function sendWorldInvite(
  toUid: string,
  roomId: string,
  worldName: string,
  mode: GameMode,
  difficulty: Difficulty
): Promise<WorldInviteRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || toUid === user.uid) return null;
  const id = `inv_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  const fromName = deriveSafePlayerName();
  const payload = {
    id,
    fromUid: user.uid,
    fromName,
    toUid: sanitizeId(toUid, 'u'),
    roomId: sanitizeId(roomId, 'room'),
    worldName: (worldName || 'World').trim().slice(0, 64),
    mode: VALID_MODES.includes(mode) ? mode : 'survival',
    difficulty: VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'normal',
    status: 'pending' as const,
  };

  try {
    await setDoc(doc(db, 'worldInvites', id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...payload, createdAtMs: Date.now() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `worldInvites/${id}`);
  }
}

export function subscribeIncomingInvites(
  onInvites: (invites: WorldInviteRecord[]) => void
): () => void {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return () => {};
  const q = query(collection(db, 'worldInvites'), where('toUid', '==', user.uid), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const now = Date.now();
      const pending: WorldInviteRecord[] = [];
      for (const dSnap of snap.docs) {
        const d = dSnap.data();
        if (d.status !== 'pending') continue;
        const createdAtMs =
          d.createdAt && typeof d.createdAt.toMillis === 'function' ? d.createdAt.toMillis() : now;
        if (now - createdAtMs > 60 * 60 * 1000) continue;
        pending.push({
          id: String(d.id || dSnap.id),
          fromUid: String(d.fromUid || ''),
          fromName: String(d.fromName || 'Friend'),
          toUid: String(d.toUid || ''),
          roomId: String(d.roomId || ''),
          worldName: String(d.worldName || 'World'),
          mode: VALID_MODES.includes(d.mode) ? d.mode : 'survival',
          difficulty: VALID_DIFFICULTIES.includes(d.difficulty) ? d.difficulty : 'normal',
          status: 'pending',
          createdAtMs,
        });
      }
      pending.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onInvites(pending);
    },
    (err) => {
      console.warn('Invites listener:', err.message);
    }
  );
}

export async function respondToInvite(inviteId: string, status: 'accepted' | 'declined'): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanId = sanitizeId(inviteId, 'inv');
  try {
    await updateDoc(doc(db, 'worldInvites', cleanId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `worldInvites/${cleanId}`);
  }
}
