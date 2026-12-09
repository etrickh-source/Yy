import * as THREE from 'three';
import { WorldNoise } from './noise';
import { ATLAS_COLS, ATLAS_ROWS, BiomeName, Dimension, ITEMS, ItemId } from './types';

export const CS = 16;
export const H = 48;
export const SEA = 18;

export interface ChunkData {
  cx: number;
  cz: number;
  data: Uint16Array;
  dirty: boolean;
  solidMesh: THREE.Mesh | null;
  foliageMesh: THREE.Mesh | null;
  waterMesh: THREE.Mesh | null;
  lavaMesh: THREE.Mesh | null;
  lights: { x: number; y: number; z: number; level: number }[];
  maxY: number;
}

interface FaceSpec {
  d: [number, number, number];
  v: [number, number, number][];
  u: [number, number, number];
  w: [number, number, number];
  uvs: [number, number][];
  shade: number;
  tileSlot: 0 | 1 | 2;
}

const FACES: FaceSpec[] = [
  {
    d: [1, 0, 0],
    v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    u: [0, 0, 1],
    w: [0, 1, 0],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.84,
    tileSlot: 1,
  },
  {
    d: [-1, 0, 0],
    v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    u: [0, 0, 1],
    w: [0, 1, 0],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.84,
    tileSlot: 1,
  },
  {
    d: [0, 1, 0],
    v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    u: [1, 0, 0],
    w: [0, 0, 1],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 1.0,
    tileSlot: 0,
  },
  {
    d: [0, -1, 0],
    v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    u: [1, 0, 0],
    w: [0, 0, 1],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.54,
    tileSlot: 2,
  },
  {
    d: [0, 0, 1],
    v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    u: [1, 0, 0],
    w: [0, 1, 0],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.92,
    tileSlot: 1,
  },
  {
    d: [0, 0, -1],
    v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]],
    u: [1, 0, 0],
    w: [0, 1, 0],
    uvs: [[0, 0], [1, 0], [1, 1], [0, 1]],
    shade: 0.92,
    tileSlot: 1,
  },
];

const AO_CURVE = [0.46, 0.68, 0.84, 1.0];

export class VoxelWorld {
  readonly noise: WorldNoise;
  readonly chunks = new Map<string, ChunkData>();
  overworldMods = new Map<string, number>();
  netherMods = new Map<string, number>();
  endMods = new Map<string, number>();
  dimension: Dimension = 'overworld';

  private scene: THREE.Object3D;
  private solidMat: THREE.Material;
  private foliageMat: THREE.Material;
  private waterMat: THREE.Material;
  private lavaMat: THREE.Material;
  private renderRadius: number;
  private spiralOffsets: [number, number, number][] = [];
  private tmpColH = new Uint8Array(CS * CS);
  private tmpRawH = new Uint8Array(CS * CS);
  private tmpColBiome: BiomeName[] = new Array(CS * CS);
  onBlockChange?: (dim: Dimension, x: number, y: number, z: number, blockId: number) => void;

  constructor(
    scene: THREE.Object3D,
    solidMat: THREE.Material,
    foliageMat: THREE.Material,
    waterMat: THREE.Material,
    lavaMat: THREE.Material,
    seedInput: string | number = 42197,
    renderRadius = 4
  ) {
    this.scene = scene;
    this.solidMat = solidMat;
    this.foliageMat = foliageMat;
    this.waterMat = waterMat;
    this.lavaMat = lavaMat;
    this.noise = new WorldNoise(seedInput);
    this.renderRadius = renderRadius;
    this.buildOffsets();
  }

  get mods(): Map<string, number> {
    if (this.dimension === 'nether') return this.netherMods;
    if (this.dimension === 'end') return this.endMods;
    return this.overworldMods;
  }

  setDimension(dim: Dimension) {
    if (this.dimension === dim) return;
    this.dimension = dim;
    this.clearAll();
  }

  private buildOffsets() {
    this.spiralOffsets = [];
    const r = this.renderRadius;
    for (let a = -r; a <= r; a++) {
      for (let b = -r; b <= r; b++) {
        if (a * a + b * b <= r * r + 1) {
          this.spiralOffsets.push([a, b, a * a + b * b]);
        }
      }
    }
    this.spiralOffsets.sort((p, q) => p[2] - q[2]);
  }

  setRenderRadius(r: number) {
    const clamped = Math.max(2, Math.min(6, Math.round(r)));
    if (clamped === this.renderRadius) return;
    this.renderRadius = clamped;
    this.buildOffsets();
  }

  stepWarmSpawn(px: number, pz: number, maxChunks = 6, budgetMs = 9, maxDistSq = 5): number {
    const pcx = Math.floor(px / CS);
    const pcz = Math.floor(pz / CS);
    const t0 = performance.now();
    let ops = 0;
    let total = 0;
    let generatedCount = 0;
    let done = 0;

    for (const [dx, dz, d2] of this.spiralOffsets) {
      if (d2 > maxDistSq) break;
      total++;
      const key = this.ck(pcx + dx, pcz + dz);
      let c = this.chunks.get(key);
      if (!c) {
        if (ops === 0 || (ops < maxChunks && performance.now() - t0 < budgetMs)) {
          this.genChunk(pcx + dx, pcz + dz);
          ops++;
          c = this.chunks.get(key);
        }
      }
      if (c) generatedCount++;
    }

    if (generatedCount === total) {
      for (const [dx, dz, d2] of this.spiralOffsets) {
        if (d2 > maxDistSq) break;
        const c = this.chunks.get(this.ck(pcx + dx, pcz + dz));
        if (!c) continue;
        if (!c.dirty) {
          done++;
        } else if (ops === 0 || (ops < maxChunks && performance.now() - t0 < budgetMs)) {
          this.buildMesh(c);
          c.dirty = false;
          ops++;
          done++;
        }
      }
    }

    if (total === 0) return 1;
    return (generatedCount * 0.45 + done * 0.55) / total;
  }

  private ck(cx: number, cz: number) {
    return `${cx},${cz}`;
  }

  private ix(lx: number, y: number, lz: number) {
    return (y * CS + lz) * CS + lx;
  }

  clearAll() {
    for (const c of this.chunks.values()) {
      this.disposeChunkMeshes(c);
    }
    this.chunks.clear();
  }

  resetSeed(seedInput: string | number, clearMods = true) {
    this.noise.setSeed(seedInput);
    this.dimension = 'overworld';
    if (clearMods) {
      this.overworldMods.clear();
      this.netherMods.clear();
      this.endMods.clear();
    }
    this.clearAll();
  }

  exportMods() {
    return {
      overworld: Array.from(this.overworldMods.entries()),
      nether: Array.from(this.netherMods.entries()),
      end: Array.from(this.endMods.entries()),
    };
  }

  importMods(ow: [string, number][], ne: [string, number][] = [], en: [string, number][] = []) {
    this.overworldMods.clear();
    this.netherMods.clear();
    this.endMods.clear();
    for (const [k, v] of ow) this.overworldMods.set(k, v);
    for (const [k, v] of ne) this.netherMods.set(k, v);
    for (const [k, v] of en) this.endMods.set(k, v);
  }

  private disposeChunkMeshes(c: ChunkData) {
    for (const key of ['solidMesh', 'foliageMesh', 'waterMesh', 'lavaMesh'] as const) {
      const m = c[key];
      if (m) {
        this.scene.remove(m);
        m.geometry.dispose();
        c[key] = null;
      }
    }
  }

  getBiomeAt(x: number, z: number): BiomeName {
    if (this.dimension === 'nether') {
      const wx = Math.floor(x);
      const wz = Math.floor(z);
      const n = this.noise;
      const basaltNoise = n.fbm2((wx - 220) / 28, (wz - 420) / 28, 2);
      const crimsonNoise = n.fbm2((wx + 320) / 34, (wz - 180) / 34, 2);
      const warpedNoise = n.fbm2((wx - 120) / 34, (wz + 410) / 34, 2);
      const soulNoise = n.fbm2((wx - 500) / 36, (wz + 300) / 36, 2);
      if (basaltNoise > 0.65) return 'Basalt Deltas';
      if (warpedNoise > 0.58) return 'Warped Forest';
      if (crimsonNoise > 0.56) return 'Crimson Forest';
      if (soulNoise > 0.62) return 'Soul Sand Valley';
      return 'Nether Wastes';
    }
    if (this.dimension === 'end') return 'The End';
    return this.noise.sampleColumn(Math.floor(x), Math.floor(z)).biome;
  }

  get(x: number, y: number, z: number): number {
    if (y < 0) return this.dimension === 'end' ? ItemId.Air : ItemId.Bedrock;
    if (y >= H) return ItemId.Air;
    const c = this.chunks.get(this.ck(x >> 4, z >> 4));
    if (!c) {
      if (this.dimension === 'end') return ItemId.Air;
      return this.dimension === 'nether' ? ItemId.Netherrack : ItemId.Stone;
    }
    return c.data[this.ix(x & 15, y, z & 15)];
  }

  isSolidForPhysics(x: number, y: number, z: number): boolean {
    const id = this.get(x, y, z);
    if (!id) return false;
    if (
      id === ItemId.NetherPortal ||
      id === ItemId.EndPortal ||
      id === ItemId.OakDoorOpen ||
      id === ItemId.OakTrapdoorOpen ||
      id === ItemId.FenceGateOpen ||
      id === ItemId.IronDoorOpen ||
      id === ItemId.IronTrapdoorOpen ||
      id === ItemId.PowderSnow
    )
      return false;
    const def = ITEMS[id];
    if (!def) return false;
    return !def.liquid && !def.cross;
  }

  isWater(x: number, y: number, z: number): boolean {
    return this.get(x, y, z) === ItemId.Water;
  }

  isLava(x: number, y: number, z: number): boolean {
    return this.get(x, y, z) === ItemId.Lava;
  }

  set(x: number, y: number, z: number, b: number, recordMod = true, silentRemote = false) {
    if (y < 1 || y >= H) return;
    const cx = x >> 4;
    const cz = z >> 4;
    const c = this.chunks.get(this.ck(cx, cz));
    if (!c) return;
    const lx = x & 15;
    const lz = z & 15;
    const prev = c.data[this.ix(lx, y, lz)];

    let finalBlock = b;
    if (b === ItemId.Water || b === ItemId.Lava) {
      const opp = b === ItemId.Water ? ItemId.Lava : ItemId.Water;
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        if (this.get(x + dx, y + dy, z + dz) === opp) {
          finalBlock = b === ItemId.Water ? ItemId.Obsidian : ItemId.Cobble;
          break;
        }
      }
    }

    c.data[this.ix(lx, y, lz)] = finalBlock;
    if (finalBlock && y > c.maxY) c.maxY = y;
    c.dirty = true;

    const prevDef = ITEMS[prev];
    if (prevDef?.light) {
      c.lights = c.lights.filter((l) => !(l.x === x + 0.5 && l.y === y + 0.5 && l.z === z + 0.5));
    }
    const newDef = ITEMS[finalBlock];
    if (newDef?.light) {
      c.lights.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, level: newDef.light });
    }

    if (recordMod) {
      this.mods.set(`${x},${y},${z}`, finalBlock);
      if (!silentRemote && finalBlock !== prev) {
        this.onBlockChange?.(this.dimension, x, y, z, finalBlock);
      }
    }

    if (lx === 0) this.markDirty(cx - 1, cz);
    if (lx === 15) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    if (lz === 15) this.markDirty(cx, cz + 1);
  }

  applyRemoteBlock(dim: Dimension, x: number, y: number, z: number, blockId: number) {
    if (y < 1 || y >= H) return;
    const targetMap = dim === 'nether' ? this.netherMods : dim === 'end' ? this.endMods : this.overworldMods;
    targetMap.set(`${x},${y},${z}`, blockId);
    if (dim === this.dimension) {
      this.set(x, y, z, blockId, true, true);
    }
  }

  private markDirty(cx: number, cz: number) {
    const c = this.chunks.get(this.ck(cx, cz));
    if (c) c.dirty = true;
  }

  groundNear(x: number, z: number, maxY = H - 1): number {
    const fx = Math.floor(x);
    const fz = Math.floor(z);
    for (let y = Math.min(H - 1, Math.floor(maxY)); y >= 0; y--) {
      if (this.isSolidForPhysics(fx, y, fz)) return y + 1;
    }
    return 1;
  }

  surfaceHeight(x: number, z: number): number {
    const fx = Math.floor(x);
    const fz = Math.floor(z);
    const topStart = this.dimension === 'nether' ? H - 8 : H - 2;
    for (let y = topStart; y >= 1; y--) {
      const id = this.get(fx, y, fz);
      if (
        id &&
        id !== ItemId.Leaves &&
        id !== ItemId.PineLeaves &&
        id !== ItemId.BirchLeaves &&
        id !== ItemId.JungleLeaves &&
        id !== ItemId.AcaciaLeaves &&
        id !== ItemId.CherryLeaves &&
        id !== ItemId.PaleOakLeaves &&
        id !== ItemId.AzaleaLeaves &&
        !ITEMS[id]?.cross
      ) {
        return y + 1;
      }
    }
    return SEA + 1;
  }

  genChunk(cx: number, cz: number) {
    const data = new Uint16Array(CS * H * CS);
    const lights: { x: number; y: number; z: number; level: number }[] = [];

    if (this.dimension === 'nether') {
      this.genNetherChunk(cx, cz, data, lights);
    } else if (this.dimension === 'end') {
      this.genEndChunk(cx, cz, data, lights);
    } else {
      this.genOverworldChunk(cx, cz, data, lights);
    }

    const x0 = cx * CS;
    const z0 = cz * CS;
    if (this.mods.size > 0) {
      for (const [key, val] of this.mods) {
        const c1 = key.indexOf(',');
        const mx = Number(key.slice(0, c1));
        if (mx < x0 || mx >= x0 + CS) continue;
        const c2 = key.indexOf(',', c1 + 1);
        const my = Number(key.slice(c1 + 1, c2));
        if (my < 0 || my >= H) continue;
        const mz = Number(key.slice(c2 + 1));
        if (mz < z0 || mz >= z0 + CS) continue;
        data[this.ix(mx - x0, my, mz - z0)] = val;
        const l = ITEMS[val]?.light;
        if (l) lights.push({ x: mx + 0.5, y: my + 0.5, z: mz + 0.5, level: l });
      }
    }

    let maxY = 0;
    for (let y = H - 1; y >= 0; y--) {
      const base = y * CS * CS;
      for (let i = 0; i < CS * CS; i++) {
        if (data[base + i] !== 0) {
          maxY = y;
          break;
        }
      }
      if (maxY > 0) break;
    }

    const chunk: ChunkData = {
      cx,
      cz,
      data,
      dirty: true,
      solidMesh: null,
      foliageMesh: null,
      waterMesh: null,
      lavaMesh: null,
      lights,
      maxY,
    };
    this.chunks.set(this.ck(cx, cz), chunk);

    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      this.markDirty(cx + dx, cz + dz);
    }
  }

  private genEndChunk(
    cx: number,
    cz: number,
    data: Uint16Array,
    lights: { x: number; y: number; z: number; level: number }[]
  ) {
    const n = this.noise;
    const rng = n.createChunkRng(cx, cz);
    // Obsidian pillars arranged in a ring around (0,0)
    const pillarCenters: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      pillarCenters.push([Math.round(Math.cos(ang) * 18), Math.round(Math.sin(ang) * 18), 28 + (i % 4) * 3]);
    }

    let islandCols = 0;
    for (let lz = 0; lz < CS; lz++) {
      for (let lx = 0; lx < CS; lx++) {
        const wx = cx * CS + lx;
        const wz = cz * CS + lz;
        const dist = Math.hypot(wx, wz);

        if (dist <= 34 + n.value2(wx / 10, wz / 10) * 5) {
          const topY = Math.floor(19 + n.fbm2(wx / 18, wz / 18, 2) * 3 - Math.max(0, (dist - 24) * 0.45));
          const botY = Math.floor(10 + dist * 0.22 + n.value2(wx / 9, wz / 9) * 2);
          for (let y = Math.max(2, botY); y <= topY; y++) {
            data[this.ix(lx, y, lz)] = ItemId.EndStone;
          }
        } else if (dist >= 54) {
          // Outer End Islands with Chorus Plants
          const isl = n.fbm2(wx / 26, wz / 26, 2);
          if (isl > 0.56) {
            islandCols++;
            const topY = Math.floor(20 + (isl - 0.56) * 28);
            const botY = Math.max(8, Math.floor(17 - (isl - 0.56) * 20));
            for (let y = botY; y <= topY; y++) {
              data[this.ix(lx, y, lz)] = ItemId.EndStone;
            }
            if (isl > 0.61 && n.hash2(wx * 11, wz * 13) > 0.965 && topY + 5 < H) {
              const ch = 3 + ((n.hash2(wx, wz) * 3) | 0);
              for (let dy = 1; dy <= ch; dy++) data[this.ix(lx, topY + dy, lz)] = ItemId.ChorusPlant;
              if (lx + 1 < CS) data[this.ix(lx + 1, topY + ch, lz)] = ItemId.ChorusPlant;
            }
          }
        }

        // End Gateway near rim at (28, 23, 0)
        if (Math.abs(wx - 28) <= 1 && Math.abs(wz) <= 1) {
          if (wx === 28 && wz === 0) {
            data[this.ix(lx, 22, lz)] = ItemId.Bedrock;
            data[this.ix(lx, 23, lz)] = ItemId.EndGateway;
            data[this.ix(lx, 24, lz)] = ItemId.Bedrock;
            lights.push({ x: wx + 0.5, y: 23.5, z: wz + 0.5, level: 15 });
          }
        }

        // Obsidian pillars + End Crystals
        for (const [px, pz, ph] of pillarCenters) {
          if (Math.abs(wx - px) <= 1 && Math.abs(wz - pz) <= 1) {
            for (let y = 18; y <= ph; y++) data[this.ix(lx, y, lz)] = ItemId.Obsidian;
            if (wx === px && wz === pz) {
              data[this.ix(lx, ph + 1, lz)] = ItemId.Bedrock;
              data[this.ix(lx, ph + 2, lz)] = ItemId.EndCrystalBlock;
              lights.push({ x: wx + 0.5, y: ph + 2.5, z: wz + 0.5, level: 14 });
            }
          }
        }

        // Central Return Fountain Bedrock Base at (0, 20, 0)
        if (dist <= 2.5) {
          data[this.ix(lx, 20, lz)] = ItemId.Bedrock;
          if (wx === 0 && wz === 0) {
            for (let dy = 1; dy <= 3; dy++) data[this.ix(lx, 20 + dy, lz)] = ItemId.Bedrock;
            data[this.ix(lx, 24, lz)] = ItemId.DragonEgg;
            lights.push({ x: 0.5, y: 24.5, z: 0.5, level: 10 });
          }
        }
      }
    }

    // End City Purpur Tower on rich outer End islands!
    if (islandCols > 90 && rng() > 0.58) {
      const baseY = 22;
      for (let y = baseY; y <= baseY + 11; y++) {
        const rad = y >= baseY + 8 ? 3 : 2;
        for (let dz = -rad; dz <= rad; dz++) {
          for (let dx = -rad; dx <= rad; dx++) {
            const wall = Math.abs(dx) === rad || Math.abs(dz) === rad || y === baseY || y === baseY + 11;
            const lx = 8 + dx, lz = 8 + dz;
            if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
            data[this.ix(lx, y, lz)] = wall ? ItemId.PurpurBlock : ItemId.Air;
          }
        }
      }
      data[this.ix(8, baseY + 1, 8)] = ItemId.Chest;
      data[this.ix(9, baseY + 1, 8)] = ItemId.ShulkerBox;
      data[this.ix(8, baseY + 10, 8)] = ItemId.EndRod;
      data[this.ix(8, baseY + 12, 8)] = ItemId.SeaLantern;
      lights.push({ x: cx * CS + 8.5, y: baseY + 10.5, z: cz * CS + 8.5, level: 14 });
    }
  }

  private genNetherChunk(
    cx: number,
    cz: number,
    data: Uint16Array,
    lights: { x: number; y: number; z: number; level: number }[]
  ) {
    const n = this.noise;
    const LAVA_SEA = 9;
    const isFortressStrip = Math.abs((cz & 3) - 2) === 0 && cx >= -2 && cx <= 3;

    for (let lz = 0; lz < CS; lz++) {
      for (let lx = 0; lx < CS; lx++) {
        const wx = cx * CS + lx;
        const wz = cz * CS + lz;
        const floorH = Math.floor(11 + n.fbm2(wx / 26, wz / 26, 3) * 10);
        const ceilH = Math.floor(33 + n.fbm2((wx + 200) / 28, (wz - 200) / 28, 3) * 9);
        const soulNoise = n.fbm2((wx - 500) / 36, (wz + 300) / 36, 2);
        const crimsonNoise = n.fbm2((wx + 320) / 34, (wz - 180) / 34, 2);
        const warpedNoise = n.fbm2((wx - 120) / 34, (wz + 410) / 34, 2);
        const basaltNoise = n.fbm2((wx - 220) / 28, (wz - 420) / 28, 2);

        for (let y = 0; y < H; y++) {
          let b = ItemId.Air;
          if (y === 0 || y >= H - 2) {
            b = ItemId.Bedrock;
          } else if (y <= floorH) {
            const oreR = n.hash3(wx * 3, y * 5, wz * 7);
            if (basaltNoise > 0.65 && y >= floorH - 2 && y > LAVA_SEA) b = ItemId.Basalt;
            else if (y === floorH && warpedNoise > 0.58 && y > LAVA_SEA + 1) b = ItemId.WarpedNylium;
            else if (y === floorH && crimsonNoise > 0.56 && y > LAVA_SEA + 1) b = ItemId.CrimsonNylium;
            else if (y === floorH && soulNoise > 0.62 && y <= LAVA_SEA + 3) b = ItemId.SoulSand;
            else if (y === floorH && y <= LAVA_SEA + 2 && oreR > 0.72) {
              b = ItemId.MagmaBlock;
              lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 10 });
            } else if (y === floorH && soulNoise > 0.72 && oreR < 0.08) b = ItemId.BoneBlock;
            else if (y <= 7 && oreR > 0.992) b = ItemId.AncientDebris;
            else if (oreR > 0.945) b = ItemId.QuartzOre;
            else if (oreR < 0.03 && y > 4) b = ItemId.GoldOre;
            else b = ItemId.Netherrack;
          } else if (y >= ceilH) {
            b = ItemId.Netherrack;
            if (y === ceilH && n.hash3(wx, y, wz) > 0.96) {
              b = ItemId.Glowstone;
              lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 15 });
            }
          } else if (y <= LAVA_SEA) {
            b = ItemId.Lava;
            if (y === LAVA_SEA && (lx + lz) % 4 === 0) {
              lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 14 });
            }
          }
          data[this.ix(lx, y, lz)] = b;
        }

        // Soul Torches on Soul Sand Valley
        if (
          floorH > LAVA_SEA &&
          data[this.ix(lx, floorH, lz)] === ItemId.SoulSand &&
          n.hash2(wx * 9, wz * 11) > 0.96
        ) {
          data[this.ix(lx, floorH + 1, lz)] = ItemId.SoulTorch;
          lights.push({ x: wx + 0.5, y: floorH + 1.5, z: wz + 0.5, level: 12 });
        }

        // Basalt Delta pillars
        if (basaltNoise > 0.71 && floorH > LAVA_SEA && n.hash2(wx * 5, wz * 7) > 0.78) {
          const ph = 2 + ((n.hash2(wx, wz) * 4) | 0);
          for (let dy = 1; dy <= ph && floorH + dy < ceilH - 1; dy++) {
            data[this.ix(lx, floorH + dy, lz)] = ItemId.Basalt;
          }
        }

        // Crimson & Warped Forest fungi trees & Shroomlight
        const nyliumTop = data[this.ix(lx, floorH, lz)];
        if (
          !isFortressStrip &&
          lx >= 2 &&
          lx < CS - 2 &&
          lz >= 2 &&
          lz < CS - 2 &&
          floorH > LAVA_SEA + 1 &&
          floorH + 6 < ceilH &&
          (nyliumTop === ItemId.CrimsonNylium || nyliumTop === ItemId.WarpedNylium) &&
          n.hash2(wx * 13, wz * 17) > 0.96
        ) {
          const isWarped = nyliumTop === ItemId.WarpedNylium;
          const th = 3 + ((n.hash2(wx, wz) * 2) | 0);
          for (let dy = 1; dy <= th; dy++) data[this.ix(lx, floorH + dy, lz)] = isWarped ? ItemId.WarpedStem : ItemId.CrimsonStem;
          for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
              data[this.ix(lx + dx, floorH + th + 1, lz + dz)] = isWarped ? ItemId.WarpedWartBlock : ItemId.NetherWartBlock;
            }
          }
          data[this.ix(lx + 1, floorH + th, lz)] = ItemId.Shroomlight;
          lights.push({ x: wx + 1.5, y: floorH + th + 0.5, z: wz + 0.5, level: 15 });
        }

        // Nether Fortress bridges & Blaze spawner keep
        if (isFortressStrip && lz >= 5 && lz <= 10) {
          data[this.ix(lx, 20, lz)] = ItemId.NetherBrick;
          if (lz === 5 || lz === 10) {
            data[this.ix(lx, 21, lz)] = lx % 2 === 0 ? ItemId.NetherBrick : ItemId.Fence;
          }
          if ((lx === 5 || lx === 10) && (lz === 5 || lz === 10)) {
            for (let y = 10; y < 20; y++) data[this.ix(lx, y, lz)] = ItemId.NetherBrick;
          }
          if (cx === 1 && lx >= 6 && lx <= 9 && lz >= 6 && lz <= 9) {
            data[this.ix(lx, 21, lz)] = ItemId.NetherWart;
          }
        }

        if (Math.abs(wx - 8) <= 3 && Math.abs(wz - 8) <= 3) {
          for (let y = 12; y <= 14; y++) data[this.ix(lx, y, lz)] = ItemId.NetherBrick;
          for (let y = 15; y <= 24; y++) data[this.ix(lx, y, lz)] = ItemId.Air;
        }
      }
    }
  }

  private genOverworldChunk(
    cx: number,
    cz: number,
    data: Uint16Array,
    lights: { x: number; y: number; z: number; level: number }[]
  ) {
    const n = this.noise;
    const rng = n.createChunkRng(cx, cz);
    const caveScale = n.profile.caveScale;
    const spCx = n.spawnX >> 4;
    const spCz = n.spawnZ >> 4;
    const isLandmarkChunk = cx === spCx + 1 && cz === spCz;

    for (let lz = 0; lz < CS; lz++) {
      for (let lx = 0; lx < CS; lx++) {
        const wx = cx * CS + lx;
        const wz = cz * CS + lz;
        const { height: rawH, biome } = n.sampleColumn(wx, wz);
        const h = Math.max(5, Math.min(H - 8, rawH - 3));
        const colIdx = lz * CS + lx;
        this.tmpRawH[colIdx] = rawH;
        this.tmpColH[colIdx] = h;
        this.tmpColBiome[colIdx] = biome;

        for (let y = 0; y <= Math.max(h, SEA); y++) {
          let b = ItemId.Air;

          if (y === 0) {
            b = ItemId.Bedrock;
          } else if (y <= h) {
            if (y === h) {
              if (biome === 'Desert' || biome === 'Coastal Shallows' || y <= SEA + 1) b = ItemId.Sand;
              else if (biome === 'Badlands') b = ItemId.RedSand;
              else if (biome === 'Mushroom Fields') b = ItemId.Mycelium;
              else if (biome === 'Pale Garden') b = n.hash2(wx * 19, wz * 23) > 0.42 ? ItemId.PaleMoss : ItemId.Grass;
              else if (biome === 'Ice Spikes') b = n.hash2(wx * 29, wz * 31) > 0.9 ? ItemId.PowderSnow : n.hash2(wx, wz) > 0.35 ? ItemId.Ice : ItemId.Snow;
              else if (biome === 'Alpine Peaks' && y >= 32) b = n.hash2(wx * 29, wz * 31) > 0.88 ? ItemId.PowderSnow : n.hash2(wx, wz) > 0.7 ? ItemId.Ice : ItemId.Snow;
              else if (biome === 'Alpine Peaks' && y >= 27) b = ItemId.Stone;
              else if (biome === 'Snowy Taiga') b = ItemId.Snow;
              else b = ItemId.Grass;
            } else if (y > h - 4) {
              if (biome === 'Desert') b = ItemId.Sandstone;
              else if (biome === 'Badlands') {
                const band = y % 4;
                b = band === 0 ? ItemId.OrangeTerracotta : band === 1 ? ItemId.YellowTerracotta : band === 2 ? ItemId.WhiteTerracotta : ItemId.Terracotta;
              } else if (h <= SEA + 1) b = n.hash2(wx, wz) > 0.85 ? ItemId.Clay : ItemId.Sand;
              else if (biome === 'Alpine Peaks' && y >= 28) b = ItemId.Stone;
              else b = ItemId.Dirt;
            } else {
              b = y <= 6 ? ItemId.Deepslate : ItemId.Stone;
              const r = n.hash3(wx * 3, y * 7, wz * 5);
              if (r > 0.992 && y < 10) b = ItemId.DiamondOre;
              else if (biome === 'Alpine Peaks' && r > 0.987 && y < 24) b = ItemId.EmeraldOre;
              else if (r > 0.985 && y < 13) b = ItemId.RedstoneOre;
              else if (r > 0.981 && y < 17) b = ItemId.LapisOre;
              else if (r > 0.976 && y < 18) b = ItemId.GoldOre;
              else if (r > 0.955 && y < 27) b = ItemId.CopperOre;
              else if (r > 0.935 && y < 25) b = ItemId.IronOre;
              else if (r > 0.912) b = ItemId.CoalOre;
              else if (r > 0.898 && y < 20) b = ItemId.Gravel;
              else if (y <= 14 && n.hash3(wx * 5, y * 3, wz * 11) > 0.86) b = ItemId.Tuff;
            }

            // 3D Caves
            if (y > 2 && y < h - 2) {
              const c1 = Math.abs(n.value3(wx / 14, y / 10, wz / 14) - 0.5);
              const c2 = Math.abs(n.value3((wx + 400) / 16, y / 11, (wz - 400) / 16) - 0.5);
              if (c1 < 0.065 * caveScale && c2 < 0.085 * caveScale) {
                b = y <= 3 ? ItemId.Lava : ItemId.Air;
                if (b === ItemId.Lava) lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 15 });
              }
            }
          } else if (y <= SEA) {
            b = ItemId.Water;
          }

          data[this.ix(lx, y, lz)] = b;
        }

        // Glowstone cavern ceilings, Dripstone, Lush Caves & Deep Dark Sculk
        const deepDark = n.fbm2((wx + 700) / 30, (wz + 700) / 30, 2) > 0.62;
        const lushCave = n.profile.archetype === 'lush' || n.fbm2((wx - 620) / 32, (wz + 420) / 32, 2) > 0.64;
        for (let y = 3; y < h - 4; y++) {
          const cur = data[this.ix(lx, y, lz)];
          const above = data[this.ix(lx, y + 1, lz)];
          const below = data[this.ix(lx, y - 1, lz)];
          if (cur === ItemId.Air && above === ItemId.Stone) {
            if (lushCave && y >= 9 && y <= 20) {
              data[this.ix(lx, y + 1, lz)] = ItemId.MossBlock;
              if (n.hash3(wx, y, wz) > 0.78) {
                data[this.ix(lx, y, lz)] = ItemId.GlowBerries;
                lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 12 });
              }
            } else if (n.hash3(wx, y, wz) > 0.992) {
              data[this.ix(lx, y, lz)] = ItemId.Glowstone;
              lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 15 });
            } else if (y >= 6 && y <= 16 && n.hash3(wx * 11, y * 7, wz * 13) > 0.93) {
              data[this.ix(lx, y + 1, lz)] = ItemId.DripstoneBlock;
              data[this.ix(lx, y, lz)] = ItemId.PointedDripstone;
            }
          } else if (lushCave && y >= 9 && y <= 18 && cur === ItemId.Air && below === ItemId.Stone) {
            data[this.ix(lx, y - 1, lz)] = ItemId.MossBlock;
            if (n.hash3(wx * 7, y, wz * 9) > 0.88) data[this.ix(lx, y, lz)] = ItemId.AzaleaLeaves;
          } else if (deepDark && y <= 11 && cur === ItemId.Air && below !== ItemId.Air && below !== ItemId.Water && below !== ItemId.Lava) {
            data[this.ix(lx, y - 1, lz)] = ItemId.Sculk;
            if (n.hash3(wx, y, wz) > 0.91) {
              data[this.ix(lx, y, lz)] = ItemId.SculkSensor;
              lights.push({ x: wx + 0.5, y: y + 0.5, z: wz + 0.5, level: 4 });
            }
          }
        }

        // Underwater Coral Reefs in Coastal Shallows
        if (biome === 'Coastal Shallows' && h < SEA - 1 && data[this.ix(lx, h, lz)] === ItemId.Sand) {
          if (n.hash2(wx * 19, wz * 23) > 0.85) {
            data[this.ix(lx, h, lz)] = ItemId.CoralBlock;
          }
        }
      }
    }

    // Underground Amethyst Geode in ~12% of chunks
    if (rng() > 0.88 && !isLandmarkChunk) {
      const gx = 7, gy = 9, gz = 7;
      for (let dz = -3; dz <= 3; dz++) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dy, dz);
        const xx = gx + dx, yy = gy + dy, zz = gz + dz;
        if (d <= 1.8) {
          const isCluster = d > 1.0 && n.hash3(cx * 16 + xx, yy, cz * 16 + zz) > 0.68;
          data[this.ix(xx, yy, zz)] = isCluster ? ItemId.AmethystCluster : ItemId.Air;
          if (isCluster) lights.push({ x: cx * CS + xx + 0.5, y: yy + 0.5, z: cz * CS + zz + 0.5, level: 6 });
        } else if (d <= 2.65) {
          const isBud = n.hash3(cx * 16 + xx, yy, cz * 16 + zz) > 0.72;
          data[this.ix(xx, yy, zz)] = isBud ? ItemId.BuddingAmethyst : ItemId.AmethystBlock;
          if (isBud) lights.push({ x: cx * CS + xx + 0.5, y: yy + 0.5, z: cz * CS + zz + 0.5, level: 5 });
        } else if (d <= 3.35) {
          data[this.ix(xx, yy, zz)] = ItemId.Calcite;
        } else if (d <= 3.9) {
          data[this.ix(xx, yy, zz)] = ItemId.DeepslateBricks;
        }
      }
    }

    // Ocean Prismarine Shrine in Coastal Shallows
    const midIdx = 8 * CS + 8;
    const midBiome = this.tmpColBiome[midIdx];
    const midHeight = this.tmpRawH[midIdx];
    if (midBiome === 'Coastal Shallows' && midHeight < SEA && rng() > 0.75) {
      const sy = Math.max(4, midHeight - 3);
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        data[this.ix(8 + dx, sy, 8 + dz)] = ItemId.Prismarine;
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
          data[this.ix(8 + dx, sy + 1, 8 + dz)] = ItemId.Prismarine;
          data[this.ix(8 + dx, sy + 2, 8 + dz)] = ItemId.SeaLantern;
          lights.push({ x: cx * CS + 8 + dx + 0.5, y: sy + 2.5, z: cz * CS + 8 + dz + 0.5, level: 15 });
        }
      }
    }

    // Place primary Seed Landmark near spawn chunk, plus distributed structures across other chunks!
    if (isLandmarkChunk) {
      this.placeSeedLandmark(cx, cz, data, lights, n.profile.landmark);
    } else if (Math.abs(cx - spCx) > 1 || Math.abs(cz - spCz) > 1) {
      const structRoll = rng();
      if (structRoll > 0.93 && midHeight > SEA + 2) {
        if (midBiome === 'Desert') this.placeSeedLandmark(cx, cz, data, lights, 'desert_pyramid');
        else if (midBiome === 'Plains') this.placeSeedLandmark(cx, cz, data, lights, 'village');
        else if (structRoll > 0.975) this.placeSeedLandmark(cx, cz, data, lights, 'stronghold');
        else this.placeSeedLandmark(cx, cz, data, lights, 'ruined_portal');
      }
    }

    // Biome Trees, Giant Mushrooms, Bamboo, Cacti, Melons, Sugar Cane & Flora
    for (let lz = 2; lz < CS - 2; lz++) {
      for (let lx = 2; lx < CS - 2; lx++) {
        const wx = cx * CS + lx;
        const wz = cz * CS + lz;
        if (isLandmarkChunk && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13) continue;

        const colIdx = lz * CS + lx;
        const h = this.tmpColH[colIdx];
        const biome = this.tmpColBiome[colIdx];
        const topB = data[this.ix(lx, h, lz)];

        if (biome === 'Desert' && topB === ItemId.Sand && h > SEA + 1) {
          if (n.hash2(wx * 19, wz * 31) > 0.98) {
            const ch = 2 + ((n.hash2(wx, wz) * 2) | 0);
            for (let dy = 1; dy <= ch; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.Cactus;
          }
          continue;
        }

        if (biome === 'Mushroom Fields' && topB === ItemId.Mycelium && h > SEA + 1) {
          const mr = n.hash2(wx * 17, wz * 23);
          if (mr > 0.982) {
            const red = n.hash2(wx, wz) > 0.5;
            const cap = red ? ItemId.MushroomBlockRed : ItemId.MushroomBlockBrown;
            for (let dy = 1; dy <= 4; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.MushroomStem;
            for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              const yy = h + 5;
              if (yy < H && !data[this.ix(lx + dx, yy, lz + dz)]) data[this.ix(lx + dx, yy, lz + dz)] = cap;
            }
          } else if (mr > 0.93 && h + 1 < H) {
            data[this.ix(lx, h + 1, lz)] = mr > 0.955 ? ItemId.RedMushroom : ItemId.BrownMushroom;
          }
          continue;
        }

        if (biome === 'Ice Spikes' && topB === ItemId.Ice && h > SEA + 2) {
          if (n.hash2(wx * 11, wz * 29) > 0.975) {
            const sh = 4 + ((n.hash2(wx, wz) * 5) | 0);
            for (let dy = 1; dy <= sh; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.Ice;
          }
        }

        if ((biome === 'Swamp' || biome === 'Coastal Shallows') && h === SEA + 1 && topB === ItemId.Sand) {
          if (n.hash2(wx * 7, wz * 11) > 0.95) {
            for (let dy = 1; dy <= 2; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.SugarCane;
            continue;
          }
        }

        if (h <= SEA + 1 || (topB !== ItemId.Grass && topB !== ItemId.Snow && topB !== ItemId.PaleMoss)) continue;

        const r = n.hash2(wx * 13 + 7, wz * 17 + 3);
        const distSpawn = Math.hypot(wx - n.spawnX, wz - n.spawnZ);
        const treeChance =
          biome === 'Jungle'
            ? 0.96
            : biome === 'Oak Forest' || biome === 'Birch Forest' || biome === 'Pale Garden'
            ? 0.972
            : biome === 'Cherry Grove' || biome === 'Savanna'
            ? 0.978
            : biome === 'Snowy Taiga' || biome === 'Alpine Peaks'
            ? 0.978
            : 0.988;

        if (r > treeChance && distSpawn > 3.5) {
          if (biome === 'Snowy Taiga' || biome === 'Alpine Peaks') {
            const th = 5 + ((r * 100) | 0) % 3;
            for (let dy = 1; dy <= th; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.PineLog;
            for (let dy = 2; dy <= th + 2; dy++) {
              const rad = dy >= th + 1 ? 0 : dy >= th - 1 ? 1 : 2;
              for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
                if (Math.abs(dx) + Math.abs(dz) <= rad + (dy === 3 ? 1 : 0)) {
                  const yy = h + dy;
                  if (yy < H && !data[this.ix(lx + dx, yy, lz + dz)]) data[this.ix(lx + dx, yy, lz + dz)] = ItemId.PineLeaves;
                }
              }
            }
          } else if (biome === 'Jungle') {
            const th = 6 + ((r * 100) | 0) % 3;
            for (let dy = 1; dy <= th; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.JungleLog;
            for (let dy = th - 1; dy <= th + 2; dy++) {
              const rad = dy >= th + 1 ? 1 : 2;
              for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
                const yy = h + dy;
                if (yy < H && !data[this.ix(lx + dx, yy, lz + dz)]) data[this.ix(lx + dx, yy, lz + dz)] = ItemId.JungleLeaves;
              }
            }
          } else if (biome === 'Savanna') {
            // Flat-top Acacia Tree with diagonal trunk bend
            const th = 4 + (((r * 100) | 0) % 2);
            for (let dy = 1; dy <= th; dy++) {
              const ox = dy >= 3 && lx + 1 < CS - 1 ? 1 : 0;
              if (h + dy < H) data[this.ix(lx + ox, h + dy, lz)] = ItemId.AcaciaLog;
            }
            const cxTop = Math.min(CS - 3, lx + 1);
            for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
              if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
              if (h + th + 1 < H) data[this.ix(cxTop + dx, h + th + 1, lz + dz)] = ItemId.AcaciaLeaves;
            }
          } else {
            const isBirch = biome === 'Birch Forest';
            const isCherry = biome === 'Cherry Grove';
            const isPale = biome === 'Pale Garden';
            const logId = isCherry ? ItemId.CherryLog : isPale ? ItemId.PaleOakLog : isBirch ? ItemId.BirchLog : ItemId.Log;
            const leafId = isCherry ? ItemId.CherryLeaves : isPale ? ItemId.PaleOakLeaves : isBirch ? ItemId.BirchLeaves : ItemId.Leaves;
            const th = 4 + (((r * 100) | 0) % 2);
            for (let dy = 1; dy <= th; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = logId;
            if (isPale && n.hash2(wx * 3, wz * 7) > 0.65 && h + 2 < H) {
              data[this.ix(lx, h + 2, lz)] = ItemId.CreakingHeart;
              lights.push({ x: wx + 0.5, y: h + 2.5, z: wz + 0.5, level: 7 });
            }
            for (let dy = th - 1; dy <= th + 2; dy++) {
              const rad = dy >= th + 1 ? 1 : 2;
              for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
                if (Math.abs(dx) === rad && Math.abs(dz) === rad && n.hash3(wx + dx, dy, wz + dz) > 0.4) continue;
                const yy = h + dy;
                if (yy < H && !data[this.ix(lx + dx, yy, lz + dz)]) data[this.ix(lx + dx, yy, lz + dz)] = leafId;
              }
            }
            if (!isPale && n.hash2(wx * 5, wz * 9) > 0.82 && h + th - 2 < H && lx + 1 < CS) {
              data[this.ix(lx + 1, h + th - 2, lz)] = ItemId.Beehive;
            }
          }
        } else if ((biome === 'Oak Forest' || biome === 'Jungle' || biome === 'Cherry Grove') && r > treeChance - 0.004 && distSpawn > 3.5 && h + 2 < H) {
          data[this.ix(lx, h + 1, lz)] = ItemId.Log;
          data[this.ix(lx, h + 2, lz)] = ItemId.AzaleaLeaves;
        } else if (h + 1 < H && !data[this.ix(lx, h + 1, lz)]) {
          const fr = n.hash2(wx * 23 + 11, wz * 29 + 5);
          if (biome === 'Snowy Taiga' && topB === ItemId.Snow && fr > 0.93) {
            data[this.ix(lx, h + 1, lz)] = ItemId.SweetBerryBush;
          } else if (topB === ItemId.Grass) {
            if (biome === 'Jungle' && fr > 0.94) {
              for (let dy = 1; dy <= 3; dy++) if (h + dy < H) data[this.ix(lx, h + dy, lz)] = ItemId.Bamboo;
            } else if (biome === 'Jungle' && fr > 0.925) {
              data[this.ix(lx, h + 1, lz)] = ItemId.MelonBlock;
            } else if (biome === 'Cherry Grove' && fr > 0.86) {
              data[this.ix(lx, h + 1, lz)] = fr > 0.93 ? ItemId.Wildflower : ItemId.Poppy;
            } else if (fr > 0.992) {
              data[this.ix(lx, h + 1, lz)] = ItemId.Pumpkin;
              lights.push({ x: wx + 0.5, y: h + 1.5, z: wz + 0.5, level: 14 });
            } else if (fr > 0.968) data[this.ix(lx, h + 1, lz)] = ItemId.Poppy;
            else if (fr > 0.952) data[this.ix(lx, h + 1, lz)] = ItemId.Dandelion;
            else if (fr > 0.938) data[this.ix(lx, h + 1, lz)] = ItemId.Wildflower;
            else if (fr > 0.85) data[this.ix(lx, h + 1, lz)] = ItemId.TallGrass;
          }
        }
      }
    }
  }

  private placeSeedLandmark(
    cx: number,
    cz: number,
    data: Uint16Array,
    lights: { x: number; y: number; z: number; level: number }[],
    landmark: string
  ) {
    const baseWx = cx * CS + 7;
    const baseWz = cz * CS + 7;
    const { height: rawH } = this.noise.sampleColumn(baseWx, baseWz);
    const by = Math.max(SEA + 2, Math.min(H - 13, rawH - 3));

    const put = (lx: number, y: number, lz: number, id: ItemId) => {
      if (lx < 0 || lx >= CS || lz < 0 || lz >= CS || y < 1 || y >= H) return;
      data[this.ix(lx, y, lz)] = id;
      const l = ITEMS[id]?.light;
      if (l) lights.push({ x: cx * CS + lx + 0.5, y: y + 0.5, z: cz * CS + lz + 0.5, level: l });
    };

    if (landmark === 'village') {
      // Village house + wheat farm + cobblestone well!
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        put(7 + dx, by, 7 + dz, ItemId.Cobble);
        const wall = Math.abs(dx) === 3 || Math.abs(dz) === 3;
        for (let dy = 1; dy <= 4; dy++) {
          if (dy === 4) put(7 + dx, by + dy, 7 + dz, ItemId.Planks);
          else if (wall && !(dx === 0 && dz === -3 && dy <= 2)) {
            put(7 + dx, by + dy, 7 + dz, Math.abs(dx) === 3 && Math.abs(dz) === 3 ? ItemId.Log : ItemId.Planks);
          } else put(7 + dx, by + dy, 7 + dz, ItemId.Air);
        }
      }
      put(7, by + 1, 4, ItemId.OakDoorClosed);
      put(6, by + 1, 9, ItemId.CraftingTable);
      put(8, by + 1, 9, ItemId.Furnace);
      put(7, by + 1, 9, ItemId.Bed);
      put(9, by + 1, 8, ItemId.Chest);
      put(7, by + 3, 7, ItemId.Lantern);
      put(4, by + 2, 3, ItemId.Bell);
      // Small wheat farm outside
      for (let fx = 11; fx <= 13; fx++) for (let fz = 6; fz <= 8; fz++) {
        put(fx, by, fz, fz === 7 && fx === 12 ? ItemId.Water : ItemId.Farmland);
        if (!(fz === 7 && fx === 12)) put(fx, by + 1, fz, ItemId.WheatCrop3);
      }
    } else if (landmark === 'desert_pyramid') {
      for (let layer = 0; layer < 5; layer++) {
        const r = 5 - layer;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          const isEdge = Math.abs(dx) === r || Math.abs(dz) === r;
          put(7 + dx, by + layer, 7 + dz, layer === 0 || isEdge ? ItemId.Sandstone : ItemId.Air);
        }
      }
      put(7, by + 1, 7, ItemId.Chest);
      put(8, by + 1, 7, ItemId.GoldBlock);
      put(7, by + 2, 7, ItemId.Torch);
    } else if (landmark === 'stronghold') {
      // Stone Brick Stronghold Chamber with End Portal Frame!
      const sy = Math.max(8, by - 8);
      for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
        put(7 + dx, sy, 7 + dz, ItemId.StoneBricks);
        put(7 + dx, sy + 5, 7 + dz, ItemId.StoneBricks);
        const wall = Math.abs(dx) === 4 || Math.abs(dz) === 4;
        for (let dy = 1; dy <= 4; dy++) {
          put(7 + dx, sy + dy, 7 + dz, wall ? (dy % 2 ? ItemId.MossyStoneBricks : ItemId.StoneBricks) : ItemId.Air);
        }
      }
      // Surface staircase shaft down to stronghold
      for (let y = sy + 1; y <= by + 1; y++) {
        put(7, y, 3, ItemId.Air);
        put(7, y, 2, ItemId.Ladder);
        put(8, y, 3, ItemId.StoneBricks);
      }
      // 3x3 End Portal ring inside chamber
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const onRing = (Math.abs(dx) === 2 || Math.abs(dz) === 2) && !(Math.abs(dx) === 2 && Math.abs(dz) === 2);
        if (onRing) put(7 + dx, sy + 1, 7 + dz, ItemId.EndPortalFrame);
        else if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) put(7 + dx, sy, 7 + dz, ItemId.Lava);
      }
      put(4, sy + 2, 7, ItemId.Torch);
      put(10, sy + 2, 7, ItemId.Torch);
    } else if (landmark === 'ruined_portal') {
      for (let dx = -2; dx <= 2; dx++) put(7 + dx, by, 7, ItemId.Netherrack);
      for (let dy = 0; dy <= 4; dy++) {
        put(5, by + dy, 7, ItemId.Obsidian);
        put(9, by + dy, 7, dy === 4 ? ItemId.CryingObsidian : ItemId.Obsidian);
      }
      put(6, by, 7, ItemId.Obsidian);
      put(7, by, 7, ItemId.Obsidian);
      put(8, by, 7, ItemId.Obsidian);
      put(6, by + 4, 7, ItemId.Obsidian);
      put(8, by + 4, 7, ItemId.Obsidian);
      put(7, by, 8, ItemId.Lava);
      put(7, by + 4, 7, ItemId.GoldBlock);
    } else if (landmark === 'cavern_pit') {
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        put(7 + dx, by, 7 + dz, ItemId.Gravel);
        for (let y = 5; y < by; y++) put(7 + dx, y, 7 + dz, y === 5 ? ItemId.Lava : ItemId.Air);
      }
      put(6, 7, 7, ItemId.IronOre);
      put(8, 6, 7, ItemId.DiamondOre);
      put(7, 8, 5, ItemId.Torch);
    } else if (landmark === 'mushroom_grove') {
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        put(7 + dx, by, 7 + dz, ItemId.Mycelium);
      }
      for (let dy = 1; dy <= 5; dy++) put(7, by + dy, 7, ItemId.MushroomStem);
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) put(7 + dx, by + 6, 7 + dz, ItemId.MushroomBlockRed);
      put(6, by + 1, 7, ItemId.Chest);
    } else if (landmark === 'alpine_arch') {
      for (let dx = -4; dx <= 4; dx++) {
        const archY = by + 4 - Math.floor((dx * dx) / 6);
        put(7 + dx, archY, 7, ItemId.Stone);
        put(7 + dx, archY + 1, 7, ItemId.Snow);
        if (Math.abs(dx) >= 3) for (let y = by; y <= archY; y++) put(7 + dx, y, 7, ItemId.Stone);
      }
      put(7, by + 1, 7, ItemId.EmeraldOre);
    } else {
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        put(7 + dx, by, 7 + dz, ItemId.MossyCobble);
        const wall = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        for (let dy = 1; dy <= 3; dy++) {
          if (dy === 3) put(7 + dx, by + dy, 7 + dz, ItemId.Planks);
          else if (wall && !(dx === 0 && dz === -2 && dy <= 2)) put(7 + dx, by + dy, 7 + dz, ItemId.Log);
          else put(7 + dx, by + dy, 7 + dz, ItemId.Air);
        }
      }
      put(6, by + 1, 8, ItemId.CraftingTable);
      put(8, by + 1, 8, ItemId.Furnace);
      put(7, by + 1, 8, ItemId.Bed);
      put(7, by + 2, 7, ItemId.Lantern);
    }
  }

  private getCachedNeighborLights(cx: number, cz: number, cgrid: (ChunkData | undefined)[]) {
    const lights: { x: number; y: number; z: number; level: number }[] = [];
    for (let i = 0; i < 9; i++) {
      const nc = cgrid[i];
      if (nc && nc.lights.length > 0) {
        for (let j = 0; j < nc.lights.length; j++) lights.push(nc.lights[j]);
      }
    }
    return lights;
  }

  buildMesh(c: ChunkData) {
    this.disposeChunkMeshes(c);

    const sP: number[] = [], sU: number[] = [], sC: number[] = [], sI: number[] = [];
    const fP: number[] = [], fU: number[] = [], fC: number[] = [], fI: number[] = [];
    const wP: number[] = [], wU: number[] = [], wC: number[] = [], wI: number[] = [];
    const lP: number[] = [], lU: number[] = [], lC: number[] = [], lI: number[] = [];

    const cx0 = c.cx;
    const cz0 = c.cz;
    const cgrid: (ChunkData | undefined)[] = new Array(9);
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        cgrid[(dz + 1) * 3 + (dx + 1)] =
          dx === 0 && dz === 0 ? c : this.chunks.get(this.ck(cx0 + dx, cz0 + dz));
      }
    }

    const fallbackBlock =
      this.dimension === 'end' ? ItemId.Air : this.dimension === 'nether' ? ItemId.Netherrack : ItemId.Stone;
    const belowBlock = this.dimension === 'end' ? ItemId.Air : ItemId.Bedrock;

    const fastGet = (wx: number, y: number, wz: number): number => {
      if (y < 0) return belowBlock;
      if (y >= H) return ItemId.Air;
      const dcx = (wx >> 4) - cx0;
      const dcz = (wz >> 4) - cz0;
      if (dcx < -1 || dcx > 1 || dcz < -1 || dcz > 1) return this.get(wx, y, wz);
      const nc = cgrid[(dcz + 1) * 3 + (dcx + 1)];
      if (!nc) return fallbackBlock;
      return nc.data[(y * CS + (wz & 15)) * CS + (wx & 15)];
    };

    const fastOccludesAO = (wx: number, y: number, wz: number): number => {
      const id = fastGet(wx, y, wz);
      if (!id) return 0;
      const def = ITEMS[id];
      if (!def || def.transparent || def.cross || def.liquid) return 0;
      return 1;
    };

    const eps = 0.0005;
    const atlasCols = ATLAS_COLS;
    const atlasRows = ATLAS_ROWS;
    const nearbyLights = this.getCachedNeighborLights(cx0, cz0, cgrid);
    const hasLights = nearbyLights.length > 0;

    const lightGlowAt = (vx: number, vy: number, vz: number): number => {
      if (!hasLights) return 0;
      let glow = 0;
      for (let i = 0; i < nearbyLights.length; i++) {
        const l = nearbyLights[i];
        const dx = vx - l.x;
        const dy = vy - l.y;
        const dz = vz - l.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 64) {
          glow = Math.max(glow, (1 - Math.sqrt(d2) / 8) * (l.level / 15));
        }
      }
      return glow;
    };

    const yMax = Math.min(H - 1, c.maxY ?? H - 1);
    const chunkData = c.data;
    const wxBase = cx0 * CS;
    const wzBase = cz0 * CS;

    for (let y = 0; y <= yMax; y++) {
      const yBase = y * CS * CS;
      for (let lz = 0; lz < CS; lz++) {
        const wz = wzBase + lz;
        const zBase = yBase + lz * CS;
        for (let lx = 0; lx < CS; lx++) {
          const b = chunkData[zBase + lx];
          if (!b) continue;
          const def = ITEMS[b];
          if (!def || !def.tiles) continue;

          const wx = wxBase + lx;

          if (def.cross) {
            const tile = def.tiles[0];
            const tileCol = tile % atlasCols;
            const tileRow = (tile / atlasCols) | 0;
            const u0 = tileCol / atlasCols + eps;
            const u1 = (tileCol + 1) / atlasCols - eps;
            const v1 = 1 - tileRow / atlasRows - eps;
            const v0 = 1 - (tileRow + 1) / atlasRows + eps;

            const pad = b === ItemId.Torch || b === ItemId.RedstoneTorch || b === ItemId.Lantern ? 0.18 : 0.12;
            const hScale = b === ItemId.Torch || b === ItemId.RedstoneTorch ? 0.72 : 0.92;
            const xA = wx + pad;
            const xB = wx + 1 - pad;
            const zA = wz + pad;
            const zB = wz + 1 - pad;
            const yT = y + hScale;

            const glow = def.light ? 1.0 : lightGlowAt(wx + 0.5, y + 0.5, wz + 0.5);
            const r = Math.min(1.4, 0.92 + glow * 0.45);
            const g = Math.min(1.3, 0.92 + glow * 0.25);
            const bl = Math.min(1.1, 0.92 + glow * 0.05);

            const b1 = fP.length / 3;
            fP.push(xA, y, zA, xB, y, zB, xB, yT, zB, xA, yT, zA);
            fC.push(r, g, bl, r, g, bl, r, g, bl, r, g, bl);
            fU.push(u0, v0, u1, v0, u1, v1, u0, v1);
            fI.push(b1, b1 + 1, b1 + 2, b1, b1 + 2, b1 + 3);

            const b2 = b1 + 4;
            fP.push(xB, y, zA, xA, y, zB, xA, yT, zB, xB, yT, zA);
            fC.push(r, g, bl, r, g, bl, r, g, bl, r, g, bl);
            fU.push(u0, v0, u1, v0, u1, v1, u0, v1);
            fI.push(b2, b2 + 1, b2 + 2, b2, b2 + 2, b2 + 3);
            continue;
          }

          if (def.liquid) {
            const isLava = b === ItemId.Lava;
            const topAir = fastGet(wx, y + 1, wz) === ItemId.Air;
            const topH = topAir ? 0.86 : 1.0;
            const P = isLava ? lP : wP;
            const U = isLava ? lU : wU;
            const C = isLava ? lC : wC;
            const I = isLava ? lI : wI;
            const isShallowWater = !isLava && fastGet(wx, y - 1, wz) !== ItemId.Water;

            for (let fi = 0; fi < 6; fi++) {
              const f = FACES[fi];
              const nb = fastGet(wx + f.d[0], y + f.d[1], wz + f.d[2]);
              if (nb === b || (nb && !ITEMS[nb]?.transparent)) continue;

              const baseIdx = P.length / 3;
              let cr: number;
              let cg: number;
              let cb: number;
              if (isLava) {
                const faceLight = fi === 2 ? 1.0 : fi === 3 ? 0.76 : 0.9;
                cr = faceLight;
                cg = faceLight * 0.96;
                cb = faceLight * 0.92;
              } else {
                const sh = f.shade;
                if (isShallowWater) {
                  cr = sh * 0.86;
                  cg = sh * 1.02;
                  cb = sh * 1.04;
                } else {
                  cr = sh * 0.68;
                  cg = sh * 0.88;
                  cb = sh * 1.02;
                }
              }
              for (let k = 0; k < 4; k++) {
                const vk = f.v[k];
                const vy = vk[1] === 1 ? topH : 0;
                P.push(wx + vk[0], y + vy, wz + vk[2]);
                U.push(f.uvs[k][0], f.uvs[k][1]);
                C.push(cr, cg, cb);
              }
              I.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
            }
            continue;
          }

          const isEmissive = Boolean(def.light);
          const isTranslucent = b === ItemId.NetherPortal || b === ItemId.EndPortal;
          const targetP = isTranslucent ? wP : sP;
          const targetU = isTranslucent ? wU : sU;
          const targetC = isTranslucent ? wC : sC;
          const targetI = isTranslucent ? wI : sI;
          const microVar = 0.94 + 0.06 * this.noise.hash3(wx, y, wz);

          for (let fi = 0; fi < 6; fi++) {
            const f = FACES[fi];
            const nx = wx + f.d[0];
            const ny = y + f.d[1];
            const nz = wz + f.d[2];
            const nb = fastGet(nx, ny, nz);
            if (nb) {
              const nbDef = ITEMS[nb];
              if (nbDef && !nbDef.transparent && !nbDef.cross && !nbDef.liquid) continue;
              if (nb === b && (b === ItemId.Glass || b === ItemId.NetherPortal || b === ItemId.EndPortal || b === ItemId.Ice)) continue;
            }

            const tile = def.tiles[f.tileSlot];
            const tileCol = tile % atlasCols;
            const tileRow = (tile / atlasCols) | 0;
            const u0 = tileCol / atlasCols + eps;
            const u1 = (tileCol + 1) / atlasCols - eps;
            const v1 = 1 - tileRow / atlasRows - eps;
            const v0 = 1 - (tileRow + 1) / atlasRows + eps;

            const baseIdx = targetP.length / 3;
            let ao0 = 0, ao1 = 0, ao2 = 0, ao3 = 0;

            for (let k = 0; k < 4; k++) {
              const vk = f.v[k];
              const vx = vk[0];
              const vy = vk[1];
              const vz = vk[2];
              const px = wx + vx;
              const py = y + vy;
              const pz = wz + vz;

              targetP.push(px, py, pz);

              const su = f.u[0] ? (vx ? 1 : -1) : 0;
              const sv = f.u[1] ? (vy ? 1 : -1) : f.w[1] ? (vy ? 1 : -1) : 0;
              const sw = f.u[2] ? (vz ? 1 : -1) : f.w[2] ? (vz ? 1 : -1) : 0;

              let side1 = 0, side2 = 0, corner = 0;
              if (f.d[1] !== 0) {
                side1 = fastOccludesAO(nx + su, ny, nz);
                side2 = fastOccludesAO(nx, ny, nz + sw);
                corner = fastOccludesAO(nx + su, ny, nz + sw);
              } else if (f.d[0] !== 0) {
                side1 = fastOccludesAO(nx, ny, nz + sw);
                side2 = fastOccludesAO(nx, ny + sv, nz);
                corner = fastOccludesAO(nx, ny + sv, nz + sw);
              } else {
                side1 = fastOccludesAO(nx + su, ny, nz);
                side2 = fastOccludesAO(nx, ny + sv, nz);
                corner = fastOccludesAO(nx + su, ny + sv, nz);
              }

              const aoLevel = side1 && side2 ? 0 : 3 - (side1 + side2 + corner);
              if (k === 0) ao0 = aoLevel;
              else if (k === 1) ao1 = aoLevel;
              else if (k === 2) ao2 = aoLevel;
              else ao3 = aoLevel;

              const glow = isEmissive ? 1.0 : lightGlowAt(px, py, pz);
              const baseShade = f.shade * AO_CURVE[aoLevel] * microVar;
              targetC.push(
                Math.min(1.4, baseShade + glow * 0.55),
                Math.min(1.3, baseShade + glow * 0.36),
                Math.min(1.15, baseShade + glow * 0.12)
              );
            }

            targetU.push(u0, v0, u1, v0, u1, v1, u0, v1);

            if (ao0 + ao2 > ao1 + ao3) {
              targetI.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
            } else {
              targetI.push(baseIdx + 1, baseIdx + 2, baseIdx + 3, baseIdx + 1, baseIdx + 3, baseIdx);
            }
          }
        }
      }
    }

    if (sI.length > 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(sP, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(sU, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(sC, 3));
      g.setIndex(sI);
      g.computeBoundingSphere();
      c.solidMesh = new THREE.Mesh(g, this.solidMat);
      this.scene.add(c.solidMesh);
    }

    if (fI.length > 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(fP, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(fU, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(fC, 3));
      g.setIndex(fI);
      g.computeBoundingSphere();
      c.foliageMesh = new THREE.Mesh(g, this.foliageMat);
      this.scene.add(c.foliageMesh);
    }

    if (wI.length > 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(wP, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(wU, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(wC, 3));
      g.setIndex(wI);
      g.computeBoundingSphere();
      c.waterMesh = new THREE.Mesh(g, this.waterMat);
      c.waterMesh.renderOrder = 2;
      this.scene.add(c.waterMesh);
    }

    if (lI.length > 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(lP, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(lU, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(lC, 3));
      g.setIndex(lI);
      g.computeBoundingSphere();
      c.lavaMesh = new THREE.Mesh(g, this.lavaMat);
      this.scene.add(c.lavaMesh);
    }
  }

  stream(px: number, pz: number, maxBuildsPerTick = 2, budgetMs = 6) {
    const pcx = Math.floor(px / CS);
    const pcz = Math.floor(pz / CS);
    const t0 = performance.now();

    let generated = 0;
    for (const [dx, dz] of this.spiralOffsets) {
      const key = this.ck(pcx + dx, pcz + dz);
      if (!this.chunks.has(key)) {
        this.genChunk(pcx + dx, pcz + dz);
        generated++;
        if (generated >= maxBuildsPerTick || performance.now() - t0 >= budgetMs) break;
      }
    }

    if (generated === 0 || performance.now() - t0 < budgetMs * 0.65) {
      let built = 0;
      for (const [dx, dz] of this.spiralOffsets) {
        const c = this.chunks.get(this.ck(pcx + dx, pcz + dz));
        if (c && c.dirty) {
          this.buildMesh(c);
          c.dirty = false;
          if (++built >= maxBuildsPerTick || performance.now() - t0 >= budgetMs) break;
        }
      }
    }

    for (const [key, c] of this.chunks) {
      if (Math.abs(c.cx - pcx) > this.renderRadius + 2 || Math.abs(c.cz - pcz) > this.renderRadius + 2) {
        this.disposeChunkMeshes(c);
        this.chunks.delete(key);
      }
    }
  }

  warmSpawn(px: number, pz: number, maxDistSq = Infinity) {
    const pcx = Math.floor(px / CS);
    const pcz = Math.floor(pz / CS);
    for (const [dx, dz, d2] of this.spiralOffsets) {
      if (d2 > maxDistSq) break;
      const key = this.ck(pcx + dx, pcz + dz);
      if (!this.chunks.has(key)) this.genChunk(pcx + dx, pcz + dz);
    }
    for (const [dx, dz, d2] of this.spiralOffsets) {
      if (d2 > maxDistSq) break;
      const c = this.chunks.get(this.ck(pcx + dx, pcz + dz));
      if (c && c.dirty) {
        this.buildMesh(c);
        c.dirty = false;
      }
    }
  }

  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 5.5): { hit: [number, number, number]; prev: [number, number, number] | null } | null {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

    let tMaxX = dir.x !== 0 ? (dir.x > 0 ? x + 1 - origin.x : origin.x - x) * tDeltaX : 1e9;
    let tMaxY = dir.y !== 0 ? (dir.y > 0 ? y + 1 - origin.y : origin.y - y) * tDeltaY : 1e9;
    let tMaxZ = dir.z !== 0 ? (dir.z > 0 ? z + 1 - origin.z : origin.z - z) * tDeltaZ : 1e9;

    let prev: [number, number, number] | null = null;
    let dist = 0;

    for (let i = 0; i < 64 && dist <= maxDist; i++) {
      const b = this.get(x, y, z);
      if (b && b !== ItemId.Water && b !== ItemId.Lava) {
        return { hit: [x, y, z], prev };
      }
      prev = [x, y, z];
      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          dist = tMaxX;
          x += stepX;
          tMaxX += tDeltaX;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          dist = tMaxY;
          y += stepY;
          tMaxY += tDeltaY;
        } else {
          dist = tMaxZ;
          z += stepZ;
          tMaxZ += tDeltaZ;
        }
      }
    }
    return null;
  }
}
