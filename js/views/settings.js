/* Réglages : compte (adresse, pseudo, lien à partager, comptes bloqués), données
   de l'ancienne version, affichage (thème, carte, itinéraire, sous-catégories),
   sauvegarde JSON, application (installation, mise à jour, exemples, à propos),
   puis déconnexion et effacement (double confirmation). Une ligne de texte par
   réglage, sans icône ni explication ; un choix s'ouvre dans un panneau. */
import { icon } from '../components/icons.js';
import { subBubble } from '../components/reco-card.js';
import { openSheet, actionSheet, confirmSheet } from '../components/bottom-sheet.js';
import { toast } from '../components/toast.js';
import { choosePseudo, shareInvite, openBlocked } from '../components/contacts.js';
import {
  getPref, setPref, subcats, subcat, addSubcat, updateSubcat, removeSubcat, reorderSubcats
} from '../store/settings.js';
import { allRecos, reassignSubcat } from '../store/recommendations.js';
import { getFilters, setFilters } from '../store/filters.js';
import { on } from '../store/events.js';
import { flushed } from '../store/cloud.js';
import { myPseudo, blocked } from '../store/social.js';
import {
  exportBackup, parseBackup, importMerge, importLocal, wipeAll, ImportError
} from '../services/backup.js';
import { currentUser } from '../services/account.js';
import { legacySummary, deleteLegacy } from '../services/legacy.js';
import { loadDemo, removeDemo, hasDemo } from '../services/demo.js';
import { APP_VERSION, IS_BETA, CATEGORIES, CATEGORY_KEYS, TAB_OF, SUBCAT_COLORS, PICKER_ICONS, MAP_STYLES, NAV_APPS } from '../config.js';
import { esc, inkOn, longDate, clamp, haptic, isStandalone, lsGet, lsSet, plural } from '../utils.js';
import { back } from '../router.js';

export const settingsHooks = { setTheme: null, getTheme: () => 'auto', setLook: null, getLook: () => null, checkUpdate: null, openInstall: null, logout: null };

let section, navbar, wrap;
let subCat = 'place'; // catégorie affichée dans le panneau des sous-catégories
let legacy = null;   // données de l'ancienne version sur cet appareil ({ recos, persons } ou null)
let busy = null;     // action en cours (import, déconnexion)

const THEMES = [{ key: 'auto', label: 'Auto' }, { key: 'light', label: 'Clair' }, { key: 'dark', label: 'Sombre' }];
const MAPS = ['liberty', 'positron'].map((key) => ({ key, label: MAP_STYLES[key].label }));
const NAVS = [{ key: 'ask', label: 'Demander' }, ...NAV_APPS];
const labelOf = (choices, key) => (choices.find((c) => c.key === key) || choices[0]).label;
const mapStyle = () => getPref('mapStyle', 'liberty');
const navApp = () => getPref('navApp', 'ask');

/* wait : ce que dit la roue tant que l'action est en cours. */
function row({ act, title, sub = '', val = '', danger = false, chevron = false, wait = '' }) {
  const tag = act ? 'button' : 'div';
  return `<${tag} class="srow${danger ? ' danger' : ''}"${act ? ` type="button" data-act="${act}"` : ''}>
    <span class="grow">${esc(title)}${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>
    ${val ? `<span class="val">${esc(val)}</span>` : ''}
    ${wait ? `<span class="spin" role="img" aria-label="${wait}"></span>` : ''}
    ${chevron ? `<span class="chev">${icon('chevron-right', { size: 17 })}</span>` : ''}
  </${tag}>`;
}

/* Réglage oui ou non : toute la ligne bascule l'interrupteur. */
const switchRow = ({ act, title, on }) => `
  <button type="button" class="srow" data-act="${act}" role="switch" aria-checked="${on}">
    <span class="grow">${esc(title)}</span><span class="switch" aria-hidden="true" aria-checked="${on}"></span>
  </button>`;

const group = (title, rows) => `
  <section class="sgroup">${title ? `<h2 class="sgroup-title">${title}</h2>` : ''}${rows.filter(Boolean).join('')}</section>`;

function legacyGroup() {
  const what = [legacy.recos && plural(legacy.recos, ['recommandation', 'recommandations']), legacy.persons && plural(legacy.persons, ['personne', 'personnes'])]
    .filter(Boolean).join(' et ');
  const imported = lsGet('legacy-imported');
  return group('Ancienne version sur cet appareil', [
    row({ act: 'import-local', title: 'Importer mes données locales', sub: what + (imported ? ` · importées le ${longDate(imported)}` : ''), wait: busy === 'import-local' ? 'Import en cours' : '' }),
    imported && row({ act: 'clear-local', title: 'Vider l’ancien stockage' })
  ]);
}

function render() {
  const pseudo = myPseudo();
  const nBlocked = blocked().length;
  wrap.innerHTML = '<h1 class="settings-title">Réglages</h1>'
    + group('Compte', [
      row({ title: currentUser()?.email || 'Compte' }),
      row({ act: 'pseudo', title: 'Pseudo', val: pseudo || 'Choisir', chevron: true }),
      pseudo && row({ act: 'invite', title: 'Partager mon lien' }),
      nBlocked && row({ act: 'blocked', title: 'Comptes bloqués', val: String(nBlocked), chevron: true })
    ])
    + (legacy ? legacyGroup() : '')
    + group('Affichage', [
      row({ act: 'theme', title: 'Thème', val: labelOf(THEMES, settingsHooks.getTheme()), chevron: true }),
      switchRow({ act: 'look', title: 'Nouveau design', on: Boolean(settingsHooks.getLook()) }),
      row({ act: 'map', title: 'Carte', val: labelOf(MAPS, mapStyle()), chevron: true }),
      row({ act: 'nav', title: 'Itinéraire', val: labelOf(NAVS, navApp()), chevron: true }),
      row({ act: 'subcats', title: 'Sous-catégories', chevron: true })
    ])
    + group('Sauvegarde', [
      row({ act: 'export', title: 'Exporter' }),
      row({ act: 'import', title: 'Importer', wait: busy === 'import' ? 'Import en cours' : '' })
    ])
    + group('Application', [
      !isStandalone() && row({ act: 'install', title: 'Installer sur l’écran d’accueil', chevron: true }),
      row({ act: 'update', title: 'Mise à jour', val: `${APP_VERSION}${IS_BETA ? ' bêta' : ''}` }),
      hasDemo() ? row({ act: 'demo-off', title: 'Retirer les exemples' }) : row({ act: 'demo-on', title: 'Charger des exemples' }),
      row({ act: 'about', title: 'À propos', chevron: true })
    ])
    + group('', [
      row({ act: 'logout', title: 'Se déconnecter', wait: busy === 'logout' ? 'Déconnexion' : '' }),
      row({ act: 'wipe', title: 'Tout effacer', danger: true })
    ])
    + '<input type="file" accept="application/json,.json" data-r="file" hidden>';
}

/* Réglage à choix : la valeur choisie, si elle change. */
async function pick(title, choices, current, apply) {
  const v = await actionSheet({ title, actions: choices.map((c) => ({ label: c.label, value: c.key, checked: c.key === current })) });
  if (v && v !== current) apply(v);
}

/* Mentions obligatoires : cartes, TMDB (logo et phrase imposés), livres, podcasts. */
function openAbout() {
  openSheet({
    title: 'À propos',
    body: `<div class="about">
      <p>Carte : <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>, <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a>, Photon.</p>
      <p><a href="https://www.themoviedb.org" target="_blank" rel="noopener"><img src="./icons/tmdb.svg" width="56" height="24" alt="TMDB"></a></p>
      <p>Films et séries&nbsp;: TMDB, JustWatch, Wikidata. Cette application utilise TMDB et ses API mais n’est ni soutenue, ni certifiée, ni approuvée par TMDB.</p>
      <p>Livres&nbsp;: Google Books. Podcasts&nbsp;: Apple. Icônes&nbsp;: Lucide.</p></div>`
  });
}

/* ——— Sous-catégories ——— */

function openSubcats() {
  const s = openSheet({
    title: 'Sous-catégories',
    tall: true,
    body: `
      <div class="slide chip-row" role="group" aria-label="Catégorie">
        ${CATEGORY_KEYS.map((c) => `<button type="button" class="chip" data-subcat="${c}">${esc(CATEGORIES[c].label)}</button>`).join('')}</div>
      <div data-r="list"></div>`,
    foot: `<button type="button" class="btn btn-ghost block" data-act="add-sub">${icon('plus', { size: 18, stroke: 2.4 })}Ajouter une sous-catégorie</button>`,
    onClose: () => off()
  });
  const list = s.body.querySelector('[data-r="list"]');
  const paint = () => {
    s.body.querySelectorAll('[data-subcat]').forEach((b) => {
      const on = b.dataset.subcat === subCat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    list.innerHTML = subcats(subCat).map((x) => `
      <div class="srow" data-key="${esc(x.key)}">
        <button type="button" class="srow-main" data-act="edit-sub">${subBubble(x, 36, 18)}<span class="grow">${esc(x.label)}</span></button>
        ${x.key !== 'other' ? `<span class="grip no-drag" role="button" aria-label="Réordonner ${esc(x.label)}">${icon('grip-vertical', { size: 20 })}</span>` : ''}
      </div>`).join('');
  };
  const off = on('meta', (key) => { if (key === 'subcategories') paint(); });
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-subcat], [data-act]');
    if (!b) return;
    if (b.dataset.subcat) { subCat = b.dataset.subcat; paint(); }
    else openSubEditor(subCat, b.dataset.act === 'edit-sub' ? b.closest('[data-key]').dataset.key : null);
  });
  bindReorder(list);
  paint();
}

function openSubEditor(cat, key) {
  const base = key ? subcat(cat, key) : { key: null, label: '', icon: PICKER_ICONS[0], color: SUBCAT_COLORS[0] };
  const st = { ...base };
  const count = key ? allRecos().filter((r) => r.category === cat && r.subcategory === key).length : 0;
  const s = openSheet({
    title: key ? 'Modifier la sous-catégorie' : 'Nouvelle sous-catégorie',
    sub: CATEGORIES[cat].label,
    tall: true,
    body: `
      <div class="preview-sub" data-r="prev"></div>
      <label class="field"><span class="field-label">Nom</span>
        <input class="input" data-r="label" type="text" maxlength="30" autocomplete="off" autocapitalize="sentences" value="${esc(st.label)}">
        <p class="need-msg" hidden>Donne-lui un nom.</p></label>
      <div class="field"><span class="field-label">Couleur</span>
        <div class="swatches">${SUBCAT_COLORS.map((c) => `<button type="button" class="swatch" data-color="${c}" style="--c:${c};--ci:${inkOn(c)}" aria-label="Couleur ${c}" aria-pressed="false"></button>`).join('')}</div></div>
      <div class="field"><span class="field-label">Icône</span>
        <div class="icon-grid">${PICKER_ICONS.map((i) => `<button type="button" class="icon-opt" data-icon="${i}" aria-label="Icône ${i}" aria-pressed="false">${icon(i, { size: 20 })}</button>`).join('')}</div></div>
      ${key && key !== 'other' ? `<button type="button" class="btn btn-danger block" data-act="del">${icon('trash-2', { size: 18 })}Supprimer</button>` : ''}`,
    foot: `<button type="button" class="btn btn-primary block" data-save>${icon('check', { size: 20, stroke: 2.6 })}Enregistrer</button>`
  });
  const paint = () => {
    s.body.querySelector('[data-r="prev"]').innerHTML = `<span class="chip on" style="--chip-c:${st.color};--chip-ink:${inkOn(st.color, { text: true })};animation:none">${subBubble(st, 28, 15)}<span>${esc(st.label || 'Aperçu')}</span></span>`;
    s.body.querySelectorAll('[data-color]').forEach((b) => {
      const on = b.dataset.color === st.color;
      b.setAttribute('aria-pressed', String(on));
      b.innerHTML = on ? icon('check', { size: 18, stroke: 3 }) : '';
    });
    s.body.querySelectorAll('[data-icon]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.icon === st.icon));
      b.style.setProperty('--c', st.color);
      b.style.setProperty('--ci', inkOn(st.color));
    });
  };
  paint();
  const input = s.body.querySelector('[data-r="label"]');
  input.addEventListener('input', () => { st.label = input.value; paint(); });
  s.body.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-color]');
    const i = e.target.closest('[data-icon]');
    if (c) { st.color = c.dataset.color; paint(); haptic(); return; }
    if (i) { st.icon = i.dataset.icon; paint(); haptic(); return; }
    if (e.target.closest('[data-act="del"]')) {
      const ok = await confirmSheet({
        title: `Supprimer « ${base.label} » ?`,
        message: count ? `${plural(count, ['élément passera', 'éléments passeront'])} dans « Autre ».` : 'Aucun élément ne l’utilise.',
        confirm: 'Supprimer', danger: true, icon: 'trash-2'
      });
      if (!ok) return;
      await reassignSubcat(cat, key, 'other');
      await removeSubcat(cat, key);
      const tab = TAB_OF[cat];
      const fst = getFilters(tab);
      if (fst.subcats.includes(key)) setFilters(tab, { subcats: fst.subcats.filter((x) => x !== key) });
      s.close('ok');
      toast('Sous-catégorie supprimée', { icon: 'trash-2' });
    }
  });
  s.foot.querySelector('[data-save]').addEventListener('click', async () => {
    const label = input.value.trim();
    if (!label) {
      s.body.querySelector('.need-msg').hidden = false;
      input.focus();
      return;
    }
    if (key) await updateSubcat(cat, key, { label, icon: st.icon, color: st.color });
    else await addSubcat(cat, { label, icon: st.icon, color: st.color });
    s.close('ok');
    toast(key ? 'Sous-catégorie modifiée' : 'Sous-catégorie ajoutée', { icon: 'check', tone: 'ok' });
  });
}

/* Glisser la poignée pour réordonner (« Autre » reste en dernier). */
function bindReorder(list) {
  let d = null;
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.grip');
    if (!grip) return;
    e.preventDefault();
    const rowEl = grip.closest('.srow');
    const rows = [...list.querySelectorAll('.srow[data-key]')].filter((r) => r.dataset.key !== 'other');
    const idx = rows.indexOf(rowEl);
    if (idx < 0) return;
    d = { rowEl, rows, idx, target: idx, y0: e.clientY, h: rowEl.offsetHeight, id: e.pointerId };
    rowEl.classList.add('drag-ghost');
    rows.forEach((r) => { if (r !== rowEl) r.classList.add('shift'); });
    try { grip.setPointerCapture(e.pointerId); } catch { /* rien */ }
    haptic();
  });
  list.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dy = e.clientY - d.y0;
    const minDy = -d.idx * d.h;
    const maxDy = (d.rows.length - 1 - d.idx) * d.h;
    d.rowEl.style.transform = `translateY(${clamp(dy, minDy - 10, maxDy + 10)}px)`;
    const target = clamp(d.idx + Math.round(dy / d.h), 0, d.rows.length - 1);
    if (target === d.target) return;
    d.target = target;
    d.rows.forEach((r, i) => {
      if (r === d.rowEl) return;
      let shift = 0;
      if (d.idx < target && i > d.idx && i <= target) shift = -d.h;
      if (d.idx > target && i < d.idx && i >= target) shift = d.h;
      r.style.transform = shift ? `translateY(${shift}px)` : '';
    });
    haptic();
  });
  const end = async (e) => {
    if (!d || e.pointerId !== d.id) return;
    const { rows, idx, target } = d;
    d = null;
    rows.forEach((r) => { r.style.transform = ''; r.classList.remove('shift', 'drag-ghost'); });
    if (target === idx) return;
    const keys = rows.map((r) => r.dataset.key);
    const [k] = keys.splice(idx, 1);
    keys.splice(target, 0, k);
    await reorderSubcats(subCat, keys);
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);
}

/* ——— Sauvegarde ——— */

async function doExport() {
  try {
    const res = await exportBackup();
    if (res.cancelled) return;
    toast(`Sauvegarde exportée (${res.recos} recommandation${res.recos > 1 ? 's' : ''})`, { icon: 'download', tone: 'ok' });
    render();
  } catch (err) {
    toast('Export impossible : ' + err.message, { icon: 'triangle-alert' });
  }
}

/* Les données de l'ancienne version sont relues à chaque ouverture des réglages. */
async function refreshLegacy() {
  const next = await legacySummary();
  if (JSON.stringify(next) === JSON.stringify(legacy)) return;
  legacy = next;
  if (!section.hidden) render();
}

function importReport(res) {
  const parts = [`${plural(res.added, ['recommandation ajoutée', 'recommandations ajoutées'])}`];
  if (res.updated) parts.push(plural(res.updated, ['mise à jour', 'mises à jour']));
  parts.push(plural(res.persons, ['personne ajoutée', 'personnes ajoutées']));
  return parts.join(', ') + '.';
}

function importFailed(err) {
  if (err instanceof ImportError && err.kind === 'offline') {
    return actionSheet({ title: 'Pas de connexion', message: 'L’import envoie tes données dans ton compte : réessaie quand le réseau sera revenu. Rien n’a été modifié.', actions: [], cancel: 'OK' });
  }
  if (err instanceof ImportError && err.kind === 'empty') {
    return actionSheet({ title: 'Rien à importer', message: 'L’ancien stockage de cet appareil est vide.', actions: [], cancel: 'OK' });
  }
  return actionSheet({ title: 'Import interrompu', message: `${err?.message || err}. Tu peux relancer l’import : il ne crée pas de doublons.`, actions: [], cancel: 'OK' });
}

async function runImport(kind, task) {
  if (busy) return;
  busy = kind;
  render();
  try {
    return await task();
  } finally {
    busy = null;
    render();
  }
}

async function doImport(file) {
  const text = await file.text();
  const parsed = parseBackup(text);
  if (parsed.error) {
    await actionSheet({ title: 'Import impossible', message: parsed.error + ' Aucune donnée n’a été modifiée.', actions: [], cancel: 'OK' });
    return;
  }
  const { data } = parsed;
  const n = data.recommendations.length;
  const p = data.persons.filter((x) => !x.isMe).length;
  const ok = await confirmSheet({
    title: `Importer ${plural(n, ['recommandation', 'recommandations'])} et ${plural(p, ['personne', 'personnes'])} ?`,
    message: `Sauvegarde du ${longDate(data.exportedAt)}.`,
    confirm: 'Importer', icon: 'upload'
  });
  if (!ok) return;
  try {
    const res = await runImport('import', () => importMerge(data));
    const message = res.pending
      ? `${importReport(res)} L’envoi vers ton compte n’est pas terminé : il continue en arrière-plan.`
      : res.verified ? `${importReport(res)} Tout est bien dans ton compte.` : `${importReport(res)} ${plural(res.missing, ['élément manque', 'éléments manquent'])} sur le serveur : relance l’import un peu plus tard.`;
    const v = await actionSheet({ title: 'Import terminé', message, actions: demoAction(), cancel: 'OK' });
    if (v === 'demo') await dropDemo();
  } catch (err) {
    await importFailed(err);
  }
}

/* Après un import, les exemples encore présents se retirent en un geste. */
const demoAction = () => (hasDemo() ? [{ label: 'Retirer les exemples', value: 'demo', icon: 'sparkles' }] : []);

async function dropDemo() {
  const n = await removeDemo();
  toast(`${plural(n, ['exemple retiré', 'exemples retirés'])}`, { icon: 'trash-2' });
  render();
}

/* Ancien stockage → compte, puis vérification sur le serveur ; une fois
   l'import vérifié, l'app propose de vider l'ancien stockage. */
async function doImportLocal() {
  let res;
  try {
    res = await runImport('import-local', () => importLocal());
  } catch (err) {
    await importFailed(err);
    return;
  }
  if (!res.verified) {
    const message = res.pending
      ? `${importReport(res)} L’envoi vers ton compte n’est pas terminé (réseau lent ?). Relance l’import un peu plus tard pour le vérifier : il ne crée pas de doublons.`
      : `${importReport(res)} ${plural(res.missing, ['élément manque', 'éléments manquent'])} sur le serveur : relance l’import un peu plus tard. L’ancien stockage est gardé.`;
    await actionSheet({ title: 'Import à vérifier', message, actions: [], cancel: 'OK' });
    return;
  }
  const next = await actionSheet({
    title: 'Import terminé et vérifié',
    message: `${importReport(res)} Tout est bien dans ton compte.`,
    actions: [{ label: 'Vider l’ancien stockage', value: 'clear', danger: true, icon: 'trash-2' }, ...demoAction()],
    cancel: 'Plus tard'
  });
  if (next === 'clear') await clearLocal({ confirmed: true });
  else if (next === 'demo') await dropDemo();
  else render();
}

async function clearLocal({ confirmed = false } = {}) {
  if (!confirmed) {
    const ok = await confirmSheet({
      title: 'Vider l’ancien stockage ?',
      message: 'La copie de l’ancienne version est effacée de cet appareil. Tes données restent dans ton compte.',
      confirm: 'Vider', danger: true, icon: 'trash-2'
    });
    if (!ok) return;
  }
  const done = await deleteLegacy();
  if (!done) {
    toast('Impossible de vider l’ancien stockage pour l’instant. Ferme l’app puis réessaie.', { icon: 'triangle-alert' });
    return;
  }
  lsSet('legacy-imported', null);
  legacy = null;
  render();
  toast('Ancien stockage vidé', { icon: 'check', tone: 'ok' });
}

/* Déconnexion : les modifications pas encore envoyées seraient perdues. */
async function doLogout() {
  if (busy) return;
  const ok = await confirmSheet({
    title: 'Se déconnecter ?',
    message: 'Tes données restent dans ton compte. Cet appareil efface tout ce qu’il en garde ; il faudra te reconnecter pour les retrouver.',
    confirm: 'Se déconnecter', danger: true, icon: 'log-out'
  });
  if (!ok) return;
  busy = 'logout';
  render();
  if (!(await flushed())) {
    const force = await confirmSheet({
      title: 'Des modifications ne sont pas encore envoyées',
      message: 'Elles attendent le réseau. Si tu te déconnectes maintenant, elles seront perdues.',
      confirm: 'Se déconnecter quand même', danger: true, icon: 'triangle-alert'
    });
    if (!force) { busy = null; render(); return; }
  }
  await settingsHooks.logout?.();
}

async function wipe() {
  const first = await confirmSheet({
    title: 'Tout effacer ?',
    message: `${plural(allRecos().length, ['recommandation', 'recommandations'])} et toutes les personnes seront supprimées de ton compte, sur tous tes appareils. Exporte une sauvegarde avant si besoin.`,
    confirm: 'Continuer', danger: true, icon: 'triangle-alert'
  });
  if (!first) return;
  const second = await confirmSheet({
    title: 'Vraiment tout effacer ?',
    message: 'Dernière confirmation : cette action ne peut pas être annulée. Tes réglages (thème, carte) sont conservés.',
    confirm: 'Oui, tout effacer', danger: true, icon: 'trash-2'
  });
  if (!second) return;
  await wipeAll();
  toast('Toutes les données ont été effacées', { icon: 'trash-2' });
  render();
}

function onScroll() {
  if (section.hidden) return;
  navbar.classList.toggle('solid', window.scrollY > 40);
}

export default {
  name: 'reglages',
  mount(el) {
    section = el;
    section.innerHTML = `
      <nav class="navbar" aria-label="Navigation">
        <button type="button" class="rbtn glass" data-act="back" aria-label="Retour">${icon('chevron-left', { size: 22, stroke: 2.4 })}</button>
        <span class="navbar-title">Réglages</span>
        <span class="spacer"></span>
      </nav>
      <div class="vwrap"></div>`;
    navbar = section.querySelector('.navbar');
    wrap = section.querySelector('.vwrap');

    section.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      switch (t.dataset.act) {
        case 'back': back('#/lieux'); break;
        case 'export': doExport(); break;
        case 'import': wrap.querySelector('[data-r="file"]').click(); break;
        case 'theme': pick('Thème', THEMES, settingsHooks.getTheme(), (v) => { settingsHooks.setTheme?.(v); render(); }); break;
        case 'look': {
          const on = !settingsHooks.getLook();
          settingsHooks.setLook?.(on ? 'atecete' : null);
          for (const el of [t, t.querySelector('.switch')]) el.setAttribute('aria-checked', String(on));
          haptic();
          break;
        }
        case 'map': pick('Carte', MAPS, mapStyle(), (v) => setPref('mapStyle', v)); break;
        case 'nav': pick('Itinéraire', NAVS, navApp(), (v) => setPref('navApp', v)); break;
        case 'subcats': openSubcats(); break;
        case 'about': openAbout(); break;
        case 'logout': doLogout(); break;
        case 'pseudo': choosePseudo(); break;
        case 'invite': shareInvite(); break;
        case 'blocked': openBlocked(); break;
        case 'import-local': doImportLocal(); break;
        case 'clear-local': clearLocal(); break;
        case 'demo-on': {
          const n = await loadDemo();
          toast(`${n} exemples chargés`, { icon: 'sparkles' });
          render();
          break;
        }
        case 'demo-off': await dropDemo(); break;
        case 'install': settingsHooks.openInstall?.(); break;
        case 'update': settingsHooks.checkUpdate?.(); break;
        case 'wipe': wipe(); break;
        default: break;
      }
    });
    section.addEventListener('change', async (e) => {
      if (e.target.matches('[data-r="file"]')) {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (file) doImport(file);
      }
    });
    window.addEventListener('scroll', onScroll, { passive: true });
  },
  show() {
    render();
    onScroll();
    refreshLegacy();
  },
  refresh() { render(); }
};
