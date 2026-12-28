// Éléments partagés par les deux espaces : fenêtres, messages, fiche d'exercice 3D, bibliothèque, agenda.
import { apparenceExos } from './ecran-avatar.js';
import { EXERCICES } from '../3d/exercices.js';
import { SOURCES } from '../3d/sources.js';
import { FAMILLES, TYPES, equivalent, exercice } from './muscu.js';
import { dureeSeance } from './agenda.js';
import { cibleTexte, essentiel, foisTexte, mesureTexte, nomComplet, nomSeance, pauseTexte, profil, repereTexte } from './course.js';
import { icone } from './icones.js';
import { PARCOURS, reussies } from './parcours.js';
import { etat, sauver } from './stockage.js';
import { JOURS, aujourdhui, dureeTexte, h, iso, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

export const EFFORTS = ['Repos', 'Très facile', 'Facile', 'Modéré', 'Un peu dur', 'Dur', 'Dur', 'Très dur', 'Très dur', 'Presque maximal', 'Maximal'];   // échelle d'effort 0-10 (CR-10)

let minuterie;
export function message(texte, erreur = false) {
  let b = document.getElementById('message'); if (!b) { b = h('div', { id: 'message', role: 'status' }); }
  (document.querySelector('dialog[open]:last-of-type') || document.body).append(b); b.textContent = texte; b.className = erreur ? 'erreur' : ''; b.hidden = false; clearTimeout(minuterie); minuterie = setTimeout(() => { b.hidden = true; }, erreur ? 7000 : Math.max(3500, texte.length * 60));
}
// Lance une action et montre l'erreur, s'il y en a une, en clair.
export const essayer = (f) => async (...a) => { try { return await f(...a); } catch (e) { console.warn(e); message(e?.message || String(e), true); } };

export function fenetre(titre, contenu, { large, fermee } = {}) {
  const d = h('dialog', { class: large ? 'large' : '', 'aria-label': titre });
  let ferme = false; const fermer = () => { if (ferme) return; ferme = true; if (d.open) d.close(); d.remove(); fermee?.(); };
  d.append(h('div', { class: 'tete' }, h('h2', {}, titre), h('button', { class: 'rond', 'aria-label': 'Fermer', onclick: fermer }, icone('fermer'))), h('div', { class: 'corps' }, contenu));
  d.addEventListener('close', fermer); d.addEventListener('click', (e) => { if (e.target === d) fermer(); });
  document.body.append(d); d.showModal(); return { fermer, element: d, titre: (t) => { d.querySelector('.tete h2').textContent = t; d.setAttribute('aria-label', t); } };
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
const ROLES = { primaires: ['Principaux', 'primaire'], secondaires: ['En aide', 'secondaire'], stabilisateurs: ['En soutien', 'stabilisateur'] };
let trois = null; export const module3d = () => (trois ||= Promise.all([import('./vue3d.js'), import('../3d/humain.js')]).catch((e) => { trois = null; throw e; }));
// Petite image de l'exercice, prise dans une planche unique rangée dans l'ordre du catalogue (outils/qualite/vignettes.js).
const COLONNES = 8;
export function vignette(idExo) {
  const n = EXERCICES.findIndex((e) => e.id === idExo), v = h('span', { class: 'vignette', 'aria-hidden': 'true' }); if (n < 0) return v;
  v.style.backgroundImage = 'url(vignettes.webp)'; v.style.backgroundPosition = `${((n % COLONNES) / (COLONNES - 1)) * 100}% ${(Math.floor(n / COLONNES) / (Math.ceil(EXERCICES.length / COLONNES) - 1)) * 100}%`; return v;
}
export function ouvrirExercice(idExo, choisir) {
  let vue = null, ouverte = true, demande = 0; const corps = h('div'), f = fenetre(exercice(idExo).nom, corps, { large: true, fermee: () => { ouverte = false; vue?.fermer(); } });
  async function afficher(i) {
    const moi = ++demande, e = exercice(i), autre = equivalent(i), zone = h('div', { class: 'scene' }, h('div', { class: 'attente' }, 'Chargement…')), muscles = h('div'), reglages = h('div', { class: 'reglages3d' });
    // Numéros sur le corps : cachés au départ, un par un en touchant la ligne, ou tous d'un coup avec le bouton.
    const vus = new Set(), lignes = e.attention.map((a, n) => h('button', { 'aria-pressed': 'false', onclick: () => { if (!vus.delete(n)) vus.add(n); numeroter(); } }, a.texte)), tous = h('button', { class: 'pilule', 'aria-pressed': 'false', onclick: () => { const tout = vus.size < lignes.length; vus.clear(); if (tout) lignes.forEach((_, n) => vus.add(n)); numeroter(); } }, 'Numéros');
    const numeroter = () => { vue?.points(vus); lignes.forEach((b, n) => b.setAttribute('aria-pressed', vus.has(n))); const tout = vus.size === lignes.length; tous.classList.toggle('actif', tout); tous.setAttribute('aria-pressed', tout); };
    f.element.querySelector('h2').textContent = e.nom; f.element.scrollTop = 0; vue?.fermer(); vue = null;
    const K = e.kine, sources = [...new Set([...(K?.src || []), ...e.attention.flatMap((a) => a.src || [])])], refs = (l) => l.map((x) => SOURCES[x].ref).join(', ');
    corps.replaceChildren(h('div', { class: 'fiche' }, h('div', { class: 'cadre3d' }, zone, reglages), h('div', {},
      choisir && h('button', { class: 'principal geant', onclick: () => { f.fermer(); choisir(i); } }, 'Choisir cet exercice'),
      K && h('div', { class: 'kine' }, h('p', {}, K.but), h('p', {}, h('b', {}, `${K.dose[0]} × ${K.dose[1]}`), K.dose[3] && ` · ${K.dose[3]}`), K.prudence && h('p', { class: 'prudence' }, K.prudence)),
      h('ol', { class: 'points' }, lignes.map((b) => h('li', {}, b))),
      autre && h('button', { class: 'mouvement', onclick: () => afficher(autre.id) }, vignette(autre.id), h('span', {}, h('small', {}, autre.famille === 'salle' ? 'La version en salle' : 'La version sans machine'), h('b', {}, autre.nom)), icone('echange')),
      h('details', { class: 'consigne' }, h('summary', {}, 'Muscles'), muscles),
      h('details', { class: 'consigne' }, h('summary', {}, 'Sources'), sources.length ? sources.map((x) => h('p', {}, SOURCES[x] ? h('a', { href: SOURCES[x].url, target: '_blank', rel: 'noopener' }, SOURCES[x].ref) : x, K && SOURCES[x]?.appui && ` : ${SOURCES[x].appui}`)) : null,
        K ? h('p', {}, K.doseSrc ? `Séries et répétitions : ${refs(K.doseSrc)}.` : `Séries et répétitions : usage des kinés, sans étude précise${K.rythmeSrc ? ` ; le rythme vient de ${refs(K.rythmeSrc)}` : ''}.`, ' Les consignes sans étude citée sont aussi de l’usage.') : e.attention.some((a) => !a.src) && h('p', {}, 'Une partie des consignes attend encore sa source.')))));
    try {
      const [{ montrer }, { NIVEAUX, nomMuscle }] = await module3d(); if (!ouverte || !zone.isConnected) return;
      muscles.append(...Object.entries(ROLES).filter(([k]) => e.muscles[k]?.length).map(([k, [nom, niveau]]) => { const c = h('i'); c.style.background = NIVEAUX[niveau].css; return h('p', { class: 'muscle' }, c, h('b', {}, K?.etire && k === 'primaires' ? 'Étirés' : nom), ' : ', e.muscles[k].map(nomMuscle).join(', ')); }));
      const v = await montrer(zone, i, apparenceExos()); if (!v) return; if (!ouverte || moi !== demande) { v.fermer(); return; } vue = v;   // un autre exercice demandé entre-temps : cette vue-ci ne remplace pas la nouvelle
      zone.querySelector('.attente')?.remove(); numeroter();
      let pause = false, lent = false; const jeu = h('button', { class: 'rond', 'aria-label': 'Pause', onclick: () => { pause = !pause; vue.pause(pause); jeu.replaceChildren(icone(pause ? 'lecture' : 'pause')); jeu.setAttribute('aria-label', pause ? 'Lecture' : 'Pause'); } }, icone('pause'));
      reglages.append(tous, jeu, h('button', { class: 'rond', 'aria-label': 'Ralenti', onclick: (x) => { lent = !lent; vue.vitesse(lent ? 0.5 : 1); x.currentTarget.classList.toggle('actif', lent); } }, '½'), h('button', { class: 'rond', 'aria-label': 'Changer d’angle', onclick: () => vue.tourner() }, icone('angle')));
    } catch (x) { console.warn(x); const z = zone.querySelector('.attente'); if (z) z.textContent = 'La 3D n’a pas pu se charger. Vérifie ta connexion, puis rouvre la fiche.'; }
  }
  afficher(idExo);
}
const simple = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// ---------- Parcours vers les figures ----------
// L'avancée est celle de la personne qui s'entraîne : dans l'espace coach on voit seulement les étapes.
function ouvrirParcours(p, choisir, fini) {
  const corps = h('div'), perso = !location.hash.startsWith('#/coach') && !choisir, f = fenetre(p.nom, corps, { fermee: fini });
  const noter = (n) => { etat.progres = { ...etat.progres, [p.id]: n }; sauver(); dessiner(); };
  function dessiner() {
    const n = perso ? reussies(etat.progres, p) : -1;
    corps.replaceChildren(h('div', {}, h('div', { class: 'etapes' }, p.etapes.map((e, i) => h('button', { class: `mouvement${i === n ? ' ici' : ''}${i < n ? ' passee' : ''}`, 'aria-current': i === n ? 'step' : null, onclick: () => ouvrirExercice(e.exo, choisir && ((x) => { f.fermer(); choisir(x); })) }, vignette(e.exo), h('span', {}, h('b', {}, exercice(e.exo).nom), h('small', {}, `Objectif : ${e.but}`)), i < n ? h('span', { class: 'complet' }, icone('fait')) : icone('droite')))),
      perso && (n < p.etapes.length ? h('button', { class: 'principal geant', onclick: () => { noter(n + 1); message(n + 1 === p.etapes.length ? 'Figure réussie, bravo !' : 'Bravo, étape suivante !'); } }, n + 1 === p.etapes.length ? 'Figure réussie' : 'Objectif atteint') : h('p', { class: 'complet reussie' }, 'Figure réussie !')),
      perso && n > 0 && h('button', { class: 'discret large', onclick: () => noter(n - 1) }, 'Revenir à l’étape d’avant'),
      h('details', { class: 'consigne' }, h('summary', {}, 'Bon à savoir'), h('p', {}, 'Travaille l’étape 2 à 3 fois par semaine, au début de la séance, et garde des séries propres. En cas de douleur à l’épaule, au coude ou au poignet, reviens à l’étape d’avant.'), h('p', {}, 'Ces objectifs sont des repères d’entraîneurs, pas des seuils prouvés par des études.'),
        p.src.map((x) => h('p', {}, h('a', { href: SOURCES[x].url, target: '_blank', rel: 'noopener' }, SOURCES[x].ref), ` : ${SOURCES[x].appui}`)))));
  }
  dessiner();
}
function carteParcours(p, choisir, refaire) {
  const perso = !location.hash.startsWith('#/coach') && !choisir, n = perso ? reussies(etat.progres, p) : 0, total = p.etapes.length;
  return h('button', { class: 'figure', onclick: () => ouvrirParcours(p, choisir, refaire) }, vignette(p.etapes.at(-1).exo), h('span', {}, h('b', {}, p.nom), h('small', {}, n === total ? 'Réussie' : n ? `Étape ${n + 1} sur ${total}` : `${total} étapes`), perso && n > 0 && h('span', { class: 'jauge' }, Array.from({ length: total }, (_, i) => h('i', { class: i < n ? 'fait' : '' })))));
}

let rayonVu = 'muscu';
// kine et course : ce qu'il faut montrer derrière ces onglets. Sans course, la bibliothèque sert à choisir un exercice.
export function bibliotheque(choisir, { kine, course }) {
  const corps = h('div'), rayons = [['muscu', 'Musculation', () => bibliothequeMuscu(choisir)], ['kine', 'Kiné', kine], ['course', 'Course', course]].filter((r) => r[2]), b = rayons.map(([k, n]) => h('button', { onclick: () => montrer(k) }, n)), montrer = (k) => { rayonVu = k; b.forEach((x, i) => { x.classList.toggle('actif', rayons[i][0] === k); x.setAttribute('aria-pressed', rayons[i][0] === k); }); corps.replaceChildren(rayons.find((r) => r[0] === k)[2]()); };
  montrer(rayons.some((r) => r[0] === rayonVu) ? rayonVu : 'muscu'); return h('div', {}, h('div', { class: 'segments larges rayons' }, b), corps);
}
function bibliothequeMuscu(choisir) {
  const liste = h('div'), cherche = h('input', { type: 'search', placeholder: 'Chercher', 'aria-label': 'Chercher un exercice', oninput: () => remplir() });
  let f = '', type = ''; const choix = (l, agir) => { const b = l.map(([k, n], i) => h('button', { class: i ? '' : 'actif', 'aria-pressed': !i, onclick: (e) => { b.forEach((x) => { x.classList.toggle('actif', x === e.currentTarget); x.setAttribute('aria-pressed', x === e.currentTarget); }); agir(k); remplir(); } }, n)); return b; };
  const familles = choix([['', 'Tous'], ...Object.entries(FAMILLES), ['figures', 'Figures']], (k) => { f = k; });
  const types = h('div', { class: 'types', role: 'group', 'aria-label': 'Partie du corps' }, choix([['', 'Tout'], ...TYPES.filter((t) => t.court).map((t) => [t.id, t.court])], (k) => { type = k; }));
  function remplir() {
    const q = simple(cherche.value), parcours = f === 'figures'; types.hidden = parcours; liste.className = parcours ? 'figures' : '';
    const l = parcours ? PARCOURS.filter((p) => simple(p.nom).includes(q)).map((p) => carteParcours(p, choisir, remplir)) : TYPES.filter((t) => !type || t.id === type).flatMap((t) => {
      const exos = t.exos.map(exercice).filter((e) => (!f || e.famille === f) && simple(`${e.nom} ${t.nom}`).includes(q));
      return exos.length ? [h('section', { class: 'rayon' }, h('h2', {}, t.nom, h('small', {}, exos.length)), h('div', { class: 'galerie' }, exos.map((e) => h('button', { class: 'tuile', onclick: () => ouvrirExercice(e.id, choisir) }, vignette(e.id), h('b', {}, e.nom)))))] : [];
    });
    liste.replaceChildren(...(l.length ? l : [h('p', { class: 'vide' }, parcours ? 'Aucune figure trouvée.' : 'Aucun exercice trouvé.')]));
  }
  remplir(); return h('div', {}, h('div', { class: 'filtres' }, h('div', { class: 'segments' }, familles), cherche), types, liste);
}

// ---------- Une séance de course : dessin, essentiel, déroulé ----------
export const graphique = (s, allures) => h('div', { class: 'profil', 'aria-hidden': 'true' }, profil(s, allures).map((e) => { const i = h('i'); i.style.flexGrow = Math.max(12, e.s); i.style.height = `${Math.round(e.force * 100)}%`; if (e.force > 0.4) i.className = 'vif'; return i; }));
export function cleCourse(s, allures, dejaDit = '') {
  const e = essentiel(s, allures), petit = [e.tour && `${e.tour} par tour`, e.recup && `récupération ${e.recup}`, e.entre].filter(Boolean).join(' · ');
  return h('section', { class: 'cle' }, !(e.allure && dejaDit.includes(e.gros)) && h('b', { class: e.gros.length > 16 ? 'long' : '' }, e.gros), e.allure && h('span', { class: 'allure' }, e.allure), petit && h('small', {}, petit), graphique(s, allures));
}
export const derouleCourse = (s, allures) => h('details', { class: 'consigne' }, h('summary', {}, 'Déroulé'), h('ul', { class: 'deroule' }, s.blocs.map((b) => h('li', {}, h('b', {}, [b.nom, foisTexte(b)].filter(Boolean).join(' · ')), b.etapes.map((x) => { const r = x.valeur !== 1000 && repereTexte(x, allures); return h('span', {}, `${mesureTexte(x)} · ${cibleTexte(x.cible, allures)}${r ? ` (${r})` : ''}`); }), pauseTexte(b) && h('span', {}, `Pause · ${pauseTexte(b)}`)))));

// ---------- Agenda (semaine ou mois) ----------
export const agendaVue = { mode: 'semaine', jour: aujourdhui() };
export function agenda({ seances, allures, ouvrir, ajouter, marque, rafraichir }) {
  const V = agendaVue, mois = V.mode === 'mois', d = lireDate(V.jour), debut = lundiDe(mois ? iso(new Date(d.getFullYear(), d.getMonth(), 1, 12)) : V.jour);
  const n = mois ? Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 0, 12) - lireDate(debut)) / 864e5 + 0.99) : 7, jours = Array.from({ length: mois ? Math.ceil(n / 7) * 7 : 7 }, (_, i) => plusJours(debut, i));
  const aller = (x) => { V.jour = x; rafraichir(); }, pas = (s) => aller(mois ? iso(new Date(d.getFullYear(), d.getMonth() + s, 1, 12)) : plusJours(V.jour, 7 * s));
  const titre = mois ? d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : `Semaine du ${jourTexte(debut).replace(/^\S+ /, '')}`;
  const carte = (s) => { const m = marque?.(s); return h('button', { class: `seance ${s.sport}${s.retour?.fait ? ' faite' : ''}`, title: nomComplet(s, allures), onclick: () => ouvrir(s) }, h('b', {}, nomSeance(s, allures)), !nomSeance(s, allures).includes(dureeTexte(dureeSeance(s, allures))) && h('small', {}, dureeTexte(dureeSeance(s, allures))), m && h('small', { class: 'marque ' + (m[1] || '') }, m[0])); };
  return h('section', { class: 'agenda' },
    h('div', { class: 'tete-agenda' }, h('h1', {}, titre), h('div', { class: 'fleches' }, h('button', { class: 'rond', 'aria-label': 'Précédent', onclick: () => pas(-1) }, icone('gauche')), h('button', { class: 'discret', onclick: () => aller(aujourdhui()) }, 'Aujourd’hui'), h('button', { class: 'rond', 'aria-label': 'Suivant', onclick: () => pas(1) }, icone('droite'))),
      h('div', { class: 'segments' }, [['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, t]) => h('button', { class: V.mode === k ? 'actif' : '', onclick: () => { V.mode = k; rafraichir(); } }, t)))),
    h('div', { class: 'jours ' + V.mode }, jours.map((j, i) => h('div', { class: `jour${j === aujourdhui() ? ' aujourdhui' : ''}${mois && j.slice(0, 7) !== V.jour.slice(0, 7) ? ' dehors' : ''}` },
      h('div', { class: 'date' }, h('button', { class: 'discret', title: 'Voir la semaine', onclick: () => { V.mode = 'semaine'; aller(j); } }, h('span', { class: 'nomjour' }, JOURS[i % 7].slice(0, 3) + ' '), lireDate(j).getDate()), ajouter && h('button', { class: 'discret plus', 'aria-label': `Ajouter une séance le ${jourTexte(j)}`, onclick: () => ajouter(j) }, icone('plus'))),
      seances.filter((s) => s.date === j).sort((a, b) => (a.heure || '99').localeCompare(b.heure || '99')).map(carte)))));
}
