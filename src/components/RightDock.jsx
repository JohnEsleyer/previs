import React, { useState } from 'react';
import BotInspector from './BotInspector.jsx';
import CamInspector from './CamInspector.jsx';
import PropInspector from './PropInspector.jsx';

export default function RightDock({ snap, engine }) {
  const [collapsed, setCollapsed] = useState(false);

  const selectedBot = snap.selected?.kind === 'bot'
    ? snap.bots.find((b) => b.id === snap.selected.id)
    : null;
  const selectedCam = snap.selected?.kind === 'cam'
    ? snap.cameras.find((c) => c.id === snap.selected.id)
    : null;
  const selectedProp = snap.selected?.kind === 'prop'
    ? snap.props.find((p) => p.id === snap.selected.id)
    : null;

  let title = 'Inspector';
  if (selectedBot) title = `Bot · ${selectedBot.name}`;
  else if (selectedCam) title = `Camera · ${selectedCam.name}`;
  else if (selectedProp) title = `Prop · ${selectedProp.name}`;

  return (
    <div id="right-dock" className={`dock glass ui-chrome ${collapsed ? 'collapsed' : ''}`}>
      <div className="dock-header">
        <span>{title}</span>
        <button
          className="btn-icon btn-sm"
          title="Collapse panel"
          onClick={() => setCollapsed((c) => !c)}
        >
          {collapsed ? '+' : '−'}
        </button>
      </div>

      <div className="dock-body">
        {selectedBot && (
          <BotInspector
            bot={selectedBot}
            gizmoMode={snap.gizmoMode}
            selectedJoint={snap.selectedJoint}
            showAllJoints={snap.showAllJoints}
            engine={engine}
          />
        )}

        {selectedCam && (
          <CamInspector
            cam={selectedCam}
            isLive={snap.activeCameraId === selectedCam.id}
            engine={engine}
          />
        )}

        {selectedProp && (
          <PropInspector
            prop={selectedProp}
            gizmoMode={snap.gizmoMode}
            engine={engine}
          />
        )}

        {!selectedBot && !selectedCam && !selectedProp && (
          <div className="empty-state">
            Click any <strong>Bot Buddy</strong>, <strong>Camera Rig</strong>, or{' '}
            <strong>Stage Prop</strong> in the scene or outliner to customize it.
            <br />
            <br />
            <strong>Quick Controls:</strong>
            <br />
            <kbd>Click</kbd> Walk FPS button or double-click canvas
            <br />
            <kbd>WASD</kbd> Move horizontally (Minecraft style)
            <br />
            <kbd>Space</kbd> / <kbd>Shift</kbd> Fly Up / Down
            <br />
            <kbd>Ctrl+G</kbd> Drop Stationary Camera
            <br />
            <kbd>F</kbd> Snap Screenshot (no HUD)
            <br />
            <kbd>Esc</kbd> Unlock Mouse for UI
          </div>
        )}
      </div>
    </div>
  );
}
