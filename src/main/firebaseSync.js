const fs = require('fs');
const os = require('os');
const path = require('path');
const { initializeApp } = require('firebase/app');
const {
  initializeAuth,
  signInAnonymously,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  linkWithCredential,
  EmailAuthProvider,
  updateProfile,
  deleteUser,
  signOut,
  onAuthStateChanged
} = require('firebase/auth');
const {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp
} = require('firebase/firestore');
const {
  execute,
  descending
} = require('firebase/firestore/pipelines');

const { firebaseConfig, FIRESTORE_DATABASE_ID } = require('./firebaseConfig');
const { calculateClosetWorth } = require('./itemWorth');

const PIGGY_LEVELS = [
  { level: 1, title: 'Baby Piglet', min: 0, max: 100 },
  { level: 2, title: 'Happy Oinker', min: 100, max: 250 },
  { level: 3, title: 'Cozy Snout', min: 250, max: 500 },
  { level: 4, title: 'Sunny Trotter', min: 500, max: 900 },
  { level: 5, title: 'Star Piggy', min: 900, max: 1500 },
  { level: 6, title: 'Rosy Banker', min: 1500, max: 2400 },
  { level: 7, title: 'Golden Hog', min: 2400, max: 3600 },
  { level: 8, title: 'Velvet Boar', min: 3600, max: 5200 },
  { level: 9, title: 'Royal Truffle', min: 5200, max: 7500 },
  { level: 10, title: 'Crystal Snout', min: 7500, max: 10500 },
  { level: 11, title: 'Diamond Piggy', min: 10500, max: 14500 },
  { level: 12, title: 'Celestial Hog', min: 14500, max: 20000 },
  { level: 13, title: 'Astral Monarch', min: 20000, max: 28000 },
  { level: 14, title: 'Mythic Legend', min: 28000, max: 40000 },
  { level: 15, title: 'Eternal Piggy', min: 40000, max: 60000 }
];

function getLevelInfo(coinNetWorth = 0) {
  const safeCoins = Math.max(0, Math.round(Number(coinNetWorth) || 0));
  let current = PIGGY_LEVELS[0];
  for (const lvl of PIGGY_LEVELS) {
    if (safeCoins >= lvl.min) current = lvl;
  }
  return current;
}

function clampInt(val, min, max) {
  const n = Math.round(Number(val) || 0);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeString(val, maxLen, fallback = '') {
  const cleaned = String(val == null ? '' : val).trim().slice(0, maxLen);
  return cleaned || fallback;
}

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{2,24}$/;

function normalizeUsername(raw) {
  const cleaned = String(raw == null ? '' : raw).trim().replace(/^@+/, '');
  if (!cleaned) {
    return { ok: true, username: '', usernameLower: '' };
  }
  if (cleaned.length < 2 || cleaned.length > 24) {
    return { ok: false, error: 'Username must be between 2 and 24 characters.' };
  }
  if (!USERNAME_REGEX.test(cleaned)) {
    return {
      ok: false,
      error: 'Username can only contain letters, numbers, dots (.), underscores (_), or hyphens (-).'
    };
  }
  return { ok: true, username: cleaned, usernameLower: cleaned.toLowerCase() };
}

function sanitizeEquipped(equipped) {
  const src = equipped && typeof equipped === 'object' ? equipped : {};
  return {
    hat: sanitizeString(src.hat, 40, ''),
    face: sanitizeString(src.face, 40, ''),
    accessory: sanitizeString(src.accessory, 40, ''),
    color: sanitizeString(src.color, 40, 'color_pink'),
    aura: sanitizeString(src.aura, 40, '')
  };
}

function encodeSecret(safeStorageRef, str) {
  if (!str) return '';
  try {
    if (safeStorageRef && safeStorageRef.isEncryptionAvailable()) {
      return 'enc:' + safeStorageRef.encryptString(str).toString('base64');
    }
  } catch (_) {}
  return str;
}

function decodeSecret(safeStorageRef, str) {
  if (!str) return '';
  if (str.startsWith('enc:')) {
    try {
      if (safeStorageRef && safeStorageRef.isEncryptionAvailable()) {
        return safeStorageRef.decryptString(Buffer.from(str.slice(4), 'base64'));
      }
    } catch (_) {
      return '';
    }
  }
  return str;
}

function createEncryptedFilePersistence(filePath, safeStorageRef) {
  let cache = null;

  function readStore() {
    if (cache !== null) return cache;
    try {
      if (!fs.existsSync(filePath)) {
        cache = {};
        return cache;
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      const decoded = decodeSecret(safeStorageRef, raw.trim());
      cache = decoded ? JSON.parse(decoded) : {};
    } catch (_) {
      cache = {};
    }
    return cache;
  }

  function writeStore(obj) {
    cache = obj;
    try {
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const encoded = encodeSecret(safeStorageRef, JSON.stringify(obj));
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, encoded, 'utf-8');
      fs.renameSync(tmpPath, filePath);
    } catch (err) {
      console.error('Failed to persist Firebase Auth session:', err);
    }
  }

  return class ElectronFilePersistence {
    constructor() {
      this.type = 'LOCAL';
    }
    async _isAvailable() {
      return true;
    }
    async _set(key, value) {
      const store = readStore();
      store[key] = value;
      writeStore(store);
    }
    async _get(key) {
      const store = readStore();
      const val = store[key];
      return val === undefined ? null : val;
    }
    async _remove(key) {
      const store = readStore();
      delete store[key];
      writeStore(store);
    }
    _addListener() {}
    _removeListener() {}
  };
}

function formatAuthError(err) {
  const code = err && err.code ? String(err.code) : '';
  const map = {
    'auth/email-already-in-use': 'That email is already registered. Try signing in instead.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/credential-already-in-use': 'That email is already linked to another Piggy account.',
    'auth/network-request-failed': 'Network error — check your internet connection.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.'
  };
  return map[code] || (err && err.message) || 'Firebase operation failed.';
}

class FirebaseSyncService {
  constructor({ userDataDir, safeStorageRef, mergeData, onStatusChanged } = {}) {
    this.userDataDir = userDataDir;
    this.safeStorageRef = safeStorageRef || null;
    this.mergeData = typeof mergeData === 'function' ? mergeData : (d) => d;
    this.onStatusChanged = typeof onStatusChanged === 'function' ? onStatusChanged : () => {};

    this.authStorePath = path.join(userDataDir, 'firebase-auth-session.dat');
    this.metaStorePath = path.join(userDataDir, 'firebase-sync-meta.json');

    this.meta = this.loadMeta();
    this.syncing = false;
    this.lastError = null;
    this.initialized = false;

    const persistence = createEncryptedFilePersistence(this.authStorePath, this.safeStorageRef);
    this.firebaseApp = initializeApp(firebaseConfig);
    this.auth = initializeAuth(this.firebaseApp, { persistence });
    this.db = getFirestore(this.firebaseApp, FIRESTORE_DATABASE_ID);

    onAuthStateChanged(this.auth, () => {
      this.emitStatus();
    });
  }

  loadMeta() {
    const defaults = {
      leaderboardOptIn: true,
      displayName: '',
      lastSyncedAt: 0,
      lastCloudUpdatedAt: 0
    };
    try {
      if (!fs.existsSync(this.metaStorePath)) return defaults;
      const raw = JSON.parse(fs.readFileSync(this.metaStorePath, 'utf-8'));
      return { ...defaults, ...raw };
    } catch (_) {
      return defaults;
    }
  }

  saveMeta() {
    try {
      const dir = path.dirname(this.metaStorePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const tmp = `${this.metaStorePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.meta, null, 2), 'utf-8');
      fs.renameSync(tmp, this.metaStorePath);
    } catch (err) {
      console.error('Failed to save firebase sync meta:', err);
    }
  }

  async init() {
    if (this.initialized) return this.getStatus();
    try {
      await this.auth.authStateReady();
      if (this.auth.currentUser) {
        await this.refreshUserProfileMeta().catch(() => {});
      }
    } catch (err) {
      this.lastError = formatAuthError(err);
    }
    this.initialized = true;
    this.emitStatus();
    return this.getStatus();
  }

  emitStatus() {
    this.onStatusChanged(this.getStatus());
  }

  getStatus() {
    const u = this.auth.currentUser;
    return {
      configured: true,
      projectId: firebaseConfig.projectId,
      databaseId: FIRESTORE_DATABASE_ID,
      signedIn: Boolean(u),
      user: u
        ? {
            uid: u.uid,
            email: u.email || '',
            displayName: u.displayName || this.meta.displayName || '',
            isAnonymous: Boolean(u.isAnonymous)
          }
        : null,
      leaderboardOptIn: this.meta.leaderboardOptIn !== false,
      lastSyncedAt: this.meta.lastSyncedAt || 0,
      lastCloudUpdatedAt: this.meta.lastCloudUpdatedAt || 0,
      syncing: this.syncing,
      lastError: this.lastError
    };
  }

  async refreshUserProfileMeta() {
    const u = this.auth.currentUser;
    if (!u) return null;
    const snap = await getDoc(doc(this.db, 'users', u.uid));
    if (snap.exists()) {
      const d = snap.data();
      if (typeof d.leaderboardOptIn === 'boolean') {
        this.meta.leaderboardOptIn = d.leaderboardOptIn;
      }
      if (typeof d.displayName === 'string' && d.displayName) {
        this.meta.displayName = d.displayName;
      }
      this.saveMeta();
      return d;
    }
    return null;
  }

  async claimOrReleaseUsername(newRawName, oldRawName = '') {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Not signed in.' };

    const next = normalizeUsername(newRawName);
    if (!next.ok) return { ok: false, error: next.error };

    const prev = normalizeUsername(oldRawName);
    const oldLower = prev.ok ? prev.usernameLower : '';
    const newLower = next.usernameLower;

    if (!newLower && !oldLower) {
      return { ok: true, username: '' };
    }

    try {
      await runTransaction(this.db, async (tx) => {
        const newRef = newLower ? doc(this.db, 'usernames', newLower) : null;
        const oldRef = oldLower && oldLower !== newLower ? doc(this.db, 'usernames', oldLower) : null;

        // Firestore transactions require all reads before any writes
        const newSnap = newRef ? await tx.get(newRef) : null;
        const oldSnap = oldRef ? await tx.get(oldRef) : null;

        if (newRef) {
          if (newSnap.exists() && newSnap.data()?.uid !== u.uid) {
            const takenErr = new Error(`Username "@${next.username}" is already taken. Please pick another.`);
            takenErr.code = 'piggy/username-taken';
            throw takenErr;
          }
          tx.set(newRef, {
            uid: u.uid,
            username: next.username,
            usernameLower: newLower,
            updatedAt: serverTimestamp()
          });
        }

        if (oldRef && oldSnap && oldSnap.exists() && oldSnap.data()?.uid === u.uid) {
          tx.delete(oldRef);
        }
      });

      return { ok: true, username: next.username };
    } catch (err) {
      if (err && err.code === 'piggy/username-taken') {
        return { ok: false, code: 'piggy/username-taken', error: err.message };
      }
      if (err && err.code === 'permission-denied' && next.username) {
        return {
          ok: false,
          code: 'piggy/username-taken',
          error: `Username "@${next.username}" is already taken. Please pick another.`
        };
      }
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async ensureExistingUsernameReserved(rawName) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false };
    const parsed = normalizeUsername(rawName);
    if (!parsed.ok || !parsed.usernameLower) return { ok: true, username: '' };

    try {
      const ref = doc(this.db, 'usernames', parsed.usernameLower);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        if (snap.data()?.uid === u.uid) {
          return { ok: true, username: parsed.username };
        }
        return { ok: false, taken: true };
      }
      await setDoc(ref, {
        uid: u.uid,
        username: parsed.username,
        usernameLower: parsed.usernameLower,
        updatedAt: serverTimestamp()
      });
      return { ok: true, username: parsed.username };
    } catch (_) {
      return { ok: false };
    }
  }

  async ensureUserProfileDoc(plannerData, overrides = {}) {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Not signed in.');

    const userRef = doc(this.db, 'users', u.uid);
    const existing = await getDoc(userRef);

    const g = (plannerData && plannerData.gamification) || {};
    const piggyName = sanitizeString(overrides.piggyName || g.piggyName, 24, 'Piggie');
    const fallbackName = u.displayName || this.meta.displayName || '';
    let displayName = sanitizeString(
      overrides.displayName !== undefined ? overrides.displayName : fallbackName,
      32,
      ''
    );
    if (displayName) {
      const reserved = await this.ensureExistingUsernameReserved(displayName);
      if (reserved.taken) {
        // Another user already owns this legacy username — clear it so sync stays healthy
        displayName = '';
        await updateProfile(u, { displayName: '' }).catch(() => {});
      }
    }
    const leaderboardOptIn =
      typeof overrides.leaderboardOptIn === 'boolean'
        ? overrides.leaderboardOptIn
        : this.meta.leaderboardOptIn !== false;

    this.meta.displayName = displayName;
    this.meta.leaderboardOptIn = leaderboardOptIn;
    this.saveMeta();

    if (existing.exists()) {
      await updateDoc(userRef, {
        displayName,
        piggyName,
        leaderboardOptIn,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(userRef, {
        uid: u.uid,
        displayName,
        piggyName,
        leaderboardOptIn,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Authentication
  // ---------------------------------------------------------------------------
  async signInAnonymous(plannerData) {
    this.lastError = null;
    try {
      await signInAnonymously(this.auth);
      await this.ensureUserProfileDoc(plannerData);
      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async signUpEmail({ email, password, displayName = '' }, plannerData) {
    this.lastError = null;
    const parsedName = normalizeUsername(displayName);
    if (!parsedName.ok) {
      this.lastError = parsedName.error;
      return { ok: false, error: parsedName.error };
    }
    if (!parsedName.username) {
      const msg = 'Please choose a unique username (2–24 characters).';
      this.lastError = msg;
      return { ok: false, error: msg };
    }

    let createdUser = null;
    try {
      const cleanEmail = String(email || '').trim();
      const cred = await createUserWithEmailAndPassword(this.auth, cleanEmail, String(password || ''));
      createdUser = cred.user;

      const claimRes = await this.claimOrReleaseUsername(parsedName.username, '');
      if (!claimRes.ok) {
        // Roll back the just-created Auth user so the email isn't left stranded
        await deleteUser(createdUser).catch(() => signOut(this.auth).catch(() => {}));
        this.lastError = claimRes.error;
        this.emitStatus();
        return { ok: false, error: claimRes.error };
      }

      await updateProfile(cred.user, { displayName: parsedName.username });
      await this.ensureUserProfileDoc(plannerData, { displayName: parsedName.username });
      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async signInEmail({ email, password }) {
    this.lastError = null;
    try {
      const cleanEmail = String(email || '').trim();
      await signInWithEmailAndPassword(this.auth, cleanEmail, String(password || ''));
      await this.refreshUserProfileMeta().catch(() => {});
      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async upgradeGuestToEmail({ email, password, displayName = '' }, plannerData) {
    this.lastError = null;
    const u = this.auth.currentUser;
    if (!u || !u.isAnonymous) {
      return { ok: false, error: 'You are not currently in Guest mode.' };
    }

    const parsedName = normalizeUsername(displayName);
    if (!parsedName.ok) {
      this.lastError = parsedName.error;
      return { ok: false, error: parsedName.error };
    }

    const prevName = u.displayName || this.meta.displayName || '';
    const targetName = parsedName.username || prevName;
    let newlyClaimed = false;

    try {
      if (parsedName.username && parsedName.username.toLowerCase() !== prevName.toLowerCase()) {
        const claimRes = await this.claimOrReleaseUsername(parsedName.username, prevName);
        if (!claimRes.ok) {
          this.lastError = claimRes.error;
          return { ok: false, error: claimRes.error };
        }
        newlyClaimed = true;
      }

      const cleanEmail = String(email || '').trim();
      const credential = EmailAuthProvider.credential(cleanEmail, String(password || ''));
      const res = await linkWithCredential(u, credential);
      if (targetName) {
        await updateProfile(res.user, { displayName: targetName });
      }
      await this.ensureUserProfileDoc(plannerData, { displayName: targetName });
      if (this.meta.leaderboardOptIn !== false && plannerData) {
        await this.publishLeaderboardEntry(plannerData);
      }
      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      if (newlyClaimed) {
        // Restore previous username reservation if email linking failed
        await this.claimOrReleaseUsername(prevName, parsedName.username).catch(() => {});
      }
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async signOutUser() {
    this.lastError = null;
    try {
      await signOut(this.auth);
      this.meta.lastSyncedAt = 0;
      this.meta.lastCloudUpdatedAt = 0;
      this.saveMeta();
      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async updatePreferences({ displayName, leaderboardOptIn }, plannerData) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Sign in first to update cloud preferences.' };
    this.lastError = null;
    try {
      let cleanName = undefined;
      if (displayName !== undefined) {
        const parsedName = normalizeUsername(displayName);
        if (!parsedName.ok) {
          this.lastError = parsedName.error;
          return { ok: false, error: parsedName.error };
        }
        const prevName = u.displayName || this.meta.displayName || '';
        const claimRes = await this.claimOrReleaseUsername(parsedName.username, prevName);
        if (!claimRes.ok) {
          this.lastError = claimRes.error;
          return { ok: false, error: claimRes.error };
        }
        cleanName = claimRes.username;
        if (cleanName !== (u.displayName || '')) {
          await updateProfile(u, { displayName: cleanName });
        }
      }
      await this.ensureUserProfileDoc(plannerData, {
        ...(cleanName !== undefined ? { displayName: cleanName } : {}),
        ...(typeof leaderboardOptIn === 'boolean' ? { leaderboardOptIn } : {})
      });

      if (this.meta.leaderboardOptIn !== false) {
        if (plannerData) await this.publishLeaderboardEntry(plannerData);
      } else {
        await deleteDoc(doc(this.db, 'leaderboard', u.uid)).catch(() => {});
      }

      this.emitStatus();
      return { ok: true, status: this.getStatus() };
    } catch (err) {
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  // ---------------------------------------------------------------------------
  // Cloud Sync (users/{uid}/sync/planner) + Leaderboard Publishing
  // ---------------------------------------------------------------------------
  buildCloudPayload(plannerData) {
    // Strip volatile machine-local Google Calendar caches; keep everything user-owned
    const { syncedEvents, syncedCalendarMeta, ...portable } = plannerData || {};
    return portable;
  }

  buildLeaderboardDoc(plannerData) {
    const u = this.auth.currentUser;
    const g = (plannerData && plannerData.gamification) || {};
    const coinNetWorth = clampInt(g.lifetimeCoins, 0, 100000000);
    const currentCoins = clampInt(Math.min(Number(g.coins) || 0, coinNetWorth), 0, coinNetWorth);
    const closetWorth = clampInt(calculateClosetWorth(g), 0, 100000000);
    const totalNetWorth = clampInt(currentCoins + closetWorth, 0, 200000000);
    const lvl = getLevelInfo(coinNetWorth);
    const uniqueUnlocked = Array.isArray(g.unlockedItems)
      ? new Set(g.unlockedItems.filter(Boolean)).size
      : 1;
    const unlockedCount = clampInt(uniqueUnlocked > 0 ? uniqueUnlocked : 1, 1, 500);

    return {
      uid: u.uid,
      piggyName: sanitizeString(g.piggyName, 24, 'Piggie'),
      displayName: sanitizeString(u.displayName || this.meta.displayName, 32, ''),
      coinNetWorth,
      level: lvl.level,
      levelTitle: lvl.title,
      currentCoins,
      closetWorth,
      totalNetWorth,
      streakDays: clampInt(g.streakDays, 0, 36500),
      unlockedCount,
      equipped: sanitizeEquipped(g.equipped),
      isAnonymous: Boolean(u.isAnonymous),
      updatedAt: serverTimestamp()
    };
  }

  async publishLeaderboardEntry(plannerData) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Not signed in.' };
    if (this.meta.leaderboardOptIn === false) {
      await deleteDoc(doc(this.db, 'leaderboard', u.uid)).catch(() => {});
      return { ok: true, optedOut: true };
    }
    const entry = this.buildLeaderboardDoc(plannerData);
    await setDoc(doc(this.db, 'leaderboard', u.uid), entry);
    return { ok: true };
  }

  async pushSync(plannerData, { updatedAt = Date.now() } = {}) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Not signed in.' };

    this.syncing = true;
    this.lastError = null;
    this.emitStatus();

    try {
      const g = (plannerData && plannerData.gamification) || {};
      const coinNetWorth = clampInt(g.lifetimeCoins, 0, 100000000);
      const lvl = getLevelInfo(coinNetWorth);
      const piggyName = sanitizeString(g.piggyName, 24, 'Piggie');
      const deviceName = sanitizeString(os.hostname(), 80, 'Mac');

      const portable = this.buildCloudPayload(plannerData);
      const payloadJson = JSON.stringify(portable);
      if (payloadJson.length > 850000) {
        throw new Error('Planner data exceeds the 850 KB cloud sync limit.');
      }

      const syncRef = doc(this.db, 'users', u.uid, 'sync', 'planner');
      await setDoc(syncRef, {
        schemaVersion: 1,
        updatedAt,
        serverUpdatedAt: serverTimestamp(),
        deviceName,
        piggyName,
        coinNetWorth,
        level: lvl.level,
        payloadJson
      });

      await this.ensureUserProfileDoc(plannerData);

      if (this.meta.leaderboardOptIn !== false) {
        await this.publishLeaderboardEntry(plannerData);
      }

      this.meta.lastSyncedAt = Date.now();
      this.meta.lastCloudUpdatedAt = updatedAt;
      this.saveMeta();
      this.syncing = false;
      this.emitStatus();
      return { ok: true, updatedAt, status: this.getStatus() };
    } catch (err) {
      this.syncing = false;
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async pullSync(existingLocalData = null) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Not signed in.' };

    this.syncing = true;
    this.lastError = null;
    this.emitStatus();

    try {
      await this.refreshUserProfileMeta().catch(() => {});
      const syncRef = doc(this.db, 'users', u.uid, 'sync', 'planner');
      const snap = await getDoc(syncRef);

      this.syncing = false;
      if (!snap.exists()) {
        this.emitStatus();
        return { ok: true, exists: false, status: this.getStatus() };
      }

      const remote = snap.data();
      const parsed = JSON.parse(remote.payloadJson);
      // Preserve local-only Google Calendar caches when applying cloud snapshot
      if (existingLocalData) {
        parsed.syncedEvents = existingLocalData.syncedEvents || [];
        parsed.syncedCalendarMeta = existingLocalData.syncedCalendarMeta || parsed.syncedCalendarMeta;
      }
      const merged = this.mergeData(parsed);

      this.meta.lastSyncedAt = Date.now();
      this.meta.lastCloudUpdatedAt = Number(remote.updatedAt) || Date.now();
      this.saveMeta();
      this.emitStatus();

      return {
        ok: true,
        exists: true,
        updatedAt: Number(remote.updatedAt) || 0,
        deviceName: remote.deviceName || '',
        data: merged,
        status: this.getStatus()
      };
    } catch (err) {
      this.syncing = false;
      this.lastError = formatAuthError(err);
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async smartSync(localData, { preferCloud = false } = {}) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Not signed in.' };

    const pullRes = await this.pullSync(localData);
    if (!pullRes.ok) return pullRes;

    if (!pullRes.exists) {
      const pushRes = await this.pushSync(localData);
      if (!pushRes.ok) return pushRes;
      return { ok: true, action: 'pushed', updatedAt: pushRes.updatedAt, status: this.getStatus() };
    }

    const localUpdatedAt = Number(localData && localData.cloudUpdatedAt) || 0;
    const remoteUpdatedAt = Number(pullRes.updatedAt) || 0;

    if (preferCloud || remoteUpdatedAt > localUpdatedAt) {
      if (this.meta.leaderboardOptIn !== false) {
        await this.publishLeaderboardEntry(pullRes.data).catch(() => {});
      }
      return {
        ok: true,
        action: 'pulled',
        updatedAt: remoteUpdatedAt,
        deviceName: pullRes.deviceName,
        data: pullRes.data,
        status: this.getStatus()
      };
    }

    const pushRes = await this.pushSync(localData, { updatedAt: Math.max(Date.now(), localUpdatedAt) });
    if (!pushRes.ok) return pushRes;
    return { ok: true, action: 'pushed', updatedAt: pushRes.updatedAt, status: this.getStatus() };
  }

  // ---------------------------------------------------------------------------
  // Global Leaderboards (Firestore Enterprise Pipelines)
  // ---------------------------------------------------------------------------
  async fetchLeaderboard({ sortBy = 'level', limitCount = 50 } = {}) {
    const u = this.auth.currentUser;
    if (!u) return { ok: false, error: 'Sign in (or continue as Guest) to view Global Leaderboards.' };

    const safeLimit = clampInt(limitCount, 1, 100);
    const mode = sortBy === 'netWorth' || sortBy === 'items' ? sortBy : 'level';

    try {
      const basePipeline = this.db.pipeline().collection('leaderboard');
      let sortedPipeline;
      if (mode === 'netWorth') {
        sortedPipeline = basePipeline
          .sort(descending('totalNetWorth'), descending('currentCoins'), descending('coinNetWorth'))
          .limit(safeLimit);
      } else if (mode === 'items') {
        sortedPipeline = basePipeline
          .sort(descending('unlockedCount'), descending('totalNetWorth'), descending('coinNetWorth'))
          .limit(safeLimit);
      } else {
        // Level, tie-broken by all-time coins earned (coinNetWorth)
        sortedPipeline = basePipeline
          .sort(descending('level'), descending('coinNetWorth'))
          .limit(safeLimit);
      }

      const snapshot = await execute(sortedPipeline);

      const mapEntry = (d, uid, rank) => {
        const currentCoins = Number(d.currentCoins) || 0;
        const closetWorth = Number(d.closetWorth) || 0;
        const totalNetWorth =
          typeof d.totalNetWorth === 'number' && Number.isFinite(d.totalNetWorth)
            ? d.totalNetWorth
            : currentCoins + closetWorth;
        return {
          rank,
          uid,
          piggyName: d.piggyName || 'Piggie',
          displayName: d.displayName || '',
          coinNetWorth: Number(d.coinNetWorth) || 0,
          level: Number(d.level) || 1,
          levelTitle: d.levelTitle || getLevelInfo(d.coinNetWorth).title,
          currentCoins,
          closetWorth,
          totalNetWorth,
          streakDays: Number(d.streakDays) || 0,
          unlockedCount: Number(d.unlockedCount) || 1,
          equipped: sanitizeEquipped(d.equipped),
          isAnonymous: Boolean(d.isAnonymous),
          updatedAtMs:
            d.updatedAt && typeof d.updatedAt.toMillis === 'function' ? d.updatedAt.toMillis() : 0,
          isMe: uid === u.uid
        };
      };

      const entries = snapshot.results.map((res, index) => {
        const d = res.data();
        return mapEntry(d, d.uid || res.id, index + 1);
      });

      let myEntry = entries.find((e) => e.isMe) || null;
      if (!myEntry) {
        const mySnap = await getDoc(doc(this.db, 'leaderboard', u.uid));
        if (mySnap.exists()) {
          myEntry = mapEntry(mySnap.data(), u.uid, null);
        }
      }

      return {
        ok: true,
        sortBy: mode,
        entries,
        myEntry,
        totalListed: entries.length,
        fetchedAt: Date.now()
      };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }
}

module.exports = {
  FirebaseSyncService,
  getLevelInfo,
  normalizeUsername
};
