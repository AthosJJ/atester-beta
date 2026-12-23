/* Rubriques repliables : titre, nombre, chevron. Une par catégorie sur la fiche
   d'une personne, et « Pas pour moi » en fin de liste. Ouverte ou fermée,
   chacune reste comme on l'a laissée. */
import { icon } from './icons.js';
import { esc, lsGet, lsSet, haptic } from '../utils.js';

export function fold(key, title, count, body, { closed = lsGet('fold:' + key, false) } = {}) {
  return `
    <section class="fold${closed ? ' closed' : ''}" data-fold="${key}">
      <button type="button" class="fold-head" data-act="fold" aria-expanded="${!closed}">
        <h3>${esc(title)}</h3>
        <span class="n">${count}</span>
        <span class="chev-i">${icon('chevron-down', { size: 18 })}</span>
      </button>
      <div class="fold-body">${body}</div>
    </section>`;
}

/* Ce qu'on a écarté, après le reste : fermé au départ, ouvert d'office quand
   rien d'autre ne répond à la recherche ou aux filtres. */
export const asideFold = (items, body, { alone = false } = {}) => (items.length
  ? fold('dropped', 'Pas pour moi', items.length, body, { closed: !alone && lsGet('fold:dropped', true) })
  : '');

export function toggleFold(head) {
  const section = head.closest('.fold');
  const closed = section.classList.toggle('closed');
  head.setAttribute('aria-expanded', String(!closed));
  lsSet('fold:' + section.dataset.fold, closed);
  haptic();
}
