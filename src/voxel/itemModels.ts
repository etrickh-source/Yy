import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import pickaxeGlbUrl from '../../minecraft_wooden_pickaxe.glb?url';
import axeGlbUrl from '../../minecraft_diamond_axe.glb?url';
import swordGlbUrl from '../../minecraft_wooden_sword.glb?url';
import arrowGlbUrl from '../assets/models/MinecraftArrow/Arrow.glb?url';
import bowGlbUrl from '../assets/models/source/Bow.glb?url';
import villagerGlbUrl from '../../minecraft-villager-animatable.glb?url';

export type ToolTier = 'wood' | 'stone' | 'iron' | 'gold' | 'diamond' | 'netherite';
export type ToolKind = 'pickaxe' | 'axe' | 'sword';

interface TierPalette {
  headHex: number;
  guardHex: number;
  sheenHex: number;
}

const TIER_PALETTES: Record<ToolTier, TierPalette> = {
  wood: { headHex: 0xa37b49, guardHex: 0x6b4b27, sheenHex: 0xc89e64 },
  stone: { headHex: 0x92969e, guardHex: 0x5c6068, sheenHex: 0xb6bac2 },
  iron: { headHex: 0xe2e7ee, guardHex: 0x8d95a0, sheenHex: 0xffffff },
  gold: { headHex: 0xfadd4b, guardHex: 0xb5841b, sheenHex: 0xfff08a },
  diamond: { headHex: 0x45e5ef, guardHex: 0x1a8f9e, sheenHex: 0xa6f9ff },
  netherite: { headHex: 0x544b52, guardHex: 0x352e33, sheenHex: 0x82737c },
};

const loader = new GLTFLoader();

let pickaxeTemplate: THREE.Group | null = null;
let axeTemplate: THREE.Group | null = null;
let swordTemplate: THREE.Group | null = null;
let arrowTemplate: THREE.Group | null = null;
let bowTemplate: THREE.Group | null = null;
let villagerTemplate: THREE.Group | null = null;

let preloadPromise: Promise<void> | null = null;
const readyCallbacks: (() => void)[] = [];

const pickaxeTexCache = new Map<ToolTier, THREE.CanvasTexture>();
const pickaxeGeoCache = { built: null as THREE.BufferGeometry | null };
const axeTexCache = new Map<ToolTier, THREE.CanvasTexture>();
const swordTexCache = new Map<string, THREE.CanvasTexture>();

function loadGlb(url: string): Promise<THREE.Group | null> {
  return new Promise((resolve) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.frustumCulled = false;
          }
        });
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('Failed to load GLB model:', url, err);
        resolve(null);
      }
    );
  });
}

export function onItemModelsReady(cb: () => void) {
  if (pickaxeTemplate && axeTemplate && swordTemplate && arrowTemplate && bowTemplate && villagerTemplate) {
    cb();
    return;
  }
  readyCallbacks.push(cb);
}

export function areToolModelsLoaded(): boolean {
  return Boolean(pickaxeTemplate || axeTemplate || swordTemplate || bowTemplate || arrowTemplate);
}

export function preloadItemAndMobModels(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      loadGlb(pickaxeGlbUrl).then((g) => (pickaxeTemplate = g)),
      loadGlb(axeGlbUrl).then((g) => (axeTemplate = g)),
      loadGlb(swordGlbUrl).then((g) => (swordTemplate = g)),
      loadGlb(arrowGlbUrl).then((g) => (arrowTemplate = g)),
      loadGlb(bowGlbUrl).then((g) => (bowTemplate = g)),
      loadGlb(villagerGlbUrl).then((g) => (villagerTemplate = g)),
    ]).then(() => {
      while (readyCallbacks.length > 0) {
        const fn = readyCallbacks.shift();
        fn?.();
      }
    });
  }
  return preloadPromise;
}

function getSourceImage(mat: THREE.Material | THREE.Material[] | undefined): HTMLImageElement | HTMLCanvasElement | ImageBitmap | null {
  const m = Array.isArray(mat) ? mat[0] : mat;
  if (!m) return null;
  const std = m as THREE.MeshStandardMaterial;
  const tex = std.map;
  if (!tex || !tex.image) return null;
  return tex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap;
}

function tintHexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

// ---------------------------------------------------------------------------
// PICKAXE (minecraft_wooden_pickaxe.glb -> all 6 tiers)
// ---------------------------------------------------------------------------

function buildPickaxeGeometry(srcGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (pickaxeGeoCache.built) return pickaxeGeoCache.built;
  const nonIdx = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  const pos = nonIdx.getAttribute('position') as THREE.BufferAttribute;
  const uv = nonIdx.getAttribute('uv') as THREE.BufferAttribute;
  const uvArr = uv.array as Float32Array;

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    // Wooden handle lies along diagonal (cx - cz = -0.5) up to cx+cz < 1.70
    const nearPommel = cx < 0.06 && cz < 0.65;
    const isHandle = nearPommel || (Math.abs(cx - cz + 0.5) <= 0.24 && cx + cz < 1.70);
    // Row 0 = original wood palette (v=0.25), Row 1 = recolored head (v=0.75)
    const vTarget = isHandle ? 0.25 : 0.75;
    uvArr[i * 2 + 1] = vTarget;
    uvArr[(i + 1) * 2 + 1] = vTarget;
    uvArr[(i + 2) * 2 + 1] = vTarget;
  }
  uv.needsUpdate = true;
  nonIdx.computeVertexNormals();
  pickaxeGeoCache.built = nonIdx;
  return nonIdx;
}

function getPickaxeTierTexture(srcMat: THREE.Material, tier: ToolTier): THREE.CanvasTexture | null {
  const cached = pickaxeTexCache.get(tier);
  if (cached) return cached;
  const img = getSourceImage(srcMat);
  if (!img) return null;

  const w = (img as { width?: number }).width || 256;
  const h = (img as { height?: number }).height || 1;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tctx = tmp.getContext('2d')!;
  tctx.drawImage(img, 0, 0, w, h);
  const srcPixels = tctx.getImageData(0, 0, w, 1).data;

  // Build 256x2 texture: row 0 (top in canvas = v ~0.75 in WebGL flipY=true? Wait: flipY=true maps canvas y=0 -> v=1, canvas y=1 -> v=0!)
  // So canvas y=0 maps to v=0.75 (Head), canvas y=1 maps to v=0.25 (Handle)!
  const out = document.createElement('canvas');
  out.width = w;
  out.height = 2;
  const octx = out.getContext('2d')!;
  const outImg = octx.createImageData(w, 2);

  // Measure max luminance in active palette pixels so stone/iron/gold/diamond stay vibrant
  let maxLum = 0.01;
  for (let x = 0; x < w; x++) {
    const idx = x * 4;
    if (srcPixels[idx + 3] > 0) {
      const lum = (0.299 * srcPixels[idx] + 0.587 * srcPixels[idx + 1] + 0.114 * srcPixels[idx + 2]) / 255;
      if (lum > maxLum) maxLum = lum;
    }
  }

  const [tr, tg, tb] = tintHexToRgb(TIER_PALETTES[tier].headHex);
  for (let x = 0; x < w; x++) {
    const s = x * 4;
    const r = srcPixels[s];
    const g = srcPixels[s + 1];
    const b = srcPixels[s + 2];
    const a = srcPixels[s + 3];

    // Row 1 (canvas y = 1 => v = 0.25): original wood handle colors
    const dHandle = (w + x) * 4;
    outImg.data[dHandle] = r;
    outImg.data[dHandle + 1] = g;
    outImg.data[dHandle + 2] = b;
    outImg.data[dHandle + 3] = a;

    // Row 0 (canvas y = 0 => v = 0.75): tier-recolored head
    const dHead = x * 4;
    if (tier === 'wood') {
      outImg.data[dHead] = r;
      outImg.data[dHead + 1] = g;
      outImg.data[dHead + 2] = b;
      outImg.data[dHead + 3] = a;
    } else {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const factor = Math.min(1.12, 0.28 + 0.84 * (lum / maxLum));
      outImg.data[dHead] = Math.min(255, Math.round(tr * factor));
      outImg.data[dHead + 1] = Math.min(255, Math.round(tg * factor));
      outImg.data[dHead + 2] = Math.min(255, Math.round(tb * factor));
      outImg.data[dHead + 3] = a;
    }
  }
  octx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  pickaxeTexCache.set(tier, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// AXE (minecraft_diamond_axe.glb -> all 6 tiers)
// ---------------------------------------------------------------------------

function getAxeTierTexture(srcMat: THREE.Material, tier: ToolTier): THREE.CanvasTexture | null {
  const cached = axeTexCache.get(tier);
  if (cached) return cached;
  const img = getSourceImage(srcMat);
  if (!img) return null;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);

  if (tier !== 'diamond') {
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;
    const [hr, hg, hb] = tintHexToRgb(TIER_PALETTES[tier].headHex);

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Axe head has cyan/aqua hues (strong blue/green, low red) vs dark border & brown wood tang
      const isCyanBlade = (b > r * 1.15 && b > 85) || (g > r * 1.15 && b > r * 1.05 && g > 85);
      if (isCyanBlade) {
        const lum = Math.min(1, (0.299 * r + 0.587 * g + 0.114 * b) / 205);
        const factor = 0.42 + lum * 0.72;
        data[i] = Math.min(255, Math.round(hr * factor));
        data[i + 1] = Math.min(255, Math.round(hg * factor));
        data[i + 2] = Math.min(255, Math.round(hb * factor));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  axeTexCache.set(tier, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// SWORD (minecraft_wooden_sword.glb -> all 6 tiers)
// ---------------------------------------------------------------------------

function getSwordTintedTexture(srcMat: THREE.Material, key: string, tintHex: number): THREE.CanvasTexture | null {
  const fullKey = `${key}_${tintHex.toString(16)}`;
  const cached = swordTexCache.get(fullKey);
  if (cached) return cached;
  const img = getSourceImage(srcMat);
  if (!img) return null;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  const [tr, tg, tb] = tintHexToRgb(tintHex);

  let maxLum = 0.01;
  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    if (lum > maxLum) maxLum = lum;
  }

  for (let i = 0; i < data.length; i += 4) {
    const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
    const factor = Math.min(1.12, 0.38 + 0.72 * (lum / maxLum));
    data[i] = Math.min(255, Math.round(tr * factor));
    data[i + 1] = Math.min(255, Math.round(tg * factor));
    data[i + 2] = Math.min(255, Math.round(tb * factor));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  swordTexCache.set(fullKey, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// CANONICAL TOOL BUILDER (Vertical handle, pointing forward -Z)
// ---------------------------------------------------------------------------

function normalizeAndOrientTool(model: THREE.Object3D, preRotateX: number, yFlipSign: number, targetLen: number): THREE.Group {
  const preGroup = new THREE.Group();
  preGroup.rotation.x = preRotateX;
  preGroup.add(model);

  // Align diagonal tool (+X, +Y) vertically (+Y) and turn blade/head forward (-Z)
  const uprightGroup = new THREE.Group();
  uprightGroup.rotation.z = Math.PI / 4;
  uprightGroup.add(preGroup);

  const forwardGroup = new THREE.Group();
  forwardGroup.rotation.y = yFlipSign * (Math.PI / 2);
  forwardGroup.add(uprightGroup);

  forwardGroup.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(forwardGroup);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = targetLen / Math.max(0.001, size.y);
  forwardGroup.scale.setScalar(scale);

  // Place bottom of handle slightly behind/inside fist (0, -0.04, 0) so Steve's palm grips handle naturally
  forwardGroup.position.set(
    -center.x * scale,
    -box.min.y * scale - 0.04,
    -center.z * scale
  );

  // Tilt slightly forward (~20 deg) so held items point upward & forward cleanly instead of sticking out horizontally
  const out = new THREE.Group();
  out.rotation.x = -0.35;
  out.add(forwardGroup);
  return out;
}

export function createToolModel(kind: ToolKind, tier: ToolTier): THREE.Group | null {
  if (kind === 'pickaxe') {
    if (!pickaxeTemplate) return null;
    const clone = pickaxeTemplate.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        mesh.geometry = buildPickaxeGeometry(mesh.geometry);
        const tierTex = getPickaxeTierTexture(srcMat, tier);
        const mat = new THREE.MeshStandardMaterial({
          map: tierTex ?? (srcMat as THREE.MeshStandardMaterial).map,
          roughness: tier === 'gold' || tier === 'iron' || tier === 'diamond' ? 0.35 : 0.78,
          metalness: tier === 'iron' || tier === 'gold' ? 0.45 : tier === 'diamond' || tier === 'netherite' ? 0.25 : 0.05,
        });
        mesh.material = mat;
        mesh.frustumCulled = false;
      }
    });
    return normalizeAndOrientTool(clone, 0, -1, 0.44);
  }

  if (kind === 'axe') {
    if (!axeTemplate) return null;
    const clone = axeTemplate.clone(true);
    const axeHeadNames = new Set(['Object_6', 'Object_7', 'Object_8', 'Object_9', 'Object_10']);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
        const mClone = srcMat.clone();
        if (axeHeadNames.has(mesh.name)) {
          const tierTex = getAxeTierTexture(srcMat, tier);
          if (tierTex) mClone.map = tierTex;
          mClone.roughness = tier === 'gold' || tier === 'iron' || tier === 'diamond' ? 0.35 : 0.75;
          mClone.metalness = tier === 'iron' || tier === 'gold' ? 0.45 : tier === 'diamond' || tier === 'netherite' ? 0.25 : 0.05;
        }
        mClone.needsUpdate = true;
        mesh.material = mClone;
        mesh.frustumCulled = false;
      }
    });
    return normalizeAndOrientTool(clone, Math.PI / 2, 1, 0.43);
  }

  // Sword
  if (!swordTemplate) return null;
  const clone = swordTemplate.clone(true);
  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const mClone = srcMat.clone();
      if (tier !== 'wood') {
        const isGuard = mesh.name.includes('Box002');
        const isBlade = mesh.name.includes('Box003');
        if (isBlade || isGuard) {
          const tint = isBlade ? TIER_PALETTES[tier].headHex : TIER_PALETTES[tier].guardHex;
          const tex = getSwordTintedTexture(srcMat, `${tier}_${isBlade ? 'blade' : 'guard'}`, tint);
          if (tex) mClone.map = tex;
          mClone.roughness = tier === 'gold' || tier === 'iron' || tier === 'diamond' ? 0.3 : 0.72;
          mClone.metalness = tier === 'iron' || tier === 'gold' ? 0.48 : tier === 'diamond' || tier === 'netherite' ? 0.28 : 0.05;
        }
      }
      mClone.needsUpdate = true;
      mesh.material = mClone;
      mesh.frustumCulled = false;
    }
  });
  return normalizeAndOrientTool(clone, Math.PI / 2, 1, 0.46);
}

// ---------------------------------------------------------------------------
// ARROW (Arrow.glb)
// ---------------------------------------------------------------------------

export function createArrowModel(forProjectile = false): THREE.Group | null {
  if (!arrowTemplate) return null;
  const clone = arrowTemplate.clone(true);
  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const mat = srcMat.clone();
      mat.color.setHex(0xffffff);
      mat.transparent = false;
      mat.alphaTest = 0.4;
      mat.side = THREE.DoubleSide;
      mat.needsUpdate = true;
      mesh.material = mat;
      mesh.frustumCulled = false;
    }
  });

  // In Arrow.glb, tip is +X and feathered nock is -X (span ~3.2m after FBX_Root*Arrow scale)
  const inner = new THREE.Group();
  inner.rotation.y = forProjectile ? -Math.PI / 2 : Math.PI / 2;
  inner.add(clone);

  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const desiredLen = forProjectile ? 0.72 : 0.46;
  const scale = desiredLen / Math.max(0.001, size.z);
  inner.scale.setScalar(scale);

  if (forProjectile) {
    // Center projectile on tip/shaft midpoint, pointing +Z for mesh.lookAt()
    inner.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  } else {
    // Center shaft in player's hand pointing forward (-Z)
    inner.position.set(-center.x * scale, -center.y * scale, -center.z * scale - 0.04);
  }

  const out = new THREE.Group();
  out.add(inner);
  return out;
}

// ---------------------------------------------------------------------------
// BOW (Bow.glb + animated limbs, bowstring & nocked arrow)
// ---------------------------------------------------------------------------

export interface BowModelInstance {
  root: THREE.Group;
  setDraw: (drawAmount: number, hasNockedArrow: boolean) => void;
}

const bowWoodGeoCache = { built: null as THREE.BufferGeometry | null };

function stripBowStaticString(srcGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (bowWoodGeoCache.built) return bowWoodGeoCache.built;
  const nonIdx = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  const pos = nonIdx.getAttribute('position') as THREE.BufferAttribute;
  const uv = nonIdx.getAttribute('uv') as THREE.BufferAttribute;
  const norm = nonIdx.getAttribute('normal') as THREE.BufferAttribute | undefined;

  const keptPos: number[] = [];
  const keptUv: number[] = [];
  const keptNorm: number[] = [];

  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    // Baked diagonal gray string runs near y == x inside interior (between tips)
    const isBakedString = Math.abs(cx - cy) < 0.72 && cx > 0.55 && cy > 0.55 && cx < 5.7 && cy < 5.7;
    if (isBakedString) continue;
    for (let k = 0; k < 3; k++) {
      keptPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      keptUv.push(uv.getX(i + k), uv.getY(i + k));
      if (norm) keptNorm.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
    }
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
  outGeo.setAttribute('uv', new THREE.Float32BufferAttribute(keptUv, 2));
  if (norm && keptNorm.length === keptPos.length) {
    outGeo.setAttribute('normal', new THREE.Float32BufferAttribute(keptNorm, 3));
  } else {
    outGeo.computeVertexNormals();
  }
  bowWoodGeoCache.built = outGeo;
  return outGeo;
}

export function createBowModel(): BowModelInstance | null {
  if (!bowTemplate) return null;
  const clone = bowTemplate.clone(true);
  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry = stripBowStaticString(mesh.geometry);
      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const mat = srcMat.clone();
      // CRITICAL: Bow.glb has baseColorFactor [0,0,0,1] — restore full texture brightness
      mat.color.setHex(0xffffff);
      mat.transparent = false;
      mat.alphaTest = 0.4;
      mat.side = THREE.DoubleSide;
      mat.roughness = 0.75;
      mat.needsUpdate = true;
      mesh.material = mat;
      mesh.frustumCulled = false;
    }
  });

  // Bow.glb curve belly points top-left (-X,+Y), string runs bottom-left->top-right.
  // +45° around Z stands bow upright with belly toward -X; -90° around Y points belly FORWARD (-Z).
  const upright = new THREE.Group();
  upright.rotation.z = Math.PI / 4;
  upright.add(clone);

  const orient = new THREE.Group();
  orient.rotation.y = -Math.PI / 2;
  orient.add(upright);

  orient.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(orient);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = 0.44 / Math.max(0.001, size.y);
  orient.scale.setScalar(scale);
  orient.position.set(
    -center.x * scale,
    -center.y * scale,
    -box.min.z * scale - 0.08
  );

  // Re-measure final local limb tip Z/Y positions inside flexGroup
  const flexGroup = new THREE.Group();
  flexGroup.add(orient);
  flexGroup.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(flexGroup);
  const topY = finalBox.max.y * 0.88;
  const botY = finalBox.min.y * 0.88;
  const tipZ = finalBox.max.z * 0.86;

  // Dynamic crisp 2-segment bowstring
  const strPositions = new Float32Array([
    0, topY, tipZ,
    0, 0, tipZ,
    0, 0, tipZ,
    0, botY, tipZ,
  ]);
  const strGeo = new THREE.BufferGeometry();
  const strAttr = new THREE.BufferAttribute(strPositions, 3);
  strGeo.setAttribute('position', strAttr);
  const strMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
  const strLine = new THREE.LineSegments(strGeo, strMat);
  strLine.frustumCulled = false;

  // Nocked 3D arrow (visible when drawing)
  const nockedArrow = createArrowModel(false) || new THREE.Group();
  nockedArrow.visible = false;
  nockedArrow.position.set(0, 0, -0.02);

  const root = new THREE.Group();
  root.rotation.x = -0.18;
  root.add(flexGroup, strLine, nockedArrow);

  return {
    root,
    setDraw(drawAmount: number, hasNockedArrow: boolean) {
      const d = THREE.MathUtils.clamp(drawAmount, 0, 1);
      // Flex wood limbs slightly backward & compress height under string tension
      flexGroup.scale.set(1, 1 - d * 0.075, 1 + d * 0.16);
      const flexTipZ = tipZ * (1 + d * 0.16);
      const flexTopY = topY * (1 - d * 0.075);
      const flexBotY = botY * (1 - d * 0.075);
      const pullZ = flexTipZ + d * 0.24;

      strPositions[1] = flexTopY;
      strPositions[2] = flexTipZ;
      strPositions[4] = 0;
      strPositions[5] = pullZ;
      strPositions[7] = 0;
      strPositions[8] = pullZ;
      strPositions[10] = flexBotY;
      strPositions[11] = flexTipZ;
      strAttr.needsUpdate = true;

      nockedArrow.visible = hasNockedArrow && d > 0.01;
      if (nockedArrow.visible) {
        nockedArrow.position.set(0, 0, pullZ - 0.16);
      }
    },
  };
}

// ---------------------------------------------------------------------------
// ANIMATED VILLAGER (minecraft-villager-animatable.glb)
// ---------------------------------------------------------------------------

export interface VillagerModelRig {
  group: THREE.Group;
  legs: THREE.Group[];
  head: THREE.Group;
}

export function createVillagerModel(): VillagerModelRig | null {
  if (!villagerTemplate) return null;
  const clone = villagerTemplate.clone(true);

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const srcMat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
      const mat = srcMat.clone();
      mat.color.setHex(0xffffff);
      mat.transparent = false;
      mat.alphaTest = 0.2;
      mat.side = THREE.DoubleSide;
      if (mat.map) {
        mat.map.magFilter = THREE.NearestFilter;
        mat.map.colorSpace = THREE.SRGBColorSpace;
      }
      mat.needsUpdate = true;
      mesh.material = mat;
      mesh.frustumCulled = false;
    }
  });

  // Ground to y=0 and scale height to exact Minecraft Villager height (1.95 blocks)
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = 1.95 / Math.max(0.001, size.y);
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  // Extract animatable joints as Group wrappers compatible with MobEntity
  const legs: THREE.Group[] = [];
  for (const legName of ['Left_Leg', 'Right_Leg']) {
    const legNode = clone.getObjectByName(legName);
    if (legNode && legNode.parent) {
      const pivot = new THREE.Group();
      pivot.position.copy(legNode.position);
      legNode.parent.add(pivot);
      legNode.position.set(0, 0, 0);
      pivot.add(legNode);
      legs.push(pivot);
    }
  }

  const headPivot = new THREE.Group();
  const headNode = clone.getObjectByName('Head');
  if (headNode && headNode.parent) {
    headPivot.position.copy(headNode.position);
    headNode.parent.add(headPivot);
    headNode.position.set(0, 0, 0);
    headPivot.add(headNode);
  }

  const group = new THREE.Group();
  group.add(clone);

  return { group, legs, head: headPivot };
}
