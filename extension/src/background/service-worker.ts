import { Track, Settings, BackgroundState, MessageType, ScrobbleRecord } from "../types";
import { getSettings, saveSettings, addHistory, wasRecentlyScrobbled, getHistory } from "../lib/storage";
import * as LastFm from "../lib/lastfm";

// --- State ---
let state: BackgroundState = {
  currentTrack: null,
  currentSite: null,
  isPlaying: false,
  sessionScrobbleCount: 0,
  pendingCount: 0,
  recentScrobbles: [],
};

let scrobbleTimer: ReturnType<typeof setTimeout> | null = null;
let trackStartTime: number | null = null;
let pendingAuthToken: string | null = null;

// --- Track Change ---

async function onTrackChanged(track: Track, site: string): Promise<void> {
  const settings = await getSettings();

  if (!isValidTrack(track)) return;

  // Same track — ignore
  if (
    state.currentTrack &&
    state.currentTrack.title.toLowerCase() === track.title.toLowerCase() &&
    state.currentTrack.artist.toLowerCase() === track.artist.toLowerCase()
  ) return;

  clearScrobbleTimer();

  state.currentTrack = track;
  state.currentSite = site;
  state.isPlaying = true;
  trackStartTime = Date.now();

  // Update now playing on Last.fm
  if (settings.sessionKey) {
    LastFm.updateNowPlaying(track, settings.sessionKey).catch(() => {});
  }

  // Show notification
  if (settings.showNotifications) {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "/icons/icon-48.png",
      title: "♪ Now Playing",
      message: `${track.artist} – ${track.title}`,
    });
  }

  scheduleScrobble(track, settings);
}

function onPlaybackStopped(): void {
  clearScrobbleTimer();
  state.currentTrack = null;
  state.isPlaying = false;
  trackStartTime = null;
}

function isValidTrack(track: Track): boolean {
  if (!track.title.trim() || !track.artist.trim()) return false;
  if (track.title.toLowerCase() === track.artist.toLowerCase()) return false;
  if (track.title.length > 200 || track.artist.length > 200) return false;
  return true;
}

// --- Scrobble Scheduling ---

function scheduleScrobble(track: Track, settings: Settings): void {
  const duration = track.durationSeconds > 0 ? track.durationSeconds : 300;
  const byPercent = Math.floor(duration * settings.thresholdPercent / 100);
  const delaySec = Math.max(settings.minSeconds, Math.min(byPercent, settings.thresholdMaxSeconds));

  scrobbleTimer = setTimeout(() => doScrobble(track, settings), delaySec * 1000);
}

function clearScrobbleTimer(): void {
  if (scrobbleTimer !== null) { clearTimeout(scrobbleTimer); scrobbleTimer = null; }
}

async function doScrobble(track: Track, settings: Settings): Promise<void> {
  if (!state.isPlaying || !state.currentTrack) return;
  if (state.currentTrack.title !== track.title || state.currentTrack.artist !== track.artist) return;
  if (!settings.sessionKey) return;

  const isDuplicate = await wasRecentlyScrobbled(track.artist, track.title, settings.duplicateWindowMinutes);
  if (isDuplicate) return;

  const timestamp = trackStartTime ?? Date.now();
  let success = false;
  let errorMsg: string | undefined;

  try {
    await LastFm.scrobble(track, timestamp, settings.sessionKey);
    success = true;
    state.sessionScrobbleCount++;
  } catch (e) {
    errorMsg = e instanceof Error ? e.message : "Unknown error";
  }

  const record: ScrobbleRecord = {
    id: crypto.randomUUID(),
    title: track.title,
    artist: track.artist,
    album: track.album,
    scrobbledAt: timestamp,
    success,
  };

  await addHistory(record);
  state.recentScrobbles = await getHistory();

  // Update badge
  if (state.sessionScrobbleCount > 0) {
    chrome.action.setBadgeText({ text: String(state.sessionScrobbleCount) });
    chrome.action.setBadgeBackgroundColor({ color: "#BA0000" });
  }
}

// --- Auth Flow ---

async function startAuth(): Promise<string> {
  const { token, url } = await LastFm.getAuthUrl();
  pendingAuthToken = token;
  chrome.tabs.create({ url });
  pollForSession(token);
  return url;
}

function pollForSession(token: string, attempts = 0): void {
  if (attempts >= 90) { pendingAuthToken = null; return; }
  setTimeout(async () => {
    try {
      const { sessionKey, username } = await LastFm.getSession(token);
      await saveSettings({ sessionKey, username });
      pendingAuthToken = null;
      // Notify popup if open
      chrome.runtime.sendMessage({ type: "AUTH_SUCCESS", username }).catch(() => {});
    } catch {
      pollForSession(token, attempts + 1);
    }
  }, 2000);
}

// --- Message Handler ---

chrome.runtime.onMessage.addListener((message: MessageType, _sender, sendResponse) => {
  (async () => {
    switch (message.type) {
      case "TRACK_CHANGED":
        await onTrackChanged(message.track!, message.site);
        sendResponse({ ok: true });
        break;

      case "PLAYBACK_STOPPED":
        onPlaybackStopped();
        sendResponse({ ok: true });
        break;

      case "GET_STATE":
        sendResponse(state);
        break;

      case "LOVE_TRACK": {
        const s = await getSettings();
        if (state.currentTrack && s.sessionKey) {
          await LastFm.loveTrack(state.currentTrack.artist, state.currentTrack.title, s.sessionKey).catch(() => {});
        }
        sendResponse({ ok: true });
        break;
      }

      case "MANUAL_SCROBBLE": {
        const s = await getSettings();
        if (!s.sessionKey) { sendResponse({ ok: false, error: "Not authenticated" }); break; }
        const t: Track = { title: message.title, artist: message.artist, album: message.album, durationSeconds: 0, source: "Manual" };
        try {
          await LastFm.scrobble(t, Date.now(), s.sessionKey);
          await addHistory({ id: crypto.randomUUID(), title: t.title, artist: t.artist, album: t.album, scrobbledAt: Date.now(), success: true });
          sendResponse({ ok: true });
        } catch (e) {
          sendResponse({ ok: false, error: String(e) });
        }
        break;
      }

      case "GET_SETTINGS":
        sendResponse(await getSettings());
        break;

      case "SAVE_SETTINGS":
        await saveSettings(message.settings);
        sendResponse({ ok: true });
        break;

      case "START_AUTH":
        try {
          const url = await startAuth();
          sendResponse({ ok: true, url });
        } catch (e) {
          sendResponse({ ok: false, error: String(e) });
        }
        break;

      case "GET_HISTORY":
        sendResponse(await getHistory());
        break;
    }
  })();
  return true; // keep message channel open for async
});

// Reset session count daily
chrome.alarms.create("resetCounter", { periodInMinutes: 1440 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "resetCounter") state.sessionScrobbleCount = 0;
});
