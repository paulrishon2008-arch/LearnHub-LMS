/* ==========================================================================
   SideRays — Vanilla JS / Raw WebGL port of the React Bits SideRays component
   No external dependencies — uses raw WebGL instead of ogl.
   ========================================================================== */

(function (global) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shaders (identical to the React component)
  // ---------------------------------------------------------------------------
  const VERT = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const FRAG = `precision highp float;

uniform float iTime;
uniform vec2  iResolution;
uniform float iSpeed;
uniform vec3  iRayColor1;
uniform vec3  iRayColor2;
uniform float iIntensity;
uniform float iSpread;
uniform float iFlipX;
uniform float iFlipY;
uniform float iTilt;
uniform float iSaturation;
uniform float iBlend;
uniform float iFalloff;
uniform float iOpacity;

float rayStrength(vec2 raySource, vec2 rayRefDirection, vec2 coord,
                  float seedA, float seedB, float speed) {
  vec2  sourceToCoord = coord - raySource;
  float cosAngle = dot(normalize(sourceToCoord), rayRefDirection);
  return clamp(
      (0.45 + 0.15 * sin(cosAngle * seedA + iTime * speed)) +
      (0.30 + 0.20 * cos(-cosAngle * seedB + iTime * speed)),
      0.0, 1.0) *
    clamp((iResolution.x - length(sourceToCoord)) / iResolution.x, 0.5, 1.0);
}

void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  if (iFlipX > 0.5) fragCoord.x = iResolution.x - fragCoord.x;
  if (iFlipY > 0.5) fragCoord.y = iResolution.y - fragCoord.y;

  vec2 coord  = vec2(fragCoord.x, iResolution.y - fragCoord.y);
  vec2 rayPos = vec2(iResolution.x * 1.1, -0.5 * iResolution.y);

  float tiltRad = iTilt * 3.14159265 / 180.0;
  float cs = cos(tiltRad);
  float sn = sin(tiltRad);
  vec2 rel        = coord - rayPos;
  vec2 tiltedCoord = vec2(rel.x * cs - rel.y * sn,
                          rel.x * sn + rel.y * cs) + rayPos;

  float halfSpread = iSpread * 0.275;
  vec2 rayRefDir1 = normalize(vec2(cos(0.785398 + halfSpread), sin(0.785398 + halfSpread)));
  vec2 rayRefDir2 = normalize(vec2(cos(0.785398 - halfSpread), sin(0.785398 - halfSpread)));

  vec4 rays1 = vec4(iRayColor1, 1.0) *
               rayStrength(rayPos, rayRefDir1, tiltedCoord, 36.2214,  21.11349, iSpeed);
  vec4 rays2 = vec4(iRayColor2, 1.0) *
               rayStrength(rayPos, rayRefDir2, tiltedCoord, 22.3991,  18.0234,  iSpeed * 0.2);

  vec4 color = rays1 * (1.0 - iBlend) * 0.9 + rays2 * iBlend * 0.9;

  float distanceToLight = length(fragCoord.xy - vec2(rayPos.x, iResolution.y - rayPos.y))
                          / iResolution.y;
  float brightness = iIntensity * 0.4 / pow(max(distanceToLight, 0.001), iFalloff);
  color.rgb *= brightness;

  float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  color.rgb  = mix(vec3(gray), color.rgb, iSaturation);

  color.a    = max(color.r, max(color.g, color.b)) * iOpacity;
  gl_FragColor = color;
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

  function originToFlip(origin) {
    switch (origin) {
      case 'top-left':     return [1, 0];
      case 'bottom-right': return [0, 1];
      case 'bottom-left':  return [1, 1];
      default:             return [0, 0]; // 'top-right'
    }
  }

  // ---------------------------------------------------------------------------
  // SideRays class
  // ---------------------------------------------------------------------------
  class SideRays {
    constructor(container, options) {
      options = options || {};
      this.container  = container;
      this.speed      = options.speed      !== undefined ? options.speed      : 2.5;
      this.rayColor1  = options.rayColor1  || '#EAB308';
      this.rayColor2  = options.rayColor2  || '#96c8ff';
      this.intensity  = options.intensity  !== undefined ? options.intensity  : 2;
      this.spread     = options.spread     !== undefined ? options.spread     : 2;
      this.origin     = options.origin     || 'top-right';
      this.tilt       = options.tilt       !== undefined ? options.tilt       : 0;
      this.saturation = options.saturation !== undefined ? options.saturation : 1.5;
      this.blend      = options.blend      !== undefined ? options.blend      : 0.75;
      this.falloff    = options.falloff    !== undefined ? options.falloff    : 1.6;
      this.opacity    = options.opacity    !== undefined ? options.opacity    : 1.0;

      this._animId    = null;
      this._gl        = null;
      this._locs      = null;
      this._canvas    = null;
      this._visible   = false;
      this._observer  = null;
      this._handleResize = null;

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
        console.error('[SideRays] Shader error:', gl.getShaderInfoLog(shader));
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
        console.error('[SideRays] Program link error:', gl.getProgramInfoLog(program));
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
        console.warn('[SideRays] WebGL not available');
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

      // Full-screen triangle (covers clip-space entirely with 3 vertices)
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
        'iTime', 'iResolution', 'iSpeed',
        'iRayColor1', 'iRayColor2', 'iIntensity', 'iSpread',
        'iFlipX', 'iFlipY', 'iTilt', 'iSaturation',
        'iBlend', 'iFalloff', 'iOpacity'
      ].forEach(function (name) {
        locs[name] = gl.getUniformLocation(program, name);
      });
      this._locs = locs;

      // Resize helper
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this._handleResize = function () {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = container.clientWidth;
        var h = container.clientHeight;
        canvas.width  = w * dpr;
        canvas.height = h * dpr;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(locs.iResolution, canvas.width, canvas.height);
      };
      window.addEventListener('resize', this._handleResize);
      this._handleResize();

      // Set all static uniforms
      this._applyUniforms();

      // Animation loop
      this._startLoop();
    }

    _applyUniforms() {
      var gl   = this._gl;
      var locs = this._locs;
      if (!gl || !locs) return;

      var flip = originToFlip(this.origin);
      gl.uniform1f(locs.iSpeed,      this.speed);
      gl.uniform3fv(locs.iRayColor1, hexToRgb(this.rayColor1));
      gl.uniform3fv(locs.iRayColor2, hexToRgb(this.rayColor2));
      gl.uniform1f(locs.iIntensity,  this.intensity);
      gl.uniform1f(locs.iSpread,     this.spread);
      gl.uniform1f(locs.iFlipX,      flip[0]);
      gl.uniform1f(locs.iFlipY,      flip[1]);
      gl.uniform1f(locs.iTilt,       this.tilt);
      gl.uniform1f(locs.iSaturation, this.saturation);
      gl.uniform1f(locs.iBlend,      this.blend);
      gl.uniform1f(locs.iFalloff,    this.falloff);
      gl.uniform1f(locs.iOpacity,    this.opacity);
    }

    _startLoop() {
      var self = this;
      var gl   = this._gl;
      var locs = this._locs;
      if (!gl) return;

      function draw(t) {
        self._animId = requestAnimationFrame(draw);
        if (!self._visible) return;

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

      // Try to lose WebGL context cleanly
      if (this._gl) {
        try {
          var ext = this._gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
        } catch (e) { /* ignore */ }
      }

      // Remove canvas from DOM
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }

      this._animId   = null;
      this._gl       = null;
      this._canvas   = null;
      this._observer = null;
    }
  }

  global.SideRays = SideRays;

})(window);
