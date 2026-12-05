import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class YouTubeMusicDetector extends BaseDetector {
  readonly source = "YouTube Music";

  protected detect(): Track | null {
    const playerBar = document.querySelector("ytmusic-player-bar");
    if (!playerBar) return null;

    const isPaused = playerBar.hasAttribute("paused") ||
      document.querySelector(".play-pause-button[aria-label*='Play']") !== null;
    if (isPaused) return null;

    const title = playerBar.querySelector(".title.ytmusic-player-bar")?.textContent?.trim() ?? "";
    const artist = playerBar.querySelector(".byline.ytmusic-player-bar a")?.textContent?.trim() ??
                   playerBar.querySelector(".byline.ytmusic-player-bar")?.textContent?.trim() ?? "";

    if (!title || !artist) return null;

    const albumEl = playerBar.querySelectorAll(".byline.ytmusic-player-bar a");
    const album = albumEl.length > 1 ? albumEl[1]?.textContent?.trim() ?? "" : "";

    const durationEl = document.querySelector(".time-info.ytmusic-player-bar");
    const duration = parseDuration(durationEl?.textContent?.split("/")[1] ?? "");

    return { title, artist, album, durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return 0;
}
