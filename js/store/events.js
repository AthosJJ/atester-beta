/* Abonnements des vues : la couche store/ émet, les vues écoutent.
   Événements : 'change' (données), 'meta' (réglages), 'filters' (onglet),
   'social' (contacts, envois et profils), 'hearts' (cœurs du profil à l'écran),
   'merged' (deux personnes réunies),
   'live' (tout le compte est arrivé du serveur, une fois par lancement),
   'position' (géolocalisation), 'online' (réseau). */

const listeners = new Map();

export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  return () => listeners.get(event).delete(fn);
}

export function emit(event, payload) {
  for (const fn of listeners.get(event) || []) {
    try { fn(payload); } catch (err) { console.error(`[${event}]`, err); }
  }
}
