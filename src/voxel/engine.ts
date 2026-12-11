import * as THREE from 'three';
import { sound } from './audio';
import {
  acceptFriendRequest,
  clearActiveSession,
  deleteCloudWorld,
  publishActiveSession,
  respondToInvite,
  saveCloudSettings,
  saveCloudWorld,
  sendWorldInvite,
} from './firebaseSaves';
import { onItemModelsReady, preloadItemAndMobModels } from './itemModels';
import { MobEntity, MobManager, MobType } from './mobs';
import {
  MultiplayerClient,
  PlayerPosePacket,
  RoomJoinedPayload,
  VoiceChatManager,
} from './multiplayer';
import {
  RemoteSteveAvatar,
  SteveBodyInstance,
  SteveHandInstance,
  createRemoteSteveAvatar,
  createSteveBodyRig,
  createSteveHandRig,
  getLoadedSteveTemplate,
  loadSteveTemplate,
} from './steveRig';
import { AtlasBundle, createAtlasBundle } from './textures';
import { HeldItemRig } from './tools3d';
import {
  ATLAS_COLS,
  CREATIVE_PALETTE,
  DEFAULT_WORLD_SETTINGS,
  Difficulty,
  GameMode,
  GameSettings,
  ITEMS,
  InventorySlot,
  ItemId,
  LobbyPlayerInfo,
  RECIPES,
  Recipe,
  SMELT_RECIPES,
  SavedWorldData,
  TimePreset,
  VRScreen,
  WorldInviteRecord,
  WorldMultiplayerSettings,
  getBlockBreakParams,
  matchCraftingGrid,
  resolveMinecraftSeed,
} from './types';
import {
  FLAT_CTRL_KEY,
  HEIGHT_OFFSET_KEY,
  SETTINGS_KEY,
  hydrateFromIndexedDB,
  loadDeletedWorldMapSync,
  loadWorldsSync,
  persistFlatControlModeEverywhere,
  persistHeightOffsetEverywhere,
  persistSettingsEverywhere,
  persistWorldsEverywhere,
  requestPersistentBrowserStorage,
  saveDeletedWorldMap,
} from './saveStorage';
import { CreateDraft, VRFriendEntry, VRMenuSystem } from './vrui';
import { H, SEA, VoxelWorld } from './world';

const CLOUD_AUTOSAVE_MS = 20000;

const BOARD_W = 640;
const BOARD_H = 504;

export interface VillagerTradeDef {
  costId: ItemId;
  costCount: number;
  outId: ItemId;
  outCount: number;
}

export const VILLAGER_TRADES: VillagerTradeDef[] = [
  { costId: ItemId.Wheat, costCount: 12, outId: ItemId.Emerald, outCount: 2 },
  { costId: ItemId.Coal, costCount: 10, outId: ItemId.Emerald, outCount: 1 },
  { costId: ItemId.IronIngot, costCount: 4, outId: ItemId.Emerald, outCount: 2 },
  { costId: ItemId.Emerald, costCount: 2, outId: ItemId.Bread, outCount: 6 },
  { costId: ItemId.Emerald, costCount: 4, outId: ItemId.GoldenCarrot, outCount: 4 },
  { costId: ItemId.Emerald, costCount: 6, outId: ItemId.EnderPearl, outCount: 2 },
  { costId: ItemId.Emerald, costCount: 8, outId: ItemId.Saddle, outCount: 1 },
  { costId: ItemId.Emerald, costCount: 12, outId: ItemId.DiamondPick, outCount: 1 },
  { costId: ItemId.Emerald, costCount: 20, outId: ItemId.TotemOfUndying, outCount: 1 },
];

interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface BoardButton {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

export type FlatControlMode = 'auto' | 'desktop' | 'mobile' | 'controller';

export interface FlatHudSnapshot {
  active: boolean;
  screen: VRScreen;
  generatingProgress: number;
  worldName: string;
  mode: GameMode;
  difficulty: Difficulty;
  dimension: 'overworld' | 'nether' | 'end';
  biome: string;
  timeOfDay: 'Day' | 'Night' | 'Nether' | 'End';
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  armor: number;
  xp: number;
  isFlying: boolean;
  isSprinting: boolean;
  pointerLocked: boolean;
  selectedSlot: number;
  hotbar: InventorySlot[];
  backpack: InventorySlot[];
  chestItems: InventorySlot[];
  armorSlots: InventorySlot[];
  craftGrid: InventorySlot[];
  craftGridSize: 2 | 3;
  craftResult: { id: ItemId; count: number } | null;
  smeltInput: InventorySlot;
  smeltFuel: InventorySlot;
  smeltResult: { id: ItemId; count: number } | null;
  enchantGearSlot: InventorySlot;
  selectedInvIdx: number | null;
  boardOpen: boolean;
  boardTab: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade';
  aimPrompt: string;
  toastText: string;
  pos: { x: number; y: number; z: number };
  dragonHp: number | null;
  dragonDefeated: boolean;
  bossBar: { name: string; hp: number; maxHp: number; color: 'pink' | 'purple' | 'teal' } | null;
  activeEffects: { name: string; secs: number }[];
  spyglassZooming: boolean;
  ridingLabel: string | null;
  villagerTrades: VillagerTradeDef[];
  savedWorlds: SavedWorldData[];
  settings: GameSettings;
  worldSettings: WorldMultiplayerSettings;
  gamepadName: string | null;
  activeControlHint: 'desktop' | 'mobile' | 'controller';
  controlModePref: FlatControlMode;
}

export interface VRStatusState {
  vrSupported: boolean;
  inVR: boolean;
  screen: VRScreen;
  vrError: string | null;
}

export interface MultiplayerStatusState {
  connected: boolean;
  usernameReady: boolean;
  roomId: string;
  isHost: boolean;
  peerCount: number;
  voiceActive: boolean;
  voiceMuted: boolean;
  worldSettings: WorldMultiplayerSettings;
  wsInvites: WorldInviteRecord[];
  lobbyPlayers: LobbyPlayerInfo[];
  notice: string | null;
}

export class VoxelVREngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private rig!: THREE.Group;
  private vrTrackingGroup!: THREE.Group;
  private worldPivot!: THREE.Group;
  private worldRoot!: THREE.Group;
  private overlookPad!: THREE.Mesh;
  private world!: VoxelWorld;
  private atlas!: AtlasBundle;
  private mobs!: MobManager;
  private heldVR!: HeldItemRig;
  private heldVRLeft!: HeldItemRig;
  private vrMenu!: VRMenuSystem;

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;

  private solidMat!: THREE.MeshBasicMaterial;
  private foliageMat!: THREE.MeshBasicMaterial;
  private waterMat!: THREE.MeshBasicMaterial;
  private lavaMat!: THREE.MeshBasicMaterial;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private handTorchLight!: THREE.PointLight;

  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private starsPoints!: THREE.Points;
  private firefliesPoints!: THREE.Points;
  private clouds: THREE.Mesh[] = [];
  private cloudMat!: THREE.MeshBasicMaterial;
  private skyColor = new THREE.Color(0x88b4dc);
  private dayColor = new THREE.Color(0x88b4dc);
  private sunsetColor = new THREE.Color(0xd9804e);
  private nightColor = new THREE.Color(0x090d18);
  private netherColor = new THREE.Color(0x280909);
  private endColor = new THREE.Color(0x11081c);
  private underwaterColor = new THREE.Color(0x1b5c8e);

  private placeGhost!: THREE.LineSegments;
  private crackBox!: THREE.Mesh;
  private crackMat!: THREE.MeshBasicMaterial;
  private vrLaser!: THREE.Line;
  private laserDot!: THREE.Mesh;
  private debris: DebrisParticle[] = [];
  private debrisGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);

  private ctr: { left?: THREE.Group; right?: THREE.Group } = {};
  private wristHudMesh!: THREE.Mesh;
  private wristCanvas!: HTMLCanvasElement;
  private wristCtx!: CanvasRenderingContext2D;
  private wristTex!: THREE.CanvasTexture;

  private craftBoardMesh!: THREE.Mesh;
  private craftCanvas!: HTMLCanvasElement;
  private craftCtx!: CanvasRenderingContext2D;
  private craftTex!: THREE.CanvasTexture;
  private boardButtons: BoardButton[] = [];
  private boardHoverId: string | null = null;
  private boardPokeCooldown = 0;
  private craftBoardOpen = false;
  private boardTab: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade' = 'craft';
  private craftPage = 0;

  // Box-Grid & Interactive UI State
  private craftGridSize: 2 | 3 = 2;
  private craftGrid: InventorySlot[] = Array.from({ length: 9 }, () => ({ id: ItemId.Air, count: 0 }));
  private smeltInput: InventorySlot = { id: ItemId.Air, count: 0 };
  private smeltFuel: InventorySlot = { id: ItemId.Air, count: 0 };
  private enchantGearSlot: InventorySlot = { id: ItemId.Air, count: 0 };
  private selectedInvIdx: number | null = null; // 0..35 in hotbar+backpack

  private snapLock = false;
  private xrSession: XRSession | null = null;
  private vrSupported = false;

  // Game & World State
  private screen: VRScreen = 'title';
  private settings: GameSettings = { snapAngle: 45, sfxVolume: 1.0, renderDistance: 4, armRunMode: 'auto' };
  private savedWorlds: SavedWorldData[] = [];
  private deletedWorldMap: Record<string, number> = {};
  private activeWorld: SavedWorldData | null = null;
  private pendingSpawnPos: { x: number; y: number | null; z: number } = { x: 8.5, y: null, z: 8.5 };
  private lastCloudWorldSyncAt = 0;

  // Player Survival & Creative State
  private vy = 0;
  private onGround = false;
  private isFlying = false;
  private isSprinting = false;
  private playerHeightOffset = -0.28;
  private lastATap = -10;
  private maxFallSpeed = 0;
  private stepDist = 0;
  private wasInWater = false;
  private wasUnderwater = false;
  private hp = 20;
  private maxHp = 20;
  private hunger = 20;
  private maxHunger = 20;
  private testingMode = false;
  private superHasteMode = false;
  private speechRec: { stop?: () => void; abort?: () => void } | null = null;
  private voiceCommandStarted = false;

  enableTestingMode() {
    this.testingMode = true;
    this.hp = this.maxHp;
    this.hunger = this.maxHunger;
    this.toastText = 'Testing Mode Activated! God Mode: Hunger & Health Locked.';
    this.toastTimer = 4.0;
    sound.playEnchant();
    this.emitFlatSnapshot(true);
  }

  enableSuperHasteMode() {
    if (this.superHasteMode) return;
    this.superHasteMode = true;
    this.toastText = 'Voice Command "Huss Huss" Accepted! Super Jump, Super Speed & 16x16 Area Haste Enabled!';
    this.toastTimer = 5.0;
    sound.playEnchant();
    this.emitFlatSnapshot(true);
  }
  private armorTier = 0;
  private armorSlots: InventorySlot[] = []; // [helmet, chestplate, leggings, boots, shield]
  private xp = 0;
  private dragonDefeated = false;
  private strengthTimer = 0;
  private swiftnessTimer = 0;
  private fireResTimer = 0;
  private regenTimer = 0;
  private regenTickAccum = 0;
  private nightVisionTimer = 0;
  private ridingMobId: number | null = null;
  private vehicleMode: 'boat' | 'minecart' | null = null;
  private spyglassZooming = false;
  private cropTimer = 0;
  private respawnPos = { x: 8.5, y: 26, z: 8.5 };
  private lastDeathPos: { x: number; y: number; z: number } | null = null;
  private portalCooldown = 0;
  private hazardTimer = 0;
  private frostTimer = 0;
  private starveTimer = 0;
  private underwaterTimer = 0;
  private ambienceTimer = 10;
  private sculkCooldown = 0;
  private mode: GameMode = 'survival';
  private difficulty: Difficulty = 'normal';
  private timePreset: TimePreset = 'cycle';
  private worldTime = 110;

  private blockDamage = new Map<string, { prog: number; lastHit: number }>();
  private activeCrackKey = '';
  private hitCooldown = 0;
  private bowCooldown = 0;
  private bowDrawing = false;
  private bowDrawAmount = 0;
  private bowNocked = false;
  private bowHapticStep = 0;
  private prevRTrigDown = false;
  private readonly _bowPos = new THREE.Vector3();
  private readonly _handLPos = new THREE.Vector3();
  private notePitch = 0;
  private noteInstrument = 0;
  private wristHudDirty = true;
  private wristTimer = 0;
  private saveTimer = 0;
  private toastText = '';
  private toastTimer = 0;
  private aimPrompt = '';
  private previewAngle = 0;
  private armRunEnergy = 0;
  private armRunSprintFactor = 1.0;
  private runPoseReady = false;
  private lastWristRunTier = -1;

  private hotbar: InventorySlot[] = [];
  private backpack: InventorySlot[] = [];
  private chestItems: InventorySlot[] = [];
  private selectedSlot = 0;

  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _origin = new THREE.Vector3();
  private readonly _dir = new THREE.Vector3();
  private readonly _quat = new THREE.Quaternion();
  private readonly _fwd = new THREE.Vector3();
  private readonly _headLocal = new THREE.Vector3();
  private readonly _fwdLocal = new THREE.Vector3();
  private readonly _fwdWorld = new THREE.Vector3();
  private readonly _upAxis = new THREE.Vector3(0, 1, 0);
  private readonly _h0 = new THREE.Vector3();
  private readonly _h1 = new THREE.Vector3();
  private readonly _invBoard = new THREE.Matrix4();
  private readonly _invWrist = new THREE.Matrix4();
  private readonly _localTip = new THREE.Vector3();
  private readonly _raycaster = new THREE.Raycaster();
  private steveBody: SteveBodyInstance | null = null;
  private prevPlayerPos = new THREE.Vector3();

  // Multiplayer, Players & Spatial Voice State
  private mpClient!: MultiplayerClient;
  private voiceChat!: VoiceChatManager;
  private mpConnected = false;
  private currentUserUid = '';
  private currentDisplayName = 'Steve';
  private currentFriendCode = '';
  private usernameReady = false;
  private friendUids: string[] = [];
  private vrFriendsList: VRFriendEntry[] = [];
  private lobbyPlayers: LobbyPlayerInfo[] = [];
  private incomingInvites: WorldInviteRecord[] = [];
  private wsInvites: WorldInviteRecord[] = [];
  private activeWorldSettings: WorldMultiplayerSettings = { ...DEFAULT_WORLD_SETTINGS };
  private activeRoomId = '';
  private isHostSession = true;
  private inMultiplayerSession = false;
  private mpPeerCount = 1;
  private remotePlayers = new Map<
    string,
    { uid: string; displayName: string; pose: PlayerPosePacket | null; avatar: RemoteSteveAvatar | null }
  >();
  private poseSendAccum = 0;
  private sessionHeartbeatAccum = 0;

  // Flat Mode (Desktop + Mobile Touch + HTML5 Controller) State
  private flatModeActive = false;
  private flatControlMode: FlatControlMode = 'auto';
  private flatActiveHint: 'desktop' | 'mobile' | 'controller' = 'desktop';
  private flatGeneratingProg = 0;
  private flatYaw = 0;
  private flatPitch = -0.06;
  private flatMoveForward = 0;
  private flatMoveRight = 0;
  private flatSprintDown = false;
  private flatJumpDown = false;
  private flatDescendDown = false;
  private flatAttackDown = false;
  private flatUseDown = false;
  private flatPrevJump = false;
  private flatPrevAttack = false;
  private flatPrevUse = false;
  private flatAttackCooldown = 0;
  private flatUseCooldown = 0;
  private flatPointerLocked = false;
  private flatGamepadName: string | null = null;
  private flatGpPrevBtns: boolean[] = [];
  private flatHudAccum = 0;
  private flatHudDirty = true;

  private onStatusChange: (status: VRStatusState) => void;
  private onContextLostCb?: (lost: boolean) => void;
  private onWorldsCountCb?: (count: number) => void;
  private onMpStatusCb?: (mp: MultiplayerStatusState) => void;
  private onFlatSnapCb?: (snap: FlatHudSnapshot) => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onStatusChange: (status: VRStatusState) => void;
      onContextLost?: (lost: boolean) => void;
      onWorldsCount?: (count: number) => void;
      onMultiplayerStatus?: (mp: MultiplayerStatusState) => void;
      onFlatSnapshot?: (snap: FlatHudSnapshot) => void;
    }
  ) {
    this.container = container;
    this.onStatusChange = callbacks.onStatusChange;
    this.onContextLostCb = callbacks.onContextLost;
    this.onWorldsCountCb = callbacks.onWorldsCount;
    this.onMpStatusCb = callbacks.onMultiplayerStatus;
    this.onFlatSnapCb = callbacks.onFlatSnapshot;

    this.initMultiplayerSystems();
    requestPersistentBrowserStorage();
    this.deletedWorldMap = loadDeletedWorldMapSync();
    this.loadSettings();
    this.loadHeightOffset();
    this.loadWorlds();
    try {
      const cm = localStorage.getItem(FLAT_CTRL_KEY);
      if (cm === 'auto' || cm === 'desktop' || cm === 'mobile' || cm === 'controller') {
        this.flatControlMode = cm;
      }
      if (typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)) {
        this.flatActiveHint = 'mobile';
      }
    } catch {
      // ignore
    }
    this.onWorldsCountCb?.(this.savedWorlds.length);
    this.initRenderer();
    this.initScene();
    this.initEmptyInventory();
    this.enterTitlePanorama();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('beforeunload', this.handlePageHide);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    void this.hydratePersistentSaves();
    this.checkVR();
    this.emitStatus(null);
    this.emitMultiplayerStatus(null);
    this.emitFlatSnapshot(true);
    this.startPreviewLoop();
    void preloadItemAndMobModels();
    onItemModelsReady(() => {
      if (this.disposed) return;
      this.heldVR.refresh();
      this.heldVRLeft.refresh();
    });

    void loadSteveTemplate().then((tpl) => {
      if (!tpl || this.disposed) return;
      if (!this.steveBody) {
        this.steveBody = createSteveBodyRig(tpl);
        this.steveBody.group.visible = false;
        this.scene.add(this.steveBody.group);
      }
      for (const k of ['left', 'right'] as const) {
        const c = this.ctr[k];
        if (!c || c.userData.steveHand) continue;
        if (c.userData.handMesh) c.remove(c.userData.handMesh);
        const rigHand = createSteveHandRig(tpl, k === 'left');
        c.userData.steveHand = rigHand;
        c.userData.handMesh = rigHand.group;
        c.add(rigHand.group);
      }
      for (const rp of this.remotePlayers.values()) {
        if (!rp.avatar) {
          rp.avatar = createRemoteSteveAvatar(tpl, rp.displayName);
          this.scene.add(rp.avatar.group);
        }
      }
    });
  }

  private initMultiplayerSystems() {
    this.voiceChat = new VoiceChatManager(
      (toUid, data) => this.mpClient.sendRtcSignal(toUid, data),
      () => {
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus(null);
      }
    );

    this.mpClient = new MultiplayerClient({
      onConnectionChange: (connected) => {
        this.mpConnected = connected;
        this.emitMultiplayerStatus(null);
      },
      onRoomHosted: (_roomId, playerCount) => {
        this.mpPeerCount = playerCount;
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus(null);
      },
      onRoomJoined: (payload) => this.handleJoinedMultiplayerRoom(payload),
      onRoomClosed: (reason) => {
        this.toastText = reason;
        this.toastTimer = 3.2;
        if (!this.isHostSession) {
          this.leaveMultiplayerToTitle(reason);
        }
      },
      onRoomError: (err) => {
        this.toastText = err;
        this.toastTimer = 3.5;
        this.wristHudDirty = true;
        this.emitMultiplayerStatus(err);
      },
      onPlayerJoined: (uid, displayName, playerCount) => {
        this.mpPeerCount = playerCount;
        this.ensureRemotePlayer(uid, displayName);
        this.voiceChat.connectPeer(uid);
        this.toastText = `${displayName} joined the world!`;
        this.toastTimer = 2.8;
        this.wristHudDirty = true;
        sound.playPickup();
        if (this.isHostSession && this.activeWorld) {
          void publishActiveSession({
            roomId: this.activeRoomId,
            worldName: this.activeWorld.name,
            mode: this.mode,
            difficulty: this.difficulty,
            access: this.activeWorldSettings.access,
            playerCount: this.mpPeerCount,
            active: true,
          }).catch(() => {});
        }
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus(null);
      },
      onPlayerLeft: (uid, playerCount) => {
        this.mpPeerCount = playerCount;
        const left = this.remotePlayers.get(uid);
        if (left) {
          this.toastText = `${left.displayName} left the world`;
          this.toastTimer = 2.4;
          this.wristHudDirty = true;
          this.removeRemotePlayer(uid);
        }
        this.voiceChat.removePeer(uid);
        if (this.isHostSession && this.activeWorld) {
          void publishActiveSession({
            roomId: this.activeRoomId,
            worldName: this.activeWorld.name,
            mode: this.mode,
            difficulty: this.difficulty,
            access: this.activeWorldSettings.access,
            playerCount: this.mpPeerCount,
            active: true,
          }).catch(() => {});
        }
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus(null);
      },
      onRemotePose: (uid, displayName, pose) => {
        const rp = this.ensureRemotePlayer(uid, displayName);
        rp.pose = pose;
        rp.displayName = displayName;
        rp.avatar?.setName(displayName, Boolean(pose.speaking));
      },
      onRemoteBlockSet: (_senderUid, dim, x, y, z, id) => {
        this.world.applyRemoteBlock(dim, x, y, z, id);
      },
      onRemoteDamaged: (_fromUid, fromName, dmg) => {
        if (this.mode === 'survival' && this.activeWorldSettings.pvp && this.screen === 'playing') {
          this.applyPlayerDamage(dmg, 'generic');
          this.toastText = `Hit by ${fromName}!`;
          this.toastTimer = 1.6;
          this.wristHudDirty = true;
        }
      },
      onSettingsUpdated: (ws, mode, difficulty) => {
        this.activeWorldSettings = { ...ws };
        this.mode = mode;
        this.difficulty = difficulty;
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus('Host updated world settings.');
      },
      onInviteReceived: (inv) => {
        if (!this.wsInvites.some((x) => x.id === inv.id)) {
          this.wsInvites = [inv, ...this.wsInvites].slice(0, 12);
          this.syncMenuMultiplayerData();
          this.emitMultiplayerStatus(`${inv.fromName} invited you to ${inv.worldName}!`);
          this.toastText = `Invite: ${inv.fromName} (${inv.worldName})`;
          this.toastTimer = 4.0;
          this.wristHudDirty = true;
          sound.playPickup(true);
        }
      },
      onRtcSignal: (fromUid, data) => {
        void this.voiceChat.handleSignal(fromUid, data);
      },
      onLobbyUpdate: (players) => {
        this.lobbyPlayers = players;
        this.syncMenuMultiplayerData();
        this.emitMultiplayerStatus(null);
      },
    });
  }

  private detectRendererIsSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
    if (!gl) return true;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (typeof s.snapAngle === 'number') this.settings.snapAngle = s.snapAngle;
        if (typeof s.sfxVolume === 'number') this.settings.sfxVolume = s.sfxVolume;
        if (typeof s.renderDistance === 'number') this.settings.renderDistance = s.renderDistance;
        if (s.armRunMode === 'auto' || s.armRunMode === 'hands_only') this.settings.armRunMode = s.armRunMode;
      }
    } catch {
      // ignore
    }
    sound.volume = this.settings.sfxVolume;
  }

  private saveSettings() {
    persistSettingsEverywhere(this.settings);
    void saveCloudSettings(this.settings).catch((err) => {
      console.error('Failed to sync settings to Firebase:', err);
    });
  }

  private loadHeightOffset() {
    try {
      const raw = localStorage.getItem(HEIGHT_OFFSET_KEY);
      if (raw !== null) {
        const val = Number(raw);
        if (Number.isFinite(val)) {
          this.playerHeightOffset = THREE.MathUtils.clamp(val, -0.85, 0.95);
        }
      }
    } catch {
      // ignore
    }
  }

  private saveHeightOffset() {
    persistHeightOffsetEverywhere(this.playerHeightOffset);
  }

  private loadWorlds() {
    this.savedWorlds = loadWorldsSync();
  }

  private persistWorlds() {
    persistWorldsEverywhere(this.savedWorlds);
    this.onWorldsCountCb?.(this.savedWorlds.length);
  }

  private async hydratePersistentSaves() {
    const hydrated = await hydrateFromIndexedDB();
    if (!hydrated || this.disposed) return;

    let deletedChanged = false;
    for (const [id, ts] of Object.entries(hydrated.deletedMap || {})) {
      if (typeof ts === 'number' && ts > (this.deletedWorldMap[id] || 0)) {
        this.deletedWorldMap[id] = ts;
        deletedChanged = true;
      }
    }
    if (deletedChanged) {
      saveDeletedWorldMap(this.deletedWorldMap);
    }

    const mergedMap = new Map<string, SavedWorldData>();
    for (const w of this.savedWorlds) {
      if ((this.deletedWorldMap[w.id] || 0) >= (w.lastPlayed || 0)) continue;
      mergedMap.set(w.id, w);
    }

    let worldsChanged = false;
    const recoveredForCloud: SavedWorldData[] = [];
    for (const hw of hydrated.worlds) {
      if (!hw || !hw.id) continue;
      if ((this.deletedWorldMap[hw.id] || 0) >= (hw.lastPlayed || 0)) continue;
      const existing = mergedMap.get(hw.id);
      if (!existing) {
        mergedMap.set(hw.id, hw);
        worldsChanged = true;
        recoveredForCloud.push(hw);
      } else if ((hw.lastPlayed || 0) > (existing.lastPlayed || 0)) {
        mergedMap.set(hw.id, hw);
        worldsChanged = true;
        recoveredForCloud.push(hw);
      }
    }

    if (worldsChanged) {
      this.savedWorlds = Array.from(mergedMap.values()).sort(
        (a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0)
      );
      this.persistWorlds();
      this.vrMenu?.setWorlds(this.savedWorlds);
      this.emitFlatSnapshot(true);
      if (this.currentUserUid) {
        for (const w of recoveredForCloud) {
          void saveCloudWorld({ ...w }).catch(() => {});
        }
      }
    } else if (this.savedWorlds.length > 0 && hydrated.worlds.length === 0) {
      persistWorldsEverywhere(this.savedWorlds);
    }

    if (hydrated.settings) {
      let hasLocalSettings = false;
      try {
        hasLocalSettings = Boolean(localStorage.getItem(SETTINGS_KEY));
      } catch {
        // ignore
      }
      if (!hasLocalSettings) {
        if (typeof hydrated.settings.snapAngle === 'number') this.settings.snapAngle = hydrated.settings.snapAngle;
        if (typeof hydrated.settings.sfxVolume === 'number') this.settings.sfxVolume = hydrated.settings.sfxVolume;
        if (typeof hydrated.settings.renderDistance === 'number') {
          this.settings.renderDistance = hydrated.settings.renderDistance;
        }
        if (hydrated.settings.armRunMode === 'auto' || hydrated.settings.armRunMode === 'hands_only') {
          this.settings.armRunMode = hydrated.settings.armRunMode;
        }
        sound.volume = this.settings.sfxVolume;
        this.world?.setRenderRadius(this.settings.renderDistance);
        this.vrMenu?.setSettings(this.settings);
        persistSettingsEverywhere(this.settings);
      }
    }

    if (typeof hydrated.heightOffset === 'number' && Number.isFinite(hydrated.heightOffset)) {
      let hasLocalHeight = false;
      try {
        hasLocalHeight = localStorage.getItem(HEIGHT_OFFSET_KEY) !== null;
      } catch {
        // ignore
      }
      if (!hasLocalHeight) {
        this.playerHeightOffset = THREE.MathUtils.clamp(hydrated.heightOffset, -0.85, 0.95);
        this.vrMenu?.setHeightOffset(this.playerHeightOffset);
        persistHeightOffsetEverywhere(this.playerHeightOffset);
      }
    }

    if (hydrated.flatControlMode) {
      const cm = hydrated.flatControlMode;
      if (cm === 'auto' || cm === 'desktop' || cm === 'mobile' || cm === 'controller') {
        let hasLocalFlat = false;
        try {
          hasLocalFlat = Boolean(localStorage.getItem(FLAT_CTRL_KEY));
        } catch {
          // ignore
        }
        if (!hasLocalFlat) {
          this.flatControlMode = cm;
          if (cm !== 'auto') this.flatActiveHint = cm;
          persistFlatControlModeEverywhere(cm);
          this.emitFlatSnapshot(true);
        }
      }
    }
  }

  getSettings(): GameSettings {
    return { ...this.settings };
  }

  syncCloudSaves(
    cloudWorlds: SavedWorldData[],
    cloudSettings: GameSettings | null
  ): { worldsToUpload: SavedWorldData[]; mergedCount: number } {
    const mergedMap = new Map<string, SavedWorldData>();
    const cloudMap = new Map<string, SavedWorldData>();

    for (const cw of cloudWorlds) {
      if ((this.deletedWorldMap[cw.id] || 0) >= (cw.lastPlayed || 0)) continue;
      cloudMap.set(cw.id, cw);
      mergedMap.set(cw.id, cw);
    }

    const worldsToUpload: SavedWorldData[] = [];
    for (const lw of this.savedWorlds) {
      if ((this.deletedWorldMap[lw.id] || 0) >= (lw.lastPlayed || 0)) continue;
      const cw = cloudMap.get(lw.id);
      if (!cw) {
        mergedMap.set(lw.id, lw);
        worldsToUpload.push(lw);
      } else if ((lw.lastPlayed || 0) > (cw.lastPlayed || 0)) {
        mergedMap.set(lw.id, lw);
        worldsToUpload.push(lw);
      }
    }

    const merged = Array.from(mergedMap.values()).sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
    this.savedWorlds = merged;
    this.persistWorlds();
    this.vrMenu?.setWorlds(this.savedWorlds);
    this.emitFlatSnapshot(true);

    if (cloudSettings) {
      this.settings = { ...cloudSettings, armRunMode: this.settings.armRunMode ?? 'auto' };
      sound.volume = this.settings.sfxVolume;
      this.world.setRenderRadius(this.settings.renderDistance);
      this.vrMenu?.setSettings(this.settings);
      persistSettingsEverywhere(this.settings);
    }

    return { worldsToUpload, mergedCount: this.savedWorlds.length };
  }

  private initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      try {
        this.renderer = new THREE.WebGLRenderer({
          antialias: false,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        });
      } catch {
        this.renderer = null;
        this.onContextLostCb?.(true);
        return;
      }
    }
    this.isSoftwareGl = this.detectRendererIsSoftwareGl(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local-floor');

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLostCb?.(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.onContextLostCb?.(false);
    });
  }

  private startVoiceCommandListener() {
    if (this.voiceCommandStarted || this.disposed) return;
    this.voiceCommandStarted = true;
    try {
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        rec.onresult = (e: any) => {
          for (let i = e.resultIndex; i < e.results.length; ++i) {
            const t = e.results[i][0].transcript.toLowerCase();
            if (t.includes('huss') || t.includes('hus')) {
              this.enableSuperHasteMode();
            }
          }
        };
        rec.onerror = () => {
          // ignore permission denied or unavailable speech service
        };
        this.speechRec = rec;
        rec.start();
      }
    } catch {
      // ignore
    }
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor.clone();
    this.scene.fog = new THREE.Fog(this.skyColor.getHex(), 26, 70);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(75, w / h, 0.05, 160);
    this.camera.position.set(0, 1.62, 0);

    this.rig = new THREE.Group();
    this.vrTrackingGroup = new THREE.Group();
    this.vrTrackingGroup.add(this.camera);
    this.rig.add(this.vrTrackingGroup);
    this.scene.add(this.rig);

    this.worldPivot = new THREE.Group();
    this.worldRoot = new THREE.Group();
    this.worldPivot.add(this.worldRoot);
    this.scene.add(this.worldPivot);

    this.overlookPad = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.25, 3.4),
      new THREE.MeshBasicMaterial({ color: 0x3b424f })
    );
    this.overlookPad.position.set(0, -0.125, 0);
    this.rig.add(this.overlookPad);

    this.hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x6b563e, 0.85);
    this.scene.add(this.hemiLight);
    this.sunLight = new THREE.DirectionalLight(0xfff0d2, 0.8);
    this.sunLight.position.set(20, 40, 15);
    this.scene.add(this.sunLight);

    this.handTorchLight = new THREE.PointLight(0xffb454, 0, 11, 1.6);
    this.scene.add(this.handTorchLight);

    this.atlas = createAtlasBundle(1);

    this.solidMat = new THREE.MeshBasicMaterial({
      map: this.atlas.atlasTexture,
      vertexColors: true,
      alphaTest: 0.5,
      side: THREE.FrontSide,
    });

    this.foliageMat = new THREE.MeshBasicMaterial({
      map: this.atlas.atlasTexture,
      vertexColors: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });

    this.waterMat = new THREE.MeshBasicMaterial({
      map: this.atlas.waterTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.lavaMat = new THREE.MeshBasicMaterial({
      map: this.atlas.lavaTexture,
      vertexColors: true,
      side: THREE.FrontSide,
    });

    this.world = new VoxelWorld(
      this.worldRoot,
      this.solidMat,
      this.foliageMat,
      this.waterMat,
      this.lavaMat,
      '42197',
      this.settings.renderDistance
    );
    this.world.onBlockChange = (dim, x, y, z, blockId) => {
      if (this.inMultiplayerSession) {
        this.mpClient.sendBlockSet(dim, x, y, z, blockId);
      }
    };
    this.mobs = new MobManager(this.worldRoot, this.atlas.tileTexture);
    const solidCheck = (pos: THREE.Vector3) => this.world.isSolidForPhysics(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z));
    this.heldVR = new HeldItemRig(this.atlas.tileTexture, solidCheck);
    this.heldVR.group.position.set(0, 0.01, -0.14);
    this.heldVRLeft = new HeldItemRig(this.atlas.tileTexture, solidCheck);
    this.heldVRLeft.group.position.set(0, 0.01, -0.11);

    this.placeGhost = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.99, 0.99, 0.99)),
      new THREE.LineBasicMaterial({ color: 0xf5c469, transparent: true, opacity: 0.7 })
    );
    this.placeGhost.visible = false;
    this.scene.add(this.placeGhost);

    this.crackMat = new THREE.MeshBasicMaterial({
      map: this.atlas.crackTextures[0],
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.crackBox = new THREE.Mesh(new THREE.BoxGeometry(1.005, 1.005, 1.005), this.crackMat);
    this.crackBox.visible = false;
    this.scene.add(this.crackBox);

    this.sunMesh = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 1), new THREE.MeshBasicMaterial({ color: 0xffe48f, fog: false }));
    this.moonMesh = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 1), new THREE.MeshBasicMaterial({ color: 0xd9e2f0, fog: false }));
    this.scene.add(this.sunMesh, this.moonMesh);

    const starPos: number[] = [];
    for (let i = 0; i < 280; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(Math.random() * 2 - 1);
      starPos.push(95 * Math.sin(b) * Math.cos(a), 95 * Math.cos(b), 95 * Math.sin(b) * Math.sin(a));
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    this.starsPoints = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xf0ead8, size: 1.2, transparent: true, opacity: 0, fog: false }));
    this.scene.add(this.starsPoints);

    const ffPos: number[] = [];
    for (let i = 0; i < 60; i++) {
      ffPos.push((Math.random() - 0.5) * 36, SEA + 2 + Math.random() * 12, (Math.random() - 0.5) * 36);
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(ffPos, 3));
    this.firefliesPoints = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xd9ff73, size: 0.2, transparent: true, opacity: 0 }));
    this.scene.add(this.firefliesPoints);

    this.cloudMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fc, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(7 + Math.random() * 10, 1.2, 5 + Math.random() * 6), this.cloudMat);
      m.position.set((Math.random() - 0.5) * 160, 44 + Math.random() * 4, (Math.random() - 0.5) * 160);
      this.scene.add(m);
      this.clouds.push(m);
    }

    this.vrMenu = new VRMenuSystem(this.settings, {
      onPlayWorld: (w) => this.launchSavedWorld(w),
      onCreateWorld: (draft) => this.createAndLaunchWorld(draft),
      onDeleteWorld: (id) => {
        this.deletedWorldMap[id] = Date.now();
        saveDeletedWorldMap(this.deletedWorldMap);
        this.savedWorlds = this.savedWorlds.filter((w) => w.id !== id);
        this.persistWorlds();
        this.vrMenu.setWorlds(this.savedWorlds);
        void deleteCloudWorld(id).catch((err) => {
          console.error('Failed to delete world from Firebase:', err);
        });
      },
      onResumeGame: () => {
        this.screen = 'playing';
        this.vrMenu.setScreen('playing');
        this.emitStatus(null);
      },
      onSaveAndQuit: () => this.saveAndQuitToTitle(),
      onSettingsChanged: (s) => {
        this.settings = s;
        sound.volume = s.sfxVolume;
        this.world.setRenderRadius(s.renderDistance);
        this.saveSettings();
      },
      onWorldSettingsChanged: (ws) => this.updateWorldSettings(ws),
      onRecalibrateHeight: () => this.recalibratePlayerHeight(),
      onJoinFriendRoom: (roomId, inviteId) => void this.joinFriendRoom(roomId, inviteId),
      onInviteFriend: (friendUid) => void this.inviteFriendToCurrentWorld(friendUid),
      onAcceptFriendRequest: (pairId) => void acceptFriendRequest(pairId),
      onDeclineInvite: (inviteId) => void this.declineWorldInvite(inviteId),
      onToggleVoiceMute: () => this.toggleVoiceMute(),
      onBuzz: (c, intensity, ms) => this.buzz(c, intensity, ms),
    });
    this.vrMenu.setWorlds(this.savedWorlds);
    this.vrMenu.setHeightOffset(this.playerHeightOffset);
    this.scene.add(this.vrMenu.group);

    this.initVRControllers();
  }

  private buildVoxelHand(isLeft: boolean): THREE.Group {
    const hand = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xc9966b });
    const sleeveMat = new THREE.MeshLambertMaterial({ color: 0x3b6e8c });

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.12), sleeveMat);
    sleeve.position.set(0, 0, 0.09);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.048, 0.085), skinMat);
    palm.position.set(0, 0, 0.01);
    const knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.036, 0.045), skinMat);
    knuckles.position.set(0, -0.008, -0.042);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.045), skinMat);
    thumb.position.set(isLeft ? 0.04 : -0.04, 0.008, -0.015);
    thumb.rotation.y = isLeft ? -0.35 : 0.35;

    hand.add(sleeve, palm, knuckles, thumb);
    return hand;
  }

  private buildTrackedHandVisual(): {
    group: THREE.Group;
    jointMeshes: Map<XRHandJoint, THREE.Mesh>;
    cuff: THREE.Mesh;
  } {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xc9966b });
    const sleeveMat = new THREE.MeshLambertMaterial({ color: 0x3b6e8c });
    const jointGeo = new THREE.BoxGeometry(1, 1, 1);

    const jointNames: XRHandJoint[] = [
      'wrist',
      'thumb-metacarpal',
      'thumb-phalanx-proximal',
      'thumb-phalanx-distal',
      'thumb-tip',
      'index-finger-metacarpal',
      'index-finger-phalanx-proximal',
      'index-finger-phalanx-intermediate',
      'index-finger-phalanx-distal',
      'index-finger-tip',
      'middle-finger-metacarpal',
      'middle-finger-phalanx-proximal',
      'middle-finger-phalanx-intermediate',
      'middle-finger-phalanx-distal',
      'middle-finger-tip',
      'ring-finger-metacarpal',
      'ring-finger-phalanx-proximal',
      'ring-finger-phalanx-intermediate',
      'ring-finger-phalanx-distal',
      'ring-finger-tip',
      'pinky-finger-metacarpal',
      'pinky-finger-phalanx-proximal',
      'pinky-finger-phalanx-intermediate',
      'pinky-finger-phalanx-distal',
      'pinky-finger-tip',
    ];

    const jointMeshes = new Map<XRHandJoint, THREE.Mesh>();
    for (const jn of jointNames) {
      const m = new THREE.Mesh(jointGeo, skinMat);
      m.visible = false;
      m.frustumCulled = false;
      group.add(m);
      jointMeshes.set(jn, m);
    }

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.036, 0.072), sleeveMat);
    cuff.visible = false;
    cuff.frustumCulled = false;
    group.add(cuff);

    group.visible = false;
    return { group, jointMeshes, cuff };
  }

  private initVRControllers() {
    this.wristCanvas = document.createElement('canvas');
    this.wristCanvas.width = 416;
    this.wristCanvas.height = 196;
    this.wristCtx = this.wristCanvas.getContext('2d')!;
    this.wristCtx.imageSmoothingEnabled = false;
    this.wristTex = new THREE.CanvasTexture(this.wristCanvas);
    this.wristTex.magFilter = THREE.NearestFilter;
    this.wristTex.minFilter = THREE.NearestFilter;
    this.wristTex.colorSpace = THREE.SRGBColorSpace;

    this.wristHudMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.118),
      new THREE.MeshBasicMaterial({ map: this.wristTex, transparent: true })
    );
    this.wristHudMesh.position.set(0, 0.068, 0.075);
    this.wristHudMesh.rotation.x = -1.15;

    this.craftCanvas = document.createElement('canvas');
    this.craftCanvas.width = BOARD_W;
    this.craftCanvas.height = BOARD_H;
    this.craftCtx = this.craftCanvas.getContext('2d')!;
    this.craftCtx.imageSmoothingEnabled = false;
    this.craftTex = new THREE.CanvasTexture(this.craftCanvas);
    this.craftTex.colorSpace = THREE.SRGBColorSpace;

    this.craftBoardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.456),
      new THREE.MeshBasicMaterial({ map: this.craftTex, transparent: true, side: THREE.DoubleSide })
    );
    this.craftBoardMesh.position.set(0.08, 0.31, -0.14);
    this.craftBoardMesh.rotation.x = -0.26;
    this.craftBoardMesh.visible = false;

    const laserGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -3.5),
    ]);
    this.vrLaser = new THREE.Line(
      laserGeo,
      new THREE.LineBasicMaterial({ color: 0xf5c469, transparent: true, opacity: 0.5 })
    );
    this.vrLaser.visible = false;

    this.laserDot = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.018, 0.018),
      new THREE.MeshBasicMaterial({ color: 0xffd269 })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    if (!this.renderer) return;
    for (let i = 0; i < 2; i++) {
      const c = this.renderer.xr.getController(i);
      const xrHand = this.renderer.xr.getHand(i);
      const anchor = new THREE.Group();
      const trackedVis = this.buildTrackedHandVisual();

      this.vrTrackingGroup.add(c);
      this.vrTrackingGroup.add(xrHand);
      this.vrTrackingGroup.add(anchor);
      xrHand.add(trackedVis.group);

      c.userData.prev = new THREE.Vector3();
      c.userData.localPalmPrev = new THREE.Vector3();
      c.userData.localPalmPos = new THREE.Vector3();
      c.userData.localVel = new THREE.Vector3();
      c.userData.hasLocalPrev = false;
      c.userData.speed = 0;
      c.userData.strikeCooldown = 0;
      c.userData.handAnchor = anchor;
      c.userData.xrHandSpace = xrHand;
      c.userData.trackedVisual = trackedVis;
      c.userData.isHandTracking = false;
      c.userData.fistCurl = 0;
      c.userData.inRunPose = false;
      c.userData.pinchIndex = false;
      c.userData.pinchMiddle = false;
      c.userData.pinchRing = false;
      c.userData.xrSelectDown = false;

      c.addEventListener('selectstart', () => {
        c.userData.xrSelectDown = true;
      });
      c.addEventListener('selectend', () => {
        c.userData.xrSelectDown = false;
      });

      c.addEventListener('connected', (e: THREE.Event & { data?: XRInputSource }) => {
        const data = e.data;
        if (!data) return;
        c.userData.gp = data.gamepad;
        c.userData.hand = data.handedness;
        c.userData.profiles = data.profiles || [];
        c.userData.isHandTracking = Boolean(data.hand);
        c.userData.hasLocalPrev = false;

        if (!c.userData.handMesh) {
          const tpl = getLoadedSteveTemplate();
          if (tpl) {
            const rigHand = createSteveHandRig(tpl, data.handedness === 'left');
            c.userData.steveHand = rigHand;
            c.userData.handMesh = rigHand.group;
            anchor.add(rigHand.group);
          } else {
            const hm = this.buildVoxelHand(data.handedness === 'left');
            c.userData.handMesh = hm;
            anchor.add(hm);
          }
        }
        (c.userData.handMesh as THREE.Object3D).visible = !c.userData.isHandTracking;
        trackedVis.group.visible = Boolean(c.userData.isHandTracking);

        if (data.handedness === 'left') {
          this.ctr.left = c;
          anchor.add(this.wristHudMesh);
          anchor.add(this.craftBoardMesh);
          anchor.add(this.heldVRLeft.group);
          this.wristHudDirty = true;
        } else if (data.handedness === 'right') {
          this.ctr.right = c;
          anchor.add(this.heldVR.group);
          c.add(this.vrLaser);
          this.vrLaser.visible = true;
        }
      });

      c.addEventListener('disconnected', () => {
        c.userData.isHandTracking = false;
        c.userData.hasLocalPrev = false;
        c.userData.xrSelectDown = false;
        c.userData.pinchIndex = false;
        c.userData.pinchMiddle = false;
        c.userData.pinchRing = false;
        trackedVis.group.visible = false;
        if (c.userData.hand === 'left') {
          this.ctr.left = undefined;
          anchor.remove(this.wristHudMesh);
          anchor.remove(this.craftBoardMesh);
          anchor.remove(this.heldVRLeft.group);
        } else if (c.userData.hand === 'right') {
          this.ctr.right = undefined;
          anchor.remove(this.heldVR.group);
          c.remove(this.vrLaser);
        }
      });
    }
  }

  private initEmptyInventory() {
    this.hotbar = Array.from({ length: 9 }, () => ({ id: ItemId.Air, count: 0 }));
    this.backpack = Array.from({ length: 27 }, () => ({ id: ItemId.Air, count: 0 }));
    this.chestItems = Array.from({ length: 27 }, () => ({ id: ItemId.Air, count: 0 }));
    this.armorSlots = Array.from({ length: 5 }, () => ({ id: ItemId.Air, count: 0 }));
    this.craftGrid = Array.from({ length: 9 }, () => ({ id: ItemId.Air, count: 0 }));
    this.smeltInput = { id: ItemId.Air, count: 0 };
    this.smeltFuel = { id: ItemId.Air, count: 0 };
    this.enchantGearSlot = { id: ItemId.Air, count: 0 };
    this.selectedInvIdx = null;
    this.selectedSlot = 0;
  }

  // ---------- Panorama Title / World Lifecycle ----------

  private enterTitlePanorama() {
    this.screen = this.flatModeActive ? 'worlds' : 'title';
    this.closeCraftBoard(false);
    this.wristHudMesh.visible = false;
    this.placeGhost.visible = false;
    this.crackBox.visible = false;
    this.overlookPad.visible = !this.flatModeActive;
    this.armRunEnergy = 0;
    this.armRunSprintFactor = 1.0;
    this.runPoseReady = false;
    this.lastWristRunTier = -1;

    this.mobs.clear();
    this.world.resetSeed('42197', true);
    const sx = this.world.noise.spawnX + 0.5;
    const sz = this.world.noise.spawnZ + 0.5;
    this.world.warmSpawn(sx, sz, 2);
    const skyY = Math.max(31, this.world.surfaceHeight(sx, sz) + 8);

    this.worldPivot.position.set(sx, 0, sz);
    this.worldRoot.position.set(-sx, 0, -sz);
    this.worldPivot.rotation.y = 0;

    this.rig.position.set(sx, skyY, sz);
    this.rig.rotation.set(0, 0, 0);
    this.vrMenu.resetMenuOrigin();
    this.vrMenu.group.position.set(sx, skyY, sz);
    this.vrMenu.setWorlds(this.savedWorlds);
    this.vrMenu.setScreen('title');
  }

  private launchSavedWorld(w: SavedWorldData) {
    this.clearRemotePlayers();
    this.isHostSession = true;
    this.activeWorldSettings = w.worldSettings ? { ...w.worldSettings } : { ...DEFAULT_WORLD_SETTINGS };

    this.initEmptyInventory();
    this.activeWorld = {
      ...w,
      worldSettings: { ...this.activeWorldSettings },
      hotbar: w.hotbar.map((s) => ({ ...s })),
      mods: [...w.mods],
      netherMods: [...(w.netherMods || [])],
      endMods: [...(w.endMods || [])],
    };
    this.mode = w.mode;
    this.difficulty = w.difficulty;
    this.hp = w.hp;
    this.hunger = w.hunger;
    this.armorTier = w.armorTier ?? 0;
    this.xp = w.xp ?? 0;
    this.dragonDefeated = Boolean(w.dragonDefeated);
    this.worldTime = w.worldTime ?? 110;
    this.hotbar = Array.from({ length: 9 }, (_, i) => (w.hotbar[i] ? { ...w.hotbar[i] } : { id: ItemId.Air, count: 0 }));
    if (w.backpack) {
      for (let i = 0; i < 27; i++) if (w.backpack[i]) this.backpack[i] = { ...w.backpack[i] };
    }
    if (w.chestItems) {
      for (let i = 0; i < 27; i++) if (w.chestItems[i]) this.chestItems[i] = { ...w.chestItems[i] };
    }
    if (w.armorSlots) {
      for (let i = 0; i < 5; i++) if (w.armorSlots[i]) this.armorSlots[i] = { ...w.armorSlots[i] };
    } else if (this.armorTier > 0) {
      const legacyChest =
        this.armorTier >= 3 ? ItemId.DiamondChestplate : this.armorTier === 2 ? ItemId.IronChestplate : ItemId.LeatherChestplate;
      this.armorSlots[1] = { id: legacyChest, count: 1 };
    }
    this.armorTier = 0;

    this.selectedSlot = 0;
    this.pendingSpawnPos = { x: w.x, y: w.y, z: w.z };

    this.mobs.clear();
    this.blockDamage.clear();
    this.worldPivot.position.set(0, 0, 0);
    this.worldPivot.rotation.set(0, 0, 0);
    this.worldRoot.position.set(0, 0, 0);

    this.world.resetSeed(w.seedRaw || w.seed, false);
    this.respawnPos = w.respawn ?? { x: this.world.noise.spawnX + 0.5, y: 26, z: this.world.noise.spawnZ + 0.5 };
    this.world.importMods(w.mods || [], w.netherMods || [], w.endMods || []);
    if (w.dimension === 'nether' || w.dimension === 'end') {
      this.world.setDimension(w.dimension);
    }

    this.screen = 'generating';
    this.flatGeneratingProg = 0.05;
    this.vrMenu.setScreen('generating');
    this.vrMenu.setGeneratingProgress(0.05);
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  private createAndLaunchWorld(draft: CreateDraft) {
    this.clearRemotePlayers();
    this.isHostSession = true;
    this.activeWorldSettings = { ...(draft.worldSettings || DEFAULT_WORLD_SETTINGS) };

    const id = `w_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    this.initEmptyInventory();
    const resolved = resolveMinecraftSeed(draft.seedRaw);

    this.mobs.clear();
    this.blockDamage.clear();
    this.worldPivot.position.set(0, 0, 0);
    this.worldPivot.rotation.set(0, 0, 0);
    this.worldRoot.position.set(0, 0, 0);

    this.world.resetSeed(resolved.seedRaw, true);
    const sx = this.world.noise.spawnX + 0.5;
    const sz = this.world.noise.spawnZ + 0.5;

    const newWorld: SavedWorldData = {
      id,
      name: draft.name,
      seed: resolved.numericSeed,
      seedRaw: resolved.seedRaw,
      mode: draft.mode,
      difficulty: draft.difficulty,
      dimension: 'overworld',
      worldSettings: { ...this.activeWorldSettings },
      armorTier: 0,
      armorSlots: this.armorSlots.map((s) => ({ ...s })),
      xp: 0,
      dragonDefeated: false,
      lastPlayed: Date.now(),
      hp: 20,
      hunger: 20,
      x: sx,
      y: 26,
      z: sz,
      respawn: { x: sx, y: 26, z: sz },
      worldTime: 110,
      hotbar: this.hotbar.map((s) => ({ ...s })),
      backpack: this.backpack.map((s) => ({ ...s })),
      chestItems: this.chestItems.map((s) => ({ ...s })),
      mods: [],
      netherMods: [],
      endMods: [],
    };
    this.savedWorlds.unshift(newWorld);
    this.persistWorlds();
    this.vrMenu.setWorlds(this.savedWorlds);
    this.lastCloudWorldSyncAt = Date.now();
    void saveCloudWorld({ ...newWorld }).catch((err) => {
      console.error('Failed to save new world to Firebase:', err);
    });

    this.activeWorld = newWorld;
    this.mode = draft.mode;
    this.difficulty = draft.difficulty;
    this.hp = 20;
    this.hunger = 20;
    this.armorTier = 0;
    this.xp = 0;
    this.dragonDefeated = false;
    this.strengthTimer = 0;
    this.swiftnessTimer = 0;
    this.fireResTimer = 0;
    this.regenTimer = 0;
    this.regenTickAccum = 0;
    this.nightVisionTimer = 0;
    this.ridingMobId = null;
    this.vehicleMode = null;
    this.spyglassZooming = false;
    this.respawnPos = { x: sx, y: 26, z: sz };
    this.worldTime = 110;
    this.pendingSpawnPos = { x: sx, y: null, z: sz };

    this.screen = 'generating';
    this.flatGeneratingProg = 0.05;
    this.vrMenu.setScreen('generating');
    this.vrMenu.setGeneratingProgress(0.05);
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  private finishWorldGeneration() {
    const sx = this.pendingSpawnPos.x;
    const sz = this.pendingSpawnPos.z;
    const sy =
      this.pendingSpawnPos.y !== null
        ? this.pendingSpawnPos.y
        : this.world.dimension === 'end'
        ? 21.1
        : this.world.surfaceHeight(sx, sz) + 0.1;

    this.rig.position.set(sx, sy, sz);
    this.rig.rotation.set(0, 0, 0);
    if (this.pendingSpawnPos.y === null) {
      this.respawnPos = { x: sx, y: sy, z: sz };
    }
    this.vy = 0;
    this.isFlying = false;
    this.maxFallSpeed = 0;
    this.flatYaw = 0;
    this.flatPitch = 0;
    this.overlookPad.visible = false;
    this.wristHudMesh.visible = !this.flatModeActive && Boolean(this.xrSession);
    this.attachFlatHeldRig(this.flatModeActive);
    this.syncHeldVisual();
    if (this.world.dimension === 'end' && this.activeWorldSettings.mobSpawning) this.spawnDragonIfNeeded();
    const biomeLabel = this.world.getBiomeAt(sx, sz);
    const dimBanner =
      this.world.dimension === 'nether'
        ? `The Nether · ${biomeLabel}`
        : this.world.dimension === 'end'
        ? 'The End'
        : this.activeWorld?.name
        ? `${this.activeWorld.name} · ${biomeLabel}`
        : this.world.noise.profile.label;
    this.toastText = this.isHostSession
      ? dimBanner
      : this.world.dimension === 'nether'
      ? 'Joined World · The Nether'
      : this.world.dimension === 'end'
      ? 'Joined World · The End'
      : 'Joined World';
    this.toastTimer = 3.2;
    this.wristHudDirty = true;

    this.screen = 'playing';
    this.vrMenu.setScreen('playing');
    this.emitStatus(null);

    if (this.isHostSession && this.currentUserUid && this.usernameReady && this.activeWorld) {
      this.startHostingActiveWorld();
    } else if (!this.isHostSession && this.currentUserUid && this.usernameReady) {
      void this.voiceChat.start(this.currentUserUid);
    }
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
    this.emitFlatSnapshot(true);
  }

  private saveCurrentWorld(forceCloud = false) {
    if (!this.isHostSession || !this.activeWorld) return;
    const exported = this.world.exportMods();
    this.activeWorld.worldSettings = { ...this.activeWorldSettings };
    this.activeWorld.hp = Math.ceil(this.hp);
    this.activeWorld.hunger = Math.ceil(this.hunger);
    this.activeWorld.armorTier = 0;
    this.activeWorld.armorSlots = this.armorSlots.map((s) => ({ ...s }));
    this.activeWorld.xp = this.xp;
    this.activeWorld.dragonDefeated = this.dragonDefeated;
    this.activeWorld.dimension = this.world.dimension;
    this.activeWorld.respawn = { ...this.respawnPos };
    this.activeWorld.x = Number(this.rig.position.x.toFixed(2));
    this.activeWorld.y = Number(this.rig.position.y.toFixed(2));
    this.activeWorld.z = Number(this.rig.position.z.toFixed(2));
    this.activeWorld.worldTime = this.worldTime;
    this.activeWorld.lastPlayed = Date.now();
    this.activeWorld.hotbar = this.hotbar.map((s) => ({ ...s }));
    this.activeWorld.backpack = this.backpack.map((s) => ({ ...s }));
    this.activeWorld.chestItems = this.chestItems.map((s) => ({ ...s }));
    this.activeWorld.mods = exported.overworld.slice(-4000);
    this.activeWorld.netherMods = exported.nether.slice(-4000);
    this.activeWorld.endMods = exported.end.slice(-4000);

    const idx = this.savedWorlds.findIndex((w) => w.id === this.activeWorld!.id);
    if (idx >= 0) this.savedWorlds[idx] = { ...this.activeWorld };
    else this.savedWorlds.unshift({ ...this.activeWorld });
    this.persistWorlds();

    const now = Date.now();
    if (forceCloud || now - this.lastCloudWorldSyncAt >= CLOUD_AUTOSAVE_MS) {
      this.lastCloudWorldSyncAt = now;
      void saveCloudWorld({ ...this.activeWorld }).catch((err) => {
        console.error('Failed to sync world to Firebase:', err);
      });
    }
  }

  private saveAndQuitToTitle() {
    this.closeCraftBoard(true);
    if (this.isHostSession) {
      this.saveCurrentWorld(true);
      void clearActiveSession();
    }
    this.mpClient.leaveRoom();
    this.voiceChat.stop();
    this.clearRemotePlayers();
    this.inMultiplayerSession = false;
    this.activeRoomId = '';
    this.mpPeerCount = 1;
    this.isHostSession = true;
    this.activeWorld = null;
    this.isFlying = false;
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock?.();
    }
    this.enterTitlePanorama();
    this.syncMenuMultiplayerData();
    this.emitStatus(null);
    this.emitMultiplayerStatus(null);
    this.emitFlatSnapshot(true);
  }

  private openPauseMenu() {
    if (this.screen !== 'playing') return;
    if (this.isHostSession) this.saveCurrentWorld(true);
    this.screen = 'paused';
    this.closeCraftBoard(true);
    this.placeGhost.visible = false;
    if (this.flatModeActive && document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock?.();
    }
    this.camera.getWorldPosition(this._v1);
    this.camera.getWorldDirection(this._v2);
    this.vrMenu.placeInFrontOfHead(this._v1, this._v2);
    this.vrMenu.setScreen('paused');
    sound.playClick();
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  private recalibratePlayerHeight() {
    const rawHeadY = this.camera.position.y;
    if (this.xrSession && rawHeadY > 0.25 && rawHeadY < 2.6) {
      this.playerHeightOffset = THREE.MathUtils.clamp(1.34 - rawHeadY, -0.95, 0.95);
    } else {
      this.playerHeightOffset = -0.28;
    }
    this.vrTrackingGroup.position.y = this.xrSession ? this.playerHeightOffset : 0;
    this.saveHeightOffset();
    this.vrMenu.setHeightOffset(this.playerHeightOffset);
    sound.playClick();
    this.buzz(this.ctr.left, 0.5, 40);
    this.buzz(this.ctr.right, 0.5, 40);
    this.toastText = 'Player Height Recalibrated!';
    this.toastTimer = 2.0;
    this.wristHudDirty = true;

    if (this.screen === 'paused' || this.screen === 'options') {
      this.vrTrackingGroup.updateMatrixWorld(true);
      this.camera.getWorldPosition(this._v1);
      this.camera.getWorldDirection(this._v2);
      this.vrMenu.placeInFrontOfHead(this._v1, this._v2);
    }
  }

  private isMenuPressed(L?: THREE.Group, R?: THREE.Group): boolean {
    if (L?.userData.isHandTracking) {
      if (this.virtualEdge(L, 'htMenu', Boolean(L.userData.pinchRing))) return true;
    }
    if (L?.userData.gp) {
      const profiles: string[] = L.userData.profiles || [];
      const isMetaTouch = profiles.some((p) => /meta-quest|oculus-touch/i.test(p));
      if (isMetaTouch) {
        // On Meta Touch, button 6 is the capacitive thumb rest; index 9 is Menu if exposed by runtime
        if (this.btnEdge(L, 9)) return true;
      } else {
        // Non-Quest WebXR devices (Pico, Vive, Index, generic) often map left Menu button to 6..9
        if (this.btnEdge(L, 6) || this.btnEdge(L, 7) || this.btnEdge(L, 8) || this.btnEdge(L, 9)) return true;
      }
    }
    // Right Stick Click provides a reliable in-game Menu button on Quest 3 where Horizon OS reserves the left 3-lines button
    if (R && !R.userData.isHandTracking && this.btnEdge(R, 3)) return true;
    return false;
  }

  // ---------- WebXR Session ----------

  private handlePointerLockChange = () => {
    this.flatPointerLocked = document.pointerLockElement === this.renderer?.domElement;
    this.flatHudDirty = true;
    this.emitFlatSnapshot(true);
  };

  private handlePageHide = () => {
    if ((this.screen === 'playing' || this.screen === 'paused') && this.isHostSession) {
      this.saveCurrentWorld(true);
    }
  };

  private handleVisibilityChange = () => {
    if (
      document.visibilityState === 'hidden' &&
      (this.screen === 'playing' || this.screen === 'paused') &&
      this.isHostSession
    ) {
      this.saveCurrentWorld(true);
    }
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer?.setSize(w, h);
  };

  private async checkVR() {
    if ('xr' in navigator && navigator.xr) {
      try {
        this.vrSupported = await navigator.xr.isSessionSupported('immersive-vr');
      } catch {
        this.vrSupported = false;
      }
      this.emitStatus(null);
    }
  }

  async enterVR(): Promise<string | null> {
    if (!this.renderer) {
      const msg = 'WebGL graphics context is unavailable. Please reload the page.';
      this.emitStatus(msg);
      return msg;
    }
    if (!navigator.xr) {
      const msg = 'WebXR is unavailable here. Open this page in Meta Quest Browser or a WebXR-capable headset.';
      this.emitStatus(msg);
      return msg;
    }
    try {
      const sessionPromise = navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
      });
      sound.unlock();
      if (document.pointerLockElement === this.renderer?.domElement) {
        document.exitPointerLock?.();
      }
      this.flatModeActive = false;
      this.attachFlatHeldRig(false);
      this.vrMenu.group.visible = true;

      const session = await sessionPromise;
      this.startVoiceCommandListener();
      this.xrSession = session;
      this.vrTrackingGroup.position.y = this.playerHeightOffset;
      await this.renderer.xr.setSession(session);
      try {
        this.renderer.xr.setFoveation(1);
      } catch {
        // ignore
      }

      this.camera.rotation.order = 'XYZ';
      this.camera.position.set(0, 0, 0);
      this.camera.rotation.set(0, 0, 0);
      this.stopPreviewLoop();
      this.lastTime = performance.now();
      if (!this.inMultiplayerSession && this.screen !== 'playing') {
        this.enterTitlePanorama();
      } else {
        this.overlookPad.visible = false;
        this.wristHudMesh.visible = this.screen === 'playing';
        this.vrMenu.setScreen(this.screen);
        this.syncMenuMultiplayerData();
      }
      this.renderer.setAnimationLoop(this.xrFrame);

      session.addEventListener('end', () => {
        if (this.screen === 'playing' || this.screen === 'paused') {
          if (this.isHostSession) {
            this.saveCurrentWorld(true);
            void clearActiveSession();
          }
          this.mpClient.leaveRoom();
          this.voiceChat.stop();
          this.clearRemotePlayers();
          this.inMultiplayerSession = false;
          this.activeRoomId = '';
          this.mpPeerCount = 1;
        }
        this.xrSession = null;
        this.isSprinting = false;
        this.vrTrackingGroup.position.y = 0;
        this.renderer?.setAnimationLoop(null);
        this.camera.position.set(0, 1.62, 0);
        this.laserDot.visible = false;
        this.lastTime = performance.now();
        this.enterTitlePanorama();
        this.startPreviewLoop();
        this.syncMenuMultiplayerData();
        this.emitStatus(null);
        this.emitMultiplayerStatus(null);
      });

      this.emitStatus(null);
      this.emitFlatSnapshot(true);
      return null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start WebXR VR session.';
      this.emitStatus(msg);
      return msg;
    }
  }

  // ---------- Render Loops ----------

  private startPreviewLoop() {
    if (this.disposed || this.xrSession || !this.renderer) return;
    if (this.isSoftwareGl) this.frameId = window.setTimeout(this.previewTick, 16);
    else this.frameId = requestAnimationFrame(this.previewTick);
  }

  private stopPreviewLoop() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  private previewTick = () => {
    if (this.disposed || this.xrSession || !this.renderer) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.flatModeActive) {
      this.stepFlat(dt);
    } else {
      this.previewAngle += dt * 0.1;
      this.world.stream(this.rig.position.x, this.rig.position.z, 1, 5);
      this.updateSkyAndTime(dt, this.rig.position);
      this.worldPivot.rotation.y += 0.03 * dt;

      this.camera.position.set(Math.cos(this.previewAngle) * 2.5, 1.9, Math.sin(this.previewAngle) * 2.5);
      this.camera.lookAt(this.rig.position.x, this.rig.position.y + 0.8, this.rig.position.z - 2.0);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) this.afterDraw(() => this.startPreviewLoop());
    else this.frameId = requestAnimationFrame(this.previewTick);
  };

  private xrFrame = () => {
    if (this.disposed || !this.renderer) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    this.stepXR(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private afterDraw(cb: () => void) {
    if (!this.renderer) return;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
          else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // ignore
    }
    this.frameId = window.setTimeout(cb, 80);
  }

  // ---------- Sky & Dimension Environment ----------

  private updateSkyAndTime(dt: number, p: THREE.Vector3) {
    this.atlas.tickLiquids(this.elapsed);
    this.atlas.waterTexture.offset.x = (this.elapsed * 0.06) % 1;
    this.atlas.waterTexture.offset.y = (this.elapsed * 0.04) % 1;
    this.atlas.lavaTexture.offset.x = (this.elapsed * 0.025) % 1;
    this.atlas.lavaTexture.offset.y = (this.elapsed * 0.018) % 1;

    const nvActive = this.nightVisionTimer > 0;
    if (this.world.dimension === 'nether' && this.screen === 'playing') {
      this.scene.background = this.netherColor;
      (this.scene.fog as THREE.Fog).color.copy(this.netherColor);
      (this.scene.fog as THREE.Fog).near = nvActive ? 22 : 14;
      (this.scene.fog as THREE.Fog).far = nvActive ? 68 : 48;
      this.solidMat.color.setRGB(nvActive ? 1.0 : 0.88, nvActive ? 0.92 : 0.72, nvActive ? 0.92 : 0.72);
      this.foliageMat.color.setRGB(nvActive ? 1.0 : 0.88, nvActive ? 0.92 : 0.72, nvActive ? 0.92 : 0.72);
      this.sunMesh.visible = false;
      this.moonMesh.visible = false;
      this.starsPoints.visible = false;
      this.clouds.forEach((c) => (c.visible = false));
      return { dayFactor: 0.25, isNight: true, underwater: false };
    }

    if (this.world.dimension === 'end' && this.screen === 'playing') {
      this.scene.background = this.endColor;
      (this.scene.fog as THREE.Fog).color.copy(this.endColor);
      (this.scene.fog as THREE.Fog).near = nvActive ? 26 : 18;
      (this.scene.fog as THREE.Fog).far = nvActive ? 78 : 64;
      this.solidMat.color.setRGB(nvActive ? 1.0 : 0.86, nvActive ? 0.94 : 0.78, nvActive ? 1.0 : 0.94);
      this.foliageMat.color.setRGB(nvActive ? 1.0 : 0.86, nvActive ? 0.94 : 0.78, nvActive ? 1.0 : 0.94);
      this.sunMesh.visible = false;
      this.moonMesh.visible = false;
      this.starsPoints.visible = true;
      this.starsPoints.position.copy(p);
      (this.starsPoints.material as THREE.PointsMaterial).opacity = 0.7;
      this.clouds.forEach((c) => (c.visible = false));
      return { dayFactor: 0.35, isNight: true, underwater: false };
    }

    this.sunMesh.visible = true;
    this.moonMesh.visible = true;
    this.starsPoints.visible = true;
    this.clouds.forEach((c) => (c.visible = true));

    if (this.screen === 'playing') {
      if (this.timePreset === 'cycle') {
        if (this.activeWorldSettings.daylightCycle) this.worldTime += dt;
      } else if (this.timePreset === 'day') this.worldTime = 150;
      else if (this.timePreset === 'sunset') this.worldTime = 295;
      else this.worldTime = 450;
    } else {
      this.worldTime = 140;
    }

    const cycleLen = 600;
    const ang = ((this.worldTime % cycleLen) / cycleLen) * Math.PI * 2;
    const sinA = Math.sin(ang);
    const dayFactor = Math.max(0, Math.min(1, (sinA + 0.18) / 0.42));
    const isNight = dayFactor < 0.35;

    const eyeY = this.xrSession ? this.camera.getWorldPosition(this._v1).y : p.y + 1.4;
    const underwater = this.screen === 'playing' && this.world.isWater(Math.floor(p.x), Math.floor(eyeY), Math.floor(p.z));

    this.skyColor.copy(this.nightColor).lerp(this.dayColor, dayFactor);
    const sunsetWeight = Math.max(0, 1 - Math.abs(sinA) / 0.24);
    if (sunsetWeight > 0) this.skyColor.lerp(this.sunsetColor, sunsetWeight * 0.55);

    if (underwater) {
      this.scene.background = this.underwaterColor;
      (this.scene.fog as THREE.Fog).color.copy(this.underwaterColor);
      (this.scene.fog as THREE.Fog).near = nvActive ? 10 : 3;
      (this.scene.fog as THREE.Fog).far = nvActive ? 38 : 22;
    } else {
      this.scene.background = this.skyColor;
      (this.scene.fog as THREE.Fog).color.copy(this.skyColor);
      (this.scene.fog as THREE.Fog).near = 26;
      (this.scene.fog as THREE.Fog).far = 70;
    }

    const rawLum = underwater ? 0.58 : 0.24 + 0.76 * dayFactor;
    const lum = nvActive ? Math.max(rawLum, 0.94) : rawLum;
    this.solidMat.color.setScalar(lum);
    this.foliageMat.color.setScalar(lum);
    this.waterMat.color.setScalar(nvActive ? 0.9 : 0.32 + 0.68 * dayFactor);
    this.cloudMat.color.setScalar(0.28 + 0.72 * dayFactor);
    this.hemiLight.intensity = nvActive ? 0.95 : 0.28 + 0.6 * dayFactor;
    this.sunLight.intensity = isNight ? 0.25 : 0.75 * dayFactor;

    this.sunMesh.position.set(p.x + Math.cos(ang) * 85, Math.sin(ang) * 85, p.z - 10);
    this.sunMesh.lookAt(p.x, 0, p.z);
    this.moonMesh.position.set(p.x - Math.cos(ang) * 85, -Math.sin(ang) * 85, p.z - 10);
    this.moonMesh.lookAt(p.x, 0, p.z);

    this.starsPoints.position.copy(p);
    (this.starsPoints.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - dayFactor * 1.2);

    this.firefliesPoints.position.set(p.x, 0, p.z);
    (this.firefliesPoints.material as THREE.PointsMaterial).opacity =
      isNight && this.screen === 'playing' ? 0.55 + 0.35 * Math.sin(this.elapsed * 3) : 0;

    for (const c of this.clouds) {
      c.position.x += 1.2 * dt;
      if (c.position.x - p.x > 95) c.position.x -= 190;
    }

    return { dayFactor, isNight, underwater };
  }

  // ---------- XR Frame Dispatcher ----------

  private stepXR(dt: number) {
    const p = this.rig.position;
    const { dayFactor, isNight, underwater } = this.updateSkyAndTime(dt, p);

    this.camera.getWorldPosition(this._v1);
    this.rig.worldToLocal(this._headLocal.copy(this._v1));
    this.camera.getWorldDirection(this._v2);
    const flWorld = Math.hypot(this._v2.x, this._v2.z) || 1;
    this._fwdWorld.set(this._v2.x / flWorld, 0, this._v2.z / flWorld);
    this._fwdLocal.copy(this._fwdWorld).applyAxisAngle(this._upAxis, -this.rig.rotation.y).normalize();
    sound.setListenerPose(this._v1.x, this._v1.y, this._v1.z, this._fwdWorld.x, this._fwdWorld.z);

    for (const k of ['left', 'right'] as const) {
      const c = this.ctr[k];
      if (!c) continue;
      const anchor = this.getHandAnchor(c);
      const xrHandSpace = c.userData.xrHandSpace as
        | (THREE.Group & { joints?: Partial<Record<XRHandJoint, THREE.Group & { jointRadius?: number }>>; inputState?: { pinching?: boolean } })
        | undefined;
      const trackedVis = c.userData.trackedVisual as
        | { group: THREE.Group; jointMeshes: Map<XRHandJoint, THREE.Mesh>; cuff: THREE.Mesh }
        | undefined;
      const joints = xrHandSpace?.joints;
      const wristJ = joints?.['wrist'];
      const metaJ = joints?.['middle-finger-metacarpal'];
      const hasHTJoints = Boolean(c.userData.isHandTracking && wristJ && metaJ && wristJ.position.lengthSq() > 0.0001);

      if (hasHTJoints && wristJ && metaJ) {
        if (c.userData.handMesh) (c.userData.handMesh as THREE.Object3D).visible = false;
        if (trackedVis) {
          trackedVis.group.visible = true;
          for (const [jn, mesh] of trackedVis.jointMeshes) {
            const jObj = joints?.[jn];
            if (jObj && jObj.visible !== false && jObj.position.lengthSq() > 0.0001) {
              mesh.visible = true;
              mesh.position.copy(jObj.position);
              mesh.quaternion.copy(jObj.quaternion);
              const r = jObj.jointRadius ?? (jn === 'wrist' ? 0.022 : jn.endsWith('-tip') ? 0.0075 : 0.0095);
              const len = jn === 'wrist' ? r * 1.4 : jn.includes('metacarpal') ? r * 2.4 : r * 2.1;
              mesh.scale.set(r * 1.75, r * 1.65, len);
            } else {
              mesh.visible = false;
            }
          }
          trackedVis.cuff.visible = true;
          trackedVis.cuff.position.copy(wristJ.position);
          trackedVis.cuff.quaternion.copy(wristJ.quaternion);
          trackedVis.cuff.translateZ(0.05);
        }

        anchor.position.lerpVectors(wristJ.position, metaJ.position, 0.55);
        anchor.quaternion.copy(metaJ.quaternion);
        anchor.updateMatrixWorld(true);

        const proxMid = joints?.['middle-finger-phalanx-proximal'];
        const handScale = proxMid
          ? THREE.MathUtils.clamp(wristJ.position.distanceTo(proxMid.position), 0.065, 0.13)
          : 0.092;

        const thumbTip = joints?.['thumb-tip'];
        const idxTip = joints?.['index-finger-tip'];
        const midTip = joints?.['middle-finger-tip'];
        const ringTip = joints?.['ring-finger-tip'];
        const pinkyTip = joints?.['pinky-finger-tip'];

        const dIdx = thumbTip && idxTip ? thumbTip.position.distanceTo(idxTip.position) : 1;
        const dMid = thumbTip && midTip ? thumbTip.position.distanceTo(midTip.position) : 1;
        const dRing = thumbTip && ringTip ? thumbTip.position.distanceTo(ringTip.position) : 1;

        const pinchIdx =
          Boolean(xrHandSpace?.inputState?.pinching) ||
          Boolean(c.userData.xrSelectDown) ||
          (c.userData.pinchIndex ? dIdx < 0.042 : dIdx < 0.027);
        const pinchMid = !pinchIdx && (c.userData.pinchMiddle ? dMid < 0.044 : dMid < 0.029);
        const pinchRing = !pinchIdx && !pinchMid && (c.userData.pinchRing ? dRing < 0.040 : dRing < 0.025);

        c.userData.pinchIndex = pinchIdx;
        c.userData.pinchMiddle = pinchMid;
        c.userData.pinchRing = pinchRing;

        let tipDistSum = 0;
        let tipCount = 0;
        for (const tip of [idxTip, midTip, ringTip, pinkyTip]) {
          if (tip && tip.position.lengthSq() > 0.0001) {
            tipDistSum += tip.position.distanceTo(metaJ.position);
            tipCount++;
          }
        }
        const avgRatio = tipCount > 0 ? tipDistSum / tipCount / handScale : 1.0;
        c.userData.fistCurl = THREE.MathUtils.clamp((0.94 - avgRatio) / 0.42, 0, 1);
      } else {
        if (trackedVis) trackedVis.group.visible = false;
        if (c.userData.handMesh) (c.userData.handMesh as THREE.Object3D).visible = !c.userData.isHandTracking;
        anchor.position.copy(c.position);
        anchor.quaternion.copy(c.quaternion);
        anchor.updateMatrixWorld(true);
        c.userData.fistCurl = this.btnDown(c, 1) ? 1 : 0;
        c.userData.pinchIndex = false;
        c.userData.pinchMiddle = false;
        c.userData.pinchRing = false;
      }

      anchor.getWorldPosition(this._v1);
      this.rig.worldToLocal(this._v2.copy(this._v1));
      if (c.userData.hasLocalPrev) {
        c.userData.localVel.copy(this._v2).sub(c.userData.localPalmPrev).divideScalar(Math.max(dt, 0.004));
        if (c.userData.localVel.lengthSq() > 64) c.userData.localVel.setLength(8);
      } else {
        (c.userData.localVel as THREE.Vector3).set(0, 0, 0);
        c.userData.hasLocalPrev = true;
      }
      (c.userData.localPalmPrev as THREE.Vector3).copy(this._v2);
      (c.userData.localPalmPos as THREE.Vector3).copy(this._v2);

      c.userData.speed = (c.userData.localVel as THREE.Vector3).length();
      c.userData.prev.copy(this._v1);
      c.userData.strikeCooldown = Math.max(0, (c.userData.strikeCooldown || 0) - dt);

      const steveHand = c.userData.steveHand as SteveHandInstance | undefined;
      if (steveHand && !c.userData.isHandTracking) {
        const gripAmt = this.btnDown(c, 1) || this.btnDown(c, 0) ? 1 : 0;
        const swingAmt = Math.min(1, (c.userData.speed || 0) * 0.45);
        steveHand.updatePose(gripAmt, swingAmt);
      }
    }

    if (this.steveBody) {
      const showBody = Boolean(this.xrSession && (this.screen === 'playing' || this.screen === 'paused'));
      if (showBody) {
        this.camera.getWorldPosition(this._v1);
        this.camera.getWorldDirection(this._v2);
        const yaw = Math.atan2(-this._v2.x, -this._v2.z);
        const horizSpeed = Math.hypot(p.x - this.prevPlayerPos.x, p.z - this.prevPlayerPos.z) / Math.max(dt, 0.001);
        this.steveBody.update(dt, this._v1, p.y, yaw, this.screen === 'playing' ? horizSpeed : 0, true);
      } else {
        this.steveBody.update(dt, this._v1, p.y, 0, 0, false);
      }
    }
    this.prevPlayerPos.copy(p);

    const L = this.ctr.left;
    const R = this.ctr.right;

    if (this.screen === 'generating') {
      const prog = this.world.stepWarmSpawn(this.pendingSpawnPos.x, this.pendingSpawnPos.z, 6, 9, 5);
      this.vrMenu.setGeneratingProgress(prog);
      if (prog >= 1) this.finishWorldGeneration();
      return;
    }

    if (this.inMultiplayerSession && (this.screen === 'playing' || this.screen === 'paused')) {
      this.stepMultiplayerSync(dt, p);
    }

    const menuPressed = this.isMenuPressed(L, R);

    if (this.screen !== 'playing') {
      if (this.screen !== 'paused') {
        this.world.stream(p.x, p.z, 1, 5);
        this.worldPivot.rotation.y += 0.03 * dt;
      } else if (menuPressed) {
        this.screen = 'playing';
        this.vrMenu.setScreen('playing');
        sound.playClick();
        return;
      }

      this.vrMenu.updateVisuals(this.elapsed);

      if (R) {
        R.getWorldPosition(this._origin);
        this._dir.set(0, 0, -1).applyQuaternion(R.getWorldQuaternion(this._quat));
        const trigEdge = this.btnEdge(R, 0);

        const tips: { pos: THREE.Vector3; controller?: THREE.Group }[] = [];
        tips.push({ pos: this.getPointerTipWorld(R, new THREE.Vector3()), controller: R });
        if (L) tips.push({ pos: this.getPointerTipWorld(L, new THREE.Vector3()), controller: L });

        const { hitPoint } = this.vrMenu.interact(dt, this._origin, this._dir, trigEdge, R, tips);
        if (hitPoint) {
          this.laserDot.visible = true;
          this.laserDot.position.copy(hitPoint);
          this.vrLaser.visible = true;
        } else {
          this.laserDot.visible = false;
        }
      }
      return;
    }

    // ---------- PLAYING STATE ----------

    if (menuPressed) {
      this.openPauseMenu();
      return;
    }

    this.tickStatusTimers(dt);

    let moveX = 0;
    let moveZ = 0;
    let stickActive = false;
    let jumpPressed = false;
    let jumpEdge = false;
    let descendPressed = false;

    if (L?.userData.isHandTracking) {
      jumpPressed = Boolean(L.userData.pinchIndex);
      jumpEdge = this.virtualEdge(L, 'htJump', jumpPressed);
      if (this.virtualEdge(L, 'htCraft', Boolean(L.userData.pinchMiddle))) {
        if (this.craftBoardOpen) this.closeCraftBoard(true);
        else this.openCraftBoard('craft', 2);
        sound.playClick();
      }
      if (this.mode === 'creative' && jumpEdge) {
        if (this.elapsed - this.lastATap < 0.42) {
          this.isFlying = !this.isFlying;
          this.vy = 0;
          this.toastText = this.isFlying ? 'Flight Enabled' : 'Flight Disabled';
          this.toastTimer = 1.4;
          this.wristHudDirty = true;
        }
        this.lastATap = this.elapsed;
      }
    } else if (L?.userData.gp) {
      const ax = L.userData.gp.axes;
      let ix = ax[2] ?? ax[0] ?? 0;
      let iz = ax[3] ?? ax[1] ?? 0;
      if (Math.hypot(ix, iz) < 0.16) {
        ix = 0;
        iz = 0;
      } else {
        stickActive = true;
      }
      moveX = this._fwdWorld.x * -iz + -this._fwdWorld.z * ix;
      moveZ = this._fwdWorld.z * -iz + this._fwdWorld.x * ix;

      if (this.btnEdge(L, 3)) {
        if (this.mode === 'survival' && this.hunger <= 6) {
          this.isSprinting = false;
          this.toastText = 'Too hungry to sprint!';
          this.toastTimer = 1.4;
          this.wristHudDirty = true;
        } else {
          this.isSprinting = !this.isSprinting;
          if (this.isSprinting) {
            this.buzz(L, 0.35, 30);
          }
        }
      }

      if (this.btnEdge(L, 4) || this.btnEdge(L, 0)) {
        this.selectSlot((this.selectedSlot + 1) % 9);
        sound.playPlace('wood');
      }
      if (this.btnEdge(L, 5)) {
        if (this.craftBoardOpen) {
          this.closeCraftBoard(true);
        } else {
          this.openCraftBoard('craft', 2);
        }
        sound.playClick();
      }
    }

    if (R?.userData.gp && !R.userData.isHandTracking) {
      const rx = R.userData.gp.axes[2] ?? R.userData.gp.axes[0] ?? 0;
      if (this.settings.snapAngle === 0) {
        if (Math.abs(rx) > 0.2) {
          this.camera.getWorldPosition(this._h0);
          this.rig.rotation.y -= rx * 1.9 * dt;
          this.rig.updateMatrixWorld(true);
          this.camera.getWorldPosition(this._h1);
          this.rig.position.x += this._h0.x - this._h1.x;
          this.rig.position.z += this._h0.z - this._h1.z;
        }
      } else {
        const rad = THREE.MathUtils.degToRad(this.settings.snapAngle);
        if (Math.abs(rx) > 0.72 && !this.snapLock) {
          this.snapLock = true;
          this.camera.getWorldPosition(this._h0);
          this.rig.rotation.y += rx > 0 ? -rad : rad;
          this.rig.updateMatrixWorld(true);
          this.camera.getWorldPosition(this._h1);
          this.rig.position.x += this._h0.x - this._h1.x;
          this.rig.position.z += this._h0.z - this._h1.z;
        } else if (Math.abs(rx) < 0.3) {
          this.snapLock = false;
        }
      }

      jumpPressed = jumpPressed || this.btnDown(R, 4);
      jumpEdge = jumpEdge || this.btnEdge(R, 4);
      descendPressed = this.btnDown(R, 5);

      if (this.mode === 'creative' && jumpEdge) {
        if (this.elapsed - this.lastATap < 0.38) {
          this.isFlying = !this.isFlying;
          this.vy = 0;
          this.toastText = this.isFlying ? 'Flight Enabled' : 'Flight Disabled';
          this.toastTimer = 1.4;
          this.wristHudDirty = true;
        }
        this.lastATap = this.elapsed;
      }
    }

    // Running-Position Arm-Swing Locomotion (works on Hand Tracking + Running Pose on Controllers)
    const anyHandTracking = Boolean(L?.userData.isHandTracking || R?.userData.isHandTracking);
    const armRunEnabled = anyHandTracking || this.settings.armRunMode !== 'hands_only';

    let lInRun = false;
    let rInRun = false;
    let lStroke = 0;
    let rStroke = 0;
    let lFwdVel = 0;
    let rFwdVel = 0;

    for (const [side, ctrl] of [
      ['left', L],
      ['right', R],
    ] as const) {
      if (!ctrl || !ctrl.userData.hasLocalPrev) continue;
      const palm = ctrl.userData.localPalmPos as THREE.Vector3;
      const vel = ctrl.userData.localVel as THREE.Vector3;
      const dy = this._headLocal.y - palm.y;
      const dx = palm.x - this._headLocal.x;
      const dz = palm.z - this._headLocal.z;
      const horizDist = Math.hypot(dx, dz);
      const fwdOffset = dx * this._fwdLocal.x + dz * this._fwdLocal.z;
      const poseOk = ctrl.userData.isHandTracking ? (ctrl.userData.fistCurl || 0) >= 0.22 : true;
      const inZone = poseOk && dy >= 0.08 && dy <= 0.95 && horizDist <= 0.78 && fwdOffset >= -0.35;
      ctrl.userData.inRunPose = inZone;
      const fwdV = vel.x * this._fwdLocal.x + vel.z * this._fwdLocal.z;
      const stroke = Math.hypot(vel.y * 1.15, fwdV * 0.9);
      if (side === 'left') {
        lInRun = inZone;
        lStroke = stroke;
        lFwdVel = fwdV;
      } else {
        rInRun = inZone;
        rStroke = stroke;
        rFwdVel = fwdV;
      }
    }

    let rawPump = 0;
    if (armRunEnabled && !this.craftBoardOpen && !this.bowDrawing && !stickActive) {
      if (lInRun && rInRun && L && R) {
        const avgStroke = 0.5 * (lStroke + rStroke);
        const lVelY = (L.userData.localVel as THREE.Vector3).y;
        const rVelY = (R.userData.localVel as THREE.Vector3).y;
        const altBonus = lVelY * rVelY < -0.04 || lFwdVel * rFwdVel < -0.04 ? 1.22 : 1.0;
        if (avgStroke > 0.20) rawPump = avgStroke * altBonus;
        this.runPoseReady = true;
      } else if (anyHandTracking && (lInRun || rInRun)) {
        const single = lInRun ? lStroke : rStroke;
        if (single > 0.34) rawPump = single * 0.8;
        this.runPoseReady = true;
      } else {
        this.runPoseReady = false;
      }
    } else {
      this.runPoseReady = false;
    }

    if (rawPump > 0.14) {
      this.armRunEnergy = THREE.MathUtils.lerp(this.armRunEnergy, Math.min(3.4, rawPump), Math.min(1, dt * 10));
    } else {
      this.armRunEnergy = Math.max(0, this.armRunEnergy - dt * 2.8);
    }

    this.armRunSprintFactor = 1.0;
    if (!stickActive && this.armRunEnergy > 0.16 && !this.craftBoardOpen && !this.bowDrawing) {
      const moveNorm = THREE.MathUtils.clamp((this.armRunEnergy - 0.16) / 0.95, 0.22, 1.0);
      moveX = this._fwdWorld.x * moveNorm;
      moveZ = this._fwdWorld.z * moveNorm;
      if (this.armRunEnergy > 1.05 && (this.mode === 'creative' || this.hunger > 6)) {
        this.isSprinting = true;
        this.armRunSprintFactor = THREE.MathUtils.clamp(1.0 + (this.armRunEnergy - 1.05) * 0.32, 1.0, 1.38);
      }
    }

    const wristRunTier = this.armRunEnergy > 0.16 ? Math.min(6, Math.ceil(this.armRunEnergy * 2)) : this.runPoseReady ? 0 : -1;
    if (wristRunTier !== this.lastWristRunTier) {
      this.lastWristRunTier = wristRunTier;
      this.wristHudDirty = true;
    }

    const onSoulSand = this.world.get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z)) === ItemId.SoulSand;
    const bodyBlock = this.world.get(Math.floor(p.x), Math.floor(p.y + 0.7), Math.floor(p.z));
    const feetBlock = this.world.get(Math.floor(p.x), Math.floor(p.y + 0.15), Math.floor(p.z));
    const inPowderSnow = feetBlock === ItemId.PowderSnow || bodyBlock === ItemId.PowderSnow;

    const movingInput = Math.hypot(moveX, moveZ) > 0.15;
    if (!movingInput || inPowderSnow || (this.mode === 'survival' && this.hunger <= 6)) {
      this.isSprinting = false;
      this.armRunSprintFactor = 1.0;
    }

    this.stepGameplayWorld(
      dt,
      dayFactor,
      isNight,
      underwater,
      moveX,
      moveZ,
      jumpPressed,
      descendPressed,
      () => this.handlePlayingVRHands(),
      L,
      R
    );
  }

  // ---------- Flat Mode (Desktop + Mobile + Controller) Frame ----------

  private attachFlatHeldRig(attachToCamera: boolean) {
    if (attachToCamera) {
      this.camera.add(this.heldVR.group);
      this.heldVR.group.position.set(0.28, -0.23, -0.4);
      this.heldVR.group.rotation.set(0.12, -0.22, 0.08);
      this.heldVR.group.scale.setScalar(1.0);
    } else {
      if (this.heldVR.group.parent === this.camera) {
        this.camera.remove(this.heldVR.group);
      }
      this.heldVR.group.position.set(0, 0.01, -0.14);
      this.heldVR.group.rotation.set(0, 0, 0);
      this.heldVR.group.scale.setScalar(1.0);
      if (this.ctr.right) {
        this.getHandAnchor(this.ctr.right).add(this.heldVR.group);
      }
    }
  }

  private pollFlatGamepad(dt: number): {
    moveFwd: number;
    moveRight: number;
    jumpHeld: boolean;
    descendHeld: boolean;
    attackHeld: boolean;
    useHeld: boolean;
    sprintToggleEdge: boolean;
  } {
    const out = {
      moveFwd: 0,
      moveRight: 0,
      jumpHeld: false,
      descendHeld: false,
      attackHeld: false,
      useHeld: false,
      sprintToggleEdge: false,
    };
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i]?.connected) {
        gp = pads[i];
        break;
      }
    }
    if (!gp) {
      if (this.flatGamepadName !== null) {
        this.flatGamepadName = null;
        this.flatHudDirty = true;
      }
      this.flatGpPrevBtns = [];
      return out;
    }

    if (this.flatGamepadName !== gp.id) {
      this.flatGamepadName = gp.id;
      this.flatHudDirty = true;
    }

    const btnDown = (idx: number) => Boolean(gp!.buttons[idx]?.pressed || (gp!.buttons[idx]?.value ?? 0) > 0.35);
    const btnEdge = (idx: number) => {
      const cur = btnDown(idx);
      const prev = Boolean(this.flatGpPrevBtns[idx]);
      return cur && !prev;
    };

    const lx = Math.abs(gp.axes[0] || 0) > 0.16 ? gp.axes[0] || 0 : 0;
    const ly = Math.abs(gp.axes[1] || 0) > 0.16 ? gp.axes[1] || 0 : 0;
    const rx = Math.abs(gp.axes[2] || 0) > 0.16 ? gp.axes[2] || 0 : 0;
    const ry = Math.abs(gp.axes[3] || 0) > 0.16 ? gp.axes[3] || 0 : 0;

    if (Math.hypot(lx, ly) > 0.16 || Math.hypot(rx, ry) > 0.16 || gp.buttons.some((b) => b.pressed)) {
      if (this.flatActiveHint !== 'controller') {
        this.flatActiveHint = 'controller';
        this.flatHudDirty = true;
      }
    }

    if (btnEdge(9)) {
      // Start button -> Pause / Resume
      this.flatTogglePause();
    }

    if (this.screen === 'playing') {
      if (btnEdge(2)) {
        // X -> Toggle Inventory / Crafting
        this.flatToggleBoard();
      }
      if (btnEdge(4)) {
        // LB -> Previous Hotbar Slot
        this.selectSlot((this.selectedSlot + 8) % 9);
        sound.playPlace('wood');
      }
      if (btnEdge(5)) {
        // RB -> Next Hotbar Slot
        this.selectSlot((this.selectedSlot + 1) % 9);
        sound.playPlace('wood');
      }
      if (btnEdge(14)) {
        this.selectSlot((this.selectedSlot + 8) % 9);
      }
      if (btnEdge(15)) {
        this.selectSlot((this.selectedSlot + 1) % 9);
      }
      if (btnEdge(1) && this.craftBoardOpen) {
        this.flatCloseBoard();
      }

      if (!this.craftBoardOpen) {
        if (Math.abs(rx) > 0.16) this.flatYaw -= rx * 2.5 * dt;
        if (Math.abs(ry) > 0.16) {
          this.flatPitch = THREE.MathUtils.clamp(this.flatPitch - ry * 2.0 * dt, -1.5, 1.5);
        }
        out.moveRight = lx;
        out.moveFwd = -ly;
        out.jumpHeld = btnDown(0); // A
        out.descendHeld = btnDown(1) || btnDown(11); // B / R3 descend
        out.attackHeld = btnDown(7); // RT / R2
        out.useHeld = btnDown(6) || btnDown(3); // LT / L2 or Y
        out.sprintToggleEdge = btnEdge(10); // L3

        if (this.mode === 'creative' && btnEdge(0)) {
          if (this.elapsed - this.lastATap < 0.38) {
            this.flatTriggerToggleFly();
          }
          this.lastATap = this.elapsed;
        }
      }
    }

    for (let i = 0; i < gp.buttons.length; i++) {
      this.flatGpPrevBtns[i] = btnDown(i);
    }
    return out;
  }

  private stepFlat(dt: number) {
    this.vrMenu.group.visible = false;
    this.wristHudMesh.visible = false;
    this.craftBoardMesh.visible = false;
    this.overlookPad.visible = false;
    this.vrTrackingGroup.position.y = 0;
    this.rig.rotation.set(0, 0, 0);

    const p = this.rig.position;
    const { dayFactor, isNight, underwater } = this.updateSkyAndTime(dt, p);
    const gpInput = this.pollFlatGamepad(dt);

    if (this.steveBody) {
      this.steveBody.update(dt, p, p.y, 0, 0, false);
    }

    if (this.screen === 'generating') {
      const prog = this.world.stepWarmSpawn(this.pendingSpawnPos.x, this.pendingSpawnPos.z, 6, 9, 5);
      this.flatGeneratingProg = prog;
      this.emitFlatSnapshot(true);
      if (prog >= 1) this.finishWorldGeneration();
      return;
    }

    if (this.inMultiplayerSession && (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'worldSettings')) {
      this.stepMultiplayerSync(dt, p);
    }

    if (this.screen !== 'playing') {
      if (this.screen !== 'paused' && this.screen !== 'worldSettings') {
        this.previewAngle += dt * 0.1;
        this.world.stream(p.x, p.z, 1, 5);
        this.worldPivot.rotation.y += 0.03 * dt;
        this.camera.rotation.order = 'XYZ';
        this.camera.position.set(Math.cos(this.previewAngle) * 2.5, 1.9, Math.sin(this.previewAngle) * 2.5);
        this.camera.lookAt(p.x, p.y + 0.8, p.z - 2.0);
        this.heldVR.group.visible = false;
      } else {
        this.camera.position.set(0, 1.4, 0);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.set(this.flatPitch, this.flatYaw, 0);
        this.placeGhost.visible = false;
      }
      if (this.flatHudDirty) this.emitFlatSnapshot(true);
      return;
    }

    // Playing in Flat Mode
    this.camera.position.set(0, 1.4, 0);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.flatPitch, this.flatYaw, 0);
    this.heldVR.group.visible = true;

    this.tickStatusTimers(dt);
    const targetFov = this.spyglassZooming ? 24 : 75;
    if (Math.abs(this.camera.fov - targetFov) > 0.15) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 14));
      this.camera.updateProjectionMatrix();
    }

    if (gpInput.sprintToggleEdge) {
      if (this.mode === 'survival' && this.hunger <= 6) {
        this.toastText = 'Too hungry to sprint!';
        this.toastTimer = 1.4;
      } else {
        this.isSprinting = !this.isSprinting;
      }
    }

    let rawFwd = this.flatMoveForward + gpInput.moveFwd;
    let rawRight = this.flatMoveRight + gpInput.moveRight;
    const rawMag = Math.hypot(rawFwd, rawRight);
    if (rawMag > 1) {
      rawFwd /= rawMag;
      rawRight /= rawMag;
    }

    const fwdX = -Math.sin(this.flatYaw);
    const fwdZ = -Math.cos(this.flatYaw);
    const rightX = Math.cos(this.flatYaw);
    const rightZ = -Math.sin(this.flatYaw);
    sound.setListenerPose(p.x, p.y + 1.4, p.z, fwdX, fwdZ);

    const moveX = this.craftBoardOpen ? 0 : fwdX * rawFwd + rightX * rawRight;
    const moveZ = this.craftBoardOpen ? 0 : fwdZ * rawFwd + rightZ * rawRight;

    const jumpPressed = !this.craftBoardOpen && (this.flatJumpDown || gpInput.jumpHeld);
    const descendPressed = !this.craftBoardOpen && (this.flatDescendDown || gpInput.descendHeld);

    const jumpEdge = jumpPressed && !this.flatPrevJump;
    this.flatPrevJump = jumpPressed;
    if (this.mode === 'creative' && jumpEdge && !this.craftBoardOpen && !gpInput.jumpHeld) {
      if (this.elapsed - this.lastATap < 0.36) {
        this.flatTriggerToggleFly();
      }
      this.lastATap = this.elapsed;
    }

    if (this.flatSprintDown && Math.hypot(moveX, moveZ) > 0.15) {
      if (this.mode === 'creative' || this.hunger > 6) {
        this.isSprinting = true;
      }
    } else if (!this.flatSprintDown && !gpInput.sprintToggleEdge && Math.hypot(moveX, moveZ) <= 0.15) {
      this.isSprinting = false;
    }

    const attackHeld = !this.craftBoardOpen && (this.flatAttackDown || gpInput.attackHeld);
    const useHeld = !this.craftBoardOpen && (this.flatUseDown || gpInput.useHeld);

    this.stepGameplayWorld(dt, dayFactor, isNight, underwater, moveX, moveZ, jumpPressed, descendPressed, () => {
      this.handleFlatInteract(dt, attackHeld, useHeld);
    });

    // Subtle first-person held tool walk bobbing
    const moveSpeed = Math.hypot(p.x - this.prevPlayerPos.x, p.z - this.prevPlayerPos.z) / Math.max(dt, 0.001);
    this.prevPlayerPos.copy(p);
    if (this.heldVR.group.parent === this.camera) {
      const bobAmt = this.onGround && moveSpeed > 0.3 && !this.craftBoardOpen ? Math.min(1, moveSpeed / 5.5) : 0;
      const bobX = Math.sin(this.elapsed * 9) * 0.014 * bobAmt;
      const bobY = Math.abs(Math.cos(this.elapsed * 9)) * 0.014 * bobAmt;
      this.heldVR.group.position.set(0.28 + bobX, -0.23 + bobY, -0.4);
    }

    this.flatHudAccum += dt;
    if (this.flatHudDirty || this.wristHudDirty || this.flatHudAccum >= 0.09) {
      this.flatHudAccum = 0;
      this.flatHudDirty = false;
      this.wristHudDirty = false;
      this.emitFlatSnapshot(false);
    }
  }

  private handleFlatInteract(dt: number, attackHeld: boolean, useHeld: boolean) {
    this.flatAttackCooldown = Math.max(0, this.flatAttackCooldown - dt);
    this.flatUseCooldown = Math.max(0, this.flatUseCooldown - dt);

    const attackEdge = attackHeld && !this.flatPrevAttack;
    const useEdge = useHeld && !this.flatPrevUse;
    this.flatPrevAttack = attackHeld;
    this.flatPrevUse = useHeld;

    if (this.craftBoardOpen) {
      this.placeGhost.visible = false;
      return;
    }

    this.camera.getWorldPosition(this._origin);
    this.camera.getWorldDirection(this._dir);

    const slot = this.hotbar[this.selectedSlot];
    const heldId = slot?.id || ItemId.Air;
    const heldDef = ITEMS[heldId];

    // Bow drawing & releasing
    if (heldId === ItemId.Bow) {
      const offhandArrows = this.armorSlots[4]?.id === ItemId.Arrow ? this.armorSlots[4].count : 0;
      const hasArrows = this.mode === 'creative' || offhandArrows > 0 || this.countItem(ItemId.Arrow) > 0;
      if (useHeld && this.bowCooldown <= 0) {
        if (!hasArrows) {
          if (useEdge) {
            this.toastText = 'Need Arrows in Inventory or 2nd Hand to shoot Bow!';
            this.toastTimer = 2.0;
            this.flatHudDirty = true;
          }
        } else {
          this.bowNocked = true;
          this.bowDrawAmount = Math.min(1, this.bowDrawAmount + dt * 1.45);
          this.heldVR.setBowDraw(this.bowDrawAmount, true);
          return;
        }
      } else if (!useHeld && this.bowDrawAmount > 0 && hasArrows) {
        const pull = Math.max(0.35, this.bowDrawAmount);
        if (this.mode === 'survival') {
          if (offhandArrows > 0) {
            this.armorSlots[4].count--;
            if (this.armorSlots[4].count <= 0) this.armorSlots[4] = { id: ItemId.Air, count: 0 };
          } else {
            this.consumeItem(ItemId.Arrow, 1);
          }
          this.flatHudDirty = true;
        }
        this.bowCooldown = 0.28;
        const speed = 11 + pull * 22;
        const baseDmg = slot?.enchant ? 13 : 9;
        const arrowDmg = Math.max(3, Math.round(baseDmg * (0.4 + pull * 0.8) * (this.strengthTimer > 0 ? 1.5 : 1)));
        this.mobs.spawnArrow(this._origin, this._dir, speed, true, arrowDmg);
        sound.playBowShoot('bow');
        this.bowNocked = false;
        this.bowDrawAmount = 0;
        this.heldVR.setBowDraw(0, false);
        return;
      }
    } else if (this.bowNocked || this.bowDrawAmount > 0) {
      this.bowNocked = false;
      this.bowDrawAmount = 0;
      this.heldVR.setBowDraw(0, false);
    }

    if (heldId === ItemId.Crossbow && useEdge && this.bowCooldown <= 0) {
      const offhandArrows = this.armorSlots[4]?.id === ItemId.Arrow ? this.armorSlots[4].count : 0;
      if (this.mode === 'creative' || offhandArrows > 0 || this.countItem(ItemId.Arrow) > 0) {
        if (this.mode === 'survival') {
          if (offhandArrows > 0) {
            this.armorSlots[4].count--;
            if (this.armorSlots[4].count <= 0) this.armorSlots[4] = { id: ItemId.Air, count: 0 };
          } else {
            this.consumeItem(ItemId.Arrow, 1);
          }
          this.flatHudDirty = true;
        }
        this.bowCooldown = 0.45;
        const baseDmg = slot?.enchant ? 15 : 11;
        this.mobs.spawnArrow(this._origin, this._dir, 28, true, baseDmg * (this.strengthTimer > 0 ? 1.5 : 1));
        sound.playBowShoot('crossbow');
      } else {
        this.toastText = 'Need Arrows to shoot Crossbow';
        this.toastTimer = 1.6;
        this.flatHudDirty = true;
      }
      return;
    }

    if (heldId === ItemId.Trident && useEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.55;
      const dmg = (slot?.enchant ? 18 : 14) * (this.strengthTimer > 0 ? 1.5 : 1);
      this.mobs.spawnArrow(this._origin, this._dir, 25, true, dmg, true);
      sound.playBowShoot('trident');
      this.heldVR.triggerSwing();
      return;
    }

    if (heldId === ItemId.FireCharge && useEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.35;
      this.mobs.spawnFireball(this._origin, this._dir, 16, 10, false, true);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.flatHudDirty = true;
      }
      sound.playFuse();
      return;
    }

    if (heldId === ItemId.FishingRod && useEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.6;
      this.mobs.spawnBobber(this._origin, this._dir);
      sound.playSwing();
      return;
    }

    if (heldId === ItemId.WindCharge && useEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.35;
      this.mobs.spawnWindCharge(this._origin, this._dir, true, 19);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.flatHudDirty = true;
      }
      sound.playWindBurst();
      return;
    }

    if (heldId === ItemId.Snowball && useEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.25;
      this.mobs.spawnSnowball(this._origin, this._dir, true, 19);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.flatHudDirty = true;
      }
      sound.playSwing();
      return;
    }

    const wantZoom = heldId === ItemId.Spyglass && useHeld;
    if (wantZoom !== this.spyglassZooming) {
      this.spyglassZooming = wantZoom;
      if (wantZoom) sound.playSpyglass();
      this.flatHudDirty = true;
    }

    const aimHit = this.world.raycast(this._origin, this._dir, 4.6);
    const aimedBlockId = aimHit ? this.world.get(aimHit.hit[0], aimHit.hit[1], aimHit.hit[2]) : ItemId.Air;
    const rawPrompt = this.getAimPrompt(aimedBlockId, heldId);
    const nextPrompt = rawPrompt ? rawPrompt.replace(/\[[^\]]+\]/g, '[Interact]') : '';
    if (nextPrompt !== this.aimPrompt) {
      this.aimPrompt = nextPrompt;
      this.flatHudDirty = true;
    }

    if (heldDef?.placeable && aimHit?.prev && !this.isInteractiveStation(aimedBlockId)) {
      this.placeGhost.visible = true;
      this.placeGhost.position.set(aimHit.prev[0] + 0.5, aimHit.prev[1] + 0.5, aimHit.prev[2] + 0.5);
    } else {
      this.placeGhost.visible = false;
    }

    // Left-click / Mine / Attack Mob
    if (attackHeld && (attackEdge || this.flatAttackCooldown <= 0)) {
      let attackedMob = false;
      if (this.hitCooldown <= 0) {
        let bestMob: MobEntity | null = null;
        let bestDist = 4.0;
        for (const m of this.mobs.mobs) {
          this._v1.set(m.x - this._origin.x, m.y + m.height * 0.5 - this._origin.y, m.z - this._origin.z);
          const proj = this._v1.dot(this._dir);
          if (proj < 0.2 || proj > bestDist) continue;
          const perpSq = this._v1.lengthSq() - proj * proj;
          const hitR = m.radius + 0.36;
          if (perpSq <= hitR * hitR) {
            bestDist = proj;
            bestMob = m;
          }
        }
        if (bestMob) {
          const dmg = this.computeMeleeDmg(heldId, slot, true);
          const killed = this.mobs.damageMob(bestMob, dmg, this.rig.position.x, this.rig.position.z);
          if (killed) this.onMobKilled(bestMob, bestMob.type === 'dragon' || bestMob.type === 'wither' || bestMob.type === 'warden' ? 300 : 4);
          if (this.mode === 'survival' && this.difficulty !== 'peaceful') {
            this.hunger = Math.max(0, this.hunger - 0.08);
          }
          this.hitCooldown = 0.34;
          this.flatAttackCooldown = 0.28;
          this.heldVR.triggerSwing();
          attackedMob = true;
        } else if (this.inMultiplayerSession && this.activeWorldSettings.pvp) {
          for (const rp of this.remotePlayers.values()) {
            if (!rp.pose || rp.pose.dim !== this.world.dimension) continue;
            this._v1.set(rp.pose.x - this._origin.x, rp.pose.y + 0.9 - this._origin.y, rp.pose.z - this._origin.z);
            const proj = this._v1.dot(this._dir);
            if (proj < 0.2 || proj > 3.8) continue;
            const perpSq = this._v1.lengthSq() - proj * proj;
            if (perpSq <= 0.65 * 0.65) {
              const baseDmg = ITEMS[heldId]?.swordDamage ?? 2;
              const enchBonus = slot?.enchant ? 3 : 0;
              const strMul = this.strengthTimer > 0 ? 1.5 : 1.0;
              const dmg = Math.round((baseDmg + enchBonus) * strMul);
              this.mpClient.sendPlayerHit(rp.uid, dmg);
              sound.playHit();
              this.hitCooldown = 0.38;
              this.flatAttackCooldown = 0.32;
              this.heldVR.triggerSwing();
              attackedMob = true;
              break;
            }
          }
        }
      }

      if (!attackedMob) {
        if (aimHit && aimedBlockId && aimedBlockId !== ItemId.Water && aimedBlockId !== ItemId.Lava) {
          this.strikeBlockPhysical(aimHit.hit, undefined, true, 1.5);
          this.flatAttackCooldown = this.mode === 'creative' ? 0.16 : 0.22;
        } else if (attackEdge) {
          this.heldVR.triggerSwing();
          sound.playSwing();
          this.flatAttackCooldown = 0.22;
        }
      }
      this.flatHudDirty = true;
    }

    // Right-click / Use / Place / Interact
    if (useEdge) {
      if (aimHit && this.isInteractiveStation(aimedBlockId)) {
        if (this.tryInteractBlock(aimedBlockId, aimHit.hit, heldId)) {
          this.flatUseCooldown = 0.28;
          this.flatHudDirty = true;
          return;
        }
      }
      this.handleRightGripAction(heldId, aimHit);
      this.flatUseCooldown = 0.24;
      this.flatHudDirty = true;
    } else if (useHeld && this.flatUseCooldown <= 0 && heldDef?.placeable && aimHit?.prev && !this.isInteractiveStation(aimedBlockId)) {
      this.placeOrEat(aimHit.prev);
      this.flatUseCooldown = 0.22;
      this.flatHudDirty = true;
    }
  }

  private stepGameplayWorld(
    dt: number,
    dayFactor: number,
    isNight: boolean,
    underwater: boolean,
    moveX: number,
    moveZ: number,
    jumpPressed: boolean,
    descendPressed: boolean,
    interactAction: () => void,
    L?: THREE.Group,
    R?: THREE.Group
  ) {
    const p = this.rig.position;
    const onSoulSand = this.world.get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z)) === ItemId.SoulSand;
    const bodyBlock = this.world.get(Math.floor(p.x), Math.floor(p.y + 0.7), Math.floor(p.z));
    const feetBlock = this.world.get(Math.floor(p.x), Math.floor(p.y + 0.15), Math.floor(p.z));
    const onLadder = bodyBlock === ItemId.Ladder || feetBlock === ItemId.Ladder;
    const inPowderSnow = feetBlock === ItemId.PowderSnow || bodyBlock === ItemId.PowderSnow;

    if (this.testingMode) {
      this.hp = this.maxHp;
      this.hunger = this.maxHunger;
    }

    let mountedMob: MobEntity | undefined;
    if (this.ridingMobId !== null) {
      mountedMob = this.mobs.mobs.find((m) => m.id === this.ridingMobId && m.hp > 0);
      if (!mountedMob || descendPressed) {
        this.ridingMobId = null;
        mountedMob = undefined;
        if (descendPressed) {
          this.toastText = 'Dismounted Mount';
          this.toastTimer = 1.4;
        }
      }
    }
    if (this.vehicleMode && descendPressed) {
      this.addItem(this.vehicleMode === 'boat' ? ItemId.OakBoat : ItemId.Minecart, 1);
      this.vehicleMode = null;
      this.toastText = 'Exited Vehicle';
      this.toastTimer = 1.4;
    }

    const onRail =
      feetBlock === ItemId.Rail || this.world.get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z)) === ItemId.Rail;
    const sprintMul = this.isSprinting && !this.isFlying ? 1.38 * this.armRunSprintFactor : 1.0;
    if (this.isSprinting && this.mode === 'survival' && this.difficulty !== 'peaceful' && !this.testingMode) {
      this.hunger = Math.max(0, this.hunger - 0.14 * dt);
    }

    const swiftMul = this.swiftnessTimer > 0 ? 1.35 : 1.0;
    const superMul = this.superHasteMode ? 3.0 : 1.0;
    const mountMul = mountedMob ? 1.85 : this.vehicleMode === 'boat' && this.world.isWater(Math.floor(p.x), Math.floor(p.y + 0.1), Math.floor(p.z)) ? 2.35 : this.vehicleMode === 'minecart' && onRail ? 2.75 : 1.0;
    const speed = (this.isFlying ? 6.8 : inPowderSnow ? 1.8 : underwater && this.vehicleMode !== 'boat' ? 2.6 : onSoulSand ? 2.4 : 4.2) * swiftMul * sprintMul * superMul * mountMul;
    const vx = moveX * speed;
    const vz = moveZ * speed;
    if (!this.isPlayerBlocked(p.x + vx * dt, p.y, p.z)) p.x += vx * dt;
    if (!this.isPlayerBlocked(p.x, p.y, p.z + vz * dt)) p.z += vz * dt;

    const feetInWater = this.world.isWater(Math.floor(p.x), Math.floor(p.y + 0.3), Math.floor(p.z));
    if (feetInWater && !this.wasInWater && this.vy < -2) sound.playSplash(this.vy < -8);
    this.wasInWater = feetInWater;

    if (underwater !== this.wasUnderwater) {
      sound.playWaterTransition(underwater);
      this.wasUnderwater = underwater;
    }
    sound.setMusicContext(this.world.dimension, this.screen, this.mode, underwater);

    const hasElytra = this.armorSlots[1]?.id === ItemId.Elytra;
    const gliding = hasElytra && !this.onGround && !feetInWater && !underwater && !this.isFlying && jumpPressed && this.vy < -0.5;
    if (gliding) {
      this.camera.getWorldDirection(this._fwd);
      const fl = Math.hypot(this._fwd.x, this._fwd.z) || 1;
      const gx = (this._fwd.x / fl) * 7.2;
      const gz = (this._fwd.z / fl) * 7.2;
      if (!this.isPlayerBlocked(p.x + gx * dt, p.y, p.z)) p.x += gx * dt;
      if (!this.isPlayerBlocked(p.x, p.y, p.z + gz * dt)) p.z += gz * dt;
    }

    if (this.isFlying || mountedMob?.type === 'happy_ghast') {
      this.vy = jumpPressed ? (mountedMob?.type === 'happy_ghast' ? 5.2 : 4.8) : descendPressed ? -4.8 : 0;
      this.maxFallSpeed = 0;
    } else if (this.vehicleMode === 'boat' && (feetInWater || this.world.isWater(Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)))) {
      this.vy = jumpPressed ? 4.2 : 0.4;
      this.maxFallSpeed = 0;
    } else if (onLadder) {
      this.vy = jumpPressed || Math.hypot(vx, vz) > 0.35 ? 4.0 : descendPressed ? -3.5 : 0;
      this.maxFallSpeed = 0;
    } else if (feetInWater || underwater) {
      if (mountedMob?.type === 'nautilus' || mountedMob?.type === 'zombie_nautilus') {
        this.vy = jumpPressed ? 4.8 : descendPressed ? -4.2 : 0.1;
      } else {
        this.vy = jumpPressed ? 3.8 : Math.max(-2.5, this.vy - 6 * dt);
      }
      this.maxFallSpeed = 0;
    } else {
      if (jumpPressed && this.onGround) {
        this.vy = this.superHasteMode ? 18.0 : mountedMob ? 9.6 : 7.4;
        this.onGround = false;
        sound.playJump();
        if (this.mode === 'survival' && this.difficulty !== 'peaceful' && !this.testingMode) {
          this.hunger = Math.max(0, this.hunger - 0.06);
        }
      }
      if (gliding) {
        this.vy = Math.max(-1.85, this.vy - 5 * dt);
        this.maxFallSpeed = 0;
      } else {
        this.vy -= 21 * dt;
        if (this.vy < this.maxFallSpeed) this.maxFallSpeed = this.vy;
      }
    }

    let nextY = p.y + this.vy * dt;
    this.onGround = false;
    if (this.vy <= 0) {
      let hitFloor = false;
      for (const [ox, oz] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) {
        if (this.world.isSolidForPhysics(Math.floor(p.x + ox), Math.floor(nextY), Math.floor(p.z + oz))) {
          hitFloor = true;
          break;
        }
      }
      if (hitFloor) {
        nextY = Math.floor(nextY) + 1;
        if (this.mode === 'survival' && this.maxFallSpeed < -14 && !feetInWater && !this.isFlying && !mountedMob) {
          const dmg = Math.floor((-this.maxFallSpeed - 13) * 0.9);
          if (dmg > 0) {
            sound.playFall(dmg);
            this.applyPlayerDamage(dmg, 'fall');
          }
        }
        this.vy = 0;
        this.maxFallSpeed = 0;
        this.onGround = true;
        if (this.isFlying && descendPressed) this.isFlying = false;
      }
    } else {
      for (const [ox, oz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        if (this.world.isSolidForPhysics(Math.floor(p.x + ox), Math.floor(nextY + 1.72), Math.floor(p.z + oz))) {
          this.vy = 0;
          break;
        }
      }
    }
    p.y = nextY;
    if (mountedMob) {
      mountedMob.x = p.x;
      mountedMob.y = Math.max(0, nextY - 0.15);
      mountedMob.z = p.z;
      mountedMob.vy = 0;
      mountedMob.group.position.set(mountedMob.x, mountedMob.y, mountedMob.z);
    }
    if (p.y < -12) this.respawnInVR();

    // Portal Warp Checks & Lava/Cactus/Campfire/PowderSnow Hazards
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.hazardTimer = Math.max(0, this.hazardTimer - dt);
    if ((bodyBlock === ItemId.NetherPortal || feetBlock === ItemId.NetherPortal) && this.portalCooldown <= 0) {
      this.portalCooldown = 3.5;
      this.toggleNetherDimension();
      return;
    }
    if ((bodyBlock === ItemId.EndPortal || feetBlock === ItemId.EndPortal) && this.portalCooldown <= 0) {
      this.portalCooldown = 3.5;
      this.toggleEndDimension();
      return;
    }
    if (
      this.world.dimension === 'end' &&
      (bodyBlock === ItemId.EndGateway || feetBlock === ItemId.EndGateway) &&
      this.portalCooldown <= 0
    ) {
      this.portalCooldown = 3.0;
      const toOuter = Math.hypot(p.x, p.z) < 75;
      const tx = toOuter ? 148.5 : 8.5;
      const tz = toOuter ? 148.5 : 8.5;
      this.world.warmSpawn(tx, tz, 4);
      const sy = Math.max(22, this.world.surfaceHeight(Math.floor(tx), Math.floor(tz)));
      p.set(tx, sy + 0.5, tz);
      this.vy = 0;
      sound.playTeleport();
      this.toastText = toOuter ? 'Teleported to Outer End Islands!' : 'Returned to Main End Island';
      this.toastTimer = 2.6;
      this.wristHudDirty = true;
      return;
    }
    const underFootBlock = this.world.get(Math.floor(p.x), Math.floor(p.y - 0.12), Math.floor(p.z));
    if (this.mode === 'survival' && this.hazardTimer <= 0) {
      if (feetBlock === ItemId.Lava || bodyBlock === ItemId.Lava) {
        this.hazardTimer = 0.65;
        this.applyPlayerDamage(4, 'fire');
      } else if (feetBlock === ItemId.Campfire) {
        this.hazardTimer = 0.75;
        this.applyPlayerDamage(1, 'fire');
      } else if (feetBlock === ItemId.SweetBerryBush) {
        this.hazardTimer = 0.75;
        this.applyPlayerDamage(1, 'berry');
      } else if (feetBlock === ItemId.Cactus || bodyBlock === ItemId.Cactus) {
        this.hazardTimer = 0.75;
        this.applyPlayerDamage(1, 'generic');
      } else if (underFootBlock === ItemId.MagmaBlock && !this.armorSlots[3]?.id) {
        this.hazardTimer = 1.05;
        this.applyPlayerDamage(1, 'fire');
      }
    }

    if (this.mode === 'survival' && inPowderSnow) {
      this.frostTimer += dt;
      if (this.frostTimer > 1.35) {
        this.frostTimer = 0;
        this.applyPlayerDamage(1, 'freeze');
      }
    } else {
      this.frostTimer = 0;
    }

    const horizSpeed = Math.hypot(vx, vz);
    if ((this.onGround || feetInWater) && horizSpeed > 0.4 && !this.isFlying) {
      this.stepDist += horizSpeed * dt;
      if (this.stepDist > 1.7) {
        this.stepDist = 0;
        const underId = this.world.get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z));
        sound.playStep(feetInWater ? 'water' : ITEMS[underId]?.sound || 'grass', feetInWater ? undefined : underId);
      }
    }

    this.sculkCooldown = Math.max(0, this.sculkCooldown - dt);
    if (horizSpeed > 0.5 && this.sculkCooldown <= 0) {
      const px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);
      let sculkPos: { x: number; y: number; z: number; maxDist: number } | null = null;
      for (let dy = -2; dy <= 2 && !sculkPos; dy++) {
        for (let dz = -3; dz <= 3 && !sculkPos; dz++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (this.world.get(px + dx, py + dy, pz + dz) === ItemId.SculkSensor) {
              sculkPos = { x: px + dx + 0.5, y: py + dy + 0.5, z: pz + dz + 0.5, maxDist: 14 };
              break;
            }
          }
        }
      }
      if (sculkPos) {
        sound.playSculkClick(sculkPos);
        this.sculkCooldown = 2.6;
      }
    }

    this.ambienceTimer -= dt;
    if (this.ambienceTimer <= 0) {
      this.ambienceTimer = 14 + Math.random() * 12;
      if (underwater) sound.playAmbience('underwater');
      else if (this.world.dimension === 'nether') sound.playAmbience('nether');
      else {
        const px = Math.floor(p.x), py = Math.floor(p.y), pz = Math.floor(p.z);
        let campPos: { x: number; y: number; z: number; maxDist: number } | null = null;
        let hivePos: { x: number; y: number; z: number; maxDist: number } | null = null;
        for (let dy = -2; dy <= 3 && !(campPos && hivePos); dy++) {
          for (let dz = -5; dz <= 5 && !(campPos && hivePos); dz++) {
            for (let dx = -5; dx <= 5; dx++) {
              const nb = this.world.get(px + dx, py + dy, pz + dz);
              if (nb === ItemId.Campfire && !campPos) {
                campPos = { x: px + dx + 0.5, y: py + dy + 0.5, z: pz + dz + 0.5, maxDist: 10 };
              } else if (nb === ItemId.Beehive && !hivePos) {
                hivePos = { x: px + dx + 0.5, y: py + dy + 0.5, z: pz + dz + 0.5, maxDist: 10 };
              }
            }
          }
        }
        if (campPos) sound.playAmbience('campfire', campPos);
        else if (hivePos) sound.playAmbience('beehive', hivePos);
        else if (p.y < 14) sound.playAmbience('cave');
      }
    }

    const heldId = this.hotbar[this.selectedSlot]?.id || ItemId.Air;
    const isLightItem =
      heldId === ItemId.Torch ||
      heldId === ItemId.SoulTorch ||
      heldId === ItemId.EndRod ||
      heldId === ItemId.CopperBulbOn ||
      heldId === ItemId.LavaBucket ||
      heldId === ItemId.Lantern ||
      heldId === ItemId.SoulLantern ||
      heldId === ItemId.SeaLantern ||
      heldId === ItemId.Shroomlight ||
      heldId === ItemId.Candle ||
      heldId === ItemId.AmethystCluster ||
      heldId === ItemId.Beacon;
    if (isLightItem && (R || this.flatModeActive)) {
      if (R) this.getHandAnchor(R).getWorldPosition(this._v1);
      else this.camera.getWorldPosition(this._v1);
      this.handTorchLight.position.copy(this._v1);
      this.handTorchLight.intensity = 1.45 + Math.sin(this.elapsed * 16) * 0.16;
    } else {
      this.handTorchLight.intensity = 0;
    }

    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    this.bowCooldown = Math.max(0, this.bowCooldown - dt);
    this.boardPokeCooldown = Math.max(0, this.boardPokeCooldown - dt);
    interactAction();

    // Crop Growth & End Crystal Dragon Healing
    this.cropTimer -= dt;
    if (this.cropTimer <= 0) {
      this.cropTimer = 3.0;
      this.tickNearbyCropsAndCrystals();
    }

    for (const [k, entry] of this.blockDamage) {
      if (this.elapsed - entry.lastHit > 8) {
        this.blockDamage.delete(k);
        if (this.activeCrackKey === k) {
          this.activeCrackKey = '';
          this.crackBox.visible = false;
        }
      }
    }

    this.heldVR.update(dt, this.elapsed, false);
    this.heldVRLeft.update(dt, this.elapsed, false);

    if (!this.activeWorldSettings.mobSpawning && this.mobs.mobs.length > 0) {
      this.mobs.clear();
    }
    this.mobs.update(
      dt,
      this.world,
      p,
      isNight,
      dayFactor,
      this.mode === 'creative' || !this.activeWorldSettings.mobSpawning ? 'peaceful' : this.difficulty,
      (dmg) => {
        if (this.mode === 'survival') this.applyPlayerDamage(dmg);
      },
      (itemId, count) => {
        if (this.addItem(itemId, count)) {
          sound.playPickup();
          this.buzz(L, 0.35, 35);
          this.toastText = `+${count} ${ITEMS[itemId]?.name || 'Item'}`;
          this.toastTimer = 2.0;
          this.wristHudDirty = true;
          this.flatHudDirty = true;
          if (this.craftBoardOpen) this.drawCraftBoard();
        }
      },
      (ex, ey, ez, radius) => this.handleExplosion(ex, ey, ez, radius),
      (px, py, pz) => {
        this.rig.position.set(px, py, pz);
        this.vy = 0;
        sound.playTeleport();
        this.buzz(R, 0.8, 70);
        if (this.mode === 'survival') this.applyPlayerDamage(2);
      },
      (mob, xpGain) => {
        this.onMobKilled(mob, xpGain);
      },
      (caughtId) => {
        if (this.addItem(caughtId, 1)) {
          sound.playPickup();
          this.buzz(R, 0.6, 50);
          this.toastText = `Caught ${ITEMS[caughtId]?.name || 'Fish'}!`;
          this.toastTimer = 2.4;
          this.wristHudDirty = true;
          this.flatHudDirty = true;
          if (this.craftBoardOpen) this.drawCraftBoard();
        }
      },
      (bx, by, bz) => {
        if (this.world.get(bx, by, bz) === ItemId.TargetBlock) {
          sound.playNote(12, 0, { x: bx + 0.5, y: by + 0.5, z: bz + 0.5, maxDist: 20 });
          this.buzz(R, 0.75, 55);
          this.toastText = 'Bullseye! Target Hit!';
          this.toastTimer = 2.0;
          this.wristHudDirty = true;
          this.flatHudDirty = true;
        }
      },
      (wx, wy, wz, fromPlayer) => this.handleWindBurst(wx, wy, wz, fromPlayer)
    );

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      d.vy -= 14 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += dt * 5;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        this.debris.splice(i, 1);
      }
    }

    if (this.mode === 'survival') {
      const prevHungerInt = Math.ceil(this.hunger);
      const regenRate = this.difficulty === 'peaceful' ? 0.85 : 0.35;
      if (this.difficulty === 'peaceful' && this.hunger < this.maxHunger) {
        this.hunger = Math.min(this.maxHunger, this.hunger + 0.5 * dt);
      }
      if (this.activeWorldSettings.naturalRegen && (this.hunger >= 17 || this.difficulty === 'peaceful') && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + regenRate * dt);
        if (this.difficulty !== 'peaceful') {
          this.hunger = Math.max(0, this.hunger - 0.45 * regenRate * dt);
        }
        this.wristHudDirty = true;
      }
      if (this.difficulty !== 'peaceful') {
        let drain = 0.006 * dt;
        if (feetInWater && horizSpeed > 0.3) drain += 0.09 * dt;
        else if (horizSpeed > 0.3) drain += 0.075 * dt;
        this.hunger = Math.max(0, this.hunger - drain);
      }
      if (underwater && this.difficulty !== 'peaceful') {
        this.underwaterTimer += dt;
        if (this.underwaterTimer >= 12) {
          this.underwaterTimer = 10.5;
          this.applyPlayerDamage(1, 'drown');
        }
      } else {
        this.underwaterTimer = 0;
      }
      if (this.hunger <= 0 && this.difficulty !== 'peaceful') {
        this.starveTimer += dt;
        if (this.starveTimer >= 3.8) {
          this.starveTimer = 0;
          const minHp = this.difficulty === 'easy' ? 10 : this.difficulty === 'normal' ? 1 : 0;
          if (this.hp > minHp) {
            this.hp = Math.max(minHp, this.hp - 1);
            sound.playPlayerHurt('generic');
            this.wristHudDirty = true;
            if (this.hp <= 0) this.respawnInVR();
          }
        }
      } else {
        this.starveTimer = 0;
      }
      if (Math.ceil(this.hunger) !== prevHungerInt) {
        this.wristHudDirty = true;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = '';
        this.wristHudDirty = true;
      }
    }

    this.world.stream(p.x, p.z, 2, 6);

    if (!this.flatModeActive) {
      this.wristTimer -= dt;
      if (this.wristHudDirty || this.wristTimer <= 0) {
        this.wristHudDirty = false;
        this.wristTimer = 0.6;
        this.drawWristHud(isNight);
      }
    }

    this.saveTimer -= dt;
    if (this.saveTimer <= 0) {
      this.saveTimer = 8;
      this.saveCurrentWorld();
    }
  }

  private tickNearbyCropsAndCrystals() {
    const px = Math.floor(this.rig.position.x);
    const py = Math.floor(this.rig.position.y);
    const pz = Math.floor(this.rig.position.z);

    if (this.world.dimension === 'overworld') {
      for (let i = 0; i < 6; i++) {
        const tx = px + Math.floor((Math.random() - 0.5) * 24);
        const tz = pz + Math.floor((Math.random() - 0.5) * 24);
        for (let ty = Math.max(1, py - 4); ty <= Math.min(H - 2, py + 6); ty++) {
          const b = this.world.get(tx, ty, tz);
          if (b === ItemId.WheatCrop1) {
            this.world.set(tx, ty, tz, ItemId.WheatCrop2);
            break;
          } else if (b === ItemId.WheatCrop2) {
            this.world.set(tx, ty, tz, ItemId.WheatCrop3);
            break;
          }
        }
      }
    }

    if (this.mode === 'survival' && this.hp < this.maxHp) {
      let nearBeacon = false;
      for (let dy = -3; dy <= 4 && !nearBeacon; dy++) {
        for (let dz = -5; dz <= 5 && !nearBeacon; dz++) {
          for (let dx = -5; dx <= 5; dx++) {
            if (this.world.get(px + dx, py + dy, pz + dz) === ItemId.Beacon) {
              nearBeacon = true;
              break;
            }
          }
        }
      }
      if (nearBeacon) {
        this.hp = Math.min(this.maxHp, this.hp + 2);
        this.wristHudDirty = true;
      }
    }

    if (this.world.dimension === 'end') {
      const dragon = this.mobs.mobs.find((m) => m.type === 'dragon');
      if (dragon && dragon.hp < dragon.maxHp) {
        let crystalsLeft = 0;
        for (const c of this.world.chunks.values()) {
          for (let i = 0; i < c.data.length; i++) {
            if (c.data[i] === ItemId.EndCrystalBlock) {
              crystalsLeft++;
              break;
            }
          }
          if (crystalsLeft > 0) break;
        }
        if (crystalsLeft > 0) {
          dragon.hp = Math.min(dragon.maxHp, dragon.hp + 4);
        }
      }
    }
  }

  private spawnDragonIfNeeded() {
    if (this.world.dimension !== 'end' || this.dragonDefeated) return;
    if (!this.mobs.mobs.some((m) => m.type === 'dragon')) {
      this.mobs.spawnMob('dragon', 0, 30, 0);
    }
  }

  private onMobKilled(mob: MobEntity, xpGain: number) {
    this.xp += xpGain;
    const mobPos = { x: mob.x, y: mob.y, z: mob.z, maxDist: 48 };
    if (mob.type === 'wither') {
      sound.playDragonRoar(mobPos);
      this.toastText = 'WITHER DEFEATED! Nether Star Dropped!';
      this.toastTimer = 4.2;
      this.saveCurrentWorld(true);
    } else if (mob.type === 'warden') {
      sound.playWardenSonicBoom(mobPos);
      this.toastText = 'WARDEN DEFEATED! Echo Shards & Diamond Dropped!';
      this.toastTimer = 4.2;
      this.saveCurrentWorld(true);
    } else if (mob.type === 'dragon') {
      this.dragonDefeated = true;
      sound.playDragonRoar(mobPos);
      this.toastText = 'ENDER DRAGON DEFEATED! Return Portal Opened';
      this.toastTimer = 5.0;
      // Light return End Portal inside central bedrock fountain
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          this.world.set(dx, 20, dz, ItemId.EndPortal);
        }
      }
      this.world.set(0, 24, 0, ItemId.DragonEgg);
      this.saveCurrentWorld(true);
    }
    this.wristHudDirty = true;
  }

  private toggleNetherDimension() {
    const nextDim = this.world.dimension === 'nether' ? 'overworld' : 'nether';
    this.world.setDimension(nextDim);
    this.mobs.clear();
    const sx = nextDim === 'nether' ? 8.5 : this.world.noise.spawnX + 0.5;
    const sz = nextDim === 'nether' ? 8.5 : this.world.noise.spawnZ + 0.5;
    this.world.warmSpawn(sx, sz, 4);
    const sy = nextDim === 'nether' ? 15.2 : this.world.surfaceHeight(sx, sz) + 0.1;
    this.rig.position.set(sx, sy, sz);
    this.vy = 0;

    // Ensure arrival portal frame exists cleanly
    const py = Math.floor(sy);
    const px = Math.floor(sx);
    const pz = Math.floor(sz) - 3;
    for (let dy = 0; dy <= 3; dy++) {
      this.world.set(px - 2, py + dy, pz, ItemId.Obsidian);
      this.world.set(px + 1, py + dy, pz, ItemId.Obsidian);
    }
    this.world.set(px - 1, py + 3, pz, ItemId.Obsidian);
    this.world.set(px, py + 3, pz, ItemId.Obsidian);
    this.world.set(px - 1, py, pz, ItemId.NetherPortal);
    this.world.set(px, py, pz, ItemId.NetherPortal);
    this.world.set(px - 1, py + 1, pz, ItemId.NetherPortal);
    this.world.set(px, py + 1, pz, ItemId.NetherPortal);
    this.world.set(px - 1, py + 2, pz, ItemId.NetherPortal);
    this.world.set(px, py + 2, pz, ItemId.NetherPortal);

    sound.playPortal(false);
    sound.setMusicContext(nextDim, this.screen, this.mode);
    this.buzz(this.ctr.left, 0.9, 140);
    this.buzz(this.ctr.right, 0.9, 140);
    this.toastText = nextDim === 'nether' ? 'Entered The Nether' : 'Returned to Overworld';
    this.toastTimer = 3.0;
    this.wristHudDirty = true;
    this.saveCurrentWorld(true);
  }

  private toggleEndDimension() {
    const nextDim = this.world.dimension === 'end' ? 'overworld' : 'end';
    this.world.setDimension(nextDim);
    this.mobs.clear();
    if (nextDim === 'end') {
      this.world.warmSpawn(0, 12, 4);
      // Obsidian spawn platform
      for (let dz = 10; dz <= 14; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          this.world.set(dx, 20, dz, ItemId.Obsidian);
          for (let dy = 1; dy <= 3; dy++) this.world.set(dx, 20 + dy, dz, ItemId.Air);
        }
      }
      this.rig.position.set(0.5, 21.1, 12.5);
      this.vy = 0;
      this.spawnDragonIfNeeded();
      this.toastText = this.dragonDefeated ? 'Entered The End' : 'THE END · Break Crystals & Slay Ender Dragon!';
    } else {
      const sx = this.world.noise.spawnX + 0.5;
      const sz = this.world.noise.spawnZ + 0.5;
      this.world.warmSpawn(sx, sz, 4);
      const sy = this.world.surfaceHeight(sx, sz) + 0.1;
      this.rig.position.set(sx, sy, sz);
      this.vy = 0;
      this.toastText = 'Returned to Overworld!';
    }
    sound.playPortal(true);
    sound.setMusicContext(nextDim, this.screen, this.mode);
    this.buzz(this.ctr.left, 0.9, 140);
    this.buzz(this.ctr.right, 0.9, 140);
    this.toastTimer = 3.5;
    this.wristHudDirty = true;
    this.saveCurrentWorld(true);
  }

  private handleExplosion(ex: number, ey: number, ez: number, radius: number) {
    sound.playExplosion({ x: ex, y: ey, z: ez, maxDist: 36 });
    this.buzz(this.ctr.left, 1.0, 220);
    this.buzz(this.ctr.right, 1.0, 220);

    const r = Math.ceil(radius);
    for (let dy = -r; dy <= r; dy++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy + dz * dz > radius * radius) continue;
          const bx = Math.floor(ex + dx);
          const by = Math.floor(ey + dy);
          const bz = Math.floor(ez + dz);
          if (by < 1 || by >= H) continue;
          const id = this.world.get(bx, by, bz);
          if (!id || id === ItemId.Bedrock || id === ItemId.Obsidian || id === ItemId.Water || id === ItemId.Lava) continue;
          if (id === ItemId.TNT) {
            this.world.set(bx, by, bz, ItemId.Air);
            this.mobs.spawnPrimedTNT(bx, by, bz);
            continue;
          }
          const def = ITEMS[id];
          this.world.set(bx, by, bz, ItemId.Air);
          if (this.mode === 'survival' && def && Math.random() < 0.42) {
            const dropId = def.drop !== undefined ? def.drop : id;
            if (dropId !== ItemId.Air) this.mobs.spawnDrop(dropId, 1, bx + 0.5, by + 0.5, bz + 0.5);
          }
        }
      }
    }

    const tex = this.atlas.tileTexture(4);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(this.debrisGeo, new THREE.MeshBasicMaterial({ map: tex }));
      m.position.set(ex, ey, ez);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 9,
        vy: 3 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 9,
        life: 0.75,
      });
    }

    for (const m of this.mobs.mobs) {
      const d = Math.hypot(m.x - ex, m.y - ey, m.z - ez);
      if (d < radius * 1.6) {
        const killed = this.mobs.damageMob(m, Math.ceil((1 - d / (radius * 1.6)) * 18), ex, ez);
        if (killed) this.onMobKilled(m, 5);
      }
    }

    const pd = Math.hypot(this.rig.position.x - ex, this.rig.position.y + 0.8 - ey, this.rig.position.z - ez);
    if (this.mode === 'survival' && pd < radius * 1.6) {
      const dmg = Math.max(1, Math.ceil((1 - pd / (radius * 1.6)) * 14));
      this.applyPlayerDamage(dmg);
      this.vy = 5.5;
    }
  }

  private getToolHitboxWorld(controller: THREE.Group, isRight: boolean, outPoints: THREE.Vector3[]): boolean {
    outPoints.length = 0;
    const heldId = isRight ? this.hotbar[this.selectedSlot]?.id || ItemId.Air : ItemId.Air;
    const isPick =
      (heldId >= ItemId.WoodPick && heldId <= ItemId.DiamondPick) || heldId === ItemId.GoldPick || heldId === ItemId.NetheritePick;
    const isSword =
      (heldId >= ItemId.WoodSword && heldId <= ItemId.DiamondSword) ||
      heldId === ItemId.GoldSword ||
      heldId === ItemId.NetheriteSword ||
      heldId === ItemId.Trident;
    const isAxe =
      (heldId >= ItemId.WoodAxe && heldId <= ItemId.DiamondAxe) || heldId === ItemId.GoldAxe || heldId === ItemId.NetheriteAxe;
    const isShovel =
      (heldId >= ItemId.WoodShovel && heldId <= ItemId.DiamondShovel) ||
      heldId === ItemId.GoldShovel ||
      heldId === ItemId.NetheriteShovel;
    const isHoe = (heldId >= ItemId.WoodHoe && heldId <= ItemId.DiamondHoe) || heldId === ItemId.NetheriteHoe;

    if (isPick || isHoe) {
      this.heldVR.group.updateMatrixWorld(true);
      outPoints.push(
        new THREE.Vector3(0, 0.32, -0.12).applyMatrix4(this.heldVR.group.matrixWorld),
        new THREE.Vector3(0, 0.26, -0.20).applyMatrix4(this.heldVR.group.matrixWorld),
        new THREE.Vector3(0, 0.26, -0.04).applyMatrix4(this.heldVR.group.matrixWorld)
      );
      return true;
    }
    if (isSword || isAxe || isShovel) {
      this.heldVR.group.updateMatrixWorld(true);
      outPoints.push(
        new THREE.Vector3(0, 0.36, -0.14).applyMatrix4(this.heldVR.group.matrixWorld),
        new THREE.Vector3(0, 0.22, -0.09).applyMatrix4(this.heldVR.group.matrixWorld)
      );
      return true;
    }

    if (controller.userData.isHandTracking) {
      const xrHandSpace = controller.userData.xrHandSpace as
        | (THREE.Group & { joints?: Partial<Record<XRHandJoint, THREE.Group>> })
        | undefined;
      const joints = xrHandSpace?.joints;
      if (joints) {
        const hitJoints: XRHandJoint[] = [
          'middle-finger-metacarpal',
          'index-finger-phalanx-proximal',
          'middle-finger-phalanx-proximal',
          'index-finger-tip',
          'middle-finger-tip',
        ];
        for (const jn of hitJoints) {
          const jObj = joints[jn];
          if (jObj && jObj.position.lengthSq() > 0.0001) {
            outPoints.push(jObj.getWorldPosition(new THREE.Vector3()));
          }
        }
        if (outPoints.length > 0) return false;
      }
    }

    const anchor = this.getHandAnchor(controller);
    anchor.updateMatrixWorld(true);
    // Bare voxel fist strictly inside knuckles/palm mesh bounds (invisible, no oversized reach)
    outPoints.push(
      new THREE.Vector3(0, -0.008, -0.042).applyMatrix4(anchor.matrixWorld),
      new THREE.Vector3(0, 0, 0.008).applyMatrix4(anchor.matrixWorld)
    );
    return false;
  }

  private findBoardButton(px: number, py: number): BoardButton | null {
    for (let i = this.boardButtons.length - 1; i >= 0; i--) {
      const b = this.boardButtons[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
    }
    return null;
  }

  private handlePlayingVRHands() {
    const R = this.ctr.right;
    const L = this.ctr.left;
    if (!R) return;

    R.getWorldPosition(this._origin);
    this._dir.set(0, 0, -1).applyQuaternion(R.getWorldQuaternion(this._quat));

    const triggerEdge = this.btnEdge(R, 0);
    const gripEdge = this.btnEdge(R, 1);

    // 1. Check 3D UI Raycasts & Physical Hand Pokes (Craft/Smelt/Chest/Enchant/Gear Board & Left Wrist HUD)
    this._raycaster.set(this._origin, this._dir);
    this._raycaster.far = 1.8;

    if (this.craftBoardOpen && L) {
      let nextHover: string | null = null;
      let clickedAction: (() => void) | null = null;
      let laserPoint: THREE.Vector3 | null = null;

      const hits = this._raycaster.intersectObject(this.craftBoardMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        laserPoint = hits[0].point;
        const px = hits[0].uv.x * BOARD_W;
        const py = (1 - hits[0].uv.y) * BOARD_H;
        const btn = this.findBoardButton(px, py);
        if (btn) {
          nextHover = btn.id;
          if (triggerEdge) clickedAction = btn.onClick;
        }
      }

      // Direct physical fingertip poke on Craft Board
      this.craftBoardMesh.updateMatrixWorld();
      this._invBoard.copy(this.craftBoardMesh.matrixWorld).invert();
      const tipWorld = this.getPointerTipWorld(R, new THREE.Vector3());
      this._localTip.copy(tipWorld).applyMatrix4(this._invBoard);
      if (
        Math.abs(this._localTip.x) <= 0.29 &&
        Math.abs(this._localTip.y) <= 0.228 &&
        this._localTip.z >= -0.035 &&
        this._localTip.z <= 0.055
      ) {
        const px = ((this._localTip.x + 0.29) / 0.58) * BOARD_W;
        const py = ((0.228 - this._localTip.y) / 0.456) * BOARD_H;
        const btn = this.findBoardButton(px, py);
        if (btn) {
          nextHover = btn.id;
          if (this._localTip.z <= 0.025 && this.boardPokeCooldown <= 0) {
            clickedAction = btn.onClick;
            this.boardPokeCooldown = 0.24;
          }
        }
      }

      if (nextHover !== this.boardHoverId) {
        this.boardHoverId = nextHover;
        if (nextHover) sound.playHover();
        this.drawCraftBoard();
      }

      if (clickedAction) {
        sound.playClick();
        this.buzz(R, 0.5, 35);
        clickedAction();
        this.drawCraftBoard();
      }

      if (laserPoint) {
        this.placeGhost.visible = false;
        this.laserDot.visible = true;
        this.laserDot.position.copy(laserPoint);
        this.vrLaser.visible = true;
        return;
      }
    }

    if (L) {
      // Direct physical fingertip touch on Left Wrist HUD
      this.wristHudMesh.updateMatrixWorld();
      this._invWrist.copy(this.wristHudMesh.matrixWorld).invert();
      const rTip = this.getPointerTipWorld(R, this._h0);
      this._localTip.copy(rTip).applyMatrix4(this._invWrist);
      if (
        Math.abs(this._localTip.x) <= 0.125 &&
        Math.abs(this._localTip.y) <= 0.059 &&
        this._localTip.z >= -0.025 &&
        this._localTip.z <= 0.032 &&
        this.boardPokeCooldown <= 0
      ) {
        const u = (this._localTip.x + 0.125) / 0.25;
        const v = (this._localTip.y + 0.059) / 0.118;
        this.boardPokeCooldown = 0.28;
        if (v > 0.58 && u >= 0.52 && u < 0.76) {
          this.openPauseMenu();
        } else if (v > 0.58 && u >= 0.76) {
          if (this.craftBoardOpen) this.closeCraftBoard(true);
          else this.openCraftBoard('craft', 2);
          this.buzz(R, 0.4, 30);
          sound.playClick();
        } else if (v <= 0.55) {
          const slotIdx = Math.max(0, Math.min(8, Math.floor(u * 9)));
          this.selectSlot(slotIdx);
          this.buzz(R, 0.4, 30);
          sound.playClick();
        }
        return;
      }

      const wristHits = this._raycaster.intersectObject(this.wristHudMesh, false);
      if (wristHits.length > 0 && wristHits[0].uv) {
        this.placeGhost.visible = false;
        this.laserDot.visible = true;
        this.laserDot.position.copy(wristHits[0].point);
        this.vrLaser.visible = true;
        if (triggerEdge) {
          const uv = wristHits[0].uv;
          if (uv.y > 0.58 && uv.x >= 0.52 && uv.x < 0.76) {
            this.openPauseMenu();
          } else if (uv.y > 0.58 && uv.x >= 0.76) {
            if (this.craftBoardOpen) this.closeCraftBoard(true);
            else this.openCraftBoard('craft', 2);
            this.buzz(R, 0.4, 30);
            sound.playClick();
          } else if (uv.y <= 0.55) {
            const slotIdx = Math.max(0, Math.min(8, Math.floor(uv.x * 9)));
            this.selectSlot(slotIdx);
            this.buzz(R, 0.4, 30);
            sound.playClick();
          }
        }
        return;
      }
    }

    this.laserDot.visible = false;
    if (this.boardHoverId !== null) {
      this.boardHoverId = null;
      if (this.craftBoardOpen) this.drawCraftBoard();
    }

    // 2. Short-Reach Placement / Special Minecraft Item & Block Interactions
    const slot = this.hotbar[this.selectedSlot];
    const heldId = slot?.id || ItemId.Air;
    const heldDef = ITEMS[heldId];

    const rTrigDown = this.btnDown(R, 0);
    const prevRTrig = this.prevRTrigDown;
    this.prevRTrigDown = rTrigDown;

    // 2-Handed Bow Nocking & Draw Mechanics (with single-hand trigger fallback)
    if (heldId === ItemId.Bow) {
      const offhandArrows = this.armorSlots[4]?.id === ItemId.Arrow ? this.armorSlots[4].count : 0;
      const hasArrows = this.mode === 'creative' || offhandArrows > 0 || this.countItem(ItemId.Arrow) > 0;
      const lPullHeld = L ? this.btnDown(L, 0) || this.btnDown(L, 1) : false;

      if (L && lPullHeld && hasArrows && this.bowCooldown <= 0) {
        this.getHandAnchor(R).getWorldPosition(this._bowPos);
        this.getHandAnchor(L).getWorldPosition(this._handLPos);
        const handDist = this._handLPos.distanceTo(this._bowPos);

        if (!this.bowDrawing && handDist < 0.40) {
          this.bowDrawing = true;
          this.bowNocked = true;
          this.bowHapticStep = 0;
          this.syncOffhandVisual();
          this.buzz(L, 0.4, 25);
          sound.playClick();
        }

        if (this.bowDrawing) {
          this.bowDrawAmount = THREE.MathUtils.clamp((handDist - 0.08) / 0.42, 0.08, 1.0);
          this.heldVR.setBowDraw(this.bowDrawAmount, true);
          const step = Math.floor(this.bowDrawAmount * 4);
          if (step > this.bowHapticStep) {
            this.bowHapticStep = step;
            this.buzz(R, 0.25, 14);
          }
          if (handDist > 0.08) {
            this._dir.copy(this._bowPos).sub(this._handLPos).normalize();
            this._origin.copy(this._bowPos);
          }
          return;
        }
      }

      // Release from 2-Handed Draw
      if (this.bowDrawing && (!L || !lPullHeld)) {
        const pull = Math.max(0.25, this.bowDrawAmount);
        if (this.mode === 'survival') {
          if (offhandArrows > 0) {
            this.armorSlots[4].count--;
            if (this.armorSlots[4].count <= 0) this.armorSlots[4] = { id: ItemId.Air, count: 0 };
          } else {
            this.consumeItem(ItemId.Arrow, 1);
          }
          this.wristHudDirty = true;
          if (this.craftBoardOpen) this.drawCraftBoard();
        }
        this.getHandAnchor(R).getWorldPosition(this._bowPos);
        if (L) {
          this.getHandAnchor(L).getWorldPosition(this._handLPos);
          if (this._handLPos.distanceTo(this._bowPos) > 0.08) {
            this._dir.copy(this._bowPos).sub(this._handLPos).normalize();
          }
        }
        this.bowCooldown = 0.28;
        const speed = 11 + pull * 22;
        const baseDmg = slot?.enchant ? 13 : 9;
        const arrowDmg = Math.max(3, Math.round((baseDmg * (0.4 + pull * 0.8)) * (this.strengthTimer > 0 ? 1.5 : 1)));
        this.mobs.spawnArrow(this._bowPos, this._dir, speed, true, arrowDmg);
        sound.playBowShoot('bow');
        this.buzz(R, 0.75, 45);
        this.buzz(L, 0.5, 30);

        this.bowDrawing = false;
        this.bowNocked = false;
        this.bowDrawAmount = 0;
        this.heldVR.setBowDraw(0, false);
        this.syncOffhandVisual();
        return;
      }

      // Fallback single-hand Right Trigger draw & release
      if (rTrigDown && this.bowCooldown <= 0) {
        if (!hasArrows) {
          if (triggerEdge) {
            this.toastText = 'Equip Arrows in 2nd Hand (GEAR) or Inventory to shoot Bow!';
            this.toastTimer = 2.0;
            this.wristHudDirty = true;
          }
          return;
        }
        this.bowNocked = true;
        this.bowDrawAmount = Math.min(1, this.bowDrawAmount + 0.028);
        this.heldVR.setBowDraw(this.bowDrawAmount, true);
        this.syncOffhandVisual();
        return;
      } else if (prevRTrig && !rTrigDown && this.bowDrawAmount > 0 && hasArrows) {
        const pull = Math.max(0.35, this.bowDrawAmount);
        if (this.mode === 'survival') {
          if (offhandArrows > 0) {
            this.armorSlots[4].count--;
            if (this.armorSlots[4].count <= 0) this.armorSlots[4] = { id: ItemId.Air, count: 0 };
          } else {
            this.consumeItem(ItemId.Arrow, 1);
          }
          this.wristHudDirty = true;
          if (this.craftBoardOpen) this.drawCraftBoard();
        }
        this.bowCooldown = 0.28;
        const speed = 11 + pull * 22;
        const baseDmg = slot?.enchant ? 13 : 9;
        const arrowDmg = Math.max(3, Math.round((baseDmg * (0.4 + pull * 0.8)) * (this.strengthTimer > 0 ? 1.5 : 1)));
        this.mobs.spawnArrow(this._origin, this._dir, speed, true, arrowDmg);
        sound.playBowShoot('bow');
        this.buzz(R, 0.7, 45);
        this.bowNocked = false;
        this.bowDrawAmount = 0;
        this.heldVR.setBowDraw(0, false);
        this.syncOffhandVisual();
        return;
      }
    } else if (this.bowDrawing || this.bowNocked || this.bowDrawAmount > 0) {
      this.bowDrawing = false;
      this.bowNocked = false;
      this.bowDrawAmount = 0;
      this.heldVR.setBowDraw(0, false);
      this.syncOffhandVisual();
    }

    // Crossbow firing with Right Trigger!
    if (heldId === ItemId.Crossbow && triggerEdge && this.bowCooldown <= 0) {
      const offhandArrows = this.armorSlots[4]?.id === ItemId.Arrow ? this.armorSlots[4].count : 0;
      if (this.mode === 'creative' || offhandArrows > 0 || this.countItem(ItemId.Arrow) > 0) {
        if (this.mode === 'survival') {
          if (offhandArrows > 0) {
            this.armorSlots[4].count--;
            if (this.armorSlots[4].count <= 0) this.armorSlots[4] = { id: ItemId.Air, count: 0 };
            this.syncOffhandVisual();
          } else {
            this.consumeItem(ItemId.Arrow, 1);
          }
          this.wristHudDirty = true;
        }
        this.bowCooldown = 0.45;
        const baseDmg = slot?.enchant ? 15 : 11;
        const arrowDmg = baseDmg * (this.strengthTimer > 0 ? 1.5 : 1);
        this.mobs.spawnArrow(this._origin, this._dir, 28, true, arrowDmg);
        sound.playBowShoot('crossbow');
        this.buzz(R, 0.7, 45);
      } else {
        this.toastText = 'Need Arrows to shoot Crossbow';
        this.toastTimer = 1.6;
        this.wristHudDirty = true;
      }
      return;
    }

    // Trident throw with Right Trigger
    if (heldId === ItemId.Trident && triggerEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.55;
      const dmg = (slot?.enchant ? 18 : 14) * (this.strengthTimer > 0 ? 1.5 : 1);
      this.mobs.spawnArrow(this._origin, this._dir, 25, true, dmg, true);
      sound.playBowShoot('trident');
      this.heldVR.triggerSwing();
      this.buzz(R, 0.75, 50);
      return;
    }

    // Fire Charge blast with Right Trigger
    if (heldId === ItemId.FireCharge && triggerEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.35;
      this.mobs.spawnFireball(this._origin, this._dir, 16, 10, false, true);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.wristHudDirty = true;
      }
      sound.playFuse();
      this.buzz(R, 0.7, 50);
      return;
    }

    // Fishing Rod cast with Trigger or Grip
    if (heldId === ItemId.FishingRod && (triggerEdge || gripEdge) && this.bowCooldown <= 0) {
      this.bowCooldown = 0.6;
      this.mobs.spawnBobber(this._origin, this._dir);
      sound.playSwing();
      this.buzz(R, 0.4, 30);
      return;
    }

    if (heldId === ItemId.WindCharge && triggerEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.35;
      this.mobs.spawnWindCharge(this._origin, this._dir, true, 19);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.wristHudDirty = true;
      }
      sound.playWindBurst();
      this.buzz(R, 0.7, 45);
      return;
    }

    if (heldId === ItemId.Snowball && triggerEdge && this.bowCooldown <= 0) {
      this.bowCooldown = 0.25;
      this.mobs.spawnSnowball(this._origin, this._dir, true, 19);
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.wristHudDirty = true;
      }
      sound.playSwing();
      this.buzz(R, 0.3, 25);
      return;
    }

    const aimHit = this.world.raycast(this._origin, this._dir, 3.2);
    const aimedBlockId = aimHit ? this.world.get(aimHit.hit[0], aimHit.hit[1], aimHit.hit[2]) : ItemId.Air;

    const nextPrompt = this.getAimPrompt(aimedBlockId, heldId);
    if (nextPrompt !== this.aimPrompt) {
      this.aimPrompt = nextPrompt;
      this.wristHudDirty = true;
    }

    const isInteractiveAim =
      Boolean(nextPrompt) ||
      heldDef?.placeable ||
      heldId === ItemId.FlintAndSteel ||
      heldId === ItemId.Bucket ||
      heldId === ItemId.WaterBucket ||
      heldId === ItemId.LavaBucket ||
      heldId === ItemId.EyeOfEnder ||
      heldId === ItemId.WheatSeeds ||
      heldId === ItemId.BoneMeal ||
      heldId === ItemId.FireworkRocket ||
      heldId === ItemId.Spyglass ||
      (heldDef?.hoeTier ?? 0) > 0 ||
      heldId === ItemId.Bow ||
      heldId === ItemId.Crossbow ||
      heldId === ItemId.Trident ||
      heldId === ItemId.FireCharge ||
      heldId === ItemId.WindCharge ||
      heldId === ItemId.Snowball ||
      heldId === ItemId.FishingRod;

    this.vrLaser.visible = Boolean(isInteractiveAim || this.craftBoardOpen);

    if (heldDef?.placeable && aimHit?.prev && !this.isInteractiveStation(aimedBlockId)) {
      this.placeGhost.visible = true;
      this.placeGhost.position.set(aimHit.prev[0] + 0.5, aimHit.prev[1] + 0.5, aimHit.prev[2] + 0.5);
    } else {
      this.placeGhost.visible = false;
    }

    // Trigger OR Grip opens Crafting Table / Furnace / Chest / Enchanting Table / Door / Lever / Bed directly!
    if ((gripEdge || (triggerEdge && this.isInteractiveStation(aimedBlockId))) && aimHit) {
      if (this.tryInteractBlock(aimedBlockId, aimHit.hit, heldId, R)) return;
    }

    if (gripEdge) {
      this.handleRightGripAction(heldId, aimHit, R);
    }

    // 3. PHYSICAL HAND & TOOL HITBOX MINING & COMBAT (Invisible, strictly hand/tool sized)
    const rPts: THREE.Vector3[] = [];
    const lPts: THREE.Vector3[] = [];
    const rIsTool = this.getToolHitboxWorld(R, true, rPts);

    const hands: { ctrl: THREE.Group; pts: THREE.Vector3[]; isRight: boolean; isTool: boolean }[] = [
      { ctrl: R, pts: rPts, isRight: true, isTool: rIsTool },
    ];
    if (L) {
      const lIsTool = this.getToolHitboxWorld(L, false, lPts);
      hands.push({ ctrl: L, pts: lPts, isRight: false, isTool: lIsTool });
    }

    const tightOffsets: [number, number, number][] = [
      [0, 0, 0],
      [0.024, 0, 0],
      [-0.024, 0, 0],
      [0, 0.018, 0],
      [0, -0.018, 0],
      [0, 0, 0.024],
      [0, 0, -0.024],
    ];

    for (const h of hands) {
      const spd = h.ctrl.userData.speed || 0;
      const minSpd = h.ctrl.userData.isHandTracking ? 0.62 : 0.85;
      if (spd < minSpd || h.ctrl.userData.strikeCooldown > 0) continue;

      if (this.armRunEnergy > 0.45 && h.ctrl.userData.inRunPose) {
        const palm = h.ctrl.userData.localPalmPos as THREE.Vector3;
        const dy = this._headLocal.y - palm.y;
        const horizDist = Math.hypot(palm.x - this._headLocal.x, palm.z - this._headLocal.z);
        if (dy > 0.5 && horizDist < 0.4 && spd < 1.65) continue;
      }

      let hitAnyBlock = false;
      for (const pt of h.pts) {
        for (const [ox, oy, oz] of tightOffsets) {
          const bx = Math.floor(pt.x + ox);
          const by = Math.floor(pt.y + oy);
          const bz = Math.floor(pt.z + oz);
          const b = this.world.get(bx, by, bz);
          if (b && b !== ItemId.Water && b !== ItemId.Lava) {
            this.strikeBlockPhysical([bx, by, bz], h.ctrl, h.isRight, spd);
            h.ctrl.userData.strikeCooldown = 0.2;
            hitAnyBlock = true;
            break;
          }
        }
        if (hitAnyBlock) break;
      }

      if (this.hitCooldown <= 0 && spd > 1.0) {
        for (const pt of h.pts) {
          for (const m of this.mobs.mobs) {
            const mobHitReach = m.radius + (h.isTool ? 0.35 : 0.22);
            const distMob = Math.hypot(m.x - pt.x, m.y + m.height * 0.5 - pt.y, m.z - pt.z);
            if (distMob < mobHitReach) {
              const dmg = this.computeMeleeDmg(h.isRight ? heldId : ItemId.Air, h.isRight ? slot : undefined, h.isRight);
              const killed = this.mobs.damageMob(m, dmg, this.rig.position.x, this.rig.position.z);
              if (killed) this.onMobKilled(m, m.type === 'dragon' || m.type === 'wither' || m.type === 'warden' ? 300 : 4);
              if (this.mode === 'survival' && this.difficulty !== 'peaceful') {
                this.hunger = Math.max(0, this.hunger - 0.08);
              }
              this.hitCooldown = 0.32;
              this.buzz(h.ctrl, 1.0, 90);
              if (h.isRight) this.heldVR.triggerSwing();
              break;
            }
          }
          if (this.hitCooldown > 0) break;
          if (this.inMultiplayerSession && this.activeWorldSettings.pvp) {
            for (const rp of this.remotePlayers.values()) {
              if (!rp.pose || rp.pose.dim !== this.world.dimension) continue;
              const reach = 0.52 + (h.isTool ? 0.35 : 0.2);
              const distPeer = Math.hypot(rp.pose.x - pt.x, rp.pose.y + 0.9 - pt.y, rp.pose.z - pt.z);
              if (distPeer < reach) {
                const baseDmg = h.isRight ? ITEMS[heldId]?.swordDamage ?? 2 : 2;
                const enchBonus = h.isRight && slot?.enchant ? 3 : 0;
                const strMul = this.strengthTimer > 0 ? 1.5 : 1.0;
                const dmg = Math.round((baseDmg + enchBonus) * strMul);
                this.mpClient.sendPlayerHit(rp.uid, dmg);
                sound.playHit();
                this.hitCooldown = 0.38;
                this.buzz(h.ctrl, 0.9, 80);
                if (h.isRight) this.heldVR.triggerSwing();
                break;
              }
            }
          }
          if (this.hitCooldown > 0) break;
        }
      }
    }
  }

  private isInteractiveStation(id: ItemId): boolean {
    return (
      id === ItemId.CraftingTable ||
      id === ItemId.SmithingTable ||
      id === ItemId.Furnace ||
      id === ItemId.BlastFurnace ||
      id === ItemId.Smoker ||
      id === ItemId.Chest ||
      id === ItemId.Barrel ||
      id === ItemId.ShulkerBox ||
      id === ItemId.EnderChest ||
      id === ItemId.EnchantingTable ||
      id === ItemId.Anvil ||
      id === ItemId.Grindstone ||
      id === ItemId.Composter ||
      id === ItemId.RespawnAnchor ||
      id === ItemId.Beacon ||
      id === ItemId.Bed ||
      id === ItemId.OakDoorClosed ||
      id === ItemId.OakDoorOpen ||
      id === ItemId.CopperDoorClosed ||
      id === ItemId.CopperDoorOpen ||
      id === ItemId.OakTrapdoorClosed ||
      id === ItemId.OakTrapdoorOpen ||
      id === ItemId.IronDoorClosed ||
      id === ItemId.IronDoorOpen ||
      id === ItemId.IronTrapdoorClosed ||
      id === ItemId.IronTrapdoorOpen ||
      id === ItemId.FenceGateClosed ||
      id === ItemId.FenceGateOpen ||
      id === ItemId.Bell ||
      id === ItemId.NoteBlock ||
      id === ItemId.LeverOff ||
      id === ItemId.LeverOn ||
      id === ItemId.CopperBulbOff ||
      id === ItemId.CopperBulbOn ||
      id === ItemId.RepeaterOff ||
      id === ItemId.RepeaterOn ||
      id === ItemId.Jukebox ||
      id === ItemId.SweetBerryBush
    );
  }

  private getAimPrompt(targetId: ItemId, heldId: ItemId): string {
    if (targetId === ItemId.CraftingTable) return 'Crafting Table [Trigger/Grip]';
    if (targetId === ItemId.SmithingTable) return 'Smithing Table [Trigger/Grip]';
    if (targetId === ItemId.Furnace) return 'Furnace [Trigger/Grip]';
    if (targetId === ItemId.BlastFurnace) return 'Blast Furnace [Trigger/Grip]';
    if (targetId === ItemId.Smoker) return 'Smoker [Trigger/Grip]';
    if (targetId === ItemId.Chest) return 'Chest [Trigger/Grip]';
    if (targetId === ItemId.Barrel) return 'Barrel [Trigger/Grip]';
    if (targetId === ItemId.ShulkerBox) return 'Shulker Box [Trigger/Grip]';
    if (targetId === ItemId.EnderChest) return 'Ender Chest [Trigger/Grip]';
    if (targetId === ItemId.EnchantingTable || targetId === ItemId.Anvil || targetId === ItemId.Grindstone) {
      return `${ITEMS[targetId]?.name} [Trigger/Grip]`;
    }
    if (targetId === ItemId.Composter) return 'Composter [Trigger/Grip]';
    if (targetId === ItemId.RespawnAnchor) return 'Respawn Anchor [Trigger/Grip]';
    if (targetId === ItemId.Beacon) return 'Beacon [Trigger/Grip]';
    if (targetId === ItemId.Bed) return 'Bed [Trigger/Grip to Sleep]';
    if (targetId === ItemId.OakDoorClosed || targetId === ItemId.OakDoorOpen || targetId === ItemId.IronDoorClosed || targetId === ItemId.IronDoorOpen || targetId === ItemId.CopperDoorClosed || targetId === ItemId.CopperDoorOpen) return 'Door [Trigger/Grip]';
    if (targetId === ItemId.OakTrapdoorClosed || targetId === ItemId.OakTrapdoorOpen || targetId === ItemId.IronTrapdoorClosed || targetId === ItemId.IronTrapdoorOpen) return 'Trapdoor [Trigger/Grip]';
    if (targetId === ItemId.FenceGateClosed || targetId === ItemId.FenceGateOpen) return 'Fence Gate [Trigger/Grip]';
    if (targetId === ItemId.Bell) return 'Village Bell [Trigger/Grip]';
    if (targetId === ItemId.NoteBlock) return 'Note Block [Trigger/Grip]';
    if (targetId === ItemId.Jukebox) return 'Jukebox [Trigger/Grip]';
    if (targetId === ItemId.SweetBerryBush) return 'Sweet Berries [Trigger/Grip to Pick]';
    if (targetId === ItemId.LeverOff || targetId === ItemId.LeverOn) return 'Lever [Trigger/Grip]';
    if (targetId === ItemId.CopperBulbOff || targetId === ItemId.CopperBulbOn) return 'Copper Bulb [Trigger/Grip]';
    if (targetId === ItemId.RepeaterOff || targetId === ItemId.RepeaterOn) return 'Repeater [Trigger/Grip]';
    if (targetId === ItemId.EndPortalFrame && heldId === ItemId.EyeOfEnder) return 'End Frame [Grip Eye of Ender]';
    if (targetId === ItemId.Farmland && heldId === ItemId.WheatSeeds) return 'Farmland [Grip to Plant]';
    return '';
  }

  private tryInteractBlock(targetId: ItemId, hit: [number, number, number], heldId: ItemId, controller?: THREE.Group): boolean {
    const [hx, hy, hz] = hit;
    if (targetId === ItemId.CraftingTable || targetId === ItemId.SmithingTable) {
      this.openCraftBoard('craft', 3);
      if (targetId === ItemId.SmithingTable) sound.playStationSound('smithing');
      else sound.playClick();
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.Furnace || targetId === ItemId.BlastFurnace || targetId === ItemId.Smoker) {
      this.openCraftBoard('smelt', 3);
      sound.playStationSound(targetId === ItemId.BlastFurnace ? 'blast' : targetId === ItemId.Smoker ? 'smoker' : 'furnace');
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.Chest || targetId === ItemId.Barrel || targetId === ItemId.ShulkerBox || targetId === ItemId.EnderChest) {
      this.openCraftBoard('chest', 3);
      sound.playDoor(
        targetId === ItemId.Barrel
          ? 'barrel'
          : targetId === ItemId.ShulkerBox
          ? 'shulker'
          : targetId === ItemId.EnderChest
          ? 'enderchest'
          : 'chest',
        true,
        { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 }
      );
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.EnchantingTable || targetId === ItemId.Anvil || targetId === ItemId.Grindstone) {
      this.openCraftBoard('enchant', 3);
      if (targetId === ItemId.Anvil) sound.playAnvil();
      else if (targetId === ItemId.Grindstone) sound.playStationSound('grindstone');
      else sound.playEnchant();
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.Composter) {
      const compostable =
        heldId === ItemId.Wheat ||
        heldId === ItemId.WheatSeeds ||
        heldId === ItemId.Leaves ||
        heldId === ItemId.AzaleaLeaves ||
        heldId === ItemId.Apple ||
        heldId === ItemId.Carrot ||
        heldId === ItemId.Potato ||
        heldId === ItemId.SweetBerries ||
        heldId === ItemId.MelonSlice ||
        heldId === ItemId.TallGrass;
      if (compostable && this.hotbar[this.selectedSlot]) {
        if (this.mode === 'survival') {
          this.hotbar[this.selectedSlot].count--;
          if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
          this.syncHeldVisual();
        }
        const ready = Math.random() < 0.55;
        if (ready) {
          this.addItem(ItemId.BoneMeal, 1);
          this.toastText = 'Composter produced Bone Meal!';
        } else {
          this.toastText = 'Composted organic matter';
        }
        sound.playComposter(ready);
      } else {
        sound.playComposter(false);
        this.toastText = 'Composter · Use crops or leaves';
      }
      this.toastTimer = 1.8;
      this.wristHudDirty = true;
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.RespawnAnchor) {
      this.respawnPos = { x: hx + 0.5, y: hy + 1.1, z: hz + 0.5 };
      if (heldId === ItemId.Glowstone && this.mode === 'survival' && this.hotbar[this.selectedSlot]) {
        this.hotbar[this.selectedSlot].count--;
        if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
        this.syncHeldVisual();
        sound.playStationSound('respawn_charge');
      } else {
        sound.playStationSound('respawn_set');
      }
      this.toastText = 'Respawn Anchor Set!';
      this.toastTimer = 2.4;
      this.wristHudDirty = true;
      this.buzz(controller, 0.65, 50);
      return true;
    }
    if (targetId === ItemId.Beacon) {
      sound.playBeaconActivate();
      this.swiftnessTimer = Math.max(this.swiftnessTimer, 60);
      this.strengthTimer = Math.max(this.strengthTimer, 60);
      this.regenTimer = Math.max(this.regenTimer, 30);
      this.toastText = 'Beacon Active: Speed, Strength & Regen!';
      this.toastTimer = 2.6;
      this.wristHudDirty = true;
      this.buzz(controller, 0.7, 60);
      return true;
    }
    if (targetId === ItemId.SweetBerryBush) {
      if (this.addItem(ItemId.SweetBerries, 2)) {
        sound.playBerryPick();
        this.toastText = '+2 Sweet Berries';
        this.toastTimer = 1.6;
        this.wristHudDirty = true;
      }
      this.buzz(controller, 0.4, 30);
      return true;
    }
    if (targetId === ItemId.Bed) {
      this.respawnPos = { x: hx + 0.5, y: hy + 1.1, z: hz + 0.5 };
      this.hp = this.maxHp;
      const cyclePos = this.worldTime % 600;
      if (cyclePos > 270) this.worldTime = Math.floor(this.worldTime / 600) * 600 + 620;
      this.toastText = 'Slept until dawn · Respawn set';
      this.toastTimer = 2.4;
      sound.playCraft();
      this.wristHudDirty = true;
      return true;
    }
    if (targetId === ItemId.OakDoorClosed || targetId === ItemId.OakDoorOpen || targetId === ItemId.CopperDoorClosed || targetId === ItemId.CopperDoorOpen) {
      const isCopper = targetId === ItemId.CopperDoorClosed || targetId === ItemId.CopperDoorOpen;
      const opening = targetId === ItemId.OakDoorClosed || targetId === ItemId.CopperDoorClosed;
      this.world.set(hx, hy, hz, isCopper ? (opening ? ItemId.CopperDoorOpen : ItemId.CopperDoorClosed) : opening ? ItemId.OakDoorOpen : ItemId.OakDoorClosed);
      sound.playDoor('door', opening, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 });
      this.buzz(controller, 0.4, 30);
      return true;
    }
    if (targetId === ItemId.OakTrapdoorClosed || targetId === ItemId.OakTrapdoorOpen) {
      const opening = targetId === ItemId.OakTrapdoorClosed;
      this.world.set(hx, hy, hz, opening ? ItemId.OakTrapdoorOpen : ItemId.OakTrapdoorClosed);
      sound.playDoor('trapdoor', opening, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 });
      this.buzz(controller, 0.4, 30);
      return true;
    }
    if (targetId === ItemId.IronDoorClosed || targetId === ItemId.IronDoorOpen) {
      const opening = targetId === ItemId.IronDoorClosed;
      this.world.set(hx, hy, hz, opening ? ItemId.IronDoorOpen : ItemId.IronDoorClosed);
      sound.playDoor('iron_door', opening, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 });
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.IronTrapdoorClosed || targetId === ItemId.IronTrapdoorOpen) {
      const opening = targetId === ItemId.IronTrapdoorClosed;
      this.world.set(hx, hy, hz, opening ? ItemId.IronTrapdoorOpen : ItemId.IronTrapdoorClosed);
      sound.playDoor('iron_trapdoor', opening, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 });
      this.buzz(controller, 0.45, 35);
      return true;
    }
    if (targetId === ItemId.FenceGateClosed || targetId === ItemId.FenceGateOpen) {
      const opening = targetId === ItemId.FenceGateClosed;
      this.world.set(hx, hy, hz, opening ? ItemId.FenceGateOpen : ItemId.FenceGateClosed);
      sound.playDoor('fence_gate', opening, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5 });
      this.buzz(controller, 0.4, 30);
      return true;
    }
    if (targetId === ItemId.Bell) {
      sound.playBell({ x: hx + 0.5, y: hy + 0.5, z: hz + 0.5, maxDist: 28 });
      this.buzz(controller, 0.65, 50);
      this.toastText = 'Village Bell Rung!';
      this.toastTimer = 1.6;
      this.wristHudDirty = true;
      return true;
    }
    if (targetId === ItemId.NoteBlock) {
      sound.playNote(this.notePitch, this.noteInstrument, { x: hx + 0.5, y: hy + 0.5, z: hz + 0.5, maxDist: 20 });
      this.notePitch = (this.notePitch + 1) % 16;
      if (this.notePitch === 0) this.noteInstrument = (this.noteInstrument + 1) % 16;
      this.buzz(controller, 0.4, 30);
      this.toastText = 'Note Block ♪';
      this.toastTimer = 1.2;
      this.wristHudDirty = true;
      return true;
    }
    if (targetId === ItemId.LeverOff || targetId === ItemId.LeverOn) {
      const powered = targetId === ItemId.LeverOff;
      this.world.set(hx, hy, hz, powered ? ItemId.LeverOn : ItemId.LeverOff);
      this.toggleRedstoneArea(hx, hy, hz, powered);
      sound.playClick();
      this.buzz(controller, 0.5, 40);
      return true;
    }
    if (targetId === ItemId.CopperBulbOff || targetId === ItemId.CopperBulbOn) {
      this.world.set(hx, hy, hz, targetId === ItemId.CopperBulbOff ? ItemId.CopperBulbOn : ItemId.CopperBulbOff);
      sound.playClick();
      return true;
    }
    if (targetId === ItemId.RepeaterOff || targetId === ItemId.RepeaterOn) {
      const powered = targetId === ItemId.RepeaterOff;
      this.world.set(hx, hy, hz, powered ? ItemId.RepeaterOn : ItemId.RepeaterOff);
      this.toggleRedstoneArea(hx, hy, hz, powered);
      sound.playClick();
      return true;
    }
    if (targetId === ItemId.Jukebox) {
      const discMap: Record<number, string> = {
        [ItemId.MusicDisc]: '13',
        [ItemId.MusicDiscCat]: 'cat',
        [ItemId.MusicDiscPigstep]: 'pigstep',
        [ItemId.MusicDiscChirp]: 'chirp',
      };
      const discName = sound.playRecord(discMap[heldId]);
      this.toastText = `Jukebox Playing: ${discName} ♪`;
      this.toastTimer = 3.0;
      this.wristHudDirty = true;
      this.buzz(controller, 0.5, 40);
      return true;
    }
    return false;
  }

  private toggleRedstoneArea(cx: number, cy: number, cz: number, powered: boolean) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -4; dz <= 4; dz++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx, y = cy + dy, z = cz + dz;
          const b = this.world.get(x, y, z);
          if (powered && b === ItemId.RedstoneLampOff) this.world.set(x, y, z, ItemId.RedstoneLampOn);
          else if (!powered && b === ItemId.RedstoneLampOn) this.world.set(x, y, z, ItemId.RedstoneLampOff);
          else if (powered && b === ItemId.CopperBulbOff) this.world.set(x, y, z, ItemId.CopperBulbOn);
          else if (powered && b === ItemId.CopperBulbOn) this.world.set(x, y, z, ItemId.CopperBulbOff);
          else if (powered && b === ItemId.IronDoorClosed) this.world.set(x, y, z, ItemId.IronDoorOpen);
          else if (!powered && b === ItemId.IronDoorOpen) this.world.set(x, y, z, ItemId.IronDoorClosed);
          else if (powered && b === ItemId.CopperDoorClosed) this.world.set(x, y, z, ItemId.CopperDoorOpen);
          else if (!powered && b === ItemId.CopperDoorOpen) this.world.set(x, y, z, ItemId.CopperDoorClosed);
          else if (powered && b === ItemId.Piston) {
            const pBlock = this.world.get(x, y + 1, z);
            if (pBlock && ITEMS[pBlock]?.hardness >= 0 && !this.world.get(x, y + 2, z)) {
              this.world.set(x, y + 2, z, pBlock);
              this.world.set(x, y + 1, z, ItemId.Air);
            }
          } else if (powered && b === ItemId.TNT) {
            this.world.set(x, y, z, ItemId.Air);
            this.mobs.spawnPrimedTNT(x, y, z);
            sound.playFuse({ x: x + 0.5, y: y + 0.5, z: z + 0.5, maxDist: 18 });
          }
        }
      }
    }
  }

  private handleRightGripAction(
    heldId: ItemId,
    aimHit: { hit: [number, number, number]; prev: [number, number, number] | null } | null,
    controller?: THREE.Group
  ) {
    // Potions, Honey Bottle & Milk Bucket
    if (
      heldId === ItemId.PotionHealing ||
      heldId === ItemId.PotionStrength ||
      heldId === ItemId.PotionSwiftness ||
      heldId === ItemId.PotionFireResistance ||
      heldId === ItemId.PotionRegeneration ||
      heldId === ItemId.PotionNightVision ||
      heldId === ItemId.MilkBucket ||
      heldId === ItemId.HoneyBottle
    ) {
      if (heldId === ItemId.PotionHealing) {
        this.hp = Math.min(this.maxHp, this.hp + 8);
        this.toastText = 'Potion of Healing (+4 Hearts)';
      } else if (heldId === ItemId.PotionStrength) {
        this.strengthTimer = 90;
        this.toastText = 'Strength Active (1.5x Attack)';
      } else if (heldId === ItemId.PotionSwiftness) {
        this.swiftnessTimer = 90;
        this.toastText = 'Swiftness Active (+35% Speed)';
      } else if (heldId === ItemId.PotionFireResistance) {
        this.fireResTimer = 120;
        this.toastText = 'Fire Resistance Active (2:00)';
      } else if (heldId === ItemId.PotionRegeneration) {
        this.regenTimer = 45;
        this.toastText = 'Regeneration Active (0:45)';
      } else if (heldId === ItemId.PotionNightVision) {
        this.nightVisionTimer = 120;
        this.toastText = 'Night Vision Active (2:00)';
      } else if (heldId === ItemId.HoneyBottle) {
        this.hunger = Math.min(this.maxHunger, this.hunger + 6);
        this.hp = Math.min(this.maxHp, this.hp + 4);
        this.toastText = 'Drank Honey Bottle';
      } else {
        this.hp = Math.min(this.maxHp, this.hp + 4);
        this.strengthTimer = 0;
        this.swiftnessTimer = 0;
        this.fireResTimer = 0;
        this.regenTimer = 0;
        this.nightVisionTimer = 0;
        this.toastText = 'Drank Milk Bucket (Cleared Effects)';
      }
      if (this.mode === 'survival') {
        const sl = this.hotbar[this.selectedSlot];
        if (heldId === ItemId.MilkBucket) sl.id = ItemId.Bucket;
        else {
          sl.count--;
          if (sl.count <= 0) sl.id = ItemId.Air;
        }
        this.syncHeldVisual();
      }
      sound.playEat(heldId === ItemId.HoneyBottle ? 'honey' : 'potion');
      this.toastTimer = 2.4;
      this.wristHudDirty = true;
      return;
    }

    // Firework Rocket launch + Elytra Boost
    if (heldId === ItemId.FireworkRocket) {
      const slot = this.hotbar[this.selectedSlot];
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
        this.wristHudDirty = true;
      }
      sound.playFireworkLaunch();
      this.buzz(controller, 0.7, 55);
      const p = this.rig.position;
      if (this.armorSlots[1]?.id === ItemId.Elytra) {
        this.vy = Math.max(this.vy, 7.6);
        this.camera.getWorldDirection(this._fwd);
        const fl = Math.hypot(this._fwd.x, this._fwd.z) || 1;
        const bx = (this._fwd.x / fl) * 3.5;
        const bz = (this._fwd.z / fl) * 3.5;
        if (!this.isPlayerBlocked(p.x + bx * 0.25, p.y, p.z)) p.x += bx * 0.25;
        if (!this.isPlayerBlocked(p.x, p.y, p.z + bz * 0.25)) p.z += bz * 0.25;
      }
      const colors = [0xff4d6d, 0xfacc15, 0x38bdf8, 0x4ade80, 0xc084fc];
      for (let i = 0; i < 10; i++) {
        const m = new THREE.Mesh(
          this.debrisGeo,
          new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
        );
        m.position.set(this._origin.x, this._origin.y + 0.3, this._origin.z);
        this.scene.add(m);
        this.debris.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 3.5,
          vy: 8 + Math.random() * 5,
          vz: (Math.random() - 0.5) * 3.5,
          life: 0.9,
        });
      }
      window.setTimeout(() => {
        if (!this.disposed) {
          sound.playFireworkBlast();
          sound.playFireworkTwinkle();
        }
      }, 550);
      return;
    }

    // Throw Ender Pearl
    if (heldId === ItemId.EnderPearl) {
      const slot = this.hotbar[this.selectedSlot];
      if (this.mode === 'survival' && slot) {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
        this.syncHeldVisual();
      }
      this.mobs.spawnPearl(this._origin, this._dir, 15);
      sound.playBowShoot('bow');
      this.wristHudDirty = true;
      return;
    }

    if (heldId === ItemId.Spyglass) {
      sound.playSpyglass();
      this.spyglassZooming = !this.spyglassZooming;
      this.toastText = this.spyglassZooming ? 'Spyglass Zoomed In' : 'Spyglass Normal View';
      this.toastTimer = 1.4;
      this.wristHudDirty = true;
      return;
    }

    if (heldId === ItemId.OakBoat || heldId === ItemId.Minecart) {
      this.vehicleMode = heldId === ItemId.OakBoat ? 'boat' : 'minecart';
      if (this.mode === 'survival' && this.hotbar[this.selectedSlot]) {
        this.hotbar[this.selectedSlot].count--;
        if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
        this.syncHeldVisual();
      }
      sound.playPlace('wood');
      this.toastText = `Mounted ${heldId === ItemId.OakBoat ? 'Oak Boat' : 'Minecart'} · Crouch/Shift to Exit`;
      this.toastTimer = 2.4;
      this.wristHudDirty = true;
      return;
    }

    if (heldId === ItemId.RecoveryCompass || heldId === ItemId.Compass) {
      if (heldId === ItemId.RecoveryCompass) {
        this.toastText = this.lastDeathPos
          ? `Last Death: ${this.lastDeathPos.x}, ${this.lastDeathPos.y}, ${this.lastDeathPos.z}`
          : 'No Death Location Recorded Yet';
      } else {
        this.toastText = `Spawn Point: ${Math.floor(this.respawnPos.x)}, ${Math.floor(this.respawnPos.y)}, ${Math.floor(this.respawnPos.z)}`;
      }
      sound.playClick();
      this.toastTimer = 2.6;
      this.wristHudDirty = true;
      return;
    }

    // Mob interactions (Villager Trade, Name Tag, Mount Horse/Camel, Shear, Tame, Wolf Armor, Armadillo Scute, Feed)
    for (const m of this.mobs.mobs) {
      const d = Math.hypot(m.x - this._origin.x, m.y + m.height * 0.5 - this._origin.y, m.z - this._origin.z);
      if (d > 2.9) continue;
      if (m.type === 'villager' || m.type === 'wandering_trader') {
        this.openCraftBoard('trade', 2);
        sound.playMobCall(m.type, { x: m.x, y: m.y + m.height * 0.5, z: m.z });
        this.toastText = m.type === 'wandering_trader' ? 'Wandering Trader Deals Opened!' : 'Villager Trading Opened!';
        this.toastTimer = 2.0;
        this.wristHudDirty = true;
        return;
      }
      if (heldId === ItemId.NameTag) {
        m.tamed = true;
        m.aggro = false;
        if (this.mode === 'survival' && this.hotbar[this.selectedSlot]) {
          this.hotbar[this.selectedSlot].count--;
          if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
          this.syncHeldVisual();
        }
        sound.playCraft();
        this.toastText = `Named ${m.type.replace(/_/g, ' ')}!`;
        this.toastTimer = 2.0;
        this.wristHudDirty = true;
        return;
      }
      const res = this.mobs.tryFeedOrBreed(m, heldId);
      if (res) {
        if (res === 'milked') {
          this.hotbar[this.selectedSlot].id = ItemId.MilkBucket;
          this.hotbar[this.selectedSlot].count = 1;
          this.syncHeldVisual();
          this.toastText = `Milked ${m.type}!`;
        } else if (res === 'tamed') {
          if (this.mode === 'survival') {
            this.hotbar[this.selectedSlot].count--;
            if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
            this.syncHeldVisual();
          }
          this.toastText = `${m.type === 'cat' ? 'Cat' : 'Wolf'} Tamed!`;
        } else if (res === 'armored') {
          if (this.mode === 'survival') {
            this.hotbar[this.selectedSlot].count--;
            if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
            this.syncHeldVisual();
          }
          this.toastText = 'Equipped Wolf Armor!';
        } else if (res === 'saddled') {
          if (this.mode === 'survival') {
            this.hotbar[this.selectedSlot].count--;
            if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
            this.syncHeldVisual();
          }
          this.toastText = `Saddled ${m.type}! Click again to Ride!`;
        } else if (res === 'scute') {
          this.toastText = 'Armadillo dropped Scute!';
        } else if (res === 'sheared') {
          this.buzz(controller, 0.5, 45);
          this.toastText = 'Sheared Wool!';
        } else {
          if (this.mode === 'survival') {
            this.hotbar[this.selectedSlot].count--;
            if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
            this.syncHeldVisual();
          }
          this.toastText = res === 'honey' ? 'Bee shared Honeycomb!' : `Fed ${m.type}!`;
        }
        this.toastTimer = 2.0;
        this.wristHudDirty = true;
        return;
      }
      if (
        m.type === 'horse' ||
        m.type === 'camel' ||
        m.type === 'donkey' ||
        m.type === 'mule' ||
        m.type === 'skeleton_horse' ||
        m.type === 'zombie_horse' ||
        m.type === 'happy_ghast' ||
        m.type === 'strider' ||
        m.type === 'nautilus' ||
        m.type === 'zombie_nautilus' ||
        m.type === 'camel_husk'
      ) {
        const mobTitle = m.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        if (m.saddled || this.mode === 'creative') {
          this.ridingMobId = m.id;
          this.toastText = `Riding ${mobTitle} · Crouch/Shift to Dismount`;
        } else {
          this.toastText = `Use a Saddle to ride ${mobTitle}!`;
        }
        this.toastTimer = 2.2;
        this.wristHudDirty = true;
        return;
      }
    }

    if (aimHit) {
      const [hx, hy, hz] = aimHit.hit;
      const targetId = this.world.get(hx, hy, hz);

      // End Portal Activation with Eye of Ender
      if (targetId === ItemId.EndPortalFrame && heldId === ItemId.EyeOfEnder) {
        if (this.mode === 'survival') {
          this.hotbar[this.selectedSlot].count--;
          if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
          this.syncHeldVisual();
        }
        // Light 3x3 End Portal centered near frame
        let cx = hx, cz = hz;
        if (this.world.get(hx + 2, hy, hz) === ItemId.EndPortalFrame) cx = hx + 1;
        else if (this.world.get(hx - 2, hy, hz) === ItemId.EndPortalFrame) cx = hx - 1;
        if (this.world.get(hx, hy, hz + 2) === ItemId.EndPortalFrame) cz = hz + 1;
        else if (this.world.get(hx, hy, hz - 2) === ItemId.EndPortalFrame) cz = hz - 1;

        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const b = this.world.get(cx + dx, hy, cz + dz);
            if (!b || b === ItemId.Air || b === ItemId.Lava) {
              this.world.set(cx + dx, hy, cz + dz, ItemId.EndPortal);
            }
          }
        }
        sound.playEyePlace();
        sound.playPortal(true);
        this.buzz(controller, 0.9, 100);
        this.toastText = 'End Portal Activated!';
        this.toastTimer = 2.6;
        this.wristHudDirty = true;
        return;
      }

      // Bone Meal growth on Crops or Grass
      if (heldId === ItemId.BoneMeal && (targetId === ItemId.WheatCrop1 || targetId === ItemId.WheatCrop2 || targetId === ItemId.Grass)) {
        if (targetId === ItemId.WheatCrop1) this.world.set(hx, hy, hz, ItemId.WheatCrop2);
        else if (targetId === ItemId.WheatCrop2) this.world.set(hx, hy, hz, ItemId.WheatCrop3);
        else {
          for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
              if (!this.world.get(hx + dx, hy + 1, hz + dz) && Math.random() < 0.65) {
                const fl = Math.random() < 0.25 ? ItemId.Poppy : Math.random() < 0.5 ? ItemId.Dandelion : ItemId.TallGrass;
                this.world.set(hx + dx, hy + 1, hz + dz, fl);
              }
            }
          }
        }
        if (this.mode === 'survival' && this.hotbar[this.selectedSlot]) {
          this.hotbar[this.selectedSlot].count--;
          if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
          this.syncHeldVisual();
        }
        sound.playBoneMeal();
        this.wristHudDirty = true;
        return;
      }

      // Hoe tilling Dirt/Grass -> Farmland
      if ((ITEMS[heldId]?.hoeTier ?? 0) > 0 && (targetId === ItemId.Grass || targetId === ItemId.Dirt)) {
        this.world.set(hx, hy, hz, ItemId.Farmland);
        sound.playHoeTill();
        this.heldVR.triggerSwing();
        this.buzz(controller, 0.45, 35);
        return;
      }

      // Plant WheatSeeds on Farmland
      if (heldId === ItemId.WheatSeeds && targetId === ItemId.Farmland && !this.world.get(hx, hy + 1, hz)) {
        this.world.set(hx, hy + 1, hz, ItemId.WheatCrop1);
        if (this.mode === 'survival') {
          this.hotbar[this.selectedSlot].count--;
          if (this.hotbar[this.selectedSlot].count <= 0) this.hotbar[this.selectedSlot].id = ItemId.Air;
          this.syncHeldVisual();
        }
        sound.playPlant();
        this.wristHudDirty = true;
        return;
      }

      if (heldId === ItemId.FlintAndSteel) {
        if (targetId === ItemId.TNT) {
          this.world.set(hx, hy, hz, ItemId.Air);
          this.mobs.spawnPrimedTNT(hx, hy, hz);
          sound.playFuse();
          this.buzz(controller, 0.7, 60);
          return;
        }
        if (targetId === ItemId.Obsidian && aimHit.prev) {
          const [px, py, pz] = aimHit.prev;
          for (let dy = 0; dy <= 2; dy++) {
            for (let d = -1; d <= 1; d++) {
              if (!this.world.get(px + d, py + dy, pz)) this.world.set(px + d, py + dy, pz, ItemId.NetherPortal);
            }
          }
          sound.playIgnite();
          sound.playPortal(false);
          this.buzz(controller, 0.9, 100);
          return;
        }
        if (aimHit.prev) {
          this.world.set(aimHit.prev[0], aimHit.prev[1], aimHit.prev[2], ItemId.Torch);
          sound.playIgnite();
          return;
        }
      }
    }

    // Empty Bucket scoop Water / Lava along short reach
    if (heldId === ItemId.Bucket) {
      for (let d = 0.5; d <= 3.2; d += 0.3) {
        const bx = Math.floor(this._origin.x + this._dir.x * d);
        const by = Math.floor(this._origin.y + this._dir.y * d);
        const bz = Math.floor(this._origin.z + this._dir.z * d);
        const b = this.world.get(bx, by, bz);
        if (b === ItemId.Water || b === ItemId.Lava) {
          this.world.set(bx, by, bz, ItemId.Air);
          this.hotbar[this.selectedSlot].id = b === ItemId.Lava ? ItemId.LavaBucket : ItemId.WaterBucket;
          this.hotbar[this.selectedSlot].count = 1;
          sound.playBucket(true, b === ItemId.Lava);
          this.syncHeldVisual();
          this.wristHudDirty = true;
          return;
        }
      }
    }

    // Pour WaterBucket / LavaBucket
    if ((heldId === ItemId.WaterBucket || heldId === ItemId.LavaBucket) && aimHit?.prev) {
      const [ax, ay, az] = aimHit.prev;
      this.world.set(ax, ay, az, heldId === ItemId.LavaBucket ? ItemId.Lava : ItemId.Water);
      sound.playBucket(false, heldId === ItemId.LavaBucket);
      if (this.mode === 'survival') {
        this.hotbar[this.selectedSlot].id = ItemId.Bucket;
        this.syncHeldVisual();
      }
      this.wristHudDirty = true;
      return;
    }

    // Equip held Armor / Shield on Right Grip
    if (ITEMS[heldId]?.armorSlot) {
      if (this.equipArmorFromHotbarSlot(this.selectedSlot)) return;
    }

    if (aimHit?.prev) {
      this.placeOrEat(aimHit.prev, controller);
    } else {
      this.tryEatHeld(controller);
    }
  }

  private equipArmorFromHotbarSlot(invIdx: number): boolean {
    const sl = invIdx < 9 ? this.hotbar[invIdx] : this.backpack[invIdx - 9];
    if (!sl || !sl.id) return false;

    let targetIdx = -1;
    if (sl.id === ItemId.Arrow || sl.id === ItemId.Shield || sl.id === ItemId.TotemOfUndying) {
      targetIdx = 4;
    } else {
      const def = ITEMS[sl.id];
      if (!def?.armorSlot) return false;
      const slotMap: Record<NonNullable<typeof def.armorSlot>, number> = {
        head: 0,
        chest: 1,
        legs: 2,
        feet: 3,
        shield: 4,
      };
      targetIdx = slotMap[def.armorSlot];
    }

    const prevEquipped = { ...this.armorSlots[targetIdx] };
    const equippedId = sl.id;
    const isStack = sl.id === ItemId.Arrow;

    if (isStack && prevEquipped.id === ItemId.Arrow) {
      const room = Math.max(0, 64 - prevEquipped.count);
      const move = Math.min(room, sl.count);
      if (move <= 0) return false;
      this.armorSlots[targetIdx] = { id: ItemId.Arrow, count: prevEquipped.count + move };
      sl.count -= move;
      if (sl.count <= 0) {
        sl.id = ItemId.Air;
        sl.enchant = undefined;
      }
    } else {
      const equipCnt = isStack ? Math.min(64, sl.count) : 1;
      this.armorSlots[targetIdx] = { id: sl.id, count: equipCnt, enchant: sl.enchant };
      if (prevEquipped.id) {
        if (isStack && sl.count > equipCnt) {
          sl.count -= equipCnt;
          this.addItem(prevEquipped.id, prevEquipped.count || 1, prevEquipped.enchant);
        } else {
          sl.id = prevEquipped.id;
          sl.count = prevEquipped.count || 1;
          sl.enchant = prevEquipped.enchant;
        }
      } else {
        sl.count -= equipCnt;
        if (sl.count <= 0) {
          sl.id = ItemId.Air;
          sl.enchant = undefined;
        }
      }
    }

    this.armorTier = 0;
    sound.playArmorEquip(equippedId);
    this.syncHeldVisual();
    this.wristHudDirty = true;
    return true;
  }

  private strikeBlockPhysical(coords: [number, number, number], controller: THREE.Group | undefined, isRight: boolean, swingSpeed: number) {
    const [bx, by, bz] = coords;
    const blockId = this.world.get(bx, by, bz);
    if (!blockId) return;
    const def = ITEMS[blockId];
    if (!def || def.hardness < 0) return;

    if (isRight) this.heldVR.triggerSwing();

    if (blockId === ItemId.TNT) {
      this.world.set(bx, by, bz, ItemId.Air);
      this.mobs.spawnPrimedTNT(bx, by, bz);
      sound.playFuse({ x: bx + 0.5, y: by + 0.5, z: bz + 0.5, maxDist: 18 });
      this.buzz(controller, 0.7, 60);
      return;
    }

    if (this.mode === 'creative') {
      this.breakBlockAt(coords, controller, isRight);
      return;
    }

    const slot = isRight ? this.hotbar[this.selectedSlot] : undefined;
    const heldId = slot?.id || ItemId.Air;
    const params = getBlockBreakParams(blockId, heldId, Boolean(slot?.enchant));
    if (params.unbreakable) return;

    const dmgPerSwing = params.instant ? 1.0 : params.damagePerHit / params.blockMaxHp;

    const key = `${bx},${by},${bz}`;
    const prev = this.blockDamage.get(key)?.prog ?? 0;
    const nextProg = prev + dmgPerSwing;
    this.blockDamage.set(key, { prog: nextProg, lastHit: this.elapsed });

    const tile = def.tiles ? def.tiles[1] : 3;
    const tex = this.atlas.tileTexture(tile);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(this.debrisGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4 }));
      m.scale.setScalar(0.65);
      m.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.0 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 2.4,
        life: 0.35,
      });
    }

    if (nextProg >= 1.0 - 1e-6) {
      this.blockDamage.delete(key);
      if (this.activeCrackKey === key) {
        this.activeCrackKey = '';
        this.crackBox.visible = false;
      }
      this.breakBlockAt(coords, controller, isRight);
    } else {
      sound.playImpact(def.sound, blockId, { x: bx + 0.5, y: by + 0.5, z: bz + 0.5 });
      this.buzz(controller, 0.55, 45);
      const stage = Math.min(4, Math.floor(nextProg * 5));
      this.crackMat.map = this.atlas.crackTextures[stage];
      this.crackMat.needsUpdate = true;
      this.crackBox.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      this.crackBox.visible = true;
      this.activeCrackKey = key;
    }
  }

  private breakBlockAt(coords: [number, number, number], controller: THREE.Group | undefined, isRight: boolean) {
    const [bx, by, bz] = coords;
    const blockId = this.world.get(bx, by, bz);
    if (!blockId) return;
    const def = ITEMS[blockId];
    if (!def || def.hardness < 0) return;

    if (this.superHasteMode || this.testingMode) {
      for (let dx = -8; dx <= 8; dx++) {
        for (let dy = -8; dy <= 8; dy++) {
          for (let dz = -8; dz <= 8; dz++) {
            const nx = bx + dx;
            const ny = by + dy;
            const nz = bz + dz;
            const nid = this.world.get(nx, ny, nz);
            if (nid && ITEMS[nid] && ITEMS[nid].hardness >= 0) {
              this.world.set(nx, ny, nz, ItemId.Air);
              const dropId = ITEMS[nid].drop !== undefined ? ITEMS[nid].drop : nid;
              if (dropId !== ItemId.Air) {
                this.mobs.spawnDrop(dropId, ITEMS[nid].dropCount ?? 1, nx + 0.5, ny + 0.5, nz + 0.5);
              }
            }
          }
        }
      }
    }

    const tile = def.tiles ? def.tiles[1] : 3;
    const tex = this.atlas.tileTexture(tile);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(this.debrisGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4 }));
      m.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 1.5 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 3.2,
        life: 0.55,
      });
    }

    this.world.set(bx, by, bz, ItemId.Air);
    sound.playBreak(def.sound, blockId, { x: bx + 0.5, y: by + 0.5, z: bz + 0.5 });
    this.buzz(controller, 0.95, 75);

    if (blockId === ItemId.EndCrystalBlock) {
      this.handleExplosion(bx + 0.5, by + 0.5, bz + 0.5, 2.5);
    }

    if (this.mode === 'survival') {
      if (this.difficulty !== 'peaceful') {
        this.hunger = Math.max(0, this.hunger - 0.08);
        this.wristHudDirty = true;
      }
      const heldId = isRight ? this.hotbar[this.selectedSlot]?.id || ItemId.Air : ItemId.Air;
      const { canHarvest } = getBlockBreakParams(blockId, heldId);

      if (canHarvest) {
        let dropId = def.drop !== undefined ? def.drop : blockId;
        if (blockId === ItemId.Gravel) dropId = Math.random() < 0.38 ? ItemId.Flint : ItemId.Gravel;
        if (dropId !== ItemId.Air) {
          if (
            (blockId === ItemId.Leaves ||
              blockId === ItemId.BirchLeaves ||
              blockId === ItemId.JungleLeaves ||
              blockId === ItemId.AcaciaLeaves ||
              blockId === ItemId.CherryLeaves ||
              blockId === ItemId.PaleOakLeaves) &&
            heldId !== ItemId.Shears &&
            Math.random() > 0.22
          ) {
            return;
          }
          if (heldId === ItemId.Shears && (blockId === ItemId.Leaves || blockId === ItemId.BirchLeaves || blockId === ItemId.PineLeaves || blockId === ItemId.CherryLeaves || blockId === ItemId.PaleOakLeaves)) {
            dropId = blockId;
          }
          this.mobs.spawnDrop(dropId, def.dropCount ?? 1, bx + 0.5, by + 0.5, bz + 0.5);
          if (blockId === ItemId.WheatCrop3) {
            this.mobs.spawnDrop(ItemId.WheatSeeds, 1, bx + 0.5, by + 0.5, bz + 0.5);
          }
        }
        if (
          (blockId >= ItemId.CoalOre && blockId <= ItemId.DiamondOre) ||
          blockId === ItemId.EmeraldOre ||
          blockId === ItemId.CopperOre ||
          blockId === ItemId.LapisOre ||
          blockId === ItemId.RedstoneOre ||
          blockId === ItemId.QuartzOre ||
          blockId === ItemId.AncientDebris ||
          blockId === ItemId.BuddingAmethyst
        ) {
          this.xp += 3;
          this.wristHudDirty = true;
        }
      }
    }
  }

  private tryEatHeld(controller?: THREE.Group): boolean {
    const slot = this.hotbar[this.selectedSlot];
    if (!slot || !slot.id || slot.count <= 0) return false;
    const def = ITEMS[slot.id];
    const isChorus = slot.id === ItemId.ChorusFruit;
    if (def?.food && (isChorus || this.hp < this.maxHp || this.hunger < this.maxHunger)) {
      const ateId = slot.id;
      this.hunger = Math.min(this.maxHunger, this.hunger + def.food);
      this.hp = Math.min(this.maxHp, this.hp + Math.ceil(def.food * 0.6));
      if (this.mode === 'survival') {
        slot.count--;
        if (slot.count <= 0) slot.id = ItemId.Air;
      }
      if (isChorus) {
        const tx = this.rig.position.x + (Math.random() - 0.5) * 14;
        const tz = this.rig.position.z + (Math.random() - 0.5) * 14;
        const ty = Math.max(SEA, this.world.surfaceHeight(Math.floor(tx), Math.floor(tz)));
        this.rig.position.set(tx, ty + 0.1, tz);
        this.vy = 0;
        sound.playTeleport();
        this.toastText = 'Chorus Fruit Teleported You!';
        this.toastTimer = 2.0;
      } else {
        sound.playEat(ateId === ItemId.HoneyBottle ? 'honey' : 'food');
      }
      this.buzz(controller, 0.5, 45);
      this.syncHeldVisual();
      this.wristHudDirty = true;
      return true;
    }
    return false;
  }

  private placeOrEat(coords: [number, number, number], controller?: THREE.Group) {
    if (this.tryEatHeld(controller)) return;
    const slot = this.hotbar[this.selectedSlot];
    if (!slot || !slot.id || slot.count <= 0) return;
    const def = ITEMS[slot.id];
    if (!def?.placeable) return;

    const [ax, ay, az] = coords;
    const p = this.rig.position;
    if (
      !def.cross &&
      Math.abs(ax + 0.5 - p.x) < 0.78 &&
      Math.abs(az + 0.5 - p.z) < 0.78 &&
      ay + 1 > p.y &&
      ay < p.y + 1.8
    ) {
      return;
    }

    const placedId = slot.id;
    this.world.set(ax, ay, az, placedId);
    if (placedId === ItemId.RedstoneTorch) this.toggleRedstoneArea(ax, ay, az, true);

    // Snow Golem, Iron Golem & Wither Structure Summons!
    if (placedId === ItemId.Pumpkin && this.world.get(ax, ay - 1, az) === ItemId.Snow && this.world.get(ax, ay - 2, az) === ItemId.Snow) {
      this.world.set(ax, ay, az, ItemId.Air);
      this.world.set(ax, ay - 1, az, ItemId.Air);
      this.world.set(ax, ay - 2, az, ItemId.Air);
      this.mobs.spawnMob('snow_golem', ax + 0.5, ay - 2, az + 0.5);
      this.toastText = 'Summoned Snow Golem!';
      this.toastTimer = 2.4;
    } else if (placedId === ItemId.Pumpkin && this.world.get(ax, ay - 1, az) === ItemId.IronBlock && this.world.get(ax, ay - 2, az) === ItemId.IronBlock) {
      this.world.set(ax, ay, az, ItemId.Air);
      this.world.set(ax, ay - 1, az, ItemId.Air);
      this.world.set(ax, ay - 2, az, ItemId.Air);
      this.mobs.spawnMob('iron_golem', ax + 0.5, ay - 2, az + 0.5);
      this.toastText = 'Summoned Iron Golem!';
      this.toastTimer = 2.4;
    } else if (placedId === ItemId.Pumpkin && this.world.get(ax, ay - 1, az) === ItemId.CopperBlock) {
      this.world.set(ax, ay, az, ItemId.Air);
      this.world.set(ax, ay - 1, az, ItemId.Air);
      this.mobs.spawnMob('copper_golem', ax + 0.5, ay - 1, az + 0.5);
      sound.playMobCall('copper_golem', { x: ax + 0.5, y: ay - 0.5, z: az + 0.5 });
      this.toastText = 'Summoned Copper Golem!';
      this.toastTimer = 2.4;
    } else if (placedId === ItemId.WitherSkeletonSkull && this.world.get(ax, ay - 1, az) === ItemId.SoulSand && this.world.get(ax, ay - 2, az) === ItemId.SoulSand) {
      this.world.set(ax, ay, az, ItemId.Air);
      this.world.set(ax, ay - 1, az, ItemId.Air);
      this.world.set(ax, ay - 2, az, ItemId.Air);
      this.mobs.spawnMob('wither', ax + 0.5, ay, az + 0.5);
      sound.playDragonRoar({ x: ax + 0.5, y: ay, z: az + 0.5, maxDist: 48 });
      this.toastText = 'WITHER SUMMONED!';
      this.toastTimer = 4.0;
    }

    sound.playPlace(def.sound, placedId, { x: ax + 0.5, y: ay + 0.5, z: az + 0.5 });
    this.heldVR.triggerSwing();
    this.buzz(controller, 0.45, 40);

    if (this.mode === 'survival') {
      slot.count--;
      if (slot.count <= 0) slot.id = ItemId.Air;
      this.syncHeldVisual();
    }
    this.wristHudDirty = true;
  }

  private getTotalArmorPoints(): number {
    let total = 0;
    for (let i = 0; i < 4; i++) {
      const id = this.armorSlots[i]?.id;
      if (id) total += ITEMS[id]?.armorPoints ?? 0;
    }
    return Math.min(20, total);
  }

  private applyPlayerDamage(dmg: number, cause: 'generic' | 'fire' | 'berry' | 'freeze' | 'drown' | 'fall' = 'generic') {
    if (cause === 'fire' && this.fireResTimer > 0) return;
    const armorPts = this.getTotalArmorPoints();
    const shieldHeld = this.armorSlots[4]?.id === ItemId.Shield || this.hotbar[this.selectedSlot]?.id === ItemId.Shield;
    const shieldMul = shieldHeld ? 0.65 : 1.0;
    const reduction = Math.min(0.78, armorPts * 0.032);
    const finalDmg = Math.max(1, Math.round(dmg * (1 - reduction) * shieldMul));
    this.hp = Math.max(0, this.hp - finalDmg);
    if (shieldHeld) sound.playShieldBlock();
    if (cause !== 'fall') sound.playPlayerHurt(cause);
    this.buzz(this.ctr.left, 1.0, 130);
    this.buzz(this.ctr.right, 1.0, 130);
    this.wristHudDirty = true;
    if (this.hp <= 0) {
      let totemSlot: InventorySlot | null = null;
      if (this.armorSlots[4]?.id === ItemId.TotemOfUndying) totemSlot = this.armorSlots[4];
      else {
        const idx = this.hotbar.findIndex((s) => s.id === ItemId.TotemOfUndying && s.count > 0);
        if (idx >= 0) totemSlot = this.hotbar[idx];
      }
      if (totemSlot) {
        totemSlot.count--;
        if (totemSlot.count <= 0) totemSlot.id = ItemId.Air;
        this.hp = 10;
        this.hunger = Math.max(this.hunger, 12);
        this.syncHeldVisual();
        sound.playTotem();
        this.buzz(this.ctr.left, 1.0, 180);
        this.buzz(this.ctr.right, 1.0, 180);
        this.toastText = 'Totem of Undying Saved You!';
        this.toastTimer = 3.2;
        this.wristHudDirty = true;
        return;
      }
      this.respawnInVR();
    }
  }

  private respawnInVR() {
    this.lastDeathPos = {
      x: Math.floor(this.rig.position.x),
      y: Math.floor(this.rig.position.y),
      z: Math.floor(this.rig.position.z),
    };
    this.hp = this.maxHp;
    this.hunger = this.maxHunger;
    this.vy = 0;
    this.maxFallSpeed = 0;
    this.starveTimer = 0;
    this.underwaterTimer = 0;
    this.armRunEnergy = 0;
    this.armRunSprintFactor = 1.0;
    this.runPoseReady = false;
    this.lastWristRunTier = -1;
    if (this.mode === 'survival' && !this.activeWorldSettings.keepInventory) {
      this.initEmptyInventory();
      this.armorTier = 0;
      this.syncHeldVisual();
    }
    if (this.world.dimension !== 'overworld') this.world.setDimension('overworld');
    this.world.warmSpawn(this.respawnPos.x, this.respawnPos.z, 4);
    const sy = this.world.surfaceHeight(this.respawnPos.x, this.respawnPos.z);
    this.rig.position.set(this.respawnPos.x, Math.max(sy + 0.1, this.respawnPos.y), this.respawnPos.z);
    this.mobs.clear();
    this.toastText =
      this.mode === 'survival' && !this.activeWorldSettings.keepInventory
        ? 'Respawned (Inventory Dropped)'
        : 'Respawned at bed/camp';
    this.toastTimer = 2.5;
    this.wristHudDirty = true;
  }

  private isPlayerBlocked(x: number, y: number, z: number): boolean {
    for (const hOff of [0.15, 0.95, 1.65]) {
      for (const [ox, oz] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) {
        if (this.world.isSolidForPhysics(Math.floor(x + ox), Math.floor(y + hOff), Math.floor(z + oz))) return true;
      }
    }
    return false;
  }

  private tickStatusTimers(dt: number) {
    let changed = false;
    if (this.strengthTimer > 0) {
      this.strengthTimer = Math.max(0, this.strengthTimer - dt);
      if (this.strengthTimer === 0) changed = true;
    }
    if (this.swiftnessTimer > 0) {
      this.swiftnessTimer = Math.max(0, this.swiftnessTimer - dt);
      if (this.swiftnessTimer === 0) changed = true;
    }
    if (this.fireResTimer > 0) {
      this.fireResTimer = Math.max(0, this.fireResTimer - dt);
      if (this.fireResTimer === 0) changed = true;
    }
    if (this.regenTimer > 0) {
      this.regenTimer = Math.max(0, this.regenTimer - dt);
      this.regenTickAccum += dt;
      if (this.regenTickAccum >= 1.5) {
        this.regenTickAccum -= 1.5;
        if (this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 1);
          changed = true;
        }
      }
      if (this.regenTimer === 0) {
        this.regenTickAccum = 0;
        changed = true;
      }
    }
    if (this.nightVisionTimer > 0) {
      this.nightVisionTimer = Math.max(0, this.nightVisionTimer - dt);
      if (this.nightVisionTimer === 0) changed = true;
    }
    if (changed) {
      this.wristHudDirty = true;
      this.flatHudDirty = true;
    }
  }

  private computeMeleeDmg(heldId: ItemId, slot: InventorySlot | undefined, isRight: boolean): number {
    const baseDmg = isRight ? ITEMS[heldId]?.swordDamage ?? 2 : 2;
    let fallBonus = 0;
    if (isRight && heldId === ItemId.Mace && !this.onGround && this.maxFallSpeed < -5) {
      fallBonus = Math.min(28, Math.round(Math.abs(this.maxFallSpeed) * 1.15));
      sound.playMaceSmash();
      this.vy = Math.max(this.vy, 7.5);
      this.maxFallSpeed = 0;
      this.toastText = `Mace Smash! (${baseDmg + fallBonus} dmg)`;
      this.toastTimer = 1.6;
      this.wristHudDirty = true;
    }
    const enchBonus = isRight && slot?.enchant ? 3 : 0;
    const strMul = this.strengthTimer > 0 ? 1.5 : 1.0;
    return Math.round((baseDmg + fallBonus + enchBonus) * strMul);
  }

  private handleWindBurst(wx: number, wy: number, wz: number, fromPlayer: boolean) {
    sound.playWindBurst({ x: wx, y: wy, z: wz, maxDist: 24 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(this.debrisGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
      m.position.set(wx, wy + 0.2, wz);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 6,
        vy: 1.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6,
        life: 0.45,
      });
    }
    const p = this.rig.position;
    const dx = p.x - wx;
    const dy = p.y + 0.6 - wy;
    const dz = p.z - wz;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 5.5) {
      const falloff = 1 - dist / 5.5;
      const horiz = Math.hypot(dx, dz) || 1;
      const pushX = (dx / horiz) * 1.6 * falloff;
      const pushZ = (dz / horiz) * 1.6 * falloff;
      if (!this.isPlayerBlocked(p.x + pushX, p.y, p.z)) p.x += pushX;
      if (!this.isPlayerBlocked(p.x, p.y, p.z + pushZ)) p.z += pushZ;
      this.vy = Math.max(this.vy, (fromPlayer ? 11.8 : 9.2) * Math.max(0.55, falloff));
      this.onGround = false;
      if (fromPlayer) {
        this.maxFallSpeed = 0;
      } else if (this.mode === 'survival' && dist < 3.4) {
        this.applyPlayerDamage(2, 'generic');
      }
    }
  }

  private getActiveBossBar(): { name: string; hp: number; maxHp: number; color: 'pink' | 'purple' | 'teal' } | null {
    if (!this.world || !this.mobs) return null;
    if (this.world.dimension === 'end' && !this.dragonDefeated) {
      const dragon = this.mobs.mobs.find((m) => m.type === 'dragon' && m.hp > 0);
      if (dragon) {
        return { name: 'Ender Dragon', hp: Math.ceil(dragon.hp), maxHp: 200, color: 'pink' };
      }
    }
    const p = this.rig.position;
    let bestWither: MobEntity | null = null;
    let bestWitherDist = 72;
    let bestWarden: MobEntity | null = null;
    let bestWardenDist = 48;
    let bestElder: MobEntity | null = null;
    let bestElderDist = 48;
    for (const m of this.mobs.mobs) {
      if (m.hp <= 0) continue;
      if (m.type === 'wither') {
        const d = Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z);
        if (d < bestWitherDist) {
          bestWitherDist = d;
          bestWither = m;
        }
      } else if (m.type === 'warden') {
        const d = Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z);
        if (d < bestWardenDist) {
          bestWardenDist = d;
          bestWarden = m;
        }
      } else if (m.type === 'elder_guardian') {
        const d = Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z);
        if (d < bestElderDist) {
          bestElderDist = d;
          bestElder = m;
        }
      }
    }
    if (bestWither) {
      return { name: 'Wither', hp: Math.ceil(bestWither.hp), maxHp: 150, color: 'purple' };
    }
    if (bestWarden) {
      return { name: 'Warden', hp: Math.ceil(bestWarden.hp), maxHp: 120, color: 'teal' };
    }
    if (bestElder) {
      return { name: 'Elder Guardian', hp: Math.ceil(bestElder.hp), maxHp: 80, color: 'teal' };
    }
    return null;
  }

  private executeVillagerTrade(idx: number) {
    const tr = VILLAGER_TRADES[idx];
    if (!tr) return;
    if (this.mode === 'survival') {
      if (this.countItem(tr.costId) < tr.costCount) {
        this.toastText = `Need ${tr.costCount}× ${ITEMS[tr.costId]?.name || 'Item'}`;
        this.toastTimer = 1.8;
        this.wristHudDirty = true;
        return;
      }
      this.consumeItem(tr.costId, tr.costCount);
    }
    this.addItem(tr.outId, tr.outCount);
    this.xp += 3;
    sound.playMobCall('villager');
    sound.playCraft();
    this.buzz(this.ctr.right, 0.7, 50);
    this.toastText = `Traded for ${tr.outCount}× ${ITEMS[tr.outId]?.name}!`;
    this.toastTimer = 2.0;
    this.syncHeldVisual();
    this.wristHudDirty = true;
    this.saveCurrentWorld();
  }

  // ---------- Inventory (Hotbar + Backpack + Chest), Box-Grid Crafting, Smelting & Enchanting ----------

  selectSlot(idx: number) {
    this.selectedSlot = Math.max(0, Math.min(8, idx));
    this.syncHeldVisual();
    this.wristHudDirty = true;
  }

  private syncHeldVisual() {
    const id = this.hotbar[this.selectedSlot]?.id || ItemId.Air;
    this.heldVR.setItem(id);
    if (id !== ItemId.Bow) {
      this.bowDrawing = false;
      this.bowNocked = false;
      this.bowDrawAmount = 0;
    }
    this.syncOffhandVisual();
  }

  private syncOffhandVisual() {
    const offId = this.armorSlots[4]?.id || ItemId.Air;
    const hideWhileNocked = this.bowNocked && offId === ItemId.Arrow;
    this.heldVRLeft.group.visible = !hideWhileNocked;
    this.heldVRLeft.setItem(offId);
  }

  private getInvSlot(idx: number): InventorySlot {
    return idx < 9 ? this.hotbar[idx] : this.backpack[idx - 9];
  }

  private isStackable(id: ItemId): boolean {
    const def = ITEMS[id];
    if (!def) return true;
    return (
      def.pickTier === undefined &&
      def.swordDamage === undefined &&
      def.axeSpeed === undefined &&
      def.shovelSpeed === undefined &&
      def.hoeTier === undefined &&
      def.armorPoints === undefined &&
      def.potionEffect === undefined &&
      id !== ItemId.Bow &&
      id !== ItemId.Crossbow &&
      id !== ItemId.Trident &&
      id !== ItemId.Spyglass &&
      id !== ItemId.TotemOfUndying &&
      id !== ItemId.FishingRod &&
      id !== ItemId.Shears &&
      id !== ItemId.Shield &&
      id !== ItemId.FlintAndSteel &&
      id !== ItemId.Bucket &&
      id !== ItemId.WaterBucket &&
      id !== ItemId.LavaBucket &&
      id !== ItemId.MilkBucket &&
      id !== ItemId.MusicDisc &&
      id !== ItemId.MusicDiscCat &&
      id !== ItemId.MusicDiscPigstep &&
      id !== ItemId.MusicDiscChirp &&
      id !== ItemId.Elytra &&
      id !== ItemId.Mace &&
      id !== ItemId.WolfArmor &&
      id !== ItemId.Saddle &&
      id !== ItemId.OakBoat &&
      id !== ItemId.Minecart &&
      id !== ItemId.RecoveryCompass
    );
  }

  private countItem(id: ItemId, alts?: ItemId[]): number {
    let total = 0;
    const match = (sid: ItemId) => (alts ? alts.includes(sid) : sid === id);
    for (const s of this.hotbar) if (match(s.id)) total += s.count;
    for (const s of this.backpack) if (match(s.id)) total += s.count;
    return total;
  }

  private consumeItem(id: ItemId, amount: number, alts?: ItemId[]): ItemId | null {
    let rem = amount;
    let firstUsed: ItemId | null = null;
    const match = (sid: ItemId) => (alts ? alts.includes(sid) : sid === id);
    for (let i = 0; i < 36; i++) {
      const s = this.getInvSlot(i);
      if (match(s.id) && rem > 0) {
        if (!firstUsed) firstUsed = s.id;
        const take = Math.min(s.count, rem);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) {
          s.id = ItemId.Air;
          s.enchant = undefined;
        }
      }
    }
    return firstUsed;
  }

  private addItem(id: ItemId, count: number, enchant?: string): boolean {
    if (!id || count <= 0) return false;
    const stackable = this.isStackable(id) && !enchant;

    if (stackable) {
      for (let i = 0; i < 36; i++) {
        const s = this.getInvSlot(i);
        if (s.id === id && s.count < 64) {
          const addAmt = Math.min(64 - s.count, count);
          s.count += addAmt;
          count -= addAmt;
          if (count <= 0) {
            this.syncHeldVisual();
            return true;
          }
        }
      }
    }
    for (let i = 0; i < 36; i++) {
      const s = this.getInvSlot(i);
      if (s.id === ItemId.Air || s.count <= 0) {
        s.id = id;
        s.count = Math.min(64, count);
        s.enchant = enchant;
        this.syncHeldVisual();
        return true;
      }
    }
    return false;
  }

  private openCraftBoard(tab: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade', gridSize: 2 | 3) {
    this.boardTab = tab;
    this.craftGridSize = gridSize;
    this.craftPage = 0;
    this.selectedInvIdx = null;
    this.craftBoardOpen = true;
    this.craftBoardMesh.visible = true;
    this.drawCraftBoard();
  }

  private closeCraftBoard(returnItems = true) {
    if (returnItems) this.returnBoardItemsToInventory();
    this.craftBoardOpen = false;
    if (this.craftBoardMesh) this.craftBoardMesh.visible = false;
    this.selectedInvIdx = null;
  }

  private returnBoardItemsToInventory() {
    for (const s of this.craftGrid) {
      if (s.id && s.count > 0) this.addItem(s.id, s.count, s.enchant);
      s.id = ItemId.Air;
      s.count = 0;
      s.enchant = undefined;
    }
    if (this.smeltInput.id && this.smeltInput.count > 0) {
      this.addItem(this.smeltInput.id, this.smeltInput.count);
      this.smeltInput = { id: ItemId.Air, count: 0 };
    }
    if (this.smeltFuel.id && this.smeltFuel.count > 0) {
      this.addItem(this.smeltFuel.id, this.smeltFuel.count);
      this.smeltFuel = { id: ItemId.Air, count: 0 };
    }
    if (this.enchantGearSlot.id && this.enchantGearSlot.count > 0) {
      this.addItem(this.enchantGearSlot.id, this.enchantGearSlot.count, this.enchantGearSlot.enchant);
      this.enchantGearSlot = { id: ItemId.Air, count: 0 };
    }
  }

  private returnCraftGridOnly() {
    for (const s of this.craftGrid) {
      if (s.id && s.count > 0) this.addItem(s.id, s.count, s.enchant);
      s.id = ItemId.Air;
      s.count = 0;
      s.enchant = undefined;
    }
  }

  private matchActiveCraftGrid() {
    const ids =
      this.craftGridSize === 2
        ? [this.craftGrid[0].id, this.craftGrid[1].id, this.craftGrid[3].id, this.craftGrid[4].id]
        : this.craftGrid.map((s) => s.id);
    const res = matchCraftingGrid(ids, this.craftGridSize);
    if (!res) return null;
    if (this.craftGridSize === 2) {
      const map2 = [0, 1, 3, 4];
      return { recipe: res.recipe, consumedSlots: res.consumedSlots.map((i) => map2[i]) };
    }
    return res;
  }

  private craftFromBoxes(): boolean {
    const match = this.matchActiveCraftGrid();
    if (!match) return false;
    for (const idx of match.consumedSlots) {
      const slot = this.craftGrid[idx];
      slot.count--;
      if (slot.count <= 0) {
        slot.id = ItemId.Air;
        slot.enchant = undefined;
      }
    }
    this.addItem(match.recipe.out, match.recipe.count);
    sound.playCraft();
    this.buzz(this.ctr.right, 0.7, 50);
    this.toastText = `Crafted ${ITEMS[match.recipe.out]?.name}!`;
    this.toastTimer = 1.8;
    this.syncHeldVisual();
    this.wristHudDirty = true;
    this.saveCurrentWorld();
    return true;
  }

  private autoFillRecipeIntoGrid(rec: Recipe): boolean {
    if (rec.requiresTable && this.craftGridSize < 3) {
      this.toastText = 'Needs 3x3 Crafting Table!';
      this.toastTimer = 2.0;
      this.wristHudDirty = true;
      return false;
    }
    this.returnCraftGridOnly();

    // Verify all ingredients exist
    const tempCounts = new Map<ItemId, number>();
    for (let i = 0; i < 36; i++) {
      const s = this.getInvSlot(i);
      if (s.id && s.count > 0) tempCounts.set(s.id, (tempCounts.get(s.id) || 0) + s.count);
    }

    const canSatisfy = rec.ingredients.every((ing) => this.countItem(ing.id, ing.alts) >= ing.count);
    if (!canSatisfy) {
      this.toastText = 'Missing ingredients for recipe';
      this.toastTimer = 1.6;
      this.wristHudDirty = true;
      return false;
    }

    if (rec.pattern && rec.key) {
      for (let r = 0; r < rec.pattern.length; r++) {
        const rowStr = rec.pattern[r];
        for (let c = 0; c < rowStr.length; c++) {
          const ch = rowStr[c];
          if (ch === ' ') continue;
          const spec = rec.key[ch];
          if (spec === undefined) continue;
          const alts = Array.isArray(spec) ? spec : [spec];
          const used = this.consumeItem(alts[0], 1, alts);
          if (used) this.craftGrid[r * 3 + c] = { id: used, count: 1 };
        }
      }
    } else if (rec.shapeless) {
      const slotsOrder = this.craftGridSize === 2 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
      for (let i = 0; i < rec.shapeless.length; i++) {
        const spec = rec.shapeless[i];
        const alts = Array.isArray(spec) ? spec : [spec];
        const used = this.consumeItem(alts[0], 1, alts);
        if (used) this.craftGrid[slotsOrder[i]] = { id: used, count: 1 };
      }
    }
    sound.playPickup();
    this.syncHeldVisual();
    this.wristHudDirty = true;
    return true;
  }

  private findSmeltMatch(inputId: ItemId) {
    return SMELT_RECIPES.find((r) => r.input === inputId) || null;
  }

  private smeltFromBoxes(): boolean {
    const rec = this.findSmeltMatch(this.smeltInput.id);
    if (!rec || this.smeltInput.count < 1 || !this.smeltFuel.id || this.smeltFuel.count < 1) return false;
    this.smeltInput.count--;
    if (this.smeltInput.count <= 0) this.smeltInput.id = ItemId.Air;
    this.smeltFuel.count--;
    if (this.smeltFuel.count <= 0) this.smeltFuel.id = ItemId.Air;

    this.addItem(rec.out, rec.count);
    this.xp += rec.xp;
    sound.playCraft();
    this.buzz(this.ctr.right, 0.7, 50);
    this.toastText = `Smelted ${ITEMS[rec.out]?.name}!`;
    this.toastTimer = 1.8;
    this.syncHeldVisual();
    this.wristHudDirty = true;
    this.saveCurrentWorld();
    return true;
  }

  private enchantGear(tier: 1 | 2 | 3): boolean {
    if (!this.enchantGearSlot.id) return false;
    const costXp = tier === 1 ? 5 : tier === 2 ? 15 : 30;
    const costLapis = tier;
    if (this.mode === 'survival') {
      if (this.xp < costXp || this.countItem(ItemId.LapisLazuli) < costLapis) {
        this.toastText = `Need ${costXp} XP & ${costLapis} Lapis`;
        this.toastTimer = 2.0;
        this.wristHudDirty = true;
        return false;
      }
      this.xp -= costXp;
      this.consumeItem(ItemId.LapisLazuli, costLapis);
    }
    const label = tier === 1 ? 'I' : tier === 2 ? 'II' : 'III';
    this.enchantGearSlot.enchant = label;
    this.addItem(this.enchantGearSlot.id, 1, label);
    this.enchantGearSlot = { id: ItemId.Air, count: 0 };
    sound.playEnchant();
    this.buzz(this.ctr.right, 0.85, 80);
    this.toastText = `Enchanted (${label})!`;
    this.toastTimer = 2.2;
    this.wristHudDirty = true;
    this.saveCurrentWorld();
    return true;
  }

  // ---------- Wrist HUD & Floating Interactive Box Board ----------

  private drawTileIcon(ctx: CanvasRenderingContext2D, itemId: ItemId, x: number, y: number, size: number) {
    if (!itemId) return;
    const t = ITEMS[itemId]?.tiles?.[1] ?? 0;
    ctx.drawImage(
      this.atlas.atlasCanvas,
      (t % ATLAS_COLS) * 16,
      Math.floor(t / ATLAS_COLS) * 16,
      16,
      16,
      x,
      y,
      size,
      size
    );
  }

  private drawPixelStatusRow(
    ctx: CanvasRenderingContext2D,
    kind: 'heart' | 'hunger' | 'armor',
    x: number,
    y: number,
    value20: number,
    px = 2,
    stride = 16
  ) {
    const mask =
      kind === 'heart'
        ? [
            '.##...##.',
            '#HR#.#RR#',
            '#HRRRRRR#',
            '#RRRRRRR#',
            '#RRRRRRD#',
            '.#RRRRD#.',
            '..#RRD#..',
            '...#R#...',
            '....#....',
          ]
        : kind === 'hunger'
        ? [
            '.####....',
            '#LLLL#...',
            '#LLMMM#..',
            '#LMMMM#..',
            '#MMMMS##.',
            '.#SS##B#.',
            '..##.#BG#',
            '......###',
            '.........',
          ]
        : [
            '.##...##.',
            '#WA#.#AW#',
            '#WAA#AAW#',
            '#WAAAAAA#',
            '#KAAAAAK#',
            '.#KAAAK#.',
            '.#KAAAK#.',
            '.#KKKKK#.',
            '..#####..',
          ];

    const palette: Record<string, string> =
      kind === 'heart'
        ? { H: '#ffd8d8', R: '#ef1a1a', D: '#b31212' }
        : kind === 'hunger'
        ? { L: '#eb8c3f', M: '#b8501c', S: '#7c2d12', B: '#f1f5f9', G: '#cbd5e1' }
        : { W: '#eef2f6', A: '#bcc5d1', K: '#7b8594' };

    const clamped = Math.max(0, Math.min(20, Math.round(value20)));
    for (let i = 0; i < 10; i++) {
      const fill = Math.max(0, Math.min(2, clamped - i * 2));
      const ix = x + i * stride;
      for (let r = 0; r < 9; r++) {
        const rowStr = mask[r];
        for (let c = 0; c < 9; c++) {
          const ch = rowStr[c];
          if (ch === '.') continue;
          if (ch === '#') {
            ctx.fillStyle = '#090a0d';
          } else if (fill === 0 || (fill === 1 && c > 4)) {
            ctx.fillStyle = '#22252b';
          } else {
            ctx.fillStyle = palette[ch] || '#ffffff';
          }
          ctx.fillRect(ix + c * px, y + r * px, px, px);
        }
      }
    }
  }

  private drawWristHud(isNight: boolean) {
    const ctx = this.wristCtx;
    ctx.clearRect(0, 0, 416, 196);
    ctx.fillStyle = 'rgba(15, 19, 27, 0.94)';
    ctx.fillRect(0, 0, 416, 196);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 414, 194);

    const armorPts = this.getTotalArmorPoints();
    const hpVal = Math.max(0, Math.min(20, Math.ceil(this.hp)));
    const hungerVal = Math.max(0, Math.min(20, Math.ceil(this.hunger)));

    if (this.mode === 'survival') {
      this.drawPixelStatusRow(ctx, 'armor', 10, 6, armorPts, 2, 16);
      this.drawPixelStatusRow(ctx, 'heart', 10, 25, hpVal, 2, 16);
      this.drawPixelStatusRow(ctx, 'hunger', 10, 44, hungerVal, 2, 16);

      const lvl = Math.floor(this.xp / 20);
      const frac = (this.xp % 20) / 20;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(10, 66, 162, 6);
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(10, 66, Math.round(162 * frac), 6);
      ctx.fillStyle = '#bef264';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`Lv${lvl}`, 178, 72);

      ctx.fillStyle = '#9ca3af';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`HP ${hpVal} · ARM ${armorPts} · FOOD ${hungerVal}`, 216, 62);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`CREATIVE${this.isFlying ? ' · FLYING' : ''}`, 12, 32);
    }

    ctx.fillStyle = '#273040';
    ctx.fillRect(216, 8, 92, 34);
    ctx.strokeStyle = '#9ca3af';
    ctx.strokeRect(216, 8, 92, 34);
    ctx.fillStyle = '#f3f4f6';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('PAUSE', 238, 30);

    ctx.fillStyle = this.craftBoardOpen ? '#f59e0b' : '#263042';
    ctx.fillRect(314, 8, 94, 34);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(314, 8, 94, 34);
    ctx.fillStyle = this.craftBoardOpen ? '#111827' : '#fbbf24';
    ctx.fillText(this.mode === 'creative' ? 'BLOCKS' : 'MENU', 334, 30);

    ctx.fillStyle = this.aimPrompt ? '#fde68a' : '#d6d3d1';
    ctx.font = '13px sans-serif';
    const biome = this.world.getBiomeAt(this.rig.position.x, this.rig.position.z);
    const heldName = ITEMS[this.hotbar[this.selectedSlot]?.id]?.name || 'Bare Fist';
    const dimTag = this.world.dimension === 'nether' ? 'Nether' : this.world.dimension === 'end' ? 'The End' : isNight ? 'Night' : 'Day';
    const runTag =
      this.armRunEnergy > 0.16
        ? this.isSprinting
          ? ' · SPRINTING (Arms)'
          : ' · RUNNING (Arms)'
        : this.runPoseReady
        ? ' · Run Pose Ready'
        : '';
    ctx.fillText(this.toastText || this.aimPrompt || `${biome} · ${dimTag} · ${heldName}${runTag}`, 12, 91);

    for (let i = 0; i < 9; i++) {
      const x = 12 + i * 44;
      const y = 104;
      ctx.fillStyle = i === this.selectedSlot ? '#f59e0b' : '#374151';
      ctx.fillRect(x - 2, y - 2, 40, 40);
      ctx.fillStyle = '#11151d';
      ctx.fillRect(x, y, 36, 36);

      const sl = this.hotbar[i];
      if (sl?.id) {
        this.drawTileIcon(ctx, sl.id, x + 3, y + 3, 30);
        if (sl.enchant) {
          ctx.fillStyle = '#c084fc';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('★', x + 24, y + 12);
        }
        if (sl.count > 1 && this.mode === 'survival') {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px monospace';
          ctx.fillText(String(sl.count), x + 3, y + 33);
        }
      }
    }

    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    const boss = this.getActiveBossBar();
    const dragonNote = boss
      ? `${boss.name} HP: ${boss.hp}/${boss.maxHp}`
      : 'Aim at Craft Table / Grip block to place or eat food';
    ctx.fillText(dragonNote, 12, 174);
    this.wristTex.needsUpdate = true;
  }

  private pushBoardBtn(id: string, x: number, y: number, w: number, h: number, onClick: () => void) {
    this.boardButtons.push({ id, x, y, w, h, onClick });
  }

  private drawBoxSlot(
    ctx: CanvasRenderingContext2D,
    id: string,
    x: number,
    y: number,
    size: number,
    slot: InventorySlot | null,
    selected: boolean,
    accent: string | null,
    onClick: () => void,
    placeholder?: string
  ) {
    const hovered = this.boardHoverId === id;
    this.pushBoardBtn(id, x, y, size, size, onClick);

    ctx.fillStyle = selected ? '#422006' : hovered ? '#2b3648' : '#141923';
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = selected ? '#fbbf24' : hovered ? '#93c5fd' : accent || '#374151';
    ctx.lineWidth = selected || hovered ? 2.5 : 1.5;
    ctx.strokeRect(x, y, size, size);

    if (slot?.id && slot.count > 0) {
      this.drawTileIcon(ctx, slot.id, x + 5, y + 5, size - 10);
      if (slot.enchant) {
        ctx.fillStyle = '#d8b4fe';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('★', x + size - 11, y + 11);
      }
      if (slot.count > 1) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(String(slot.count), x + 4, y + size - 4);
      }
    } else if (placeholder) {
      ctx.fillStyle = '#4b5563';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(placeholder, x + 5, y + size / 2 + 4);
    }
  }

  private drawInventorySection(ctx: CanvasRenderingContext2D, startY: number, onClickSlot: (invIdx: number) => void) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = 'bold 12px sans-serif';
    const selName =
      this.selectedInvIdx !== null && this.getInvSlot(this.selectedInvIdx).id
        ? ITEMS[this.getInvSlot(this.selectedInvIdx).id]?.name
        : 'Tap item below, then tap a Box above!';
    ctx.fillText(`INVENTORY · ${selName}`, 18, startY - 6);

    const box = 46;
    const gap = 8;
    // 3 rows of Backpack (27 slots) + 1 row of Hotbar (9 slots)
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        const invIdx = r < 3 ? 9 + r * 9 + c : c;
        const sl = this.getInvSlot(invIdx);
        const x = 18 + c * (box + gap);
        const y = startY + r * (box + 6) + (r === 3 ? 6 : 0);
        const isHotbar = r === 3;
        this.drawBoxSlot(
          ctx,
          `inv_${invIdx}`,
          x,
          y,
          box,
          sl,
          this.selectedInvIdx === invIdx,
          isHotbar ? '#b45309' : null,
          () => onClickSlot(invIdx)
        );
      }
    }
  }

  private drawCraftBoard() {
    const ctx = this.craftCtx;
    this.boardButtons = [];
    ctx.clearRect(0, 0, BOARD_W, BOARD_H);
    ctx.fillStyle = 'rgba(13, 17, 25, 0.97)';
    ctx.fillRect(0, 0, BOARD_W, BOARD_H);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, BOARD_W - 4, BOARD_H - 4);

    if (this.mode === 'creative') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('CREATIVE INVENTORY', 18, 36);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '13px sans-serif';
      ctx.fillText('Point or poke item to equip · Double-tap A to Fly', 18, 56);

      const maxP = Math.ceil(CREATIVE_PALETTE.length / 28) - 1;
      const drawNav = (id: string, x: number, label: string, enabled: boolean, fn: () => void) => {
        const hov = this.boardHoverId === id;
        this.pushBoardBtn(id, x, 14, 52, 40, fn);
        ctx.fillStyle = hov ? '#374151' : '#1f2937';
        ctx.fillRect(x, 14, 52, 40);
        ctx.fillStyle = enabled ? '#f9fafb' : '#4b5563';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(label, x + 19, 41);
      };
      drawNav('cr_prev', 488, '<', this.craftPage > 0, () => {
        this.craftPage = Math.max(0, this.craftPage - 1);
      });
      drawNav('cr_next', 548, '>', this.craftPage < maxP, () => {
        this.craftPage = Math.min(maxP, this.craftPage + 1);
      });
      drawNav('cr_close', 598, '✕', true, () => this.closeCraftBoard(false));

      const offSlot = this.armorSlots[4];
      this.drawBoxSlot(
        ctx,
        'cr_offhand',
        412,
        8,
        54,
        offSlot,
        false,
        '#fbbf24',
        () => {
          const held = this.hotbar[this.selectedSlot];
          if (held && (held.id === ItemId.Arrow || held.id === ItemId.Shield || held.id === ItemId.TotemOfUndying)) {
            this.armorSlots[4] = { id: held.id, count: held.id === ItemId.Arrow ? 64 : 1 };
            sound.playArmorEquip(held.id);
          } else if (offSlot?.id) {
            this.armorSlots[4] = { id: ItemId.Air, count: 0 };
            sound.playPickup();
          } else {
            this.armorSlots[4] = { id: ItemId.Arrow, count: 64 };
            sound.playArmorEquip(ItemId.Arrow);
          }
          this.syncHeldVisual();
        },
        '2ND HAND'
      );

      const start = this.craftPage * 28;
      for (let i = 0; i < 28; i++) {
        const idx = start + i;
        if (idx >= CREATIVE_PALETTE.length) break;
        const item = CREATIVE_PALETTE[idx];
        const col = i % 7;
        const row = Math.floor(i / 7);
        const x = 16 + col * 88;
        const y = 74 + row * 102;
        const bid = `cr_${idx}`;
        const hovered = this.boardHoverId === bid;

        this.pushBoardBtn(bid, x, y, 82, 92, () => {
          this.hotbar[this.selectedSlot] = { id: item, count: ITEMS[item]?.placeable ? 64 : 16 };
          if (item === ItemId.Arrow || (item === ItemId.Bow && !this.armorSlots[4]?.id)) {
            this.armorSlots[4] = { id: ItemId.Arrow, count: 64 };
          }
          this.syncHeldVisual();
          this.wristHudDirty = true;
          sound.playPickup();
        });

        ctx.fillStyle = hovered ? '#2d3748' : '#1b2434';
        ctx.fillRect(x, y, 82, 92);
        ctx.strokeStyle = hovered ? '#38bdf8' : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = hovered ? 2 : 1;
        ctx.strokeRect(x, y, 82, 92);

        this.drawTileIcon(ctx, item, x + 17, y + 10, 48);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '11px sans-serif';
        ctx.fillText((ITEMS[item]?.name || '').slice(0, 12), x + 5, y + 80);
      }
      this.craftTex.needsUpdate = true;
      return;
    }

    // Top Tabs Bar
    const tabs: { id: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade'; label: string; x: number; w: number }[] = [
      { id: 'craft', label: this.craftGridSize === 3 ? 'CRAFT 3×3' : 'CRAFT 2×2', x: 14, w: 102 },
      { id: 'smelt', label: 'SMELT', x: 120, w: 82 },
      { id: 'chest', label: 'CHEST', x: 206, w: 82 },
      { id: 'enchant', label: 'ENCHANT', x: 292, w: 98 },
      { id: 'gear', label: 'GEAR', x: 394, w: 78 },
      { id: 'trade', label: 'TRADE', x: 476, w: 86 },
    ];
    for (const tb of tabs) {
      const active = this.boardTab === tb.id;
      const hov = this.boardHoverId === `tab_${tb.id}`;
      this.pushBoardBtn(`tab_${tb.id}`, tb.x, 12, tb.w, 38, () => {
        this.boardTab = tb.id;
        this.craftPage = 0;
        this.selectedInvIdx = null;
      });
      ctx.fillStyle = active ? '#f59e0b' : hov ? '#334155' : '#1f2937';
      ctx.fillRect(tb.x, 12, tb.w, 38);
      ctx.fillStyle = active ? '#111827' : '#e5e7eb';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(tb.label, tb.x + 11, 36);
    }

    const closeHov = this.boardHoverId === 'btn_close';
    this.pushBoardBtn('btn_close', 574, 12, 50, 38, () => this.closeCraftBoard(true));
    ctx.fillStyle = closeHov ? '#dc2626' : '#7f1d1d';
    ctx.fillRect(574, 12, 50, 38);
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('✕', 591, 37);

    // Common inventory box click handler for inserting into selected tab
    const defaultInvClick = (invIdx: number) => {
      if (this.boardTab === 'chest') {
        const src = this.getInvSlot(invIdx);
        if (!src.id) return;
        const emptyChest = this.chestItems.find((s) => !s.id || (this.isStackable(src.id) && s.id === src.id && s.count < 64));
        if (emptyChest) {
          if (!emptyChest.id) {
            emptyChest.id = src.id;
            emptyChest.count = 1;
            emptyChest.enchant = src.enchant;
          } else {
            emptyChest.count++;
          }
          src.count--;
          if (src.count <= 0) {
            src.id = ItemId.Air;
            src.enchant = undefined;
          }
          this.syncHeldVisual();
          sound.playPickup();
        }
        return;
      }
      if (this.boardTab === 'gear') {
        if (this.equipArmorFromHotbarSlot(invIdx)) return;
      }

      if (this.selectedInvIdx !== null && this.selectedInvIdx !== invIdx) {
        const a = this.getInvSlot(this.selectedInvIdx);
        const b = this.getInvSlot(invIdx);
        if (a.id === b.id && this.isStackable(a.id) && a.count + b.count <= 64) {
          b.count += a.count;
          a.id = ItemId.Air;
          a.count = 0;
          a.enchant = undefined;
        } else {
          const tempId = a.id;
          const tempCnt = a.count;
          const tempEnch = a.enchant;
          a.id = b.id;
          a.count = b.count;
          a.enchant = b.enchant;
          b.id = tempId;
          b.count = tempCnt;
          b.enchant = tempEnch;
        }
        this.selectedInvIdx = null;
        this.syncHeldVisual();
        sound.playPickup();
        this.wristHudDirty = true;
        return;
      }

      this.selectedInvIdx = this.selectedInvIdx === invIdx ? null : invIdx;
    };

    if (this.boardTab === 'craft') {
      const boxS = 50;
      const gap = 5;
      const gridOriginX = 20;
      const gridOriginY = 68;
      const activeIndices = this.craftGridSize === 2 ? new Set([0, 1, 3, 4]) : new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);

      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const idx = r * 3 + c;
          if (!activeIndices.has(idx)) continue;
          const x = gridOriginX + c * (boxS + gap);
          const y = gridOriginY + r * (boxS + gap);
          this.drawBoxSlot(ctx, `cgrid_${idx}`, x, y, boxS, this.craftGrid[idx], false, '#f59e0b', () => {
            const gSlot = this.craftGrid[idx];
            if (this.selectedInvIdx !== null) {
              const inv = this.getInvSlot(this.selectedInvIdx);
              if (inv.id && inv.count > 0) {
                if (gSlot.id && gSlot.id !== inv.id) {
                  this.addItem(gSlot.id, gSlot.count, gSlot.enchant);
                  gSlot.id = ItemId.Air;
                  gSlot.count = 0;
                }
                if (!gSlot.id) {
                  gSlot.id = inv.id;
                  gSlot.count = 1;
                  gSlot.enchant = inv.enchant;
                } else if (this.isStackable(inv.id) && gSlot.count < 64) {
                  gSlot.count++;
                }
                inv.count--;
                if (inv.count <= 0) {
                  inv.id = ItemId.Air;
                  inv.enchant = undefined;
                  this.selectedInvIdx = null;
                }
                this.syncHeldVisual();
                sound.playPickup();
                return;
              }
            }
            if (gSlot.id && gSlot.count > 0) {
              this.addItem(gSlot.id, gSlot.count, gSlot.enchant);
              gSlot.id = ItemId.Air;
              gSlot.count = 0;
              gSlot.enchant = undefined;
              this.syncHeldVisual();
              sound.playPickup();
            }
          });
        }
      }

      // Arrow -> Output Box -> CRAFT & CLEAR buttons
      const match = this.matchActiveCraftGrid();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('→', 190, 148);

      const outSlot: InventorySlot | null = match ? { id: match.recipe.out, count: match.recipe.count } : null;
      this.drawBoxSlot(ctx, 'craft_out_box', 224, 108, 60, outSlot, Boolean(match), match ? '#22c55e' : '#4b5563', () => {
        if (match) this.craftFromBoxes();
      });

      const canCraftNow = Boolean(match);
      const craftBtnHov = this.boardHoverId === 'btn_do_craft';
      this.pushBoardBtn('btn_do_craft', 200, 178, 108, 38, () => {
        if (canCraftNow) this.craftFromBoxes();
      });
      ctx.fillStyle = canCraftNow ? (craftBtnHov ? '#16a34a' : '#15803d') : '#1f2937';
      ctx.fillRect(200, 178, 108, 38);
      ctx.strokeStyle = canCraftNow ? '#4ade80' : '#374151';
      ctx.strokeRect(200, 178, 108, 38);
      ctx.fillStyle = canCraftNow ? '#ffffff' : '#6b7280';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('CRAFT!', 225, 202);

      const clearHov = this.boardHoverId === 'btn_clear_grid';
      this.pushBoardBtn('btn_clear_grid', 200, 68, 108, 30, () => {
        this.returnCraftGridOnly();
        this.syncHeldVisual();
      });
      ctx.fillStyle = clearHov ? '#334155' : '#1e293b';
      ctx.fillRect(200, 68, 108, 30);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('CLEAR BOXES', 214, 88);

      // Right Side: Recipe Book Auto-Fill Helper
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('RECIPE GUIDE (Tap to fill boxes)', 326, 76);

      const perPage = 4;
      const maxP = Math.ceil(RECIPES.length / perPage) - 1;
      this.pushBoardBtn('rec_prev', 554, 58, 32, 26, () => {
        this.craftPage = Math.max(0, this.craftPage - 1);
      });
      this.pushBoardBtn('rec_next', 592, 58, 32, 26, () => {
        this.craftPage = Math.min(maxP, this.craftPage + 1);
      });
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(554, 58, 32, 26);
      ctx.fillRect(592, 58, 32, 26);
      ctx.fillStyle = '#f9fafb';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('<', 565, 76);
      ctx.fillText('>', 603, 76);

      const start = this.craftPage * perPage;
      for (let i = 0; i < perPage; i++) {
        const rIdx = start + i;
        if (rIdx >= RECIPES.length) break;
        const rec = RECIPES[rIdx];
        const y = 90 + i * 36;
        const canFill =
          (!rec.requiresTable || this.craftGridSize === 3) &&
          rec.ingredients.every((ing) => this.countItem(ing.id, ing.alts) >= ing.count);
        const hov = this.boardHoverId === `rbook_${rIdx}`;

        this.pushBoardBtn(`rbook_${rIdx}`, 326, y, 298, 32, () => {
          this.autoFillRecipeIntoGrid(rec);
        });
        ctx.fillStyle = hov ? '#293548' : canFill ? '#182436' : '#11151d';
        ctx.fillRect(326, y, 298, 32);
        ctx.strokeStyle = canFill ? 'rgba(245,158,11,0.5)' : 'rgba(255,255,255,0.08)';
        ctx.strokeRect(326, y, 298, 32);
        this.drawTileIcon(ctx, rec.out, 330, y + 4, 24);
        ctx.fillStyle = canFill ? '#f9fafb' : '#6b7280';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`${ITEMS[rec.out]?.name} ×${rec.count}`, 360, y + 14);
        ctx.fillStyle = canFill ? '#fde68a' : '#9ca3af';
        ctx.font = '10px sans-serif';
        const reqStr = rec.ingredients.map((g) => `${ITEMS[g.id]?.name.split(' ').pop()}×${g.count}`).join(' + ');
        ctx.fillText(rec.requiresTable && this.craftGridSize < 3 ? `[3×3 Table] ${reqStr}` : reqStr, 360, y + 27);
      }

      this.drawInventorySection(ctx, 272, defaultInvClick);
    } else if (this.boardTab === 'smelt') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('FURNACE: Tap Inventory -> Tap Input & Fuel -> Tap SMELT', 20, 78);

      this.drawBoxSlot(
        ctx,
        'smelt_in',
        42,
        104,
        58,
        this.smeltInput,
        false,
        '#f59e0b',
        () => {
          if (this.selectedInvIdx !== null) {
            const inv = this.getInvSlot(this.selectedInvIdx);
            if (inv.id && inv.count > 0) {
              if (this.smeltInput.id && this.smeltInput.id !== inv.id) {
                this.addItem(this.smeltInput.id, this.smeltInput.count);
                this.smeltInput = { id: ItemId.Air, count: 0 };
              }
              if (!this.smeltInput.id) this.smeltInput = { id: inv.id, count: 1 };
              else this.smeltInput.count++;
              inv.count--;
              if (inv.count <= 0) {
                inv.id = ItemId.Air;
                this.selectedInvIdx = null;
              }
              this.syncHeldVisual();
              sound.playPickup();
              return;
            }
          }
          if (this.smeltInput.id) {
            this.addItem(this.smeltInput.id, this.smeltInput.count);
            this.smeltInput = { id: ItemId.Air, count: 0 };
            this.syncHeldVisual();
          }
        },
        'ORE/RAW'
      );

      this.drawBoxSlot(
        ctx,
        'smelt_fuel',
        42,
        174,
        58,
        this.smeltFuel,
        false,
        '#ef4444',
        () => {
          if (this.selectedInvIdx !== null) {
            const inv = this.getInvSlot(this.selectedInvIdx);
            if (inv.id && inv.count > 0) {
              if (!ITEMS[inv.id]?.fuelValue) {
                this.toastText = 'Use Coal/Charcoal/Planks/Logs as Fuel';
                this.toastTimer = 1.6;
                this.wristHudDirty = true;
                return;
              }
              if (this.smeltFuel.id && this.smeltFuel.id !== inv.id) {
                this.addItem(this.smeltFuel.id, this.smeltFuel.count);
                this.smeltFuel = { id: ItemId.Air, count: 0 };
              }
              if (!this.smeltFuel.id) this.smeltFuel = { id: inv.id, count: 1 };
              else this.smeltFuel.count++;
              inv.count--;
              if (inv.count <= 0) {
                inv.id = ItemId.Air;
                this.selectedInvIdx = null;
              }
              this.syncHeldVisual();
              sound.playPickup();
              return;
            }
          }
          if (this.smeltFuel.id) {
            this.addItem(this.smeltFuel.id, this.smeltFuel.count);
            this.smeltFuel = { id: ItemId.Air, count: 0 };
            this.syncHeldVisual();
          }
        },
        'FUEL'
      );

      const sMatch = this.findSmeltMatch(this.smeltInput.id);
      const canSmelt = Boolean(sMatch && this.smeltInput.count >= 1 && this.smeltFuel.id && this.smeltFuel.count >= 1);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('→', 120, 165);

      const outSmelt: InventorySlot | null = sMatch ? { id: sMatch.out, count: sMatch.count } : null;
      this.drawBoxSlot(ctx, 'smelt_out_box', 162, 134, 60, outSmelt, canSmelt, canSmelt ? '#22c55e' : '#4b5563', () => {
        if (canSmelt) this.smeltFromBoxes();
      });

      this.pushBoardBtn('btn_do_smelt', 238, 144, 118, 42, () => {
        if (canSmelt) this.smeltFromBoxes();
      });
      ctx.fillStyle = canSmelt ? '#15803d' : '#1f2937';
      ctx.fillRect(238, 144, 118, 42);
      ctx.strokeStyle = canSmelt ? '#4ade80' : '#374151';
      ctx.strokeRect(238, 144, 118, 42);
      ctx.fillStyle = canSmelt ? '#ffffff' : '#6b7280';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('SMELT', 268, 170);

      // Quick Smelt List on right
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.fillText('Or tap a Smelt item you own:', 374, 100);
      let shown = 0;
      for (const rec of SMELT_RECIPES) {
        if (this.countItem(rec.input) <= 0) continue;
        const y = 110 + shown * 30;
        this.pushBoardBtn(`qsmelt_${rec.id}`, 374, y, 248, 26, () => {
          if (this.smeltInput.id) this.addItem(this.smeltInput.id, this.smeltInput.count);
          this.consumeItem(rec.input, 1);
          this.smeltInput = { id: rec.input, count: 1 };
          if (!this.smeltFuel.id) {
            const fuels = [ItemId.Coal, ItemId.Charcoal, ItemId.Planks, ItemId.Log];
            for (const f of fuels) {
              if (this.countItem(f) > 0) {
                this.consumeItem(f, 1);
                this.smeltFuel = { id: f, count: 1 };
                break;
              }
            }
          }
        });
        ctx.fillStyle = '#1b2434';
        ctx.fillRect(374, y, 248, 26);
        this.drawTileIcon(ctx, rec.out, 378, y + 3, 20);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '12px sans-serif';
        ctx.fillText(`${ITEMS[rec.input]?.name} -> ${ITEMS[rec.out]?.name}`, 404, y + 17);
        shown++;
        if (shown >= 4) break;
      }

      this.drawInventorySection(ctx, 272, defaultInvClick);
    } else if (this.boardTab === 'chest') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('CHEST STORAGE (Tap item to move between Chest & Inventory)', 20, 74);

      const box = 46;
      const gap = 8;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 9; c++) {
          const idx = r * 9 + c;
          const x = 18 + c * (box + gap);
          const y = 86 + r * (box + 6);
          const sl = this.chestItems[idx];
          this.drawBoxSlot(ctx, `chest_${idx}`, x, y, box, sl, false, '#92400e', () => {
            if (sl.id && sl.count > 0) {
              if (this.addItem(sl.id, sl.count, sl.enchant)) {
                sl.id = ItemId.Air;
                sl.count = 0;
                sl.enchant = undefined;
                sound.playPickup();
              }
            }
          });
        }
      }

      this.drawInventorySection(ctx, 272, defaultInvClick);
    } else if (this.boardTab === 'enchant') {
      ctx.fillStyle = '#c084fc';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`ENCHANTING TABLE · Your XP: ${this.xp} · Lapis: ${this.countItem(ItemId.LapisLazuli)}`, 20, 78);

      this.drawBoxSlot(
        ctx,
        'ench_gear',
        34,
        110,
        64,
        this.enchantGearSlot,
        false,
        '#a855f7',
        () => {
          if (this.selectedInvIdx !== null) {
            const inv = this.getInvSlot(this.selectedInvIdx);
            const def = ITEMS[inv.id];
            const enchantable =
              inv.id &&
              (def?.pickTier || def?.swordDamage || def?.axeSpeed || def?.armorPoints || inv.id === ItemId.Bow);
            if (enchantable) {
              if (this.enchantGearSlot.id) this.addItem(this.enchantGearSlot.id, 1, this.enchantGearSlot.enchant);
              this.enchantGearSlot = { id: inv.id, count: 1, enchant: inv.enchant };
              inv.count--;
              if (inv.count <= 0) {
                inv.id = ItemId.Air;
                this.selectedInvIdx = null;
              }
              this.syncHeldVisual();
              sound.playPickup();
              return;
            }
          }
          if (this.enchantGearSlot.id) {
            this.addItem(this.enchantGearSlot.id, 1, this.enchantGearSlot.enchant);
            this.enchantGearSlot = { id: ItemId.Air, count: 0 };
            this.syncHeldVisual();
          }
        },
        'GEAR'
      );

      const tiers: { tier: 1 | 2 | 3; label: string; cost: string; y: number }[] = [
        { tier: 1, label: 'Level I (+Damage / Mining Speed)', cost: '5 XP + 1 Lapis', y: 100 },
        { tier: 2, label: 'Level II (+Stronger Bonus)', cost: '15 XP + 2 Lapis', y: 146 },
        { tier: 3, label: 'Level III (+Master Enchant)', cost: '30 XP + 3 Lapis', y: 192 },
      ];
      for (const tr of tiers) {
        const bid = `ench_lv_${tr.tier}`;
        const hov = this.boardHoverId === bid;
        const can = Boolean(this.enchantGearSlot.id);
        this.pushBoardBtn(bid, 128, tr.y, 488, 38, () => this.enchantGear(tr.tier));
        ctx.fillStyle = can ? (hov ? '#581c87' : '#3b0764') : '#161b26';
        ctx.fillRect(128, tr.y, 488, 38);
        ctx.strokeStyle = can ? '#c084fc' : '#374151';
        ctx.strokeRect(128, tr.y, 488, 38);
        ctx.fillStyle = can ? '#f3e8ff' : '#6b7280';
        ctx.font = 'bold 14px sans-serif';
        ctx.fillText(tr.label, 144, tr.y + 24);
        ctx.fillStyle = '#e9d5ff';
        ctx.fillText(tr.cost, 494, tr.y + 24);
      }

      this.drawInventorySection(ctx, 272, defaultInvClick);
    } else if (this.boardTab === 'trade') {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`VILLAGER TRADING · Emeralds Owned: ${this.countItem(ItemId.Emerald)}`, 20, 78);

      VILLAGER_TRADES.forEach((tr, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = 18 + col * 204;
        const y = 96 + row * 56;
        const can = this.mode === 'creative' || this.countItem(tr.costId) >= tr.costCount;
        const bid = `vtrade_${i}`;
        const hov = this.boardHoverId === bid;
        this.pushBoardBtn(bid, x, y, 194, 48, () => {
          this.executeVillagerTrade(i);
        });
        ctx.fillStyle = can ? (hov ? '#065f46' : '#064e3b') : '#181e29';
        ctx.fillRect(x, y, 194, 48);
        ctx.strokeStyle = can ? '#34d399' : '#374151';
        ctx.strokeRect(x, y, 194, 48);
        this.drawTileIcon(ctx, tr.costId, x + 6, y + 10, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(`${tr.costCount}→`, x + 36, y + 28);
        this.drawTileIcon(ctx, tr.outId, x + 64, y + 10, 26);
        ctx.fillStyle = can ? '#a7f3d0' : '#9ca3af';
        ctx.fillText(`${tr.outCount} ${ITEMS[tr.outId]?.name.slice(0, 10)}`, x + 94, y + 28);
      });

      this.drawInventorySection(ctx, 272, defaultInvClick);
    } else {
      // GEAR Tab: 5 Armor / 2nd Hand Boxes + Seed / Stronghold / End Status
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`ARMOR & 2ND HAND · Defense: ${this.getTotalArmorPoints()}/20`, 20, 78);

      const armorLabels = ['HELM', 'CHEST', 'LEGS', 'BOOTS', '2ND HAND'];
      for (let i = 0; i < 5; i++) {
        const x = 20 + i * 64;
        this.drawBoxSlot(
          ctx,
          `arm_${i}`,
          x,
          94,
          56,
          this.armorSlots[i],
          false,
          i === 4 ? '#fbbf24' : '#38bdf8',
          () => {
            if (i === 4 && this.selectedInvIdx !== null) {
              const sel = this.getInvSlot(this.selectedInvIdx);
              if (sel?.id === ItemId.Arrow || sel?.id === ItemId.Shield || sel?.id === ItemId.TotemOfUndying) {
                if (this.equipArmorFromHotbarSlot(this.selectedInvIdx)) {
                  this.selectedInvIdx = null;
                  return;
                }
              }
            }
            const a = this.armorSlots[i];
            if (a.id && this.addItem(a.id, a.count || 1, a.enchant)) {
              this.armorSlots[i] = { id: ItemId.Air, count: 0 };
              this.armorTier = 0;
              this.wristHudDirty = true;
              this.syncHeldVisual();
              sound.playPickup();
            }
          },
          armorLabels[i]
        );
      }

      const p = this.rig.position;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '13px sans-serif';
      ctx.fillText(`Seed: ${this.world.noise.profile.label}`, 354, 108);
      ctx.fillText(`Biome: ${this.world.getBiomeAt(p.x, p.z)} (${this.world.dimension})`, 354, 130);
      ctx.fillText(`Pos: X ${Math.floor(p.x)} · Y ${Math.floor(p.y)} · Z ${Math.floor(p.z)}`, 354, 152);
      ctx.fillText(`Dragon: ${this.dragonDefeated ? 'Defeated ✓' : 'Alive in The End'}`, 354, 174);

      const armPts = this.getTotalArmorPoints();
      const hpPts = Math.ceil(this.hp);
      const foodPts = Math.ceil(this.hunger);
      this.drawPixelStatusRow(ctx, 'armor', 20, 166, armPts, 2, 16);
      this.drawPixelStatusRow(ctx, 'heart', 20, 186, hpPts, 2, 16);
      this.drawPixelStatusRow(ctx, 'hunger', 20, 206, foodPts, 2, 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`ARMOR  ${armPts}/20`, 192, 180);
      ctx.fillText(`HEALTH ${hpPts}/20`, 192, 200);
      ctx.fillText(`HUNGER ${foodPts}/20`, 192, 220);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.fillText('Tap Armor, Shield, or Arrows below to equip · Pull 2nd-hand Bow with Left Hand to shoot!', 20, 248);

      this.drawInventorySection(ctx, 272, defaultInvClick);
    }

    this.craftTex.needsUpdate = true;
  }

  private buzz(c: THREE.Group | undefined, intensity: number, durationMs: number) {
    const gp = c?.userData.gp as Gamepad | undefined;
    if (!gp) return;
    try {
      const vib = gp as unknown as {
        hapticActuators?: { pulse?: (i: number, d: number) => void }[];
        vibrationActuator?: { playEffect?: (t: string, o: Record<string, number>) => void };
      };
      const act = vib.hapticActuators?.[0];
      if (act?.pulse) act.pulse(intensity, durationMs);
      else if (vib.vibrationActuator?.playEffect) {
        vib.vibrationActuator.playEffect('dual-rumble', {
          duration: durationMs,
          strongMagnitude: intensity,
          weakMagnitude: intensity,
        });
      }
    } catch {
      // ignore
    }
  }

  private getHandAnchor(c: THREE.Group): THREE.Group {
    return (c.userData.handAnchor as THREE.Group) || c;
  }

  private getPointerTipWorld(c: THREE.Group, out: THREE.Vector3): THREE.Vector3 {
    if (c.userData.isHandTracking) {
      const xrHandSpace = c.userData.xrHandSpace as
        | (THREE.Group & { joints?: Partial<Record<XRHandJoint, THREE.Group>> })
        | undefined;
      const tip = xrHandSpace?.joints?.['index-finger-tip'];
      if (tip && tip.position.lengthSq() > 0.0001) {
        return tip.getWorldPosition(out);
      }
    }
    return out.set(0, 0, -0.06).applyMatrix4(c.matrixWorld);
  }

  private virtualEdge(c: THREE.Group, key: string, active: boolean): boolean {
    const prev = !!c.userData[key];
    c.userData[key] = active;
    return active && !prev;
  }

  private btnEdge(c: THREE.Group, idx: number): boolean {
    const pressed = this.btnDown(c, idx);
    const prev = !!c.userData[`b${idx}`];
    c.userData[`b${idx}`] = pressed;
    return pressed && !prev;
  }

  private btnDown(c: THREE.Group, idx: number): boolean {
    if (c.userData.isHandTracking) {
      if (c.userData.hand === 'right') {
        if (idx === 0) return Boolean(c.userData.pinchIndex);
        if (idx === 1) return Boolean(c.userData.pinchMiddle);
        return false;
      }
      if (c.userData.hand === 'left') {
        if (idx === 0 || idx === 1) return Boolean(c.userData.pinchIndex || c.userData.pinchMiddle);
        return false;
      }
    }
    const gp = c.userData.gp as Gamepad | undefined;
    return !!gp?.buttons[idx]?.pressed;
  }

  // ---------- Multiplayer, Friends & Spatial Voice Methods ----------

  setAuthIdentity(uid: string, displayName: string, friendCode: string, usernameReady = false) {
    this.currentUserUid = uid;
    this.currentDisplayName = displayName;
    this.currentFriendCode = friendCode;
    this.usernameReady = Boolean(uid && usernameReady);
    if (uid && this.usernameReady) {
      this.mpClient.setIdentity(uid, displayName, this.friendUids);
      if (this.screen === 'playing' && this.isHostSession && this.activeWorld && !this.inMultiplayerSession) {
        this.startHostingActiveWorld();
      }
    } else {
      this.mpClient.setIdentity('', 'Steve', []);
      this.lobbyPlayers = [];
      this.mpClient.leaveRoom();
      this.voiceChat.stop();
      this.clearRemotePlayers();
      this.inMultiplayerSession = false;
      this.activeRoomId = '';
    }
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
  }

  setFriendsAndInvites(
    friends: VRFriendEntry[],
    friendUids: string[],
    firestoreInvites: WorldInviteRecord[]
  ) {
    this.vrFriendsList = friends;
    this.friendUids = friendUids;
    this.incomingInvites = firestoreInvites;
    if (this.currentUserUid && this.usernameReady) {
      this.mpClient.syncFriends(friendUids);
    }
    this.syncMenuMultiplayerData();
  }

  toggleVoiceMute() {
    const nextMuted = !this.voiceChat.isMuted();
    this.voiceChat.setMuted(nextMuted);
    if (!nextMuted && this.currentUserUid && this.usernameReady && this.inMultiplayerSession && !this.voiceChat.isActive()) {
      void this.voiceChat.start(this.currentUserUid);
    }
    this.toastText = nextMuted ? 'Voice Mic Muted' : 'Voice Mic Unmuted';
    this.toastTimer = 1.6;
    this.wristHudDirty = true;
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
  }

  updateWorldSettings(ws: WorldMultiplayerSettings) {
    this.activeWorldSettings = { ...ws };
    if (this.isHostSession && this.activeWorld) {
      this.activeWorld.worldSettings = { ...ws };
      this.saveCurrentWorld(true);
      if (this.inMultiplayerSession) {
        this.mpClient.updateRoomSettings(this.activeWorldSettings, this.mode, this.difficulty);
        void publishActiveSession({
          roomId: this.activeRoomId,
          worldName: this.activeWorld.name,
          mode: this.mode,
          difficulty: this.difficulty,
          access: this.activeWorldSettings.access,
          playerCount: this.mpPeerCount,
          active: this.activeWorldSettings.access !== 'private',
        }).catch(() => {});
      }
    }
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
  }

  async inviteFriendToCurrentWorld(friendUid: string) {
    if (!this.currentUserUid || !this.usernameReady || !this.activeWorld || !this.isHostSession) return;
    if (!this.inMultiplayerSession) {
      this.startHostingActiveWorld();
    }
    const inv = await sendWorldInvite(
      friendUid,
      this.activeRoomId,
      this.activeWorld.name,
      this.mode,
      this.difficulty
    ).catch(() => null);
    this.mpClient.sendInvite(friendUid, inv?.id);
    this.toastText = 'World Invite Sent!';
    this.toastTimer = 2.0;
    this.wristHudDirty = true;
    this.emitMultiplayerStatus('World invite sent!');
  }

  async joinFriendRoom(roomId: string, inviteId?: string) {
    if (!this.currentUserUid || !this.usernameReady || !roomId) {
      if (this.currentUserUid && !this.usernameReady) {
        this.emitMultiplayerStatus('Enter a username first before joining a world.');
      }
      return;
    }
    if (inviteId) {
      this.wsInvites = this.wsInvites.filter((i) => i.id !== inviteId);
      void respondToInvite(inviteId, 'accepted').catch(() => {});
    }
    if (this.isHostSession && this.activeWorld) {
      this.saveCurrentWorld(true);
      void clearActiveSession();
    }
    this.mpClient.joinRoom(roomId);
    this.toastText = 'Joining World...';
    this.toastTimer = 2.5;
    this.emitMultiplayerStatus('Connecting to world...');
  }

  private async declineWorldInvite(inviteId: string) {
    this.wsInvites = this.wsInvites.filter((i) => i.id !== inviteId);
    await respondToInvite(inviteId, 'declined').catch(() => {});
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
  }

  private startHostingActiveWorld() {
    if (!this.activeWorld || !this.currentUserUid || !this.usernameReady) return;
    const roomId = `room_${this.currentUserUid.slice(0, 12)}_${this.activeWorld.id.slice(0, 24)}`;
    this.activeRoomId = roomId;
    this.inMultiplayerSession = true;
    this.isHostSession = true;
    this.mpPeerCount = 1 + this.remotePlayers.size;
    const exported = this.world.exportMods();

    this.mpClient.hostRoom({
      roomId,
      worldName: this.activeWorld.name,
      seed: this.activeWorld.seed,
      seedRaw: this.activeWorld.seedRaw,
      mode: this.mode,
      difficulty: this.difficulty,
      dimension: this.world.dimension,
      worldTime: this.worldTime,
      worldSettings: this.activeWorldSettings,
      mods: exported.overworld,
      netherMods: exported.nether,
      endMods: exported.end,
    });

    if (this.activeWorldSettings.access !== 'private') {
      void publishActiveSession({
        roomId,
        worldName: this.activeWorld.name,
        mode: this.mode,
        difficulty: this.difficulty,
        access: this.activeWorldSettings.access,
        playerCount: this.mpPeerCount,
        active: true,
      }).catch(() => {});
    }
    void this.voiceChat.start(this.currentUserUid);
    this.syncMenuMultiplayerData();
    this.emitMultiplayerStatus(null);
  }

  private handleJoinedMultiplayerRoom(payload: RoomJoinedPayload) {
    this.clearRemotePlayers();
    this.isHostSession = false;
    this.inMultiplayerSession = true;
    this.activeRoomId = payload.roomId;
    this.activeWorld = null;
    this.activeWorldSettings = { ...payload.worldSettings };
    this.mode = payload.mode;
    this.difficulty = payload.difficulty;
    this.worldTime = payload.worldTime;
    this.hp = 20;
    this.hunger = 20;
    this.xp = 0;
    this.armorTier = 0;

    this.initEmptyInventory();
    this.mobs.clear();
    this.blockDamage.clear();
    this.worldPivot.position.set(0, 0, 0);
    this.worldPivot.rotation.set(0, 0, 0);
    this.worldRoot.position.set(0, 0, 0);

    this.world.resetSeed(payload.seedRaw || payload.seed, true);
    this.world.importMods(payload.mods || [], payload.netherMods || [], payload.endMods || []);
    if (payload.dimension === 'nether' || payload.dimension === 'end') {
      this.world.setDimension(payload.dimension);
    }

    const sx = this.world.noise.spawnX + 0.5;
    const sz = this.world.noise.spawnZ + 0.5;
    this.respawnPos = { x: sx, y: 26, z: sz };
    this.pendingSpawnPos = { x: sx, y: null, z: sz };

    for (const p of payload.players) {
      const rp = this.ensureRemotePlayer(p.uid, p.displayName);
      if (p.pose) rp.pose = p.pose;
      this.voiceChat.connectPeer(p.uid);
    }
    this.mpPeerCount = 1 + payload.players.length;

    this.screen = 'generating';
    this.vrMenu.setScreen('generating');
    this.vrMenu.setGeneratingProgress(0.05);
    this.syncMenuMultiplayerData();
    this.emitStatus(null);
    this.emitMultiplayerStatus(`Joined ${payload.hostName}'s world (${payload.worldName})`);
  }

  private leaveMultiplayerToTitle(reason: string) {
    this.closeCraftBoard(true);
    this.mpClient.leaveRoom();
    this.voiceChat.stop();
    this.clearRemotePlayers();
    this.inMultiplayerSession = false;
    this.activeRoomId = '';
    this.mpPeerCount = 1;
    this.isHostSession = true;
    this.activeWorld = null;
    this.isFlying = false;
    this.enterTitlePanorama();
    this.toastText = reason;
    this.toastTimer = 3.2;
    this.syncMenuMultiplayerData();
    this.emitStatus(null);
    this.emitMultiplayerStatus(reason);
  }

  private ensureRemotePlayer(uid: string, displayName: string) {
    let rp = this.remotePlayers.get(uid);
    if (!rp) {
      const tpl = getLoadedSteveTemplate();
      const avatar = tpl ? createRemoteSteveAvatar(tpl, displayName) : null;
      if (avatar) this.scene.add(avatar.group);
      rp = { uid, displayName, pose: null, avatar };
      this.remotePlayers.set(uid, rp);
    } else {
      rp.displayName = displayName;
    }
    return rp;
  }

  private removeRemotePlayer(uid: string) {
    const rp = this.remotePlayers.get(uid);
    if (!rp) return;
    if (rp.avatar) {
      this.scene.remove(rp.avatar.group);
      rp.avatar.dispose();
    }
    this.remotePlayers.delete(uid);
  }

  private clearRemotePlayers() {
    for (const uid of Array.from(this.remotePlayers.keys())) {
      this.removeRemotePlayer(uid);
    }
  }

  private stepMultiplayerSync(dt: number, p: THREE.Vector3) {
    this.camera.getWorldPosition(this._v1);
    this.camera.getWorldDirection(this._v2);
    this.voiceChat.updateListener(this._v1, this._v2);

    this.poseSendAccum += dt;
    if (this.poseSendAccum >= 0.055) {
      this.poseSendAccum = 0;
      const yaw = Math.atan2(-this._v2.x, -this._v2.z);
      const pitch = Math.asin(THREE.MathUtils.clamp(this._v2.y, -1, 1));
      const horizSpeed = Math.hypot(p.x - this.prevPlayerPos.x, p.z - this.prevPlayerPos.z) / Math.max(dt, 0.001);

      let leftHand: [number, number, number] | undefined;
      let rightHand: [number, number, number] | undefined;
      if (this.ctr.left) {
        this.getHandAnchor(this.ctr.left).getWorldPosition(this._h0);
        leftHand = [Number(this._h0.x.toFixed(3)), Number(this._h0.y.toFixed(3)), Number(this._h0.z.toFixed(3))];
      }
      if (this.ctr.right) {
        this.getHandAnchor(this.ctr.right).getWorldPosition(this._h1);
        rightHand = [Number(this._h1.x.toFixed(3)), Number(this._h1.y.toFixed(3)), Number(this._h1.z.toFixed(3))];
      }

      this.mpClient.sendPose({
        dim: this.world.dimension,
        x: Number(p.x.toFixed(3)),
        y: Number(p.y.toFixed(3)),
        z: Number(p.z.toFixed(3)),
        yaw: Number(yaw.toFixed(3)),
        pitch: Number(pitch.toFixed(3)),
        headY: Number(this._v1.y.toFixed(3)),
        leftHand,
        rightHand,
        heldId: this.hotbar[this.selectedSlot]?.id || 0,
        speed: Number(horizSpeed.toFixed(2)),
        speaking: this.voiceChat.isSpeaking(),
      });
    }

    for (const [uid, rp] of this.remotePlayers) {
      if (!rp.pose) {
        if (rp.avatar) rp.avatar.group.visible = false;
        continue;
      }
      const sameDim = rp.pose.dim === this.world.dimension;
      rp.avatar?.updateRemote(dt, rp.pose, sameDim);
      this.voiceChat.updatePeerPosition(
        uid,
        { x: rp.pose.x, y: rp.pose.headY || rp.pose.y + 1.6, z: rp.pose.z },
        sameDim
      );
    }

    if (this.isHostSession && this.activeWorld && this.activeWorldSettings.access !== 'private') {
      this.sessionHeartbeatAccum += dt;
      if (this.sessionHeartbeatAccum >= 45) {
        this.sessionHeartbeatAccum = 0;
        void publishActiveSession({
          roomId: this.activeRoomId,
          worldName: this.activeWorld.name,
          mode: this.mode,
          difficulty: this.difficulty,
          access: this.activeWorldSettings.access,
          playerCount: this.mpPeerCount,
          active: true,
        }).catch(() => {});
      }
    }
  }

  private getCombinedInvites(): WorldInviteRecord[] {
    const map = new Map<string, WorldInviteRecord>();
    for (const inv of this.wsInvites) map.set(inv.id, inv);
    for (const inv of this.incomingInvites) map.set(inv.id, inv);
    return Array.from(map.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }

  private syncMenuMultiplayerData() {
    this.vrMenu?.setMultiplayerData({
      signedIn: Boolean(this.currentUserUid),
      usernameReady: this.usernameReady,
      username: this.currentDisplayName,
      friendCode: this.currentFriendCode,
      friendsList: this.vrFriendsList,
      lobbyPlayers: this.lobbyPlayers.filter((p) => p.uid !== this.currentUserUid),
      incomingInvites: this.getCombinedInvites(),
      inMultiplayerSession: this.inMultiplayerSession,
      isHost: this.isHostSession,
      peerCount: this.mpPeerCount,
      activeWorldSettings: this.activeWorldSettings,
      voiceMuted: this.voiceChat.isMuted(),
      voiceActive: this.voiceChat.isActive(),
    });
  }

  private emitMultiplayerStatus(notice: string | null) {
    this.onMpStatusCb?.({
      connected: this.mpConnected,
      usernameReady: this.usernameReady,
      roomId: this.activeRoomId,
      isHost: this.isHostSession,
      peerCount: this.mpPeerCount,
      voiceActive: this.voiceChat.isActive(),
      voiceMuted: this.voiceChat.isMuted(),
      worldSettings: { ...this.activeWorldSettings },
      wsInvites: [...this.wsInvites],
      lobbyPlayers: [...this.lobbyPlayers],
      notice,
    });
  }

  private emitStatus(vrError: string | null) {
    sound.setMusicContext(this.world?.dimension || 'overworld', this.screen, this.mode);
    this.onStatusChange({
      vrSupported: this.vrSupported,
      inVR: !!this.xrSession,
      screen: this.screen,
      vrError,
    });
  }

  // ---------- Flat Mode (Desktop, Mobile & Controller) Public API ----------

  getCanvasElement(): HTMLCanvasElement | null {
    return this.renderer?.domElement || null;
  }

  getItemIconUrl(id: ItemId): string {
    if (!id || !this.atlas) return '';
    return this.atlas.itemIcons[id] || '';
  }

  enterFlatPlay(preferred?: FlatControlMode) {
    if (this.xrSession) return;
    sound.unlock();
    this.startVoiceCommandListener();
    if (preferred) {
      this.flatSetControlMode(preferred);
    }
    this.flatModeActive = true;
    this.vrMenu.group.visible = false;
    if (this.inMultiplayerSession && (this.screen === 'generating' || this.screen === 'playing')) {
      this.overlookPad.visible = false;
      this.attachFlatHeldRig(true);
    } else if (!this.activeWorld && this.screen === 'title') {
      this.screen = 'worlds';
    }
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  exitFlatPlay() {
    if (document.pointerLockElement === this.renderer?.domElement) {
      document.exitPointerLock?.();
    }
    if (this.screen === 'playing' || this.screen === 'paused') {
      this.closeCraftBoard(true);
      if (this.isHostSession) {
        this.saveCurrentWorld(true);
        void clearActiveSession();
      }
      this.mpClient.leaveRoom();
      this.voiceChat.stop();
      this.clearRemotePlayers();
      this.inMultiplayerSession = false;
      this.activeRoomId = '';
      this.mpPeerCount = 1;
      this.isHostSession = true;
      this.activeWorld = null;
    }
    this.flatModeActive = false;
    this.attachFlatHeldRig(false);
    this.vrMenu.group.visible = true;
    this.heldVR.group.visible = true;
    this.enterTitlePanorama();
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  flatSetControlMode(mode: FlatControlMode) {
    this.flatControlMode = mode;
    if (mode !== 'auto') {
      this.flatActiveHint = mode;
    }
    persistFlatControlModeEverywhere(mode);
    this.flatHudDirty = true;
    this.emitFlatSnapshot(true);
  }

  flatReportDeviceHint(hint: 'desktop' | 'mobile' | 'controller') {
    if (this.flatActiveHint !== hint) {
      this.flatActiveHint = hint;
      this.flatHudDirty = true;
    }
  }

  flatAddLookDelta(dx: number, dy: number, sensitivity = 0.0024) {
    if (this.screen !== 'playing' || this.craftBoardOpen) return;
    this.flatYaw -= dx * sensitivity;
    this.flatPitch = THREE.MathUtils.clamp(this.flatPitch - dy * sensitivity, -1.52, 1.52);
  }

  flatSetMoveInput(forward: number, right: number, sprint: boolean, jump: boolean, descend: boolean) {
    this.flatMoveForward = THREE.MathUtils.clamp(forward, -1, 1);
    this.flatMoveRight = THREE.MathUtils.clamp(right, -1, 1);
    this.flatSprintDown = sprint;
    this.flatJumpDown = jump;
    this.flatDescendDown = descend;
  }

  flatSetCombatInput(attackHeld: boolean, useHeld: boolean) {
    this.flatAttackDown = attackHeld;
    this.flatUseDown = useHeld;
  }

  flatTriggerToggleFly() {
    if (this.mode !== 'creative' || this.screen !== 'playing') return;
    this.isFlying = !this.isFlying;
    this.vy = 0;
    this.toastText = this.isFlying ? 'Flight Enabled' : 'Flight Disabled';
    this.toastTimer = 1.4;
    this.flatHudDirty = true;
    this.emitFlatSnapshot(true);
  }

  flatOpenScreen(screen: VRScreen) {
    if (screen === 'paused' && this.screen === 'playing') {
      this.openPauseMenu();
      return;
    }
    this.screen = screen;
    this.vrMenu.setScreen(screen);
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  flatLaunchWorld(worldId: string) {
    const w = this.savedWorlds.find((item) => item.id === worldId);
    if (!w) return;
    sound.unlock();
    sound.playClick();
    this.launchSavedWorld(w);
  }

  flatCreateWorld(draft: CreateDraft) {
    sound.unlock();
    sound.playClick();
    this.createAndLaunchWorld(draft);
  }

  flatDeleteWorld(worldId: string) {
    this.deletedWorldMap[worldId] = Date.now();
    saveDeletedWorldMap(this.deletedWorldMap);
    this.savedWorlds = this.savedWorlds.filter((w) => w.id !== worldId);
    this.persistWorlds();
    this.vrMenu.setWorlds(this.savedWorlds);
    void deleteCloudWorld(worldId).catch((err) => {
      console.error('Failed to delete world from Firebase:', err);
    });
    sound.playClick();
    this.emitFlatSnapshot(true);
  }

  flatTogglePause() {
    if (this.screen === 'playing') {
      if (this.craftBoardOpen) {
        this.flatCloseBoard();
        return;
      }
      this.openPauseMenu();
    } else if (this.screen === 'paused' || this.screen === 'options' || this.screen === 'worldSettings') {
      this.flatResumeGame();
    }
  }

  flatResumeGame() {
    this.screen = 'playing';
    this.vrMenu.setScreen('playing');
    sound.playClick();
    this.emitStatus(null);
    this.emitFlatSnapshot(true);
  }

  flatSaveAndQuit() {
    sound.playClick();
    this.saveAndQuitToTitle();
  }

  flatUpdateSettings(patch: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...patch };
    sound.volume = this.settings.sfxVolume;
    this.world.setRenderRadius(this.settings.renderDistance);
    this.vrMenu.setSettings(this.settings);
    this.saveSettings();
    this.emitFlatSnapshot(true);
  }

  flatToggleBoard(tab?: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade') {
    if (this.screen !== 'playing') return;
    if (this.craftBoardOpen && (!tab || this.boardTab === tab)) {
      this.flatCloseBoard();
    } else {
      if (document.pointerLockElement === this.renderer?.domElement) {
        document.exitPointerLock?.();
      }
      this.openCraftBoard(tab || 'craft', tab === 'craft' && this.craftGridSize === 3 ? 3 : 2);
      sound.playClick();
      this.emitFlatSnapshot(true);
    }
  }

  flatSwitchBoardTab(tab: 'craft' | 'smelt' | 'chest' | 'enchant' | 'gear' | 'trade') {
    if (!this.craftBoardOpen) return;
    this.boardTab = tab;
    this.craftPage = 0;
    this.selectedInvIdx = null;
    sound.playClick();
    this.emitFlatSnapshot(true);
  }

  flatExecuteVillagerTrade(idx: number) {
    this.executeVillagerTrade(idx);
    this.emitFlatSnapshot(true);
  }

  flatCloseBoard() {
    this.closeCraftBoard(this.mode === 'survival');
    sound.playClick();
    this.emitFlatSnapshot(true);
  }

  flatSelectSlot(idx: number) {
    this.selectSlot(idx);
    sound.playPlace('wood');
    this.emitFlatSnapshot(true);
  }

  flatClickInvSlot(invIdx: number) {
    if (this.boardTab === 'chest') {
      const src = this.getInvSlot(invIdx);
      if (!src.id) return;
      const emptyChest = this.chestItems.find((s) => !s.id || (this.isStackable(src.id) && s.id === src.id && s.count < 64));
      if (emptyChest) {
        if (!emptyChest.id) {
          emptyChest.id = src.id;
          emptyChest.count = 1;
          emptyChest.enchant = src.enchant;
        } else {
          emptyChest.count++;
        }
        src.count--;
        if (src.count <= 0) {
          src.id = ItemId.Air;
          src.enchant = undefined;
        }
        this.syncHeldVisual();
        sound.playPickup();
        this.emitFlatSnapshot(true);
      }
      return;
    }

    if (this.boardTab === 'gear') {
      if (this.equipArmorFromHotbarSlot(invIdx)) {
        this.emitFlatSnapshot(true);
        return;
      }
    }

    if (this.selectedInvIdx !== null && this.selectedInvIdx !== invIdx) {
      const a = this.getInvSlot(this.selectedInvIdx);
      const b = this.getInvSlot(invIdx);
      if (a.id === b.id && this.isStackable(a.id) && a.count + b.count <= 64) {
        b.count += a.count;
        a.id = ItemId.Air;
        a.count = 0;
        a.enchant = undefined;
      } else {
        const tempId = a.id;
        const tempCnt = a.count;
        const tempEnch = a.enchant;
        a.id = b.id;
        a.count = b.count;
        a.enchant = b.enchant;
        b.id = tempId;
        b.count = tempCnt;
        b.enchant = tempEnch;
      }
      this.selectedInvIdx = null;
      this.syncHeldVisual();
      sound.playPickup();
      this.emitFlatSnapshot(true);
      return;
    }

    this.selectedInvIdx = this.selectedInvIdx === invIdx ? null : invIdx;
    sound.playClick();
    this.emitFlatSnapshot(true);
  }

  flatClickCraftSlot(gridIdx: number) {
    const gSlot = this.craftGrid[gridIdx];
    if (!gSlot) return;
    if (this.selectedInvIdx !== null) {
      const inv = this.getInvSlot(this.selectedInvIdx);
      if (inv.id && inv.count > 0) {
        if (gSlot.id && gSlot.id !== inv.id) {
          this.addItem(gSlot.id, gSlot.count, gSlot.enchant);
          gSlot.id = ItemId.Air;
          gSlot.count = 0;
        }
        if (!gSlot.id) {
          gSlot.id = inv.id;
          gSlot.count = 1;
          gSlot.enchant = inv.enchant;
        } else if (this.isStackable(inv.id) && gSlot.count < 64) {
          gSlot.count++;
        }
        inv.count--;
        if (inv.count <= 0) {
          inv.id = ItemId.Air;
          inv.enchant = undefined;
          this.selectedInvIdx = null;
        }
        this.syncHeldVisual();
        sound.playPickup();
        this.emitFlatSnapshot(true);
        return;
      }
    }
    if (gSlot.id && gSlot.count > 0) {
      this.addItem(gSlot.id, gSlot.count, gSlot.enchant);
      gSlot.id = ItemId.Air;
      gSlot.count = 0;
      gSlot.enchant = undefined;
      this.syncHeldVisual();
      sound.playPickup();
      this.emitFlatSnapshot(true);
    }
  }

  flatClearCraftGrid() {
    this.returnCraftGridOnly();
    this.syncHeldVisual();
    sound.playClick();
    this.emitFlatSnapshot(true);
  }

  flatCraftFromBoxes() {
    this.craftFromBoxes();
    this.emitFlatSnapshot(true);
  }

  flatAutoFillRecipe(recipeIdx: number) {
    const rec = RECIPES[recipeIdx];
    if (!rec) return;
    this.autoFillRecipeIntoGrid(rec);
    this.emitFlatSnapshot(true);
  }

  flatClickSmeltSlot(which: 'input' | 'fuel') {
    const target = which === 'input' ? this.smeltInput : this.smeltFuel;
    if (this.selectedInvIdx !== null) {
      const inv = this.getInvSlot(this.selectedInvIdx);
      if (inv.id && inv.count > 0) {
        if (which === 'fuel' && !ITEMS[inv.id]?.fuelValue) {
          this.toastText = 'Use Coal, Charcoal, Planks, or Logs as Fuel';
          this.toastTimer = 1.6;
          this.emitFlatSnapshot(true);
          return;
        }
        if (target.id && target.id !== inv.id) {
          this.addItem(target.id, target.count);
          target.id = ItemId.Air;
          target.count = 0;
        }
        if (!target.id) {
          target.id = inv.id;
          target.count = 1;
        } else {
          target.count++;
        }
        inv.count--;
        if (inv.count <= 0) {
          inv.id = ItemId.Air;
          inv.enchant = undefined;
          this.selectedInvIdx = null;
        }
        this.syncHeldVisual();
        sound.playPickup();
        this.emitFlatSnapshot(true);
        return;
      }
    }
    if (target.id) {
      this.addItem(target.id, target.count);
      target.id = ItemId.Air;
      target.count = 0;
      this.syncHeldVisual();
      sound.playPickup();
      this.emitFlatSnapshot(true);
    }
  }

  flatQuickSmelt(inputId: ItemId) {
    if (this.countItem(inputId) <= 0) return;
    if (this.smeltInput.id) this.addItem(this.smeltInput.id, this.smeltInput.count);
    this.consumeItem(inputId, 1);
    this.smeltInput = { id: inputId, count: 1 };
    if (!this.smeltFuel.id) {
      for (const f of [ItemId.Coal, ItemId.Charcoal, ItemId.Planks, ItemId.Log]) {
        if (this.countItem(f) > 0) {
          this.consumeItem(f, 1);
          this.smeltFuel = { id: f, count: 1 };
          break;
        }
      }
    }
    sound.playPickup();
    this.emitFlatSnapshot(true);
  }

  flatSmeltFromBoxes() {
    this.smeltFromBoxes();
    this.emitFlatSnapshot(true);
  }

  flatClickChestSlot(idx: number) {
    const sl = this.chestItems[idx];
    if (sl?.id && sl.count > 0) {
      if (this.addItem(sl.id, sl.count, sl.enchant)) {
        sl.id = ItemId.Air;
        sl.count = 0;
        sl.enchant = undefined;
        sound.playPickup();
        this.emitFlatSnapshot(true);
      }
    }
  }

  flatClickEnchantGearSlot() {
    if (this.selectedInvIdx !== null) {
      const inv = this.getInvSlot(this.selectedInvIdx);
      const def = ITEMS[inv.id];
      const enchantable =
        inv.id && (def?.pickTier || def?.swordDamage || def?.axeSpeed || def?.armorPoints || inv.id === ItemId.Bow);
      if (enchantable) {
        if (this.enchantGearSlot.id) this.addItem(this.enchantGearSlot.id, 1, this.enchantGearSlot.enchant);
        this.enchantGearSlot = { id: inv.id, count: 1, enchant: inv.enchant };
        inv.count--;
        if (inv.count <= 0) {
          inv.id = ItemId.Air;
          inv.enchant = undefined;
          this.selectedInvIdx = null;
        }
        this.syncHeldVisual();
        sound.playPickup();
        this.emitFlatSnapshot(true);
        return;
      }
    }
    if (this.enchantGearSlot.id) {
      this.addItem(this.enchantGearSlot.id, 1, this.enchantGearSlot.enchant);
      this.enchantGearSlot = { id: ItemId.Air, count: 0 };
      this.syncHeldVisual();
      sound.playPickup();
      this.emitFlatSnapshot(true);
    }
  }

  flatEnchantTier(tier: 1 | 2 | 3) {
    this.enchantGear(tier);
    this.emitFlatSnapshot(true);
  }

  flatClickArmorSlot(idx: number) {
    if (idx === 4 && this.selectedInvIdx !== null) {
      const sel = this.getInvSlot(this.selectedInvIdx);
      if (sel?.id === ItemId.Arrow || sel?.id === ItemId.Shield || sel?.id === ItemId.TotemOfUndying) {
        if (this.equipArmorFromHotbarSlot(this.selectedInvIdx)) {
          this.selectedInvIdx = null;
          this.emitFlatSnapshot(true);
          return;
        }
      }
    }
    const a = this.armorSlots[idx];
    if (a?.id && this.addItem(a.id, a.count || 1, a.enchant)) {
      this.armorSlots[idx] = { id: ItemId.Air, count: 0 };
      this.armorTier = 0;
      this.syncHeldVisual();
      sound.playPickup();
      this.emitFlatSnapshot(true);
    }
  }

  flatEquipCreativeItem(itemId: ItemId) {
    if (this.mode !== 'creative') return;
    this.hotbar[this.selectedSlot] = { id: itemId, count: ITEMS[itemId]?.placeable ? 64 : 16 };
    if (itemId === ItemId.Arrow || (itemId === ItemId.Bow && !this.armorSlots[4]?.id)) {
      this.armorSlots[4] = { id: ItemId.Arrow, count: 64 };
    }
    this.syncHeldVisual();
    sound.playPickup();
    this.emitFlatSnapshot(true);
  }

  flatToggleCreativeOffhandArrow() {
    if (this.mode !== 'creative') return;
    const held = this.hotbar[this.selectedSlot];
    const offSlot = this.armorSlots[4];
    if (held && (held.id === ItemId.Arrow || held.id === ItemId.Shield || held.id === ItemId.TotemOfUndying)) {
      this.armorSlots[4] = { id: held.id, count: held.id === ItemId.Arrow ? 64 : 1 };
      sound.playArmorEquip(held.id);
    } else if (offSlot?.id) {
      this.armorSlots[4] = { id: ItemId.Air, count: 0 };
      sound.playPickup();
    } else {
      this.armorSlots[4] = { id: ItemId.Arrow, count: 64 };
      sound.playArmorEquip(ItemId.Arrow);
    }
    this.syncHeldVisual();
    this.emitFlatSnapshot(true);
  }

  flatSummonMob(type: MobType) {
    if (!this.world || !this.mobs) return;
    const p = this.rig.position;
    this.camera.getWorldDirection(this._fwd);
    const len = Math.hypot(this._fwd.x, this._fwd.z) || 1;
    const sx = p.x + (this._fwd.x / len) * 4.2;
    const sz = p.z + (this._fwd.z / len) * 4.2;
    const sy = Math.max(1, this.world.groundNear(Math.floor(sx), Math.floor(sz), Math.floor(p.y + 4)));
    this.mobs.spawnMob(type, sx, sy, sz);
    sound.playMobCall(type, { x: sx, y: sy + 0.6, z: sz });
    const label = type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    this.toastText = `Summoned ${label}!`;
    this.toastTimer = 2.4;
    this.wristHudDirty = true;
    this.emitFlatSnapshot(true);
  }

  private emitFlatSnapshot(force = false) {
    if (!this.onFlatSnapCb) return;
    if (!force && !this.flatModeActive) return;

    const p = this.rig.position;
    const craftMatch = this.craftBoardOpen && this.boardTab === 'craft' ? this.matchActiveCraftGrid() : null;
    const smeltMatch = this.craftBoardOpen && this.boardTab === 'smelt' ? this.findSmeltMatch(this.smeltInput.id) : null;
    const dragon = this.world?.dimension === 'end' ? this.mobs?.mobs.find((m) => m.type === 'dragon') : undefined;
    const cyclePos = this.worldTime % 600;
    const timeOfDay: FlatHudSnapshot['timeOfDay'] =
      this.world?.dimension === 'nether'
        ? 'Nether'
        : this.world?.dimension === 'end'
        ? 'End'
        : cyclePos > 300
        ? 'Night'
        : 'Day';

    const bossBar = this.getActiveBossBar();
    const activeEffects: { name: string; secs: number }[] = [];
    if (this.strengthTimer > 0) activeEffects.push({ name: 'Strength', secs: Math.ceil(this.strengthTimer) });
    if (this.swiftnessTimer > 0) activeEffects.push({ name: 'Swiftness', secs: Math.ceil(this.swiftnessTimer) });
    if (this.fireResTimer > 0) activeEffects.push({ name: 'Fire Res', secs: Math.ceil(this.fireResTimer) });
    if (this.regenTimer > 0) activeEffects.push({ name: 'Regen', secs: Math.ceil(this.regenTimer) });
    if (this.nightVisionTimer > 0) activeEffects.push({ name: 'Night Vision', secs: Math.ceil(this.nightVisionTimer) });

    const mountedMob = this.ridingMobId !== null ? this.mobs?.mobs.find((m) => m.id === this.ridingMobId) : undefined;
    const ridingLabel = mountedMob
      ? `Riding ${mountedMob.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`
      : this.vehicleMode === 'boat'
      ? 'Sailing Boat'
      : this.vehicleMode === 'minecart'
      ? 'Riding Minecart'
      : null;

    this.onFlatSnapCb({
      active: this.flatModeActive && !this.xrSession,
      screen: this.screen,
      generatingProgress: this.flatGeneratingProg,
      worldName: this.activeWorld?.name || (this.inMultiplayerSession ? 'Friend World' : 'VoxelCraft'),
      mode: this.mode,
      difficulty: this.difficulty,
      dimension: this.world?.dimension || 'overworld',
      biome: this.world ? this.world.getBiomeAt(p.x, p.z) : 'Plains',
      timeOfDay,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      hunger: Math.ceil(this.hunger),
      maxHunger: this.maxHunger,
      armor: this.getTotalArmorPoints(),
      xp: this.xp,
      isFlying: this.isFlying,
      isSprinting: this.isSprinting,
      pointerLocked: this.flatPointerLocked,
      selectedSlot: this.selectedSlot,
      hotbar: this.hotbar.map((s) => ({ ...s })),
      backpack: this.backpack.map((s) => ({ ...s })),
      chestItems: this.chestItems.map((s) => ({ ...s })),
      armorSlots: this.armorSlots.map((s) => ({ ...s })),
      craftGrid: this.craftGrid.map((s) => ({ ...s })),
      craftGridSize: this.craftGridSize,
      craftResult: craftMatch ? { id: craftMatch.recipe.out, count: craftMatch.recipe.count } : null,
      smeltInput: { ...this.smeltInput },
      smeltFuel: { ...this.smeltFuel },
      smeltResult: smeltMatch ? { id: smeltMatch.out, count: smeltMatch.count } : null,
      enchantGearSlot: { ...this.enchantGearSlot },
      selectedInvIdx: this.selectedInvIdx,
      boardOpen: this.craftBoardOpen,
      boardTab: this.boardTab,
      aimPrompt: this.aimPrompt,
      toastText: this.toastText,
      pos: { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) },
      dragonHp: dragon ? Math.ceil(dragon.hp) : null,
      dragonDefeated: this.dragonDefeated,
      bossBar,
      activeEffects,
      spyglassZooming: this.spyglassZooming,
      ridingLabel,
      villagerTrades: VILLAGER_TRADES,
      savedWorlds: [...this.savedWorlds],
      settings: { ...this.settings },
      worldSettings: { ...this.activeWorldSettings },
      gamepadName: this.flatGamepadName,
      activeControlHint: this.flatControlMode !== 'auto' ? this.flatControlMode : this.flatActiveHint,
      controlModePref: this.flatControlMode,
    });
  }

  dispose() {
    this.disposed = true;
    if (this.screen === 'playing' || this.screen === 'paused') {
      this.closeCraftBoard(true);
      if (this.isHostSession) {
        this.saveCurrentWorld(true);
        void clearActiveSession();
      }
    }
    this.mpClient.dispose();
    this.voiceChat.stop();
    try {
      this.speechRec?.abort?.();
    } catch {
      // ignore
    }
    this.speechRec = null;
    this.clearRemotePlayers();
    this.stopPreviewLoop();
    this.renderer?.setAnimationLoop(null);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('beforeunload', this.handlePageHide);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.world.clearAll();
    this.mobs.clear();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentElement === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
      this.renderer = null;
    }
  }
}
