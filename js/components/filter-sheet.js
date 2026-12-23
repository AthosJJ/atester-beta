/* Panneau de filtres commun aux trois onglets de contenu. Les changements
   s'appliquent en direct (la liste derrière se met à jour) et le compteur
   « Voir 12 résultats » suit. Les valeurs sans résultat sont grisées. Le tri a
   son bouton dans l'en-tête de l'onglet. */
import { openSheet } from './bottom-sheet.js';
import { avatar } from './person-avatar.js';
import { starInput, bindStarInput } from './rating.js';
import { on } from '../store/events.js';
import {
  getFilters, setFilters, resetFilters, toggleValue, facetCounts, optionsFor, results, hasTypes, labelsOf
} from '../store/filters.js';
import { subcats } from '../store/settings.js';
import { getPerson } from '../store/persons.js';
import { CATS_OF, CATEGORIES } from '../config.js';
import { esc, norm } from '../utils.js';

const section = (title, inner, extra = '') =>
  `<section class="fsec"><h3 class="field-label"><span>${title}</span>${extra}</h3>${inner}</section>`;

/* choices : [valeur, libellé] */
const chips = (k, choices) => `<div class="chips-wrap">${choices.map(([v, label]) => `
  <button type="button" class="chip" data-k="${k}" data-v="${esc(v)}" aria-pressed="false"><span class="lab">${esc(label)}</span><span class="count"></span></button>`).join('')}</div>`;

const face = (p) => `
  <button type="button" class="face" data-k="persons" data-v="${esc(p.id)}" aria-pressed="false">${avatar(p, 52)}<span class="ellipsis">${esc(p.name)}</span></button>`;

const toggle = (k, label) => `
  <button type="button" class="switch-row" data-k="${k}"><span>${label}</span><span class="switch" role="switch" aria-checked="false"></span></button>`;

export function openFilterSheet(tab, getCtx) {
  const cats = CATS_OF[tab];
  const st0 = getFilters(tab);
  const persons = optionsFor(tab, 'persons').map((o) => o.person);
  for (const id of st0.persons) {
    if (!persons.some((p) => p.id === id) && getPerson(id)) persons.push(getPerson(id));
  }
  const cities = cats.includes('place') ? optionsFor(tab, 'cities') : [];
  const platforms = cats.includes('screen') ? optionsFor(tab, 'platforms') : [];
  const values = (options) => options.map((o) => [o.value, o.value]);

  const s = openSheet({
    title: 'Filtres',
    body: [
      persons.length ? section('Personne', `<div class="slide faces">${persons.map(face).join('')}</div>`) : '',
      hasTypes(tab) ? section('Type', chips('type', cats.map((c) => [c, CATEGORIES[c].label]))) : '',
      '<div data-r="subs"></div>',
      section('Statut', chips('statuses', ['todo', 'done', 'dropped'].map((k) => [k, '']))),
      cities.length ? section('Ville', chips('cities', values(cities))) : '',
      platforms.length ? section('Plateforme', chips('platforms', values(platforms))) : '',
      `<section class="fsec">${toggle('fav', 'Favoris uniquement')}${getCtx().area ? toggle('zone', 'Zone de la carte') : ''}</section>`,
      section('Note minimale', starInput(0, { small: true, label: 'Note minimale' }), '<span class="opt" data-min></span>')
    ].join(''),
    foot: `<button type="button" class="btn btn-ghost" data-reset>Réinitialiser</button>
           <button type="button" class="btn btn-primary grow" data-apply>Voir</button>`
  });

  const stars = bindStarInput(s.body.querySelector('.stars'), {
    value: st0.minRating,
    onChange: (v) => setFilters(tab, { minRating: v })
  });

  /* Sous-catégories de l'onglet, ou du type choisi (rien tant qu'il ne l'est pas). */
  let subsOf = null;
  const paintSubs = (cat) => {
    if (cat === subsOf) return;
    subsOf = cat;
    s.body.querySelector('[data-r="subs"]').innerHTML = cat
      ? section(CATEGORIES[cat].subs, chips('subcats', subcats(cat).map((x) => [x.key, x.label])))
      : '';
  };

  const update = () => {
    const st = getFilters(tab);
    const ctx = getCtx();
    paintSubs(hasTypes(tab) ? st.type : cats[0]);
    const { status } = labelsOf(tab, st);
    const counts = {};
    for (const k of ['type', 'persons', 'subcats', 'statuses', 'cities', 'platforms']) counts[k] = facetCounts(tab, st, k, ctx);
    s.body.querySelectorAll('[data-k]').forEach((el) => {
      const { k, v } = el.dataset;
      if (k === 'fav' || k === 'zone') {
        el.querySelector('.switch').setAttribute('aria-checked', String(st[k]));
        return;
      }
      if (k === 'statuses') el.querySelector('.lab').textContent = status[v];
      const sel = k === 'type' ? st.type === v : k === 'cities' ? st.cities.some((c) => norm(c) === norm(v)) : st[k].includes(v);
      const n = k === 'cities' ? (counts.cities.get(norm(v)) || 0) : (counts[k].get(v) || 0);
      el.setAttribute('aria-pressed', String(sel));
      el.classList.toggle('on', sel);
      el.classList.toggle('off', !sel && n === 0);
      const c = el.querySelector('.count');
      if (c) c.textContent = String(n);
    });
    stars.set(st.minRating);
    s.body.querySelector('[data-min]').textContent = st.minRating ? `${st.minRating} étoile${st.minRating > 1 ? 's' : ''} et plus` : '';
    const n = results(tab, st, ctx).length;
    s.foot.querySelector('[data-apply]').textContent = n ? `Voir ${n} résultat${n > 1 ? 's' : ''}` : 'Aucun résultat';
  };

  s.body.addEventListener('click', (e) => {
    const el = e.target.closest('[data-k]');
    if (!el) return;
    const { k, v } = el.dataset;
    const st = getFilters(tab);
    if (k === 'fav' || k === 'zone') {
      setFilters(tab, { [k]: !st[k] });
    } else if (k === 'type') {
      setFilters(tab, { type: st.type === v ? '' : v, subcats: [] });
    } else if (k === 'cities') {
      const has = st.cities.some((c) => norm(c) === norm(v));
      setFilters(tab, { cities: has ? st.cities.filter((c) => norm(c) !== norm(v)) : [...st.cities, v] });
    } else {
      toggleValue(tab, k, v);
    }
  });

  const off = on('filters', ({ tab: t }) => { if (t === tab) update(); });
  const offData = on('change', update);
  s.onClose = () => { off(); offData(); };
  s.foot.querySelector('[data-reset]').addEventListener('click', () => resetFilters(tab));
  s.foot.querySelector('[data-apply]').addEventListener('click', () => s.close('apply'));
  update();
  return s;
}
