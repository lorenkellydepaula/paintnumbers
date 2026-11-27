// Junta src/index.html + CSS + JS + QR do Pix em UM arquivo e grava em ./index.html e ./dist/index.html.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const r = await build({ entryPoints: [path.join(src, 'js/app.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2019' });
const js = r.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const css = fs.readFileSync(path.join(src, 'css/style.css'), 'utf8');
const qr = fs.readFileSync(path.join(src, 'assets/pix-qr.jpg')).toString('base64');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
html = html.replace('<!--CSS-->', () => `<style>${css}</style>`)
  .replace('<!--JS-->', () => `<script>${js}</script>`)
  .replace('assets/pix-qr.jpg', () => `data:image/jpeg;base64,${qr}`);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'index.html'), html);
fs.writeFileSync(path.join(root, 'dist/index.html'), html);
console.log('ok', (html.length / 1024).toFixed(0) + ' KB');
