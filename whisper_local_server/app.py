import os
import tempfile
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from faster_whisper import WhisperModel

try:
    from opencc import OpenCC
    _cc = OpenCC("t2s")  # Traditional -> Simplified
except Exception:
    _cc = None

app = FastAPI(title="Local Whisper Server (Metal + Simplified)", version="0.2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_model_cache = {}

def _pick_device() -> str:
    # Apple Silicon best: "metal". If unavailable, fallback to "cpu".
    # faster-whisper uses CTranslate2 underneath.
    return os.environ.get("WHISPER_DEVICE", "metal")

def _pick_compute_type() -> str:
    # On Metal, float16 is usually fastest & accurate.
    # You can override with WHISPER_COMPUTE_TYPE=int8 for lower memory.
    return os.environ.get("WHISPER_COMPUTE_TYPE", "float16")

def get_model(model_name: str) -> WhisperModel:
    if model_name not in _model_cache:
        device = _pick_device()
        compute_type = _pick_compute_type()
        try:
            _model_cache[model_name] = WhisperModel(model_name, device=device, compute_type=compute_type)
        except Exception:
            # Fallback to CPU if Metal not available
            _model_cache[model_name] = WhisperModel(model_name, device="cpu", compute_type="int8")
    return _model_cache[model_name]

def to_simplified(text: str) -> str:
    if not text:
        return text
    if _cc is None:
        return text
    try:
        return _cc.convert(text)
    except Exception:
        return text

@app.get("/health")
def health():
    return {
        "ok": True,
        "device": _pick_device(),
        "compute_type": _pick_compute_type(),
        "opencc": _cc is not None,
    }

@app.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form("zh"),  # default zh for stability; client can send auto/zh/en/ja
    model: str = Form("small"),
):
    suffix = os.path.splitext(file.filename or "")[1] or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        m = get_model(model)

        lang = None if language in ("auto", "", None) else language

        segments, info = m.transcribe(
            tmp_path,
            language=lang,
            vad_filter=True,
            vad_parameters=dict(min_silence_duration_ms=400),
        )

        parts = []
        for seg in segments:
            if seg.text:
                parts.append(seg.text.strip())

        text = " ".join([p for p in parts if p]).strip()

        # ✅ Force Simplified Chinese output (even if UI/system is Traditional)
        text_s = to_simplified(text)

        return {
            "text": text_s,
            "language": info.language,
            "duration": info.duration,
            "model": model,
            "note": "Converted to Simplified Chinese (t2s) via OpenCC" if _cc else "OpenCC not available; returned raw Whisper output",
        }
    finally:
        try:
            os.remove(tmp_path)
        except Exception:
            pass
