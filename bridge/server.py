"""Local bridge server for M1.6 Visualizer.

Bridges browser frontend (file:// or localhost) to Claude Code CLI.
Endpoints:
  GET  /health   → {"ok": true, "claude_version": "..."}
  POST /ask      → body {"prompt": str} → {"response": str} or {"error": str}

Why this exists: the static frontend at D:\\FE\\hydrid-recoment cannot directly
spawn `claude -p`. This thin FastAPI shim does it.

Security note: this is intended to run ONLY on localhost. CORS is open (*)
because the FE may be opened via `file://` (Origin: null). Do NOT expose this
server publicly — it executes the local `claude` CLI on user-supplied prompts.
"""

from __future__ import annotations

import logging
import os
import shutil
import subprocess
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("m16-bridge")

PORT: int = int(os.environ.get("BRIDGE_PORT", "7868"))
CLAUDE_BIN: str = os.environ.get("CLAUDE_BIN", "claude")
TIMEOUT_SEC: int = int(os.environ.get("CLAUDE_TIMEOUT", "120"))
MAX_PROMPT_LEN: int = int(os.environ.get("MAX_PROMPT_LEN", "32000"))


class AskRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=MAX_PROMPT_LEN)


def _resolve_claude_bin() -> str | None:
    """Return absolute path to claude binary, or None if not found."""
    return shutil.which(CLAUDE_BIN)


def create_app() -> FastAPI:
    app = FastAPI(title="M1.6 Visualizer · Claude Code Bridge", version="1.0.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health() -> dict[str, Any]:
        bin_path = _resolve_claude_bin()
        if not bin_path:
            return {"ok": False, "error": f"`{CLAUDE_BIN}` not found in PATH"}
        try:
            result = subprocess.run(
                [bin_path, "--version"],
                capture_output=True, text=True, timeout=10, check=False,
            )
            version = result.stdout.strip() or result.stderr.strip() or "unknown"
        except Exception as exc:
            return {"ok": False, "error": f"version probe failed: {exc}"}
        return {"ok": True, "claude_version": version, "bin": bin_path}

    @app.post("/ask")
    async def ask(req: AskRequest) -> dict[str, Any]:
        bin_path = _resolve_claude_bin()
        if not bin_path:
            return {"error": f"Claude CLI not on PATH (looked for `{CLAUDE_BIN}`)."}

        prompt = req.prompt
        log.info("ask: prompt %d chars", len(prompt))
        try:
            result = subprocess.run(
                [bin_path, "-p", prompt],
                capture_output=True, text=True, timeout=TIMEOUT_SEC, check=False,
            )
        except subprocess.TimeoutExpired:
            return {"error": f"Claude CLI timed out after {TIMEOUT_SEC}s"}
        except Exception as exc:
            return {"error": f"subprocess error: {exc}"}

        if result.returncode != 0:
            return {
                "error": f"claude exited with {result.returncode}",
                "stderr": result.stderr.strip()[:2000],
            }
        return {"response": result.stdout.strip()}

    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    log.info("Starting M1.6 bridge on http://localhost:%d", PORT)
    log.info("Claude bin resolved: %s", _resolve_claude_bin() or "(not found)")
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="info")
