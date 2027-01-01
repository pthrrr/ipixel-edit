(() => {
  'use strict';

  function normalizeDelay(delay) {
    return Number.isFinite(delay) && delay > 0 ? delay : 100;
  }

  // Read frame delays without decoding pixel data. ImageDecoder supplies frames;
  // this small parser supplies the shared playback timeline, including for GIFs
  // whose frames have different durations.
  function parseGifTimeline(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.length < 13) throw new Error('GIF header is incomplete');
    const signature = String.fromCharCode(...bytes.slice(0, 6));
    if (signature !== 'GIF87a' && signature !== 'GIF89a') throw new Error('Not a GIF file');

    let offset = 13;
    const globalPacked = bytes[10];
    if (globalPacked & 0x80) offset += 3 * (1 << ((globalPacked & 0x07) + 1));
    const delays = [];
    let pendingDelay = null;

    function skipSubblocks() {
      while (true) {
        if (offset >= bytes.length) throw new Error('GIF data is incomplete');
        const size = bytes[offset];
        offset += 1;
        if (size === 0) return;
        offset += size;
        if (offset > bytes.length) throw new Error('GIF data is incomplete');
      }
    }

    while (offset < bytes.length) {
      const marker = bytes[offset];
      if (marker === 0x3B) break; // Trailer
      if (marker === 0x00) { // Optional padding
        offset += 1;
        continue;
      }
      if (marker === 0x21) { // Extension
        if (offset + 2 > bytes.length) throw new Error('GIF extension is incomplete');
        const label = bytes[offset + 1];
        offset += 2;
        if (label === 0xF9) { // Graphic Control Extension
          if (offset + 6 > bytes.length || bytes[offset] !== 4) {
            throw new Error('GIF frame timing is invalid');
          }
          pendingDelay = view.getUint16(offset + 2, true) * 10;
        }
        skipSubblocks();
        continue;
      }
      if (marker === 0x2C) { // Image descriptor
        if (offset + 10 > bytes.length) throw new Error('GIF frame is incomplete');
        const localPacked = bytes[offset + 9];
        offset += 10;
        if (localPacked & 0x80) offset += 3 * (1 << ((localPacked & 0x07) + 1));
        if (offset >= bytes.length) throw new Error('GIF frame is incomplete');
        offset += 1; // LZW minimum code size
        skipSubblocks();
        delays.push(normalizeDelay(pendingDelay));
        pendingDelay = null;
        continue;
      }
      throw new Error(`Unsupported GIF block 0x${marker.toString(16)}`);
    }

    if (!delays.length) throw new Error('GIF contains no image frames');
    return {
      delays,
      durationMs: delays.reduce((total, delay) => total + delay, 0),
    };
  }

  class GifFramePlayer {
    constructor(source, buffer) {
      if (!source || !source.dataUrl || !source.width || !source.height) {
        throw new Error('A decoded GIF source is required');
      }
      this.source = source;
      this.buffer = buffer;
      this.width = source.width;
      this.height = source.height;
      this.mode = 'loading';
      this.decoder = null;
      this.decoderError = null;
      this.nativeImage = null;
      this.pending = null;
      this.currentIndex = -1;
      this.requestedIndex = 0;
      this.posterCanvas = document.createElement('canvas');
      this.frameCanvas = document.createElement('canvas');
      for (const canvas of [this.posterCanvas, this.frameCanvas]) {
        canvas.width = this.width;
        canvas.height = this.height;
      }
      this.setTimeline([100]);
    }

    setTimeline(delays) {
      const source = delays.length ? delays : [100];
      this.delays = source.map(normalizeDelay);
      this.starts = [];
      this.durationMs = 0;
      for (const delay of this.delays) {
        this.starts.push(this.durationMs);
        this.durationMs += delay;
      }
    }

    paintFrame(frame) {
      const context = this.frameCanvas.getContext('2d', { alpha: false });
      context.globalAlpha = 1;
      context.fillStyle = '#000';
      context.fillRect(0, 0, this.width, this.height);
      context.drawImage(frame, 0, 0, this.width, this.height);
    }

    async prepare() {
      try {
        this.setTimeline(parseGifTimeline(this.buffer).delays);
      } catch (error) {
        // The browser image decoder below remains a fallback for unusual but
        // playable GIF files. Asset metadata provides a useful frame count.
        const count = Math.max(1, this.source.frames || 1);
        this.setTimeline(Array.from({ length: count }, () => 100));
      }

      if (typeof window.ImageDecoder === 'function' && this.buffer) {
        try {
          this.decoder = new window.ImageDecoder({ data: this.buffer, type: 'image/gif' });
          await this.decoder.tracks.ready;
          const track = this.decoder.tracks.selectedTrack;
          if (!track) throw new Error('GIF decoder has no selected track');
          await track.ready;
          const frameCount = track.frameCount || this.delays.length;
          if (frameCount !== this.delays.length) {
            const delays = Array.from({ length: frameCount }, (_, index) => this.delays[index] ?? 100);
            this.setTimeline(delays);
          }
          const result = await this.decoder.decode({ frameIndex: 0 });
          try {
            this.paintFrame(result.image);
            const poster = this.posterCanvas.getContext('2d', { alpha: false });
            poster.drawImage(this.frameCanvas, 0, 0);
          } finally {
            result.image.close();
          }
          this.mode = 'frames';
          this.currentIndex = 0;
          this.requestedIndex = 0;
          this.buffer = null;
          return this;
        } catch (error) {
          this.decoderError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
          try { if (this.decoder) this.decoder.close(); } catch (closeError) { /* Already closed. */ }
          this.decoder = null;
        }
      }

      // Safari/Firefox fallback: native GIFs are restarted together by the
      // global preview. The frame-decoder path above provides exact seeking.
      this.buffer = null;
      const image = new Image();
      image.src = this.source.dataUrl;
      await image.decode();
      this.nativeImage = image;
      this.mode = 'native';
      this.currentIndex = 0;
      const poster = this.posterCanvas.getContext('2d', { alpha: false });
      poster.fillStyle = '#000';
      poster.fillRect(0, 0, this.width, this.height);
      poster.drawImage(image, 0, 0, this.width, this.height);
      return this;
    }

    frameIndexAt(elapsedMs) {
      if (this.delays.length === 1 || !this.durationMs) return 0;
      const time = ((elapsedMs % this.durationMs) + this.durationMs) % this.durationMs;
      let low = 0;
      let high = this.starts.length - 1;
      let answer = 0;
      while (low <= high) {
        const middle = (low + high) >> 1;
        if (this.starts[middle] <= time) {
          answer = middle;
          low = middle + 1;
        } else {
          high = middle - 1;
        }
      }
      return answer;
    }

    async requestFrame(index) {
      if (this.mode !== 'frames') return false;
      const next = Math.max(0, Math.min(this.delays.length - 1, Math.round(index)));
      this.requestedIndex = next;
      if (this.pending || next === this.currentIndex) return false;
      const pending = (async () => {
        let changed = false;
        while (this.requestedIndex !== this.currentIndex) {
          const frameIndex = this.requestedIndex;
          const result = await this.decoder.decode({ frameIndex });
          try {
            this.paintFrame(result.image);
          } finally {
            result.image.close();
          }
          this.currentIndex = frameIndex;
          changed = true;
        }
        return changed;
      })();
      this.pending = pending;
      try {
        return await pending;
      } finally {
        if (this.pending === pending) this.pending = null;
      }
    }

    async restart() {
      if (this.pending) {
        try { await this.pending; } catch (error) { /* A new restart can recover. */ }
      }
      this.requestedIndex = 0;
      if (this.mode === 'frames') {
        this.currentIndex = -1;
        await this.requestFrame(0);
        return true;
      }
      if (this.mode === 'native') {
        const image = new Image();
        image.src = this.source.dataUrl;
        this.nativeImage = image;
        await image.decode();
        this.currentIndex = 0;
        return true;
      }
      return false;
    }

    draw(context, rectangle, poster = false) {
      const image = poster
        ? this.posterCanvas
        : this.mode === 'native' ? this.nativeImage : this.frameCanvas;
      if (!image || (this.mode === 'native' && !poster && !image.complete)) return;
      const scale = Math.min(rectangle.width / this.width, rectangle.height / this.height);
      if (!Number.isFinite(scale) || scale <= 0) return;
      const width = this.width * scale;
      const height = this.height * scale;
      const x = rectangle.x + (rectangle.width - width) / 2;
      const y = rectangle.y + (rectangle.height - height) / 2;
      context.drawImage(image, x, y, width, height);
    }

    close() {
      try { if (this.decoder) this.decoder.close(); } catch (error) { /* Already closed. */ }
      this.decoder = null;
      this.nativeImage = null;
      this.buffer = null;
      this.mode = 'closed';
    }
  }

  window.IPixelGifPlayer = GifFramePlayer;
  window.IPixelGifParseTimeline = parseGifTimeline;
})();
