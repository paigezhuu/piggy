const { getAI, getGenerativeModel, GoogleAIBackend, Schema } = require('firebase/ai');
const { loadAIConfig } = require('./coinBalancer');

const AI_LOGIC_MODEL = 'gemini-3.5-flash-lite';

const DIFFICULTY_SPEC = {
  spam: { min: 0, max: 0, minMinutes: 0 },
  trivial: { min: 3, max: 6, minMinutes: 0 },
  easy: { min: 8, max: 14, minMinutes: 2 },
  medium: { min: 18, max: 28, minMinutes: 10 },
  hard: { min: 34, max: 48, minMinutes: 25 },
  epic: { min: 55, max: 75, minMinutes: 45 }
};

function normalizeTitle(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenJaccard(a, b) {
  const ta = new Set(normalizeTitle(a).split(' ').filter((w) => w.length > 1));
  const tb = new Set(normalizeTitle(b).split(' ').filter((w) => w.length > 1));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const w of ta) if (tb.has(w)) inter++;
  return inter / (ta.size + tb.size - inter);
}

function detectSpamOrDuplicate(title, recentTaskTitles = []) {
  const raw = String(title || '').trim();
  const norm = normalizeTitle(raw);

  // Too short or no real letters
  if (norm.length < 2 || !/[a-z]/.test(norm)) {
    return {
      difficulty: 'spam',
      baseCoins: 0,
      minMinutes: 0,
      flagged: 'spam',
      reason: 'Not a real actionable task (0🪙)',
      source: 'guard'
    };
  }

  // Repeated characters or keyboard mashing
  if (/^(.)\1{2,}$/.test(norm.replace(/\s/g, ''))) {
    return {
      difficulty: 'spam',
      baseCoins: 0,
      minMinutes: 0,
      flagged: 'spam',
      reason: 'Looks like placeholder text (0🪙)',
      source: 'guard'
    };
  }

  const spamPatterns = [
    /^(test|testing|asdf|asdfgh|qwerty|zxcv|hjkl|abc|abcd|123|1234|hello|hi|hey|ok|okay|done|nothing|none|blank|idk|lol|haha|bruh|task|new task|fake|fake task|free coins|give me coins|coins|money|farm|cheat|hack|spam)$/i,
    /\b(free coins|give me coins|infinite coins|farm coins|cheat coins|fake task)\b/i,
    /^(breathe|blink|exist|sit|click|press|open app|close app)$/i,
    /(asdf|sdfg|dfgh|fghj|ghjk|hjkl|jkl|qwer|wert|erty|rtyu|tyui|yuio|uiop|zxcv|xcvb|cvbn|vbnm|lkjh|kjhg|jhgf|hgfd|gfds|fdsa)/i
  ];
  if (spamPatterns.some((re) => re.test(norm))) {
    return {
      difficulty: 'spam',
      baseCoins: 0,
      minMinutes: 0,
      flagged: 'spam',
      reason: 'Detected test/non-task entry (0🪙)',
      source: 'guard'
    };
  }

  // Long consonant-heavy gibberish token (e.g. "sdfjklhdsf" or "xjkwpqz")
  const words = norm.split(' ').filter(Boolean);
  if (
    words.length <= 2 &&
    words.every((w) => {
      if (w.length < 6) return false;
      const vowels = (w.match(/[aeiouy]/g) || []).length;
      return vowels === 0 || (w.length >= 8 && vowels <= 1);
    })
  ) {
    return {
      difficulty: 'spam',
      baseCoins: 0,
      minMinutes: 0,
      flagged: 'spam',
      reason: 'Looks like keyboard mash (0🪙)',
      source: 'guard'
    };
  }

  // Duplicate check against today's recent tasks
  for (const prev of recentTaskTitles || []) {
    const prevNorm = normalizeTitle(prev);
    if (!prevNorm) continue;
    if (prevNorm === norm || (norm.length >= 6 && tokenJaccard(norm, prevNorm) >= 0.85)) {
      return {
        difficulty: 'spam',
        baseCoins: 0,
        minMinutes: 0,
        flagged: 'duplicate',
        reason: 'Duplicate of a task already added today (0🪙)',
        source: 'guard'
      };
    }
  }

  return null;
}

/**
 * Smart offline heuristic classifier — runs instantaneously as an initial estimate
 * and as a seamless fallback when Firebase AI Logic / Gemini API is unavailable.
 */
function heuristicEvaluateTask({ title = '', notes = '', projectName = '', recentTaskTitles = [] }) {
  const blocked = detectSpamOrDuplicate(title, recentTaskTitles);
  if (blocked) return blocked;

  const text = `${title} ${notes}`.toLowerCase();
  const norm = normalizeTitle(title);

  // Trivial micro-habits (< 1 min effort)
  if (
    /\b(drink water|take vitamin|take meds|take pill|stretch|stand up|check phone|check time|brush teeth|wash face|make bed|feed pet|open laptop|log in|login|sign in)\b/i.test(
      text
    ) &&
    text.length < 70
  ) {
    return {
      difficulty: 'trivial',
      baseCoins: 5,
      minMinutes: 0,
      reason: 'Quick micro-habit (5🪙)',
      source: 'local-ai'
    };
  }

  let explicitMinutes = null;
  const hourMatch = text.match(/(\d+(?:\.\d+)?)[\s-]*(hr|hrs|hour|hours)\b/i);
  if (hourMatch) {
    explicitMinutes = Number(hourMatch[1]) * 60;
  }
  const minMatch = text.match(/(\d+)[\s-]*(min|mins|minute|minutes)\b/i);
  if (minMatch) {
    const m = Number(minMatch[1]);
    explicitMinutes = explicitMinutes !== null ? explicitMinutes + m : m;
  }

  let difficulty = 'easy';
  let score = 14;

  if (explicitMinutes !== null && Number.isFinite(explicitMinutes)) {
    // Explicit duration directly calibrates the tier:
    // <5m = Tiny, 5-20m = Easy, 20m-2h = Medium, 2-5h = Hard, 5h+ = Epic
    if (explicitMinutes >= 300) {
      difficulty = 'epic';
      score = 55 + Math.min(20, Math.round(((explicitMinutes - 300) / 300) * 20));
    } else if (explicitMinutes >= 120) {
      difficulty = 'hard';
      score = 34 + Math.min(14, Math.round(((explicitMinutes - 120) / 180) * 14));
    } else if (explicitMinutes >= 20) {
      difficulty = 'medium';
      score = 18 + Math.min(10, Math.round(((explicitMinutes - 20) / 100) * 10));
    } else if (explicitMinutes >= 5) {
      difficulty = 'easy';
      score = 8 + Math.min(6, Math.round(((explicitMinutes - 5) / 15) * 6));
    } else {
      difficulty = 'trivial';
      score = 5;
    }
  } else {
    // No explicit duration — infer effort from pages/chapters & task complexity
    const pageMatch = text.match(/(\d+)[\s-]*(page|pages|pg|pgs|chapter|chapters)\b/i);
    let pageTier = null;
    if (pageMatch) {
      const cnt = Number(pageMatch[1]);
      if (cnt >= 10) {
        pageTier = 'epic';
        score = 62;
      } else if (cnt >= 4) {
        pageTier = 'hard';
        score = 40;
      } else if (cnt >= 1) {
        pageTier = 'medium';
        score = 22;
      }
    }

    if (pageTier) {
      difficulty = pageTier;
    } else if (
      /\b(thesis|dissertation|capstone|research paper|term paper|final project|full midterm review|full final review|sat practice|act practice|mcat|lsat|tax return|move apartment|ship release|launch app|deep clean whole house)\b/i.test(
        text
      )
    ) {
      // 5+ hour major multi-session milestones
      difficulty = 'epic';
      score = 60;
    } else if (
      /\b(study for .*exam|study for .*midterm|study for .*final|midterm|final exam|lab report|term essay|problem set|pset|build .*feature|refactor|full presentation|portfolio|apply to .*jobs|deep clean)\b/i.test(
        text
      )
    ) {
      // 2-5 hour deep work blocks
      difficulty = 'hard';
      score = 40;
    } else if (
      /\b(homework|hw|assignment|worksheet|essay|study|reading|read|notes|review|practice|workout|gym|run \d|5k|10k|groceries|meal prep|laundry|clean|organize|dishes|cook|bake|draft|outline|plan|budget|meeting|slides|presentation|code|debug|edit|revise|quiz)\b/i.test(
        text
      )
    ) {
      // 20 min - 2 hours everyday focused tasks
      difficulty = 'medium';
      score = 22;
    } else if (
      /\b(email|reply|text|call|dm|message|schedule|book|rsvp|order|buy|pick up|drop off|pay bill|trash|water plant|remind|check|print|send|upload|download|submit)\b/i.test(
        text
      )
    ) {
      // 5-20 min quick chores
      difficulty = 'easy';
      score = 10;
    } else {
      // Neutral default for plain unspecified tasks
      difficulty = norm.split(' ').length >= 5 ? 'medium' : 'easy';
      score = difficulty === 'medium' ? 20 : 12;
    }

    if (String(notes || '').trim().length >= 50) score += 3;
    if (/\b(school|work|study|class|course)\b/i.test(String(projectName || '')) && score >= 18) {
      score += 2;
    }
  }

  const spec = DIFFICULTY_SPEC[difficulty];
  const baseCoins = Math.max(spec.min, Math.min(spec.max, Math.round(score)));

  const labels = {
    trivial: 'Tiny task (<5m)',
    easy: 'Quick task (5–20m)',
    medium: 'Standard task (<2h)',
    hard: 'Heavy work (2–5h)',
    epic: 'Major project (5h+)'
  };

  return {
    difficulty,
    baseCoins,
    minMinutes: spec.minMinutes,
    reason: `${labels[difficulty]} · ${baseCoins}🪙`,
    source: 'local-ai'
  };
}

function sanitizeAIResult(parsed, fallback) {
  const diff = String(parsed?.difficulty || '').toLowerCase().trim();
  const validDiff = DIFFICULTY_SPEC[diff] ? diff : fallback.difficulty;
  const spec = DIFFICULTY_SPEC[validDiff];
  const rawCoins = Number(parsed?.baseCoins);
  const baseCoins = Number.isFinite(rawCoins)
    ? Math.max(spec.min, Math.min(spec.max, Math.round(rawCoins)))
    : fallback.baseCoins;
  const reason = String(parsed?.reason || fallback.reason || '')
    .trim()
    .slice(0, 96);

  return {
    difficulty: validDiff,
    baseCoins,
    minMinutes: spec.minMinutes,
    flagged: validDiff === 'spam' ? 'spam' : undefined,
    reason: reason || fallback.reason
  };
}

function buildValuationPrompt({ title, notes, projectName, dueDate, recentTaskTitles }) {
  const recentList = (recentTaskTitles || []).slice(0, 12);
  return `You are the fair anti-cheat game-economy judge for "Piggy", a personal productivity planner with global coin leaderboards.
Evaluate this task objectively based on real human time & effort required. Be strict against fake, gibberish, effortless, or duplicate tasks!

Task to score:
- Title: "${String(title || '').slice(0, 160)}"
- Notes: "${String(notes || '').slice(0, 300) || 'none'}"
- Category: "${String(projectName || 'General').slice(0, 40)}"
- Due Date: "${dueDate || 'none'}"
- Recent tasks added today (check for duplicates/farming): ${recentList.length > 0 ? JSON.stringify(recentList) : 'none'}

Scoring tiers (return EXACTLY one difficulty and an integer baseCoins inside its range):
- "spam" (0 coins): gibberish, test text, coin-farming ("free coins", "fake task"), near-duplicate of a recent task today, or zero-effort non-tasks ("breathe", "blink", "exist").
- "trivial" (3-6 coins): < 5 min micro-habits ("drink water", "take vitamin", "stand up").
- "easy" (8-14 coins): 5-20 min quick chores/errands ("reply to email", "take out trash", "pack bag").
- "medium" (18-28 coins): 20 min to under 2 hours ("finish math worksheet", "45m gym workout", "1 hr study", "clean room", "read 2 chapters").
- "hard" (34-48 coins): 2 to 5 hours of heavy work ("study for chemistry midterm", "write 4-page essay", "complete lab report", "3 hr coding session").
- "epic" (55-75 coins): 5+ hours major milestone ("write 10-page research paper", "capstone project", "full final exam review 6h", "move apartment").

Return ONLY JSON with keys: "difficulty", "baseCoins" (int), "reason" (1 crisp phrase, max 75 chars, no emojis needed).`;
}

class TaskValuator {
  constructor({ firebaseApp } = {}) {
    this.firebaseApp = firebaseApp || null;
    this.aiModel = null;
    this.aiLogicFailed = false;

    if (this.firebaseApp) {
      try {
        const ai = getAI(this.firebaseApp, { backend: new GoogleAIBackend() });
        this.aiModel = getGenerativeModel(ai, {
          model: AI_LOGIC_MODEL,
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
            responseSchema: Schema.object({
              properties: {
                difficulty: Schema.string({
                  enum: ['spam', 'trivial', 'easy', 'medium', 'hard', 'epic']
                }),
                baseCoins: Schema.integer(),
                reason: Schema.string()
              }
            })
          }
        });
      } catch (_) {
        this.aiModel = null;
      }
    }
  }

  async evaluateTask(payload = {}) {
    const { title = '', notes = '', projectName = '', dueDate = '', recentTaskTitles = [] } = payload;

    // 1. Instant deterministic spam / duplicate guard
    const blocked = detectSpamOrDuplicate(title, recentTaskTitles);
    if (blocked) return blocked;

    const fallback = heuristicEvaluateTask(payload);
    const prompt = buildValuationPrompt({ title, notes, projectName, dueDate, recentTaskTitles });

    // 2. Try Firebase AI Logic (zero-setup Gemini Developer API)
    if (this.aiModel && !this.aiLogicFailed) {
      try {
        const res = await Promise.race([
          this.aiModel.generateContent(prompt),
          new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 5500))
        ]);
        const text = res?.response?.text?.() || '';
        const parsed = JSON.parse(text);
        return {
          ...sanitizeAIResult(parsed, fallback),
          source: 'firebase-ai'
        };
      } catch (err) {
        const msg = String(err?.message || '');
        // If AI Logic API isn't provisioned yet on this project, skip retries until restart
        if (/PERMISSION_DENIED|API has not been used|403|not enabled/i.test(msg)) {
          this.aiLogicFailed = true;
        }
      }
    }

    // 3. Try optional user-configured Gemini API key if present
    const cfg = loadAIConfig();
    if (cfg && cfg.geminiApiKey) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cfg.geminiApiKey)}`;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 5500);
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.15,
                responseMimeType: 'application/json'
              }
            })
          });
          if (res.ok) {
            const json = await res.json();
            const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const parsed = JSON.parse(text);
            return {
              ...sanitizeAIResult(parsed, fallback),
              source: 'gemini-api'
            };
          }
        } finally {
          clearTimeout(tid);
        }
      } catch (_) {}
    }

    // 4. Seamless smart local fallback
    return fallback;
  }
}

module.exports = {
  TaskValuator,
  heuristicEvaluateTask,
  detectSpamOrDuplicate,
  DIFFICULTY_SPEC
};
