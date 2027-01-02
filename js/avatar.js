// L'avatar grandit avec les progrès de la personne, comparée à elle-même : jamais à un chrono ou une charge dans l'absolu. Calculs seulement, l'écran est dans ecran-avatar.js.
// Barème de jeu, choisi pour récompenser le plan suivi : rien de scientifique. Un excès net coûte, le repos prévu et l'arrêt pour douleur ne coûtent rien.
import { alluresDepuis } from './course.js';
import { lireObjectif, noteSeance, noteSemaine } from './notes.js';
import { testTexte } from './vma.js';
import { blocsVus, cleExo, familleDe } from './muscu.js';
import { charges } from './progres.js';
import { resultatAttendu } from './seances-course.js';
import { annulee, annuler, carnetVide, enchainer, ligneCharge, ligneGravure, ligneJour, plusTard, rareteDe, SEMAINE, texte as t } from './carnet.js';
import { COLLECTION, GESTES, objet, RARETES, seDegrade } from './collection.js';
import { quetes, toutes } from './quetes.js';
import { aujourdhui, dateValide, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

export const GAINS = { seance: 100, faite: 70, kine: 40, douleur: 50, resultat: 150, semaineForte: SEMAINE.forte, semaine: SEMAINE.bonne, trop: SEMAINE.trop, plancher: -60 };
const BONNE = 80, PAR_CARTE = 4, PAR_RARE = 2, TROP = 1.2, TROP_SEMAINE = 1.3, TROP_SERIES = 1.5, PREPARATION = 8, FORCE = 5, LONGUE = 26, ATTENTE = 7, SANS_MONTRE = 21, ABUS = 50, CONFIRME = 0.5;   // une carte toutes les 4 séances bien faites, une rare toutes les 2 semaines à 8 ou plus ; au-delà de 120 % du prévu, l'excès coûte
export const FORMES = [[1, 'Éveil'], [5, 'Étincelle'], [10, 'Braise'], [20, 'Foudre'], [35, 'Tempête'], [50, 'Nova']].map(([n, nom], i) => ({ i, n, nom }));

// ---------- Niveaux ----------
const cout = (n) => 200 + 40 * (n - 1);   // énergie pour passer du niveau n au suivant
export function niveau(energie) { let n = 1, reste = Math.max(0, Math.round(energie)); while (reste >= cout(n) && n < 999) { reste -= cout(n); n++; } return { n, dans: reste, pour: cout(n) }; }
export const seuil = (n) => { let t = 0; for (let k = 1; k < n; k++) t += cout(k); return t; };
export const forme = (n) => FORMES.filter((f) => f.n <= n).at(-1), prochaine = (n) => FORMES.find((f) => f.n > n) || null;

// ---------- Ce que rapporte une séance ----------
const excesDe = (n) => Math.max(0, (n?.part || 0) - TROP, (n?.exces || 0) - TROP_SERIES) * 200;
export function gainSeance({ s, n, faite }) {
  if (!faite) return 0; if (n?.douleur) return GAINS.douleur; if (s.sport === 'muscu' && familleDe(s) === 'kine') return GAINS.kine;
  const trop = excesDe(n), base = s.sport === 'course' && resultatAttendu(s) ? GAINS.resultat : n?.valeur == null ? GAINS.faite : GAINS.seance * n.valeur;
  return Math.max(GAINS.plancher, Math.round(base - trop));
}
// Une séance ne rapporte que validée : à la main par la personne, ou par une course retrouvée chez Intervals qui en fait au moins la moitié (usage). Un petit tour le même jour ne valide rien ; notée à la main, la séance compte avec sa course, même courte.
export const confirmee = (s, f) => !!f?.[1] && (!!s.retour?.fait || f[3] >= CONFIRME);
const aLaMain = (seances) => seances.filter((s) => s.retour?.fait);
const genre = (s) => (s.sport === 'course' ? 'j' : familleDe(s) === 'kine' ? 'k' : 'h');

// Refait les comptes. D'abord noter ce que la montre montre aujourd'hui, puis tout recalculer d'après le plan et ces observations : deux appareils qui ont la même chose sous les yeux arrivent au même résultat, quel que soit leur passé.
// Ce qui n'est plus dans le plan garde la valeur du carnet.
// E : { id, seances, allures, tests, objectif, reliee (courses lues chez Intervals), courses (null si pas encore lues aujourd'hui), lu (moment de cette lecture), depuis (premier jour où les courses sont lisibles), relu (premier jour que tout appareil vient de relire) }
export function tenirCarnet(E, avant, jour = aujourdhui()) {
  const K = structuredClone(avant?.de === E.id ? avant : { ...carnetVide(), de: E.id }); if (!E.seances.length) return K;
  const debut = lundiDe(E.seances.map((s) => s.date).sort()[0]), connues = new Map(E.seances.map((s) => [s.id, s])), lundis = []; for (let l = debut; l <= jour; l = plusJours(l, 7)) lundis.push(l);
  if (E.courses) observer(E, K, lundis, jour); const lie = E.reliee || Object.keys(K.p).length > 0, patient = plusJours(jour, -ATTENTE), demain = plusJours(jour, 1);
  const poser = (o, k, v, n = 3) => { if (!o[k] || v.some((x, i) => x !== o[k][i])) o[k] = [...v.slice(0, n), (o[k]?.[3] || 0) + 1, ...v.slice(n + 1)]; };
  const { memoire } = souvenirs(K, connues, (k) => poser(K.c, k, [0, K.c[k][1], K.c[k][2]])), luApres = (l, d) => !!K.p[l] && K.p[l][0].slice(0, 10) >= d, vues = new Set();
  const reste = (l) => Object.keys(K.c).some((k) => K.c[k][2] === l && !connues.has(k));
  for (const l of Object.keys(K.w)) if (l < debut && K.w[l][1] !== null && !reste(l)) semaine(l, null, 0);   // tout le début du plan a été déplacé
  for (const lundi of lundis) {
    const S = noteSemaine(E.seances, E.allures, null, lundi, jour, memoire), suivant = plusJours(lundi, 7), finie = suivant <= jour; let attend = false;
    if (!S) { if (K.w[lundi] && !reste(lundi)) semaine(lundi, null, 0); continue; }   // vidée : ses séances ont été déplacées ; retirées du plan, elles gardent ce qu'elles ont rapporté
    for (const x of S.vues) {   // une course notée à la main attend une lecture de la montre faite un autre jour, une semaine au plus
      const { s } = x, la = K.c[s.id]; vues.add(s.id); if (s.sport === 'course' && !x.couru && x.faite && lie && !la && s.date > patient && !luApres(lundi, plusJours(s.date, 1))) { attend = true; continue; }
      // Séance de demain déjà comptée par un appareil qui, sous un autre fuseau, est déjà demain (il l'a noté) : jugée comme lui, sinon les deux se contrediraient sans fin. Sans cette note, elle a simplement été reportée.
      if (x.faite && (lundi === jour || (x.couru && s.date === jour))) annuler(K, ligneJour(s), true);
      if (x.faite || la) poser(K.c, s.id, [gainSeance(la && s.date === demain && annulee(K, ligneJour(s)) ? vueDe(s, lundi) : x), genre(s), lundi]);
    }
    // Le bilan tombe le lundi : jusque-là, un excès peut encore tout changer. Il attend d'avoir lu la montre après la fin de la semaine, sauf si tout est noté à la main depuis assez longtemps, si la montre n'est plus reliée depuis trois semaines, ou si la semaine est trop vieille pour être encore lue.
    if (!finie || attend || (lie && plusJours(lundi, 6) >= (E.depuis || '') && !luApres(lundi, suivant) && (plusJours(lundi, 6) > patient || (S.vues.some((x) => x.s.sport === 'course' && !x.faite) && (E.reliee || plusJours(lundi, 6) > plusJours(jour, -SANS_MONTRE)))))) continue;
    // Une sortie hors du plan peut coûter (trop de kilomètres), jamais remplacer une séance prévue : le bilan garde la note la plus basse, avec ou sans elle.
    const seule = S.enPlus.length ? noteSemaine(E.seances, E.allures, null, lundi, jour, { ...memoire, enPlus: () => [] })?.note ?? null : S.note;
    semaine(lundi, S.note === null || seule === null ? seule : Math.min(S.note, seule), (S.lignes.find((x) => x.k === 'km')?.ratio || 0) > TROP_SEMAINE ? 2 : S.vues.some((x) => x.faite && !x.n?.douleur && excesDe(x.n) >= ABUS) ? 1 : 0);
  }
  function semaine(l, note, q) { const w = K.w[l]; if (!w || w[1] !== note || (w[4] || 0) !== q) K.w[l] = [0, note, 0, (w?.[3] || 0) + 1, q]; }
  function vueDe(s, l) { return noteSemaine(E.seances, E.allures, null, l, demain, memoire).vues.find((x) => x.s === s); }
  for (const s of E.seances) if (!vues.has(s.id) && K.c[s.id]) { const l = lundiDe(s.date); poser(K.c, s.id, [l === demain && annulee(K, ligneJour(s)) ? gainSeance(vueDe(s, l)) : 0, genre(s), l]); }   // remise à plus tard
  K.w = enchainer(K.w); for (const o of ['c', 'f', 'p']) K[o] = Object.fromEntries(Object.keys(K[o]).sort().map((k) => [k, K[o][k]]));
  { // Charge de départ notée autrefois d'après une séance encore au plan mais jamais validée : oubliée.
    const bons = new Set(charges(aLaMain(E.seances), true).flatMap((e) => e.l.map((p) => `${refDe(e)}§${p.d}`))), libres = E.seances.filter((s) => s.sport === 'muscu' && !s.retour?.fait);   // même si ses séries ont été effacées depuis
    for (const k of Object.keys(K.b)) if (!bons.has(`${k}§${K.b[k][0]}`) && libres.some((s) => s.date === K.b[k][0] && blocsVus(s).some((b) => (b.exos || []).some((x) => k.startsWith(`${cleExo(x)}|`))))) { annuler(K, ligneCharge(k, K.b[k]), true); delete K.b[k]; } }
  for (const e of charges(aLaMain(E.seances), true)) { const p = e.l[0], k = refDe(e), la = K.b[k]; if (!(p?.v > 0) || (la && p.d > la[0])) continue; if (la && p.d === la[0] && p.v !== la[1]) annuler(K, ligneCharge(k, la), true); K.b[k] = [p.d, p.v]; annuler(K, ligneCharge(k, K.b[k]), false); }
  { const but = butDe(E.objectif); if (K.v[0] !== but) K.v = change(K.v, but, avant?.de === E.id ? jour : debut); }   // un objectif choisi, ou repris, aujourd'hui ne récompense pas un ancien chrono
  for (const [cle, long] of new Map(recompenses(E, K, memoire, jour))) { const texte = t(long || '', 80), neuve = K.o[cle] === undefined; if (neuve) annuler(K, cle, false); K.o[cle] ??= ''; if (texte && (neuve || !K.o[cle]) && K.g[cle] !== texte) { if (K.g[cle]) annuler(K, ligneGravure(cle, K.g[cle]), true); K.g[cle] = texte; annuler(K, ligneGravure(cle, texte), false); } }
  for (const k of Object.keys(K.o)) if (k.startsWith('q:') && !K.o[k] && quetes(E, memoire, k.slice(2), jour).some((q) => q.id === 'dose' && q.etat === 'ratee')) { delete K.o[k]; annuler(K, k, true); }   // une sortie arrivée après coup dépasse la dose : la carte pas encore retournée repart. Les autres quêtes peuvent changer si la semaine d'avant est corrigée : elles ne reprennent rien
  K.haut = Math.max(K.haut, niveau(energie(K)).n); return K;
}
// Ce que le carnet sait des séances, dans la forme attendue par noteSemaine. connues : séances du plan ; doublon : appelé pour une séance retirée dont la course a déjà été comptée ailleurs.
export function souvenirs(K, connues, doublon) {
  // Une même course ne paie qu'une fois, même si la séance a été retirée puis refaite : pour la séance encore au plan, puis pour la dernière lue.
  const prises = new Set(), courues = new Set(), auPlan = new Set(); for (const k of Object.keys(K.f).filter((k) => K.f[k][1]).sort((a, b) => connues.has(b) - connues.has(a) || (K.f[a][0] < K.f[b][0] ? 1 : K.f[a][0] > K.f[b][0] ? -1 : a < b ? -1 : 1))) {
    const ids = K.f[k][1].split(','); if (connues.has(k)) ids.forEach((x) => auPlan.add(x)); if (connues.has(k) ? !confirmee(connues.get(k), K.f[k]) : !K.c[k]?.[0]) continue;   // ne rapporte rien : elle ne prend pas la course à une autre
    if (!ids.some((x) => prises.has(x))) { courues.add(k); ids.forEach((x) => prises.add(x)); } else if (!connues.has(k) && K.c[k]?.[0]) doublon?.(k);
  }
  const memoire = { couru: (s) => (courues.has(s.id) ? { m: 0 } : null), n: (s) => { const f = K.f[s.id]; return { valeur: f[2], part: f[3], volume: f[4] }; }, enPlus: (l) => (K.p[l] || []).slice(1).filter(([, , x]) => !x || !auPlan.has(x)).map(([, m]) => m) };
  return { memoire, courues };
}
// Ce que montre une lecture d'Intervals, pour chaque séance passée et chaque semaine. Chaque appareil relit au moins les 20 jours d'avant sa dernière lecture : une observation faite dans ces 20 jours peut donc être corrigée par toute lecture plus récente.
// Plus loin, un vieux souvenir ne vaut pas mieux qu'un autre : on ajoute seulement ce qui manque, et une course n'est jamais retirée.
function observer(E, K, lundis, jour) {
  const lecture = E.lu || jour, relu = E.relu || '', depuis = E.depuis || '', quand = (d) => d.slice(0, 10), date = (d) => (d && lecture <= d ? plusTard(d) : lecture), assez = (d) => lecture >= d.split('+')[0], rond = (x) => Math.round(x * 1e4) / 1e4;
  const fiable = (d, la) => d >= relu || quand(la[0]) <= plusJours(d, 20), vieux = new Set(E.courses.filter((c) => c.a || c.d < E.relues).map((c) => c.id)), neuve = (la) => lecture > la[0].split('+')[0];
  const demain = plusJours(jour, 1), jourDe = new Map(E.courses.map((c) => [c.id, c.d])), relue = (ids) => ids.every((x) => jourDe.get(x) >= E.relues);   // vraiment relue chez Intervals la dernière fois, et non gardée d'une lecture d'avant : une course effacée ne revient pas par un vieux souvenir
  const noter = (s, couru) => {
    const d = couru ? [s.date, ...couru.ids.map((x) => jourDe.get(x))].sort()[0] : s.date;   // course faite un autre jour que prévu : le plus ancien des deux décide si la lecture est sûre
    const la = K.f[s.id]; if (s.date < depuis || (la ? !assez(la[0]) : !couru && (s.date < relu || s.date > jour))) return; let v = ['', null, 0, 0];
    if (couru) { const n = noteSeance({ ...s, retour: null }, E.allures, couru); v = [couru.ids.join(','), n?.valeur == null ? null : rond(Math.min(1, n.valeur)), rond(Math.min(20, n?.part || 0)), rond(Math.min(1, n?.volume || 0))]; }
    if (la) { const memes = la[1] === v[0]; if (couru && memes && la[2] !== null && v[3] === la[4] && (couru.ids.some((x) => vieux.has(x)) || (v[1] === null && !couru.tours.some(Boolean)))) v = la.slice(1);   // tours pas relus cette fois et volume inchangé : le jugement déjà porté reste, sinon deux appareils se corrigeraient sans fin
      if (v.every((x, i) => x === la[i + 1]) ? d < relu || !neuve(la) : !(couru ? (la[1] || E.relues === undefined ? fiable(d, la) : d >= relu || relue(couru.ids)) : d >= relu) && !(memes && la[2] === null)) return; }
    K.f[s.id] = [date(la?.[0]), ...v];
  };
  const parSemaine = new Map(); for (const s of E.seances) if (s.sport === 'course') { const l = lundiDe(s.date); parSemaine.set(l, [...(parSemaine.get(l) || []), s]); if (s.date > jour && K.f[s.id]?.[1] && !(s.date === demain && annulee(K, ligneJour(s)))) noter(s, null); }   // séance remise à plus tard ; une course de demain, elle, a été vue par un appareil où l'on est déjà demain
 // Sorties en plus notées sans leur identifiant (première version de l'avatar) : retrouvées quand une seule course correspond.
  for (const l of Object.keys(K.p)) if (K.p[l].slice(1).some((x) => !x[2])) { const v = K.p[l].slice(1).map((x) => { const c = x[2] ? [] : E.courses.filter((c) => c.d === plusJours(l, x[0]) && c.m === x[1]); return c.length === 1 ? [...x.slice(0, 2), c[0].id] : x; }); if (JSON.stringify(v) !== JSON.stringify(K.p[l].slice(1))) K.p[l] = [plusTard(K.p[l][0]), ...v]; }
  // Une semaine close n'est rouverte que s'il y a du nouveau : une course jamais notée, ou une séance sans course alors qu'il y en a une ce jour-là ou reliée à elle.
  const notees = new Set([...Object.values(K.f).flatMap((v) => v[1].split(',')), ...Object.values(K.p).flatMap((v) => v.slice(1).map((x) => x[2]))]), jours = new Set(E.courses.map((c) => c.d)), liens = new Set(E.courses.map((c) => c.ev).filter(Boolean)), neuves = new Set(E.courses.filter((c) => !notees.has(c.id)).map((c) => lundiDe(c.d)));
  const calme = (l) => !neuves.has(l) && (parSemaine.get(l) || []).every((s) => K.f[s.id]?.[1] || (!jours.has(s.date) && !liens.has(String(s.intervals?.id || ''))));
  for (const l of lundis) {
    const la = K.p[l], dim = plusJours(l, 6); if (dim < depuis) continue; if (la && dim < relu && quand(la[0]) > plusJours(l, 26) && calme(l)) continue;   // semaine close : rien à y apprendre
    const S = noteSemaine(E.seances, E.allures, E.courses, l, jour); if (!S) continue; for (const x of S.vues) if (x.s.sport === 'course' && x.s.date <= jour) noter(x.s, x.couru); if (l < depuis || (la && !assez(la[0]))) continue;
    const sur = ([i]) => !la || fiable(plusJours(l, i), la), tardive = (x) => relue([x[2]]) && !la.slice(1).some((y) => (y[2] ? y[2] === x[2] : y[0] === x[0] && y[1] === x[1])), v = [...(la || []).slice(1).filter((x) => !sur(x) || (x[2] && plusJours(l, x[0]) === demain && !jourDe.has(x[2]))), ...S.enPlus.map((c) => [(lireDate(c.d).getDay() + 6) % 7, c.m, c.id]).filter((x) => sur(x) || tardive(x))].sort((a, b) => a[0] - b[0] || a[1] - b[1] || (String(a[2]) < String(b[2]) ? -1 : 1)).slice(0, 29);
    if (!la || JSON.stringify(v) !== JSON.stringify(la.slice(1)) || (neuve(la) && (dim >= relu || quand(la[0]) <= dim))) K.p[l] = [date(la?.[0]), ...v];
  }
}
// Objectif changé dans la fiche : la date compte tout de suite, même si l'avatar n'est pas ouvert entre-temps.
export const daterObjectif = (K, objectif, jour = aujourdhui()) => (K.v[0] !== butDe(objectif) ? { ...K, v: change(K.v, butDe(objectif), jour) } : K);
function change(v, but, jour) { const n = v[1] ? (v[2] || 0) + 1 : 0; return n ? [but, jour, n] : [but, jour]; }
// Le même, dans l'ensemble des carnets : la date est notée même si cette personne n'a pas encore d'avatar.
// maj : date du programme qui apporte l'objectif, la même sur tous les appareils quel que soit le jour où ils le reçoivent.
export function viser(carnets, id, objectif, jour = aujourdhui(), maj = '') {
  const K = carnets?.[id] || { ...carnetVide(), de: id }, du = String(maj || '').slice(0, 10), d = dateValide(du) ? [du, K.v[1]].sort().at(-1) : jour; return { ...carnets, [id]: daterObjectif(K, objectif, d < jour ? d : jour) };
}
const QUETES_DEPUIS = '2026-12-28';   // première semaine où les quêtes sont affichées : avant, personne ne pouvait les suivre
const refDe = (e) => t(`${e.exo}|${e.unite || ''}`, 70), butDe = (objectif) => { const b = lireObjectif(objectif); return b ? `${b.m}-${b.s}` : ''; };
export const energie = (K) => [...Object.values(K.c), ...Object.values(K.w)].reduce((s, v) => s + v[0], 0);
// Un niveau atteint reste acquis : après un excès, la barre recule sans jamais repasser dessous.
export function etatAvatar(K) {
  const e = energie(K), brut = niveau(e), N = brut.n >= K.haut ? brut : { n: K.haut, dans: 0, pour: cout(K.haut) }, manque = seuil(N.n + 1) - e, de = (g) => Object.values(K.c).filter((v) => v[1] === g).reduce((s, v) => s + Math.max(0, v[0]), 0), semaines = Object.keys(K.w).sort();
  return { energie: e, ...N, manque, forme: forme(N.n), suivante: prochaine(N.n), jambes: muscle(de('j')), haut: muscle(de('h')), serie: K.w[semaines.at(-1)]?.[2] || 0, record: Math.max(0, ...Object.values(K.w).map((v) => v[2])), aOuvrir: Object.keys(K.o).filter((k) => !K.o[k]) };
}
const muscle = (e) => 1 - Math.exp(-Math.max(0, e) / 5000);   // de 0 à 1 : vite au début, puis de plus en plus lentement, comme en vrai

// ---------- Récompenses : [clé, gravure] ----------
export { rareteDe };
export function recompenses(E, K, memoire = souvenirs(K, new Map(E.seances.map((s) => [s.id, s]))).memoire, jour = aujourdhui()) {
  const l = [], semaines = Object.keys(K.w).sort(), bonnes = Object.values(K.c).filter((v) => v[0] >= BONNE).length;
  for (let k = 1; k <= Math.floor(bonnes / PAR_CARTE); k++) l.push([`s:${k}`]);
  let fortes = 0, mois = 0; for (const d of semaines) { const [e, n, s, , q] = K.w[d]; if (e > 0 && n >= 8 && !q && ++fortes % PAR_RARE === 0) l.push([`w:${fortes / PAR_RARE}`]); if (e > 0 && s && s % 4 === 0) l.push([`m:${++mois}`]); if (e > 0 && s && s % LONGUE === 0) l.push([`u:serie${s}`, `${s} semaines solides d’affilée`]); }
  for (const d of semaines) if (d >= QUETES_DEPUIS && toutes(quetes(E, memoire, d, jour))) l.push([`q:${d}`]);
  for (const e of charges(aLaMain(E.seances), true)) { const depart = K.b[refDe(e)]?.[1] ?? e.l[0]?.v, mieux = Math.max(...e.l.map((p) => p.v)); if (depart > 0) for (let p = 1; p <= Math.min(10, Math.floor((mieux / depart - 1) * 10 + 1e-9)); p++) l.push([`c:${t(e.exo, 60)}:${p}`, `${e.nom} : +${p * 10} % depuis le début`]); if (depart > 0 && mieux / depart >= 1 + FORCE / 10 - 1e-9) l.push([`f:${t(e.exo, 60)}`, `${e.nom} : +${FORCE * 10} % depuis le début`]); }
  // Une seule carte par chrono : corriger une semaine ou l'objectif après coup n'en donne pas une deuxième.
  let record = 0; const deja = (k) => K.o[k] !== undefined, premier = Object.keys(K.o).find((k) => k.startsWith('t0:')), payes = new Set(), avant = (d) => Object.keys(K.o).some((k) => /^[tl]:/.test(k) && k.split(':')[1] <= d), but = lireObjectif(E.objectif), debut = K.v[0] && K.v[0] === butDe(E.objectif) ? K.v[1] : E.seances.map((s) => s.date).sort()[0] || '9';
  for (const x of [...(E.tests || [])].filter((q) => dateValide(q.le)).sort((a, b) => a.le.localeCompare(b.le))) {
    const v = 3600 / alluresDepuis(x.m, x.s).V, notes = semaines.filter((d) => d < x.le && d >= plusJours(x.le, -7 * PREPARATION)).map((d) => K.w[d][1]).filter((n) => n !== null), dit = `${testTexte(x)}, le ${jourTexte(x.le).replace(/^\S+ /, '')} ${x.le.slice(0, 4)}`;
    if (!record) { if ((!premier || premier === `t0:${x.le}`) && !avant(x.le)) { l.push([`t0:${x.le}`, dit]); payes.add(x.le); } } else if (v > record * 1.003 && !deja(`t0:${x.le}`) && !payes.has(x.le)) l.push([`${deja(`t:${x.le}`) ? 't' : deja(`l:${x.le}`) ? 'l' : notes.length >= 4 && notes.reduce((a, b) => a + b, 0) / notes.length >= 7 ? 'l' : 't'}:${x.le}`, dit]), payes.add(x.le);
    if (but && x.le >= debut && Math.abs(x.m / but.m - 1) <= 0.02 && x.s <= but.s) l.push([`u:${x.le}`, dit]);
    record = Math.max(record, v);
  }
  return l;
}
export function pourquoi(cle) {
  const [k, a] = cle.split(':'); return { s: () => `${a * PAR_CARTE} séances bien faites`, q: () => 'Toutes les quêtes d’une semaine', w: () => `${a * PAR_RARE} semaines à 8 ou plus`, m: () => 'Quatre semaines solides d’affilée', c: () => 'Tu es plus fort qu’à tes débuts', f: () => 'Moitié plus fort qu’à tes débuts', t0: () => 'Ton premier test', t: () => 'Ton meilleur chrono', l: () => 'Record battu après une vraie préparation', u: () => (a.startsWith('serie') ? 'Une demi-année solide' : 'Objectif atteint') }[k]?.() || '';
}

// ---------- Tirage : la rareté se mérite, seul l'objet est une surprise. Même carte, même objet sur tous les appareils. ----------
const hasard = (texte) => { let a = 2166136261; for (let i = 0; i < texte.length; i++) a = Math.imul(a ^ texte.charCodeAt(i), 16777619) >>> 0; a ^= a >>> 15; a = Math.imul(a, 2246822519) >>> 0; return ((a ^ (a >>> 13)) >>> 0) / 4294967296; };
// Les cartes numérotées (s, w, m) suivent un paquet mélangé une fois pour toutes : pas de doublon avant d'en avoir fait le tour. L'ordre où on les retourne n'y change rien.
export function tirer(K, cle) {
  const r = rareteDe(cle), [genre, n] = cle.split(':'), graine = K.graine || K.de, tous = COLLECTION.filter((x) => x.rarete === r && !x.depart); if (!['s', 'w', 'm'].includes(genre) || !Number.isInteger(+n) || +n < 1) return tous[Math.floor(hasard(`${graine}|${cle}`) * tous.length)];
  const paquet = tous.map((x) => [hasard(`${graine}|${r}|${x.id}`), x]).sort((a, b) => a[0] - b[0]); return paquet[(+n - 1) % paquet.length][1];
}
// Retourne la carte. Un objet déjà possédé gagne une étoile.
export function ouvrir(K, cle) { if (K.o[cle] !== '') return null; const x = tirer(K, cle), deja = Object.values(K.o).includes(x.id); K.o[cle] = x.id; return { objet: x, etoiles: etoiles(K, x.id), deja, pourquoi: K.g[cle] || pourquoi(cle) }; }
export const etoiles = (K, id) => Math.min(3, Object.values(K.o).filter((x) => x === id).length - 1), possede = (K, id) => !!objet(id)?.depart || Object.values(K.o).includes(id);
// État d'un équipement : tiré avec sa carte, le même sur tous les appareils et même si l'identifiant de la personne change. Chaque doublon et chaque réparation le remontent d'un cran ; l'unique est toujours parfait.
const TIRAGE = [0.15, 0.40, 0.70, 0.90];
export function etatDe(K, id) {
  const x = objet(id); if (!seDegrade(x)) return null; if (x.rarete === 'unique') return 4; const l = Object.keys(K.o).filter((k) => K.o[k] === id); if (!l.length) return null;
  const n = Math.max(...l.map((k) => { const h = hasard(`état|${k}|${id}`); return TIRAGE.filter((s) => h >= s).length; })); return Math.min(4, n + l.length - 1 + (K.r?.[id] || 0));
}
// Une réparation par semaine notée 8 ou plus, à utiliser quand on veut.
export const reparations = (K) => Math.max(0, Object.values(K.w).filter(([e, n, , , q]) => e > 0 && n >= 8 && !q).length - Object.values(K.r || {}).reduce((a, b) => a + b, 0));
export function reparer(K, id) { const e = etatDe(K, id); if (e === null || e >= 4 || !reparations(K)) return false; K.r = { ...K.r, [id]: (K.r?.[id] || 0) + 1 }; return true; }
export const gestesAppris = (K) => { const n = etatAvatar(K).n; return GESTES.filter((g) => g.niveau <= n); }, gestesChoisis = (K) => gestesAppris(K).filter((g) => (K.t.gestes ? K.t.gestes.includes(g.id) : g.niveau === 1)).map((g) => g.id);
export const gravures = (K, id) => Object.keys(K.o).filter((k) => K.o[k] === id).map((k) => K.g[k] || pourquoi(k));
export const ordreCartes = (l) => { const rang = Object.keys(RARETES); return [...l].sort((a, b) => rang.indexOf(rareteDe(a)) - rang.indexOf(rareteDe(b)) || a.localeCompare(b, 'fr', { numeric: true })); };   // la plus belle pour la fin
