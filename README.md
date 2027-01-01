# iPixel Studio

A local web editor for iPixels LED matrices. Draw on one panel or a rectangular
wall, assign and play GIFs across the wall, export artwork, or explicitly upload images and GIFs
through the existing `ipixel-control` protocol implementation.

## Origin and hardware

This project was inspired and started at the [40th Chaos Communication Congress (40C3)](https://events.ccc.de/congress/2026/).
The compatible 64×16 panel hardware can be bought at **Action**: [Briloner LED-Zeichentablet,
article 3226274, 96×369×13 mm](https://www.action.com/de-de/p/3226274/briloner-led-zeichentablet/).
Availability and product names vary by country and stock.

For optional technical background, see the [LED panel hardware knowledge base](docs/hardware.md).

**Reference and credit:** [hopfenspace/ipixel-control](https://github.com/hopfenspace/ipixel-control)
is the original iPixel Control project and protocol reference.

## Screenshots and animation

### GIF wall editor

![iPixel Studio editor with a vertical three-panel wall and top, center, and bottom New Year GIF assignments](docs/ipixel-studio.gif-wall.png)

### Synchronized New Year playback

![Screen recording of the New Year animation running inside iPixel Studio](docs/ipixel-studio.new-year-playing.gif)

Recorded from the running **web interface**: **2027** appears, holds, and disappears during the shared
**Start all GIFs** preview. No physical panel is contacted. [Open the full-resolution static
screenshot](docs/ipixel-studio.new-year-playing.png).

## Powered by Mistral Vibe

**The whole app was powered by Mistral Vibe** — from design and implementation through testing and
documentation.

## New Year demo

The complete New Year animation is bundled in `assets/new-year/`. For a vertical three-panel wall,
click **Bottom +** twice to create a 1×3 layout, then assign the renamed panel tiles as follows:

| Web panel | Physical position | Bundled GIF |
|---|---|---|
| P1 | Top | `2027-top.gif` |
| P2 | Center | `2027-center.gif` |
| P3 | Bottom | `2027-bottom.gif` |

Close each preview dialog after assigning it, then click **Start all GIFs** for synchronized local
playback. No physical panel is contacted. `2027.gif` is the combined 64×48 vertical master, and
`2027-wall.gif` is the 192×16 horizontal master. The panel-tile animation bytes are unchanged; only
their bundled filenames use vertical position names.

## Features

- 64×16 / type `0x83` selected by default; all profiles from `ipixels/panel.py` are loaded
  dynamically (35 profiles in the current control checkout).
- Rectangular walls of up to **16 identical panels**, with at most 8 columns and 8 rows and a
  1,000,000-LED safety cap.
- Add or remove columns and rows on the **left, right, top, or bottom**. Layout changes are undoable.
- One continuous drawing canvas with physical bezels and panel numbers. Bezels and numbers are
  preview aids only; they are not included in exported images or uploads.
- Pencil, eraser, line, rectangle, and flood-fill tools with interpolated pointer strokes, including
  lines that cross panel boundaries.
- 50-step undo/redo history, clear, and undoable resizing. Adding left or above shifts existing
  artwork, connections, and GIF assignments with their physical panels; new panels start black.
  GIF loads and removals have their own undo steps and are blocked during active playback.
- Color picker, presets, adjustable preview brightness, and an LED-grid toggle.
- Distraction-free preview mode. Brightness and grid settings affect only the simulation.
- Master RGB PNG export at the full wall resolution; black pixels are opaque and represent off LEDs.
- A GIF wall editor with canvas panel selection and one persistent assignment per panel. Closing a
  GIF dialog keeps its assignment; the panel list supports revisiting, replacing, or removing it.
- Bundled New Year GIF demo picker plus a native file opener (up to 12 MB), with local animated
  previews, native-aspect posters, and frame/dimension metadata. No physical panel or connection is used.
- Global **Start all GIFs** / **Start GIFs** actions reset every assignment to frame zero and drive
  playback from one shared clock. Stop, Back to editor, or Escape preserves every assignment.
- A separate, explicit **Upload to panel…** action for physical GIF targeting with the same saved
  Bluetooth/WiFi connections used by the drawing dialog.
- Original-byte GIF uploads with full frame validation and no palette or timing re-encoding.
- Independent Bluetooth address/UUID or WiFi host/port for every panel, with Bluetooth scan assignment.
- **Show without saving** through preview slot 101 on every panel, or save the tiles to the same
  chosen slot on every panel. The editor never calls the control repo's erase-all operation.
- Responsive mouse, touch, and keyboard input. Artwork stays in the browser until you export or send
  it; there is no account, cloud service, or automatic upload.

## Run

The default setup expects this project and `ipixel-control` to be siblings:

```text
~/git/ipixel-editor/
~/git/ipixel-control/
```

If the control checkout already has its documented `.venv`, just run:

```sh
./run.sh
```

Then open <http://localhost:8765/>. The launcher uses `ipixel-editor/.venv` first, then
`ipixel-control/.venv`, then `python3` from `PATH`.

To create an independent environment instead:

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
./run.sh --open
```

For a different checkout location or port:

```sh
./run.sh --control-path /path/to/ipixel-control --port 9000
# Or: IPIXEL_CONTROL_PATH=/path/to/ipixel-control ./run.sh
```

Bluetooth requires the same OS permissions and BlueZ setup as `ipixel-control`. Disconnect the
vendor phone app before connecting. For WiFi, join the panel network first; the default endpoint is
`192.168.4.1:80`. Every wall panel needs a unique address or host/port combination.

## Draw and send

1. Choose the panel profile shared by every panel in the wall.
2. Use **Wall layout** to add or remove panels:
   - Three 64×16 panels side by side: click **Right +** twice for a 3×1 wall, 192×16 total.
   - Three 64×16 panels stacked: click **Bottom +** twice for a 1×3 wall, 64×48 total.
   - **Left +** and **Top +** insert blank panels before the existing artwork. The minus buttons
     remove the corresponding outer column or row and crop its artwork.
3. Draw across the whole canvas. Panel numbers run **left to right, top to bottom**: P1 is top-left,
   followed by the rest of row 1, then row 2, and so on. The status bar includes the hovered panel.
4. Use **Preview** for a clean view or **Export PNG** for the combined master image. Neither contacts
   a panel. Export filenames include the wall layout and total resolution.
5. Click **Send to wall**. In the connection map, select each numbered panel and assign its unique
   Bluetooth address or WiFi host/port. **Scan** assigns a discovered Bluetooth panel to the currently
   selected number. Connections move with their panels when the layout changes.
6. Review the destination:
   - **Show without saving** uses slot 101 on every panel and leaves saved slots untouched.
   - **Save to a slot** writes every tile to the same slot (1–255, except reserved slot 101) on its
     respective panel. Nothing else is erased.
7. Confirm the send. The browser slices the master into native panel-sized PNGs and uploads them
   **sequentially in panel-number order**, reusing the existing single-panel API and protocol code.

Every known panel profile is checked against the detected type and dimensions before that panel's
tile is uploaded. A custom size deliberately uses `ipixel-control`'s `--size` override, so confirm
that it matches every panel yourself. Walls assume identical panel sizes and native orientation;
per-panel rotation and mixed panel models are not currently supported.

### Partial failures

A wall upload is not atomic. If panel 3 fails after panels 1 and 2 acknowledged their tiles, those
first two panels remain updated. The dialog reports the failed panel and the number of earlier
confirmed updates. Retrying resends the complete wall. Missing, invalid, and duplicate connections
are rejected in the browser before the first request to reduce avoidable partial updates.

### Keyboard shortcuts

| Key | Action |
|---|---|
| `B`, `E`, `L`, `R`, `G` | Pencil, eraser, line, rectangle, fill |
| `Ctrl/Cmd+Z` | Undo |
| `Ctrl/Cmd+Shift+Z` or `Ctrl/Cmd+Y` | Redo |
| `Escape` | Stop preview and return to the editor, or leave canvas panel-selection mode |

Shortcuts are ignored while typing in form fields.

## Build and play a GIF wall

1. Create the wall in **Wall layout**, then go to **GIF wall** in the editor.
2. Click **Select on canvas** and click a panel, or choose a panel directly in the assignment list.
   Canvas selection pauses drawing so clicks choose panels instead of modifying artwork. Choose
   **Done selecting**, press Escape, or pick a drawing tool to resume drawing.
3. Click **Load GIF for P…** or choose a **New Year assets** file for the selected panel. Assets are
   bundled in `assets/new-year`; native files can be up to 12 MB. The dialog plays the GIF locally.
   Click **Done** to close it—the assignment is kept.
4. Select the next panel and repeat. The assignment list shows every panel and its filename. Use it
   to revisit an assignment, preview or replace its file, or choose **Remove**. Assignments move
   with their panels when rows or columns are inserted or removed. Loads and removals have separate
   lightweight undo/redo steps that do not restore stale artwork or connections. Pending loads are
   canceled if the panel, layout, preview mode, or an upload dialog changes. **Clear undo history**
   clears every undo/redo entry and releases older decoded players while keeping current assignments,
   artwork, and connections.
5. Click **Start all GIFs** in the GIF wall section or **Start GIFs** in the header. Global preview
   resets every assigned player to frame zero and uses one elapsed-time clock for the whole wall.
   Each GIF follows its own frame delays and loops until you click **Stop**, **Back to editor**, or
   press Escape. Unassigned panels continue to show their artwork. Returning to the editor keeps all
   assignments.

Multi-panel shared Start requires `ImageDecoder` (current Chrome or Edge) for exact frame seeking.
Without it, the app explains the limitation instead of running independent native GIF clocks and
calling them synchronized; individual GIF preview remains available. Local previews aspect-fit each
GIF inside its assigned panel without cropping or changing its aspect ratio. Wall-sized masters such
as `2027.gif` (64×48) and `2027-wall.gif` (192×16) can therefore be assigned and previewed even on a
wall of 64×16 panels.

Local preview has safety limits of **4,000,000 pixels per frame**, **10,000 frames**, and a
**16,000,000-pixel budget across retained wall/undo players**. These limits prevent highly compressed
files from exhausting renderer memory; **Clear undo history** releases older players when the budget
is reached. They do not change the physical-upload protocol or its native-panel dimension checks.

The header's **Preview** action remains a separate artwork-only preview. Neither it nor global GIF
playback contacts a physical panel.

### Upload a GIF to a physical panel

1. Select a panel with a GIF assignment and click **Upload…** beside its current file, or click
   **Upload to panel…** in its preview dialog. The separate **Upload GIF to panel** dialog opens with
   that panel as the default physical target.
2. Choose the physical target and its Bluetooth/WiFi connection. These connections are shared with
   the drawing upload dialog, and **Scan** assigns a result to the current physical target.
3. Check the destination and confirm with **Display on P…**:
   - **Show without saving** physically sends the GIF using preview slot 101. This is an upload, not
     local editor or global preview mode.
   - **Save to a slot** physically sends and stores the animation in the chosen slot (1–255, except
     101).

Physical upload is stricter than local preview: the GIF's dimensions must exactly match the selected
individual panel. For the vertical demo on 64×16 panels, upload `2027-top.gif` to P1 (top),
`2027-center.gif` to P2 (center), and `2027-bottom.gif` to P3 (bottom). Wall-sized masters are
rejected for an individual-panel target. The editor does **not** slice a master animation across
physical panels. Load the appropriate pre-sliced tile onto each panel separately.

Before connecting for an upload, the server decodes and validates every frame. It then sends the
**original GIF bytes** with the protocol's GIF command (`03 00`), preserving palette and frame timing.
The success message includes the detected frame count and duration, and the physical panel loops the
animation on its own. Global **Start GIFs** does not start or synchronize physical panels.

## Privacy and release hygiene

- The app has no accounts, analytics, telemetry, or cloud service. Artwork and GIF assignments stay
  in browser memory until you export them or explicitly upload them.
- The New Year demo is bundled in `assets/new-year` and served locally, not downloaded from a
  third party. Bluetooth addresses, passwords, and discovered-panel responses in the tests are
  synthetic placeholders; no real panel data or credentials are bundled.
- Local environments, `.env` files, logs, caches, dependencies, and browser-test artifacts are
  gitignored. Do not commit local panel addresses, passwords, or other private configuration.

## Safety and scope

- The server listens on `127.0.0.1` by default. It has no authentication or TLS; do not expose it
  to an untrusted network. `--host` can change the bind address and prints a warning for
  non-loopback addresses.
- API mutations require JSON and reject cross-origin browser requests. Hardware operations are
  serialized so scans and individual tile uploads cannot run simultaneously.
- A panel password, when needed, is applied to every panel for that request and is not persisted.
- Drawing and wall tiling handle still images. Global GIF Start is local only. Physical GIF upload
  targets **one panel per file**; master animation slicing and synchronized physical multi-panel
  startup are not implemented.
- Sending artwork changes what the physical panels display. Test with **Show without saving** first.
  No physical-panel test is performed by the automated suites.

## Tests

Using the control checkout's virtualenv:

```sh
../ipixel-control/.venv/bin/python -m unittest discover -s tests -v
```

The 37 server tests cover request validation, exact PNG/GIF checks, static/API/asset serving,
cross-origin rejection, operation locking, preview/saved slot selection, GIF command selection and
byte preservation, wrong-panel aborts, and asset path containment. Hardware is replaced with a fake
panel; no BLE or WiFi device is contacted.

Optional Chromium suites cover the original single-panel workflow, directional wall editing,
cross-bezel drawing, per-tile resizing, exact tile colors, connection movement, duplicate rejection,
partial failures, saved slots, the bundled vertical New Year demo mapping, real New Year GIF loading,
local-only animated preview with no hardware requests, native master-GIF aspect ratios, per-panel
assignments, canvas panel selection, assignment movement, shared-frame global Start/Stop, out-of-order
file and asset-fetch cancellation, upload-dialog race protection, connection-preserving undo/redo,
history cleanup, picker recovery, decoded-size limits, unsupported-browser handling, the separate
explicit physical upload flow, target selection, dimension mismatch rejection, exact GIF upload bytes,
and responsive layouts.
Node.js is needed **only for these tests**, not to run the editor:

```sh
npm install
npx playwright install chromium
source ../ipixel-control/.venv/bin/activate  # or activate ipixel-editor/.venv
npm run test:browser
```

The suites mock panel uploads and write screenshots to `/tmp/ipixel-editor-*.png`. They can also be
run individually with `npm run test:browser:single`, `test:browser:wall`, `test:browser:gif`,
`test:browser:gif:wall`, `test:browser:demo`, or `test:browser:responsive`. Set `IPIXEL_TEST_PORT`
(for example, `IPIXEL_TEST_PORT=8766`) if port 8765 is already running an editor instance.

JavaScript syntax can be checked separately:

```sh
node --check static/app.js
node --check static/gif-player.js
```

## License

Released under the **MIT License**; see [LICENSE](LICENSE). Use, copying, modification, redistribution,
sublicensing, and commercial use are permitted with the copyright and license notice preserved.

## Project layout

```text
LICENSE                 MIT License
assets/new-year/        Bundled vertical/horizontal New Year demo GIFs
docs/                   README media and optional hardware documentation
server.py               Standard-library HTTP server and ipixel-control bridge
static/index.html       Editor, wall controls, artwork and GIF dialogs
static/styles.css       Responsive LED-studio styling
static/gif-player.js    GIF timing parser, frame decoder, posters, and shared-clock player
static/app.js           Wall renderer, drawing engine, GIF assignments, preview, and API client
static/favicon.svg      App icon
run.sh                  Virtualenv-aware launcher
tests/test_server.py    Server and protocol-bridge tests
tests/browser-*.cjs     Optional Playwright regression suites
tests/run_browser.py    Temporary-server browser test runner
package.json            Optional development-only browser test tooling
```

Panel discovery, image conversion, framing, CRC, blocking, acknowledgments, and connection handling
are delegated to the sibling `ipixel-control` checkout rather than reimplemented here.
