'use client';

/**
 * Button 09 — Cyber Glitch Matrix Decrypt
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button09Props {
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
.fv-buttons-button-09 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-09 {
    --cyan: #00f5d4;
    --magenta: #ff2a85;
  }

  .fv-buttons-button-09 *, .fv-buttons-button-09 *::before, .fv-buttons-button-09 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-09 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: "JetBrains Mono", "SF Mono", ui-monospace, Consolas, monospace;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  .fv-buttons-button-09 .cyber-wrap {
    position: relative;
    padding: 12px;
  }

  .fv-buttons-button-09 .reticle {
    position: absolute;
    width: 10px;
    height: 10px;
    border-color: rgba(0, 245, 212, 0.55);
    border-style: solid;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease;
    pointer-events: none;
  }
  .fv-buttons-button-09 .r-tl { top: 0; left: 0; border-width: 2px 0 0 2px; }
  .fv-buttons-button-09 .r-tr { top: 0; right: 0; border-width: 2px 2px 0 0; }
  .fv-buttons-button-09 .r-bl { bottom: 0; left: 0; border-width: 0 0 2px 2px; }
  .fv-buttons-button-09 .r-br { bottom: 0; right: 0; border-width: 0 2px 2px 0; }

  .fv-buttons-button-09 .cyber-wrap:hover .r-tl { transform: translate(-4px, -4px); border-color: var(--cyan); }
  .fv-buttons-button-09 .cyber-wrap:hover .r-tr { transform: translate(4px, -4px); border-color: var(--cyan); }
  .fv-buttons-button-09 .cyber-wrap:hover .r-bl { transform: translate(-4px, 4px); border-color: var(--cyan); }
  .fv-buttons-button-09 .cyber-wrap:hover .r-br { transform: translate(4px, 4px); border-color: var(--cyan); }

  .fv-buttons-button-09 .cyber-btn {
    position: relative;
    min-width: 254px;
    height: 62px;
    padding: 0 28px;
    border: none;
    background: var(--cyan);
    color: var(--cyan);
    cursor: pointer;
    clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);
    display: grid;
    place-items: center;
    transition: transform 0.15s ease;
  }

  .fv-buttons-button-09 .cyber-btn::before {
    content: "";
    position: absolute;
    inset: 2px;
    background: linear-gradient(180deg, #0b1c22 0%, #050d11 100%);
    clip-path: polygon(13px 0, 100% 0, 100% calc(100% - 13px), calc(100% - 13px) 100%, 0 100%, 0 13px);
    z-index: 0;
  }

  .fv-buttons-button-09 .cyber-btn:active {
    transform: scale(0.97);
  }

  .fv-buttons-button-09 .cyber-btn.granted {
    background: #39ff14;
    color: #39ff14;
  }

  .fv-buttons-button-09 .scan-bar {
    position: absolute;
    left: 0;
    right: 0;
    height: 2px;
    background: var(--cyan);
    top: -4px;
    opacity: 0;
    z-index: 3;
    pointer-events: none;
  }

  .fv-buttons-button-09 .cyber-btn:hover .scan-bar {
    opacity: 0.9;
    animation: scanSweep 1.1s linear infinite;
  }

  @keyframes scanSweep {
    0% { top: 0%; }
    100% { top: 100%; }
  }

  .fv-buttons-button-09 .cyber-content {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .fv-buttons-button-09 .glitch-text {
    position: relative;
    display: inline-block;
  }

  .fv-buttons-button-09 .cyber-btn:hover .glitch-text {
    text-shadow:
      -2px 0 var(--magenta),
      2px 0 rgba(0, 245, 212, 0.85);
  }

  .fv-buttons-button-09 .tag {
    font-size: 10px;
    padding: 3px 6px;
    border: 1px solid currentColor;
    opacity: 0.85;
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
function initButton09Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('btn');
      const textEl = document.getElementById('text');
      const tagEl = document.getElementById('tag');
  
      const CHARS = '!<>-_\\/[]{}—=+*^?#01ABCDEF';
      let frameId: any = null;
      let granted = false;
  
      function scrambleTo(target?: any) {
        if (frameId) cancelAnimationFrame(frameId);
        let iteration = 0;
  
        function step() {
          const out = target
            .split('')
            .map((ch: any, index: any) => {
              if (ch === ' ') return ' ';
              if (index < iteration) return target[index];
              return CHARS[Math.floor(Math.random() * CHARS.length)];
            })
            .join('');
  
          textEl.textContent = out;
          iteration += 0.45;
          if (iteration <= target.length) {
            frameId = requestAnimationFrame(step);
          } else {
            textEl.textContent = target;
            frameId = null;
          }
        }
        step();
      }
  
      btn.addEventListener('pointerenter', () => {
        scrambleTo(granted ? 'ACCESS GRANTED' : 'DECRYPT NODE');
      });
  
      btn.addEventListener('click', () => {
        granted = !granted;
        btn.classList.toggle('granted', granted);
        tagEl.textContent = granted ? 'AUTH' : '0x09';
        scrambleTo(granted ? 'ACCESS GRANTED' : 'DECRYPT NODE');
      });
}
/* eslint-enable */

export function Button09({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button09Props) {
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

    initButton09Runtime({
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
      className={className ? `fv-buttons-button-09 ${className}` : 'fv-buttons-button-09'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="cyber-wrap">
            <span className="reticle r-tl"></span>
            <span className="reticle r-tr"></span>
            <span className="reticle r-bl"></span>
            <span className="reticle r-br"></span>
            <button className="cyber-btn" id="btn" type="button">
              <span className="scan-bar" aria-hidden="true"></span>
              <span className="cyber-content">
                <span className="tag" id="tag">0x09</span>
                <span className="glitch-text" id="text">DECRYPT NODE</span>
              </span>
            </button>
          </div>
    </div>
  );
}

export default Button09;
