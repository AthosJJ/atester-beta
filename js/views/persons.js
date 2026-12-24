/* Page Contacts, ouverte depuis mon profil : les demandes, mes contacts, ceux à
   qui j'ai demandé, les personnes sans compte, puis mes découvertes. Triées par
   nombre de recommandations, avec la note moyenne de celles que j'ai testées. Un
   point signale un contact qui montre quelque chose de nouveau sur son profil. */
import { icon } from '../components/icons.js';
import { avatar, personRow, NEWS_DOT } from '../components/person-avatar.js';
import { score } from '../components/rating.js';
import { cancelRequest, contactMenu, openAddContact, requestsPart, bindRequests } from '../components/contacts.js';
import { emptyState } from './empty.js';
import { allPersons, personStats } from '../store/persons.js';
import { contacts, contactsKnown, asked } from '../store/social.js';
import { glance, hasNewPicks } from '../store/picks.js';
import { TEXT_DEBOUNCE } from '../config.js';
import { esc, norm, debounce, plural } from '../utils.js';
import { back } from '../router.js';

const SEARCH_FROM = 8;   // assez de monde pour chercher

let section, navbar, title, body, search, input, clearBtn;
let q = '';

const card = (html, i) => `<div class="card-in" style="--d:${Math.min(i * 30, 300)}ms">${html}</div>`;
const part = (title, items) => (items.length ? `<div class="list-label"><h2>${title}</h2></div><div class="list">${items.map(card).join('')}</div>` : '');

/* link : le contact correspondant, s'il y en a un. */
const row = ({ p, s, link }) => personRow(p, {
  sub: [link && '@' + link.pseudo, s.total && plural(s.total, ['reco', 'recos'])].filter(Boolean).join(' · '),
  mark: link?.linked && hasNewPicks(link.uid) ? NEWS_DOT : '',
  end: s.avg != null ? score(s.avg) : ''
});

/* Contact qui ne correspond encore à personne dans ma liste. */
const stranger = (c) => `
  <button type="button" class="row" data-${c.linked ? 'who' : 'cancel'}="${esc(c.uid)}">
    ${avatar(c.face, 48)}
    <span class="row-main"><span class="row-title"><span>@${esc(c.pseudo)}</span></span><span class="row-sub">Qui est-ce ?</span></span>
  </button>`;

function render() {
  const links = [...contacts(), ...asked()];
  const linkOf = new Map(links.filter((c) => c.person).map((c) => [c.person.id, c]));
  const people = allPersons()
    .map((p) => ({ p, s: personStats(p.id), link: linkOf.get(p.id) }))
    .filter(({ p, s }) => !p.isMe || s.total)
    .sort((a, b) => b.s.total - a.s.total || a.p.name.localeCompare(b.p.name, 'fr'));
  const strangers = links.filter((c) => !c.person);
  title.textContent = links.length || !people.length || !contactsKnown() ? 'Contacts' : 'Personnes';
  search.hidden = !q && people.length + strangers.length < SEARCH_FROM;

  const k = norm(q);
  const found = (...names) => !k || names.some((x) => norm(x).includes(k));
  const rows = (test) => people.filter((x) => test(x) && found(x.p.name, x.link?.pseudo)).map(row);
  const unknown = (linked) => strangers.filter((c) => c.linked === linked && found(c.pseudo)).map(stranger);
  const linked = [...rows((x) => x.link?.linked), ...unknown(true)];
  const waiting = [...rows((x) => x.link && !x.link.linked), ...unknown(false)];
  const others = rows((x) => !x.link && !x.p.isMe);
  const demands = k ? '' : requestsPart();
  const list = part(plural(linked.length, ['contact', 'contacts']), linked)
    + part('En attente', waiting)
    + part(plural(others.length, links.length ? ['autre personne', 'autres personnes'] : ['personne', 'personnes']), others)
    + part('Mes découvertes', rows((x) => x.p.isMe));
  body.innerHTML = demands + list || (k
    ? `<div class="empty"><h3>Personne ne s’appelle « ${esc(q)} »</h3><p>Vérifie l’orthographe, ou ajoute une recommandation avec ce prénom.</p></div>` : emptyState());
}

const pushQuery = debounce((v) => {
  q = v.trim();
  document.documentElement.classList.add('no-anim'); // on tape : les lignes ne rejouent pas leur entrée
  render();
}, TEXT_DEBOUNCE);
function clear() {
  input.value = '';
  clearBtn.hidden = true;
  q = '';
}

export default {
  name: 'personnes',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar titled" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <h1 class="navbar-title"></h1>
        <button type="button" class="rbtn glass" data-act="add-contact" aria-label="Ajouter un contact">${icon('user-plus', { size: 20 })}</button>
      </nav>
      <div class="vwrap">
        <label class="search-field">${icon('search', { size: 18 })}
          <input type="search" placeholder="Un prénom…" aria-label="Rechercher une personne" enterkeyhint="search" autocomplete="off" autocorrect="off">
          <button type="button" class="search-clear" data-act="clear" aria-label="Effacer" hidden>${icon('x', { size: 16, stroke: 2.6 })}</button>
        </label>
        <div class="vbody"></div>
      </div>`;
    navbar = section.querySelector('.navbar');
    title = navbar.querySelector('.navbar-title');
    body = section.querySelector('.vbody');
    search = section.querySelector('.search-field');
    input = search.querySelector('input');
    clearBtn = search.querySelector('.search-clear');

    section.addEventListener('click', (e) => {
      const { act, who, cancel } = e.target.closest('[data-act], [data-who], [data-cancel]')?.dataset || {};
      if (who) contactMenu(who);
      if (cancel) cancelRequest(cancel);
      if (act === 'back') back('#/profil');
      if (act === 'add-contact') openAddContact();
      if (act === 'clear') { clear(); render(); input.focus(); }
    });
    bindRequests(section);
    input.addEventListener('input', () => { clearBtn.hidden = !input.value; pushQuery(input.value); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    window.addEventListener('scroll', () => { if (!section.hidden) navbar.classList.toggle('solid', window.scrollY > 8); }, { passive: true });
  },
  /* Revenu de la fiche d'une personne, on retrouve sa recherche. */
  show(route, { dir }) {
    if (dir !== 'back') clear();
    this.refresh();
  },
  refresh() {
    render();
    glance();
  }
};
