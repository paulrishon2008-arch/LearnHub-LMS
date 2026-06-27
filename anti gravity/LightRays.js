/* ==========================================================================
   LightRays — Vanilla JS / Raw WebGL port of the React Bits LightRays component
   No external dependencies — uses raw WebGL.
   ========================================================================== */

(function (global) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shaders (identical to the React component)
  // ---------------------------------------------------------------------------
  const VERT = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const FRAG = `precision highp float;

uniform float iTime;
uniform vec2  iResolution;

uniform vec2  rayPos;
uniform vec2  rayDir;
uniform vec3  raysColor;
uniform float raysSpeed;
uniform float lightSpread;
uniform float rayLength;
uniform float pulsating;
uniform float fadeDistance;
uniform float saturation;
uniform vec2  mousePos;
uniform float mouseInfluence;
uniform float noiseAmount;
uniform float distortion;

varying vec2 vUv;

float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

float rayStrength(vec2 raySource, vec2 rayRefDirection, vec2 coord,
                  float seedA, float seedB, float speed) {
  vec2 sourceToCoord = coord - raySource;
  vec2 dirNorm = normalize(sourceToCoord);
  float cosAngle = dot(dirNorm, rayRefDirection);

  float distortedAngle = cosAngle + distortion * sin(iTime * 2.0 + length(sourceToCoord) * 0.01) * 0.2;
  
  float spreadFactor = pow(max(distortedAngle, 0.0), 1.0 / max(lightSpread, 0.001));

  float distance = length(sourceToCoord);
  float maxDistance = iResolution.x * rayLength;
  float lengthFalloff = clamp((maxDistance - distance) / maxDistance, 0.0, 1.0);
  
  float fadeFalloff = clamp((iResolution.x * fadeDistance - distance) / (iResolution.x * fadeDistance), 0.5, 1.0);
  float pulse = pulsating > 0.5 ? (0.8 + 0.2 * sin(iTime * speed * 3.0)) : 1.0;

  float baseStrength = clamp(
    (0.45 + 0.15 * sin(distortedAngle * seedA + iTime * speed)) +
    (0.3 + 0.2 * cos(-distortedAngle * seedB + iTime * speed)),
    0.0, 1.0
  );

  return baseStrength * lengthFalloff * fadeFalloff * spreadFactor * pulse;
}

void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 coord = vec2(fragCoord.x, iResolution.y - fragCoord.y);
  
  vec2 finalRayDir = rayDir;
  if (mouseInfluence > 0.0) {
    vec2 mouseScreenPos = mousePos * iResolution.xy;
    vec2 mouseDirection = normalize(mouseScreenPos - rayPos);
    finalRayDir = normalize(mix(rayDir, mouseDirection, mouseInfluence));
  }

  vec4 rays1 = vec4(1.0) *
               rayStrength(rayPos, finalRayDir, coord, 36.2214, 21.11349,
                           1.5 * raysSpeed);
  vec4 rays2 = vec4(1.0) *
               rayStrength(rayPos, finalRayDir, coord, 22.3991, 18.0234,
                           1.1 * raysSpeed);

  fragColor = rays1 * 0.5 + rays2 * 0.4;

  if (noiseAmount > 0.0) {
    float n = noise(coord * 0.01 + iTime * 0.1);
    fragColor.rgb *= (1.0 - noiseAmount + noiseAmount * n);
  }

  float brightness = 1.0 - (coord.y / iResolution.y);
  fragColor.x *= 0.1 + brightness * 0.8;
  fragColor.y *= 0.3 + brightness * 0.6;
  fragColor.z *= 0.5 + brightness * 0.5;

  if (saturation != 1.0) {
    float gray = dot(fragColor.rgb, vec3(0.299, 0.587, 0.114));
    fragColor.rgb = mix(vec3(gray), fragColor.rgb, saturation);
  }

  fragColor.rgb *= raysColor;
}

void main() {
  vec4 color;
  mainImage(color, gl_FragCoord.xy);
  gl_FragColor  = color;
}`;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function hexToRgb(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m
      ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255]
      : [1, 1, 1];
  }

  function getAnchorAndDir(origin, w, h) {
    var outside = 0.2;
    switch (origin) {
      case 'top-left':
        return { anchor: [0, -outside * h], dir: [0, 1] };
      case 'top-right':
        return { anchor: [w, -outside * h], dir: [0, 1] };
      case 'left':
        return { anchor: [-outside * w, 0.5 * h], dir: [1, 0] };
      case 'right':
        return { anchor: [(1 + outside) * w, 0.5 * h], dir: [-1, 0] };
      case 'bottom-left':
        return { anchor: [0, (1 + outside) * h], dir: [0, -1] };
      case 'bottom-center':
        return { anchor: [0.5 * w, (1 + outside) * h], dir: [0, -1] };
      case 'bottom-right':
        return { anchor: [w, (1 + outside) * h], dir: [0, -1] };
      default: // "top-center"
        return { anchor: [0.5 * w, -outside * h], dir: [0, 1] };
    }
  }

  // ---------------------------------------------------------------------------
  // LightRays class
  // ---------------------------------------------------------------------------
  class LightRays {
    constructor(container, options) {
      options = options || {};
      this.container      = container;
      this.raysOrigin     = options.raysOrigin     || 'top-center';
      this.raysColor      = options.raysColor      || '#ffffff';
      this.raysSpeed      = options.raysSpeed      !== undefined ? options.raysSpeed      : 1;
      this.lightSpread    = options.lightSpread    !== undefined ? options.lightSpread    : 0.5;
      this.rayLength      = options.rayLength      !== undefined ? options.rayLength      : 1.0;
      this.pulsating      = options.pulsating      !== undefined ? options.pulsating      : false;
      this.fadeDistance   = options.fadeDistance   !== undefined ? options.fadeDistance   : 1.0;
      this.saturation     = options.saturation     !== undefined ? options.saturation     : 1.0;
      this.followMouse    = options.followMouse    !== undefined ? options.followMouse    : false;
      this.mouseInfluence = options.mouseInfluence !== undefined ? options.mouseInfluence : 0.5;
      this.noiseAmount    = options.noiseAmount    !== undefined ? options.noiseAmount    : 0.0;
      this.distortion     = options.distortion     !== undefined ? options.distortion     : 0.0;

      this._animId        = null;
      this._gl            = null;
      this._locs          = null;
      this._canvas        = null;
      this._visible       = false;
      this._observer      = null;
      this._handleResize  = null;
      this._handleMouseMove = null;

      this.mouse          = { x: 0.5, y: 0.5 };
      this.smoothMouse    = { x: 0.5, y: 0.5 };

      this._setupVisibilityObserver();
      this._init();
    }

    // -------------------------------------------------------------------------
    // Visibility (IntersectionObserver)
    // -------------------------------------------------------------------------
    _setupVisibilityObserver() {
      var self = this;
      if (typeof IntersectionObserver === 'undefined') {
        self._visible = true;
        return;
      }
      self._observer = new IntersectionObserver(function (entries) {
        self._visible = entries[0].isIntersecting;
      }, { threshold: 0.1 });
      self._observer.observe(this.container);
    }

    // -------------------------------------------------------------------------
    // WebGL setup
    // -------------------------------------------------------------------------
    _compileShader(type, src) {
      var gl     = this._gl;
      var shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('[LightRays] Shader error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    _createProgram(vert, frag) {
      var gl      = this._gl;
      var program = gl.createProgram();
      gl.attachShader(program, vert);
      gl.attachShader(program, frag);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error('[LightRays] Program link error:', gl.getProgramInfoLog(program));
        return null;
      }
      return program;
    }

    _init() {
      var self = this;
      var container = this.container;

      // Create canvas
      var canvas = document.createElement('canvas');
      canvas.style.position = 'absolute';
      canvas.style.inset     = '0';
      canvas.style.width     = '100%';
      canvas.style.height    = '100%';
      canvas.style.display   = 'block';
      container.appendChild(canvas);
      this._canvas = canvas;

      // Get WebGL context
      var gl = canvas.getContext('webgl',  { alpha: true, premultipliedAlpha: false })
            || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });

      if (!gl) {
        console.warn('[LightRays] WebGL not available');
        return;
      }
      this._gl = gl;

      // Alpha blending
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // Compile & link
      var vertShader = this._compileShader(gl.VERTEX_SHADER,   VERT);
      var fragShader = this._compileShader(gl.FRAGMENT_SHADER, FRAG);
      var program    = this._createProgram(vertShader, fragShader);
      if (!program) return;
      gl.useProgram(program);
      this._program = program;

      // Full-screen triangle
      var verts = new Float32Array([-1, -1,  3, -1,  -1, 3]);
      var buf   = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

      var posLoc = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      // Cache uniform locations
      var locs = {};
      [
        'iTime', 'iResolution', 'rayPos', 'rayDir', 'raysColor', 'raysSpeed',
        'lightSpread', 'rayLength', 'pulsating', 'fadeDistance', 'saturation',
        'mousePos', 'mouseInfluence', 'noiseAmount', 'distortion'
      ].forEach(function (name) {
        locs[name] = gl.getUniformLocation(program, name);
      });
      this._locs = locs;

      // Resize helper
      this._handleResize = function () {
        self._updatePlacement();
      };
      window.addEventListener('resize', this._handleResize);
      this._updatePlacement();

      // Mouse listener if needed
      if (this.followMouse) {
        this._handleMouseMove = function (e) {
          var rect = container.getBoundingClientRect();
          var x = (e.clientX - rect.left) / (rect.width || 1);
          var y = (e.clientY - rect.top) / (rect.height || 1);
          self.mouse.x = x;
          self.mouse.y = y;
        };
        window.addEventListener('mousemove', this._handleMouseMove);
      }

      // Set all static uniforms
      this._applyUniforms();

      // Animation loop
      this._startLoop();
    }

    _updatePlacement() {
      var gl   = this._gl;
      var locs = this._locs;
      if (!gl || !locs || !this.container) return;

      var wCSS = this.container.clientWidth;
      var hCSS = this.container.clientHeight;
      var dpr  = Math.min(window.devicePixelRatio || 1, 2);

      var w = wCSS * dpr;
      var h = hCSS * dpr;

      this._canvas.width  = w;
      this._canvas.height = h;
      gl.viewport(0, 0, w, h);

      gl.uniform2f(locs.iResolution, w, h);

      var placement = getAnchorAndDir(this.raysOrigin, w, h);
      gl.uniform2f(locs.rayPos, placement.anchor[0], placement.anchor[1]);
      gl.uniform2f(locs.rayDir, placement.dir[0], placement.dir[1]);
    }

    _applyUniforms() {
      var gl   = this._gl;
      var locs = this._locs;
      if (!gl || !locs) return;

      gl.uniform3fv(locs.raysColor,      hexToRgb(this.raysColor));
      gl.uniform1f(locs.raysSpeed,       this.raysSpeed);
      gl.uniform1f(locs.lightSpread,     this.lightSpread);
      gl.uniform1f(locs.rayLength,       this.rayLength);
      gl.uniform1f(locs.pulsating,        this.pulsating ? 1.0 : 0.0);
      gl.uniform1f(locs.fadeDistance,    this.fadeDistance);
      gl.uniform1f(locs.saturation,      this.saturation);
      gl.uniform1f(locs.mouseInfluence,  this.mouseInfluence);
      gl.uniform1f(locs.noiseAmount,     this.noiseAmount);
      gl.uniform1f(locs.distortion,      this.distortion);
      gl.uniform2f(locs.mousePos,        this.smoothMouse.x, this.smoothMouse.y);
    }

    _startLoop() {
      var self = this;
      var gl   = this._gl;
      var locs = this._locs;
      if (!gl) return;

      function draw(t) {
        self._animId = requestAnimationFrame(draw);
        if (!self._visible) return;

        // Mouse smoothing (lerp)
        if (self.followMouse && self.mouseInfluence > 0.0) {
          var smoothing = 0.92;
          self.smoothMouse.x = self.smoothMouse.x * smoothing + self.mouse.x * (1 - smoothing);
          self.smoothMouse.y = self.smoothMouse.y * smoothing + self.mouse.y * (1 - smoothing);
          gl.uniform2f(locs.mousePos, self.smoothMouse.x, self.smoothMouse.y);
        }

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(locs.iTime, t * 0.001);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      this._animId = requestAnimationFrame(draw);
    }

    // -------------------------------------------------------------------------
    // Cleanup
    // -------------------------------------------------------------------------
    destroy() {
      if (this._animId)    cancelAnimationFrame(this._animId);
      if (this._observer)  this._observer.disconnect();
      if (this._handleResize) window.removeEventListener('resize', this._handleResize);
      if (this._handleMouseMove) window.removeEventListener('mousemove', this._handleMouseMove);

      if (this._gl) {
        try {
          var ext = this._gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
        } catch (e) { /* ignore */ }
      }

      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }

      this._animId   = null;
      this._gl       = null;
      this._canvas   = null;
      this._observer = null;
    }
  }

  global.LightRays = LightRays;

})(window);
