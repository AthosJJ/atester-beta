/* Ma page, telle que mes contacts l'ouvrent (2.8) : en plus de mes coups de cœur
   (picks.js), mon nombre de contacts et, si je le veux, ma photo.
   apps/atester/pages/{compte} est écrit par son propriétaire et lu par ses
   contacts acceptés ; qui sont mes contacts n'y est jamais dit. Privé, dans
   « social » : sharePhoto. La photo d'un contact remplace ses initiales partout
   où je n'ai pas choisi la sienne moi-même. */
import { getDocFromCache, getDocFromServer, setDoc } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js';
import { appRef, currentUid, follow, fromServer, unfollow, together } from './cloud.js';
import { on, emit } from './events.js';
import { me } from './persons.js';
import { inApp, mine, keepMine, saveMine, write, quiet, isOpen, contacts, contactsReady } from './social.js';
import { isPhoto } from '../services/photo.js';
import { debounce, sameData } from '../utils.js';

const PHOTO_MAX = 40000;                // caractères ; la règle s'arrête là aussi
const LOOK_EVERY = 15 * 60000;

const pageRef = (account) => inApp('pages', account);

/* ——— La mienne ——— */

/* Oui, non, ou pas encore décidé (null). */
export const sharesPhoto = () => mine().sharePhoto ?? null;

function myPage() {
  const photo = sharesPhoto() && me()?.photo;
  return { contacts: contacts().length, ...(photo ? { photo } : {}) };
}

let sent = null;      // ce que le serveur a, lu ou envoyé en dernier ; null : on ne sait pas
let closed = false;   // règles pas encore publiées

/* Montrer ma photo, ou non. Mon choix et ma page partent dans un seul lot. */
export async function sharePhoto(yes) {
  if (!yes && (closed || (sent && !sent.photo))) { saveMine({ sharePhoto: false }); return; } // rien à retirer
  const before = sent;
  const social = keepMine({ sharePhoto: yes });
  sent = myPage();
  try {
    await write(together([
      { type: 'set', ref: appRef(), data: { social }, merge: true }, { type: 'set', ref: pageRef(currentUid()), data: sent }
    ]), 'profiles');
  } catch (err) {
    sent = before;
    throw err;
  }
}

/* Un contact de plus, une autre photo : ma page suit. */
const refresh = debounce(() => {
  if (!sent || !isOpen()) return;
  const page = myPage();
  if (sameData(page, sent)) return;
  sent = page;
  setDoc(pageRef(currentUid()), page).catch((err) => { sent = null; quiet(err); });
}, 1500);

/* Une fois tout arrivé du serveur, ma page est comparée à ce qu'elle doit être. */
let compared = false;
async function compare() {
  if (compared || !isOpen() || !contactsReady() || !['app', 'persons'].every(fromServer)) return;
  compared = true;
  try {
    const snap = await getDocFromServer(pageRef(currentUid()));
    sent = snap.exists() ? snap.data() : { contacts: 0 }; // pas de page : rien à y mettre encore
    refresh();
  } catch (err) {
    closed = err.code === 'permission-denied';
    quiet(err);
  }
}

/* ——— Celles de mes contacts ——— */

const pages = new Map();    // compte → { contacts, photo }
const looked = new Map();   // compte → dernière lecture
let faces = new Map();      // personne de ma liste, ou contact sans fiche → sa photo
let watched = null;

export const pageOf = (account) => pages.get(account) || { contacts: 0, photo: '' };
export const faceOf = (id) => faces.get(id) || '';

function keep(account, snap) {
  const d = snap.exists() ? snap.data() : {};
  const page = {
    contacts: Number.isInteger(d.contacts) ? Math.max(0, d.contacts) : 0,
    photo: isPhoto(d.photo) && d.photo.length <= PHOTO_MAX ? d.photo : ''
  };
  if (sameData(pageOf(account), page)) return false;
  pages.set(account, page);
  return true;
}

function sortFaces() {
  faces = new Map(contacts().filter((c) => pageOf(c.uid).photo).map((c) => [c.face.id, pageOf(c.uid).photo]));
}
function arrived() {
  sortFaces();
  emit('social');
}

async function read(list, get) {
  const res = await Promise.allSettled(list.map(async (c) => keep(c.uid, await get(pageRef(c.uid)))));
  if (res.some((r) => r.value)) arrived();
}

/* Ce que l'appareil a gardé d'abord, puis le serveur, de temps en temps. */
const look = debounce(async () => {
  const list = contacts().filter((c) => c.saved);
  for (const account of [...looked.keys()]) if (!list.some((c) => c.uid === account)) { looked.delete(account); pages.delete(account); }
  await read(list.filter((c) => !looked.has(c.uid)), getDocFromCache);
  const due = navigator.onLine ? list.filter((c) => Date.now() - (looked.get(c.uid) || 0) > LOOK_EVERY) : [];
  due.forEach((c) => looked.set(c.uid, Date.now()));
  await read(due, getDocFromServer);
}, 300);

/* Page d'un contact à l'écran, tenue à jour. null : fermée. */
export function watchPage(account) {
  if (watched === account) return;
  watched = account;
  unfollow('page');
  if (!account) return;
  follow('page', pageRef(account), (snap) => { if (keep(account, snap)) arrived(); }, (err) => {
    quiet(err);
    if (pages.delete(account)) arrived();
  });
}

on('social', () => { sortFaces(); look(); compare(); refresh(); });
on('live', compare);
on('change', ({ ids }) => { if (!ids || ids.includes(me()?.id)) refresh(); });
