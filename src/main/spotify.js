const { execFile } = require('child_process');

const SEP = '\x1f';

function runAppleScript(script) {
  return new Promise((resolve, reject) => {
    execFile('osascript', ['-e', script], { timeout: 3000 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error((stderr || err.message || 'AppleScript error').trim()));
      } else {
        resolve((stdout || '').trim());
      }
    });
  });
}

class SpotifyController {
  constructor(getMainWindow) {
    this.getMainWindow = getMainWindow;
    this.pollTimer = null;
    this.polling = false;
    this.lastStateJson = '';
    this.state = {
      running: false,
      isPlaying: false,
      playerState: 'stopped',
      title: '',
      artist: '',
      album: '',
      albumArt: '',
      position: 0,
      duration: 0,
      volume: 50,
      shuffling: false,
      repeating: false,
      trackId: '',
      error: null
    };
  }

  getState() {
    return { ...this.state };
  }

  emitState(force = false) {
    const win = this.getMainWindow();
    if (!win || win.isDestroyed()) return;
    const json = JSON.stringify(this.state);
    if (!force && json === this.lastStateJson) return;
    this.lastStateJson = json;
    win.webContents.send('spotify:state', this.getState());
  }

  startPolling() {
    this.stopPolling();
    this.pollNow();
    this.pollTimer = setInterval(() => this.pollNow(), 1500);
  }

  stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async pollNow() {
    if (process.platform !== 'darwin' || this.polling) return this.getState();
    this.polling = true;

    const script = `
      if application "Spotify" is running then
        tell application "Spotify"
          set sep to ASCII character 31
          set pState to (player state as string)
          if pState is "stopped" then
            return "RUNNING" & sep & pState
          end if
          set tName to ""
          set tArtist to ""
          set tAlbum to ""
          set tArt to ""
          set tDur to 0
          set tId to ""
          try
            set tName to name of current track
            set tArtist to artist of current track
            set tAlbum to album of current track
            set tArt to artwork url of current track
            set tDur to duration of current track
            set tId to id of current track
          end try
          set pPos to player position
          set sVol to sound volume
          set isShuf to shuffling
          set isRep to repeating
          return "RUNNING" & sep & pState & sep & tName & sep & tArtist & sep & tAlbum & sep & tArt & sep & (pPos as string) & sep & (tDur as string) & sep & (sVol as string) & sep & (isShuf as string) & sep & (isRep as string) & sep & tId
        end tell
      else
        return "NOT_RUNNING"
      end if
    `;

    try {
      const out = await runAppleScript(script);
      if (!out || out === 'NOT_RUNNING') {
        this.state = {
          running: false,
          isPlaying: false,
          playerState: 'stopped',
          title: '',
          artist: '',
          album: '',
          albumArt: '',
          position: 0,
          duration: 0,
          volume: this.state.volume,
          shuffling: false,
          repeating: false,
          trackId: '',
          error: null
        };
      } else {
        const parts = out.split(SEP);
        const playerState = parts[1] || 'stopped';
        const durationMs = Number(parts[7]) || 0;
        const durationSec = durationMs > 1000 ? durationMs / 1000 : durationMs;
        const posSec = Math.max(0, Number(parts[6]) || 0);
        const art = (parts[5] || '').trim();

        this.state = {
          running: true,
          isPlaying: playerState === 'playing',
          playerState,
          title: parts[2] || '',
          artist: parts[3] || '',
          album: parts[4] || '',
          albumArt: art.startsWith('https://') || art.startsWith('http://') ? art : '',
          position: Math.min(posSec, durationSec || posSec),
          duration: durationSec,
          volume: Math.max(0, Math.min(100, Number(parts[8]) || 0)),
          shuffling: parts[9] === 'true',
          repeating: parts[10] === 'true',
          trackId: parts[11] || '',
          error: null
        };
      }
      this.emitState();
    } catch (err) {
      this.state.error = err.message;
      this.emitState();
    } finally {
      this.polling = false;
    }

    return this.getState();
  }

  async runControl(action, value) {
    if (process.platform !== 'darwin') {
      return { ok: false, error: 'Spotify control requires macOS.' };
    }

    let script = '';
    if (action === 'playPause') {
      script = 'tell application "Spotify" to playpause';
    } else if (action === 'next') {
      script = 'tell application "Spotify" to next track';
    } else if (action === 'prev') {
      script = 'tell application "Spotify" to previous track';
    } else if (action === 'seek') {
      const secs = Math.max(0, Number(value) || 0);
      script = `tell application "Spotify" to set player position to ${secs.toFixed(2)}`;
    } else if (action === 'volume') {
      const vol = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
      script = `tell application "Spotify" to set sound volume to ${vol}`;
    } else if (action === 'toggleShuffle') {
      script = 'tell application "Spotify" to set shuffling to (not shuffling)';
    } else if (action === 'toggleRepeat') {
      script = 'tell application "Spotify" to set repeating to (not repeating)';
    } else if (action === 'open') {
      script = 'tell application "Spotify" to activate';
    } else if (action === 'launchHidden') {
      script = 'tell application "Spotify" to launch';
    } else {
      return { ok: false, error: 'Unknown Spotify command' };
    }

    try {
      await runAppleScript(script);
      setTimeout(() => this.pollNow(), 200);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  destroy() {
    this.stopPolling();
  }
}

module.exports = { SpotifyController };
