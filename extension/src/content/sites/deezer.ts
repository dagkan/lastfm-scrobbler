import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class DeezerDetector extends BaseDetector {
  readonly source = "Deezer";

  protected detect(): Track | null {
    const playBtn = document.querySelector('[aria-label="Pause"]');
    if (!playBtn) return null; // not playing

    const titleEl = document.querySelector(".track-link[data-testid='player_track_title'], .player-track-title");
    const artistEl = document.querySelector(".track-link[data-testid='player_track_artist'], .player-track-artist a");
    const albumEl = document.querySelector("[data-testid='player_track_album']");

    const title = titleEl?.textContent?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? "";
    const album = albumEl?.textContent?.trim() ?? "";

    if (!title || !artist) return null;

    const durationEl = document.querySelector(".player-duration");
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album, durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return 0;
}
