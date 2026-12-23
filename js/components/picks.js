/* Recos montrées sur un profil : la rangée d'une fiche personne (« Ses coups de
   cœur », ou les miens sur ma fiche), l'aperçu d'une œuvre ou d'un lieu, et le
   choix de ce que je montre. */
import { icon } from './icons.js';
import { avatar } from './person-avatar.js';
import { starsInline } from './rating.js';
import { bigVisual, factsHtml, imageOf, isPortrait, img, thumb, subline, where } from './reco-card.js';
import { openSheet } from './bottom-sheet.js';
import { toast } from './toast.js';
import { ensurePseudo } from './contacts.js';
import { heartCount, lovedBy, openLoved } from './hearts.js';
import { allRecos, createReco, deleteReco, findDuplicate, shelfOf } from '../store/recommendations.js';
import { me } from '../store/persons.js';
import { subcat } from '../store/settings.js';
import { socialMessage } from '../store/social.js';
import { PICKS_MAX, myPicks, isShown, showsRatings, setPicks, picksOf } from '../store/picks.js';
import { heartsOn, setHeart } from '../store/hearts.js';
import { on } from '../store/events.js';
import { CATEGORIES, CATEGORY_KEYS } from '../config.js';
import { esc, haptic } from '../utils.js';
import { go } from '../router.js';

const openReco = (id) => go(`#/reco/${encodeURIComponent(id)}`);

/* ——— La rangée ——— */

/* Le titre est dessous : sans image, l'icône suffit. */
function tile(reco, { rating = 0, hearts, attrs = '', end = '' }) {
  const sub = subcat(reco.category, reco.subcategory);
  const src = imageOf(reco);
  const visual = src ? img(src, reco) : `<span class="ph" style="--c:${sub.color}">${icon(sub.icon, { size: 36 })}</span>`;
  return `
    <div class="pick${isPortrait(reco.category) ? '' : ' square'}">
      <button type="button" class="tile" ${attrs}>
        <span class="tile-poster">${visual}${rating ? `<span class="tile-rating">${icon('star', { size: 12 })}${rating}</span>` : ''}</span>
        <span class="tile-title">${esc(reco.title)}</span>
        <span class="tile-meta"><span>${esc(where(reco))}</span>${hearts}</span>
      </button>${end}
    </div>`;
}

/* flat : que des visuels carrés, la rangée est moins haute. */
const part = (title, list, tiles) => `
  <section class="picks-part">
    <h2 class="block-title">${title}</h2>
    ${tiles ? `<div class="slide picks${list.some((r) => isPortrait(r.category)) ? '' : ' flat'}">${tiles}</div>` : ''}
  </section>`;

/* Fiche d'un contact. Rien à montrer : pas de rangée. */
export function theirPicks(account) {
  const list = picksOf(account);
  return list.length ? part('Ses coups de cœur', list.map((p) => p.item), list.map(({ item, id, rating }, i) => {
    const own = findDuplicate(item);
    return tile(item, {
      rating, hearts: heartCount(id, account), attrs: `data-pick="${i}"`,
      end: `<button type="button" class="rbtn sm pick-add${own ? ' in' : ''}" data-pick-add="${i}" aria-label="${esc(own ? `${item.title} est dans ta liste, voir la fiche` : `Ajouter ${item.title}`)}">${icon(own ? 'check' : 'plus', { size: 18, stroke: 2.8 })}</button>`
    });
  }).join('')) : '';
}

/* Ma fiche : ce que mes contacts voient. */
export function ownPicks() {
  const list = myPicks();
  const choose = '<button type="button" class="text-btn" data-act="choose">Choisir</button>';
  return part(`Mes coups de cœur${list.length ? choose : ''}`, list, list.map((r) => tile(r, { rating: showsRatings() ? r.rating : 0, hearts: heartCount(r.id), attrs: `data-open="${esc(r.id)}"` })).join('')
    || `<button type="button" class="pick pick-new" data-act="choose">${icon('plus', { size: 24, stroke: 2.4 })}Choisir</button>`);
}

/* ——— Ajouter à ma liste ——— */

const love = (id, contact, yes) => setHeart(id, contact.uid, yes).catch((err) => toast(socialMessage(err), { icon: 'triangle-alert' }));

/* « Recommandé par » : la personne dont c'est la fiche. Ajouter met aussi mon cœur. */
export async function addPick({ item, id }, contact) {
  const own = findDuplicate(item);
  if (own) { openReco(own.id); return; }
  const loved = heartsOn(id, contact.uid)?.mine === false;
  const r = await createReco({ ...item, personIds: [contact.person.id] });
  if (loved) love(id, contact, true);
  haptic();
  toast('Ajouté à ta liste', {
    icon: 'check', tone: 'ok', action: { label: 'Annuler', run: () => { deleteReco(r.id); if (loved) love(id, contact, false); } }
  });
}

export function openPick(pick, contact) {
  const { item, id, rating } = pick;
  const { address, overview } = item.details;
  const own = findDuplicate(item);
  const s = openSheet({
    label: item.title,
    body: `
      <div class="peek">
        ${bigVisual(item, 'w342')}
        <h2 class="dtitle">${esc(item.title)}</h2>
        ${factsHtml(item)}
        ${address ? `<p class="dline">${esc(address)}</p>` : ''}
        ${rating ? `<div class="peek-who">${avatar(contact.person, 28)}${starsInline(rating, 19)}</div>` : ''}
        <div data-r="loved"></div>
      </div>
      ${overview ? `<p class="synopsis">${esc(overview)}</p>` : ''}`,
    foot: `
      <button type="button" class="rbtn lg fav-btn heart-btn" aria-label="J’aime" hidden>${icon('heart', { size: 22 })}</button>
      <button type="button" class="btn btn-primary" data-ok>${own ? 'Voir la fiche' : `${icon('plus', { size: 20, stroke: 2.6 })}Ajouter`}</button>`,
    onClose: () => off()
  });
  const line = s.body.querySelector('[data-r="loved"]');
  const heart = s.foot.querySelector('.heart-btn');
  const hearts = () => heartsOn(id, contact.uid);
  const paint = () => {
    const h = hearts();
    line.innerHTML = lovedBy(h);
    heart.hidden = !h;
    heart.setAttribute('aria-pressed', String(Boolean(h?.mine)));
  };
  const off = on('hearts', paint);
  paint();
  line.addEventListener('click', (e) => { if (e.target.closest('[data-act="loved"]')) openLoved(item.title, hearts); });
  heart.addEventListener('click', () => { haptic(); love(id, contact, !hearts().mine); });
  s.foot.querySelector('[data-ok]').addEventListener('click', () => { s.close('ok'); addPick(pick, contact); });
}

/* ——— Choisir ce que je montre ——— */

/* L'écran change tout de suite ; un refus du serveur remet comme avant. */
const save = (ids, ratings) => setPicks(ids, ratings).catch((err) => toast(socialMessage(err), { icon: 'triangle-alert' }));

const full = () => toast(`${PICKS_MAX} coups de cœur au plus`, { icon: 'heart' });

/* « Montrer sur mon profil », depuis une fiche. */
export async function togglePick(id) {
  if (!(await ensurePseudo())) return;
  const ids = myPicks().map((r) => r.id);
  const on = !isShown(id);
  if (on && ids.length >= PICKS_MAX) { full(); return; }
  haptic();
  toast(on ? 'Visible par tes contacts' : 'Retiré de ton profil', {
    icon: 'heart', action: on ? { label: 'Voir', run: () => go(`#/personne/${encodeURIComponent(me().id)}`) } : { label: 'Annuler', run: () => togglePick(id) }
  });
  save(on ? [id, ...ids] : ids.filter((x) => x !== id));
}

/* Mes fiches à cocher : celles que je montre, puis les mieux notées, puis ce
   que je n'ai pas encore testé. */
export async function choosePicks() {
  if (!(await ensurePseudo())) return;
  const before = myPicks().map((r) => r.id);
  const picked = new Set(before);
  const weight = (r) => (before.includes(r.id) ? 100 - before.indexOf(r.id) : r.status === 'done' ? (r.rating || 2.5) : 0);
  const list = allRecos().filter((r) => shelfOf(r) !== 'dropped' || picked.has(r.id))
    .sort((a, b) => weight(b) - weight(a) || (b.doneAt || b.createdAt).localeCompare(a.doneAt || a.createdAt));
  const cats = CATEGORY_KEYS.filter((c) => list.some((r) => r.category === c));
  let cat = '';
  const s = openSheet({
    title: 'Mes coups de cœur',
    sub: ' ',
    tall: true,
    body: `
      <div class="switch-row"><span>Montrer mes notes</span>
        <button type="button" class="switch" role="switch" aria-checked="${showsRatings()}" aria-label="Montrer mes notes"></button></div>
      ${cats.length > 1 ? `<div class="slide chip-row" role="group" aria-label="Catégorie">${['', ...cats].map((c) => `<button type="button" class="chip" data-cat="${c}">${c ? esc(CATEGORIES[c].label) : 'Tous'}</button>`).join('')}</div>` : ''}
      <div class="list" data-r="list"></div>`,
    foot: '<button type="button" class="btn btn-primary" data-ok>Enregistrer</button>'
  });
  const rows = s.body.querySelector('[data-r="list"]');
  const notes = s.body.querySelector('.switch');
  const count = () => { s.el.querySelector('.sheet-sub').textContent = `Visibles par tes contacts · ${picked.size} sur ${PICKS_MAX}`; };
  const paint = () => {
    s.body.querySelectorAll('[data-cat]').forEach((b) => { b.classList.toggle('on', b.dataset.cat === cat); b.setAttribute('aria-pressed', String(b.dataset.cat === cat)); });
    rows.innerHTML = list.filter((r) => !cat || r.category === cat).map((r) => `
      <button type="button" class="row" data-id="${esc(r.id)}" aria-pressed="${picked.has(r.id)}">
        ${thumb(r, 46, 46)}
        <span class="row-main"><span class="row-title"><span>${esc(r.title)}</span></span><span class="row-sub">${esc(subline(r))}</span></span>
        ${r.rating ? `<span class="row-end"><span class="score">${icon('star', { size: 14 })}${r.rating}</span></span>` : ''}
        <span class="tick">${icon('check', { size: 16, stroke: 3 })}</span>
      </button>`).join('');
  };
  count();
  paint();

  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('.switch-row, [data-cat], [data-id]');
    if (!b) return;
    if (b.matches('.switch-row')) notes.setAttribute('aria-checked', String(notes.getAttribute('aria-checked') !== 'true'));
    else if (b.dataset.cat !== undefined) { cat = b.dataset.cat; paint(); return; }
    else {
      const { id } = b.dataset;
      if (!picked.delete(id)) {
        if (picked.size >= PICKS_MAX) { full(); return; }
        picked.add(id);
      }
      b.setAttribute('aria-pressed', String(picked.has(id)));
      count();
    }
    haptic();
  });
  s.foot.querySelector('[data-ok]').addEventListener('click', () => {
    const ratings = notes.getAttribute('aria-checked') === 'true';
    const ids = [...picked];
    s.close('ok');
    if (ratings !== showsRatings() || ids.length !== before.length || ids.some((id) => !before.includes(id))) save(ids, ratings);
  });
}
