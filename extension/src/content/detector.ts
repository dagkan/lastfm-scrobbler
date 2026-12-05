import { SpotifyDetector } from "./sites/spotify";
import { YouTubeMusicDetector } from "./sites/youtube-music";
import { AppleMusicDetector } from "./sites/apple-music";
import { SoundCloudDetector } from "./sites/soundcloud";
import { DeezerDetector } from "./sites/deezer";
import { TidalDetector } from "./sites/tidal";
import { BandcampDetector } from "./sites/bandcamp";
import { BaseDetector } from "./base-detector";

const host = location.hostname;

const detectorMap: Record<string, new () => BaseDetector> = {
  "open.spotify.com": SpotifyDetector,
  "music.youtube.com": YouTubeMusicDetector,
  "music.apple.com": AppleMusicDetector,
  "soundcloud.com": SoundCloudDetector,
  "www.deezer.com": DeezerDetector,
  "listen.tidal.com": TidalDetector,
  "bandcamp.com": BandcampDetector,
};

// Find matching detector (bandcamp subdomains like artist.bandcamp.com)
function findDetectorClass(): (new () => BaseDetector) | null {
  if (host in detectorMap) return detectorMap[host]!;
  if (host.endsWith(".bandcamp.com")) return BandcampDetector;
  return null;
}

const DetectorClass = findDetectorClass();
if (DetectorClass) {
  // Check if this site is enabled before starting
  chrome.storage.local.get("settings", (data) => {
    const settings = data.settings ?? {};
    const enabledSites: Record<string, boolean> = settings.enabledSites ?? {};
    const siteKey = host.endsWith(".bandcamp.com") ? "bandcamp.com" : host;

    if (enabledSites[siteKey] === false) return;

    const detector = new DetectorClass();
    // Wait for page to be ready
    if (document.readyState === "complete" || document.readyState === "interactive") {
      detector.start();
    } else {
      document.addEventListener("DOMContentLoaded", () => detector.start(), { once: true });
    }
  });
}
