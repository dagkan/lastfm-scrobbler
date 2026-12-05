import { Settings, DEFAULT_SETTINGS, ScrobbleRecord } from "../types";

const HISTORY_KEY = "scrobble_history";
const SETTINGS_KEY = "settings";
const MAX_HISTORY = 100;

export async function getSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(data[SETTINGS_KEY] ?? {}) };
}

export async function saveSettings(partial: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  await chrome.storage.local.set({ [SETTINGS_KEY]: { ...current, ...partial } });
}

export async function getHistory(): Promise<ScrobbleRecord[]> {
  const data = await chrome.storage.local.get(HISTORY_KEY);
  return data[HISTORY_KEY] ?? [];
}

export async function addHistory(record: ScrobbleRecord): Promise<void> {
  const history = await getHistory();
  history.unshift(record);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
}

export async function wasRecentlyScrobbled(
  artist: string,
  title: string,
  windowMinutes: number
): Promise<boolean> {
  const history = await getHistory();
  const cutoff = Date.now() - windowMinutes * 60 * 1000;
  return history.some(
    (r) =>
      r.success &&
      r.scrobbledAt > cutoff &&
      r.artist.toLowerCase() === artist.toLowerCase() &&
      r.title.toLowerCase() === title.toLowerCase()
  );
}
