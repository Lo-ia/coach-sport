// Écran de l'avatar : le personnage en grand, son niveau, les cartes à retourner et le vestiaire.
import { etatAvatar, etatDe, etoiles, forme, gestesAppris, gestesChoisis, FORMES, gravures, ordreCartes, ouvrir, possede, pourquoi, rareteDe, reparations, reparer, souvenirs, tenirCarnet, tirer } from './avatar.js';
import { unirCarnets } from './carnet.js';
import { COLLECTION, depart, ETATS, GESTES, objet, PLACES, RARETES } from './collection.js';
import { fenetre, message } from './commun.js';
import { etatLecture, lues, reliee } from './courses.js';
import { nomSeance } from './course.js';
import { double } from './double.js';
import { quetes, toutes } from './quetes.js';
import { icone } from './icones.js';
import { athlete, etat, monEspace, sauver, tenueExos } from './stockage.js';
import { aujourdhui, h, jourTexte, lundiDe, plusJours } from './outils.js';

const canon = (x) => JSON.stringify(x), GENRES = ['tete', 'yeux', 'torse', 'epaules', 'bras', 'pieds', 'dos', 'corps', 'aura', 'decor'];
let vue = null, place = 'tete', onglet = 'quetes';
export const quitterAvatar = () => { vue?.fermer(); vue = null; };

// Remet le carnet à jour avec ce qui est connu aujourd'hui. Courses pas encore relues ce jour : on n'y touche pas, l'autre appareil en sait peut-être plus.
export function carnetAJour() {
  const E = monEspace(), qui = E.athlete?.id; if (!qui) return null; const a = E.direct && athlete(qui), jour = aujourdhui(), relie = reliee(), frais = relie && etatLecture().vu && new Date(etatLecture().vu).toDateString() === new Date().toDateString();
  const K = tenirCarnet({ id: qui, seances: E.seances, allures: E.allures, tests: a?.tests || [], objectif: a?.objectif || '', reliee: relie, courses: frais ? lues() : null, lu: frais ? etatLecture().vu : '', relues: etatLecture().du, depuis: plusJours(lundiDe(jour), -7 * 25), relu: plusJours(jour, -20) }, etat.avatar?.[qui], jour);
  if (canon(K) !== canon(etat.avatar?.[qui])) { const vieux = etat.avatar; etat.avatar = { ...etat.avatar, [qui]: K }; try { sauver(); } catch (e) { etat.avatar = vieux; console.warn('Avatar non enregistré', e.message); } } return K;
}
// Enregistre un changement fait à l'écran. Ce que l'autre appareil a apporté entre-temps est gardé ; appareil plein : rien ne change et la personne le sait.
function garder(K, agir) {
  const avant = structuredClone(K), etatAvant = etat.avatar;
  try { agir(); Object.assign(K, unirCarnets(etat.avatar?.[K.de], K)); etat.avatar = { ...etat.avatar, [K.de]: K }; sauver(); return true; }
  catch (e) { Object.assign(K, avant); etat.avatar = etatAvant; console.warn(e); message('Pas enregistré : ' + e.message, true); return false; }
}
// Ce que l'avatar gagne quand une séance vient d'être notée. « avant » : releve() pris juste avant.
export const releve = () => { try { const K = carnetAJour(); return K && { c: { ...K.c }, cartes: etatAvatar(K).aOuvrir.length }; } catch (e) { console.warn(e); return null; } };
export function gainTexte(id, avant) {
  const la = releve(); if (!la || !avant) return ''; const g = (la.c[id]?.[0] || 0) - (avant.c[id]?.[0] || 0), n = la.cartes - avant.cartes;
  return [g > 0 && `+${g} d’énergie pour ton avatar`, n > 0 && (n > 1 ? `${n} cartes gagnées` : 'une carte gagnée')].filter(Boolean).join(' et ');
}
// Pastille du menu : une carte attend, ou un niveau n'a pas encore été fêté.
export function nouveauteAvatar() { try { const K = carnetAJour(); return !!K && (Object.values(K.o).includes('') || (K.vu > 0 && etatAvatar(K).n > K.vu)); } catch (e) { console.warn(e); return false; } }

const COLONNES = 8, image = (x, etat = null) => { const n = COLLECTION.indexOf(x), i = h('span', { class: 'objet-image' + (etat === null ? '' : ` use${etat}`), 'aria-hidden': 'true' }); i.style.backgroundPosition = `${((n % COLONNES) / (COLONNES - 1)) * 100}% ${(Math.floor(n / COLONNES) / (Math.ceil(COLLECTION.length / COLONNES) - 1)) * 100}%`; return i; };
const tenueDe = (K) => Object.fromEntries(GENRES.map((p) => [p, K.t[p] === '' ? '' : (K.t[p] && possede(K, K.t[p]) ? K.t[p] : depart(p)?.id || '')]));
const surchauffe = (K) => { const l = Object.keys(K.w).sort(), d = l.at(-1); return !!d && K.w[d][0] < 0 && d >= plusJours(lundiDe(aujourdhui()), -7); };
const apparence = (K, A, plus = {}) => { const tenue = { ...tenueDe(K), ...plus }; return { femme: K.t.femme === true, tenue, forme: A.forme.i, jambes: A.jambes, haut: A.haut, chaud: surchauffe(K), couleur: objet(tenue.yeux)?.couleur || '#39e6ff', dores: Object.values(tenue).filter((id) => id && etoiles(K, id) >= 3), etats: Object.fromEntries(Object.entries(tenue).map(([p, id]) => [p, etatDe(K, id)]).filter(([, e]) => e !== null)) }; };
// Pour les exercices : l'apparence de l'avatar si la personne l'a demandé sur cet appareil, sinon rien (le mannequin).
export function apparenceExos() { try { const K = tenueExos.lire() && etat.avatar?.[monEspace().athlete?.id]; return K ? apparence(K, etatAvatar(K)) : null; } catch (e) { console.warn(e); return null; } }
const teinte = (e, R) => { e.style.setProperty('--r', R.css); return e; };
// État d'un équipement : cinq crans, et l'image salie d'autant.
const crans = (e, dit = false) => (e === null ? '' : h('span', { class: `crans e${e}`, 'aria-label': `État : ${ETATS[e]}` }, ETATS.map((_, i) => h('i', { class: i <= e ? 'plein' : '' })), dit && h('span', {}, ETATS[e])));
const etoilesDe = (n) => n > 0 && h('span', { class: 'etoiles', 'aria-label': `${n} étoile${n > 1 ? 's' : ''}` }, '★'.repeat(n));

// ---------- Cartes à retourner ----------
function ouvrirCartes(K, fini) {
  const file = ordreCartes(etatAvatar(K).aOuvrir), total = file.length, zone = h('div', { class: 'tirage' }), d = h('dialog', { class: 'cartes-avatar', 'aria-label': 'Tes cartes' }, zone); let porte = false;
  const finir = () => { if (!d.isConnected) return; d.remove(); fini(porte); }; d.addEventListener('close', finir);
  function suivante() {
    const cle = file.shift(); if (!cle) return d.close(); const R = RARETES[rareteDe(cle)], x = tirer(K, cle), face = h('div', { class: 'face avant' }), actions = h('div', { class: 'actions' }), aide = h('p', { class: 'aide' }, 'Touche la carte');
    const carte = h('button', { class: `carte-avatar ${rareteDe(cle)}`, 'aria-label': `Carte ${R.nom}, à retourner` }, h('span', { class: 'dedans' }, h('div', { class: 'face dos' }, h('img', { src: 'icones/casque-192.png', alt: '' }), h('b', {}, R.nom)), face)); teinte(carte, R);
    carte.onclick = () => {
      if (carte.classList.contains('tournee')) return; let r = null; if (!garder(K, () => { r = ouvrir(K, cle) || { objet: x, deja: true, etoiles: etoiles(K, x.id), pourquoi: pourquoi(cle) }; })) return;
      const e = etatDe(K, r.objet.id); face.append(image(r.objet, e), h('small', { class: 'rarete' }, R.nom), h('b', {}, r.objet.nom), crans(e, true), r.deja ? h('small', {}, `Déjà à toi : une étoile de plus${e === null ? '' : ', et un meilleur état'} `, etoilesDe(r.etoiles)) : h('small', {}, PLACES[r.objet.place]), h('em', {}, r.pourquoi));
      carte.classList.add('tournee'); carte.setAttribute('aria-label', `${r.objet.nom}, ${R.nom}. ${r.pourquoi}`); aide.textContent = '';
      actions.append(h('button', { onclick: () => { if (!garder(K, () => { K.t[r.objet.place] = r.objet.id; K.tl = new Date().toISOString(); })) return; porte = true; place = r.objet.place; suivante(); } }, 'Porter'), h('button', { class: 'principal', onclick: suivante }, file.length ? 'Carte suivante' : 'Terminer'));
    };
    zone.replaceChildren(h('small', { class: 'compte' }, total > 1 ? `Carte ${total - file.length} sur ${total}` : 'Une carte pour toi'), carte, aide, actions, file.length > 1 && h('button', { class: 'discret', onclick: () => { let n = 0; if (!garder(K, () => { for (const c of [cle, ...file]) if (ouvrir(K, c)) n++; })) return; file.length = 0; d.close(); message(`${n} cartes ouvertes : tout est dans le vestiaire.`); } }, 'Tout ouvrir'));
  }
  document.body.append(d); d.showModal(); suivante();
}

// ---------- Vestiaire ----------
function fiche(K, x, porter, refaire) {
  const R = RARETES[x.rarete], a = possede(K, x.id), e = etatDe(K, x.id), dispo = reparations(K), l = gravures(K, x.id); const f = fenetre(a ? x.nom : `Objet ${R.nom.toLowerCase()}`, teinte(h('div', { class: `fiche-objet ${a ? '' : 'cache'}` }, image(x, e), h('small', { class: 'rarete' }, R.nom, ' ', etoilesDe(a ? etoiles(K, x.id) : 0)), crans(e, true),
    a ? (l.length ? h('ul', {}, [...new Set(l)].map((t) => h('li', {}, t))) : h('p', { class: 'aide' }, 'À toi depuis le début.')) : h('p', {}, { commun: 'Une carte commune tombe toutes les 4 séances bien faites (8 sur 10 ou plus), et quand toutes les quêtes d’une semaine sont réussies.', rare: 'Une carte rare récompense 2 semaines notées 8 ou plus, ou 10 % de charge gagnés sur un exercice.', epique: 'Une carte épique récompense 4 semaines solides d’affilée, ou un nouveau record.', legendaire: 'Une carte légendaire récompense un record battu après une vraie préparation (au moins 4 semaines notées sur les 8 d’avant, 7 sur 10 de moyenne), ou 50 % de charge gagnés sur un exercice.', unique: 'La carte unique arrive le jour où tu atteins ton objectif, ou après 26 semaines solides d’affilée.' }[x.rarete]),
    e !== null && e < 4 && h('p', { class: 'aide' }, dispo ? `Tu as ${dispo} réparation${dispo > 1 ? 's' : ''}. Une réparation fait gagner un cran.` : 'Une semaine notée 8 ou plus donne une réparation. Recevoir le même objet le répare aussi.'),
    a && h('div', { class: 'actions' }, e !== null && e < 4 && dispo > 0 && h('button', { onclick: () => { let ok = false; if (!garder(K, () => { ok = reparer(K, x.id); }) || !ok) return; f.fermer(); message(`${x.nom} : ${ETATS[etatDe(K, x.id)].toLowerCase()}.`); refaire(); fiche(K, x, porter, refaire); } }, 'Réparer'), h('button', { class: 'principal', onclick: () => { f.fermer(); porter(x.id); } }, 'Porter'))), R));
}
// Choix du personnage : proposé avec les quêtes tant qu'il n'est pas fait, et toujours en haut du vestiaire.
const personnage = (K, choisir) => h('div', { class: 'personnage', role: 'group', 'aria-label': 'Ton personnage' }, h('span', {}, 'Ton personnage'), [[false, 'Homme'], [true, 'Femme']].map(([f, nom]) => { const oui = (K.t.femme === true) === f; return h('button', { class: 'pilule' + (oui ? ' actif' : ''), 'aria-pressed': String(oui), onclick: () => choisir(f) }, nom); }));
const dansExos = () => { const b = h('button', { class: 'dans-exos', role: 'switch', onclick: () => { const oui = !tenueExos.lire(); try { tenueExos.ecrire(oui ? 1 : null); } catch { return message('La mémoire du navigateur est pleine.', true); } dire(); message(oui ? 'Ton avatar fait maintenant les démonstrations des exercices.' : 'Le mannequin reprend les démonstrations.'); } }, h('span', {}, h('b', {}, 'Mon avatar dans les exercices'), h('small', {}, 'Il fait les démonstrations 3D à la place du mannequin')), h('i', { 'aria-hidden': 'true' })), dire = () => b.setAttribute('aria-checked', String(!!tenueExos.lire())); dire(); return b; };
// ---------- Animations ----------
const imageGeste = (g) => { const n = GESTES.indexOf(g), i = h('span', { class: 'objet-image geste', 'aria-hidden': 'true' }); i.style.backgroundPosition = `${(n % 4) / 3 * 100}% ${Math.floor(n / 4) / (Math.ceil(GESTES.length / 4) - 1) * 100}%`; return i; };
function ecranGestes(K, basculer) {
  const su = gestesAppris(K), l = gestesChoisis(K);
  return [h('p', { class: 'aide' }, 'Coche celles que ton avatar joue tout seul sur l’accueil. Touche-le pour lancer la suivante.'),
    h('div', { class: 'objets' }, GESTES.map((g) => { const la = su.includes(g), oui = l.includes(g.id); return teinte(h('button', { class: `objet ${la ? '' : 'cache'} ${oui ? 'porte' : ''}`, 'aria-pressed': la ? String(oui) : null, 'aria-label': la ? `${g.nom}, ${RARETES[g.rarete].nom}${oui ? ', choisie' : ''}` : `${g.nom}, ${RARETES[g.rarete].nom}, à apprendre au niveau ${g.niveau}`, onclick: () => (la ? basculer(g.id, !oui) : message(`Tu l’apprends au niveau ${g.niveau}.`)) }, imageGeste(g), h('b', {}, g.nom), h('small', {}, la ? RARETES[g.rarete].nom : `Niveau ${g.niveau}`)), RARETES[g.rarete]); }))];
}
function vestiaire(K, porter, choisir) {
  const t = tenueDe(K), l = COLLECTION.filter((x) => x.place === place), ordre = [...l.filter((x) => possede(K, x.id)), ...l.filter((x) => !possede(K, x.id))];
  const dispo = reparations(K);
  return [personnage(K, choisir), dansExos(), dispo > 0 && COLLECTION.some((x) => { const e = etatDe(K, x.id); return e !== null && e < 4; }) && h('p', { class: 'a-reparer' }, `${dispo} réparation${dispo > 1 ? 's' : ''} à utiliser : touche un objet que tu portes.`), h('div', { class: 'places', role: 'group', 'aria-label': 'Partie du corps' }, GENRES.map((p) => h('button', { class: 'pilule' + (p === place ? ' actif' : ''), 'aria-pressed': String(p === place), onclick: () => { place = p; porter(null); } }, PLACES[p]))),
    h('div', { class: 'objets' }, !depart(place) && h('button', { class: 'objet' + (t[place] ? '' : ' porte'), onclick: () => porter('') }, h('span', { class: 'objet-image rien' }), h('b', {}, place === 'aura' ? 'Aura de ta forme' : 'Rien')),
      ordre.map((x) => { const a = possede(K, x.id), porte = t[place] === x.id, b = h('button', { class: `objet ${a ? '' : 'cache'} ${porte ? 'porte' : ''}`, 'aria-label': a ? `${x.nom}, ${RARETES[x.rarete].nom}${porte ? ', porté' : ''}` : `Objet ${RARETES[x.rarete].nom}, pas encore gagné`, onclick: () => (a && !porte ? porter(x.id) : fiche(K, x, porter, () => porter(x.id))) }, image(x, a ? etatDe(K, x.id) : null), h('b', {}, a ? x.nom : '?'), a && crans(etatDe(K, x.id)), a && etoilesDe(etoiles(K, x.id))); return teinte(b, RARETES[x.rarete]); }))];
}
const regles = (A) => h('div', { class: 'regles' }, h('p', {}, 'Ton avatar grandit avec ', h('b', {}, 'tes progrès à toi'), ', pas avec ton chrono. Un débutant et un champion avancent à la même vitesse.'),
  h('ul', {}, h('li', {}, 'Chaque séance rapporte selon sa note, jusqu’à 100 d’énergie. Un test, 150.'), h('li', {}, 'Le bilan de la semaine tombe le lundi. À 8 ou plus : 200, et la série fait monter ce bonus jusqu’à moitié plus.'), h('li', {}, 'En faire nettement trop coûte de l’énergie : l’avatar surchauffe.'), h('li', {}, 'Un repos prévu ne casse pas ta série. S’arrêter parce qu’on a mal est récompensé.'), h('li', {}, 'Un niveau atteint reste acquis.'), h('li', {}, 'Un objet reçu en double gagne une étoile. À trois étoiles, une armure devient dorée.'), h('li', {}, 'Un équipement arrive dans un état tiré au sort, de dégradé à parfait. Une semaine à 8 ou plus donne une réparation.'), h('li', {}, 'De nouvelles animations s’apprennent en montant de niveau.')),
  h('h3', {}, 'Tes formes'), h('ol', { class: 'formes' }, FORMES.map((f) => h('li', { class: A.n >= f.n ? 'eue' : '' }, h('b', {}, f.nom), h('small', {}, `niveau ${f.n}`)))), h('p', { class: 'aide' }, 'La course muscle ses jambes, la musculation le haut du corps. C’est un jeu : ce barème est un choix, pas une mesure de ton corps.'));

// ---------- Quêtes de la semaine ----------
const donnees = (K) => { const E = monEspace(), a = E.direct && athlete(K.de); return { E: { seances: E.seances, allures: E.allures, tests: a?.tests || [], objectif: a?.objectif || '', courses: reliee() ? lues() : [], faite: (s) => !!(s.retour?.fait || K.f[s.id]?.[1]) }, memoire: souvenirs(K, new Map(E.seances.map((s) => [s.id, s]))).memoire }; };
function ecranQuetes(K) {
  const { E, memoire } = donnees(K), jour = aujourdhui(), lundi = lundiDe(jour), l = quetes(E, memoire, lundi, jour), attente = reliee() && new Date(etatLecture().vu || 0).toDateString() !== new Date().toDateString(), ETATS = { faite: 'Réussie', ratee: attente ? 'À confirmer : ta montre n’est pas encore relue' : 'Manquée cette semaine', encours: 'En cours' };
  if (!l.length) return h('p', { class: 'vide' }, 'Pas de quête cette semaine : rien n’est prévu au plan. Profite du repos.');
  const perdu = !attente && l.some((q) => q.etat === 'ratee'), une = l.length < 2;
  return h('div', { class: 'quetes' }, h('ul', {}, l.map((q) => h('li', { class: q.etat }, h('span', { class: 'coche', 'aria-hidden': 'true' }, q.etat === 'faite' ? '✓' : q.etat === 'ratee' ? '–' : ''), h('div', {}, h('b', {}, q.nom), h('small', {}, q.sur > 1 ? `${ETATS[q.etat]} · ${q.fait} sur ${q.sur}` : q.id === 'dose' && q.etat === 'encours' ? 'Se juge dimanche soir' : ETATS[q.etat]))))),
    h('p', { class: 'aide' }, une ? 'Une seule quête cette semaine : elle ne donne pas de carte.' : perdu ? 'Pas de carte cette semaine, mais chaque séance compte toujours. Ne rattrape rien : de nouvelles quêtes arrivent lundi.' : 'Si tu les réussis toutes : une carte lundi. Elles viennent de ton plan, rien à faire en plus.'));
}

// ---------- « Toi il y a 3 mois » ----------
const chrono = (s) => [...(s >= 3600 ? [Math.floor(s / 3600), String(Math.floor((s % 3600) / 60)).padStart(2, '0')] : [Math.floor(s / 60)]), String(s % 60).padStart(2, '0')].join(':'), virgule = (x, n) => x.toFixed(n).replace('.', ',');
const jourCourt = (d) => jourTexte(d).replace(/^\S+ /, '');
const MANCHES = { vma: ['VMA', (x) => `${virgule(x, 1)} km/h`, (x) => `D’après tes tests du ${jourCourt(x.le[0])} et du ${jourCourt(x.le[1])}.`], aisance: ['Aisance en footing', (x) => `${virgule(x, 2)} m par battement`, 'Distance parcourue à chaque battement de cœur. La chaleur et le relief la font bouger.'], force: ['Force', (x) => (x === 1 ? 'Départ' : `${x > 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)} %`), 'Moyenne des exercices faits aux deux périodes : charge, ou répétitions sans charge.'], regularite: ['Régularité', (x) => `${Math.round(x * 100)} % des séances`, 'Part des séances prévues que tu as faites.'] };
function ecranDuel(K) {
  const D = double(donnees(K).E, aujourdhui()); if (!D.manches.length) return h('div', { class: 'duel' }, h('p', { class: 'vide' }, 'Ton adversaire, c’est toi il y a 3 mois. Il arrive dès que l’appli connaît assez de tes séances de cette époque.'));
  const verdict = D.gagnees > D.perdues ? 'Tu bats ton double' : D.gagnees < D.perdues ? 'Ton double est devant' : 'Égalité avec ton double', c = D.course, couloir = (nom, s, moi) => { const e = h('div', { class: 'couloir' + (moi ? ' moi' : '') }, h('small', {}, `${nom} · ${chrono(s)}`), h('div', { class: 'piste' }, h('i'))); e.style.setProperty('--arrivee', `${(Math.min(c.avant, c.apres) / s) * 100}%`); return e; };
  return h('div', { class: 'duel' }, h('h3', {}, verdict), h('p', { class: 'aide' }, 'Tes 4 dernières semaines face aux 4 d’il y a 3 mois.'),
    c && h('div', { class: 'course-duel' }, h('b', {}, `${virgule(c.m / 1000, c.m % 1000 ? 1 : 0)} km, temps estimés`), couloir('Toi', c.apres, true), couloir('Toi il y a 3 mois', c.avant, false), h('small', {}, c.avant === c.apres ? 'Vous arrivez ensemble.' : `Tu arrives ${Math.abs(c.avant - c.apres)} s ${c.avant > c.apres ? 'avant' : 'après'} lui.`)),
    h('ul', {}, D.manches.map((x) => { const [nom, dit, aide] = MANCHES[x.id], e = x.gain > 0.005 ? 'gagne' : x.gain < -0.005 ? 'perdu' : 'egal'; return h('li', { class: e }, h('div', {}, h('b', {}, nom), h('span', { class: 'issue' }, { gagne: 'Gagné', perdu: 'Pour lui', egal: 'Égalité' }[e])), h('div', { class: 'scores' }, h('span', {}, h('small', {}, 'Avant'), dit(x.avant)), h('span', {}, h('small', {}, 'Aujourd’hui'), dit(x.apres))), h('small', {}, typeof aide === 'function' ? aide(x) : aide)); })),
    D.gagnees < D.perdues && h('p', { class: 'aide' }, 'Ce n’est pas grave : après une coupure, une blessure ou une période chargée, c’est normal. Suis ton plan, sans en rajouter.'));
}

// ---------- Image à partager : le personnage, son niveau, sa forme. Ni nom, ni chrono. ----------
async function partagerImage(A) {
  const image = vue?.photo(1080, 1350); if (!image) return message('L’avatar n’est pas encore affiché.', true); const c = image.getContext('2d'), police = getComputedStyle(document.body).fontFamily;
  const ombre = c.createLinearGradient(0, 1000, 0, 1350); ombre.addColorStop(0, '#0000'); ombre.addColorStop(1, '#000c'); c.fillStyle = ombre; c.fillRect(0, 1000, 1080, 350); c.fillStyle = '#fff'; c.shadowColor = '#000a'; c.shadowBlur = 18;
  c.font = `700 92px ${police}`; c.fillText(`Niveau ${A.n}`, 64, 1236); c.font = `600 42px ${police}`; c.fillText([`Forme ${A.forme.nom}`, A.serie > 1 && `${A.serie} semaines d’affilée`].filter(Boolean).join(' · '), 66, 1298); c.font = `600 34px ${police}`; c.fillStyle = '#ffffffb0'; c.fillText('Coach sport', 64, 84);
  const blob = await new Promise((r) => image.toBlob(r, 'image/jpeg', 0.9)); if (!blob) return message('L’image n’a pas pu être créée.', true);
  const fichier = new File([blob], `avatar-niveau-${A.n}.jpg`, { type: blob.type }), adresse = URL.createObjectURL(blob), garder = () => h('a', { href: adresse, download: fichier.name }).click(), envoyable = navigator.canShare?.({ files: [fichier] });
  fenetre('Ton avatar', [h('img', { class: 'photo-avatar', src: adresse, alt: `Avatar de niveau ${A.n}, forme ${A.forme.nom}` }), h('div', { class: 'actions' }, h('button', { class: envoyable ? '' : 'principal', onclick: garder }, 'Enregistrer'), envoyable && h('button', { class: 'principal', onclick: () => navigator.share({ files: [fichier] }).catch((e) => { if (e.name !== 'AbortError') message('Partage impossible : enregistre l’image.', true); }) }, 'Partager'))]);
}

// L'avatar est la page d'accueil : la séance du jour reste à portée de main.
function duJour(K) {
  const E = monEspace(), jour = aujourdhui(), faite = (s) => !!(s.retour?.fait || K.f[s.id]?.[1]), l = E.seances.filter((s) => s.date === jour).sort((a, b) => (a.heure || '').localeCompare(b.heure || '')), s = l.find((x) => !faite(x)) || l[0]; if (!s) return h('a', { class: 'du-jour', href: '#/moi/jour' }, h('span', {}, h('small', {}, 'Aujourd’hui'), h('b', {}, 'Repos')), icone('droite'));
  return h('a', { class: 'du-jour', href: '#/moi/seance/' + s.id }, h('span', {}, h('small', {}, faite(s) ? 'Aujourd’hui · faite' : l.length > 1 ? `Aujourd’hui · ${l.length} séances` : 'Aujourd’hui'), h('b', {}, s.sport === 'course' ? nomSeance(s, E.allures) : s.titre || 'Musculation')), icone('droite'));
}
// ---------- Écran ----------
export function ecranAvatar() {
  const K = carnetAJour(); if (!K) return h('p', { class: 'vide' }, 'Ton avatar apparaît avec ton premier plan.');
  const scene = h('div', { class: 'scene avatar' }, h('div', { class: 'attente' }, 'Chargement…')), haut = h('div', { class: 'niveau' }), bas = h('div', { class: 'bas-avatar' }), corps = h('div', { class: 'panneau' }), souci = (e) => { console.warn(e); message(navigator.onLine === false ? 'Cet objet n’est pas encore sur ton appareil : il s’affichera avec internet.' : 'Cet objet n’a pas pu s’afficher.', true); };
  const porter = (id) => { if (id !== null) { if (!garder(K, () => { K.t[place] = id; K.tl = new Date().toISOString(); })) return; vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); if (id && place !== 'decor') vue?.regarder(place !== 'dos'); } dessiner(); };
  const choisir = (f) => { const premier = K.t.femme === undefined; if (!garder(K, () => { K.t.femme = f; K.tf = new Date().toISOString(); })) return; vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); vue?.regarder(true); if (premier) message('C’est noté. Tu peux changer en haut du vestiaire.'); dessiner(); };
  const bouge = () => !matchMedia('(prefers-reduced-motion: reduce)').matches, jouerTout = () => vue?.avatar.repertoire(bouge() ? gestesChoisis(K) : []);
  const basculer = (id, oui) => { const l = gestesChoisis(K); if (!garder(K, () => { K.t.gestes = GESTES.map((g) => g.id).filter((x) => (x === id ? oui : l.includes(x))); K.tg = new Date().toISOString(); })) return; jouerTout(); if (oui) vue?.jouer(id); dessiner(); };
  function dessiner() {
    const A = etatAvatar(K), n = A.aOuvrir.length, eus = COLLECTION.filter((x) => possede(K, x.id)).length; scene.style.setProperty('--part', `${Math.max(2, (A.dans / A.pour) * 100)}%`);
    haut.replaceChildren(h('div', {}, h('b', {}, `Niveau ${A.n}`), h('span', {}, A.forme.nom)), h('div', { class: 'jauge', role: 'progressbar', 'aria-label': 'Énergie vers le niveau suivant', 'aria-valuemin': 0, 'aria-valuemax': A.pour, 'aria-valuenow': A.dans }, h('i')), h('small', {}, surchauffe(K) ? 'En surchauffe : tu en as fait trop, récupère.' : `${A.manque} d’énergie avant le niveau ${A.n + 1}${A.suivante && A.suivante.n === A.n + 1 ? ` et la forme ${A.suivante.nom}` : ''}`));
    bas.replaceChildren(...[A.serie > 1 && h('span', { class: 'serie' }, `${A.serie} semaines d’affilée`), n > 0 && h('button', { class: 'principal ouvrir', onclick: () => ouvrirCartes(K, (p) => { if (p) vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); if (p) vue?.jouer('fier'); dessiner(); rafraichirPastille(); }) }, n > 1 ? `${n} cartes à retourner` : '1 carte à retourner')].filter(Boolean));
    corps.replaceChildren(h('div', { class: 'onglets-avatar', role: 'group' }, [['quetes', 'Quêtes'], ['gestes', 'Animations'], ['vestiaire', `Vestiaire · ${eus}/${COLLECTION.length}`], ['duel', 'Duel'], ['regles', 'Règles']].map(([k, t]) => h('button', { class: 'pilule' + (k === onglet ? ' actif' : ''), 'aria-pressed': String(k === onglet), onclick: () => { onglet = k; dessiner(); } }, t))), ...(onglet === 'regles' ? [regles(A)] : onglet === 'quetes' ? [K.t.femme === undefined && personnage(K, choisir), ecranQuetes(K)] : onglet === 'duel' ? [ecranDuel(K)] : onglet === 'gestes' ? ecranGestes(K, basculer) : vestiaire(K, porter, choisir)).filter(Boolean));
  }
  const rafraichirPastille = () => document.querySelector('nav a[href$="/avatar"]')?.classList.toggle('neuf', nouveauteAvatar());
  scene.append(haut, h('button', { class: 'rond photo', 'aria-label': 'Partager une image de ton avatar', onclick: () => partagerImage(etatAvatar(K)).catch((e) => { console.warn(e); message('L’image n’a pas pu être créée.', true); }) }, icone('photo')), bas); dessiner();
  (async () => {
    quitterAvatar(); const A = etatAvatar(K), vu = K.vu || A.n, monte = A.n > vu, avant = monte && forme(vu).i !== A.forme.i ? { ...apparence(K, A), forme: forme(vu).i } : apparence(K, A);
    if (K.vu !== A.n) { garder(K, () => { K.vu = A.n; }); rafraichirPastille(); }   // vu, même si la 3D manque sur ce téléphone
    const { montrerAvatar } = await import('./vue3d.js'); if (!scene.isConnected) return; const v = await montrerAvatar(scene, avant); if (!v) return; if (!scene.isConnected) return v.fermer(); vue = v; jouerTout(); scene.querySelector('.attente')?.remove(); if (v.manque) souci(v.manque);
    { const voulue = { ...apparence(K, etatAvatar(K)), forme: avant.forme }; if (canon(voulue) !== canon(avant)) v.habiller(voulue).catch(souci); }   // tenue ou personnage changés pendant le chargement
    if (monte) { scene.append(h('div', { class: 'fete' }, h('b', {}, `Niveau ${A.n}`), avant.forme !== A.forme.i && h('span', {}, `Forme ${A.forme.nom}`))); v.jouer('transformer'); if (avant.forme !== A.forme.i) setTimeout(() => { if (vue === v) v.habiller(apparence(K, A)).catch(souci); }, 2100); setTimeout(() => scene.querySelector('.fete')?.remove(), 5200); }
  })().catch((e) => { console.warn(e); const a = scene.querySelector('.attente'); if (a) a.textContent = navigator.onLine === false ? 'La 3D s’affichera avec internet.' : 'La 3D n’a pas pu s’afficher.'; });
  // Toucher l'avatar, sans le faire tourner : il joue l'animation suivante.
  let touche = null; scene.addEventListener('pointerdown', (e) => { touche = e.target.tagName === 'CANVAS' ? [e.clientX, e.clientY] : null; }); scene.addEventListener('pointerup', (e) => { if (touche && Math.hypot(e.clientX - touche[0], e.clientY - touche[1]) < 8) vue?.avatar.suivant(); touche = null; });
  return h('div', { class: 'ecran-avatar' }, scene, h('div', {}, duJour(K), corps));
}
