'use client';

/**
 * Button 18 — Nixie Vacuum Tube Filament
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button18Props {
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
.fv-buttons-button-18 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-18 *, .fv-buttons-button-18 *::before, .fv-buttons-button-18 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-18 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    display: grid;
    place-items: center;
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, Consolas, monospace;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  .fv-buttons-button-18 .nixie-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 72px;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .fv-buttons-button-18 .nixie-btn:hover {
    transform: translateY(-2px);
  }

  .fv-buttons-button-18 .nixie-btn:active {
    transform: scale(0.975);
  }

  .fv-buttons-button-18 .nixie-btn:focus-visible {
    outline: 2px solid #fb923c;
    outline-offset: 5px;
    border-radius: 999px;
  }

  .fv-buttons-button-18 .copper-cap {
    width: 16px;
    height: 54px;
    background: linear-gradient(180deg, #fed7aa 0%, #c2410c 42%, #431407 82%, #9a3412 100%);
    border: 1px solid rgba(254, 215, 170, 0.45);
    box-shadow: inset 0 2px 3px rgba(255, 255, 255, 0.45);
  }

  .fv-buttons-button-18 .cap-left {
    border-radius: 8px 0 0 8px;
  }

  .fv-buttons-button-18 .cap-right {
    border-radius: 0 8px 8px 0;
  }

  .fv-buttons-button-18 .glass-tube {
    position: relative;
    width: 242px;
    height: 68px;
    background:
      radial-gradient(ellipse at 50% 55%, rgba(251, 146, 60, 0.24), rgba(124, 45, 18, 0.1) 58%, rgba(10, 10, 12, 0.96) 100%);
    border-top: 1.5px solid rgba(255, 255, 255, 0.36);
    border-bottom: 1.5px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      inset 0 7px 8px rgba(255, 255, 255, 0.22),
      inset 0 -8px 14px rgba(0, 0, 0, 0.88),
      0 0 24px rgba(249, 115, 22, 0.22);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 22px;
    overflow: hidden;
    transition: box-shadow 0.3s ease;
  }

  .fv-buttons-button-18 .nixie-btn:hover .glass-tube {
    box-shadow:
      inset 0 7px 8px rgba(255, 255, 255, 0.28),
      inset 0 -8px 14px rgba(0, 0, 0, 0.88),
      0 0 34px rgba(251, 146, 60, 0.48);
  }

  /* Fine anode mesh grid */
  .fv-buttons-button-18 .anode-mesh {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, 0.1) 0.75px, transparent 0.75px);
    background-size: 5px 5px;
    opacity: 0.55;
    pointer-events: none;
  }

  /* Curved borosilicate highlight */
  .fv-buttons-button-18 .tube-glare {
    position: absolute;
    left: 10px;
    right: 10px;
    top: 6px;
    height: 7px;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.52), rgba(255, 255, 255, 0));
    pointer-events: none;
  }

  .fv-buttons-button-18 .filament-wire {
    position: relative;
    z-index: 2;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.15em;
    color: #ffedd5;
    text-shadow:
      0 0 4px #fb923c,
      0 0 11px #f97316,
      0 0 22px #ea580c;
    animation: warmHum 3.2s ease-in-out infinite;
  }

  .fv-buttons-button-18 .nixie-btn:hover .filament-wire {
    color: #ffffff;
    text-shadow:
      0 0 5px #fdba74,
      0 0 14px #fb923c,
      0 0 28px #f97316;
  }

  .fv-buttons-button-18 .cathode-digits {
    position: relative;
    z-index: 2;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #fff7ed;
    text-shadow:
      0 0 5px #fb923c,
      0 0 14px #f97316,
      0 0 26px #dc2626;
  }

  .fv-buttons-button-18 .ghost-digits {
    position: absolute;
    right: 22px;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: rgba(120, 113, 108, 0.22);
    z-index: 1;
    pointer-events: none;
  }

  .fv-buttons-button-18 .ion-flash {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 50%, rgba(167, 139, 250, 0.75), rgba(251, 146, 60, 0.55) 45%, transparent 75%);
    opacity: 0;
    pointer-events: none;
    z-index: 3;
  }

  .fv-buttons-button-18 .ion-flash.strike {
    animation: arcFlash 0.38s ease-out forwards;
  }

  @keyframes arcFlash {
    0% { opacity: 1; }
    100% { opacity: 0; }
  }

  @keyframes warmHum {
    0%, 100% { opacity: 0.96; }
    48% { opacity: 1; }
    50% { opacity: 0.86; }
    52% { opacity: 1; }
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
function initButton18Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('btn');
      const flash = document.getElementById('flash');
      const digits = document.getElementById('digits');
      const label = document.getElementById('label');
  
      let count = 1;
      let audioCtx: any = null;
  
      function zapSound() {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(120, now);
          osc.frequency.exponentialRampToValueAtTime(60, now + 0.14);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.16);
        } catch (_) {}
      }
  
      btn.addEventListener('click', () => {
        count = (count % 99) + 1;
        digits.textContent = String(count).padStart(2, '0');
        label.textContent = count % 2 === 0 ? 'CHARGED' : 'IGNITE';
        flash.classList.remove('strike');
        void flash.offsetWidth;
        flash.classList.add('strike');
        zapSound();
      });
}
/* eslint-enable */

export function Button18({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button18Props) {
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

    initButton18Runtime({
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
      className={className ? `fv-buttons-button-18 ${className}` : 'fv-buttons-button-18'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="nixie-btn" id="btn" type="button">
            <span className="copper-cap cap-left"></span>
            <span className="glass-tube">
              <span className="anode-mesh"></span>
              <span className="tube-glare"></span>
              <span className="ion-flash" id="flash"></span>
              <span className="filament-wire" id="label">IGNITE</span>
              <span className="ghost-digits" aria-hidden="true">88</span>
              <span className="cathode-digits" id="digits">01</span>
            </span>
            <span className="copper-cap cap-right"></span>
          </button>
    </div>
  );
}

export default Button18;
