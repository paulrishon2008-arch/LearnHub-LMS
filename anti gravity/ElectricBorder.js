/* ==========================================================================
   ElectricBorder — Vanilla JS port of the React Bits ElectricBorder component
   Inspired by @BalintFerenczy: https://codepen.io/BalintFerenczy/pen/KwdoyEN
   ========================================================================== */

(function (global) {
  'use strict';

  class ElectricBorder {
    constructor(element, options) {
      options = options || {};
      this.element      = element;
      this.color        = options.color        !== undefined ? options.color        : '#5227FF';
      this.speed        = options.speed        !== undefined ? options.speed        : 1;
      this.chaos        = options.chaos        !== undefined ? options.chaos        : 0.12;
      this.borderRadius = options.borderRadius !== undefined ? options.borderRadius : 24;

      this._time          = 0;
      this._lastFrameTime = 0;
      this._animId        = null;
      this._canvas        = null;
      this._ctx           = null;
      this._resizeObs     = null;

      this._build();
      this._startAnimation();
    }

    // -------------------------------------------------------------------------
    // DOM Construction
    // -------------------------------------------------------------------------
    _build() {
      const el = this.element;

      // Mark host element
      el.classList.add('electric-border');
      el.style.setProperty('--electric-border-color', this.color);
      el.style.borderRadius = this.borderRadius + 'px';
      el.style.position     = 'relative';
      el.style.overflow     = 'visible';
      el.style.isolation    = 'isolate';

      // Canvas container (centered, overflows the box)
      const canvasWrap = document.createElement('div');
      canvasWrap.className = 'eb-canvas-container';

      this._canvas = document.createElement('canvas');
      this._canvas.className = 'eb-canvas';
      canvasWrap.appendChild(this._canvas);

      // Glow layer stack
      const layers = document.createElement('div');
      layers.className = 'eb-layers';
      layers.innerHTML =
        '<div class="eb-glow-1"></div>' +
        '<div class="eb-glow-2"></div>' +
        '<div class="eb-background-glow"></div>';

      // Wrap existing children in content div (keeps z-stacking clean)
      const content = document.createElement('div');
      content.className = 'eb-content';
      // Move all existing children into .eb-content
      while (el.firstChild) {
        content.appendChild(el.firstChild);
      }

      // Re-insert in correct stacking order
      el.appendChild(canvasWrap);
      el.appendChild(layers);
      el.appendChild(content);

      this._ctx = this._canvas.getContext('2d');
    }

    // -------------------------------------------------------------------------
    // Noise helpers (direct ports of the React component's functions)
    // -------------------------------------------------------------------------
    _random(x) {
      return ((Math.sin(x * 12.9898) * 43758.5453) % 1);
    }

    _noise2D(x, y) {
      const i  = Math.floor(x);
      const j  = Math.floor(y);
      const fx = x - i;
      const fy = y - j;

      const a  = this._random(i      + j       * 57);
      const b  = this._random(i + 1  + j       * 57);
      const c  = this._random(i      + (j + 1) * 57);
      const d  = this._random(i + 1  + (j + 1) * 57);

      const ux = fx * fx * (3.0 - 2.0 * fx);
      const uy = fy * fy * (3.0 - 2.0 * fy);

      return a * (1 - ux) * (1 - uy)
           + b * ux       * (1 - uy)
           + c * (1 - ux) * uy
           + d * ux       * uy;
    }

    _octavedNoise(x, octaves, lacunarity, gain, baseAmplitude, baseFrequency, time, seed, baseFlatness) {
      let y = 0, amplitude = baseAmplitude, frequency = baseFrequency;
      for (let i = 0; i < octaves; i++) {
        const octAmp = (i === 0) ? amplitude * baseFlatness : amplitude;
        y += octAmp * this._noise2D(frequency * x + seed * 100, time * frequency * 0.3);
        frequency *= lacunarity;
        amplitude *= gain;
      }
      return y;
    }

    _getCornerPoint(cx, cy, r, startAngle, arcLength, progress) {
      const angle = startAngle + progress * arcLength;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    }

    _getRoundedRectPoint(t, left, top, width, height, radius) {
      const sw  = width  - 2 * radius;
      const sh  = height - 2 * radius;
      const ca  = (Math.PI * radius) / 2;
      const tot = 2 * sw + 2 * sh + 4 * ca;
      const d   = t * tot;
      let   acc = 0;

      // Top edge
      if (d <= acc + sw) {
        return { x: left + radius + (d - acc) / sw * sw, y: top };
      }
      acc += sw;

      // Top-right corner
      if (d <= acc + ca) {
        return this._getCornerPoint(left + width - radius, top + radius,          radius, -Math.PI / 2, Math.PI / 2, (d - acc) / ca);
      }
      acc += ca;

      // Right edge
      if (d <= acc + sh) {
        return { x: left + width, y: top + radius + (d - acc) / sh * sh };
      }
      acc += sh;

      // Bottom-right corner
      if (d <= acc + ca) {
        return this._getCornerPoint(left + width - radius, top + height - radius, radius, 0,            Math.PI / 2, (d - acc) / ca);
      }
      acc += ca;

      // Bottom edge
      if (d <= acc + sw) {
        return { x: left + width - radius - (d - acc) / sw * sw, y: top + height };
      }
      acc += sw;

      // Bottom-left corner
      if (d <= acc + ca) {
        return this._getCornerPoint(left + radius,          top + height - radius, radius, Math.PI / 2,  Math.PI / 2, (d - acc) / ca);
      }
      acc += ca;

      // Left edge
      if (d <= acc + sh) {
        return { x: left, y: top + height - radius - (d - acc) / sh * sh };
      }
      acc += sh;

      // Top-left corner
      return this._getCornerPoint(left + radius, top + radius, radius, Math.PI, Math.PI / 2, (d - acc) / ca);
    }

    // -------------------------------------------------------------------------
    // Canvas size management
    // -------------------------------------------------------------------------
    _updateSize() {
      const canvas  = this._canvas;
      const ctx     = this._ctx;
      const el      = this.element;
      const OFFSET  = 60; // canvas overflows the card by this amount on each side

      const rect   = el.getBoundingClientRect();
      const width  = rect.width  + OFFSET * 2;
      const height = rect.height + OFFSET * 2;
      const dpr    = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width  = width  * dpr;
      canvas.height = height * dpr;
      canvas.style.width  = width  + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);

      return { width, height, dpr };
    }

    // -------------------------------------------------------------------------
    // Animation loop
    // -------------------------------------------------------------------------
    _startAnimation() {
      const OFFSET      = 60;
      const OCTAVES     = 10;
      const LACUNARITY  = 1.6;
      const GAIN        = 0.7;
      const FREQUENCY   = 10;
      const FLATNESS    = 0;
      const DISPLACEMENT= 60;

      let { width, height, dpr: lastDpr } = this._updateSize();

      // ResizeObserver keeps canvas in sync with card size
      if (typeof ResizeObserver !== 'undefined') {
        this._resizeObs = new ResizeObserver(() => {
          const s = this._updateSize();
          width  = s.width;
          height = s.height;
          lastDpr = s.dpr;
        });
        this._resizeObs.observe(this.element);
      }

      const draw = (currentTime) => {
        const canvas = this._canvas;
        const ctx    = this._ctx;
        if (!canvas || !ctx) return;

        // Detect DPR change
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (dpr !== lastDpr) {
          const s = this._updateSize();
          width = s.width; height = s.height; lastDpr = s.dpr;
        }

        // Advance time
        const deltaTime    = (currentTime - this._lastFrameTime) / 1000;
        this._time        += deltaTime * this.speed;
        this._lastFrameTime = currentTime;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.scale(dpr, dpr);

        // Drawing style
        ctx.strokeStyle = this.color;
        ctx.lineWidth   = 2;
        ctx.lineCap     = 'round';
        ctx.lineJoin    = 'round';

        // Apply glow effect directly on canvas context
        ctx.shadowColor = this.color;
        ctx.shadowBlur  = 8;

        const left        = OFFSET;
        const top         = OFFSET;
        const borderWidth = width  - 2 * OFFSET;
        const borderHeight= height - 2 * OFFSET;
        const maxRadius   = Math.min(borderWidth, borderHeight) / 2;
        const radius      = Math.min(this.borderRadius, maxRadius);
        const perim       = 2 * (borderWidth + borderHeight) + 2 * Math.PI * radius;
        const samples     = Math.floor(perim / 2);

        ctx.beginPath();

        for (let i = 0; i <= samples; i++) {
          const t   = i / samples;
          const pt  = this._getRoundedRectPoint(t, left, top, borderWidth, borderHeight, radius);

          const xn  = this._octavedNoise(t * 8, OCTAVES, LACUNARITY, GAIN, this.chaos, FREQUENCY, this._time, 0, FLATNESS);
          const yn  = this._octavedNoise(t * 8, OCTAVES, LACUNARITY, GAIN, this.chaos, FREQUENCY, this._time, 1, FLATNESS);

          const px  = pt.x + xn * DISPLACEMENT;
          const py  = pt.y + yn * DISPLACEMENT;

          if (i === 0) ctx.moveTo(px, py);
          else         ctx.lineTo(px, py);
        }

        ctx.closePath();
        ctx.stroke();

        this._animId = requestAnimationFrame(draw);
      };

      this._animId = requestAnimationFrame(draw);
    }

    // -------------------------------------------------------------------------
    // Cleanup
    // -------------------------------------------------------------------------
    destroy() {
      if (this._animId)   cancelAnimationFrame(this._animId);
      if (this._resizeObs) this._resizeObs.disconnect();
      this._animId    = null;
      this._resizeObs = null;
    }
  }

  global.ElectricBorder = ElectricBorder;

})(window);
