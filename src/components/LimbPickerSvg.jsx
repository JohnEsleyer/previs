import React from 'react';

const NODES = [
  { key: 'head', cx: 80, cy: 24, r: 11, title: 'Head' },
  { key: 'torso', cx: 80, cy: 58, r: 9, title: 'Torso' },
  { key: 'hips', cx: 80, cy: 92, r: 9, title: 'Hips / Pelvis' },
  { key: 'rShoulder', cx: 50, cy: 54, r: 8, title: 'Right Shoulder' },
  { key: 'rElbow', cx: 34, cy: 86, r: 7, title: 'Right Elbow' },
  { key: 'lShoulder', cx: 110, cy: 54, r: 8, title: 'Left Shoulder' },
  { key: 'lElbow', cx: 126, cy: 86, r: 7, title: 'Left Elbow' },
  { key: 'rHip', cx: 65, cy: 98, r: 8, title: 'Right Thigh' },
  { key: 'rKnee', cx: 62, cy: 135, r: 7, title: 'Right Knee' },
  { key: 'lHip', cx: 95, cy: 98, r: 8, title: 'Left Thigh' },
  { key: 'lKnee', cx: 98, cy: 135, r: 7, title: 'Left Knee' },
];

export default function LimbPickerSvg({ selectedJoint, onSelect }) {
  return (
    <div className="limb-diagram">
      <svg viewBox="0 0 160 190" aria-label="Bot Limb Picker">
        <line className="bone-line" x1="80" y1="26" x2="80" y2="54" />
        <line className="bone-line" x1="80" y1="54" x2="80" y2="92" />
        <line className="bone-line" x1="50" y1="54" x2="110" y2="54" />
        <line className="bone-line" x1="50" y1="54" x2="34" y2="86" />
        <line className="bone-line" x1="34" y1="86" x2="26" y2="118" />
        <line className="bone-line" x1="110" y1="54" x2="126" y2="86" />
        <line className="bone-line" x1="126" y1="86" x2="134" y2="118" />
        <line className="bone-line" x1="65" y1="92" x2="62" y2="135" />
        <line className="bone-line" x1="62" y1="135" x2="62" y2="176" />
        <line className="bone-line" x1="95" y1="92" x2="98" y2="135" />
        <line className="bone-line" x1="98" y1="135" x2="98" y2="176" />
        <text x="20" y="138" fill="#667085" fontSize="9" fontFamily="monospace">R</text>
        <text x="132" y="138" fill="#667085" fontSize="9" fontFamily="monospace">L</text>

        {NODES.map((n) => (
          <circle
            key={n.key}
            className={`joint-node ${selectedJoint === n.key ? 'selected' : ''}`}
            cx={n.cx}
            cy={n.cy}
            r={n.r}
            onClick={() => onSelect(n.key)}
          >
            <title>{n.title}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}
