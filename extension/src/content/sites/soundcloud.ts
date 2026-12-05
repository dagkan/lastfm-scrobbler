import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class SoundCloudDetector extends BaseDetector {
  readonly source = "SoundCloud";

  protected detect(): Track | null {
    const playBtn = document.querySelector(".playControls__play");
    const isPaused = !playBtn?.classList.contains("playing");

    if (isPaused) return null;

    const titleEl = document.querySelector(".playbackSoundBadge__titleLink span:last-child, .playbackSoundBadge__title a");
    const artistEl = document.querySelector(".playbackSoundBadge__lightLink");

    const title = titleEl?.textContent?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? "";

    if (!title || !artist) return null;

    const durationEl = document.querySelector(".duration__total");
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album: "", durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return 0;
}
