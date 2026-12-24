/* Avatars : la photo que j'ai choisie pour la personne, sinon celle qu'elle
   montre à ses contacts, sinon un cercle aux initiales sur sa couleur (« Moi » a
   son icône). Les initiales restent sous la photo : elles réapparaissent si
   l'image ne peut pas s'afficher. */
import { icon } from './icons.js';
import { photoUrl } from '../services/photo.js';
import { faceOf } from '../store/pages.js';
import { esc, initials, inkOn, listFr } from '../utils.js';

export const displayName = (p) => (p ? p.name : 'Inconnu');

/* Look Atéceté : le prénom que porte un point, quatre lettres au plus, sinon l'initiale. */
export function shortName(name) {
  const first = [...String(name || '').trim().split(/[\s\-_.]+/)[0]];
  return first.length > 4 ? first[0].toUpperCase() : first.join('');
}

export function avatar(p, size = 32) {
  if (!p) return `<span class="avatar" style="--s:${size}px" aria-hidden="true">?</span>`;
  const inner = p.isMe ? icon('user', { size: Math.round(size * 0.55), stroke: 2.4 }) : esc(initials(p.name));
  const src = photoUrl(p.id, p.photo || faceOf(p.id));
  return `<span class="avatar${src ? ' has-photo' : ''}" style="--s:${size}px;--c:${p.color};--ci:${inkOn(p.color, { text: true })}" aria-hidden="true">${inner}${src ? `<img src="${src}" alt="" draggable="false">` : ''}</span>`;
}

/* Un contact montre quelque chose que je n'ai pas encore vu. */
export const NEWS_DOT = '<i class="news-dot" role="img" aria-label="Nouveau sur son profil"></i>';

/* Ligne de liste qui mène à la fiche d'une personne. mark et end : HTML. */
export const personRow = (p, { sub = '', mark = '', end = '' } = {}) => `
  <a class="row" href="#/personne/${encodeURIComponent(p.id)}">
    ${avatar(p, 48)}
    <span class="row-main">
      <span class="row-title"><span>${esc(p.name)}</span>${mark}</span>
      <span class="row-sub">${esc(sub)}</span>
    </span>
    ${end ? `<span class="row-end">${end}</span>` : ''}
  </a>`;

/* « Paul », « Paul et Marie », « Paul, Marie et 2 autres ». total : quand on ne
   connaît pas tous les noms. */
export function namesText(persons, max = 2, total = persons.length) {
  const names = persons.map(displayName).slice(0, max);
  const rest = total - names.length;
  return rest > 0 ? `${names.join(', ')} et ${rest} autre${rest > 1 ? 's' : ''}` : listFr(names);
}

export function personChip(p, { pressed = false, count = null, off = false, label = displayName(p), attrs = '' } = {}) {
  return `<button type="button" class="pchip${off ? ' off' : ''}" aria-pressed="${pressed}" style="--c:${p.color};--ci:${inkOn(p.color, { text: true })}" ${attrs}>
    ${avatar(p, 32)}<span>${esc(label)}</span>${count != null ? `<span class="count">${count}</span>` : ''}${icon('check', { size: 16, cls: 'check', stroke: 3 })}
  </button>`;
}
