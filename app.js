import { generate, LEVELS } from './core.js';
import { renderLineArt, renderPreview } from './render.js';
import { CATALOGS, suggest } from './paints.js';
import { PRESETS, drawPreset } from './presets.js';

const EMAIL = 'lorenkellydepaula@gmail.com';
const PIX_KEY = '934890fd-f757-4745-a609-48dea7ce1cee';
const PAPERS = { A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 }, A2: { w: 420, h: 594 } };

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tick = () => new Promise((r) => setTimeout(r, 30));
const levelTag = (l) => `<span class="tag ${l}">${LEVELS[l].label}</span>`;

/* ---------- cache de desenhos prontos ---------- */
const presetCache = new Map();
async function runPreset(p) {
  if (presetCache.has(p.id)) return presetCache.get(p.id);
  await tick();
  const cv = drawPreset(p, mk);
  const img = cv.getContext('2d').getImageData(0, 0, p.w, p.h);
  const res = generate(img.data, p.w, p.h, { ...LEVELS[p.level], K: p.K, blur: 0 });
  const out = { res, original: cv };
  presetCache.set(p.id, out);
  return out;
}

const thumbCache = new Map();
function thumbFor(p) {
  if (thumbCache.has(p.id)) return thumbCache.get(p.id);
  const cv = drawPreset(p, mk);
  const t = mk(400, 300);
  const ctx = t.getContext('2d');
  ctx.fillStyle = '#efe8da'; ctx.fillRect(0, 0, 400, 300);
  const s = Math.min(400 / p.w, 300 / p.h);
  ctx.drawImage(cv, (400 - p.w * s) / 2, (300 - p.h * s) / 2, p.w * s, p.h * s);
  const url = t.toDataURL('image/jpeg', 0.85);
  thumbCache.set(p.id, url);
  return url;
}
function fillThumbs(root) {
  const imgs = [...root.querySelectorAll('img[data-thumb]')];
  const next = () => {
    const img = imgs.shift();
    if (!img) return;
    const p = PRESETS.find((x) => x.id === img.dataset.thumb);
    img.src = thumbFor(p);
    setTimeout(next, 10);
  };
  setTimeout(next, 10);
}

/* ---------- blocos reutilizáveis ---------- */
function presetCard(p, withDownload) {
  return `<article class="card">
    <a href="#/${p.level}/${p.id}"><img class="thumb" data-thumb="${p.id}" alt="${esc(p.title)}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></a>
    <div class="pad">${levelTag(p.level)}
      <h3>${esc(p.title)}</h3>
      <div class="btn-row" style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn small" href="#/${p.level}/${p.id}">Pintar / imprimir</a>
        ${withDownload ? `<button class="btn small ghost" data-dl="${p.id}">Baixar PNG</button>` : ''}
      </div>
    </div></article>`;
}

function mailtoSuggest() {
  const subject = encodeURIComponent('Sugestão de imagem para o banco gratuito');
  const body = encodeURIComponent('Olá! Quero sugerir uma imagem para o banco gratuito.\n\nNível sugerido (básico, médio ou difícil):\nTítulo / descrição:\n\n(Anexe a imagem.)\nConfirmo que sou o(a) autor(a) da imagem ou que ela é livre de direitos autorais e posso autorizar o uso no projeto.');
  return `mailto:${EMAIL}?subject=${subject}&body=${body}`;
}

function supportBlock() {
  return `<section class="support" id="apoie">
    <div>
      <h2>Download gratuito. Apoio é opcional.</h2>
      <p>Todas as pinturas do banco são <b>grátis</b> para baixar e imprimir. Se o projeto te ajudou e você quiser contribuir com um valor simbólico para mantê-lo no ar, envie um <b>Pix</b>. O valor é livre.</p>
      <p>Também quer <b>sugerir imagens</b> para o nosso banco gratuito (básico, médio ou difícil)? Mande por e-mail para <a href="${mailtoSuggest()}"><b>${EMAIL}</b></a>.</p>
      <div class="keybox"><span id="pixKey">${PIX_KEY}</span><button class="btn small" id="copyPix" type="button">Copiar chave Pix</button></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn teal small" href="${mailtoSuggest()}">Sugerir uma imagem</a>
        <a class="btn ghost small" href="mailto:${EMAIL}?subject=${encodeURIComponent('Contato — Pinte por Números')}">Falar com a gente</a>
      </div>
    </div>
    <div class="pix"><img src="assets/pix-qr.jpg" alt="QR Code Pix — Inter. Informe o valor na hora de pagar."><small>Escaneie no app do seu banco e informe o valor.</small></div>
  </section>`;
}
function wireSupport(root) {
  const b = $('#copyPix', root);
  if (!b) return;
  b.onclick = async () => {
    try { await navigator.clipboard.writeText(PIX_KEY); b.textContent = 'Chave copiada!'; }
    catch { const r = document.createRange(); r.selectNodeContents($('#pixKey', root)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selecionada — copie'; }
    setTimeout(() => (b.textContent = 'Copiar chave Pix'), 2200);
  };
}

/* ---------- páginas ---------- */
function pageHome() {
  view.innerHTML = `<div class="wrap">
    <section class="hero">
      <h1>Transforme qualquer imagem em uma<br><em style="color:var(--coral)">pintura numerada</em>.</h1>
      <p class="lead">Envie uma foto e receba o desenho todo traçado com números, mais o gabarito de cores com sugestões de tintas (tinta comum, Acrilex e guache). Ou escolha um desenho pronto, do básico ao difícil. Tudo grátis, para imprimir em casa.</p>
      <div class="actions"><a class="btn" href="#/criar">Criar a minha pintura</a><a class="btn ghost" href="#/basico">Ver desenhos prontos</a></div>
    </section>
    <section class="block"><h2>Como funciona</h2>
      <ol class="steps">
        <li><b>Escolha</b><br>Envie sua imagem ou abra um desenho do banco gratuito.</li>
        <li><b>A gente numera</b><br>As cores são simplificadas e cada região recebe um número.</li>
        <li><b>Imprima</b><br>Tamanho de papel, tipo de papel e configurações de impressão recomendados.</li>
        <li><b>Pinte</b><br>Gabarito com código das cores e sugestão de tinta e mistura.</li>
      </ol>
    </section>
    <section class="block"><h2>Escolha o seu nível</h2>
      <div class="grid cols3">
        ${['basico', 'medio', 'dificil'].map((l) => `<a class="card" href="#/${l}" style="text-decoration:none;color:inherit"><div class="pad">${levelTag(l)}<h3 style="margin-top:8px">Nível ${LEVELS[l].label.toLowerCase()}</h3><p>${LEVELS[l].desc}</p><p><b>~${LEVELS[l].K} cores</b></p></div></a>`).join('')}
      </div>
    </section>
    <section class="block">${supportBlock()}</section>
  </div>`;
  wireSupport(view);
}

function pageLevel(level) {
  const L = LEVELS[level];
  const list = PRESETS.filter((p) => p.level === level);
  view.innerHTML = `<div class="wrap"><section class="hero" style="padding-bottom:8px">
    ${levelTag(level)}<h1 style="margin-top:10px">Nível ${L.label.toLowerCase()}</h1><p class="lead">${L.desc}</p></section>
    <section class="block" style="padding-top:20px"><div class="grid cols3">${list.map((p) => presetCard(p, true)).join('')}</div>
    <p class="fine">Quer outro tema? <a href="#/criar">Crie a sua</a> ou <a href="${mailtoSuggest()}">sugira uma imagem</a> para o banco.</p></section></div>`;
  fillThumbs(view);
  wireDownloads(view);
}

function pageDownload() {
  view.innerHTML = `<div class="wrap"><section class="hero" style="padding-bottom:8px"><h1>Download gratuito</h1>
    <p class="lead">Baixe o desenho numerado em PNG ou abra para imprimir com o gabarito de cores (use “Salvar como PDF” na janela de impressão).</p></section>
    ${['basico', 'medio', 'dificil'].map((l) => `<section class="block" style="padding:24px 0"><h2>Nível ${LEVELS[l].label.toLowerCase()}</h2><div class="grid cols3">${PRESETS.filter((p) => p.level === l).map((p) => presetCard(p, true)).join('')}</div></section>`).join('')}
    <section class="block">${supportBlock()}</section></div>`;
  fillThumbs(view);
  wireDownloads(view);
  wireSupport(view);
}

function wireDownloads(root) {
  root.querySelectorAll('[data-dl]').forEach((b) => {
    b.onclick = async () => {
      const p = PRESETS.find((x) => x.id === b.dataset.dl);
      const old = b.textContent; b.textContent = 'Gerando…'; b.disabled = true;
      const { res } = await runPreset(p);
      const { canvas } = renderLineArt(res, scaleFor(res), mk);
      downloadCanvas(canvas, `pintura-numerada-${p.id}.png`);
      b.textContent = old; b.disabled = false;
    };
  });
}

async function pagePreset(level, id) {
  const p = PRESETS.find((x) => x.id === id && x.level === level);
  if (!p) return pageLevel(level);
  view.innerHTML = `<div class="wrap"><a class="back" href="#/${level}">← Voltar ao nível ${LEVELS[level].label.toLowerCase()}</a><div class="loading"><div class="spinner"></div>Gerando a pintura…</div></div>`;
  const { res, original } = await runPreset(p);
  const el = buildResult({ title: p.title, level, res, original });
  view.innerHTML = `<div class="wrap"><a class="back" href="#/${level}">← Voltar ao nível ${LEVELS[level].label.toLowerCase()}</a></div>`;
  view.appendChild(el);
}

/* ---------- criar a sua ---------- */
function pageCreate() {
  view.innerHTML = `<div class="wrap"><section class="hero" style="padding-bottom:12px"><h1>Criar a sua pintura</h1>
    <p class="lead">Envie uma imagem (foto, desenho, logo). Imagens com formas bem definidas e bom contraste funcionam melhor.</p></section>
    <label class="drop" id="drop" for="file"><strong>Toque aqui ou arraste uma imagem</strong><small>JPG, PNG ou WebP · fica só no seu aparelho</small></label>
    <input id="file" type="file" accept="image/*" hidden>
    <div class="opts">
      <label>Nível de detalhe<select id="lvl">${Object.entries(LEVELS).map(([k, v]) => `<option value="${k}" ${k === 'medio' ? 'selected' : ''}>${v.label} (~${v.K} cores)</option>`).join('')}</select></label>
      <label>Número de cores: <span id="kOut">${LEVELS.medio.K}</span><input id="k" type="range" min="4" max="32" value="${LEVELS.medio.K}"></label>
    </div>
    <p class="fine">Dica: use as cores para ajustar. Menos cores = mais simples de pintar. O nível define também o tamanho mínimo das regiões.</p>
    <div id="out"></div>
    <section class="block">${supportBlock()}</section></div>`;
  wireSupport(view);
  const lvl = $('#lvl'), k = $('#k'), kOut = $('#kOut'), file = $('#file'), drop = $('#drop'), out = $('#out');
  let current = null;
  lvl.onchange = () => { k.value = LEVELS[lvl.value].K; kOut.textContent = k.value; if (current) run(current); };
  k.oninput = () => { kOut.textContent = k.value; };
  k.onchange = () => { if (current) run(current); };
  file.onchange = () => { if (file.files[0]) { current = file.files[0]; run(current); } };
  ['dragenter', 'dragover'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (ev) => { const f = ev.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) { current = f; run(f); } });

  async function run(f) {
    out.innerHTML = `<div class="loading"><div class="spinner"></div>Convertendo… imagens grandes podem levar alguns segundos.</div>`;
    await tick();
    try {
      const L = LEVELS[lvl.value];
      const bmp = await createImageBitmap(f);
      const s = Math.min(1, L.side / Math.max(bmp.width, bmp.height));
      const w = Math.max(50, Math.round(bmp.width * s)), h = Math.max(50, Math.round(bmp.height * s));
      const cv = mk(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      await tick();
      const res = generate(img.data, w, h, { ...L, K: Number(k.value) });
      out.innerHTML = '';
      out.appendChild(buildResult({ title: 'Minha pintura numerada', level: lvl.value, res, original: cv, custom: true }));
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      console.error(e);
      out.innerHTML = `<div class="warn">Não consegui abrir essa imagem. Tente um JPG ou PNG.</div>`;
    }
  }
}

/* ---------- resultado (compartilhado) ---------- */
const scaleFor = (res) => Math.min(3, Math.max(1.5, 2200 / Math.max(res.w, res.h)));
function downloadCanvas(cv, name) {
  cv.toBlob((b) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

function paperGeom(res, paper) {
  const P = PAPERS[paper], land = res.w > res.h;
  const pw = land ? P.h : P.w, ph = land ? P.w : P.h;
  const mmPerPx = Math.min((pw - 20) / res.w, (ph - 20) / res.h);
  return { pw, ph, land, mmPerPx };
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
  const brush = { basico: 'chato nº 10–12 e redondo nº 6', medio: 'chato nº 8–10, redondo nº 4 e nº 2', dificil: 'redondo nº 2, nº 0 e um pincel liner/detalhe' }[level];
  const warn = minMm < 2.2 ? `<div class="warn">Os menores números ficam com ~${minMm.toFixed(1)} mm de altura. Se for difícil de enxergar, escolha um papel maior ou um nível mais simples.</div>` : '';
  return `<ul>
    <li><b>Tamanho:</b> arte impressa em ${sizeCm} no papel ${paper} (${g.land ? 'paisagem' : 'retrato'}). Menor número: ~${minMm.toFixed(1)} mm.</li>
    <li><b>Papel:</b> sulfite 75–90 g/m² serve para lápis de cor e canetinha. Para <b>guache ou acrílica</b>, prefira papel de 180–240 g/m² (Canson, Color Plus, cartão) para não enrugar.</li>
    <li><b>Sua impressora não aceita papel grosso?</b> Imprima em sulfite e transfira o contorno com papel carbono para tela ou papel grosso.</li>
    <li><b>Na hora de imprimir:</b> tamanho real (100%), sem “ajustar à página”, qualidade alta, preto e branco, margens mínimas.</li>
    <li><b>Pincéis:</b> ${brush}.</li>
    <li><b>Tempo estimado:</b> cerca de ${hours} h (${res.regions} regiões).</li></ul>${warn}`;
}

function buildResult({ title, level, res, original, custom }) {
  const state = { paper: LEVELS[level].paper, tab: 'line' };
  const line = renderLineArt(res, scaleFor(res), mk);
  const prev = renderPreview(res, scaleFor(res), mk);
  const el = document.createElement('div');
  el.className = 'wrap result';
  el.innerHTML = `<h2>${esc(title)}</h2>
    <div class="chips"><span class="chip">${res.palette.length} cores</span><span class="chip">${res.regions} regiões</span>${levelTag(level)}</div>
    <div class="res-grid">
      <div>
        <div class="tabs" role="tablist">
          <button data-t="line" class="on">Desenho numerado</button>
          <button data-t="prev">Resultado final</button>
          ${custom ? '<button data-t="orig">Imagem original</button>' : ''}
        </div>
        <div class="stage" id="stage"></div>
      </div>
      <aside>
        <div class="panel"><h3>Imprimir e baixar</h3>
          <label style="display:grid;gap:6px;font-weight:600;font-size:.9rem;margin-bottom:12px">Tamanho do papel
            <select id="paper"><option value="A4">A4 (21 × 29,7 cm)</option><option value="A3">A3 (29,7 × 42 cm)</option><option value="A2">A2 (42 × 59,4 cm) — pôster</option></select></label>
          <div class="btn-col">
            <button class="btn" id="print">Imprimir / Salvar PDF</button>
            <button class="btn ghost small" id="dlLine">Baixar desenho (PNG)</button>
            <button class="btn ghost small" id="dlPrev">Baixar resultado final (PNG)</button>
          </div></div>
        <div class="panel" id="advice"></div>
      </aside>
    </div>
    <section class="legend"><h2>Gabarito de cores</h2>${legendTable(res)}</section>
    <section class="block" style="padding-bottom:0">${supportBlock()}</section>`;
  const stage = $('#stage', el);
  const show = (t) => {
    state.tab = t; stage.innerHTML = '';
    const src = t === 'line' ? line.canvas : t === 'prev' ? prev : original;
    const c = mk(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0);
    stage.appendChild(c);
    el.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  };
  el.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => show(b.dataset.t)));
  const paperSel = $('#paper', el);
  paperSel.value = state.paper;
  const refresh = () => { $('#advice', el).innerHTML = `<h3>Recomendações de impressão</h3>${adviceHtml(res, level, state.paper, line.minFont)}`; };
  paperSel.onchange = () => { state.paper = paperSel.value; refresh(); };
  $('#dlLine', el).onclick = () => downloadCanvas(line.canvas, 'pintura-numerada.png');
  $('#dlPrev', el).onclick = () => downloadCanvas(prev, 'pintura-resultado-final.png');
  $('#print', el).onclick = () => {
    const g = paperGeom(res, state.paper);
    $('#page-style').textContent = `@page { size: ${g.pw}mm ${g.ph}mm; margin: 10mm; }`;
    const artH = g.ph - 22;
    $('#print-root').innerHTML = `<section class="pp"><div class="pp-art" style="height:${artH}mm"><img alt="" src="${line.canvas.toDataURL('image/png')}"></div></section>
      <section class="pp"><h2>${esc(title)} — gabarito de cores</h2>${legendTable(res)}</section>`;
    setTimeout(() => window.print(), 150);
  };
  show('line'); refresh(); wireSupport(el);
  return el;
}

/* ---------- roteador ---------- */
const nav = $('#nav'), menuBtn = $('#menuBtn');
menuBtn.onclick = () => { const o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); };

async function route() {
  const [, r = 'inicio', id] = (location.hash || '#/inicio').split('/');
  nav.classList.remove('open');
  nav.querySelectorAll('a').forEach((a) => a.classList.toggle('active', a.dataset.r === r));
  if (r === 'criar') pageCreate();
  else if (LEVELS[r] && id) await pagePreset(r, id);
  else if (LEVELS[r]) pageLevel(r);
  else if (r === 'download') pageDownload();
  else pageHome();
  window.scrollTo(0, 0);
  if (r === 'inicio' || !r) fillThumbs(view);
}
addEventListener('hashchange', route);
route();
