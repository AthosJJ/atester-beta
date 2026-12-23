/* Actions courantes sur une recommandation, avec annulation :
   marquer comme testé (panneau de note, à partager avec qui l'a conseillée),
   remettre à tester, « Pas pour moi », favori, suppression, menu contextuel
   (appui long). */
import { getReco, setStatus, updateReco, toggleFavorite, deleteReco, restoreReco, shelfOf } from '../store/recommendations.js';
import { personsOf } from '../store/persons.js';
import { contactFor, tellBack, socialMessage } from '../store/social.js';
import { subcat, getPref, setPref } from '../store/settings.js';
import { STATUS } from '../config.js';
import { toast } from './toast.js';
import { openSheet, actionSheet, confirmSheet } from './bottom-sheet.js';
import { starInput, bindStarInput } from './rating.js';
import { celebrate } from './celebrate.js';
import { openSend } from './send.js';
import { icon } from './icons.js';
import { esc, inkOn, haptic, listFr } from '../utils.js';

/* Branchés par app.js (évite les imports circulaires avec les vues). */
export const hooks = { edit: null, open: null, afterDelete: null };

const undoWith = (snapshot) => ({ label: 'Annuler', run: () => restoreReco(snapshot) });
const droppedToast = (snapshot, end = '') => toast(`Classé « Pas pour moi »${end}`, { icon: 'thumbs-down', action: undoWith(snapshot) });

/* Panneau « Testé ! » : note et avis facultatifs, puis Valider. « Le dire à »
   chaque contact qui l'avait conseillée : éteint la première fois, ensuite
   comme la dernière fois. */
export function openDoneSheet(id, { onDone = null } = {}) {
  const reco = getReco(id);
  if (!reco) return null;
  const S = STATUS[reco.category];
  const sub = subcat(reco.category, reco.subcategory);
  const snapshot = { ...reco };
  const editing = reco.status === 'done'; // déjà testé : on modifie seulement l'avis
  const advisers = personsOf(reco).map((p) => contactFor(p.id)).filter(Boolean);
  const tell = !editing && getPref('tellBack', false);
  const s = openSheet({
    label: editing ? 'Modifier mon avis' : S.mark,
    body: `
      <div class="done-hero">
        <div class="check-disc" style="--c:${sub.color};--ci:${inkOn(sub.color)}">${icon(editing ? 'star' : 'check', { size: editing ? 34 : 40, stroke: editing ? 2.4 : 3 })}</div>
        <h3>${esc(editing ? 'Mon avis' : S.cheer)}</h3>
        <p>${esc(reco.title)}</p>
      </div>
      <div class="field" style="text-align:center">
        <span class="field-label" style="justify-content:center">Ta note <span class="opt">· facultative</span></span>
        ${starInput(reco.rating || 0)}
      </div>
      <label class="field">
        <span class="field-label">Mon avis <span class="opt">facultatif</span></span>
        <textarea class="textarea" rows="3">${esc(reco.myReview)}</textarea>
      </label>
      ${advisers.map((c) => `<div class="switch-row"><span class="ellipsis">Le dire à ${esc(c.name)}</span>
        <button type="button" class="switch" role="switch" aria-checked="${tell}" data-tell="${esc(c.uid)}" aria-label="Le dire à ${esc(c.name)}"></button></div>`).join('')}`,
    foot: `<button type="button" class="btn btn-ok block" data-ok>${icon('check', { size: 20, stroke: 2.8 })}Valider</button>`
  });
  const stars = bindStarInput(s.body.querySelector('.stars'), { value: reco.rating || 0 });
  s.body.addEventListener('click', (e) => {
    const sw = e.target.closest('.switch-row')?.querySelector('.switch');
    if (!sw) return;
    sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
    haptic();
  });
  s.foot.querySelector('[data-ok]').addEventListener('click', async (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const review = s.body.querySelector('textarea').value.trim();
    const rating = stars.get();
    const told = advisers.filter((c) => s.body.querySelector(`[data-tell="${c.uid}"]`).getAttribute('aria-checked') === 'true');
    const disliked = shelfOf({ status: 'done', rating }) === 'dropped';
    await setStatus(id, 'done', { rating: rating || null, myReview: review });
    if (advisers.length && !editing) setPref('tellBack', told.length > 0);
    // Sans note ni avis, un mot tout simple : « Vu ! »
    told.forEach((c) => tellBack(reco, c.uid, { rating, text: review || (rating ? '' : S.cheer) })
      .catch((err) => toast(`${c.name} : ${socialMessage(err).toLowerCase()}`, { icon: 'triangle-alert' })));
    haptic();
    if (!editing && !disliked) celebrate(r.left + r.width / 2, r.top, [sub.color, '#F2A33A', '#2E8B57', '#E8846A']);
    s.close('ok');
    const saved = editing ? 'Avis enregistré' : S.done;
    const end = told.length ? `, envoyé à ${listFr(told.map((c) => c.name))}` : '';
    if (disliked && shelfOf(snapshot) !== 'dropped') droppedToast(snapshot, end);
    else toast(saved + (end || (editing ? '' : ` : ${reco.title}`)), { icon: 'check', tone: 'ok', action: undoWith(snapshot) });
    onDone?.();
  });
  return s;
}

export async function markTodo(id) {
  const r = getReco(id);
  if (!r) return;
  const snapshot = { ...r };
  await setStatus(id, 'todo');
  toast(`Remis ${STATUS[r.category].todo.toLowerCase()}`, { icon: 'rotate-ccw', action: undoWith(snapshot) });
}

export async function markDropped(id) {
  const r = getReco(id);
  if (!r) return;
  const snapshot = { ...r };
  await setStatus(id, 'dropped');
  droppedToast(snapshot);
}

/* Note changée depuis la fiche. */
export async function rate(id, rating) {
  const snapshot = { ...getReco(id) };
  const r = await updateReco(id, { rating: rating || null });
  if (r && shelfOf(r) === 'dropped' && shelfOf(snapshot) !== 'dropped') droppedToast(snapshot);
}

export async function toggleFav(id) {
  const r = await toggleFavorite(id);
  if (!r) return;
  haptic();
  toast(r.favorite ? 'Épinglé en favori' : 'Retiré des favoris', { icon: 'star' });
}

/* Balayage vers la gauche : testé si « à tester », sinon retour à « à tester ». */
export function swipeStatus(id) {
  const r = getReco(id);
  if (!r) return;
  if (r.status === 'todo') openDoneSheet(id);
  else markTodo(id);
}

export async function deleteWithUndo(id) {
  const r = getReco(id);
  if (!r) return false;
  const ok = await confirmSheet({
    title: `Supprimer « ${r.title} » ?`,
    message: 'Tu pourras annuler pendant quelques secondes.',
    confirm: 'Supprimer', danger: true, icon: 'trash-2'
  });
  if (!ok) return false;
  const snapshot = await deleteReco(id);
  hooks.afterDelete?.(id);
  toast('Supprimé', { icon: 'trash-2', action: undoWith(snapshot), duration: 5000 });
  return true;
}

/* Menu de l'appui long sur une carte ou une affiche. */
export async function contextMenu(id) {
  const r = getReco(id);
  if (!r) return;
  const S = STATUS[r.category];
  const actions = [];
  if (r.status === 'todo') actions.push({ label: S.mark, icon: 'circle-check', value: 'done', primary: true });
  else actions.push({ label: S.back, icon: 'rotate-ccw', value: 'todo' });
  actions.push({ label: r.favorite ? 'Retirer des favoris' : 'Épingler en favori', icon: 'star', value: 'fav' });
  if (shelfOf(r) !== 'dropped') actions.push({ label: 'Pas pour moi', icon: 'thumbs-down', value: 'dropped' });
  actions.push({ label: 'Envoyer à…', icon: 'send', value: 'send' });
  actions.push({ label: 'Voir la fiche', icon: 'eye', value: 'open' });
  actions.push({ label: 'Modifier', icon: 'pencil', value: 'edit' });
  actions.push({ label: 'Supprimer', icon: 'trash-2', value: 'delete', danger: true });
  const v = await actionSheet({ title: r.title, actions });
  if (v === 'done') openDoneSheet(id);
  else if (v === 'todo') markTodo(id);
  else if (v === 'fav') toggleFav(id);
  else if (v === 'dropped') markDropped(id);
  else if (v === 'send') openSend(id);
  else if (v === 'open') hooks.open?.(id);
  else if (v === 'edit') hooks.edit?.(id);
  else if (v === 'delete') deleteWithUndo(id);
}
