/* Page d'une personne : photo, trois nombres qui mènent à ses recommandations, +
   pour en ajouter une, ce qu'elle montre à ses contacts (sa page, la même que
   mon profil), puis ce qu'elle m'a conseillé, par statut et en sections
   repliables. Menu : échanges, renommer, contact, fusionner, bloquer, supprimer.
   Celle de « Moi » réunit mes découvertes. */
import { icon } from '../components/icons.js';
import { personChip } from '../components/person-avatar.js';
import { photoButton, openAvatar } from '../components/avatar-sheet.js';
import { statBoxes } from '../components/rating.js';
import { recoRow } from '../components/reco-card.js';
import { fold, asideFold } from '../components/fold.js';
import { textTabs, syncTabs } from '../components/text-tabs.js';
import { bindSwipe, bindLongPress } from '../components/swipe.js';
import { swipeStatus, toggleFav, contextMenu } from '../components/reco-actions.js';
import { openSheet, actionSheet, confirmSheet, promptSheet } from '../components/bottom-sheet.js';
import { openAddContact, cancelRequest, removeContact, block } from '../components/contacts.js';
import { theirPicks, openPick, addPick } from '../components/picks.js';
import { paintCounts } from '../components/hearts.js';
import { toast } from '../components/toast.js';
import {
  getPerson, allPersons, personStats, renamePerson, mergePersons, soleRecos, deletePerson, restorePerson, searchPersons
} from '../store/persons.js';
import { contactFor, askedFor, sharesWith, hasMore } from '../store/social.js';
import { watchPicks, seePicks, picksOf } from '../store/picks.js';
import { watchHearts } from '../store/hearts.js';
import { watchPage, pageOf } from '../store/pages.js';
import { on } from '../store/events.js';
import { recosByPerson, shelfOf } from '../store/recommendations.js';
import { sortRecos } from '../store/filters.js';
import { CATEGORIES, CATEGORY_KEYS } from '../config.js';
import { esc, fmtNumber, plural, reducedMotion, word } from '../utils.js';
import { back, go, replaceRoute } from '../router.js';
import { talkUrl } from './exchanges.js';
import { lastPosition } from '../services/geo.js';

let section, navbar, wrap;
let personId = null;
let statusFilter = 'all';
let allPicks = false;   // tous ses coups de cœur, ou les deux premières lignes
const hooks = { add: null };
export const personHooks = hooks;

const STATUSES = [{ key: 'all', label: 'Tout' }, { key: 'todo', label: 'À tester' }, { key: 'done', label: 'Testé' }];

/* Une section repliable par catégorie qui a quelque chose à montrer, puis ce
   qui n'est pas pour moi. */
function folds(all) {
  const statuses = statusFilter === 'all' ? [] : [statusFilter];
  const position = lastPosition();
  const sorted = sortRecos(all, 'recent');
  const shown = sorted.filter((r) => shelfOf(r) !== 'dropped' && (!statuses.length || statuses.includes(r.status)));
  const aside = sorted.filter((r) => shelfOf(r) === 'dropped');
  const rows = (list) => `<div class="list">${list.map((r, i) => recoRow(r, { i, position, who: false })).join('')}</div>`;
  return CATEGORY_KEYS.map((cat) => {
    const items = shown.filter((r) => r.category === cat);
    return items.length ? fold(cat, CATEGORIES[cat].label, items.length, rows(items)) : '';
  }).join('') + asideFold(aside, rows(aside), { alone: !shown.length }) || '<div class="empty"><p>Rien avec ce filtre.</p></div>';
}

function render() {
  const p = getPerson(personId);
  if (!p) {
    wrap.innerHTML = `<div class="empty" style="padding-top:calc(var(--sat) + 90px)"><h3>Personne introuvable</h3><p>Elle a peut-être été fusionnée ou supprimée.</p></div>`;
    navbar.querySelector('.navbar-title').textContent = '';
    return;
  }
  const s = personStats(p.id);
  const contact = contactFor(p.id);
  const pseudo = (contact || askedFor(p.id))?.pseudo;
  const friends = contact ? pageOf(contact.uid).contacts : 0;
  const all = recosByPerson(p.id);
  const picks = contact ? theirPicks(contact.uid, { brief: all.length > 0 && !allPicks }) : '';
  const jump = (n, status) => (n ? `data-jump="${status}"` : '');
  navbar.querySelector('.navbar-title').textContent = p.name;

  wrap.innerHTML = `
    <header class="phero">
      ${photoButton(p)}
      <h1>${esc(p.name)}</h1>
      ${pseudo ? `<p class="since">@${esc(pseudo)}${friends ? ` · ${plural(friends, ['contact', 'contacts'])}` : ''}</p>` : ''}
    </header>
    ${statBoxes([
      [s.total, word(s.total, ['recommandation', 'recommandations']), jump(s.total, 'all')],
      [s.done, word(s.done, ['testée', 'testées']), jump(s.done, 'done')],
      [s.avg != null ? fmtNumber(s.avg) : '–', 'note moyenne', jump(s.avg, 'done')]
    ])}
    <button type="button" class="ract" data-act="add-theirs" aria-label="Ajouter une recommandation de ${esc(p.name)}"><span class="rbtn">${icon('plus', { size: 24, stroke: 2.6 })}</span>Ajouter</button>
    ${picks}
    ${all.length
      ? `<section class="theirs">${picks ? '<h2 class="block-title">Ses recommandations</h2>' : ''}
        ${textTabs('Statut', STATUSES, { attr: 'status', current: statusFilter })}<div class="folds">${folds(all)}</div></section>`
      : picks ? '' : `<div class="empty"><p>Ajoute une recommandation de ${esc(p.name)} avec le bouton +.</p></div>`}`;
  watch(contact?.saved ? contact.uid : null);
}

/* Page d'un contact à l'écran, tenue à jour. null : fermée. */
function watch(account) {
  watchPage(account);
  watchPicks(account);
  watchHearts(account);
}

function setStatus(status) {
  statusFilter = status;
  syncTabs(wrap, 'status', status);
  wrap.querySelector('.folds').innerHTML = folds(recosByPerson(personId));
}

/* Ce qu'elle montre a été vu. */
function seen() {
  const contact = contactFor(personId);
  if (contact) seePicks(contact.uid);
}

async function rename(p) {
  const name = await promptSheet({
    title: 'Renommer', label: 'Prénom ou surnom', value: p.name, confirm: 'Renommer',
    validate: (v) => {
      if (!v) return 'Le prénom est vide.';
      const same = allPersons().find((x) => x.id !== p.id && x.name.toLowerCase() === v.toLowerCase());
      return same ? `« ${same.name} » existe déjà : utilise plutôt « Fusionner ».` : null;
    }
  });
  if (!name || name === p.name) return;
  try {
    await renamePerson(p.id, name);
    toast('Renommé', { icon: 'pencil' });
  } catch (err) {
    toast(err.message, { icon: 'triangle-alert' });
  }
}

/* Fusion : on choisit la personne qui reste (cas « Paul » et « Paulo »). */
function merge(p) {
  const others = allPersons().filter((x) => x.id !== p.id).sort((a, b) => personStats(b.id).total - personStats(a.id).total);
  if (!others.length) { toast('Aucune autre personne avec qui fusionner.'); return; }
  const close = searchPersons(p.name, { exclude: [p.id] }).slice(0, 3).map((x) => x.id);
  const ordered = [...others.filter((x) => close.includes(x.id)), ...others.filter((x) => !close.includes(x.id))];
  const s = openSheet({
    title: `Fusionner ${p.name} avec…`,
    sub: `Ses recommandations iront à la personne choisie, puis ${p.name} disparaîtra.`,
    body: `<div class="who-chips">${ordered.map((x) => personChip(x, { attrs: `data-target="${esc(x.id)}"` })).join('')}</div>`
  });
  s.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-target]');
    if (!b) return;
    const target = getPerson(b.dataset.target);
    const n = personStats(p.id).total;
    const ok = await confirmSheet({
      title: `Fusionner « ${p.name} » dans « ${target.name} » ?`,
      message: `${plural(n, ['recommandation sera attribuée', 'recommandations seront attribuées'])} à ${target.name}.`,
      confirm: 'Fusionner', icon: 'git-merge'
    });
    if (!ok) return;
    await mergePersons(p.id, target.id);
    s.close('ok');
    replaceRoute(`#/personne/${encodeURIComponent(target.id)}`);
    toast(`Fusionné avec ${target.name}`, { icon: 'git-merge' });
  });
}

async function remove(p) {
  const sole = soleRecos(p.id);
  if (sole.length) {
    const v = await actionSheet({
      title: `Impossible de supprimer ${p.name}`,
      message: `${plural(sole.length, ['recommandation ne vient', 'recommandations ne viennent'])} que de cette personne. Fusionne-la plutôt avec quelqu’un d’autre.`,
      actions: [{ label: 'Fusionner avec…', value: 'merge', icon: 'git-merge', primary: true }]
    });
    if (v === 'merge') merge(p);
    return;
  }
  const ok = await confirmSheet({ title: `Supprimer ${p.name} ?`, message: 'Ses recommandations partagées avec d’autres personnes sont conservées.', confirm: 'Supprimer', danger: true, icon: 'trash-2' });
  if (!ok) return;
  const snap = await deletePerson(p.id);
  if (!snap) return;
  back('#/personnes');
  toast(`Personne supprimée : ${p.name}`, { icon: 'trash-2', action: { label: 'Annuler', run: () => restorePerson(snap) } });
}

async function more(p) {
  const contact = contactFor(p.id);
  const asked = askedFor(p.id);
  const actions = [{ label: 'Renommer', value: 'rename', icon: 'pencil' }];
  if (contact && (sharesWith(contact.uid).length || hasMore())) actions.unshift({ label: 'Nos échanges', value: 'talk', icon: 'inbox', primary: true });
  if (!p.isMe) {
    if (contact) actions.push({ label: 'Retirer des contacts', value: 'uncontact', icon: 'user-minus' });
    else if (asked) actions.push({ label: 'Annuler la demande', value: 'cancel', icon: 'user-minus' });
    else actions.push({ label: 'Ajouter en contact', value: 'contact', icon: 'user-plus' });
    actions.push({ label: 'Fusionner avec une autre personne', value: 'merge', icon: 'git-merge' });
    if (contact) actions.push({ label: 'Bloquer', value: 'block', icon: 'ban', danger: true });
    actions.push({ label: 'Supprimer', value: 'delete', icon: 'trash-2', danger: true });
  }
  const v = await actionSheet({ title: p.name, actions });
  if (v === 'talk') go(talkUrl(contact.uid));
  if (v === 'rename') rename(p);
  if (v === 'contact') openAddContact({ personId: p.id });
  if (v === 'cancel') cancelRequest(asked.uid);
  if (v === 'uncontact') removeContact(contact.uid);
  if (v === 'block') block(contact.uid);
  if (v === 'merge') merge(p);
  if (v === 'delete') remove(p);
}

function onScroll() {
  if (section.hidden) return;
  navbar.classList.toggle('solid', window.scrollY > 150);
}

export default {
  name: 'personne',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <span class="navbar-title"></span>
        <button type="button" class="rbtn glass" data-act="more" aria-label="Plus d’actions">${icon('ellipsis', { size: 22 })}</button>
      </nav>
      <div class="vwrap"></div>`;
    navbar = section.querySelector('.navbar');
    wrap = section.querySelector('.vwrap');
    section.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act], [data-status], [data-jump], [data-pick], [data-pick-add]');
      if (!b) return;
      const p = getPerson(personId);
      const { pick, pickAdd, status, jump } = b.dataset;
      if (pick || pickAdd) {
        const contact = contactFor(personId);
        const chosen = picksOf(contact?.uid)[pick || pickAdd];
        if (chosen) (pick ? openPick : addPick)(chosen, contact);
        return;
      }
      if (status || jump) {
        setStatus(status || jump);
        if (jump) wrap.querySelector('.theirs').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
        return;
      }
      switch (b.dataset.act) {
        case 'back': back('#/personnes'); break;
        case 'more': if (p) more(p); break;
        case 'avatar': if (p) openAvatar(p); break;
        case 'add-theirs': if (p) hooks.add?.({ personId: p.id }); break;
        case 'all-picks':
          allPicks = true;
          document.documentElement.classList.add('no-anim'); // la photo ne rejoue pas son entrée
          render();
          break;
        default: break;
      }
    });
    bindSwipe(wrap, { onLeft: swipeStatus, onRight: toggleFav });
    bindLongPress(wrap, '.swipe', (x) => contextMenu(x.dataset.id));
    window.addEventListener('scroll', onScroll, { passive: true });
    on('hearts', () => paintCounts(wrap));
  },
  show(route) {
    if (route.id !== personId) { seen(); statusFilter = 'all'; allPicks = false; }
    personId = route.id;
    render();
    onScroll();
  },
  hide() {
    seen();
    watch(null);
  },
  refresh() { render(); }
};
