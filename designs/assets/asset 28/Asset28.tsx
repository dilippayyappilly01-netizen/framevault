'use client';

/**
 * Asset 28 — 3D Iridescent Kinetic Metallic Pill Fan
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Asset28Props {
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
.fv-assets-asset-28 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-assets-asset-28 *, .fv-assets-asset-28 *::before, .fv-assets-asset-28 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-assets-asset-28 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-assets-asset-28 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: ew-resize;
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
function initAsset28Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('glCanvas');
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
               canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return;
  
    // ---------------------------------------------------------------------------
    // High-Resolution Extruded 3D Stadium / Pill Geometry with Beveled Rim
    // ---------------------------------------------------------------------------
    function createPillGeometry(width: any, height: any, depth: any, arcSegs?: any) {
      const r = width * 0.5;
      const straightH = Math.max(0.01, height - width);
      const halfH = straightH * 0.5;
      const halfD = depth * 0.5;
  
      const outline: any[] = [];
      for (let i = 0; i <= arcSegs; i++) {
        const a = (i / arcSegs) * Math.PI;
        outline.push([Math.cos(a) * r, halfH + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
      }
      for (let i = 0; i <= arcSegs; i++) {
        const a = Math.PI + (i / arcSegs) * Math.PI;
        outline.push([Math.cos(a) * r, -halfH + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
      }
  
      const positions: any[] = [];
      const normals: any[] = [];
      const uvs: any[] = [];
      const matIds: any[] = []; // 0 = anodized lavender/blue face, 1 = copper-magenta-prism metallic rim
      const indices: any[] = [];
  
      function addV(x: any, y: any, z: any, nx: any, ny: any, nz: any, u: any, v: any, m?: any) {
        positions.push(x, y, z);
        normals.push(nx, ny, nz);
        uvs.push(u, v);
        matIds.push(m);
        return positions.length / 3 - 1;
      }
  
      const nPts = outline.length;
      const bevel = depth * 0.13;
      const insetX = (r - bevel * 0.6) / r;
      const insetY = 1 - (bevel * 0.6) / (height * 0.5);
  
      // Front flat face (+Z)
      const fCenter = addV(0, 0, halfD, 0, 0, 1, 0.5, 0.5, 0.0);
      const fRing: any[] = [];
      for (let i = 0; i < nPts; i++) {
        const [px, py] = outline[i];
        const fx = px * insetX;
        const fy = py * insetY;
        fRing.push(addV(fx, fy, halfD, 0, 0, 1, fx / width + 0.5, fy / height + 0.5, 0.0));
      }
      for (let i = 0; i < nPts; i++) {
        indices.push(fCenter, fRing[i], fRing[(i + 1) % nPts]);
      }
  
      // Back flat face (-Z)
      const bCenter = addV(0, 0, -halfD, 0, 0, -1, 0.5, 0.5, 0.0);
      const bRing: any[] = [];
      for (let i = 0; i < nPts; i++) {
        const [px, py] = outline[i];
        const fx = px * insetX;
        const fy = py * insetY;
        bRing.push(addV(fx, fy, -halfD, 0, 0, -1, fx / width + 0.5, fy / height + 0.5, 0.0));
      }
      for (let i = 0; i < nPts; i++) {
        indices.push(bCenter, bRing[(i + 1) % nPts], bRing[i]);
      }
  
      // Extruded beveled metallic rim
      const ringsSpec = [
        { z: halfD, sx: insetX, sy: insetY, nz: 0.68, nr: 0.73 },
        { z: halfD - bevel, sx: 1.0, sy: 1.0, nz: 0.14, nr: 0.99 },
        { z: -halfD + bevel, sx: 1.0, sy: 1.0, nz: -0.14, nr: 0.99 },
        { z: -halfD, sx: insetX, sy: insetY, nz: -0.68, nr: 0.73 }
      ];
  
      const rimRings = ringsSpec.map((rs: any, rIdx: any) => {
        const arr: any[] = [];
        for (let i = 0; i < nPts; i++) {
          const [px, py, ox, oy] = outline[i];
          const nx = ox * rs.nr;
          const ny = oy * rs.nr;
          const nz = rs.nz;
          const len = Math.hypot(nx, ny, nz) || 1;
          arr.push(addV(px * rs.sx, py * rs.sy, rs.z, nx / len, ny / len, nz / len, i / nPts, rIdx / 3, 1.0));
        }
        return arr;
      });
  
      for (let rIdx = 0; rIdx < rimRings.length - 1; rIdx++) {
        const A = rimRings[rIdx];
        const B = rimRings[rIdx + 1];
        for (let i = 0; i < nPts; i++) {
          const nxt = (i + 1) % nPts;
          indices.push(A[i], B[i], B[nxt], A[i], B[nxt], A[nxt]);
        }
      }
  
      return {
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        matIds: new Float32Array(matIds),
        indices: new Uint16Array(indices)
      };
    }
  
    const vsSource = `
      attribute vec3 aPos;
      attribute vec3 aNormal;
      attribute vec2 aUv;
      attribute float aMatId;
  
      uniform mat4 uProj;
      uniform mat4 uModel;
      uniform mat3 uNormalMat;
  
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;
      varying float vMatId;
      varying vec3 vLocalPos;
  
      void main() {
        vec4 world = uModel * vec4(aPos, 1.0);
        vWorldPos = world.xyz;
        vNormal = normalize(uNormalMat * aNormal);
        vUv = aUv;
        vMatId = aMatId;
        vLocalPos = aPos;
        gl_Position = uProj * world;
      }
    `;
  
    const fsSource = `
      precision highp float;
  
      uniform vec3 uCamPos;
      uniform float uBladeNorm;
  
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying vec2 vUv;
      varying float vMatId;
      varying vec3 vLocalPos;
  
      // Rich copper / rose-gold / hot-magenta / violet / cyan metallic iridescence
      vec3 prismMetal(float phase) {
        vec3 c0 = vec3(0.95, 0.56, 0.34); // Warm Copper / Rose-Gold
        vec3 c1 = vec3(0.92, 0.20, 0.56); // Hot Magenta-Pink
        vec3 c2 = vec3(0.42, 0.22, 0.88); // Deep Electric Violet
        vec3 c3 = vec3(0.20, 0.72, 0.94); // Cerulean Cyan
        float p = fract(phase);
        if (p < 0.25) return mix(c0, c1, p * 4.0);
        if (p < 0.50) return mix(c1, c2, (p - 0.25) * 4.0);
        if (p < 0.75) return mix(c2, c3, (p - 0.50) * 4.0);
        return mix(c3, c0, (p - 0.75) * 4.0);
      }
  
      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(uCamPos - vWorldPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
  
        // Studio lighting matching the exact luminous periwinkle/indigo/teal/copper look in 00:00->00:10
        vec3 L1 = normalize(vec3(-0.35, 0.65, 0.85));
        vec3 L2 = normalize(vec3(0.68, 0.25, 0.68));
        float diff1 = max(dot(N, L1), 0.0);
        float diff2 = max(dot(N, L2), 0.0);
  
        //Normalized height along visible upper portion of each pill
        float hNorm = clamp((vLocalPos.y + 0.35) / 1.95, 0.0, 1.0);
  
        vec3 col;
        if (vMatId < 0.5) {
          // ---- SATIN ANODIZED PILL FACE ----
          // Bright pastel periwinkle-lavender when facing viewer (00:08 left / 00:09 right)
          vec3 cOpenTop   = vec3(0.63, 0.56, 0.99); // Luminous Lavender-Periwinkle (#a18ffc)
          vec3 cOpenMid   = vec3(0.46, 0.45, 0.96); // Soft Indigo-Blue (#7573f5)
          vec3 cOpenLow   = vec3(0.16, 0.58, 0.86); // Cerulean Teal-Blue near inner fan (#2994dc)
  
          // Deep royal cobalt/ultramarine & crimson-plum when angled sharply near center (00:00-00:05)
          vec3 cSteepTop  = vec3(0.20, 0.14, 0.62); // Deep Royal Violet-Indigo
          vec3 cSteepWarm = vec3(0.58, 0.14, 0.36); // Warm Plum-Burgundy reflection
          vec3 cSteepTeal = vec3(0.12, 0.48, 0.72); // Deep Ocean Teal
  
          float openFactor = smoothstep(0.12, 0.86, ndotv);
  
          vec3 openGrad = mix(cOpenLow, mix(cOpenMid, cOpenTop, smoothstep(0.25, 0.85, hNorm)), smoothstep(0.05, 0.58, hNorm));
          // Warm plum tint on steep blades facing slightly right, cool cobalt-teal on blades facing left
          float warmSide = clamp(N.x * 0.75 + 0.35, 0.0, 1.0);
          vec3 steepTop = mix(cSteepTop, cSteepWarm, warmSide * 0.78);
          vec3 steepGrad = mix(cSteepTeal, steepTop, smoothstep(0.12, 0.72, hNorm));
  
          vec3 baseFace = mix(steepGrad, openGrad, openFactor);
  
          // Silky studio illumination + subtle satin sheen (never dull grey, never blown-out white)
          float lightTerm = 0.54 + 0.48 * diff1 + 0.22 * diff2;
          vec3 H = normalize(L1 + V);
          float satinSpec = pow(max(dot(N, H), 0.0), 26.0);
  
          col = baseFace * lightTerm;
          col += vec3(0.82, 0.78, 1.0) * satinSpec * 0.22;
  
          // Subtle warm copper-rose edge catch right along the beveled perimeter
          float fresnel = pow(1.0 - ndotv, 3.8);
          col += vec3(0.92, 0.55, 0.42) * fresnel * 0.24;
  
          // Grounded convergence shadow deep near the bottom pivot
          float bottomAO = smoothstep(-1.15, -0.05, vLocalPos.y);
          col *= (0.28 + 0.72 * bottomAO);
        } else {
          // ---- SLEEK BRUSHED IRIDESCENT COPPER / MAGENTA / CYAN METALLIC RIM ----
          vec3 R = reflect(-V, N);
  
          // Multi-band metallic interference along the tall rim (matches the exact rainbow/copper bands in 00:00-00:07!)
          float phase = vLocalPos.y * 0.62 + R.y * 0.55 + R.x * 0.35 + uBladeNorm * 0.18;
          vec3 irid = prismMetal(phase);
  
          // High-contrast dark-chrome vs bright-copper/magenta studio strip bands along the rim
          float studioBand1 = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(vLocalPos.y * 3.6 + R.y * 2.8), 1.6);
          float studioBand2 = exp(-pow((vLocalPos.y - 0.55) * 2.2, 2.0));
  
          col = irid * studioBand1 * (0.62 + 0.55 * (diff1 + diff2 * 0.7));
          col += vec3(1.0, 0.72, 0.52) * studioBand2 * 0.45;
  
          // Crisp controlled metallic specular highlight (rich rose-silver, not clipped white)
          vec3 H1 = normalize(L1 + V);
          float rimSpec = pow(max(dot(N, H1), 0.0), 58.0);
          col += vec3(1.0, 0.86, 0.82) * rimSpec * 0.58;
  
          float bottomAO = smoothstep(-1.20, -0.10, vLocalPos.y);
          col *= (0.25 + 0.75 * bottomAO);
        }
  
        // Clean studio contrast curve
        col = col / (1.0 + col * 0.22);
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
  
    // Long stadium blades so bottoms extend cleanly below the bottom viewport edge (matching 00:00->00:10!)
    const geom = createPillGeometry(0.78, 3.10, 0.082, 32);
  
    function createBuf(target: any, data?: any) {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    }
  
    const posBuf = createBuf(gl.ARRAY_BUFFER, geom.positions);
    const normBuf = createBuf(gl.ARRAY_BUFFER, geom.normals);
    const uvBuf = createBuf(gl.ARRAY_BUFFER, geom.uvs);
    const matBuf = createBuf(gl.ARRAY_BUFFER, geom.matIds);
    const idxBuf = createBuf(gl.ELEMENT_ARRAY_BUFFER, geom.indices);
  
    const aPos = gl.getAttribLocation(prog, 'aPos');
    const aNormal = gl.getAttribLocation(prog, 'aNormal');
    const aUv = gl.getAttribLocation(prog, 'aUv');
    const aMatId = gl.getAttribLocation(prog, 'aMatId');
  
    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uModel = gl.getUniformLocation(prog, 'uModel');
    const uNormalMat = gl.getUniformLocation(prog, 'uNormalMat');
    const uCamPos = gl.getUniformLocation(prog, 'uCamPos');
    const uBladeNorm = gl.getUniformLocation(prog, 'uBladeNorm');
  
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
  
    function mat4Mul(a: any, b?: any) {
      const out = new Float32Array(16);
      for (let col = 0; col < 4; col++) {
        for (let row = 0; row < 4; row++) {
          out[col * 4 + row] =
            a[0 * 4 + row] * b[col * 4 + 0] +
            a[1 * 4 + row] * b[col * 4 + 1] +
            a[2 * 4 + row] * b[col * 4 + 2] +
            a[3 * 4 + row] * b[col * 4 + 3];
        }
      }
      return out;
    }
  
    function mat4Translate(x: any, y: any, z?: any) {
      return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
    }
  
    function mat4RotateZ(a?: any) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
    }
  
    function mat4RotateY(a?: any) {
      const c = Math.cos(a), s = Math.sin(a);
      return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
    }
  
    function mat3FromMat4(m?: any) {
      return new Float32Array([m[0],m[1],m[2], m[4],m[5],m[6], m[8],m[9],m[10]]);
    }
  
    let pointerActive = false;
    let pointerX = 0.0;
    let smoothPtrX = 0.0;
    let idleBlend = 1.0;
    let lastMoveTime = 0;
  
    canvas.addEventListener('pointermove', (e: any) => {
      pointerActive = true;
      lastMoveTime = performance.now();
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    });
  
    canvas.addEventListener('pointerleave', () => {
      pointerActive = false;
    });
  
    // 11 blades matching the exact count & proportions in the video (5 left + 1 center + 5 right)
    const BLADE_COUNT = 11;
    const twists = new Float32Array(BLADE_COUNT);
    const vels = new Float32Array(BLADE_COUNT);
  
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();
  
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 1);
  
    const start = performance.now();
    function render(now?: any) {
      const t = (now - start) * 0.001;
      const isInteractive = pointerActive && (now - lastMoveTime < 3000);
      idleBlend += ((isInteractive ? 0.0 : 1.0) - idleBlend) * 0.045;
      smoothPtrX += (pointerX - smoothPtrX) * 0.09;
  
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
      const aspect = canvas.width / Math.max(1, canvas.height);
      const camZ = aspect < 1.15 ? 5.65 : 4.75;
      const proj = mat4Perspective(36 * Math.PI / 180, aspect, 0.1, 30.0);
  
      gl.useProgram(prog);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
  
      gl.bindBuffer(gl.ARRAY_BUFFER, matBuf);
      gl.enableVertexAttribArray(aMatId);
      gl.vertexAttribPointer(aMatId, 1, gl.FLOAT, false, 0, 0);
  
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniform3f(uCamPos, 0.0, 0.0, camZ);
  
      // Pivot placed below the bottom edge so pill bases sweep cleanly off-screen & top caps reach ~60% height!
      const baseView = mat4Translate(0.0, -2.02, -camZ);
  
      // Subtle idle sweeping focus point (oscillates near center in 00:00->00:05, sweeps wide with cursor in 00:06->00:09!)
      const idleFocus = Math.sin(t * 1.15) * 0.18;
      const focusX = smoothPtrX * 0.95 * (1.0 - idleBlend) + idleFocus * idleBlend;
  
      for (let i = 0; i < BLADE_COUNT; i++) {
        const normIdx = (i / (BLADE_COUNT - 1)) * 2 - 1; // -1 (left) to +1 (right)
        const fanAngle = -normIdx * 1.24; // ~ -71 deg to +71 deg
  
        // Relative offset from the active wave crest:
        // At delta == 0: blade is edge-on (PI/2 = 90 deg) showing its fiery metallic rim!
        // Away from crest: blades smoothly open into overlapping shingle cards facing the viewer!
        const delta = normIdx - focusX;
        const openCurve = Math.PI * 0.5 - Math.atan(Math.abs(delta) * 1.65) * 0.82;
        const sign = delta >= 0 ? 1 : -1;
        // Smooth continuous sign transition right across the edge-on crest (PI/2 == -PI/2 visually for symmetric slab,
        // so we keep twist continuous around +PI/2!)
        const targetTwist = Math.PI * 0.5 - Math.atan(delta * 1.75) * 0.82;
  
        const force = (targetTwist - twists[i]) * 0.10;
        vels[i] = (vels[i] + force) * 0.78;
        twists[i] += vels[i];
  
        // Clean shingle Z-stacking so overlapping open blades never interpenetrate!
        const shingleZ = -Math.abs(delta) * 0.14 - i * 0.008 * Math.sign(focusX || 0.01);
  
        let m = baseView;
        m = mat4Mul(m, mat4Translate(0, 0, shingleZ));
        m = mat4Mul(m, mat4RotateZ(fanAngle));
        m = mat4Mul(m, mat4Translate(0, 1.08, 0));
        m = mat4Mul(m, mat4RotateY(twists[i]));
  
        gl.uniformMatrix4fv(uModel, false, m);
        gl.uniformMatrix3fv(uNormalMat, false, mat3FromMat4(m));
        gl.uniform1f(uBladeNorm, normIdx);
  
        gl.drawElements(gl.TRIANGLES, geom.indices.length, gl.UNSIGNED_SHORT, 0);
      }
  
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Asset28({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Asset28Props) {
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

    initAsset28Runtime({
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
      className={className ? `fv-assets-asset-28 ${className}` : 'fv-assets-asset-28'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="glCanvas"></canvas>
    </div>
  );
}

export default Asset28;
