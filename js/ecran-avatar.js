// Écran de l'avatar. L'accueil : lui seul, en plein écran, et un bouton. La configuration : équipement, animations, quêtes.
import { confirmee, etatAvatar, etatDe, etoiles, forme, gestesAppris, gestesChoisis, FORMES, gravures, ordreCartes, ouvrir, possede, pourquoi, rareteDe, reparations, reparer, souvenirs, tenirCarnet, tirer } from './avatar.js';
import { unirCarnets, verifierCarnet } from './carnet.js';
import { COLLECTION, depart, ETATS, GESTES, objet, PLACES, RARETES } from './collection.js';
import { fenetre, message } from './commun.js';
import { etatLecture, lues, reliee } from './courses.js';
import { double } from './double.js';
import { quetes, toutes } from './quetes.js';
import { icone } from './icones.js';
import { athlete, etat, monEspace, sauver, tenueExos } from './stockage.js';
import { aujourdhui, h, jourTexte, lundiDe, plusJours } from './outils.js';

const canon = (x) => JSON.stringify(x), GENRES = ['tete', 'yeux', 'torse', 'epaules', 'bras', 'pieds', 'dos', 'corps', 'aura', 'decor'];
// Où la caméra se place pour chaque partie : hauteur, distance (1 : corps entier), de face ou de dos.
const CADRES = { tete: [1.60, 0.46], yeux: [1.62, 0.40], torse: [1.24, 0.60], epaules: [1.38, 0.55], bras: [1.05, 0.68], pieds: [0.28, 0.58], dos: [1.22, 0.66, false] };
// Trois niveaux sur la même adresse : l'accueil, la configuration, une partie du corps. Le bouton retour du téléphone remonte d'un niveau.
let vue = null, onglet = 'tenue', revenir = null; const deplies = new Set();
const lieu = () => history.state?.avatar || '';
let ecoute = false;
function ecouter() {
  if (ecoute) return; ecoute = true; addEventListener('popstate', () => revenir?.());
  // Menu « Avatar » touché depuis la configuration : retour à l'accueil, même si l'adresse ne change pas.
  addEventListener('click', (e) => { if (revenir && lieu() && e.target.closest?.('nav a[href$="/avatar"]')) { e.preventDefault(); history.pushState(null, ''); revenir(); } });
}
export const quitterAvatar = () => { vue?.fermer(); vue = null; revenir = null; };

// Remet le carnet à jour avec ce qui est connu aujourd'hui. Courses pas encore relues ce jour : on n'y touche pas, l'autre appareil en sait peut-être plus.
export function carnetAJour() {
  const E = monEspace(), qui = E.athlete?.id; if (!qui) return null; const a = E.direct && athlete(qui), jour = aujourdhui(), relie = reliee(), frais = relie && etatLecture().vu && new Date(etatLecture().vu).toDateString() === new Date().toDateString();
  const K = tenirCarnet({ id: qui, seances: E.seances, allures: E.allures, tests: a?.tests || [], objectif: a?.objectif || '', reliee: relie, courses: frais ? lues() : null, lu: frais ? etatLecture().vu : '', relues: etatLecture().du, depuis: plusJours(lundiDe(jour), -7 * 25), relu: plusJours(jour, -20) }, etat.avatar?.[qui], jour);
  // Filet : un changement que la mise en commun avec l'autre appareil annulerait aussitôt n'est pas enregistré, sinon les deux tourneraient en rond.
  const la = etat.avatar?.[qui], garde = verifierCarnet(K);
  if (canon(garde) !== canon(la) && (!la || canon(verifierCarnet(unirCarnets(la, garde))) !== canon(verifierCarnet(unirCarnets(la, la))))) { const vieux = etat.avatar; etat.avatar = { ...etat.avatar, [qui]: garde }; try { sauver(); } catch (e) { etat.avatar = vieux; console.warn('Avatar non enregistré', e.message); } } return K;
}
// Enregistre un changement fait à l'écran. Ce que l'autre appareil a apporté entre-temps est gardé ; appareil plein : rien ne change et la personne le sait.
// Moment d'un choix : toujours après le précédent, même si l'horloge de l'appareil a reculé.
const instant = (K, c) => new Date(Math.max(Date.now(), ...[K, etat.avatar?.[K.de]].map((x) => (Date.parse(x?.[c]) || 0) + 1))).toISOString();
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
      actions.append(h('button', { onclick: () => { if (!garder(K, () => { K.t[r.objet.place] = r.objet.id; K.tl = instant(K, 'tl'); })) return; porte = true; suivante(); } }, 'Porter'), h('button', { class: 'principal', onclick: suivante }, file.length ? 'Carte suivante' : 'Terminer'));
    };
    zone.replaceChildren(h('small', { class: 'compte' }, total > 1 ? `Carte ${total - file.length} sur ${total}` : 'Une carte pour toi'), carte, aide, actions, file.length > 1 && h('button', { class: 'discret', onclick: () => { let n = 0; if (!garder(K, () => { for (const c of [cle, ...file]) if (ouvrir(K, c)) n++; })) return; file.length = 0; d.close(); message(`${n} cartes ouvertes : tout est dans ton équipement.`); } }, 'Tout ouvrir'));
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
const personnage = (K, choisir) => h('div', { class: 'personnage', role: 'group', 'aria-label': 'Ton personnage' }, [[false, 'Homme'], [true, 'Femme']].map(([f, nom]) => { const oui = (K.t.femme === true) === f; return h('button', { class: oui ? 'porte' : '', 'aria-pressed': String(oui), onclick: () => choisir(f) }, nom); }));
const dansExos = () => { const b = h('button', { class: 'dans-exos', role: 'switch', onclick: () => { const oui = !tenueExos.lire(); try { tenueExos.ecrire(oui ? 1 : null); } catch { return message('La mémoire du navigateur est pleine.', true); } dire(); message(oui ? 'Ton avatar fait maintenant les démonstrations des exercices.' : 'Le mannequin reprend les démonstrations.'); } }, h('span', {}, h('b', {}, 'Mon avatar dans les exercices'), h('small', {}, 'Il fait les démonstrations 3D à la place du mannequin')), h('i', { 'aria-hidden': 'true' })), dire = () => b.setAttribute('aria-checked', String(!!tenueExos.lire())); dire(); return b; };
// ---------- Animations ----------
const imageGeste = (g) => { const n = GESTES.indexOf(g), i = h('span', { class: 'objet-image geste', 'aria-hidden': 'true' }); i.style.backgroundPosition = `${(n % 4) / 3 * 100}% ${Math.floor(n / 4) / (Math.ceil(GESTES.length / 4) - 1) * 100}%`; return i; };
function ecranGestes(K, basculer) {
  const su = gestesAppris(K), l = gestesChoisis(K);
  return [h('p', { class: 'aide' }, 'Touche celles que ton avatar joue de temps en temps sur l’accueil. Entre deux, il attend.'),
    h('div', { class: 'objets' }, GESTES.map((g) => { const la = su.includes(g), oui = l.includes(g.id); return teinte(h('button', { class: `objet ${la ? '' : 'cache'} ${oui ? 'porte' : ''}`, 'aria-pressed': la ? String(oui) : null, 'aria-label': la ? `${g.nom}, ${RARETES[g.rarete].nom}${oui ? ', choisie' : ''}` : `${g.nom}, ${RARETES[g.rarete].nom}, à apprendre au niveau ${g.niveau}`, onclick: () => (la ? basculer(g.id, !oui) : message(`Tu l’apprends au niveau ${g.niveau}.`)) }, imageGeste(g), h('b', {}, g.nom), h('small', {}, la ? RARETES[g.rarete].nom : `Niveau ${g.niveau}`)), RARETES[g.rarete]); }))];
}
// Équipement : une tuile par partie du corps, avec ce qui est porté. Toucher une tuile ouvre ses objets.
function equipement(K, aller) {
  const t = tenueDe(K), dispo = reparations(K), tuile = (p, img, nom, ...plus) => h('button', { class: 'tuile', onclick: () => aller(p) }, img, h('small', {}, nom), ...plus);
  return [dispo > 0 && Object.values(t).some((id) => { const e = id && etatDe(K, id); return typeof e === 'number' && e < 4; }) && h('p', { class: 'a-reparer' }, `${dispo} réparation${dispo > 1 ? 's' : ''} à utiliser sur ce que tu portes.`),
    h('div', { class: 'tuiles' }, tuile('perso', h('span', { class: 'objet-image rien silhouette', 'aria-hidden': 'true' }, icone('athletes')), 'Personnage', h('b', {}, K.t.femme === undefined ? 'À choisir' : K.t.femme ? 'Femme' : 'Homme')),
      GENRES.map((p) => { const x = objet(t[p]); return tuile(p, x ? image(x, etatDe(K, x.id)) : h('span', { class: 'objet-image rien silhouette' }, COLLECTION.some((o) => o.place === p && possede(K, o.id)) && icone('plus')), PLACES[p], h('b', {}, x ? x.nom : p === 'aura' ? 'De ta forme' : 'Rien'), x && crans(etatDe(K, x.id))); })), h('p', { class: 'aide' }, `Ta collection : ${COLLECTION.filter((x) => possede(K, x.id)).length} objets sur ${COLLECTION.length}.`)];
}
// Une partie du corps : ce qui est porté, puis tous ses objets.
function partie(K, p, porter, choisir) {
  if (p === 'perso') return [personnage(K, choisir), h('p', { class: 'aide' }, 'Tout ton équipement s’adapte. Tu peux changer quand tu veux.'), dansExos()];
  const t = tenueDe(K), l = COLLECTION.filter((x) => x.place === p), ordre = [...l.filter((x) => possede(K, x.id)), ...l.filter((x) => !possede(K, x.id))], x = objet(t[p]), e = x ? etatDe(K, x.id) : null, voir = (o) => fiche(K, o, porter, () => porter(o.id));
  return [x && teinte(h('div', { class: 'porte-ici' }, h('div', {}, h('small', {}, 'Tu portes'), h('b', {}, x.nom), h('span', {}, h('small', { class: 'rarete' }, RARETES[x.rarete].nom), ' ', etoilesDe(etoiles(K, x.id))), crans(e, true)), h('button', { class: e !== null && e < 4 && reparations(K) > 0 ? 'principal' : '', onclick: () => voir(x) }, e !== null && e < 4 && reparations(K) > 0 ? 'Réparer' : 'Détails')), RARETES[x.rarete]),
    h('div', { class: 'objets' }, !depart(p) && h('button', { class: 'objet' + (t[p] ? '' : ' porte'), 'aria-pressed': String(!t[p]), onclick: () => porter('') }, h('span', { class: 'objet-image rien' }), h('b', {}, p === 'aura' ? 'Aura de ta forme' : 'Rien')),
      ordre.map((o) => { const a = possede(K, o.id), oui = t[p] === o.id, b = h('button', { class: `objet ${a ? '' : 'cache'} ${oui ? 'porte' : ''}`, 'aria-pressed': a ? String(oui) : null, 'aria-label': a ? `${o.nom}, ${RARETES[o.rarete].nom}${oui ? ', porté' : ''}` : `Objet ${RARETES[o.rarete].nom}, pas encore gagné`, onclick: () => (a && !oui ? porter(o.id) : voir(o)) }, image(o, a ? etatDe(K, o.id) : null), h('b', {}, a ? o.nom : '?'), a ? crans(etatDe(K, o.id)) : h('small', {}, 'À gagner'), a && etoilesDe(etoiles(K, o.id))); return teinte(b, RARETES[o.rarete]); }))];
}
const regles = (A) => h('div', { class: 'regles' }, h('p', {}, 'Ton avatar grandit avec ', h('b', {}, 'tes progrès à toi'), ', pas avec ton chrono. Un débutant et un champion avancent à la même vitesse.'),
  h('ul', {}, h('li', {}, 'Seules les séances validées rapportent : par toi, ou par ta course retrouvée sur Intervals, si elle fait au moins la moitié du prévu.'), h('li', {}, 'Chaque séance rapporte selon sa note, jusqu’à 100 d’énergie. Un test, 150.'), h('li', {}, 'Le bilan de la semaine tombe le lundi. À 8 ou plus : 200, et la série fait monter ce bonus jusqu’à moitié plus.'), h('li', {}, 'En faire nettement trop coûte de l’énergie : l’avatar surchauffe.'), h('li', {}, 'Un repos prévu ne casse pas ta série. S’arrêter parce qu’on a mal est récompensé.'), h('li', {}, 'Un niveau atteint reste acquis.'), h('li', {}, 'Un objet reçu en double gagne une étoile. À trois étoiles, une armure devient dorée.'), h('li', {}, 'Un équipement arrive dans un état tiré au sort, de dégradé à parfait. Une semaine à 8 ou plus donne une réparation.'), h('li', {}, 'De nouvelles animations s’apprennent en montant de niveau.')),
  h('h3', {}, 'Tes formes'), h('ol', { class: 'formes' }, FORMES.map((f) => h('li', { class: A.n >= f.n ? 'eue' : '' }, h('b', {}, f.nom), h('small', {}, `niveau ${f.n}`)))), h('p', { class: 'aide' }, 'La course muscle ses jambes, la musculation le haut du corps. C’est un jeu : ce barème est un choix, pas une mesure de ton corps.'));

// ---------- Quêtes de la semaine ----------
const donnees = (K) => { const E = monEspace(), a = E.direct && athlete(K.de); return { E: { seances: E.seances, allures: E.allures, tests: a?.tests || [], objectif: a?.objectif || '', courses: reliee() ? lues() : [], faite: (s) => !!s.retour?.fait || confirmee(s, K.f[s.id]) }, memoire: souvenirs(K, new Map(E.seances.map((s) => [s.id, s]))).memoire }; };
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

// ---------- Écran ----------
const ONGLETS = [['tenue', 'Équipement'], ['gestes', 'Animations'], ['quetes', 'Quêtes']];
// Partie repliée : reste ouverte quand l'écran est redessiné, par une synchronisation par exemple.
const plie = (cle, titre, ...l) => h('details', { class: 'consigne', open: deplies.has(cle), ontoggle: (e) => { if (e.target.isConnected) deplies[e.target.open ? 'add' : 'delete'](cle); } }, h('summary', { onclick: (e) => deplies[e.currentTarget.parentNode.open ? 'delete' : 'add'](cle) }, titre), ...l);
export function ecranAvatar() {
  const K = carnetAJour(); if (!K) return h('p', { class: 'vide' }, 'Ton avatar apparaît avec ton premier plan.');
  const scene = h('div', { class: 'scene avatar' }, h('div', { class: 'attente' }, 'Chargement…')), haut = h('div', { class: 'haut-avatar' }), corps = h('div', { class: 'panneau' }), entrer = h('button', { class: 'personnaliser', onclick: () => aller('config') }), ecran = h('div', { class: 'ecran-avatar' }, scene, haut, corps, entrer), souci = (e) => { console.warn(e); message(navigator.onLine === false ? 'Cet objet n’est pas encore sur ton appareil : il s’affichera avec internet.' : 'Cet objet n’a pas pu s’afficher.', true); };
  const refaire = () => vue?.habiller(apparence(K, etatAvatar(K))).catch(souci), bouge = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Accueil : ce que le bouton et le menu cachent en bas, au milieu de l'écran. Le personnage se place au-dessus.
  const cache = () => { if (lieu()) return 0; const z = scene.getBoundingClientRect(), m = z.left + z.width / 2; return Math.max(0, ...[entrer, document.querySelector('nav')].map((e) => e?.getBoundingClientRect()).filter((r) => r?.width && r.left < m + 60 && r.right > m - 60 && r.top > z.top + z.height * 0.4).map((r) => z.bottom - r.top + 10)); };
  // Dans une partie du corps, la caméra s'approche et l'avatar ne fait que respirer : on voit ce qu'on choisit.
  const cadrer = () => { if (!vue) return; const [y, part, devant] = CADRES[lieu()] || (lieu() ? [1.09, 1.06] : [0.93, 1]); vue.degager?.(cache); vue.approcher(y, part, devant, !bouge()); vue.avatar.doux = !bouge(); vue.avatar.immobile = !!CADRES[lieu()]; vue.avatar.repertoire(bouge() && !CADRES[lieu()] ? gestesChoisis(K) : []); };
  function aller(ou) { history.pushState({ avatar: ou }, ''); montrer(true); }
  const montrer = (change) => { dessiner(); cadrer(); if (change) scrollTo(0, 0); };
  const porter = (id) => { const p = lieu(); if (!GENRES.includes(p) || !garder(K, () => { K.t[p] = id; K.tl = instant(K, 'tl'); })) return; refaire(); dessiner(); };
  const choisir = (f) => { if (!garder(K, () => { K.t.femme = f; K.tf = instant(K, 'tf'); })) return; refaire(); dessiner(); };
  const basculer = (id, oui) => { const l = gestesChoisis(K); if (!garder(K, () => { K.t.gestes = GESTES.map((g) => g.id).filter((x) => (x === id ? oui : l.includes(x))); K.tg = instant(K, 'tg'); })) return; cadrer(); if (oui) vue?.jouer(id); dessiner(); };
  const cartes = () => ouvrirCartes(K, (p) => { if (p) { refaire(); vue?.jouer('fier'); } dessiner(); rafraichirPastille(); });
  const niveau = (A) => { const e = h('div', { class: 'niveau' }, h('div', {}, h('b', {}, `Niveau ${A.n}`), h('span', {}, `Forme ${A.forme.nom}`)), h('div', { class: 'jauge', role: 'progressbar', 'aria-label': 'Énergie vers le niveau suivant', 'aria-valuemin': 0, 'aria-valuemax': A.pour, 'aria-valuenow': A.dans }, h('i')), h('small', {}, surchauffe(K) ? 'En surchauffe : tu en as fait trop, récupère.' : `${A.manque} d’énergie avant le niveau ${A.n + 1}${A.suivante && A.suivante.n === A.n + 1 ? ` et la forme ${A.suivante.nom}` : ''}`), A.serie > 1 && h('small', {}, `${A.serie} semaines d’affilée`)); e.style.setProperty('--part', `${Math.max(2, (A.dans / A.pour) * 100)}%`); return e; };
  function dessiner() {
    const A = etatAvatar(K), n = A.aOuvrir.length, ou = lieu(), p = ou === 'perso' || GENRES.includes(ou) ? ou : ''; ecran.classList.toggle('config', !!ou);
    entrer.replaceChildren(...['Personnaliser', n > 0 && h('span', { class: 'compteur', 'aria-label': n > 1 ? `${n} cartes à retourner` : '1 carte à retourner' }, String(n))].filter(Boolean)); if (!ou) return corps.replaceChildren();
    haut.replaceChildren(h('button', { class: 'rond', 'aria-label': 'Retour', onclick: () => history.back() }, icone('gauche')), h('div', {}, h('b', {}, p ? (p === 'perso' ? 'Personnage' : PLACES[p]) : 'Mon avatar'), !p && h('small', {}, `Niveau ${A.n} · ${A.forme.nom}`)), p ? h('span') : h('button', { class: 'rond', 'aria-label': 'Partager une image de ton avatar', onclick: () => partagerImage(etatAvatar(K)).catch((e) => { console.warn(e); message('L’image n’a pas pu être créée.', true); }) }, icone('photo')));
    corps.replaceChildren(...(p ? partie(K, p, porter, choisir) : [n > 0 && h('button', { class: 'principal geant ouvrir', onclick: cartes }, n > 1 ? `Retourner tes ${n} cartes` : 'Retourner ta carte'),
      h('div', { class: 'segments larges', role: 'group', 'aria-label': 'Configuration' }, ONGLETS.map(([k, t]) => h('button', { class: k === onglet ? 'actif' : '', 'aria-pressed': String(k === onglet), onclick: () => { onglet = k; dessiner(); } }, t))),
      ...(onglet === 'tenue' ? equipement(K, aller) : onglet === 'gestes' ? ecranGestes(K, basculer) : [niveau(A), h('h3', {}, 'Cette semaine'), ecranQuetes(K), plie('duel', 'Duel contre toi il y a 3 mois', ecranDuel(K)), plie('regles', 'Comment ça marche', regles(A))])]).filter(Boolean));
  }
  const rafraichirPastille = () => document.querySelector('nav a[href$="/avatar"]')?.classList.toggle('neuf', nouveauteAvatar());
  (async () => {
    vue?.fermer(); vue = null; const A = etatAvatar(K), vu = K.vu || A.n, monte = A.n > vu, avant = monte && forme(vu).i !== A.forme.i ? { ...apparence(K, A), forme: forme(vu).i } : apparence(K, A);
    if (K.vu !== A.n) { garder(K, () => { K.vu = A.n; }); rafraichirPastille(); }   // vu, même si la 3D manque sur ce téléphone
    const { montrerAvatar } = await import('./vue3d.js'); if (!scene.isConnected) return; const v = await montrerAvatar(scene, avant); if (!v) return; if (!scene.isConnected) return v.fermer(); vue = v; cadrer(); scene.querySelector('.attente')?.remove(); if (v.manque) souci(v.manque);
    { const voulue = { ...apparence(K, etatAvatar(K)), forme: avant.forme }; if (canon(voulue) !== canon(avant)) v.habiller(voulue).catch(souci); }   // tenue ou personnage changés pendant le chargement
    if (monte) { scene.append(h('div', { class: 'fete' }, h('b', {}, `Niveau ${A.n}`), avant.forme !== A.forme.i && h('span', {}, `Forme ${A.forme.nom}`))); v.jouer('transformer'); if (avant.forme !== A.forme.i) setTimeout(() => { if (vue === v) v.habiller(apparence(K, A)).catch(souci); }, 2100); setTimeout(() => scene.querySelector('.fete')?.remove(), 5200); }
  })().catch((e) => { console.warn(e); const a = scene.querySelector('.attente'); if (a) a.textContent = navigator.onLine === false ? 'La 3D s’affichera avec internet.' : 'La 3D n’a pas pu s’afficher.'; });
  // Toucher l'avatar, sans le faire tourner : il joue l'animation suivante.
  let touche = null; scene.addEventListener('pointerdown', (e) => { touche = e.target.tagName === 'CANVAS' ? [e.clientX, e.clientY] : null; }); scene.addEventListener('pointerup', (e) => { if (touche && Math.hypot(e.clientX - touche[0], e.clientY - touche[1]) < 8) vue?.avatar.suivant(); touche = null; });
  ecouter(); revenir = () => { if (ecran.isConnected) montrer(true); }; dessiner(); return ecran;
}
