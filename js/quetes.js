// Quêtes de la semaine : trois, tirées des séances du plan et de l'objectif. Aucune ne demande d'en faire plus que prévu. Calculs seulement.
import { lireObjectif, noteSemaine } from './notes.js';
import { aComparer } from './courses.js';
import { nomSeance } from './course.js';
import { familleDe } from './muscu.js';
import { resultatAttendu } from './seances-course.js';
import { plusJours } from './outils.js';

const NOMBRE = 3, BIEN = 0.8, DOSE = [0.8, 1.2];   // mêmes repères que les notes : 8 sur 10, et de 80 à 120 % du prévu
const longue = (s) => s.sport === 'course' && /^(sortie )?longue\b/i.test(s.titre), rapide = (s) => s.sport === 'course' && !!(resultatAttendu(s) || aComparer(s)), muscu = (s) => s.sport === 'muscu' && familleDe(s) !== 'kine', facile = (s) => s.sport === 'course' && !rapide(s) && !longue(s);
const pl = (n, un, plusieurs) => (n > 1 ? plusieurs.replace('#', n) : un);
// Allure inconnue (pas de montre, tours méconnaissables) : la quête demande seulement de faire la séance, et le dit. Muscu : les séries se cochent, elles sont donc exigées.
// genre : [ligne de la note, séances concernées, nom, réussite d'une séance faite (n : sa note)]
const GENRES = {
  rapide: ['rapides', rapide, (l, al) => { const vu = l.some((x) => !x.faite || x.n?.valeur != null); return l.length > 1 ? `${vu ? 'Tiens l’allure de' : 'Fais'} tes ${l.length} séances rapides` : `${vu ? 'Tiens l’allure' : 'Fais ta séance rapide'} : ${nomSeance(l[0].s, al)}`; }, (n) => (n?.valeur ?? 1) >= BIEN],
  longue: ['longue', longue, () => 'Va au bout de ta sortie longue, sans en rajouter', (n) => (n?.part ?? 1) >= 0.95 && (n?.part ?? 1) <= DOSE[1]],
  muscu: ['muscu', muscu, (l) => pl(l.length, 'Ta séance de muscu à 8 sur 10 ou plus, séries cochées', 'Tes # séances de muscu à 8 sur 10 ou plus, séries cochées'), (n) => (n?.note ?? 0) >= 8],   // la note affichée, arrondie au demi-point
  facile: ['km', facile, (l) => pl(l.length, 'Garde ton footing facile', 'Garde tes # footings faciles'), (n) => (n?.valeur ?? 1) >= 0.95],
};
// Les trois quêtes de la semaine, toujours les mêmes du lundi au dimanche pour un même plan. etat : 'faite', 'ratee' ou 'encours'. Une séance arrêtée pour douleur ne fait jamais rater une quête.
export function quetes(E, memoire, lundi, jour) {
  const S = noteSemaine(E.seances, E.allures, null, lundi, jour, memoire); if (!S) return [];
  const avant = noteSemaine(E.seances, E.allures, null, plusJours(lundi, -7), plusJours(lundi, -1), memoire)?.faible?.k, but = lireObjectif(E.objectif), finie = plusJours(lundi, 7) <= jour, tout = S.vues.filter((x) => x.s.sport === 'course');
  const ordre = but && but.m > 15000 ? ['longue', 'rapide', 'muscu', 'facile'] : ['rapide', 'longue', 'muscu', 'facile'], rang = (g) => (GENRES[g][0] === avant ? -1 : ordre.indexOf(g));   // ce qui a manqué la semaine d'avant passe devant
  const l = ordre.sort((a, b) => rang(a) - rang(b)).flatMap((g) => {
    const [, est, nom, reussie] = GENRES[g], siennes = S.vues.filter((x) => est(x.s)); if (!siennes.length) return [];
    const bonnes = siennes.filter((x) => x.n?.douleur || (x.faite && reussie(x.n))).length, perdue = siennes.some((x) => x.due && !x.n?.douleur && !(x.faite && reussie(x.n)));
    return [{ id: g, nom: nom(siennes, E.allures), fait: bonnes, sur: siennes.length, etat: bonnes === siennes.length ? 'faite' : perdue ? 'ratee' : 'encours' }];
  }).slice(0, tout.length ? NOMBRE - 1 : NOMBRE);
  if (tout.length) { const km = S.lignes.find((x) => x.k === 'km'), r = km?.ratio || 0, duPlan = km?.duPlan || 0, mal = tout.some((x) => x.n?.douleur), juste = r <= DOSE[1] && (mal || duPlan >= DOSE[0]), etat = finie ? (juste ? 'faite' : 'ratee') : 'encours'; l.push({ id: 'dose', nom: 'La juste dose : tes kilomètres prévus, ni plus ni moins', fait: etat === 'faite' ? 1 : 0, sur: 1, etat }); }   // le minimum se fait avec les séances du plan : une sortie en plus ne rattrape rien. Un excès le dimanche peut encore la faire rater
  return l;
}
export const toutes = (l) => l.length >= 2 && l.every((q) => q.etat === 'faite');
