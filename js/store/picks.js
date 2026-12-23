/* Recos montrées sur un profil (2.6). Chacun choisit les siennes ; seuls ses
   contacts les voient, sur sa fiche.
   Privé, dans « social » : picks (fiche → moment du choix), showRatings, et
   picksSeen (contact → jusqu'où j'ai regardé). apps/atester/picks/{compte} est la
   copie que lisent mes contacts : rien que l'œuvre ou le lieu, comme pour un
   envoi, avec ma note si je le veux et l'identifiant de la fiche, auquel se
   rattachent les cœurs (hearts.js). Elle est refaite quand une de ces fiches
   change. */
import { getDocFromServer, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { appRef, currentUid, follow, unfollow, together } from './cloud.js';
import { on, emit } from './events.js';
import { getReco, shelfOf } from './recommendations.js';
import { inApp, mine, keepMine, saveMine, write, itemOf, readItem, stars, ms, quiet, isOpen, contacts } from './social.js';

export const PICKS_MAX = 30;
const COPY_MAX = 240000;                // caractères ; la règle s'arrête à 250 000
const GLANCE_EVERY = 15 * 60000;

const copyOf = (account) => inApp('picks', account);

/* ——— Ce que je montre ——— */

const chosen = () => mine().picks || {};
export const isShown = (id) => Boolean(chosen()[id]);
export const showsRatings = () => mine().showRatings === true;

/* Mes fiches montrées, la dernière choisie d'abord. « Pas pour moi » en sort. */
export const myPicks = () => Object.entries(chosen()).sort((a, b) => b[1] - a[1])
  .map(([id]) => getReco(id)).filter((r) => r && shelfOf(r) !== 'dropped').slice(0, PICKS_MAX);

let complete = false;   // toutes mes fiches sont arrivées du serveur
let copied = null;      // copie lue ou envoyée en dernier ; null : on ne sait pas
let timer = null;

function makeCopy() {
  const list = myPicks().map((r) => ({
    ...itemOf(r), id: r.id, at: chosen()[r.id], ...(showsRatings() && r.rating ? { rating: r.rating } : {})
  }));
  while (JSON.stringify(list).length > COPY_MAX) list.pop();
  return list.length ? JSON.stringify(list) : '';
}

const copyOp = (items) => (items
  ? { type: 'set', ref: copyOf(currentUid()), data: { items, at: serverTimestamp() } }
  : { type: 'delete', ref: copyOf(currentUid()) });

/* Remplace ce que je montre. Mon choix et sa copie partent dans un seul lot :
   tout passe, ou rien. Faux si le réseau manque : tout partira à son retour. */
export async function setPicks(ids, ratings = showsRatings()) {
  const before = chosen();
  const now = Date.now();
  const picks = {};
  ids.forEach((id, i) => { if (!before[id]) picks[id] = now - i; });
  // Une fiche introuvable a été supprimée, sauf si tout n'est pas encore chargé.
  for (const id of Object.keys(before)) if (!ids.includes(id) && (complete || getReco(id))) picks[id] = null;
  // Sans changement, pas de « picks » : une liste vide effacerait celle du serveur.
  const social = keepMine({ showRatings: ratings || null, ...(Object.keys(picks).length ? { picks } : {}) });
  const items = makeCopy();
  // Refusé, Firestore remet mon choix d'avant et l'écran suit.
  const sent = await write(together([{ type: 'set', ref: appRef(), data: { social }, merge: true }, copyOp(items)]), 'profiles');
  copied = items;
  return sent;
}

/* Une fiche montrée a changé, ou a été supprimée : la copie suit. */
function refreshCopy() {
  if (!complete || !currentUid() || !Object.keys(chosen()).length) return;
  const items = makeCopy();
  if (items === copied) return;
  copied = items;
  together([copyOp(items)]).catch((err) => { copied = null; quiet(err); });
}

on('change', ({ type, ids }) => {
  if (type === 'sync' || (ids && !ids.some(isShown))) return; // venu d'un autre appareil : il s'en charge
  clearTimeout(timer);
  timer = setTimeout(refreshCopy, 1500);
});

/* Au lancement : une version plus ancienne de l'app a pu changer une fiche sans
   refaire la copie. */
on('live', async () => {
  complete = true;
  if (!isOpen() || !Object.keys(chosen()).length) return;
  try {
    const snap = await getDocFromServer(copyOf(currentUid()));
    copied = snap.exists() ? snap.data().items : '';
    refreshCopy();
  } catch (err) { quiet(err); }
});

/* ——— Ce que montrent mes contacts ——— */

const theirs = new Map();   // compte → { raw, list }
let watched = null;
const glanced = new Map();  // contact → dernier coup d'œil

/* Identifiant de la fiche chez l'autre : les cœurs s'y rattachent. */
const idOf = (x) => (typeof x?.id === 'string' && /^(?!__)[\w-]{1,60}$/.test(x.id) ? x.id : '');

/* Même tri qu'à la réception d'un envoi : ni champ inconnu, ni mauvais genre de
   valeur. */
function read(snap) {
  const data = snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : {};
  const last = ms(data.at);
  let list = [];
  try { list = JSON.parse(data.items); } catch { /* rien à montrer */ }
  return (Array.isArray(list) ? list : []).slice(0, PICKS_MAX)
    .map((x) => ({ item: readItem(x), id: idOf(x), rating: stars(x?.rating), at: Math.min(Number(x?.at) || 0, last) }));
}

/* Vrai si quelque chose a changé. */
function keepTheirs(account, snap) {
  const raw = snap.exists() ? String(snap.data().items) : '';
  if ((theirs.get(account)?.raw || '') === raw) return false;
  theirs.set(account, { raw, list: read(snap) });
  return true;
}

export const picksOf = (account) => theirs.get(account)?.list || [];

/* Fiche d'un contact à l'écran : ce qu'il montre, tenu à jour. null : fermée. */
export function watchPicks(account) {
  if (watched === account) return;
  watched = account;
  unfollow('picks');
  if (!account) return;
  follow('picks', copyOf(account), (snap) => { if (keepTheirs(account, snap)) emit('social'); }, (err) => {
    quiet(err); // plus en contact, ou règles pas encore publiées : rien à montrer
    if (theirs.delete(account)) emit('social');
  });
}

/* Page Personnes : un coup d'œil à ce que montrent mes contacts, de temps en
   temps, pour signaler ce qui est nouveau. */
export async function glance() {
  const now = Date.now();
  const list = navigator.onLine ? contacts().filter((c) => c.saved && now - (glanced.get(c.uid) || 0) > GLANCE_EVERY) : [];
  if (!list.length) return;
  list.forEach((c) => glanced.set(c.uid, now));
  const res = await Promise.allSettled(list.map(async (c) => keepTheirs(c.uid, await getDocFromServer(copyOf(c.uid)))));
  if (res.some((r) => r.value)) emit('social');
}

const latest = (account) => Math.max(0, ...picksOf(account).map((p) => p.at));
export const hasNewPicks = (account) => latest(account) > (mine().picksSeen?.[account] || 0);
export function seePicks(account) {
  if (hasNewPicks(account)) saveMine({ picksSeen: { [account]: latest(account) } });
}
