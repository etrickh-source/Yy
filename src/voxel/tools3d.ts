import * as THREE from 'three';
import {
  BowModelInstance,
  ToolTier,
  createArrowModel,
  createBowModel,
  createToolModel,
} from './itemModels';
import { ITEMS, ItemId } from './types';

export class HeldItemRig {
  readonly group = new THREE.Group();
  private currentId = -1;
  private swingTime = 0;
  private tileTexture: (tileIndex: number) => THREE.CanvasTexture;
  private flameMesh: THREE.Mesh | null = null;
  private bowInst: BowModelInstance | null = null;
  private checkSolid?: (pos: THREE.Vector3) => boolean;
  private retraction = 0;
  private readonly _tipWorld = new THREE.Vector3();

  constructor(tileTexture: (tileIndex: number) => THREE.CanvasTexture, checkSolid?: (pos: THREE.Vector3) => boolean) {
    this.tileTexture = tileTexture;
    this.checkSolid = checkSolid;
  }

  refresh() {
    const id = this.currentId;
    if (id < 0) return;
    this.currentId = -1;
    this.setItem(id);
  }

  setBowDraw(drawAmount: number, hasNockedArrow: boolean) {
    if (this.bowInst) {
      this.bowInst.setDraw(drawAmount, hasNockedArrow);
    }
  }

  setItem(id: ItemId) {
    if (id === this.currentId) return;
    this.currentId = id;
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.flameMesh = null;
    this.bowInst = null;

    if (!id) return;
    const def = ITEMS[id];
    if (!def) return;

    const tier = this.tierForTool(id);

    if ((id >= ItemId.WoodPick && id <= ItemId.DiamondPick) || id === ItemId.GoldPick || id === ItemId.NetheritePick) {
      const glbPick = createToolModel('pickaxe', tier);
      if (glbPick) this.group.add(glbPick);
      else this.buildPickaxe(this.colorForTool(id));
    } else if ((id >= ItemId.WoodSword && id <= ItemId.DiamondSword) || id === ItemId.GoldSword || id === ItemId.NetheriteSword) {
      const glbSword = createToolModel('sword', tier);
      if (glbSword) this.group.add(glbSword);
      else this.buildSword(this.colorForTool(id));
    } else if ((id >= ItemId.WoodAxe && id <= ItemId.DiamondAxe) || id === ItemId.GoldAxe || id === ItemId.NetheriteAxe) {
      const glbAxe = createToolModel('axe', tier);
      if (glbAxe) this.group.add(glbAxe);
      else this.buildAxe(this.colorForTool(id));
    } else if ((id >= ItemId.WoodShovel && id <= ItemId.DiamondShovel) || id === ItemId.GoldShovel || id === ItemId.NetheriteShovel) {
      this.buildShovel(this.colorForTool(id));
    } else if ((id >= ItemId.WoodHoe && id <= ItemId.DiamondHoe) || id === ItemId.NetheriteHoe) {
      this.buildHoe(this.colorForTool(id));
    } else if (id === ItemId.Bow) {
      const glbBow = createBowModel();
      if (glbBow) {
        this.bowInst = glbBow;
        this.group.add(glbBow.root);
      } else {
        this.buildBow();
      }
    } else if (id === ItemId.Arrow) {
      const glbArrow = createArrowModel(false);
      if (glbArrow) {
        this.group.add(glbArrow);
      } else {
        this.buildArrowFallback();
      }
    } else if (id === ItemId.Crossbow) {
      this.buildCrossbow();
    } else if (id === ItemId.Trident) {
      this.buildTrident();
    } else if (id === ItemId.Spyglass) {
      this.buildSpyglass();
    } else if (id === ItemId.TotemOfUndying) {
      this.buildTotem();
    } else if (id === ItemId.FireCharge) {
      this.buildFireCharge();
    } else if (id === ItemId.Bell) {
      this.buildBell();
    } else if (id === ItemId.FireworkRocket) {
      this.buildFirework();
    } else if (id === ItemId.FishingRod) {
      this.buildFishingRod();
    } else if (id === ItemId.Shears) {
      this.buildShears();
    } else if (id === ItemId.Shield) {
      this.buildShield();
    } else if (id === ItemId.Bucket || id === ItemId.WaterBucket || id === ItemId.LavaBucket || id === ItemId.MilkBucket) {
      this.buildBucket(id);
    } else if (id === ItemId.FlintAndSteel) {
      this.buildFlintAndSteel();
    } else if (id === ItemId.Mace) {
      this.buildMace();
    } else if (id === ItemId.WindCharge || id === ItemId.Snowball) {
      this.buildOrb(id === ItemId.WindCharge ? 0x93c5fd : 0xf8fafc);
    } else if (id === ItemId.OakBoat) {
      this.buildBoatModel();
    } else if (id === ItemId.Minecart) {
      this.buildMinecartModel();
    } else if (id === ItemId.Torch || id === ItemId.RedstoneTorch || id === ItemId.SoulTorch || id === ItemId.EndRod) {
      this.buildTorch(
        id === ItemId.RedstoneTorch ? 'redstone' : id === ItemId.SoulTorch ? 'soul' : id === ItemId.EndRod ? 'endrod' : 'normal'
      );
    } else if (def.placeable && !def.cross && def.tiles) {
      const mats = [
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[1]) }),
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[1]) }),
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[0]) }),
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[2]) }),
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[1]) }),
        new THREE.MeshLambertMaterial({ map: this.tileTexture(def.tiles[1]) }),
      ];
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mats);
      box.rotation.set(0.15, 0.55, 0);
      this.group.add(box);
    } else if (def.tiles) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.tileTexture(def.tiles[0]),
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
      });
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), mat);
      plate.rotation.y = -0.35;
      this.group.add(plate);
    }
  }

  private tierForTool(id: ItemId): ToolTier {
    if (
      id === ItemId.NetheritePick ||
      id === ItemId.NetheriteSword ||
      id === ItemId.NetheriteAxe ||
      id === ItemId.NetheriteShovel ||
      id === ItemId.NetheriteHoe
    )
      return 'netherite';
    if (id === ItemId.GoldPick || id === ItemId.GoldSword || id === ItemId.GoldAxe || id === ItemId.GoldShovel) return 'gold';
    if (
      id === ItemId.DiamondPick ||
      id === ItemId.DiamondSword ||
      id === ItemId.DiamondAxe ||
      id === ItemId.DiamondShovel ||
      id === ItemId.DiamondHoe
    )
      return 'diamond';
    if (
      id === ItemId.IronPick ||
      id === ItemId.IronSword ||
      id === ItemId.IronAxe ||
      id === ItemId.IronShovel ||
      id === ItemId.IronHoe
    )
      return 'iron';
    if (
      id === ItemId.StonePick ||
      id === ItemId.StoneSword ||
      id === ItemId.StoneAxe ||
      id === ItemId.StoneShovel ||
      id === ItemId.StoneHoe
    )
      return 'stone';
    return 'wood';
  }

  private colorForTool(id: ItemId): number {
    const tier = this.tierForTool(id);
    if (tier === 'netherite') return 0x4c4347;
    if (tier === 'gold') return 0xf7d147;
    if (tier === 'diamond') return 0x45d9e6;
    if (tier === 'iron') return 0xdce0e6;
    if (tier === 'stone') return 0x8b8e94;
    return 0xa37b49;
  }

  private buildPickaxe(color: number) {
    const handleMat = new THREE.MeshLambertMaterial({ color: 0x734e28 });
    const headMat = new THREE.MeshLambertMaterial({ color });

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.026), handleMat);
    handle.position.y = 0.09;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.2), headMat);
    bar.position.y = 0.22;
    const tipF = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.042, 0.042), headMat);
    tipF.position.set(0, 0.195, -0.1);
    tipF.rotation.x = 0.4;
    const tipB = tipF.clone();
    tipB.position.z = 0.1;
    tipB.rotation.x = -0.4;

    const rig = new THREE.Group();
    rig.add(handle, bar, tipF, tipB);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildSword(color: number) {
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.08, 0.026), new THREE.MeshLambertMaterial({ color: 0x5c3c1e }));
    grip.position.y = -0.01;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.034), new THREE.MeshLambertMaterial({ color: 0x3b2c1d }));
    guard.position.y = 0.04;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.26, 0.04), new THREE.MeshLambertMaterial({ color }));
    blade.position.y = 0.18;

    const rig = new THREE.Group();
    rig.add(grip, guard, blade);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildAxe(color: number) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.026), new THREE.MeshLambertMaterial({ color: 0x734e28 }));
    handle.position.y = 0.09;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.095, 0.085), new THREE.MeshLambertMaterial({ color }));
    head.position.set(0, 0.195, -0.04);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.035), new THREE.MeshLambertMaterial({ color }));
    edge.position.set(0, 0.19, -0.085);

    const rig = new THREE.Group();
    rig.add(handle, head, edge);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildShovel(color: number) {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x734e28, roughness: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.3 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.26, 0.024), handleMat);
    handle.position.y = 0.08;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), headMat);
    collar.position.y = 0.21;
    const spade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.016), headMat);
    spade.position.y = 0.27;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.016), headMat);
    tip.position.y = 0.33;

    const rig = new THREE.Group();
    rig.add(handle, collar, spade, tip);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildHoe(color: number) {
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x734e28, roughness: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.3 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.28, 0.024), handleMat);
    handle.position.y = 0.09;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.12), headMat);
    blade1.position.set(0, 0.22, -0.05);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.032), headMat);
    blade2.position.set(0, 0.20, -0.10);

    const rig = new THREE.Group();
    rig.add(handle, blade1, blade2);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildArrowFallback() {
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.38), new THREE.MeshStandardMaterial({ color: 0xa17842, roughness: 0.7 }));
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.065), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 }));
    tip.position.z = -0.20;
    const fletch1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.06), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    fletch1.position.set(0, 0, 0.17);
    const fletch2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    fletch2.position.set(0, 0, 0.17);
    const rig = new THREE.Group();
    rig.add(shaft, tip, fletch1, fletch2);
    this.group.add(rig);
  }

  private buildBow() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x82572c, roughness: 0.7 });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.14, 0.026), woodMat);
    const topLimb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.022), woodMat);
    topLimb.position.set(0, 0.12, 0.035);
    topLimb.rotation.x = 0.42;
    const botLimb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.13, 0.022), woodMat);
    botLimb.position.set(0, -0.12, 0.035);
    botLimb.rotation.x = -0.42;
    const stringMesh = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.32, 0.005), new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }));
    stringMesh.position.set(0, 0, 0.07);

    const rig = new THREE.Group();
    rig.add(grip, topLimb, botLimb, stringMesh);
    rig.rotation.set(-0.2, 0, 0);
    this.group.add(rig);
  }

  private buildFishingRod() {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.34, 0.018), new THREE.MeshStandardMaterial({ color: 0x82572c }));
    pole.position.y = 0.12;
    const reel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6 }));
    reel.position.set(0, 0.02, 0.01);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.18, 0.004), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    line.position.set(0, 0.19, -0.06);
    const bobber = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    bobber.position.set(0, 0.09, -0.06);

    const rig = new THREE.Group();
    rig.add(pole, reel, line, bobber);
    rig.rotation.set(-0.55, 0, 0);
    this.group.add(rig);
  }

  private buildShears() {
    const iron = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.014), iron);
    b1.rotation.z = 0.28;
    b1.position.set(-0.025, 0.06, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.014), iron);
    b2.rotation.z = -0.28;
    b2.position.set(0.025, 0.06, 0.01);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.025), handleMat);
    pin.position.set(0, -0.01, 0.005);

    const rig = new THREE.Group();
    rig.add(b1, b2, pin);
    rig.rotation.set(-0.6, 0, 0);
    this.group.add(rig);
  }

  private buildShield() {
    const wood = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.025), new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.7 }));
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.30, 0.016), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 }));
    rim.position.z = 0.006;
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    emblem.position.set(0, 0.02, 0.015);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.022), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    stripe.position.set(0, 0.02, 0.018);

    const rig = new THREE.Group();
    rig.add(wood, rim, emblem, stripe);
    rig.position.set(-0.02, 0.02, -0.03);
    this.group.add(rig);
  }

  private buildBucket(id: ItemId) {
    const metal = new THREE.MeshStandardMaterial({ color: 0xcfd5e1, metalness: 0.8, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.09), metal);
    base.position.y = -0.03;
    const wall1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.012), metal);
    wall1.position.set(0, 0.03, 0.05);
    const wall2 = wall1.clone();
    wall2.position.set(0, 0.03, -0.05);
    const wall3 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.09), metal);
    wall3.position.set(0.05, 0.03, 0);
    const wall4 = wall3.clone();
    wall4.position.set(-0.05, 0.03, 0);
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.01), metal);
    handleBar.position.set(0, 0.09, 0);

    const rig = new THREE.Group();
    rig.add(base, wall1, wall2, wall3, wall4, handleBar);

    if (id === ItemId.WaterBucket || id === ItemId.LavaBucket || id === ItemId.MilkBucket) {
      const col = id === ItemId.LavaBucket ? 0xf97316 : id === ItemId.MilkBucket ? 0xf8fafc : 0x3b82f6;
      const fill = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.03, 0.095), new THREE.MeshBasicMaterial({ color: col }));
      fill.position.y = 0.05;
      rig.add(fill);
    }
    this.group.add(rig);
  }

  private buildFlintAndSteel() {
    const steel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.085, 0.024), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 }));
    steel.position.set(0.018, 0.02, 0);
    const flint = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.055, 0.028), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
    flint.position.set(-0.02, 0.01, -0.02);

    const rig = new THREE.Group();
    rig.add(steel, flint);
    this.group.add(rig);
  }

  private buildTorch(variant: 'redstone' | 'soul' | 'endrod' | 'normal') {
    const stickColor = variant === 'endrod' ? 0xa855f7 : 0x734e28;
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(variant === 'endrod' ? 0.036 : 0.034, variant === 'endrod' ? 0.06 : 0.22, variant === 'endrod' ? 0.036 : 0.034),
      new THREE.MeshStandardMaterial({ color: stickColor, roughness: 0.8 })
    );
    stick.position.y = variant === 'endrod' ? -0.04 : 0.04;
    const emberCol =
      variant === 'redstone' ? 0xdc2626 : variant === 'soul' ? 0x0ea5e9 : variant === 'endrod' ? 0xfef08a : 0xffa114;
    const flameCol =
      variant === 'redstone' ? 0xff6660 : variant === 'soul' ? 0x7dd3fc : variant === 'endrod' ? 0xffffff : 0xffed4a;
    const ember = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.044, 0.044),
      new THREE.MeshBasicMaterial({ color: emberCol })
    );
    ember.position.y = variant === 'endrod' ? 0.02 : 0.16;
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(variant === 'endrod' ? 0.026 : 0.036, variant === 'endrod' ? 0.2 : 0.06, variant === 'endrod' ? 0.026 : 0.036),
      new THREE.MeshBasicMaterial({ color: flameCol })
    );
    flame.position.y = variant === 'endrod' ? 0.12 : 0.21;
    this.flameMesh = flame;

    const rig = new THREE.Group();
    rig.add(stick, ember, flame);
    rig.rotation.set(-0.4, 0, 0);
    this.group.add(rig);
  }

  private buildCrossbow() {
    const wood = new THREE.MeshLambertMaterial({ color: 0x7a5229 });
    const steel = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.24), wood);
    stock.position.set(0, 0.02, -0.06);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.022, 0.026), steel);
    prod.position.set(0, 0.02, -0.17);
    const str = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.008, 0.008), new THREE.MeshBasicMaterial({ color: 0xe5e7eb }));
    str.position.set(0, 0.02, -0.08);
    const rig = new THREE.Group();
    rig.add(stock, prod, str);
    rig.rotation.set(-0.2, 0, 0);
    this.group.add(rig);
  }

  private buildTrident() {
    const sea = new THREE.MeshLambertMaterial({ color: 0x43d9c8 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.34, 0.024), sea);
    handle.position.y = 0.09;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.024), sea);
    base.position.y = 0.24;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.018), sea);
    p1.position.set(0, 0.29, 0);
    const p2 = p1.clone();
    p2.position.x = -0.045;
    const p3 = p1.clone();
    p3.position.x = 0.045;
    const rig = new THREE.Group();
    rig.add(handle, base, p1, p2, p3);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildSpyglass() {
    const copper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.22), new THREE.MeshLambertMaterial({ color: 0xd17849 }));
    const gold = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.046, 0.04), new THREE.MeshLambertMaterial({ color: 0xf7d147 }));
    gold.position.z = -0.09;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.02), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
    lens.position.z = -0.115;
    const rig = new THREE.Group();
    rig.add(copper, gold, lens);
    rig.position.set(0, 0.02, -0.04);
    this.group.add(rig);
  }

  private buildTotem() {
    const gold = new THREE.MeshLambertMaterial({ color: 0xf7d147 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.025), gold);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.02), gold);
    wings.position.y = 0.02;
    const eye1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.028), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    eye1.position.set(-0.014, 0.036, 0);
    const eye2 = eye1.clone();
    eye2.position.x = 0.014;
    const rig = new THREE.Group();
    rig.add(body, wings, eye1, eye2);
    rig.position.set(0, 0.04, -0.02);
    this.group.add(rig);
  }

  private buildFireCharge() {
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xff7b1c }));
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.09), new THREE.MeshBasicMaterial({ color: 0xffe55e }));
    this.flameMesh = inner;
    const rig = new THREE.Group();
    rig.add(core, inner);
    rig.position.set(0, 0.02, -0.02);
    this.group.add(rig);
  }

  private buildBell() {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.09), new THREE.MeshLambertMaterial({ color: 0xf7c948 }));
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.022), new THREE.MeshLambertMaterial({ color: 0x734e28 }));
    bar.position.y = 0.06;
    const rig = new THREE.Group();
    rig.add(body, bar);
    rig.position.set(0, 0.03, -0.02);
    this.group.add(rig);
  }

  private buildFirework() {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.15, 0.046), new THREE.MeshLambertMaterial({ color: 0xe5e7eb }));
    tube.position.y = 0.03;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.042, 0.05), new THREE.MeshLambertMaterial({ color: 0xef4444 }));
    stripe.position.y = 0.04;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.065, 4), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
    cone.position.y = 0.135;
    cone.rotation.y = Math.PI / 4;
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.012), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    fuse.position.y = -0.06;
    this.flameMesh = fuse;
    const rig = new THREE.Group();
    rig.add(tube, stripe, cone, fuse);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildMace() {
    const rod = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.28, 0.026),
      new THREE.MeshLambertMaterial({ color: 0x93c5fd })
    );
    rod.position.y = 0.08;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.11, 0.11),
      new THREE.MeshLambertMaterial({ color: 0x475569 })
    );
    head.position.y = 0.25;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa })
    );
    core.position.y = 0.25;
    const rig = new THREE.Group();
    rig.add(rod, head, core);
    rig.rotation.set(-0.35, 0, 0);
    this.group.add(rig);
  }

  private buildOrb(col: number) {
    const ball = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: col }));
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const rig = new THREE.Group();
    rig.add(ball, inner);
    rig.position.set(0, 0.02, -0.02);
    this.group.add(rig);
  }

  private buildBoatModel() {
    const wood = new THREE.MeshLambertMaterial({ color: 0xa37b49 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.18), wood);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.18), wood);
    sideL.position.set(-0.06, 0.03, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.06;
    const rig = new THREE.Group();
    rig.add(base, sideL, sideR);
    rig.position.set(0, 0.02, -0.03);
    this.group.add(rig);
  }

  private buildMinecartModel() {
    const iron = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const tub = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.16), iron);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.13), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
    inner.position.y = 0.02;
    const rig = new THREE.Group();
    rig.add(tub, inner);
    rig.position.set(0, 0.02, -0.03);
    this.group.add(rig);
  }

  triggerSwing() {
    this.swingTime = 0.22;
  }

  update(dt: number, elapsed: number, isMining: boolean) {
    if (isMining && this.swingTime <= 0.02) this.swingTime = 0.22;
    if (this.flameMesh) {
      const flicker = 0.85 + Math.sin(elapsed * 22) * 0.15;
      this.flameMesh.scale.set(flicker, 0.9 + Math.cos(elapsed * 18) * 0.2, flicker);
    }
    if (this.swingTime > 0) {
      this.swingTime = Math.max(0, this.swingTime - dt);
    }
    const p = this.swingTime / 0.22;
    this.group.rotation.x = -Math.sin(p * Math.PI) * 0.55;

    // Block collision & repulsion: smoothly repel tool backward when hitting solid blocks
    if (this.checkSolid && this.group.parent) {
      this.group.updateMatrixWorld(true);
      this._tipWorld.set(0, 0.2, -0.25).applyMatrix4(this.group.matrixWorld);
      const isInsideSolid = this.checkSolid(this._tipWorld);
      if (isInsideSolid) {
        this.retraction = THREE.MathUtils.lerp(this.retraction, 0.38, dt * 25);
      } else {
        this.retraction = THREE.MathUtils.lerp(this.retraction, 0, dt * 15);
      }
      this.group.position.z = -0.14 - this.retraction;
      this.group.visible = true;
    }
  }
}
