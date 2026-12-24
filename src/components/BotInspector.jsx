import React from 'react';
import { COLOR_SWATCHES, JOINT_DEFS, POSE_PRESETS } from '../engine/constants.js';
import LimbPickerSvg from './LimbPickerSvg.jsx';

export default function BotInspector({ bot, gizmoMode, selectedJoint, showAllJoints, engine }) {
  const selJointDef = JOINT_DEFS.find((j) => j.key === selectedJoint) || JOINT_DEFS[0];
  const jointsToShow = showAllJoints ? JOINT_DEFS : [selJointDef];

  const updatePos = (axis, value) => {
    const next = [...bot.position];
    next[axis] = value;
    engine?.updateBot(bot.id, { position: next });
  };

  return (
    <>
      {/* Identity & Gizmo Mode */}
      <div className="section">
        <label className="field">
          Bot Name
          <input
            type="text"
            value={bot.name}
            maxLength={32}
            onChange={(e) => engine?.updateBot(bot.id, { name: e.target.value })}
            onBlur={() => {
              if (!bot.name.trim()) engine?.updateBot(bot.id, { name: 'Bot' });
            }}
          />
        </label>
        <div className="grid-4">
          {[
            { mode: 'translate', label: 'Move', title: 'Move Gizmo (T)' },
            { mode: 'rotate', label: 'Turn', title: 'Rotate Body Gizmo (R)' },
            { mode: 'joint', label: 'Limb', title: 'Rotate Selected Limb Gizmo (J)' },
            { mode: 'none', label: 'Off', title: 'Hide Gizmo' },
          ].map((g) => (
            <button
              key={g.mode}
              className={`btn-outline btn-sm ${gizmoMode === g.mode ? 'active' : ''}`}
              title={g.title}
              onClick={() => engine?.setGizmoMode(g.mode)}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <button className="btn-outline btn-sm" onClick={() => engine?.groundBot(bot.id)}>
            Snap to Floor
          </button>
          <button className="btn-outline btn-sm" onClick={() => engine?.frameBot(bot.id)}>
            Frame in View
          </button>
        </div>
      </div>

      {/* Quick Poses */}
      <div className="section">
        <div className="section-title">
          <span>Quick Poses</span>
          <button className="btn-sm btn-outline" onClick={() => engine?.resetBotPose(bot.id)}>
            Reset
          </button>
        </div>
        <div className="grid-3">
          {Object.keys(POSE_PRESETS).map((name) => (
            <button
              key={name}
              className="btn-outline btn-sm"
              onClick={() => engine?.applyPosePreset(bot.id, name)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Limb Control */}
      <div className="section">
        <div className="section-title">
          <span>Limb Control</span>
          <label
            className="pill-check"
            style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}
          >
            <input
              type="checkbox"
              checked={showAllJoints}
              onChange={(e) => engine?.setSceneOption('showAllJoints', e.target.checked)}
            />
            All
          </label>
        </div>

        <LimbPickerSvg
          selectedJoint={selectedJoint}
          onSelect={(key) => engine?.setSelectedJoint(key)}
        />
        <div className="limb-hint">Click any dot (or click a limb directly on the 3D bot!)</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
          {jointsToShow.map((jDef) => {
            const vals = bot.joints[jDef.key] || [0, 0, 0];
            return (
              <div key={jDef.key} className="joint-block">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: '11px',
                      color: jDef.key === selectedJoint ? '#fcd34d' : 'var(--text)',
                    }}
                  >
                    {jDef.label}
                  </span>
                  <button
                    className="btn-sm btn-outline"
                    style={{ padding: '1px 6px', fontSize: '10px' }}
                    onClick={() => engine?.resetBotJoint(bot.id, jDef.key)}
                  >
                    0°
                  </button>
                </div>
                {['X', 'Y', 'Z'].map((ax, i) => (
                  <div key={ax} className="slider-row">
                    <span className={`axis-tag axis-${ax.toLowerCase()}`}>{ax}</span>
                    <input
                      type="range"
                      min={jDef.min[i]}
                      max={jDef.max[i]}
                      step="1"
                      value={vals[i]}
                      onChange={(e) => engine?.updateBotJoint(bot.id, jDef.key, i, Number(e.target.value))}
                    />
                    <span className="slider-val">{vals[i]}°</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <button className="btn-outline btn-sm" onClick={() => engine?.mirrorBotPose(bot.id)}>
          Mirror R → L Pose
        </button>
      </div>

      {/* Appearance & Colors */}
      <div className="section">
        <div className="section-title">Appearance &amp; Colors</div>
        <div className="swatches">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              className="swatch"
              style={{ background: c }}
              title={c}
              onClick={() => engine?.updateBot(bot.id, { colors: { primary: c } })}
            />
          ))}
        </div>
        <div className="grid-3">
          <label className="field">
            Body
            <input
              type="color"
              value={bot.colors.primary}
              onChange={(e) => engine?.updateBot(bot.id, { colors: { primary: e.target.value } })}
            />
          </label>
          <label className="field">
            Joints
            <input
              type="color"
              value={bot.colors.secondary}
              onChange={(e) => engine?.updateBot(bot.id, { colors: { secondary: e.target.value } })}
            />
          </label>
          <label className="field">
            Visor/Glow
            <input
              type="color"
              value={bot.colors.accent}
              onChange={(e) => engine?.updateBot(bot.id, { colors: { accent: e.target.value } })}
            />
          </label>
        </div>
        <div className="grid-2">
          <label className="field">
            Finish
            <select
              value={bot.finish}
              onChange={(e) => engine?.updateBot(bot.id, { finish: e.target.value })}
            >
              <option value="matte">Matte</option>
              <option value="satin">Satin</option>
              <option value="glossy">Glossy</option>
              <option value="metallic">Metallic</option>
            </select>
          </label>
          <label className="field">
            Head Shape
            <select
              value={bot.headStyle}
              onChange={(e) => engine?.updateBot(bot.id, { headStyle: e.target.value })}
            >
              <option value="round">Round Bot</option>
              <option value="boxy">Boxy Retro</option>
              <option value="dome">Astro Dome</option>
              <option value="sleek">Sleek Pill</option>
            </select>
          </label>
        </div>
        <div className="grid-2">
          <label className="field">
            Expression
            <select
              value={bot.expression}
              onChange={(e) => engine?.updateBot(bot.id, { expression: e.target.value })}
            >
              <option value="happy">Happy</option>
              <option value="neutral">Neutral</option>
              <option value="surprised">Surprised</option>
              <option value="angry">Angry</option>
              <option value="wink">Wink</option>
              <option value="sleepy">Sleepy</option>
              <option value="love">Love</option>
              <option value="sunglasses">Sunglasses</option>
            </select>
          </label>
          <label className="field">
            Accessory
            <select
              value={bot.accessory}
              onChange={(e) => engine?.updateBot(bot.id, { accessory: e.target.value })}
            >
              <option value="antenna">Antenna</option>
              <option value="headphones">Headphones</option>
              <option value="tophat">Top Hat</option>
              <option value="cap">Cap</option>
              <option value="crown">Crown</option>
              <option value="catears">Cat Ears</option>
              <option value="none">None</option>
            </select>
          </label>
        </div>
      </div>

      {/* Position & Scale */}
      <div className="section">
        <div className="section-title">Position &amp; Scale</div>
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
              step="0.05"
              value={bot.position[item.axis]}
              onChange={(e) => updatePos(item.axis, Number(e.target.value))}
            />
            <span className="slider-val">{bot.position[item.axis].toFixed(2)}</span>
          </div>
        ))}
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Turn Y</span>
          <input
            type="range"
            min="-180"
            max="180"
            step="1"
            value={bot.rotationY}
            onChange={(e) => engine?.updateBot(bot.id, { rotationY: Number(e.target.value) })}
          />
          <span className="slider-val">{Math.round(bot.rotationY)}°</span>
        </div>
        <div className="slider-row wide-label">
          <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>Scale</span>
          <input
            type="range"
            min="0.4"
            max="2.5"
            step="0.05"
            value={bot.scale}
            onChange={(e) => engine?.updateBot(bot.id, { scale: Number(e.target.value) })}
          />
          <span className="slider-val">{bot.scale.toFixed(2)}×</span>
        </div>
      </div>
    </>
  );
}
