import * as THREE from 'three';
import { ATLAS_COLS, ATLAS_ROWS, ITEMS, ItemId } from './types';

const TILE = 16;
const COLS = ATLAS_COLS;
const ROWS = ATLAS_ROWS;

export interface AtlasBundle {
  atlasCanvas: HTMLCanvasElement;
  atlasTexture: THREE.CanvasTexture;
  waterTexture: THREE.CanvasTexture;
  lavaTexture: THREE.CanvasTexture;
  crackTextures: THREE.CanvasTexture[];
  itemIcons: Record<number, string>;
  tileTexture: (tileIndex: number) => THREE.CanvasTexture;
  tickLiquids: (elapsed: number) => void;
}

export function createAtlasBundle(maxAnisotropy = 4): AtlasBundle {
  let rngSeed = 98765;
  const rn = () => {
    rngSeed = (rngSeed * 16807) % 2147483647;
    return (rngSeed - 1) / 2147483646;
  };

  const hash2d = (x: number, y: number, s: number) => {
    let h = (x * 374761393 + y * 668265263 + s * 987654321) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };

  const smoothNoise = (x: number, y: number, scale: number, s: number) => {
    const gx = x / scale;
    const gy = y / scale;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const n00 = hash2d(x0, y0, s);
    const n10 = hash2d(x0 + 1, y0, s);
    const n01 = hash2d(x0, y0 + 1, s);
    const n11 = hash2d(x0 + 1, y0 + 1, s);
    const nx0 = n00 + sx * (n10 - n00);
    const nx1 = n01 + sx * (n11 - n01);
    return nx0 + sy * (nx1 - nx0);
  };

  const canvas = document.createElement('canvas');
  canvas.width = COLS * TILE;
  canvas.height = ROWS * TILE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const dot = (ox: number, oy: number, x: number, y: number, c: string) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, 1, 1);
  };

  const rect = (ox: number, oy: number, x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, w, h);
  };

  const clearTile = (idx: number) => {
    const ox = (idx % COLS) * TILE;
    const oy = Math.floor(idx / COLS) * TILE;
    ctx.clearRect(ox, oy, 16, 16);
    return [ox, oy] as const;
  };

  const borderBevel = (ox: number, oy: number, hi: string, lo: string) => {
    for (let i = 0; i < 16; i++) {
      dot(ox, oy, i, 0, hi);
      dot(ox, oy, 0, i, hi);
      dot(ox, oy, i, 15, lo);
      dot(ox, oy, 15, i, lo);
    }
  };

  // Upgraded base tile renderer with low-frequency spatial value noise & discrete stepped shading
  const tileImg = ctx.createImageData(TILE, TILE);
  const tilePx = tileImg.data;
  const tile = (
    idx: number,
    base: [number, number, number],
    variance: number,
    draw?: (ox: number, oy: number) => void
  ) => {
    const ox = (idx % COLS) * TILE;
    const oy = Math.floor(idx / COLS) * TILE;
    const seed = idx * 1013 + 37;
    let p = 0;
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const low = smoothNoise(x, y, 4.0, seed);
        const mid = smoothNoise(x, y, 2.0, seed + 17);
        const fine = (hash2d(x, y, seed + 99) - 0.5) * 0.22;
        const n = low * 0.65 + mid * 0.35 + fine - 0.5;
        const stepped = Math.round(n * 5) / 5;
        const k = stepped * variance * 1.6;
        tilePx[p++] = Math.max(0, Math.min(255, (base[0] + k) | 0));
        tilePx[p++] = Math.max(0, Math.min(255, (base[1] + k) | 0));
        tilePx[p++] = Math.max(0, Math.min(255, (base[2] + k) | 0));
        tilePx[p++] = 255;
      }
    }
    ctx.putImageData(tileImg, ox, oy);
    draw?.(ox, oy);
  };

  // Upgraded ore generator with authentic stone strata and crystalline mineral facets
  const ore = (
    idx: number,
    dark: string,
    mid: string,
    shine: string,
    rockBase: [number, number, number] = [124, 126, 124]
  ) => {
    tile(idx, rockBase, 12, (ox, oy) => {
      // Natural horizontal rock fissure lines
      for (let x = 2; x < 14; x++) {
        if (x % 5 !== 0) {
          dot(ox, oy, x, 4, '#424448');
          dot(ox, oy, x, 3, '#9ca0a8');
        }
      }
      for (let x = 3; x < 13; x++) {
        if (x % 4 !== 0) {
          dot(ox, oy, x, 11, '#424448');
          dot(ox, oy, x, 10, '#9ca0a8');
        }
      }
      // 5 distinct crystalline ore clusters embedded in rock crevices
      const clusters = [
        [3, 3],
        [10, 2],
        [6, 7],
        [2, 11],
        [11, 10],
      ];
      for (const [cx, cy] of clusters) {
        // Dark crevice outline
        dot(ox, oy, cx - 1, cy, '#28292c');
        dot(ox, oy, cx + 2, cy, '#28292c');
        dot(ox, oy, cx, cy - 1, '#28292c');
        dot(ox, oy, cx + 1, cy + 2, '#28292c');

        // Mineral facets & core highlight
        dot(ox, oy, cx, cy, dark);
        dot(ox, oy, cx + 1, cy, mid);
        dot(ox, oy, cx, cy + 1, mid);
        dot(ox, oy, cx + 1, cy + 1, shine);
        dot(ox, oy, cx + 2, cy + 1, dark);
        // Specular glint
        dot(ox, oy, cx, cy, shine);
      }
    });
  };

  // Upgraded wood planks with 4 clean boards, drop shadows, highlights, grain, and nails
  const planks = (
    idx: number,
    base: [number, number, number],
    hi: string,
    line: string,
    seam: string,
    nail = '#2e1e10'
  ) => {
    tile(idx, base, 8, (ox, oy) => {
      for (let row = 0; row < 4; row++) {
        const y0 = row * 4;
        // Upper edge highlight
        for (let x = 0; x < 16; x++) dot(ox, oy, x, y0, hi);
        // Lower edge shadow seam
        for (let x = 0; x < 16; x++) dot(ox, oy, x, y0 + 3, line);

        // Woodgrain striation
        const grainY = y0 + 1 + (row % 2);
        for (let x = 0; x < 16; x++) {
          if ((x * 3 + row * 7) % 5 === 0) dot(ox, oy, x, grainY, line);
        }

        // Staggered vertical seams
        const sx = row === 0 ? 6 : row === 1 ? 12 : row === 2 ? 4 : 10;
        for (let dy = 0; dy < 3; dy++) dot(ox, oy, sx, y0 + dy, seam);
        // Iron nail heads at plank corners
        dot(ox, oy, (sx + 15) % 16, y0 + 1, nail);
        dot(ox, oy, (sx + 1) % 16, y0 + 1, nail);
      }
    });
  };

  // Upgraded bushy foliage leaves with natural clumping & negative space
  const leaves = (idx: number, dark: [number, number, number], mid: string, hi: string) => {
    const [ox, oy] = clearTile(idx);
    const deepShadow = `rgb(${(dark[0] * 0.72) | 0},${(dark[1] * 0.72) | 0},${(dark[2] * 0.72) | 0})`;
    const darkCol = `rgb(${dark[0]},${dark[1]},${dark[2]})`;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const cluster = smoothNoise(x, y, 2.5, idx * 37 + 11) * 0.7 + smoothNoise(x, y, 1.2, idx * 53 + 9) * 0.3;
        if (cluster < 0.22) {
          // Transparent cutout hole
          continue;
        } else if (cluster < 0.42) {
          dot(ox, oy, x, y, deepShadow);
        } else if (cluster < 0.65) {
          dot(ox, oy, x, y, darkCol);
        } else if (cluster < 0.84) {
          dot(ox, oy, x, y, mid);
        } else {
          dot(ox, oy, x, y, hi);
        }
      }
    }
  };

  // ==========================================
  // PRIMARY TERRAIN & WORLD BLOCKS (0..31)
  // ==========================================

  // 0: Grass Top - Rich meadow green with organic clumping & sunlit blade tips
  {
    const ox = (0 % COLS) * TILE;
    const oy = Math.floor(0 / COLS) * TILE;
    const grassRamp = ['#38631d', '#497c27', '#5c9932', '#72b63e', '#8ad24a'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = smoothNoise(x, y, 3.5, 42) * 0.65 + smoothNoise(x, y, 1.8, 108) * 0.35;
        const sIdx = Math.max(0, Math.min(grassRamp.length - 1, Math.floor(n * grassRamp.length)));
        dot(ox, oy, x, y, grassRamp[sIdx]);
      }
    }
    const bladeDots = [
      [2, 3, '#8ad24a'], [3, 3, '#72b63e'], [7, 2, '#8ad24a'], [8, 2, '#8ad24a'],
      [12, 4, '#8ad24a'], [13, 5, '#8ad24a'], [4, 8, '#8ad24a'], [5, 8, '#72b63e'],
      [10, 9, '#8ad24a'], [11, 10, '#8ad24a'], [2, 13, '#8ad24a'], [3, 14, '#72b63e'],
      [8, 13, '#8ad24a'], [9, 13, '#8ad24a'], [14, 12, '#8ad24a'],
      [3, 4, '#38631d'], [8, 3, '#38631d'], [11, 11, '#38631d'], [5, 9, '#38631d']
    ];
    for (const [bx, by, col] of bladeDots) dot(ox, oy, bx as number, by as number, col as string);
  }

  // 1: Grass Side - Hanging organic blades with drop shadow over rich loam soil & pebbles
  {
    const ox = (1 % COLS) * TILE;
    const oy = Math.floor(1 / COLS) * TILE;
    const dirtRamp = ['#452c1a', '#593922', '#6e472b', '#855635', '#9a6640'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = smoothNoise(x, y, 3.2, 77) * 0.7 + smoothNoise(x, y, 1.6, 91) * 0.3;
        const dIdx = Math.max(0, Math.min(dirtRamp.length - 1, Math.floor(n * dirtRamp.length)));
        dot(ox, oy, x, y, dirtRamp[dIdx]);
      }
    }
    // Small pebbles in soil
    dot(ox, oy, 3, 11, '#717378'); dot(ox, oy, 4, 11, '#8b8e94'); dot(ox, oy, 4, 12, '#55575c');
    dot(ox, oy, 11, 13, '#717378'); dot(ox, oy, 12, 13, '#8b8e94');
    dot(ox, oy, 8, 9, '#b07f56');

    // Hanging grass blades with authentic profile
    const bladeH = [4, 5, 4, 3, 5, 6, 4, 3, 5, 4, 6, 5, 4, 3, 4, 5];
    for (let x = 0; x < 16; x++) {
      const h = bladeH[x];
      for (let y = 0; y < h; y++) {
        let col = '#5c9932';
        if (y === 0) col = '#8ad24a';
        else if (y === 1) col = '#72b63e';
        else if (y === h - 1) col = '#38631d';
        dot(ox, oy, x, y, col);
      }
      if (h < 15) {
        dot(ox, oy, x, h, '#301e11'); // Drop shadow on soil
      }
    }
  }

  // 2: Dirt - Rich earthy loam with dark soil creases and pebbles
  {
    const ox = (2 % COLS) * TILE;
    const oy = Math.floor(2 / COLS) * TILE;
    const dirtRamp = ['#442b19', '#573720', '#6b4529', '#825433', '#96633d', '#a87247'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = smoothNoise(x, y, 3.2, 123) * 0.65 + smoothNoise(x, y, 1.7, 456) * 0.35;
        const dIdx = Math.max(0, Math.min(dirtRamp.length - 1, Math.floor(n * dirtRamp.length)));
        dot(ox, oy, x, y, dirtRamp[dIdx]);
      }
    }
    const pebbles = [
      [3, 4, '#6b6e73'], [4, 4, '#878a91'], [4, 5, '#4e5054'],
      [11, 6, '#b07f56'], [12, 6, '#c4936a'],
      [8, 11, '#6b6e73'], [9, 11, '#878a91'],
      [2, 13, '#352113'], [13, 12, '#352113'], [6, 2, '#352113']
    ];
    for (const [px, py, col] of pebbles) dot(ox, oy, px as number, py as number, col as string);
  }

  // 3: Stone - Natural chiseled strata rock with planar facets and fractures
  {
    const ox = (3 % COLS) * TILE;
    const oy = Math.floor(3 / COLS) * TILE;
    const stoneRamp = ['#4f5156', '#616369', '#74767d', '#868991', '#979aa3', '#a7abb5'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const n = smoothNoise(x * 0.8, y * 1.4, 3.4, 888) * 0.7 + smoothNoise(x, y, 1.6, 999) * 0.3;
        const sIdx = Math.max(0, Math.min(stoneRamp.length - 1, Math.floor(n * stoneRamp.length)));
        dot(ox, oy, x, y, stoneRamp[sIdx]);
      }
    }
    const cracks = [
      [2, 3, 6, 3, '#3a3b3e', '#a7abb5'],
      [8, 6, 14, 6, '#3a3b3e', '#a7abb5'],
      [1, 10, 5, 10, '#3a3b3e', '#a7abb5'],
      [7, 12, 12, 12, '#3a3b3e', '#a7abb5']
    ];
    for (const [x1, y1, x2, y2, dark, hi] of cracks) {
      for (let x = x1 as number; x <= (x2 as number); x++) {
        dot(ox, oy, x, y1 as number, dark as string);
        dot(ox, oy, x, (y1 as number) - 1, hi as string);
      }
    }
  }

  // 4: Cobblestone - Distinct rounded interlocking stones with dark mortar channels and 3D bevels
  {
    const ox = (4 % COLS) * TILE;
    const oy = Math.floor(4 / COLS) * TILE;
    rect(ox, oy, 0, 0, 16, 16, '#2e3034');
    const cobbles = [
      [0, 0, 7, 4],
      [8, 0, 8, 4],
      [0, 5, 5, 4],
      [6, 5, 5, 4],
      [12, 5, 4, 4],
      [0, 10, 8, 5],
      [9, 10, 7, 5]
    ];
    for (const [cx, cy, cw, ch] of cobbles) {
      for (let dy = 0; dy < ch; dy++) {
        for (let dx = 0; dx < cw; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px >= 16 || py >= 16) continue;
          let col = '#72747a';
          if (dx === 0 || dy === 0) col = '#a2a6af';
          else if (dx === cw - 1 || dy === ch - 1) col = '#4c4d52';
          else if ((dx + dy) % 3 === 0) col = '#84878f';
          dot(ox, oy, px, py, col);
        }
      }
      dot(ox, oy, cx, cy, '#383a3e');
      dot(ox, oy, cx + cw - 1, cy, '#383a3e');
      dot(ox, oy, cx, cy + ch - 1, '#2e3034');
      dot(ox, oy, cx + cw - 1, cy + ch - 1, '#242528');
    }
  }

  // 5: Sand - Warm sunlit dunes with wind ripples and quartz flecks
  {
    const ox = (5 % COLS) * TILE;
    const oy = Math.floor(5 / COLS) * TILE;
    const sandRamp = ['#ba9a5b', '#cbb06d', '#dec37e', '#edd58f', '#fae5a3'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const ripple = Math.sin(y * 1.3 + Math.cos(x * 0.5) * 0.8) * 0.25;
        const n = smoothNoise(x, y, 3.2, 555) * 0.75 + ripple;
        const sIdx = Math.max(0, Math.min(sandRamp.length - 1, Math.floor(n * sandRamp.length)));
        dot(ox, oy, x, y, sandRamp[sIdx]);
      }
    }
    dot(ox, oy, 4, 3, '#fff4cb'); dot(ox, oy, 11, 4, '#fff4cb');
    dot(ox, oy, 2, 8, '#ae8e4e'); dot(ox, oy, 8, 9, '#ae8e4e');
    dot(ox, oy, 6, 13, '#fff4cb'); dot(ox, oy, 13, 12, '#fff4cb');
  }

  // 6: Oak Log Side - Vertical bark furrows, ridges and bark knot
  {
    const ox = (6 % COLS) * TILE;
    const oy = Math.floor(6 / COLS) * TILE;
    const barkRamp = ['#301f11', '#422c17', '#5a3d21', '#73502d', '#8a6237', '#9e7241'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const ridge = Math.cos(x * 1.57 + Math.sin(y * 0.4) * 0.6);
        const n = ridge * 0.5 + smoothNoise(x * 0.8, y * 0.3, 2.2, 333) * 0.5;
        const bIdx = Math.max(0, Math.min(barkRamp.length - 1, Math.floor(n * barkRamp.length)));
        dot(ox, oy, x, y, barkRamp[bIdx]);
      }
    }
    dot(ox, oy, 7, 6, '#28170c'); dot(ox, oy, 8, 6, '#28170c');
    dot(ox, oy, 7, 7, '#382212'); dot(ox, oy, 8, 7, '#382212');
    dot(ox, oy, 6, 6, '#8a6237'); dot(ox, oy, 9, 6, '#8a6237');
  }

  // 7: Log Top - Concentric annual growth rings and outer bark ring
  {
    const ox = (7 % COLS) * TILE;
    const oy = Math.floor(7 / COLS) * TILE;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 7.5, y - 7.5);
        if (d >= 6.8) {
          dot(ox, oy, x, y, (x + y) % 2 === 0 ? '#382512' : '#4a3219');
        } else if (d >= 5.8) {
          dot(ox, oy, x, y, '#8c6636');
        } else {
          const ring = Math.floor(d * 1.3) % 2;
          if (d < 1.4) {
            dot(ox, oy, x, y, '#543b1e');
          } else if (ring === 0) {
            dot(ox, oy, x, y, '#b3884f');
          } else {
            dot(ox, oy, x, y, '#876133');
          }
        }
      }
    }
  }

  // 8: Oak Planks
  planks(8, [178, 138, 84], '#d8a968', '#6b4722', '#7a5229');

  // 9: Oak Leaves
  leaves(9, [48, 96, 32], '#529634', '#79c44c');

  // 10: Glass - Transparent pane with frosted edge bevel and diagonal shine glints
  {
    const ox = (10 % COLS) * TILE;
    const oy = Math.floor(10 / COLS) * TILE;
    ctx.clearRect(ox, oy, 16, 16);
    rect(ox, oy, 1, 1, 14, 14, 'rgba(215, 240, 252, 0.12)');
    borderBevel(ox, oy, 'rgba(230, 248, 255, 0.85)', 'rgba(120, 165, 185, 0.7)');
    dot(ox, oy, 2, 2, '#ffffff'); dot(ox, oy, 3, 2, '#ffffff'); dot(ox, oy, 2, 3, '#ffffff');
    dot(ox, oy, 4, 3, '#e0f6fc'); dot(ox, oy, 3, 4, '#e0f6fc');
    dot(ox, oy, 5, 4, '#e0f6fc'); dot(ox, oy, 4, 5, '#e0f6fc');
    dot(ox, oy, 11, 10, '#e0f6fc');
    dot(ox, oy, 12, 11, '#ffffff'); dot(ox, oy, 13, 11, '#ffffff');
    dot(ox, oy, 12, 12, '#ffffff'); dot(ox, oy, 13, 12, '#ffffff');
  }

  // 11: Bricks - Fired clay running-bond masonry with mortar joints & brick shading
  {
    const ox = (11 % COLS) * TILE;
    const oy = Math.floor(11 / COLS) * TILE;
    rect(ox, oy, 0, 0, 16, 16, '#cac3b6');
    const brickTones = ['#a13e2d', '#b54b38', '#8c3324', '#bf5340', '#9c3828'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 4;
      const xOffset = (row % 2) * 4;
      for (let b = 0; b < 3; b++) {
        const bx = (b * 8 + xOffset) % 16;
        const bw = 7;
        const col = brickTones[(row * 3 + b) % brickTones.length];
        for (let dy = 0; dy < 3; dy++) {
          for (let dx = 0; dx < bw; dx++) {
            const px = (bx + dx) % 16;
            const py = y0 + dy;
            let pixelCol = col;
            if (dy === 0) pixelCol = '#cf6653';
            else if (dy === 2) pixelCol = '#6b2418';
            dot(ox, oy, px, py, pixelCol);
          }
        }
      }
    }
  }

  // 12..15: Core Ores (Coal, Iron, Gold, Diamond)
  ore(12, '#141517', '#2e3036', '#525660'); // Coal
  ore(13, '#7d5238', '#c99270', '#edd2be'); // Iron
  ore(14, '#996f10', '#f5c328', '#fff39e'); // Gold
  ore(15, '#127380', '#3be3f5', '#dbfdff'); // Diamond

  // 16: Snow - Soft powdery drifts with subtle blue shadows
  tile(16, [240, 244, 252], 8, (ox, oy) => {
    for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#cddbee');
    dot(ox, oy, 4, 5, '#ffffff'); dot(ox, oy, 11, 10, '#ffffff');
  });

  // 17: Bedrock - Metamorphic crust with deep high-contrast facets
  tile(17, [44, 44, 50], 36, (ox, oy) => {
    for (let i = 0; i < 28; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#16161a');
    for (let i = 0; i < 14; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#666672');
  });

  // 18: Water (static tile)
  tile(18, [42, 130, 204], 16, (ox, oy) => {
    for (let y = 2; y < 16; y += 4) {
      for (let x = 0; x < 16; x++) if ((x + y) % 4 < 2) dot(ox, oy, x, y, '#88d2f8');
    }
  });

  // 19: Torch - Detailed wooden stick, ember base and radiant flame tip
  {
    const [ox, oy] = clearTile(19);
    for (let y = 6; y < 16; y++) {
      dot(ox, oy, 7, y, y % 2 === 0 ? '#825930' : '#946738');
      dot(ox, oy, 8, y, '#5c3d1e');
    }
    rect(ox, oy, 7, 5, 2, 1, '#ea580c');
    rect(ox, oy, 7, 4, 2, 1, '#f59e0b');
    dot(ox, oy, 7, 3, '#fef08a');
    dot(ox, oy, 8, 3, '#ffffff');
  }

  // 20: Glowstone - Crystalline cluster of warm amber facets with bright incandescent cores
  tile(20, [226, 172, 70], 24, (ox, oy) => {
    const crystals = [[2, 2], [8, 3], [4, 9], [11, 8], [8, 12]];
    for (const [cx, cy] of crystals) {
      rect(ox, oy, cx, cy, 3, 3, '#ffcf48');
      dot(ox, oy, cx + 1, cy + 1, '#fff6c4');
      dot(ox, oy, cx + 2, cy + 2, '#8f5619');
    }
  });

  // 21: Workbench Top - Clean 3x3 crafting grid with timber frame
  {
    const ox = (21 % COLS) * TILE;
    const oy = Math.floor(21 / COLS) * TILE;
    tile(21, [172, 132, 78], 8);
    borderBevel(ox, oy, '#d6a666', '#593817');
    borderBevel(ox, oy, '#c49554', '#6b451e');
    rect(ox, oy, 2, 2, 12, 12, '#966d3a');
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const gx = 3 + col * 4;
        const gy = 3 + row * 4;
        const isCheck = (row + col) % 2 === 0;
        rect(ox, oy, gx, gy, 3, 3, isCheck ? '#bf955b' : '#ab814a');
      }
    }
    for (let i = 2; i <= 14; i++) {
      dot(ox, oy, 6, i, '#4f3214'); dot(ox, oy, 10, i, '#4f3214');
      dot(ox, oy, i, 6, '#4f3214'); dot(ox, oy, i, 10, '#4f3214');
    }
    dot(ox, oy, 1, 1, '#2c1a0a'); dot(ox, oy, 14, 1, '#2c1a0a');
    dot(ox, oy, 1, 14, '#2c1a0a'); dot(ox, oy, 14, 14, '#2c1a0a');
  }

  // 22: Workbench Side - Detailed hand saw & claw hammer hanging on timber
  {
    const ox = (22 % COLS) * TILE;
    const oy = Math.floor(22 / COLS) * TILE;
    tile(22, [156, 116, 68], 8);
    rect(ox, oy, 0, 0, 16, 3, '#784d23');
    for (let x = 1; x < 15; x += 3) dot(ox, oy, x, 1, '#d8a462');
    rect(ox, oy, 3, 4, 2, 9, '#d2dae2');
    rect(ox, oy, 2, 4, 1, 3, '#5c3917');
    dot(ox, oy, 2, 4, '#8a5827');
    for (let y = 5; y <= 12; y += 2) dot(ox, oy, 5, y, '#2e3338');
    rect(ox, oy, 9, 5, 5, 2, '#9ba3af');
    dot(ox, oy, 9, 7, '#9ba3af');
    rect(ox, oy, 11, 7, 2, 7, '#6b451f');
    dot(ox, oy, 11, 13, '#4a2f14');
  }

  // 23: Tall Grass
  {
    const [ox, oy] = clearTile(23);
    for (const bx of [2, 4, 6, 8, 10, 12, 14]) {
      const h = 6 + ((rn() * 7) | 0);
      for (let y = 15; y >= 16 - h; y--) {
        const lean = y < 10 ? (bx < 8 ? -1 : 1) : 0;
        dot(ox, oy, Math.max(0, Math.min(15, bx + lean)), y, y < 9 ? '#8ad24a' : '#457827');
      }
    }
  }

  // 24: Wildflower / Poppy
  {
    const [ox, oy] = clearTile(24);
    for (let y = 7; y < 16; y++) dot(ox, oy, 7, y, '#457827');
    dot(ox, oy, 6, 11, '#5c9932'); dot(ox, oy, 8, 12, '#5c9932');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]]) {
      dot(ox, oy, 7 + dx, 6 + dy, '#dc2626');
    }
    dot(ox, oy, 7, 6, '#fef08a');
  }

  // 25..31: Spruce, Birch, Emerald, Sandstone
  tile(25, [66, 44, 28], 14, (ox, oy) => {
    for (let x = 1; x < 16; x += 3) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, x % 6 === 1 ? '#24170d' : '#3d2817');
  });
  leaves(26, [34, 70, 48], '#2d6344', '#468a60');
  ore(27, '#0d6b32', '#2cd163', '#b3ffd0'); // Emerald Ore
  tile(28, [228, 226, 218], 8, (ox, oy) => {
    for (let n = 0; n < 12; n++) {
      const y = (rn() * 15) | 0;
      const x = (rn() * 12) | 0;
      const len = 2 + ((rn() * 4) | 0);
      for (let dx = 0; dx < len; dx++) dot(ox, oy, (x + dx) & 15, y, '#33312e');
    }
  });
  leaves(29, [84, 134, 50], '#6ca83f', '#96d160');
  tile(30, [222, 204, 150], 10, (ox, oy) => borderBevel(ox, oy, '#f0e2b2', '#ba9e64'));
  tile(31, [214, 194, 140], 10, (ox, oy) => {
    for (let x = 0; x < 16; x++) {
      dot(ox, oy, x, 3, '#b59a60');
      dot(ox, oy, x, 11, '#b59a60');
      dot(ox, oy, x, 4, '#f0e2b2');
    }
  });

  // ==========================================
  // ITEMS, WEAPONS & TOOLS (32..47)
  // ==========================================

  // 32: Stick
  {
    const [ox, oy] = clearTile(32);
    for (let i = 2; i <= 13; i++) {
      dot(ox, oy, i, 15 - i, '#a67b45');
      dot(ox, oy, i, 14 - i, '#593e1e');
    }
  }

  // 33: Coal
  {
    const [ox, oy] = clearTile(33);
    for (let y = 4; y < 12; y++) {
      for (let x = 4; x < 12; x++) {
        if (Math.hypot(x - 7.5, y - 7.5) < 4.5) dot(ox, oy, x, y, x + y < 14 ? '#474954' : '#141418');
      }
    }
    dot(ox, oy, 6, 6, '#ffffff'); // Anthracite glint
  }

  // Ingot generator with specular glint & metallic bevels
  const ingot = (idx: number, rim: string, hi: string, mid: string, lo: string) => {
    const [ox, oy] = clearTile(idx);
    for (let y = 5; y <= 11; y++) {
      for (let x = 2; x <= 13; x++) {
        if ((y === 5 || y === 11) && (x <= 3 || x >= 12)) continue;
        if (y === 5 || y === 11 || x === 2 || x === 13) dot(ox, oy, x, y, rim);
        else if (y === 6) dot(ox, oy, x, y, hi);
        else if (y >= 7 && y <= 9) dot(ox, oy, x, y, x <= 4 ? hi : mid);
        else dot(ox, oy, x, y, lo);
      }
    }
    dot(ox, oy, 4, 6, '#ffffff');
  };
  ingot(34, '#474e57', '#f8fafc', '#cbd5e1', '#858f9c'); // Iron Ingot
  ingot(35, '#734e0a', '#fff49e', '#f5c63b', '#b37f14'); // Gold Ingot

  // Gemstone generator
  const gem = (idx: number, hi: string, mid: string, lo: string, outline = '#15171d') => {
    const [ox, oy] = clearTile(idx);
    for (let y = 3; y <= 12; y++) {
      for (let x = 3; x <= 12; x++) {
        const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
        if (d <= 6.2 && d > 5.0) dot(ox, oy, x, y, outline);
        else if (d <= 5.0) {
          if (x + y <= 13) dot(ox, oy, x, y, (x <= 6 && y <= 6) ? '#ffffff' : hi);
          else if (x + y <= 16) dot(ox, oy, x, y, mid);
          else dot(ox, oy, x, y, lo);
        }
      }
    }
  };
  gem(36, '#e2feff', '#52e1ee', '#1898a8', '#0e505a'); // Diamond
  gem(37, '#dcffe9', '#3ee673', '#169e43', '#0a5423'); // Emerald

  // 38: Cooked Porkchop
  {
    const [ox, oy] = clearTile(38);
    for (let y = 5; y <= 11; y++) {
      for (let x = 3; x <= 12; x++) {
        if (Math.hypot((x - 7.5) * 0.75, y - 8) < 3.8) {
          dot(ox, oy, x, y, x < 5 ? '#f5ead6' : y < 8 ? '#e0876f' : '#9e4332');
        }
      }
    }
    dot(ox, oy, 7, 7, '#592218'); dot(ox, oy, 9, 8, '#592218'); // Grill marks
  }

  // 39: Apple
  {
    const [ox, oy] = clearTile(39);
    dot(ox, oy, 7, 3, '#5c3c1e');
    dot(ox, oy, 8, 3, '#58a33a');
    dot(ox, oy, 9, 2, '#74c74e');
    for (let y = 5; y <= 12; y++) {
      for (let x = 4; x <= 11; x++) {
        const d = Math.hypot(x - 7.5, y - 8.5);
        if (d < 4.5 && d >= 3.6) dot(ox, oy, x, y, '#69120e');
        else if (d < 3.6) dot(ox, oy, x, y, x < 7 && y < 8 ? '#ff8a80' : '#d32f2f');
      }
    }
    dot(ox, oy, 6, 6, '#ffffff'); // Glossy apple shine
  }

  // Upgraded tool drawing functions
  const pick = (idx: number, head: string, edge: string, rim = '#1c1e24') => {
    const [ox, oy] = clearTile(idx);
    for (let i = 2; i <= 10; i++) {
      dot(ox, oy, i, 15 - i, '#8b5f33');
      dot(ox, oy, i + 1, 15 - i, '#593b1d');
    }
    dot(ox, oy, 2, 14, '#3b2512');
    dot(ox, oy, 9, 6, '#474a52');
    dot(ox, oy, 10, 5, '#474a52');
    const headPixels = [
      [5, 2], [6, 2], [7, 2], [8, 2], [9, 3], [10, 4],
      [11, 5], [12, 6], [13, 7], [13, 8], [13, 9]
    ];
    for (const [x, y] of headPixels) {
      dot(ox, oy, x, y - 1, rim);
      dot(ox, oy, x, y, head);
      dot(ox, oy, x, y + 1, edge);
    }
    dot(ox, oy, 4, 2, head);
    dot(ox, oy, 13, 10, head);
    dot(ox, oy, 8, 2, '#ffffff');
  };
  pick(40, '#ba8a50', '#7a5426'); // Wood Pick
  pick(41, '#9ea2a8', '#5e6166'); // Stone Pick
  pick(42, '#f0f4f8', '#94a0af'); // Iron Pick
  pick(43, '#62efff', '#199eb0'); // Diamond Pick

  const sword = (idx: number, blade: string, edge: string, rim = '#1c1e24') => {
    const [ox, oy] = clearTile(idx);
    dot(ox, oy, 2, 13, '#3b2512');
    dot(ox, oy, 3, 12, '#694622');
    dot(ox, oy, 4, 11, '#8c6236');
    dot(ox, oy, 3, 10, '#3a3c42');
    dot(ox, oy, 4, 10, '#5a5d66');
    dot(ox, oy, 5, 10, '#8c919e');
    dot(ox, oy, 5, 11, '#5a5d66');
    dot(ox, oy, 6, 12, '#3a3c42');
    for (let i = 0; i <= 6; i++) {
      const bx = 6 + i;
      const by = 9 - i;
      dot(ox, oy, bx, by - 1, rim);
      dot(ox, oy, bx, by, blade);
      dot(ox, oy, bx, by + 1, edge);
      dot(ox, oy, bx + 1, by, rim);
    }
    dot(ox, oy, 13, 2, blade);
    dot(ox, oy, 14, 1, '#ffffff');
  };
  sword(44, '#ba8a50', '#7a5426'); // Wood Sword
  sword(45, '#9ea2a8', '#5e6166'); // Stone Sword
  sword(46, '#f0f4f8', '#94a0af'); // Iron Sword
  sword(47, '#62efff', '#199eb0'); // Diamond Sword

  // ==========================================
  // UTILITY & NETHER BLOCKS (48..73)
  // ==========================================

  // 48: Gravel - Dappled river pebbles
  tile(48, [122, 118, 114], 18, (ox, oy) => {
    for (let i = 0; i < 22; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#9e9992' : '#524e49');
  });

  // 49: Mossy Cobblestone - Cobblestone with lush creeping moss
  tile(49, [110, 112, 112], 22, (ox, oy) => {
    for (let i = 0; i < 48; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 3 ? '#3d782e' : '#5db347');
  });

  // 50: Obsidian - Deep volcanic black-purple prismatic facets
  tile(50, [22, 14, 34], 14, (ox, oy) => {
    for (let i = 0; i < 24; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#582b8a');
    dot(ox, oy, 5, 5, '#853fc7'); dot(ox, oy, 11, 10, '#853fc7');
  });

  // 51: Netherrack - Porous crimson rock
  tile(51, [116, 40, 38], 22, (ox, oy) => {
    for (let i = 0; i < 26; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#421412');
  });

  // 52: Soul Sand - Haunted screaming faces in dark soil
  tile(52, [76, 56, 44], 18, (ox, oy) => {
    dot(ox, oy, 4, 5, '#261a12'); dot(ox, oy, 6, 5, '#261a12'); dot(ox, oy, 5, 7, '#261a12');
    dot(ox, oy, 11, 9, '#261a12'); dot(ox, oy, 13, 9, '#261a12'); dot(ox, oy, 12, 11, '#261a12');
  });

  // 53: Nether Brick
  tile(53, [56, 26, 32], 12, (ox, oy) => {
    for (let y = 3; y < 16; y += 4) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#200e12');
    for (let y = 0; y < 16; y++) if (y % 4 !== 3) dot(ox, oy, (y >> 2) % 2 ? 3 : 11, y, '#200e12');
  });

  // 54: Nether Quartz Ore
  ore(54, '#bfb7ad', '#ece5dc', '#ffffff', [116, 40, 38]);

  // 55: Lava (static tile)
  tile(55, [236, 90, 18], 26, (ox, oy) => {
    for (let i = 0; i < 28; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#fcd34d');
  });

  // 56: Nether Portal - Cosmic purple vortex with nebula stars
  tile(56, [118, 42, 214], 28, (ox, oy) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.sin(x * 0.6 + y * 0.5) > 0.28) dot(ox, oy, x, y, '#c084fc');
    dot(ox, oy, 7, 7, '#ffffff'); dot(ox, oy, 12, 3, '#ffffff');
  });

  // 57: Furnace Top/Side
  tile(57, [112, 114, 118], 10, (ox, oy) => {
    borderBevel(ox, oy, '#d8dce4', '#404246');
    rect(ox, oy, 3, 3, 5, 4, '#8a8c92');
    rect(ox, oy, 9, 3, 4, 5, '#6b6d72');
    rect(ox, oy, 3, 8, 4, 5, '#73757a');
    rect(ox, oy, 8, 9, 5, 4, '#8a8c92');
  });

  // 58: Furnace Front - Arched iron firebox with blazing fire & embers
  {
    const ox = (58 % COLS) * TILE;
    const oy = Math.floor(58 / COLS) * TILE;
    tile(58, [112, 114, 118], 8);
    borderBevel(ox, oy, '#d8dce4', '#404246');
    rect(ox, oy, 3, 2, 10, 4, '#25262a');
    rect(ox, oy, 4, 3, 8, 2, '#141517');
    rect(ox, oy, 3, 8, 10, 6, '#18191c');
    dot(ox, oy, 3, 8, '#70737a'); dot(ox, oy, 12, 8, '#70737a');
    rect(ox, oy, 4, 10, 8, 4, '#e64a0f');
    rect(ox, oy, 5, 11, 6, 3, '#f59e0b');
    rect(ox, oy, 6, 12, 4, 2, '#fde047');
    dot(ox, oy, 7, 12, '#ffffff'); dot(ox, oy, 8, 12, '#ffffff');
    dot(ox, oy, 5, 14, '#ff7714'); dot(ox, oy, 10, 14, '#ff7714');
  }

  // 59: Chest Top - Oak planks with wrought iron bands
  tile(59, [162, 114, 58], 8, (ox, oy) => {
    borderBevel(ox, oy, '#323438', '#1a1b1d');
    rect(ox, oy, 2, 2, 12, 12, '#b37d3e');
    rect(ox, oy, 0, 0, 16, 2, '#383a3e');
    rect(ox, oy, 0, 14, 16, 2, '#383a3e');
    rect(ox, oy, 0, 0, 2, 16, '#383a3e');
    rect(ox, oy, 14, 0, 2, 16, '#383a3e');
  });

  // 60: Chest Front - Oak planks, iron bands and silver latch lock
  tile(60, [162, 114, 58], 8, (ox, oy) => {
    borderBevel(ox, oy, '#323438', '#1a1b1d');
    rect(ox, oy, 0, 4, 16, 1, '#252628');
    rect(ox, oy, 0, 0, 2, 16, '#383a3e');
    rect(ox, oy, 14, 0, 2, 16, '#383a3e');
    rect(ox, oy, 7, 3, 2, 4, '#cfd5de');
    dot(ox, oy, 7, 3, '#ffffff');
    dot(ox, oy, 8, 6, '#64748b');
  });

  // 61: TNT Top - Circular bundle of red dynamite sticks with central fuses
  tile(61, [186, 52, 40], 8, (ox, oy) => {
    rect(ox, oy, 4, 4, 8, 8, '#e5d9c5');
    const sticks = [[2, 2], [6, 2], [10, 2], [2, 6], [10, 6], [2, 10], [6, 10], [10, 10]];
    for (const [sx, sy] of sticks) {
      rect(ox, oy, sx, sy, 4, 4, '#ba2e22');
      rect(ox, oy, sx + 1, sy + 1, 2, 2, '#decbb1');
    }
    dot(ox, oy, 7, 7, '#242528'); dot(ox, oy, 8, 7, '#242528');
    dot(ox, oy, 7, 8, '#59442b'); dot(ox, oy, 8, 8, '#59442b');
  });

  // 62: TNT Side - Red dynamite ribs, paper band and bold TNT lettering
  tile(62, [186, 52, 40], 8, (ox, oy) => {
    for (let x = 0; x < 16; x += 4) {
      rect(ox, oy, x, 0, 1, 16, '#962319');
      rect(ox, oy, x + 1, 0, 2, 16, '#d93e30');
      rect(ox, oy, x + 3, 0, 1, 16, '#b52f23');
    }
    rect(ox, oy, 0, 5, 16, 6, '#f4f1e6');
    rect(ox, oy, 0, 5, 16, 1, '#ded9c8');
    rect(ox, oy, 0, 10, 16, 1, '#ded9c8');
    dot(ox, oy, 2, 6, '#18191c'); dot(ox, oy, 3, 6, '#18191c'); dot(ox, oy, 4, 6, '#18191c');
    dot(ox, oy, 3, 7, '#18191c'); dot(ox, oy, 3, 8, '#18191c'); dot(ox, oy, 3, 9, '#18191c');
    dot(ox, oy, 6, 6, '#18191c'); dot(ox, oy, 6, 7, '#18191c'); dot(ox, oy, 6, 8, '#18191c'); dot(ox, oy, 6, 9, '#18191c');
    dot(ox, oy, 7, 7, '#18191c'); dot(ox, oy, 8, 8, '#18191c');
    dot(ox, oy, 9, 6, '#18191c'); dot(ox, oy, 9, 7, '#18191c'); dot(ox, oy, 9, 8, '#18191c'); dot(ox, oy, 9, 9, '#18191c');
    dot(ox, oy, 11, 6, '#18191c'); dot(ox, oy, 12, 6, '#18191c'); dot(ox, oy, 13, 6, '#18191c');
    dot(ox, oy, 12, 7, '#18191c'); dot(ox, oy, 12, 8, '#18191c'); dot(ox, oy, 12, 9, '#18191c');
  });

  // 63: Wool - Soft woven fibers
  tile(63, [236, 234, 226], 12);

  // 64: Bed Top
  tile(64, [186, 44, 40], 12, (ox, oy) => rect(ox, oy, 2, 1, 12, 5, '#f4f1e8'));

  // 65: Bed Side
  tile(65, [156, 114, 62], 12, (ox, oy) => rect(ox, oy, 0, 0, 16, 8, '#b8322c'));

  // 66: Cactus Top
  tile(66, [60, 124, 48], 14, (ox, oy) => {
    for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) if ((x + y) % 5 === 0) dot(ox, oy, x, y, '#26541f');
  });

  // 67: Cactus Side
  tile(67, [56, 120, 46], 14, (ox, oy) => {
    for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, y % 3 === 0 ? '#dce6cb' : '#295e21');
  });

  // 68: Sugar Cane
  {
    const [ox, oy] = clearTile(68);
    for (const sx of [3, 8, 12]) {
      for (let y = 2; y < 16; y++) {
        dot(ox, oy, sx, y, y % 5 === 0 ? '#4c8734' : '#7bc756');
        dot(ox, oy, sx + 1, y, '#5aa63e');
      }
    }
  }

  // 69: Pumpkin Top
  tile(69, [216, 124, 30], 12, (ox, oy) => {
    for (let x = 3; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#a35711');
    rect(ox, oy, 7, 7, 2, 2, '#527530');
  });

  // 70: Pumpkin Face / Jack-o-Lantern
  tile(70, [216, 124, 30], 12, (ox, oy) => {
    for (let x = 3; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#a35711');
    for (const [px, py] of [[4, 5], [5, 5], [4, 6], [10, 5], [11, 5], [11, 6], [7, 8], [8, 8], [4, 11], [5, 12], [6, 12], [7, 11], [8, 11], [9, 12], [10, 12], [11, 11]]) {
      dot(ox, oy, px, py, '#fef08a');
    }
  });

  // 71: Ice - Semi-translucent glacier ice with fracture lines
  tile(71, [140, 196, 242], 14, (ox, oy) => {
    for (let i = 2; i < 11; i++) dot(ox, oy, i, i, '#f0f9ff');
    dot(ox, oy, 11, 5, '#ffffff'); dot(ox, oy, 4, 12, '#ffffff');
  });

  // 72: Deepslate
  tile(72, [66, 68, 76], 18, (ox, oy) => {
    for (let y = 4; y < 16; y += 6) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#282a30');
  });

  // 73: Bookshelf - Two shelves of colorful leather-bound books with gold bands
  {
    const ox = (73 % COLS) * TILE;
    const oy = Math.floor(73 / COLS) * TILE;
    rect(ox, oy, 0, 0, 16, 16, '#8f6133');
    rect(ox, oy, 0, 0, 16, 2, '#694420');
    rect(ox, oy, 0, 7, 16, 2, '#694420');
    rect(ox, oy, 0, 14, 16, 2, '#694420');
    rect(ox, oy, 0, 0, 1, 16, '#543619');
    rect(ox, oy, 15, 0, 1, 16, '#543619');
    const topBooks = [
      [1, 2, '#b91c1c', '#fde047'],
      [3, 2, '#1d4ed8', '#93c5fd'],
      [5, 2, '#15803d', '#86efac'],
      [7, 3, '#78350f', '#fde047'],
      [10, 2, '#7e22ce', '#e9d5ff'],
      [12, 3, '#c2410c', '#fed7aa'],
    ];
    for (const [bx, bw, col, rib] of topBooks) {
      rect(ox, oy, bx as number, 2, bw as number, 5, col as string);
      dot(ox, oy, bx as number, 3, rib as string);
      dot(ox, oy, (bx as number) + (bw as number) - 1, 3, rib as string);
    }
    const botBooks = [
      [1, 3, '#1e3a8a', '#60a5fa'],
      [4, 2, '#991b1b', '#fca5a5'],
      [6, 3, '#854d0e', '#fef08a'],
      [9, 2, '#14532d', '#4ade80'],
      [11, 2, '#581c87', '#d8b4fe'],
      [13, 2, '#0f766e', '#5eead4'],
    ];
    for (const [bx, bw, col, rib] of botBooks) {
      rect(ox, oy, bx as number, 9, bw as number, 5, col as string);
      dot(ox, oy, bx as number, 10, rib as string);
      dot(ox, oy, (bx as number) + (bw as number) - 1, 10, rib as string);
    }
  }

  // ==========================================
  // AXES, SHOVELS & EXPANDED ITEMS (74..100)
  // ==========================================

  const axe = (idx: number, blade: string, edge: string, rim = '#1c1e24') => {
    const [ox, oy] = clearTile(idx);
    for (let i = 2; i <= 11; i++) {
      dot(ox, oy, i, 15 - i, '#8b5f33');
      dot(ox, oy, i + 1, 15 - i, '#593b1d');
    }
    const axeHead = [
      [7, 2], [8, 2], [9, 2],
      [7, 3], [8, 3], [9, 3], [10, 3], [11, 3],
      [8, 4], [9, 4], [10, 4], [11, 4], [12, 4],
      [10, 5], [11, 5], [12, 5]
    ];
    for (const [x, y] of axeHead) dot(ox, oy, x, y, blade);
    dot(ox, oy, 11, 3, edge);
    dot(ox, oy, 12, 4, '#ffffff');
    dot(ox, oy, 12, 5, edge);
    dot(ox, oy, 7, 2, rim);
    dot(ox, oy, 7, 3, rim);
  };
  axe(74, '#ba8a50', '#7a5426');
  axe(75, '#9ea2a8', '#5e6166');
  axe(76, '#f0f4f8', '#94a0af');
  axe(77, '#62efff', '#199eb0');

  const shovel = (idx: number, blade: string, edge: string, rim = '#1c1e24') => {
    const [ox, oy] = clearTile(idx);
    for (let i = 2; i <= 9; i++) {
      dot(ox, oy, i, 15 - i, '#8b5f33');
      dot(ox, oy, i + 1, 15 - i, '#593b1d');
    }
    dot(ox, oy, 2, 14, '#593b1d');
    dot(ox, oy, 1, 13, '#593b1d');
    dot(ox, oy, 2, 12, '#8b5f33');
    const scoop = [
      [9, 4], [10, 3], [11, 3], [12, 3],
      [9, 5], [10, 4], [11, 4], [12, 4],
      [10, 5], [11, 5], [12, 5]
    ];
    for (const [x, y] of scoop) dot(ox, oy, x, y, blade);
    dot(ox, oy, 12, 3, '#ffffff');
    dot(ox, oy, 11, 5, edge);
    dot(ox, oy, 12, 5, edge);
    dot(ox, oy, 9, 4, rim);
  };
  shovel(78, '#ba8a50', '#7a5426');
  shovel(79, '#9ea2a8', '#5e6166');
  shovel(80, '#f0f4f8', '#94a0af');
  shovel(81, '#62efff', '#199eb0');

  gem(82, '#ecd0b0', '#c79b7b', '#926a4e'); // Raw Iron
  gem(83, '#fff2a4', '#e9bc3c', '#a87d16'); // Raw Gold
  { const [ox, oy] = clearTile(84); for (let y = 5; y <= 11; y++) for (let x = 3; x <= 12; x++) if (Math.hypot((x - 7.5) * 0.75, y - 8) < 3.6) dot(ox, oy, x, y, '#e8989a'); } // Raw Pork
  { const [ox, oy] = clearTile(85); for (let y = 5; y <= 11; y++) for (let x = 3; x <= 12; x++) if (Math.hypot((x - 7.5) * 0.75, y - 8) < 3.8) dot(ox, oy, x, y, '#c83f38'); } // Raw Beef
  { const [ox, oy] = clearTile(86); for (let y = 5; y <= 11; y++) for (let x = 3; x <= 12; x++) if (Math.hypot((x - 7.5) * 0.75, y - 8) < 3.8) dot(ox, oy, x, y, '#80442a'); } // Steak
  gem(87, '#ba7244', '#925631', '#64371d'); // Leather
  { const [ox, oy] = clearTile(88); for (let i = 3; i <= 12; i++) { dot(ox, oy, i, 15 - i, '#f2f2f2'); dot(ox, oy, i - 1, 14 - i, '#dbe0e5'); } } // Feather
  { const [ox, oy] = clearTile(89); for (let i = 3; i <= 12; i++) dot(ox, oy, i, 6 + ((Math.sin(i) * 3) | 0), '#e8ebf0'); } // String
  gem(90, '#7c8087', '#54575c', '#323438'); // Gunpowder
  { const [ox, oy] = clearTile(91); for (let i = 4; i <= 11; i++) dot(ox, oy, i, 15 - i, '#edeade'); dot(ox, oy, 3, 12, '#fffef7'); dot(ox, oy, 12, 3, '#fffef7'); } // Bone
  gem(92, '#666a73', '#3f4147', '#222326'); // Flint
  gem(93, '#76f2d8', '#1f7a6e', '#0e3832'); // Ender Pearl
  gem(94, '#ffffff', '#e8e2d8', '#b8b0a5'); // Nether Quartz

  // 95: Bow
  {
    const [ox, oy] = clearTile(95);
    for (let i = 3; i <= 12; i++) dot(ox, oy, 4, i, '#dbe0e5');
    for (const [x, y] of [[5, 3], [7, 4], [9, 6], [10, 8], [9, 10], [7, 11], [5, 12]]) dot(ox, oy, x, y, '#926536');
  }
  // 96: Arrow
  {
    const [ox, oy] = clearTile(96);
    for (let i = 3; i <= 12; i++) dot(ox, oy, i, 15 - i, '#9e7644');
    dot(ox, oy, 12, 3, '#d4d8e0'); dot(ox, oy, 11, 3, '#d4d8e0'); dot(ox, oy, 12, 4, '#d4d8e0');
    dot(ox, oy, 3, 12, '#f5f6f8'); dot(ox, oy, 2, 12, '#f5f6f8'); dot(ox, oy, 3, 13, '#f5f6f8');
  }
  // 97: Flint and Steel
  {
    const [ox, oy] = clearTile(97);
    for (let y = 5; y <= 11; y++) dot(ox, oy, 9, y, '#d4d8e0');
    dot(ox, oy, 10, 5, '#d4d8e0'); dot(ox, oy, 10, 11, '#d4d8e0');
    for (let y = 7; y <= 11; y++) for (let x = 4; x <= 6; x++) dot(ox, oy, x, y, '#34383e');
  }

  // 98..100: Buckets
  const bucket = (idx: number, fillCol?: string) => {
    const [ox, oy] = clearTile(idx);
    for (let y = 5; y <= 12; y++) {
      for (let x = 4; x <= 11; x++) {
        if (y === 12 && (x === 4 || x === 11)) continue;
        dot(ox, oy, x, y, x === 4 || x === 11 || y === 12 ? '#6f7580' : x === 5 ? '#f3f6fa' : '#d2d7e0');
      }
    }
    if (fillCol) rect(ox, oy, 5, 5, 6, 2, fillCol);
  };
  bucket(98);
  bucket(99, '#3b82f6'); // Water
  bucket(100, '#f97316'); // Lava

  // ==========================================
  // EXPANDED WOOD, STONE & NATURE (101..171)
  // ==========================================

  tile(101, [88, 72, 40], 16, (ox, oy) => { for (let y = 1; y < 16; y += 4) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#4a3d20'); });
  leaves(102, [46, 115, 30], '#3e9e2a', '#64cf48');
  tile(103, [104, 98, 90], 16, (ox, oy) => { for (let x = 2; x < 15; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#4a453f'); });
  leaves(104, [96, 134, 42], '#7fb53e', '#abd662');

  planks(105, [112, 80, 46], '#885e34', '#44301a', '#543c22'); // Spruce Planks
  planks(106, [214, 198, 146], '#eedeb2', '#a69464', '#b2a16e'); // Birch Planks
  planks(107, [168, 120, 86], '#c08b66', '#724e36', '#80583e'); // Jungle Planks

  // 108..111: Stone Bricks
  tile(108, [122, 124, 128], 14, (ox, oy) => {
    for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) {
      dot(ox, oy, x, y, '#4a4c50');
      dot(ox, oy, x, (y + 1) & 15, '#9ea1a8');
    }
    for (let x = 7; x < 16; x += 8) for (let y = 0; y < 16; y++) {
      if (y % 8 < 4) dot(ox, oy, x, y, '#4a4c50');
      else dot(ox, oy, (x + 4) & 15, y, '#4a4c50');
    }
  });
  tile(109, [118, 122, 118], 16, (ox, oy) => {
    for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#4a4c50');
    for (let i = 0; i < 42; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#448c3a' : '#65b54c');
  });
  tile(110, [158, 160, 164], 10, (ox, oy) => borderBevel(ox, oy, '#b8bac0', '#707278'));
  tile(111, [120, 122, 126], 12, (ox, oy) => {
    borderBevel(ox, oy, '#9ea1a8', '#4a4c50');
    for (let k = 2; k <= 13; k++) { dot(ox, oy, k, 2, '#4a4c50'); dot(ox, oy, k, 13, '#4a4c50'); dot(ox, oy, 2, k, '#4a4c50'); dot(ox, oy, 13, k, '#4a4c50'); }
    for (let k = 5; k <= 10; k++) { dot(ox, oy, k, 5, '#4a4c50'); dot(ox, oy, k, 10, '#4a4c50'); }
  });

  // 112..121: Red Sand, Terracotta, Mycelium, Giant Mushrooms
  tile(112, [194, 100, 44], 18);
  tile(113, [152, 92, 68], 12);
  tile(114, [162, 82, 38], 12);
  tile(115, [186, 134, 36], 12);
  tile(116, [210, 178, 162], 12);
  tile(117, [110, 98, 104], 20, (ox, oy) => { for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#9a8992'); });
  tile(118, [122, 90, 58], 20, (ox, oy) => rect(ox, oy, 0, 0, 16, 4, '#6e6268'));
  tile(119, [188, 44, 40], 16, (ox, oy) => {
    for (const [px, py] of [[3, 3], [10, 4], [6, 10], [12, 11]]) rect(ox, oy, px, py, 2, 2, '#f4efe6');
  });
  tile(120, [148, 110, 80], 18);
  tile(121, [210, 206, 196], 12);

  // 122..135: Bamboo, Melon, Clay, Mineral Blocks, Ores
  {
    const [ox, oy] = clearTile(122);
    for (let y = 0; y < 16; y++) { dot(ox, oy, 7, y, y % 5 === 0 ? '#427d20' : '#65b536'); dot(ox, oy, 8, y, '#52962a'); }
    dot(ox, oy, 5, 4, '#7cd145'); dot(ox, oy, 10, 10, '#7cd145');
  }
  tile(123, [108, 160, 46], 14, (ox, oy) => { for (let y = 0; y < 16; y++) dot(ox, oy, 7, y, '#4a7a20'); });
  tile(124, [108, 160, 46], 14, (ox, oy) => { for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#4a7a20'); });
  tile(125, [158, 166, 180], 14);
  tile(126, [24, 24, 28], 14, (ox, oy) => borderBevel(ox, oy, '#3f3f46', '#09090b'));
  tile(127, [222, 226, 232], 10, (ox, oy) => borderBevel(ox, oy, '#ffffff', '#94a3b8'));
  tile(128, [248, 208, 70], 12, (ox, oy) => borderBevel(ox, oy, '#fff3a6', '#b88318'));
  tile(129, [92, 232, 242], 12, (ox, oy) => borderBevel(ox, oy, '#d1fcff', '#1fa6b8'));
  tile(130, [58, 224, 120], 12, (ox, oy) => borderBevel(ox, oy, '#b5ffd0', '#168c44'));
  tile(131, [34, 72, 168], 20, (ox, oy) => borderBevel(ox, oy, '#5c8dff', '#163180'));
  tile(132, [184, 28, 24], 18, (ox, oy) => borderBevel(ox, oy, '#ff6660', '#7f1d1d'));
  ore(133, '#8f4724', '#d07644', '#58b89e'); // Copper Ore
  ore(134, '#142d78', '#2450cc', '#6090f8'); // Lapis Ore
  ore(135, '#7a120e', '#d0221c', '#ff665c'); // Redstone Ore

  // 136..147: Farmland, Wheat, Door, Ladder, Fence, Lantern, Campfire, Hay
  tile(136, [92, 62, 36], 16, (ox, oy) => { for (let y = 2; y < 16; y += 4) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#3c2614'); });
  const crop = (idx: number, h: number, col: string) => {
    const [ox, oy] = clearTile(idx);
    for (const sx of [3, 6, 9, 12]) for (let y = 15; y >= 16 - h; y--) dot(ox, oy, sx, y, col);
  };
  crop(137, 5, '#5ca832'); crop(138, 10, '#8db844'); crop(139, 14, '#e0bc42');
  tile(140, [158, 116, 66], 12, (ox, oy) => {
    borderBevel(ox, oy, '#754e24', '#4a3114');
    for (let y = 2; y <= 6; y++) for (let x = 3; x <= 12; x++) if (x % 4 !== 0 && y !== 4) ctx.clearRect(ox + x, oy + y, 1, 1);
    dot(ox, oy, 12, 9, '#dfe3e8');
  });
  { const [ox, oy] = clearTile(141); rect(ox, oy, 1, 0, 2, 16, '#8f6334'); }
  {
    const [ox, oy] = clearTile(142);
    for (let y = 0; y < 16; y++) { dot(ox, oy, 3, y, '#8f6334'); dot(ox, oy, 12, y, '#8f6334'); }
    for (const ry of [2, 6, 10, 14]) rect(ox, oy, 3, ry, 10, 1, '#b8884d');
  }
  {
    const [ox, oy] = clearTile(143);
    rect(ox, oy, 3, 1, 2, 15, '#a37b49');
    rect(ox, oy, 11, 1, 2, 15, '#a37b49');
    rect(ox, oy, 0, 5, 16, 2, '#b88e58');
    rect(ox, oy, 0, 11, 16, 2, '#b88e58');
  }
  {
    const [ox, oy] = clearTile(144);
    for (let y = 5; y <= 13; y++) for (let x = 5; x <= 10; x++) dot(ox, oy, x, y, x === 5 || x === 10 || y === 5 || y === 13 ? '#2c3038' : '#ffcf5c');
    rect(ox, oy, 6, 7, 4, 4, '#fff2b2');
    dot(ox, oy, 7, 3, '#32363e'); dot(ox, oy, 8, 3, '#32363e');
  }
  {
    const [ox, oy] = clearTile(145);
    rect(ox, oy, 2, 13, 12, 2, '#6b4726');
    for (let y = 6; y <= 12; y++) for (let x = 5; x <= 10; x++) if (Math.abs(x - 7.5) < (y - 4) * 0.5) dot(ox, oy, x, y, y < 9 ? '#ffe570' : '#ff8c24');
  }
  tile(146, [212, 176, 56], 16);
  tile(147, [212, 176, 56], 16, (ox, oy) => { rect(ox, oy, 0, 5, 16, 1, '#b8322c'); rect(ox, oy, 0, 10, 16, 1, '#b8322c'); });

  // 148..160: Enchanting, Anvil, Brewing, Jukebox, Lever, Redstone Lamp, Wire, Piston
  tile(148, [168, 38, 38], 14, (ox, oy) => {
    borderBevel(ox, oy, '#4b2a6e', '#1c1029');
    rect(ox, oy, 4, 4, 8, 8, '#f5e8d0');
    rect(ox, oy, 5, 5, 6, 6, '#5ae0eb');
  });
  tile(149, [28, 20, 42], 12, (ox, oy) => {
    rect(ox, oy, 0, 0, 16, 5, '#a82828');
    rect(ox, oy, 2, 1, 2, 2, '#5ae0eb');
    rect(ox, oy, 12, 1, 2, 2, '#5ae0eb');
  });
  tile(150, [68, 70, 78], 12, (ox, oy) => borderBevel(ox, oy, '#8d909c', '#2b2d33'));
  tile(151, [68, 70, 78], 12, (ox, oy) => rect(ox, oy, 2, 0, 12, 5, '#43464d'));
  {
    const [ox, oy] = clearTile(152);
    rect(ox, oy, 4, 14, 8, 2, '#5e6068');
    rect(ox, oy, 7, 3, 2, 11, '#f5c442');
    dot(ox, oy, 4, 8, '#38bdf8'); dot(ox, oy, 11, 8, '#ef4444');
  }
  tile(153, [118, 76, 42], 12, (ox, oy) => { borderBevel(ox, oy, '#8f5f34', '#4d2f18'); rect(ox, oy, 4, 7, 8, 2, '#18181b'); });
  { const [ox, oy] = clearTile(154); rect(ox, oy, 5, 11, 6, 5, '#6b6d72'); for (let i = 0; i < 6; i++) dot(ox, oy, 7 - i, 11 - i, '#8f6334'); }
  { const [ox, oy] = clearTile(155); rect(ox, oy, 5, 11, 6, 5, '#6b6d72'); for (let i = 0; i < 6; i++) dot(ox, oy, 8 + i, 11 - i, '#ef4444'); }
  tile(156, [92, 60, 36], 14, (ox, oy) => { for (let i = 0; i < 16; i += 4) for (let j = 0; j < 16; j++) { dot(ox, oy, i, j, '#3b2414'); dot(ox, oy, j, i, '#3b2414'); } });
  tile(157, [248, 206, 108], 16, (ox, oy) => rect(ox, oy, 4, 4, 8, 8, '#fff4b8'));
  { const [ox, oy] = clearTile(158); rect(ox, oy, 1, 7, 14, 2, '#dc2626'); rect(ox, oy, 7, 1, 2, 14, '#ef4444'); }
  tile(159, [168, 128, 76], 12, (ox, oy) => borderBevel(ox, oy, '#cf9d5e', '#735027'));
  tile(160, [114, 116, 120], 16, (ox, oy) => rect(ox, oy, 0, 0, 16, 4, '#b0864f'));

  // 161..171: End Stone, Portal Frame, Purpur, Dragon Egg, Crystal, Colored Wool
  tile(161, [222, 222, 162], 22, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#bdbd82'); });
  tile(162, [58, 115, 98], 14, (ox, oy) => { rect(ox, oy, 4, 4, 8, 8, '#dedea2'); rect(ox, oy, 7, 7, 2, 2, '#22c4a1'); });
  tile(163, [222, 222, 162], 16, (ox, oy) => rect(ox, oy, 0, 0, 16, 5, '#3b7362'));
  tile(164, [10, 12, 26], 10, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#38bdf8' : '#c084fc'); });
  tile(165, [168, 118, 168], 14, (ox, oy) => { for (let i = 0; i < 16; i += 8) for (let j = 0; j < 16; j++) { dot(ox, oy, i, j, '#6e476e'); dot(ox, oy, j, i, '#6e476e'); } });
  tile(166, [34, 20, 44], 16, (ox, oy) => { for (let i = 0; i < 16; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#7e22ce'); });
  {
    const [ox, oy] = clearTile(167);
    for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) {
      const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
      if (d <= 5) dot(ox, oy, x, y, d < 2.2 ? '#fbcfe8' : '#d946ef');
    }
  }
  tile(168, [184, 50, 44], 14);
  tile(169, [46, 75, 168], 14);
  tile(170, [224, 184, 52], 14);
  tile(171, [67, 115, 40], 14);

  // ==========================================
  // EXPANDED ITEMS, FOODS, POTIONS & ARMOR (172..252)
  // ==========================================

  gem(172, '#fff5a6', '#f2cf4e', '#b58d1b');
  gem(173, '#4a433e', '#2e2926', '#181513');
  ingot(174, '#6b3216', '#f5a97f', '#d67c4b', '#8f4724');
  gem(175, '#ff6b66', '#e32620', '#8f120e');
  gem(176, '#6b94ff', '#2653cc', '#122c7a');
  gem(177, '#c8d1e0', '#9fa8ba', '#6e7687');
  ingot(178, '#4a1b12', '#d46c55', '#9e4735', '#63281b');
  { const [ox, oy] = clearTile(179); rect(ox, oy, 4, 3, 8, 10, '#f0eee6'); }
  { const [ox, oy] = clearTile(180); rect(ox, oy, 4, 3, 8, 10, '#754728'); rect(ox, oy, 11, 3, 1, 10, '#ece8dc'); }
  gem(181, '#ffffff', '#f2f2ef', '#d4d4cf');
  { const [ox, oy] = clearTile(182); for (const [px, py] of [[5, 7], [9, 6], [7, 10], [10, 10]]) dot(ox, oy, px, py, '#76b843'); }
  { const [ox, oy] = clearTile(183); for (let i = 3; i <= 12; i++) { dot(ox, oy, i, 15 - i, '#d9b543'); dot(ox, oy, i - 1, 14 - i, '#edd16b'); } }
  { const [ox, oy] = clearTile(184); for (let y = 6; y <= 10; y++) for (let x = 3; x <= 12; x++) if (Math.hypot((x - 7.5) * 0.65, y - 8) < 3.4) dot(ox, oy, x, y, y < 8 ? '#e0a448' : '#ad6d23'); }
  { const [ox, oy] = clearTile(185); for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if (x + y >= 11 && x + y <= 19) dot(ox, oy, x, y, y === 11 ? '#5aa334' : '#e0483d'); }
  gem(186, '#fffbf0', '#ede5cf', '#c4baa3');
  bucket(187, '#f8fafc');
  { const [ox, oy] = clearTile(188); rect(ox, oy, 3, 6, 10, 2, '#f8fafc'); rect(ox, oy, 3, 8, 10, 5, '#c98842'); dot(ox, oy, 6, 6, '#ef4444'); dot(ox, oy, 10, 6, '#ef4444'); }
  { const [ox, oy] = clearTile(189); dot(ox, oy, 7, 3, '#6b4726'); for (let y = 5; y <= 12; y++) for (let x = 4; x <= 11; x++) if (Math.hypot(x - 7.5, y - 8.5) < 4.2) dot(ox, oy, x, y, '#f7d147'); }
  gem(190, '#f0bc75', '#c9934d', '#8c5d26');
  gem(191, '#e0bc7e', '#b89458', '#826230');
  { const [ox, oy] = clearTile(192); for (let i = 3; i <= 11; i++) { dot(ox, oy, i, 15 - i, '#e87620'); dot(ox, oy, i, 14 - i, '#f5913b'); } dot(ox, oy, 12, 3, '#4da336'); }
  gem(193, '#f2a45c', '#c96f28', '#854210');
  { const [ox, oy] = clearTile(194); for (let i = 2; i <= 13; i++) { dot(ox, oy, i, 15 - i, '#ffcf48'); dot(ox, oy, i + 1, 15 - i, '#ff9419'); } }
  gem(195, '#ffcf5c', '#ff9019', '#c75208');
  gem(196, '#c7343c', '#8f1d24', '#540d12');
  gem(197, '#ffffff', '#d8e6f0', '#96b3c7');
  gem(198, '#a6eb8f', '#74c45c', '#458a30');
  gem(199, '#9bfae2', '#22c4a1', '#0f5c4b');

  const potion = (idx: number, col: string) => {
    const [ox, oy] = clearTile(idx);
    dot(ox, oy, 7, 3, '#8f6334'); dot(ox, oy, 8, 3, '#8f6334');
    rect(ox, oy, 5, 6, 6, 2, '#d1e5f0');
    rect(ox, oy, 5, 8, 6, 5, col);
    dot(ox, oy, 6, 9, '#ffffff');
  };
  potion(200, '#ef4444'); potion(201, '#9333ea'); potion(252, '#38bdf8');

  const armorPiece = (idx: number, slot: 'helm' | 'chest' | 'legs' | 'boots', col: string, hi: string) => {
    const [ox, oy] = clearTile(idx);
    if (slot === 'helm') {
      for (let y = 4; y <= 10; y++) for (let x = 4; x <= 11; x++) if (y < 8 || x <= 5 || x >= 10) dot(ox, oy, x, y, y === 4 ? hi : col);
    } else if (slot === 'chest') {
      for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) if (y <= 6 || (x >= 5 && x <= 10)) dot(ox, oy, x, y, y === 3 ? hi : col);
    } else if (slot === 'legs') {
      for (let y = 3; y <= 12; y++) for (let x = 4; x <= 11; x++) if (y <= 6 || x <= 6 || x >= 9) dot(ox, oy, x, y, y === 3 ? hi : col);
    } else {
      for (let y = 7; y <= 12; y++) for (let x = 3; x <= 12; x++) if (x <= 6 || x >= 9) dot(ox, oy, x, y, y === 7 ? hi : col);
    }
  };

  armorPiece(202, 'helm', '#8f522e', '#b56e40');
  armorPiece(203, 'chest', '#8f522e', '#b56e40');
  armorPiece(215, 'legs', '#8f522e', '#b56e40');
  armorPiece(216, 'boots', '#8f522e', '#b56e40');

  armorPiece(217, 'helm', '#cfd5de', '#f8fafc');
  armorPiece(207, 'chest', '#cfd5de', '#f8fafc');
  armorPiece(218, 'legs', '#cfd5de', '#f8fafc');
  armorPiece(219, 'boots', '#cfd5de', '#f8fafc');

  armorPiece(220, 'helm', '#43d5e3', '#a6f9ff');
  armorPiece(211, 'chest', '#43d5e3', '#a6f9ff');
  armorPiece(221, 'legs', '#43d5e3', '#a6f9ff');
  armorPiece(222, 'boots', '#43d5e3', '#a6f9ff');

  const hoe = (idx: number, blade: string, edge: string) => {
    const [ox, oy] = clearTile(idx);
    for (let i = 2; i <= 12; i++) dot(ox, oy, i, 15 - i, '#7a542b');
    for (let x = 7; x <= 12; x++) { dot(ox, oy, x, 3, blade); dot(ox, oy, x, 4, edge); }
  };
  hoe(204, '#ba8a50', '#7a5426');
  hoe(205, '#9ea2a8', '#5e6166');
  hoe(206, '#f0f4f8', '#94a0af');
  hoe(208, '#62efff', '#199eb0');

  {
    const [ox, oy] = clearTile(209);
    for (let i = 3; i <= 9; i++) { dot(ox, oy, i, 11 - i, '#d2d4d8'); dot(ox, oy, i + 3, 12 - i, '#d2d4d8'); }
    dot(ox, oy, 4, 11, '#b8322c'); dot(ox, oy, 10, 11, '#b8322c');
  }
  {
    const [ox, oy] = clearTile(210);
    for (let i = 3; i <= 11; i++) dot(ox, oy, i, 15 - i, '#9c7847');
    for (let y = 4; y <= 11; y++) dot(ox, oy, 12, y, '#e5e7eb');
  }
  {
    const [ox, oy] = clearTile(212);
    for (let y = 3; y <= 12; y++) for (let x = 4; x <= 11; x++) dot(ox, oy, x, y, x === 4 || x === 11 || y === 3 || y === 12 ? '#cfd5de' : '#9c6e3b');
  }
  gem(213, '#ef4444', '#cfd5de', '#6e7682');
  gem(214, '#fff4a6', '#f2cf4e', '#4b5563');

  gem(223, '#7d5b58', '#5c4240', '#382422');
  ingot(224, '#1c181a', '#706368', '#4c4347', '#2b2427');
  sword(225, '#6e6268', '#3d3438');
  pick(226, '#6e6268', '#3d3438');
  axe(227, '#6e6268', '#3d3438');
  shovel(228, '#6e6268', '#3d3438');
  tile(229, [92, 66, 58], 16);
  tile(230, [92, 66, 58], 18, (ox, oy) => rect(ox, oy, 0, 7, 16, 1, '#4a3028'));

  gem(231, '#f2a174', '#d17849', '#6bbfa6');
  gem(232, '#f0b881', '#c77f42', '#8f5222');
  gem(233, '#ffdede', '#ebbfbf', '#c78f8f');
  gem(234, '#c8d9eb', '#9cb3c9', '#677c94');
  gem(235, '#f2cf96', '#d4a66a', '#966b38');
  { const [ox, oy] = clearTile(236); for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.5 && !(x > 8 && y > 7 && y < 10)) dot(ox, oy, x, y, '#3b8234'); }
  { const [ox, oy] = clearTile(237); rect(ox, oy, 6, 7, 4, 6, '#d2cec4'); rect(ox, oy, 4, 4, 8, 4, '#8f6948'); }
  { const [ox, oy] = clearTile(238); rect(ox, oy, 6, 7, 4, 6, '#d2cec4'); rect(ox, oy, 4, 4, 8, 4, '#cf2b27'); dot(ox, oy, 6, 5, '#ffffff'); dot(ox, oy, 9, 6, '#ffffff'); }
  { const [ox, oy] = clearTile(239); rect(ox, oy, 4, 7, 8, 2, '#a67652'); rect(ox, oy, 4, 9, 8, 3, '#7a522e'); }
  { const [ox, oy] = clearTile(240); rect(ox, oy, 4, 8, 8, 4, '#9e7442'); }
  { const [ox, oy] = clearTile(241); for (let y = 6; y < 16; y++) dot(ox, oy, 7, y, '#78522b'); dot(ox, oy, 7, 4, '#ff2620'); dot(ox, oy, 8, 4, '#ff6660'); }
  { const [ox, oy] = clearTile(242); for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.5) dot(ox, oy, x, y, Math.hypot(x - 7.5, y - 7.5) < 1.6 ? '#22c55e' : '#18181b'); }
  tile(243, [26, 18, 38], 16, (ox, oy) => { for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#a855f7'); });

  sword(244, '#fff099', '#eab938');
  pick(245, '#fff099', '#eab938');
  axe(246, '#fff099', '#eab938');
  shovel(247, '#fff099', '#eab938');
  armorPiece(248, 'helm', '#eab938', '#fff099');
  armorPiece(249, 'chest', '#eab938', '#fff099');
  armorPiece(250, 'legs', '#eab938', '#fff099');
  armorPiece(251, 'boots', '#eab938', '#fff099');

  // ==========================================
  // MODERN BLOCKS & GEAR (253..297)
  // ==========================================

  // 253: Copper Block
  tile(253, [202, 114, 72], 14, (ox, oy) => {
    borderBevel(ox, oy, '#f2a174', '#7a3e21');
    for (let i = 0; i < 16; i++) { dot(ox, oy, i, 7, '#7a3e21'); dot(ox, oy, 7, i, '#7a3e21'); }
    for (const [rx, ry] of [[2, 2], [5, 2], [9, 2], [13, 2], [2, 9], [13, 13]]) dot(ox, oy, rx, ry, '#58b89e');
  });

  // 254: Amethyst Block
  tile(254, [138, 80, 198], 18, (ox, oy) => {
    borderBevel(ox, oy, '#d8b4fe', '#581c87');
    for (let i = 2; i < 13; i++) { dot(ox, oy, i, 15 - i, '#c084fc'); dot(ox, oy, i + 1, 15 - i, '#e9d5ff'); }
  });

  // 255: Budding Amethyst
  tile(255, [118, 60, 178], 16, (ox, oy) => {
    borderBevel(ox, oy, '#d8b4fe', '#4c1d95');
    for (const [cx, cy] of [[4, 4], [11, 4], [4, 11], [11, 11]]) {
      dot(ox, oy, cx, cy, '#f5d0fe'); dot(ox, oy, cx - 1, cy - 1, '#e879f9'); dot(ox, oy, cx + 1, cy + 1, '#e879f9');
    }
  });

  // 256: Magma Block
  tile(256, [66, 26, 22], 18, (ox, oy) => {
    for (let i = 0; i < 16; i++) {
      dot(ox, oy, i, (Math.sin(i * 0.8) * 3 + 7) | 0, '#ff8811');
      dot(ox, oy, (Math.cos(i * 0.9) * 3 + 8) | 0, i, '#ffd13b');
    }
  });

  // 257: Soul Lantern
  {
    const [ox, oy] = clearTile(257);
    for (let y = 5; y <= 13; y++) for (let x = 5; x <= 10; x++) dot(ox, oy, x, y, x === 5 || x === 10 || y === 5 || y === 13 ? '#2c3038' : '#38bdf8');
    rect(ox, oy, 6, 7, 4, 4, '#bae6fd');
    dot(ox, oy, 7, 3, '#32363e'); dot(ox, oy, 8, 3, '#32363e');
  }

  // 258: Sea Lantern
  tile(258, [186, 242, 236], 10, (ox, oy) => {
    borderBevel(ox, oy, '#64c2b5', '#3d8a80');
    rect(ox, oy, 3, 3, 10, 10, '#e6fffb');
    rect(ox, oy, 5, 5, 6, 6, '#ffffff');
  });

  // 259: Prismarine
  tile(259, [84, 162, 150], 24, (ox, oy) => {
    for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#59b5a6' : '#3b7a72');
  });

  // 260: Honey Block
  {
    const ox = (260 % COLS) * TILE;
    const oy = Math.floor(260 / COLS) * TILE;
    ctx.clearRect(ox, oy, 16, 16);
    rect(ox, oy, 0, 0, 16, 16, 'rgba(245,166,35,0.82)');
    borderBevel(ox, oy, '#ffd875', '#c97810');
    rect(ox, oy, 3, 3, 10, 10, 'rgba(255,204,77,0.88)');
  }

  // 261..262: Beehive
  planks(261, [196, 152, 84], '#e0b367', '#8c652c', '#9e7434');
  tile(262, [196, 152, 84], 12, (ox, oy) => {
    rect(ox, oy, 0, 4, 16, 1, '#7a5622');
    rect(ox, oy, 0, 10, 16, 1, '#7a5622');
    rect(ox, oy, 3, 6, 10, 2, '#2b1e12');
    dot(ox, oy, 5, 8, '#f5b82e'); dot(ox, oy, 10, 8, '#f5b82e');
  });

  // 263: Bell
  {
    const [ox, oy] = clearTile(263);
    rect(ox, oy, 2, 2, 12, 2, '#6e4a22');
    rect(ox, oy, 5, 4, 6, 7, '#f7c948');
    rect(ox, oy, 4, 10, 8, 2, '#ffd866');
    dot(ox, oy, 7, 12, '#78522b');
  }

  // 264..266: Stained Glass Blue, Red, Tinted
  const glassCol = (idx: number, fill: string, rimHi: string, rimLo: string) => {
    const [ox, oy] = clearTile(idx);
    rect(ox, oy, 1, 1, 14, 14, fill);
    borderBevel(ox, oy, rimHi, rimLo);
    for (let i = 2; i <= 5; i++) dot(ox, oy, i, i, 'rgba(255,255,255,0.55)');
  };
  glassCol(264, 'rgba(59,130,246,0.42)', '#93c5fd', '#1d4ed8');
  glassCol(265, 'rgba(239,68,68,0.42)', '#fca5a5', '#b91c1c');
  glassCol(266, 'rgba(30,22,42,0.72)', '#6b5c82', '#171121');

  // 267: Netherite Block
  tile(267, [66, 58, 62], 12, (ox, oy) => {
    borderBevel(ox, oy, '#85777d', '#241e21');
    rect(ox, oy, 3, 3, 10, 10, '#362e32');
  });

  // 268..269: Oak Trapdoor Closed & Open
  tile(268, [164, 124, 72], 12, (ox, oy) => {
    borderBevel(ox, oy, '#c2995c', '#593e1e');
    for (const [rx, ry] of [[3, 3], [9, 3], [3, 9], [9, 9]]) rect(ox, oy, rx, ry, 4, 4, '#593e1e');
    rect(ox, oy, 2, 13, 3, 1, '#9ca3af');
  });
  {
    const [ox, oy] = clearTile(269);
    rect(ox, oy, 0, 12, 16, 4, '#a37b49');
    rect(ox, oy, 2, 13, 3, 1, '#d1d5db');
  }

  // 270..271: Bone Block
  tile(270, [228, 224, 206], 10, (ox, oy) => {
    borderBevel(ox, oy, '#faf8f0', '#b8b29c');
    rect(ox, oy, 5, 5, 6, 6, '#aba58f');
  });
  tile(271, [230, 226, 208], 10, (ox, oy) => {
    for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#bdb7a0');
  });

  // 272..273: Note Block
  tile(272, [118, 72, 44], 12, (ox, oy) => {
    borderBevel(ox, oy, '#945b38', '#472a18');
    rect(ox, oy, 6, 4, 4, 8, '#29180d');
  });
  tile(273, [118, 72, 44], 12, (ox, oy) => {
    borderBevel(ox, oy, '#945b38', '#472a18');
    rect(ox, oy, 6, 4, 2, 7, '#29180d');
    rect(ox, oy, 7, 4, 3, 2, '#facc15');
    rect(ox, oy, 4, 9, 3, 3, '#facc15');
  });

  // 274: Target Block
  tile(274, [232, 222, 204], 10, (ox, oy) => {
    borderBevel(ox, oy, '#e6b84c', '#b37e1e');
    for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      if (d > 4.5 && d <= 6) dot(ox, oy, x, y, '#dc2626');
      else if (d <= 2.2) dot(ox, oy, x, y, '#dc2626');
    }
  });

  // 275: Sweet Berry Bush
  {
    const [ox, oy] = clearTile(275);
    for (let y = 4; y < 16; y++) for (let x = 2; x <= 13; x++) if ((x + y) % 3 !== 0) dot(ox, oy, x, y, y < 9 ? '#3d8036' : '#2a5924');
    for (const [bx, by] of [[4, 7], [10, 6], [6, 11], [11, 12], [8, 8]]) { dot(ox, oy, bx, by, '#e02424'); dot(ox, oy, bx + 1, by, '#9b1c1c'); }
  }

  // 276: Rail
  {
    const [ox, oy] = clearTile(276);
    for (const ry of [2, 6, 10, 14]) rect(ox, oy, 2, ry, 12, 2, '#825a30');
    rect(ox, oy, 3, 0, 2, 16, '#cbd5e1');
    rect(ox, oy, 11, 0, 2, 16, '#cbd5e1');
  }

  // 277..278: Poppy & Dandelion
  {
    const [ox, oy] = clearTile(277);
    for (let y = 7; y < 16; y++) dot(ox, oy, 7, y, '#3f7d28');
    rect(ox, oy, 5, 3, 5, 4, '#dc2626');
    dot(ox, oy, 7, 5, '#18181b');
  }
  {
    const [ox, oy] = clearTile(278);
    for (let y = 7; y < 16; y++) dot(ox, oy, 7, y, '#3f7d28');
    rect(ox, oy, 5, 3, 5, 4, '#facc15');
    dot(ox, oy, 7, 5, '#eab308');
  }

  // 279: Beacon
  tile(279, [186, 240, 250], 10, (ox, oy) => {
    borderBevel(ox, oy, '#e0faff', '#88c8d4');
    rect(ox, oy, 2, 12, 12, 3, '#22142e');
    rect(ox, oy, 4, 4, 8, 7, '#38bdf8');
    rect(ox, oy, 6, 5, 4, 5, '#ffffff');
  });

  // 280: Deepslate Bricks
  tile(280, [58, 60, 66], 12, (ox, oy) => {
    for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) dot(ox, oy, x, y, '#242529');
    for (let x = 7; x < 16; x += 8) for (let y = 0; y < 16; y++) dot(ox, oy, y % 8 < 4 ? x : (x + 4) & 15, y, '#242529');
  });

  // 281: Calcite
  tile(281, [236, 234, 224], 12, (ox, oy) => {
    for (let i = 0; i < 16; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#ccc9ba');
  });

  // 282..297: Items, Weapons, Food, Netherite Gear
  gem(282, '#f5d0fe', '#c084fc', '#7e22ce');
  gem(283, '#fef08a', '#f5b82e', '#b45309');
  potion(284, '#f59e0b');
  {
    const [ox, oy] = clearTile(285);
    rect(ox, oy, 6, 3, 4, 2, '#4da336');
    rect(ox, oy, 4, 6, 3, 3, '#dc2626');
    rect(ox, oy, 9, 7, 3, 3, '#b91c1c');
    rect(ox, oy, 6, 10, 3, 3, '#ef4444');
  }
  {
    const [ox, oy] = clearTile(286);
    for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.3) dot(ox, oy, x, y, '#c28342');
    for (const [cx, cy] of [[6, 6], [9, 6], [6, 9], [9, 8]]) dot(ox, oy, cx, cy, '#422814');
  }
  {
    const [ox, oy] = clearTile(287);
    rect(ox, oy, 6, 3, 4, 9, '#f7d147');
    rect(ox, oy, 3, 6, 10, 2, '#fde047');
    dot(ox, oy, 6, 5, '#22c55e'); dot(ox, oy, 9, 5, '#22c55e');
  }
  gem(288, '#fef08a', '#f97316', '#9a3412');
  {
    const [ox, oy] = clearTile(289);
    for (let i = 3; i <= 12; i++) dot(ox, oy, i, 15 - i, '#8f6234');
    rect(ox, oy, 4, 3, 8, 2, '#cbd5e1');
    rect(ox, oy, 5, 5, 1, 6, '#e5e7eb');
  }
  {
    const [ox, oy] = clearTile(290);
    for (let i = 2; i <= 13; i++) dot(ox, oy, i, 15 - i, '#43d9c8');
    dot(ox, oy, 11, 2, '#99f6e4'); dot(ox, oy, 13, 4, '#99f6e4');
  }
  {
    const [ox, oy] = clearTile(291);
    for (let i = 4; i <= 11; i++) { dot(ox, oy, i, 15 - i, '#d17849'); dot(ox, oy, i + 1, 15 - i, '#9a4f26'); }
    dot(ox, oy, 12, 3, '#c084fc'); dot(ox, oy, 13, 2, '#f5d0fe');
  }
  gem(292, '#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8');
  hoe(293, '#6e6268', '#3d3438');
  armorPiece(294, 'helm', '#4c4347', '#827379');
  armorPiece(295, 'chest', '#4c4347', '#827379');
  armorPiece(296, 'legs', '#4c4347', '#827379');
  armorPiece(297, 'boots', '#4c4347', '#827379');

  // ==========================================
  // SOUND-MATCHED & UTILITY BLOCKS (298..351)
  // ==========================================

  // 298..299: Barrel
  tile(298, [148, 108, 64], 12, (ox, oy) => { borderBevel(ox, oy, '#ba8e54', '#5c3f1f'); rect(ox, oy, 7, 7, 2, 2, '#3b2814'); });
  tile(299, [156, 114, 68], 12, (ox, oy) => { rect(ox, oy, 0, 3, 16, 2, '#4b5563'); rect(ox, oy, 0, 11, 16, 2, '#4b5563'); });

  // 300: Shulker Box
  tile(300, [148, 92, 178], 14, (ox, oy) => { borderBevel(ox, oy, '#c084fc', '#6b21a8'); rect(ox, oy, 0, 7, 16, 2, '#581c87'); });

  // 301..302: Ender Chest
  tile(301, [26, 42, 46], 10, (ox, oy) => borderBevel(ox, oy, '#3a5c62', '#101d20'));
  tile(302, [26, 42, 46], 10, (ox, oy) => { borderBevel(ox, oy, '#3a5c62', '#101d20'); rect(ox, oy, 0, 5, 16, 1, '#101d20'); rect(ox, oy, 7, 4, 2, 3, '#5eead4'); });

  // 303..304: Blast Furnace
  tile(303, [86, 89, 96], 12, (ox, oy) => borderBevel(ox, oy, '#b0b4bd', '#4b4e54'));
  tile(304, [78, 82, 90], 12, (ox, oy) => { rect(ox, oy, 3, 4, 10, 4, '#24262b'); rect(ox, oy, 3, 10, 10, 4, '#f97316'); rect(ox, oy, 5, 11, 6, 2, '#fef08a'); });

  // 305..306: Smoker
  tile(305, [92, 82, 72], 12, (ox, oy) => borderBevel(ox, oy, '#b8a898', '#524438'));
  tile(306, [98, 78, 56], 14, (ox, oy) => { rect(ox, oy, 3, 3, 10, 5, '#4b5563'); rect(ox, oy, 4, 9, 8, 5, '#ea580c'); });

  // 307..308: Composter
  tile(307, [104, 72, 38], 12, (ox, oy) => { borderBevel(ox, oy, '#c29258', '#5e3f1c'); rect(ox, oy, 3, 3, 10, 10, '#4d7c0f'); });
  planks(308, [146, 102, 56], '#ba854b', '#6b4722', '#7a5229');

  // 309: Grindstone
  tile(309, [132, 136, 142], 12, (ox, oy) => { borderBevel(ox, oy, '#b0b5bd', '#56595e'); rect(ox, oy, 4, 4, 8, 8, '#a1a6ad'); rect(ox, oy, 2, 11, 12, 4, '#7a5229'); });

  // 310..311: Smithing Table
  tile(310, [64, 68, 76], 10, (ox, oy) => { borderBevel(ox, oy, '#94a3b8', '#272930'); rect(ox, oy, 4, 5, 8, 5, '#334155'); });
  tile(311, [74, 46, 52], 12, (ox, oy) => { rect(ox, oy, 0, 0, 16, 4, '#475569'); rect(ox, oy, 3, 6, 10, 7, '#5c333d'); });

  // 312..313: Respawn Anchor
  tile(312, [40, 26, 56], 14, (ox, oy) => { rect(ox, oy, 3, 3, 10, 10, '#7e22ce'); rect(ox, oy, 5, 5, 6, 6, '#facc15'); });
  tile(313, [34, 24, 46], 14, (ox, oy) => { borderBevel(ox, oy, '#6b21a8', '#140c1c'); rect(ox, oy, 4, 5, 8, 6, '#a855f7'); });

  // 314: Shroomlight
  tile(314, [242, 164, 58], 20, (ox, oy) => { for (let i = 0; i < 16; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#fef08a'); });

  // 315..316: Basalt
  tile(315, [76, 78, 86], 16, (ox, oy) => borderBevel(ox, oy, '#9ca3af', '#2e3036'));
  tile(316, [72, 74, 82], 16, (ox, oy) => { for (let x = 2; x < 16; x += 3) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#383a42'); });

  // 317: Tuff
  tile(317, [108, 112, 104], 20, (ox, oy) => { for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#8f9489' : '#4e524b'); });

  // 318..319: Crimson Nylium
  tile(318, [142, 38, 42], 18, (ox, oy) => { for (let i = 0; i < 14; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#b91c1c'); });
  tile(319, [106, 36, 36], 16, (ox, oy) => { rect(ox, oy, 0, 0, 16, 4, '#991b1b'); });

  // 320..321: Crimson Stem
  tile(320, [148, 56, 78], 12, (ox, oy) => { rect(ox, oy, 3, 3, 10, 10, '#be4b69'); });
  tile(321, [112, 38, 58], 14, (ox, oy) => { for (let x = 2; x < 16; x += 3) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#f43f5e'); });

  // 322: Nether Wart Block
  tile(322, [126, 22, 22], 20, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#991b1b'); });

  // 323..324: Dripstone
  tile(323, [135, 107, 90], 18, (ox, oy) => { for (let i = 0; i < 16; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#634d40'); });
  { const [ox, oy] = clearTile(324); for (let y = 0; y < 14; y++) { const w = Math.max(1, 5 - Math.floor(y / 3)); rect(ox, oy, 8 - Math.floor(w / 2), y, w, 1, y % 2 ? '#967866' : '#7a5f50'); } }

  // 325: Powder Snow
  tile(325, [238, 246, 252], 8, (ox, oy) => { borderBevel(ox, oy, '#ffffff', '#cbd5e1'); });

  // 326: Chain
  { const [ox, oy] = clearTile(326); for (let y = 0; y < 16; y += 4) { rect(ox, oy, 6, y, 4, 3, '#4b5563'); dot(ox, oy, 7, y + 1, '#9ca3af'); } }

  // 327: Candle
  { const [ox, oy] = clearTile(327); rect(ox, oy, 6, 7, 4, 9, '#f5d08a'); dot(ox, oy, 7, 5, '#fef08a'); dot(ox, oy, 8, 4, '#f97316'); }

  // 328: Sculk - Deep dark abyssal sculk with bioluminescent cyan stars
  tile(328, [11, 34, 41], 10, (ox, oy) => {
    for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 3 === 0 ? '#2dd4bf' : '#065f46');
    dot(ox, oy, 4, 5, '#5eead4'); dot(ox, oy, 11, 10, '#5eead4');
  });

  // 329..330: Sculk Sensor
  tile(329, [14, 76, 89], 12, (ox, oy) => { rect(ox, oy, 3, 3, 10, 10, '#2dd4bf'); });
  tile(330, [11, 46, 56], 12, (ox, oy) => { rect(ox, oy, 0, 8, 16, 8, '#0b2229'); rect(ox, oy, 4, 4, 2, 4, '#2dd4bf'); rect(ox, oy, 10, 4, 2, 4, '#2dd4bf'); });

  // 331: Amethyst Cluster
  { const [ox, oy] = clearTile(331); rect(ox, oy, 6, 3, 4, 12, '#a855f7'); rect(ox, oy, 4, 7, 3, 7, '#c084fc'); rect(ox, oy, 9, 6, 3, 8, '#e9d5ff'); dot(ox, oy, 7, 2, '#ffffff'); }

  // 332: Brain Coral Block
  tile(332, [224, 88, 152], 18, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#f472b6' : '#9d174d'); });

  // 333..334: Cauldron
  tile(333, [66, 70, 77], 10, (ox, oy) => { rect(ox, oy, 3, 3, 10, 10, '#1f2937'); });
  tile(334, [66, 70, 77], 12, (ox, oy) => { borderBevel(ox, oy, '#9ca3af', '#27272a'); rect(ox, oy, 4, 13, 8, 3, '#111827'); });

  // 335..336: Fence Gate
  { const [ox, oy] = clearTile(335); rect(ox, oy, 1, 4, 14, 8, '#a37b49'); rect(ox, oy, 6, 5, 4, 6, '#7a572c'); }
  { const [ox, oy] = clearTile(336); rect(ox, oy, 0, 4, 3, 8, '#a37b49'); rect(ox, oy, 13, 4, 3, 8, '#a37b49'); }

  // 337..338: Iron Door
  tile(337, [216, 220, 227], 10, (ox, oy) => { borderBevel(ox, oy, '#ffffff', '#64748b'); rect(ox, oy, 4, 3, 8, 4, '#64748b'); dot(ox, oy, 12, 8, '#334155'); });
  { const [ox, oy] = clearTile(338); rect(ox, oy, 0, 0, 4, 16, '#d8dce3'); }

  // 339..340: Iron Trapdoor
  tile(339, [216, 220, 227], 10, (ox, oy) => { borderBevel(ox, oy, '#ffffff', '#64748b'); for (const [rx, ry] of [[3, 3], [9, 3], [3, 9], [9, 9]]) rect(ox, oy, rx, ry, 4, 4, '#475569'); });
  { const [ox, oy] = clearTile(340); rect(ox, oy, 0, 12, 16, 4, '#cbd5e1'); }

  // 341: Flowering Azalea Leaves
  tile(341, [82, 134, 52], 24, (ox, oy) => { for (const [fx, fy] of [[3, 4], [11, 3], [6, 11], [12, 10]]) { rect(ox, oy, fx, fy, 2, 2, '#f472b6'); dot(ox, oy, fx, fy, '#fbcfe8'); } });

  // 342: Bone Meal
  { const [ox, oy] = clearTile(342); for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.2) dot(ox, oy, x, y, (x + y) % 2 ? '#f8fafc' : '#cbd5e1'); }

  // 343: Firework Rocket
  { const [ox, oy] = clearTile(343); rect(ox, oy, 6, 3, 4, 8, '#dc2626'); rect(ox, oy, 6, 6, 4, 2, '#f8fafc'); rect(ox, oy, 7, 11, 2, 4, '#7a5229'); dot(ox, oy, 7, 2, '#facc15'); }

  // 344: Elytra
  { const [ox, oy] = clearTile(344); for (let y = 4; y <= 12; y++) for (let x = 2; x <= 13; x++) if (x <= 6 || x >= 9) dot(ox, oy, x, y, y < 7 ? '#a8b0c4' : '#646c80'); }

  // 345..348: Chainmail Armor
  armorPiece(345, 'helm', '#9ca3af', '#e2e8f0');
  armorPiece(346, 'chest', '#9ca3af', '#e2e8f0');
  armorPiece(347, 'legs', '#9ca3af', '#e2e8f0');
  armorPiece(348, 'boots', '#9ca3af', '#e2e8f0');

  // 349..351: Music Discs (Cat, Pigstep, Chirp)
  const discTile = (idx: number, rim: string, core: string) => {
    const [ox, oy] = clearTile(idx);
    for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 4.5) dot(ox, oy, x, y, d < 1.6 ? core : rim);
    }
  };
  discTile(349, '#18181b', '#4ade80');
  discTile(350, '#291512', '#fb923c');
  discTile(351, '#18181b', '#ef4444');

  // 352..355: Acacia Planks, Cherry Log, Cherry Leaves, Cherry Planks
  planks(352, [176, 94, 52], '#c46f40', '#874523', '#964f2a');
  tile(353, [58, 34, 42], 12, (ox, oy) => { for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, y % 3 ? '#26141a' : '#704452'); });
  tile(354, [244, 166, 200], 20, (ox, oy) => {
    for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 3 === 0 ? '#fbcfe8' : '#db6397');
    dot(ox, oy, 4, 4, '#ffffff'); dot(ox, oy, 11, 10, '#ffffff');
  });
  planks(355, [229, 162, 176], '#f2b8c4', '#b87686', '#c98595');

  // 356..361: Pale Oak Log, Leaves, Planks, Pale Moss, Creaking Heart
  tile(356, [88, 84, 82], 12, (ox, oy) => { for (let x = 2; x < 16; x += 4) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, y % 3 ? '#3f3c3a' : '#b8b2ac'); });
  tile(357, [122, 128, 120], 18, (ox, oy) => { for (let i = 0; i < 18; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#9ca398' : '#585e56'); });
  planks(358, [220, 212, 206], '#ede7e1', '#a39a93', '#b8aea6');
  tile(359, [108, 115, 107], 16, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#8f998d' : '#4f544e'); });
  tile(360, [68, 62, 60], 12, (ox, oy) => { rect(ox, oy, 5, 5, 6, 6, '#ea580c'); rect(ox, oy, 6, 6, 4, 4, '#facc15'); });
  tile(361, [74, 68, 66], 12, (ox, oy) => { borderBevel(ox, oy, '#9a9490', '#383432'); rect(ox, oy, 6, 4, 4, 8, '#f97316'); rect(ox, oy, 7, 5, 2, 6, '#fde047'); });

  // 362..363: Moss Block & Glow Berries
  tile(362, [84, 120, 48], 18, (ox, oy) => { for (let i = 0; i < 22; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#a3c958' : '#3a5920'); });
  { const [ox, oy] = clearTile(363); rect(ox, oy, 7, 1, 2, 12, '#4d7c0f'); rect(ox, oy, 5, 5, 3, 3, '#f59e0b'); dot(ox, oy, 6, 6, '#fef08a'); rect(ox, oy, 8, 9, 3, 3, '#f59e0b'); dot(ox, oy, 9, 10, '#fef08a'); }

  // 364..370: Warped Nylium, Warped Stem, Warped Planks, Warped Wart Block, Soul Torch
  tile(364, [24, 134, 128], 18, (ox, oy) => { for (let i = 0; i < 16; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#2dd4bf' : '#115e59'); });
  tile(365, [106, 36, 36], 14, (ox, oy) => { rect(ox, oy, 0, 0, 16, 4, '#14b8a6'); });
  tile(366, [38, 104, 108], 12, (ox, oy) => { rect(ox, oy, 3, 3, 10, 10, '#5eead4'); });
  tile(367, [34, 92, 98], 14, (ox, oy) => { for (let x = 2; x < 16; x += 3) for (let y = 0; y < 16; y++) dot(ox, oy, x, y, '#2dd4bf'); });
  planks(368, [42, 122, 118], '#379c97', '#1c5957', '#226966');
  tile(369, [20, 122, 115], 20, (ox, oy) => { for (let i = 0; i < 20; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 2 ? '#2dd4bf' : '#0f524c'); });
  { const [ox, oy] = clearTile(370); rect(ox, oy, 7, 7, 2, 8, '#7c552e'); rect(ox, oy, 6, 4, 4, 3, '#38bdf8'); dot(ox, oy, 7, 3, '#bae6fd'); }

  // 371..375: Chorus Plant, Chorus Fruit, Popped Chorus, End Rod, End Gateway
  tile(371, [118, 66, 138], 14, (ox, oy) => { borderBevel(ox, oy, '#c084fc', '#4c1d95'); for (let i = 0; i < 12; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, '#e9d5ff'); });
  gem(372, '#f3e8ff', '#a855f7', '#581c87');
  gem(373, '#fae8ff', '#d8b4fe', '#7e22ce');
  { const [ox, oy] = clearTile(374); rect(ox, oy, 6, 12, 4, 3, '#a855f7'); rect(ox, oy, 7, 2, 2, 10, '#fef9c3'); dot(ox, oy, 7, 2, '#ffffff'); }
  tile(375, [12, 10, 28], 10, (ox, oy) => { for (let i = 0; i < 24; i++) dot(ox, oy, (rn() * 16) | 0, (rn() * 16) | 0, i % 3 ? '#2dd4bf' : '#818cf8'); });

  // 376..383: Copper Bulb Off/On, Repeater Off/On, Hopper, Observer
  tile(376, [186, 100, 62], 12, (ox, oy) => { borderBevel(ox, oy, '#ea8c5e', '#75391e'); rect(ox, oy, 5, 5, 6, 6, '#3b2416'); });
  tile(377, [202, 114, 68], 12, (ox, oy) => { borderBevel(ox, oy, '#f59e0b', '#854d0e'); rect(ox, oy, 4, 4, 8, 8, '#fbbf24'); rect(ox, oy, 6, 6, 4, 4, '#fef9c3'); });
  tile(378, [142, 146, 152], 10, (ox, oy) => { borderBevel(ox, oy, '#cbd5e1', '#475569'); rect(ox, oy, 4, 7, 8, 2, '#7f1d1d'); rect(ox, oy, 3, 5, 2, 5, '#991b1b'); rect(ox, oy, 11, 5, 2, 5, '#991b1b'); });
  tile(379, [142, 146, 152], 10, (ox, oy) => { borderBevel(ox, oy, '#cbd5e1', '#475569'); rect(ox, oy, 4, 7, 8, 2, '#ef4444'); rect(ox, oy, 3, 5, 2, 5, '#fca5a5'); rect(ox, oy, 11, 5, 2, 5, '#fca5a5'); });
  tile(380, [74, 78, 86], 10, (ox, oy) => { borderBevel(ox, oy, '#94a3b8', '#1f2937'); rect(ox, oy, 3, 3, 10, 10, '#1e293b'); });
  tile(381, [74, 78, 86], 10, (ox, oy) => { borderBevel(ox, oy, '#94a3b8', '#1f2937'); rect(ox, oy, 5, 9, 6, 6, '#334155'); });
  tile(382, [104, 108, 116], 12, (ox, oy) => { borderBevel(ox, oy, '#cbd5e1', '#334155'); dot(ox, oy, 7, 4, '#ef4444'); dot(ox, oy, 8, 4, '#ef4444'); });
  tile(383, [96, 100, 108], 12, (ox, oy) => { borderBevel(ox, oy, '#cbd5e1', '#334155'); rect(ox, oy, 3, 5, 3, 2, '#e2e8f0'); rect(ox, oy, 10, 5, 3, 2, '#e2e8f0'); rect(ox, oy, 5, 9, 6, 3, '#ef4444'); });

  // 384..395: Mace, Breeze Rod, Heavy Core, Wind Charge, Snowball, Wither Skull, Shulker Shell, Scute, Wolf Armor, Saddle, Boat, Minecart
  { const [ox, oy] = clearTile(384); for (let i = 3; i <= 10; i++) dot(ox, oy, i, 15 - i, '#93c5fd'); rect(ox, oy, 8, 2, 6, 6, '#475569'); rect(ox, oy, 9, 3, 4, 4, '#60a5fa'); dot(ox, oy, 12, 3, '#e0f2fe'); }
  { const [ox, oy] = clearTile(385); for (let i = 3; i <= 12; i++) { dot(ox, oy, i, 15 - i, i % 2 ? '#60a5fa' : '#bae6fd'); dot(ox, oy, i - 1, 15 - i, '#3b82f6'); } }
  tile(386, [72, 82, 96], 10, (ox, oy) => { borderBevel(ox, oy, '#94a3b8', '#1e293b'); rect(ox, oy, 5, 5, 6, 6, '#38bdf8'); });
  gem(387, '#eff6ff', '#bfdbfe', '#60a5fa');
  gem(388, '#ffffff', '#e2e8f0', '#94a3b8');
  tile(389, [38, 38, 42], 8, (ox, oy) => { rect(ox, oy, 3, 7, 3, 2, '#9ca3af'); rect(ox, oy, 10, 7, 3, 2, '#9ca3af'); rect(ox, oy, 6, 11, 4, 3, '#52525b'); });
  gem(390, '#e9d5ff', '#a855f7', '#6b21a8');
  gem(391, '#f5d0b5', '#d6a488', '#8a5c42');
  { const [ox, oy] = clearTile(392); rect(ox, oy, 4, 4, 8, 7, '#d6a488'); rect(ox, oy, 5, 5, 6, 5, '#e7c6b0'); rect(ox, oy, 4, 11, 2, 3, '#8a5c42'); rect(ox, oy, 10, 11, 2, 3, '#8a5c42'); }
  { const [ox, oy] = clearTile(393); rect(ox, oy, 3, 5, 10, 6, '#92400e'); rect(ox, oy, 5, 4, 6, 2, '#b45309'); rect(ox, oy, 5, 11, 2, 2, '#cbd5e1'); rect(ox, oy, 9, 11, 2, 2, '#cbd5e1'); }
  { const [ox, oy] = clearTile(394); rect(ox, oy, 2, 8, 12, 5, '#a37b49'); rect(ox, oy, 4, 6, 8, 2, '#78562b'); rect(ox, oy, 3, 12, 10, 2, '#593b1d'); }
  { const [ox, oy] = clearTile(395); rect(ox, oy, 2, 5, 12, 7, '#64748b'); rect(ox, oy, 4, 6, 8, 4, '#334155'); dot(ox, oy, 4, 12, '#cbd5e1'); dot(ox, oy, 11, 12, '#cbd5e1'); }

  // 396..404: Name Tag, Golden Carrot, Potions (Fire Res, Regen, Night Vision), Echo Shard, Recovery Compass, Copper Door
  { const [ox, oy] = clearTile(396); rect(ox, oy, 3, 6, 9, 6, '#f5d08a'); rect(ox, oy, 5, 8, 5, 2, '#78350f'); dot(ox, oy, 11, 5, '#cbd5e1'); }
  { const [ox, oy] = clearTile(397); for (let i = 4; i <= 11; i++) rect(ox, oy, i, 15 - i, 2, 2, '#facc15'); rect(ox, oy, 11, 3, 3, 3, '#4ade80'); }
  const brewFlask = (idx: number, liquid: string, shine: string) => {
    const [ox, oy] = clearTile(idx);
    rect(ox, oy, 6, 2, 4, 3, '#cbd5e1');
    rect(ox, oy, 7, 1, 2, 2, '#92400e');
    rect(ox, oy, 4, 6, 8, 8, liquid);
    dot(ox, oy, 5, 7, shine); dot(ox, oy, 5, 8, shine);
  };
  brewFlask(398, '#fb923c', '#fef08a');
  brewFlask(399, '#f472b6', '#fbcfe8');
  brewFlask(400, '#3b82f6', '#bae6fd');
  gem(401, '#5eead4', '#0d9488', '#134e4a');
  { const [ox, oy] = clearTile(402); for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) if (Math.hypot(x - 7.5, y - 7.5) < 4.5) dot(ox, oy, x, y, '#0f766e'); rect(ox, oy, 7, 4, 2, 5, '#5eead4'); }
  tile(403, [204, 116, 72], 12, (ox, oy) => { borderBevel(ox, oy, '#f0a67e', '#783a1e'); rect(ox, oy, 4, 3, 8, 4, '#38bdf8'); dot(ox, oy, 12, 8, '#783a1e'); });
  { const [ox, oy] = clearTile(404); rect(ox, oy, 0, 0, 4, 16, '#cc7448'); }

  const atlasTexture = new THREE.CanvasTexture(canvas);
  atlasTexture.magFilter = THREE.NearestFilter;
  atlasTexture.minFilter = THREE.NearestFilter;
  atlasTexture.colorSpace = THREE.SRGBColorSpace;
  atlasTexture.anisotropy = Math.min(4, maxAnisotropy);
  atlasTexture.needsUpdate = true;

  // ==========================================
  // SEAMLESS ANIMATED 32x32 WATER & LAVA (12 FRAMES)
  // ==========================================
  const LIQ_SIZE = 32;
  const LIQ_FRAMES = 12;
  const TAU = (Math.PI * 2) / LIQ_SIZE;

  const wc = document.createElement('canvas');
  wc.width = wc.height = LIQ_SIZE;
  const wctx = wc.getContext('2d')!;
  const waterFrames: ImageData[] = [];

  for (let f = 0; f < LIQ_FRAMES; f++) {
    const img = wctx.createImageData(LIQ_SIZE, LIQ_SIZE);
    const d = img.data;
    const ph = (f / LIQ_FRAMES) * Math.PI * 2;
    for (let y = 0; y < LIQ_SIZE; y++) {
      const v = y * TAU;
      for (let x = 0; x < LIQ_SIZE; x++) {
        const u = x * TAU;
        const c1 = Math.sin(u * 2 + Math.cos(v * 2 + ph) * 1.1 + ph);
        const c2 = Math.cos(v * 2 + Math.sin(u * 2 - ph) * 1.1 - ph * 0.5);
        const c3 = Math.sin((u - v) * 3 + ph);
        const c4 = Math.cos((u + v * 2) * 2 - ph);
        const ridge = Math.abs(c1 + c2 * 0.85) * 0.65 + (c3 + c4) * 0.25;
        const glint = Math.sin(u * 3 + v * 2 + ph) * Math.cos(u * 2 - v * 3 - ph);

        let r = 28, g = 114, b = 198;
        if (glint > 0.72 && ridge > 0.75) {
          r = 214; g = 244; b = 255; // crisp caustic glint
        } else if (ridge > 1.05) {
          r = 124; g = 210; b = 252; // bright caustic net
        } else if (ridge > 0.65) {
          r = 56; g = 158; b = 232; // mid ripple crest
        } else if (ridge > 0.3) {
          r = 34; g = 126; b = 208; // midtone cerulean
        } else {
          r = 22; g = 92; b = 172; // deep wave trough
        }
        const idx = (y * LIQ_SIZE + x) * 4;
        d[idx] = r;
        d[idx + 1] = g;
        d[idx + 2] = b;
        d[idx + 3] = 255;
      }
    }
    waterFrames.push(img);
  }
  wctx.putImageData(waterFrames[0], 0, 0);

  const waterTexture = new THREE.CanvasTexture(wc);
  waterTexture.wrapS = THREE.RepeatWrapping;
  waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.magFilter = THREE.NearestFilter;
  waterTexture.minFilter = THREE.NearestFilter;
  waterTexture.colorSpace = THREE.SRGBColorSpace;

  const lc = document.createElement('canvas');
  lc.width = lc.height = LIQ_SIZE;
  const lctx = lc.getContext('2d')!;
  const lavaFrames: ImageData[] = [];

  for (let f = 0; f < LIQ_FRAMES; f++) {
    const img = lctx.createImageData(LIQ_SIZE, LIQ_SIZE);
    const d = img.data;
    const ph = (f / LIQ_FRAMES) * Math.PI * 2;
    for (let y = 0; y < LIQ_SIZE; y++) {
      const v = y * TAU;
      for (let x = 0; x < LIQ_SIZE; x++) {
        const u = x * TAU;
        const m1 = Math.sin(u * 2 + Math.cos(v * 2 + ph) * 1.15);
        const m2 = Math.cos(v * 2 + Math.sin(u * 2 - ph) * 1.15);
        const m3 = Math.sin((u + v) * 3 + ph) * 0.45;
        const boil = Math.cos((u * 2 - v) * 2 - ph) * 0.35;
        const magma = m1 + m2 + m3 + boil;
        const crustSeed = hash2d(x & 31, y & 31, 712);

        let r = 212, g = 70, b = 12;
        if (magma < -1.05 || (magma < -0.55 && crustSeed > 0.72)) {
          r = 58; g = 14; b = 8; // cooled dark basalt crust
        } else if (magma < -0.35) {
          r = 132; g = 26; b = 10; // deep molten crimson
        } else if (magma < 0.45) {
          r = 218; g = 74; b = 10; // rich magma orange
        } else if (magma < 1.1) {
          r = 248; g = 148; b = 20; // glowing amber veins
        } else if (magma < 1.55) {
          r = 255; g = 214; b = 58; // hot molten core
        } else {
          r = 255; g = 244; b = 168; // white-gold hotspot
        }
        const idx = (y * LIQ_SIZE + x) * 4;
        d[idx] = r;
        d[idx + 1] = g;
        d[idx + 2] = b;
        d[idx + 3] = 255;
      }
    }
    lavaFrames.push(img);
  }
  lctx.putImageData(lavaFrames[0], 0, 0);

  const lavaTexture = new THREE.CanvasTexture(lc);
  lavaTexture.wrapS = THREE.RepeatWrapping;
  lavaTexture.wrapT = THREE.RepeatWrapping;
  lavaTexture.magFilter = THREE.NearestFilter;
  lavaTexture.minFilter = THREE.NearestFilter;
  lavaTexture.colorSpace = THREE.SRGBColorSpace;

  let lastWaterFrame = 0;
  let lastLavaFrame = 0;
  const tickLiquids = (elapsed: number) => {
    const wf = ((elapsed * 8) | 0) % LIQ_FRAMES;
    if (wf !== lastWaterFrame) {
      lastWaterFrame = wf;
      wctx.putImageData(waterFrames[wf], 0, 0);
      waterTexture.needsUpdate = true;
    }
    const lf = ((elapsed * 5) | 0) % LIQ_FRAMES;
    if (lf !== lastLavaFrame) {
      lastLavaFrame = lf;
      lctx.putImageData(lavaFrames[lf], 0, 0);
      lavaTexture.needsUpdate = true;
    }
  };

  // Block cracking textures (5 stages)
  const crackTextures: THREE.CanvasTexture[] = [];
  for (let stage = 0; stage < 5; stage++) {
    const cc = document.createElement('canvas');
    cc.width = cc.height = 16;
    const cx = cc.getContext('2d')!;
    cx.strokeStyle = 'rgba(15,15,18,0.85)';
    cx.lineWidth = 1;
    const branches = 2 + stage * 2;
    for (let b = 0; b < branches; b++) {
      const ang = (b / branches) * Math.PI * 2 + stage * 0.4;
      const len = 3 + stage * 1.3;
      cx.beginPath();
      cx.moveTo(8, 8);
      cx.lineTo(8 + Math.cos(ang) * len * 0.5 + ((b % 2) - 0.5) * 2, 8 + Math.sin(ang) * len * 0.5);
      cx.lineTo(8 + Math.cos(ang) * len, 8 + Math.sin(ang) * len);
      cx.stroke();
    }
    const ct = new THREE.CanvasTexture(cc);
    ct.magFilter = THREE.NearestFilter;
    ct.minFilter = THREE.NearestFilter;
    crackTextures.push(ct);
  }

  // Lazy 32x32 UI icon generation (avoids 300+ synchronous PNG encodings at startup)
  const rawItemIcons: Record<number, string> = {};
  let iconCanvas: HTMLCanvasElement | null = null;
  let ictx: CanvasRenderingContext2D | null = null;

  const renderItemIcon = (id: number): string => {
    if (rawItemIcons[id]) return rawItemIcons[id];
    const def = ITEMS[id];
    if (!def || !def.tiles) return '';
    if (!iconCanvas) {
      iconCanvas = document.createElement('canvas');
      iconCanvas.width = 32;
      iconCanvas.height = 32;
      ictx = iconCanvas.getContext('2d')!;
      ictx.imageSmoothingEnabled = false;
    }
    const g = ictx!;
    g.clearRect(0, 0, 32, 32);
    const t = def.tiles[1];
    const tx = (t % COLS) * TILE;
    const ty = Math.floor(t / COLS) * TILE;

    const isGlassLike =
      def.id === ItemId.Glass ||
      def.id === ItemId.StainedGlassBlue ||
      def.id === ItemId.StainedGlassRed ||
      def.id === ItemId.TintedGlass ||
      def.id === ItemId.HoneyBlock;

    if (!def.placeable || def.cross || isGlassLike || def.id === ItemId.Water || def.id === ItemId.Lava) {
      g.drawImage(canvas, tx, ty, TILE, TILE, 2, 2, 28, 28);
    } else {
      const topT = def.tiles[0];
      const sideT = def.tiles[1];
      g.drawImage(canvas, (topT % COLS) * TILE, Math.floor(topT / COLS) * TILE, TILE, TILE, 5, 2, 22, 9);
      g.drawImage(canvas, (sideT % COLS) * TILE, Math.floor(sideT / COLS) * TILE, TILE, TILE, 5, 11, 22, 19);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(19, 11, 8, 19);
      g.strokeStyle = 'rgba(255,255,255,0.16)';
      g.strokeRect(5.5, 2.5, 21, 27);
    }
    return (rawItemIcons[id] = iconCanvas.toDataURL());
  };

  const itemIcons = new Proxy(rawItemIcons, {
    get(target, prop) {
      if (typeof prop === 'string') {
        const num = Number(prop);
        if (!Number.isNaN(num)) return renderItemIcon(num);
      }
      return Reflect.get(target, prop);
    },
  });

  const cache: Record<number, THREE.CanvasTexture> = {};
  const tileTexture = (tileIndex: number) => {
    if (cache[tileIndex]) return cache[tileIndex];
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const x = c.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    x.drawImage(canvas, (tileIndex % COLS) * TILE, Math.floor(tileIndex / COLS) * TILE, TILE, TILE, 0, 0, TILE, TILE);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return (cache[tileIndex] = tex);
  };

  return { atlasCanvas: canvas, atlasTexture, waterTexture, lavaTexture, crackTextures, itemIcons, tileTexture, tickLiquids };
}
