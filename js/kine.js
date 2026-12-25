// Rayon kiné : mouvements de base et séances prêtes, par zone. Récupération, souplesse et reprise après une blessure.
// Une séance = un seul tour de plusieurs mouvements, alternés. Les étapes et les critères de passage sont des repères de kinés ; ce qui vient d'une étude est cité.
import { SOURCES } from '../3d/sources.js';
import { fenetre, ouvrirExercice, vignette } from './commun.js';
import { icone } from './icones.js';
import { dureeMuscu, exercice, nomExo, prescrire } from './muscu.js';
import { dureeTexte, h } from './outils.js';

const tour = (...l) => () => [{ nom: 'Tour', exos: l.map((x) => (typeof x === 'string' ? prescrire(x) : { ...prescrire(x[0]), series: x[1], reps: x[2], repos: x[3], note: x[4] || '', rir: '' })) }];
const s = (cle, titre, but, blocs, o = {}) => ({ cle, titre, but, blocs, ...o });
const JOUR = 'Tous les jours si ça fait du bien.', FORCE = '2 à 3 fois par semaine, avec un jour entre deux.';

export const ZONES_KINE = [
  { id: 'recup', nom: 'Récupération et souplesse', court: 'Récup', aide: 'Pour se délier et gagner en souplesse. S’étirer n’enlève presque rien aux courbatures : un massage aide plus.',
    src: ['herbert2011', 'afonso2021', 'dupuy2018', 'warneke2025', 'ingram2025'],
    exos: ['etirement-mollet', 'etirement-soleaire', 'etirement-ischios', 'etirement-quadriceps', 'etirement-psoas', 'etirement-fessier', 'papillon', 'livre-ouvert', 'chat-vache', 'posture-enfant', 'etirement-pectoraux', 'etirement-epaule', 'etirement-cou', 'etirement-avant-bras', 'etirement-voute'],
    seances: [
      s('kine-mobilite', 'Mobilité, tout le corps', 'Se délier un jour de repos ou le soir.', tour('chat-vache', 'livre-ouvert', 'etirement-psoas', 'etirement-fessier', 'etirement-ischios', 'posture-enfant'), { rythme: JOUR }),
      s('kine-souplesse-jambes', 'Souplesse des jambes', 'Garder des jambes mobiles quand on court beaucoup.', tour('etirement-mollet', 'etirement-soleaire', 'etirement-ischios', 'etirement-quadriceps', 'etirement-psoas', 'etirement-fessier'), { rythme: 'Loin d’une séance de vitesse ou de force. 10 minutes par semaine et par muscle suffisent.', src: ['ingram2025', 'warneke2025'] }),
      s('kine-haut-du-corps', 'Épaules, dos et cou', 'Se relâcher après le bureau ou les tractions.', tour('livre-ouvert', 'etirement-pectoraux', ['etirement-epaule', 2, '30 s par bras', 15], 'etirement-cou', 'etirement-avant-bras'), { rythme: JOUR })] },
  { id: 'cheville', nom: 'Cheville', court: 'Cheville', aide: 'Après une entorse : retrouver la mobilité, l’équilibre, puis la force.', src: ['smith2021', 'martinezlozano2026', 'wang2022_cheville', 'cady2024'],
    exos: ['genou-au-mur', 'equilibre-un-pied', 'eversion-elastique', 'mollets-un-pied', 'releve-pointes', 'etirement-soleaire'],
    seances: [
      s('kine-cheville-1', 'Cheville, étape 1 : bouger', 'Quand tu peux poser le pied et marcher sans boiter.', tour('genou-au-mur', 'eversion-elastique', 'equilibre-un-pied', 'etirement-soleaire'), { rythme: JOUR, suite: 'Passe à l’étape 2 quand tu tiens 30 s sur un pied et que la marche ne fait plus mal.' }),
      s('kine-cheville-2', 'Cheville, étape 2 : force', 'Rendre la cheville solide avant de recourir.', tour('eversion-elastique', ['mollets-un-pied', 3, '10-15 par jambe', 60], 'equilibre-un-pied', 'descente-marche', 'genou-au-mur'), { rythme: FORCE, suite: 'Reprends la course quand petits sauts et changements d’appui se font sans douleur ni peur.' })] },
  { id: 'mollet', nom: 'Tendon d’Achille, mollet et talon', court: 'Mollet et talon', aide: 'Ces tendons aiment une charge lente et régulière. Compte en semaines, pas en jours.', src: ['devos2021', 'habets2021', 'silbernagel2007', 'rathleff2015', 'digiovanni2003'],
    exos: ['descente-mollet', 'descente-mollet-plie', 'mollet-serviette', 'etirement-voute', 'mollets-un-pied', 'etirement-mollet', 'etirement-soleaire'],
    seances: [
      s('kine-achille-1', 'Achille, étape 1 : à plat', 'Remettre le tendon au travail sans l’étirer.', tour(['mollets-un-pied', 3, '12-15 par jambe', 60, 'À plat au sol. Trop dur ? Monte sur les deux pieds'], 'equilibre-un-pied', 'pont-fessier'), { rythme: FORCE, src: ['devos2021', 'silbernagel2007'], suite: 'Passe à l’étape 2 quand 3 × 15 sur une jambe ne réveillent pas la douleur le lendemain matin.' }),
      s('kine-achille-2', 'Achille, étape 2 : descentes', 'Les descentes lentes sur une marche, comme dans les études.', tour('descente-mollet', 'descente-mollet-plie'), { rythme: 'Dans les études : matin et soir pendant 12 semaines.', src: ['alfredson1998', 'habets2021'], suite: 'Douleur au talon même, là où le tendon s’attache ? Reste à l’étape 1, à plat.' }),
      s('kine-talon', 'Douleur sous le talon', 'Fascia plantaire : étirer la voûte et renforcer le mollet.', tour('etirement-voute', 'mollet-serviette'), { rythme: 'La voûte tous les jours, avant les premiers pas. Le mollet un jour sur deux.', src: ['digiovanni2003', 'rathleff2015', 'siriphorn2020'] })] },
  { id: 'genou', nom: 'Genou', court: 'Genou', aide: 'Réveiller la cuisse, puis renforcer le genou et la hanche ensemble.', src: ['neal2024', 'collins2018', 'kotsifaki2023'],
    exos: ['contraction-quadriceps', 'talon-glisse', 'lever-jambe-tendue', 'extension-courte', 'descente-marche', 'chaise-mur', 'montee-banc', 'pistol-banc', 'etirement-quadriceps'],
    seances: [
      s('kine-genou-1', 'Genou, étape 1 : réveiller', 'Juste après une blessure, sans charge.', tour('contraction-quadriceps', 'talon-glisse', 'lever-jambe-tendue', 'extension-courte'), { rythme: JOUR, src: ['kotsifaki2023', 'frerichs2025', 'felicio2019'], suite: 'Passe à l’étape 2 quand le genou se tend à fond, ne gonfle plus et que les escaliers passent bien.' }),
      s('kine-genou-2', 'Genou, étape 2 : genou et hanche', 'Douleur à l’avant du genou, reprise de la course.', tour('descente-marche', 'marche-laterale', ['chaise-mur', 3, '30-45 s', 60], 'abduction-allonge'), { rythme: FORCE, src: ['neal2024', 'collins2018'] })] },
  { id: 'hanche', nom: 'Hanche et adducteurs', court: 'Hanche', aide: 'Douleur d’aine : les exercices actifs font mieux que les soins passifs.', src: ['holmich1999', 'pippas2025', 'distefano2009', 'selkowitz2013'],
    exos: ['ballon-genoux', 'coquille', 'abduction-allonge', 'marche-laterale', 'copenhagen', 'etirement-psoas', 'papillon', 'etirement-fessier'],
    seances: [
      s('kine-aine-1', 'Adducteurs, étape 1 : serrer', 'Reprise après une élongation à l’aine.', tour('ballon-genoux', 'coquille', 'pont-fessier', 'abduction-allonge'), { rythme: FORCE, src: ['holmich1999', 'pippas2025'], suite: 'Passe à l’étape 2 quand serrer le ballon fort ne fait plus mal.' }),
      s('kine-aine-2', 'Adducteurs, étape 2 : force', 'Avant les sprints et les changements de direction.', tour(['copenhagen', 3, '8-12 s par côté', 60], 'marche-laterale', ['pont-une-jambe', 3, '10-12 par jambe', 60], 'abduction-allonge'), { rythme: FORCE, src: ['holmich1999', 'pippas2025', 'gonzalezdlf2025'] })] },
  { id: 'ischios', nom: 'Ischios', court: 'Ischios', aide: 'Après une déchirure : travailler le muscle en longueur accélère le retour. Avance selon tes capacités, pas selon le calendrier.', src: ['askling2013', 'askling2014', 'paton2023', 'hickey2020'],
    exos: ['extender', 'plongeur', 'grand-ecart-freine', 'pont-fessier', 'pont-une-jambe', 'nordic', 'souleve-une-jambe', 'etirement-ischios'],
    seances: [
      s('kine-ischios-1', 'Ischios, étape 1 : allonger', 'Quand marcher ne fait plus mal.', tour('extender', 'pont-fessier', 'bird-dog'), { rythme: 'Un jour sur deux.', src: ['askling2013', 'severini2018', 'hickey2020'], suite: 'Passe à l’étape 2 quand la jambe se tend presque autant que l’autre, sans douleur.' }),
      s('kine-ischios-2', 'Ischios, étape 2 : force', 'Avant de resprinter.', tour('plongeur', 'grand-ecart-freine', ['pont-une-jambe', 3, '10-12 par jambe', 60]), { rythme: FORCE, src: ['askling2013', 'askling2014', 'severini2018', 'paton2023'], suite: 'Ensuite, garde du nordic une fois par semaine et reviens au sprint petit à petit.' })] },
  { id: 'dos', nom: 'Dos', court: 'Dos', aide: 'Il est conseillé de rester actif : bouger, marcher, puis renforcer.', src: ['george2021', 'turci2023', 'finucane2020'],
    exos: ['bascule-bassin', 'chat-vache', 'genoux-poitrine', 'rotation-genoux', 'extension-mckenzie', 'curl-up', 'planche-laterale-genoux', 'bird-dog', 'pont-fessier', 'dead-bug', 'superman', 'livre-ouvert', 'posture-enfant'],
    seances: [
      s('kine-dos-1', 'Dos, étape 1 : bouger', 'Dos bloqué ou raide : des petits mouvements sans douleur.', tour('bascule-bassin', 'genoux-poitrine', 'rotation-genoux', 'chat-vache'), { rythme: 'Un peu, plusieurs fois par jour, et marche.', src: ['george2021', 'turci2023'], suite: 'Passe à l’étape 2 dès que tu bouges normalement.' }),
      s('kine-dos-2', 'Dos, étape 2 : gainage doux', 'Renforcer le tronc en chargeant peu le dos.', tour('curl-up', 'planche-laterale-genoux', 'bird-dog', 'pont-fessier'), { rythme: FORCE, src: ['george2021', 'axler1997', 'callaghan1998', 'ekstrom2007'] })] },
  { id: 'epaule', nom: 'Épaule', court: 'Épaule', aide: 'Retrouver l’amplitude, puis renforcer la coiffe et ce qui tient l’omoplate.', src: ['hintermeister1998', 'reinold2004', 'ludewig2004', 'hardwick2006', 'guo2025'],
    exos: ['pendulaire', 'flexion-baton', 'glissade-mur', 'rotation-externe-elastique', 'rotation-interne-elastique', 'tirage-elastique', 'pompe-omoplates', 'rotation-externe-sol', 'ytw', 'etirement-epaule', 'etirement-pectoraux'],
    seances: [
      s('kine-epaule-1', 'Épaule, étape 1 : bouger', 'Épaule douloureuse ou raide, sans charge.', tour('pendulaire', 'flexion-baton', ['etirement-epaule', 3, '30 s par bras', 15], 'glissade-mur'), { rythme: JOUR, src: ['longjl2010', 'guo2025', 'hardwick2006'], suite: 'Passe à l’étape 2 quand tu lèves le bras presque aussi haut que l’autre.' }),
      s('kine-epaule-2', 'Épaule, étape 2 : coiffe', 'Renforcer avant de reprendre pompes et tractions.', tour('rotation-externe-elastique', 'rotation-interne-elastique', 'tirage-elastique', 'pompe-omoplates'), { rythme: FORCE, src: ['hintermeister1998', 'reinold2004', 'ludewig2004'] })] },
  { id: 'coude', nom: 'Coude et cou', court: 'Coude et cou', aide: 'Des exercices légers et réguliers.', src: ['yoon2021', 'chen2021_coude', 'blomgren2018', 'iqbal2021'],
    exos: ['poignet-excentrique', 'etirement-avant-bras', 'flexion-nuque', 'etirement-cou'],
    seances: [
      s('kine-coude', 'Coude douloureux', 'Tennis elbow : recharger doucement le tendon.', tour('poignet-excentrique', 'etirement-avant-bras', 'rotation-externe-elastique'), { rythme: FORCE, src: ['yoon2021', 'chen2021_coude', 'tyler2010'] }),
      s('kine-nuque', 'Nuque raide', 'Réveiller le cou et relâcher les trapèzes.', tour('flexion-nuque', 'etirement-cou', 'livre-ouvert', 'tirage-elastique'), { rythme: JOUR, src: ['blomgren2018', 'iqbal2021', 'hakkinen2008'] })] },
];
export const SEANCES_KINE = ZONES_KINE.flatMap((z) => z.seances);

const RAPPEL = 'Un pas après l’autre : une gêne légère est acceptable si elle ne monte pas et si elle est partie le lendemain matin. Sinon, fais-en moins.';
// Ce qu'on enregistre dans la séance : lisible aussi par l'athlète qui n'ouvre pas la bibliothèque.
export const contenuKine = (x) => ({ sport: 'muscu', titre: x.titre, note: [x.but, x.rythme, RAPPEL, x.suite].filter(Boolean).join(' '), prioritaire: false, blocs: x.blocs() });
const etudes = (l) => l.map((k) => h('p', {}, h('a', { href: SOURCES[k].url, target: '_blank', rel: 'noopener' }, SOURCES[k].ref), ` : ${SOURCES[k].appui}`));
const prudence = () => h('details', { class: 'consigne' }, h('summary', {}, 'Avant de commencer'),
  h('p', {}, 'Ce sont des exercices de base, pas un diagnostic ni un traitement. Après une blessure ou une opération, vois d’abord un médecin ou un kiné : ses consignes passent avant celles-ci.'), h('p', {}, RAPPEL),
  h('p', {}, h('b', {}, 'Consulte vite'), ' : choc violent, impossible de poser le pied, articulation très gonflée ou déformée, mollet chaud et gonflé, fièvre, douleur qui réveille la nuit, perte de force, engourdissement de l’entrejambe ou difficulté à uriner.'),
  h('p', {}, h('small', {}, 'Les étapes, les critères de passage et les rythmes sans étude citée sont des repères d’usage chez les kinés. Règle de la douleur : étudiée sur le tendon d’Achille.')), etudes(['peacelove2020', 'silbernagel2007', 'finucane2020']));

function ouvrirSeance(x, zone, ajouter) {
  const blocs = x.blocs(), f = fenetre(x.titre, h('div', {}, h('p', { class: 'infos' }, `${x.but} Environ ${dureeTexte(dureeMuscu({ blocs }))}.`),
    h('section', { class: 'tour' }, blocs[0].exos.map((e) => h('button', { class: 'mouvement', onclick: () => ouvrirExercice(e.exo) }, vignette(e.exo), h('span', {}, h('b', {}, nomExo(e)), h('small', {}, `${e.series} × ${e.reps}`)), icone('droite')))),
    x.rythme && h('p', {}, h('b', {}, 'Rythme'), ` : ${x.rythme}`), x.suite && h('p', {}, h('b', {}, 'Ensuite'), ` : ${x.suite}`), prudence(),
    h('details', { class: 'consigne' }, h('summary', {}, 'Ce que disent les études'), etudes(x.src || zone.src)),
    ajouter && h('div', { class: 'collant' }, h('button', { class: 'principal geant', onclick: () => { f.fermer(); ajouter(contenuKine(x)); } }, 'Ajouter à l’agenda'))));
}

const simple = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let zoneVue = 'recup';
// choisir : on prend un mouvement pour une séance en cours. ajouter : on pose une séance prête dans l'agenda.
export function bibliothequeKine({ choisir, ajouter } = {}) {
  const liste = h('div'), cherche = h('input', { type: 'search', placeholder: 'Chercher', 'aria-label': 'Chercher un mouvement', oninput: () => remplir() });
  const boutons = ZONES_KINE.map((z) => h('button', { onclick: () => { zoneVue = z.id; cherche.value = ''; remplir(); } }, z.court)), tuile = (i) => h('button', { class: 'tuile', onclick: () => ouvrirExercice(i, choisir) }, vignette(i), h('b', {}, exercice(i).nom));
  const carte = (x, z) => h('button', { class: 'figure', onclick: () => ouvrirSeance(x, z, ajouter) }, vignette(x.blocs()[0].exos[0].exo), h('span', {}, h('b', {}, x.titre), h('small', {}, `${x.blocs()[0].exos.length} mouvements · ${dureeTexte(dureeMuscu({ blocs: x.blocs() }))}`)));
  function remplir() {
    const q = simple(cherche.value.trim()); boutons.forEach((b, i) => { const oui = !q && ZONES_KINE[i].id === zoneVue; b.classList.toggle('actif', oui); b.setAttribute('aria-pressed', oui); if (oui) requestAnimationFrame(() => b.scrollIntoView?.({ block: 'nearest', inline: 'center' })); });
    if (q) {
      const trouve = (z, nom) => simple(`${nom} ${z.nom}`).includes(q), exos = [...new Set(ZONES_KINE.flatMap((z) => z.exos.filter((i) => trouve(z, exercice(i).nom))))], seances = choisir ? [] : ZONES_KINE.flatMap((z) => z.seances.filter((x) => trouve(z, x.titre)).map((x) => carte(x, z)));
      liste.replaceChildren(...[seances.length > 0 && h('div', { class: 'figures' }, seances), exos.length > 0 && h('section', { class: 'rayon' }, h('div', { class: 'galerie' }, exos.map(tuile))), !seances.length && !exos.length && h('p', { class: 'vide' }, 'Aucun mouvement trouvé.')].filter(Boolean)); return;
    }
    const z = ZONES_KINE.find((x) => x.id === zoneVue);
    liste.replaceChildren(...[h('section', { class: 'rayon' }, h('h2', {}, z.nom), h('p', { class: 'infos' }, z.aide), !choisir && h('div', { class: 'figures' }, z.seances.map((x) => carte(x, z)))),
      h('section', { class: 'rayon' }, !choisir && h('h2', {}, 'Mouvements', h('small', {}, z.exos.length)), h('div', { class: 'galerie' }, z.exos.map(tuile))),
      h('section', { class: 'rayon' }, prudence(), h('details', { class: 'consigne' }, h('summary', {}, 'Ce que disent les études'), etudes(z.src)))].filter(Boolean));
  }
  remplir(); return h('div', {}, h('div', { class: 'filtres' }, cherche), h('div', { class: 'types', role: 'group', 'aria-label': 'Zone du corps' }, boutons), liste);
}
