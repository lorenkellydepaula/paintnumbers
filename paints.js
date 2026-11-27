// Catálogos de tintas (nomes comuns de mercado + cor aproximada em tela).
// ATENÇÃO: os HEX são aproximações visuais, não a cartela oficial das marcas.
import { srgb2lab, deltaE } from './core.js';

export const CATALOGS = {
  comum: {
    label: 'Tinta comum',
    sub: 'acrílica fosca / de artesanato',
    colors: [
      ['Branco', '#FFFFFF'], ['Preto', '#141414'], ['Cinza', '#8C8C8C'],
      ['Amarelo', '#F7D117'], ['Amarelo ouro', '#F2A900'], ['Laranja', '#F37021'],
      ['Vermelho', '#D7263D'], ['Vinho', '#7B1E3A'], ['Rosa', '#F28DB2'], ['Rosa claro', '#F8C8D8'],
      ['Magenta', '#C2185B'], ['Roxo', '#6B3FA0'], ['Lilás', '#B79CD9'],
      ['Azul escuro', '#1B2A6B'], ['Azul royal', '#2A4FC4'], ['Azul celeste', '#6CB8EE'], ['Azul turquesa', '#17B6C4'],
      ['Verde escuro', '#1F5E34'], ['Verde bandeira', '#1E9447'], ['Verde folha', '#4FA83D'], ['Verde limão', '#A6D140'], ['Verde água', '#7ED6C0'],
      ['Marrom', '#6B4226'], ['Terracota', '#B5532E'], ['Ocre', '#C8952E'], ['Bege', '#E8CFA6'], ['Pele', '#F2C6A0'],
    ],
  },
  acrilex: {
    label: 'Acrilex',
    sub: 'Tinta Acrílica Fosca (nomes de referência)',
    colors: [
      ['Branco', '#F7F7F2'], ['Preto', '#1A1A1A'], ['Cinza', '#8A8D8F'],
      ['Amarelo Limão', '#F0E040'], ['Amarelo Ouro', '#F2B705'], ['Laranja', '#F07F1A'],
      ['Vermelho Fogo', '#D62828'], ['Vermelho Escarlate', '#C1121F'], ['Carmim', '#9B1B30'],
      ['Rosa Chiclete', '#F48FB1'], ['Rosa Bebê', '#F8C8DC'], ['Magenta', '#C2185B'],
      ['Violeta', '#6A1B9A'], ['Lilás', '#B39DDB'],
      ['Azul Ultramar', '#2B3A9F'], ['Azul Cobalto', '#1F5FB5'], ['Azul Cerúleo', '#5AA9E6'], ['Azul Turquesa', '#1ABCC9'], ['Azul Bebê', '#A9D3F5'],
      ['Verde Folha', '#3E8E3E'], ['Verde Bandeira', '#00843D'], ['Verde Musgo', '#5B6B2F'], ['Verde Limão', '#8BC53F'], ['Verde Água', '#7FD1B9'],
      ['Terra Siena Natural', '#A0612B'], ['Terra Siena Queimada', '#8A3F1D'], ['Sombra Natural', '#5C4632'], ['Ocre', '#C99A2E'], ['Pele', '#F1C9A5'], ['Marrom', '#6B3E26'],
    ],
  },
  guache: {
    label: 'Guache',
    sub: 'potes/estojos comuns de 12 a 24 cores',
    colors: [
      ['Branco', '#FFFFFF'], ['Preto', '#161616'],
      ['Amarelo', '#FADB14'], ['Amarelo ouro', '#F0A500'], ['Laranja', '#F26B1D'],
      ['Vermelho', '#D62839'], ['Carmim', '#A3162F'], ['Rosa', '#EE7FAE'], ['Magenta', '#C2185B'],
      ['Roxo', '#7B3FA0'], ['Violeta', '#5A2D91'],
      ['Azul royal', '#2447B5'], ['Azul celeste', '#66B3E8'], ['Azul turquesa', '#14B1BF'],
      ['Verde escuro', '#1E5B32'], ['Verde folha', '#3F9B3F'], ['Verde claro', '#8CCB4A'],
      ['Marrom', '#6A4128'], ['Terra de siena', '#A65D2A'], ['Bege', '#E6CBA0'],
    ],
  },
};

const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toLin = (v) => { const c = v / 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
const toSrgb = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function mix(a, b, t) { // t = fração de b
  return a.map((v, i) => toSrgb(toLin(v) * (1 - t) + toLin(b[i]) * t));
}

const prepared = {};
function prep(key) {
  if (prepared[key]) return prepared[key];
  const cols = CATALOGS[key].colors.map(([name, hex]) => ({ name, hex, rgb: hex2rgb(hex) }));
  prepared[key] = {
    cols,
    white: cols.find((c) => c.name === 'Branco'),
    black: cols.find((c) => c.name === 'Preto'),
  };
  return prepared[key];
}

/** Melhor cor do catálogo (ou cor + um pouco de branco/preto) para um RGB alvo. */
export function suggest(rgb, key) {
  const { cols, white, black } = prep(key);
  const target = srgb2lab(rgb[0], rgb[1], rgb[2]);
  let best = null;
  const consider = (cand) => {
    const lab = srgb2lab(cand.rgb[0], cand.rgb[1], cand.rgb[2]);
    const e = deltaE(target, lab);
    const score = e + (cand.mix ? 3 : 0);
    if (!best || score < best.score) best = { ...cand, dE: e, score };
  };
  for (const c of cols) {
    consider({ name: c.name, hex: c.hex, rgb: c.rgb, mix: null });
    if (c !== white) for (const t of [0.15, 0.3, 0.5, 0.7]) {
      consider({ name: c.name, rgb: mix(c.rgb, white.rgb, t), mix: { with: white.name, pct: Math.round(t * 100) } });
    }
    if (c !== black) for (const t of [0.1, 0.2, 0.35]) {
      consider({ name: c.name, rgb: mix(c.rgb, black.rgb, t), mix: { with: black.name, pct: Math.round(t * 100) } });
    }
  }
  const quality = best.dE < 8 ? 'ótima' : best.dE < 16 ? 'boa' : 'aproximada';
  const result = best.rgb.map(Math.round);
  return {
    name: best.name, mix: best.mix, quality, dE: best.dE,
    hex: '#' + result.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(),
  };
}
