'use client';

/**
 * Button 15 — Acoustic Synth Waveform Pill
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Button15Props {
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
.fv-buttons-button-15 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-buttons-button-15 *, .fv-buttons-button-15 *::before, .fv-buttons-button-15 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-buttons-button-15 {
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

  .fv-buttons-button-15 .synth-btn {
    position: relative;
    width: 282px;
    height: 68px;
    padding: 8px 18px 8px 10px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: linear-gradient(180deg, #1b1d24 0%, #0d0f14 100%);
    box-shadow:
      inset 0 1.5px 1px rgba(255, 255, 255, 0.18),
      inset 0 -3px 8px rgba(0, 0, 0, 0.8);
    display: inline-flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    overflow: hidden;
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease;
  }

  .fv-buttons-button-15 .synth-btn:hover {
    transform: translateY(-2px);
    border-color: rgba(255, 107, 44, 0.65);
  }

  .fv-buttons-button-15 .synth-btn:active {
    transform: scale(0.975);
  }

  .fv-buttons-button-15 .synth-btn:focus-visible {
    outline: 2px solid #ff6b2c;
    outline-offset: 4px;
  }

  .fv-buttons-button-15 .play-cap {
    position: relative;
    z-index: 2;
    width: 50px;
    height: 50px;
    flex-shrink: 0;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 28%, #ff935c 0%, #ff5500 58%, #b83700 100%);
    box-shadow:
      inset 0 2px 2px rgba(255, 255, 255, 0.55),
      0 0 16px rgba(255, 85, 0, 0.45);
    display: grid;
    place-items: center;
    color: #ffffff;
    transition: background 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
  }

  .fv-buttons-button-15 .synth-btn.playing .play-cap {
    background: radial-gradient(circle at 35% 28%, #6ee7b7 0%, #10b981 58%, #047857 100%);
    box-shadow:
      inset 0 2px 2px rgba(255, 255, 255, 0.6),
      0 0 18px rgba(16, 185, 129, 0.65);
  }

  .fv-buttons-button-15 .play-cap svg {
    width: 18px;
    height: 18px;
  }

  .fv-buttons-button-15 .scope-box {
    position: relative;
    flex: 1;
    height: 48px;
    border-radius: 999px;
    background: #07080c;
    border: 1px solid rgba(255, 255, 255, 0.08);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 14px;
  }

  .fv-buttons-button-15 #waveCanvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .fv-buttons-button-15 .scope-meta {
    position: relative;
    z-index: 2;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    pointer-events: none;
  }

  .fv-buttons-button-15 .scope-title {
    font-size: 12.5px;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: #f8fafc;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
  }

  .fv-buttons-button-15 .scope-hz {
    font-family: "SF Mono", "JetBrains Mono", ui-monospace, monospace;
    font-size: 10.5px;
    font-weight: 700;
    color: #fdba74;
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
  }

  .fv-buttons-button-15 .synth-btn.playing .scope-hz {
    color: #6ee7b7;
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
function initButton15Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  const btn = document.getElementById('btn');
      const scopeBox = document.getElementById('scopeBox');
      const canvas = document.getElementById('waveCanvas');
      const ctx = canvas.getContext('2d');
      const label = document.getElementById('label');
      const hzEl = document.getElementById('hz');
      const icon = document.getElementById('icon');
  
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let W = 190, H = 48;
  
      function resize() {
        const r = scopeBox.getBoundingClientRect();
        W = Math.max(120, r.width);
        H = Math.max(36, r.height);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener('resize', resize);
  
      let hoverAmt = 0;
      let targetHover = 0;
      let normX = 0.5;
      let playing = false;
      let burstAmp = 0;
      let chordIdx = 0;
      let audioCtx: any = null;
  
      const CHORDS = [
        [261.63, 329.63, 392.0, 523.25],
        [293.66, 369.99, 440.0, 587.33],
        [220.0, 277.18, 329.63, 440.0]
      ];
  
      function playChord(freqs?: any) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume();
          const now = audioCtx.currentTime;
          freqs.forEach((f: any, idx: any) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.58);
          });
        } catch (_) {}
      }
  
      btn.addEventListener('pointerenter', () => {
        targetHover = 1;
      });
  
      btn.addEventListener('pointermove', (e: any) => {
        const r = btn.getBoundingClientRect();
        normX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const freqDisp = Math.round(220 + normX * 660);
        hzEl.textContent = `${freqDisp}Hz`;
      });
  
      btn.addEventListener('pointerleave', () => {
        targetHover = 0;
        hzEl.textContent = playing ? '528Hz' : '440Hz';
      });
  
      btn.addEventListener('click', () => {
        playing = !playing;
        btn.classList.toggle('playing', playing);
        burstAmp = 1.0;
        playChord(CHORDS[chordIdx % CHORDS.length]);
        chordIdx++;
  
        if (playing) {
          label.textContent = 'Oscillating';
          hzEl.textContent = '528Hz';
          icon.innerHTML = '<rect x="7" y="6" width="3.8" height="12" rx="1"/><rect x="13.2" y="6" width="3.8" height="12" rx="1"/>';
        } else {
          label.textContent = 'Synth Pulse';
          hzEl.textContent = '440Hz';
          icon.innerHTML = '<path d="M8 5.5v13l10.5-6.5L8 5.5z"/>';
        }
      });
  
      function render(now?: any) {
        const t = now * 0.001;
        hoverAmt += (targetHover - hoverAmt) * 0.12;
        burstAmp *= 0.93;
  
        ctx.clearRect(0, 0, W, H);
        const midY = H * 0.5;
        const baseAmp = (playing ? 12 : 5.5) + hoverAmt * 7 + burstAmp * 11;
        const freqMult = 1.6 + normX * 2.6;
  
        const ribbons = playing
          ? [
              { col: 'rgba(16, 185, 129, 0.9)', speed: 5.2, f: 1.0, w: 2.0 },
              { col: 'rgba(56, 189, 248, 0.65)', speed: -3.8, f: 1.45, w: 1.5 },
              { col: 'rgba(167, 243, 208, 0.45)', speed: 7.1, f: 2.1, w: 1.1 }
            ]
          : [
              { col: 'rgba(255, 107, 44, 0.92)', speed: 3.6, f: 1.0, w: 2.0 },
              { col: 'rgba(251, 191, 36, 0.6)', speed: -2.7, f: 1.5, w: 1.4 },
              { col: 'rgba(244, 63, 94, 0.45)', speed: 4.9, f: 2.05, w: 1.1 }
            ];
  
        for (const rb of ribbons) {
          ctx.beginPath();
          for (let x = 0; x <= W; x += 3) {
            const u = x / W;
            const env = Math.sin(u * Math.PI);
            const y =
              midY +
              Math.sin(u * Math.PI * 2 * freqMult * rb.f + t * rb.speed) *
                baseAmp *
                env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = rb.col;
          ctx.lineWidth = rb.w;
          ctx.stroke();
        }
  
        requestAnimationFrame(render);
      }
      requestAnimationFrame(render);
}
/* eslint-enable */

export function Button15({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Button15Props) {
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

    initButton15Runtime({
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
      className={className ? `fv-buttons-button-15 ${className}` : 'fv-buttons-button-15'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <button className="synth-btn" id="btn" type="button">
            <span className="play-cap" id="cap">
              <svg id="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l10.5-6.5L8 5.5z" />
              </svg>
            </span>
            <span className="scope-box" id="scopeBox">
              <canvas id="waveCanvas"></canvas>
              <span className="scope-meta">
                <span className="scope-title" id="label">Synth Pulse</span>
                <span className="scope-hz" id="hz">440Hz</span>
              </span>
            </span>
          </button>
    </div>
  );
}

export default Button15;
