import * as THREE from 'three';
import { sound } from './audio';
import { createArrowModel, createVillagerModel } from './itemModels';
import { Difficulty, ITEMS, ItemId } from './types';
import { H, SEA, VoxelWorld } from './world';

export type MobType =
  | 'pig'
  | 'sheep'
  | 'chicken'
  | 'cow'
  | 'villager'
  | 'wolf'
  | 'slime'
  | 'mooshroom'
  | 'iron_golem'
  | 'bee'
  | 'fox'
  | 'zombie'
  | 'creeper'
  | 'skeleton'
  | 'spider'
  | 'enderman'
  | 'witch'
  | 'piglin'
  | 'blaze'
  | 'ghast'
  | 'dragon'
  | 'wither_skeleton'
  | 'hoglin'
  | 'magma_cube'
  | 'polar_bear'
  | 'rabbit'
  | 'horse'
  | 'panda'
  | 'turtle'
  | 'cat'
  | 'goat'
  | 'wither'
  | 'warden'
  | 'creaking'
  | 'shulker'
  | 'breeze'
  | 'drowned'
  | 'guardian'
  | 'phantom'
  | 'pillager'
  | 'armadillo'
  | 'snow_golem'
  | 'camel'
  | 'axolotl'
  | 'frog'
  | 'allay'
  | 'bat'
  | 'cod'
  | 'salmon'
  | 'tropical_fish'
  | 'pufferfish'
  | 'squid'
  | 'glow_squid'
  | 'tadpole'
  | 'donkey'
  | 'mule'
  | 'ocelot'
  | 'parrot'
  | 'sniffer'
  | 'wandering_trader'
  | 'skeleton_horse'
  | 'zombie_horse'
  | 'happy_ghast'
  | 'ghastling'
  | 'strider'
  | 'copper_golem'
  | 'cave_spider'
  | 'dolphin'
  | 'llama'
  | 'trader_llama'
  | 'zombified_piglin'
  | 'nautilus'
  | 'bogged'
  | 'stray'
  | 'parched'
  | 'husk'
  | 'zombie_villager'
  | 'elder_guardian'
  | 'endermite'
  | 'silverfish'
  | 'evoker'
  | 'vindicator'
  | 'ravager'
  | 'vex'
  | 'piglin_brute'
  | 'zoglin'
  | 'camel_husk'
  | 'zombie_nautilus'
  | 'giant'
  | 'illusioner'
  | 'killer_bunny';

export type MobCategory = 'passive' | 'neutral' | 'hostile' | 'utility' | 'boss' | 'secret';

export interface MobCatalogEntry {
  id: MobType;
  label: string;
  category: MobCategory;
}

export const ALL_MOB_LIST: MobCatalogEntry[] = [
  // Passive (33)
  { id: 'allay', label: 'Allay', category: 'passive' },
  { id: 'armadillo', label: 'Armadillo', category: 'passive' },
  { id: 'axolotl', label: 'Axolotl', category: 'passive' },
  { id: 'bat', label: 'Bat', category: 'passive' },
  { id: 'camel', label: 'Camel', category: 'passive' },
  { id: 'cat', label: 'Cat', category: 'passive' },
  { id: 'chicken', label: 'Chicken', category: 'passive' },
  { id: 'cod', label: 'Cod', category: 'passive' },
  { id: 'cow', label: 'Cow', category: 'passive' },
  { id: 'donkey', label: 'Donkey', category: 'passive' },
  { id: 'frog', label: 'Frog', category: 'passive' },
  { id: 'ghastling', label: 'Ghastling', category: 'passive' },
  { id: 'glow_squid', label: 'Glow Squid', category: 'passive' },
  { id: 'happy_ghast', label: 'Happy Ghast', category: 'passive' },
  { id: 'horse', label: 'Horse', category: 'passive' },
  { id: 'mooshroom', label: 'Mooshroom', category: 'passive' },
  { id: 'mule', label: 'Mule', category: 'passive' },
  { id: 'ocelot', label: 'Ocelot', category: 'passive' },
  { id: 'parrot', label: 'Parrot', category: 'passive' },
  { id: 'pig', label: 'Pig', category: 'passive' },
  { id: 'pufferfish', label: 'Pufferfish', category: 'passive' },
  { id: 'rabbit', label: 'Rabbit', category: 'passive' },
  { id: 'salmon', label: 'Salmon', category: 'passive' },
  { id: 'sheep', label: 'Sheep', category: 'passive' },
  { id: 'skeleton_horse', label: 'Skeleton Horse', category: 'passive' },
  { id: 'sniffer', label: 'Sniffer', category: 'passive' },
  { id: 'squid', label: 'Squid', category: 'passive' },
  { id: 'strider', label: 'Strider', category: 'passive' },
  { id: 'tadpole', label: 'Tadpole', category: 'passive' },
  { id: 'tropical_fish', label: 'Tropical Fish', category: 'passive' },
  { id: 'turtle', label: 'Turtle', category: 'passive' },
  { id: 'villager', label: 'Villager', category: 'passive' },
  { id: 'wandering_trader', label: 'Wandering Trader', category: 'passive' },
  // Neutral (16)
  { id: 'bee', label: 'Bee', category: 'neutral' },
  { id: 'cave_spider', label: 'Cave Spider', category: 'neutral' },
  { id: 'dolphin', label: 'Dolphin', category: 'neutral' },
  { id: 'enderman', label: 'Enderman', category: 'neutral' },
  { id: 'fox', label: 'Fox', category: 'neutral' },
  { id: 'goat', label: 'Goat', category: 'neutral' },
  { id: 'iron_golem', label: 'Iron Golem', category: 'neutral' },
  { id: 'llama', label: 'Llama', category: 'neutral' },
  { id: 'nautilus', label: 'Nautilus', category: 'neutral' },
  { id: 'panda', label: 'Panda', category: 'neutral' },
  { id: 'piglin', label: 'Piglin', category: 'neutral' },
  { id: 'polar_bear', label: 'Polar Bear', category: 'neutral' },
  { id: 'spider', label: 'Spider', category: 'neutral' },
  { id: 'trader_llama', label: 'Trader Llama', category: 'neutral' },
  { id: 'wolf', label: 'Wolf', category: 'neutral' },
  { id: 'zombified_piglin', label: 'Zombified Piglin', category: 'neutral' },
  // Hostile (34)
  { id: 'blaze', label: 'Blaze', category: 'hostile' },
  { id: 'bogged', label: 'Bogged', category: 'hostile' },
  { id: 'breeze', label: 'Breeze', category: 'hostile' },
  { id: 'camel_husk', label: 'Camel Husk', category: 'hostile' },
  { id: 'creaking', label: 'Creaking', category: 'hostile' },
  { id: 'creeper', label: 'Creeper', category: 'hostile' },
  { id: 'drowned', label: 'Drowned', category: 'hostile' },
  { id: 'elder_guardian', label: 'Elder Guardian', category: 'hostile' },
  { id: 'endermite', label: 'Endermite', category: 'hostile' },
  { id: 'evoker', label: 'Evoker', category: 'hostile' },
  { id: 'ghast', label: 'Ghast', category: 'hostile' },
  { id: 'guardian', label: 'Guardian', category: 'hostile' },
  { id: 'hoglin', label: 'Hoglin', category: 'hostile' },
  { id: 'husk', label: 'Husk', category: 'hostile' },
  { id: 'magma_cube', label: 'Magma Cube', category: 'hostile' },
  { id: 'parched', label: 'Parched', category: 'hostile' },
  { id: 'phantom', label: 'Phantom', category: 'hostile' },
  { id: 'piglin_brute', label: 'Piglin Brute', category: 'hostile' },
  { id: 'pillager', label: 'Pillager', category: 'hostile' },
  { id: 'ravager', label: 'Ravager', category: 'hostile' },
  { id: 'shulker', label: 'Shulker', category: 'hostile' },
  { id: 'silverfish', label: 'Silverfish', category: 'hostile' },
  { id: 'skeleton', label: 'Skeleton', category: 'hostile' },
  { id: 'slime', label: 'Slime', category: 'hostile' },
  { id: 'stray', label: 'Stray', category: 'hostile' },
  { id: 'vex', label: 'Vex', category: 'hostile' },
  { id: 'vindicator', label: 'Vindicator', category: 'hostile' },
  { id: 'warden', label: 'Warden', category: 'hostile' },
  { id: 'witch', label: 'Witch', category: 'hostile' },
  { id: 'wither_skeleton', label: 'Wither Skeleton', category: 'hostile' },
  { id: 'zoglin', label: 'Zoglin', category: 'hostile' },
  { id: 'zombie', label: 'Zombie', category: 'hostile' },
  { id: 'zombie_nautilus', label: 'Zombie Nautilus', category: 'hostile' },
  { id: 'zombie_villager', label: 'Zombie Villager', category: 'hostile' },
  // Utility (2)
  { id: 'copper_golem', label: 'Copper Golem', category: 'utility' },
  { id: 'snow_golem', label: 'Snow Golem', category: 'utility' },
  // Bosses (2)
  { id: 'dragon', label: 'Ender Dragon', category: 'boss' },
  { id: 'wither', label: 'Wither', category: 'boss' },
  // Secret / Unused (4)
  { id: 'giant', label: 'Giant (Secret)', category: 'secret' },
  { id: 'illusioner', label: 'Illusioner (Secret)', category: 'secret' },
  { id: 'killer_bunny', label: 'Killer Bunny (Secret)', category: 'secret' },
  { id: 'zombie_horse', label: 'Zombie Horse (Secret)', category: 'secret' },
];

export interface MobEntity {
  id: number;
  type: MobType;
  group: THREE.Group;
  legs: THREE.Group[];
  arms: THREE.Group[];
  wings: THREE.Group[];
  head: THREE.Group;
  tail?: THREE.Group;
  woolParts?: THREE.Object3D[];
  collarMesh?: THREE.Object3D;
  saddleMesh?: THREE.Object3D;
  armorMesh?: THREE.Object3D;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  wanderAngle: number;
  walkPhase: number;
  attackCooldown: number;
  hurtTimer: number;
  callTimer: number;
  fuseTimer: number;
  aggro: boolean;
  tamed?: boolean;
  sheared?: boolean;
  saddled?: boolean;
  armored?: boolean;
  radius: number;
  height: number;
}

export interface DroppedItem {
  mesh: THREE.Mesh;
  itemId: ItemId;
  count: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
}

export interface ProjectileEntity {
  kind: 'arrow' | 'pearl' | 'fireball' | 'bobber' | 'potion' | 'wind_charge' | 'snowball' | 'wither_skull' | 'shulker_bullet' | 'sonic_boom';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fromPlayer: boolean;
  damage: number;
  life: number;
  isTrident?: boolean;
}

export interface PrimedTNT {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vy: number;
  fuse: number;
}

function makePixelTex(base: [number, number, number], variance: number, draw?: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const x = c.getContext('2d')!;
  let s = 4242;
  const rn = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < 256; i++) {
    const k = (rn() - 0.5) * variance;
    x.fillStyle = `rgb(${Math.max(0, Math.min(255, (base[0] + k) | 0))},${Math.max(0, Math.min(255, (base[1] + k) | 0))},${Math.max(0, Math.min(255, (base[2] + k) | 0))})`;
    x.fillRect(i % 16, i >> 4, 1, 1);
  }
  draw?.(x);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pivotPart(mesh: THREE.Object3D, px: number, py: number, pz: number, offsetY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(px, py, pz);
  mesh.position.y = offsetY;
  g.add(mesh);
  return g;
}

export class MobManager {
  readonly mobs: MobEntity[] = [];
  readonly drops: DroppedItem[] = [];
  readonly projectiles: ProjectileEntity[] = [];
  readonly tnts: PrimedTNT[] = [];
  private nextId = 1;
  private scene: THREE.Object3D;
  private mats: Record<string, THREE.Material>;
  private dropGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  private tileTexture: (tileIndex: number) => THREE.CanvasTexture;

  constructor(scene: THREE.Object3D, tileTexture: (tileIndex: number) => THREE.CanvasTexture) {
    this.scene = scene;
    this.tileTexture = tileTexture;

    const lamb = (tex: THREE.CanvasTexture, extra: Partial<THREE.MeshLambertMaterialParameters> = {}) =>
      new THREE.MeshLambertMaterial({ map: tex, ...extra });
    const glow = (tex: THREE.CanvasTexture) =>
      new THREE.MeshBasicMaterial({ map: tex });
    const flat = (color: number) => new THREE.MeshLambertMaterial({ color });

    this.mats = {
      // PIG
      pigSkin: lamb(makePixelTex([235, 162, 166], 14, (x) => {
        x.fillStyle = '#cf7f86';
        x.fillRect(0, 13, 16, 3);
      })),
      pigFace: lamb(
        makePixelTex([235, 162, 166], 12, (x) => {
          // Iconic wide-set white + black Minecraft pig eyes
          x.fillStyle = '#ffffff';
          x.fillRect(1, 5, 2, 2);
          x.fillRect(13, 5, 2, 2);
          x.fillStyle = '#1f1213';
          x.fillRect(1, 5, 1, 2);
          x.fillRect(14, 5, 1, 2);
        })
      ),
      pigSnout: lamb(
        makePixelTex([244, 176, 182], 8, (x) => {
          x.fillStyle = '#753339';
          x.fillRect(2, 5, 3, 5);
          x.fillRect(11, 5, 3, 5);
          x.fillStyle = '#d9848b';
          x.fillRect(0, 13, 16, 3);
        })
      ),
      pigHoof: flat(0x9e595f),

      // SHEEP
      sheepWool: lamb(
        makePixelTex([242, 240, 233], 22, (x) => {
          x.fillStyle = '#d6d2c5';
          x.fillRect(2, 3, 3, 3);
          x.fillRect(10, 9, 4, 3);
          x.fillRect(5, 12, 3, 2);
        })
      ),
      sheepFace: lamb(
        makePixelTex([224, 190, 162], 12, (x) => {
          // Wool fringe along top
          x.fillStyle = '#f2efe6';
          x.fillRect(0, 0, 16, 4);
          // Wide black + white eyes
          x.fillStyle = '#ffffff';
          x.fillRect(1, 5, 3, 2);
          x.fillRect(12, 5, 3, 2);
          x.fillStyle = '#1a1715';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
          // Pink snout patch
          x.fillStyle = '#e5a3a3';
          x.fillRect(5, 10, 6, 4);
        })
      ),
      sheepSkin: lamb(makePixelTex([224, 190, 162], 12)),

      // COW & MOOSHROOM
      cowHide: lamb(
        makePixelTex([72, 50, 36], 16, (x) => {
          x.fillStyle = '#f0ede6';
          x.fillRect(1, 2, 6, 5);
          x.fillRect(9, 8, 5, 6);
          x.fillRect(3, 11, 4, 3);
        })
      ),
      cowBack: lamb(
        makePixelTex([72, 50, 36], 16, (x) => {
          x.fillStyle = '#f0ede6';
          x.fillRect(4, 2, 7, 5);
          x.fillRect(2, 10, 5, 4);
        })
      ),
      cowFace: lamb(
        makePixelTex([72, 50, 36], 14, (x) => {
          x.fillStyle = '#f0ede6';
          x.fillRect(6, 1, 4, 5);
          x.fillStyle = '#ffffff';
          x.fillRect(1, 5, 3, 2);
          x.fillRect(12, 5, 3, 2);
          x.fillStyle = '#141210';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      cowMuzzle: lamb(
        makePixelTex([214, 178, 170], 10, (x) => {
          x.fillStyle = '#3d2520';
          x.fillRect(2, 5, 3, 4);
          x.fillRect(11, 5, 3, 4);
          x.fillStyle = '#b5877e';
          x.fillRect(4, 11, 8, 2);
        })
      ),
      cowHorn: flat(0xdcd6c8),
      cowUdder: flat(0xe89eb3),

      mooshroomHide: lamb(
        makePixelTex([176, 32, 28], 16, (x) => {
          x.fillStyle = '#f2efe6';
          x.fillRect(1, 2, 5, 5);
          x.fillRect(9, 9, 5, 5);
          x.fillRect(4, 11, 3, 3);
        })
      ),
      mooshroomFace: lamb(
        makePixelTex([176, 32, 28], 14, (x) => {
          x.fillStyle = '#f2efe6';
          x.fillRect(6, 1, 4, 4);
          x.fillStyle = '#ffffff';
          x.fillRect(1, 5, 3, 2);
          x.fillRect(12, 5, 3, 2);
          x.fillStyle = '#141210';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      mushStem: flat(0xe5dfd3),
      mushRed: lamb(
        makePixelTex([192, 36, 32], 12, (x) => {
          x.fillStyle = '#f5f2eb';
          x.fillRect(2, 3, 4, 4);
          x.fillRect(10, 8, 4, 4);
        })
      ),

      // CHICKEN
      chickenWhite: lamb(makePixelTex([248, 248, 244], 12)),
      chickenFace: lamb(
        makePixelTex([248, 248, 244], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      chickenSide: lamb(
        makePixelTex([248, 248, 244], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(10, 5, 2, 2);
        })
      ),
      chickenBeak: flat(0xf2ad2e),
      chickenComb: flat(0xd92b27),

      // VILLAGER
      villagerRobe: lamb(
        makePixelTex([112, 74, 44], 14, (x) => {
          x.fillStyle = '#472c18';
          x.fillRect(0, 12, 16, 4);
          x.fillStyle = '#d6c6aa';
          x.fillRect(5, 3, 6, 10);
        })
      ),
      villagerSkin: lamb(makePixelTex([210, 168, 136], 10)),
      villagerFace: lamb(
        makePixelTex([210, 168, 136], 10, (x) => {
          // Iconic unibrow + green eyes
          x.fillStyle = '#4a2e1b';
          x.fillRect(2, 4, 12, 2);
          x.fillStyle = '#ffffff';
          x.fillRect(2, 6, 4, 2);
          x.fillRect(10, 6, 4, 2);
          x.fillStyle = '#227a34';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
          x.fillStyle = '#633d28';
          x.fillRect(5, 13, 6, 1);
        })
      ),

      // WOLF
      wolfFur: lamb(
        makePixelTex([212, 210, 204], 16, (x) => {
          x.fillStyle = '#8b8c90';
          x.fillRect(3, 2, 10, 4);
        })
      ),
      wolfFace: lamb(
        makePixelTex([212, 210, 204], 12, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#141414';
          x.fillRect(3, 5, 2, 2);
          x.fillRect(11, 5, 2, 2);
        })
      ),
      wolfAggroFace: lamb(
        makePixelTex([190, 186, 180], 12, (x) => {
          x.fillStyle = '#dc2626';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#18181b';
          x.fillRect(3, 3, 4, 2);
          x.fillRect(9, 3, 4, 2);
        })
      ),
      wolfNose: flat(0x1f1f24),
      wolfCollar: flat(0xdc2626),

      // FOX
      foxFur: lamb(
        makePixelTex([224, 114, 34], 16, (x) => {
          x.fillStyle = '#b85414';
          x.fillRect(0, 12, 16, 4);
        })
      ),
      foxFace: lamb(
        makePixelTex([224, 114, 34], 12, (x) => {
          // White lower cheeks
          x.fillStyle = '#f8f5ef';
          x.fillRect(0, 10, 5, 6);
          x.fillRect(11, 10, 5, 6);
          x.fillStyle = '#ffffff';
          x.fillRect(2, 6, 3, 2);
          x.fillRect(11, 6, 3, 2);
          x.fillStyle = '#18181b';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),
      foxWhite: flat(0xf8f5ef),
      foxDark: flat(0x1f1b18),

      // BEE
      beeBody: lamb(
        makePixelTex([245, 196, 38], 10, (x) => {
          x.fillStyle = '#29221c';
          x.fillRect(0, 3, 16, 4);
          x.fillRect(0, 10, 16, 4);
        })
      ),
      beeFace: lamb(
        makePixelTex([245, 196, 38], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(1, 5, 4, 5);
          x.fillRect(11, 5, 4, 5);
          x.fillStyle = '#7dd3fc';
          x.fillRect(2, 6, 2, 2);
          x.fillRect(12, 6, 2, 2);
        })
      ),
      beeWing: new THREE.MeshLambertMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),

      // IRON GOLEM
      golemBody: lamb(
        makePixelTex([208, 204, 198], 14, (x) => {
          // Moss vine streaks
          x.fillStyle = '#4e8a38';
          x.fillRect(2, 2, 3, 6);
          x.fillRect(11, 5, 3, 7);
          x.fillStyle = '#8b8882';
          x.fillRect(0, 14, 16, 2);
        })
      ),
      golemFace: lamb(
        makePixelTex([208, 204, 198], 12, (x) => {
          x.fillStyle = '#5c5852';
          x.fillRect(2, 4, 12, 2);
          x.fillStyle = '#dc2626';
          x.fillRect(3, 6, 3, 2);
          x.fillRect(10, 6, 3, 2);
          x.fillStyle = '#4e8a38';
          x.fillRect(1, 0, 4, 4);
        })
      ),

      // ZOMBIE
      zombieHeadTop: lamb(makePixelTex([36, 54, 28], 16)),
      zombieSkin: lamb(makePixelTex([86, 134, 70], 20)),
      zombieFace: lamb(
        makePixelTex([86, 134, 70], 18, (x) => {
          x.fillStyle = '#24361c';
          x.fillRect(0, 0, 16, 3);
          x.fillStyle = '#111a0d';
          x.fillRect(2, 5, 4, 2);
          x.fillRect(10, 5, 4, 2);
          x.fillStyle = '#1c2b16';
          x.fillRect(5, 10, 6, 2);
        })
      ),
      zombieShirt: lamb(
        makePixelTex([46, 114, 122], 18, (x) => {
          x.fillStyle = '#337f88';
          x.fillRect(0, 12, 16, 4);
          x.fillStyle = '#568646';
          x.fillRect(6, 0, 4, 3);
        })
      ),
      zombiePants: lamb(makePixelTex([52, 58, 122], 16)),

      // CREEPER
      creeperSkin: lamb(
        makePixelTex([72, 174, 62], 44, (x) => {
          x.fillStyle = '#2e7d26';
          x.fillRect(2, 2, 3, 3);
          x.fillRect(10, 6, 4, 3);
          x.fillRect(4, 11, 3, 4);
        })
      ),
      creeperFace: lamb(
        makePixelTex([72, 174, 62], 32, (x) => {
          x.fillStyle = '#111610';
          x.fillRect(2, 4, 4, 3);
          x.fillRect(10, 4, 4, 3);
          x.fillRect(6, 7, 4, 3);
          x.fillRect(4, 9, 8, 4);
          x.fillRect(4, 12, 2, 3);
          x.fillRect(10, 12, 2, 3);
        })
      ),

      // SKELETON
      skeletonBone: lamb(makePixelTex([224, 222, 214], 14, (x) => {
        x.fillStyle = '#9e9c94';
        x.fillRect(0, 14, 16, 2);
      })),
      skeletonFace: lamb(
        makePixelTex([224, 222, 214], 12, (x) => {
          x.fillStyle = '#1c1d20';
          x.fillRect(2, 5, 4, 3);
          x.fillRect(10, 5, 4, 3);
          x.fillRect(6, 9, 4, 2);
          x.fillStyle = '#36383d';
          for (let px = 3; px <= 12; px += 2) x.fillRect(px, 12, 1, 2);
        })
      ),

      // SPIDER
      spiderBody: lamb(
        makePixelTex([42, 38, 44], 16, (x) => {
          x.fillStyle = '#242026';
          x.fillRect(0, 6, 16, 2);
          x.fillRect(0, 12, 16, 2);
        })
      ),
      spiderFace: lamb(
        makePixelTex([40, 36, 42], 14, (x) => {
          // 8 glowing red eyes
          x.fillStyle = '#ff2424';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillRect(6, 6, 1, 2);
          x.fillRect(9, 6, 1, 2);
          x.fillRect(3, 9, 2, 1);
          x.fillRect(11, 9, 2, 1);
        })
      ),

      // ENDERMAN
      endermanSkin: lamb(
        makePixelTex([22, 20, 26], 10, (x) => {
          x.fillStyle = '#3b1c4f';
          x.fillRect(3, 4, 2, 2);
          x.fillRect(11, 10, 2, 2);
        })
      ),
      endermanFace: glow(
        makePixelTex([20, 18, 24], 8, (x) => {
          x.fillStyle = '#d946ef';
          x.fillRect(1, 6, 5, 2);
          x.fillRect(10, 6, 5, 2);
          x.fillStyle = '#fdf4ff';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),

      // WITCH
      witchHat: lamb(
        makePixelTex([40, 34, 48], 12, (x) => {
          x.fillStyle = '#22c55e';
          x.fillRect(0, 11, 16, 3);
        })
      ),
      witchRobe: lamb(
        makePixelTex([78, 36, 112], 14, (x) => {
          x.fillStyle = '#22c55e';
          x.fillRect(6, 2, 4, 12);
        })
      ),
      witchFace: lamb(
        makePixelTex([196, 164, 146], 10, (x) => {
          x.fillStyle = '#3b2442';
          x.fillRect(2, 4, 12, 2);
          x.fillStyle = '#ffffff';
          x.fillRect(2, 6, 3, 2);
          x.fillRect(11, 6, 3, 2);
          x.fillStyle = '#9333ea';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),

      // PIGLIN
      piglinSkin: lamb(makePixelTex([224, 152, 134], 14)),
      piglinFace: lamb(
        makePixelTex([224, 152, 134], 12, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#1f1210';
          x.fillRect(3, 5, 1, 2);
          x.fillRect(12, 5, 1, 2);
        })
      ),
      piglinTunic: lamb(
        makePixelTex([108, 44, 34], 14, (x) => {
          x.fillStyle = '#facc15';
          x.fillRect(0, 11, 16, 3);
        })
      ),

      // SLIME / BLAZE / GHAST / DRAGON
      slimeBody: lamb(
        makePixelTex([96, 198, 78], 22, (x) => {
          x.fillStyle = '#162612';
          x.fillRect(2, 4, 3, 3);
          x.fillRect(11, 4, 3, 3);
          x.fillRect(7, 10, 2, 2);
        }),
        { transparent: true, opacity: 0.84 }
      ),
      blazeCore: glow(
        makePixelTex([250, 196, 42], 20, (x) => {
          x.fillStyle = '#5c2008';
          x.fillRect(0, 0, 16, 3);
          x.fillStyle = '#fff59e';
          x.fillRect(2, 5, 4, 2);
          x.fillRect(10, 5, 4, 2);
          x.fillStyle = '#ea580c';
          x.fillRect(3, 6, 2, 1);
          x.fillRect(11, 6, 2, 1);
        })
      ),
      blazeRod: glow(makePixelTex([252, 168, 28], 20)),
      ghastWhite: lamb(makePixelTex([240, 242, 246], 10)),
      ghastFace: lamb(
        makePixelTex([240, 242, 246], 10, (x) => {
          // Tear streaks + closed/squint eyes + red mouth
          x.fillStyle = '#94a3b8';
          x.fillRect(3, 8, 2, 7);
          x.fillRect(11, 8, 2, 7);
          x.fillStyle = '#1c1d22';
          x.fillRect(2, 6, 4, 2);
          x.fillRect(10, 6, 4, 2);
          x.fillStyle = '#991b1b';
          x.fillRect(6, 10, 4, 4);
        })
      ),
      dragonScale: lamb(makePixelTex([28, 26, 36], 14, (x) => {
        x.fillStyle = '#474258';
        x.fillRect(2, 2, 4, 4);
      })),
      dragonFace: glow(
        makePixelTex([26, 24, 34], 12, (x) => {
          x.fillStyle = '#e879f9';
          x.fillRect(2, 5, 4, 2);
          x.fillRect(10, 5, 4, 2);
          x.fillStyle = '#ffffff';
          x.fillRect(3, 5, 2, 2);
          x.fillRect(11, 5, 2, 2);
        })
      ),
      dragonSpine: flat(0x524c66),
      goldMat: flat(0xf7d147),
      woodMat: flat(0x8f6234),
      emeraldMat: flat(0x22c55e),

      // WITHER SKELETON
      witherBone: lamb(makePixelTex([46, 42, 46], 12, (x) => {
        x.fillStyle = '#1f1c1f';
        x.fillRect(0, 13, 16, 3);
      })),
      witherFace: lamb(
        makePixelTex([46, 42, 46], 10, (x) => {
          x.fillStyle = '#161416';
          x.fillRect(2, 5, 4, 3);
          x.fillRect(10, 5, 4, 3);
          x.fillStyle = '#e5e7eb';
          x.fillRect(3, 6, 2, 1);
          x.fillRect(11, 6, 2, 1);
          x.fillStyle = '#2e2a2e';
          for (let px = 3; px <= 12; px += 2) x.fillRect(px, 12, 1, 2);
        })
      ),
      witherSword: flat(0x3a3c42),

      // HOGLIN
      hoglinSkin: lamb(makePixelTex([176, 92, 68], 18, (x) => {
        x.fillStyle = '#7c3322';
        x.fillRect(0, 12, 16, 4);
      })),
      hoglinFace: lamb(
        makePixelTex([176, 92, 68], 14, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#1c1210';
          x.fillRect(3, 5, 1, 2);
          x.fillRect(12, 5, 1, 2);
          x.fillStyle = '#4a2016';
          x.fillRect(5, 10, 6, 4);
        })
      ),
      hoglinMane: flat(0x471f17),

      // MAGMA CUBE
      magmaBody: lamb(
        makePixelTex([42, 22, 20], 18, (x) => {
          x.fillStyle = '#ea580c';
          x.fillRect(2, 4, 3, 3);
          x.fillRect(11, 4, 3, 3);
          x.fillStyle = '#fde047';
          x.fillRect(3, 5, 1, 1);
          x.fillRect(12, 5, 1, 1);
          x.fillStyle = '#9a3412';
          x.fillRect(0, 11, 16, 2);
        })
      ),
      magmaCore: glow(makePixelTex([250, 138, 22], 24)),

      // POLAR BEAR
      polarFur: lamb(makePixelTex([242, 244, 248], 10)),
      polarFace: lamb(
        makePixelTex([242, 244, 248], 8, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
          x.fillStyle = '#334155';
          x.fillRect(6, 10, 4, 3);
        })
      ),

      // RABBIT
      rabbitFur: lamb(makePixelTex([168, 134, 96], 16)),
      rabbitFace: lamb(
        makePixelTex([168, 134, 96], 12, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
          x.fillStyle = '#f472b6';
          x.fillRect(7, 9, 2, 2);
        })
      ),

      // HORSE
      horseCoat: lamb(
        makePixelTex([138, 84, 46], 16, (x) => {
          x.fillStyle = '#5c3318';
          x.fillRect(0, 13, 16, 3);
        })
      ),
      horseFace: lamb(
        makePixelTex([138, 84, 46], 12, (x) => {
          x.fillStyle = '#f8fafc';
          x.fillRect(6, 2, 4, 8);
          x.fillStyle = '#141210';
          x.fillRect(1, 5, 2, 2);
          x.fillRect(13, 5, 2, 2);
        })
      ),
      horseMane: flat(0x2e1b10),

      // PANDA
      pandaWhite: lamb(makePixelTex([246, 246, 242], 10)),
      pandaBlack: flat(0x1b1c20),
      pandaFace: lamb(
        makePixelTex([246, 246, 242], 8, (x) => {
          x.fillStyle = '#1b1c20';
          x.fillRect(2, 4, 4, 4);
          x.fillRect(10, 4, 4, 4);
          x.fillStyle = '#ffffff';
          x.fillRect(3, 5, 2, 2);
          x.fillRect(11, 5, 2, 2);
          x.fillStyle = '#18181b';
          x.fillRect(6, 10, 4, 3);
        })
      ),

      // TURTLE
      turtleShell: lamb(
        makePixelTex([62, 130, 52], 18, (x) => {
          x.fillStyle = '#2d6326';
          x.fillRect(1, 1, 6, 6);
          x.fillRect(9, 9, 6, 6);
        })
      ),
      turtleSkin: lamb(makePixelTex([86, 162, 82], 14)),
      turtleFace: lamb(
        makePixelTex([86, 162, 82], 12, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(1, 5, 3, 2);
          x.fillRect(12, 5, 3, 2);
          x.fillStyle = '#141a14';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),

      // CAT
      catFur: lamb(
        makePixelTex([232, 148, 62], 16, (x) => {
          x.fillStyle = '#c26d21';
          x.fillRect(0, 4, 16, 2);
          x.fillRect(0, 10, 16, 2);
        })
      ),
      catFace: lamb(
        makePixelTex([232, 148, 62], 12, (x) => {
          x.fillStyle = '#22c55e';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 1, 2);
          x.fillRect(12, 5, 1, 2);
          x.fillStyle = '#f472b6';
          x.fillRect(7, 9, 2, 2);
        })
      ),

      // GOAT
      goatFur: lamb(makePixelTex([228, 224, 214], 14)),
      goatFace: lamb(
        makePixelTex([228, 224, 214], 12, (x) => {
          x.fillStyle = '#fde047';
          x.fillRect(1, 5, 3, 2);
          x.fillRect(12, 5, 3, 2);
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      goatHorn: flat(0x47403b),

      // MOUNTS & WOLF ARMOR
      saddleLeather: flat(0x7a421e),
      wolfArmorMat: lamb(
        makePixelTex([196, 150, 96], 12, (x) => {
          x.fillStyle = '#7a4f34';
          x.fillRect(0, 12, 16, 4);
        })
      ),

      // WITHER BOSS
      witherSkin: flat(0x1e1b22),
      witherRib: flat(0x3a3642),
      witherBossFace: glow(
        makePixelTex([28, 25, 32], 8, (x) => {
          x.fillStyle = '#e2e8f0';
          x.fillRect(2, 5, 4, 3);
          x.fillRect(10, 5, 4, 3);
          x.fillRect(4, 11, 8, 2);
        })
      ),

      // WARDEN
      wardenBody: lamb(
        makePixelTex([14, 34, 44], 12, (x) => {
          x.fillStyle = '#22d3ee';
          x.fillRect(3, 5, 10, 2);
          x.fillRect(4, 9, 8, 2);
        })
      ),
      wardenCore: glow(
        makePixelTex([14, 34, 44], 8, (x) => {
          x.fillStyle = '#22d3ee';
          x.fillRect(4, 4, 8, 8);
          x.fillStyle = '#a5f3fc';
          x.fillRect(6, 6, 4, 4);
        })
      ),
      wardenFace: lamb(
        makePixelTex([16, 42, 54], 10, (x) => {
          x.fillStyle = '#d1d5db';
          x.fillRect(4, 9, 8, 3);
        })
      ),
      wardenHorn: flat(0x164e63),

      // CREAKING
      creakingWood: lamb(
        makePixelTex([72, 68, 66], 16, (x) => {
          x.fillStyle = '#3f3d3b';
          x.fillRect(2, 0, 2, 16);
          x.fillRect(10, 0, 2, 16);
        })
      ),
      creakingFace: glow(
        makePixelTex([72, 68, 66], 10, (x) => {
          x.fillStyle = '#fb923c';
          x.fillRect(2, 4, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillRect(6, 9, 3, 2);
        })
      ),

      // SHULKER
      shulkerShell: flat(0x8b4c89),
      shulkerHead: lamb(
        makePixelTex([235, 224, 200], 8, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(3, 6, 3, 2);
          x.fillRect(10, 6, 3, 2);
        })
      ),

      // BREEZE
      breezeBody: flat(0x524c8c),
      breezeWind: new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.68 }),
      breezeFace: glow(
        makePixelTex([82, 76, 140], 10, (x) => {
          x.fillStyle = '#67e8f9';
          x.fillRect(2, 4, 4, 3);
          x.fillRect(10, 4, 4, 3);
          x.fillStyle = '#312e81';
          x.fillRect(1, 2, 14, 2);
        })
      ),

      // DROWNED
      drownedSkin: lamb(
        makePixelTex([62, 134, 128], 16, (x) => {
          x.fillStyle = '#2e6f68';
          x.fillRect(0, 12, 16, 4);
        })
      ),
      drownedFace: glow(
        makePixelTex([62, 134, 128], 12, (x) => {
          x.fillStyle = '#5eead4';
          x.fillRect(2, 5, 4, 2);
          x.fillRect(10, 5, 4, 2);
        })
      ),

      // GUARDIAN
      guardianSkin: flat(0x4b8f8c),
      guardianSpike: flat(0xc27848),
      guardianFace: lamb(
        makePixelTex([75, 143, 140], 10, (x) => {
          x.fillStyle = '#f8fafc';
          x.fillRect(4, 4, 8, 8);
          x.fillStyle = '#dc2626';
          x.fillRect(6, 6, 4, 4);
          x.fillStyle = '#18181b';
          x.fillRect(7, 7, 2, 2);
        })
      ),

      // PHANTOM
      phantomBody: flat(0x3a4a7a),
      phantomFace: glow(
        makePixelTex([58, 74, 122], 10, (x) => {
          x.fillStyle = '#4ade80';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
        })
      ),

      // PILLAGER
      pillagerCoat: flat(0x4a3832),
      pillagerSkin: flat(0x9ea5a0),
      pillagerFace: lamb(
        makePixelTex([158, 165, 160], 10, (x) => {
          x.fillStyle = '#3f2e26';
          x.fillRect(2, 4, 12, 2);
          x.fillStyle = '#ffffff';
          x.fillRect(2, 6, 4, 2);
          x.fillRect(10, 6, 4, 2);
          x.fillStyle = '#18181b';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),

      // ARMADILLO
      armadilloShell: lamb(
        makePixelTex([168, 120, 102], 14, (x) => {
          x.fillStyle = '#855342';
          x.fillRect(0, 4, 16, 2);
          x.fillRect(0, 10, 16, 2);
        })
      ),
      armadilloFace: lamb(
        makePixelTex([176, 134, 118], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),

      // SNOW GOLEM
      snowGolemBody: flat(0xf1f5f9),
      snowGolemFace: lamb(
        makePixelTex([218, 118, 28], 12, (x) => {
          x.fillStyle = '#1f1206';
          x.fillRect(3, 4, 3, 3);
          x.fillRect(10, 4, 3, 3);
          x.fillRect(4, 10, 8, 3);
        })
      ),

      // CAMEL
      camelCoat: lamb(makePixelTex([208, 168, 98], 14)),
      camelFace: lamb(
        makePixelTex([208, 168, 98], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),

      // AXOLOTL
      axolotlBody: flat(0xf4a6c2),
      axolotlGill: flat(0xe11d48),
      axolotlFace: lamb(
        makePixelTex([244, 166, 194], 8, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 6, 2, 2);
          x.fillRect(12, 6, 2, 2);
          x.fillRect(5, 10, 6, 1);
        })
      ),

      // FROG
      frogBody: lamb(makePixelTex([204, 114, 48], 14)),
      frogBelly: flat(0xfce7b2),
      frogFace: lamb(
        makePixelTex([204, 114, 48], 10, (x) => {
          x.fillStyle = '#fef08a';
          x.fillRect(1, 3, 4, 3);
          x.fillRect(11, 3, 4, 3);
          x.fillStyle = '#18181b';
          x.fillRect(2, 4, 2, 2);
          x.fillRect(12, 4, 2, 2);
        })
      ),

      // ALLAY & VEX
      allayBody: glow(makePixelTex([56, 205, 250], 12)),
      allayFace: glow(
        makePixelTex([72, 218, 255], 10, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(3, 5, 3, 5);
          x.fillRect(10, 5, 3, 5);
        })
      ),
      vexBody: lamb(makePixelTex([148, 172, 198], 14)),
      vexFace: lamb(
        makePixelTex([168, 188, 212], 10, (x) => {
          x.fillStyle = '#dc2626';
          x.fillRect(3, 6, 3, 2);
          x.fillRect(10, 6, 3, 2);
        })
      ),

      // BAT
      batBody: lamb(makePixelTex([78, 60, 48], 14)),
      batFace: lamb(
        makePixelTex([78, 60, 48], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
          x.fillStyle = '#ffffff';
          x.fillRect(5, 11, 1, 2);
          x.fillRect(10, 11, 1, 2);
        })
      ),

      // FISH & AQUATIC
      codBody: lamb(makePixelTex([185, 146, 102], 14)),
      codFace: lamb(
        makePixelTex([185, 146, 102], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      salmonBody: lamb(makePixelTex([182, 74, 72], 14)),
      salmonFace: lamb(
        makePixelTex([126, 134, 130], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      tropicalBody: lamb(
        makePixelTex([249, 115, 22], 14, (x) => {
          x.fillStyle = '#f8fafc';
          x.fillRect(5, 0, 3, 16);
          x.fillRect(11, 0, 3, 16);
        })
      ),
      pufferBody: lamb(makePixelTex([238, 194, 58], 14)),
      pufferFace: lamb(
        makePixelTex([238, 194, 58], 10, (x) => {
          x.fillStyle = '#fef08a';
          x.fillRect(0, 10, 16, 6);
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
        })
      ),
      squidBody: lamb(makePixelTex([32, 52, 92], 14)),
      squidFace: lamb(
        makePixelTex([32, 52, 92], 10, (x) => {
          x.fillStyle = '#f8fafc';
          x.fillRect(2, 5, 3, 3);
          x.fillRect(11, 5, 3, 3);
          x.fillStyle = '#0f172a';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),
      glowSquidBody: glow(
        makePixelTex([26, 168, 162], 18, (x) => {
          x.fillStyle = '#67e8f9';
          x.fillRect(3, 3, 3, 3);
          x.fillRect(10, 9, 4, 4);
        })
      ),
      glowSquidFace: glow(
        makePixelTex([26, 168, 162], 12, (x) => {
          x.fillStyle = '#ecfeff';
          x.fillRect(2, 5, 3, 3);
          x.fillRect(11, 5, 3, 3);
          x.fillStyle = '#083344';
          x.fillRect(3, 6, 2, 2);
          x.fillRect(11, 6, 2, 2);
        })
      ),
      tadpoleBody: flat(0x4b3b2c),
      dolphinBody: lamb(makePixelTex([158, 174, 192], 10)),
      dolphinFace: lamb(
        makePixelTex([158, 174, 192], 8, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 6, 2, 2);
          x.fillRect(12, 6, 2, 2);
        })
      ),
      nautilusShell: lamb(
        makePixelTex([218, 186, 146], 12, (x) => {
          x.fillStyle = '#9a3412';
          x.fillRect(0, 3, 16, 2);
          x.fillRect(0, 9, 16, 2);
        })
      ),
      zombieNautilusShell: lamb(makePixelTex([96, 128, 86], 14)),

      // EQUIDS & MOUNTS
      donkeyCoat: lamb(makePixelTex([126, 114, 102], 12)),
      muleCoat: lamb(makePixelTex([92, 62, 46], 12)),
      zombieHorseCoat: lamb(makePixelTex([92, 134, 72], 16)),
      zombieHorseFace: lamb(
        makePixelTex([92, 134, 72], 14, (x) => {
          x.fillStyle = '#09090b';
          x.fillRect(2, 4, 3, 3);
          x.fillRect(11, 4, 3, 3);
        })
      ),

      // OCELOT, PARROT, SNIFFER
      ocelotFur: lamb(
        makePixelTex([234, 182, 76], 14, (x) => {
          x.fillStyle = '#78350f';
          x.fillRect(2, 3, 3, 2);
          x.fillRect(9, 7, 3, 3);
          x.fillRect(4, 12, 3, 2);
        })
      ),
      ocelotFace: lamb(
        makePixelTex([234, 182, 76], 10, (x) => {
          x.fillStyle = '#4ade80';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 1, 2);
          x.fillRect(12, 5, 1, 2);
        })
      ),
      parrotBody: lamb(makePixelTex([220, 38, 38], 12)),
      parrotWing: lamb(makePixelTex([37, 99, 235], 12)),
      parrotFace: lamb(
        makePixelTex([220, 38, 38], 10, (x) => {
          x.fillStyle = '#ffffff';
          x.fillRect(2, 4, 3, 3);
          x.fillRect(11, 4, 3, 3);
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 2, 2);
          x.fillRect(11, 5, 2, 2);
        })
      ),
      snifferRed: lamb(makePixelTex([142, 46, 42], 14)),
      snifferMoss: lamb(makePixelTex([86, 138, 62], 18)),
      snifferFace: lamb(
        makePixelTex([142, 46, 42], 12, (x) => {
          x.fillStyle = '#fde047';
          x.fillRect(4, 7, 8, 5);
          x.fillStyle = '#18181b';
          x.fillRect(2, 4, 2, 2);
          x.fillRect(12, 4, 2, 2);
        })
      ),

      // LLAMAS & WANDERING TRADER & CAMEL HUSK
      llamaCoat: lamb(makePixelTex([224, 206, 178], 14)),
      llamaFace: lamb(
        makePixelTex([224, 206, 178], 10, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
        })
      ),
      traderCarpet: lamb(
        makePixelTex([37, 99, 235], 10, (x) => {
          x.fillStyle = '#facc15';
          x.fillRect(0, 2, 16, 2);
          x.fillRect(0, 12, 16, 2);
        })
      ),
      traderRobe: lamb(
        makePixelTex([30, 64, 175], 12, (x) => {
          x.fillStyle = '#facc15';
          x.fillRect(6, 0, 4, 16);
        })
      ),
      camelHuskCoat: lamb(makePixelTex([138, 126, 92], 16)),

      // HAPPY GHAST, GHASTLING, STRIDER, COPPER GOLEM
      happyGhastBody: lamb(makePixelTex([244, 248, 255], 8)),
      happyGhastFace: lamb(
        makePixelTex([244, 248, 255], 6, (x) => {
          x.fillStyle = '#38bdf8';
          x.fillRect(1, 3, 14, 4);
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 3, 2);
          x.fillRect(10, 5, 3, 2);
          x.fillStyle = '#f472b6';
          x.fillRect(5, 10, 6, 2);
        })
      ),
      striderSkin: lamb(makePixelTex([176, 52, 68], 14)),
      striderFace: lamb(
        makePixelTex([176, 52, 68], 12, (x) => {
          x.fillStyle = '#cbd5e1';
          x.fillRect(2, 5, 3, 3);
          x.fillRect(11, 5, 3, 3);
        })
      ),
      copperBody: lamb(makePixelTex([198, 108, 72], 14)),
      copperFace: lamb(
        makePixelTex([198, 108, 72], 10, (x) => {
          x.fillStyle = '#47d4b4';
          x.fillRect(3, 5, 3, 2);
          x.fillRect(10, 5, 3, 2);
          x.fillStyle = '#7c2d12';
          x.fillRect(6, 8, 4, 4);
        })
      ),

      // CAVE SPIDER & BUGS
      caveSpiderBody: lamb(makePixelTex([22, 62, 68], 14)),
      caveSpiderFace: glow(
        makePixelTex([22, 62, 68], 10, (x) => {
          x.fillStyle = '#ef4444';
          x.fillRect(2, 5, 2, 2);
          x.fillRect(5, 6, 2, 2);
          x.fillRect(9, 6, 2, 2);
          x.fillRect(12, 5, 2, 2);
        })
      ),
      endermiteBody: lamb(makePixelTex([58, 36, 72], 14)),
      silverfishBody: lamb(makePixelTex([142, 148, 156], 16)),

      // ZOMBIFIED PIGLIN, PIGLIN BRUTE, ZOGLIN
      zPiglinSkin: lamb(
        makePixelTex([116, 154, 88], 16, (x) => {
          x.fillStyle = '#f4a2a8';
          x.fillRect(9, 2, 5, 5);
        })
      ),
      zPiglinFace: lamb(
        makePixelTex([116, 154, 88], 14, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#f4f4f5';
          x.fillRect(11, 8, 2, 3);
        })
      ),
      bruteTunic: lamb(makePixelTex([36, 32, 34], 10)),
      zoglinSkin: lamb(makePixelTex([126, 142, 92], 16)),

      // SKELETON & ZOMBIE VARIANTS
      boggedBone: lamb(makePixelTex([108, 126, 92], 16)),
      boggedFace: lamb(
        makePixelTex([108, 126, 92], 14, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 3, 3);
          x.fillRect(10, 5, 3, 3);
          x.fillStyle = '#4d7c0f';
          x.fillRect(2, 0, 5, 3);
        })
      ),
      strayBone: lamb(makePixelTex([116, 152, 166], 14)),
      strayFace: lamb(
        makePixelTex([116, 152, 166], 12, (x) => {
          x.fillStyle = '#e0f2fe';
          x.fillRect(3, 5, 3, 3);
          x.fillRect(10, 5, 3, 3);
        })
      ),
      parchedBone: lamb(makePixelTex([196, 178, 134], 14)),
      huskSkin: lamb(makePixelTex([154, 136, 98], 16)),
      huskFace: lamb(
        makePixelTex([154, 136, 98], 14, (x) => {
          x.fillStyle = '#18181b';
          x.fillRect(3, 5, 3, 2);
          x.fillRect(10, 5, 3, 2);
          x.fillStyle = '#786644';
          x.fillRect(5, 11, 6, 2);
        })
      ),

      // ELDER GUARDIAN & ILLAGERS & RAVAGER & SECRET
      elderSkin: lamb(makePixelTex([196, 194, 182], 12)),
      elderFace: lamb(
        makePixelTex([196, 194, 182], 10, (x) => {
          x.fillStyle = '#1e3a5f';
          x.fillRect(4, 4, 8, 8);
          x.fillStyle = '#38bdf8';
          x.fillRect(6, 6, 4, 4);
        })
      ),
      evokerRobe: lamb(
        makePixelTex([36, 34, 40], 10, (x) => {
          x.fillStyle = '#eab308';
          x.fillRect(0, 12, 16, 2);
        })
      ),
      vindicatorCoat: lamb(makePixelTex([48, 72, 92], 12)),
      illusionerRobe: lamb(makePixelTex([38, 66, 138], 12)),
      ravagerSkin: lamb(makePixelTex([84, 82, 86], 14)),
      ravagerFace: lamb(
        makePixelTex([84, 82, 86], 12, (x) => {
          x.fillStyle = '#4ade80';
          x.fillRect(2, 5, 3, 2);
          x.fillRect(11, 5, 3, 2);
          x.fillStyle = '#d6d3d1';
          x.fillRect(4, 11, 8, 2);
        })
      ),
      killerBunnyFur: lamb(makePixelTex([248, 248, 250], 6)),
      killerBunnyFace: glow(
        makePixelTex([248, 248, 250], 6, (x) => {
          x.fillStyle = '#dc2626';
          x.fillRect(3, 5, 3, 2);
          x.fillRect(10, 5, 3, 2);
          x.fillStyle = '#b91c1c';
          x.fillRect(6, 9, 4, 2);
        })
      ),
    };
  }

  private box6(
    side: THREE.Material,
    top: THREE.Material,
    bottom: THREE.Material,
    front: THREE.Material,
    back: THREE.Material
  ): THREE.Material[] {
    return [side, side, top, bottom, front, back];
  }

  clear() {
    for (const m of this.mobs) this.scene.remove(m.group);
    for (const d of this.drops) {
      this.scene.remove(d.mesh);
      (d.mesh.material as THREE.Material).dispose();
    }
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const t of this.tnts) this.scene.remove(t.mesh);
    this.mobs.length = 0;
    this.drops.length = 0;
    this.projectiles.length = 0;
    this.tnts.length = 0;
  }

  clearMobByType(type: MobType) {
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      if (this.mobs[i].type === type) {
        this.scene.remove(this.mobs[i].group);
        this.mobs.splice(i, 1);
      }
    }
  }

  spawnPrimedTNT(x: number, y: number, z: number, fuse = 2.6) {
    this.spawnTnt(x, y, z, fuse);
  }

  spawnTnt(x: number, y: number, z: number, fuse = 2.6) {
    const mats = [
      new THREE.MeshLambertMaterial({ map: this.tileTexture(62) }),
      new THREE.MeshLambertMaterial({ map: this.tileTexture(62) }),
      new THREE.MeshLambertMaterial({ map: this.tileTexture(61) }),
      new THREE.MeshLambertMaterial({ map: this.tileTexture(61) }),
      new THREE.MeshLambertMaterial({ map: this.tileTexture(62) }),
      new THREE.MeshLambertMaterial({ map: this.tileTexture(62) }),
    ];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.98), mats);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.scene.add(mesh);
    this.tnts.push({ mesh, x: x + 0.5, y: y + 0.5, z: z + 0.5, vy: 2.5, fuse });
    sound.playFuse({ x: x + 0.5, y: y + 0.5, z: z + 0.5, maxDist: 18 });
  }

  spawnDrop(itemId: ItemId, count: number, x: number, y: number, z: number) {
    if (!itemId) return;
    const def = ITEMS[itemId];
    if (!def || !def.tiles) return;

    const tileIdx = def.tiles[1];
    const tex = this.tileTexture(tileIdx);
    const mat = new THREE.MeshLambertMaterial({
      map: tex,
      transparent: !!def.transparent || !def.placeable || !!def.cross,
      alphaTest: 0.35,
    });
    const mesh = new THREE.Mesh(this.dropGeo, mat);
    mesh.position.set(x, y + 0.15, z);
    this.scene.add(mesh);
    this.drops.push({
      mesh,
      itemId,
      count,
      x,
      y: y + 0.15,
      z,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.2,
      vz: (Math.random() - 0.5) * 1.4,
      age: 0,
    });
  }

  spawnArrow(origin: THREE.Vector3, dir: THREE.Vector3, speed: number, fromPlayer: boolean, damage: number, isTrident = false) {
    const g = new THREE.Group();
    if (isTrident) {
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.72), new THREE.MeshLambertMaterial({ color: 0x43d9c8 }));
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), new THREE.MeshLambertMaterial({ color: 0x43d9c8 }));
      fork.position.z = 0.28;
      g.add(shaft, fork);
    } else {
      const glbArrow = createArrowModel(true);
      if (glbArrow) {
        g.add(glbArrow);
      } else {
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.52), new THREE.MeshLambertMaterial({ color: 0x9c7442 }));
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.1), new THREE.MeshLambertMaterial({ color: 0xd1d5db }));
        tip.position.z = 0.28;
        const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.08), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
        fletch.position.z = -0.24;
        g.add(shaft, tip, fletch);
      }
    }
    g.position.copy(origin);
    g.lookAt(origin.clone().add(dir));
    this.scene.add(g);

    this.projectiles.push({
      kind: 'arrow',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * speed,
      vy: dir.y * speed + 1.4,
      vz: dir.z * speed,
      fromPlayer,
      damage,
      life: 4.0,
      isTrident,
    });
  }

  spawnPearl(origin: THREE.Vector3, dir: THREE.Vector3, speed = 18) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0x22c4a1 }));
    g.add(core);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'pearl',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * speed,
      vy: dir.y * speed + 2.5,
      vz: dir.z * speed,
      fromPlayer: true,
      damage: 0,
      life: 4.5,
    });
  }

  spawnEnderPearl(origin: THREE.Vector3, dir: THREE.Vector3) {
    this.spawnPearl(origin, dir, 18);
  }

  spawnFireball(origin: THREE.Vector3, dir: THREE.Vector3, speed: number, damage: number, dragon = false, fromPlayer = false) {
    const g = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.BoxGeometry(dragon ? 0.48 : 0.34, dragon ? 0.48 : 0.34, dragon ? 0.48 : 0.34),
      new THREE.MeshBasicMaterial({ color: dragon ? 0xd946ef : 0xff7b1c })
    );
    const inner = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.2),
      new THREE.MeshBasicMaterial({ color: dragon ? 0xf5d0fe : 0xfff08a })
    );
    g.add(orb, inner);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'fireball',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * speed,
      vy: dir.y * speed,
      vz: dir.z * speed,
      fromPlayer,
      damage,
      life: 3.8,
    });
  }

  spawnPotionProjectile(origin: THREE.Vector3, dir: THREE.Vector3, damage: number) {
    const g = new THREE.Group();
    const flask = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x9333ea })
    );
    g.add(flask);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'potion',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 11,
      vy: dir.y * 11 + 2.0,
      vz: dir.z * 11,
      fromPlayer: false,
      damage,
      life: 3.2,
    });
  }

  spawnBobber(origin: THREE.Vector3, dir: THREE.Vector3) {
    const g = new THREE.Group();
    const bob = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    g.add(bob);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'bobber',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 12,
      vy: dir.y * 12 + 2.2,
      vz: dir.z * 12,
      fromPlayer: true,
      damage: 0,
      life: 3.5,
    });
  }

  spawnWindCharge(origin: THREE.Vector3, dir: THREE.Vector3, fromPlayer: boolean, speed = 18) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.26, 0.26),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 })
    );
    const swirl = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.12, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 })
    );
    g.add(core, swirl);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'wind_charge',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * speed,
      vy: dir.y * speed,
      vz: dir.z * speed,
      fromPlayer,
      damage: fromPlayer ? 2 : 3,
      life: 2.8,
    });
  }

  spawnSnowball(origin: THREE.Vector3, dir: THREE.Vector3, fromPlayer: boolean, speed = 18) {
    const g = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    g.add(ball);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'snowball',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * speed,
      vy: dir.y * speed + 1.5,
      vz: dir.z * speed,
      fromPlayer,
      damage: 0,
      life: 3.0,
    });
  }

  spawnWitherSkull(origin: THREE.Vector3, dir: THREE.Vector3, damage = 7) {
    const g = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0x1e1b22 }));
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.36), new THREE.MeshBasicMaterial({ color: 0x94a3b8 }));
    g.add(skull, eye);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'wither_skull',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 14,
      vy: dir.y * 14,
      vz: dir.z * 14,
      fromPlayer: false,
      damage,
      life: 4.0,
    });
  }

  spawnShulkerBullet(origin: THREE.Vector3, dir: THREE.Vector3, damage = 4) {
    const g = new THREE.Group();
    const bullet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    g.add(bullet);
    g.position.copy(origin);
    this.scene.add(g);
    this.projectiles.push({
      kind: 'shulker_bullet',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 8,
      vy: dir.y * 8,
      vz: dir.z * 8,
      fromPlayer: false,
      damage,
      life: 4.5,
    });
  }

  spawnSonicBoom(origin: THREE.Vector3, dir: THREE.Vector3, damage = 9) {
    const g = new THREE.Group();
    const wave = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
    );
    g.add(wave);
    g.position.copy(origin);
    g.lookAt(origin.clone().add(dir));
    this.scene.add(g);
    this.projectiles.push({
      kind: 'sonic_boom',
      mesh: g,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * 24,
      vy: dir.y * 24,
      vz: dir.z * 24,
      fromPlayer: false,
      damage,
      life: 1.6,
    });
  }

  spawnMob(type: MobType, x: number, y: number, z: number): MobEntity {
    const group = new THREE.Group();
    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    let head = new THREE.Group();
    let tail: THREE.Group | undefined;
    const woolParts: THREE.Object3D[] = [];
    let collarMesh: THREE.Object3D | undefined;
    let saddleMesh: THREE.Object3D | undefined;
    let armorMesh: THREE.Object3D | undefined;

    let hp = 10;
    let radius = 0.45;
    let height = 1.2;

    const addQuadrupedLegs = (mat: THREE.Material, lx: number, lzF: number, lzB: number, h: number, w = 0.2, extraFootMat?: THREE.Material) => {
      for (const [px, pz] of [[-lx, lzF], [lx, lzF], [-lx, lzB], [lx, lzB]]) {
        const g = new THREE.Group();
        g.position.set(px, h, pz);
        const legMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
        legMesh.position.y = -h / 2;
        g.add(legMesh);
        if (extraFootMat) {
          const hoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, h * 0.22, w + 0.01), extraFootMat);
          hoof.position.y = -h + h * 0.11;
          g.add(hoof);
        }
        legs.push(g);
        group.add(g);
      }
    };

    if (type === 'pig') {
      hp = 10;
      radius = 0.48;
      height = 0.95;
      addQuadrupedLegs(this.mats.pigSkin, 0.18, 0.28, -0.28, 0.34, 0.2, this.mats.pigHoof);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.86), this.mats.pigSkin);
      body.position.set(0, 0.56, 0);
      group.add(body);

      // Curly pink tail on back
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), this.mats.pigHoof);
      tail = pivotPart(tailMesh, 0, 0.68, -0.46, 0);
      group.add(tail);

      head.position.set(0, 0.68, 0.52);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.48, 0.5),
        this.box6(this.mats.pigSkin, this.mats.pigSkin, this.mats.pigSkin, this.mats.pigFace, this.mats.pigSkin)
      );
      const snout = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.12),
        this.box6(this.mats.pigSkin, this.mats.pigSkin, this.mats.pigSkin, this.mats.pigSnout, this.mats.pigSkin)
      );
      snout.position.set(0, -0.08, 0.29);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.14), this.mats.pigHoof);
      earL.position.set(-0.26, 0.18, 0.04);
      earL.rotation.z = 0.35;
      const earR = earL.clone();
      earR.position.x = 0.26;
      earR.rotation.z = -0.35;
      head.add(hBox, snout, earL, earR);
      group.add(head);
    } else if (type === 'sheep') {
      hp = 8;
      radius = 0.52;
      height = 1.25;
      addQuadrupedLegs(this.mats.sheepSkin, 0.19, 0.3, -0.3, 0.48, 0.18);
      // Wool cuffs at upper hips
      for (const [cx, cz] of [[-0.19, 0.3], [0.19, 0.3], [-0.19, -0.3], [0.19, -0.3]]) {
        const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), this.mats.sheepWool);
        cuff.position.set(cx, 0.46, cz);
        woolParts.push(cuff);
        group.add(cuff);
      }
      const shavedBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.78), this.mats.sheepSkin);
      shavedBody.position.set(0, 0.72, 0);
      group.add(shavedBody);
      const coat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.92), this.mats.sheepWool);
      coat.position.set(0, 0.74, 0);
      woolParts.push(coat);
      group.add(coat);

      const tailPuff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.16), this.mats.sheepWool);
      tail = pivotPart(tailPuff, 0, 0.82, -0.5, 0);
      woolParts.push(tailPuff);
      group.add(tail);

      head.position.set(0, 0.98, 0.56);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.4, 0.46),
        this.box6(this.mats.sheepSkin, this.mats.sheepWool, this.mats.sheepSkin, this.mats.sheepFace, this.mats.sheepWool)
      );
      const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.48), this.mats.sheepWool);
      woolCap.position.set(0, 0.16, -0.02);
      woolParts.push(woolCap);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), this.mats.sheepSkin);
      earL.position.set(-0.24, 0.02, 0);
      earL.rotation.z = 0.4;
      const earR = earL.clone();
      earR.position.x = 0.24;
      earR.rotation.z = -0.4;
      head.add(hBox, woolCap, earL, earR);
      group.add(head);
    } else if (type === 'cow' || type === 'mooshroom') {
      hp = 10;
      radius = 0.58;
      height = 1.42;
      const hide = type === 'mooshroom' ? this.mats.mooshroomHide : this.mats.cowHide;
      const backHide = type === 'mooshroom' ? this.mats.mooshroomHide : this.mats.cowBack;
      const face = type === 'mooshroom' ? this.mats.mooshroomFace : this.mats.cowFace;
      addQuadrupedLegs(hide, 0.21, 0.34, -0.34, 0.52, 0.2, this.mats.wolfNose);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.62, 0.98),
        this.box6(hide, backHide, hide, hide, hide)
      );
      body.position.set(0, 0.84, 0);
      group.add(body);

      const udder = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.3), this.mats.cowUdder);
      udder.position.set(0, 0.48, -0.22);
      group.add(udder);

      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), hide);
      tail = pivotPart(tailBar, 0, 0.98, -0.52, -0.16);
      group.add(tail);

      if (type === 'mooshroom') {
        for (const [mx, my, mz] of [[-0.14, 1.24, 0.18], [0.16, 1.24, -0.22]]) {
          const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), this.mats.mushStem);
          stem.position.set(mx, my - 0.04, mz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), this.mats.mushRed);
          cap.position.set(mx, my + 0.06, mz);
          group.add(stem, cap);
        }
      }

      head.position.set(0, 1.06, 0.6);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.5, 0.46),
        this.box6(hide, hide, hide, face, hide)
      );
      const muzzle = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.2, 0.1),
        this.box6(this.mats.cowMuzzle, this.mats.cowMuzzle, this.mats.cowMuzzle, this.mats.cowMuzzle, this.mats.cowMuzzle)
      );
      muzzle.position.set(0, -0.12, 0.25);
      const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.08), this.mats.cowHorn);
      hornL.position.set(-0.26, 0.28, 0.04);
      const hornR = hornL.clone();
      hornR.position.x = 0.26;
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), hide);
      earL.position.set(-0.31, 0.12, 0);
      const earR = earL.clone();
      earR.position.x = 0.31;
      head.add(hBox, muzzle, hornL, hornR, earL, earR);
      if (type === 'mooshroom') {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.07), this.mats.mushStem);
        stem.position.set(0.06, 0.3, 0);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.22), this.mats.mushRed);
        cap.position.set(0.06, 0.38, 0);
        head.add(stem, cap);
      }
      group.add(head);
    } else if (type === 'chicken') {
      hp = 4;
      radius = 0.34;
      height = 0.85;
      for (const px of [-0.11, 0.11]) {
        const g = new THREE.Group();
        g.position.set(px, 0.26, 0);
        const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), this.mats.chickenBeak);
        legMesh.position.y = -0.13;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.14), this.mats.chickenBeak);
        foot.position.set(0, -0.25, 0.03);
        g.add(legMesh, foot);
        legs.push(g);
        group.add(g);
      }
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.5), this.mats.chickenWhite);
      body.position.set(0, 0.42, 0);
      group.add(body);

      const tailFeathers = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.14), this.mats.chickenWhite);
      tail = pivotPart(tailFeathers, 0, 0.5, -0.28, 0);
      tail.rotation.x = 0.35;
      group.add(tail);

      const wingL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.38), this.mats.chickenWhite), -0.22, 0.52, 0, -0.12);
      const wingR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.38), this.mats.chickenWhite), 0.22, 0.52, 0, -0.12);
      wings.push(wingL, wingR);
      group.add(wingL, wingR);

      head.position.set(0, 0.68, 0.22);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.32, 0.26),
        this.box6(this.mats.chickenSide, this.mats.chickenWhite, this.mats.chickenWhite, this.mats.chickenFace, this.mats.chickenWhite)
      );
      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.16), this.mats.chickenBeak);
      beak.position.set(0, -0.02, 0.18);
      const wattle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.1), this.mats.chickenComb);
      wattle.position.set(0, -0.13, 0.15);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.18), this.mats.chickenComb);
      comb.position.set(0, 0.2, 0.02);
      head.add(hBox, beak, wattle, comb);
      group.add(head);
    } else if (type === 'villager') {
      hp = 20;
      radius = 0.45;
      height = 1.95;
      const vRig = createVillagerModel();
      if (vRig) {
        legs.push(...vRig.legs);
        head = vRig.head;
        group.add(vRig.group);
      } else {
        for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), this.mats.villagerRobe), px, 0.68, 0, -0.34));
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.34), this.mats.villagerRobe);
        torso.position.y = 1.04;
        // Iconic crossed Villager arms!
        const crossArms = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.24), this.mats.villagerRobe);
        crossArms.position.set(0, 1.12, 0.18);
        head.position.set(0, 1.74, 0);
        const hBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.62, 0.48),
          this.box6(this.mats.villagerSkin, this.mats.villagerSkin, this.mats.villagerSkin, this.mats.villagerFace, this.mats.villagerSkin)
        );
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), this.mats.villagerSkin);
        nose.position.set(0, -0.14, 0.28);
        head.add(hBox, nose);
        group.add(...legs, torso, crossArms, head);
      }
    } else if (type === 'wolf') {
      hp = 10;
      radius = 0.42;
      height = 0.92;
      addQuadrupedLegs(this.mats.wolfFur, 0.15, 0.28, -0.28, 0.38, 0.14, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.78), this.mats.wolfFur);
      body.position.set(0, 0.56, 0);
      const ruff = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.24), this.mats.wolfFur);
      ruff.position.set(0, 0.58, 0.28);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.1, 0.25), this.mats.wolfCollar);
      collar.position.set(0, 0.58, 0.28);
      collar.visible = false;
      collarMesh = collar;

      const wArmor = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.42, 0.72), this.mats.wolfArmorMat);
      wArmor.position.set(0, 0.57, -0.02);
      wArmor.visible = false;
      armorMesh = wArmor;

      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.44), this.mats.wolfFur);
      tail = pivotPart(tailMesh, 0, 0.62, -0.44, 0);
      tail.rotation.x = 0.55;

      head.position.set(0, 0.68, 0.5);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.38, 0.42),
        this.box6(this.mats.wolfFur, this.mats.wolfFur, this.mats.wolfFur, this.mats.wolfFace, this.mats.wolfFur)
      );
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.22), this.mats.wolfFur);
      snout.position.set(0, -0.09, 0.26);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), this.mats.wolfNose);
      nose.position.set(0, -0.04, 0.37);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), this.mats.wolfFur);
      earL.position.set(-0.14, 0.24, -0.04);
      const earR = earL.clone();
      earR.position.x = 0.14;
      head.add(hBox, snout, nose, earL, earR);
      group.add(body, ruff, collar, wArmor, tail, head);
    } else if (type === 'fox') {
      hp = 10;
      radius = 0.38;
      height = 0.72;
      addQuadrupedLegs(this.mats.foxFur, 0.14, 0.24, -0.24, 0.26, 0.11, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.66), this.mats.foxFur);
      body.position.set(0, 0.42, 0);
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.16), this.mats.foxWhite);
      chest.position.set(0, 0.4, 0.28);

      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0.44, -0.35);
      const tailMain = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.36), this.mats.foxFur);
      tailMain.position.z = -0.18;
      const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.15), this.mats.foxWhite);
      tailTip.position.z = -0.43;
      tailGroup.add(tailMain, tailTip);
      tailGroup.rotation.x = 0.2;
      tail = tailGroup;

      head.position.set(0, 0.48, 0.44);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.32, 0.36),
        this.box6(this.mats.foxFur, this.mats.foxFur, this.mats.foxWhite, this.mats.foxFace, this.mats.foxFur)
      );
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), this.mats.foxFur);
      snout.position.set(0, -0.07, 0.24);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), this.mats.foxDark);
      nose.position.set(0, -0.04, 0.35);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.07), this.mats.foxDark);
      earL.position.set(-0.14, 0.22, -0.04);
      const earR = earL.clone();
      earR.position.x = 0.14;
      head.add(hBox, snout, nose, earL, earR);
      group.add(body, chest, tailGroup, head);
    } else if (type === 'bee') {
      hp = 10;
      radius = 0.38;
      height = 0.85;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.44, 0.58),
        this.box6(this.mats.beeBody, this.mats.beeBody, this.mats.beeBody, this.mats.beeFace, this.mats.beeBody)
      );
      body.position.y = 0.32;
      const antL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), this.mats.foxDark);
      antL.position.set(-0.1, 0.46, 0.34);
      antL.rotation.x = -0.3;
      const antR = antL.clone();
      antR.position.x = 0.1;
      const stinger = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.12), this.mats.foxDark);
      stinger.position.set(0, 0.3, -0.34);

      const wingL = pivotPart(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), this.mats.beeWing), -0.14, 0.56, 0, 0);
      wingL.rotation.x = Math.PI / 2;
      wingL.position.x = -0.26;
      const wingR = pivotPart(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), this.mats.beeWing), 0.14, 0.56, 0, 0);
      wingR.rotation.x = Math.PI / 2;
      wingR.position.x = 0.26;
      wings.push(wingL, wingR);
      group.add(body, antL, antR, stinger, wingL, wingR);
    } else if (type === 'iron_golem') {
      hp = 60;
      radius = 0.78;
      height = 2.7;
      for (const px of [-0.28, 0.28]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.36), this.mats.golemBody), px, 1.0, 0, -0.5));
      const chest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.72, 0.56), this.mats.golemBody);
      chest.position.y = 1.72;
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.38), this.mats.golemBody);
      waist.position.y = 1.18;
      for (const px of [-0.7, 0.7]) {
        const arm = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.48, 0.3), this.mats.golemBody), px, 1.98, 0, -0.74);
        arms.push(arm);
        group.add(arm);
      }
      head.position.set(0, 2.34, 0.12);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.58, 0.48),
        this.box6(this.mats.golemBody, this.mats.golemBody, this.mats.golemBody, this.mats.golemFace, this.mats.golemBody)
      );
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), this.mats.golemBody);
      nose.position.set(0, -0.14, 0.28);
      head.add(hBox, nose);
      group.add(...legs, chest, waist, head);
    } else if (type === 'slime') {
      hp = 12;
      radius = 0.56;
      height = 0.96;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), this.mats.slimeBody);
      cube.position.y = 0.46;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), new THREE.MeshLambertMaterial({ color: 0x3b8c2a }));
      core.position.y = 0.46;
      group.add(core, cube);
    } else if (type === 'zombie') {
      hp = 20;
      radius = 0.42;
      height = 1.92;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), this.mats.zombiePants), px, 0.72, 0, -0.36));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), this.mats.zombieShirt);
      torso.position.y = 1.08;
      for (const px of [-0.36, 0.36]) arms.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), this.mats.zombieSkin), px, 1.38, 0, -0.28));
      head.position.set(0, 1.68, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.48, 0.48),
          this.box6(this.mats.zombieSkin, this.mats.zombieHeadTop, this.mats.zombieSkin, this.mats.zombieFace, this.mats.zombieHeadTop)
        )
      );
      group.add(...legs, torso, ...arms, head);
    } else if (type === 'piglin') {
      hp = 18;
      radius = 0.42;
      height = 1.9;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), this.mats.piglinTunic), px, 0.7, 0, -0.35));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), this.mats.piglinTunic);
      torso.position.y = 1.06;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), this.mats.piglinSkin), -0.36, 1.36, 0, -0.28);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), this.mats.piglinSkin), 0.36, 1.36, 0, -0.28);
      // Golden sword in right hand
      const gSword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.08), this.mats.goldMat);
      gSword.position.set(0, -0.62, 0.24);
      gSword.rotation.x = 0.75;
      armR.add(gSword);
      arms.push(armL, armR);

      head.position.set(0, 1.68, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.48, 0.5),
        this.box6(this.mats.piglinSkin, this.mats.piglinSkin, this.mats.piglinSkin, this.mats.piglinFace, this.mats.piglinSkin)
      );
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.1), this.mats.pigSnout);
      snout.position.set(0, -0.08, 0.28);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.2), this.mats.piglinSkin);
      earL.position.set(-0.29, 0.04, 0);
      earL.rotation.z = 0.4;
      const earR = earL.clone();
      earR.position.x = 0.29;
      earR.rotation.z = -0.4;
      head.add(hBox, snout, earL, earR);
      group.add(...legs, torso, ...arms, head);
    } else if (type === 'witch') {
      hp = 26;
      radius = 0.45;
      height = 2.15;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), this.mats.witchRobe), px, 0.68, 0, -0.34));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.34), this.mats.witchRobe);
      torso.position.y = 1.04;
      const crossArms = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.24), this.mats.witchRobe);
      crossArms.position.set(0, 1.12, 0.18);
      head.position.set(0, 1.72, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.58, 0.46),
        this.box6(this.mats.villagerSkin, this.mats.villagerSkin, this.mats.villagerSkin, this.mats.witchFace, this.mats.villagerSkin)
      );
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), this.mats.villagerSkin);
      nose.position.set(0, -0.14, 0.26);
      // Iconic Witch Hat!
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.68), this.mats.witchHat);
      brim.position.set(0, 0.3, 0);
      const cone1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.44), this.mats.witchHat);
      cone1.position.set(0, 0.45, -0.02);
      const cone2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), this.mats.witchHat);
      cone2.position.set(0, 0.66, -0.08);
      cone2.rotation.x = -0.25;
      head.add(hBox, nose, brim, cone1, cone2);
      group.add(...legs, torso, crossArms, head);
    } else if (type === 'creeper') {
      hp = 20;
      radius = 0.42;
      height = 1.75;
      for (const [px, pz] of [[-0.15, 0.18], [0.15, 0.18], [-0.15, -0.18], [0.15, -0.18]]) {
        legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), this.mats.creeperSkin), px, 0.42, pz, -0.21));
      }
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.28), this.mats.creeperSkin);
      torso.position.y = 0.82;
      head.position.set(0, 1.46, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.48, 0.48),
          this.box6(this.mats.creeperSkin, this.mats.creeperSkin, this.mats.creeperSkin, this.mats.creeperFace, this.mats.creeperSkin)
        )
      );
      group.add(...legs, torso, head);
    } else if (type === 'skeleton') {
      hp = 18;
      radius = 0.42;
      height = 1.92;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.13), this.mats.skeletonBone), px, 0.74, 0, -0.37));
      // Authentic Spine + Pelvis + Open Ribcage!
      const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), this.mats.skeletonBone);
      pelvis.position.y = 0.76;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), this.mats.skeletonBone);
      spine.position.set(0, 1.12, -0.05);
      group.add(pelvis, spine);
      for (const ry of [0.96, 1.14, 1.32]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.24), this.mats.skeletonBone);
        rib.position.y = ry;
        group.add(rib);
      }
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), this.mats.skeletonBone), -0.32, 1.38, 0, -0.28);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), this.mats.skeletonBone), 0.32, 1.38, 0, -0.28);
      // 3D Held Bow
      const bowCurve = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.14), this.mats.woodMat);
      bowCurve.position.set(0, -0.58, 0.22);
      armR.add(bowCurve);
      arms.push(armL, armR);

      head.position.set(0, 1.68, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.46, 0.46),
          this.box6(this.mats.skeletonBone, this.mats.skeletonBone, this.mats.skeletonBone, this.mats.skeletonFace, this.mats.skeletonBone)
        )
      );
      group.add(...legs, ...arms, head);
    } else if (type === 'spider') {
      hp = 16;
      radius = 0.75;
      height = 0.85;
      const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.48, 0.74), this.mats.spiderBody);
      abdomen.position.set(0, 0.42, -0.4);
      const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.36), this.mats.spiderBody);
      thorax.position.set(0, 0.34, 0.08);
      head.position.set(0, 0.36, 0.42);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.36, 0.4),
        this.box6(this.mats.spiderBody, this.mats.spiderBody, this.mats.spiderBody, this.mats.spiderFace, this.mats.spiderBody)
      );
      const fangL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), this.mats.foxDark);
      fangL.position.set(-0.1, -0.14, 0.22);
      const fangR = fangL.clone();
      fangR.position.x = 0.1;
      head.add(hBox, fangL, fangR);
      group.add(abdomen, thorax, head);
      for (let side = -1; side <= 1; side += 2) {
        for (let l = 0; l < 4; l++) {
          const g = new THREE.Group();
          g.position.set(side * 0.24, 0.34, 0.22 - l * 0.2);
          const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), this.mats.spiderBody);
          legMesh.position.set(side * 0.34, -0.1, 0);
          legMesh.rotation.z = side * -0.42;
          g.add(legMesh);
          legs.push(g);
          group.add(g);
        }
      }
    } else if (type === 'enderman') {
      hp = 36;
      radius = 0.44;
      height = 2.75;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 0.14), this.mats.endermanSkin), px, 1.38, 0, -0.69));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.24), this.mats.endermanSkin);
      torso.position.y = 1.74;
      for (const px of [-0.32, 0.32]) arms.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.34, 0.12), this.mats.endermanSkin), px, 2.04, 0, -0.66));
      head.position.set(0, 2.38, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.46, 0.46),
          this.box6(this.mats.endermanSkin, this.mats.endermanSkin, this.mats.endermanSkin, this.mats.endermanFace, this.mats.endermanSkin)
        )
      );
      group.add(...legs, torso, ...arms, head);
    } else if (type === 'blaze') {
      hp = 20;
      radius = 0.55;
      height = 1.75;
      const coreShaft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 0.18), this.mats.blazeRod);
      coreShaft.position.y = 0.92;
      group.add(coreShaft);
      head.position.set(0, 1.48, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.46, 0.46),
          this.box6(this.mats.blazeCore, this.mats.blazeRod, this.mats.blazeRod, this.mats.blazeCore, this.mats.blazeRod)
        )
      );
      group.add(head);
      for (let i = 0; i < 8; i++) {
        const rod = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), this.mats.blazeRod), 0, 0.95, 0, 0);
        arms.push(rod);
        group.add(rod);
      }
    } else if (type === 'ghast') {
      hp = 24;
      radius = 1.25;
      height = 2.6;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.1, 2.1),
        this.box6(this.mats.ghastWhite, this.mats.ghastWhite, this.mats.ghastWhite, this.mats.ghastFace, this.mats.ghastWhite)
      );
      body.position.y = 1.6;
      group.add(body);
      for (let tx = -1; tx <= 1; tx++) {
        for (let tz = -1; tz <= 1; tz++) {
          const tent = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.22), this.mats.ghastWhite), tx * 0.65, 0.58, tz * 0.65, -0.46);
          legs.push(tent);
          group.add(tent);
        }
      }
    } else if (type === 'dragon') {
      hp = 140;
      radius = 2.0;
      height = 2.5;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 2.9), this.mats.dragonScale);
      group.add(body);
      for (let s = -1; s <= 1; s++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.3), this.mats.dragonSpine);
        sp.position.set(0, 0.68, s * 0.85);
        group.add(sp);
      }
      // Segmented dragon tail
      for (let t = 1; t <= 4; t++) {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.55 - t * 0.08, 0.48 - t * 0.06, 0.68), this.mats.dragonScale);
        seg.position.set(0, 0.1, -1.45 - t * 0.62);
        const tsp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.24), this.mats.dragonSpine);
        tsp.position.set(0, 0.34, -1.45 - t * 0.62);
        group.add(seg, tsp);
      }

      head.position.set(0, 0.4, 1.85);
      const skull = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.82, 1.05),
        this.box6(this.mats.dragonScale, this.mats.dragonScale, this.mats.dragonScale, this.mats.dragonFace, this.mats.dragonScale)
      );
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.65), this.mats.dragonScale);
      snout.position.set(0, -0.14, 0.72);
      const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.44), this.mats.dragonSpine);
      hornL.position.set(-0.32, 0.5, -0.2);
      const hornR = hornL.clone();
      hornR.position.x = 0.32;
      head.add(skull, snout, hornL, hornR);
      group.add(head);

      for (const side of [-1, 1]) {
        const wg = new THREE.Group();
        wg.position.set(side * 0.7, 0.3, 0.2);
        const wingMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.5), this.mats.dragonScale);
        wingMesh.position.x = side * 1.4;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 0.16), this.mats.dragonSpine);
        rib.position.set(side * 1.4, 0.04, 0.68);
        wg.add(wingMesh, rib);
        wings.push(wg);
        group.add(wg);
      }
    } else if (type === 'wither_skeleton') {
      hp = 24;
      radius = 0.45;
      height = 2.25;
      for (const px of [-0.15, 0.15]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), this.mats.witherBone), px, 0.88, 0, -0.44));
      const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), this.mats.witherBone);
      pelvis.position.y = 0.9;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.14), this.mats.witherBone);
      spine.position.set(0, 1.32, -0.05);
      group.add(pelvis, spine);
      for (const ry of [1.14, 1.34, 1.54]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.26), this.mats.witherBone);
        rib.position.y = ry;
        group.add(rib);
      }
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.78, 0.13), this.mats.witherBone), -0.34, 1.62, 0, -0.34);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.78, 0.13), this.mats.witherBone), 0.34, 1.62, 0, -0.34);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.1), this.mats.witherSword);
      blade.position.set(0, -0.72, 0.26);
      blade.rotation.x = 0.85;
      armR.add(blade);
      arms.push(armL, armR);
      head.position.set(0, 1.96, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.5, 0.5),
          this.box6(this.mats.witherBone, this.mats.witherBone, this.mats.witherBone, this.mats.witherFace, this.mats.witherBone)
        )
      );
      group.add(...legs, ...arms, head);
    } else if (type === 'hoglin') {
      hp = 30;
      radius = 0.72;
      height = 1.45;
      addQuadrupedLegs(this.mats.hoglinSkin, 0.28, 0.4, -0.38, 0.45, 0.24, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 1.15), this.mats.hoglinSkin);
      body.position.set(0, 0.82, 0);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.96), this.mats.hoglinMane);
      mane.position.set(0, 1.24, 0.06);
      head.position.set(0, 0.92, 0.72);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.48, 0.54),
        this.box6(this.mats.hoglinSkin, this.mats.hoglinMane, this.mats.hoglinSkin, this.mats.hoglinFace, this.mats.hoglinSkin)
      );
      const tuskL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), this.mats.cowHorn);
      tuskL.position.set(-0.28, -0.02, 0.3);
      tuskL.rotation.x = 0.25;
      const tuskR = tuskL.clone();
      tuskR.position.x = 0.28;
      head.add(hBox, tuskL, tuskR);
      group.add(body, mane, head);
    } else if (type === 'magma_cube') {
      hp = 16;
      radius = 0.54;
      height = 0.96;
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), this.mats.magmaCore);
      core.position.y = 0.46;
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), this.mats.magmaBody);
      shell.position.y = 0.46;
      group.add(core, shell);
    } else if (type === 'polar_bear') {
      hp = 30;
      radius = 0.68;
      height = 1.42;
      addQuadrupedLegs(this.mats.polarFur, 0.25, 0.4, -0.38, 0.48, 0.24);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.66, 1.12), this.mats.polarFur);
      body.position.set(0, 0.82, 0);
      head.position.set(0, 0.96, 0.68);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.52, 0.48),
        this.box6(this.mats.polarFur, this.mats.polarFur, this.mats.polarFur, this.mats.polarFace, this.mats.polarFur)
      );
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.18), this.mats.polarFur);
      snout.position.set(0, -0.1, 0.3);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), this.mats.polarFur);
      earL.position.set(-0.22, 0.28, -0.06);
      const earR = earL.clone();
      earR.position.x = 0.22;
      head.add(hBox, snout, earL, earR);
      group.add(body, head);
    } else if (type === 'rabbit') {
      hp = 4;
      radius = 0.28;
      height = 0.62;
      addQuadrupedLegs(this.mats.rabbitFur, 0.11, 0.16, -0.16, 0.16, 0.08);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.42), this.mats.rabbitFur);
      body.position.set(0, 0.26, 0);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), this.mats.polarFur);
      tail = pivotPart(tailMesh, 0, 0.28, -0.24, 0);
      head.position.set(0, 0.4, 0.24);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.24),
        this.box6(this.mats.rabbitFur, this.mats.rabbitFur, this.mats.rabbitFur, this.mats.rabbitFace, this.mats.rabbitFur)
      );
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.05), this.mats.rabbitFur);
      earL.position.set(-0.07, 0.2, -0.02);
      const earR = earL.clone();
      earR.position.x = 0.07;
      head.add(hBox, earL, earR);
      group.add(body, tail, head);
    } else if (type === 'horse') {
      hp = 24;
      radius = 0.62;
      height = 1.65;
      addQuadrupedLegs(this.mats.horseCoat, 0.22, 0.42, -0.42, 0.68, 0.18, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 1.12), this.mats.horseCoat);
      body.position.set(0, 0.98, 0);
      const hSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.46), this.mats.saddleLeather);
      hSaddle.position.set(0, 1.24, -0.02);
      hSaddle.visible = false;
      saddleMesh = hSaddle;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.3), this.mats.horseCoat);
      neck.position.set(0, 1.32, 0.46);
      neck.rotation.x = 0.25;
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), this.mats.horseMane);
      tail = pivotPart(tailMesh, 0, 1.14, -0.58, -0.24);
      tail.rotation.x = -0.2;
      head.position.set(0, 1.56, 0.62);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.34, 0.44),
        this.box6(this.mats.horseCoat, this.mats.horseMane, this.mats.horseCoat, this.mats.horseFace, this.mats.horseCoat)
      );
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.22), this.mats.horseCoat);
      muzzle.position.set(0, -0.06, 0.3);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.06), this.mats.horseCoat);
      earL.position.set(-0.11, 0.22, -0.1);
      const earR = earL.clone();
      earR.position.x = 0.11;
      head.add(hBox, muzzle, earL, earR);
      group.add(body, hSaddle, neck, tail, head);
    } else if (type === 'panda') {
      hp = 20;
      radius = 0.62;
      height = 1.25;
      addQuadrupedLegs(this.mats.pandaBlack, 0.24, 0.34, -0.34, 0.4, 0.24);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.96), this.mats.pandaWhite);
      body.position.set(0, 0.68, 0);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.6, 0.26), this.mats.pandaBlack);
      band.position.set(0, 0.68, 0.26);
      head.position.set(0, 0.86, 0.6);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.54, 0.5),
        this.box6(this.mats.pandaWhite, this.mats.pandaWhite, this.mats.pandaWhite, this.mats.pandaFace, this.mats.pandaWhite)
      );
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), this.mats.pandaBlack);
      earL.position.set(-0.26, 0.28, -0.05);
      const earR = earL.clone();
      earR.position.x = 0.26;
      head.add(hBox, earL, earR);
      group.add(body, band, head);
    } else if (type === 'turtle') {
      hp = 22;
      radius = 0.62;
      height = 0.55;
      addQuadrupedLegs(this.mats.turtleSkin, 0.34, 0.26, -0.26, 0.14, 0.16);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.82), this.mats.turtleShell);
      shell.position.set(0, 0.28, 0);
      head.position.set(0, 0.24, 0.54);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.24, 0.32),
          this.box6(this.mats.turtleSkin, this.mats.turtleSkin, this.mats.turtleSkin, this.mats.turtleFace, this.mats.turtleSkin)
        )
      );
      group.add(shell, head);
    } else if (type === 'cat') {
      hp = 10;
      radius = 0.34;
      height = 0.68;
      addQuadrupedLegs(this.mats.catFur, 0.11, 0.22, -0.22, 0.24, 0.09);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.62), this.mats.catFur);
      body.position.set(0, 0.34, 0);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.1), this.mats.wolfCollar);
      collar.position.set(0, 0.38, 0.26);
      collar.visible = false;
      collarMesh = collar;
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.38), this.mats.catFur);
      tail = pivotPart(tailMesh, 0, 0.42, -0.34, 0);
      tail.rotation.x = 0.9;
      head.position.set(0, 0.44, 0.4);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.24, 0.26),
        this.box6(this.mats.catFur, this.mats.catFur, this.mats.catFur, this.mats.catFace, this.mats.catFur)
      );
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), this.mats.catFur);
      earL.position.set(-0.09, 0.16, 0);
      const earR = earL.clone();
      earR.position.x = 0.09;
      head.add(hBox, earL, earR);
      group.add(body, collar, tail, head);
    } else if (type === 'goat') {
      hp = 12;
      radius = 0.44;
      height = 1.15;
      addQuadrupedLegs(this.mats.goatFur, 0.16, 0.28, -0.28, 0.42, 0.14, this.mats.goatHorn);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.8), this.mats.goatFur);
      body.position.set(0, 0.64, 0);
      head.position.set(0, 0.88, 0.52);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.36, 0.42),
        this.box6(this.mats.goatFur, this.mats.goatFur, this.mats.goatFur, this.mats.goatFace, this.mats.goatFur)
      );
      const beard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.08), this.mats.goatFur);
      beard.position.set(0, -0.22, 0.12);
      const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.07), this.mats.goatHorn);
      hornL.position.set(-0.1, 0.26, -0.02);
      hornL.rotation.x = -0.25;
      const hornR = hornL.clone();
      hornR.position.x = 0.1;
      head.add(hBox, beard, hornL, hornR);
      group.add(body, head);
    } else if (type === 'wither') {
      hp = 300;
      radius = 0.85;
      height = 3.2;
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.75, 0.3), this.mats.witherSkin);
      spine.position.set(0, 1.3, 0);
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 0.32), this.mats.witherRib);
      shoulder.position.set(0, 2.05, 0);
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 0.24), this.mats.witherRib);
      rib1.position.set(0, 1.55, 0);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.24), this.mats.witherRib);
      rib2.position.set(0, 1.15, 0);
      head.position.set(0, 2.55, 0);
      const mainH = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.56, 0.56),
        this.box6(this.mats.witherSkin, this.mats.witherSkin, this.mats.witherSkin, this.mats.witherBossFace, this.mats.witherSkin)
      );
      const leftH = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.4, 0.4),
        this.box6(this.mats.witherSkin, this.mats.witherSkin, this.mats.witherSkin, this.mats.witherBossFace, this.mats.witherSkin)
      );
      leftH.position.set(-0.72, -0.14, 0);
      const rightH = leftH.clone();
      rightH.position.x = 0.72;
      head.add(mainH, leftH, rightH);
      group.add(spine, shoulder, rib1, rib2, head);
    } else if (type === 'warden') {
      hp = 250;
      radius = 0.78;
      height = 2.9;
      for (const px of [-0.28, 0.28]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.34), this.mats.wardenBody), px, 0.95, 0, -0.47));
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.25, 0.62),
        this.box6(this.mats.wardenBody, this.mats.wardenBody, this.mats.wardenBody, this.mats.wardenCore, this.mats.wardenBody)
      );
      torso.position.set(0, 1.55, 0);
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.25, 0.34), this.mats.wardenBody), -0.74, 2.08, 0, -0.58);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.25, 0.34), this.mats.wardenBody), 0.74, 2.08, 0, -0.58);
      arms.push(armL, armR);
      head.position.set(0, 2.48, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.7, 0.62),
        this.box6(this.mats.wardenBody, this.mats.wardenBody, this.mats.wardenBody, this.mats.wardenFace, this.mats.wardenBody)
      );
      const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.14), this.mats.wardenHorn);
      hornL.position.set(-0.56, 0.2, 0);
      const hornR = hornL.clone();
      hornR.position.x = 0.56;
      head.add(hBox, hornL, hornR);
      group.add(...legs, torso, armL, armR, head);
    } else if (type === 'creaking') {
      hp = 28;
      radius = 0.42;
      height = 2.55;
      for (const px of [-0.16, 0.16]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), this.mats.creakingWood), px, 1.05, 0, -0.52));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.05, 0.34), this.mats.creakingWood);
      torso.position.set(0, 1.55, 0);
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), this.mats.creakingWood), -0.38, 1.98, 0, -0.52);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 0.18), this.mats.creakingWood), 0.38, 1.98, 0, -0.52);
      arms.push(armL, armR);
      head.position.set(0, 2.34, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.54, 0.44),
        this.box6(this.mats.creakingWood, this.mats.creakingWood, this.mats.creakingWood, this.mats.creakingFace, this.mats.creakingWood)
      );
      head.add(hBox);
      group.add(...legs, torso, armL, armR, head);
    } else if (type === 'shulker') {
      hp = 30;
      radius = 0.52;
      height = 1.05;
      const baseShell = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), this.mats.shulkerShell);
      baseShell.position.set(0, 0.21, 0);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.95), this.mats.shulkerShell);
      lid.position.set(0, 0.88, 0);
      head.position.set(0, 0.55, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.44, 0.52),
        this.box6(this.mats.shulkerHead, this.mats.shulkerHead, this.mats.shulkerHead, this.mats.shulkerHead, this.mats.shulkerHead)
      );
      head.add(hBox);
      group.add(baseShell, lid, head);
    } else if (type === 'breeze') {
      hp = 30;
      radius = 0.5;
      height = 1.75;
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.32), this.mats.breezeBody);
      rod.position.set(0, 0.72, 0);
      const swirl1 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.88), this.mats.breezeWind);
      swirl1.position.set(0, 0.38, 0);
      const swirl2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.7), this.mats.breezeWind);
      swirl2.position.set(0, 0.86, 0);
      const sG1 = new THREE.Group();
      sG1.add(swirl1);
      const sG2 = new THREE.Group();
      sG2.add(swirl2);
      arms.push(sG1, sG2);
      head.position.set(0, 1.44, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.52, 0.52),
        this.box6(this.mats.breezeBody, this.mats.breezeBody, this.mats.breezeBody, this.mats.breezeFace, this.mats.breezeBody)
      );
      head.add(hBox);
      group.add(rod, sG1, sG2, head);
    } else if (type === 'drowned') {
      hp = 20;
      radius = 0.44;
      height = 1.95;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), this.mats.drownedSkin), px, 0.72, 0, -0.36));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), this.mats.drownedSkin);
      torso.position.y = 1.08;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), this.mats.drownedSkin), -0.36, 1.34, 0, -0.3);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), this.mats.drownedSkin), 0.36, 1.34, 0, -0.3);
      arms.push(armL, armR);
      head.position.set(0, 1.69, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.48, 0.48),
          this.box6(this.mats.drownedSkin, this.mats.drownedSkin, this.mats.drownedSkin, this.mats.drownedFace, this.mats.drownedSkin)
        )
      );
      group.add(...legs, torso, armL, armR, head);
    } else if (type === 'guardian') {
      hp = 30;
      radius = 0.58;
      height = 1.1;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.84, 0.84),
        this.box6(this.mats.guardianSkin, this.mats.guardianSkin, this.mats.guardianSkin, this.mats.guardianFace, this.mats.guardianSkin)
      );
      body.position.set(0, 0.52, 0);
      for (const [sx, sy, sz] of [[-0.5, 0.52, 0], [0.5, 0.52, 0], [0, 1.02, 0], [0, 0.04, 0]]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), this.mats.guardianSpike);
        sp.position.set(sx, sy, sz);
        group.add(sp);
      }
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.56), this.mats.guardianSkin);
      tail = pivotPart(tailMesh, 0, 0.52, -0.58, 0);
      group.add(body, tail);
    } else if (type === 'phantom') {
      hp = 20;
      radius = 0.58;
      height = 0.75;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.88), this.mats.phantomBody);
      body.position.set(0, 0.3, 0);
      const wingL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.52), this.mats.phantomBody), -0.25, 0.34, 0.05, 0);
      const wingR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.52), this.mats.phantomBody), 0.25, 0.34, 0.05, 0);
      wingL.children[0].position.x = -0.46;
      wingR.children[0].position.x = 0.46;
      wings.push(wingL, wingR);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.52), this.mats.phantomBody);
      tail = pivotPart(tailMesh, 0, 0.3, -0.62, 0);
      head.position.set(0, 0.32, 0.54);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.26, 0.34),
          this.box6(this.mats.phantomBody, this.mats.phantomBody, this.mats.phantomBody, this.mats.phantomFace, this.mats.phantomBody)
        )
      );
      group.add(body, wingL, wingR, tail, head);
    } else if (type === 'pillager') {
      hp = 24;
      radius = 0.44;
      height = 1.95;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), this.mats.pillagerCoat), px, 0.72, 0, -0.36));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), this.mats.pillagerCoat);
      torso.position.y = 1.08;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), this.mats.pillagerCoat), -0.36, 1.34, 0, -0.3);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), this.mats.pillagerCoat), 0.36, 1.34, 0, -0.3);
      arms.push(armL, armR);
      head.position.set(0, 1.69, 0);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.56, 0.48),
        this.box6(this.mats.pillagerSkin, this.mats.pillagerSkin, this.mats.pillagerSkin, this.mats.pillagerFace, this.mats.pillagerSkin)
      );
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12), this.mats.pillagerSkin);
      nose.position.set(0, -0.1, 0.27);
      head.add(hBox, nose);
      group.add(...legs, torso, armL, armR, head);
    } else if (type === 'armadillo') {
      hp = 12;
      radius = 0.42;
      height = 0.65;
      addQuadrupedLegs(this.mats.armadilloFace, 0.16, 0.22, -0.22, 0.2, 0.12);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.36, 0.64), this.mats.armadilloShell);
      shell.position.set(0, 0.36, 0);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.34), this.mats.armadilloShell);
      tail = pivotPart(tailMesh, 0, 0.24, -0.44, 0);
      head.position.set(0, 0.34, 0.42);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.2, 0.28),
          this.box6(this.mats.armadilloFace, this.mats.armadilloFace, this.mats.armadilloFace, this.mats.armadilloFace, this.mats.armadilloFace)
        )
      );
      group.add(shell, tail, head);
    } else if (type === 'snow_golem') {
      hp = 12;
      radius = 0.45;
      height = 1.9;
      const bottomSnow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.68), this.mats.snowGolemBody);
      bottomSnow.position.set(0, 0.32, 0);
      const midSnow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.54), this.mats.snowGolemBody);
      midSnow.position.set(0, 0.92, 0);
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), this.mats.foxDark), -0.34, 1.12, 0, -0.28);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), this.mats.foxDark), 0.34, 1.12, 0, -0.28);
      arms.push(armL, armR);
      head.position.set(0, 1.5, 0);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.56, 0.56),
          this.box6(this.mats.snowGolemFace, this.mats.snowGolemFace, this.mats.snowGolemFace, this.mats.snowGolemFace, this.mats.snowGolemFace)
        )
      );
      group.add(bottomSnow, midSnow, armL, armR, head);
    } else if (type === 'camel') {
      hp = 32;
      radius = 0.72;
      height = 2.2;
      addQuadrupedLegs(this.mats.camelCoat, 0.24, 0.48, -0.48, 0.88, 0.22);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.66, 1.24), this.mats.camelCoat);
      body.position.set(0, 1.22, 0);
      const hump = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.52), this.mats.camelCoat);
      hump.position.set(0, 1.66, 0);
      const cSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.58), this.mats.saddleLeather);
      cSaddle.position.set(0, 1.56, 0);
      cSaddle.visible = false;
      saddleMesh = cSaddle;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.34), this.mats.camelCoat);
      neck.position.set(0, 1.48, 0.64);
      neck.rotation.x = 0.22;
      head.position.set(0, 1.88, 0.84);
      head.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.36, 0.52),
          this.box6(this.mats.camelCoat, this.mats.camelCoat, this.mats.camelCoat, this.mats.camelFace, this.mats.camelCoat)
        )
      );
      group.add(body, hump, cSaddle, neck, head);
    } else if (type === 'axolotl') {
      hp = 14;
      radius = 0.34;
      height = 0.45;
      addQuadrupedLegs(this.mats.axolotlBody, 0.16, 0.18, -0.18, 0.12, 0.08);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.52), this.mats.axolotlBody);
      body.position.set(0, 0.22, 0);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.44), this.mats.axolotlBody);
      tail = pivotPart(tailMesh, 0, 0.22, -0.44, 0);
      head.position.set(0, 0.26, 0.36);
      const hBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.24, 0.24),
        this.box6(this.mats.axolotlBody, this.mats.axolotlBody, this.mats.axolotlBody, this.mats.axolotlFace, this.mats.axolotlBody)
      );
      const gillL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.06), this.mats.axolotlGill);
      gillL.position.set(-0.22, 0.04, 0);
      const gillR = gillL.clone();
      gillR.position.x = 0.22;
      head.add(hBox, gillL, gillR);
      group.add(body, tail, head);
    } else if (type === 'frog') {
      hp = 10;
      radius = 0.36;
      height = 0.52;
      addQuadrupedLegs(this.mats.frogBody, 0.18, 0.16, -0.18, 0.16, 0.12);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.24, 0.42),
        this.box6(this.mats.frogBody, this.mats.frogBody, this.mats.frogBelly, this.mats.frogFace, this.mats.frogBody)
      );
      body.position.set(0, 0.26, 0);
      group.add(body);
    } else if (type === 'allay' || type === 'vex') {
      const isVex = type === 'vex';
      hp = isVex ? 14 : 20;
      radius = 0.32;
      height = 0.72;
      const bMat = isVex ? this.mats.vexBody : this.mats.allayBody;
      const fMat = isVex ? this.mats.vexFace : this.mats.allayFace;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.18), bMat);
      body.position.y = 0.3;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), bMat), -0.18, 0.42, 0, -0.1);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), bMat), 0.18, 0.42, 0, -0.1);
      if (isVex) {
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.06), this.mats.golemBody);
        sword.position.set(0, -0.24, 0.14);
        sword.rotation.x = 0.8;
        armR.add(sword);
      }
      arms.push(armL, armR);
      const wingL = pivotPart(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), this.mats.beeWing), -0.14, 0.38, -0.12, 0);
      const wingR = pivotPart(new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), this.mats.beeWing), 0.14, 0.38, -0.12, 0);
      wings.push(wingL, wingR);
      head.position.set(0, 0.56, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), this.box6(bMat, bMat, bMat, fMat, bMat)));
      group.add(body, armL, armR, wingL, wingR, head);
    } else if (type === 'bat') {
      hp = 6;
      radius = 0.32;
      height = 0.55;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.18), this.mats.batBody);
      body.position.y = 0.25;
      const wingL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.04), this.mats.batBody), -0.12, 0.3, 0, 0);
      wingL.children[0].position.x = -0.21;
      const wingR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.04), this.mats.batBody), 0.12, 0.3, 0, 0);
      wingR.children[0].position.x = 0.21;
      wings.push(wingL, wingR);
      head.position.set(0, 0.44, 0.06);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.04), this.mats.batBody);
      earL.position.set(-0.07, 0.14, 0);
      const earR = earL.clone();
      earR.position.x = 0.07;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.18), this.box6(this.mats.batBody, this.mats.batBody, this.mats.batBody, this.mats.batFace, this.mats.batBody)), earL, earR);
      group.add(body, wingL, wingR, head);
    } else if (type === 'cod' || type === 'salmon' || type === 'tropical_fish' || type === 'tadpole') {
      const isSal = type === 'salmon';
      const isTrop = type === 'tropical_fish';
      const isTad = type === 'tadpole';
      hp = isTad ? 6 : 3;
      radius = isTad ? 0.22 : 0.32;
      height = isTad ? 0.28 : 0.38;
      const bMat = isSal ? this.mats.salmonBody : isTrop ? this.mats.tropicalBody : isTad ? this.mats.tadpoleBody : this.mats.codBody;
      const fMat = isSal ? this.mats.salmonFace : this.mats.codFace;
      const bodyLen = isSal ? 0.72 : isTad ? 0.28 : 0.48;
      const body = new THREE.Mesh(new THREE.BoxGeometry(isTrop ? 0.16 : 0.22, isTrop ? 0.3 : 0.22, bodyLen), this.box6(bMat, bMat, bMat, fMat, bMat));
      body.position.y = 0.22;
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, isTrop ? 0.26 : 0.18, 0.24), bMat);
      tail = pivotPart(tailMesh, 0, 0.22, -bodyLen * 0.65, 0);
      group.add(body, tail);
    } else if (type === 'pufferfish') {
      hp = 4;
      radius = 0.36;
      height = 0.5;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), this.box6(this.mats.pufferBody, this.mats.pufferBody, this.mats.pufferBody, this.mats.pufferFace, this.mats.pufferBody));
      body.position.y = 0.26;
      group.add(body);
    } else if (type === 'squid' || type === 'glow_squid') {
      const isGlow = type === 'glow_squid';
      hp = 10;
      radius = 0.48;
      height = 1.15;
      const bMat = isGlow ? this.mats.glowSquidBody : this.mats.squidBody;
      const fMat = isGlow ? this.mats.glowSquidFace : this.mats.squidFace;
      const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.54), this.box6(bMat, bMat, bMat, fMat, bMat));
      mantle.position.y = 0.75;
      group.add(mantle);
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const tent = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), bMat), Math.cos(ang) * 0.18, 0.44, Math.sin(ang) * 0.18, -0.26);
        legs.push(tent);
        group.add(tent);
      }
    } else if (type === 'donkey' || type === 'mule' || type === 'skeleton_horse' || type === 'zombie_horse') {
      hp = type === 'skeleton_horse' || type === 'zombie_horse' ? 16 : 22;
      radius = 0.6;
      height = 1.6;
      const coat =
        type === 'donkey'
          ? this.mats.donkeyCoat
          : type === 'mule'
          ? this.mats.muleCoat
          : type === 'skeleton_horse'
          ? this.mats.skeletonBone
          : this.mats.zombieHorseCoat;
      const face = type === 'skeleton_horse' ? this.mats.skeletonFace : type === 'zombie_horse' ? this.mats.zombieHorseFace : this.mats.horseFace;
      addQuadrupedLegs(coat, 0.22, 0.42, -0.42, 0.66, 0.17, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.54, 1.08), coat);
      body.position.set(0, 0.96, 0);
      const hSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.46), this.mats.saddleLeather);
      hSaddle.position.set(0, 1.22, -0.02);
      hSaddle.visible = false;
      saddleMesh = hSaddle;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.28), coat);
      neck.position.set(0, 1.3, 0.46);
      neck.rotation.x = 0.24;
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), this.mats.horseMane);
      tail = pivotPart(tailMesh, 0, 1.12, -0.56, -0.22);
      head.position.set(0, 1.54, 0.62);
      const hBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.44), this.box6(coat, this.mats.horseMane, coat, face, coat));
      const earH = type === 'donkey' || type === 'mule' ? 0.28 : 0.14;
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, earH, 0.06), coat);
      earL.position.set(-0.11, 0.2 + earH * 0.4, -0.08);
      const earR = earL.clone();
      earR.position.x = 0.11;
      head.add(hBox, earL, earR);
      group.add(body, hSaddle, neck, tail, head);
    } else if (type === 'ocelot') {
      hp = 10;
      radius = 0.35;
      height = 0.7;
      addQuadrupedLegs(this.mats.ocelotFur, 0.12, 0.24, -0.24, 0.26, 0.1);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.66), this.mats.ocelotFur);
      body.position.set(0, 0.36, 0);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.42), this.mats.ocelotFur);
      tail = pivotPart(tailMesh, 0, 0.44, -0.36, 0);
      tail.rotation.x = 0.8;
      head.position.set(0, 0.46, 0.42);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), this.mats.ocelotFur);
      earL.position.set(-0.09, 0.16, 0);
      const earR = earL.clone();
      earR.position.x = 0.09;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.26), this.box6(this.mats.ocelotFur, this.mats.ocelotFur, this.mats.ocelotFur, this.mats.ocelotFace, this.mats.ocelotFur)), earL, earR);
      group.add(body, tail, head);
    } else if (type === 'parrot') {
      hp = 6;
      radius = 0.28;
      height = 0.65;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), this.mats.parrotBody);
      body.position.y = 0.28;
      const wingL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.2), this.mats.parrotWing), -0.15, 0.38, 0, -0.1);
      const wingR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.2), this.mats.parrotWing), 0.15, 0.38, 0, -0.1);
      wings.push(wingL, wingR);
      head.position.set(0, 0.54, 0.04);
      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.12), this.mats.chickenBeak);
      beak.position.set(0, -0.02, 0.14);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), this.box6(this.mats.parrotBody, this.mats.parrotBody, this.mats.parrotBody, this.mats.parrotFace, this.mats.parrotBody)), beak);
      group.add(body, wingL, wingR, head);
    } else if (type === 'sniffer') {
      hp = 14;
      radius = 0.95;
      height = 1.45;
      for (const [px, pz] of [[-0.45, 0.5], [0.45, 0.5], [-0.45, 0], [0.45, 0], [-0.45, -0.5], [0.45, -0.5]]) {
        legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), this.mats.snifferRed), px, 0.42, pz, -0.21));
      }
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 1.46), this.mats.snifferRed);
      body.position.set(0, 0.76, 0);
      const mossCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.28, 1.5), this.mats.snifferMoss);
      mossCap.position.set(0, 1.06, 0);
      head.position.set(0, 0.74, 0.96);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.32), this.mats.snifferRed);
      earL.position.set(-0.46, -0.08, 0);
      const earR = earL.clone();
      earR.position.x = 0.46;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.56), this.box6(this.mats.snifferRed, this.mats.snifferMoss, this.mats.snifferRed, this.mats.snifferFace, this.mats.snifferRed)), earL, earR);
      group.add(...legs, body, mossCap, head);
    } else if (type === 'wandering_trader' || type === 'evoker' || type === 'vindicator' || type === 'illusioner') {
      hp = type === 'wandering_trader' ? 20 : 24;
      radius = 0.45;
      height = 1.98;
      const robeMat =
        type === 'wandering_trader'
          ? this.mats.traderRobe
          : type === 'evoker'
          ? this.mats.evokerRobe
          : type === 'illusioner'
          ? this.mats.illusionerRobe
          : this.mats.vindicatorCoat;
      const skinMat = type === 'wandering_trader' ? this.mats.villagerSkin : this.mats.pillagerSkin;
      const faceMat = type === 'wandering_trader' ? this.mats.villagerFace : this.mats.pillagerFace;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.22), robeMat), px, 0.68, 0, -0.34));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.82, 0.34), robeMat);
      torso.position.y = 1.04;
      if (type === 'vindicator') {
        const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), robeMat), -0.36, 1.36, 0, -0.3);
        const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), robeMat), 0.36, 1.36, 0, -0.3);
        const axe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.2), this.mats.golemBody);
        axe.position.set(0, -0.58, 0.22);
        axe.rotation.x = 0.7;
        armR.add(axe);
        arms.push(armL, armR);
        group.add(armL, armR);
      } else {
        const crossArms = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.24), robeMat);
        crossArms.position.set(0, 1.12, 0.18);
        group.add(crossArms);
      }
      head.position.set(0, 1.72, 0);
      const hBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.48), this.box6(skinMat, type === 'wandering_trader' || type === 'illusioner' ? robeMat : skinMat, skinMat, faceMat, skinMat));
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), skinMat);
      nose.position.set(0, -0.12, 0.27);
      head.add(hBox, nose);
      group.add(...legs, torso, head);
    } else if (type === 'happy_ghast' || type === 'ghastling') {
      const small = type === 'ghastling';
      const s = small ? 0.45 : 1.05;
      hp = small ? 12 : 28;
      radius = 1.2 * s;
      height = 2.4 * s;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0 * s, 2.0 * s, 2.0 * s),
        this.box6(this.mats.happyGhastBody, this.mats.happyGhastBody, this.mats.happyGhastBody, this.mats.happyGhastFace, this.mats.happyGhastBody)
      );
      body.position.y = 1.5 * s;
      if (!small) {
        const gSaddle = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 1.2), this.mats.traderCarpet);
        gSaddle.position.set(0, 2.52, 0);
        gSaddle.visible = false;
        saddleMesh = gSaddle;
        group.add(gSaddle);
      }
      group.add(body);
      for (let tx = -1; tx <= 1; tx++) {
        for (let tz = -1; tz <= 1; tz++) {
          const tent = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.85 * s, 0.2 * s), this.mats.happyGhastBody), tx * 0.6 * s, 0.52 * s, tz * 0.6 * s, -0.4 * s);
          legs.push(tent);
          group.add(tent);
        }
      }
    } else if (type === 'strider') {
      hp = 20;
      radius = 0.55;
      height = 1.65;
      for (const px of [-0.2, 0.2]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), this.mats.foxDark), px, 0.72, 0, -0.36));
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.72, 0.84),
        this.box6(this.mats.striderSkin, this.mats.striderSkin, this.mats.striderSkin, this.mats.striderFace, this.mats.striderSkin)
      );
      body.position.y = 1.08;
      const sSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.5), this.mats.saddleLeather);
      sSaddle.position.set(0, 1.44, 0);
      sSaddle.visible = false;
      saddleMesh = sSaddle;
      group.add(...legs, body, sSaddle);
    } else if (type === 'copper_golem') {
      hp = 24;
      radius = 0.42;
      height = 1.15;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.18), this.mats.copperBody), px, 0.36, 0, -0.18));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.32), this.mats.copperBody);
      torso.position.y = 0.56;
      for (const px of [-0.32, 0.32]) {
        const arm = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.16), this.mats.copperBody), px, 0.74, 0, -0.28);
        arms.push(arm);
        group.add(arm);
      }
      head.position.set(0, 0.96, 0);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), this.mats.copperBody);
      rod.position.set(0, 0.28, 0);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), this.mats.copperBody);
      bulb.position.set(0, 0.42, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.38), this.box6(this.mats.copperBody, this.mats.copperBody, this.mats.copperBody, this.mats.copperFace, this.mats.copperBody)), rod, bulb);
      group.add(...legs, torso, head);
    } else if (type === 'cave_spider') {
      hp = 12;
      radius = 0.52;
      height = 0.62;
      const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.52), this.mats.caveSpiderBody);
      abdomen.position.set(0, 0.3, -0.28);
      const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.26), this.mats.caveSpiderBody);
      thorax.position.set(0, 0.24, 0.06);
      head.position.set(0, 0.26, 0.28);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.28), this.box6(this.mats.caveSpiderBody, this.mats.caveSpiderBody, this.mats.caveSpiderBody, this.mats.caveSpiderFace, this.mats.caveSpiderBody)));
      group.add(abdomen, thorax, head);
      for (let side = -1; side <= 1; side += 2) {
        for (let l = 0; l < 4; l++) {
          const g = new THREE.Group();
          g.position.set(side * 0.16, 0.24, 0.15 - l * 0.14);
          const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.06), this.mats.caveSpiderBody);
          legMesh.position.set(side * 0.22, -0.07, 0);
          legMesh.rotation.z = side * -0.42;
          g.add(legMesh);
          legs.push(g);
          group.add(g);
        }
      }
    } else if (type === 'dolphin') {
      hp = 10;
      radius = 0.52;
      height = 0.65;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.96), this.box6(this.mats.dolphinBody, this.mats.dolphinBody, this.mats.dolphinBody, this.mats.dolphinFace, this.mats.dolphinBody));
      body.position.y = 0.3;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.24), this.mats.dolphinBody);
      fin.position.set(0, 0.6, 0.04);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), this.mats.dolphinBody);
      snout.position.set(0, 0.2, 0.58);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.36), this.mats.dolphinBody);
      tail = pivotPart(tailMesh, 0, 0.28, -0.62, 0);
      group.add(body, fin, snout, tail);
    } else if (type === 'llama' || type === 'trader_llama') {
      hp = 22;
      radius = 0.62;
      height = 1.9;
      addQuadrupedLegs(this.mats.llamaCoat, 0.2, 0.36, -0.36, 0.66, 0.18);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 1.02), this.mats.llamaCoat);
      body.position.set(0, 0.96, 0);
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.32, 0.72), type === 'trader_llama' ? this.mats.traderCarpet : this.mats.camelCoat);
      carpet.position.set(0, 1.14, 0);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.76, 0.32), this.mats.llamaCoat);
      neck.position.set(0, 1.48, 0.44);
      head.position.set(0, 1.78, 0.56);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), this.mats.llamaCoat);
      snout.position.set(0, -0.04, 0.24);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.06), this.mats.llamaCoat);
      earL.position.set(-0.12, 0.26, 0);
      const earR = earL.clone();
      earR.position.x = 0.12;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.36), this.box6(this.mats.llamaCoat, this.mats.llamaCoat, this.mats.llamaCoat, this.mats.llamaFace, this.mats.llamaCoat)), snout, earL, earR);
      group.add(body, carpet, neck, head);
    } else if (type === 'zombified_piglin' || type === 'piglin_brute') {
      const isBrute = type === 'piglin_brute';
      hp = isBrute ? 50 : 20;
      radius = 0.44;
      height = 1.92;
      const skin = isBrute ? this.mats.piglinSkin : this.mats.zPiglinSkin;
      const face = isBrute ? this.mats.piglinFace : this.mats.zPiglinFace;
      const tunic = isBrute ? this.mats.bruteTunic : this.mats.piglinTunic;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), tunic), px, 0.7, 0, -0.35));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), tunic);
      torso.position.y = 1.06;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), skin), -0.36, 1.36, 0, -0.28);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.22), skin), 0.36, 1.36, 0, -0.28);
      const wep = new THREE.Mesh(new THREE.BoxGeometry(0.06, isBrute ? 0.56 : 0.54, isBrute ? 0.2 : 0.08), this.mats.goldMat);
      wep.position.set(0, -0.62, 0.24);
      wep.rotation.x = 0.75;
      armR.add(wep);
      arms.push(armL, armR);
      head.position.set(0, 1.68, 0);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.1), this.mats.pigSnout);
      snout.position.set(0, -0.08, 0.28);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.5), this.box6(skin, skin, skin, face, skin)), snout);
      group.add(...legs, torso, ...arms, head);
    } else if (type === 'nautilus' || type === 'zombie_nautilus') {
      const zom = type === 'zombie_nautilus';
      hp = zom ? 22 : 16;
      radius = 0.62;
      height = 0.85;
      const shMat = zom ? this.mats.zombieNautilusShell : this.mats.nautilusShell;
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.74, 0.48), shMat);
      shell.position.set(0, 0.48, -0.06);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.42), this.box6(shMat, shMat, shMat, zom ? this.mats.zombieFace : this.mats.squidFace, shMat));
      hood.position.set(0, 0.4, 0.28);
      const nSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.42), this.mats.saddleLeather);
      nSaddle.position.set(0, 0.88, -0.06);
      nSaddle.visible = false;
      saddleMesh = nSaddle;
      group.add(shell, hood, nSaddle);
    } else if (type === 'bogged' || type === 'stray' || type === 'parched') {
      hp = 18;
      radius = 0.42;
      height = 1.92;
      const bMat = type === 'bogged' ? this.mats.boggedBone : type === 'stray' ? this.mats.strayBone : this.mats.parchedBone;
      const fMat = type === 'bogged' ? this.mats.boggedFace : type === 'stray' ? this.mats.strayFace : this.mats.skeletonFace;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.13), bMat), px, 0.74, 0, -0.37));
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.24), type === 'stray' ? this.mats.pillagerCoat : bMat);
      rib.position.y = 1.12;
      const armL = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), bMat), -0.32, 1.38, 0, -0.28);
      const armR = pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), bMat), 0.32, 1.38, 0, -0.28);
      const bowCurve = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.14), this.mats.woodMat);
      bowCurve.position.set(0, -0.58, 0.22);
      armR.add(bowCurve);
      arms.push(armL, armR);
      head.position.set(0, 1.68, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), this.box6(bMat, bMat, bMat, fMat, bMat)));
      group.add(...legs, rib, ...arms, head);
    } else if (type === 'husk' || type === 'zombie_villager' || type === 'giant') {
      const scale = type === 'giant' ? 5.2 : 1.0;
      hp = type === 'giant' ? 100 : 20;
      radius = 0.42 * scale;
      height = 1.92 * scale;
      const skin = type === 'husk' ? this.mats.huskSkin : this.mats.zombieSkin;
      const face = type === 'husk' ? this.mats.huskFace : this.mats.zombieFace;
      const shirt = type === 'husk' ? this.mats.camelCoat : type === 'zombie_villager' ? this.mats.villagerRobe : this.mats.zombieShirt;
      const pants = type === 'husk' ? this.mats.camelCoat : this.mats.zombiePants;
      for (const px of [-0.14, 0.14]) legs.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.72 * scale, 0.24 * scale), pants), px * scale, 0.72 * scale, 0, -0.36 * scale));
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5 * scale, 0.72 * scale, 0.28 * scale), shirt);
      torso.position.y = 1.08 * scale;
      for (const px of [-0.36, 0.36]) arms.push(pivotPart(new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.68 * scale, 0.22 * scale), skin), px * scale, 1.38 * scale, 0, -0.28 * scale));
      head.position.set(0, 1.68 * scale, 0);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.48 * scale, (type === 'zombie_villager' ? 0.58 : 0.48) * scale, 0.48 * scale), this.box6(skin, skin, skin, face, skin)));
      if (type === 'zombie_villager') {
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), skin);
        nose.position.set(0, -0.14, 0.28);
        head.add(nose);
      }
      group.add(...legs, torso, ...arms, head);
    } else if (type === 'elder_guardian') {
      hp = 80;
      radius = 1.18;
      height = 2.05;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 1.68, 1.68),
        this.box6(this.mats.elderSkin, this.mats.elderSkin, this.mats.elderSkin, this.mats.elderFace, this.mats.elderSkin)
      );
      body.position.set(0, 1.02, 0);
      for (const [sx, sy, sz] of [[-0.96, 1.02, 0], [0.96, 1.02, 0], [0, 1.98, 0], [0, 0.08, 0]]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.26), this.mats.guardianSpike);
        sp.position.set(sx, sy, sz);
        group.add(sp);
      }
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 1.0), this.mats.elderSkin);
      tail = pivotPart(tailMesh, 0, 1.02, -1.15, 0);
      group.add(body, tail);
    } else if (type === 'endermite' || type === 'silverfish') {
      const isMite = type === 'endermite';
      hp = 8;
      radius = 0.28;
      height = 0.34;
      const bMat = isMite ? this.mats.endermiteBody : this.mats.silverfishBody;
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.26), bMat);
      seg1.position.set(0, 0.12, 0.12);
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.26), bMat);
      seg2.position.set(0, 0.09, -0.12);
      const seg3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.24), bMat);
      seg3.position.set(0, 0.06, -0.34);
      group.add(seg1, seg2, seg3);
    } else if (type === 'ravager') {
      hp = 100;
      radius = 1.05;
      height = 2.15;
      addQuadrupedLegs(this.mats.ravagerSkin, 0.42, 0.56, -0.56, 0.78, 0.34);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.94, 1.48), this.mats.ravagerSkin);
      body.position.set(0, 1.24, 0);
      head.position.set(0, 1.38, 0.95);
      const hornL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.14), this.mats.cowHorn);
      hornL.position.set(-0.46, 0.32, 0.1);
      hornL.rotation.x = 0.4;
      const hornR = hornL.clone();
      hornR.position.x = 0.46;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.68), this.box6(this.mats.ravagerSkin, this.mats.ravagerSkin, this.mats.ravagerSkin, this.mats.ravagerFace, this.mats.ravagerSkin)), hornL, hornR);
      group.add(body, head);
    } else if (type === 'zoglin') {
      hp = 40;
      radius = 0.72;
      height = 1.45;
      addQuadrupedLegs(this.mats.zoglinSkin, 0.28, 0.4, -0.38, 0.45, 0.24, this.mats.foxDark);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 1.15), this.mats.zoglinSkin);
      body.position.set(0, 0.82, 0);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.96), this.mats.hoglinMane);
      mane.position.set(0, 1.24, 0.06);
      head.position.set(0, 0.92, 0.72);
      const tuskL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), this.mats.cowHorn);
      tuskL.position.set(-0.28, -0.02, 0.3);
      const tuskR = tuskL.clone();
      tuskR.position.x = 0.28;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.54), this.box6(this.mats.zoglinSkin, this.mats.hoglinMane, this.mats.zoglinSkin, this.mats.zPiglinFace, this.mats.zoglinSkin)), tuskL, tuskR);
      group.add(body, mane, head);
    } else if (type === 'camel_husk') {
      hp = 32;
      radius = 0.72;
      height = 2.2;
      addQuadrupedLegs(this.mats.camelHuskCoat, 0.24, 0.48, -0.48, 0.88, 0.22);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.66, 1.24), this.mats.camelHuskCoat);
      body.position.set(0, 1.22, 0);
      const hump = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.52), this.mats.camelHuskCoat);
      hump.position.set(0, 1.66, 0);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.34), this.mats.camelHuskCoat);
      neck.position.set(0, 1.48, 0.64);
      neck.rotation.x = 0.22;
      head.position.set(0, 1.88, 0.84);
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.52), this.box6(this.mats.camelHuskCoat, this.mats.camelHuskCoat, this.mats.camelHuskCoat, this.mats.huskFace, this.mats.camelHuskCoat)));
      group.add(body, hump, neck, head);
    } else if (type === 'killer_bunny') {
      hp = 12;
      radius = 0.32;
      height = 0.68;
      addQuadrupedLegs(this.mats.killerBunnyFur, 0.11, 0.16, -0.16, 0.16, 0.08);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.44), this.mats.killerBunnyFur);
      body.position.set(0, 0.26, 0);
      const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), this.mats.killerBunnyFur);
      tail = pivotPart(tailMesh, 0, 0.28, -0.24, 0);
      head.position.set(0, 0.4, 0.24);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.05), this.mats.killerBunnyFur);
      earL.position.set(-0.07, 0.22, -0.02);
      const earR = earL.clone();
      earR.position.x = 0.07;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.23, 0.25), this.box6(this.mats.killerBunnyFur, this.mats.killerBunnyFur, this.mats.killerBunnyFur, this.mats.killerBunnyFace, this.mats.killerBunnyFur)), earL, earR);
      group.add(body, tail, head);
    }

    group.position.set(x, y, z);
    this.scene.add(group);

    const entity: MobEntity = {
      id: this.nextId++,
      type,
      group,
      legs,
      arms,
      wings,
      head,
      tail,
      woolParts: woolParts.length > 0 ? woolParts : undefined,
      collarMesh,
      saddleMesh,
      armorMesh,
      hp,
      maxHp: hp,
      x,
      y,
      z,
      vy: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      walkPhase: Math.random() * 10,
      attackCooldown: 0,
      hurtTimer: 0,
      callTimer: 3 + Math.random() * 8,
      fuseTimer: 0,
      aggro: false,
      radius,
      height,
    };
    this.mobs.push(entity);
    return entity;
  }

  hitMobsInSegment(p0: THREE.Vector3, p1: THREE.Vector3, extraRadius: number): MobEntity | null {
    const ab = p1.clone().sub(p0);
    const abLenSq = Math.max(0.0001, ab.lengthSq());
    let best: MobEntity | null = null;
    let bestD = Infinity;

    for (const m of this.mobs) {
      const center = new THREE.Vector3(m.x, m.y + m.height * 0.5, m.z);
      const t = Math.max(0, Math.min(1, center.clone().sub(p0).dot(ab) / abLenSq));
      const closest = p0.clone().addScaledVector(ab, t);
      const d = closest.distanceTo(center);
      const hitRad = Math.max(m.radius, m.height * 0.45) + extraRadius;
      if (d < hitRad && d < bestD) {
        best = m;
        bestD = d;
      }
    }
    return best;
  }

  findMobHit(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): { mob: MobEntity; dist: number } | null {
    let best: { mob: MobEntity; dist: number } | null = null;
    for (const m of this.mobs) {
      const center = new THREE.Vector3(m.x, m.y + m.height * 0.5, m.z);
      const to = center.sub(origin);
      const proj = to.dot(dir);
      if (proj < 0 || proj > maxDist) continue;
      const perpSq = to.lengthSq() - proj * proj;
      const hitR = m.radius + 0.25;
      if (perpSq <= hitR * hitR && (!best || proj < best.dist)) {
        best = { mob: m, dist: proj };
      }
    }
    return best;
  }

  tryFeedOrBreed(mob: MobEntity, heldId: ItemId): 'tamed' | 'sheared' | 'healed' | 'milked' | 'honey' | 'armored' | 'saddled' | 'scute' | null {
    if (mob.type === 'wolf' && heldId === ItemId.Bone && !mob.tamed) {
      mob.tamed = true;
      mob.aggro = false;
      mob.hp = mob.maxHp;
      if (mob.collarMesh) mob.collarMesh.visible = true;
      sound.playPickup();
      return 'tamed';
    }
    if (mob.type === 'wolf' && mob.tamed && heldId === ItemId.WolfArmor && !mob.armored) {
      mob.armored = true;
      if (mob.armorMesh) mob.armorMesh.visible = true;
      sound.playArmorEquip(ItemId.WolfArmor);
      return 'armored';
    }
    if (
      (mob.type === 'horse' ||
        mob.type === 'camel' ||
        mob.type === 'donkey' ||
        mob.type === 'mule' ||
        mob.type === 'skeleton_horse' ||
        mob.type === 'zombie_horse' ||
        mob.type === 'happy_ghast' ||
        mob.type === 'strider' ||
        mob.type === 'nautilus') &&
      heldId === ItemId.Saddle &&
      !mob.saddled
    ) {
      mob.saddled = true;
      mob.tamed = true;
      if (mob.saddleMesh) mob.saddleMesh.visible = true;
      sound.playArmorEquip(ItemId.Saddle);
      return 'saddled';
    }
    if (mob.type === 'armadillo' && (heldId === ItemId.Shears || heldId === ItemId.String)) {
      this.spawnDrop(ItemId.ArmadilloScute, 1, mob.x, mob.y + 0.4, mob.z);
      sound.playPickup();
      return 'scute';
    }
    if ((mob.type === 'cat' || mob.type === 'ocelot') && heldId === ItemId.RawCod && !mob.tamed) {
      mob.tamed = true;
      mob.aggro = false;
      mob.hp = mob.maxHp;
      if (mob.collarMesh) mob.collarMesh.visible = true;
      sound.playMobCall('cat', { x: mob.x, y: mob.y + 0.4, z: mob.z });
      return 'tamed';
    }
    if (mob.type === 'parrot' && (heldId === ItemId.WheatSeeds || heldId === ItemId.Cookie) && !mob.tamed) {
      mob.tamed = true;
      mob.hp = mob.maxHp;
      sound.playMobCall('parrot', { x: mob.x, y: mob.y + 0.4, z: mob.z });
      return 'tamed';
    }
    if (mob.type === 'allay' && (heldId === ItemId.AmethystShard || heldId === ItemId.GlowBerries || heldId === ItemId.Cookie) && !mob.tamed) {
      mob.tamed = true;
      mob.hp = mob.maxHp;
      sound.playMobCall('allay', { x: mob.x, y: mob.y + 0.6, z: mob.z });
      return 'tamed';
    }
    if (mob.type === 'sheep' && heldId === ItemId.Shears && !mob.sheared) {
      mob.sheared = true;
      if (mob.woolParts) {
        for (const wp of mob.woolParts) wp.visible = false;
      }
      this.spawnDrop(ItemId.Wool, 2, mob.x, mob.y + 0.6, mob.z);
      sound.playShear(false);
      return 'sheared';
    }
    if ((mob.type === 'cow' || mob.type === 'mooshroom' || mob.type === 'goat') && heldId === ItemId.Bucket) {
      sound.playMilk();
      return 'milked';
    }
    if (mob.type === 'bee' && (heldId === ItemId.Poppy || heldId === ItemId.Dandelion || heldId === ItemId.Wildflower)) {
      this.spawnDrop(ItemId.Honeycomb, 1, mob.x, mob.y + 0.3, mob.z);
      sound.playPickup();
      return 'honey';
    }
    if (
      ((mob.type === 'pig' ||
        mob.type === 'cow' ||
        mob.type === 'sheep' ||
        mob.type === 'fox' ||
        mob.type === 'goat' ||
        mob.type === 'horse' ||
        mob.type === 'donkey' ||
        mob.type === 'mule' ||
        mob.type === 'llama' ||
        mob.type === 'trader_llama') &&
        (heldId === ItemId.Wheat || heldId === ItemId.Carrot || heldId === ItemId.SweetBerries || heldId === ItemId.Apple || heldId === ItemId.GoldenCarrot)) ||
      (mob.type === 'panda' && heldId === ItemId.Bamboo) ||
      (mob.type === 'rabbit' && (heldId === ItemId.Carrot || heldId === ItemId.GoldenCarrot)) ||
      (mob.type === 'camel' && heldId === ItemId.Cactus) ||
      (mob.type === 'frog' && heldId === ItemId.Slimeball) ||
      ((mob.type === 'axolotl' || mob.type === 'dolphin' || mob.type === 'nautilus') && heldId === ItemId.RawCod) ||
      ((mob.type === 'sniffer' || mob.type === 'happy_ghast' || mob.type === 'ghastling') && (heldId === ItemId.WheatSeeds || heldId === ItemId.Snowball)) ||
      (mob.type === 'strider' && (heldId === ItemId.WarpedNylium || heldId === ItemId.NetherWart))
    ) {
      mob.hp = Math.min(mob.maxHp, mob.hp + 4);
      sound.playEat();
      return 'healed';
    }
    return null;
  }

  damageMob(mob: MobEntity, dmg: number, fromX: number, fromZ: number): boolean {
    if (mob.type === 'wolf' && mob.armored) {
      dmg = Math.max(1, Math.floor(dmg * 0.25));
    }
    mob.hp -= dmg;
    mob.hurtTimer = 0.28;
    const dx = mob.x - fromX;
    const dz = mob.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    if (
      mob.type !== 'dragon' &&
      mob.type !== 'iron_golem' &&
      mob.type !== 'warden' &&
      mob.type !== 'shulker' &&
      mob.type !== 'wither' &&
      mob.type !== 'elder_guardian' &&
      mob.type !== 'ravager' &&
      mob.type !== 'giant'
    ) {
      mob.x += (dx / d) * 0.45;
      mob.z += (dz / d) * 0.45;
      mob.vy = Math.max(mob.vy, 3.6);
    }
    if (
      mob.type === 'enderman' ||
      mob.type === 'wolf' ||
      mob.type === 'piglin' ||
      mob.type === 'bee' ||
      mob.type === 'polar_bear' ||
      mob.type === 'goat' ||
      mob.type === 'warden' ||
      mob.type === 'creaking' ||
      mob.type === 'cave_spider' ||
      mob.type === 'dolphin' ||
      mob.type === 'llama' ||
      mob.type === 'trader_llama' ||
      mob.type === 'zombified_piglin' ||
      mob.type === 'nautilus'
    ) {
      mob.aggro = true;
    }
    const soundPos = {
      x: mob.x,
      y: mob.y + mob.height * 0.5,
      z: mob.z,
      maxDist: mob.type === 'dragon' || mob.type === 'wither' || mob.type === 'warden' ? 42 : 18,
    };
    sound.playHit();
    if (mob.hp > 0) {
      sound.playMobHurt(mob.type, soundPos);
      return false;
    }

    sound.playMobDeath(mob.type, soundPos);
    if (mob.type === 'pig') {
      this.spawnDrop(ItemId.RawPorkchop, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'sheep') {
      this.spawnDrop(mob.sheared ? ItemId.RawMutton : ItemId.Wool, 1, mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.RawMutton, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'chicken') {
      this.spawnDrop(ItemId.Feather, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.RawChicken, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'cow') {
      this.spawnDrop(ItemId.RawBeef, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.Leather, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'mooshroom') {
      this.spawnDrop(ItemId.RedMushroom, 2, mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.RawBeef, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'iron_golem') {
      this.spawnDrop(ItemId.IronIngot, 3 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Poppy, 1, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'bee') {
      this.spawnDrop(ItemId.Honeycomb, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'fox') {
      this.spawnDrop(ItemId.SweetBerries, 2, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'zombie') {
      this.spawnDrop(Math.random() < 0.3 ? ItemId.IronIngot : ItemId.Carrot, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'creeper') {
      this.spawnDrop(ItemId.Gunpowder, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'skeleton') {
      this.spawnDrop(ItemId.Bone, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.Arrow, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'spider') {
      this.spawnDrop(ItemId.String, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'enderman') {
      this.spawnDrop(ItemId.EnderPearl, 1, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'slime') {
      this.spawnDrop(ItemId.Slimeball, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'witch') {
      const drops = [ItemId.PotionHealing, ItemId.PotionFireResistance, ItemId.RedstoneDust, ItemId.Glowstone, ItemId.Glass];
      this.spawnDrop(drops[(Math.random() * drops.length) | 0], 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'piglin') {
      this.spawnDrop(Math.random() < 0.35 ? ItemId.GoldIngot : ItemId.GoldNugget, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'blaze') {
      this.spawnDrop(ItemId.BlazeRod, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'ghast') {
      this.spawnDrop(ItemId.GhastTear, 1, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.Gunpowder, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'wither_skeleton') {
      this.spawnDrop(ItemId.Coal, 1 + ((Math.random() * 2) | 0), mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.Bone, 2, mob.x, mob.y + 0.6, mob.z);
      if (Math.random() < 0.28) this.spawnDrop(ItemId.WitherSkeletonSkull, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'hoglin') {
      this.spawnDrop(ItemId.RawPorkchop, 2, mob.x, mob.y + 0.5, mob.z);
      this.spawnDrop(ItemId.Leather, 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'magma_cube') {
      this.spawnDrop(ItemId.BlazePowder, 1, mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.Slimeball, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'polar_bear') {
      this.spawnDrop(ItemId.RawCod, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'rabbit') {
      this.spawnDrop(ItemId.Leather, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'horse') {
      this.spawnDrop(ItemId.Leather, 2, mob.x, mob.y + 0.5, mob.z);
      if (mob.saddled) this.spawnDrop(ItemId.Saddle, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'panda') {
      this.spawnDrop(ItemId.Bamboo, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'turtle') {
      this.spawnDrop(ItemId.Prismarine, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'cat') {
      this.spawnDrop(ItemId.String, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'goat') {
      this.spawnDrop(ItemId.RawMutton, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'wither') {
      this.spawnDrop(ItemId.NetherStar, 1, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Diamond, 4, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'warden') {
      this.spawnDrop(ItemId.EchoShard, 2, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Sculk, 3, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Diamond, 2, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'creaking') {
      this.spawnDrop(ItemId.CreakingHeart, 1, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.PaleOakLog, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'shulker') {
      this.spawnDrop(ItemId.ShulkerShell, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'breeze') {
      this.spawnDrop(ItemId.BreezeRod, 2, mob.x, mob.y + 0.5, mob.z);
      if (Math.random() < 0.45) this.spawnDrop(ItemId.HeavyCore, 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'drowned') {
      this.spawnDrop(ItemId.RawCopper, 2, mob.x, mob.y + 0.5, mob.z);
      if (Math.random() < 0.25) this.spawnDrop(ItemId.Trident, 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'guardian') {
      this.spawnDrop(ItemId.Prismarine, 2, mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.RawCod, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'phantom') {
      this.spawnDrop(ItemId.Feather, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'pillager') {
      this.spawnDrop(ItemId.Emerald, 1, mob.x, mob.y + 0.5, mob.z);
      this.spawnDrop(ItemId.Arrow, 3, mob.x, mob.y + 0.5, mob.z);
      if (Math.random() < 0.18) this.spawnDrop(ItemId.Crossbow, 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'armadillo') {
      this.spawnDrop(ItemId.ArmadilloScute, 2, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'snow_golem') {
      this.spawnDrop(ItemId.Snowball, 4, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'camel') {
      this.spawnDrop(ItemId.Leather, 2, mob.x, mob.y + 0.6, mob.z);
      if (mob.saddled) this.spawnDrop(ItemId.Saddle, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'axolotl') {
      this.spawnDrop(ItemId.GlowBerries, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'frog') {
      this.spawnDrop(ItemId.Slimeball, 2, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'dragon') {
      this.spawnDrop(ItemId.DragonEgg, 1, mob.x, 26, mob.z);
      this.spawnDrop(ItemId.NetherStar, 1, mob.x, 26, mob.z);
      this.spawnDrop(ItemId.Diamond, 12, mob.x, 26, mob.z);
    } else if (mob.type === 'allay') {
      this.spawnDrop(ItemId.AmethystShard, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'bat') {
      this.spawnDrop(ItemId.Leather, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'cod' || mob.type === 'salmon' || mob.type === 'tropical_fish' || mob.type === 'pufferfish' || mob.type === 'dolphin') {
      this.spawnDrop(ItemId.RawCod, mob.type === 'dolphin' ? 2 : 1, mob.x, mob.y + 0.3, mob.z);
      if (Math.random() < 0.3) this.spawnDrop(ItemId.BoneMeal, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'squid') {
      this.spawnDrop(ItemId.Coal, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'glow_squid') {
      this.spawnDrop(ItemId.GlowBerries, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'tadpole') {
      this.spawnDrop(ItemId.Slimeball, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'donkey' || mob.type === 'mule' || mob.type === 'llama' || mob.type === 'trader_llama') {
      this.spawnDrop(ItemId.Leather, 2, mob.x, mob.y + 0.5, mob.z);
      if (mob.saddled) this.spawnDrop(ItemId.Saddle, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'ocelot') {
      this.spawnDrop(ItemId.String, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'parrot') {
      this.spawnDrop(ItemId.Feather, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'sniffer') {
      this.spawnDrop(ItemId.MossBlock, 2, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.WheatSeeds, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'wandering_trader') {
      this.spawnDrop(ItemId.Emerald, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'skeleton_horse') {
      this.spawnDrop(ItemId.Bone, 3, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'zombie_horse') {
      this.spawnDrop(ItemId.Leather, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'happy_ghast' || mob.type === 'ghastling') {
      this.spawnDrop(ItemId.GhastTear, 1, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.Snowball, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'strider') {
      this.spawnDrop(ItemId.String, 3, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'copper_golem') {
      this.spawnDrop(ItemId.CopperIngot, 3, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'cave_spider') {
      this.spawnDrop(ItemId.String, 2, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'nautilus' || mob.type === 'zombie_nautilus') {
      this.spawnDrop(ItemId.Prismarine, 1, mob.x, mob.y + 0.4, mob.z);
      this.spawnDrop(ItemId.RawCod, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'bogged' || mob.type === 'stray' || mob.type === 'parched') {
      this.spawnDrop(ItemId.Bone, 2, mob.x, mob.y + 0.5, mob.z);
      this.spawnDrop(ItemId.Arrow, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'husk' || mob.type === 'zombie_villager' || mob.type === 'camel_husk') {
      this.spawnDrop(ItemId.Carrot, 1, mob.x, mob.y + 0.5, mob.z);
      if (Math.random() < 0.3) this.spawnDrop(ItemId.IronIngot, 1, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'elder_guardian') {
      this.spawnDrop(ItemId.Prismarine, 4, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Diamond, 3, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Trident, 1, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'endermite') {
      this.spawnDrop(ItemId.EnderPearl, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'silverfish') {
      this.spawnDrop(ItemId.IronIngot, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'evoker') {
      this.spawnDrop(ItemId.TotemOfUndying, 1, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.Emerald, 3, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'vindicator') {
      this.spawnDrop(ItemId.Emerald, 2, mob.x, mob.y + 0.6, mob.z);
      if (Math.random() < 0.3) this.spawnDrop(ItemId.IronAxe, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'ravager') {
      this.spawnDrop(ItemId.Saddle, 1, mob.x, mob.y + 0.8, mob.z);
      this.spawnDrop(ItemId.Emerald, 4, mob.x, mob.y + 0.8, mob.z);
    } else if (mob.type === 'vex') {
      this.spawnDrop(ItemId.IronIngot, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'piglin_brute' || mob.type === 'zombified_piglin') {
      this.spawnDrop(ItemId.GoldIngot, mob.type === 'piglin_brute' ? 3 : 1, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.GoldNugget, 2, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'zoglin') {
      this.spawnDrop(ItemId.RawPorkchop, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'giant') {
      this.spawnDrop(ItemId.Diamond, 4, mob.x, mob.y + 2.0, mob.z);
      this.spawnDrop(ItemId.IronIngot, 6, mob.x, mob.y + 2.0, mob.z);
    } else if (mob.type === 'illusioner') {
      this.spawnDrop(ItemId.Emerald, 3, mob.x, mob.y + 0.6, mob.z);
      this.spawnDrop(ItemId.Bow, 1, mob.x, mob.y + 0.6, mob.z);
    } else if (mob.type === 'killer_bunny') {
      this.spawnDrop(ItemId.GoldenCarrot, 1, mob.x, mob.y + 0.3, mob.z);
      this.spawnDrop(ItemId.Emerald, 1, mob.x, mob.y + 0.3, mob.z);
    }
    return true;
  }

  update(
    dt: number,
    world: VoxelWorld,
    playerPos: THREE.Vector3,
    isNight: boolean,
    dayFactor: number,
    difficulty: Difficulty,
    onHitPlayer: (dmg: number) => void,
    onCollectDrop: (id: ItemId, count: number) => void,
    onExplode: (x: number, y: number, z: number, radius: number) => void,
    onPearlLand: (x: number, y: number, z: number) => void,
    onMobKilled?: (mob: MobEntity, xp: number) => void,
    onFishCaught?: (id: ItemId) => void,
    onBlockArrowHit?: (bx: number, by: number, bz: number) => void,
    onWindBurst?: (x: number, y: number, z: number, fromPlayer: boolean) => void
  ) {
    if (world.dimension === 'end') {
      if (difficulty !== 'peaceful' && this.mobs.length < 14 && Math.random() < dt * 0.45) {
        const ang = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 14;
        const sx = playerPos.x + Math.cos(ang) * r;
        const sz = playerPos.z + Math.sin(ang) * r;
        const sy = world.surfaceHeight(Math.floor(sx), Math.floor(sz));
        if (sy > 8) {
          const distCenter = Math.hypot(sx, sz);
          const ePick: MobType =
            distCenter > 42 && Math.random() < 0.42 ? 'shulker' : Math.random() < 0.14 ? 'endermite' : 'enderman';
          this.spawnMob(ePick, sx, sy + 0.1, sz);
        }
      }
    } else {
      const cap = world.dimension === 'nether' ? 14 : 24;
      if (this.mobs.length < cap && Math.random() < dt * 0.78) {
        const ang = Math.random() * Math.PI * 2;
        const r = 12 + Math.random() * 14;
        const sx = playerPos.x + Math.cos(ang) * r;
        const sz = playerPos.z + Math.sin(ang) * r;
        const bx = Math.floor(sx);
        const bz = Math.floor(sz);
        const sy = world.surfaceHeight(bx, bz);
        const biome = world.getBiomeAt(bx, bz);
        const surfBlock = world.get(bx, sy, bz);
        const aboveSurf = world.get(bx, sy + 1, bz);
        const isLavaSpot = surfBlock === ItemId.Lava || aboveSurf === ItemId.Lava;
        const isWaterSpot =
          world.dimension === 'overworld' &&
          (surfBlock === ItemId.Water || aboveSurf === ItemId.Water || world.isWater(bx, SEA, bz));

        if (world.dimension === 'overworld' && playerPos.y <= 15 && difficulty !== 'peaceful' && !this.mobs.some((m) => m.type === 'warden')) {
          const nearSculk = world.get(Math.floor(playerPos.x), Math.floor(playerPos.y - 1), Math.floor(playerPos.z)) === ItemId.Sculk;
          if (nearSculk && Math.random() < 0.25) {
            this.spawnMob('warden', playerPos.x + 6, Math.max(2, playerPos.y), playerPos.z + 6);
          }
        }
        if (world.dimension === 'overworld' && playerPos.y < SEA - 6 && Math.random() < 0.32) {
          const caveY = Math.max(2, Math.floor(playerPos.y));
          const cavePool: MobType[] =
            world.isWater(bx, caveY, bz)
              ? ['glow_squid', 'axolotl']
              : difficulty === 'peaceful'
              ? ['bat']
              : ['bat', 'cave_spider', 'silverfish', 'zombie', 'skeleton'];
          this.spawnMob(cavePool[(Math.random() * cavePool.length) | 0], sx, Math.max(2, playerPos.y), sz);
        } else if (world.dimension === 'nether') {
          if (difficulty !== 'peaceful') {
            const netherPool: MobType[] = isLavaSpot
              ? ['strider', 'ghast', 'blaze']
              : biome === 'Warped Forest'
              ? ['enderman', 'enderman', 'enderman', 'strider']
              : biome === 'Crimson Forest'
              ? ['hoglin', 'piglin', 'piglin_brute', 'zombified_piglin']
              : biome === 'Soul Sand Valley'
              ? ['skeleton', 'ghast', 'wither_skeleton', 'strider']
              : biome === 'Basalt Deltas'
              ? ['magma_cube', 'magma_cube', 'ghast', 'strider']
              : ['zombified_piglin', 'zombified_piglin', 'piglin', 'ghast', 'magma_cube', 'blaze'];
            const pick = netherPool[(Math.random() * netherPool.length) | 0];
            const spawnY = pick === 'ghast' || pick === 'blaze' ? sy + 2.2 : sy + 0.2;
            this.spawnMob(pick, sx, spawnY, sz);
          } else {
            this.spawnMob(isLavaSpot ? 'strider' : 'ghastling', sx, sy + 0.4, sz);
          }
        } else if (isWaterSpot) {
          if (biome === 'Coastal Shallows' || biome === 'Swamp') {
            const waterY = Math.max(2, Math.min(SEA - 0.55, sy + 0.65));
            const spawnHostileWater = isNight && difficulty !== 'peaceful' && biome === 'Coastal Shallows';
            const waterPool: MobType[] = spawnHostileWater
              ? ['drowned', 'drowned', 'squid', 'cod', 'salmon', 'pufferfish', 'guardian', 'zombie_nautilus']
              : biome === 'Swamp'
              ? ['tadpole', 'frog']
              : ['cod', 'salmon', 'tropical_fish', 'pufferfish', 'squid', 'dolphin', 'axolotl', 'nautilus'];
            this.spawnMob(waterPool[(Math.random() * waterPool.length) | 0], sx, waterY, sz);
          }
        } else if (!isLavaSpot && sy >= SEA - 1) {
          if (biome === 'Mushroom Fields') {
            this.spawnMob('mooshroom', sx, sy + 0.1, sz);
          } else {
            const spawnHostile = isNight && difficulty !== 'peaceful';
            if (spawnHostile) {
              const hostilePool: MobType[] =
                biome === 'Swamp'
                  ? ['slime', 'witch', 'bogged', 'zombie', 'creeper', 'skeleton']
                  : biome === 'Pale Garden'
                  ? ['creaking', 'creaking', 'zombie', 'skeleton', 'spider', 'creeper']
                  : biome === 'Coastal Shallows'
                  ? ['drowned', 'zombie', 'skeleton', 'creeper']
                  : biome === 'Snowy Taiga' || biome === 'Ice Spikes'
                  ? ['stray', 'stray', 'zombie', 'skeleton', 'creeper', 'spider']
                  : biome === 'Desert' || biome === 'Badlands'
                  ? ['husk', 'husk', 'parched', 'skeleton', 'creeper', 'spider']
                  : biome === 'Alpine Peaks'
                  ? ['skeleton', 'zombie', 'creeper', 'phantom', 'stray']
                  : ['zombie', 'zombie_villager', 'creeper', 'skeleton', 'spider', 'enderman', 'witch'];
              const pick = hostilePool[(Math.random() * hostilePool.length) | 0];
              const spawnY = pick === 'phantom' ? sy + 8 : sy + 0.1;
              this.spawnMob(pick, sx, spawnY, sz);
            } else {
              const passivePool: MobType[] =
                biome === 'Plains'
                  ? ['pig', 'sheep', 'chicken', 'cow', 'horse', 'donkey', 'rabbit', 'bee']
                  : biome === 'Oak Forest'
                  ? ['pig', 'sheep', 'chicken', 'cow', 'wolf', 'rabbit', 'bee']
                  : biome === 'Birch Forest'
                  ? ['pig', 'sheep', 'chicken', 'cow', 'rabbit', 'bee']
                  : biome === 'Cherry Grove'
                  ? ['sheep', 'pig', 'rabbit', 'bee']
                  : biome === 'Savanna'
                  ? ['armadillo', 'horse', 'donkey', 'llama', 'sheep', 'cow', 'pig', 'chicken']
                  : biome === 'Pale Garden'
                  ? []
                  : biome === 'Jungle'
                  ? ['panda', 'ocelot', 'parrot', 'chicken', 'pig', 'cow', 'sheep']
                  : biome === 'Snowy Taiga'
                  ? ['wolf', 'fox', 'rabbit', 'sheep', 'pig', 'cow']
                  : biome === 'Ice Spikes'
                  ? ['polar_bear', 'rabbit']
                  : biome === 'Alpine Peaks'
                  ? ['goat', 'rabbit']
                  : biome === 'Swamp'
                  ? ['frog', 'pig', 'sheep', 'cow', 'chicken']
                  : biome === 'Coastal Shallows'
                  ? ['turtle']
                  : biome === 'Desert'
                  ? ['camel', 'rabbit']
                  : biome === 'Badlands'
                  ? ['armadillo']
                  : ['pig', 'sheep', 'chicken', 'cow'];
              if (passivePool.length > 0) {
                const pick = passivePool[(Math.random() * passivePool.length) | 0];
                this.spawnMob(pick, sx, sy + 0.1, sz);
              }
            }
          }
        }
      }
    }

    // Update TNT fuses
    for (let i = this.tnts.length - 1; i >= 0; i--) {
      const t = this.tnts[i];
      t.fuse -= dt;
      t.vy -= 18 * dt;
      t.y += t.vy * dt;
      const gy = world.groundNear(t.x, t.z, t.y + 0.3) + 0.49;
      if (t.y <= gy) {
        t.y = gy;
        t.vy = 0;
      }
      t.mesh.position.set(t.x, t.y, t.z);
      t.mesh.scale.setScalar(1 + Math.sin(t.fuse * 24) * 0.08);
      if (t.fuse <= 0) {
        this.scene.remove(t.mesh);
        this.tnts.splice(i, 1);
        onExplode(t.x, t.y, t.z, 3.6);
      }
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const grav =
        p.kind === 'fireball' || p.kind === 'wind_charge' || p.kind === 'wither_skull' || p.kind === 'shulker_bullet' || p.kind === 'sonic_boom'
          ? 0
          : p.kind === 'pearl' || p.kind === 'potion'
          ? 14
          : 11;
      p.vy -= grav * dt;
      if (p.kind === 'shulker_bullet') {
        const homing = new THREE.Vector3(playerPos.x - p.x, playerPos.y + 1.0 - p.y, playerPos.z - p.z).normalize();
        p.vx += (homing.x * 8 - p.vx) * dt * 2.4;
        p.vy += (homing.y * 8 - p.vy) * dt * 2.4;
        p.vz += (homing.z * 8 - p.vz) * dt * 2.4;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      if (p.kind === 'arrow' || p.kind === 'sonic_boom') p.mesh.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      else p.mesh.rotation.y += dt * 8;

      let hit = false;
      const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
      if (p.kind === 'bobber' && world.isWater(bx, by, bz)) {
        const catchPool = [ItemId.RawCod, ItemId.RawCod, ItemId.LilyPad, ItemId.Bone, ItemId.Carrot, ItemId.MusicDisc];
        onFishCaught?.(catchPool[(Math.random() * catchPool.length) | 0]);
        hit = true;
      } else if (p.kind !== 'sonic_boom' && world.isSolidForPhysics(bx, by, bz)) {
        hit = true;
        if (p.kind === 'pearl') onPearlLand(p.x, p.y + 1.0, p.z);
        else if (p.kind === 'fireball' || p.kind === 'wither_skull') onExplode(p.x, p.y, p.z, 1.8);
        else if (p.kind === 'wind_charge') onWindBurst?.(p.x, p.y, p.z, p.fromPlayer);
        else if (p.kind === 'arrow') {
          sound.playArrowHit(Boolean(p.isTrident), { x: p.x, y: p.y, z: p.z, maxDist: 20 });
          if (p.fromPlayer) onBlockArrowHit?.(bx, by, bz);
        }
      } else {
        if (p.fromPlayer) {
          for (const m of this.mobs) {
            if (Math.hypot(m.x - p.x, m.y + m.height * 0.5 - p.y, m.z - p.z) < m.radius + 0.35) {
              const actualDmg = p.kind === 'snowball' ? (m.type === 'blaze' ? 4 : 0) : p.damage;
              if (actualDmg > 0 || p.kind === 'snowball' || p.kind === 'wind_charge') {
                const killed = this.damageMob(m, Math.max(0, actualDmg), p.x - p.vx, p.z - p.vz);
                if (killed) onMobKilled?.(m, m.type === 'dragon' || m.type === 'wither' || m.type === 'warden' ? 300 : 6);
              }
              if (p.kind === 'arrow') sound.playArrowHit(Boolean(p.isTrident), { x: p.x, y: p.y, z: p.z, maxDist: 20 });
              if (p.kind === 'fireball') onExplode(p.x, p.y, p.z, 1.4);
              if (p.kind === 'wind_charge') onWindBurst?.(p.x, p.y, p.z, true);
              hit = true;
              break;
            }
          }
        } else if (Math.hypot(playerPos.x - p.x, playerPos.y + 0.9 - p.y, playerPos.z - p.z) < 0.72) {
          if (p.kind === 'wind_charge') onWindBurst?.(p.x, p.y, p.z, false);
          if (p.kind === 'wither_skull') onExplode(p.x, p.y, p.z, 1.6);
          onHitPlayer(p.damage);
          hit = true;
        }
      }

      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update Mobs
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      const dx = playerPos.x - m.x;
      const dz = playerPos.z - m.z;
      const dist = Math.hypot(dx, dz);

      const isHostile =
        m.type === 'zombie' ||
        m.type === 'creeper' ||
        m.type === 'skeleton' ||
        m.type === 'spider' ||
        m.type === 'enderman' ||
        m.type === 'slime' ||
        m.type === 'witch' ||
        m.type === 'piglin' ||
        m.type === 'blaze' ||
        m.type === 'ghast' ||
        m.type === 'wither_skeleton' ||
        m.type === 'hoglin' ||
        m.type === 'magma_cube' ||
        m.type === 'dragon' ||
        m.type === 'wither' ||
        m.type === 'warden' ||
        m.type === 'creaking' ||
        m.type === 'shulker' ||
        m.type === 'breeze' ||
        m.type === 'drowned' ||
        m.type === 'guardian' ||
        m.type === 'phantom' ||
        m.type === 'pillager' ||
        m.type === 'bogged' ||
        m.type === 'stray' ||
        m.type === 'parched' ||
        m.type === 'husk' ||
        m.type === 'zombie_villager' ||
        m.type === 'elder_guardian' ||
        m.type === 'endermite' ||
        m.type === 'silverfish' ||
        m.type === 'evoker' ||
        m.type === 'vindicator' ||
        m.type === 'ravager' ||
        m.type === 'vex' ||
        m.type === 'piglin_brute' ||
        m.type === 'zoglin' ||
        m.type === 'camel_husk' ||
        m.type === 'zombie_nautilus' ||
        m.type === 'giant' ||
        m.type === 'illusioner' ||
        m.type === 'killer_bunny';

      if (
        m.hp <= 0 ||
        (!m.tamed && dist > 42 && m.type !== 'dragon' && m.type !== 'wither' && m.type !== 'warden' && m.type !== 'elder_guardian') ||
        (isHostile && difficulty === 'peaceful' && m.type !== 'dragon')
      ) {
        this.scene.remove(m.group);
        this.mobs.splice(i, 1);
        continue;
      }

      if (
        (m.type === 'zombie' || m.type === 'zombie_villager' || m.type === 'skeleton' || m.type === 'bogged' || m.type === 'stray' || m.type === 'phantom') &&
        world.dimension === 'overworld' &&
        dayFactor > 0.78
      ) {
        m.hp -= 2.5 * dt;
        m.hurtTimer = 0.15;
      }

      if (m.type === 'dragon') {
        m.walkPhase += dt * 0.45;
        const orbR = 16 + Math.sin(m.walkPhase * 1.4) * 5;
        const tx = Math.cos(m.walkPhase) * orbR;
        const tz = Math.sin(m.walkPhase) * orbR;
        const ty = 29 + Math.sin(m.walkPhase * 2) * 3;
        m.x += (tx - m.x) * dt * 2.0;
        m.y += (ty - m.y) * dt * 2.0;
        m.z += (tz - m.z) * dt * 2.0;
        m.group.position.set(m.x, m.y, m.z);
        m.group.rotation.y = Math.atan2(tx - m.x, tz - m.z);
        if (m.wings.length >= 2) {
          const flap = Math.sin(m.walkPhase * 12) * 0.55;
          m.wings[0].rotation.z = flap;
          m.wings[1].rotation.z = -flap;
        }
        m.attackCooldown = Math.max(0, m.attackCooldown - dt);
        if (m.attackCooldown <= 0 && dist < 38) {
          m.attackCooldown = 3.2;
          const aimDir = new THREE.Vector3(playerPos.x - m.x, playerPos.y + 1.0 - m.y, playerPos.z - m.z).normalize();
          this.spawnFireball(new THREE.Vector3(m.x, m.y, m.z), aimDir, 15, 5, true);
          sound.playDragonRoar({ x: m.x, y: m.y, z: m.z, maxDist: 56 });
        }
        continue;
      }

      let dirX = 0;
      let dirZ = 0;
      let speed = 0.7;

      // Iron Golem, Snow Golem & Copper Golem defend against nearby monsters!
      let monsterTarget: MobEntity | null = null;
      if (m.type === 'iron_golem' || m.type === 'snow_golem' || m.type === 'copper_golem') {
        let bestMD = 14;
        for (const other of this.mobs) {
          if (other.id === m.id || other.hp <= 0) continue;
          if (
            other.type === 'zombie' ||
            other.type === 'zombie_villager' ||
            other.type === 'husk' ||
            other.type === 'creeper' ||
            other.type === 'skeleton' ||
            other.type === 'bogged' ||
            other.type === 'stray' ||
            other.type === 'parched' ||
            other.type === 'spider' ||
            other.type === 'cave_spider' ||
            other.type === 'slime' ||
            other.type === 'witch' ||
            other.type === 'wither_skeleton' ||
            other.type === 'hoglin' ||
            other.type === 'zoglin' ||
            other.type === 'magma_cube' ||
            other.type === 'drowned' ||
            other.type === 'pillager' ||
            other.type === 'vindicator' ||
            other.type === 'evoker' ||
            other.type === 'ravager' ||
            other.type === 'vex' ||
            other.type === 'breeze' ||
            other.type === 'creaking' ||
            other.type === 'phantom' ||
            other.type === 'wither' ||
            other.type === 'silverfish' ||
            other.type === 'endermite'
          ) {
            const md = Math.hypot(other.x - m.x, other.z - m.z);
            if (md < bestMD) {
              bestMD = md;
              monsterTarget = other;
            }
          }
        }
      }

      const chases =
        !m.tamed &&
        ((m.type === 'zombie' ||
          m.type === 'zombie_villager' ||
          m.type === 'husk' ||
          m.type === 'creeper' ||
          m.type === 'skeleton' ||
          m.type === 'bogged' ||
          m.type === 'stray' ||
          m.type === 'parched' ||
          m.type === 'slime' ||
          m.type === 'witch' ||
          m.type === 'piglin' ||
          m.type === 'piglin_brute' ||
          m.type === 'blaze' ||
          m.type === 'ghast' ||
          m.type === 'wither_skeleton' ||
          m.type === 'hoglin' ||
          m.type === 'zoglin' ||
          m.type === 'magma_cube' ||
          m.type === 'wither' ||
          m.type === 'warden' ||
          m.type === 'creaking' ||
          m.type === 'breeze' ||
          m.type === 'drowned' ||
          m.type === 'guardian' ||
          m.type === 'elder_guardian' ||
          m.type === 'phantom' ||
          m.type === 'pillager' ||
          m.type === 'evoker' ||
          m.type === 'vindicator' ||
          m.type === 'ravager' ||
          m.type === 'vex' ||
          m.type === 'endermite' ||
          m.type === 'silverfish' ||
          m.type === 'camel_husk' ||
          m.type === 'zombie_nautilus' ||
          m.type === 'giant' ||
          m.type === 'illusioner' ||
          m.type === 'killer_bunny' ||
          ((m.type === 'spider' || m.type === 'cave_spider') && (isNight || m.aggro)) ||
          ((m.type === 'enderman' ||
            m.type === 'wolf' ||
            m.type === 'bee' ||
            m.type === 'polar_bear' ||
            m.type === 'goat' ||
            m.type === 'dolphin' ||
            m.type === 'llama' ||
            m.type === 'trader_llama' ||
            m.type === 'zombified_piglin' ||
            m.type === 'nautilus') &&
            m.aggro)) &&
          dist < 30);

      if (m.type === 'shulker') {
        dirX = dx / (dist || 1);
        dirZ = dz / (dist || 1);
        speed = 0;
      } else if (monsterTarget) {
        const mdx = monsterTarget.x - m.x;
        const mdz = monsterTarget.z - m.z;
        const md = Math.hypot(mdx, mdz) || 1;
        dirX = mdx / md;
        dirZ = mdz / md;
        speed = m.type === 'snow_golem' ? 1.2 : m.type === 'copper_golem' ? 1.6 : 1.9;
        if (m.type === 'snow_golem' && md < 12 && m.attackCooldown <= 0) {
          m.attackCooldown = 1.4;
          const aim = new THREE.Vector3(mdx, monsterTarget.y + 0.8 - (m.y + 1.2), mdz).normalize();
          this.spawnSnowball(new THREE.Vector3(m.x, m.y + 1.2, m.z), aim, true, 16);
        } else if ((m.type === 'iron_golem' || m.type === 'copper_golem') && md < 1.9 && m.attackCooldown <= 0) {
          m.attackCooldown = 1.1;
          const killed = this.damageMob(monsterTarget, m.type === 'copper_golem' ? 5 : 12, m.x, m.z);
          if (killed) onMobKilled?.(monsterTarget, 4);
        }
      } else if (m.tamed) {
        if (dist > 3.2) {
          dirX = dx / dist;
          dirZ = dz / dist;
          speed = 3.0;
        }
      } else if (chases) {
        dirX = dx / (dist || 1);
        dirZ = dz / (dist || 1);
        if (
          (m.type === 'skeleton' ||
            m.type === 'bogged' ||
            m.type === 'stray' ||
            m.type === 'parched' ||
            m.type === 'witch' ||
            m.type === 'blaze' ||
            m.type === 'ghast' ||
            m.type === 'pillager' ||
            m.type === 'evoker' ||
            m.type === 'illusioner' ||
            m.type === 'llama' ||
            m.type === 'trader_llama' ||
            m.type === 'breeze' ||
            m.type === 'wither') &&
          dist < 9
        ) {
          dirX = -dz / (dist || 1);
          dirZ = dx / (dist || 1);
        }
        speed =
          m.type === 'spider' ||
          m.type === 'cave_spider' ||
          m.type === 'enderman' ||
          m.type === 'bee' ||
          m.type === 'hoglin' ||
          m.type === 'zoglin' ||
          m.type === 'phantom' ||
          m.type === 'breeze' ||
          m.type === 'vindicator' ||
          m.type === 'vex' ||
          m.type === 'killer_bunny'
            ? 3.0
            : m.type === 'warden' || m.type === 'creaking' || m.type === 'ravager' || m.type === 'piglin_brute'
            ? 2.7
            : difficulty === 'hard'
            ? 2.4
            : difficulty === 'easy'
            ? 1.65
            : 2.0;
      } else {
        m.wanderAngle += (Math.random() - 0.5) * 1.6 * dt;
        dirX = Math.cos(m.wanderAngle);
        dirZ = Math.sin(m.wanderAngle);
        speed =
          m.type === 'fox' ||
          m.type === 'bee' ||
          m.type === 'rabbit' ||
          m.type === 'horse' ||
          m.type === 'donkey' ||
          m.type === 'mule' ||
          m.type === 'skeleton_horse' ||
          m.type === 'zombie_horse' ||
          m.type === 'cat' ||
          m.type === 'ocelot' ||
          m.type === 'camel' ||
          m.type === 'axolotl' ||
          m.type === 'dolphin' ||
          m.type === 'allay' ||
          m.type === 'parrot'
            ? 1.45
            : m.type === 'turtle' || m.type === 'armadillo' || m.type === 'sniffer'
            ? 0.5
            : m.type === 'chicken' || m.type === 'frog' || m.type === 'bat'
            ? 1.05
            : 0.7;
      }

      if (
        m.type === 'blaze' ||
        m.type === 'ghast' ||
        m.type === 'happy_ghast' ||
        m.type === 'ghastling' ||
        m.type === 'bee' ||
        m.type === 'wither' ||
        m.type === 'phantom' ||
        m.type === 'allay' ||
        m.type === 'bat' ||
        m.type === 'parrot' ||
        m.type === 'vex'
      ) {
        m.x += dirX * speed * dt;
        m.z += dirZ * speed * dt;
        const hover =
          m.type === 'ghast'
            ? 6
            : m.type === 'happy_ghast'
            ? 5.2
            : m.type === 'ghastling'
            ? 2.6
            : m.type === 'wither'
            ? 4.2
            : m.type === 'phantom'
            ? dist < 4
              ? 1.8
              : 7.5
            : m.type === 'bee' || m.type === 'allay' || m.type === 'vex'
            ? 1.2 + Math.sin(m.walkPhase * 1.5) * 0.25
            : m.type === 'bat' || m.type === 'parrot'
            ? 2.0 + Math.sin(m.walkPhase * 1.2) * 0.4
            : 2.5;
        const targetH = world.groundNear(m.x, m.z, m.y + 2) + hover;
        m.y += (targetH - m.y) * dt * 2.0;
      } else if (m.type === 'shulker') {
        // Stationary turret on End blocks
      } else {
        const stepX = m.x + dirX * speed * dt;
        const stepZ = m.z + dirZ * speed * dt;
        const blockedLow = world.isSolidForPhysics(Math.floor(stepX), Math.floor(m.y + 0.35), Math.floor(stepZ));
        const blockedHigh = world.isSolidForPhysics(Math.floor(stepX), Math.floor(m.y + 1.15), Math.floor(stepZ));
        if (!blockedLow && !blockedHigh) {
          m.x = stepX;
          m.z = stepZ;
        } else if (!blockedHigh && m.vy === 0) {
          m.vy = m.type === 'goat' || m.type === 'breeze' ? 7.8 : 6.8;
        } else {
          m.wanderAngle += Math.PI * 0.6;
        }

        const inWater = world.isWater(Math.floor(m.x), Math.floor(m.y + 0.2), Math.floor(m.z));
        const inLava = m.type === 'strider' && world.get(Math.floor(m.x), Math.floor(m.y - 0.1), Math.floor(m.z)) === ItemId.Lava;
        const gy = world.groundNear(m.x, m.z, m.y + 0.6);

        if ((m.type === 'slime' || m.type === 'magma_cube') && m.vy === 0 && Math.random() < dt * 2.2) m.vy = 5.4;
        if ((m.type === 'rabbit' || m.type === 'killer_bunny' || m.type === 'frog') && m.vy === 0 && Math.random() < dt * 2.4) m.vy = 4.9;
        if (m.type === 'breeze' && m.vy === 0 && Math.random() < dt * 2.5) m.vy = 7.4;
        if (m.type === 'goat' && m.vy === 0 && Math.random() < dt * 0.85) m.vy = 6.6;
        const isAquatic =
          m.type === 'guardian' ||
          m.type === 'elder_guardian' ||
          m.type === 'axolotl' ||
          m.type === 'drowned' ||
          m.type === 'cod' ||
          m.type === 'salmon' ||
          m.type === 'tropical_fish' ||
          m.type === 'pufferfish' ||
          m.type === 'squid' ||
          m.type === 'glow_squid' ||
          m.type === 'tadpole' ||
          m.type === 'dolphin' ||
          m.type === 'nautilus' ||
          m.type === 'zombie_nautilus';
        if (inLava) {
          m.vy = 0;
        } else if (inWater && !isAquatic) {
          m.vy = Math.min(2.4, m.vy + 14 * dt);
        } else if (inWater) {
          m.vy = Math.min(1.6, Math.max(-1.0, m.vy + Math.sin(m.walkPhase) * 2 * dt));
        } else {
          m.vy -= 20 * dt;
        }
        m.y += m.vy * dt;
        if (m.y <= gy) {
          m.y = gy;
          m.vy = 0;
        }
        if (m.y >= H - 1) m.y = H - 1;
      }

      m.group.position.set(m.x, m.y, m.z);
      m.group.rotation.y = Math.atan2(dirX, dirZ);

      m.walkPhase += dt * Math.max(0.6, speed) * 6.5;
      m.legs.forEach((leg, idx) => {
        if (m.type === 'spider') leg.rotation.y = Math.sin(m.walkPhase + idx) * 0.35;
        else leg.rotation.x = Math.sin(m.walkPhase + (idx % 2 === 0 ? 0 : Math.PI)) * 0.65;
      });
      if (m.tail) {
        if ((m.type === 'wolf' || m.type === 'cat') && m.tamed) {
          m.tail.rotation.x = 1.05;
          m.tail.rotation.y = Math.sin(m.walkPhase * 2.2) * 0.35;
        } else {
          m.tail.rotation.y = Math.sin(m.walkPhase * 0.8) * 0.22;
        }
      }
      if (m.wings.length > 0) {
        if (m.type === 'bee' || m.type === 'phantom' || m.type === 'allay' || m.type === 'bat' || m.type === 'parrot' || m.type === 'vex') {
          const flap = Math.sin(m.walkPhase * (m.type === 'bee' || m.type === 'allay' || m.type === 'vex' ? 8.0 : 3.2)) * 0.55;
          m.wings[0].rotation.z = flap;
          m.wings[1].rotation.z = -flap;
        } else {
          const flap = m.vy !== 0 ? Math.sin(m.walkPhase * 3.5) * 0.7 : Math.sin(m.walkPhase * 0.6) * 0.1;
          m.wings[0].rotation.z = -Math.abs(flap);
          m.wings[1].rotation.z = Math.abs(flap);
        }
      }
      if (m.arms.length > 0 && m.type === 'blaze') {
        m.arms.forEach((rod, idx) => {
          const a = m.id + m.walkPhase * 0.8 + (idx / 8) * Math.PI * 2;
          const rOff = idx % 2 === 0 ? 0.36 : 0.5;
          rod.position.set(Math.cos(a) * rOff, 0.8 + (idx % 2) * 0.25 + Math.sin(a * 2) * 0.1, Math.sin(a) * rOff);
        });
      } else if (m.arms.length > 0 && m.type === 'breeze') {
        m.arms[0].rotation.y += dt * 4.5;
        m.arms[1].rotation.y -= dt * 5.8;
      } else if (
        m.arms.length > 0 &&
        (m.type === 'iron_golem' ||
          m.type === 'copper_golem' ||
          m.type === 'piglin' ||
          m.type === 'zombified_piglin' ||
          m.type === 'piglin_brute' ||
          m.type === 'wither_skeleton' ||
          m.type === 'warden' ||
          m.type === 'pillager' ||
          m.type === 'vindicator' ||
          m.type === 'allay' ||
          m.type === 'vex')
      ) {
        m.arms[0].rotation.x = Math.sin(m.walkPhase) * 0.55;
        m.arms[1].rotation.x = -Math.sin(m.walkPhase) * 0.55;
      } else if (m.arms.length > 0 && m.type !== 'enderman') {
        m.arms[0].rotation.x = -1.42 + Math.sin(m.walkPhase * 0.5) * 0.14;
        m.arms[1].rotation.x = -1.42 - Math.sin(m.walkPhase * 0.5) * 0.14;
      }

      if (m.type === 'illusioner') {
        m.group.visible = Math.sin(m.walkPhase * 2.2) > -0.65;
      }

      if (m.type === 'creeper') {
        if (dist < 2.6 && Math.abs(playerPos.y - m.y) < 2.0) {
          m.fuseTimer += dt;
          m.group.scale.setScalar(1 + Math.sin(m.fuseTimer * 28) * 0.1 + m.fuseTimer * 0.16);
          if (m.fuseTimer >= 1.5) {
            this.scene.remove(m.group);
            this.mobs.splice(i, 1);
            onExplode(m.x, m.y + 0.6, m.z, 3.2);
            continue;
          }
        } else {
          m.fuseTimer = Math.max(0, m.fuseTimer - dt * 1.5);
          m.group.scale.setScalar(1);
        }
      } else {
        m.hurtTimer = Math.max(0, m.hurtTimer - dt);
        const squash = m.hurtTimer > 0 ? 0.86 : 1;
        m.group.scale.set(1 + (1 - squash) * 0.3, squash, 1 + (1 - squash) * 0.3);
      }

      m.callTimer -= dt;
      if (m.callTimer <= 0) {
        m.callTimer = 5 + Math.random() * 10;
        const maxCallDist = m.type === 'ghast' || m.type === 'warden' || m.type === 'wither' ? 32 : 16;
        if (dist < maxCallDist) {
          sound.playMobCall(m.type, { x: m.x, y: m.y + m.height * 0.5, z: m.z, maxDist: maxCallDist });
        }
      }

      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (
        (m.type === 'skeleton' ||
          m.type === 'bogged' ||
          m.type === 'stray' ||
          m.type === 'parched' ||
          m.type === 'pillager' ||
          m.type === 'illusioner' ||
          m.type === 'evoker' ||
          ((m.type === 'llama' || m.type === 'trader_llama') && m.aggro) ||
          m.type === 'witch' ||
          m.type === 'blaze' ||
          m.type === 'ghast' ||
          m.type === 'wither' ||
          m.type === 'shulker' ||
          m.type === 'breeze' ||
          ((m.type === 'warden' || m.type === 'elder_guardian') && dist > 3.2)) &&
        dist < 20 &&
        dist > 2.0 &&
        m.attackCooldown <= 0
      ) {
        m.attackCooldown =
          m.type === 'wither' ? 1.6 : m.type === 'warden' ? 4.2 : m.type === 'evoker' ? 3.8 : difficulty === 'hard' ? 1.8 : 2.6;
        const aimDir = new THREE.Vector3(playerPos.x - m.x, playerPos.y + 1.1 - (m.y + 1.4), playerPos.z - m.z).normalize();
        const shootOrig = new THREE.Vector3(m.x, m.y + (m.type === 'wither' ? 2.4 : m.type === 'warden' ? 1.7 : 1.4), m.z);
        if (
          m.type === 'skeleton' ||
          m.type === 'bogged' ||
          m.type === 'stray' ||
          m.type === 'parched' ||
          m.type === 'pillager' ||
          m.type === 'illusioner'
        ) {
          this.spawnArrow(shootOrig, aimDir, 14, false, difficulty === 'hard' ? 4 : 3);
        } else if (m.type === 'evoker') {
          if (this.mobs.filter((v) => v.type === 'vex').length < 3) {
            this.spawnMob('vex', m.x + (Math.random() - 0.5) * 2, m.y + 1.2, m.z + (Math.random() - 0.5) * 2);
          } else {
            this.spawnSonicBoom(shootOrig, aimDir, 5);
          }
        } else if (m.type === 'llama' || m.type === 'trader_llama') {
          this.spawnSnowball(shootOrig, aimDir, false, 15);
        } else if (m.type === 'witch') {
          this.spawnPotionProjectile(shootOrig, aimDir, difficulty === 'hard' ? 5 : 3);
        } else if (m.type === 'wither') {
          this.spawnWitherSkull(shootOrig, aimDir, difficulty === 'hard' ? 8 : 6);
        } else if (m.type === 'shulker') {
          this.spawnShulkerBullet(shootOrig, aimDir, 4);
        } else if (m.type === 'breeze') {
          this.spawnWindCharge(shootOrig, aimDir, false, 15);
        } else if (m.type === 'warden' || m.type === 'elder_guardian') {
          this.spawnSonicBoom(shootOrig, aimDir, m.type === 'elder_guardian' ? 6 : difficulty === 'hard' ? 10 : 7);
          sound.playWardenSonicBoom({ x: m.x, y: m.y + 1.5, z: m.z, maxDist: 36 });
        } else {
          this.spawnFireball(shootOrig, aimDir, 11, m.type === 'ghast' ? 5 : 4);
        }
      } else if (
        (m.type === 'zombie' ||
          m.type === 'zombie_villager' ||
          m.type === 'husk' ||
          m.type === 'spider' ||
          m.type === 'cave_spider' ||
          m.type === 'slime' ||
          m.type === 'piglin' ||
          m.type === 'piglin_brute' ||
          m.type === 'wither_skeleton' ||
          m.type === 'hoglin' ||
          m.type === 'zoglin' ||
          m.type === 'magma_cube' ||
          m.type === 'warden' ||
          m.type === 'creaking' ||
          m.type === 'drowned' ||
          m.type === 'guardian' ||
          m.type === 'elder_guardian' ||
          m.type === 'phantom' ||
          m.type === 'vindicator' ||
          m.type === 'ravager' ||
          m.type === 'vex' ||
          m.type === 'endermite' ||
          m.type === 'silverfish' ||
          m.type === 'camel_husk' ||
          m.type === 'zombie_nautilus' ||
          m.type === 'giant' ||
          m.type === 'killer_bunny' ||
          m.type === 'pufferfish' ||
          ((m.type === 'enderman' ||
            m.type === 'wolf' ||
            m.type === 'bee' ||
            m.type === 'polar_bear' ||
            m.type === 'goat' ||
            m.type === 'dolphin' ||
            m.type === 'zombified_piglin' ||
            m.type === 'nautilus') &&
            m.aggro &&
            !m.tamed)) &&
        dist < (m.type === 'warden' || m.type === 'giant' || m.type === 'ravager' ? 2.6 : 1.45) &&
        Math.abs(playerPos.y - m.y) < (m.type === 'giant' ? 4.5 : 2.2) &&
        m.attackCooldown <= 0
      ) {
        m.attackCooldown = 1.1;
        const baseDmg =
          m.type === 'warden' || m.type === 'giant'
            ? 11
            : m.type === 'ravager' || m.type === 'piglin_brute' || m.type === 'vindicator'
            ? 8
            : m.type === 'hoglin' || m.type === 'zoglin' || m.type === 'wither_skeleton' || m.type === 'creaking' || m.type === 'elder_guardian' || m.type === 'killer_bunny'
            ? 6
            : m.type === 'enderman' || m.type === 'piglin' || m.type === 'zombified_piglin' || m.type === 'polar_bear' || m.type === 'guardian'
            ? 5
            : 3;
        const dmg = difficulty === 'hard' ? baseDmg + 2 : difficulty === 'easy' ? Math.max(1, baseDmg - 1) : baseDmg;
        onHitPlayer(dmg);
      }
    }

    // Update Dropped Items
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.vy -= 16 * dt;
      const nx = d.x + d.vx * dt;
      const nz = d.z + d.vz * dt;
      if (!world.isSolidForPhysics(Math.floor(nx), Math.floor(d.y + 0.15), Math.floor(nz))) {
        d.x = nx;
        d.z = nz;
      }
      d.vx *= 0.9;
      d.vz *= 0.9;

      const gy = world.groundNear(d.x, d.z, d.y + 0.3) + 0.18;
      d.y += d.vy * dt;
      if (d.y <= gy) {
        d.y = gy;
        d.vy = 0;
      }

      const distToPlayer = Math.hypot(playerPos.x - d.x, playerPos.y + 0.8 - d.y, playerPos.z - d.z);
      if (d.age > 0.85 && distToPlayer < 1.6) {
        d.x += ((playerPos.x - d.x) / distToPlayer) * 7 * dt;
        d.y += ((playerPos.y + 0.8 - d.y) / distToPlayer) * 7 * dt;
        d.z += ((playerPos.z - d.z) / distToPlayer) * 7 * dt;
      }

      if (d.age > 0.85 && distToPlayer < 0.9) {
        onCollectDrop(d.itemId, d.count);
        this.scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        this.drops.splice(i, 1);
        continue;
      }

      if (d.age > 90) {
        this.scene.remove(d.mesh);
        (d.mesh.material as THREE.Material).dispose();
        this.drops.splice(i, 1);
        continue;
      }

      d.mesh.position.set(d.x, d.y + Math.sin(d.age * 4) * 0.06, d.z);
      d.mesh.rotation.y += dt * 2.2;
    }
  }
}
