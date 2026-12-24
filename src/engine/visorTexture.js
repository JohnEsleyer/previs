function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.65);
  ctx.bezierCurveTo(cx - s * 1.15, cy - s * 0.05, cx - s * 0.8, cy - s * 1.0, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.8, cy - s * 1.0, cx + s * 1.15, cy - s * 0.05, cx, cy + s * 0.65);
  ctx.closePath();
}

export function drawVisorFace(ctx, w, h, expression, accentHex) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#090c14';
  ctx.fillRect(0, 0, w, h);

  // Subtle screen scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

  ctx.save();
  ctx.strokeStyle = accentHex;
  ctx.fillStyle = accentHex;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;

  const lx = w * 0.31;
  const rx = w * 0.69;
  const cy = h * 0.48;

  if (expression === 'neutral') {
    roundRect(ctx, lx - 18, cy - 22, 36, 44, 16);
    ctx.fill();
    roundRect(ctx, rx - 18, cy - 22, 36, 44, 16);
    ctx.fill();
  } else if (expression === 'happy') {
    ctx.beginPath();
    ctx.arc(lx, cy + 12, 22, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, cy + 12, 22, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w * 0.5, cy + 16, 18, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (expression === 'surprised') {
    ctx.beginPath();
    ctx.arc(lx, cy - 4, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, cy - 4, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, cy + 32, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 22, cy - 16);
    ctx.lineTo(lx + 18, cy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx + 22, cy - 16);
    ctx.lineTo(rx - 18, cy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, cy + 8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx, cy + 8, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (expression === 'sleepy') {
    ctx.beginPath();
    ctx.moveTo(lx - 20, cy + 4);
    ctx.lineTo(lx + 20, cy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 20, cy + 4);
    ctx.lineTo(rx + 20, cy + 4);
    ctx.stroke();
  } else if (expression === 'wink') {
    roundRect(ctx, lx - 17, cy - 22, 34, 44, 15);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx, cy + 8, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w * 0.5, cy + 16, 18, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (expression === 'love') {
    drawHeart(ctx, lx, cy, 24);
    ctx.fill();
    drawHeart(ctx, rx, cy, 24);
    ctx.fill();
  } else if (expression === 'sunglasses') {
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    roundRect(ctx, lx - 36, cy - 22, 72, 42, 10);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, rx - 36, cy - 22, 72, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 36, cy - 6);
    ctx.lineTo(rx - 36, cy - 6);
    ctx.stroke();
    // glare
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx - 20, cy - 12);
    ctx.lineTo(lx - 8, cy + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx - 20, cy - 12);
    ctx.lineTo(rx - 8, cy + 4);
    ctx.stroke();
  }

  ctx.restore();
}
