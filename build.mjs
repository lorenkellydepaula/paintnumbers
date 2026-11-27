import { build } from 'esbuild';
import fs from 'node:fs';
const root = '/home/claude/pinte_site';
const r = await build({ entryPoints: [root + '/js/app.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2019' });
const js = r.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const css = fs.readFileSync(root + '/css/style.css', 'utf8');
const qr = fs.readFileSync(root + '/assets/pix-qr.jpg').toString('base64');
let html = fs.readFileSync(root + '/index.html', 'utf8');
html = html.replace('<!--CSS-->', () => `<style>${css}</style>`)
  .replace('<!--JS-->', () => `<script>${js}</script>`)
  .replace('assets/pix-qr.jpg', () => `data:image/jpeg;base64,${qr}`);
fs.mkdirSync(root + '/dist', { recursive: true });
fs.writeFileSync(root + '/dist/index.html', html);
console.log('ok', (html.length / 1024).toFixed(0) + ' KB');
