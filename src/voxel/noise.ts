import { BiomeName, ResolvedSeedProfile, resolveMinecraftSeed } from './types';

interface CellBiomeInfo {
  biome: BiomeName;
  siteX: number;
  siteZ: number;
  baseH: number;
  amp: number;
  ridgeAmp: number;
  terrace: number;
  iceSpikes: number;
  temp: number;
  moisture: number;
}

const OVERWORLD_CELL_SIZE = 144;
const NETHER_CELL_SIZE = 112;

export class WorldNoise {
  private seed: number;
  private seed64: bigint;
  profile: ResolvedSeedProfile;

  private offContX = 0;
  private offContZ = 0;
  private offTempX = 0;
  private offTempZ = 0;
  private offMoistX = 0;
  private offMoistZ = 0;
  private offDetX = 0;
  private offDetZ = 0;

  private spawnCellGx = 0;
  private spawnCellGz = 0;
  private cellCache = new Map<string, CellBiomeInfo>();
  private netherCellCache = new Map<string, { biome: BiomeName; siteX: number; siteZ: number }>();

  spawnX = 8;
  spawnZ = 8;

  constructor(seedInput: string | number = 42197) {
    this.profile = resolveMinecraftSeed(seedInput);
    this.seed = this.profile.numericSeed;
    this.seed64 = this.profile.seed64;
    this.initSeedOffsets();
  }

  setSeed(seedInput: string | number) {
    this.profile = resolveMinecraftSeed(seedInput);
    this.seed = this.profile.numericSeed;
    this.seed64 = this.profile.seed64;
    this.initSeedOffsets();
  }

  getSeed() {
    return this.seed;
  }

  private initSeedOffsets() {
    let s = (this.seed64 ^ 0x5deece66dn) & 0xffffffffffffffffn;
    const nextShift = (span: number) => {
      s = (s * 6364136223846793005n + 1442695040888963407n) & 0xffffffffffffffffn;
      const v = Number((s >> 16n) & 0xffffffffn) / 4294967295;
      return (v - 0.5) * span;
    };
    this.offContX = nextShift(12000);
    this.offContZ = nextShift(12000);
    this.offTempX = nextShift(12000);
    this.offTempZ = nextShift(12000);
    this.offMoistX = nextShift(12000);
    this.offMoistZ = nextShift(12000);
    this.offDetX = nextShift(12000);
    this.offDetZ = nextShift(12000);

    this.cellCache.clear();
    this.netherCellCache.clear();

    // Identify the primary Voronoi cell covering (8, 8) before caching so named/safe spawn pins apply cleanly.
    const [wx0, wz0] = this.warpOverworld(8, 8);
    const gxBase = Math.floor(wx0 / OVERWORLD_CELL_SIZE);
    const gzBase = Math.floor(wz0 / OVERWORLD_CELL_SIZE);
    let bestGx = gxBase;
    let bestGz = gzBase;
    let bestD2 = Infinity;
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = gxBase + dx;
        const gz = gzBase + dz;
        const [sx, sz] = this.getOverworldSite(gx, gz);
        const d2 = (wx0 - sx) * (wx0 - sx) + (wz0 - sz) * (wz0 - sz);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestGx = gx;
          bestGz = gz;
        }
      }
    }
    this.spawnCellGx = bestGx;
    this.spawnCellGz = bestGz;
    this.cellCache.clear();

    const sp = this.findSpawnPoint();
    this.spawnX = sp.x;
    this.spawnZ = sp.z;
  }

  /** Deterministic Minecraft-style chunk PRNG */
  createChunkRng(cx: number, cz: number): () => number {
    let h =
      (this.seed ^
        Math.imul(cx | 0, 341873128) ^
        Math.imul(cz | 0, 132897987)) |
      0;
    if (h === 0) h = 0x6c8e9cf5;
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967295;
    };
  }

  hash2(x: number, z: number): number {
    let n =
      Math.imul(x | 0, 374761393) +
      Math.imul(z | 0, 668265263) +
      Math.imul(this.seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  hash3(x: number, y: number, z: number): number {
    let n =
      Math.imul(x | 0, 374761393) +
      Math.imul(y | 0, 1274126177) +
      Math.imul(z | 0, 668265263) +
      Math.imul(this.seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  value2(x: number, z: number): number {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    let xf = x - xi;
    let zf = z - zi;
    xf = xf * xf * (3 - 2 * xf);
    zf = zf * zf * (3 - 2 * zf);

    const a = this.hash2(xi, zi);
    const b = this.hash2(xi + 1, zi);
    const c = this.hash2(xi, zi + 1);
    const d = this.hash2(xi + 1, zi + 1);

    return a + (b - a) * xf + (c - a) * zf + (a - b - c + d) * xf * zf;
  }

  value3(x: number, y: number, z: number): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    let xf = x - xi;
    let yf = y - yi;
    let zf = z - zi;
    xf = xf * xf * (3 - 2 * xf);
    yf = yf * yf * (3 - 2 * yf);
    zf = zf * zf * (3 - 2 * zf);

    const c000 = this.hash3(xi, yi, zi);
    const c100 = this.hash3(xi + 1, yi, zi);
    const c010 = this.hash3(xi, yi + 1, zi);
    const c110 = this.hash3(xi + 1, yi + 1, zi);
    const c001 = this.hash3(xi, yi, zi + 1);
    const c101 = this.hash3(xi + 1, yi, zi + 1);
    const c011 = this.hash3(xi, yi + 1, zi + 1);
    const c111 = this.hash3(xi + 1, yi + 1, zi + 1);

    const x00 = c000 + (c100 - c000) * xf;
    const x10 = c010 + (c110 - c010) * xf;
    const x01 = c001 + (c101 - c001) * xf;
    const x11 = c011 + (c111 - c011) * xf;

    const y0 = x00 + (x10 - x00) * yf;
    const y1 = x01 + (x11 - x01) * yf;

    return y0 + (y1 - y0) * zf;
  }

  fbm2(x: number, z: number, octaves = 4): number {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * this.value2(x * freq, z * freq);
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return sum / norm;
  }

  private warpOverworld(x: number, z: number): [number, number] {
    const wx = x + (this.fbm2((x + this.offDetX) / 76, (z + this.offDetZ) / 76, 2) - 0.5) * 40;
    const wz = z + (this.fbm2((x - this.offTempX) / 76, (z + this.offMoistZ) / 76, 2) - 0.5) * 40;
    return [wx, wz];
  }

  private getOverworldSite(gx: number, gz: number): [number, number] {
    const jx = 0.18 + this.hash2(gx * 73 + 11, gz * 131 + 5) * 0.64;
    const jz = 0.18 + this.hash2(gx * 179 + 23, gz * 97 + 19) * 0.64;
    return [(gx + jx) * OVERWORLD_CELL_SIZE, (gz + jz) * OVERWORLD_CELL_SIZE];
  }

  private biomeTerrainProfile(biome: BiomeName): {
    baseH: number;
    amp: number;
    ridgeAmp: number;
    terrace: number;
    iceSpikes: number;
  } {
    switch (biome) {
      case 'Coastal Shallows':
        return { baseH: 15.2, amp: 2.8, ridgeAmp: 0, terrace: 0, iceSpikes: 0 };
      case 'Swamp':
        return { baseH: 20.6, amp: 2.0, ridgeAmp: 0, terrace: 0, iceSpikes: 0 };
      case 'Plains':
        return { baseH: 23.8, amp: 2.8, ridgeAmp: 0.6, terrace: 0, iceSpikes: 0 };
      case 'Oak Forest':
        return { baseH: 24.4, amp: 3.6, ridgeAmp: 1.4, terrace: 0, iceSpikes: 0 };
      case 'Birch Forest':
        return { baseH: 24.6, amp: 3.4, ridgeAmp: 1.2, terrace: 0, iceSpikes: 0 };
      case 'Pale Garden':
        return { baseH: 25.0, amp: 3.8, ridgeAmp: 1.6, terrace: 0, iceSpikes: 0 };
      case 'Mushroom Fields':
        return { baseH: 23.6, amp: 3.2, ridgeAmp: 1.2, terrace: 0, iceSpikes: 0 };
      case 'Desert':
        return { baseH: 23.6, amp: 3.4, ridgeAmp: 1.4, terrace: 0, iceSpikes: 0 };
      case 'Savanna':
        return { baseH: 24.8, amp: 4.0, ridgeAmp: 2.4, terrace: 0.25, iceSpikes: 0 };
      case 'Jungle':
        return { baseH: 24.8, amp: 4.8, ridgeAmp: 2.8, terrace: 0, iceSpikes: 0 };
      case 'Snowy Taiga':
        return { baseH: 24.8, amp: 4.0, ridgeAmp: 2.0, terrace: 0, iceSpikes: 0 };
      case 'Badlands':
        return { baseH: 25.6, amp: 4.6, ridgeAmp: 4.4, terrace: 1.0, iceSpikes: 0 };
      case 'Cherry Grove':
        return { baseH: 27.6, amp: 4.6, ridgeAmp: 4.4, terrace: 0, iceSpikes: 0 };
      case 'Ice Spikes':
        return { baseH: 25.4, amp: 4.2, ridgeAmp: 7.2, terrace: 0, iceSpikes: 1 };
      case 'Alpine Peaks':
        return { baseH: 30.8, amp: 6.4, ridgeAmp: 8.8, terrace: 0, iceSpikes: 0 };
      default:
        return { baseH: 24.0, amp: 3.2, ridgeAmp: 1.2, terrace: 0, iceSpikes: 0 };
    }
  }

  private getOverworldCell(gx: number, gz: number): CellBiomeInfo {
    const key = `${gx},${gz}`;
    const cached = this.cellCache.get(key);
    if (cached) return cached;

    const [siteX, siteZ] = this.getOverworldSite(gx, gz);
    const prof = this.profile;

    // Gentle macro-climate fields (spanning ~380-460 blocks) so related biomes border naturally
    const temp = Math.max(
      0,
      Math.min(1, this.fbm2((siteX + this.offTempX) / 420, (siteZ + this.offTempZ) / 420, 3) + prof.tempBias * 0.35)
    );
    const moisture = Math.max(
      0,
      Math.min(1, this.fbm2((siteX + this.offMoistX) / 390, (siteZ + this.offMoistZ) / 390, 3) + prof.moistBias * 0.35)
    );
    const cont = this.fbm2((siteX + this.offContX) / 350, (siteZ + this.offContZ) / 350, 3);
    const pick = this.hash2(gx * 313 + 7, gz * 421 + 13);

    const isSpawnCell = gx === this.spawnCellGx && gz === this.spawnCellGz;
    let biome: BiomeName;

    if (isSpawnCell && prof.spawnBiomeHint) {
      biome = prof.spawnBiomeHint;
    } else if (!isSpawnCell && cont < 0.36) {
      biome = pick > 0.91 ? 'Mushroom Fields' : 'Coastal Shallows';
    } else if (cont > 0.64) {
      if (temp < 0.37) {
        biome = pick < 0.36 ? 'Ice Spikes' : 'Alpine Peaks';
      } else if (temp <= 0.62 && moisture >= 0.42 && pick > 0.54) {
        biome = 'Cherry Grove';
      } else if (temp > 0.64 && moisture < 0.40) {
        biome = 'Badlands';
      } else {
        biome = 'Alpine Peaks';
      }
    } else if (temp < 0.37) {
      biome = pick < 0.24 ? 'Ice Spikes' : 'Snowy Taiga';
    } else if (temp > 0.63) {
      if (moisture < 0.39) {
        biome = pick < 0.38 ? 'Badlands' : 'Desert';
      } else if (moisture < 0.61) {
        biome = 'Savanna';
      } else {
        biome = 'Jungle';
      }
    } else {
      // Temperate climate (0.37 .. 0.63)
      if (moisture > 0.65) {
        biome = pick < 0.54 ? 'Swamp' : 'Jungle';
      } else if (moisture > 0.50) {
        if (pick < 0.28) biome = 'Oak Forest';
        else if (pick < 0.54) biome = 'Birch Forest';
        else if (pick < 0.74) biome = 'Cherry Grove';
        else if (pick < 0.90) biome = 'Pale Garden';
        else biome = 'Oak Forest';
      } else {
        if (pick < 0.54) biome = 'Plains';
        else if (pick < 0.76) biome = 'Oak Forest';
        else if (pick < 0.90) biome = 'Birch Forest';
        else biome = 'Savanna';
      }
    }

    if (isSpawnCell && !prof.spawnBiomeHint && biome === 'Coastal Shallows') {
      biome = moisture > 0.54 ? 'Oak Forest' : 'Plains';
    }

    const shape = this.biomeTerrainProfile(biome);
    const info: CellBiomeInfo = {
      biome,
      siteX,
      siteZ,
      baseH: shape.baseH,
      amp: shape.amp,
      ridgeAmp: shape.ridgeAmp,
      terrace: shape.terrace,
      iceSpikes: shape.iceSpikes,
      temp,
      moisture,
    };
    this.cellCache.set(key, info);
    return info;
  }

  /** Clean cellular Nether biomes so each region stays cohesive instead of mixing all 5 in one place */
  getNetherBiome(x: number, z: number): BiomeName {
    const wx = x + (this.fbm2((x + this.offDetX) / 56, (z + this.offDetZ) / 56, 2) - 0.5) * 30;
    const wz = z + (this.fbm2((x - this.offMoistX) / 56, (z + this.offTempZ) / 56, 2) - 0.5) * 30;
    const gxBase = Math.floor(wx / NETHER_CELL_SIZE);
    const gzBase = Math.floor(wz / NETHER_CELL_SIZE);

    let bestBiome: BiomeName = 'Nether Wastes';
    let bestD2 = Infinity;

    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const gx = gxBase + dx;
        const gz = gzBase + dz;
        const key = `${gx},${gz}`;
        let cell = this.netherCellCache.get(key);
        if (!cell) {
          const sx = (gx + 0.2 + this.hash2(gx * 89 + 3, gz * 149 + 7) * 0.6) * NETHER_CELL_SIZE;
          const sz = (gz + 0.2 + this.hash2(gx * 193 + 17, gz * 107 + 29) * 0.6) * NETHER_CELL_SIZE;
          const r = this.hash2(gx * 401 + 11, gz * 509 + 19);
          let biome: BiomeName = 'Nether Wastes';
          if (r < 0.28) biome = 'Nether Wastes';
          else if (r < 0.48) biome = 'Crimson Forest';
          else if (r < 0.68) biome = 'Warped Forest';
          else if (r < 0.85) biome = 'Soul Sand Valley';
          else biome = 'Basalt Deltas';
          cell = { biome, siteX: sx, siteZ: sz };
          this.netherCellCache.set(key, cell);
        }
        const d2 = (wx - cell.siteX) * (wx - cell.siteX) + (wz - cell.siteZ) * (wz - cell.siteZ);
        if (d2 < bestD2) {
          bestD2 = d2;
          bestBiome = cell.biome;
        }
      }
    }

    return bestBiome;
  }

  /**
   * Minecraft-authentic seed spawn search: lands safely inside the starting biome cell.
   */
  private findSpawnPoint(): { x: number; z: number } {
    const prof = this.profile;
    const spawnCell = this.getOverworldCell(this.spawnCellGx, this.spawnCellGz);
    const centerX = Math.round(spawnCell.siteX);
    const centerZ = Math.round(spawnCell.siteZ);

    // Search near (8, 8) first if it sits comfortably inside the spawn cell, else around spawn cell center
    const seeds = prof.archetype === 'standard' ? [{ x: 8, z: 8 }, { x: centerX, z: centerZ }] : [{ x: centerX, z: centerZ }, { x: 8, z: 8 }];

    for (const origin of seeds) {
      for (let r = 0; r <= 44; r += 4) {
        const steps = r === 0 ? 1 : 12;
        for (let a = 0; a < steps; a++) {
          const ang = (a / steps) * Math.PI * 2;
          const tx = Math.round(origin.x + Math.cos(ang) * r);
          const tz = Math.round(origin.z + Math.sin(ang) * r);
          const col = this.sampleColumnRaw(tx, tz, true);
          if (col.height >= 21 && col.height <= 34 && col.biome === spawnCell.biome) {
            return { x: tx, z: tz };
          }
        }
      }
    }

    return { x: centerX, z: centerZ };
  }

  sampleColumn(x: number, z: number): { height: number; biome: BiomeName; moisture: number; temp: number } {
    return this.sampleColumnRaw(x, z, false);
  }

  private sampleColumnRaw(
    x: number,
    z: number,
    skipSpawnCheck: boolean
  ): { height: number; biome: BiomeName; moisture: number; temp: number } {
    const prof = this.profile;
    const [wx, wz] = this.warpOverworld(x, z);
    const gxBase = Math.floor(wx / OVERWORLD_CELL_SIZE);
    const gzBase = Math.floor(wz / OVERWORLD_CELL_SIZE);

    const neighbors: { cell: CellBiomeInfo; dist: number }[] = [];
    let minDist = Infinity;
    let bestCell: CellBiomeInfo | null = null;

    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cell = this.getOverworldCell(gxBase + dx, gzBase + dz);
        const dist = Math.hypot(wx - cell.siteX, wz - cell.siteZ);
        neighbors.push({ cell, dist });
        if (dist < minDist) {
          minDist = dist;
          bestCell = cell;
        }
      }
    }

    const winner = bestCell!;
    let wSum = 0;
    let baseH = 0;
    let amp = 0;
    let ridgeAmp = 0;
    let terrace = 0;
    let iceSpikes = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const { cell, dist } = neighbors[i];
      const w = Math.exp(-(dist - minDist) / 18);
      wSum += w;
      baseH += cell.baseH * w;
      amp += cell.amp * w;
      ridgeAmp += cell.ridgeAmp * w;
      terrace += cell.terrace * w;
      iceSpikes += cell.iceSpikes * w;
    }

    baseH /= wSum;
    amp /= wSum;
    ridgeAmp /= wSum;
    terrace /= wSum;
    iceSpikes /= wSum;

    const hill = (this.fbm2((x + this.offContX) / 58, (z + this.offContZ) / 58, 3) - 0.5) * 2;
    const detail = (this.fbm2((x + this.offDetX) / 22, (z + this.offDetZ) / 22, 2) - 0.5) * 2;
    const ridgeRaw = 1 - Math.abs(this.value2((x + this.offContX) / 48, (z + this.offDetZ) / 48) * 2 - 1);
    const ridge = ridgeRaw * ridgeRaw;

    let rawTerrace = hill * amp * prof.reliefScale + ridge * ridgeAmp * prof.reliefScale;
    if (terrace > 0.05) {
      const stepped = Math.floor(rawTerrace / 2) * 2;
      rawTerrace = rawTerrace * (1 - terrace) + stepped * terrace;
    }

    let height = baseH + rawTerrace + detail * 1.4;
    if (iceSpikes > 0.35 && this.hash2(x >> 2, z >> 2) > 0.87) {
      height += 7 * iceSpikes;
    }

    const sx = skipSpawnCheck ? 8 : this.spawnX;
    const sz = skipSpawnCheck ? 8 : this.spawnZ;
    const distFromSpawn = Math.hypot(x - sx, z - sz);

    // Gargamel signature towering cliff ring around spawn valley
    if (prof.archetype === 'gargamel') {
      if (distFromSpawn < 16) {
        height = Math.min(height, 22 + detail);
      } else {
        const cliff = Math.min(18, (distFromSpawn - 15) * 1.1);
        height += cliff * (0.45 + ridge * 0.65);
      }
    }

    // Winding Ravines
    const rav = Math.abs(this.fbm2((x + this.offDetX + 310) / 76, (z + this.offDetZ - 210) / 76, 2) - 0.5);
    if (distFromSpawn > 16 && rav < 0.013 && height > 23) {
      height -= 10;
    }

    const finalH = Math.max(6, Math.min(44, Math.floor(height)));

    return {
      height: finalH,
      biome: winner.biome,
      moisture: winner.moisture,
      temp: winner.temp,
    };
  }
}
