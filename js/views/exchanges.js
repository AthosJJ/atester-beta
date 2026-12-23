/* Échanges : une ligne par personne, avec la dernière chose échangée. Tout ce
   qu'on s'est envoyé est dans sa conversation (conversation.js). */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { badge } from '../components/tabbar.js';
import { starsInline } from '../components/rating.js';
import { openAddContact } from '../components/contacts.js';
import { talks, contactOf, hasMore, loadMore, isLoadingMore, sharesLoaded, isOpen } from '../store/social.js';
import { TOLD } from '../config.js';
import { esc, relTime } from '../utils.js';
import { back } from '../router.js';

let section, wrap;

export const talkUrl = (account) => `#/echange/${encodeURIComponent(account)}`;

/* « a vu ton film » */
export const toldText = (item) => (item.category === 'screen' && TOLD[item.subcategory]) || TOLD[item.category];

export const spinner = (size = '') => `<div class="loading ${size}"><span class="spin" role="status" aria-label="Chargement"></span></div>`;
/* Bouton du passé, remplacé par une roue pendant qu'il arrive. */
export const olderButton = () => (isLoadingMore() ? spinner('mini')
  : hasMore() ? '<button type="button" class="btn btn-soft sm older" data-act="older">Plus anciens</button>' : '');

/* « T'a envoyé « Dune » », « Toi : Merci ! », ou des étoiles et leur fiche. */
function lastThing(s) {
  const m = s.thread[s.thread.length - 1];
  if (!m) return `<span class="ellipsis">${s.sent ? 'Tu as envoyé' : 'T’a envoyé'} « ${esc(s.item.title)} »</span>`;
  const text = m.rating ? [s.item.title, m.text].filter(Boolean).join(' · ') : m.text;
  return `${m.mine ? '<span>Toi :</span>' : ''}${m.rating ? starsInline(m.rating, 14) : ''}<span class="ellipsis">${esc(text)}</span>`;
}

function row({ other, last, news }) {
  const c = contactOf(other);
  return `
    <a class="row xrow card-in" href="${talkUrl(other)}">
      ${avatar(c.face, 48)}
      <span class="row-main">
        <span class="xline"><span class="row-title"><span>${esc(c.name)}</span></span><time>${esc(relTime(last.lastAt))}</time></span>
        <span class="xline"><span class="row-said${news ? ' new' : ''}">${lastThing(last)}</span>${news ? `<span class="sr-only">, ${news} à voir</span>` : ''}${badge(news)}</span>
      </span>
    </a>`;
}

function render() {
  const list = talks();
  wrap.innerHTML = list.length ? `<div class="list">${list.map(row).join('')}</div>${olderButton()}`
    : isOpen() && !sharesLoaded() ? spinner() : `
      <div class="empty">
        <div class="empty-art" aria-hidden="true"><span class="bubble b1" style="--c:var(--accent-strong);--ci:var(--on-accent)">${icon('inbox', { size: 30 })}</span></div>
        <h3>Rien échangé pour l’instant</h3>
        <div class="actions"><button type="button" class="btn btn-primary sm" data-act="add-contact">${icon('user-plus', { size: 18 })}Ajouter un contact</button></div>
      </div>`;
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
    section.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'back') back('#/personnes');
      if (act === 'add-contact') openAddContact();
      if (act === 'older') { loadMore(); render(); }
    });
  },
  show() { render(); },
  refresh() { render(); }
};
