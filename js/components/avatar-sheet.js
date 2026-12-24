/* Photo d'une personne ou de mon profil : le bouton rond et son panneau. Choisir
   (photothèque ou appareil photo), recadrer, retirer ; la couleur reste utilisée
   pour les étiquettes. La mienne n'est montrée à mes contacts que si je le dis. */
import { icon } from './icons.js';
import { avatar } from './person-avatar.js';
import { openSheet, confirmSheet } from './bottom-sheet.js';
import { cropPhoto } from './photo-crop.js';
import { toast } from './toast.js';
import { getPerson, setPersonColor, setPersonPhoto } from '../store/persons.js';
import { isOpen, socialMessage } from '../store/social.js';
import { faceOf, sharesPhoto, sharePhoto } from '../store/pages.js';
import { on } from '../store/events.js';
import { AVATAR_COLORS, SUBCAT_COLORS } from '../config.js';
import { esc, inkOn, haptic } from '../utils.js';

/* À toucher par data-act="avatar". L'appareil photo invite à en choisir une : pas
   sur celle qu'un contact montre lui-même. */
export const photoButton = (p) => `
  <button type="button" class="phero-pic" data-act="avatar" aria-label="${p.photo ? 'Changer' : 'Ajouter'} ${p.isMe ? 'ma photo' : `la photo de ${esc(p.name)}`}">
    ${avatar(p, 104)}${p.photo || !faceOf(p.id) ? `<span class="phero-cam" aria-hidden="true">${icon('camera', { size: 16, stroke: 2.4 })}</span>` : ''}
  </button>`;

/* L'écran change tout de suite ; un refus du serveur remet comme avant. */
const show = (yes) => sharePhoto(yes).catch((err) => toast(socialMessage(err), { icon: 'triangle-alert' }));

export function openAvatar(p) {
  const colors = [...new Set([...AVATAR_COLORS, ...SUBCAT_COLORS])];
  const s = openSheet({
    title: 'Photo et couleur',
    sub: p.isMe ? '' : p.name,
    body: `
      <div class="avatar-edit" data-r="prev"></div>
      <div class="photo-btns" data-r="btns"></div>
      <div class="switch-row" data-r="show"><span>Visible par mes contacts</span>
        <button type="button" class="switch" role="switch" aria-label="Visible par mes contacts"></button></div>
      <div class="field"><span class="field-label">Couleur</span>
        <div class="swatches even" data-r="swatches"></div></div>`,
    onClose: () => { off(); offSocial(); }
  });
  const [prev, btns, visible, swatches] = ['prev', 'btns', 'show', 'swatches'].map((r) => s.body.querySelector(`[data-r="${r}"]`));
  let shown;
  const paint = () => {
    const cur = getPerson(p.id);
    if (!cur) { s.close('code'); return; }
    prev.innerHTML = avatar(cur, 96);
    if (shown !== undefined && shown !== cur.photo) prev.firstElementChild.classList.add('pop');
    shown = cur.photo;
    btns.innerHTML = `
      <label class="btn btn-soft sm file-btn">${icon('camera', { size: 18 })}${cur.photo ? 'Changer la photo' : 'Choisir une photo'}
        <input type="file" accept="image/*" class="file-input" data-r="file"></label>
      ${cur.photo ? `<button type="button" class="btn btn-ghost sm" data-act="unphoto">${icon('trash-2', { size: 17 })}Retirer</button>` : ''}`;
    visible.hidden = !(cur.isMe && cur.photo && isOpen());
    visible.querySelector('.switch').setAttribute('aria-checked', String(sharesPhoto() === true));
    swatches.innerHTML = colors.map((c) => `
      <button type="button" class="swatch" data-color="${c}" style="--c:${c};--ci:${inkOn(c)}" aria-pressed="${c === cur.color}" aria-label="Couleur ${c}">
        ${c === cur.color ? icon('check', { size: 18, stroke: 3 }) : ''}</button>`).join('');
  };
  const off = on('change', paint);
  const offSocial = on('social', paint);
  paint();
  s.body.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-r="file"]')) return;
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const photo = await cropPhoto(file);
    if (!photo) return;
    await setPersonPhoto(p.id, photo);
    haptic();
    if (p.isMe && isOpen() && sharesPhoto() === null) {
      show(await confirmSheet({ title: 'Montrer cette photo à tes contacts ?', confirm: 'Montrer', cancel: 'Non', icon: 'users' }));
    }
  });
  s.body.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-color]');
    if (c) { await setPersonColor(p.id, c.dataset.color); haptic(); return; }
    if (e.target.closest('.switch-row')) { haptic(); show(sharesPhoto() !== true); return; }
    if (e.target.closest('[data-act="unphoto"]')) {
      const old = getPerson(p.id)?.photo;
      await setPersonPhoto(p.id, null);
      toast('Photo retirée', { icon: 'trash-2', action: { label: 'Annuler', run: () => setPersonPhoto(p.id, old) } });
    }
  });
}
