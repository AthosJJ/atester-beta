/* Donner un fichier à la personne : partage natif (« Enregistrer dans Fichiers »,
   Messages, WhatsApp…), téléchargement là où il n'existe pas. À appeler
   directement depuis un tap. Renvoie 'share', 'download' ou 'cancelled'. */
export async function shareFile(file, data = {}) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], ...data });
      return 'share';
    } catch (err) {
      // Fermé sans choisir, ou déjà ouvert : touché deux fois de suite.
      if (['AbortError', 'InvalidStateError'].includes(err.name)) return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'download';
}
