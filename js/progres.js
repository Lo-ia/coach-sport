// Écran Progrès : note de la semaine, kilomètres par semaine, VMA, charges par exercice. Une question par carte ; toucher une barre ou un point en donne la valeur.
import { alluresDepuis, kmh, total, vmaTexte } from './course.js';
import { essayer, fenetre, message, vignette } from './commun.js';
import { icone } from './icones.js';
import { blocsVus, chargeKg, cleExo, exercice, nomExo, notees, repsVisees, tenu } from './muscu.js';
import { etatLecture, lues, reliee, relireCourues } from './courses.js';
import { carteSemaine } from './notes.js';
import { testTexte } from './vma.js';
import { athlete, monEspace } from './stockage.js';
import { aujourdhui, h, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

const SEMAINES = 12, court = (d) => lireDate(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), nb = (v, n = 1) => String(+v.toFixed(n)).replace('.', ',');

// ---------- Calculs (sans affichage) ----------
// Kilomètres courus par semaine. l : courses lues chez Intervals ; sinon null, et on compte la distance prévue des séances notées.
export function kilometres(l, seances, allures, jour = aujourdhui()) {
  const ici = lundiDe(jour), courses = seances.filter((s) => s.sport === 'course'), faits = l || courses.filter((s) => s.retour?.fait).map((s) => ({ d: s.date, m: total(s, allures).m }));
  const semaines = Array.from({ length: SEMAINES }, (_, i) => { const d = plusJours(ici, 7 * (i - SEMAINES + 1)), fin = plusJours(d, 6), dedans = (x) => x >= d && x <= fin; return { d, m: faits.filter((c) => dedans(c.d)).reduce((t, c) => t + c.m, 0) }; });
  const debut = semaines.findIndex((s) => s.m), fin = plusJours(ici, 6); return { semaines: debut < 0 ? [] : semaines.slice(Math.min(debut, SEMAINES - 4)), prevu: courses.filter((s) => s.date >= ici && s.date <= fin).reduce((t, s) => t + total(s, allures).m, 0) };
}
export const vmas = (tests) => (tests || []).filter((t) => t.le).map((t) => ({ d: t.le, v: 3600 / alluresDepuis(t.m, t.s).V, test: t })).sort((a, b) => a.d.localeCompare(b.d));
// Meilleure série de chaque séance, exercice par exercice : la plus lourde, puis le plus de répétitions. Sans charge : le plus de répétitions (ou de secondes). La kiné n'est pas une course au progrès : elle n'y figure pas.
// prevu : pour les récompenses, des répétitions sans charge ne comptent que jusqu'à ce qui était demandé. En faire trop n'est pas un progrès. Exercice présent deux fois dans la séance : la plus haute des deux demandes.
export function charges(seances, prevu = false) {
  const o = new Map(), num = (t) => { const m = /\d+(?:[.,]\d+)?/.exec(String(t ?? '')); return m ? +m[0].replace(',', '.') : 0; };
  for (const s of seances.filter((x) => x.sport === 'muscu' && x.retour).sort((a, b) => a.date.localeCompare(b.date))) for (const [exo, l] of notees(s)) {
    if (exercice(exo)?.famille === 'kine') continue; const memes = blocsVus(s).flatMap((b) => b.exos).filter((y) => cleExo(y) === exo), x = memes[0], haut = !prevu ? Infinity : Math.max(0, ...memes.map((y) => repsVisees(y).max || Infinity)), series = l.map((q) => ({ d: s.date, kg: chargeKg(q.charge) || 0, reps: Math.min(haut, num(q.reps)) })).filter((q) => q.kg || q.reps); if (!series.length) continue;
    const mieux = series.reduce((a, b) => (b.kg - a.kg || b.reps - a.reps) > 0 ? b : a), e = o.get(exo) || { exo, nom: nomExo(exercice(exo) ? { exo } : { nom: exo }), l: [], secondes: false }; if (x) e.secondes = tenu(x);
    const meme = e.l.at(-1); if (meme?.d === s.date) { if ((mieux.kg - meme.kg || mieux.reps - meme.reps) > 0) e.l[e.l.length - 1] = mieux; } else e.l.push(mieux); o.set(exo, e);
  }
  return [...o.values()].map((e) => { const lourd = e.l.some((p) => p.kg), l = lourd ? e.l.filter((p) => p.kg) : e.l; return { ...e, unite: lourd ? 'kg' : e.secondes ? 's' : 'reps', l: l.map((p) => ({ ...p, v: lourd ? p.kg : p.reps })) }; }).sort((a, b) => b.l.at(-1).d.localeCompare(a.l.at(-1).d) || b.l.length - a.l.length);
}
// Deux ou trois repères ronds pour lire la hauteur.
export function reperesRonds(min, max) {
  const brut = (max - min || max * 0.1 || 1) / 2, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= brut - 1e-9), bas = Math.floor(min / pas + 1e-9) * pas, l = []; for (let v = bas; l.length < 5; v += pas) { l.push(+v.toFixed(6)); if (v >= max - 1e-9 && l.length > 1) break; } return l;
}

// ---------- Dessin ----------
const lignes = (reperes, unite) => { const bas = reperes[0], haut = reperes.at(-1); return reperes.map((v) => { const e = h('span', { class: 'repere' }, h('small', {}, nb(v, 2) + (v === haut && unite ? ` ${unite}` : ''))); e.style.bottom = `${((v - bas) / (haut - bas)) * 100}%`; return e; }); };
// Le chiffre du haut suit ce qu'on touche ; à l'ouverture, c'est le plus récent.
function lisible(points, gros) { const b = h('b'), sous = h('small'), marques = []; return { tete: h('div', { class: 'valeur', 'aria-live': 'polite' }, b, sous), marques, voir: (i) => { b.textContent = gros(points[i]); sous.textContent = points[i].dit; marques.forEach((m, k) => m.classList.toggle('ici', k === i)); } }; }
const bouton = (p, texte, voir) => h('button', { 'aria-label': `${p.dit} : ${texte}`, onclick: voir, onpointerenter: (e) => { if (e.pointerType === 'mouse') voir(); }, onfocus: voir });
const chiffres = (points, gros) => h('details', { class: 'chiffres-lus' }, h('summary', {}, 'Voir les chiffres'), h('table', {}, h('tbody', {}, [...points].reverse().map((p) => h('tr', {}, h('td', {}, p.dit), h('td', {}, gros(p)))))));
function barres(points, gros, unite) {
  const R = lisible(points, gros), rep = reperesRonds(0, Math.max(...points.map((p) => p.v))), haut = rep.at(-1);
  const zone = h('div', { class: 'trace' }, lignes(rep, unite), h('div', { class: 'barres' }, points.map((p, i) => { const trait = h('i'), b = bouton(p, gros(p), () => R.voir(i)); trait.style.height = `${(p.v / haut) * 100}%`; b.append(trait); R.marques.push(b); return b; })));
  R.voir(points.length - 1); return [R.tete, zone, h('div', { class: 'dates' }, h('small', {}, court(points[0].d)), h('small', {}, 'cette semaine')), chiffres(points, gros)];
}
const NS = 'http://www.w3.org/2000/svg';
function tracer(points, bas, haut) {
  const t0 = +lireDate(points[0].d), large = +lireDate(points.at(-1).d) - t0 || 1, xy = points.map((p) => [((+lireDate(p.d) - t0) / large) * 100, 100 - ((p.v - bas) / (haut - bas || 1)) * 100]);
  const s = document.createElementNS(NS, 'svg'), l = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); l.setAttribute('d', 'M' + xy.map((q) => q.map((v) => v.toFixed(2)).join(' ')).join('L')); l.setAttribute('vector-effect', 'non-scaling-stroke'); s.append(l); return { s, xy };
}
function courbe(points, gros, unite) {
  const R = lisible(points, gros); if (points.length < 2) { R.voir(0); return [R.tete]; }
  const v = points.map((p) => p.v), rep = reperesRonds(Math.min(...v), Math.max(...v)), { s, xy } = tracer(points, rep[0], rep.at(-1));
  const zone = h('div', { class: 'trace ligne-vue' }, lignes(rep, unite), h('div', { class: 'marques' }, s, points.map((p, i) => { const b = bouton(p, gros(p), () => R.voir(i)); b.style.left = `${xy[i][0]}%`; b.style.top = `${xy[i][1]}%`; R.marques.push(b); return b; })));
  R.voir(points.length - 1); return [R.tete, zone, h('div', { class: 'dates' }, h('small', {}, court(points[0].d)), h('small', {}, court(points.at(-1).d))), chiffres(points, gros)];
}

// ---------- Écran ----------
const UNITES = { kg: 'kg', s: 's', reps: 'répétitions' };
const valeur = (e, p) => (e.unite === 'kg' ? `${nb(p.kg, 2)} kg` : `${nb(p.v)} ${e.unite === 's' ? 's' : p.v > 1 ? 'répétitions' : 'répétition'}`);
const fenetreCharge = (e) => fenetre(e.nom, [h('div', { class: 'muscu' }, courbe(e.l.map((p) => ({ ...p, dit: `${jourTexte(p.d)}${e.unite === 'kg' && p.reps ? ` · ${nb(p.reps)} ${e.secondes ? 's' : 'répétitions'}` : ''}` })), (p) => valeur(e, p), e.unite === 'reps' ? '' : UNITES[e.unite])), h('p', { class: 'aide' }, e.l.length < 2 ? 'La courbe apparaît dès la deuxième séance.' : 'La meilleure série de chaque séance.')]);
function rangee(e) {
  const p = e.l.at(-1), d = p.v - e.l[0].v, v = e.l.map((x) => x.v), bas = Math.min(...v), haut = Math.max(...v), mini = e.l.length > 1 ? tracer(e.l, bas === haut ? bas - 1 : bas, bas === haut ? haut + 1 : haut).s : null; mini?.setAttribute('class', 'mini');
  return h('button', { class: 'mouvement', onclick: () => fenetreCharge(e) }, exercice(e.exo) && vignette(e.exo), h('span', {}, h('b', {}, e.nom), h('small', {}, `${valeur(e, p)}${e.l.length > 1 ? (d ? ` · ${d > 0 ? '+' : '−'}${nb(Math.abs(d), 2)} depuis le ${court(e.l[0].d)}` : ' · stable') : ''}`)), mini, icone('droite'));
}
export function ecranProgres(rafraichir) {
  const E = monEspace(), a = E.direct && athlete(E.athlete.id), lu = reliee(), K = kilometres(lu ? lues() : null, E.seances, E.allures), tests = vmas(a?.tests), C = charges(E.seances), L = etatLecture(), km = (p) => `${nb(p.v)} km`;
  const semaines = K.semaines.map((s, i, l) => ({ d: s.d, v: s.m / 1000, dit: i === l.length - 1 ? `cette semaine${K.prevu ? `, sur ${nb(K.prevu / 1000, 0)} prévus` : ''}` : `semaine du ${court(s.d)}` }));
  const relire = h('button', { class: 'discret', onclick: essayer(async () => { relire.disabled = true; relire.textContent = 'Lecture…'; try { if (await relireCourues(true)) message('Courses à jour.'); } finally { rafraichir(); } }) }, 'Relire maintenant');
  const vu = L.vu && new Date(L.vu), quand = vu && `${vu.toDateString() === new Date().toDateString() ? 'aujourd’hui' : vu.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${vu.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  const source = lu ? h('div', { class: 'source' }, h('small', { class: L.souci ? 'alerte' : '' }, L.souci ? `Courses non relues : ${L.souci}` : quand ? `Lu sur Intervals ${quand}.` : 'Première lecture de tes courses…'), relire) : h('p', { class: 'aide' }, E.direct ? ['Compté d’après tes séances notées. Pour tes vrais kilomètres, ', h('a', { href: '#/coach/reglages' }, 'relie Intervals'), '.'] : 'Compté d’après tes séances notées.');
  return h('div', { class: 'progres' }, h('h1', {}, 'Progrès'),
    carteSemaine(E, a, (s) => { location.hash = '#/moi/seance/' + s.id; }),
    h('section', { class: 'carte course' }, h('h2', {}, 'Kilomètres par semaine'), semaines.length ? barres(semaines, km, 'km') : h('p', { class: 'vide' }, lu ? (L.vu ? 'Aucune course sur les 12 dernières semaines.' : 'Tes courses s’affichent dès qu’Intervals les a données.') : 'Tes kilomètres s’affichent dès ta première course notée.'), L.strava > 0 && lu && h('p', { class: 'aide' }, 'Certaines courses viennent de Strava, qui interdit de les relire ailleurs : elles manquent ici. Relie ta montre directement à Intervals pour les avoir.'), source),
    h('section', { class: 'carte course' }, h('h2', {}, 'VMA'), tests.length ? courbe(tests.map((t) => ({ ...t, dit: `${testTexte(t.test)}, ${jourTexte(t.d)}` })), (p) => `${kmh(3600 / p.v)} km/h`, 'km/h') : E.allures?.V ? h('div', { class: 'valeur' }, h('b', {}, vmaTexte(E.allures))) : h('p', { class: 'vide' }, 'Elle s’affiche après ton premier test.'), tests.length === 1 && h('p', { class: 'aide' }, 'La courbe apparaît au prochain test.')),
    h('section', { class: 'charges' }, h('h2', {}, 'Charges par exercice'), C.length ? [h('div', { class: 'tour' }, C.slice(0, 6).map(rangee)), C.length > 6 && h('details', { class: 'consigne' }, h('summary', {}, `Les ${C.length - 6} autres`), h('div', { class: 'tour' }, C.slice(6).map(rangee)))] : h('p', { class: 'vide' }, 'Elles s’affichent dès ta première séance de muscu notée.')));
}
