// Desenho dos resultados em canvas. `mk(w, h)` cria um canvas (navegador ou Node).

export function fontSize(r, w, minFrac = 0, maxFrac = 0.03) {
  // número cresce com a região, mas fica entre o mínimo legível e o máximo do nível
  return Math.max(5, w * minFrac, Math.min(w * maxFrac, 1.6 * r));
}

/* Contornos: acha as cadeias de arestas entre pixels de cores diferentes e as suaviza,
   para um traço orgânico (como nos kits) em vez de degraus de pixel. */
function drawEdges(ctx, res, scale, lineWidth, color, smooth = 4) {
  const { w, h, labels } = res;
  const W1 = w + 1, nV = W1 * (h + 1);
  const adj = new Int32Array(nV * 4).fill(-1);
  const deg = new Uint8Array(nV);
  const link = (a, b) => { adj[a * 4 + deg[a]++] = b; adj[b * 4 + deg[b]++] = a; };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = labels[y * w + x];
      if (y < h - 1 && l !== labels[(y + 1) * w + x]) link((y + 1) * W1 + x, (y + 1) * W1 + x + 1);
      if (x < w - 1 && l !== labels[y * w + x + 1]) link(y * W1 + x + 1, (y + 1) * W1 + x + 1);
    }
  }
  const take = (a, b) => {
    for (let k = 0; k < 4; k++) if (adj[a * 4 + k] === b) { adj[a * 4 + k] = -1; break; }
    for (let k = 0; k < 4; k++) if (adj[b * 4 + k] === a) { adj[b * 4 + k] = -1; break; }
  };
  const nextOf = (a) => { for (let k = 0; k < 4; k++) { const v = adj[a * 4 + k]; if (v >= 0) return v; } return -1; };

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  let budget = 0;
  ctx.beginPath();
  const emit = (ids, closed) => {
    const n = ids.length;
    let xs = new Float32Array(n), ys = new Float32Array(n);
    for (let i = 0; i < n; i++) { xs[i] = ids[i] % W1; ys[i] = (ids[i] / W1) | 0; }
    if (n >= 5 && smooth > 0) {
      const m = closed ? n - 1 : n; // em laço fechado o último ponto repete o primeiro
      let tx = new Float32Array(n), ty = new Float32Array(n);
      for (let pass = 0; pass < smooth; pass++) {
        for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++) {
          const p = i === 0 ? m - 1 : i - 1, q = i === m - 1 ? 0 : i + 1;
          tx[i] = 0.25 * xs[p] + 0.5 * xs[i] + 0.25 * xs[q];
          ty[i] = 0.25 * ys[p] + 0.5 * ys[i] + 0.25 * ys[q];
        }
        if (!closed) { tx[0] = xs[0]; ty[0] = ys[0]; tx[n - 1] = xs[n - 1]; ty[n - 1] = ys[n - 1]; }
        else { tx[n - 1] = tx[0]; ty[n - 1] = ty[0]; }
        [xs, tx] = [tx, xs]; [ys, ty] = [ty, ys];
      }
    }
    ctx.moveTo(xs[0] * scale, ys[0] * scale);
    for (let i = 1; i < n; i++) ctx.lineTo(xs[i] * scale, ys[i] * scale);
    budget += n;
    if (budget > 150000) { ctx.stroke(); ctx.beginPath(); budget = 0; }
  };
  // 1) cadeias entre junções/pontas
  for (let v = 0; v < nV; v++) {
    if (!deg[v] || deg[v] === 2) continue;
    for (let k = 0; k < 4; k++) {
      let nxt = adj[v * 4 + k];
      if (nxt < 0) continue;
      const ids = [v]; let cur = v;
      for (;;) {
        take(cur, nxt); ids.push(nxt); cur = nxt;
        if (deg[cur] !== 2) break;
        nxt = nextOf(cur); if (nxt < 0) break;
      }
      emit(ids, false);
    }
  }
  // 2) laços fechados sem junção
  for (let v = 0; v < nV; v++) {
    if (deg[v] !== 2) continue;
    let nxt = nextOf(v); if (nxt < 0) continue;
    const ids = [v]; let cur = v;
    for (;;) {
      take(cur, nxt); ids.push(nxt); cur = nxt;
      if (cur === v) break;
      nxt = nextOf(cur); if (nxt < 0) break;
    }
    emit(ids, cur === v);
  }
  ctx.stroke();
}

export function renderLineArt(res, scale, mk) {
  const { w, h, numbers } = res;
  const cv = mk(Math.round(w * scale), Math.round(h * scale));
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const lw = Math.max(0.8, w * (res.lineFrac || 1 / 800));
  drawEdges(ctx, res, scale, lw, res.lineColor || '#2a2a2a');
  ctx.strokeStyle = res.lineColor || '#2a2a2a';
  ctx.lineWidth = lw * scale;
  ctx.strokeRect(lw * scale / 2, lw * scale / 2, cv.width - lw * scale, cv.height - lw * scale);
  ctx.fillStyle = res.numColor || '#555';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let minFont = Infinity;
  for (const n of numbers) {
    const fs = fontSize(n.r, w, res.minFontFrac || 0, res.maxFontFrac || 0.03);
    if (fs < minFont) minFont = fs;
    ctx.font = `500 ${fs * scale}px Arial, Helvetica, sans-serif`;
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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, cv.width, cv.height);
  ctx.globalAlpha = 0.10;
  drawEdges(ctx, res, scale, Math.max(0.8, w * (res.lineFrac || 1 / 800)), '#000');
  ctx.globalAlpha = 1;
  return cv;
}
