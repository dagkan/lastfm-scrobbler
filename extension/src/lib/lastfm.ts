import { Track } from "../types";

// All requests go through the Cloudflare Worker proxy.
// The Worker injects api_key and generates api_sig server-side.
// Client only sends _sign: "1" to request signing — never handles keys locally.
const BASE_URL = "https://proxy.lastfm.spacechild.dev/";

async function call(
  method: string,
  args: Record<string, string>,
  signed = false
): Promise<any> {
  const params: Record<string, string> = { ...args, method };
  if (signed) params["_sign"] = "1";

  const body = new URLSearchParams(params);
  const res = await fetch(BASE_URL, { method: "POST", body });
  const json = await res.json();
  if (json.error) throw new Error(`Last.fm: ${json.message} (${json.error})`);
  return json;
}

export async function getAuthUrl(): Promise<{ token: string; url: string }> {
  const json = await call("auth.getToken", {}, false);
  const token = json.token as string;
  const url = json._authUrl as string;
  if (!token || !url) throw new Error("No token/authUrl from proxy");
  return { token, url };
}

export async function getSession(
  token: string
): Promise<{ sessionKey: string; username: string }> {
  const json = await call("auth.getSession", { token }, true);
  return { sessionKey: json.session.key, username: json.session.name };
}

export async function scrobble(
  track: Track,
  timestamp: number,
  sessionKey: string
): Promise<void> {
  const args: Record<string, string> = {
    sk: sessionKey,
    artist: track.artist,
    track: track.title,
    timestamp: String(Math.floor(timestamp / 1000)),
  };
  if (track.album) args["album"] = track.album;
  if (track.durationSeconds > 0) args["duration"] = String(track.durationSeconds);
  await call("track.scrobble", args, true);
}

export async function updateNowPlaying(
  track: Track,
  sessionKey: string
): Promise<void> {
  const args: Record<string, string> = {
    sk: sessionKey,
    artist: track.artist,
    track: track.title,
  };
  if (track.album) args["album"] = track.album;
  if (track.durationSeconds > 0) args["duration"] = String(track.durationSeconds);
  await call("track.updateNowPlaying", args, true);
}

export async function loveTrack(
  artist: string,
  title: string,
  sessionKey: string
): Promise<void> {
  await call("track.love", { sk: sessionKey, artist, track: title }, true);
}

export async function getUserInfo(
  sessionKey: string
): Promise<{ username: string; playcount: number }> {
  const json = await call("user.getInfo", { sk: sessionKey }, true);
  return {
    username: json.user.name,
    playcount: Number(json.user.playcount),
  };
}
