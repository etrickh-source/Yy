import { ItemId, SoundMat } from './types';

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
  break_grass: { phrases: ['dig/grass'] },
  break_stone: { phrases: ['dig/stone'] },
  break_wood: { phrases: ['dig/wood'] },
  break_glass: { phrases: ['random/glass'] },
  break_sand: { phrases: ['dig/sand'] },
  break_snow: { phrases: ['dig/snow'] },
  break_leaves: { phrases: ['dig/grass'] },
  break_dirt: { phrases: ['dig/gravel', 'dig/grass'] },
  break_cloth: { phrases: ['dig/cloth'] },
  break_coral: { phrases: ['dig/coral'] },
  break_water: { phrases: ['liquid/splash'] },

  // Specific block breaks
  block_break_amethyst: { phrases: ['block/amethyst/break'] },
  block_break_amethyst_cluster: { phrases: ['block/amethyst_cluster/break'] },
  block_break_ancient_debris: { phrases: ['block/ancient_debris/break'] },
  block_break_azalea_leaves: { phrases: ['block/azalea_leaves/break'] },
  block_break_bamboo: { phrases: ['block/bamboo/sapling_hit', 'dig/wood'] },
  block_break_basalt: { phrases: ['block/basalt/break'] },
  block_break_bone_block: { phrases: ['block/bone_block/break'] },
  block_break_calcite: { phrases: ['block/calcite/break'] },
  block_break_candle: { phrases: ['block/candle/break'] },
  block_break_chain: { phrases: ['block/chain/break'] },
  block_break_copper: { phrases: ['block/copper/break'] },
  block_break_deepslate: { phrases: ['block/deepslate/break'] },
  block_break_dripstone: { phrases: ['block/dripstone/break'] },
  block_break_honey: { phrases: ['block/honeyblock/break'] },
  block_break_lantern: { phrases: ['block/lantern/break'] },
  block_break_moss: { phrases: ['block/moss/break'] },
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
  place_grass: { phrases: ['dig/grass'] },
  place_stone: { phrases: ['dig/stone'] },
  place_wood: { phrases: ['dig/wood'] },
  place_sand: { phrases: ['dig/sand'] },
  place_snow: { phrases: ['dig/snow'] },
  place_leaves: { phrases: ['dig/grass'] },
  place_glass: { phrases: ['dig/stone'] },
  place_dirt: { phrases: ['dig/gravel', 'dig/grass'] },
  place_water: { phrases: ['liquid/splash'] },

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
  step_glass: { phrases: ['step/stone'] },
  step_wood: { phrases: ['step/wood'] },
  step_sand: { phrases: ['step/sand'] },
  step_snow: { phrases: ['step/snow'] },
  step_grass: { phrases: ['step/grass'] },
  step_leaves: { phrases: ['step/grass'] },
  step_dirt: { phrases: ['step/gravel', 'step/grass'] },
  step_gravel: { phrases: ['step/gravel'] },
  step_cloth: { phrases: ['step/cloth'] },
  step_coral: { phrases: ['step/coral'] },
  step_ladder: { phrases: ['step/ladder'] },

  // Specific block steps
  block_step_amethyst: { phrases: ['block/amethyst/step'] },
  block_step_azalea_leaves: { phrases: ['block/azalea_leaves/step'] },
  block_step_bamboo: { phrases: ['block/bamboo/step'] },
  block_step_basalt: { phrases: ['block/basalt/step'] },
  block_step_bone_block: { phrases: ['block/bone_block/step'] },
  block_step_calcite: { phrases: ['block/calcite/step'] },
  block_step_candle: { phrases: ['block/candle/step'] },
  block_step_chain: { phrases: ['block/chain/step'] },
  block_step_copper: { phrases: ['block/copper/step'] },
  block_step_deepslate: { phrases: ['block/deepslate/step'] },
  block_step_deepslate_bricks: { phrases: ['block/deepslate_bricks/step'] },
  block_step_dripstone: { phrases: ['block/dripstone/step'] },
  block_step_honey: { phrases: ['block/honeyblock/step', 'block/honeyblock/slide'] },
  block_step_moss: { phrases: ['block/moss/step'] },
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
  mace_smash: { phrases: ['random/anvil_land.ogg', 'random/explode'] },
  wind_burst: { phrases: ['ambient/nether/soulsand_valley/wind', 'fireworks/blast', 'entity/player/attack/sweep'] },
  warden_sonic_boom: { phrases: ['mob/ravager/roar', 'mob/endermen/scream', 'random/explode'] },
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
  milk_cow: { phrases: ['mob/mooshroom/milk', 'entity/cow/milk'] },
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

  // Mob Idle Calls (all 91 MobTypes)
  mob_allay: { phrases: ['block/amethyst/shimmer.ogg', 'mob/bat/idle'] },
  mob_armadillo: { phrases: ['mob/turtle/idle'] },
  mob_axolotl: { phrases: ['mob/axolotl/idle'] },
  mob_bat: { phrases: ['mob/bat/idle'] },
  mob_bee: { phrases: ['mob/bee/loop'] },
  mob_blaze: { phrases: ['mob/blaze/breathe'] },
  mob_bogged: { phrases: ['mob/stray/idle'] },
  mob_breeze: { phrases: ['ambient/nether/soulsand_valley/wind', 'entity/player/attack/sweep'] },
  mob_camel: { phrases: ['mob/horse/breathe', 'mob/horse/idle'] },
  mob_camel_husk: { phrases: ['mob/husk/idle'] },
  mob_cat: { phrases: ['mob/cat/meow', 'mob/cat/purr'] },
  mob_cave_spider: { phrases: ['mob/spider/say'] },
  mob_chicken: { phrases: ['mob/chicken/say'] },
  mob_cod: { phrases: ['entity/fish/swim'] },
  mob_copper_golem: { phrases: ['block/copper/step'] },
  mob_cow: { phrases: ['mob/cow/say'] },
  mob_creaking: { phrases: ['ambient/nether/warped_forest/creak'] },
  mob_creeper: { phrases: ['mob/creeper/say'] },
  mob_dolphin: { phrases: ['mob/dolphin/idle'] },
  mob_donkey: { phrases: ['mob/horse/donkey/idle'] },
  mob_dragon: { phrases: ['mob/enderdragon/growl'] },
  mob_drowned: { phrases: ['mob/drowned/idle'] },
  mob_elder_guardian: { phrases: ['mob/guardian/elder_idle'] },
  mob_enderman: { phrases: ['mob/endermen/idle'] },
  mob_endermite: { phrases: ['mob/silverfish/say'] },
  mob_evoker: { phrases: ['mob/evocation_illager/idle'] },
  mob_fox: { phrases: ['mob/fox/idle'] },
  mob_frog: { phrases: ['mob/turtle/baby/shamble', 'mob/slime/small'] },
  mob_ghast: { phrases: ['mob/ghast/moan'] },
  mob_ghastling: { phrases: ['mob/ghast/affectionate_scream.ogg', 'mob/ghast/moan'] },
  mob_giant: { phrases: ['mob/zombie/say'] },
  mob_glow_squid: { phrases: ['entity/glow_squid/ambient'] },
  mob_goat: { phrases: ['mob/goat/idle'] },
  mob_guardian: { phrases: ['entity/guardian/ambient', 'mob/guardian/land_idle'] },
  mob_happy_ghast: { phrases: ['mob/ghast/affectionate_scream.ogg', 'mob/ghast/moan'] },
  mob_hoglin: { phrases: ['mob/hoglin/idle'] },
  mob_horse: { phrases: ['mob/horse/idle', 'mob/horse/breathe'] },
  mob_husk: { phrases: ['mob/husk/idle'] },
  mob_illusioner: { phrases: ['mob/illusion_illager/idle'] },
  mob_iron_golem: { phrases: ['mob/irongolem/walk'] },
  mob_killer_bunny: { phrases: ['entity/rabbit/attack', 'mob/rabbit/idle'] },
  mob_llama: { phrases: ['mob/llama/idle'] },
  mob_magma_cube: { phrases: ['mob/magmacube/small'] },
  mob_mooshroom: { phrases: ['mob/cow/say'] },
  mob_mule: { phrases: ['mob/horse/donkey/idle'] },
  mob_nautilus: { phrases: ['ambient/underwater/additions/bubbles'] },
  mob_ocelot: { phrases: ['mob/cat/ocelot/idle'] },
  mob_panda: { phrases: ['mob/panda/idle'] },
  mob_parched: { phrases: ['mob/skeleton/say'] },
  mob_parrot: { phrases: ['mob/parrot/idle'] },
  mob_phantom: { phrases: ['mob/phantom/idle'] },
  mob_pig: { phrases: ['mob/pig/say'] },
  mob_piglin: { phrases: ['mob/piglin/idle'] },
  mob_piglin_brute: { phrases: ['mob/piglin_brute/idle'] },
  mob_pillager: { phrases: ['mob/pillager/idle'] },
  mob_polar_bear: { phrases: ['mob/polarbear/idle'] },
  mob_pufferfish: { phrases: ['entity/pufferfish/blow_up'] },
  mob_rabbit: { phrases: ['mob/rabbit/idle'] },
  mob_ravager: { phrases: ['mob/ravager/idle'] },
  mob_salmon: { phrases: ['entity/fish/swim'] },
  mob_sheep: { phrases: ['mob/sheep/say'] },
  mob_shulker: { phrases: ['entity/shulker/ambient'] },
  mob_silverfish: { phrases: ['mob/silverfish/say'] },
  mob_skeleton: { phrases: ['mob/skeleton/say'] },
  mob_skeleton_horse: { phrases: ['mob/horse/skeleton/idle'] },
  mob_slime: { phrases: ['mob/slime/small'] },
  mob_sniffer: { phrases: ['mob/panda/nosebreath'] },
  mob_snow_golem: { phrases: ['step/snow'] },
  mob_spider: { phrases: ['mob/spider/say'] },
  mob_squid: { phrases: ['entity/squid/ambient'] },
  mob_stray: { phrases: ['mob/stray/idle'] },
  mob_strider: { phrases: ['mob/strider/idle'] },
  mob_tadpole: { phrases: ['entity/fish/swim'] },
  mob_trader_llama: { phrases: ['mob/llama/idle'] },
  mob_tropical_fish: { phrases: ['entity/fish/swim'] },
  mob_turtle: { phrases: ['mob/turtle/idle'] },
  mob_vex: { phrases: ['mob/vex/idle'] },
  mob_villager: { phrases: ['mob/villager/idle'] },
  mob_vindicator: { phrases: ['mob/vindication_illager/idle'] },
  mob_wandering_trader: { phrases: ['mob/wandering_trader/idle'] },
  mob_warden: { phrases: ['mob/ravager/roar', 'ambient/nether/warped_forest/mood'] },
  mob_witch: { phrases: ['entity/witch/ambient'] },
  mob_wither: { phrases: ['mob/wither/idle'] },
  mob_wither_skeleton: { phrases: ['mob/wither_skeleton/idle'] },
  mob_wolf: { phrases: ['mob/wolf/bark', 'mob/wolf/panting'] },
  mob_zoglin: { phrases: ['mob/zoglin/idle'] },
  mob_zombie: { phrases: ['mob/zombie/say'] },
  mob_zombie_horse: { phrases: ['mob/horse/zombie/idle'] },
  mob_zombie_nautilus: { phrases: ['mob/drowned/water/idle'] },
  mob_zombie_villager: { phrases: ['mob/zombie_villager/say'] },
  mob_zombified_piglin: { phrases: ['mob/zombified_piglin/zpig'] },

  // Mob Hurt Calls (all 91 MobTypes)
  mob_hurt_allay: { phrases: ['mob/bat/hurt'] },
  mob_hurt_armadillo: { phrases: ['mob/turtle/hurt'] },
  mob_hurt_axolotl: { phrases: ['mob/axolotl/hurt'] },
  mob_hurt_bat: { phrases: ['mob/bat/hurt'] },
  mob_hurt_bee: { phrases: ['mob/bee/hurt'] },
  mob_hurt_blaze: { phrases: ['mob/blaze/hit'] },
  mob_hurt_bogged: { phrases: ['mob/stray/hurt'] },
  mob_hurt_breeze: { phrases: ['entity/player/attack/sweep'] },
  mob_hurt_camel: { phrases: ['mob/horse/hit'] },
  mob_hurt_camel_husk: { phrases: ['mob/husk/hurt'] },
  mob_hurt_cat: { phrases: ['mob/cat/hitt'] },
  mob_hurt_cave_spider: { phrases: ['mob/spider/say'] },
  mob_hurt_chicken: { phrases: ['mob/chicken/hurt'] },
  mob_hurt_cod: { phrases: ['entity/fish/hurt'] },
  mob_hurt_copper_golem: { phrases: ['block/copper/break'] },
  mob_hurt_cow: { phrases: ['mob/cow/hurt'] },
  mob_hurt_creaking: { phrases: ['dig/wood'] },
  mob_hurt_creeper: { phrases: ['mob/creeper/say'] },
  mob_hurt_dolphin: { phrases: ['mob/dolphin/hurt'] },
  mob_hurt_donkey: { phrases: ['mob/horse/donkey/hit'] },
  mob_hurt_dragon: { phrases: ['mob/enderdragon/hit'] },
  mob_hurt_drowned: { phrases: ['mob/drowned/hurt'] },
  mob_hurt_elder_guardian: { phrases: ['mob/guardian/elder_hit'] },
  mob_hurt_enderman: { phrases: ['mob/endermen/hit'] },
  mob_hurt_endermite: { phrases: ['mob/silverfish/hit'] },
  mob_hurt_evoker: { phrases: ['mob/evocation_illager/hurt'] },
  mob_hurt_fox: { phrases: ['mob/fox/hurt'] },
  mob_hurt_frog: { phrases: ['mob/axolotl/hurt'] },
  mob_hurt_ghast: { phrases: ['mob/ghast/scream'] },
  mob_hurt_ghastling: { phrases: ['mob/ghast/moan'] },
  mob_hurt_giant: { phrases: ['mob/zombie/hurt'] },
  mob_hurt_glow_squid: { phrases: ['entity/glow_squid/hurt'] },
  mob_hurt_goat: { phrases: ['mob/goat/hurt'] },
  mob_hurt_guardian: { phrases: ['mob/guardian/guardian_hit'] },
  mob_hurt_happy_ghast: { phrases: ['mob/ghast/moan'] },
  mob_hurt_hoglin: { phrases: ['mob/hoglin/hurt'] },
  mob_hurt_horse: { phrases: ['mob/horse/hit'] },
  mob_hurt_husk: { phrases: ['mob/husk/hurt'] },
  mob_hurt_illusioner: { phrases: ['mob/illusion_illager/hurt'] },
  mob_hurt_iron_golem: { phrases: ['mob/irongolem/hit'] },
  mob_hurt_killer_bunny: { phrases: ['mob/rabbit/hurt'] },
  mob_hurt_llama: { phrases: ['mob/llama/hurt'] },
  mob_hurt_magma_cube: { phrases: ['mob/magmacube/big'] },
  mob_hurt_mooshroom: { phrases: ['mob/cow/hurt'] },
  mob_hurt_mule: { phrases: ['mob/horse/donkey/hit'] },
  mob_hurt_nautilus: { phrases: ['entity/squid/hurt'] },
  mob_hurt_ocelot: { phrases: ['mob/cat/hitt'] },
  mob_hurt_panda: { phrases: ['mob/panda/hurt'] },
  mob_hurt_parched: { phrases: ['mob/skeleton/hurt'] },
  mob_hurt_parrot: { phrases: ['mob/parrot/hurt'] },
  mob_hurt_phantom: { phrases: ['mob/phantom/hurt'] },
  mob_hurt_pig: { phrases: ['mob/pig/say'] },
  mob_hurt_piglin: { phrases: ['mob/piglin/hurt'] },
  mob_hurt_piglin_brute: { phrases: ['mob/piglin_brute/hurt'] },
  mob_hurt_pillager: { phrases: ['mob/pillager/hurt'] },
  mob_hurt_polar_bear: { phrases: ['mob/polarbear/hurt'] },
  mob_hurt_pufferfish: { phrases: ['entity/pufferfish/hurt'] },
  mob_hurt_rabbit: { phrases: ['mob/rabbit/hurt'] },
  mob_hurt_ravager: { phrases: ['mob/ravager/hurt'] },
  mob_hurt_salmon: { phrases: ['entity/fish/hurt'] },
  mob_hurt_sheep: { phrases: ['mob/sheep/say'] },
  mob_hurt_shulker: { phrases: ['entity/shulker/hurt'] },
  mob_hurt_silverfish: { phrases: ['mob/silverfish/hit'] },
  mob_hurt_skeleton: { phrases: ['mob/skeleton/hurt'] },
  mob_hurt_skeleton_horse: { phrases: ['mob/horse/skeleton/hit'] },
  mob_hurt_slime: { phrases: ['mob/slime/big'] },
  mob_hurt_sniffer: { phrases: ['mob/panda/hurt'] },
  mob_hurt_snow_golem: { phrases: ['entity/snowman/hurt'] },
  mob_hurt_spider: { phrases: ['mob/spider/say'] },
  mob_hurt_squid: { phrases: ['entity/squid/hurt'] },
  mob_hurt_stray: { phrases: ['mob/stray/hurt'] },
  mob_hurt_strider: { phrases: ['mob/strider/hurt'] },
  mob_hurt_tadpole: { phrases: ['entity/fish/hurt'] },
  mob_hurt_trader_llama: { phrases: ['mob/llama/hurt'] },
  mob_hurt_tropical_fish: { phrases: ['entity/fish/hurt'] },
  mob_hurt_turtle: { phrases: ['mob/turtle/hurt'] },
  mob_hurt_vex: { phrases: ['mob/vex/hurt'] },
  mob_hurt_villager: { phrases: ['mob/villager/hit'] },
  mob_hurt_vindicator: { phrases: ['mob/vindication_illager/hurt'] },
  mob_hurt_wandering_trader: { phrases: ['mob/wandering_trader/hurt'] },
  mob_hurt_warden: { phrases: ['mob/ravager/hurt'] },
  mob_hurt_witch: { phrases: ['entity/witch/hurt'] },
  mob_hurt_wither: { phrases: ['mob/wither/hurt'] },
  mob_hurt_wither_skeleton: { phrases: ['mob/wither_skeleton/hurt'] },
  mob_hurt_wolf: { phrases: ['mob/wolf/hurt'] },
  mob_hurt_zoglin: { phrases: ['mob/zoglin/hurt'] },
  mob_hurt_zombie: { phrases: ['mob/zombie/hurt'] },
  mob_hurt_zombie_horse: { phrases: ['mob/horse/zombie/hit'] },
  mob_hurt_zombie_nautilus: { phrases: ['mob/drowned/water/hurt'] },
  mob_hurt_zombie_villager: { phrases: ['mob/zombie_villager/hurt'] },
  mob_hurt_zombified_piglin: { phrases: ['mob/zombified_piglin/zpighurt'] },

  // Mob Death Calls (all 91 MobTypes)
  mob_death_allay: { phrases: ['mob/bat/death'] },
  mob_death_armadillo: { phrases: ['mob/turtle/death'] },
  mob_death_axolotl: { phrases: ['mob/axolotl/death'] },
  mob_death_bat: { phrases: ['mob/bat/death'] },
  mob_death_bee: { phrases: ['mob/bee/death'] },
  mob_death_blaze: { phrases: ['mob/blaze/death'] },
  mob_death_bogged: { phrases: ['mob/stray/death'] },
  mob_death_breeze: { phrases: ['fireworks/blast'] },
  mob_death_camel: { phrases: ['mob/horse/death'] },
  mob_death_camel_husk: { phrases: ['mob/husk/death'] },
  mob_death_cat: { phrases: ['mob/cat/hiss'] },
  mob_death_cave_spider: { phrases: ['mob/spider/death'] },
  mob_death_chicken: { phrases: ['mob/chicken/hurt'] },
  mob_death_cod: { phrases: ['entity/fish/flop'] },
  mob_death_copper_golem: { phrases: ['mob/irongolem/death'] },
  mob_death_cow: { phrases: ['mob/cow/hurt'] },
  mob_death_creaking: { phrases: ['mob/zombie/woodbreak.ogg'] },
  mob_death_creeper: { phrases: ['mob/creeper/death'] },
  mob_death_dolphin: { phrases: ['mob/dolphin/death'] },
  mob_death_donkey: { phrases: ['mob/horse/donkey/death'] },
  mob_death_dragon: { phrases: ['mob/enderdragon/end'] },
  mob_death_drowned: { phrases: ['mob/drowned/death'] },
  mob_death_elder_guardian: { phrases: ['mob/guardian/elder_death'] },
  mob_death_enderman: { phrases: ['mob/endermen/death'] },
  mob_death_endermite: { phrases: ['mob/silverfish/kill'] },
  mob_death_evoker: { phrases: ['mob/evocation_illager/death'] },
  mob_death_fox: { phrases: ['mob/fox/death'] },
  mob_death_frog: { phrases: ['mob/axolotl/death'] },
  mob_death_ghast: { phrases: ['mob/ghast/death'] },
  mob_death_ghastling: { phrases: ['mob/ghast/death'] },
  mob_death_giant: { phrases: ['mob/zombie/death'] },
  mob_death_glow_squid: { phrases: ['entity/glow_squid/death'] },
  mob_death_goat: { phrases: ['mob/goat/death'] },
  mob_death_guardian: { phrases: ['mob/guardian/guardian_death'] },
  mob_death_happy_ghast: { phrases: ['mob/ghast/death'] },
  mob_death_hoglin: { phrases: ['mob/hoglin/death'] },
  mob_death_horse: { phrases: ['mob/horse/death'] },
  mob_death_husk: { phrases: ['mob/husk/death'] },
  mob_death_illusioner: { phrases: ['mob/illusion_illager/death'] },
  mob_death_iron_golem: { phrases: ['mob/irongolem/death'] },
  mob_death_killer_bunny: { phrases: ['mob/rabbit/bunnymurder.ogg', 'mob/rabbit/hurt'] },
  mob_death_llama: { phrases: ['mob/llama/death'] },
  mob_death_magma_cube: { phrases: ['mob/magmacube/big'] },
  mob_death_mooshroom: { phrases: ['mob/cow/hurt'] },
  mob_death_mule: { phrases: ['mob/horse/donkey/death'] },
  mob_death_nautilus: { phrases: ['entity/squid/death'] },
  mob_death_ocelot: { phrases: ['mob/cat/ocelot/death'] },
  mob_death_panda: { phrases: ['mob/panda/death'] },
  mob_death_parched: { phrases: ['mob/skeleton/death'] },
  mob_death_parrot: { phrases: ['mob/parrot/death'] },
  mob_death_phantom: { phrases: ['mob/phantom/death'] },
  mob_death_pig: { phrases: ['mob/pig/death'] },
  mob_death_piglin: { phrases: ['mob/piglin/death'] },
  mob_death_piglin_brute: { phrases: ['mob/piglin_brute/death'] },
  mob_death_pillager: { phrases: ['mob/pillager/death'] },
  mob_death_polar_bear: { phrases: ['mob/polarbear/death'] },
  mob_death_pufferfish: { phrases: ['entity/pufferfish/death'] },
  mob_death_rabbit: { phrases: ['mob/rabbit/bunnymurder.ogg', 'mob/rabbit/hurt'] },
  mob_death_ravager: { phrases: ['mob/ravager/death'] },
  mob_death_salmon: { phrases: ['entity/fish/flop'] },
  mob_death_sheep: { phrases: ['mob/sheep/say'] },
  mob_death_shulker: { phrases: ['entity/shulker/death'] },
  mob_death_silverfish: { phrases: ['mob/silverfish/kill'] },
  mob_death_skeleton: { phrases: ['mob/skeleton/death'] },
  mob_death_skeleton_horse: { phrases: ['mob/horse/skeleton/death'] },
  mob_death_slime: { phrases: ['mob/slime/big'] },
  mob_death_sniffer: { phrases: ['mob/panda/death'] },
  mob_death_snow_golem: { phrases: ['entity/snowman/death'] },
  mob_death_spider: { phrases: ['mob/spider/death'] },
  mob_death_squid: { phrases: ['entity/squid/death'] },
  mob_death_stray: { phrases: ['mob/stray/death'] },
  mob_death_strider: { phrases: ['mob/strider/death'] },
  mob_death_tadpole: { phrases: ['entity/fish/flop'] },
  mob_death_trader_llama: { phrases: ['mob/llama/death'] },
  mob_death_tropical_fish: { phrases: ['entity/fish/flop'] },
  mob_death_turtle: { phrases: ['mob/turtle/death'] },
  mob_death_vex: { phrases: ['mob/vex/death'] },
  mob_death_villager: { phrases: ['mob/villager/death'] },
  mob_death_vindicator: { phrases: ['mob/vindication_illager/death'] },
  mob_death_wandering_trader: { phrases: ['mob/wandering_trader/death'] },
  mob_death_warden: { phrases: ['mob/ravager/death'] },
  mob_death_witch: { phrases: ['entity/witch/death'] },
  mob_death_wither: { phrases: ['mob/wither/death'] },
  mob_death_wither_skeleton: { phrases: ['mob/wither_skeleton/death'] },
  mob_death_wolf: { phrases: ['mob/wolf/death'] },
  mob_death_zoglin: { phrases: ['mob/zoglin/death'] },
  mob_death_zombie: { phrases: ['mob/zombie/death'] },
  mob_death_zombie_horse: { phrases: ['mob/horse/zombie/death'] },
  mob_death_zombie_nautilus: { phrases: ['mob/drowned/water/death'] },
  mob_death_zombie_villager: { phrases: ['mob/zombie_villager/death'] },
  mob_death_zombified_piglin: { phrases: ['mob/zombified_piglin/zpigdeath'] },
};

const MOB_PITCH_MULTIPLIER: Record<string, number> = {
  allay: 1.25,
  armadillo: 1.2,
  camel: 0.82,
  camel_husk: 0.82,
  cave_spider: 1.35,
  copper_golem: 1.15,
  ghastling: 1.45,
  giant: 0.58,
  sniffer: 0.8,
  tadpole: 1.3,
  warden: 0.72,
};

const BLOCK_CUE_MAP: Record<number, { breakCue: string; placeCue?: string; stepCue: string }> = {
  [ItemId.AmethystBlock]: { breakCue: 'block_break_amethyst', placeCue: 'block_place_amethyst', stepCue: 'block_step_amethyst' },
  [ItemId.BuddingAmethyst]: { breakCue: 'block_break_amethyst', placeCue: 'block_place_amethyst', stepCue: 'block_step_amethyst' },
  [ItemId.AmethystCluster]: { breakCue: 'block_break_amethyst_cluster', placeCue: 'block_place_amethyst_cluster', stepCue: 'block_step_amethyst' },
  [ItemId.AncientDebris]: { breakCue: 'block_break_ancient_debris', stepCue: 'block_step_netherite' },
  [ItemId.AzaleaLeaves]: { breakCue: 'block_break_azalea_leaves', stepCue: 'block_step_azalea_leaves' },
  [ItemId.Bamboo]: { breakCue: 'block_break_bamboo', placeCue: 'block_place_bamboo', stepCue: 'block_step_bamboo' },
  [ItemId.Basalt]: { breakCue: 'block_break_basalt', stepCue: 'block_step_basalt' },
  [ItemId.BoneBlock]: { breakCue: 'block_break_bone_block', stepCue: 'block_step_bone_block' },
  [ItemId.Calcite]: { breakCue: 'block_break_calcite', placeCue: 'block_place_calcite', stepCue: 'block_step_calcite' },
  [ItemId.Candle]: { breakCue: 'block_break_candle', stepCue: 'block_step_candle' },
  [ItemId.Chain]: { breakCue: 'block_break_chain', stepCue: 'block_step_chain' },
  [ItemId.ChorusPlant]: { breakCue: 'block_break_stem', stepCue: 'block_step_stem' },
  [ItemId.CopperOre]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperBlock]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperBulbOff]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperBulbOn]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperDoorClosed]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.CopperDoorOpen]: { breakCue: 'block_break_copper', stepCue: 'block_step_copper' },
  [ItemId.Deepslate]: { breakCue: 'block_break_deepslate', placeCue: 'block_place_deepslate', stepCue: 'block_step_deepslate' },
  [ItemId.DeepslateBricks]: { breakCue: 'block_break_deepslate', placeCue: 'block_place_deepslate_bricks', stepCue: 'block_step_deepslate_bricks' },
  [ItemId.DripstoneBlock]: { breakCue: 'block_break_dripstone', stepCue: 'block_step_dripstone' },
  [ItemId.PointedDripstone]: { breakCue: 'block_break_dripstone', stepCue: 'block_step_dripstone' },
  [ItemId.GlowBerries]: { breakCue: 'block_break_sweet_berry_bush', stepCue: 'step_grass' },
  [ItemId.Gravel]: { breakCue: 'break_dirt', stepCue: 'step_gravel' },
  [ItemId.HoneyBlock]: { breakCue: 'block_break_honey', stepCue: 'block_step_honey' },
  [ItemId.Lantern]: { breakCue: 'block_break_lantern', placeCue: 'block_place_lantern', stepCue: 'block_step_chain' },
  [ItemId.SoulLantern]: { breakCue: 'block_break_lantern', placeCue: 'block_place_lantern', stepCue: 'block_step_chain' },
  [ItemId.LilyPad]: { breakCue: 'break_leaves', placeCue: 'block_place_lily', stepCue: 'step_grass' },
  [ItemId.MossBlock]: { breakCue: 'block_break_moss', stepCue: 'block_step_moss' },
  [ItemId.PaleMoss]: { breakCue: 'block_break_moss', stepCue: 'block_step_moss' },
  [ItemId.Netherrack]: { breakCue: 'block_break_netherrack', stepCue: 'block_step_netherrack' },
  [ItemId.NetherBrick]: { breakCue: 'block_break_nether_bricks', stepCue: 'block_step_nether_bricks' },
  [ItemId.QuartzOre]: { breakCue: 'block_break_nether_ore', stepCue: 'block_step_netherrack' },
  [ItemId.NetheriteBlock]: { breakCue: 'block_break_netherite', stepCue: 'block_step_netherite' },
  [ItemId.NetherWartBlock]: { breakCue: 'block_break_netherwart', stepCue: 'block_step_nylium' },
  [ItemId.WarpedWartBlock]: { breakCue: 'block_break_netherwart', stepCue: 'block_step_nylium' },
  [ItemId.CrimsonNylium]: { breakCue: 'block_break_nylium', stepCue: 'block_step_nylium' },
  [ItemId.WarpedNylium]: { breakCue: 'block_break_nylium', stepCue: 'block_step_nylium' },
  [ItemId.CrimsonStem]: { breakCue: 'block_break_stem', stepCue: 'block_step_stem' },
  [ItemId.WarpedStem]: { breakCue: 'block_break_stem', stepCue: 'block_step_stem' },
  [ItemId.PowderSnow]: { breakCue: 'block_break_powder_snow', stepCue: 'step_snow' },
  [ItemId.Sculk]: { breakCue: 'block_break_sculk', stepCue: 'block_step_sculk' },
  [ItemId.SculkSensor]: { breakCue: 'block_break_sculk', placeCue: 'block_place_sculk_sensor', stepCue: 'block_step_sculk' },
  [ItemId.Shroomlight]: { breakCue: 'block_break_shroomlight', stepCue: 'block_step_shroomlight' },
  [ItemId.SoulSand]: { breakCue: 'block_break_soul_sand', stepCue: 'block_step_soul_sand' },
  [ItemId.SweetBerryBush]: { breakCue: 'block_break_sweet_berry_bush', placeCue: 'block_place_sweet_berry_bush', stepCue: 'step_grass' },
  [ItemId.Tuff]: { breakCue: 'block_break_tuff', stepCue: 'block_step_tuff' },
  [ItemId.Wool]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolRed]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolBlue]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolYellow]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.WoolGreen]: { breakCue: 'break_cloth', stepCue: 'step_cloth' },
  [ItemId.CoralBlock]: { breakCue: 'break_coral', stepCue: 'step_coral' },
  [ItemId.Ladder]: { breakCue: 'break_wood', stepCue: 'step_ladder' },
};

const MAX_DECODED_CACHE = 600;

export interface SpatialAudioPos {
  x: number;
  y: number;
  z: number;
  maxDist?: number;
  refDist?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _volume = 1.0;

  private listenerX = 0;
  private listenerY = 0;
  private listenerZ = 0;
  private listenerFwdX = 0;
  private listenerFwdZ = -1;

  private sfxPaths: string[] = [];
  private musicPaths: string[] = [];
  private recordPaths: string[] = [];
  private cueCache = new Map<string, string[]>();
  private bufferCache = new Map<string, AudioBuffer>();
  private pendingBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private failedUrls = new Set<string>();

  private musicEl: HTMLAudioElement | null = null;
  private musicGapTimer: number | null = null;
  private lastMusicUrl = '';
  private playingRecord = false;
  private recordIdx = 0;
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
      this.manifestPromise = this.reloadPack().then(() => undefined);
      const onGesture = () => {
        this.unlock();
        if (
          this.ctx?.state === 'running' &&
          this.musicStarted &&
          (this.musicPaths.length === 0 || (this.musicEl && !this.musicEl.paused))
        ) {
          window.removeEventListener('pointerdown', onGesture);
          window.removeEventListener('pointerup', onGesture);
          window.removeEventListener('click', onGesture);
          window.removeEventListener('keydown', onGesture);
          window.removeEventListener('touchend', onGesture);
        }
      };
      window.addEventListener('pointerdown', onGesture, { passive: true });
      window.addEventListener('pointerup', onGesture, { passive: true });
      window.addEventListener('click', onGesture, { passive: true });
      window.addEventListener('keydown', onGesture, { passive: true });
      window.addEventListener('touchend', onGesture, { passive: true });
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

  private async fetchBundledManifest(): Promise<{ sfx: string[]; music: string[] }> {
    for (const endpoint of ['/audio/manifest.json', '/api/audio-pack/manifest']) {
      try {
        const res = await fetch(endpoint, { cache: 'no-cache' });
        if (!res.ok) continue;
        const data = (await res.json()) as { sfx?: unknown; music?: unknown };
        const sfx = Array.isArray(data.sfx) ? (data.sfx as string[]) : [];
        const music = Array.isArray(data.music) ? (data.music as string[]) : [];
        if (sfx.length > 0 || music.length > 0) {
          return { sfx, music };
        }
      } catch {
        // try fallback
      }
    }
    return { sfx: [], music: [] };
  }

  async reloadPack(): Promise<{ sfxCount: number; musicCount: number }> {
    const manifest = await this.fetchBundledManifest();
    this.sfxPaths = manifest.sfx;
    this.recordPaths = manifest.music.filter((p) => p.toLowerCase().includes('/records/'));
    this.musicPaths = manifest.music.filter((p) => !p.toLowerCase().includes('/records/'));
    this.cueCache.clear();

    if (this.sfxPaths.length > 0 && this.ctx) {
      this.warmCoreCues();
    }
    if (this.musicPaths.length > 0 && this.musicStarted && !this.playingRecord) {
      if (!this.musicEl || this.musicEl.paused) {
        this.playNextMusicTrack();
      }
    }
    return { sfxCount: this.sfxPaths.length, musicCount: manifest.music.length };
  }

  setMusicContext(dimension: string, screen: string, mode = 'survival', underwater = false) {
    const prev = this.musicContext;
    const dimChanged = prev.dimension !== dimension;
    const wasMenu = prev.screen === 'title' || prev.screen === 'worlds' || prev.screen === 'create';
    const isMenu = screen === 'title' || screen === 'worlds' || screen === 'create';
    this.musicContext = { dimension, screen, mode, underwater };
    this.syncMusicVolume();

    if (
      this.musicStarted &&
      !this.playingRecord &&
      this.musicPaths.length > 0 &&
      (dimChanged || (wasMenu && screen === 'playing') || (!wasMenu && isMenu))
    ) {
      if (this.musicEl && (!this.musicEl.paused || dimChanged)) {
        this.playNextMusicTrack();
      }
    }
  }

  private syncMusicVolume() {
    if (!this.musicEl) return;
    const base = this.playingRecord ? 0.58 : 0.36;
    this.musicEl.volume = this._muted ? 0 : Math.max(0, Math.min(1, this._volume * base));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
    this.musicStarted = true;
    if (!this.manifestPromise) {
      this.manifestPromise = this.reloadPack().then(() => undefined);
    } else if (this.sfxPaths.length > 0) {
      this.warmCoreCues();
    }
    if (this.musicPaths.length > 0 && !this.playingRecord) {
      if (!this.musicEl || !this.musicEl.src) {
        this.playNextMusicTrack();
      } else if (this.musicEl.paused && this.musicGapTimer === null) {
        this.syncMusicVolume();
        this.musicEl.play().catch(() => {});
      }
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

  private setMusicElementSourceAndPlay(url: string) {
    this.ensureMusicElement();
    if (!this.musicEl) return;
    this.musicEl.src = url;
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
    this.setMusicElementSourceAndPlay(nextUrl);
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
    this.setMusicElementSourceAndPlay(url);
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
    const core = [
      'click',
      'hover',
      'break_stone',
      'break_wood',
      'break_dirt',
      'break_leaves',
      'break_sand',
      'place_stone',
      'place_wood',
      'place_dirt',
      'step_grass',
      'step_stone',
      'step_wood',
      'step_sand',
      'pickup',
      'xp_orb',
      'hit',
      'swing',
      'jump',
      'player_hurt',
      'bow_shoot',
      'bow_hit',
      'explosion',
      'door_open',
      'door_close',
      'chest_open',
      'chest_close',
    ];
    for (const cue of core) {
      const urls = this.findCueUrls(cue);
      for (const u of urls) {
        void this.loadBuffer(u);
      }
    }
  }

  private loadBuffer(url: string): Promise<AudioBuffer | null> {
    const existing = this.bufferCache.get(url);
    if (existing) return Promise.resolve(existing);
    if (this.failedUrls.has(url)) return Promise.resolve(null);

    const inflight = this.pendingBuffers.get(url);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve(null);

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Audio fetch failed');
        return res.arrayBuffer();
      })
      .then((arr) => {
        const activeCtx = this.ensureContext();
        if (!activeCtx) throw new Error('No AudioContext');
        return activeCtx.decodeAudioData(arr);
      })
      .then((decoded) => {
        if (this.bufferCache.size >= MAX_DECODED_CACHE) {
          const oldest = this.bufferCache.keys().next().value;
          if (oldest) this.bufferCache.delete(oldest);
        }
        this.bufferCache.set(url, decoded);
        return decoded;
      })
      .catch(() => {
        this.failedUrls.add(url);
        return null;
      })
      .finally(() => {
        this.pendingBuffers.delete(url);
      });

    this.pendingBuffers.set(url, promise);
    return promise;
  }

  setListenerPose(x: number, y: number, z: number, fwdX: number, fwdZ: number) {
    this.listenerX = x;
    this.listenerY = y;
    this.listenerZ = z;
    const len = Math.hypot(fwdX, fwdZ);
    if (len > 1e-4) {
      this.listenerFwdX = fwdX / len;
      this.listenerFwdZ = fwdZ / len;
    }
  }

  private computeSpatial(
    pos?: SpatialAudioPos,
    defaultMaxDist = 18,
    defaultRefDist = 2.5
  ): { gainScale: number; pan: number } | null {
    if (!pos) return { gainScale: 1, pan: 0 };
    const dx = pos.x - this.listenerX;
    const dy = pos.y - this.listenerY;
    const dz = pos.z - this.listenerZ;
    const dist = Math.hypot(dx, dy, dz);
    const maxDist = pos.maxDist ?? defaultMaxDist;
    const refDist = pos.refDist ?? defaultRefDist;
    if (dist >= maxDist) return null;

    let gainScale = 1;
    if (dist > refDist) {
      const t = Math.min(1, (dist - refDist) / Math.max(0.001, maxDist - refDist));
      gainScale = Math.pow(Math.max(0, 1 - t), 1.85);
    }
    if (gainScale < 0.015) return null;

    // Right vector in world XZ = forward x (0, 1, 0) = (-fwdZ, fwdX)
    const rightX = -this.listenerFwdZ;
    const rightZ = this.listenerFwdX;
    const horizDist = Math.hypot(dx, dz);
    const rawPan = horizDist > 0.25 ? (dx * rightX + dz * rightZ) / Math.max(1.5, horizDist) : 0;
    const pan = Math.max(-0.88, Math.min(0.88, rawPan));
    return { gainScale, pan };
  }

  private playDecodedBuffer(buf: AudioBuffer, gainMul: number, rate: number, pan = 0): boolean {
    const ctx = this.ensureContext();
    if (!ctx || this._muted || this._volume <= 0 || gainMul <= 0.005) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      if (rate !== 1) src.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = Math.min(1.0, this._volume * gainMul);
      if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        src.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        src.connect(gain);
        gain.connect(ctx.destination);
      }
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  private playExactFile(
    relPath: string,
    gainMul = 0.72,
    rate = 1.0,
    pos?: SpatialAudioPos,
    defaultMaxDist = 18
  ): boolean {
    if (this._muted || this._volume <= 0) return false;
    const spatial = this.computeSpatial(pos, defaultMaxDist);
    if (!spatial) return true;
    const finalGain = gainMul * spatial.gainScale;
    if (this.sfxPaths.length === 0) {
      if (this.manifestPromise) {
        void this.manifestPromise.then(() => {
          if (this.sfxPaths.length > 0) this.playExactFile(relPath, gainMul, rate, pos, defaultMaxDist);
        });
      }
      return false;
    }
    const url = this.sfxPaths.find((p) => p.toLowerCase().endsWith('/' + relPath.toLowerCase()));
    if (!url) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    const buf = this.bufferCache.get(url);
    if (buf) {
      this.bufferCache.delete(url);
      this.bufferCache.set(url, buf);
      return this.playDecodedBuffer(buf, finalGain, rate, spatial.pan);
    }

    void this.loadBuffer(url).then((decoded) => {
      if (decoded && !this._muted && this._volume > 0) {
        this.playDecodedBuffer(decoded, finalGain, rate, spatial.pan);
      }
    });
    return true;
  }

  private playSampleCue(
    cueKey: string,
    gainMul = 0.7,
    jitterAmount = 0.08,
    pitchMul = 1.0,
    pos?: SpatialAudioPos,
    defaultMaxDist = 18
  ): boolean {
    if (this._muted || this._volume <= 0) return false;
    const spatial = this.computeSpatial(pos, defaultMaxDist);
    if (!spatial) return true;
    const finalGain = gainMul * spatial.gainScale;
    if (this.sfxPaths.length === 0) {
      if (this.manifestPromise) {
        void this.manifestPromise.then(() => {
          if (this.sfxPaths.length > 0) this.playSampleCue(cueKey, gainMul, jitterAmount, pitchMul, pos, defaultMaxDist);
        });
      }
      return false;
    }
    const candidates = this.findCueUrls(cueKey);
    if (candidates.length === 0) return false;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const url = candidates[(Math.random() * candidates.length) | 0];
    const jitter = jitterAmount > 0 ? 1 + (Math.random() * 2 - 1) * jitterAmount : 1;
    const rate = Math.max(0.4, Math.min(2.2, jitter * pitchMul));

    const buf = this.bufferCache.get(url);
    if (buf) {
      this.bufferCache.delete(url);
      this.bufferCache.set(url, buf);
      return this.playDecodedBuffer(buf, finalGain, rate, spatial.pan);
    }

    // Play as soon as decoded, and warm a couple of sibling variants in the background
    void this.loadBuffer(url).then((decoded) => {
      if (decoded && !this._muted && this._volume > 0) {
        this.playDecodedBuffer(decoded, finalGain, rate, spatial.pan);
      }
    });
    if (candidates.length > 1) {
      const sibling = candidates.find((c) => c !== url && !this.bufferCache.has(c));
      if (sibling) void this.loadBuffer(sibling);
    }
    return true;
  }

  playClick() {
    this.playSampleCue('click', 0.55, 0.04);
  }

  playHover() {
    this.playSampleCue('hover', 0.25, 0.05);
  }

  playImpact(mat: SoundMat, blockId?: number, pos?: SpatialAudioPos) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.stepCue : undefined;
    if (spec && this.playSampleCue(spec, 0.42, 0.1, 1.0, pos, 16)) return;
    const cue = mat === 'stone' || mat === 'glass' ? 'step_stone' : mat === 'wood' ? 'step_wood' : 'step_grass';
    this.playSampleCue(cue, 0.42, 0.1, 1.0, pos, 16);
  }

  playBreak(mat: SoundMat, blockId?: number, pos?: SpatialAudioPos) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.breakCue : undefined;
    if (spec && this.playSampleCue(spec, 0.72, 0.08, 1.0, pos, 16)) return;
    const cue = `break_${mat}`;
    if (this.playSampleCue(cue, 0.72, 0.08, 1.0, pos, 16)) return;
    this.playSampleCue('break_dirt', 0.7, 0.08, 1.0, pos, 16);
  }

  playPlace(mat: SoundMat, blockId?: number, pos?: SpatialAudioPos) {
    const entry = blockId !== undefined ? BLOCK_CUE_MAP[blockId] : undefined;
    const spec = entry?.placeCue || entry?.breakCue;
    if (spec && this.playSampleCue(spec, 0.65, 0.08, 1.0, pos, 16)) return;
    if (this.playSampleCue(`place_${mat}`, 0.65, 0.09, 1.0, pos, 16)) return;
    const cue = mat === 'stone' || mat === 'glass' ? 'place_stone' : mat === 'wood' ? 'place_wood' : 'place_dirt';
    this.playSampleCue(cue, 0.65, 0.09, 1.0, pos, 16);
  }

  playStep(mat: SoundMat, blockId?: number) {
    const spec = blockId !== undefined ? BLOCK_CUE_MAP[blockId]?.stepCue : undefined;
    if (spec && this.playSampleCue(spec, 0.38, 0.12)) return;
    const cue = `step_${mat}`;
    if (this.playSampleCue(cue, 0.36, 0.12)) return;
    this.playSampleCue('step_grass', 0.32, 0.12);
  }

  playJump() {
    this.playSampleCue('jump', 0.3, 0.08);
  }

  playSplash(heavy = false) {
    if (heavy && this.playSampleCue('heavy_splash', 0.72, 0.06)) return;
    this.playSampleCue('splash', 0.65, 0.08);
  }

  playWaterTransition(entering: boolean) {
    this.playSampleCue(entering ? 'water_enter' : 'water_exit', 0.55, 0.06);
  }

  playSwing() {
    this.playSampleCue('swing', 0.52, 0.08);
  }

  playHit() {
    this.playSampleCue('hit', 0.72, 0.08);
  }

  playPlayerHurt(cause: 'generic' | 'fire' | 'berry' | 'freeze' | 'drown' = 'generic') {
    if (cause === 'berry' && this.playSampleCue('hurt_berry', 0.78, 0.06)) return;
    if (cause === 'fire' && this.playSampleCue('hurt_fire', 0.78, 0.06)) return;
    if (cause === 'freeze' && this.playSampleCue('hurt_freeze', 0.78, 0.06)) return;
    if (cause === 'drown' && this.playSampleCue('hurt_drown', 0.78, 0.06)) return;
    this.playSampleCue('player_hurt', 0.78, 0.06);
  }

  playFall(dmg: number) {
    if (this.playSampleCue(dmg >= 4 ? 'fall_big' : 'fall_small', 0.7, 0.05)) return;
    this.playPlayerHurt();
  }

  playPickup(isXp = false) {
    this.playSampleCue(isXp ? 'xp_orb' : 'pickup', 0.52, 0.12);
  }

  playCraft() {
    this.playSampleCue('craft', 0.65, 0.04);
  }

  playAnvil() {
    if (this.playSampleCue('anvil_use', 0.7, 0.04)) return;
    this.playCraft();
  }

  playEat(kind: 'food' | 'potion' | 'honey' = 'food') {
    if (kind === 'honey' && this.playSampleCue('drink_honey', 0.7, 0.06)) return;
    if (kind === 'potion' && this.playSampleCue('drink', 0.7, 0.06)) return;
    this.playSampleCue('eat', 0.65, 0.08);
  }

  playBowShoot(kind: 'bow' | 'crossbow' | 'trident' = 'bow') {
    const cue = kind === 'crossbow' ? 'crossbow_shoot' : kind === 'trident' ? 'trident_throw' : 'bow_shoot';
    this.playSampleCue(cue, 0.72, 0.07);
  }

  playArrowHit(trident = false, pos?: SpatialAudioPos) {
    this.playSampleCue(trident ? 'trident_hit' : 'bow_hit', 0.65, 0.08, 1.0, pos, 20);
  }

  playIgnite(pos?: SpatialAudioPos) {
    if (this.playSampleCue('ignite', 0.7, 0.06, 1.0, pos, 16)) return;
    this.playFuse(pos);
  }

  playFuse(pos?: SpatialAudioPos) {
    this.playSampleCue('fuse', 0.65, 0.05, 1.0, pos, 18);
  }

  playExplosion(pos?: SpatialAudioPos) {
    this.playSampleCue('explosion', 0.85, 0.08, 1.0, pos, 32);
  }

  playPortal(endPortal = false) {
    if (endPortal && this.playSampleCue('end_portal', 0.75, 0.02)) return;
    this.playSampleCue('portal', 0.7, 0.05);
  }

  playEyePlace() {
    if (this.playSampleCue('eye_place', 0.75, 0.04)) return;
    this.playEnchant();
  }

  playTeleport() {
    this.playSampleCue('teleport', 0.7, 0.06);
  }

  playEnchant() {
    this.playSampleCue('enchant', 0.7, 0.04);
  }

  playDoor(
    kind: 'door' | 'trapdoor' | 'iron_door' | 'iron_trapdoor' | 'fence_gate' | 'chest' | 'barrel' | 'shulker' | 'enderchest' = 'door',
    opening = true,
    pos?: SpatialAudioPos
  ) {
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
    this.playSampleCue(map[kind] || 'door_open', 0.65, 0.06, 1.0, pos, 16);
  }

  playDragonRoar(pos?: SpatialAudioPos) {
    this.playSampleCue('dragon_roar', 0.85, 0.05, 1.0, pos, 56);
  }

  playBell(pos?: SpatialAudioPos) {
    this.playSampleCue('bell', 0.82, 0.03, 1.0, pos, 28);
  }

  playNote(pitchStep: number, instrumentIdx = 0, pos?: SpatialAudioPos) {
    const file = NOTE_INSTRUMENT_FILES[instrumentIdx % NOTE_INSTRUMENT_FILES.length];
    const rate = Math.pow(2, ((pitchStep % 16) - 6) / 12);
    this.playExactFile(file, 0.75, rate, pos, 20);
  }

  playTotem() {
    this.playSampleCue('totem', 0.85, 0.02);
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

  playFireworkLaunch(pos?: SpatialAudioPos) {
    if (this.playSampleCue('firework_launch', 0.72, 0.06, 1.0, pos, 24)) return;
    this.playBowShoot();
  }

  playFireworkBlast(pos?: SpatialAudioPos) {
    if (this.playSampleCue('firework_blast', 0.78, 0.08, 1.0, pos, 36)) return;
    this.playExplosion(pos);
  }

  playFireworkTwinkle(pos?: SpatialAudioPos) {
    this.playSampleCue('firework_twinkle', 0.65, 0.08, 1.0, pos, 36);
  }

  playSculkClick(pos?: SpatialAudioPos) {
    this.playSampleCue('sculk_click', 0.55, 0.08, 1.0, pos, 14);
  }

  playBeaconActivate() {
    if (this.playSampleCue('beacon_activate', 0.8, 0.02)) return;
    this.playEnchant();
  }

  playComposter(ready = false) {
    if (this.playSampleCue(ready ? 'composter_ready' : 'composter_fill', 0.65, 0.06)) return;
    this.playPlace('wood');
  }

  playStationSound(
    station:
      | 'grindstone'
      | 'smithing'
      | 'furnace'
      | 'blast'
      | 'smoker'
      | 'brewing'
      | 'respawn_charge'
      | 'respawn_set'
      | 'piston_out'
      | 'piston_in'
  ) {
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

  playAmbience(kind: 'cave' | 'underwater' | 'nether' | 'campfire' | 'beehive', pos?: SpatialAudioPos) {
    const map: Record<string, string> = {
      cave: 'ambient_cave',
      underwater: 'ambient_underwater',
      nether: 'ambient_nether',
      campfire: 'campfire_crackle',
      beehive: 'beehive_work',
    };
    const defaultRange = kind === 'campfire' || kind === 'beehive' ? 10 : 18;
    this.playSampleCue(map[kind], kind === 'campfire' ? 0.35 : 0.42, 0.04, 1.0, pos, defaultRange);
  }

  playMobCall(type: string, pos?: SpatialAudioPos) {
    const pitch = MOB_PITCH_MULTIPLIER[type] ?? 1.0;
    const range = type === 'dragon' ? 56 : type === 'wither' || type === 'warden' || type === 'ghast' ? 32 : 16;
    this.playSampleCue(`mob_${type}`, 0.55, 0.08, pitch, pos, range);
  }

  playMaceSmash() {
    this.playSampleCue('mace_smash', 0.85, 0.06);
    this.playSampleCue('explosion', 0.55, 0.08);
  }

  playWindBurst(pos?: SpatialAudioPos) {
    this.playSampleCue('wind_burst', 0.78, 0.08, 1.0, pos, 24);
    this.playSampleCue('swing', 0.55, 0.1, 1.0, pos, 18);
  }

  playWardenSonicBoom(pos?: SpatialAudioPos) {
    this.playSampleCue('warden_sonic_boom', 0.9, 0.04, 0.85, pos, 36);
    this.playSampleCue('explosion', 0.65, 0.06, 0.85, pos, 36);
  }

  playMobHurt(type: string, pos?: SpatialAudioPos) {
    const pitch = MOB_PITCH_MULTIPLIER[type] ?? 1.0;
    const range = type === 'dragon' ? 56 : type === 'wither' || type === 'warden' || type === 'ghast' ? 32 : 18;
    if (this.playSampleCue(`mob_hurt_${type}`, 0.62, 0.08, pitch, pos, range)) return;
    this.playSampleCue('hit', 0.65, 0.08, 1.0, pos, range);
  }

  playMobDeath(type: string, pos?: SpatialAudioPos) {
    const pitch = MOB_PITCH_MULTIPLIER[type] ?? 1.0;
    const range = type === 'dragon' ? 56 : type === 'wither' || type === 'warden' || type === 'ghast' ? 32 : 18;
    if (this.playSampleCue(`mob_death_${type}`, 0.68, 0.08, pitch, pos, range)) return;
    this.playMobHurt(type, pos);
  }
}

export const sound = new SoundEngine();
