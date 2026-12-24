import React from 'react';
import { PROP_SWATCHES } from '../engine/constants.js';

export default function PropInspector({ prop, gizmoMode, engine }) {
  const updatePos = (axis, value) => {
    const next = [...prop.position];
    next[axis] = value;
    engine?.updateProp(prop.id, { position: next });
  };

  return (
    <div className="section">
      <label className="field">
        Name
        <input
          type="text"
          value={prop.name}
          onChange={(e) => engine?.updateProp(prop.id, { name: e.target.value })}
          onBlur={() => {
            if (!prop.name.trim()) engine?.updateProp(prop.id, { name: 'Prop' });
          }}
        />
      </label>

      <div className="row">
        <label className="field">
          Color
          <input
            type="color"
            value={prop.color}
            onChange={(e) => engine?.updateProp(prop.id, { color: e.target.value })}
          />
        </label>
        <div className="swatches grow">
          {PROP_SWATCHES.map((c) => (
            <button
              key={c}
              className="swatch"
              style={{ background: c }}
              title={c}
              onClick={() => engine?.updateProp(prop.id, { color: c })}
            />
          ))}
        </div>
      </div>

      <div className="grid-2">
        <button
          className={`btn-outline btn-sm ${gizmoMode === 'translate' ? 'active' : ''}`}
          onClick={() => engine?.setGizmoMode('translate')}
        >
          Move Gizmo
        </button>
        <button
          className={`btn-outline btn-sm ${gizmoMode === 'rotate' ? 'active' : ''}`}
          onClick={() => engine?.setGizmoMode('rotate')}
        >
          Rotate Gizmo
        </button>
      </div>

      <div className="section-title" style={{ marginTop: '4px' }}>
        Position &amp; Rotation
      </div>

      {[
        { label: 'X', axis: 0, min: -15, max: 15 },
        { label: 'Y', axis: 1, min: 0, max: 8 },
        { label: 'Z', axis: 2, min: -15, max: 15 },
      ].map((item) => (
        <div key={item.label} className="slider-row">
          <span className={`axis-tag axis-${item.label.toLowerCase()}`}>{item.label}</span>
          <input
            type="range"
            min={item.min}
            max={item.max}
            step="0.1"
            value={prop.position[item.axis]}
            onChange={(e) => updatePos(item.axis, Number(e.target.value))}
          />
          <span className="slider-val">{prop.position[item.axis].toFixed(1)}</span>
        </div>
      ))}

      <div className="slider-row wide-label">
        <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Turn Y</span>
        <input
          type="range"
          min="-180"
          max="180"
          step="1"
          value={prop.rotation[1]}
          onChange={(e) => {
            const next = [...prop.rotation];
            next[1] = Number(e.target.value);
            engine?.updateProp(prop.id, { rotation: next });
          }}
        />
        <span className="slider-val">{Math.round(prop.rotation[1])}°</span>
      </div>

      <div className="slider-row wide-label">
        <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Scale All</span>
        <input
          type="range"
          min="0.3"
          max="3.5"
          step="0.05"
          value={prop.scale[0]}
          onChange={(e) => {
            const v = Number(e.target.value);
            engine?.updateProp(prop.id, { scale: [v, v, v] });
          }}
        />
        <span className="slider-val">{prop.scale[0].toFixed(2)}×</span>
      </div>
    </div>
  );
}
