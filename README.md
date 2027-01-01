# iPixel Studio

A local web editor for iPixels LED matrices. Draw on one panel or a rectangular
wall, assign and play GIFs across the wall, export artwork, or explicitly upload images and GIFs
through the existing `ipixel-control` protocol implementation.

## Origin and hardware

This project was inspired and started at the [40th Chaos Communication Congress (40C3)](https://events.ccc.de/congress/2026/).
The compatible 64×16 panel hardware can be bought at **Action**: [Briloner LED-Zeichentablet,
article 3226274, 96×369×13 mm](https://www.action.com/de-de/p/3226274/briloner-led-zeichentablet/).
Availability and product names vary by country and stock.

**Reference and credit:** [hopfenspace/ipixel-control](https://github.com/hopfenspace/ipixel-control)
is the original iPixel Control project and protocol reference.

## LED panel hardware knowledge base

This section consolidates local protocol/inspection notes and public project reports about the
Action/Briloner 64×16 panel and related iPixel Color hardware. **No new measurements were taken for
this writeup.** Retailer documentation, direct test reports, static app/protocol analysis, and
community reports are distinguished below. “Tested” means that a cited source reports a real-panel
test; it does not mean the test was rerun here. Community-reported parts and remaining uncertainties
are labelled explicitly.

### Identification and vendor

- **Retail product:** Action **Briloner LED-Zeichentablet**, article **3226274**, listed as
  **96×369×13 mm**. The [official Action page](https://www.action.com/de-de/p/3226274/briloner-led-zeichentablet/)
  is the hardware reference used above.
- **Reported display:** direct reports for the tested article-3226274 panels describe **64×16 =
  1,024 RGB pixels**, device type **131 (`0x83`)**, and internal LED type **3**. One uncompressed
  RGB888 frame therefore contains **3,072 bytes** of pixel data; this geometry is not universal to
  every iPixel product ([tested configuration](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md)).
- **Model identification:** **CID `0007` / PID `04`**, combined product ID **`000704`**. One vendor-app
  report identifies this variant as **“Funscreen – ACT1033”**. Reports for article 3226274 and the
  Briloner panel match these identifiers and the 64×16 geometry ([issue #2](https://github.com/sphings79/ha-ble-led-pixel-display/issues/2),
  [Briloner issue #6](https://github.com/sphings79/ha-ble-led-pixel-display/issues/6)). Another report
  uses the name **ACT1030** with the same product ID, so the app name and product ID are not unique
  marketed-SKU identifiers ([issue #5](https://github.com/sphings79/ha-ble-led-pixel-display/issues/5)).
- **Firmware identity:** the hardware-info reply **`08 00 05 80 0e 02 07 04`** decodes as **MCU 14.02**
  and a second version **7.04**. Local code labels the second value “WiFi”, while the reference issue
  and Briloner report label it “Bluetooth”; another ACT1033 analysis says its meaning is unconfirmed.
  It is therefore best treated as the **radio/second firmware version**, not proof of a particular
  transport ([captured reply and parser](https://github.com/lucagoc/pypixelcolor/blob/main/tests/test_device_info.py)).
- **Brand and OEM:** packaging reports **B.K. Light BV**, and the panel uses the **iPixel Color**
  Android app (`com.wifiled.ipixels`). A community project identifies **Shenzhen Heaton Technology
  Co., Ltd.** as a common white-label manufacturer and app publisher, but independent confirmation
  was not found; do not generalize that claim to every panel. Retail names such as Action, Briloner,
  and B.K. Light do not reliably identify the electronics ([brand overview](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/README.md)).
- **Real-panel evidence:** the [original project’s issue #1](https://github.com/hopfenspace/ipixel-control/issues/1)
  reports tests on **four** 64×16 type-`0x83` panels over BLE, including firmware reads, image/GIF
  upload, slot selection, and coordinated startup.

**Variant warning:** the model byte describes geometry, not a unique PCB. Other products use IDs such
as `000701` and `000702`, and the same resolution can exist with different controllers and firmware
families. Identify a panel by **CID/PID + firmware major version**, not by “64×16” alone, before using
any part-specific or firmware-specific information ([board-family notes](https://github.com/Almo7aya/openipixelcolor/blob/main/docs/OTHER-PANELS.md)).
The local [profile map](https://github.com/hopfenspace/ipixel-control/blob/main/ipixels/panel.py)
covers many geometries up to 640×64, but a profile entry is not evidence that the hardware was tested.

### Electronics and power

- **Controller evidence:** direct tests on two article-3226274 panels found an authenticated **JieLi
  RCSP 2.0** interface on `ae00`, but it returned no chip-family name or project code. Other ACT1033
  research infers a **JieLi AC695x / BR22/BR23** family from firmware strings and OTA behaviour; that
  is a community family identification, **not a confirmed die** ([AE00 investigation](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/ae00-identification.md),
  [ACT1033 OTA analysis](https://github.com/woutvde/ipixel/blob/main/docs/ota.md)). The reported
  ACT1033 board/firmware family is **R2305R021**, with 14xx images requested as
  `R2305R021_14_000704`.
- **Related-board part reports:** community hardware projects report a **JieLi AC6951C MCU** and a
  **ZBIT ZB25VQ32 SPI NOR flash**. The flash datasheet describes **32 Mbit = 4 MiB** ([iPixel-CFW hardware list](https://github.com/lucagoc/iPixel-CFW),
  [MCU identification discussion](https://github.com/lucagoc/pypixelcolor/issues/13), [flash datasheet](https://www.lcsc.com/datasheet/C495743.pdf),
  [community-hosted MCU datasheet](https://www.yunthinker.net/wp-content/uploads/2024/08/AC6951C-Datasheet-V1.7.pdf)).
  These are **related-board reports, not verified markings on article 3226274 or this individual
  panel**. The reviewed BLE/RCSP replies did not establish the exact die; confirmation requires
  reliable PCB markings/photos or an SPI dump, and some community reports say markings were sanded off.
- **LED driving:** related inspected JieLi boards are reported to use **FM6124** drivers and **TC7262**
  decoders rather than a straightforward HUB75 implementation. The driver count, pin map, scanning,
  and effective brightness resolution for the 64×16 ACT1033 are **not established**; do not transfer
  another board’s wiring to it ([related JieLi board notes](https://github.com/Almo7aya/openipixelcolor/blob/main/docs/OTHER-PANELS.md),
  [LED-wiring discussion](https://github.com/lucagoc/iPixel-CFW/issues/3)).
- **Power:** Action documents an included **USB-A→USB-C cable**, but the accessed retail page gives
  no voltage or current rating. Community hardware documentation for the ACT1033 specifies a **5 V /
  2 A supply** ([ACT1033 bridge hardware notes](https://github.com/dcavalieri88/ACT1033-ESP32-LED-Bridge)).
  The 2 A figure is a supply recommendation, **not a measured maximum current draw**; 5 V × 2 A =
  10 W is supply capacity, not measured consumption. Actual draw versus brightness/content, LED
  forward voltage, active area/pixel pitch, and PSU components remain undocumented here. The logical
  power command `05 00 07 01 00/01` controls display state; it does not prove that the USB rail is switched.

### Firmware and communication

- **Bluetooth LE:** panels advertise as **`LED_BLE_*`**. Direct article-3226274 tests and independent
  protocol analysis use main service **`00fa`**, with **`fa02`** for writes and **`fa03`** for
  notifications; the original app analysis instead subscribes to every notifying characteristic. One
  community README paragraph mentions `fa01`, but its own protocol appendix and the direct reports
  support `00fa`, so enumerating services is safer than assuming a UUID. Projects report **one BLE
  connection at a time**, so close the vendor app before connecting. The app requests **MTU 512** and
  writes in **509-byte** units, falling back to 20 bytes; an observed MTU of 517 is host negotiation,
  not a fixed panel property ([tested configuration](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md),
  [BLE protocol](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md), [protocol appendix](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/docs/protocol.md)).
- **Security:** the original app’s normal panel protocol uses **no BLE pairing or encryption**. Some
  models have an optional numeric password, signalled by byte 10 of the hello reply. This is not a
  complete security audit of the Bluetooth stack or the separate OTA service ([original protocol notes](https://github.com/hopfenspace/ipixel-control/blob/main/PROTOCOL.md)).
- **WiFi:** app analysis documents an **`LED_WIFI_*`** access point and raw **TCP `192.168.4.1:80`**
  with the same frames as BLE—**not HTTP and not TLS**. Actual WiFi support on this ACT1033 variant is
  **unverified**; the four-panel reference report explicitly did not test WiFi, and the original notes
  say WiFi may be limited to certain models.
- **Firmware update:** a separate JieLi RCSP OTA service **`ae00`** (`ae01` write, `ae02` notify) is
  present on the ACT1033. Direct article-3226274 tests completed its authentication exchange, unlike
  the normally unpaired `00fa` content protocol, but returned no exact chip/project identity. App
  analysis says firmware major version **14** selects the JieLi update path. No keys or authentication
  constants are reproduced here ([AE00 investigation](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/ae00-identification.md),
  [OTA analysis](https://github.com/woutvde/ipixel/blob/main/docs/ota.md)).
- **Readback:** device geometry, firmware versions, and transfer acknowledgements can be read, but no
  command reports the current power state, brightness, orientation, or displayed content. Those
  settings are effectively **write-only** ([protocol read-surface analysis](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/docs/protocol.md)).
- **Control surface:** commands cover logical power, brightness, 90° orientation, clock/calendar,
  slot playback/deletion, DIY pixels, live frames, PNG, and GIF. The app also contains scheduled power,
  alarms, countdown/stopwatch/scoreboard, riding-sign, and music commands; several produced no reply on
  the 64×16 test unit, so support must not be assumed for every model ([command table](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md)).
- **Firmware vs. host work:** reports and app analysis describe saved GIFs, clock faces, text programs,
  a music visualizer, and selected model-specific modes. Analyzed text paths rasterise glyphs on the
  phone/host; **no firmware font engine has been documented**. Games, camera projection, and DIY
  animations are generally host-rendered live frames or GIFs rather than standalone firmware
  applications, although some resident games/modes were also reported on tested panels ([feature split](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md),
  [tested configuration](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md)).

### Storage, images, and GIF resources

| Resource | What is known |
|---|---|
| Documented live RGB frame | App/reference layout: **3,072 bytes** of RGB888 pixels, or **3,081 bytes** with the 9-byte header; no CRC, intended for immediate display rather than storage. Support is firmware/path-dependent; see the codec note below |
| Upload windows and BLE writes | Common reference/app analysis uses **4,096-byte payload windows** for type `0x83` and 12,288 bytes for types `00`, `80`, and `81`. Other app/library paths use different window and BLE-write sizes; these are **transport choices, not memory capacity** |
| Integrity and flow control | Whole-file size and **CRC-32**; status **0** = invalid/CRC error, **1** = next block, **2** = no space/full, **3** = complete. Status 1 alone is not completion |
| Slots | Slot **101** means show without saving in this project and independent protocol analysis; some other libraries use slot 0. The editor’s 1–255 range is a host choice. Documentation conflicts on a fixed physical slot count, so **none is asserted here** |
| Flash capacity | Related community boards report a **4 MiB** SPI flash, but the exact fitted part is unconfirmed for article 3226274. Firmware/filesystem overhead and usable content capacity are unknown |
| Observed GIF success | The reference report uploaded **441 frames / about 140 KB per panel**. Separate article-3226274 tests visually confirmed a **1,915,364-byte, 4,096-frame GIF** with an encoded 204.8-second loop. These are successful test cases/lower bounds, **not maxima** |
| Persistence | On the tested article-3226274 units, a small slot-1 GIF and two GIFs in slots 1/2 survived USB power loss and automatically played. Large-file persistence and behaviour across other slots/models remain unknown |
| Duration limit | The vendor app limits **video-to-GIF conversion to 10 seconds**. That is not a 10-second panel playback limit; GIF storage and format support are the relevant constraints |

Sources: [original protocol](https://github.com/hopfenspace/ipixel-control/blob/main/PROTOCOL.md),
[real-panel issue #1](https://github.com/hopfenspace/ipixel-control/issues/1),
[bulk-transfer analysis](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/docs/protocol.md),
[article-3226274 compatibility and persistence tests](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md),
[large-GIF test report](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/archive/LIBRARY_PANEL_TESTS.md), and
[conflicting transport-window example](https://github.com/ben4096/actionled/blob/main/README.md).

**Codec compatibility is not universal.** On the tested article-3226274 panels, RGB-source PNG and
native GIF uploads worked. A static raw RGB888 frame and a JPEG test received acknowledgements but
showed startup artwork instead of the requested image; an indexed PNG returned completion but
displayed black. Another 64×16 project reports [raw RGB888 working](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md),
and PNG colour-type/compression reports also differ ([ACT1033 PNG notes](https://github.com/dcavalieri88/ACT1033-ESP32-LED-Bridge/blob/main/docs/PROTOCOLLO-IPIXEL.md),
[pypixelcolor issue #34](https://github.com/lucagoc/pypixelcolor/issues/34)). These are file-, firmware-,
and path-specific results, not universal acceptance or rejection rules. **An acknowledgement is not
visual proof**; verify the exact panel, firmware, and encoding ([compatibility and negative findings](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md),
[hardware-test log](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/archive/HARDWARE_TESTS.md)).

**GIF reliability:** on the reference project’s 64×16/type-`0x83` panels, cropped frames,
transparency, and local palettes were associated with freezes; full frames without transparency and
with a shared palette worked ([real-panel issue #1](https://github.com/hopfenspace/ipixel-control/issues/1)).
Separately, [pypixelcolor issue #96](https://github.com/lucagoc/pypixelcolor/issues/96) concerns a
**32×16 panel with MCU 17.16 / Bluetooth 1.06** and reports freezes when local colour tables exceed
the global table. Do not transfer that root cause automatically to every panel or firmware. A
conservative compatibility workflow starts with **full-size frames, no transparency, one global
palette, infinite looping, identical frame-delay sequences, and a steady 100 ms delay**. Its FFmpeg
starting point is:

```sh
-gifflags -offsetting-transdiff -global_palette 1 -loop 0
# palettegen=reserve_transparent=0 and paletteuse=dither=none
```

These are conservative workflow choices, not a complete specification of every firmware revision. Also avoid
continuously **saving** frequently changing frames: one clock project warns about flash wear and uses a
non-saving frame slot instead ([flash-wear note](https://github.com/DigitalRebelSVK/bklight-esp32-clock)).
For this editor, use **slot 101** for that purpose.

RGB888 describes the **protocol’s pixel format**, not proof of true 24-bit brightness reproduction.
The LED driver’s modulation and effective colour/brightness resolution are board-specific and remain
unconfirmed for the ACT1033.

### Performance and multi-panel behaviour

- Independent Linux/BlueZ measurements reached about **9 live 64×16 frames/s** using write-without-response
  or `AcquireWrite`; D-Bus `WriteValue` with responses measured about **1.2–4.4 fps**, depending on the
  implementation. These are **host/setup measurements, not fixed panel maxima** ([throughput table](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md)).
- Local three-panel tests measured roughly **2.5 fps** for acknowledged raw drawing in one run and
  **7–9 fps** for live JPEG, with factory-animation flicker. Saved GIF tiles are therefore preferred
  for pre-rendered shows.
- The reference report staged all but the final upload block, sent final blocks together, and usually
  received confirmations within about **10 ms**; the four panels looked synchronized. Separate
  two-panel article-3226274 tests found a small, steady bottom-panel lead after concurrent native-GIF
  restart. A qualitative check about nine minutes later showed no obvious growing drift, but neither
  optical LED onset nor long-term clock error was measured ([synchronization and cadence tests](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/validation.md)).
  Local wall tests also found coordinated saved-GIF startup visually smooth. Panels run **independent
  playback clocks**, and selecting a slot again is **not a reliable rewind/restart**.
- One article-3226274 cadence comparison suggests an effective minimum GIF frame delay near **30 ms**
  for that fixture/path: requesting 20 ms gave no observed speed advantage over 30 ms. It did not
  establish an absolute **33 fps** rate, a universal firmware floor, or display of every encoded frame.
  The conservative 100 ms workflow above is therefore a compatibility choice, not a hardware limit
  ([cadence report](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/validation.md)).
- This editor’s **Start all GIFs** is browser-only and contacts no panel. Physical upload targets **one
  panel per file** and does not slice a master GIF or implement synchronized physical startup.

### Firmware modification safety and open questions

**Do not flash a sibling panel’s image.** The ACT1033 OTA analysis checked the vendor service on
**2026-11-07** and found no image for the exact `R2305R021_14_000704` board; images offered for sibling
boards belonged to a different MCU family. An independent metadata investigation on **2026-11-19**
also received “no matching data” for its reconstructed requests. Neither result proves that 14.02 is
the latest firmware or that no image exists elsewhere. Custom firmware needs the exact
controller/flash layout, an accepted image format and authentication path, and a recovery plan
([OTA analysis](https://github.com/woutvde/ipixel/blob/main/docs/ota.md), [firmware-metadata investigation](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/firmware-metadata.md)).
The [openipixelcolor project](https://github.com/Almo7aya/openipixelcolor/blob/main/README.md) also
currently documents **paused JieLi installations** because later updates can fail and require USB
recovery ([safety issue](https://github.com/Almo7aya/openipixelcolor/issues/1)). Its documentation is a
hardware reference here, **not an installation recommendation**. The archived
[iPixel-CFW flash-dumping guide](https://github.com/lucagoc/iPixel-CFW/blob/main/docs/dumping_spi_flash.md)
is similarly destructive and shared only as evidence.

Still unknown or not independently confirmed:

- exact MCU suffix and SPI-flash marking on this individual panel, plus RAM size;
- exact LED-driver parts, pin map, scanning method, and effective colour/brightness resolution;
- actual current draw, power-supply components, and flash endurance;
- usable content capacity, physical slot count, and maximum GIF bytes/frames/duration;
- universally accepted RGB/JPEG/PNG variants and a universal GIF frame-delay floor;
- the radio architecture, meaning of the second firmware version, and whether this variant’s WiFi transport works;
- long-term multi-panel drift, and power-on autoplay across other slots, large files, and models.

### Sources and further reading

- **Original project:** [protocol notes](https://github.com/hopfenspace/ipixel-control/blob/main/PROTOCOL.md)
  and [real-panel issue #1](https://github.com/hopfenspace/ipixel-control/issues/1).
- **Model and brand reports:** [Home Assistant integration](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/README.md),
  [protocol appendices](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/docs/protocol.md),
  [article 3226274 report](https://github.com/sphings79/ha-ble-led-pixel-display/issues/2), and
  [Briloner report](https://github.com/sphings79/ha-ble-led-pixel-display/issues/6).
- **Direct article-3226274 tests:** [compatibility and verified operations](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/compatibility.md),
  [authenticated AE00 investigation](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/ae00-identification.md),
  [hardware-test log](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/archive/HARDWARE_TESTS.md), and
  [synchronization/cadence validation](https://github.com/TakalNL/bk-light-led-wall/blob/main/docs/validation.md).
- **Independent protocol and OTA research:** [BLE protocol](https://github.com/woutvde/ipixel/blob/main/docs/ble-protocol.md)
  and [ACT1033 OTA notes](https://github.com/woutvde/ipixel/blob/main/docs/ota.md).
- **GIF and firmware captures:** [pypixelcolor issue #96](https://github.com/lucagoc/pypixelcolor/issues/96)
  and [real device-info replies](https://github.com/lucagoc/pypixelcolor/blob/main/tests/test_device_info.py).
- **Electronics:** [iPixel-CFW](https://github.com/lucagoc/iPixel-CFW),
  [ZB25VQ32 datasheet](https://www.lcsc.com/datasheet/C495743.pdf), and
  [community-hosted AC6951C datasheet](https://www.yunthinker.net/wp-content/uploads/2024/08/AC6951C-Datasheet-V1.7.pdf).
  The datasheets describe the reported parts, not proof of the parts fitted to this panel.
- **Board variants and firmware safety:** [openipixelcolor other-panel notes](https://github.com/Almo7aya/openipixelcolor/blob/main/docs/OTHER-PANELS.md)
  and [JieLi installation warning](https://github.com/Almo7aya/openipixelcolor/issues/1).
- **Power and storage practices:** [ACT1033 ESP32 bridge](https://github.com/dcavalieri88/ACT1033-ESP32-LED-Bridge)
  and [BK-Light ESP32 clock](https://github.com/DigitalRebelSVK/bklight-esp32-clock).
- **Vendor services:** app analysis documents firmware/material APIs at `manage.heaton.com.cn` and
  configuration resources at `app.heaton.cn`. These are vendor backend services, not open documentation
  or assets bundled with this project; no credentials, keys, or firmware downloader are included here
  ([content API notes](https://github.com/sphings79/ha-ble-led-pixel-display/blob/main/docs/protocol.md)).
- **Related recovery/tooling research:** [JieLi AC63 SDK](https://github.com/Jieli-Tech/fw-AC63_BT_SDK)
  and [jl-uboot-tool](https://github.com/kagaimiq/jl-uboot-tool). These are **not confirmed compatible**
  with the ACT1033 and must not be treated as ready-to-flash resources for it.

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
docs/                   README screenshots and web-interface animation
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
