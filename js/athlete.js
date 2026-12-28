// Espace athlète : une journée à la fois. L'essentiel d'abord, le détail quand on touche.
import { allureTexte, distanceTexte, essentiel, geler, mesureTexte, nomSeance, nommer, unirTests } from './course.js';
import { blocsVus, equivalent, exercice, familleDe, nomExo, recaler, unirRetours } from './muscu.js';
import { bilanNote, retourPlusRecent } from './seances.js';
import { EFFORTS, agenda, agendaVue, bibliotheque, cleCourse, confirmer, derouleCourse, essayer, fenetre, fenetrePartage, graphique, message, ouvrirExercice, telecharger, vignette } from './commun.js';
import { dureeSeance, fichierIcs } from './agenda.js';
import { bibliothequeCourse, fenetrePlacer, placer } from './biblio-course.js';
import { bibliothequeKine } from './kine.js';
import { bandeauBrouillon, choisirCourse, ecranEditeur, editer, fenetreAjout } from './editeur.js';
import { comparer, comparerFacile, couruePour, lues, resultatLu, resultatTexte } from './courses.js';
import { carteNote, noteSeance, noteTexte } from './notes.js';
import { resultatAttendu } from './seances-course.js';
import { changerAllures, dernierTest, fenetreVma } from './vma.js';
import { ecranGuide, quitterGuide } from './guide.js';
import { viser } from './avatar.js';
import { gainTexte, releve } from './ecran-avatar.js';
import { icone } from './icones.js';
import { fusionner, lien, lireLien, paquetRetour } from './partage.js';
import { appliquerProgramme, chercherProgramme, lireCleAthlete, relire } from './relais.js';
import { actualiser, chercher, lireCle, reperes } from './suivi.js';
import { athlete, etat, monEspace, planSuivi, recu, sauver, seance } from './stockage.js';
import { JOURS, aujourdhui, dureeTexte, h, id, iso, jourTexte, lireDate, lundiDe, plusJours } from './outils.js';

const aller = (r) => { location.hash = r; };
const tri = (l) => [...l].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
const marque = (s) => (s.retour?.fait ? ['faite', 'ok'] : null);
let jourVu = '';

// ---------- Liens reçus ----------
function coller(rafraichir) { const z = h('textarea', { rows: 4, placeholder: 'https://…', 'aria-label': 'Lien reçu' }), f = fenetre('Coller un lien reçu', [z, h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: essayer(async () => { await recevoir(z.value, rafraichir); f.fermer(); }) }, 'Ajouter'))]); }
// Lien personnel d'un plan suivi : le plan est lu en ligne maintenant, puis à chaque ouverture.
export async function suivre(cle, rafraichir) {
  const lu = planSuivi.lire(); if (lu?.cle === cle && athlete(lu.athlete)?.plan) return message(await actualiser(true));
  const p = await chercher(cle); if (!(await recevoirProgramme(p, `${p.seances.length} séances`, rafraichir, cle)) && lu?.cle === cle) planSuivi.ecrire(null);
}
const quand = (d) => { const x = new Date(d); return `${jourTexte(iso(x))} à ${x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; };
function fenetrePlan() {
  const lu = planSuivi.lire(), a = athlete(lu.athlete), f = fenetre('Mise à jour du plan', [h('p', {}, 'Ton plan se met à jour tout seul quand tu ouvres l’appli avec internet. Tes séances faites et tes propres changements ne bougent pas.'),
    a?.plan && h('p', { class: 'aide' }, `Plan du ${quand(a.plan.maj)}.${lu.vu ? ` Vérifié ${quand(lu.vu)}.` : ''}`),
    h('div', { class: 'actions' }, h('button', { onclick: () => { planSuivi.ecrire(null); if (a) { delete a.plan; sauver(); } f.fermer(); message('Mises à jour arrêtées. Tes séances restent là.'); } }, 'Arrêter'), h('button', { class: 'principal', onclick: essayer(async () => { f.fermer(); message(await actualiser(true)); }) }, 'Vérifier maintenant'))]);
}
// Lien d'un coach, ouvert une seule fois : les séances sont lues en ligne maintenant, puis à chaque ouverture.
const changerPersonne = async (p) => { const m = etat.moi; if (!m.athlete || m.athlete.id === p.athlete.id) return true; if (!(await confirmer('Changer de personne ?', `Cet appareil contient les séances de ${m.athlete.prenom}. Le lien est pour ${p.athlete.prenom}. Continuer remplace tout, y compris les séances notées et les étapes de figures.`, 'Remplacer', true))) return false; m.seances = []; etat.progres = {}; return true; };
async function suivreCoach(cle, rafraichir) {
  if (monEspace().direct) throw new Error('Sur cet appareil, tes séances viennent déjà de l’espace coach.'); if (recu.lire()?.cle === cle) return message(await relire(true));
  const p = await chercherProgramme(cle, true); if (!(await changerPersonne(p))) return;
  appliquerProgramme(etat.moi, p); etat.espace = 'athlete'; jourVu = ''; sauver(); recu.ecrire({ cle, maj: p.maj, vu: new Date().toISOString() }); message('C’est fait : tes séances se mettront à jour toutes seules.'); aller('/moi/jour'); rafraichir();
}
function fenetreCoach() {
  const lu = recu.lire(), f = fenetre('Mise à jour des séances', [h('p', {}, 'Tes séances se mettent à jour toutes seules quand tu ouvres l’appli avec internet. Celles que tu as faites ne bougent pas.'), h('p', { class: 'aide' }, `${lu.maj ? `Programme du ${quand(lu.maj)}. ` : ''}Vérifié ${quand(lu.vu)}.`),
    h('div', { class: 'actions' }, h('button', { onclick: () => { recu.ecrire(null); f.fermer(); message('Mises à jour arrêtées. Tes séances restent là.'); } }, 'Arrêter'), h('button', { class: 'principal', onclick: essayer(async () => { f.fermer(); message(await relire(true)); }) }, 'Vérifier maintenant'))]);
}
export async function recevoir(texte, rafraichir) {
  const cle = lireCle(texte); if (cle) return suivre(cle, rafraichir); const coach = lireCleAthlete(texte); if (coach) return suivreCoach(coach, rafraichir);
  const p = await lireLien(texte), n = p.seances?.length, combien = `${n} séance${n > 1 ? 's' : ''}`;
  if (p.type === 'retour') {
    const l = p.retours.map((r) => [etat.coach.seances.find((s) => s.id === r.id && s.athlete === p.athlete.id), r]).filter(([s]) => s); if (!l.length) throw new Error('Ce retour ne correspond à aucune séance de cet appareil. Ouvre-le sur l’appareil du coach.');
    let vieux = 0; for (const [s, r] of l) { const neuf = recaler(r.retour, r.blocs ? { ...s, blocs: r.blocs } : s, s), ici = s.retour, bon = retourPlusRecent(neuf, ici), uni = !ici ? neuf : bon ? unirRetours(neuf, ici) : unirRetours(ici, neuf); if (!bon && JSON.stringify(uni) === JSON.stringify(ici)) vieux++; s.retour = uni; } const n = l.length - vieux; etat.espace = 'coach'; etat.coach.choisi = p.athlete.id; sauver(); agendaVue.jour = l.at(-1)[0].date;
    message(`Retour de ${p.athlete.prenom} : ${n} séance${n > 1 ? 's' : ''} mise${n > 1 ? 's' : ''} à jour.${vieux ? ` ${vieux} plus ancienne${vieux > 1 ? 's' : ''} que ce que tu as déjà : laissée${vieux > 1 ? 's' : ''} de côté.` : ''}`); aller('/coach/agenda'); return rafraichir();
  }
  if (!n) throw new Error('Ce lien ne contient aucune séance.');
  if (p.type === 'programme') return recevoirProgramme(p, combien, rafraichir);
  const m = etat.moi; if (monEspace().direct) throw new Error('Sur cet appareil, tes séances viennent déjà de l’espace coach.');
  if (m.athlete && m.athlete.id !== p.athlete.id) { if (!(await changerPersonne(p))) return; recu.ecrire(null); }
  if (JSON.stringify(m.allures) !== JSON.stringify(p.allures)) m.seances.forEach((s) => { if (s.sport === 'course' && (s.date < aujourdhui() || s.retour?.fait)) s.blocs = geler(s.blocs, m.allures); });
  Object.assign(m, { athlete: p.athlete, coach: p.coach, allures: p.allures, seances: fusionner(m.seances, p) }); etat.espace = 'athlete'; jourVu = ''; sauver();
  message(`${combien} ajoutée${n > 1 ? 's' : ''} à ton agenda.`); aller('/moi/jour'); rafraichir();
}
// Programme de quelqu'un qui se coache lui-même : visible et modifiable dans l'espace coach, à suivre dans l'espace athlète.
async function recevoirProgramme(p, combien, rafraichir, cle) {
  const C = etat.coach, autre = C.athletes.find((a) => a.moi), a = C.athletes.find((x) => x.id === p.athlete.id) || autre;
  if (!(await confirmer(cle ? 'Suivre ce plan ?' : 'Ajouter ce programme ?', `${combien}, du ${jourTexte(p.du)} au ${jourTexte(p.au)}. ${cle ? 'Ensuite, il se mettra à jour tout seul. ' : ''}${a ? 'Tes séances prévues sur cette période sont remplacées ; celles déjà notées sont gardées.' : 'Tu pourras tout modifier dans l’espace coach.'}${etat.moi.seances.length ? ' Les séances reçues d’un autre coach ne s’afficheront plus.' : ''}`, cle ? 'Suivre' : 'Ajouter'))) return false;
  const cible = a || { id: p.athlete.id || id(), notes: '', intervals: '' }; const recente = a && (dernierTest(a)?.le || '') > (p.tests.at(-1)?.le || '');   // un test noté ici après la création du lien : il garde la main
  if (p.objectif && (cible.objectif || '') !== p.objectif) etat.avatar = viser(etat.avatar, cible.id, p.objectif, aujourdhui(), p.maj);
  Object.assign(cible, { nom: p.athlete.prenom || cible.nom || 'Moi', objectif: p.objectif, moi: true }); cible.tests = unirTests(a?.tests, p.tests); if (!recente) { if (a) changerAllures(a, p.allures); else cible.allures = p.allures; }
  if (!a) C.athletes.push(cible); C.athletes.forEach((x) => { if (x !== cible) x.moi = false; });
  C.seances = [...C.seances.filter((s) => s.athlete !== cible.id), ...fusionner(C.seances.filter((s) => s.athlete === cible.id), p).map((s) => ({ ...s, athlete: cible.id }))];
  if (cle) { cible.plan = reperes(p); planSuivi.ecrire({ cle, athlete: cible.id, vu: new Date().toISOString() }); } else if (cible.plan) cible.plan = { ...reperes(p), maj: cible.plan.maj };
  C.choisi = cible.id; etat.espace = 'athlete'; jourVu = ''; sauver({ plan: p.maj || new Date().toISOString() }); message(`${cle ? 'C’est fait : ton plan se mettra à jour tout seul.' : 'Programme ajouté.'}${recente ? ' Ta VMA, plus récente, est gardée.' : ''}`); aller('/moi/jour'); rafraichir(); return true;
}

// ---------- Accueil : la semaine en haut, la séance du jour dessous ----------
const sousTitre = (s, allures) => { if (s.sport === 'course') { const e = essentiel(s, allures), { nom, genre } = nommer(s, allures); return [genre, e.allure || (nom.includes(e.gros) ? '' : e.gros)].filter(Boolean).join(' · '); } const n = s.blocs.reduce((t, b) => t + b.exos.length, 0); return `${n} exercice${n > 1 ? 's' : ''}`; };
function carte(s, allures, courue) {
  const faite = s.retour?.fait, n = (faite || courue) && noteSeance(s, allures, courue), visuel = s.sport === 'course' ? graphique(s, allures) : h('div', { class: 'apercu' }, s.blocs.flatMap((b) => b.exos).filter((x) => exercice(x.exo)).slice(0, 4).map((x) => vignette(x.exo)));
  return h('button', { class: `vedette ${s.sport}${faite ? ' faite' : ''}`, onclick: () => aller('/moi/seance/' + s.id) },
    h('span', { class: 'genre' }, icone(faite ? 'fait' : s.sport), faite ? `Faite${n?.note != null ? ` · ${noteTexte(n.note)}/10` : ''}` : courue ? 'Courue · ressenti à noter' : s.sport === 'course' ? 'Course' : { salle: 'Salle', kine: 'Kiné' }[familleDe(s)] || 'Calisthénie'),
    h('b', {}, nomSeance(s, allures)), h('span', { class: 'infos' }, [sousTitre(s, allures), dureeTexte(dureeSeance(s, allures))].filter((x) => x && !nomSeance(s, allures).includes(x)).join(' · ')), visuel);
}
const conseil = () => matchMedia('(max-width: 799px)').matches && !matchMedia('(display-mode: standalone)').matches && h('p', { class: 'aide' }, 'Astuce : « Ajouter à l’écran d’accueil » dans le menu du navigateur, puis ouvre l’appli par son icône. Sur iPhone, colle ensuite ton lien dans l’appli.');
const sansSeance = (rafraichir) => h('section', { class: 'accueil' }, h('h1', {}, 'Bienvenue'), h('p', {}, 'Tes séances arrivent par un lien envoyé par ton coach.'), h('button', { class: 'principal', onclick: () => coller(rafraichir) }, 'Coller un lien reçu'), conseil());

export function ecranJour(rafraichir) {
  const E = monEspace(); if (!E.seances.length) return sansSeance(rafraichir);
  const l = tri(E.seances), j = aujourdhui(); jourVu ||= j;
  const premier = lundiDe([l[0].date, j].sort()[0]), dernier = lundiDe([l.at(-1).date, j].sort()[1]), debut = premier < plusJours(lundiDe(j), -84) ? plusJours(lundiDe(j), -84) : premier, semaines = []; for (let d = debut; d <= dernier && semaines.length < 60; d = plusJours(d, 7)) semaines.push(d);
  const titre = h('h1'), sous = h('p', { class: 'date' }), contenu = h('div', { class: 'journee' }), boutons = new Map();
  const but = l.find((s) => s.date >= j && s.sport === 'course' && /^course\b/i.test(s.titre)), reste = but && Math.round((lireDate(but.date) - lireDate(j)) / 864e5);
  function montrer(d) {
    jourVu = d; for (const [k, b] of boutons) { b.classList.toggle('choisi', k === d); b.setAttribute('aria-pressed', k === d); }
    const duJour = l.filter((s) => s.date === d), ecart = Math.round((lireDate(d) - lireDate(j)) / 864e5), prochaine = l.find((s) => s.date > d);
    titre.textContent = { 0: 'Aujourd’hui', 1: 'Demain', '-1': 'Hier' }[ecart] || jourTexte(d).replace(/^./, (x) => x.toUpperCase()).replace(/ \d.*$/, ''); sous.textContent = jourTexte(d);
    contenu.replaceChildren(...(duJour.length ? duJour.map((s) => carte(s, E.allures, E.direct && s.date <= j && couruePour(s, E.seances, lues(), E.allures))) : [h('div', { class: 'repos-jour' }, h('b', {}, 'Repos'), prochaine && h('button', { class: 'discret', onclick: () => { montrer(prochaine.date); boutons.get(prochaine.date)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } }, `Prochaine séance ${jourTexte(prochaine.date)}`))]));
    contenu.classList.remove('entre'); void contenu.offsetWidth; contenu.classList.add('entre');
  }
  const bande = h('div', { class: 'bande' }, semaines.map((d0) => h('div', { class: 'sept' }, JOURS.map((nom, i) => { const d = plusJours(d0, i), b = h('button', { class: d === j ? 'cejour' : '', 'aria-label': jourTexte(d), onclick: () => montrer(d) }, h('small', {}, nom[0].toUpperCase()), h('b', {}, lireDate(d).getDate()), h('span', { class: 'points-jour' }, l.filter((s) => s.date === d).map((s) => h('i', { class: s.sport + (s.retour?.fait ? ' fait' : '') })))); boutons.set(d, b); return b; }))));
  montrer(boutons.has(jourVu) ? jourVu : j); requestAnimationFrame(() => { bande.scrollLeft = bande.clientWidth * Math.max(0, semaines.indexOf(lundiDe(jourVu))); });
  return h('div', { class: 'accueil-jour' }, enAttente(E, rafraichir), h('div', { class: 'titre-jour' }, h('div', {}, sous, titre), reste > 0 && h('span', { class: 'compte' }, h('b', {}, `J-${reste}`), h('small', {}, 'course'))), bande, contenu);
}

// Actions rares, rangées dans le menu.
export function menu(rafraichir) {
  const E = monEspace(), l = [
    !E.direct && ['envoyer', 'Envoyer mon retour au coach', () => envoyerRetour(E), !E.seances.some((s) => s.retour)], ['coller', 'Coller un lien reçu', () => coller(rafraichir)],
    E.direct && planSuivi.lire()?.athlete === E.athlete.id && ['chrono', 'Mise à jour du plan', fenetrePlan],
    !E.direct && recu.lire() && ['chrono', 'Mise à jour des séances', fenetreCoach],
    ['agenda', 'Copier dans mon agenda (.ics)', () => { const a = E.seances.filter((s) => s.date >= aujourdhui()); if (!a.length) return message('Aucune séance à venir.', true); telecharger('mes-seances.ics', fichierIcs(a, E.allures, 'Mes entraînements'), 'text/calendar'); }]];
  return l.filter(Boolean);
}
const envoyerRetour = essayer(async (E) => { const l = E.seances.filter((s) => s.retour && s.date >= plusJours(aujourdhui(), -28)); fenetrePartage('Envoyer mon retour', `${l.length} séance${l.length > 1 ? 's' : ''} notée${l.length > 1 ? 's' : ''} sur 4 semaines : efforts, douleurs, commentaires et charges. Pour ton coach seulement.`, await lien(paquetRetour(E.athlete, l), location.href.split('#')[0]), 'Mon retour de séances'); });

const enAttente = (E, rafraichir) => E.direct && bandeauBrouillon((i) => aller('/moi/modifier/' + i), rafraichir, E.athlete.id);
export function ecranAgenda(rafraichir) { const E = monEspace(); return h('div', {}, enAttente(E, rafraichir), agenda({ seances: E.seances, allures: E.allures, ouvrir: (s) => aller('/moi/seance/' + s.id), marque, rafraichir, ajouter: E.direct ? (date) => fenetreAjout(athlete(E.athlete.id), date, (i) => aller('/moi/modifier/' + i), rafraichir) : undefined })); }
export const ecranExercices = () => { const E = monEspace(), a = E.direct && athlete(E.athlete.id), fini = (s) => { jourVu = s.date; aller('/moi/jour'); }; return bibliotheque(null, { kine: () => bibliothequeKine({ ajouter: a && ((q) => fenetrePlacer(a, q, '', fini)) }), course: () => bibliothequeCourse(a ? { a, fini } : { allures: E.allures }) }); };
export function ecranModifier(i) { return monEspace().direct && editer(i) ? ecranEditeur((date) => { if (date) jourVu = agendaVue.jour = date; aller(seance(i) ? '/moi/seance/' + i : '/moi/jour'); }) : h('p', { class: 'vide' }, 'Séance introuvable.'); }

// ---------- Une séance : le résumé ----------
let ecran = null, allume = false;
// L'écran reste allumé pendant la séance. Le téléphone l'annule dès qu'on regarde une autre appli : on le redemande au retour.
const demanderEcran = () => navigator.wakeLock?.request('screen').then((x) => { ecran?.release?.().catch(() => {}); if (allume) ecran = x; else x.release().catch(() => {}); }).catch(() => {}), auRetour = () => { if (allume && !document.hidden) demanderEcran(); };
const garderEcran = () => { allume = true; document.addEventListener('visibilitychange', auRetour); demanderEcran(); };
export function quitterEcran() { quitterGuide(); allume = false; ecran?.release?.().catch(() => {}); ecran = null; }
// La séance telle qu'elle est enregistrée maintenant : elle a pu changer dans un autre onglet depuis l'affichage.
const actuelle = (s) => { const x = monEspace().seances.find((q) => q.id === s.id); if (!x) throw new Error('Cette séance n’est plus dans ton agenda.'); return x; };
const nouveauRetour = () => ({ fait: false, le: '', effort: null, douleur: null, commentaire: '', series: {}, version: '' });

// Ce que la montre a enregistré, face au prévu. Rien n'est jugé si les tours ne se retrouvent pas.
const AVIS = { bon: ['✓', 'dans l’allure'], vite: ['↑', 'plus vite'], lent: ['↓', 'moins vite'] }, bornes = (v) => `${allureTexte(v[0])}-${allureTexte(v[1])}`;
const verdict = (allure, avis, vise) => h('div', { class: 'verdict' }, h('span', { class: 'allure' }, `${allureTexte(allure)}/km`), vise && h('small', {}, `prévu ${bornes(vise)}${avis && avis !== 'bon' ? ` · ${AVIS[avis][1]}` : ''}`));
function carteCourue(s, c, allures) {
  const r = comparer(s, allures, c.tours), facile = !r && comparerFacile(s, allures, c), duree = (e) => (e.mesure === 'distance' ? (x) => allureTexte(x.s) : (x) => distanceTexte(x.m));
  return h('section', { class: 'carte courue' }, h('h2', {}, 'Couru'), h('p', { class: 'infos' }, [distanceTexte(c.m), dureeTexte(c.s), !facile && `${allureTexte((c.s * 1000) / c.m)}/km`, c.fc && `${c.fc} bpm`].filter(Boolean).join(' · ')),
    facile && verdict(facile.allure, facile.avis, facile.vise),
    r && r.groupes.map((g) => { const e = g.etape, moyen = !g.vise ? '' : g.moyenne < Math.floor(g.vise[0]) ? 'vite' : g.moyenne > Math.ceil(g.vise[1]) ? 'lent' : 'bon', dit = duree(e); return h('div', { class: 'groupe' }, h('b', {}, `${g.prevues > 1 ? `${g.faites.length === g.prevues ? g.prevues : `${g.faites.length}/${g.prevues}`} × ` : ''}${mesureTexte(e)}${g.faites.length === 1 ? ` · ${dit(g.faites[0])}` : ''}`), verdict(g.moyenne, moyen, g.vise),
      g.faites.length > 1 && h('div', { class: 'fois-courues' }, g.faites.map((x, k) => h('span', { class: x.avis, 'aria-label': `Répétition ${k + 1} : ${dit(x)}${x.avis ? `, ${AVIS[x.avis][1]}` : ''}` }, h('b', {}, dit(x)), x.avis && h('i', { 'aria-hidden': 'true' }, AVIS[x.avis][0]))))); }),
    r?.groupes.some((g) => g.faites.length > 1 && g.faites.some((x) => x.avis && x.avis !== 'bon')) && h('p', { class: 'aide' }, '↑ plus vite que prévu · ↓ moins vite'));
}

export function ecranSeance(i, rafraichir) {
  const E = monEspace(), s = E.seances.find((x) => x.id === i); if (!s) return h('p', { class: 'vide' }, 'Séance introuvable.');
  const entete = h('div', { class: 'titre-seance' }, h('button', { class: 'rond', 'aria-label': 'Retour', onclick: () => { jourVu = s.date; aller('/moi/jour'); } }, icone('gauche')), h('div', {}, h('p', { class: 'date' }, [jourTexte(s.date), nommer(s, E.allures).genre, dureeTexte(dureeSeance(s, E.allures))].filter((x) => x && !nomSeance(s, E.allures).includes(x)).join(' · ')), h('h1', {}, nomSeance(s, E.allures))));
  const consigne = s.note && h('details', { class: 'consigne' }, h('summary', {}, 'Consignes'), h('p', {}, s.note)), fait = s.retour?.fait, bilan = fait && h('button', { class: 'bilan', onclick: () => ressenti(s, rafraichir) }, icone('fait'), `Faite · effort ${s.retour.effort ?? '?'}/10${s.retour.douleur ? ` · douleur ${s.retour.douleur}/10` : ''}`);
  if (s.sport === 'course') {
    const a = E.direct && athlete(E.athlete.id), resultat = E.direct && resultatAttendu(s), couru = E.direct && s.date <= aujourdhui() && couruePour(s, E.seances, lues(), E.allures), trouve = resultat && couru && resultatLu(s, E.allures, couru.tours, resultat);
    return h('div', { class: 'lecture' }, entete, bilan, resultat && h('button', { class: 'mavma', onclick: () => fenetreVma(a, { attendu: trouve ? { ...trouve, lu: true } : resultat, fini: rafraichir }) }, h('span', {}, h('b', {}, 'Rentrer mon résultat'), h('small', {}, trouve ? `Lu sur ta montre : ${resultatTexte(trouve)}.` : 'Ta VMA et tes prochaines allures se recalculent.')), icone('chrono')),
      carteNote((couru || fait) && noteSeance(s, E.allures, couru)), couru && carteCourue(s, couru, E.allures), cleCourse(s, E.allures, nomSeance(s, E.allures)), consigne, derouleCourse(s, E.allures),
      E.direct && !fait && !couru && h('div', { class: 'deux' }, h('button', { onclick: () => aller('/moi/modifier/' + s.id) }, 'Modifier'), h('button', { onclick: () => choisirCourse(E.allures, (q) => { placer(a, q, s.date, s.heure, s); message(`Remplacée par « ${q.titre} ».`); rafraichir(); }) }, 'Changer de séance')),
      !fait && h('div', { class: 'collant' }, h('button', { class: 'principal geant', onclick: () => ressenti(s, rafraichir) }, couru ? 'Noter mon ressenti' : 'J’ai fait cette séance')));
  }
  const famille = familleDe(s), autre = famille === 'salle' ? 'calisthenie' : 'salle', version = s.retour?.version || '', commence = Object.values(s.retour?.series || {}).some((l) => l?.some((q) => q?.fait)), bascule = s.blocs.some((b) => b.exos.some((x) => exercice(x.exo)?.famille === famille && equivalent(x.exo)));
  const choisir = essayer(async (k) => { if (k === version) return; if (commence && !(await confirmer('Changer de version ?', 'Les séries déjà notées de cette séance seront effacées.', 'Changer'))) return; const x = actuelle(s); x.retour ||= nouveauRetour(); x.retour.version = k; x.retour.series = {}; sauver(); rafraichir(); });
  return h('div', { class: 'lecture' }, entete, bilan, bascule && h('div', { class: 'segments larges' }, [[famille === 'salle' ? '' : autre, 'Salle'], [famille === 'salle' ? autre : '', 'Maison']].map(([k, n]) => h('button', { class: version === k ? 'actif' : '', 'aria-pressed': version === k, onclick: () => choisir(k) }, n))), carteNote(fait && noteSeance(s, E.allures)), consigne,
    blocsVus(s).map((b, ib) => h('section', { class: 'tour' }, s.blocs.length > 1 && h('h3', {}, b.nom), b.exos.map((x, ie) => { const l = s.retour?.series?.[`${ib}.${ie}`] || [], n = l.filter((q) => q?.fait).length; return h('button', { class: 'mouvement', disabled: !exercice(x.exo), onclick: () => ouvrirExercice(x.exo) }, vignette(x.exo), h('span', {}, h('b', {}, nomExo(x)), h('small', {}, `${x.series} × ${x.reps}`)), n >= x.series ? h('span', { class: 'complet' }, icone('fait')) : n > 0 ? h('small', {}, `${n}/${x.series}`) : icone('droite')); }))),
    E.direct && !fait && !commence && h('button', { class: 'discret large', onclick: () => aller('/moi/modifier/' + s.id) }, 'Modifier la séance'),
    h('div', { class: 'collant' }, h('button', { class: 'principal geant', onclick: () => aller('/moi/faire/' + s.id) }, fait ? 'Revoir la séance' : commence ? 'Reprendre' : 'Commencer')));
}

export function ecranFaire(i, rafraichir) {
  const s = monEspace().seances.find((x) => x.id === i); if (!s || s.sport !== 'muscu') return h('p', { class: 'vide' }, 'Séance introuvable.');
  garderEcran(); return ecranGuide(s, monEspace().seances, { quitter: () => aller('/moi/seance/' + s.id), terminer: () => ressenti(s, rafraichir) });
}

// ---------- Après la séance ----------
function ressenti(s, rafraichir) {
  const r = structuredClone(s.retour || nouveauRetour()); let effort = r.effort;   // tel qu'à l'ouverture
  const mot = h('p', { class: 'mot' }, effort ? EFFORTS[effort] : 'Touche un chiffre'), chiffres = Array.from({ length: 10 }, (_, k) => h('button', { class: effort === k + 1 ? 'actif' : '', 'aria-label': `Effort ${k + 1} sur 10, ${EFFORTS[k + 1]}`, onclick: (e) => { effort = k + 1; chiffres.forEach((c) => c.classList.toggle('actif', c === e.currentTarget)); mot.textContent = EFFORTS[effort]; } }, k + 1));
  const mal = h('output', {}, r.douleur ? `${r.douleur}/10` : 'aucune'), douleur = h('input', { type: 'range', min: 0, max: 10, value: r.douleur || 0, 'aria-label': 'Douleur', oninput: (e) => { mal.textContent = +e.target.value ? `${e.target.value}/10` : 'aucune'; } }), commentaire = h('textarea', { rows: 2, maxlength: 1000, value: r.commentaire || '', placeholder: 'Sensations, sommeil, météo…', 'aria-label': 'Commentaire' });
  const f = fenetre('C’était comment ?', [h('div', { class: 'chiffres' }, chiffres), mot, h('details', { class: 'consigne', open: !!(r.douleur || r.commentaire) }, h('summary', {}, 'Une douleur, une remarque ?'), h('label', { class: 'champ' }, h('span', {}, 'Douleur : ', mal), douleur), commentaire),
    h('button', { class: 'principal geant', onclick: essayer(() => { if (!effort) throw new Error('Choisis un chiffre de 1 à 10.'); const x = actuelle(s), avant = releve(); x.retour = { ...bilanNote(r, x.retour || nouveauRetour(), { effort, douleur: +douleur.value, commentaire: commentaire.value.trim() }), fait: true, le: new Date().toISOString() }; sauver(); f.fermer(); const gain = gainTexte(s.id, avant); message(gain ? `Bravo ! ${gain[0].toUpperCase()}${gain.slice(1)}.` : 'Bravo, séance notée !'); jourVu = s.date; if (location.hash === '#/moi/jour' || (monEspace().direct && resultatAttendu(s))) rafraichir(); else aller('/moi/jour'); }) }, 'Enregistrer')]);
}
