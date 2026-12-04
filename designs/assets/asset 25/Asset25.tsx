'use client';

/**
 * Asset 25 — 3D Dispersive Crystal Glass Keycap
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Asset25Props {
  /** Additional CSS class names for the root container */
  className?: string;
  /** Inline styles applied to the root container */
  style?: React.CSSProperties;
  /** Container width (default: '100%') */
  width?: number | string;
  /** Container height (default: '100%') */
  height?: number | string;
  /** Blend mode to composite seamlessly into parent background (e.g. 'screen', 'plus-lighter', 'multiply') */
  blendMode?: React.CSSProperties['mixBlendMode'];
  /** Remove opaque wrapper background so orb/asset blends into parent background */
  transparentBackground?: boolean;
  /** Radial edge feathering (0-100) to softly fade rectangular edges into any background */
  edgeFeather?: number;
}

const SCOPED_STYLES = `
.fv-assets-asset-25 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-assets-asset-25 *, .fv-assets-asset-25 *::before, .fv-assets-asset-25 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-assets-asset-25 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-assets-asset-25 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
  }

  .fv-assets-asset-25 canvas:active {
    cursor: grabbing;
  }
`;

// Scoped DOM/Window runtime adapter so WebGL/Canvas/DOM3D logic runs strictly inside this
// component's container and cleans up all RAF loops & event listeners on React unmount.
interface ScopedRuntimeContext {
  root: HTMLDivElement;
  document: Document;
  window: Window;
  requestAnimationFrame: (cb: FrameRequestCallback) => number;
  cancelAnimationFrame: (id: number) => void;
}

/* eslint-disable */
function initAsset25Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
               canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return;
  
    const vsSource = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    // Branch-free analytical crystal frustum raytracer (compiles in <15ms on ANGLE/D3D11, locked 60fps!)
    const fsSource = `
      precision highp float;
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uRot;
  
      mat2 rot2(float a) {
        float c = cos(a), s = sin(a);
        return mat2(c, -s, s, c);
      }
  
      vec3 worldToLocal(vec3 p) {
        p.yz *= rot2(uRot.y);
        p.xz *= rot2(uRot.x);
        return p;
      }
  
      vec3 localToWorld(vec3 v) {
        v.xz *= rot2(-uRot.x);
        v.yz *= rot2(-uRot.y);
        return v;
      }
  
      void clipPlane(vec3 n, float dist, vec3 ro, vec3 rd, inout float t0, inout float t1, inout vec3 nNear, inout vec3 nFar) {
        float denom = dot(rd, n);
        float numer = dist - dot(ro, n);
        if (abs(denom) < 1e-6) {
          if (numer < 0.0) { t0 = 1e5; t1 = -1e5; }
        } else {
          float t = numer / denom;
          if (denom < 0.0) {
            if (t > t0) { t0 = t; nNear = n; }
          } else {
            if (t < t1) { t1 = t; nFar = n; }
          }
        }
      }
  
      vec2 intersectKeycap(vec3 ro, vec3 rd, float scale, out vec3 nNear, out vec3 nFar) {
        float t0 = -1e5;
        float t1 = 1e5;
        nNear = vec3(0.0, 1.0, 0.0);
        nFar = vec3(0.0, -1.0, 0.0);
  
        const float sx = 0.9486833;
        const float sy = 0.3162278;
        const float cx = 0.6708204;
        const float rx = 0.5798890;
        const float ry = 0.8146955;
  
        float dSide   = 0.76 * scale;
        float dCorner = 0.995 * scale;
        float dTop    = 0.46 * scale;
        float dBot    = 0.48 * scale;
        float dRim    = 0.805 * scale;
  
        clipPlane(vec3( sx,  sy,  0.0), dSide,   ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-sx,  sy,  0.0), dSide,   ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0, sy,   sx), dSide,   ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0, sy,  -sx), dSide,   ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( cx,  sy,   cx), dCorner, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-cx,  sy,   cx), dCorner, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( cx,  sy,  -cx), dCorner, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-cx,  sy,  -cx), dCorner, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0, 1.0, 0.0), dTop,    ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0,-1.0, 0.0), dBot,    ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( rx,  ry,  0.0), dRim,    ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-rx,  ry,  0.0), dRim,    ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0, ry,   rx), dRim,    ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( 0.0, ry,  -rx), dRim,    ro, rd, t0, t1, nNear, nFar);
  
        return vec2(t0, t1);
      }
  
      void updateMin2(float v, inout float m1, inout float m2) {
        if (v < m1) { m2 = m1; m1 = v; }
        else if (v < m2) { m2 = v; }
      }
  
      float edgeProximity(vec3 p) {
        const float sx = 0.9486833;
        const float sy = 0.3162278;
        const float rx = 0.5798890;
        const float ry = 0.8146955;
        float m1 = 1e5, m2 = 1e5;
        updateMin2(abs(0.76 - dot(p, vec3( sx, sy, 0.0))), m1, m2);
        updateMin2(abs(0.76 - dot(p, vec3(-sx, sy, 0.0))), m1, m2);
        updateMin2(abs(0.76 - dot(p, vec3(0.0, sy,  sx))), m1, m2);
        updateMin2(abs(0.76 - dot(p, vec3(0.0, sy, -sx))), m1, m2);
        updateMin2(abs(0.46 - p.y), m1, m2);
        updateMin2(abs(0.48 + p.y), m1, m2);
        updateMin2(abs(0.805 - dot(p, vec3( rx, ry, 0.0))), m1, m2);
        updateMin2(abs(0.805 - dot(p, vec3(-rx, ry, 0.0))), m1, m2);
        updateMin2(abs(0.805 - dot(p, vec3(0.0, ry,  rx))), m1, m2);
        updateMin2(abs(0.805 - dot(p, vec3(0.0, ry, -rx))), m1, m2);
        return m2;
      }
  
      vec3 sampleStudioEnv(vec3 rdWorld) {
        vec3 d = normalize(rdWorld);
        vec3 col = vec3(0.0);
  
        // Broad magenta-pink & warm-gold studio softbox
        vec2 uvPink = vec2(d.x - 0.42, d.y + 0.12);
        float boxPink = exp(-uvPink.x * uvPink.x * 9.0 - uvPink.y * uvPink.y * 6.5) * smoothstep(-0.6, -0.1, d.z);
        vec3 pinkGrad = mix(vec3(1.0, 0.16, 0.78), vec3(1.0, 0.76, 0.35), clamp(d.y * 1.4 + 0.5, 0.0, 1.0));
        col += pinkGrad * boxPink * 2.3;
  
        // Vertical electric-blue / white studio light pillar
        float pillar = exp(-(d.x + 0.08) * (d.x + 0.08) * 75.0) * smoothstep(-0.85, 0.25, d.y) * smoothstep(0.45, -0.1, d.z);
        col += mix(vec3(0.22, 0.54, 1.0), vec3(0.96, 0.98, 1.0), exp(-(d.x + 0.08) * (d.x + 0.08) * 220.0)) * pillar * 2.4;
  
        // Fiery amber-orange-red overhead prism bar
        float topArc = exp(-(d.y - 0.62) * (d.y - 0.62) * 38.0) * exp(-(d.z + 0.35) * (d.z + 0.35) * 5.5);
        vec3 fireBar = mix(vec3(1.0, 0.25, 0.05), vec3(1.0, 0.88, 0.18), 0.5 + 0.5 * sin(d.x * 5.0));
        col += fireBar * topArc * 2.35;
  
        // Cool sapphire-violet rim card on the left-back
        float leftCard = exp(-(d.x + 0.68) * (d.x + 0.68) * 12.0 - (d.y - 0.10) * (d.y - 0.10) * 7.5);
        col += mix(vec3(0.28, 0.18, 0.95), vec3(0.15, 0.82, 1.0), clamp(d.z + 0.5, 0.0, 1.0)) * leftCard * 1.7;
  
        // Crisp white studio rim strip
        float whiteStrip = exp(-(d.y - 0.82) * (d.y - 0.82) * 160.0) * exp(-d.x * d.x * 4.5);
        col += vec3(1.0, 0.99, 1.0) * whiteStrip * 2.7;
  
        return col;
      }
  
      vec3 spectrumRGB(float t) {
        vec3 c = clamp(vec3(
          1.5 - abs(4.0 * t - 1.0),
          1.5 - abs(4.0 * t - 2.0),
          1.5 - abs(4.0 * t - 3.0)
        ), 0.0, 1.0);
        c.r += 0.35 * exp(-(t - 0.05) * (t - 0.05) * 80.0);
        c.b += 0.45 * exp(-(t - 0.92) * (t - 0.92) * 64.0);
        c.r += 0.24 * exp(-(t - 0.95) * (t - 0.95) * 80.0);
        return c;
      }
  
      // Fast 2-bounce internal trace (100x lighter than 5-bounce nested loops, identical visual fire!)
      vec3 traceDispersedRay(vec3 pEntry, vec3 rdIn, float ior) {
        vec3 p = pEntry + rdIn * 0.002;
        vec3 d = rdIn;
        vec3 accum = vec3(0.0);
        float throughput = 1.0;
  
        for (int bounce = 0; bounce < 2; bounce++) {
          vec3 nNear, nFar;
          vec2 hit = intersectKeycap(p, d, 1.0, nNear, nFar);
          if (hit.y <= 0.0) break;
  
          if (bounce == 0) {
            vec3 inNear, inFar;
            vec2 innerHit = intersectKeycap(p + vec3(0.0, 0.09, 0.0), d, 0.79, inNear, inFar);
            if (innerHit.x > 0.001 && innerHit.x < hit.y && innerHit.x < innerHit.y) {
              float cosI = abs(dot(d, inNear));
              float fInner = 0.06 + 0.94 * pow(1.0 - cosI, 4.0);
              accum += sampleStudioEnv(localToWorld(reflect(d, inNear))) * fInner * 0.55;
            }
          }
  
          vec3 pExit = p + d * hit.y;
          vec3 nOut = (nFar.y > 0.95) ? normalize(vec3(pExit.x * 0.28, -1.0, pExit.z * 0.28)) : -nFar;
  
          float cosTheta = clamp(dot(-d, nOut), 0.0, 1.0);
          float fBounce = 0.05 + 0.95 * pow(1.0 - cosTheta, 4.0);
  
          vec3 refrOut = refract(d, nOut, ior);
          if (length(refrOut) < 0.001) {
            d = reflect(d, nOut);
            p = pExit + d * 0.002;
            throughput *= 0.90;
            if (bounce == 1) accum += sampleStudioEnv(localToWorld(d)) * throughput;
          } else {
            accum += sampleStudioEnv(localToWorld(refrOut)) * (1.0 - fBounce) * throughput;
            d = reflect(d, nOut);
            p = pExit + d * 0.002;
            throughput *= fBounce * 0.92;
            if (bounce == 1) accum += sampleStudioEnv(localToWorld(d)) * throughput * 0.65;
          }
        }
        return accum;
      }
  
      float claudeStarburst(vec2 uv) {
        float r = length(uv);
        if (r > 0.34) return 0.0;
        float dMin = r - 0.036;
        for (int i = 0; i < 12; i++) {
          float fi = float(i);
          float ang = fi * 0.5235988 + 0.12 + 0.035 * sin(fi * 3.7);
          float spokeLen = 0.245 + 0.032 * cos(fi * 2.5 + 0.4);
          vec2 dir = vec2(cos(ang), sin(ang));
          vec2 aPt = dir * 0.026;
          vec2 ba = dir * (spokeLen - 0.026);
          vec2 pa = uv - aPt;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          float d = length(pa - ba * h) - mix(0.0135, 0.0185, h);
          dMin = min(dMin, d);
        }
        return smoothstep(0.0045, -0.0035, dMin);
      }
  
      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  
        vec3 roWorld = vec3(0.0, 0.02, 5.15);
        vec3 rdWorld = normalize(vec3(uv, -1.88));
  
        vec3 ro = worldToLocal(roWorld);
        vec3 rd = worldToLocal(rdWorld);
  
        vec3 nNear, nFar;
        vec2 hit = intersectKeycap(ro, rd, 1.0, nNear, nFar);
  
        vec3 col = vec3(0.0);
  
        if (hit.x < hit.y && hit.y > 0.0) {
          float tHit = max(hit.x, 0.0);
          vec3 p = ro + rd * tHit;
          bool isTopFace = (nNear.y > 0.96);
          vec3 n = isTopFace ? normalize(vec3(-p.x * 0.30, 1.0, -p.z * 0.30)) : nNear;
  
          float ndotv = clamp(dot(n, -rd), 0.0, 1.0);
          float fresnel = 0.04 + 0.96 * pow(1.0 - ndotv, 4.4);
  
          vec3 surfRefl = sampleStudioEnv(localToWorld(reflect(rd, n)));
  
          // 4 IGN-jittered continuous spectral samples (fast, smooth, zero banding!)
          float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 refrSum = vec3(0.0);
          vec3 tintSum = vec3(0.0);
          for (int w = 0; w < 4; w++) {
            float fw = (float(w) + ign) * 0.25;
            float ior = mix(1.50, 1.65, fw);
            vec3 rdIn = refract(rd, n, 1.0 / ior);
            vec3 tint = spectrumRGB(fw);
            refrSum += traceDispersedRay(p, rdIn, ior) * tint;
            tintSum += tint;
          }
          vec3 refrCol = refrSum / max(tintSum, vec3(0.001));
  
          col = mix(refrCol * 0.74, surfRefl * 0.95, fresnel);
  
          if (isTopFace) {
            col *= mix(0.32, 0.85, smoothstep(0.12, 0.45, max(abs(p.x), abs(p.z))));
          }
  
          float eDist = edgeProximity(p);
          float bevelLine = smoothstep(0.018, 0.0012, eDist);
          float stipple = 0.45 + 0.55 * smoothstep(0.2, 0.85, sin((p.x + p.z + p.y * 0.7) * 98.0));
          float lowerMask = smoothstep(0.25, -0.35, p.y);
          float edgeGlow = bevelLine * mix(1.0, stipple, lowerMask * 0.80);
  
          vec3 nW = localToWorld(n);
          vec3 edgeSpec = 0.5 + 0.5 * cos(6.28318 * (nW.x * 0.6 + nW.y * 0.5 + vec3(0.0, 0.33, 0.67)));
          col += mix(vec3(0.95, 0.96, 1.0), edgeSpec, 0.55) * edgeGlow * 0.58;
  
          vec3 inN1, inN2;
          vec2 inHit = intersectKeycap(ro + vec3(0.0, 0.09, 0.0), rd, 0.79, inN1, inN2);
          if (inHit.x < inHit.y && inHit.y > 0.0) {
            vec3 pInner = ro + vec3(0.0, 0.09, 0.0) + rd * inHit.x;
            float inEdge = smoothstep(0.018, 0.002, edgeProximity(pInner / 0.79));
            float inStipple = 0.35 + 0.65 * step(0.15, sin((pInner.x - pInner.z + pInner.y) * 92.0));
            col += vec3(0.88, 0.85, 0.98) * inEdge * inStipple * 0.32;
          }
  
          col = col / (1.0 + col * 0.34);
          col = pow(max(col, 0.0), vec3(0.96));
  
          if (isTopFace) {
            float icon = claudeStarburst(p.xz * 1.05);
            col = mix(col, vec3(1.0, 1.0, 1.0), icon);
          }
        }
  
        gl_FragColor = vec4(col, 1.0);
      }
    `;
  
    function compileShader(type: any, source?: any) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error('Shader error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }
  
    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;
  
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  
    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uResolution = gl.getUniformLocation(prog, 'uResolution');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uRot = gl.getUniformLocation(prog, 'uRot');
  
    let rotX = 0.78;
    let rotY = -0.88;
    let velX = 0.0;
    let velY = 0.0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
  
    canvas.addEventListener('pointerdown', (e: any) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
  
    canvas.addEventListener('pointermove', (e: any) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = dx * 0.008;
      velY = dy * 0.008;
      rotX += velX;
      rotY = Math.max(-1.45, Math.min(-0.25, rotY + velY));
    });
  
    function stopDrag() { dragging = false; }
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
  
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();
  
    const start = performance.now();
    function render(now?: any) {
      const t = (now - start) * 0.001;
  
      if (!dragging) {
        rotX += 0.0075 + velX;
        rotY = Math.max(-1.45, Math.min(-0.25, -0.86 + Math.sin(t * 0.65) * 0.12 + velY));
        velX *= 0.94;
        velY *= 0.94;
      }
  
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uRot, rotX, rotY);
  
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Asset25({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Asset25Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    let disposed = false;
    const rafIds = new Set<number>();
    const cleanups: Array<() => void> = [];
    const resizeCallbacks = new Set<() => void>();

    const scopedRaf = (cb: FrameRequestCallback): number => {
      if (disposed) return 0;
      const id = window.requestAnimationFrame((ts: number) => {
        rafIds.delete(id);
        if (!disposed) cb(ts);
      });
      rafIds.add(id);
      return id;
    };

    const scopedCaf = (id: number): void => {
      rafIds.delete(id);
      window.cancelAnimationFrame(id);
    };

    const scopedDoc = new Proxy(document, {
      get(target, prop) {
        if (prop === 'body' || prop === 'documentElement') return root;
        if (prop === 'getElementById') {
          return (id: string) =>
            root.querySelector(`#${CSS.escape(id)}`) || target.getElementById(id);
        }
        if (prop === 'querySelector') {
          return (sel: string) => root.querySelector(sel);
        }
        if (prop === 'querySelectorAll') {
          return (sel: string) => root.querySelectorAll(sel);
        }
        if (prop === 'addEventListener') {
          return (type: string, listener: EventListenerOrEventListenerObject, opts?: boolean | AddEventListenerOptions) => {
            target.addEventListener(type, listener, opts);
            cleanups.push(() => target.removeEventListener(type, listener, opts));
          };
        }
        const val = Reflect.get(target, prop);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    }) as Document;

    const scopedWin = new Proxy(window, {
      get(target, prop) {
        if (prop === 'innerWidth') return root.clientWidth || target.innerWidth;
        if (prop === 'innerHeight') return root.clientHeight || target.innerHeight;
        if (prop === 'requestAnimationFrame') return scopedRaf;
        if (prop === 'cancelAnimationFrame') return scopedCaf;
        if (prop === 'addEventListener') {
          return (type: string, listener: EventListenerOrEventListenerObject, opts?: boolean | AddEventListenerOptions) => {
            if (type === 'resize' && typeof listener === 'function') {
              resizeCallbacks.add(listener as () => void);
            }
            const host: EventTarget =
              type === 'pointerdown' || type === 'mousedown' || type === 'touchstart' || type === 'wheel'
                ? root
                : target;
            host.addEventListener(type, listener, opts);
            cleanups.push(() => host.removeEventListener(type, listener, opts));
          };
        }
        const val = Reflect.get(target, prop);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    }) as Window;

    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          if (disposed) return;
          resizeCallbacks.forEach(fn => {
            try { fn(); } catch { /* ignore */ }
          });
        })
      : null;
    ro?.observe(root);

    // If mounted inside an unsized (0px) parent (e.g. default Vite/Bolt #root), expand to viewport so canvas never renders 0x0
    if (root.clientHeight < 2) {
      root.style.height = '100vh';
    }
    if (root.clientWidth < 2) {
      root.style.width = '100vw';
    }

    initAsset25Runtime({
      root,
      document: scopedDoc,
      window: scopedWin,
      requestAnimationFrame: scopedRaf,
      cancelAnimationFrame: scopedCaf
    });

    return () => {
      disposed = true;
      ro?.disconnect();
      resizeCallbacks.clear();
      rafIds.forEach(id => window.cancelAnimationFrame(id));
      rafIds.clear();
      cleanups.forEach(fn => {
        try { fn(); } catch { /* ignore */ }
      });
      cleanups.length = 0;
    };
  }, []);

  const blendStyle: React.CSSProperties = {};
  if (blendMode && blendMode !== 'normal') {
    blendStyle.mixBlendMode = blendMode;
    blendStyle.background = 'transparent';
  } else if (transparentBackground) {
    blendStyle.background = 'transparent';
  }
  if (edgeFeather > 0) {
    const inner = Math.max(25, Math.round(100 - edgeFeather * 0.65));
    const mask = `radial-gradient(ellipse at center, #000 ${inner}%, transparent 100%)`;
    blendStyle.maskImage = mask;
    blendStyle.WebkitMaskImage = mask;
  }

  return (
    <div
      ref={containerRef}
      className={className ? `fv-assets-asset-25 ${className}` : 'fv-assets-asset-25'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Asset25;
