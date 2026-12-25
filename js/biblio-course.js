// Bibliothèque des séances de course : rangée par type, vitesses de l'athlète, ajout à l'agenda.
import { TYPES_COURSE, reglage } from './seances-course.js';
import { distanceTexte, essentiel, mesureTexte, nomSeance, nommer, total, vmaTexte } from './course.js';
import { agendaVue, cleCourse, derouleCourse, essayer, fenetre, graphique, message } from './commun.js';
import { dernierTest, fenetreVma, testTexte } from './vma.js';
import { etat, sauver } from './stockage.js';
import { aujourdhui, dureeTexte, h, id, jourTexte } from './outils.js';

const remplissable = (s) => s.sport === 'course' && !s.retour?.fait;
// Ajoute la séance, ou remplace une course prévue : même place dans l'agenda, même séance chez Intervals.
export function placer(a, contenu, date, heure, ancienne) {
  const { sport = 'course', titre, note, prioritaire, blocs } = contenu, neuf = { titre, note, prioritaire, blocs: structuredClone(blocs), date, heure };
  if (ancienne) Object.assign(ancienne, neuf); else etat.coach.seances.push({ id: id(), sport, athlete: a.id, ...neuf });
  sauver(); return ancienne || etat.coach.seances.at(-1);
}
// Une séance de kiné (sport « muscu ») s'ajoute toujours en plus : elle ne remplace pas une course.
export function fenetrePlacer(a, contenu, date, fini) {
  const enPlus = contenu.sport === 'muscu', nom = nomSeance({ sport: 'course', ...contenu }, a.allures), remplacable = (s) => !enPlus && remplissable(s); date ||= agendaVue.jour > aujourdhui() ? agendaVue.jour : aujourdhui();
  const jour = h('input', { type: 'date', value: date, onchange: () => voir() }), prevues = () => etat.coach.seances.filter((s) => s.athlete === a.id && s.date === jour.value && remplacable(s));
  const heure = h('input', { type: 'time', value: etat.coach.seances.find((s) => s.athlete === a.id && s.date === date && remplacable(s))?.heure || '' }), choix = h('div', { class: 'grands' });
  const poser = (ancienne) => essayer(() => { if (!jour.value) throw new Error('Choisis une date.'); const s = placer(a, contenu, jour.value, heure.value, ancienne); f.fermer(); message(`${nom} : ${jourTexte(s.date)}.`); fini?.(s); });
  const voir = () => { const l = prevues(); choix.replaceChildren(...l.map((s) => h('button', { class: 'principal', onclick: poser(s) }, `Remplacer « ${nomSeance(s, a.allures)} »`)), h('button', { class: l.length ? '' : 'principal', onclick: poser() }, l.length ? 'Ajouter en plus' : 'Ajouter')); };
  const f = fenetre(nom, [h('div', { class: 'deuxchamps' }, h('label', { class: 'champ' }, h('span', {}, 'Jour'), jour), h('label', { class: 'champ' }, h('span', {}, 'Heure (facultatif)'), heure)), choix]); voir();
}

// choisir : on est en train de remplir une séance ; sinon ajout à l'agenda de l'athlète (a), s'il est modifiable ici.
function ouvrirSeance(x, type, { a, allures, choisir, date, fini }) {
  let blocs = x.blocs(); const corps = h('div'), f = fenetre(nomSeance({ sport: 'course', titre: x.titre, blocs }, allures), corps), contenu = () => ({ titre: x.titre, note: x.note, prioritaire: x.prioritaire, blocs });
  function dessiner() {
    const s = { sport: 'course', titre: x.titre, blocs }, t = total(s, allures), nom = nomSeance(s, allures); f.titre(nom);
    const pas = (quoi, nom, dire) => { const r = x.type !== 'test' && reglage(blocs, quoi); if (!r) return null; const bouton = (sens, signe, mot) => { const n = reglage(blocs, quoi, sens).blocs; return h('button', { class: 'rond', 'aria-label': `${nom} : ${mot}`, disabled: !n, onclick: () => { blocs = n; dessiner(); } }, signe); }; return h('div', {}, h('span', {}, nom), bouton(-1, '−', 'moins'), h('b', {}, dire(r.valeur)), bouton(1, '+', 'plus')); };
    corps.replaceChildren(h('p', { class: 'infos' }, x.but), cleCourse(s, allures, nom),
      h('div', { class: 'dosage' }, pas('series', 'Séries', String), pas('fois', 'Répétitions', String), pas('pause', 'Pause entre les séries', (v) => mesureTexte({ mesure: 'temps', valeur: v })), pas('duree', blocs.some((b) => b.etapes.length > 1) ? 'Première partie' : 'Durée', (v) => mesureTexte({ mesure: x.blocs()[0].etapes[0].mesure, valeur: v })), h('p', {}, `${dureeTexte(t.s)} en tout, environ ${distanceTexte(t.m)}`)),
      h('p', {}, x.note), derouleCourse(s, allures),
      type.src.length > 0 && h('details', { class: 'consigne' }, h('summary', {}, 'Pourquoi ça marche'), type.src.map((q) => h('p', {}, h('a', { href: q.url, target: '_blank', rel: 'noopener' }, q.ref), ` : ${q.appui}.`)), h('p', {}, h('small', {}, 'Le nombre de répétitions et les récupérations sont des repères d’entraîneurs.'))),
      (choisir || a) && h('div', { class: 'collant' }, h('button', { class: 'principal geant', onclick: () => { f.fermer(); if (choisir) choisir(contenu()); else fenetrePlacer(a, contenu(), date, fini); } }, choisir ? 'Choisir cette séance' : 'Ajouter à l’agenda')));
  }
  dessiner();
}
let dernierType = '';
export function bibliothequeCourse({ a = null, allures = a?.allures || {}, choisir, date, fini } = {}) {
  const racine = h('div'); let type = dernierType;
  function dessiner() {
    if (a) allures = a.allures; const t = dernierTest(a), vma = vmaTexte(allures);
    const tete = a ? h('button', { class: 'mavma', onclick: () => fenetreVma(a, { fini: dessiner }) }, h('span', {}, h('b', {}, vma ? `VMA ${vma}` : 'Calcule ta VMA'), h('small', {}, vma ? (t ? testTexte(t) : 'd’après tes allures') : 'Un chrono récent suffit : tes vitesses s’affichent partout.')), h('span', { class: 'etiq' }, vma ? 'Nouveau test' : 'Commencer')) : !vma && h('p', { class: 'vide' }, 'Les vitesses s’affichent dès que la VMA est calculée.');
    const boutons = [['', 'Tout'], ...TYPES_COURSE.map((x) => [x.id, x.court])].map(([k, n]) => h('button', { class: k === type ? 'actif' : '', 'aria-pressed': k === type, onclick: () => { type = dernierType = k; const x = racine.querySelector('.types').scrollLeft; dessiner(); racine.querySelector('.types').scrollLeft = x; } }, n));
    racine.replaceChildren(...[tete, h('div', { class: 'types', role: 'group', 'aria-label': 'Type de séance' }, boutons), ...TYPES_COURSE.filter((x) => !type || x.id === type).map((x) => h('section', { class: 'rayon' }, h('h2', {}, x.nom, h('small', {}, x.seances.length)), h('p', { class: 'infos' }, x.aide), h('div', { class: 'grille' }, x.seances.map((q) => {
      const s = { sport: 'course', titre: q.titre, blocs: q.blocs() }, e = essentiel(s, allures), { nom, genre } = nommer(s, allures); return h('button', { class: 'carte seancetype', onclick: () => ouvrirSeance(q, x, { a, allures, choisir, date, fini }) }, h('b', {}, nom), h('small', {}, [...new Set([genre, e.allure, dureeTexte(total(s, allures).s)])].filter((t) => t && !nom.includes(t)).join(' · ')), graphique(s, allures));
    }))))].filter(Boolean));
  }
  dessiner(); requestAnimationFrame(() => { const r = racine.querySelector('.types'), b = r?.querySelector('.actif'); if (b) r.scrollLeft = b.offsetLeft - r.offsetLeft - 18; }); return racine;
}
