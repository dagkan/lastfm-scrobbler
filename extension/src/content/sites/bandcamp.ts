import { Track } from "../../types";
import { BaseDetector } from "../base-detector";

export class BandcampDetector extends BaseDetector {
  readonly source = "Bandcamp";

  protected detect(): Track | null {
    const playBtn = document.querySelector(".playbutton");
    const isPaused = playBtn?.classList.contains("playing") === false;

    if (isPaused) return null;

    const titleEl = document.querySelector(".title-section .track_info .track-title, #trackTitle, .inline_player .title");
    const artistEl = document.querySelector(".albumTitle ~ *, .artist a, .name-section a");

    // Page-level fallbacks for album pages
    const pageArtist = document.querySelector("#name-section h2.works a, h2.works a");
    const pageAlbum = document.querySelector("#name-section h2.works ~ h2, h2.trackTitle");

    const title = titleEl?.textContent?.trim() ?? document.title.split(" | ")[0]?.trim() ?? "";
    const artist = artistEl?.textContent?.trim() ?? pageArtist?.textContent?.trim() ?? "";
    const album = pageAlbum?.textContent?.trim() ?? "";

    if (!title || !artist) return null;
    // Basic sanity check: avoid scrobbling page titles that aren't real tracks
    if (title === artist) return null;

    const durationEl = document.querySelector(".time.secondaryText, .track_duration");
    const duration = parseDuration(durationEl?.textContent ?? "");

    return { title, artist, album, durationSeconds: duration, source: this.source };
  }
}

function parseDuration(text: string): number {
  const parts = text.trim().split(":").map(Number);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return 0;
}
