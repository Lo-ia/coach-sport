// Données gardées dans le navigateur de l'appareil. La clé Intervals et celle du plan suivi sont rangées à part : jamais dans une sauvegarde.
import { unirTous, verifierCarnets } from './carnet.js';
import { completer } from './course.js';
import { recaler, remettre } from './muscu.js';
import { MAX_SEANCES, verifierAllures, verifierRetour, verifierSeance, verifierTests } from './seances.js';
import { id } from './outils.js';
import { verifierProgres } from './parcours.js';

const CLE = 'appli-sport-v1', CLE_INTERVALS = 'appli-sport-intervals', CLE_PLAN = 'appli-sport-plan', CLE_APPAREILS = 'appli-sport-appareils', CLE_ENVOI = 'appli-sport-envoi', CLE_RECU = 'appli-sport-recu', CLE_A_NOTER = 'appli-sport-a-noter', ABIME = `${CLE}-abime`;
const vide = () => ({ v: 1, espace: '', coach: { nom: '', athletes: [], seances: [], choisi: '' }, moi: { athlete: null, coach: '', allures: {}, seances: [] }, progres: {}, avatar: null });
const t = (x, n) => String(x ?? '').slice(0, n);

export function verifierEtat(o) {
  if (o?.v !== 1 || !o.coach || !o.moi) throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.');
  let ecartees = 0; const liste = (l) => { if (Array.isArray(l)) return l; ecartees++; return []; }, garder = (l, f) => liste(l).flatMap((x) => { try { return [f(x)]; } catch { ecartees++; return []; } });   // une séance illisible n'emporte pas les autres
  const avecRetour = (s) => { const q = verifierSeance(s), r = verifierRetour(s.retour); if (r) { q.retour = r; if (q.sport === 'muscu') q.retour = remettre(q); } return q; };
  const athletes = liste(o.coach.athletes).map((a) => [a, verifierTests(a.tests, a.chrono5)]).map(([a, tests]) => ({ id: t(a.id, 40) || id(), nom: t(a.nom, 60) || 'Sans nom', notes: t(a.notes, 2000), objectif: t(a.objectif, 300), moi: !!a.moi, tests, allures: completer(verifierAllures(a.allures), tests.at(-1)), auto: !!a.auto, ...(/^[\w-]{43}$/.test(a.lien) ? { lien: a.lien } : {}), ...(a.plan?.maj && a.plan.base ? { plan: { maj: t(a.plan.maj, 30), allures: t(a.plan.allures, 20), objectif: t(a.plan.objectif, 20), base: Object.fromEntries(Object.entries(a.plan.base).slice(0, MAX_SEANCES).map(([k, v]) => [t(k, 40), t(v, 20)])) } } : {}), intervals: /^i?\d+$/.test(a.intervals) ? String(a.intervals) : '' }));
  const seances = garder(o.coach.seances, (s) => { const q = { ...avecRetour(s), athlete: t(s.athlete, 40) }; if (s.intervals?.id) q.intervals = { id: s.intervals.id, athlete: t(s.intervals.athlete, 20), empreinte: t(s.intervals.empreinte, 20), le: t(s.intervals.le, 30) }; return q; });
  const m = o.moi, moi = { athlete: m.athlete?.id ? { id: t(m.athlete.id, 40), prenom: t(m.athlete.prenom, 60) } : null, coach: t(m.coach, 60), allures: completer(verifierAllures(m.allures)), seances: garder(m.seances === undefined ? [] : m.seances, avecRetour) }; if (o.progres !== undefined && (!o.progres || typeof o.progres !== 'object' || Array.isArray(o.progres))) ecartees++;
  verifierEtat.ecartees = ecartees; return { v: 1, espace: ['coach', 'athlete'].includes(o.espace) ? o.espace : '', coach: { nom: t(o.coach.nom, 60), athletes, seances: seances.filter((s) => athletes.some((a) => a.id === s.athlete)), choisi: t(o.coach.choisi, 40) }, moi, progres: verifierProgres(o.progres), avatar: verifierCarnets(Object.fromEntries(Object.entries(o.avatar && typeof o.avatar === 'object' ? o.avatar : {}).filter(([k]) => k === moi.athlete?.id || athletes.some((a) => a.id === k)))) };   // le carnet d'un athlète retiré part avec lui
}

export let etat = vide();
export let alerte = '';
// Mémoire trop pleine pour garder une copie des données illisibles : elles restent en place, et rien n'est écrit par-dessus tant que la personne ne les a pas enregistrées ailleurs.
export let bloque = '';
export const donneesAbimees = () => bloque || localStorage.getItem(ABIME) || '', debloquer = () => { bloque = ''; };
let manque = false;   // une partie des données n'a pas pu être relue : ce qui est absent n'a pas été supprimé par la personne
export function charger() {
  bloque = ''; const brut = localStorage.getItem(CLE); manque = !brut; if (!brut) { etat = vide(); return; }
  const copie = () => { try { localStorage.setItem(ABIME, brut); } catch { /* vérifié juste après */ } if (localStorage.getItem(ABIME) !== brut) bloque = brut; return bloque ? 'La mémoire est pleine : enregistre-les dans un fichier avant de continuer.' : 'Une copie est gardée.'; };
  try { etat = verifierEtat(JSON.parse(brut)); const n = verifierEtat.ecartees; manque = !!n; alerte = n ? `${n} séance(s) illisible(s) mise(s) de côté. ${copie()}` : ''; } catch (e) {
    // Données illisibles : on en garde une copie avant de repartir, rien n'est perdu.
    etat = vide(); manque = true; alerte = `Les données de cet appareil n’ont pas pu être relues (${e.message}). ${copie()}`;
  }
}
let demande = false;
// Plusieurs changements en attente du journal : aucune précaution de l'un n'est oubliée à cause du suivant.
// Une fiche retrouvée puis modifiée avant d'être notée est un vrai changement : elle n'est plus considérée comme ancienne.
function morceau(e, k) { const i = k.slice(2), s = e.coach.seances.find((x) => x.id === i); return JSON.stringify({ g: e.progres, x: e.avatar?.[i], n: e.coach.nom, r: s?.retour, i: s?.intervals, s: s && { ...s, retour: 0, intervals: 0 } }[k[0]] ?? e.coach.athletes.find((x) => x.id === i) ?? null); }
function intactes(l) { if (!l?.length) return []; try { const avant = verifierEtat(JSON.parse(localStorage.getItem(CLE))), ici = verifierEtat(etat); return l.filter((k) => morceau(avant, k) === morceau(ici, k)); } catch { return []; } }
function cumuler(a, b) { const retrouves = [...new Set([...intactes(a?.retrouves), ...(b?.retrouves || [])])]; return { ...(a ? {} : b), ...(a?.sansAbsences || b?.sansAbsences || manque ? { sansAbsences: true } : {}), ...(retrouves.length ? { retrouves } : {}) }; }
// info : ce qui explique le changement (plan suivi, sauvegarde restaurée, autre appareil), pour appareils.js
export function sauver(info = null) {
  if (bloque) { globalThis.dispatchEvent?.(new Event('enregistrement-bloque')); throw new Error('Enregistre d’abord tes anciennes données dans un fichier : rien ne sera effacé avant.'); }
  // Le changement est annoncé avant d'être écrit : si le journal des appareils ne peut pas suivre (mémoire pleine, appli coupée), il sera complété à l'ouverture suivante.
  const attente = localStorage.getItem(CLE_A_NOTER);
  try { if (!info?.commun) localStorage.setItem(CLE_A_NOTER, JSON.stringify(cumuler(attenteJournal.lire(), info))); localStorage.setItem(CLE, JSON.stringify(etat)); } catch { if (!attente) localStorage.removeItem(CLE_A_NOTER); throw new Error('Mémoire du navigateur pleine : fais une sauvegarde puis retire d’anciennes séances.'); }
  globalThis.dispatchEvent?.(new CustomEvent('appli-enregistree', { detail: info }));   // la montre et les autres appareils suivent, si c'est demandé
  if (!demande) { demande = true; navigator.storage?.persist?.().catch(() => {}); }   // demande au navigateur de ne pas effacer ces données tout seul
}
// Fichier de sauvegarde : sans les liens personnels des athlètes, qui donnent accès à leur programme.
export const sauvegarde = () => JSON.stringify({ ...etat, coach: { ...etat.coach, athletes: etat.coach.athletes.map(({ lien, ...a }) => a) } });
// Sauvegarde restaurée à la place de tout. Les liens personnels d'ici restent. Le programme d'un coach n'est suivi que s'il s'agit de la même personne, et il est alors relu en entier.
export function remplacer(o) {
  const vieux = etat, liens = new Map(etat.coach.athletes.map((a) => [a.id, a.lien])), qui = etat.moi.athlete?.id; etat = verifierEtat(o);
  for (const a of etat.coach.athletes) if (liens.get(a.id)) a.lien = liens.get(a.id);
  try { sauver({ sansAbsences: true }); } catch (e) { etat = vieux; throw e; }
  const lu = recu.lire(); const neuf = etat.moi.athlete?.id; if (lu) recu.ecrire(!neuf || (qui && neuf !== qui) ? null : { ...lu, maj: '' });
}
// Sauvegarde utilisée pour retrouver ce qui manque : rien de ce qui est ici ne change. « retrouves » : ces fiches sont anciennes, une version plus récente sur un autre appareil garde la main.
export function ajouterManquants(o) {
  const v = verifierEtat(o), vieux = structuredClone(etat), C = etat.coach, m = etat.moi, b = { athletes: 0, seances: 0, notes: 0 }, retrouves = ['g', 'n', ...Object.keys(v.avatar || {}).map((i) => 'x:' + i)];
  const mettre = (ici, l) => { const vus = new Map(ici.map((s) => [s.id, s])); for (const s of l) { const x = vus.get(s.id); if (!x) { ici.push(s); b.seances++; retrouves.push('s:' + s.id, 'r:' + s.id, 'i:' + s.id); } else if (s.retour && !x.retour) { x.retour = recaler(s.retour, s, x); b.notes++; retrouves.push('r:' + s.id); } } };
  for (const a of v.coach.athletes) if (!athlete(a.id)) { C.athletes.push({ ...a, moi: a.moi && !C.athletes.some((x) => x.moi) }); b.athletes++; retrouves.push('a:' + a.id, 'v:' + a.id, 'p:' + a.id); }
  mettre(C.seances, v.coach.seances); C.nom ||= v.coach.nom; etat.progres = { ...v.progres, ...etat.progres }; etat.avatar = unirTous(v.avatar, etat.avatar);
  if (v.moi.athlete && !m.athlete) Object.assign(m, { athlete: v.moi.athlete, coach: v.moi.coach, allures: v.moi.allures }); if (v.moi.athlete?.id === m.athlete?.id) mettre(m.seances, v.moi.seances);
  try { sauver({ sansAbsences: true, retrouves }); } catch (e) { etat = vieux; throw e; } return b;
}
export const poser = (coach, progres, avatar = etat.avatar) => { const vieux = etat; etat = { ...etat, coach, progres, avatar }; try { sauver({ commun: true }); } catch (e) { etat = vieux; throw e; } };   // reçu d'un autre appareil
export const surChangement = (f) => addEventListener('storage', (e) => { if (e.key === CLE) { charger(); f(); } });   // autre onglet ouvert

export const cle = { lire: () => localStorage.getItem(CLE_INTERVALS) || '', ecrire: (k) => k ? localStorage.setItem(CLE_INTERVALS, k) : localStorage.removeItem(CLE_INTERVALS) };
export const planSuivi = { lire: () => { try { const p = JSON.parse(localStorage.getItem(CLE_PLAN)); return p?.cle && p.athlete ? p : null; } catch { return null; } }, ecrire: (p) => p ? localStorage.setItem(CLE_PLAN, JSON.stringify(p)) : localStorage.removeItem(CLE_PLAN) };
const rangement = (nom, rien) => ({ lire: () => { try { return JSON.parse(localStorage.getItem(nom)) || rien(); } catch { return rien(); } }, ecrire: (r) => (r ? localStorage.setItem(nom, JSON.stringify(r)) : localStorage.removeItem(nom)) });
export const appareils = rangement(CLE_APPAREILS, () => ({})), cleEnvoi = rangement(CLE_ENVOI, () => ({})), recu = rangement(CLE_RECU, () => null), attenteJournal = rangement(CLE_A_NOTER, () => null), repos = rangement('appli-sport-repos', () => null), tenueExos = rangement('appli-sport-tenue-exos', () => null), courues = rangement('appli-sport-courues', () => null);   // appareils reliés ; dépôt des programmes ; programme reçu d'un coach ; changement pas encore au journal ; repos en cours pendant une séance ; courses lues chez Intervals
// Ce que le journal des appareils doit encore noter. Écrire null : c'est fait.
export const aNoter = { lire: () => { const a = attenteJournal.lire(); return manque ? (a ? { ...a, sansAbsences: true } : { relecture: true }) : a; }, ecrire: (r) => { attenteJournal.ecrire(r); if (!r) manque = false; } };
export const athlete = (i) => etat.coach.athletes.find((a) => a.id === i) || null;
export const seance = (i) => etat.coach.seances.find((s) => s.id === i) || null;
// L'espace athlète montre mes propres séances de coach si je me suis désigné « c'est moi », sinon celles reçues par lien.
export function monEspace() {
  const a = etat.coach.athletes.find((x) => x.moi);
  return a ? { direct: true, athlete: { id: a.id, prenom: a.nom }, coach: '', allures: a.allures, seances: etat.coach.seances.filter((s) => s.athlete === a.id) } : { direct: false, ...etat.moi };
}
