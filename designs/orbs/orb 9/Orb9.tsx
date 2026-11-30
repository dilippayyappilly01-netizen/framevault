'use client';

/**
 * Orb 09 — Interactive Fluffy Warm Orange-Peach Fur Sphere
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Orb9Props {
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
.fv-orbs-orb-9 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-orbs-orb-9 *, .fv-orbs-orb-9 *::before, .fv-orbs-orb-9 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-orbs-orb-9 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #faf6f0;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-orbs-orb-9 .fluffy-sphere-container {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #faf6f0;
    overflow: hidden;
  }

  .fv-orbs-orb-9 .fluffy-sphere-canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }

  .fv-orbs-orb-9 .fluffy-sphere-canvas:active {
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
function initOrb9Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const root = document.getElementById('sphereRoot');
    const canvas = document.getElementById('furCanvas');
    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: 'high-performance'
    });
    if (!gl) return;
  
    function compileProgram(vsSrc: any, fsSrc?: any) {
      const vs = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(vs, vsSrc);
      gl.compileShader(vs);
      if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
        console.error('VS error:', gl.getShaderInfoLog(vs));
        return null;
      }
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(fs, fsSrc);
      gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
        console.error('FS error:', gl.getShaderInfoLog(fs));
        return null;
      }
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('Link error:', gl.getProgramInfoLog(prog));
        return null;
      }
      return prog;
    }
  
    // ---------------------------------------------------------------------------
    // Pass 0: Clean Warm Off-White Backdrop + Grounded Soft Shadow
    // ---------------------------------------------------------------------------
    const bgProg = compileProgram(
      `
      attribute vec2 aPos;
      varying vec2 vNdc;
      void main() {
        vNdc = aPos;
        gl_Position = vec4(aPos, 0.999, 1.0);
      }
      `,
      `
      precision highp float;
      varying vec2 vNdc;
      uniform vec2 uHalfSpan;
      uniform vec2 uCenterShift;
      uniform float uBreath;
      uniform float uSquish;
  
      void main() {
        float d = length(vNdc * vec2(0.82, 0.92));
        vec3 bg = mix(vec3(0.992, 0.980, 0.962), vec3(0.953, 0.928, 0.894), smoothstep(0.0, 1.35, d));
  
        vec2 shadowCenter = vec2(uCenterShift.x * 0.72, -uHalfSpan.y * 1.13 + uCenterShift.y * 0.22);
        vec2 shadowRad = vec2(uHalfSpan.x * (0.74 + uSquish * 0.06), uHalfSpan.y * 0.145);
        vec2 sp = (vNdc - shadowCenter) / max(vec2(0.001), shadowRad);
        float r2 = dot(sp, sp);
  
        float coreShadow = exp(-r2 * 2.35) * (0.135 + uSquish * 0.022);
        float ambientHalo = exp(-r2 * 0.72) * 0.062;
        float shadowAmt = (coreShadow + ambientHalo) * (1.0 - uBreath * 2.2);
  
        vec3 shadowTint = vec3(0.56, 0.43, 0.35);
        vec3 col = mix(bg, shadowTint, clamp(shadowAmt, 0.0, 0.34));
        gl_FragColor = vec4(col, 1.0);
      }
      `
    );
  
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  
    // ---------------------------------------------------------------------------
    // Pass 1: Deep Plush Velvet Core Sphere (CORE_RADIUS = 0.735 -> long, lush 0.265 fur!)
    // ---------------------------------------------------------------------------
    const CORE_RADIUS = 0.735;
  
    const coreProg = compileProgram(
      `
      attribute vec3 aNormal;
      uniform mat3 uRot;
      uniform vec2 uProj;
      uniform vec2 uCenterShift;
      varying vec3 vWorldNormal;
      varying vec3 vObjNormal;
  
      void main() {
        vObjNormal = aNormal;
        vec3 wn = normalize(uRot * aNormal);
        vWorldNormal = wn;
        vec3 wp = wn * ${CORE_RADIUS.toFixed(4)};
  
        float camZ = 3.4 - wp.z;
        vec2 clipXY = (wp.xy * uProj) / camZ + uCenterShift;
        float ndcZ = wp.z * -0.45;
        gl_Position = vec4(clipXY, ndcZ, 1.0);
      }
      `,
      `
      precision highp float;
      varying vec3 vWorldNormal;
      varying vec3 vObjNormal;
      uniform vec2 uHover;
  
      void main() {
        vec3 n = normalize(vWorldNormal);
        vec3 keyDir = normalize(vec3(-0.46 + uHover.x * 0.18, 0.68 + uHover.y * 0.15, 0.66));
        vec3 fillDir = normalize(vec3(0.72, 0.16, 0.56));
  
        float patchVal = 0.5 + 0.30 * sin(vObjNormal.x * 2.7 + vObjNormal.y * 1.9 - vObjNormal.z * 2.2)
                             + 0.20 * cos(vObjNormal.y * 4.1 - vObjNormal.x * 3.1);
        vec3 rootA = vec3(0.74, 0.31, 0.17);
        vec3 rootB = vec3(0.86, 0.42, 0.24);
        vec3 baseRoot = mix(rootA, rootB, clamp(patchVal, 0.0, 1.0));
  
        float diff = clamp(dot(n, keyDir) * 0.42 + 0.58, 0.0, 1.0);
        float fill = clamp(dot(n, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float bounce = clamp(-n.y * 0.5 + 0.5, 0.0, 1.0);
  
        vec3 light = diff * vec3(0.84, 0.78, 0.74) + fill * vec3(0.18, 0.17, 0.17) + bounce * vec3(0.14, 0.12, 0.10);
        gl_FragColor = vec4(baseRoot * light, 1.0);
      }
      `
    );
  
    function buildCoreSphere(latSteps: any, lonSteps?: any) {
      const verts: any[] = [];
      const indices: any[] = [];
      for (let y = 0; y <= latSteps; y++) {
        const theta = (y / latSteps) * Math.PI;
        const sinT = Math.sin(theta), cosT = Math.cos(theta);
        for (let x = 0; x <= lonSteps; x++) {
          const phi = (x / lonSteps) * Math.PI * 2;
          verts.push(sinT * Math.cos(phi), cosT, sinT * Math.sin(phi));
        }
      }
      const stride = lonSteps + 1;
      for (let y = 0; y < latSteps; y++) {
        for (let x = 0; x < lonSteps; x++) {
          const i0 = y * stride + x;
          const i1 = i0 + 1;
          const i2 = i0 + stride;
          const i3 = i2 + 1;
          indices.push(i0, i2, i1, i1, i2, i3);
        }
      }
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
      return { vbo, ibo, count: indices.length };
    }
  
    const coreMesh = buildCoreSphere(30, 44);
  
    // ---------------------------------------------------------------------------
    // Pass 2 & 3: 72,000 Deeply Reactive Real-Fur 3D Strands
    //   - Zero-latency live cursor parting & wake (uLiveTouch + uLiveStroke)
    //   - 18 underdamped elastic spring-bounce trail nodes (oscillating recovery + nap memory)
    //   - Traveling spherical poke/tap wave
    //   - Dramatic dual-phase rotational S-wave whip & follow-through bounce
    // ---------------------------------------------------------------------------
    const NUM_TOUCH_NODES = 18;
  
    const hairProg = compileProgram(
      `
      attribute vec3 aRootDir;
      attribute vec3 aCtrl1;
      attribute vec3 aCtrl2;
      attribute vec4 aHairMeta;  // x: t [0..1], y: side [-1,0,1], z: strandSeed [0..1], w: widthScale
      attribute vec2 aPatchAO;   // x: patchTone [0..1], y: tuftOcclusion [0..1]
  
      uniform mat3 uRot;
      uniform vec2 uProj;
      uniform vec2 uCenterShift;
      uniform vec3 uMidWhip;      // Mid-shaft angular whip (world space)
      uniform vec3 uTipWhip;      // Outer-tip bouncy angular whip (world space)
      uniform vec3 uBodyShiftVel; // Translational inertia sway (world space)
      uniform vec2 uHover;
      uniform float uTime;
      uniform float uBaseHalfWidth;
  
      // Direct zero-latency live fingertip/cursor interaction (object space)
      uniform vec4 uLiveTouch;    // xyz: unit sphere cursor hit, w: live press/part strength [0..1]
      uniform vec4 uLiveStroke;   // xyz: live stroke comb vector (obj space), w: active [0..1]
  
      // 18 spring-oscillating trail nodes along recent touch path (object space)
      uniform vec4 uNodePos[${NUM_TOUCH_NODES}];  // xyz: unit sphere dir, w: spring press/part
      uniform vec4 uNodeComb[${NUM_TOUCH_NODES}]; // xyz: spring comb + bounce vector, w: weight
      uniform vec4 uRipple;                       // xyz: tap origin (obj space), w: ripple age
  
      varying float vT;
      varying float vSide;
      varying float vColVar;
      varying float vPatchTone;
      varying float vTuftAO;
      varying float vTouchBend;
      varying vec3 vWorldRootN;
      varying vec3 vWorldTang;
      varying vec3 vViewDir;
  
      void main() {
        float t = aHairMeta.x;
        float side = aHairMeta.y;
        float strandSeed = aHairMeta.z;
        vT = t;
        vSide = side;
        vColVar = strandSeed;
        vPatchTone = aPatchAO.x;
        vTuftAO = aPatchAO.y;
  
        // Per-strand physical compliance & phase offset so hairs shimmer organically, never stiffly!
        float compliance = 0.76 + 0.52 * strandSeed;
  
        vec3 objCombSum = vec3(0.0);
        float objPressSum = 0.0;
  
        // 1) Direct live fingertip / cursor contact: lush wide directional combing & soft parting!
        if (uLiveTouch.w > 0.005) {
          vec3 cDir = uLiveTouch.xyz;
          float dc = dot(aRootDir, cDir);
          if (dc > 0.70) {
            float fall = smoothstep(0.70, 0.988, dc);
            vec3 away = aRootDir - cDir * dc;
            vec3 radPart = away / sqrt(dot(away, away) + 0.0030);
  
            float strokeLen = length(uLiveStroke.xyz);
            vec3 strokeDir = strokeLen > 0.005 ? (uLiveStroke.xyz / strokeLen) : vec3(0.0);
            float moving = clamp(strokeLen * 4.5, 0.0, 1.0);
            // Part sideways along the finger's flanks while sweeping strongly along stroke direction
            vec3 sideOnly = radPart - strokeDir * dot(radPart, strokeDir);
            vec3 naturalPart = mix(radPart * 0.65, sideOnly * 0.90, moving);
  
            float ring = smoothstep(0.73, 0.95, dc) * (1.25 - 0.45 * smoothstep(0.95, 1.0, dc));
            objCombSum += naturalPart * (uLiveTouch.w * ring * 0.24);
            objCombSum += uLiveStroke.xyz * (fall * 1.45);
            objPressSum += uLiveTouch.w * fall * (0.55 + 0.45 * moving);
          }
        }
  
        // 2) Spring-oscillating trail nodes: deep velvety combed furrow + elastic bounce-back!
        for (int k = 0; k < ${NUM_TOUCH_NODES}; k++) {
          float wNode = uNodeComb[k].w;
          if (wNode > 0.001) {
            vec3 nDir = uNodePos[k].xyz;
            float d = dot(aRootDir, nDir);
            if (d > 0.72) {
              float sweepFall = smoothstep(0.72, 0.985, d);
              vec3 away = aRootDir - nDir * d;
              vec3 radPart = away / sqrt(dot(away, away) + 0.0030);
  
              vec3 nComb = uNodeComb[k].xyz;
              float nLen = length(nComb);
              vec3 nStrokeDir = nLen > 0.004 ? (nComb / nLen) : vec3(0.0);
              vec3 sidePart = radPart - nStrokeDir * dot(radPart, nStrokeDir);
  
              float pVal = uNodePos[k].w * sweepFall;
              objCombSum += sidePart * (pVal * (1.15 - 0.45 * sweepFall) * 0.16);
              objCombSum += nComb * (sweepFall * 1.15);
              objPressSum += max(0.0, pVal) * 0.60;
            }
          }
        }
  
        // 3) Traveling spherical ripple wave on click/tap/poke
        if (uRipple.w >= 0.0 && uRipple.w < 1.8) {
          float dRip = clamp(dot(aRootDir, uRipple.xyz), -1.0, 1.0);
          float ang = acos(dRip);
          float waveFront = uRipple.w * 2.8;
          float distToWave = ang - waveFront;
          float env = exp(-distToWave * distToWave * 14.0) * exp(-uRipple.w * 1.9);
          vec3 ripAway = aRootDir - uRipple.xyz * dRip;
          vec3 ripDir = ripAway / sqrt(dot(ripAway, ripAway) + 0.003);
          float osc = sin(distToWave * 12.0);
          objCombSum += ripDir * (osc * env * 0.22);
          objPressSum += max(0.0, -osc) * env * 0.35;
        }
  
        // Clamp max combined comb magnitude smoothly so extreme overlapping strokes look silky, never tangled
        float combMag = length(objCombSum);
        if (combMag > 0.46) {
          objCombSum = (objCombSum / combMag) * (0.46 + 0.08 * tanh_approx(combMag - 0.46));
        }
        objPressSum = clamp(objPressSum, 0.0, 1.0);
        vTouchBend = clamp(combMag * 2.4 + objPressSum * 0.65, 0.0, 1.0);
  
        // Transform root & natural groomed control vectors
        vec3 wn = normalize(uRot * aRootDir);
        vWorldRootN = wn;
        vec3 p0 = wn * ${CORE_RADIUS.toFixed(4)};
  
        float len1 = length(aCtrl1);
        float len2 = length(aCtrl2);
  
        // Pressed/brushed fur lays flat against the sphere (compressing radial loft up to 62%)
        float flatten = 1.0 - 0.62 * objPressSum;
        vec3 local1 = aCtrl1 - aRootDir * (dot(aCtrl1, aRootDir) * (1.0 - flatten) * 0.80);
        vec3 local2 = aCtrl2 - aRootDir * (dot(aCtrl2, aRootDir) * (1.0 - flatten));
  
        local1 += objCombSum * (0.58 * compliance);
        local2 += objCombSum * (1.35 * compliance);
  
        vec3 worldD1 = uRot * local1;
        vec3 worldD2 = uRot * local2;
  
        // 4) World-space rotational whip, translational sway, centrifugal fluff & gentle breeze
        vec3 midRotVel = -cross(uMidWhip, wn);
        vec3 tipRotVel = -cross(uTipWhip, wn);
  
        float spinMag = min(2.0, length(uTipWhip));
        vec3 centrifugalFluff = wn * (spinMag * 0.032 * compliance);
  
        vec3 gravity = vec3(0.0, -0.028, 0.0);
        float phase = strandSeed * 6.2831853;
        vec3 livingBreeze = vec3(
          sin(uTime * 1.55 + wn.y * 4.6 + wn.z * 2.5 + phase * 0.3) * 0.009,
          cos(uTime * 1.25 + wn.x * 4.3 - wn.z * 2.2 + phase * 0.3) * 0.008,
          sin(uTime * 1.35 + wn.x * 3.5 + wn.y * 3.5) * 0.006
        ) * compliance;
  
        vec3 worldForceMid = midRotVel * 0.11 + uBodyShiftVel * 0.55 + gravity * 0.42 + livingBreeze * 0.45;
        vec3 worldForceTip = tipRotVel * (0.20 * compliance) + uBodyShiftVel * 1.25 + gravity + livingBreeze + centrifugalFluff;
  
        // Project onto tangent plane so hairs pivot around their roots
        worldForceMid -= wn * (dot(worldForceMid, wn) * 0.75);
        worldForceTip -= wn * (dot(worldForceTip, wn) * 0.75);
  
        worldD1 += worldForceMid;
        worldD2 += worldForceTip;
  
        // 5) Inextensible fiber length preservation: strands bend & sweep flat without rubber stretching!
        float d1Len = length(worldD1);
        float d2Len = length(worldD2);
        if (d1Len > 0.0001) worldD1 = (worldD1 / d1Len) * len1;
        if (d2Len > 0.0001) worldD2 = (worldD2 / d2Len) * len2;
  
        vec3 c1 = p0 + worldD1;
        vec3 c2 = p0 + worldD2;
  
        float invT = 1.0 - t;
        vec3 pos = (invT * invT) * p0 + (2.0 * invT * t) * c1 + (t * t) * c2;
  
        // Surface collision: bent hairs glide smoothly outside core sphere & stay within container bound
        float minR = ${(CORE_RADIUS + 0.003).toFixed(4)} + t * 0.010;
        float curR = length(pos);
        if (curR < minR) {
          pos = (pos / max(0.0001, curR)) * minR;
        } else if (curR > 1.015) {
          pos = (pos / curR) * 1.015;
        }
  
        vec3 tang = 2.0 * invT * (c1 - p0) + 2.0 * t * (c2 - c1);
        float tangLen = length(tang);
        vec3 worldTang = tangLen > 0.0001 ? (tang / tangLen) : wn;
        vWorldTang = worldTang;
  
        vec3 camPos = vec3(0.0, 0.0, 3.4);
        vec3 viewDir = normalize(camPos - pos);
        vViewDir = viewDir;
  
        vec3 rawSide = cross(worldTang, viewDir);
        float rawLen = length(rawSide);
        vec3 sideVec = rawLen > 0.0005 ? (rawSide / rawLen) : normalize(cross(viewDir, vec3(0.0, 1.0, 0.01)));
  
        float taper = pow(max(0.0, 1.0 - t), 0.76);
        float halfW = uBaseHalfWidth * aHairMeta.w * taper;
        vec3 finalPos = pos + sideVec * (side * halfW);
  
        float camZ = 3.4 - finalPos.z;
        vec2 clipXY = (finalPos.xy * uProj) / camZ + uCenterShift;
        float ndcZ = finalPos.z * -0.45;
        gl_Position = vec4(clipXY, ndcZ, 1.0);
      }
      `
        // Replace tanh_approx inline since WebGL1 GLSL ES 1.00 has no built-in tanh
        .replace('tanh_approx(combMag - 0.46)', '((combMag - 0.46) / (1.0 + abs(combMag - 0.46)))'),
      `
      precision highp float;
      varying float vT;
      varying float vSide;
      varying float vColVar;
      varying float vPatchTone;
      varying float vTuftAO;
      varying float vTouchBend;
      varying vec3 vWorldRootN;
      varying vec3 vWorldTang;
      varying vec3 vViewDir;
  
      uniform vec2 uHover;
      uniform float uAlphaScale;
  
      void main() {
        vec3 N = normalize(vWorldRootN);
        vec3 T = normalize(vWorldTang);
        vec3 V = normalize(vViewDir);
  
        // Warm orange-peach palette with subtle organic patch & strand variation
        vec3 deepApricotRoot = vec3(0.76, 0.30, 0.17);
        vec3 coralOrangeMid  = vec3(0.95, 0.45, 0.27);
        vec3 warmPeachMid    = vec3(0.98, 0.56, 0.36);
        vec3 apricotCreamMid = vec3(0.99, 0.67, 0.48);
        vec3 softFuzzyTip    = vec3(1.00, 0.81, 0.66);
  
        vec3 shaftCol = vPatchTone < 0.5
          ? mix(coralOrangeMid, warmPeachMid, vPatchTone * 2.0)
          : mix(warmPeachMid, apricotCreamMid, (vPatchTone - 0.5) * 2.0);
  
        shaftCol *= (0.92 + 0.16 * vColVar);
        shaftCol.g += (vColVar - 0.5) * 0.026;
  
        vec3 albedo = mix(deepApricotRoot, shaftCol, smoothstep(0.0, 0.44, vT));
        albedo = mix(albedo, softFuzzyTip * (0.95 + 0.08 * vColVar), smoothstep(0.56, 1.0, vT) * 0.76);
  
        // Velvet nap response: parted fur reveals deeper warm apricot roots & luminous brushed sheen!
        float cylRound = 1.0 - 0.10 * (vSide * vSide);
        float rootAO = mix(0.55 - vTouchBend * 0.09, 1.02, pow(vT, 0.55)) * (0.89 + 0.14 * vTuftAO) * cylRound;
  
        vec3 keyDir  = normalize(vec3(-0.46 + uHover.x * 0.18, 0.68 + uHover.y * 0.15, 0.66));
        vec3 fillDir = normalize(vec3(0.72, 0.16, 0.56));
  
        float napShift = dot(T, keyDir) * 0.11 * (0.30 + 0.70 * vTouchBend);
        float keyDiff  = clamp(dot(N, keyDir) * 0.43 + 0.57 + napShift, 0.0, 1.06);
        float fillDiff = clamp(dot(N, fillDir) * 0.5 + 0.5, 0.0, 1.0);
        float floorBounce = clamp(-N.y * 0.5 + 0.5, 0.0, 1.0);
  
        vec3 H = normalize(keyDir + V + N * 0.20);
        float dotTH = clamp(dot(T, H), -1.0, 1.0);
        float sinTH = sqrt(max(0.0, 1.0 - dotTH * dotTH));
        float kajiyaSheen = pow(sinTH, 18.0) * (0.13 + vTouchBend * 0.09) * smoothstep(0.15, 0.90, vT) * keyDiff;
  
        float ndv = abs(dot(N, V));
        float rim = pow(1.0 - ndv, 2.25) * (0.25 + 0.75 * vT);
  
        vec3 light =
          keyDiff * vec3(0.96, 0.93, 0.90) +
          fillDiff * vec3(0.20, 0.19, 0.19) +
          floorBounce * vec3(0.16, 0.13, 0.11);
  
        vec3 col = albedo * rootAO * light;
        col += vec3(1.0, 0.86, 0.74) * kajiyaSheen;
        col += vec3(0.99, 0.70, 0.49) * rim * 0.21;
  
        col = (col * (1.0 + col * 0.08)) / (1.0 + col * 0.18);
  
        float edgeSoft = 1.0 - 0.35 * abs(vSide);
        float alpha = uAlphaScale < 0.99
          ? clamp(uAlphaScale * (1.0 - vT * 0.68) * edgeSoft, 0.0, 1.0)
          : 1.0;
  
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
      }
      `
    );
  
    // ---------------------------------------------------------------------------
    // Procedural Grooming & Deep Plush 3D Bezier Strand Builder (72,000 Strands)
    // ---------------------------------------------------------------------------
    let rngSeed = 2463534242;
    function rand() {
      rngSeed ^= rngSeed << 13;
      rngSeed ^= rngSeed >>> 17;
      rngSeed ^= rngSeed << 5;
      return (rngSeed >>> 0) / 4294967296;
    }
  
    function evalGroomField(x: any, y: any, z?: any) {
      const gx = Math.sin(y * 2.6 + 0.5) * Math.cos(z * 2.3 - 0.4) + 0.55 * Math.cos(z * 4.5 + x * 2.1);
      const gy = Math.sin(z * 2.5 + 1.4) * Math.cos(x * 2.4 + 0.8) + 0.55 * Math.sin(x * 4.3 - y * 2.0);
      const gz = Math.cos(x * 2.7 - 0.7) * Math.sin(y * 2.5 + 1.1) + 0.55 * Math.cos(y * 4.4 + z * 2.2);
      return [gx, gy, gz];
    }
  
    function evalTuftClump(x: any, y: any, z?: any) {
      const f1 = 10.5, f2 = 16.5;
      const sx1 = Math.sin(f1 * x + 0.6), cx1 = Math.cos(f1 * x + 0.6);
      const sy1 = Math.sin(f1 * y + 1.8), cy1 = Math.cos(f1 * y + 1.8);
      const sz1 = Math.sin(f1 * z + 2.9), cz1 = Math.cos(f1 * z + 2.9);
  
      const sx2 = Math.sin(f2 * x - 1.1), cx2 = Math.cos(f2 * x - 1.1);
      const sy2 = Math.sin(f2 * y + 2.3), cy2 = Math.cos(f2 * y + 2.3);
      const sz2 = Math.sin(f2 * z + 0.4), cz2 = Math.cos(f2 * z + 0.4);
  
      const val = 0.5 + 0.32 * (sx1 * sy1 * sz1) + 0.18 * (sx2 * sy2 * sz2);
      const dx = 0.32 * f1 * cx1 * sy1 * sz1 + 0.18 * f2 * cx2 * sy2 * sz2;
      const dy = 0.32 * f1 * sx1 * cy1 * sz1 + 0.18 * f2 * sx2 * cy2 * sz2;
      const dz = 0.32 * f1 * sx1 * sy1 * cz1 + 0.18 * f2 * sx2 * sy2 * cz2;
      return [val, dx, dy, dz];
    }
  
    function evalPatchTone(x: any, y: any, z?: any) {
      const p = 0.5
        + 0.28 * Math.sin(x * 2.4 + y * 1.7 - z * 2.1 + 0.4)
        + 0.18 * Math.cos(y * 3.8 - z * 2.9 + x * 1.5)
        + 0.10 * Math.sin(z * 5.6 + x * 4.2);
      return Math.max(0, Math.min(1, p));
    }
  
    const HAIRS_PER_BATCH = 9000;
    const FLOATS_PER_VERT = 15;
  
    const sharedHairIBO = gl.createBuffer();
    {
      const idx = new Uint16Array(HAIRS_PER_BATCH * 15);
      for (let h = 0; h < HAIRS_PER_BATCH; h++) {
        const b = h * 7;
        const o = h * 15;
        idx[o]      = b + 0; idx[o + 1]  = b + 1; idx[o + 2]  = b + 2;
        idx[o + 3]  = b + 1; idx[o + 4]  = b + 3; idx[o + 5]  = b + 2;
        idx[o + 6]  = b + 2; idx[o + 7]  = b + 3; idx[o + 8]  = b + 4;
        idx[o + 9]  = b + 3; idx[o + 10] = b + 5; idx[o + 11] = b + 4;
        idx[o + 12] = b + 4; idx[o + 13] = b + 5; idx[o + 14] = b + 6;
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sharedHairIBO);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    }
  
    function buildHairBatches(totalHairs: any, opts?: any) {
      const batches: any[] = [];
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const vertProfile = [
        [0.00, -1],
        [0.00,  1],
        [0.36, -1],
        [0.36,  1],
        [0.70, -1],
        [0.70,  1],
        [1.00,  0]
      ];
  
      let created = 0;
      while (created < totalHairs) {
        const count = Math.min(HAIRS_PER_BATCH, totalHairs - created);
        const data = new Float32Array(count * 7 * FLOATS_PER_VERT);
        let ptr = 0;
  
        for (let i = 0; i < count; i++) {
          const globalIdx = created + i;
          const u = (globalIdx + 0.15 + 0.70 * rand()) / totalHairs;
          const y0 = 1 - 2 * u;
          const rSlice = Math.sqrt(Math.max(0, 1 - y0 * y0));
          const phi = globalIdx * goldenAngle + (rand() - 0.5) * 0.045;
  
          let nx = rSlice * Math.cos(phi);
          let ny = y0;
          let nz = rSlice * Math.sin(phi);
  
          const ux = Math.abs(ny) < 0.92 ? 0 : 1;
          const uy = Math.abs(ny) < 0.92 ? 1 : 0;
          let t1x = uy * nz;
          let t1y = -ux * nz;
          let t1z = ux * ny - uy * nx;
          const t1Len = Math.hypot(t1x, t1y, t1z) || 1;
          t1x /= t1Len; t1y /= t1Len; t1z /= t1Len;
          const t2x = ny * t1z - nz * t1y;
          const t2y = nz * t1x - nx * t1z;
          const t2z = nx * t1y - ny * t1x;
  
          const j1 = (rand() - 0.5) * 0.018;
          const j2 = (rand() - 0.5) * 0.018;
          nx += t1x * j1 + t2x * j2;
          ny += t1y * j1 + t2y * j2;
          nz += t1z * j1 + t2z * j2;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          nx /= nLen; ny /= nLen; nz /= nLen;
  
          const [gx, gy, gz] = evalGroomField(nx, ny, nz);
          const gDot = gx * nx + gy * ny + gz * nz;
          let swX = gx - nx * gDot;
          let swY = gy - ny * gDot;
          let swZ = gz - nz * gDot;
          const swSoft = Math.sqrt(swX * swX + swY * swY + swZ * swZ + 0.42);
          swX /= swSoft; swY /= swSoft; swZ /= swSoft;
  
          const [tuftVal, cdx, cdy, cdz] = evalTuftClump(nx, ny, nz);
          const cDot = cdx * nx + cdy * ny + cdz * nz;
          let clX = cdx - nx * cDot;
          let clY = cdy - ny * cDot;
          let clZ = cdz - nz * cDot;
          const clSoft = Math.sqrt(clX * clX + clY * clY + clZ * clZ + 2.5);
          clX /= clSoft; clY /= clSoft; clZ /= clSoft;
  
          const splayAng = rand() * Math.PI * 2;
          const splayMag = opts.splay * (0.35 + 0.85 * rand());
          const spX = Math.cos(splayAng) * t1x + Math.sin(splayAng) * t2x;
          const spY = Math.cos(splayAng) * t1y + Math.sin(splayAng) * t2y;
          const spZ = Math.cos(splayAng) * t1z + Math.sin(splayAng) * t2z;
  
          const curlAng = splayAng + 1.35;
          const crX = Math.cos(curlAng) * t1x + Math.sin(curlAng) * t2x;
          const crY = Math.cos(curlAng) * t1y + Math.sin(curlAng) * t2y;
          const crZ = Math.cos(curlAng) * t1z + Math.sin(curlAng) * t2z;
  
          const bendX = swX * opts.swirl + clX * opts.clump + spX * splayMag;
          const bendY = swY * opts.swirl + clY * opts.clump + spY * splayMag;
          const bendZ = swZ * opts.swirl + clZ * opts.clump + spZ * splayMag;
  
          const hairLen = opts.minLen + (opts.maxLen - opts.minLen) * (0.30 * tuftVal + 0.70 * Math.pow(rand(), 0.68));
          const radialLift1 = hairLen * opts.liftMid;
          const radialLift2 = hairLen * opts.liftTip;
  
          const c1x = nx * radialLift1 + bendX * (hairLen * 0.28);
          const c1y = ny * radialLift1 + bendY * (hairLen * 0.28);
          const c1z = nz * radialLift1 + bendZ * (hairLen * 0.28);
  
          const c2x = nx * radialLift2 + bendX * (hairLen * 0.80) + crX * (hairLen * 0.14);
          const c2y = ny * radialLift2 + bendY * (hairLen * 0.80) + crY * (hairLen * 0.14);
          const c2z = nz * radialLift2 + bendZ * (hairLen * 0.80) + crZ * (hairLen * 0.14);
  
          const colVar = rand();
          const widthScale = opts.widthScale * (0.82 + 0.36 * rand());
          const patchTone = Math.max(0, Math.min(1, evalPatchTone(nx, ny, nz) + (rand() - 0.5) * 0.10));
          const tuftAO = Math.max(0, Math.min(1, tuftVal));
  
          for (let v = 0; v < 7; v++) {
            data[ptr++] = nx;
            data[ptr++] = ny;
            data[ptr++] = nz;
  
            data[ptr++] = c1x;
            data[ptr++] = c1y;
            data[ptr++] = c1z;
  
            data[ptr++] = c2x;
            data[ptr++] = c2y;
            data[ptr++] = c2z;
  
            data[ptr++] = vertProfile[v][0];
            data[ptr++] = vertProfile[v][1];
            data[ptr++] = colVar;
            data[ptr++] = widthScale;
  
            data[ptr++] = patchTone;
            data[ptr++] = tuftAO;
          }
        }
  
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        batches.push({ vbo, indexCount: count * 15 });
        created += count;
      }
  
      return batches;
    }
  
    // Deep luxurious plush coat (CORE_RADIUS = 0.735 + maxLen 0.255 -> outer radius ~0.99!)
    const coatBatches = buildHairBatches(54000, {
      minLen: 0.185,
      maxLen: 0.258,
      liftMid: 0.58,
      liftTip: 0.88,
      swirl: 0.54,
      clump: 0.42,
      splay: 0.28,
      widthScale: 1.0
    });
  
    // Long airy outer peach fuzz (reaches R = 1.00)
    const fuzzBatches = buildHairBatches(18000, {
      minLen: 0.220,
      maxLen: 0.285,
      liftMid: 0.64,
      liftTip: 0.94,
      swirl: 0.46,
      clump: 0.24,
      splay: 0.42,
      widthScale: 0.62
    });
  
    // ---------------------------------------------------------------------------
    // Responsive Sizing (55-60% container width, zero clipping on any aspect ratio)
    // ---------------------------------------------------------------------------
    let width = 1, height = 1, aspect = 1;
    let minCssDim = 600;
    let halfSpanX = 0.575, halfSpanY = 0.575;
    let projX = 1.85, projY = 1.85;
  
    function updateSize() {
      const rect = root.getBoundingClientRect();
      minCssDim = Math.min(rect.width || 600, rect.height || 600);
      const dpr = Math.min(window.devicePixelRatio || 1, minCssDim < 420 ? 1.5 : 2);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
  
      aspect = width / height;
      halfSpanX = Math.min(0.575, 0.68 / aspect);
      halfSpanY = halfSpanX * aspect;
  
      const tanOuter = 0.3077935;
      projX = halfSpanX / tanOuter;
      projY = halfSpanY / tanOuter;
    }
  
    const ro = new ResizeObserver(updateSize);
    ro.observe(root);
    updateSize();
  
    // ---------------------------------------------------------------------------
    // 3D Trackball Rotation + High-Response Fur Touch, Parting & Whip Engine
    // ---------------------------------------------------------------------------
    const rotMat = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  
    function orthonormalizeRot() {
      let x0 = rotMat[0], x1 = rotMat[1], x2 = rotMat[2];
      const xl = Math.hypot(x0, x1, x2) || 1;
      x0 /= xl; x1 /= xl; x2 /= xl;
  
      let y0 = rotMat[3], y1 = rotMat[4], y2 = rotMat[5];
      const dotXY = x0 * y0 + x1 * y1 + x2 * y2;
      y0 -= x0 * dotXY; y1 -= x1 * dotXY; y2 -= x2 * dotXY;
      const yl = Math.hypot(y0, y1, y2) || 1;
      y0 /= yl; y1 /= yl; y2 /= yl;
  
      const z0 = x1 * y2 - x2 * y1;
      const z1 = x2 * y0 - x0 * y2;
      const z2 = x0 * y1 - x1 * y0;
  
      rotMat[0] = x0; rotMat[1] = x1; rotMat[2] = x2;
      rotMat[3] = y0; rotMat[4] = y1; rotMat[5] = y2;
      rotMat[6] = z0; rotMat[7] = z1; rotMat[8] = z2;
    }
  
    function rotateAroundWorldAxis(ax: any, ay: any, az: any, angle?: any) {
      const len = Math.hypot(ax, ay, az);
      if (len < 1e-6 || Math.abs(angle) < 1e-6) return;
      ax /= len; ay /= len; az /= len;
      const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  
      const r00 = t * ax * ax + c,      r01 = t * ax * ay + s * az, r02 = t * ax * az - s * ay;
      const r10 = t * ax * ay - s * az, r11 = t * ay * ay + c,      r12 = t * ay * az + s * ax;
      const r20 = t * ax * az + s * ay, r21 = t * ay * az - s * ax, r22 = t * az * az + c;
  
      const m = rotMat;
      const n00 = r00 * m[0] + r10 * m[1] + r20 * m[2];
      const n01 = r01 * m[0] + r11 * m[1] + r21 * m[2];
      const n02 = r02 * m[0] + r12 * m[1] + r22 * m[2];
  
      const n10 = r00 * m[3] + r10 * m[4] + r20 * m[5];
      const n11 = r01 * m[3] + r11 * m[4] + r21 * m[5];
      const n12 = r02 * m[3] + r12 * m[4] + r22 * m[5];
  
      const n20 = r00 * m[6] + r10 * m[7] + r20 * m[8];
      const n21 = r01 * m[6] + r11 * m[7] + r21 * m[8];
      const n22 = r02 * m[6] + r12 * m[7] + r22 * m[8];
  
      rotMat[0] = n00; rotMat[1] = n01; rotMat[2] = n02;
      rotMat[3] = n10; rotMat[4] = n11; rotMat[5] = n12;
      rotMat[6] = n20; rotMat[7] = n21; rotMat[8] = n22;
      orthonormalizeRot();
    }
  
    rotateAroundWorldAxis(0, 1, 0, 0.35);
    rotateAroundWorldAxis(1, 0, 0, -0.12);
  
    function worldToObj(wx: any, wy: any, wz?: any) {
      return [
        rotMat[0] * wx + rotMat[1] * wy + rotMat[2] * wz,
        rotMat[3] * wx + rotMat[4] * wy + rotMat[5] * wz,
        rotMat[6] * wx + rotMat[7] * wy + rotMat[8] * wz
      ];
    }
  
    let curShiftX = 0, curShiftY = 0.036;
  
    function raycastFurSphere(ndcX: any, ndcY?: any) {
      const qx = (ndcX - curShiftX) / projX;
      const qy = (ndcY - curShiftY) / projY;
      const a = qx * qx + qy * qy + 1.0;
      const b = -3.4;
      const R_DIRECT = 1.00;
      const cDirect = 3.4 * 3.4 - R_DIRECT * R_DIRECT;
      const disc = b * b - a * cDirect;
  
      if (disc >= 0) {
        const s = (-b - Math.sqrt(disc)) / a;
        const wx = qx * s;
        const wy = qy * s;
        const wz = 3.4 - s;
        const wl = Math.hypot(wx, wy, wz) || 1;
        return { hit: true, graze: 1.0, wn: [wx / wl, wy / wl, wz / wl] };
      }
  
      // Soft outer silhouette graze / air-wake out to R = 1.20
      const sClosest = -b / a;
      const cx = qx * sClosest;
      const cy = qy * sClosest;
      const cz = 3.4 - sClosest;
      const minDist = Math.hypot(cx, cy, cz);
      if (minDist < 1.20) {
        const grazeWeight = 1.0 - (minDist - R_DIRECT) / (1.20 - R_DIRECT);
        return {
          hit: true,
          graze: Math.max(0, Math.min(1, grazeWeight)) * 0.85,
          wn: [cx / minDist, cy / minDist, cz / minDist]
        };
      }
      return { hit: false, graze: 0, wn: [0, 0, 1] };
    }
  
    // Live zero-latency fingertip state (in object space)
    let liveObjX = 0, liveObjY = 0, liveObjZ = 1;
    let liveTouchStrength = 0, targetLiveTouch = 0;
    let liveStrokeX = 0, liveStrokeY = 0, liveStrokeZ = 0;
  
    // 18 Spring-Oscillating Trail Nodes (applied immediately on stroke, then bounce back elastically!)
    const touchNodes = Array.from({ length: NUM_TOUCH_NODES }, () => ({
      ox: 0, oy: 0, oz: 1,
      dx: 0, dy: 0, dz: 0,
      vx: 0, vy: 0, vz: 0,
      mx: 0, my: 0, mz: 0,
      press: 0, pressVel: 0,
      weight: 0
    }));
    let activeNodeIdx = 0;
  
    const nodePosUniform = new Float32Array(NUM_TOUCH_NODES * 4);
    const nodeCombUniform = new Float32Array(NUM_TOUCH_NODES * 4);
  
    let rippleOx = 0, rippleOy = 0, rippleOz = 1, rippleAge = -1.0;
  
    function stampTrailNode(objN: any, strokeObjX: any, strokeObjY: any, strokeObjZ: any, pressStrength?: any) {
      let cur = touchNodes[activeNodeIdx];
      const dotCur = cur.ox * objN[0] + cur.oy * objN[1] + cur.oz * objN[2];
  
      if (cur.weight < 0.02 || dotCur < 0.9935) {
        activeNodeIdx = (activeNodeIdx + 1) % NUM_TOUCH_NODES;
        cur = touchNodes[activeNodeIdx];
        cur.ox = objN[0];
        cur.oy = objN[1];
        cur.oz = objN[2];
        cur.vx = 0; cur.vy = 0; cur.vz = 0;
        cur.pressVel = 0;
      } else {
        cur.ox = objN[0];
        cur.oy = objN[1];
        cur.oz = objN[2];
      }
  
      const sDot = strokeObjX * cur.ox + strokeObjY * cur.oy + strokeObjZ * cur.oz;
      let tx = strokeObjX - cur.ox * sDot;
      let ty = strokeObjY - cur.oy * sDot;
      let tz = strokeObjZ - cur.oz * sDot;
      const tMag = Math.hypot(tx, ty, tz);
      const maxComb = 0.34;
      if (tMag > maxComb) {
        const sc = maxComb / tMag;
        tx *= sc; ty *= sc; tz *= sc;
      }
  
      // Immediate full-strength elastic displacement so even a fast 1-frame flick bends fur 100%!
      cur.dx = tx;
      cur.dy = ty;
      cur.dz = tz;
      cur.press = Math.min(1.0, pressStrength);
      cur.weight = 1.0;
  
      // Soft velvet nap trail memory
      cur.mx = tx * 0.55;
      cur.my = ty * 0.55;
      cur.mz = tz * 0.55;
    }
  
    let isDragging = false;
    let pointerInside = false;
    let lastX = 0, lastY = 0;
    let lastMoveTime = performance.now();
    let totalDragPx = 0;
  
    // Target rotational velocity + smoothed rotational state (never prematurely zeroed!)
    let rotVelX = 0.0016, rotVelY = 0.0;
    let frameRotAccumX = 0, frameRotAccumY = 0;
  
    // Dual-phase rotational whip springs (world space)
    let midWhipX = 0, midWhipY = 0, midWhipZ = 0;
    let midWhipVx = 0, midWhipVy = 0, midWhipVz = 0;
    let tipWhipX = 0, tipWhipY = 0, tipWhipZ = 0;
    let tipWhipVx = 0, tipWhipVy = 0, tipWhipVz = 0;
  
    let squish = 0, squishVel = 0;
    let bodyShiftVx = 0, bodyShiftVy = 0;
    let prevShiftX = 0, prevShiftY = 0.036;
  
    let targetHoverX = 0, targetHoverY = 0;
    let hoverX = 0, hoverY = 0;
  
    function pointerToNdc(e?: any) {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      return { nx, ny, rect };
    }
  
    canvas.addEventListener('pointerdown', (e: any) => {
      isDragging = true;
      pointerInside = true;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTime = performance.now();
      totalDragPx = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  
      const { nx, ny } = pointerToNdc(e);
      targetHoverX = nx;
      targetHoverY = ny;
  
      const hit = raycastFurSphere(nx, ny);
      if (hit.hit) {
        const objN = worldToObj(hit.wn[0], hit.wn[1], hit.wn[2]);
        liveObjX = objN[0]; liveObjY = objN[1]; liveObjZ = objN[2];
        targetLiveTouch = 1.0 * hit.graze;
        liveTouchStrength = Math.max(liveTouchStrength, 0.85 * hit.graze);
  
        stampTrailNode(objN, 0, 0, 0, 0.95 * hit.graze);
        rippleOx = objN[0];
        rippleOy = objN[1];
        rippleOz = objN[2];
        rippleAge = 0.0;
        squishVel += 2.1 * hit.graze;
      }
    });
  
    canvas.addEventListener('pointermove', (e: any) => {
      pointerInside = true;
      const nowMove = performance.now();
      const moveDt = Math.max(0.004, Math.min(0.08, (nowMove - lastMoveTime) * 0.001));
      lastMoveTime = nowMove;
  
      const { nx, ny, rect } = pointerToNdc(e);
      targetHoverX = nx;
      targetHoverY = ny;
  
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
  
      const minDim = Math.max(240, Math.min(rect.width, rect.height));
  
      // 1) Drag-to-rotate with clean frame-accumulated angular velocity for whip springs!
      if (isDragging) {
        totalDragPx += Math.hypot(dx, dy);
        const rotScale = 2.8 / minDim;
        const stepY = dx * rotScale;
        const stepX = dy * rotScale;
        rotVelX = stepY;
        rotVelY = stepX;
        frameRotAccumY += stepY;
        frameRotAccumX += stepX;
        rotateAroundWorldAxis(0, 1, 0, stepY);
        rotateAroundWorldAxis(1, 0, 0, stepX);
      }
  
      // 2) Screen-space pointer velocity converted directly into 3D fur combing & parting!
      //    (Using screen-space velocity guarantees dragging ALSO combs fur even while sphere rotates!)
      const hit = raycastFurSphere(nx, ny);
      if (hit.hit) {
        const objN = worldToObj(hit.wn[0], hit.wn[1], hit.wn[2]);
        liveObjX = objN[0];
        liveObjY = objN[1];
        liveObjZ = objN[2];
  
        const screenSpeedX = (dx / minDim) / moveDt; // screen-widths per second
        const screenSpeedY = (-dy / minDim) / moveDt;
        const worldStroke = worldToObj(screenSpeedX * 0.40, screenSpeedY * 0.40, 0);
  
        liveStrokeX = liveStrokeX * 0.30 + worldStroke[0] * 0.70;
        liveStrokeY = liveStrokeY * 0.30 + worldStroke[1] * 0.70;
        liveStrokeZ = liveStrokeZ * 0.30 + worldStroke[2] * 0.70;
  
        const sMag = Math.hypot(liveStrokeX, liveStrokeY, liveStrokeZ);
        if (sMag > 0.46) {
          const sc = 0.46 / sMag;
          liveStrokeX *= sc; liveStrokeY *= sc; liveStrokeZ *= sc;
        }
  
        const speedFactor = Math.min(1.0, sMag * 3.5);
        targetLiveTouch = (isDragging ? 1.0 : (0.65 + 0.35 * speedFactor)) * hit.graze;
  
        if (Math.hypot(dx, dy) > 0.4) {
          stampTrailNode(objN, liveStrokeX, liveStrokeY, liveStrokeZ, targetLiveTouch);
        }
      } else {
        targetLiveTouch = 0.0;
      }
    });
  
    function endPointer(e?: any) {
      if (isDragging) {
        isDragging = false;
        if (totalDragPx < 8) {
          squishVel -= 1.6;
        }
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      if (e.pointerType === 'touch') {
        targetLiveTouch = 0.0;
        targetHoverX = 0;
        targetHoverY = 0;
      }
    }
  
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', () => {
      pointerInside = false;
      targetLiveTouch = 0.0;
      if (!isDragging) {
        targetHoverX = 0;
        targetHoverY = 0;
      }
    });
  
    // ---------------------------------------------------------------------------
    // Uniform & Attribute Locations
    // ---------------------------------------------------------------------------
    const bgLoc = {
      aPos: gl.getAttribLocation(bgProg, 'aPos'),
      uHalfSpan: gl.getUniformLocation(bgProg, 'uHalfSpan'),
      uCenterShift: gl.getUniformLocation(bgProg, 'uCenterShift'),
      uBreath: gl.getUniformLocation(bgProg, 'uBreath'),
      uSquish: gl.getUniformLocation(bgProg, 'uSquish')
    };
  
    const coreLoc = {
      aNormal: gl.getAttribLocation(coreProg, 'aNormal'),
      uRot: gl.getUniformLocation(coreProg, 'uRot'),
      uProj: gl.getUniformLocation(coreProg, 'uProj'),
      uCenterShift: gl.getUniformLocation(coreProg, 'uCenterShift'),
      uHover: gl.getUniformLocation(coreProg, 'uHover')
    };
  
    const hairLoc = {
      aRootDir: gl.getAttribLocation(hairProg, 'aRootDir'),
      aCtrl1: gl.getAttribLocation(hairProg, 'aCtrl1'),
      aCtrl2: gl.getAttribLocation(hairProg, 'aCtrl2'),
      aHairMeta: gl.getAttribLocation(hairProg, 'aHairMeta'),
      aPatchAO: gl.getAttribLocation(hairProg, 'aPatchAO'),
      uRot: gl.getUniformLocation(hairProg, 'uRot'),
      uProj: gl.getUniformLocation(hairProg, 'uProj'),
      uCenterShift: gl.getUniformLocation(hairProg, 'uCenterShift'),
      uMidWhip: gl.getUniformLocation(hairProg, 'uMidWhip'),
      uTipWhip: gl.getUniformLocation(hairProg, 'uTipWhip'),
      uBodyShiftVel: gl.getUniformLocation(hairProg, 'uBodyShiftVel'),
      uHover: gl.getUniformLocation(hairProg, 'uHover'),
      uTime: gl.getUniformLocation(hairProg, 'uTime'),
      uBaseHalfWidth: gl.getUniformLocation(hairProg, 'uBaseHalfWidth'),
      uAlphaScale: gl.getUniformLocation(hairProg, 'uAlphaScale'),
      uLiveTouch: gl.getUniformLocation(hairProg, 'uLiveTouch'),
      uLiveStroke: gl.getUniformLocation(hairProg, 'uLiveStroke'),
      uNodePos: gl.getUniformLocation(hairProg, 'uNodePos[0]'),
      uNodeComb: gl.getUniformLocation(hairProg, 'uNodeComb[0]'),
      uRipple: gl.getUniformLocation(hairProg, 'uRipple')
    };
  
    function bindHairAttribs(vbo?: any) {
      const stride = FLOATS_PER_VERT * 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.enableVertexAttribArray(hairLoc.aRootDir);
      gl.vertexAttribPointer(hairLoc.aRootDir, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(hairLoc.aCtrl1);
      gl.vertexAttribPointer(hairLoc.aCtrl1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(hairLoc.aCtrl2);
      gl.vertexAttribPointer(hairLoc.aCtrl2, 3, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(hairLoc.aHairMeta);
      gl.vertexAttribPointer(hairLoc.aHairMeta, 4, gl.FLOAT, false, stride, 36);
      gl.enableVertexAttribArray(hairLoc.aPatchAO);
      gl.vertexAttribPointer(hairLoc.aPatchAO, 2, gl.FLOAT, false, stride, 52);
    }
  
    function disableHairAttribs() {
      gl.disableVertexAttribArray(hairLoc.aRootDir);
      gl.disableVertexAttribArray(hairLoc.aCtrl1);
      gl.disableVertexAttribArray(hairLoc.aCtrl2);
      gl.disableVertexAttribArray(hairLoc.aHairMeta);
      gl.disableVertexAttribArray(hairLoc.aPatchAO);
    }
  
    // ---------------------------------------------------------------------------
    // Main 60fps Fur Physics & Render Loop
    // ---------------------------------------------------------------------------
    let rafId = 0;
    const t0 = performance.now();
    let lastFrameTime = t0;
  
    function render(now?: any) {
      const dt = Math.min(0.033, Math.max(0.004, (now - lastFrameTime) * 0.001));
      lastFrameTime = now;
      const elapsed = (now - t0) * 0.001;
  
      hoverX += (targetHoverX - hoverX) * Math.min(1, dt * 8.5);
      hoverY += (targetHoverY - hoverY) * Math.min(1, dt * 8.5);
  
      // Smooth live touch contact & decay live stroke velocity when pointer pauses
      liveTouchStrength += (targetLiveTouch - liveTouchStrength) * Math.min(1, dt * 16.0);
      const strokeDecay = Math.pow(0.84, dt * 60);
      liveStrokeX *= strokeDecay;
      liveStrokeY *= strokeDecay;
      liveStrokeZ *= strokeDecay;
  
      // Plush tap squish spring
      const sqAcc = -85.0 * squish - 7.5 * squishVel;
      squishVel += sqAcc * dt;
      squish += squishVel * dt;
  
      // Compute exact world angular velocity from rotation applied this frame!
      let instWx = 0, instWy = 0;
      if (!isDragging) {
        const decay = Math.pow(0.95, dt * 60);
        rotVelX *= decay;
        rotVelY *= decay;
        const idleDrift = pointerInside ? 0.0002 : 0.0011;
        const stepY = rotVelX + idleDrift + hoverX * 0.0008;
        const stepX = rotVelY - hoverY * 0.0006;
        rotateAroundWorldAxis(0, 1, 0, stepY);
        rotateAroundWorldAxis(1, 0, 0, stepX);
        instWx = stepX / dt;
        instWy = stepY / dt;
      } else {
        instWx = frameRotAccumX / dt;
        instWy = frameRotAccumY / dt;
      }
      frameRotAccumX = 0;
      frameRotAccumY = 0;
  
      const maxW = 14.0;
      const wMag = Math.hypot(instWx, instWy);
      if (wMag > maxW) {
        instWx = (instWx / wMag) * maxW;
        instWy = (instWy / wMag) * maxW;
      }
  
      // Underdamped dual-phase rotational whip springs (bouncy plush follow-through!)
      const targetMidX = instWx * 0.20;
      const targetMidY = instWy * 0.20;
      midWhipVx += (72.0 * (targetMidX - midWhipX) - 6.2 * midWhipVx) * dt;
      midWhipVy += (72.0 * (targetMidY - midWhipY) - 6.2 * midWhipVy) * dt;
      midWhipX += midWhipVx * dt;
      midWhipY += midWhipVy * dt;
  
      const targetTipX = instWx * 0.36;
      const targetTipY = instWy * 0.36;
      tipWhipVx += (32.0 * (targetTipX - tipWhipX) - 2.65 * tipWhipVx) * dt;
      tipWhipVy += (32.0 * (targetTipY - tipWhipY) - 2.65 * tipWhipVy) * dt;
      tipWhipX += tipWhipVx * dt;
      tipWhipY += tipWhipVy * dt;
  
      if (rippleAge >= 0.0) {
        rippleAge += dt;
        if (rippleAge > 1.85) rippleAge = -1.0;
      }
  
      // Update all 18 elastic spring-bounce trail nodes
      const memDecay = Math.exp(-dt * 1.15);
      for (let k = 0; k < NUM_TOUCH_NODES; k++) {
        const n = touchNodes[k];
        if (n.weight > 0.001) {
          // Underdamped elastic bounce-back (3-4 soft plush oscillations!)
          const kSpring = 36.0;
          const cDamp = 2.8;
          n.vx += (-kSpring * n.dx - cDamp * n.vx) * dt;
          n.vy += (-kSpring * n.dy - cDamp * n.vy) * dt;
          n.vz += (-kSpring * n.dz - cDamp * n.vz) * dt;
          n.dx += n.vx * dt;
          n.dy += n.vy * dt;
          n.dz += n.vz * dt;
  
          n.pressVel += (-42.0 * n.press - 3.6 * n.pressVel) * dt;
          n.press += n.pressVel * dt;
  
          n.mx *= memDecay;
          n.my *= memDecay;
          n.mz *= memDecay;
  
          const combX = n.dx * 0.78 + n.mx * 0.65;
          const combY = n.dy * 0.78 + n.my * 0.65;
          const combZ = n.dz * 0.78 + n.mz * 0.65;
          const energy = Math.hypot(combX, combY, combZ) + Math.abs(n.press) * 0.3 + Math.hypot(n.vx, n.vy, n.vz) * 0.05;
          n.weight = energy > 0.0015 ? 1.0 : 0.0;
  
          const o = k * 4;
          nodePosUniform[o]     = n.ox;
          nodePosUniform[o + 1] = n.oy;
          nodePosUniform[o + 2] = n.oz;
          nodePosUniform[o + 3] = Math.max(-0.22, n.press);
  
          nodeCombUniform[o]     = combX;
          nodeCombUniform[o + 1] = combY;
          nodeCombUniform[o + 2] = combZ;
          nodeCombUniform[o + 3] = n.weight;
        } else {
          nodeCombUniform[k * 4 + 3] = 0.0;
        }
      }
  
      const breath = Math.sin(elapsed * 1.25) * 0.011;
      curShiftX = hoverX * 0.026;
      curShiftY = hoverY * 0.022 + breath + 0.036 - squish * 0.018;
  
      const rawShiftVx = (curShiftX - prevShiftX) / dt;
      const rawShiftVy = (curShiftY - prevShiftY) / dt;
      prevShiftX = curShiftX;
      prevShiftY = curShiftY;
      bodyShiftVx += (-rawShiftVx * 0.08 - bodyShiftVx) * Math.min(1, dt * 9.0);
      bodyShiftVy += (-rawShiftVy * 0.08 - bodyShiftVy) * Math.min(1, dt * 9.0);
  
      const curProjX = projX * (1.0 + squish * 0.028);
      const curProjY = projY * (1.0 - squish * 0.028);
  
      gl.clearDepth(1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  
      // 1) Backdrop + diffused floor shadow
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(bgLoc.aPos);
      gl.vertexAttribPointer(bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(bgLoc.uHalfSpan, halfSpanX, halfSpanY);
      gl.uniform2f(bgLoc.uCenterShift, curShiftX, curShiftY);
      gl.uniform1f(bgLoc.uBreath, breath);
      gl.uniform1f(bgLoc.uSquish, Math.max(0, squish));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(bgLoc.aPos);
  
      // 2) Velvet undercoat core sphere
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.useProgram(coreProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, coreMesh.vbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, coreMesh.ibo);
      gl.enableVertexAttribArray(coreLoc.aNormal);
      gl.vertexAttribPointer(coreLoc.aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix3fv(coreLoc.uRot, false, rotMat);
      gl.uniform2f(coreLoc.uProj, curProjX, curProjY);
      gl.uniform2f(coreLoc.uCenterShift, curShiftX, curShiftY);
      gl.uniform2f(coreLoc.uHover, hoverX, hoverY);
      gl.drawElements(gl.TRIANGLES, coreMesh.count, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(coreLoc.aNormal);
  
      // 3) Deep plush main coat (54,000 real 3D interactive strands)
      gl.useProgram(hairProg);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sharedHairIBO);
      gl.uniformMatrix3fv(hairLoc.uRot, false, rotMat);
      gl.uniform2f(hairLoc.uProj, curProjX, curProjY);
      gl.uniform2f(hairLoc.uCenterShift, curShiftX, curShiftY);
      gl.uniform3f(hairLoc.uMidWhip, midWhipX, midWhipY, midWhipZ);
      gl.uniform3f(hairLoc.uTipWhip, tipWhipX, tipWhipY, tipWhipZ);
      gl.uniform3f(hairLoc.uBodyShiftVel, bodyShiftVx, bodyShiftVy, 0.0);
      gl.uniform2f(hairLoc.uHover, hoverX, hoverY);
      gl.uniform1f(hairLoc.uTime, elapsed);
      gl.uniform4f(hairLoc.uLiveTouch, liveObjX, liveObjY, liveObjZ, liveTouchStrength);
      gl.uniform4f(hairLoc.uLiveStroke, liveStrokeX, liveStrokeY, liveStrokeZ, 1.0);
      gl.uniform4fv(hairLoc.uNodePos, nodePosUniform);
      gl.uniform4fv(hairLoc.uNodeComb, nodeCombUniform);
      gl.uniform4f(hairLoc.uRipple, rippleOx, rippleOy, rippleOz, rippleAge);
      const compactCard = minCssDim < 380;
      const activeCoatCount = compactCard ? 4 : coatBatches.length;
      const activeFuzzCount = compactCard ? 1 : fuzzBatches.length;
      const lodWidthBoost = compactCard ? 1.18 : 1.0;
  
      gl.uniform1f(hairLoc.uBaseHalfWidth, 0.0062 * lodWidthBoost);
      gl.uniform1f(hairLoc.uAlphaScale, 1.0);
  
      for (let i = 0; i < activeCoatCount; i++) {
        bindHairAttribs(coatBatches[i].vbo);
        gl.drawElements(gl.TRIANGLES, coatBatches[i].indexCount, gl.UNSIGNED_SHORT, 0);
      }
  
      // 4) Soft translucent outer guard fuzz (18,000 fine wispy halo hairs)
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(hairLoc.uBaseHalfWidth, 0.0048 * lodWidthBoost);
      gl.uniform1f(hairLoc.uAlphaScale, 0.46);
  
      for (let i = 0; i < activeFuzzCount; i++) {
        bindHairAttribs(fuzzBatches[i].vbo);
        gl.drawElements(gl.TRIANGLES, fuzzBatches[i].indexCount, gl.UNSIGNED_SHORT, 0);
      }
  
      disableHairAttribs();
      gl.depthMask(true);
      gl.disable(gl.BLEND);
  
      rafId = requestAnimationFrame(render);
    }
  
    rafId = requestAnimationFrame(render);
  
    window.__cleanupFluffySphere = () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(coreMesh.vbo);
      gl.deleteBuffer(coreMesh.ibo);
      gl.deleteBuffer(sharedHairIBO);
      for (let i = 0; i < coatBatches.length; i++) gl.deleteBuffer(coatBatches[i].vbo);
      for (let i = 0; i < fuzzBatches.length; i++) gl.deleteBuffer(fuzzBatches[i].vbo);
      gl.deleteProgram(bgProg);
      gl.deleteProgram(coreProg);
      gl.deleteProgram(hairProg);
    };
  })();
}
/* eslint-enable */

export function Orb9({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Orb9Props) {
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

    initOrb9Runtime({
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
      className={className ? `fv-orbs-orb-9 ${className}` : 'fv-orbs-orb-9'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <div className="fluffy-sphere-container" id="sphereRoot">
            <canvas className="fluffy-sphere-canvas" id="furCanvas"></canvas>
          </div>
    </div>
  );
}

export default Orb9;
