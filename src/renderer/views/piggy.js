import { escapeHtml, formatRelativeTime, getTodayKey, shiftDateKey, parseDateKey } from '../utils/dates.js';
import { getPiggyLevelInfo } from '../utils/coins.js';
import {
  renderPigSVG,
  COSTUME_ITEMS,
  ITEM_BY_ID,
  COSTUME_PACKS,
  RARITY_META,
  RARITY_ORDER,
  isPackAvailable,
  getPackTimeLeftLabel,
  getPackDropOdds,
  getPackTierOdds,
  rollPackItem,
  getDuplicateSellValue,
  getDailyFeaturedShop,
  getDailyShopResetLabel
} from '../utils/pigCostumes.js';
import { playChime } from '../utils/sound.js';

export { renderPigSVG };

const SLOT_TABS = [
  ['hat', '🎩 Hats'],
  ['face', '🕶️ Face'],
  ['accessory', '🧣 Outfits'],
  ['color', '🎨 Colors'],
  ['aura', '✨ Auras']
];

const SLOT_LABELS = {
  hat: 'Hat',
  face: 'Face',
  accessory: 'Outfit',
  color: 'Pig Color',
  aura: 'Aura'
};

function ensureWardrobeDefaults(g) {
  if (!Array.isArray(g.unlockedItems)) g.unlockedItems = ['color_pink'];
  if (!g.unlockedItems.includes('color_pink')) g.unlockedItems.unshift('color_pink');
  if (!g.itemCounts || typeof g.itemCounts !== 'object') g.itemCounts = {};
  for (const id of g.unlockedItems) {
    const c = Number(g.itemCounts[id]);
    g.itemCounts[id] = Number.isFinite(c) && c >= 1 ? Math.floor(c) : 1;
  }
  if (!g.duplicateSellPrices || typeof g.duplicateSellPrices !== 'object') {
    g.duplicateSellPrices = {};
  }
  if (!g.dailyShopPurchasedByDate || typeof g.dailyShopPurchasedByDate !== 'object') {
    g.dailyShopPurchasedByDate = {};
  }
  if (!g.recentPackPulls || typeof g.recentPackPulls !== 'object') {
    g.recentPackPulls = {};
  }
  g.equipped = {
    hat: '',
    face: '',
    accessory: '',
    color: 'color_pink',
    aura: '',
    ...(g.equipped || {})
  };
}

function getNextDuplicateSellPrice(g, itemId) {
  const queue = Array.isArray(g.duplicateSellPrices?.[itemId]) ? g.duplicateSellPrices[itemId] : [];
  if (queue.length > 0) {
    const v = Number(queue[queue.length - 1]);
    if (Number.isFinite(v) && v >= 1) return Math.round(v);
  }
  // Fallback: rarity-scaled sell value based on the cheapest pack containing this item
  const pack = COSTUME_PACKS.find((p) => p.pool.includes(itemId));
  const item = ITEM_BY_ID[itemId];
  return getDuplicateSellValue(pack ? pack.coins : 30, item ? item.rarity : 'common');
}

function canSellItem(g, itemId) {
  const count = g.itemCounts?.[itemId] || 0;
  if (count <= 0) return false;
  // Starter Classic Pink can only be sold if you own extra duplicates (> 1)
  if (itemId === 'color_pink' && count <= 1) return false;
  return true;
}

function sellItemCopy(app, itemId) {
  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  if (!canSellItem(g, itemId)) {
    app.showToast('Starter Classic Pink cannot be sold.');
    return null;
  }

  const currentCount = g.itemCounts[itemId] || 0;
  const queue = Array.isArray(g.duplicateSellPrices[itemId]) ? g.duplicateSellPrices[itemId] : [];
  const sellCoins = queue.length > 0
    ? Math.max(1, Math.round(Number(queue.pop()) || 14))
    : getNextDuplicateSellPrice(g, itemId);
  g.duplicateSellPrices[itemId] = queue;

  const newCount = currentCount - 1;
  if (newCount <= 0) {
    delete g.itemCounts[itemId];
    g.unlockedItems = g.unlockedItems.filter((id) => id !== itemId);
    const item = ITEM_BY_ID[itemId];
    if (item && g.equipped[item.slot] === itemId) {
      g.equipped[item.slot] = item.slot === 'color' ? 'color_pink' : '';
    }
  } else {
    g.itemCounts[itemId] = newCount;
  }

  // Credit sell-back coins; only raise lifetimeCoins if a rare/mythic profit lifts coins above lifetimeCoins
  g.coins = (g.coins || 0) + sellCoins;
  if (g.coins > (g.lifetimeCoins || 0)) {
    g.lifetimeCoins = g.coins;
  }

  const item = ITEM_BY_ID[itemId];
  const itemName = item ? item.name : itemId;
  g.history = g.history || [];
  g.history.unshift({
    label: `Sold ${newCount > 0 ? 'duplicate: ' : ''}${itemName}`,
    delta: sellCoins,
    at: Date.now()
  });
  if (g.history.length > 50) g.history = g.history.slice(0, 50);

  if (app.data.settings.soundEnabled) playChime('coin');
  app.saveOnly();
  app.updateHeader();
  return { sellCoins, newCount, itemName };
}

function openConfirmSellModal(app, itemId) {
  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  const item = ITEM_BY_ID[itemId];
  if (!item || !canSellItem(g, itemId)) return;

  const count = g.itemCounts[itemId] || 1;
  const sellVal = getNextDuplicateSellPrice(g, itemId);
  const isLastCopy = count <= 1;
  const afterCoins = (g.coins || 0) + sellVal;
  const previewEquipped = { ...g.equipped, [item.slot]: item.id };

  const html = `
    <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:9px; padding:4px 0;">
      <div>${renderPigSVG('happy', previewEquipped, 100, 90)}</div>
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:center;">
        ${renderRarityBadge(item.rarity)}
        ${item.seasonal ? renderLimitedBadge() : ''}
        ${count > 1 ? `<span class="dup-qty-pill">×${count} → ×${count - 1}</span>` : ''}
      </div>
      <div>
        <div style="font-size:15px; font-weight:700;">Sell ${item.icon} ${escapeHtml(item.name)}?</div>
        <div style="font-size:11.5px; color:${isLastCopy ? '#fbbf24' : 'var(--text-secondary)'}; margin-top:3px;">
          ${isLastCopy
            ? 'This is your only copy — selling removes it from your Closet.'
            : `You’ll keep ×${count - 1} in your Closet.`}
        </div>
      </div>

      <div class="confirm-balance-box">
        <span>🪙 ${g.coins}</span>
        <span style="color:var(--text-muted);">→</span>
        <strong style="color:#fbbf24;">🪙 ${afterCoins}</strong>
        <span style="color:#34d399; font-size:11px;">(+${sellVal})</span>
      </div>

      <div style="display:flex; gap:8px; width:100%; margin-top:2px;">
        <button type="button" id="cs-cancel" class="btn" style="flex:1;">Cancel</button>
        <button type="button" id="cs-confirm" class="btn btn-gold" style="flex:1.3;">Sell (+${sellVal}🪙)</button>
      </div>
    </div>
  `;

  app.openModal('Sell Closet Item', html, (body) => {
    body.querySelector('#cs-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#cs-confirm').addEventListener('click', () => {
      const res = sellItemCopy(app, itemId);
      app.closeModal();
      app.render();
      if (res) {
        app.showToast(
          res.newCount > 0
            ? `Sold 1 ${res.itemName} for +${res.sellCoins}🪙 (now ×${res.newCount})`
            : `Sold ${res.itemName} for +${res.sellCoins}🪙`
        );
      }
    });
  });
}

function renderRarityBadge(rarity) {
  const meta = RARITY_META[rarity] || RARITY_META.common;
  if (rarity === 'mythic') {
    return `<span class="rarity-tag mythic">✦ MYTHIC</span>`;
  }
  return `
    <span class="rarity-tag" style="color:${meta.color}; background:${meta.color}1e; border-color:${meta.color}48;">
      ${meta.label}
    </span>
  `;
}

function renderLimitedBadge() {
  return `<span class="limited-tag">❄ LIMITED</span>`;
}

function renderWeeklyCoinsChartSVG(dailyEarnedByDate = {}) {
  const today = getTodayKey();
  const days = [];
  for (let i = -6; i <= 0; i++) {
    const dk = shiftDateKey(today, i);
    const dt = parseDateKey(dk);
    const label = dt ? dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2) : '';
    days.push({ dk, label, coins: Number(dailyEarnedByDate[dk]) || 0, isToday: i === 0 });
  }

  const maxVal = Math.max(40, ...days.map((d) => d.coins));
  const w = 360;
  const h = 92;
  const padL = 8;
  const padR = 8;
  const padT = 18;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const colW = plotW / days.length;
  const barW = 24;

  const bars = days.map((d, idx) => {
    const cx = padL + idx * colW + colW / 2;
    const bh = Math.max(d.coins > 0 ? 5 : 3, (d.coins / maxVal) * plotH);
    const y = padT + plotH - bh;
    const fill = d.isToday ? 'url(#coinBarToday)' : d.coins > 0 ? 'rgba(250, 204, 21, 0.52)' : 'var(--bg-subtle)';
    return `
      <g>
        <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${bh.toFixed(1)}" rx="5" fill="${fill}">
          <title>${d.dk}: ${d.coins} coins</title>
        </rect>
        ${d.coins > 0 ? `
          <text x="${cx.toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" fill="${d.isToday ? '#fbbf24' : 'var(--text-secondary)'}" font-size="9" font-weight="700">
            ${d.coins}
          </text>
        ` : ''}
        <text x="${cx.toFixed(1)}" y="${h - 4}" text-anchor="middle" fill="${d.isToday ? 'var(--text-primary)' : 'var(--text-muted)'}" font-size="9.5" font-weight="${d.isToday ? '700' : '500'}">
          ${d.label}
        </text>
      </g>
    `;
  }).join('');

  const weekTotal = days.reduce((s, d) => s + d.coins, 0);
  return `
    <div class="chart-card" style="margin-bottom:9px;">
      <div class="chart-key-row" style="margin-bottom:2px;">
        <span style="font-weight:700; color:var(--text-primary);">🪙 7-Day Coin Earnings</span>
        <span style="color:#fbbf24; font-weight:700;">${weekTotal}🪙 this week</span>
      </div>
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
        <defs>
          <linearGradient id="coinBarToday" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde047" />
            <stop offset="100%" stop-color="#f59e0b" />
          </linearGradient>
        </defs>
        ${bars}
      </svg>
    </div>
  `;
}

export function renderPiggyView(container, app) {
  const { data, ui } = app;
  const g = data.gamification;
  ensureWardrobeDefaults(g);

  const now = new Date();
  const today = getTodayKey(now);
  const lvl = getPiggyLevelInfo(g.lifetimeCoins || 0);
  const earnedToday = (g.dailyEarnedByDate && g.dailyEarnedByDate[today]) || 0;
  const shopTab = ui.piggyShopTab || 'packs'; // 'packs' | 'closet' | 'leaderboard' | 'stats'
  const closetMode = ui.piggyClosetMode || 'slot'; // 'slot' | 'pack'
  const closetSlot = ui.piggyClosetSlot || 'hat';

  const unlockedSet = new Set(g.unlockedItems);
  const availablePacks = COSTUME_PACKS.filter((p) => isPackAvailable(p, now));
  const seasonalPacks = availablePacks.filter((p) => p.seasonal);
  const standardPacks = availablePacks.filter((p) => !p.seasonal);
  const dailyShopOffers = getDailyFeaturedShop(today, now);
  const dailyShopReset = getDailyShopResetLabel(now);
  const boughtTodaySet = new Set(
    Array.isArray(g.dailyShopPurchasedByDate?.[today]) ? g.dailyShopPurchasedByDate[today] : []
  );

  const closetPacks = COSTUME_PACKS.filter(
    (p) => isPackAvailable(p, now) || p.pool.some((id) => unlockedSet.has(id))
  );
  const activeClosetPack =
    closetPacks.find((p) => p.id === ui.piggyClosetPackId) || closetPacks[0] || null;
  const closetPackId = activeClosetPack ? activeClosetPack.id : '';

  const xmasActive = seasonalPacks.some((p) => p.id === 'pack_christmas_2026');
  const visibleCollectibles = COSTUME_ITEMS.filter(
    (item) => !item.seasonal || xmasActive || unlockedSet.has(item.id)
  );
  const ownedCount = visibleCollectibles.filter((i) => unlockedSet.has(i.id)).length;
  const displayedClosetItems =
    closetMode === 'pack' && activeClosetPack
      ? activeClosetPack.pool
          .map((id) => ITEM_BY_ID[id])
          .filter(Boolean)
          .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity))
      : visibleCollectibles
          .filter((i) => i.slot === closetSlot)
          .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));

  let mood = 'happy';
  let speech = 'Preview any pack to try on costumes before opening!';
  if (ui.piggyCelebrateUntil && Date.now() < ui.piggyCelebrateUntil) {
    mood = 'celebrate';
    speech = ui.piggyLastMessage || 'Oink! Looking stylish!';
  } else if (earnedToday > 0) {
    speech = `+${earnedToday}🪙 earned today · ${lvl.toNext > 0 ? `${lvl.toNext}🪙 to Lv.${lvl.level + 1}` : 'Max level!'}`;
  }

  container.innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
      <strong style="font-size:13.5px;">🐷 ${escapeHtml(g.piggyName || 'Piggie')}’s Shop & Closet</strong>
      <button id="btn-back-piggy" class="btn btn-sm">← Back</button>
    </div>

    <!-- Customizable Pig Hero -->
    <div class="piggy-hero">
      <div class="piggy-stage">
        ${renderPigSVG(mood, g.equipped, 96, 86)}
      </div>

      <div class="piggy-info">
        <div class="piggy-name-row">
          <button id="btn-rename-piggy" class="piggy-name-btn" title="Click to rename your pig">
            ${escapeHtml(g.piggyName || 'Piggie')} ✎
          </button>
          <span class="piggy-lvl-badge" title="Lifetime coins earned: ${g.lifetimeCoins || 0}🪙">
            Lv.${lvl.level} ${escapeHtml(lvl.title)}
          </span>
        </div>

        <div class="piggy-balance-row">
          <span class="piggy-coin-big">🪙 ${g.coins}</span>
          <span class="piggy-streak-pill" title="Daily task completion streak">🔥 ${g.streakDays || 0}d</span>
          <span style="font-size:10.5px; color:var(--text-muted);">${ownedCount}/${visibleCollectibles.length}</span>
        </div>

        <div class="piggy-xp-bar" title="${lvl.toNext > 0 ? `${lvl.toNext} more lifetime coins to Lv.${lvl.level + 1}` : 'Max Level reached!'}">
          <div class="piggy-xp-fill" style="width:${lvl.progress}%"></div>
        </div>
        <div class="piggy-speech">"${escapeHtml(speech)}"</div>
      </div>
    </div>

    <!-- Shop Navigation -->
    <div class="mode-switcher" style="grid-template-columns: repeat(4, 1fr); margin-bottom:9px;">
      <button class="mode-btn ${shopTab === 'packs' ? 'active' : ''}" data-shop-tab="packs">
        🎁 Packs
      </button>
      <button class="mode-btn ${shopTab === 'closet' ? 'active' : ''}" data-shop-tab="closet">
        👕 Closet
      </button>
      <button class="mode-btn ${shopTab === 'leaderboard' ? 'active' : ''}" data-shop-tab="leaderboard">
        🏆 Ranks
      </button>
      <button class="mode-btn ${shopTab === 'stats' ? 'active' : ''}" data-shop-tab="stats">
        📊 Coins
      </button>
    </div>

    ${shopTab === 'packs' ? `
      <!-- Daily Rotating Direct-Buy Shop (3 Guaranteed Picks / Day) -->
      <div class="daily-shop-section">
        <div class="daily-shop-header">
          <div style="display:flex; align-items:center; gap:5px;">
            <span class="section-label" style="margin:0;">🛍️ Daily Direct Shop</span>
            <span class="daily-shop-guarantee-pill" title="Guaranteed exact item — rotates at midnight">100% Guarantee</span>
          </div>
          <span class="daily-shop-timer" title="3 new items pick randomly at midnight">⏳ ${escapeHtml(dailyShopReset)}</span>
        </div>

        <div class="daily-shop-grid">
          ${dailyShopOffers.map((offer) => {
            const item = offer.item;
            const rMeta = RARITY_META[item.rarity] || RARITY_META.common;
            const owned = unlockedSet.has(item.id);
            const count = owned ? (g.itemCounts[item.id] || 1) : 0;
            const boughtToday = boughtTodaySet.has(item.id);
            const canAfford = g.coins >= offer.price;
            return `
              <button
                type="button"
                class="daily-shop-card rarity-${item.rarity} ${boughtToday ? 'bought' : ''} ${canAfford && !boughtToday ? 'affordable' : ''}"
                style="--rarity:${rMeta.color};"
                data-daily-offer="${escapeHtml(item.id)}"
                title="Preview & buy ${escapeHtml(item.name)} guaranteed (${offer.price}🪙)"
              >
                <div class="daily-shop-top-row">
                  <span class="daily-shop-pack-dot" title="${escapeHtml(offer.pack.name)}">${offer.pack.icon}</span>
                  ${owned ? `<span class="dup-qty-pill">×${count}</span>` : ''}
                </div>
                <div class="daily-shop-icon">${item.icon}</div>
                <div class="daily-shop-name">${escapeHtml(item.name)}</div>
                <div class="daily-shop-badges">
                  ${renderRarityBadge(item.rarity)}
                  ${item.seasonal ? `<span class="closet-limited-tag">❄ LTD</span>` : ''}
                </div>
                <div class="daily-shop-price ${boughtToday ? 'bought' : canAfford ? 'can-buy' : 'cant-buy'}">
                  ${boughtToday ? '✓ Bought' : `${offer.price.toLocaleString()}🪙`}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Limited-Time Seasonal Christmas Pack (disappears Jan 1, 2027) -->
      ${seasonalPacks.map((pack) => {
        const remaining = pack.pool.filter((id) => !unlockedSet.has(id));
        const collected = pack.pool.length - remaining.length;
        const canAfford = g.coins >= pack.coins;
        const timeLeft = getPackTimeLeftLabel(pack, now);
        return `
          <div class="seasonal-pack-card">
            <div class="seasonal-top">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:26px;">${pack.icon}</span>
                <div>
                  <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                    <strong style="font-size:13px;">${escapeHtml(pack.name)}</strong>
                    <span class="seasonal-badge">⏳ ${escapeHtml(timeLeft)}</span>
                  </div>
                  <div style="font-size:10.5px; color:var(--text-secondary); margin-top:1px;">
                    ${escapeHtml(pack.desc)}
                  </div>
                </div>
              </div>
            </div>

            <div class="seasonal-footer">
              <span style="font-size:10.5px; color:var(--text-secondary);">
                ${collected}/${pack.pool.length} collected · Disappears Jan 1, 2027
              </span>
              <div style="display:flex; gap:5px;">
                <button type="button" class="btn btn-sm" data-preview-pack="${pack.id}">👁 Preview</button>
                <button
                  type="button"
                  class="btn btn-sm ${canAfford ? 'btn-gold' : ''}"
                  data-open-pack="${pack.id}"
                  ${!canAfford ? 'disabled' : ''}
                >
                  Open ${pack.coins}🪙
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('')}

      <!-- Standard Mystery Packs -->
      <div class="section-label" style="margin-top:4px;">Mystery Packs</div>
      <div class="pack-grid-2">
        ${standardPacks.map((pack) => {
          const remaining = pack.pool.filter((id) => !unlockedSet.has(id));
          const collected = pack.pool.length - remaining.length;
          const canAfford = g.coins >= pack.coins;
          const isMythicPack = pack.id === 'pack_cosmic';
          return `
            <div class="pack-card ${canAfford ? 'affordable' : ''} ${isMythicPack ? 'mythic-pack' : ''}" style="--pack-accent:${pack.accent};">
              <div class="pack-icon">${pack.icon}</div>
              <div class="pack-name">${escapeHtml(pack.name)}</div>
              <div class="pack-desc">${escapeHtml(pack.desc)}</div>
              <div class="pack-progress">${collected}/${pack.pool.length} unlocked${collected === pack.pool.length ? ' ✓' : ''}</div>
              <div class="pack-btn-row">
                <button type="button" class="btn btn-sm" data-preview-pack="${pack.id}" title="Preview all items & rarities">👁</button>
                <button
                  type="button"
                  class="btn btn-sm ${canAfford ? 'btn-gold' : ''}"
                  data-open-pack="${pack.id}"
                  style="flex:1;"
                  ${!canAfford ? 'disabled' : ''}
                >
                  ${pack.coins}🪙
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : shopTab === 'closet' ? `
      <!-- Dress-Up Closet -->
      <div class="closet-header-controls">
        <div class="closet-mode-pills">
          <button type="button" class="closet-mode-pill ${closetMode === 'slot' ? 'active' : ''}" data-closet-mode="slot">
            By Slot
          </button>
          <button type="button" class="closet-mode-pill ${closetMode === 'pack' ? 'active' : ''}" data-closet-mode="pack">
            📦 By Pack
          </button>
        </div>
        <button
          type="button"
          id="btn-closet-sell-mode"
          class="btn btn-sm ${ui.piggySellMode ? 'btn-gold' : ''}"
          style="flex-shrink:0; padding:4px 9px; font-size:11px;"
          title="Sell items from your closet for coins"
        >
          ${ui.piggySellMode ? '✓ Done' : '💰 Sell'}
        </button>
      </div>

      ${closetMode === 'pack' ? `
        <div class="h-scroll" style="margin-bottom:8px;">
          ${closetPacks.map((pack) => {
            const pUnlocked = pack.pool.filter((id) => unlockedSet.has(id)).length;
            return `
              <button class="chip ${closetPackId === pack.id ? 'active' : ''}" data-closet-pack="${pack.id}">
                ${pack.icon} ${escapeHtml(pack.name.replace(/ Pack$/, ''))} <span class="pack-chip-count">${pUnlocked}/${pack.pool.length}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${activeClosetPack ? (() => {
          const pUnlocked = activeClosetPack.pool.filter((id) => unlockedSet.has(id)).length;
          const pTotal = activeClosetPack.pool.length;
          const pPct = Math.round((pUnlocked / Math.max(1, pTotal)) * 100);
          const packAvailable = isPackAvailable(activeClosetPack, now);
          const canBuyPack = packAvailable && g.coins >= activeClosetPack.coins;
          return `
            <div class="closet-pack-summary" style="--pack-accent:${activeClosetPack.accent};">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                  <span style="font-size:16px;">${activeClosetPack.icon}</span>
                  <strong style="font-size:12px;">${escapeHtml(activeClosetPack.name)}</strong>
                  ${activeClosetPack.seasonal ? renderLimitedBadge() : ''}
                </div>
                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                  <span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--text-secondary);">
                    ${pUnlocked}/${pTotal}
                  </span>
                  ${packAvailable ? `
                    <button type="button" class="btn btn-sm ${canBuyPack ? 'btn-gold' : ''}" data-open-pack="${activeClosetPack.id}" style="padding:2px 8px; font-size:10.5px;" ${!canBuyPack ? 'disabled' : ''}>
                      Open ${activeClosetPack.coins}🪙
                    </button>
                  ` : ''}
                </div>
              </div>
              <div class="closet-pack-progress-track">
                <div class="closet-pack-progress-fill" style="width:${pPct}%; background:${activeClosetPack.accent};"></div>
              </div>
            </div>
          `;
        })() : ''}
      ` : `
        <div class="h-scroll" style="margin-bottom:8px;">
          ${SLOT_TABS.map(([slot, label]) => `
            <button class="chip ${closetSlot === slot ? 'active' : ''}" data-closet-slot="${slot}">
              ${label}
            </button>
          `).join('')}
        </div>
      `}

      ${ui.piggySellMode ? `
        <div class="sell-mode-banner">
          Tap any owned item below to sell it for coins.
        </div>
      ` : ''}

      <div class="closet-grid">
        ${closetMode === 'slot' && !ui.piggySellMode && closetSlot !== 'color' ? `
          <button
            type="button"
            class="closet-item owned ${!g.equipped[closetSlot] ? 'equipped' : ''}"
            data-equip-slot="${closetSlot}"
            data-equip-id=""
          >
            <span class="closet-icon">🚫</span>
            <span class="closet-name">None</span>
          </button>
        ` : ''}

        ${displayedClosetItems.map((item) => {
          const owned = unlockedSet.has(item.id);
          const count = owned ? (g.itemCounts[item.id] || 1) : 0;
          const isEquipped = g.equipped[item.slot] === item.id;
          const sellable = owned && canSellItem(g, item.id);
          const sellVal = sellable ? getNextDuplicateSellPrice(g, item.id) : 0;
          const rMeta = RARITY_META[item.rarity] || RARITY_META.common;
          const isLimited = Boolean(item.seasonal);

          if (ui.piggySellMode) {
            return `
              <button
                type="button"
                class="closet-item ${sellable ? 'owned sellable' : 'locked'} ${owned && item.rarity === 'mythic' ? 'mythic-item' : ''} ${isLimited ? 'limited-item' : ''}"
                style="--rarity:${rMeta.color};"
                ${sellable ? `data-sell-item="${item.id}"` : 'disabled'}
                title="${sellable ? `Sell ${item.name}${isLimited ? ' (Limited Edition)' : ''} for +${sellVal}🪙` : owned ? 'Starter item (cannot be sold)' : 'Locked'}"
              >
                <span class="closet-rarity-dot" style="background:${rMeta.color};"></span>
                ${count > 1 ? `<span class="closet-count-badge">×${count}</span>` : ''}
                <span class="closet-icon">${owned ? item.icon : '🔒'}</span>
                <span class="closet-name">${owned ? escapeHtml(item.name) : rMeta.label}</span>
                ${isLimited ? `<span class="closet-limited-tag">❄ LTD</span>` : ''}
                ${sellable
                  ? `<span class="closet-sell-tag">+${sellVal}🪙</span>`
                  : owned
                    ? `<span class="closet-sell-tag starter">Starter</span>`
                    : ''}
              </button>
            `;
          }

          return `
            <button
              type="button"
              class="closet-item ${owned ? 'owned' : 'locked'} ${isEquipped ? 'equipped' : ''} ${owned && item.rarity === 'mythic' ? 'mythic-item' : ''} ${isLimited ? 'limited-item' : ''}"
              style="--rarity:${rMeta.color};"
              ${owned ? `data-equip-slot="${item.slot}" data-equip-id="${item.id}"` : 'disabled'}
              title="${owned ? `${item.name} (${rMeta.label}${isLimited ? ' · Limited Edition' : ''}${count > 1 ? ` · ×${count}` : ''}) — Click to equip` : `Locked (${rMeta.label}${isLimited ? ' · Limited Edition' : ''}) — Open packs to unlock!`}"
            >
              <span class="closet-rarity-dot" style="background:${rMeta.color};"></span>
              ${count > 1 ? `<span class="closet-count-badge">×${count}</span>` : ''}
              <span class="closet-icon">${owned ? item.icon : '🔒'}</span>
              <span class="closet-name">${owned ? escapeHtml(item.name) : rMeta.label}</span>
              ${isLimited ? `<span class="closet-limited-tag">❄ LTD</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${(() => {
        if (ui.piggySellMode) return '';
        const eqId = closetMode === 'slot' ? g.equipped[closetSlot] : '';
        const eqItem = eqId ? ITEM_BY_ID[eqId] : null;
        const canSellEq = eqItem && canSellItem(g, eqItem.id);
        const eqSellVal = canSellEq ? getNextDuplicateSellPrice(g, eqItem.id) : 0;
        const eqCount = eqItem ? (g.itemCounts[eqItem.id] || 1) : 0;
        const dupItems = COSTUME_ITEMS.filter((i) => (g.itemCounts[i.id] || 0) > 1);
        return `
          ${canSellEq ? `
            <div class="closet-selected-bar">
              <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                <span style="font-size:15px;">${eqItem.icon}</span>
                <span style="font-size:11.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${escapeHtml(eqItem.name)}
                </span>
                ${eqItem.seasonal ? renderLimitedBadge() : ''}
                ${eqCount > 1 ? `<span class="dup-qty-pill">×${eqCount}</span>` : ''}
              </div>
              <button type="button" class="btn btn-sm btn-gold" data-sell-item="${eqItem.id}" style="padding:3px 9px; font-size:10.5px; flex-shrink:0;">
                💰 Sell${eqCount > 1 ? ' 1' : ''} (+${eqSellVal}🪙)
              </button>
            </div>
          ` : ''}

          ${dupItems.length > 0 ? `
            <div class="section-label" style="margin-top:10px;">Extra Duplicates</div>
            <div class="settings-group" style="display:flex; flex-direction:column; gap:5px;">
              ${dupItems.map((item) => {
                const count = g.itemCounts[item.id] || 1;
                const sellVal = getNextDuplicateSellPrice(g, item.id);
                return `
                  <div class="settings-row" style="padding:3px 0;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                      <span style="font-size:14px;">${item.icon}</span>
                      <span style="font-size:11.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${escapeHtml(item.name)}
                      </span>
                      ${item.seasonal ? renderLimitedBadge() : ''}
                      <span class="dup-qty-pill">×${count}</span>
                    </div>
                    <button type="button" class="btn btn-sm btn-gold" data-sell-dup="${item.id}" style="padding:3px 8px; font-size:10.5px;">
                      Sell 1 (+${sellVal}🪙)
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        `;
      })()}
    ` : shopTab === 'leaderboard' ? `
      ${renderLeaderboardTabHTML(app)}
    ` : `
      <!-- Coin Stats & History -->
      ${renderWeeklyCoinsChartSVG(g.dailyEarnedByDate)}

      <div class="economy-strip">
        <span>🌱 10🪙</span>
        <span>⚡ 20🪙</span>
        <span>🔥 35🪙</span>
        <span>👑 55🪙</span>
        <span style="color:#fbbf24;">⏰ Early +45%</span>
        <span>🍅 +10🪙</span>
      </div>

      <div class="section-label">Recent Coin Activity</div>
      ${(g.history || []).length === 0 ? `
        <div class="empty-state" style="padding:18px 12px;">
          <div class="empty-state-icon">🪙</div>
          <p>Complete tasks or Focus sessions to start earning coins for packs!</p>
        </div>
      ` : `
        <div class="settings-group">
          ${g.history.slice(0, 14).map((entry) => `
            <div class="settings-row" style="padding:5px 0;">
              <div style="min-width:0; font-size:11.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                ${escapeHtml(entry.label)}
              </div>
              <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                <span style="font-size:11.5px; font-weight:700; color:${entry.delta >= 0 ? '#fbbf24' : '#f87171'};">
                  ${entry.delta >= 0 ? '+' : ''}${entry.delta}🪙
                </span>
                <span style="font-size:10px; color:var(--text-muted);">${formatRelativeTime(entry.at)}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `}
  `;

  // Navigation & actions
  container.querySelector('#btn-back-piggy').addEventListener('click', () => {
    app.ui.showingPiggyStore = false;
    app.render();
  });

  container.querySelector('#btn-rename-piggy').addEventListener('click', () => {
    openRenamePiggyModal(app);
  });

  container.querySelectorAll('[data-shop-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.piggyShopTab = btn.dataset.shopTab;
      app.render();
      if (ui.piggyShopTab === 'leaderboard' && app.cloud?.status?.signedIn) {
        app.loadGlobalLeaderboard(app.cloud.leaderboard.sortBy, false);
      }
    });
  });

  if (shopTab === 'leaderboard') {
    bindLeaderboardEvents(container, app);
  }

  container.querySelector('#btn-closet-sell-mode')?.addEventListener('click', () => {
    ui.piggySellMode = !ui.piggySellMode;
    app.render();
  });

  container.querySelectorAll('[data-sell-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openConfirmSellModal(app, btn.dataset.sellItem);
    });
  });

  container.querySelectorAll('[data-sell-dup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = sellItemCopy(app, btn.dataset.sellDup);
      if (res) {
        app.render();
        app.showToast(`Sold 1 ${res.itemName} for +${res.sellCoins}🪙 (now ×${res.newCount})`);
      }
    });
  });

  container.querySelectorAll('[data-daily-offer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const offer = dailyShopOffers.find((o) => o.item.id === btn.dataset.dailyOffer);
      if (offer) openDailyShopItemModal(app, offer, today);
    });
  });

  container.querySelectorAll('[data-preview-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pack = COSTUME_PACKS.find((p) => p.id === btn.dataset.previewPack);
      if (pack) openPackPreviewModal(app, pack);
    });
  });

  container.querySelectorAll('[data-open-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pack = COSTUME_PACKS.find((p) => p.id === btn.dataset.openPack);
      if (pack) confirmOpenPackModal(app, pack);
    });
  });

  container.querySelectorAll('[data-closet-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.piggyClosetMode = btn.dataset.closetMode;
      app.render();
    });
  });

  container.querySelectorAll('[data-closet-pack]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.piggyClosetPackId = btn.dataset.closetPack;
      app.render();
    });
  });

  container.querySelectorAll('[data-closet-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.piggyClosetSlot = btn.dataset.closetSlot;
      app.render();
    });
  });

  container.querySelectorAll('[data-equip-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.equipSlot;
      const id = btn.dataset.equipId;
      g.equipped[slot] = id;
      ui.piggyCelebrateUntil = Date.now() + 2600;
      const item = ITEM_BY_ID[id];
      ui.piggyLastMessage = item ? `Oink! Wearing ${item.name}!` : 'Back to basics!';
      app.saveAndRender();
    });
  });
}

/**
 * Interactive Pack Preview Modal: shows every item in the pack, its rarity & live drop %,
 * and lets you click ANY item to live try it on your Pig!
 */
function openPackPreviewModal(app, pack) {
  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  const unlockedSet = new Set(g.unlockedItems);
  const oddsMap = getPackDropOdds(pack);
  const tierOdds = getPackTierOdds(pack);
  const canOpen = g.coins >= pack.coins;

  // Sort items highest rarity first so Mythic/Legendary shine at the top!
  const items = pack.pool
    .map((id) => ITEM_BY_ID[id])
    .filter(Boolean)
    .sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity));

  let tryingItem = items[0] || null;

  const renderModal = () => {
    const previewEquipped = tryingItem
      ? { ...g.equipped, [tryingItem.slot]: tryingItem.id }
      : g.equipped;

    const html = `
      <div style="display:flex; flex-direction:column; gap:9px;">
        <!-- Live Try-On Stage -->
        <div class="preview-stage">
          <div>${renderPigSVG('happy', previewEquipped, 108, 96)}</div>
          <div style="min-width:0; flex:1;">
            <div style="font-size:10px; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); font-weight:700;">
              Live Try-On
            </div>
            <div style="font-size:13.5px; font-weight:700; margin-top:2px;">
              ${tryingItem ? `${tryingItem.icon} ${escapeHtml(tryingItem.name)}` : 'Your Pig'}
            </div>
            ${tryingItem ? `
              <div style="display:flex; align-items:center; gap:6px; margin-top:4px; flex-wrap:wrap;">
                ${renderRarityBadge(tryingItem.rarity)}
                ${tryingItem.seasonal ? renderLimitedBadge() : ''}
                <span style="font-size:10.5px; color:var(--text-muted);">${SLOT_LABELS[tryingItem.slot] || tryingItem.slot}</span>
              </div>
            ` : ''}
            <div style="font-size:10.5px; color:var(--text-muted); margin-top:5px;">
              Tap any item below to preview it on ${escapeHtml(g.piggyName || 'Piggie')}!
            </div>
          </div>
        </div>

        <!-- Live Tier Drop Rates -->
        ${tierOdds.size > 0 ? `
          <div style="display:flex; flex-wrap:wrap; gap:4px; justify-content:center;">
            ${RARITY_ORDER.filter((r) => tierOdds.has(r)).map((r) => {
              const meta = RARITY_META[r];
              const pct = tierOdds.get(r);
              const pctStr = pct < 1
                ? pct.toFixed(2).replace(/0$/, '')
                : pct < 10
                  ? pct.toFixed(1).replace(/\.0$/, '')
                  : Math.round(pct);
              return `
                <span style="font-size:9.5px; font-weight:700; padding:2px 6px; border-radius:999px; color:${meta.color}; background:${meta.color}1a; border:1px solid ${meta.color}40;">
                  ${meta.label} ${pctStr}%
                </span>
              `;
            }).join('')}
          </div>
        ` : ''}

        <!-- Pack Items List -->
        <div class="preview-item-list">
          ${items.map((item) => {
            const owned = unlockedSet.has(item.id);
            const count = owned ? (g.itemCounts[item.id] || 1) : 0;
            const isTrying = tryingItem && tryingItem.id === item.id;
            const chance = oddsMap.get(item.id);
            const fmtChance = chance !== undefined
              ? (chance < 1 ? `${chance.toFixed(2).replace(/0$/, '')}%` : chance < 10 ? `${chance.toFixed(1).replace(/\.0$/, '')}%` : `${Math.round(chance)}%`)
              : '';
            return `
              <button
                type="button"
                class="preview-item-row ${isTrying ? 'active' : ''} ${item.rarity === 'mythic' ? 'mythic-row' : ''}"
                data-try-item="${item.id}"
              >
                <div style="display:flex; align-items:center; gap:7px; min-width:0;">
                  <span style="font-size:15px;">${item.icon}</span>
                  <div style="min-width:0; text-align:left;">
                    <div style="font-size:11.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; gap:5px;">
                      <span>${escapeHtml(item.name)}</span>
                      ${owned ? `<span class="dup-qty-pill">×${count}</span>` : ''}
                    </div>
                    <div style="font-size:10px; color:var(--text-muted);">${SLOT_LABELS[item.slot] || item.slot}</div>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                  ${renderRarityBadge(item.rarity)}
                  <span style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted); min-width:38px; text-align:right;">
                    ${fmtChance}
                  </span>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="modal-footer">
          <button type="button" id="pv-close" class="btn btn-sm">Close</button>
          <button
            type="button"
            id="pv-open-now"
            class="btn btn-sm ${canOpen ? 'btn-gold' : ''}"
            ${!canOpen ? 'disabled' : ''}
          >
            Open Pack (${pack.coins}🪙)
          </button>
        </div>
      </div>
    `;

    app.openModal(`${pack.icon} ${pack.name} (${items.length} Items)`, html, (body) => {
      body.querySelector('#pv-close').addEventListener('click', () => app.closeModal());
      body.querySelectorAll('[data-try-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          tryingItem = ITEM_BY_ID[btn.dataset.tryItem] || null;
          renderModal();
        });
      });
      body.querySelector('#pv-open-now')?.addEventListener('click', () => {
        app.closeModal();
        confirmOpenPackModal(app, pack);
      });
    });
  };

  renderModal();
}

function confirmOpenPackModal(app, pack) {
  if (!isPackAvailable(pack)) {
    app.showToast('This seasonal pack has expired!');
    app.render();
    return;
  }

  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  const unlockedSet = new Set(g.unlockedItems);
  const remainingCount = pack.pool.filter((id) => !unlockedSet.has(id)).length;
  const collectedCount = pack.pool.length - remainingCount;

  if (g.coins < pack.coins) {
    app.showToast(`Need ${pack.coins - g.coins} more coins!`);
    return;
  }

  const afterCoins = g.coins - pack.coins;
  const html = `
    <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px; padding:4px 0;">
      <div class="confirm-pack-orb" style="--pack-accent:${pack.accent};">
        <span>${pack.icon}</span>
      </div>
      <div>
        <div style="font-size:15px; font-weight:700;">Open ${escapeHtml(pack.name)}?</div>
        <div style="font-size:11.5px; color:var(--text-secondary); margin-top:3px;">
          ${collectedCount}/${pack.pool.length} unlocked
        </div>
      </div>

      <div class="confirm-balance-box">
        <span>🪙 ${g.coins}</span>
        <span style="color:var(--text-muted);">→</span>
        <strong style="color:#fbbf24;">🪙 ${afterCoins}</strong>
        <span style="color:#f87171; font-size:11px;">(-${pack.coins})</span>
      </div>

      <div style="display:flex; gap:8px; width:100%; margin-top:2px;">
        <button type="button" id="cp-cancel" class="btn" style="flex:1;">Cancel</button>
        <button type="button" id="cp-confirm" class="btn btn-gold" style="flex:1.3;">Open (${pack.coins}🪙)</button>
      </div>
    </div>
  `;

  app.openModal('Confirm Pack Purchase', html, (body) => {
    body.querySelector('#cp-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#cp-confirm').addEventListener('click', () => {
      openMysteryPack(app, pack);
    });
  });
}

function buildConfettiHTML(rarity) {
  const palettes = {
    mythic: ['#f43f5e', '#fbbf24', '#38bdf8', '#c084fc', '#34d399', '#fde047'],
    legendary: ['#fbbf24', '#fde047', '#f59e0b', '#fef08a', '#ffffff'],
    epic: ['#c084fc', '#a855f7', '#e879f9', '#818cf8', '#fde047'],
    rare: ['#38bdf8', '#60a5fa', '#7dd3fc', '#a5f3fc', '#fde047'],
    common: ['#94a3b8', '#cbd5e1', '#f472a4', '#fde047']
  };
  const colors = palettes[rarity] || palettes.common;
  const count = rarity === 'mythic' ? 18 : 14;
  return Array.from({ length: count }, (_, i) => {
    const angle = (360 / count) * i + (i % 2 ? 9 : -9);
    const dist = 62 + (i % 3) * 18;
    const rad = (angle * Math.PI) / 180;
    const tx = Math.round(Math.cos(rad) * dist);
    const ty = Math.round(Math.sin(rad) * dist);
    const rot = Math.round(angle * 2);
    const color = colors[i % colors.length];
    return `<span class="confetti-bit" style="--tx:${tx}px; --ty:${ty}px; --rot:${rot}deg; background:${color};"></span>`;
  }).join('');
}

function openMysteryPack(app, pack) {
  if (!isPackAvailable(pack)) {
    app.showToast('This seasonal pack has expired!');
    app.render();
    return;
  }

  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  const unlockedSet = new Set(g.unlockedItems);

  if (g.coins < pack.coins) {
    app.showToast(`Need ${pack.coins - g.coins} more coins!`);
    return;
  }

  const recentPullIds = Array.isArray(g.recentPackPulls?.[pack.id]) ? g.recentPackPulls[pack.id] : [];
  const item = rollPackItem(pack, { recentPullIds });
  if (!item) {
    app.showToast('This pack is empty.');
    return;
  }
  g.recentPackPulls[pack.id] = [item.id, ...recentPullIds].slice(0, 2);

  const isDuplicate = unlockedSet.has(item.id);
  const sellBackCoins = getDuplicateSellValue(pack.coins, item.rarity);

  // Deduct & persist immediately so closing mid-animation never loses the pull
  g.coins -= pack.coins;
  g.duplicateSellPrices[item.id] = Array.isArray(g.duplicateSellPrices[item.id])
    ? g.duplicateSellPrices[item.id]
    : [];
  g.duplicateSellPrices[item.id].push(sellBackCoins);
  if (isDuplicate) {
    g.itemCounts[item.id] = (g.itemCounts[item.id] || 1) + 1;
  } else {
    g.unlockedItems.push(item.id);
    g.itemCounts[item.id] = 1;
  }
  const newCount = g.itemCounts[item.id] || 1;
  g.history = g.history || [];
  g.history.unshift({
    label: `Opened ${pack.name}: ${item.name}${isDuplicate ? ` (×${newCount})` : ''}`,
    delta: -pack.coins,
    at: Date.now()
  });
  if (g.history.length > 50) g.history = g.history.slice(0, 50);
  app.saveOnly();
  app.updateHeader();

  if (app.data.settings.soundEnabled) playChime('packRoll');

  const rarityColor = (RARITY_META[item.rarity] && RARITY_META[item.rarity].color) || '#fbbf24';

  // Stage 1: Anticipation Shake + Energy Glow Animation
  const openingHtml = `
    <div class="pack-opening-stage" style="--rarity-glow:${rarityColor}; --pack-accent:${pack.accent};">
      <div class="pack-glow-ring"></div>
      <div class="pack-glow-ring ring-2"></div>
      <div class="pack-shaking-box">
        <span class="pack-shaking-icon">${pack.icon}</span>
      </div>
      <div class="pack-opening-label">Opening ${escapeHtml(pack.name)}…</div>
    </div>
  `;

  app.openModal(`${pack.icon} Opening…`, openingHtml);

  // Stage 2: Burst & Reveal after 1.15s
  setTimeout(() => {
    // Only render reveal if modal is still open
    if (app.els.modalBackdrop.classList.contains('hidden')) {
      app.render();
      return;
    }

    if (app.data.settings.soundEnabled) {
      playChime(item.rarity === 'mythic' || item.rarity === 'legendary' ? 'mythic' : 'redeem');
    }

    const previewEquipped = { ...g.equipped, [item.slot]: item.id };
    const canOpenAgain = g.coins >= pack.coins;

    const revealHtml = `
      <div class="pack-reveal-wrap" style="--rarity-glow:${rarityColor};">
        <div class="confetti-burst">${buildConfettiHTML(item.rarity)}</div>
        <div class="reveal-flash"></div>

        <div class="reveal-pop" style="display:flex; flex-direction:column; align-items:center; gap:9px; width:100%;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:center;">
            ${renderRarityBadge(item.rarity)}
            ${item.seasonal ? renderLimitedBadge() : ''}
            ${isDuplicate ? `<span class="dup-reveal-badge">DUPLICATE · ×${newCount}</span>` : ''}
          </div>

          <div class="reveal-pig-halo">
            ${renderPigSVG('celebrate', previewEquipped, 130, 116)}
          </div>

          <div>
            <div style="font-size:16px; font-weight:800;">${item.icon} ${escapeHtml(item.name)}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              ${isDuplicate
                ? `You now own ×${newCount} in your closet.`
                : `Unlocked in your ${SLOT_LABELS[item.slot] || item.slot} closet!`}
            </div>
          </div>

          ${isDuplicate ? `
            <div style="display:flex; gap:7px; width:100%; margin-top:4px;">
              <button type="button" id="pr-sell-dup" class="btn btn-gold btn-sm" style="flex:1.25;">Sell (+${sellBackCoins}🪙)</button>
              <button type="button" id="pr-keep" class="btn btn-sm" style="flex:1;">Keep (×${newCount})</button>
              ${canOpenAgain ? `<button type="button" id="pr-again" class="btn btn-sm" style="flex:0.95;">Again</button>` : ''}
            </div>
          ` : `
            <div style="display:flex; gap:7px; width:100%; margin-top:4px;">
              <button type="button" id="pr-keep" class="btn btn-sm" style="flex:1;">Closet</button>
              <button type="button" id="pr-equip" class="btn btn-gold btn-sm" style="flex:1.2;">Equip Now!</button>
              ${canOpenAgain ? `<button type="button" id="pr-again" class="btn btn-sm" style="flex:1;">Again (${pack.coins}🪙)</button>` : ''}
            </div>
          `}
        </div>
      </div>
    `;

    app.openModal(`${pack.icon} ${pack.name} Opened!`, revealHtml, (body) => {
      body.querySelector('#pr-sell-dup')?.addEventListener('click', () => {
        const res = sellItemCopy(app, item.id);
        app.closeModal();
        app.render();
        if (res) {
          app.showToast(`Sold duplicate ${res.itemName} for +${res.sellCoins}🪙!`);
        }
      });
      body.querySelector('#pr-keep').addEventListener('click', () => {
        app.closeModal();
        app.render();
        if (isDuplicate) {
          app.showToast(`Kept ${item.name} (×${newCount} in Closet)`);
        }
      });
      body.querySelector('#pr-equip')?.addEventListener('click', () => {
        g.equipped[item.slot] = item.id;
        app.ui.piggyClosetSlot = item.slot;
        app.ui.piggyCelebrateUntil = Date.now() + 4000;
        app.ui.piggyLastMessage = `Loving my new ${item.name}!`;
        app.closeModal();
        app.saveAndRender();
        app.showToast(`Equipped ${item.name}!`);
      });
      body.querySelector('#pr-again')?.addEventListener('click', () => {
        app.closeModal();
        confirmOpenPackModal(app, pack);
      });
    });
  }, 1150);
}

function openRenamePiggyModal(app) {
  const g = app.data.gamification;
  const html = `
    <form id="rename-piggy-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Pig Name</label>
        <input id="rp-name" class="input" type="text" maxlength="24" value="${escapeHtml(g.piggyName || 'Piggie')}" required />
      </div>
      <div class="modal-footer">
        <span></span>
        <div style="display:flex; gap:6px;">
          <button type="button" id="rp-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </div>
    </form>
  `;
  app.openModal('Name Your Pig', html, (body) => {
    body.querySelector('#rp-name').focus();
    body.querySelector('#rp-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#rename-piggy-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = body.querySelector('#rp-name').value.trim();
      if (!name) return;
      g.piggyName = name;
      app.closeModal();
      app.saveAndRender();
    });
  });
}

function formatCoinsCompact(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function renderRankMedal(rank) {
  if (rank === 1) return '<span class="lb-medal gold">🥇</span>';
  if (rank === 2) return '<span class="lb-medal silver">🥈</span>';
  if (rank === 3) return '<span class="lb-medal bronze">🥉</span>';
  return `<span class="lb-rank-num">#${rank}</span>`;
}

function renderLeaderboardScore(entry, sortBy) {
  if (sortBy === 'netWorth') {
    const net = Number(entry.totalNetWorth) || 0;
    const cash = Number(entry.currentCoins) || 0;
    const itemsVal = Number(entry.closetWorth) || 0;
    return `
      <div class="lb-score-main coin-accent">💎 ${formatCoinsCompact(net)}</div>
      <div class="lb-score-sub" title="Current coins (${formatCoinsCompact(cash)}) + Closet items worth (${formatCoinsCompact(itemsVal)})">
        🪙${formatCoinsCompact(cash)} + 👕${formatCoinsCompact(itemsVal)}
      </div>
    `;
  }
  if (sortBy === 'items') {
    const count = Number(entry.unlockedCount) || 1;
    const net = Number(entry.totalNetWorth) || 0;
    return `
      <div class="lb-score-main" style="color:#34d399;">👕 ${count}</div>
      <div class="lb-score-sub">💎 ${formatCoinsCompact(net)}</div>
    `;
  }
  // Default: 'level' (tie-broken by all-time coins earned)
  return `
    <div class="lb-score-main level-accent">Lv.${entry.level}</div>
    <div class="lb-score-sub">🪙 ${formatCoinsCompact(entry.coinNetWorth)} earned</div>
  `;
}

function renderLeaderboardTabHTML(app) {
  const cloud = app.cloud || {};
  const status = cloud.status || {};
  const lb = cloud.leaderboard || { sortBy: 'level', loading: false, entries: [], myEntry: null, error: null };

  if (!status.signedIn) {
    return `
      <div class="lb-join-card">
        <div class="lb-join-icon">🏆</div>
        <div class="lb-join-title">Global Piggy Leaderboards</div>
        <div class="lb-join-desc">
          Sign in from <strong>Settings → Account &amp; Cloud Sync</strong> to compete by <strong>Level</strong>, <strong>Net Worth</strong> (coins + closet value), and <strong>Items Owned</strong>.
        </div>
        <button type="button" id="btn-lb-account" class="btn btn-primary btn-sm" style="width:100%; margin-top:4px;">
          👤 Open Account Settings
        </button>
      </div>
    `;
  }

  const sortBy = lb.sortBy === 'netWorth' || lb.sortBy === 'items' ? lb.sortBy : 'level';
  const entries = lb.entries || [];
  const myEntry = lb.myEntry || null;

  return `
    <div class="lb-toolbar">
      <div class="lb-sort-pills">
        <button type="button" class="lb-sort-pill ${sortBy === 'level' ? 'active' : ''}" data-lb-sort="level">
          ⭐ Level
        </button>
        <button type="button" class="lb-sort-pill ${sortBy === 'netWorth' ? 'active' : ''}" data-lb-sort="netWorth">
          💎 Net Worth
        </button>
        <button type="button" class="lb-sort-pill ${sortBy === 'items' ? 'active' : ''}" data-lb-sort="items">
          👕 Items
        </button>
      </div>
      <div style="display:flex; align-items:center; gap:4px;">
        <button type="button" id="btn-lb-refresh" class="tiny-btn" title="Sync & refresh leaderboard" ${lb.loading ? 'disabled' : ''}>
          ${lb.loading ? '…' : '↻'}
        </button>
        <button type="button" id="btn-lb-cloud-settings" class="tiny-btn" title="Account & Cloud Sync settings">
          👤
        </button>
      </div>
    </div>

    ${status.leaderboardOptIn === false ? `
      <div class="lb-optout-banner">
        <span>You’re hidden from Global Leaderboards.</span>
        <button type="button" id="btn-lb-optin" class="btn btn-sm btn-gold" style="padding:3px 8px; font-size:10.5px;">Join Ranks</button>
      </div>
    ` : ''}

    ${status.user?.isAnonymous ? `
      <div class="lb-guest-strip">
        <span>Guest mode · Syncs on this Mac</span>
        <button type="button" id="btn-lb-upgrade" class="lb-link-btn">Save with Email ›</button>
      </div>
    ` : ''}

    ${myEntry ? `
      <div class="lb-my-card">
        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
          <div class="lb-my-rank">${myEntry.rank ? `#${myEntry.rank}` : 'Top 50+'}</div>
          <div class="lb-avatar-wrap">
            ${renderPigSVG('happy', myEntry.equipped, 40, 36)}
          </div>
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${escapeHtml(myEntry.piggyName)} <span class="lb-you-pill">You</span>
            </div>
            <div style="font-size:10.5px; color:var(--text-secondary);">
              Lv.${myEntry.level} ${escapeHtml(myEntry.levelTitle)} · 🔥${myEntry.streakDays}d
            </div>
          </div>
        </div>
        <div class="lb-score-col">
          ${renderLeaderboardScore(myEntry, sortBy)}
        </div>
      </div>
    ` : ''}

    ${lb.error ? `
      <div class="lb-error-box">
        <div>${escapeHtml(lb.error)}</div>
        <button type="button" id="btn-lb-retry" class="btn btn-sm" style="margin-top:6px;">Try Again</button>
      </div>
    ` : lb.loading && entries.length === 0 ? `
      <div class="empty-state" style="padding:26px 12px;">
        <div class="empty-state-icon">🏆</div>
        <p>Loading global rankings…</p>
      </div>
    ` : entries.length === 0 ? `
      <div class="empty-state" style="padding:24px 12px;">
        <div class="empty-state-icon">🐷</div>
        <p>No pigs on the leaderboard yet. Sync your progress to claim #1!</p>
        <button type="button" id="btn-lb-sync-first" class="btn btn-gold btn-sm" style="margin-top:8px;">
          ☁️ Publish My Piggy
        </button>
      </div>
    ` : `
      <div class="lb-list">
        ${entries.map((entry) => `
          <div class="lb-row ${entry.isMe ? 'is-me' : ''} ${entry.rank <= 3 ? `top-${entry.rank}` : ''}">
            <div class="lb-rank-col">${renderRankMedal(entry.rank)}</div>
            <div class="lb-avatar-wrap">
              ${renderPigSVG('happy', entry.equipped, 38, 34)}
            </div>
            <div class="lb-info-col">
              <div class="lb-name-row">
                <span class="lb-pig-name">${escapeHtml(entry.piggyName)}</span>
                ${entry.isMe ? '<span class="lb-you-pill">You</span>' : ''}
              </div>
              <div class="lb-sub-row">
                ${entry.displayName ? `<span>@${escapeHtml(entry.displayName)}</span> · ` : ''}
                <span>Lv.${entry.level} ${escapeHtml(entry.levelTitle)}</span>
                ${entry.streakDays > 0 ? ` · <span>🔥${entry.streakDays}d</span>` : ''}
              </div>
            </div>
            <div class="lb-score-col">
              ${renderLeaderboardScore(entry, sortBy)}
            </div>
          </div>
        `).join('')}
      </div>
      <div class="lb-footnote">
        ${sortBy === 'netWorth'
          ? 'Ranked by Net Worth (current coins + value of all owned items)'
          : sortBy === 'items'
            ? 'Ranked by # of unique items owned, tie-broken by Net Worth'
            : 'Ranked by Piggy Level, tie-broken by all-time coins earned'}
        ${lb.fetchedAt ? ` · Updated ${formatRelativeTime(lb.fetchedAt)}` : ''}
      </div>
    `}
  `;
}

function bindLeaderboardEvents(container, app) {
  container.querySelector('#btn-lb-account')?.addEventListener('click', () => {
    app.openCloudSettings();
  });

  container.querySelector('#btn-lb-cloud-settings')?.addEventListener('click', () => {
    app.openCloudSettings();
  });

  container.querySelector('#btn-lb-upgrade')?.addEventListener('click', () => {
    app.openCloudSettings();
  });

  container.querySelectorAll('[data-lb-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      app.loadGlobalLeaderboard(btn.dataset.lbSort, true);
    });
  });

  container.querySelector('#btn-lb-refresh')?.addEventListener('click', async () => {
    await app.pushCloudNow(true);
    await app.loadGlobalLeaderboard(app.cloud.leaderboard.sortBy, true);
    app.showToast('🏆 Leaderboard refreshed');
  });

  container.querySelector('#btn-lb-retry')?.addEventListener('click', () => {
    app.loadGlobalLeaderboard(app.cloud.leaderboard.sortBy, true);
  });

  container.querySelector('#btn-lb-sync-first')?.addEventListener('click', async () => {
    await app.pushCloudNow(true);
    await app.loadGlobalLeaderboard(app.cloud.leaderboard.sortBy, true);
  });

  container.querySelector('#btn-lb-optin')?.addEventListener('click', async () => {
    const res = await window.plannerAPI.cloud.updatePrefs({
      leaderboardOptIn: true,
      plannerData: app.data
    });
    if (res && res.ok) {
      app.cloud.status = res.status;
      app.showToast('🏆 You’re back on Global Leaderboards!');
      await app.loadGlobalLeaderboard(app.cloud.leaderboard.sortBy, true);
    } else {
      app.showToast((res && res.error) || 'Could not update preference');
    }
  });
}

function openDailyShopItemModal(app, offer, todayKey) {
  const g = app.data.gamification;
  ensureWardrobeDefaults(g);
  const { item, pack, price } = offer;
  const unlockedSet = new Set(g.unlockedItems);
  const owned = unlockedSet.has(item.id);
  const count = owned ? (g.itemCounts[item.id] || 1) : 0;
  const boughtTodayList = Array.isArray(g.dailyShopPurchasedByDate?.[todayKey])
    ? g.dailyShopPurchasedByDate[todayKey]
    : [];
  const boughtToday = boughtTodayList.includes(item.id);
  const canAfford = g.coins >= price;
  const afterCoins = g.coins - price;
  const rarityColor = (RARITY_META[item.rarity] && RARITY_META[item.rarity].color) || '#fbbf24';
  const previewEquipped = { ...g.equipped, [item.slot]: item.id };

  const html = `
    <div style="text-align:center; display:flex; flex-direction:column; align-items:center; gap:9px; padding:4px 0;">
      <div class="reveal-pig-halo" style="--rarity-glow:${rarityColor};">
        ${renderPigSVG('happy', previewEquipped, 122, 110)}
      </div>

      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:center;">
        ${renderRarityBadge(item.rarity)}
        ${item.seasonal ? renderLimitedBadge() : ''}
        <span style="font-size:10.5px; color:var(--text-muted);">${SLOT_LABELS[item.slot] || item.slot}</span>
        ${owned ? `<span class="dup-qty-pill">Owned ×${count}</span>` : ''}
      </div>

      <div>
        <div style="font-size:16px; font-weight:800;">${item.icon} ${escapeHtml(item.name)}</div>
        <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
          From ${pack.icon} ${escapeHtml(pack.name)} (${pack.coins}🪙/pack) · Guaranteed direct buy
        </div>
      </div>

      ${boughtToday ? `
        <div class="confirm-balance-box" style="color:#34d399;">
          ✓ Purchased from today’s Daily Shop
        </div>
        <div style="display:flex; gap:8px; width:100%; margin-top:2px;">
          <button type="button" id="ds-cancel" class="btn" style="flex:1;">Close</button>
          <button type="button" id="ds-equip-owned" class="btn btn-gold" style="flex:1.2;">Equip Now!</button>
        </div>
      ` : `
        <div class="confirm-balance-box">
          <span>🪙 ${g.coins.toLocaleString()}</span>
          <span style="color:var(--text-muted);">→</span>
          <strong style="color:${canAfford ? '#fbbf24' : '#f87171'};">
            ${canAfford ? `🪙 ${afterCoins.toLocaleString()}` : `Need ${(price - g.coins).toLocaleString()} more`}
          </strong>
          ${canAfford ? `<span style="color:#f87171; font-size:11px;">(-${price.toLocaleString()})</span>` : ''}
        </div>

        <div style="display:flex; gap:8px; width:100%; margin-top:2px;">
          <button type="button" id="ds-cancel" class="btn" style="flex:1;">Cancel</button>
          <button
            type="button"
            id="ds-buy"
            class="btn ${canAfford ? 'btn-gold' : ''}"
            style="flex:1.4;"
            ${!canAfford ? 'disabled' : ''}
          >
            🛍️ Buy Guaranteed (${price.toLocaleString()}🪙)
          </button>
        </div>
      `}
    </div>
  `;

  app.openModal('🛍️ Daily Direct Shop', html, (body) => {
    body.querySelector('#ds-cancel')?.addEventListener('click', () => app.closeModal());

    body.querySelector('#ds-equip-owned')?.addEventListener('click', () => {
      g.equipped[item.slot] = item.id;
      app.ui.piggyCelebrateUntil = Date.now() + 3000;
      app.ui.piggyLastMessage = `Oink! Wearing ${item.name}!`;
      app.closeModal();
      app.saveAndRender();
      app.showToast(`Equipped ${item.name}!`);
    });

    body.querySelector('#ds-buy')?.addEventListener('click', () => {
      if (g.coins < price) {
        app.showToast(`Need ${price - g.coins} more coins!`);
        return;
      }

      const sellBackCoins = getDuplicateSellValue(pack.coins, item.rarity);
      g.coins -= price;
      g.duplicateSellPrices[item.id] = Array.isArray(g.duplicateSellPrices[item.id])
        ? g.duplicateSellPrices[item.id]
        : [];
      g.duplicateSellPrices[item.id].push(sellBackCoins);

      if (unlockedSet.has(item.id)) {
        g.itemCounts[item.id] = (g.itemCounts[item.id] || 1) + 1;
      } else {
        g.unlockedItems.push(item.id);
        g.itemCounts[item.id] = 1;
      }

      g.dailyShopPurchasedByDate = g.dailyShopPurchasedByDate || {};
      const list = Array.isArray(g.dailyShopPurchasedByDate[todayKey])
        ? [...g.dailyShopPurchasedByDate[todayKey]]
        : [];
      if (!list.includes(item.id)) list.push(item.id);
      g.dailyShopPurchasedByDate[todayKey] = list;

      // Prune old purchase dates beyond last 7 days
      const allDates = Object.keys(g.dailyShopPurchasedByDate).sort();
      if (allDates.length > 7) {
        for (const oldKey of allDates.slice(0, allDates.length - 7)) {
          delete g.dailyShopPurchasedByDate[oldKey];
        }
      }

      const newCount = g.itemCounts[item.id] || 1;
      g.history = g.history || [];
      g.history.unshift({
        label: `Daily Shop: ${item.name}${newCount > 1 ? ` (×${newCount})` : ''}`,
        delta: -price,
        at: Date.now()
      });
      if (g.history.length > 50) g.history = g.history.slice(0, 50);

      if (app.data.settings.soundEnabled) {
        playChime(item.rarity === 'mythic' || item.rarity === 'legendary' ? 'mythic' : 'redeem');
      }

      app.ui.piggyCelebrateUntil = Date.now() + 4500;
      app.ui.piggyLastMessage = `Got ${item.name} from the Daily Shop! 🛍️`;
      app.saveOnly();
      app.updateHeader();

      const boughtHtml = `
        <div class="pack-reveal-wrap" style="--rarity-glow:${rarityColor};">
          <div class="confetti-burst">${buildConfettiHTML(item.rarity)}</div>
          <div class="reveal-flash"></div>
          <div class="reveal-pop" style="display:flex; flex-direction:column; align-items:center; gap:9px; width:100%;">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:center;">
              ${renderRarityBadge(item.rarity)}
              ${item.seasonal ? renderLimitedBadge() : ''}
            </div>
            <div class="reveal-pig-halo">
              ${renderPigSVG('celebrate', previewEquipped, 128, 114)}
            </div>
            <div>
              <div style="font-size:16px; font-weight:800;">${item.icon} ${escapeHtml(item.name)}</div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                Purchased from today’s Daily Shop!
              </div>
            </div>
            <div style="display:flex; gap:8px; width:100%; margin-top:4px;">
              <button type="button" id="ds-done" class="btn btn-sm" style="flex:1;">Closet</button>
              <button type="button" id="ds-equip" class="btn btn-gold btn-sm" style="flex:1.3;">Equip Now!</button>
            </div>
          </div>
        </div>
      `;

      app.openModal('🎉 Item Purchased!', boughtHtml, (b2) => {
        b2.querySelector('#ds-done')?.addEventListener('click', () => {
          app.closeModal();
          app.render();
        });
        b2.querySelector('#ds-equip')?.addEventListener('click', () => {
          g.equipped[item.slot] = item.id;
          app.ui.piggyCelebrateUntil = Date.now() + 4000;
          app.ui.piggyLastMessage = `Loving my new ${item.name}!`;
          app.closeModal();
          app.saveAndRender();
          app.showToast(`Equipped ${item.name}!`);
        });
      });
    });
  });
}
