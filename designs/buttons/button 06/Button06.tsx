'use client';

/**
 * Button 06 — Kinetic Split-Text Shutter
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button06Props {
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
.fv-buttons-button-06 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-06 {
    --bone: #f4f1ea;
    --vermilion: #ff3b1f;
    --ink: #0c0c0d;
  }

  .fv-buttons-button-06 *, .fv-buttons-button-06 *::before, .fv-buttons-button-06 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-06 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Inter", sans-serif;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  .fv-buttons-button-06 .shutter-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 18px;
    padding: 20px 34px;
    border: 1px solid rgba(244, 241, 234, 0.35);
    border-radius: 2px;
    background: #0c0c0d;
    color: var(--bone);
    cursor: pointer;
    overflow: hidden;
    transition: border-color 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.2s ease;
  }

  .fv-buttons-button-06 .shutter-btn:hover {
    border-color: var(--bone);
  }

  .fv-buttons-button-06 .shutter-btn:active {
    transform: scale(0.97);
  }

  .fv-buttons-button-06 .shutter-curtain {
    position: absolute;
    inset: 0;
    background: var(--bone);
    transform: translateY(102%);
    transition: transform 0.48s cubic-bezier(0.76, 0, 0.24, 1);
    z-index: 0;
  }

  .fv-buttons-button-06 .shutter-btn:hover .shutter-curtain {
    transform: translateY(0%);
  }

  .fv-buttons-button-06 .shutter-btn.accent .shutter-curtain {
    background: var(--vermilion);
  }

  .fv-buttons-button-06 .shutter-btn.accent:hover {
    border-color: var(--vermilion);
  }

  .fv-buttons-button-06 .split-text {
    position: relative;
    z-index: 2;
    display: inline-flex;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    line-height: 1.2;
  }

  .fv-buttons-button-06 .char-slot {
    position: relative;
    display: inline-block;
    overflow: hidden;
    height: 1.25em;
  }

  .fv-buttons-button-06 .char-slot.space {
    width: 0.45em;
  }

  .fv-buttons-button-06 .char-top, .fv-buttons-button-06 .char-bottom {
    display: block;
    transition: transform 0.46s cubic-bezier(0.76, 0, 0.24, 1);
    transition-delay: var(--d, 0ms);
  }

  .fv-buttons-button-06 .char-top {
    color: var(--bone);
  }

  .fv-buttons-button-06 .char-bottom {
    position: absolute;
    top: 100%;
    left: 0;
    color: var(--ink);
    font-family: Georgia, "Times New Roman", serif;
    font-style: italic;
    font-weight: 400;
  }

  .fv-buttons-button-06 .shutter-btn.accent .char-bottom {
    color: #ffffff;
  }

  .fv-buttons-button-06 .shutter-btn:hover .char-top, .fv-buttons-button-06 .shutter-btn:hover .char-bottom {
    transform: translateY(-100%);
  }

  .fv-buttons-button-06 .arrow-box {
    position: relative;
    z-index: 2;
    width: 22px;
    height: 22px;
    overflow: hidden;
    display: grid;
    place-items: center;
  }

  .fv-buttons-button-06 .arrow-icon {
    position: absolute;
    width: 18px;
    height: 18px;
    transition: transform 0.44s cubic-bezier(0.76, 0, 0.24, 1);
  }

  .fv-buttons-button-06 .arrow-primary {
    color: var(--vermilion);
    transform: translate(0, 0);
  }

  .fv-buttons-button-06 .arrow-secondary {
    color: var(--ink);
    transform: translate(-130%, 130%);
  }

  .fv-buttons-button-06 .shutter-btn.accent .arrow-secondary {
    color: #ffffff;
  }

  .fv-buttons-button-06 .shutter-btn:hover .arrow-primary {
    transform: translate(130%, -130%);
  }

  .fv-buttons-button-06 .shutter-btn:hover .arrow-secondary {
    transform: translate(0, 0);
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
function initButton06Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('shutterBtn');
      const container = document.getElementById('splitText');
      const phrases = ['View Archive', 'Open Edition'];
      let idx = 0;
  
      function renderLabel(text?: any) {
        container.innerHTML = '';
        [...text].forEach((ch: any, i: any) => {
          const slot = document.createElement('span');
          slot.className = ch === ' ' ? 'char-slot space' : 'char-slot';
          slot.style.setProperty('--d', `${i * 22}ms`);
          slot.innerHTML = `<span class="char-top">${ch === ' ' ? '&nbsp;' : ch}</span><span class="char-bottom">${ch === ' ' ? '&nbsp;' : ch}</span>`;
          container.appendChild(slot);
        });
      }
  
      renderLabel(phrases[0]);
  
      btn.addEventListener('click', () => {
        idx = (idx + 1) % phrases.length;
        btn.classList.toggle('accent', idx === 1);
        renderLabel(phrases[idx]);
      });
}
/* eslint-enable */

export function Button06({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button06Props) {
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

    initButton06Runtime({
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
      className={className ? `fv-buttons-button-06 ${className}` : 'fv-buttons-button-06'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="shutter-btn" id="shutterBtn" type="button">
            <span className="shutter-curtain" aria-hidden="true"></span>
            <span className="split-text" id="splitText"></span>
            <span className="arrow-box" aria-hidden="true">
              <svg className="arrow-icon arrow-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 17L17 7M17 7H8M17 7V16" />
              </svg>
              <svg className="arrow-icon arrow-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M7 17L17 7M17 7H8M17 7V16" />
              </svg>
            </span>
          </button>
    </div>
  );
}

export default Button06;
