// Собирает веб-экспорт в один HTML: код, фото и шрифты внутри.
// npm run preview  ->  dist/preview.html
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const mime = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

let html = readFileSync(join(dist, 'index.html'), 'utf8');
let js = '';
html = html.replace(/<script src="([^"]+)"[^>]*><\/script>/g, (_, src) => {
  js += readFileSync(join(dist, src), 'utf8') + '\n';
  return '';
});
for (const file of walk(join(dist, 'assets'))) {
  const type = mime[extname(file)];
  const url = '/' + relative(dist, file);
  if (type && js.includes(url)) js = js.replaceAll(url, `data:${type};base64,${readFileSync(file).toString('base64')}`);
}
html = html
  .replace(/<link rel="(icon|shortcut icon)"[^>]*>/g, '')
  .replace('<html lang="en">', '<html lang="ru">')
  .replace(/<title>.*?<\/title>/, '<title>THINGO App Preview</title>')
  .replace(/content="width=device-width[^"]*"/, 'content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover"')
  .replace('</head>', '<meta name="claude:search" content="Кликабельный прототип thingo!, приложения, где люди рассказывают истории через свои вещи. Первый экран это хаб с двумя версиями дизайна: Anton 1.0 Beta (фото во весь экран, стекло, меню из иконок) и Danik 1.0 Beta (фото и текст отдельно, плотные блоки, коллекции, обмен отдельной страницей). Тёмная и светлая тема. Лента, обзор, вещь с хронологией историй, профиль, чаты, обмен, добавление вещи."><meta name="theme-color" content="#0b0b0a"><style>html,body{background:#0b0b0a;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}#root{height:100dvh}</style></head>')
  .replace('</body>', () => `<script>try{if(location.pathname!=='/')history.replaceState(null,'','/'+location.hash)}catch(e){}</script><script>${js.replaceAll('</script', '<\\/script')}</script></body>`);
writeFileSync(join(dist, 'preview.html'), html);
console.log('dist/preview.html', (html.length / 1e6).toFixed(1) + ' MB');
