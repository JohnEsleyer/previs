import React from 'react';
import { LENS_PRESETS, deg, rad } from '../engine/constants.js';

export default function CamInspector({ cam, isLive, engine }) {
  const updatePos = (axis, value) => {
    const next = [...cam.position];
    next[axis] = value;
    engine?.updateCamera(cam.id, { position: next });
  };

  const yawDeg = Math.round(deg(cam.yaw));
  const pitchDeg = Math.round(deg(cam.pitch));
  const rollDeg = Math.round(deg(cam.roll || 0));

  return (
    <>
      <div className="section">
        <label className="field">
          Camera Name
          <input
            type="text"
            value={cam.name}
            maxLength={32}
            onChange={(e) => engine?.updateCamera(cam.id, { name: e.target.value })}
            onBlur={() => {
              if (!cam.name.trim()) engine?.updateCamera(cam.id, { name: 'Cam' });
            }}
          />
        </label>
        <div className="grid-2">
          <button
            className={`${isLive ? 'btn-cyan' : 'btn-outline'} btn-sm`}
            onClick={() => engine?.setActiveCamera(isLive ? 'cameraman' : cam.id)}
          >
            {isLive ? '● Viewing Live' : 'Switch to POV'}
          </button>
          <button
            className="btn-primary btn-sm"
            onClick={() => engine?.captureScreenshot(cam.id)}
          >
            Snap Shot
          </button>
        </div>
        <div className="grid-2">
          <button className="btn-outline btn-sm" onClick={() => engine?.pilotCamera(cam.id)}>
            Pilot in FPS
          </button>
          <button className="btn-outline btn-sm" onClick={() => engine?.matchCameraToCamMan(cam.id)}>
            Match Cam Man
          </button>
        </div>
        <button className="btn-outline btn-sm" onClick={() => engine?.aimCameraAtBot(cam.id)}>
          Aim at Nearest Bot
        </button>
      </div>

      <div className="section">
        <div className="section-title">Lens &amp; FOV</div>
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>FOV</span>
          <input
            type="range"
            min="14"
            max="95"
            step="1"
            value={Math.round(cam.fov)}
            onChange={(e) => engine?.updateCamera(cam.id, { fov: Number(e.target.value) })}
          />
          <span className="slider-val">{Math.round(cam.fov)}°</span>
        </div>
        <div className="grid-5">
          {LENS_PRESETS.map((p) => (
            <button
              key={p.label}
              className="btn-outline btn-sm"
              style={{ padding: '3px 2px', fontSize: '10px' }}
              onClick={() => engine?.updateCamera(cam.id, { fov: p.fov })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-title">Transform</div>
        {[
          { label: 'X', axis: 0, min: -20, max: 20 },
          { label: 'Y', axis: 1, min: 0.15, max: 15 },
          { label: 'Z', axis: 2, min: -20, max: 20 },
        ].map((item) => (
          <div key={item.label} className="slider-row">
            <span className={`axis-tag axis-${item.label.toLowerCase()}`}>{item.label}</span>
            <input
              type="range"
              min={item.min}
              max={item.max}
              step="0.05"
              value={cam.position[item.axis]}
              onChange={(e) => updatePos(item.axis, Number(e.target.value))}
            />
            <span className="slider-val">{cam.position[item.axis].toFixed(2)}</span>
          </div>
        ))}
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Yaw (Pan)</span>
          <input
            type="range"
            min="-180"
            max="180"
            step="1"
            value={yawDeg}
            onChange={(e) => engine?.updateCamera(cam.id, { yaw: rad(Number(e.target.value)) })}
          />
          <span className="slider-val">{yawDeg}°</span>
        </div>
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Pitch (Tilt)</span>
          <input
            type="range"
            min="-89"
            max="89"
            step="1"
            value={pitchDeg}
            onChange={(e) => engine?.updateCamera(cam.id, { pitch: rad(Number(e.target.value)) })}
          />
          <span className="slider-val">{pitchDeg}°</span>
        </div>
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Dutch Roll</span>
          <input
            type="range"
            min="-45"
            max="45"
            step="1"
            value={rollDeg}
            onChange={(e) => engine?.updateCamera(cam.id, { roll: rad(Number(e.target.value)) })}
          />
          <span className="slider-val">{rollDeg}°</span>
        </div>
        <div className="muted-note">
          You can also click &ldquo;Switch to POV&rdquo; → &ldquo;Pilot in FPS&rdquo; to adjust this camera directly with WASD + mouse.
        </div>
      </div>
    </>
  );
}
