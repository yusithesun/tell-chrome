import json
import os
import platform
import shutil
import struct
import subprocess
import sys
import threading
import time
import signal
from dataclasses import dataclass
from pathlib import Path


_io_lock = threading.Lock()
_state_lock = threading.Lock()


def _read_exact(n: int) -> bytes:
    buf = b""
    while len(buf) < n:
        chunk = sys.stdin.buffer.read(n - len(buf))
        if not chunk:
            raise EOFError()
        buf += chunk
    return buf


def _read_message():
    raw_len = sys.stdin.buffer.read(4)
    if not raw_len:
        raise EOFError()
    (msg_len,) = struct.unpack("<I", raw_len)
    if msg_len <= 0 or msg_len > 1024 * 1024:
        raise ValueError("invalid_message_length")
    data = _read_exact(msg_len)
    return json.loads(data.decode("utf-8"))


def _send_message(obj):
    data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    header = struct.pack("<I", len(data))
    with _io_lock:
        sys.stdout.buffer.write(header)
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()


def _now_ms() -> int:
    return int(time.time() * 1000)


def _is_macos_arm64() -> bool:
    return platform.system() == "Darwin" and platform.machine().lower() in ("arm64", "aarch64")


def _default_device() -> str:
    if _is_macos_arm64():
        return "metal"
    return "cpu"


def _default_compute_type(device: str) -> str:
    if device == "metal":
        return "float16"
    return "int8"


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[1]


def _server_dir() -> Path:
    return _repo_root() / "whisper_local_server"


def _venv_dir() -> Path:
    return _server_dir() / ".venv"


def _venv_python() -> Path:
    venv = _venv_dir()
    if platform.system() == "Windows":
        return venv / "Scripts" / "python.exe"
    return venv / "bin" / "python"


def _run(cmd, cwd: Path | None = None, env: dict | None = None):
    p = subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return p.returncode, p.stdout


def _ffmpeg_ok() -> bool:
    exe = shutil.which("ffmpeg")
    if not exe:
        return False
    code, _out = _run([exe, "-version"])
    return code == 0


def _ensure_venv(created_by: str):
    venv = _venv_dir()
    if venv.exists() and _venv_python().exists():
        return
    venv.parent.mkdir(parents=True, exist_ok=True)
    code, out = _run([sys.executable, "-m", "venv", str(venv)])
    if code != 0:
        raise RuntimeError(f"venv_create_failed: {created_by}\n{out}")


def _pip_install():
    py = _venv_python()
    req = _server_dir() / "requirements.txt"
    if not py.exists():
        raise RuntimeError("venv_python_missing")
    code1, out1 = _run([str(py), "-m", "pip", "install", "-U", "pip"])
    if code1 != 0:
        raise RuntimeError(f"pip_upgrade_failed\n{out1}")
    code2, out2 = _run([str(py), "-m", "pip", "install", "-r", str(req)])
    if code2 != 0:
        raise RuntimeError(f"pip_install_failed\n{out2}")


@dataclass
class ServerProc:
    proc: subprocess.Popen
    host: str
    port: int
    device: str
    compute_type: str
    started_at_ms: int
    log_lines: list[str]


_server: ServerProc | None = None


def _append_log(line: str):
    global _server
    with _state_lock:
        if not _server:
            return
        _server.log_lines.append(line)
        if len(_server.log_lines) > 200:
            _server.log_lines = _server.log_lines[-200:]
    _send_message({"type": "log", "ts": _now_ms(), "line": line})


def _start_log_pump(p: subprocess.Popen):
    def _pump():
        try:
            while True:
                line = p.stdout.readline() if p.stdout else ""
                if not line:
                    break
                _append_log(line.rstrip("\r\n"))
        except Exception:
            pass

    t = threading.Thread(target=_pump, daemon=True)
    t.start()


def _start_server(host: str, port: int, device: str, compute_type: str):
    global _server
    with _state_lock:
        if _server and _server.proc.poll() is None:
            return _server

    if not _ffmpeg_ok():
        raise RuntimeError("ffmpeg_not_found")

    _ensure_venv("start")
    _pip_install()

    py = _venv_python()
    env = os.environ.copy()
    env["WHISPER_DEVICE"] = device
    env["WHISPER_COMPUTE_TYPE"] = compute_type

    popen_kwargs = {}
    if platform.system() == "Windows":
        popen_kwargs["creationflags"] = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
    else:
        popen_kwargs["start_new_session"] = True

    p = subprocess.Popen(
        [str(py), "-m", "uvicorn", "app:app", "--host", host, "--port", str(port)],
        cwd=str(_server_dir()),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
        **popen_kwargs,
    )

    sp = ServerProc(
        proc=p,
        host=host,
        port=port,
        device=device,
        compute_type=compute_type,
        started_at_ms=_now_ms(),
        log_lines=[],
    )
    with _state_lock:
        _server = sp
    _start_log_pump(p)
    _send_message({"type": "server", "state": "started", "pid": p.pid, "host": host, "port": port})
    return sp


def _stop_server():
    global _server
    with _state_lock:
        sp = _server
    if not sp:
        return False
    p = sp.proc
    if p.poll() is not None:
        return False

    def _force_kill_tree(pid: int):
        if platform.system() == "Windows":
            code, out = _run(["taskkill", "/PID", str(pid), "/T", "/F"])
            if code != 0:
                raise RuntimeError(out.strip() or "taskkill_failed")
            return
        try:
            os.killpg(pid, signal.SIGTERM)
        except Exception:
            try:
                os.kill(pid, signal.SIGTERM)
            except Exception:
                pass

    def _force_kill_tree_hard(pid: int):
        if platform.system() == "Windows":
            _run(["taskkill", "/PID", str(pid), "/T", "/F"])
            return
        try:
            os.killpg(pid, signal.SIGKILL)
        except Exception:
            try:
                os.kill(pid, signal.SIGKILL)
            except Exception:
                pass

    pid = p.pid
    try:
        p.terminate()
        p.wait(timeout=3)
    except Exception:
        pass

    if p.poll() is None:
        try:
            _force_kill_tree(pid)
        except Exception:
            try:
                p.kill()
            except Exception:
                pass

    try:
        p.wait(timeout=5)
    except Exception:
        pass

    if p.poll() is None:
        try:
            _force_kill_tree_hard(pid)
        except Exception:
            try:
                p.kill()
            except Exception:
                pass
        try:
            p.wait(timeout=5)
        except Exception:
            pass

    return p.poll() is not None


def _server_status():
    with _state_lock:
        sp = _server
        if not sp:
            return {"running": False}
        code = sp.proc.poll()
        running = code is None
        return {
            "running": running,
            "pid": sp.proc.pid,
            "host": sp.host,
            "port": sp.port,
            "device": sp.device,
            "compute_type": sp.compute_type,
            "exit_code": None if running else code,
            "started_at_ms": sp.started_at_ms,
        }


def _tail(n: int):
    with _state_lock:
        sp = _server
        if not sp:
            return []
        return sp.log_lines[-max(0, min(200, n)) :]


def _handle(msg: dict):
    action = (msg.get("action") or "").strip().lower()
    msg_id = msg.get("id")

    if action in ("ping", "hello"):
        return {
            "ok": True,
            "id": msg_id,
            "type": "pong",
            "hostName": "tell.whisper",
            "platform": platform.system(),
            "machine": platform.machine(),
            "repoRoot": str(_repo_root()),
            "serverDir": str(_server_dir()),
            "defaultDevice": _default_device(),
        }

    if action == "status":
        return {"ok": True, "id": msg_id, "type": "status", **_server_status()}

    if action == "tail":
        n = int(msg.get("n") or 50)
        return {"ok": True, "id": msg_id, "type": "tail", "lines": _tail(n)}

    if action == "ensure":
        _ensure_venv("ensure")
        _pip_install()
        return {"ok": True, "id": msg_id, "type": "ensure"}

    if action == "start":
        host = (msg.get("host") or "127.0.0.1").strip()
        port = int(msg.get("port") or 8765)
        device = (msg.get("device") or _default_device()).strip()
        compute_type = (msg.get("compute_type") or _default_compute_type(device)).strip()
        sp = _start_server(host=host, port=port, device=device, compute_type=compute_type)
        st = _server_status()
        return {"ok": True, "id": msg_id, "type": "start", **st}

    if action == "stop":
        stopped = _stop_server()
        st = _server_status()
        return {"ok": True, "id": msg_id, "type": "stop", "stopped": stopped, **st}

    return {"ok": False, "id": msg_id, "error": "unknown_action"}


def main():
    _send_message({"type": "ready", "ok": True})
    try:
        while True:
            try:
                msg = _read_message()
            except EOFError:
                break
            except Exception as e:
                _send_message({"ok": False, "error": "read_failed", "detail": str(e)})
                continue
            try:
                resp = _handle(msg if isinstance(msg, dict) else {})
            except Exception as e:
                msg_id = None
                try:
                    if isinstance(msg, dict):
                        msg_id = msg.get("id")
                except Exception:
                    msg_id = None
                resp = {"ok": False, "id": msg_id, "error": "action_failed", "detail": str(e)}
            _send_message(resp)
    finally:
        try:
            _stop_server()
        except Exception:
            pass


if __name__ == "__main__":
    main()
