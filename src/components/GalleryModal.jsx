import React from 'react';
import { downloadShot } from '../utils/file.js';

export default function GalleryModal({
  open,
  screenshots,
  autoDownload,
  onToggleAutoDownload,
  onDownloadAll,
  onClear,
  onDelete,
  onPreview,
  onClose,
}) {
  return (
    <div
      id="gallery-modal"
      className={`modal-backdrop ${open ? 'open' : ''}`}
      onClick={(e) => {
        if (e.target.id === 'gallery-modal') onClose();
      }}
    >
      <div className="modal">
        <div className="modal-header">
          <div className="modal-title">
            Captured Takes <span className="badge">{screenshots.length}</span>
          </div>
          <div className="row">
            <label className="pill-check" style={{ marginRight: '6px' }}>
              <input
                type="checkbox"
                checked={autoDownload}
                onChange={(e) => onToggleAutoDownload(e.target.checked)}
              />
              Auto-download
            </label>
            <button className="btn-cyan btn-sm" onClick={onDownloadAll}>
              Download All
            </button>
            <button className="btn-danger btn-sm" onClick={onClear}>
              Clear
            </button>
            <button className="btn-outline btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="modal-body">
          {screenshots.length === 0 ? (
            <div className="empty-state">
              No screenshots yet. Frame a shot and click <strong>Snap Shot</strong> (or press{' '}
              <kbd>F</kbd>).
              <br />
              All captures exclude the HUD, crosshair, guides, gizmos, and camera rigs.
            </div>
          ) : (
            <div className="gallery-grid">
              {screenshots.map((shot) => (
                <div key={shot.id} className="shot-card">
                  <img
                    className="shot-thumb"
                    src={shot.dataUrl}
                    alt={shot.cameraName}
                    onClick={() => onPreview(shot.dataUrl)}
                  />
                  <div className="shot-meta">
                    <div>
                      <div className="shot-name">{shot.cameraName}</div>
                      <div className="shot-sub">
                        {shot.width}×{shot.height} · {shot.timestamp}
                      </div>
                    </div>
                    <div className="row">
                      <button
                        className="btn-cyan btn-sm grow"
                        onClick={() => downloadShot(shot)}
                      >
                        Download PNG
                      </button>
                      <button
                        className="btn-danger btn-sm"
                        title="Delete"
                        onClick={() => onDelete(shot.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
