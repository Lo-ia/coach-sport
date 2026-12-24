// Espace coach : agenda par athlète, fiches des athlètes, réglages, envoi vers Intervals et vers l'athlète, aide de l'IA.
import { ZONES, allureTexte, alluresDepuis5km, lireAllure, lireChrono } from './course.js';
import { EFFORTS, agenda, agendaVue, bibliotheque, confirmer, copier, essayer, fenetre, fenetrePartage, message, telecharger } from './commun.js';
import { detailTexte, fichierIcs } from './agenda.js';
import { Intervals, etatEnvoi } from './intervals.js';
import { demande, lireReponse } from './ia.js';
import { lien, paquetProgramme, paquetSeances } from './partage.js';
import { athlete, cle, etat, remplacer, sauver, seance, verifierEtat } from './stockage.js';
import { abandonner, brouillon, ecranEditeur, editer, nouveau } from './editeur.js';
import { icone } from './icones.js';
import { aujourdhui, h, id, jourTexte, lundiDe, plusJours } from './outils.js';

const base = () => location.href.split('#')[0], aller = (r) => { if (location.hash === '#' + r) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = r; };
const champ = (nom, e, classe = '') => h('label', { class: 'champ ' + classe }, h('span', {}, nom), e);
const courant = () => athlete(etat.coach.choisi) || etat.coach.athletes[0] || null;
const deLa = (a, du, au) => etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= du && s.date <= au).sort((x, y) => (x.date + x.heure).localeCompare(y.date + y.heure));
const nomFichier = (s) => s.normalize('NFD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'athlete';

export function marqueCoach(s) {
  if (s.retour?.fait) return [`✓ faite${s.retour.effort !== null && s.retour.effort !== undefined ? ` · effort ${s.retour.effort}/10` : ''}${s.retour.douleur ? ` · douleur ${s.retour.douleur}/10` : ''}`, s.retour.douleur >= 4 ? 'alerte' : 'ok'];
  return { envoyee: ['sur Intervals', 'ok'], modifiee: ['modifiée, à renvoyer', 'alerte'] }[etatEnvoi(s, athlete(s.athlete)?.allures, athlete(s.athlete)?.intervals)];
}

export function ecranAgenda(rafraichir) {
  const a = courant(); if (!a) return accueilCoach();
  const du = lundiDe(agendaVue.jour), au = plusJours(du, 6), semaine = deLa(a, du, au);
  const ajouter = (date) => { const f = fenetre(`Ajouter le ${jourTexte(date)}`, h('div', { class: 'grands' }, [['course', 'Course'], ['muscu', 'Muscu / calisthénie']].map(([k, n]) => h('button', { onclick: () => { f.fermer(); nouveau(k, date, a.id); aller('/coach/seance/' + brouillon.s.id); } }, icone(k), n)))); };
  return h('div', {},
    h('div', { class: 'ligne' }, h('select', { 'aria-label': 'Athlète', onchange: (e) => { etat.coach.choisi = e.target.value; sauver(); rafraichir(); } }, etat.coach.athletes.map((x) => h('option', { value: x.id, selected: x.id === a.id }, x.nom))), h('button', { onclick: () => aller('/coach/athlete/' + a.id) }, 'Sa fiche'), h('button', { class: 'principal', onclick: () => fenetreIA(a, du, rafraichir) }, 'Préparer avec l’IA')),
    brouillon?.change && h('div', { class: 'bandeau' }, `Séance non enregistrée : « ${brouillon.s.titre || 'sans titre'} ». `, h('button', { onclick: () => aller('/coach/seance/' + brouillon.s.id) }, 'Reprendre'), h('button', { onclick: () => { abandonner(); rafraichir(); } }, 'Abandonner')),
    agenda({ seances: etat.coach.seances.filter((s) => s.athlete === a.id), allures: a.allures, ouvrir: (s) => aller('/coach/seance/' + s.id), ajouter, marque: marqueCoach, rafraichir }),
    h('section', { class: 'carte' }, h('h3', {}, `Semaine du ${jourTexte(du)} · ${semaine.length} séance${semaine.length > 1 ? 's' : ''}`), h('div', { class: 'ligne' },
      h('button', { class: 'principal', disabled: !semaine.length, onclick: () => fenetreEnvoi(a, du) }, 'Envoyer à l’athlète'),
      h('button', { disabled: !semaine.some((s) => s.sport === 'course'), onclick: () => fenetreIntervals(a, semaine.filter((s) => s.sport === 'course'), rafraichir) }, 'Envoyer les courses à la montre'),
      h('button', { disabled: !semaine.length, onclick: () => fenetreCopie(a, semaine, du, rafraichir) }, 'Copier la semaine'),
      h('button', { disabled: !etat.coach.seances.some((s) => s.athlete === a.id), onclick: () => telecharger(`${nomFichier(a.nom)}.ics`, fichierIcs(etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= aujourdhui()), a.allures, `Entraînement ${a.nom}`), 'text/calendar') }, 'Fichier agenda (.ics)'))));
}
const accueilCoach = () => h('section', { class: 'carte accueil' }, h('h2', {}, 'Bienvenue dans l’espace coach'), h('p', {}, 'Commence par ajouter une personne à entraîner. Tu peux aussi t’ajouter toi-même.'), h('button', { class: 'principal', onclick: () => ajouterAthlete() }, 'Ajouter un athlète'));
function ajouterAthlete() { const a = { id: id(), nom: '', notes: '', objectif: '', moi: false, chrono5: '', allures: {}, intervals: '' }; aller('/coach/athlete/' + a.id); nouvelAthlete = a; }
let nouvelAthlete = null;

function fenetreEnvoi(a, du) {
  const corps = h('div'), f = fenetre(`Envoyer à ${a.nom}`, corps);
  const partir = essayer(async (n) => { const au = plusJours(du, 7 * n - 1), l = deLa(a, du, au), u = await lien(paquetSeances(a, l, etat.coach.nom, du, au), base()); f.fermer(); fenetrePartage(`Envoyer à ${a.nom}`, `${l.length} séance${l.length > 1 ? 's' : ''}. L’athlète ouvre ce lien sur son téléphone : elles se rangent dans son agenda. Les séances voyagent dans le lien, sans passer par un serveur : ne l’envoie qu’à cette personne.`, u, `Tes séances du ${jourTexte(du)} au ${jourTexte(au)}`); });
  corps.append(h('p', {}, `À partir du ${jourTexte(du)} :`), h('div', { class: 'grands' }, [[1, 'Cette semaine'], [2, '2 semaines'], [4, '4 semaines']].map(([n, t]) => h('button', { onclick: () => partir(n) }, t))));
}

function fenetreCopie(a, l, du, rafraichir) {
  const vers = h('select', {}, etat.coach.athletes.map((x) => h('option', { value: x.id, selected: x.id === a.id }, x.nom))), quand = h('input', { type: 'date', value: plusJours(du, 7) });
  const f = fenetre('Copier la semaine', [h('div', { class: 'champs' }, champ('Vers', vers), champ('Semaine du', quand)), h('p', {}, 'Les séances déjà prévues cette semaine-là restent : la copie s’ajoute.'), h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: essayer(() => {
    if (!quand.value) throw new Error('Choisis une semaine.'); const debut = lundiDe(quand.value), jours = (s) => Math.round((new Date(s.date) - new Date(du)) / 864e5);
    etat.coach.seances.push(...l.map(({ intervals, retour, ...s }) => ({ ...structuredClone(s), id: id(), athlete: vers.value, date: plusJours(debut, jours(s)) }))); sauver(); etat.coach.choisi = vers.value; agendaVue.jour = debut; f.fermer(); message('Semaine copiée.'); rafraichir();
  }) }, 'Copier'))]);
}

// ---------- Intervals ----------
function fenetreIntervals(a, courses, rafraichir) {
  if (!cle.lire() || !a.intervals) { const f = fenetre('Envoyer à la montre', [h('p', {}, !cle.lire() ? 'Il faut d’abord relier ton compte Intervals.icu, dans les réglages.' : `Il faut d’abord choisir le compte Intervals de ${a.nom}, dans sa fiche.`), h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: () => { f.fermer(); aller(!cle.lire() ? '/coach/reglages' : '/coach/athlete/' + a.id); } }, 'Y aller'))]); return; }
  const lignes = courses.map((s) => { const e = etatEnvoi(s, a.allures, a.intervals), suivi = h('span', { class: 'marque' }, { a_envoyer: 'nouvelle', modifiee: 'modifiée', envoyee: 'déjà à jour' }[e]), c = h('input', { type: 'checkbox', checked: e !== 'envoyee' }); return { s, c, suivi, ligne: h('label', { class: 'case' }, c, `${jourTexte(s.date)} : ${s.titre} `, suivi) }; });
  const bouton = h('button', { class: 'principal', onclick: essayer(async () => {
    const l = lignes.filter((x) => x.c.checked); if (!l.length) throw new Error('Coche au moins une séance.');
    bouton.disabled = true; const api = new Intervals(cle.lire()); let ok = 0;
    try { for (const x of l) { x.suivi.textContent = 'envoi…'; try { const envoi = await api.envoyer(a.intervals, x.s, a.allures), actuelle = seance(x.s.id); x.s.intervals = envoi; if (actuelle) actuelle.intervals = envoi; sauver(); ok++; x.c.checked = false; x.suivi.textContent = '✓ envoyée'; x.suivi.className = 'marque ok'; } catch (e) { x.suivi.textContent = e.message; x.suivi.className = 'marque alerte'; if ([401, 403].includes(e.statut)) break; } } } finally { bouton.disabled = false; }
    message(ok === l.length ? `${ok} séance${ok > 1 ? 's' : ''} sur Intervals.` : `${ok} sur ${l.length} envoyée(s) : regarde les messages.`, ok !== l.length);
  }) }, 'Envoyer');
  fenetre(`Vers la montre de ${a.nom}`, [h('p', {}, 'Ces courses s’inscrivent dans son calendrier Intervals, qui les passe à sa montre si elle y est reliée. Une séance déjà envoyée est mise à jour, jamais doublée.'), lignes.map((x) => x.ligne), h('p', {}, h('small', {}, 'La muscu reste dans l’appli.')), h('div', { class: 'actions' }, bouton)], { fermee: rafraichir });
}

// ---------- IA ----------
function fenetreIA(a, du, rafraichir) {
  const debut = h('input', { type: 'date', value: du }), fin = h('input', { type: 'date', value: plusJours(du, 6) }), objectif = h('input', { type: 'text', value: a.objectif || '', maxlength: 300, placeholder: 'ex. 10 km en 45 min le 14 mars' }), contraintes = h('textarea', { rows: 3, placeholder: 'ex. 3 courses et 2 muscus à la maison, pas le jeudi' }), reponse = h('textarea', { rows: 5, placeholder: 'Colle ici la réponse complète de l’IA' }), apercu = h('div');
  const passees = etat.coach.seances.filter((s) => s.athlete === a.id && s.retour?.fait).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 12).reverse().map((s) => `- ${s.date} ${s.titre} : effort ${s.retour.effort ?? '?'}/10, douleur ${s.retour.douleur ?? '?'}/10${s.retour.commentaire ? ', « ' + s.retour.commentaire + ' »' : ''}`);
  const f = fenetre('Préparer avec l’IA', [
    h('h3', {}, '1. La demande'), h('div', { class: 'champs' }, champ('Du', debut), champ('Au', fin), champ('Objectif', objectif, 'grand'), champ('Contraintes', contraintes, 'grand')),
    h('button', { class: 'principal', onclick: essayer(async () => { if (!debut.value || !fin.value || fin.value < debut.value) throw new Error('Vérifie les dates.'); const q = demande({ athlete: a, du: debut.value, au: fin.value, objectif: objectif.value, contraintes: contraintes.value, seancesPassees: passees }); if (await copier(q)) message('Demande copiée : colle-la dans ton IA.'); else { const z = h('textarea', { rows: 8 }); z.value = q; fenetre('Copie ce texte', z); z.select(); } }) }, 'Copier la demande'),
    h('p', {}, h('small', {}, 'Colle-la dans ton IA habituelle (Claude, ChatGPT…). Elle contient l’objectif, les allures, les notes de la fiche et les derniers ressentis de l’athlète, mais pas son nom.')),
    h('h3', {}, '2. La réponse'), reponse, h('div', { class: 'actions' }, h('button', { onclick: essayer(() => {
      const l = lireReponse(reponse.value).map((s) => ({ ...s, athlete: a.id }));
      apercu.replaceChildren(h('h3', {}, `3. Relis avant d’ajouter (${l.length} séances)`), ...l.map((s) => h('details', { class: 'carte' }, h('summary', {}, `${jourTexte(s.date)} : ${s.titre}`), h('pre', {}, detailTexte(s, a.allures)))), h('button', { class: 'principal', onclick: essayer(() => { etat.coach.seances.push(...l); sauver(); agendaVue.jour = l[0].date; f.fermer(); message(`${l.length} séances ajoutées : tu peux encore tout modifier.`); rafraichir(); }) }, 'Ajouter à l’agenda'));
    }) }, 'Lire la réponse')), apercu], { large: true });
}

// ---------- Athlètes ----------
export const ecranAthletes = () => h('div', {}, h('div', { class: 'ligne' }, h('h2', {}, 'Athlètes'), h('button', { class: 'principal', onclick: ajouterAthlete }, 'Ajouter')), h('div', { class: 'grille' }, etat.coach.athletes.map((a) => { const l = etat.coach.seances.filter((s) => s.athlete === a.id), n = l.filter((s) => s.date >= aujourdhui()).length; return h('button', { class: 'carte exo', onclick: () => aller('/coach/athlete/' + a.id) }, h('b', {}, a.nom, a.moi ? ' (moi)' : ''), h('small', {}, `${n} séance${n > 1 ? 's' : ''} à venir${a.intervals ? ' · relié à Intervals' : ''}`), a.objectif && h('small', {}, a.objectif)); })), !etat.coach.athletes.length && h('p', { class: 'vide' }, 'Personne pour l’instant.'));

export function ecranAthlete(i, rafraichir) {
  const existe = athlete(i), a = existe || (nouvelAthlete?.id === i ? nouvelAthlete : null); if (!a) return h('p', { class: 'vide' }, 'Athlète introuvable.');
  const nom = h('input', { type: 'text', value: a.nom, maxlength: 60 }), objectif = h('input', { type: 'text', value: a.objectif, maxlength: 300 }), notes = h('textarea', { rows: 3, maxlength: 2000, value: a.notes }), moi = h('input', { type: 'checkbox', checked: a.moi }), chrono = h('input', { type: 'text', value: a.chrono5, placeholder: '22:30', class: 'court', inputmode: 'text' });
  const cases = {}; for (const z of Object.keys(ZONES)) { const v = a.allures[z]; cases[z] = (z === 'E' ? (v || ['', '']) : [v || '']).map((x, n) => h('input', { type: 'text', class: 'court', value: x ? allureTexte(x) : '', placeholder: 'min:s', 'aria-label': `${ZONES[z].nom}${z === 'E' ? (n ? ' (plus lent)' : ' (plus rapide)') : ''}` })); }
  const lireAllures = () => { const o = {}; for (const [z, l] of Object.entries(cases)) { const v = l.map((c) => { if (!c.value.trim()) return null; const x = lireAllure(c.value); if (!x) throw new Error(`Allure « ${ZONES[z].nom} » : écris par exemple 4:05.`); return x; }); if (z === 'E') { if (v[0] && v[1]) o.E = [Math.min(...v), Math.max(...v)]; else if (v[0] || v[1]) throw new Error('Allure « Facile » : remplis les deux cases.'); } else if (v[0]) o[z] = v[0]; } return o; };
  const comptes = h('div', { class: 'ligne' }), montrerCompte = () => comptes.replaceChildren(a.intervals ? h('span', { class: 'etiq' }, `Compte ${a.intervals}`) : h('span', {}, 'Pas encore relié.'), h('button', { onclick: essayer(async () => {
    if (!cle.lire()) throw new Error('Relie d’abord ton compte Intervals dans les réglages.'); const l = await new Intervals(cle.lire()).athletes();
    comptes.replaceChildren(h('select', { 'aria-label': 'Compte Intervals', onchange: (e) => { a.intervals = e.target.value; if (existe) sauver(); montrerCompte(); } }, h('option', { value: a.intervals }, 'Choisir…'), l.map((x) => h('option', { value: x.id }, `${x.name || 'Sans nom'} (${x.id})`)))); }) }, a.intervals ? 'Changer' : 'Choisir son compte'));
  montrerCompte();
  const retours = existe ? etat.coach.seances.filter((s) => s.athlete === a.id && s.retour).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 10) : [];
  return h('div', {}, h('div', { class: 'ligne' }, h('button', { onclick: () => aller('/coach/athletes') }, '‹ Athlètes'), h('h2', {}, existe ? a.nom : 'Nouvel athlète')),
    h('section', { class: 'carte champs' }, champ('Prénom ou surnom', nom), champ('Objectif', objectif), champ('Notes (blessures, matériel, disponibilités)', notes, 'grand'), h('label', { class: 'case' }, moi, 'C’est moi : mes séances s’affichent dans l’espace athlète de cet appareil')),
    h('section', { class: 'carte' }, h('h3', {}, 'Allures de course (min:s par km)'), h('div', { class: 'ligne' }, champ('Temps sur 5 km', chrono), h('button', { onclick: essayer(() => { const s = lireChrono(chrono.value); if (!s || s < 720 || s > 3600) throw new Error('Temps attendu sous la forme 22:30.'); const r = alluresDepuis5km(s); for (const z of Object.keys(ZONES)) [r[z]].flat().forEach((v, n) => { cases[z][n].value = allureTexte(v); }); message('Allures calculées : relis-les, puis enregistre.'); }) }, 'Calculer les allures')),
      h('div', { class: 'champs' }, Object.entries(ZONES).map(([z, x]) => champ(`${x.nom} (${x.aide})`, h('span', { class: 'ligne' }, z === 'E' ? [cases.E[0], ' à ', cases.E[1]] : cases[z])))), h('small', {}, 'Calcul : formules de Daniels à partir du 5 km. C’est une estimation, à ajuster selon les séances réelles.')),
    h('section', { class: 'carte' }, h('h3', {}, 'Montre (Intervals.icu)'), comptes, h('small', {}, 'L’athlète doit t’avoir accepté comme coach sur Intervals.icu et y avoir relié sa montre.')),
    retours.length > 0 && h('section', { class: 'carte' }, h('h3', {}, 'Derniers retours'), retours.map((s) => h('p', {}, h('b', {}, `${jourTexte(s.date)} : ${s.titre}`), h('br'), `Effort ${s.retour.effort ?? '?'}/10${EFFORTS[s.retour.effort] ? ` (${EFFORTS[s.retour.effort].toLowerCase()})` : ''}, douleur ${s.retour.douleur ?? '?'}/10${s.retour.commentaire ? ` : « ${s.retour.commentaire} »` : ''}`))),
    h('div', { class: 'barre' }, existe && h('button', { class: 'danger', onclick: async () => { const n = etat.coach.seances.filter((s) => s.athlete === a.id).length; if (!(await confirmer(`Retirer ${a.nom} ?`, `Sa fiche et ses ${n} séances seront effacées de cet appareil. C’est définitif. Rien n’est effacé chez Intervals.`, 'Retirer', true))) return; etat.coach.athletes = etat.coach.athletes.filter((x) => x.id !== a.id); etat.coach.seances = etat.coach.seances.filter((s) => s.athlete !== a.id); sauver(); aller('/coach/athletes'); } }, 'Retirer'),
      existe?.moi && h('button', { onclick: essayer(async () => { const l = etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= plusJours(aujourdhui(), -7)); if (!l.length) throw new Error('Aucune séance à passer.'); fenetrePartage('Ouvrir sur un autre appareil', `Ouvre ce lien sur ton autre appareil : tes ${l.length} séances s’y ajoutent. Ce que tu as déjà noté ici n’est pas copié.`, await lien(paquetProgramme(a, l), base()), 'Mon programme'); }) }, 'Ouvrir sur un autre appareil'),
      h('button', { class: 'principal', onclick: essayer(() => { if (!nom.value.trim()) throw new Error('Indique au moins un prénom.'); const allures = lireAllures(); Object.assign(a, { nom: nom.value.trim(), objectif: objectif.value.trim(), notes: notes.value.trim(), moi: moi.checked, chrono5: chrono.value.trim(), allures }); if (a.moi) etat.coach.athletes.forEach((x) => { if (x !== a) x.moi = false; }); if (!existe) { etat.coach.athletes.push(a); nouvelAthlete = null; } etat.coach.choisi = a.id; sauver(); message('Fiche enregistrée.'); aller('/coach/agenda'); }) }, 'Enregistrer')));
}

// ---------- Réglages ----------
export function ecranReglages(rafraichir) {
  const nom = h('input', { type: 'text', value: etat.coach.nom, maxlength: 60, onchange: (e) => { etat.coach.nom = e.target.value.trim(); sauver(); message('Enregistré.'); } }), saisie = h('input', { type: 'password', autocomplete: 'off', placeholder: cle.lire() ? 'Clé enregistrée sur cet appareil' : 'Colle ta clé ici' }), etatCle = h('p');
  const fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: essayer(async (e) => { const x = e.target.files[0]; e.target.value = ''; if (!x) return; let o; try { o = JSON.parse(await x.text()); } catch { throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.'); } const v = verifierEtat(o), n = verifierEtat.ecartees; if (!(await confirmer('Restaurer cette sauvegarde ?', `Elle contient ${v.coach.athletes.length} athlète(s) et ${v.coach.seances.length} séance(s)${n ? `, dont ${n} illisible(s) laissée(s) de côté` : ''}. Elle remplace tout ce qui est sur cet appareil.`, 'Restaurer', true))) return; remplacer(v); message('Sauvegarde restaurée.'); rafraichir(); }) });
  return h('div', {}, h('h2', {}, 'Réglages'),
    h('section', { class: 'carte champs' }, champ('Ton prénom (vu par tes athlètes)', nom)),
    h('section', { class: 'carte' }, h('h3', {}, 'Compte Intervals.icu'), h('p', {}, 'Ta clé se trouve sur Intervals.icu, dans Settings, partie « Developer Settings ». Elle reste sur cet appareil et n’est envoyée qu’à Intervals. Ne l’enregistre pas sur un ordinateur partagé.'), h('div', { class: 'ligne' }, saisie,
      h('button', { class: 'principal', onclick: essayer(async () => { const k = saisie.value.trim() || cle.lire(); if (!k) throw new Error('Colle d’abord ta clé.'); etatCle.textContent = 'Vérification…'; try { const l = await new Intervals(k).athletes(); cle.ecrire(k); saisie.value = ''; etatCle.textContent = `✓ Relié. Comptes visibles : ${l.map((x) => x.name || x.id).join(', ')}.`; } catch (e) { etatCle.textContent = ''; throw e; } }) }, 'Vérifier et enregistrer'),
      cle.lire() && h('button', { onclick: () => { cle.ecrire(''); message('Clé retirée de cet appareil.'); rafraichir(); } }, 'Retirer la clé')), etatCle),
    h('section', { class: 'carte' }, h('h3', {}, 'Sauvegarde'), h('p', {}, 'Tout est gardé dans ce navigateur. Fais une sauvegarde de temps en temps, ou pour passer du PC au téléphone. La clé Intervals n’est jamais dedans.'), h('div', { class: 'ligne' }, h('button', { onclick: () => telecharger(`appli-sport-${aujourdhui()}.json`, JSON.stringify(etat), 'application/json') }, 'Enregistrer une sauvegarde'), h('button', { onclick: () => fichier.click() }, 'Restaurer'), fichier)));
}
export const ecranBibliotheque = () => bibliotheque();
export function ecranSeance(i, rafraichir) { return editer(i) ? ecranEditeur((date) => { if (date) agendaVue.jour = date; aller('/coach/agenda'); }) : h('p', { class: 'vide' }, 'Séance introuvable.'); }
