'use client';

/**
 * Button 04 — Tactile Mechanical Keycap
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button04Props {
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
.fv-buttons-button-04 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-04 {
    --key-top: #eceae4;
    --key-side: #b9b5aa;
    --key-dark: #8e8a7f;
    --accent: #ff5500;
    --green: #10b981;
    --ink: #222429;
  }

  .fv-buttons-button-04 *, .fv-buttons-button-04 *::before, .fv-buttons-button-04 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-04 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, Menlo, monospace;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  .fv-buttons-button-04 .socket {
    position: relative;
    padding: 14px;
    border-radius: 26px;
    background: linear-gradient(180deg, #111216 0%, #1d1f26 100%);
    box-shadow:
      inset 0 6px 14px rgba(0, 0, 0, 0.85),
      0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .fv-buttons-button-04 .keycap {
    position: relative;
    width: 210px;
    height: 82px;
    border: none;
    border-radius: 18px;
    background: linear-gradient(180deg, var(--key-side) 0%, var(--key-dark) 100%);
    cursor: pointer;
    padding: 0;
    transform: translateY(0);
    box-shadow:
      0 14px 0 #706c62,
      inset 0 -2px 3px rgba(0, 0, 0, 0.25);
    transition:
      transform 0.07s cubic-bezier(0.3, 0, 0.5, 1),
      box-shadow 0.07s cubic-bezier(0.3, 0, 0.5, 1);
  }

  .fv-buttons-button-04 .keycap:hover {
    filter: brightness(1.03);
  }

  .fv-buttons-button-04 .keycap.down, .fv-buttons-button-04 .keycap:active {
    transform: translateY(11px);
    box-shadow:
      0 3px 0 #706c62,
      inset 0 -1px 2px rgba(0, 0, 0, 0.3);
  }

  .fv-buttons-button-04 .keycap-face {
    position: absolute;
    inset: 5px 7px 11px 7px;
    border-radius: 13px;
    background: radial-gradient(ellipse at 50% 0%, #ffffff 0%, var(--key-top) 52%, #ddd9cf 100%);
    box-shadow:
      inset 0 2px 2px rgba(255, 255, 255, 0.9),
      inset 0 -3px 6px rgba(0, 0, 0, 0.08);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
    color: var(--ink);
  }

  .fv-buttons-button-04 .key-left {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
  }

  .fv-buttons-button-04 .key-sub {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #7c786e;
  }

  .fv-buttons-button-04 .key-title {
    font-size: 15px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: var(--ink);
  }

  .fv-buttons-button-04 .led-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .fv-buttons-button-04 .led {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow:
      inset 0 1px 2px rgba(255, 255, 255, 0.65),
      0 0 8px rgba(255, 85, 0, 0.75);
    transition: background 0.2s ease, box-shadow 0.2s ease;
  }

  .fv-buttons-button-04 .keycap.engaged .led {
    background: var(--green);
    box-shadow:
      inset 0 1px 2px rgba(255, 255, 255, 0.65),
      0 0 10px rgba(16, 185, 129, 0.85);
  }

  .fv-buttons-button-04 .count {
    font-size: 11px;
    font-weight: 700;
    color: #6b675e;
    min-width: 24px;
    text-align: right;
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
function initButton04Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const keycap = document.getElementById('keycap');
      const keyTitle = document.getElementById('keyTitle');
      const countEl = document.getElementById('count');
  
      let audioCtx: any = null;
      let presses = 0;
      let engaged = false;
  
      function playThock(isDown?: any) {
        try {
          if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            audioCtx = new Ctx();
          }
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isDown ? 210 : 320, now);
          osc.frequency.exponentialRampToValueAtTime(isDown ? 58 : 110, now + 0.045);
  
          gain.gain.setValueAtTime(isDown ? 0.22 : 0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.055);
        } catch (_) {}
      }
  
      function triggerPress() {
        presses++;
        engaged = !engaged;
        keycap.classList.toggle('engaged', engaged);
        keycap.setAttribute('aria-pressed', String(engaged));
        keyTitle.textContent = engaged ? 'ENGAGED' : 'EXECUTE';
        countEl.textContent = String(presses).padStart(2, '0');
      }
  
      keycap.addEventListener('pointerdown', () => playThock(true));
      keycap.addEventListener('pointerup', () => playThock(false));
      keycap.addEventListener('click', triggerPress);
  
      window.addEventListener('keydown', (e: any) => {
        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          keycap.classList.add('down');
          playThock(true);
        }
      });
      window.addEventListener('keyup', (e: any) => {
        if (e.code === 'Space') {
          e.preventDefault();
          keycap.classList.remove('down');
          playThock(false);
          triggerPress();
        }
      });
}
/* eslint-enable */

export function Button04({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button04Props) {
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

    initButton04Runtime({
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
      className={className ? `fv-buttons-button-04 ${className}` : 'fv-buttons-button-04'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="socket">
            <button className="keycap" id="keycap" type="button" aria-pressed="false">
              <span className="keycap-face">
                <span className="key-left">
                  <span className="key-sub">SW-04 · TACTILE</span>
                  <span className="key-title" id="keyTitle">EXECUTE</span>
                </span>
                <span className="led-wrap">
                  <span className="count" id="count">00</span>
                  <span className="led"></span>
                </span>
              </span>
            </button>
          </div>
    </div>
  );
}

export default Button04;
