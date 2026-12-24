import React from 'react';

export default function ToastContainer({ toasts }) {
  return (
    <div id="toast-container">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.tone || ''} ${t.leaving ? 'leaving' : ''}`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
