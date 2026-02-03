// Local Whisper mode:
// - Record audio via MediaRecorder
// - POST to local server (FastAPI + faster-whisper)
// - Receive transcript text

const btnRec = document.getElementById("btnRec");
const btnStop = document.getElementById("btnStop");
const btnProcess = document.getElementById("btnProcess");
const btnCopy = document.getElementById("btnCopy");
const btnSend = document.getElementById("btnSend");
const btnClear = document.getElementById("btnClear");

const rawTextEl = document.getElementById("rawText");
const cleanTextEl = document.getElementById("cleanText");
const markedViewEl = document.getElementById("markedView");

const statusEl = document.getElementById("status");
const hintSupportEl = document.getElementById("hintSupport");
const autoSendEl = document.getElementById("autoSend");
const pillStateEl = document.getElementById("pillState");
const langSelectEl = document.getElementById("langSelect");
const endpointEl = document.getElementById("endpoint");
const modelSelectEl = document.getElementById("modelSelect");
const backendStateEl = document.getElementById("backendState");
const helperStateEl = document.getElementById("helperState");
const btnServerStart = document.getElementById("btnServerStart");
const btnServerStop = document.getElementById("btnServerStop");
const helperHintEl = document.getElementById("helperHint");
const t_server = document.getElementById("t_server");

// New UI Elements
const btnTheme = document.getElementById("btnTheme");
const overlay = document.getElementById("overlay");
const langBtns = document.querySelectorAll(".lang-btn");
const lblLocal = document.getElementById("lblLocal");
const lblModel = document.getElementById("lblModel");
const lblRaw = document.getElementById("lblRaw");
const lblMarked = document.getElementById("lblMarked");
const lblCmd = document.getElementById("lblCmd");
const lblAuto = document.getElementById("lblAuto");
const t_sub = document.getElementById("t_sub");

const I18N = {
  zh: {
    record: "⏺️ 开始录音",
    stop: "⏹️ 停止",
    process: "✨ 去语气词",
    clear: "🧹 清空",
    copy: "📋 复制处理后结果",
    send: "➡️ 回填到 ChatGPT 输入框",
    raw: "识别文本（可编辑）",
    cmd: "处理后指令（复制/回填用）",
    marked: "划掉语气词（展示用）",
    local: "本地 Whisper 地址",
    model: "模型大小",
    auto: "自动回车发送（可能不稳定）",
    idle: "空闲",
    recording: "录音中...",
    sub: "录音 → 本地 Whisper（Metal 加速）→ 转简体 → 去语气词 → 回填",
    hint: "",
    ph_raw: "Whisper 结果会出现在这里，也可以手动粘贴/编辑…",
    ph_cmd: "处理结果会出现在这里…",
    st_mic_err: "麦克风权限未授予：请在系统/Chrome 设置里允许 Chrome 使用麦克风。",
    st_trans_live: "正在本地 Whisper 转写…",
    st_trans_ok: "转写完成 ✅",
    st_trans_err: "转写失败：请确认本地 Whisper 服务已启动，并且 endpoint 可访问。\n",
    st_rec_live: "录音中…（说话）",
    st_stop_live: "录音已停止，处理中…",
    st_processed_ok: "已处理：raw 不改动；展示区=划掉语气词+去重；复制/回填=去词+去重。",
    st_copy_err: "没有可复制的内容：先点“去语气词”。",
    st_copy_ok: "已复制 ✅",
    st_send_err_empty: "没有可回填的内容：先点“去语气词”。",
    st_send_err_tab: "没找到已打开的 ChatGPT 标签页：请先打开 chatgpt.com 并进入对话。",
    st_send_ok: "已回填到 ChatGPT ✅\n目标标签：",
    st_send_err_input: "回填失败：未找到输入框。刷新 ChatGPT 页面再试。",
    err_endpoint: "endpoint 为空",
    server_title: "服务器",
    server_start: "▶️ 启动服务",
    server_stop: "⏹️ 停止服务",
    helper_setup: "一键启动需要安装本地助手。\n扩展 ID：{id}\nWindows：powershell -ExecutionPolicy Bypass -File native_host\\install_windows.ps1 -ExtensionId {id}\nmacOS/Linux：bash native_host/install_unix.sh {id}\n安装后重启 Chrome 或重载扩展。",
    helper_missing: "helper: missing",
    helper_ok: "helper: ok",
    backend_unknown: "backend: unknown",
    backend_ok: "backend: ok",
    backend_err: "backend: disconnected",
    st_server_starting: "正在启动本地 Whisper 服务…",
    st_server_started: "本地 Whisper 服务已启动 ✅",
    st_server_stopping: "正在停止本地 Whisper 服务…",
    st_server_stopped: "本地 Whisper 服务已停止 ✅",
    st_helper_missing: "未检测到本地助手：请先安装（见下方提示）。"
  },
  en: {
    record: "⏺️ Record",
    stop: "⏹️ Stop",
    process: "✨ Clean",
    clear: "🧹 Clear",
    copy: "📋 Copy Result",
    send: "➡️ Refill to ChatGPT",
    raw: "Raw Text (Editable)",
    cmd: "Clean Command (Copy/Fill)",
    marked: "Marked Fillers (Preview)",
    local: "Local Whisper URL",
    model: "Model Size",
    auto: "Auto-enter after fill",
    idle: "Idle",
    recording: "Recording...",
    sub: "Record → Local Whisper → Simplify → Clean → Fill",
    hint: "",
    ph_raw: "Whisper results will appear here, or paste/edit manually...",
    ph_cmd: "Cleaned result will appear here...",
    st_mic_err: "Microphone permission denied: Please allow Chrome to use the microphone in System/Chrome settings.",
    st_trans_live: "Transcribing with local Whisper...",
    st_trans_ok: "Transcription complete ✅",
    st_trans_err: "Transcription failed: Ensure local Whisper service is running and endpoint is accessible.\n",
    st_rec_live: "Recording... (Speak)",
    st_stop_live: "Recording stopped, processing...",
    st_processed_ok: "Processed: raw unchanged; display=strikethrough+dedup; copy/refill=clean+dedup.",
    st_copy_err: "Nothing to copy: Click 'Clean' first.",
    st_copy_ok: "Copied ✅",
    st_send_err_empty: "Nothing to refill: Click 'Clean' first.",
    st_send_err_tab: "No open ChatGPT tab found: Please open chatgpt.com and enter a chat.",
    st_send_ok: "Refilled to ChatGPT ✅\nTarget tab: ",
    st_send_err_input: "Refill failed: Input box not found. Refresh ChatGPT page and try again.",
    err_endpoint: "Endpoint is empty",
    server_title: "Server",
    server_start: "▶️ Start Server",
    server_stop: "⏹️ Stop Server",
    helper_setup: "One-click start requires the local helper.\nExtension ID: {id}\nWindows: powershell -ExecutionPolicy Bypass -File native_host\\install_windows.ps1 -ExtensionId {id}\nmacOS/Linux: bash native_host/install_unix.sh {id}\nRestart Chrome or reload the extension after install.",
    helper_missing: "helper: missing",
    helper_ok: "helper: ok",
    backend_unknown: "backend: unknown",
    backend_ok: "backend: ok",
    backend_err: "backend: disconnected",
    st_server_starting: "Starting local Whisper server...",
    st_server_started: "Local Whisper server started ✅",
    st_server_stopping: "Stopping local Whisper server...",
    st_server_stopped: "Local Whisper server stopped ✅",
    st_helper_missing: "Local helper not detected: install it first (see hint below)."
  }
};

let currentLang = localStorage.getItem("ui_lang") || "zh";
let currentTheme = localStorage.getItem("ui_theme") || "dark";

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("ui_lang", lang);
  const t = I18N[lang] || I18N.zh;
  
  btnRec.textContent = t.record;
  btnStop.textContent = t.stop;
  btnProcess.textContent = t.process;
  btnClear.textContent = t.clear;
  btnCopy.textContent = t.copy;
  btnSend.textContent = t.send;
  
  lblRaw.textContent = t.raw;
  lblCmd.textContent = t.cmd;
  lblMarked.textContent = t.marked;
  lblLocal.textContent = t.local;
  lblModel.textContent = t.model;
  if (t_server) t_server.textContent = t.server_title;
  if (btnServerStart) btnServerStart.textContent = t.server_start;
  if (btnServerStop) btnServerStop.textContent = t.server_stop;
  
  // Placeholders
  rawTextEl.placeholder = t.ph_raw;
  cleanTextEl.placeholder = t.ph_cmd;
  
  // Checkbox label has text node
  if (lblAuto && lblAuto.lastChild && lblAuto.lastChild.nodeType === Node.TEXT_NODE) {
    lblAuto.lastChild.textContent = " " + t.auto;
  }
  
  if (t_sub) t_sub.textContent = t.sub;
  if (hintSupportEl) {
    hintSupportEl.textContent = t.hint;
    hintSupportEl.style.display = t.hint ? "block" : "none";
  }
  
  // Update pill
  updateButtons();
  renderServerUI();
}

function applyTheme(theme) {
  currentTheme = theme;
  localStorage.setItem("ui_theme", theme);
  if (theme === "light") {
    document.documentElement.classList.add("light");
  } else {
    document.documentElement.classList.remove("light");
  }
}

// Defaults
endpointEl.value = "http://127.0.0.1:8765/transcribe";

const NATIVE_HOST = "tell.whisper";
let helperAvailable = false;
let helperError = "";
let helperServerRunning = false;
let helperServerPid = 0;
let backendHealthy = false;
let backendInfo = null;
let healthTimer = null;
let helperTimer = null;
let backendStartRequestedAt = 0;
let healthPaused = false;
let nativePort = null;
let nativeConnected = false;
let nativeReqId = 1;
const pendingNative = new Map();

function setStatus(msg, type = "") {
  statusEl.textContent = msg || "";
  statusEl.className = "status " + (type || "");
}
function setPillState(s) {
  const t = I18N[currentLang] || I18N.zh;
  pillStateEl.textContent = t[s] || s;
}
function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setBadge(el, text, type = "") {
  if (!el) return;
  el.textContent = text || "";
  el.className = "badge " + (type || "");
}

function healthUrlFromEndpoint(endpoint) {
  const u = new URL(endpoint);
  u.pathname = "/health";
  u.search = "";
  u.hash = "";
  return u.toString();
}

function hostPortFromEndpoint(endpoint) {
  const u = new URL(endpoint);
  const hostRaw = (u.hostname || "127.0.0.1").trim();
  const host = hostRaw === "localhost" ? "127.0.0.1" : hostRaw;
  const port = u.port ? Number(u.port) : (u.protocol === "https:" ? 443 : 80);
  return { host, port };
}

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { method: "GET", signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function checkBackendHealthOnce() {
  if (healthPaused && !backendHealthy) {
    backendInfo = null;
    renderServerUI();
    return;
  }
  const endpoint = (endpointEl?.value || "").trim();
  if (!endpoint) {
    backendHealthy = false;
    backendInfo = null;
    renderServerUI();
    return;
  }
  let url;
  try {
    url = healthUrlFromEndpoint(endpoint);
  } catch {
    backendHealthy = false;
    backendInfo = null;
    renderServerUI();
    return;
  }
  try {
    const resp = await fetchWithTimeout(url, 2500);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    backendHealthy = !!data?.ok;
    backendInfo = data || null;
  } catch {
    backendHealthy = false;
    backendInfo = null;
  }
  renderServerUI();
}

function helperSetupText() {
  const t = I18N[currentLang] || I18N.zh;
  const id = (chrome?.runtime?.id || "").trim();
  const base = (t.helper_setup || "").replaceAll("{id}", id || "<extension_id>");
  if (!helperError) return base;
  return base + `\n\nNative helper error:\n${helperError}`;
}

function renderServerUI() {
  const t = I18N[currentLang] || I18N.zh;
  if (backendHealthy) {
    const dev = backendInfo?.device ? String(backendInfo.device) : "";
    const ct = backendInfo?.compute_type ? String(backendInfo.compute_type) : "";
    const extra = dev && ct ? ` (${dev}/${ct})` : dev ? ` (${dev})` : "";
    setBadge(backendStateEl, t.backend_ok + extra, "ok");
  } else {
    const age = backendStartRequestedAt ? Date.now() - backendStartRequestedAt : 0;
    if (age > 0 && age < 15000) setBadge(backendStateEl, t.backend_unknown, "live");
    else if (helperServerRunning) setBadge(backendStateEl, t.backend_unknown, "warn");
    else setBadge(backendStateEl, t.backend_err, "err");
  }

  if (helperAvailable) setBadge(helperStateEl, t.helper_ok, helperServerRunning ? "live" : "ok");
  else setBadge(helperStateEl, t.helper_missing, "warn");

  if (helperHintEl) helperHintEl.textContent = helperAvailable ? "" : helperSetupText();

  if (btnServerStart) btnServerStart.disabled = !helperAvailable || helperServerRunning || backendHealthy;
  if (btnServerStop) btnServerStop.disabled = !helperAvailable || (!helperServerRunning && !backendHealthy);
}

function connectNative() {
  if (nativePort && nativeConnected) return true;
  try {
    nativePort = chrome.runtime.connectNative(NATIVE_HOST);
  } catch (e) {
    helperError = e?.message || String(e);
    nativePort = null;
    nativeConnected = false;
    return false;
  }
  nativeConnected = true;
  nativePort.onMessage.addListener((msg) => {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "log") return;
    const id = msg.id;
    if (!id) return;
    const p = pendingNative.get(id);
    if (!p) return;
    pendingNative.delete(id);
    try { clearTimeout(p.timer); } catch {}
    p.resolve(msg);
  });
  nativePort.onDisconnect.addListener(() => {
    nativeConnected = false;
    const err = chrome.runtime.lastError;
    helperError = err?.message || helperError || "native_disconnected";
    helperAvailable = false;
    helperServerRunning = false;
    helperServerPid = 0;
    for (const [id, p] of pendingNative.entries()) {
      pendingNative.delete(id);
      try { clearTimeout(p.timer); } catch {}
      p.reject(new Error(helperError));
    }
    renderServerUI();
  });
  return true;
}

function nativeSend(message) {
  return new Promise((resolve, reject) => {
    if (!connectNative() || !nativePort) return reject(new Error(helperError || "native_connect_failed"));
    const id = nativeReqId++;
    const payload = { ...(message || {}), id };
    const timer = setTimeout(() => {
      pendingNative.delete(id);
      reject(new Error("native_timeout"));
    }, 15000);
    pendingNative.set(id, { resolve, reject, timer });
    try {
      nativePort.postMessage(payload);
    } catch (e) {
      pendingNative.delete(id);
      try { clearTimeout(timer); } catch {}
      reject(new Error(e?.message || String(e)));
    }
  });
}

async function checkHelperOnce() {
  try {
    const resp = await nativeSend({ action: "ping" });
    helperAvailable = !!resp?.ok;
    helperError = resp?.ok ? "" : (resp?.detail || resp?.error || helperError);
    try {
      const st = await nativeSend({ action: "status" });
      helperServerRunning = !!st?.running;
      helperServerPid = Number(st?.pid || 0);
    } catch {
      helperServerRunning = false;
      helperServerPid = 0;
    }
  } catch (e) {
    helperAvailable = false;
    helperError = e?.message || String(e);
    helperServerRunning = false;
    helperServerPid = 0;
  }
  renderServerUI();
}

async function startBackendViaHelper() {
  healthPaused = false;
  backendStartRequestedAt = Date.now();
  renderServerUI();
  let host = "127.0.0.1";
  let port = 8765;
  try {
    const hp = hostPortFromEndpoint((endpointEl?.value || "").trim());
    host = hp.host || host;
    port = Number.isFinite(hp.port) ? hp.port : port;
  } catch {}

  const resp = await nativeSend({ action: "start", host, port });
  if (!resp?.ok) throw new Error(`${resp?.error || "start_failed"}${resp?.detail ? `: ${resp.detail}` : ""}`);

  const startedAt = Date.now();
  let lastTailAt = 0;
  while (Date.now() - startedAt < 120000) {
    await new Promise(r => setTimeout(r, 600));
    await checkHelperOnce().catch(() => {});
    await checkBackendHealthOnce().catch(() => {});
    if (backendHealthy) return;

    if (helperAvailable && Date.now() - lastTailAt > 3000) {
      lastTailAt = Date.now();
      try {
        const tail = await nativeSend({ action: "tail", n: 30 });
        const lines = (tail?.lines || []).slice(-10).join("\n").trim();
        if (lines) setStatus(lines.slice(-2500), "live");
      } catch {}
    }

    if (helperAvailable && !helperServerRunning) {
      let lines = "";
      try {
        const tail = await nativeSend({ action: "tail", n: 120 });
        lines = (tail?.lines || []).join("\n").trim();
      } catch {}
      const detail = lines ? `\n\nBackend logs:\n${lines.slice(-2500)}` : "";
      throw new Error(`backend_exited${detail}`);
    }
  }

  let st = null;
  let lines = "";
  try { st = await nativeSend({ action: "status" }); } catch {}
  try {
    const tail = await nativeSend({ action: "tail", n: 160 });
    lines = (tail?.lines || []).join("\n").trim();
  } catch {}
  const stText = st ? `helper_running=${!!st.running} pid=${st.pid || 0}` : "helper_status=unknown";
  const logText = lines ? `\n\nBackend logs:\n${lines.slice(-2500)}` : "";
  throw new Error(`backend_not_healthy\n${stText}${logText}`);
}

async function stopBackendViaHelper() {
  const resp = await nativeSend({ action: "stop" });
  if (!resp?.ok) throw new Error(resp?.error || "stop_failed");
  const startedAt = Date.now();
  while (Date.now() - startedAt < 30000) {
    await new Promise(r => setTimeout(r, 500));
    await checkHelperOnce().catch(() => {});
    await checkBackendHealthOnce().catch(() => {});
    if (!helperServerRunning && !backendHealthy) return;
  }
}

function startMonitors() {
  if (!healthTimer) {
    healthTimer = setInterval(() => checkBackendHealthOnce().catch(() => {}), 2000);
  }
  if (!helperTimer) {
    helperTimer = setInterval(() => checkHelperOnce().catch(() => {}), 5000);
  }
  checkHelperOnce().catch(() => {});
  checkBackendHealthOnce().catch(() => {});
}

const FILLERS = [
  "那个", "这个", "就是", "然后", "其实", "可能", "大概", "有点", "感觉", "我觉得",
  "嗯", "呃", "额", "啊", "呀", "嘛", "吧", "呢", "哈", "哎",
  "怎么说", "就是说", "对吧", "是吧", "你知道吗", "你懂我意思吗",
  "我跟你说", "说实话", "老实说",
  "um", "uh", "erm", "like", "you know", "actually", "basically", "literally", "kind of", "sort of"
];
const FILLERS_SORTED = [...FILLERS].sort((a, b) => b.length - a.length);
function buildFillerRegex() {
  const escaped = FILLERS_SORTED.map(f =>
    f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  return new RegExp(`(${escaped.join("|")})`, "gi");
}
const fillerRegex = buildFillerRegex();

function dedupConsecutive(text) {
  // O(n) post-processing:
  // A) collapse repeated comma-like punctuation: ",,,," / "，，，" -> single
  // B) collapse certain repeated filler syllables without separators: "好好好" -> "好"
  // C) merge consecutive duplicated words (case-insensitive) when separated only by whitespace or comma pauses: "so so" / "so, so" -> "so"
  if (!text) return text;

  // A) Collapse comma runs in a single pass (keep ONE comma)
  const commaSet = new Set([",", "，"]);
  let out1 = "";
  let lastWasComma = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (commaSet.has(ch)) {
      if (lastWasComma) continue;
      out1 += ch;
      lastWasComma = true;
    } else {
      lastWasComma = false;
      out1 += ch;
    }
  }

  // B) Collapse repeated filler syllables like "好好好" / "哈哈哈" (only for a small safe set)
  const repeatChars = new Set(["好", "哈", "嗯", "啊", "呀", "呃", "额"]);
  let out2 = "";
  let lastCh = "";
  for (let i = 0; i < out1.length; i++) {
    const ch = out1[i];
    if (repeatChars.has(ch) && ch === lastCh) continue;
    out2 += ch;
    lastCh = ch;
  }

  // C) Token scan: preserve separators, then merge duplicate words across only whitespace/commas
  const tokens = out2.split(/(\s+|[，。！？,.!?;:]+)/);

  const isWhitespace = (t) => /^\s+$/.test(t);
  const isPunc = (t) => /^[，。！？,.!?;:]+$/.test(t);
  const isNoiseSep = (t) => isWhitespace(t) || t === "," || t === "，";

  let out = [];
  let lastWord = null;
  let onlyNoiseSinceLastWord = true;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === undefined || t === "") continue;

    if (isWhitespace(t) || isPunc(t)) {
      out.push(t);
      onlyNoiseSinceLastWord = isNoiseSep(t);
      continue;
    }

    const norm = t.trim();
    if (!norm) continue;

    if (lastWord && onlyNoiseSinceLastWord && norm.toLowerCase() === lastWord.toLowerCase()) {
      continue;
    }

    out.push(t);
    lastWord = norm;
    onlyNoiseSinceLastWord = true;
  }

  let s = out.join("");

  // Final normalization: keep punctuation, just clean spaces
  s = s.replace(/[ \t]+/g, " ").replace(/\s{2,}/g, " ").trim();

  // Keep Chinese punctuation tight (no spaces around)
  s = s.replace(/\s*([，。！？；：])\s*/g, "$1");
  // For English punctuation, keep a single space after
  s = s.replace(/\s*([,.!?;:])\s*/g, "$1 ").replace(/\s{2,}/g, " ").trim();

  return s;
}

function processText(input) {
  const raw = input || "";

  // Safety: raw transcription is NEVER modified automatically.
  // Dedup happens only in:
  // - strikeout display (to make it readable and transparent)
  // - final clean output (copy/paste/refill)

  // 1) Display text = deduped raw (still contains fillers so user can see what got struck)
  const displayText = dedupConsecutive(raw);

  // 2) Strikeout fillers on display text
  const markedHtml = escapeHtml(displayText).replace(fillerRegex, (m) => `<span class="filler">${escapeHtml(m)}</span>`);

  // 3) Clean text = remove fillers from ORIGINAL raw (no dedup here)
  let cleaned = raw.replace(fillerRegex, "");
  cleaned = cleaned
    .replace(/[ \t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return { markedHtml, cleaned };
}

// ---------- Recording ----------
let mediaStream = null;
let recorder = null;
let chunks = [];
let isRecording = false;

function updateButtons() {
  btnRec.disabled = isRecording;
  btnStop.disabled = !isRecording;
  setPillState(isRecording ? "recording" : "idle");
}

async function ensureMicPermission() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(t => t.stop());
    return true;
  } catch (e) {
    const t = I18N[currentLang] || I18N.zh;
    setStatus(t.st_mic_err, "err");
    return false;
  }
}

async function startRecording() {
  const ok = await ensureMicPermission();
  if (!ok) return;

  mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  chunks = [];

  // Prefer webm/opus
  const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : "audio/webm";

  recorder = new MediaRecorder(mediaStream, { mimeType: mime });
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = async () => {
    const t = I18N[currentLang] || I18N.zh;
    try {
      setStatus(t.st_trans_live, "live");
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      const text = await transcribeWithLocalWhisper(blob);
      rawTextEl.value = text || "";
      setStatus(t.st_trans_ok, "ok");
    } catch (e) {
      setStatus(t.st_trans_err + (e?.message || String(e)), "err");
    } finally {
      try { mediaStream.getTracks().forEach(t => t.stop()); } catch {}
      mediaStream = null;
      recorder = null;
      chunks = [];
      isRecording = false;
      updateButtons();
    // Prefer Chinese (zh) so Whisper output is stable; server will convert to Simplified.
    try { langSelectEl.value = "zh"; } catch {}

    }
  };

  recorder.start(250); // chunk every 250ms
  isRecording = true;
  updateButtons();
    // Prefer Chinese (zh) so Whisper output is stable; server will convert to Simplified.
    try { langSelectEl.value = "zh"; } catch {}

  const t = I18N[currentLang] || I18N.zh;
  setStatus(t.st_rec_live, "live");
}

function stopRecording() {
  if (!recorder || !isRecording) return;
  try { recorder.stop(); } catch {}
  isRecording = false;
  updateButtons();
    // Prefer Chinese (zh) so Whisper output is stable; server will convert to Simplified.
    try { langSelectEl.value = "zh"; } catch {}

  const t = I18N[currentLang] || I18N.zh;
  setStatus(t.st_stop_live, "live");
}

async function transcribeWithLocalWhisper(audioBlob) {
  const t = I18N[currentLang] || I18N.zh;
  const endpoint = endpointEl.value.trim();
  if (!endpoint) throw new Error(t.err_endpoint);

  const form = new FormData();
  form.append("file", audioBlob, "audio.webm");
  form.append("language", langSelectEl.value || "zh");
  form.append("model", modelSelectEl.value || "small");

  const resp = await fetch(endpoint, { method: "POST", body: form });
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new Error(`HTTP ${resp.status}: ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return data.text || "";
}

// ---------- Refill to ChatGPT ----------
async function pickBestChatGPTTab() {
  const chatUrls = ["https://chat.openai.com/*", "https://chatgpt.com/*"];
  const tabs = await chrome.tabs.query({ url: chatUrls });
  if (!tabs?.length) return null;

  const wins = await chrome.windows.getAll({ populate: true });
  const focusedNormal = wins.find(w => w.type === "normal" && w.focused);

  if (focusedNormal?.tabs) {
    const anyChat = focusedNormal.tabs.find(t => (t.url || "").includes("chat.openai.com") || (t.url || "").includes("chatgpt.com"));
    const active = focusedNormal.tabs.find(t => t.active && ((t.url || "").includes("chat.openai.com") || (t.url || "").includes("chatgpt.com")));
    return active || anyChat || tabs.sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0))[0];
  }
  tabs.sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0));
  return tabs[0];
}

async function refillToChatGPT(tabId, text, autoSend) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    args: [text, !!autoSend],
    func: (t, doSend) => {
      function findInput() {
        const ta = document.querySelector('textarea[data-testid="prompt-textarea"]');
        if (ta) return ta;
        const anyTa = document.querySelector("textarea");
        if (anyTa) return anyTa;
        const ce = document.querySelector('[contenteditable="true"]');
        if (ce) return ce;
        return null;
      }

      function setValue(el, value) {
        const isTextArea = el.tagName === "TEXTAREA" || el.tagName === "INPUT";
        if (isTextArea) {
          const prototype = Object.getPrototypeOf(el);
          const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
          if (descriptor?.set) descriptor.set.call(el, value);
          else el.value = value;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          return;
        }
        el.focus();
        document.execCommand("selectAll", false, null);
        document.execCommand("insertText", false, value);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }

      function pressEnter(el) {
        el.focus();
        el.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", code: "Enter" }));
        el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, cancelable: true, key: "Enter", code: "Enter" }));
      }

      const input = findInput();
      if (!input) return { ok: false, error: "input_not_found" };
      setValue(input, t || "");
      if (doSend) pressEnter(input);
      return { ok: true };
    }
  });
  return result;
}

// ---------- UI events ----------
if (btnServerStart) {
  btnServerStart.addEventListener("click", async () => {
    const t = I18N[currentLang] || I18N.zh;
    if (!helperAvailable) return setStatus(t.st_helper_missing, "warn");
    try {
      setStatus(t.st_server_starting, "live");
      await startBackendViaHelper();
      setStatus(t.st_server_started, "ok");
    } catch (e) {
      setStatus(String(e?.message || e), "err");
      await checkBackendHealthOnce().catch(() => {});
    }
  });
}

if (btnServerStop) {
  btnServerStop.addEventListener("click", async () => {
    const t = I18N[currentLang] || I18N.zh;
    if (!helperAvailable) return setStatus(t.st_helper_missing, "warn");
    try {
      setStatus(t.st_server_stopping, "live");
      await stopBackendViaHelper();
      healthPaused = true;
      backendStartRequestedAt = 0;
      setStatus(t.st_server_stopped, "ok");
    } catch (e) {
      setStatus(String(e?.message || e), "err");
      await checkBackendHealthOnce().catch(() => {});
    }
  });
}

btnRec.addEventListener("click", () => startRecording().catch(e => {
    const t = I18N[currentLang] || I18N.zh;
    setStatus(String(e), "err");
  }));
btnStop.addEventListener("click", () => stopRecording());

btnProcess.addEventListener("click", () => {
  const t = I18N[currentLang] || I18N.zh;
  const { markedHtml, cleaned } = processText(rawTextEl.value);

  // Display: strikeout + dedup (transparent)
  markedViewEl.innerHTML = markedHtml || "";

  // Output: dedup AFTER removing fillers
  cleanTextEl.value = dedupConsecutive(cleaned || "");

  setStatus(t.st_processed_ok, "ok");
});

btnClear.addEventListener("click", () => {
  rawTextEl.value = "";
  cleanTextEl.value = "";
  markedViewEl.innerHTML = "";
  setStatus("", "");
});

btnCopy.addEventListener("click", async () => {
  const t = I18N[currentLang] || I18N.zh;
  const text = cleanTextEl.value || "";
  if (!text.trim()) return setStatus(t.st_copy_err, "err");
  await navigator.clipboard.writeText(text);
  setStatus(t.st_copy_ok, "ok");
});

btnSend.addEventListener("click", async () => {
  const t = I18N[currentLang] || I18N.zh;
  const text = cleanTextEl.value || "";
  if (!text.trim()) return setStatus(t.st_send_err_empty, "err");

  const tab = await pickBestChatGPTTab();
  if (!tab?.id) return setStatus(t.st_send_err_tab, "err");

  const res = await refillToChatGPT(tab.id, text, autoSendEl.checked);
  if (res?.ok) {
    setStatus(t.st_send_ok + `${tab.title || tab.url}`, "ok");
    chrome.tabs.update(tab.id, { active: true });
    if (tab.windowId) chrome.windows.update(tab.windowId, { focused: true });
  } else {
    setStatus(t.st_send_err_input, "err");
  }
});

// Init
btnTheme.addEventListener("click", () => {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

langBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const lang = btn.dataset.lang;
    applyLanguage(lang);
    overlay.classList.add("hidden");
  });
});

if (!localStorage.getItem("ui_lang")) {
  overlay.classList.remove("hidden");
} else {
  applyLanguage(currentLang);
}
applyTheme(currentTheme);

updateButtons();
    // Prefer Chinese (zh) so Whisper output is stable; server will convert to Simplified.
    try { langSelectEl.value = "zh"; } catch {}
renderServerUI();
startMonitors();

