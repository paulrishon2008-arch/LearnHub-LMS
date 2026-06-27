/* ==========================================================================
   PixelSnow — Vanilla JS port of the React Bits PixelSnow component
   Requires THREE (Three.js) to be loaded globally before this script.
   ========================================================================== */

(function (global) {
  'use strict';

  // ---------------------------------------------------------------------------
  // Shaders (identical to the React component)
  // ---------------------------------------------------------------------------
  const VERTEX_SHADER = `
void main() {
  gl_Position = vec4(position, 1.0);
}
`;

  const FRAGMENT_SHADER = `
precision mediump float;

uniform float uTime;
uniform vec2 uResolution;
uniform float uFlakeSize;
uniform float uMinFlakeSize;
uniform float uPixelResolution;
uniform float uSpeed;
uniform float uDepthFade;
uniform float uFarPlane;
uniform vec3 uColor;
uniform float uBrightness;
uniform float uGamma;
uniform float uDensity;
uniform float uVariant;
uniform float uDirection;

#define PI 3.14159265
#define PI_OVER_6 0.5235988
#define PI_OVER_3 1.0471976
#define INV_SQRT3 0.57735027
#define M1 1597334677U
#define M2 3812015801U
#define M3 3299493293U
#define F0 2.3283064e-10

#define hash(n) (n * (n ^ (n >> 15)))
#define coord3(p) (uvec3(p).x * M1 ^ uvec3(p).y * M2 ^ uvec3(p).z * M3)

const vec3 camK = vec3(0.57735027, 0.57735027, 0.57735027);
const vec3 camI = vec3(0.70710678, 0.0, -0.70710678);
const vec3 camJ = vec3(-0.40824829, 0.81649658, -0.40824829);
const vec2 b1d = vec2(0.574, 0.819);

vec3 hash3(uint n) {
  uvec3 hashed = hash(n) * uvec3(1U, 511U, 262143U);
  return vec3(hashed) * F0;
}

float snowflakeDist(vec2 p) {
  float r = length(p);
  float a = atan(p.y, p.x);
  a = abs(mod(a + PI_OVER_6, PI_OVER_3) - PI_OVER_6);
  vec2 q = r * vec2(cos(a), sin(a));
  float dMain = max(abs(q.y), max(-q.x, q.x - 1.0));
  float b1t = clamp(dot(q - vec2(0.4, 0.0), b1d), 0.0, 0.4);
  float dB1 = length(q - vec2(0.4, 0.0) - b1t * b1d);
  float b2t = clamp(dot(q - vec2(0.7, 0.0), b1d), 0.0, 0.25);
  float dB2 = length(q - vec2(0.7, 0.0) - b2t * b1d);
  return min(dMain, min(dB1, dB2)) * 10.0;
}

void main() {
  float invPixelRes = 1.0 / uPixelResolution;
  float pixelSize = max(1.0, floor(0.5 + uResolution.x * invPixelRes));
  float invPixelSize = 1.0 / pixelSize;

  vec2 fragCoord = floor(gl_FragCoord.xy * invPixelSize);
  vec2 res = uResolution * invPixelSize;
  float invResX = 1.0 / res.x;

  vec3 ray = normalize(vec3((fragCoord - res * 0.5) * invResX, 1.0));
  ray = ray.x * camI + ray.y * camJ + ray.z * camK;

  float timeSpeed = uTime * uSpeed;
  float windX = cos(uDirection) * 0.4;
  float windY = sin(uDirection) * 0.4;
  vec3 camPos = (windX * camI + windY * camJ + 0.1 * camK) * timeSpeed;
  vec3 pos = camPos;

  vec3 absRay = max(abs(ray), vec3(0.001));
  vec3 strides = 1.0 / absRay;
  vec3 raySign = step(ray, vec3(0.0));
  vec3 phase = fract(pos) * strides;
  phase = mix(strides - phase, phase, raySign);

  float rayDotCamK = dot(ray, camK);
  float invRayDotCamK = 1.0 / rayDotCamK;
  float invDepthFade = 1.0 / uDepthFade;
  float halfInvResX = 0.5 * invResX;
  vec3 timeAnim = timeSpeed * 0.1 * vec3(7.0, 8.0, 5.0);

  float t = 0.0;
  for (int i = 0; i < 128; i++) {
    if (t >= uFarPlane) break;

    vec3 fpos = floor(pos);
    uint cellCoord = coord3(fpos);
    float cellHash = hash3(cellCoord).x;

    if (cellHash < uDensity) {
      vec3 h = hash3(cellCoord);
      vec3 sinArg1 = fpos.yzx * 0.073;
      vec3 sinArg2 = fpos.zxy * 0.27;
      vec3 flakePos = 0.5 - 0.5 * cos(4.0 * sin(sinArg1) + 4.0 * sin(sinArg2) + 2.0 * h + timeAnim);
      flakePos = flakePos * 0.8 + 0.1 + fpos;

      float toIntersection = dot(flakePos - pos, camK) * invRayDotCamK;
      if (toIntersection > 0.0) {
        vec3 testPos = pos + ray * toIntersection - flakePos;
        float testX = dot(testPos, camI);
        float testY = dot(testPos, camJ);
        vec2 testUV = abs(vec2(testX, testY));

        float depth = dot(flakePos - camPos, camK);
        float flakeSize = max(uFlakeSize, uMinFlakeSize * depth * halfInvResX);

        float dist;
        if (uVariant < 0.5) {
          dist = max(testUV.x, testUV.y);
        } else if (uVariant < 1.5) {
          dist = length(testUV);
        } else {
          float invFlakeSize = 1.0 / flakeSize;
          dist = snowflakeDist(vec2(testX, testY) * invFlakeSize) * flakeSize;
        }

        if (dist < flakeSize) {
          float flakeSizeRatio = uFlakeSize / flakeSize;
          float intensity = exp2(-(t + toIntersection) * invDepthFade) *
                            min(1.0, flakeSizeRatio * flakeSizeRatio) * uBrightness;
          gl_FragColor = vec4(uColor * pow(vec3(intensity), vec3(uGamma)), 1.0);
          return;
        }
      }
    }

    float nextStep = min(min(phase.x, phase.y), phase.z);
    vec3 sel = step(phase, vec3(nextStep));
    phase = phase - nextStep + strides * sel;
    t += nextStep;
    pos = mix(pos + ray * nextStep, floor(pos + ray * nextStep + 0.5), sel);
  }

  gl_FragColor = vec4(0.0);
}
`;

  // ---------------------------------------------------------------------------
  // PixelSnow class
  // ---------------------------------------------------------------------------
  class PixelSnow {
    constructor(container, options) {
      options = options || {};
      this.container = container;
      this.opts = {
        color:           options.color           !== undefined ? options.color           : '#ffffff',
        flakeSize:       options.flakeSize        !== undefined ? options.flakeSize        : 0.01,
        minFlakeSize:    options.minFlakeSize     !== undefined ? options.minFlakeSize     : 1.25,
        pixelResolution: options.pixelResolution  !== undefined ? options.pixelResolution  : 200,
        speed:           options.speed            !== undefined ? options.speed            : 1.25,
        depthFade:       options.depthFade        !== undefined ? options.depthFade        : 8,
        farPlane:        options.farPlane         !== undefined ? options.farPlane         : 20,
        brightness:      options.brightness       !== undefined ? options.brightness       : 1,
        gamma:           options.gamma            !== undefined ? options.gamma            : 0.4545,
        density:         options.density          !== undefined ? options.density          : 0.3,
        variant:         options.variant          !== undefined ? options.variant          : 'square',
        direction:       options.direction        !== undefined ? options.direction        : 125
      };

      this._animId   = null;
      this._visible  = true;
      this._resizeTO = null;
      this._renderer = null;
      this._material = null;
      this._observer = null;

      this._init();
    }

    // Map variant string → float uniform value
    _variantValue() {
      return this.opts.variant === 'round' ? 1.0
           : this.opts.variant === 'snowflake' ? 2.0
           : 0.0;
    }

    // Convert hex/CSS color string → THREE.Vector3
    _colorVec() {
      var c = new THREE.Color(this.opts.color);
      return new THREE.Vector3(c.r, c.g, c.b);
    }

    _init() {
      var self      = this;
      var container = this.container;
      var opts      = this.opts;

      // — Scene setup —
      var scene    = new THREE.Scene();
      var camera   = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      var renderer = new THREE.WebGLRenderer({
        antialias:          false,
        alpha:              true,
        premultipliedAlpha: false,
        powerPreference:    'high-performance',
        stencil:            false,
        depth:              false
      });

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.offsetWidth, container.offsetHeight);
      renderer.setClearColor(0x000000, 0);
      container.appendChild(renderer.domElement);
      this._renderer = renderer;

      // — Shader material —
      var material = new THREE.ShaderMaterial({
        vertexShader:   VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: {
          uTime:           { value: 0 },
          uResolution:     { value: new THREE.Vector2(container.offsetWidth, container.offsetHeight) },
          uFlakeSize:      { value: opts.flakeSize },
          uMinFlakeSize:   { value: opts.minFlakeSize },
          uPixelResolution:{ value: opts.pixelResolution },
          uSpeed:          { value: opts.speed },
          uDepthFade:      { value: opts.depthFade },
          uFarPlane:       { value: opts.farPlane },
          uColor:          { value: this._colorVec() },
          uBrightness:     { value: opts.brightness },
          uGamma:          { value: opts.gamma },
          uDensity:        { value: opts.density },
          uVariant:        { value: this._variantValue() },
          uDirection:      { value: (opts.direction * Math.PI) / 180 }
        },
        transparent: true
      });
      this._material = material;

      var geometry = new THREE.PlaneGeometry(2, 2);
      scene.add(new THREE.Mesh(geometry, material));

      // — Resize handling —
      this._handleResize = function () {
        if (self._resizeTO) clearTimeout(self._resizeTO);
        self._resizeTO = setTimeout(function () {
          var w = container.offsetWidth;
          var h = container.offsetHeight;
          renderer.setSize(w, h);
          material.uniforms.uResolution.value.set(w, h);
        }, 100);
      };
      window.addEventListener('resize', this._handleResize);

      // — Intersection observer (pause when off-screen) —
      if (typeof IntersectionObserver !== 'undefined') {
        this._observer = new IntersectionObserver(function (entries) {
          self._visible = entries[0].isIntersecting;
        }, { threshold: 0 });
        this._observer.observe(container);
      }

      // — Animation loop —
      var startTime = performance.now();
      var animate = function () {
        self._animId = requestAnimationFrame(animate);
        if (self._visible) {
          material.uniforms.uTime.value = (performance.now() - startTime) * 0.001;
          renderer.render(scene, camera);
        }
      };
      animate();
    }

    // Cleanly tear down the effect
    destroy() {
      if (this._animId) {
        cancelAnimationFrame(this._animId);
        this._animId = null;
      }
      window.removeEventListener('resize', this._handleResize);
      if (this._resizeTO) clearTimeout(this._resizeTO);
      if (this._observer) this._observer.disconnect();
      if (this._renderer) {
        if (this.container.contains(this._renderer.domElement)) {
          this.container.removeChild(this._renderer.domElement);
        }
        this._renderer.dispose();
        try { this._renderer.forceContextLoss(); } catch (e) { /* ignore */ }
        this._renderer = null;
      }
      if (this._material) {
        this._material.dispose();
        this._material = null;
      }
    }
  }

  // Expose globally
  global.PixelSnow = PixelSnow;

})(window);
