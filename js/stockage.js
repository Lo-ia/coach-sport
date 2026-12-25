// Données gardées dans le navigateur de l'appareil. La clé Intervals et celle du plan suivi sont rangées à part : jamais dans une sauvegarde.
import { completer } from './course.js';
import { verifierAllures, verifierRetour, verifierSeance, verifierTests } from './seances.js';
import { id } from './outils.js';
import { verifierProgres } from './parcours.js';

const CLE = 'appli-sport-v1', CLE_INTERVALS = 'appli-sport-intervals', CLE_PLAN = 'appli-sport-plan', CLE_APPAREILS = 'appli-sport-appareils', CLE_ENVOI = 'appli-sport-envoi', CLE_RECU = 'appli-sport-recu';
const vide = () => ({ v: 1, espace: '', coach: { nom: '', athletes: [], seances: [], choisi: '' }, moi: { athlete: null, coach: '', allures: {}, seances: [] }, progres: {} });
const t = (x, n) => String(x ?? '').slice(0, n);

export function verifierEtat(o) {
  if (o?.v !== 1 || !o.coach || !o.moi) throw new Error('Ce fichier n’est pas une sauvegarde de l’appli.');
  let ecartees = 0; const garder = (l, f) => (Array.isArray(l) ? l : []).flatMap((x) => { try { return [f(x)]; } catch { ecartees++; return []; } });   // une séance illisible n'emporte pas les autres
  const avecRetour = (s) => { const q = verifierSeance(s), r = verifierRetour(s.retour); if (r) q.retour = r; return q; };
  const athletes = (o.coach.athletes || []).map((a) => [a, verifierTests(a.tests, a.chrono5)]).map(([a, tests]) => ({ id: t(a.id, 40) || id(), nom: t(a.nom, 60) || 'Sans nom', notes: t(a.notes, 2000), objectif: t(a.objectif, 300), moi: !!a.moi, tests, allures: completer(verifierAllures(a.allures), tests.at(-1)), auto: !!a.auto, ...(/^[\w-]{43}$/.test(a.lien) ? { lien: a.lien } : {}), ...(a.plan?.maj && a.plan.base ? { plan: { maj: t(a.plan.maj, 30), allures: t(a.plan.allures, 20), objectif: t(a.plan.objectif, 20), base: Object.fromEntries(Object.entries(a.plan.base).slice(0, 400).map(([k, v]) => [t(k, 40), t(v, 20)])) } } : {}), intervals: /^i?\d+$/.test(a.intervals) ? String(a.intervals) : '' }));
  const seances = garder(o.coach.seances, (s) => { const q = { ...avecRetour(s), athlete: t(s.athlete, 40) }; if (s.intervals?.id) q.intervals = { id: s.intervals.id, athlete: t(s.intervals.athlete, 20), empreinte: t(s.intervals.empreinte, 20), le: t(s.intervals.le, 30) }; return q; });
  const m = o.moi, moi = { athlete: m.athlete?.id ? { id: t(m.athlete.id, 40), prenom: t(m.athlete.prenom, 60) } : null, coach: t(m.coach, 60), allures: completer(verifierAllures(m.allures)), seances: garder(m.seances, avecRetour) };
  verifierEtat.ecartees = ecartees; return { v: 1, espace: ['coach', 'athlete'].includes(o.espace) ? o.espace : '', coach: { nom: t(o.coach.nom, 60), athletes, seances: seances.filter((s) => athletes.some((a) => a.id === s.athlete)), choisi: t(o.coach.choisi, 40) }, moi, progres: verifierProgres(o.progres) };
}

export let etat = vide();
export let alerte = '';
export function charger() {
  const brut = localStorage.getItem(CLE); if (!brut) { etat = vide(); return; }
  const copie = () => { try { localStorage.setItem(`${CLE}-abime`, brut); } catch { /* mémoire pleine : l'original reste en place jusqu'au prochain enregistrement */ } };
  try { etat = verifierEtat(JSON.parse(brut)); const n = verifierEtat.ecartees; alerte = n ? `${n} séance(s) illisible(s) mise(s) de côté. Une copie est gardée.` : ''; if (n) copie(); } catch (e) {
    // Données illisibles : on en garde une copie avant de repartir, rien n'est perdu.
    copie(); etat = vide(); alerte = `Les données de cet appareil n’ont pas pu être relues (${e.message}). Une copie est gardée.`;
  }
}
let demande = false;
// info : ce qui explique le changement (plan suivi, sauvegarde restaurée, autre appareil), pour appareils.js
export function sauver(info = null) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { throw new Error('Mémoire du navigateur pleine : fais une sauvegarde puis retire d’anciennes séances.'); }
  globalThis.dispatchEvent?.(new CustomEvent('appli-enregistree', { detail: info }));   // la montre et les autres appareils suivent, si c'est demandé
  if (!demande) { demande = true; navigator.storage?.persist?.().catch(() => {}); }   // demande au navigateur de ne pas effacer ces données tout seul
}
export const remplacer = (o) => { etat = verifierEtat(o); sauver({ sansAbsences: true }); };
export const poser = (coach, progres) => { etat = { ...etat, coach, progres }; sauver({ commun: true }); };   // reçu d'un autre appareil
export const surChangement = (f) => addEventListener('storage', (e) => { if (e.key === CLE) { charger(); f(); } });   // autre onglet ouvert

export const cle = { lire: () => localStorage.getItem(CLE_INTERVALS) || '', ecrire: (k) => k ? localStorage.setItem(CLE_INTERVALS, k) : localStorage.removeItem(CLE_INTERVALS) };
export const planSuivi = { lire: () => { try { const p = JSON.parse(localStorage.getItem(CLE_PLAN)); return p?.cle && p.athlete ? p : null; } catch { return null; } }, ecrire: (p) => p ? localStorage.setItem(CLE_PLAN, JSON.stringify(p)) : localStorage.removeItem(CLE_PLAN) };
const rangement = (nom, rien) => ({ lire: () => { try { return JSON.parse(localStorage.getItem(nom)) || rien(); } catch { return rien(); } }, ecrire: (r) => (r ? localStorage.setItem(nom, JSON.stringify(r)) : localStorage.removeItem(nom)) });
export const appareils = rangement(CLE_APPAREILS, () => ({})), cleEnvoi = rangement(CLE_ENVOI, () => ({})), recu = rangement(CLE_RECU, () => null);   // appareils reliés ; dépôt des programmes ; programme reçu d'un coach
export const athlete = (i) => etat.coach.athletes.find((a) => a.id === i) || null;
export const seance = (i) => etat.coach.seances.find((s) => s.id === i) || null;
// L'espace athlète montre mes propres séances de coach si je me suis désigné « c'est moi », sinon celles reçues par lien.
export function monEspace() {
  const a = etat.coach.athletes.find((x) => x.moi);
  return a ? { direct: true, athlete: { id: a.id, prenom: a.nom }, coach: '', allures: a.allures, seances: etat.coach.seances.filter((s) => s.athlete === a.id) } : { direct: false, ...etat.moi };
}
