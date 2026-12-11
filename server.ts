import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const AUDIO_ROOT = path.resolve(PUBLIC_DIR, 'audio');
const SFX_ROOT = path.resolve(AUDIO_ROOT, 'sfx');
const MUSIC_ROOT = path.resolve(AUDIO_ROOT, 'music');
const MANIFEST_PATH = path.resolve(AUDIO_ROOT, 'manifest.json');
const DIST_DIR = path.resolve(__dirname, 'dist');
const DIST_AUDIO_ROOT = path.resolve(DIST_DIR, 'audio');

const ALLOWED_EXTS = new Set(['.ogg', '.mp3', '.wav', '.m4a', '.aac', '.flac', '.webm', '.opus']);

interface AudioManifest {
  updatedAt: number | null;
  sfx: string[];
  music: string[];
}

function walkAudioFiles(dir: string, urlPrefix: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  const stack: string[] = [dir];

  while (stack.length > 0) {
    const current = stack.pop()!;
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.resolve(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ALLOWED_EXTS.has(ext)) {
          const rel = path.relative(dir, fullPath).replace(/\\/g, '/');
          results.push(`${urlPrefix}/${rel}`);
        }
      }
    }
  }

  results.sort((a, b) => a.localeCompare(b));
  return results;
}

function readManifest(): AudioManifest {
  for (const candidate of [MANIFEST_PATH, path.resolve(DIST_AUDIO_ROOT, 'manifest.json')]) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw) as Partial<AudioManifest>;
        if (Array.isArray(parsed.sfx) && Array.isArray(parsed.music) && (parsed.sfx.length > 0 || parsed.music.length > 0)) {
          return {
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : null,
            sfx: parsed.sfx,
            music: parsed.music,
          };
        }
      }
    } catch {
      // Fallback to directory scan
    }
  }
  const sfx = walkAudioFiles(SFX_ROOT, '/audio/sfx');
  const music = walkAudioFiles(MUSIC_ROOT, '/audio/music');
  return {
    updatedAt: sfx.length > 0 || music.length > 0 ? Date.now() : null,
    sfx,
    music,
  };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '2mb' }));

  // Serve permanently bundled /audio assets from public/audio (or dist/audio in production)
  const audioServeDir = fs.existsSync(AUDIO_ROOT) ? AUDIO_ROOT : DIST_AUDIO_ROOT;
  app.use('/audio', express.static(audioServeDir, { maxAge: '7d' }));

  app.get('/api/audio-pack/manifest', (_req, res) => {
    const manifest = readManifest();
    res.json({
      updatedAt: manifest.updatedAt,
      sfxCount: manifest.sfx.length,
      musicCount: manifest.music.length,
      sfx: manifest.sfx,
      music: manifest.music,
    });
  });

  const server = http.createServer(app);

  // ---------- Authoritative Multiplayer & WebRTC Voice Signaling Server (/ws) ----------
  type WorldAccess = 'friends' | 'invite' | 'private';
  interface ServerWorldSettings {
    access: WorldAccess;
    pvp: boolean;
    keepInventory: boolean;
    mobSpawning: boolean;
    daylightCycle: boolean;
    naturalRegen: boolean;
  }

  interface RoomPlayer {
    uid: string;
    displayName: string;
    ws: WebSocket;
    pose: Record<string, unknown> | null;
  }

  interface RoomState {
    roomId: string;
    hostUid: string;
    hostName: string;
    worldName: string;
    seed: number;
    seedRaw?: string;
    mode: 'survival' | 'creative';
    difficulty: 'peaceful' | 'easy' | 'normal' | 'hard';
    dimension: 'overworld' | 'nether' | 'end';
    worldTime: number;
    worldSettings: ServerWorldSettings;
    overworldMods: Map<string, number>;
    netherMods: Map<string, number>;
    endMods: Map<string, number>;
    invitedUids: Set<string>;
    friendUids: Set<string>;
    players: Map<string, RoomPlayer>;
  }

  interface SocketMeta {
    uid: string;
    displayName: string;
    friendUids: Set<string>;
    roomId: string | null;
    isAlive: boolean;
  }

  const MAX_ROOM_PLAYERS = 8;
  const MAX_ROOM_MODS = 4000;
  const rooms = new Map<string, RoomState>();
  const userSockets = new Map<string, Set<WebSocket>>();
  const socketMeta = new WeakMap<WebSocket, SocketMeta>();

  const sendWs = (ws: WebSocket, msg: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  };

  const broadcastRoom = (room: RoomState, msg: Record<string, unknown>, excludeUid?: string) => {
    const raw = JSON.stringify(msg);
    for (const peer of room.players.values()) {
      if (excludeUid && peer.uid === excludeUid) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(raw);
      }
    }
  };

  const sanitizeSettings = (raw: Partial<ServerWorldSettings> | undefined): ServerWorldSettings => ({
    access: raw?.access === 'invite' || raw?.access === 'private' ? raw.access : 'friends',
    pvp: Boolean(raw?.pvp),
    keepInventory: raw?.keepInventory !== false,
    mobSpawning: raw?.mobSpawning !== false,
    daylightCycle: raw?.daylightCycle !== false,
    naturalRegen: raw?.naturalRegen !== false,
  });

  const loadModArrayIntoMap = (arr: unknown, target: Map<string, number>) => {
    target.clear();
    if (!Array.isArray(arr)) return;
    const sliced = arr.slice(-MAX_ROOM_MODS);
    for (const item of sliced) {
      if (Array.isArray(item) && item.length >= 2 && typeof item[0] === 'string') {
        const blockId = Math.max(0, Math.min(1000, Math.round(Number(item[1]) || 0)));
        target.set(item[0].slice(0, 32), blockId);
      }
    }
  };

  const buildLobbyPlayers = () => {
    const byUid = new Map<
      string,
      {
        uid: string;
        displayName: string;
        status: 'in_world' | 'online';
        roomId?: string;
        worldName?: string;
        hostName?: string;
        mode?: 'survival' | 'creative';
        difficulty?: 'peaceful' | 'easy' | 'normal' | 'hard';
        access?: 'friends' | 'invite' | 'private';
        playerCount?: number;
        maxPlayers?: number;
        isHost?: boolean;
      }
    >();

    for (const [uid, sockets] of userSockets.entries()) {
      let chosenMeta: SocketMeta | null = null;
      for (const s of sockets) {
        if (s.readyState !== WebSocket.OPEN) continue;
        const m = socketMeta.get(s);
        if (!m || !m.uid) continue;
        if (!chosenMeta || (m.roomId && !chosenMeta.roomId)) {
          chosenMeta = m;
        }
      }
      if (!chosenMeta) continue;

      const room = chosenMeta.roomId ? rooms.get(chosenMeta.roomId) : undefined;
      if (room && room.worldSettings.access !== 'private') {
        byUid.set(uid, {
          uid,
          displayName: chosenMeta.displayName,
          status: 'in_world',
          roomId: room.roomId,
          worldName: room.worldName,
          hostName: room.hostName,
          mode: room.mode,
          difficulty: room.difficulty,
          access: room.worldSettings.access,
          playerCount: room.players.size,
          maxPlayers: MAX_ROOM_PLAYERS,
          isHost: room.hostUid === uid,
        });
      } else {
        byUid.set(uid, {
          uid,
          displayName: chosenMeta.displayName,
          status: 'online',
        });
      }
    }

    return Array.from(byUid.values()).slice(0, 30);
  };

  const broadcastLobbyState = () => {
    const players = buildLobbyPlayers();
    const raw = JSON.stringify({ type: 'lobby:state', players });
    for (const client of wss.clients) {
      if (client.readyState !== WebSocket.OPEN) continue;
      const m = socketMeta.get(client);
      if (m && m.uid) {
        client.send(raw);
      }
    }
  };

  const removePlayerFromRoom = (ws: WebSocket, meta: SocketMeta) => {
    if (!meta.roomId) return;
    const room = rooms.get(meta.roomId);
    meta.roomId = null;
    if (!room) return;

    if (room.hostUid === meta.uid) {
      broadcastRoom(room, { type: 'room:closed', roomId: room.roomId, reason: 'Host left the world.' }, meta.uid);
      for (const peer of room.players.values()) {
        const pm = socketMeta.get(peer.ws);
        if (pm && pm.roomId === room.roomId) pm.roomId = null;
      }
      rooms.delete(room.roomId);
      broadcastLobbyState();
      return;
    }

    room.players.delete(meta.uid);
    broadcastRoom(room, {
      type: 'room:player_left',
      roomId: room.roomId,
      uid: meta.uid,
      playerCount: room.players.size,
    });
    broadcastLobbyState();
  };

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4 * 1024 * 1024 });

  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      const meta = socketMeta.get(ws);
      if (!meta) continue;
      if (!meta.isAlive) {
        ws.terminate();
        continue;
      }
      meta.isAlive = false;
      ws.ping();
    }
  }, 25000);

  wss.on('close', () => clearInterval(heartbeatInterval));

  wss.on('connection', (ws) => {
    const meta: SocketMeta = {
      uid: '',
      displayName: 'Player',
      friendUids: new Set(),
      roomId: null,
      isAlive: true,
    };
    socketMeta.set(ws, meta);

    ws.on('pong', () => {
      meta.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'auth:hello') {
        const uid = typeof msg.uid === 'string' ? msg.uid.trim().slice(0, 128) : '';
        if (!uid) return;
        if (meta.uid && meta.uid !== uid) {
          userSockets.get(meta.uid)?.delete(ws);
        }
        meta.uid = uid;
        meta.displayName =
          typeof msg.displayName === 'string' && msg.displayName.trim()
            ? msg.displayName.trim().slice(0, 48)
            : 'Player';
        if (Array.isArray(msg.friendUids)) {
          meta.friendUids = new Set(msg.friendUids.filter((id): id is string => typeof id === 'string').slice(0, 100));
        }
        let set = userSockets.get(uid);
        if (!set) {
          set = new Set();
          userSockets.set(uid, set);
        }
        set.add(ws);
        if (meta.roomId) {
          const hosted = rooms.get(meta.roomId);
          if (hosted) {
            const p = hosted.players.get(uid);
            if (p) p.displayName = meta.displayName;
            if (hosted.hostUid === uid) hosted.hostName = meta.displayName;
          }
        }
        sendWs(ws, { type: 'auth:ack', uid });
        broadcastLobbyState();
        return;
      }

      if (!meta.uid) {
        sendWs(ws, { type: 'room:error', error: 'Not authenticated yet.' });
        return;
      }

      if (type === 'friends:sync') {
        if (Array.isArray(msg.friendUids)) {
          meta.friendUids = new Set(msg.friendUids.filter((id): id is string => typeof id === 'string').slice(0, 100));
          if (meta.roomId) {
            const hosted = rooms.get(meta.roomId);
            if (hosted && hosted.hostUid === meta.uid) {
              hosted.friendUids = new Set(meta.friendUids);
            }
          }
        }
        return;
      }

      if (type === 'room:host') {
        const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim().slice(0, 128) : '';
        if (!roomId) return;

        // Close previous room if switching
        if (meta.roomId && meta.roomId !== roomId) {
          removePlayerFromRoom(ws, meta);
        }

        const existing = rooms.get(roomId);
        if (existing && existing.hostUid !== meta.uid) {
          sendWs(ws, { type: 'room:error', error: 'Room ID already owned by another host.' });
          return;
        }

        const friendUids = Array.isArray(msg.friendUids)
          ? new Set(msg.friendUids.filter((id): id is string => typeof id === 'string').slice(0, 100))
          : new Set(meta.friendUids);

        const room: RoomState = existing || {
          roomId,
          hostUid: meta.uid,
          hostName: meta.displayName,
          worldName: typeof msg.worldName === 'string' ? msg.worldName.slice(0, 64) : 'Multiplayer World',
          seed: typeof msg.seed === 'number' && Number.isFinite(msg.seed) ? msg.seed : 42197,
          seedRaw: typeof msg.seedRaw === 'string' ? msg.seedRaw.slice(0, 64) : undefined,
          mode: msg.mode === 'creative' ? 'creative' : 'survival',
          difficulty:
            msg.difficulty === 'peaceful' || msg.difficulty === 'easy' || msg.difficulty === 'hard'
              ? msg.difficulty
              : 'normal',
          dimension: msg.dimension === 'nether' || msg.dimension === 'end' ? msg.dimension : 'overworld',
          worldTime: typeof msg.worldTime === 'number' && Number.isFinite(msg.worldTime) ? msg.worldTime : 110,
          worldSettings: sanitizeSettings(msg.worldSettings as Partial<ServerWorldSettings> | undefined),
          overworldMods: new Map(),
          netherMods: new Map(),
          endMods: new Map(),
          invitedUids: new Set(),
          friendUids,
          players: new Map(),
        };

        room.hostName = meta.displayName;
        room.worldName = typeof msg.worldName === 'string' ? msg.worldName.slice(0, 64) : room.worldName;
        room.worldSettings = sanitizeSettings(msg.worldSettings as Partial<ServerWorldSettings> | undefined);
        room.friendUids = friendUids;
        if (!existing) {
          loadModArrayIntoMap(msg.mods, room.overworldMods);
          loadModArrayIntoMap(msg.netherMods, room.netherMods);
          loadModArrayIntoMap(msg.endMods, room.endMods);
          rooms.set(roomId, room);
        }

        room.players.set(meta.uid, {
          uid: meta.uid,
          displayName: meta.displayName,
          ws,
          pose: null,
        });
        meta.roomId = roomId;

        sendWs(ws, {
          type: 'room:hosted',
          roomId,
          playerCount: room.players.size,
        });
        broadcastLobbyState();
        return;
      }

      if (type === 'room:update_settings') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        if (!room || room.hostUid !== meta.uid) return;
        room.worldSettings = sanitizeSettings(msg.worldSettings as Partial<ServerWorldSettings> | undefined);
        if (msg.mode === 'survival' || msg.mode === 'creative') room.mode = msg.mode;
        if (
          msg.difficulty === 'peaceful' ||
          msg.difficulty === 'easy' ||
          msg.difficulty === 'normal' ||
          msg.difficulty === 'hard'
        ) {
          room.difficulty = msg.difficulty;
        }
        broadcastRoom(room, {
          type: 'room:settings_updated',
          roomId: room.roomId,
          worldSettings: room.worldSettings,
          mode: room.mode,
          difficulty: room.difficulty,
        });
        broadcastLobbyState();
        return;
      }

      if (type === 'room:invite') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        const toUid = typeof msg.toUid === 'string' ? msg.toUid.trim() : '';
        if (!room || room.hostUid !== meta.uid || !toUid) return;
        room.invitedUids.add(toUid);
        const targets = userSockets.get(toUid);
        if (targets) {
          const invitePayload = {
            type: 'invite:received',
            invite: {
              id: typeof msg.inviteId === 'string' ? msg.inviteId : `ws_inv_${Date.now()}`,
              fromUid: meta.uid,
              fromName: meta.displayName,
              toUid,
              roomId: room.roomId,
              worldName: room.worldName,
              mode: room.mode,
              difficulty: room.difficulty,
              status: 'pending',
              createdAtMs: Date.now(),
            },
          };
          for (const tWs of targets) sendWs(tWs, invitePayload);
        }
        return;
      }

      if (type === 'room:join') {
        const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
        const room = rooms.get(roomId);
        if (!room) {
          sendWs(ws, { type: 'room:error', error: 'Host is no longer in this world session.' });
          return;
        }
        const isHost = meta.uid === room.hostUid;
        const isInvited = room.invitedUids.has(meta.uid);

        if (!isHost) {
          if (room.worldSettings.access === 'private') {
            sendWs(ws, { type: 'room:error', error: 'This world is set to Private.' });
            return;
          }
          if (room.worldSettings.access === 'invite' && !isInvited) {
            sendWs(ws, { type: 'room:error', error: 'Invite required: ask the host to send you a world invite.' });
            return;
          }
        }

        if (room.players.size >= MAX_ROOM_PLAYERS && !room.players.has(meta.uid)) {
          sendWs(ws, { type: 'room:error', error: 'World is full (max 8 players).' });
          return;
        }

        if (meta.roomId && meta.roomId !== roomId) {
          removePlayerFromRoom(ws, meta);
        }

        room.players.set(meta.uid, {
          uid: meta.uid,
          displayName: meta.displayName,
          ws,
          pose: null,
        });
        meta.roomId = roomId;

        const existingPeers = Array.from(room.players.values())
          .filter((p) => p.uid !== meta.uid)
          .map((p) => ({ uid: p.uid, displayName: p.displayName, pose: p.pose }));

        sendWs(ws, {
          type: 'room:joined',
          roomId: room.roomId,
          hostUid: room.hostUid,
          hostName: room.hostName,
          worldName: room.worldName,
          seed: room.seed,
          seedRaw: room.seedRaw,
          mode: room.mode,
          difficulty: room.difficulty,
          dimension: room.dimension,
          worldTime: room.worldTime,
          worldSettings: room.worldSettings,
          mods: Array.from(room.overworldMods.entries()),
          netherMods: Array.from(room.netherMods.entries()),
          endMods: Array.from(room.endMods.entries()),
          players: existingPeers,
        });

        broadcastRoom(
          room,
          {
            type: 'room:player_joined',
            roomId: room.roomId,
            uid: meta.uid,
            displayName: meta.displayName,
            playerCount: room.players.size,
          },
          meta.uid
        );
        broadcastLobbyState();
        return;
      }

      if (type === 'room:leave') {
        removePlayerFromRoom(ws, meta);
        return;
      }

      if (type === 'player:pose') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        if (!room) return;
        const rp = room.players.get(meta.uid);
        if (!rp) return;
        const pose = msg.pose as Record<string, unknown> | undefined;
        if (!pose || typeof pose !== 'object') return;
        rp.pose = pose;
        broadcastRoom(
          room,
          {
            type: 'player:pose',
            uid: meta.uid,
            displayName: meta.displayName,
            pose,
          },
          meta.uid
        );
        return;
      }

      if (type === 'block:set') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        if (!room) return;
        const dim = msg.dim === 'nether' || msg.dim === 'end' ? msg.dim : 'overworld';
        const x = Math.round(Number(msg.x));
        const y = Math.round(Number(msg.y));
        const z = Math.round(Number(msg.z));
        const id = Math.max(0, Math.min(1000, Math.round(Number(msg.id) || 0)));
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || y < 1 || y >= 48) return;

        const targetMap = dim === 'nether' ? room.netherMods : dim === 'end' ? room.endMods : room.overworldMods;
        targetMap.set(`${x},${y},${z}`, id);
        if (targetMap.size > MAX_ROOM_MODS) {
          const oldestKey = targetMap.keys().next().value;
          if (oldestKey) targetMap.delete(oldestKey);
        }

        broadcastRoom(
          room,
          {
            type: 'block:set',
            senderUid: meta.uid,
            dim,
            x,
            y,
            z,
            id,
          },
          meta.uid
        );
        return;
      }

      if (type === 'player:hit') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        if (!room || !room.worldSettings.pvp) return;
        const targetUid = typeof msg.targetUid === 'string' ? msg.targetUid : '';
        const dmg = Math.max(1, Math.min(20, Math.round(Number(msg.dmg) || 2)));
        const target = room.players.get(targetUid);
        if (!target) return;
        sendWs(target.ws, {
          type: 'player:damaged',
          fromUid: meta.uid,
          fromName: meta.displayName,
          dmg,
        });
        return;
      }

      if (type === 'rtc:signal') {
        const room = meta.roomId ? rooms.get(meta.roomId) : undefined;
        if (!room) return;
        const toUid = typeof msg.toUid === 'string' ? msg.toUid : '';
        const target = room.players.get(toUid);
        if (!target) return;
        sendWs(target.ws, {
          type: 'rtc:signal',
          fromUid: meta.uid,
          data: msg.data,
        });
      }
    });

    ws.on('close', () => {
      if (meta.uid) {
        const set = userSockets.get(meta.uid);
        if (set) {
          set.delete(ws);
          if (set.size === 0) userSockets.delete(meta.uid);
        }
      }
      removePlayerFromRoom(ws, meta);
      broadcastLobbyState();
    });
  });

  const isProd = process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VoxelCraft VR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
