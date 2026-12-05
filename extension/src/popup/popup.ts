import { BackgroundState, Settings, ScrobbleRecord, SUPPORTED_SITES, DEFAULT_SETTINGS } from "../types";

// --- Helpers ---
const $ = <T extends Element>(sel: string): T => document.querySelector(sel) as T;
const show = (el: Element | null) => el?.classList.remove("hidden");
const hide = (el: Element | null) => el?.classList.add("hidden");

function send(msg: any): Promise<any> {
  return chrome.runtime.sendMessage(msg);
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// --- Render ---

async function init() {
  const [bgState, settings, history] = await Promise.all([
    send({ type: "GET_STATE" }) as Promise<BackgroundState>,
    send({ type: "GET_SETTINGS" }) as Promise<Settings>,
    send({ type: "GET_HISTORY" }) as Promise<ScrobbleRecord[]>,
  ]);

  renderAuth(settings);
  renderNowPlaying(bgState);
  renderStats(bgState, history);
  renderHistory(history);
  renderSites(settings);
  renderSettingsForm(settings);

  if (settings.sessionKey) {
    show($("#now-playing-section"));
    show($("#stats-section"));
    show($("#main-section"));
  } else {
    show($("#auth-section"));
  }
}

function renderAuth(settings: Settings) {
  const el = $("#auth-status");
  if (settings.sessionKey) {
    el.textContent = settings.username;
    el.className = "auth-status connected";
  } else {
    el.textContent = "Not connected";
    el.className = "auth-status disconnected";
  }
}

function renderNowPlaying(state: BackgroundState) {
  const idle = $("#np-idle");
  const track = $("#np-track");
  const progress = $("#np-progress");

  if (state.currentTrack) {
    hide(idle);
    show(track);
    $("#np-title").textContent = state.currentTrack.title;
    $("#np-artist").textContent = state.currentTrack.artist;
    $("#np-album").textContent = state.currentTrack.album;
    $("#np-source").textContent = `via ${state.currentSite ?? state.currentTrack.source}`;

    if (state.currentTrack.durationSeconds > 0) {
      show(progress);
    }
  } else {
    show(idle);
    hide(track);
    hide(progress);
    $("#np-source").textContent = "";
  }
}

function renderStats(state: BackgroundState, history: ScrobbleRecord[]) {
  $("#stat-session").textContent = String(state.sessionScrobbleCount);
  const successCount = history.filter(r => r.success).length;
  $("#stat-total").textContent = String(successCount);
}

function renderHistory(history: ScrobbleRecord[]) {
  const list = $("#history-list");
  list.innerHTML = "";
  if (history.length === 0) {
    list.innerHTML = '<div class="muted" style="text-align:center;padding:16px">No scrobbles yet</div>';
    return;
  }
  for (const r of history.slice(0, 30)) {
    const el = document.createElement("div");
    el.className = "history-item";
    el.innerHTML = `
      <div class="history-dot ${r.success ? "success" : "failed"}"></div>
      <div class="history-info">
        <div class="history-title">${esc(r.title)}</div>
        <div class="history-artist">${esc(r.artist)}</div>
      </div>
      <div class="history-time">${formatTime(r.scrobbledAt)}</div>
    `;
    list.appendChild(el);
  }
}

function renderSites(settings: Settings) {
  const list = $("#sites-list");
  list.innerHTML = "";
  const enabled = settings.enabledSites ?? DEFAULT_SETTINGS.enabledSites;

  for (const [key, info] of Object.entries(SUPPORTED_SITES)) {
    const row = document.createElement("div");
    row.className = "site-row";
    const isEnabled = enabled[key] !== false;
    row.innerHTML = `
      <span class="site-name">${esc(info.name)}</span>
      <input type="checkbox" data-site="${esc(key)}" ${isEnabled ? "checked" : ""} />
    `;
    list.appendChild(row);
  }

  list.addEventListener("change", async (e) => {
    const input = e.target as HTMLInputElement;
    const site = input.dataset["site"];
    if (!site) return;
    const current = (await send({ type: "GET_SETTINGS" }) as Settings).enabledSites ?? {};
    current[site] = input.checked;
    await send({ type: "SAVE_SETTINGS", settings: { enabledSites: current } });
  });
}

function renderSettingsForm(settings: Settings) {
  const threshold = $<HTMLInputElement>("#threshold");
  const thresholdValue = $("#threshold-value");
  const minSec = $<HTMLInputElement>("#min-seconds");
  const maxSec = $<HTMLInputElement>("#max-seconds");
  const dupWin = $<HTMLInputElement>("#dup-window");
  const notifs = $<HTMLInputElement>("#notifications");

  threshold.value = String(settings.thresholdPercent);
  thresholdValue.textContent = `${settings.thresholdPercent}%`;
  minSec.value = String(settings.minSeconds);
  maxSec.value = String(settings.thresholdMaxSeconds);
  dupWin.value = String(settings.duplicateWindowMinutes);
  notifs.checked = settings.showNotifications;

  threshold.addEventListener("input", () => {
    thresholdValue.textContent = `${threshold.value}%`;
  });
}

// --- Event Listeners ---

function setupEvents() {
  // Tabs
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(c => c.classList.add("hidden"));
      tab.classList.add("active");
      const tabId = (tab as HTMLElement).dataset["tab"];
      if (tabId) show($(`#tab-${tabId}`));
    });
  });

  // Auth
  $("#btn-login")?.addEventListener("click", async () => {
    const msg = $("#auth-message");
    msg?.classList.remove("hidden", "error", "success");
    msg?.classList.add("waiting");
    if (msg) msg.textContent = "Waiting for authorization…";

    const res = await send({ type: "START_AUTH" });
    if (!res.ok) {
      msg?.classList.remove("waiting");
      msg?.classList.add("error");
      if (msg) msg.textContent = "Error: " + res.error;
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "AUTH_SUCCESS") {
      init();
    }
  });

  // Love
  $("#btn-love")?.addEventListener("click", async () => {
    await send({ type: "LOVE_TRACK" });
    const btn = $("#btn-love") as HTMLButtonElement | null;
    if (btn) { btn.textContent = "♥ Loved!"; (btn as HTMLElement).style.color = "#ba0000"; }
  });

  // Save settings
  $("#btn-save-settings")?.addEventListener("click", async () => {
    const threshold = parseInt($<HTMLInputElement>("#threshold").value);
    const minSec = parseInt($<HTMLInputElement>("#min-seconds").value);
    const maxSec = parseInt($<HTMLInputElement>("#max-seconds").value);
    const dupWin = parseInt($<HTMLInputElement>("#dup-window").value);
    const notifs = $<HTMLInputElement>("#notifications").checked;

    await send({
      type: "SAVE_SETTINGS",
      settings: {
        thresholdPercent: threshold,
        minSeconds: minSec,
        thresholdMaxSeconds: maxSec,
        duplicateWindowMinutes: dupWin,
        showNotifications: notifs,
      },
    });

    const btn = $("#btn-save-settings");
    if (btn) { btn.textContent = "Saved!"; setTimeout(() => { btn.textContent = "Save"; }, 1500); }
  });

  // Logout
  $("#btn-logout")?.addEventListener("click", async () => {
    await send({ type: "SAVE_SETTINGS", settings: { sessionKey: "", username: "" } });
    init();
  });
}

function esc(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// --- Boot ---
document.addEventListener("DOMContentLoaded", () => {
  setupEvents();
  init();
});
