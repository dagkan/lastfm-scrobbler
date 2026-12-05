import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class AppleMusicDetector extends BaseDetector {
  readonly source = "Apple Music";

  protected detect(): Track | null {
    const isPaused =
      document.querySelector('.playback-play--pause[aria-label="Play"]') !== null ||
      document.querySelector('[aria-label="Play"]') !== null;

    const titleEl =
      document.querySelector('[data-testid="currently-playing-title"]') ??
      document.querySelector(".lcd-song-name") ??
      document.querySelector(".now-playing-title");

    const artistEl =
      document.querySelector('[data-testid="currently-playing-artist"]') ??
      document.querySelector(".lcd-artist-name") ??
      document.querySelector(".now-playing-artist");

    const albumEl =
      document.querySelector('[data-testid="currently-playing-album"]') ??
      document.querySelector(".lcd-album-name") ??
      document.querySelector(".now-playing-album");

    const title = titleEl?.textContent?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? "";
    const album = albumEl?.textContent?.trim() ?? "";

    if (!title || !artist) return null;
    if (isPaused) return null;

    const durationEl = document.querySelector(".playback-duration");
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album, durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return 0;
}
