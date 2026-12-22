/* Échanges. Reçues : les recos à ajouter ou à écarter, puis ce que mes contacts
   m'ont répondu. Envoyées : ce que j'ai envoyé, et si c'est dans leur liste. */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { starsInline } from '../components/rating.js';
import { addShare, declineShare } from '../components/send.js';
import { openAddContact } from '../components/contacts.js';
import { thumb, subline } from '../components/reco-card.js';
import {
  waiting, received, sentShares, contactOf, isNew, isMyAdvice, markAllSeen, hasMore, loadMore, sharesLoaded, isOpen
} from '../store/social.js';
import { TOLD } from '../config.js';
import { esc, relTime } from '../utils.js';
import { back } from '../router.js';

let section, wrap;
let tab = 'in';
const fresh = new Set(); // nouveautés de cette visite : leur point reste jusqu'au départ

const link = (s) => `#/echange/${encodeURIComponent(s.id)}`;

/* « a vu ton film » */
export const toldText = (item) => (item.category === 'screen' && TOLD[item.subcategory]) || TOLD[item.category];

const dot = (s) => (fresh.has(s.id) ? '<span class="dot" role="img" aria-label="Nouveau"></span>' : '');

/* Reco à découvrir : d'où elle vient, la fiche, le mot, et les deux choix. */
function card(s) {
  const c = contactOf(s.other);
  return `
    <article class="xcard card-in">
      <div class="xfrom">${avatar(c.face, 28)}<b class="ellipsis">${esc(c.name)}</b>${dot(s)}<time>${esc(relTime(s.at))}</time></div>
      <a class="xitem" href="${link(s)}">
        ${thumb(s.item, 58, 58)}
        <span class="row-main"><span class="row-title"><span>${esc(s.item.title)}</span></span><span class="row-sub">${esc(subline(s.item))}</span>
          ${s.text ? `<span class="said">${esc(s.text)}</span>` : ''}</span>
      </a>
      <div class="xacts">
        <button type="button" class="btn btn-ghost sm" data-no="${esc(s.id)}">Non merci</button>
        <button type="button" class="btn btn-primary sm" data-yes="${esc(s.id)}">${icon('plus', { size: 18, stroke: 2.6 })}Ajouter</button>
      </div>
    </article>`;
}

/* Une conversation : la dernière chose dite, note comprise. */
function talk(s) {
  const c = contactOf(s.other);
  const last = s.thread[s.thread.length - 1];
  const title = last?.rating && !last.mine && isMyAdvice(s) ? `${c.name} ${toldText(s.item)}` : c.name;
  return `
    <a class="row xrow card-in" href="${link(s)}">
      ${avatar(c.face, 44)}
      <span class="row-main"><span class="row-title"><span>${esc(title)}</span>${dot(s)}</span>
        ${last ? `<span class="row-said">${last.mine ? 'Toi : ' : ''}${last.rating ? starsInline(last.rating, 15) : ''}<span class="ellipsis">${esc(last.text)}</span></span>` : ''}
        <span class="row-sub">${esc(s.item.title)} · ${esc(relTime(s.lastAt))}</span></span>
      ${s.added && !last ? '<span class="row-end"><span class="status todo">Dans ta liste</span></span>' : ''}
    </a>`;
}

export const sentState = (s) => `<span class="status ${s.added ? 'done' : 'todo'}">${s.added ? icon('check', { size: 13, stroke: 3 }) + 'Dans sa liste' : 'Envoyée'}</span>`;

function sentRow(s) {
  const mine = s.kind === 'avis' && s.thread[0];
  const who = `${mine ? 'Ton avis à' : 'À'} ${contactOf(s.other).name}`;
  return `
    <a class="row xrow card-in" href="${link(s)}">
      ${thumb(s.item, 46, 46)}
      <span class="row-main"><span class="row-title"><span>${esc(s.item.title)}</span></span>
        <span class="row-sub">${esc(who)} · ${esc(relTime(s.at))}</span></span>
      <span class="row-end">${mine ? (mine.rating ? starsInline(mine.rating, 16) : '') : sentState(s)}</span>
    </a>`;
}

const empty = (text) => `
  <div class="empty">
    <div class="empty-art" aria-hidden="true"><span class="bubble b1" style="--c:var(--accent-strong);--ci:var(--on-accent)">${icon(tab === 'in' ? 'inbox' : 'send', { size: 30 })}</span></div>
    <h3>${text}</h3>
    <div class="actions"><button type="button" class="btn btn-primary sm" data-act="add-contact">${icon('user-plus', { size: 18 })}Ajouter un contact</button></div>
  </div>`;

function render() {
  const wait = waiting();
  const list = tab === 'in' ? [...wait.map(card), ...received().map(talk)] : sentShares().map(sentRow);
  const body = list.length ? `<div class="list">${list.join('')}</div>`
    : isOpen() && !sharesLoaded() ? '<div class="loading"><span class="spin" role="status" aria-label="Chargement"></span></div>'
      : empty(tab === 'in' ? 'Rien reçu pour l’instant' : 'Rien envoyé pour l’instant');
  wrap.innerHTML = `
    <div class="seg" role="group" aria-label="Échanges" style="--n:2;--i:${tab === 'in' ? 0 : 1}">
      <span class="seg-thumb" aria-hidden="true"></span>
      <button type="button" data-tab="in" aria-pressed="${tab === 'in'}">Reçues${wait.length ? ` <span class="n">${wait.length}</span>` : ''}</button>
      <button type="button" data-tab="out" aria-pressed="${tab === 'out'}">Envoyées</button>
    </div>
    ${body}
    ${list.length && hasMore() ? '<button type="button" class="btn btn-soft block sm" data-act="older" style="margin-top:14px">Plus anciennes</button>' : ''}`;
}

/* Ce qui s'affiche dans Reçues est vu ; les nouveautés gardent un point. */
function look() {
  if (tab === 'in' && !document.hidden) [...waiting(), ...received()].filter(isNew).forEach((s) => fresh.add(s.id));
  render();
  if (tab === 'in' && !document.hidden) markAllSeen();
}

export default {
  name: 'echanges',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar titled" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <h1 class="navbar-title">Échanges</h1>
        <span style="width:44px"></span>
      </nav>
      <div class="vwrap"></div>`;
    wrap = section.querySelector('.vwrap');
    const navbar = section.querySelector('.navbar');
    window.addEventListener('scroll', () => { if (!section.hidden) navbar.classList.toggle('solid', window.scrollY > 8); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!section.hidden && !document.hidden) look(); });
    section.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act], [data-tab], [data-yes], [data-no]');
      if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; document.documentElement.classList.remove('no-anim'); look(); return; }
      if (b.dataset.yes) { addShare(b.dataset.yes); return; }
      if (b.dataset.no) { declineShare(b.dataset.no); return; }
      if (b.dataset.act === 'back') back('#/personnes');
      if (b.dataset.act === 'add-contact') openAddContact();
      if (b.dataset.act === 'older') loadMore();
    });
  },
  show(route, { dir } = {}) {
    if (dir !== 'back') tab = route.params.vue === 'envoyees' ? 'out' : 'in';
    look();
  },
  hide() { fresh.clear(); },
  refresh() { look(); }
};
