import { generate, LEVELS, ENHANCE_DEFAULT } from './core.js';
import { renderLineArt, renderPreview } from './render.js';
import { CATALOGS, suggest } from './paints.js';
import { PRESETS, drawPreset } from './presets.js';

const EMAIL = 'lorenkellydepaula@gmail.com';
const PIX_KEY = '934890fd-f757-4745-a609-48dea7ce1cee';
const PAPERS = { A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 }, A2: { w: 420, h: 594 } };

let community = [];
const normItem = (it) => ({ ...it, community: true, src: '/api/bank?img=' + it.id });
const allItems = () => [...community, ...PRESETS];
const findItem = (id) => allItems().find((x) => x.id === id);
function rerender() {
  ['#exFilters', '#dlFilters'].forEach((sel) => { const b = $(sel + ' [aria-pressed="true"]'); if (b) b.click(); });
  const c = $('#statCount'); if (c) c.textContent = allItems().length;
}
function addCommunity(item) { community.unshift(normItem(item)); rerender(); }
async function loadCommunity() {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('/api/bank', { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) return;
    const j = await r.json();
    community = (j.items || []).map(normItem); rerender();
  } catch { /* sem servidor (ex.: arquivo aberto direto): só os desenhos do banco fixo */ }
}
async function submitToBank({ title, level, K, original }) {
  const m = Math.min(1, 1800 / Math.max(original.width, original.height));
  const c = mk(Math.round(original.width * m), Math.round(original.height * m));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(original, 0, 0, c.width, c.height);
  const r = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, level, K, image: c.toDataURL('image/jpeg', 0.86) }) });
  if (!r.ok) throw new Error('submit ' + r.status);
  return (await r.json()).item;
}

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tick = () => new Promise((r) => setTimeout(r, 30));
const levelTag = (l) => `<span class="tag ${l}">${LEVELS[l].label}</span>`;
const LEVEL_KEYS = ['basico', 'medio', 'dificil'];

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- geração e cache dos desenhos prontos ---------- */
const presetCache = new Map();
function processSource(src, sw, sh, level, K) {
  const L = LEVELS[level];
  let s = L.side / Math.max(sw, sh);
  s = s > 1 ? Math.min(s, L.upscale || 1) : s; // fotos pequenas ganham resolução no nível Detalhado
  const w = Math.max(50, Math.round(sw * s)), h = Math.max(50, Math.round(sh * s));
  const cv = mk(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const res = generate(img.data, w, h, { ...L, K, enhance: L.enhance || ENHANCE_DEFAULT });
  return { res, original: cv };
}
async function runPreset(p) {
  if (presetCache.has(p.id)) return presetCache.get(p.id);
  await tick();
  let out;
  if (p.community) {
    const r = await fetch(p.src);
    if (!r.ok) throw new Error('imagem indisponível');
    const bmp = await createImageBitmap(await r.blob());
    out = processSource(bmp, bmp.width, bmp.height, p.level, p.K);
  } else {
    const cv = drawPreset(p, mk);
    const img = cv.getContext('2d').getImageData(0, 0, p.w, p.h);
    const res = generate(img.data, p.w, p.h, { ...LEVELS[p.level], K: p.K, blur: 0 });
    out = { res, original: cv };
  }
  presetCache.set(p.id, out);
  return out;
}

const thumbCache = new Map();
function thumbFor(p) {
  if (thumbCache.has(p.id)) return thumbCache.get(p.id);
  const cv = drawPreset(p, mk);
  const t = mk(400, 300);
  const ctx = t.getContext('2d');
  ctx.fillStyle = '#f4ead7'; ctx.fillRect(0, 0, 400, 300);
  const s = Math.min(400 / p.w, 300 / p.h);
  ctx.drawImage(cv, (400 - p.w * s) / 2, (300 - p.h * s) / 2, p.w * s, p.h * s);
  const url = t.toDataURL('image/jpeg', 0.85);
  thumbCache.set(p.id, url);
  return url;
}
function fillThumbs(root) {
  const imgs = $$('img[data-thumb]', root).filter((i) => !i.dataset.done);
  const next = () => {
    const img = imgs.shift();
    if (!img) return;
    const p = PRESETS.find((x) => x.id === img.dataset.thumb);
    img.src = thumbFor(p); img.dataset.done = '1';
    setTimeout(next, 8);
  };
  setTimeout(next, 8);
}

/* ---------- mailto ---------- */
const mailtoSuggest = () => `mailto:${EMAIL}?subject=${encodeURIComponent('Sugestão de imagem para o banco gratuito')}&body=${encodeURIComponent('Olá! Quero sugerir uma imagem para o banco gratuito.\n\nNível sugerido (básico, médio ou difícil):\nTítulo / descrição:\n\n(Anexe a imagem.)\nConfirmo que sou o(a) autor(a) da imagem ou que ela é livre de direitos autorais e posso autorizar o uso no projeto.')}`;
const mailtoBank = ({ title, level, fileName }) => `mailto:${EMAIL}?subject=${encodeURIComponent('Sugestão de imagem para o banco gratuito' + (title ? ': ' + title : ''))}&body=${encodeURIComponent(`Olá! Quero sugerir esta imagem para o banco gratuito.\n\nTítulo: ${title || '(sem título)'}\nNível sugerido: ${level}\nArquivo: ${fileName || '(anexe a imagem)'}\n\n(Anexe a imagem a este e-mail.)\nConfirmo que sou o(a) autor(a) da imagem ou que ela é livre de direitos autorais e posso autorizar o uso no projeto.`)}`;
const mailtoContact = () => `mailto:${EMAIL}?subject=${encodeURIComponent('Contato — Pinte por Números')}`;

/* ---------- cartão de desenho ---------- */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const ICON_DL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>';
function presetCard(p) {
  const img = p.community
    ? `<img class="thumb" loading="lazy" alt="${esc(p.title)}" src="${p.src}">`
    : `<img class="thumb" data-thumb="${p.id}" alt="${esc(p.title)}" src="${BLANK}">`;
  return `<article class="card">
    <button class="tw" type="button" data-open="${p.id}" aria-label="Abrir ${esc(p.title)}">
      ${img}<span class="hov">Ver e pintar</span>${p.community ? '<span class="badge">Comunidade</span>' : ''}
    </button>
    <div class="pad">${levelTag(p.level)}
      <h3>${esc(p.title)}</h3>
      <div class="meta">~${p.K} cores · papel ${LEVELS[p.level].paper}</div>
      <div class="row">
        <button class="btn small" type="button" data-open="${p.id}">Pintar / imprimir</button>
        <button class="btn small ghost" type="button" data-dl="${p.id}">${ICON_DL} PNG</button>
      </div>
    </div></article>`;
}

/* ---------- carrossel ---------- */
function initCarousel(root) {
  const track = $('.car-track', root), dotsEl = $('.dots', root);
  const [prev, next] = $$('.car-arrows button', root);
  const slides = () => [...track.children];
  const step = () => { const s = slides()[0]; return s ? s.getBoundingClientRect().width + 20 : 300; };
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= max;
    const idx = Math.round(track.scrollLeft / step());
    $$('button', dotsEl).forEach((d, i) => d.classList.toggle('on', i === idx));
  };
  const buildDots = () => {
    dotsEl.innerHTML = slides().map((_, i) => `<button type="button" aria-label="Ir para o item ${i + 1}"></button>`).join('');
    $$('button', dotsEl).forEach((d, i) => (d.onclick = () => track.scrollTo({ left: i * step() })));
    update();
  };
  prev.onclick = () => track.scrollBy({ left: -step() });
  next.onclick = () => track.scrollBy({ left: step() });
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step() }); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step() }); }
  });
  addEventListener('resize', update);
  return { set(html) { track.innerHTML = html; track.scrollTo({ left: 0, behavior: 'auto' }); buildDots(); fillThumbs(track); } };
}

function filterBar(el, onPick, withAll = true) {
  const opts = [...(withAll ? [['todos', 'Todos']] : []), ...Object.keys(LEVELS).map((l) => [l, LEVELS[l].label])];
  el.innerHTML = opts.map(([k, t]) => `<button type="button" class="chipbtn" data-f="${k}" aria-pressed="false">${t}</button>`).join('');
  const set = (k) => { $$('button', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === k))); onPick(k); };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) set(b.dataset.f); });
  set('todos');
  return set;
}

/* ---------- hero: comparador ---------- */
async function initCompare() {
  const p = PRESETS.find((x) => x.id === 'girassol');
  const stage = $('#cmpStage'), handle = $('#cmpHandle');
  try {
    const { res } = await runPreset(p);
    const sc = Math.min(1.6, 1000 / Math.max(res.w, res.h));
    const a = renderLineArt(res, sc, mk).canvas, b = renderPreview(res, sc, mk);
    const c1 = mk(a.width, a.height); c1.getContext('2d').drawImage(a, 0, 0);
    const c2 = mk(b.width, b.height); c2.getContext('2d').drawImage(b, 0, 0); c2.classList.add('top-c');
    stage.insertBefore(c1, stage.firstChild); stage.insertBefore(c2, c1.nextSibling);
    $('#cmpSkel').remove();
    const setPos = (pct) => { pct = Math.max(0, Math.min(100, pct)); c2.style.clipPath = `inset(0 0 0 ${pct}%)`; handle.style.left = pct + '%'; };
    setPos(50);
    let drag = false;
    const move = (e) => { const r = stage.getBoundingClientRect(); setPos(((e.clientX - r.left) / r.width) * 100); };
    stage.addEventListener('pointerdown', (e) => { drag = true; stage.setPointerCapture(e.pointerId); move(e); });
    stage.addEventListener('pointermove', (e) => { if (drag) move(e); });
    stage.addEventListener('pointerup', () => (drag = false));
    stage.addEventListener('pointercancel', () => (drag = false));
    // pequena animação de convite
    let t = 0; const anim = setInterval(() => { t += 0.12; setPos(50 + Math.sin(t) * 30); if (t > 6.3) { clearInterval(anim); setPos(50); } }, 30);
    stage.addEventListener('pointerdown', () => clearInterval(anim), { once: true });
  } catch (e) { console.error(e); const s = $('#cmpSkel'); if (s) s.textContent = 'Exemplo indisponível'; }
}

/* ---------- passo a passo ---------- */
const I = {
  pick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/></svg>',
  num: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 9.5 12 8v8"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/></svg>',
  paint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20c3 0 4-1.5 4-3a2.5 2.5 0 0 0-2.5-2.5C4 14.5 4 16 4 17.5V20Zm5-6 9-9a2.1 2.1 0 0 1 3 3l-9 9"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
};
const STEPS = {
  pronto: [
    [I.pick, 'Escolha um desenho', 'Na seção <a href="#exemplos">Exemplos</a>, navegue pelo carrossel ou filtre por nível e clique no desenho que gostar.'],
    [I.num, 'Veja o numerado', 'Alterne entre desenho numerado, resultado final e gabarito de cores com sugestões de tinta e mistura.'],
    [I.print, 'Baixe ou imprima', 'Escolha o papel (A4, A3 ou A2), baixe o PNG ou use “Imprimir / Salvar PDF”. Imprima em 100%.'],
    [I.paint, 'Pinte!', 'Siga o gabarito: cada número tem uma cor. Comece pelas áreas claras e termine pelos detalhes.'],
  ],
  meu: [
    [I.up, 'Envie a imagem', 'Na seção <a href="#criar">Criar a sua</a>, toque na área pontilhada ou arraste uma foto. Ela não sai do seu aparelho.'],
    [I.sliders, 'Ajuste o detalhe', 'Escolha o nível e o número de cores. Menos cores deixam a pintura mais simples.'],
    [I.num, 'Confira o resultado', 'O site traça as regiões, coloca os números e monta o gabarito de cores.'],
    [I.print, 'Imprima e pinte', 'Baixe, imprima em 100% e pinte seguindo as sugestões de tinta do gabarito.'],
  ],
};
function renderSteps(mode) {
  $('#steps').innerHTML = STEPS[mode].map(([ico, h, p]) => `<li><div class="ico">${ico}</div><h3>${h}</h3><p>${p}</p></li>`).join('');
}

/* ---------- materiais ---------- */
const MATERIAIS = [
  ['Tinta comum', ['#e4572e', '#f4b942', '#1b998b'], 'Tinta de parede ou látex', 'Ótima para telas grandes e murais. As cores são misturadas com branco ou preto, e o gabarito indica a proporção aproximada.', 'Papel/tela firme'],
  ['Acrilex', ['#c0392b', '#2e86c1', '#f1c40f'], 'Tinta acrílica e guache escolar', 'Fácil de encontrar em papelaria. O gabarito sugere a cor mais próxima do catálogo e quanto misturar quando não houver.', 'Papel 180–240 g/m²'],
  ['Guache', ['#8e44ad', '#16a085', '#e67e22'], 'Cobertura boa, seca fosco', 'Perfeito para crianças e iniciantes. Lave os pincéis entre as cores e teste a mistura numa folha à parte.', 'Papel 180–240 g/m²'],
  ['Pincéis', ['#5b3a6b', '#25222b', '#a3361b'], 'Chato e redondo', 'Básico: chato nº 10–12 e redondo nº 6. Médio: chato nº 8–10 e redondo nº 4 e 2. Difícil: redondo nº 2, nº 0 e um liner.', 'Escolha pelo nível'],
  ['Lápis e canetinha', ['#27ae60', '#f39c12', '#3498db'], 'Alternativa sem sujeira', 'Funcionam bem em sulfite 75–90 g/m². Use as cores do gabarito como guia e pinte do claro para o escuro.', 'Sulfite comum'],
];
const matCard = ([t, sw, sub, p, small]) => `<article class="mat"><div class="sw-row">${sw.map((c) => `<i style="background:${c}"></i>`).join('')}</div><h3>${t}</h3><strong style="color:#f6efe2">${sub}</strong><p>${p}</p><small>${small}</small></article>`;

/* ---------- download ---------- */
const scaleFor = (res) => Math.min(3, Math.max(1.5, 2200 / Math.max(res.w, res.h)));
function downloadCanvas(cv, name) {
  cv.toBlob((b) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}
async function downloadPreset(btn) {
  const p = findItem(btn.dataset.dl);
  const old = btn.innerHTML; btn.textContent = 'Gerando…'; btn.disabled = true;
  try {
    const { res } = await runPreset(p);
    downloadCanvas(renderLineArt(res, scaleFor(res), mk).canvas, `pintura-numerada-${p.id}.png`);
    toast('Download iniciado: ' + p.title);
  } catch (e) { console.error(e); toast('Não foi possível gerar o arquivo'); }
  btn.innerHTML = old; btn.disabled = false;
}

/* ---------- modal ---------- */
const modal = $('#modal'), modalBody = $('#modalBody');
let lastFocus = null;
function openModal(node) {
  lastFocus = document.activeElement;
  modalBody.innerHTML = ''; modalBody.appendChild(node);
  modal.classList.add('open'); document.body.classList.add('lock'); modal.scrollTop = 0;
  $('#modalClose').focus();
}
function closeModal() {
  modal.classList.remove('open'); document.body.classList.remove('lock'); modalBody.innerHTML = '';
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
async function openPreset(id) {
  const p = findItem(id);
  const l = document.createElement('div');
  l.innerHTML = '<div class="loading"><div class="spinner"></div>Gerando a pintura…</div>';
  openModal(l);
  try {
    const { res, original } = await runPreset(p);
    if (!modal.classList.contains('open')) return;
    modalBody.innerHTML = ''; modalBody.appendChild(buildResult({ title: p.title, level: p.level, res, original }));
  } catch (e) { console.error(e); l.innerHTML = '<div class="warn">Não foi possível gerar este desenho.</div>'; }
}
$('#modalClose').onclick = closeModal;
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

/* ---------- resultado ---------- */
function paperGeom(res, paper) {
  const P = PAPERS[paper], land = res.w > res.h;
  const pw = land ? P.h : P.w, ph = land ? P.w : P.h;
  return { pw, ph, land, mmPerPx: Math.min((pw - 20) / res.w, (ph - 20) / res.h) };
}

function legendTable(res) {
  const cats = Object.keys(CATALOGS);
  const rows = res.palette.map((p, i) => {
    const cells = cats.map((c) => {
      const s = suggest([p.r, p.g, p.b], c);
      const mixTxt = s.mix ? `+ ~${s.mix.pct}% de ${s.mix.with}` : 'use direto do pote';
      return `<td class="sugg"><span class="sw mini" style="background:${s.hex}"></span><b>${esc(s.name)}</b><small>${mixTxt} · <span class="q-${s.quality}">cor ${s.quality}</span></small></td>`;
    }).join('');
    const use = p.pct >= 15 ? 'muito' : p.pct >= 5 ? 'médio' : 'pouco';
    return `<tr><td class="num">${i + 1}</td><td><span class="sw" style="background:${p.hex}"></span><b>${p.hex}</b><br><small>RGB ${p.r}, ${p.g}, ${p.b}</small></td><td>${p.pct < 1 ? '<1' : Math.round(p.pct)}%<br><small>${use} tinta</small></td>${cells}</tr>`;
  }).join('');
  return `<div class="table-wrap"><table class="pal"><thead><tr><th>Nº</th><th>Cor / código</th><th>Área</th>${cats.map((c) => `<th>${CATALOGS[c].label}<br><span style="text-transform:none;font-weight:500">${CATALOGS[c].sub}</span></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
  <p class="fine">As cores do site são aproximações na tela: monitores e lotes de tinta variam. Compare com a cartela da loja e teste a mistura numa folha à parte. “+ % de Branco/Preto” é a proporção aproximada de mistura.</p>`;
}

function adviceHtml(res, level, paper, minFont) {
  const g = paperGeom(res, paper);
  const minMm = minFont * 0.72 * g.mmPerPx;
  const sizeCm = `${(res.w * g.mmPerPx / 10).toFixed(0)} × ${(res.h * g.mmPerPx / 10).toFixed(0)} cm`;
  const hours = Math.max(1, Math.round((res.regions * 2) / 60));
  const brush = { basico: 'chato nº 10–12 e redondo nº 6', medio: 'chato nº 8–10, redondo nº 4 e nº 2', dificil: 'redondo nº 2, nº 0 e um pincel liner/detalhe', detalhado: 'redondo nº 1, nº 0, nº 00 e um liner (detalhes bem finos)' }[level];
  const warn = minMm < 2.2 ? `<div class="warn">Os menores números ficam com ~${minMm.toFixed(1)} mm de altura. Se for difícil de enxergar, escolha um papel maior ou um nível mais simples.</div>` : '';
  return `<ul>
    <li><b>Tamanho:</b> arte impressa em ${sizeCm} no papel ${paper} (${g.land ? 'paisagem' : 'retrato'}). Menor número: ~${minMm.toFixed(1)} mm.</li>
    <li><b>Papel:</b> sulfite 75–90 g/m² serve para lápis de cor e canetinha. Para <b>guache ou acrílica</b>, prefira papel de 180–240 g/m² (Canson, Color Plus, cartão) para não enrugar.</li>
    <li><b>Sua impressora não aceita papel grosso?</b> Imprima em sulfite e transfira o contorno com papel carbono para tela ou papel grosso.</li>
    <li><b>Na hora de imprimir:</b> tamanho real (100%), sem “ajustar à página”, qualidade alta, preto e branco, margens mínimas.</li>
    <li><b>Pincéis:</b> ${brush}.</li>
    <li><b>Tempo estimado:</b> cerca de ${hours} h (${res.regions} regiões).</li></ul>${warn}`;
}

function buildResult({ title, level, res, original, custom, file, K }) {
  const state = { paper: LEVELS[level].paper };
  const line = renderLineArt(res, scaleFor(res), mk);
  const prev = renderPreview(res, scaleFor(res), mk);
  const el = document.createElement('div');
  el.className = 'result';
  el.innerHTML = `<h2>${esc(title)}</h2>
    <div class="chips"><span class="chip">${res.palette.length} cores</span><span class="chip">${res.regions} regiões</span>${levelTag(level)}</div>
    <div class="res-grid">
      <div>
        <div class="tabs" role="tablist">
          <button type="button" data-t="line" class="on">Desenho numerado</button>
          <button type="button" data-t="prev">Gabarito da foto</button>
          ${custom ? '<button type="button" data-t="orig">Imagem original</button>' : ''}
          <button type="button" data-role="zoom" class="zoom">🔍 Ampliar</button>
        </div>
        <div class="stage" data-role="stage"></div>
      </div>
      <aside>
        <div class="panel"><h3>Imprimir e baixar</h3>
          <label style="display:grid;gap:6px;font-weight:700;font-size:.9rem;margin-bottom:12px">Tamanho do papel
            <select data-role="paper"><option value="A4">A4 (21 × 29,7 cm)</option><option value="A3">A3 (29,7 × 42 cm)</option><option value="A2">A2 (42 × 59,4 cm) — pôster</option></select></label>
          <div class="btn-col">
            <button type="button" class="btn" data-role="print">Imprimir / Salvar PDF</button>
            <button type="button" class="btn ghost small" data-role="dlLine">Baixar desenho (PNG)</button>
            <button type="button" class="btn ghost small" data-role="dlPrev">Baixar gabarito da foto (PNG)</button>
          </div></div>
        <div class="panel" data-role="advice"></div>
        ${custom ? `<div class="panel bank"><h3>Mande para o banco gratuito</h3>
          <p class="fine" style="margin-top:0">Gostou do resultado? Publique esta imagem no banco de desenhos grátis: ela aparece <b>automaticamente nos exemplos</b> para todo mundo pintar.</p>
          <input type="text" data-role="btitle" maxlength="60" placeholder="Título (opcional)">
          <label class="chk"><input type="checkbox" data-role="own"> Sou autor(a) da imagem ou ela é livre de direitos autorais, e autorizo o uso no projeto.</label>
          <button type="button" class="btn teal small" data-role="send" disabled>Publicar nos exemplos</button>
          <p class="fine">Só publique imagens suas ou livres de direitos autorais. Imagens inadequadas serão removidas.</p></div>` : ''}
      </aside>
    </div>
    <section class="legend"><h2>Gabarito de cores</h2>${legendTable(res)}</section>`;
  const stage = $('[data-role=stage]', el);
  const show = (t) => {
    stage.innerHTML = '';
    const src = t === 'line' ? line.canvas : t === 'prev' ? prev : original;
    const c = mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0);
    stage.appendChild(c);
    $$('.tabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  };
  $$('.tabs button', el).forEach((b) => (b.onclick = () => show(b.dataset.t)));
  const paperSel = $('[data-role=paper]', el);
  paperSel.value = state.paper;
  const refresh = () => { $('[data-role=advice]', el).innerHTML = `<h3>Recomendações de impressão</h3>${adviceHtml(res, level, state.paper, line.minFont)}`; };
  paperSel.onchange = () => { state.paper = paperSel.value; refresh(); };
  $('[data-role=dlLine]', el).onclick = () => { downloadCanvas(line.canvas, 'pintura-numerada.png'); toast('Download iniciado'); };
  $('[data-role=dlPrev]', el).onclick = () => { downloadCanvas(prev, 'pintura-gabarito-da-foto.png'); toast('Download iniciado'); };
  $('[data-role=print]', el).onclick = () => {
    const g = paperGeom(res, state.paper);
    $('#page-style').textContent = `@page { size: ${g.pw}mm ${g.ph}mm; margin: 10mm; }`;
    const artH = g.ph - 22;
    const refUrl = prev.toDataURL('image/jpeg', 0.92);
    $('#print-root').innerHTML = `<section class="pp"><div class="pp-art" style="height:${artH}mm"><img alt="" src="${line.canvas.toDataURL('image/png')}"></div></section>
      <section class="pp"><h2>${esc(title)} — gabarito da foto</h2><p class="fine">Como a pintura deve ficar quando terminada. Use como guia de cores e de sombras.</p><div class="pp-art" style="height:${artH - 16}mm"><img alt="" src="${refUrl}"></div></section>
      <section class="pp"><h2>${esc(title)} — gabarito de cores</h2>${legendTable(res)}</section>`;
    setTimeout(() => window.print(), 150);
  };
  const zoomBtn = $('[data-role=zoom]', el);
  zoomBtn.onclick = () => { const z = stage.classList.toggle('zoom'); zoomBtn.textContent = z ? '🔍 Ajustar à tela' : '🔍 Ampliar'; };
  if (custom && file) {
    const own = $('[data-role=own]', el), send = $('[data-role=send]', el), bt = $('[data-role=btitle]', el);
    own.onchange = () => { send.disabled = !own.checked; };
    send.onclick = async () => {
      const info = { title: bt.value.trim(), level: LEVELS[level].label, fileName: file.name };
      const label = send.textContent;
      send.disabled = true; send.textContent = 'Publicando…';
      try {
        const item = await submitToBank({ title: info.title || 'Minha pintura', level, K: K || res.palette.length, original });
        addCommunity(item);
        send.textContent = 'Publicada ✓';
        const note = send.nextElementSibling;
        if (note) note.innerHTML = 'Pronto! Sua imagem já está nos <a href="#exemplos">exemplos</a>.';
        toast('Publicada nos exemplos!');
        return;
      } catch (e) { console.warn(e); send.disabled = false; send.textContent = label; }
      // plano B: sem servidor disponível, manda por e-mail/compartilhamento
      toast('Publicação automática indisponível. Vamos enviar por e-mail.');
      const text = `Sugestão para o banco gratuito do Pinte por Números${info.title ? ': ' + info.title : ''}. Nível sugerido: ${info.level}. Confirmo que sou o(a) autor(a) ou que a imagem é livre de direitos autorais.`;
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Sugestão de imagem — Pinte por Números', text });
          return;
        }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setTimeout(() => { location.href = mailtoBank(info); }, 600);
    };
  }
  show('line'); refresh();
  return el;
}

/* ---------- criar a sua ---------- */
function initCreate() {
  const lvl = $('#lvl'), k = $('#k'), kOut = $('#kOut'), file = $('#file'), drop = $('#drop'), out = $('#out');
  lvl.innerHTML = Object.entries(LEVELS).map(([key, v]) => `<option value="${key}" ${key === 'detalhado' ? 'selected' : ''}>${v.label}${key === 'detalhado' ? ' — como nos kits (recomendado)' : ''} (~${v.K} cores)</option>`).join('');
  k.value = LEVELS.detalhado.K; kOut.textContent = k.value;
  let current = null;
  lvl.onchange = () => { k.value = LEVELS[lvl.value].K; kOut.textContent = k.value; if (current) run(current); };
  k.oninput = () => { kOut.textContent = k.value; };
  k.onchange = () => { if (current) run(current); };
  file.onchange = () => { if (file.files[0]) { current = file.files[0]; run(current); } };
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  ['dragenter', 'dragover'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (ev) => { const f = ev.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) { current = f; run(f); } });

  async function run(f) {
    out.innerHTML = '<div class="loading"><div class="spinner"></div>Convertendo… imagens grandes podem levar alguns segundos.</div>';
    out.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await tick();
    try {
      const bmp = await createImageBitmap(f);
      await tick();
      const { res, original: cv } = processSource(bmp, bmp.width, bmp.height, lvl.value, Number(k.value));
      out.innerHTML = '<div style="height:36px"></div>';
      out.appendChild(buildResult({ title: 'Minha pintura numerada', level: lvl.value, res, original: cv, custom: true, file: f, K: Number(k.value) }));
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      console.error(e);
      out.innerHTML = '<div class="warn">Não consegui abrir essa imagem. Tente um JPG ou PNG.</div>';
    }
  }
}

/* ---------- inicialização ---------- */
function init() {
  // textos dos níveis, e-mails e Pix
  Object.keys(LEVELS).forEach((l) => { $('#lv-' + l).textContent = LEVELS[l].desc + ` Cerca de ${LEVELS[l].K} cores.`; });
  $('#pixKey').textContent = PIX_KEY;
  $$('#suggestLink, #suggestBtn').forEach((a) => (a.href = mailtoSuggest()));
  $('#contactBtn').href = mailtoContact(); $('#footMail').href = mailtoContact();
  const cm = $('#creditMail'); cm.href = mailtoContact(); cm.textContent = EMAIL;
  $('#copyPix').onclick = async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(PIX_KEY); b.textContent = 'Chave copiada!'; toast('Chave Pix copiada'); }
    catch { const r = document.createRange(); r.selectNodeContents($('#pixKey')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selecionada: copie'; }
    setTimeout(() => (b.textContent = 'Copiar chave Pix'), 2200);
  };

  // menu
  const nav = $('#nav'), menuBtn = $('#menuBtn');
  const setMenu = (o) => { nav.classList.toggle('open', o); menuBtn.setAttribute('aria-expanded', String(o)); };
  menuBtn.onclick = () => setMenu(!nav.classList.contains('open'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // topo com sombra + voltar ao topo
  const topbar = $('#top'), totop = $('#toTop');
  const onScroll = () => { topbar.classList.toggle('scrolled', scrollY > 8); totop.classList.toggle('show', scrollY > 700); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  totop.onclick = () => scrollTo({ top: 0 });

  // menu ativo por seção
  if ('IntersectionObserver' in window) {
    const links = $$('#nav a[data-s]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { const s = en.target.dataset.s; links.forEach((a) => a.classList.toggle('active', a.dataset.s === s)); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section[data-s]').forEach((s) => io.observe(s));
    const rv = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); rv.unobserve(en.target); } }), { threshold: 0.08 });
    $$('.reveal').forEach((r) => rv.observe(r));
  } else $$('.reveal').forEach((r) => r.classList.add('in'));

  // passo a passo
  renderSteps('pronto');
  $('#modeTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    $$('#modeTabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    renderSteps(b.dataset.m);
  });

  // carrossel de exemplos
  const exCar = initCarousel($('#exCar'));
  const setEx = filterBar($('#exFilters'), (f) => exCar.set(allItems().filter((p) => f === 'todos' || p.level === f).map(presetCard).join('')));
  $$('[data-filter]').forEach((a) => a.addEventListener('click', () => setEx(a.dataset.filter)));

  // carrossel de materiais
  initCarousel($('#matCar')).set(MATERIAIS.map(matCard).join(''));

  // downloads
  const grid = $('#dlGrid');
  filterBar($('#dlFilters'), (f) => { grid.innerHTML = allItems().filter((p) => f === 'todos' || p.level === f).map(presetCard).join(''); fillThumbs(grid); });

  // cliques em cartões (delegação)
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]'); if (o) { openPreset(o.dataset.open); return; }
    const d = e.target.closest('[data-dl]'); if (d) downloadPreset(d);
  });

  initCreate();
  initCompare();
  $('#statCount').textContent = allItems().length;
  loadCommunity();
}
init();
