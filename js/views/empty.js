/* États vides illustrés : trois bulles flottantes aux couleurs de la catégorie. */
import { icon } from '../components/icons.js';
import { subcats } from '../store/settings.js';
import { allRecos } from '../store/recommendations.js';
import { EMPTY, CATEGORIES } from '../config.js';
import { esc, inkOn } from '../utils.js';

function art(cats) {
  const list = cats.length ? subcats(cats[0]) : [];
  const main = { color: 'var(--accent-strong)', ink: 'var(--on-accent)', icon: !cats.length ? 'users' : cats.length > 1 ? 'book-headphones' : CATEGORIES[cats[0]].icon };
  const a = list[0] || { color: '#3A7BD5', icon: 'star' };
  const b = list[1] || { color: '#3E9B5F', icon: 'heart' };
  const bubble = (s, cls) => `<span class="bubble ${cls}" style="--c:${s.color};--ci:${s.ink || inkOn(s.color)}">${icon(s.icon, { size: cls === 'b1' ? 30 : 20 })}</span>`;
  return `<div class="empty-art" aria-hidden="true">${bubble(a, 'b2')}${bubble(main, 'b1')}${bubble(b, 'b3')}</div>`;
}

/* État vide d'un onglet : une ou plusieurs catégories, aucune pour la page
   Contacts. Si l'app est encore vierge, un onglet propose les exemples. */
export function emptyState(...cats) {
  const cat = cats.length === 1 ? cats[0] : null;
  const e = cat ? EMPTY[cat] : cats.length ? EMPTY.mixed : EMPTY.persons;
  const virgin = cats.length && allRecos().length === 0;
  const add = cats.length ? `data-act="add"${cat ? ` data-cat="${cat}"` : ''}` : 'data-act="add-contact"';
  return `
    <div class="empty">
      ${art(cats)}
      <h3>${esc(e.title)}</h3>
      <p>${esc(e.text)}</p>
      <div class="actions">
        <button type="button" class="btn btn-primary sm" ${add}>${cats.length ? icon('plus', { size: 18, stroke: 2.6 }) : icon('user-plus', { size: 18 })}${esc(cat ? CATEGORIES[cat].add : e.add)}</button>
        ${virgin ? `<button type="button" class="btn btn-secondary sm" data-act="demo">${icon('sparkles', { size: 18 })}Voir des exemples</button>` : ''}
      </div>
    </div>`;
}

export function filteredEmpty() {
  return `
    <div class="empty">
      <div class="empty-art" aria-hidden="true">
        <span class="bubble b1" style="--c:var(--bg-3);--ci:var(--muted)">${icon('search', { size: 30 })}</span>
      </div>
      <h3>${esc(EMPTY.filtered.title)}</h3>
      <p>${esc(EMPTY.filtered.text)}</p>
      <div class="actions">
        <button type="button" class="btn btn-soft sm" data-act="reset">${icon('rotate-ccw', { size: 17 })}Effacer les filtres</button>
      </div>
    </div>`;
}
