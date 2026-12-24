import React, { useEffect, useState } from 'react';

function ThirdsLines({ show }) {
  return (
    <div className={`thirds-grid ${show ? 'show' : ''}`}>
      <div className="v1" />
      <div className="v2" />
      <div className="h1" />
      <div className="h2" />
    </div>
  );
}

export default function ViewportOverlays({ frameGuide, showThirds, isPointerLocked, flashing }) {
  const [viewport, setViewport] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const hasFrame = frameGuide !== 'none';
  let boxStyle = undefined;
  if (hasFrame) {
    const [rw, rh] = frameGuide.split(':').map(Number);
    const ratio = rw / rh;
    let w = viewport.w * 0.92;
    let h = w / ratio;
    if (h > viewport.h * 0.88) {
      h = viewport.h * 0.88;
      w = h * ratio;
    }
    boxStyle = { width: `${Math.round(w)}px`, height: `${Math.round(h)}px` };
  }

  return (
    <>
      <div id="frame-guide">
        <div id="frame-box" className={hasFrame ? 'show' : ''} style={boxStyle}>
          <ThirdsLines show={hasFrame && showThirds} />
        </div>
      </div>
      <div id="full-thirds" className={`thirds-grid ${!hasFrame && showThirds ? 'show' : ''}`}>
        <div className="v1" />
        <div className="v2" />
        <div className="h1" />
        <div className="h2" />
      </div>
      <div id="crosshair" className={isPointerLocked ? 'show' : ''} />
      <div id="flash" className={flashing ? 'active' : ''} />
    </>
  );
}
