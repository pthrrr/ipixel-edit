#!/usr/bin/env python3
"""Local web server for the iPixel drawing studio.

The HTTP server only uses the Python standard library. Panel communication and
image encoding are delegated to the sibling ipixel-control checkout.
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import binascii
from contextlib import contextmanager
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import ipaddress
import json
import mimetypes
from pathlib import Path
import re
import sys
import threading
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
MAX_REQUEST_BYTES = 17_000_000
MAX_FILE_BYTES = 12_000_000
MAX_PANEL_PIXELS = 640 * 64


class ValidationError(ValueError):
    """The browser sent an invalid request; no hardware was touched."""


class ControllerError(RuntimeError):
    """A panel could not complete the requested operation."""


class BusyError(RuntimeError):
    """Another scan or upload is already using the panel connection."""


@dataclass(frozen=True)
class UploadRequest:
    image: bytes
    width: int
    height: int
    panel_type: int | None
    transport: str
    address: str | None
    host: str | None
    port: int
    password: str | None
    mode: str
    slot: int | None


def _integer(value, name: str, minimum: int, maximum: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValidationError(f"{name} must be an integer")
    if not minimum <= value <= maximum:
        raise ValidationError(f"{name} must be between {minimum} and {maximum}")
    return value


def _data_bytes(value, mime: str, description: str) -> bytes:
    prefix = f"data:{mime};base64,"
    if not isinstance(value, str) or not value.startswith(prefix):
        raise ValidationError(f"{description} must be a base64-encoded {mime} data URL")
    try:
        data = base64.b64decode(value.split(",", 1)[1], validate=True)
    except (binascii.Error, ValueError):
        raise ValidationError(f"{description} is not valid base64") from None
    if not data:
        raise ValidationError(f"{description} is empty")
    if len(data) > MAX_FILE_BYTES:
        raise ValidationError(f"{description} exceeds the {MAX_FILE_BYTES // 1_000_000} MB limit")
    return data


def _png_bytes(value) -> bytes:
    return _data_bytes(value, "image/png", "image")


def _gif_bytes(value) -> bytes:
    return _data_bytes(value, "image/gif", "GIF")


def _bluetooth_address(value) -> str:
    if not isinstance(value, str):
        raise ValidationError("Bluetooth address is required")
    value = value.strip()
    mac = r"(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}"
    uuid = r"[0-9A-Fa-f]{8}-(?:[0-9A-Fa-f]{4}-){3}[0-9A-Fa-f]{12}"
    if not re.fullmatch(f"(?:{mac}|{uuid})", value):
        raise ValidationError("enter a valid Bluetooth MAC address or device UUID")
    return value


def _wifi_host(value) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValidationError("WiFi host is required")
    value = value.strip()
    try:
        ipaddress.ip_address(value)
        return value
    except ValueError:
        pass
    hostname = r"[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?"
    if not re.fullmatch(hostname, value) or ".." in value:
        raise ValidationError("enter a valid WiFi IP address or hostname")
    return value


def _parse_request(payload, sizes: dict[int, tuple[int, int]], decoder, field: str) -> UploadRequest:
    """Validate and normalize an upload without performing any I/O."""
    if not isinstance(payload, dict):
        raise ValidationError("expected a JSON object")

    width = _integer(payload.get("width"), "width", 1, 640)
    height = _integer(payload.get("height"), "height", 1, 640)
    if width * height > MAX_PANEL_PIXELS:
        raise ValidationError(f"panel area cannot exceed {MAX_PANEL_PIXELS} pixels")

    raw_type = payload.get("panelType")
    panel_type = None if raw_type is None else _integer(raw_type, "panelType", 0, 255)
    if panel_type is not None:
        if panel_type not in sizes:
            raise ValidationError(f"unknown panel type 0x{panel_type:02x}")
        if sizes[panel_type] != (width, height):
            raise ValidationError("panel type and dimensions do not match; use a custom size to override")

    transport = payload.get("transport")
    if transport not in ("ble", "wifi"):
        raise ValidationError("transport must be 'ble' or 'wifi'")
    address = _bluetooth_address(payload.get("address")) if transport == "ble" else None
    host = _wifi_host(payload.get("host")) if transport == "wifi" else None
    port = _integer(payload.get("port", 80), "port", 1, 65535)

    raw_password = payload.get("password")
    password = None if raw_password is None or raw_password == "" else raw_password
    if password is not None and (
        not isinstance(password, str) or not re.fullmatch(r"(?:[0-9]{4}|[0-9]{6})", password)
    ):
        raise ValidationError("password must contain exactly 4 or 6 digits")

    mode = payload.get("mode", "preview")
    if mode not in ("preview", "save"):
        raise ValidationError("mode must be 'preview' or 'save'")
    slot = None
    if mode == "save":
        slot = _integer(payload.get("slot"), "slot", 1, 255)
        if slot == 101:
            raise ValidationError("slot 101 is reserved for showing artwork without saving")

    return UploadRequest(
        image=decoder(payload.get(field)),
        width=width,
        height=height,
        panel_type=panel_type,
        transport=transport,
        address=address,
        host=host,
        port=port,
        password=password,
        mode=mode,
        slot=slot,
    )


def parse_upload(payload, sizes: dict[int, tuple[int, int]]) -> UploadRequest:
    return _parse_request(payload, sizes, _png_bytes, "image")


def parse_gif_upload(payload, sizes: dict[int, tuple[int, int]]) -> UploadRequest:
    return _parse_request(payload, sizes, _gif_bytes, "gif")


class PanelController:
    """Serialize hardware access and delegate protocol work to ipixel-control."""

    def __init__(self, control_path: Path):
        self.control_path = control_path.expanduser().resolve()
        if not (self.control_path / "ipixels" / "panel.py").is_file():
            raise ControllerError(
                f"ipixel-control was not found at {self.control_path}; pass --control-path"
            )
        sys.path.insert(0, str(self.control_path))
        try:
            from ipixels import panel as protocol
            from ipixels.image import load_image
            from ipixels.scan import panel_size
            from PIL import Image, ImageSequence
        except ImportError as exc:
            raise ControllerError(f"could not load ipixel-control dependencies: {exc}") from exc

        self.protocol = protocol
        self.load_image = load_image
        self.panel_size = panel_size
        self.Image = Image
        self.ImageSequence = ImageSequence
        self.sizes = dict(protocol.SIZES)
        self._hardware_lock = threading.Lock()

    def presets(self) -> list[dict]:
        return [
            {
                "type": dev_type,
                "typeLabel": f"0x{dev_type:02x}",
                "width": size[0],
                "height": size[1],
            }
            for dev_type, size in sorted(self.sizes.items(), key=lambda item: (item[1], item[0]))
        ]

    @contextmanager
    def _operation(self):
        if not self._hardware_lock.acquire(blocking=False):
            raise BusyError("another panel operation is already in progress")
        try:
            yield
        finally:
            self._hardware_lock.release()

    def _validate_png(self, request: UploadRequest) -> None:
        try:
            with self.Image.open(io.BytesIO(request.image)) as image:
                if image.format != "PNG":
                    raise ValidationError("artwork must be a PNG")
                if image.size != (request.width, request.height):
                    raise ValidationError(
                        f"PNG is {image.width}x{image.height}, expected "
                        f"{request.width}x{request.height}"
                    )
                image.load()
        except ValidationError:
            raise
        except Exception:
            raise ValidationError("artwork is not a valid PNG") from None

    def _gif_metadata(self, data: bytes, expected_size: tuple[int, int] | None = None) -> dict:
        if len(data) > MAX_FILE_BYTES:
            raise ValidationError(f"GIF exceeds the {MAX_FILE_BYTES // 1_000_000} MB limit")
        try:
            with self.Image.open(io.BytesIO(data)) as image:
                if image.format != "GIF":
                    raise ValidationError("selected file is not a GIF")
                if expected_size is not None and image.size != expected_size:
                    raise ValidationError(
                        f"GIF is {image.width}x{image.height}, expected "
                        f"{expected_size[0]}x{expected_size[1]} for the selected panel"
                    )
                animated = bool(getattr(image, "is_animated", False))
                loop = image.info.get("loop")
                frames = 0
                duration = 0
                for frame in self.ImageSequence.Iterator(image):
                    frame.load()
                    frames += 1
                    duration += int(frame.info.get("duration", 0))
                if not frames:
                    raise ValidationError("GIF contains no frames")
                return {
                    "width": image.width,
                    "height": image.height,
                    "frames": frames,
                    "durationMs": duration,
                    "animated": animated,
                    "loop": loop,
                }
        except ValidationError:
            raise
        except Exception:
            raise ValidationError("selected file is not a valid GIF") from None

    def _validate_gif(self, request: UploadRequest) -> dict:
        return self._gif_metadata(request.image, (request.width, request.height))

    def gif_assets(self) -> list[dict]:
        root = self.control_path / "assets" / "new-year"
        if not root.is_dir():
            return []
        assets = []
        for path in sorted(root.glob("*.gif")):
            try:
                data = path.read_bytes()
                metadata = self._gif_metadata(data)
            except (OSError, ValidationError) as exc:
                raise ControllerError(f"could not read GIF asset {path.name}: {exc}") from exc
            assets.append({"name": path.name, "size": len(data), **metadata})
        return assets

    def gif_asset(self, name: str) -> bytes:
        if not isinstance(name, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*\.gif", name):
            raise ValidationError("invalid GIF asset name")
        root = (self.control_path / "assets" / "new-year").resolve()
        path = (root / name).resolve()
        if path.parent != root or not path.is_file():
            raise FileNotFoundError(name)
        try:
            data = path.read_bytes()
        except OSError as exc:
            raise ControllerError(f"could not read GIF asset {name}: {exc}") from exc
        if len(data) > MAX_FILE_BYTES:
            raise ValidationError(f"GIF exceeds the {MAX_FILE_BYTES // 1_000_000} MB limit")
        return data

    def upload(self, request: UploadRequest) -> dict:
        self._validate_png(request)
        with self._operation():
            return asyncio.run(self._upload(request))

    def upload_gif(self, request: UploadRequest) -> dict:
        metadata = self._validate_gif(request)
        with self._operation():
            result = asyncio.run(self._upload(request, gif=True))
        result.update(metadata)
        return result

    async def _upload(self, request: UploadRequest, gif: bool = False) -> dict:
        args = SimpleNamespace(
            address=[request.address] if request.transport == "ble" else None,
            wifi=[f"{request.host}:{request.port}"] if request.transport == "wifi" else None,
            fast=False,
            # Known types must be detected normally so a wrong selection is rejected.
            # A custom size is an explicit override, as in ipixel-control's --size.
            size=(request.width, request.height) if request.panel_type is None else None,
            password=request.password,
        )
        try:
            panel = self.protocol.make_panel(args)
            async with panel:
                dev_type, size = await self.protocol.identify(panel, args)
                if request.panel_type is not None and dev_type != request.panel_type:
                    raise ControllerError(
                        f"connected panel is type 0x{dev_type:02x}, not the selected "
                        f"type 0x{request.panel_type:02x}; nothing was uploaded"
                    )
                if size != (request.width, request.height):
                    raise ControllerError(
                        f"connected panel is {size[0]}x{size[1]}, but the {'GIF' if gif else 'artwork'} is "
                        f"{request.width}x{request.height}; nothing was uploaded"
                    )

                data = request.image if gif else self.load_image(io.BytesIO(request.image), size, dev_type)
                slot = self.protocol.PREVIEW_SLOT if request.mode == "preview" else request.slot
                frames = list(self.protocol.upload_frames(data, dev_type, slot, gif=gif))
                await self.protocol.upload(panel, frames)
        except ControllerError:
            raise
        except Exception as exc:
            message = str(exc) or type(exc).__name__
            raise ControllerError(f"panel operation failed: {message}") from exc

        if gif and request.mode == "preview":
            message = "GIF sent. The panel is looping it without saving."
        elif gif:
            message = f"GIF sent and saved to slot {request.slot}. The panel loops it on its own."
        elif request.mode == "preview":
            message = "Artwork sent. The panel is showing it without saving."
        else:
            message = f"Artwork sent and saved to slot {request.slot}."
        return {
            "ok": True,
            "kind": "gif" if gif else "image",
            "message": message,
            "mode": request.mode,
            "slot": slot,
            "panelType": f"0x{dev_type:02x}",
            "width": size[0],
            "height": size[1],
        }

    def scan(self, seconds: int) -> list[dict]:
        with self._operation():
            return asyncio.run(self._scan(seconds))

    async def _scan(self, seconds: int) -> list[dict]:
        try:
            from bleak import BleakScanner

            found = await BleakScanner.discover(seconds, return_adv=True)
            panels = [
                {
                    "address": device.address,
                    "name": adv.local_name or device.name or "",
                    "size": self.panel_size(adv),
                    "rssi": adv.rssi,
                }
                for device, adv in found.values()
            ]
            panels = [panel for panel in panels if "LED_BLE" in panel["name"]]
            return sorted(panels, key=lambda panel: panel["rssi"], reverse=True)
        except Exception as exc:
            message = str(exc) or type(exc).__name__
            raise ControllerError(f"Bluetooth scan failed: {message}") from exc


class EditorServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, controller: PanelController):
        self.controller = controller
        super().__init__(address, EditorHandler)


class EditorHandler(BaseHTTPRequestHandler):
    server_version = "iPixelStudio/1.0"

    def _headers(self, content_type: str, length: int) -> None:
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(length))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Frame-Options", "DENY")

    def _json(self, status: int, payload) -> None:
        data = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self._headers("application/json; charset=utf-8", len(data))
        self.end_headers()
        self.wfile.write(data)

    def _error(self, status: int, message: str) -> None:
        self._json(status, {"ok": False, "error": message})

    def _same_origin(self) -> bool:
        fetch_site = self.headers.get("Sec-Fetch-Site")
        if fetch_site and fetch_site not in ("same-origin", "none"):
            return False
        origin = self.headers.get("Origin")
        if origin:
            parsed = urlsplit(origin)
            if parsed.scheme not in ("http", "https") or parsed.netloc != self.headers.get("Host"):
                return False
        return True

    def _read_json(self) -> dict:
        if not self._same_origin():
            raise ValidationError("cross-origin panel requests are not allowed")
        content_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip()
        if content_type != "application/json":
            raise ValidationError("Content-Type must be application/json")
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            raise ValidationError("a valid Content-Length is required") from None
        if length < 0 or length > MAX_REQUEST_BYTES:
            raise ValidationError("request is too large")
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValidationError("request body is not valid JSON") from None
        if not isinstance(payload, dict):
            raise ValidationError("expected a JSON object")
        return payload

    def do_GET(self) -> None:
        path = urlsplit(self.path).path
        if path == "/api/gifs":
            try:
                self._json(200, {"ok": True, "gifs": self.server.controller.gif_assets()})
            except ControllerError as exc:
                self._error(502, str(exc))
            return
        if path == "/api/gif-asset":
            try:
                name = parse_qs(urlsplit(self.path).query).get("name", [""])[0]
                data = self.server.controller.gif_asset(name)
            except ValidationError as exc:
                self._error(400, str(exc))
            except FileNotFoundError:
                self._error(404, "GIF asset not found")
            except ControllerError as exc:
                self._error(502, str(exc))
            else:
                self.send_response(200)
                self._headers("image/gif", len(data))
                self.send_header("Content-Disposition", "inline")
                self.end_headers()
                self.wfile.write(data)
            return
        if path == "/api/health":
            self._json(200, {"ok": True, "service": "ipixel-editor"})
            return
        if path == "/api/panels":
            self._json(200, {"ok": True, "panels": self.server.controller.presets()})
            return
        if path.startswith("/api/"):
            self._error(404, "API endpoint not found")
            return
        self._static(path)

    def do_POST(self) -> None:
        path = urlsplit(self.path).path
        try:
            payload = self._read_json()
            if path == "/api/upload":
                request = parse_upload(payload, self.server.controller.sizes)
                self._json(200, self.server.controller.upload(request))
                return
            if path == "/api/upload-gif":
                request = parse_gif_upload(payload, self.server.controller.sizes)
                self._json(200, self.server.controller.upload_gif(request))
                return
            if path == "/api/scan":
                seconds = _integer(payload.get("seconds", 5), "seconds", 1, 15)
                panels = self.server.controller.scan(seconds)
                self._json(200, {"ok": True, "panels": panels})
                return
            self._error(404, "API endpoint not found")
        except ValidationError as exc:
            self._error(400, str(exc))
        except BusyError as exc:
            self._error(409, str(exc))
        except ControllerError as exc:
            self._error(502, str(exc))
        except Exception:
            self._error(500, "unexpected server error")

    def _static(self, path: str) -> None:
        routes = {
            "/": "index.html",
            "/index.html": "index.html",
            "/styles.css": "styles.css",
            "/app.js": "app.js",
            "/gif-player.js": "gif-player.js",
            "/favicon.svg": "favicon.svg",
        }
        filename = routes.get(path)
        if filename is None:
            self._error(404, "not found")
            return
        data = (STATIC / filename).read_bytes()
        content_type = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in ("application/javascript", "image/svg+xml"):
            content_type += "; charset=utf-8"
        self.send_response(200)
        self._headers(content_type, len(data))
        self.end_headers()
        self.wfile.write(data)


def main() -> int:
    parser = argparse.ArgumentParser(description="Draw and preview artwork for an iPixels LED panel")
    parser.add_argument("--host", default="127.0.0.1", help="listen address (default: localhost only)")
    parser.add_argument("--port", type=int, default=8765, help="listen port (default: 8765)")
    parser.add_argument(
        "--control-path",
        type=Path,
        default=Path(__file__).resolve().parent.parent / "ipixel-control",
        help="path to the ipixel-control checkout",
    )
    parser.add_argument("--open", action="store_true", help="open the studio in the default browser")
    args = parser.parse_args()

    try:
        controller = PanelController(args.control_path)
        server = EditorServer((args.host, args.port), controller)
    except (ControllerError, OSError) as exc:
        parser.exit(2, f"error: {exc}\n")

    host = "localhost" if args.host == "127.0.0.1" else args.host
    url = f"http://{host}:{server.server_port}/"
    print(f"iPixel Studio running at {url}")
    print(f"Using panel protocol from {controller.control_path}")
    if args.host not in ("127.0.0.1", "localhost", "::1"):
        print("warning: listening on a non-loopback address exposes panel control to the network")
    if args.open:
        threading.Timer(0.4, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping iPixel Studio")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
