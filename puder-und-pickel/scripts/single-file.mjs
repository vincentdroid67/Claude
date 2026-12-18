// Packs the built game (dist/) into one HTML file: dist-single/index.html.
// Script, styles and fonts go inline, so the page works even where it may not
// load its own files (for example inside a sandboxed preview frame).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'dist-single');
let html = readFileSync(join(dist, 'index.html'), 'utf8');

const mime = { woff2: 'font/woff2', png: 'image/png', svg: 'image/svg+xml' };
const dataUri = (file) => {
  const ext = file.split('.').pop();
  return `data:${mime[ext]};base64,${readFileSync(join(dist, file)).toString('base64')}`;
};

// styles, with fonts as data URIs
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+\.css)"[^>]*>/, (_, file) => {
  let css = readFileSync(join(dist, file), 'utf8');
  css = css.replace(/url\(["']?(?:\.\/|\/)?(?:assets\/)?([^)"']+\.woff2)["']?\)/g, (_m, font) => `url("${dataUri('assets/' + font)}")`);
  return `<style>\n${css}\n</style>`;
});

// the game script, inline (a "</script" inside the code would end the tag early)
html = html.replace(/<script type="module" crossorigin src="\.\/([^"]+\.js)"><\/script>/, (_, file) => {
  const js = readFileSync(join(dist, file), 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">\n${js}\n</script>`;
});

// an installed app needs the manifest; a single preview page does not
html = html.replace(/\s*<link rel="manifest"[^>]*>/, '');
html = html.replace(/<link rel="icon" href="icon\.svg"[^>]*>/, `<link rel="icon" href="${dataUri('icon.svg')}" type="image/svg+xml" />`);
html = html.replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '');

if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('Some files were not inlined');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), html);
console.log(`dist-single/index.html: ${(html.length / 1024).toFixed(0)} KB`);
