(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const dom = {
    panelCanvas: $('panel-canvas'),
    panelShell: $('panel-shell'),
    ledViewport: $('led-viewport'),
    canvasScroll: document.querySelector('.canvas-scroll'),
    canvasHint: $('canvas-hint'),
    workspace: $('workspace'),
    panelPreset: $('panel-preset'),
    panelWidth: $('panel-width'),
    panelHeight: $('panel-height'),
    panelHelp: $('panel-help'),
    panelTypeLabel: $('panel-type-label'),
    hardwareSize: $('hardware-size'),
    resolutionBadge: $('resolution-badge'),
    outputResolution: $('output-resolution'),
    outputPanel: $('output-panel'),
    outputLayout: $('output-layout'),
    wallCount: $('wall-count'),
    wallGridSize: $('wall-grid-size'),
    wallSummary: $('wall-summary'),
    pixelCount: $('pixel-count'),
    cursorPosition: $('cursor-position'),
    colorPicker: $('color-picker'),
    colorHex: $('color-hex'),
    colorValue: $('color-value'),
    brightness: $('brightness'),
    brightnessValue: $('brightness-value'),
    gridToggle: $('grid-toggle'),
    undoButton: $('undo-button'),
    redoButton: $('redo-button'),
    clearButton: $('clear-button'),
    previewButton: $('preview-button'),
    startGifPreviewHeaderButton: $('start-gif-preview-header-button'),
    previewBanner: $('preview-banner'),
    previewBannerTitle: $('preview-banner-title'),
    previewBannerNote: $('preview-banner-note'),
    stopPreviewButton: $('stop-preview-button'),
    canvasHelpText: $('canvas-help-text'),
    statusMessage: $('status-message'),
    statusDot: $('status-dot'),
    exportButton: $('export-button'),
    exportButtonSecondary: $('export-button-secondary'),
    sendButton: $('send-button'),
    uploadDialog: $('upload-dialog'),
    dialogBody: document.querySelector('#upload-dialog .dialog-body'),
    uploadForm: $('upload-form'),
    uploadTitle: $('upload-title'),
    uploadPreview: $('upload-preview'),
    uploadSize: $('upload-size'),
    uploadPanelType: $('upload-panel-type'),
    closeUpload: $('close-upload'),
    cancelUpload: $('cancel-upload'),
    confirmUpload: $('confirm-upload'),
    uploadFeedback: $('upload-feedback'),
    bleTab: $('ble-tab'),
    wifiTab: $('wifi-tab'),
    bleFields: $('ble-fields'),
    wifiFields: $('wifi-fields'),
    wallConnections: $('wall-connections'),
    connectionSelectionLabel: $('connection-selection-label'),
    connectionPanelGrid: $('connection-panel-grid'),
    bleAddressLabel: $('ble-address-label'),
    wifiHostLabel: $('wifi-host-label'),
    bleAddress: $('ble-address'),
    wifiHost: $('wifi-host'),
    wifiPort: $('wifi-port'),
    panelPassword: $('panel-password'),
    scanButton: $('scan-button'),
    scanResults: $('scan-results'),
    scanResultsLabel: $('scan-results-label'),
    slotField: $('slot-field'),
    slotNumber: $('slot-number'),
    gifFileInput: $('gif-file-input'),
    gifSelectModeButton: $('gif-select-mode-button'),
    gifSelectModeLabel: $('gif-select-mode-label'),
    gifSelectedPanel: $('gif-selected-panel'),
    openGifButton: $('open-gif-button'),
    openGifButtonLabel: $('open-gif-button-label'),
    gifAssetPicker: $('gif-asset-picker'),
    gifAssetSelect: $('gif-asset-select'),
    gifAssetLabel: $('gif-asset-label'),
    gifPickerHelp: $('gif-picker-help'),
    gifAssignmentCount: $('gif-assignment-count'),
    gifAssignmentList: $('gif-assignment-list'),
    clearGifHistoryButton: $('clear-gif-history-button'),
    startGifPreviewButton: $('start-gif-preview-button'),
    gifCurrentFile: $('gif-current-file'),
    gifCurrentName: $('gif-current-name'),
    gifCurrentMeta: $('gif-current-meta'),
    reopenGifButton: $('reopen-gif-button'),
    uploadGifButton: $('upload-gif-button'),
    removeGifButton: $('remove-gif-button'),
    gifDialog: $('gif-dialog'),
    gifDialogTitle: $('gif-dialog-title'),
    gifUploadDialog: $('gif-upload-dialog'),
    openGifUploadButton: $('open-gif-upload-button'),
    gifForm: $('gif-form'),
    gifDialogBody: $('gif-dialog-body'),
    gifUploadDialogBody: $('gif-upload-dialog-body'),
    closeGif: $('close-gif'),
    cancelGif: $('cancel-gif'),
    closeGifUpload: $('close-gif-upload'),
    cancelGifUpload: $('cancel-gif-upload'),
    confirmGif: $('confirm-gif'),
    gifUploadFeedback: $('gif-upload-feedback'),
    gifPreviewStage: $('gif-preview-stage'),
    gifPreviewShell: $('gif-preview-shell'),
    gifPreviewViewport: $('gif-preview-viewport'),
    gifPreviewImage: $('gif-preview-image'),
    gifPreviewTarget: $('gif-preview-target'),
    gifPreviewBadge: $('gif-preview-badge'),
    gifPreviewSize: $('gif-preview-size'),
    gifDialogFileName: $('gif-dialog-file-name'),
    gifDialogFileMeta: $('gif-dialog-file-meta'),
    gifUploadFileName: $('gif-upload-file-name'),
    gifUploadFileMeta: $('gif-upload-file-meta'),
    gifDimensionWarning: $('gif-dimension-warning'),
    gifTargetPanel: $('gif-target-panel'),
    gifTargetHelp: $('gif-target-help'),
    gifTransport: $('gif-transport'),
    gifPanelPassword: $('gif-panel-password'),
    gifBleFields: $('gif-ble-fields'),
    gifWifiFields: $('gif-wifi-fields'),
    gifBleAddress: $('gif-ble-address'),
    gifBleAddressLabel: $('gif-ble-address-label'),
    gifScanButton: $('gif-scan-button'),
    gifScanResults: $('gif-scan-results'),
    gifScanResultsLabel: $('gif-scan-results-label'),
    gifWifiHost: $('gif-wifi-host'),
    gifWifiPort: $('gif-wifi-port'),
    gifMode: $('gif-mode'),
    gifSlotField: $('gif-slot-field'),
    gifSlotNumber: $('gif-slot-number'),
    toast: $('toast'),
  };

  const state = {
    width: 64,
    height: 16,
    panelWidth: 64,
    panelHeight: 16,
    columns: 1,
    rows: 1,
    panelType: 0x83,
    pixels: new Uint32Array(64 * 16),
    color: 0xC7F464,
    tool: 'pencil',
    brightness: 0.85,
    showGrid: true,
    previewing: false,
    previewKind: null,
    gifSelecting: false,
    gifStarting: false,
    transport: 'ble',
    uploading: false,
    scanning: false,
    hover: null,
    presets: [],
  };

  const undoStack = [];
  const redoStack = [];
  const HISTORY_LIMIT = 50;
  const MAX_PANEL_PIXELS = 640 * 64;
  const MAX_WALL_PANELS = 16;
  const MAX_WALL_AXIS = 8;
  const MAX_WALL_PIXELS = 1000000;
  const WALL_GAP_CSS = 3;
  const MAX_GIF_BYTES = 12000000;
  const MAX_GIF_PREVIEW_PIXELS = 4000000;
  const MAX_GIF_PREVIEW_TOTAL_PIXELS = 16000000;
  const MAX_GIF_PREVIEW_FRAMES = 10000;
  const artworkCanvas = document.createElement('canvas');
  const artworkContext = artworkCanvas.getContext('2d', { alpha: false });
  const gifBackgroundCanvas = document.createElement('canvas');
  const gifBackgroundContext = gifBackgroundCanvas.getContext('2d', { alpha: false });
  let gifBackgroundValid = false;
  let stroke = null;
  let renderQueued = false;
  let fitQueued = false;
  let toastTimer = null;
  let selectedConnection = 0;
  let wallConnections = [{ address: '', host: '192.168.4.1', port: 80 }];
  let gifFile = null;
  let gifTarget = 0;
  let selectedGifPanel = 0;
  let panelGifs = [null];
  const gifPlayers = new Set();
  let gifPreviewTimer = null;
  let gifPreviewToken = 0;
  let gifPlayback = null;
  let gifLoadGeneration = 0;
  let wallRevision = 0;
  let gifUploading = false;
  let gifScanning = false;
  let gifAssets = [];

  const toolHelp = {
    pencil: 'Click and drag to draw. Right-click erases.',
    eraser: 'Click and drag to switch LEDs off.',
    line: 'Drag from the start to the end of a straight line.',
    rectangle: 'Drag to draw a rectangle outline.',
    fill: 'Click a connected area to flood-fill it.',
  };

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function hexColor(value) {
    return `#${value.toString(16).padStart(6, '0')}`;
  }

  function colorParts(value) {
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }

  function rgbCss(value, scale = 1, alpha = 1) {
    const [r, g, b] = colorParts(value);
    return `rgba(${Math.round(r * scale)}, ${Math.round(g * scale)}, ${Math.round(b * scale)}, ${alpha})`;
  }

  function panelCount() {
    return state.columns * state.rows;
  }

  function assignedGifCount() {
    return panelGifs.reduce((count, assignment) => count + (assignment ? 1 : 0), 0);
  }

  function syncGifAssignmentCount() {
    while (panelGifs.length < panelCount()) panelGifs.push(null);
    if (panelGifs.length > panelCount()) panelGifs.length = panelCount();
    selectedGifPanel = clamp(selectedGifPanel, 0, panelCount() - 1);
    gifFile = panelGifs[selectedGifPanel] || null;
  }

  function releaseUnusedGifPlayers() {
    const referenced = new Set();
    const retain = (assignment) => {
      if (assignment?.player) referenced.add(assignment.player);
    };
    panelGifs.forEach(retain);
    retain(gifFile);
    for (const stack of [undoStack, redoStack]) {
      for (const snapshot of stack) (snapshot.gifAssignments || []).forEach(retain);
    }
    for (const player of gifPlayers) {
      if (referenced.has(player)) continue;
      try { player.close(); } catch (error) { /* Already closed. */ }
      gifPlayers.delete(player);
    }
  }

  function snapshotHasGifHistory(snapshot) {
    return snapshot.kind === 'gif' || (snapshot.gifAssignments || []).some(Boolean);
  }

  function hasRetainedGifHistory() {
    return [undoStack, redoStack].some((stack) => stack.some(snapshotHasGifHistory));
  }

  function clearHistoryAndReleaseGifs() {
    if (state.previewing || gifUploading || gifScanning) return;
    gifLoadGeneration += 1;
    undoStack.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    updateGifFileUI();
    releaseUnusedGifPlayers();
    scheduleRender();
    setStatus('Cleared undo history · Current work and GIF assignments kept');
  }

  function emptyConnection() {
    return { address: '', host: '192.168.4.1', port: 80 };
  }

  function capture(includeConnections = false) {
    const snapshot = {
      width: state.width,
      height: state.height,
      panelWidth: state.panelWidth,
      panelHeight: state.panelHeight,
      columns: state.columns,
      rows: state.rows,
      panelType: state.panelType,
      pixels: state.pixels.slice(),
    };
    if (includeConnections) {
      snapshot.connections = wallConnections.map((connection) => ({ ...connection }));
      snapshot.gifTarget = gifTarget;
      snapshot.selectedGifPanel = selectedGifPanel;
      snapshot.gifAssignments = panelGifs.slice();
    }
    return snapshot;
  }

  function captureGifHistory() {
    return {
      kind: 'gif',
      columns: state.columns,
      rows: state.rows,
      gifTarget,
      selectedGifPanel,
      gifAssignments: panelGifs.slice(),
    };
  }

  function pixelsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function pushHistory(snapshot) {
    undoStack.push(snapshot);
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
    releaseUnusedGifPlayers();
  }

  function updateHistoryButtons() {
    dom.undoButton.disabled = undoStack.length === 0 || state.uploading;
    dom.redoButton.disabled = redoStack.length === 0 || state.uploading;
    dom.clearButton.disabled = state.uploading;
  }

  function restore(snapshot) {
    wallRevision += 1;
    stroke = null;
    if (snapshot.kind === 'gif') {
      panelGifs = snapshot.gifAssignments.slice();
      gifTarget = clamp(snapshot.gifTarget ?? gifTarget, 0, panelCount() - 1);
      selectedGifPanel = clamp(snapshot.selectedGifPanel ?? selectedGifPanel, 0, panelCount() - 1);
      syncGifAssignmentCount();
      state.hover = null;
      updateGifFileUI();
      refreshGifTargets();
      updateCursorPosition();
      scheduleRender();
      releaseUnusedGifPlayers();
      return;
    }
    state.width = snapshot.width;
    state.height = snapshot.height;
    state.panelWidth = snapshot.panelWidth;
    state.panelHeight = snapshot.panelHeight;
    state.columns = snapshot.columns;
    state.rows = snapshot.rows;
    state.panelType = snapshot.panelType;
    state.pixels = snapshot.pixels.slice();
    if (snapshot.connections) {
      wallConnections = snapshot.connections.map((connection) => ({ ...connection }));
    } else {
      syncConnectionCount();
    }
    if (snapshot.gifAssignments) panelGifs = snapshot.gifAssignments.slice();
    selectedConnection = clamp(selectedConnection, 0, panelCount() - 1);
    gifTarget = clamp(snapshot.gifTarget ?? gifTarget, 0, panelCount() - 1);
    selectedGifPanel = clamp(snapshot.selectedGifPanel ?? selectedGifPanel, 0, panelCount() - 1);
    syncGifAssignmentCount();
    state.hover = null;
    syncPanelControls();
    updateCursorPosition();
    queueFit();
    scheduleRender();
    releaseUnusedGifPlayers();
  }

  function undo() {
    if (!undoStack.length || state.uploading || state.previewing || gifUploading || gifScanning) return;
    const snapshot = undoStack.pop();
    redoStack.push(snapshot.kind === 'gif' ? captureGifHistory() : capture(Boolean(snapshot.connections)));
    restore(snapshot);
    updateHistoryButtons();
    setStatus('Undid last change');
  }

  function redo() {
    if (!redoStack.length || state.uploading || state.previewing || gifUploading || gifScanning) return;
    const snapshot = redoStack.pop();
    undoStack.push(snapshot.kind === 'gif' ? captureGifHistory() : capture(Boolean(snapshot.connections)));
    restore(snapshot);
    updateHistoryButtons();
    setStatus('Redid last change');
  }

  function hasArtwork(pixels = state.pixels) {
    for (const value of pixels) {
      if (value !== 0) return true;
    }
    return false;
  }

  function wallValidationError(panelWidth, panelHeight, columns, rows) {
    if (!Number.isInteger(panelWidth) || !Number.isInteger(panelHeight)
      || panelWidth < 1 || panelHeight < 1 || panelWidth > 640 || panelHeight > 640
      || panelWidth * panelHeight > MAX_PANEL_PIXELS) {
      return `Each panel must use 1–640 px per side and at most ${MAX_PANEL_PIXELS.toLocaleString()} pixels`;
    }
    if (!Number.isInteger(columns) || !Number.isInteger(rows)
      || columns < 1 || rows < 1 || columns > MAX_WALL_AXIS || rows > MAX_WALL_AXIS) {
      return `Wall axes must be between 1 and ${MAX_WALL_AXIS} panels`;
    }
    if (columns * rows > MAX_WALL_PANELS) return `A wall can contain at most ${MAX_WALL_PANELS} panels`;
    if (panelWidth * panelHeight * columns * rows > MAX_WALL_PIXELS) {
      return `A wall can contain at most ${MAX_WALL_PIXELS.toLocaleString()} LEDs`;
    }
    return '';
  }

  function syncConnectionCount() {
    while (wallConnections.length < panelCount()) wallConnections.push(emptyConnection());
    if (wallConnections.length > panelCount()) wallConnections.length = panelCount();
  }

  function updateWallButtons() {
    document.querySelectorAll('[data-wall-action]').forEach((button) => {
      const [operation, direction] = button.dataset.wallAction.split('-');
      const delta = operation === 'add' ? 1 : -1;
      const horizontal = direction === 'left' || direction === 'right';
      const columns = state.columns + (horizontal ? delta : 0);
      const rows = state.rows + (horizontal ? 0 : delta);
      const error = wallValidationError(state.panelWidth, state.panelHeight, columns, rows);
      button.disabled = state.uploading || Boolean(error);
    });
  }

  function syncPanelControls() {
    gifBackgroundValid = false;
    const size = `${state.width} × ${state.height}`;
    const panelSize = `${state.panelWidth} × ${state.panelHeight}`;
    const count = panelCount();
    const known = state.panelType !== null;
    const typeLabel = known ? `0x${state.panelType.toString(16).toUpperCase().padStart(2, '0')}` : 'Custom';
    const presetValue = known ? `${state.panelType}:${state.panelWidth}:${state.panelHeight}` : 'custom';

    if (![...dom.panelPreset.options].some((option) => option.value === 'custom')) {
      dom.panelPreset.add(new Option('Custom size', 'custom'));
    }
    dom.panelPreset.value = presetValue;
    if (dom.panelPreset.value !== presetValue) dom.panelPreset.value = 'custom';
    dom.panelWidth.value = state.panelWidth;
    dom.panelHeight.value = state.panelHeight;
    dom.hardwareSize.textContent = count > 1 ? `${size} · ${state.columns}×${state.rows}` : size;
    dom.resolutionBadge.textContent = size;
    dom.outputResolution.textContent = `${size} px`;
    dom.outputLayout.textContent = `${state.columns} × ${state.rows} · ${count} panel${count === 1 ? '' : 's'}`;
    dom.sendButton.querySelector('span').textContent = count > 1 ? 'Send to wall' : 'Send to panel';
    dom.outputPanel.textContent = known
      ? (count > 1 ? `${count} panels · ${typeLabel}` : `Type ${typeLabel}`)
      : (count > 1 ? `${count} custom panels` : 'Custom size');
    dom.panelTypeLabel.textContent = known
      ? `TYPE ${typeLabel}${count > 1 ? ` · ${state.columns}×${state.rows} WALL` : ''}`
      : 'CUSTOM SIZE';
    dom.panelHelp.textContent = known
      ? 'Every panel is checked before its tile is uploaded.'
      : 'Custom sizes use the ipixel-control --size override. Match every panel carefully.';
    dom.wallCount.textContent = `${count} panel${count === 1 ? '' : 's'}`;
    dom.wallGridSize.textContent = `${state.columns} × ${state.rows}`;
    dom.wallSummary.textContent = count === 1
      ? `1 panel · ${size} total. New panels start black.`
      : `${count} panels · ${panelSize} each · ${size} total. New panels start black.`;
    dom.pixelCount.textContent = `${(state.width * state.height).toLocaleString()} LEDs`;
    dom.panelCanvas.setAttribute(
      'aria-label',
      `Interactive ${state.width} by ${state.height} LED wall with ${count} panels. Choose a tool and draw with a mouse or touch.`,
    );
    dom.ledViewport.style.aspectRatio = `${state.width} / ${state.height}`;
    document.title = `iPixel Studio — ${size}${count > 1 ? ` · ${state.columns}×${state.rows}` : ''}`;
    updateWallButtons();
    refreshConnectionUI();
    syncGifAssignmentCount();
    updateGifFileUI();
    refreshGifTargets();
  }

  function resizePanel(width, height, panelType) {
    const error = wallValidationError(width, height, state.columns, state.rows);
    if (error) {
      setStatus(error, 'error');
      syncPanelControls();
      return;
    }
    if (width === state.panelWidth && height === state.panelHeight) {
      state.panelType = panelType;
      syncPanelControls();
      return;
    }

    const before = capture(true);
    const newWidth = width * state.columns;
    const newHeight = height * state.rows;
    const resized = new Uint32Array(newWidth * newHeight);
    const copyWidth = Math.min(width, state.panelWidth);
    const copyHeight = Math.min(height, state.panelHeight);
    for (let row = 0; row < state.rows; row += 1) {
      for (let column = 0; column < state.columns; column += 1) {
        for (let y = 0; y < copyHeight; y += 1) {
          for (let x = 0; x < copyWidth; x += 1) {
            const oldIndex = (row * state.panelHeight + y) * state.width + column * state.panelWidth + x;
            const newIndex = (row * height + y) * newWidth + column * width + x;
            resized[newIndex] = state.pixels[oldIndex];
          }
        }
      }
    }
    pushHistory(before);
    state.width = newWidth;
    state.height = newHeight;
    state.panelWidth = width;
    state.panelHeight = height;
    state.panelType = panelType;
    state.pixels = resized;
    state.hover = null;
    syncPanelControls();
    updateCursorPosition();
    queueFit();
    scheduleRender();
    setStatus(`Panels resized to ${width} × ${height}; artwork kept within each panel`);
  }

  function changeWallLayout(action) {
    const match = /^(add|remove)-(left|right|top|bottom)$/.exec(action);
    if (!match || state.uploading || gifUploading) return;
    const [, operation, direction] = match;
    const delta = operation === 'add' ? 1 : -1;
    const horizontal = direction === 'left' || direction === 'right';
    const columns = state.columns + (horizontal ? delta : 0);
    const rows = state.rows + (horizontal ? 0 : delta);
    const error = wallValidationError(state.panelWidth, state.panelHeight, columns, rows);
    if (error) {
      setStatus(error, 'error');
      updateWallButtons();
      return;
    }

    wallRevision += 1;
    const offsetColumns = direction === 'left' ? delta : 0;
    const offsetRows = direction === 'top' ? delta : 0;
    const before = capture(true);
    const oldColumns = state.columns;
    const oldConnections = wallConnections.map((connection) => ({ ...connection }));
    const oldGifAssignments = panelGifs.slice();
    const oldSelected = selectedConnection;
    const oldGifTarget = gifTarget;
    const oldSelectedGifPanel = selectedGifPanel;
    const newWidth = state.panelWidth * columns;
    const newHeight = state.panelHeight * rows;
    const resized = new Uint32Array(newWidth * newHeight);
    const pixelOffsetX = offsetColumns * state.panelWidth;
    const pixelOffsetY = offsetRows * state.panelHeight;

    for (let y = 0; y < state.height; y += 1) {
      for (let x = 0; x < state.width; x += 1) {
        const newX = x + pixelOffsetX;
        const newY = y + pixelOffsetY;
        if (newX >= 0 && newY >= 0 && newX < newWidth && newY < newHeight) {
          resized[newY * newWidth + newX] = state.pixels[y * state.width + x];
        }
      }
    }

    const connections = Array.from({ length: columns * rows }, () => emptyConnection());
    const assignments = Array.from({ length: columns * rows }, () => null);
    for (let index = 0; index < oldConnections.length; index += 1) {
      const row = Math.floor(index / oldColumns) + offsetRows;
      const column = (index % oldColumns) + offsetColumns;
      if (row >= 0 && row < rows && column >= 0 && column < columns) {
        connections[row * columns + column] = oldConnections[index];
        assignments[row * columns + column] = oldGifAssignments[index] || null;
      }
    }
    const movedIndex = (index) => {
      const row = Math.floor(index / oldColumns) + offsetRows;
      const column = (index % oldColumns) + offsetColumns;
      return row >= 0 && row < rows && column >= 0 && column < columns
        ? row * columns + column
        : 0;
    };
    selectedConnection = movedIndex(oldSelected);
    gifTarget = movedIndex(oldGifTarget);
    selectedGifPanel = movedIndex(oldSelectedGifPanel);

    pushHistory(before);
    state.columns = columns;
    state.rows = rows;
    state.width = newWidth;
    state.height = newHeight;
    state.pixels = resized;
    wallConnections = connections;
    panelGifs = assignments;
    state.hover = null;
    syncPanelControls();
    updateCursorPosition();
    queueFit();
    scheduleRender();
    releaseUnusedGifPlayers();
    const noun = horizontal ? 'column' : 'row';
    setStatus(`${operation === 'add' ? 'Added' : 'Removed'} ${direction} ${noun} · ${panelCount()} panel${panelCount() === 1 ? '' : 's'}`);
  }

  function setTool(tool) {
    state.tool = tool;
    document.querySelectorAll('[data-tool]').forEach((button) => {
      const active = button.dataset.tool === tool;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (!state.gifSelecting) dom.canvasHelpText.textContent = toolHelp[tool];
  }

  function setColor(value) {
    state.color = value & 0xFFFFFF;
    const hex = hexColor(state.color);
    dom.colorPicker.value = hex;
    dom.colorHex.value = hex.toUpperCase();
    dom.colorValue.textContent = hex.toUpperCase();
    document.querySelectorAll('[data-color]').forEach((button) => {
      const active = button.dataset.color.toUpperCase() === hex.toUpperCase();
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function updateBrightness() {
    state.brightness = Number(dom.brightness.value) / 100;
    dom.brightnessValue.textContent = `${dom.brightness.value}%`;
    const progress = ((Number(dom.brightness.value) - 10) / 90) * 100;
    dom.brightness.style.setProperty('--range-progress', `${progress}%`);
    gifBackgroundValid = false;
    scheduleRender();
  }

  function setStatus(message, type = '') {
    dom.statusMessage.textContent = message;
    dom.statusDot.classList.toggle('error', type === 'error');
    dom.statusDot.classList.toggle('busy', type === 'busy');
  }

  function showToast(message, type = '') {
    window.clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.toggle('error', type === 'error');
    dom.toast.hidden = false;
    toastTimer = window.setTimeout(() => { dom.toast.hidden = true; }, 3200);
  }

  function roundedRectPath(context, x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + width - r, y);
    context.quadraticCurveTo(x + width, y, x + width, y + r);
    context.lineTo(x + width, y + height - r);
    context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    context.lineTo(x + r, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function renderPanel(canvas, pixels, options = {}) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const bitmapWidth = Math.max(1, Math.round(rect.width * ratio));
    const bitmapHeight = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
      canvas.width = bitmapWidth;
      canvas.height = bitmapHeight;
    }
    const context = canvas.getContext('2d');
    const wall = options.wall ?? panelCount() > 1;
    const gapX = wall && state.columns > 1 ? Math.max(2, WALL_GAP_CSS * ratio) : 0;
    const gapY = wall && state.rows > 1 ? Math.max(2, WALL_GAP_CSS * ratio) : 0;
    const cellWidth = Math.max(0.5, (bitmapWidth - gapX * (state.columns - 1)) / state.width);
    const cellHeight = Math.max(0.5, (bitmapHeight - gapY * (state.rows - 1)) / state.height);
    const cellSize = Math.min(cellWidth, cellHeight);
    const grid = options.grid ?? (state.showGrid && !state.previewing);
    const brightness = options.brightness ?? state.brightness;
    const interactive = options.interactive ?? false;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.shadowBlur = 0;
    context.fillStyle = '#030503';
    context.fillRect(0, 0, bitmapWidth, bitmapHeight);

    if (wall) {
      context.fillStyle = '#293128';
      for (let column = 1; column < state.columns; column += 1) {
        const x = column * state.panelWidth * cellWidth + (column - 1) * gapX;
        context.fillRect(x, 0, gapX, bitmapHeight);
        context.fillStyle = 'rgba(255, 255, 255, .07)';
        context.fillRect(x, 0, Math.max(0.5, ratio * 0.5), bitmapHeight);
        context.fillStyle = '#293128';
      }
      for (let row = 1; row < state.rows; row += 1) {
        const y = row * state.panelHeight * cellHeight + (row - 1) * gapY;
        context.fillRect(0, y, bitmapWidth, gapY);
        context.fillStyle = 'rgba(255, 255, 255, .07)';
        context.fillRect(0, y, bitmapWidth, Math.max(0.5, ratio * 0.5));
        context.fillStyle = '#293128';
      }
    }

    for (let y = 0; y < state.height; y += 1) {
      for (let x = 0; x < state.width; x += 1) {
        const value = pixels[y * state.width + x];
        const inset = grid ? cellSize * 0.13 : cellSize * 0.025;
        const column = Math.floor(x / state.panelWidth);
        const row = Math.floor(y / state.panelHeight);
        const px = x * cellWidth + column * gapX + inset;
        const py = y * cellHeight + row * gapY + inset;
        const width = Math.max(0.2, cellWidth - inset * 2);
        const height = Math.max(0.2, cellHeight - inset * 2);
        const radius = Math.min(width, height) * (grid ? 0.24 : 0.12);

        if (value === 0) {
          if (grid && cellSize > 2) {
            context.shadowBlur = 0;
            context.fillStyle = 'rgba(112, 130, 103, 0.075)';
            roundedRectPath(context, px, py, width, height, radius);
            context.fill();
          }
          continue;
        }

        context.shadowColor = rgbCss(value, 1, 0.55 * brightness);
        context.shadowBlur = cellSize * 0.62 * brightness;
        context.fillStyle = rgbCss(value, 0.72 * brightness);
        roundedRectPath(context, px, py, width, height, radius);
        context.fill();
        context.shadowBlur = 0;

        if (width > 2 && height > 2) {
          const coreInset = Math.min(width, height) * 0.2;
          context.fillStyle = rgbCss(value, Math.min(1, brightness * 1.18 + 0.03));
          roundedRectPath(
            context,
            px + coreInset,
            py + coreInset,
            width - coreInset * 2,
            height - coreInset * 2,
            Math.max(0, radius - coreInset * 0.4),
          );
          context.fill();
        }
      }
    }

    if (interactive && wall && !state.previewing && cellSize > 3) {
      const fontSize = Math.max(8 * ratio, Math.min(11 * ratio, cellSize * 0.8));
      const padding = 2 * ratio;
      context.shadowBlur = 0;
      context.font = `600 ${fontSize}px ui-monospace, monospace`;
      context.textBaseline = 'top';
      for (let index = 0; index < panelCount(); index += 1) {
        const row = Math.floor(index / state.columns);
        const column = index % state.columns;
        if (state.panelWidth < 7 || state.panelHeight < 5) continue;
        const originX = column * state.panelWidth * cellWidth + column * gapX;
        const originY = row * state.panelHeight * cellHeight + row * gapY;
        const label = `P${index + 1}`;
        const labelWidth = context.measureText(label).width + padding * 2;
        const labelHeight = fontSize + padding * 2;
        context.fillStyle = 'rgba(3, 5, 3, .76)';
        roundedRectPath(context, originX + padding, originY + padding, labelWidth, labelHeight, 2 * ratio);
        context.fill();
        context.fillStyle = 'rgba(238, 242, 233, .78)';
        context.fillText(label, originX + padding * 2, originY + padding * 2);
      }
    }

    if (interactive && state.hover && !state.previewing) {
      const { x, y } = state.hover;
      const column = Math.floor(x / state.panelWidth);
      const row = Math.floor(y / state.panelHeight);
      context.shadowBlur = 0;
      context.strokeStyle = 'rgba(238, 242, 233, 0.72)';
      context.lineWidth = Math.max(1, ratio * 0.7);
      context.strokeRect(
        x * cellWidth + column * gapX + 0.5,
        y * cellHeight + row * gapY + 0.5,
        cellWidth - 1,
        cellHeight - 1,
      );
    }
  }

  function panelRectangles(canvas) {
    if (!canvas.width || !canvas.height) return [];
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const wall = panelCount() > 1;
    const gapX = wall && state.columns > 1 ? Math.max(2, WALL_GAP_CSS * ratio) : 0;
    const gapY = wall && state.rows > 1 ? Math.max(2, WALL_GAP_CSS * ratio) : 0;
    const cellWidth = Math.max(0.5, (canvas.width - gapX * (state.columns - 1)) / state.width);
    const cellHeight = Math.max(0.5, (canvas.height - gapY * (state.rows - 1)) / state.height);
    return Array.from({ length: panelCount() }, (_, index) => {
      const row = Math.floor(index / state.columns);
      const column = index % state.columns;
      return {
        x: column * state.panelWidth * cellWidth + column * gapX,
        y: row * state.panelHeight * cellHeight + row * gapY,
        width: state.panelWidth * cellWidth,
        height: state.panelHeight * cellHeight,
      };
    });
  }

  function drawGifLayer(poster) {
    const context = dom.panelCanvas.getContext('2d');
    const rectangles = panelRectangles(dom.panelCanvas);
    panelGifs.forEach((assignment, index) => {
      if (!assignment?.player || !rectangles[index]) return;
      const rectangle = rectangles[index];
      context.save();
      context.fillStyle = '#000';
      context.fillRect(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
      context.globalAlpha = state.brightness;
      context.imageSmoothingEnabled = false;
      assignment.player.draw(context, rectangle, poster);
      context.restore();
    });
  }

  function drawGifSelection() {
    if (!state.gifSelecting || state.previewing) return;
    const rectangle = panelRectangles(dom.panelCanvas)[selectedGifPanel];
    if (!rectangle) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const context = dom.panelCanvas.getContext('2d');
    context.save();
    context.shadowBlur = 0;
    context.strokeStyle = '#c7f464';
    context.lineWidth = Math.max(2, ratio * 1.5);
    context.strokeRect(
      rectangle.x + context.lineWidth / 2,
      rectangle.y + context.lineWidth / 2,
      Math.max(0, rectangle.width - context.lineWidth),
      Math.max(0, rectangle.height - context.lineWidth),
    );
    context.restore();
  }

  function renderGifBackground(pixels) {
    const canvas = dom.panelCanvas;
    const rectangle = canvas.getBoundingClientRect();
    if (!rectangle.width || !rectangle.height) {
      gifBackgroundValid = false;
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rectangle.width * ratio));
    const height = Math.max(1, Math.round(rectangle.height * ratio));
    if (!gifBackgroundValid || canvas.width !== width || canvas.height !== height
      || gifBackgroundCanvas.width !== width || gifBackgroundCanvas.height !== height) {
      renderPanel(canvas, pixels, { interactive: true, grid: false, brightness: state.brightness });
      gifBackgroundCanvas.width = canvas.width;
      gifBackgroundCanvas.height = canvas.height;
      gifBackgroundContext.drawImage(canvas, 0, 0);
      gifBackgroundValid = true;
      return;
    }
    const context = canvas.getContext('2d');
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.shadowBlur = 0;
    context.drawImage(gifBackgroundCanvas, 0, 0);
  }

  function render() {
    const pixels = stroke ? stroke.working : state.pixels;
    if (state.previewing && state.previewKind === 'gif') {
      renderGifBackground(pixels);
      drawGifLayer(false);
      if (gifPlayback && !state.gifStarting) {
        dom.panelCanvas.dataset.gifFrames = panelGifs
          .map((assignment) => assignment?.player
            ? assignment.player.mode === 'native' ? 'native' : String(assignment.player.currentIndex)
            : '-')
          .join(',');
      } else {
        delete dom.panelCanvas.dataset.gifFrames;
      }
      dom.canvasHint.classList.add('dismissed');
      return;
    }
    renderPanel(dom.panelCanvas, pixels, {
      interactive: true,
      grid: state.showGrid && !state.previewing,
      brightness: state.brightness,
    });
    if (state.gifSelecting && !state.previewing) drawGifLayer(true);
    delete dom.panelCanvas.dataset.gifFrames;
    drawGifSelection();
    dom.canvasHint.classList.toggle(
      'dismissed',
      state.previewing || hasArtwork(pixels) || Boolean(stroke) || state.gifSelecting || assignedGifCount() > 0,
    );
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    window.requestAnimationFrame(() => {
      renderQueued = false;
      render();
      if (dom.uploadDialog.open) renderUploadPreview();
    });
  }

  function fitPanel() {
    fitQueued = false;
    const availableWidth = Math.max(240, dom.canvasScroll.clientWidth - 12);
    const availableHeight = Math.max(220, dom.canvasScroll.clientHeight - 60);
    const aspect = state.width / state.height;
    let width = Math.min(state.previewing ? 1200 : 960, availableWidth, availableHeight * aspect);
    const minimum = state.previewing ? 240 : aspect >= 2 ? 520 : aspect >= 1 ? 320 : 240;
    width = Math.max(minimum, width);
    dom.panelShell.style.width = `${Math.round(width)}px`;
    dom.panelShell.style.minWidth = `${minimum}px`;
    dom.panelShell.style.maxWidth = 'none';
    dom.canvasHint.hidden = state.width < 12 || state.height < 5;
    scheduleRender();
  }

  function queueFit() {
    if (fitQueued) return;
    fitQueued = true;
    window.requestAnimationFrame(fitPanel);
  }

  function wallAxisCell(local, length, panelSize, count, gap) {
    const total = panelSize * count;
    const cell = Math.max(0.0001, (length - gap * (count - 1)) / total);
    for (let index = 0; index < count; index += 1) {
      const start = index * panelSize * cell + index * gap;
      const end = start + panelSize * cell;
      if (local < start) return index * panelSize;
      if (local < end || index === count - 1) {
        return clamp(
          index * panelSize + Math.floor((local - start) / cell),
          index * panelSize,
          (index + 1) * panelSize - 1,
        );
      }
    }
    return total - 1;
  }

  function pointerCell(event) {
    const rect = dom.panelCanvas.getBoundingClientRect();
    const gapX = state.columns > 1 ? WALL_GAP_CSS : 0;
    const gapY = state.rows > 1 ? WALL_GAP_CSS : 0;
    return {
      x: wallAxisCell(event.clientX - rect.left, rect.width, state.panelWidth, state.columns, gapX),
      y: wallAxisCell(event.clientY - rect.top, rect.height, state.panelHeight, state.rows, gapY),
    };
  }

  function updateCursorPosition() {
    if (!state.hover) {
      dom.cursorPosition.textContent = '—';
      return;
    }
    const column = Math.floor(state.hover.x / state.panelWidth);
    const row = Math.floor(state.hover.y / state.panelHeight);
    const panel = row * state.columns + column + 1;
    dom.cursorPosition.textContent = `P${panel} · X ${state.hover.x} · Y ${state.hover.y}`;
  }

  function setPixel(pixels, x, y, color) {
    if (x >= 0 && y >= 0 && x < state.width && y < state.height) {
      pixels[y * state.width + x] = color;
    }
  }

  function drawLine(pixels, start, end, color) {
    let x0 = start.x;
    let y0 = start.y;
    const x1 = end.x;
    const y1 = end.y;
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    while (true) {
      setPixel(pixels, x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x0 += sx; }
      if (twice <= dx) { error += dx; y0 += sy; }
    }
  }

  function drawRectangle(pixels, start, end, color) {
    const left = Math.min(start.x, end.x);
    const right = Math.max(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const bottom = Math.max(start.y, end.y);
    for (let x = left; x <= right; x += 1) {
      setPixel(pixels, x, top, color);
      setPixel(pixels, x, bottom, color);
    }
    for (let y = top; y <= bottom; y += 1) {
      setPixel(pixels, left, y, color);
      setPixel(pixels, right, y, color);
    }
  }

  function floodFill(pixels, start, color) {
    const target = pixels[start.y * state.width + start.x];
    if (target === color) return;
    const stack = [start.y * state.width + start.x];
    while (stack.length) {
      const index = stack.pop();
      if (pixels[index] !== target) continue;
      pixels[index] = color;
      const x = index % state.width;
      const y = Math.floor(index / state.width);
      if (x > 0) stack.push(index - 1);
      if (x < state.width - 1) stack.push(index + 1);
      if (y > 0) stack.push(index - state.width);
      if (y < state.height - 1) stack.push(index + state.width);
    }
  }

  function finishStroke(event, commit = true) {
    if (!stroke || (event && event.pointerId !== stroke.pointerId)) return;
    const finished = stroke;
    stroke = null;
    if (commit && !pixelsEqual(finished.before.pixels, finished.working)) {
      pushHistory(finished.before);
      state.pixels = finished.working;
    }
    if (event && dom.panelCanvas.hasPointerCapture(event.pointerId)) {
      dom.panelCanvas.releasePointerCapture(event.pointerId);
    }
    updateHistoryButtons();
    scheduleRender();
  }

  dom.panelCanvas.addEventListener('pointerdown', (event) => {
    if (state.previewing || state.uploading || (event.button !== 0 && event.button !== 2)) return;
    event.preventDefault();
    const cell = pointerCell(event);
    if (state.gifSelecting) {
      if (event.button !== 0) return;
      const column = Math.floor(cell.x / state.panelWidth);
      const row = Math.floor(cell.y / state.panelHeight);
      selectGifPanel(row * state.columns + column);
      state.hover = cell;
      updateCursorPosition();
      scheduleRender();
      return;
    }
    const tool = event.button === 2 ? 'eraser' : state.tool;
    const before = capture();
    stroke = {
      pointerId: event.pointerId,
      tool,
      start: cell,
      last: cell,
      before,
      working: before.pixels.slice(),
    };
    dom.panelCanvas.setPointerCapture(event.pointerId);
    state.hover = cell;
    const color = tool === 'eraser' ? 0 : state.color;
    if (tool === 'pencil' || tool === 'eraser') setPixel(stroke.working, cell.x, cell.y, color);
    if (tool === 'line') drawLine(stroke.working, cell, cell, color);
    if (tool === 'rectangle') drawRectangle(stroke.working, cell, cell, color);
    if (tool === 'fill') floodFill(stroke.working, cell, color);
    updateCursorPosition();
    scheduleRender();
  });

  dom.panelCanvas.addEventListener('pointermove', (event) => {
    if (state.previewing) return;
    const cell = pointerCell(event);
    const hoverChanged = !state.hover || state.hover.x !== cell.x || state.hover.y !== cell.y;
    state.hover = cell;
    updateCursorPosition();
    if (stroke && event.pointerId === stroke.pointerId) {
      const color = stroke.tool === 'eraser' ? 0 : state.color;
      if (stroke.tool === 'pencil' || stroke.tool === 'eraser') {
        drawLine(stroke.working, stroke.last, cell, color);
        stroke.last = cell;
      } else if (stroke.tool === 'line' || stroke.tool === 'rectangle') {
        stroke.working = stroke.before.pixels.slice();
        if (stroke.tool === 'line') drawLine(stroke.working, stroke.start, cell, color);
        else drawRectangle(stroke.working, stroke.start, cell, color);
      }
      scheduleRender();
    } else if (hoverChanged) {
      scheduleRender();
    }
  });

  dom.panelCanvas.addEventListener('pointerup', (event) => finishStroke(event));
  dom.panelCanvas.addEventListener('pointercancel', (event) => finishStroke(event, false));
  dom.panelCanvas.addEventListener('pointerleave', () => {
    if (!stroke) {
      state.hover = null;
      updateCursorPosition();
      scheduleRender();
    }
  });
  dom.panelCanvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function clearCanvas() {
    if (state.uploading || !hasArtwork()) {
      if (!hasArtwork()) setStatus('Canvas is already clear');
      return;
    }
    pushHistory(capture());
    state.pixels.fill(0);
    scheduleRender();
    setStatus('Canvas cleared · Undo is available');
  }

  function prepareArtworkCanvas() {
    artworkCanvas.width = state.width;
    artworkCanvas.height = state.height;
    const image = artworkContext.createImageData(state.width, state.height);
    for (let i = 0; i < state.pixels.length; i += 1) {
      const [r, g, b] = colorParts(state.pixels[i]);
      const offset = i * 4;
      image.data[offset] = r;
      image.data[offset + 1] = g;
      image.data[offset + 2] = b;
      image.data[offset + 3] = 255;
    }
    artworkContext.putImageData(image, 0, 0);
    return artworkCanvas;
  }

  function exportPng() {
    const canvas = prepareArtworkCanvas();
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast('Could not encode the PNG', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = panelCount() > 1
        ? `ipixel-wall-${state.columns}x${state.rows}-${state.width}x${state.height}.png`
        : `ipixel-${state.width}x${state.height}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported ${state.width} × ${state.height} PNG`);
      setStatus('PNG exported · Panel not contacted');
    }, 'image/png');
  }

  function stopGifPlayback() {
    gifPreviewToken += 1;
    if (gifPreviewTimer !== null) window.clearTimeout(gifPreviewTimer);
    gifPreviewTimer = null;
    gifPlayback = null;
    state.gifStarting = false;
  }

  function updatePreviewUI() {
    const previewing = state.previewing;
    const gifPreview = previewing && state.previewKind === 'gif';
    const count = assignedGifCount();
    const busy = state.uploading || gifUploading || gifScanning;
    document.body.classList.toggle('previewing', previewing);
    document.body.classList.toggle('gif-playing', gifPreview);
    document.body.classList.toggle('gif-selecting', state.gifSelecting && !previewing);
    dom.previewButton.setAttribute('aria-pressed', String(previewing));
    dom.previewButton.querySelector('span').textContent = previewing ? 'Back to editor' : 'Preview';
    dom.previewButton.querySelector('use').setAttribute('href', previewing ? '#i-edit' : '#i-eye');
    dom.startGifPreviewHeaderButton.hidden = previewing || count === 0;
    dom.startGifPreviewHeaderButton.disabled = busy || state.gifStarting;
    dom.startGifPreviewButton.disabled = previewing || busy || state.gifStarting || count === 0;
    dom.startGifPreviewButton.querySelector('span').textContent = state.gifStarting
      ? 'Starting…'
      : count ? `Start all GIFs · ${count}` : 'Start all GIFs';
    dom.gifSelectModeButton.disabled = previewing || busy || state.gifStarting;
    dom.openGifButton.disabled = busy || state.gifStarting;
    dom.removeGifButton.disabled = busy || !gifFile;
    dom.gifSelectModeButton.setAttribute('aria-pressed', String(state.gifSelecting));
    dom.gifSelectModeLabel.textContent = state.gifSelecting ? 'Done selecting' : 'Select on canvas';
    dom.previewBanner.hidden = !previewing;
    if (previewing) {
      dom.previewBannerTitle.textContent = gifPreview
        ? state.gifStarting ? 'Starting GIF preview…' : `GIF preview · ${count} panel${count === 1 ? '' : 's'}`
        : 'Artwork preview';
      dom.previewBannerNote.textContent = gifPreview ? 'Shared start · nothing uploaded' : 'Nothing has been uploaded';
    }
  }

  function setPreviewing(previewing, kind = 'artwork') {
    if (previewing) gifLoadGeneration += 1;
    const previousKind = state.previewKind;
    if (stroke) finishStroke(null, false);
    if (!previewing) stopGifPlayback();
    state.previewing = previewing;
    state.previewKind = previewing ? kind : null;
    gifBackgroundValid = false;
    state.gifSelecting = false;
    state.hover = null;
    setTool(state.tool);
    updatePreviewUI();
    updateCursorPosition();
    queueFit();
    scheduleRender();
    if (previewing) {
      setStatus(kind === 'gif' ? 'Starting local GIF preview…' : 'Artwork preview · Nothing has been uploaded');
    } else {
      setStatus(previousKind === 'gif' ? 'Editor mode · GIF assignments kept' : 'Ready to draw');
    }
  }

  function setGifSelecting(selecting) {
    if (state.previewing || state.uploading || gifUploading || gifScanning) return;
    if (selecting && stroke) finishStroke(null, false);
    state.gifSelecting = selecting;
    state.hover = null;
    if (selecting) dom.canvasHelpText.textContent = 'Click a panel to select it for a GIF. Drawing is paused.';
    else setTool(state.tool);
    updatePreviewUI();
    updateCursorPosition();
    scheduleRender();
    setStatus(selecting
      ? `GIF editor · Selected P${selectedGifPanel + 1}; click another panel or load a GIF`
      : 'Drawing editor · GIF assignments kept');
  }

  async function startGifPreview() {
    const entries = panelGifs
      .map((assignment, index) => ({ assignment, index }))
      .filter((entry) => entry.assignment?.player);
    if (!entries.length || state.previewing || state.uploading || gifUploading || gifScanning || state.gifStarting) return;
    if (entries.length > 1 && entries.some((entry) => entry.assignment.player.mode !== 'frames')) {
      showToast('Shared multi-panel GIF preview requires ImageDecoder. Use a current Chrome or Edge browser; individual GIF preview still works.', 'error');
      setStatus('This browser cannot frame-synchronize multiple GIFs', 'error');
      return;
    }
    if (stroke) finishStroke(null, false);
    state.gifStarting = true;
    const token = ++gifPreviewToken;
    if (gifPreviewTimer !== null) window.clearTimeout(gifPreviewTimer);
    setPreviewing(true, 'gif');
    try {
      await Promise.all(entries.map((entry) => entry.assignment.player.restart()));
      if (token !== gifPreviewToken || !state.previewing || state.previewKind !== 'gif') return;
      state.gifStarting = false;
      const playback = {
        token,
        startedAt: performance.now(),
        entries,
        native: entries.some((entry) => entry.assignment.player.mode === 'native'),
      };
      gifPlayback = playback;
      scheduleRender();
      updatePreviewUI();
      setStatus(`Playing ${entries.length} GIF${entries.length === 1 ? '' : 's'} together · Local only`);
      const tick = async () => {
        if (gifPlayback !== playback || token !== gifPreviewToken) return;
        const elapsed = performance.now() - playback.startedAt;
        try {
          const changes = await Promise.all(entries.map((entry) => {
            const player = entry.assignment.player;
            return player.requestFrame(player.frameIndexAt(elapsed));
          }));
          if (gifPlayback !== playback || token !== gifPreviewToken) return;
          if (playback.native || changes.some(Boolean)) scheduleRender();
          gifPreviewTimer = window.setTimeout(tick, playback.native ? 33 : 16);
        } catch (error) {
          if (gifPlayback !== playback || token !== gifPreviewToken) return;
          showToast(`GIF preview failed: ${error.message}`, 'error');
          setPreviewing(false);
          setStatus('GIF preview failed · Assignments kept', 'error');
        }
      };
      gifPreviewTimer = window.setTimeout(tick, 0);
    } catch (error) {
      if (token !== gifPreviewToken) return;
      showToast(`Could not start GIF preview: ${error.message}`, 'error');
      setPreviewing(false);
      setStatus('Could not start GIF preview · Assignments kept', 'error');
    }
  }

  function showFeedback(type, message, element = dom.uploadFeedback) {
    const icon = type === 'success' ? 'i-check' : type === 'error' ? 'i-alert' : 'i-info';
    element.className = `upload-feedback ${type}`;
    element.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#${icon}"/></svg><span></span>`;
    element.querySelector('span').textContent = message;
    element.hidden = false;
  }

  const BLUETOOTH_ADDRESS_PATTERN = /^(?:(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}|[0-9A-Fa-f]{8}-(?:[0-9A-Fa-f]{4}-){3}[0-9A-Fa-f]{12})$/;

  function panelCoordinates(index) {
    const row = Math.floor(index / state.columns);
    const column = index % state.columns;
    return { row, column, label: `R${row + 1} · C${column + 1}` };
  }

  function connectionConfigured(connection) {
    if (!connection) return false;
    if (state.transport === 'ble') return Boolean(connection.address.trim());
    const port = Number(connection.port);
    return Boolean(connection.host.trim()) && Number.isInteger(port) && port >= 1 && port <= 65535;
  }

  function storeActiveConnection() {
    const connection = wallConnections[selectedConnection];
    if (!connection) return;
    connection.address = dom.bleAddress.value;
    connection.host = dom.wifiHost.value;
    connection.port = dom.wifiPort.value === '' ? '' : Number(dom.wifiPort.value);
  }

  function updateConnectionDots() {
    [...dom.connectionPanelGrid.children].forEach((button, index) => {
      button.classList.toggle('configured', connectionConfigured(wallConnections[index]));
    });
  }

  function selectConnection(index) {
    storeActiveConnection();
    selectedConnection = index;
    refreshConnectionUI();
  }

  function refreshConnectionUI() {
    syncConnectionCount();
    selectedConnection = clamp(selectedConnection, 0, panelCount() - 1);
    const count = panelCount();
    dom.wallConnections.hidden = count === 1;
    dom.connectionPanelGrid.replaceChildren();
    dom.connectionPanelGrid.style.gridTemplateColumns = `repeat(${state.columns}, minmax(54px, 1fr))`;

    for (let index = 0; index < count; index += 1) {
      const coordinates = panelCoordinates(index);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'connection-panel-button';
      button.classList.toggle('active', index === selectedConnection);
      button.disabled = state.uploading || state.scanning;
      button.dataset.connectionIndex = index;
      button.setAttribute('aria-pressed', String(index === selectedConnection));
      button.setAttribute('aria-label', `Connect panel ${index + 1}, ${coordinates.label}`);

      const top = document.createElement('span');
      top.className = 'connection-button-top';
      const strong = document.createElement('strong');
      strong.textContent = `P${index + 1}`;
      const dot = document.createElement('span');
      dot.className = 'connection-dot';
      dot.setAttribute('aria-hidden', 'true');
      top.append(strong, dot);
      const small = document.createElement('small');
      small.textContent = coordinates.label;
      button.append(top, small);
      button.addEventListener('click', () => {
        selectConnection(index);
        dom.uploadFeedback.hidden = true;
      });
      dom.connectionPanelGrid.appendChild(button);
    }

    const connection = wallConnections[selectedConnection];
    const coordinates = panelCoordinates(selectedConnection);
    dom.connectionSelectionLabel.textContent = `Panel ${selectedConnection + 1} · ${coordinates.label}`;
    dom.bleAddressLabel.textContent = count > 1 ? `Panel ${selectedConnection + 1} address` : 'Panel address';
    dom.wifiHostLabel.textContent = count > 1 ? `Panel ${selectedConnection + 1} host` : 'Host';
    dom.bleAddress.value = connection.address;
    dom.wifiHost.value = connection.host;
    dom.wifiPort.value = connection.port;
    updateConnectionDots();
  }

  function validWifiHost(host) {
    if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(host)) {
      return host.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255);
    }
    if (host.includes(':') && /^[0-9A-Fa-f:]+$/.test(host)) return true;
    return /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/.test(host) && !host.includes('..');
  }

  function validateWallConnections() {
    storeActiveConnection();
    const seen = new Map();
    for (let index = 0; index < wallConnections.length; index += 1) {
      const connection = wallConnections[index];
      let key;
      if (state.transport === 'ble') {
        const address = connection.address.trim();
        if (!BLUETOOTH_ADDRESS_PATTERN.test(address)) {
          selectConnection(index);
          return `Panel ${index + 1} needs a valid Bluetooth MAC address or device UUID`;
        }
        key = address.toUpperCase();
      } else {
        const host = connection.host.trim();
        const port = Number(connection.port);
        if (!validWifiHost(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
          selectConnection(index);
          return `Panel ${index + 1} needs a valid WiFi host and a port from 1–65535`;
        }
        key = `${host.toLowerCase()}:${port}`;
      }
      if (seen.has(key)) {
        selectConnection(index);
        return `Panels ${seen.get(key) + 1} and ${index + 1} use the same connection. Assign a unique ${state.transport === 'ble' ? 'address' : 'host and port'} to each panel`;
      }
      seen.set(key, index);
    }
    return '';
  }

  function connectionPayload(connection) {
    return {
      address: connection.address.trim(),
      host: connection.host.trim(),
      port: Number(connection.port),
    };
  }

  function defaultConfirmText() {
    const count = panelCount();
    return count === 1 ? 'Send to panel' : `Send to ${count} panels`;
  }

  function renderUploadPreview() {
    const aspect = state.width / state.height;
    const availableWidth = dom.uploadPreview.parentElement.clientWidth * 0.42;
    const maximumWidth = Math.min(panelCount() > 1 ? 220 : 160, availableWidth);
    const maximumHeight = panelCount() > 1 ? 96 : 72;
    let width = maximumWidth;
    let height = width / aspect;
    if (height > maximumHeight) {
      height = maximumHeight;
      width = height * aspect;
    }
    dom.uploadPreview.style.width = `${width}px`;
    dom.uploadPreview.style.height = `${height}px`;
    dom.uploadPreview.style.maxWidth = 'none';
    dom.uploadPreview.style.maxHeight = 'none';
    dom.uploadPreview.style.aspectRatio = `${state.width} / ${state.height}`;
    renderPanel(dom.uploadPreview, state.pixels, { grid: true, brightness: state.brightness });
  }

  function openUpload() {
    if (state.uploading || state.scanning) return;
    gifLoadGeneration += 1;
    storeActiveConnection();
    selectedConnection = 0;
    syncConnectionCount();
    const count = panelCount();
    dom.uploadForm.querySelectorAll('input[name="destination"]').forEach((input) => {
      input.checked = input.value === 'preview';
    });
    dom.slotNumber.value = '1';
    dom.panelPassword.value = '';
    updateDestination();
    dom.uploadFeedback.hidden = true;
    dom.uploadTitle.textContent = count > 1 ? 'Send to your iPixel wall' : 'Send to your iPixel';
    dom.uploadSize.textContent = `${state.width} × ${state.height} pixels${count > 1 ? ` · ${count} panels` : ''}`;
    const panelType = state.panelType === null
      ? 'custom size'
      : `type 0x${state.panelType.toString(16).toUpperCase().padStart(2, '0')}`;
    dom.uploadPanelType.textContent = count > 1
      ? `${state.columns} × ${state.rows} wall · ${panelType}`
      : state.panelType === null ? 'Custom panel size' : `Panel ${panelType}`;
    dom.confirmUpload.querySelector('span').textContent = defaultConfirmText();
    refreshConnectionUI();
    dom.uploadDialog.showModal();
    dom.dialogBody.scrollTop = 0;
    window.requestAnimationFrame(renderUploadPreview);
  }

  function closeUpload() {
    if (!state.uploading && !state.scanning) dom.uploadDialog.close();
  }

  function setTransport(transport) {
    state.transport = transport;
    for (const button of [dom.bleTab, dom.wifiTab]) {
      const active = button.dataset.transport === transport;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    const ble = transport === 'ble';
    dom.bleFields.hidden = !ble;
    dom.wifiFields.hidden = ble;
    dom.bleAddress.required = ble;
    dom.wifiHost.required = !ble;
    dom.wifiPort.required = !ble;
    dom.uploadFeedback.hidden = true;
    refreshConnectionUI();
  }

  function selectedDestination() {
    return dom.uploadForm.querySelector('input[name="destination"]:checked').value;
  }

  function updateDestination() {
    const save = selectedDestination() === 'save';
    dom.slotField.hidden = !save;
    dom.slotNumber.disabled = !save;
    dom.slotNumber.required = save;
    dom.uploadFeedback.hidden = true;
  }

  function setUploading(uploading) {
    state.uploading = uploading;
    const busy = uploading || state.scanning;
    dom.uploadForm.setAttribute('aria-busy', String(uploading));
    dom.confirmUpload.disabled = busy;
    dom.confirmUpload.classList.toggle('is-loading', uploading);
    dom.confirmUpload.querySelector('span').textContent = uploading ? 'Sending…' : defaultConfirmText();
    dom.closeUpload.disabled = busy;
    dom.cancelUpload.disabled = busy;
    dom.scanButton.disabled = busy;
    dom.bleTab.disabled = busy;
    dom.wifiTab.disabled = busy;
    dom.bleAddress.readOnly = busy;
    dom.wifiHost.readOnly = busy;
    dom.wifiPort.readOnly = busy;
    dom.panelPassword.readOnly = busy;
    dom.slotNumber.readOnly = busy;
    dom.uploadForm.querySelectorAll('input[name="destination"]').forEach((input) => { input.disabled = busy; });
    [...dom.connectionPanelGrid.children].forEach((button) => { button.disabled = busy; });
    updateWallButtons();
    updateHistoryButtons();
  }

  async function apiRequest(path, payload) {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server returned HTTP ${response.status}`);
    }
    if (!response.ok || !data.ok) throw new Error(data.error || `Request failed (HTTP ${response.status})`);
    return data;
  }

  async function scanForPanels() {
    if (state.uploading || state.scanning) return;
    state.scanning = true;
    setUploading(false);
    dom.scanButton.disabled = true;
    dom.scanButton.classList.add('is-loading');
    dom.confirmUpload.disabled = true;
    dom.closeUpload.disabled = true;
    dom.cancelUpload.disabled = true;
    showFeedback('pending', 'Scanning for LED_BLE panels for up to 5 seconds…');
    try {
      const data = await apiRequest('/api/scan', { seconds: 5 });
      dom.scanResults.replaceChildren(new Option('Choose a discovered panel', ''));
      for (const panel of data.panels) {
        const label = `${panel.name || 'iPixel'} · ${panel.address} · ${panel.size} · ${panel.rssi} dBm`;
        dom.scanResults.add(new Option(label, panel.address));
      }
      const found = data.panels.length > 0;
      dom.scanResults.hidden = !found;
      dom.scanResultsLabel.hidden = !found;
      if (found) {
        showFeedback('success', `${data.panels.length} panel${data.panels.length === 1 ? '' : 's'} found. Choose one to fill in its address.`);
      } else {
        showFeedback('error', 'No LED_BLE panels found. Power on the panel and disconnect the phone app, then try again.');
      }
    } catch (error) {
      showFeedback('error', error.message);
    } finally {
      state.scanning = false;
      dom.scanButton.classList.remove('is-loading');
      setUploading(false);
    }
  }

  function tilePngDataUrl(master, column, row) {
    const tile = document.createElement('canvas');
    tile.width = state.panelWidth;
    tile.height = state.panelHeight;
    const context = tile.getContext('2d', { alpha: false });
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#000000';
    context.fillRect(0, 0, tile.width, tile.height);
    context.drawImage(
      master,
      column * state.panelWidth,
      row * state.panelHeight,
      state.panelWidth,
      state.panelHeight,
      0,
      0,
      state.panelWidth,
      state.panelHeight,
    );
    return tile.toDataURL('image/png');
  }

  async function submitUpload(event) {
    event.preventDefault();
    if (state.uploading || state.scanning) return;
    const mode = selectedDestination();
    const slot = mode === 'save' ? Number(dom.slotNumber.value) : null;
    if (mode === 'save' && (!Number.isInteger(slot) || slot < 1 || slot > 255 || slot === 101)) {
      showFeedback('error', 'Choose a saved slot from 1–255, excluding reserved preview slot 101.');
      return;
    }
    syncConnectionCount();
    const connectionError = validateWallConnections();
    if (connectionError) {
      showFeedback('error', connectionError);
      setStatus('Check the panel connections', 'error');
      return;
    }

    const count = panelCount();
    const connections = wallConnections.map((connection) => ({ ...connection }));
    const password = dom.panelPassword.value;
    const master = prepareArtworkCanvas();
    let completed = 0;
    let lastData = null;
    setUploading(true);
    setStatus(count > 1 ? `Sending wall to ${count} panels…` : 'Connecting to panel…', 'busy');
    showFeedback('pending', `Preparing ${count} native-resolution tile${count === 1 ? '' : 's'}. Keep this dialog open.`);
    try {
      for (let index = 0; index < count; index += 1) {
        const row = Math.floor(index / state.columns);
        const column = index % state.columns;
        const coordinates = panelCoordinates(index);
        const payload = {
          image: tilePngDataUrl(master, column, row),
          width: state.panelWidth,
          height: state.panelHeight,
          panelType: state.panelType,
          transport: state.transport,
          ...connectionPayload(connections[index]),
          password,
          mode,
          slot,
        };
        showFeedback(
          'pending',
          `Sending panel ${index + 1} of ${count} · ${coordinates.label}. ${completed} complete; keep this dialog open.`,
        );
        setStatus(`Sending panel ${index + 1}/${count} · ${coordinates.label}`, 'busy');
        lastData = await apiRequest('/api/upload', payload);
        completed += 1;
      }

      const message = count === 1
        ? lastData.message
        : mode === 'preview'
          ? `All ${count} panels are showing their tiles without saving.`
          : `All ${count} panels updated and saved to slot ${slot}.`;
      showFeedback('success', message);
      dom.outputPanel.textContent = count > 1 ? `${count} panels · last send OK` : `${lastData.panelType} · last send OK`;
      dom.confirmUpload.querySelector('span').textContent = 'Send again';
      setStatus(count > 1
        ? `Wall sent to ${count} panels${mode === 'save' ? ` · Slot ${slot}` : ' · Not saved'}`
        : mode === 'preview' ? 'Preview sent · Not saved' : `Artwork saved to slot ${lastData.slot}`);
    } catch (error) {
      const failure = count === 1
        ? error.message
        : `Panel ${completed + 1} of ${count} failed: ${error.message}${completed > 0 ? ` ${completed} earlier panel${completed === 1 ? ' was' : 's were'} already updated; retry to resend the wall.` : ''}`;
      showFeedback('error', failure);
      setStatus(completed > 0 ? `Wall partially updated · ${completed}/${count}` : 'Upload failed · See the dialog for details', 'error');
    } finally {
      setUploading(false);
      if (dom.uploadFeedback.classList.contains('success')) {
        dom.confirmUpload.querySelector('span').textContent = 'Send again';
      }
    }
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1000000) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1000000).toFixed(1)} MB`;
  }

  function gifDimensionsMatch() {
    return Boolean(gifFile && gifFile.width === state.panelWidth && gifFile.height === state.panelHeight);
  }

  function gifMetaText(file = gifFile) {
    if (!file) return '';
    let text = `${file.width} × ${file.height} · ${formatBytes(file.size)}`;
    if (file.frames) text += ` · ${file.frames} frames · ${(file.durationMs / 1000).toFixed(1)} s`;
    return text;
  }

  function renderGifAssignmentList() {
    dom.gifAssignmentList.replaceChildren();
    panelGifs.forEach((assignment, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gif-assignment';
      button.dataset.gifPanel = String(index);
      button.setAttribute('aria-pressed', String(index === selectedGifPanel));
      button.classList.toggle('active', index === selectedGifPanel);
      button.classList.toggle('has-gif', Boolean(assignment));
      const panel = document.createElement('span');
      panel.className = 'gif-assignment-panel';
      panel.textContent = `P${index + 1}`;
      const name = document.createElement('span');
      name.className = 'gif-assignment-name';
      name.textContent = assignment?.name || 'Empty';
      const marker = document.createElement('span');
      marker.className = 'gif-assignment-marker';
      marker.textContent = assignment ? 'GIF' : '—';
      button.append(panel, name, marker);
      dom.gifAssignmentList.appendChild(button);
    });
  }

  function updateGifFileUI() {
    const available = Boolean(gifFile);
    const count = assignedGifCount();
    const panelLabel = `P${selectedGifPanel + 1}`;
    dom.gifAssignmentCount.textContent = `${count} / ${panelCount()} loaded`;
    dom.clearGifHistoryButton.hidden = !hasRetainedGifHistory();
    dom.gifSelectedPanel.textContent = panelLabel;
    dom.openGifButtonLabel.textContent = `Load GIF for ${panelLabel}…`;
    dom.gifAssetLabel.textContent = `New Year assets · ${panelLabel}`;
    dom.gifAssetSelect.value = gifFile?.assetName || '';
    dom.gifCurrentFile.hidden = !available;
    dom.gifDialogTitle.textContent = available ? `GIF for ${panelLabel}` : 'GIF wall';
    if (available) {
      const metadata = gifMetaText();
      dom.gifCurrentName.textContent = gifFile.name;
      dom.gifCurrentMeta.textContent = metadata;
      dom.gifDialogFileName.textContent = gifFile.name;
      dom.gifDialogFileMeta.textContent = metadata;
      dom.gifUploadFileName.textContent = gifFile.name;
      dom.gifUploadFileMeta.textContent = metadata;
    }
    renderGifAssignmentList();
    updatePreviewUI();
  }

  function selectGifPanel(index) {
    if (state.previewing || gifUploading || gifScanning) return;
    const next = clamp(index, 0, panelCount() - 1);
    if (next !== selectedGifPanel) gifLoadGeneration += 1;
    selectedGifPanel = next;
    gifFile = panelGifs[selectedGifPanel] || null;
    dom.gifAssetSelect.value = gifFile?.assetName || '';
    updateGifFileUI();
    scheduleRender();
    setStatus(`Selected P${selectedGifPanel + 1} · ${gifFile ? gifFile.name : 'No GIF assigned'} · Local editor`);
  }

  function removeGifAssignment() {
    if (state.previewing || gifUploading || gifScanning || !panelGifs[selectedGifPanel]) return;
    gifLoadGeneration += 1;
    const before = captureGifHistory();
    panelGifs[selectedGifPanel] = null;
    gifFile = null;
    dom.gifAssetSelect.value = '';
    dom.gifPreviewImage.removeAttribute('src');
    pushHistory(before);
    updateGifFileUI();
    releaseUnusedGifPlayers();
    scheduleRender();
    setStatus(`Removed GIF from P${selectedGifPanel + 1} · Other assignments kept`);
  }

  function updateGifPreviewSize() {
    if (!gifFile || !dom.gifDialog.open) return;
    const aspect = gifFile.width / gifFile.height;
    const available = Math.max(120, dom.gifPreviewStage.clientWidth - 34);
    let width = Math.min(520, available);
    let height = width / aspect;
    if (height > 240) {
      height = 240;
      width = height * aspect;
    }
    dom.gifPreviewTarget.textContent = `P${selectedGifPanel + 1} · LOCAL`;
    dom.gifPreviewBadge.textContent = `Assigned to P${selectedGifPanel + 1} · not uploaded`;
    dom.gifPreviewSize.textContent = `${gifFile.width} × ${gifFile.height} · native`;
    dom.gifPreviewViewport.style.width = `${width}px`;
    dom.gifPreviewViewport.style.height = `${height}px`;
    dom.gifPreviewShell.style.width = `${width + 28}px`;
  }

  function updateGifTransportFields() {
    const ble = state.transport === 'ble';
    dom.gifTransport.value = state.transport;
    dom.gifBleFields.hidden = !ble;
    dom.gifWifiFields.hidden = ble;
    dom.gifBleAddress.required = ble;
    dom.gifWifiHost.required = !ble;
    dom.gifWifiPort.required = !ble;
  }

  function updateGifMode() {
    const save = dom.gifMode.value === 'save';
    const busy = gifUploading || gifScanning;
    dom.gifSlotField.hidden = !save;
    dom.gifSlotNumber.disabled = busy || !save;
    dom.gifSlotNumber.required = save && !busy;
  }

  function updateGifTarget() {
    if (!gifFile || !dom.gifUploadDialog.open) return;
    const coordinates = panelCoordinates(gifTarget);
    const size = `${state.panelWidth} × ${state.panelHeight}`;
    const matches = gifDimensionsMatch();
    dom.gifTargetPanel.value = String(gifTarget);
    dom.gifBleAddressLabel.textContent = `P${gifTarget + 1} address`;
    dom.gifTargetHelp.textContent = `P${gifTarget + 1} · ${coordinates.label} · native ${size}. The GIF must match exactly.`;
    dom.gifDimensionWarning.hidden = matches;
    if (!matches) {
      showFeedback(
        'error',
        `GIF is ${gifFile.width} × ${gifFile.height}; P${gifTarget + 1} expects ${size}. Choose a GIF tile matching this panel’s native resolution.`,
        dom.gifDimensionWarning,
      );
    }
    dom.confirmGif.disabled = gifUploading || gifScanning || !matches;
    dom.confirmGif.querySelector('span').textContent = gifUploading ? 'Sending…' : `Display on P${gifTarget + 1}`;
  }

  function refreshGifTargets() {
    if (!gifFile || !dom.gifUploadDialog.open) return;
    gifTarget = clamp(gifTarget, 0, panelCount() - 1);
    dom.gifTargetPanel.replaceChildren();
    for (let index = 0; index < panelCount(); index += 1) {
      const coordinates = panelCoordinates(index);
      const label = `P${index + 1} · ${coordinates.label} · ${state.panelWidth} × ${state.panelHeight}`;
      dom.gifTargetPanel.add(new Option(label, String(index)));
    }
    dom.gifTargetPanel.disabled = gifUploading || gifScanning;
    updateGifTarget();
  }

  function storeGifConnection() {
    const connection = wallConnections[gifTarget];
    if (!connection) return;
    connection.address = dom.gifBleAddress.value;
    connection.host = dom.gifWifiHost.value;
    connection.port = dom.gifWifiPort.value === '' ? '' : Number(dom.gifWifiPort.value);
    updateConnectionDots();
  }

  function loadGifConnection() {
    syncConnectionCount();
    const connection = wallConnections[gifTarget];
    dom.gifBleAddress.value = connection.address;
    dom.gifWifiHost.value = connection.host;
    dom.gifWifiPort.value = connection.port;
    updateGifTransportFields();
    updateGifTarget();
  }

  function selectGifTarget(index) {
    if (!dom.gifUploadDialog.open || gifUploading || gifScanning) return;
    storeGifConnection();
    gifTarget = clamp(index, 0, panelCount() - 1);
    selectedConnection = gifTarget;
    refreshGifTargets();
    loadGifConnection();
    dom.gifUploadFeedback.hidden = true;
  }

  function openGifDialog() {
    if (!gifFile || gifUploading || gifScanning || state.previewing
      || dom.uploadDialog.open || dom.gifUploadDialog.open) return;
    dom.gifPreviewImage.src = gifFile.dataUrl;
    updateGifFileUI();
    if (!dom.gifDialog.open) dom.gifDialog.showModal();
    dom.gifDialogBody.scrollTop = 0;
    setStatus(`Local GIF · P${selectedGifPanel + 1} · Assignment kept when closed · No panel contacted`);
    window.requestAnimationFrame(updateGifPreviewSize);
  }

  function openGifUploadDialog() {
    if (!gifFile || gifUploading || gifScanning || state.previewing) return;
    gifLoadGeneration += 1;
    if (dom.gifDialog.open) dom.gifDialog.close();
    gifTarget = selectedGifPanel;
    selectedConnection = gifTarget;
    dom.gifMode.value = 'preview';
    dom.gifPanelPassword.value = '';
    dom.gifUploadFeedback.hidden = true;
    updateGifMode();
    updateGifFileUI();
    if (!dom.gifUploadDialog.open) dom.gifUploadDialog.showModal();
    dom.gifUploadDialogBody.scrollTop = 0;
    refreshGifTargets();
    loadGifConnection();
    setStatus(`Upload ${gifFile.name} · Choose a target and confirm`);
  }

  function closeGifDialog() {
    if (dom.gifDialog.open) dom.gifDialog.close();
  }

  function closeGifUploadDialog() {
    if (!gifUploading && !gifScanning && dom.gifUploadDialog.open) dom.gifUploadDialog.close();
  }

  function setGifUploading(uploading) {
    gifUploading = uploading;
    const busy = uploading || gifScanning;
    dom.gifForm.setAttribute('aria-busy', String(uploading));
    dom.confirmGif.classList.toggle('is-loading', uploading);
    dom.closeGifUpload.disabled = busy;
    dom.cancelGifUpload.disabled = busy;
    dom.gifScanButton.disabled = busy;
    dom.gifTargetPanel.disabled = busy;
    dom.gifTransport.disabled = busy;
    dom.gifMode.disabled = busy;
    dom.gifBleAddress.readOnly = busy;
    dom.gifWifiHost.readOnly = busy;
    dom.gifWifiPort.readOnly = busy;
    dom.gifPanelPassword.readOnly = busy;
    dom.gifSlotNumber.readOnly = busy;
    dom.gifScanResults.disabled = busy;
    updateGifMode();
    updateGifTarget();
    updatePreviewUI();
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read the selected file'));
      reader.readAsDataURL(file);
    });
  }

  function createGifLoadContext() {
    return {
      generation: ++gifLoadGeneration,
      requestedPanel: selectedGifPanel,
      revision: wallRevision,
    };
  }

  function gifLoadContextIsCurrent(context) {
    return context.generation === gifLoadGeneration
      && context.revision === wallRevision
      && selectedGifPanel === context.requestedPanel
      && context.requestedPanel >= 0 && context.requestedPanel < panelCount()
      && !state.previewing && !state.uploading && !state.scanning
      && !gifUploading && !gifScanning
      && !dom.uploadDialog.open && !dom.gifUploadDialog.open;
  }

  async function loadGifFile(file, asset = null, context = null) {
    const loadContext = context || createGifLoadContext();
    const { generation, requestedPanel } = loadContext;
    let pendingPlayer = null;
    const isCurrent = () => gifLoadContextIsCurrent(loadContext);
    if (!file) return false;
    if (!isCurrent()) return null;
    if (!file.size || file.size > MAX_GIF_BYTES) {
      showToast(`Choose a GIF between 1 byte and ${MAX_GIF_BYTES / 1000000} MB`, 'error');
      return false;
    }
    try {
      const buffer = await file.arrayBuffer();
      if (!isCurrent()) return null;
      const bytes = new Uint8Array(buffer);
      const signature = String.fromCharCode(...bytes.slice(0, 6));
      if (signature !== 'GIF87a' && signature !== 'GIF89a') {
        throw new Error('Selected file is not a GIF87a or GIF89a file');
      }
      const headerWidth = bytes[6] | (bytes[7] << 8);
      const headerHeight = bytes[8] | (bytes[9] << 8);
      if (!headerWidth || !headerHeight || headerWidth * headerHeight > MAX_GIF_PREVIEW_PIXELS) {
        throw new Error(`GIF preview is limited to ${MAX_GIF_PREVIEW_PIXELS.toLocaleString()} pixels per frame`);
      }
      const rawDataUrl = await readFileAsDataUrl(file);
      if (!isCurrent()) return null;
      // Some operating systems give .gif files an empty or generic MIME type.
      // The signature was verified above, so normalize the upload data URL.
      const dataUrl = `data:image/gif;base64,${rawDataUrl.split(',', 2)[1]}`;
      const image = new Image();
      image.src = dataUrl;
      await image.decode();
      if (!isCurrent()) return null;
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('GIF has no readable image dimensions');
      const framePixels = image.naturalWidth * image.naturalHeight;
      if (framePixels > MAX_GIF_PREVIEW_PIXELS) {
        throw new Error(`GIF preview is limited to ${MAX_GIF_PREVIEW_PIXELS.toLocaleString()} pixels per frame`);
      }
      const retainedPixels = [...gifPlayers].reduce((total, player) => total + player.width * player.height, 0);
      if (retainedPixels + framePixels > MAX_GIF_PREVIEW_TOTAL_PIXELS) {
        throw new Error('GIF wall preview memory limit reached. Reduce current GIF sizes or choose Clear undo history to release older players.');
      }
      const assignment = {
        name: file.name || asset?.name || 'animation.gif',
        assetName: asset?.name || '',
        size: file.size,
        dataUrl,
        width: image.naturalWidth,
        height: image.naturalHeight,
        frames: asset?.frames || null,
        durationMs: asset?.durationMs || null,
        player: null,
      };
      pendingPlayer = new window.IPixelGifPlayer(assignment, buffer);
      await pendingPlayer.prepare();
      if (!isCurrent()) {
        pendingPlayer.close();
        pendingPlayer = null;
        return null;
      }
      if (pendingPlayer.delays.length > MAX_GIF_PREVIEW_FRAMES) {
        throw new Error(`GIF preview is limited to ${MAX_GIF_PREVIEW_FRAMES.toLocaleString()} frames`);
      }
      assignment.player = pendingPlayer;
      assignment.frames = pendingPlayer.delays.length;
      assignment.durationMs = pendingPlayer.durationMs;
      gifPlayers.add(pendingPlayer);
      const before = captureGifHistory();
      panelGifs[requestedPanel] = assignment;
      gifFile = assignment;
      pushHistory(before);
      dom.gifPreviewImage.src = dataUrl;
      dom.gifAssetSelect.value = asset?.name || '';
      updateGifFileUI();
      openGifDialog();
      setStatus(`Assigned ${assignment.name} to P${requestedPanel + 1} · Close and select next · No panel contacted`);
      return true;
    } catch (error) {
      if (pendingPlayer && !gifPlayers.has(pendingPlayer)) {
        try { pendingPlayer.close(); } catch (closeError) { /* Already closed. */ }
      }
      if (!isCurrent()) return null;
      dom.gifAssetSelect.value = gifFile?.assetName || '';
      showToast(error.message, 'error');
      return false;
    } finally {
      if (generation === gifLoadGeneration) dom.gifFileInput.value = '';
    }
  }

  async function loadGifAssets() {
    try {
      const response = await fetch('/api/gifs');
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Could not load GIF assets');
      gifAssets = data.gifs || [];
      dom.gifAssetSelect.replaceChildren(new Option('Choose a New Year GIF…', ''));
      for (const asset of gifAssets) {
        const label = `${asset.name} · ${asset.width}×${asset.height} · ${asset.frames}f · ${formatBytes(asset.size)}`;
        dom.gifAssetSelect.add(new Option(label, asset.name));
      }
      dom.gifAssetSelect.disabled = false;
      dom.gifAssetPicker.hidden = false;
    } catch (error) {
      gifAssets = [];
      dom.gifAssetPicker.hidden = true;
      dom.gifPickerHelp.textContent = 'Load a GIF for the selected panel. Closing keeps it; physical upload is separate.';
    }
  }

  async function loadGifAsset(name) {
    const asset = gifAssets.find((candidate) => candidate.name === name);
    if (!asset) return;
    const context = createGifLoadContext();
    const isCurrent = () => gifLoadContextIsCurrent(context);
    dom.gifAssetSelect.disabled = true;
    try {
      const response = await fetch(`/api/gif-asset?name=${encodeURIComponent(name)}`);
      if (!isCurrent()) return null;
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || `Could not load ${name}`);
      }
      const blob = await response.blob();
      if (!isCurrent()) return null;
      const file = new File([blob], asset.name, { type: 'image/gif' });
      const loaded = await loadGifFile(file, asset, context);
      if (loaded === false && isCurrent()) dom.gifAssetSelect.value = gifFile?.assetName || '';
      return loaded;
    } catch (error) {
      if (!isCurrent()) return null;
      dom.gifAssetSelect.value = gifFile?.assetName || '';
      showToast(error.message, 'error');
      return false;
    } finally {
      dom.gifAssetSelect.disabled = false;
    }
  }

  function validateGifConnection() {
    storeGifConnection();
    const connection = wallConnections[gifTarget];
    if (state.transport === 'ble') {
      if (!BLUETOOTH_ADDRESS_PATTERN.test(connection.address.trim())) {
        return `P${gifTarget + 1} needs a valid Bluetooth MAC address or device UUID`;
      }
      return '';
    }
    const port = Number(connection.port);
    if (!validWifiHost(connection.host.trim()) || !Number.isInteger(port) || port < 1 || port > 65535) {
      return `P${gifTarget + 1} needs a valid WiFi host and a port from 1–65535`;
    }
    return '';
  }

  async function submitGif(event) {
    event.preventDefault();
    if (!dom.gifUploadDialog.open || gifUploading || gifScanning || !gifFile) return;
    if (!gifDimensionsMatch()) {
      updateGifTarget();
      setStatus('GIF dimensions do not match the target panel', 'error');
      return;
    }
    const mode = dom.gifMode.value;
    const slot = mode === 'save' ? Number(dom.gifSlotNumber.value) : null;
    if (mode === 'save' && (!Number.isInteger(slot) || slot < 1 || slot > 255 || slot === 101)) {
      showFeedback('error', 'Choose a saved slot from 1–255, excluding reserved preview slot 101.', dom.gifUploadFeedback);
      return;
    }
    const connectionError = validateGifConnection();
    if (connectionError) {
      showFeedback('error', connectionError, dom.gifUploadFeedback);
      setStatus('Check the GIF target connection', 'error');
      return;
    }

    const target = gifTarget;
    const connection = { ...wallConnections[target] };
    const payload = {
      gif: gifFile.dataUrl,
      width: state.panelWidth,
      height: state.panelHeight,
      panelType: state.panelType,
      transport: state.transport,
      ...connectionPayload(connection),
      password: dom.gifPanelPassword.value,
      mode,
      slot,
    };
    setGifUploading(true);
    setStatus(`Sending GIF to P${target + 1}…`, 'busy');
    showFeedback(
      'pending',
      `Connecting to P${target + 1} and sending ${gifFile.name} (${formatBytes(gifFile.size)}). Keep this dialog open.`,
      dom.gifUploadFeedback,
    );
    try {
      const data = await apiRequest('/api/upload-gif', payload);
      if (data.frames) {
        gifFile.frames = data.frames;
        gifFile.durationMs = data.durationMs;
        updateGifFileUI();
      }
      const metadata = data.frames ? ` · ${data.frames} frames · ${(data.durationMs / 1000).toFixed(1)} s` : '';
      showFeedback('success', `${data.message}${metadata}`, dom.gifUploadFeedback);
      dom.confirmGif.querySelector('span').textContent = 'Display again';
      setStatus(`GIF looping on P${target + 1}${mode === 'save' ? ` · Slot ${data.slot}` : ' · Not saved'}`);
    } catch (error) {
      showFeedback('error', error.message, dom.gifUploadFeedback);
      setStatus(`GIF upload to P${target + 1} failed`, 'error');
    } finally {
      setGifUploading(false);
      if (dom.gifUploadFeedback.classList.contains('success')) {
        dom.confirmGif.querySelector('span').textContent = 'Display again';
      }
    }
  }

  async function scanGifPanels() {
    if (!dom.gifUploadDialog.open || gifUploading || gifScanning) return;
    gifScanning = true;
    setGifUploading(false);
    dom.gifScanButton.classList.add('is-loading');
    showFeedback('pending', `Scanning for a panel for P${gifTarget + 1}…`, dom.gifUploadFeedback);
    try {
      const data = await apiRequest('/api/scan', { seconds: 5 });
      dom.gifScanResults.replaceChildren(new Option('Choose a discovered panel', ''));
      for (const panel of data.panels) {
        const label = `${panel.name || 'iPixel'} · ${panel.address} · ${panel.size} · ${panel.rssi} dBm`;
        dom.gifScanResults.add(new Option(label, panel.address));
      }
      const found = data.panels.length > 0;
      dom.gifScanResults.hidden = !found;
      dom.gifScanResultsLabel.hidden = !found;
      showFeedback(
        found ? 'success' : 'error',
        found ? `${data.panels.length} panel${data.panels.length === 1 ? '' : 's'} found. Choose one for P${gifTarget + 1}.` : 'No LED_BLE panels found. Power on the panel and disconnect the phone app.',
        dom.gifUploadFeedback,
      );
    } catch (error) {
      showFeedback('error', error.message, dom.gifUploadFeedback);
    } finally {
      gifScanning = false;
      dom.gifScanButton.classList.remove('is-loading');
      setGifUploading(false);
    }
  }

  async function loadPanelPresets() {
    try {
      const response = await fetch('/api/panels');
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || 'Could not load panel profiles');
      state.presets = data.panels;
      dom.panelPreset.replaceChildren();
      for (const panel of data.panels) {
        const label = `${panel.width} × ${panel.height} · Type ${panel.typeLabel}`;
        dom.panelPreset.add(new Option(label, `${panel.type}:${panel.width}:${panel.height}`));
      }
      dom.panelPreset.add(new Option('Custom size', 'custom'));
      syncPanelControls();
      setStatus(`Ready to draw · ${data.panels.length} panel profiles loaded`);
    } catch (error) {
      setStatus('Drawing is available, but panel profiles could not be loaded', 'error');
    }
  }

  document.querySelectorAll('[data-tool]').forEach((button) => {
    button.addEventListener('click', () => {
      if (state.gifSelecting) setGifSelecting(false);
      setTool(button.dataset.tool);
    });
  });
  document.querySelectorAll('[data-color]').forEach((button) => {
    button.addEventListener('click', () => setColor(Number.parseInt(button.dataset.color.slice(1), 16)));
  });
  dom.colorPicker.addEventListener('input', () => setColor(Number.parseInt(dom.colorPicker.value.slice(1), 16)));
  dom.colorHex.addEventListener('change', () => {
    const value = dom.colorHex.value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(value)) setColor(Number.parseInt(value.slice(1), 16));
    else {
      dom.colorHex.value = hexColor(state.color).toUpperCase();
      showToast('Enter a six-digit hex color, for example #C7F464', 'error');
    }
  });
  dom.colorHex.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') dom.colorHex.blur();
  });
  dom.brightness.addEventListener('input', updateBrightness);
  dom.gridToggle.addEventListener('change', () => {
    state.showGrid = dom.gridToggle.checked;
    scheduleRender();
  });
  dom.undoButton.addEventListener('click', undo);
  dom.redoButton.addEventListener('click', redo);
  dom.clearButton.addEventListener('click', clearCanvas);
  dom.previewButton.addEventListener('click', () => setPreviewing(!state.previewing));
  dom.stopPreviewButton.addEventListener('click', () => setPreviewing(false));
  dom.startGifPreviewHeaderButton.addEventListener('click', startGifPreview);
  dom.startGifPreviewButton.addEventListener('click', startGifPreview);
  dom.exportButton.addEventListener('click', exportPng);
  dom.exportButtonSecondary.addEventListener('click', exportPng);
  dom.sendButton.addEventListener('click', openUpload);
  dom.closeUpload.addEventListener('click', closeUpload);
  dom.cancelUpload.addEventListener('click', closeUpload);
  dom.uploadDialog.addEventListener('cancel', (event) => {
    if (state.uploading || state.scanning) event.preventDefault();
  });
  dom.bleTab.addEventListener('click', () => setTransport('ble'));
  dom.wifiTab.addEventListener('click', () => setTransport('wifi'));
  dom.scanButton.addEventListener('click', scanForPanels);
  dom.scanResults.addEventListener('change', () => {
    if (!dom.scanResults.value) return;
    dom.bleAddress.value = dom.scanResults.value;
    storeActiveConnection();
    updateConnectionDots();
    const option = dom.scanResults.selectedOptions[0].textContent;
    showFeedback('pending', `Selected ${option} for panel ${selectedConnection + 1}. Its type and size are verified before upload.`);
  });
  for (const input of [dom.bleAddress, dom.wifiHost, dom.wifiPort]) {
    input.addEventListener('input', () => {
      storeActiveConnection();
      updateConnectionDots();
    });
  }
  dom.uploadForm.querySelectorAll('input[name="destination"]').forEach((input) => {
    input.addEventListener('change', updateDestination);
  });
  dom.uploadForm.addEventListener('submit', submitUpload);
  document.querySelectorAll('[data-wall-action]').forEach((button) => {
    button.addEventListener('click', () => changeWallLayout(button.dataset.wallAction));
  });

  dom.gifSelectModeButton.addEventListener('click', () => setGifSelecting(!state.gifSelecting));
  dom.gifAssignmentList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gif-panel]');
    if (button) selectGifPanel(Number(button.dataset.gifPanel));
  });
  dom.removeGifButton.addEventListener('click', removeGifAssignment);
  dom.clearGifHistoryButton.addEventListener('click', clearHistoryAndReleaseGifs);
  dom.openGifButton.addEventListener('click', () => {
    gifLoadGeneration += 1;
    dom.gifFileInput.click();
  });
  dom.reopenGifButton.addEventListener('click', () => {
    gifLoadGeneration += 1;
    openGifDialog();
  });
  dom.uploadGifButton.addEventListener('click', openGifUploadDialog);
  dom.openGifUploadButton.addEventListener('click', openGifUploadDialog);
  dom.gifFileInput.addEventListener('change', () => loadGifFile(dom.gifFileInput.files[0]));
  dom.gifAssetSelect.addEventListener('change', () => loadGifAsset(dom.gifAssetSelect.value));
  dom.closeGif.addEventListener('click', closeGifDialog);
  dom.cancelGif.addEventListener('click', closeGifDialog);
  dom.closeGifUpload.addEventListener('click', closeGifUploadDialog);
  dom.cancelGifUpload.addEventListener('click', closeGifUploadDialog);
  dom.gifUploadDialog.addEventListener('cancel', (event) => {
    if (gifUploading || gifScanning) event.preventDefault();
  });
  dom.gifTargetPanel.addEventListener('change', () => selectGifTarget(Number(dom.gifTargetPanel.value)));
  dom.gifTransport.addEventListener('change', () => {
    storeGifConnection();
    setTransport(dom.gifTransport.value);
    updateGifTransportFields();
    dom.gifUploadFeedback.hidden = true;
  });
  dom.gifMode.addEventListener('change', () => {
    updateGifMode();
    dom.gifUploadFeedback.hidden = true;
  });
  for (const input of [dom.gifBleAddress, dom.gifWifiHost, dom.gifWifiPort]) {
    input.addEventListener('input', storeGifConnection);
  }
  dom.gifScanButton.addEventListener('click', scanGifPanels);
  dom.gifScanResults.addEventListener('change', () => {
    if (!dom.gifScanResults.value) return;
    dom.gifBleAddress.value = dom.gifScanResults.value;
    storeGifConnection();
    showFeedback('pending', `Assigned ${dom.gifScanResults.value} to P${gifTarget + 1}.`, dom.gifUploadFeedback);
  });
  dom.gifForm.addEventListener('submit', submitGif);

  dom.panelPreset.addEventListener('change', () => {
    if (dom.panelPreset.value === 'custom') return;
    const [type, width, height] = dom.panelPreset.value.split(':').map(Number);
    resizePanel(width, height, type);
  });
  for (const input of [dom.panelWidth, dom.panelHeight]) {
    input.addEventListener('change', () => {
      resizePanel(Number(dom.panelWidth.value), Number(dom.panelHeight.value), null);
    });
  }

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const editing = target instanceof HTMLElement
      && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
    if (dom.uploadDialog.open || dom.gifDialog.open || dom.gifUploadDialog.open) return;
    if (state.previewing) {
      if (event.key === 'Escape') setPreviewing(false);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !editing) {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y' && !editing) {
      event.preventDefault();
      redo();
      return;
    }
    if (event.key === 'Escape' && state.gifSelecting) {
      setGifSelecting(false);
      return;
    }
    if (editing || state.previewing || event.ctrlKey || event.metaKey || event.altKey) return;
    const tools = { b: 'pencil', e: 'eraser', l: 'line', r: 'rectangle', g: 'fill' };
    const tool = tools[event.key.toLowerCase()];
    if (tool) {
      if (state.gifSelecting) setGifSelecting(false);
      setTool(tool);
    }
  });

  window.addEventListener('resize', queueFit);
  window.addEventListener('resize', updateGifPreviewSize);
  window.addEventListener('beforeunload', () => {
    stopGifPlayback();
    for (const player of gifPlayers) player.close();
  });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(queueFit);
    observer.observe(dom.canvasScroll);
  }

  syncPanelControls();
  setColor(state.color);
  setTool(state.tool);
  updateBrightness();
  updateDestination();
  setTransport('ble');
  updateGifMode();
  updateGifTransportFields();
  updateHistoryButtons();
  queueFit();
  render();
  loadPanelPresets();
  loadGifAssets();
})();
