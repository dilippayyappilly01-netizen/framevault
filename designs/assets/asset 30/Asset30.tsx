'use client';

/**
 * Asset 30 — 3D Faceted Optical Crystal Icosahedron Prism
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Asset30Props {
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
.fv-assets-asset-30 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-assets-asset-30 *, .fv-assets-asset-30 *::before, .fv-assets-asset-30 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-assets-asset-30 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-assets-asset-30 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }

  .fv-assets-asset-30 canvas:active {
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
function initAsset30Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }) ||
               canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return;
  
    const vsSource = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    // Raytraced smoky optical-glass icosahedron:
    // per-channel (R/G/B) multi-bounce refraction + total internal reflection for natural rainbow chips,
    // exact dielectric Fresnel, ground bevel edges, refracted back-edges and a red/white/lavender studio.
    const fsSource = `
      precision highp float;
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uRot;
  
      const float CRYSTAL_SIZE = 0.56;
      const float IOR_BASE = 1.62;
      const float DISPERSION = 0.036;
      const float BEVEL_WIDTH = 0.016;
      const float EXPOSURE = 0.85;
  
      const float icoA = 0.577350269;
      const float icoB = 0.356822090;
      const float icoC = 0.934172359;
  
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
  
      // The 20 icosahedron face normals, generated procedurally (keeps the shader small & fast to compile)
      vec3 faceNormal(float i) {
        if (i < 8.0) {
          vec3 s = vec3(mod(i, 2.0), mod(floor(i * 0.5), 2.0), floor(i * 0.25)) * 2.0 - 1.0;
          return s * icoA;
        }
        float j = i - 8.0;
        float k = floor(j * 0.25);
        float s1 = mod(j, 2.0) * 2.0 - 1.0;
        float s2 = mod(floor(j * 0.5), 2.0) * 2.0 - 1.0;
        vec3 v = vec3(0.0, s1 * icoB, s2 * icoC);
        if (k < 0.5) return v;
        if (k < 1.5) return v.yzx;
        return v.zxy;
      }
  
      vec2 intersectIco(vec3 ro, vec3 rd, float R, out vec3 nNear, out vec3 nFar) {
        float t0 = -1e5;
        float t1 = 1e5;
        nNear = vec3(0.0, 0.0, 1.0);
        nFar = vec3(0.0, 0.0, -1.0);
        for (int i = 0; i < 20; i++) {
          vec3 n = faceNormal(float(i));
          float denom = dot(rd, n);
          float numer = R - dot(ro, n);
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
        return vec2(t0, t1);
      }
  
      // Distance-to-edge / distance-to-vertex metrics + rounded bevel normal at a surface point
      vec3 bevelNormal(vec3 p, float R, float w, vec3 nFlat, out float edgeGap, out float vertGap) {
        float d1 = 1e5, d2 = 1e5, d3 = 1e5;
        vec3 n1 = nFlat, n2 = nFlat, n3 = nFlat;
        for (int i = 0; i < 20; i++) {
          vec3 n = faceNormal(float(i));
          float d = abs(R - dot(p, n));
          if (d < d1) { d3 = d2; n3 = n2; d2 = d1; n2 = n1; d1 = d; n1 = n; }
          else if (d < d2) { d3 = d2; n3 = n2; d2 = d; n2 = n; }
          else if (d < d3) { d3 = d; n3 = n; }
        }
        edgeGap = max(d2 - d1, 0.0);
        vertGap = max(d3 - d1, 0.0);
        float wE = 1.0 - smoothstep(0.0, w, edgeGap);
        float wV = 1.0 - smoothstep(0.0, w * 1.4, vertGap);
        vec3 n = normalize(mix(n1, normalize(n1 + n2), wE * 0.6));
        return normalize(mix(n, normalize(n1 + n2 + n3), wV * 0.45));
      }
  
      // Exact unpolarised dielectric Fresnel. eta = n_incident / n_transmitted
      float fresnel(float cosI, float eta) {
        float c = clamp(cosI, 0.0, 1.0);
        float sin2T = eta * eta * (1.0 - c * c);
        if (sin2T >= 1.0) return 1.0;
        float cosT = sqrt(1.0 - sin2T);
        float rs = (eta * c - cosT) / (eta * c + cosT);
        float rp = (c - eta * cosT) / (c + eta * cosT);
        return 0.5 * (rs * rs + rp * rp);
      }
  
      // Rectangular studio light panel seen in direction d
      float panel(vec3 d, vec3 n, vec3 u, vec2 halfSize, float soft) {
        float k = dot(d, n);
        if (k <= 0.0) return 0.0;
        vec3 q = d / k - n;
        vec3 v = normalize(cross(n, u));
        vec2 l = vec2(dot(q, u), dot(q, v));
        vec2 e = halfSize - abs(l);
        return smoothstep(0.0, soft, min(e.x, e.y));
      }
  
      // HDR studio: big red panels, white softboxes & strips, a lavender card, dim smoky grey-green fill
      vec3 env(vec3 d) {
        vec3 rubyPanel = vec3(0.92, 0.012, 0.010);
        vec3 lavenderPanel = vec3(0.58, 0.52, 1.0);
  
        vec3 col = vec3(0.012, 0.016, 0.015);
        col += vec3(0.060, 0.078, 0.070) * smoothstep(-0.5, 0.9, d.y);
  
        // Large red panel (right-back) with a warm orange falloff, plus a narrow red card (left-back)
        float red1 = panel(d, normalize(vec3(0.78, 0.08, -0.62)), vec3(0.0, 1.0, 0.0), vec2(0.44, 0.95), 0.10);
        float red2 = panel(d, normalize(vec3(-0.62, 0.18, -0.76)), vec3(0.0, 1.0, 0.0), vec2(0.20, 0.70), 0.06);
        vec3 redGrad = mix(rubyPanel, vec3(0.95, 0.10, 0.02), smoothstep(0.3, 0.9, d.y));
        col += redGrad * red1 * 1.7;
        col += rubyPanel * red2 * 1.5;
  
        // White softboxes & strips
        float key = panel(d, normalize(vec3(0.48, 0.58, 0.66)), vec3(0.0, 1.0, 0.0), vec2(0.36, 0.24), 0.05);
        float stripL = panel(d, normalize(vec3(-0.92, 0.05, 0.38)), vec3(0.0, 1.0, 0.0), vec2(0.06, 0.95), 0.03);
        float stripB = panel(d, normalize(vec3(0.10, 0.12, -1.0)), vec3(0.0, 1.0, 0.0), vec2(0.045, 0.85), 0.03);
        float top = panel(d, vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0), vec2(0.45, 0.12), 0.05);
        col += vec3(1.0, 0.99, 0.97) * key * 4.2;
        col += vec3(0.95, 0.98, 1.0) * stripL * 3.6;
        col += vec3(1.0, 0.97, 0.95) * stripB * 2.6;
        col += vec3(0.92, 0.96, 1.0) * top * 2.6;
  
        // Lavender / periwinkle card (lower-left front)
        float lav = panel(d, normalize(vec3(-0.58, -0.52, 0.62)), vec3(0.0, 1.0, 0.0), vec2(0.60, 0.48), 0.08);
        col += lavenderPanel * lav * 1.5;
  
        return col * EXPOSURE;
      }
  
      // One wavelength channel: refract in, bounce around inside (TIR / Fresnel), refract out each time
      float traceChannel(vec3 pEntry, vec3 rd, vec3 nFront, float ior, vec3 mask) {
        vec3 glassTint = vec3(0.30, 0.10, 0.20);
        float sigma = dot(glassTint, mask);
  
        vec3 d = refract(rd, nFront, 1.0 / ior);
        vec3 p = pEntry;
        float thr = 1.0;
        float path = 0.0;
        float acc = 0.0;
  
        for (int b = 0; b < 5; b++) {
          vec3 nN, nF;
          vec3 o = p + d * 0.002;
          vec2 h = intersectIco(o, d, CRYSTAL_SIZE, nN, nF);
          float t = max(h.y, 0.0);
          vec3 pe = o + d * t;
          path += t;
          float att = exp(-sigma * path);
  
          vec3 nIn = -nF;
          float cosT = clamp(dot(d, nF), 0.0, 1.0);
          float F = fresnel(cosT, ior);
  
          // Refracted back edges seen through the glass (thin silver seams with a dark core)
          float eg, vg;
          bevelNormal(pe, CRYSTAL_SIZE, BEVEL_WIDTH, nF, eg, vg);
          float seam = 1.0 - smoothstep(0.004, 0.016, eg);
          float seamCore = 1.0 - smoothstep(0.0, 0.004, eg);
  
          vec3 dt = refract(d, nIn, ior);
          if (F < 1.0 && dot(dt, dt) > 0.0) {
            acc += dot(env(localToWorld(dt)), mask) * (1.0 - F) * thr * att * (1.0 - seamCore * 0.6);
          }
          acc += (seam - seamCore * 0.7) * 0.32 * thr * att;
  
          thr *= F;
          if (thr < 0.004) break;
          d = reflect(d, nIn);
          p = pe;
        }
        acc += dot(env(localToWorld(d)), mask) * thr * 0.6;
        return acc;
      }
  
      vec3 aces(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }
  
      vec3 shadeCrystal(vec3 ro, vec3 rd, float tHit, vec3 nFlat) {
        vec3 p = ro + rd * tHit;
        float eg, vg;
        vec3 n = bevelNormal(p, CRYSTAL_SIZE, BEVEL_WIDTH, nFlat, eg, vg);
        if (dot(n, rd) > 0.0) n = nFlat;
  
        float cosI = clamp(dot(n, -rd), 0.0, 1.0);
        float F = fresnel(cosI, 1.0 / IOR_BASE);
        vec3 refl = env(localToWorld(reflect(rd, n)));
  
        vec3 trans = vec3(0.0);
        for (int ch = 0; ch < 3; ch++) {
          float fc = float(ch);
          vec3 mask = vec3(fc < 0.5 ? 1.0 : 0.0, (fc > 0.5 && fc < 1.5) ? 1.0 : 0.0, fc > 1.5 ? 1.0 : 0.0);
          float ior = IOR_BASE + (fc - 1.0) * DISPERSION * 0.5;
          trans += mask * traceChannel(p, rd, n, ior, mask);
        }
  
        vec3 c = trans * (1.0 - F) + refl * F;
  
        // Front ground-glass edges: bright silver band with a dark centre line (double-line cut-glass look)
        vec3 nW = localToWorld(n);
        float keyL = 0.55 + 0.45 * max(dot(nW, normalize(vec3(0.4, 0.7, 0.6))), 0.0);
        float band = 1.0 - smoothstep(BEVEL_WIDTH * 0.45, BEVEL_WIDTH * 1.05, eg);
        float core = 1.0 - smoothstep(0.0, BEVEL_WIDTH * 0.22, eg);
        c = mix(c, vec3(0.72, 0.75, 0.77) * keyL * 1.25, band * 0.36);
        c *= 1.0 - core * 0.45;
        float vtx = 1.0 - smoothstep(0.0, BEVEL_WIDTH * 1.6, vg);
        c += vec3(1.0) * vtx * 0.35 * keyL;
  
        return c;
      }
  
      void main() {
        float minDim = min(uResolution.x, uResolution.y);
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / minDim;
  
        vec3 roW = vec3(0.0, 0.0, 5.2);
        vec3 rdW = normalize(vec3(uv, -1.94));
        vec3 ro = worldToLocal(roW);
        vec3 rd = worldToLocal(rdW);
  
        // Clean pure-black stage (no background streaks or halo)
        vec3 col = vec3(0.0);
  
        vec3 nN, nF;
        vec2 h = intersectIco(ro, rd, CRYSTAL_SIZE, nN, nF);
        float miss = h.x - h.y;
        float px = 3.2 / minDim;
  
        if (h.y > 0.0 && miss < px) {
          float cov = 1.0 - smoothstep(-px, px, miss);
          vec3 g = shadeCrystal(ro, rd, max(h.x, 0.0), nN);
          col = mix(col, g, cov);
        }
  
        col = aces(col * 1.05);
        col = pow(col, vec3(1.0 / 2.2));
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
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Link error:', gl.getProgramInfoLog(prog));
      return;
    }
  
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  
    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uResolution = gl.getUniformLocation(prog, 'uResolution');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uRot = gl.getUniformLocation(prog, 'uRot');
  
    let rotX = 0.42;
    let rotY = 0.28;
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
      velX = dx * 0.0075;
      velY = dy * 0.0075;
      rotX += velX;
      rotY += velY;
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
        rotX += 0.0045 + velX;
        rotY += 0.0018 + Math.sin(t * 0.4) * 0.0016 + velY;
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

export function Asset30({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Asset30Props) {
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

    initAsset30Runtime({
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
      className={className ? `fv-assets-asset-30 ${className}` : 'fv-assets-asset-30'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Asset30;
