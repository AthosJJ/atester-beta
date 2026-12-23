/* Échanges autour d'une fiche : « Envoyer à… », ajouter ou refuser une reco
   reçue, et la vignette de la fiche commune à ces écrans. */
import { icon } from './icons.js';
import { personChip } from './person-avatar.js';
import { thumb, subline } from './reco-card.js';
import { openSheet } from './bottom-sheet.js';
import { toast } from './toast.js';
import { ensurePseudo, openAddContact, askWho } from './contacts.js';
import {
  contacts, asked, contactOf, sendReco, alreadySent, getShare, addToList, dismiss, undismiss, TEXT_MAX
} from '../store/social.js';
import { getReco } from '../store/recommendations.js';
import { on } from '../store/events.js';
import { esc, haptic, plural } from '../utils.js';
import { go } from '../router.js';

/* Affiche, titre et sous-titre de la fiche envoyée. */
export const itemCard = (item, end = '') => `
  ${thumb(item, 46, 46)}
  <span class="row-main"><span class="row-title"><span>${esc(item.title)}</span></span><span class="row-sub">${esc(subline(item))}</span></span>${end}`;

export async function openSend(recoId) {
  const reco = getReco(recoId);
  if (!reco || !(await ensurePseudo())) return;
  const picked = new Set();
  const s = openSheet({
    title: 'Envoyer à…',
    body: `<div class="who-chips ink"></div><div class="xcard flat">${itemCard(reco)}</div>
      <textarea class="textarea" rows="3" maxlength="${TEXT_MAX}" placeholder="Ajoute un mot…" aria-label="Un mot"></textarea>`,
    foot: '<button type="button" class="btn btn-primary" data-ok></button>',
    onClose: () => off()
  });
  const chips = s.body.querySelector('.who-chips');
  const ok = s.foot.querySelector('[data-ok]');
  // Un seul contact possible : il est déjà choisi (jamais qui a conseillé la fiche).
  const likely = contacts().filter((c) => !alreadySent(reco, c.uid) && !reco.personIds.includes(c.person?.id));
  if (likely.length === 1) picked.add(likely[0].uid);

  const paint = () => {
    const list = contacts();
    for (const id of picked) if (!list.some((c) => c.uid === id)) picked.delete(id);
    // Déjà envoyée, ou demande pas encore acceptée : la puce le dit, sans se toucher.
    const chip = (c, state) => personChip(c.face, {
      label: c.name + (state ? ` · ${state}` : ''), pressed: picked.has(c.uid), off: Boolean(state), attrs: state ? 'disabled' : `data-uid="${esc(c.uid)}"`
    });
    chips.innerHTML = list.map((c) => chip(c, !picked.has(c.uid) && alreadySent(reco, c.uid) ? 'envoyée' : '')).join('')
      + asked().map((c) => chip(c, 'en attente')).join('')
      + `<button type="button" class="pchip add" data-new>${icon('user-plus', { size: 18 })}<span>${list.length ? 'Autre' : 'Ajouter un contact'}</span></button>`;
    ok.disabled = !picked.size;
    const only = picked.size === 1 ? contactOf([...picked][0]).name : '';
    ok.innerHTML = `${icon('send', { size: 19 })}<span class="ellipsis">Envoyer${only ? ` à ${esc(only)}` : picked.size ? ` à ${picked.size} contacts` : ''}</span>`;
  };
  const off = on('social', paint);
  paint();

  chips.addEventListener('click', (e) => {
    if (e.target.closest('[data-new]')) { openAddContact(); return; }
    const id = e.target.closest('[data-uid]')?.dataset.uid;
    if (!id) return;
    if (!picked.delete(id)) picked.add(id);
    haptic();
    paint();
  });

  ok.addEventListener('click', async () => {
    if (ok.classList.contains('busy') || !picked.size) return;
    const to = [...picked];
    off(); // la liste ne bouge plus pendant l'envoi
    ok.classList.add('busy');
    const { queued, refused } = await sendReco(reco, to, s.body.querySelector('textarea').value);
    s.close('ok');
    haptic();
    const sent = to.filter((id) => !refused.includes(id));
    const names = (ids) => (ids.length === 1 ? contactOf(ids[0]).name : plural(ids.length, ['contact', 'contacts']));
    if (refused.length) toast(`Envoi impossible à ${names(refused)}`, { icon: 'triangle-alert' });
    else if (queued) toast('Partira au retour du réseau', { icon: 'wifi-off' });
    else toast(`Envoyé à ${names(sent)}`, { icon: 'send', action: navigator.share ? { label: 'Prévenir', run: () => tellThem(reco) } : null, duration: 6000 });
  });
}

/* Pas de notification sans serveur : un message par le téléphone, si on veut. */
function tellThem(reco) {
  navigator.share({ text: `Je t’ai envoyé « ${reco.title} » dans À tester`, url: `${location.origin}${location.pathname}#/echanges` }).catch(() => {});
}

/* ——— Reco reçue ——— */

/* « Ajouter » : dans « Recommandé par », la personne qui correspond au contact. */
export async function addShare(id) {
  const s = getShare(id);
  if (!s) return;
  const personId = contactOf(s.other).person?.id || await askWho(s.other);
  if (!personId) return;
  const { reco, known } = await addToList(s, personId);
  haptic();
  toast(known ? 'Déjà dans ta liste' : 'Ajouté à ta liste', {
    icon: 'check', tone: 'ok', action: { label: 'Voir', run: () => go(`#/reco/${encodeURIComponent(reco.id)}`) }
  });
}

export function declineShare(id) {
  dismiss(id);
  toast('Reco refusée', { icon: 'x', action: { label: 'Annuler', run: () => undismiss(id) } });
}
