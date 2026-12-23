/* Bilan d'un mois (« 2026-11 ») ou d'une année (« 2026 ») : ce qu'on m'a
   conseillé, ce que j'ai testé et préféré, qui m'a bien conseillé. Calculé sur
   l'appareil à partir de ma liste, jamais enregistré. */
import { allRecos } from './recommendations.js';
import { getPerson } from './persons.js';
import { capital, localDateISO, lsGet, lsSet, parseDate } from '../utils.js';

const BEST = 3;           // titres et personnes cités
const LIKED = 4;          // note à partir de laquelle un titre est cité
const GOOD = 3.5;         // moyenne à partir de laquelle une personne est citée
const NEWS_DAYS = 7;      // le bilan qui vient de finir est proposé la première semaine

export const isYear = (period) => period.length === 4;

const someone = (id) => getPerson(id)?.isMe === false;
const receivedOn = (r) => (r.personIds.some(someone) ? r.recommendedAt : '');
const testedOn = (r) => (r.status === 'done' ? localDateISO(new Date(r.doneAt)) : '');
const average = (list) => list.reduce((sum, r) => sum + r.rating, 0) / list.length;

/* Une seule très bonne note ne passe pas devant dix bonnes. */
const weight = ({ n, avg }) => (n * avg + 2 * GOOD) / (n + 2);

export function recap(period) {
  const tested = allRecos().filter((r) => testedOn(r).startsWith(period));
  const rated = tested.filter((r) => r.rating);
  const advice = new Map();
  for (const r of rated) {
    for (const id of r.personIds.filter(someone)) advice.set(id, [...(advice.get(id) || []), r]);
  }
  return {
    received: allRecos().filter((r) => receivedOn(r).startsWith(period)).length,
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

/* Le bilan qui vient de finir, la première semaine : l'année en janvier, sinon le mois. */
function justOver() {
  const now = new Date();
  if (now.getDate() > NEWS_DAYS) return null;
  const month = localDateISO(new Date(now.getFullYear(), now.getMonth(), 0)).slice(0, 7);
  const period = now.getMonth() ? month : month.slice(0, 4);
  return recap(period).tested ? period : null;
}

export const defaultPeriod = () => justOver() || localDateISO().slice(0, 7);

/* Bilan à signaler dans Personnes, jusqu'à ce qu'il soit ouvert sur cet appareil. */
export function newRecap() {
  const period = justOver();
  return period && lsGet('recapSeen') !== period ? period : null;
}
export function seeRecap(period) {
  if (period === newRecap()) lsSet('recapSeen', period);
}

/* « Novembre 2026 », « 2026 » ; « Bilan de novembre », « Bilan d’avril », « Bilan 2026 » */
const inWords = (period, options) => parseDate(`${period}-01`).toLocaleDateString('fr-FR', options);
export const periodLabel = (period) => (isYear(period) ? period : capital(inWords(period, { month: 'long', year: 'numeric' })));
export function recapName(period) {
  if (isYear(period)) return `Bilan ${period}`;
  const month = inWords(period, { month: 'long' });
  return `Bilan ${/^[aeiou]/.test(month) ? 'd’' : 'de '}${month}`;
}
