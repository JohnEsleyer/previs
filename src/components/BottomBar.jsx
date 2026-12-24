import React from 'react';

export default function BottomBar({ snap }) {
  const isCM = snap.activeCameraId === 'cameraman';
  const camName = isCM
    ? 'CAM MAN'
    : (snap.cameras.find((c) => c.id === snap.activeCameraId)?.name || 'CAM').toUpperCase();
  const prefix = snap.isPointerLocked ? (isCM ? 'WALKING: ' : 'PILOTING: ') : '';

  return (
    <div id="bottom-bar" className={`glass ${snap.isPointerLocked ? 'fps-active' : ''}`}>
      <span className={`live-pill ${!isCM ? 'pilot' : ''}`}>
        <span className="live-dot" />
        {prefix}
        {camName}
      </span>
      <span>
        <kbd>WASD</kbd> Move · <kbd>Space</kbd>/<kbd>Shift</kbd> Up/Down · <kbd>Scroll</kbd> Speed{' '}
        <span>{snap.cameraMan.speed.toFixed(1)}</span> · <kbd>Ctrl+G</kbd> Drop Cam ·{' '}
        <kbd>F</kbd> Shot · <kbd>Esc</kbd> Unlock
      </span>
    </div>
  );
}
