'use client';

/**
 * Button 20 — Harmonic Tension String Pluck
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button20Props {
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
.fv-buttons-button-20 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-20 *, .fv-buttons-button-20 *::before, .fv-buttons-button-20 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-20 {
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

  .fv-buttons-button-20 .bridge-btn {
    position: relative;
    width: 284px;
    height: 82px;
    border-radius: 18px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background:
      radial-gradient(circle at 50% 50%, #1c1917 0%, #0c0a09 72%);
    box-shadow:
      inset 0 2px 3px rgba(255, 255, 255, 0.12),
      inset 0 -4px 12px rgba(0, 0, 0, 0.9);
    cursor: pointer;
    overflow: hidden;
    display: grid;
    place-items: center;
    padding: 0;
    transition: border-color 0.25s ease, transform 0.18s ease;
  }

  .fv-buttons-button-20 .bridge-btn:hover {
    border-color: rgba(251, 191, 36, 0.55);
  }

  .fv-buttons-button-20 .bridge-btn:active {
    transform: scale(0.98);
  }

  .fv-buttons-button-20 .bridge-btn:focus-visible {
    outline: 2px solid #fbbf24;
    outline-offset: 4px;
  }

  .fv-buttons-button-20 .nut {
    position: absolute;
    top: 10px;
    bottom: 10px;
    width: 6px;
    border-radius: 3px;
    background: linear-gradient(180deg, #fde68a 0%, #b45309 50%, #78350f 100%);
    z-index: 2;
    pointer-events: none;
  }
  .fv-buttons-button-20 .nut-l { left: 10px; }
  .fv-buttons-button-20 .nut-r { right: 10px; }

  .fv-buttons-button-20 #stringCanvas {
    position: absolute;
    inset: 0;
    width: 284px;
    height: 82px;
    pointer-events: none;
    z-index: 3;
  }

  .fv-buttons-button-20 .sound-pill {
    position: relative;
    z-index: 4;
    padding: 8px 20px;
    border-radius: 999px;
    background: rgba(12, 10, 9, 0.84);
    border: 1px solid rgba(253, 230, 138, 0.35);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    color: #fef3c7;
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    pointer-events: none;
    transition: transform 0.2s ease, border-color 0.2s ease;
  }

  .fv-buttons-button-20 .bridge-btn:hover .sound-pill {
    border-color: rgba(253, 230, 138, 0.75);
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
function initButton20Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('btn');
      const canvas = document.getElementById('stringCanvas');
      const ctx = canvas.getContext('2d');
      const label = document.getElementById('label');
  
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = 284, H = 82;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
  
      const strings = [
        { y: 17, amp: 0, vel: 0, px: W / 2, freq: 261.63, col: '#fde68a' },
        { y: 33, amp: 0, vel: 0, px: W / 2, freq: 329.63, col: '#fbbf24' },
        { y: 49, amp: 0, vel: 0, px: W / 2, freq: 392.00, col: '#f59e0b' },
        { y: 65, amp: 0, vel: 0, px: W / 2, freq: 493.88, col: '#fb923c' }
      ];
  
      let lastY: any = null;
      let chordMode = 0;
      const CHORD_SETS = [
        { name: 'Cmaj7 Strum', notes: [261.63, 329.63, 392.00, 493.88] },
        { name: 'Fmaj9 Strum', notes: [349.23, 440.00, 523.25, 659.25] },
        { name: 'Am9 Strum', notes: [220.00, 261.63, 329.63, 493.88] }
      ];
  
      let audioCtx: any = null;
      function playPluck(freq?: any, vol: any = 0.09) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const osc2 = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc2.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc2.frequency.setValueAtTime(freq * 2, now);
  
          gain.gain.setValueAtTime(vol, now);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
  
          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now);
          osc2.start(now);
          osc.stop(now + 0.68);
          osc2.stop(now + 0.68);
        } catch (_) {}
      }
  
      function pluckString(s: any, xPos: any, strength?: any) {
        s.px = Math.max(36, Math.min(W - 36, xPos));
        s.vel += strength;
        playPluck(s.freq, Math.min(0.11, Math.abs(strength) * 0.009));
      }
  
      btn.addEventListener('pointermove', (e: any) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
  
        if (lastY !== null) {
          for (const s of strings) {
            if ((lastY < s.y && y >= s.y) || (lastY > s.y && y <= s.y)) {
              const dir = y > lastY ? 1 : -1;
              pluckString(s, x, dir * 11);
            }
          }
        }
        lastY = y;
      });
  
      btn.addEventListener('pointerleave', () => {
        lastY = null;
      });
  
      btn.addEventListener('click', (e: any) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX ? e.clientX - r.left : W / 2;
        const set = CHORD_SETS[chordMode % CHORD_SETS.length];
        chordMode++;
        label.textContent = set.name;
  
        strings.forEach((s: any, i: any) => {
          s.freq = set.notes[i];
          setTimeout(() => {
            pluckString(s, x, (i % 2 === 0 ? 1 : -1) * 13);
          }, i * 52);
        });
      });
  
      function animate() {
        ctx.clearRect(0, 0, W, H);
  
        for (const s of strings) {
          const force = -s.amp * 0.34;
          s.vel = (s.vel + force) * 0.90;
          s.amp += s.vel;
  
          ctx.beginPath();
          ctx.moveTo(14, s.y);
          ctx.quadraticCurveTo(s.px, s.y + s.amp, W - 14, s.y);
          ctx.strokeStyle = s.col;
          ctx.lineWidth = 1.6 + Math.min(1.4, Math.abs(s.amp) * 0.08);
          ctx.shadowColor = s.col;
          ctx.shadowBlur = Math.min(12, Math.abs(s.amp) * 0.9);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
  
        requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
}
/* eslint-enable */

export function Button20({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button20Props) {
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

    initButton20Runtime({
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
      className={className ? `fv-buttons-button-20 ${className}` : 'fv-buttons-button-20'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="bridge-btn" id="btn" type="button">
            <span className="nut nut-l"></span>
            <span className="nut nut-r"></span>
            <canvas id="stringCanvas" width="284" height="82"></canvas>
            <span className="sound-pill" id="label">Strum Chord</span>
          </button>
    </div>
  );
}

export default Button20;
