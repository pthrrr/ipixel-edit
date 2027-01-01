from __future__ import annotations

import base64
from contextlib import closing
import http.client
import io
import json
from pathlib import Path
import sys
import threading
import unittest
from unittest.mock import patch

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CONTROL = ROOT.parent / "ipixel-control"
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


def png_data_url(width=64, height=16, color=(199, 244, 100)):
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), color).save(buffer, "PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def gif_data_url(width=64, height=16, frames=2):
    images = [
        Image.new("RGB", (width, height), (index * 80, 40, 200 - index * 80))
        for index in range(frames)
    ]
    buffer = io.BytesIO()
    images[0].save(
        buffer,
        "GIF",
        save_all=True,
        append_images=images[1:],
        duration=[100] * frames,
        loop=0,
    )
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/gif;base64,{encoded}"


def upload_payload(**changes):
    payload = {
        "image": png_data_url(),
        "width": 64,
        "height": 16,
        "panelType": 0x83,
        "transport": "ble",
        "address": "AA:BB:CC:DD:EE:FF",
        "host": "192.168.4.1",
        "port": 80,
        "password": "",
        "mode": "preview",
        "slot": None,
    }
    payload.update(changes)
    return payload


def gif_payload(**changes):
    payload = upload_payload()
    payload.pop("image")
    payload["gif"] = gif_data_url()
    payload.update(changes)
    return payload


class ParseUploadTests(unittest.TestCase):
    def setUp(self):
        self.sizes = {0x83: (64, 16), 0x82: (32, 16)}

    def test_valid_preview_request(self):
        request = server.parse_upload(upload_payload(), self.sizes)
        self.assertEqual(request.mode, "preview")
        self.assertIsNone(request.slot)
        self.assertEqual(request.address, "AA:BB:CC:DD:EE:FF")
        self.assertEqual(request.panel_type, 0x83)
        self.assertTrue(request.image.startswith(b"\x89PNG"))

    def test_valid_saved_wifi_request(self):
        request = server.parse_upload(
            upload_payload(
                transport="wifi",
                address="",
                host="panel.local",
                port=8080,
                password="123456",
                mode="save",
                slot=7,
            ),
            self.sizes,
        )
        self.assertEqual(request.host, "panel.local")
        self.assertEqual(request.port, 8080)
        self.assertEqual(request.password, "123456")
        self.assertEqual(request.slot, 7)
        self.assertIsNone(request.address)

    def test_custom_size_allows_unknown_profile(self):
        request = server.parse_upload(
            upload_payload(panelType=None, width=16, height=64, image=png_data_url(16, 64)),
            self.sizes,
        )
        self.assertIsNone(request.panel_type)
        self.assertEqual((request.width, request.height), (16, 64))

    def test_rejects_type_dimension_mismatch(self):
        with self.assertRaisesRegex(server.ValidationError, "do not match"):
            server.parse_upload(upload_payload(width=32, image=png_data_url(32, 16)), self.sizes)

    def test_rejects_unknown_type(self):
        with self.assertRaisesRegex(server.ValidationError, "unknown panel type"):
            server.parse_upload(upload_payload(panelType=0xFF), self.sizes)

    def test_rejects_reserved_preview_slot_for_saving(self):
        with self.assertRaisesRegex(server.ValidationError, "reserved"):
            server.parse_upload(upload_payload(mode="save", slot=101), self.sizes)

    def test_rejects_invalid_password(self):
        for password in ("123", "12345", "abcdef", 1234, 0, False, [], {}):
            with self.subTest(password=password), self.assertRaises(server.ValidationError):
                server.parse_upload(upload_payload(password=password), self.sizes)

    def test_rejects_invalid_bluetooth_address(self):
        for address in ("", "AA:BB:CC:DD:EE", "not-an-address", "AA-BB-CC-DD-EE-FF"):
            with self.subTest(address=address), self.assertRaises(server.ValidationError):
                server.parse_upload(upload_payload(address=address), self.sizes)

    def test_accepts_bluetooth_device_uuid(self):
        address = "123e4567-e89b-42d3-a456-426614174000"
        request = server.parse_upload(upload_payload(address=address), self.sizes)
        self.assertEqual(request.address, address)

    def test_rejects_invalid_wifi_host_and_port(self):
        with self.assertRaises(server.ValidationError):
            server.parse_upload(upload_payload(transport="wifi", host="http://192.168.4.1"), self.sizes)
        with self.assertRaises(server.ValidationError):
            server.parse_upload(upload_payload(transport="wifi", port=70000), self.sizes)

    def test_rejects_invalid_png_data_url(self):
        for image in ("", "data:image/jpeg;base64,AAAA", "data:image/png;base64,%%%"):
            with self.subTest(image=image), self.assertRaises(server.ValidationError):
                server.parse_upload(upload_payload(image=image), self.sizes)

    def test_rejects_excessive_panel_area(self):
        with self.assertRaisesRegex(server.ValidationError, "area"):
            server.parse_upload(
                upload_payload(panelType=None, width=640, height=65, image=png_data_url(1, 1)),
                self.sizes,
            )

    def test_valid_gif_request(self):
        request = server.parse_gif_upload(gif_payload(), self.sizes)
        self.assertEqual(request.mode, "preview")
        self.assertTrue(request.image.startswith((b"GIF87a", b"GIF89a")))
        self.assertEqual((request.width, request.height), (64, 16))

    def test_rejects_invalid_gif_data_url(self):
        for gif in ("", "data:image/png;base64,AAAA", "data:image/gif;base64,%%%"):
            with self.subTest(gif=gif), self.assertRaises(server.ValidationError):
                server.parse_gif_upload(gif_payload(gif=gif), self.sizes)


class FakePanel:
    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None


class FakeProtocol:
    PREVIEW_SLOT = 101

    def __init__(self, dev_type=0x83, size=(64, 16)):
        self.dev_type = dev_type
        self.size = size
        self.panel = FakePanel()
        self.args = None
        self.slot = None
        self.frames = None
        self.data = None
        self.gif = None
        self.make_calls = 0

    def make_panel(self, args):
        self.make_calls += 1
        self.args = args
        return self.panel

    async def identify(self, panel, args):
        return self.dev_type, args.size or self.size

    def upload_frames(self, data, dev_type, slot, gif=False):
        self.data = data
        self.slot = slot
        self.gif = gif
        yield b"first"
        yield b"second"

    async def upload(self, panel, frames):
        self.frames = frames


class PanelControllerTests(unittest.TestCase):
    def setUp(self):
        self.controller = server.PanelController(CONTROL)
        self.protocol = FakeProtocol()
        self.controller.protocol = self.protocol

    def test_preview_upload_uses_slot_101_and_control_protocol(self):
        request = server.parse_upload(upload_payload(), self.controller.sizes)
        result = self.controller.upload(request)
        self.assertTrue(result["ok"])
        self.assertEqual(self.protocol.slot, 101)
        self.assertEqual(self.protocol.frames, [b"first", b"second"])
        self.assertEqual(self.protocol.args.address, ["AA:BB:CC:DD:EE:FF"])
        self.assertIsNone(self.protocol.args.size)
        self.assertTrue(self.protocol.data.startswith(b"\x89PNG"))
        self.assertIn("without saving", result["message"])

    def test_saved_upload_uses_requested_slot(self):
        request = server.parse_upload(upload_payload(mode="save", slot=9), self.controller.sizes)
        result = self.controller.upload(request)
        self.assertEqual(self.protocol.slot, 9)
        self.assertEqual(result["slot"], 9)
        self.assertIn("slot 9", result["message"])

    def test_custom_size_is_passed_as_explicit_override(self):
        request = server.parse_upload(
            upload_payload(panelType=None, width=16, height=64, image=png_data_url(16, 64)),
            self.controller.sizes,
        )
        self.protocol.dev_type = 0x99
        self.controller.upload(request)
        self.assertEqual(self.protocol.args.size, (16, 64))
        self.assertEqual(self.protocol.slot, 101)

    def test_wrong_panel_type_stops_before_upload(self):
        self.protocol.dev_type = 0x82
        self.protocol.size = (32, 16)
        request = server.parse_upload(upload_payload(), self.controller.sizes)
        with self.assertRaisesRegex(server.ControllerError, "nothing was uploaded"):
            self.controller.upload(request)
        self.assertIsNone(self.protocol.frames)

    def test_wrong_panel_size_stops_before_upload(self):
        self.protocol.size = (32, 16)
        request = server.parse_upload(upload_payload(), self.controller.sizes)
        with self.assertRaisesRegex(server.ControllerError, "nothing was uploaded"):
            self.controller.upload(request)
        self.assertIsNone(self.protocol.frames)

    def test_invalid_png_never_opens_a_connection(self):
        payload = upload_payload(image=png_data_url(32, 16))
        # Bypass the matching data URL check only to exercise controller validation.
        payload["width"] = 64
        payload["height"] = 16
        payload["panelType"] = None
        request = server.parse_upload(payload, self.controller.sizes)
        with self.assertRaisesRegex(server.ValidationError, "expected 64x16"):
            self.controller.upload(request)
        self.assertEqual(self.protocol.make_calls, 0)

    def test_gif_upload_preserves_bytes_and_uses_gif_protocol(self):
        request = server.parse_gif_upload(gif_payload(), self.controller.sizes)
        original = request.image
        result = self.controller.upload_gif(request)
        self.assertEqual(self.protocol.data, original)
        self.assertTrue(self.protocol.gif)
        self.assertEqual(self.protocol.slot, 101)
        self.assertEqual(result["kind"], "gif")
        self.assertEqual(result["frames"], 2)
        self.assertEqual(result["durationMs"], 200)
        self.assertIn("looping", result["message"])

    def test_saved_gif_uses_requested_slot(self):
        request = server.parse_gif_upload(gif_payload(mode="save", slot=9), self.controller.sizes)
        result = self.controller.upload_gif(request)
        self.assertTrue(self.protocol.gif)
        self.assertEqual(self.protocol.slot, 9)
        self.assertIn("loops it on its own", result["message"])

    def test_gif_dimension_mismatch_never_opens_a_connection(self):
        request = server.parse_gif_upload(
            gif_payload(gif=gif_data_url(32, 16)), self.controller.sizes
        )
        with self.assertRaisesRegex(server.ValidationError, "expected 64x16"):
            self.controller.upload_gif(request)
        self.assertEqual(self.protocol.make_calls, 0)

    def test_non_gif_data_never_opens_a_connection(self):
        encoded = base64.b64encode(b"not a gif").decode("ascii")
        request = server.parse_gif_upload(
            gif_payload(gif=f"data:image/gif;base64,{encoded}"), self.controller.sizes
        )
        with self.assertRaisesRegex(server.ValidationError, "not a valid GIF"):
            self.controller.upload_gif(request)
        self.assertEqual(self.protocol.make_calls, 0)

    def test_new_year_assets_and_path_containment(self):
        root = ROOT / "assets" / "new-year"
        self.assertTrue(root.is_dir())
        assets = self.controller.gif_assets()
        by_name = {asset["name"]: asset for asset in assets}
        self.assertEqual(set(by_name), {
            "2027-top.gif", "2027-center.gif", "2027-bottom.gif", "2027.gif", "2027-wall.gif",
        })
        self.assertIn("2027-top.gif", by_name)
        tile = by_name["2027-top.gif"]
        self.assertEqual((tile["width"], tile["height"]), (64, 16))
        self.assertGreater(tile["frames"], 1)
        self.assertGreater(tile["durationMs"], 0)
        self.assertTrue(self.controller.gif_asset("2027-top.gif").startswith((b"GIF87a", b"GIF89a")))
        with self.assertRaises(server.ValidationError):
            self.controller.gif_asset("../PROTOCOL.md")
        with self.assertRaises(FileNotFoundError):
            self.controller.gif_asset("missing.gif")

    def test_concurrent_hardware_operation_is_rejected(self):
        request = server.parse_upload(upload_payload(), self.controller.sizes)
        self.assertTrue(self.controller._hardware_lock.acquire(blocking=False))
        try:
            with self.assertRaises(server.BusyError):
                self.controller.upload(request)
        finally:
            self.controller._hardware_lock.release()
        self.assertEqual(self.protocol.make_calls, 0)


class FakeHttpController:
    def __init__(self):
        self.sizes = {0x83: (64, 16)}
        self.uploads = []
        self.gif_uploads = []
        self.upload_error = None

    def presets(self):
        return [{"type": 0x83, "typeLabel": "0x83", "width": 64, "height": 16}]

    def upload(self, request):
        if self.upload_error:
            raise self.upload_error
        self.uploads.append(request)
        return {"ok": True, "message": "sent", "mode": request.mode, "slot": 101}

    def upload_gif(self, request):
        self.gif_uploads.append(request)
        return {
            "ok": True,
            "kind": "gif",
            "message": "GIF sent",
            "mode": request.mode,
            "slot": 101,
            "frames": 2,
            "durationMs": 200,
        }

    def gif_assets(self):
        return [{
            "name": "2027-top.gif",
            "size": 123,
            "width": 64,
            "height": 16,
            "frames": 840,
            "durationMs": 84000,
            "animated": True,
            "loop": 0,
        }]

    def gif_asset(self, name):
        if name == "missing.gif":
            raise FileNotFoundError(name)
        if name != "2027-top.gif":
            raise server.ValidationError("invalid GIF asset name")
        return b"GIF89a-test"

    def scan(self, seconds):
        return [{"address": "AA:BB:CC:DD:EE:FF", "name": "LED_BLE_Test", "size": "64x16", "rssi": -40}]


class HttpTests(unittest.TestCase):
    def setUp(self):
        self.controller = FakeHttpController()
        self.httpd = server.EditorServer(("127.0.0.1", 0), self.controller)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.log_patch = patch.object(server.EditorHandler, "log_message", lambda *args: None)
        self.log_patch.start()
        self.thread.start()
        self.port = self.httpd.server_port

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=2)
        self.log_patch.stop()

    def request(self, method, path, payload=None, headers=None):
        body = None if payload is None else json.dumps(payload)
        request_headers = dict(headers or {})
        if body is not None:
            request_headers.setdefault("Content-Type", "application/json")
        with closing(http.client.HTTPConnection("127.0.0.1", self.port, timeout=3)) as connection:
            connection.request(method, path, body=body, headers=request_headers)
            response = connection.getresponse()
            data = response.read()
            return response.status, response.getheader("Content-Type"), data

    def test_serves_editor_and_static_assets(self):
        status, content_type, body = self.request("GET", "/")
        self.assertEqual(status, 200)
        self.assertTrue(content_type.startswith("text/html"))
        self.assertIn(b"iPixel Studio", body)
        status, _, body = self.request("GET", "/app.js")
        self.assertEqual(status, 200)
        self.assertIn(b"prepareArtworkCanvas", body)
        status, content_type, body = self.request("GET", "/gif-player.js")
        self.assertEqual(status, 200)
        self.assertTrue(content_type.startswith("text/javascript") or content_type.startswith("application/javascript"))
        self.assertIn(b"GifFramePlayer", body)

    def test_static_router_does_not_allow_traversal(self):
        status, _, _ = self.request("GET", "/../server.py")
        self.assertEqual(status, 404)

    def test_health_and_panel_profiles(self):
        status, _, body = self.request("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(body)["ok"])
        status, _, body = self.request("GET", "/api/panels")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["panels"][0]["width"], 64)

    def test_upload_endpoint(self):
        status, _, body = self.request("POST", "/api/upload", upload_payload())
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(body)["ok"])
        self.assertEqual(len(self.controller.uploads), 1)
        self.assertEqual(self.controller.uploads[0].slot, None)

    def test_gif_upload_endpoint(self):
        status, _, body = self.request("POST", "/api/upload-gif", gif_payload())
        self.assertEqual(status, 200)
        payload = json.loads(body)
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["kind"], "gif")
        self.assertEqual(payload["frames"], 2)
        self.assertEqual(len(self.controller.gif_uploads), 1)

    def test_gif_asset_list_and_download(self):
        status, _, body = self.request("GET", "/api/gifs")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["gifs"][0]["name"], "2027-top.gif")
        status, content_type, body = self.request("GET", "/api/gif-asset?name=2027-top.gif")
        self.assertEqual(status, 200)
        self.assertEqual(content_type, "image/gif")
        self.assertTrue(body.startswith(b"GIF89a"))

    def test_gif_asset_rejects_missing_and_invalid_names(self):
        status, _, _ = self.request("GET", "/api/gif-asset?name=missing.gif")
        self.assertEqual(status, 404)
        status, _, _ = self.request("GET", "/api/gif-asset?name=../server.py")
        self.assertEqual(status, 400)

    def test_scan_endpoint(self):
        status, _, body = self.request("POST", "/api/scan", {"seconds": 1})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["panels"][0]["size"], "64x16")

    def test_rejects_wrong_content_type(self):
        status, _, body = self.request(
            "POST", "/api/upload", upload_payload(), {"Content-Type": "text/plain"}
        )
        self.assertEqual(status, 400)
        self.assertIn("application/json", json.loads(body)["error"])

    def test_rejects_cross_origin_hardware_request(self):
        status, _, body = self.request(
            "POST", "/api/upload", upload_payload(), {"Origin": "https://example.com"}
        )
        self.assertEqual(status, 400)
        self.assertIn("cross-origin", json.loads(body)["error"])
        self.assertEqual(self.controller.uploads, [])

    def test_maps_busy_and_panel_errors(self):
        self.controller.upload_error = server.BusyError("busy")
        status, _, _ = self.request("POST", "/api/upload", upload_payload())
        self.assertEqual(status, 409)
        self.controller.upload_error = server.ControllerError("panel unavailable")
        status, _, body = self.request("POST", "/api/upload", upload_payload())
        self.assertEqual(status, 502)
        self.assertIn("panel unavailable", json.loads(body)["error"])


if __name__ == "__main__":
    unittest.main()
