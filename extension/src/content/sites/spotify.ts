import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class SpotifyDetector extends BaseDetector {
  readonly source = "Spotify";

  protected detect(): Track | null {
    const titleEl = document.querySelector('[data-testid="context-item-info-title"] a, [data-testid="context-item-info-title"]');
    const artistEl = document.querySelector('[data-testid="context-item-info-subtitles"] a, [data-testid="context-item-info-subtitles"] span');
    const isPaused = document.querySelector('[data-testid="control-button-playpause"][aria-label*="Play"]') !== null;

    if (isPaused) return null;

    const title = titleEl?.textContent?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? "";

    if (!title || !artist) return null;

    const durationEl = document.querySelector('[data-testid="playback-duration"]');
    const positionEl = document.querySelector('[data-testid="playback-position"]');
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album: "", durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return 0;
}
