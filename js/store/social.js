/* Contacts, envois et conversations entre comptes (2.3).
   Public, lisible un pseudo à la fois par les personnes connectées :
   usernames/{pseudo} et profiles/{uid}, qui ne contiennent que le pseudo.
   À deux : apps/atester/links (une demande, puis l'accord de l'autre) et
   apps/atester/shares (une reco envoyée et la conversation qui la suit).
   Privé, champ « social » du document du compte : mon pseudo, la personne de
   ma liste qui correspond à chaque contact, les comptes bloqués, les envois
   écartés, ce que j'ai déjà vu et ce que je montre sur mon profil (picks.js).
   firestore.rules revérifie tout. */
import {
  doc, collection, query, where, orderBy, limit, setDoc, updateDoc, deleteDoc, addDoc,
  getDocFromServer, arrayUnion, serverTimestamp, Timestamp
} from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { db } from '../services/firebase.js';
import { APP_KEY, DELETE, currentUid, appRef, follow, together, setApp, put } from './cloud.js';
import { on, emit } from './events.js';
import { getMeta, setMeta, cacheMeta, subcats } from './settings.js';
import { getPerson } from './persons.js';
import { normalizeReco, findDuplicate, getReco, cacheRecos, recoOps } from './recommendations.js';
import { CATEGORY_KEYS } from '../config.js';
import { colorFromName, localDateISO, nowISO, safeUrl, sameData, uid as newId, wait } from '../utils.js';

export const TEXT_MAX = 500;      // un mot ou un message
export const THREAD_MAX = 100;    // messages par conversation
const DETAILS_MAX = 5800;         // la règle s'arrête à 6 000 caractères
const TERMS = 1;                  // âge confirmé, exigé par les règles avant tout échange
const PAGE = 60;                  // envois lus à l'ouverture
const DISMISSED_MAX = 500;

export const inApp = (name, ...id) => (id.length ? doc(db, 'apps', APP_KEY, name, ...id) : collection(db, 'apps', APP_KEY, name));
const username = (pseudo) => doc(db, 'usernames', pseudo.toLowerCase());
const profile = (account) => doc(db, 'profiles', account);

let links = new Map();            // compte → { uid, pseudo, own, state, mine, at }
let shares = new Map();           // identifiant → envoi (voir readShare)
let linksRead = false;            // une première liste de contacts, même gardée sur l'appareil
let linksReady = false;           // contacts confirmés par le serveur
let loaded = false;               // au moins une première liste d'envois
let started = null;
let shown = PAGE;
let older = null;                 // recherche d'envois plus anciens (voir loadMore)
let ordered = true;               // faux tant que l'index n'existe pas dans la console

/* ——— Erreurs, en clair pour qui appelle ——— */

export class SocialError extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}

const MESSAGES = {
  closed: 'Les échanges ne sont pas encore ouverts',
  profiles: 'Les profils ne sont pas encore ouverts',
  offline: 'Pas de connexion',
  busy: 'Le serveur est très sollicité, réessaie plus tard',
  taken: 'Ce pseudo est déjà pris',
  refused: 'Envoi impossible',
  failed: 'Ça n’a pas marché, réessaie'
};
export const socialMessage = (err) => MESSAGES[err?.kind] || MESSAGES.failed;

/* denied : ce que veut dire un refus du serveur à cet endroit. */
function explain(err, denied = 'refused') {
  if (err instanceof SocialError) return err;
  console.warn('[échanges]', err?.code || err);
  return new SocialError({
    'permission-denied': denied, 'not-found': 'refused', unavailable: 'offline', 'deadline-exceeded': 'offline', 'resource-exhausted': 'busy'
  }[err?.code] || 'failed');
}

/* Réponse du serveur indispensable (chercher ou réserver un pseudo). */
const attempt = (promise, denied) => Promise.race([
  promise, wait(12000).then(() => { throw new SocialError('offline'); })
]).catch((err) => { throw explain(err, denied); });

/* Écriture ordinaire : Firestore la garde et l'envoie au retour du réseau. Faux
   si elle attend encore ; un refus du serveur reste une erreur. */
export const write = (promise, denied) => Promise.race([
  promise.then(() => true), wait(navigator.onLine ? 8000 : 0).then(() => false)
]).catch((err) => { throw explain(err, denied); });

/* Réseau coupé juste après une écriture : Firestore la renvoie, et les règles
   refusent ce doublon. Un refus ne compte que si rien n'est déjà fait. */
export const once = (promise, done) => promise.catch(async (err) => {
  if (err?.code !== 'permission-denied' || !(await done().catch(() => false))) throw err;
});
export const there = (ref, test = () => true) => () => getDocFromServer(ref).then((d) => d.exists() && test(d.data()));
/* Les règles ne laissent pas lire un document qui n'existe plus. */
const gone = (ref) => () => getDocFromServer(ref).then((d) => !d.exists(), (err) => err.code === 'permission-denied');
const remove = (ref) => write(once(deleteDoc(ref), gone(ref)));

/* ——— Espace privé ——— */

export const mine = () => getMeta('social', null) || {};
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function merged(target, patch) {
  const out = { ...target };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete out[k];
    else out[k] = isMap(v) ? merged(out[k], v) : v;
  }
  return out;
}
const forServer = (patch) => Object.fromEntries(Object.entries(patch)
  .map(([k, v]) => [k, v === null ? DELETE : isMap(v) ? forServer(v) : v]));

/* Fusion champ par champ (null retire) : deux appareils ne s'écrasent pas. */
export function keepMine(patch) {
  cacheMeta('social', merged(mine(), patch));
  return forServer(patch);
}
export const saveMine = (patch) => setApp({ social: keepMine(patch) });

export const myPseudo = () => mine().pseudo || '';
export const isOpen = () => Boolean(myPseudo());

/* Inscription depuis la 2.4 : le pseudo est obligatoire. Le compte en garde la
   trace jusqu'au choix, même si l'app est fermée entre-temps. Un compte plus
   ancien le choisit toujours à son premier échange. */
export const requirePseudo = () => setMeta('pseudoDue', true, true);
export const pseudoDue = () => getMeta('pseudoDue', false) === true && !isOpen();

/* ——— Pseudo ——— */

/* « @Zoé L » → « Zoe.L » : lettres sans accent, chiffres, point, tiret, tiret bas. */
export const cleanPseudo = (raw) => String(raw || '').trim().replace(/^@+/, '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/œ/gi, 'oe').replace(/æ/gi, 'ae')
  .replace(/\s+/g, '.').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 20);

export function pseudoError(pseudo) {
  if (pseudo.length < 3) return 'Trois caractères au moins.';
  return /[A-Za-z0-9]/.test(pseudo) && !/^__.*__$/.test(pseudo) ? '' : 'Ce pseudo n’est pas possible.';
}

/* Compte qui porte exactement ce pseudo, ou null. */
export async function findAccount(pseudo) {
  const snap = await attempt(getDocFromServer(username(pseudo)), 'closed');
  if (!snap.exists()) return null;
  const account = snap.data().uid;
  const p = await attempt(getDocFromServer(profile(account)), 'closed');
  return { uid: account, pseudo: p.data()?.pseudo || pseudo };
}

/* Réserve le pseudo (premier choix ou changement) : l'ancien est libéré dans le
   même lot. L'âge confirmé doit être sur le serveur avant, la règle le relit. */
export async function claimPseudo(pseudo) {
  const me = currentUid();
  const [taken, prof] = await attempt(Promise.all([getDocFromServer(username(pseudo)), getDocFromServer(profile(me))]), 'closed');
  if (taken.exists() && taken.data().uid !== me) throw new SocialError('taken');
  if (!(getMeta('terms', 0) >= TERMS)) {
    await attempt(setDoc(appRef(), { terms: TERMS }, { merge: true }), 'closed');
    cacheMeta('terms', TERMS);
  }
  const old = prof.data()?.pseudo;
  await attempt(once(together([
    ...(old && old.toLowerCase() !== pseudo.toLowerCase() ? [{ type: 'delete', ref: username(old) }] : []),
    ...(taken.exists() ? [] : [{ type: 'set', ref: username(pseudo), data: { uid: me } }]),
    { type: 'set', ref: profile(me), data: { pseudo } },
    { type: 'set', ref: appRef(), data: { social: { pseudo }, pseudoDue: DELETE }, merge: true }
  ]), there(profile(me), (d) => d.pseudo === pseudo)), 'taken');
  keepMine({ pseudo });
  renameInLinks();
}

/* Après un changement de pseudo, chaque contact reprend les deux pseudos actuels. */
async function renameInLinks() {
  const me = currentUid();
  for (const l of [...links.values()].filter((x) => x.own !== myPseudo())) {
    try {
      const other = (await getDocFromServer(profile(l.uid))).data()?.pseudo || l.pseudo;
      const names = { [me]: myPseudo(), [l.uid]: other };
      await updateDoc(linkRef(l.uid), { pseudos: pairOf(l.uid).map((u) => names[u]) });
    } catch { /* réessayé au prochain lancement */ }
  }
}

/* ——— Contacts ——— */

const pairOf = (other) => [currentUid(), other].sort();
const linkRef = (other) => inApp('links', pairOf(other).join('_'));
export const isBlocked = (account) => Boolean(mine().blocked?.[account]);
export const linkWith = (account) => links.get(account) || null;

/* Contact affichable : la personne de ma liste s'il y en a une, sinon son pseudo.
   saved : le serveur a enregistré l'accord ; avant, il refuse de montrer son profil. */
export function contactOf(account) {
  const link = links.get(account);
  const person = getPerson(mine().contacts?.[account]);
  const pseudo = link?.pseudo || mine().blocked?.[account] || '';
  return {
    uid: account, pseudo, person,
    name: person?.name || (pseudo ? '@' + pseudo : 'Ancien contact'),
    face: person || { id: '@' + account, name: pseudo || '?', color: colorFromName(pseudo || account) },
    linked: link?.state === 'accepted', saved: Boolean(link?.saved), at: link?.at || 0
  };
}

const linked = (test) => [...links.values()].filter((l) => !isBlocked(l.uid) && test(l)).map((l) => contactOf(l.uid));
/* Par prénom ; ceux dont on ne sait pas encore qui ils sont, à la fin. */
export const contacts = () => linked((l) => l.state === 'accepted').sort((a, b) => !a.person - !b.person || a.name.localeCompare(b.name, 'fr'));
export const requests = () => linked((l) => l.state === 'pending' && !l.mine).sort((a, b) => b.at - a.at);
export const contactsReady = () => linksReady;
/* Faux au lancement, le temps que la liste arrive. */
export const contactsKnown = () => linksRead || !isOpen();
export const asked = () => linked((l) => l.state === 'pending' && l.mine).sort((a, b) => b.at - a.at);
const ofPerson = (list, personId) => list.find((c) => c.person?.id === personId) || null;
export const contactFor = (personId) => ofPerson(contacts(), personId);
export const askedFor = (personId) => ofPerson(asked(), personId);
export const blocked = () => Object.entries(mine().blocked || {}).map(([account, pseudo]) => ({ uid: account, pseudo }));

/* Personne de ma liste qui correspond à un compte. */
export const setPerson = (account, personId) => saveMine({ contacts: { [account]: personId } });

export function askContact({ uid: other, pseudo }) {
  const me = currentUid();
  const names = { [me]: myPseudo(), [other]: pseudo };
  const ref = linkRef(other);
  return write(once(setDoc(ref, {
    members: pairOf(other), by: me, state: 'pending', pseudos: pairOf(other).map((u) => names[u]), at: serverTimestamp()
  }), there(ref, (d) => d.by === me)));
}

export function acceptContact(other) {
  const ref = linkRef(other);
  return write(once(updateDoc(ref, { state: 'accepted', at: serverTimestamp() }), there(ref, (d) => d.state === 'accepted')));
}

/* Refuser, annuler sa demande ou retirer un contact : l'autre n'est pas prévenu. */
export const dropContact = (other) => remove(linkRef(other));

/* Bloquer coupe le contact et masque les conversations ; la règle refuse toute
   nouvelle demande. */
export async function blockAccount(other) {
  const pseudo = contactOf(other).pseudo || 'inconnu';
  const ops = [
    { type: 'set', ref: doc(appRef(), 'blocks', other), data: { at: serverTimestamp() } },
    { type: 'set', ref: appRef(), data: { social: { blocked: { [other]: pseudo } } }, merge: true }
  ];
  const cutLink = links.has(other) ? [{ type: 'delete', ref: linkRef(other) }] : [];
  await write(together([...ops, ...cutLink])).catch((err) => {
    if (err.kind !== 'refused' || !cutLink.length) throw err;
    return write(together(ops)); // l'autre venait de retirer le contact
  });
  keepMine({ blocked: { [other]: pseudo } });
}

export async function unblockAccount(other) {
  await write(together([
    { type: 'delete', ref: doc(appRef(), 'blocks', other) },
    { type: 'set', ref: appRef(), data: { social: { blocked: { [other]: DELETE } } }, merge: true }
  ]));
  keepMine({ blocked: { [other]: null } });
}

/* ——— Fiche envoyée : rien que l'œuvre ou le lieu ———
   Jamais : statut, note, avis, favori, « Ce qu'on m'en a dit », personnes.
   La même liste sert à la réception : ni champ inconnu, ni mauvais genre de
   valeur. Les adresses des plateformes n'y sont pas : l'app de l'autre les
   cherche elle-même à l'ouverture de la fiche (freshen.js). */
const PUBLIC = {
  place: ['address', 'city', 'lat', 'lng', 'osmId', 'source', 'website'],
  screen: ['tmdbId', 'tmdbType', 'year', 'posterPath', 'genres', 'platforms', 'overview', 'seasons'],
  book: ['googleId', 'isbn', 'author', 'year', 'pages', 'coverUrl'],
  podcast: ['itunesId', 'showName', 'author', 'artworkUrl', 'episodeTitle', 'appleUrl', 'feedUrl']
};
/* Formes attendues. Pas d'image d'une autre adresse : elle dirait à l'autre
   quand, et d'où, on regarde sa reco. */
const FORM = {
  tmdbId: /^\d{1,10}$/, tmdbType: /^(movie|tv)$/, itunesId: /^\d{1,12}$/, osmId: /^[\w:/-]{1,40}$/,
  coverUrl: /^https:\/\/books\.google\.[a-z.]{2,6}\//,
  artworkUrl: /^https:\/\/[\w-]+\.mzstatic\.com\//,
  appleUrl: /^https:\/\/(podcasts|itunes)\.apple\.com\//
};
const LISTS = ['genres', 'platforms'];
const LONG = /^overview$|Url$|^website$/;

function plain(k, v) {
  if (LISTS.includes(k)) return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 40).map((x) => x.slice(0, 80)) : null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  return typeof v === 'string' && v ? v.slice(0, LONG.test(k) ? 3000 : 300) : null;
}
const publicDetails = (category, details) => Object.fromEntries(PUBLIC[category]
  .map((k) => [k, plain(k, isMap(details) ? details[k] : null)])
  .filter(([k, v]) => v !== null && !(FORM[k] && !FORM[k].test(v))));

export function itemOf(reco) {
  const details = publicDetails(reco.category, reco.details);
  let json = JSON.stringify(details);
  if (json.length > DETAILS_MAX && details.overview) json = JSON.stringify({ ...details, overview: details.overview.slice(0, 600) + '…' });
  if (json.length > DETAILS_MAX) json = JSON.stringify({ ...details, overview: undefined });
  return {
    category: reco.category,
    sub: String(reco.subcategory).slice(0, 60),
    title: reco.title.slice(0, 200),
    link: String(reco.link || '').slice(0, 2000),
    details: json.length > DETAILS_MAX ? '{}' : json
  };
}

export function readItem(item) {
  const i = isMap(item) ? item : {};
  const cat = CATEGORY_KEYS.includes(i.category) ? i.category : 'place';
  let details = {};
  try { details = JSON.parse(i.details); } catch { /* illisibles : il reste le titre */ }
  if (Math.abs(details?.lat) > 90 || Math.abs(details?.lng) > 180) details.lat = null;
  const { category, subcategory, title, link, details: clean } = normalizeReco({
    category: cat,
    subcategory: subcats(cat).some((s) => s.key === i.sub) ? i.sub : 'other',
    title: String(i.title || 'Sans titre').slice(0, 200),
    link: safeUrl(i.link).slice(0, 2000),
    details: publicDetails(cat, details)
  });
  return { category, subcategory, title, link, details: clean };
}

/* ——— Envois et conversations ——— */

export const ms = (t) => (typeof t?.toMillis === 'function' ? t.toMillis() : 0);
const cut = (s) => (typeof s === 'string' ? s.slice(0, TEXT_MAX) : '');
export const stars = (n) => (Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0);

function readShare(d) {
  const x = d.data({ serverTimestamps: 'estimate' });
  const me = currentUid();
  const sent = x.members[0] === me;
  return {
    id: d.id,
    kind: x.kind === 'avis' ? 'avis' : 'reco',   // une reco à découvrir, ou un avis sur ce que l'autre avait conseillé
    sent,
    other: x.members[sent ? 1 : 0],
    item: readItem(x.item),
    text: cut(x.text),
    added: x.added === true,
    thread: (Array.isArray(x.thread) ? x.thread : []).map((m) => ({ mine: m.by === me, text: cut(m.text), rating: stars(m.rating), at: ms(m.at) })),
    at: ms(x.at),
    lastAt: ms(x.lastAt),
    lastMine: x.lastBy === me,
    pending: d.metadata.hasPendingWrites
  };
}

const all = () => [...shares.values()].filter((s) => !isBlocked(s.other)).sort((a, b) => b.lastAt - a.lastAt);
const isDismissed = (s) => (mine().dismissed || []).includes(s.id);
const sameItem = (a, b) => findDuplicate(a, { pool: [b] }) !== null;

export const sharesLoaded = () => loaded;
export const getShare = (id) => { const s = shares.get(id); return s && !isBlocked(s.other) ? s : null; };
/* Reçue, ni ajoutée ni refusée. */
export const isWaiting = (s) => !s.sent && s.kind === 'reco' && !s.added && !isDismissed(s);
/* « Non merci » : elle reste là, et peut encore être ajoutée. */
export const isRefused = (s) => !s.sent && s.kind === 'reco' && !s.added && isDismissed(s);
export const canReply = (s) => contactOf(s.other).linked && s.thread.length < THREAD_MAX;
/* L'autre me répond sur ce que je lui avais conseillé. */
export const isMyAdvice = (s) => s.sent === (s.kind === 'reco');
export const ownReco = (s) => findDuplicate(s.item);
export const alreadySent = (reco, other) => all().some((s) => s.other === other && s.sent && s.kind === 'reco' && sameItem(s.item, reco));

/* ——— Nouveautés ——— */

const seenUntil = (s) => Math.max(mine().seenAt || 0, mine().seen?.[s.id] || 0);
export const isNew = (s) => !s.lastMine && s.lastAt > seenUntil(s);
/* À voir : ce qui attend une décision, et les réponses pas encore lues. */
const toSee = (s) => isWaiting(s) || isNew(s);
export const inboxCount = () => all().filter(toSee).length;
export const newsCount = () => inboxCount() + requests().length;

/* Conversation ouverte : tout ce qu'elle contient est vu. S'il ne reste rien de
   nouveau ailleurs, une seule date suffit et le détail s'efface. */
export function markSeen(other) {
  const fresh = sharesWith(other).filter(isNew);
  if (!fresh.length) return;
  const theirs = all().filter((s) => !s.lastMine);
  if (theirs.some((s) => s.other !== other && isNew(s))) saveMine({ seen: Object.fromEntries(fresh.map((s) => [s.id, s.lastAt])) });
  else saveMine({ seenAt: Math.max(...theirs.map((s) => s.lastAt)), seen: null });
}

/* ——— Une conversation par personne ———
   Chaque envoi garde son document, avec les messages qui le suivent ; à
   l'écran, tout ce qu'on a échangé avec quelqu'un se lit à la suite. */

export const sharesWith = (other) => all().filter((s) => s.other === other);

/* Les personnes avec qui j'échange, la plus récente d'abord. */
export function talks() {
  const byAccount = new Map();
  for (const s of all()) byAccount.set(s.other, [...(byAccount.get(s.other) || []), s]);
  return [...byAccount].map(([other, list]) => ({ other, last: list[0], news: list.filter(toSee).length }));
}

/* Le fil d'une personne, du plus ancien au plus récent : chaque reco ({ s }) et
   chaque message ({ s, m, i }). Un message est daté par le téléphone de son
   auteur, qui peut avancer ou retarder : il ne passe jamais avant ce qu'il suit,
   et le dernier prend l'heure du serveur. */
export function stream(other) {
  return sharesWith(other).flatMap((s) => {
    let at = s.at;
    return [{ s, at }, ...s.thread.map((m, i) => {
      at = i === s.thread.length - 1 ? Math.max(at, s.lastAt) : Math.max(at, Math.min(m.at, s.lastAt));
      return { s, m, i, at };
    })];
  }).sort((a, b) => a.at - b.at);
}

/* Ce que je n'ai pas encore lu dans ce fil commence là. */
export const firstUnread = (other) => stream(other).find(({ s, m, at }) => isNew(s) && !(m ? m.mine : s.sent) && at > seenUntil(s)) || null;

/* Un message suit toujours une reco : par défaut, la dernière dont on a parlé. */
export const talkingAbout = (other) => sharesWith(other).find(canReply) || null;

export const hasMore = () => ordered && shares.size >= shown;
/* Remonte jusqu'à trouver de l'ancien avec cette personne (ou, sans elle, une
   personne de plus), ou jusqu'au tout début. */
export function loadMore(other = '') {
  if (!hasMore()) return;
  older = { other, had: found(other) };
  nextPage();
}
const found = (other) => (other ? sharesWith(other) : talks()).length;
function nextPage() { shown += PAGE; followShares(); }
export const isLoadingMore = () => older !== null;

/* ——— Écrire ——— */

const message = ({ text = '', rating = 0 }) => ({ by: currentUid(), text: cut(text.trim()), rating: stars(rating), at: Timestamp.now() });

function newShare(reco, other, more) {
  const me = currentUid();
  const ref = doc(inApp('shares'));
  return once(setDoc(ref, {
    kind: 'reco', members: [me, other], item: itemOf(reco), text: '', added: false, thread: [],
    at: serverTimestamp(), lastAt: serverTimestamp(), lastBy: me, ...more
  }), there(ref));
}

/* Un envoi par contact. queued : le réseau manque, tout partira à son retour. */
export async function sendReco(reco, others, text) {
  const jobs = Promise.allSettled(others.map((other) => newShare(reco, other, { text: cut(text.trim()) })));
  const res = await Promise.race([jobs, wait(navigator.onLine ? 8000 : 0).then(() => null)]);
  return { queued: !res, refused: res ? others.filter((_, i) => res[i].status === 'rejected') : [] };
}

export function reply(id, msg) {
  const ref = inApp('shares', id);
  const m = message(msg);
  return once(
    updateDoc(ref, { thread: arrayUnion(m), lastAt: serverTimestamp(), lastBy: m.by }),
    there(ref, (d) => d.thread.some((x) => x.by === m.by && x.text === m.text && x.at.isEqual(m.at)))
  ).catch((err) => { throw explain(err); });
}

/* « Le dire à Marc » : ma note et mon avis, dans la conversation qui existe
   déjà sur cette fiche, sinon dans une nouvelle. */
export function tellBack(reco, other, msg) {
  const open = all().find((s) => s.other === other && !isMyAdvice(s) && s.thread.length < THREAD_MAX && sameItem(s.item, reco));
  return open ? reply(open.id, msg) : newShare(reco, other, { kind: 'avis', thread: [message(msg)] }).catch((err) => { throw explain(err); });
}

/* « Non merci » reste privé : l'autre voit toujours « Envoyée ». */
export const dismiss = (id) => saveMine({ dismissed: [...new Set([...(mine().dismissed || []), id])].slice(-DISMISSED_MAX) });
export const undismiss = (id) => saveMine({ dismissed: (mine().dismissed || []).filter((x) => x !== id) });

export const deleteShare = (id) => remove(inApp('shares', id));

/* Ajoute la reco à ma liste, avec la personne et son mot, et la marque
   « ajoutée » : un seul lot. Déjà dans ma liste : la fiche est complétée. */
export async function addToList(s, personId) {
  const own = ownReco(s);
  const now = nowISO();
  let reco, op;
  if (own) {
    const theirNote = [own.theirNote, s.text].filter((t, i, a) => t && a.indexOf(t) === i).join('\n');
    const patch = { personIds: [...new Set([...own.personIds, personId])], theirNote, updatedAt: now };
    reco = { ...own, ...patch };
    op = { type: 'update', col: 'recommendations', id: own.id, data: patch };
  } else {
    reco = normalizeReco({
      ...s.item, id: newId(), personIds: [personId], theirNote: s.text,
      recommendedAt: localDateISO(new Date(s.at || Date.now())), createdAt: now, updatedAt: now
    });
    [op] = recoOps([reco]);
  }
  cacheRecos([reco]);
  emit('change', { type: own ? 'update' : 'create', ids: [reco.id] });
  together([op, { type: 'update', ref: inApp('shares', s.id), data: { added: true } }]).catch(() => {
    // L'envoi a été supprimé entre-temps : la fiche reste, seule.
    const kept = { ...(getReco(reco.id) || reco), personIds: reco.personIds, theirNote: reco.theirNote };
    cacheRecos([kept]);
    put('recommendations', kept.id, kept);
    emit('change', { type: 'restore', ids: [kept.id] });
  });
  return { reco, known: Boolean(own) };
}

/* Signalement, avec une copie lisible de la conversation (la fin, si elle est
   très longue). */
export function report(other, { reason, text = '' }) {
  const who = (mineToo) => (mineToo ? myPseudo() : contactOf(other).pseudo || other);
  const copy = stream(other).map(({ s, m, at }) => {
    const said = m ? `${m.rating ? `${m.rating}/5 ` : ''}${m.text} (${s.item.title})` : `${s.item.title} (${s.item.category}) ${s.text}`;
    return `[${new Date(at).toISOString().slice(0, 16).replace('T', ' ')}] ${who(m ? m.mine : s.sent)} : ${said.trim()}`;
  }).join('\n').slice(-60000);
  return write(addDoc(inApp('reports'), {
    by: currentUid(), about: other, share: sharesWith(other)[0]?.id || '', reason, text: cut(text.trim()), copy, at: serverTimestamp()
  }));
}

/* ——— Écouteurs : ils ne démarrent qu'une fois le pseudo choisi ——— */

export const quiet = (err) => console.warn('[échanges]', err?.code || err);

function followLinks() {
  follow('links', query(inApp('links'), where('members', 'array-contains', currentUid())), (snap) => {
    const me = currentUid();
    const before = links;
    links = new Map(snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: 'estimate' });
      const i = x.members[0] === me ? 1 : 0;
      return [x.members[i], {
        uid: x.members[i], pseudo: String(x.pseudos[i]), own: String(x.pseudos[1 - i]), state: x.state, mine: x.by === me, at: ms(x.at),
        saved: !d.metadata.hasPendingWrites
      }];
    }));
    const live = !snap.metadata.fromCache;
    const first = live && !linksReady;
    const opening = !linksRead;
    linksRead = true;
    if (first) linksReady = true;
    if (first || opening || !sameData([...before], [...links])) emit('social');
    if (live && !first) {
      for (const l of links.values()) {
        const old = before.get(l.uid);
        if (l.state === 'pending' && !l.mine && !old) emit('news', { contact: l.uid, type: 'request' });
        if (l.state === 'accepted' && l.mine && old?.state === 'pending') emit('news', { contact: l.uid, type: 'accepted' });
      }
    }
    if (first) renameInLinks();
  }, quiet);
}

function followShares() {
  const mineOnly = [inApp('shares'), where('members', 'array-contains', currentUid())];
  follow('shares', ordered ? query(...mineOnly, orderBy('lastAt', 'desc'), limit(shown)) : query(...mineOnly), (snap) => {
    const before = shares;
    const live = !snap.metadata.fromCache;
    let first = !loaded;
    shares = new Map(snap.docs.map((d) => [d.id, readShare(d)]));
    loaded = true;
    if (older && (live || !navigator.onLine)) { // hors ligne : ce que l'appareil a gardé
      if (hasMore() && found(older.other) <= older.had) nextPage();
      else { older = null; first = true; }
    } else if (live) {
      // Arrivé depuis l'ouverture (ou pendant l'absence) et pas encore vu.
      const news = all().filter((s) => isNew(s) && s.lastAt > (before.get(s.id)?.lastAt || 0));
      if (news.length) emit('news', { type: 'shares', shares: news });
    }
    if (first || !sameData([...before], [...shares])) emit('social');
  }, (err) => {
    // Index pas encore créé : même liste, triée ici.
    if (ordered && err.code === 'failed-precondition') { ordered = false; followShares(); return; }
    loaded = true;
    older = null;
    quiet(err);
    emit('social');
  });
}

function start() {
  const me = currentUid();
  if (!me || !isOpen() || started === me) return;
  started = me;
  followLinks();
  followShares();
}

on('meta', (key) => {
  if (key !== 'social') return;
  start();
  emit('social');
});

/* Deux personnes réunies : le contact suit celle qui reste. */
on('merged', ({ from, to }) => {
  const moved = Object.entries(mine().contacts || {}).filter(([, id]) => id === from);
  if (moved.length) saveMine({ contacts: Object.fromEntries(moved.map(([account]) => [account, to])) });
});
