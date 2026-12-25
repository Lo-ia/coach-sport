// Montre à jour toute seule : dès qu'une course à venir change, elle repart vers Intervals. Seulement pour les athlètes où c'est activé, avec la clé gardée sur cet appareil.
import { fenetre, message } from './commun.js';
import { Intervals, etatEnvoi } from './intervals.js';
import { athlete, cle, etat, sauver, seance } from './stockage.js';
import { aujourdhui, h, jourTexte } from './outils.js';

export const aEnvoyer = (a, seances = etat.coach.seances, jour = aujourdhui()) => seances.filter((s) => s.athlete === a.id && s.sport === 'course' && s.date >= jour && !s.retour?.fait && etatEnvoi(s, a.allures, a.intervals) !== 'envoyee').sort((x, y) => x.date.localeCompare(y.date));

// Une séance qui n'est pas de l'appli occupe déjà ce jour-là : on demande, on ne décide pas.
export const demanderConflit = (s, l) => new Promise((oui) => {
  let r = null; const f = fenetre('Déjà une course ce jour-là', [h('p', {}, `Sur Intervals, le ${jourTexte(s.date)} : ${l.map((x) => `« ${x.name || 'sans nom'} »`).join(' et ')}. Tu veux y mettre « ${s.titre} ».`), h('div', { class: 'grands' }, l.slice(0, 3).map((x) => h('button', { class: 'principal', onclick: () => { r = { remplacer: x.id }; f.fermer(); } }, `Remplacer « ${x.name || 'sans nom'} »`)), h('button', { onclick: () => { r = { ajouter: true }; f.fermer(); } }, 'Ajouter en plus'))], { fermee: () => oui(r) });
});
// Envoie une liste, une par une. suivi(s, etat, erreur) : 'envoi', 'ok', 'erreur', 'attente'. Renvoie le nombre envoyé.
export async function envoyerListe(a, l, suivi = () => {}) {
  if (!l.length) return 0; const api = new Intervals(cle.lire()), jours = l.map((s) => s.date).sort(), compte = a.intervals; let ok = 0;
  const prevues = await api.prevues(compte, jours[0], jours.at(-1));
  for (const x of l) {
    const s = seance(x.id); if (!s) continue; suivi(s, 'envoi');
    try {
      const allures = athlete(a.id)?.allures || a.allures; let envoi = await api.envoyer(compte, s, allures, { prevues });
      if (envoi.conflit) { const choix = await demanderConflit(s, envoi.conflit); if (!choix) { suivi(s, 'attente'); refusees.add(s.id); continue; } envoi = await api.envoyer(compte, s, allures, { prevues, ...choix }); }
      const actuelle = seance(s.id); if (actuelle) actuelle.intervals = envoi; sauver(); ok++; suivi(s, 'ok');
    } catch (e) { suivi(s, 'erreur', e); if (!e.statut || [401, 403, 429].includes(e.statut)) { if (!ok) throw e; break; } }
  }
  return ok;
}
const refusees = new Set();   // conflit laissé en attente : on ne repose pas la question avant la prochaine ouverture

let enCours = false, encore = false, minuterie, derniereErreur = '';
const occupe = () => document.querySelector('dialog[open]') || /\/faire\//.test(location.hash);
export async function synchroniser() {
  if (enCours) { encore = true; return; } if (!cle.lire() || navigator.onLine === false) return;
  const travail = etat.coach.athletes.filter((a) => a.auto && a.intervals).map((a) => [a, aEnvoyer(a).filter((s) => !refusees.has(s.id))]).filter(([, l]) => l.length); if (!travail.length) return;
  if (occupe()) return planifier(5000);
  enCours = true; encore = false; let ok = 0;
  const agir = async () => { for (const [a, l] of travail) ok += await envoyerListe(a, l, (s, e) => { if (e === 'erreur') refusees.add(s.id); }); };
  try { if (navigator.locks) await navigator.locks.request('coach-sport-montre', { ifAvailable: true }, (v) => v && agir()); else await agir(); derniereErreur = ''; if (ok) message(`Montre à jour : ${ok} course${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}.`); } catch (e) { if (e.message !== derniereErreur) message(`Montre pas à jour. ${e.message}`, true); derniereErreur = e.message; }
  enCours = false; if (ok) dispatchEvent(new Event('montre-a-jour')); if (encore) planifier();
}
export function planifier(delai = 1500) { clearTimeout(minuterie); minuterie = setTimeout(synchroniser, delai); }
export function demarrerSynchro() {
  addEventListener('appli-enregistree', () => { if (!enCours) { planifier(); } else encore = true; });
  addEventListener('online', () => planifier()); document.addEventListener('visibilitychange', () => { if (!document.hidden) planifier(); }); planifier(2500);
}
