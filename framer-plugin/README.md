# FrameVault Framer Plugin

Insert all **243+ animated WebGL shaders, 3D orbs, cubes, carousels, and interactive buttons** directly onto your Framer canvas — AND auto-generate direct `Cmd+V` / `Ctrl+V` Framer Canvas Copy-Paste URLs (`https://framer.com/m/...js`) for the FrameVault web app.

## Two Modes in One Plugin

### 1. Customer Workflow — 1-Click Insert onto Framer Canvas
1. Sign in with your FrameVault All-Access license key (`OK-PRO-...`).
2. Browse & live-preview all 243+ 60fps components right inside Framer.
3. Click **Insert to Canvas** — creates or reuses the typed Framer Code Component (with **14 live Framer right-sidebar controls**: Play/Pause, Speed, Direction, Transparent BG, Background Color, Hue Shift, Saturation, Brightness, Scale, Glow, Blend Mode, Edge Feather, Corner Radius, Images URL) and drops it straight onto your active Framer canvas.

### 2. Owner Master Sync — Enable Zero-Plugin `Cmd+V` / `Ctrl+V` Canvas Paste on `framevault.cloud`
Framer's canvas paste handler requires components to have an ES module URL hosted on `https://framer.com/m/...js`. Instead of creating 243 code files manually in Framer:
1. Create one blank Framer project (e.g. **"FrameVault Master Library"**).
2. Run this plugin locally:
   ```bash
   cd framer-plugin
   npm install
   npm run dev
   ```
3. In Framer Desktop or Web, enable **Developer Tools**, then choose **Plugins → Open Development Plugin...** and enter `https://localhost:5173`.
4. Sign in using your `OWNER_LICENSE_KEY` (and set Server URL to `http://localhost:3000` or `https://framevault.cloud`).
5. Click **Sync Missing (243)** in the blue **Owner Canvas URL Sync** banner at the top.
   - The plugin automatically compiles all 243 Code Components inside Framer, extracts every `https://framer.com/m/...js` `insertURL`, and saves them directly to your FrameVault database (SQLite + Turso + `backend/framer-modules.json`).
   - Once synced, clicking **Framer** on any component card on `framevault.cloud` copies its `https://framer.com/m/...js` URL so **any user can press `Cmd+V` / `Ctrl+V` directly onto any Framer canvas** with zero plugins!

## Publishing to Framer Marketplace
```bash
cd framer-plugin
npm run build
npm run pack
```
Upload the generated `plugin.zip` in the Framer Creator Dashboard.
