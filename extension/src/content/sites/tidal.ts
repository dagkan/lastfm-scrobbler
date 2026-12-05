import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class TidalDetector extends BaseDetector {
  readonly source = "Tidal";

  protected detect(): Track | null {
    const playBtn = document.querySelector('[data-test="play"]');
    const isPaused = !document.querySelector('[data-test="pause"]');

    if (isPaused) return null;

    const titleEl = document.querySelector('[data-test="footer-track-title"]');
    const artistEl = document.querySelector('[data-test="grid-item-detail-text-title-artist"] a, [class*="artistName"]');
    const albumEl = document.querySelector('[data-test="footer-album-title"]');

    const title = titleEl?.textContent?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? "";
    const album = albumEl?.textContent?.trim() ?? "";

    if (!title || !artist) return null;

    const durationEl = document.querySelector('[data-test="duration"]');
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album, durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return 0;
}
