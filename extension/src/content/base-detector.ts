import { Track } from "../types";

export abstract class BaseDetector {
  abstract readonly source: string;
  protected abstract detect(): Track | null;

  private observer: MutationObserver | null = null;
  private pollInterval: ReturnType<typeof setInterval> | null = null;
  private lastTrack: Track | null = null;
  private lastKey = "";

  start(): void {
    // Poll every 2s and also watch DOM for changes
    this.pollInterval = setInterval(() => this.check(), 2000);
    this.observer = new MutationObserver(() => this.check());
    this.observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    this.check();
  }

  stop(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
    if (this.observer) this.observer.disconnect();
  }

  private check(): void {
    const track = this.detect();
    const key = track ? `${track.artist}||${track.title}` : "";

    if (key === this.lastKey) return;
    this.lastKey = key;
    this.lastTrack = track;

    if (track) {
      chrome.runtime.sendMessage({ type: "TRACK_CHANGED", track, site: this.source });
    } else {
      chrome.runtime.sendMessage({ type: "PLAYBACK_STOPPED", site: this.source });
    }
  }
}

export function isValidTrack(track: Track): boolean {
  if (!track.title.trim() || !track.artist.trim()) return false;
  if (track.title.toLowerCase() === track.artist.toLowerCase()) return false;
  if (track.title.length > 200 || track.artist.length > 200) return false;
  return true;
}
