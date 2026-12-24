import React, { useState } from 'react';
import { LIGHTING_MOODS, PROP_TYPES } from '../engine/constants.js';

export default function LeftDock({ snap, engine, onSave, onTriggerLoad }) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('bots');

  return (
    <div id="left-dock" className={`dock glass ui-chrome ${collapsed ? 'collapsed' : ''}`}>
      <div className="dock-header">
        <span>Outliner</span>
        <button
          className="btn-icon btn-sm"
          title="Collapse panel"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? '+' : '−'}
        </button>
      </div>

      <div className="dock-tabs">
        {[
          { id: 'bots', label: 'Bots' },
          { id: 'cameras', label: 'Cameras' },
          { id: 'scene', label: 'Scene' },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`dock-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="dock-body">
        {activeTab === 'bots' && (
          <div className="tab-pane">
            <button
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => engine?.summonBot({}, true)}
            >
              + Summon Bot Buddy
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {snap.bots.length === 0 && (
                <div className="empty-state">
                  No bots yet. Click <strong>+ Summon Bot Buddy</strong>.
                </div>
              )}
              {snap.bots.map((bot) => {
                const isSel = snap.selected?.kind === 'bot' && snap.selected.id === bot.id;
                return (
                  <div
                    key={bot.id}
                    className={`list-item ${isSel ? 'selected' : ''}`}
                    onClick={() => engine?.selectEntity('bot', bot.id)}
                  >
                    <span className="color-dot" style={{ background: bot.colors.primary }} />
                    <div className="item-info">
                      <div className="item-name">{bot.name}</div>
                      <div className="item-sub">
                        {bot.headStyle} · {bot.expression}
                      </div>
                    </div>
                    <div className="item-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn-icon btn-sm"
                        title="Toggle visibility"
                        onClick={() => engine?.toggleBotVisibility(bot.id)}
                      >
                        {bot.visible ? '◉' : '○'}
                      </button>
                      <button
                        className="btn-icon btn-sm"
                        title="Duplicate"
                        onClick={() => engine?.duplicateBot(bot.id)}
                      >
                        ⧉
                      </button>
                      <button
                        className="btn-icon btn-sm"
                        title="Delete"
                        onClick={() => engine?.deleteBot(bot.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'cameras' && (
          <div className="tab-pane">
            <button
              className="btn-cyan"
              style={{ width: '100%' }}
              onClick={() => engine?.dropStationaryCamera()}
            >
              + Save Current POV as Camera
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div
                className={`list-item ${snap.activeCameraId === 'cameraman' ? 'live-cam' : ''}`}
                onClick={() => engine?.setActiveCamera('cameraman')}
              >
                <span className={`badge ${snap.activeCameraId === 'cameraman' ? 'accent' : ''}`}>1</span>
                <div className="item-info">
                  <div className="item-name">Camera Man (FPS)</div>
                  <div className="item-sub">FOV {Math.round(snap.cameraMan.fov)}° · Free Flight</div>
                </div>
                <button
                  className={`btn-sm ${snap.activeCameraId === 'cameraman' ? 'btn-cyan' : 'btn-outline'}`}
                >
                  {snap.activeCameraId === 'cameraman' ? 'LIVE' : 'POV'}
                </button>
              </div>

              {snap.cameras.map((cam, idx) => {
                const isLive = snap.activeCameraId === cam.id;
                const isSel = snap.selected?.kind === 'cam' && snap.selected.id === cam.id;
                const keyNum = idx + 2 <= 9 ? idx + 2 : '·';
                return (
                  <div
                    key={cam.id}
                    className={`list-item ${isLive ? 'live-cam' : isSel ? 'selected' : ''}`}
                    onClick={() => engine?.setActiveCamera(cam.id)}
                  >
                    <span className={`badge ${isLive ? 'accent' : ''}`}>{keyNum}</span>
                    <div className="item-info">
                      <div className="item-name">{cam.name}</div>
                      <div className="item-sub">
                        FOV {Math.round(cam.fov)}° · {cam.position.map((v) => v.toFixed(1)).join(', ')}
                      </div>
                    </div>
                    <div className="item-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn-icon btn-sm"
                        title="Take screenshot from this camera"
                        onClick={() => engine?.captureScreenshot(cam.id)}
                      >
                        ◎
                      </button>
                      <button
                        className="btn-icon btn-sm"
                        title="Delete camera"
                        onClick={() => engine?.deleteCamera(cam.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="section" style={{ marginTop: '4px' }}>
              <div className="section-title">Viewfinder Guides (HUD only)</div>
              <label className="field">
                Aspect Frame
                <select
                  value={snap.frameGuide}
                  onChange={(e) => engine?.setSceneOption('frameGuide', e.target.value)}
                >
                  <option value="none">None (Full Viewport)</option>
                  <option value="16:9">16:9 Widescreen</option>
                  <option value="2.39:1">2.39:1 Cinemascope</option>
                  <option value="4:3">4:3 Classic Academy</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="9:16">9:16 Vertical Reel</option>
                </select>
              </label>
              <label className="pill-check">
                <input
                  type="checkbox"
                  checked={snap.showThirds}
                  onChange={(e) => engine?.setSceneOption('showThirds', e.target.checked)}
                />
                Rule of Thirds Grid
              </label>
              <label className="pill-check">
                <input
                  type="checkbox"
                  checked={snap.showCameraRigs}
                  onChange={(e) => engine?.setSceneOption('showCameraRigs', e.target.checked)}
                />
                Show Camera Rigs in 3D
              </label>
              <div className="muted-note">
                Tip: Press <kbd>1</kbd> for Camera Man, <kbd>2</kbd>–<kbd>9</kbd> for stationary cams.
              </div>
            </div>
          </div>
        )}

        {activeTab === 'scene' && (
          <div className="tab-pane">
            <div className="section">
              <div className="section-title">Lighting Mood</div>
              <div className="grid-2">
                {Object.entries(LIGHTING_MOODS).map(([key, cfg]) => (
                  <button
                    key={key}
                    className={`btn-outline btn-sm ${snap.mood === key ? 'active' : ''}`}
                    onClick={() => engine?.setMood(key)}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
              <label className="pill-check">
                <input
                  type="checkbox"
                  checked={snap.showGrid}
                  onChange={(e) => engine?.setSceneOption('showGrid', e.target.checked)}
                />
                Show Floor Meter Grid
              </label>
              <label className="pill-check">
                <input
                  type="checkbox"
                  checked={snap.keepGridInShot}
                  onChange={(e) => engine?.setSceneOption('keepGridInShot', e.target.checked)}
                />
                Keep Grid in Screenshots
              </label>
              <label className="pill-check">
                <input
                  type="checkbox"
                  checked={snap.autoDownload}
                  onChange={(e) => engine?.setSceneOption('autoDownload', e.target.checked)}
                />
                Auto-download Taken Screenshots
              </label>
            </div>

            <div className="section">
              <div className="section-title">Stage Props</div>
              <div className="grid-2">
                {PROP_TYPES.map((p) => (
                  <button
                    key={p.type}
                    className="btn-outline btn-sm"
                    onClick={() => engine?.addProp(p.type, {}, true, false)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {snap.props.map((prop) => {
                  const isSel = snap.selected?.kind === 'prop' && snap.selected.id === prop.id;
                  return (
                    <div
                      key={prop.id}
                      className={`list-item ${isSel ? 'selected' : ''}`}
                      onClick={() => engine?.selectEntity('prop', prop.id)}
                    >
                      <span className="color-dot" style={{ background: prop.color }} />
                      <div className="item-info">
                        <div className="item-name">{prop.name}</div>
                      </div>
                      <button
                        className="btn-icon btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          engine?.deleteProp(prop.id);
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="section">
              <div className="section-title">Project</div>
              <div className="grid-2">
                <button className="btn-outline btn-sm" onClick={onSave}>
                  Export JSON
                </button>
                <button className="btn-outline btn-sm" onClick={onTriggerLoad}>
                  Import JSON
                </button>
              </div>
              <button className="btn-danger btn-sm" onClick={() => engine?.resetScene()}>
                Reset Default Scene
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
