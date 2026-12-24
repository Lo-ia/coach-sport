// Espace athlète : séance du jour, agenda, suivi des séries, ressenti, retour au coach.
import { cibleTexte, mesureTexte } from './course.js';
import { FAMILLES, basculer, equivalent, exercice, nomExo } from './muscu.js';
import { EFFORTS, agenda, agendaVue, bibliotheque, confirmer, essayer, fenetre, fenetrePartage, message, ouvrirExercice, telecharger } from './commun.js';
import { dureeSeance, fichierIcs } from './agenda.js';
import { fusionner, lien, lireLien, paquetRetour } from './partage.js';
import { etat, monEspace, sauver } from './stockage.js';
import { aujourdhui, dureeTexte, h, jourTexte, plusJours } from './outils.js';

const aller = (r) => { location.hash = r; };
const marque = (s) => (s.retour?.fait ? ['✓ faite', 'ok'] : s.date < aujourdhui() ? ['non notée', ''] : null);

function coller(rafraichir) { const z = h('textarea', { rows: 4, placeholder: 'https://…', 'aria-label': 'Lien reçu' }), f = fenetre('Coller un lien reçu', [h('p', {}, 'Colle ici le lien envoyé par ton coach.'), z, h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: essayer(async () => { await recevoir(z.value, rafraichir); f.fermer(); }) }, 'Ajouter'))]); }
export async function recevoir(texte, rafraichir) {
  const p = await lireLien(texte);
  if (p.type === 'retour') {
    const l = p.retours.map((r) => [etat.coach.seances.find((s) => s.id === r.id && s.athlete === p.athlete.id), r]).filter(([s]) => s); if (!l.length) throw new Error('Ce retour ne correspond à aucune séance de cet appareil. Ouvre-le sur l’appareil du coach.');
    l.forEach(([s, r]) => { s.retour = r.retour; }); etat.espace = 'coach'; etat.coach.choisi = p.athlete.id; sauver(); agendaVue.jour = l.at(-1)[0].date; message(`Retour de ${p.athlete.prenom} : ${l.length} séance${l.length > 1 ? 's' : ''} mise${l.length > 1 ? 's' : ''} à jour.`); aller('/coach/agenda'); return rafraichir();
  }
  const m = etat.moi; if (monEspace().direct) throw new Error('Sur cet appareil, tes séances viennent déjà de l’espace coach.');
  if (m.athlete && m.athlete.id !== p.athlete.id) { if (!(await confirmer('Changer de personne ?', `Cet appareil contient les séances de ${m.athlete.prenom}. Le lien est pour ${p.athlete.prenom}. Continuer remplace tout, y compris les séances notées.`, 'Remplacer', true))) return; m.seances = []; }
  Object.assign(m, { athlete: p.athlete, coach: p.coach, allures: p.allures, seances: fusionner(m.seances, p) }); etat.espace = 'athlete'; sauver();
  message(`${p.seances.length} séance${p.seances.length > 1 ? 's' : ''} ajoutée${p.seances.length > 1 ? 's' : ''} à ton agenda.`); aller('/moi/jour'); rafraichir();
}

const carte = (s, allures) => h('button', { class: `carte grande ${s.sport}`, onclick: () => aller('/moi/seance/' + s.id) }, h('b', {}, s.sport === 'course' ? '🏃 ' : '💪 ', s.titre), h('small', {}, [s.heure, dureeTexte(dureeSeance(s, allures)), s.prioritaire && 'prioritaire'].filter(Boolean).join(' · ')), s.note && h('span', {}, s.note), marque(s) && h('small', { class: 'marque ' + marque(s)[1] }, marque(s)[0]));
// Sur téléphone, l'appli installée garde mieux ses données ; sur iPhone, elle a sa propre mémoire : l'installer d'abord, coller le lien ensuite.
const conseil = () => matchMedia('(max-width: 799px)').matches && !matchMedia('(display-mode: standalone)').matches && h('p', { class: 'consigne' }, h('small', {}, 'Conseil : dans le menu du navigateur, choisis « Ajouter à l’écran d’accueil », puis ouvre l’appli depuis son icône. Sur iPhone, colle ensuite ton lien dans l’appli.'));
const sansSeance = (rafraichir) => h('section', { class: 'carte accueil' }, h('h2', {}, 'Bienvenue'), h('p', {}, 'Tes séances arrivent par un lien envoyé par ton coach. Ouvre-le sur ce téléphone, ou colle-le ici.'), h('button', { class: 'principal', onclick: () => coller(rafraichir) }, 'Coller un lien reçu'), conseil());

export function ecranJour(rafraichir) {
  const E = monEspace(); if (!E.seances.length) return sansSeance(rafraichir);
  const j = aujourdhui(), tri = [...E.seances].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)), duJour = tri.filter((s) => s.date === j), suite = tri.filter((s) => s.date > j && s.date <= plusJours(j, 7)).slice(0, 5), retards = tri.filter((s) => s.date < j && s.date >= plusJours(j, -3) && !s.retour);
  return h('div', {}, h('h2', {}, `Bonjour ${E.athlete.prenom}`), h('h3', {}, `Aujourd’hui, ${jourTexte(j)}`), duJour.length ? duJour.map((s) => carte(s, E.allures)) : h('p', { class: 'vide' }, 'Rien de prévu : repos.'),
    retards.length > 0 && [h('h3', {}, 'À noter'), retards.map((s) => [h('small', {}, jourTexte(s.date)), carte(s, E.allures)])], suite.length > 0 && [h('h3', {}, 'Ensuite'), suite.map((s) => [h('small', {}, jourTexte(s.date)), carte(s, E.allures)])], actions(E, rafraichir), !E.direct && conseil());
}
const actions = (E, rafraichir) => h('div', { class: 'ligne pied' }, !E.direct && [h('button', { class: 'principal', disabled: !E.seances.some((s) => s.retour), onclick: () => envoyerRetour(E) }, 'Envoyer mon retour au coach'), h('button', { onclick: () => coller(rafraichir) }, 'Coller un lien reçu')],
  h('button', { onclick: () => { const l = E.seances.filter((s) => s.date >= aujourdhui()); if (!l.length) return message('Aucune séance à venir.', true); telecharger('mes-seances.ics', fichierIcs(l, E.allures, 'Mes entraînements'), 'text/calendar'); } }, 'Ajouter à mon agenda (.ics)'));
const envoyerRetour = essayer(async (E) => { const l = E.seances.filter((s) => s.retour && s.date >= plusJours(aujourdhui(), -28)); fenetrePartage('Envoyer mon retour', `Séances notées des 4 dernières semaines (${l.length}) : efforts, douleurs, commentaires et charges. Envoie ce lien à ton coach seulement.`, await lien(paquetRetour(E.athlete, l), location.href.split('#')[0]), 'Mon retour de séances'); });

export function ecranAgenda(rafraichir) { const E = monEspace(); return h('div', {}, agenda({ seances: E.seances, allures: E.allures, ouvrir: (s) => aller('/moi/seance/' + s.id), marque, rafraichir }), actions(E, rafraichir)); }
export const ecranExercices = () => h('div', {}, h('h2', {}, 'Exercices'), bibliotheque());

// ---------- Chrono de repos ----------
let repos = null;
export function arreterRepos() { clearInterval(repos?.i); repos?.barre.remove(); repos = null; }
function lancerRepos(s) {
  arreterRepos(); if (!s) return; let fin = Date.now() + s * 1000; const temps = h('b'), barre = h('div', { class: 'repos', role: 'timer' }, 'Repos ', temps, h('button', { onclick: () => { fin += 30000; maj(); } }, '+30 s'), h('button', { onclick: arreterRepos }, 'Passer'));
  const maj = () => { const r = Math.ceil((fin - Date.now()) / 1000); temps.textContent = r > 0 ? `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` : 'terminé'; if (r <= 0) { navigator.vibrate?.([200, 100, 200]); clearInterval(repos.i); setTimeout(() => { if (repos?.barre === barre) arreterRepos(); }, 4000); } };
  document.body.append(barre); repos = { barre, i: setInterval(maj, 250) }; maj();
}
let ecran = null; export const relacherEcran = () => { ecran?.release?.().catch(() => {}); ecran = null; };

// ---------- Une séance ----------
export function ecranSeance(i, rafraichir) {
  const E = monEspace(), s = E.seances.find((x) => x.id === i); if (!s) return h('p', { class: 'vide' }, 'Séance introuvable.');
  navigator.wakeLock?.request('screen').then((x) => { relacherEcran(); ecran = x; }).catch(() => {});   // l'écran reste allumé pendant la séance
  const r = () => (s.retour ||= { fait: false, le: '', effort: null, douleur: null, commentaire: '', series: {}, version: '' });
  const parties = s.sport === 'course' ? s.blocs.map((b) => h('section', { class: 'carte' }, h('h3', {}, b.fois > 1 ? `${b.fois} × ${b.nom}` : b.nom), b.etapes.map((e) => h('p', { class: 'etapelue' }, h('b', {}, mesureTexte(e)), ' ', cibleTexte(e.cible, E.allures), e.lap && h('small', {}, ' · appuie sur LAP pour finir'))))) : seriesMuscu();
  function seriesMuscu() {
    const version = s.retour?.version || '', bascule = s.blocs.some((b) => b.exos.some((x) => equivalent(x.exo)));
    return [bascule && h('div', { class: 'ligne' }, 'Je m’entraîne : ', h('div', { class: 'segments' }, [['', 'Comme prévu'], ['salle', 'En salle'], ['calisthenie', 'Sans machine']].map(([k, n]) => h('button', { class: version === k ? 'actif' : '', onclick: async () => { if (k === version) return; if (Object.keys(s.retour?.series || {}).length && !(await confirmer('Changer de version ?', 'Les séries déjà notées de cette séance seront effacées.', 'Changer'))) return; r().version = k; s.retour.series = {}; sauver(); rafraichir(); } }, n)))),
      s.blocs.map((b, ib) => h('section', { class: 'carte' }, h('h3', {}, b.nom), b.exos.map((prevu, ie) => {
        const x = version ? basculer(prevu, version) : prevu, k = `${ib}.${ie}`, note = () => (r().series[k] ||= Array.from({ length: x.series }, () => null));
        return h('div', { class: 'prescrit' }, h('div', { class: 'ligne' }, h('b', {}, nomExo(x)), exercice(x.exo) && h('button', { onclick: () => ouvrirExercice(x.exo) }, 'Voir en 3D')), h('p', {}, `${x.series} × ${x.reps}`, x.charge && ` · ${x.charge}`, x.rir && ` · garde ${x.rir} répétition${/^[01]$/.test(x.rir) ? '' : 's'} en réserve`, ` · repos ${dureeTexte(x.repos)}`), x.note && h('p', { class: 'consigne' }, x.note),
          Array.from({ length: x.series }, (_, n) => { const q = s.retour?.series?.[k]?.[n] || {}, reps = h('input', { type: 'text', inputmode: 'numeric', maxlength: 12, value: q.reps || '', placeholder: 'reps', 'aria-label': `Série ${n + 1}, répétitions` }), charge = h('input', { type: 'text', inputmode: 'decimal', maxlength: 12, value: q.charge || '', placeholder: 'kg', 'aria-label': `Série ${n + 1}, charge` }), fait = h('input', { type: 'checkbox', checked: !!q.fait, 'aria-label': `Série ${n + 1} faite` });
            const garder = essayer(() => { note()[n] = { reps: reps.value, charge: charge.value, fait: fait.checked }; sauver(); }); reps.onchange = charge.onchange = garder; fait.onchange = () => { garder(); if (fait.checked) lancerRepos(x.repos); };
            return h('div', { class: 'serie' }, h('span', {}, `Série ${n + 1}`), reps, charge, h('label', { class: 'case' }, fait, 'faite')); })); })))];
  }
  const echelle = (nom, max, v, mots) => { const t = h('output', {}, v === null || v === undefined ? 'à indiquer' : mots(v)), c = h('input', { type: 'range', min: 0, max, value: v ?? 0, 'aria-label': nom }); let touche = v !== null && v !== undefined; c.oninput = () => { touche = true; t.textContent = mots(+c.value); }; c.onclick = c.oninput; return { lire: () => (touche ? +c.value : null), vue: h('label', { class: 'champ grand' }, h('span', {}, nom, ' : ', t), c) }; };
  const effort = echelle('Effort de la séance', 10, s.retour?.effort, (v) => `${v}/10, ${EFFORTS[v].toLowerCase()}`), douleur = echelle('Douleur', 10, s.retour?.douleur, (v) => (v ? `${v}/10` : 'aucune')), commentaire = h('textarea', { rows: 2, maxlength: 1000, value: s.retour?.commentaire || '', placeholder: 'Sensations, sommeil, météo…' });
  return h('div', { class: 'lecture' }, h('div', { class: 'ligne' }, h('button', { onclick: () => aller('/moi/jour') }, '‹ Retour'), h('h2', {}, s.titre)), h('p', { class: 'resume' }, [jourTexte(s.date), s.heure, `environ ${dureeTexte(dureeSeance(s, E.allures))}`].filter(Boolean).join(' · ')), s.note && h('p', { class: 'consigne' }, s.note), parties,
    h('section', { class: 'carte champs' }, h('h3', {}, 'Après la séance'), effort.vue, douleur.vue, h('label', { class: 'champ grand' }, h('span', {}, 'Commentaire'), commentaire), h('button', { class: 'principal', onclick: essayer(() => { if (effort.lire() === null) throw new Error('Indique l’effort de la séance.'); Object.assign(r(), { fait: true, le: new Date().toISOString(), effort: effort.lire(), douleur: douleur.lire() ?? 0, commentaire: commentaire.value.trim() }); sauver(); message('Bravo, séance notée !'); aller('/moi/jour'); }) }, s.retour?.fait ? 'Mettre à jour' : 'Séance faite')));
}
