/* Contacts : choix du pseudo, ajout par pseudo exact ou par lien, demandes
   reçues, « Qui est @marc ? », retrait et blocage. */
import { icon } from './icons.js';
import { avatar, personChip } from './person-avatar.js';
import { openSheet, actionSheet, confirmSheet } from './bottom-sheet.js';
import { toast } from './toast.js';
import {
  isOpen, myPseudo, cleanPseudo, pseudoError, claimPseudo, socialMessage, findAccount, linkWith, isBlocked, blocked,
  askContact, acceptContact, dropContact, blockAccount, unblockAccount, contactOf, contactFor, setPerson, requests
} from '../store/social.js';
import { allPersons, createPerson, findByName, searchPersons, recentPersons } from '../store/persons.js';
import { currentUid } from '../store/cloud.js';
import { esc, capital, norm, copyText, haptic, relTime } from '../utils.js';
import { go } from '../router.js';

const at = (pseudo) => '@' + pseudo;

/* Champ « @pseudo » : pas de majuscule ni de correction automatiques. */
const pseudoField = (value = '') => `
  <label class="field">
    <span class="at-wrap"><span class="lead" aria-hidden="true">@</span>
      <input class="input" type="text" value="${esc(value)}" placeholder="pseudo" maxlength="24" aria-label="Pseudo"
        autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done"></span>
    <p class="need-msg" role="alert" hidden></p>
  </label>`;

/* Message sous le champ de root ; vide : il disparaît. */
function say(root, text) {
  const msg = root.querySelector('.need-msg');
  msg.textContent = text;
  msg.hidden = !text;
  if (!text) return;
  const input = root.querySelector('.input');
  input.classList.remove('shake');
  void input.offsetWidth;
  input.classList.add('shake');
}

/* Une seule demande à la fois : le bouton tourne, puis dit ce qui bloque. */
async function working(btn, task) {
  if (btn.classList.contains('busy')) return;
  btn.classList.add('busy');
  try { await task(); } finally { btn.classList.remove('busy'); }
}

/* Pseudo lu dans le champ. Accents et espaces sont retirés dans le champ même,
   pour que la personne voie ce qui sera enregistré. */
function readPseudo(root) {
  const input = root.querySelector('.input');
  const typed = input.value.trim().replace(/^@+/, '');
  const pseudo = cleanPseudo(typed);
  if (!pseudo) { say(root, 'Écris un pseudo.'); return null; }
  if (pseudo !== typed) { input.value = pseudo; say(root, 'Sans accent ni espace : comme ça ?'); return null; }
  const error = pseudoError(pseudo);
  if (error) { say(root, error); return null; }
  say(root, '');
  return pseudo;
}

/* Pseudo et, au premier choix, âge : dans un panneau, ou en plein écran juste
   après l'inscription (views/login.js). */
export const pseudoForm = () => pseudoField(myPseudo())
  + (isOpen() ? '' : '<div class="switch-row"><span>J’ai 15 ans ou plus</span><button type="button" class="switch" role="switch" aria-checked="false" aria-label="J’ai 15 ans ou plus"></button></div>');

/* done : le pseudo est enregistré. failed : une erreur à traiter autrement que
   par un message sous le champ (il rend alors vrai). */
export function bindPseudo(root, ok, { done, failed = () => false }) {
  const age = root.querySelector('.switch');
  const row = root.querySelector('.switch-row');
  row?.addEventListener('click', () => { age.setAttribute('aria-checked', String(age.getAttribute('aria-checked') !== 'true')); haptic(); });
  const submit = () => working(ok, async () => {
    const pseudo = readPseudo(root);
    if (!pseudo) return;
    if (age && age.getAttribute('aria-checked') !== 'true') {
      row.classList.remove('need');
      void row.offsetWidth;
      row.classList.add('need');
      return;
    }
    try {
      if (pseudo !== myPseudo()) await claimPseudo(pseudo);
    } catch (err) {
      if (!failed(err)) say(root, socialMessage(err) + '.');
      return;
    }
    done(pseudo);
  });
  ok.addEventListener('click', submit);
  root.querySelector('.input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
}

/* Premier choix, ou changement de pseudo. Se résout à vrai s'il est enregistré. */
export function choosePseudo() {
  const before = myPseudo();
  return new Promise((resolve) => {
    let chosen = false;
    const s = openSheet({
      title: before ? 'Changer de pseudo' : 'Choisis ton pseudo',
      body: pseudoForm(),
      foot: `<button type="button" class="btn btn-primary" data-ok>${icon('check', { size: 20, stroke: 2.6 })}${before ? 'Enregistrer' : 'Activer'}</button>`,
      onClose: () => resolve(chosen)
    });
    bindPseudo(s.body, s.foot.querySelector('[data-ok]'), {
      done: (pseudo) => {
        chosen = pseudo !== before;
        s.close('ok');
        if (chosen) toast(`Ton pseudo : ${at(pseudo)}`, { icon: 'at-sign' });
      }
    });
  });
}

/* Avant tout échange : le pseudo existe, ou on le choisit maintenant. */
export const ensurePseudo = async () => isOpen() || choosePseudo();

/* ——— Ajouter un contact ——— */

const inviteUrl = () => `${location.origin}${location.pathname}#/ajouter/${encodeURIComponent(myPseudo())}`;

/* Le lien s'ouvre dans le navigateur, pas dans l'app installée sur iPhone : le
   texte donne aussi le pseudo. */
export async function shareInvite() {
  const text = `Ajoute-moi dans À tester : ${at(myPseudo())}`;
  const url = inviteUrl();
  try {
    if (navigator.share) { await navigator.share({ text, url }); return; }
  } catch (err) {
    if (err.name === 'AbortError') return;
  }
  const ok = await copyText(`${text}\n${url}`);
  toast(ok ? 'Lien copié' : 'Partage indisponible', { icon: 'copy' });
}

export async function openAddContact({ pseudo = '', personId = null } = {}) {
  if (!(await ensurePseudo())) return;
  const s = openSheet({
    title: 'Ajouter un contact',
    body: `${pseudoField(pseudo)}
      <button type="button" class="btn btn-secondary block sm invite" data-invite>${icon('share', { size: 17 })}Partager mon lien<span class="muted">${esc(at(myPseudo()))}</span></button>`,
    foot: `<button type="button" class="btn btn-primary" data-ok>${icon('user-plus', { size: 20 })}Ajouter</button>`
  });
  const ok = s.foot.querySelector('[data-ok]');
  const submit = () => working(ok, async () => {
    const wanted = readPseudo(s.body);
    if (!wanted) return;
    try {
      const account = await findAccount(wanted);
      if (!account) { say(s.body, 'Aucun compte avec ce pseudo.'); return; }
      if (account.uid === currentUid()) { say(s.body, 'C’est ton pseudo.'); return; }
      const link = linkWith(account.uid);
      if (link?.state === 'accepted') { // déjà en contact : sa page
        const { person } = contactOf(account.uid);
        if (person) { s.close('ok'); go(`#/personne/${encodeURIComponent(person.id)}`); } else say(s.body, 'Déjà dans tes contacts.');
        return;
      }
      if (link?.mine) { say(s.body, 'Demande déjà envoyée.'); return; }
      if (isBlocked(account.uid)) {
        if (!(await confirmSheet({ title: `Débloquer ${at(account.pseudo)} ?`, confirm: 'Débloquer', icon: 'user-plus' }))) return;
        await unblockAccount(account.uid);
      }
      if (link) await acceptContact(account.uid); // l'autre avait déjà demandé
      else await askContact(account);
      if (personId) setPerson(account.uid, personId);
      s.close('ok');
      if (!contactOf(account.uid).person) await askWho(account.uid, account.pseudo);
      const name = contactOf(account.uid).person?.name || at(account.pseudo);
      toast(link ? `${name} est dans tes contacts` : `Demande envoyée à ${name}`, { icon: 'check', tone: 'ok' });
    } catch (err) {
      say(s.body, err.kind === 'refused' ? 'Demande impossible.' : socialMessage(err) + '.');
    }
  });
  ok.addEventListener('click', submit);
  s.body.querySelector('.input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  s.body.querySelector('[data-invite]').addEventListener('click', shareInvite);
}

/* ——— « Qui est @marc ? » ———
   La personne de ma liste qui correspond : ses recos iront sous son nom. */
export function askWho(account, known = '') {
  const pseudo = contactOf(account).pseudo || known;
  const word = pseudo.replace(/[._-]+/g, ' ').replace(/\d+/g, '').trim().split(' ')[0] || pseudo; // « marc.d » → « marc »
  const free = (p) => !p.isMe && !takenBy(p.id, account);
  // « zoe » propose Zoé ; « marcdupont » propose Marc.
  const opens = (p) => { const n = norm(p.name).split(' ')[0]; return n.length > 2 && norm(word).startsWith(n); };
  const like = [...searchPersons(word), ...allPersons().filter(opens)].filter(free);
  const guess = like[0]?.name || capital(word);
  return new Promise((resolve) => {
    let result = null;
    const s = openSheet({
      title: `Qui est ${at(pseudo)} ?`,
      body: `
        <label class="field"><input class="input" type="text" value="${esc(guess)}" placeholder="Prénom ou surnom" aria-label="Prénom ou surnom" maxlength="40"
          autocomplete="off" autocapitalize="words" enterkeyhint="done"><p class="need-msg" role="alert" hidden></p></label>
        <div class="who-chips"></div>`,
      foot: `<button type="button" class="btn btn-primary" data-ok>${icon('check', { size: 20, stroke: 2.6 })}Valider</button>`,
      onClose: () => resolve(result)
    });
    const input = s.body.querySelector('.input');
    const chips = s.body.querySelector('.who-chips');
    const paint = () => {
      const picked = findByName(input.value)?.id;
      const others = recentPersons(allPersons().length).filter(free);
      const list = [...new Set([...like, ...others])].slice(0, 12);
      chips.innerHTML = list.map((p) => personChip(p, { pressed: p.id === picked, attrs: `data-id="${esc(p.id)}"` })).join('');
    };
    paint();
    input.addEventListener('input', paint);
    chips.addEventListener('click', (e) => {
      const p = allPersons().find((x) => x.id === e.target.closest('[data-id]')?.dataset.id);
      if (!p) return;
      input.value = p.name;
      haptic();
      paint();
    });
    const submit = async () => {
      const name = input.value.trim();
      if (!name) return;
      const p = await createPerson(name); // la personne qui porte déjà ce nom, sinon une nouvelle
      if (!free(p)) { say(s.body, p.isMe ? 'Moi, c’est toi.' : `${p.name} est déjà un autre contact.`); return; }
      result = p.id;
      setPerson(account, p.id);
      s.close('ok');
    };
    s.foot.querySelector('[data-ok]').addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  });
}

/* Personne déjà rattachée à un autre contact. */
function takenBy(personId, except) {
  const c = contactFor(personId);
  return Boolean(c && c.uid !== except);
}

/* ——— Répondre, retirer, bloquer ——— */

/* Demandes reçues, sur mon profil et en tête de la page Contacts : la réponse se
   donne sur place. */
export function requestsPart() {
  const list = requests();
  return list.length ? `<div class="list-label"><h2>Demandes</h2></div><div class="list">${list.map((c) => `
    <div class="request">
      ${avatar(c.face, 48)}
      <span class="row-main"><span class="row-title"><span>${esc(c.name)}</span></span><span class="row-sub">${esc((c.person ? `${at(c.pseudo)} · ` : '') + relTime(c.at))}</span></span>
      <span class="request-acts">
        <button type="button" class="btn btn-primary sm" data-accept="${esc(c.uid)}">Accepter</button>
        <button type="button" class="rbtn bare" data-decline="${esc(c.uid)}" aria-label="Refuser ${esc(c.name)}">${icon('x', { size: 20 })}</button>
      </span>
    </div>`).join('')}</div>` : '';
}
export const bindRequests = (root) => root.addEventListener('click', (e) => {
  const { accept: yes, decline: no } = e.target.closest('[data-accept], [data-decline]')?.dataset || {};
  if (yes) accept(yes);
  if (no) decline(no);
});

/* Un geste sur un contact, avec un message clair s'il échoue. */
async function act(task, message, opts = {}) {
  try {
    await task();
    if (message) toast(message, { icon: 'check', ...opts });
    return true;
  } catch (err) {
    toast(socialMessage(err), { icon: err.kind === 'offline' ? 'wifi-off' : 'triangle-alert' });
    return false;
  }
}

async function accept(account) {
  if (!(await act(() => acceptContact(account)))) return;
  haptic();
  if (!contactOf(account).person) await askWho(account);
  toast(`${contactOf(account).name} est dans tes contacts`, { icon: 'check', tone: 'ok' });
}

async function decline(account) {
  const c = contactOf(account);
  const v = await actionSheet({
    title: `Demande de ${at(c.pseudo)}`,
    actions: [{ label: 'Refuser', value: 'no', icon: 'x' }, { label: 'Refuser et bloquer', value: 'block', icon: 'ban', danger: true }]
  });
  if (v === 'no') act(() => dropContact(account), 'Demande refusée', { icon: 'x' });
  if (v === 'block') act(() => blockAccount(account), 'Compte bloqué', { icon: 'ban' });
}

export async function cancelRequest(account) {
  const c = contactOf(account);
  const v = await actionSheet({ title: `Demande à ${at(c.pseudo)}`, actions: [{ label: 'Annuler la demande', value: 'drop', icon: 'user-minus', danger: true }], cancel: 'Fermer' });
  if (v === 'drop') act(() => dropContact(account), 'Demande annulée', { icon: 'user-minus' });
}

export async function removeContact(account) {
  const c = contactOf(account);
  const ok = await confirmSheet({ title: `Retirer ${c.name} de tes contacts ?`, confirm: 'Retirer', danger: true, icon: 'user-minus' });
  return ok && act(() => dropContact(account), 'Contact retiré', { icon: 'user-minus' });
}

/* said : ce qui vient d'être fait (un signalement), rappelé en titre. */
export async function block(account, said = '') {
  const c = contactOf(account);
  const ask = `Bloquer ${c.name} ?`;
  const ok = await confirmSheet({
    title: said || ask, message: `${said ? ask + ' ' : ''}Vos échanges seront masqués.`, confirm: 'Bloquer', cancel: said ? 'Non' : undefined, danger: true, icon: 'ban'
  });
  return ok && act(() => blockAccount(account), 'Compte bloqué', { icon: 'ban' });
}

/* Contact sans personne rattachée : il n'a pas de fiche où trouver ces choix. */
export async function contactMenu(account) {
  const v = await actionSheet({
    title: contactOf(account).name,
    actions: [
      { label: 'Qui est-ce ?', value: 'who', icon: 'user', primary: true },
      { label: 'Retirer des contacts', value: 'remove', icon: 'user-minus' },
      { label: 'Bloquer', value: 'block', icon: 'ban', danger: true }
    ]
  });
  if (v === 'who') askWho(account);
  if (v === 'remove') removeContact(account);
  if (v === 'block') block(account);
}

/* Comptes bloqués (réglages) : toucher un pseudo le débloque. */
export async function openBlocked() {
  const v = await actionSheet({
    title: 'Débloquer',
    actions: blocked().map((b) => ({ label: at(b.pseudo), value: b.uid })),
    cancel: 'Fermer'
  });
  if (v) act(() => unblockAccount(v), 'Compte débloqué');
}
