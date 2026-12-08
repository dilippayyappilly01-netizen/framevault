'use client';

/**
 * Background 257 — Liquid Rose Copper Caustic Pool
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Background257Props {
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
.fv-backgrounds-background-257 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-backgrounds-background-257 *, .fv-backgrounds-background-257 *::before, .fv-backgrounds-background-257 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  .fv-backgrounds-background-257 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #0b0405;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }
  .fv-backgrounds-background-257 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }
  .fv-backgrounds-background-257 canvas:active {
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
function initBackground257Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    // Molten burnished rose-copper fluid surface with dual-harmonic ripples, specular metallic Fresnel reflections, and interactive wake
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }) ||
               canvas.getContext('webgl', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) return;
  
    const vsSource = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    const fsSource = `
      precision highp float;
      varying vec2 vUv;
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform vec2 uPointer;
      uniform vec2 uVelocity;
      uniform vec3 uRipple;
      uniform float uPress;
      uniform float uZoom;
  
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
  
      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453123);
      }
  
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
  
      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += amp * noise(p);
          p = rot * p * 2.02 + vec2(1.9, 7.3);
          amp *= 0.5;
        }
        return v;
      }
  
      float ign(vec2 p) {
        return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
      }
  
  
      void main() {
        float FLUID_SCALE = 2.5;
        float WAVE_SPEED = 0.36;
        float RIPPLE_DECAY = 1.35;
        float METALLIC_GLOW = 1.38;
  
        vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
        vec2 p = (vUv - 0.5) * aspect * FLUID_SCALE * uZoom;
        vec2 ptr = (uPointer - 0.5) * aspect * FLUID_SCALE * uZoom;
        float t = uTime * WAVE_SPEED;
  
        vec2 ripC = (uRipple.xy - 0.5) * aspect * FLUID_SCALE * uZoom;
        float ripAge = max(0.0, uTime - uRipple.z);
  
        // Heightfield combining organic domain-warped swells + pointer wake + click ring
        vec2 q = vec2(fbm(p * 1.1 + t * 0.6), fbm(p * 1.1 - t * 0.5 + 3.4));
        float hCenter = fbm(p * 1.35 + 1.65 * q - uVelocity * 0.9);
        float dPtr = length(p - ptr);
        hCenter += sin(dPtr * 11.0 - uTime * 3.8) * exp(-dPtr * 1.9) * (0.08 + 0.12 * uPress);
        hCenter += sin((length(p - ripC) - ripAge * 1.9) * 16.0) * exp(-pow(length(p - ripC) - ripAge * 1.9, 2.0) * 8.0) * exp(-ripAge * RIPPLE_DECAY) * 0.16;
  
        float eps = 0.014;
        vec2 qx = vec2(fbm((p + vec2(eps, 0.0)) * 1.1 + t * 0.6), fbm((p + vec2(eps, 0.0)) * 1.1 - t * 0.5 + 3.4));
        float hx = fbm((p + vec2(eps, 0.0)) * 1.35 + 1.65 * qx - uVelocity * 0.9);
        vec2 qy = vec2(fbm((p + vec2(0.0, eps)) * 1.1 + t * 0.6), fbm((p + vec2(0.0, eps)) * 1.1 - t * 0.5 + 3.4));
        float hy = fbm((p + vec2(0.0, eps)) * 1.35 + 1.65 * qy - uVelocity * 0.9);
  
        vec3 norm = normalize(vec3((hCenter - hx) * 24.0, (hCenter - hy) * 24.0, 1.0));
        vec3 light1 = normalize(vec3(ptr - p, 0.95));
        vec3 light2 = normalize(vec3(-0.6, 0.8, 0.7));
  
        float spec1 = pow(max(0.0, dot(reflect(-light1, norm), vec3(0.0, 0.0, 1.0))), 28.0);
        float spec2 = pow(max(0.0, dot(reflect(-light2, norm), vec3(0.0, 0.0, 1.0))), 14.0);
        float fresnel = pow(1.0 - max(0.0, norm.z), 2.2);
  
        vec3 oxbloodShadow = vec3(0.045, 0.015, 0.020);
        vec3 burnishedRose = vec3(0.560, 0.215, 0.175);
        vec3 moltenCopper  = vec3(0.925, 0.515, 0.345);
        vec3 blushChrome   = vec3(0.995, 0.885, 0.815);
  
        vec3 col = mix(oxbloodShadow, burnishedRose, smoothstep(0.2, 0.78, hCenter));
        col = mix(col, moltenCopper, clamp(spec2 * 0.85 + fresnel * 0.75, 0.0, 1.0));
        col += blushChrome * spec1 * METALLIC_GLOW;
  
        col += (ign(gl_FragCoord.xy) - 0.5) * 0.008;
        gl_FragColor = vec4(1.0 - exp(-col * 1.22), 1.0);
      }
    `;
  
    function compileShader(type: any, src?: any) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error('Shader compile error:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
  
    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;
  
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
  
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  
    const uResolution = gl.getUniformLocation(prog, 'uResolution');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPointer = gl.getUniformLocation(prog, 'uPointer');
    const uVelocity = gl.getUniformLocation(prog, 'uVelocity');
    const uRipple = gl.getUniformLocation(prog, 'uRipple');
    const uPress = gl.getUniformLocation(prog, 'uPress');
    const uZoom = gl.getUniformLocation(prog, 'uZoom');
  
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();
  
    let ptrX = 0.5, ptrY = 0.5, tPtrX = 0.5, tPtrY = 0.5;
    let velX = 0.0, velY = 0.0;
    let ripX = 0.5, ripY = 0.5, ripT = -20.0;
    let press = 0.0, tPress = 0.0;
    let zoom = 1.0, tZoom = 1.0;
    let nowSec = 0.0;
  
    window.addEventListener('pointermove', (e: any) => {
      const nx = e.clientX / Math.max(window.innerWidth, 1);
      const ny = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      velX += (nx - tPtrX) * 0.85;
      velY += (ny - tPtrY) * 0.85;
      tPtrX = nx;
      tPtrY = ny;
    });
  
    window.addEventListener('pointerdown', (e: any) => {
      tPress = 1.0;
      ripX = e.clientX / Math.max(window.innerWidth, 1);
      ripY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      ripT = nowSec;
    });
  
    window.addEventListener('pointerup', () => { tPress = 0.0; });
    window.addEventListener('pointerleave', () => { tPress = 0.0; });
    window.addEventListener('wheel', (e: any) => {
      tZoom = Math.max(0.62, Math.min(1.75, tZoom + e.deltaY * 0.00055));
    }, { passive: true });
  
    function render(now?: any) {
      const t = now * 0.001;
      nowSec = t;
  
      ptrX += (tPtrX - ptrX) * 0.08;
      ptrY += (tPtrY - ptrY) * 0.08;
      velX *= 0.91;
      velY *= 0.91;
      press += (tPress - press) * 0.09;
      zoom += (tZoom - zoom) * 0.08;
  
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uPointer, ptrX, ptrY);
      gl.uniform2f(uVelocity, velX, velY);
      gl.uniform3f(uRipple, ripX, ripY, ripT);
      gl.uniform1f(uPress, press);
      gl.uniform1f(uZoom, zoom);
  
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Background257({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Background257Props) {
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

    initBackground257Runtime({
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
      className={className ? `fv-backgrounds-background-257 ${className}` : 'fv-backgrounds-background-257'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Background257;
