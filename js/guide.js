// Séance de muscu guidée, une série à la fois : mouvement en 3D, une consigne, charge et répétitions, puis repos et exercice suivant.
import { apparenceExos } from './ecran-avatar.js';
import { module3d, essayer } from './commun.js';
import { icone } from './icones.js';
import { blocsVus, chargeKg, cleExo, derniereFois, exercice, nomExo, ordreSeries, tenu } from './muscu.js';
import { repos as reposGarde, sauver } from './stockage.js';
import { h } from './outils.js';

let ouvert = null;   // { vue, minuteries } de la séance affichée
export function quitterGuide() { if (!ouvert) return; ouvert.vivant = false; ouvert.vue?.fermer(); clearInterval(ouvert.repos); clearInterval(ouvert.chrono); ouvert = null; }

// Signal de fin de repos : vibration et bip court (certains téléphones ne vibrent pas depuis une page).
let audio = null;
const preparerSon = () => { try { audio ||= new AudioContext(); audio.resume(); } catch { /* pas de son : le chrono reste visible */ } };
function signal() {
  navigator.vibrate?.([200, 100, 200]); if (audio?.state !== 'running') return;
  for (const d of [0, 0.22]) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.frequency.value = 880; g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2); }
}
const minutes = (r) => `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
const nombre = (t) => { const n = parseFloat(String(t).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ecrit = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

export function ecranGuide(s, seances, { quitter, terminer }) {
  quitterGuide(); const G = ouvert = { vivant: true, vue: null, repos: 0, chrono: 0 };
  const retour = () => (s.retour ||= { fait: false, le: '', effort: null, douleur: null, commentaire: '', series: {}, version: '' });   // créé à la première série notée seulement
  const etapes = ordreSeries(blocsVus(s)), note = (e) => { const q = s.retour?.series[e.cle]?.[e.n]; return q && (!q.exo || q.exo === cleExo(e.x)) ? q : null; }, faite = (e) => !!note(e)?.fait;
  let pos = etapes.findIndex((e) => !faite(e)), exo3d = ''; if (pos < 0) pos = 0;

  const scene = h('div', { class: 'scene' }, h('div', { class: 'attente' }, 'Chargement…')), avance = h('div', { class: 'avance' }, etapes.map(() => h('i'))), nom = h('h1'), serie = h('p', { class: 'sousnom' }), conseil = h('p', { class: 'conseil' }), bas = h('div', { class: 'commandes' });
  const pas = (libelle, unite, valeur, { cran, min = 0 }) => {   // réglage par gros boutons, ou au clavier en touchant le nombre
    const c = h('input', { type: 'text', inputmode: 'decimal', maxlength: 6, value: valeur, placeholder: '–', 'aria-label': libelle, onfocus: (e) => e.target.select() }), bouger = (sens) => { const n = nombre(c.value) ?? (sens > 0 ? min : cran + min); c.value = ecrit(Math.max(min, n + sens * cran)); };
    return { champ: c, vue: h('div', { class: 'pas' }, h('button', { 'aria-label': `${libelle} : moins`, onclick: () => bouger(-1) }, icone('moins')), h('label', {}, c, h('small', {}, unite)), h('button', { 'aria-label': `${libelle} : plus`, onclick: () => bouger(1) }, icone('plus'))) };
  };

  // Numéro du conseil sur le corps : caché au départ, montré ou caché en touchant le conseil. Le choix reste pour toute la séance.
  const numeroter = () => { const e = etapes[pos], n = exercice(e.x.exo)?.attention.length; G.vue?.points(G.numero && n && (!e.x.note || (exercice(e.x.exo).kine && e.n)) ? [e.n % n] : []); conseil.querySelector('button')?.setAttribute('aria-pressed', !!G.numero); };
  async function mouvement(e) {
    if (exo3d === e.x.exo) { numeroter(); return; }
    exo3d = e.x.exo; G.vue?.fermer(); G.vue = null; const attente = scene.querySelector('.attente') || scene.appendChild(h('div', { class: 'attente' }));
    if (!exercice(e.x.exo)) { attente.textContent = 'Pas de démonstration pour cet exercice.'; return; }
    attente.textContent = 'Chargement…';
    try { const [{ montrer }] = await module3d(); if (!G.vivant || exo3d !== e.x.exo) return; const v = await montrer(scene, e.x.exo, apparenceExos()); if (!v) return; if (!G.vivant || exo3d !== e.x.exo) { v.fermer(); return; } G.vue = v; numeroter(); attente.remove(); } catch (x) { console.warn(x); attente.textContent = 'La 3D n’a pas pu se charger. La séance continue sans elle.'; }
  }
  // Consigne écrite par le coach d'abord ; en kiné, elle laisse la place aux points du mouvement dès la deuxième série.
  function entete(e) {
    const ex = exercice(e.x.exo), a = ex?.attention[e.n % ex.attention.length];
    nom.textContent = nomExo(e.x); serie.textContent = `Série ${e.n + 1} sur ${e.x.series}`;
    conseil.replaceChildren(...(e.x.note && !(ex?.kine && a && e.n) ? [e.x.note] : a ? [h('button', { 'aria-pressed': 'false', onclick: () => { G.numero = !G.numero; numeroter(); } }, h('b', { class: 'numero' }, (e.n % ex.attention.length) + 1), h('span', {}, a.texte))] : []));
    [...avance.children].forEach((i, k) => { i.className = faite(etapes[k]) ? 'fait' : k === pos ? 'ici' : ''; });
    mouvement(e);
  }
  function saisir(reprise = null) {
    clearInterval(G.repos); clearInterval(G.chrono); garderRepos(null); const e = etapes[pos]; entete(e);
    // Charge proposée : celle de la séance en cours, sinon celle demandée par le coach, sinon celle de la dernière fois (rappelée si elle diffère).
    // Consigne sans chiffre (« sans charge », « lourd ») : rien n'est rempli d'office, la dernière charge est seulement rappelée.
    const avant = derniereFois(seances, s, cleExo(e.x), e.n, e.cle), voulue = chargeKg(e.x.charge), libre = voulue === null && !!String(e.x.charge || '').trim(), ici = note(e) || (e.n && note({ ...e, n: e.n - 1 })) || (libre ? { reps: avant?.reps, charge: '' } : voulue === null ? avant : { reps: avant?.reps, charge: ecrit(voulue) }), rappel = avant?.charge && (libre || (voulue !== null && nombre(avant.charge) !== voulue)), bornes = (e.x.reps.match(/\d+/g) || ['10']), secondes = tenu(e.x), cote = / par (jambe|bras|côté)/.exec(e.x.reps);
    const reps = pas(secondes ? 'Durée' : 'Répétitions', (secondes ? 's' : 'reps') + (cote ? cote[0] : ''), ici?.reps || bornes.at(-1), { cran: secondes ? 5 : 1, min: 1 }), ex = exercice(e.x.exo), haltere = ex?.materiel?.some((m) => m.type === 'halteres'), sansCharge = ex?.famille === 'kine' && !haltere, charge = pas('Charge', ex?.famille === 'salle' || haltere ? 'kg' : 'kg de lest', ici?.charge || '', { cran: 1 });
    // Le départ du chronomètre, puis la durée tenue, sont gardés sur l'appareil : une fermeture par erreur ne les perd pas.
    const chrono = secondes && h('button', { class: 'rond', 'aria-label': 'Chronomètre', onclick: () => { if (!G.enChrono) return partir(Date.now()); clearInterval(G.chrono); G.enChrono = false; chrono.classList.remove('actif'); garderRepos({ s: s.id, pos, tenue: reps.champ.value }); } }, icone('chrono')); G.enChrono = false;
    const partir = (t0) => { G.enChrono = true; chrono.classList.add('actif'); garderRepos({ s: s.id, pos, debut: t0 }); const maj = () => { reps.champ.value = String(Math.round((Date.now() - t0) / 1000)); }; maj(); G.chrono = setInterval(maj, 250); };
    if (secondes && reprise?.debut) partir(reprise.debut); else if (secondes && reprise?.tenue) { reps.champ.value = reprise.tenue; garderRepos(reprise); }
    bas.className = 'commandes'; bas.replaceChildren(...[
      h('p', { class: 'cible' }, h('b', {}, e.x.reps.replace(/ par .*/, '')), secondes ? '' : ' reps', cote && cote[0], e.x.rir && h('span', {}, ` · ${e.x.rir.replace('-', ' ou ')} en réserve`), e.x.charge && h('span', {}, ' · ', h('b', {}, /^[\d.,\s]+$/.test(e.x.charge) ? `${e.x.charge.trim()} kg` : e.x.charge)), rappel && h('small', { class: 'rappel' }, `La dernière fois : ${avant.charge} kg`)),
      h('div', { class: 'reglage' }, !sansCharge && charge.vue, reps.vue, chrono),
      h('button', { class: 'principal geant', onclick: essayer(() => { preparerSon(); clearInterval(G.chrono); const r = retour(); (r.series[e.cle] ||= Array.from({ length: e.x.series }, () => null))[e.n] = { reps: reps.champ.value.trim(), charge: sansCharge ? '' : charge.champ.value.trim(), fait: true, exo: cleExo(e.x) }; r.le = new Date().toISOString(); sauver(); suivante(e.x.repos); }) }, icone('fait'), 'Série faite'),
      h('div', { class: 'liens' }, h('button', { class: 'discret', disabled: !pos, onclick: () => { pos--; saisir(); } }, 'Précédente'), h('button', { class: 'discret', onclick: () => suivante(0) }, 'Passer'))].filter(Boolean));
  }
  function suivante(repos) {
    if (pos === etapes.length - 1) { [...avance.children].forEach((i, k) => { i.className = faite(etapes[k]) ? 'fait' : ''; }); return terminer(); }
    pos++; if (!repos) return saisir(); reposer(Date.now() + repos * 1000, repos);
  }
  const garderRepos = (r) => { try { reposGarde.ecrire(r); } catch { /* mémoire pleine : le repos ne survivra pas à une fermeture de l'appli */ } };
  // fin : heure de fin du repos, gardée sur l'appareil pour le retrouver si l'appli est fermée entre-temps.
  function reposer(fin, duree) {
    clearInterval(G.repos); clearInterval(G.chrono); const e = etapes[pos], garder = () => garderRepos({ s: s.id, pos, fin, duree }); entete(e); garder(); const temps = h('b'), jauge = h('i');
    const maj = () => { const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); temps.textContent = minutes(r); jauge.style.transform = `scaleX(${Math.max(0, (fin - Date.now()) / 1000 / duree)})`; if (!r) { signal(); saisir(); } };
    bas.className = 'commandes enrepos'; bas.replaceChildren(h('p', { class: 'cible' }, 'Repos, puis cet exercice'), h('div', { class: 'decompte', role: 'timer' }, temps), h('div', { class: 'jauge' }, jauge), h('div', { class: 'deux' }, h('button', { onclick: () => { fin += 30000; duree += 30; garder(); maj(); } }, '+ 30 s'), h('button', { class: 'principal', onclick: () => saisir() }, 'C’est reparti')));
    G.repos = setInterval(maj, 200); maj();
  }
  const page = h('div', { class: 'guide' }, h('div', { class: 'haut' }, h('button', { class: 'rond', 'aria-label': 'Quitter la séance', onclick: quitter }, icone('fermer')), avance, h('button', { class: 'rond', 'aria-label': 'Changer d’angle', onclick: () => G.vue?.tourner() }, icone('angle'))), scene, h('div', { class: 'dessous' }, serie, nom, conseil, bas));
  // Repos encore en cours, chronomètre lancé depuis moins de dix minutes, ou durée déjà arrêtée.
  const r = reposGarde.lire(), enCours = r?.s === s.id && etapes[r.pos] && !faite(etapes[r.pos]) && (r.pos > 0 && r.fin > Date.now() || Date.now() - r.debut < 600000 || r.tenue) && r; if (enCours) pos = r.pos;
  queueMicrotask(() => (enCours?.fin ? reposer(r.fin, r.duree) : saisir(enCours || null))); return page;
}
