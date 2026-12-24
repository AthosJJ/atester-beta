/* Cœurs d'une reco montrée sur un profil : le nombre sous une vignette, la ligne
   « Aimé par… » et la liste des personnes. */
import { icon } from './icons.js';
import { avatar, personRow, namesText } from './person-avatar.js';
import { openSheet } from './bottom-sheet.js';
import { me } from '../store/persons.js';
import { heartsOn } from '../store/hearts.js';
import { on } from '../store/events.js';
import { esc, plural } from '../utils.js';

const label = (n) => plural(n, ['cœur', 'cœurs']);

const count = (h) => (h?.n
  ? `<span class="hearts${h.mine ? ' mine' : ''}" role="img" aria-label="${label(h.n)}">${icon('heart', { size: 13 })}${h.n}</span>` : '');

/* Sous une vignette. Un nombre qui change est repeint sur place : redessiner la
   fiche ferait perdre un toucher en cours. */
export const heartCount = (id, owner = '') => `<span data-heart="${esc(id)}" data-of="${esc(owner)}">${count(heartsOn(id, owner))}</span>`;
export const paintCounts = (root) => root.querySelectorAll('[data-heart]').forEach((el) => {
  el.innerHTML = count(heartsOn(el.dataset.heart, el.dataset.of));
});

/* « Aimé par toi, Paul et 2 autres » : mes contacts par leur nom, les autres
   comptés. La ligne ouvre la liste dès qu'il y a quelqu'un à y voir. */
export function lovedBy(h) {
  if (!h?.n) return '';
  const faces = [h.mine && me(), ...h.who.map((c) => c.face)].filter(Boolean).slice(0, 3);
  const names = [h.mine && { name: 'toi' }, ...h.who].filter(Boolean);
  const line = `${faces.length ? `<span class="loved-faces">${faces.map((p) => avatar(p, 26)).join('')}</span>` : icon('heart', { size: 17 })}
    <span>Aimé par ${esc(names.length ? namesText(names, 2, h.n) : plural(h.n, ['personne', 'personnes']))}</span>`;
  return h.who.length ? `<button type="button" class="loved" data-act="loved">${line}</button>` : `<p class="loved">${line}</p>`;
}

/* hearts : une fonction, la liste suit ce qui change. */
export function openLoved(title, hearts) {
  const s = openSheet({ title: label(hearts().n), sub: title, onClose: () => off() });
  const plain = (face, name) => `<div class="row">${avatar(face, 48)}<span class="row-main"><span class="row-title"><span>${esc(name)}</span></span></span></div>`;
  const row = (c) => (c.person ? personRow(c.person, { sub: '@' + c.pseudo }) : plain(c.face, c.name));
  const paint = () => {
    const { n = 0, mine = false, who = [] } = hearts() || {};
    const rest = n - who.length - Number(mine);
    s.head.querySelector('.sheet-title').textContent = label(n);
    s.body.innerHTML = `
      <div class="list">${mine ? plain(me(), 'Toi') : ''}${who.map(row).join('')}</div>
      ${rest > 0 ? `<p class="loved-rest">et ${rest} autre${rest > 1 ? 's' : ''}</p>` : ''}`;
  };
  const off = on('hearts', paint);
  paint();
}
