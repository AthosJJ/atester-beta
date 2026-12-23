/* Onglets de texte : l'onglet choisi est en gras et souligné de corail.
   items : [{ key, label }] ; attr : nom du data-* porté par chaque bouton. */
import { esc } from '../utils.js';

export const textTabs = (name, items, { attr, current = null }) => `
  <div class="tabs" role="group" aria-label="${esc(name)}">${items.map(({ key, label }) => `
    <button type="button" data-${attr}="${key}" aria-pressed="${key === current}"><span class="lab" data-t="${esc(label)}">${esc(label)}</span><span class="n"></span></button>`).join('')}
  </div>`;

/* Onglet choisi, avec ses libellés et ses nombres s'ils changent. */
export function syncTabs(root, attr, current, { labels = null, counts = null } = {}) {
  root.querySelectorAll(`[data-${attr}]`).forEach((b) => {
    const key = b.dataset[attr];
    b.setAttribute('aria-pressed', String(key === current));
    if (labels) {
      const lab = b.querySelector('.lab');
      lab.textContent = labels[key];
      lab.dataset.t = labels[key];
    }
    b.querySelector('.n').textContent = counts?.[key] ?? '';
  });
}

/* Ligne trop longue pour l'écran : on serre, puis seul l'onglet choisi garde
   son nombre, on serre encore, et le nombre part en dernier. */
const STEPS = ['tight', 'bare', 'thin', 'mute'];
export function fitTabs(tabs) {
  tabs.classList.remove(...STEPS);
  for (const step of STEPS) {
    if (tabs.scrollWidth <= tabs.clientWidth) return;
    tabs.classList.add(step);
  }
}
