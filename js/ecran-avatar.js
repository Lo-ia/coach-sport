// Écran de l'avatar : le personnage en grand, son niveau, les cartes à retourner et le vestiaire.
import { etatAvatar, etoiles, forme, FORMES, gravures, ordreCartes, ouvrir, possede, pourquoi, rareteDe, tenirCarnet, tirer } from './avatar.js';
import { unirCarnets } from './carnet.js';
import { COLLECTION, depart, objet, PLACES, RARETES } from './collection.js';
import { fenetre, message } from './commun.js';
import { etatLecture, lues, reliee } from './courses.js';
import { icone } from './icones.js';
import { athlete, etat, monEspace, sauver } from './stockage.js';
import { aujourdhui, h, lundiDe, plusJours } from './outils.js';

const canon = (x) => JSON.stringify(x), GENRES = ['tete', 'yeux', 'torse', 'epaules', 'bras', 'pieds', 'dos', 'corps', 'aura', 'decor'];
let vue = null, place = 'tete', onglet = 'vestiaire';
export const quitterAvatar = () => { vue?.fermer(); vue = null; };

// Remet le carnet à jour avec ce qui est connu aujourd'hui. Courses pas encore relues ce jour : on n'y touche pas, l'autre appareil en sait peut-être plus.
export function carnetAJour() {
  const E = monEspace(), qui = E.athlete?.id; if (!qui) return null; const a = E.direct && athlete(qui), jour = aujourdhui(), relie = reliee(), frais = relie && etatLecture().vu && new Date(etatLecture().vu).toDateString() === new Date().toDateString();
  const K = tenirCarnet({ id: qui, seances: E.seances, allures: E.allures, tests: a?.tests || [], objectif: a?.objectif || '', reliee: relie, courses: frais ? lues() : null, lu: frais ? etatLecture().vu : '', depuis: plusJours(lundiDe(jour), -7 * 25), relu: plusJours(jour, -20) }, etat.avatar?.[qui], jour);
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

const COLONNES = 8, image = (x) => { const n = COLLECTION.indexOf(x), i = h('span', { class: 'objet-image', 'aria-hidden': 'true' }); i.style.backgroundPosition = `${((n % COLONNES) / (COLONNES - 1)) * 100}% ${(Math.floor(n / COLONNES) / (Math.ceil(COLLECTION.length / COLONNES) - 1)) * 100}%`; return i; };
const tenueDe = (K) => Object.fromEntries(GENRES.map((p) => [p, K.t[p] === '' ? '' : (K.t[p] && possede(K, K.t[p]) ? K.t[p] : depart(p)?.id || '')]));
const surchauffe = (K) => { const l = Object.keys(K.w).sort(), d = l.at(-1); return !!d && K.w[d][0] < 0 && d >= plusJours(lundiDe(aujourdhui()), -7); };
const apparence = (K, A, plus = {}) => { const tenue = { ...tenueDe(K), ...plus }; return { femme: K.t.femme === true, tenue, forme: A.forme.i, jambes: A.jambes, haut: A.haut, chaud: surchauffe(K), couleur: objet(tenue.yeux)?.couleur || '#39e6ff', dores: Object.values(tenue).filter((id) => id && etoiles(K, id) >= 3) }; };
const teinte = (e, R) => { e.style.setProperty('--r', R.css); return e; };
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
      face.append(image(r.objet), h('small', { class: 'rarete' }, R.nom), h('b', {}, r.objet.nom), r.deja ? h('small', {}, 'Déjà à toi : une étoile de plus ', etoilesDe(r.etoiles)) : h('small', {}, PLACES[r.objet.place]), h('em', {}, r.pourquoi));
      carte.classList.add('tournee'); carte.setAttribute('aria-label', `${r.objet.nom}, ${R.nom}. ${r.pourquoi}`); aide.textContent = '';
      actions.append(h('button', { onclick: () => { if (!garder(K, () => { K.t[r.objet.place] = r.objet.id; K.tl = new Date().toISOString(); })) return; porte = true; place = r.objet.place; suivante(); } }, 'Porter'), h('button', { class: 'principal', onclick: suivante }, file.length ? 'Carte suivante' : 'Terminer'));
    };
    zone.replaceChildren(h('small', { class: 'compte' }, total > 1 ? `Carte ${total - file.length} sur ${total}` : 'Une carte pour toi'), carte, aide, actions, file.length > 1 && h('button', { class: 'discret', onclick: () => { let n = 0; if (!garder(K, () => { for (const c of [cle, ...file]) if (ouvrir(K, c)) n++; })) return; file.length = 0; d.close(); message(`${n} cartes ouvertes : tout est dans le vestiaire.`); } }, 'Tout ouvrir'));
  }
  document.body.append(d); d.showModal(); suivante();
}

// ---------- Vestiaire ----------
function fiche(K, x, porter) {
  const R = RARETES[x.rarete], a = possede(K, x.id), l = gravures(K, x.id); const f = fenetre(a ? x.nom : `Objet ${R.nom.toLowerCase()}`, teinte(h('div', { class: `fiche-objet ${a ? '' : 'cache'}` }, image(x), h('small', { class: 'rarete' }, R.nom, ' ', etoilesDe(a ? etoiles(K, x.id) : 0)),
    a ? (l.length ? h('ul', {}, [...new Set(l)].map((t) => h('li', {}, t))) : h('p', { class: 'aide' }, 'À toi depuis le début.')) : h('p', {}, { commun: 'Une carte commune tombe toutes les 4 séances bien faites (8 sur 10 ou plus).', rare: 'Une carte rare récompense 2 semaines notées 8 ou plus, ou 10 % de charge gagnés sur un exercice.', epique: 'Une carte épique récompense 4 semaines solides d’affilée, ou un nouveau record.', legendaire: 'Une carte légendaire récompense un record battu après une vraie préparation (au moins 4 semaines notées sur les 8 d’avant, 7 sur 10 de moyenne), ou 50 % de charge gagnés sur un exercice.', unique: 'La carte unique arrive le jour où tu atteins ton objectif, ou après 26 semaines solides d’affilée.' }[x.rarete]),
    a && h('div', { class: 'actions' }, h('button', { class: 'principal', onclick: () => { f.fermer(); porter(x.id); } }, 'Porter'))), R));
}
// Choix du personnage : proposé en tête tant qu'il n'est pas fait, puis rangé dans « Matière ».
const personnage = (K, choisir) => (K.t.femme === undefined || place === 'corps') && h('div', { class: 'personnage', role: 'group', 'aria-label': 'Ton personnage' }, h('span', {}, 'Ton personnage'), [[false, 'Homme'], [true, 'Femme']].map(([f, nom]) => { const oui = (K.t.femme === true) === f; return h('button', { class: 'pilule' + (oui ? ' actif' : ''), 'aria-pressed': String(oui), onclick: () => choisir(f) }, nom); }));
function vestiaire(K, porter, choisir) {
  const t = tenueDe(K), l = COLLECTION.filter((x) => x.place === place), ordre = [...l.filter((x) => possede(K, x.id)), ...l.filter((x) => !possede(K, x.id))];
  return [personnage(K, choisir), h('div', { class: 'places', role: 'group', 'aria-label': 'Partie du corps' }, GENRES.map((p) => h('button', { class: 'pilule' + (p === place ? ' actif' : ''), 'aria-pressed': String(p === place), onclick: () => { place = p; porter(null); } }, PLACES[p]))),
    h('div', { class: 'objets' }, !depart(place) && h('button', { class: 'objet' + (t[place] ? '' : ' porte'), onclick: () => porter('') }, h('span', { class: 'objet-image rien' }), h('b', {}, place === 'aura' ? 'Aura de ta forme' : 'Rien')),
      ordre.map((x) => { const a = possede(K, x.id), porte = t[place] === x.id, b = h('button', { class: `objet ${a ? '' : 'cache'} ${porte ? 'porte' : ''}`, 'aria-label': a ? `${x.nom}, ${RARETES[x.rarete].nom}${porte ? ', porté' : ''}` : `Objet ${RARETES[x.rarete].nom}, pas encore gagné`, onclick: () => (a && !porte ? porter(x.id) : fiche(K, x, porter)) }, image(x), h('b', {}, a ? x.nom : '?'), a && etoilesDe(etoiles(K, x.id))); return teinte(b, RARETES[x.rarete]); }))];
}
const regles = (A) => h('div', { class: 'regles' }, h('p', {}, 'Ton avatar grandit avec ', h('b', {}, 'tes progrès à toi'), ', pas avec ton chrono. Un débutant et un champion avancent à la même vitesse.'),
  h('ul', {}, h('li', {}, 'Chaque séance rapporte selon sa note, jusqu’à 100 d’énergie. Un test, 150.'), h('li', {}, 'Le bilan de la semaine tombe le lundi. À 8 ou plus : 200, et la série fait monter ce bonus jusqu’à moitié plus.'), h('li', {}, 'En faire nettement trop coûte de l’énergie : l’avatar surchauffe.'), h('li', {}, 'Un repos prévu ne casse pas ta série. S’arrêter parce qu’on a mal est récompensé.'), h('li', {}, 'Un niveau atteint reste acquis.'), h('li', {}, 'Un objet reçu en double gagne une étoile. À trois étoiles, une armure devient dorée.')),
  h('h3', {}, 'Tes formes'), h('ol', { class: 'formes' }, FORMES.map((f) => h('li', { class: A.n >= f.n ? 'eue' : '' }, h('b', {}, f.nom), h('small', {}, `niveau ${f.n}`)))), h('p', { class: 'aide' }, 'La course muscle ses jambes, la musculation le haut du corps. C’est un jeu : ce barème est un choix, pas une mesure de ton corps.'));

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
export function ecranAvatar() {
  const K = carnetAJour(); if (!K) return h('p', { class: 'vide' }, 'Ton avatar apparaît avec ton premier plan.');
  const scene = h('div', { class: 'scene avatar' }, h('div', { class: 'attente' }, 'Chargement…')), haut = h('div', { class: 'niveau' }), bas = h('div', { class: 'bas-avatar' }), corps = h('div', { class: 'panneau' }), souci = (e) => { console.warn(e); message(navigator.onLine === false ? 'Cet objet n’est pas encore sur ton appareil : il s’affichera avec internet.' : 'Cet objet n’a pas pu s’afficher.', true); };
  const porter = (id) => { if (id !== null) { if (!garder(K, () => { K.t[place] = id; K.tl = new Date().toISOString(); })) return; vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); if (id && place !== 'decor') vue?.regarder(place !== 'dos'); } dessiner(); };
  const choisir = (f) => { const premier = K.t.femme === undefined; if (!garder(K, () => { K.t.femme = f; K.tf = new Date().toISOString(); })) return; vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); vue?.regarder(true); if (premier) message('C’est noté. Tu peux changer dans « Matière ».'); dessiner(); };
  function dessiner() {
    const A = etatAvatar(K), n = A.aOuvrir.length, eus = COLLECTION.filter((x) => possede(K, x.id)).length; scene.style.setProperty('--part', `${Math.max(2, (A.dans / A.pour) * 100)}%`);
    haut.replaceChildren(h('div', {}, h('b', {}, `Niveau ${A.n}`), h('span', {}, A.forme.nom)), h('div', { class: 'jauge', role: 'progressbar', 'aria-label': 'Énergie vers le niveau suivant', 'aria-valuemin': 0, 'aria-valuemax': A.pour, 'aria-valuenow': A.dans }, h('i')), h('small', {}, surchauffe(K) ? 'En surchauffe : tu en as fait trop, récupère.' : `${A.manque} d’énergie avant le niveau ${A.n + 1}${A.suivante && A.suivante.n === A.n + 1 ? ` et la forme ${A.suivante.nom}` : ''}`));
    bas.replaceChildren(...[A.serie > 1 && h('span', { class: 'serie' }, `${A.serie} semaines d’affilée`), n > 0 && h('button', { class: 'principal ouvrir', onclick: () => ouvrirCartes(K, (p) => { if (p) vue?.habiller(apparence(K, etatAvatar(K))).catch(souci); if (p) vue?.jouer('fier'); dessiner(); rafraichirPastille(); }) }, n > 1 ? `${n} cartes à retourner` : '1 carte à retourner')].filter(Boolean));
    corps.replaceChildren(h('div', { class: 'onglets-avatar', role: 'group' }, [['vestiaire', `Vestiaire · ${eus}/${COLLECTION.length}`], ['regles', 'Comment il grandit']].map(([k, t]) => h('button', { class: 'pilule' + (k === onglet ? ' actif' : ''), 'aria-pressed': String(k === onglet), onclick: () => { onglet = k; dessiner(); } }, t))), ...(onglet === 'regles' ? [regles(A)] : vestiaire(K, porter, choisir)).filter(Boolean));
  }
  const rafraichirPastille = () => document.querySelector('nav a[href$="/avatar"]')?.classList.toggle('neuf', nouveauteAvatar());
  scene.append(haut, h('button', { class: 'rond photo', 'aria-label': 'Partager une image de ton avatar', onclick: () => partagerImage(etatAvatar(K)).catch((e) => { console.warn(e); message('L’image n’a pas pu être créée.', true); }) }, icone('photo')), bas); dessiner();
  (async () => {
    quitterAvatar(); const A = etatAvatar(K), vu = K.vu || A.n, monte = A.n > vu, avant = monte && forme(vu).i !== A.forme.i ? { ...apparence(K, A), forme: forme(vu).i } : apparence(K, A);
    if (K.vu !== A.n) { garder(K, () => { K.vu = A.n; }); rafraichirPastille(); }   // vu, même si la 3D manque sur ce téléphone
    const { montrerAvatar } = await import('./vue3d.js'); if (!scene.isConnected) return; const v = await montrerAvatar(scene, avant); if (!v) return; if (!scene.isConnected) return v.fermer(); vue = v; scene.querySelector('.attente')?.remove(); if (v.manque) souci(v.manque);
    { const voulue = { ...apparence(K, etatAvatar(K)), forme: avant.forme }; if (canon(voulue) !== canon(avant)) v.habiller(voulue).catch(souci); }   // tenue ou personnage changés pendant le chargement
    if (monte) { scene.append(h('div', { class: 'fete' }, h('b', {}, `Niveau ${A.n}`), avant.forme !== A.forme.i && h('span', {}, `Forme ${A.forme.nom}`))); v.jouer('transformer'); if (avant.forme !== A.forme.i) setTimeout(() => { if (vue === v) v.habiller(apparence(K, A)).catch(souci); }, 2100); setTimeout(() => scene.querySelector('.fete')?.remove(), 5200); }
  })().catch((e) => { console.warn(e); const a = scene.querySelector('.attente'); if (a) a.textContent = navigator.onLine === false ? 'La 3D s’affichera avec internet.' : 'La 3D n’a pas pu s’afficher.'; });
  return h('div', { class: 'ecran-avatar' }, scene, corps);
}
