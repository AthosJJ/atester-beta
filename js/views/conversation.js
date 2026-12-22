/* Une reco envoyée ou reçue, et la conversation qui la suit. */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { starsInline } from '../components/rating.js';
import { itemCard, addShare, declineShare } from '../components/send.js';
import { block } from '../components/contacts.js';
import { openSheet, actionSheet, confirmSheet } from '../components/bottom-sheet.js';
import { toast } from '../components/toast.js';
import {
  getShare, contactOf, canReply, isWaiting, ownReco, reply, markSeen, deleteShare, reportShare, socialMessage,
  sharesLoaded, hasMore, loadMore, isOpen, TEXT_MAX, THREAD_MAX
} from '../store/social.js';
import { sentState } from './exchanges.js';
import { esc, dayLabel } from '../utils.js';
import { back } from '../router.js';

let section, nav, top, thread, bar, input;
let id = null;
let drawn = null;   // conversation affichée
let lines = [];     // ses bulles et ses dates, telles qu'à l'écran
const drafts = new Map();

const plainText = (s) => esc(s).replace(/\n/g, '<br>');
const bubble = ({ mine, text, rating, wait }) => `
  <div class="bub${mine ? ' me' : ''}${rating ? ' note' : ''}${wait ? ' wait' : ''}"><span class="sr-only">${mine ? 'Toi' : esc(contactOf(getShare(id).other).name)} : </span>${rating ? starsInline(rating, 19) : ''}${text ? `<span>${plainText(text)}</span>` : ''}</div>`;

/* La fiche dont on parle : la mienne si je l'ai, sinon de quoi l'ajouter. */
function itemBlock(s) {
  const own = ownReco(s);
  const mineToo = !s.sent || s.kind === 'avis';
  const end = !mineToo ? sentState(s) : own && !s.sent && s.kind === 'reco' ? '<span class="status todo">Dans ta liste</span>' : '';
  const inner = itemCard(s.item, end);
  const choice = isWaiting(s) ? `
    <div class="xacts">
      <button type="button" class="btn btn-ghost sm" data-act="no">Non merci</button>
      <button type="button" class="btn btn-primary sm" data-act="yes">${icon('plus', { size: 18, stroke: 2.6 })}Ajouter</button>
    </div>`
    : !s.sent && s.kind === 'reco' && !own ? `<div class="xacts"><button type="button" class="btn btn-soft sm" data-act="yes">${icon('plus', { size: 18, stroke: 2.6 })}Ajouter</button></div>` : '';
  return own ? `<a class="xcard flat" href="#/reco/${encodeURIComponent(own.id)}">${inner}</a>${choice}` : `<div class="xcard flat">${inner}</div>${choice}`;
}

function render() {
  const s = getShare(id);
  const c = s && contactOf(s.other);
  nav.querySelector('.conv-who').innerHTML = !s ? '' : c.person
    ? `<a href="#/personne/${encodeURIComponent(c.person.id)}">${avatar(c.face, 28)}<span class="ellipsis">${esc(c.name)}</span></a>`
    : `${avatar(c.face, 28)}<span class="ellipsis">${esc(c.name)}</span>`;
  nav.querySelector('[data-act="more"]').hidden = !s;
  bar.hidden = !s || !canReply(s);
  if (!s) {
    // Plus ancienne que la première page (app rouverte ici) : on remonte.
    if (isOpen() && sharesLoaded() && hasMore()) loadMore();
    top.innerHTML = isOpen() && !sharesLoaded() ? '<div class="loading"><span class="spin" role="status" aria-label="Chargement"></span></div>'
      : '<div class="empty"><h3>Conversation introuvable</h3><p>Elle a peut-être été supprimée.</p></div>';
    delete top.dataset.html;
    thread.innerHTML = '';
    drawn = null;
    lines = [];
    return;
  }
  const item = itemBlock(s);
  if (top.dataset.html !== item) { top.innerHTML = item; top.dataset.html = item; }
  drawThread(s);
  if (!document.hidden) markSeen(s);
}

/* Seules les bulles nouvelles ou changées sont refaites : ni clignotement, ni
   relecture de toute la conversation par un lecteur d'écran. */
function drawThread(s) {
  const all = [...(s.text ? [{ mine: s.sent, text: s.text, rating: 0, at: s.at }] : []), ...s.thread];
  const next = [];
  let day = '';
  all.forEach((m, i) => {
    const d = dayLabel(m.at);
    if (d !== day) next.push(`<span class="day">${esc(d)}</span>`);
    day = d;
    next.push(bubble({ ...m, wait: s.pending && m.mine && i === all.length - 1 }));
  });
  if (!canReply(s)) next.push(`<span class="day">${s.thread.length >= THREAD_MAX ? 'Conversation complète' : 'Vous n’êtes plus en contact'}</span>`);
  const same = drawn === s.id;
  const atEnd = end() - window.scrollY - window.innerHeight < 160;
  const grew = same && next.length > lines.length;
  if (!same) { thread.innerHTML = ''; lines = []; }
  next.forEach((html, i) => {
    if (lines[i] === html) return;
    if (thread.children[i]) { thread.children[i].outerHTML = html; return; }
    thread.insertAdjacentHTML('beforeend', html);
    if (same) thread.lastElementChild.classList.add('pop');
  });
  while (thread.children.length > next.length) thread.lastElementChild.remove();
  drawn = s.id;
  lines = next;
  if (grew && (atEnd || all[all.length - 1].mine)) toEnd(true);
}

const end = () => document.documentElement.scrollHeight;
function toEnd(smooth = false) { window.scrollTo({ top: end(), behavior: smooth ? 'smooth' : 'auto' }); }

/* Le champ grandit avec le texte, jusqu'à cinq lignes ; la page garde sa place
   sous la dernière bulle. */
function fit() {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
  section.style.setProperty('--bar', `${bar.offsetHeight}px`);
  bar.querySelector('.send').disabled = !input.value.trim();
}

function send() {
  const s = getShare(id);
  const text = input.value.trim();
  if (!s || !text) return;
  const sentIn = id;
  input.value = '';
  drafts.delete(id);
  fit();
  // Pas de vibration ici : sur iPhone, elle passe par un champ caché qui
  // prendrait la main et fermerait le clavier.
  reply(id, { text }).catch((err) => {
    toast(err.kind === 'refused' ? 'Message refusé' : socialMessage(err), { icon: 'triangle-alert' });
    if (id === sentIn && !input.value) { input.value = text; fit(); } else drafts.set(sentIn, text);
  });
}

/* ——— Menu ——— */

const REASONS = [['harcelement', 'Harcèlement'], ['illicite', 'Contenu illégal'], ['indesirable', 'Indésirable'], ['autre', 'Autre']];

function openReport(s) {
  const c = contactOf(s.other);
  const sheet = openSheet({
    title: `Signaler ${c.name}`,
    body: `<div class="who-chips ink">${REASONS.map(([key, label]) => `<button type="button" class="pchip plain" data-reason="${key}" aria-pressed="false">${label}</button>`).join('')}</div>
      <textarea class="textarea" rows="3" maxlength="${TEXT_MAX}" placeholder="Précise si tu veux…" aria-label="Précisions"></textarea>`,
    foot: `<button type="button" class="btn btn-primary" data-ok disabled>${icon('flag', { size: 19 })}Signaler</button>`
  });
  const ok = sheet.foot.querySelector('[data-ok]');
  let reason = null;
  sheet.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reason]');
    if (!b) return;
    reason = b.dataset.reason;
    sheet.body.querySelectorAll('[data-reason]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    ok.disabled = false;
  });
  ok.addEventListener('click', async () => {
    if (ok.classList.contains('busy')) return;
    ok.classList.add('busy');
    try {
      const sent = await reportShare(s, { reason, text: sheet.body.querySelector('textarea').value });
      sheet.close('ok');
      if (await block(s.other, sent ? 'Signalement envoyé' : 'Signalement envoyé au retour du réseau')) leave();
    } catch (err) {
      ok.classList.remove('busy');
      toast(socialMessage(err), { icon: 'triangle-alert' });
    }
  });
}

const leave = () => back('#/echanges');

async function more() {
  const s = getShare(id);
  if (!s) return;
  const c = contactOf(s.other);
  const untouched = s.sent && s.kind === 'reco' && !s.added && !s.thread.length;
  const v = await actionSheet({
    title: c.name,
    actions: [
      { label: 'Signaler', value: 'report', icon: 'flag' },
      { label: 'Bloquer', value: 'block', icon: 'ban' },
      { label: untouched ? 'Annuler l’envoi' : 'Supprimer la conversation', value: 'delete', icon: 'trash-2', danger: true }
    ]
  });
  if (v === 'report') openReport(s);
  if (v === 'block' && await block(s.other)) leave();
  if (v === 'delete') {
    const ok = await confirmSheet({
      title: untouched ? 'Annuler l’envoi ?' : 'Supprimer la conversation ?',
      message: `Elle disparaîtra aussi chez ${c.name}.`,
      confirm: untouched ? 'Annuler l’envoi' : 'Supprimer', danger: true, icon: 'trash-2'
    });
    if (!ok) return;
    try {
      await deleteShare(s.id);
      leave();
      toast(untouched ? 'Envoi annulé' : 'Conversation supprimée', { icon: 'trash-2' });
    } catch (err) { toast(socialMessage(err), { icon: 'triangle-alert' }); }
  }
}

export default {
  name: 'echange',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar titled" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <h1 class="conv-who"></h1>
        <button type="button" class="rbtn glass" data-act="more" aria-label="Plus d’actions">${icon('ellipsis', { size: 22 })}</button>
      </nav>
      <div class="vwrap"><div class="conv-top"></div><div class="thread" role="log" aria-label="Messages"></div></div>
      <form class="msg-bar" hidden>
        <textarea rows="1" maxlength="${TEXT_MAX}" placeholder="Message" aria-label="Message" enterkeyhint="send"></textarea>
        <button type="submit" class="rbtn send" aria-label="Envoyer" disabled>${icon('send', { size: 19 })}</button>
      </form>`;
    nav = section.querySelector('.navbar');
    top = section.querySelector('.conv-top');
    thread = section.querySelector('.thread');
    bar = section.querySelector('.msg-bar');
    input = bar.querySelector('textarea');
    section.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'back') leave();
      if (act === 'more') more();
      if (act === 'yes') addShare(id);
      if (act === 'no') declineShare(id);
    });
    bar.addEventListener('submit', (e) => { e.preventDefault(); send(); });
    // Le bouton ne prend pas le focus : le clavier reste ouvert entre deux messages.
    bar.querySelector('.send').addEventListener('mousedown', (e) => e.preventDefault());
    input.addEventListener('input', () => { drafts.set(id, input.value); fit(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    // Clavier ouvert : la fin de la conversation reste visible.
    input.addEventListener('focus', () => [120, 350, 600].forEach((t) => setTimeout(() => { if (document.activeElement === input) toEnd(); }, t)));
    window.addEventListener('scroll', () => { if (!section.hidden) nav.classList.toggle('solid', window.scrollY > 8); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!section.hidden && !document.hidden) render(); });
  },
  show(route) {
    id = route.id;
    drawn = null;
    input.value = drafts.get(id) || '';
    render();
    fit();
  },
  /* On arrive sur les derniers messages. */
  startAt: () => end(),
  hide() { input.blur(); },
  refresh() { render(); }
};
