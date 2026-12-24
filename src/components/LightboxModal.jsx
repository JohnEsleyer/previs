import React from 'react';

export default function LightboxModal({ src, onClose }) {
  return (
    <div
      id="lightbox"
      className={`modal-backdrop ${src ? 'open' : ''}`}
      onClick={onClose}
    >
      {src && <img src={src} alt="Preview" />}
    </div>
  );
}
