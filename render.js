// Desenho dos resultados em canvas. `mk(w, h)` cria um canvas (navegador ou Node).

export function fontSize(r, w) {
  return Math.max(5, Math.min(w * 0.03, 1.6 * r));
}

function drawEdges(ctx, res, scale, lineWidth, color) {
  const { w, h, labels } = res;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * scale;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let y = 0; y < h - 1; y++) {
    let start = -1;
    for (let x = 0; x <= w; x++) {
      const edge = x < w && labels[y * w + x] !== labels[(y + 1) * w + x];
      if (edge && start < 0) start = x;
      if (!edge && start >= 0) {
        ctx.moveTo(start * scale, (y + 1) * scale); ctx.lineTo(x * scale, (y + 1) * scale); start = -1;
      }
    }
  }
  for (let x = 0; x < w - 1; x++) {
    let start = -1;
    for (let y = 0; y <= h; y++) {
      const edge = y < h && labels[y * w + x] !== labels[y * w + x + 1];
      if (edge && start < 0) start = y;
      if (!edge && start >= 0) {
        ctx.moveTo((x + 1) * scale, start * scale); ctx.lineTo((x + 1) * scale, y * scale); start = -1;
      }
    }
  }
  ctx.stroke();
}

export function renderLineArt(res, scale, mk) {
  const { w, h, numbers } = res;
  const cv = mk(Math.round(w * scale), Math.round(h * scale));
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const lw = Math.max(1, w / 800);
  drawEdges(ctx, res, scale, lw, '#2a2a2a');
  ctx.strokeStyle = '#2a2a2a';
  ctx.lineWidth = lw * scale;
  ctx.strokeRect(lw * scale / 2, lw * scale / 2, cv.width - lw * scale, cv.height - lw * scale);
  ctx.fillStyle = '#555';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let minFont = Infinity;
  for (const n of numbers) {
    const fs = fontSize(n.r, w);
    if (fs < minFont) minFont = fs;
    ctx.font = `600 ${fs * scale}px Arial, Helvetica, sans-serif`;
    ctx.fillText(String(n.pal + 1), n.x * scale, n.y * scale + fs * scale * 0.04);
  }
  return { canvas: cv, minFont: minFont === Infinity ? 0 : minFont };
}

export function renderPreview(res, scale, mk) {
  const { w, h, labels, palette } = res;
  const small = mk(w, h);
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(w, h);
  for (let i = 0; i < labels.length; i++) {
    const p = palette[labels[i]];
    img.data[i * 4] = p.r; img.data[i * 4 + 1] = p.g; img.data[i * 4 + 2] = p.b; img.data[i * 4 + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);
  const cv = mk(Math.round(w * scale), Math.round(h * scale));
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, cv.width, cv.height);
  ctx.globalAlpha = 0.28;
  drawEdges(ctx, res, scale, Math.max(1, w / 800), '#000');
  ctx.globalAlpha = 1;
  return cv;
}
