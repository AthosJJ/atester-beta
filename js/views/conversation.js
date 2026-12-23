/* Tout ce qu'on s'est envoyé avec une personne, à la suite : les recos, où elles
   en sont, et les messages qui les suivent. Une reco refusée y reste, et peut
   encore être ajoutée. */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { starsInline } from '../components/rating.js';
import { itemCard, addShare, declineShare } from '../components/send.js';
import { block } from '../components/contacts.js';
import { openSheet, actionSheet, confirmSheet } from '../components/bottom-sheet.js';
import { toast } from '../components/toast.js';
import {
  stream, sharesWith, getShare, contactOf, canReply, talkingAbout, isWaiting, isRefused, ownReco, reply, markSeen, firstUnread,
  deleteShare, report, socialMessage, sharesLoaded, hasMore, loadMore, isLoadingMore, isOpen, isBlocked, TEXT_MAX
} from '../store/social.js';
import { talkUrl, toldText, olderButton, spinner } from './exchanges.js';
import { esc, capital, dayLabel, localDateISO, plural } from '../utils.js';
import { back, replaceRoute } from '../router.js';

let section, nav, older, thread, bar, input, aimed, upward;
let other = null;          // le compte dont on lit la conversation
let aim = null;            // reco choisie par « Répondre » ; sinon, la dernière dont on a parlé
let start = '';            // première ligne pas encore lue, à l'ouverture
const drawn = new Map();   // clé → { html, el } : les lignes à l'écran, dans l'ordre
const drafts = new Map();  // compte → { text, aim }

const plainText = (s) => esc(s).replace(/\n/g, '<br>');
const keyOf = ({ s, m, i }) => (m ? `${s.id}:${i}` : s.id);
const speaker = (mine) => `<span class="sr-only">${mine ? 'Toi' : esc(contactOf(other).name)} : </span>`;

/* ——— Lignes ——— */

const done = (text) => `<span class="status done">${icon('check', { size: 13, stroke: 3 })}${text}</span>`;
const plain = (text) => `<span class="status todo">${text}</span>`;
const add = (s, look) => `<button type="button" class="btn ${look} sm" data-yes="${esc(s.id)}">${icon('plus', { size: 18, stroke: 2.6 })}Ajouter</button>`;

/* Ce qu'une reco est devenue. own : la fiche de ma liste, s'il y en a une. */
function outcome(s, own) {
  if (s.kind === 'avis') return s.sent ? plain('Ton avis') : done(esc(capital(toldText(s.item))));
  if (s.sent) return s.added ? done('Dans sa liste') : plain('Envoyée');
  if (own) return plain('Dans ta liste');
  return (isRefused(s) ? plain('Refusée') : '') + add(s, 'btn-soft');
}

/* Une reco : la fiche, le mot qui l'accompagne, et la suite. */
function card(s) {
  const own = ownReco(s);
  const id = esc(s.id);
  const refused = isRefused(s) && !own;
  const foot = isWaiting(s)
    ? `<div class="xacts"><button type="button" class="btn btn-ghost sm" data-no="${id}">Non merci</button>${add(s, 'btn-primary')}</div>`
    : `<div class="xend">${outcome(s, own)}</div>`;
  const item = own ? `<a class="xitem" href="#/reco/${encodeURIComponent(own.id)}">${itemCard(s.item)}</a>` : `<div class="xitem">${itemCard(s.item)}</div>`;
  return `
    <article class="xcard${s.sent ? ' me' : ''}${refused ? ' refused' : ''}${s.sent && s.pending && !s.thread.length ? ' wait' : ''}">
      ${speaker(s.sent)}
      <div class="xhead">${item}<button type="button" class="rbtn bare sm" data-menu="${id}" aria-label="Plus d’actions pour ${esc(s.item.title)}">${icon('ellipsis', { size: 18 })}</button></div>
      ${s.text ? `<p class="said">${plainText(s.text)}</p>` : ''}${foot}
    </article>`;
}

/* Un message. quoted : il ne suit pas sa reco à l'écran, alors il la rappelle. */
function bubble({ s, m, i }, quoted) {
  const wait = s.pending && m.mine && i === s.thread.length - 1;
  return `
    <div class="bub${m.mine ? ' me' : ''}${m.rating ? ' note' : ''}${wait ? ' wait' : ''}">
      ${speaker(m.mine)}${quoted ? `<button type="button" class="bub-of" data-goto="${esc(s.id)}">${icon('reply', { size: 14, stroke: 2.4 })}<span class="ellipsis">${esc(s.item.title)}</span></button>` : ''}
      ${m.rating ? starsInline(m.rating, 19) : ''}${m.text ? `<span>${plainText(m.text)}</span>` : ''}
    </div>`;
}

function lines(list) {
  const out = [];
  let day = '', before = '';
  for (const x of list) {
    const date = localDateISO(new Date(x.at));
    if (date !== day) out.push([`jour ${date}`, `<span class="day">${esc(capital(dayLabel(x.at)))}</span>`]);
    out.push([keyOf(x), x.m ? bubble(x, x.s.id !== before) : card(x.s)]);
    day = date;
    before = x.s.id;
  }
  if (!contactOf(other).linked) out.push(['fin', '<span class="day">Vous n’êtes plus en contact</span>']);
  return out;
}

/* Seules les lignes nouvelles ou changées sont refaites : ni clignotement, ni
   relecture de toute la conversation par un lecteur d'écran. */
function draw(next) {
  const keys = new Set(next.map(([key]) => key));
  const opened = drawn.size > 0;
  for (const [key, { el }] of drawn) if (!keys.has(key)) { el.remove(); drawn.delete(key); }
  let spot = thread.firstElementChild; // là où vient la ligne suivante
  for (const [key, html] of next) {
    const old = drawn.get(key);
    let el = old?.el;
    if (old?.html !== html) {
      const box = document.createElement('template');
      box.innerHTML = html.trim();
      el = box.content.firstElementChild;
      if (old) { old.el.replaceWith(el); if (spot === old.el) spot = el; } else if (opened && !spot) el.classList.add('pop');
      drawn.set(key, { html, el });
    }
    if (el === spot) spot = spot.nextElementSibling;
    else thread.insertBefore(el, spot);
  }
}

/* ——— Écran ——— */

const end = () => document.documentElement.scrollHeight;
const below = () => end() - window.scrollY - window.innerHeight; // ce qui reste sous l'écran
const toEnd = () => window.scrollTo({ top: end(), behavior: 'smooth' });
const reveal = (el) => el?.scrollIntoView({ block: 'center', behavior: 'smooth' });

/* À l'ouverture : là où commence ce qui n'est pas lu, sinon la fin. */
function startAt() {
  let el = drawn.get(start)?.el;
  if (!el) return end();
  if (el.previousElementSibling?.matches('.day')) el = el.previousElementSibling;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 14);
}

const parts = new WeakMap(); // ce que contiennent l'en-tête et le haut de page
function put(el, html) {
  if (parts.get(el) === html) return;
  el.innerHTML = html;
  parts.set(el, html);
}

function render() {
  const alias = !sharesWith(other).length && getShare(other); // adresse d'avant la 2.4 : celle d'un envoi
  if (alias) { replaceRoute(talkUrl(alias.other)); return; }
  const list = stream(other);
  const c = contactOf(other);
  const who = `${avatar(c.face, 28)}<span class="ellipsis">${esc(c.name)}</span>`;
  put(nav.querySelector('.conv-who'), !list.length && !c.linked ? '' : c.person ? `<a href="#/personne/${encodeURIComponent(c.person.id)}">${who}</a>` : who);
  nav.querySelector('[data-act="more"]').hidden = !list.length;
  const mute = !talkingAbout(other);
  if (bar.hidden !== mute) { bar.hidden = mute; fit(); }
  if (!list.length) {
    // Rien parmi les envois les plus récents : on remonte.
    if (sharesLoaded() && hasMore() && !isLoadingMore() && !isBlocked(other)) loadMore(other);
    put(older, isOpen() && (!sharesLoaded() || isLoadingMore()) ? spinner() : '<div class="empty"><h3>Rien échangé pour l’instant</h3></div>');
    thread.innerHTML = '';
    drawn.clear();
    upward.hidden = true;
    return;
  }
  const before = [...drawn.keys()].filter((key) => !key.startsWith('jour '));
  const under = below();
  if (!before.length) { const x = firstUnread(other); start = x ? keyOf(x) : ''; }
  put(older, olderButton());
  draw(lines(list));
  showAim();
  const last = list[list.length - 1];
  if (!before.length) window.scrollTo(0, startAt());
  else if (before[0] !== keyOf(list[0])) window.scrollTo(0, end() - window.innerHeight - under); // du plus ancien vient d'arriver au-dessus
  else if (!before.includes(keyOf(last))) {
    if (under < 240 || (last.m ? last.m.mine : last.s.sent)) toEnd();
    else toast(last.m ? 'Nouveau message' : 'Nouvelle reco', { icon: 'inbox', tag: 'news', action: { label: 'Voir', run: toEnd } });
  }
  pointUp();
  if (!document.hidden) markSeen(other);
}

/* Recos à ajouter ou à refuser au-dessus de l'écran : un bouton y mène. */
const waitingAbove = () => [...thread.querySelectorAll('.xacts')].filter((el) => el.getBoundingClientRect().bottom < nav.offsetHeight + 20);
function pointUp() {
  const n = waitingAbove().length;
  upward.hidden = !n;
  if (n) put(upward.querySelector('span'), plural(n, ['reco à voir', 'recos à voir']));
}

/* ——— Écrire ——— */

/* Le champ grandit avec le texte, jusqu'à cinq lignes ; la page garde sa place
   sous la dernière ligne. */
function fit() {
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 132)}px`;
  section.style.setProperty('--bar', `${bar.offsetHeight}px`);
  bar.querySelector('.send').disabled = !input.value.trim();
}

const chosen = () => { const s = aim && getShare(aim); return s && s.other === other && canReply(s) ? s : null; };
const keepDraft = () => drafts.set(other, { text: input.value, aim });

/* Au-dessus du champ, la reco à laquelle on a choisi de répondre. */
function showAim() {
  const s = chosen();
  if (!s) aim = null;
  aimed.querySelector('.ellipsis').textContent = s ? s.item.title : '';
  if (aimed.hidden === !s) return;
  aimed.hidden = !s;
  fit();
}

function answer(s) {
  aim = s.id;
  showAim();
  keepDraft();
  input.focus();
}

function send() {
  const to = chosen() || talkingAbout(other);
  const text = input.value.trim();
  if (!to || !text) return;
  const here = other;
  const draft = { text, aim };
  input.value = '';
  aim = null;
  drafts.delete(here);
  showAim();
  fit();
  // Pas de vibration ici : sur iPhone, elle passe par un champ caché qui
  // prendrait la main et fermerait le clavier.
  reply(to.id, { text }).catch((err) => {
    toast(err.kind === 'refused' ? 'Message refusé' : socialMessage(err), { icon: 'triangle-alert' });
    if (other !== here || input.value) { drafts.set(here, draft); return; }
    input.value = text;
    aim = draft.aim;
    keepDraft();
    showAim();
    fit();
  });
}

/* ——— Menus ——— */

const leave = () => back('#/echanges');

async function shareMenu(id) {
  const s = getShare(id);
  if (!s) return;
  const untouched = s.sent && s.kind === 'reco' && !s.added && !s.thread.length;
  const v = await actionSheet({
    title: s.item.title,
    actions: [
      ...(canReply(s) ? [{ label: 'Répondre', value: 'answer', icon: 'reply', primary: true }] : []),
      { label: untouched ? 'Annuler l’envoi' : 'Supprimer', value: 'delete', icon: 'trash-2', danger: true }
    ]
  });
  if (v === 'answer') answer(s);
  if (v !== 'delete') return;
  const { name } = contactOf(s.other);
  const ok = await confirmSheet({
    title: untouched ? 'Annuler l’envoi ?' : 'Supprimer de vos échanges ?',
    message: `« ${s.item.title} » ${s.thread.length ? 'et ses messages disparaîtront' : 'disparaîtra'} aussi chez ${name}.`,
    confirm: untouched ? 'Annuler l’envoi' : 'Supprimer', cancel: 'Non', danger: true, icon: 'trash-2'
  });
  if (!ok) return;
  try {
    await deleteShare(s.id);
    toast(untouched ? 'Envoi annulé' : 'Supprimé', { icon: 'trash-2' });
    if (!section.hidden && other === s.other && !sharesWith(other).length) leave();
  } catch (err) { toast(socialMessage(err), { icon: 'triangle-alert' }); }
}

async function more() {
  const v = await actionSheet({
    title: contactOf(other).name,
    actions: [{ label: 'Signaler', value: 'report', icon: 'flag' }, { label: 'Bloquer', value: 'block', icon: 'ban', danger: true }]
  });
  if (v === 'report') openReport(other);
  if (v === 'block' && await block(other)) leave();
}

const REASONS = [['harcelement', 'Harcèlement'], ['illicite', 'Contenu illégal'], ['indesirable', 'Indésirable'], ['autre', 'Autre']];

function openReport(account) {
  const sheet = openSheet({
    title: `Signaler ${contactOf(account).name}`,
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
      const sent = await report(account, { reason, text: sheet.body.querySelector('textarea').value });
      sheet.close('ok');
      if (await block(account, sent ? 'Signalement envoyé' : 'Signalement envoyé au retour du réseau')) leave();
    } catch (err) {
      ok.classList.remove('busy');
      toast(socialMessage(err), { icon: 'triangle-alert' });
    }
  });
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
      <div class="vwrap"><div class="conv-older"></div><div class="thread" role="log" aria-label="Échanges"></div></div>
      <button type="button" class="btn btn-primary sm upward" data-act="up" hidden>${icon('arrow-up', { size: 17, stroke: 2.6 })}<span></span></button>
      <form class="msg-bar" hidden>
        <div class="msg-aim" hidden>${icon('reply', { size: 16, stroke: 2.4 })}<span class="ellipsis"></span>
          <button type="button" class="rbtn bare sm" data-act="unaim" aria-label="Ne plus répondre à cette reco">${icon('x', { size: 16, stroke: 2.6 })}</button></div>
        <textarea rows="1" maxlength="${TEXT_MAX}" placeholder="Message" aria-label="Message" enterkeyhint="send"></textarea>
        <button type="submit" class="rbtn send" aria-label="Envoyer" disabled>${icon('send', { size: 19 })}</button>
      </form>`;
    nav = section.querySelector('.navbar');
    older = section.querySelector('.conv-older');
    thread = section.querySelector('.thread');
    upward = section.querySelector('.upward');
    bar = section.querySelector('.msg-bar');
    input = bar.querySelector('textarea');
    aimed = bar.querySelector('.msg-aim');
    section.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act], [data-yes], [data-no], [data-menu], [data-goto]');
      if (!b) return;
      const { act, yes, no, menu, goto } = b.dataset;
      if (yes) addShare(yes);
      if (no) declineShare(no);
      if (menu) shareMenu(menu);
      if (goto) reveal(drawn.get(goto)?.el);
      if (act === 'back') leave();
      if (act === 'more') more();
      if (act === 'older') { loadMore(other); put(older, olderButton()); }
      if (act === 'up') reveal(waitingAbove().pop()?.closest('.xcard'));
      if (act === 'unaim') { aim = null; showAim(); keepDraft(); }
    });
    bar.addEventListener('submit', (e) => { e.preventDefault(); send(); });
    // Ces boutons ne prennent pas le focus : le clavier reste ouvert.
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    input.addEventListener('input', () => { keepDraft(); fit(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    // Le clavier s'ouvre : ce qu'on lisait juste au-dessus du champ y reste.
    input.addEventListener('focus', () => {
      const under = below();
      [120, 350, 600].forEach((t) => setTimeout(() => {
        if (document.activeElement === input && under >= 0) window.scrollTo(0, end() - window.innerHeight - under);
      }, t));
    });
    window.addEventListener('scroll', () => {
      if (section.hidden) return;
      nav.classList.toggle('solid', window.scrollY > 8);
      pointUp();
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!section.hidden && !document.hidden) render(); });
  },
  show(route) {
    other = route.id;
    const draft = drafts.get(other);
    input.value = draft?.text || '';
    aim = draft?.aim || null;
    thread.innerHTML = '';
    drawn.clear();
    render();
    fit();
  },
  startAt,
  hide() { input.blur(); },
  refresh() { render(); }
};
