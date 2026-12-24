/* Notes de 1 à 5 étoiles : affichage et saisie (toucher la même étoile efface la
   note). Contient aussi les trois cases de chiffres (mon profil, fiche
   personne, bilan). */
import { icon } from './icons.js';
import { esc, fmtNumber, haptic } from '../utils.js';

export function starsInline(n, size = 13) {
  return `<span class="stars-inline" role="img" aria-label="${n} sur 5">${[1, 2, 3, 4, 5]
    .map((i) => icon('star', { size, cls: i <= n ? '' : 'off' })).join('')}</span>`;
}

/* « ★ 4,5 » au bout d'une ligne : ma note, ou la moyenne d'une personne. */
export const score = (n) => `<span class="score">${icon('star', { size: 14 })}${fmtNumber(n)}</span>`;

/* boxes : [[nombre, libellé, to, mark], …]. to : une route, ou les attributs
   d'un bouton ; sans lui, la case ne se touche pas. mark : HTML, dans un coin. */
export const statBoxes = (boxes) => `<div class="stats">${boxes.map(([n, label, to = '', mark = '']) => {
  const tag = to.startsWith('#') ? 'a' : to ? 'button' : 'div';
  const attrs = { a: ` href="${to}"`, button: ` type="button" ${to}`, div: '' }[tag];
  return `<${tag} class="stat"${attrs}><b>${esc(n)}</b><span>${esc(label)}</span>${mark}</${tag}>`;
}).join('')}</div>`;

export function starInput(value = 0, { small = false, label = 'Note sur 5' } = {}) {
  return `<div class="stars${small ? ' sm' : ''}" role="radiogroup" aria-label="${label}">${[1, 2, 3, 4, 5].map((i) => `
    <button type="button" class="star-btn${i <= value ? ' on' : ''}" role="radio" aria-checked="${i === value}" aria-label="${i} étoile${i > 1 ? 's' : ''}" data-v="${i}">${icon('star')}</button>`).join('')}
  </div>`;
}

export function bindStarInput(root, { value = 0, onChange = null } = {}) {
  let v = value;
  const paint = (animate) => {
    root.querySelectorAll('.star-btn').forEach((b, i) => {
      const on = i < v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(i + 1 === v));
      if (animate && on) {
        b.classList.remove('pop');
        void b.offsetWidth;
        b.style.animationDelay = `${i * 45}ms`;
        b.classList.add('pop');
      }
    });
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.star-btn');
    if (!b) return;
    const n = Number(b.dataset.v);
    v = n === v ? 0 : n;
    paint(true);
    haptic();
    onChange?.(v);
  });
  return { get: () => v, set: (n) => { v = n; paint(false); } };
}
