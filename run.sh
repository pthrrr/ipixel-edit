#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
CONTROL_PATH=${IPIXEL_CONTROL_PATH:-"$ROOT/../ipixel-control"}

if [ -n "${PYTHON:-}" ]; then
  PYTHON_BIN=$PYTHON
elif [ -x "$ROOT/.venv/bin/python" ]; then
  PYTHON_BIN="$ROOT/.venv/bin/python"
elif [ -x "$CONTROL_PATH/.venv/bin/python" ]; then
  PYTHON_BIN="$CONTROL_PATH/.venv/bin/python"
else
  PYTHON_BIN=python3
fi

exec "$PYTHON_BIN" "$ROOT/server.py" --control-path "$CONTROL_PATH" "$@"
