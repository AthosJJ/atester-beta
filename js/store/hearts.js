/* Cœurs sur les recos montrées (2.7). Chacun garde la liste de ce qu'il aime
   chez ses contacts, apps/atester/likes/{compte}, que seuls ses contacts à lui
   peuvent lire. Le profil, lui, n'a qu'un nombre par reco,
   apps/atester/hearts/{compte}. L'app rapproche les deux : je vois qui aime
   parmi mes contacts, les autres ne sont qu'un nombre. Événement 'hearts' : un
   nombre ou un nom a changé. */
import { arrayRemove, arrayUnion, getDocFromServer, increment } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { currentUid, follow, unfollow, together } from './cloud.js';
import { on, emit } from './events.js';
import { inApp, contacts, write, once, there, quiet } from './social.js';
import { debounce, sameData } from '../utils.js';

const LOOK_EVERY = 15 * 60000;

const counts = new Map();   // compte → { reco: nombre }
const likes = new Map();    // compte (le mien, un contact) → ce qu'il aime
const looked = new Map();   // compte → { others, at } : dernière lecture de qui aime chez lui
const wishes = new Map();   // reco → mon cœur tel que je viens de le toucher, le temps de l'écrire
let watched = null;

const loves = (account, id) => Boolean(likes.get(account)?.includes(id));

/* Cœurs d'une reco montrée par un compte (le mien, sauf mention) : { n, mine,
   who: mes contacts }. null quand on ne sait pas : règles pas encore publiées, app
   de l'autre plus ancienne. */
export function heartsOn(id, owner = '') {
  const me = currentUid();
  const account = owner || me;
  const numbers = counts.get(account);
  if (!id || !numbers || (account !== me && !likes.has(me))) return null;
  const mine = wishes.get(id) ?? loves(me, id);
  const n = Math.max((numbers[id] || 0) + Number(mine) - Number(loves(me, id)), Number(mine));
  return { n, mine, who: contacts().filter((c) => c.uid !== account && loves(c.uid, id)).slice(0, n - Number(mine)) };
}

/* Range ce qui arrive ; l'écran ne suit que si quelque chose a changé. */
function keep(map, account, value) {
  if (sameData(map.get(account), value)) return false;
  map.set(account, value);
  return true;
}
const listOf = (snap) => (snap.exists() && Array.isArray(snap.data().ids) ? snap.data().ids : []);
const numbersOf = (snap) => Object.fromEntries(Object.entries((snap.exists() && snap.data().n) || {}).filter(([, n]) => n > 0));

/* Profil à l'écran, le mien compris : ses cœurs, tenus à jour. null : fermé. */
export function watchHearts(account) {
  if (watched === account) return;
  watched = account;
  unfollow('hearts');
  unfollow('likes');
  if (!account) return;
  const listen = (name, map, owner, valueOf) => follow(name, inApp(name, owner), (snap) => {
    if (keep(map, owner, valueOf(snap))) emit('hearts');
    look();
  }, (err) => {
    quiet(err);
    if (map.delete(owner)) emit('hearts');
  });
  listen('hearts', counts, account, numbersOf);
  if (account !== currentUid()) listen('likes', likes, currentUid(), listOf);
}

/* Qui aime : les listes de mes contacts, relues quand un nombre vient de changer,
   sinon de temps en temps. */
const look = debounce(async () => {
  const account = watched;
  const others = Object.entries(counts.get(account) || {}).map(([id, n]) => [id, n - Number(loves(currentUid(), id))]).filter(([, n]) => n > 0);
  const last = looked.get(account);
  if (!others.length || !navigator.onLine || (sameData(last?.others, others) && Date.now() - last.at < LOOK_EVERY)) return;
  const list = contacts().filter((c) => c.saved && c.uid !== account);
  if (!list.length) return;
  looked.set(account, { others, at: Date.now() });
  const res = await Promise.allSettled(list.map(async (c) => keep(likes, c.uid, listOf(await getDocFromServer(inApp('likes', c.uid))))));
  if (res.some((r) => r.value)) emit('hearts');
}, 300);
on('social', () => { look(); emit('hearts'); }); // un contact arrivé, parti ou renommé

/* Ma liste et le nombre partent dans un seul lot. */
function send(id, account, love) {
  const list = inApp('likes', currentUid());
  return write(once(together([
    { type: 'set', ref: list, data: { ids: love ? arrayUnion(id) : arrayRemove(id) }, merge: true },
    { type: 'set', ref: inApp('hearts', account), data: { n: { [id]: increment(love ? 1 : -1) }, last: id }, merge: true }
  ]), there(list, (d) => d.ids.includes(id) === love)));
}

/* Mettre ou retirer mon cœur. L'écran suit aussitôt ; touché plusieurs fois de
   suite, une écriture à la fois, et la dernière volonté l'emporte. */
export async function setHeart(id, account, love) {
  const busy = wishes.has(id);
  wishes.set(id, love);
  emit('hearts');
  if (busy) return;
  try {
    for (let done; done !== wishes.get(id);) {
      done = wishes.get(id);
      await send(id, account, done);
    }
  } finally {
    wishes.delete(id);
    emit('hearts');
  }
}
