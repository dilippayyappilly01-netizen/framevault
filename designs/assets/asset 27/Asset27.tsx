'use client';

/**
 * Asset 27 — Interactive 3D Monochrome Dotted Wireframe Globe
 * Converted from FrameVault HTML component to TypeScript + React (.tsx)
 */
import React, { useEffect, useRef } from 'react';

export interface Asset27Props {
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
.fv-assets-asset-27 {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fv-assets-asset-27 *, .fv-assets-asset-27 *::before, .fv-assets-asset-27 *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  .fv-assets-asset-27 {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #000000;
    user-select: none;
    -webkit-font-smoothing: antialiased;
  }

  .fv-assets-asset-27 canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
  }

  .fv-assets-asset-27 canvas:active {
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
function initAsset27Runtime(__fvRuntime: ScopedRuntimeContext): void {
  const { document, window, requestAnimationFrame, cancelAnimationFrame } = __fvRuntime as any;
  (() => {
    const canvas = document.getElementById('globeCanvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
  
    // ---------------------------------------------------------------------------
    // High-Detail Cartographic Coastline Polygons + Inland Sea Cutouts
    // ---------------------------------------------------------------------------
    const LAND_POLYGONS = [
      // North America & Central America (high-detail peninsulas: Alaska, Baja, Florida, Yucatan, Hudson Bay, Labrador)
      [
        [-168.1,65.6],[-166.2,68.3],[-161.5,70.3],[-156.6,71.3],[-151.0,70.4],[-144.0,70.1],
        [-136.5,69.0],[-131.0,70.2],[-126.0,70.0],[-120.5,69.4],[-115.0,68.8],[-108.5,68.6],
        [-102.0,68.2],[-96.0,68.5],[-93.0,69.5],[-89.5,69.2],[-85.5,68.0],[-82.5,66.8],
        [-83.5,64.2],[-88.5,63.5],[-91.0,62.5],[-94.2,60.8],[-94.6,58.8],[-92.5,57.2],
        [-89.0,56.8],[-86.0,55.5],[-82.5,55.0],[-80.5,51.5],[-79.0,51.8],[-78.8,54.8],
        [-77.5,57.8],[-78.0,60.8],[-75.5,62.2],[-72.0,61.5],[-69.5,59.2],[-67.5,58.8],
        [-64.5,60.3],[-61.5,57.5],[-59.0,55.2],[-56.0,52.5],[-58.2,51.2],[-62.5,50.2],
        [-66.0,50.0],[-68.8,48.8],[-65.5,48.2],[-64.5,46.8],[-61.0,45.8],[-63.5,44.6],
        [-66.0,43.8],[-67.0,45.0],[-69.8,43.8],[-70.8,42.2],[-70.0,41.8],[-71.8,41.2],
        [-74.0,40.5],[-74.8,39.0],[-75.6,37.2],[-75.5,35.2],[-77.8,34.0],[-79.8,32.6],
        [-81.4,30.8],[-80.4,27.2],[-80.1,25.2],[-81.2,25.2],[-81.8,26.5],[-82.8,28.8],
        [-84.2,30.0],[-86.8,30.4],[-89.2,29.2],[-91.5,29.5],[-94.5,29.5],[-97.2,27.8],
        [-97.5,25.5],[-97.8,22.2],[-96.2,19.2],[-94.2,18.2],[-91.5,18.8],[-90.5,21.2],
        [-87.1,21.5],[-87.6,18.5],[-88.3,17.2],[-88.2,15.8],[-85.8,16.0],[-83.2,15.0],
        [-83.6,11.5],[-83.0,9.8],[-80.5,9.0],[-79.0,9.2],[-77.5,8.2],[-78.2,7.5],
        [-80.5,7.5],[-82.8,8.2],[-84.8,9.8],[-85.8,11.0],[-87.8,13.2],[-90.8,13.9],
        [-93.2,15.2],[-95.2,16.2],[-98.5,16.5],[-102.5,18.0],[-105.6,20.4],[-106.0,22.8],
        [-109.2,25.5],[-111.5,28.2],[-113.2,30.8],[-114.7,31.8],[-114.2,29.8],[-112.5,26.8],
        [-109.9,22.9],[-111.5,24.2],[-114.2,27.5],[-115.8,30.2],[-117.2,32.6],[-120.5,34.5],
        [-122.0,36.8],[-122.5,37.8],[-123.8,39.5],[-124.2,41.8],[-124.1,44.8],[-124.6,48.3],
        [-123.0,49.2],[-125.5,50.8],[-128.5,52.8],[-130.8,54.6],[-134.5,57.2],[-137.8,58.8],
        [-141.5,60.0],[-146.5,60.8],[-150.5,59.8],[-151.5,60.8],[-154.0,58.8],[-158.5,56.5],
        [-162.5,55.0],[-164.8,54.5],[-161.5,56.2],[-158.0,58.6],[-161.8,59.2],[-165.5,61.2],
        [-165.8,63.2],[-162.0,64.5],[-166.2,65.0]
      ],
      // Newfoundland, Vancouver Island, Queen Charlotte
      [[-59.4,47.8],[-57.5,50.2],[-55.5,51.5],[-53.0,47.5],[-55.8,46.8]],
      [[-128.4,50.7],[-125.5,50.0],[-123.5,48.4],[-126.0,49.2]],
      // Canadian Arctic Archipelago (Baffin, Victoria, Ellesmere, Devon, Banks)
      [[-85.0,73.2],[-78.0,73.5],[-72.0,71.2],[-66.5,69.0],[-62.0,66.2],[-65.0,63.5],[-69.0,62.5],[-74.0,64.2],[-78.0,67.5],[-81.5,70.0]],
      [[-118.5,73.2],[-108.0,73.0],[-102.0,70.2],[-105.0,68.8],[-114.5,69.0],[-117.5,71.0]],
      [[-125.0,74.2],[-118.0,74.2],[-119.5,72.0],[-124.5,72.2]],
      [[-96.0,77.0],[-89.0,78.0],[-78.0,82.5],[-64.0,82.0],[-72.0,78.5],[-78.0,76.0],[-88.0,75.0]],
      [[-95.0,75.5],[-82.0,75.5],[-80.0,74.2],[-92.0,74.2]],
      // Greenland
      [
        [-43.8,59.9],[-48.2,61.2],[-51.8,64.2],[-53.5,67.5],[-55.5,70.2],[-56.5,73.5],
        [-60.5,75.8],[-68.5,76.5],[-72.5,78.2],[-65.0,80.8],[-54.0,82.4],[-40.0,83.4],
        [-26.0,83.0],[-16.5,81.5],[-18.0,78.2],[-19.5,74.5],[-22.0,70.5],[-26.0,68.5],
        [-32.5,68.0],[-37.5,65.8],[-41.2,63.2]
      ],
      // Caribbean (Cuba, Hispaniola, Jamaica, Puerto Rico, Bahamas)
      [[-84.9,21.8],[-82.5,23.1],[-79.5,22.8],[-76.0,21.0],[-74.1,20.2],[-77.5,19.9],[-80.5,21.5],[-83.5,22.1]],
      [[-74.4,18.5],[-72.8,19.9],[-69.8,19.7],[-68.4,18.5],[-71.5,17.8]],
      [[-78.4,18.3],[-76.2,18.0],[-77.5,17.8]],
      [[-67.3,18.5],[-65.6,18.4],[-66.5,17.9]],
      // Hawaii Archipelago
      [[-156.0,20.1],[-154.8,19.5],[-155.7,19.0],[-156.1,19.7]],
      [[-156.7,20.9],[-156.0,20.6],[-156.5,20.6]],
      [[-158.3,21.6],[-157.7,21.3],[-158.1,21.3]],
      [[-159.8,22.2],[-159.3,21.9],[-159.7,21.9]],
      // South America
      [
        [-77.8,8.2],[-76.8,8.5],[-75.5,10.5],[-74.0,11.2],[-71.6,12.2],[-70.2,11.5],
        [-68.0,10.6],[-64.0,10.6],[-61.0,9.8],[-58.2,7.2],[-54.5,5.8],[-51.5,4.2],
        [-49.8,1.5],[-48.0,-0.8],[-44.2,-2.4],[-40.5,-2.9],[-37.2,-4.8],[-35.0,-5.8],
        [-34.8,-8.0],[-36.8,-10.8],[-38.5,-13.0],[-39.0,-16.5],[-39.8,-19.8],[-41.0,-22.2],
        [-44.2,-23.2],[-47.8,-25.0],[-48.8,-28.2],[-51.2,-31.5],[-53.5,-33.8],[-55.8,-34.9],
        [-58.2,-36.2],[-57.5,-38.2],[-61.5,-39.0],[-63.2,-41.0],[-65.0,-42.8],[-65.8,-45.2],
        [-67.5,-46.5],[-66.0,-48.0],[-68.8,-50.5],[-68.5,-52.5],[-66.5,-54.8],[-68.5,-55.5],
        [-71.5,-54.5],[-74.2,-52.5],[-75.2,-48.5],[-74.0,-45.0],[-73.8,-41.8],[-73.2,-37.5],
        [-71.6,-33.0],[-71.5,-29.0],[-70.6,-24.0],[-70.2,-18.5],[-73.5,-16.2],[-76.2,-13.8],
        [-78.2,-10.2],[-81.2,-5.0],[-80.2,-2.5],[-80.8,-0.5],[-79.8,1.2],[-78.0,2.8],[-77.4,5.5]
      ],
      // Iceland
      [[-24.2,65.8],[-21.5,66.4],[-16.0,66.4],[-13.6,65.0],[-15.5,64.0],[-19.5,63.4],[-22.8,63.9],[-23.8,64.8]],
      // Great Britain & Ireland
      [[-5.6,50.1],[-4.5,51.2],[-3.2,51.5],[-4.8,52.0],[-4.2,53.3],[-3.1,54.2],[-4.8,55.0],[-5.6,56.8],[-5.0,58.6],[-3.1,58.6],[-1.8,57.6],[-2.8,56.0],[-1.4,55.0],[-0.1,53.8],[1.7,52.6],[1.4,51.3],[0.2,50.8],[-2.5,50.6]],
      [[-10.2,51.8],[-9.8,53.8],[-8.2,55.2],[-6.0,55.1],[-5.5,54.3],[-6.2,52.2],[-8.5,51.7]],
      // Continental Europe + Scandinavia + Iberia + Italy + Greece
      [
        [-9.3,38.8],[-8.9,41.8],[-9.2,43.2],[-6.0,43.6],[-1.8,43.4],[-1.5,45.5],[-2.8,47.5],
        [-4.7,48.4],[-1.8,48.8],[-1.2,49.6],[1.6,50.9],[3.8,51.8],[5.2,53.2],[7.5,53.8],
        [8.5,55.5],[8.2,57.1],[10.5,57.7],[10.4,55.5],[9.8,54.5],[12.0,54.2],[14.2,54.0],
        [16.8,54.6],[18.8,54.5],[20.5,55.2],[21.2,56.8],[22.5,57.8],[24.2,57.0],[24.5,59.4],
        [28.2,59.9],[29.8,60.2],[27.5,60.6],[23.5,60.2],[21.4,61.5],[21.5,63.5],[24.8,65.8],
        [22.2,65.8],[20.5,63.8],[18.2,62.5],[17.5,60.5],[18.8,59.2],[16.5,56.8],[14.2,55.5],
        [12.8,55.6],[12.0,57.5],[11.0,59.0],[8.5,58.2],[5.8,58.8],[5.0,60.8],[6.5,62.8],
        [10.5,64.5],[13.5,67.2],[16.5,69.2],[20.5,70.2],[25.8,71.1],[29.5,70.5],[31.2,69.6],
        [33.5,69.2],[37.5,68.2],[40.5,66.8],[37.8,64.8],[40.2,64.6],[43.8,66.5],[44.5,68.2],
        [48.5,67.8],[54.5,68.5],[59.5,69.2],[60.2,66.0],[60.0,55.0],[52.0,51.0],[47.5,47.0],
        [47.2,45.5],[44.5,45.0],[39.5,47.0],[37.5,45.2],[34.5,45.5],[32.5,46.2],[30.5,46.2],
        [28.8,44.2],[27.8,42.2],[29.0,41.2],[26.2,40.5],[24.0,40.5],[23.0,39.0],[24.0,38.0],
        [22.5,36.6],[21.2,37.2],[20.0,39.5],[19.4,41.5],[18.2,42.8],[15.8,44.8],[13.6,45.6],
        [12.3,45.4],[12.6,44.0],[14.2,42.2],[16.1,41.8],[18.4,40.2],[17.0,40.4],[16.6,38.8],
        [15.6,38.1],[15.8,39.8],[13.8,41.0],[12.2,41.8],[10.3,43.8],[8.9,44.4],[7.5,43.8],
        [5.2,43.3],[3.2,42.8],[3.1,41.8],[0.8,40.8],[-0.4,39.4],[-0.8,37.6],[-2.5,36.8],
        [-5.4,36.0],[-6.5,36.8],[-8.9,37.0]
      ],
      // Corsica, Sardinia, Sicily, Crete, Cyprus, Svalbard, Novaya Zemlya
      [[9.4,43.0],[9.5,41.4],[8.6,41.6],[8.7,42.6]],
      [[9.6,41.2],[9.7,39.2],[8.4,39.0],[8.3,40.8]],
      [[15.6,38.2],[15.2,36.7],[12.5,37.8],[13.5,38.2]],
      [[23.6,35.5],[26.3,35.2],[25.0,34.9]],
      [[32.3,35.0],[34.5,35.6],[33.0,34.6]],
      [[11.0,79.5],[21.0,79.8],[24.0,77.8],[14.0,77.0]],
      [[52.0,71.0],[56.0,74.0],[68.0,76.8],[65.0,74.8],[55.0,70.8]],
      // Africa
      [
        [-5.8,35.8],[-2.0,35.2],[1.5,36.5],[5.5,36.9],[9.8,37.3],[11.0,35.0],[10.2,33.5],
        [13.2,32.8],[15.5,31.5],[19.8,30.5],[20.2,32.5],[23.5,32.2],[27.5,31.4],[31.5,31.5],
        [32.5,30.0],[33.8,27.8],[35.5,24.0],[37.2,21.0],[38.8,18.0],[41.5,15.0],[43.3,12.6],
        [45.0,10.5],[49.0,11.4],[51.4,11.9],[50.5,9.0],[48.0,5.2],[45.0,1.8],[41.5,-1.5],
        [40.0,-4.5],[39.5,-8.0],[40.5,-11.0],[40.6,-15.0],[37.0,-18.5],[34.8,-20.0],[35.5,-23.8],
        [32.8,-26.2],[31.0,-29.8],[28.0,-32.8],[25.5,-34.0],[22.0,-34.2],[19.8,-34.8],[18.4,-34.0],
        [17.9,-32.0],[16.5,-28.8],[15.0,-26.0],[14.4,-22.5],[12.0,-17.2],[12.2,-13.5],[13.5,-10.5],
        [12.2,-6.0],[9.5,-1.5],[9.4,1.5],[9.8,3.8],[8.5,4.6],[5.5,4.4],[3.0,6.4],[0.2,5.8],
        [-3.0,5.0],[-7.5,4.4],[-10.8,6.2],[-13.5,8.5],[-15.8,11.2],[-16.8,13.5],[-17.5,14.8],
        [-16.5,16.5],[-16.2,19.5],[-17.0,21.0],[-15.0,24.2],[-13.2,27.5],[-10.5,29.8],[-9.6,31.8],[-7.5,33.6]
      ],
      // Madagascar
      [[49.3,-12.0],[50.4,-15.5],[49.5,-19.0],[47.2,-25.0],[44.8,-25.4],[43.6,-23.0],[44.2,-19.5],[44.5,-16.2],[46.5,-15.0],[48.0,-13.2]],
      // Asia (Anatolia, Arabia, Persia, India, Indochina, China, Korea, Siberia, Kamchatka)
      [
        [26.2,40.0],[26.8,38.5],[27.4,37.0],[29.0,36.2],[32.5,36.1],[35.8,36.8],[36.2,35.8],
        [35.5,33.5],[34.5,31.4],[32.8,29.8],[34.5,28.0],[36.8,25.5],[39.0,22.0],[41.2,18.0],
        [43.4,12.8],[45.5,13.2],[49.0,14.6],[52.8,16.5],[55.5,17.2],[57.8,19.8],[59.8,22.5],
        [58.0,23.8],[56.3,26.2],[55.0,25.2],[52.0,24.1],[51.2,26.0],[50.0,27.0],[48.5,29.8],
        [49.8,30.0],[51.5,28.0],[54.5,26.6],[56.8,27.0],[60.5,25.2],[64.8,25.2],[67.2,24.8],
        [68.8,22.8],[70.2,20.8],[72.5,21.5],[72.8,19.0],[73.5,16.0],[74.8,12.8],[76.5,9.5],
        [77.6,8.1],[79.2,9.5],[80.2,13.0],[80.8,16.0],[83.2,17.8],[85.8,19.8],[87.5,21.6],
        [89.5,22.0],[91.8,22.2],[92.5,20.2],[94.2,18.0],[94.5,16.0],[96.5,16.5],[97.8,15.0],
        [98.4,11.5],[99.2,8.0],[100.5,5.2],[101.8,3.0],[103.8,1.4],[104.2,3.5],[103.2,6.0],
        [100.5,8.0],[99.5,11.5],[100.6,13.5],[102.5,12.5],[104.5,10.5],[105.2,8.6],[107.0,10.4],
        [109.2,12.8],[108.5,15.8],[106.8,17.8],[105.8,19.8],[107.2,21.5],[109.8,21.5],[109.8,20.2],
        [111.5,21.6],[114.2,22.4],[116.8,23.2],[118.8,24.8],[120.2,26.8],[121.8,28.8],[121.8,30.8],
        [120.5,32.8],[119.5,34.8],[120.8,36.2],[122.5,37.4],[120.5,37.8],[118.0,38.2],[118.2,39.5],
        [120.2,40.2],[121.8,39.0],[124.2,39.9],[125.5,38.8],[126.5,37.2],[126.2,34.8],[128.8,35.1],
        [129.4,36.8],[128.2,38.8],[129.8,41.5],[131.8,43.0],[135.2,44.2],[138.5,46.8],[140.5,50.5],
        [141.2,53.2],[138.5,54.2],[136.5,54.8],[138.8,57.2],[142.8,59.4],[147.8,59.4],[151.2,59.5],
        [154.5,61.2],[158.0,61.8],[160.2,59.5],[156.5,56.5],[155.8,53.0],[156.8,51.0],[158.8,52.8],
        [162.2,55.5],[163.2,58.5],[165.5,60.2],[170.5,60.5],[174.5,61.8],[179.5,62.8],[179.8,65.2],
        [172.0,64.5],[170.5,66.2],[179.0,68.8],[172.0,70.0],[162.0,69.6],[152.0,71.0],[142.0,72.4],
        [135.0,71.5],[129.0,72.2],[124.0,73.4],[114.0,73.6],[108.0,75.8],[104.5,77.6],[98.0,76.4],
        [90.0,75.2],[84.0,73.5],[78.0,72.8],[73.0,72.8],[70.0,72.8],[68.8,69.5],[66.5,68.5],
        [60.2,66.0],[60.0,55.0],[52.0,51.0],[47.5,47.0],[48.5,44.5],[49.8,40.4],[49.0,39.0],
        [51.2,36.8],[53.8,37.0],[53.8,40.2],[52.2,42.5],[50.5,44.5],[47.2,45.5],[44.5,45.0],
        [41.5,43.0],[41.5,41.2],[38.0,41.0],[35.2,42.0],[32.0,41.5],[29.0,41.2]
      ],
      // Hainan, Taiwan, Sri Lanka
      [[108.6,19.2],[110.9,20.0],[110.4,18.3],[108.8,18.3]],
      [[120.2,22.8],[121.0,24.8],[121.9,25.1],[121.5,23.2],[120.8,21.9]],
      [[79.8,9.6],[81.2,8.6],[81.8,6.8],[80.5,5.9],[79.8,7.5]],
      // Sakhalin
      [[142.2,54.2],[143.3,51.5],[143.5,46.5],[141.9,46.2],[142.0,50.8]],
      // Japanese Archipelago (Hokkaido, Honshu, Shikoku, Kyushu)
      [[140.0,41.5],[141.5,45.4],[144.5,44.0],[145.6,43.3],[143.2,42.0],[140.8,41.8]],
      [[140.8,41.2],[142.0,39.6],[140.9,37.0],[140.8,35.6],[139.6,35.1],[138.2,34.6],[136.8,34.4],[135.2,33.5],[132.5,34.0],[130.9,34.0],[131.5,34.6],[134.2,35.5],[136.8,37.2],[139.5,38.8],[140.2,40.8]],
      [[132.2,33.4],[134.6,34.2],[134.2,33.2],[132.8,32.8]],
      [[129.8,33.2],[131.2,33.6],[131.6,31.5],[130.6,31.0]],
      // Philippines (Luzon, Visayas, Mindanao, Palawan)
      [[120.4,18.4],[122.3,18.2],[122.4,15.5],[124.0,13.8],[123.8,12.6],[121.8,13.8],[120.2,14.6],[119.9,16.2]],
      [[122.0,11.6],[125.5,12.2],[125.6,10.5],[123.2,9.5]],
      [[123.2,8.5],[125.6,9.8],[126.5,7.2],[125.4,5.6],[124.0,6.2],[122.0,7.0]],
      [[117.2,8.5],[119.6,11.2],[119.2,10.2],[117.6,8.8]],
      // Indonesia & Maritime SE Asia (Sumatra, Java, Lesser Sunda, Borneo, Sulawesi, Halmahera, New Guinea)
      [[95.3,5.6],[97.8,4.8],[99.8,3.2],[102.5,0.8],[104.5,-1.5],[105.9,-5.8],[104.5,-5.9],[102.2,-3.8],[100.2,-1.2],[98.5,1.5],[96.2,3.8]],
      [[105.5,-6.5],[108.5,-6.4],[111.5,-6.8],[114.4,-7.8],[114.4,-8.6],[111.0,-8.2],[107.5,-7.6],[105.3,-6.8]],
      [[115.0,-8.4],[119.0,-8.5],[123.5,-8.4],[127.0,-8.4],[125.0,-9.2],[120.0,-9.6],[115.2,-8.8]],
      [[109.2,1.8],[111.5,2.8],[114.5,4.8],[117.0,6.9],[119.0,5.2],[117.8,3.0],[118.8,1.0],[116.8,-1.5],[116.2,-3.6],[114.5,-4.1],[111.8,-3.2],[110.0,-1.8],[109.0,0.2]],
      [[120.0,0.8],[124.8,1.5],[125.2,1.0],[121.2,0.3],[120.5,-1.2],[123.2,-1.5],[122.0,-2.2],[123.0,-4.5],[121.8,-5.2],[120.5,-3.2],[120.4,-5.5],[119.4,-5.2],[118.9,-2.5],[119.8,-0.5]],
      [[130.8,-1.0],[132.5,-0.5],[134.2,-1.8],[136.0,-2.2],[140.5,-2.6],[144.5,-3.8],[147.8,-6.5],[147.0,-7.5],[150.6,-10.2],[149.2,-10.5],[146.5,-8.5],[143.5,-8.2],[141.2,-9.1],[138.5,-8.2],[137.2,-5.2],[134.5,-4.0],[132.2,-2.8]],
      // Australia & Tasmania
      [
        [113.5,-24.5],[114.2,-21.8],[118.5,-20.0],[122.2,-18.0],[124.5,-16.2],[126.8,-13.8],
        [129.8,-14.8],[130.8,-12.2],[132.8,-11.2],[135.5,-12.0],[136.8,-12.5],[135.8,-15.0],
        [138.2,-16.8],[141.0,-17.5],[141.6,-15.0],[142.5,-10.8],[143.8,-12.8],[145.4,-15.5],
        [146.8,-19.2],[149.5,-21.8],[151.8,-24.5],[153.2,-27.2],[153.5,-29.8],[152.5,-32.5],
        [151.2,-34.2],[150.0,-37.5],[147.5,-38.2],[144.8,-38.4],[141.5,-38.4],[139.2,-35.8],
        [137.5,-35.0],[135.5,-34.8],[134.0,-32.8],[131.5,-31.5],[127.5,-32.2],[123.5,-33.9],
        [119.5,-34.2],[115.6,-34.4],[115.0,-33.5],[115.6,-31.5],[114.0,-27.5]
      ],
      [[144.7,-40.7],[148.3,-40.9],[148.0,-43.2],[146.0,-43.6],[145.2,-42.2]],
      // New Zealand (North & South Islands)
      [[172.7,-34.4],[174.8,-36.5],[175.8,-37.5],[178.5,-37.7],[177.8,-39.2],[175.4,-41.5],[174.0,-39.4],[174.6,-37.2],[173.2,-35.2]],
      [[172.7,-40.6],[174.2,-41.5],[172.8,-43.8],[170.5,-45.9],[168.0,-46.6],[166.5,-45.8],[168.2,-44.2],[171.2,-42.0]],
      // Antarctica
      [
        [-180,-76.5],[-165,-78.2],[-148,-76.2],[-132,-74.5],[-115,-74.0],[-100,-73.2],
        [-85,-73.2],[-74,-70.5],[-66,-66.5],[-58,-63.3],[-57,-65.5],[-61,-69.2],
        [-60,-74.5],[-42,-77.5],[-25,-75.5],[-10,-71.2],[5,-70.0],[22,-69.8],
        [38,-69.2],[52,-66.2],[68,-67.8],[85,-66.8],[102,-66.2],[118,-66.8],
        [135,-66.5],[150,-68.2],[165,-70.8],[171,-72.2],[166,-77.2],[180,-76.5],
        [180,-89.5],[-180,-89.5]
      ]
    ];
  
    // Inland seas / major lakes to punch out of landmass mask (Black Sea, Caspian, Great Lakes, etc.)
    const WATER_CUTOUTS = [
      // Black Sea
      [[27.8,42.2],[29.0,41.2],[32.0,41.4],[36.5,41.2],[39.8,43.5],[37.5,44.8],[34.0,44.5],[31.0,46.2],[29.6,45.2]],
      // Caspian Sea
      [[47.5,45.2],[50.5,44.8],[52.2,42.0],[53.8,39.8],[53.6,37.0],[51.0,36.8],[49.0,38.8],[49.8,40.4],[48.2,43.2]],
      // Lake Superior + Michigan + Huron
      [[-92.0,46.8],[-88.0,48.6],[-84.5,46.5],[-82.2,45.8],[-82.5,43.2],[-84.5,45.6],[-87.6,41.8],[-87.8,44.5],[-86.5,45.8],[-90.5,46.6]],
      // Lake Victoria
      [[31.6,-0.5],[34.0,-0.2],[33.8,-2.5],[31.8,-2.4]]
    ];
  
    // Rasterize high-precision 1080x540 (0.33 deg) land mask
    const MAP_W = 1080;
    const MAP_H = 540;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MAP_W;
    maskCanvas.height = MAP_H;
    const mctx = maskCanvas.getContext('2d');
    mctx.fillStyle = '#000';
    mctx.fillRect(0, 0, MAP_W, MAP_H);
  
    function tracePoly(poly?: any) {
      mctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const x = ((poly[i][0] + 180) / 360) * MAP_W;
        const y = ((90 - poly[i][1]) / 180) * MAP_H;
        if (i === 0) mctx.moveTo(x, y);
        else mctx.lineTo(x, y);
      }
      mctx.closePath();
    }
  
    mctx.fillStyle = '#fff';
    for (const poly of LAND_POLYGONS) {
      tracePoly(poly);
      mctx.fill();
    }
    mctx.fillStyle = '#000';
    for (const hole of WATER_CUTOUTS) {
      tracePoly(hole);
      mctx.fill();
    }
  
    const maskData = mctx.getImageData(0, 0, MAP_W, MAP_H).data;
    function isLand(lonDeg: any, latDeg?: any) {
      const x = Math.max(0, Math.min(MAP_W - 1, Math.floor(((lonDeg + 180) / 360) * MAP_W)));
      const y = Math.max(0, Math.min(MAP_H - 1, Math.floor(((90 - latDeg) / 180) * MAP_H)));
      return maskData[(y * MAP_W + x) * 4] > 128;
    }
  
    // ---------------------------------------------------------------------------
    // Fine-Grained Dense Spherical Matrix Dots (~0.98 deg spacing -> ~13,000+ dots!)
    // Matches the tight stippled continent texture in frames 00:00 -> 00:06!
    // ---------------------------------------------------------------------------
    const landDots: any[] = [];
    const latStep = 0.98;
    for (let lat = -87.5; lat <= 87.5; lat += latStep) {
      const cosLat = Math.cos((lat * Math.PI) / 180);
      const lonCount = Math.max(8, Math.round((360 / latStep) * cosLat));
      const lonStep = 360 / lonCount;
      for (let j = 0; j < lonCount; j++) {
        const lon = -180 + (j + 0.5) * lonStep;
        if (isLand(lon, lat)) {
          const phi = (lat * Math.PI) / 180;
          const lam = (lon * Math.PI) / 180;
          landDots.push(
            Math.cos(phi) * Math.sin(lam),
            Math.sin(phi),
            Math.cos(phi) * Math.cos(lam)
          );
        }
      }
    }
    const dotArray = new Float32Array(landDots);
  
    // Smooth coastline polylines (Chaikin corner-smoothed once so coastlines look organic, never jagged!)
    function smoothPolygon(poly?: any) {
      if (poly.length < 5) return poly;
      const out: any[] = [];
      const n = poly.length;
      for (let i = 0; i < n; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % n];
        // Avoid wrapping across anti-meridian for Antarctica
        if (Math.abs(b[0] - a[0]) > 90) {
          out.push(a);
          continue;
        }
        out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
        out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      return out;
    }
  
    const allOutlines = LAND_POLYGONS.concat(WATER_CUTOUTS).map((rawPoly: any) => {
      const poly = smoothPolygon(rawPoly);
      const pts: any[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        if (Math.abs(b[0] - a[0]) > 90) {
          const phi = (a[1] * Math.PI) / 180;
          const lam = (a[0] * Math.PI) / 180;
          pts.push([Math.cos(phi) * Math.sin(lam), Math.sin(phi), Math.cos(phi) * Math.cos(lam)]);
          continue;
        }
        const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.ceil(dist / 2.2));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          const lon = a[0] + (b[0] - a[0]) * t;
          const lat = a[1] + (b[1] - a[1]) * t;
          const phi = (lat * Math.PI) / 180;
          const lam = (lon * Math.PI) / 180;
          pts.push([
            Math.cos(phi) * Math.sin(lam),
            Math.sin(phi),
            Math.cos(phi) * Math.cos(lam)
          ]);
        }
      }
      return pts;
    });
  
    // Start facing East/South Asia & Indian Ocean like 00:00 of the reference video
    let yaw = -1.78;
    let pitch = 0.28;
    let velYaw = 0;
    let velPitch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
  
    canvas.addEventListener('pointerdown', (e: any) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = 0;
      velPitch = 0;
      canvas.setPointerCapture(e.pointerId);
    });
  
    canvas.addEventListener('pointermove', (e: any) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = dx * 0.006;
      velPitch = dy * 0.006;
      yaw += velYaw;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + velPitch));
    });
  
    function stopDrag() {
      dragging = false;
    }
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
  
    let width = 0;
    let height = 0;
    let dpr = 1;
  
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();
  
    function render() {
      if (!dragging) {
        yaw += 0.0034 + velYaw;
        pitch = Math.max(-1.45, Math.min(1.45, pitch + velPitch));
        velYaw *= 0.93;
        velPitch *= 0.93;
      }
  
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
  
      const cx = width * 0.5;
      const cy = height * 0.5;
      const R = Math.min(width, height) * 0.405;
  
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
  
      function project(x: any, y: any, z?: any) {
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        return [cx + x1 * R, cy - y2 * R, z2];
      }
  
      // 1. Crisp outer horizon circle
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
  
      // 2. Latitude & Longitude Graticule Lines (every 15 deg, front hemisphere)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
  
      for (let lat = -75; lat <= 75; lat += 15) {
        const phi = (lat * Math.PI) / 180;
        const cosPhi = Math.cos(phi);
        const sinPhi = Math.sin(phi);
        let drawing = false;
        for (let deg = 0; deg <= 360; deg += 2.5) {
          const lam = (deg * Math.PI) / 180;
          const p = project(cosPhi * Math.sin(lam), sinPhi, cosPhi * Math.cos(lam));
          if (p[2] >= 0) {
            if (!drawing) { ctx.moveTo(p[0], p[1]); drawing = true; }
            else ctx.lineTo(p[0], p[1]);
          } else {
            drawing = false;
          }
        }
      }
  
      for (let lon = 0; lon < 360; lon += 15) {
        const lam = (lon * Math.PI) / 180;
        const sinLam = Math.sin(lam);
        const cosLam = Math.cos(lam);
        let drawing = false;
        for (let lat = -90; lat <= 90; lat += 2.5) {
          const phi = (lat * Math.PI) / 180;
          const cosPhi = Math.cos(phi);
          const p = project(cosPhi * sinLam, Math.sin(phi), cosPhi * cosLam);
          if (p[2] >= 0) {
            if (!drawing) { ctx.moveTo(p[0], p[1]); drawing = true; }
            else ctx.lineTo(p[0], p[1]);
          } else {
            drawing = false;
          }
        }
      }
      ctx.stroke();
  
      // 3. Delicate organic coastline stroke (front hemisphere)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 0.72;
      ctx.beginPath();
      for (let c = 0; c < allOutlines.length; c++) {
        const poly = allOutlines[c];
        let drawing = false;
        for (let i = 0; i <= poly.length; i++) {
          const v = poly[i % poly.length];
          const p = project(v[0], v[1], v[2]);
          if (p[2] >= 0.005) {
            if (!drawing) { ctx.moveTo(p[0], p[1]); drawing = true; }
            else ctx.lineTo(p[0], p[1]);
          } else {
            drawing = false;
          }
        }
      }
      ctx.stroke();
  
      // 4. Tight, razor-sharp halftone stipple matrix dots across all landmasses
      const dotSize = Math.max(1.15, Math.min(1.65, R / 235));
      const halfDot = dotSize * 0.5;
      ctx.fillStyle = '#ffffff';
  
      for (let i = 0; i < dotArray.length; i += 3) {
        const x = dotArray[i];
        const y = dotArray[i + 1];
        const z = dotArray[i + 2];
  
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
  
        if (z2 <= 0.01) continue;
  
        const sx = cx + x1 * R;
        const sy = cy - y2 * R;
        ctx.globalAlpha = Math.min(1, 0.45 + z2 * 0.68);
        ctx.fillRect(sx - halfDot, sy - halfDot, dotSize, dotSize);
      }
      ctx.globalAlpha = 1;
  
      requestAnimationFrame(render);
    }
  
    requestAnimationFrame(render);
  })();
}
/* eslint-enable */

export function Asset27({ className, style, width = '100%', height = '100%', blendMode = "normal", transparentBackground = false, edgeFeather = 0 }: Asset27Props) {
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

    initAsset27Runtime({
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
      className={className ? `fv-assets-asset-27 ${className}` : 'fv-assets-asset-27'}
      style={{ width, height, ...blendStyle, ...style }}
    >
      <style dangerouslySetInnerHTML={{ __html: SCOPED_STYLES }} />
        <canvas id="globeCanvas"></canvas>
    </div>
  );
}

export default Asset27;
