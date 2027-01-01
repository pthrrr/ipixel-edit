#!/usr/bin/env python3
"""Run a project browser script against a temporary local editor server."""

from __future__ import annotations

import os
from pathlib import Path
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


def main() -> int:
    if len(sys.argv) != 2 or Path(sys.argv[1]).name != sys.argv[1] or not sys.argv[1].endswith(".cjs"):
        raise SystemExit("usage: run_browser.py SCRIPT.cjs (script must be in tests/)")
    script = ROOT / "tests" / sys.argv[1]
    if not script.is_file():
        raise SystemExit(f"browser script not found: {script}")

    controller = server.PanelController(ROOT.parent / "ipixel-control")
    port = int(os.environ.get("IPIXEL_TEST_PORT", "8765"))
    httpd = server.EditorServer(("127.0.0.1", port), controller)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    child_env = os.environ.copy()
    child_env.setdefault("IPIXEL_TEST_URL", f"http://127.0.0.1:{port}/")
    try:
        result = subprocess.run(
            [os.environ.get("NODE", "node"), str(script)],
            cwd=ROOT,
            env=child_env,
            check=False,
        )
        return result.returncode
    finally:
        httpd.shutdown()
        httpd.server_close()
        thread.join(timeout=2)


if __name__ == "__main__":
    raise SystemExit(main())
