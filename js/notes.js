// Notes sur 10 : une séance face à ce qui était prévu, une semaine face à ce que demande l'objectif. Calculées à l'affichage, jamais enregistrées ni envoyées.
// Barème d'usage, pas une mesure scientifique : il est dit en clair dans l'appli. Appuis : volume complet entre 80 et 120 % du prévu (repère courant des applis d'entraînement, TrainerPlan 2021) ;
// ce qui compte dans une semaine de coureur : Casado et coll., 2021, et Doherty et coll., 2020 (résumés PubMed lus le 27/12/2026). Les parts elles-mêmes (70/30, 4-2-2-2) sont des choix d'usage.
import { allureTexte, chronoPrevu, distanceTexte, nomSeance, total } from './course.js';
import { aComparer, comparer, comparerFacile, couruePour, liee, lues, reliee } from './courses.js';
import { blocsVus, familleDe, parCote, repsVisees, tenu } from './muscu.js';
import { icone } from './icones.js';
import { resultatAttendu } from './seances-course.js';
import { testTexte } from './vma.js';
import { aujourdhui, dateValide, h, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

const PRES = 0.8, LOIN = 0.5, MARGE = 0.02, DOULEUR = 4;   // une répétition un peu hors de l'allure (2 % au plus), puis nettement ; douleur : même seuil d'alerte que côté coach
export const PARTS = { rapides: 4, longue: 2, km: 2, muscu: 2 };
const moyenne = (l) => (l.length ? l.reduce((t, x) => t + x, 0) / l.length : 0), arrondi = (v) => Math.round(v * 20) / 2;   // de 0 à 1 vers une note sur 10, au demi-point
export const noteTexte = (n) => String(n).replace('.', ',');
// Entre 80 et 120 % du prévu, tout y est. En dessous, en proportion. Au-dessus, trop en faire coûte aussi, jusqu'à la moitié.
export const volume = (fait, prevu) => { const r = prevu > 0 ? fait / prevu : 0; return r < 0.8 ? r / 0.8 : r <= 1.2 ? 1 : Math.max(0.5, 1 - (r - 1.2) / 0.6); };
const horsAllure = (allure, [vite, lent]) => (allure < vite ? vite / allure - 1 : allure > lent ? allure / lent - 1 : 0);
const juste = (allure, vise) => { const e = horsAllure(allure, [Math.floor(vise[0]), Math.ceil(vise[1])]); return e <= 0 ? 1 : e <= MARGE ? PRES : LOIN; };
const pct = (r) => `${Math.round(r * 100)} %`;

const TROP_REPS = 1.5;   // répétitions : au-delà d'une fois et demie le prévu, l'excès coûte, série par série (usage). Une position tenue trop longtemps baisse la note, sans coûter d'énergie.
// { note sur 10 ou null, valeur de 0 à 1 (null : faite, mais on ne peut pas juger comment), part et volume réalisés, points: [[nom, valeur, détail]], raison, douleur }. null : rien à noter.
export function noteSeance(s, allures, couru) {
  const r = s.retour; if (r?.douleur >= DOULEUR) return { note: null, valeur: null, douleur: true, points: [], raison: 'Douleur notée : pas de note. Lever le pied est la bonne décision.' };
  if (s.sport === 'muscu') {
    if (!r?.fait) return null; let prevues = 0, faites = 0, points = 0, trop = 0, tenues = 0, juste = 0, valeur = 0;
    blocsVus(s).forEach((b, ib) => b.exos.forEach((x, ie) => { const l = r.series?.[`${ib}.${ie}`] || [], { bas, max } = repsVisees(x); for (let k = 0; k < x.series; k++) { prevues++; if (!l[k]?.fait) continue; faites++; const n = /\d+/.exec(String(l[k].reps ?? '')); const p = n && +n[0] < bas ? PRES : 1, brut = n && max ? +n[0] / max : 1, r = brut > TROP_REPS && parCote(x) ? brut / 2 : brut, frein = r > TROP_REPS ? Math.max(PRES / 2, TROP_REPS / r) : 1; points += p; juste += frein; valeur += p * frein; if (tenu(x)) tenues += Math.max(0, r - TROP_REPS); else trop += Math.max(0, r - TROP_REPS); } }));
    if (!faites) return { note: null, valeur: null, points: [], raison: 'Coche tes séries pendant la séance pour avoir une note.' };
    const v = valeur / prevues; return { note: arrondi(v), valeur: v, exces: trop ? TROP_REPS + trop / faites : 1, incomplete: faites < prevues, points: [['Séries', faites / prevues, `${faites} sur ${prevues}`], ...(points < faites ? [['Contenu des séries', points / faites, 'parfois sous le prévu']] : []), ...(trop || tenues ? [[trop ? 'Répétitions' : 'Durée tenue', juste / faites, 'bien au-dessus du prévu']] : [])], raison: '' };
  }
  if (!couru?.m) return r?.fait ? { note: null, valeur: null, part: 1, points: [], raison: '' } : null;
  const prevu = total(s, allures), auTemps = s.blocs.every((b) => b.etapes.every((e) => e.mesure === 'temps')), part = auTemps ? couru.s / prevu.s : couru.m / prevu.m, V = volume(part, 1);
  if (resultatAttendu(s)) return { note: null, valeur: 1, part, volume: V, points: [], raison: 'Un test ou une course ne se note pas : c’est le chrono qui parle.' };
  const qte = [auTemps ? 'Durée' : 'Distance', V, `${pct(part)} du prévu`];
  if (aComparer(s)) {
    const c = comparer(s, allures, couru.tours); if (!c) return { note: null, valeur: null, part, volume: V, points: [], raison: 'Répétitions non reconnues dans les tours de la montre : pas de note.' };
    const toutes = c.groupes.flatMap((g) => g.faites.map((x) => (g.vise ? juste(x.allure, g.vise) : 1))), bonnes = toutes.filter((x) => x === 1).length, Q = toutes.reduce((t, x) => t + x, 0) / c.prevues, v = 0.7 * Q + 0.3 * V, visees = c.groupes.filter((g) => g.vise).length;
    return { note: arrondi(v), valeur: v, part, volume: V, points: [['Répétitions', Q, visees && visees < c.groupes.length ? `${toutes.length} sur ${c.prevues} faites` : `${bonnes} sur ${c.prevues}${visees ? ' dans l’allure' : ''}`], qte], raison: '' };
  }
  const f = comparerFacile(s, allures, couru), A = f && (f.avis === 'vite' ? juste(f.allure, f.vise) : 1), v = f ? 0.7 * V + 0.3 * A : V;   // un footing plus lent que prévu ne coûte rien
  return { note: arrondi(v), valeur: v, part, volume: V, points: [qte, ...(f ? [['Allure facile', A, A < 1 ? 'un peu trop vite pour récupérer' : f.avis === 'lent' ? 'plus lente, sans pénalité' : 'respectée']] : [])], raison: '' };
}

// « 10 km en 36:20 le 21/03/2027 », « semi en moins de 1h25 » : ce qu'on vise, ou null si ce n'est pas écrit clairement.
export function lireObjectif(texte) {
  const t = String(texte || '').toLowerCase(), d = /\bsemi\b/.test(t) ? 21097.5 : /\bmarathon\b/.test(t) ? 42195 : (+(/(\d+(?:[.,]\d+)?)\s*km\b/.exec(t)?.[1] || '').replace(',', '.') || 0) * 1000, q = /(?:\ben|sous|moins de|<)\s*(?:les\s*)?(\d{1,3})(?:\s*(h|:|min|mn|m|'|’)\s*(\d{1,2})?(?!\d)(?::(\d{2}))?)?(?![\d:])/.exec(t); if (!d || !q || (q[2] === ':' && q[3]?.length !== 2)) return null;
  const [, a, sep, b = 0, c] = q, heures = sep === 'h' || c !== undefined || (sep === ':' && d > 15000 && +a < 6), s = heures ? +a * 3600 + +b * 60 + +(c || 0) : +a * 60 + +b, allure = (s * 1000) / d; return allure >= 150 && allure <= 600 ? { m: d, s } : null;
}
// Chrono prévu aujourd'hui sur la distance visée, d'après le dernier test. ecart en secondes : positif, il en manque.
export function formeActuelle(objectif, tests) { const o = lireObjectif(objectif), t = tests?.at(-1); if (!o || !t) return null; const s = Math.round(chronoPrevu(t.m, t.s, o.m)); return { ...o, prevu: s, ecart: s - o.s, test: t }; }

// La semaine : ce que le plan demande pour l'objectif, et ce qui est fait. Une séance d'aujourd'hui pas encore faite n'est pas comptée. courses : null si Intervals n'est pas relié. memoire : pour l'avatar, les courses telles que son carnet les a retenues.
export function noteSemaine(seances, allures, courses, lundi, jour = aujourdhui(), memoire = null) {
  const dim = plusJours(lundi, 6), l = seances.filter((s) => s.date >= lundi && s.date <= dim).sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)); if (!l.length) return null;
  const vues = l.map((s) => { const couru = s.date > jour ? null : memoire ? memoire.couru(s) : courses ? couruePour(s, seances, courses, allures) : null, n = memoire && couru && !(s.retour?.douleur >= DOULEUR) ? memoire.n(s) : noteSeance(s, allures, couru), faite = !!(couru || s.retour?.fait); return { s, couru, n, faite, due: faite || s.date < jour }; }), dues = vues.filter((x) => x.due);
  // Une longue avec un vrai bloc rapide compte des deux côtés. Des foulées de quelques secondes ne font pas une séance rapide. La kiné ne se note pas.
  const est = { muscu: (s) => s.sport === 'muscu' && familleDe(s) !== 'kine', rapides: (s) => s.sport === 'course' && !!(resultatAttendu(s) || aComparer(s)), longue: (s) => s.sport === 'course' && /^(sortie )?longue\b/i.test(s.titre) };
  const lignes = [], ajouter = (k, nom) => { const tout = vues.filter((x) => est[k](x.s)), d = tout.filter((x) => x.due && !x.n?.douleur), valeur = (x) => (k === 'longue' ? x.n?.volume : x.n?.valeur) ?? null, manque = d.some((x) => !x.faite), l = d.filter((x) => manque || valeur(x) !== null); if (tout.length) lignes.push({ k, nom, v: l.length ? moyenne(l.map((x) => (x.faite ? valeur(x) ?? 1 : 0))) : null, dit: `${tout.filter((x) => x.faite).length} sur ${tout.length}${k !== 'muscu' ? '' : d.some((x) => x.faite && x.n?.incomplete && x.n.valeur < 0.8) ? ', séries manquantes' : d.some((x) => x.faite && x.n?.exces > 1) ? ', trop de répétitions' : ''}${d.length && !l.length ? ', sans détail' : ''}` }); };
  ajouter('rapides', 'Séances rapides'); ajouter('longue', 'Sortie longue');
  const debut = seances.map((s) => s.date).sort()[0];   // les courses d'avant le début du plan ne passent pas pour du trop
  // Chaque course compte dans la semaine de sa séance ; une sortie en plus, à sa date. Une séance sans montre compte pour ce qui était prévu, une séance avec douleur ne compte pas. Au temps, c'est la part de la durée qui compte.
  const runs = vues.filter((x) => x.s.sport === 'course').map((x) => ({ ...x, m: total(x.s, allures).m })), prevues = seances.filter((s) => s.sport === 'course'), somme = (q, f) => q.reduce((t, x) => t + f(x), 0), jugees0 = runs.filter((x) => x.due && !x.n?.douleur);
  const enPlus = memoire ? memoire.enPlus(lundi).map((m) => ({ m })) : (courses || []).filter((c) => c.d >= lundi && c.d <= dim && c.d >= debut && !liee(c, prevues) && !prevues.some((s) => s.date === c.d)), vraimentEnPlus = [...enPlus];
  for (const x of runs) if (x.faite && !x.couru) { const i = enPlus.findIndex((c) => Math.abs(c.m / x.m - 1) <= 0.2); if (i >= 0) enPlus.splice(i, 1); }   // notée à la main, et une sortie de même longueur un autre jour : c'est la même
  const plus = somme(enPlus, (c) => c.m), prevus = somme(runs, (x) => x.m), dus = somme(jugees0, (x) => x.m), aLaMain = (q) => somme(q, (x) => (x.faite && !x.couru ? x.m : 0));
  const comptes = plus + aLaMain(jugees0) + somme(jugees0, (x) => (x.couru ? x.m * x.n.part : 0)), faits = plus + aLaMain(runs) + somme(runs, (x) => x.couru?.m || 0);
  if (prevus) lignes.push({ k: 'km', nom: 'Kilomètres', v: dus ? volume(comptes, dus) : null, trop: comptes > dus, ratio: dus ? comptes / dus : 0, duPlan: dus ? (comptes - plus) / dus : 0, dit: `${distanceTexte(faits).replace(' km', '')} sur ${distanceTexte(prevus)}` });
  ajouter('muscu', 'Muscu');
  const jugees = lignes.filter((x) => x.v !== null), poids = jugees.reduce((t, x) => t + PARTS[x.k], 0), finie = jour > dim || vues.every((x) => x.faite);
  return { note: poids ? arrondi(jugees.reduce((t, x) => t + x.v * PARTS[x.k], 0) / poids) : null, lignes, vues, finie, enPlus: vraimentEnPlus, reste: vues.filter((x) => !x.due), faible: jugees.filter((x) => x.v < 0.8).sort((a, b) => (1 - b.v) * PARTS[b.k] - (1 - a.v) * PARTS[a.k])[0] || null };
}

// ---------- Affichage ----------
const jauge = (v) => { const i = h('i'); i.style.width = `${Math.round((v || 0) * 100)}%`; return h('span', { class: 'jauge', 'aria-hidden': 'true' }, i); };
const besoin = (nom, v, dit) => h('div', { class: 'besoin' }, h('span', {}, nom), h('small', {}, dit), jauge(v));
const chiffre = (n) => h('b', { class: 'note' }, noteTexte(n), h('small', {}, '/10'));
export function carteNote(n) {
  if (!n || (n.note === null && !n.raison)) return null; if (n.note === null) return h('p', { class: 'aide sans-note' }, n.raison);
  return h('section', { class: 'carte notee' }, h('div', { class: 'tete-note' }, h('h2', {}, 'Ta note'), chiffre(n.note)), n.points.map(([nom, v, dit]) => besoin(nom, v, dit)));
}
const CONSEILS = { rapides: 'les séances rapides, dans l’allure prévue', longue: 'la sortie longue', km: 'les kilomètres faciles', muscu: 'la muscu' };
const chronoTexte = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${allureTexte(s % 3600).padStart(5, '0')}` : allureTexte(s));
function phrase(S, prochaine, passee) {
  if (S.note === null) return S.vues.some((x) => x.due) ? 'Rien à noter : douleur, ou détail inconnu.' : 'La note arrive après ta première séance.';
  if (!S.finie && prochaine) return `Encore ${S.reste.length} séance${S.reste.length > 1 ? 's' : ''}. ${S.reste.length > 1 ? 'La prochaine' : 'C’est'} : ${prochaine}.`;
  return S.faible ? S.faible.trop ? 'Plus de kilomètres que prévu : garde de la fraîcheur.' : `${passee ? 'Ce qui a manqué' : 'À soigner la semaine prochaine'} : ${CONSEILS[S.faible.k]}.` : 'Tout ce qu’il fallait pour ton objectif y est.';
}
// Carte « Ta semaine » de l'écran Progrès, avec les semaines d'avant.
export function carteSemaine(E, a, ouvrir) {
  if (!E.seances.length) return null; const jour = aujourdhui(), ici = lundiDe(jour), debut = lundiDe(E.seances.map((s) => s.date).sort()[0]), courses = E.direct && reliee() ? lues() : null, F = formeActuelle(a?.objectif, a?.tests); if (debut > ici) return null;
  const ecrite = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(a?.objectif || ''), but = E.seances.filter((s) => s.date >= jour && s.sport === 'course' && /^course\b/i.test(s.titre)).sort((x, y) => x.date.localeCompare(y.date))[0], le = ecrite ? `${ecrite[3]}-${ecrite[2].padStart(2, '0')}-${ecrite[1].padStart(2, '0')}` : but?.date, J = dateValide(le) ? Math.round((lireDate(le) - lireDate(jour)) / 864e5) : 0, corps = h('div'); let lundi = ici;
  const fleche = (sens, nom) => h('button', { class: 'rond', 'aria-label': nom, onclick: () => { lundi = plusJours(lundi, 7 * sens); montrer(); } }, icone(sens < 0 ? 'gauche' : 'droite')), avant = fleche(-1, 'Semaine d’avant'), apres = fleche(1, 'Semaine d’après'), titre = h('h2');
  function montrer() {
    const S = noteSemaine(E.seances, E.allures, courses, lundi, jour); avant.disabled = lundi <= debut; apres.disabled = lundi >= ici; titre.textContent = lundi === ici ? 'Ta semaine' : `Semaine du ${jourTexte(lundi).replace(/^\S+ /, '')}`;
    corps.replaceChildren(...(S ? [h('div', { class: 'valeur' }, S.note === null ? h('b', {}, '–') : chiffre(S.note), h('small', {}, phrase(S, S.reste[0] && `${nomSeance(S.reste[0].s, E.allures)}, ${S.reste[0].s.date === jour ? 'aujourd’hui' : jourTexte(S.reste[0].s.date).split(' ')[0]}`, lundi < ici))),
      h('div', { class: 'besoins' }, S.lignes.map((x) => besoin(x.nom, x.v, x.dit))),
      h('details', { class: 'chiffres-lus' }, h('summary', {}, 'Séance par séance'), h('div', { class: 'une-a-une' }, S.vues.map((x) => h('button', { onclick: () => ouvrir(x.s) }, h('small', {}, jourTexte(x.s.date).slice(0, 3)), h('span', {}, nomSeance(x.s, E.allures)), h('b', {}, x.n?.note != null ? noteTexte(x.n.note) : x.faite ? 'faite' : x.due ? 'manquée' : 'à venir')))))] : [h('p', { class: 'vide' }, 'Aucune séance prévue cette semaine-là.')]));
  }
  montrer();
  return h('section', { class: 'carte semaine-notee course' }, h('div', { class: 'tete-note' }, titre, h('span', {}, avant, apres)), corps,
    F && h('div', { class: 'vers-objectif' }, h('small', {}, `Objectif : ${F.m === 21097.5 ? 'semi' : F.m === 42195 ? 'marathon' : distanceTexte(F.m).replace(',0', '')} en ${chronoTexte(F.s)}${J > 0 ? ` le ${jourTexte(le).replace(/^\S+ /, '')}, dans ${J} jour${J > 1 ? 's' : ''}` : ''}`), h('b', {}, `Ta forme du jour : environ ${chronoTexte(F.prevu)}`), h('small', {}, F.ecart > 0 ? `Encore ${F.ecart >= 90 ? chronoTexte(F.ecart) : `${F.ecart} s`} à gagner. ` : 'Tu es dans le temps. ', `Estimé d’après ton dernier test : ${testTexte(F.test)}.`)),
    h('details', { class: 'chiffres-lus' }, h('summary', {}, 'Comment c’est noté ?'),
      h('p', {}, 'Une semaine à 10, c’est tout ce que ton plan demande pour l’objectif. Les séances rapides comptent double. Sortie longue, kilomètres et muscu comptent autant l’un que l’autre.'),
      h('p', {}, 'Une séance : les répétitions dans l’allure et la distance pour le fractionné ; la distance ou la durée, et une allure assez facile, pour un footing ; les séries faites pour la muscu. En faire beaucoup trop enlève aussi des points.'),
      h('p', {}, 'C’est un repère d’entraîneur, pas une mesure. Une séance avec une douleur de 4 sur 10 ou plus ne compte pas : ne force jamais pour la note.'),
      h('p', {}, h('a', { href: 'https://doi.org/10.1519/JSC.0000000000003176', target: '_blank', rel: 'noopener' }, 'Casado et coll., 2021'), ' : chez 85 coureurs de haut niveau, le kilométrage total, les footings, le seuil et les fractions courtes vont avec les meilleurs chronos.'),
      h('p', {}, h('a', { href: 'https://doi.org/10.1016/j.jsams.2019.09.013', target: '_blank', rel: 'noopener' }, 'Doherty et coll., 2020'), ' : 85 études sur marathon, plus de kilomètres par semaine et des sorties longues plus longues vont avec de meilleurs temps.')));
}
