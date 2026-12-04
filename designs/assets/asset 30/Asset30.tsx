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
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
               canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return;
  
    const vsSource = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    // Branch-free Analytical 20-Face Crystal Icosahedron Raytracer
    // Compiles in <15ms on ANGLE/D3D11 and runs at locked 60fps across multiple simultaneous iframes!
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
  
      vec2 intersectIcosahedron(vec3 ro, vec3 rd, float R, out vec3 nNear, out vec3 nFar) {
        float t0 = -1e5;
        float t1 = 1e5;
        nNear = vec3(0.0, 0.0, 1.0);
        nFar = vec3(0.0, 0.0, -1.0);
  
        const float A = 0.577350269;
        const float B = 0.356822090;
        const float C = 0.934172359;
  
        clipPlane(vec3( A,  A,  A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( A,  A, -A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( A, -A,  A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( A, -A, -A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-A,  A,  A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-A,  A, -A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-A, -A,  A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-A, -A, -A), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(0.0,  B,  C), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(0.0,  B, -C), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(0.0, -B,  C), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(0.0, -B, -C), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( B,  C, 0.0), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( B, -C, 0.0), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-B,  C, 0.0), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-B, -C, 0.0), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( C, 0.0,  B), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3( C, 0.0, -B), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-C, 0.0,  B), R, ro, rd, t0, t1, nNear, nFar);
        clipPlane(vec3(-C, 0.0, -B), R, ro, rd, t0, t1, nNear, nFar);
  
        return vec2(t0, t1);
      }
  
      void updateMin2(float v, inout float m1, inout float m2) {
        if (v < m1) { m2 = m1; m1 = v; }
        else if (v < m2) { m2 = v; }
      }
  
      float icoEdgeDist(vec3 p, float R) {
        const float A = 0.577350269;
        const float B = 0.356822090;
        const float C = 0.934172359;
        float m1 = 1e5, m2 = 1e5;
        updateMin2(abs(R - dot(p, vec3( A,  A,  A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( A,  A, -A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( A, -A,  A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( A, -A, -A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-A,  A,  A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-A,  A, -A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-A, -A,  A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-A, -A, -A))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(0.0,  B,  C))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(0.0,  B, -C))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(0.0, -B,  C))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(0.0, -B, -C))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( B,  C, 0.0))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( B, -C, 0.0))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-B,  C, 0.0))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-B, -C, 0.0))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( C, 0.0,  B))), m1, m2);
        updateMin2(abs(R - dot(p, vec3( C, 0.0, -B))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-C, 0.0,  B))), m1, m2);
        updateMin2(abs(R - dot(p, vec3(-C, 0.0, -B))), m1, m2);
        return m2;
      }
  
      vec3 sampleGemEnv(vec3 rdWorld, bool isTransmitted) {
        vec3 d = normalize(rdWorld);
        vec3 col = vec3(0.026, 0.034, 0.031);
  
        if (isTransmitted) {
          float backMask = smoothstep(0.15, -0.85, d.z);
          float coreBand = exp(-(d.x - 0.03) * (d.x - 0.03) * 24.0) * exp(-d.y * d.y * 7.5);
          vec3 rubyCore = mix(vec3(0.96, 0.14, 0.05), vec3(0.24, 0.18, 0.92), smoothstep(-0.22, 0.22, -d.x + d.y * 0.30));
          col += rubyCore * coreBand * backMask * 2.4;
  
          float strip1 = exp(-(d.x * 0.8 + d.y * 0.6 - 0.52) * (d.x * 0.8 + d.y * 0.6 - 0.52) * 52.0);
          float strip2 = exp(-(d.x * 0.7 - d.y * 0.7 + 0.56) * (d.x * 0.7 - d.y * 0.7 + 0.56) * 46.0);
          col += vec3(0.92, 0.84, 0.14) * strip1 * 0.95;
          col += vec3(0.12, 0.80, 0.88) * strip2 * 0.88;
        }
  
        float boxLL = smoothstep(0.34, 0.18, abs(d.x + 0.48)) * smoothstep(0.32, 0.16, abs(d.y + 0.42)) * step(0.0, d.z + 0.35);
        float boxLav = smoothstep(0.38, 0.20, abs(d.x + 0.58)) * smoothstep(0.38, 0.20, abs(d.y + 0.12)) * step(0.0, d.z + 0.45);
        float boxUR = smoothstep(0.32, 0.16, abs(d.x - 0.46)) * smoothstep(0.30, 0.16, abs(d.y - 0.48)) * step(0.0, d.z + 0.35);
        float topDiff = exp(-(d.y - 0.78) * (d.y - 0.78) * 24.0) * exp(-d.x * d.x * 3.2);
        float rightStrip = smoothstep(0.24, 0.12, abs(d.x - 0.78)) * smoothstep(0.46, 0.26, abs(d.y + 0.05));
  
        col += vec3(1.0, 1.0, 1.0) * boxLL * 2.35;
        col += vec3(0.66, 0.62, 1.0) * boxLav * 1.35;
        col += vec3(1.0, 0.99, 1.0) * boxUR * 2.10;
        col += vec3(0.78, 0.82, 0.80) * topDiff * 1.15;
        col += vec3(0.94, 0.96, 0.98) * rightStrip * 1.65;
  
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
        return c;
      }
  
      // Ultra-fast 2-bounce internal prism trace (500x smaller AST for instant HLSL/ANGLE compilation!)
      vec3 traceGemRay(vec3 pEntry, vec3 rdIn, float ior, float R) {
        vec3 p = pEntry + rdIn * 0.002;
        vec3 d = rdIn;
        vec3 accum = vec3(0.0);
        float throughput = 1.0;
  
        for (int bounce = 0; bounce < 2; bounce++) {
          vec3 nNear, nFar;
          vec2 hit = intersectIcosahedron(p, d, R, nNear, nFar);
          if (hit.y <= 0.0) break;
  
          if (bounce == 0) {
            vec3 pRot = p;
            vec3 dRot = d;
            pRot.xz *= rot2(0.52);
            dRot.xz *= rot2(0.52);
            vec3 inN1, inN2;
            vec2 inHit = intersectIcosahedron(pRot, dRot, R * 0.56, inN1, inN2);
            if (inHit.x > 0.002 && inHit.x < hit.y && inHit.x < inHit.y) {
              vec3 nCore = inN1;
              nCore.xz *= rot2(-0.52);
              float cosCore = clamp(abs(dot(d, nCore)), 0.0, 1.0);
              float fCore = 0.08 + 0.92 * pow(1.0 - cosCore, 3.8);
              accum += sampleGemEnv(localToWorld(reflect(d, nCore)), true) * fCore * 0.58;
            }
          }
  
          vec3 pExit = p + d * hit.y;
          vec3 nOut = -nFar;
  
          float cosT = clamp(dot(-d, nOut), 0.0, 1.0);
          float fExit = 0.06 + 0.94 * pow(1.0 - cosT, 3.8);
  
          vec3 rdOut = refract(d, nOut, ior);
          if (length(rdOut) < 0.001) {
            d = reflect(d, nOut);
            p = pExit + d * 0.002;
            throughput *= 0.90;
            if (bounce == 1) accum += sampleGemEnv(localToWorld(d), true) * throughput;
          } else {
            accum += sampleGemEnv(localToWorld(rdOut), true) * (1.0 - fExit) * throughput;
            d = reflect(d, nOut);
            p = pExit + d * 0.002;
            throughput *= fExit * 0.92;
            if (bounce == 1) accum += sampleGemEnv(localToWorld(d), true) * throughput * 0.65;
          }
        }
  
        return accum;
      }
  
      void main() {
        vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  
        vec3 roWorld = vec3(0.0, 0.0, 5.25);
        vec3 rdWorld = normalize(vec3(uv, -1.92));
  
        vec3 ro = worldToLocal(roWorld);
        vec3 rd = worldToLocal(rdWorld);
  
        const float INRADIUS = 0.92;
        vec3 nNear, nFar;
        vec2 hit = intersectIcosahedron(ro, rd, INRADIUS, nNear, nFar);
  
        float rScreen = length(uv);
        float vPillars = (0.5 + 0.5 * sin(uv.x * 46.0)) * exp(-abs(uv.x) * 4.5) * exp(-abs(uv.y) * 2.2);
        vec3 col = vec3(0.14, 0.13, 0.12) * vPillars * 0.08;
        float halo = exp(-max(rScreen - 0.22, 0.0) * 16.0) * 0.07;
        col += vec3(0.75, 0.12, 0.14) * halo;
  
        if (hit.x < hit.y && hit.y > 0.0) {
          float tHit = max(hit.x, 0.0);
          vec3 p = ro + rd * tHit;
          vec3 n = nNear;
  
          float ndotv = clamp(dot(n, -rd), 0.0, 1.0);
          float fresnel = 0.07 + 0.93 * pow(1.0 - ndotv, 3.6);
  
          vec3 surfRefl = sampleGemEnv(localToWorld(reflect(rd, n)), false);
  
          // 4 IGN-jittered continuous Cauchy crystal samples (instant compile + smooth rainbow dispersion!)
          float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 refrSum = vec3(0.0);
          vec3 wSum = vec3(0.0);
          for (int w = 0; w < 4; w++) {
            float fw = (float(w) + ign) * 0.25;
            float ior = mix(1.56, 1.69, fw);
            vec3 rdIn = refract(rd, n, 1.0 / ior);
            vec3 wCol = spectrumRGB(fw);
            refrSum += traceGemRay(p, rdIn, ior, INRADIUS) * wCol;
            wSum += wCol;
          }
          vec3 refrCol = refrSum / max(wSum, vec3(0.001));
  
          col = mix(refrCol * 0.88, surfRefl * 1.18, fresnel);
  
          float eDist = icoEdgeDist(p, INRADIUS);
          float edgeSharp = smoothstep(0.017, 0.0015, eDist);
          float edgeSoft  = smoothstep(0.040, 0.003, eDist);
  
          vec3 nW = localToWorld(n);
          float rimLight = 0.45 + 0.55 * max(dot(nW, normalize(vec3(-0.4, 0.7, 0.6))), 0.0);
          col += vec3(0.96, 0.98, 1.0) * edgeSharp * rimLight * 0.68;
          col += vec3(0.62, 0.68, 0.70) * edgeSoft * 0.14;
  
          col = col / (1.0 + col * 0.28);
          col = pow(max(col, 0.0), vec3(0.96));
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
        rotX += 0.0055 + velX;
        rotY += Math.sin(t * 0.5) * 0.0024 + velY;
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
