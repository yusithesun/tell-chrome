# Tell 🗣️➡️🤖

<div align="center">
  <img src="assets/logo.png" alt="Tell Logo" width="120" />
</div>

**Tell the smartest model what to do. Out loud.**

Tell is a lightweight Chrome extension that turns spoken commands into clean, usable prompts — for **any AI model you trust**.

- **No chat.**
- **No assistant persona.**
- **No prompt rituals.**

You speak. The model works.

---

## 🧭 Why Tell?

### 1. Speaking is faster than typing
Speaking helps you think out loud and maintain momentum. But most "voice assistants" are optimized for simple tasks, not for commanding powerful reasoning models. Tell lets you speak naturally to the best intelligence available.

### 2. Privacy & Reliability (Local Whisper)
Tell runs speech recognition **locally** on your machine using OpenAI's Whisper model (via `faster-whisper`).
- **Private**: Your voice never leaves your computer for transcription.
- **Reliable**: No network dependency for STT. No more lost thoughts because the internet hiccuped.
- **High Quality**: Local Whisper (especially large models) often outperforms cloud STT for mixed-language speech.

### 3. Transparent Cleanup
Tell captures your raw speech but cleans it up before sending it to the AI.
- **Filler Removal**: Automatically strikes out "um", "uh", "like", "那个", "就是" etc.
- **Noise Deduplication**: Merges repeated words and punctuation.
- **Raw Text Preserved**: You always see the original transcription. Nothing is hidden.

---

## 🚀 Quick Start

### 1. Install the Chrome Extension
1. Open `chrome://extensions/` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select the `tell-chrome` folder.

### 2. Start Local Whisper Server (Required)
Tell relies on a local HTTP server to perform transcription. This ensures privacy and utilizes your hardware (Apple Silicon Metal supported).

#### Optional: One-Click Start From The Extension (Recommended)
Chrome extensions cannot start local processes directly. Tell supports an optional Native Messaging helper so you can start/stop the backend from the extension UI and see live connection status.

1. Load the extension (Step 1), then copy the **Extension ID** from `chrome://extensions/` (or from the Tell UI hint).
2. Install the helper (one-time):
   - Windows (PowerShell):
     ```powershell
     powershell -ExecutionPolicy Bypass -File native_host\install_windows.ps1 -ExtensionId <YOUR_EXTENSION_ID>
     ```
   - macOS / Linux:
     ```bash
     bash native_host/install_unix.sh <YOUR_EXTENSION_ID>
     ```
3. Restart Chrome (or reload the extension), then click **Start Server** in Tell.

The helper creates/uses `whisper_local_server/.venv` and installs dependencies there (it does not touch your global Python env).

#### Install Dependencies
To avoid polluting your global Python environment, use one of the isolated options below (recommended: `venv` or `conda`).

**Option A: macOS / Linux (venv)**
```bash
cd whisper_local_server
python3 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install -r requirements.txt
```

**Option B: Windows (venv, no activation required)**
```powershell
cd whisper_local_server
python -m venv .venv
.\.venv\Scripts\python -m pip install -U pip
.\.venv\Scripts\python -m pip install -r requirements.txt
```

**Option C: Conda (Windows / macOS / Linux)**
```bash
cd whisper_local_server
conda create -n tell-whisper python=3.10 -y
conda activate tell-whisper
python -m pip install -U pip
python -m pip install -r requirements.txt
```

> **Note**: Requires `ffmpeg`.
> - macOS: `brew install ffmpeg`
> - Windows (winget): `winget install --id=Gyan.FFmpeg -e`

#### Run Server
```bash
# Default (Apple Silicon: Metal + float16; other platforms will fallback)
uvicorn app:app --host 127.0.0.1 --port 8765
```

For lower memory usage (int8 quantization):
```bash
export WHISPER_DEVICE=metal
export WHISPER_COMPUTE_TYPE=int8
uvicorn app:app --host 127.0.0.1 --port 8765
```

On Windows (PowerShell), use:
```powershell
$env:WHISPER_DEVICE="cpu"
$env:WHISPER_COMPUTE_TYPE="int8"
uvicorn app:app --host 127.0.0.1 --port 8765
```

You can verify the Whisper service is running by visiting http://127.0.0.1:8765/health in your browser.

### 3. Usage
1. Open ChatGPT (chatgpt.com) or any web-based LLM.
2. Click the **Tell** extension icon.
3. **First Run**: Select your primary language (English / Chinese).
4. Click **Record** (or press shortcut if configured).
5. Speak your command.
6. Click **Stop**. Tell will transcribe locally.
7. Click **Clean** (✨) to remove filler words.
8. Click **Refill to ChatGPT** (➡️) to automatically insert the text into the active AI chat window.

---

## 🎨 Features
- **Theme Support**: Light / Dark mode (auto-saved).
- **Language Support**: Interface available in English and Chinese.
- **Auto-Refill**: Can automatically insert text into ChatGPT input box.
- **Metal Acceleration**: Optimized for Apple Silicon Macs.

## 🛠️ Configuration
- **Endpoint**: Default is `http://127.0.0.1:8765/transcribe`.
- **Model Size**: Choose between `small`, `medium`, `large-v3` based on your hardware capabilities.

---

## 🔒 Privacy
- **Voice Data**: Processed locally. Never uploaded.
- **Text Data**: Only sent to the browser tab you explicitly choose (e.g., ChatGPT).

---

*Enjoy speaking to your AI.*
