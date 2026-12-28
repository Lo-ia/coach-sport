// VMA d'un athlète : un chrono suffit (une distance, un temps). Tout changement d'allures passe par ici, pour que les séances déjà courues gardent les leurs.
import { ZONES, allureTexte, alluresDepuis, garderTests, geler, kmh, lireDistance, lireTemps, verifierTest, vmaTexte } from './course.js';
import { essayer, fenetre, message } from './commun.js';
import { SOURCES_VMA } from './seances-course.js';
import { athlete, etat, sauver } from './stockage.js';
import { aujourdhui, dureeTexte, h, jourTexte } from './outils.js';

const temps = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${allureTexte(s % 3600).padStart(5, '0')}` : allureTexte(s));
const longueur = (m) => (m >= 2000 ? `${String(m / 1000).replace('.', ',')} km` : `${m} m`);
export const testTexte = (t) => `${longueur(t.m)} en ${t.s % 60 === 0 && t.s <= 720 ? dureeTexte(t.s) : temps(t.s)}`;
export const dernierTest = (a) => a?.tests?.at(-1) || null;

// Séances passées ou notées : figées aux anciennes allures. À venir : elles suivent. Renvoie ce qui a bougé.
export function changerAllures(a, nouvelles, seances = etat.coach.seances, jour = aujourdhui()) {
  let suivent = 0, fixes = 0;
  for (const s of seances) {
    if (s.athlete !== a.id || s.sport !== 'course') continue;
    if (s.date < jour || s.retour?.fait) { s.blocs = geler(s.blocs, a.allures); continue; }
    const c = s.blocs.flatMap((b) => b.etapes).map((e) => e.cible); if (c.some((x) => x.genre === 'zone' && !x.min)) suivent++; if (c.some((x) => x.genre === 'allure')) fixes++;
  }
  a.allures = nouvelles; return { suivent, fixes };
}
const pluriel = (n, un, plusieurs) => (n > 1 ? plusieurs : un).replace('#', n);
export const bilanTexte = ({ suivent, fixes }) => [suivent && pluriel(suivent, '# séance à venir suit', '# séances à venir suivent'), fixes && pluriel(fixes, '# garde une allure fixée à la main', '# gardent une allure fixée à la main')].filter(Boolean).join(', ');

export function tableauAllures(allures) {
  return h('div', { class: 'allures' }, Object.entries(ZONES).filter(([z]) => allures[z]).map(([z, x]) => { const v = [allures[z]].flat(); return h('div', {}, h('span', {}, x.nom), h('b', {}, v.map(allureTexte).join(' à ')), h('small', {}, `${v.length > 1 ? v.map(kmh).join(' à ') : kmh(v[0])} km/h`)); }));
}
// attendu : { m } ou { s } quand le test est déjà connu (il ne reste qu'une case à remplir).
export function fenetreVma(a, { attendu = {}, fini } = {}) {
  const distance = h('input', { type: 'text', class: 'gros', value: attendu.m ? longueur(attendu.m) : '', placeholder: '6 km ou 1300 m', 'aria-label': 'Distance', autocomplete: 'off', oninput: () => voir() });
  const duree = h('input', { type: 'text', class: 'gros', value: attendu.s ? temps(attendu.s) : '', placeholder: '21:24 ou 3:34/km', 'aria-label': 'Temps', autocomplete: 'off', oninput: () => voir() });
  const apercu = h('div', { 'aria-live': 'polite' }), lire = () => { const m = lireDistance(distance.value); return [m, lireTemps(duree.value, m)]; };
  const valider = h('button', { class: 'principal geant', onclick: essayer(() => {
    const [m, s] = lire(); if (!m) throw new Error('Distance : écris par exemple 6 km ou 1300 m.'); if (!s) throw new Error('Temps : écris par exemple 21:24, ou 3:34/km.');
    const t = verifierTest(m, s); a = athlete(a.id) || a; (a.tests ||= []).push({ ...t, le: aujourdhui() }); a.tests = garderTests(a.tests); const b = changerAllures(a, alluresDepuis(t.m, t.s)); sauver(); f.fermer(); const dit = bilanTexte(b); message(`VMA ${vmaTexte(a.allures)}.${dit ? ` ${dit}.` : ''}`); fini?.();
  }) }, 'Enregistrer');
  function voir() {
    const [m, s] = lire(); let t, erreur = ''; try { t = m && s ? verifierTest(m, s) : null; } catch (e) { erreur = e.message; }
    valider.disabled = !t; if (!t) { apercu.replaceChildren(h('p', { class: 'vide' }, erreur || 'Tes vitesses s’affichent ici.')); return; }
    const al = alluresDepuis(t.m, t.s); apercu.replaceChildren(h('div', { class: 'vma' }, h('small', {}, 'VMA estimée'), h('b', {}, vmaTexte(al)), h('small', {}, `couru à ${allureTexte((t.s * 1000) / t.m)}/km`)), tableauAllures(al));
  }
  const court = (nom, d, t) => h('button', { onclick: () => { distance.value = d; duree.value = t; voir(); (d ? duree : distance).focus(); } }, nom), passes = [...(a.tests || [])].reverse();
  const f = fenetre('Calculer la VMA', [h('p', { class: 'infos' }, attendu.lu ? 'Lu sur ta montre : vérifie avant d’enregistrer.' : 'Un test ou une course récente, couru à fond.'), h('div', { class: 'ligne' }, court('4 min', '', '4:00'), court('6 min', '', '6:00'), court('3 km', '3 km', ''), court('5 km', '5 km', '')),
    h('div', { class: 'deuxchamps' }, h('label', { class: 'champ' }, h('span', {}, 'Distance'), distance), h('label', { class: 'champ' }, h('span', {}, 'Temps ou allure'), duree)), apercu, valider,
    passes.length > 0 && h('details', { class: 'consigne' }, h('summary', {}, 'Mes derniers tests'), passes.map((t) => h('p', {}, h('b', {}, vmaTexte(alluresDepuis(t.m, t.s))), ` · ${testTexte(t)}${t.le ? `, ${jourTexte(t.le)}` : ''}`))),
    h('details', { class: 'consigne' }, h('summary', {}, 'D’où vient ce calcul ?'), h('p', {}, 'VMA = la vitesse que tu tiendrais 6 minutes à fond. Un test de 4 minutes est donc corrigé : on le court un peu au-dessus de sa VMA. Toutes les allures viennent des formules de Daniels.'), h('p', {}, 'C’est une estimation. Si une allure te paraît fausse sur plusieurs séances, refais un test.'), SOURCES_VMA.map((x) => h('p', {}, h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.ref), ` : ${x.appui}.`)))]);
  voir();
}
