/* Onglet Mon profil : ma page, telle que mes contacts l'ouvrent. Ma photo, mon
   pseudo et mes coups de cœur, avec trois nombres à toucher : ce que je montre,
   mes contacts, ce que j'ai testé (le bilan). Les demandes de contact y
   attendent leur réponse. En haut : échanges, ajouter un contact, réglages. */
import { icon } from '../components/icons.js';
import { NEWS_DOT } from '../components/person-avatar.js';
import { photoButton, openAvatar } from '../components/avatar-sheet.js';
import { statBoxes } from '../components/rating.js';
import { badge } from '../components/tabbar.js';
import { ownPicks, choosePicks, pickAct } from '../components/picks.js';
import { paintCounts } from '../components/hearts.js';
import { choosePseudo, openAddContact, requestsPart, bindRequests } from '../components/contacts.js';
import { allPersons, me } from '../store/persons.js';
import { contacts, contactsKnown, inboxCount, myPseudo } from '../store/social.js';
import { glance, hasNewPicks, myPicks } from '../store/picks.js';
import { watchHearts } from '../store/hearts.js';
import { recap } from '../store/recap.js';
import { currentUid } from '../store/cloud.js';
import { on } from '../store/events.js';
import { esc, word } from '../utils.js';
import { go } from '../router.js';

let section, head, body, topbar;

/* Mon pseudo, et le nom que je me suis donné s'il y en a un. */
function names(p) {
  const pseudo = myPseudo();
  const name = p.name === 'Moi' ? '' : p.name;
  return (name || pseudo ? `<h2>${esc(name || '@' + pseudo)}</h2>` : '')
    + (name && pseudo ? `<p class="since">@${esc(pseudo)}</p>` : '')
    + (pseudo ? '' : '<button type="button" class="btn btn-soft sm" data-act="pseudo">Choisir un pseudo</button>');
}

/* Sans aucun contact, les personnes de ma liste se comptent à la place. */
function peopleBox() {
  if (!contactsKnown()) return ['–', 'contacts', '#/personnes'];
  const list = contacts();
  const persons = allPersons().filter((p) => !p.isMe).length;
  if (!list.length && persons) return [persons, word(persons, ['personne', 'personnes']), '#/personnes'];
  return [list.length, word(list.length, ['contact', 'contacts']), '#/personnes', list.some((c) => hasNewPicks(c.uid)) ? NEWS_DOT : ''];
}

function render() {
  const n = inboxCount();
  const inbox = head.querySelector('[data-act="inbox"]');
  inbox.innerHTML = icon('inbox') + badge(n);
  inbox.setAttribute('aria-label', n ? `Échanges, ${n} à voir` : 'Échanges');

  const p = me();
  if (!p) { body.innerHTML = ''; return; }
  const shown = myPicks().length;
  const { tested } = recap('');
  body.innerHTML = `
    <header class="phero">${photoButton(p)}${names(p)}</header>
    ${statBoxes([
      [shown, word(shown, ['coup de cœur', 'coups de cœur']), pickAct()],
      peopleBox(),
      [tested, word(tested, ['testée', 'testées']), '#/bilan']
    ])}
    ${requestsPart()}
    ${ownPicks()}`;
  watchHearts(shown ? currentUid() : null);
}

export default {
  name: 'profil',
  tab: true,
  mount(el) {
    section = el;
    section.innerHTML = `
      <div class="vwrap">
        <div class="vhead">
          <div class="title-row">
            <h1 class="large-title" style="--em:5.3">Mon profil</h1>
            <div class="head-actions">
              <button type="button" class="rbtn bare" data-act="inbox"></button>
              <button type="button" class="rbtn bare" data-act="add-contact" aria-label="Ajouter un contact">${icon('user-plus')}</button>
              <button type="button" class="rbtn bare" data-act="settings" aria-label="Réglages">${icon('settings')}</button>
            </div>
          </div>
        </div>
        <div class="vbody"></div>
      </div>
      <div class="topbar"><span class="spacer"></span><span class="topbar-title">Mon profil</span><span class="spacer"></span></div>`;
    head = section.querySelector('.vhead');
    body = section.querySelector('.vbody');
    topbar = section.querySelector('.topbar');
    section.addEventListener('click', (e) => {
      switch (e.target.closest('[data-act]')?.dataset.act) {
        case 'inbox': go('#/echanges'); break;
        case 'add-contact': openAddContact(); break;
        case 'settings': go('#/reglages'); break;
        case 'avatar': openAvatar(me()); break;
        case 'pseudo': choosePseudo(); break;
        case 'choose': choosePicks(); break;
        default: break;
      }
    });
    bindRequests(section);
    on('hearts', () => paintCounts(body));

    new IntersectionObserver((entries) => {
      topbar.classList.toggle('show', !entries.some((en) => en.isIntersecting) && !section.hidden);
    }, { rootMargin: '-60px 0px 0px 0px' }).observe(head);
  },
  show() { this.refresh(); },
  hide() { watchHearts(null); },
  /* Les contacts peuvent arriver après la page : le coup d'œil se fait alors. */
  refresh() {
    render();
    glance();
  }
};
