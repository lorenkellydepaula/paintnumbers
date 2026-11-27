// Núcleo do conversor: imagem -> regiões numeradas.
// Funções puras sobre arrays tipados (roda no navegador e no Node).

export const LEVELS = {
  basico: {
    label: 'Básico', K: 8, side: 800, rMin: 0.016, minArea: 0.0015, blur: 3, modePasses: 2,
    paper: 'A4', desc: 'Poucas cores e formas grandes. Ideal para começar e para crianças.',
  },
  medio: {
    label: 'Médio', K: 12, side: 1000, rMin: 0.0115, minArea: 0.0007, blur: 2, modePasses: 2,
    paper: 'A4', desc: 'Mais cores e mais regiões. Pede um pouco de paciência e pincel fino.',
  },
  dificil: {
    label: 'Difícil', K: 18, side: 1200, rMin: 0.0085, minArea: 0.0004, blur: 1, modePasses: 1,
    paper: 'A3', desc: 'Muito detalhe e muitas cores. Melhor em A3 e com pincel de detalhe.',
  },
  // estilo "kit comercial": alta resolução, muitas cores, regiões miúdas, linhas e números discretos.
  detalhado: {
    label: 'Detalhado', K: 28, side: 2400, rMin: 0.0014, minArea: 0.00002, thinKeep: 7, blur: 0, modePasses: 1,
    paper: 'A2', desc: 'Estilo kit de pintura numerada: muitas cores, hastes e detalhes finos preservados, mais contraste, linhas leves e números miúdos. Para A2, A3 ou tela.',
    upscale: 3, minFontFrac: 0.0034, maxFontFrac: 0.0066, lineFrac: 0.0006, lineColor: '#a6a6a6', numColor: '#8c8c8c',
    enhance: { sharp: 1.0, clarity: 0.3, contrast: 1.07, sat: 1.04 },
  },
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GAMMA = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  GAMMA[i] = c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92;
}
const fLab = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function srgb2lab(r, g, b) {
  const R = GAMMA[r | 0], G = GAMMA[g | 0], B = GAMMA[b | 0];
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const fx = fLab(X), fy = fLab(Y), fz = fLab(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE(a, b) {
  const dl = a[0] - b[0], da = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt(dl * dl + da * da + db * db);
}

export const toHex = (r, g, b) =>
  '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

/* ---------- suavização ---------- */
function boxBlur(src, w, h, r) {
  if (r <= 0) return src;
  const tmp = new Uint8ClampedArray(src.length);
  const out = new Uint8ClampedArray(src.length);
  const d = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    for (let c = 0; c < 3; c++) {
      const row = y * w * 4 + c;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += src[row + Math.min(w - 1, Math.max(0, i)) * 4];
      for (let x = 0; x < w; x++) {
        tmp[row + x * 4] = sum / d;
        sum += src[row + Math.min(w - 1, x + r + 1) * 4] - src[row + Math.max(0, x - r) * 4];
      }
    }
  }
  for (let x = 0; x < w; x++) {
    for (let c = 0; c < 3; c++) {
      const col = x * 4 + c;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += tmp[col + Math.min(h - 1, Math.max(0, i)) * w * 4];
      for (let y = 0; y < h; y++) {
        out[col + y * w * 4] = sum / d;
        sum += tmp[col + Math.min(h - 1, y + r + 1) * w * 4] - tmp[col + Math.max(0, y - r) * w * 4];
      }
    }
  }
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  return out;
}

/* ---------- realce: nitidez, contraste local, níveis e saturação ---------- */
export const ENHANCE_DEFAULT = { sharp: 0.5, clarity: 0.2, contrast: 1.05, sat: 1.05 };
export function enhance(src, w, h, o) {
  const N = w * h;
  const b1 = boxBlur(boxBlur(src, w, h, Math.max(1, Math.round(w * 0.0012))), w, h, Math.max(1, Math.round(w * 0.0012)));
  const rb = Math.max(4, Math.round(w * 0.018));
  const b2 = boxBlur(boxBlur(src, w, h, rb), w, h, rb);
  const out = new Uint8ClampedArray(src.length);
  const hist = new Uint32Array(256);
  const tmp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const k = i * 4;
    for (let c = 0; c < 3; c++) {
      const v = src[k + c];
      tmp[i * 3 + c] = v + o.sharp * (v - b1[k + c]) + o.clarity * (v - b2[k + c]);
    }
    const l = 0.299 * tmp[i * 3] + 0.587 * tmp[i * 3 + 1] + 0.114 * tmp[i * 3 + 2];
    hist[Math.max(0, Math.min(255, l | 0))]++;
  }
  // níveis automáticos (1% e 99%), com limite para não estourar fotos já contrastadas
  let acc = 0, lo = 0, hi = 255;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= N * 0.01) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= N * 0.01) { hi = v; break; } }
  lo = Math.min(lo, 60); hi = Math.max(hi, 195);
  const gain = 255 / Math.max(1, hi - lo);
  for (let i = 0; i < N; i++) {
    let r = (tmp[i * 3] - lo) * gain, g = (tmp[i * 3 + 1] - lo) * gain, b = (tmp[i * 3 + 2] - lo) * gain;
    r = (r - 128) * o.contrast + 128; g = (g - 128) * o.contrast + 128; b = (b - 128) * o.contrast + 128;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    out[i * 4] = l + (r - l) * o.sat; out[i * 4 + 1] = l + (g - l) * o.sat; out[i * 4 + 2] = l + (b - l) * o.sat; out[i * 4 + 3] = 255;
  }
  return out;
}

/* ---------- k-means em Lab ---------- */
export function quantize(rgba, orig, w, h, K, seed = 7) {
  const N = w * h;
  const lab = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const l = srgb2lab(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    lab[i * 3] = l[0]; lab[i * 3 + 1] = l[1]; lab[i * 3 + 2] = l[2];
  }
  // amostra com mais peso onde há detalhe (bordas, hastes, brilhos): assim cores pequenas e importantes não somem
  const edge = new Float32Array(N);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - 1), y1 = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - 1), x1 = Math.min(w - 1, x + 1);
      const a = (y * w + x0) * 3, b = (y * w + x1) * 3, c = (y0 * w + x) * 3, d = (y1 * w + x) * 3;
      edge[y * w + x] = Math.abs(lab[a] - lab[b]) + Math.abs(lab[c] - lab[d]) +
        0.6 * (Math.abs(lab[a + 1] - lab[b + 1]) + Math.abs(lab[a + 2] - lab[b + 2]) + Math.abs(lab[c + 1] - lab[d + 1]) + Math.abs(lab[c + 2] - lab[d + 2]));
    }
  }
  const probe = []; for (let i = 0; i < N; i += 37) probe.push(edge[i]);
  probe.sort((p, q) => p - q);
  const e95 = Math.max(1, probe[Math.floor(probe.length * 0.95)] || 1);
  let totalW = 0;
  for (let i = 0; i < N; i++) totalW += 1 + 5 * Math.min(1, edge[i] / e95);
  const SAMPLES = 40000, stepW = totalW / SAMPLES;
  const sample = [];
  let accW = 0, nextW = stepW / 2;
  for (let i = 0; i < N; i++) {
    accW += 1 + 5 * Math.min(1, edge[i] / e95);
    if (accW >= nextW) { sample.push(i); nextW += stepW; }
  }
  const S = sample.length;
  const rnd = mulberry32(seed);
  const centers = new Float64Array(K * 3);
  const setC = (k, idx) => { centers[k * 3] = lab[idx * 3]; centers[k * 3 + 1] = lab[idx * 3 + 1]; centers[k * 3 + 2] = lab[idx * 3 + 2]; };
  setC(0, sample[Math.floor(rnd() * S)]);
  const minD = new Float64Array(S).fill(Infinity);
  for (let k = 1; k < K; k++) {
    let total = 0;
    for (let s = 0; s < S; s++) {
      const i = sample[s];
      const dl = lab[i * 3] - centers[(k - 1) * 3], da = lab[i * 3 + 1] - centers[(k - 1) * 3 + 1], db = lab[i * 3 + 2] - centers[(k - 1) * 3 + 2];
      const d = dl * dl + da * da + db * db;
      if (d < minD[s]) minD[s] = d;
      total += minD[s];
    }
    let t = rnd() * total, pick = S - 1;
    for (let s = 0; s < S; s++) { t -= minD[s]; if (t <= 0) { pick = s; break; } }
    setC(k, sample[pick]);
  }
  const sums = new Float64Array(K * 3), cnt = new Float64Array(K);
  for (let it = 0; it < 12; it++) {
    sums.fill(0); cnt.fill(0);
    for (let s = 0; s < S; s++) {
      const i = sample[s];
      const L = lab[i * 3], A = lab[i * 3 + 1], B = lab[i * 3 + 2];
      let best = 0, bd = Infinity;
      for (let k = 0; k < K; k++) {
        const dl = L - centers[k * 3], da = A - centers[k * 3 + 1], db = B - centers[k * 3 + 2];
        const d = dl * dl + da * da + db * db;
        if (d < bd) { bd = d; best = k; }
      }
      sums[best * 3] += L; sums[best * 3 + 1] += A; sums[best * 3 + 2] += B; cnt[best]++;
    }
    for (let k = 0; k < K; k++) {
      if (cnt[k] > 0) {
        centers[k * 3] = sums[k * 3] / cnt[k]; centers[k * 3 + 1] = sums[k * 3 + 1] / cnt[k]; centers[k * 3 + 2] = sums[k * 3 + 2] / cnt[k];
      } else setC(k, sample[Math.floor(rnd() * S)]);
    }
  }
  const labels = new Uint8Array(N);
  const rs = new Float64Array(K), gs = new Float64Array(K), bs = new Float64Array(K), cs = new Float64Array(K);
  for (let i = 0; i < N; i++) {
    const L = lab[i * 3], A = lab[i * 3 + 1], B = lab[i * 3 + 2];
    let best = 0, bd = Infinity;
    for (let k = 0; k < K; k++) {
      const dl = L - centers[k * 3], da = A - centers[k * 3 + 1], db = B - centers[k * 3 + 2];
      const d = dl * dl + da * da + db * db;
      if (d < bd) { bd = d; best = k; }
    }
    labels[i] = best;
    rs[best] += orig[i * 4]; gs[best] += orig[i * 4 + 1]; bs[best] += orig[i * 4 + 2]; cs[best]++;
  }
  const palette = [];
  for (let k = 0; k < K; k++) {
    if (cs[k] === 0) palette.push([centers[k * 3], 128, 128]);
    else palette.push([rs[k] / cs[k], gs[k] / cs[k], bs[k] / cs[k]]);
  }
  return { labels, palette };
}

/* filtro de maioria 3x3 para tirar ruído */
function modeFilter(labels, w, h) {
  const out = new Uint8Array(labels.length);
  const nb = new Uint8Array(9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          nb[n++] = labels[yy * w + Math.min(w - 1, Math.max(0, x + dx))];
        }
      }
      let best = labels[i], bc = 0;
      for (let a = 0; a < 9; a++) {
        let c = 0;
        for (let b = 0; b < 9; b++) if (nb[b] === nb[a]) c++;
        if (c > bc || (c === bc && nb[a] === labels[i])) { bc = c; best = nb[a]; }
      }
      out[i] = best;
    }
  }
  return out;
}

/* ---------- componentes conexos ---------- */
function components(labels, w, h) {
  const N = w * h;
  const comp = new Int32Array(N).fill(-1);
  const stack = new Int32Array(N);
  const pal = [], area = [];
  let n = 0;
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0) continue;
    const l = labels[i];
    let sp = 0, cnt = 0;
    stack[sp++] = i; comp[i] = n;
    while (sp) {
      const p = stack[--sp]; cnt++;
      const x = p % w;
      if (x > 0 && comp[p - 1] < 0 && labels[p - 1] === l) { comp[p - 1] = n; stack[sp++] = p - 1; }
      if (x < w - 1 && comp[p + 1] < 0 && labels[p + 1] === l) { comp[p + 1] = n; stack[sp++] = p + 1; }
      if (p >= w && comp[p - w] < 0 && labels[p - w] === l) { comp[p - w] = n; stack[sp++] = p - w; }
      if (p < N - w && comp[p + w] < 0 && labels[p + w] === l) { comp[p + w] = n; stack[sp++] = p + w; }
    }
    pal.push(l); area.push(cnt); n++;
  }
  return { comp, n, pal, area };
}

/* distância (em px) até a borda da região; chanfro 3-4 */
function distTransform(comp, w, h) {
  const N = w * h, INF = 1e9;
  const d = new Int32Array(N);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, c = comp[i];
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
        comp[i - 1] !== c || comp[i + 1] !== c || comp[i - w] !== c || comp[i + w] !== c;
      d[i] = edge ? 0 : INF;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x; let v = d[i];
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, d[i - 1] + 3);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 3);
        if (x > 0) v = Math.min(v, d[i - w - 1] + 4);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4);
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; let v = d[i];
      if (v === 0) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 3);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4);
        if (x > 0) v = Math.min(v, d[i + w - 1] + 4);
      }
      d[i] = v;
    }
  }
  return d; // dividir por 3 para obter pixels
}

/* funde regiões pequenas/finas demais para caber um número legível */
function simplify(labels, w, h, palLab, { minArea, rMin, thinKeep = 0, maxPasses = 60 }) {
  for (let pass = 0; pass < maxPasses; pass++) {
    const { comp, n, pal, area } = components(labels, w, h);
    const dt = distTransform(comp, w, h);
    const maxd = new Float32Array(n);
    for (let i = 0; i < comp.length; i++) if (dt[i] > maxd[comp[i]]) maxd[comp[i]] = dt[i];
    const small = new Uint8Array(n);
    let nSmall = 0;
    for (let c = 0; c < n; c++) {
      const thin = maxd[c] / 3 + 0.5 < rMin;
      // fina mas comprida (haste, galho, contorno) é detalhe: só some se for pequena também
      if (area[c] < minArea || (thin && area[c] < minArea * thinKeep)) { small[c] = 1; nSmall++; }
    }
    if (!nSmall || nSmall === n) break;
    // só as ~metade mais fina de cada vez: evita vai-e-volta entre duas regiões pequenas
    const ds = [];
    for (let c = 0; c < n; c++) if (small[c]) ds.push(maxd[c] + area[c] * 1e-6);
    ds.sort((a, b) => a - b);
    const cut = ds[Math.ceil(ds.length / 2) - 1];
    for (let c = 0; c < n; c++) if (small[c] && maxd[c] + area[c] * 1e-6 > cut) small[c] = 0;
    const nb = new Array(n);
    const rec = (a, b) => {
      if (!small[a]) return;
      const m = nb[a] || (nb[a] = new Map());
      m.set(pal[b], (m.get(pal[b]) || 0) + 1);
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x, c = comp[i];
        if (x < w - 1 && comp[i + 1] !== c) { rec(c, comp[i + 1]); rec(comp[i + 1], c); }
        if (y < h - 1 && comp[i + w] !== c) { rec(c, comp[i + w]); rec(comp[i + w], c); }
      }
    }
    const palArea = new Float64Array(palLab.length);
    for (let c = 0; c < n; c++) palArea[pal[c]] += area[c];
    const newPal = new Int16Array(n).fill(-1);
    for (let c = 0; c < n; c++) {
      if (!small[c] || !nb[c]) continue;
      let best = -1, bs = -1;
      for (const [p, count] of nb[c]) {
        let s = count / (1 + deltaE(palLab[pal[c]], palLab[p]) / 25);
        if (pass >= 12) s = count * palArea[p]; // evita vai-e-volta: vence a cor mais presente
        if (s > bs) { bs = s; best = p; }
      }
      newPal[c] = best;
    }
    let changed = false;
    for (let i = 0; i < comp.length; i++) {
      const np = newPal[comp[i]];
      if (np >= 0 && labels[i] !== np) { labels[i] = np; changed = true; }
    }
    if (!changed) break;
  }
  return labels;
}

/* ---------- API principal ---------- */
export function generate(rgba, w, h, params) {
  const { K, blur = 0, rMin: rMinFrac, minArea: minAreaFrac, modePasses = 2, thinKeep = 0 } = params;
  if (params.enhance) rgba = enhance(rgba, w, h, params.enhance);
  let work = rgba;
  if (blur > 0) work = boxBlur(boxBlur(rgba, w, h, blur), w, h, blur);
  const q = quantize(work, rgba, w, h, K);
  let labels = q.labels;
  for (let i = 0; i < modePasses; i++) labels = modeFilter(labels, w, h);
  const palLab = q.palette.map((c) => srgb2lab(c[0], c[1], c[2]));
  const rMin = Math.max(thinKeep ? 2 : 3, rMinFrac * w);
  labels = simplify(labels, w, h, palLab, { minArea: minAreaFrac * w * h, rMin, thinKeep, maxPasses: thinKeep ? 30 : 60 });

  // regiões finais e posição dos números
  const { comp, n, pal, area } = components(labels, w, h);
  const dt = distTransform(comp, w, h);
  const best = new Float32Array(n), bx = new Int32Array(n), by = new Int32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, c = comp[i];
      if (dt[i] > best[c]) { best[c] = dt[i]; bx[c] = x; by[c] = y; }
    }
  }
  // renumera a paleta: só cores usadas, da mais clara para a mais escura
  const used = [...new Set(pal)];
  used.sort((a, b) => palLab[b][0] - palLab[a][0]);
  const remap = new Map(used.map((p, i) => [p, i]));
  const outLabels = new Uint8Array(labels.length);
  for (let i = 0; i < labels.length; i++) outLabels[i] = remap.get(labels[i]);
  const palette = used.map((p) => {
    const [r, g, b] = q.palette[p].map((v) => Math.round(v));
    return { r, g, b, hex: toHex(r, g, b), pixels: 0, regions: 0 };
  });
  for (let i = 0; i < outLabels.length; i++) palette[outLabels[i]].pixels++;
  const total = w * h;
  palette.forEach((p) => { p.pct = (100 * p.pixels) / total; });

  const numbers = [];
  const bigRegions = [];
  for (let c = 0; c < n; c++) {
    const r = best[c] / 3 + 0.5;
    const idx = remap.get(pal[c]);
    palette[idx].regions++;
    numbers.push({ x: bx[c] + 0.5, y: by[c] + 0.5, r, pal: idx });
    if (area[c] > total * 0.03 && r > w * 0.05) bigRegions.push({ c, r, idx });
  }
  // regiões grandes ganham o número repetido, como nos kits comerciais
  if (bigRegions.length) {
    const info = new Map(bigRegions.map((b) => [b.c, { ...b, pts: [] }]));
    const gs = Math.max(8, Math.round(w / 60));
    for (let y = gs >> 1; y < h; y += gs) {
      for (let x = gs >> 1; x < w; x += gs) {
        const i = y * w + x, e = info.get(comp[i]);
        if (e && dt[i] / 3 >= e.r * 0.55) e.pts.push({ x, y, r: dt[i] / 3 + 0.5 });
      }
    }
    for (const e of info.values()) {
      e.pts.sort((a, b) => b.r - a.r);
      const acc = [{ x: bx[e.c], y: by[e.c] }];
      const sep = Math.max(e.r * 2.2, w * 0.22);
      for (const p of e.pts) {
        if (acc.length >= 6) break;
        if (acc.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= sep)) {
          acc.push(p); numbers.push({ x: p.x + 0.5, y: p.y + 0.5, r: p.r, pal: e.idx });
        }
      }
    }
  }
  return { w, h, labels: outLabels, palette, numbers, regions: n, rMin, minFontFrac: params.minFontFrac || 0, maxFontFrac: params.maxFontFrac || 0.03, lineFrac: params.lineFrac || 1 / 800, lineColor: params.lineColor, numColor: params.numColor };
}
