/* Image du bilan, à partager : 1080 px de large, aux couleurs du thème affiché.
   Des titres et des prénoms, jamais de photo ni de pseudo. Dessinée d'une traite,
   sans rien attendre : l'iPhone n'ouvre le partage que juste après l'appui. */
import { ICONS } from './icons.js';
import { APP_ID } from '../config.js';
import { fmtNumber, initials, inkOn } from '../utils.js';

const W = 1080;
const SIDE = 92;
const INNER = W - 2 * SIDE;
const SHORTEST = 1080;     // une image peu remplie reste carrée
const pathOf = (name) => new Path2D(ICONS[name].match(/ d="([^"]+)"/)[1]);

/* period : « » depuis le début ; boxes : [[nombre, libellé], …] ; best : fiches ;
   advisers : { person, n, avg } */
export function recapImage({ period, title, boxes, best, advisers }) {
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const token = (name) => css.getPropertyValue(name).trim();

  function text(str, x, y, { size, weight = 600, ink = '--ink', color = token(ink), align = 'left', max = INNER }) {
    g.font = `${weight} ${size}px ${token('--font-title')}`;
    g.fillStyle = color;
    g.textAlign = align;
    let chars = [...String(str)];
    if (g.measureText(chars.join('')).width > max) {
      while (chars.length && g.measureText(chars.join('').trimEnd() + '…').width > max) chars = chars.slice(0, -1);
      chars = [chars.join('').trimEnd(), '…'];
    }
    g.fillText(chars.join(''), x, y);
    return g.measureText(chars.join('')).width;
  }
  function box(x, y, w, h, r, fill) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h); // iOS 15 : coins droits
    g.fillStyle = fill;
    g.fill();
  }
  function drawing(name, x, y, size, paint) {
    g.save();
    g.translate(x, y);
    g.scale(size / 24, size / 24);
    paint(pathOf(name));
    g.restore();
  }
  /* « ★ 4,5 » au bout d'une ligne ; renvoie où il commence. */
  function score(n, y) {
    const w = text(fmtNumber(n), W - SIDE, y, { size: 44, align: 'right' });
    const x = W - SIDE - w - 52;
    drawing('star', x, y - 35, 40, (p) => { g.fillStyle = token('--star'); g.fill(p); });
    return x;
  }

  /* Chaque bloc : sa hauteur, et de quoi le dessiner à partir de y. */
  const gap = (h) => [h, () => {}];
  const heading = (str) => [62, (y) => text(str, SIDE, y + 34, { size: 34, weight: 500, ink: '--muted' })];
  const mark = [60, (y) => {
    const [from, to] = token('--icon-grad').match(/#[0-9a-f]{6}/gi);
    const grad = g.createLinearGradient(SIDE, y, SIDE + 60, y + 60);
    grad.addColorStop(0, from);
    grad.addColorStop(1, to);
    box(SIDE, y, 60, 60, 18, grad);
    drawing('check', SIDE + 13, y + 13, 34, (p) => {
      g.strokeStyle = token('--on-icon');
      Object.assign(g, { lineWidth: 3.2, lineCap: 'round', lineJoin: 'round' });
      g.stroke(p);
    });
    text('À tester', SIDE + 80, y + 43, { size: 38 });
  }];
  const heads = [112, (y) => {
    text(title, SIDE, y + 78, { size: 92, weight: 700 });
    box(SIDE, y + 106, 84, 6, 3, token('--accent'));
  }];
  const numbers = [204, (y) => {
    const w = (INNER - 2 * 26) / 3;
    boxes.forEach(([n, label], i) => {
      const x = SIDE + i * (w + 26);
      box(x, y, w, 204, 44, token('--card'));
      text(n, x + w / 2, y + 108, { size: 82, weight: 700, align: 'center' });
      text(label, x + w / 2, y + 160, { size: 31, weight: 500, ink: '--muted', align: 'center', max: w - 24 });
    });
  }];
  const titles = best.map((r) => [82, (y) => {
    const end = score(r.rating, y + 56);
    text(r.title, SIDE, y + 56, { size: 46, max: end - SIDE - 36 });
  }]);
  const people = advisers.map(({ person, n, avg }) => [94, (y) => {
    g.beginPath();
    g.arc(SIDE + 34, y + 44, 34, 0, 2 * Math.PI);
    g.fillStyle = person.color;
    g.fill();
    text(initials(person.name), SIDE + 34, y + 55, { size: 30, color: inkOn(person.color, { text: true }), align: 'center' });
    const end = score(avg, y + 60);
    const count = `${n} reco${n > 1 ? 's' : ''}`;
    const w = text(person.name, SIDE + 92, y + 60, { size: 46, max: end - SIDE - 92 - 190 });
    text(count, SIDE + 92 + w + 24, y + 60, { size: 34, weight: 400, ink: '--muted' });
  }]);

  const blocks = [mark, gap(64), heads, gap(60), numbers,
    ...(titles.length ? [gap(62), heading('Mes préférés'), ...titles] : []),
    ...(people.length ? [gap(48), heading('Les meilleurs conseils'), ...people] : [])];
  const height = blocks.reduce((h, [x]) => h + x, 0);
  canvas.width = W;
  canvas.height = Math.max(SHORTEST, height + 2 * SIDE);
  g.fillStyle = token('--bg');
  g.fillRect(0, 0, W, canvas.height);
  let y = (canvas.height - height) / 2;
  for (const [h, paint] of blocks) { paint(y); y += h; }

  const bytes = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));
  return new File([bytes], `${APP_ID}-bilan${period && '-' + period}.png`, { type: 'image/png' });
}
