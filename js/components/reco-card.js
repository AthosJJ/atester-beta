/* Cartes de recommandation : ligne de liste (lieux, livres, podcasts, fiche personne),
   tuile d'affiche (grille des films et séries), grand visuel et faits d'une fiche. */
import { icon } from './icons.js';
import { namesText } from './person-avatar.js';
import { score } from './rating.js';
import { subcat } from '../store/settings.js';
import { personsOf } from '../store/persons.js';
import { STATUS } from '../config.js';
import { esc, inkOn, fmtDistance, distanceKm, initials, plural } from '../utils.js';
import { posterUrl } from '../services/tmdb.js';

/* Affiche ou couverture au format 2:3 ; les podcasts ont une pochette carrée. */
export const isPortrait = (cat) => cat === 'screen' || cat === 'book';

export function subBubble(sub, size = 44, iconSize = Math.round(size * 0.46)) {
  return `<span class="bubble" style="--c:${sub.color};--ci:${inkOn(sub.color)};width:${size}px;height:${size}px">${icon(sub.icon, { size: iconSize })}</span>`;
}

export function imageOf(reco, size = 'w342') {
  const d = reco.details || {};
  if (reco.category === 'screen' && d.posterPath) return posterUrl(d.posterPath, size);
  if (reco.category === 'book' && d.coverUrl) return d.coverUrl;
  if (reco.category === 'podcast' && d.artworkUrl) return d.artworkUrl;
  return '';
}

/* <img> avec vignette colorée de remplacement si l'image est introuvable. */
export function img(src, reco, cls = '', short = false) {
  const sub = subcat(reco.category, reco.subcategory);
  return `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" decoding="async" draggable="false"
    data-ph-color="${sub.color}" data-ph-title="${esc(short ? initials(reco.title) : reco.title)}">`;
}

export function placeholder(reco, { withIcon = false, iconSize = 22, short = false } = {}) {
  const sub = subcat(reco.category, reco.subcategory);
  const text = short ? initials(reco.title) : reco.title;
  return `<span class="ph" style="--c:${sub.color}">${withIcon ? icon(sub.icon, { size: iconSize }) : ''}<span>${esc(text)}</span></span>`;
}

/* Vignette : pastille (lieux), affiche (films), couverture (livres), pochette (podcasts). */
export function thumb(reco, size = 56, disc = 48) {
  const sub = subcat(reco.category, reco.subcategory);
  if (reco.category === 'place') return subBubble(sub, disc);
  const src = imageOf(reco, 'w185');
  const cls = isPortrait(reco.category) ? 'thumb poster' : 'thumb';
  const style = reco.category === 'podcast' ? ` style="width:${size}px;height:${size}px"` : '';
  return `<span class="${cls}"${style}>${src ? img(src, reco, '', true) : placeholder(reco, { short: true })}</span>`;
}

/* Grand visuel : affiche, couverture, pochette, ou pastille d'un lieu. */
export function bigVisual(reco, size = 'w500') {
  const sub = subcat(reco.category, reco.subcategory);
  if (reco.category === 'place') return `<span class="bubble hero-bubble" style="--c:${sub.color};--ci:${inkOn(sub.color)}">${icon(sub.icon)}</span>`;
  const src = imageOf(reco, size);
  return `<div class="hero-poster${isPortrait(reco.category) ? '' : ' hero-art'}">${src ? img(src, reco) : placeholder(reco, { withIcon: true, iconSize: 30 })}</div>`;
}

/* Sous le titre : « Lyon · Café », « 2021 · Film » puis les genres, « Albert Camus ·
   1942 · 191 pages » puis le genre. « Autre » ne s'écrit que s'il n'y a rien d'autre. */
export function factLines(reco) {
  const sub = subcat(reco.category, reco.subcategory);
  const d = reco.details;
  const kind = sub.key === 'other' ? '' : sub.label;
  const lines = {
    place: [[d.city, kind]],
    screen: [[d.year, kind, d.seasons && plural(d.seasons, ['saison', 'saisons'])], [(d.genres || []).join(', ')]],
    book: [[d.author, d.year, d.pages && `${d.pages} pages`], [kind]],
    podcast: [[d.showName !== reco.title && d.showName, d.author, kind]]
  }[reco.category].map((parts) => parts.filter(Boolean).join(' · ')).filter(Boolean);
  return lines.length ? lines : [sub.label];
}

export const factsHtml = (reco) => factLines(reco).map((line) => `<p class="dline">${esc(line)}</p>`).join('');

export function statusBadge(reco) {
  const label = STATUS[reco.category][reco.status];
  if (reco.status === 'done') return `<span class="status done">${icon('check', { size: 13, stroke: 3 })}${esc(label)}</span>`;
  return `<span class="status ${reco.status}">${esc(label)}</span>`;
}

export function subline(reco) {
  const sub = subcat(reco.category, reco.subcategory);
  const d = reco.details || {};
  const parts = [];
  if (reco.category === 'place') {
    if (d.city) parts.push(d.city);
    parts.push(sub.label);
  } else if (reco.category === 'screen') {
    if (d.year) parts.push(d.year);
    parts.push(sub.label);
    if (d.platforms?.length) parts.push(d.platforms[0]);
  } else {
    parts.push(d.episodeTitle || d.author || sub.label);
    if (d.episodeTitle || d.author) parts.push(sub.label);
  }
  return parts.join(' · ');
}

/* Action révélée en balayant vers la gauche : marquer testé, ou remettre à tester. */
export function leftAction(reco) {
  const S = STATUS[reco.category];
  return reco.status === 'todo'
    ? { label: S.done, icon: 'check', color: 'var(--ok-fill)', ink: 'var(--on-ok)' }
    : { label: S.todo, icon: 'rotate-ccw', color: 'var(--info)', ink: 'var(--on-color)' };
}

/* Ce qui situe la fiche en un mot : la ville, l'année, l'auteur ou l'épisode. */
export function where(reco) {
  const d = reco.details || {};
  return { place: d.city, screen: d.year, book: d.author, podcast: d.episodeTitle || d.author }[reco.category]
    || subcat(reco.category, reco.subcategory).label;
}

/* who : dire qui l'a conseillée (inutile sur la fiche de cette personne). */
export function recoRow(reco, { i = 0, position = null, newId = null, who = true } = {}) {
  const sub = subcat(reco.category, reco.subcategory);
  const d = reco.details || {};
  const noPos = reco.category === 'place' && d.lat == null;
  const dist = reco.category === 'place' && position && !noPos ? fmtDistance(distanceKm(position, d)) : '';
  const left = leftAction(reco);
  const label = [reco.title, sub.label, STATUS[reco.category][reco.status], noPos && 'position à ajouter'].filter(Boolean).join(', ');
  return `
    <div class="swipe card-in" data-id="${esc(reco.id)}" style="--d:${Math.min(i * 32, 320)}ms;--act-c:${left.color};--act-ink:${left.ink}">
      <div class="swipe-act left" aria-hidden="true"><span class="act-inner">${esc(left.label)}${icon(left.icon, { size: 22, stroke: 2.6 })}</span></div>
      <div class="swipe-act right" aria-hidden="true"><span class="act-inner">${icon('star', { size: 22, stroke: 2.4 })}${reco.favorite ? 'Retirer' : 'Favori'}</span></div>
      <button type="button" class="row is-${reco.status}${reco.id === newId ? ' is-new' : ''}" data-open="${esc(reco.id)}" aria-label="${esc(label)}">
        ${thumb(reco)}
        <span class="row-main">
          <span class="row-title"><span>${esc(reco.title)}</span>${reco.favorite ? icon('star', { size: 14, cls: 'fav' }) : ''}</span>
          <span class="row-sub">${esc([where(reco), who && namesText(personsOf(reco))].filter(Boolean).join(' · '))}</span>
        </span>
        <span class="row-end">
          ${noPos ? icon('map-pin', { size: 18, cls: 'nopos' }) : ''}
          ${dist ? `<span>${dist}</span>` : ''}
          ${reco.status === 'dropped' ? icon('thumbs-down', { size: 17, cls: 'out' }) : ''}
          ${reco.status === 'done' ? (reco.rating ? score(reco.rating) : icon('check', { size: 18, stroke: 2.4, cls: 'seen' })) : ''}
        </span>
      </button>
    </div>`;
}

export function posterTile(reco, { i = 0, newId = null } = {}) {
  const sub = subcat(reco.category, reco.subcategory);
  const persons = personsOf(reco);
  const src = imageOf(reco, 'w342');
  const meta = namesText(persons) || reco.details?.year || '';
  const badge = reco.status === 'done'
    ? (reco.rating
      ? `<span class="tile-rating">${icon('star', { size: 12 })}${reco.rating}</span>`
      : `<span class="tile-seen">${icon('check', { size: 14, stroke: 3 })}</span>`)
    : '';
  const label = `${reco.title}${reco.details?.year ? ' (' + reco.details.year + ')' : ''}, ${STATUS[reco.category][reco.status]}`;
  return `
    <button type="button" class="tile tile-in is-${reco.status}${reco.id === newId ? ' is-new' : ''}" data-open="${esc(reco.id)}" data-id="${esc(reco.id)}"
      style="--d:${Math.min(i * 28, 360)}ms" aria-label="${esc(label)}">
      <span class="tile-poster">
        ${src ? img(src, reco) : `<span class="ph" style="--c:${sub.color}">${icon(sub.icon, { size: 22 })}<span>${esc(reco.title)}</span></span>`}
        ${badge}
        ${reco.favorite ? `<span class="tile-fav">${icon('star', { size: 14 })}</span>` : ''}
      </span>
      <span class="tile-title">${esc(reco.title)}</span>
      <span class="tile-meta">${esc(meta)}</span>
    </button>`;
}
