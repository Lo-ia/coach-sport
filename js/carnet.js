// Carnet de l'avatar : ce qui a été gagné, gardé pour toujours, sur l'appareil et dans la mise en commun.
import { GESTES, objet, seDegrade } from './collection.js';
import { dateValide, plusJours } from './outils.js';

// Le carnet garde ce qui a été observé ; l'énergie s'en déduit. Chaque ligne porte sa date (f, p) ou son numéro de version (c, w) et se réunit seule : l'ordre des mises en commun ne change rien.
// f : séance courue -> [lecture, courses de la montre (vide : finalement pas courue), valeur ou null, part et volume réalisés] ; p : semaine -> [dernière lecture utile, [jour de 0 à 6, mètres, course de la montre] de chaque sortie en plus…].
// c : séance -> [énergie, 'j' jambes | 'h' haut du corps | 'k' kiné, lundi de sa semaine, version] ; w : semaine -> [énergie, note ou null, série, version, 0 normale | 1 une séance très excessive | 2 semaine trop chargée].
// o : récompense -> objet, vide tant que la carte n'est pas retournée ; g : gravures ; haut : plus haut niveau atteint ; t : tenue portée et personnage choisi (femme : oui ou non, absent tant que rien n'est choisi) ; vu : dernier niveau fêté ; b : « exercice|unité » -> première charge connue [jour, valeur] ; z : ligne annulée (carte de quête repartie, charge ou gravure écartée) -> nombre de changements, impair : annulée ; et « f:séance§jour » : comptée par un appareil où l'on était déjà ce jour-là ; v : objectif suivi [distance-temps, depuis quand, nombre de changements] ; tl : moment du dernier changement de tenue ; tf : moment du choix du personnage ; tg : moment du choix des animations ; graine : ce qui fixe le tirage, gardé si l'identifiant change.
// t.gestes : animations choisies (absent : celles du départ) ; r : objet -> réparations faites.
// Un carnet par athlète : l'état garde { identifiant: carnet }.
const MAX = 3000; export const simple = (x) => typeof x === 'string' || typeof x === 'number', texte = (x, n) => (simple(x) ? String(x) : '').slice(0, n); const t = texte, ent = (x, bas, haut) => Math.max(bas, Math.min(haut, simple(x) ? Math.round(+x) || 0 : 0));
const fin = (x, haut) => (simple(x) && x > 0 ? Math.min(haut, Math.round(x * 1e4) / 1e4) : 0), lecture = (d) => typeof d === 'string' && dateValide(d.slice(0, 10));
const RARETE = { s: 'commun', q: 'commun', t0: 'rare', w: 'rare', c: 'rare', m: 'epique', t: 'epique', l: 'legendaire', f: 'legendaire', u: 'unique' };
export const rareteDe = (cle) => RARETE[cle.split(':')[0]] || 'commun';
export const carnetVide = () => ({ de: '', c: {}, w: {}, f: {}, p: {}, o: {}, g: {}, haut: 1, vu: 0, t: {}, b: {}, r: {}, tl: '', tf: '', tg: '', graine: '', v: ['', ''] });
// Seules les clés que l'appli sait fabriquer sont gardées.
const CLE = /^(?:[swm]:[1-9]\d{0,3}|(?:t0|t|l|u|q):\d{4}-\d\d-\d\d|u:serie\d{1,4}|c:.{1,60}:(?:10|[1-9])|f:.{1,60})$/s;
const PLACES = ['tete', 'torse', 'epaules', 'bras', 'pieds', 'dos', 'yeux', 'aura', 'corps', 'decor'];
export function verifierCarnet(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null; const paires = (o) => Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).slice(-MAX), l = (v) => Array.isArray(v), annulees = paires(x.z).map(([k, v]) => [k, ent(v, 0, 1e6)]).filter(([k, v]) => v && k.length < 200 && (/^[bfg]:/.test(k) || (k.startsWith('q:') && CLE.test(k))));
  return { de: t(x.de, 40),
    c: Object.fromEntries(paires(x.c).filter(([, v]) => l(v)).map(([k, v]) => [t(k, 40), [ent(v[0], -200, 400), ['j', 'h', 'k'].includes(v[1]) ? v[1] : 'j', dateValide(v[2]) ? v[2] : '', ent(v[3], 0, 1e6)]])),
    w: Object.fromEntries(paires(x.w).filter(([k, v]) => dateValide(k) && l(v)).map(([k, v]) => [k, [ent(v[0], -400, 800), simple(v[1]) ? ent(v[1] * 2, 0, 20) / 2 : null, ent(v[2], 0, 999), ent(v[3], 0, 1e6), ent(v[4], 0, 2)]])),
    f: Object.fromEntries(paires(x.f).filter(([, v]) => l(v) && lecture(v[0])).map(([k, v]) => [t(k, 40), [t(v[0], 40), t(v[1], 200), v[1] && simple(v[2]) ? fin(v[2], 1) : null, v[1] ? fin(v[3], 20) : 0, v[1] ? fin(v[4], 1) : 0]])),
    p: Object.fromEntries(paires(x.p).filter(([k, v]) => dateValide(k) && l(v) && lecture(v[0])).map(([k, v]) => [k, [t(v[0], 40), ...v.slice(1, 30).filter(l).map(([i, m, x]) => [ent(i, 0, 6), ent(m, 0, 300000), ...(simple(x) ? [t(x, 40)] : [])])]])),
    o: Object.fromEntries(paires(x.o).filter(([k]) => CLE.test(k)).map(([k, v]) => [k, objet(v)?.rarete === rareteDe(k) ? v : ''])), g: Object.fromEntries(paires(x.g).filter(([k]) => CLE.test(k)).map(([k, v]) => [k, t(v, 80)])),
    haut: ent(x.haut, 1, 999), vu: ent(x.vu, 0, 999), t: { ...Object.fromEntries(PLACES.filter((p) => x.t?.[p] === '' || objet(x.t?.[p])?.place === p).map((p) => [p, x.t[p]])), ...(l(x.t?.gestes) ? { gestes: GESTES.map((g) => g.id).filter((id) => x.t.gestes.includes(id)) } : {}), ...(typeof x.t?.femme === 'boolean' ? { femme: x.t.femme } : {}) },
    b: Object.fromEntries(paires(x.b).filter(([, v]) => l(v) && dateValide(v[0]) && simple(v[1]) && v[1] > 0 && v[1] < 1e4).map(([k, v]) => [t(k, 70), [v[0], +v[1]]])),
    r: Object.fromEntries(paires(x.r).filter(([k, v]) => seDegrade(objet(k)) && ent(v, 0, 4) > 0).map(([k, v]) => [k, ent(v, 0, 4)])), tl: t(x.tl, 30), tf: t(x.tf, 30), tg: t(x.tg, 30), graine: t(x.graine, 40), ...(annulees.length ? { z: Object.fromEntries(annulees) } : {}),
    v: l(x.v) && dateValide(x.v[1]) ? [t(x.v[0], 20), x.v[1], ...(ent(x.v[2], 0, 1e6) ? [ent(x.v[2], 0, 1e6)] : [])] : ['', ''] };
}
// Une ligne effacée reviendrait de l'autre appareil : son annulation se note à part, et se réunit comme le reste. Une version plus ancienne de l'appli ignore z sans rien perdre d'autre.
export const ligneCharge = (k, [d, v]) => `b:${k}§${d}§${v}`, ligneGravure = (k, x) => `g:${k}§${x}`, ligneJour = (s) => `f:${s.id}§${s.date}`, annulee = (K, cle) => (K.z?.[cle] || 0) % 2 === 1, annuler = (K, cle, oui) => { if (annulee(K, cle) !== oui) K.z = { ...K.z, [cle]: (K.z?.[cle] || 0) + 1 }; };
// Ce qui reste à comparer entre deux carnets : tout, sauf les annulations elles-mêmes. Une carte repartie, une charge ou une gravure corrigée, elles, comptent : sans elles, un appareil pas à jour se contredirait tout seul.
export const sansAnnulations = ({ z, ...K }) => K;
export const plusTard = (d) => { const [base, n] = d.split('+'); return `${base}+${String((+n || 0) + 1).padStart(4, '0')}`; };
// Bilans : semaine après semaine, d'après leurs notes. 6 ou plus prolonge la série, moins la casse. Une semaine nettement trop chargée coûte et ne compte pas dans la série ; une séance très excessive retire le grand bonus.
export const SEMAINE = { forte: 200, bonne: 100, trop: -100 };
export function enchainer(w) {
  const r = {}; let serie = 0;
  for (const l of Object.keys(w).sort()) { const [, note, , n = 0, q = 0] = w[l]; if (note !== null && q !== 2) serie = note >= 6 ? serie + 1 : 0; r[l] = [q === 2 ? SEMAINE.trop : note === null || note < 6 ? 0 : Math.round((note >= 8 && !q ? SEMAINE.forte : SEMAINE.bonne) * (1 + Math.min(5, serie - 1) / 10)), note, serie, n, q]; }
  return r;
}
// Ligne par ligne, celle de plus haut rang : la plus récente, puis un ordre fixe. Le même choix dans les deux sens, et à trois appareils dans n'importe quel ordre.
const devant = (p, q) => { for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] > q[i]; return true; };
const unir = (a, b, rang) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map((k) => [k, !Object.hasOwn(a, k) ? b[k] : !Object.hasOwn(b, k) ? a[k] : devant(rang(a[k]), rang(b[k])) ? a[k] : b[k]]));
const texteDe = (x) => JSON.stringify(x);
// Même chrono, ou premier test, jugé différemment sur chaque appareil : une seule carte, la plus belle. Une carte déjà retournée reste toujours.
function rapprocher(o) {
  const la = (k) => o[k] !== undefined, premiers = Object.keys(o).filter((k) => k.startsWith('t0:')).sort(), garde = premiers.find((k) => o[k]) || premiers[0], prise = (d) => ['t0:', 't:', 'l:'].some((g) => o[g + d]), chronos = Object.keys(o).filter((k) => /^[tl]:/.test(k)).map((k) => k.split(':')[1]);
  for (const k of Object.keys(o)) { if (o[k]) continue; const [g, d] = k.split(':'); if ((['t0', 't', 'l'].includes(g) && prise(d)) || (g === 't' && la('l:' + d)) || (g === 't0' && (k !== garde || chronos.some((x) => x <= d)))) delete o[k]; } return o;
}
// Objectif : celui qui a connu le plus de changements ; à égalité, le même objectif reçu à deux dates compte depuis la première.
const suivi = ([but, d, n = 0]) => [n, d ? 1 : 0, -Number(d.replace(/-/g, '')), but];
// Deux appareils : rien ne se perd. Une carte retournée le reste ; retournée sur les deux avant leur premier branchement, sous deux noms différents : toujours le même des deux objets.
export function unirCarnets(a, b) {
  if (!a || !b) return b || a || null; if (a.de !== b.de) return b; const dernier = (k, de) => (devant([a[k] || '', texteDe(de(a))], [b[k] || '', texteDe(de(b))]) ? a : b);
  const z = unir(a.z || {}, b.z || {}, (x) => [x]), cartes = Object.fromEntries(Object.entries(unir(a.o, b.o, (x) => [x ? 1 : 0, x])).filter(([k, x]) => x || !annulee({ z }, k))), gardees = (o) => Object.fromEntries(Object.entries(o).filter(([k, x]) => !annulee({ z }, ligneCharge(k, x)))), textes = (c) => Object.fromEntries([...Object.entries(c.o).filter(([, x]) => x).map(([k]) => [k, [1, annulee({ z }, ligneGravure(k, c.g[k])) ? 0 : 1, c.g[k] || '']]), ...Object.entries(c.g).filter(([k, x]) => !c.o[k] && !annulee({ z }, ligneGravure(k, x))).map(([k, x]) => [k, [0, 1, x]])]), habits = ({ t: { femme, gestes, ...x } }) => x, tenue = dernier('tl', habits), corps = dernier('tf', (x) => x.t.femme ?? null), danse = dernier('tg', (x) => x.t.gestes ?? null), graines = [a.graine, b.graine].filter(Boolean).sort();
  return { de: a.de, c: unir(a.c, b.c, (x) => [x[3] || 0, x[0], texteDe(x)]), w: enchainer(unir(a.w, b.w, (x) => [x[3] || 0, x[1] ?? -1, texteDe([x[4] || 0])])), f: unir(a.f, b.f, (x) => [x[0], texteDe(x)]), p: unir(a.p, b.p, (x) => [x[0], texteDe(x)]),
    o: rapprocher(cartes), g: Object.fromEntries(Object.entries(unir(textes(a), textes(b), (x) => x)).filter(([, x]) => x[2]).map(([k, x]) => [k, x[2]])),   // la gravure est celle de l'appareil où la carte a été retournée
    haut: Math.max(a.haut, b.haut), vu: Math.max(a.vu, b.vu), t: { ...habits(tenue), ...(danse.t.gestes ? { gestes: danse.t.gestes } : {}), ...(corps.t.femme === undefined ? {} : { femme: corps.t.femme }) },
    b: unir(gardees(b.b), gardees(a.b), (x) => [-Number(x[0].replace(/-/g, '')), -x[1]]), ...(Object.keys(z).length ? { z } : {}), r: unir(a.r || {}, b.r || {}, (x) => [x]), tl: tenue.tl, tf: corps.tf, tg: danse.tg, graine: graines[0] || '', v: devant(suivi(a.v), suivi(b.v)) ? a.v : b.v };
}
// Tous les carnets d'un état : ceux dont l'identifiant ne correspond pas, ou qui sont abîmés, sont laissés de côté sans gêner les autres.
export function verifierCarnets(o) {
  const l = []; for (const [k, v] of Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {})) { try { const c = verifierCarnet(v); if (c && k && c.de === k) l.push([k, c]); } catch (e) { console.warn('Carnet écarté', e); } }
  return l.length ? Object.fromEntries(l) : null;
}
export const unirTous = (a, b) => { const sien = (o, k) => (o[k]?.de === k ? o[k] : null); return a && b ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map((k) => [k, unirCarnets(sien(a, k), sien(b, k))]).filter(([, v]) => v)) : b || a || null; };
// Même athlète créé à part sur un autre appareil : son carnet le suit sous le nouvel identifiant.
export function renommerCarnet(o, vieux, neuf) { if (!o?.[vieux]) return o; const { [vieux]: k, ...reste } = o; return { ...reste, [neuf]: unirCarnets(reste[neuf], { ...k, de: neuf, graine: k.graine || vieux }) }; }
