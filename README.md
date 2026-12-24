# Previs Bot — 3D Storyboard & Camera Studio

A React + Vite + Three.js 3D previsualization studio ready for deployment on **Cloudflare Pages**.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Deploy to Cloudflare Pages

1. Push this repository to GitHub/GitLab.
2. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Deploy! (`public/_redirects` and `public/_headers` are preconfigured for SPA routing and immutable asset caching.)

Or deploy directly via Wrangler CLI:

```bash
npm run build
npx wrangler pages deploy dist
```

## Project Structure

- `src/engine/` — Decoupled Three.js engine (`PrevisEngine.js`), bot builder, visor canvas texture generator, stationary camera rig builder, prop builder, and shared constants.
- `src/components/` — Modular React UI (`TopBar`, `LeftDock`, `RightDock`, `BotInspector`, `LimbPickerSvg`, `CamInspector`, `PropInspector`, `BottomBar`, `ViewportOverlays`, `GalleryModal`, `LightboxModal`, `ToastContainer`).
- `src/styles/app.css` — Full studio glassmorphic UI theme.
- `public/_redirects` & `public/_headers` — Cloudflare Pages routing and caching config.

## Key Highlights

- **Minecraft Creative-Mode Camera Man (`Walk FPS`)**:
  - Click **Walk FPS** (or double-click the canvas) to enter first-person pointer lock; press **`Esc`** anytime to unlock your mouse and click UI buttons freely.
  - **`WASD`** horizontal movement relative to view direction, **`Space`** fly up, **`Shift`** fly down, **`Alt`** sprint boost, **Mouse Wheel** adjust flight speed dynamically (`1.0` – `28.0`), and Right-Mouse-Drag + WASD fallback if pointer lock is restricted.
- **Stationary Camera System**:
  - Press **`Ctrl + G`** (or **`Ctrl + Enter`**, or click **+ Drop Cam**) at any angle to spawn a stationary cinema camera right at your current POV and keep walking to scout more shots.
  - Each stationary camera appears as a 3D cinema camera rig with a live FOV frustum pyramid in the scene (automatically hidden from its own POV and from all screenshots).
  - Switch between Camera Man and stationary cameras in the **Cameras** tab or via number keys **`1`–`9`**.
  - Adjust position, pan/tilt/dutch roll, focal length/FOV (with `18mm`/`24mm`/`35mm`/`50mm`/`85mm` presets), **Pilot in FPS**, **Match Cam Man**, or **Aim at Nearest Bot**.
- **Multiple Customizable Bot Buddies**:
  - Summon as many bots as you want, **name** them, toggle visibility, duplicate, or delete.
  - Customize **Primary/Joint/Glow colors** (swatches + color pickers), **finish** (Matte/Satin/Glossy/Metallic), **head shape** (Round/Boxy/Dome/Sleek), **glowing visor expression** (Happy, Neutral, Surprised, Angry, Wink, Sleepy, Love, Sunglasses), and **accessories** (Antenna, Headphones, Top Hat, Cap, Crown, Cat Ears).
  - **Easy Limb Control**: Interactive clickable silhouette diagram, direct clicking of limbs in 3D, per-joint `X`/`Y`/`Z` sliders with a toggle to view all joints, 3D gizmos (`T` Move, `R` Turn, `J` Rotate Limb), quick poses (`Idle`, `T-Pose`, `Wave`, `Walk`, `Run`, `Sit`, `Point`, `Cheer`, `Hero`, `Think`), **Mirror R → L**, and **Snap to Floor**.
- **Clean Screenshots & Takes Gallery**:
  - Click **Snap Shot** (or press **`F`**, or click the shutter icon on any stationary camera) to capture the WebGL canvas cleanly **without the HUD, crosshair, guides, selection ring, gizmos, or camera rigs**.
  - Review shots in the **Takes** gallery, preview full-size, **Download PNG** individually, **Download All**, or enable optional **Auto-download**.
- **Project Save & Load + Stage Environment**:
  - Export/import full scenes as `.json` (all bots, poses, customizations, props, cameras, Camera Man POV, lighting mood, and guides).
  - 4 lighting moods (**Studio**, **Daylight**, **Golden Hr**, **Dark Stage**), floor grid toggles, aspect-ratio frame guides (`16:9`, `2.39:1`, `4:3`, `1:1`, `9:16`), Rule of Thirds overlay, and spawnable stage props (Blocks, Pillars, Tables, Chairs, Stairs, Walls).
