'use client';

/**
 * Button 08 — Morphing Blob Jelly
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button08Props {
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
.fv-buttons-button-08 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-08 *, .fv-buttons-button-08 *::before, .fv-buttons-button-08 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-08 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  .fv-buttons-button-08 .jelly-wrap {
    position: relative;
    width: 300px;
    height: 136px;
    display: grid;
    place-items: center;
  }

  .fv-buttons-button-08 #jellyCanvas {
    position: absolute;
    inset: 0;
    width: 300px;
    height: 136px;
    pointer-events: none;
  }

  .fv-buttons-button-08 .jelly-hit {
    position: relative;
    z-index: 2;
    width: 224px;
    height: 68px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: #09090b;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: 0.04em;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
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
function initButton08Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const wrap = document.getElementById('wrap');
      const canvas = document.getElementById('jellyCanvas');
      const ctx = canvas.getContext('2d');
      const btn = document.getElementById('btn');
      const label = document.getElementById('label');
  
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 300, H = 136;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
  
      const CX = W / 2, CY = H / 2;
      const HALF_W = 80;
      const R = 34;
      const NUM = 44;
  
      const points: any[] = [];
      const straightLen = HALF_W * 2;
      const arcLen = Math.PI * R;
      const totalPerim = straightLen * 2 + arcLen * 2;
  
      for (let i = 0; i < NUM; i++) {
        let s = (i / NUM) * totalPerim;
        let bx: any, by: any, nx: any, ny: any;
  
        if (s < straightLen) {
          bx = CX - HALF_W + s;
          by = CY - R;
          nx = 0; ny = -1;
        } else if (s < straightLen + arcLen) {
          const a = -Math.PI / 2 + ((s - straightLen) / arcLen) * Math.PI;
          bx = CX + HALF_W + Math.cos(a) * R;
          by = CY + Math.sin(a) * R;
          nx = Math.cos(a); ny = Math.sin(a);
        } else if (s < straightLen * 2 + arcLen) {
          bx = CX + HALF_W - (s - straightLen - arcLen);
          by = CY + R;
          nx = 0; ny = 1;
        } else {
          const a = Math.PI / 2 + ((s - straightLen * 2 - arcLen) / arcLen) * Math.PI;
          bx = CX - HALF_W + Math.cos(a) * R;
          by = CY + Math.sin(a) * R;
          nx = Math.cos(a); ny = Math.sin(a);
        }
  
        points.push({ bx, by, x: bx, y: by, vx: 0, vy: 0, nx, ny });
      }
  
      let mx = -999, my = -999, prevMx = -999, prevMy = -999;
      let colorMode = 0;
      const palettes = [
        ['#d9f99d', '#a3e635', '#22c55e', 'Squish Me'],
        ['#fecdd3', '#fb7185', '#f43f5e', 'Bouncy!'],
        ['#bae6fd', '#38bdf8', '#6366f1', 'Wobble On']
      ];
  
      wrap.addEventListener('pointermove', (e: any) => {
        const rect = wrap.getBoundingClientRect();
        prevMx = mx; prevMy = my;
        mx = e.clientX - rect.left;
        my = e.clientY - rect.top;
  
        const mvx = prevMx === -999 ? 0 : Math.max(-18, Math.min(18, mx - prevMx));
        const mvy = prevMy === -999 ? 0 : Math.max(-18, Math.min(18, my - prevMy));
  
        for (const p of points) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 56) {
            const force = (1 - dist / 56) * 0.42;
            p.vx += mvx * force + (dx / (dist + 1)) * 0.7;
            p.vy += mvy * force + (dy / (dist + 1)) * 0.7;
          }
        }
      });
  
      wrap.addEventListener('pointerleave', () => {
        mx = my = prevMx = prevMy = -999;
      });
  
      btn.addEventListener('click', () => {
        colorMode = (colorMode + 1) % palettes.length;
        label.textContent = palettes[colorMode][3];
        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          const wave = Math.sin(i * 0.9) * 5.2 + 4.2;
          p.vx += p.nx * wave;
          p.vy += p.ny * wave;
        }
      });
  
      function animate() {
        ctx.clearRect(0, 0, W, H);
  
        for (let i = 0; i < NUM; i++) {
          const p = points[i];
          const prev = points[(i - 1 + NUM) % NUM];
          const next = points[(i + 1) % NUM];
  
          const fx = (p.bx - p.x) * 0.14 + ((prev.x - prev.bx) + (next.x - next.bx)) * 0.04;
          const fy = (p.by - p.y) * 0.14 + ((prev.y - prev.by) + (next.y - next.by)) * 0.04;
          p.vx = (p.vx + fx) * 0.84;
          p.vy = (p.vy + fy) * 0.84;
        }
        for (const p of points) {
          p.x += p.vx;
          p.y += p.vy;
        }
  
        const [c0, c1, c2] = palettes[colorMode];
        const grad = ctx.createLinearGradient(CX - 110, CY - 40, CX + 110, CY + 40);
        grad.addColorStop(0, c0);
        grad.addColorStop(0.5, c1);
        grad.addColorStop(1, c2);
  
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < NUM; i++) {
          const cur = points[i];
          const next = points[(i + 1) % NUM];
          const midX = (cur.x + next.x) * 0.5;
          const midY = (cur.y + next.y) * 0.5;
          if (i === 0) {
            const prev = points[NUM - 1];
            ctx.moveTo((prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
          }
          ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
  
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.ellipse(CX, CY - 22, 86, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
  
        requestAnimationFrame(animate);
      }
      animate();
}
/* eslint-enable */

export function Button08({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button08Props) {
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

    initButton08Runtime({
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
      className={className ? `fv-buttons-button-08 ${className}` : 'fv-buttons-button-08'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="jelly-wrap" id="wrap">
            <canvas id="jellyCanvas" width="300" height="136"></canvas>
            <button className="jelly-hit" id="btn" type="button">
              <span id="label">Squish Me</span>
            </button>
          </div>
    </div>
  );
}

export default Button08;
