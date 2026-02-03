# Tell 🗣️➡️🤖

<div align="center">
  <img src="assets/logo.png" alt="Tell Logo" width="120" />
</div>

**告诉最聪明的模型该做什么。大声说出来。**

Tell 是一个轻量级的 Chrome 扩展，它能将口语指令转化为干净、可用的提示词 —— 适用于**任何你信任的 AI 模型**。

- **没有对话闲聊。**
- **没有助手人设。**
- **没有繁琐的提示仪式。**

你只需说，模型就去做。

---

## 🧭 为什么选择 Tell？

### 1. 说话比打字更快
说话能帮你边想边说，保持思维连贯。但大多数“语音助手”只针对简单任务进行了优化，无法驾驭强大的推理模型。Tell 让你能用最自然的语言指挥最顶尖的智能。

### 2. 隐私与可靠（本地 Whisper）
Tell 使用 OpenAI 的 Whisper 模型（通过 `faster-whisper`）在你的机器上**本地**运行语音识别。
- **隐私**：你的声音永远不会离开电脑进行转写。
- **可靠**：无需依赖网络进行语音转文字。再也不用担心网络波动导致灵感丢失。
- **高质量**：本地 Whisper（尤其是大模型）在混合语言语音识别上通常优于云端 STT。

### 3. 透明的清理机制
Tell 会捕捉你的原始语音，但在发送给 AI 之前会进行清理。
- **移除语气词**：自动划掉“嗯”、“呃”、“那个”、“就是”、“like”、“you know”等。
- **噪音去重**：合并重复的单词和标点符号。
- **保留原始文本**：你永远可以看到原始的转写内容，没有任何隐藏。

---

## 🚀 快速开始

### 1. 安装 Chrome 扩展
1. 在 Chrome 中打开 `chrome://extensions/`。
2. 开启右上角的 **开发者模式 (Developer mode)**。
3. 点击 **加载已解压的扩展程序 (Load unpacked)**。
4. 选择 `tell-chrome` 文件夹。

### 2. 启动本地 Whisper 服务（必需）
Tell 依赖本地 HTTP 服务进行转写。这确保了隐私并利用你的硬件性能（支持 Apple Silicon Metal 加速）。

#### 可选：在扩展里一键启动（推荐）
Chrome 扩展本身无法直接启动本地进程。Tell 提供可选的 Native Messaging 本地助手，让你可以在扩展界面中一键启动/停止后端，并显示连接健康状态。

1. 按第 1 步加载扩展后，在 `chrome://extensions/` 里复制 **扩展 ID**（或直接看 Tell UI 的提示）。
2. 安装助手（只需一次）：
   - Windows（PowerShell）：
     ```powershell
     powershell -ExecutionPolicy Bypass -File native_host\install_windows.ps1 -ExtensionId <你的扩展ID>
     ```
   - macOS / Linux：
     ```bash
     bash native_host/install_unix.sh <你的扩展ID>
     ```
3. 重启 Chrome（或重载扩展），然后在 Tell 中点击 **启动服务**。

助手会创建/使用 `whisper_local_server/.venv` 并把依赖安装在该环境里（不会污染全局 Python 环境）。

#### 安装依赖
为避免污染全局 Python 环境，建议使用下面任意一种隔离方式（推荐：`venv` 或 `conda`）。

**方案 A：macOS / Linux（venv）**
```bash
cd whisper_local_server
python3 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install -r requirements.txt
```

**方案 B：Windows（venv，不需要激活）**
```powershell
cd whisper_local_server
python -m venv .venv
.\.venv\Scripts\python -m pip install -U pip
.\.venv\Scripts\python -m pip install -r requirements.txt
```

**方案 C：Conda（Windows / macOS / Linux）**
```bash
cd whisper_local_server
conda create -n tell-whisper python=3.10 -y
conda activate tell-whisper
python -m pip install -U pip
python -m pip install -r requirements.txt
```

> **注意**：需要安装 `ffmpeg`。
> - macOS：`brew install ffmpeg`
> - Windows（winget）：`winget install --id=Gyan.FFmpeg -e`

#### 运行服务
```bash
# 默认配置（Apple Silicon：Metal + float16；其他平台会自动回退）
uvicorn app:app --host 127.0.0.1 --port 8765
```

如果需要更低的内存占用（int8 量化）：
```bash
export WHISPER_DEVICE=metal
export WHISPER_COMPUTE_TYPE=int8
uvicorn app:app --host 127.0.0.1 --port 8765
```

Windows（PowerShell）可使用：
```powershell
$env:WHISPER_DEVICE="cpu"
$env:WHISPER_COMPUTE_TYPE="int8"
uvicorn app:app --host 127.0.0.1 --port 8765
```

你可以通过访问 http://127.0.0.1:8765/health 来验证 Whisper 服务是否正常运行。

### 3. 使用方法
1. 打开 ChatGPT (chatgpt.com) 或任何网页版 LLM。
2. 点击 **Tell** 扩展图标。
3. **首次运行**：选择你的主要语言（中文 / English）。
4. 点击 **开始录音**（或按快捷键，如果已配置）。
5. 说出你的指令。
6. 点击 **停止**。Tell 将在本地进行转写。
7. 点击 **去语气词** (✨) 移除废话。
8. 点击 **回填到 ChatGPT** (➡️) 自动将文本插入当前 AI 聊天窗口。

---

## 🎨 功能特性
- **主题支持**：深色 / 浅色模式（自动保存）。
- **多语言支持**：界面支持中文和英文。
- **自动回填**：可自动将文本插入 ChatGPT 输入框。
- **Metal 加速**：专为 Apple Silicon Mac 优化。

## 🛠️ 配置
- **服务端地址**：默认为 `http://127.0.0.1:8765/transcribe`。
- **模型大小**：根据你的硬件能力选择 `small`、`medium` 或 `large-v3`。

---

## 🔒 隐私声明
- **语音数据**：本地处理，永不上传。
- **文本数据**：仅发送至你明确选择的浏览器标签页（例如 ChatGPT）。

---

*享受与 AI 的直接对话。*
