// Éléments partagés par les deux espaces : fenêtres, messages, fiche d'exercice 3D, bibliothèque, agenda.
import { EXERCICES } from '../3d/exercices.js';
import { SOURCES } from '../3d/sources.js';
import { FAMILLES, equivalent, exercice } from './muscu.js';
import { dureeSeance } from './agenda.js';
import { JOURS, aujourdhui, dureeTexte, h, iso, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

export const EFFORTS = ['Repos', 'Très facile', 'Facile', 'Modéré', 'Un peu dur', 'Dur', 'Dur', 'Très dur', 'Très dur', 'Presque maximal', 'Maximal'];   // échelle d'effort 0-10 (CR-10)

let minuterie;
export function message(texte, erreur = false) {
  let b = document.getElementById('message'); if (!b) { b = h('div', { id: 'message', role: 'status' }); }
  (document.querySelector('dialog[open]:last-of-type') || document.body).append(b); b.textContent = texte; b.className = erreur ? 'erreur' : ''; b.hidden = false; clearTimeout(minuterie); minuterie = setTimeout(() => { b.hidden = true; }, erreur ? 7000 : 3500);
}
// Lance une action et montre l'erreur, s'il y en a une, en clair.
export const essayer = (f) => async (...a) => { try { return await f(...a); } catch (e) { console.warn(e); message(e?.message || String(e), true); } };

export function fenetre(titre, contenu, { large, fermee } = {}) {
  const d = h('dialog', { class: large ? 'large' : '', 'aria-label': titre });
  let ferme = false; const fermer = () => { if (ferme) return; ferme = true; if (d.open) d.close(); d.remove(); fermee?.(); };
  d.append(h('div', { class: 'tete' }, h('h2', {}, titre), h('button', { class: 'discret', 'aria-label': 'Fermer', onclick: fermer }, '✕')), h('div', { class: 'corps' }, contenu));
  d.addEventListener('close', fermer); d.addEventListener('click', (e) => { if (e.target === d) fermer(); });
  document.body.append(d); d.showModal(); return { fermer, element: d };
}
export const confirmer = (titre, texte, action = 'Oui', danger = false) => new Promise((oui) => {
  let r = false; const f = fenetre(titre, [h('p', {}, texte), h('div', { class: 'actions' }, h('button', { onclick: () => f.fermer() }, 'Annuler'), h('button', { class: danger ? 'danger' : 'principal', onclick: () => { r = true; f.fermer(); } }, action))], { fermee: () => oui(r) });
});
export async function copier(texte) { try { await navigator.clipboard.writeText(texte); return true; } catch { return false; } }
export function telecharger(nom, contenu, type) { const u = URL.createObjectURL(new Blob([contenu], { type })); h('a', { href: u, download: nom }).click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
// Partage : feuille de partage du téléphone (WhatsApp, SMS, mail...) ; sur PC, copie du lien.
export function fenetrePartage(titre, explication, lien, objet) {
  const zone = h('textarea', { readonly: true, rows: 3, 'aria-label': 'Lien' }); zone.value = lien;
  fenetre(titre, [h('p', {}, explication), zone, h('div', { class: 'actions' },
    navigator.share && h('button', { class: 'principal', onclick: async () => { try { await navigator.share({ title: objet, text: objet, url: lien }); } catch (e) { if (e.name !== 'AbortError') message('Partage impossible : copie le lien.', true); } } }, 'Envoyer…'),
    h('button', { class: navigator.share ? '' : 'principal', onclick: async () => { if (await copier(lien)) message('Lien copié : colle-le dans ton message.'); else { zone.select(); message('Copie le texte sélectionné.'); } } }, 'Copier le lien'))]);
}

// ---------- Fiche 3D ----------
const ROLES = { primaires: ['Muscles principaux', 'primaire'], secondaires: ['Muscles qui aident', 'secondaire'], stabilisateurs: ['Muscles qui stabilisent', 'stabilisateur'] };
let trois = null; const module3d = () => (trois ||= Promise.all([import('./vue3d.js'), import('../3d/humain.js')]).catch((e) => { trois = null; throw e; }));
export function ouvrirExercice(idExo, choisir) {
  let vue = null, ouverte = true; const corps = h('div'), f = fenetre(exercice(idExo).nom, corps, { large: true, fermee: () => { ouverte = false; vue?.fermer(); } });
  async function afficher(i) {
    const e = exercice(i), autre = equivalent(i), zone = h('div', { class: 'scene' }, h('div', { class: 'attente' }, 'Chargement de la 3D…')), muscles = h('div', { class: 'carte' }), reglages = h('div', { class: 'ligne' });
    f.element.querySelector('h2').textContent = e.nom; vue?.fermer(); vue = null;
    corps.replaceChildren(h('div', { class: 'fiche' }, h('div', {}, zone, reglages), h('div', {},
      h('div', { class: 'ligne' }, h('span', { class: 'etiq' }, FAMILLES[e.famille]), autre && h('button', { onclick: () => afficher(autre.id) }, `Équivalent ${FAMILLES[autre.famille].toLowerCase()} : ${autre.nom}`), choisir && h('button', { class: 'principal', onclick: () => { f.fermer(); choisir(i); } }, 'Choisir cet exercice')),
      h('h3', {}, 'Points d’attention'), h('ol', { class: 'points' }, e.attention.map((a) => h('li', {}, a.texte, h('small', {}, a.src ? ['Source : ', a.src.map((x, n) => [n ? ', ' : '', SOURCES[x] ? h('a', { href: SOURCES[x].url, target: '_blank', rel: 'noopener' }, SOURCES[x].ref) : x])] : 'Source à compléter')))),
      h('h3', {}, 'Muscles'), muscles)));
    try {
      const [{ montrer, VUES }, { NIVEAUX, nomMuscle }] = await module3d(); if (!ouverte || !zone.isConnected) return;
      muscles.append(...Object.entries(ROLES).filter(([k]) => e.muscles[k]?.length).map(([k, [nom, niveau]]) => { const i = h('i'); i.style.background = NIVEAUX[niveau].css; return h('div', { class: 'muscle' }, i, h('b', {}, nom), ' : ', e.muscles[k].map(nomMuscle).join(', ')); }));
      vue = await montrer(zone, i); if (!vue) return; if (!ouverte) { vue.fermer(); return; } zone.querySelector('.attente')?.remove();
      const choix = (l, dep, agir) => { const b = l.map(([k, n]) => h('button', { class: k === dep ? 'actif' : '', onclick: (x) => { b.forEach((q) => q.classList.toggle('actif', q === x.currentTarget)); agir(k); } }, n)); return h('div', { class: 'segments' }, b); };
      let pause = false, points = true;
      reglages.append(choix(Object.entries(VUES).map(([k, x]) => [k, x[0]]), 'trois_quarts', (k) => vue.vue(k)), choix([[0.5, '×0,5'], [1, '×1']], 1, (k) => vue.vitesse(k)),
        h('button', { onclick: (x) => { pause = !pause; vue.pause(pause); x.currentTarget.textContent = pause ? 'Lecture' : 'Pause'; } }, 'Pause'), h('button', { class: 'actif', onclick: (x) => { points = !points; vue.points(points); x.currentTarget.classList.toggle('actif', points); } }, 'Repères'));
    } catch (x) { console.warn(x); const a = zone.querySelector('.attente'); if (a) a.textContent = 'La 3D n’a pas pu se charger. Vérifie ta connexion, puis rouvre la fiche. Les points d’attention restent lisibles.'; }
  }
  afficher(idExo);
}
const simple = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function bibliotheque(choisir, famille = '') {
  const liste = h('div', { class: 'grille' }), cherche = h('input', { type: 'search', placeholder: 'Chercher un exercice', 'aria-label': 'Chercher un exercice', oninput: () => remplir() });
  let f = famille; const boutons = [['', 'Tous'], ...Object.entries(FAMILLES)].map(([k, n]) => h('button', { class: k === f ? 'actif' : '', onclick: (e) => { f = k; boutons.forEach((b) => b.classList.toggle('actif', b === e.currentTarget)); remplir(); } }, n));
  function remplir() {
    const q = simple(cherche.value), l = EXERCICES.filter((e) => (!f || e.famille === f) && simple(e.nom).includes(q));
    liste.replaceChildren(...l.map((e) => h('div', { class: 'carte exo' }, h('b', {}, e.nom), h('small', {}, `${FAMILLES[e.famille]} · équivalent : ${equivalent(e.id)?.nom || 'aucun'}`), h('div', { class: 'ligne' }, h('button', { onclick: () => ouvrirExercice(e.id, choisir) }, 'Voir en 3D'), choisir && h('button', { class: 'principal', onclick: () => choisir(e.id) }, 'Choisir')))));
    if (!l.length) liste.append(h('p', { class: 'vide' }, 'Aucun exercice trouvé.'));
  }
  remplir(); return h('div', {}, h('div', { class: 'ligne' }, cherche, h('div', { class: 'segments' }, boutons)), liste);
}

// ---------- Agenda (semaine ou mois) ----------
export const agendaVue = { mode: 'semaine', jour: aujourdhui() };
export function agenda({ seances, allures, ouvrir, ajouter, marque, rafraichir }) {
  const V = agendaVue, mois = V.mode === 'mois', d = lireDate(V.jour), debut = lundiDe(mois ? iso(new Date(d.getFullYear(), d.getMonth(), 1, 12)) : V.jour);
  const n = mois ? Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 0, 12) - lireDate(debut)) / 864e5 + 0.99) : 7, jours = Array.from({ length: mois ? Math.ceil(n / 7) * 7 : 7 }, (_, i) => plusJours(debut, i));
  const aller = (x) => { V.jour = x; rafraichir(); }, pas = (s) => aller(mois ? iso(new Date(d.getFullYear(), d.getMonth() + s, 1, 12)) : plusJours(V.jour, 7 * s));
  const titre = mois ? d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : `Semaine du ${jourTexte(debut).replace(/^\S+ /, '')}`;
  const carte = (s) => { const m = marque?.(s); return h('button', { class: `seance ${s.sport}${s.retour?.fait ? ' faite' : ''}`, title: s.titre, onclick: () => ouvrir(s) }, h('b', {}, s.sport === 'course' ? '🏃 ' : '💪 ', h('span', {}, s.titre)), h('small', {}, [s.heure, dureeTexte(dureeSeance(s, allures)), s.prioritaire && 'prioritaire'].filter(Boolean).join(' · ')), m && h('small', { class: 'marque ' + (m[1] || '') }, m[0])); };
  return h('section', { class: 'agenda' },
    h('div', { class: 'ligne' }, h('button', { 'aria-label': 'Précédent', onclick: () => pas(-1) }, '‹'), h('h2', {}, titre), h('button', { 'aria-label': 'Suivant', onclick: () => pas(1) }, '›'), h('button', { onclick: () => aller(aujourdhui()) }, 'Aujourd’hui'),
      h('div', { class: 'segments' }, [['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, t]) => h('button', { class: V.mode === k ? 'actif' : '', onclick: () => { V.mode = k; rafraichir(); } }, t)))),
    h('div', { class: 'jours ' + V.mode }, jours.map((j, i) => h('div', { class: `jour${j === aujourdhui() ? ' aujourdhui' : ''}${mois && j.slice(0, 7) !== V.jour.slice(0, 7) ? ' dehors' : ''}` },
      h('div', { class: 'date' }, h('button', { class: 'discret', title: 'Voir la semaine', onclick: () => { V.mode = 'semaine'; aller(j); } }, h('span', { class: 'nomjour' }, JOURS[i % 7].slice(0, 3) + ' '), lireDate(j).getDate()), ajouter && h('button', { class: 'discret plus', 'aria-label': `Ajouter une séance le ${jourTexte(j)}`, onclick: () => ajouter(j) }, '+')),
      seances.filter((s) => s.date === j).sort((a, b) => (a.heure || '99').localeCompare(b.heure || '99')).map(carte)))));
}
