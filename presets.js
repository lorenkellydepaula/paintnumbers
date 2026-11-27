// Banco de desenhos gratuitos. Cada desenho é pintado em canvas com cores chapadas
// e passa pelo MESMO conversor usado em "Criar a sua".

const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const poly = (c, col, pts) => {
  c.fillStyle = col; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
};
const circ = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const ell = (c, col, x, y, rx, ry, rot = 0) => {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill();
};
const cloud = (c, x, y, s = 1, col = '#FFFFFF') => {
  circ(c, col, x, y, 45 * s); circ(c, col, x + 60 * s, y - 22 * s, 58 * s); circ(c, col, x + 125 * s, y, 45 * s);
  rect(c, col, x, y, 125 * s, 45 * s);
};

/* ============ BÁSICO ============ */
function solEMar(c) {
  rect(c, '#9AD9F5', 0, 0, 1000, 750);
  cloud(c, 120, 140, 0.9); cloud(c, 700, 190, 0.7);
  circ(c, '#FFE9A0', 500, 400, 195);
  circ(c, '#FFC61A', 500, 400, 130);
  rect(c, '#2E86C1', 0, 420, 1000, 330);
  rect(c, '#1F6FA8', 0, 570, 1000, 180);
  rect(c, '#175A8C', 0, 680, 1000, 70);
  ell(c, '#FFE08A', 500, 455, 130, 13); ell(c, '#FFE08A', 500, 500, 85, 11); ell(c, '#FFE08A', 500, 543, 48, 10);
  poly(c, '#8B4A2B', [[690, 565], [910, 565], [865, 630], [735, 630]]);
  poly(c, '#E63946', [[815, 420], [815, 550], [895, 550]]);
  poly(c, '#FFFFFF', [[785, 440], [785, 550], [705, 550]]);
}

function flor(c) {
  rect(c, '#FFF3C4', 0, 0, 800, 1000);
  circ(c, '#FFD54F', 100, 100, 62);
  cloud(c, 470, 90, 0.9, '#FFFFFF');
  poly(c, '#7CB342', [[0, 830], [260, 780], [540, 820], [800, 770], [800, 1000], [0, 1000]]);
  rect(c, '#2E7D32', 385, 480, 30, 380);
  ell(c, '#43A047', 300, 700, 95, 38, -0.5);
  ell(c, '#43A047', 505, 640, 95, 38, 0.5);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    ell(c, k % 2 ? '#F8BBD0' : '#F06292', 400 + Math.cos(a) * 135, 380 + Math.sin(a) * 135, 88, 46, a);
  }
  circ(c, '#6D4C41', 400, 380, 86);
  circ(c, '#FFB300', 400, 380, 46);
}

function casinha(c) {
  rect(c, '#8FD3F4', 0, 0, 1000, 800);
  circ(c, '#FFD93D', 860, 130, 72);
  cloud(c, 120, 130, 0.9); cloud(c, 520, 90, 0.7);
  rect(c, '#6BBF59', 0, 560, 1000, 240);
  poly(c, '#D7C3A1', [[440, 600], [560, 600], [680, 800], [320, 800]]);
  rect(c, '#8D6E63', 620, 150, 54, 130);
  rect(c, '#FFE0B2', 250, 360, 500, 240);
  poly(c, '#C0392B', [[205, 365], [795, 365], [655, 215], [345, 215]]);
  rect(c, '#795548', 450, 440, 100, 160);
  rect(c, '#4FC3F7', 295, 425, 105, 90); rect(c, '#4FC3F7', 600, 425, 105, 90);
  rect(c, '#6D4C41', 100, 450, 36, 140);
  circ(c, '#2E7D32', 118, 400, 95); circ(c, '#43A047', 150, 340, 55);
  rect(c, '#6D4C41', 880, 470, 30, 120);
  circ(c, '#2E7D32', 895, 430, 70);
}

/* ============ MÉDIO ============ */
function montanhas(c) {
  rect(c, '#7E6BB3', 0, 0, 1000, 110);
  rect(c, '#B68AC9', 0, 110, 1000, 90);
  rect(c, '#F4A6A0', 0, 200, 1000, 90);
  rect(c, '#FFD08A', 0, 290, 1000, 140);
  circ(c, '#FFF1B8', 700, 330, 72);
  poly(c, '#5E4B8B', [[0, 420], [120, 300], [230, 380], [380, 230], [520, 390], [640, 300], [780, 400], [900, 310], [1000, 380], [1000, 470], [0, 470]]);
  poly(c, '#F3E9FF', [[380, 230], [342, 284], [366, 272], [382, 292], [402, 270], [422, 284]]);
  poly(c, '#F3E9FF', [[120, 300], [90, 342], [112, 332], [124, 348], [140, 330], [154, 344]]);
  poly(c, '#F3E9FF', [[900, 310], [870, 352], [892, 342], [904, 358], [922, 340], [938, 354]]);
  poly(c, '#2F5D62', [[0, 520], [150, 430], [300, 500], [450, 440], [600, 520], [750, 450], [900, 510], [1000, 470], [1000, 570], [0, 570]]);
  for (let i = 0; i < 17; i++) {
    const x = i * 62 + 24, h = 80 + ((i * 37) % 32);
    poly(c, i % 2 ? '#1E4D2B' : '#2D6A3E', [[x, 575 - h], [x - 30, 575], [x + 30, 575]]);
  }
  rect(c, '#3A7CA5', 0, 575, 1000, 175);
  rect(c, '#2C628A', 0, 650, 1000, 100);
  ell(c, '#FFD9A0', 700, 610, 90, 11); ell(c, '#FFD9A0', 700, 645, 60, 9); ell(c, '#FFD9A0', 700, 680, 32, 8);
  poly(c, '#3B2F2F', [[0, 750], [0, 685], [190, 720], [340, 750]]);
  poly(c, '#3B2F2F', [[1000, 750], [1000, 700], [830, 725], [690, 750]]);
}

function borboleta(c) {
  rect(c, '#E8F5E9', 0, 0, 800, 1000);
  const flower = (x, y, col) => {
    for (let k = 0; k < 5; k++) { const a = (k * 2 * Math.PI) / 5; circ(c, col, x + Math.cos(a) * 50, y + Math.sin(a) * 50, 40); }
    circ(c, '#FFEB3B', x, y, 28);
  };
  flower(120, 880, '#F48FB1'); flower(690, 860, '#CE93D8'); flower(110, 150, '#90CAF9'); flower(700, 140, '#FFCC80');
  for (const s of [-1, 1]) {
    ell(c, '#4A148C', 400 + s * 190, 380, 225, 152, s * -0.5);
    ell(c, '#4A148C', 400 + s * 140, 610, 162, 122, s * 0.5);
  }
  for (const s of [-1, 1]) {
    ell(c, '#FF8F00', 400 + s * 190, 380, 195, 125, s * -0.5);
    ell(c, '#FFC107', 400 + s * 200, 375, 125, 76, s * -0.5);
    circ(c, '#7E57C2', 400 + s * 225, 365, 38);
    ell(c, '#F06292', 400 + s * 140, 610, 135, 95, s * 0.5);
    ell(c, '#F8BBD0', 400 + s * 145, 612, 82, 52, s * 0.5);
    circ(c, '#26C6DA', 400 + s * 165, 625, 26);
  }
  ell(c, '#3E2723', 400, 520, 28, 160);
  circ(c, '#3E2723', 400, 345, 36);
}

function girassol(c) {
  rect(c, '#BFE9FF', 0, 0, 800, 1000);
  cloud(c, 90, 110, 0.8); cloud(c, 520, 160, 0.7);
  poly(c, '#9CCC65', [[0, 760], [300, 700], [600, 740], [800, 690], [800, 820], [0, 820]]);
  poly(c, '#7CB342', [[0, 840], [250, 780], [520, 820], [800, 760], [800, 1000], [0, 1000]]);
  rect(c, '#2E7D32', 385, 480, 30, 420);
  ell(c, '#43A047', 295, 770, 105, 40, -0.6);
  ell(c, '#66BB6A', 505, 700, 105, 40, 0.6);
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI * 2) / 24;
    ell(c, k % 2 ? '#FFA000' : '#FFC107', 400 + Math.cos(a) * 190, 380 + Math.sin(a) * 190, 82, 34, a);
  }
  circ(c, '#795548', 400, 380, 150);
  circ(c, '#5D4037', 400, 380, 112);
  circ(c, '#4E342E', 400, 380, 72);
  circ(c, '#3E2723', 400, 380, 32);
}

/* ============ DIFÍCIL ============ */
const MPAL = ['#F72585', '#B5179E', '#7209B7', '#3A0CA3', '#4361EE', '#4CC9F0', '#2EC4B6', '#80ED99', '#FFD93D', '#FF9F1C', '#FF5D8F', '#FFFFFF'];
function mandala(c) {
  rect(c, '#14123A', 0, 0, 1000, 1000);
  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const R = 480 - i * 70, n = [26, 24, 20, 18, 14, 12][i];
    circ(c, MPAL[(i * 2 + 3) % MPAL.length], 500, 500, R);
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n + i * 0.12;
      const d = R - 36;
      ell(c, MPAL[(i * 2 + (k % 2 ? 1 : 5)) % MPAL.length], 500 + Math.cos(a) * d, 500 + Math.sin(a) * d, 34, Math.min(24, Math.PI * d / n * 0.8), a);
      circ(c, MPAL[(i * 2 + 8) % MPAL.length], 500 + Math.cos(a + Math.PI / n) * (R - 4), 500 + Math.sin(a + Math.PI / n) * (R - 4), 13);
    }
  }
  const pts = [];
  for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12, r = k % 2 ? 62 : 125; pts.push([500 + Math.cos(a) * r, 500 + Math.sin(a) * r]); }
  poly(c, '#FFD93D', pts);
  circ(c, '#F72585', 500, 500, 52);
  circ(c, '#FFFFFF', 500, 500, 24);
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function vitral(c) {
  const W = 800, G = 9, cell = W / G, rnd = mulberry32(11);
  const sites = [];
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    sites.push([(gx + 0.5 + (rnd() - 0.5) * 0.8) * cell, (gy + 0.5 + (rnd() - 0.5) * 0.8) * cell]);
  }
  const colors = ['#E63946', '#F4A261', '#FFD166', '#80ED99', '#2A9D8F', '#4CC9F0', '#4361EE', '#7209B7', '#F72585', '#FF9F1C', '#06D6A0', '#9B5DE5', '#00BBF9', '#FFFFFF'];
  const col = new Array(sites.length).fill(-1);
  sites.forEach((s, i) => {
    const used = new Set();
    sites.forEach((t, j) => { if (j !== i && col[j] >= 0 && Math.hypot(s[0] - t[0], s[1] - t[1]) < cell * 1.9) used.add(col[j]); });
    const free = colors.map((_, k) => k).filter((k) => !used.has(k));
    col[i] = free[Math.floor(rnd() * free.length)];
  });
  const img = c.createImageData(W, W);
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      let b = 0, bd = Infinity;
      for (let k = 0; k < sites.length; k++) {
        const dx = x - sites[k][0], dy = y - sites[k][1], d = dx * dx + dy * dy;
        if (d < bd) { bd = d; b = k; }
      }
      const h = colors[col[b]], o = (y * W + x) * 4;
      img.data[o] = parseInt(h.slice(1, 3), 16); img.data[o + 1] = parseInt(h.slice(3, 5), 16);
      img.data[o + 2] = parseInt(h.slice(5, 7), 16); img.data[o + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
}

function cidade(c) {
  const bands = ['#2B1B5A', '#5B2A86', '#9B3D9C', '#E0556E', '#FF8A5B', '#FFC15E'];
  bands.forEach((b, i) => rect(c, b, 0, i * 95, 1000, 96));
  circ(c, '#FFE6A7', 520, 540, 150);
  const bcol = ['#1F1B3B', '#2C2A5A', '#3A2F6B', '#14122B'];
  const specs = [[0, 120, 230], [120, 100, 330], [220, 140, 190], [360, 110, 300], [470, 130, 220], [600, 100, 340], [700, 150, 250], [850, 150, 310]];
  specs.forEach(([x, w, h], i) => {
    const top = 560 - h;
    rect(c, bcol[i % 4], x, top, w, h);
    for (let wy = top + 22; wy + 32 < 548; wy += 48) {
      for (let wx = x + 16; wx + 24 < x + w - 8; wx += 36) {
        if (((wx * 7 + wy * 3 + i) | 0) % 5 !== 0) rect(c, '#FFD166', wx, wy, 24, 32);
      }
    }
  });
  rect(c, '#1B3A5C', 0, 560, 1000, 240);
  rect(c, '#14263F', 0, 700, 1000, 100);
  ell(c, '#FF8A5B', 520, 600, 170, 12); ell(c, '#FFC15E', 520, 640, 120, 11); ell(c, '#FF8A5B', 520, 680, 70, 10);
  ell(c, '#FFC15E', 520, 735, 90, 11); ell(c, '#E0556E', 520, 775, 50, 9);
}

export const PRESETS = [
  { id: 'sol-e-mar', level: 'basico', title: 'Sol e Mar', w: 1000, h: 750, K: 10, draw: solEMar },
  { id: 'flor', level: 'basico', title: 'Flor Rosa', w: 800, h: 1000, K: 10, draw: flor },
  { id: 'casinha', level: 'basico', title: 'Casinha no Campo', w: 1000, h: 800, K: 11, draw: casinha },
  { id: 'montanhas', level: 'medio', title: 'Montanhas e Lago', w: 1000, h: 750, K: 15, draw: montanhas },
  { id: 'borboleta', level: 'medio', title: 'Borboleta', w: 800, h: 1000, K: 13, draw: borboleta },
  { id: 'girassol', level: 'medio', title: 'Girassol', w: 800, h: 1000, K: 14, draw: girassol },
  { id: 'mandala', level: 'dificil', title: 'Mandala', w: 1000, h: 1000, K: 17, draw: mandala },
  { id: 'vitral', level: 'dificil', title: 'Vitral Colorido', w: 800, h: 800, K: 14, draw: vitral },
  { id: 'cidade', level: 'dificil', title: 'Cidade ao Entardecer', w: 1000, h: 800, K: 18, draw: cidade },
];

/** Desenha o preset num canvas criado por mk(w,h) e devolve o canvas. */
export function drawPreset(p, mk) {
  const cv = mk(p.w, p.h);
  p.draw(cv.getContext('2d'));
  return cv;
}
