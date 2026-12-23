/* « Au hasard » : une fiche tirée parmi ce qui reste à tester, avec les filtres
   en cours. Rien ne ressort avant que tout soit passé ; pour un lieu, d'abord ce
   qui est à moins d'un kilomètre, puis de cinq. */
import { icon } from './icons.js';
import { avatar, namesText } from './person-avatar.js';
import { bigVisual, factsHtml } from './reco-card.js';
import { openSheet } from './bottom-sheet.js';
import { toast } from './toast.js';
import { getFilters, filterRecos } from '../store/filters.js';
import { personsOf } from '../store/persons.js';
import { getPosition, geoErrorMessage } from '../services/geo.js';
import { esc, distanceKm, fmtDistance, haptic, reducedMotion, wait } from '../utils.js';

const RINGS = [1, 5];       // kilomètres
const FRAMES = 7;           // visuels qui défilent avant le bon
const FRAME = 85;           // millisecondes

const seen = new Set();     // déjà sorties depuis l'ouverture de l'app

const candidates = (tab, ctx) => filterRecos(tab, { ...getFilters(tab), statuses: ['todo'] }, ctx);
export const canDraw = (tab, ctx) => candidates(tab, ctx).length > 1;

const distanceOf = (r, position) => (position && r.category === 'place' && r.details.lat != null ? distanceKm(position, r.details) : null);
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];

function draw(pool, position, current) {
  let left = pool.filter((r) => !seen.has(r.id));
  if (!left.length) {
    pool.forEach((r) => seen.delete(r.id));
    left = pool.filter((r) => r.id !== current || pool.length === 1);
  }
  const ring = (r) => {
    const km = distanceOf(r, position);
    const i = km === null ? -1 : RINGS.findIndex((max) => km <= max);
    return i < 0 ? RINGS.length : i;
  };
  const nearest = Math.min(...left.map(ring));
  const r = oneOf(left.filter((x) => ring(x) === nearest));
  seen.add(r.id);
  return r;
}

function card(r, position) {
  const km = distanceOf(r, position);
  const people = personsOf(r);
  return `
    <h2 class="dtitle">${esc(r.title)}</h2>
    ${factsHtml(r)}
    ${km === null ? '' : `<p class="dline">${fmtDistance(km)}</p>`}
    ${people.length ? `<div class="peek-who">${people.slice(0, 3).map((p) => avatar(p, 28)).join('')}<span class="ellipsis">${esc(namesText(people))}</span></div>` : ''}`;
}

export function openLuck(tab, getCtx) {
  let current = null;
  let busy = false;
  const s = openSheet({
    title: 'Au hasard',
    body: `
      <div class="luck${tab === 'lieux' ? ' places' : ''}">
        <div class="luck-visual"></div>
        <div class="luck-card" aria-live="polite"></div>
        ${tab === 'lieux' ? `<button type="button" class="btn btn-ghost sm" data-near>${icon('locate-fixed', { size: 17 })}Près de moi</button>` : ''}
      </div>`,
    foot: `<button type="button" class="btn btn-ghost" data-again>${icon('dices', { size: 20 })}Un autre</button>
      <button type="button" class="btn btn-primary" data-open="">Voir la fiche</button>`
  });
  const root = s.body.querySelector('.luck');
  const visual = root.querySelector('.luck-visual');
  const text = root.querySelector('.luck-card');
  const near = root.querySelector('[data-near]');

  async function next() {
    if (busy) return;
    const { position, ...ctx } = getCtx();
    const pool = candidates(tab, ctx);
    if (!pool.length) { s.close('code'); return; }
    busy = true;
    const r = draw(pool, position, current);
    current = r.id;
    s.foot.querySelector('[data-open]').dataset.open = r.id;
    if (near) near.hidden = Boolean(position);
    root.classList.add('drawing');
    text.innerHTML = card(r, position); // déjà là, invisible : le panneau garde sa hauteur
    if (pool.length > 1 && !reducedMotion()) {
      let shown = null;
      for (let i = 0; i < FRAMES && !s.closed; i++) {
        shown = oneOf(pool.filter((x) => x !== shown));
        visual.innerHTML = bigVisual(shown, 'w342');
        await wait(FRAME);
      }
    }
    visual.innerHTML = bigVisual(r, 'w342');
    root.classList.remove('drawing');
    haptic();
    busy = false;
  }

  s.foot.querySelector('[data-again]').addEventListener('click', next);
  near?.addEventListener('click', async () => {
    near.classList.add('busy');
    try {
      await getPosition();
      seen.clear();
      next();
    } catch (err) {
      toast(geoErrorMessage(err), { icon: 'locate-fixed' });
    } finally {
      near.classList.remove('busy');
    }
  });
  next();
}
