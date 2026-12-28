// Espace coach : agenda par athlète, fiches des athlètes, réglages, envoi vers Intervals et vers l'athlète, aide de l'IA.
import { ZONES, allureTexte, degeler, nomComplet, nomSeance, pourUnAutre, lireAllure, vmaTexte } from './course.js';
import { EFFORTS, agenda, agendaVue, bibliotheque, confirmer, copier, essayer, fenetre, fenetrePartage, message, telecharger } from './commun.js';
import { detailTexte, fichierIcs } from './agenda.js';
import { Intervals, etatEnvoi } from './intervals.js';
import { arreter, etatAppareils, mettreEnCommun, relies } from './appareils.js';
import { avantDepot, creerLien, dernierDepot, deposer, etatDepot, lienAthlete, verifierJeton } from './relais.js';
import { aEnvoyer, envoyerListe } from './synchro.js';
import { bilanTexte, changerAllures, dernierTest, fenetreVma, tableauAllures, testTexte } from './vma.js';
import { lireCle } from './suivi.js';
import { recevoir } from './athlete.js';
import { bibliothequeCourse, fenetrePlacer } from './biblio-course.js';
import { bibliothequeKine } from './kine.js';
import { demande, lireReponse } from './ia.js';
import { lien, paquetProgramme, paquetSeances } from './partage.js';
import { ajouterManquants, athlete, cle, cleEnvoi, etat, remplacer, sauvegarde, sauver, seance, verifierEtat } from './stockage.js';
import { verifierSeance } from './seances.js';
import { abandonner, bandeauBrouillon, brouillon, ecranEditeur, editer, fenetreAjout } from './editeur.js';
import { daterObjectif } from './avatar.js';
import { carnetVide } from './carnet.js';
import { icone } from './icones.js';
import { aujourdhui, h, id, iso, jourTexte, lundiDe, plusJours } from './outils.js';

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
  const ajouter = (date) => fenetreAjout(a, date, (i) => aller('/coach/seance/' + i), rafraichir);
  return h('div', {},
    h('div', { class: 'ligne' }, h('select', { 'aria-label': 'Athlète', onchange: (e) => { etat.coach.choisi = e.target.value; sauver(); rafraichir(); } }, etat.coach.athletes.map((x) => h('option', { value: x.id, selected: x.id === a.id }, x.nom))), h('button', { onclick: () => aller('/coach/athlete/' + a.id) }, 'Sa fiche'), h('button', { class: 'principal', onclick: () => fenetreIA(a, du, rafraichir) }, 'Préparer avec l’IA')),
    bandeauBrouillon((i) => aller('/coach/seance/' + i), rafraichir),
    agenda({ seances: etat.coach.seances.filter((s) => s.athlete === a.id), allures: a.allures, ouvrir: (s) => aller('/coach/seance/' + s.id), ajouter, marque: marqueCoach, rafraichir }),
    h('section', { class: 'carte' }, h('h3', {}, `Semaine du ${jourTexte(du)} · ${semaine.length} séance${semaine.length > 1 ? 's' : ''}`), h('div', { class: 'ligne' },
      h('button', { class: 'principal', disabled: !semaine.length, onclick: () => fenetreEnvoi(a, du) }, 'Envoyer à l’athlète'),
      h('button', { disabled: !semaine.some((s) => s.sport === 'course'), onclick: () => fenetreIntervals(a, semaine.filter((s) => s.sport === 'course'), rafraichir) }, 'Envoyer les courses à la montre'),
      h('button', { disabled: !semaine.length, onclick: () => fenetreCopie(a, semaine, du, rafraichir) }, 'Copier'),
      h('button', { disabled: !etat.coach.seances.some((s) => s.athlete === a.id), onclick: () => telecharger(`${nomFichier(a.nom)}.ics`, fichierIcs(etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= aujourdhui()), a.allures, `Entraînement ${a.nom}`), 'text/calendar') }, 'Fichier agenda (.ics)'))));
}
const accueilCoach = () => h('section', { class: 'carte accueil' }, h('h2', {}, 'Bienvenue dans l’espace coach'), h('p', {}, 'Commence par ajouter une personne à entraîner. Tu peux aussi t’ajouter toi-même.'), h('button', { class: 'principal', onclick: () => ajouterAthlete() }, 'Ajouter un athlète'));
function ajouterAthlete() { const a = { id: id(), nom: '', notes: '', objectif: '', moi: false, tests: [], allures: {}, intervals: '', auto: false }; aller('/coach/athlete/' + a.id); nouvelAthlete = a; }
let nouvelAthlete = null;

function fenetreEnvoi(a, du) {
  const corps = h('div'), f = fenetre(`Envoyer à ${a.nom}`, corps);
  const partir = essayer(async (n) => { const au = plusJours(du, 7 * n - 1), l = deLa(a, du, au), u = await lien(paquetSeances(a, l, etat.coach.nom, du, au), base()); f.fermer(); fenetrePartage(`Envoyer à ${a.nom}`, `${l.length} séance${l.length > 1 ? 's' : ''}. L’athlète ouvre ce lien sur son téléphone : elles se rangent dans son agenda. Les séances voyagent dans le lien, sans passer par un serveur : ne l’envoie qu’à cette personne.`, u, `Tes séances du ${jourTexte(du)} au ${jourTexte(au)}`); });
  const partager = () => { f.fermer(); fenetrePartage(`Le lien de ${a.nom}`, `${a.nom} l’ouvre une seule fois sur son téléphone. Ensuite, son appli suit tes changements toute seule. Ce lien donne accès à son programme : ne l’envoie qu’à cette personne.`, lienAthlete(a, base()), 'Ton programme'); };
  if (cleEnvoi.lire().jeton) {
    const le = dernierDepot(a), fait = etatDepot(a) === 'fait';
    corps.append(h('p', {}, a.lien ? `${fait ? '✓ À jour' : 'Envoi en attente'}${le ? `. Dernier envoi : ${jourTexte(iso(new Date(le)))} à ${new Date(le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}.` : 'Un seul lien, à ouvrir une fois. Ensuite, chaque changement que tu fais arrive tout seul.'), h('div', { class: 'grands' },
      a.lien ? [h('button', { class: 'principal', onclick: partager }, 'Son lien'), !fait && h('button', { onclick: essayer(async () => {
        f.fermer(); message('Envoi du programme…');   // fenêtre fermée d'abord : les appareils reliés ne se mettent en commun que si rien n'est ouvert
        if (!(await avantDepot())) throw new Error('Réessaie dans un instant.'); a = athlete(a.id); if (!a?.lien) throw new Error('Les mises à jour ont été arrêtées depuis un autre appareil.');
        try { if (!(await deposer(a))) throw new Error('Les mises à jour ont été arrêtées depuis un autre appareil.'); } catch (e) { if (!e.conflit) throw e; const q = new Date(e.conflit); if (!(await confirmer('Remplacer la version en ligne ?', `Un autre appareil a envoyé le programme de ${a.nom} le ${jourTexte(iso(q))} à ${q.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}. Remplacer met à la place celui de cet appareil : vérifie d’abord qu’il est bien à jour.`, 'Remplacer', true))) return; await deposer(a, { remplacer: true }); }
        message('Programme envoyé.'); }) }, 'Envoyer maintenant'), h('button', { onclick: async () => { if (!(await confirmer(`Arrêter pour ${a.nom} ?`, 'Ses séances restent dans son appli, mais ne suivront plus tes changements. Pour reprendre, il faudra lui envoyer un nouveau lien.', 'Arrêter', true))) return; const x = athlete(a.id); if (x) { delete x.lien; sauver(); } f.fermer(); message('Mises à jour arrêtées.'); } }, 'Arrêter les mises à jour')]
        : h('button', { class: 'principal', onclick: essayer(async () => { await creerLien(a); a = athlete(a.id); partager(); }) }, 'Créer son lien')), h('p', { class: 'aide' }, 'Ou un lien simple, sans mise à jour :'));
  }
  corps.append(h('p', {}, `À partir du ${jourTexte(du)} :`), h('div', { class: 'grands' }, [[1, 'Cette semaine'], [2, '2 semaines'], [4, '4 semaines']].map(([n, t]) => h('button', { onclick: () => partir(n) }, t))));
}

function fenetreCopie(a, l, du, rafraichir) {
  const vers = h('select', {}, etat.coach.athletes.map((x) => h('option', { value: x.id, selected: x.id === a.id }, x.nom))), quand = h('input', { type: 'date', value: plusJours(du, 7) });
  const quoi = h('select', {}, h('option', { value: '1' }, 'Cette semaine'), h('option', { value: 'tout' }, 'Cette semaine et toutes les suivantes')); vers.addEventListener('change', () => { quand.value = vers.value === a.id ? plusJours(du, 7) : du; });   // vers quelqu'un d'autre : mêmes dates, sauf choix contraire
  const f = fenetre('Copier', [h('div', { class: 'champs' }, champ('Quoi', quoi), champ('Vers', vers), champ('À partir de la semaine du', quand)), h('p', {}, 'Les séances déjà prévues restent : la copie s’ajoute. Les allures sont recalculées avec la VMA de la personne.'), h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: essayer(() => {
    if (!quand.value) throw new Error('Choisis une semaine.'); const debut = lundiDe(quand.value), jours = (s) => Math.round((new Date(s.date) - new Date(du)) / 864e5);
    const copies = quoi.value === 'tout' ? deLa(a, du, '9999-12-31') : l; if (vers.value === a.id && debut === du) throw new Error('Choisis une autre semaine ou une autre personne.');
    const cible = athlete(vers.value), blocs = (s) => (s.sport !== 'course' ? s.blocs : cible.id === a.id ? degeler(s.blocs) : pourUnAutre(s.blocs, a.allures, cible.allures)); if (copies.some((s) => !blocs(s))) throw new Error(`Note d’abord la VMA de ${cible.nom} dans sa fiche : les allures seront calculées avec.`);
    const neuves = copies.map((s) => { try { return { ...verifierSeance({ ...s, blocs: structuredClone(blocs(s)), id: id(), date: plusJours(debut, jours(s)) }), athlete: vers.value }; } catch (e) { throw new Error(`« ${nomSeance(s, a.allures)} » (${jourTexte(s.date)}) ne peut pas être copiée pour ${cible.nom}. ${e.message} Rien n’a été copié.`); } });
    etat.coach.seances.push(...neuves); sauver(); etat.coach.choisi = vers.value; agendaVue.jour = debut; f.fermer(); const citent = cible.id === a.id ? [] : copies.filter((s) => /\d:\d\d/.test(`${s.titre} ${s.note}`)).map((s) => `« ${nomSeance(s, a.allures)} » (${jourTexte(s.date)})`); message(`${copies.length} séance${copies.length > 1 ? 's' : ''} copiée${copies.length > 1 ? 's' : ''}.${citent.length ? ` À relire, le texte cite un temps ou une allure : ${citent.slice(0, 4).join(', ')}.` : ''}`); rafraichir();
  }) }, 'Copier'))]);
}

// ---------- Intervals ----------
function fenetreIntervals(a, courses, rafraichir) {
  if (!cle.lire() || !a.intervals) { const f = fenetre('Envoyer à la montre', [h('p', {}, !cle.lire() ? 'Il faut d’abord relier ton compte Intervals.icu, dans les réglages.' : `Il faut d’abord choisir le compte Intervals de ${a.nom}, dans sa fiche.`), h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: () => { f.fermer(); aller(!cle.lire() ? '/coach/reglages' : '/coach/athlete/' + a.id); } }, 'Y aller'))]); return; }
  const lignes = courses.map((s) => { const e = etatEnvoi(s, a.allures, a.intervals), suivi = h('span', { class: 'marque' }, { a_envoyer: 'nouvelle', modifiee: 'modifiée', envoyee: 'déjà à jour' }[e]), c = h('input', { type: 'checkbox', checked: e !== 'envoyee' }); return { s, c, suivi, ligne: h('label', { class: 'case' }, c, `${jourTexte(s.date)} : ${nomSeance(s, a.allures)} `, suivi) }; });
  const bouton = h('button', { class: 'principal', onclick: essayer(async () => {
    const l = lignes.filter((x) => x.c.checked); if (!l.length) throw new Error('Coche au moins une séance.');
    bouton.disabled = true; let ok = 0; const dit = (x, t, c = '') => { x.suivi.textContent = t; x.suivi.className = 'marque ' + c; };
    try { ok = await envoyerListe(a, l.map((x) => x.s), (s, e, err) => { const x = l.find((q) => q.s.id === s.id); if (e === 'ok') x.c.checked = false; dit(x, { envoi: 'envoi…', ok: '✓ envoyée', attente: 'laissée de côté', erreur: err?.message }[e], { ok: 'ok', erreur: 'alerte' }[e]); }); } finally { bouton.disabled = false; }
    message(ok === l.length ? `${ok} séance${ok > 1 ? 's' : ''} sur Intervals.` : `${ok} sur ${l.length} envoyée(s) : regarde les messages.`, ok !== l.length);
  }) }, 'Envoyer');
  fenetre(`Vers la montre de ${a.nom}`, [h('p', {}, 'Ces courses s’inscrivent dans son calendrier Intervals, qui les passe à sa montre si elle y est reliée. Une séance déjà envoyée est mise à jour, jamais doublée.'), lignes.map((x) => x.ligne), h('p', {}, h('small', {}, 'La muscu reste dans l’appli.')), h('div', { class: 'actions' }, bouton)], { fermee: rafraichir });
}

// ---------- IA ----------
function fenetreIA(a, du, rafraichir) {
  const debut = h('input', { type: 'date', value: du }), fin = h('input', { type: 'date', value: plusJours(du, 6) }), objectif = h('input', { type: 'text', value: a.objectif || '', maxlength: 300, placeholder: 'ex. 10 km en 45 min le 14 mars' }), contraintes = h('textarea', { rows: 3, placeholder: 'ex. 3 courses et 2 muscus à la maison, pas le jeudi' }), reponse = h('textarea', { rows: 5, placeholder: 'Colle ici la réponse complète de l’IA' }), apercu = h('div');
  const passees = etat.coach.seances.filter((s) => s.athlete === a.id && s.retour?.fait).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 12).reverse().map((s) => `- ${s.date} ${nomComplet(s, a.allures)} : effort ${s.retour.effort ?? '?'}/10, douleur ${s.retour.douleur ?? '?'}/10${s.retour.commentaire ? ', « ' + s.retour.commentaire + ' »' : ''}`);
  const f = fenetre('Préparer avec l’IA', [
    h('h3', {}, '1. La demande'), h('div', { class: 'champs' }, champ('Du', debut), champ('Au', fin), champ('Objectif', objectif, 'grand'), champ('Contraintes', contraintes, 'grand')),
    h('button', { class: 'principal', onclick: essayer(async () => { if (!debut.value || !fin.value || fin.value < debut.value) throw new Error('Vérifie les dates.'); const q = demande({ athlete: a, du: debut.value, au: fin.value, objectif: objectif.value, contraintes: contraintes.value, seancesPassees: passees }); if (await copier(q)) message('Demande copiée : colle-la dans ton IA.'); else { const z = h('textarea', { rows: 8 }); z.value = q; fenetre('Copie ce texte', z); z.select(); } }) }, 'Copier la demande'),
    h('p', {}, h('small', {}, 'Colle-la dans ton IA habituelle (Claude, ChatGPT…). Elle contient l’objectif, les allures, les notes de la fiche et les derniers ressentis de l’athlète, mais pas son nom.')),
    h('h3', {}, '2. La réponse'), reponse, h('div', { class: 'actions' }, h('button', { onclick: essayer(() => {
      const l = lireReponse(reponse.value).map((s) => ({ ...s, athlete: a.id }));
      apercu.replaceChildren(h('h3', {}, `3. Relis avant d’ajouter (${l.length} séances)`), ...l.map((s) => h('details', { class: 'carte' }, h('summary', {}, `${jourTexte(s.date)} : ${nomSeance(s, a.allures)}`), h('pre', {}, detailTexte(s, a.allures)))), h('button', { class: 'principal', onclick: essayer(() => { etat.coach.seances.push(...l); sauver(); agendaVue.jour = l[0].date; f.fermer(); message(`${l.length} séances ajoutées : tu peux encore tout modifier.`); rafraichir(); }) }, 'Ajouter à l’agenda'));
    }) }, 'Lire la réponse')), apercu], { large: true });
}

// ---------- Athlètes ----------
export const ecranAthletes = () => h('div', {}, h('div', { class: 'ligne' }, h('h2', {}, 'Athlètes'), h('button', { class: 'principal', onclick: ajouterAthlete }, 'Ajouter')), h('div', { class: 'grille' }, etat.coach.athletes.map((a) => { const l = etat.coach.seances.filter((s) => s.athlete === a.id), n = l.filter((s) => s.date >= aujourdhui()).length; return h('button', { class: 'carte exo', onclick: () => aller('/coach/athlete/' + a.id) }, h('b', {}, a.nom, a.moi ? ' (moi)' : ''), h('small', {}, `${n} séance${n > 1 ? 's' : ''} à venir${a.intervals ? ' · relié à Intervals' : ''}`), a.objectif && h('small', {}, a.objectif)); })), !etat.coach.athletes.length && h('p', { class: 'vide' }, 'Personne pour l’instant.'));

export function ecranAthlete(i, rafraichir) {
  const existe = athlete(i), a = existe || (nouvelAthlete?.id === i ? nouvelAthlete : null); if (!a) return h('p', { class: 'vide' }, 'Athlète introuvable.');
  const nom = h('input', { type: 'text', value: a.nom, maxlength: 60 }), objectif = h('input', { type: 'text', value: a.objectif, maxlength: 300 }), notes = h('textarea', { rows: 3, maxlength: 2000, value: a.notes }), moi = h('input', { type: 'checkbox', checked: a.moi }), auto = h('input', { type: 'checkbox', checked: !!a.auto, onchange: essayer(() => { if (!auto.checked) { a.auto = false; if (existe) sauver(); return; } auto.checked = false; if (!existe) throw new Error('Enregistre d’abord la fiche.'); if (!cle.lire()) throw new Error('Relie d’abord ton compte Intervals dans les réglages.'); if (!a.intervals) throw new Error('Choisis d’abord son compte Intervals.'); auto.checked = a.auto = true; const n = aEnvoyer(a).length; sauver(); message(n ? `C’est activé : ${n} course${n > 1 ? 's' : ''} à venir ${n > 1 ? 'partent' : 'part'} vers la montre.` : 'C’est activé, tout est déjà à jour.'); }) });
  const cases = {}; for (const z of Object.keys(ZONES)) { const v = a.allures[z]; cases[z] = (z === 'E' ? (v || ['', '']) : [v || '']).map((x, n) => h('input', { type: 'text', class: 'court', value: x ? allureTexte(x) : '', placeholder: 'min:s', 'aria-label': `${ZONES[z].nom}${z === 'E' ? (n ? ' (plus lent)' : ' (plus rapide)') : ''}` })); }
  const remplirCases = () => { for (const z of Object.keys(ZONES)) cases[z].forEach((c, n) => { const v = [a.allures[z] ?? []].flat()[n]; c.value = v ? allureTexte(v) : ''; }); };
  const vitesses = h('div'), montrerVitesses = () => { const t = dernierTest(a), v = vmaTexte(a.allures); vitesses.replaceChildren(h('button', { class: 'mavma', onclick: () => fenetreVma(a, { fini: () => { remplirCases(); montrerVitesses(); } }) }, h('span', {}, h('b', {}, v ? `VMA ${v}` : 'Calculer la VMA'), h('small', {}, t ? testTexte(t) : v ? 'd’après ses allures' : 'Un chrono récent suffit.')), h('span', { class: 'etiq' }, v ? 'Nouveau test' : 'Commencer')), v ? tableauAllures(a.allures) : ''); };
  montrerVitesses();
  const lireAllures = () => { const o = {}; for (const [z, l] of Object.entries(cases)) { const v = l.map((c) => { if (!c.value.trim()) return null; const x = lireAllure(c.value), avant = [a.allures[z] ?? []].flat()[l.indexOf(c)]; if (avant && allureTexte(avant) === c.value.trim()) return avant; if (!x) throw new Error(`Allure « ${ZONES[z].nom} » : écris par exemple 4:05.`); return x; }); if (z === 'E') { if (v[0] && v[1]) o.E = [Math.min(...v), Math.max(...v)]; else if (v[0] || v[1]) throw new Error('Allure « Facile » : remplis les deux cases.'); } else if (v[0]) o[z] = v[0]; } return o; };
  const comptes = h('div', { class: 'ligne' }), montrerCompte = () => comptes.replaceChildren(a.intervals ? h('span', { class: 'etiq' }, `Compte ${a.intervals}`) : h('span', {}, 'Pas encore relié.'), h('button', { onclick: essayer(async () => {
    if (!cle.lire()) throw new Error('Relie d’abord ton compte Intervals dans les réglages.'); const l = await new Intervals(cle.lire()).athletes();
    comptes.replaceChildren(h('select', { 'aria-label': 'Compte Intervals', onchange: (e) => { if (e.target.value !== a.intervals) a.auto = auto.checked = false; a.intervals = e.target.value; if (existe) sauver(); montrerCompte(); } }, h('option', { value: a.intervals }, 'Choisir…'), l.map((x) => h('option', { value: x.id }, `${x.name || 'Sans nom'} (${x.id})`)))); }) }, a.intervals ? 'Changer' : 'Choisir son compte'));
  montrerCompte();
  const retours = existe ? etat.coach.seances.filter((s) => s.athlete === a.id && s.retour).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 10) : [];
  return h('div', {}, h('div', { class: 'ligne' }, h('button', { onclick: () => aller('/coach/athletes') }, '‹ Athlètes'), h('h2', {}, existe ? a.nom : 'Nouvel athlète')),
    h('section', { class: 'carte champs' }, champ('Prénom ou surnom', nom), champ('Objectif', objectif), champ('Notes (blessures, matériel, disponibilités)', notes, 'grand'), h('label', { class: 'case' }, moi, 'C’est moi : mes séances s’affichent dans l’espace athlète de cet appareil')),
    h('section', { class: 'carte' }, h('h3', {}, 'Vitesses de course'), vitesses,
      h('details', { class: 'consigne plat' }, h('summary', {}, 'Régler une allure à la main'), h('div', { class: 'champs' }, Object.entries(ZONES).map(([z, x]) => champ(`${x.nom} (${x.aide})`, h('span', { class: 'ligne' }, z === 'E' ? [cases.E[0], ' à ', cases.E[1]] : cases[z])))), h('p', {}, h('small', {}, 'En min:s par km. Un nouveau test recalcule tout.')))),
    h('section', { class: 'carte' }, h('h3', {}, 'Montre (Intervals.icu)'), comptes, h('label', { class: 'case' }, auto, 'Mettre la montre à jour toute seule'), h('small', {}, 'Chaque course à venir ajoutée ou modifiée part vers la montre dès qu’il y a internet. Si tu utilises plusieurs appareils, relie-les d’abord dans les réglages. L’athlète doit t’avoir accepté comme coach sur Intervals.icu et y avoir relié sa montre.')),
    retours.length > 0 && h('section', { class: 'carte' }, h('h3', {}, 'Derniers retours'), retours.map((s) => h('p', {}, h('b', {}, `${jourTexte(s.date)} : ${nomSeance(s, a.allures)}`), h('br'), `Effort ${s.retour.effort ?? '?'}/10${EFFORTS[s.retour.effort] ? ` (${EFFORTS[s.retour.effort].toLowerCase()})` : ''}, douleur ${s.retour.douleur ?? '?'}/10${s.retour.commentaire ? ` : « ${s.retour.commentaire} »` : ''}`))),
    h('div', { class: 'barre' }, existe && h('button', { class: 'danger', onclick: async () => { const n = etat.coach.seances.filter((s) => s.athlete === a.id).length; if (!(await confirmer(`Retirer ${a.nom} ?`, `Sa fiche et ses ${n} séances seront effacées ${relies() ? 'de tous tes appareils reliés' : 'de cet appareil'}. C’est définitif. Rien n’est effacé chez Intervals.`, 'Retirer', true))) return; if (brouillon?.s.athlete === a.id) abandonner(); etat.coach.athletes = etat.coach.athletes.filter((x) => x.id !== a.id); etat.coach.seances = etat.coach.seances.filter((s) => s.athlete !== a.id); sauver(); aller('/coach/athletes'); } }, 'Retirer'),
      existe?.moi && h('button', { onclick: essayer(async () => { const l = etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= plusJours(aujourdhui(), -7)); if (!l.length) throw new Error('Aucune séance à passer.'); fenetrePartage('Ouvrir sur un autre appareil', `Ouvre ce lien sur ton autre appareil : tes ${l.length} séances s’y ajoutent. Ce que tu as déjà noté ici n’est pas copié.`, await lien(paquetProgramme(a, l), base()), 'Mon programme'); }) }, 'Ouvrir sur un autre appareil'),
      h('button', { class: 'principal', onclick: essayer(() => { if (!nom.value.trim()) throw new Error('Indique au moins un prénom.'); const allures = lireAllures(), change = JSON.stringify(allures) !== JSON.stringify(a.allures), b = change && changerAllures(a, allures); const vise = a.objectif || ''; Object.assign(a, { nom: nom.value.trim(), objectif: objectif.value.trim(), notes: notes.value.trim(), moi: moi.checked }); if (a.moi) etat.coach.athletes.forEach((x) => { if (x !== a) x.moi = false; }); if (!existe) { etat.coach.athletes.push(a); nouvelAthlete = null; } etat.coach.choisi = a.id; if (a.objectif !== vise) etat.avatar = { ...etat.avatar, [a.id]: daterObjectif(etat.avatar?.[a.id] || { ...carnetVide(), de: a.id }, a.objectif) }; sauver(); message(['Fiche enregistrée', b && bilanTexte(b)].filter(Boolean).join('. ') + '.'); aller('/coach/agenda'); }) }, 'Enregistrer')));
}

// ---------- Réglages ----------
// L'état se lit d'un coup d'oeil : ✓ en ordre, ✗ à faire, … en cours.
const constat = (signe, titre, texte, plus = {}) => h('p', { class: `constat ${{ '✓': 'bon', '✗': 'faux' }[signe] || ''}`, ...plus }, h('b', { 'aria-hidden': 'true' }, signe), h('span', {}, h('b', {}, titre), texte && h('small', {}, texte)));
let essaiCle = { k: '', signe: '…', texte: '' };   // la clé enregistrée est revérifiée auprès d'Intervals à l'ouverture des réglages
const constatCle = () => (cle.lire() ? constat(essaiCle.signe, 'Clé Intervals', essaiCle.texte, { 'data-cle': '' }) : constat('✗', 'Clé Intervals', 'Manquante sur cet appareil.', { 'data-cle': '' }));
const montrerCle = () => document.querySelectorAll('[data-cle]').forEach((x) => x.replaceWith(constatCle()));
const noterCle = (k, signe, texte) => { essaiCle = { k, signe, texte }; montrerCle(); };
const cleBonne = (k, l) => noterCle(k, '✓', `Acceptée par Intervals. Comptes visibles : ${l.map((x) => x.name || x.id).join(', ')}.`);
async function verifierCle() {
  const k = cle.lire(); if (!k) return; if (essaiCle.k !== k) essaiCle = { k, signe: '…', texte: 'Vérification…' };
  try { const l = await new Intervals(k).athletes(); if (cle.lire() === k) cleBonne(k, l); } catch (e) { if (cle.lire() === k) noterCle(k, e.reseau ? '…' : '✗', e.statut === 401 ? 'Refusée par Intervals : ce n’est pas la clé actuelle. Recopie celle qui s’affiche dans Intervals.' : e.message); }
}
const quand = (d) => { const x = new Date(d); return Number.isNaN(+x) ? '' : `${jourTexte(iso(x))} à ${x.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; };
// Mêmes données sur le PC et le téléphone.
export function carteAppareils() {
  const e = etatAppareils(), refaire = () => document.getElementById('appareils')?.replaceWith(carteAppareils());
  const manque = [!e.lien && 'ton lien personnel', !e.cle && 'ta clé Intervals'].filter(Boolean).join(' et '), collage = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Colle ton lien personnel ici', 'aria-label': 'Lien personnel' });
  const suivreIci = essayer(async () => { const t = collage.value.trim(); if (!t) throw new Error('Colle d’abord ton lien personnel.'); if (!lireCle(t)) throw new Error('Ce n’est pas ton lien personnel : recopie-le en entier.'); await recevoir(t, () => {}); etat.espace = 'coach'; sauver(); aller('/coach/reglages'); });
  const echange = manque ? constat('✗', 'Échange', `Impossible tant qu’il manque ${manque}.`) : e.arret ? constat('✗', 'Échange', 'Arrêté sur cet appareil. Tes données restent là, mais ne suivent plus.') : e.souci ? constat('✗', 'Échange', `Pas à jour. ${e.souci}`) : e.vu ? constat('✓', 'Échange', `À jour ${quand(e.vu)}.`) : constat('…', 'Échange', 'Première mise en commun…');
  const autre = !manque && !e.arret && !e.souci && e.vu && (e.autre ? constat('✓', 'Autre appareil', quand(e.autre.le) ? `Dernier envoi reçu : ${quand(e.autre.le)}.` : 'Trouvé.') : constat('✗', 'Autre appareil', 'Aucun trouvé. Ouvre l’appli dessus, avec le même lien et la même clé.'));
  return h('section', { class: 'carte', id: 'appareils' }, h('h3', {}, 'PC et téléphone'), h('p', {}, manque ? `Cet appareil n’est pas relié : il manque ${manque}.` : 'Les quatre lignes doivent être cochées, ici et sur ton autre appareil.'),
    constat(e.lien ? '✓' : '✗', 'Lien personnel', e.lien ? 'Enregistré sur cet appareil.' : 'Manquant sur cet appareil.'), !e.lien && h('div', { class: 'ligne' }, collage, h('button', { class: 'principal', onclick: suivreIci }, 'Enregistrer le lien')), constatCle(), echange, autre,
    e.lien && e.cle && h('div', { class: 'ligne' }, relies() && h('button', { onclick: essayer(async () => { if ((await mettreEnCommun(true)).reporte) throw new Error('Réessaie dans un instant.'); message('Tes appareils sont à jour.'); }) }, 'Mettre à jour maintenant'), h('button', { onclick: () => { arreter(!e.arret); refaire(); } }, e.arret ? 'Relier cet appareil' : 'Arrêter ici')));
}
// Un seul lien par athlète, mis à jour tout seul.
function carteEnvoi(rafraichir) {
  const r = cleEnvoi.lire(), saisie = h('input', { type: 'password', autocomplete: 'off', placeholder: r.jeton ? 'Clé enregistrée sur cet appareil' : 'Colle ta clé GitHub ici' });
  return h('section', { class: 'carte' }, h('h3', {}, 'Mise à jour chez tes athlètes'), constat(r.jeton ? '✓' : '…', 'Clé GitHub', `${r.jeton ? 'Enregistrée sur cet appareil.' : 'Facultative.'} Elle ne sert pas à relier tes appareils.`), h('p', {}, r.jeton ? 'Dans l’agenda d’un athlète : « Envoyer à l’athlète », puis « Créer son lien ».' : 'Avec une clé GitHub, chaque athlète ouvre un seul lien, puis son appli suit tes changements. Ses séances sont déposées chiffrées : illisibles sans son lien.'),
    h('div', { class: 'ligne' }, saisie, h('button', { class: r.jeton ? '' : 'principal', onclick: essayer(async () => { const jeton = saisie.value.trim(); if (!jeton) throw new Error('Colle d’abord ta clé GitHub.'); await verifierJeton(jeton); cleEnvoi.ecrire({ ...cleEnvoi.lire(), jeton }); message('Activé : tes athlètes peuvent suivre tes changements.'); rafraichir(); }) }, 'Vérifier et enregistrer'),
      r.jeton && h('button', { onclick: () => { cleEnvoi.ecrire(null); message('Clé retirée de cet appareil.'); rafraichir(); } }, 'Retirer la clé')));
}
// Restaurer : retrouver ce qui manque (rien d'autre ne bouge), ou revenir en arrière.
function fenetreRestaurer(v, ecartees, rafraichir) {
  const { lien: suivi, cle: k } = etatAppareils(), partout = suivi && k, s = (n) => (n > 1 ? 's' : ''), athletes = v.coach.athletes.length, seances = v.coach.seances.length + v.moi.seances.length;
  const f = fenetre('Restaurer une sauvegarde', [h('p', {}, `Elle contient ${athletes} athlète${s(athletes)} et ${seances} séance${s(seances)}${ecartees ? `, sans compter ${ecartees} illisible${s(ecartees)}` : ''}.`), h('div', { class: 'grands' },
    h('button', { class: 'principal', onclick: essayer(() => { const b = ajouterManquants(v); f.fermer(); const l = [b.athletes && `${b.athletes} athlète${s(b.athletes)}`, b.seances && `${b.seances} séance${s(b.seances)}`, b.notes && `les notes de ${b.notes} séance${s(b.notes)}`].filter(Boolean); message(l.length ? `Retrouvé : ${l.join(', ')}.` : 'Rien ne manquait.'); rafraichir(); }) }, 'Retrouver ce qui manque', h('small', {}, 'Ce qui est déjà là ne change pas')),
    h('button', { onclick: essayer(async () => { if (!(await confirmer('Tout remplacer ?', `Tes séances, tes notes et tes allures reviennent à l’état de la sauvegarde${partout ? ', sur cet appareil et sur tes autres appareils reliés' : ''}. Ce qui a changé depuis est perdu${partout ? ', sauf les séances ajoutées depuis, qui restent' : ''}${etat.coach.athletes.some((a) => a.lien) ? ', et tes athlètes recevront ces anciennes séances' : ''}.`, 'Tout remplacer', true))) return; remplacer(v); f.fermer(); message('Sauvegarde restaurée.'); rafraichir(); }) }, 'Tout remplacer', h('small', {}, 'Revenir à l’état de la sauvegarde')))]);
}
export function ecranReglages(rafraichir) {
  const nom = h('input', { type: 'text', value: etat.coach.nom, maxlength: 60, onchange: (e) => { etat.coach.nom = e.target.value.trim(); sauver(); message('Enregistré.'); } }), saisie = h('input', { type: 'password', autocomplete: 'off', placeholder: cle.lire() ? 'Clé enregistrée sur cet appareil' : 'Colle ta clé ici' }), etatCle = h('p');
  const fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: essayer(async (e) => { const x = e.target.files[0]; e.target.value = ''; if (!x) return; let o; try { o = JSON.parse(await x.text()); } catch { throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.'); } const v = verifierEtat(o), n = verifierEtat.ecartees; fenetreRestaurer(v, n, rafraichir); }) }); verifierCle();
  return h('div', {}, h('h2', {}, 'Réglages'),
    h('section', { class: 'carte champs' }, champ('Ton prénom (vu par tes athlètes)', nom)),
    h('section', { class: 'carte' }, h('h3', {}, 'Compte Intervals.icu'), constatCle(), h('p', {}, 'Ta clé se trouve sur Intervals.icu, dans Settings, partie « Developer Settings ». Elle reste sur cet appareil et n’est envoyée qu’à Intervals. Ne l’enregistre pas sur un ordinateur partagé.'), h('div', { class: 'ligne' }, saisie,
      h('button', { class: 'principal', onclick: essayer(async () => { const k = saisie.value.trim() || cle.lire(); if (!k) throw new Error('Colle d’abord ta clé.'); etatCle.textContent = 'Vérification…'; try { const l = await new Intervals(k).athletes(); cle.ecrire(k); saisie.value = ''; etatCle.textContent = ''; cleBonne(k, l); if (relies()) mettreEnCommun().catch(() => {}); message('Clé acceptée et enregistrée.'); rafraichir(); } catch (e) { etatCle.textContent = ''; throw e; } }) }, 'Vérifier et enregistrer'),
      cle.lire() && h('button', { onclick: () => { cle.ecrire(''); message('Clé retirée de cet appareil.'); rafraichir(); } }, 'Retirer la clé')), etatCle),
    carteAppareils(), carteEnvoi(rafraichir),   // les deux premières cartes suffisent pour relier ses appareils
    h('section', { class: 'carte' }, h('h3', {}, 'Sauvegarde'), h('p', {}, 'Tout est gardé dans ce navigateur. Fais une sauvegarde de temps en temps. Tes clés et les liens de tes athlètes ne sont jamais dedans.'), h('div', { class: 'ligne' }, h('button', { onclick: () => telecharger(`appli-sport-${aujourdhui()}.json`, sauvegarde(), 'application/json') }, 'Enregistrer une sauvegarde'), h('button', { onclick: () => fichier.click() }, 'Restaurer'), fichier)));
}
export const ecranBibliotheque = (rafraichir) => {
  const a = courant(), fini = (s) => { agendaVue.jour = s.date; aller('/coach/agenda'); };
  const pour = (contenu) => h('div', {}, etat.coach.athletes.length > 1 && h('div', { class: 'ligne' }, h('select', { 'aria-label': 'Athlète', onchange: (e) => { etat.coach.choisi = e.target.value; sauver(); rafraichir(); } }, etat.coach.athletes.map((x) => h('option', { value: x.id, selected: x.id === a.id }, x.nom)))), contenu);
  return bibliotheque(null, { kine: () => pour(bibliothequeKine({ ajouter: (q) => fenetrePlacer(a, q, '', fini) })), course: () => pour(bibliothequeCourse({ a, fini })) });
};
export function ecranSeance(i, rafraichir) { return editer(i) ? ecranEditeur((date) => { if (date) agendaVue.jour = date; aller('/coach/agenda'); }) : h('p', { class: 'vide' }, 'Séance introuvable.'); }
