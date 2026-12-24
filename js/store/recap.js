/* Bilan depuis le début (« »), d'une année (« 2026 ») ou d'un mois
   (« 2026-11 ») : ce qu'on m'a conseillé, ce que j'ai testé et préféré, qui m'a
   bien conseillé. Calculé sur l'appareil à partir de ma liste, jamais
   enregistré. */
import { allRecos } from './recommendations.js';
import { getPerson } from './persons.js';
import { capital, localDateISO, parseDate } from '../utils.js';

const BEST = 3;           // titres et personnes cités
const LIKED = 4;          // note à partir de laquelle un titre est cité
const GOOD = 3.5;         // moyenne à partir de laquelle une personne est citée

export const isYear = (period) => period.length === 4;

const someone = (id) => getPerson(id)?.isMe === false;
const receivedOn = (r) => (r.personIds.some(someone) ? r.recommendedAt : '');
const testedOn = (r) => (r.status === 'done' ? localDateISO(new Date(r.doneAt)) : '');
const within = (day, period) => day !== '' && day.startsWith(period);
const average = (list) => list.reduce((sum, r) => sum + r.rating, 0) / list.length;

/* Une seule très bonne note ne passe pas devant dix bonnes. */
const weight = ({ n, avg }) => (n * avg + 2 * GOOD) / (n + 2);

export function recap(period) {
  const tested = allRecos().filter((r) => within(testedOn(r), period));
  const rated = tested.filter((r) => r.rating);
  const advice = new Map();
  for (const r of rated) {
    for (const id of r.personIds.filter(someone)) advice.set(id, [...(advice.get(id) || []), r]);
  }
  return {
    received: allRecos().filter((r) => within(receivedOn(r), period)).length,
    tested: tested.length,
    avg: rated.length ? average(rated) : null,
    best: rated.filter((r) => r.rating >= LIKED)
      .sort((a, b) => b.rating - a.rating || Number(b.favorite) - Number(a.favorite) || b.doneAt.localeCompare(a.doneAt))
      .slice(0, BEST),
    advisers: [...advice].map(([id, list]) => ({ person: getPerson(id), n: list.length, avg: average(list) }))
      .filter((x) => x.avg >= GOOD)
      .sort((a, b) => weight(b) - weight(a) || a.person.name.localeCompare(b.person.name, 'fr'))
      .slice(0, BEST)
  };
}

/* Les mois, ou les années, où il s'est passé quelque chose, et celui en cours. */
export function periods(yearly) {
  const today = localDateISO();
  const days = allRecos().flatMap((r) => [receivedOn(r), testedOn(r)]).filter((day) => day && day < today);
  return [...new Set([...days, today].map((day) => day.slice(0, yearly ? 4 : 7)))].sort();
}

/* « Depuis le début », « 2026 », « Novembre 2026 » */
export function periodLabel(period) {
  if (!period) return 'Depuis le début';
  return isYear(period) ? period : capital(parseDate(`${period}-01`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
}
