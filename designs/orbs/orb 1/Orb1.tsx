'use client';

/**
 * Orb 01 — Bioluminescent Cyan Plasma Containment Sphere
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Orb1Props {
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
.fv-orbs-orb-1 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-orbs-orb-1 *, .fv-orbs-orb-1 *::before, .fv-orbs-orb-1 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-orbs-orb-1 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-orbs-orb-1 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }

  .fv-orbs-orb-1 canvas:active {
    cursor: grabbing;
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
function initOrb1Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }) ||
               canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return;
  
    function compileShader(type: any, src?: any) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error('Shader error:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }
  
    function createProgram(vsSrc: any, fsSrc?: any) {
      const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Program link error:', gl.getProgramInfoLog(prog));
        return null;
      }
      return prog;
    }
  
    // Deterministic PRNG so the plasma topology is rich and balanced every load
    let rngState = 13374209;
    function rand() {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    }
    function randRange(a: any, b?: any) {
      return a + (b - a) * rand();
    }
  
    // =========================================================================
    // PASS 1: Volumetric Interior Plasma Core, Curl-Warped Nebular Haze & Cavity
    // =========================================================================
    const quadVS = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
  
    const volumeFS = `
      precision highp float;
      varying vec2 vUv;
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform mat3 uRot;
  
      // 3D Simplex Noise (smooth, artifact-free volumetric turbulence)
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  
      float snoise(vec3 v) {
        const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
        vec3 i  = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);
        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);
        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;
        i = mod289(i);
        vec4 p = permute(permute(permute(
                  i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));
        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;
        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);
        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);
        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);
        vec4 s0 = floor(b0) * 2.0 + 1.0;
        vec4 s1 = floor(b1) * 2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));
        vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);
        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
        p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
      }
  
      // Interleaved gradient noise for smooth raymarch dithering
      float ign(vec2 p) {
        return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
      }
  
      // Volumetric ridge plasma density
      float plasmaDensity(vec3 p, float t) {
        vec3 q = p * 2.3;
        vec3 w = vec3(
          snoise(q + vec3(t * 0.28, -t * 0.19, 0.0)),
          snoise(q + vec3(3.1, t * 0.24, -t * 0.21)),
          snoise(q + vec3(-t * 0.17, 6.7, t * 0.26))
        );
        vec3 pWarp = p + w * 0.28;
  
        float n1 = abs(snoise(pWarp * 3.4 + vec3(t * 0.22, -t * 0.16, t * 0.14)));
        float n2 = abs(snoise(pWarp * 6.8 - vec3(t * 0.30, t * 0.18, -t * 0.24) + w * 0.65));
  
        float ridge1 = pow(max(0.0, 1.0 - n1 * 2.2), 2.8);
        float ridge2 = pow(max(0.0, 1.0 - n2 * 2.4), 3.2);
        float cloud = max(0.0, 0.55 + 0.45 * snoise(pWarp * 2.1 - t * 0.14));
  
        return ridge1 * 0.72 + ridge1 * ridge2 * 1.65 + cloud * 0.16;
      }
  
      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 uv = vUv;
        uv.x *= aspect;
  
        float R = 0.72;
        float r2d = length(uv);
  
        // Subtle outer cool atmospheric bloom around glass silhouette
        vec3 col = vec3(0.0);
        vec2 dir2d = uv / max(r2d, 1e-5);
        float keyBias = 0.55 + 0.45 * clamp(dot(dir2d, normalize(vec2(-0.56, 0.83))) * 0.5 + 0.5, 0.0, 1.0);
        float outerGlow = exp(-max(0.0, r2d - R) * 18.0) * smoothstep(R + 0.24, R - 0.01, r2d);
        col += vec3(0.14, 0.42, 0.66) * outerGlow * 0.22 * keyBias;
  
        if (r2d > R + 0.006) {
          gl_FragColor = vec4(col, 1.0);
          return;
        }
  
        vec2 p2 = uv / R;
        float rNorm = length(p2);
        float zSurf = sqrt(max(0.0, 1.0 - rNorm * rNorm));
  
        // Dark crystal-glass interior cavity (creates deep contrast around the suspended plasma)
        vec3 cavityCol = mix(vec3(0.008, 0.024, 0.046), vec3(0.016, 0.048, 0.082), pow(1.0 - zSurf, 1.8));
        cavityCol *= (0.75 + 0.25 * keyBias);
  
        // Raymarch volumetric plasma nebula & inner tangled haze
        const int STEPS = 32;
        float totalLen = 2.0 * zSurf;
        float stepSize = totalLen / float(STEPS);
        float jitter = ign(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0);
  
        vec3 deepCyan   = vec3(0.06, 0.36, 0.64);
        vec3 brightCyan = vec3(0.26, 0.76, 0.98);
        vec3 coreWhite  = vec3(0.88, 0.97, 1.00);
  
        vec3 accum = vec3(0.0);
        float t = uTime;
  
        for (int i = 0; i < STEPS; i++) {
          float fi = (float(i) + jitter) / float(STEPS);
          float z = zSurf - fi * totalLen;
          vec3 pos = vec3(p2.x, p2.y, z);
          float rad = length(pos);
  
          // Concentrate volumetric plasma in inner-to-mid sphere, keeping clean dark glass margin near wall
          float envelope = smoothstep(0.84, 0.34, rad);
          if (envelope < 0.002) continue;
  
          vec3 rp = uRot * pos;
          float dens = plasmaDensity(rp, t);
          float coreBoost = exp(-rad * rad * 11.5);
  
          // Soft volumetric radial energy rays emanating from the center
          vec3 nRp = rp / max(rad, 0.001);
          float rays = pow(max(0.0, snoise(nRp * 3.8 + vec3(0.0, t * 0.18, -t * 0.14)) * 0.5 + 0.5), 2.5);
          rays *= exp(-rad * 2.8) * smoothstep(0.04, 0.22, rad);
  
          float intensity = (dens * envelope * (0.48 + coreBoost * 1.9) + rays * 0.42);
          vec3 sCol = mix(deepCyan, brightCyan, clamp(dens * 0.55 + coreBoost * 0.85, 0.0, 1.0));
          sCol = mix(sCol, coreWhite, clamp(coreBoost * 1.1 + pow(dens, 2.6) * 0.18, 0.0, 1.0));
  
          // Front-to-back depth tint (slightly richer cerulean in back hemisphere)
          float depthWeight = 0.72 + 0.28 * (z * 0.5 + 0.5);
          accum += sCol * intensity * depthWeight * stepSize;
        }
  
        // Organic pulsing white-cyan plasma core
        float pulse = 1.0 + 0.045 * sin(t * 2.3) + 0.025 * sin(t * 5.1);
        vec3 coreDir = uRot * vec3(p2, zSurf * 0.35);
        float coreShimmer = 0.86 + 0.14 * snoise(coreDir * 6.5 + vec3(t * 0.7, -t * 0.5, t * 0.4));
  
        float core1 = exp(-rNorm * rNorm * 42.0) * 0.84 * pulse * coreShimmer;
        float core2 = exp(-rNorm * rNorm * 11.0) * 0.52 * pulse;
        float core3 = exp(-rNorm * rNorm * 3.0)  * 0.28;
  
        vec3 interior = cavityCol + accum * 1.18;
        interior += coreWhite * core1;
        interior += brightCyan * core2;
        interior += deepCyan * core3;
  
        float edgeMask = 1.0 - smoothstep(R - 0.004, R + 0.003, r2d);
        col = mix(col, interior, edgeMask);
  
        gl_FragColor = vec4(col, 1.0);
      }
    `;
  
    // =========================================================================
    // PASS 2: 3D Animated Electric Plasma Filaments (Curving Volumetric Ribbons)
    // =========================================================================
    const ribbonVS = `
      precision highp float;
  
      attribute float aU;         // 0..1 along strand
      attribute float aSide;      // -1 or +1 across ribbon width
      attribute vec4 aParams1;    // x: radius, y: arcSpan, z: freqA, w: seed
      attribute vec4 aParams2;    // x: tiltX, y: tiltY, z: width, w: layer (0=inner, 1=mid, 2=outer)
      attribute vec4 aParams3;    // x: twist, y: radialAmp, z: speed, w: brightness
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform mat3 uRot;
  
      varying float vU;
      varying float vSide;
      varying float vDepth;
      varying float vEnergy;
      varying float vLayer;
  
      // Smooth 3D trigonometric curl-like displacement (pure GPU, silky 60fps)
      vec3 curlDisplace(vec3 p, float t, float seed) {
        float s1 = seed * 6.2831;
        float s2 = seed * 13.71;
        vec3 d1 = vec3(
          sin(p.y * 4.6 + t * 1.15 + s1) * cos(p.z * 3.8 - t * 0.85),
          sin(p.z * 4.4 - t * 1.05 + s2) * cos(p.x * 4.1 + t * 0.90),
          sin(p.x * 4.8 + t * 0.95 - s1) * cos(p.y * 3.9 + t * 1.10)
        );
        vec3 d2 = vec3(
          cos(p.z * 9.5 - t * 1.9 + s2),
          cos(p.x * 9.1 + t * 2.1 - s1),
          cos(p.y * 9.8 - t * 1.7 + s1)
        );
        return d1 * 0.14 + d2 * 0.038;
      }
  
      vec3 evalStrand(float u, float t) {
        float baseR = aParams1.x;
        float span  = aParams1.y;
        float freqA = aParams1.z;
        float seed  = aParams1.w;
  
        float tiltX = aParams2.x;
        float tiltY = aParams2.y;
        float layer = aParams2.w;
  
        float twist = aParams3.x;
        float rAmp  = aParams3.y;
        float spd   = aParams3.z;
  
        float angle = (u - 0.5) * span + t * spd * 0.35 + seed * 6.2831;
        float lat   = sin(u * freqA * 3.14159 + seed * 12.0 + t * spd * 0.55) * twist;
        // Arch outward in middle and curve softly inward near ends
        float rMod  = baseR + rAmp * sin(u * 3.14159 * (1.0 + floor(mod(seed * 7.0, 2.0))) + t * spd * 0.7 + seed * 9.0);
        rMod = clamp(rMod, 0.06, 0.84);
  
        float cl = cos(lat);
        vec3 p = vec3(
          cos(angle) * cl,
          sin(lat),
          sin(angle) * cl
        ) * rMod;
  
        // Tilt ribbon plane into 3D orientation
        float cx = cos(tiltX), sx = sin(tiltX);
        float cy = cos(tiltY), sy = sin(tiltY);
        p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
        p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  
        // Apply organic 3D plasma curl writhe
        float curlScale = mix(0.65, 1.15, layer * 0.5);
        p += curlDisplace(p, t * (0.75 + 0.35 * abs(spd)), seed) * curlScale;
  
        // Keep strictly inside glass containment sphere
        float len = length(p);
        if (len > 0.85) {
          p *= 0.85 / len;
        }
        return p;
      }
  
      vec2 projectToScreen(vec3 p, float aspect) {
        float R = 0.72;
        float camZ = 3.4;
        float focal = R * sqrt(camZ * camZ - 1.0);
        float s = focal / (camZ - p.z);
        return vec2(p.x * s / aspect, p.y * s);
      }
  
      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        float t = uTime;
  
        vec3 p0 = uRot * evalStrand(aU, t);
        float eps = 0.015;
        vec3 p1 = uRot * evalStrand(min(1.0, aU + eps), t);
        vec3 pPrev = uRot * evalStrand(max(0.0, aU - eps), t);
        vec3 pNext = (aU < 0.985) ? p1 : p0 + (p0 - pPrev);
  
        vec2 s0 = projectToScreen(p0, aspect);
        vec2 s1 = projectToScreen(pNext, aspect);
  
        vec2 dir = s1 - s0;
        dir.x *= aspect; // compute perpendicular in isotropic pixel space
        float dLen = length(dir);
        vec2 tang = (dLen > 1e-5) ? (dir / dLen) : vec2(1.0, 0.0);
        vec2 perp = vec2(-tang.y, tang.x);
  
        // Taper width smoothly toward tips and pinch organically with travelling plasma wave
        float tipTaper = pow(sin(clamp(aU, 0.0, 1.0) * 3.14159265), 0.65);
        float pinch = 0.65 + 0.35 * sin(aU * 12.0 - t * 2.2 + aParams1.w * 20.0);
        float camZ = 3.4;
        float persp = 3.4 / (camZ - p0.z);
        float w = aParams2.z * 1.38 * tipTaper * pinch * persp;
  
        vec2 offset = perp * (aSide * w);
        offset.x /= aspect;
  
        gl_Position = vec4(s0 + offset, 0.0, 1.0);
  
        vU = aU;
        vSide = aSide;
        vDepth = p0.z; // -0.85 .. +0.85
        vLayer = aParams2.w;
  
        // Travelling bright plasma surge along the filament (tame slight overexposure right at center)
        float radialDamp = mix(0.68, 1.0, smoothstep(0.08, 0.32, length(p0)));
        float surge = 0.52 + 0.48 * sin(aU * 6.2831 - t * (1.4 + abs(aParams3.z) * 0.9) + aParams1.w * 31.0);
        float lifecycle = 0.58 + 0.42 * sin(t * (0.45 + 0.35 * fract(aParams1.w * 7.3)) + aParams1.w * 19.0);
        vEnergy = aParams3.w * surge * lifecycle * radialDamp;
      }
    `;
  
    const ribbonFS = `
      precision highp float;
      varying float vU;
      varying float vSide;
      varying float vDepth;
      varying float vEnergy;
      varying float vLayer;
  
      void main() {
        float d = abs(vSide);
        float tipFade = smoothstep(0.0, 0.14, vU) * smoothstep(1.0, 0.86, vU);
  
        // Crisp glowing filament spine + lush soft electric-cyan plasma sheath
        float coreLine = exp(-d * d * 28.0);
        float midGlow  = exp(-d * d * 4.4) * 0.58;
        float outerAura = exp(-d * d * 1.45) * 0.24;
  
        // Depth attenuation: back hemisphere slightly softer and deeper blue
        float depthAtten = 0.46 + 0.54 * smoothstep(-0.85, 0.75, vDepth);
  
        vec3 deepCyan   = vec3(0.08, 0.44, 0.76);
        vec3 brightCyan = vec3(0.32, 0.84, 1.00);
        vec3 coreWhite  = vec3(0.92, 0.99, 1.00);
  
        vec3 col = deepCyan * outerAura + brightCyan * midGlow + coreWhite * coreLine * 0.96;
  
        // Inner strands lean hotter white-cyan; outer strands lean delicate glacial cyan
        float hotness = mix(1.0, 0.55, clamp(vLayer * 0.5, 0.0, 1.0));
        col = mix(col, col * vec3(0.75, 0.94, 1.0), clamp(vLayer * 0.45, 0.0, 1.0));
  
        float alpha = tipFade * depthAtten * vEnergy * hotness;
        gl_FragColor = vec4(col * alpha, 1.0);
      }
    `;
  
    // =========================================================================
    // PASS 3: 3D Delicate Concentric Orbital Arcs (Fine Magnetic Field Streaks)
    // =========================================================================
    const arcVS = `
      precision highp float;
  
      attribute float aU;
      attribute float aSide;
      attribute vec4 aArc1;   // x: radius, y: startAngle, z: arcSpan, w: speed
      attribute vec4 aArc2;   // x: tiltX, y: tiltY, z: width, w: alpha
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform mat3 uRot;
  
      varying float vU;
      varying float vSide;
      varying float vDepth;
      varying float vAlpha;
  
      vec3 evalArc(float u, float t) {
        float r = aArc1.x;
        float ang = aArc1.y + u * aArc1.z + t * aArc1.w;
        vec3 p = vec3(cos(ang) * r, 0.0, sin(ang) * r);
  
        float cx = cos(aArc2.x), sx = sin(aArc2.x);
        float cy = cos(aArc2.y), sy = sin(aArc2.y);
        p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
        p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
        return p;
      }
  
      vec2 projectToScreen(vec3 p, float aspect) {
        float R = 0.72;
        float camZ = 3.4;
        float focal = R * sqrt(camZ * camZ - 1.0);
        float s = focal / (camZ - p.z);
        return vec2(p.x * s / aspect, p.y * s);
      }
  
      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        float t = uTime;
  
        vec3 p0 = uRot * evalArc(aU, t);
        vec3 p1 = uRot * evalArc(aU + 0.012, t);
  
        vec2 s0 = projectToScreen(p0, aspect);
        vec2 s1 = projectToScreen(p1, aspect);
  
        vec2 dir = s1 - s0;
        dir.x *= aspect;
        float dLen = length(dir);
        vec2 tang = (dLen > 1e-5) ? (dir / dLen) : vec2(1.0, 0.0);
        vec2 perp = vec2(-tang.y, tang.x);
  
        float w = aArc2.z * (3.4 / (3.4 - p0.z));
        vec2 offset = perp * (aSide * w);
        offset.x /= aspect;
  
        gl_Position = vec4(s0 + offset, 0.0, 1.0);
        vU = aU;
        vSide = aSide;
        vDepth = p0.z;
        vAlpha = aArc2.w;
      }
    `;
  
    const arcFS = `
      precision highp float;
      varying float vU;
      varying float vSide;
      varying float vDepth;
      varying float vAlpha;
  
      void main() {
        float d = abs(vSide);
        float crossFade = exp(-d * d * 10.0);
        float endFade = sin(clamp(vU, 0.0, 1.0) * 3.14159265);
        endFade = pow(endFade, 0.75);
        float shimmer = 0.65 + 0.35 * sin(vU * 18.0);
        float depthAtten = 0.42 + 0.58 * smoothstep(-0.85, 0.85, vDepth);
  
        vec3 arcCol = mix(vec3(0.24, 0.68, 0.92), vec3(0.74, 0.94, 1.0), crossFade * 0.6);
        float intensity = crossFade * endFade * shimmer * depthAtten * vAlpha;
        gl_FragColor = vec4(arcCol * intensity, 1.0);
      }
    `;
  
    // =========================================================================
    // PASS 4: 3D Suspended Spark & Energy Dust Particles
    // =========================================================================
    const sparkVS = `
      precision highp float;
  
      attribute vec3 aPos;      // base 3D spherical position
      attribute vec4 aSpark;    // x: size, y: phase, z: orbitSpeed, w: brightness
  
      uniform vec2 uResolution;
      uniform float uTime;
      uniform mat3 uRot;
      uniform float uDpr;
  
      varying float vTwinkle;
      varying float vDepth;
      varying float vBright;
  
      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        float t = uTime;
  
        // Gentle 3D orbital drift around Y and subtle vertical float
        float ang = t * aSpark.z;
        float ca = cos(ang), sa = sin(ang);
        vec3 p = vec3(
          aPos.x * ca + aPos.z * sa,
          aPos.y + sin(t * 0.65 + aSpark.y) * 0.025,
          -aPos.x * sa + aPos.z * ca
        );
        float len = length(p);
        if (len > 0.87) p *= 0.87 / len;
  
        vec3 rp = uRot * p;
  
        float R = 0.72;
        float camZ = 3.4;
        float focal = R * sqrt(camZ * camZ - 1.0);
        float s = focal / (camZ - rp.z);
  
        gl_Position = vec4(rp.x * s / aspect, rp.y * s, 0.0, 1.0);
  
        float persp = 3.4 / (camZ - rp.z);
        float minDim = min(uResolution.x, uResolution.y);
        gl_PointSize = clamp(aSpark.x * persp * (minDim / 720.0), 1.4 * uDpr, 12.0 * uDpr);
  
        vTwinkle = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (2.2 + aSpark.z * 3.0) + aSpark.y * 6.2831), 1.6);
        vDepth = rp.z;
        vBright = aSpark.w;
      }
    `;
  
    const sparkFS = `
      precision highp float;
      varying float vTwinkle;
      varying float vDepth;
      varying float vBright;
  
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r2 = dot(c, c) * 4.0;
        if (r2 > 1.0) discard;
  
        float core = exp(-r2 * 10.0);
        float halo = exp(-r2 * 2.8) * 0.45;
        float depthAtten = 0.45 + 0.55 * smoothstep(-0.85, 0.80, vDepth);
  
        vec3 col = mix(vec3(0.32, 0.80, 1.0), vec3(0.92, 0.98, 1.0), core);
        float intensity = (core + halo) * vTwinkle * depthAtten * vBright;
        gl_FragColor = vec4(col * intensity, 1.0);
      }
    `;
  
    // =========================================================================
    // PASS 5: Foreground Glass Containment Shell Overlay (Fresnel + Highlights)
    // =========================================================================
    const glassFS = `
      precision highp float;
      varying vec2 vUv;
  
      uniform vec2 uResolution;
  
      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 uv = vUv;
        uv.x *= aspect;
  
        float R = 0.72;
        float r2d = length(uv);
  
        // Clip cleanly outside glass sphere
        if (r2d > R + 0.005) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
          return;
        }
  
        vec2 p2 = uv / R;
        float rNorm = min(length(p2), 1.0);
        float zSurf = sqrt(max(0.0, 1.0 - rNorm * rNorm));
        vec3 nSurf = vec3(p2, zSurf);
        vec2 dir2 = p2 / max(rNorm, 1e-5);
  
        // Multi-band glass Fresnel rim matching the crystal containment sphere in reference
        float fresnelBroad = pow(1.0 - zSurf, 2.2);
        float fresnelMid   = pow(1.0 - zSurf, 4.8);
        float fresnelSharp = pow(1.0 - zSurf, 11.0);
  
        // Primary top-left studio crescent highlight (~11 o'clock)
        vec2 keyDir = normalize(vec2(-0.48, 0.88));
        float keyArc = pow(max(0.0, dot(dir2, keyDir)), 2.2);
        float keyCrescent = pow(max(0.0, dot(dir2, normalize(vec2(-0.52, 0.85)))), 7.5);
  
        // Secondary right/bottom-right bounce sheen (~3:30-5 o'clock) and subtle left rim (~9 o'clock)
        float rightBounce = pow(max(0.0, dot(dir2, normalize(vec2(0.86, -0.51)))), 2.4) * 0.72;
        float leftBounce  = pow(max(0.0, dot(dir2, normalize(vec2(-0.95, -0.18)))), 3.0) * 0.52;
  
        float rimLight = 0.24 + keyArc * 0.92 + rightBounce + leftBounce;
  
        // Subtle glossy front-dome catchlight near upper-left glass curvature
        vec3 keyLight3D = normalize(vec3(-0.46, 0.76, 0.46));
        vec3 refl = reflect(vec3(0.0, 0.0, -1.0), nSurf);
        float specDome = pow(max(0.0, dot(refl, keyLight3D)), 22.0) * fresnelBroad * 0.65;
  
        vec3 rimTint   = vec3(0.32, 0.66, 0.88);
        vec3 rimBright = vec3(0.82, 0.94, 1.00);
  
        vec3 glassCol = vec3(0.0);
        glassCol += rimTint * fresnelBroad * rimLight * 0.58;
        glassCol += rimBright * fresnelMid * (0.28 + keyArc * 0.85 + rightBounce * 0.55) * 0.52;
        glassCol += vec3(0.92, 0.98, 1.0) * fresnelSharp * (0.45 + keyCrescent * 1.45 + rightBounce * 0.5) * 0.68;
        glassCol += vec3(0.86, 0.96, 1.0) * keyCrescent * fresnelMid * 0.72;
        glassCol += vec3(0.88, 0.97, 1.0) * specDome;
  
        // Crisp anti-aliased outer sphere boundary
        float edgeAA = 1.0 - smoothstep(R - 0.0035, R + 0.0025, r2d);
        glassCol *= edgeAA;
  
        // Subtle alpha for clean additive-like glass overlay
        gl_FragColor = vec4(glassCol, 1.0);
      }
    `;
  
    // Compile all 5 programs
    const progVolume = createProgram(quadVS, volumeFS);
    const progRibbon = createProgram(ribbonVS, ribbonFS);
    const progArc    = createProgram(arcVS, arcFS);
    const progSpark  = createProgram(sparkVS, sparkFS);
    const progGlass  = createProgram(quadVS, glassFS);
    if (!progVolume || !progRibbon || !progArc || !progSpark || !progGlass) return;
  
    // =========================================================================
    // GEOMETRY BUFFERS
    // =========================================================================
  
    // 1. Fullscreen Quad
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
  
    // 2. 3D Plasma Tendril Ribbons (88 curving strands across 3 concentric shells)
    const RIBBON_COUNT = 88;
    const RIBBON_SEGS = 56;
    const ribbonFloatsPerVert = 14; // aU(1), aSide(1), p1(4), p2(4), p3(4)
    const ribbonVerts = new Float32Array(RIBBON_COUNT * (RIBBON_SEGS + 1) * 2 * ribbonFloatsPerVert);
    const ribbonIndices = new Uint16Array(RIBBON_COUNT * RIBBON_SEGS * 6);
  
    let rvOff = 0;
    let riOff = 0;
    let baseVert = 0;
  
    for (let r = 0; r < RIBBON_COUNT; r++) {
      // 0: inner dense core tendrils (30), 1: mid sweeping plasma arcs (38), 2: outer delicate wisps (20)
      const layer = r < 30 ? 0 : (r < 68 ? 1 : 2);
      const radius = layer === 0
        ? randRange(0.10, 0.34)
        : (layer === 1 ? randRange(0.30, 0.60) : randRange(0.54, 0.77));
      const arcSpan = layer === 0
        ? randRange(2.2, 4.4)
        : (layer === 1 ? randRange(2.4, 5.2) : randRange(1.8, 3.8));
      const freqA = randRange(1.0, 2.8);
      const seed = rand();
      const tiltX = randRange(0, Math.PI * 2);
      const tiltY = randRange(0, Math.PI * 2);
      const width = layer === 0
        ? randRange(0.011, 0.022)
        : (layer === 1 ? randRange(0.0085, 0.0185) : randRange(0.0055, 0.012));
      const twist = randRange(0.35, 1.15);
      const rAmp = layer === 0
        ? randRange(0.04, 0.12)
        : (layer === 1 ? randRange(0.06, 0.16) : randRange(0.04, 0.10));
      const speed = (rand() < 0.5 ? -1 : 1) * randRange(0.35, 1.05);
      const brightness = layer === 0
        ? randRange(0.52, 0.92)
        : (layer === 1 ? randRange(0.45, 0.88) : randRange(0.22, 0.48));
  
      for (let s = 0; s <= RIBBON_SEGS; s++) {
        const u = s / RIBBON_SEGS;
        for (let side = -1; side <= 1; side += 2) {
          ribbonVerts[rvOff++] = u;
          ribbonVerts[rvOff++] = side;
          ribbonVerts[rvOff++] = radius;
          ribbonVerts[rvOff++] = arcSpan;
          ribbonVerts[rvOff++] = freqA;
          ribbonVerts[rvOff++] = seed;
          ribbonVerts[rvOff++] = tiltX;
          ribbonVerts[rvOff++] = tiltY;
          ribbonVerts[rvOff++] = width;
          ribbonVerts[rvOff++] = layer;
          ribbonVerts[rvOff++] = twist;
          ribbonVerts[rvOff++] = rAmp;
          ribbonVerts[rvOff++] = speed;
          ribbonVerts[rvOff++] = brightness;
        }
      }
  
      for (let s = 0; s < RIBBON_SEGS; s++) {
        const i0 = baseVert + s * 2;
        const i1 = i0 + 1;
        const i2 = i0 + 2;
        const i3 = i0 + 3;
        ribbonIndices[riOff++] = i0;
        ribbonIndices[riOff++] = i1;
        ribbonIndices[riOff++] = i2;
        ribbonIndices[riOff++] = i2;
        ribbonIndices[riOff++] = i1;
        ribbonIndices[riOff++] = i3;
      }
      baseVert += (RIBBON_SEGS + 1) * 2;
    }
  
    const ribbonVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ribbonVbo);
    gl.bufferData(gl.ARRAY_BUFFER, ribbonVerts, gl.STATIC_DRAW);
  
    const ribbonIbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ribbonIndices, gl.STATIC_DRAW);
  
    // 3. 3D Delicate Concentric Orbital Arcs (34 hair-thin spherical energy tracks)
    const ARC_COUNT = 34;
    const ARC_SEGS = 48;
    const arcFloatsPerVert = 10; // aU(1), aSide(1), aArc1(4), aArc2(4)
    const arcVerts = new Float32Array(ARC_COUNT * (ARC_SEGS + 1) * 2 * arcFloatsPerVert);
    const arcIndices = new Uint16Array(ARC_COUNT * ARC_SEGS * 6);
  
    let avOff = 0;
    let aiOff = 0;
    let arcBaseVert = 0;
  
    for (let a = 0; a < ARC_COUNT; a++) {
      const radius = randRange(0.42, 0.82);
      const startAng = randRange(0, Math.PI * 2);
      const span = randRange(1.6, 4.8);
      const speed = (rand() < 0.5 ? -1 : 1) * randRange(0.08, 0.28);
      const tiltX = randRange(0, Math.PI * 2);
      const tiltY = randRange(0, Math.PI * 2);
      const width = randRange(0.0026, 0.0052);
      const alpha = randRange(0.15, 0.40);
  
      for (let s = 0; s <= ARC_SEGS; s++) {
        const u = s / ARC_SEGS;
        for (let side = -1; side <= 1; side += 2) {
          arcVerts[avOff++] = u;
          arcVerts[avOff++] = side;
          arcVerts[avOff++] = radius;
          arcVerts[avOff++] = startAng;
          arcVerts[avOff++] = span;
          arcVerts[avOff++] = speed;
          arcVerts[avOff++] = tiltX;
          arcVerts[avOff++] = tiltY;
          arcVerts[avOff++] = width;
          arcVerts[avOff++] = alpha;
        }
      }
  
      for (let s = 0; s < ARC_SEGS; s++) {
        const i0 = arcBaseVert + s * 2;
        const i1 = i0 + 1;
        const i2 = i0 + 2;
        const i3 = i0 + 3;
        arcIndices[aiOff++] = i0;
        arcIndices[aiOff++] = i1;
        arcIndices[aiOff++] = i2;
        arcIndices[aiOff++] = i2;
        arcIndices[aiOff++] = i1;
        arcIndices[aiOff++] = i3;
      }
      arcBaseVert += (ARC_SEGS + 1) * 2;
    }
  
    const arcVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, arcVbo);
    gl.bufferData(gl.ARRAY_BUFFER, arcVerts, gl.STATIC_DRAW);
  
    const arcIbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, arcIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, arcIndices, gl.STATIC_DRAW);
  
    // 4. 3D Suspended Spark Particles (620 crisp glinting energy motes)
    const SPARK_COUNT = 620;
    const sparkData = new Float32Array(SPARK_COUNT * 7); // pos(3), spark(4)
    let spOff = 0;
    for (let i = 0; i < SPARK_COUNT; i++) {
      // Uniform spherical direction
      const z = randRange(-1, 1);
      const theta = randRange(0, Math.PI * 2);
      const xy = Math.sqrt(Math.max(0, 1 - z * z));
      // Bias distribution across mid-to-outer volume so sparks sparkle in the dark glass cavity
      const r = Math.pow(rand(), 0.58) * 0.78 + 0.08;
      sparkData[spOff++] = Math.cos(theta) * xy * r;
      sparkData[spOff++] = z * r;
      sparkData[spOff++] = Math.sin(theta) * xy * r;
      sparkData[spOff++] = rand() < 0.18 ? randRange(3.8, 6.2) : randRange(1.6, 3.6); // size
      sparkData[spOff++] = rand(); // phase
      sparkData[spOff++] = (rand() < 0.5 ? -1 : 1) * randRange(0.06, 0.26); // orbitSpeed
      sparkData[spOff++] = randRange(0.45, 1.05); // brightness
    }
  
    const sparkVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sparkVbo);
    gl.bufferData(gl.ARRAY_BUFFER, sparkData, gl.STATIC_DRAW);
  
    // =========================================================================
    // ATTRIBUTE & UNIFORM LOCATIONS
    // =========================================================================
    const volLoc = {
      aPos: gl.getAttribLocation(progVolume, 'aPos'),
      uResolution: gl.getUniformLocation(progVolume, 'uResolution'),
      uTime: gl.getUniformLocation(progVolume, 'uTime'),
      uRot: gl.getUniformLocation(progVolume, 'uRot')
    };
  
    const ribLoc = {
      aU: gl.getAttribLocation(progRibbon, 'aU'),
      aSide: gl.getAttribLocation(progRibbon, 'aSide'),
      aParams1: gl.getAttribLocation(progRibbon, 'aParams1'),
      aParams2: gl.getAttribLocation(progRibbon, 'aParams2'),
      aParams3: gl.getAttribLocation(progRibbon, 'aParams3'),
      uResolution: gl.getUniformLocation(progRibbon, 'uResolution'),
      uTime: gl.getUniformLocation(progRibbon, 'uTime'),
      uRot: gl.getUniformLocation(progRibbon, 'uRot')
    };
  
    const arcLoc = {
      aU: gl.getAttribLocation(progArc, 'aU'),
      aSide: gl.getAttribLocation(progArc, 'aSide'),
      aArc1: gl.getAttribLocation(progArc, 'aArc1'),
      aArc2: gl.getAttribLocation(progArc, 'aArc2'),
      uResolution: gl.getUniformLocation(progArc, 'uResolution'),
      uTime: gl.getUniformLocation(progArc, 'uTime'),
      uRot: gl.getUniformLocation(progArc, 'uRot')
    };
  
    const spkLoc = {
      aPos: gl.getAttribLocation(progSpark, 'aPos'),
      aSpark: gl.getAttribLocation(progSpark, 'aSpark'),
      uResolution: gl.getUniformLocation(progSpark, 'uResolution'),
      uTime: gl.getUniformLocation(progSpark, 'uTime'),
      uRot: gl.getUniformLocation(progSpark, 'uRot'),
      uDpr: gl.getUniformLocation(progSpark, 'uDpr')
    };
  
    const glsLoc = {
      aPos: gl.getAttribLocation(progGlass, 'aPos'),
      uResolution: gl.getUniformLocation(progGlass, 'uResolution')
    };
  
    // =========================================================================
    // RESIZE & INTERACTIVE ORBIT CONTROLS
    // =========================================================================
    let currentDpr = 1;
    function resize() {
      currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(window.innerWidth * currentDpr));
      const h = Math.max(1, Math.round(window.innerHeight * currentDpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    window.addEventListener('resize', resize);
    resize();
  
    let rotX = 0.18;
    let rotY = 0.0;
    let targetRotX = 0.18;
    let targetRotY = 0.0;
    let velX = 0.0;
    let velY = 0.0;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
  
    window.addEventListener('pointerdown', (e: any) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
    });
  
    window.addEventListener('pointermove', (e: any) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0068;
      velX = dy * 0.0068;
      targetRotY += velY;
      targetRotX = Math.max(-1.35, Math.min(1.35, targetRotX + velX));
    });
  
    window.addEventListener('pointerup', () => {
      isDragging = false;
    });
  
    window.addEventListener('pointercancel', () => {
      isDragging = false;
    });
  
    function buildRot(rx: any, ry?: any) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      return new Float32Array([
        cy, sx * sy, -cx * sy,
        0,  cx,       sx,
        sy, -sx * cy, cx * cy
      ]);
    }
  
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 1);
  
    const ribStride = ribbonFloatsPerVert * 4;
    const arcStride = arcFloatsPerVert * 4;
    const spkStride = 7 * 4;
  
    function render(now?: any) {
      const t = now * 0.001;
  
      if (!isDragging) {
        targetRotY += 0.0024 + velY * 0.92;
        targetRotX = Math.max(-1.35, Math.min(1.35, targetRotX + velX * 0.92));
        velX *= 0.93;
        velY *= 0.93;
      }
      rotX += (targetRotX - rotX) * 0.085;
      rotY += (targetRotY - rotY) * 0.085;
  
      const rotMat = buildRot(rotX, rotY);
  
      // -----------------------------------------------------------------------
      // PASS 1: Volumetric Interior Plasma Core & Cavity (Opaque)
      // -----------------------------------------------------------------------
      gl.disable(gl.BLEND);
      gl.useProgram(progVolume);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(volLoc.aPos);
      gl.vertexAttribPointer(volLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(volLoc.uResolution, canvas.width, canvas.height);
      gl.uniform1f(volLoc.uTime, t);
      gl.uniformMatrix3fv(volLoc.uRot, false, rotMat);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disableVertexAttribArray(volLoc.aPos);
  
      // -----------------------------------------------------------------------
      // PASS 2: 3D Animated Electric Plasma Filaments (Additive)
      // -----------------------------------------------------------------------
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(progRibbon);
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonVbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonIbo);
  
      gl.enableVertexAttribArray(ribLoc.aU);
      gl.vertexAttribPointer(ribLoc.aU, 1, gl.FLOAT, false, ribStride, 0);
      gl.enableVertexAttribArray(ribLoc.aSide);
      gl.vertexAttribPointer(ribLoc.aSide, 1, gl.FLOAT, false, ribStride, 4);
      gl.enableVertexAttribArray(ribLoc.aParams1);
      gl.vertexAttribPointer(ribLoc.aParams1, 4, gl.FLOAT, false, ribStride, 8);
      gl.enableVertexAttribArray(ribLoc.aParams2);
      gl.vertexAttribPointer(ribLoc.aParams2, 4, gl.FLOAT, false, ribStride, 24);
      gl.enableVertexAttribArray(ribLoc.aParams3);
      gl.vertexAttribPointer(ribLoc.aParams3, 4, gl.FLOAT, false, ribStride, 40);
  
      gl.uniform2f(ribLoc.uResolution, canvas.width, canvas.height);
      gl.uniform1f(ribLoc.uTime, t);
      gl.uniformMatrix3fv(ribLoc.uRot, false, rotMat);
      gl.drawElements(gl.TRIANGLES, ribbonIndices.length, gl.UNSIGNED_SHORT, 0);
  
      gl.disableVertexAttribArray(ribLoc.aU);
      gl.disableVertexAttribArray(ribLoc.aSide);
      gl.disableVertexAttribArray(ribLoc.aParams1);
      gl.disableVertexAttribArray(ribLoc.aParams2);
      gl.disableVertexAttribArray(ribLoc.aParams3);
  
      // -----------------------------------------------------------------------
      // PASS 3: 3D Delicate Concentric Orbital Arcs (Additive)
      // -----------------------------------------------------------------------
      gl.useProgram(progArc);
      gl.bindBuffer(gl.ARRAY_BUFFER, arcVbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, arcIbo);
  
      gl.enableVertexAttribArray(arcLoc.aU);
      gl.vertexAttribPointer(arcLoc.aU, 1, gl.FLOAT, false, arcStride, 0);
      gl.enableVertexAttribArray(arcLoc.aSide);
      gl.vertexAttribPointer(arcLoc.aSide, 1, gl.FLOAT, false, arcStride, 4);
      gl.enableVertexAttribArray(arcLoc.aArc1);
      gl.vertexAttribPointer(arcLoc.aArc1, 4, gl.FLOAT, false, arcStride, 8);
      gl.enableVertexAttribArray(arcLoc.aArc2);
      gl.vertexAttribPointer(arcLoc.aArc2, 4, gl.FLOAT, false, arcStride, 24);
  
      gl.uniform2f(arcLoc.uResolution, canvas.width, canvas.height);
      gl.uniform1f(arcLoc.uTime, t);
      gl.uniformMatrix3fv(arcLoc.uRot, false, rotMat);
      gl.drawElements(gl.TRIANGLES, arcIndices.length, gl.UNSIGNED_SHORT, 0);
  
      gl.disableVertexAttribArray(arcLoc.aU);
      gl.disableVertexAttribArray(arcLoc.aSide);
      gl.disableVertexAttribArray(arcLoc.aArc1);
      gl.disableVertexAttribArray(arcLoc.aArc2);
  
      // -----------------------------------------------------------------------
      // PASS 4: 3D Suspended Spark Particles (Additive)
      // -----------------------------------------------------------------------
      gl.useProgram(progSpark);
      gl.bindBuffer(gl.ARRAY_BUFFER, sparkVbo);
  
      gl.enableVertexAttribArray(spkLoc.aPos);
      gl.vertexAttribPointer(spkLoc.aPos, 3, gl.FLOAT, false, spkStride, 0);
      gl.enableVertexAttribArray(spkLoc.aSpark);
      gl.vertexAttribPointer(spkLoc.aSpark, 4, gl.FLOAT, false, spkStride, 12);
  
      gl.uniform2f(spkLoc.uResolution, canvas.width, canvas.height);
      gl.uniform1f(spkLoc.uTime, t);
      gl.uniformMatrix3fv(spkLoc.uRot, false, rotMat);
      gl.uniform1f(spkLoc.uDpr, currentDpr);
      gl.drawArrays(gl.POINTS, 0, SPARK_COUNT);
  
      gl.disableVertexAttribArray(spkLoc.aPos);
      gl.disableVertexAttribArray(spkLoc.aSpark);
  
      // -----------------------------------------------------------------------
      // PASS 5: Foreground Glass Containment Shell Overlay (Additive Screen-like)
      // -----------------------------------------------------------------------
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
      gl.useProgram(progGlass);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(glsLoc.aPos);
      gl.vertexAttribPointer(glsLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(glsLoc.uResolution, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disableVertexAttribArray(glsLoc.aPos);
  
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Orb1({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Orb1Props) {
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

    initOrb1Runtime({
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
      className={className ? `fv-orbs-orb-1 ${className}` : 'fv-orbs-orb-1'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Orb1;
