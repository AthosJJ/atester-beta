/* Onglet Livres & podcasts : liste avec la couverture des livres (2:3) ou la
   pochette des podcasts (carrée), auteur ou émission, et qui l'a conseillé. Les
   puces Livres et Podcasts isolent un type et ouvrent ses genres.
   Balayage : gauche = lu ou écouté, droite = favori. */
import { createHeader, statusSegment } from './content-tab.js';
import { emptyState, filteredEmpty } from './empty.js';
import { recoRow } from '../components/reco-card.js';
import { bindSwipe, bindLongPress } from '../components/swipe.js';
import { swipeStatus, toggleFav, contextMenu } from '../components/reco-actions.js';
import { getFilters, results, catsShown, recosIn } from '../store/filters.js';
import { recosOf } from '../store/recommendations.js';
import { CATS_OF } from '../config.js';

const TAB = 'podcasts';
let section = null;
let header = null;
let body = null;
let newId = null;

function render() {
  header.sync();
  const st = getFilters(TAB);
  if (!recosIn(TAB).length) { body.innerHTML = emptyState(...CATS_OF[TAB]); return; }
  if (st.type && !recosOf(st.type).length) { body.innerHTML = emptyState(st.type); return; }
  const items = results(TAB, st);
  if (!items.length) { body.innerHTML = filteredEmpty(); return; }
  body.innerHTML = `<div class="list${catsShown(TAB, st).length > 1 ? ' mixed' : ''}">${items.map((r, i) => recoRow(r, { i, newId })).join('')}</div>`;
  newId = null;
}

export default {
  name: TAB,
  tab: true,
  mount(el) {
    section = el;
    section.innerHTML = '<div class="vwrap"><div class="vbody"></div></div>';
    body = section.querySelector('.vbody');
    header = createHeader(section, {
      tab: TAB,
      title: 'Livres & podcasts',
      titleEm: 8.6,
      getCtx: () => ({}),
      segment: statusSegment(TAB)
    });
    bindSwipe(body, { onLeft: swipeStatus, onRight: toggleFav });
    bindLongPress(body, '.swipe', (el) => contextMenu(el.dataset.id));
  },
  show() { render(); },
  refresh() { render(); },
  highlight(id) { newId = id; }
};
