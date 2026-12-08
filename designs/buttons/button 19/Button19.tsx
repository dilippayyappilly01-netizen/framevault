'use client';

/**
 * Button 19 — Singularity Gravity Well
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button19Props {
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
.fv-buttons-button-19 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-19 *, .fv-buttons-button-19 *::before, .fv-buttons-button-19 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-19 {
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

  .fv-buttons-button-19 .gravity-stage {
    position: relative;
    width: 360px;
    height: 176px;
    display: grid;
    place-items: center;
  }

  .fv-buttons-button-19 #accretionCanvas {
    position: absolute;
    inset: 0;
    width: 360px;
    height: 176px;
    pointer-events: none;
  }

  .fv-buttons-button-19 .horizon-btn {
    position: relative;
    z-index: 2;
    width: 224px;
    height: 60px;
    border-radius: 999px;
    border: 1px solid rgba(251, 191, 36, 0.45);
    background: radial-gradient(circle at 50% 50%, #030305 55%, #161124 100%);
    box-shadow:
      0 0 22px rgba(245, 158, 11, 0.28),
      inset 0 0 14px rgba(251, 191, 36, 0.22);
    color: #fef3c7;
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: 0.11em;
    text-transform: uppercase;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.3s ease, box-shadow 0.3s ease;
  }

  .fv-buttons-button-19 .horizon-btn:hover {
    transform: scale(1.03);
    border-color: rgba(253, 224, 71, 0.85);
    box-shadow:
      0 0 28px rgba(245, 158, 11, 0.45),
      inset 0 0 18px rgba(251, 191, 36, 0.35);
  }

  .fv-buttons-button-19 .horizon-btn:active {
    transform: scale(0.95);
  }

  .fv-buttons-button-19 .horizon-btn:focus-visible {
    outline: 2px solid #fbbf24;
    outline-offset: 5px;
  }

  .fv-buttons-button-19 .horizon-btn.warped {
    border-color: rgba(192, 132, 252, 0.82);
    color: #f3e8ff;
    box-shadow:
      0 0 28px rgba(168, 85, 247, 0.48),
      inset 0 0 18px rgba(192, 132, 252, 0.35);
  }

  .fv-buttons-button-19 .singularity-ring {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #000000;
    border: 2px solid #fbbf24;
    box-shadow: 0 0 8px #f59e0b;
    transition: border-color 0.3s ease, box-shadow 0.3s ease;
  }

  .fv-buttons-button-19 .horizon-btn.warped .singularity-ring {
    border-color: #c084fc;
    box-shadow: 0 0 10px #a855f7;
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
function initButton19Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const stage = document.getElementById('stage');
      const canvas = document.getElementById('accretionCanvas');
      const ctx = canvas.getContext('2d');
      const btn = document.getElementById('btn');
      const label = document.getElementById('label');
  
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 360, H = 176;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
  
      const CX = W / 2, CY = H / 2;
      const COUNT = 72;
      const particles: any[] = [];
  
      for (let i = 0; i < COUNT; i++) {
        particles.push({
          angle: (Math.PI * 2 * i) / COUNT + Math.random() * 0.3,
          rx: 122 + Math.random() * 44,
          ry: 42 + Math.random() * 26,
          speed: 0.012 + Math.random() * 0.016,
          size: 1.3 + Math.random() * 2.1,
          ox: 0,
          oy: 0
        });
      }
  
      let mx = -999, my = -999, hasMouse = false;
      let warped = false;
      let collapse = 0;
  
      stage.addEventListener('pointermove', (e: any) => {
        const r = stage.getBoundingClientRect();
        mx = e.clientX - r.left;
        my = e.clientY - r.top;
        hasMouse = true;
      });
  
      stage.addEventListener('pointerleave', () => {
        hasMouse = false;
      });
  
      btn.addEventListener('click', () => {
        warped = !warped;
        btn.classList.toggle('warped', warped);
        label.textContent = warped ? 'Space Warped' : 'Enter Horizon';
        collapse = 1.0;
      });
  
      function tick() {
        ctx.clearRect(0, 0, W, H);
        collapse *= 0.92;
  
        const tilt = -0.18;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);
  
        for (let i = 0; i < COUNT; i++) {
          const p = particles[i];
          p.angle += p.speed * (hasMouse ? 1.65 : 1) * (warped ? -1.25 : 1);
  
          const scale = 1 - collapse * 0.55;
          const ex = Math.cos(p.angle) * p.rx * scale;
          const ey = Math.sin(p.angle) * p.ry * scale;
  
          let px = CX + ex * cosT - ey * sinT;
          let py = CY + ex * sinT + ey * cosT;
  
          if (hasMouse) {
            const dx = mx - px;
            const dy = my - py;
            const dist = Math.hypot(dx, dy);
            if (dist < 120) {
              const pull = (1 - dist / 120) * 18;
              p.ox += ((dx / (dist + 1)) * pull - p.ox) * 0.16;
              p.oy += ((dy / (dist + 1)) * pull - p.oy) * 0.16;
            } else {
              p.ox *= 0.9;
              p.oy *= 0.9;
            }
          } else {
            p.ox *= 0.9;
            p.oy *= 0.9;
          }
  
          px += p.ox;
          py += p.oy;
  
          // Tail tangent
          const tx = -Math.sin(p.angle) * 8;
          const ty = Math.cos(p.angle) * 3.5;
  
          ctx.beginPath();
          ctx.moveTo(px - tx, py - ty);
          ctx.lineTo(px, py);
          const alpha = 0.35 + 0.55 * ((Math.sin(p.angle) + 1) * 0.5);
          ctx.strokeStyle = warped
            ? `rgba(${i % 2 ? '192,132,252' : '56,189,248'}, ${alpha.toFixed(2)})`
            : `rgba(${i % 2 ? '251,191,36' : '251,113,133'}, ${alpha.toFixed(2)})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
  
        if (collapse > 0.04) {
          ctx.beginPath();
          ctx.ellipse(CX, CY, 115 + (1 - collapse) * 58, 38 + (1 - collapse) * 24, tilt, 0, Math.PI * 2);
          ctx.strokeStyle = warped
            ? `rgba(192, 132, 252, ${(collapse * 0.85).toFixed(2)})`
            : `rgba(253, 224, 71, ${(collapse * 0.85).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
  
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
}
/* eslint-enable */

export function Button19({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button19Props) {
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

    initButton19Runtime({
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
      className={className ? `fv-buttons-button-19 ${className}` : 'fv-buttons-button-19'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="gravity-stage" id="stage">
            <canvas id="accretionCanvas" width="360" height="176"></canvas>
            <button className="horizon-btn" id="btn" type="button">
              <span className="singularity-ring"></span>
              <span id="label">Enter Horizon</span>
            </button>
          </div>
    </div>
  );
}

export default Button19;
