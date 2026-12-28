// L'avatar grandit avec les progrès de la personne, comparée à elle-même : jamais à un chrono ou une charge dans l'absolu. Calculs seulement, l'écran est dans ecran-avatar.js.
// Barème de jeu, choisi pour récompenser le plan suivi : rien de scientifique. Un excès net coûte, le repos prévu et l'arrêt pour douleur ne coûtent rien.
import { alluresDepuis } from './course.js';
import { lireObjectif, noteSeance, noteSemaine } from './notes.js';
import { testTexte } from './vma.js';
import { familleDe } from './muscu.js';
import { charges } from './progres.js';
import { resultatAttendu } from './seances-course.js';
import { carnetVide, enchainer, plusTard, rareteDe, SEMAINE, texte as t } from './carnet.js';
import { COLLECTION, objet, RARETES } from './collection.js';
import { aujourdhui, dateValide, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

export const GAINS = { seance: 100, faite: 70, kine: 40, douleur: 50, resultat: 150, semaineForte: SEMAINE.forte, semaine: SEMAINE.bonne, trop: SEMAINE.trop, plancher: -60 };
const BONNE = 80, PAR_CARTE = 4, PAR_RARE = 2, TROP = 1.2, TROP_SEMAINE = 1.3, TROP_SERIES = 1.5, PREPARATION = 8, FORCE = 5, LONGUE = 26, ATTENTE = 7, ABUS = 50;   // une carte toutes les 4 séances bien faites, une rare toutes les 2 semaines à 8 ou plus ; au-delà de 120 % du prévu, l'excès coûte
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
const genre = (s) => (s.sport === 'course' ? 'j' : familleDe(s) === 'kine' ? 'k' : 'h');

// Refait les comptes. D'abord noter ce que la montre montre aujourd'hui, puis tout recalculer d'après le plan et ces observations : deux appareils qui ont la même chose sous les yeux arrivent au même résultat, quel que soit leur passé.
// Ce qui n'est plus dans le plan garde la valeur du carnet.
// E : { id, seances, allures, tests, objectif, reliee (courses lues chez Intervals), courses (null si pas encore lues aujourd'hui), lu (moment de cette lecture), depuis (premier jour où les courses sont lisibles), relu (premier jour que tout appareil vient de relire) }
export function tenirCarnet(E, avant, jour = aujourdhui()) {
  const K = structuredClone(avant?.de === E.id ? avant : { ...carnetVide(), de: E.id }); if (!E.seances.length) return K;
  const debut = lundiDe(E.seances.map((s) => s.date).sort()[0]), connues = new Map(E.seances.map((s) => [s.id, s])), lundis = []; for (let l = debut; l <= jour; l = plusJours(l, 7)) lundis.push(l);
  if (E.courses) observer(E, K, lundis, jour); const lie = E.reliee || Object.keys(K.p).length > 0, patient = plusJours(jour, -ATTENTE);
  const poser = (o, k, v, n = 3) => { if (!o[k] || v.some((x, i) => x !== o[k][i])) o[k] = [...v.slice(0, n), (o[k]?.[3] || 0) + 1, ...v.slice(n + 1)]; };
  // Une même course ne paie qu'une fois, même si la séance a été retirée puis refaite : pour la séance encore au plan, puis pour la dernière lue.
  const prises = new Set(), courues = new Set(); for (const k of Object.keys(K.f).filter((k) => K.f[k][1]).sort((a, b) => connues.has(b) - connues.has(a) || (K.f[a][0] < K.f[b][0] ? 1 : K.f[a][0] > K.f[b][0] ? -1 : a < b ? -1 : 1))) {
    const ids = K.f[k][1].split(','); if (!ids.some((x) => prises.has(x))) { courues.add(k); ids.forEach((x) => prises.add(x)); } else if (!connues.has(k) && K.c[k]?.[0]) poser(K.c, k, [0, K.c[k][1], K.c[k][2]]);
  }
  const memoire = { couru: (s) => (courues.has(s.id) ? { m: 0 } : null), n: (s) => { const f = K.f[s.id]; return { valeur: f[2], part: f[3], volume: f[4] }; }, enPlus: (l) => (K.p[l] || []).slice(1).map(([, m]) => m) }, luApres = (l, d) => !!K.p[l] && K.p[l][0].slice(0, 10) >= d, vues = new Set();
  const reste = (l) => Object.keys(K.c).some((k) => K.c[k][2] === l && !connues.has(k));
  for (const l of Object.keys(K.w)) if (l < debut && K.w[l][1] >= 6 && !reste(l)) semaine(l, null, 0);   // tout le début du plan a été déplacé
  for (const lundi of lundis) {
    const S = noteSemaine(E.seances, E.allures, null, lundi, jour, memoire), suivant = plusJours(lundi, 7), finie = suivant <= jour; let attend = false;
    if (!S) { if (K.w[lundi] && !reste(lundi)) semaine(lundi, null, 0); continue; }   // vidée : ses séances ont été déplacées ; retirées du plan, elles gardent ce qu'elles ont rapporté
    for (const x of S.vues) {   // une course notée à la main attend une lecture de la montre faite un autre jour, une semaine au plus
      const { s } = x, la = K.c[s.id]; vues.add(s.id); if (s.sport === 'course' && !x.couru && x.faite && lie && !la && s.date > patient && !luApres(lundi, plusJours(s.date, 1))) { attend = true; continue; }
      if (x.faite || la) poser(K.c, s.id, [gainSeance(x), genre(s), lundi]);
    }
    // Le bilan tombe le lundi : jusque-là, un excès peut encore tout changer. Il attend d'avoir lu la montre après la fin de la semaine, sauf si tout est noté à la main depuis assez longtemps.
    if (!finie || attend || (lie && !luApres(lundi, suivant) && (plusJours(lundi, 6) > patient || S.vues.some((x) => x.s.sport === 'course' && !x.faite)))) continue;
    semaine(lundi, S.note, (S.lignes.find((x) => x.k === 'km')?.ratio || 0) > TROP_SEMAINE ? 2 : S.vues.some((x) => x.faite && !x.n?.douleur && excesDe(x.n) >= ABUS) ? 1 : 0);
  }
  function semaine(l, note, q) { const w = K.w[l]; if (!w || w[1] !== note || (w[4] || 0) !== q) K.w[l] = [0, note, 0, (w?.[3] || 0) + 1, q]; }
  for (const s of E.seances) if (!vues.has(s.id) && K.c[s.id]) poser(K.c, s.id, [0, genre(s), lundiDe(s.date)]);   // remise à plus tard
  K.w = enchainer(K.w); for (const o of ['c', 'f', 'p']) K[o] = Object.fromEntries(Object.keys(K[o]).sort().map((k) => [k, K[o][k]]));
  for (const e of charges(E.seances, true)) { const p = e.l[0], k = refDe(e), la = K.b[k]; if (p?.v > 0 && (!la || p.d <= la[0])) K.b[k] = [p.d, p.v]; }
  { const but = butDe(E.objectif); if (K.v[0] !== but) K.v = [but, avant?.de === E.id ? jour : debut]; }   // un objectif choisi, ou repris, aujourd'hui ne récompense pas un ancien chrono
  for (const [cle, texte] of recompenses(E, K)) { const neuve = K.o[cle] === undefined; K.o[cle] ??= ''; if (texte && (neuve || !K.o[cle])) K.g[cle] = texte; }
  K.haut = Math.max(K.haut, niveau(energie(K)).n); return K;
}
// Ce que montre une lecture d'Intervals, pour chaque séance passée et chaque semaine. Chaque appareil relit au moins les 20 jours d'avant sa dernière lecture : une observation faite dans ces 20 jours peut donc être corrigée par toute lecture plus récente.
// Plus loin, un vieux souvenir ne vaut pas mieux qu'un autre : on ajoute seulement ce qui manque, et une course n'est jamais retirée.
function observer(E, K, lundis, jour) {
  const lecture = E.lu || jour, relu = E.relu || '', depuis = E.depuis || '', quand = (d) => d.slice(0, 10), date = (d) => (d && lecture <= d ? plusTard(d) : lecture), assez = (d) => lecture >= d.split('+')[0], rond = (x) => Math.round(x * 1e4) / 1e4;
  const fiable = (d, la) => d >= relu || quand(la[0]) <= plusJours(d, 20), neuve = (la) => quand(lecture) > quand(la[0]);
  const noter = (s, couru) => {
    const la = K.f[s.id]; if (s.date < depuis || (la ? !assez(la[0]) : !couru && (s.date < relu || s.date >= jour))) return; let v = ['', null, 0, 0];
    if (couru) { const n = noteSeance({ ...s, retour: null }, E.allures, couru); v = [couru.ids.join(','), n?.valeur == null ? null : rond(Math.min(1, n.valeur)), rond(Math.min(20, n?.part || 0)), rond(Math.min(1, n?.volume || 0))]; }
    if (la) { const memes = la[1] === v[0]; if (memes && v[1] === null && la[2] !== null) v = la.slice(1);   // tours pas encore relus : le jugement déjà porté reste
      if (v.every((x, i) => x === la[i + 1]) ? s.date < relu || !neuve(la) : !(couru ? fiable(s.date, la) : s.date >= relu) && !(memes && la[2] === null)) return; }
    K.f[s.id] = [date(la?.[0]), ...v];
  };
  const parSemaine = new Map(); for (const s of E.seances) if (s.sport === 'course') { const l = lundiDe(s.date); parSemaine.set(l, [...(parSemaine.get(l) || []), s]); if (s.date > jour && K.f[s.id]?.[1]) noter(s, null); }   // séance remise à plus tard
  for (const l of lundis) {
    const la = K.p[l], dim = plusJours(l, 6); if (dim < depuis) continue; if (la && dim < relu && quand(la[0]) > plusJours(l, 26) && (parSemaine.get(l) || []).every((s) => K.f[s.id])) continue;   // semaine close : rien à y apprendre
    const S = noteSemaine(E.seances, E.allures, E.courses, l, jour); if (!S) continue; for (const x of S.vues) if (x.s.sport === 'course' && x.s.date <= jour) noter(x.s, x.couru); if (l < depuis || (la && !assez(la[0]))) continue;
    const sur = ([i]) => !la || fiable(plusJours(l, i), la), v = [...(la || []).slice(1).filter((x) => !sur(x)), ...S.enPlus.map((c) => [(lireDate(c.d).getDay() + 6) % 7, c.m]).filter(sur)].sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 29);
    if (!la || JSON.stringify(v) !== JSON.stringify(la.slice(1)) || (neuve(la) && (dim >= relu || quand(la[0]) <= dim))) K.p[l] = [date(la?.[0]), ...v];
  }
}
// Objectif changé dans la fiche : la date compte tout de suite, même si l'avatar n'est pas ouvert entre-temps.
export const daterObjectif = (K, objectif, jour = aujourdhui()) => (K.v[0] !== butDe(objectif) ? { ...K, v: [butDe(objectif), jour] } : K);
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
export function recompenses(E, K) {
  const l = [], semaines = Object.keys(K.w).sort(), bonnes = Object.values(K.c).filter((v) => v[0] >= BONNE).length;
  for (let k = 1; k <= Math.floor(bonnes / PAR_CARTE); k++) l.push([`s:${k}`]);
  let fortes = 0, mois = 0; for (const d of semaines) { const [e, n, s, , q] = K.w[d]; if (e > 0 && n >= 8 && !q && ++fortes % PAR_RARE === 0) l.push([`w:${fortes / PAR_RARE}`]); if (e > 0 && s && s % 4 === 0) l.push([`m:${++mois}`]); if (e > 0 && s && s % LONGUE === 0) l.push([`u:serie${s}`, `${s} semaines solides d’affilée`]); }
  for (const e of charges(E.seances, true)) { const depart = K.b[refDe(e)]?.[1] ?? e.l[0]?.v, mieux = Math.max(...e.l.map((p) => p.v)); if (depart > 0) for (let p = 1; p <= Math.min(10, Math.floor((mieux / depart - 1) * 10 + 1e-9)); p++) l.push([`c:${t(e.exo, 60)}:${p}`, `${e.nom} : +${p * 10} % depuis le début`]); if (depart > 0 && mieux / depart >= 1 + FORCE / 10 - 1e-9) l.push([`f:${t(e.exo, 60)}`, `${e.nom} : +${FORCE * 10} % depuis le début`]); }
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
  const [k, a] = cle.split(':'); return { s: () => `${a * PAR_CARTE} séances bien faites`, w: () => `${a * PAR_RARE} semaines à 8 ou plus`, m: () => 'Quatre semaines solides d’affilée', c: () => 'Tu es plus fort qu’à tes débuts', f: () => 'Moitié plus fort qu’à tes débuts', t0: () => 'Ton premier test', t: () => 'Ton meilleur chrono', l: () => 'Record battu après une vraie préparation', u: () => (a.startsWith('serie') ? 'Une demi-année solide' : 'Objectif atteint') }[k]?.() || '';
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
export const gravures = (K, id) => Object.keys(K.o).filter((k) => K.o[k] === id).map((k) => K.g[k] || pourquoi(k));
export const ordreCartes = (l) => { const rang = Object.keys(RARETES); return [...l].sort((a, b) => rang.indexOf(rareteDe(a)) - rang.indexOf(rareteDe(b)) || a.localeCompare(b, 'fr', { numeric: true })); };   // la plus belle pour la fin
