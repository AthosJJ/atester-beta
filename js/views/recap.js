/* Bilan, ouvert depuis « testées » sur mon profil : combien de recommandations
   reçues et testées, mes préférées, qui m'a bien conseillé, et l'image à
   partager. Depuis le début, ou une année, ou un mois. */
import { icon } from '../components/icons.js';
import { personRow } from '../components/person-avatar.js';
import { score, statBoxes } from '../components/rating.js';
import { recoRow } from '../components/reco-card.js';
import { recapImage } from '../components/recap-image.js';
import { textTabs, syncTabs } from '../components/text-tabs.js';
import { toast } from '../components/toast.js';
import { recap, periods, periodLabel, isYear } from '../store/recap.js';
import { shareFile } from '../services/share.js';
import { fmtNumber, localDateISO, plural, word } from '../utils.js';
import { back } from '../router.js';

let section, body;
let period = '';      // « » : depuis le début
let lastMonth = '';

const KINDS = [{ key: 'all', label: 'Tout' }, { key: 'year', label: 'Année' }, { key: 'month', label: 'Mois' }];
const kindOf = () => (!period ? 'all' : isYear(period) ? 'year' : 'month');

const boxesOf = (r) => [
  [r.received, word(r.received, ['reco reçue', 'recos reçues'])],
  [r.tested, word(r.tested, ['testée', 'testées'])],
  [r.avg == null ? '–' : fmtNumber(r.avg), 'note moyenne']
];
const part = (title, rows) => (rows.length ? `<div class="list-label"><h2>${title}</h2></div><div class="list">${rows.join('')}</div>` : '');

function render() {
  if (period) {
    const all = periods(isYear(period));
    if (!all.includes(period)) period = all.filter((p) => p < period).pop() || all[0]; // sa dernière fiche vient de partir
    section.querySelector('.period h2').textContent = periodLabel(period);
    section.querySelector('[data-act="before"]').disabled = period === all[0];
    section.querySelector('[data-act="after"]').disabled = period === all[all.length - 1];
  }
  section.querySelector('.period').hidden = !period;
  syncTabs(section, 'kind', kindOf());
  const r = recap(period);
  body.innerHTML = `
    ${statBoxes(boxesOf(r))}
    ${part('Mes préférés', r.best.map((x, i) => recoRow(x, { i })))}
    ${part('Les meilleurs conseils', r.advisers.map(({ person, n, avg }) => personRow(person, { sub: plural(n, ['reco testée', 'recos testées']), end: score(avg) })))}
    ${r.tested ? `<button type="button" class="btn btn-primary block" data-act="share">${icon('share', { size: 20 })}Partager</button>` : ''}`;
}

/* Le mois ou l'année où il s'est passé quelque chose, juste avant ou après. */
function move(by) {
  const all = periods(isYear(period));
  period = all[all.indexOf(period) + by] || period;
  render();
}

/* De l'année, on revient au mois qu'on regardait, sinon à son dernier. */
function setKind(kind) {
  if (kind === kindOf()) return;
  if (kindOf() === 'month') lastMonth = period;
  if (kind === 'all') period = '';
  else if (kind === 'year') period = (period || localDateISO()).slice(0, 4);
  else period = period && lastMonth.startsWith(period) ? lastMonth : periods(false).filter((m) => m.startsWith(period)).pop();
  render();
}

async function share() {
  const r = recap(period);
  const done = await shareFile(recapImage({ period, title: periodLabel(period), boxes: boxesOf(r), best: r.best, advisers: r.advisers }));
  if (done === 'download') toast('Image enregistrée', { icon: 'download', tone: 'ok' });
}

export default {
  name: 'bilan',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar titled" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <h1 class="navbar-title">Bilan</h1>
        <span class="spacer"></span>
      </nav>
      <div class="vwrap">
        ${textTabs('Période', KINDS, { attr: 'kind' })}
        <div class="period">
          <button type="button" class="rbtn bare" data-act="before" aria-label="Période d’avant">${icon('chevron-left', { size: 22 })}</button>
          <h2 aria-live="polite"></h2>
          <button type="button" class="rbtn bare" data-act="after" aria-label="Période d’après">${icon('chevron-right', { size: 22 })}</button>
        </div>
        <div class="recap"></div>
      </div>`;
    body = section.querySelector('.recap');
    const navbar = section.querySelector('.navbar');
    window.addEventListener('scroll', () => { if (!section.hidden) navbar.classList.toggle('solid', window.scrollY > 8); }, { passive: true });
    section.addEventListener('click', (e) => {
      const { act, kind } = e.target.closest('[data-act], [data-kind]')?.dataset || {};
      if (kind) setKind(kind);
      if (act === 'back') back('#/profil');
      if (act === 'before') move(-1);
      if (act === 'after') move(1);
      if (act === 'share') share();
    });
  },
  /* Revenu d'une fiche ouverte depuis le bilan, on retrouve la même période. */
  show(route, { dir }) {
    if (dir !== 'back') period = '';
    render();
  },
  refresh() { render(); }
};
