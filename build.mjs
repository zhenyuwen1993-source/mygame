// 把所有脚本和样式内联成一个可直接双击打开的 HTML：node build.mjs
import { readFileSync as rd, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const at = p => new URL(p, import.meta.url);
let html = rd(at('index.html'), 'utf8'); const js = [];
html = html.replace(/<link rel="stylesheet" href="(.+?)">/, (_, f) => `<style>${rd(at(f), 'utf8')}</style>`)
  .replace(/<script src="(.+?)"><\/script>\n/g, (_, f) => (js.push(rd(at(f), 'utf8')), ''))
  .replace('</body>', () => `<script>${js.join('\n')}</script>\n</body>`);
mkdirSync(at('dist'), { recursive: true }); writeFileSync(at('dist/emberloot.html'), html);
console.log(`dist/emberloot.html  ${(html.length / 1024).toFixed(0)} KB，gzip 后 ${(gzipSync(html).length / 1024).toFixed(0)} KB`);
