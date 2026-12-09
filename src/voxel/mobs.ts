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
  | 'goat';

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
  kind: 'arrow' | 'pearl' | 'fireball' | 'bobber' | 'potion';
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
    sound.playFuse();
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

  spawnMob(type: MobType, x: number, y: number, z: number): MobEntity {
    const group = new THREE.Group();
    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    let head = new THREE.Group();
    let tail: THREE.Group | undefined;
    const woolParts: THREE.Object3D[] = [];
    let collarMesh: THREE.Object3D | undefined;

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
      group.add(body, ruff, collar, tail, head);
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
      group.add(body, neck, tail, head);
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

  tryFeedOrBreed(mob: MobEntity, heldId: ItemId): 'tamed' | 'sheared' | 'healed' | 'milked' | 'honey' | null {
    if (mob.type === 'wolf' && heldId === ItemId.Bone && !mob.tamed) {
      mob.tamed = true;
      mob.aggro = false;
      mob.hp = mob.maxHp;
      if (mob.collarMesh) mob.collarMesh.visible = true;
      sound.playPickup();
      return 'tamed';
    }
    if (mob.type === 'cat' && heldId === ItemId.RawCod && !mob.tamed) {
      mob.tamed = true;
      mob.aggro = false;
      mob.hp = mob.maxHp;
      if (mob.collarMesh) mob.collarMesh.visible = true;
      sound.playMobCall('cat');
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
      ((mob.type === 'pig' || mob.type === 'cow' || mob.type === 'sheep' || mob.type === 'fox' || mob.type === 'goat' || mob.type === 'horse') &&
        (heldId === ItemId.Wheat || heldId === ItemId.Carrot || heldId === ItemId.SweetBerries || heldId === ItemId.Apple)) ||
      (mob.type === 'panda' && heldId === ItemId.Bamboo) ||
      (mob.type === 'rabbit' && heldId === ItemId.Carrot)
    ) {
      mob.hp = Math.min(mob.maxHp, mob.hp + 4);
      sound.playEat();
      return 'healed';
    }
    return null;
  }

  damageMob(mob: MobEntity, dmg: number, fromX: number, fromZ: number): boolean {
    mob.hp -= dmg;
    mob.hurtTimer = 0.28;
    const dx = mob.x - fromX;
    const dz = mob.z - fromZ;
    const d = Math.hypot(dx, dz) || 1;
    if (mob.type !== 'dragon' && mob.type !== 'iron_golem') {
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
      mob.type === 'goat'
    ) {
      mob.aggro = true;
    }
    sound.playHit();
    if (mob.hp > 0) {
      sound.playMobHurt(mob.type);
      return false;
    }

    sound.playMobDeath(mob.type);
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
      const drops = [ItemId.PotionHealing, ItemId.RedstoneDust, ItemId.Glowstone, ItemId.Glass];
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
      if (Math.random() < 0.14) this.spawnDrop(ItemId.NetherStar, 1, mob.x, mob.y + 0.6, mob.z);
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
    } else if (mob.type === 'panda') {
      this.spawnDrop(ItemId.Bamboo, 2, mob.x, mob.y + 0.5, mob.z);
    } else if (mob.type === 'turtle') {
      this.spawnDrop(ItemId.Prismarine, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'cat') {
      this.spawnDrop(ItemId.String, 1, mob.x, mob.y + 0.3, mob.z);
    } else if (mob.type === 'goat') {
      this.spawnDrop(ItemId.RawMutton, 1, mob.x, mob.y + 0.4, mob.z);
    } else if (mob.type === 'dragon') {
      this.spawnDrop(ItemId.DragonEgg, 1, mob.x, 26, mob.z);
      this.spawnDrop(ItemId.NetherStar, 1, mob.x, 26, mob.z);
      this.spawnDrop(ItemId.Diamond, 12, mob.x, 26, mob.z);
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
    onBlockArrowHit?: (bx: number, by: number, bz: number) => void
  ) {

    if (world.dimension === 'end') {
      if (!this.mobs.some((m) => m.type === 'dragon')) {
        // Controlled from engine when entering The End
      }
    } else {
      const cap = world.dimension === 'nether' ? 10 : 18;
      if (this.mobs.length < cap && Math.random() < dt * 0.72) {
        const ang = Math.random() * Math.PI * 2;
        const r = 10 + Math.random() * 14;
        const sx = playerPos.x + Math.cos(ang) * r;
        const sz = playerPos.z + Math.sin(ang) * r;
        const sy = world.surfaceHeight(Math.floor(sx), Math.floor(sz));
        if (sy > SEA || world.dimension === 'nether') {
          const biome = world.getBiomeAt(Math.floor(sx), Math.floor(sz));
          if (world.dimension === 'nether') {
            if (difficulty !== 'peaceful') {
              const pool: MobType[] = ['piglin', 'piglin', 'blaze', 'ghast', 'wither_skeleton', 'wither_skeleton', 'hoglin', 'magma_cube', 'enderman'];
              this.spawnMob(pool[(Math.random() * pool.length) | 0], sx, sy + 0.2, sz);
            }
          } else if (biome === 'Mushroom Fields') {
            this.spawnMob('mooshroom', sx, sy + 0.1, sz);
          } else {
            const spawnHostile = isNight && difficulty !== 'peaceful';
            if (spawnHostile) {
              const hostilePool: MobType[] =
                biome === 'Swamp'
                  ? ['slime', 'witch', 'zombie', 'creeper', 'skeleton']
                  : ['zombie', 'creeper', 'skeleton', 'spider', 'enderman', 'witch'];
              this.spawnMob(hostilePool[(Math.random() * hostilePool.length) | 0], sx, sy + 0.1, sz);
            } else {
              const passivePool: MobType[] =
                biome === 'Plains'
                  ? ['pig', 'sheep', 'chicken', 'cow', 'horse', 'rabbit', 'cat', 'villager', 'bee', 'iron_golem']
                  : biome === 'Oak Forest' || biome === 'Birch Forest'
                  ? ['pig', 'sheep', 'wolf', 'fox', 'bee', 'chicken', 'rabbit']
                  : biome === 'Jungle'
                  ? ['panda', 'panda', 'chicken', 'pig', 'cat']
                  : biome === 'Snowy Taiga' || biome === 'Ice Spikes'
                  ? ['polar_bear', 'wolf', 'fox', 'rabbit', 'sheep']
                  : biome === 'Alpine Peaks'
                  ? ['goat', 'goat', 'sheep', 'wolf']
                  : biome === 'Coastal Shallows'
                  ? ['turtle', 'turtle', 'chicken', 'pig']
                  : biome === 'Desert' || biome === 'Badlands'
                  ? ['rabbit', 'rabbit', 'chicken']
                  : ['pig', 'sheep', 'chicken', 'cow'];
              this.spawnMob(passivePool[(Math.random() * passivePool.length) | 0], sx, sy + 0.1, sz);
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
      const grav = p.kind === 'fireball' ? 0 : p.kind === 'pearl' || p.kind === 'potion' ? 14 : 11;
      p.vy -= grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      if (p.kind === 'arrow') p.mesh.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      else p.mesh.rotation.y += dt * 8;

      let hit = false;
      const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
      if (p.kind === 'bobber' && world.isWater(bx, by, bz)) {
        const catchPool = [ItemId.RawCod, ItemId.RawCod, ItemId.LilyPad, ItemId.Bone, ItemId.Carrot, ItemId.MusicDisc];
        onFishCaught?.(catchPool[(Math.random() * catchPool.length) | 0]);
        hit = true;
      } else if (world.isSolidForPhysics(bx, by, bz)) {
        hit = true;
        if (p.kind === 'pearl') onPearlLand(p.x, p.y + 1.0, p.z);
        else if (p.kind === 'fireball') onExplode(p.x, p.y, p.z, 1.8);
        else if (p.kind === 'arrow') {
          sound.playArrowHit(Boolean(p.isTrident));
          if (p.fromPlayer) onBlockArrowHit?.(bx, by, bz);
        }
      } else if (p.kind === 'arrow' || p.kind === 'fireball' || p.kind === 'potion') {
        if (p.fromPlayer) {
          for (const m of this.mobs) {
            if (Math.hypot(m.x - p.x, m.y + m.height * 0.5 - p.y, m.z - p.z) < m.radius + 0.35) {
              const killed = this.damageMob(m, p.damage, p.x - p.vx, p.z - p.vz);
              if (killed) onMobKilled?.(m, m.type === 'dragon' ? 300 : 6);
              if (p.kind === 'arrow') sound.playArrowHit(Boolean(p.isTrident));
              if (p.kind === 'fireball') onExplode(p.x, p.y, p.z, 1.4);
              hit = true;
              break;
            }
          }
        } else if (Math.hypot(playerPos.x - p.x, playerPos.y + 0.9 - p.y, playerPos.z - p.z) < 0.65) {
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
        m.type === 'dragon';

      if (m.hp <= 0 || (dist > 64 && m.type !== 'dragon') || (isHostile && difficulty === 'peaceful' && m.type !== 'dragon')) {
        this.scene.remove(m.group);
        this.mobs.splice(i, 1);
        continue;
      }

      if ((m.type === 'zombie' || m.type === 'skeleton') && world.dimension === 'overworld' && dayFactor > 0.78) {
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
          sound.playDragonRoar();
        }
        continue;
      }

      let dirX = 0;
      let dirZ = 0;
      let speed = 0.7;

      // Iron Golem hunts nearby monsters!
      let monsterTarget: MobEntity | null = null;
      if (m.type === 'iron_golem') {
        let bestMD = 14;
        for (const other of this.mobs) {
          if (other.id === m.id || other.hp <= 0) continue;
          if (
            other.type === 'zombie' ||
            other.type === 'creeper' ||
            other.type === 'skeleton' ||
            other.type === 'spider' ||
            other.type === 'slime' ||
            other.type === 'witch' ||
            other.type === 'wither_skeleton' ||
            other.type === 'hoglin' ||
            other.type === 'magma_cube'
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
          m.type === 'creeper' ||
          m.type === 'skeleton' ||
          m.type === 'slime' ||
          m.type === 'witch' ||
          m.type === 'piglin' ||
          m.type === 'blaze' ||
          m.type === 'ghast' ||
          m.type === 'wither_skeleton' ||
          m.type === 'hoglin' ||
          m.type === 'magma_cube' ||
          (m.type === 'spider' && (isNight || m.aggro)) ||
          ((m.type === 'enderman' || m.type === 'wolf' || m.type === 'bee' || m.type === 'polar_bear' || m.type === 'goat') && m.aggro)) &&
          dist < 24);

      if (monsterTarget) {
        const mdx = monsterTarget.x - m.x;
        const mdz = monsterTarget.z - m.z;
        const md = Math.hypot(mdx, mdz) || 1;
        dirX = mdx / md;
        dirZ = mdz / md;
        speed = 1.9;
        if (md < 1.9 && m.attackCooldown <= 0) {
          m.attackCooldown = 1.1;
          const killed = this.damageMob(monsterTarget, 12, m.x, m.z);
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
        if ((m.type === 'skeleton' || m.type === 'witch' || m.type === 'blaze' || m.type === 'ghast') && dist < 9) {
          dirX = -dz / (dist || 1);
          dirZ = dx / (dist || 1);
        }
        speed =
          m.type === 'spider' || m.type === 'enderman' || m.type === 'bee' || m.type === 'hoglin'
            ? 2.8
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
          m.type === 'fox' || m.type === 'bee' || m.type === 'rabbit' || m.type === 'horse' || m.type === 'cat'
            ? 1.35
            : m.type === 'turtle'
            ? 0.45
            : m.type === 'chicken'
            ? 0.95
            : 0.65;
      }

      if (m.type === 'blaze' || m.type === 'ghast' || m.type === 'bee') {
        m.x += dirX * speed * dt;
        m.z += dirZ * speed * dt;
        const hover = m.type === 'ghast' ? 6 : m.type === 'bee' ? 1.1 + Math.sin(m.walkPhase * 1.5) * 0.25 : 2.5;
        const targetH = world.groundNear(m.x, m.z, m.y + 2) + hover;
        m.y += (targetH - m.y) * dt * 2.0;
      } else {
        const stepX = m.x + dirX * speed * dt;
        const stepZ = m.z + dirZ * speed * dt;
        const blockedLow = world.isSolidForPhysics(Math.floor(stepX), Math.floor(m.y + 0.35), Math.floor(stepZ));
        const blockedHigh = world.isSolidForPhysics(Math.floor(stepX), Math.floor(m.y + 1.15), Math.floor(stepZ));
        if (!blockedLow && !blockedHigh) {
          m.x = stepX;
          m.z = stepZ;
        } else if (!blockedHigh && m.vy === 0) {
          m.vy = m.type === 'goat' ? 7.6 : 6.8;
        } else {
          m.wanderAngle += Math.PI * 0.6;
        }

        const inWater = world.isWater(Math.floor(m.x), Math.floor(m.y + 0.2), Math.floor(m.z));
        const gy = world.groundNear(m.x, m.z, m.y + 0.6);

        if ((m.type === 'slime' || m.type === 'magma_cube') && m.vy === 0 && Math.random() < dt * 2.2) m.vy = 5.4;
        if (m.type === 'rabbit' && m.vy === 0 && Math.random() < dt * 2.6) m.vy = 4.6;
        if (m.type === 'goat' && m.vy === 0 && Math.random() < dt * 0.85) m.vy = 6.6;
        if (inWater) m.vy = Math.min(2.4, m.vy + 14 * dt);
        else m.vy -= 20 * dt;
        m.y += m.vy * dt;
        if (m.y <= gy) {
          m.y = gy;
          m.vy = 0;
        }
        if (m.y >= H - 1) m.y = H - 1;
      }

      m.group.position.set(m.x, m.y, m.z);
      m.group.rotation.y = Math.atan2(dirX, dirZ);

      m.walkPhase += dt * speed * 6.5;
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
        if (m.type === 'bee') {
          const flap = Math.sin(m.walkPhase * 8.0) * 0.65;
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
      } else if (m.arms.length > 0 && (m.type === 'iron_golem' || m.type === 'piglin' || m.type === 'wither_skeleton')) {
        m.arms[0].rotation.x = Math.sin(m.walkPhase) * 0.55;
        m.arms[1].rotation.x = -Math.sin(m.walkPhase) * 0.55;
      } else if (m.arms.length > 0 && m.type !== 'enderman') {
        m.arms[0].rotation.x = -1.42 + Math.sin(m.walkPhase * 0.5) * 0.14;
        m.arms[1].rotation.x = -1.42 - Math.sin(m.walkPhase * 0.5) * 0.14;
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
        if (dist < 18) sound.playMobCall(m.type);
      }

      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if ((m.type === 'skeleton' || m.type === 'witch' || m.type === 'blaze' || m.type === 'ghast') && dist < 16 && dist > 2.0 && m.attackCooldown <= 0) {
        m.attackCooldown = difficulty === 'hard' ? 1.8 : 2.6;
        const aimDir = new THREE.Vector3(playerPos.x - m.x, playerPos.y + 1.1 - (m.y + 1.4), playerPos.z - m.z).normalize();
        if (m.type === 'skeleton') this.spawnArrow(new THREE.Vector3(m.x, m.y + 1.4, m.z), aimDir, 13, false, difficulty === 'hard' ? 4 : 3);
        else if (m.type === 'witch') this.spawnPotionProjectile(new THREE.Vector3(m.x, m.y + 1.4, m.z), aimDir, difficulty === 'hard' ? 5 : 3);
        else this.spawnFireball(new THREE.Vector3(m.x, m.y + 1.4, m.z), aimDir, 11, m.type === 'ghast' ? 5 : 4);
      } else if (
        (m.type === 'zombie' ||
          m.type === 'spider' ||
          m.type === 'slime' ||
          m.type === 'piglin' ||
          m.type === 'wither_skeleton' ||
          m.type === 'hoglin' ||
          m.type === 'magma_cube' ||
          ((m.type === 'enderman' || m.type === 'wolf' || m.type === 'bee' || m.type === 'polar_bear' || m.type === 'goat') && m.aggro && !m.tamed)) &&
        dist < 1.35 &&
        Math.abs(playerPos.y - m.y) < 1.8 &&
        m.attackCooldown <= 0
      ) {
        m.attackCooldown = 1.1;
        const baseDmg =
          m.type === 'hoglin' || m.type === 'wither_skeleton' ? 6 : m.type === 'enderman' || m.type === 'piglin' || m.type === 'polar_bear' ? 5 : 3;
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
