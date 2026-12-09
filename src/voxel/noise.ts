import { BiomeName, ResolvedSeedProfile, resolveMinecraftSeed } from './types';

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

  /**
   * Minecraft-authentic seed spawn search: picks dry ground matching the seed's
   * natural climate/landmark without flattening the world into a generic grass pad.
   */
  private findSpawnPoint(): { x: number; z: number } {
    const prof = this.profile;
    // Named iconic seeds center their signature landscape near (8, 8)
    if (prof.archetype !== 'standard') {
      for (let r = 0; r <= 48; r += 4) {
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const tx = Math.round(8 + Math.cos(ang) * r);
          const tz = Math.round(8 + Math.sin(ang) * r);
          const col = this.sampleColumnRaw(tx, tz, true);
          if (col.height >= 20 && col.height <= 32) {
            if (!prof.spawnBiomeHint || col.biome === prof.spawnBiomeHint) {
              return { x: tx, z: tz };
            }
          }
        }
      }
      return { x: 8, z: 8 };
    }

    // Standard seeds search outward along seed-specific spiral for best dry spawn point
    const startAng = this.hash2(17, 31) * Math.PI * 2;
    for (let ring = 0; ring <= 140; ring += 6) {
      for (let step = 0; step < 12; step++) {
        const ang = startAng + (step / 12) * Math.PI * 2;
        const tx = Math.round(Math.cos(ang) * ring);
        const tz = Math.round(Math.sin(ang) * ring);
        const col = this.sampleColumnRaw(tx, tz, true);
        if (col.height >= 20 && col.height <= 31 && col.biome !== 'Coastal Shallows') {
          return { x: tx, z: tz };
        }
      }
    }
    return { x: 8, z: 8 };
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
    const temp = Math.max(
      0,
      Math.min(1, this.fbm2((x + this.offTempX) / 135, (z + this.offTempZ) / 135, 3) + prof.tempBias)
    );
    const moisture = Math.max(
      0,
      Math.min(1, this.fbm2((x + this.offMoistX) / 125, (z + this.offMoistZ) / 125, 3) + prof.moistBias)
    );
    const weirdness = this.fbm2((x - this.offMoistX * 0.5) / 150, (z + this.offContZ * 0.5) / 150, 3);
    const continental = this.fbm2((x + this.offContX) / 96, (z + this.offContZ) / 96, 4);
    const detail = this.fbm2((x + this.offDetX) / 26, (z + this.offDetZ) / 26, 3);
    const ridgeRaw = 1 - Math.abs(this.value2((x + this.offContX) / 48, (z + this.offDetZ) / 48) * 2 - 1);
    const ridge = ridgeRaw * ridgeRaw;

    const sx = skipSpawnCheck ? 8 : this.spawnX;
    const sz = skipSpawnCheck ? 8 : this.spawnZ;
    const distFromSpawn = Math.hypot(x - sx, z - sz);

    let height = 18 + (continental * 14 + detail * 6) * prof.reliefScale;
    let biome: BiomeName = 'Plains';

    // Famous Seed & Biome Climate Classification
    if (prof.archetype === 'mushroom' && distFromSpawn < 54) {
      biome = 'Mushroom Fields';
      height = 20 + continental * 7 + detail * 4;
    } else if (prof.archetype === 'cherry' && distFromSpawn < 68) {
      biome = 'Cherry Grove';
      height = 24 + continental * 10 + ridge * 7 + detail * 3;
    } else if (prof.archetype === 'palegarden' && distFromSpawn < 68) {
      biome = 'Pale Garden';
      height = 22 + continental * 7 + detail * 3;
    } else if (prof.archetype === 'savanna' && distFromSpawn < 72) {
      biome = 'Savanna';
      height = 22 + Math.floor((continental * 8 + ridge * 6) / 2) * 2 + detail * 2;
    } else if (prof.archetype === 'mesa' || (temp > 0.72 && moisture < 0.34 && weirdness > 0.45)) {
      biome = 'Badlands';
      height = 21 + Math.floor((continental * 12 + ridge * 9) / 2) * 2 + detail * 2;
    } else if (prof.archetype === 'jungle' || (temp > 0.56 && moisture > 0.64)) {
      biome = 'Jungle';
      height = 20 + continental * 10 + detail * 5;
    } else if (prof.archetype === 'temple' || (temp > 0.64 && moisture < 0.42)) {
      biome = 'Desert';
      height = 20 + continental * 8 + detail * 3.5;
    } else if (temp > 0.56 && moisture >= 0.42 && moisture <= 0.64) {
      biome = 'Savanna';
      height = 22 + Math.floor((continental * 7 + ridge * 5) / 2) * 2 + detail * 2.5;
    } else if (prof.archetype === 'glacier' || (temp < 0.25 && ridge > 0.48)) {
      biome = 'Ice Spikes';
      height = 22 + ridge * 17 * prof.reliefScale + (this.hash2(x >> 2, z >> 2) > 0.86 ? 8 : 0);
    } else if (weirdness > 0.62 && temp >= 0.38 && temp <= 0.62 && moisture > 0.48) {
      biome = 'Cherry Grove';
      height = 24 + ridge * 11 + detail * 3;
    } else if (weirdness < 0.28 && temp >= 0.36 && temp <= 0.56 && moisture > 0.52) {
      biome = 'Pale Garden';
      height = 22 + continental * 7 + detail * 3;
    } else if (continental > 0.62 || (ridge > 0.66 && continental > 0.48)) {
      biome = 'Alpine Peaks';
      height += ridge * 18 * prof.reliefScale + Math.max(0, continental - 0.5) * 14;
    } else if (temp < 0.36) {
      biome = 'Snowy Taiga';
      height += detail * 4;
    } else if (moisture > 0.68 && continental < 0.45) {
      biome = 'Swamp';
      height = 19 + detail * 2.2;
    } else if (weirdness > 0.72 && moisture > 0.56 && continental < 0.42) {
      biome = 'Mushroom Fields';
      height = 20 + detail * 3.5;
    } else if (moisture > 0.53) {
      biome = this.hash2((x >> 5) + 19, (z >> 5) - 11) > 0.48 ? 'Birch Forest' : 'Oak Forest';
      height += detail * 3.5;
    }

    // Gargamel signature towering cliff ring around a deep valley!
    if (prof.archetype === 'gargamel') {
      if (distFromSpawn < 16) {
        height = Math.min(height, 22 + detail * 2);
      } else {
        const cliff = Math.min(20, (distFromSpawn - 15) * 1.15);
        height += cliff * (0.45 + ridge * 0.75);
      }
    }

    // Winding Ravines
    const rav = Math.abs(this.fbm2((x + this.offDetX + 310) / 70, (z + this.offDetZ - 210) / 70, 2) - 0.5);
    if (distFromSpawn > 14 && rav < 0.015 && height > 22) {
      height -= 11;
    }

    const finalH = Math.max(6, Math.min(44, Math.floor(height)));
    if (finalH <= 20 && biome !== 'Desert' && biome !== 'Swamp' && biome !== 'Badlands' && biome !== 'Mushroom Fields') {
      biome = 'Coastal Shallows';
    }

    return { height: finalH, biome, moisture, temp };
  }
}
