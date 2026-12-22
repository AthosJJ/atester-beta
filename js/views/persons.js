/* Onglet Personnes : demandes à accepter, contacts, puis les autres personnes.
   Triées par nombre de recommandations, avec compteurs par catégorie et note
   moyenne de leurs recommandations testées. */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { badge } from '../components/tabbar.js';
import { accept, decline, cancelRequest, contactMenu, openAddContact } from '../components/contacts.js';
import { emptyState } from './empty.js';
import { allPersons, personStats } from '../store/persons.js';
import { contacts, asked, requests, inboxCount } from '../store/social.js';
import { TEXT_DEBOUNCE, CATEGORIES, CATEGORY_KEYS } from '../config.js';
import { esc, norm, debounce, fmtNumber, plural, relTime } from '../utils.js';
import { go } from '../router.js';

let section, head, body, input, clearBtn, topbar;
let q = '';

const card = (html, i) => `<div class="card-in" style="--d:${Math.min(i * 30, 300)}ms">${html}</div>`;
const chevron = `<span class="chev">${icon('chevron-right', { size: 18 })}</span>`;
const PENDING = '<span class="status todo">En attente</span>';

/* link : le contact correspondant, s'il y en a un. */
function row({ p, s, link }) {
  const counts = CATEGORY_KEYS.filter((k) => s.byCat[k])
    .map((k) => `<span>${icon(CATEGORIES[k].icon, { size: 14, stroke: 2.2 })}${s.byCat[k]}</span>`).join('');
  const label = `${p.name}, ${s.total} recommandation${s.total > 1 ? 's' : ''}${link && !link.linked ? ', demande en attente' : ''}`;
  return `
    <a class="row prow" href="#/personne/${encodeURIComponent(p.id)}" aria-label="${esc(label)}">
      ${avatar(p, 48)}
      <span class="row-main">
        <span class="row-title"><span>${esc(p.name)}</span>${p.isMe ? '<em class="me-tag">mes découvertes</em>' : ''}</span>
        <span class="pcounts">${link ? `<span class="at">@${esc(link.pseudo)}</span>` : ''}${counts || (link ? '' : '<span>Aucune recommandation</span>')}</span>
      </span>
      <span class="row-end side">
        ${link && !link.linked ? PENDING : s.avg != null ? `<span class="avg">${icon('star', { size: 14 })}${fmtNumber(s.avg)}</span>` : ''}
        ${chevron}
      </span>
    </a>`;
}

/* Contact qui ne correspond encore à personne dans ma liste. */
const stranger = (c) => `
  <button type="button" class="row prow" data-${c.linked ? 'who' : 'cancel'}="${esc(c.uid)}">
    ${avatar(c.face, 48)}
    <span class="row-main"><span class="row-title"><span>@${esc(c.pseudo)}</span></span><span class="row-sub">Qui est-ce ?</span></span>
    <span class="row-end side">${c.linked ? '' : PENDING}${chevron}</span>
  </button>`;

const request = (c) => `
  <div class="xcard flat request">
    ${avatar(c.face, 48)}
    <span class="row-main"><span class="row-title"><span>${esc(c.name)}</span></span><span class="row-sub">${esc((c.person ? `@${c.pseudo} · ` : '') + relTime(c.at))}</span></span>
    <span class="request-acts">
      <button type="button" class="btn btn-primary sm" data-accept="${esc(c.uid)}">Accepter</button>
      <button type="button" class="rbtn sm flat" data-decline="${esc(c.uid)}" aria-label="Refuser ${esc(c.name)}">${icon('x', { size: 18, stroke: 2.4 })}</button>
    </span>
  </div>`;

function render() {
  const n = inboxCount();
  const inbox = head.querySelector('[data-act="inbox"]');
  inbox.innerHTML = icon('inbox') + badge(n);
  inbox.setAttribute('aria-label', n ? `Échanges, ${n} à voir` : 'Échanges');

  const k = norm(q);
  const found = (...names) => !k || names.some((x) => norm(x).includes(k));
  const links = [...contacts(), ...asked()];
  const linkOf = new Map(links.filter((c) => c.person).map((c) => [c.person.id, c]));
  const people = allPersons()
    .map((p) => ({ p, s: personStats(p.id), link: linkOf.get(p.id) }))
    .filter(({ p, s, link }) => (link || !(p.isMe && s.total === 0)) && found(p.name, link?.pseudo))
    .sort((a, b) => b.s.total - a.s.total || a.p.name.localeCompare(b.p.name, 'fr'));
  const strangers = links.filter((c) => !c.person && found(c.pseudo));
  const waiting = k ? [] : requests();

  const search = `<button type="button" class="rbtn sm" data-act="psearch" aria-label="Rechercher une personne">${icon('search', { size: 18 })}</button>`;
  const hasAny = links.length || allPersons().some((p) => !p.isMe || personStats(p.id).total);
  const part = (title, items, end = '') => (items.length ? `<div class="list-label"><h2>${title}</h2>${end}</div><div class="list">${items.map(card).join('')}</div>` : '');
  const linked = [...people.filter((x) => x.link?.linked).map(row), ...strangers.filter((c) => c.linked).map(stranger),
    ...people.filter((x) => x.link && !x.link.linked).map(row), ...strangers.filter((c) => !c.linked).map(stranger)];
  const others = people.filter((x) => !x.link).map(row);
  const list = part('Contacts', linked, search)
    + part(links.length ? 'Autres personnes' : plural(others.length, ['personne', 'personnes']), others, linked.length ? '' : search);
  body.innerHTML = part('Demandes', waiting.map(request)) + list + (!hasAny ? emptyState() : k && !list.length
    ? `<div class="empty"><h3>Personne ne s’appelle « ${esc(q)} »</h3><p>Vérifie l’orthographe, ou ajoute une recommandation avec ce prénom.</p></div>` : '');
}

const pushQuery = debounce((v) => { q = v; render(); }, TEXT_DEBOUNCE);

export default {
  name: 'personnes',
  tab: true,
  mount(el) {
    section = el;
    section.innerHTML = `
      <div class="vwrap">
        <div class="vhead">
          <div class="title-row">
            <h1 class="large-title" style="--em:5.3">Personnes</h1>
            <div class="head-actions">
              <button type="button" class="rbtn" data-act="inbox"></button>
              <button type="button" class="rbtn" data-act="add-contact" aria-label="Ajouter un contact">${icon('user-plus')}</button>
              <button type="button" class="rbtn" data-act="settings" aria-label="Réglages">${icon('settings')}</button>
            </div>
          </div>
          <div class="search-row">
            <label class="search-field">${icon('search', { size: 18 })}
              <input type="search" placeholder="Un prénom…" aria-label="Rechercher une personne" enterkeyhint="search" autocomplete="off" autocorrect="off">
              <button type="button" class="search-clear" data-act="pclear" aria-label="Effacer" hidden>${icon('x', { size: 16, stroke: 2.6 })}</button>
            </label>
            <button type="button" class="text-btn" data-act="pcancel">Annuler</button>
          </div>
        </div>
        <div class="vbody"></div>
      </div>
      <div class="topbar"><span class="spacer"></span><span class="topbar-title">Personnes</span><span class="spacer"></span></div>`;
    head = section.querySelector('.vhead');
    body = section.querySelector('.vbody');
    input = head.querySelector('input');
    clearBtn = head.querySelector('[data-act="pclear"]');
    topbar = section.querySelector('.topbar');

    section.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act], [data-accept], [data-decline], [data-who], [data-cancel]');
      if (!b) return;
      const { act, accept: yes, decline: no, who, cancel } = b.dataset;
      if (yes) accept(yes);
      if (no) decline(no);
      if (who) contactMenu(who);
      if (cancel) cancelRequest(cancel);
      if (act === 'psearch') { head.classList.add('searching'); input.focus(); }
      if (act === 'pcancel') { input.value = ''; clearBtn.hidden = true; q = ''; head.classList.remove('searching'); input.blur(); render(); }
      if (act === 'pclear') { input.value = ''; clearBtn.hidden = true; q = ''; render(); input.focus(); }
      if (act === 'inbox') go('#/echanges');
      if (act === 'add-contact') openAddContact();
      if (act === 'settings') go('#/reglages');
    });
    input.addEventListener('input', () => { clearBtn.hidden = !input.value; pushQuery(input.value); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });

    let titleVisible = true;
    new IntersectionObserver((entries) => {
      titleVisible = entries.some((en) => en.isIntersecting);
      topbar.classList.toggle('show', !titleVisible && !section.hidden);
    }, { rootMargin: '-60px 0px 0px 0px' }).observe(head);
  },
  show() { render(); },
  refresh() { render(); }
};
