// Point d'entrée : choix de l'espace, navigation, écrans.
import * as coach from './coach.js';
import * as moi from './athlete.js';
import { essayer, message } from './commun.js';
import { alerte, charger, etat, sauver, surChangement } from './stockage.js';
import { h } from './outils.js';

const MENUS = { coach: [['agenda', '📅', 'Agenda'], ['athletes', '👥', 'Athlètes'], ['exercices', '🏋️', 'Exercices'], ['reglages', '⚙️', 'Réglages']], moi: [['jour', '⭐', 'Aujourd’hui'], ['agenda', '📅', 'Agenda'], ['exercices', '🏋️', 'Exercices']] };
const ECRANS = {
  coach: { agenda: () => coach.ecranAgenda(afficher), athletes: coach.ecranAthletes, athlete: (i) => coach.ecranAthlete(i, afficher), exercices: coach.ecranBibliotheque, reglages: () => coach.ecranReglages(afficher), seance: (i) => coach.ecranSeance(i, afficher) },
  moi: { jour: () => moi.ecranJour(afficher), agenda: () => moi.ecranAgenda(afficher), exercices: moi.ecranExercices, seance: (i) => moi.ecranSeance(i, afficher) },
};
const racine = document.getElementById('appli');
const choisirEspace = (e) => { etat.espace = e; sauver(); location.hash = e === 'coach' ? '/coach/agenda' : '/moi/jour'; };
const bienvenue = () => h('main', { class: 'choix' }, h('h1', {}, 'Coach sport'), h('p', {}, 'Tu utilises cet appareil pour…'), h('div', { class: 'grands' }, h('button', { onclick: () => choisirEspace('coach') }, '📋 Entraîner', h('small', {}, 'Je prépare des séances pour moi ou pour d’autres')), h('button', { onclick: () => choisirEspace('athlete') }, '🏅 M’entraîner', h('small', {}, 'Je reçois et je suis mes séances'))));

let dernier = '';
function afficher() {
  const [, espace, page, i] = location.hash.replace(/^#/, '').split('/');
  if (espace === 'recevoir') { const code = location.hash; history.replaceState(null, '', '#/' + (etat.espace === 'coach' ? 'coach/agenda' : 'moi/jour')); afficher(); essayer(() => moi.recevoir(code, afficher))(); return; }
  if (!MENUS[espace]) { if (etat.espace) location.replace('#/' + (etat.espace === 'coach' ? 'coach/agenda' : 'moi/jour')); else racine.replaceChildren(bienvenue()); return; }
  const ecran = Object.hasOwn(ECRANS[espace], page || '') ? page : MENUS[espace][0][0], actif = { seance: espace === 'coach' ? 'agenda' : 'jour', athlete: 'athletes' }[ecran] || ecran, cle = `${espace}/${ecran}/${i || ''}`, defile = cle === dernier ? scrollY : 0;
  if (cle !== dernier) { moi.arreterRepos(); moi.relacherEcran(); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); } dernier = cle;
  let contenu; try { contenu = ECRANS[espace][ecran](i); } catch (e) { console.error(e); contenu = h('p', { class: 'vide' }, `Cet écran n’a pas pu s’afficher : ${e.message}`); }
  racine.replaceChildren(h('header', {}, h('b', { class: 'marqueappli' }, 'Coach sport'), h('div', { class: 'segments' }, [['coach', 'Coach'], ['moi', 'Athlète']].map(([k, n]) => h('button', { class: k === espace ? 'actif' : '', onclick: () => choisirEspace(k === 'coach' ? 'coach' : 'athlete') }, n)))),
    h('nav', { 'aria-label': 'Menu' }, MENUS[espace].map(([k, ic, n]) => h('a', { href: `#/${espace}/${k}`, class: k === actif ? 'actif' : '', 'aria-current': k === actif ? 'page' : null }, h('span', { 'aria-hidden': 'true' }, ic), n))), h('main', {}, contenu));
  scrollTo(0, defile);
}
charger(); if (alerte) message(alerte, true);
addEventListener('hashchange', afficher); surChangement(afficher); afficher();
// Hors connexion : jamais actif sur le serveur de travail, pour toujours voir les derniers fichiers (sauf ?hors-ligne=1).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]hors-ligne=1/.test(location.search))) navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Mode hors connexion indisponible', e));
