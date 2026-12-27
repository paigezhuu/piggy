/**
 * Pig Character Renderer, 106 Unique Collectibles, 5 Rarity Tiers (incl. Mythic),
 * 5 Standard Mystery Packs + Limited Seasonal Christmas Pack (ends Jan 1, 2027).
*/

export const RARITY_META = {
  common: { label: 'Common', color: '#94a3b8', weight: 73.0 },
  rare: { label: 'Rare', color: '#38bdf8', weight: 23.1 },
  epic: { label: 'Epic', color: '#c084fc', weight: 2.7 },
  legendary: { label: 'Legendary', color: '#fbbf24', weight: 0.82 },
  mythic: { label: 'MYTHIC', color: '#f43f5e', weight: 0.38, ultra: true }
};

export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export const PIG_COLORS = {
  color_pink: {
    id: 'color_pink', slot: 'color', name: 'Classic Pink', icon: '🐷', rarity: 'common',
    light: '#ffc2d9', mid: '#f472a4', dark: '#d94d84', snout: '#ff9ec2', leg: '#e0588e', legBack: '#c84277', outline: '#b83b6d'
  },
  color_peach: {
    id: 'color_peach', slot: 'color', name: 'Peachy Cream', icon: '🍑', rarity: 'common',
    light: '#ffedd5', mid: '#fdba74', dark: '#ea580c', snout: '#fed7aa', leg: '#fb923c', legBack: '#c2410c', outline: '#9a3412'
  },
  color_vanilla_milk: {
    id: 'color_vanilla_milk', slot: 'color', name: 'Vanilla Bean Milk', icon: '🥛', rarity: 'common',
    light: '#fffdf7', mid: '#f3e3c6', dark: '#c7a070', snout: '#fbf0dc', leg: '#dfbc8e', legBack: '#b08654', outline: '#78552d'
  },
  color_oat_milk: {
    id: 'color_oat_milk', slot: 'color', name: 'Oat Milk Latte', icon: '🌾', rarity: 'common',
    light: '#faf5eb', mid: '#e2cfb6', dark: '#a68966', snout: '#efe2ce', leg: '#c7ae8e', legBack: '#8f7454', outline: '#5c462f'
  },
  color_denim: {
    id: 'color_denim', slot: 'color', name: 'Washed Denim', icon: '👖', rarity: 'common',
    light: '#dbeafe', mid: '#60a5fa', dark: '#1e40af', snout: '#bfdbfe', leg: '#3b82f6', legBack: '#1d4ed8', outline: '#1e3a8a'
  },
  color_moss: {
    id: 'color_moss', slot: 'color', name: 'Forest Mint', icon: '🌿', rarity: 'common',
    light: '#dcfce7', mid: '#6ee7b7', dark: '#047857', snout: '#a7f3d0', leg: '#34d399', legBack: '#059669', outline: '#065f46'
  },
  color_moonstone: {
    id: 'color_moonstone', slot: 'color', name: 'Moonstone Glow', icon: '🌕', rarity: 'common',
    light: '#f8fafc', mid: '#cbd5e1', dark: '#64748b', snout: '#e2e8f0', leg: '#94a3b8', legBack: '#475569', outline: '#334155'
  },
  color_banana_milk: {
    id: 'color_banana_milk', slot: 'color', name: 'Banana Milk', icon: '🍌', rarity: 'rare',
    light: '#fefce8', mid: '#fde047', dark: '#eab308', snout: '#fef08a', leg: '#facc15', legBack: '#ca8a04', outline: '#854d0e'
  },
  color_blueberry_milk: {
    id: 'color_blueberry_milk', slot: 'color', name: 'Blueberry Milk', icon: '🫐', rarity: 'rare',
    light: '#eef2ff', mid: '#a5b4fc', dark: '#6366f1', snout: '#c7d2fe', leg: '#818cf8', legBack: '#4f46e5', outline: '#3730a3'
  },
  color_matcha: {
    id: 'color_matcha', slot: 'color', name: 'Matcha Milk', icon: '🍵', rarity: 'rare',
    light: '#ecfccb', mid: '#86efac', dark: '#22c55e', snout: '#bbf7d0', leg: '#4ade80', legBack: '#16a34a', outline: '#15803d'
  },
  color_rose_quartz: {
    id: 'color_rose_quartz', slot: 'color', name: 'Rose Quartz', icon: '🪷', rarity: 'rare',
    light: '#fff0f6', mid: '#f5b0cb', dark: '#c95683', snout: '#fbd3e4', leg: '#e586ac', legBack: '#a83c67', outline: '#7a2548'
  },
  color_comet: {
    id: 'color_comet', slot: 'color', name: 'Comet Cyan', icon: '☄️', rarity: 'rare',
    light: '#ecfeff', mid: '#22d3ee', dark: '#0e7490', snout: '#a5f3fc', leg: '#06b6d4', legBack: '#155e75', outline: '#164e63'
  },
  color_strawberry: {
    id: 'color_strawberry', slot: 'color', name: 'Strawberry Milk', icon: '🍓', rarity: 'epic',
    light: '#ffe4ef', mid: '#fda4af', dark: '#f43f5e', snout: '#fecdd3', leg: '#fb7185', legBack: '#e11d48', outline: '#be123c'
  },
  color_taro_milk: {
    id: 'color_taro_milk', slot: 'color', name: 'Taro Milk Tea', icon: '🧋', rarity: 'epic',
    light: '#faf5ff', mid: '#d8b4fe', dark: '#9333ea', snout: '#e9d5ff', leg: '#c084fc', legBack: '#7e22ce', outline: '#581c87'
  },
  color_mango_milk: {
    id: 'color_mango_milk', slot: 'color', name: 'Mango Milk', icon: '🥭', rarity: 'epic',
    light: '#fff7ed', mid: '#fdba74', dark: '#f97316', snout: '#fed7aa', leg: '#fb923c', legBack: '#ea580c', outline: '#9a3412'
  },
  color_cloud: {
    id: 'color_cloud', slot: 'color', name: 'Cloud Blue', icon: '☁️', rarity: 'epic',
    light: '#e0f2fe', mid: '#7dd3fc', dark: '#0284c7', snout: '#bae6fd', leg: '#38bdf8', legBack: '#0369a1', outline: '#075985'
  },
  color_midnight: {
    id: 'color_midnight', slot: 'color', name: 'Midnight Noir', icon: '🖤', rarity: 'epic',
    light: '#64748b', mid: '#334155', dark: '#0f172a', snout: '#475569', leg: '#1e293b', legBack: '#020617', outline: '#020617'
  },
  color_lavender: {
    id: 'color_lavender', slot: 'color', name: 'Lavender Dream', icon: '💜', rarity: 'epic',
    light: '#f3e8ff', mid: '#c084fc', dark: '#9333ea', snout: '#e9d5ff', leg: '#a855f7', legBack: '#7e22ce', outline: '#6b21a8'
  },
  color_nebula_rose: {
    id: 'color_nebula_rose', slot: 'color', name: 'Supernova Rose', icon: '🌠', rarity: 'epic',
    light: '#fbcfe8', mid: '#d946ef', dark: '#4c1d95', snout: '#f0abfc', leg: '#a21caf', legBack: '#581c87', outline: '#3b0764',
    sparkleSkin: true
  },
  color_buttercream: {
    id: 'color_buttercream', slot: 'color', name: 'Honey Butter', icon: '🍯', rarity: 'legendary',
    light: '#fffbeb', mid: '#fcd34d', dark: '#d97706', snout: '#fef3c7', leg: '#f59e0b', legBack: '#b45309', outline: '#78350f',
    sparkleSkin: true
  },
  color_sakura_milk: {
    id: 'color_sakura_milk', slot: 'color', name: 'Sakura Milk', icon: '🌸', rarity: 'legendary',
    light: '#fff1f5', mid: '#f9a8d4', dark: '#db2777', snout: '#fbcfe8', leg: '#f472b6', legBack: '#be185d', outline: '#831843',
    sparkleSkin: true
  },
  color_boba_milk: {
    id: 'color_boba_milk', slot: 'color', name: 'Brown Sugar Boba', icon: '🤎', rarity: 'legendary',
    light: '#fef3e2', mid: '#d6a575', dark: '#78350f', snout: '#ebd0b3', leg: '#b47b49', legBack: '#78350f', outline: '#451a03',
    sparkleSkin: true
  },
  color_gold: {
    id: 'color_gold', slot: 'color', name: 'Golden Pig', icon: '🪙', rarity: 'legendary',
    light: '#fef08a', mid: '#facc15', dark: '#ca8a04', snout: '#fde047', leg: '#eab308', legBack: '#a16207', outline: '#854d0e'
  },
  color_plushie: {
    id: 'color_plushie', slot: 'color', name: 'Velvet Plushie', icon: '🧸', rarity: 'mythic',
    light: '#fff1f2', mid: '#f9a8d4', dark: '#9d174d', snout: '#ffe4e6', leg: '#f472b6', legBack: '#be185d', outline: '#831843',
    sparkleSkin: true,
    plushStitch: true
  },
  color_strawberry_shortcake: {
    id: 'color_strawberry_shortcake', slot: 'color', name: 'Strawberry Shortcake', icon: '🍰', rarity: 'mythic',
    light: '#fff5f8', mid: '#ff85b3', dark: '#e11d48', snout: '#ffe4ee', leg: '#fb7185', legBack: '#be123c', outline: '#881337',
    sparkleSkin: true,
    creamGlaze: true
  },
  color_cotton_candy: {
    id: 'color_cotton_candy', slot: 'color', name: 'Cotton Candy Milk', icon: '🫧', rarity: 'mythic',
    light: '#fce7f3', mid: '#a5b4fc', dark: '#38bdf8', snout: '#fbcfe8', leg: '#f472b6', legBack: '#6366f1', outline: '#312e81',
    sparkleSkin: true
  },
  color_galaxy: {
    id: 'color_galaxy', slot: 'color', name: 'Galaxy Nebula', icon: '🌌', rarity: 'mythic',
    light: '#c084fc', mid: '#4f46e5', dark: '#1e1b4b', snout: '#818cf8', leg: '#4338ca', legBack: '#312e81', outline: '#1e1b4b',
    sparkleSkin: true
  },
  color_crystal: {
    id: 'color_crystal', slot: 'color', name: 'Crystal Prism', icon: '💎', rarity: 'mythic',
    light: '#f0fdfa', mid: '#67e8f9', dark: '#a855f7', snout: '#cffafe', leg: '#38bdf8', legBack: '#7c3aed', outline: '#4c1d95',
    sparkleSkin: true
  },
  // Seasonal Christmas colors
  color_cocoa: {
    id: 'color_cocoa', slot: 'color', name: 'Hot Cocoa Pig', icon: '☕', rarity: 'common',
    light: '#f5e1ce', mid: '#8b5a3c', dark: '#4a2c1a', snout: '#d4a684', leg: '#73482f', legBack: '#4a2c1a', outline: '#331c0f',
    seasonal: 'christmas'
  },
  color_gingerbread: {
    id: 'color_gingerbread', slot: 'color', name: 'Gingerbread Pig', icon: '🍪', rarity: 'epic',
    light: '#e6b88a', mid: '#d09768ff', dark: '#945c2eff', snout: '#d99b66', leg: '#a16230', legBack: '#6b3e1a', outline: '#522e12',
    seasonal: 'christmas'
  },
  color_frost: {
    id: 'color_frost', slot: 'color', name: 'Frosted Ice Pig', icon: '🧊', rarity: 'legendary',
    light: '#f0f9ff', mid: '#bae6fd', dark: '#0284c7', snout: '#e0f2fe', leg: '#7dd3fc', legBack: '#0369a1', outline: '#075985',
    sparkleSkin: true,
    seasonal: 'christmas'
  }
};

export const COSTUME_ITEMS = [
  // Starter
  PIG_COLORS.color_pink,

  // === HATS ===
  { id: 'hat_bow', slot: 'hat', name: 'Pink Bow', icon: '🎀', rarity: 'common' },
  { id: 'hat_cap', slot: 'hat', name: 'Chill Cap', icon: '🧢', rarity: 'common' },
  { id: 'hat_beanie', slot: 'hat', name: 'Cozy Beanie', icon: '🧶', rarity: 'common' },
  { id: 'hat_sprout', slot: 'hat', name: 'Tiny Sprout', icon: '🌱', rarity: 'common' },
  { id: 'hat_cherry', slot: 'hat', name: 'Twin Cherries', icon: '🍒', rarity: 'common' },
  { id: 'hat_bandana', slot: 'hat', name: 'Street Bandana', icon: '🎸', rarity: 'common' },
  { id: 'hat_mushroom', slot: 'hat', name: 'Toadstool Cap', icon: '🍄', rarity: 'common' },
  { id: 'hat_antenna', slot: 'hat', name: 'Alien Antennae', icon: '👽', rarity: 'common' },
  { id: 'hat_sleepcap', slot: 'hat', name: 'Sleepy Nightcap', icon: '🌙', rarity: 'rare' },
  { id: 'hat_beret', slot: 'hat', name: 'Strawberry Beret', icon: '🍓', rarity: 'rare' },
  { id: 'hat_strawberry_cap', slot: 'hat', name: 'Berry Leaf Cap', icon: '🌿', rarity: 'rare' },
  { id: 'hat_headphones', slot: 'hat', name: 'Studio Headphones', icon: '🎧', rarity: 'rare' },
  { id: 'hat_bucket', slot: 'hat', name: 'Denim Bucket', icon: '🪣', rarity: 'rare' },
  { id: 'hat_flower_crown', slot: 'hat', name: 'Daisy Flower Crown', icon: '🌼', rarity: 'rare' },
  { id: 'hat_astro', slot: 'hat', name: 'Astronaut Helmet', icon: '👩‍🚀', rarity: 'rare' },
  { id: 'hat_whipped_cream', slot: 'hat', name: 'Whipped Cream Swirl', icon: '🍦', rarity: 'epic' },
  { id: 'hat_frog', slot: 'hat', name: 'Frog Bucket Hat', icon: '🐸', rarity: 'epic' },
  { id: 'hat_cat', slot: 'hat', name: 'Cat Ears', icon: '🐱', rarity: 'epic' },
  { id: 'hat_wizard', slot: 'hat', name: 'Wizard Hat', icon: '🧙', rarity: 'epic' },
  { id: 'hat_witch', slot: 'hat', name: 'Starlight Beret', icon: '🌙', rarity: 'epic' },
  { id: 'hat_crown', slot: 'hat', name: 'Royal Crown', icon: '👑', rarity: 'legendary' },
  { id: 'hat_halo', slot: 'hat', name: 'Angel Halo', icon: '👼', rarity: 'legendary' },
  { id: 'hat_unicorn', slot: 'hat', name: 'Unicorn Horn', icon: '🦄', rarity: 'legendary' },
  { id: 'hat_diamond_crown', slot: 'hat', name: 'Diamond Tiara', icon: '💎', rarity: 'mythic' },
  { id: 'hat_cosmic_halo', slot: 'hat', name: 'Cosmic Halo', icon: '🪐', rarity: 'mythic' },

  // Seasonal Christmas Hats
  { id: 'hat_santa', slot: 'hat', name: 'Santa Hat', icon: '🎅', rarity: 'common', seasonal: 'christmas' },
  { id: 'hat_elf', slot: 'hat', name: 'Elf Hat', icon: '🧝', rarity: 'common', seasonal: 'christmas' },
  { id: 'hat_antlers', slot: 'hat', name: 'Reindeer Antlers', icon: '🦌', rarity: 'rare', seasonal: 'christmas' },
  { id: 'hat_snowman', slot: 'hat', name: 'Snowman Top Hat', icon: '🎩', rarity: 'epic', seasonal: 'christmas' },
  { id: 'hat_frost_crown', slot: 'hat', name: 'Frost Monarch Crown', icon: '❄️', rarity: 'mythic', seasonal: 'christmas' },

  // === FACE / GLASSES ===
  { id: 'face_specs', slot: 'face', name: 'Round Specs', icon: '👓', rarity: 'common' },
  { id: 'face_blush', slot: 'face', name: 'Star Sticker', icon: '⭐', rarity: 'common' },
  { id: 'face_bandaid', slot: 'face', name: 'Cute Bandage', icon: '🩹', rarity: 'common' },
  { id: 'face_sprinkles', slot: 'face', name: 'Sugar Sprinkles', icon: '🍬', rarity: 'common' },
  { id: 'face_freckles', slot: 'face', name: 'Fairy Dust Cheek', icon: '✨', rarity: 'common' },
  { id: 'face_crescent', slot: 'face', name: 'Moon Cheek Mark', icon: '🌙', rarity: 'common' },
  { id: 'face_sleepmask', slot: 'face', name: 'Plush Sleep Mask', icon: '😴', rarity: 'rare' },
  { id: 'face_shades', slot: 'face', name: 'Cool Shades', icon: '🕶️', rarity: 'rare' },
  { id: 'face_monocle', slot: 'face', name: 'Gold Monocle', icon: '🧐', rarity: 'rare' },
  { id: 'face_hearts', slot: 'face', name: 'Heart Glasses', icon: '🩷', rarity: 'epic' },
  { id: 'face_eclipse', slot: 'face', name: 'Eclipse Shades', icon: '🕶️', rarity: 'epic' },
  { id: 'face_visor', slot: 'face', name: 'Cyber Visor', icon: '🤖', rarity: 'legendary' },
  { id: 'face_star_eyes', slot: 'face', name: 'Starlight Eyes', icon: '🤩', rarity: 'mythic' },

  // Seasonal Christmas Face
  { id: 'face_snow_blush', slot: 'face', name: 'Snowflake Cheek', icon: '❄️', rarity: 'common', seasonal: 'christmas' },
  { id: 'face_rudolph', slot: 'face', name: 'Glowing Rudolph Nose', icon: '🔴', rarity: 'rare', seasonal: 'christmas' },

  // === ACCESSORIES / OUTFITS ===
  { id: 'acc_scarf', slot: 'accessory', name: 'Cozy Scarf', icon: '🧣', rarity: 'common' },
  { id: 'acc_collar', slot: 'accessory', name: 'Bell Collar', icon: '🔔', rarity: 'common' },
  { id: 'acc_apron', slot: 'accessory', name: 'Café Apron', icon: '🧁', rarity: 'common' },
  { id: 'acc_satchel', slot: 'accessory', name: 'Potion Pouch', icon: '🧪', rarity: 'common' },
  { id: 'acc_star_collar', slot: 'accessory', name: 'Starlight Ribbon', icon: '⭐', rarity: 'common' },
  { id: 'acc_bowtie', slot: 'accessory', name: 'Red Bowtie', icon: '🎀', rarity: 'rare' },
  { id: 'acc_backpack', slot: 'accessory', name: 'Mini Backpack', icon: '🎒', rarity: 'rare' },
  { id: 'acc_leaf_cape', slot: 'accessory', name: 'Woodland Cloak', icon: '🍃', rarity: 'rare' },
  { id: 'acc_jetpack', slot: 'accessory', name: 'Mini Jetpack', icon: '🚀', rarity: 'rare' },
  { id: 'acc_blanket', slot: 'accessory', name: 'Patchwork Blanket', icon: '🛏️', rarity: 'epic' },
  { id: 'acc_chain', slot: 'accessory', name: 'Gold Chain', icon: '⛓️', rarity: 'epic' },
  { id: 'acc_cape', slot: 'accessory', name: 'Royal Cape', icon: '🦸', rarity: 'epic' },
  { id: 'acc_wings', slot: 'accessory', name: 'Angel Wings', icon: '🪽', rarity: 'legendary' },
  { id: 'acc_phoenix', slot: 'accessory', name: 'Phoenix Wings', icon: '🔥', rarity: 'mythic' },

  // Seasonal Christmas Accessories
  { id: 'acc_ribbon', slot: 'accessory', name: 'Gift Ribbon Bow', icon: '🎁', rarity: 'common', seasonal: 'christmas' },
  { id: 'acc_peppermint', slot: 'accessory', name: 'Peppermint Scarf', icon: '🍬', rarity: 'rare', seasonal: 'christmas' },
  { id: 'acc_lights', slot: 'accessory', name: 'Festive Fairy Lights', icon: '🎄', rarity: 'epic', seasonal: 'christmas' },

  // === COLORS ===
  PIG_COLORS.color_peach,
  PIG_COLORS.color_vanilla_milk,
  PIG_COLORS.color_oat_milk,
  PIG_COLORS.color_denim,
  PIG_COLORS.color_moss,
  PIG_COLORS.color_moonstone,
  PIG_COLORS.color_banana_milk,
  PIG_COLORS.color_blueberry_milk,
  PIG_COLORS.color_matcha,
  PIG_COLORS.color_rose_quartz,
  PIG_COLORS.color_comet,
  PIG_COLORS.color_strawberry,
  PIG_COLORS.color_taro_milk,
  PIG_COLORS.color_mango_milk,
  PIG_COLORS.color_cloud,
  PIG_COLORS.color_midnight,
  PIG_COLORS.color_lavender,
  PIG_COLORS.color_nebula_rose,
  PIG_COLORS.color_buttercream,
  PIG_COLORS.color_sakura_milk,
  PIG_COLORS.color_boba_milk,
  PIG_COLORS.color_gold,
  PIG_COLORS.color_plushie,
  PIG_COLORS.color_strawberry_shortcake,
  PIG_COLORS.color_cotton_candy,
  PIG_COLORS.color_galaxy,
  PIG_COLORS.color_crystal,
  PIG_COLORS.color_cocoa,
  PIG_COLORS.color_gingerbread,
  PIG_COLORS.color_frost,

  // === AURAS / BACKDROPS ===
  { id: 'aura_hearts', slot: 'aura', name: 'Floating Hearts', icon: '💕', rarity: 'rare' },
  { id: 'aura_sparkles', slot: 'aura', name: 'Starry Sparkles', icon: '✨', rarity: 'rare' },
  { id: 'aura_fireflies', slot: 'aura', name: 'Enchanted Fireflies', icon: '🪲', rarity: 'rare' },
  { id: 'aura_blossoms', slot: 'aura', name: 'Sakura Petals', icon: '🌸', rarity: 'epic' },
  { id: 'aura_meteors', slot: 'aura', name: 'Meteor Shower', icon: '☄️', rarity: 'epic' },
  { id: 'aura_clouds', slot: 'aura', name: 'Fluffy Cloud Nap', icon: '☁️', rarity: 'legendary' },
  { id: 'aura_milk_bubbles', slot: 'aura', name: 'Creamy Milk Bubbles', icon: '🫧', rarity: 'legendary' },
  { id: 'aura_neon', slot: 'aura', name: 'Neon Street Glow', icon: '🪩', rarity: 'legendary' },
  { id: 'aura_rainbow', slot: 'aura', name: 'Rainbow Glow', icon: '🌈', rarity: 'legendary' },
  { id: 'aura_saturn', slot: 'aura', name: 'Saturn Orbit', icon: '🪐', rarity: 'mythic' },

  // Seasonal Christmas Auras
  { id: 'aura_reindeer', slot: 'aura', name: 'Reindeer Sleigh Night', icon: '🦌', rarity: 'rare', seasonal: 'christmas' },
  { id: 'aura_snow', slot: 'aura', name: 'Falling Snow', icon: '🌨️', rarity: 'legendary', seasonal: 'christmas' },
  { id: 'aura_aurora', slot: 'aura', name: 'Winter Aurora', icon: '🌌', rarity: 'mythic', seasonal: 'christmas' }
];

export const ITEM_BY_ID = Object.fromEntries(COSTUME_ITEMS.map((i) => [i.id, i]));

export const COSTUME_PACKS = [
  {
    id: 'pack_christmas_2026',
    name: 'Holiday Limited Pack',
    icon: '🎄',
    coins: 55,
    desc: '100% exclusive Limited Edition holiday skins, Reindeer Sleigh backdrop & Winter Aurora!',
    accent: '#ef4444',
    seasonal: true,
    expiresAt: '2027-01-01T00:00:00',
    rarityWeights: { common: 73.0, rare: 23.1, epic: 2.7, legendary: 0.82, mythic: 0.38 },
    pool: [
      'hat_santa', 'hat_elf', 'face_snow_blush', 'acc_ribbon', 'color_cocoa',
      'hat_antlers', 'face_rudolph', 'acc_peppermint', 'aura_reindeer',
      'hat_snowman', 'acc_lights', 'color_gingerbread',
      'color_frost', 'aura_snow',
      'hat_frost_crown', 'aura_aurora'
    ]
  },
  {
    id: 'pack_cozy',
    name: 'Cozy Pack',
    icon: '🎒',
    coins: 30,
    desc: 'Comfy sleepwear, patchwork blankets, Honey Butter & Mythic Velvet Plushie + Starlight Eyes!',
    accent: '#34d399',
    rarityWeights: { common: 75.5, rare: 21.5, epic: 2.2, legendary: 0.6, mythic: 0.2 },
    pool: [
      'hat_bow', 'hat_beanie', 'acc_scarf', 'color_peach', 'face_bandaid',
      'acc_backpack', 'aura_hearts', 'hat_sleepcap', 'face_sleepmask',
      'face_hearts', 'color_cloud', 'acc_blanket',
      'color_buttercream', 'aura_clouds',
      'face_star_eyes', 'color_plushie'
    ]
  },
  {
    id: 'pack_milk_cafe',
    name: 'Sweet Milk Café',
    icon: '🍓',
    coins: 45,
    desc: 'Strawberry Milk, Taro, Banana, Sakura, Boba & Mythic Shortcake + Cotton Candy!',
    accent: '#fb7185',
    rarityWeights: { common: 73.5, rare: 22.8, epic: 2.6, legendary: 0.75, mythic: 0.35 },
    pool: [
      'color_vanilla_milk', 'color_oat_milk', 'acc_apron', 'hat_cherry', 'face_sprinkles',
      'color_banana_milk', 'color_blueberry_milk', 'color_matcha', 'hat_strawberry_cap', 'hat_beret',
      'color_strawberry', 'color_taro_milk', 'color_mango_milk', 'hat_whipped_cream',
      'color_sakura_milk', 'color_boba_milk', 'aura_milk_bubbles',
      'color_strawberry_shortcake', 'color_cotton_candy'
    ]
  },
  {
    id: 'pack_drip',
    name: 'Style Pack',
    icon: '🕶️',
    coins: 55,
    desc: 'Streetwear, frog hat, shades, Neon Glow & Mythic Crystal Prism + Diamond Tiara!',
    accent: '#818cf8',
    rarityWeights: { common: 72.5, rare: 23.6, epic: 2.7, legendary: 0.82, mythic: 0.38 },
    pool: [
      'hat_cap', 'face_specs', 'acc_collar', 'hat_bandana', 'color_denim',
      'hat_headphones', 'hat_bucket', 'face_shades', 'face_monocle', 'acc_bowtie',
      'hat_frog', 'hat_cat', 'acc_chain', 'color_midnight',
      'face_visor', 'aura_neon',
      'color_crystal', 'hat_diamond_crown'
    ]
  },
  {
    id: 'pack_fantasy',
    name: 'Fantasy Pack',
    icon: '🦄',
    coins: 70,
    desc: 'Enchanted woodland gear, wizard hats, royal crowns, angel wings & Mythic Phoenix Wings!',
    accent: '#c084fc',
    rarityWeights: { common: 72.0, rare: 23.9, epic: 2.8, legendary: 0.88, mythic: 0.42 },
    pool: [
      'hat_sprout', 'hat_mushroom', 'face_freckles', 'acc_satchel', 'color_moss',
      'hat_flower_crown', 'acc_leaf_cape', 'aura_fireflies', 'color_rose_quartz',
      'hat_wizard', 'acc_cape', 'color_lavender', 'aura_blossoms',
      'hat_crown', 'hat_unicorn', 'acc_wings', 'aura_rainbow',
      'acc_phoenix'
    ]
  },
  {
    id: 'pack_cosmic',
    name: 'Cosmic Pack',
    icon: '🪐',
    coins: 85,
    desc: 'Astronaut gear, meteor showers, Golden Pig & Mythic Galaxy Nebula, Cosmic Halo + Saturn!',
    accent: '#f43f5e',
    rarityWeights: { common: 71.5, rare: 24.2, epic: 2.9, legendary: 0.95, mythic: 0.45 },
    pool: [
      'face_blush', 'hat_antenna', 'acc_star_collar', 'color_moonstone', 'face_crescent',
      'aura_sparkles', 'hat_astro', 'acc_jetpack', 'color_comet',
      'hat_witch', 'face_eclipse', 'color_nebula_rose', 'aura_meteors',
      'color_gold', 'hat_halo',
      'color_galaxy', 'hat_cosmic_halo', 'aura_saturn'
    ]
  }
];

export function isPackAvailable(pack, now = new Date()) {
  if (!pack.expiresAt) return true;
  return now.getTime() < new Date(pack.expiresAt).getTime();
}

export function getPackTimeLeftLabel(pack, now = new Date()) {
  if (!pack.expiresAt) return '';
  const diffMs = new Date(pack.expiresAt).getTime() - now.getTime();
  if (diffMs <= 0) return 'Expired';
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const hrs = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days >= 1) return `${days}d ${hrs}h left`;
  return `${Math.max(1, hrs)}h left`;
}

/**
 * Returns tier-level drop probabilities (%) for a pack across its full pool.
 */
export function getPackTierOdds(pack) {
  const candidates = pack.pool
    .map((id) => ITEM_BY_ID[id])
    .filter(Boolean);

  const byTier = new Map();
  for (const item of candidates) {
    const arr = byTier.get(item.rarity) || [];
    arr.push(item);
    byTier.set(item.rarity, arr);
  }

  const tierWeights = pack.rarityWeights || {};
  let totalTierWeight = 0;
  for (const rarity of byTier.keys()) {
    totalTierWeight += tierWeights[rarity] ?? RARITY_META[rarity]?.weight ?? 10;
  }

  const tierOdds = new Map();
  if (totalTierWeight <= 0) return tierOdds;

  for (const rarity of RARITY_ORDER) {
    if (!byTier.has(rarity)) continue;
    const tw = tierWeights[rarity] ?? RARITY_META[rarity]?.weight ?? 10;
    tierOdds.set(rarity, (tw / totalTierWeight) * 100);
  }
  return tierOdds;
}

/**
 * Computes exact drop odds (%) for each item in a pack
 * by splitting each rarity tier's probability evenly across all items in that tier.
 */
export function getPackDropOdds(pack) {
  const candidates = pack.pool
    .map((id) => ITEM_BY_ID[id])
    .filter(Boolean);

  if (candidates.length === 0) return new Map();

  const byTier = new Map();
  for (const item of candidates) {
    const arr = byTier.get(item.rarity) || [];
    arr.push(item);
    byTier.set(item.rarity, arr);
  }

  const tierOdds = getPackTierOdds(pack);
  const odds = new Map();
  for (const [rarity, items] of byTier.entries()) {
    const perItem = (tierOdds.get(rarity) || 0) / items.length;
    for (const item of items) {
      odds.set(item.id, perItem);
    }
  }
  return odds;
}

function secureRandomUnit() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      globalThis.crypto.getRandomValues(arr);
      return arr[0] / 4294967296;
    }
  } catch (_) {}
  return Math.random();
}

/**
 * Rolls one item from a pack using exact tier probabilities, then uniform choice
 * within the rolled tier. Optional `recentPullIds` breaks 3-in-a-row streaks on the
 * exact same item without altering rarity tier probabilities.
 */
export function rollPackItem(pack, options = {}) {
  const candidates = pack.pool
    .map((id) => ITEM_BY_ID[id])
    .filter(Boolean);

  if (candidates.length === 0) return null;

  const byTier = new Map();
  for (const item of candidates) {
    const arr = byTier.get(item.rarity) || [];
    arr.push(item);
    byTier.set(item.rarity, arr);
  }

  const tierOdds = getPackTierOdds(pack);
  const tiers = [...tierOdds.entries()];
  const totalPct = tiers.reduce((sum, [, pct]) => sum + pct, 0);

  let r = secureRandomUnit() * totalPct;
  let chosenRarity = tiers[tiers.length - 1][0];
  for (const [rarity, pct] of tiers) {
    r -= pct;
    if (r <= 0) {
      chosenRarity = rarity;
      break;
    }
  }

  let tierItems = byTier.get(chosenRarity) || candidates;
  const recent = Array.isArray(options.recentPullIds) ? options.recentPullIds : [];
  const streakItemId = recent.length >= 2 && recent[0] === recent[1] ? recent[0] : null;
  if (streakItemId && tierItems.length > 1) {
    const filtered = tierItems.filter((item) => item.id !== streakItemId);
    if (filtered.length > 0) tierItems = filtered;
  }

  const idx = Math.min(tierItems.length - 1, Math.floor(secureRandomUnit() * tierItems.length));
  return tierItems[idx];
}

export const DUPLICATE_SELL_MULT = {
  common: 0.5,
  rare: 1.0,
  epic: 2.0,
  legendary: 5.0,
  mythic: 20.0
};

export function getDuplicateSellValue(packCoins, rarity = 'common') {
  const base = Number(packCoins) || 30;
  const mult = DUPLICATE_SELL_MULT[rarity] ?? DUPLICATE_SELL_MULT.common;
  return Math.max(1, Math.round(base * mult));
}

// ===========================================================================
// Daily Direct-Buy Shop (3 rotating guaranteed items/day, scaled premium price)
// ===========================================================================
// Multiplier over the item's Closet / sell-back value (scales 2.5x -> 4.0x by rarity)
export const DIRECT_SHOP_VALUE_MULT = {
  common: 2.5,
  rare: 2.85,
  epic: 3.25,
  legendary: 3.6,
  mythic: 4.0
};

export function getPackForItem(itemId) {
  return COSTUME_PACKS.find((p) => p.pool.includes(itemId)) || null;
}

export function getItemClosetWorth(itemId) {
  if (!itemId || itemId === 'color_pink') return 0;
  const item = ITEM_BY_ID[itemId];
  const pack = getPackForItem(itemId);
  if (!item || !pack) return 0;
  return getDuplicateSellValue(pack.coins, item.rarity);
}

export function calculateClosetWorth(gamification) {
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
    const worth = getItemClosetWorth(id);
    if (worth <= 0) continue;
    const rawCount = Number(counts[id]);
    const qty = Number.isFinite(rawCount) && rawCount >= 1 ? Math.min(999, Math.floor(rawCount)) : 1;
    total += worth * qty;
  }
  return Math.max(0, Math.round(total));
}

/**
 * Guaranteed direct-buy price for a specific item: 2.5x (Common) to 4.0x (MYTHIC)
 * of the item's Closet value, naturally scaling with both source pack cost and rarity.
 */
export function getDirectShopPrice(itemId) {
  const item = ITEM_BY_ID[itemId];
  const pack = getPackForItem(itemId);
  const basePackCoins = pack ? pack.coins : 45;
  const rarity = item ? item.rarity : 'common';
  const itemWorth = getItemClosetWorth(itemId) || getDuplicateSellValue(basePackCoins, rarity);
  const mult = DIRECT_SHOP_VALUE_MULT[rarity] ?? DIRECT_SHOP_VALUE_MULT.common;
  const raw = itemWorth * mult;
  const rounded = Math.round(raw / 5) * 5;
  // Always strictly higher than a single pack roll
  return Math.max(basePackCoins + 5, rounded);
}

function hashSeedString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function createSeededRng(seedStr) {
  let a = hashSeedString(seedStr) || 0x6d2b79f5;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeightedTier(rng, weightList) {
  const total = weightList.reduce((sum, [, w]) => sum + w, 0);
  let r = rng() * total;
  for (const [tier, w] of weightList) {
    r -= w;
    if (r <= 0) return tier;
  }
  return weightList[weightList.length - 1][0];
}

/**
 * Deterministically picks 3 unique items for the given local dateKey (YYYY-MM-DD):
 *  - Slot 1: Common (65%) or Rare (35%)
 *  - Slot 2: Rare (55%) or Epic (45%)
 *  - Slot 3: Rare (32%), Epic (40%), Legendary (22%), or MYTHIC (6%)
 */
export function getDailyFeaturedShop(dateKey, now = new Date()) {
  const availablePacks = COSTUME_PACKS.filter((p) => isPackAvailable(p, now));
  const poolEntries = [];
  const seen = new Set();

  for (const pack of availablePacks) {
    for (const id of pack.pool) {
      if (id === 'color_pink' || seen.has(id)) continue;
      const item = ITEM_BY_ID[id];
      if (!item) continue;
      seen.add(id);
      poolEntries.push({ item, pack });
    }
  }

  const byRarity = new Map();
  for (const entry of poolEntries) {
    const arr = byRarity.get(entry.item.rarity) || [];
    arr.push(entry);
    byRarity.set(entry.item.rarity, arr);
  }

  const rng = createSeededRng(`piggy-daily-shop-v1:${dateKey}`);
  const slotPlans = [
    [['common', 65], ['rare', 35]],
    [['rare', 55], ['epic', 45]],
    [['rare', 32], ['epic', 40], ['legendary', 22], ['mythic', 6]]
  ];

  const chosenIds = new Set();
  const offers = [];

  for (let i = 0; i < slotPlans.length; i++) {
    const preferredRarity = pickWeightedTier(rng, slotPlans[i]);
    const preferredPool = (byRarity.get(preferredRarity) || []).filter((e) => !chosenIds.has(e.item.id));
    const fallbackPool = poolEntries.filter((e) => !chosenIds.has(e.item.id));
    const candidates = preferredPool.length > 0 ? preferredPool : fallbackPool;
    if (candidates.length === 0) continue;

    const picked = candidates[Math.floor(rng() * candidates.length)];
    chosenIds.add(picked.item.id);
    offers.push({
      slotIndex: i,
      item: picked.item,
      pack: picked.pack,
      rarity: picked.item.rarity,
      price: getDirectShopPrice(picked.item.id)
    });
  }

  // Sort left-to-right from lower to higher rarity so the spotlight item shines on the right
  offers.sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
  return offers;
}

export function getDailyShopResetLabel(now = new Date()) {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const hrs = Math.floor(diffMs / (60 * 60 * 1000));
  const mins = Math.floor((diffMs % (60 * 60 * 1000)) / (60 * 1000));
  if (hrs >= 1) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

// ===========================================================================
// SVG Layer Renderers
// ===========================================================================
function renderAuraLayer(auraId) {
  if (auraId === 'aura_sparkles') {
    return `
      <g class="pig-aura-float">
        <path d="M18 22 L20 16 L22 22 L28 24 L22 26 L20 32 L18 26 L12 24 Z" fill="#fde047" opacity="0.92" />
        <path d="M102 20 L103.5 15 L105 20 L110 21.5 L105 23 L103.5 28 L102 23 L97 21.5 Z" fill="#fef08a" opacity="0.85" />
        <circle cx="24" cy="78" r="2.2" fill="#fde047" opacity="0.8" />
        <circle cx="106" cy="78" r="2" fill="#f9a8d4" opacity="0.8" />
      </g>
    `;
  }
  if (auraId === 'aura_hearts') {
    return `
      <g class="pig-aura-float">
        <path d="M20 26 C15 22, 15 17, 18.5 17 C20 17, 20 18.5, 20 18.5 C20 18.5, 20 17, 21.5 17 C25 17, 25 22, 20 26 Z" fill="#fb7185" opacity="0.9" />
        <path d="M102 28 C98 25, 98 21, 100.8 21 C102 21, 102 22, 102 22 C102 22, 102 21, 103.2 21 C106 21, 106 25, 102 28 Z" fill="#f472b6" opacity="0.85" />
        <path d="M22 80 C19 77, 19 74, 21 74 C22 74, 22 75, 22 75 C22 75, 22 74, 23 74 C25 74, 25 77, 22 80 Z" fill="#fda4af" opacity="0.85" />
      </g>
    `;
  }
  if (auraId === 'aura_blossoms') {
    return `
      <g class="pig-aura-float">
        <ellipse cx="20" cy="24" rx="4.5" ry="2.6" transform="rotate(-25 20 24)" fill="#fbcfe8" />
        <ellipse cx="104" cy="28" rx="4.2" ry="2.4" transform="rotate(30 104 28)" fill="#f9a8d4" />
        <ellipse cx="18" cy="76" rx="4" ry="2.2" transform="rotate(20 18 76)" fill="#fbcfe8" />
        <ellipse cx="105" cy="78" rx="3.8" ry="2.2" transform="rotate(-35 105 78)" fill="#f472b6" opacity="0.85" />
        <circle cx="32" cy="18" r="2" fill="#fbcfe8" />
      </g>
    `;
  }
  if (auraId === 'aura_milk_bubbles') {
    return `
      <g class="pig-aura-float">
        <circle cx="19" cy="26" r="6" fill="#ffe4ef" stroke="#fda4af" stroke-width="1.3" opacity="0.9" />
        <circle cx="17" cy="24" r="1.6" fill="#ffffff" />
        <circle cx="103" cy="24" r="5" fill="#fff7ed" stroke="#f9a8d4" stroke-width="1.2" opacity="0.9" />
        <circle cx="101.4" cy="22.4" r="1.4" fill="#ffffff" />
        <circle cx="16" cy="74" r="4.2" fill="#fce7f3" stroke="#f472b6" stroke-width="1.1" opacity="0.85" />
        <circle cx="106" cy="76" r="5.5" fill="#ffe4ef" stroke="#fb7185" stroke-width="1.2" opacity="0.88" />
        <circle cx="104.2" cy="74" r="1.5" fill="#ffffff" />
        <circle cx="32" cy="15" r="2.8" fill="#ffffff" opacity="0.8" />
      </g>
    `;
  }
  if (auraId === 'aura_clouds') {
    return `
      <g class="pig-aura-float" opacity="0.9">
        <g fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1">
          <circle cx="18" cy="26" r="6" />
          <circle cx="25" cy="23" r="7" />
          <circle cx="32" cy="26" r="5.5" />
        </g>
        <g fill="#e0f2fe" stroke="#bae6fd" stroke-width="1">
          <circle cx="94" cy="24" r="5.5" />
          <circle cx="101" cy="22" r="6.5" />
          <circle cx="108" cy="25" r="5" />
        </g>
        <text x="16" y="76" font-size="9" font-weight="800" fill="#a5b4fc">z</text>
        <text x="23" y="68" font-size="11" font-weight="800" fill="#c4b5fd">Z</text>
      </g>
    `;
  }
  if (auraId === 'aura_neon') {
    return `
      <g class="pig-aura-float">
        <circle cx="60" cy="56" r="45" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-dasharray="10 6" opacity="0.72" />
        <circle cx="60" cy="56" r="39" fill="none" stroke="#f472b6" stroke-width="2" stroke-dasharray="6 8" opacity="0.72" />
        <circle cx="18" cy="24" r="2.6" fill="#22d3ee" />
        <circle cx="104" cy="26" r="2.6" fill="#f472b6" />
        <circle cx="104" cy="80" r="2.2" fill="#a855f7" />
      </g>
    `;
  }
  if (auraId === 'aura_fireflies') {
    return `
      <g class="pig-aura-float">
        <circle cx="19" cy="28" r="5" fill="#bef264" opacity="0.28" />
        <circle cx="19" cy="28" r="2.2" fill="#fef08a" />
        <circle cx="103" cy="24" r="5.5" fill="#fde047" opacity="0.28" />
        <circle cx="103" cy="24" r="2.4" fill="#fef9c3" />
        <circle cx="22" cy="78" r="4.5" fill="#86efac" opacity="0.3" />
        <circle cx="22" cy="78" r="2" fill="#ecfccb" />
        <circle cx="105" cy="72" r="4.8" fill="#fde047" opacity="0.28" />
        <circle cx="105" cy="72" r="2.1" fill="#fef08a" />
        <circle cx="34" cy="14" r="1.6" fill="#bef264" />
      </g>
    `;
  }
  if (auraId === 'aura_meteors') {
    return `
      <g class="pig-aura-float">
        <line x1="10" y1="24" x2="32" y2="14" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" opacity="0.75" />
        <circle cx="32" cy="14" r="2.4" fill="#e0f2fe" />
        <line x1="88" y1="18" x2="112" y2="9" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" opacity="0.82" />
        <circle cx="88" cy="18" r="2.6" fill="#fef9c3" />
        <line x1="12" y1="78" x2="30" y2="70" stroke="#c084fc" stroke-width="2" stroke-linecap="round" opacity="0.7" />
        <circle cx="12" cy="78" r="2.1" fill="#f3e8ff" />
        <circle cx="104" cy="76" r="2" fill="#38bdf8" opacity="0.85" />
      </g>
    `;
  }
  if (auraId === 'aura_rainbow') {
    return `
      <g opacity="0.6">
        <path d="M12 68 A48 48 0 0 1 108 68" fill="none" stroke="#f87171" stroke-width="3.5" stroke-linecap="round" />
        <path d="M16 68 A44 44 0 0 1 104 68" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round" />
        <path d="M20 68 A40 40 0 0 1 100 68" fill="none" stroke="#34d399" stroke-width="3.5" stroke-linecap="round" />
        <path d="M24 68 A36 36 0 0 1 96 68" fill="none" stroke="#60a5fa" stroke-width="3.5" stroke-linecap="round" />
      </g>
    `;
  }
  if (auraId === 'aura_saturn') {
    return `
      <g class="pig-aura-float">
        <ellipse cx="60" cy="58" rx="54" ry="18" transform="rotate(-14 60 58)" fill="none" stroke="#a855f7" stroke-width="2.5" stroke-dasharray="6 4" opacity="0.7" />
        <circle cx="15" cy="46" r="4.5" fill="#38bdf8" />
        <circle cx="107" cy="42" r="3.2" fill="#fde047" />
        <circle cx="24" cy="18" r="2.2" fill="#f472b6" />
        <circle cx="96" cy="84" r="2.4" fill="#c084fc" />
      </g>
    `;
  }
  if (auraId === 'aura_reindeer') {
    return `
      <g class="pig-aura-float">
        <!-- Cozy winter night moon & stardust trail -->
        <circle cx="99" cy="20" r="9" fill="#fef08a" opacity="0.88" />
        <circle cx="102.5" cy="18" r="7.5" fill="#1e293b" opacity="0.28" />
        <path d="M10 34 Q42 16 86 24" fill="none" stroke="#fde047" stroke-width="1.6" stroke-dasharray="3 4" opacity="0.8" />
        <!-- Tiny leaping reindeer silhouette -->
        <g transform="translate(15, 16) scale(0.85)" fill="#b45309" stroke="#78350f" stroke-width="0.7">
          <ellipse cx="10" cy="12" rx="6.5" ry="3.4" transform="rotate(-12 10 12)" />
          <circle cx="17" cy="8.5" r="2.6" />
          <circle cx="19.5" cy="8.2" r="1" fill="#ef4444" stroke="none" />
          <path d="M16 6 L14.5 2 M16 6 L17.8 2.2" fill="none" stroke="#92400e" stroke-width="1.1" stroke-linecap="round" />
          <path d="M6 14 L3 18 M13 13 L15.5 17" fill="none" stroke="#78350f" stroke-width="1.2" stroke-linecap="round" />
        </g>
        <!-- Pine tree tips & snow sparkles -->
        <polygon points="10,88 16,74 22,88" fill="#15803d" opacity="0.75" />
        <polygon points="98,88 105,72 112,88" fill="#15803d" opacity="0.75" />
        <circle cx="38" cy="14" r="1.6" fill="#fef9c3" opacity="0.9" />
        <circle cx="76" cy="12" r="1.4" fill="#e0f2fe" opacity="0.85" />
        <circle cx="108" cy="48" r="1.5" fill="#fef08a" opacity="0.8" />
      </g>
    `;
  }
  if (auraId === 'aura_snow') {
    return `
      <g class="pig-aura-float" fill="#e0f2fe" opacity="0.9">
        <circle cx="16" cy="22" r="3" />
        <circle cx="34" cy="14" r="2" />
        <circle cx="98" cy="18" r="2.8" />
        <circle cx="109" cy="38" r="2.2" />
        <circle cx="14" cy="64" r="2.4" />
        <circle cx="105" cy="76" r="2.6" />
        <circle cx="26" cy="84" r="2" />
      </g>
    `;
  }
  if (auraId === 'aura_aurora') {
    return `
      <g opacity="0.65" class="pig-aura-float">
        <path d="M6 34 Q36 6 66 26 T116 20" fill="none" stroke="#34d399" stroke-width="8" stroke-linecap="round" opacity="0.55" />
        <path d="M8 44 Q40 16 72 34 T114 30" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" opacity="0.55" />
        <path d="M12 52 Q46 24 78 40 T112 38" fill="none" stroke="#c084fc" stroke-width="5" stroke-linecap="round" opacity="0.55" />
        <circle cx="20" cy="16" r="1.8" fill="#fef08a" />
        <circle cx="102" cy="14" r="2" fill="#fef08a" />
      </g>
    `;
  }
  return '';
}

function renderHatLayer(hatId) {
  if (hatId === 'hat_bow') {
    return `
      <g transform="translate(65, 29) rotate(8)">
        <path d="M0 0 C-10 -8, -14 5, -2 4 Z" fill="#ec4899" stroke="#be185d" stroke-width="1.2" />
        <path d="M0 0 C10 -8, 14 5, 2 4 Z" fill="#f472b6" stroke="#be185d" stroke-width="1.2" />
        <circle cx="0" cy="2" r="3.2" fill="#fbcfe8" stroke="#be185d" stroke-width="1.2" />
      </g>
    `;
  }
  if (hatId === 'hat_cap') {
    return `
      <g>
        <path d="M46 35 C48 20, 76 19, 80 34 Z" fill="#3b82f6" stroke="#1d4ed8" stroke-width="1.4" />
        <path d="M68 33 L94 35 C92 39, 76 39, 64 36 Z" fill="#2563eb" stroke="#1d4ed8" stroke-width="1.2" />
        <circle cx="63" cy="21" r="2.2" fill="#93c5fd" />
      </g>
    `;
  }
  if (hatId === 'hat_beanie') {
    return `
      <g>
        <path d="M46 35 C48 18, 78 18, 80 35 Z" fill="#f97316" stroke="#c2410c" stroke-width="1.3" />
        <rect x="44" y="31" width="38" height="6" rx="3" fill="#ea580c" stroke="#c2410c" stroke-width="1.2" />
        <circle cx="63" cy="17" r="4.5" fill="#fed7aa" stroke="#ea580c" stroke-width="1.2" />
      </g>
    `;
  }
  if (hatId === 'hat_sprout') {
    return `
      <g>
        <path d="M62 33 Q61 23 64 17" fill="none" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round" />
        <ellipse cx="56" cy="18" rx="6" ry="3.3" transform="rotate(-24 56 18)" fill="#4ade80" stroke="#15803d" stroke-width="1.2" />
        <ellipse cx="69" cy="18" rx="6" ry="3.3" transform="rotate(24 69 18)" fill="#22c55e" stroke="#15803d" stroke-width="1.2" />
      </g>
    `;
  }
  if (hatId === 'hat_cherry') {
    return `
      <g>
        <path d="M56 31 Q62 16 68 20 Q69 24 72 30" fill="none" stroke="#15803d" stroke-width="2" stroke-linecap="round" />
        <ellipse cx="70" cy="19" rx="5" ry="2.6" transform="rotate(-18 70 19)" fill="#4ade80" stroke="#15803d" stroke-width="1" />
        <circle cx="55" cy="31" r="5.2" fill="#e11d48" stroke="#9f1239" stroke-width="1.2" />
        <circle cx="71" cy="30" r="5.2" fill="#f43f5e" stroke="#9f1239" stroke-width="1.2" />
        <circle cx="53.5" cy="29.3" r="1.4" fill="#ffe4e6" />
        <circle cx="69.5" cy="28.3" r="1.4" fill="#ffe4e6" />
      </g>
    `;
  }
  if (hatId === 'hat_bandana') {
    return `
      <g>
        <path d="M46 37 Q64 28 82 36 L80 41 Q64 34 47 42 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.2" />
        <path d="M47 38 L37 33 L41 42 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.1" />
        <circle cx="48" cy="38" r="2.6" fill="#f87171" stroke="#991b1b" stroke-width="1" />
      </g>
    `;
  }
  if (hatId === 'hat_mushroom') {
    return `
      <g>
        <path d="M44 35 C45 17, 81 17, 82 35 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1.4" />
        <ellipse cx="63" cy="35" rx="19" ry="4" fill="#fef3c7" stroke="#d97706" stroke-width="1" />
        <circle cx="54" cy="26" r="3.2" fill="#ffffff" />
        <circle cx="65" cy="22" r="3.6" fill="#ffffff" />
        <circle cx="74" cy="28" r="2.8" fill="#ffffff" />
      </g>
    `;
  }
  if (hatId === 'hat_antenna') {
    return `
      <g>
        <path d="M55 34 Q50 22 46 16" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" />
        <path d="M71 34 Q76 22 80 16" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="46" cy="15" r="4.2" fill="#6ee7b7" stroke="#047857" stroke-width="1.2" />
        <circle cx="80" cy="15" r="4.2" fill="#6ee7b7" stroke="#047857" stroke-width="1.2" />
      </g>
    `;
  }
  if (hatId === 'hat_sleepcap') {
    return `
      <g>
        <path d="M46 35 C47 16, 72 13, 86 24 C77 25, 76 31, 78 35 Z" fill="#a78bfa" stroke="#6d28d9" stroke-width="1.3" />
        <rect x="44" y="31" width="36" height="5.5" rx="2.8" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.1" />
        <circle cx="87" cy="25" r="4.5" fill="#fef08a" stroke="#ca8a04" stroke-width="1" />
      </g>
    `;
  }
  if (hatId === 'hat_flower_crown') {
    return `
      <g>
        <path d="M47 34 Q64 28 81 34" fill="none" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
        <circle cx="52" cy="32" r="4.2" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.9" />
        <circle cx="52" cy="32" r="1.8" fill="#facc15" />
        <circle cx="63" cy="29" r="4.6" fill="#fbcfe8" stroke="#f472b6" stroke-width="0.9" />
        <circle cx="63" cy="29" r="2" fill="#fde047" />
        <circle cx="75" cy="32" r="4.2" fill="#fef08a" stroke="#eab308" stroke-width="0.9" />
        <circle cx="75" cy="32" r="1.8" fill="#fb923c" />
      </g>
    `;
  }
  if (hatId === 'hat_astro') {
    return `
      <g>
        <circle cx="76" cy="52" r="25" fill="rgba(186, 230, 253, 0.22)" stroke="#e2e8f0" stroke-width="2.4" />
        <path d="M60 36 A19 19 0 0 1 78 30" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.8" />
        <path d="M58 72 Q74 79 92 71" fill="none" stroke="#94a3b8" stroke-width="3.2" stroke-linecap="round" />
      </g>
    `;
  }
  if (hatId === 'hat_beret') {
    return `
      <g>
        <ellipse cx="62" cy="30" rx="19" ry="9" transform="rotate(-6 62 30)" fill="#f43f5e" stroke="#be123c" stroke-width="1.4" />
        <path d="M61 21 L63 15" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="54" cy="29" r="1.1" fill="#fde047" />
        <circle cx="64" cy="27" r="1.1" fill="#fde047" />
        <circle cx="71" cy="31" r="1.1" fill="#fde047" />
      </g>
    `;
  }
  if (hatId === 'hat_strawberry_cap') {
    return `
      <g>
        <path d="M46 34 C50 26, 56 26, 63 31 C70 26, 76 26, 80 34 C74 33, 69 36, 63 34 C57 36, 52 33, 46 34 Z" fill="#22c55e" stroke="#15803d" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M63 29 Q64 21 67 17" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="71" cy="24" r="4.5" fill="#fb7185" stroke="#be123c" stroke-width="1.1" />
        <circle cx="70" cy="23" r="0.8" fill="#fef08a" />
        <circle cx="72.5" cy="25" r="0.8" fill="#fef08a" />
      </g>
    `;
  }
  if (hatId === 'hat_whipped_cream') {
    return `
      <g>
        <ellipse cx="63" cy="32" rx="15" ry="5.5" fill="#fff7ed" stroke="#f9a8d4" stroke-width="1.3" />
        <ellipse cx="63" cy="26" rx="11" ry="5" fill="#ffffff" stroke="#fbcfe8" stroke-width="1.2" />
        <path d="M56 23 C58 14, 68 14, 70 23 Z" fill="#ffffff" stroke="#fbcfe8" stroke-width="1.2" />
        <circle cx="65" cy="14" r="4" fill="#f43f5e" stroke="#9f1239" stroke-width="1.1" />
        <circle cx="63.6" cy="12.7" r="1.1" fill="#ffe4ef" />
      </g>
    `;
  }
  if (hatId === 'hat_headphones') {
    return `
      <g>
        <path d="M41 44 C43 21, 82 21, 84 44" fill="none" stroke="#334155" stroke-width="4.2" stroke-linecap="round" />
        <rect x="36" y="42" width="9" height="16" rx="4.5" fill="#6366f1" stroke="#312e81" stroke-width="1.3" />
        <rect x="78" y="40" width="9" height="16" rx="4.5" fill="#6366f1" stroke="#312e81" stroke-width="1.3" />
      </g>
    `;
  }
  if (hatId === 'hat_bucket') {
    return `
      <g>
        <ellipse cx="63" cy="34" rx="23" ry="5.5" fill="#2563eb" stroke="#1e40af" stroke-width="1.3" />
        <path d="M47 33 L51 20 L75 20 L79 33 Z" fill="#60a5fa" stroke="#1e40af" stroke-width="1.3" stroke-linejoin="round" />
      </g>
    `;
  }
  if (hatId === 'hat_frog') {
    return `
      <g>
        <ellipse cx="64" cy="34" rx="22" ry="5.5" fill="#22c55e" stroke="#15803d" stroke-width="1.3" />
        <path d="M47 33 C49 20, 78 20, 81 33 Z" fill="#4ade80" stroke="#15803d" stroke-width="1.3" />
        <circle cx="55" cy="21" r="5" fill="#4ade80" stroke="#15803d" stroke-width="1.2" />
        <circle cx="73" cy="21" r="5" fill="#4ade80" stroke="#15803d" stroke-width="1.2" />
        <circle cx="55" cy="21" r="2.3" fill="#0f172a" />
        <circle cx="73" cy="21" r="2.3" fill="#0f172a" />
        <circle cx="55.8" cy="20.2" r="0.8" fill="#fff" />
        <circle cx="73.8" cy="20.2" r="0.8" fill="#fff" />
      </g>
    `;
  }
  if (hatId === 'hat_cat') {
    return `
      <g>
        <path d="M46 35 L49 18 L60 32 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M50 32 L51 23 L57 31 Z" fill="#f9a8d4" />
        <path d="M66 32 L76 17 L80 35 Z" fill="#1e293b" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M69 31 L75 22 L77 32 Z" fill="#f9a8d4" />
      </g>
    `;
  }
  if (hatId === 'hat_wizard') {
    return `
      <g>
        <ellipse cx="63" cy="34" rx="22" ry="5" fill="#4c1d95" stroke="#2e1065" stroke-width="1.3" />
        <path d="M48 33 L62 6 L78 33 Z" fill="#6d28d9" stroke="#2e1065" stroke-width="1.4" stroke-linejoin="round" />
        <path d="M51 28 Q63 31 75 28" fill="none" stroke="#facc15" stroke-width="2.6" />
        <circle cx="62" cy="18" r="2" fill="#fde047" />
      </g>
    `;
  }
  if (hatId === 'hat_witch') {
    return `
      <g>
        <ellipse cx="63" cy="30" rx="19" ry="8.5" transform="rotate(-5 63 30)" fill="#312e81" stroke="#1e1b4b" stroke-width="1.3" />
        <path d="M63 24 A5 5 0 1 0 68 31 A3.8 3.8 0 1 1 63 24 Z" fill="#fde047" />
        <circle cx="53" cy="29" r="1.4" fill="#fef08a" />
      </g>
    `;
  }
  if (hatId === 'hat_crown') {
    return `
      <g>
        <path d="M49 33 L51 17 L59 24 L64 13 L69 24 L77 17 L79 33 Z" fill="#facc15" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round" />
        <circle cx="55" cy="28" r="1.8" fill="#ef4444" />
        <circle cx="64" cy="27" r="2" fill="#3b82f6" />
        <circle cx="73" cy="28" r="1.8" fill="#10b981" />
      </g>
    `;
  }
  if (hatId === 'hat_halo') {
    return `
      <g class="pig-aura-float">
        <ellipse cx="64" cy="18" rx="16" ry="5" fill="none" stroke="#fde047" stroke-width="3.6" />
        <ellipse cx="64" cy="18" rx="16" ry="5" fill="none" stroke="#fef9c3" stroke-width="1.2" />
      </g>
    `;
  }
  if (hatId === 'hat_unicorn') {
    return `
      <g>
        <path d="M68 33 L82 10 L79 35 Z" fill="#fde047" stroke="#eab308" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M72 28 L79 25 M74 22 L80 20" stroke="#f472b6" stroke-width="1.6" stroke-linecap="round" />
      </g>
    `;
  }
  if (hatId === 'hat_diamond_crown') {
    return `
      <g>
        <path d="M47 33 L50 15 L58 23 L64 9 L70 23 L78 15 L81 33 Z" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5" stroke-linejoin="round" />
        <polygon points="64,14 68,21 64,27 60,21" fill="#38bdf8" stroke="#0369a1" stroke-width="1" />
        <circle cx="53" cy="26" r="2" fill="#f472b6" />
        <circle cx="75" cy="26" r="2" fill="#f472b6" />
      </g>
    `;
  }
  if (hatId === 'hat_cosmic_halo') {
    return `
      <g class="pig-aura-float">
        <ellipse cx="64" cy="17" rx="18" ry="5.5" fill="none" stroke="#c084fc" stroke-width="3.4" />
        <ellipse cx="64" cy="17" rx="18" ry="5.5" fill="none" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="5 4" />
        <circle cx="82" cy="17" r="3" fill="#fde047" />
        <circle cx="46" cy="17" r="2.2" fill="#f43f5e" />
      </g>
    `;
  }
  // Seasonal Christmas Hats
  if (hatId === 'hat_santa') {
    return `
      <g>
        <path d="M46 33 C50 12, 74 10, 86 24 C77 25, 76 31, 78 33 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.3" />
        <rect x="44" y="30" width="37" height="6.5" rx="3.2" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.1" />
        <circle cx="87" cy="25" r="4.5" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.1" />
      </g>
    `;
  }
  if (hatId === 'hat_elf') {
    return `
      <g>
        <path d="M46 34 C49 14, 71 10, 85 18 C75 21, 76 29, 78 34 Z" fill="#16a34a" stroke="#15803d" stroke-width="1.3" />
        <path d="M44 34 L50 29 L56 34 L62 29 L68 34 L74 29 L80 34 L79 37 L45 37 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1" stroke-linejoin="round" />
        <circle cx="86" cy="19" r="3.6" fill="#facc15" stroke="#b45309" stroke-width="1.1" />
      </g>
    `;
  }
  if (hatId === 'hat_antlers') {
    return `
      <g stroke="#92400e" stroke-width="3.4" stroke-linecap="round" fill="none">
        <path d="M54 33 L48 16 M48 22 L42 18 M50 26 L55 21" />
        <path d="M72 33 L78 16 M78 22 L84 18 M76 26 L71 21" />
      </g>
    `;
  }
  if (hatId === 'hat_snowman') {
    return `
      <g>
        <ellipse cx="63" cy="34" rx="20" ry="4.5" fill="#1e293b" stroke="#0f172a" stroke-width="1.2" />
        <rect x="51" y="14" width="24" height="20" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1.3" />
        <rect x="51" y="27" width="24" height="4.5" fill="#dc2626" />
        <circle cx="71" cy="29" r="2.2" fill="#22c55e" />
      </g>
    `;
  }
  if (hatId === 'hat_frost_crown') {
    return `
      <g>
        <path d="M47 33 L50 14 L57 23 L64 8 L71 23 L78 14 L81 33 Z" fill="#bae6fd" stroke="#0284c7" stroke-width="1.4" stroke-linejoin="round" />
        <path d="M64 13 L64 27 M59 20 L69 20" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="50" cy="14" r="2" fill="#ffffff" />
        <circle cx="64" cy="8" r="2.4" fill="#ffffff" />
        <circle cx="78" cy="14" r="2" fill="#ffffff" />
      </g>
    `;
  }
  return '';
}

function renderFaceLayer(faceId) {
  if (faceId === 'face_specs') {
    return `
      <g>
        <circle cx="78" cy="50" r="6.8" fill="rgba(255,255,255,0.16)" stroke="#1e293b" stroke-width="1.9" />
        <line x1="71" y1="50" x2="64" y2="49" stroke="#1e293b" stroke-width="1.6" />
      </g>
    `;
  }
  if (faceId === 'face_monocle') {
    return `
      <g>
        <circle cx="78" cy="50" r="6.6" fill="rgba(250,204,21,0.12)" stroke="#eab308" stroke-width="2" />
        <path d="M74 56 Q72 68 68 74" fill="none" stroke="#eab308" stroke-width="1.3" stroke-dasharray="2 2" />
      </g>
    `;
  }
  if (faceId === 'face_shades') {
    return `
      <g>
        <rect x="69" y="44.5" width="17" height="10" rx="3.5" fill="#0f172a" stroke="#334155" stroke-width="1.4" />
        <line x1="69" y1="48" x2="60" y2="47" stroke="#0f172a" stroke-width="2" />
        <line x1="72" y1="47.5" x2="76" y2="51.5" stroke="rgba(255,255,255,0.45)" stroke-width="1.5" stroke-linecap="round" />
      </g>
    `;
  }
  if (faceId === 'face_hearts') {
    return `
      <g>
        <path d="M78 55 C72 51, 71 45, 75 45 C77 45, 78 47, 78 47 C78 47, 79 45, 81 45 C85 45, 84 51, 78 55 Z" fill="#f43f5e" stroke="#9f1239" stroke-width="1.3" />
        <line x1="72" y1="48" x2="64" y2="47" stroke="#9f1239" stroke-width="1.5" />
      </g>
    `;
  }
  if (faceId === 'face_visor') {
    return `
      <g>
        <rect x="67" y="44" width="21" height="10" rx="5" fill="#38bdf8" stroke="#0284c7" stroke-width="1.4" opacity="0.92" />
        <line x1="70" y1="49" x2="85" y2="49" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" />
      </g>
    `;
  }
  if (faceId === 'face_star_eyes') {
    return `
      <path d="M78 44 L79.8 48.5 L84.5 49 L81 52 L82 56.5 L78 54 L74 56.5 L75 52 L71.5 49 L76.2 48.5 Z" fill="#fde047" stroke="#ca8a04" stroke-width="1" />
    `;
  }
  if (faceId === 'face_blush') {
    return `
      <path d="M72 62 L73.5 58 L75 62 L79 63 L75 64.5 L73.5 68 L72 64.5 L68 63 Z" fill="#fde047" stroke="#ca8a04" stroke-width="0.8" />
    `;
  }
  if (faceId === 'face_bandaid') {
    return `
      <g transform="translate(73, 62) rotate(-18)">
        <rect x="-6" y="-2.8" width="12" height="5.6" rx="2.8" fill="#fed7aa" stroke="#ea580c" stroke-width="0.9" />
        <rect x="-2.2" y="-2.2" width="4.4" height="4.4" rx="1" fill="#ffedd5" />
      </g>
    `;
  }
  if (faceId === 'face_sprinkles') {
    return `
      <g stroke-width="2" stroke-linecap="round">
        <line x1="69" y1="60" x2="72" y2="62" stroke="#f472b6" />
        <line x1="74" y1="59" x2="77" y2="61" stroke="#38bdf8" />
        <line x1="71" y1="64" x2="75" y2="64" stroke="#facc15" />
        <line x1="77" y1="64" x2="79" y2="62" stroke="#4ade80" />
      </g>
    `;
  }
  if (faceId === 'face_freckles') {
    return `
      <g>
        <circle cx="70" cy="62" r="1.4" fill="#fde047" />
        <circle cx="74" cy="60.5" r="1.1" fill="#fef9c3" />
        <circle cx="76.5" cy="63" r="1.5" fill="#facc15" />
        <circle cx="72.5" cy="65" r="1" fill="#fde047" />
      </g>
    `;
  }
  if (faceId === 'face_crescent') {
    return `
      <path d="M74 58.5 A4.2 4.2 0 1 0 78 64.5 A3.2 3.2 0 1 1 74 58.5 Z" fill="#fde047" stroke="#ca8a04" stroke-width="0.7" />
    `;
  }
  if (faceId === 'face_sleepmask') {
    return `
      <g>
        <rect x="65" y="38" width="20" height="8.5" rx="4.2" fill="#f9a8d4" stroke="#db2777" stroke-width="1.2" />
        <path d="M69 42 Q71.5 44 74 42 M77 42 Q79.5 44 82 42" fill="none" stroke="#9d174d" stroke-width="1.2" stroke-linecap="round" />
      </g>
    `;
  }
  if (faceId === 'face_eclipse') {
    return `
      <g>
        <rect x="68" y="44" width="19" height="10" rx="5" fill="#4c1d95" stroke="#facc15" stroke-width="1.5" />
        <circle cx="78" cy="49" r="3.4" fill="#facc15" />
        <circle cx="79.4" cy="49" r="2.8" fill="#4c1d95" />
      </g>
    `;
  }
  if (faceId === 'face_snow_blush') {
    return `
      <g stroke="#e0f2fe" stroke-width="1.5" stroke-linecap="round">
        <line x1="73" y1="59" x2="73" y2="67" />
        <line x1="69" y1="63" x2="77" y2="63" />
        <line x1="70.2" y1="60.2" x2="75.8" y2="65.8" />
        <line x1="75.8" y1="60.2" x2="70.2" y2="65.8" />
      </g>
    `;
  }
  if (faceId === 'face_rudolph') {
    return `
      <g>
        <circle cx="96" cy="58" r="6.5" fill="rgba(239,68,68,0.35)" />
        <circle cx="96" cy="58" r="4.4" fill="#ef4444" stroke="#991b1b" stroke-width="1" />
        <circle cx="94.8" cy="56.6" r="1.3" fill="#fecaca" />
      </g>
    `;
  }
  return '';
}

function renderAccessoryLayer(accId) {
  if (accId === 'acc_scarf') {
    return `
      <g>
        <path d="M60 72 Q77 78 88 68" fill="none" stroke="#ef4444" stroke-width="7" stroke-linecap="round" />
        <path d="M60 72 Q77 78 88 68" fill="none" stroke="#fca5a5" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round" />
        <rect x="65" y="73" width="8" height="14" rx="3" transform="rotate(8 65 73)" fill="#dc2626" />
      </g>
    `;
  }
  if (accId === 'acc_peppermint') {
    return `
      <g>
        <path d="M60 72 Q77 78 88 68" fill="none" stroke="#dc2626" stroke-width="7" stroke-linecap="round" />
        <path d="M60 72 Q77 78 88 68" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-dasharray="4 5" stroke-linecap="round" />
        <rect x="65" y="73" width="8" height="14" rx="3" transform="rotate(8 65 73)" fill="#16a34a" />
      </g>
    `;
  }
  if (accId === 'acc_collar') {
    return `
      <g>
        <path d="M62 72 Q76 79 86 69" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="77" cy="77" r="4.2" fill="#facc15" stroke="#b45309" stroke-width="1.2" />
      </g>
    `;
  }
  if (accId === 'acc_bowtie') {
    return `
      <g transform="translate(80, 74)">
        <path d="M0 0 L-8 -5 L-8 5 Z" fill="#ef4444" stroke="#991b1b" stroke-width="1" />
        <path d="M0 0 L8 -5 L8 5 Z" fill="#f87171" stroke="#991b1b" stroke-width="1" />
        <circle cx="0" cy="0" r="2.5" fill="#fecaca" stroke="#991b1b" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_ribbon') {
    return `
      <g transform="translate(58, 56)">
        <path d="M0 -24 L0 24" stroke="#dc2626" stroke-width="5" />
        <path d="M-24 2 Q0 7 24 2" fill="none" stroke="#dc2626" stroke-width="5" />
        <circle cx="0" cy="4" r="4" fill="#facc15" stroke="#b45309" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_lights') {
    return `
      <g>
        <path d="M32 54 Q58 68 85 52" fill="none" stroke="#15803d" stroke-width="2" />
        <circle cx="40" cy="58" r="3" fill="#ef4444" />
        <circle cx="52" cy="62" r="3" fill="#facc15" />
        <circle cx="64" cy="62" r="3" fill="#38bdf8" />
        <circle cx="76" cy="58" r="3" fill="#22c55e" />
      </g>
    `;
  }
  if (accId === 'acc_backpack') {
    return `
      <g>
        <rect x="33" y="45" width="18" height="22" rx="6" fill="#0ea5e9" stroke="#0369a1" stroke-width="1.4" />
        <rect x="36" y="53" width="12" height="9" rx="3" fill="#38bdf8" stroke="#0369a1" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_apron') {
    return `
      <g>
        <path d="M40 58 Q58 65 76 58 L73 77 Q58 82 43 77 Z" fill="#fff7ed" stroke="#f9a8d4" stroke-width="1.4" />
        <rect x="52" y="64" width="12" height="8" rx="2.5" fill="#fce7f3" stroke="#f472b6" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_satchel') {
    return `
      <g>
        <path d="M44 46 L68 72" stroke="#92400e" stroke-width="2.4" />
        <rect x="36" y="52" width="15" height="14" rx="4" fill="#b45309" stroke="#78350f" stroke-width="1.3" />
        <circle cx="43.5" cy="59" r="3" fill="#38bdf8" stroke="#0284c7" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_star_collar') {
    return `
      <g>
        <path d="M62 72 Q76 79 86 69" fill="none" stroke="#312e81" stroke-width="3.6" stroke-linecap="round" />
        <path d="M77 73 L78.5 76.5 L82 77 L79.3 79.3 L80 82.8 L77 81 L74 82.8 L74.7 79.3 L72 77 L75.5 76.5 Z" fill="#fde047" stroke="#ca8a04" stroke-width="0.8" />
      </g>
    `;
  }
  if (accId === 'acc_leaf_cape') {
    return `
      <g>
        <path d="M66 42 C44 42, 24 54, 19 72 C35 73, 52 70, 65 62 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.3" opacity="0.92" />
        <path d="M58 48 Q42 56 26 68" fill="none" stroke="#86efac" stroke-width="1.5" stroke-linecap="round" />
      </g>
    `;
  }
  if (accId === 'acc_jetpack') {
    return `
      <g>
        <rect x="26" y="45" width="14" height="22" rx="5" fill="#cbd5e1" stroke="#475569" stroke-width="1.4" />
        <rect x="29" y="49" width="8" height="6" rx="2" fill="#38bdf8" />
        <path d="M29 67 L33 78 L37 67 Z" fill="#f97316" />
        <path d="M31 67 L33 74 L35 67 Z" fill="#fde047" />
      </g>
    `;
  }
  if (accId === 'acc_blanket') {
    return `
      <g>
        <path d="M31 48 Q54 37 72 48 L68 72 Q50 76 31 67 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.3" opacity="0.92" />
        <line x1="42" y1="45" x2="40" y2="70" stroke="#93c5fd" stroke-width="2" opacity="0.7" />
        <line x1="56" y1="44" x2="54" y2="73" stroke="#fde047" stroke-width="2" opacity="0.7" />
        <line x1="31" y1="58" x2="69" y2="59" stroke="#f9a8d4" stroke-width="2" opacity="0.8" />
      </g>
    `;
  }
  if (accId === 'acc_chain') {
    return `
      <g>
        <path d="M62 72 Q76 82 86 70" fill="none" stroke="#facc15" stroke-width="2.8" stroke-linecap="round" />
        <polygon points="75,78 79,82 75,86 71,82" fill="#38bdf8" stroke="#0284c7" stroke-width="1" />
      </g>
    `;
  }
  if (accId === 'acc_cape') {
    return `
      <g>
        <path d="M68 42 C46 42, 24 54, 18 74 C34 73, 52 72, 66 64 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.3" opacity="0.9" />
      </g>
    `;
  }
  if (accId === 'acc_wings') {
    return `
      <g>
        <path d="M46 52 C26 36, 22 52, 34 57 C24 60, 29 69, 44 63 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" opacity="0.95" />
      </g>
    `;
  }
  if (accId === 'acc_phoenix') {
    return `
      <g>
        <path d="M48 52 C24 28, 16 48, 32 56 C18 61, 24 74, 46 65 Z" fill="#f97316" stroke="#dc2626" stroke-width="1.4" />
        <path d="M45 54 C31 40, 26 51, 36 56 C29 60, 33 67, 44 62 Z" fill="#fde047" />
      </g>
    `;
  }
  return '';
}

export function renderPigSVG(mood = 'happy', equipped = {}, width = 94, height = 84) {
  const isExcited = mood === 'celebrate' || mood === 'excited';
  const colorId = (equipped && equipped.color) || 'color_pink';
  const palette = PIG_COLORS[colorId] || PIG_COLORS.color_pink;
  const uidSuffix = `${colorId}_${width}_${Math.random().toString(36).slice(2, 6)}`;

  return `
    <svg class="piggy-svg ${isExcited ? 'piggy-bounce' : ''}" viewBox="0 0 120 105" width="${width}" height="${height}" aria-label="Your Pig Companion">
      <defs>
        <radialGradient id="pigGrad_${uidSuffix}" cx="42%" cy="34%" r="68%">
          <stop offset="0%" stop-color="${palette.light}" />
          <stop offset="65%" stop-color="${palette.mid}" />
          <stop offset="100%" stop-color="${palette.dark}" />
        </radialGradient>
      </defs>

      <!-- Aura / Backdrop behind pig -->
      ${renderAuraLayer(equipped?.aura)}

      <!-- Curly tail -->
      <path d="M24 58 C14 58, 12 47, 19 46 C23 46, 23 52, 18 53" fill="none" stroke="${palette.leg}" stroke-width="3.4" stroke-linecap="round" />

      <!-- Back legs -->
      <rect x="35" y="75" width="12" height="16" rx="5.5" fill="${palette.legBack}" />
      <rect x="69" y="75" width="12" height="16" rx="5.5" fill="${palette.legBack}" />

      <!-- Plump cozy pig body -->
      <ellipse cx="58" cy="58" rx="34" ry="26" fill="url(#pigGrad_${uidSuffix})" />

      <!-- Soft glossy highlight -->
      <ellipse cx="50" cy="46" rx="18" ry="9.5" fill="rgba(255,255,255,0.22)" />

      ${palette.creamGlaze ? `
        <path d="M32 48 Q42 34 58 33 Q76 34 86 48 Q80 54 74 47 Q66 56 58 48 Q50 56 42 47 Q36 53 32 48 Z" fill="#fff7fa" opacity="0.82" />
        <circle cx="48" cy="41" r="1.6" fill="#f43f5e" opacity="0.85" />
        <circle cx="64" cy="40" r="1.6" fill="#f43f5e" opacity="0.85" />
        <circle cx="73" cy="44" r="1.4" fill="#fb7185" opacity="0.85" />
      ` : ''}

      ${palette.plushStitch ? `
        <path d="M58 33 L58 83" stroke="rgba(255,255,255,0.55)" stroke-width="1.3" stroke-dasharray="3 3" />
        <path d="M46 61 C43 58, 43 54.5, 45.2 54.5 C46 54.5, 46 55.5, 46 55.5 C46 55.5, 46 54.5, 46.8 54.5 C49 54.5, 49 58, 46 61 Z" fill="#fde047" opacity="0.9" />
      ` : ''}

      ${palette.sparkleSkin ? `
        <g fill="#ffffff" opacity="0.85">
          <circle cx="44" cy="54" r="1.4" />
          <circle cx="56" cy="43" r="1.1" />
          <circle cx="62" cy="64" r="1.3" />
          <circle cx="40" cy="66" r="1" />
        </g>
      ` : ''}

      <!-- Front legs -->
      <rect x="40" y="77" width="12" height="16" rx="5.5" fill="${palette.leg}" />
      <rect x="74" y="77" width="12" height="16" rx="5.5" fill="${palette.leg}" />

      <!-- Cute hooves -->
      <path d="M40 89 Q46 93 52 89" fill="none" stroke="${palette.outline}" stroke-width="2" stroke-linecap="round" />
      <path d="M74 89 Q80 93 86 89" fill="none" stroke="${palette.outline}" stroke-width="2" stroke-linecap="round" />

      <!-- Perky ear -->
      <path d="M74 36 C79 24, 92 26, 89 40 C86 44, 78 42, 74 36 Z" fill="${palette.mid}" stroke="${palette.dark}" stroke-width="1.3" />
      <path d="M78 35 C81 29, 87 30, 86 37 Z" fill="${palette.light}" />

      <!-- Snout -->
      <ellipse cx="93" cy="59" rx="10.5" ry="8.8" fill="${palette.snout}" stroke="${palette.leg}" stroke-width="1.4" />
      <ellipse cx="90.5" cy="58.5" rx="1.9" ry="2.9" fill="${palette.outline}" />
      <ellipse cx="95.8" cy="58.5" rx="1.9" ry="2.9" fill="${palette.outline}" />

      <!-- Rosy cheek -->
      <ellipse cx="76" cy="64.5" rx="5.5" ry="3.2" fill="rgba(255, 100, 145, 0.42)" />

      <!-- Expressive eye -->
      ${isExcited ? `
        <path d="M74 51 Q78 46 82 51" fill="none" stroke="#2b0d1b" stroke-width="2.4" stroke-linecap="round" />
      ` : `
        <circle cx="78" cy="50" r="3.6" fill="#2b0d1b" />
        <circle cx="79.3" cy="48.7" r="1.25" fill="#ffffff" />
      `}

      <!-- Cute smile -->
      <path d="${isExcited ? 'M80 67.5 Q85 73.5 90 67.5' : 'M81 67.5 Q85 71 89 67.5'}" fill="none" stroke="${palette.outline}" stroke-width="2" stroke-linecap="round" />

      <!-- Accessory layer -->
      ${renderAccessoryLayer(equipped?.accessory)}

      <!-- Face / glasses layer -->
      ${renderFaceLayer(equipped?.face)}

      <!-- Hat layer -->
      ${renderHatLayer(equipped?.hat)}
    </svg>
  `;
}
