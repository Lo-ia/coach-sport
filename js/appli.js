// Point d'entrée : choix de l'espace, navigation, écrans.
import * as coach from './coach.js';
import * as moi from './athlete.js';
import { confirmer, essayer, fenetre, message, telecharger } from './commun.js';
import { icone } from './icones.js';
import { avantMontre, avantPlan, demarrerAppareils } from './appareils.js';
import { demarrerCourues } from './courses.js';
import { ecranAvatar, nouveauteAvatar, quitterAvatar } from './ecran-avatar.js';
import { ecranProgres } from './progres.js';
import { demarrerRelais } from './relais.js';
import { demarrerSynchro } from './synchro.js';
import { demarrerSuivi } from './suivi.js';
import { alerte, bloque, charger, debloquer, donneesAbimees, etat, monEspace, sauver, surChangement } from './stockage.js';
import { aujourdhui, h } from './outils.js';

const MENUS = { coach: [['agenda', 'Agenda'], ['athletes', 'Athlètes'], ['exercices', 'Exercices'], ['reglages', 'Réglages']], moi: [['avatar', 'Avatar'], ['jour', 'Séances'], ['agenda', 'Agenda'], ['progres', 'Progrès'], ['exercices', 'Exercices']] };
const ECRANS = {
  coach: { agenda: () => coach.ecranAgenda(afficher), athletes: coach.ecranAthletes, athlete: (i) => coach.ecranAthlete(i, afficher), exercices: () => coach.ecranBibliotheque(afficher), reglages: () => coach.ecranReglages(afficher), seance: (i) => coach.ecranSeance(i, afficher) },
  moi: { jour: () => moi.ecranJour(afficher), agenda: () => moi.ecranAgenda(afficher), avatar: ecranAvatar, progres: () => ecranProgres(afficher), exercices: moi.ecranExercices, seance: (i) => moi.ecranSeance(i, afficher), faire: (i) => moi.ecranFaire(i, afficher), modifier: moi.ecranModifier },
};
const racine = document.getElementById('appli');
// Page d'accueil : l'avatar, dès qu'il y a un plan ; les séances sinon.
const accueil = () => (etat.espace === 'coach' ? 'coach/agenda' : monEspace().athlete && monEspace().seances.length ? 'moi/avatar' : 'moi/jour');
const choisirEspace = essayer((e) => { etat.espace = e; sauver(); location.hash = '/' + accueil(); });
const bienvenue = () => h('main', { class: 'choix' }, h('h1', {}, 'Coach sport'), h('div', { class: 'grands' }, h('button', { onclick: () => choisirEspace('coach') }, 'Entraîner', h('small', {}, 'Je prépare des séances')), h('button', { onclick: () => choisirEspace('athlete') }, 'M’entraîner', h('small', {}, 'Je suis mes séances'))));

// Menu « … » : changer d'espace, et les actions rares.
function ouvrirMenu(espace) {
  const f = fenetre('Menu', h('div', { class: 'menu' }, [...(espace === 'moi' ? moi.menu(afficher) : []), ['echange', espace === 'moi' ? 'Passer à l’espace coach' : 'Passer à l’espace athlète', () => choisirEspace(espace === 'moi' ? 'coach' : 'athlete')]].map(([ic, n, agir, inactif]) => h('button', { disabled: !!inactif, onclick: () => { f.fermer(); agir(); } }, icone(ic), n))));
}
let dernier = '', affiche = '';
function afficher() {
  const [, espace, nomEcran, i] = location.hash.replace(/^#/, '').split('/');
  if (espace === 'recevoir') { const code = location.hash; history.replaceState(null, '', '#/' + (etat.espace === 'coach' ? 'coach/agenda' : 'moi/jour')); afficher(); essayer(() => moi.recevoir(code, afficher))(); return; }
  if (!MENUS[espace]) { if (etat.espace) location.replace('#/' + accueil()); else racine.replaceChildren(bienvenue()); return; }
  const ecran = Object.hasOwn(ECRANS[espace], nomEcran || '') ? nomEcran : MENUS[espace][0][0], actif = { seance: espace === 'coach' ? 'agenda' : 'jour', athlete: 'athletes', faire: 'jour', modifier: 'jour' }[ecran] || ecran, cle = `${espace}/${ecran}/${i || ''}`, defile = cle === dernier ? scrollY : 0;
  if (cle !== dernier || ecran === 'avatar') quitterAvatar(); if (cle !== dernier) { moi.quitterEcran(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); } dernier = cle;
  let contenu; try { contenu = ECRANS[espace][ecran](i); } catch (e) { console.error(e); contenu = h('p', { class: 'vide' }, `Cet écran n’a pas pu s’afficher : ${e.message}`); }
  const plein = ecran === 'faire', change = cle !== affiche, page = plein ? [h('main', { class: 'plein' }, contenu)] : [
    h('header', {}, h('b', { class: 'marqueappli' }, 'Coach sport'), h('button', { class: 'rond', 'aria-label': 'Menu', onclick: () => ouvrirMenu(espace) }, icone('menu'))),
    h('nav', { 'aria-label': 'Menu' }, MENUS[espace].map(([k, n]) => h('a', { href: `#/${espace}/${k}`, class: (k === actif ? 'actif' : '') + (k === 'avatar' && nouveauteAvatar() ? ' neuf' : ''), 'aria-current': k === actif ? 'page' : null }, icone(k), h('span', {}, n)))), h('main', { class: change ? 'entre' : '' }, contenu)];
  affiche = cle; racine.classList.toggle('immersif', !!contenu.classList?.contains('ecran-avatar')); racine.replaceChildren(...page);
  scrollTo(0, defile);
}
// Données illisibles à l'ouverture : la personne peut les enregistrer dans un fichier, pour qu'on les répare.
let secours = null;
const fenetreSecours = () => { if (secours || !donneesAbimees()) return; secours = fenetre('Des données à mettre à l’abri', [h('p', {}, alerte), h('p', { class: 'aide' }, 'Enregistre-les dans un fichier et garde-le : il permet de les réparer.'), h('button', { class: 'principal geant', onclick: async () => {
  telecharger(`appli-sport-a-reparer-${aujourdhui()}.json`, donneesAbimees(), 'application/json');
  // Seul exemplaire : on ne libère la place que si la personne a bien vu le fichier.
  if (bloque) { if (!(await confirmer('Le fichier est bien enregistré ?', 'Vérifie qu’il est dans tes téléchargements. Ensuite l’appli repart de zéro, et ces données ne seront plus que dans le fichier.', 'Oui, je l’ai', true))) return; debloquer(); }
  secours?.fermer(); message('Garde bien ce fichier.'); } }, 'Enregistrer le fichier')], { fermee: () => { secours = null; } }); };
addEventListener('enregistrement-bloque', fenetreSecours);
charger();
addEventListener('hashchange', afficher); surChangement(afficher); afficher(); if (alerte) fenetreSecours(); demarrerAppareils(afficher); demarrerSynchro(avantMontre); demarrerRelais(afficher, avantMontre); demarrerSuivi(afficher, essayer((cle) => moi.suivre(cle, afficher)), avantPlan); demarrerCourues(afficher);
addEventListener('appareils-a-jour', () => document.getElementById('appareils')?.replaceWith(coach.carteAppareils()));
addEventListener('montre-a-jour', () => { if (/^#\/coach\/agenda/.test(location.hash) && !document.querySelector('dialog[open]')) afficher(); });
// Hors connexion : jamais actif sur le serveur de travail, pour toujours voir les derniers fichiers (sauf ?hors-ligne=1).
if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (!document.querySelector('dialog[open]') && !/\/(faire|modifier|coach\/(seance|athlete))\//.test(location.hash)) location.reload();   // nouvelle version reçue : affichée tout de suite, sauf si une saisie est en cours
});
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]hors-ligne=1/.test(location.search))) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Mode hors connexion indisponible', e));
