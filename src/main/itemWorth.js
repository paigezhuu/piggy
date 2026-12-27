/**
 * Authoritative Closet item coin worth table (matches getDuplicateSellValue in pigCostumes.js).
 * Free starter copy of Classic Pink (color_pink) is worth 0 coins.
 */
const ITEM_WORTH_BY_ID = {
  color_pink: 0,
  hat_bow: 14,
  hat_cap: 25,
  hat_beanie: 14,
  hat_sprout: 32,
  hat_cherry: 20,
  hat_bandana: 25,
  hat_mushroom: 32,
  hat_antenna: 38,
  hat_sleepcap: 21,
  hat_beret: 31,
  hat_strawberry_cap: 31,
  hat_headphones: 39,
  hat_bucket: 39,
  hat_flower_crown: 49,
  hat_astro: 59,
  hat_whipped_cream: 54,
  hat_frog: 66,
  hat_cat: 66,
  hat_wizard: 84,
  hat_witch: 102,
  hat_crown: 154,
  hat_halo: 187,
  hat_unicorn: 154,
  hat_diamond_crown: 248,
  hat_cosmic_halo: 383,
  hat_santa: 25,
  hat_elf: 25,
  hat_antlers: 39,
  hat_snowman: 66,
  hat_frost_crown: 248,
  face_specs: 25,
  face_blush: 38,
  face_bandaid: 14,
  face_sprinkles: 20,
  face_freckles: 32,
  face_crescent: 38,
  face_sleepmask: 21,
  face_shades: 39,
  face_monocle: 39,
  face_hearts: 36,
  face_eclipse: 102,
  face_visor: 121,
  face_star_eyes: 135,
  face_snow_blush: 25,
  face_rudolph: 39,
  acc_scarf: 14,
  acc_collar: 25,
  acc_apron: 20,
  acc_satchel: 32,
  acc_star_collar: 38,
  acc_bowtie: 39,
  acc_backpack: 21,
  acc_leaf_cape: 49,
  acc_jetpack: 59,
  acc_blanket: 36,
  acc_chain: 66,
  acc_cape: 84,
  acc_wings: 154,
  acc_phoenix: 315,
  acc_ribbon: 25,
  acc_peppermint: 39,
  acc_lights: 66,
  color_peach: 14,
  color_vanilla_milk: 20,
  color_oat_milk: 20,
  color_denim: 25,
  color_moss: 32,
  color_moonstone: 38,
  color_banana_milk: 31,
  color_blueberry_milk: 31,
  color_matcha: 31,
  color_rose_quartz: 49,
  color_comet: 59,
  color_strawberry: 54,
  color_taro_milk: 54,
  color_mango_milk: 54,
  color_cloud: 36,
  color_midnight: 66,
  color_lavender: 84,
  color_nebula_rose: 102,
  color_buttercream: 66,
  color_sakura_milk: 99,
  color_boba_milk: 99,
  color_gold: 187,
  color_plushie: 135,
  color_strawberry_shortcake: 203,
  color_cotton_candy: 203,
  color_galaxy: 383,
  color_crystal: 248,
  color_cocoa: 25,
  color_gingerbread: 66,
  color_frost: 121,
  aura_hearts: 21,
  aura_sparkles: 59,
  aura_fireflies: 49,
  aura_blossoms: 84,
  aura_meteors: 102,
  aura_clouds: 66,
  aura_milk_bubbles: 99,
  aura_neon: 121,
  aura_rainbow: 154,
  aura_saturn: 383,
  aura_reindeer: 39,
  aura_snow: 121,
  aura_aurora: 248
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
