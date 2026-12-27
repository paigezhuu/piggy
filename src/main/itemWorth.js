/**
 * Authoritative Closet item coin worth table (matches getDuplicateSellValue in pigCostumes.js).
 * Common 0.5x, Rare 1x, Epic 2x, Legendary 5x, MYTHIC 20x pack price.
 * Free starter copy of Classic Pink (color_pink) is worth 0 coins.
 */
const ITEM_WORTH_BY_ID = {
  color_pink: 0,
  hat_bow: 15,
  hat_cap: 28,
  hat_beanie: 15,
  hat_sprout: 35,
  hat_cherry: 23,
  hat_bandana: 28,
  hat_mushroom: 35,
  hat_antenna: 43,
  hat_sleepcap: 30,
  hat_beret: 45,
  hat_strawberry_cap: 45,
  hat_headphones: 55,
  hat_bucket: 55,
  hat_flower_crown: 70,
  hat_astro: 85,
  hat_whipped_cream: 90,
  hat_frog: 110,
  hat_cat: 110,
  hat_wizard: 140,
  hat_witch: 170,
  hat_crown: 350,
  hat_halo: 425,
  hat_unicorn: 350,
  hat_diamond_crown: 1100,
  hat_cosmic_halo: 1700,
  hat_santa: 28,
  hat_elf: 28,
  hat_antlers: 55,
  hat_snowman: 110,
  hat_frost_crown: 1100,
  face_specs: 28,
  face_blush: 43,
  face_bandaid: 15,
  face_sprinkles: 23,
  face_freckles: 35,
  face_crescent: 43,
  face_sleepmask: 30,
  face_shades: 55,
  face_monocle: 55,
  face_hearts: 60,
  face_eclipse: 170,
  face_visor: 275,
  face_star_eyes: 600,
  face_snow_blush: 28,
  face_rudolph: 55,
  acc_scarf: 15,
  acc_collar: 28,
  acc_apron: 23,
  acc_satchel: 35,
  acc_star_collar: 43,
  acc_bowtie: 55,
  acc_backpack: 30,
  acc_leaf_cape: 70,
  acc_jetpack: 85,
  acc_blanket: 60,
  acc_chain: 110,
  acc_cape: 140,
  acc_wings: 350,
  acc_phoenix: 1400,
  acc_ribbon: 28,
  acc_peppermint: 55,
  acc_lights: 110,
  color_peach: 15,
  color_vanilla_milk: 23,
  color_oat_milk: 23,
  color_denim: 28,
  color_moss: 35,
  color_moonstone: 43,
  color_banana_milk: 45,
  color_blueberry_milk: 45,
  color_matcha: 45,
  color_rose_quartz: 70,
  color_comet: 85,
  color_strawberry: 90,
  color_taro_milk: 90,
  color_mango_milk: 90,
  color_cloud: 60,
  color_midnight: 110,
  color_lavender: 140,
  color_nebula_rose: 170,
  color_buttercream: 150,
  color_sakura_milk: 225,
  color_boba_milk: 225,
  color_gold: 425,
  color_plushie: 600,
  color_strawberry_shortcake: 900,
  color_cotton_candy: 900,
  color_galaxy: 1700,
  color_crystal: 1100,
  color_cocoa: 28,
  color_gingerbread: 110,
  color_frost: 275,
  aura_hearts: 30,
  aura_sparkles: 85,
  aura_fireflies: 70,
  aura_blossoms: 140,
  aura_meteors: 170,
  aura_clouds: 150,
  aura_milk_bubbles: 225,
  aura_neon: 275,
  aura_rainbow: 350,
  aura_saturn: 1700,
  aura_reindeer: 55,
  aura_snow: 275,
  aura_aurora: 1100
};

function getItemWorth(itemId) {
  if (!itemId) return 0;
  return Number(ITEM_WORTH_BY_ID[itemId]) || 0;
}

/**
 * Sums the total coin value of all items owned in the user's closet (including duplicates).
 * Starter Classic Pink is worth 0 coins.
 */
function calculateClosetWorth(gamification) {
  if (!gamification || typeof gamification !== 'object') return 0;
  const unlocked = Array.isArray(gamification.unlockedItems) ? gamification.unlockedItems : [];
  const counts = gamification.itemCounts && typeof gamification.itemCounts === 'object'
    ? gamification.itemCounts
    : {};

  const seen = new Set();
  let total = 0;

  for (const id of unlocked) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const worth = getItemWorth(id);
    if (worth <= 0) continue;
    const rawCount = Number(counts[id]);
    const qty = Number.isFinite(rawCount) && rawCount >= 1 ? Math.min(999, Math.floor(rawCount)) : 1;
    total += worth * qty;
  }

  return Math.max(0, Math.round(total));
}

module.exports = {
  ITEM_WORTH_BY_ID,
  getItemWorth,
  calculateClosetWorth
};
