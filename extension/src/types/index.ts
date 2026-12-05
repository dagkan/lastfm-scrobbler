export interface Track {
  title: string;
  artist: string;
  album: string;
  durationSeconds: number;
  source: string;
}

export interface ScrobbleRecord {
  id: string;
  title: string;
  artist: string;
  album: string;
  scrobbledAt: number;
  success: boolean;
}

export interface Settings {
  sessionKey: string;
  username: string;
  thresholdPercent: number;
  thresholdMaxSeconds: number;
  minSeconds: number;
  duplicateWindowMinutes: number;
  showNotifications: boolean;
  enabledSites: Record<string, boolean>;
}

export type MessageType =
  | { type: "TRACK_CHANGED"; track: Track | null; site: string }
  | { type: "PLAYBACK_STOPPED"; site: string }
  | { type: "GET_STATE" }
  | { type: "LOVE_TRACK" }
  | { type: "MANUAL_SCROBBLE"; title: string; artist: string; album: string }
  | { type: "GET_SETTINGS" }
  | { type: "SAVE_SETTINGS"; settings: Partial<Settings> }
  | { type: "START_AUTH" }
  | { type: "GET_HISTORY" };

export interface BackgroundState {
  currentTrack: Track | null;
  currentSite: string | null;
  isPlaying: boolean;
  sessionScrobbleCount: number;
  pendingCount: number;
  recentScrobbles: ScrobbleRecord[];
}

export const SUPPORTED_SITES: Record<string, { name: string; domain: string }> = {
  "music.apple.com": { name: "Apple Music", domain: "music.apple.com" },
  "open.spotify.com": { name: "Spotify", domain: "open.spotify.com" },
  "music.youtube.com": { name: "YouTube Music", domain: "music.youtube.com" },
  "soundcloud.com": { name: "SoundCloud", domain: "soundcloud.com" },
  "www.deezer.com": { name: "Deezer", domain: "www.deezer.com" },
  "listen.tidal.com": { name: "Tidal", domain: "listen.tidal.com" },
  "bandcamp.com": { name: "Bandcamp", domain: "bandcamp.com" },
};

export const DEFAULT_SETTINGS: Settings = {
  sessionKey: "",
  username: "",
  thresholdPercent: 50,
  thresholdMaxSeconds: 240,
  minSeconds: 30,
  duplicateWindowMinutes: 5,
  showNotifications: true,
  enabledSites: Object.fromEntries(Object.keys(SUPPORTED_SITES).map((k) => [k, true])),
};
