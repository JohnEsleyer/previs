import React from 'react';

export default function TopBar({
  isPointerLocked,
  isCamMan,
  shotCount,
  onWalkFPS,
  onDropCam,
  onSnapShot,
  onOpenGallery,
  onSave,
  onTriggerLoad,
  onToggleHUD,
}) {
  const fpsLabel = isPointerLocked ? 'Esc to Unlock' : isCamMan ? 'Walk FPS' : 'Pilot Cam';

  return (
    <div id="topbar" className="glass ui-chrome">
      <div className="brand">
        <div className="brand-dot" />
        <span>PREVIS BOT</span>
      </div>

      <button
        id="btn-fps"
        className="btn-cyan"
        title="Walk & fly in first-person (Esc to unlock mouse)"
        onClick={onWalkFPS}
      >
        <span>{fpsLabel}</span>
        <kbd>Click</kbd>
      </button>

      <button
        id="btn-drop-cam"
        className="btn-outline"
        title="Create a stationary camera at your current POV (Ctrl+G or Ctrl+Enter)"
        onClick={onDropCam}
      >
        <span>+ Drop Cam</span>
        <kbd>Ctrl+G</kbd>
      </button>

      <div className="sep" />

      <button
        id="btn-shot"
        className="btn-primary"
        title="Capture clean screenshot of current camera view without HUD (F)"
        onClick={onSnapShot}
      >
        <span>Snap Shot</span>
        <kbd>F</kbd>
      </button>

      <button
        id="btn-gallery"
        className="btn-outline"
        title="View & download captured screenshots"
        onClick={onOpenGallery}
      >
        <span>Takes</span>
        <span className="badge">{shotCount}</span>
      </button>

      <div className="sep" />

      <button className="btn-outline" title="Save project to .json file" onClick={onSave}>
        Save
      </button>
      <button className="btn-outline" title="Load project from .json file" onClick={onTriggerLoad}>
        Load
      </button>

      <div className="sep" />

      <button
        className="btn-icon btn-outline"
        title="Hide/Show UI Panels (H)"
        onClick={onToggleHUD}
      >
        UI
      </button>
    </div>
  );
}
