export function triggerDownload(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function safeSlug(name) {
  return String(name || 'shot')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'shot';
}

export function downloadShot(shot) {
  triggerDownload(shot.dataUrl, `previs-${safeSlug(shot.cameraName)}-${shot.fileSafeTime}.png`);
}
