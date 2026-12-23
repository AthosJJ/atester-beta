/* Onglet Films & séries : grille d'affiches sur 3 colonnes (ratio 2:3),
   contrôle À voir / Vu / Tout. Appui long sur une affiche : actions rapides. */
import { createHeader, statusSegment } from './content-tab.js';
import { emptyState, filteredEmpty } from './empty.js';
import { posterTile } from '../components/reco-card.js';
import { asideFold } from '../components/fold.js';
import { bindLongPress } from '../components/swipe.js';
import { contextMenu } from '../components/reco-actions.js';
import { getFilters, listed } from '../store/filters.js';
import { recosOf } from '../store/recommendations.js';

const TAB = 'ecrans';
let section = null;
let header = null;
let body = null;
let newId = null;

function render() {
  header.sync();
  if (!recosOf('screen').length) { body.innerHTML = emptyState('screen'); return; }
  const { items, aside } = listed(TAB, getFilters(TAB));
  const grid = (list) => `<div class="poster-grid">${list.map((r, i) => posterTile(r, { i, newId })).join('')}</div>`;
  body.innerHTML = (items.length ? grid(items) : '') + asideFold(aside, grid(aside), { alone: !items.length }) || filteredEmpty();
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
      title: 'Films & séries',
      titleEm: 6.7,
      getCtx: () => ({}),
      segment: statusSegment(TAB)
    });
    bindLongPress(body, '.tile', (tile) => contextMenu(tile.dataset.id));
  },
  show() { render(); },
  refresh() { render(); },
  highlight(id) { newId = id; }
};
