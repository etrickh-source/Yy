import {
  Difficulty,
  Dimension,
  GameMode,
  LobbyPlayerInfo,
  WorldInviteRecord,
  WorldMultiplayerSettings,
} from './types';

export interface PlayerPosePacket {
  dim: Dimension;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  headY: number;
  leftHand?: [number, number, number];
  rightHand?: [number, number, number];
  heldId?: number;
  speed?: number;
  speaking?: boolean;
}

export interface RoomJoinedPayload {
  roomId: string;
  hostUid: string;
  hostName: string;
  worldName: string;
  seed: number;
  seedRaw?: string;
  mode: GameMode;
  difficulty: Difficulty;
  dimension: Dimension;
  worldTime: number;
  worldSettings: WorldMultiplayerSettings;
  mods: [string, number][];
  netherMods: [string, number][];
  endMods: [string, number][];
  players: { uid: string; displayName: string; pose?: PlayerPosePacket | null }[];
}

export interface MultiplayerCallbacks {
  onConnectionChange?: (connected: boolean) => void;
  onRoomHosted?: (roomId: string, playerCount: number) => void;
  onRoomJoined?: (payload: RoomJoinedPayload) => void;
  onRoomClosed?: (reason: string) => void;
  onRoomError?: (error: string) => void;
  onPlayerJoined?: (uid: string, displayName: string, playerCount: number) => void;
  onPlayerLeft?: (uid: string, playerCount: number) => void;
  onRemotePose?: (uid: string, displayName: string, pose: PlayerPosePacket) => void;
  onRemoteBlockSet?: (senderUid: string, dim: Dimension, x: number, y: number, z: number, id: number) => void;
  onRemoteDamaged?: (fromUid: string, fromName: string, dmg: number) => void;
  onSettingsUpdated?: (worldSettings: WorldMultiplayerSettings, mode: GameMode, difficulty: Difficulty) => void;
  onInviteReceived?: (invite: WorldInviteRecord) => void;
  onRtcSignal?: (fromUid: string, data: Record<string, unknown>) => void;
  onLobbyUpdate?: (players: LobbyPlayerInfo[]) => void;
}

interface VoicePeerNode {
  pc: RTCPeerConnection;
  makingOffer: boolean;
  ignoreOffer: boolean;
  audioEl: HTMLAudioElement | null;
  sourceNode: MediaStreamAudioSourceNode | null;
  panner: PannerNode | null;
  gain: GainNode | null;
}

/**
 * Real-time Java/Simple-Voice-Chat style 3D spatial microphone voice chat over WebRTC.
 * Uses Web Audio API PannerNode (HRTF + inverse distance rolloff) synced to VR head position.
 */
export class VoiceChatManager {
  private ctx: AudioContext | null = null;
  private localStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private peers = new Map<string, VoicePeerNode>();
  private myUid = '';
  private muted = false;
  private active = false;
  private requestingMic = false;
  private sendSignal: (toUid: string, data: Record<string, unknown>) => void;
  private onStatusChange?: (active: boolean, muted: boolean, error?: string | null) => void;

  constructor(
    sendSignal: (toUid: string, data: Record<string, unknown>) => void,
    onStatusChange?: (active: boolean, muted: boolean, error?: string | null) => void
  ) {
    this.sendSignal = sendSignal;
    this.onStatusChange = onStatusChange;
  }

  private ensureAudioContext(): AudioContext | null {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async start(myUid: string): Promise<boolean> {
    this.myUid = myUid;
    if (this.localStream) {
      this.active = true;
      this.ensureAudioContext();
      this.applyMuteState();
      this.onStatusChange?.(true, this.muted, null);
      return true;
    }
    if (this.requestingMic || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    this.requestingMic = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      this.localStream = stream;
      this.active = true;
      const ctx = this.ensureAudioContext();
      if (ctx) {
        this.micSource = ctx.createMediaStreamSource(stream);
        this.analyser = ctx.createAnalyser();
        this.analyser.fftSize = 256;
        this.freqBins = new Uint8Array(this.analyser.frequencyBinCount);
        this.micSource.connect(this.analyser);
      }
      this.applyMuteState();
      for (const peer of this.peers.values()) {
        const senders = peer.pc.getSenders();
        for (const track of stream.getAudioTracks()) {
          if (!senders.some((s) => s.track === track)) {
            peer.pc.addTrack(track, stream);
          }
        }
      }
      this.onStatusChange?.(true, this.muted, null);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
      this.onStatusChange?.(false, this.muted, msg);
      return false;
    } finally {
      this.requestingMic = false;
    }
  }

  stop() {
    this.active = false;
    for (const uid of Array.from(this.peers.keys())) {
      this.removePeer(uid);
    }
    this.micSource?.disconnect();
    this.micSource = null;
    this.analyser = null;
    this.freqBins = null;
    if (this.localStream) {
      for (const t of this.localStream.getTracks()) t.stop();
      this.localStream = null;
    }
    this.onStatusChange?.(false, this.muted, null);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.applyMuteState();
    this.onStatusChange?.(this.active, this.muted, null);
  }

  isMuted(): boolean {
    return this.muted;
  }

  isActive(): boolean {
    return this.active && Boolean(this.localStream);
  }

  private applyMuteState() {
    if (!this.localStream) return;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !this.muted;
    }
  }

  isSpeaking(): boolean {
    if (this.muted || !this.analyser || !this.freqBins) return false;
    this.analyser.getByteFrequencyData(this.freqBins);
    let sum = 0;
    for (let i = 0; i < this.freqBins.length; i++) sum += this.freqBins[i];
    const avg = sum / this.freqBins.length;
    return avg > 14;
  }

  connectPeer(peerUid: string) {
    if (!this.myUid || peerUid === this.myUid || this.peers.has(peerUid)) return;
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    const node: VoicePeerNode = {
      pc,
      makingOffer: false,
      ignoreOffer: false,
      audioEl: null,
      sourceNode: null,
      panner: null,
      gain: null,
    };
    this.peers.set(peerUid, node);

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        this.sendSignal(peerUid, { candidate: e.candidate.toJSON() });
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        node.makingOffer = true;
        await pc.setLocalDescription();
        if (pc.localDescription) {
          this.sendSignal(peerUid, { description: pc.localDescription.toJSON() });
        }
      } catch {
        // ignore transient negotiation errors
      } finally {
        node.makingOffer = false;
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track]);
      this.attachRemoteStream(peerUid, node, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') {
        pc.restartIce();
      }
    };

    // Trigger offerer side deterministically so peers connect even before mic track attaches
    if (this.myUid < peerUid) {
      try {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      } catch {
        // ignore if already added
      }
    }
  }

  private attachRemoteStream(_peerUid: string, node: VoicePeerNode, stream: MediaStream) {
    if (!node.audioEl) {
      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', 'true');
      // Keep native element muted so Web Audio HRTF PannerNode owns all spatial output without double audio
      audioEl.muted = true;
      audioEl.srcObject = stream;
      audioEl.style.display = 'none';
      document.body.appendChild(audioEl);
      void audioEl.play().catch(() => {});
      node.audioEl = audioEl;
    }

    const ctx = this.ensureAudioContext();
    if (!ctx) {
      if (node.audioEl) node.audioEl.muted = false;
      return;
    }

    try {
      node.sourceNode?.disconnect();
      const source = ctx.createMediaStreamSource(stream);
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 2.5;
      panner.maxDistance = 28;
      panner.rolloffFactor = 1.4;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;
      panner.coneOuterGain = 1;

      const gain = ctx.createGain();
      gain.gain.value = 1.15;

      source.connect(panner);
      panner.connect(gain);
      gain.connect(ctx.destination);

      node.sourceNode = source;
      node.panner = panner;
      node.gain = gain;
    } catch {
      if (node.audioEl) node.audioEl.muted = false;
    }
  }

  async handleSignal(fromUid: string, data: Record<string, unknown>) {
    if (!this.myUid) return;
    if (!this.peers.has(fromUid)) {
      this.connectPeer(fromUid);
    }
    const node = this.peers.get(fromUid);
    if (!node) return;
    const pc = node.pc;
    const polite = this.myUid > fromUid;

    try {
      if (data.description) {
        const desc = data.description as RTCSessionDescriptionInit;
        const offerCollision =
          desc.type === 'offer' && (node.makingOffer || pc.signalingState !== 'stable');
        node.ignoreOffer = !polite && offerCollision;
        if (node.ignoreOffer) return;

        await pc.setRemoteDescription(desc);
        if (desc.type === 'offer') {
          await pc.setLocalDescription();
          if (pc.localDescription) {
            this.sendSignal(fromUid, { description: pc.localDescription.toJSON() });
          }
        }
      } else if (data.candidate) {
        try {
          await pc.addIceCandidate(data.candidate as RTCIceCandidateInit);
        } catch (err) {
          if (!node.ignoreOffer) throw err;
        }
      }
    } catch {
      // ignore stale ICE/SDP race
    }
  }

  removePeer(peerUid: string) {
    const node = this.peers.get(peerUid);
    if (!node) return;
    try {
      node.sourceNode?.disconnect();
      node.panner?.disconnect();
      node.gain?.disconnect();
      if (node.audioEl) {
        node.audioEl.srcObject = null;
        node.audioEl.remove();
      }
      node.pc.close();
    } catch {
      // ignore
    }
    this.peers.delete(peerUid);
  }

  updateListener(pos: { x: number; y: number; z: number }, fwd: { x: number; y: number; z: number }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const l = ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = fwd.x;
      l.forwardY.value = fwd.y;
      l.forwardZ.value = fwd.z;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else if (typeof l.setPosition === 'function') {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
    }
  }

  updatePeerPosition(peerUid: string, pos: { x: number; y: number; z: number }, sameDimension: boolean) {
    const node = this.peers.get(peerUid);
    if (!node?.panner || !node.gain) return;
    node.gain.gain.value = sameDimension ? 1.15 : 0;
    if (node.panner.positionX) {
      node.panner.positionX.value = pos.x;
      node.panner.positionY.value = pos.y;
      node.panner.positionZ.value = pos.z;
    } else if (typeof node.panner.setPosition === 'function') {
      node.panner.setPosition(pos.x, pos.y, pos.z);
    }
  }
}

/**
 * WebSocket client for VoxelCraft VR multiplayer worlds & friend presence.
 */
export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private uid = '';
  private displayName = 'Player';
  private friendUids: string[] = [];
  private callbacks: MultiplayerCallbacks;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private closed = false;
  private pendingMessages: string[] = [];
  private pendingHostMsg: Record<string, unknown> | null = null;
  private pendingJoinRoomId: string | null = null;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  connect() {
    if (this.closed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.callbacks.onConnectionChange?.(false);
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.callbacks.onConnectionChange?.(true);
      if (this.uid) {
        this.rawSend({
          type: 'auth:hello',
          uid: this.uid,
          displayName: this.displayName,
          friendUids: this.friendUids,
        });
        if (this.pendingHostMsg) {
          this.rawSend(this.pendingHostMsg);
        } else if (this.pendingJoinRoomId) {
          this.rawSend({ type: 'room:join', roomId: this.pendingJoinRoomId });
        }
      }
      while (this.pendingMessages.length > 0 && ws.readyState === WebSocket.OPEN) {
        const next = this.pendingMessages.shift();
        if (next) ws.send(next);
      }
    };

    ws.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = msg.type;
      if (type === 'room:hosted') {
        this.callbacks.onRoomHosted?.(String(msg.roomId || ''), Number(msg.playerCount || 1));
      } else if (type === 'room:joined') {
        this.pendingJoinRoomId = null;
        this.callbacks.onRoomJoined?.(msg as unknown as RoomJoinedPayload);
      } else if (type === 'room:closed') {
        this.pendingHostMsg = null;
        this.pendingJoinRoomId = null;
        this.callbacks.onRoomClosed?.(String(msg.reason || 'Host closed the room.'));
      } else if (type === 'room:error') {
        this.pendingJoinRoomId = null;
        this.callbacks.onRoomError?.(String(msg.error || 'Unable to join room.'));
      } else if (type === 'room:player_joined') {
        this.callbacks.onPlayerJoined?.(
          String(msg.uid || ''),
          String(msg.displayName || 'Friend'),
          Number(msg.playerCount || 1)
        );
      } else if (type === 'room:player_left') {
        this.callbacks.onPlayerLeft?.(String(msg.uid || ''), Number(msg.playerCount || 1));
      } else if (type === 'player:pose') {
        if (msg.pose && typeof msg.pose === 'object') {
          this.callbacks.onRemotePose?.(
            String(msg.uid || ''),
            String(msg.displayName || 'Friend'),
            msg.pose as PlayerPosePacket
          );
        }
      } else if (type === 'block:set') {
        this.callbacks.onRemoteBlockSet?.(
          String(msg.senderUid || ''),
          (msg.dim as Dimension) || 'overworld',
          Number(msg.x),
          Number(msg.y),
          Number(msg.z),
          Number(msg.id)
        );
      } else if (type === 'player:damaged') {
        this.callbacks.onRemoteDamaged?.(
          String(msg.fromUid || ''),
          String(msg.fromName || 'Friend'),
          Number(msg.dmg || 2)
        );
      } else if (type === 'room:settings_updated') {
        this.callbacks.onSettingsUpdated?.(
          msg.worldSettings as WorldMultiplayerSettings,
          msg.mode as GameMode,
          msg.difficulty as Difficulty
        );
      } else if (type === 'invite:received' && msg.invite) {
        this.callbacks.onInviteReceived?.(msg.invite as WorldInviteRecord);
      } else if (type === 'rtc:signal' && msg.data) {
        this.callbacks.onRtcSignal?.(String(msg.fromUid || ''), msg.data as Record<string, unknown>);
      } else if (type === 'lobby:state' && Array.isArray(msg.players)) {
        this.callbacks.onLobbyUpdate?.(msg.players as LobbyPlayerInfo[]);
      }
    };

    ws.onclose = () => {
      this.callbacks.onConnectionChange?.(false);
      if (this.ws === ws) this.ws = null;
      if (!this.closed && this.reconnectTimer === null && this.reconnectAttempts < 6) {
        const delay = Math.min(30000, 2500 * Math.pow(2, this.reconnectAttempts));
        this.reconnectAttempts += 1;
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, delay);
      }
    };

    ws.onerror = () => {
      // handled in onclose
    };
  }

  private rawSend(obj: Record<string, unknown>) {
    const str = JSON.stringify(obj);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(str);
    } else {
      this.pendingMessages.push(str);
      if (this.pendingMessages.length > 50) this.pendingMessages.shift();
      this.connect();
    }
  }

  setIdentity(uid: string, displayName: string, friendUids: string[]) {
    this.uid = uid;
    this.displayName = displayName;
    this.friendUids = friendUids;
    if (!uid) {
      this.pendingHostMsg = null;
      this.pendingJoinRoomId = null;
      return;
    }
    this.reconnectAttempts = 0;
    this.connect();
    this.rawSend({
      type: 'auth:hello',
      uid,
      displayName,
      friendUids,
    });
  }

  syncFriends(friendUids: string[]) {
    this.friendUids = friendUids;
    if (!this.uid) return;
    this.rawSend({ type: 'friends:sync', friendUids });
  }

  hostRoom(payload: {
    roomId: string;
    worldName: string;
    seed: number;
    seedRaw?: string;
    mode: GameMode;
    difficulty: Difficulty;
    dimension: Dimension;
    worldTime: number;
    worldSettings: WorldMultiplayerSettings;
    mods: [string, number][];
    netherMods: [string, number][];
    endMods: [string, number][];
  }) {
    const msg = {
      type: 'room:host',
      ...payload,
      friendUids: this.friendUids,
    };
    this.pendingHostMsg = msg;
    this.pendingJoinRoomId = null;
    this.rawSend(msg);
  }

  updateRoomSettings(worldSettings: WorldMultiplayerSettings, mode: GameMode, difficulty: Difficulty) {
    if (this.pendingHostMsg) {
      this.pendingHostMsg.worldSettings = worldSettings;
      this.pendingHostMsg.mode = mode;
      this.pendingHostMsg.difficulty = difficulty;
    }
    this.rawSend({
      type: 'room:update_settings',
      worldSettings,
      mode,
      difficulty,
    });
  }

  sendInvite(toUid: string, inviteId?: string) {
    this.rawSend({ type: 'room:invite', toUid, inviteId });
  }

  joinRoom(roomId: string) {
    this.pendingHostMsg = null;
    this.pendingJoinRoomId = roomId;
    this.rawSend({ type: 'room:join', roomId });
  }

  leaveRoom() {
    this.pendingHostMsg = null;
    this.pendingJoinRoomId = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
  }

  sendPose(pose: PlayerPosePacket) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:pose', pose }));
    }
  }

  sendBlockSet(dim: Dimension, x: number, y: number, z: number, id: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'block:set', dim, x, y, z, id }));
    }
  }

  sendPlayerHit(targetUid: string, dmg: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'player:hit', targetUid, dmg }));
    }
  }

  sendRtcSignal(toUid: string, data: Record<string, unknown>) {
    this.rawSend({ type: 'rtc:signal', toUid, data });
  }

  dispose() {
    this.closed = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.leaveRoom();
    this.ws?.close();
    this.ws = null;
  }
}
