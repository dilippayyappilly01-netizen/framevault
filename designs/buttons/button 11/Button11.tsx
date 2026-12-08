'use client';

/**
 * Button 11 — Slide-to-Unlock Magnetic Rail
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button11Props {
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
.fv-buttons-button-11 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-11 *, .fv-buttons-button-11 *::before, .fv-buttons-button-11 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-11 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    user-select: none;
    touch-action: none;
  }

  .fv-buttons-button-11 .rail {
    position: relative;
    width: 304px;
    height: 68px;
    padding: 6px;
    border-radius: 999px;
    background: linear-gradient(180deg, #0d1016 0%, #171b24 100%);
    border: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: inset 0 4px 12px rgba(0, 0, 0, 0.8);
    overflow: hidden;
    display: flex;
    align-items: center;
  }

  .fv-buttons-button-11 .rail-fill {
    position: absolute;
    left: 6px;
    top: 6px;
    bottom: 6px;
    width: 56px;
    border-radius: 999px;
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.25), rgba(16, 185, 129, 0.72));
    pointer-events: none;
  }

  .fv-buttons-button-11 .rail-prompt {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding-left: 34px;
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    background: linear-gradient(
      90deg,
      rgba(148, 163, 184, 0.35) 0%,
      rgba(248, 250, 252, 0.95) 50%,
      rgba(148, 163, 184, 0.35) 100%
    );
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: shimmer 2.4s linear infinite;
    pointer-events: none;
  }

  .fv-buttons-button-11 .rail.unlocked .rail-prompt {
    padding-left: 0;
    padding-right: 28px;
    background: none;
    color: #ecfdf5;
    animation: none;
  }

  @keyframes shimmer {
    0% { background-position: 120% 0; }
    100% { background-position: -120% 0; }
  }

  .fv-buttons-button-11 .thumb {
    position: relative;
    z-index: 3;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.32);
    background: radial-gradient(circle at 35% 30%, #ffffff 0%, #cbd5e1 42%, #475569 100%);
    box-shadow: inset 0 2px 3px rgba(255, 255, 255, 0.85);
    cursor: grab;
    display: grid;
    place-items: center;
    color: #0f172a;
    will-change: transform;
  }

  .fv-buttons-button-11 .thumb:active {
    cursor: grabbing;
  }

  .fv-buttons-button-11 .rail.unlocked .thumb {
    background: radial-gradient(circle at 35% 30%, #d1fae5 0%, #10b981 55%, #065f46 100%);
    color: #ffffff;
    border-color: rgba(167, 243, 208, 0.7);
    box-shadow: inset 0 2px 3px rgba(255, 255, 255, 0.6);
  }

  .fv-buttons-button-11 .thumb svg {
    width: 22px;
    height: 22px;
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
function initButton11Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const rail = document.getElementById('rail');
      const fill = document.getElementById('fill');
      const prompt = document.getElementById('prompt');
      const thumb = document.getElementById('thumb');
      const icon = document.getElementById('icon');
  
      const MAX_X = 304 - 12 - 56;
      let dragging = false;
      let unlocked = false;
      let startPointerX = 0;
      let startOffset = 0;
      let currentX = 0;
  
      function setPos(x?: any, animate: any = false) {
        currentX = Math.max(0, Math.min(MAX_X, x));
        thumb.style.transition = animate ? 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
        fill.style.transition = animate ? 'width 0.36s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
        thumb.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
        fill.style.width = `${(56 + currentX).toFixed(1)}px`;
  
        const ratio = currentX / MAX_X;
        rail.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
        if (!unlocked) {
          prompt.style.opacity = String(Math.max(0.15, 1 - ratio * 1.15));
        }
      }
  
      function setUnlocked(state?: any) {
        unlocked = state;
        rail.classList.toggle('unlocked', unlocked);
        if (unlocked) {
          setPos(MAX_X, true);
          prompt.style.opacity = '1';
          prompt.textContent = 'Deployed';
          icon.innerHTML = '<path d="M5 13l4 4L19 7"/>';
        } else {
          setPos(0, true);
          prompt.style.opacity = '1';
          prompt.textContent = 'Slide to Deploy';
          icon.innerHTML = '<path d="M9 6l6 6-6 6"/>';
        }
      }
  
      thumb.addEventListener('pointerdown', (e: any) => {
        if (unlocked) {
          setUnlocked(false);
          return;
        }
        dragging = true;
        startPointerX = e.clientX;
        startOffset = currentX;
        thumb.setPointerCapture(e.pointerId);
      });
  
      thumb.addEventListener('pointermove', (e: any) => {
        if (!dragging) return;
        setPos(startOffset + (e.clientX - startPointerX), false);
      });
  
      function endDrag() {
        if (!dragging) return;
        dragging = false;
        if (currentX / MAX_X >= 0.82) {
          setUnlocked(true);
        } else {
          setPos(0, true);
        }
      }
  
      thumb.addEventListener('pointerup', endDrag);
      thumb.addEventListener('pointercancel', endDrag);
}
/* eslint-enable */

export function Button11({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button11Props) {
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

    initButton11Runtime({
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
      className={className ? `fv-buttons-button-11 ${className}` : 'fv-buttons-button-11'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="rail" id="rail" role="slider" aria-label="Slide to deploy" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
            <div className="rail-fill" id="fill"></div>
            <div className="rail-prompt" id="prompt">Slide to Deploy</div>
            <button className="thumb" id="thumb" type="button" aria-label="Drag handle">
              <svg id="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
    </div>
  );
}

export default Button11;
