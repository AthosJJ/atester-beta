/* À tester — démarrage : connexion au compte, synchronisation Firestore,
   vues, routeur, thème, clavier iOS, service worker et bandeau de mise à jour. */
import { on } from './store/events.js';
import { startSync, pendingWipe, lastSyncError } from './store/cloud.js';
import { allRecos, getReco } from './store/recommendations.js';
import { me, ensureMe } from './store/persons.js';
import { getPref } from './store/settings.js';
import { contactOf, newsCount, isWaiting, isMyAdvice, cleanPseudo, requirePseudo, pseudoDue } from './store/social.js';
import { watchAuth, logout, justCreated } from './services/account.js';
import { tmdbKey } from './services/keys.js';
import { freshenFilms } from './services/freshen.js';
import { legacySummary } from './services/legacy.js';
import { showLogin, hideLogin, askPseudo } from './views/login.js';
import {
  CONTENT_TABS, hasFilterParams, fromParams, replaceFilters, toQuery, resetFilters, catsShown
} from './store/filters.js';
import { initRouter, parseHash, go, back, replaceQuiet, TAB_ROUTES } from './router.js';
import { renderTabbar, setActiveTab, showTabbar, setFabInvite, setTabBadge } from './components/tabbar.js';
import { toast, hideToast, showUpdateBanner } from './components/toast.js';
import { openSheet, closeAllSheets, closeTopSheet, openSheets, HAS_CLOSE_WATCHER } from './components/bottom-sheet.js';
import { hooks as recoHooks } from './components/reco-actions.js';
import { chooseDirections } from './components/directions.js';
import { toggleFold } from './components/fold.js';
import { openAddContact } from './components/contacts.js';
import { icon } from './components/icons.js';
import { silentPosition } from './services/geo.js';
import { initViewport } from './services/viewport.js';
import { refreshBaseLayers } from './services/map.js';
import { loadDemo } from './services/demo.js';
import { openAdd, openEdit, addHooks } from './views/add.js';
import { personHooks } from './views/person-detail.js';
import { settingsHooks } from './views/settings.js';
import placesView from './views/places.js';
import screensView from './views/screens.js';
import podcastsView from './views/podcasts.js';
import profileView from './views/profile.js';
import personsView from './views/persons.js';
import personDetailView from './views/person-detail.js';
import recoDetailView from './views/reco-detail.js';
import settingsView from './views/settings.js';
import exchangesView, { toldText, talkUrl } from './views/exchanges.js';
import conversationView from './views/conversation.js';
import recapView from './views/recap.js';
import { CATS_OF, TAB_OF } from './config.js';
import { $, esc, plural, lsGet, lsSet, isStandalone, IS_IOS } from './utils.js';

const VIEWS = {
  lieux: placesView,
  ecrans: screensView,
  podcasts: podcastsView,
  profil: profileView,
  personnes: personsView,
  reco: recoDetailView,
  personne: personDetailView,
  echanges: exchangesView,
  echange: conversationView,
  bilan: recapView,
  reglages: settingsView
};
/* Écrans où paraissent contacts et envois. */
const SOCIAL_VIEWS = ['profil', 'personnes', 'personne', 'echanges', 'echange', 'reglages'];

let current = null;
const scrolls = new Map();

/* ════════ Thème ════════ */
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(pref = lsGet('theme') || 'auto') {
  const root = document.documentElement;
  if (pref === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', pref);
  const dark = pref === 'dark' || (pref === 'auto' && darkQuery.matches);
  root.setAttribute('data-scheme', dark ? 'dark' : 'light');
  paintBar();
  refreshBaseLayers();
}

/* La barre d'état suit la couleur de fond (un thème forcé l'emporte sur celui du
   système). Avec le look Atéceté, ce fond change d'un écran à l'autre (--bar). */
function paintBar() {
  const root = document.documentElement;
  const tint = root.dataset.look ? getComputedStyle(root).getPropertyValue('--bar').trim() : '';
  const forced = root.dataset.theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    const forLight = forced ? forced === 'light' : (m.getAttribute('media') || '').includes('light');
    m.setAttribute('content', tint || (forLight ? '#F2F2F7' : '#13110F'));
  });
}

function setTheme(pref) {
  lsSet('theme', pref === 'auto' ? null : pref);
  applyTheme(pref);
}

/* Look : le classique, ou celui de css/atecete.css. Il change sur place, sans recharger. */
function setLook(look) {
  lsSet('look', look || null);
  if (look) document.documentElement.dataset.look = look;
  else delete document.documentElement.dataset.look;
  paintBar();
  // Les largeurs changent : la bulle de l'onglet actif se remesure.
  const measure = () => window.dispatchEvent(new Event('resize'));
  measure();
  document.fonts?.ready.then(measure);
}

darkQuery.addEventListener?.('change', () => applyTheme());

/* ════════ Navigation ════════ */

/* Dernier onglet ouvert. « Mon profil » a remplacé l'onglet Personnes en 2.8. */
function lastTab() {
  const tab = lsGet('lastTab');
  return TAB_ROUTES.includes(tab) ? tab : tab === 'personnes' ? 'profil' : 'lieux';
}

function show(name, route, dir) {
  const view = VIEWS[name];
  const key = name + (route.id ? '/' + route.id : '');
  const prev = current;
  const same = prev && prev.key === key;
  if (prev && !same) {
    scrolls.set(prev.key, window.scrollY);
    if (prev.name !== name) {
      prev.view.hide?.();
      prev.view.el.hidden = true;
    }
  }
  view.el.hidden = false;
  current = { name, key, view, route };

  const isTab = TAB_ROUTES.includes(name);
  showTabbar(isTab);
  document.documentElement.classList.toggle('on-push', !isTab);
  if (isTab) {
    setActiveTab(name);
    lsSet('lastTab', name);
  }

  const wrap = view.el.querySelector('.vwrap');
  if (!same && wrap) {
    wrap.classList.remove('enter-tab', 'enter-push', 'enter-pop');
    void wrap.offsetWidth;
    wrap.classList.add(dir === 'back' ? 'enter-pop' : isTab ? 'enter-tab' : 'enter-push');
  }
  document.documentElement.classList.toggle('no-anim', same);
  view.show(route, { dir });
  paintBar();
  if (['echanges', 'echange'].includes(name)) hideToast('news'); // déjà sous les yeux

  if (same && dir === 'replace' && isTab) {
    window.scrollTo({ top: 0, behavior: 'smooth' }); // toucher l'onglet actif remonte en haut
  } else if (!same) {
    window.scrollTo(0, dir === 'back' || isTab ? (scrolls.get(key) || 0) : view.startAt?.() || 0);
  }
}

function onRoute(route, { dir }) {
  if (route.name !== 'ajout') closeAllSheets();

  if (!route.name || !(route.name in VIEWS || ['ajout', 'ajouter'].includes(route.name))) {
    go('#/' + lastTab(), { replace: true });
    return;
  }

  if (route.name === 'ajout') {
    const cat = route.params.cat;
    const tab = TAB_OF[cat] || (current && TAB_ROUTES.includes(current.name) ? current.name : lastTab());
    replaceQuiet('#/' + tab);
    onRoute(parseHash(), { dir: 'replace' });
    openAdd({ category: cat || null, personId: route.params.p || null });
    return;
  }

  // Lien partagé par un contact : #/ajouter/marc
  if (route.name === 'ajouter') {
    replaceQuiet('#/profil');
    onRoute(parseHash(), { dir: 'replace' });
    openAddContact({ pseudo: cleanPseudo(route.id) });
    return;
  }

  if (CONTENT_TABS.includes(route.name)) {
    const tab = route.name;
    if (route.query && (hasFilterParams(route.params) || 'vue' in route.params)) {
      replaceFilters(tab, fromParams(tab, route.params), { silent: true });
    }
    replaceQuiet(tabHash(tab));
  }

  show(route.name, route, dir);
}

function tabHash(tab) {
  const q = toQuery(tab);
  return `#/${tab}${q ? '?' + q : ''}`;
}

/* Catégorie proposée par le bouton + : celle de l'onglet. Dans Livres &
   podcasts, le type affiché, sinon la dernière des deux utilisée. */
function currentCategory() {
  const cats = CATS_OF[current?.name];
  if (!cats?.length) return null;
  const shown = catsShown(current.name);
  if (shown.length === 1) return shown[0];
  const last = getPref('lastCategory');
  return cats.includes(last) ? last : cats[0];
}

/* ════════ Nouveautés ════════
   Un message quand quelque chose arrive pendant que l'app est ouverte, ou
   depuis la dernière fois ; la pastille reste ensuite. */
function showNews({ type, contact, shares = [] }) {
  if (document.hidden || openSheets()) return;
  const name = contact && contactOf(contact).name;
  if (type === 'request') toast(`${name} veut t’ajouter`, { icon: 'user-plus', action: { label: 'Voir', run: () => go('#/profil') } });
  if (type === 'accepted') toast(`${name} t’a ajouté`, { icon: 'check', tone: 'ok' });
  const fresh = shares.filter((s) => current?.name !== 'echanges' && !(current?.name === 'echange' && current.route.id === s.other));
  if (!fresh.length) return;
  const s = fresh[0];
  const who = contactOf(s.other).name;
  const alone = fresh.every((x) => x.other === s.other);
  const last = s.thread[s.thread.length - 1];
  const text = fresh.length > 1 ? `${alone ? `${who} : ` : ''}${fresh.length} nouveautés`
    : isWaiting(s) ? `${who} t’envoie « ${s.item.title} »`
      : last?.rating && isMyAdvice(s) ? `${who} ${toldText(s.item)}, ${plural(last.rating, ['étoile', 'étoiles'])}` : `${who} t’a répondu`;
  toast(text, { icon: 'inbox', tag: 'news', action: { label: 'Voir', run: () => go(alone ? talkUrl(s.other) : '#/echanges') } });
}

/* ════════ Service worker et mises à jour ════════ */
let swReg = null;
let swAsked = false;
let reloadAsked = false;

function offerUpdate(worker) {
  if (!navigator.serviceWorker.controller) return; // première installation : rien à recharger
  showUpdateBanner(() => {
    reloadAsked = true;
    worker.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 2500);
  });
}

async function registerSW() {
  if (swAsked || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  swAsked = true;
  try {
    swReg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  } catch {
    return;
  }
  if (!swReg) return;
  if (swReg.waiting) offerUpdate(swReg.waiting);
  swReg.addEventListener('updatefound', () => {
    const w = swReg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') offerUpdate(w); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadAsked) location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') swReg.update().catch(() => {});
  });
}

async function checkUpdate() {
  if (!swReg) { toast('Mises à jour gérées par le navigateur ici', { icon: 'info' }); return; }
  if (!navigator.onLine) { toast('Hors ligne : réessaie plus tard', { icon: 'wifi-off' }); return; }
  toast('Recherche d’une mise à jour…', { icon: 'refresh-cw' });
  try {
    await swReg.update();
  } catch {
    toast('Impossible de vérifier pour l’instant', { icon: 'cloud-off' });
    return;
  }
  if (swReg.waiting) offerUpdate(swReg.waiting);
  else if (swReg.installing) toast('Nouvelle version en cours de téléchargement…', { icon: 'download' });
  else toast('Tu as déjà la dernière version', { icon: 'check', tone: 'ok' });
}

/* ════════ Installation (proposée une seule fois) ════════
   Chrome, Edge et Samsung Internet fournissent leur propre fenêtre
   d'installation : l'app la garde pour l'ouvrir depuis son bouton. Ailleurs
   (Safari surtout), les étapes à suivre dans le navigateur. */
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  offerInstall();
});
window.addEventListener('appinstalled', () => { installPrompt = null; });

const step = (ico, style, text) => `<div class="step"><span class="bubble" style="${style}">${icon(ico, { size: 20 })}</span><span>${text}</span></div>`;

function installSteps() {
  const last = step('check', '--c:#2E8B57', 'Ouvre <b>À tester</b> depuis son icône');
  const accent = '--c:var(--accent-strong);--ci:var(--on-accent)';
  if (IS_IOS) {
    return step('share', '--c:#3A7BD5', 'Touche <b>Partager</b> dans la barre de Safari')
      + step('square-plus', accent, 'Choisis <b>Sur l’écran d’accueil</b>') + last;
  }
  return step('ellipsis-vertical', '--c:#3A7BD5', 'Ouvre le menu du navigateur')
    + step('square-plus', accent, 'Choisis <b>Ajouter à l’écran d’accueil</b>, puis <b>Installer</b>') + last;
}

function openInstall() {
  const s = openSheet({
    title: 'Installer À tester',
    body: `
      <div class="app-mark">${icon('check', { size: 40, stroke: 3 })}</div>
      <p class="hint" style="text-align:center;margin-bottom:14px">Ajoute l’app à ton écran d’accueil : elle s’ouvrira en plein écran, même hors ligne.</p>
      ${installPrompt ? '' : `<div class="steps">${installSteps()}</div>`}`,
    foot: installPrompt
      ? `<button type="button" class="btn btn-primary block" data-install>${icon('download', { size: 20 })}Installer</button>`
      : '<button type="button" class="btn btn-primary block" data-close>J’ai compris</button>'
  });
  s.foot.querySelector('[data-install]')?.addEventListener('click', async () => {
    const p = installPrompt;
    installPrompt = null; // la fenêtre du navigateur ne s'ouvre qu'une fois
    s.close('ok');
    try { await p.prompt(); } catch { openInstall(); }
  });
}

/* Une fois l'app affichée : sur iPhone, ou dès que le navigateur le permet. */
let ready = false;
function offerInstall() {
  if (!ready || isStandalone() || lsGet('installShown') || !(IS_IOS || installPrompt)) return;
  setTimeout(() => {
    if (openSheets() || lsGet('installShown')) return;
    lsSet('installShown', true);
    openInstall();
  }, 1800);
}

/* ════════ Démarrage ════════ */

function fatal(err) {
  console.error(err);
  const splash = $('#splash');
  if (!splash) return;
  splash.classList.remove('gone');
  splash.innerHTML = `<div style="max-width:320px;text-align:center;padding:24px">
    <h2 style="font:700 22px/1.2 var(--font-title);margin-bottom:10px">Démarrage impossible</h2>
    <p class="muted">L’app n’a pas pu ouvrir tes données (${esc(String(err && err.message || err))}). Ferme-la puis rouvre-la ; en navigation privée, ouvre-la dans un onglet normal.</p></div>`;
}

/* L'écran de démarrage reste dans la page : il revient le temps de charger
   les données juste après la connexion. */
function hideSplash() { $('#splash')?.classList.add('gone'); }
function showSplash() { $('#splash')?.classList.remove('gone'); }

/* Déconnexion (bouton des réglages, ou session expirée) : tout ce que
   l'appareil garde du compte est effacé, puis l'app repart de zéro. */
async function endSession() {
  await logout();
  location.reload();
}

function wire() {
  recoHooks.edit = (id) => openEdit(id);
  recoHooks.open = (id) => go(`#/reco/${encodeURIComponent(id)}`);
  recoHooks.afterDelete = (id) => {
    if (current?.name === 'reco' && current.route.id === id) back('#/' + lastTab());
  };
  addHooks.saved = (r, { open = false } = {}) => {
    if (open) { go(`#/reco/${encodeURIComponent(r.id)}`); return; }
    if (current?.name === 'personne') return; // on reste sur la fiche de la personne
    const tab = TAB_OF[r.category];
    VIEWS[tab].highlight?.(r.id);
    if (current?.name === tab) {
      document.documentElement.classList.add('no-anim');
      current.view.refresh?.({ source: 'data' });
    } else {
      go('#/' + tab, { replace: Boolean(current && TAB_ROUTES.includes(current.name)) });
    }
  };
  personHooks.add = ({ personId }) => openAdd({ personId });
  settingsHooks.setTheme = setTheme;
  settingsHooks.getTheme = () => lsGet('theme') || 'auto';
  settingsHooks.setLook = setLook;
  settingsHooks.getLook = () => lsGet('look');
  settingsHooks.checkUpdate = checkUpdate;
  settingsHooks.openInstall = openInstall;
  settingsHooks.logout = endSession;

  on('change', (evt) => {
    document.documentElement.classList.add('no-anim');
    current?.view.refresh?.({ source: 'data', ...evt });
    setFabInvite(allRecos().length === 0);
  });
  on('filters', ({ tab }) => {
    if (current?.name !== tab) return;
    const typing = document.activeElement?.type === 'search';
    document.documentElement.classList.toggle('no-anim', typing);
    current.view.refresh?.({ source: 'filters' });
    paintBar();
    replaceQuiet(tabHash(tab));
  });
  on('meta', (key) => {
    if (['subcategories', 'tmdb', 'googlebooks', 'demo', 'prefs'].includes(key)) {
      document.documentElement.classList.add('no-anim');
      current?.view.refresh?.({ source: 'meta' });
    }
  });
  on('social', () => {
    setTabBadge('profil', newsCount());
    if (!SOCIAL_VIEWS.includes(current?.name)) return;
    document.documentElement.classList.add('no-anim');
    current.view.refresh?.({ source: 'social' });
  });
  on('news', showNews);
  on('sync-error', ({ code, message }) => {
    toast(message, { icon: 'cloud-off', duration: 6000 });
    if (code === 'unauthenticated') endSession();
  });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open], [data-act="add"], [data-act="demo"], [data-act="reset"], [data-act="directions"], [data-act="fold"]');
    if (!t) return;
    if (t.dataset.open) { go(`#/reco/${encodeURIComponent(t.dataset.open)}`); return; }
    switch (t.dataset.act) {
      case 'directions': {
        const r = getReco(t.dataset.id);
        if (r) chooseDirections(r);
        break;
      }
      case 'add': openAdd({ category: t.dataset.cat || currentCategory() }); break;
      case 'demo':
        loadDemo().then((n) => toast(`${n} exemples chargés`, { icon: 'sparkles' }));
        break;
      case 'fold': toggleFold(t); break;
      case 'reset':
        if (current && CONTENT_TABS.includes(current.name)) resetFilters(current.name);
        break;
      default: break;
    }
  });

  // Image introuvable : vignette colorée avec le titre ; initiales pour un avatar.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.parentElement?.classList.contains('avatar')) { img.parentElement.classList.remove('has-photo'); img.remove(); return; }
    if (!img.dataset.phColor) return;
    const ph = document.createElement('span');
    ph.className = 'ph';
    ph.style.setProperty('--c', img.dataset.phColor);
    ph.textContent = img.dataset.phTitle || '';
    img.replaceWith(ph);
  }, true);

  // Avec CloseWatcher, chaque panneau écoute déjà Échap et le retour Android.
  if (!HAS_CLOSE_WATCHER) {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openSheets()) closeTopSheet('escape');
    });
  }

  // Pas de zoom accidentel de la page (le pincement de la carte reste actif).
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

  window.addEventListener('online', () => document.documentElement.classList.remove('offline'));
  window.addEventListener('offline', () => document.documentElement.classList.add('offline'));
}

/* Données de l'ancienne version encore sur l'appareil : on le signale une
   fois par lancement, l'import se fait depuis les réglages. */
async function offerLegacyImport() {
  const sum = await legacySummary();
  if (!sum || lsGet('legacy-imported')) return;
  setTimeout(() => {
    if (openSheets() || current?.name === 'reglages') return;
    const n = sum.recos;
    toast(n ? `${n} recommandation${n > 1 ? 's' : ''} de l’ancienne version ${n > 1 ? 'sont' : 'est'} sur cet appareil.` : 'Des données de l’ancienne version sont sur cet appareil.', {
      icon: 'cloud-upload', duration: 8000, action: { label: 'Importer', run: () => go('#/reglages') }
    });
  }, 1200);
}

/* Connecté : les données du compte arrivent (cache local d'abord, serveur
   ensuite), puis les vues se montent. */
async function startApp(user) {
  await startSync(user.uid);
  if (justCreated()) requirePseudo();
  if (!me()) await ensureMe();
  if (pseudoDue() && navigator.onLine) {
    hideSplash();
    await askPseudo(endSession);
  }

  for (const [name, view] of Object.entries(VIEWS)) {
    view.el = document.getElementById('view-' + name);
    view.mount(view.el);
  }
  renderTabbar($('#tabbar'), { onAdd: () => openAdd({ category: currentCategory() }) });
  wire();
  initRouter(onRoute);
  setFabInvite(allRecos().length === 0);
  setTabBadge('profil', newsCount());
  hideSplash();
  // Refus du serveur pendant le chargement (règles non publiées, quota) : on le dit.
  const err = lastSyncError();
  if (err) toast(err.message, { icon: 'cloud-off', duration: 6000 });

  registerSW();
  tmdbKey.load();
  setTimeout(freshenFilms, 6000);
  silentPosition();
  offerLegacyImport();

  ready = true;
  offerInstall();
}

let started = false;

async function boot() {
  applyTheme();
  initViewport();
  await pendingWipe();
  watchAuth((user) => {
    if (user) {
      if (started) return;
      started = true;
      showSplash();
      hideLogin();
      startApp(user).catch(fatal);
    } else if (started) {
      endSession(); // session fermée ailleurs ou expirée
    } else {
      hideSplash();
      showLogin();
      registerSW();
    }
  });
}

boot();
