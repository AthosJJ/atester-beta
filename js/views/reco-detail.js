/* Fiche détail : visuel (affiche, pochette ou mini-carte), titre et faits en une
   ligne, qui l'a recommandé avec ses mots, infos propres à la catégorie, mon avis,
   et l'action principale « Marquer comme testé » dans la zone du pouce. */
import { icon } from '../components/icons.js';
import { avatar } from '../components/person-avatar.js';
import { subBubble, statusBadge, imageOf, isPortrait, img, placeholder } from '../components/reco-card.js';
import { starInput, bindStarInput } from '../components/rating.js';
import { actionSheet } from '../components/bottom-sheet.js';
import { toast } from '../components/toast.js';
import { openDoneSheet, markTodo, markDropped, toggleFav, deleteWithUndo } from '../components/reco-actions.js';
import { openSend } from '../components/send.js';
import { getReco, updateReco } from '../store/recommendations.js';
import { personsOf } from '../store/persons.js';
import { subcat } from '../store/settings.js';
import { loadLeaflet, attachBaseLayer, pinIcon, placeUrl } from '../services/map.js';
import { directionsButton } from '../components/directions.js';
import { watchPage } from '../services/tmdb.js';
import { tmdbKey } from '../services/keys.js';
import { bookPage } from '../services/books.js';
import { refreshFilm, freshen } from '../services/freshen.js';
import { errorMessage } from '../services/http.js';
import { openEdit } from './add.js';
import { STATUS, CATEGORIES, MAP_MAX_ZOOM } from '../config.js';
import { esc, cssUrl, relDate, safeUrl, hostOf, copyText, plural, IS_IOS } from '../utils.js';
import { back } from '../router.js';

let section, navbar, heroEl, bodyEl, bar;
let recoId = null;
let heroSig = '';
let miniMap = null;
let synopsisOpen = false;

const hasExternal = (r) => Boolean(
  (r.category === 'place' && r.details.osmId) || (r.category === 'screen' && r.details.tmdbId) || (r.category === 'book' && r.details.googleId) || (r.category === 'podcast' && r.details.itunesId)
);

function destroyMiniMap() {
  if (miniMap) { miniMap.remove(); miniMap = null; }
}

function heroHtml(r, sub) {
  const d = r.details;
  if (r.category === 'place') {
    if (d.lat != null) return '<div class="hero-map"><div class="map" aria-label="Mini-carte"></div></div>';
    return `<div class="hero">
      <div class="hero-back"><div class="hero-bg tint" style="background:linear-gradient(160deg, color-mix(in srgb, ${sub.color} 30%, var(--bg)), var(--bg))"></div></div>
      <div class="hero-visual">${subBubble(sub, 104, 46).replace('class="bubble"', 'class="bubble hero-bubble"')}</div>
    </div>`;
  }
  const src = imageOf(r, 'w500');
  const bg = src
    ? `<div class="hero-bg" style="background-image:${esc(cssUrl(src))}"></div>`
    : `<div class="hero-bg tint" style="background:linear-gradient(160deg, color-mix(in srgb, ${sub.color} 34%, var(--bg)), var(--bg))"></div>`;
  const visual = isPortrait(r.category)
    ? `<div class="hero-poster">${src ? img(src, r) : placeholder(r, { withIcon: true, iconSize: 30 })}</div>`
    : `<div class="hero-poster hero-art">${src ? img(src, r) : placeholder(r, { withIcon: true, iconSize: 34 })}</div>`;
  return `<div class="hero"><div class="hero-back">${bg}</div><div class="hero-visual">${visual}</div></div>`;
}

async function initMiniMap(r) {
  const el = heroEl.querySelector('.hero-map .map');
  if (!el) return;
  try {
    const L = await loadLeaflet();
    if (!el.isConnected || recoId !== r.id) return;
    destroyMiniMap();
    miniMap = L.map(el, {
      maxZoom: MAP_MAX_ZOOM, zoomControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false,
      boxZoom: false, keyboard: false, tap: false, fadeAnimation: false
    });
    miniMap.attributionControl.setPrefix(false);
    attachBaseLayer(L, miniMap);
    miniMap.setView([r.details.lat, r.details.lng], 15, { animate: false });
    L.marker([r.details.lat, r.details.lng], {
      icon: pinIcon(L, subcat('place', r.subcategory), { status: 'todo', favorite: r.favorite }), interactive: false, keyboard: false
    }).addTo(miniMap);
  } catch {
    el.innerHTML = '<p class="hint" style="padding:calc(var(--sat) + 80px) 20px 0;text-align:center">Carte indisponible hors ligne.</p>';
  }
}

/* Liens d'un lieu : le site trouvé dans OpenStreetMap va à côté de l'itinéraire et
   le lien saisi garde sa ligne. S'ils mènent au même site, ou s'il n'y a que le
   lien saisi, un seul bouton suffit. */
function placeLinks(r) {
  const own = safeUrl(r.link), site = r.details.website;
  return own && site && hostOf(own) !== hostOf(site) ? { site, own } : { site: own || site, own: '' };
}

const linkButton = (url, ico, label, cls = ' block') => `
  <a class="btn btn-ghost sm${cls}" href="${esc(url)}" target="_blank" rel="noopener">${icon(ico, { size: 17 })}<span class="ellipsis">${esc(label)}</span></a>`;

function siteLink(r) {
  const url = placeLinks(r).site;
  const search = 'https://www.google.com/search?q=' + encodeURIComponent([r.title, r.details.city].filter(Boolean).join(' '));
  return linkButton(url || search, url ? 'globe' : 'search', url ? hostOf(url) : 'Site web', '');
}

/* Plateforme : le film lui-même quand son adresse est connue, sinon la page
   « Où regarder » de TMDB, qui y mène. */
function platformLink(d, name) {
  const url = d.links[name] || (d.tmdbId ? watchPage(d) : '');
  const text = esc(name) + (d.free?.includes(name) ? '<span class="free">gratuit</span>' : '');
  if (!url) return `<span class="tag platform">${text}</span>`;
  return `<a class="tag platform" href="${esc(url)}" target="_blank" rel="noopener">${text}${icon('external-link', { size: 14 })}</a>`;
}

/* Sous le titre : « Lyon · Café », « 2021 · Film » puis les genres, « Albert Camus ·
   1942 · 191 pages » puis le genre. « Autre » ne s'écrit que s'il n'y a rien d'autre. */
function factLines(r, sub) {
  const d = r.details;
  const kind = sub.key === 'other' ? '' : sub.label;
  const lines = {
    place: [[d.city, kind]],
    screen: [[d.year, kind, d.seasons && plural(d.seasons, ['saison', 'saisons'])], [(d.genres || []).join(', ')]],
    book: [[d.author, d.year, d.pages && `${d.pages} pages`], [kind]],
    podcast: [[d.showName !== r.title && d.showName, d.author, kind]]
  }[r.category].map((parts) => parts.filter(Boolean).join(' · ')).filter(Boolean);
  return lines.length ? lines : [sub.label];
}

const block = (title, html) => `<section class="dblock">${title ? `<h2 class="block-title">${title}</h2>` : ''}${html}</section>`;

function infoBlocks(r) {
  const d = r.details;
  if (r.category === 'place') {
    const address = [d.address, d.city].filter(Boolean).join(', ');
    return block('Adresse', `
      <div class="addr-line"><span class="grow">${esc(address || 'Pas encore d’adresse')}</span>
        ${address ? `<button type="button" class="rbtn bare" data-act="copy-address" aria-label="Copier l’adresse">${icon('copy', { size: 19 })}</button>` : ''}</div>
      <div class="addr-actions">${directionsButton(r, { cls: 'btn btn-ghost sm', size: 17 })}${siteLink(r)}</div>
      ${d.lat == null ? `<button type="button" class="btn btn-ghost sm block" data-act="edit-position">${icon('map-pin', { size: 17 })}Ajouter la position</button>` : ''}`);
  }
  if (r.category === 'screen') {
    return block('Où le voir', `
      ${d.platforms?.length
        ? `<div class="tags">${d.platforms.map((p) => platformLink(d, p)).join('')}</div>`
        : `<p class="muted">${d.tmdbId ? 'Ni sur abonnement ni gratuit en France pour l’instant.' : 'Plateformes inconnues.'}</p>`}
      ${d.tmdbId ? '<p class="credit">Plateformes : JustWatch · Données : TMDB</p>' : ''}`)
      + (d.overview ? block('Synopsis', `
        <p class="synopsis${synopsisOpen ? '' : ' clamp'}">${esc(d.overview)}</p>
        <button type="button" class="text-btn" data-act="more-synopsis" hidden>Lire la suite</button>`) : '');
  }
  if (r.category === 'book') {
    return d.googleId ? block('', `${linkButton(bookPage(d.googleId), 'external-link', 'Voir sur Google Books')}
      <p class="credit"><img class="google" src="./icons/powered-by-google.png" width="62" height="30" alt="powered by Google"></p>`) : '';
  }
  return (d.episodeTitle ? block('Épisode conseillé', `<p>${esc(d.episodeTitle)}</p>`) : '')
    + (d.appleUrl ? block('', linkButton(safeUrl(d.appleUrl), 'podcast', 'Ouvrir dans Podcasts')) : '');
}

function render() {
  const r = getReco(recoId);
  if (!r) {
    destroyMiniMap();
    heroSig = '';
    heroEl.innerHTML = '';
    bodyEl.innerHTML = `<div class="empty" style="padding-top:calc(var(--sat) + 90px)"><h3>Recommandation introuvable</h3><p>Elle a peut-être été supprimée.</p></div>`;
    bar.hidden = true;
    return;
  }
  const sub = subcat(r.category, r.subcategory);
  const S = STATUS[r.category];
  const persons = personsOf(r);
  // Le visuel n'est refait que s'il change : l'étoile ne compte que pour l'épingle d'un lieu.
  const sig = [r.id, r.category, r.details.lat, r.details.lng, r.details.posterPath, r.details.coverUrl, r.details.artworkUrl, r.subcategory, r.category === 'place' && r.favorite].join('|');
  if (sig !== heroSig) {
    heroSig = sig;
    destroyMiniMap();
    heroEl.innerHTML = heroHtml(r, sub);
    if (r.category === 'place' && r.details.lat != null) initMiniMap(r);
  }
  navbar.querySelector('.navbar-title').textContent = r.title;
  const link = r.category === 'place' ? placeLinks(r).own : safeUrl(r.link);

  bodyEl.innerHTML = `
    <h1 class="dtitle">${esc(r.title)}</h1>
    ${factLines(r, sub).map((line) => `<p class="dline">${esc(line)}</p>`).join('')}
    ${r.status === 'todo' ? '' : `<div class="dmeta">${statusBadge(r)}</div>`}

    ${block(`Recommandé par<span class="when">${esc(relDate(r.recommendedAt))}</span>`, `
      <div class="who-line">${persons.map((p) => `<a class="person-link" href="#/personne/${encodeURIComponent(p.id)}">${avatar(p, 32)}${esc(p.name)}</a>`).join('') || '<span class="muted">Personne</span>'}</div>
      ${r.theirNote ? `<p class="quote">${esc(r.theirNote)}</p>` : ''}`)}

    ${infoBlocks(r)}

    ${link ? block('', linkButton(link, 'link', hostOf(link))) : ''}

    ${r.status === 'done' ? block('Mon avis<button type="button" class="text-btn" data-act="edit-review">Modifier</button>', `
      ${starInput(r.rating || 0, { small: true, label: 'Ma note' })}
      ${r.myReview ? `<p class="review">${esc(r.myReview)}</p>` : ''}
      ${r.doneAt ? `<p class="when">${esc(S.done)} ${esc(relDate(r.doneAt))}</p>` : ''}`) : ''}

    ${!hasExternal(r) ? block('', `<button type="button" class="btn btn-ghost sm block" data-act="complete">${icon('wand-sparkles', { size: 17 })}Compléter les infos</button>`) : ''}

    <p class="credit added">Ajouté ${esc(relDate(r.createdAt))}${r.updatedAt !== r.createdAt ? ` · modifié ${esc(relDate(r.updatedAt))}` : ''}</p>`;

  // « Lire la suite » seulement si le texte est vraiment coupé à cette largeur.
  const syn = bodyEl.querySelector('.synopsis.clamp');
  if (syn) bodyEl.querySelector('[data-act="more-synopsis"]').hidden = syn.scrollHeight <= syn.clientHeight + 1;

  const starsEl = bodyEl.querySelector('.stars');
  if (starsEl) bindStarInput(starsEl, { value: r.rating || 0, onChange: (v) => updateReco(r.id, { rating: v || null }) });

  bar.hidden = false;
  bar.innerHTML = `
    <button type="button" class="rbtn lg fav-btn" data-act="fav" aria-pressed="${r.favorite}" aria-label="${r.favorite ? 'Retirer des favoris' : 'Épingler en favori'}">${icon('star', { size: 22 })}</button>
    ${r.status === 'todo'
      ? `<button type="button" class="btn btn-primary" data-act="done">${icon('check', { size: 20, stroke: 2.8 })}${esc(S.mark)}</button>`
      : `<button type="button" class="btn btn-secondary" data-act="todo">${icon('rotate-ccw', { size: 19 })}${esc(S.back)}</button>`}`;
}

async function refreshPlatforms(r) {
  try {
    if (!(await tmdbKey.ensure())) { toast(tmdbKey.message(), { icon: 'info' }); return; }
    const { platforms } = (await refreshFilm(r)).details;
    toast(platforms.length ? `Disponible sur ${platforms.join(', ')}` : 'Ni sur abonnement ni gratuit en France pour l’instant', { icon: 'tv' });
  } catch (err) {
    toast(errorMessage(err), { icon: 'wifi-off' });
  }
}

async function share(r) {
  const d = r.details;
  const persons = personsOf(r).map((p) => p.name);
  const lines = [r.title];
  if (r.category === 'place' && (d.address || d.city)) lines.push([d.address, d.city].filter(Boolean).join(', '));
  if (r.category === 'screen' && d.year) lines.push(`${subcat('screen', r.subcategory).label} · ${d.year}`);
  if (r.category === 'book') lines.push(['Livre', d.author, d.year].filter(Boolean).join(' · '));
  if (r.category === 'podcast' && d.author) lines.push(`Podcast · ${d.author}`);
  if (r.theirNote) lines.push(`« ${r.theirNote} »`);
  if (persons.length) lines.push(`Conseillé par ${persons.join(', ')}`);
  const url = r.link ? safeUrl(r.link)
    : r.category === 'place' ? placeUrl(r)
    : r.category === 'book' && d.googleId ? bookPage(d.googleId)
    : r.category === 'podcast' ? d.appleUrl : '';
  const text = lines.join('\n');
  try {
    if (navigator.share) { await navigator.share({ title: r.title, text, ...(url ? { url } : {}) }); return; }
  } catch (err) {
    if (err.name === 'AbortError') return;
  }
  const ok = await copyText(text + (url ? '\n' + url : ''));
  toast(ok ? 'Copié dans le presse-papiers' : 'Partage indisponible', { icon: 'copy' });
}

async function more(r) {
  const S = STATUS[r.category];
  const actions = [];
  if (r.status !== 'todo') actions.push({ label: S.back, value: 'todo', icon: 'rotate-ccw' });
  if (r.status !== 'dropped') actions.push({ label: 'Pas pour moi', value: 'dropped', icon: 'thumbs-down' });
  if (!hasExternal(r)) actions.push({ label: 'Compléter les infos', value: 'complete', icon: 'wand-sparkles' });
  if (r.category === 'screen' && r.details.tmdbId) actions.push({ label: 'Actualiser les plateformes', value: 'platforms', icon: 'refresh-cw' });
  actions.push({ label: 'Envoyer à…', value: 'send', icon: 'send' });
  actions.push({ label: IS_IOS ? 'Partager' : 'Partager ou copier', value: 'share', icon: 'share' });
  actions.push({ label: 'Modifier', value: 'edit', icon: 'pencil' });
  actions.push({ label: 'Supprimer', value: 'delete', icon: 'trash-2', danger: true });
  const v = await actionSheet({ title: r.title, message: CATEGORIES[r.category].one, actions });
  if (v === 'todo') markTodo(r.id);
  else if (v === 'dropped') markDropped(r.id);
  else if (v === 'complete') openEdit(r.id, { research: true });
  else if (v === 'platforms') refreshPlatforms(r);
  else if (v === 'send') openSend(r.id);
  else if (v === 'share') share(r);
  else if (v === 'edit') openEdit(r.id);
  else if (v === 'delete') deleteWithUndo(r.id);
}

function onScroll() {
  if (section.hidden) return;
  navbar.classList.toggle('solid', window.scrollY > 180);
}

export default {
  name: 'reco',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <span class="navbar-title"></span>
        <div class="group">
          <button type="button" class="rbtn glass" data-act="send" aria-label="Envoyer à…">${icon('send', { size: 19 })}</button>
          <button type="button" class="rbtn glass" data-act="edit" aria-label="Modifier">${icon('pencil', { size: 19 })}</button>
          <button type="button" class="rbtn glass" data-act="more" aria-label="Plus d’actions">${icon('ellipsis', { size: 22 })}</button>
        </div>
      </nav>
      <div class="vwrap"><div class="d-hero"></div><div class="d-body"></div></div>
      <div class="action-bar" hidden></div>`;
    navbar = section.querySelector('.navbar');
    heroEl = section.querySelector('.d-hero');
    bodyEl = section.querySelector('.d-body');
    bar = section.querySelector('.action-bar');
    section.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const r = getReco(recoId);
      if (b.dataset.act === 'back') { back('#/lieux'); return; }
      if (!r) return;
      switch (b.dataset.act) {
        case 'send': openSend(r.id); break;
        case 'edit': openEdit(r.id); break;
        case 'more': more(r); break;
        case 'fav': toggleFav(r.id); break;
        case 'done': openDoneSheet(r.id); break;
        case 'todo': markTodo(r.id); break;
        case 'edit-review': openDoneSheet(r.id); break;
        case 'complete': openEdit(r.id, { research: true }); break;
        case 'edit-position': openEdit(r.id, { focus: 'position' }); break;
        case 'more-synopsis': synopsisOpen = true; render(); break;
        case 'copy-address': {
          const ok = await copyText([r.details.address, r.details.city].filter(Boolean).join(', '));
          toast(ok ? 'Adresse copiée' : 'Copie impossible', { icon: 'copy' });
          break;
        }
        default: break;
      }
    });
    window.addEventListener('scroll', onScroll, { passive: true });
  },
  show(route) {
    if (route.id !== recoId) { synopsisOpen = false; heroSig = ''; }
    recoId = route.id;
    render();
    onScroll();
    freshen(getReco(recoId));
  },
  hide() {
    destroyMiniMap();
    heroSig = '';
  },
  refresh() { render(); },
  currentId: () => recoId
};
