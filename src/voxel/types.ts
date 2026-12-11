export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 32;

export type GameMode = 'survival' | 'creative';
export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard';
export type TimePreset = 'cycle' | 'day' | 'sunset' | 'night';
export type VRScreen = 'title' | 'worlds' | 'create' | 'options' | 'friends' | 'worldSettings' | 'generating' | 'playing' | 'paused';
export type Dimension = 'overworld' | 'nether' | 'end';
export type WorldAccessMode = 'friends' | 'invite' | 'private';

export interface WorldMultiplayerSettings {
  access: WorldAccessMode;
  pvp: boolean;
  keepInventory: boolean;
  mobSpawning: boolean;
  daylightCycle: boolean;
  naturalRegen: boolean;
}

export const DEFAULT_WORLD_SETTINGS: WorldMultiplayerSettings = {
  access: 'friends',
  pvp: true,
  keepInventory: false,
  mobSpawning: true,
  daylightCycle: true,
  naturalRegen: true,
};

export interface PlayerProfileRecord {
  uid: string;
  displayName: string;
  friendCode: string;
  online: boolean;
  usernameSet?: boolean;
  lastSeen: number;
}

export interface LobbyPlayerInfo {
  uid: string;
  displayName: string;
  status: 'in_world' | 'online';
  roomId?: string;
  worldName?: string;
  hostName?: string;
  mode?: GameMode;
  difficulty?: Difficulty;
  access?: WorldAccessMode;
  playerCount?: number;
  maxPlayers?: number;
  isHost?: boolean;
}

export type FriendshipStatus = 'pending' | 'accepted';

export interface FriendshipRecord {
  id: string;
  userA: string;
  userB: string;
  nameA: string;
  nameB: string;
  requesterId: string;
  status: FriendshipStatus;
  updatedAtMs?: number;
}

export interface ActiveSessionRecord {
  ownerId: string;
  hostName: string;
  roomId: string;
  worldName: string;
  mode: GameMode;
  difficulty: Difficulty;
  access: WorldAccessMode;
  playerCount: number;
  maxPlayers: number;
  active: boolean;
  updatedAtMs?: number;
}

export type InviteStatus = 'pending' | 'accepted' | 'declined';

export interface WorldInviteRecord {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  roomId: string;
  worldName: string;
  mode: GameMode;
  difficulty: Difficulty;
  status: InviteStatus;
  createdAtMs?: number;
}

export type BiomeName =
  | 'Plains'
  | 'Oak Forest'
  | 'Birch Forest'
  | 'Jungle'
  | 'Savanna'
  | 'Cherry Grove'
  | 'Pale Garden'
  | 'Snowy Taiga'
  | 'Ice Spikes'
  | 'Alpine Peaks'
  | 'Desert'
  | 'Badlands'
  | 'Swamp'
  | 'Mushroom Fields'
  | 'Coastal Shallows'
  | 'Nether Wastes'
  | 'Crimson Forest'
  | 'Warped Forest'
  | 'Soul Sand Valley'
  | 'Basalt Deltas'
  | 'The End';

export interface GameSettings {
  snapAngle: number; // 0 = smooth, or 30, 45, 90
  sfxVolume: number; // 0, 0.4, 0.7, 1.0
  renderDistance: number; // 3, 4, 5
  armRunMode?: 'auto' | 'hands_only';
}

export interface InventorySlot {
  id: ItemId;
  count: number;
  enchant?: string;
}

export interface SavedWorldData {
  id: string;
  name: string;
  seed: number;
  seedRaw?: string;
  mode: GameMode;
  difficulty: Difficulty;
  dimension?: Dimension;
  worldSettings?: WorldMultiplayerSettings;
  armorTier?: number; // legacy field kept for backward compatibility
  armorSlots?: InventorySlot[]; // [helmet, chest, legs, boots, shield]
  xp?: number;
  dragonDefeated?: boolean;
  lastPlayed: number;
  hp: number;
  hunger: number;
  x: number;
  y: number;
  z: number;
  respawn?: { x: number; y: number; z: number };
  worldTime: number;
  hotbar: InventorySlot[];
  backpack?: InventorySlot[]; // 27 backpack slots
  chestItems?: InventorySlot[]; // 27 chest slots
  mods: [string, number][];
  netherMods?: [string, number][];
  endMods?: [string, number][];
}

export enum ItemId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Cobble = 4,
  Sand = 5,
  Log = 6,
  Planks = 7,
  Leaves = 8,
  Glass = 9,
  Brick = 10,
  CoalOre = 11,
  IronOre = 12,
  GoldOre = 13,
  DiamondOre = 14,
  Snow = 15,
  Bedrock = 16,
  Water = 17,
  Torch = 18,
  Glowstone = 19,
  CraftingTable = 20,
  TallGrass = 21,
  Wildflower = 22,
  PineLog = 23,
  PineLeaves = 24,
  EmeraldOre = 25,
  BirchLog = 26,
  BirchLeaves = 27,
  Sandstone = 28,
  Gravel = 29,
  MossyCobble = 30,
  Obsidian = 31,

  // Resources & Food (32..39)
  Stick = 32,
  Coal = 33,
  IronIngot = 34,
  GoldIngot = 35,
  Diamond = 36,
  Emerald = 37,
  Porkchop = 38,
  Apple = 39,

  // Pickaxes, Swords, Axes, Shovels (40..55)
  WoodPick = 40,
  StonePick = 41,
  IronPick = 42,
  DiamondPick = 43,
  WoodSword = 44,
  StoneSword = 45,
  IronSword = 46,
  DiamondSword = 47,
  WoodAxe = 48,
  StoneAxe = 49,
  IronAxe = 50,
  DiamondAxe = 51,
  WoodShovel = 52,
  StoneShovel = 53,
  IronShovel = 54,
  DiamondShovel = 55,

  // Nether & Utility Blocks (56..72)
  Netherrack = 56,
  SoulSand = 57,
  NetherBrick = 58,
  QuartzOre = 59,
  Lava = 60,
  NetherPortal = 61,
  Furnace = 62,
  Chest = 63,
  TNT = 64,
  Wool = 65,
  Bed = 66,
  Cactus = 67,
  SugarCane = 68,
  Pumpkin = 69,
  Ice = 70,
  Deepslate = 71,
  Bookshelf = 72,

  // Legacy Materials, Bow, Buckets & Armor Sets (73..94)
  RawIron = 73,
  RawGold = 74,
  RawPorkchop = 75,
  RawBeef = 76,
  Steak = 77,
  Leather = 78,
  Feather = 79,
  String = 80,
  Gunpowder = 81,
  Bone = 82,
  Flint = 83,
  EnderPearl = 84,
  Quartz = 85,
  Bow = 86,
  Arrow = 87,
  FlintAndSteel = 88,
  Bucket = 89,
  WaterBucket = 90,
  LavaBucket = 91,
  LeatherArmor = 92,
  IronArmor = 93,
  DiamondArmor = 94,

  // Expanded Minecraft Blocks (95..161)
  JungleLog = 95,
  JungleLeaves = 96,
  AcaciaLog = 97,
  AcaciaLeaves = 98,
  SprucePlanks = 99,
  BirchPlanks = 100,
  JunglePlanks = 101,
  StoneBricks = 102,
  MossyStoneBricks = 103,
  SmoothStone = 104,
  ChiseledStone = 105,
  RedSand = 106,
  Terracotta = 107,
  OrangeTerracotta = 108,
  YellowTerracotta = 109,
  WhiteTerracotta = 110,
  Mycelium = 111,
  MushroomBlockRed = 112,
  MushroomBlockBrown = 113,
  MushroomStem = 114,
  Bamboo = 115,
  MelonBlock = 116,
  Clay = 117,
  CoalBlock = 118,
  IronBlock = 119,
  GoldBlock = 120,
  DiamondBlock = 121,
  EmeraldBlock = 122,
  LapisBlock = 123,
  RedstoneBlock = 124,
  CopperOre = 125,
  LapisOre = 126,
  RedstoneOre = 127,
  Farmland = 128,
  WheatCrop1 = 129,
  WheatCrop2 = 130,
  WheatCrop3 = 131,
  OakDoorClosed = 132,
  OakDoorOpen = 133,
  Ladder = 134,
  Fence = 135,
  SlabStone = 136,
  SlabPlanks = 137,
  Lantern = 138,
  Campfire = 139,
  HayBale = 140,
  GlassPane = 141,
  EnchantingTable = 142,
  Anvil = 143,
  BrewingStand = 144,
  Jukebox = 145,
  LeverOff = 146,
  LeverOn = 147,
  RedstoneLampOff = 148,
  RedstoneLampOn = 149,
  RedstoneWire = 150,
  Piston = 151,
  EndStone = 152,
  EndPortalFrame = 153,
  EndPortal = 154,
  PurpurBlock = 155,
  DragonEgg = 156,
  EndCrystalBlock = 157,
  WoolRed = 158,
  WoolBlue = 159,
  WoolYellow = 160,
  WoolGreen = 161,

  // Expanded Items, Crops, Potions, Gear & Netherite (162..243)
  GoldNugget = 162,
  Charcoal = 163,
  CopperIngot = 164,
  RedstoneDust = 165,
  LapisLazuli = 166,
  ClayBall = 167,
  BrickItem = 168,
  Paper = 169,
  Book = 170,
  Sugar = 171,
  WheatSeeds = 172,
  Wheat = 173,
  Bread = 174,
  MelonSlice = 175,
  Egg = 176,
  MilkBucket = 177,
  Cake = 178,
  GoldenApple = 179,
  BakedPotato = 180,
  Potato = 181,
  Carrot = 182,
  PumpkinPie = 183,
  BlazeRod = 184,
  BlazePowder = 185,
  NetherWart = 186,
  GhastTear = 187,
  Slimeball = 188,
  EyeOfEnder = 189,
  PotionHealing = 190,
  PotionStrength = 191,
  PotionSwiftness = 192,
  WoodHoe = 193,
  StoneHoe = 194,
  IronHoe = 195,
  DiamondHoe = 196,
  Shears = 197,
  FishingRod = 198,
  Shield = 199,
  Compass = 200,
  Clock = 201,
  LeatherHelmet = 202,
  LeatherChestplate = 203,
  LeatherLeggings = 204,
  LeatherBoots = 205,
  IronHelmet = 206,
  IronChestplate = 207,
  IronLeggings = 208,
  IronBoots = 209,
  DiamondHelmet = 210,
  DiamondChestplate = 211,
  DiamondLeggings = 212,
  DiamondBoots = 213,
  NetheriteScrap = 214,
  NetheriteIngot = 215,
  NetheriteSword = 216,
  NetheritePick = 217,
  NetheriteAxe = 218,
  NetheriteShovel = 219,
  AncientDebris = 220,
  RawCopper = 221,
  CookedChicken = 222,
  RawChicken = 223,
  RawMutton = 224,
  CookedMutton = 225,
  RawCod = 226,
  CookedCod = 227,
  LilyPad = 228,
  BrownMushroom = 229,
  RedMushroom = 230,
  MushroomStew = 231,
  Bowl = 232,
  RedstoneTorch = 233,
  MusicDisc = 234,
  CryingObsidian = 235,
  GoldSword = 236,
  GoldPick = 237,
  GoldAxe = 238,
  GoldShovel = 239,
  GoldHelmet = 240,
  GoldChestplate = 241,
  GoldLeggings = 242,
  GoldBoots = 243,

  // Expanded Blocks, Artifacts, Gear & Food (244..285)
  CopperBlock = 244,
  AmethystBlock = 245,
  BuddingAmethyst = 246,
  MagmaBlock = 247,
  SoulLantern = 248,
  SeaLantern = 249,
  Prismarine = 250,
  HoneyBlock = 251,
  Beehive = 252,
  Bell = 253,
  StainedGlassBlue = 254,
  StainedGlassRed = 255,
  TintedGlass = 256,
  NetheriteBlock = 257,
  OakTrapdoorClosed = 258,
  OakTrapdoorOpen = 259,
  BoneBlock = 260,
  NoteBlock = 261,
  TargetBlock = 262,
  SweetBerryBush = 263,
  Rail = 264,
  Poppy = 265,
  Dandelion = 266,
  Beacon = 267,
  DeepslateBricks = 268,
  Calcite = 269,
  AmethystShard = 270,
  Honeycomb = 271,
  HoneyBottle = 272,
  SweetBerries = 273,
  Cookie = 274,
  TotemOfUndying = 275,
  FireCharge = 276,
  Crossbow = 277,
  Trident = 278,
  Spyglass = 279,
  NetherStar = 280,
  NetheriteHoe = 281,
  NetheriteHelmet = 282,
  NetheriteChestplate = 283,
  NetheriteLeggings = 284,
  NetheriteBoots = 285,

  // Sound-Matched Blocks, Stations, Gear & Discs (286..327)
  Barrel = 286,
  ShulkerBox = 287,
  EnderChest = 288,
  BlastFurnace = 289,
  Smoker = 290,
  Composter = 291,
  Grindstone = 292,
  SmithingTable = 293,
  RespawnAnchor = 294,
  Shroomlight = 295,
  Basalt = 296,
  Tuff = 297,
  CrimsonNylium = 298,
  CrimsonStem = 299,
  NetherWartBlock = 300,
  DripstoneBlock = 301,
  PointedDripstone = 302,
  PowderSnow = 303,
  Chain = 304,
  Candle = 305,
  Sculk = 306,
  SculkSensor = 307,
  AmethystCluster = 308,
  CoralBlock = 309,
  Cauldron = 310,
  FenceGateClosed = 311,
  FenceGateOpen = 312,
  IronDoorClosed = 313,
  IronDoorOpen = 314,
  IronTrapdoorClosed = 315,
  IronTrapdoorOpen = 316,
  AzaleaLeaves = 317,
  BoneMeal = 318,
  FireworkRocket = 319,
  Elytra = 320,
  ChainHelmet = 321,
  ChainChestplate = 322,
  ChainLeggings = 323,
  ChainBoots = 324,
  MusicDiscCat = 325,
  MusicDiscPigstep = 326,
  MusicDiscChirp = 327,

  // Missing Biomes, Trials, Pale Garden, End Cities, Combat & Utility (328..375)
  AcaciaPlanks = 328,
  CherryLog = 329,
  CherryLeaves = 330,
  CherryPlanks = 331,
  PaleOakLog = 332,
  PaleOakLeaves = 333,
  PaleOakPlanks = 334,
  PaleMoss = 335,
  CreakingHeart = 336,
  MossBlock = 337,
  GlowBerries = 338,
  WarpedNylium = 339,
  WarpedStem = 340,
  WarpedPlanks = 341,
  WarpedWartBlock = 342,
  SoulTorch = 343,
  ChorusPlant = 344,
  ChorusFruit = 345,
  PoppedChorusFruit = 346,
  EndRod = 347,
  EndGateway = 348,
  CopperBulbOff = 349,
  CopperBulbOn = 350,
  RepeaterOff = 351,
  RepeaterOn = 352,
  Hopper = 353,
  Observer = 354,
  Mace = 355,
  BreezeRod = 356,
  HeavyCore = 357,
  WindCharge = 358,
  Snowball = 359,
  WitherSkeletonSkull = 360,
  ShulkerShell = 361,
  ArmadilloScute = 362,
  WolfArmor = 363,
  Saddle = 364,
  OakBoat = 365,
  Minecart = 366,
  NameTag = 367,
  GoldenCarrot = 368,
  PotionFireResistance = 369,
  PotionRegeneration = 370,
  PotionNightVision = 371,
  EchoShard = 372,
  RecoveryCompass = 373,
  CopperDoorClosed = 374,
  CopperDoorOpen = 375,
}

export type SoundMat = 'grass' | 'dirt' | 'stone' | 'wood' | 'sand' | 'glass' | 'leaves' | 'water' | 'snow';

export interface BlockDef {
  id: ItemId;
  name: string;
  tiles?: [number, number, number];
  transparent?: boolean;
  liquid?: boolean;
  cross?: boolean;
  light?: number;
  hardness: number;
  tool?: 'pick' | 'axe' | 'shovel' | 'hoe' | 'shears' | 'sword';
  minTier?: number;
  drop?: ItemId;
  dropCount?: number;
  sound: SoundMat;
  placeable: boolean;
  food?: number;
  pickTier?: number;
  pickSpeed?: number;
  axeSpeed?: number;
  shovelSpeed?: number;
  hoeTier?: number;
  swordDamage?: number;
  armorPoints?: number;
  armorSlot?: 'head' | 'chest' | 'legs' | 'feet' | 'shield';
  fuelValue?: number;
  potionEffect?: 'heal' | 'strength' | 'swiftness' | 'fire_res' | 'regen' | 'night_vision';
  colorHint: string;
}

export const ITEMS: Record<number, BlockDef> = {
  [ItemId.Grass]: { id: ItemId.Grass, name: 'Grass Block', tiles: [0, 1, 2], hardness: 0.6, tool: 'shovel', drop: ItemId.Dirt, sound: 'grass', placeable: true, colorHint: '#5c8f42' },
  [ItemId.Dirt]: { id: ItemId.Dirt, name: 'Dirt', tiles: [2, 2, 2], hardness: 0.5, tool: 'shovel', sound: 'dirt', placeable: true, colorHint: '#7c5c3c' },
  [ItemId.Stone]: { id: ItemId.Stone, name: 'Stone', tiles: [3, 3, 3], hardness: 1.5, tool: 'pick', minTier: 1, drop: ItemId.Cobble, sound: 'stone', placeable: true, colorHint: '#80807c' },
  [ItemId.Cobble]: { id: ItemId.Cobble, name: 'Cobblestone', tiles: [4, 4, 4], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#6d6d6a' },
  [ItemId.Sand]: { id: ItemId.Sand, name: 'Sand', tiles: [5, 5, 5], hardness: 0.5, tool: 'shovel', sound: 'sand', placeable: true, colorHint: '#d2c28c' },
  [ItemId.Log]: { id: ItemId.Log, name: 'Oak Log', tiles: [7, 6, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#6b4f2f' },
  [ItemId.Planks]: { id: ItemId.Planks, name: 'Oak Planks', tiles: [8, 8, 8], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#ad8952' },
  [ItemId.Leaves]: { id: ItemId.Leaves, name: 'Oak Leaves', tiles: [9, 9, 9], transparent: true, hardness: 0.2, tool: 'shears', drop: ItemId.Apple, dropCount: 1, sound: 'leaves', placeable: true, colorHint: '#3b6a28' },
  [ItemId.Glass]: { id: ItemId.Glass, name: 'Glass', tiles: [10, 10, 10], transparent: true, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#c4dce4' },
  [ItemId.Brick]: { id: ItemId.Brick, name: 'Bricks', tiles: [11, 11, 11], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#964634' },
  [ItemId.CoalOre]: { id: ItemId.CoalOre, name: 'Coal Ore', tiles: [12, 12, 12], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.Coal, sound: 'stone', placeable: true, colorHint: '#2e2e30' },
  [ItemId.IronOre]: { id: ItemId.IronOre, name: 'Iron Ore', tiles: [13, 13, 13], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.RawIron, sound: 'stone', placeable: true, colorHint: '#cca484' },
  [ItemId.GoldOre]: { id: ItemId.GoldOre, name: 'Gold Ore', tiles: [14, 14, 14], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.RawGold, sound: 'stone', placeable: true, colorHint: '#d6b23e' },
  [ItemId.DiamondOre]: { id: ItemId.DiamondOre, name: 'Diamond Ore', tiles: [15, 15, 15], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.Diamond, sound: 'stone', placeable: true, colorHint: '#4ec4ce' },
  [ItemId.Snow]: { id: ItemId.Snow, name: 'Snow Block', tiles: [16, 16, 16], hardness: 0.2, tool: 'shovel', sound: 'snow', placeable: true, colorHint: '#e5e9f0' },
  [ItemId.Bedrock]: { id: ItemId.Bedrock, name: 'Bedrock', tiles: [17, 17, 17], hardness: -1, sound: 'stone', placeable: true, colorHint: '#323236' },
  [ItemId.Water]: { id: ItemId.Water, name: 'Water', tiles: [18, 18, 18], transparent: true, liquid: true, hardness: -1, sound: 'water', placeable: false, colorHint: '#2d7fb8' },
  [ItemId.Torch]: { id: ItemId.Torch, name: 'Torch', tiles: [19, 19, 19], transparent: true, cross: true, light: 14, hardness: 0, sound: 'wood', placeable: true, colorHint: '#f5b041' },
  [ItemId.Glowstone]: { id: ItemId.Glowstone, name: 'Glowstone', tiles: [20, 20, 20], light: 15, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#f4c76b' },
  [ItemId.CraftingTable]: { id: ItemId.CraftingTable, name: 'Crafting Table', tiles: [21, 22, 8], hardness: 2.5, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#a17543' },
  [ItemId.TallGrass]: { id: ItemId.TallGrass, name: 'Tall Grass', tiles: [23, 23, 23], transparent: true, cross: true, hardness: 0, drop: ItemId.WheatSeeds, sound: 'leaves', placeable: true, colorHint: '#5b8c3e' },
  [ItemId.Wildflower]: { id: ItemId.Wildflower, name: 'Wildflower', tiles: [24, 24, 24], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#e26a5a' },
  [ItemId.PineLog]: { id: ItemId.PineLog, name: 'Spruce Log', tiles: [7, 25, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#4a3423' },
  [ItemId.PineLeaves]: { id: ItemId.PineLeaves, name: 'Spruce Leaves', tiles: [26, 26, 26], transparent: true, hardness: 0.2, tool: 'shears', drop: ItemId.Air, sound: 'leaves', placeable: true, colorHint: '#274d35' },
  [ItemId.EmeraldOre]: { id: ItemId.EmeraldOre, name: 'Emerald Ore', tiles: [27, 27, 27], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.Emerald, sound: 'stone', placeable: true, colorHint: '#38c76f' },
  [ItemId.BirchLog]: { id: ItemId.BirchLog, name: 'Birch Log', tiles: [7, 28, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#d8d5cc' },
  [ItemId.BirchLeaves]: { id: ItemId.BirchLeaves, name: 'Birch Leaves', tiles: [29, 29, 29], transparent: true, hardness: 0.2, tool: 'shears', drop: ItemId.Apple, dropCount: 1, sound: 'leaves', placeable: true, colorHint: '#5e8c3d' },
  [ItemId.Sandstone]: { id: ItemId.Sandstone, name: 'Sandstone', tiles: [30, 31, 30], hardness: 0.8, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#dbc992' },
  [ItemId.Gravel]: { id: ItemId.Gravel, name: 'Gravel', tiles: [48, 48, 48], hardness: 0.6, tool: 'shovel', drop: ItemId.Flint, sound: 'sand', placeable: true, colorHint: '#7a7874' },
  [ItemId.MossyCobble]: { id: ItemId.MossyCobble, name: 'Mossy Cobble', tiles: [49, 49, 49], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#4d6b47' },
  [ItemId.Obsidian]: { id: ItemId.Obsidian, name: 'Obsidian', tiles: [50, 50, 50], hardness: 50.0, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#1d1429' },
  [ItemId.Netherrack]: { id: ItemId.Netherrack, name: 'Netherrack', tiles: [51, 51, 51], hardness: 0.4, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#6e2624' },
  [ItemId.SoulSand]: { id: ItemId.SoulSand, name: 'Soul Sand', tiles: [52, 52, 52], hardness: 0.5, tool: 'shovel', sound: 'sand', placeable: true, colorHint: '#4d392d' },
  [ItemId.NetherBrick]: { id: ItemId.NetherBrick, name: 'Nether Brick', tiles: [53, 53, 53], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#3b1c22' },
  [ItemId.QuartzOre]: { id: ItemId.QuartzOre, name: 'Quartz Ore', tiles: [54, 54, 54], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.Quartz, sound: 'stone', placeable: true, colorHint: '#d8cfc4' },
  [ItemId.Lava]: { id: ItemId.Lava, name: 'Lava', tiles: [55, 55, 55], transparent: false, liquid: true, light: 15, hardness: -1, sound: 'water', placeable: false, colorHint: '#e85d1a' },
  [ItemId.NetherPortal]: { id: ItemId.NetherPortal, name: 'Nether Portal', tiles: [56, 56, 56], transparent: true, light: 12, hardness: -1, sound: 'glass', placeable: true, colorHint: '#8b3dff' },
  [ItemId.Furnace]: { id: ItemId.Furnace, name: 'Furnace', tiles: [57, 58, 57], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#6b6d72' },
  [ItemId.Chest]: { id: ItemId.Chest, name: 'Chest', tiles: [59, 60, 59], hardness: 2.5, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#9c6c34' },
  [ItemId.TNT]: { id: ItemId.TNT, name: 'TNT', tiles: [61, 62, 61], hardness: 0, sound: 'wood', placeable: true, colorHint: '#c73a2c' },
  [ItemId.Wool]: { id: ItemId.Wool, name: 'White Wool', tiles: [63, 63, 63], hardness: 0.8, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#edeae1' },
  [ItemId.Bed]: { id: ItemId.Bed, name: 'Bed', tiles: [64, 65, 8], hardness: 0.2, sound: 'wood', placeable: true, colorHint: '#b8322c' },
  [ItemId.Cactus]: { id: ItemId.Cactus, name: 'Cactus', tiles: [66, 67, 66], hardness: 0.4, sound: 'leaves', placeable: true, colorHint: '#3b7a32' },
  [ItemId.SugarCane]: { id: ItemId.SugarCane, name: 'Sugar Cane', tiles: [68, 68, 68], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#7dc95e' },
  [ItemId.Pumpkin]: { id: ItemId.Pumpkin, name: "Jack o'Lantern", tiles: [69, 70, 69], light: 14, hardness: 1.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#d97b1e' },
  [ItemId.Ice]: { id: ItemId.Ice, name: 'Packed Ice', tiles: [71, 71, 71], transparent: true, hardness: 0.5, tool: 'pick', sound: 'glass', placeable: true, colorHint: '#8fc5f0' },
  [ItemId.Deepslate]: { id: ItemId.Deepslate, name: 'Deepslate', tiles: [72, 72, 72], hardness: 3.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#43454d' },
  [ItemId.Bookshelf]: { id: ItemId.Bookshelf, name: 'Bookshelf', tiles: [8, 73, 8], hardness: 1.5, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#8a5d34' },

  // Resources & Food
  [ItemId.Stick]: { id: ItemId.Stick, name: 'Stick', tiles: [32, 32, 32], hardness: 0, sound: 'wood', placeable: false, fuelValue: 1, colorHint: '#9c7847' },
  [ItemId.Coal]: { id: ItemId.Coal, name: 'Coal', tiles: [33, 33, 33], hardness: 0, sound: 'stone', placeable: false, fuelValue: 8, colorHint: '#262628' },
  [ItemId.IronIngot]: { id: ItemId.IronIngot, name: 'Iron Ingot', tiles: [34, 34, 34], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d2d4d8' },
  [ItemId.GoldIngot]: { id: ItemId.GoldIngot, name: 'Gold Ingot', tiles: [35, 35, 35], hardness: 0, sound: 'stone', placeable: false, colorHint: '#e8c44a' },
  [ItemId.Diamond]: { id: ItemId.Diamond, name: 'Diamond', tiles: [36, 36, 36], hardness: 0, sound: 'glass', placeable: false, colorHint: '#5ae0eb' },
  [ItemId.Emerald]: { id: ItemId.Emerald, name: 'Emerald', tiles: [37, 37, 37], hardness: 0, sound: 'glass', placeable: false, colorHint: '#43db7e' },
  [ItemId.Porkchop]: { id: ItemId.Porkchop, name: 'Cooked Porkchop', tiles: [38, 38, 38], hardness: 0, sound: 'dirt', placeable: false, food: 8, colorHint: '#d87d68' },
  [ItemId.Apple]: { id: ItemId.Apple, name: 'Apple', tiles: [39, 39, 39], hardness: 0, sound: 'leaves', placeable: false, food: 4, colorHint: '#d14338' },

  // Pickaxes
  [ItemId.WoodPick]: { id: ItemId.WoodPick, name: 'Wooden Pickaxe', tiles: [40, 40, 40], hardness: 0, sound: 'wood', placeable: false, pickTier: 1, pickSpeed: 2.8, swordDamage: 3, colorHint: '#a37b49' },
  [ItemId.StonePick]: { id: ItemId.StonePick, name: 'Stone Pickaxe', tiles: [41, 41, 41], hardness: 0, sound: 'stone', placeable: false, pickTier: 2, pickSpeed: 4.8, swordDamage: 4, colorHint: '#8b8e94' },
  [ItemId.IronPick]: { id: ItemId.IronPick, name: 'Iron Pickaxe', tiles: [42, 42, 42], hardness: 0, sound: 'stone', placeable: false, pickTier: 3, pickSpeed: 7.5, swordDamage: 5, colorHint: '#dce0e6' },
  [ItemId.DiamondPick]: { id: ItemId.DiamondPick, name: 'Diamond Pickaxe', tiles: [43, 43, 43], hardness: 0, sound: 'glass', placeable: false, pickTier: 4, pickSpeed: 12.0, swordDamage: 6, colorHint: '#53dce8' },

  // Swords
  [ItemId.WoodSword]: { id: ItemId.WoodSword, name: 'Wooden Sword', tiles: [44, 44, 44], hardness: 0, sound: 'wood', placeable: false, swordDamage: 5, colorHint: '#a37b49' },
  [ItemId.StoneSword]: { id: ItemId.StoneSword, name: 'Stone Sword', tiles: [45, 45, 45], hardness: 0, sound: 'stone', placeable: false, swordDamage: 7, colorHint: '#8b8e94' },
  [ItemId.IronSword]: { id: ItemId.IronSword, name: 'Iron Sword', tiles: [46, 46, 46], hardness: 0, sound: 'stone', placeable: false, swordDamage: 9, colorHint: '#dce0e6' },
  [ItemId.DiamondSword]: { id: ItemId.DiamondSword, name: 'Diamond Sword', tiles: [47, 47, 47], hardness: 0, sound: 'glass', placeable: false, swordDamage: 12, colorHint: '#53dce8' },

  // Axes & Shovels
  [ItemId.WoodAxe]: { id: ItemId.WoodAxe, name: 'Wooden Axe', tiles: [74, 74, 74], hardness: 0, sound: 'wood', placeable: false, axeSpeed: 3.0, swordDamage: 5, colorHint: '#a37b49' },
  [ItemId.StoneAxe]: { id: ItemId.StoneAxe, name: 'Stone Axe', tiles: [75, 75, 75], hardness: 0, sound: 'stone', placeable: false, axeSpeed: 5.0, swordDamage: 7, colorHint: '#8b8e94' },
  [ItemId.IronAxe]: { id: ItemId.IronAxe, name: 'Iron Axe', tiles: [76, 76, 76], hardness: 0, sound: 'stone', placeable: false, axeSpeed: 7.5, swordDamage: 9, colorHint: '#dce0e6' },
  [ItemId.DiamondAxe]: { id: ItemId.DiamondAxe, name: 'Diamond Axe', tiles: [77, 77, 77], hardness: 0, sound: 'glass', placeable: false, axeSpeed: 11.0, swordDamage: 11, colorHint: '#53dce8' },
  [ItemId.WoodShovel]: { id: ItemId.WoodShovel, name: 'Wooden Shovel', tiles: [78, 78, 78], hardness: 0, sound: 'wood', placeable: false, shovelSpeed: 3.0, swordDamage: 3, colorHint: '#a37b49' },
  [ItemId.StoneShovel]: { id: ItemId.StoneShovel, name: 'Stone Shovel', tiles: [79, 79, 79], hardness: 0, sound: 'stone', placeable: false, shovelSpeed: 5.0, swordDamage: 4, colorHint: '#8b8e94' },
  [ItemId.IronShovel]: { id: ItemId.IronShovel, name: 'Iron Shovel', tiles: [80, 80, 80], hardness: 0, sound: 'stone', placeable: false, shovelSpeed: 7.5, swordDamage: 5, colorHint: '#dce0e6' },
  [ItemId.DiamondShovel]: { id: ItemId.DiamondShovel, name: 'Diamond Shovel', tiles: [81, 81, 81], hardness: 0, sound: 'glass', placeable: false, shovelSpeed: 11.0, swordDamage: 6, colorHint: '#53dce8' },

  // Materials, Food & Gear (82..94)
  [ItemId.RawIron]: { id: ItemId.RawIron, name: 'Raw Iron', tiles: [82, 82, 82], hardness: 0, sound: 'stone', placeable: false, colorHint: '#cca484' },
  [ItemId.RawGold]: { id: ItemId.RawGold, name: 'Raw Gold', tiles: [83, 83, 83], hardness: 0, sound: 'stone', placeable: false, colorHint: '#e0bc42' },
  [ItemId.RawPorkchop]: { id: ItemId.RawPorkchop, name: 'Raw Porkchop', tiles: [84, 84, 84], hardness: 0, sound: 'dirt', placeable: false, food: 3, colorHint: '#e39696' },
  [ItemId.RawBeef]: { id: ItemId.RawBeef, name: 'Raw Beef', tiles: [85, 85, 85], hardness: 0, sound: 'dirt', placeable: false, food: 3, colorHint: '#b83e38' },
  [ItemId.Steak]: { id: ItemId.Steak, name: 'Cooked Steak', tiles: [86, 86, 86], hardness: 0, sound: 'dirt', placeable: false, food: 8, colorHint: '#7a3f28' },
  [ItemId.Leather]: { id: ItemId.Leather, name: 'Leather', tiles: [87, 87, 87], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#8f522e' },
  [ItemId.Feather]: { id: ItemId.Feather, name: 'Feather', tiles: [88, 88, 88], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#f0f0f0' },
  [ItemId.String]: { id: ItemId.String, name: 'String', tiles: [89, 89, 89], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#e6e8ed' },
  [ItemId.Gunpowder]: { id: ItemId.Gunpowder, name: 'Gunpowder', tiles: [90, 90, 90], hardness: 0, sound: 'sand', placeable: false, colorHint: '#5c5e63' },
  [ItemId.Bone]: { id: ItemId.Bone, name: 'Bone', tiles: [91, 91, 91], hardness: 0, sound: 'stone', placeable: false, colorHint: '#ece9dc' },
  [ItemId.Flint]: { id: ItemId.Flint, name: 'Flint', tiles: [92, 92, 92], hardness: 0, sound: 'stone', placeable: false, colorHint: '#3b3d42' },
  [ItemId.EnderPearl]: { id: ItemId.EnderPearl, name: 'Ender Pearl', tiles: [93, 93, 93], hardness: 0, sound: 'glass', placeable: false, colorHint: '#1d7569' },
  [ItemId.Quartz]: { id: ItemId.Quartz, name: 'Nether Quartz', tiles: [94, 94, 94], hardness: 0, sound: 'glass', placeable: false, colorHint: '#f0ebe1' },
  [ItemId.Bow]: { id: ItemId.Bow, name: 'Bow', tiles: [95, 95, 95], hardness: 0, sound: 'wood', placeable: false, colorHint: '#9c7847' },
  [ItemId.Arrow]: { id: ItemId.Arrow, name: 'Arrow', tiles: [96, 96, 96], hardness: 0, sound: 'wood', placeable: false, colorHint: '#cfccc4' },
  [ItemId.FlintAndSteel]: { id: ItemId.FlintAndSteel, name: 'Flint & Steel', tiles: [97, 97, 97], hardness: 0, sound: 'stone', placeable: false, colorHint: '#b3b8bf' },
  [ItemId.Bucket]: { id: ItemId.Bucket, name: 'Iron Bucket', tiles: [98, 98, 98], hardness: 0, sound: 'stone', placeable: false, colorHint: '#c5cad2' },
  [ItemId.WaterBucket]: { id: ItemId.WaterBucket, name: 'Water Bucket', tiles: [99, 99, 99], hardness: 0, sound: 'water', placeable: false, colorHint: '#3b82f6' },
  [ItemId.LavaBucket]: { id: ItemId.LavaBucket, name: 'Lava Bucket', tiles: [100, 100, 100], hardness: 0, sound: 'water', placeable: false, fuelValue: 16, colorHint: '#f97316' },
  [ItemId.LeatherArmor]: { id: ItemId.LeatherArmor, name: 'Leather Tunic', tiles: [203, 203, 203], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 6, armorSlot: 'chest', colorHint: '#8f522e' },
  [ItemId.IronArmor]: { id: ItemId.IronArmor, name: 'Iron Chestplate', tiles: [207, 207, 207], hardness: 0, sound: 'stone', placeable: false, armorPoints: 14, armorSlot: 'chest', colorHint: '#d2d4d8' },
  [ItemId.DiamondArmor]: { id: ItemId.DiamondArmor, name: 'Diamond Chestplate', tiles: [211, 211, 211], hardness: 0, sound: 'glass', placeable: false, armorPoints: 20, armorSlot: 'chest', colorHint: '#5ae0eb' },

  // Expanded Minecraft Blocks (95..161 -> tiles 101..167)
  [ItemId.JungleLog]: { id: ItemId.JungleLog, name: 'Jungle Log', tiles: [7, 101, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#5b4a26' },
  [ItemId.JungleLeaves]: { id: ItemId.JungleLeaves, name: 'Jungle Leaves', tiles: [102, 102, 102], transparent: true, hardness: 0.2, tool: 'shears', drop: ItemId.Apple, sound: 'leaves', placeable: true, colorHint: '#3f8f29' },
  [ItemId.AcaciaLog]: { id: ItemId.AcaciaLog, name: 'Acacia Log', tiles: [7, 103, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#6d655e' },
  [ItemId.AcaciaLeaves]: { id: ItemId.AcaciaLeaves, name: 'Acacia Leaves', tiles: [104, 104, 104], transparent: true, hardness: 0.2, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#6b9436' },
  [ItemId.SprucePlanks]: { id: ItemId.SprucePlanks, name: 'Spruce Planks', tiles: [105, 105, 105], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#6e4d2c' },
  [ItemId.BirchPlanks]: { id: ItemId.BirchPlanks, name: 'Birch Planks', tiles: [106, 106, 106], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#d4c38e' },
  [ItemId.JunglePlanks]: { id: ItemId.JunglePlanks, name: 'Jungle Planks', tiles: [107, 107, 107], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#a67653' },
  [ItemId.StoneBricks]: { id: ItemId.StoneBricks, name: 'Stone Bricks', tiles: [108, 108, 108], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#7b7d80' },
  [ItemId.MossyStoneBricks]: { id: ItemId.MossyStoneBricks, name: 'Mossy Stone Bricks', tiles: [109, 109, 109], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#5b6b57' },
  [ItemId.SmoothStone]: { id: ItemId.SmoothStone, name: 'Smooth Stone', tiles: [110, 110, 110], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#9da0a3' },
  [ItemId.ChiseledStone]: { id: ItemId.ChiseledStone, name: 'Chiseled Stone Brick', tiles: [111, 111, 111], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#76787c' },
  [ItemId.RedSand]: { id: ItemId.RedSand, name: 'Red Sand', tiles: [112, 112, 112], hardness: 0.5, tool: 'shovel', sound: 'sand', placeable: true, colorHint: '#bd6128' },
  [ItemId.Terracotta]: { id: ItemId.Terracotta, name: 'Terracotta', tiles: [113, 113, 113], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#985c45' },
  [ItemId.OrangeTerracotta]: { id: ItemId.OrangeTerracotta, name: 'Orange Terracotta', tiles: [114, 114, 114], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#a15226' },
  [ItemId.YellowTerracotta]: { id: ItemId.YellowTerracotta, name: 'Yellow Terracotta', tiles: [115, 115, 115], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#ba8524' },
  [ItemId.WhiteTerracotta]: { id: ItemId.WhiteTerracotta, name: 'White Terracotta', tiles: [116, 116, 116], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#d1b2a1' },
  [ItemId.Mycelium]: { id: ItemId.Mycelium, name: 'Mycelium', tiles: [117, 118, 2], hardness: 0.6, tool: 'shovel', drop: ItemId.Dirt, sound: 'grass', placeable: true, colorHint: '#6e6268' },
  [ItemId.MushroomBlockRed]: { id: ItemId.MushroomBlockRed, name: 'Red Mushroom Cap', tiles: [119, 119, 119], hardness: 0.2, tool: 'axe', drop: ItemId.RedMushroom, sound: 'wood', placeable: true, colorHint: '#b82a27' },
  [ItemId.MushroomBlockBrown]: { id: ItemId.MushroomBlockBrown, name: 'Brown Mushroom Cap', tiles: [120, 120, 120], hardness: 0.2, tool: 'axe', drop: ItemId.BrownMushroom, sound: 'wood', placeable: true, colorHint: '#946e50' },
  [ItemId.MushroomStem]: { id: ItemId.MushroomStem, name: 'Mushroom Stem', tiles: [121, 121, 121], hardness: 0.2, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#d2cec4' },
  [ItemId.Bamboo]: { id: ItemId.Bamboo, name: 'Bamboo', tiles: [122, 122, 122], transparent: true, cross: true, hardness: 1.0, tool: 'sword', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#5ea832' },
  [ItemId.MelonBlock]: { id: ItemId.MelonBlock, name: 'Melon', tiles: [123, 124, 123], hardness: 1.0, tool: 'axe', drop: ItemId.MelonSlice, dropCount: 4, sound: 'wood', placeable: true, colorHint: '#6da12e' },
  [ItemId.Clay]: { id: ItemId.Clay, name: 'Clay Block', tiles: [125, 125, 125], hardness: 0.6, tool: 'shovel', drop: ItemId.ClayBall, dropCount: 4, sound: 'dirt', placeable: true, colorHint: '#9ea5b3' },
  [ItemId.CoalBlock]: { id: ItemId.CoalBlock, name: 'Block of Coal', tiles: [126, 126, 126], hardness: 3.0, tool: 'pick', minTier: 2, sound: 'stone', placeable: true, fuelValue: 64, colorHint: '#18181b' },
  [ItemId.IronBlock]: { id: ItemId.IronBlock, name: 'Block of Iron', tiles: [127, 127, 127], hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#dbdfe6' },
  [ItemId.GoldBlock]: { id: ItemId.GoldBlock, name: 'Block of Gold', tiles: [128, 128, 128], hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#f7d147' },
  [ItemId.DiamondBlock]: { id: ItemId.DiamondBlock, name: 'Block of Diamond', tiles: [129, 129, 129], hardness: 5.0, tool: 'pick', minTier: 3, sound: 'glass', placeable: true, colorHint: '#5de8f2' },
  [ItemId.EmeraldBlock]: { id: ItemId.EmeraldBlock, name: 'Block of Emerald', tiles: [130, 130, 130], hardness: 5.0, tool: 'pick', minTier: 3, sound: 'glass', placeable: true, colorHint: '#3ae078' },
  [ItemId.LapisBlock]: { id: ItemId.LapisBlock, name: 'Lapis Lazuli Block', tiles: [131, 131, 131], hardness: 3.0, tool: 'pick', minTier: 2, sound: 'stone', placeable: true, colorHint: '#2247a8' },
  [ItemId.RedstoneBlock]: { id: ItemId.RedstoneBlock, name: 'Block of Redstone', tiles: [132, 132, 132], hardness: 3.0, tool: 'pick', minTier: 2, light: 8, sound: 'stone', placeable: true, colorHint: '#b81d18' },
  [ItemId.CopperOre]: { id: ItemId.CopperOre, name: 'Copper Ore', tiles: [133, 133, 133], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.RawCopper, dropCount: 2, sound: 'stone', placeable: true, colorHint: '#c97447' },
  [ItemId.LapisOre]: { id: ItemId.LapisOre, name: 'Lapis Lazuli Ore', tiles: [134, 134, 134], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.LapisLazuli, dropCount: 4, sound: 'stone', placeable: true, colorHint: '#2956c7' },
  [ItemId.RedstoneOre]: { id: ItemId.RedstoneOre, name: 'Redstone Ore', tiles: [135, 135, 135], hardness: 3.0, tool: 'pick', minTier: 1, drop: ItemId.RedstoneDust, dropCount: 4, sound: 'stone', placeable: true, colorHint: '#cf2721' },
  [ItemId.Farmland]: { id: ItemId.Farmland, name: 'Farmland', tiles: [136, 2, 2], hardness: 0.6, tool: 'shovel', drop: ItemId.Dirt, sound: 'dirt', placeable: true, colorHint: '#5c3f24' },
  [ItemId.WheatCrop1]: { id: ItemId.WheatCrop1, name: 'Wheat Sprout', tiles: [137, 137, 137], transparent: true, cross: true, hardness: 0, drop: ItemId.WheatSeeds, sound: 'leaves', placeable: false, colorHint: '#61a838' },
  [ItemId.WheatCrop2]: { id: ItemId.WheatCrop2, name: 'Growing Wheat', tiles: [138, 138, 138], transparent: true, cross: true, hardness: 0, drop: ItemId.WheatSeeds, sound: 'leaves', placeable: false, colorHint: '#8eb844' },
  [ItemId.WheatCrop3]: { id: ItemId.WheatCrop3, name: 'Ripe Wheat', tiles: [139, 139, 139], transparent: true, cross: true, hardness: 0, drop: ItemId.Wheat, dropCount: 2, sound: 'leaves', placeable: false, colorHint: '#d9b543' },
  [ItemId.OakDoorClosed]: { id: ItemId.OakDoorClosed, name: 'Oak Door', tiles: [140, 140, 140], transparent: true, hardness: 3.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#9e7442' },
  [ItemId.OakDoorOpen]: { id: ItemId.OakDoorOpen, name: 'Oak Door (Open)', tiles: [141, 141, 141], transparent: true, cross: true, hardness: 3.0, tool: 'axe', drop: ItemId.OakDoorClosed, sound: 'wood', placeable: false, colorHint: '#9e7442' },
  [ItemId.Ladder]: { id: ItemId.Ladder, name: 'Ladder', tiles: [142, 142, 142], transparent: true, cross: true, hardness: 0.4, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#a37b49' },
  [ItemId.Fence]: { id: ItemId.Fence, name: 'Oak Fence', tiles: [143, 143, 143], transparent: true, cross: true, hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#ad8952' },
  [ItemId.SlabStone]: { id: ItemId.SlabStone, name: 'Stone Slab', tiles: [110, 110, 110], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#9da0a3' },
  [ItemId.SlabPlanks]: { id: ItemId.SlabPlanks, name: 'Oak Slab', tiles: [8, 8, 8], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#ad8952' },
  [ItemId.Lantern]: { id: ItemId.Lantern, name: 'Lantern', tiles: [144, 144, 144], transparent: true, cross: true, light: 15, hardness: 3.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#f5b841' },
  [ItemId.Campfire]: { id: ItemId.Campfire, name: 'Campfire', tiles: [145, 145, 145], transparent: true, cross: true, light: 15, hardness: 2.0, tool: 'axe', drop: ItemId.Charcoal, dropCount: 2, sound: 'wood', placeable: true, colorHint: '#ff7b24' },
  [ItemId.HayBale]: { id: ItemId.HayBale, name: 'Hay Bale', tiles: [146, 147, 146], hardness: 0.5, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#d1ad38' },
  [ItemId.GlassPane]: { id: ItemId.GlassPane, name: 'Glass Pane', tiles: [10, 10, 10], transparent: true, cross: true, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#c4dce4' },
  [ItemId.EnchantingTable]: { id: ItemId.EnchantingTable, name: 'Enchanting Table', tiles: [148, 149, 50], light: 7, hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#7c2ae8' },
  [ItemId.Anvil]: { id: ItemId.Anvil, name: 'Anvil', tiles: [150, 151, 150], hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#43464d' },
  [ItemId.BrewingStand]: { id: ItemId.BrewingStand, name: 'Brewing Stand', tiles: [152, 152, 152], transparent: true, cross: true, light: 4, hardness: 0.5, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#d6a447' },
  [ItemId.Jukebox]: { id: ItemId.Jukebox, name: 'Jukebox', tiles: [153, 73, 8], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#754c29' },
  [ItemId.LeverOff]: { id: ItemId.LeverOff, name: 'Lever', tiles: [154, 154, 154], transparent: true, cross: true, hardness: 0, sound: 'wood', placeable: true, colorHint: '#7a7d82' },
  [ItemId.LeverOn]: { id: ItemId.LeverOn, name: 'Lever (ON)', tiles: [155, 155, 155], transparent: true, cross: true, light: 5, hardness: 0, drop: ItemId.LeverOff, sound: 'wood', placeable: false, colorHint: '#ef4444' },
  [ItemId.RedstoneLampOff]: { id: ItemId.RedstoneLampOff, name: 'Redstone Lamp', tiles: [156, 156, 156], hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#5c3c24' },
  [ItemId.RedstoneLampOn]: { id: ItemId.RedstoneLampOn, name: 'Redstone Lamp (Lit)', tiles: [157, 157, 157], light: 15, hardness: 0.3, drop: ItemId.RedstoneLampOff, sound: 'glass', placeable: false, colorHint: '#ffd470' },
  [ItemId.RedstoneWire]: { id: ItemId.RedstoneWire, name: 'Redstone Wire', tiles: [158, 158, 158], transparent: true, cross: true, hardness: 0, drop: ItemId.RedstoneDust, sound: 'sand', placeable: true, colorHint: '#dc2626' },
  [ItemId.Piston]: { id: ItemId.Piston, name: 'Piston', tiles: [159, 160, 4], hardness: 1.5, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#a3804e' },
  [ItemId.EndStone]: { id: ItemId.EndStone, name: 'End Stone', tiles: [161, 161, 161], hardness: 3.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#dedea2' },
  [ItemId.EndPortalFrame]: { id: ItemId.EndPortalFrame, name: 'End Portal Frame', tiles: [162, 163, 161], light: 6, hardness: -1, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#3b7362' },
  [ItemId.EndPortal]: { id: ItemId.EndPortal, name: 'End Portal', tiles: [164, 164, 164], transparent: true, light: 15, hardness: -1, sound: 'glass', placeable: false, colorHint: '#0b0c1a' },
  [ItemId.PurpurBlock]: { id: ItemId.PurpurBlock, name: 'Purpur Block', tiles: [165, 165, 165], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#a876a8' },
  [ItemId.DragonEgg]: { id: ItemId.DragonEgg, name: 'Dragon Egg', tiles: [166, 166, 166], light: 8, hardness: 3.0, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#22142b' },
  [ItemId.EndCrystalBlock]: { id: ItemId.EndCrystalBlock, name: 'End Crystal', tiles: [167, 167, 167], transparent: true, light: 14, hardness: 0, sound: 'glass', placeable: true, colorHint: '#e879f9' },
  [ItemId.WoolRed]: { id: ItemId.WoolRed, name: 'Red Wool', tiles: [168, 168, 168], hardness: 0.8, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#b8322c' },
  [ItemId.WoolBlue]: { id: ItemId.WoolBlue, name: 'Blue Wool', tiles: [169, 169, 169], hardness: 0.8, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#2e4ba8' },
  [ItemId.WoolYellow]: { id: ItemId.WoolYellow, name: 'Yellow Wool', tiles: [170, 170, 170], hardness: 0.8, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#e0b834' },
  [ItemId.WoolGreen]: { id: ItemId.WoolGreen, name: 'Green Wool', tiles: [171, 171, 171], hardness: 0.8, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#437328' },

  // Expanded Items, Crops, Potions, Armor & Netherite (162..243 -> tiles 172..253)
  [ItemId.GoldNugget]: { id: ItemId.GoldNugget, name: 'Gold Nugget', tiles: [172, 172, 172], hardness: 0, sound: 'stone', placeable: false, colorHint: '#f2cf4e' },
  [ItemId.Charcoal]: { id: ItemId.Charcoal, name: 'Charcoal', tiles: [173, 173, 173], hardness: 0, sound: 'stone', placeable: false, fuelValue: 8, colorHint: '#302b28' },
  [ItemId.CopperIngot]: { id: ItemId.CopperIngot, name: 'Copper Ingot', tiles: [174, 174, 174], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d67c4b' },
  [ItemId.RedstoneDust]: { id: ItemId.RedstoneDust, name: 'Redstone Dust', tiles: [175, 175, 175], hardness: 0, sound: 'sand', placeable: false, colorHint: '#e32620' },
  [ItemId.LapisLazuli]: { id: ItemId.LapisLazuli, name: 'Lapis Lazuli', tiles: [176, 176, 176], hardness: 0, sound: 'stone', placeable: false, colorHint: '#2653cc' },
  [ItemId.ClayBall]: { id: ItemId.ClayBall, name: 'Clay Ball', tiles: [177, 177, 177], hardness: 0, sound: 'dirt', placeable: false, colorHint: '#9fa8ba' },
  [ItemId.BrickItem]: { id: ItemId.BrickItem, name: 'Brick', tiles: [178, 178, 178], hardness: 0, sound: 'stone', placeable: false, colorHint: '#9e4735' },
  [ItemId.Paper]: { id: ItemId.Paper, name: 'Paper', tiles: [179, 179, 179], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#f0eee6' },
  [ItemId.Book]: { id: ItemId.Book, name: 'Book', tiles: [180, 180, 180], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#754728' },
  [ItemId.Sugar]: { id: ItemId.Sugar, name: 'Sugar', tiles: [181, 181, 181], hardness: 0, sound: 'sand', placeable: false, colorHint: '#f7f7f5' },
  [ItemId.WheatSeeds]: { id: ItemId.WheatSeeds, name: 'Wheat Seeds', tiles: [182, 182, 182], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#76b843' },
  [ItemId.Wheat]: { id: ItemId.Wheat, name: 'Wheat', tiles: [183, 183, 183], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#d9b543' },
  [ItemId.Bread]: { id: ItemId.Bread, name: 'Bread', tiles: [184, 184, 184], hardness: 0, sound: 'dirt', placeable: false, food: 5, colorHint: '#c98e3b' },
  [ItemId.MelonSlice]: { id: ItemId.MelonSlice, name: 'Melon Slice', tiles: [185, 185, 185], hardness: 0, sound: 'leaves', placeable: false, food: 3, colorHint: '#e0483d' },
  [ItemId.Egg]: { id: ItemId.Egg, name: 'Egg', tiles: [186, 186, 186], hardness: 0, sound: 'glass', placeable: false, colorHint: '#ede5cf' },
  [ItemId.MilkBucket]: { id: ItemId.MilkBucket, name: 'Milk Bucket', tiles: [187, 187, 187], hardness: 0, sound: 'water', placeable: false, food: 2, colorHint: '#f7f7f2' },
  [ItemId.Cake]: { id: ItemId.Cake, name: 'Cake', tiles: [188, 188, 188], hardness: 0, sound: 'dirt', placeable: false, food: 14, colorHint: '#f5ede1' },
  [ItemId.GoldenApple]: { id: ItemId.GoldenApple, name: 'Golden Apple', tiles: [189, 189, 189], hardness: 0, sound: 'leaves', placeable: false, food: 10, colorHint: '#f7d147' },
  [ItemId.BakedPotato]: { id: ItemId.BakedPotato, name: 'Baked Potato', tiles: [190, 190, 190], hardness: 0, sound: 'dirt', placeable: false, food: 6, colorHint: '#c9934d' },
  [ItemId.Potato]: { id: ItemId.Potato, name: 'Potato', tiles: [191, 191, 191], hardness: 0, sound: 'dirt', placeable: false, food: 2, colorHint: '#b89458' },
  [ItemId.Carrot]: { id: ItemId.Carrot, name: 'Carrot', tiles: [192, 192, 192], hardness: 0, sound: 'leaves', placeable: false, food: 3, colorHint: '#e87620' },
  [ItemId.PumpkinPie]: { id: ItemId.PumpkinPie, name: 'Pumpkin Pie', tiles: [193, 193, 193], hardness: 0, sound: 'dirt', placeable: false, food: 8, colorHint: '#c96f28' },
  [ItemId.BlazeRod]: { id: ItemId.BlazeRod, name: 'Blaze Rod', tiles: [194, 194, 194], hardness: 0, sound: 'stone', placeable: false, fuelValue: 12, colorHint: '#ffbe30' },
  [ItemId.BlazePowder]: { id: ItemId.BlazePowder, name: 'Blaze Powder', tiles: [195, 195, 195], hardness: 0, sound: 'sand', placeable: false, colorHint: '#ff9019' },
  [ItemId.NetherWart]: { id: ItemId.NetherWart, name: 'Nether Wart', tiles: [196, 196, 196], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#8f1d24' },
  [ItemId.GhastTear]: { id: ItemId.GhastTear, name: 'Ghast Tear', tiles: [197, 197, 197], hardness: 0, sound: 'glass', placeable: false, colorHint: '#d8e6f0' },
  [ItemId.Slimeball]: { id: ItemId.Slimeball, name: 'Slimeball', tiles: [198, 198, 198], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#74c45c' },
  [ItemId.EyeOfEnder]: { id: ItemId.EyeOfEnder, name: 'Eye of Ender', tiles: [199, 199, 199], hardness: 0, sound: 'glass', placeable: false, colorHint: '#22c4a1' },
  [ItemId.PotionHealing]: { id: ItemId.PotionHealing, name: 'Potion of Healing', tiles: [200, 200, 200], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'heal', colorHint: '#ef4444' },
  [ItemId.PotionStrength]: { id: ItemId.PotionStrength, name: 'Potion of Strength', tiles: [201, 201, 201], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'strength', colorHint: '#9333ea' },
  [ItemId.PotionSwiftness]: { id: ItemId.PotionSwiftness, name: 'Potion of Swiftness', tiles: [252, 252, 252], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'swiftness', colorHint: '#38bdf8' },
  [ItemId.WoodHoe]: { id: ItemId.WoodHoe, name: 'Wooden Hoe', tiles: [204, 204, 204], hardness: 0, sound: 'wood', placeable: false, hoeTier: 1, swordDamage: 2, colorHint: '#a37b49' },
  [ItemId.StoneHoe]: { id: ItemId.StoneHoe, name: 'Stone Hoe', tiles: [205, 205, 205], hardness: 0, sound: 'stone', placeable: false, hoeTier: 2, swordDamage: 3, colorHint: '#8b8e94' },
  [ItemId.IronHoe]: { id: ItemId.IronHoe, name: 'Iron Hoe', tiles: [206, 206, 206], hardness: 0, sound: 'stone', placeable: false, hoeTier: 3, swordDamage: 4, colorHint: '#dce0e6' },
  [ItemId.DiamondHoe]: { id: ItemId.DiamondHoe, name: 'Diamond Hoe', tiles: [208, 208, 208], hardness: 0, sound: 'glass', placeable: false, hoeTier: 4, swordDamage: 5, colorHint: '#53dce8' },
  [ItemId.Shears]: { id: ItemId.Shears, name: 'Shears', tiles: [209, 209, 209], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d2d4d8' },
  [ItemId.FishingRod]: { id: ItemId.FishingRod, name: 'Fishing Rod', tiles: [210, 210, 210], hardness: 0, sound: 'wood', placeable: false, colorHint: '#9c7847' },
  [ItemId.Shield]: { id: ItemId.Shield, name: 'Shield', tiles: [212, 212, 212], hardness: 0, sound: 'wood', placeable: false, armorPoints: 4, armorSlot: 'shield', colorHint: '#ad8952' },
  [ItemId.Compass]: { id: ItemId.Compass, name: 'Compass', tiles: [213, 213, 213], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d2d4d8' },
  [ItemId.Clock]: { id: ItemId.Clock, name: 'Clock', tiles: [214, 214, 214], hardness: 0, sound: 'stone', placeable: false, colorHint: '#e8c44a' },
  [ItemId.LeatherHelmet]: { id: ItemId.LeatherHelmet, name: 'Leather Cap', tiles: [202, 202, 202], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 2, armorSlot: 'head', colorHint: '#8f522e' },
  [ItemId.LeatherChestplate]: { id: ItemId.LeatherChestplate, name: 'Leather Tunic', tiles: [203, 203, 203], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 3, armorSlot: 'chest', colorHint: '#8f522e' },
  [ItemId.LeatherLeggings]: { id: ItemId.LeatherLeggings, name: 'Leather Pants', tiles: [215, 215, 215], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 2, armorSlot: 'legs', colorHint: '#8f522e' },
  [ItemId.LeatherBoots]: { id: ItemId.LeatherBoots, name: 'Leather Boots', tiles: [216, 216, 216], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 1, armorSlot: 'feet', colorHint: '#8f522e' },
  [ItemId.IronHelmet]: { id: ItemId.IronHelmet, name: 'Iron Helmet', tiles: [217, 217, 217], hardness: 0, sound: 'stone', placeable: false, armorPoints: 3, armorSlot: 'head', colorHint: '#d2d4d8' },
  [ItemId.IronChestplate]: { id: ItemId.IronChestplate, name: 'Iron Chestplate', tiles: [207, 207, 207], hardness: 0, sound: 'stone', placeable: false, armorPoints: 6, armorSlot: 'chest', colorHint: '#d2d4d8' },
  [ItemId.IronLeggings]: { id: ItemId.IronLeggings, name: 'Iron Leggings', tiles: [218, 218, 218], hardness: 0, sound: 'stone', placeable: false, armorPoints: 5, armorSlot: 'legs', colorHint: '#d2d4d8' },
  [ItemId.IronBoots]: { id: ItemId.IronBoots, name: 'Iron Boots', tiles: [219, 219, 219], hardness: 0, sound: 'stone', placeable: false, armorPoints: 2, armorSlot: 'feet', colorHint: '#d2d4d8' },
  [ItemId.DiamondHelmet]: { id: ItemId.DiamondHelmet, name: 'Diamond Helmet', tiles: [220, 220, 220], hardness: 0, sound: 'glass', placeable: false, armorPoints: 4, armorSlot: 'head', colorHint: '#5ae0eb' },
  [ItemId.DiamondChestplate]: { id: ItemId.DiamondChestplate, name: 'Diamond Chestplate', tiles: [211, 211, 211], hardness: 0, sound: 'glass', placeable: false, armorPoints: 8, armorSlot: 'chest', colorHint: '#5ae0eb' },
  [ItemId.DiamondLeggings]: { id: ItemId.DiamondLeggings, name: 'Diamond Leggings', tiles: [221, 221, 221], hardness: 0, sound: 'glass', placeable: false, armorPoints: 6, armorSlot: 'legs', colorHint: '#5ae0eb' },
  [ItemId.DiamondBoots]: { id: ItemId.DiamondBoots, name: 'Diamond Boots', tiles: [222, 222, 222], hardness: 0, sound: 'glass', placeable: false, armorPoints: 3, armorSlot: 'feet', colorHint: '#5ae0eb' },
  [ItemId.NetheriteScrap]: { id: ItemId.NetheriteScrap, name: 'Netherite Scrap', tiles: [223, 223, 223], hardness: 0, sound: 'stone', placeable: false, colorHint: '#5c4240' },
  [ItemId.NetheriteIngot]: { id: ItemId.NetheriteIngot, name: 'Netherite Ingot', tiles: [224, 224, 224], hardness: 0, sound: 'stone', placeable: false, colorHint: '#4c4347' },
  [ItemId.NetheriteSword]: { id: ItemId.NetheriteSword, name: 'Netherite Sword', tiles: [225, 225, 225], hardness: 0, sound: 'stone', placeable: false, swordDamage: 15, colorHint: '#4c4347' },
  [ItemId.NetheritePick]: { id: ItemId.NetheritePick, name: 'Netherite Pickaxe', tiles: [226, 226, 226], hardness: 0, sound: 'stone', placeable: false, pickTier: 5, pickSpeed: 16.0, swordDamage: 7, colorHint: '#4c4347' },
  [ItemId.NetheriteAxe]: { id: ItemId.NetheriteAxe, name: 'Netherite Axe', tiles: [227, 227, 227], hardness: 0, sound: 'stone', placeable: false, axeSpeed: 15.0, swordDamage: 13, colorHint: '#4c4347' },
  [ItemId.NetheriteShovel]: { id: ItemId.NetheriteShovel, name: 'Netherite Shovel', tiles: [228, 228, 228], hardness: 0, sound: 'stone', placeable: false, shovelSpeed: 15.0, swordDamage: 7, colorHint: '#4c4347' },
  [ItemId.AncientDebris]: { id: ItemId.AncientDebris, name: 'Ancient Debris', tiles: [229, 230, 229], hardness: 30.0, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#5c423b' },
  [ItemId.RawCopper]: { id: ItemId.RawCopper, name: 'Raw Copper', tiles: [231, 231, 231], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d17849' },
  [ItemId.CookedChicken]: { id: ItemId.CookedChicken, name: 'Cooked Chicken', tiles: [232, 232, 232], hardness: 0, sound: 'dirt', placeable: false, food: 6, colorHint: '#c77f42' },
  [ItemId.RawChicken]: { id: ItemId.RawChicken, name: 'Raw Chicken', tiles: [233, 233, 233], hardness: 0, sound: 'dirt', placeable: false, food: 2, colorHint: '#ebbfbf' },
  [ItemId.RawMutton]: { id: ItemId.RawMutton, name: 'Raw Mutton', tiles: [85, 85, 85], hardness: 0, sound: 'dirt', placeable: false, food: 2, colorHint: '#d46662' },
  [ItemId.CookedMutton]: { id: ItemId.CookedMutton, name: 'Cooked Mutton', tiles: [86, 86, 86], hardness: 0, sound: 'dirt', placeable: false, food: 6, colorHint: '#8f472c' },
  [ItemId.RawCod]: { id: ItemId.RawCod, name: 'Raw Cod', tiles: [234, 234, 234], hardness: 0, sound: 'dirt', placeable: false, food: 2, colorHint: '#9cb3c9' },
  [ItemId.CookedCod]: { id: ItemId.CookedCod, name: 'Cooked Cod', tiles: [235, 235, 235], hardness: 0, sound: 'dirt', placeable: false, food: 6, colorHint: '#d4a66a' },
  [ItemId.LilyPad]: { id: ItemId.LilyPad, name: 'Lily Pad', tiles: [236, 236, 236], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#3b8234' },
  [ItemId.BrownMushroom]: { id: ItemId.BrownMushroom, name: 'Brown Mushroom', tiles: [237, 237, 237], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#8f6948' },
  [ItemId.RedMushroom]: { id: ItemId.RedMushroom, name: 'Red Mushroom', tiles: [238, 238, 238], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#cf2b27' },
  [ItemId.MushroomStew]: { id: ItemId.MushroomStew, name: 'Mushroom Stew', tiles: [239, 239, 239], hardness: 0, sound: 'dirt', placeable: false, food: 7, colorHint: '#a67652' },
  [ItemId.Bowl]: { id: ItemId.Bowl, name: 'Bowl', tiles: [240, 240, 240], hardness: 0, sound: 'wood', placeable: false, colorHint: '#9e7442' },
  [ItemId.RedstoneTorch]: { id: ItemId.RedstoneTorch, name: 'Redstone Torch', tiles: [241, 241, 241], transparent: true, cross: true, light: 7, hardness: 0, sound: 'wood', placeable: true, colorHint: '#ef4444' },
  [ItemId.MusicDisc]: { id: ItemId.MusicDisc, name: 'Music Disc', tiles: [242, 242, 242], hardness: 0, sound: 'glass', placeable: false, colorHint: '#22c55e' },
  [ItemId.CryingObsidian]: { id: ItemId.CryingObsidian, name: 'Crying Obsidian', tiles: [243, 243, 243], light: 10, hardness: 50.0, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#5b21b6' },
  [ItemId.GoldSword]: { id: ItemId.GoldSword, name: 'Golden Sword', tiles: [244, 244, 244], hardness: 0, sound: 'stone', placeable: false, swordDamage: 6, colorHint: '#f7d147' },
  [ItemId.GoldPick]: { id: ItemId.GoldPick, name: 'Golden Pickaxe', tiles: [245, 245, 245], hardness: 0, sound: 'stone', placeable: false, pickTier: 1, pickSpeed: 12.0, swordDamage: 3, colorHint: '#f7d147' },
  [ItemId.GoldAxe]: { id: ItemId.GoldAxe, name: 'Golden Axe', tiles: [246, 246, 246], hardness: 0, sound: 'stone', placeable: false, axeSpeed: 12.0, swordDamage: 5, colorHint: '#f7d147' },
  [ItemId.GoldShovel]: { id: ItemId.GoldShovel, name: 'Golden Shovel', tiles: [247, 247, 247], hardness: 0, sound: 'stone', placeable: false, shovelSpeed: 12.0, swordDamage: 3, colorHint: '#f7d147' },
  [ItemId.GoldHelmet]: { id: ItemId.GoldHelmet, name: 'Golden Helmet', tiles: [248, 248, 248], hardness: 0, sound: 'stone', placeable: false, armorPoints: 2, armorSlot: 'head', colorHint: '#f7d147' },
  [ItemId.GoldChestplate]: { id: ItemId.GoldChestplate, name: 'Golden Chestplate', tiles: [249, 249, 249], hardness: 0, sound: 'stone', placeable: false, armorPoints: 5, armorSlot: 'chest', colorHint: '#f7d147' },
  [ItemId.GoldLeggings]: { id: ItemId.GoldLeggings, name: 'Golden Leggings', tiles: [250, 250, 250], hardness: 0, sound: 'stone', placeable: false, armorPoints: 3, armorSlot: 'legs', colorHint: '#f7d147' },
  [ItemId.GoldBoots]: { id: ItemId.GoldBoots, name: 'Golden Boots', tiles: [251, 251, 251], hardness: 0, sound: 'stone', placeable: false, armorPoints: 1, armorSlot: 'feet', colorHint: '#f7d147' },

  // Expanded Blocks, Artifacts, Gear & Food (tiles 253..297)
  [ItemId.CopperBlock]: { id: ItemId.CopperBlock, name: 'Block of Copper', tiles: [253, 253, 253], hardness: 3.0, tool: 'pick', minTier: 2, sound: 'stone', placeable: true, colorHint: '#d17849' },
  [ItemId.AmethystBlock]: { id: ItemId.AmethystBlock, name: 'Block of Amethyst', tiles: [254, 254, 254], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'glass', placeable: true, colorHint: '#9d62d9' },
  [ItemId.BuddingAmethyst]: { id: ItemId.BuddingAmethyst, name: 'Budding Amethyst', tiles: [255, 255, 255], light: 5, hardness: 1.5, tool: 'pick', minTier: 1, drop: ItemId.AmethystShard, dropCount: 3, sound: 'glass', placeable: true, colorHint: '#b77af5' },
  [ItemId.MagmaBlock]: { id: ItemId.MagmaBlock, name: 'Magma Block', tiles: [256, 256, 256], light: 10, hardness: 0.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#b34219' },
  [ItemId.SoulLantern]: { id: ItemId.SoulLantern, name: 'Soul Lantern', tiles: [257, 257, 257], transparent: true, cross: true, light: 14, hardness: 3.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#38bdf8' },
  [ItemId.SeaLantern]: { id: ItemId.SeaLantern, name: 'Sea Lantern', tiles: [258, 258, 258], light: 15, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#b8f2eb' },
  [ItemId.Prismarine]: { id: ItemId.Prismarine, name: 'Prismarine', tiles: [259, 259, 259], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#4c9c90' },
  [ItemId.HoneyBlock]: { id: ItemId.HoneyBlock, name: 'Honey Block', tiles: [260, 260, 260], transparent: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#f5a623' },
  [ItemId.Beehive]: { id: ItemId.Beehive, name: 'Beehive', tiles: [261, 262, 261], hardness: 0.6, tool: 'axe', drop: ItemId.Honeycomb, dropCount: 3, sound: 'wood', placeable: true, colorHint: '#c99b52' },
  [ItemId.Bell]: { id: ItemId.Bell, name: 'Village Bell', tiles: [263, 263, 263], transparent: true, cross: true, hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#f7c948' },
  [ItemId.StainedGlassBlue]: { id: ItemId.StainedGlassBlue, name: 'Blue Stained Glass', tiles: [264, 264, 264], transparent: true, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#3b82f6' },
  [ItemId.StainedGlassRed]: { id: ItemId.StainedGlassRed, name: 'Red Stained Glass', tiles: [265, 265, 265], transparent: true, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#ef4444' },
  [ItemId.TintedGlass]: { id: ItemId.TintedGlass, name: 'Tinted Glass', tiles: [266, 266, 266], transparent: true, hardness: 0.3, sound: 'glass', placeable: true, colorHint: '#31293d' },
  [ItemId.NetheriteBlock]: { id: ItemId.NetheriteBlock, name: 'Block of Netherite', tiles: [267, 267, 267], hardness: 50.0, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#42393c' },
  [ItemId.OakTrapdoorClosed]: { id: ItemId.OakTrapdoorClosed, name: 'Oak Trapdoor', tiles: [268, 268, 268], transparent: true, hardness: 3.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#a37b49' },
  [ItemId.OakTrapdoorOpen]: { id: ItemId.OakTrapdoorOpen, name: 'Oak Trapdoor (Open)', tiles: [269, 269, 269], transparent: true, cross: true, hardness: 3.0, tool: 'axe', drop: ItemId.OakTrapdoorClosed, sound: 'wood', placeable: false, colorHint: '#a37b49' },
  [ItemId.BoneBlock]: { id: ItemId.BoneBlock, name: 'Bone Block', tiles: [270, 271, 270], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#e6e1cf' },
  [ItemId.NoteBlock]: { id: ItemId.NoteBlock, name: 'Note Block', tiles: [272, 273, 272], hardness: 0.8, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#75492c' },
  [ItemId.TargetBlock]: { id: ItemId.TargetBlock, name: 'Target Block', tiles: [274, 274, 274], hardness: 0.5, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#e8e0cf' },
  [ItemId.SweetBerryBush]: { id: ItemId.SweetBerryBush, name: 'Sweet Berry Bush', tiles: [275, 275, 275], transparent: true, cross: true, hardness: 0, drop: ItemId.SweetBerries, dropCount: 2, sound: 'leaves', placeable: true, colorHint: '#3b7338' },
  [ItemId.Rail]: { id: ItemId.Rail, name: 'Minecart Rail', tiles: [276, 276, 276], transparent: true, cross: true, hardness: 0.7, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#9ca3af' },
  [ItemId.Poppy]: { id: ItemId.Poppy, name: 'Poppy', tiles: [277, 277, 277], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#e03131' },
  [ItemId.Dandelion]: { id: ItemId.Dandelion, name: 'Dandelion', tiles: [278, 278, 278], transparent: true, cross: true, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#facc15' },
  [ItemId.Beacon]: { id: ItemId.Beacon, name: 'Beacon', tiles: [279, 279, 279], light: 15, hardness: 3.0, sound: 'glass', placeable: true, colorHint: '#67e8f9' },
  [ItemId.DeepslateBricks]: { id: ItemId.DeepslateBricks, name: 'Deepslate Bricks', tiles: [280, 280, 280], hardness: 3.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#3a3c42' },
  [ItemId.Calcite]: { id: ItemId.Calcite, name: 'Calcite', tiles: [281, 281, 281], hardness: 0.75, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#ebeae1' },
  [ItemId.AmethystShard]: { id: ItemId.AmethystShard, name: 'Amethyst Shard', tiles: [282, 282, 282], hardness: 0, sound: 'glass', placeable: false, colorHint: '#b77af5' },
  [ItemId.Honeycomb]: { id: ItemId.Honeycomb, name: 'Honeycomb', tiles: [283, 283, 283], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#f5b82e' },
  [ItemId.HoneyBottle]: { id: ItemId.HoneyBottle, name: 'Honey Bottle', tiles: [284, 284, 284], hardness: 0, sound: 'glass', placeable: false, food: 6, colorHint: '#f59e0b' },
  [ItemId.SweetBerries]: { id: ItemId.SweetBerries, name: 'Sweet Berries', tiles: [285, 285, 285], hardness: 0, sound: 'leaves', placeable: false, food: 3, colorHint: '#c92a2a' },
  [ItemId.Cookie]: { id: ItemId.Cookie, name: 'Cookie', tiles: [286, 286, 286], hardness: 0, sound: 'dirt', placeable: false, food: 3, colorHint: '#c28342' },
  [ItemId.TotemOfUndying]: { id: ItemId.TotemOfUndying, name: 'Totem of Undying', tiles: [287, 287, 287], hardness: 0, sound: 'stone', placeable: false, colorHint: '#f7d147' },
  [ItemId.FireCharge]: { id: ItemId.FireCharge, name: 'Fire Charge', tiles: [288, 288, 288], hardness: 0, sound: 'stone', placeable: false, colorHint: '#fb923c' },
  [ItemId.Crossbow]: { id: ItemId.Crossbow, name: 'Crossbow', tiles: [289, 289, 289], hardness: 0, sound: 'wood', placeable: false, colorHint: '#8f6234' },
  [ItemId.Trident]: { id: ItemId.Trident, name: 'Trident', tiles: [290, 290, 290], hardness: 0, sound: 'glass', placeable: false, swordDamage: 14, colorHint: '#43d9c8' },
  [ItemId.Spyglass]: { id: ItemId.Spyglass, name: 'Spyglass', tiles: [291, 291, 291], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d17849' },
  [ItemId.NetherStar]: { id: ItemId.NetherStar, name: 'Nether Star', tiles: [292, 292, 292], hardness: 0, sound: 'glass', placeable: false, colorHint: '#f0f9ff' },
  [ItemId.NetheriteHoe]: { id: ItemId.NetheriteHoe, name: 'Netherite Hoe', tiles: [293, 293, 293], hardness: 0, sound: 'stone', placeable: false, hoeTier: 5, swordDamage: 6, colorHint: '#4c4347' },
  [ItemId.NetheriteHelmet]: { id: ItemId.NetheriteHelmet, name: 'Netherite Helmet', tiles: [294, 294, 294], hardness: 0, sound: 'stone', placeable: false, armorPoints: 5, armorSlot: 'head', colorHint: '#4c4347' },
  [ItemId.NetheriteChestplate]: { id: ItemId.NetheriteChestplate, name: 'Netherite Chestplate', tiles: [295, 295, 295], hardness: 0, sound: 'stone', placeable: false, armorPoints: 10, armorSlot: 'chest', colorHint: '#4c4347' },
  [ItemId.NetheriteLeggings]: { id: ItemId.NetheriteLeggings, name: 'Netherite Leggings', tiles: [296, 296, 296], hardness: 0, sound: 'stone', placeable: false, armorPoints: 8, armorSlot: 'legs', colorHint: '#4c4347' },
  [ItemId.NetheriteBoots]: { id: ItemId.NetheriteBoots, name: 'Netherite Boots', tiles: [297, 297, 297], hardness: 0, sound: 'stone', placeable: false, armorPoints: 4, armorSlot: 'feet', colorHint: '#4c4347' },

  // Sound-Matched Blocks, Stations, Gear & Discs (tiles 298..351)
  [ItemId.Barrel]: { id: ItemId.Barrel, name: 'Barrel', tiles: [298, 299, 298], hardness: 2.5, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#9c7344' },
  [ItemId.ShulkerBox]: { id: ItemId.ShulkerBox, name: 'Shulker Box', tiles: [300, 300, 300], hardness: 2.0, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#9d65b8' },
  [ItemId.EnderChest]: { id: ItemId.EnderChest, name: 'Ender Chest', tiles: [301, 302, 301], light: 7, hardness: 22.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#223338' },
  [ItemId.BlastFurnace]: { id: ItemId.BlastFurnace, name: 'Blast Furnace', tiles: [303, 304, 303], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#5b5e66' },
  [ItemId.Smoker]: { id: ItemId.Smoker, name: 'Smoker', tiles: [305, 306, 305], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#695848' },
  [ItemId.Composter]: { id: ItemId.Composter, name: 'Composter', tiles: [307, 308, 308], hardness: 0.6, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#8f6537' },
  [ItemId.Grindstone]: { id: ItemId.Grindstone, name: 'Grindstone', tiles: [309, 309, 309], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#85888f' },
  [ItemId.SmithingTable]: { id: ItemId.SmithingTable, name: 'Smithing Table', tiles: [310, 311, 311], hardness: 2.5, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#433840' },
  [ItemId.RespawnAnchor]: { id: ItemId.RespawnAnchor, name: 'Respawn Anchor', tiles: [312, 313, 312], light: 10, hardness: 50.0, tool: 'pick', minTier: 4, sound: 'stone', placeable: true, colorHint: '#4e2778' },
  [ItemId.Shroomlight]: { id: ItemId.Shroomlight, name: 'Shroomlight', tiles: [314, 314, 314], light: 15, hardness: 1.0, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#f2a43a' },
  [ItemId.Basalt]: { id: ItemId.Basalt, name: 'Basalt', tiles: [315, 316, 315], hardness: 1.2, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#4e4f57' },
  [ItemId.Tuff]: { id: ItemId.Tuff, name: 'Tuff', tiles: [317, 317, 317], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#6c6f68' },
  [ItemId.CrimsonNylium]: { id: ItemId.CrimsonNylium, name: 'Crimson Nylium', tiles: [318, 319, 318], hardness: 0.4, tool: 'pick', minTier: 1, drop: ItemId.Netherrack, sound: 'stone', placeable: true, colorHint: '#8c2828' },
  [ItemId.CrimsonStem]: { id: ItemId.CrimsonStem, name: 'Crimson Stem', tiles: [320, 321, 320], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#75293e' },
  [ItemId.NetherWartBlock]: { id: ItemId.NetherWartBlock, name: 'Nether Wart Block', tiles: [322, 322, 322], hardness: 1.0, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#7d1616' },
  [ItemId.DripstoneBlock]: { id: ItemId.DripstoneBlock, name: 'Dripstone Block', tiles: [323, 323, 323], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#876b5a' },
  [ItemId.PointedDripstone]: { id: ItemId.PointedDripstone, name: 'Pointed Dripstone', tiles: [324, 324, 324], transparent: true, cross: true, hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#967866' },
  [ItemId.PowderSnow]: { id: ItemId.PowderSnow, name: 'Powder Snow', tiles: [325, 325, 325], hardness: 0.25, tool: 'shovel', sound: 'snow', placeable: true, colorHint: '#eef5fc' },
  [ItemId.Chain]: { id: ItemId.Chain, name: 'Chain', tiles: [326, 326, 326], transparent: true, cross: true, hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#4b5563' },
  [ItemId.Candle]: { id: ItemId.Candle, name: 'Candle', tiles: [327, 327, 327], transparent: true, cross: true, light: 8, hardness: 0, sound: 'leaves', placeable: true, colorHint: '#f5d08a' },
  [ItemId.Sculk]: { id: ItemId.Sculk, name: 'Sculk', tiles: [328, 328, 328], hardness: 0.2, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#0b2229' },
  [ItemId.SculkSensor]: { id: ItemId.SculkSensor, name: 'Sculk Sensor', tiles: [329, 330, 328], light: 6, hardness: 1.5, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#0e4c59' },
  [ItemId.AmethystCluster]: { id: ItemId.AmethystCluster, name: 'Amethyst Cluster', tiles: [331, 331, 331], transparent: true, cross: true, light: 7, hardness: 1.5, tool: 'pick', drop: ItemId.AmethystShard, dropCount: 4, sound: 'glass', placeable: true, colorHint: '#c084fc' },
  [ItemId.CoralBlock]: { id: ItemId.CoralBlock, name: 'Brain Coral Block', tiles: [332, 332, 332], hardness: 1.5, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#e05898' },
  [ItemId.Cauldron]: { id: ItemId.Cauldron, name: 'Cauldron', tiles: [333, 334, 334], hardness: 2.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#43464d' },
  [ItemId.FenceGateClosed]: { id: ItemId.FenceGateClosed, name: 'Oak Fence Gate', tiles: [335, 335, 335], transparent: true, cross: true, hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#a37b49' },
  [ItemId.FenceGateOpen]: { id: ItemId.FenceGateOpen, name: 'Oak Fence Gate (Open)', tiles: [336, 336, 336], transparent: true, cross: true, hardness: 2.0, tool: 'axe', drop: ItemId.FenceGateClosed, sound: 'wood', placeable: false, colorHint: '#a37b49' },
  [ItemId.IronDoorClosed]: { id: ItemId.IronDoorClosed, name: 'Iron Door', tiles: [337, 337, 337], transparent: true, hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#d8dce3' },
  [ItemId.IronDoorOpen]: { id: ItemId.IronDoorOpen, name: 'Iron Door (Open)', tiles: [338, 338, 338], transparent: true, cross: true, hardness: 5.0, tool: 'pick', minTier: 3, drop: ItemId.IronDoorClosed, sound: 'stone', placeable: false, colorHint: '#d8dce3' },
  [ItemId.IronTrapdoorClosed]: { id: ItemId.IronTrapdoorClosed, name: 'Iron Trapdoor', tiles: [339, 339, 339], transparent: true, hardness: 5.0, tool: 'pick', minTier: 3, sound: 'stone', placeable: true, colorHint: '#d8dce3' },
  [ItemId.IronTrapdoorOpen]: { id: ItemId.IronTrapdoorOpen, name: 'Iron Trapdoor (Open)', tiles: [340, 340, 340], transparent: true, cross: true, hardness: 5.0, tool: 'pick', minTier: 3, drop: ItemId.IronTrapdoorClosed, sound: 'stone', placeable: false, colorHint: '#d8dce3' },
  [ItemId.AzaleaLeaves]: { id: ItemId.AzaleaLeaves, name: 'Flowering Azalea Leaves', tiles: [341, 341, 341], transparent: true, hardness: 0.2, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#5c913b' },
  [ItemId.BoneMeal]: { id: ItemId.BoneMeal, name: 'Bone Meal', tiles: [342, 342, 342], hardness: 0, sound: 'dirt', placeable: false, colorHint: '#f1f5f9' },
  [ItemId.FireworkRocket]: { id: ItemId.FireworkRocket, name: 'Firework Rocket', tiles: [343, 343, 343], hardness: 0, sound: 'wood', placeable: false, colorHint: '#ef4444' },
  [ItemId.Elytra]: { id: ItemId.Elytra, name: 'Elytra', tiles: [344, 344, 344], hardness: 0, sound: 'leaves', placeable: false, armorPoints: 2, armorSlot: 'chest', colorHint: '#8b93a8' },
  [ItemId.ChainHelmet]: { id: ItemId.ChainHelmet, name: 'Chainmail Helmet', tiles: [345, 345, 345], hardness: 0, sound: 'stone', placeable: false, armorPoints: 2, armorSlot: 'head', colorHint: '#9ca3af' },
  [ItemId.ChainChestplate]: { id: ItemId.ChainChestplate, name: 'Chainmail Chestplate', tiles: [346, 346, 346], hardness: 0, sound: 'stone', placeable: false, armorPoints: 5, armorSlot: 'chest', colorHint: '#9ca3af' },
  [ItemId.ChainLeggings]: { id: ItemId.ChainLeggings, name: 'Chainmail Leggings', tiles: [347, 347, 347], hardness: 0, sound: 'stone', placeable: false, armorPoints: 4, armorSlot: 'legs', colorHint: '#9ca3af' },
  [ItemId.ChainBoots]: { id: ItemId.ChainBoots, name: 'Chainmail Boots', tiles: [348, 348, 348], hardness: 0, sound: 'stone', placeable: false, armorPoints: 1, armorSlot: 'feet', colorHint: '#9ca3af' },
  [ItemId.MusicDiscCat]: { id: ItemId.MusicDiscCat, name: 'Music Disc (Cat)', tiles: [349, 349, 349], hardness: 0, sound: 'glass', placeable: false, colorHint: '#4ade80' },
  [ItemId.MusicDiscPigstep]: { id: ItemId.MusicDiscPigstep, name: 'Music Disc (Pigstep)', tiles: [350, 350, 350], hardness: 0, sound: 'glass', placeable: false, colorHint: '#f97316' },
  [ItemId.MusicDiscChirp]: { id: ItemId.MusicDiscChirp, name: 'Music Disc (Chirp)', tiles: [351, 351, 351], hardness: 0, sound: 'glass', placeable: false, colorHint: '#ef4444' },

  // Expanded Minecraft Biomes, Combat, Trials & Utility (tiles 352..404)
  [ItemId.AcaciaPlanks]: { id: ItemId.AcaciaPlanks, name: 'Acacia Planks', tiles: [352, 352, 352], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#ba6337' },
  [ItemId.CherryLog]: { id: ItemId.CherryLog, name: 'Cherry Log', tiles: [7, 353, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#3b242c' },
  [ItemId.CherryLeaves]: { id: ItemId.CherryLeaves, name: 'Cherry Leaves', tiles: [354, 354, 354], transparent: true, hardness: 0.2, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#f7a8c8' },
  [ItemId.CherryPlanks]: { id: ItemId.CherryPlanks, name: 'Cherry Planks', tiles: [355, 355, 355], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#e5a3b0' },
  [ItemId.PaleOakLog]: { id: ItemId.PaleOakLog, name: 'Pale Oak Log', tiles: [7, 356, 7], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#5c5957' },
  [ItemId.PaleOakLeaves]: { id: ItemId.PaleOakLeaves, name: 'Pale Oak Leaves', tiles: [357, 357, 357], transparent: true, hardness: 0.2, tool: 'shears', sound: 'leaves', placeable: true, colorHint: '#7c827a' },
  [ItemId.PaleOakPlanks]: { id: ItemId.PaleOakPlanks, name: 'Pale Oak Planks', tiles: [358, 358, 358], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, fuelValue: 1, colorHint: '#dcd4ce' },
  [ItemId.PaleMoss]: { id: ItemId.PaleMoss, name: 'Pale Moss', tiles: [359, 359, 359], hardness: 0.2, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#6e756d' },
  [ItemId.CreakingHeart]: { id: ItemId.CreakingHeart, name: 'Creaking Heart', tiles: [360, 361, 360], light: 7, hardness: 10.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#f97316' },
  [ItemId.MossBlock]: { id: ItemId.MossBlock, name: 'Moss Block', tiles: [362, 362, 362], hardness: 0.2, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#547831' },
  [ItemId.GlowBerries]: { id: ItemId.GlowBerries, name: 'Glow Berries', tiles: [363, 363, 363], transparent: true, cross: true, light: 12, hardness: 0, sound: 'leaves', placeable: true, food: 3, colorHint: '#f59e0b' },
  [ItemId.WarpedNylium]: { id: ItemId.WarpedNylium, name: 'Warped Nylium', tiles: [364, 365, 51], hardness: 0.4, tool: 'pick', minTier: 1, drop: ItemId.Netherrack, sound: 'stone', placeable: true, colorHint: '#1d8a82' },
  [ItemId.WarpedStem]: { id: ItemId.WarpedStem, name: 'Warped Stem', tiles: [366, 367, 366], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#266b6e' },
  [ItemId.WarpedPlanks]: { id: ItemId.WarpedPlanks, name: 'Warped Planks', tiles: [368, 368, 368], hardness: 2.0, tool: 'axe', sound: 'wood', placeable: true, colorHint: '#297a78' },
  [ItemId.WarpedWartBlock]: { id: ItemId.WarpedWartBlock, name: 'Warped Wart Block', tiles: [369, 369, 369], hardness: 1.0, tool: 'hoe', sound: 'leaves', placeable: true, colorHint: '#167a73' },
  [ItemId.SoulTorch]: { id: ItemId.SoulTorch, name: 'Soul Torch', tiles: [370, 370, 370], transparent: true, cross: true, light: 12, hardness: 0, sound: 'wood', placeable: true, colorHint: '#38bdf8' },
  [ItemId.ChorusPlant]: { id: ItemId.ChorusPlant, name: 'Chorus Plant', tiles: [371, 371, 371], hardness: 0.4, tool: 'axe', drop: ItemId.ChorusFruit, dropCount: 1, sound: 'wood', placeable: true, colorHint: '#9d65b8' },
  [ItemId.ChorusFruit]: { id: ItemId.ChorusFruit, name: 'Chorus Fruit', tiles: [372, 372, 372], hardness: 0, sound: 'leaves', placeable: false, food: 4, colorHint: '#c084fc' },
  [ItemId.PoppedChorusFruit]: { id: ItemId.PoppedChorusFruit, name: 'Popped Chorus Fruit', tiles: [373, 373, 373], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d8b4fe' },
  [ItemId.EndRod]: { id: ItemId.EndRod, name: 'End Rod', tiles: [374, 374, 374], transparent: true, cross: true, light: 14, hardness: 0, sound: 'glass', placeable: true, colorHint: '#fef9c3' },
  [ItemId.EndGateway]: { id: ItemId.EndGateway, name: 'End Gateway', tiles: [375, 375, 375], transparent: true, light: 15, hardness: -1, sound: 'glass', placeable: false, colorHint: '#1e1b4b' },
  [ItemId.CopperBulbOff]: { id: ItemId.CopperBulbOff, name: 'Copper Bulb', tiles: [376, 376, 376], hardness: 3.0, tool: 'pick', minTier: 2, sound: 'stone', placeable: true, colorHint: '#c2693e' },
  [ItemId.CopperBulbOn]: { id: ItemId.CopperBulbOn, name: 'Copper Bulb (Lit)', tiles: [377, 377, 377], light: 15, hardness: 3.0, tool: 'pick', minTier: 2, drop: ItemId.CopperBulbOff, sound: 'stone', placeable: false, colorHint: '#fbbf24' },
  [ItemId.RepeaterOff]: { id: ItemId.RepeaterOff, name: 'Redstone Repeater', tiles: [378, 378, 378], hardness: 0, sound: 'stone', placeable: true, colorHint: '#9ca3af' },
  [ItemId.RepeaterOn]: { id: ItemId.RepeaterOn, name: 'Repeater (Active)', tiles: [379, 379, 379], light: 6, hardness: 0, drop: ItemId.RepeaterOff, sound: 'stone', placeable: false, colorHint: '#ef4444' },
  [ItemId.Hopper]: { id: ItemId.Hopper, name: 'Hopper', tiles: [380, 381, 381], hardness: 3.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#4b5563' },
  [ItemId.Observer]: { id: ItemId.Observer, name: 'Observer', tiles: [382, 383, 382], hardness: 3.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#64748b' },
  [ItemId.Mace]: { id: ItemId.Mace, name: 'Mace', tiles: [384, 384, 384], hardness: 0, sound: 'stone', placeable: false, swordDamage: 10, colorHint: '#60a5fa' },
  [ItemId.BreezeRod]: { id: ItemId.BreezeRod, name: 'Breeze Rod', tiles: [385, 385, 385], hardness: 0, sound: 'glass', placeable: false, fuelValue: 8, colorHint: '#93c5fd' },
  [ItemId.HeavyCore]: { id: ItemId.HeavyCore, name: 'Heavy Core', tiles: [386, 386, 386], hardness: 10.0, tool: 'pick', minTier: 1, sound: 'stone', placeable: true, colorHint: '#475569' },
  [ItemId.WindCharge]: { id: ItemId.WindCharge, name: 'Wind Charge', tiles: [387, 387, 387], hardness: 0, sound: 'glass', placeable: false, colorHint: '#bfdbfe' },
  [ItemId.Snowball]: { id: ItemId.Snowball, name: 'Snowball', tiles: [388, 388, 388], hardness: 0, sound: 'snow', placeable: false, colorHint: '#f8fafc' },
  [ItemId.WitherSkeletonSkull]: { id: ItemId.WitherSkeletonSkull, name: 'Wither Skeleton Skull', tiles: [389, 389, 389], hardness: 1.0, tool: 'pick', sound: 'stone', placeable: true, colorHint: '#27272a' },
  [ItemId.ShulkerShell]: { id: ItemId.ShulkerShell, name: 'Shulker Shell', tiles: [390, 390, 390], hardness: 0, sound: 'stone', placeable: false, colorHint: '#a855f7' },
  [ItemId.ArmadilloScute]: { id: ItemId.ArmadilloScute, name: 'Armadillo Scute', tiles: [391, 391, 391], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#d6a488' },
  [ItemId.WolfArmor]: { id: ItemId.WolfArmor, name: 'Wolf Armor', tiles: [392, 392, 392], hardness: 0, sound: 'stone', placeable: false, colorHint: '#d6a488' },
  [ItemId.Saddle]: { id: ItemId.Saddle, name: 'Saddle', tiles: [393, 393, 393], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#92400e' },
  [ItemId.OakBoat]: { id: ItemId.OakBoat, name: 'Oak Boat', tiles: [394, 394, 394], hardness: 0, sound: 'wood', placeable: false, colorHint: '#a37b49' },
  [ItemId.Minecart]: { id: ItemId.Minecart, name: 'Minecart', tiles: [395, 395, 395], hardness: 0, sound: 'stone', placeable: false, colorHint: '#9ca3af' },
  [ItemId.NameTag]: { id: ItemId.NameTag, name: 'Name Tag', tiles: [396, 396, 396], hardness: 0, sound: 'leaves', placeable: false, colorHint: '#f5d08a' },
  [ItemId.GoldenCarrot]: { id: ItemId.GoldenCarrot, name: 'Golden Carrot', tiles: [397, 397, 397], hardness: 0, sound: 'leaves', placeable: false, food: 10, colorHint: '#facc15' },
  [ItemId.PotionFireResistance]: { id: ItemId.PotionFireResistance, name: 'Potion of Fire Resistance', tiles: [398, 398, 398], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'fire_res', colorHint: '#fb923c' },
  [ItemId.PotionRegeneration]: { id: ItemId.PotionRegeneration, name: 'Potion of Regeneration', tiles: [399, 399, 399], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'regen', colorHint: '#f472b6' },
  [ItemId.PotionNightVision]: { id: ItemId.PotionNightVision, name: 'Potion of Night Vision', tiles: [400, 400, 400], hardness: 0, sound: 'glass', placeable: false, food: 2, potionEffect: 'night_vision', colorHint: '#3b82f6' },
  [ItemId.EchoShard]: { id: ItemId.EchoShard, name: 'Echo Shard', tiles: [401, 401, 401], hardness: 0, sound: 'glass', placeable: false, colorHint: '#14b8a6' },
  [ItemId.RecoveryCompass]: { id: ItemId.RecoveryCompass, name: 'Recovery Compass', tiles: [402, 402, 402], hardness: 0, sound: 'stone', placeable: false, colorHint: '#2dd4bf' },
  [ItemId.CopperDoorClosed]: { id: ItemId.CopperDoorClosed, name: 'Copper Door', tiles: [403, 403, 403], transparent: true, hardness: 3.0, tool: 'pick', minTier: 2, sound: 'stone', placeable: true, colorHint: '#d67c4b' },
  [ItemId.CopperDoorOpen]: { id: ItemId.CopperDoorOpen, name: 'Copper Door (Open)', tiles: [404, 404, 404], transparent: true, cross: true, hardness: 3.0, tool: 'pick', drop: ItemId.CopperDoorClosed, sound: 'stone', placeable: false, colorHint: '#d67c4b' },
};

export function getBlockBreakParams(blockId: ItemId, heldId: ItemId, enchanted = false) {
  const def = ITEMS[blockId];
  if (!def || def.hardness < 0) {
    return { unbreakable: true, instant: false, canHarvest: false, blockMaxHp: Infinity, damagePerHit: 0 };
  }
  if (def.hardness === 0) {
    return { unbreakable: false, instant: true, canHarvest: true, blockMaxHp: 0, damagePerHit: 1 };
  }

  const held = ITEMS[heldId];
  const isPick = Boolean(held?.pickSpeed);
  const isAxe = Boolean(held?.axeSpeed);
  const isShovel = Boolean(held?.shovelSpeed);
  const isHoe = Boolean(held?.hoeTier);
  const isShears = heldId === ItemId.Shears;
  const isSword = Boolean(held?.swordDamage) && !isPick && !isAxe && !isShovel && !isHoe;

  let matSpeed = 1;
  let matTier = 0;
  if (
    heldId === ItemId.GoldPick ||
    heldId === ItemId.GoldAxe ||
    heldId === ItemId.GoldShovel ||
    heldId === ItemId.GoldSword
  ) {
    matSpeed = 12;
    matTier = 1;
  } else if (
    heldId === ItemId.NetheritePick ||
    heldId === ItemId.NetheriteAxe ||
    heldId === ItemId.NetheriteShovel ||
    heldId === ItemId.NetheriteHoe ||
    heldId === ItemId.NetheriteSword
  ) {
    matSpeed = 9;
    matTier = 5;
  } else if (
    heldId === ItemId.DiamondPick ||
    heldId === ItemId.DiamondAxe ||
    heldId === ItemId.DiamondShovel ||
    heldId === ItemId.DiamondHoe ||
    heldId === ItemId.DiamondSword
  ) {
    matSpeed = 8;
    matTier = 4;
  } else if (
    heldId === ItemId.IronPick ||
    heldId === ItemId.IronAxe ||
    heldId === ItemId.IronShovel ||
    heldId === ItemId.IronHoe ||
    heldId === ItemId.IronSword
  ) {
    matSpeed = 6;
    matTier = 3;
  } else if (
    heldId === ItemId.StonePick ||
    heldId === ItemId.StoneAxe ||
    heldId === ItemId.StoneShovel ||
    heldId === ItemId.StoneHoe ||
    heldId === ItemId.StoneSword
  ) {
    matSpeed = 4;
    matTier = 2;
  } else if (
    heldId === ItemId.WoodPick ||
    heldId === ItemId.WoodAxe ||
    heldId === ItemId.WoodShovel ||
    heldId === ItemId.WoodHoe ||
    heldId === ItemId.WoodSword
  ) {
    matSpeed = 2;
    matTier = 1;
  }

  let speed = isSword ? 1.5 : 1;
  let tier = 0;
  let rightToolType = !def.tool;

  if (def.tool === 'pick') {
    if (isPick) {
      speed = matSpeed;
      tier = matTier;
      rightToolType = true;
    }
  } else if (def.tool === 'axe') {
    if (isAxe) {
      speed = matSpeed;
      tier = matTier;
      rightToolType = true;
    }
  } else if (def.tool === 'shovel') {
    if (isShovel) {
      speed = matSpeed;
      tier = matTier;
      rightToolType = true;
    }
  } else if (def.tool === 'hoe') {
    if (isHoe) {
      speed = matSpeed;
      tier = matTier;
      rightToolType = true;
    }
  } else if (def.tool === 'shears') {
    const isLeaves =
      blockId === ItemId.Leaves ||
      blockId === ItemId.PineLeaves ||
      blockId === ItemId.BirchLeaves ||
      blockId === ItemId.JungleLeaves ||
      blockId === ItemId.AcaciaLeaves ||
      blockId === ItemId.CherryLeaves ||
      blockId === ItemId.PaleOakLeaves ||
      blockId === ItemId.AzaleaLeaves;
    if (isShears) {
      speed = isLeaves ? 15 : 5;
      tier = 1;
      rightToolType = true;
    } else if (isLeaves && isHoe) {
      speed = matSpeed;
      tier = matTier;
      rightToolType = true;
    }
  } else if (def.tool === 'sword') {
    if (isSword || isShears) {
      speed = 15;
      tier = 1;
      rightToolType = true;
    } else {
      speed = 1;
    }
  }

  const minTier = def.minTier ?? 0;
  const tierMet = minTier === 0 || (rightToolType && tier >= minTier);
  const needsSpecificToolToDrop = minTier > 0 || def.tool === 'sword';
  const blockMaxHp = def.hardness * (!needsSpecificToolToDrop || (tierMet && (minTier === 0 || rightToolType)) ? 6.0 : 20.0);
  const canHarvest = def.tool === 'sword' ? rightToolType : tierMet;
  const damagePerHit = speed * (enchanted ? 1.35 : 1.0);

  return { unbreakable: false, instant: false, canHarvest, blockMaxHp, damagePerHit };
}

const ANY_PLANKS = [
  ItemId.Planks,
  ItemId.SprucePlanks,
  ItemId.BirchPlanks,
  ItemId.JunglePlanks,
  ItemId.AcaciaPlanks,
  ItemId.CherryPlanks,
  ItemId.PaleOakPlanks,
  ItemId.WarpedPlanks,
];
const ANY_WOOL = [ItemId.Wool, ItemId.WoolRed, ItemId.WoolBlue, ItemId.WoolYellow, ItemId.WoolGreen];
const ANY_COBBLE = [ItemId.Cobble, ItemId.Deepslate];

export interface Recipe {
  id: string;
  out: ItemId;
  count: number;
  category: 'Basics' | 'Tools' | 'Armor' | 'Building' | 'Redstone' | 'Food';
  pattern?: string[];
  key?: Record<string, ItemId | ItemId[]>;
  shapeless?: (ItemId | ItemId[])[];
  ingredients: { id: ItemId; count: number; alts?: ItemId[] }[];
  requiresTable?: boolean;
}

function deriveIngredients(
  pattern?: string[],
  key?: Record<string, ItemId | ItemId[]>,
  shapeless?: (ItemId | ItemId[])[]
): { id: ItemId; count: number; alts?: ItemId[] }[] {
  const map = new Map<string, { id: ItemId; count: number; alts?: ItemId[] }>();
  const add = (val: ItemId | ItemId[]) => {
    const arr = Array.isArray(val) ? val : [val];
    const k = arr.join(',');
    const cur = map.get(k);
    if (cur) cur.count++;
    else map.set(k, { id: arr[0], count: 1, alts: arr.length > 1 ? arr : undefined });
  };
  if (pattern && key) {
    for (const row of pattern) {
      for (const ch of row) {
        if (ch !== ' ' && key[ch] !== undefined) add(key[ch]);
      }
    }
  } else if (shapeless) {
    for (const item of shapeless) add(item);
  }
  return Array.from(map.values());
}

function shaped(
  id: string,
  out: ItemId,
  count: number,
  category: Recipe['category'],
  pattern: string[],
  key: Record<string, ItemId | ItemId[]>
): Recipe {
  const maxW = Math.max(...pattern.map((r) => r.length));
  const requiresTable = pattern.length > 2 || maxW > 2;
  return {
    id,
    out,
    count,
    category,
    pattern,
    key,
    ingredients: deriveIngredients(pattern, key),
    requiresTable,
  };
}

function shapelessRec(
  id: string,
  out: ItemId,
  count: number,
  category: Recipe['category'],
  items: (ItemId | ItemId[])[]
): Recipe {
  return {
    id,
    out,
    count,
    category,
    shapeless: items,
    ingredients: deriveIngredients(undefined, undefined, items),
    requiresTable: items.length > 4,
  };
}

export const RECIPES: Recipe[] = [
  // Basics & Logs -> Planks
  shapelessRec('planks_oak', ItemId.Planks, 4, 'Basics', [ItemId.Log]),
  shapelessRec('planks_pine', ItemId.SprucePlanks, 4, 'Basics', [ItemId.PineLog]),
  shapelessRec('planks_birch', ItemId.BirchPlanks, 4, 'Basics', [ItemId.BirchLog]),
  shapelessRec('planks_jungle', ItemId.JunglePlanks, 4, 'Basics', [ItemId.JungleLog]),
  shapelessRec('planks_acacia', ItemId.AcaciaPlanks, 4, 'Basics', [ItemId.AcaciaLog]),
  shapelessRec('planks_cherry', ItemId.CherryPlanks, 4, 'Basics', [ItemId.CherryLog]),
  shapelessRec('planks_pale_oak', ItemId.PaleOakPlanks, 4, 'Basics', [ItemId.PaleOakLog]),
  shapelessRec('planks_warped', ItemId.WarpedPlanks, 4, 'Basics', [ItemId.WarpedStem]),
  shaped('sticks', ItemId.Stick, 4, 'Basics', ['P', 'P'], { P: ANY_PLANKS }),
  shaped('workbench', ItemId.CraftingTable, 1, 'Basics', ['PP', 'PP'], { P: ANY_PLANKS }),
  shaped('torch_coal', ItemId.Torch, 4, 'Basics', ['C', 'S'], { C: [ItemId.Coal, ItemId.Charcoal], S: ItemId.Stick }),
  shaped('furnace', ItemId.Furnace, 1, 'Basics', ['CCC', 'C C', 'CCC'], { C: ANY_COBBLE }),
  shaped('chest', ItemId.Chest, 1, 'Basics', ['PPP', 'P P', 'PPP'], { P: ANY_PLANKS }),
  shaped('bed', ItemId.Bed, 1, 'Basics', ['WWW', 'PPP'], { W: ANY_WOOL, P: ANY_PLANKS }),
  shaped('bowl', ItemId.Bowl, 4, 'Basics', ['P P', ' P '], { P: ANY_PLANKS }),
  shaped('ladder', ItemId.Ladder, 3, 'Basics', ['S S', 'SSS', 'S S'], { S: ItemId.Stick }),
  shaped('door', ItemId.OakDoorClosed, 3, 'Basics', ['PP', 'PP', 'PP'], { P: ANY_PLANKS }),
  shaped('fence', ItemId.Fence, 3, 'Basics', ['PSP', 'PSP'], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('lantern', ItemId.Lantern, 1, 'Basics', ['III', 'ITI', 'III'], { I: ItemId.IronIngot, T: ItemId.Torch }),
  shaped('campfire', ItemId.Campfire, 1, 'Basics', [' S ', 'SCS', 'LLL'], { S: ItemId.Stick, C: [ItemId.Coal, ItemId.Charcoal], L: [ItemId.Log, ItemId.PineLog, ItemId.BirchLog, ItemId.JungleLog] }),

  // Pickaxes
  shaped('wood_pick', ItemId.WoodPick, 1, 'Tools', ['PPP', ' S ', ' S '], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('stone_pick', ItemId.StonePick, 1, 'Tools', ['CCC', ' S ', ' S '], { C: ANY_COBBLE, S: ItemId.Stick }),
  shaped('iron_pick', ItemId.IronPick, 1, 'Tools', ['III', ' S ', ' S '], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('gold_pick', ItemId.GoldPick, 1, 'Tools', ['GGG', ' S ', ' S '], { G: ItemId.GoldIngot, S: ItemId.Stick }),
  shaped('diamond_pick', ItemId.DiamondPick, 1, 'Tools', ['DDD', ' S ', ' S '], { D: ItemId.Diamond, S: ItemId.Stick }),
  shapelessRec('netherite_pick', ItemId.NetheritePick, 1, 'Tools', [ItemId.DiamondPick, ItemId.NetheriteIngot]),

  // Swords
  shaped('wood_sword', ItemId.WoodSword, 1, 'Tools', ['P', 'P', 'S'], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('stone_sword', ItemId.StoneSword, 1, 'Tools', ['C', 'C', 'S'], { C: ANY_COBBLE, S: ItemId.Stick }),
  shaped('iron_sword', ItemId.IronSword, 1, 'Tools', ['I', 'I', 'S'], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('gold_sword', ItemId.GoldSword, 1, 'Tools', ['G', 'G', 'S'], { G: ItemId.GoldIngot, S: ItemId.Stick }),
  shaped('diamond_sword', ItemId.DiamondSword, 1, 'Tools', ['D', 'D', 'S'], { D: ItemId.Diamond, S: ItemId.Stick }),
  shapelessRec('netherite_sword', ItemId.NetheriteSword, 1, 'Tools', [ItemId.DiamondSword, ItemId.NetheriteIngot]),

  // Axes
  shaped('wood_axe', ItemId.WoodAxe, 1, 'Tools', ['PP', 'PS', ' S'], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('stone_axe', ItemId.StoneAxe, 1, 'Tools', ['CC', 'CS', ' S'], { C: ANY_COBBLE, S: ItemId.Stick }),
  shaped('iron_axe', ItemId.IronAxe, 1, 'Tools', ['II', 'IS', ' S'], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('gold_axe', ItemId.GoldAxe, 1, 'Tools', ['GG', 'GS', ' S'], { G: ItemId.GoldIngot, S: ItemId.Stick }),
  shaped('diamond_axe', ItemId.DiamondAxe, 1, 'Tools', ['DD', 'DS', ' S'], { D: ItemId.Diamond, S: ItemId.Stick }),
  shapelessRec('netherite_axe', ItemId.NetheriteAxe, 1, 'Tools', [ItemId.DiamondAxe, ItemId.NetheriteIngot]),

  // Shovels
  shaped('wood_shovel', ItemId.WoodShovel, 1, 'Tools', ['P', 'S', 'S'], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('stone_shovel', ItemId.StoneShovel, 1, 'Tools', ['C', 'S', 'S'], { C: ANY_COBBLE, S: ItemId.Stick }),
  shaped('iron_shovel', ItemId.IronShovel, 1, 'Tools', ['I', 'S', 'S'], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('gold_shovel', ItemId.GoldShovel, 1, 'Tools', ['G', 'S', 'S'], { G: ItemId.GoldIngot, S: ItemId.Stick }),
  shaped('diamond_shovel', ItemId.DiamondShovel, 1, 'Tools', ['D', 'S', 'S'], { D: ItemId.Diamond, S: ItemId.Stick }),
  shapelessRec('netherite_shovel', ItemId.NetheriteShovel, 1, 'Tools', [ItemId.DiamondShovel, ItemId.NetheriteIngot]),

  // Hoes
  shaped('wood_hoe', ItemId.WoodHoe, 1, 'Tools', ['PP', ' S', ' S'], { P: ANY_PLANKS, S: ItemId.Stick }),
  shaped('stone_hoe', ItemId.StoneHoe, 1, 'Tools', ['CC', ' S', ' S'], { C: ANY_COBBLE, S: ItemId.Stick }),
  shaped('iron_hoe', ItemId.IronHoe, 1, 'Tools', ['II', ' S', ' S'], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('diamond_hoe', ItemId.DiamondHoe, 1, 'Tools', ['DD', ' S', ' S'], { D: ItemId.Diamond, S: ItemId.Stick }),
  shapelessRec('netherite_hoe', ItemId.NetheriteHoe, 1, 'Tools', [ItemId.DiamondHoe, ItemId.NetheriteIngot]),

  // Ranged & Utility Tools
  shaped('bow', ItemId.Bow, 1, 'Tools', [' ST', 'S T', ' ST'], { S: ItemId.Stick, T: ItemId.String }),
  shaped('crossbow', ItemId.Crossbow, 1, 'Tools', ['SIS', 'TRT', ' S '], { S: ItemId.Stick, I: ItemId.IronIngot, T: ItemId.String, R: ItemId.RedstoneDust }),
  shaped('trident', ItemId.Trident, 1, 'Tools', [' D ', 'DPD', ' P '], { D: ItemId.Diamond, P: ItemId.Prismarine }),
  shaped('spyglass', ItemId.Spyglass, 1, 'Tools', ['A', 'C', 'C'], { A: ItemId.AmethystShard, C: ItemId.CopperIngot }),
  shaped('arrow', ItemId.Arrow, 4, 'Tools', ['F', 'S', 'E'], { F: ItemId.Flint, S: ItemId.Stick, E: ItemId.Feather }),
  shaped('fishing_rod', ItemId.FishingRod, 1, 'Tools', ['  S', ' ST', 'S T'], { S: ItemId.Stick, T: ItemId.String }),
  shaped('shears', ItemId.Shears, 1, 'Tools', [' I', 'I '], { I: ItemId.IronIngot }),
  shaped('bucket', ItemId.Bucket, 1, 'Tools', ['I I', ' I '], { I: ItemId.IronIngot }),
  shapelessRec('flint_steel', ItemId.FlintAndSteel, 1, 'Tools', [ItemId.IronIngot, ItemId.Flint]),
  shapelessRec('fire_charge', ItemId.FireCharge, 3, 'Tools', [ItemId.BlazePowder, ItemId.Coal, ItemId.Gunpowder]),
  shaped('shield', ItemId.Shield, 1, 'Armor', ['PIP', 'PPP', ' P '], { P: ANY_PLANKS, I: ItemId.IronIngot }),
  shaped('compass', ItemId.Compass, 1, 'Tools', [' I ', 'IRI', ' I '], { I: ItemId.IronIngot, R: ItemId.RedstoneDust }),
  shaped('clock', ItemId.Clock, 1, 'Tools', [' G ', 'GRG', ' G '], { G: ItemId.GoldIngot, R: ItemId.RedstoneDust }),

  // Armor Sets (Helmet, Chestplate, Leggings, Boots)
  shaped('leather_helm', ItemId.LeatherHelmet, 1, 'Armor', ['LLL', 'L L'], { L: ItemId.Leather }),
  shaped('leather_chest', ItemId.LeatherChestplate, 1, 'Armor', ['L L', 'LLL', 'LLL'], { L: ItemId.Leather }),
  shaped('leather_legs', ItemId.LeatherLeggings, 1, 'Armor', ['LLL', 'L L', 'L L'], { L: ItemId.Leather }),
  shaped('leather_boots', ItemId.LeatherBoots, 1, 'Armor', ['L L', 'L L'], { L: ItemId.Leather }),

  shaped('iron_helm', ItemId.IronHelmet, 1, 'Armor', ['III', 'I I'], { I: ItemId.IronIngot }),
  shaped('iron_chest', ItemId.IronChestplate, 1, 'Armor', ['I I', 'III', 'III'], { I: ItemId.IronIngot }),
  shaped('iron_legs', ItemId.IronLeggings, 1, 'Armor', ['III', 'I I', 'I I'], { I: ItemId.IronIngot }),
  shaped('iron_boots', ItemId.IronBoots, 1, 'Armor', ['I I', 'I I'], { I: ItemId.IronIngot }),

  shaped('gold_helm', ItemId.GoldHelmet, 1, 'Armor', ['GGG', 'G G'], { G: ItemId.GoldIngot }),
  shaped('gold_chest', ItemId.GoldChestplate, 1, 'Armor', ['G G', 'GGG', 'GGG'], { G: ItemId.GoldIngot }),
  shaped('gold_legs', ItemId.GoldLeggings, 1, 'Armor', ['GGG', 'G G', 'G G'], { G: ItemId.GoldIngot }),
  shaped('gold_boots', ItemId.GoldBoots, 1, 'Armor', ['G G', 'G G'], { G: ItemId.GoldIngot }),

  shaped('diamond_helm', ItemId.DiamondHelmet, 1, 'Armor', ['DDD', 'D D'], { D: ItemId.Diamond }),
  shaped('diamond_chest', ItemId.DiamondChestplate, 1, 'Armor', ['D D', 'DDD', 'DDD'], { D: ItemId.Diamond }),
  shaped('diamond_legs', ItemId.DiamondLeggings, 1, 'Armor', ['DDD', 'D D', 'D D'], { D: ItemId.Diamond }),
  shaped('diamond_boots', ItemId.DiamondBoots, 1, 'Armor', ['D D', 'D D'], { D: ItemId.Diamond }),

  shapelessRec('netherite_helm', ItemId.NetheriteHelmet, 1, 'Armor', [ItemId.DiamondHelmet, ItemId.NetheriteIngot]),
  shapelessRec('netherite_chest', ItemId.NetheriteChestplate, 1, 'Armor', [ItemId.DiamondChestplate, ItemId.NetheriteIngot]),
  shapelessRec('netherite_legs', ItemId.NetheriteLeggings, 1, 'Armor', [ItemId.DiamondLeggings, ItemId.NetheriteIngot]),
  shapelessRec('netherite_boots', ItemId.NetheriteBoots, 1, 'Armor', [ItemId.DiamondBoots, ItemId.NetheriteIngot]),

  // Building, Books, Enchanting, Blocks & Compressing
  shaped('paper', ItemId.Paper, 3, 'Building', ['CCC'], { C: ItemId.SugarCane }),
  shapelessRec('book', ItemId.Book, 1, 'Building', [ItemId.Paper, ItemId.Paper, ItemId.Paper, ItemId.Leather]),
  shaped('bookshelf', ItemId.Bookshelf, 1, 'Building', ['PPP', 'BBB', 'PPP'], { P: ANY_PLANKS, B: ItemId.Book }),
  shaped('enchant_table', ItemId.EnchantingTable, 1, 'Building', [' B ', 'DOD', 'OOO'], { B: ItemId.Book, D: ItemId.Diamond, O: ItemId.Obsidian }),
  shaped('anvil', ItemId.Anvil, 1, 'Building', ['BBB', ' I ', 'III'], { B: ItemId.IronBlock, I: ItemId.IronIngot }),
  shaped('brewing_stand', ItemId.BrewingStand, 1, 'Building', [' B ', 'CCC'], { B: ItemId.BlazeRod, C: ANY_COBBLE }),
  shaped('jukebox', ItemId.Jukebox, 1, 'Building', ['PPP', 'PDP', 'PPP'], { P: ANY_PLANKS, D: ItemId.Diamond }),
  shaped('stone_bricks', ItemId.StoneBricks, 4, 'Building', ['SS', 'SS'], { S: ItemId.Stone }),
  shapelessRec('mossy_bricks', ItemId.MossyStoneBricks, 1, 'Building', [ItemId.StoneBricks, ItemId.TallGrass]),
  shaped('sandstone', ItemId.Sandstone, 1, 'Building', ['SS', 'SS'], { S: ItemId.Sand }),
  shaped('bricks_block', ItemId.Brick, 1, 'Building', ['BB', 'BB'], { B: ItemId.BrickItem }),
  shaped('clay_block', ItemId.Clay, 1, 'Building', ['CC', 'CC'], { C: ItemId.ClayBall }),
  shaped('wool_from_string', ItemId.Wool, 1, 'Building', ['SS', 'SS'], { S: ItemId.String }),
  shaped('slab_stone', ItemId.SlabStone, 6, 'Building', ['SSS'], { S: [ItemId.Stone, ItemId.SmoothStone] }),
  shaped('slab_planks', ItemId.SlabPlanks, 6, 'Building', ['PPP'], { P: ANY_PLANKS }),
  shaped('glass_pane', ItemId.GlassPane, 16, 'Building', ['GGG', 'GGG'], { G: ItemId.Glass }),
  shaped('glowstone', ItemId.Glowstone, 1, 'Building', ['GT', 'TG'], { G: ItemId.GoldIngot, T: ItemId.Torch }),
  shaped('purpur', ItemId.PurpurBlock, 4, 'Building', ['EE', 'EE'], { E: ItemId.EndStone }),

  // 9x Compressing & Uncompressing
  shaped('coal_block', ItemId.CoalBlock, 1, 'Building', ['CCC', 'CCC', 'CCC'], { C: ItemId.Coal }),
  shapelessRec('coal_from_block', ItemId.Coal, 9, 'Building', [ItemId.CoalBlock]),
  shaped('iron_block', ItemId.IronBlock, 1, 'Building', ['III', 'III', 'III'], { I: ItemId.IronIngot }),
  shapelessRec('iron_from_block', ItemId.IronIngot, 9, 'Building', [ItemId.IronBlock]),
  shaped('gold_block', ItemId.GoldBlock, 1, 'Building', ['GGG', 'GGG', 'GGG'], { G: ItemId.GoldIngot }),
  shapelessRec('gold_from_block', ItemId.GoldIngot, 9, 'Building', [ItemId.GoldBlock]),
  shaped('gold_ingot_nug', ItemId.GoldIngot, 1, 'Building', ['NNN', 'NNN', 'NNN'], { N: ItemId.GoldNugget }),
  shapelessRec('gold_nuggets', ItemId.GoldNugget, 9, 'Building', [ItemId.GoldIngot]),
  shaped('diamond_block', ItemId.DiamondBlock, 1, 'Building', ['DDD', 'DDD', 'DDD'], { D: ItemId.Diamond }),
  shapelessRec('diamond_from_block', ItemId.Diamond, 9, 'Building', [ItemId.DiamondBlock]),
  shaped('emerald_block', ItemId.EmeraldBlock, 1, 'Building', ['EEE', 'EEE', 'EEE'], { E: ItemId.Emerald }),
  shapelessRec('emerald_from_block', ItemId.Emerald, 9, 'Building', [ItemId.EmeraldBlock]),
  shaped('lapis_block', ItemId.LapisBlock, 1, 'Building', ['LLL', 'LLL', 'LLL'], { L: ItemId.LapisLazuli }),
  shapelessRec('lapis_from_block', ItemId.LapisLazuli, 9, 'Building', [ItemId.LapisBlock]),
  shaped('redstone_block', ItemId.RedstoneBlock, 1, 'Redstone', ['RRR', 'RRR', 'RRR'], { R: ItemId.RedstoneDust }),
  shapelessRec('redstone_from_block', ItemId.RedstoneDust, 9, 'Redstone', [ItemId.RedstoneBlock]),
  shaped('hay_bale', ItemId.HayBale, 1, 'Building', ['WWW', 'WWW', 'WWW'], { W: ItemId.Wheat }),
  shapelessRec('wheat_from_hay', ItemId.Wheat, 9, 'Building', [ItemId.HayBale]),
  shaped('melon_block', ItemId.MelonBlock, 1, 'Building', ['MMM', 'MMM', 'MMM'], { M: ItemId.MelonSlice }),
  shapelessRec('netherite_ingot', ItemId.NetheriteIngot, 1, 'Basics', [
    ItemId.NetheriteScrap, ItemId.NetheriteScrap, ItemId.NetheriteScrap, ItemId.NetheriteScrap,
    ItemId.GoldIngot, ItemId.GoldIngot, ItemId.GoldIngot, ItemId.GoldIngot,
  ]),

  // Redstone & Explosives & End Progression
  shaped('tnt', ItemId.TNT, 1, 'Redstone', ['GSG', 'SGS', 'GSG'], { G: ItemId.Gunpowder, S: [ItemId.Sand, ItemId.RedSand] }),
  shaped('redstone_torch', ItemId.RedstoneTorch, 1, 'Redstone', ['R', 'S'], { R: ItemId.RedstoneDust, S: ItemId.Stick }),
  shaped('lever', ItemId.LeverOff, 1, 'Redstone', ['S', 'C'], { S: ItemId.Stick, C: ANY_COBBLE }),
  shaped('redstone_lamp', ItemId.RedstoneLampOff, 1, 'Redstone', [' R ', 'RGR', ' R '], { R: ItemId.RedstoneDust, G: ItemId.Glowstone }),
  shaped('piston', ItemId.Piston, 1, 'Redstone', ['PPP', 'CIC', 'CRC'], { P: ANY_PLANKS, C: ANY_COBBLE, I: ItemId.IronIngot, R: ItemId.RedstoneDust }),
  shapelessRec('redstone_wire_craft', ItemId.RedstoneWire, 1, 'Redstone', [ItemId.RedstoneDust]),
  shapelessRec('blaze_powder', ItemId.BlazePowder, 2, 'Redstone', [ItemId.BlazeRod]),
  shapelessRec('eye_of_ender', ItemId.EyeOfEnder, 1, 'Redstone', [ItemId.EnderPearl, ItemId.BlazePowder]),

  // New Blocks, Utility, Redstone, Stained Glass & Food
  shaped('copper_block', ItemId.CopperBlock, 1, 'Building', ['CCC', 'CCC', 'CCC'], { C: ItemId.CopperIngot }),
  shapelessRec('copper_from_block', ItemId.CopperIngot, 9, 'Building', [ItemId.CopperBlock]),
  shaped('netherite_block', ItemId.NetheriteBlock, 1, 'Building', ['NNN', 'NNN', 'NNN'], { N: ItemId.NetheriteIngot }),
  shapelessRec('netherite_from_block', ItemId.NetheriteIngot, 9, 'Building', [ItemId.NetheriteBlock]),
  shaped('amethyst_block', ItemId.AmethystBlock, 1, 'Building', ['AA', 'AA'], { A: ItemId.AmethystShard }),
  shaped('tinted_glass', ItemId.TintedGlass, 2, 'Building', [' A ', 'AGA', ' A '], { A: ItemId.AmethystShard, G: ItemId.Glass }),
  shaped('blue_glass', ItemId.StainedGlassBlue, 8, 'Building', ['GGG', 'GLG', 'GGG'], { G: ItemId.Glass, L: ItemId.LapisLazuli }),
  shaped('red_glass', ItemId.StainedGlassRed, 8, 'Building', ['GGG', 'GRG', 'GGG'], { G: ItemId.Glass, R: ItemId.RedstoneDust }),
  shaped('deepslate_bricks', ItemId.DeepslateBricks, 4, 'Building', ['DD', 'DD'], { D: ItemId.Deepslate }),
  shaped('bone_block', ItemId.BoneBlock, 1, 'Building', ['BBB', 'BBB', 'BBB'], { B: ItemId.Bone }),
  shaped('trapdoor', ItemId.OakTrapdoorClosed, 2, 'Building', ['PPP', 'PPP'], { P: ANY_PLANKS }),
  shaped('prismarine_craft', ItemId.Prismarine, 2, 'Building', ['LL', 'QQ'], { L: ItemId.LapisLazuli, Q: ItemId.Quartz }),
  shaped('sea_lantern', ItemId.SeaLantern, 1, 'Building', ['PQP', 'QGQ', 'PQP'], { P: ItemId.Prismarine, Q: ItemId.Quartz, G: ItemId.Glowstone }),
  shaped('soul_lantern', ItemId.SoulLantern, 1, 'Basics', ['III', 'ITI', 'ISI'], { I: ItemId.IronIngot, T: ItemId.Torch, S: ItemId.SoulSand }),
  shaped('honey_block', ItemId.HoneyBlock, 1, 'Building', ['HH', 'HH'], { H: ItemId.HoneyBottle }),
  shaped('beehive', ItemId.Beehive, 1, 'Building', ['PPP', 'HHH', 'PPP'], { P: ANY_PLANKS, H: ItemId.Honeycomb }),
  shaped('bell', ItemId.Bell, 1, 'Building', ['SSS', 'GGG', 'G G'], { S: ItemId.Stick, G: ItemId.GoldIngot }),
  shaped('note_block', ItemId.NoteBlock, 1, 'Redstone', ['PPP', 'PRP', 'PPP'], { P: ANY_PLANKS, R: ItemId.RedstoneDust }),
  shaped('target_block', ItemId.TargetBlock, 1, 'Redstone', [' R ', 'RHR', ' R '], { R: ItemId.RedstoneDust, H: ItemId.HayBale }),
  shaped('rail', ItemId.Rail, 16, 'Redstone', ['I I', 'ISI', 'I I'], { I: ItemId.IronIngot, S: ItemId.Stick }),
  shaped('nether_star_craft', ItemId.NetherStar, 1, 'Redstone', [' D ', 'SGS', 'OOO'], { D: ItemId.DiamondBlock, S: ItemId.SoulSand, G: ItemId.GhastTear, O: ItemId.Obsidian }),
  shaped('beacon', ItemId.Beacon, 1, 'Building', ['GGG', 'GNG', 'OOO'], { G: ItemId.Glass, N: ItemId.NetherStar, O: ItemId.Obsidian }),

  // Food & Potions
  shapelessRec('sugar', ItemId.Sugar, 1, 'Food', [ItemId.SugarCane]),
  shaped('bread', ItemId.Bread, 1, 'Food', ['WWW'], { W: ItemId.Wheat }),
  shaped('cookie', ItemId.Cookie, 8, 'Food', ['WBW'], { W: ItemId.Wheat, B: ItemId.Sugar }),
  shaped('honey_bottle', ItemId.HoneyBottle, 1, 'Food', ['HG'], { H: ItemId.Honeycomb, G: ItemId.Glass }),
  shaped('cake', ItemId.Cake, 1, 'Food', ['MMM', 'SES', 'WWW'], { M: ItemId.MilkBucket, S: ItemId.Sugar, E: ItemId.Egg, W: ItemId.Wheat }),
  shaped('golden_apple', ItemId.GoldenApple, 1, 'Food', ['GGG', 'GAG', 'GGG'], { G: ItemId.GoldIngot, A: ItemId.Apple }),
  shapelessRec('pumpkin_pie', ItemId.PumpkinPie, 1, 'Food', [ItemId.Pumpkin, ItemId.Sugar, ItemId.Egg]),
  shapelessRec('mushroom_stew', ItemId.MushroomStew, 1, 'Food', [ItemId.Bowl, ItemId.RedMushroom, ItemId.BrownMushroom]),
  shapelessRec('potion_heal', ItemId.PotionHealing, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.MelonSlice, ItemId.GoldNugget]),
  shapelessRec('potion_strength', ItemId.PotionStrength, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.BlazePowder]),
  shapelessRec('potion_swift', ItemId.PotionSwiftness, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.Sugar]),

  // Sound-Matched Stations, Gear & Special Items
  shaped('barrel', ItemId.Barrel, 1, 'Building', ['PSP', 'P P', 'PSP'], { P: ANY_PLANKS, S: ItemId.SlabPlanks }),
  shaped('ender_chest', ItemId.EnderChest, 1, 'Building', ['OOO', 'OEO', 'OOO'], { O: ItemId.Obsidian, E: ItemId.EyeOfEnder }),
  shaped('blast_furnace', ItemId.BlastFurnace, 1, 'Building', ['III', 'IFI', 'SSS'], { I: ItemId.IronIngot, F: ItemId.Furnace, S: ItemId.SmoothStone }),
  shaped('smoker', ItemId.Smoker, 1, 'Building', [' L ', 'LFL', ' L '], { L: ItemId.Log, F: ItemId.Furnace }),
  shaped('composter', ItemId.Composter, 1, 'Building', ['P P', 'P P', 'PPP'], { P: ANY_PLANKS }),
  shaped('grindstone', ItemId.Grindstone, 1, 'Tools', ['SCS', 'P P'], { S: ItemId.Stick, C: ItemId.SlabStone, P: ANY_PLANKS }),
  shaped('smithing_table', ItemId.SmithingTable, 1, 'Tools', ['II', 'PP', 'PP'], { I: ItemId.IronIngot, P: ANY_PLANKS }),
  shaped('respawn_anchor', ItemId.RespawnAnchor, 1, 'Building', ['CCC', 'GGG', 'CCC'], { C: ItemId.CryingObsidian, G: ItemId.Glowstone }),
  shaped('chain', ItemId.Chain, 1, 'Building', ['I', 'I', 'I'], { I: ItemId.IronIngot }),
  shaped('candle', ItemId.Candle, 1, 'Building', ['S', 'H'], { S: ItemId.String, H: ItemId.Honeycomb }),
  shaped('cauldron', ItemId.Cauldron, 1, 'Building', ['I I', 'I I', 'III'], { I: ItemId.IronIngot }),
  shaped('fence_gate', ItemId.FenceGateClosed, 1, 'Building', ['SPS', 'SPS'], { S: ItemId.Stick, P: ANY_PLANKS }),
  shaped('iron_door', ItemId.IronDoorClosed, 3, 'Redstone', ['II', 'II', 'II'], { I: ItemId.IronIngot }),
  shaped('iron_trapdoor', ItemId.IronTrapdoorClosed, 1, 'Redstone', ['II', 'II'], { I: ItemId.IronIngot }),
  shapelessRec('bone_meal', ItemId.BoneMeal, 3, 'Basics', [ItemId.Bone]),
  shapelessRec('firework_rocket', ItemId.FireworkRocket, 3, 'Redstone', [ItemId.Paper, ItemId.Gunpowder]),
  shaped('chain_helmet', ItemId.ChainHelmet, 1, 'Armor', ['CCC', 'C C'], { C: ItemId.Chain }),
  shaped('chain_chest', ItemId.ChainChestplate, 1, 'Armor', ['C C', 'CCC', 'CCC'], { C: ItemId.Chain }),
  shaped('chain_legs', ItemId.ChainLeggings, 1, 'Armor', ['CCC', 'C C', 'C C'], { C: ItemId.Chain }),
  shaped('chain_boots', ItemId.ChainBoots, 1, 'Armor', ['C C', 'C C'], { C: ItemId.Chain }),

  // Modern 1.19–1.21, End Cities, Combat & Redstone Additions
  shaped('soul_torch', ItemId.SoulTorch, 4, 'Basics', ['C', 'S', 'N'], { C: [ItemId.Coal, ItemId.Charcoal], S: ItemId.Stick, N: ItemId.SoulSand }),
  shaped('shulker_box', ItemId.ShulkerBox, 1, 'Building', ['S', 'C', 'S'], { S: ItemId.ShulkerShell, C: ItemId.Chest }),
  shaped('mace_craft', ItemId.Mace, 1, 'Tools', ['H', 'B'], { H: ItemId.HeavyCore, B: ItemId.BreezeRod }),
  shapelessRec('wind_charge_craft', ItemId.WindCharge, 4, 'Tools', [ItemId.BreezeRod]),
  shaped('wolf_armor_craft', ItemId.WolfArmor, 1, 'Armor', ['A  ', 'AAA', 'A A'], { A: ItemId.ArmadilloScute }),
  shaped('oak_boat_craft', ItemId.OakBoat, 1, 'Tools', ['P P', 'PPP'], { P: ANY_PLANKS }),
  shaped('minecart_craft', ItemId.Minecart, 1, 'Tools', ['I I', 'III'], { I: ItemId.IronIngot }),
  shaped('saddle_craft', ItemId.Saddle, 1, 'Tools', ['LLL', 'I I'], { L: ItemId.Leather, I: ItemId.IronIngot }),
  shaped('copper_bulb_craft', ItemId.CopperBulbOff, 4, 'Redstone', [' C ', 'CBC', ' R '], { C: ItemId.CopperBlock, B: ItemId.BlazeRod, R: ItemId.RedstoneDust }),
  shaped('repeater_craft', ItemId.RepeaterOff, 1, 'Redstone', ['TRT', 'SSS'], { T: ItemId.RedstoneTorch, R: ItemId.RedstoneDust, S: [ItemId.Stone, ItemId.SmoothStone] }),
  shaped('hopper_craft', ItemId.Hopper, 1, 'Redstone', ['I I', 'ICI', ' I '], { I: ItemId.IronIngot, C: ItemId.Chest }),
  shaped('observer_craft', ItemId.Observer, 1, 'Redstone', ['CCC', 'RRQ', 'CCC'], { C: ANY_COBBLE, R: ItemId.RedstoneDust, Q: ItemId.Quartz }),
  shaped('end_rod_craft', ItemId.EndRod, 4, 'Building', ['B', 'P'], { B: ItemId.BlazeRod, P: ItemId.PoppedChorusFruit }),
  shaped('purpur_popped', ItemId.PurpurBlock, 4, 'Building', ['PP', 'PP'], { P: ItemId.PoppedChorusFruit }),
  shaped('copper_door_craft', ItemId.CopperDoorClosed, 3, 'Building', ['CC', 'CC', 'CC'], { C: ItemId.CopperIngot }),
  shaped('golden_carrot_craft', ItemId.GoldenCarrot, 1, 'Food', ['NNN', 'NCN', 'NNN'], { N: ItemId.GoldNugget, C: ItemId.Carrot }),
  shapelessRec('potion_fire_res', ItemId.PotionFireResistance, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.BlazePowder, ItemId.Slimeball]),
  shapelessRec('potion_regen', ItemId.PotionRegeneration, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.GhastTear]),
  shapelessRec('potion_night_vision', ItemId.PotionNightVision, 1, 'Food', [ItemId.Glass, ItemId.NetherWart, ItemId.GoldenCarrot]),
  shaped('recovery_compass_craft', ItemId.RecoveryCompass, 1, 'Tools', ['EEE', 'ECE', 'EEE'], { E: ItemId.EchoShard, C: ItemId.Compass }),
  shaped('snow_block_from_balls', ItemId.Snow, 1, 'Building', ['SS', 'SS'], { S: ItemId.Snowball }),
];

function itemMatchesSpec(id: ItemId, spec: ItemId | ItemId[]): boolean {
  if (!id) return false;
  return Array.isArray(spec) ? spec.includes(id) : spec === id;
}

/**
 * Matches a 2x2 or 3x3 grid of ItemIds against every shaped & shapeless Minecraft recipe,
 * normalizing bounding boxes so recipes work in any aligned sub-position!
 */
export function matchCraftingGrid(
  grid: ItemId[],
  dim: 2 | 3
): { recipe: Recipe; consumedSlots: number[] } | null {
  const filled: { idx: number; r: number; c: number; id: ItemId }[] = [];
  for (let i = 0; i < dim * dim; i++) {
    const id = grid[i] || ItemId.Air;
    if (id !== ItemId.Air) {
      filled.push({ idx: i, r: Math.floor(i / dim), c: i % dim, id });
    }
  }
  if (filled.length === 0) return null;

  let minR: number = dim, maxR = -1, minC: number = dim, maxC = -1;
  for (const f of filled) {
    if (f.r < minR) minR = f.r;
    if (f.r > maxR) maxR = f.r;
    if (f.c < minC) minC = f.c;
    if (f.c > maxC) maxC = f.c;
  }
  const boxH = maxR - minR + 1;
  const boxW = maxC - minC + 1;

  for (const rec of RECIPES) {
    if (dim === 2 && rec.requiresTable) continue;

    if (rec.pattern && rec.key) {
      const pH = rec.pattern.length;
      const pW = Math.max(...rec.pattern.map((s) => s.length));
      if (pH !== boxH || pW !== boxW) continue;

      let ok = true;
      for (let pr = 0; pr < pH && ok; pr++) {
        const rowStr = rec.pattern[pr];
        for (let pc = 0; pc < pW; pc++) {
          const ch = rowStr[pc] ?? ' ';
          const gridId = grid[(minR + pr) * dim + (minC + pc)] || ItemId.Air;
          if (ch === ' ') {
            if (gridId !== ItemId.Air) {
              ok = false;
              break;
            }
          } else {
            const spec = rec.key[ch];
            if (!spec || !itemMatchesSpec(gridId, spec)) {
              ok = false;
              break;
            }
          }
        }
      }
      if (ok) {
        return { recipe: rec, consumedSlots: filled.map((f) => f.idx) };
      }
    } else if (rec.shapeless) {
      if (filled.length !== rec.shapeless.length) continue;
      const used = new Array(filled.length).fill(false);
      let ok = true;
      for (const req of rec.shapeless) {
        const foundIdx = filled.findIndex((f, i) => !used[i] && itemMatchesSpec(f.id, req));
        if (foundIdx === -1) {
          ok = false;
          break;
        }
        used[foundIdx] = true;
      }
      if (ok) {
        return { recipe: rec, consumedSlots: filled.map((f) => f.idx) };
      }
    }
  }
  return null;
}

export interface SmeltRecipe {
  id: string;
  input: ItemId;
  out: ItemId;
  count: number;
  xp: number;
}

export const SMELT_RECIPES: SmeltRecipe[] = [
  { id: 'smelt_iron', input: ItemId.RawIron, out: ItemId.IronIngot, count: 1, xp: 4 },
  { id: 'smelt_gold', input: ItemId.RawGold, out: ItemId.GoldIngot, count: 1, xp: 6 },
  { id: 'smelt_copper', input: ItemId.RawCopper, out: ItemId.CopperIngot, count: 1, xp: 4 },
  { id: 'smelt_debris', input: ItemId.AncientDebris, out: ItemId.NetheriteScrap, count: 1, xp: 10 },
  { id: 'smelt_pork', input: ItemId.RawPorkchop, out: ItemId.Porkchop, count: 1, xp: 3 },
  { id: 'smelt_beef', input: ItemId.RawBeef, out: ItemId.Steak, count: 1, xp: 3 },
  { id: 'smelt_chicken', input: ItemId.RawChicken, out: ItemId.CookedChicken, count: 1, xp: 3 },
  { id: 'smelt_mutton', input: ItemId.RawMutton, out: ItemId.CookedMutton, count: 1, xp: 3 },
  { id: 'smelt_cod', input: ItemId.RawCod, out: ItemId.CookedCod, count: 1, xp: 3 },
  { id: 'smelt_potato', input: ItemId.Potato, out: ItemId.BakedPotato, count: 1, xp: 3 },
  { id: 'smelt_glass', input: ItemId.Sand, out: ItemId.Glass, count: 1, xp: 2 },
  { id: 'smelt_red_glass', input: ItemId.RedSand, out: ItemId.Glass, count: 1, xp: 2 },
  { id: 'smelt_stone', input: ItemId.Cobble, out: ItemId.Stone, count: 1, xp: 2 },
  { id: 'smelt_smooth', input: ItemId.Stone, out: ItemId.SmoothStone, count: 1, xp: 2 },
  { id: 'smelt_brick', input: ItemId.ClayBall, out: ItemId.BrickItem, count: 1, xp: 2 },
  { id: 'smelt_charcoal_oak', input: ItemId.Log, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_pine', input: ItemId.PineLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_birch', input: ItemId.BirchLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_jungle', input: ItemId.JungleLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_acacia', input: ItemId.AcaciaLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_cherry', input: ItemId.CherryLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_charcoal_pale', input: ItemId.PaleOakLog, out: ItemId.Charcoal, count: 1, xp: 2 },
  { id: 'smelt_netherbrick', input: ItemId.Netherrack, out: ItemId.NetherBrick, count: 1, xp: 3 },
  { id: 'smelt_popped_chorus', input: ItemId.ChorusFruit, out: ItemId.PoppedChorusFruit, count: 1, xp: 3 },
];

export const CREATIVE_PALETTE: ItemId[] = [
  ItemId.Grass, ItemId.Dirt, ItemId.Stone, ItemId.Cobble, ItemId.StoneBricks, ItemId.MossyStoneBricks,
  ItemId.SmoothStone, ItemId.Deepslate, ItemId.Sand, ItemId.RedSand, ItemId.Sandstone, ItemId.Terracotta,
  ItemId.OrangeTerracotta, ItemId.YellowTerracotta, ItemId.Gravel, ItemId.Log, ItemId.PineLog, ItemId.BirchLog,
  ItemId.JungleLog, ItemId.AcaciaLog, ItemId.Planks, ItemId.SprucePlanks, ItemId.BirchPlanks, ItemId.JunglePlanks,
  ItemId.Leaves, ItemId.Glass, ItemId.GlassPane, ItemId.Brick, ItemId.MossyCobble, ItemId.Bookshelf,
  ItemId.Wool, ItemId.WoolRed, ItemId.WoolBlue, ItemId.WoolYellow, ItemId.WoolGreen, ItemId.Bed,
  ItemId.CraftingTable, ItemId.Furnace, ItemId.Chest, ItemId.EnchantingTable, ItemId.Anvil, ItemId.BrewingStand,
  ItemId.Jukebox, ItemId.OakDoorClosed, ItemId.Ladder, ItemId.Fence, ItemId.TNT, ItemId.LeverOff,
  ItemId.RedstoneLampOff, ItemId.RedstoneWire, ItemId.RedstoneTorch, ItemId.Piston, ItemId.Lantern, ItemId.Campfire,
  ItemId.Torch, ItemId.Glowstone, ItemId.Obsidian, ItemId.CryingObsidian, ItemId.Netherrack, ItemId.SoulSand,
  ItemId.NetherBrick, ItemId.EndStone, ItemId.EndPortalFrame, ItemId.PurpurBlock, ItemId.EndCrystalBlock, ItemId.DragonEgg,
  ItemId.Mycelium, ItemId.MushroomBlockRed, ItemId.MushroomBlockBrown, ItemId.Bamboo, ItemId.MelonBlock, ItemId.HayBale,
  ItemId.Pumpkin, ItemId.Snow, ItemId.Ice, ItemId.CoalOre, ItemId.CopperOre, ItemId.IronOre,
  ItemId.GoldOre, ItemId.LapisOre, ItemId.RedstoneOre, ItemId.DiamondOre, ItemId.EmeraldOre, ItemId.AncientDebris,
  ItemId.FlintAndSteel, ItemId.WaterBucket, ItemId.LavaBucket, ItemId.MilkBucket, ItemId.Bow, ItemId.Arrow,
  ItemId.EyeOfEnder, ItemId.EnderPearl, ItemId.FishingRod, ItemId.Shears, ItemId.Shield, ItemId.NetheritePick,
  ItemId.NetheriteSword, ItemId.NetheriteAxe, ItemId.NetheriteShovel, ItemId.DiamondPick, ItemId.DiamondSword, ItemId.DiamondHoe,
  ItemId.DiamondHelmet, ItemId.DiamondChestplate, ItemId.DiamondLeggings, ItemId.DiamondBoots, ItemId.GoldenApple, ItemId.Cake,
  ItemId.PotionHealing, ItemId.PotionStrength, ItemId.PotionSwiftness, ItemId.Steak, ItemId.Bread, ItemId.Apple,
  ItemId.CopperBlock, ItemId.AmethystBlock, ItemId.BuddingAmethyst, ItemId.Calcite, ItemId.DeepslateBricks,
  ItemId.MagmaBlock, ItemId.SoulLantern, ItemId.SeaLantern, ItemId.Prismarine, ItemId.HoneyBlock, ItemId.Beehive,
  ItemId.Bell, ItemId.Beacon, ItemId.StainedGlassBlue, ItemId.StainedGlassRed, ItemId.TintedGlass, ItemId.NetheriteBlock,
  ItemId.OakTrapdoorClosed, ItemId.BoneBlock, ItemId.NoteBlock, ItemId.TargetBlock, ItemId.SweetBerryBush, ItemId.Rail,
  ItemId.Poppy, ItemId.Dandelion, ItemId.Crossbow, ItemId.Trident, ItemId.Spyglass, ItemId.TotemOfUndying,
  ItemId.FireCharge, ItemId.NetheriteHelmet, ItemId.NetheriteChestplate, ItemId.NetheriteLeggings, ItemId.NetheriteBoots,
  ItemId.NetheriteHoe, ItemId.HoneyBottle, ItemId.Cookie, ItemId.SweetBerries,
  ItemId.Barrel, ItemId.ShulkerBox, ItemId.EnderChest, ItemId.BlastFurnace, ItemId.Smoker, ItemId.Composter,
  ItemId.Grindstone, ItemId.SmithingTable, ItemId.RespawnAnchor, ItemId.Shroomlight, ItemId.Basalt, ItemId.Tuff,
  ItemId.CrimsonNylium, ItemId.CrimsonStem, ItemId.NetherWartBlock, ItemId.DripstoneBlock, ItemId.PointedDripstone,
  ItemId.PowderSnow, ItemId.Chain, ItemId.Candle, ItemId.Sculk, ItemId.SculkSensor, ItemId.AmethystCluster,
  ItemId.CoralBlock, ItemId.Cauldron, ItemId.FenceGateClosed, ItemId.IronDoorClosed, ItemId.IronTrapdoorClosed,
  ItemId.AzaleaLeaves, ItemId.BoneMeal, ItemId.FireworkRocket, ItemId.Elytra,
  ItemId.ChainHelmet, ItemId.ChainChestplate, ItemId.ChainLeggings, ItemId.ChainBoots,
  ItemId.MusicDiscCat, ItemId.MusicDiscPigstep, ItemId.MusicDiscChirp,
  ItemId.AcaciaPlanks, ItemId.CherryLog, ItemId.CherryLeaves, ItemId.CherryPlanks,
  ItemId.PaleOakLog, ItemId.PaleOakLeaves, ItemId.PaleOakPlanks, ItemId.PaleMoss, ItemId.CreakingHeart,
  ItemId.MossBlock, ItemId.GlowBerries, ItemId.WarpedNylium, ItemId.WarpedStem, ItemId.WarpedPlanks, ItemId.WarpedWartBlock,
  ItemId.SoulTorch, ItemId.ChorusPlant, ItemId.ChorusFruit, ItemId.PoppedChorusFruit, ItemId.EndRod,
  ItemId.CopperBulbOff, ItemId.RepeaterOff, ItemId.Hopper, ItemId.Observer, ItemId.CopperDoorClosed,
  ItemId.Mace, ItemId.BreezeRod, ItemId.HeavyCore, ItemId.WindCharge, ItemId.Snowball,
  ItemId.WitherSkeletonSkull, ItemId.ShulkerShell, ItemId.ArmadilloScute, ItemId.WolfArmor,
  ItemId.Saddle, ItemId.OakBoat, ItemId.Minecart, ItemId.GoldenCarrot,
  ItemId.PotionFireResistance, ItemId.PotionRegeneration, ItemId.PotionNightVision, ItemId.EchoShard, ItemId.RecoveryCompass,
];

export interface FamousSeedPreset {
  seedRaw: string;
  title: string;
  desc: string;
}

export const FAMOUS_MC_SEEDS: FamousSeedPreset[] = [
  { seedRaw: 'gargamel', title: 'Gargamel', desc: 'Deep dark valley surrounded by cliff walls' },
  { seedRaw: 'glacier', title: 'Glacier', desc: 'Frozen arches, ice spikes & snow cliffs' },
  { seedRaw: '404', title: '404 Challenge', desc: 'Gravel sinkhole dropping into lava caves' },
  { seedRaw: 'notch', title: 'Notch', desc: 'Oak plains right beside a lively village' },
  { seedRaw: 'cherry', title: 'Cherry Grove', desc: 'Pink cherry blossom peaks & spring valleys' },
  { seedRaw: 'savanna', title: 'Savanna Plateau', desc: 'Acacia flat-top trees, horses & armadillos' },
  { seedRaw: 'palegarden', title: 'Pale Garden', desc: 'Misty pale oak woods & Creaking Hearts' },
  { seedRaw: 'lush', title: 'Lush Caverns', desc: 'Glow berry & moss caves beneath flowering azaleas' },
  { seedRaw: '3257840388504953787', title: 'Pack.png', desc: 'Classic title screen hill & bay' },
  { seedRaw: 'mushroom', title: 'Mushroom Isle', desc: 'Mycelium island, giant fungi & Mooshrooms' },
  { seedRaw: 'temple', title: 'Desert Temple', desc: 'Sweeping desert dunes & sandstone pyramid' },
  { seedRaw: 'mesa', title: 'Badlands', desc: 'Stratified terracotta canyons & red sand' },
  { seedRaw: 'jungle', title: 'Bamboo Jungle', desc: 'Tall jungle canopy, bamboo & melons' },
  { seedRaw: 'stronghold', title: 'Stronghold', desc: 'Stone brick stronghold & End Portal room' },
  { seedRaw: 'herobrine', title: 'Herobrine', desc: 'Haunted snowy taiga & foggy ravine' },
  { seedRaw: 'nether', title: 'Ruined Gate', desc: 'Ancient obsidian portal & lava rift' },
];

export type SeedLandmark =
  | 'village'
  | 'desert_pyramid'
  | 'ruined_portal'
  | 'cavern_pit'
  | 'alpine_arch'
  | 'forest_cabin'
  | 'mushroom_grove'
  | 'stronghold';

export interface ResolvedSeedProfile {
  seedRaw: string;
  numericSeed: number;
  seed64: bigint;
  label: string;
  archetype:
    | 'gargamel'
    | 'glacier'
    | '404'
    | 'notch'
    | 'herobrine'
    | 'temple'
    | 'nether'
    | 'classic'
    | 'mushroom'
    | 'jungle'
    | 'mesa'
    | 'stronghold'
    | 'cherry'
    | 'savanna'
    | 'palegarden'
    | 'lush'
    | 'standard';
  tempBias: number;
  moistBias: number;
  reliefScale: number;
  caveScale: number;
  overhangFactor: number;
  spawnBiomeHint: BiomeName | null;
  landmark: SeedLandmark;
}

export function resolveMinecraftSeed(rawInput: string | number | undefined | null): ResolvedSeedProfile {
  const raw = String(rawInput ?? '').trim() || '42197';
  const lower = raw.toLowerCase();

  let seed64 = 0n;
  let numericSeed = 0;
  if (/^-?\d+$/.test(raw)) {
    try {
      seed64 = BigInt(raw);
      const lo = Number(seed64 & 0xffffffffn) | 0;
      const hi = Number((seed64 >> 32n) & 0xffffffffn) | 0;
      numericSeed = (lo ^ Math.imul(hi, 0x9e3779b1)) | 0;
      if (numericSeed === 0) numericSeed = 104729;
    } catch {
      numericSeed = javaStringHash(raw);
      seed64 = BigInt(numericSeed);
    }
  } else {
    numericSeed = javaStringHash(raw);
    seed64 = BigInt(numericSeed);
  }

  // SplitMix64 style mixing so even consecutive numeric seeds ("1", "2", "3") diverge dramatically
  let s = (seed64 ^ 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
  const nextUnit = () => {
    s = (s + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
    let z = s;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & 0xffffffffffffffffn;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & 0xffffffffffffffffn;
    z = z ^ (z >> 31n);
    return Number(z & 0xffffffffn) / 4294967295;
  };

  if (lower === 'gargamel') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Gargamel (Cliff Valley)', archetype: 'gargamel',
      tempBias: -0.05, moistBias: 0.08, reliefScale: 1.6, caveScale: 1.5, overhangFactor: 1.0,
      spawnBiomeHint: 'Plains', landmark: 'alpine_arch',
    };
  }
  if (lower === 'glacier') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Glacier (Ice Arches)', archetype: 'glacier',
      tempBias: -0.45, moistBias: 0.15, reliefScale: 1.65, caveScale: 1.2, overhangFactor: 0.9,
      spawnBiomeHint: 'Ice Spikes', landmark: 'alpine_arch',
    };
  }
  if (lower === '404') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: '404 (Gravel Sinkhole)', archetype: '404',
      tempBias: 0.02, moistBias: -0.05, reliefScale: 1.0, caveScale: 1.7, overhangFactor: 0.25,
      spawnBiomeHint: 'Plains', landmark: 'cavern_pit',
    };
  }
  if (lower === 'notch' || lower === 'mojang' || lower === 'village') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: `${raw.charAt(0).toUpperCase() + raw.slice(1)} (Village Plains)`, archetype: 'notch',
      tempBias: 0.04, moistBias: 0.04, reliefScale: 0.95, caveScale: 1.0, overhangFactor: 0.15,
      spawnBiomeHint: 'Plains', landmark: 'village',
    };
  }
  if (lower === 'herobrine' || lower === '666') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Herobrine (Haunted Taiga)', archetype: 'herobrine',
      tempBias: -0.25, moistBias: 0.25, reliefScale: 1.25, caveScale: 1.35, overhangFactor: 0.35,
      spawnBiomeHint: 'Snowy Taiga', landmark: 'forest_cabin',
    };
  }
  if (lower === 'temple' || lower === 'pyramid' || lower === 'desert') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Desert Temple Dunes', archetype: 'temple',
      tempBias: 0.45, moistBias: -0.4, reliefScale: 0.9, caveScale: 1.15, overhangFactor: 0.1,
      spawnBiomeHint: 'Desert', landmark: 'desert_pyramid',
    };
  }
  if (lower === 'nether' || lower === 'the nether' || lower === 'portal') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Ruined Nether Gate', archetype: 'nether',
      tempBias: 0.1, moistBias: -0.08, reliefScale: 1.2, caveScale: 1.3, overhangFactor: 0.3,
      spawnBiomeHint: null, landmark: 'ruined_portal',
    };
  }
  if (lower === 'mushroom' || raw === '4' || raw === '108682952') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Mushroom Fields Island', archetype: 'mushroom',
      tempBias: 0.08, moistBias: 0.45, reliefScale: 0.9, caveScale: 1.0, overhangFactor: 0.15,
      spawnBiomeHint: 'Mushroom Fields', landmark: 'mushroom_grove',
    };
  }
  if (lower === 'jungle' || lower === 'bamboo') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Lush Bamboo Jungle', archetype: 'jungle',
      tempBias: 0.32, moistBias: 0.45, reliefScale: 1.15, caveScale: 1.1, overhangFactor: 0.25,
      spawnBiomeHint: 'Jungle', landmark: 'forest_cabin',
    };
  }
  if (lower === 'mesa' || lower === 'badlands') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Terracotta Badlands', archetype: 'mesa',
      tempBias: 0.48, moistBias: -0.35, reliefScale: 1.45, caveScale: 1.15, overhangFactor: 0.3,
      spawnBiomeHint: 'Badlands', landmark: 'desert_pyramid',
    };
  }
  if (lower === 'stronghold' || lower === 'end' || lower === 'the end') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Stronghold & End Portal', archetype: 'stronghold',
      tempBias: -0.05, moistBias: 0.12, reliefScale: 1.1, caveScale: 1.35, overhangFactor: 0.2,
      spawnBiomeHint: 'Oak Forest', landmark: 'stronghold',
    };
  }
  if (lower === 'cherry' || lower === 'blossom') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Cherry Grove Peaks', archetype: 'cherry',
      tempBias: 0.05, moistBias: 0.18, reliefScale: 1.22, caveScale: 1.05, overhangFactor: 0.2,
      spawnBiomeHint: 'Cherry Grove', landmark: 'village',
    };
  }
  if (lower === 'savanna' || lower === 'acacia') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Savanna Plateau', archetype: 'savanna',
      tempBias: 0.34, moistBias: -0.15, reliefScale: 1.15, caveScale: 1.0, overhangFactor: 0.2,
      spawnBiomeHint: 'Savanna', landmark: 'village',
    };
  }
  if (lower === 'palegarden' || lower === 'pale' || lower === 'creaking') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Pale Garden Woods', archetype: 'palegarden',
      tempBias: -0.08, moistBias: 0.22, reliefScale: 1.05, caveScale: 1.2, overhangFactor: 0.15,
      spawnBiomeHint: 'Pale Garden', landmark: 'forest_cabin',
    };
  }
  if (lower === 'lush' || lower === 'azalea') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Lush Caverns & Azalea', archetype: 'lush',
      tempBias: 0.08, moistBias: 0.35, reliefScale: 1.05, caveScale: 1.45, overhangFactor: 0.25,
      spawnBiomeHint: 'Oak Forest', landmark: 'cavern_pit',
    };
  }
  if (raw === '3257840388504953787') {
    return {
      seedRaw: raw, numericSeed, seed64,
      label: 'Pack.png (Classic Bay)', archetype: 'classic',
      tempBias: 0.02, moistBias: 0.1, reliefScale: 1.18, caveScale: 1.0, overhangFactor: 0.25,
      spawnBiomeHint: 'Plains', landmark: 'village',
    };
  }

  const tempBias = (nextUnit() - 0.5) * 0.65;
  const moistBias = (nextUnit() - 0.5) * 0.65;
  const reliefScale = 0.8 + nextUnit() * 0.78;
  const caveScale = 0.85 + nextUnit() * 0.65;
  const overhangFactor = nextUnit() > 0.62 ? 0.75 : 0.18;
  const landmarks: SeedLandmark[] = [
    'village',
    'desert_pyramid',
    'ruined_portal',
    'cavern_pit',
    'alpine_arch',
    'forest_cabin',
    'mushroom_grove',
    'stronghold',
  ];
  let landmark = landmarks[Math.floor(nextUnit() * landmarks.length)];
  if (tempBias > 0.2 && moistBias < -0.15) landmark = 'desert_pyramid';
  else if (tempBias < -0.2) landmark = 'alpine_arch';
  else if (moistBias > 0.22 && tempBias > 0.15) landmark = 'forest_cabin';

  return {
    seedRaw: raw,
    numericSeed,
    seed64,
    label: `Seed ${raw.slice(0, 14)}`,
    archetype: 'standard',
    tempBias,
    moistBias,
    reliefScale,
    caveScale,
    overhangFactor,
    spawnBiomeHint: null,
    landmark,
  };
}

function javaStringHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h === 0 ? 42197 : h;
}
