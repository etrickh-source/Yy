import { ItemId, SoundMat } from './types';
import { fetchAudioManifest } from './audioUpload';

interface CueSearchRule {
  phrases?: string[];
  allOf?: string[][];
}

const NOTE_INSTRUMENT_FILES = [
  'note/harp.ogg',
  'note/bass.ogg',
  'note/bd.ogg',
  'note/snare.ogg',
  'note/hat.ogg',
  'note/bell.ogg',
  'note/flute.ogg',
  'note/icechime.ogg',
  'note/guitar.ogg',
  'note/xylobone.ogg',
  'note/iron_xylophone.ogg',
  'note/cow_bell.ogg',
  'note/didgeridoo.ogg',
  'note/bit.ogg',
  'note/banjo.ogg',
  'note/pling.ogg',
];

const CUE_RULES: Record<string, CueSearchRule> = {
  // UI
  click: { phrases: ['random/click.ogg', 'random/click_stereo.ogg'] },
  hover: { phrases: ['random/wood_click.ogg'] },
  toast_in: { phrases: ['ui/toast/in.ogg'] },
  toast_out: { phrases: ['ui/toast/out.ogg'] },
  challenge_complete: { phrases: ['ui/toast/challenge_complete.ogg'] },

  // Material breaks
  break_stone: { phrases: ['dig/stone'] },
  break_wood: { phrases: ['dig/wood'] },
  break_glass: { phrases: ['random/glass'] },
  break_sand: { phrases: ['dig/sand'] },
  break_snow: { phrases: ['dig/snow'] },
  break_leaves: { phrases: ['dig/grass'] },
  break_dirt: { phrases: ['dig/gravel', 'dig/grass'] },
  break_cloth: { phrases: ['dig/cloth'] },
  break_coral: { phrases: ['dig/coral'] },

  // Specific block breaks
  block_break_amethyst: { phrases: ['block/amethyst/break'] },
  block_break_amethyst_cluster: { phrases: ['block/amethyst_cluster/break'] },
  block_break_ancient_debris: { phrases: ['block/ancient_debris/break'] },
  block_break_bamboo: { phrases: ['block/bamboo/sapling_hit', 'dig/wood'] },
  block_break_basalt: { phrases: ['block/basalt/break'] },
  block_break_bone_block: { phrases: ['block/bone_block/break'] },
  block_break_calcite: { phrases: ['block/calcite/break'] },
  block_break_chain: { phrases: ['block/chain/break'] },
  block_break_copper: { phrases: ['block/copper/break'] },
  block_break_deepslate: { phrases: ['block/deepslate/break'] },
  block_break_dripstone: { phrases: ['block/dripstone/break'] },
  block_break_honey: { phrases: ['block/honeyblock/break'] },
  block_break_lantern: { phrases: ['block/lantern/break'] },
  block_break_netherrack: { phrases: ['block/netherrack/break'] },
  block_break_nether_bricks: { phrases: ['block/nether_bricks/break'] },
  block_break_nether_ore: { phrases: ['block/nether_ore/break'] },
  block_break_netherite: { phrases: ['block/netherite/break'] },
  block_break_netherwart: { phrases: ['block/netherwart/break'] },
  block_break_nylium: { phrases: ['block/nylium/break'] },
  block_break_powder_snow: { phrases: ['block/powder_snow/break'] },
  block_break_sculk: { phrases: ['block/sculk_sensor/break', 'block/sculk/step'] },
  block_break_shroomlight: { phrases: ['block/shroomlight/break'] },
  block_break_soul_sand: { phrases: ['block/soul_sand/break'] },
  block_break_stem: { phrases: ['block/stem/break'] },
  block_break_sweet_berry_bush: { phrases: ['block/sweet_berry_bush/break'] },
  block_break_tuff: { phrases: ['block/tuff/break'] },

  // Material place
  place_stone: { phrases: ['dig/stone'] },
  place_wood: { phrases: ['dig/wood'] },
  place_dirt: { phrases: ['dig/grass', 'dig/gravel'] },

  // Specific block place
  block_place_amethyst: { phrases: ['block/amethyst/place', 'block/amethyst/shimmer.ogg'] },
  block_place_amethyst_cluster: { phrases: ['block/amethyst_cluster/place'] },
  block_place_bamboo: { phrases: ['block/bamboo/place'] },
  block_place_calcite: { phrases: ['block/calcite/place'] },
  block_place_deepslate: { phrases: ['block/deepslate/place'] },
  block_place_deepslate_bricks: { phrases: ['block/deepslate_bricks/place'] },
  block_place_lantern: { phrases: ['block/lantern/place'] },
  block_place_lily: { phrases: ['block/waterlily/place'] },
  block_place_sculk_sensor: { phrases: ['block/sculk_sensor/place'] },
  block_place_sweet_berry_bush: { phrases: ['block/sweet_berry_bush/place'] },

  // Material steps
  step_water: { phrases: ['liquid/swim'] },
  step_stone: { phrases: ['step/stone'] },
  step_wood: { phrases: ['step/wood'] },
  step_sand: { phrases: ['step/sand'] },
  step_snow: { phrases: ['step/snow'] },
  step_grass: { phrases: ['step/grass'] },
  step_gravel: { phrases: ['step/gravel'] },
  step_cloth: { phrases: ['step/cloth'] },
  step_coral: { phrases: ['step/coral'] },
  step_ladder: { phrases: ['step/ladder'] },

  // Specific block steps
  block_step_amethyst: { phrases: ['block/amethyst/step'] },
  block_step_bamboo: { phrases: ['block/bamboo/step'] },
  block_step_basalt: { phrases: ['block/basalt/step'] },
  block_step_bone_block: { phrases: ['block/bone_block/step'] },
  block_step_calcite: { phrases: ['block/calcite/step'] },
  block_step_chain: { phrases: ['block/chain/step'] },
  block_step_copper: { phrases: ['block/copper/step'] },
  block_step_deepslate: { phrases: ['block/deepslate/step'] },
  block_step_deepslate_bricks: { phrases: ['block/deepslate_bricks/step'] },
  block_step_dripstone: { phrases: ['block/dripstone/step'] },
  block_step_honey: { phrases: ['block/honeyblock/step', 'block/honeyblock/slide'] },
  block_step_netherrack: { phrases: ['block/netherrack/step'] },
  block_step_nether_bricks: { phrases: ['block/nether_bricks/step'] },
  block_step_netherite: { phrases: ['block/netherite/step'] },
  block_step_nylium: { phrases: ['block/nylium/step'] },
  block_step_sculk: { phrases: ['block/sculk/step'] },
  block_step_shroomlight: { phrases: ['block/shroomlight/step'] },
  block_step_soul_sand: { phrases: ['block/soul_sand/step'] },
  block_step_stem: { phrases: ['block/stem/step'] },
  block_step_tuff: { phrases: ['block/tuff/step'] },

  // Player & combat
  jump: { phrases: ['step/cloth'] },
  splash: { phrases: ['liquid/splash', 'random/splash'] },
  heavy_splash: { phrases: ['liquid/heavy_splash.ogg'] },
  water_enter: { phrases: ['ambient/underwater/enter'] },
  water_exit: { phrases: ['ambient/underwater/exit'] },
  swing: { phrases: ['entity/player/attack/sweep', 'entity/player/attack/weak'] },
  hit: { phrases: ['entity/player/attack/strong', 'entity/player/attack/crit', 'damage/hit'] },
  player_hurt: { phrases: ['damage/hit', 'random/classic_hurt.ogg'] },
  hurt_berry: { phrases: ['entity/player/hurt/berrybush_hurt'] },
  hurt_fire: { phrases: ['entity/player/hurt/fire_hurt'] },
  hurt_freeze: { phrases: ['entity/player/hurt/freeze_hurt'] },
  hurt_drown: { phrases: ['entity/player/hurt/drown'] },
  fall_big: { phrases: ['damage/fallbig.ogg'] },
  fall_small: { phrases: ['damage/fallsmall.ogg'] },
  pickup: { phrases: ['random/pop.ogg', 'random/orb.ogg'] },
  xp_orb: { phrases: ['random/orb.ogg'] },
  levelup: { phrases: ['random/levelup.ogg'] },
  craft: { phrases: ['ui/stonecutter/cut', 'random/anvil_use.ogg'] },
  anvil_use: { phrases: ['random/anvil_use.ogg'] },
  eat: { phrases: ['random/eat'] },
  drink: { phrases: ['random/drink.ogg'] },
  drink_honey: { phrases: ['item/bottle/drink_honey'] },
  bow_shoot: { phrases: ['random/bow.ogg'] },
  bow_hit: { phrases: ['random/bowhit'] },
  crossbow_shoot: { phrases: ['item/crossbow/shoot'] },
  trident_throw: { phrases: ['item/trident/throw'] },
  trident_hit: { phrases: ['item/trident/pierce', 'item/trident/ground_impact'] },
  ignite: { phrases: ['fire/ignite.ogg'] },
  fuse: { phrases: ['random/fuse.ogg'] },
  explosion: { phrases: ['random/explode'] },
  portal: { phrases: ['portal/travel.ogg', 'portal/portal.ogg'] },
  end_portal: { phrases: ['block/end_portal/endportal.ogg'] },
  eye_place: { phrases: ['block/end_portal/eyeplace'] },
  teleport: { phrases: ['mob/endermen/portal'] },
  enchant: { phrases: ['block/enchantment_table/enchant'] },

  // Doors, stations & tools
  door_open: { phrases: ['block/wooden_door/open', 'random/door_open.ogg'] },
  door_close: { phrases: ['block/wooden_door/close', 'random/door_close.ogg'] },
  trapdoor_open: { phrases: ['block/wooden_trapdoor/open'] },
  trapdoor_close: { phrases: ['block/wooden_trapdoor/close'] },
  iron_door_open: { phrases: ['block/iron_door/open'] },
  iron_door_close: { phrases: ['block/iron_door/close'] },
  iron_trapdoor_open: { phrases: ['block/iron_trapdoor/open'] },
  iron_trapdoor_close: { phrases: ['block/iron_trapdoor/close'] },
  fence_gate_open: { phrases: ['block/fence_gate/open'] },
  fence_gate_close: { phrases: ['block/fence_gate/close'] },
  chest_open: { phrases: ['block/chest/open.ogg', 'random/chestopen.ogg'] },
  chest_close: { phrases: ['block/chest/close', 'random/chestclosed.ogg'] },
  barrel_open: { phrases: ['block/barrel/open'] },
  barrel_close: { phrases: ['block/barrel/close.ogg'] },
  enderchest_open: { phrases: ['block/enderchest/open.ogg'] },
  shulker_open: { phrases: ['block/shulker_box/open.ogg'] },
  furnace_crackle: { phrases: ['block/furnace/fire_crackle'] },
  blastfurnace_crackle: { phrases: ['block/blastfurnace/blastfurnace'] },
  smoker_crackle: { phrases: ['block/smoker/smoker'] },
  composter_fill: { phrases: ['block/composter/fill_success', 'block/composter/fill'] },
  composter_ready: { phrases: ['block/composter/ready'] },
  grindstone: { phrases: ['block/grindstone/grindstone'] },
  smithing_table: { phrases: ['block/smithing_table/smithing_table'] },
  brewing: { phrases: ['block/brewing_stand/brew'] },
  beacon_activate: { phrases: ['block/beacon/activate.ogg'] },
  beacon_power: { phrases: ['block/beacon/power'] },
  respawn_charge: { phrases: ['block/respawn_anchor/charge'] },
  respawn_set: { phrases: ['block/respawn_anchor/set_spawn'] },
  piston_out: { phrases: ['tile/piston/out.ogg'] },
  piston_in: { phrases: ['tile/piston/in.ogg'] },
  bell: { phrases: ['block/bell/bell_use'] },
  totem: { phrases: ['item/totem/use_totem.ogg'] },
  shield_block: { phrases: ['item/shield/block'] },
  hoe_till: { phrases: ['item/hoe/till'] },
  plant_crop: { phrases: ['item/plant/crop'] },
  bonemeal: { phrases: ['item/bonemeal/bonemeal'] },
  berry_pick: { phrases: ['item/sweet_berries/pick_from_bush'] },
  shear_sheep: { phrases: ['mob/sheep/shear.ogg'] },
  shear_beehive: { phrases: ['block/beehive/shear.ogg'] },
  milk_cow: { phrases: ['mob/mooshroom/milk'] },
  spyglass_use: { phrases: ['item/spyglass/use.ogg'] },
  bucket_fill: { phrases: ['item/bucket/fill1', 'item/bucket/fill2', 'item/bucket/fill3'] },
  bucket_empty: { phrases: ['item/bucket/empty1', 'item/bucket/empty2', 'item/bucket/empty3'] },
  bucket_fill_lava: { phrases: ['item/bucket/fill_lava'] },
  bucket_empty_lava: { phrases: ['item/bucket/empty_lava'] },
  firework_launch: { phrases: ['fireworks/launch'] },
  firework_blast: { phrases: ['fireworks/blast', 'fireworks/largeblast'] },
  firework_twinkle: { phrases: ['fireworks/twinkle'] },
  elytra_loop: { phrases: ['item/elytra/elytra_loop.ogg'] },
  sculk_click: { phrases: ['block/sculk_sensor/sculk_clicking'] },
  dripstone_drip: { phrases: ['block/pointed_dripstone/drip_water'] },
  dragon_roar: { phrases: ['mob/enderdragon/growl'] },

  // Armor equip
  armor_leather: { phrases: ['item/armor/equip_leather'] },
  armor_chain: { phrases: ['item/armor/equip_chain'] },
  armor_iron: { phrases: ['item/armor/equip_iron'] },
  armor_gold: { phrases: ['item/armor/equip_gold'] },
  armor_diamond: { phrases: ['item/armor/equip_diamond'] },
  armor_netherite: { phrases: ['item/armor/equip_netherite'] },
  armor_generic: { phrases: ['item/armor/equip_generic'] },

  // Ambient atmosphere
  ambient_cave: { phrases: ['ambient/cave/cave'] },
  ambient_underwater: { phrases: ['ambient/underwater/additions/'] },
  ambient_nether: { phrases: ['ambient/nether/nether_wastes/mood', 'ambient/nether/soulsand_valley/whisper'] },
  campfire_crackle: { phrases: ['block/campfire/crackle'] },
  beehive_work: { phrases: ['block/beehive/work'] },

  // Mob Idle Calls
  mob_pig: { phrases: ['mob/pig/say'] },
  mob_sheep: { phrases: ['mob/sheep/say'] },
  mob_cow: { phrases: ['mob/cow/say'] },
  mob_mooshroom: { phrases: ['mob/cow/say'] },
  mob_chicken: { phrases: ['mob/chicken/say'] },
  mob_villager: { phrases: ['mob/villager/idle'] },
  mob_wolf: { phrases: ['mob/wolf/bark', 'mob/wolf/panting'] },
  mob_fox: { phrases: ['mob/fox/idle'] },
  mob_bee: { phrases: ['mob/bee/loop'] },
  mob_iron_golem: { phrases: ['mob/irongolem/walk'] },
  mob_zombie: { phrases: ['mob/zombie/say'] },
  mob_creeper: { phrases: ['mob/creeper/say'] },
  mob_skeleton: { phrases: ['mob/skeleton/say'] },
  mob_spider: { phrases: ['mob/spider/say'] },
  mob_enderman: { phrases: ['mob/endermen/idle'] },
  mob_slime: { phrases: ['mob/slime/small'] },
  mob_witch: { phrases: ['entity/witch/ambient'] },
  mob_piglin: { phrases: ['mob/piglin/idle'] },
  mob_blaze: { phrases: ['mob/blaze/breathe'] },
  mob_ghast: { phrases: ['mob/ghast/moan'] },
  mob_dragon: { phrases: ['mob/enderdragon/growl'] },
  mob_wither_skeleton: { phrases: ['mob/wither_skeleton/idle'] },
  mob_hoglin: { phrases: ['mob/hoglin/idle'] },
  mob_magma_cube: { phrases: ['mob/magmacube/small'] },
  mob_polar_bear: { phrases: ['mob/polarbear/idle'] },
  mob_rabbit: { phrases: ['mob/rabbit/idle'] },
  mob_horse: { phrases: ['mob/horse/idle', 'mob/horse/breathe'] },
  mob_panda: { phrases: ['mob/panda/idle'] },
  mob_turtle: { phrases: ['mob/turtle/idle'] },
  mob_cat: { phrases: ['mob/cat/meow', 'mob/cat/purr'] },
  mob_goat: { phrases: ['mob/goat/idle'] },

  // Mob Hurt Calls
  mob_hurt_pig: { phrases: ['mob/pig/say'] },
  mob_hurt_sheep: { phrases: ['mob/sheep/say'] },
  mob_hurt_cow: { phrases: ['mob/cow/hurt'] },
  mob_hurt_mooshroom: { phrases: ['mob/cow/hurt'] },
  mob_hurt_chicken: { phrases: ['mob/chicken/hurt'] },
  mob_hurt_villager: { phrases: ['mob/villager/hit'] },
  mob_hurt_wolf: { phrases: ['mob/wolf/hurt'] },
  mob_hurt_fox: { phrases: ['mob/fox/hurt'] },
  mob_hurt_bee: { phrases: ['mob/bee/hurt'] },
  mob_hurt_iron_golem: { phrases: ['mob/irongolem/hit'] },
  mob_hurt_zombie: { phrases: ['mob/zombie/hurt'] },
  mob_hurt_creeper: { phrases: ['mob/creeper/say'] },
  mob_hurt_skeleton: { phrases: ['mob/skeleton/hurt'] },
  mob_hurt_spider: { phrases: ['mob/spider/say'] },
  mob_hurt_enderman: { phrases: ['mob/endermen/hit'] },
  mob_hurt_slime: { phrases: ['mob/slime/big'] },
  mob_hurt_witch: { phrases: ['entity/witch/hurt'] },
  mob_hurt_piglin: { phrases: ['mob/piglin/hurt'] },
  mob_hurt_blaze: { phrases: ['mob/blaze/hit'] },
  mob_hurt_ghast: { phrases: ['mob/ghast/scream'] },
  mob_hurt_dragon: { phrases: ['mob/enderdragon/hit'] },
  mob_hurt_wither_skeleton: { phrases: ['mob/wither_skeleton/hurt'] },
  mob_hurt_hoglin: { phrases: ['mob/hoglin/hurt'] },
  mob_hurt_magma_cube: { phrases: ['mob/magmacube/big'] },
  mob_hurt_polar_bear: { phrases: ['mob/polarbear/hurt'] },
  mob_hurt_rabbit: { phrases: ['mob/rabbit/hurt'] },
  mob_hurt_horse: { phrases: ['mob/horse/hit'] },
  mob_hurt_panda: { phrases: ['mob/panda/hurt'] },
  mob_hurt_turtle: { phrases: ['mob/turtle/hurt'] },
  mob_hurt_cat: { phrases: ['mob/cat/hitt'] },
  mob_hurt_goat: { phrases: ['mob/goat/hurt'] },

  // Mob Death Calls
  mob_death_pig: { phrases: ['mob/pig/death'] },
  mob_death_sheep: { phrases: ['mob/sheep/say'] },
  mob_death_cow: { phrases: ['mob/cow/hurt'] },
  mob_death_mooshroom: { phrases: ['mob/cow/hurt'] },
  mob_death_chicken: { phrases: ['mob/chicken/hurt'] },
  mob_death_villager: { phrases: ['mob/villager/death'] },
  mob_death_wolf: { phrases: ['mob/wolf/death'] },
  mob_death_fox: { phrases: ['mob/fox/death'] },
  mob_death_bee: { phrases: ['mob/bee/death'] },
  mob_death_iron_golem: { phrases: ['mob/irongolem/death'] },
  mob_death_zombie: { phrases: ['mob/zombie/death'] },
  mob_death_creeper: { phrases: ['mob/creeper/death'] },
  mob_death_skeleton: { phrases: ['mob/skeleton/death'] },
  mob_death_spider: { phrases: ['mob/spider/death'] },
  mob_death_enderman: { phrases: ['mob/endermen/death'] },
  mob_death_slime: { phrases: ['mob/slime/big'] },
  mob_death_witch: { phrases: ['entity/witch/death'] },
  mob_death_piglin: { phrases: ['mob/piglin/death'] },
  mob_death_blaze: { phrases: ['mob/blaze/death'] },
  mob_death_ghast: { phrases: ['mob/ghast/death'] },
  mob_death_dragon: { phrases: ['mob/enderdragon/end'] },
  mob_death_wither_skeleton: { phrases: ['mob/wither_skeleton/death'] },
  mob_death_hoglin: { phrases: ['mob/hoglin/death'] },
  mob_death_magma_cube: { phrases: ['mob/magmacube/big'] },
  mob_death_polar_bear: { phrases: ['mob/polarbear/death'] },
  mob_death_rabbit: { phrases: ['mob/rabbit/death'] },
  mob_death_horse: { phrases: ['mob/horse/death'] },
  mob_death_panda: { phrases: ['mob/panda/death'] },
  mob_death_turtle: { phrases: ['mob/turtle/death'] },
  mob_death_cat: { phrases: ['mob/cat/hiss'] },
  mob_death_goat: { phrases: ['mob/goat/death'] },
};

const BLOCK_CUE_MAP: Record<number, { breakCue: string; placeCue?: string; stepCue: string }> = {
  [ItemId.AmethystBlock]: { breakCue: 'block_break_amethyst', placeCue: 'block_place_amethyst', stepCue: 'block_step_amethyst' },
  [ItemId.BuddingAmethyst]: { breakCue: 'block_break_amethyst', placeCue: 'block_place_amethyst', stepCue: 'block_step_amethyst' },
  [ItemId.AmethystCluster]: { breakCue: 'block_break_amethyst_cluster', placeCue: 'block_place_amethyst_cluster', stepCue: 'block_step_amethyst' },
  [ItemId.AncientDebris]: { breakCue: 'block_break_ancient_debris', stepCue: 'block_step_netherite' },
  [ItemId.Bamboo]: { breakCue: 'block_break_bamboo', placeCue: 'block_place_bamboo', stepCue: 'block_step_bamboo' },
  [ItemId.Basalt]: { breakCue: 'block_break_basalt', stepCue: 'block_step_basalt' },
  [ItemId.BoneBlock]: { breakCue: 'block_break_bone_block', stepCue: 'block_step_bone_block' },
  [ItemId.Calcite]: { breakCue: 'block_break_calcite', placeCue: 'block_place_calcite', stepCue: 'block_step_calcite' },
  [ItemId.Chain]: { breakCue: 'block_break_chain', stepCue: 'block_step_chain' },
  [ItemId.CopperOre]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperBlock]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.Deepslate]: { breakCue: 'block_break_deepslate', placeCue: 'block_place_deepslate', stepCue: 'block_step_deepslate' },
  [ItemId.DeepslateBricks]: { breakCue: 'block_break_deepslate', placeCue: 'block_place_deepslate_bricks', stepCue: 'block_step_deepslate_bricks' },
  [ItemId.DripstoneBlock]: { breakCue: 'block_break_dripstone', stepCue: 'block_step_dripstone' },
  [ItemId.PointedDripstone]: { breakCue: 'block_break_dripstone', stepCue: 'block_step_dripstone' },
  [ItemId.HoneyBlock]: { breakCue: 'block_break_honey', stepCue: 'block_step_honey' },
  [ItemId.Lantern]: { breakCue: 'block_break_lantern', placeCue: 'block_place_lantern', stepCue: 'block_step_chain' },
  [ItemId.SoulLantern]: { breakCue: 'block_break_lantern', placeCue: 'block_place_lantern', stepCue: 'block_step_chain' },
  [ItemId.Netherrack]: { breakCue: 'block_break_netherrack', stepCue: 'block_step_netherrack' },
  [ItemId.NetherBrick]: { breakCue: 'block_break_nether_bricks', stepCue: 'block_step_nether_bricks' },
  [ItemId.QuartzOre]: { breakCue: 'block_break_nether_ore', stepCue: 'block_step_netherrack' },
  [ItemId.NetheriteBlock]: { breakCue: 'block_break_netherite', stepCue: 'block_step_netherite' },
  [ItemId.NetherWartBlock]: { breakCue: 'block_break_netherwart', stepCue: 'block_step_nylium' },
  [ItemId.CrimsonNylium]: { breakCue: 'block_break_nylium', stepCue: 'block_step_nylium' },
  [ItemId.CrimsonStem]: { breakCue: 'block_break_stem', stepCue: 'block_step_stem' },
  [ItemId.PowderSnow]: { breakCue: 'block_break_powder_snow', stepCue: 'step_snow' },
  [ItemId.Sculk]: { breakCue: 'block_break_sculk', stepCue: 'block_step_sculk' },
  [ItemId.SculkSensor]: { breakCue: 'block_break_sculk', placeCue: 'block_place_sculk_sensor', stepCue: 'block_step_sculk' },
  [ItemId.Shroomlight]: { breakCue: 'block_break_shroomlight', stepCue: 'block_step_shroomlight' },
  [ItemId.SoulSand]: { breakCue: 'block_break_soul_sand', stepCue: 'block_step_soul_sand' },
  [ItemId.SweetBerryBush]: { breakCue: 'block_break_sweet_berry_bush', placeCue: 'block_place_sweet_berry_bush', stepCue: 'step_grass' },
  [ItemId.Tuff]: { breakCue: 'block_break_tuff', stepCue: 'block_step_tuff' },
  [ItemId.LilyPad]: { breakCue: 'break_leaves', placeCue: 'block_place_lily', stepCue: 'step_grass' },
  [ItemId.Wool]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolRed]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolBlue]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolYellow]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolGreen]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.CoralBlock]: { breakCue: 'break_coral', stepCue: 'step_coral' },
  [ItemId.Ladder]: { breakCue: 'break_wood', stepCue: 'step_ladder' },
  [ItemId.Gravel]: { breakCue: 'break_dirt', stepCue: 'step_gravel' },
};

const MAX_DECODED_CACHE = 180;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _volume = 1.0;

  private sfxPaths: string[] = [];
  private musicPaths: string[] = [];
  private recordPaths: string[] = [];
  private cueCache = new Map<string, string[]>();
  private bufferCache = new Map<string, AudioBuffer>();
  private loadingUrls = new Set<string>();
  private failedUrls = new Set<string>();

  private musicEl: HTMLAudioElement | null = null;
  private musicGapTimer: number | null = null;
  private lastMusicUrl = '';
  private playingRecord = false;
  private recordIdx = 0;
  private localLoaders = new Map<string, () => Promise<Uint8Array>>();
  private activeMusicBlobUrl: string | null = null;
  private musicContext: { dimension: string; screen: string; mode: string; underwater: boolean } = {
    dimension: 'overworld',
    screen: 'title',
    mode: 'survival',
    underwater: false,
  };
  private musicStarted = false;
  private manifestPromise: Promise<void> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      void this.reloadPack();
    }
  }

  get muted(): boolean {
    return this._muted;
  }
  set muted(val: boolean) {
    this._muted = val;
    this.syncMusicVolume();
  }

  get volume(): number {
    return this._volume;
  }
  set volume(val: number) {
    this._volume = val;
    this.syncMusicVolume();
  }

  get hasSfxPack(): boolean {
    return this.sfxPaths.length > 0;
  }
  get hasMusicPack(): boolean {
    return this.musicPaths.length > 0;
  }

  private revokeActiveMusicBlob() {
    if (this.activeMusicBlobUrl) {
      URL.revokeObjectURL(this.activeMusicBlobUrl);
      this.activeMusicBlobUrl = null;
    }
  }

  setLocalPack(sfx: string[], music: string[], loaders: Map<string, () => Promise<Uint8Array>>) {
    this.localLoaders = loaders;
    this.sfxPaths = [...sfx];
    this.recordPaths = music.filter((p) => p.toLowerCase().includes('/records/'));
    this.musicPaths = music.filter((p) => !p.toLowerCase().includes('/records/'));
    this.cueCache.clear();
    this.bufferCache.clear();
    this.failedUrls.clear();
    this.loadingUrls.clear();

    if (this.sfxPaths.length > 0) {
      this.warmCoreCues();
    }
    if (this.musicPaths.length > 0 && this.musicStarted && !this.playingRecord) {
      if (!this.musicEl || this.musicEl.paused) {
        this.playNextMusicTrack();
      }
    } else if (this.musicPaths.length === 0 && this.musicEl) {
      this.musicEl.pause();
      this.revokeActiveMusicBlob();
    }
  }

  async reloadPack(forceClearLocal = false): Promise<{ sfxCount: number; musicCount: number }> {
    const manifest = await fetchAudioManifest();
    if (manifest.sfx.length === 0 && manifest.music.length === 0 && !forceClearLocal && this.localLoaders.size > 0) {
      return {
        sfxCount: this.sfxPaths.length,
        musicCount: this.musicPaths.length + this.recordPaths.length,
      };
    }

    this.localLoaders.clear();
    this.revokeActiveMusicBlob();
    this.sfxPaths = manifest.sfx;
    this.recordPaths = manifest.music.filter((p) => p.toLowerCase().includes('/records/'));
    this.musicPaths = manifest.music.filter((p) => !p.toLowerCase().includes('/records/'));
    this.cueCache.clear();
    this.bufferCache.clear();
    this.failedUrls.clear();
    this.loadingUrls.clear();

    if (this.sfxPaths.length > 0) {
      this.warmCoreCues();
    }
    if (this.musicPaths.length > 0 && this.musicStarted && !this.playingRecord) {
      if (!this.musicEl || this.musicEl.paused) {
        this.playNextMusicTrack();
      }
    } else if (this.musicPaths.length === 0 && this.musicEl) {
      this.musicEl.pause();
    }
    return { sfxCount: this.sfxPaths.length, musicCount: manifest.music.length };
  }

  setMusicContext(dimension: string, screen: string, mode = 'survival', underwater = false) {
    this.musicContext = { dimension, screen, mode, underwater };
    this.syncMusicVolume();
  }

  private syncMusicVolume() {
    if (!this.musicEl) return;
    const base = this.playingRecord ? 0.58 : 0.36;
    this.musicEl.volume = this._muted ? 0 : Math.max(0, Math.min(1, this._volume * base));
  }

  unlock() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.musicStarted = true;
    if (!this.manifestPromise) {
      this.manifestPromise = this.reloadPack().then(() => undefined);
    }
    if (this.musicPaths.length > 0 && (!this.musicEl || this.musicEl.paused) && !this.playingRecord) {
      this.playNextMusicTrack();
    }
  }

  private pickMusicTrack(): string | null {
    if (this.musicPaths.length === 0) return null;
    const dim = this.musicContext.dimension.toLowerCase();
    let pool = this.musicPaths;

    if (dim === 'nether') {
      const themed = this.musicPaths.filter((p) => /\/nether\//i.test(p));
      if (themed.length > 0) pool = themed;
    } else if (dim === 'end') {
      const themed = this.musicPaths.filter((p) => /\/end\//i.test(p));
      if (themed.length > 0) pool = themed;
    } else if (this.musicContext.screen === 'title' || this.musicContext.screen === 'worlds' || this.musicContext.screen === 'create') {
      const themed = this.musicPaths.filter((p) => /\/menu\//i.test(p));
      if (themed.length > 0) pool = themed;
    } else if (this.musicContext.underwater) {
      const themed = this.musicPaths.filter((p) => /\/water\//i.test(p));
      if (themed.length > 0) pool = themed;
    } else if (this.musicContext.mode === 'creative') {
      const themed = this.musicPaths.filter((p) => /\/creative\//i.test(p) || /\/(calm|hal|piano)/i.test(p));
      if (themed.length > 0) pool = themed;
    } else {
      const themed = this.musicPaths.filter((p) => /\/game\/(calm|hal|piano|nuance)/i.test(p));
      if (themed.length > 0) pool = themed;
    }

    if (pool.length > 1) {
      const noRepeat = pool.filter((u) => u !== this.lastMusicUrl);
      if (noRepeat.length > 0) pool = noRepeat;
    }
    return pool[(Math.random() * pool.length) | 0] || null;
  }

  private ensureMusicElement() {
    if (!this.musicEl) {
      this.musicEl = new Audio();
      this.musicEl.preload = 'auto';
      this.musicEl.addEventListener('ended', () => {
        this.playingRecord = false;
        const delayMs = 6000 + Math.random() * 8000;
        this.musicGapTimer = window.setTimeout(() => {
          this.playNextMusicTrack();
        }, delayMs);
      });
      this.musicEl.addEventListener('error', () => {
        this.playingRecord = false;
        this.musicGapTimer = window.setTimeout(() => {
          this.playNextMusicTrack();
        }, 3000);
      });
    }
  }

  private async setMusicElementSourceAndPlay(virtualUrl: string) {
    this.ensureMusicElement();
    if (!this.musicEl) return;
    this.revokeActiveMusicBlob();

    const loader = this.localLoaders.get(virtualUrl);
    if (loader) {
      try {
        const bytes = await loader();
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        const blobUrl = URL.createObjectURL(new Blob([copy], { type: 'audio/ogg' }));
        this.activeMusicBlobUrl = blobUrl;
        if (!this.musicEl) return;
        this.musicEl.src = blobUrl;
        this.syncMusicVolume();
        this.musicEl.play().catch(() => {});
        return;
      } catch {
        // fallback to URL
      }
    }

    this.musicEl.src = virtualUrl;
    this.syncMusicVolume();
    this.musicEl.play().catch(() => {});
  }

  private playNextMusicTrack() {
    if (this.musicGapTimer !== null) {
      window.clearTimeout(this.musicGapTimer);
      this.musicGapTimer = null;
    }
    const nextUrl = this.pickMusicTrack();
    if (!nextUrl) return;
    this.lastMusicUrl = nextUrl;
    this.playingRecord = false;
    void this.setMusicElementSourceAndPlay(nextUrl);
  }

  playRecord(preferredDisc?: string): string {
    if (this.recordPaths.length === 0) {
      this.playEnchant();
      return 'Music Disc';
    }
    if (this.musicGapTimer !== null) {
      window.clearTimeout(this.musicGapTimer);
      this.musicGapTimer = null;
    }
    let url = '';
    if (preferredDisc) {
      const match = this.recordPaths.find((p) => p.toLowerCase().endsWith(`/${preferredDisc.toLowerCase()}.ogg`));
      if (match) url = match;
    }
    if (!url) {
      url = this.recordPaths[this.recordIdx % this.recordPaths.length];
      this.recordIdx = (this.recordIdx + 1) % this.recordPaths.length;
    }
    this.playingRecord = true;
    void this.setMusicElementSourceAndPlay(url);
    const base = url.split('/').pop()?.replace(/\.[^.]+$/, '') || 'disc';
    return base;
  }

  private findCueUrls(cueKey: string): string[] {
    if (this.sfxPaths.length === 0) return [];
    const cached = this.cueCache.get(cueKey);
    if (cached) return cached;

    const rule = CUE_RULES[cueKey];
    let matches: string[] = [];

    if (rule?.phrases) {
      for (const phrase of rule.phrases) {
        const found = this.sfxPaths.filter((p) => p.toLowerCase().includes(phrase));
        if (found.length > 0) {
          matches = found;
          break;
        }
      }
    }

    if (matches.length === 0 && rule?.allOf) {
      for (const tokens of rule.allOf) {
        const found = this.sfxPaths.filter((p) => {
          const low = p.toLowerCase();
          return tokens.every((t) => low.includes(t));
        });
        if (found.length > 0) {
          matches = found;
          break;
        }
      }
    }

    this.cueCache.set(cueKey, matches);
    return matches;
  }

  private warmCoreCues() {
    const core = ['click', 'break_stone', 'break_wood', 'break_dirt', 'step_grass', 'step_stone', 'pickup', 'hit', 'swing'];
    for (const cue of core) {
      const urls = this.findCueUrls(cue);
      if (urls.length > 0) this.prefetchBuffer(urls[0]);
    }
  }

  private prefetchBuffer(url: string) {
    if (!this.ctx || this.bufferCache.has(url) || this.loadingUrls.has(url) || this.failedUrls.has(url)) return;
    this.loadingUrls.add(url);

    const localLoader = this.localLoaders.get(url);
    const arrayBufferPromise: Promise<ArrayBuffer> = localLoader
      ? localLoader().then((u8) => {
          const copy = new Uint8Array(u8.byteLength);
          copy.set(u8);
          return copy.buffer;
        })
      : fetch(url).then((res) => {
          if (!res.ok) throw new Error('Audio fetch failed');
          return res.arrayBuffer();
        });

    arrayBufferPromise
      .then((arr) => {
        if (!this.ctx) throw new Error('No AudioContext');
        return this.ctx.decodeAudioData(arr);
      })
      .then((decoded) => {
        if (this.bufferCache.size >= MAX_DECODED_CACHE) {
          const oldest = this.bufferCache.keys().next().value;
          if (oldest) this.bufferCache.delete(oldest);
        }
        this.bufferCache.set(url, decoded);
      })
      .catch(() => {
        this.failedUrls.add(url);
      })
      .finally(() => {
        this.loadingUrls.delete(url);
      });
  }

  private playExactFile(relPath: string, gainMul = 0.72, rate = 1.0): boolean {
    if (this._muted || this._volume <= 0 || !this.ctx || this.sfxPaths.length === 0) return false;
    const url = this.sfxPaths.find((p) => p.toLowerCase().endsWith('/' + relPath.toLowerCase()));
    if (!url) return false;
    const buf = this.bufferCache.get(url);
    if (!buf) {
      this.prefetchBuffer(url);
      return false;
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const gain = this.ctx.createGain();
      gain.gain.value = Math.min(1.0, this._volume * gainMul);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  private playSampleCue(cueKey: string, gainMul = 0.7, jitterAmount = 0.08): boolean {
    if (this._muted || this._volume <= 0 || !this.ctx || this.sfxPaths.length === 0) return false;
    const candidates = this.findCueUrls(cueKey);
    if (candidates.length === 0) return false;

    const url = candidates[(Math.random() * candidates.length) | 0];
    const buf = this.bufferCache.get(url);
    if (!buf) {
      this.prefetchBuffer(url);
      return false;
    }

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      if (jitterAmount > 0) {
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * jitterAmount;
      }
      const gain = this.ctx.createGain();
      gain.gain.value = Math.min(1.0, this._volume * gainMul);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  private vol(base: number): number {
    return this._muted || this._volume <= 0 ? 0 : base * this._volume;
  }

  private playTone(freq: number, endFreq: number, dur: number, type: OscillatorType, baseVol: number) {
    const v = this.vol(baseVol);
    if (v <= 0 || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      gain.gain.setValueAtTime(v, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // ignore audio errors
    }
  }

  private playNoise(dur: number, filterFreq: number, q: number, baseVol: number) {
    const v = this.vol(baseVol);
    if (v <= 0 || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(v, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
    } catch {
      // ignore
    }
  }

  playClick() {
    if (this.playSampleCue('click', 0.55, 0.04)) return;
    this.playTone(540, 680, 0.055, 'triangle', 0.07);
  }

  playHover() {
    if (this.playSampleCue('hover', 0.25, 0.05)) return;
    this.playTone(420, 440, 0.025, 'sine', 0.02);
  }

  playImpact(mat: SoundMat, blockId?: number) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.stepCue : undefined;
    if (spec && this.playSampleCue(spec, 0.42, 0.1)) return;
    const cue = mat === 'stone' || mat === 'glass' ? 'step_stone' : mat === 'wood' ? 'step_wood' : 'step_grass';
    if (this.playSampleCue(cue, 0.42, 0.1)) return;
    const jitter = 0.9 + Math.random() * 0.2;
    if (mat === 'stone') {
      this.playTone(320 * jitter, 140, 0.055, 'triangle', 0.065);
      this.playNoise(0.05, 1600 * jitter, 2.0, 0.06);
    } else if (mat === 'wood') {
      this.playTone(180 * jitter, 95, 0.07, 'square', 0.045);
      this.playNoise(0.05, 700 * jitter, 1.4, 0.055);
    } else {
      this.playNoise(0.06, 850 * jitter, 1.1, 0.06);
    }
  }

  playBreak(mat: SoundMat, blockId?: number) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.breakCue : undefined;
    if (spec && this.playSampleCue(spec, 0.72, 0.08)) return;
    const cue = `break_${mat}`;
    if (this.playSampleCue(cue, 0.72, 0.08) || this.playSampleCue('break_dirt', 0.7, 0.08)) return;
    const jitter = 0.9 + Math.random() * 0.2;
    switch (mat) {
      case 'stone':
        this.playNoise(0.11, 900 * jitter, 1.8, 0.11);
        this.playTone(150 * jitter, 70, 0.1, 'triangle', 0.08);
        break;
      case 'wood':
        this.playTone(210 * jitter, 110, 0.11, 'square', 0.05);
        this.playNoise(0.08, 600 * jitter, 2, 0.07);
        break;
      case 'glass':
        this.playTone(1350 * jitter, 2100, 0.14, 'sine', 0.06);
        this.playNoise(0.12, 3400, 3, 0.08);
        break;
      case 'sand':
      case 'snow':
      case 'leaves':
        this.playNoise(0.12, 1600 * jitter, 0.9, 0.08);
        break;
      default:
        this.playNoise(0.1, 750 * jitter, 1.2, 0.09);
        this.playTone(130 * jitter, 75, 0.09, 'sine', 0.06);
    }
  }

  playPlace(mat: SoundMat, blockId?: number) {
    const entry = blockId !== undefined ? BLOCK_CUE_MAP[blockId] : undefined;
    const spec = entry?.placeCue || entry?.breakCue;
    if (spec && this.playSampleCue(spec, 0.65, 0.08)) return;
    const cue = mat === 'stone' || mat === 'glass' ? 'place_stone' : mat === 'wood' ? 'place_wood' : 'place_dirt';
    if (this.playSampleCue(cue, 0.65, 0.09)) return;
    const jitter = 0.92 + Math.random() * 0.16;
    if (mat === 'stone') this.playTone(220 * jitter, 140, 0.07, 'triangle', 0.07);
    else if (mat === 'wood') this.playTone(280 * jitter, 180, 0.08, 'square', 0.045);
    else this.playTone(190 * jitter, 130, 0.07, 'sine', 0.06);
  }

  playStep(mat: SoundMat, blockId?: number) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.stepCue : undefined;
    if (spec && this.playSampleCue(spec, 0.38, 0.12)) return;
    const cue = `step_${mat}`;
    if (this.playSampleCue(cue, 0.36, 0.12) || this.playSampleCue('step_grass', 0.32, 0.12)) return;
    const jitter = 0.88 + Math.random() * 0.24;
    if (mat === 'water') this.playNoise(0.12, 1100 * jitter, 1.1, 0.04);
    else if (mat === 'stone') this.playNoise(0.05, 1300 * jitter, 2.2, 0.03);
    else this.playNoise(0.06, 650 * jitter, 1.3, 0.025);
  }

  playJump() {
    if (this.playSampleCue('jump', 0.3, 0.08)) return;
    this.playTone(220, 380, 0.11, 'sine', 0.045);
  }

  playSplash(heavy = false) {
    if (heavy && this.playSampleCue('heavy_splash', 0.72, 0.06)) return;
    if (this.playSampleCue('splash', 0.65, 0.08)) return;
    this.playNoise(0.26, 850, 0.7, 0.12);
    this.playTone(280, 110, 0.18, 'sine', 0.05);
  }

  playWaterTransition(entering: boolean) {
    this.playSampleCue(entering ? 'water_enter' : 'water_exit', 0.55, 0.06);
  }

  playSwing() {
    if (this.playSampleCue('swing', 0.52, 0.08)) return;
    this.playNoise(0.08, 1800, 1.1, 0.035);
  }

  playHit() {
    if (this.playSampleCue('hit', 0.72, 0.08)) return;
    this.playTone(180, 75, 0.12, 'sawtooth', 0.08);
    this.playNoise(0.09, 900, 1.5, 0.08);
  }

  playPlayerHurt(cause: 'generic' | 'fire' | 'berry' | 'freeze' | 'drown' = 'generic') {
    if (cause === 'berry' && this.playSampleCue('hurt_berry', 0.78, 0.06)) return;
    if (cause === 'fire' && this.playSampleCue('hurt_fire', 0.78, 0.06)) return;
    if (cause === 'freeze' && this.playSampleCue('hurt_freeze', 0.78, 0.06)) return;
    if (cause === 'drown' && this.playSampleCue('hurt_drown', 0.78, 0.06)) return;
    if (this.playSampleCue('player_hurt', 0.78, 0.06)) return;
    this.playTone(140, 65, 0.22, 'sawtooth', 0.1);
  }

  playFall(dmg: number) {
    if (this.playSampleCue(dmg >= 4 ? 'fall_big' : 'fall_small', 0.7, 0.05)) return;
    this.playPlayerHurt();
  }

  playPickup(isXp = false) {
    if (this.playSampleCue(isXp ? 'xp_orb' : 'pickup', 0.52, 0.12)) return;
    this.playTone(620, 940, 0.08, 'sine', 0.045);
  }

  playCraft() {
    if (this.playSampleCue('craft', 0.65, 0.04)) return;
    this.playTone(440, 660, 0.09, 'triangle', 0.055);
    setTimeout(() => this.playTone(660, 880, 0.12, 'triangle', 0.055), 70);
  }

  playAnvil() {
    if (this.playSampleCue('anvil_use', 0.7, 0.04)) return;
    this.playCraft();
  }

  playEat(kind: 'food' | 'potion' | 'honey' = 'food') {
    if (kind === 'honey' && this.playSampleCue('drink_honey', 0.7, 0.06)) return;
    if (kind === 'potion' && this.playSampleCue('drink', 0.7, 0.06)) return;
    if (this.playSampleCue('eat', 0.65, 0.08)) return;
    this.playNoise(0.09, 950, 1.5, 0.06);
    setTimeout(() => this.playNoise(0.08, 1200, 1.5, 0.05), 90);
  }

  playBowShoot(kind: 'bow' | 'crossbow' | 'trident' = 'bow') {
    const cue = kind === 'crossbow' ? 'crossbow_shoot' : kind === 'trident' ? 'trident_throw' : 'bow_shoot';
    if (this.playSampleCue(cue, 0.72, 0.07)) return;
    this.playTone(420, 180, 0.14, 'triangle', 0.06);
    this.playNoise(0.08, 2200, 1.4, 0.05);
  }

  playArrowHit(trident = false) {
    this.playSampleCue(trident ? 'trident_hit' : 'bow_hit', 0.65, 0.08);
  }

  playIgnite() {
    if (this.playSampleCue('ignite', 0.7, 0.06)) return;
    this.playFuse();
  }

  playFuse() {
    if (this.playSampleCue('fuse', 0.65, 0.05)) return;
    this.playNoise(0.35, 3200, 2.2, 0.07);
  }

  playExplosion() {
    if (this.playSampleCue('explosion', 0.85, 0.08)) return;
    this.playNoise(0.55, 180, 0.7, 0.18);
    this.playTone(110, 34, 0.45, 'sawtooth', 0.14);
  }

  playPortal(endPortal = false) {
    if (endPortal && this.playSampleCue('end_portal', 0.75, 0.02)) return;
    if (this.playSampleCue('portal', 0.7, 0.05)) return;
    this.playTone(190, 520, 0.45, 'sine', 0.07);
    setTimeout(() => this.playTone(280, 680, 0.4, 'triangle', 0.05), 90);
  }

  playEyePlace() {
    if (this.playSampleCue('eye_place', 0.75, 0.04)) return;
    this.playEnchant();
  }

  playTeleport() {
    if (this.playSampleCue('teleport', 0.7, 0.06)) return;
    this.playTone(540, 260, 0.18, 'sine', 0.07);
  }

  playEnchant() {
    if (this.playSampleCue('enchant', 0.7, 0.04)) return;
    this.playTone(520, 1040, 0.22, 'sine', 0.06);
    setTimeout(() => this.playTone(780, 1320, 0.24, 'triangle', 0.05), 80);
  }

  playDoor(kind: 'door' | 'trapdoor' | 'iron_door' | 'iron_trapdoor' | 'fence_gate' | 'chest' | 'barrel' | 'shulker' | 'enderchest' = 'door', opening = true) {
    const map: Record<string, string> = {
      door: opening ? 'door_open' : 'door_close',
      trapdoor: opening ? 'trapdoor_open' : 'trapdoor_close',
      iron_door: opening ? 'iron_door_open' : 'iron_door_close',
      iron_trapdoor: opening ? 'iron_trapdoor_open' : 'iron_trapdoor_close',
      fence_gate: opening ? 'fence_gate_open' : 'fence_gate_close',
      chest: opening ? 'chest_open' : 'chest_close',
      barrel: opening ? 'barrel_open' : 'barrel_close',
      shulker: 'shulker_open',
      enderchest: 'enderchest_open',
    };
    if (this.playSampleCue(map[kind] || 'door_open', 0.65, 0.06)) return;
    this.playTone(165, 110, 0.12, 'square', 0.04);
  }

  playDragonRoar() {
    if (this.playSampleCue('dragon_roar', 0.85, 0.05)) return;
    this.playTone(95, 42, 0.7, 'sawtooth', 0.14);
    this.playNoise(0.6, 280, 0.9, 0.1);
  }

  playBell() {
    if (this.playSampleCue('bell', 0.82, 0.03)) return;
    this.playTone(880, 876, 0.65, 'sine', 0.085);
    setTimeout(() => this.playTone(1320, 1315, 0.5, 'triangle', 0.055), 15);
  }

  playNote(pitchStep: number, instrumentIdx = 0) {
    const file = NOTE_INSTRUMENT_FILES[instrumentIdx % NOTE_INSTRUMENT_FILES.length];
    const rate = Math.pow(2, ((pitchStep % 16) - 6) / 12);
    if (this.playExactFile(file, 0.75, rate)) return;
    const freq = 220 * Math.pow(2, (pitchStep % 16) / 12);
    this.playTone(freq, freq, 0.35, 'triangle', 0.075);
  }

  playTotem() {
    if (this.playSampleCue('totem', 0.85, 0.02)) return;
    this.playTone(523.25, 659.25, 0.3, 'triangle', 0.08);
    setTimeout(() => this.playTone(659.25, 783.99, 0.35, 'sine', 0.08), 85);
    setTimeout(() => this.playTone(1046.5, 1046.5, 0.45, 'triangle', 0.075), 170);
  }

  playShieldBlock() {
    if (this.playSampleCue('shield_block', 0.72, 0.06)) return;
    this.playImpact('stone');
  }

  playHoeTill() {
    if (this.playSampleCue('hoe_till', 0.65, 0.08)) return;
    this.playPlace('dirt');
  }

  playPlant() {
    if (this.playSampleCue('plant_crop', 0.62, 0.08)) return;
    this.playPlace('grass');
  }

  playBoneMeal() {
    if (this.playSampleCue('bonemeal', 0.68, 0.06)) return;
    this.playPickup();
  }

  playBerryPick() {
    if (this.playSampleCue('berry_pick', 0.68, 0.06)) return;
    this.playPickup();
  }

  playShear(beehive = false) {
    if (this.playSampleCue(beehive ? 'shear_beehive' : 'shear_sheep', 0.68, 0.06)) return;
    this.playClick();
  }

  playMilk() {
    if (this.playSampleCue('milk_cow', 0.68, 0.06)) return;
    this.playSplash();
  }

  playSpyglass() {
    if (this.playSampleCue('spyglass_use', 0.68, 0.03)) return;
    this.playClick();
  }

  playBucket(fill: boolean, lava = false) {
    const cue = lava ? (fill ? 'bucket_fill_lava' : 'bucket_empty_lava') : fill ? 'bucket_fill' : 'bucket_empty';
    if (this.playSampleCue(cue, 0.68, 0.06)) return;
    this.playSplash();
  }

  playArmorEquip(itemId: ItemId) {
    let cue = 'armor_generic';
    if (itemId >= ItemId.LeatherHelmet && itemId <= ItemId.LeatherBoots) cue = 'armor_leather';
    else if (itemId >= ItemId.IronHelmet && itemId <= ItemId.IronBoots) cue = 'armor_iron';
    else if (itemId >= ItemId.GoldHelmet && itemId <= ItemId.GoldBoots) cue = 'armor_gold';
    else if (itemId >= ItemId.DiamondHelmet && itemId <= ItemId.DiamondBoots) cue = 'armor_diamond';
    else if (itemId >= ItemId.NetheriteHelmet && itemId <= ItemId.NetheriteBoots) cue = 'armor_netherite';
    else if (itemId >= ItemId.ChainHelmet && itemId <= ItemId.ChainBoots) cue = 'armor_chain';
    if (this.playSampleCue(cue, 0.68, 0.05)) return;
    this.playCraft();
  }

  playFireworkLaunch() {
    if (this.playSampleCue('firework_launch', 0.72, 0.06)) return;
    this.playBowShoot();
  }

  playFireworkBlast() {
    if (this.playSampleCue('firework_blast', 0.78, 0.08)) return;
    this.playExplosion();
  }

  playFireworkTwinkle() {
    this.playSampleCue('firework_twinkle', 0.65, 0.08);
  }

  playSculkClick() {
    this.playSampleCue('sculk_click', 0.55, 0.08);
  }

  playBeaconActivate() {
    if (this.playSampleCue('beacon_activate', 0.8, 0.02)) return;
    this.playEnchant();
  }

  playComposter(ready = false) {
    if (this.playSampleCue(ready ? 'composter_ready' : 'composter_fill', 0.65, 0.06)) return;
    this.playPlace('wood');
  }

  playStationSound(station: 'grindstone' | 'smithing' | 'furnace' | 'blast' | 'smoker' | 'brewing' | 'respawn_charge' | 'respawn_set' | 'piston_out' | 'piston_in') {
    const map: Record<string, string> = {
      grindstone: 'grindstone',
      smithing: 'smithing_table',
      furnace: 'furnace_crackle',
      blast: 'blastfurnace_crackle',
      smoker: 'smoker_crackle',
      brewing: 'brewing',
      respawn_charge: 'respawn_charge',
      respawn_set: 'respawn_set',
      piston_out: 'piston_out',
      piston_in: 'piston_in',
    };
    if (this.playSampleCue(map[station], 0.65, 0.06)) return;
    this.playCraft();
  }

  playAmbience(kind: 'cave' | 'underwater' | 'nether' | 'campfire' | 'beehive') {
    const map: Record<string, string> = {
      cave: 'ambient_cave',
      underwater: 'ambient_underwater',
      nether: 'ambient_nether',
      campfire: 'campfire_crackle',
      beehive: 'beehive_work',
    };
    this.playSampleCue(map[kind], kind === 'campfire' ? 0.35 : 0.42, 0.04);
  }

  playMobCall(type: string) {
    if (this.playSampleCue(`mob_${type}`, 0.55, 0.1)) return;
    if (type === 'pig' || type === 'piglin' || type === 'hoglin') this.playTone(260, 320, 0.12, 'sawtooth', 0.025);
    else if (type === 'sheep' || type === 'goat') this.playTone(390, 340, 0.22, 'triangle', 0.03);
    else if (type === 'chicken') this.playTone(780, 960, 0.07, 'square', 0.02);
    else if (type === 'zombie') this.playTone(115, 78, 0.35, 'sawtooth', 0.04);
    else if (type === 'villager') this.playTone(240, 210, 0.18, 'triangle', 0.035);
    else if (type === 'witch') this.playTone(310, 480, 0.22, 'triangle', 0.035);
    else if (type === 'wolf' || type === 'fox') this.playTone(420, 620, 0.14, 'sawtooth', 0.03);
    else if (type === 'bee') this.playTone(190, 205, 0.18, 'sawtooth', 0.022);
    else if (type === 'iron_golem') this.playTone(92, 68, 0.28, 'triangle', 0.05);
    else if (type === 'blaze') this.playNoise(0.2, 1900, 1.8, 0.045);
    else if (type === 'ghast') this.playTone(680, 320, 0.45, 'sine', 0.05);
    else if (type === 'warden') this.playTone(72, 46, 0.55, 'sawtooth', 0.08);
    else if (type === 'wither') this.playTone(120, 62, 0.5, 'sawtooth', 0.08);
    else if (type === 'breeze') this.playNoise(0.22, 1250, 1.4, 0.055);
    else if (type === 'shulker') this.playTone(460, 580, 0.16, 'triangle', 0.04);
    else if (type === 'pillager') this.playTone(185, 145, 0.22, 'sawtooth', 0.04);
    else if (type === 'armadillo') this.playTone(540, 640, 0.1, 'sine', 0.025);
    else if (type === 'frog') this.playTone(180, 260, 0.14, 'triangle', 0.04);
    else if (type === 'guardian' || type === 'drowned') this.playTone(320, 180, 0.28, 'sine', 0.045);
  }

  playMaceSmash() {
    this.playExplosion();
    this.playTone(160, 48, 0.38, 'sawtooth', 0.16);
  }

  playWindBurst() {
    this.playNoise(0.22, 1400, 0.9, 0.12);
    this.playTone(520, 240, 0.18, 'sine', 0.07);
  }

  playWardenSonicBoom() {
    this.playTone(420, 65, 0.65, 'sawtooth', 0.16);
    this.playNoise(0.4, 900, 0.8, 0.14);
  }

  playMobHurt(type: string) {
    if (this.playSampleCue(`mob_hurt_${type}`, 0.62, 0.1)) return;
    this.playHit();
  }

  playMobDeath(type: string) {
    if (this.playSampleCue(`mob_death_${type}`, 0.68, 0.08)) return;
    this.playMobHurt(type);
  }
}

export const sound = new SoundEngine();
