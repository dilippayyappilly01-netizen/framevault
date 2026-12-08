'use client';

/**
 * Button 13 — Flip-Cover Tactical Launch Switch
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button13Props {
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
.fv-buttons-button-13 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-13 *, .fv-buttons-button-13 *::before, .fv-buttons-button-13 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-13 {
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

  .fv-buttons-button-13 .housing {
    position: relative;
    width: 276px;
    height: 86px;
    padding: 10px 14px;
    border-radius: 16px;
    background: linear-gradient(180deg, #232730 0%, #12141a 100%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.16),
      inset 0 -4px 10px rgba(0, 0, 0, 0.75);
    display: flex;
    align-items: center;
    gap: 14px;
    perspective: 750px;
  }

  .fv-buttons-button-13 .screw {
    position: absolute;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #71717a, #27272a);
    box-shadow: inset 0 1px 1px rgba(0,0,0,0.8);
  }
  .fv-buttons-button-13 .s1 { top: 7px; left: 7px; }
  .fv-buttons-button-13 .s2 { top: 7px; right: 7px; }
  .fv-buttons-button-13 .s3 { bottom: 7px; left: 7px; }
  .fv-buttons-button-13 .s4 { bottom: 7px; right: 7px; }

  .fv-buttons-button-13 .telemetry {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-left: 4px;
  }

  .fv-buttons-button-13 .status-row {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 9.5px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #9ca3af;
  }

  .fv-buttons-button-13 .status-led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #f59e0b;
    box-shadow: 0 0 8px rgba(245, 158, 11, 0.8);
    transition: background 0.25s ease, box-shadow 0.25s ease;
  }

  .fv-buttons-button-13 .housing.armed .status-led {
    background: #ef4444;
    box-shadow: 0 0 10px rgba(239, 68, 68, 0.95);
    animation: blink 0.65s ease-in-out infinite alternate;
  }

  .fv-buttons-button-13 .housing.launched .status-led {
    background: #10b981;
    box-shadow: 0 0 10px rgba(16, 185, 129, 0.95);
    animation: none;
  }

  @keyframes blink {
    from { opacity: 0.45; }
    to { opacity: 1; }
  }

  .fv-buttons-button-13 .main-readout {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.09em;
    color: #f3f4f6;
  }

  .fv-buttons-button-13 .guard-latch {
    align-self: flex-start;
    border: none;
    background: rgba(255, 255, 255, 0.07);
    color: #d1d5db;
    font-family: inherit;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.12em;
    padding: 3px 7px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.2s ease, color 0.2s ease;
  }

  .fv-buttons-button-13 .guard-latch:hover {
    background: rgba(255, 255, 255, 0.16);
    color: #ffffff;
  }

  .fv-buttons-button-13 .switch-well {
    position: relative;
    width: 112px;
    height: 62px;
    border-radius: 11px;
    background: #090a0e;
    padding: 5px;
    box-shadow: inset 0 4px 10px rgba(0, 0, 0, 0.95);
    transform-style: preserve-3d;
  }

  .fv-buttons-button-13 .fire-btn {
    position: relative;
    width: 100%;
    height: 100%;
    border: none;
    border-radius: 8px;
    background:
      radial-gradient(circle at 50% 25%, #fb7185 0%, #e11d48 55%, #881337 100%);
    box-shadow:
      inset 0 2px 3px rgba(255, 255, 255, 0.55),
      0 4px 0 #4c0519,
      0 0 18px rgba(225, 29, 72, 0.35);
    color: #fff1f2;
    font-family: inherit;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.14em;
    cursor: pointer;
    transform: translateY(-1px);
    transition: transform 0.08s ease, box-shadow 0.12s ease, filter 0.2s ease;
  }

  .fv-buttons-button-13 .housing.armed .fire-btn {
    box-shadow:
      inset 0 2px 3px rgba(255, 255, 255, 0.65),
      0 4px 0 #4c0519,
      0 0 24px rgba(244, 63, 94, 0.85);
  }

  .fv-buttons-button-13 .housing.launched .fire-btn {
    background: radial-gradient(circle at 50% 25%, #6ee7b7 0%, #10b981 55%, #065f46 100%);
    box-shadow:
      inset 0 2px 3px rgba(255, 255, 255, 0.65),
      0 2px 0 #064e3b,
      0 0 22px rgba(16, 185, 129, 0.75);
    transform: translateY(1px);
  }

  .fv-buttons-button-13 .fire-btn:active {
    transform: translateY(3px);
    box-shadow:
      inset 0 1px 2px rgba(255, 255, 255, 0.4),
      0 1px 0 #4c0519;
  }

  .fv-buttons-button-13 .flip-cover {
    position: absolute;
    inset: -3px;
    border-radius: 12px;
    border: 1.5px solid rgba(251, 113, 133, 0.72);
    background:
      linear-gradient(135deg, rgba(255, 255, 255, 0.28) 0%, rgba(225, 29, 72, 0.28) 45%, rgba(136, 19, 55, 0.48) 100%);
    backdrop-filter: blur(2.5px);
    -webkit-backdrop-filter: blur(2.5px);
    box-shadow:
      inset 0 1.5px 2px rgba(255, 255, 255, 0.55),
      0 8px 16px rgba(0, 0, 0, 0.55);
    transform-origin: 50% 0%;
    transform: rotateX(0deg);
    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    z-index: 5;
  }

  .fv-buttons-button-13 .flip-cover::before {
    content: "LIFT GUARD";
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: rgba(255, 255, 255, 0.92);
    text-align: center;
    padding-top: 18px;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.75);
  }

  .fv-buttons-button-13 .hazard-lip {
    height: 11px;
    background: repeating-linear-gradient(
      -45deg,
      #facc15 0px,
      #facc15 6px,
      #18181b 6px,
      #18181b 12px
    );
    border-top: 1px solid rgba(0, 0, 0, 0.6);
  }

  .fv-buttons-button-13 .housing.armed .flip-cover, .fv-buttons-button-13 .housing.launched .flip-cover {
    transform: rotateX(112deg);
    pointer-events: none;
  }

  .fv-buttons-button-13 .spark {
    position: absolute;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    pointer-events: none;
    z-index: 9;
    animation: burst 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  @keyframes burst {
    from {
      transform: translate(-50%, -50%) translate(0, 0) scale(1.2);
      opacity: 1;
    }
    to {
      transform: translate(-50%, -50%) translate(var(--dx), var(--dy)) scale(0);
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
function initButton13Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const housing = document.getElementById('housing');
      const cover = document.getElementById('cover');
      const latchBtn = document.getElementById('latchBtn');
      const fireBtn = document.getElementById('fireBtn');
      const statusTag = document.getElementById('statusTag');
      const readout = document.getElementById('readout');
      const well = document.getElementById('well');
  
      let state = 'safe'; // safe | armed | launched
      let audioCtx: any = null;
  
      function sound(freq1: any, freq2?: any, dur: any = 0.06) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const t = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq1, t);
          osc.frequency.exponentialRampToValueAtTime(freq2, t + dur);
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.01);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.015);
        } catch (_) {}
      }
  
      function setMode(next?: any) {
        state = next;
        housing.classList.toggle('armed', state === 'armed');
        housing.classList.toggle('launched', state === 'launched');
  
        if (state === 'safe') {
          statusTag.textContent = 'SAFE · GUARDED';
          readout.textContent = 'SYS STANDBY';
          latchBtn.textContent = 'OPEN COVER';
          fireBtn.textContent = 'IGNITE';
        } else if (state === 'armed') {
          statusTag.textContent = 'ARMED · HOT';
          readout.textContent = 'READY TO FIRE';
          latchBtn.textContent = 'CLOSE GUARD';
          fireBtn.textContent = 'IGNITE';
        } else {
          statusTag.textContent = 'THRUST · NOMINAL';
          readout.textContent = 'LAUNCHED!';
          latchBtn.textContent = 'RESET GUARD';
          fireBtn.textContent = 'ACTIVE';
        }
      }
  
      cover.addEventListener('click', () => {
        sound(180, 420, 0.07);
        setMode('armed');
        fireBtn.focus();
      });
  
      cover.addEventListener('keydown', (e: any) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cover.click();
        }
      });
  
      latchBtn.addEventListener('click', () => {
        if (state === 'safe') {
          sound(180, 420, 0.07);
          setMode('armed');
        } else {
          sound(360, 120, 0.07);
          setMode('safe');
        }
      });
  
      fireBtn.addEventListener('click', () => {
        if (state === 'safe') {
          sound(180, 420, 0.07);
          setMode('armed');
          return;
        }
        if (state === 'launched') {
          sound(360, 120, 0.07);
          setMode('safe');
          return;
        }
  
        sound(120, 640, 0.14);
        setMode('launched');
  
        const colors = ['#fbbf24', '#fb7185', '#34d399', '#ffffff'];
        for (let i = 0; i < 18; i++) {
          const sp = document.createElement('span');
          sp.className = 'spark';
          const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.3;
          const dist = 34 + Math.random() * 44;
          const col = colors[i % colors.length];
          sp.style.left = '56px';
          sp.style.top = '31px';
          sp.style.background = col;
          sp.style.boxShadow = `0 0 8px ${col}`;
          sp.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
          sp.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(1)}px`);
          well.appendChild(sp);
          sp.addEventListener('animationend', () => sp.remove());
        }
      });
}
/* eslint-enable */

export function Button13({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button13Props) {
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

    initButton13Runtime({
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
      className={className ? `fv-buttons-button-13 ${className}` : 'fv-buttons-button-13'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="housing" id="housing">
            <span className="screw s1"></span>
            <span className="screw s2"></span>
            <span className="screw s3"></span>
            <span className="screw s4"></span>

            <div className="telemetry">
              <div className="status-row">
                <span className="status-led"></span>
                <span id="statusTag">SAFE · GUARDED</span>
              </div>
              <div className="main-readout" id="readout">SYS STANDBY</div>
              <button className="guard-latch" id="latchBtn" type="button">OPEN COVER</button>
            </div>

            <div className="switch-well" id="well">
              <button className="fire-btn" id="fireBtn" type="button">IGNITE</button>
              <div className="flip-cover" id="cover" role="button" tabIndex="0" aria-label="Safety cover">
                <div className="hazard-lip"></div>
              </div>
            </div>
          </div>
    </div>
  );
}

export default Button13;
