// Montre à jour toute seule : dès qu'une course à venir change, elle repart vers Intervals. Seulement pour les athlètes où c'est activé, avec la clé gardée sur cet appareil.
import { fenetre, message } from './commun.js';
import { nomSeance } from './course.js';
import { Intervals, empreinte, etatEnvoi } from './intervals.js';
import { athlete, cle, etat, sauver, seance } from './stockage.js';
import { aujourdhui, h, jourTexte } from './outils.js';

export const aEnvoyer = (a, seances = etat.coach.seances, jour = aujourdhui()) => seances.filter((s) => s.athlete === a.id && s.sport === 'course' && s.date >= jour && !s.retour?.fait && etatEnvoi(s, a.allures, a.intervals) !== 'envoyee').sort((x, y) => x.date.localeCompare(y.date));

// Une séance qui n'est pas de l'appli occupe déjà ce jour-là : on demande, on ne décide pas.
export const demanderConflit = (s, l, allures) => new Promise((oui) => {
  let r = null; const f = fenetre('Déjà une course ce jour-là', [h('p', {}, `Sur Intervals, le ${jourTexte(s.date)} : ${l.map((x) => `« ${x.name || 'sans nom'} »`).join(' et ')}. Tu veux y mettre « ${nomSeance(s, allures)} ».`), h('div', { class: 'grands' }, l.slice(0, 3).map((x) => h('button', { class: 'principal', onclick: () => { r = { remplacer: x.id }; f.fermer(); } }, `Remplacer « ${x.name || 'sans nom'} »`)), h('button', { onclick: () => { r = { ajouter: true }; f.fermer(); } }, 'Ajouter en plus'))], { fermee: () => oui(r) });
});
const bloquante = (e) => !!e.reseau || [401, 403, 429].includes(e.statut);   // inutile de continuer avec les suivantes
// Envoie une liste, une par une. suivi(s, etat, erreur) : 'envoi', 'ok', 'erreur', 'attente'. Renvoie le nombre envoyé.
// Un seul envoi à la fois sur l'appareil : le suivant attend, sinon une même séance pourrait être créée deux fois.
let file = Promise.resolve();
export function envoyerListe(...x) { const n = file.then(() => envoyerUneAUne(...x)); file = n.catch(() => {}); return n; }
async function envoyerUneAUne(a, l, suivi = () => {}) {
  if (!l.length) return 0; const api = new Intervals(cle.lire()), jours = l.map((s) => s.date).sort(), compte = a.intervals; let ok = 0, premiere = null;
  const prevues = await api.prevues(compte, jours[0], jours.at(-1));
  for (const x of l) {
    const s = seance(x.id); if (!s) continue; suivi(s, 'envoi');
    try {
      const allures = athlete(a.id)?.allures || a.allures; let envoi = await api.envoyer(compte, s, allures, { prevues });
      if (envoi.conflit) { const choix = await demanderConflit(s, envoi.conflit, allures); if (!choix) { suivi(s, 'attente'); refusees.add(s.id); continue; } envoi = await api.envoyer(compte, s, allures, { prevues, ...choix }); }
      const actuelle = seance(s.id); if (actuelle) actuelle.intervals = envoi; sauver(); ok++; suivi(s, 'ok');
    } catch (e) { suivi(s, 'erreur', e); premiere ||= e; if (bloquante(e)) break; }
  }
  if (!ok && premiere) throw premiere; return ok;
}
const refusees = new Set();   // conflit laissé en attente : on ne repose pas la question avant la prochaine ouverture
const ratees = new Set(), version = (s, allures) => { try { return `${s.id} ${empreinte(s, allures)}`; } catch { return `${s.id} sans allure`; } };   // refusée par Intervals, ou allure manquante : on réessaie quand la séance ou les allures changent

let avant = () => Promise.resolve(true), enCours = false, encore = false, minuterie, derniereErreur = '', cleRefusee = '';
const occupe = () => document.querySelector('dialog[open]') || /\/faire\//.test(location.hash);
// seul : personne n'a rien fait. Une clé refusée n'est alors pas réessayée.
export async function synchroniser(seul = false) {
  const k = cle.lire(); if (seul && k === cleRefusee) return; if (enCours) { encore = true; return; } if (!k || navigator.onLine === false) return;
  const chercher = () => etat.coach.athletes.filter((a) => a.auto && a.intervals).map((a) => [a, aEnvoyer(a).filter((s) => !refusees.has(s.id) && !ratees.has(version(s, a.allures)))]).filter(([, l]) => l.length); if (!chercher().length) return;
  if (occupe()) return planifier(5000, seul);
  enCours = true; encore = false; let ok = 0, ko = 0, choix = 0, premiere = null;
  const agir = async () => {   // un athlète en erreur ne retient pas les suivants, sauf si Intervals ne répond plus
    if (!(await avant())) { encore = true; return; } const travail = chercher(); let souci = null;   // appareils reliés : on part de la version commune
    for (const [a, l] of travail) try { ok += await envoyerListe(a, l, (s, e, err) => { if (e === 'attente') choix++; if (e !== 'erreur') return; ko++; premiere ||= err; if (!bloquante(err)) ratees.add(version(s, a.allures)); }); if (premiere && (premiere.reseau || [401, 429].includes(premiere.statut))) break; } catch (e) { souci ||= e; if (e.reseau || [401, 429].includes(e.statut)) break; }
    souci ||= premiere; if (souci) throw souci;
  };
  const restees = (dedans) => etat.coach.athletes.filter((a) => a.auto && a.intervals).flatMap((a) => aEnvoyer(a).filter((s) => dedans(s, a)).map((s) => nomSeance(s, a.allures)));   // cette fois ou avant : la montre n'est pas à jour tant qu'il en reste
  try { if (navigator.locks) await navigator.locks.request('coach-sport-montre', { ifAvailable: true }, (v) => v && agir()); else await agir(); derniereErreur = cleRefusee = ''; const reste = ok ? restees((s, a) => ratees.has(version(s, a.allures))) : []; choix = ok ? restees((s) => refusees.has(s.id)).length : 0; if (reste.length) message(`${ok} course${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}, mais ${reste.length} toujours pas sur la montre : ${reste.slice(0, 3).map((x) => `« ${x} »`).join(', ')}${reste.length > 3 ? '…' : ''}. Pour réessayer : agenda, « Envoyer les courses à la montre ».`, true); else if (ok) message(choix ? `${ok} course${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}, ${choix} encore à choisir.` : `Montre à jour : ${ok} course${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}.`); } catch (e) { const dit = `${ok ? `${ok} course${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}, mais la montre n’est pas à jour` : 'Montre pas à jour'}${ko > 1 ? ` (${ko} en échec)` : ''}. ${e.message}`; if (ok || e.message !== derniereErreur) message(dit, true); derniereErreur = e.message; if (e.statut === 401) cleRefusee = k; if (e.reseau || e.statut === 429) planifier(120000); }
  enCours = false; if (ok) dispatchEvent(new Event('montre-a-jour')); if (encore) planifier();
}
export function planifier(delai = 1500, seul = false) { clearTimeout(minuterie); minuterie = setTimeout(() => synchroniser(seul), delai); }
export function demarrerSynchro(attendre = avant) {
  avant = attendre;
  addEventListener('appli-enregistree', () => { if (!enCours) { planifier(); } else encore = true; });
  addEventListener('online', () => planifier(1500, true)); document.addEventListener('visibilitychange', () => { if (!document.hidden) planifier(); }); planifier(2500, true);
}
