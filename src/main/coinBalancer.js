const fs = require('fs');
const path = require('path');
const { app, safeStorage } = require('electron');

function getConfigPath() {
  return path.join(app.getPath('userData'), 'ai-balancer.json');
}

function encodeSecret(str) {
  if (!str) return '';
  try {
    if (safeStorage && safeStorage.isEncryptionAvailable()) {
      return 'enc:' + safeStorage.encryptString(str).toString('base64');
    }
  } catch (_) {}
  return str;
}

function decodeSecret(str) {
  if (!str) return '';
  if (str.startsWith('enc:')) {
    try {
      if (safeStorage && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(str.slice(4), 'base64'));
      }
    } catch (_) {
      return '';
    }
  }
  return str;
}

function loadAIConfig() {
  try {
    const p = getConfigPath();
    if (!fs.existsSync(p)) return { geminiApiKey: '' };
    const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
    return { geminiApiKey: decodeSecret(raw.geminiApiKey || '') };
  } catch (_) {
    return { geminiApiKey: '' };
  }
}

function saveAIConfig({ geminiApiKey }) {
  const p = getConfigPath();
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const toStore = { geminiApiKey: encodeSecret((geminiApiKey || '').trim()) };
  const tmp = `${p}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(toStore, null, 2), 'utf8');
  fs.renameSync(tmp, p);
  return { hasApiKey: Boolean((geminiApiKey || '').trim()) };
}

function getAIConfigStatus() {
  const cfg = loadAIConfig();
  return { hasApiKey: Boolean(cfg.geminiApiKey) };
}

/**
 * Built-in smart balancer (zero setup, works offline):
 * Uses a progressive dollar-to-coin effort curve calibrated to the user's
 * daily coin earning rate (~75 coins/day default).
 * - Small treats ($5-$15): ~10 coins per $1
 * - Medium items ($15-$75): gentle progressive curve so they feel earnable
 * - Big goals ($75+): scales smoothly without feeling impossible
 */
function smartLocalBalance({ name, priceUsd, dailyCoins = 75, notes = '' }) {
  const safeDaily = Math.max(35, Math.min(250, Number(dailyCoins) || 75));
  const price = Number(priceUsd);
  const lower = `${name || ''} ${notes || ''}`.toLowerCase();

  let coins;
  let tier;
  let reasoning;

  if (!Number.isFinite(price) || price <= 0) {
    // Non-dollar reward (e.g. "1 hr gaming", "skip chores", "movie night")
    if (/(weekend|trip|day off|all day|concert|shopping spree)/i.test(lower)) {
      coins = Math.round((safeDaily * 3.5) / 5) * 5;
      tier = 'Big Reward';
      reasoning = `A major treat like "${name}" is balanced at ${coins} coins (~3–4 productive days).`;
    } else if (/(movie|episode|game|roblox|risk|hour|nap|treat|dessert)/i.test(lower)) {
      coins = Math.round((safeDaily * 0.65) / 5) * 5;
      tier = 'Quick Treat';
      reasoning = `Balanced at ${coins} coins — earnable after a few focused tasks today!`;
    } else {
      coins = Math.round((safeDaily * 1.4) / 5) * 5;
      tier = 'Mid Reward';
      reasoning = `Balanced at ${coins} coins (~1–2 days of steady progress).`;
    }
  } else {
    // Progressive effort curve: ~10 coins/$ for small items, tapering softly for expensive goals
    // Formula: 11 * price^0.93, adjusted slightly by user's daily earning pace
    const paceFactor = Math.max(0.8, Math.min(1.35, safeDaily / 75));
    const rawCoins = 11 * Math.pow(price, 0.92) * paceFactor;
    const step = rawCoins >= 500 ? 25 : rawCoins >= 150 ? 10 : 5;
    coins = Math.max(15, Math.round(rawCoins / step) * step);

    const estDays = Math.max(0.5, +(coins / safeDaily).toFixed(1));
    if (price <= 12) {
      tier = 'Quick Treat';
      reasoning = `At $${price.toFixed(2)}, ${coins} coins takes ~${estDays} day${estDays === 1 ? '' : 's'} of tasks — great small reward!`;
    } else if (price <= 45) {
      tier = 'Mid Reward';
      reasoning = `At $${price.toFixed(2)}, ${coins} coins is ~${estDays} days of consistent work — rewarding without dragging on.`;
    } else if (price <= 150) {
      tier = 'Big Goal';
      reasoning = `At $${price.toFixed(2)}, ${coins} coins scales smoothly (~${Math.round(estDays)} days of tasks) to keep you motivated.`;
    } else {
      tier = 'Epic Milestone';
      reasoning = `At $${price.toFixed(2)}, ${coins} coins is a big savings goal (~${Math.max(2, Math.round(estDays / 7))} weeks of steady habits).`;
    }
  }

  const estimatedDays = Math.max(0.5, +(coins / safeDaily).toFixed(1));
  return {
    coins,
    tier,
    estimatedDays,
    reasoning,
    source: 'smart-curve'
  };
}

/**
 * Uses Gemini 2.5 Flash if the user has configured a free Gemini API key;
 * falls back cleanly to the built-in smart balancer otherwise.
 */
async function balanceRewardItem({ name, priceUsd, notes = '', dailyCoins = 75, currentCoins = 0 }) {
  const cfg = loadAIConfig();
  const fallback = smartLocalBalance({ name, priceUsd, dailyCoins, notes });

  if (!cfg.geminiApiKey) {
    return fallback;
  }

  const prompt = `You are the game-economy balancer for a student/personal productivity app called "Top Planner" with a Piggy Bank coin system.
Economy rules:
- Completing an Easy task gives ~10-15 coins, Medium gives ~20-30 coins, Hard gives ~35-55 coins, Epic gives ~55-90 coins (higher if planned ahead and finished early).
- Finishing a 25-min Pomodoro Focus session gives +10 coins.
- This user's estimated pace is ~${Math.round(dailyCoins || 75)} coins per active day (current balance: ${Math.round(currentCoins || 0)} coins).

Balance a fair, motivating coin price for this real-life wishlist reward:
- Item: "${name}"
- Real-world USD price: ${Number(priceUsd) > 0 ? `$${Number(priceUsd).toFixed(2)}` : 'Not specified (activity/treat)'}
- Notes: "${notes || 'none'}"

Guidelines:
- Roughly ~10 coins per $1 for small treats ($5-$20), with a gentle progressive curve for pricier items ($50-$300+) so big goals feel challenging yet genuinely achievable.
- Round coins to a clean multiple of 5 (or 25 if over 500).
- Return ONLY valid JSON with keys: "coins" (integer >= 15), "tier" (one of "Quick Treat", "Mid Reward", "Big Goal", "Epic Milestone"), "estimatedDays" (number), "reasoning" (1 short upbeat sentence, max 120 chars).`;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cfg.geminiApiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(text);
    const coins = Math.max(15, Math.round(Number(parsed.coins) / 5) * 5);
    if (!Number.isFinite(coins)) throw new Error('Invalid coin value');

    return {
      coins,
      tier: parsed.tier || fallback.tier,
      estimatedDays: Number(parsed.estimatedDays) || fallback.estimatedDays,
      reasoning: String(parsed.reasoning || fallback.reasoning).slice(0, 160),
      source: 'gemini-ai'
    };
  } catch (err) {
    return {
      ...fallback,
      aiWarning: err.message
    };
  }
}

module.exports = {
  loadAIConfig,
  saveAIConfig,
  getAIConfigStatus,
  smartLocalBalance,
  balanceRewardItem
};
