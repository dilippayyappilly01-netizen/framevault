'use client';

/**
 * Button 03 — Orbital Plasma Beam
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button03Props {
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
.fv-buttons-button-03 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-03 {
    --cyan: #22d3ee;
    --violet: #a855f7;
    --pink: #f472b6;
    --text: #f8fafc;
  }

  @property --angle {
    syntax: "<angle>";
    initial-value: 0deg;
    inherits: false;
  }

  .fv-buttons-button-03 *, .fv-buttons-button-03 *::before, .fv-buttons-button-03 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-03 {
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

  .fv-buttons-button-03 .plasma-btn {
    position: relative;
    padding: 2px;
    border: none;
    border-radius: 16px;
    background: conic-gradient(
      from var(--angle),
      transparent 0deg,
      var(--cyan) 55deg,
      #ffffff 72deg,
      var(--violet) 115deg,
      transparent 175deg,
      transparent 200deg,
      var(--pink) 265deg,
      var(--cyan) 320deg,
      transparent 360deg
    );
    cursor: pointer;
    animation: orbitSpin 3.4s linear infinite;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .fv-buttons-button-03 .plasma-btn:hover {
    animation-duration: 1.25s;
    transform: translateY(-2px) scale(1.03);
  }

  .fv-buttons-button-03 .plasma-btn:active {
    transform: translateY(1px) scale(0.97);
  }

  .fv-buttons-button-03 .plasma-inner {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 16px 34px;
    border-radius: 14px;
    background:
      radial-gradient(circle at 50% 0%, rgba(34, 211, 238, 0.16), transparent 65%),
      linear-gradient(180deg, #111322 0%, #090a14 100%);
    color: var(--text);
    font-size: 14.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    overflow: hidden;
  }

  .fv-buttons-button-03 .plasma-inner::after {
    content: "";
    position: absolute;
    top: 0;
    left: -120%;
    width: 70%;
    height: 100%;
    background: linear-gradient(105deg, transparent, rgba(255, 255, 255, 0.2), transparent);
    transition: left 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }

  .fv-buttons-button-03 .plasma-btn:hover .plasma-inner::after {
    left: 140%;
  }

  .fv-buttons-button-03 .bolt {
    position: relative;
    z-index: 2;
    width: 16px;
    height: 16px;
    color: var(--cyan);
    filter: drop-shadow(0 0 6px rgba(34, 211, 238, 0.8));
    transition: transform 0.3s ease;
  }

  .fv-buttons-button-03 .plasma-btn:hover .bolt {
    transform: rotate(12deg) scale(1.15);
  }

  .fv-buttons-button-03 .plasma-text {
    position: relative;
    z-index: 2;
  }

  .fv-buttons-button-03 .plasma-spark {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
    z-index: 1;
    animation: sparkPop 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes sparkPop {
    0% {
      transform: translate(-50%, -50%) translate(0, 0) scale(1);
      opacity: 1;
    }
    100% {
      transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(0);
      opacity: 0;
    }
  }

  .fv-buttons-button-03 .plasma-btn.pulse .plasma-inner {
    background:
      radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.42), transparent 72%),
      linear-gradient(180deg, #171a30 0%, #090a14 100%);
  }

  @keyframes orbitSpin {
    from { --angle: 0deg; }
    to { --angle: 360deg; }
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
function initButton03Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('plasmaBtn');
      const inner = document.getElementById('plasmaInner');
      const text = document.getElementById('plasmaText');
      const palette = ['#22d3ee', '#a855f7', '#f472b6', '#ffffff'];
      let chargeCount = 0;
  
      btn.addEventListener('click', (e: any) => {
        chargeCount++;
        btn.classList.add('pulse');
        setTimeout(() => btn.classList.remove('pulse'), 220);
        text.textContent = `Flux Surge #${chargeCount}`;
  
        const rect = inner.getBoundingClientRect();
        const ox = e.clientX - rect.left;
        const oy = e.clientY - rect.top;
  
        for (let i = 0; i < 16; i++) {
          const spark = document.createElement('span');
          spark.className = 'plasma-spark';
          const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
          const dist = 28 + Math.random() * 54;
          const size = 3 + Math.random() * 4;
          const color = palette[i % palette.length];
          spark.style.width = `${size}px`;
          spark.style.height = `${size}px`;
          spark.style.left = `${ox}px`;
          spark.style.top = `${oy}px`;
          spark.style.background = color;
          spark.style.boxShadow = `0 0 8px ${color}`;
          spark.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
          spark.style.setProperty('--dy', `${(Math.sin(angle) * dist).toFixed(1)}px`);
          inner.appendChild(spark);
          spark.addEventListener('animationend', () => spark.remove());
        }
      });
}
/* eslint-enable */

export function Button03({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button03Props) {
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

    initButton03Runtime({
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
      className={className ? `fv-buttons-button-03 ${className}` : 'fv-buttons-button-03'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="plasma-btn" id="plasmaBtn" type="button">
            <span className="plasma-inner" id="plasmaInner">
              <svg className="bolt" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M13 2L4.5 13.5h6L9.5 22l9.5-11.5h-6L13 2z" />
              </svg>
              <span className="plasma-text" id="plasmaText">Ignite Flux</span>
            </span>
          </button>
    </div>
  );
}

export default Button03;
