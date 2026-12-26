// Création et modification d'une séance (espace coach). Le brouillon reste en mémoire si l'on change d'écran avant d'enregistrer.
import { ZONES, allureTexte, cibleTexte, degeler, distanceTexte, lireAllure, mesureTexte, metres, nomSeance, temps, total } from './course.js';
import { bibliothequeCourse, placer } from './biblio-course.js';
import { seanceCourse } from './seances-course.js';
import { FAMILLES, MODELES_MUSCU, basculer, dureeMuscu, equivalent, exercice, familleDe, nomExo, prescrire, recaler } from './muscu.js';
import { SEANCES_KINE, bibliothequeKine, contenuKine } from './kine.js';
import { bibliotheque, confirmer, essayer, fenetre, message, ouvrirExercice } from './commun.js';
import { athlete, etat, sauver, seance } from './stockage.js';
import { verifierSeance } from './seances.js';
import { icone } from './icones.js';
import { aujourdhui, dureeTexte, h, id, jourTexte } from './outils.js';

export let brouillon = null;
export const abandonner = () => { brouillon = null; };
export function nouveau(sport, date, idAthlete) {
  brouillon = { neuf: true, change: false, s: { id: id(), athlete: idAthlete, sport, date, heure: '', titre: '', note: '', prioritaire: false, blocs: sport === 'course' ? seanceCourse('footing').blocs() : [{ nom: 'Bloc 1', exos: [] }] } };
  if (sport === 'course') brouillon.s.titre = 'Footing';
}
// Ajouter une séance un jour donné : la course se choisit dans la bibliothèque, ou s'écrit soi-même.
export function fenetreAjout(a, date, ouvrir, rafraichir) {
  const creer = (sport) => { f.fermer(); nouveau(sport, date, a.id); ouvrir(brouillon.s.id); };
  const f = fenetre(`Ajouter le ${jourTexte(date)}`, h('div', { class: 'grands' }, h('button', { onclick: () => { f.fermer(); choisirCourse(a.allures, (q) => { placer(a, q, date, ''); message(`${nomSeance({ sport: 'course', ...q }, a.allures)} : ${jourTexte(date)}.`); rafraichir(); }); } }, icone('course'), 'Course', h('small', {}, 'Choisir dans la bibliothèque')), h('button', { onclick: () => creer('course') }, icone('course'), 'Course sur mesure', h('small', {}, 'Écrire la séance étape par étape')), h('button', { onclick: () => creer('muscu') }, icone('muscu'), 'Muscu, calisthénie ou kiné')));
}
export function choisirCourse(allures, suite) { const f = fenetre('Choisir une course', bibliothequeCourse({ allures, choisir: (q) => { f.fermer(); suite(q); } }), { large: true }); }
// Brouillon repris tel quel, sauf si la séance a changé ailleurs entre-temps (remplacée, reçue de nouveau, supprimée).
const contenu = (s) => JSON.stringify([s.date, s.heure, s.titre, s.note, s.prioritaire, s.blocs]);
const perime = (s) => (s ? brouillon.origine !== contenu(s) : !brouillon.neuf);
export function editer(i) { const s = seance(i); if (brouillon?.s.id !== i || perime(s)) brouillon = s && { neuf: false, change: false, origine: contenu(s), s: structuredClone(s) }; return brouillon; }
// Rappel d'une séance non enregistrée ; « qui » le limite à un athlète.
export const bandeauBrouillon = (ouvrir, rafraichir, qui = brouillon?.s.athlete) => brouillon?.change && brouillon.s.athlete === qui && !perime(seance(brouillon.s.id)) && h('div', { class: 'bandeau' }, `Séance non enregistrée : « ${brouillon.s.titre ? nomSeance(brouillon.s, athlete(brouillon.s.athlete)?.allures) : 'sans titre'} ». `, h('button', { onclick: () => ouvrir(brouillon.s.id) }, 'Reprendre'), h('button', { onclick: () => { abandonner(); rafraichir(); } }, 'Abandonner'));

const champ = (nom, e, classe = '') => h('label', { class: 'champ ' + classe }, h('span', {}, nom), e);
const nombre = (v, min, max, f, nom) => h('input', { type: 'number', inputmode: 'numeric', min, max, value: v, 'aria-label': nom, onchange: (e) => { const x = Math.min(max, Math.max(min, Math.round(+e.target.value || min))); e.target.value = x; f(x); } });
const texte = (v, f, att = {}) => h('input', { type: 'text', value: v ?? '', oninput: (e) => f(e.target.value), ...att });
const choix = (options, v, f, nom) => h('select', { 'aria-label': nom, onchange: (e) => f(e.target.value) }, options.map(([k, t]) => h('option', { value: k, selected: String(k) === String(v) }, t)));
const deplacer = (l, i, d) => { const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; };
const outils = (l, i, refaire, quoi) => h('div', { class: 'outils' },
  h('button', { class: 'discret', 'aria-label': `Monter ${quoi}`, disabled: i === 0, onclick: () => { deplacer(l, i, -1); refaire(); } }, '↑'), h('button', { class: 'discret', 'aria-label': `Descendre ${quoi}`, disabled: i === l.length - 1, onclick: () => { deplacer(l, i, 1); refaire(); } }, '↓'),
  h('button', { class: 'discret', 'aria-label': `Dupliquer ${quoi}`, onclick: () => { l.splice(i + 1, 0, structuredClone(l[i])); refaire(); } }, '⧉'), h('button', { class: 'discret', 'aria-label': `Retirer ${quoi}`, onclick: () => { l.splice(i, 1); refaire(); } }, '✕'));

export function ecranEditeur(retour) {
  const B = brouillon, s = B.s, a = athlete(s.athlete), racine = h('div', { class: 'editeur' });
  const resume = h('p', { class: 'resume' }), majResume = () => { B.change = true; resume.textContent = resumeTexte(); };
  const resumeTexte = () => { if (s.sport === 'course') { const t = total(s, a.allures); return [...new Set([nomSeance(s, a.allures), dureeTexte(t.s), distanceTexte(t.m)])].join(' · '); } const n = s.blocs.reduce((x, b) => x + b.exos.reduce((y, e) => y + e.series, 0), 0); return `Environ ${dureeTexte(dureeMuscu(s))} · ${n} séries`; };
  const enregistrer = essayer(() => {
    if (s.sport === 'muscu') { s.blocs = s.blocs.filter((b) => b.exos.length); if (!s.blocs.length) { s.blocs = [{ nom: 'Bloc 1', exos: [] }]; dessiner(); throw new Error('Ajoute au moins un exercice.'); } }
    if (s.sport === 'course' && s.date >= aujourdhui() && !seance(s.id)?.retour?.fait) s.blocs = degeler(s.blocs);   // séance manquée puis reportée : elle suit la VMA du moment
    const garde = seance(s.id), v = verifierSeance({ ...s, titre: s.titre.trim() || (s.sport === 'course' ? 'Course' : 'Musculation') }), propre = { ...s, ...(garde?.retour ? { retour: recaler(garde.retour, garde, v) } : {}), ...(garde?.intervals ? { intervals: garde.intervals } : {}), ...v }, l = etat.coach.seances, i = l.findIndex((x) => x.id === s.id);
    if (i < 0) l.push(propre); else l[i] = propre; sauver(); brouillon = null; message('Séance enregistrée.'); retour(propre.date);
  });

  function etapeCourse(b, e, i) {
    const enMin = e.mesure === 'temps' && e.valeur % 60 === 0, unite = e.mesure === 'distance' ? 'm' : enMin ? 'min' : 's', maj = () => { majResume(); };
    const c = e.cible, detail = c.genre === 'allure' ? [['min', 'de'], ['max', 'à']].map(([k, n]) => champ(n, texte(allureTexte(c[k]), () => {}, { class: 'court', 'aria-label': `Allure ${n} (min:s par km)`, onchange: (x) => { const v = lireAllure(x.target.value); if (v) c[k] = v; else message('Allure attendue sous la forme 3:45.', true); if (c.min > c.max) [c.min, c.max] = [c.max, c.min]; dessiner(); } }))) : c.genre === 'effort' ? champ('sur 10', nombre(c.niveau, 1, 10, (v) => { c.niveau = v; maj(); }, 'Effort sur 10')) : c.genre === 'zone' ? h('small', { class: a.allures[c.zone] ? '' : 'alerte' }, cibleTexte(c, a.allures).split(' · ').pop()) : null;
    return h('div', { class: 'etape' },
      nombre(e.mesure === 'temps' && enMin ? e.valeur / 60 : e.valeur, 1, 100000, (x) => { e.valeur = unite === 'min' ? x * 60 : x; maj(); }, 'Quantité'),
      choix([['min', 'min'], ['s', 's'], ['m', 'm']], unite, (u) => { const n = unite === 'min' ? e.valeur / 60 : e.valeur; b.etapes[i] = u === 'm' ? metres(Math.max(50, unite === 'm' ? n : 1000), c, e.lap) : temps(u === 'min' ? (unite === 's' ? Math.max(1, Math.round(n / 60)) : Math.min(n, 60)) * 60 : unite === 'min' ? Math.min(45, n * 10) : 45, c, e.lap); dessiner(); }, 'Unité'),
      choix([...Object.entries(ZONES).map(([k, z]) => ['zone:' + k, z.nom]), ['allure', 'Allure précise'], ['effort', 'Effort ressenti'], ...[1, 2, 3, 4, 5].map((z) => ['fc:' + z, `Cardio zone ${z}`]), ['libre', 'Libre']], c.genre === 'zone' ? 'zone:' + c.zone : c.genre === 'fc' ? 'fc:' + c.zone : c.genre,
        (v) => { const [g, z] = v.split(':'); e.cible = g === 'zone' ? { genre: g, zone: z } : g === 'fc' ? { genre: g, zone: +z } : g === 'allure' ? { genre: g, min: 230, max: 237 } : g === 'effort' ? { genre: g, niveau: 8 } : { genre: 'libre' }; dessiner(); }, 'Cible'),
      detail, h('label', { class: 'case', title: 'L’étape se termine quand l’athlète appuie sur LAP' }, h('input', { type: 'checkbox', checked: e.lap, onchange: (x) => { e.lap = x.target.checked; maj(); } }), 'fin au bouton LAP'), outils(b.etapes, i, dessiner, 'l’étape'));
  }
  const choisirExo = (f) => { const w = fenetre('Choisir un exercice', bibliotheque(...((prendre) => [prendre, { kine: () => bibliothequeKine({ choisir: prendre }) }])((i) => { w.fermer(); f(i); })), { large: true }); };
  function exoMuscu(b, x, i) {
    const autre = equivalent(x.exo), maj = (k) => (v) => { x[k] = v; majResume(); };
    return h('div', { class: 'prescrit' }, h('div', { class: 'ligne' }, h('b', {}, nomExo(x)), exercice(x.exo) && h('button', { class: 'discret', onclick: () => ouvrirExercice(x.exo) }, 'Voir en 3D'), h('button', { class: 'discret', onclick: () => choisirExo((n) => { if (n !== x.exo) { const p = prescrire(n), avant = exercice(x.exo)?.kine, garde = !avant && !exercice(n).kine; Object.assign(x, garde ? { reps: p.reps } : { ...p }); } x.exo = n; delete x.nom; dessiner(); }) }, 'Changer'), outils(b.exos, i, dessiner, 'l’exercice')),
      autre && h('small', {}, `Équivalent ${FAMILLES[autre.famille].toLowerCase()} : ${autre.nom} (l’athlète peut basculer)`),
      h('div', { class: 'champs' }, champ('Séries', nombre(x.series, 1, 20, maj('series'), 'Séries')), champ('Répétitions ou durée', texte(x.reps, maj('reps'), { maxlength: 40 })), champ('Charge', texte(x.charge, maj('charge'), { maxlength: 40, placeholder: 'ex. 40 kg' })), champ('Reps en réserve', texte(x.rir, maj('rir'), { maxlength: 10 })), champ('Repos (s)', nombre(x.repos, 0, 900, maj('repos'), 'Repos en secondes')), champ('Consigne', texte(x.note, maj('note'), { maxlength: 300 }), 'grand')));
  }
  const bloc = (b, i) => h('section', { class: 'carte bloc' },
    h('div', { class: 'ligne' }, texte(b.nom, (v) => { b.nom = v; B.change = true; }, { class: 'nombloc', 'aria-label': 'Nom du bloc', maxlength: 60 }), s.sport === 'course' && h('div', { class: 'fois' }, 'Séries ', nombre(b.series || 1, 1, 10, (v) => { if (v > 1) { b.series = v; b.pause ??= 180; } else { delete b.series; delete b.pause; } dessiner(); }, 'Nombre de séries'), ' Répétitions ', nombre(b.fois, 1, 50, (v) => { b.fois = v; majResume(); }, 'Nombre de répétitions')),
      b.series > 1 && h('label', { class: 'fois' }, 'Pause entre les séries ', choix([...new Set([0, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, b.pause])].sort((x, y) => x - y).map((v) => [v, v ? mesureTexte({ mesure: 'temps', valeur: v }) : 'aucune']), b.pause, (v) => { b.pause = +v; majResume(); }, 'Pause entre les séries')), outils(s.blocs, i, dessiner, 'le bloc')),
    s.sport === 'course' ? [b.etapes.map((e, k) => etapeCourse(b, e, k)), h('button', { onclick: () => { b.etapes.push(temps(300, { genre: 'zone', zone: 'E' })); dessiner(); } }, '+ Étape')]
      : [b.exos.map((x, k) => exoMuscu(b, x, k)), h('button', { onclick: () => choisirExo((n) => { b.exos.push(prescrire(n)); dessiner(); }) }, '+ Exercice')]);

  async function partirDe(q, avecNote) {
    if ((B.change || !B.neuf) && !(await confirmer('Remplacer le contenu ?', `« ${nomSeance({ sport: s.sport, ...q }, a.allures)} » remplace les blocs actuels de cette séance.`, 'Remplacer'))) { dessiner(); return; }
    s.blocs = q.blocs; s.titre = q.titre; s.prioritaire = !!q.prioritaire; if (avecNote) s.note = q.note; dessiner();
  }
  let premier = true;
  function dessiner() {
    if (!premier) B.change = true; premier = false; resume.textContent = resumeTexte();
    racine.replaceChildren(...[
      h('div', { class: 'ligne' }, h('button', { onclick: () => retour(s.date) }, '‹ Retour'), h('h2', {}, `${s.sport === 'course' ? 'Course' : 'Muscu / calisthénie'} · ${a.nom}`)),
      h('section', { class: 'carte champs' }, champ(s.sport === 'course' ? 'Type de séance' : 'Titre', texte(s.titre, (v) => { s.titre = v; B.change = true; }, { maxlength: 120 }), 'grand'),
        champ('Date', h('input', { type: 'date', value: s.date, required: true, onchange: (e) => { if (e.target.value) { s.date = e.target.value; B.change = true; } } })), champ('Heure (facultatif)', h('input', { type: 'time', value: s.heure, onchange: (e) => { s.heure = e.target.value; B.change = true; } })),
        s.sport === 'course' ? h('button', { onclick: () => choisirCourse(a.allures, (q) => partirDe(q, true)) }, 'Choisir dans la bibliothèque') : champ('Partir d’un modèle', choix([['', 'Choisir…'], ...MODELES_MUSCU.map((m) => [m.cle, m.titre]), ...SEANCES_KINE.map((m) => [m.cle, `Kiné · ${m.titre}`])], '', (k) => { const m = MODELES_MUSCU.find((x) => x.cle === k), q = SEANCES_KINE.find((x) => x.cle === k); if (m) partirDe({ ...m, blocs: m.blocs() }); else if (q) partirDe(contenuKine(q), true); }, 'Modèle')),
        h('label', { class: 'case' }, h('input', { type: 'checkbox', checked: s.prioritaire, onchange: (e) => { s.prioritaire = e.target.checked; B.change = true; } }), 'Séance prioritaire'),
        champ('Consigne pour l’athlète', h('textarea', { rows: 2, maxlength: 1500, value: s.note, oninput: (e) => { s.note = e.target.value; B.change = true; } }), 'grand')),
      s.sport === 'muscu' && familleDe(s) !== 'kine' && h('div', { class: 'ligne' }, 'Toute la séance en version : ', Object.entries(FAMILLES).map(([k, n]) => h('button', { onclick: () => { s.blocs.forEach((b) => { b.exos = b.exos.map((x) => basculer(x, k)); }); dessiner(); } }, n))),
      ...s.blocs.map(bloc), h('button', { onclick: () => { s.blocs.push(s.sport === 'course' ? { nom: 'Bloc', fois: 1, etapes: [temps(300, { genre: 'zone', zone: 'E' })] } : { nom: `Bloc ${s.blocs.length + 1}`, exos: [] }); dessiner(); } }, '+ Bloc'),
      s.sport === 'course' && h('button', { onclick: () => { const n = s.blocs.findIndex((b) => /^retour/i.test(b.nom)); s.blocs.splice(n < 0 ? s.blocs.length : n, 0, { ...seanceCourse('30-30').blocs()[1], nom: 'Séries', fois: 10 }); dessiner(); } }, '+ Séries (2 × 10 × 30/30)'),
      h('div', { class: 'barre' }, resume, !B.neuf && h('button', { class: 'danger', onclick: async () => { if (!(await confirmer('Supprimer la séance ?', `« ${nomSeance(s, a.allures)} », ${jourTexte(s.date)}. ${s.intervals ? 'Elle restera chez Intervals : supprime-la aussi là-bas. ' : ''}C’est définitif.`, 'Supprimer', true))) return; etat.coach.seances = etat.coach.seances.filter((x) => x.id !== s.id); sauver(); brouillon = null; message('Séance supprimée.'); retour(s.date); } }, 'Supprimer'), h('button', { class: 'principal', onclick: enregistrer }, 'Enregistrer'))].filter(Boolean));
  }
  dessiner(); return racine;
}
