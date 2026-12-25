// Bibliothèque des séances de course, rangées par type. Aucune vitesse en dur : chaque étape vise une zone, calculée depuis la VMA de l'athlète (course.js).
// Le découpage exact (nombre de répétitions, récupérations) est un usage d'entraîneur ; « src » dit ce que les études montrent pour le type de séance.
import { effort, fc, metres, temps, zone } from './course.js';

const doi = (d) => 'https://doi.org/' + d, MIN = 60;
const bloc = (nom, fois, ...etapes) => ({ nom, fois, etapes }), lent = (s) => temps(s, fc(1)), doux = (s) => temps(s, zone('E'));
const autour = (...blocs) => [bloc('Échauffement', 1, temps(15 * MIN, fc(2), true)), ...blocs, bloc('Retour au calme', 1, temps(8 * MIN, fc(2), true))];
const repete = (nom, fois, etape, repos) => autour(bloc(nom, fois, etape, lent(repos)));
const series = (nom, n, fois, etape, repos, entre) => autour({ ...bloc(nom, fois, etape, lent(repos)), series: n, pause: entre });
const suite = (nom, minutes, cible, repos) => autour(bloc(nom, 1, ...minutes.flatMap((m, i) => [temps(m * MIN, cible), ...(i < minutes.length - 1 ? [lent(repos)] : [])])));
const s = (cle, titre, but, note, blocs) => ({ cle, titre, but, note, blocs: () => blocs() });

// Études lues en ligne (résumés, Europe PMC) le 24 et le 25/12/2026.
const ETUDES = {
  casado: { ref: 'Casado et coll., 2021', url: doi('10.1519/jsc.0000000000003176'), appui: 'chez 85 coureurs de haut niveau, le volume facile, les séances au seuil et les fractions courtes vont avec les meilleurs chronos (un lien, pas une preuve de cause)' },
  frandsen: { ref: 'Frandsen et coll., 2025', url: doi('10.1136/bjsports-2024-109380'), appui: 'sur 5 205 coureurs, plus de blessures quand une sortie dépasse de plus de 10 % la plus longue des 30 derniers jours' },
  filipas: { ref: 'Filipas et coll., 2022', url: doi('10.1111/sms.14101'), appui: '60 coureurs entraînés, 16 semaines : mettre d’abord l’accent sur le seuil, puis sur l’intense, donne le meilleur gain sur 5 km' },
  buchheit: { ref: 'Buchheit et Laursen, 2013', url: doi('10.1007/s40279-013-0029-x'), appui: 'l’idée admise est de passer plusieurs minutes par séance au-dessus de 90 % de VO2max' },
  helgerud: { ref: 'Helgerud et coll., 2007', url: doi('10.1249/mss.0b013e3180304570'), appui: '40 hommes, 8 semaines : 4 × 4 min et 15 s / 15 s font monter VO2max plus que le même travail au seuil ou en footing' },
  billat: { ref: 'Billat et coll., 2000', url: doi('10.1007/s004210050029'), appui: '8 coureurs : en 30 s / 30 s à la VMA, presque 8 minutes passées à VO2max, contre moins de 3 en continu un peu moins vite' },
  barnes: { ref: 'Barnes et coll., 2013', url: doi('10.1123/ijspp.8.6.639'), appui: '20 coureurs, 6 semaines de côtes : environ 2 % de mieux sur 5 km, quel que soit le format ; les plus courtes et intenses aident le plus la foulée' },
  skovgaard: { ref: 'Skovgaard et coll., 2018', url: doi('10.14814/phy2.13601'), appui: '10 séances de 5 à 10 × 30 s à fond, avec moins de kilomètres : foulée environ 2 % plus économique' },
  modele: { ref: 'Billat et Koralsztein, 1996', url: doi('10.2165/00007256-199622020-00004'), appui: 'la VMA se tient en moyenne 6 minutes, avec de gros écarts d’une personne à l’autre' },
};
export const SOURCES_VMA = [ETUDES.modele];

export const TYPES_COURSE = [
  { id: 'facile', nom: 'Footings', court: 'Footing', aide: 'La base : courir facile, souvent. C’est ce qui se rallonge le plus simplement.', src: [ETUDES.casado], seances: [
    s('footing', 'Footing', 'Entretenir l’endurance sans se fatiguer.', 'Vraiment facile : tu dois pouvoir parler.', () => [bloc('Footing', 1, doux(40 * MIN))]),
    s('recuperation', 'Footing de récupération', 'Délier les jambes le lendemain d’une grosse séance.', 'Au plus lent de ta fourchette, ou encore plus lent.', () => [bloc('Récupération', 1, doux(25 * MIN))]),
    s('footing-progressif', 'Footing progressif', 'Finir plus vite qu’on a commencé, sans forcer.', 'Accélère en douceur. La dernière partie est soutenue, pas dure.', () => [bloc('Progressif', 1, doux(20 * MIN), temps(10 * MIN, zone('M')), temps(5 * MIN, zone('T')))]),
    s('footing-lignes', 'Footing et lignes droites', 'Garder du rythme dans une séance facile.', 'Lignes droites souples et relâchées, jamais à fond.', () => [bloc('Footing', 1, doux(30 * MIN)), bloc('Lignes droites', 6, temps(20, zone('R')), doux(MIN))]),
  ] },
  { id: 'longue', nom: 'Sorties longues', court: 'Longue', prioritaire: true, aide: 'Tenir plus longtemps. Rallonge petit à petit.', src: [ETUDES.frandsen], seances: [
    s('longue', 'Sortie longue', 'Construire l’endurance.', 'Facile du début à la fin. Au plus 10 % de plus que ta plus longue sortie du mois.', () => [bloc('Sortie longue', 1, doux(75 * MIN))]),
    s('longue-progressive', 'Longue, fin plus vive', 'Apprendre à accélérer sur des jambes fatiguées.', 'Garde la première partie vraiment facile.', () => [bloc('Longue', 1, doux(50 * MIN), temps(20 * MIN, zone('M')))]),
    s('longue-blocs', 'Longue, blocs allure marathon', 'Tenir une allure soutenue au milieu d’une longue.', 'Les blocs sont soutenus mais confortables.', () => [bloc('Mise en route', 1, doux(20 * MIN)), bloc('Allure marathon', 3, temps(10 * MIN, zone('M')), doux(5 * MIN)), bloc('Fin facile', 1, doux(10 * MIN))]),
    s('longue-seuil', 'Longue, fin au seuil', 'Finir fort après une heure de course.', 'Séance exigeante : compte-la comme une séance rapide.', () => [bloc('Longue', 1, doux(55 * MIN)), bloc('Seuil', 3, temps(5 * MIN, zone('T')), doux(2 * MIN))]),
    s('longue-vallonnee', 'Longue vallonnée', 'Renforcer les jambes et préparer les trails.', 'À l’effort, pas à l’allure : ralentis en montée, relâche en descente.', () => [bloc('Terrain vallonné', 1, temps(75 * MIN, effort(4)))]),
  ] },
  { id: 'seuil', nom: 'Seuil', court: 'Seuil', prioritaire: true, aide: 'Soutenu mais tenu : tu dois finir en pouvant refaire une répétition.', src: [ETUDES.filipas, ETUDES.casado], seances: [
    s('seuil-6', 'Seuil 6 min', 'Beaucoup de temps au seuil, par petits blocs.', 'Récupérations courtes : ne dépasse pas l’allure.', () => repete('Seuil', 5, temps(6 * MIN, zone('T')), MIN)),
    s('seuil-1000', 'Seuil 1000 m', 'Le seuil sur piste, facile à tenir.', 'Le dernier au même rythme que le premier.', () => repete('Seuil', 7, metres(1000, zone('T')), MIN)),
    s('seuil-1600', 'Seuil 1600 m', 'Le bon départ pour découvrir le seuil.', 'Soutenu mais tenu.', () => repete('Seuil', 4, metres(1600, zone('T')), 90)),
    s('seuil-2000', 'Seuil 2000 m', 'Allonger les blocs au seuil.', 'Soutenu mais tenu.', () => repete('Seuil', 4, metres(2000, zone('T')), 90)),
    s('seuil-3000', 'Seuil 3000 m', 'La grosse séance de seuil.', 'C’est la durée qui compte, pas la vitesse.', () => repete('Seuil', 3, metres(3000, zone('T')), 2 * MIN)),
    s('tempo', 'Tempo en continu', 'Tenir le seuil d’une traite.', 'Pars calme : les cinq dernières minutes doivent rester propres.', () => autour(bloc('Tempo', 1, temps(20 * MIN, zone('T'))))),
    s('tempo-long', 'Tempo long', 'Rouler longtemps à allure marathon.', 'Confortable au début, plus sérieux à la fin.', () => repete('Allure marathon', 2, temps(20 * MIN, zone('M')), 3 * MIN)),
    s('seuil-degressif', 'Seuil dégressif', 'Du seuil qui passe vite, de plus en plus court.', 'Même allure partout.', () => autour(bloc('Seuil', 1, metres(3000, zone('T')), lent(2 * MIN), metres(2000, zone('T')), lent(90), metres(1000, zone('T'))))),
    s('vagues', 'Vagues autour du seuil', 'Apprendre à récupérer en courant.', 'Pas d’arrêt : la partie lente reste à allure marathon.', () => autour(bloc('Vagues', 5, temps(2 * MIN, zone('A10')), temps(3 * MIN, zone('M'))))),
    s('seuil-400', 'Seuil court 400 m', 'Du rythme sans gros effort, idéal en reprise.', 'Récupérations très courtes : reste relâché.', () => repete('400 m', 15, metres(400, zone('A10')), 30)),
  ] },
  { id: 'vo2', nom: 'VO2max', court: 'VO2max', prioritaire: true, aide: 'Dur mais régulier, 3 à 5 minutes par répétition.', src: [ETUDES.buchheit, ETUDES.helgerud], seances: [
    s('vo2-1000', 'VO2max 1000 m', 'La référence pour progresser sur 5 et 10 km.', 'Première répétition au bas de l’allure, ensuite régulier.', () => repete('VO2max', 5, metres(1000, zone('I')), 150)),
    s('vo2-800', 'VO2max 800 m', 'Un peu plus court, plus facile à tenir.', 'Régulier du premier au dernier.', () => repete('VO2max', 6, metres(800, zone('I')), 2 * MIN)),
    s('vo2-1200', 'VO2max 1200 m', 'Des répétitions longues, pour coureurs déjà habitués.', 'Deux répétitions de suite trop lentes ? Arrête-toi là.', () => repete('VO2max', 4, metres(1200, zone('I')), 3 * MIN)),
    s('vo2-4x4', 'VO2max 4 min', 'Le format le plus étudié.', 'À la montre, sans piste. Récupération en trottinant.', () => repete('VO2max', 4, temps(4 * MIN, zone('I')), 3 * MIN)),
    s('vo2-3min', 'VO2max 3 min', 'À la montre, sans piste.', 'Régulier du premier au dernier.', () => repete('VO2max', 5, temps(3 * MIN, zone('I')), 2 * MIN)),
    s('vo2-pyramide', 'Pyramide', 'Varier les durées pour casser la routine.', 'Même allure tout du long, même sur les courtes.', () => suite('Pyramide', [1, 2, 3, 4, 3, 2, 1], zone('I'), 90)),
    s('vo2-echelle', 'Échelle descendante', 'De plus en plus court, de plus en plus vite.', 'Accélère seulement quand la distance diminue.', () => autour(bloc('Échelle', 1, metres(1600, zone('A5')), lent(3 * MIN), metres(1200, zone('I')), lent(150), metres(800, zone('I')), lent(2 * MIN), metres(400, zone('V'))))),
  ] },
  { id: 'vma', nom: 'VMA courte', court: 'VMA', prioritaire: true, aide: 'Des efforts brefs à ta VMA. Même vitesse du premier au dernier.', src: [ETUDES.billat, ETUDES.helgerud], seances: [
    s('30-30', '30 s / 30 s', 'Passer du temps à VO2max sans s’écrouler.', 'Trottine pendant les 30 s lentes.', () => series('30 s vite, 30 s lentes', 2, 12, temps(30, zone('V')), 30, 3 * MIN)),
    s('15-15', '15 s / 15 s', 'Le format le plus facile pour débuter la VMA.', 'Vif et relâché.', () => series('15 s vite, 15 s lentes', 2, 16, temps(15, zone('V')), 15, 3 * MIN)),
    s('45-30', '45 s / 30 s', 'Un cran au-dessus du 30 / 30.', 'Un peu sous la VMA : c’est la récupération courte qui fait la difficulté.', () => series('45 s vite, 30 s lentes', 2, 8, temps(45, zone('I')), 30, 3 * MIN)),
    s('minute', '1 min / 1 min', 'Simple, efficace, faisable partout.', 'Régulier. Récupération en trottinant.', () => series('1 min vite, 1 min lente', 2, 7, temps(MIN, zone('I')), MIN, 3 * MIN)),
    s('vma-200', '200 m', 'Du rythme et une belle foulée.', 'Reste relâché, jamais au sprint.', () => series('200 m', 2, 8, metres(200, zone('V')), 40, 3 * MIN)),
    s('vma-300', '300 m', 'Entre vitesse et souffle.', 'Mêmes temps du premier au dernier.', () => series('300 m', 2, 6, metres(300, zone('V')), MIN, 3 * MIN)),
    s('vma-400', '400 m', 'La séance de piste classique.', 'Les trois premiers doivent te sembler faciles.', () => repete('400 m', 10, metres(400, zone('V')), 75)),
    s('vma-pyramide', 'Pyramide 200-300-400', 'Changer de distance sans changer de vitesse.', 'Même allure partout.', () => autour({ ...bloc('Pyramide', 1, ...[200, 300, 400, 300, 200].flatMap((m, k) => [metres(m, zone('V')), ...(k < 4 ? [lent(MIN)] : [])])), series: 2, pause: 3 * MIN })),
  ] },
  { id: 'allure', nom: 'Allure de course', court: 'Allure', prioritaire: true, aide: 'Apprendre par cœur le rythme du jour J.', src: [], seances: [
    s('a5-1000', '5 km : 1000 m', 'Courir à l’allure de ton 5 km.', 'Tous au même rythme.', () => repete('Allure 5 km', 5, metres(1000, zone('A5')), 2 * MIN)),
    s('a5-1600', '5 km : 1600 m', 'Tenir l’allure 5 km plus longtemps.', 'À faire dans le mois avant un 5 km.', () => repete('Allure 5 km', 3, metres(1600, zone('A5')), 3 * MIN)),
    s('a10-2000', '10 km : 2000 m', 'La séance type avant un 10 km.', 'Les quatre au même rythme.', () => repete('Allure 10 km', 4, metres(2000, zone('A10')), 2 * MIN)),
    s('a10-3000', '10 km : 3000 m', 'La plus proche d’un vrai 10 km.', 'Pars calme.', () => repete('Allure 10 km', 3, metres(3000, zone('A10')), 150)),
    s('a10-1000', '10 km : 1000 m', 'Garder le rythme la semaine de la course.', 'Court : tu dois finir avec l’envie d’en faire plus.', () => repete('Allure 10 km', 4, metres(1000, zone('A10')), 90)),
    s('a10-final', '10 km : finir vite', 'Accélérer quand ça devient dur.', 'Le dernier 1000 m est à allure 5 km.', () => autour(bloc('Allure 10 km', 1, metres(3000, zone('A10')), lent(2 * MIN), metres(2000, zone('A10')), lent(2 * MIN), metres(1000, zone('A5'))))),
    s('semi', 'Semi-marathon : 4000 m', 'Tenir l’allure semi sur de longs blocs.', 'Régulier, sans jamais dépasser l’allure.', () => repete('Allure semi', 3, metres(4000, zone('S')), 2 * MIN)),
    s('marathon', 'Marathon : 5000 m', 'Installer l’allure marathon.', 'Profites-en pour essayer boisson et ravitaillement.', () => repete('Allure marathon', 3, metres(5000, zone('M')), 3 * MIN)),
  ] },
  { id: 'cotes', nom: 'Côtes', court: 'Côtes', prioritaire: true, aide: 'À l’effort, pas à l’allure : la pente fausse la vitesse.', src: [ETUDES.barnes], seances: [
    s('cotes-courtes', 'Côtes courtes', 'Force et foulée.', 'Pente raide, départ dynamique. Redescends en marchant ou en trottinant.', () => repete('Côte', 10, temps(30, effort(9)), 90)),
    s('cotes-sprint', 'Côtes très courtes', 'Puissance, presque sans fatigue.', 'Presque à fond, avec une récupération complète.', () => repete('Côte', 8, temps(10, effort(9)), 90)),
    s('cotes-moyennes', 'Côtes d’une minute', 'Le souffle et les jambes à la fois.', 'Pente moyenne. Le dernier aussi haut que le premier.', () => repete('Côte', 8, temps(MIN, effort(8)), 2 * MIN)),
    s('cotes-longues', 'Côtes longues', 'VO2max avec moins de chocs que sur le plat.', 'Pente douce, effort régulier.', () => repete('Côte', 5, temps(3 * MIN, effort(8)), 3 * MIN)),
    s('cotes-plat', 'Côtes puis plat', 'Retrouver sa vitesse sur des jambes lourdes.', 'Choisis une côte près d’un parcours plat.', () => autour(bloc('Côte', 6, temps(45, effort(8)), lent(90)), bloc('Pause', 1, lent(3 * MIN)), bloc('Seuil sur le plat', 2, temps(5 * MIN, zone('T')), lent(90)))),
  ] },
  { id: 'fartlek', nom: 'Fartlek', court: 'Fartlek', prioritaire: true, aide: 'Du rythme au ressenti, dehors, sans regarder l’allure.', src: [], seances: [
    s('fartlek-minutes', 'Fartlek minutes', 'Une première séance rapide sans pression.', 'Vite au ressenti, puis footing.', () => autour(bloc('Fartlek', 8, temps(MIN, effort(8)), doux(90)))),
    s('fartlek-pyramide', 'Fartlek pyramide', 'Jouer avec les durées.', 'Plus c’est court, plus c’est vif.', () => suite('Fartlek', [1, 2, 3, 2, 1, 2, 1], effort(8), 90)),
    s('fartlek-321', 'Fartlek 3-2-1', 'Trois rythmes dans la même séance.', 'De plus en plus vite à mesure que ça raccourcit.', () => autour(bloc('3-2-1', 3, temps(3 * MIN, zone('T')), doux(MIN), temps(2 * MIN, zone('A10')), doux(MIN), temps(MIN, zone('I')), doux(MIN)))),
    s('fartlek-court', 'Fartlek dégressif', '20 minutes intenses, sans arrêt.', 'Les parties lentes restent du footing, pas de la marche.', () => autour(...[[90, 2], [60, 4], [30, 4], [15, 4]].map(([d, n]) => bloc(`${d} s`, n, temps(d, effort(8)), doux(d))))),
  ] },
  { id: 'vitesse', nom: 'Vitesse', court: 'Vitesse', prioritaire: true, aide: 'Très vite, avec de vraies récupérations. À garder pour des jambes fraîches.', src: [ETUDES.skovgaard], seances: [
    s('vitesse-200', 'Vitesse 200 m', 'Une foulée rapide et relâchée.', 'Récupère complètement : ce n’est pas une séance de souffle.', () => repete('200 m', 10, metres(200, zone('R')), 90)),
    s('vitesse-300', 'Vitesse 300 m', 'Tenir la vitesse un peu plus longtemps.', 'Arrête-toi dès que la foulée se dégrade.', () => repete('300 m', 6, metres(300, zone('R')), 150)),
    s('vitesse-30s', '30 s presque à fond', 'Rendre la foulée plus économique.', 'Très intense : jamais avec une douleur au mollet ou aux ischios.', () => repete('30 s', 6, temps(30, effort(9)), 3 * MIN)),
  ] },
  { id: 'test', nom: 'Tests', court: 'Tests', prioritaire: true, aide: 'Cours à fond, note ta distance ou ton temps : ta VMA et toutes tes allures se recalculent.', src: [ETUDES.modele], seances: [
    s('test-4', 'Test 4 min', 'Le plus court, facile à refaire souvent.', 'Sur piste ou terrain plat, régulier. Note la distance.', () => autour(bloc('Test', 1, temps(4 * MIN, effort(10))))),
    s('test-6', 'Test 6 min', 'La durée que la VMA se tient en moyenne.', 'Sur piste ou terrain plat, régulier. Note la distance.', () => autour(bloc('Test', 1, temps(6 * MIN, effort(10))))),
    s('test-3000', 'Test 3000 m', 'Un bon compromis pour préparer 5 et 10 km.', 'Pars régulier, accélère sur le dernier kilomètre. Note le temps.', () => autour(bloc('Test', 1, metres(3000, effort(10))))),
    s('test-5000', 'Test 5 km', 'Le plus fiable pour régler les allures d’un 10 km.', 'Comme une course. Note le temps.', () => autour(bloc('Test', 1, metres(5000, effort(10))))),
  ] },
].map((t) => ({ ...t, seances: t.seances.map((x) => ({ ...x, type: t.id, prioritaire: !!t.prioritaire })) }));
export const SEANCES_COURSE = TYPES_COURSE.flatMap((t) => t.seances);
export const seanceCourse = (cle) => SEANCES_COURSE.find((x) => x.cle === cle);

// Ce qu'on peut régler d'un doigt : 'fois' (répétitions), 'series', 'pause' (30 s entre les séries) et 'duree' (5 minutes ou 1 km, séance d'un seul tenant).
// Renvoie { blocs, valeur } avec le réglage actuel et les blocs après un pas de plus ou de moins ; blocs est null au bout ; null si le réglage n'a pas de sens ici.
const actif = (e) => ['zone', 'allure', 'effort'].includes(e.cible.genre);
export function reglage(blocs, quoi, sens = 0) {
  const travail = blocs.map((b, i) => [b, i]).filter(([b]) => b.etapes.some(actif)), poser = (i, x) => blocs.map((b, k) => (k === i ? { ...b, ...x } : b)), rendre = (valeur, i, n, min, max, x) => ({ valeur, blocs: n < min || n > max ? null : poser(i, x) });
  if (quoi === 'fois') { const l = travail.filter(([b]) => b.fois > 1).sort((a, b) => b[0].fois - a[0].fois)[0]; if (!l) return null; const n = l[0].fois + sens; return rendre(l[0].fois, l[1], n, 2, 40, { fois: n }); }
  if (quoi === 'series' || quoi === 'pause') {
    const l = travail[0]; if (travail.length !== 1 || !l[0].etapes.some((e, k) => k && !actif(e))) return null; const { series = 1, pause = 180, ...reste } = l[0];
    if (quoi === 'pause') return series < 2 ? null : rendre(pause, l[1], pause + 30 * sens, 30, 900, { pause: pause + 30 * sens });
    const n = series + sens; return { valeur: series, blocs: n < 1 || n > 6 ? null : blocs.map((b, k) => (k !== l[1] ? b : n > 1 ? { ...reste, series: n, pause } : reste)) };
  }
  const l = travail[0], e = l?.[0].etapes[0]; if (!e || !actif(e) || travail.some(([b]) => b.fois > 1) || l[0].etapes.some((x) => !actif(x))) return null;
  const t = e.mesure === 'temps', v = e.valeur + sens * (t ? 300 : 1000); return rendre(e.valeur, l[1], v, t ? 600 : 1000, t ? 10800 : 20000, { etapes: l[0].etapes.map((x, k) => (k ? x : { ...x, valeur: v })) });
}
// Un test ou une course : ce que l'athlète connaît déjà (durée ou distance), pour préremplir le calcul de VMA. null sinon.
export function resultatAttendu(x) {
  if (x.sport === 'muscu' || !/^(test|course)\b/i.test(x.titre)) return null;
  const b = x.blocs.filter((q) => q.fois === 1 && !(q.series > 1)).flatMap((q) => q.etapes).filter((e) => ['zone', 'allure', 'effort'].includes(e.cible.genre)); if (b.length !== 1 || b[0].cible.zone === 'E') return null;
  return b[0].mesure === 'temps' ? { s: b[0].valeur } : { m: b[0].valeur };
}
