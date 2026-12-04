'use client';

/**
 * Asset 29 — 3D Glossy Tech Logo Spheres Gravity Cluster
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Asset29Props {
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
.fv-assets-asset-29 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-assets-asset-29 *, .fv-assets-asset-29 *::before, .fv-assets-asset-29 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-assets-asset-29 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-assets-asset-29 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: pointer;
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
function initAsset29Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
               canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return;
  
    // ---------------------------------------------------------------------------
    // 1. Build 2048x2048 Brand Albedo Texture Atlas (4x4 cells, 512x512 each)
    // Mapped onto REAL 3D WebGL UV spheres so logos curve spherically in 3D!
    // ---------------------------------------------------------------------------
    const ATLAS_SIZE = 2048;
    const CELL = 512;
    const atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = ATLAS_SIZE;
    atlasCanvas.height = ATLAS_SIZE;
    const actx = atlasCanvas.getContext('2d');
  
    const BRANDS = [
      // 0: Google
      { bg: '#f7f8fa', draw: (g: any, s: any) => {
        const r = s * 0.25, lw = s * 0.115;
        g.lineWidth = lw; g.lineCap = 'butt';
        g.strokeStyle = '#ea4335'; g.beginPath(); g.arc(0, 0, r, -Math.PI * 0.82, -Math.PI * 0.18); g.stroke();
        g.strokeStyle = '#fbbc05'; g.beginPath(); g.arc(0, 0, r, Math.PI * 0.78, Math.PI * 1.22); g.stroke();
        g.strokeStyle = '#34a853'; g.beginPath(); g.arc(0, 0, r, Math.PI * 0.16, Math.PI * 0.82); g.stroke();
        g.strokeStyle = '#4285f4'; g.beginPath(); g.arc(0, 0, r, -Math.PI * 0.04, Math.PI * 0.22); g.stroke();
        g.fillStyle = '#4285f4'; g.fillRect(-s * 0.01, -lw * 0.48, r + lw * 0.48, lw * 0.96);
      }},
      // 1: Apple
      { bg: '#f4f5f8', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.fillStyle = '#101114';
        g.beginPath();
        g.moveTo(0, -r * 0.24);
        g.bezierCurveTo(r * 0.18, -r * 0.37, r * 0.35, -r * 0.29, r * 0.39, -r * 0.15);
        g.bezierCurveTo(r * 0.23, -r * 0.09, r * 0.23, r * 0.13, r * 0.40, r * 0.19);
        g.bezierCurveTo(r * 0.34, r * 0.40, r * 0.19, r * 0.50, r * 0.07, r * 0.44);
        g.bezierCurveTo(0, r * 0.41, -r * 0.04, r * 0.41, -r * 0.08, r * 0.44);
        g.bezierCurveTo(-r * 0.23, r * 0.50, -r * 0.38, r * 0.35, -r * 0.42, r * 0.08);
        g.bezierCurveTo(-r * 0.46, -r * 0.21, -r * 0.23, -r * 0.38, 0, -r * 0.24);
        g.closePath();
        g.fill();
        g.beginPath();
        g.ellipse(r * 0.08, -r * 0.41, r * 0.13, r * 0.07, -0.75, 0, Math.PI * 2);
        g.fill();
      }},
      // 2: Meta
      { bg: '#f7f8fb', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.strokeStyle = '#0668e1';
        g.lineWidth = r * 0.15;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-r * 0.21, -r * 0.40, -r * 0.60, -r * 0.20, -r * 0.54, r * 0.13);
        g.bezierCurveTo(-r * 0.50, r * 0.40, -r * 0.21, r * 0.34, 0, 0);
        g.bezierCurveTo(r * 0.21, -r * 0.34, r * 0.50, -r * 0.40, r * 0.54, -r * 0.09);
        g.bezierCurveTo(r * 0.60, r * 0.26, r * 0.23, r * 0.40, 0, 0);
        g.stroke();
      }},
      // 3: Netflix
      { bg: '#0c0c0f', draw: (g: any, s: any) => {
        const r = s * 0.46, w = r * 0.17, h = r * 0.90;
        const xL = -r * 0.30, xR = r * 0.30 - w;
        g.fillStyle = '#b20710';
        g.fillRect(xL, -h * 0.5, w, h);
        g.fillRect(xR, -h * 0.5, w, h);
        g.fillStyle = '#e50914';
        g.beginPath();
        g.moveTo(xL, -h * 0.5); g.lineTo(xL + w, -h * 0.5);
        g.lineTo(xR + w, h * 0.5); g.lineTo(xR, h * 0.5);
        g.closePath(); g.fill();
      }},
      // 4: Amazon
      { bg: '#f58216', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.strokeStyle = '#ffffff';
        g.lineWidth = r * 0.12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-r * 0.46, -r * 0.02);
        g.quadraticCurveTo(0, r * 0.34, r * 0.44, -r * 0.04);
        g.stroke();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(r * 0.50, -r * 0.08);
        g.lineTo(r * 0.28, -r * 0.13);
        g.lineTo(r * 0.42, r * 0.11);
        g.closePath(); g.fill();
      }},
      // 5: Tesla
      { bg: '#dc1f2e', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(-r * 0.50, -r * 0.26);
        g.quadraticCurveTo(0, -r * 0.41, r * 0.50, -r * 0.26);
        g.lineTo(r * 0.43, -r * 0.17);
        g.quadraticCurveTo(0, -r * 0.30, -r * 0.43, -r * 0.17);
        g.closePath(); g.fill();
        g.beginPath();
        g.moveTo(-r * 0.13, -r * 0.22);
        g.lineTo(r * 0.13, -r * 0.22);
        g.lineTo(0, r * 0.52);
        g.closePath(); g.fill();
      }},
      // 6: Microsoft
      { bg: '#f6f7fa', draw: (g: any, s: any) => {
        const r = s * 0.46, sz = r * 0.37, gap = r * 0.065;
        g.fillStyle = '#f25022'; g.fillRect(-sz - gap * 0.5, -sz - gap * 0.5, sz, sz);
        g.fillStyle = '#7fba00'; g.fillRect(gap * 0.5, -sz - gap * 0.5, sz, sz);
        g.fillStyle = '#00a4ef'; g.fillRect(-sz - gap * 0.5, gap * 0.5, sz, sz);
        g.fillStyle = '#ffb900'; g.fillRect(gap * 0.5, gap * 0.5, sz, sz);
      }},
      // 7: Spotify
      { bg: '#1ed760', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.strokeStyle = '#ffffff';
        g.lineCap = 'round';
        const arcs = [
          { y: -r * 0.14, rad: r * 0.60, lw: r * 0.105, a1: -Math.PI * 0.72, a2: -Math.PI * 0.26 },
          { y: r * 0.07, rad: r * 0.48, lw: r * 0.090, a1: -Math.PI * 0.71, a2: -Math.PI * 0.27 },
          { y: r * 0.26, rad: r * 0.36, lw: r * 0.078, a1: -Math.PI * 0.70, a2: -Math.PI * 0.28 }
        ];
        for (const a of arcs) {
          g.lineWidth = a.lw;
          g.beginPath();
          g.arc(0, a.y + a.rad * 0.68, a.rad, a.a1, a.a2);
          g.stroke();
        }
      }},
      // 8: NVIDIA
      { bg: '#76b900', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.strokeStyle = '#ffffff';
        g.lineWidth = r * 0.085;
        g.lineCap = 'round';
        g.beginPath(); g.arc(0, -r * 0.08, r * 0.31, Math.PI * 0.8, Math.PI * 2.15); g.stroke();
        g.beginPath(); g.arc(0, -r * 0.08, r * 0.17, Math.PI * 1.0, Math.PI * 2.4); g.stroke();
        g.fillStyle = '#ffffff';
        g.font = `900 ${Math.round(r * 0.22)}px system-ui, -apple-system, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('NVIDIA', 0, r * 0.40);
      }},
      // 9: Samsung
      { bg: '#0c0d11', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.fillStyle = '#ffffff';
        g.font = `800 ${Math.round(r * 0.27)}px system-ui, -apple-system, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('SAMSUNG', 0, 0);
      }},
      // 10: Claude / Anthropic
      { bg: '#d97757', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.strokeStyle = '#ffffff';
        g.lineCap = 'round';
        for (let i = 0; i < 11; i++) {
          const ang = (i / 11) * Math.PI * 2 + 0.14;
          const len = r * (0.48 + 0.07 * Math.sin(i * 2.3));
          g.lineWidth = r * 0.082;
          g.beginPath();
          g.moveTo(Math.cos(ang) * r * 0.10, Math.sin(ang) * r * 0.10);
          g.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          g.stroke();
        }
      }},
      // 11: Phantom / Lilac Ghost
      { bg: '#9b82f3', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(0, -r * 0.06, r * 0.36, Math.PI, 0);
        g.lineTo(r * 0.36, r * 0.34);
        g.quadraticCurveTo(r * 0.18, r * 0.20, 0, r * 0.34);
        g.quadraticCurveTo(-r * 0.18, r * 0.20, -r * 0.36, r * 0.34);
        g.closePath(); g.fill();
        g.fillStyle = '#7356d6';
        g.beginPath();
        g.arc(-r * 0.11, -r * 0.06, r * 0.055, 0, Math.PI * 2);
        g.arc(r * 0.11, -r * 0.06, r * 0.055, 0, Math.PI * 2);
        g.fill();
      }},
      // 12: Gold Slanted Bars
      { bg: '#f2c12e', draw: (g: any, s: any) => {
        const r = s * 0.46;
        g.fillStyle = '#12110e';
        const bars = [-0.33, -0.11, 0.11, 0.33];
        for (let i = 0; i < bars.length; i++) {
          g.save();
          g.translate(bars[i] * r, 0);
          g.transform(1, 0, -0.22, 1, 0, 0);
          g.fillRect(-r * 0.072, -r * 0.40, r * 0.144, r * 0.80);
          g.restore();
        }
      }}
    ];
  
    for (let idx = 0; idx < BRANDS.length; idx++) {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const ox = col * CELL;
      const oy = row * CELL;
      actx.save();
      actx.beginPath();
      actx.rect(ox, oy, CELL, CELL);
      actx.clip();
      actx.fillStyle = BRANDS[idx].bg;
      actx.fillRect(ox, oy, CELL, CELL);
      actx.translate(ox + CELL * 0.5, oy + CELL * 0.5);
      BRANDS[idx].draw(actx, CELL);
      actx.restore();
    }
  
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  
    // ---------------------------------------------------------------------------
    // 2. Unit UV Sphere Mesh (36x26 segments for silky smooth specular highlights)
    // ---------------------------------------------------------------------------
    function createSphereMesh(latBands: any, lonBands?: any) {
      const pos: any[] = [];
      const indices: any[] = [];
      for (let lat = 0; lat <= latBands; lat++) {
        const theta = (lat * Math.PI) / latBands;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        for (let lon = 0; lon <= lonBands; lon++) {
          const phi = (lon * 2 * Math.PI) / lonBands;
          const nx = sinT * Math.sin(phi);
          const ny = cosT;
          const nz = sinT * Math.cos(phi);
          pos.push(nx, ny, nz);
        }
      }
      for (let lat = 0; lat < latBands; lat++) {
        for (let lon = 0; lon < lonBands; lon++) {
          const a = lat * (lonBands + 1) + lon;
          const b = a + lonBands + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      return {
        positions: new Float32Array(pos),
        indices: new Uint16Array(indices)
      };
    }
  
    const sphereMesh = createSphereMesh(28, 36);
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sphereMesh.positions, gl.STATIC_DRAW);
  
    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sphereMesh.indices, gl.STATIC_DRAW);
  
    // ---------------------------------------------------------------------------
    // 3. PBR Glossy Clearcoat Billiard-Sphere Shader with Spherical Decal Mapping
    // ---------------------------------------------------------------------------
    const vsSource = `
      attribute vec3 aNormal;
  
      uniform mat4 uProj;
      uniform vec3 uCenter;
      uniform float uRadius;
      uniform mat3 uRot;
  
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalNormal;
  
      void main() {
        vLocalNormal = aNormal;
        vWorldNormal = normalize(uRot * aNormal);
        vec3 worldPos = uCenter + vWorldNormal * uRadius;
        vWorldPos = worldPos;
        gl_Position = uProj * vec4(worldPos, 1.0);
      }
    `;
  
    const fsSource = `
      precision highp float;
  
      uniform sampler2D uAtlas;
      uniform vec2 uCellOffset;
      uniform vec3 uCamPos;
      uniform float uClusterAO;
  
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vLocalNormal;
  
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L = normalize(vLocalNormal);
  
        // Map front hemisphere (+Z local) cleanly onto the 512x512 brand cell with zero pole pinch!
        // Back hemisphere inherits the sphere's solid base color from cell border.
        vec2 decalUv;
        if (L.z > -0.15) {
          // Spherical azimuthal equidistant-like projection so logos wrap authentically around the 3D ball!
          float rProj = acos(clamp(L.z, -1.0, 1.0)) / 1.48;
          float lenXY = max(length(L.xy), 1e-4);
          vec2 dirXY = L.xy / lenXY;
          vec2 localUv = vec2(0.5, 0.5) + vec2(dirXY.x, -dirXY.y) * min(rProj * 0.44, 0.47);
          decalUv = clamp(localUv, 0.02, 0.98);
        } else {
          decalUv = vec2(0.03, 0.03);
        }
  
        vec2 atlasUv = uCellOffset + decalUv * 0.25;
        vec3 albedo = texture2D(uAtlas, atlasUv).rgb;
  
        // Studio 3-point PBR illumination
        vec3 keyDir  = normalize(vec3(-0.42, 0.62, 0.76));
        vec3 fillDir = normalize(vec3(0.65, -0.25, 0.68));
        vec3 rimDir  = normalize(vec3(0.0, 0.85, -0.52));
  
        float diffKey  = max(dot(N, keyDir), 0.0);
        float diffFill = max(dot(N, fillDir), 0.0);
  
        // Smooth wrap diffuse + cluster ambient occlusion (interior balls sit in rich deep shadow!)
        float wrapDiff = 0.26 + 0.72 * diffKey + 0.18 * diffFill;
        vec3 col = albedo * wrapDiff * uClusterAO;
  
        // High-gloss clearcoat reflection (sharp studio softbox window reflection like 00:00 Netflix/Samsung balls!)
        vec3 R = reflect(-V, N);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.04 + 0.92 * pow(1.0 - ndotv, 4.5);
  
        // Main upper-left curved rectangular studio softbox in reflection space
        vec2 boxUv = vec2(R.x + 0.36, R.y - 0.46);
        float softbox1 = smoothstep(0.32, 0.24, abs(boxUv.x)) * smoothstep(0.24, 0.16, abs(boxUv.y)) * step(0.0, R.z);
        // Secondary softer overhead strip
        float softbox2 = exp(-pow((R.x - 0.38) * 3.8, 2.0) - pow((R.y - 0.32) * 4.5, 2.0)) * step(0.0, R.z);
        // Subtle floor/side rim reflection
        float envRim = pow(1.0 - ndotv, 3.5) * (0.35 + 0.65 * max(N.y, 0.0));
  
        vec3 H = normalize(keyDir + V);
        float tightSpec = pow(max(dot(N, H), 0.0), 96.0);
  
        vec3 coatRefl = vec3(1.0) * (softbox1 * 0.72 + tightSpec * 0.55 + softbox2 * 0.22 + envRim * 0.28);
        col += coatRefl * (0.38 + 0.62 * fresnel) * (0.55 + 0.45 * uClusterAO);
  
        gl_FragColor = vec4(col, 1.0);
      }
    `;
  
    function compileShader(type: any, src?: any) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
  
    const prog = gl.createProgram();
    const vs = compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  
    const aNormal = gl.getAttribLocation(prog, 'aNormal');
    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uCenter = gl.getUniformLocation(prog, 'uCenter');
    const uRadius = gl.getUniformLocation(prog, 'uRadius');
    const uRot = gl.getUniformLocation(prog, 'uRot');
    const uAtlas = gl.getUniformLocation(prog, 'uAtlas');
    const uCellOffset = gl.getUniformLocation(prog, 'uCellOffset');
    const uCamPos = gl.getUniformLocation(prog, 'uCamPos');
    const uClusterAO = gl.getUniformLocation(prog, 'uClusterAO');
  
    // ---------------------------------------------------------------------------
    // 4. 48 Uniform-Radius 3D Spheres + Central Gravity + 3D Cursor Collider
    // ---------------------------------------------------------------------------
    const COUNT = 48;
    const RADIUS = 0.46;
    const spheres: any[] = [];
  
    let seed = 29122026;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
  
    const brandOrder = [
      0, 0, 0, 0, 0, 0, // Google
      1, 1, 1, 1,       // Apple
      2, 2, 2, 2, 2,    // Meta
      3, 3, 3, 3,       // Netflix
      4, 4, 4, 4,       // Amazon
      5, 5, 5, 5,       // Tesla
      6, 6, 6, 6,       // Microsoft
      7, 7, 7, 7,       // Spotify
      8, 8, 8, 8,       // NVIDIA
      9, 9, 9,          // Samsung
      10, 10, 10, 10,   // Claude
      11, 11,           // Ghost
      12, 12            // Gold M
    ];
  
    for (let i = 0; i < COUNT; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      // Start in an energetic wide scatter (like 00:00!) that gravitates into the tight 3D cluster
      const dist = 2.6 + rand() * 3.8;
      const bIdx = brandOrder[i % brandOrder.length];
      spheres.push({
        x: Math.sin(phi) * Math.cos(theta) * dist * 1.25,
        y: Math.sin(phi) * Math.sin(theta) * dist * 0.95,
        z: Math.cos(phi) * dist * 0.85,
        vx: (rand() - 0.5) * 0.08,
        vy: (rand() - 0.5) * 0.08,
        vz: (rand() - 0.5) * 0.08,
        yaw: (rand() - 0.5) * 0.75,
        pitch: (rand() - 0.5) * 0.65,
        roll: (rand() - 0.5) * 0.45,
        vyaw: 0,
        vpitch: 0,
        vroll: 0,
        cellX: (bIdx % 4) * 0.25,
        cellY: Math.floor(bIdx / 4) * 0.25
      });
    }
  
    function eulerToMat3(yaw: any, pitch: any, roll?: any) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cr = Math.cos(roll), sr = Math.sin(roll);
      // Ry(yaw) * Rx(pitch) * Rz(roll)
      return new Float32Array([
        cy * cr + sy * sp * sr,  cp * sr, -sy * cr + cy * sp * sr,
        -cy * sr + sy * sp * cr, cp * cr,  sy * sr + cy * sp * cr,
        sy * cp,                -sp,       cy * cp
      ]);
    }
  
    function mat4Perspective(fovRad: any, aspect: any, near: any, far?: any) {
      const f = 1.0 / Math.tan(fovRad * 0.5);
      const nf = 1.0 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    }
  
    const CAM_Z = 9.8;
    const FOV = 38 * Math.PI / 180;
  
    // Invisible 3D collider sphere tracking pointer (carves into the cluster like 00:03-00:04!)
    const pointer = { active: false, wx: 0, wy: 0 };
  
    function updatePointerWorld(e?: any) {
      const aspect = canvas.width / Math.max(1, canvas.height);
      const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
      const ndcY = 1 - (e.clientY / window.innerHeight) * 2;
      const halfH = Math.tan(FOV * 0.5) * CAM_Z;
      pointer.wx = ndcX * halfH * aspect;
      pointer.wy = ndcY * halfH;
      pointer.active = true;
    }
  
    canvas.addEventListener('pointermove', updatePointerWorld);
    canvas.addEventListener('pointerleave', () => { pointer.active = false; });
    canvas.addEventListener('pointerdown', (e: any) => {
      updatePointerWorld(e);
      // Playful radial scatter burst on click, then central gravity pulls them back together!
      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];
        const dx = s.x - pointer.wx * 0.5;
        const dy = s.y - pointer.wy * 0.5;
        const dz = s.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const imp = 0.22 + Math.random() * 0.18;
        s.vx += (dx / d) * imp;
        s.vy += (dy / d) * imp;
        s.vz += (dz / d) * imp;
        s.vyaw += (Math.random() - 0.5) * 0.14;
        s.vpitch += (Math.random() - 0.5) * 0.14;
      }
    });
  
    function stepPhysics() {
      const gravity = 0.0068;
      const damping = 0.935;
  
      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];
        // Central 3D gravity toward (0, 0, -CAM_Z) — note spheres live in camera-centered space around z = 0
        s.vx += -s.x * gravity;
        s.vy += -s.y * gravity;
        s.vz += -s.z * gravity * 1.08;
  
        // Invisible 3D pointer collider sphere (carves U-shaped pocket when sweeping through cluster!)
        if (pointer.active) {
          const dx = s.x - pointer.wx;
          const dy = s.y - pointer.wy;
          const dz = s.z - 0.55;
          const dist = Math.hypot(dx, dy, dz);
          const colR = 1.65;
          if (dist < colR && dist > 1e-4) {
            const push = (colR - dist) * 0.085;
            s.vx += (dx / dist) * push;
            s.vy += (dy / dist) * push;
            s.vz += (dz / dist) * push * 0.65;
            s.vyaw += (dx / dist) * 0.012;
            s.vpitch -= (dy / dist) * 0.012;
          }
        }
  
        s.vx *= damping;
        s.vy *= damping;
        s.vz *= damping;
        s.x += s.vx;
        s.y += s.vy;
        s.z += s.vz;
  
        // Couple 3D rolling slightly to velocity + soft elastic tether so logos curve naturally in 3D
        s.vyaw = (s.vyaw + s.vx * 0.06 - s.yaw * 0.022) * 0.90;
        s.vpitch = (s.vpitch - s.vy * 0.06 - s.pitch * 0.022) * 0.90;
        s.vroll = (s.vroll - s.roll * 0.025) * 0.90;
        s.yaw = Math.max(-0.85, Math.min(0.85, s.yaw + s.vyaw));
        s.pitch = Math.max(-0.78, Math.min(0.78, s.pitch + s.vpitch));
        s.roll = Math.max(-0.55, Math.min(0.55, s.roll + s.vroll));
      }
  
      // 4-pass 3D elastic sphere-sphere collision solver (strictly zero overlap!)
      const minDist = RADIUS * 2.0 + 0.015;
      const minDistSq = minDist * minDist;
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < spheres.length; i++) {
          const a = spheres[i];
          for (let j = i + 1; j < spheres.length; j++) {
            const b = spheres[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dz = b.z - a.z;
            const dSq = dx * dx + dy * dy + dz * dz;
            if (dSq < minDistSq && dSq > 1e-6) {
              const d = Math.sqrt(dSq);
              const overlap = (minDist - d) * 0.5;
              const nx = dx / d, ny = dy / d, nz = dz / d;
  
              a.x -= nx * overlap; a.y -= ny * overlap; a.z -= nz * overlap;
              b.x += nx * overlap; b.y += ny * overlap; b.z += nz * overlap;
  
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const rvz = b.vz - a.vz;
              const vn = rvx * nx + rvy * ny + rvz * nz;
              if (vn < 0) {
                const imp = -0.72 * vn;
                a.vx -= nx * imp; a.vy -= ny * imp; a.vz -= nz * imp;
                b.vx += nx * imp; b.vy += ny * imp; b.vz += nz * imp;
              }
            }
          }
        }
      }
    }
  
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();
  
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(0, 0, 0, 1);
  
    function render() {
      stepPhysics();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
      const aspect = canvas.width / Math.max(1, canvas.height);
      const proj = mat4Perspective(FOV, aspect, 0.5, 35.0);
  
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uAtlas, 0);
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniform3f(uCamPos, 0, 0, 0);
      gl.uniform1f(uRadius, RADIUS);
  
      for (let i = 0; i < spheres.length; i++) {
        const s = spheres[i];
        // Radial + Z-depth ambient occlusion so inner/rear spheres have realistic studio depth
        const rCluster = Math.hypot(s.x, s.y, s.z);
        const depthBias = Math.max(0.0, Math.min(1.0, (s.z + 2.2) / 3.8));
        const shellFactor = Math.max(0.0, Math.min(1.0, rCluster / 2.1));
        const ao = 0.44 + 0.32 * depthBias + 0.24 * shellFactor;
  
        gl.uniform3f(uCenter, s.x, s.y, s.z - CAM_Z);
        gl.uniformMatrix3fv(uRot, false, eulerToMat3(s.yaw, s.pitch, s.roll));
        gl.uniform2f(uCellOffset, s.cellX, s.cellY);
        gl.uniform1f(uClusterAO, ao);
  
        gl.drawElements(gl.TRIANGLES, sphereMesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }
  
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Asset29({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Asset29Props) {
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

    initAsset29Runtime({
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
      className={className ? `fv-assets-asset-29 ${className}` : 'fv-assets-asset-29'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Asset29;
