'use client';

/**
 * Button 17 — Perforated Foil Ticket Tear
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button17Props {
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
.fv-buttons-button-17 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-17 *, .fv-buttons-button-17 *::before, .fv-buttons-button-17 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-17 {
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

  .fv-buttons-button-17 .ticket-btn {
    position: relative;
    display: inline-flex;
    align-items: stretch;
    height: 74px;
    border: none;
    background: transparent;
    cursor: pointer;
    padding: 0;
    perspective: 700px;
  }

  .fv-buttons-button-17 .ticket-btn:focus-visible {
    outline: 2px solid #f59e0b;
    outline-offset: 6px;
    border-radius: 12px;
  }

  .fv-buttons-button-17 .ticket-body {
    position: relative;
    width: 196px;
    padding: 0 20px 0 24px;
    border-radius: 12px 0 0 12px;
    background:
      radial-gradient(circle 120px at var(--mx, 40%) var(--my, 30%), rgba(253, 230, 138, 0.25), transparent 70%),
      linear-gradient(135deg, #1c1917 0%, #0f0e0d 60%, #292218 100%);
    border: 1px solid rgba(251, 191, 36, 0.42);
    border-right: none;
    -webkit-mask-image: radial-gradient(circle 8px at 0 50%, transparent 96%, #000 100%);
    mask-image: radial-gradient(circle 8px at 0 50%, transparent 96%, #000 100%);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 3px;
    overflow: hidden;
    transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease;
  }

  .fv-buttons-button-17 .ticket-kicker {
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, monospace;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.16em;
    color: #fbbf24;
  }

  .fv-buttons-button-17 .ticket-btn.torn .ticket-kicker {
    color: #34d399;
  }

  .fv-buttons-button-17 .ticket-title {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.04em;
    background: linear-gradient(90deg, #fef3c7, #fbbf24, #fde68a);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }

  .fv-buttons-button-17 .ticket-btn.torn .ticket-title {
    background: linear-gradient(90deg, #ecfdf5, #6ee7b7);
    -webkit-background-clip: text;
    background-clip: text;
  }

  .fv-buttons-button-17 .ticket-stub {
    position: relative;
    width: 84px;
    border-radius: 0 12px 12px 0;
    background: linear-gradient(155deg, #fbbf24 0%, #d97706 55%, #92400e 100%);
    border: 1px solid rgba(254, 243, 199, 0.55);
    border-left: 2px dashed rgba(15, 14, 13, 0.72);
    -webkit-mask-image: radial-gradient(circle 8px at 100% 50%, transparent 96%, #000 100%);
    mask-image: radial-gradient(circle 8px at 100% 50%, transparent 96%, #000 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    color: #1c1917;
    transform-origin: 0% 100%;
    transition:
      transform 0.36s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.32s ease;
  }

  .fv-buttons-button-17 .ticket-btn:hover:not(.torn) .ticket-stub {
    transform: rotateZ(7deg) rotateY(-16deg) translateX(2px);
  }

  .fv-buttons-button-17 .ticket-btn.torn .ticket-stub {
    transform: translate(38px, 18px) rotateZ(26deg);
    opacity: 0;
    pointer-events: none;
  }

  .fv-buttons-button-17 .ticket-btn.torn .ticket-body {
    border-right: 2px dashed rgba(52, 211, 153, 0.55);
    border-color: rgba(52, 211, 153, 0.55);
  }

  .fv-buttons-button-17 .stub-label {
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, monospace;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.12em;
    opacity: 0.78;
  }

  .fv-buttons-button-17 .stub-num {
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, monospace;
    font-size: 13px;
    font-weight: 900;
    letter-spacing: 0.04em;
  }

  .fv-buttons-button-17 .foil-flake {
    position: absolute;
    width: 5px;
    height: 5px;
    border-radius: 1px;
    pointer-events: none;
    animation: flakeFly 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes flakeFly {
    from {
      transform: translate(0, 0) rotate(0deg) scale(1);
      opacity: 1;
    }
    to {
      transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0);
      opacity: 0;
    }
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
function initButton17Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('btn');
      const body = document.getElementById('body');
      const kicker = document.getElementById('kicker');
      const title = document.getElementById('title');
      const serial = document.getElementById('serial');
  
      let torn = false;
      let ticketNo = 482;
      let audioCtx: any = null;
  
      function playRip() {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const len = audioCtx.sampleRate * 0.09;
          const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
          }
          const src = audioCtx.createBufferSource();
          const filter = audioCtx.createBiquadFilter();
          const gain = audioCtx.createGain();
          filter.type = 'bandpass';
          filter.frequency.value = 1800;
          gain.gain.value = 0.16;
          src.buffer = buf;
          src.connect(filter);
          filter.connect(gain);
          gain.connect(audioCtx.destination);
          src.start();
        } catch (_) {}
      }
  
      btn.addEventListener('pointermove', (e: any) => {
        const r = body.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 100;
        const y = ((e.clientY - r.top) / r.height) * 100;
        body.style.setProperty('--mx', `${x.toFixed(1)}%`);
        body.style.setProperty('--my', `${y.toFixed(1)}%`);
      });
  
      btn.addEventListener('click', () => {
        if (!torn) {
          torn = true;
          btn.classList.add('torn');
          kicker.textContent = `ADMITTED · #0${ticketNo}`;
          title.textContent = 'Pass Redeemed ✓';
          playRip();
  
          const cols = ['#fbbf24', '#fef08a', '#34d399', '#f59e0b'];
          for (let i = 0; i < 14; i++) {
            const fl = document.createElement('span');
            fl.className = 'foil-flake';
            const ang = -Math.PI * 0.6 + Math.random() * Math.PI * 1.2;
            const dist = 28 + Math.random() * 52;
            fl.style.left = '196px';
            fl.style.top = `${14 + Math.random() * 46}px`;
            fl.style.background = cols[i % cols.length];
            fl.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
            fl.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(1)}px`);
            fl.style.setProperty('--rot', `${Math.round(Math.random() * 260 - 130)}deg`);
            btn.appendChild(fl);
            fl.addEventListener('animationend', () => fl.remove());
          }
        } else {
          torn = false;
          ticketNo++;
          serial.textContent = `#0${ticketNo}`;
          btn.classList.remove('torn');
          kicker.textContent = 'VIP PASS · PREMIERE';
          title.textContent = 'Claim Access';
        }
      });
}
/* eslint-enable */

export function Button17({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button17Props) {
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

    initButton17Runtime({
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
      className={className ? `fv-buttons-button-17 ${className}` : 'fv-buttons-button-17'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="ticket-btn" id="btn" type="button">
            <span className="ticket-body" id="body">
              <span className="ticket-kicker" id="kicker">VIP PASS · PREMIERE</span>
              <span className="ticket-title" id="title">Claim Access</span>
            </span>
            <span className="ticket-stub" id="stub">
              <span className="stub-label">STUB</span>
              <span className="stub-num" id="serial">#0482</span>
            </span>
          </button>
    </div>
  );
}

export default Button17;
