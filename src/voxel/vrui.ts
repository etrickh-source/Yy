import * as THREE from 'three';
import { sound } from './audio';
import {
  ActiveSessionRecord,
  DEFAULT_WORLD_SETTINGS,
  Difficulty,
  FAMOUS_MC_SEEDS,
  GameMode,
  GameSettings,
  LobbyPlayerInfo,
  SavedWorldData,
  VRScreen,
  WorldAccessMode,
  WorldInviteRecord,
  WorldMultiplayerSettings,
  resolveMinecraftSeed,
} from './types';

interface PanelButton {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

export interface CreateDraft {
  name: string;
  mode: GameMode;
  difficulty: Difficulty;
  seedRaw: string;
  seed: number;
  worldSettings: WorldMultiplayerSettings;
}

export interface VRFriendEntry {
  uid: string;
  name: string;
  status: 'accepted' | 'pending_in' | 'pending_out';
  pairId: string;
  session?: ActiveSessionRecord;
}

const PRESET_NAMES = [
  'Survival Valley',
  'Nether Quest',
  'Emerald Peaks',
  'Oak Hollow',
  'Timber Ridge',
  'Crystal Cavern',
  'Sunlit Shores',
  'Alpine Frontier',
];

const KEY_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BKSP'],
  ['CLEAR', 'SPACE', 'DONE'],
];

export class VRMenuSystem {
  readonly group = new THREE.Group();
  readonly logoGroup = new THREE.Group();

  private mainPanel: THREE.Mesh;
  private mainCanvas: HTMLCanvasElement;
  private mainCtx: CanvasRenderingContext2D;
  private mainTex: THREE.CanvasTexture;
  private mainButtons: PanelButton[] = [];

  private kbPanel: THREE.Mesh;
  private kbCanvas: HTMLCanvasElement;
  private kbCtx: CanvasRenderingContext2D;
  private kbTex: THREE.CanvasTexture;
  private kbButtons: PanelButton[] = [];

  private stoneTex: THREE.CanvasTexture;
  private screen: VRScreen = 'title';
  private returnScreenFromOptions: VRScreen = 'title';
  private returnScreenFromFriends: VRScreen = 'title';
  private returnScreenFromWorldSettings: VRScreen = 'create';
  private keyboardOpen = false;
  private kbTarget: 'name' | 'seed' = 'name';
  private famousSeedIdx = 0;
  private hoverMainId: string | null = null;
  private hoverKbId: string | null = null;
  private pokeCooldown = 0;

  private worlds: SavedWorldData[] = [];
  private selectedWorldIdx = 0;
  private worldPage = 0;
  private confirmDeleteId: string | null = null;

  private draft: CreateDraft = (() => {
    const initSeedRaw = String(Math.floor(100000000 + Math.random() * 899999999));
    return {
      name: 'Survival Valley',
      mode: 'survival',
      difficulty: 'normal',
      seedRaw: initSeedRaw,
      seed: resolveMinecraftSeed(initSeedRaw).numericSeed,
      worldSettings: { ...DEFAULT_WORLD_SETTINGS },
    };
  })();

  private genProgress = 0;
  private settings: GameSettings;
  private heightOffset = 0;

  // Multiplayer, Players, World Settings & Voice State
  private friendCode = '';
  private signedIn = false;
  private usernameReady = false;
  private username = '';
  private friendsList: VRFriendEntry[] = [];
  private lobbyPlayers: LobbyPlayerInfo[] = [];
  private friendsPage = 0;
  private incomingInvites: WorldInviteRecord[] = [];
  private inMultiplayerSession = false;
  private isHost = true;
  private peerCount = 1;
  private activeWorldSettings: WorldMultiplayerSettings = { ...DEFAULT_WORLD_SETTINGS };
  private voiceMuted = false;
  private voiceActive = false;

  private readonly _ray = new THREE.Raycaster();
  private readonly _invMat = new THREE.Matrix4();
  private readonly _localPt = new THREE.Vector3();

  private callbacks: {
    onPlayWorld: (world: SavedWorldData) => void;
    onCreateWorld: (draft: CreateDraft) => void;
    onDeleteWorld: (worldId: string) => void;
    onResumeGame: () => void;
    onSaveAndQuit: () => void;
    onSettingsChanged: (s: GameSettings) => void;
    onWorldSettingsChanged: (ws: WorldMultiplayerSettings) => void;
    onRecalibrateHeight: () => void;
    onJoinFriendRoom: (roomId: string, inviteId?: string) => void;
    onInviteFriend: (friendUid: string) => void;
    onAcceptFriendRequest: (pairId: string) => void;
    onDeclineInvite: (inviteId: string) => void;
    onToggleVoiceMute: () => void;
    onBuzz: (c: THREE.Group | undefined, intensity: number, ms: number) => void;
  };

  constructor(
    settings: GameSettings,
    callbacks: {
      onPlayWorld: (world: SavedWorldData) => void;
      onCreateWorld: (draft: CreateDraft) => void;
      onDeleteWorld: (worldId: string) => void;
      onResumeGame: () => void;
      onSaveAndQuit: () => void;
      onSettingsChanged: (s: GameSettings) => void;
      onWorldSettingsChanged: (ws: WorldMultiplayerSettings) => void;
      onRecalibrateHeight: () => void;
      onJoinFriendRoom: (roomId: string, inviteId?: string) => void;
      onInviteFriend: (friendUid: string) => void;
      onAcceptFriendRequest: (pairId: string) => void;
      onDeclineInvite: (inviteId: string) => void;
      onToggleVoiceMute: () => void;
      onBuzz: (c: THREE.Group | undefined, intensity: number, ms: number) => void;
    }
  ) {
    this.settings = { ...settings };
    this.callbacks = callbacks;

    this.stoneTex = this.createStoneBgTexture();
    this.build3DLogo();
    this.group.add(this.logoGroup);

    this.mainCanvas = document.createElement('canvas');
    this.mainCanvas.width = 768;
    this.mainCanvas.height = 576;
    this.mainCtx = this.mainCanvas.getContext('2d')!;
    this.mainTex = new THREE.CanvasTexture(this.mainCanvas);
    this.mainTex.colorSpace = THREE.SRGBColorSpace;

    const sideMat = new THREE.MeshBasicMaterial({ map: this.stoneTex });
    const frontMat = new THREE.MeshBasicMaterial({ map: this.mainTex });
    this.mainPanel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.045), [
      sideMat, sideMat, sideMat, sideMat, frontMat, sideMat,
    ]);
    this.mainPanel.position.set(0, 1.22, -1.72);
    this.group.add(this.mainPanel);

    this.kbCanvas = document.createElement('canvas');
    this.kbCanvas.width = 768;
    this.kbCanvas.height = 288;
    this.kbCtx = this.kbCanvas.getContext('2d')!;
    this.kbTex = new THREE.CanvasTexture(this.kbCanvas);
    this.kbTex.colorSpace = THREE.SRGBColorSpace;

    const kbFrontMat = new THREE.MeshBasicMaterial({ map: this.kbTex });
    this.kbPanel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.53, 0.035), [
      sideMat, sideMat, sideMat, sideMat, kbFrontMat, sideMat,
    ]);
    this.kbPanel.position.set(0, 0.56, -1.35);
    this.kbPanel.rotation.x = -0.48;
    this.kbPanel.visible = false;
    this.group.add(this.kbPanel);

    this.renderMainPanel();
    this.renderKeyboard();
  }

  private createStoneBgTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const x = c.getContext('2d')!;
    let s = 1337;
    const rn = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let py = 0; py < 64; py++) {
      for (let px = 0; px < 64; px++) {
        const v = 54 + ((rn() - 0.5) * 18) | 0;
        x.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        x.fillRect(px, py, 1, 1);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private build3DLogo() {
    const lc = document.createElement('canvas');
    lc.width = 768;
    lc.height = 176;
    const ctx = lc.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#2d323b';
    ctx.fillRect(0, 0, 768, 176);
    ctx.fillStyle = '#4e7c36';
    ctx.fillRect(0, 0, 768, 16);
    ctx.fillStyle = '#395c26';
    ctx.fillRect(0, 16, 768, 6);
    ctx.strokeStyle = '#14171d';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 760, 168);

    ctx.textAlign = 'center';
    ctx.font = '900 72px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#12151a';
    ctx.fillText('VOXELCRAFT', 332, 114);
    ctx.fillStyle = '#f3efe4';
    ctx.fillText('VOXELCRAFT', 328, 108);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(584, 46, 128, 84);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(584, 46, 124, 78);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.strokeRect(584, 46, 128, 84);

    ctx.fillStyle = '#181410';
    ctx.font = '900 56px "Chakra Petch", sans-serif';
    ctx.fillText('VR', 648, 108);

    const tex = new THREE.CanvasTexture(lc);
    tex.colorSpace = THREE.SRGBColorSpace;

    const slabSide = new THREE.MeshBasicMaterial({ map: this.stoneTex });
    const slabFace = new THREE.MeshBasicMaterial({ map: tex });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.4, 0.1), [
      slabSide, slabSide, slabSide, slabSide, slabFace, slabSide,
    ]);
    this.logoGroup.add(slab);
    this.logoGroup.position.set(0, 2.08, -1.85);
  }

  setWorlds(worlds: SavedWorldData[]) {
    this.worlds = worlds;
    if (this.selectedWorldIdx >= worlds.length) {
      this.selectedWorldIdx = Math.max(0, worlds.length - 1);
    }
    this.renderMainPanel();
  }

  setSettings(settings: GameSettings) {
    this.settings = { ...settings };
    this.renderMainPanel();
  }

  setHeightOffset(offset: number) {
    this.heightOffset = offset;
    this.renderMainPanel();
  }

  setMultiplayerData(data: {
    signedIn?: boolean;
    usernameReady?: boolean;
    username?: string;
    friendCode?: string;
    friendsList?: VRFriendEntry[];
    lobbyPlayers?: LobbyPlayerInfo[];
    incomingInvites?: WorldInviteRecord[];
    inMultiplayerSession?: boolean;
    isHost?: boolean;
    peerCount?: number;
    activeWorldSettings?: WorldMultiplayerSettings;
    voiceMuted?: boolean;
    voiceActive?: boolean;
  }) {
    if (data.signedIn !== undefined) this.signedIn = data.signedIn;
    if (data.usernameReady !== undefined) this.usernameReady = data.usernameReady;
    if (data.username !== undefined) this.username = data.username;
    if (data.friendCode !== undefined) this.friendCode = data.friendCode;
    if (data.friendsList !== undefined) this.friendsList = data.friendsList;
    if (data.lobbyPlayers !== undefined) this.lobbyPlayers = data.lobbyPlayers;
    if (data.incomingInvites !== undefined) this.incomingInvites = data.incomingInvites;
    if (data.inMultiplayerSession !== undefined) this.inMultiplayerSession = data.inMultiplayerSession;
    if (data.isHost !== undefined) this.isHost = data.isHost;
    if (data.peerCount !== undefined) this.peerCount = data.peerCount;
    if (data.activeWorldSettings !== undefined) this.activeWorldSettings = { ...data.activeWorldSettings };
    if (data.voiceMuted !== undefined) this.voiceMuted = data.voiceMuted;
    if (data.voiceActive !== undefined) this.voiceActive = data.voiceActive;
    if (
      this.screen === 'title' ||
      this.screen === 'friends' ||
      this.screen === 'paused' ||
      this.screen === 'worldSettings'
    ) {
      this.renderMainPanel();
    }
  }

  setScreen(screen: VRScreen, returnScreen?: VRScreen) {
    this.screen = screen;
    if (returnScreen) {
      if (screen === 'options') this.returnScreenFromOptions = returnScreen;
      else if (screen === 'friends') this.returnScreenFromFriends = returnScreen;
      else if (screen === 'worldSettings') this.returnScreenFromWorldSettings = returnScreen;
    }
    this.confirmDeleteId = null;
    if (screen !== 'create') {
      this.keyboardOpen = false;
      this.kbPanel.visible = false;
    }
    this.logoGroup.visible = screen !== 'paused' && screen !== 'friends' && screen !== 'worldSettings';
    this.group.visible = screen !== 'playing';
    this.renderMainPanel();
  }

  setGeneratingProgress(p: number) {
    this.genProgress = Math.max(0, Math.min(1, p));
    if (this.screen === 'generating') this.renderMainPanel();
  }

  placeInFrontOfHead(headPos: THREE.Vector3, headDir: THREE.Vector3) {
    const yaw = Math.atan2(headDir.x, headDir.z);
    this.group.position.set(headPos.x, headPos.y - 1.35, headPos.z);
    this.group.rotation.set(0, yaw + Math.PI, 0);
  }

  resetMenuOrigin() {
    this.group.position.set(0, 0, 0);
    this.group.rotation.set(0, 0, 0);
  }

  getScreen(): VRScreen {
    return this.screen;
  }

  updateVisuals(elapsed: number) {
    if (this.logoGroup.visible) {
      this.logoGroup.position.y = 2.08 + Math.sin(elapsed * 1.6) * 0.025;
    }
  }

  interact(
    dt: number,
    rayOrigin: THREE.Vector3,
    rayDir: THREE.Vector3,
    triggerEdge: boolean,
    rightController: THREE.Group | undefined,
    handTips: { pos: THREE.Vector3; controller?: THREE.Group }[]
  ): { hitPoint: THREE.Vector3 | null } {
    if (this.screen === 'playing') return { hitPoint: null };
    this.pokeCooldown = Math.max(0, this.pokeCooldown - dt);

    let laserHitPoint: THREE.Vector3 | null = null;
    let nextHoverMain: string | null = null;
    let nextHoverKb: string | null = null;
    let clickedAction: (() => void) | null = null;
    let activeController: THREE.Group | undefined = rightController;

    this._ray.set(rayOrigin, rayDir);
    this._ray.far = 4.5;

    const targets: THREE.Object3D[] = [this.mainPanel];
    if (this.kbPanel.visible) targets.push(this.kbPanel);

    const hits = this._ray.intersectObjects(targets, false);
    if (hits.length > 0 && hits[0].uv) {
      laserHitPoint = hits[0].point.clone();
      const uv = hits[0].uv;
      if (hits[0].object === this.mainPanel) {
        const px = uv.x * 768;
        const py = (1 - uv.y) * 576;
        const btn = this.findButton(this.mainButtons, px, py);
        if (btn) {
          nextHoverMain = btn.id;
          if (triggerEdge) clickedAction = btn.onClick;
        }
      } else if (hits[0].object === this.kbPanel) {
        const px = uv.x * 768;
        const py = (1 - uv.y) * 288;
        const btn = this.findButton(this.kbButtons, px, py);
        if (btn) {
          nextHoverKb = btn.id;
          if (triggerEdge) clickedAction = btn.onClick;
        }
      }
    }

    for (const tip of handTips) {
      this.mainPanel.updateMatrixWorld();
      this._invMat.copy(this.mainPanel.matrixWorld).invert();
      this._localPt.copy(tip.pos).applyMatrix4(this._invMat);
      if (
        Math.abs(this._localPt.x) <= 0.8 &&
        Math.abs(this._localPt.y) <= 0.6 &&
        this._localPt.z >= -0.04 &&
        this._localPt.z <= 0.08
      ) {
        const px = ((this._localPt.x + 0.8) / 1.6) * 768;
        const py = ((0.6 - this._localPt.y) / 1.2) * 576;
        const btn = this.findButton(this.mainButtons, px, py);
        if (btn) {
          nextHoverMain = btn.id;
          if (this._localPt.z <= 0.032 && this.pokeCooldown <= 0) {
            clickedAction = btn.onClick;
            activeController = tip.controller;
            this.pokeCooldown = 0.28;
          }
        }
      }

      if (this.kbPanel.visible) {
        this.kbPanel.updateMatrixWorld();
        this._invMat.copy(this.kbPanel.matrixWorld).invert();
        this._localPt.copy(tip.pos).applyMatrix4(this._invMat);
        if (
          Math.abs(this._localPt.x) <= 0.71 &&
          Math.abs(this._localPt.y) <= 0.265 &&
          this._localPt.z >= -0.04 &&
          this._localPt.z <= 0.08
        ) {
          const px = ((this._localPt.x + 0.71) / 1.42) * 768;
          const py = ((0.265 - this._localPt.y) / 0.53) * 288;
          const btn = this.findButton(this.kbButtons, px, py);
          if (btn) {
            nextHoverKb = btn.id;
            if (this._localPt.z <= 0.032 && this.pokeCooldown <= 0) {
              clickedAction = btn.onClick;
              activeController = tip.controller;
              this.pokeCooldown = 0.22;
            }
          }
        }
      }
    }

    if (nextHoverMain !== this.hoverMainId) {
      this.hoverMainId = nextHoverMain;
      if (nextHoverMain) sound.playHover();
      this.renderMainPanel();
    }
    if (nextHoverKb !== this.hoverKbId) {
      this.hoverKbId = nextHoverKb;
      if (nextHoverKb) sound.playHover();
      this.renderKeyboard();
    }

    if (clickedAction) {
      sound.playClick();
      this.callbacks.onBuzz(activeController, 0.5, 35);
      clickedAction();
    }

    return { hitPoint: laserHitPoint };
  }

  private findButton(list: PanelButton[], px: number, py: number): PanelButton | null {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
    }
    return null;
  }

  private drawBtn(
    ctx: CanvasRenderingContext2D,
    btns: PanelButton[],
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    onClick: () => void,
    variant: 'stone' | 'primary' | 'danger' | 'selected' = 'stone',
    hoverId: string | null = this.hoverMainId,
    fontPx = 22
  ) {
    const hovered = hoverId === id;
    btns.push({ id, x, y, w, h, onClick });

    let fill = '#4b5260';
    let topEdge = '#687182';
    let botEdge = '#2d323b';
    let textCol = '#f3f4f6';

    if (variant === 'primary') {
      fill = hovered ? '#f59e0b' : '#d97706';
      topEdge = '#fbbf24';
      botEdge = '#92400e';
      textCol = '#111827';
    } else if (variant === 'danger') {
      fill = hovered ? '#dc2626' : '#991b1b';
      topEdge = '#f87171';
      botEdge = '#450a0a';
      textCol = '#fef2f2';
    } else if (variant === 'selected') {
      fill = hovered ? '#3b4a63' : '#2a364b';
      topEdge = '#fbbf24';
      botEdge = '#1e293b';
      textCol = '#fde68a';
    } else if (hovered) {
      fill = '#5f687a';
      topEdge = '#94a3b8';
    }

    ctx.fillStyle = '#15181e';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = topEdge;
    ctx.fillRect(x, y, w, 4);
    ctx.fillRect(x, y, 4, h);
    ctx.fillStyle = botEdge;
    ctx.fillRect(x, y + h - 4, w, 4);
    ctx.fillRect(x + w - 4, y, 4, h);

    ctx.fillStyle = textCol;
    ctx.font = `bold ${fontPx}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  }

  private renderMainPanel() {
    const ctx = this.mainCtx;
    this.mainButtons = [];

    ctx.fillStyle = '#1b1f27';
    ctx.fillRect(0, 0, 768, 576);
    ctx.strokeStyle = '#474e5c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 758, 566);
    ctx.strokeStyle = '#0e1116';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 744, 552);
    ctx.textBaseline = 'alphabetic';

    if (this.screen === 'title') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d1d5db';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Pure WebXR Voxel Survival, Multiplayer & Spatial Voice', 384, 82);

      this.drawBtn(ctx, this.mainButtons, 'title_play', 164, 128, 440, 74, 'Play Worlds', () => this.setScreen('worlds'), 'primary');

      const inviteTag = this.incomingInvites.length > 0 ? ` (${this.incomingInvites.length} Invite!)` : '';
      const playingCount = this.lobbyPlayers.filter((p) => p.status === 'in_world' && p.roomId).length;
      const friendsLabel = inviteTag
        ? `Join Invite${inviteTag}`
        : playingCount > 0
        ? `Players Online (${playingCount} Playing)`
        : 'Multiplayer Players';
      this.drawBtn(
        ctx,
        this.mainButtons,
        'title_friends',
        164,
        220,
        440,
        70,
        friendsLabel,
        () => this.setScreen('friends', 'title'),
        this.incomingInvites.length > 0 ? 'selected' : 'stone'
      );

      this.drawBtn(ctx, this.mainButtons, 'title_opts', 164, 308, 440, 68, 'Options', () => this.setScreen('options', 'title'), 'stone');

      if (this.incomingInvites.length > 0) {
        const inv = this.incomingInvites[0];
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(94, 396, 580, 62);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.strokeRect(94, 396, 580, 62);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#a7f3d0';
        ctx.font = 'bold 17px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`Invite: ${inv.fromName} -> ${inv.worldName}`, 112, 433);
        this.drawBtn(
          ctx,
          this.mainButtons,
          'title_join_inv',
          526,
          406,
          134,
          42,
          'Join Now',
          () => this.callbacks.onJoinFriendRoom(inv.roomId, inv.id),
          'primary',
          this.hoverMainId,
          17
        );
      } else {
        ctx.fillStyle = '#9ca3af';
        ctx.font = '17px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Aim with Right Controller + Trigger  ·  Or Poke Buttons Directly', 384, 434);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        this.signedIn && this.usernameReady
          ? `Player: ${this.username}  ·  Voice Chat Ready`
          : this.signedIn
          ? 'Enter your username on the launcher screen to join Multiplayer!'
          : 'Sign in with Google on the launcher screen to play Multiplayer!',
        384,
        504
      );
    } else if (this.screen === 'worlds') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 30px "Chakra Petch", sans-serif';
      ctx.fillText('SELECT WORLD', 42, 66);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${this.worlds.length} Saved`, 724, 64);

      if (this.worlds.length === 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9ca3af';
        ctx.font = '22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('No saved worlds yet. Create one below!', 384, 240);
      } else {
        const start = this.worldPage * 4;
        for (let i = 0; i < 4; i++) {
          const idx = start + i;
          if (idx >= this.worlds.length) break;
          const w = this.worlds[idx];
          const y = 96 + i * 82;
          const selected = idx === this.selectedWorldIdx;
          const hovered = this.hoverMainId === `world_${idx}`;

          this.mainButtons.push({
            id: `world_${idx}`,
            x: 42,
            y,
            w: 684,
            h: 72,
            onClick: () => {
              this.selectedWorldIdx = idx;
              this.confirmDeleteId = null;
              this.renderMainPanel();
            },
          });

          ctx.fillStyle = selected ? '#2a364b' : hovered ? '#272e3a' : '#141820';
          ctx.fillRect(42, y, 684, 72);
          ctx.strokeStyle = selected ? '#fbbf24' : hovered ? '#94a3b8' : '#374151';
          ctx.lineWidth = selected ? 3 : 2;
          ctx.strokeRect(42, y, 684, 72);

          ctx.textAlign = 'left';
          ctx.fillStyle = selected ? '#fde68a' : '#f3f4f6';
          ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(w.name, 62, y + 32);

          ctx.fillStyle = '#9ca3af';
          ctx.font = '17px "Plus Jakarta Sans", sans-serif';
          const modeLabel = w.mode === 'creative' ? 'Creative' : 'Survival';
          const diffLabel = w.difficulty.charAt(0).toUpperCase() + w.difficulty.slice(1);
          const seedShow = w.seedRaw || String(w.seed);
          ctx.fillText(`${modeLabel} · ${diffLabel} · Seed: ${seedShow}`, 62, y + 58);
        }
      }

      const selWorld = this.worlds[this.selectedWorldIdx];
      if (selWorld) {
        this.drawBtn(ctx, this.mainButtons, 'worlds_play', 42, 446, 270, 72, 'Play Selected World', () => this.callbacks.onPlayWorld(selWorld), 'primary');
        const isConfirm = this.confirmDeleteId === selWorld.id;
        this.drawBtn(
          ctx,
          this.mainButtons,
          'worlds_del',
          328,
          446,
          150,
          72,
          isConfirm ? 'Confirm?' : 'Delete',
          () => {
            if (!isConfirm) {
              this.confirmDeleteId = selWorld.id;
              this.renderMainPanel();
            } else {
              this.confirmDeleteId = null;
              this.callbacks.onDeleteWorld(selWorld.id);
            }
          },
          'danger'
        );
      }

      this.drawBtn(
        ctx,
        this.mainButtons,
        'worlds_create',
        494,
        446,
        232,
        72,
        'Create New World',
        () => {
          const rndSeedRaw = String(Math.floor(100000000 + Math.random() * 899999999));
          const resolved = resolveMinecraftSeed(rndSeedRaw);
          this.draft = {
            name: PRESET_NAMES[Math.floor(Math.random() * PRESET_NAMES.length)],
            mode: 'survival',
            difficulty: 'normal',
            seedRaw: rndSeedRaw,
            seed: resolved.numericSeed,
            worldSettings: { ...DEFAULT_WORLD_SETTINGS },
          };
          this.setScreen('create');
        },
        'stone'
      );

      this.drawBtn(ctx, this.mainButtons, 'worlds_back', 616, 30, 110, 44, 'Back', () => this.setScreen('title'));
    } else if (this.screen === 'create') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 28px "Chakra Petch", sans-serif';
      ctx.fillText('CREATE NEW WORLD', 42, 54);

      // World Name
      ctx.fillStyle = '#9ca3af';
      ctx.font = '15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('World Name', 42, 84);

      ctx.fillStyle = '#11151d';
      ctx.fillRect(42, 92, 386, 48);
      ctx.strokeStyle = this.keyboardOpen && this.kbTarget === 'name' ? '#fbbf24' : '#4b5563';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 92, 386, 48);
      ctx.fillStyle = '#f9fafb';
      ctx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(this.draft.name || 'New World', 56, 123);

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_kb_name',
        442,
        92,
        136,
        48,
        this.keyboardOpen && this.kbTarget === 'name' ? 'Hide Keys' : 'Type Name',
        () => {
          if (this.keyboardOpen && this.kbTarget === 'name') {
            this.keyboardOpen = false;
          } else {
            this.kbTarget = 'name';
            this.keyboardOpen = true;
          }
          this.kbPanel.visible = this.keyboardOpen;
          this.renderMainPanel();
        },
        this.keyboardOpen && this.kbTarget === 'name' ? 'selected' : 'stone',
        this.hoverMainId,
        17
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_rnd_name',
        590,
        92,
        136,
        48,
        'Random',
        () => {
          this.draft.name = PRESET_NAMES[Math.floor(Math.random() * PRESET_NAMES.length)];
          this.renderMainPanel();
        },
        'stone',
        this.hoverMainId,
        17
      );

      // Mode & Difficulty
      const modeLabel = this.draft.mode === 'survival' ? 'Mode: Survival' : 'Mode: Creative';
      this.drawBtn(ctx, this.mainButtons, 'create_mode', 42, 154, 332, 54, modeLabel, () => {
        this.draft.mode = this.draft.mode === 'survival' ? 'creative' : 'survival';
        this.renderMainPanel();
      });

      const diffs: Difficulty[] = ['peaceful', 'easy', 'normal', 'hard'];
      const diffCap = this.draft.difficulty.charAt(0).toUpperCase() + this.draft.difficulty.slice(1);
      this.drawBtn(ctx, this.mainButtons, 'create_diff', 394, 154, 332, 54, `Difficulty: ${diffCap}`, () => {
        const i = (diffs.indexOf(this.draft.difficulty) + 1) % diffs.length;
        this.draft.difficulty = diffs[i];
        this.renderMainPanel();
      });

      // Minecraft Seed Box + Seed Keyboard + Classic MC Seed Cycle + Randomize
      ctx.textAlign = 'left';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Minecraft Seed (Text or 64-bit Number)', 42, 232);

      ctx.fillStyle = '#11151d';
      ctx.fillRect(42, 240, 300, 48);
      ctx.strokeStyle = this.keyboardOpen && this.kbTarget === 'seed' ? '#fbbf24' : '#4b5563';
      ctx.strokeRect(42, 240, 300, 48);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText((this.draft.seedRaw || '42197').slice(0, 19), 54, 271);

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_kb_seed',
        354,
        240,
        118,
        48,
        this.keyboardOpen && this.kbTarget === 'seed' ? 'Hide' : 'Type Seed',
        () => {
          if (this.keyboardOpen && this.kbTarget === 'seed') {
            this.keyboardOpen = false;
          } else {
            this.kbTarget = 'seed';
            this.keyboardOpen = true;
          }
          this.kbPanel.visible = this.keyboardOpen;
          this.renderMainPanel();
        },
        this.keyboardOpen && this.kbTarget === 'seed' ? 'selected' : 'stone',
        this.hoverMainId,
        17
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_mc_seed',
        482,
        240,
        122,
        48,
        'MC Famous',
        () => {
          this.famousSeedIdx = (this.famousSeedIdx + 1) % FAMOUS_MC_SEEDS.length;
          const p = FAMOUS_MC_SEEDS[this.famousSeedIdx];
          this.draft.seedRaw = p.seedRaw;
          this.draft.seed = resolveMinecraftSeed(p.seedRaw).numericSeed;
          this.renderMainPanel();
        },
        'stone',
        this.hoverMainId,
        17
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_rnd_seed',
        614,
        240,
        112,
        48,
        'Random',
        () => {
          const rnd = String(Math.floor((Math.random() - 0.5) * 2000000000));
          this.draft.seedRaw = rnd;
          this.draft.seed = resolveMinecraftSeed(rnd).numericSeed;
          this.renderMainPanel();
        },
        'stone',
        this.hoverMainId,
        17
      );

      // Resolved Seed Reflection Preview
      const prof = resolveMinecraftSeed(this.draft.seedRaw);
      ctx.fillStyle = '#141923';
      ctx.fillRect(42, 298, 684, 42);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(42, 298, 684, 42);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#60a5fa';
      ctx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
      const landmarkName = prof.landmark.replace(/_/g, ' ').toUpperCase();
      ctx.fillText(`Reflects -> ${prof.label}  ·  Spawn Landmark: ${landmarkName}`, 56, 325);

      // Multiplayer Access + More World Settings
      const accessText =
        this.draft.worldSettings.access === 'friends'
          ? 'Access: Open Players'
          : this.draft.worldSettings.access === 'invite'
          ? 'Access: Invite Only'
          : 'Access: Private Solo';
      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_access',
        42,
        354,
        332,
        56,
        accessText,
        () => {
          const order: WorldAccessMode[] = ['friends', 'invite', 'private'];
          const next = order[(order.indexOf(this.draft.worldSettings.access) + 1) % order.length];
          this.draft.worldSettings.access = next;
          this.renderMainPanel();
        },
        'stone',
        this.hoverMainId,
        19
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_rules',
        394,
        354,
        332,
        56,
        'More World Settings...',
        () => this.setScreen('worldSettings', 'create'),
        'stone',
        this.hoverMainId,
        19
      );

      // Launch & Cancel
      this.drawBtn(
        ctx,
        this.mainButtons,
        'create_launch',
        42,
        444,
        460,
        74,
        'Create New World',
        () => {
          this.keyboardOpen = false;
          this.kbPanel.visible = false;
          const raw = this.draft.seedRaw.trim() || String(Math.floor(100000000 + Math.random() * 899999999));
          const resolved = resolveMinecraftSeed(raw);
          this.callbacks.onCreateWorld({
            ...this.draft,
            name: this.draft.name.trim() || 'New World',
            seedRaw: raw,
            seed: resolved.numericSeed,
            worldSettings: { ...this.draft.worldSettings },
          });
        },
        'primary'
      );

      this.drawBtn(ctx, this.mainButtons, 'create_cancel', 518, 444, 208, 74, 'Cancel', () => this.setScreen('worlds'));
    } else if (this.screen === 'worldSettings') {
      const editingDraft = this.returnScreenFromWorldSettings === 'create';
      const target = editingDraft ? this.draft.worldSettings : this.activeWorldSettings;
      const canEdit = editingDraft || this.isHost;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 28px "Chakra Petch", sans-serif';
      ctx.fillText('WORLD SETTINGS & RULES', 42, 60);

      ctx.textAlign = 'right';
      ctx.fillStyle = canEdit ? '#9ca3af' : '#f87171';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(canEdit ? 'Host Rules' : 'Host Only (Read-Only)', 726, 58);

      const applyEdit = (updater: (ws: WorldMultiplayerSettings) => void) => {
        if (!canEdit) return;
        updater(target);
        if (!editingDraft) {
          this.callbacks.onWorldSettingsChanged({ ...this.activeWorldSettings });
        }
        this.renderMainPanel();
      };

      const accessLabel =
        target.access === 'friends' ? 'Access: Open Multiplayer' : target.access === 'invite' ? 'Access: Invite Only' : 'Access: Private Solo';
      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_access',
        42,
        100,
        332,
        70,
        accessLabel,
        () =>
          applyEdit((ws) => {
            const order: WorldAccessMode[] = ['friends', 'invite', 'private'];
            ws.access = order[(order.indexOf(ws.access) + 1) % order.length];
          }),
        target.access === 'friends' ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_pvp',
        394,
        100,
        332,
        70,
        `Friendly Fire / PvP: ${target.pvp ? 'ON' : 'OFF'}`,
        () => applyEdit((ws) => (ws.pvp = !ws.pvp)),
        target.pvp ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_keepinv',
        42,
        190,
        332,
        70,
        `Keep Inventory: ${target.keepInventory ? 'ON' : 'OFF'}`,
        () => applyEdit((ws) => (ws.keepInventory = !ws.keepInventory)),
        target.keepInventory ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_mobs',
        394,
        190,
        332,
        70,
        `Mob Spawning: ${target.mobSpawning ? 'ON' : 'OFF'}`,
        () => applyEdit((ws) => (ws.mobSpawning = !ws.mobSpawning)),
        target.mobSpawning ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_day',
        42,
        280,
        332,
        70,
        `Daylight Cycle: ${target.daylightCycle ? 'ON' : 'OFF'}`,
        () => applyEdit((ws) => (ws.daylightCycle = !ws.daylightCycle)),
        target.daylightCycle ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_regen',
        394,
        280,
        332,
        70,
        `Natural Regen: ${target.naturalRegen ? 'ON' : 'OFF'}`,
        () => applyEdit((ws) => (ws.naturalRegen = !ws.naturalRegen)),
        target.naturalRegen ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9ca3af';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        target.access === 'friends'
          ? 'Signed-in players can see your world and join anytime.'
          : target.access === 'invite'
          ? 'Players need an Invite notification from you to join.'
          : 'Solo mode — nobody can join until you open access.',
        384,
        394
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'ws_back',
        234,
        444,
        300,
        72,
        'Done',
        () => this.setScreen(this.returnScreenFromWorldSettings),
        'primary'
      );
    } else if (this.screen === 'friends') {
      const playerMap = new Map<
        string,
        {
          uid: string;
          name: string;
          roomId?: string;
          worldName?: string;
          playerCount?: number;
          maxPlayers?: number;
          access?: WorldAccessMode;
          status: 'in_world' | 'online';
        }
      >();
      for (const lp of this.lobbyPlayers) {
        playerMap.set(lp.uid, {
          uid: lp.uid,
          name: lp.displayName,
          roomId: lp.roomId,
          worldName: lp.worldName,
          playerCount: lp.playerCount,
          maxPlayers: lp.maxPlayers,
          access: lp.access,
          status: lp.status,
        });
      }
      for (const f of this.friendsList) {
        if (f.status === 'accepted' && !playerMap.has(f.uid)) {
          if (f.session) {
            playerMap.set(f.uid, {
              uid: f.uid,
              name: f.name,
              roomId: f.session.roomId,
              worldName: f.session.worldName,
              playerCount: f.session.playerCount,
              maxPlayers: f.session.maxPlayers,
              access: f.session.access,
              status: 'in_world',
            });
          }
        }
      }
      const combinedPlayers = Array.from(playerMap.values()).sort((a, b) => {
        const sa = a.roomId ? 0 : 1;
        const sb = b.roomId ? 0 : 1;
        return sa - sb || a.name.localeCompare(b.name);
      });

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 28px "Chakra Petch", sans-serif';
      ctx.fillText('MULTIPLAYER PLAYERS', 42, 56);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        !this.signedIn
          ? 'Sign in with Google on the launcher screen to play multiplayer'
          : !this.usernameReady
          ? 'Enter your username on the launcher screen before joining'
          : `${this.username}  ·  ${combinedPlayers.length} ${combinedPlayers.length === 1 ? 'player' : 'players'} online`,
        42,
        82
      );

      const micLabel = this.voiceMuted ? 'Mic: MUTED' : this.voiceActive ? 'Mic: LIVE' : 'Mic: ON';
      this.drawBtn(
        ctx,
        this.mainButtons,
        'fr_mic',
        452,
        28,
        152,
        46,
        micLabel,
        () => this.callbacks.onToggleVoiceMute(),
        this.voiceMuted ? 'danger' : 'selected',
        this.hoverMainId,
        17
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'fr_back',
        616,
        28,
        110,
        46,
        'Back',
        () => this.setScreen(this.returnScreenFromFriends),
        'stone',
        this.hoverMainId,
        18
      );

      let listStartY = 104;
      if (this.incomingInvites.length > 0) {
        const inv = this.incomingInvites[0];
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(42, 98, 684, 62);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.strokeRect(42, 98, 684, 62);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ecfdf5';
        ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${inv.fromName} invited you -> ${inv.worldName}`, 58, 126);
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '14px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(`${inv.mode.toUpperCase()} · ${inv.difficulty.toUpperCase()}`, 58, 148);

        this.drawBtn(
          ctx,
          this.mainButtons,
          'fr_inv_join',
          468,
          108,
          122,
          42,
          'Join',
          () => this.callbacks.onJoinFriendRoom(inv.roomId, inv.id),
          'primary',
          this.hoverMainId,
          17
        );
        this.drawBtn(
          ctx,
          this.mainButtons,
          'fr_inv_dec',
          600,
          108,
          112,
          42,
          'Decline',
          () => this.callbacks.onDeclineInvite(inv.id),
          'danger',
          this.hoverMainId,
          16
        );
        listStartY = 176;
      }

      if (!this.signedIn || !this.usernameReady) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9ca3af';
        ctx.font = '20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          !this.signedIn
            ? 'Sign in with Google on the launcher screen to see and join players.'
            : 'Enter your username on the launcher screen to join Multiplayer.',
          384,
          290
        );
      } else if (combinedPlayers.length === 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#9ca3af';
        ctx.font = '20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          'No other players online right now. Launch a world to host!',
          384,
          290
        );
      } else {
        const perPage = this.incomingInvites.length > 0 ? 3 : 4;
        const maxPage = Math.max(0, Math.ceil(combinedPlayers.length / perPage) - 1);
        if (this.friendsPage > maxPage) this.friendsPage = maxPage;
        const start = this.friendsPage * perPage;

        for (let i = 0; i < perPage; i++) {
          const idx = start + i;
          if (idx >= combinedPlayers.length) break;
          const pl = combinedPlayers[idx];
          const y = listStartY + i * 82;
          const joinable = Boolean(pl.roomId && pl.access !== 'invite' && pl.access !== 'private');

          ctx.fillStyle = '#141820';
          ctx.fillRect(42, y, 684, 72);
          ctx.strokeStyle = joinable ? '#22c55e' : '#374151';
          ctx.lineWidth = 2;
          ctx.strokeRect(42, y, 684, 72);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#f3f4f6';
          ctx.font = 'bold 21px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(pl.name, 58, y + 30);

          ctx.fillStyle = joinable ? '#4ade80' : '#9ca3af';
          ctx.font = '15px "Plus Jakarta Sans", sans-serif';
          if (pl.roomId && pl.worldName) {
            ctx.fillText(
              `Playing: ${pl.worldName} (${pl.playerCount || 1}/${pl.maxPlayers || 8}) · ${
                pl.access === 'invite' ? 'Invite Only' : 'Open World'
              }`,
              58,
              y + 54
            );
            if (joinable) {
              this.drawBtn(
                ctx,
                this.mainButtons,
                `fr_join_${idx}`,
                558,
                y + 14,
                152,
                44,
                'Join World',
                () => this.callbacks.onJoinFriendRoom(pl.roomId!),
                'primary',
                this.hoverMainId,
                17
              );
            } else if (this.inMultiplayerSession && this.isHost) {
              this.drawBtn(
                ctx,
                this.mainButtons,
                `fr_inv_${idx}`,
                558,
                y + 14,
                152,
                44,
                'Invite',
                () => this.callbacks.onInviteFriend(pl.uid),
                'selected',
                this.hoverMainId,
                17
              );
            }
          } else {
            ctx.fillText('Online · In menu', 58, y + 54);
            if (this.inMultiplayerSession && this.isHost) {
              this.drawBtn(
                ctx,
                this.mainButtons,
                `fr_inv_${idx}`,
                558,
                y + 14,
                152,
                44,
                'Invite',
                () => this.callbacks.onInviteFriend(pl.uid),
                'selected',
                this.hoverMainId,
                17
              );
            }
          }
        }

        if (maxPage > 0) {
          this.drawBtn(
            ctx,
            this.mainButtons,
            'fr_prev',
            42,
            492,
            130,
            46,
            'Prev',
            () => {
              this.friendsPage = Math.max(0, this.friendsPage - 1);
              this.renderMainPanel();
            },
            'stone',
            this.hoverMainId,
            17
          );
          this.drawBtn(
            ctx,
            this.mainButtons,
            'fr_next',
            596,
            492,
            130,
            46,
            'Next',
            () => {
              this.friendsPage = Math.min(maxPage, this.friendsPage + 1);
              this.renderMainPanel();
            },
            'stone',
            this.hoverMainId,
            17
          );
        }
      }
    } else if (this.screen === 'options') {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 30px "Chakra Petch", sans-serif';
      ctx.fillText('VR OPTIONS', 42, 62);

      const snapText = this.settings.snapAngle === 0 ? 'Turn Mode: Smooth' : `Snap Turn: ${this.settings.snapAngle}°`;
      this.drawBtn(ctx, this.mainButtons, 'opt_snap', 114, 92, 540, 60, snapText, () => {
        const order = [45, 30, 90, 0];
        this.settings.snapAngle = order[(order.indexOf(this.settings.snapAngle) + 1) % order.length];
        this.callbacks.onSettingsChanged({ ...this.settings });
        this.renderMainPanel();
      });

      const volPct = Math.round(this.settings.sfxVolume * 100);
      this.drawBtn(ctx, this.mainButtons, 'opt_vol', 114, 162, 540, 60, `SFX Volume: ${volPct === 0 ? 'Muted' : `${volPct}%`}`, () => {
        const order = [1.0, 0.7, 0.4, 0];
        const idx = order.findIndex((v) => Math.abs(v - this.settings.sfxVolume) < 0.05);
        this.settings.sfxVolume = order[(idx + 1) % order.length];
        this.callbacks.onSettingsChanged({ ...this.settings });
        this.renderMainPanel();
      });

      this.drawBtn(ctx, this.mainButtons, 'opt_render', 114, 232, 540, 60, `Render Distance: ${this.settings.renderDistance} Chunks`, () => {
        const order = [3, 4, 5];
        this.settings.renderDistance = order[(order.indexOf(this.settings.renderDistance) + 1) % order.length];
        this.callbacks.onSettingsChanged({ ...this.settings });
        this.renderMainPanel();
      });

      const runLabel =
        this.settings.armRunMode === 'hands_only'
          ? 'Arm-Swing Run: Hand Tracking Only'
          : 'Arm-Swing Run: Auto (Hands + Pose)';
      this.drawBtn(ctx, this.mainButtons, 'opt_armrun', 114, 302, 540, 60, runLabel, () => {
        this.settings.armRunMode = this.settings.armRunMode === 'hands_only' ? 'auto' : 'hands_only';
        this.callbacks.onSettingsChanged({ ...this.settings });
        this.renderMainPanel();
      });

      const hLabel =
        Math.abs(this.heightOffset) < 0.02
          ? 'Recalibrate Player Height'
          : `Recalibrate Height (${this.heightOffset > 0 ? '+' : ''}${this.heightOffset.toFixed(2)}m)`;
      this.drawBtn(ctx, this.mainButtons, 'opt_height', 114, 372, 540, 60, hLabel, () => {
        this.callbacks.onRecalibrateHeight();
      });

      this.drawBtn(ctx, this.mainButtons, 'opt_back', 234, 448, 300, 68, 'Back', () => this.setScreen(this.returnScreenFromOptions), 'primary');
    } else if (this.screen === 'generating') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 34px "Chakra Petch", sans-serif';
      ctx.fillText('GENERATING TERRAIN...', 384, 210);

      ctx.fillStyle = '#d1d5db';
      ctx.font = '20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${this.draft.name} · Seed: ${this.draft.seedRaw}`, 384, 255);

      ctx.fillStyle = '#11151d';
      ctx.fillRect(114, 298, 540, 42);
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 3;
      ctx.strokeRect(114, 298, 540, 42);

      ctx.fillStyle = '#22c55e';
      ctx.fillRect(118, 302, Math.max(8, 532 * this.genProgress), 34);

      ctx.fillStyle = '#f9fafb';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText(`${Math.round(this.genProgress * 100)}%`, 384, 376);
    } else if (this.screen === 'paused') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 32px "Chakra Petch", sans-serif';
      ctx.fillText('GAME PAUSED', 384, 62);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      const roomLine = this.inMultiplayerSession
        ? `${this.isHost ? 'Hosting' : 'Joined'} · ${this.peerCount} ${this.peerCount === 1 ? 'Player' : 'Players'} · Voice ${this.voiceMuted ? 'Muted' : 'Active'}`
        : 'Singleplayer Session';
      ctx.fillText(roomLine, 384, 88);

      this.drawBtn(ctx, this.mainButtons, 'pause_resume', 154, 112, 460, 66, 'Back to Game', () => this.callbacks.onResumeGame(), 'primary');

      const inviteBadge = this.incomingInvites.length > 0 ? ` (${this.incomingInvites.length})` : '';
      this.drawBtn(
        ctx,
        this.mainButtons,
        'pause_friends',
        154,
        192,
        266,
        66,
        `Friends / Invite${inviteBadge}`,
        () => this.setScreen('friends', 'paused'),
        this.incomingInvites.length > 0 ? 'selected' : 'stone',
        this.hoverMainId,
        18
      );
      this.drawBtn(
        ctx,
        this.mainButtons,
        'pause_mic',
        434,
        192,
        180,
        66,
        this.voiceMuted ? 'Mic: MUTED' : 'Mic: LIVE',
        () => this.callbacks.onToggleVoiceMute(),
        this.voiceMuted ? 'danger' : 'selected',
        this.hoverMainId,
        18
      );

      this.drawBtn(
        ctx,
        this.mainButtons,
        'pause_wsettings',
        154,
        272,
        266,
        66,
        'World Settings',
        () => this.setScreen('worldSettings', 'paused'),
        'stone',
        this.hoverMainId,
        18
      );
      this.drawBtn(
        ctx,
        this.mainButtons,
        'pause_height',
        434,
        272,
        180,
        66,
        'Height Cal.',
        () => this.callbacks.onRecalibrateHeight(),
        'stone',
        this.hoverMainId,
        18
      );

      this.drawBtn(ctx, this.mainButtons, 'pause_opts', 154, 352, 460, 64, 'VR Options', () => this.setScreen('options', 'paused'));
      this.drawBtn(
        ctx,
        this.mainButtons,
        'pause_quit',
        154,
        430,
        460,
        64,
        this.isHost ? 'Save & Quit to Title' : 'Leave World to Title',
        () => this.callbacks.onSaveAndQuit(),
        'danger'
      );
    }

    this.mainTex.needsUpdate = true;
  }

  private renderKeyboard() {
    const ctx = this.kbCtx;
    this.kbButtons = [];

    ctx.fillStyle = '#161a22';
    ctx.fillRect(0, 0, 768, 288);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 764, 284);

    for (let r = 0; r < KEY_ROWS.length; r++) {
      const row = KEY_ROWS[r];
      const y = 14 + r * 54;
      const keyGap = 7;
      const totalW = 736;
      const keyW = (totalW - (row.length - 1) * keyGap) / row.length;

      for (let c = 0; c < row.length; c++) {
        const key = row[c];
        const x = 16 + c * (keyW + keyGap);
        this.drawBtn(
          ctx,
          this.kbButtons,
          `kb_${key}`,
          x,
          y,
          keyW,
          46,
          key,
          () => {
            const cur = this.kbTarget === 'seed' ? this.draft.seedRaw : this.draft.name;
            let next = cur;
            if (key === 'BKSP') {
              next = cur.slice(0, -1);
            } else if (key === 'CLEAR') {
              next = '';
            } else if (key === 'SPACE') {
              if (cur.length < 22) next = cur + ' ';
            } else if (key === 'DONE') {
              this.keyboardOpen = false;
              this.kbPanel.visible = false;
            } else if (cur.length < 22) {
              const ch =
                this.kbTarget === 'seed'
                  ? key.toLowerCase()
                  : cur.length === 0 || cur.endsWith(' ')
                  ? key.toUpperCase()
                  : key.toLowerCase();
              next = cur + ch;
            }
            if (this.kbTarget === 'seed') {
              this.draft.seedRaw = next;
              this.draft.seed = resolveMinecraftSeed(next || '42197').numericSeed;
            } else {
              this.draft.name = next;
            }
            this.renderMainPanel();
          },
          key === 'DONE' ? 'primary' : 'stone',
          this.hoverKbId,
          20
        );
      }
    }

    this.kbTex.needsUpdate = true;
  }
}
