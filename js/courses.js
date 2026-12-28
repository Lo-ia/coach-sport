// Courses réellement courues, lues chez Intervals (lecture seule : rien n'y est jamais écrit d'ici) et comparées à ce qui était prévu.
// Gardées à part, sur cet appareil seulement : elles ne vont ni dans une sauvegarde ni dans la mise en commun, chaque appareil les relit chez Intervals (le carnet de l'avatar n'en retient que le numéro, la part du prévu et la longueur des sorties en plus).
import { allureTexte, deplier, fourchette, total } from './course.js';
import { Intervals } from './intervals.js';
import { athlete, cle, courues as rangement, monEspace } from './stockage.js';
import { aujourdhui, dateValide, lundiDe, plusJours } from './outils.js';

// Une course gardée = { id, d: date, h: heure, m: mètres, s: secondes en mouvement, e: secondes au chrono, fc, ev: séance Intervals liée, t: tours [[mètres, secondes en mouvement, secondes au chrono, 0 si inconnues]], a: 1 si ces tours viennent d'une lecture d'avant }.
const entier = (v, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 && n <= max ? n : 0; };
export function lireActivite(x) {
  const [d, h = ''] = String(x?.start_date_local || '').split('T'), m = entier(x?.distance, 300000), s = entier(x?.moving_time, 172800);
  if (!x?.id || !/^(Run|TrailRun|VirtualRun)$/.test(x.type) || !dateValide(d) || !m || !s) return null;
  return { id: String(x.id).slice(0, 40), d, h: h.slice(0, 5), m, s, e: entier(x.elapsed_time, 864000), fc: entier(x.average_heartrate, 250), ev: x.paired_event_id ? String(x.paired_event_id) : '' };
}
export const lireTours = (x) => (Array.isArray(x?.icu_intervals) ? x.icu_intervals : []).slice(0, 300).flatMap((t) => { const m = entier(t?.distance, 100000), s = entier(t?.moving_time || t?.elapsed_time, 86400); const e = entier(t?.elapsed_time, 86400); return s ? [[m, s, e && Math.max(s, e)]] : []; });   // une récupération sur place compte zéro mètre : elle est gardée

// ---------- Quelle course pour quelle séance ----------
// D'abord le lien fait par Intervals ; sinon les courses du même jour : chaque séance prévue prend d'abord la plus proche en distance (à égalité, dans l'ordre de la journée), et le reste, un échauffement à part par exemple, rejoint la sortie la plus proche dans la journée.
export const liee = (c, prevues) => (c.ev && prevues.find((x) => String(x.intervals?.id || '') === c.ev)) || null;
export function couruePour(s, seances, l, allures) {
  if (s.sport !== 'course') return null;
  const prevues = seances.filter((x) => x.sport === 'course'), jour = prevues.filter((q) => q.date === s.date).sort((a, b) => (a.heure || '').localeCompare(b.heure || ''));
  const siennes = l.filter((c) => liee(c, prevues)?.id === s.id), libres = l.filter((c) => c.d === s.date && !liee(c, prevues)).sort((a, b) => a.h.localeCompare(b.h));
  if (jour.length < 2) siennes.push(...libres); else {
    const minutes = (c) => +c.h.slice(0, 2) * 60 + +c.h.slice(3, 5), placees = l.filter((c) => c.d === s.date && liee(c, prevues)).map((c) => [c, liee(c, prevues).id]), prises = new Set(l.map((c) => liee(c, prevues)?.id).filter(Boolean)), long = new Map(jour.map((q) => [q.id, total(q, allures).m]));
    const paires = libres.flatMap((c, i) => jour.map((q, k) => ({ c, q, e: Math.abs(long.get(q.id) - c.m), r: Math.abs(i - k) }))).sort((a, b) => a.e - b.e || a.r - b.r), poser = (c, id) => { placees.push([c, id]); prises.add(id); if (id === s.id) siennes.push(c); }, rangee = (c) => placees.some(([x]) => x === c);
    for (const { c, q, e } of paires) if (!rangee(c) && !prises.has(q.id) && e <= long.get(q.id) / 2) poser(c, q.id);   // moins de la moitié de la distance : ce n'est pas cette séance-là
    for (const c of libres) if (!rangee(c)) poser(c, placees.length ? placees.reduce((a, b) => (Math.abs(minutes(b[0]) - minutes(c)) < Math.abs(minutes(a[0]) - minutes(c)) ? b : a))[1] : paires.find((p) => p.c === c).q.id);
  }
  siennes.sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h)); if (!siennes.length) return null;
  const somme = (k) => siennes.reduce((t, c) => t + c[k], 0), avecFc = siennes.filter((c) => c.fc), sFc = avecFc.reduce((t, c) => t + c.s, 0);
  return { ids: siennes.map((c) => c.id), m: somme('m'), s: somme('s'), fc: sFc ? Math.round(avecFc.reduce((t, c) => t + c.fc * c.s, 0) / sFc) : 0, tours: siennes.flatMap((c, i) => [...(i ? [null] : []), ...(c.t || [])]) };   // null : on passe à une autre sortie, rien ne peut l'enjamber
}

// ---------- Prévu et couru, répétition par répétition ----------
export const vive = (e) => (e.cible?.genre === 'effort' && e.cible.niveau >= 6) || e.cible?.genre === 'allure' || (e.cible?.genre === 'zone' && e.cible.zone !== 'E');
const rapide = (e) => vive(e) && e.valeur >= (e.mesure === 'temps' ? 30 : 100);   // les foulées très courtes ne se jugent pas à la montre
export const aComparer = (s) => s.sport === 'course' && s.blocs.some((b) => b.etapes.some(rapide));
// Tolérances d'usage : une montre mesure à quelques pour cent près, et un tour s'arrête rarement à la seconde.
const TOURS = 25, PRES = 0.06, METRES = 20, SECONDES = 4, VITE = 0.82, LENT = 1.2;
// Une répétition peut être coupée en plusieurs tours (un tour automatique par kilomètre). On cherche la suite de tours qui retrouve le plus de répétitions, dans l'ordre.
export function comparer(s, allures, tours) {
  const etapes = [], apresRecup = []; let recup = 0;   // secondes de récupération prévues juste avant chaque répétition
  for (const b of deplier(s.blocs)) for (let r = 0; r < (b.fois || 1); r++) for (const e of b.etapes) if (rapide(e)) { etapes.push(e); apresRecup.push(recup); recup = 0; } else recup += total({ blocs: [{ etapes: [e] }] }, allures).s;
  if (!etapes.length || !tours?.length) return null;
  const n = etapes.length, q = tours.length, lent = allures?.E?.[0] || 330, f = Array.from({ length: n + 1 }, () => new Array(q + 1).fill(0)), choix = Array.from({ length: n + 1 }, () => new Array(q + 1).fill(0));
  const M = [0], X = [0], T = [0]; tours.forEach((t, i) => { const [m, x, chrono] = t || [0, 0, 0]; M.push(M[i] + m); X.push(X[i] + x); T.push(T[i] + (chrono || x)); });
  const note = (e, j, k) => {
    const m = M[j + k] - M[j], x = X[j + k] - X[j], eu = e.mesure === 'temps' ? x : m, ecart = Math.abs(eu - e.valeur); if (ecart > Math.max(e.valeur * PRES, e.mesure === 'temps' ? SECONDES : METRES)) return 0;
    const v = fourchette(e.cible, allures), allure = (x * 1000) / m, milieu = v && (v[0] + v[1]) / 2, bon = (a) => (milieu ? a >= milieu * VITE && a <= milieu * LENT : a < lent); if (!bon(allure)) return 0;
    if (k > 1) for (let i = j; i < j + k; i++) if (tours[i][1] >= 10 && !bon((tours[i][1] * 1000) / tours[i][0])) return 0;   // une récupération n'est jamais avalée dans une répétition
    return 1 - (milieu ? Math.abs(allure / milieu - 1) : 0) - ecart / e.valeur / 2 - (k - 1) / 50;
  };
  for (let i = n - 1; i >= 0; i--) for (let j = q - 1; j >= 0; j--) {
    f[i][j] = f[i + 1][j]; choix[i][j] = -1; if (f[i][j + 1] > f[i][j]) { f[i][j] = f[i][j + 1]; choix[i][j] = 0; }
    for (let k = 1; k <= TOURS && j + k <= q && tours[j + k - 1]; k++) { const v = note(etapes[i], j, k); if (v && v + f[i + 1][j + k] > f[i][j]) { f[i][j] = v + f[i + 1][j + k]; choix[i][j] = k; } }
  }
  const groupes = new Map(), cles = etapes.map((e) => JSON.stringify([e.mesure, e.valeur, e.cible])); etapes.forEach((e, i) => { if (!groupes.has(cles[i])) groupes.set(cles[i], { etape: e, vise: fourchette(e.cible, allures), prevues: 0, faites: [] }); groupes.get(cles[i]).prevues++; });
  let avant = null, attendues = 0, vues = 0;   // récupérations prévues entre deux répétitions retrouvées, et celles qu'on voit vraiment : au moins la moitié du temps prévu, et plus lentes que la répétition (usage)
  for (let i = 0, j = 0; i < n && j < q;) {
    const k = choix[i][j]; if (k < 0) { i++; continue; } if (!k) { j++; continue; }
    const m = M[j + k] - M[j], x = X[j + k] - X[j], g = groupes.get(cles[i]), allure = Math.round((x * 1000) / m); let separee = true; if (avant?.i === i - 1 && apresRecup[i]) { const creux = T[j] - T[avant.debut] - (X[avant.fin] - X[avant.debut]), metres = M[j] - M[avant.fin]; attendues++; if (creux >= apresRecup[i] / 2 && (metres < 30 || (creux * 1000) / metres >= avant.allure * 1.1)) vues++; else separee = false; } avant = { i, debut: j, fin: j + k, allure };
    if (separee) g.faites.push({ m, s: x, chrono: tours.slice(j, j + k).every((t) => t[2]) ? T[j + k] - T[j] : 0, allure, avis: !g.vise ? '' : allure < Math.floor(g.vise[0]) ? 'vite' : allure > Math.ceil(g.vise[1]) ? 'lent' : 'bon' }); i++; j += k;
  }
  if (vues * 2 < attendues) return null;   // couru d'une traite, découpé tous les kilomètres : ce ne sont pas des répétitions. Sinon, seule celle qui suit sans récupération n'est pas comptée
  const l = [...groupes.values()].map((g) => { const m = g.faites.reduce((t, x) => t + x.m, 0); return { ...g, moyenne: m ? Math.round((g.faites.reduce((t, x) => t + x.s, 0) * 1000) / m) : 0 }; }), faites = l.reduce((t, g) => t + g.faites.length, 0);
  return faites * 2 >= n ? { groupes: l.filter((g) => g.faites.length), faites, prevues: n } : null;   // moins de la moitié retrouvée : on ne juge pas
}
// Footing ou sortie longue : l'allure moyenne face à la fourchette facile.
export function comparerFacile(s, allures, c) {
  if (aComparer(s) || !c?.m) return null; const duree = (l) => total({ blocs: s.blocs.map((b) => ({ ...b, etapes: b.etapes.filter(l) })) }, allures).s;
  if (s.blocs.some((b) => b.etapes.some(vive)) && duree((x) => x.cible?.zone === 'E') < 0.6 * duree(() => true)) return null;   // sprints ou côtes : l'allure moyenne ne dit rien
  const e = s.blocs.flatMap((b) => b.etapes).find((x) => x.cible?.zone === 'E'), v = e && fourchette(e.cible, allures); if (!v) return null;   // prévu au cœur ou à la sensation : l'allure ne se juge pas
  const allure = Math.round((c.s * 1000) / c.m); return { allure, vise: v, avis: allure < Math.floor(v[0]) ? 'vite' : allure > Math.ceil(v[1]) ? 'lent' : 'bon' };
}
// Un test ou une course terminé : le résultat lu sur la montre, à vérifier par la personne. attendu : { m } ou { s }.
export function resultatLu(s, allures, tours, attendu) {
  const r = comparer(s, allures, tours), x = r?.faites === 1 && r.prevues === 1 && r.groupes[0].faites[0]; if (!x?.chrono || x.chrono - x.s > 5) return null;   // arrêté en route, ou chrono inconnu : à la personne de dire son temps
  if (attendu.m) return Math.abs(x.m / attendu.m - 1) <= 0.02 ? { m: attendu.m, s: x.chrono } : null;   // le chrono tel quel : la distance officielle fait foi
  return { s: attendu.s, m: Math.round((x.m * attendu.s) / x.chrono / 10) * 10 };
}
export const resultatTexte = ({ m, s }) => `${m >= 2000 ? `${String(m / 1000).replace('.', ',')} km` : `${m} m`} en ${allureTexte(s)}`;

// ---------- Lecture chez Intervals ----------
const PREMIERE = 26, ENSUITE = 21, LOT = 10, TOURS_DEPUIS = 90;   // semaines lues la première fois ; jours relus ensuite ; courses détaillées par demande ; jours où l'on va chercher les tours
const compte = () => { const E = monEspace(); return E.direct && cle.lire() ? athlete(E.athlete.id)?.intervals || '0' : ''; };   // « 0 » : le compte de la clé
export const reliee = () => !!compte();
// Les courses lues ne valent que pour cette personne, ce compte et cette clé : « 0 » désigne quelqu'un d'autre dès que la clé change. Le 2 : à augmenter quand la forme des courses gardées change, pour tout relire.
const marque = () => { const c = compte(), t = c && [2, monEspace().athlete.id, c, cle.lire()].join('|'); let a = 5381; for (let i = 0; i < t.length; i++) a = ((a * 33) ^ t.charCodeAt(i)) >>> 0; return t && `${c}-${a.toString(36)}`; };
const garde = () => { const r = rangement.lire(), c = marque(); return c && r?.compte === c && Array.isArray(r.l) ? r : null; };
export const lues = () => garde()?.l || [], etatLecture = () => ({ vu: garde()?.vu || '', strava: garde()?.strava || 0, du: garde()?.du || '9', souci });
const pareille = (a, b) => ['m', 's', 'e'].every((k) => a[k] === b[k]);
export async function lireCourues(api, qui, avant, seances, jour = aujourdhui()) {
  const limite = plusJours(lundiDe(jour), -7 * PREMIERE), vu = String(avant?.vu || '').slice(0, 10), repris = dateValide(vu) && vu < jour ? vu : jour, voulu = avant ? plusJours(repris, -ENSUITE) : limite, du = voulu < limite ? limite : voulu;
  const liste = (x) => { if (!Array.isArray(x) || x.some((y) => !y || typeof y !== 'object' || (!y.id && Object.keys(y).length))) throw new Error('Intervals a répondu de façon inattendue : réessaie plus tard.'); return x; }, recues = liste(await api.faites(qui, du, plusJours(jour, 1))), vieilles = new Map((avant?.l || []).map((c) => [c.id, c]));
  const neuves = [...new Map(recues.map(lireActivite).filter(Boolean).map((c) => [c.id, c])).values()], ids = new Set(neuves.map((c) => c.id)), aVoir = new Set(seances.filter(aComparer).map((s) => s.date)), lies = new Set(seances.filter(aComparer).map((s) => String(s.intervals?.id || '')).filter(Boolean));
  for (const c of neuves) { const v = vieilles.get(c.id); if (v?.t && pareille(v, c) && c.d < plusJours(jour, -ENSUITE)) Object.assign(c, { t: v.t, a: 1 }); }   // les tours d'une course des trois dernières semaines sont toujours relus : ils peuvent être corrigés sans que les totaux changent
  const besoin = neuves.filter((c) => !c.t && c.d >= plusJours(jour, -TOURS_DEPUIS) && (aVoir.has(c.d) || lies.has(c.ev)));
  for (let i = 0; i < besoin.length; i += LOT) { const l = besoin.slice(i, i + LOT), detail = new Map(liste(await api.detaillees(qui, l.map((c) => c.id))).map((x) => [String(x?.id), x])); for (const c of l) { const v = vieilles.get(c.id), x = detail.get(c.id); if (Array.isArray(x?.icu_intervals)) c.t = lireTours(x); else if (v?.t && pareille(v, c)) Object.assign(c, { t: v.t, a: 1 }); } }   // détail absent : redemandé la prochaine fois
  const l = [...(avant?.l || []).filter((c) => c.d < du && c.d >= limite && !ids.has(c.id)), ...neuves].sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
  return { l, du, strava: recues.filter((x) => x && (x.source === 'STRAVA' || !x.type)).length };
}

let dernier = 0, enCours = null, pour = '', souci = '', dessiner = () => {};
function lireMaintenant() {
  const qui = compte(), m = marque(), avant = garde(); if (enCours && pour === m) return enCours; pour = m;
  const p = lireCourues(new Intervals(cle.lire()), qui, avant, monEspace().seances).then((r) => {
    if (marque() !== m || enCours !== p) return false; dernier = Date.now(); const change = souci !== '' || !avant || JSON.stringify(avant.l) !== JSON.stringify(r.l) || avant.strava !== r.strava || new Date(avant.vu).toDateString() !== new Date().toDateString();   // première lecture du jour : le bilan de la semaine peut tomber. Clé ou personne changée pendant la lecture, ou lecture plus récente : on jette
    try { rangement.ecrire({ compte: m, vu: new Date().toISOString(), ...r }); souci = ''; } catch { throw new Error('La mémoire du navigateur est pleine.'); } return { change };
  }).catch((e) => { const dit = e.statut === 403 ? 'Intervals refuse de montrer tes courses avec cette clé.' : e.message; if (marque() === m && enCours === p) { if (!e.reseau) dernier = Date.now(); souci = dit; } throw new Error(dit); }).finally(() => { if (enCours === p) enCours = null; });
  enCours = p; return p;
}
// À la demande : l'échec est dit à la personne. Toute seule : au plus toutes les 10 minutes, et l'échec se lit dans Progrès. Vrai s'il y a quelque chose de neuf à montrer.
export async function relireCourues(demande = false) {
  if (!compte()) return false; if (demande) return lireMaintenant();
  if (navigator.onLine === false || (garde() && Date.now() - dernier < 600000)) return false;
  try { return !!(await lireMaintenant()).change; } catch (e) { console.warn('Courses non lues', e.message); return true; }
}
export function demarrerCourues(afficher) {
  dessiner = afficher; let affiche = aujourdhui(); const montrer = () => { if (/^#\/moi\/(jour|seance|progres|avatar)/.test(location.hash) && !document.querySelector('dialog[open]')) { affiche = aujourdhui(); dessiner(); } };
  const lire = () => { if (affiche !== aujourdhui()) montrer(); relireCourues().then((change) => { if (change) montrer(); }); };   // appli restée ouverte depuis la veille : la page change de jour, même sans montre
  setTimeout(lire, 2000); addEventListener('online', lire); document.addEventListener('visibilitychange', () => { if (!document.hidden) lire(); });
}
