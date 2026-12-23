/* En-tête commun aux onglets Lieux, Films & séries et Livres & podcasts :
   grand titre, recherche, filtres et réglages, rangée de puces (types s'il y en
   a plusieurs, puis sous-catégories), onglets de texte, tri et « Au hasard »,
   puces des filtres actifs, et barre compacte quand le titre sort de l'écran.
   L'en-tête n'est jamais reconstruit : seules ses parties dynamiques sont
   synchronisées (le clavier reste ouvert). */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { openFilterSheet } from '../components/filter-sheet.js';
import { openLuck, canDraw } from '../components/luck.js';
import { actionSheet } from '../components/bottom-sheet.js';
import { textTabs, syncTabs, fitTabs } from '../components/text-tabs.js';
import { toast } from '../components/toast.js';
import {
  getFilters, setFilters, toggleValue, activeCount, activeChips, removeChip, resetFilters, recosIn, hasTypes,
  labelsOf, facetCounts, segmentOf, STATUS_PRESETS
} from '../store/filters.js';
import { subcats } from '../store/settings.js';
import { getPosition, geoErrorMessage } from '../services/geo.js';
import { CATS_OF, CATEGORIES, SORTS, TEXT_DEBOUNCE } from '../config.js';
import { esc, debounce } from '../utils.js';
import { go } from '../router.js';

const sortLabel = (key) => (SORTS.find((s) => s.key === key) || SORTS[0]).label;

async function openSortMenu(tab, getCtx) {
  const st = getFilters(tab);
  const v = await actionSheet({
    title: 'Trier par',
    actions: SORTS.filter((s) => !s.only || CATS_OF[tab].includes(s.only)).map((s) => ({ label: s.label, value: s.key, checked: s.key === st.sort }))
  });
  if (!v) return;
  if (v === 'distance' && !getCtx().position) {
    try { await getPosition(); } catch (err) { toast(geoErrorMessage(err), { icon: 'locate-fixed' }); return; }
  }
  setFilters(tab, { sort: v });
}

/* Onglets « À voir / Vu / Tout », avec le nombre de titres ; leurs libellés
   suivent la catégorie affichée. */
export const statusSegment = (tab) => ({
  label: 'Statut',
  items: Object.keys(STATUS_PRESETS).map((key) => ({ key, label: '' })),
  labels: (st) => ({ ...labelsOf(tab, st).status, all: 'Tout' }),
  get: segmentOf,
  set: (k) => setFilters(tab, { statuses: STATUS_PRESETS[k] }),
  counts: () => {
    const c = facetCounts(tab, getFilters(tab), 'statuses');
    return { todo: c.get('todo') || 0, done: c.get('done') || 0, all: [...c.values()].reduce((a, b) => a + b, 0) };
  }
});

export function createHeader(section, { tab, title, titleEm = 5, segment, getCtx }) {
  const cats = CATS_OF[tab];
  const wrap = section.querySelector('.vwrap');
  const head = document.createElement('div');
  head.className = 'vhead';
  head.innerHTML = `
    <div class="title-row">
      <h1 class="large-title" style="--em:${titleEm}">${esc(title)}</h1>
      <div class="head-actions">
        <button type="button" class="rbtn bare" data-act="search" aria-label="Rechercher">${icon('search')}</button>
        <button type="button" class="rbtn bare" data-act="filters" aria-label="Filtres">${icon('sliders-horizontal')}<span class="badge" hidden></span></button>
        <button type="button" class="rbtn bare" data-act="settings" aria-label="Réglages">${icon('settings')}</button>
      </div>
    </div>
    <div class="search-row">
      <label class="search-field">
        ${icon('search', { size: 18 })}
        <input type="search" placeholder="Rechercher" aria-label="Rechercher dans ${esc(title.toLowerCase())}"
          enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
        <button type="button" class="search-clear" data-act="clear" aria-label="Effacer la recherche" hidden>${icon('x', { size: 16, stroke: 2.6 })}</button>
      </label>
      <button type="button" class="text-btn" data-act="search-cancel">Annuler</button>
    </div>
    <div class="slide chip-row" role="toolbar" aria-label="${hasTypes(tab) ? 'Types et genres' : 'Sous-catégories'}"></div>
    <div class="tabs-row">
      ${textTabs(segment.label, segment.items, { attr: 'seg' })}
      <span class="row-acts">
        <button type="button" class="rbtn bare sort" data-act="sort">${icon('arrow-down-up', { size: 19 })}</button>
        <button type="button" class="rbtn bare" data-act="luck" aria-label="Au hasard">${icon('dices', { size: 20 })}</button>
      </span>
    </div>
    <div class="active-row" hidden></div>`;
  wrap.prepend(head);

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.innerHTML = `
    <span class="spacer"></span>
    <span class="topbar-title">${esc(title)}</span>
    <button type="button" class="rbtn bare" data-act="filters" aria-label="Filtres">${icon('sliders-horizontal')}<span class="badge" hidden></span></button>`;
  section.appendChild(topbar);

  const input = head.querySelector('input');
  const clearBtn = head.querySelector('[data-act="clear"]');
  const chipRow = head.querySelector('.chip-row');
  const tabsRow = head.querySelector('.tabs-row');
  const sortBtn = head.querySelector('.sort');
  const luckBtn = head.querySelector('[data-act="luck"]');
  const activeRow = head.querySelector('.active-row');
  let chipSig = null;

  const pushQuery = debounce((q) => setFilters(tab, { q }), TEXT_DEBOUNCE);

  function openSearch() {
    head.classList.add('searching');
    input.focus();
  }
  function closeSearch() {
    pushQuery.cancel();
    input.value = '';
    clearBtn.hidden = true;
    head.classList.remove('searching');
    input.blur();
    if (getFilters(tab).q) setFilters(tab, { q: '' });
  }

  const onClick = (e) => {
    const el = e.target.closest('[data-act], [data-type], [data-sub], [data-seg], [data-chip]');
    if (!el) return;
    if (el.dataset.type) {
      setFilters(tab, { type: getFilters(tab).type === el.dataset.type ? '' : el.dataset.type, subcats: [] });
      return;
    }
    if (el.dataset.sub !== undefined) {
      if (el.dataset.sub === '*') setFilters(tab, { type: '', subcats: [] });
      else toggleValue(tab, 'subcats', el.dataset.sub);
      return;
    }
    if (el.dataset.seg) { segment.set(el.dataset.seg); return; }
    if (el.dataset.chip !== undefined) {
      const chips = activeChips(tab, getFilters(tab), getCtx());
      if (el.dataset.chip === 'all') resetFilters(tab);
      else removeChip(tab, chips[Number(el.dataset.chip)]);
      return;
    }
    switch (el.dataset.act) {
      case 'search': openSearch(); break;
      case 'search-cancel': closeSearch(); break;
      case 'clear':
        pushQuery.cancel();
        input.value = '';
        clearBtn.hidden = true;
        setFilters(tab, { q: '' });
        input.focus();
        break;
      case 'filters': openFilterSheet(tab, getCtx); break;
      case 'settings': go('#/reglages'); break;
      case 'sort': openSortMenu(tab, getCtx); break;
      case 'luck': openLuck(tab, getCtx); break;
      default: break;
    }
  };
  section.addEventListener('click', onClick);

  input.addEventListener('input', () => {
    clearBtn.hidden = !input.value;
    pushQuery(input.value);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); pushQuery.cancel(); setFilters(tab, { q: input.value }); input.blur(); }
    if (e.key === 'Escape') closeSearch();
  });

  /* Barre compacte quand le grand titre sort de l'écran (hors mode carte). */
  let titleVisible = true;
  const io = new IntersectionObserver((entries) => {
    titleVisible = entries.some((en) => en.isIntersecting);
    syncTopbar();
  }, { rootMargin: '-60px 0px 0px 0px' });
  io.observe(head.querySelector('.title-row'));
  io.observe(head.querySelector('.search-row'));
  function syncTopbar() {
    const show = !titleVisible && !section.classList.contains('map-mode') && !section.hidden && window.scrollY > 40;
    topbar.classList.toggle('show', show);
  }
  window.addEventListener('scroll', () => { if (!section.hidden) syncTopbar(); }, { passive: true });

  /* Sous-catégories utilisées ; avec plusieurs types, celles du type choisi. */
  function renderChips(pool, st) {
    const cat = hasTypes(tab) ? st.type : cats[0];
    const used = new Set(pool.filter((r) => r.category === cat).map((r) => r.subcategory));
    const list = cat ? subcats(cat).filter((s) => used.has(s.key) || st.subcats.includes(s.key)) : [];
    const sig = cat + list.map((s) => s.key + s.label).join('|');
    if (sig !== chipSig) {
      chipSig = sig;
      const left = chipRow.scrollLeft;
      chipRow.innerHTML = `
        <button type="button" class="chip" data-sub="*" aria-pressed="false">Tous</button>
        ${hasTypes(tab) ? cats.map((c) => `<button type="button" class="chip" data-type="${c}" aria-pressed="false">${esc(CATEGORIES[c].label)}</button>`).join('')
          + (list.length ? '<span class="chip-sep" aria-hidden="true"></span>' : '') : ''}
        ${list.map((s) => `<button type="button" class="chip" data-sub="${esc(s.key)}" aria-pressed="false">${esc(s.label)}</button>`).join('')}`;
      chipRow.scrollLeft = left;
    }
    chipRow.querySelectorAll('[data-sub], [data-type]').forEach((b) => {
      const { sub, type } = b.dataset;
      const on = type ? type === st.type : sub === '*' ? !st.subcats.length && !st.type : st.subcats.includes(sub);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function renderTabs(st) {
    syncTabs(tabsRow, 'seg', segment.get(st), { labels: segment.labels?.(st), counts: segment.counts?.() });
    fitTabs(tabsRow.querySelector('.tabs'));
    sortBtn.setAttribute('aria-label', `Trier : ${sortLabel(st.sort)}`);
    sortBtn.classList.toggle('on', sortLabel(st.sort) !== SORTS[0].label);
  }

  function renderActive() {
    const chips = activeChips(tab, getFilters(tab), getCtx());
    activeRow.hidden = !chips.length;
    activeRow.innerHTML = chips.map((c, i) => `
      <button type="button" class="fchip" data-chip="${i}" aria-label="Retirer le filtre ${esc(c.label)}">
        ${c.person ? avatar(c.person, 24) : (c.icon ? icon(c.icon, { size: 14, stroke: 2.4 }) : '')}
        <span>${esc(c.label)}</span><span class="x">${icon('x', { size: 13, stroke: 2.8 })}</span>
      </button>`).join('') + (chips.length > 1 ? '<button type="button" class="fchip clear-all" data-chip="all">Tout effacer</button>' : '');
  }

  function sync() {
    const st = getFilters(tab);
    const pool = recosIn(tab);
    const empty = pool.length === 0;
    chipRow.hidden = empty;
    tabsRow.hidden = empty && !segment.alwaysShow;
    sortBtn.hidden = empty;
    luckBtn.hidden = !canDraw(tab, getCtx());
    head.querySelector('[data-act="search"]').hidden = empty;
    head.querySelector('[data-act="filters"]').hidden = empty;
    if (!empty) renderChips(pool, st);
    renderTabs(st);
    renderActive();
    const n = activeCount(tab, st, getCtx());
    section.querySelectorAll('[data-act="filters"] .badge').forEach((b) => { b.hidden = !n; b.textContent = String(n); });
    head.querySelector('[data-act="search"]').classList.toggle('on', Boolean(st.q));
    if (st.q && document.activeElement !== input) {
      input.value = st.q;
      clearBtn.hidden = false;
      head.classList.add('searching');
    } else if (!st.q && document.activeElement !== input && head.classList.contains('searching') && !input.value) {
      head.classList.remove('searching');
    }
    syncTopbar();
  }

  return { head, sync, openSearch, syncTopbar };
}
