// Plan suivi à distance : le plan d'une personne est déposé CHIFFRÉ à côté de l'appli, et relu à chaque ouverture.
// La clé n'est que dans le lien personnel (après « # », jamais envoyée) puis dans ce navigateur : sans elle, le fichier public est illisible.
import { message } from './commun.js';
import { degeler } from './course.js';
import { brouillon } from './editeur.js';
import { coder, decoder, verifierPaquet, versOctets, versTexte } from './partage.js';
import { verifierSeance } from './seances.js';
import { athlete, etat, planSuivi, sauver } from './stockage.js';
import { changerAllures, dernierTest } from './vma.js';
import { aujourdhui } from './outils.js';

// ---------- Fichier chiffré (AES-GCM : un fichier modifié par quelqu'un d'autre est refusé) ----------
const octets = (t) => new TextEncoder().encode(t), ETIQUETTE = 'coach-sport-plan-1';
const cleAes = (cle, usage) => crypto.subtle.importKey('raw', versOctets(cle), 'AES-GCM', false, [usage]);
export const nouvelleCle = () => versTexte(crypto.getRandomValues(new Uint8Array(32)));
export const lireCle = (t) => /^(?:.*#\/recevoir\/)?([\w-]{43})$/s.exec(String(t || '').trim())?.[1] || null;
export const nomFichier = async (cle) => `plans/${[...new Uint8Array(await crypto.subtle.digest('SHA-256', octets('nom ' + cle)))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('')}.txt`;
export async function chiffrerTexte(texte, cle, etiquette) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: octets(etiquette) }, await cleAes(cle, 'encrypt'), octets(texte)));
  const o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return versTexte(o);
}
export async function ouvrirTexte(texte, cle, etiquette) { const o = versOctets(texte.trim()); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.subarray(0, 12), additionalData: octets(etiquette) }, await cleAes(cle, 'decrypt'), o.subarray(12))); }
export const chiffrer = async (paquet, cle) => chiffrerTexte(await coder({ ...paquet, v: 1 }), cle, ETIQUETTE);
export async function dechiffrer(texte, cle) {
  let clair; try { clair = await ouvrirTexte(texte, cle, ETIQUETTE); } catch { throw new Error('Ton plan n’a pas pu être ouvert avec ce lien.'); }
  const p = verifierPaquet(await decoder(clair)); if (p.type !== 'programme' || !p.maj || !p.seances.length) throw new Error('Ce plan est incomplet.'); return p;
}
export async function chercher(cle) {
  let r; try { r = await fetch(`./${await nomFichier(cle)}?v=${Date.now()}`, { cache: 'no-store' }); } catch { throw new Error('Pas de connexion : ton plan sera vérifié plus tard.'); }
  if (!r.ok) throw new Error(r.status === 404 ? 'Ce plan n’est plus en ligne.' : 'Le site ne répond pas : réessaie plus tard.'); return dechiffrer(await r.text(), cle);
}

// ---------- Ce qui a changé, et ce qu'on ne touche jamais ----------
const hache = (o) => { const t = JSON.stringify(o); let a = 5381; for (let i = 0; i < t.length; i++) a = ((a * 33) ^ t.charCodeAt(i)) >>> 0; return a.toString(36); };
export const marque = (x) => { const s = verifierSeance(x); return hache([s.sport, s.date, s.heure, s.titre, s.note, s.prioritaire, s.sport === 'course' ? degeler(s.blocs) : s.blocs]); };
// Repères gardés avec l'athlète : l'état du plan à la dernière lecture. Ils disent si une séance a été modifiée ici ou dans le plan.
export const reperes = (p) => ({ maj: p.maj, allures: hache(p.allures), objectif: hache(p.objectif), base: Object.fromEntries(p.seances.map((s) => [s.id, marque(s)])) });
export const commencee = (s) => !!s.retour?.fait || Object.values(s.retour?.series || {}).some((l) => l?.some((q) => q?.fait));
export function fusionnerPlan(anciennes, p, base, jour) {
  const ici = new Map(anciennes.map((s) => [s.id, s])), prevues = new Set(p.seances.map((s) => s.id)), bilan = { changees: 0, ajoutees: 0, retirees: 0, gardees: 0, surIntervals: 0 }, avant = (i) => (Object.hasOwn(base, i) ? base[i] : null);
  for (const s of p.seances) {
    const x = ici.get(s.id); if (s.date < jour || (x && commencee(x))) continue;
    if (!x) { if (avant(s.id) === null) { ici.set(s.id, s); bilan.ajoutees++; } continue; }   // absente alors qu'elle était au plan : supprimée ici, elle ne revient pas
    const m = marque(x), n = marque(s); if (m === n) continue;
    if (m !== avant(s.id)) { if (n !== avant(s.id)) bilan.gardees++; continue; }   // modifiée ici : la version d'ici reste
    ici.set(s.id, { ...s, ...(x.retour ? { retour: x.retour } : {}), ...(x.intervals ? { intervals: x.intervals } : {}) }); bilan.changees++;
  }
  for (const x of anciennes) if (avant(x.id) !== null && !prevues.has(x.id) && x.date >= jour && !commencee(x) && marque(x) === avant(x.id)) { ici.delete(x.id); bilan.retirees++; if (x.intervals) bilan.surIntervals++; }
  return { bilan, seances: [...ici.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}
export function appliquer(a, p, jour = aujourdhui()) {
  const r = reperes(p), { base } = a.plan; let allures = false;
  if (r.allures !== a.plan.allures && (dernierTest(a)?.le || '') <= (p.tests.at(-1)?.le || '')) {   // un test noté ici, plus récent que le plan, garde la main
    const vus = new Set(p.tests.map((t) => JSON.stringify([t.m, t.s, t.le]))); a.tests = [...(a.tests || []).filter((t) => !vus.has(JSON.stringify([t.m, t.s, t.le]))), ...p.tests].sort((x, y) => x.le.localeCompare(y.le)).slice(-30);
    changerAllures(a, p.allures, etat.coach.seances, jour); allures = true;
  }
  if (r.objectif !== a.plan.objectif) a.objectif = p.objectif;
  const { bilan, seances } = fusionnerPlan(etat.coach.seances.filter((s) => s.athlete === a.id), p, base, jour);
  etat.coach.seances = [...etat.coach.seances.filter((s) => s.athlete !== a.id), ...seances.map((s) => ({ ...s, athlete: a.id }))]; a.plan = r; return { ...bilan, allures };
}
export function bilanPlan(b) {
  const n = (x, un, plusieurs = un + 's') => x && `${x} ${x > 1 ? plusieurs : un}`, l = [n(b.changees, 'séance changée', 'séances changées'), n(b.ajoutees, 'séance ajoutée', 'séances ajoutées'), n(b.retirees, 'séance retirée', 'séances retirées'), b.allures && 'allures recalculées'].filter(Boolean);
  if (!l.length && !b.gardees) return ''; return `Plan mis à jour${l.length ? ` : ${l.join(', ')}` : ''}.${b.gardees ? ` Tes propres changements sont gardés (${b.gardees}).` : ''}${b.surIntervals ? ` ${n(b.surIntervals, 'séance retirée reste', 'séances retirées restent')} sur Intervals : à supprimer là-bas.` : ''}`;
}

// ---------- À chaque ouverture ----------
let enCours = false, dernier = 0, rafraichir = () => {}, confirmerSuivi = () => {}, avant = () => Promise.resolve();
export const occupe = () => !!brouillon?.change || !!document.querySelector('dialog[open]') || /\/(faire|modifier|coach\/(seance|athlete))\//.test(location.hash);
// demande : l'utilisateur a appuyé lui-même, il veut une réponse. Renvoie la phrase à montrer.
export async function actualiser(demande = false) {
  const lu = planSuivi.lire(); if (!lu) return ''; if (enCours) return demande ? 'Vérification déjà en cours.' : ''; if (!athlete(lu.athlete)) { planSuivi.ecrire(null); return ''; }
  if (!demande && (navigator.onLine === false || Date.now() - dernier < 600000)) return '';
  if (demande && brouillon?.change) throw new Error('Enregistre ou abandonne d’abord la séance que tu modifies.');
  enCours = true;
  try {
    const p = await chercher(lu.cle), a = athlete(lu.athlete); if (!a || planSuivi.lire()?.cle !== lu.cle) return ''; planSuivi.ecrire({ ...lu, vu: new Date().toISOString() }); dernier = Date.now();
    if (a.plan && p.maj <= a.plan.maj) return 'Ton plan est à jour.';
    if (!demande && occupe()) { dernier = 0; setTimeout(verifier, 60000); return ''; }   // jamais pendant une séance ou une saisie
    if (!a.plan) { confirmerSuivi(lu.cle); return ''; }   // sauvegarde d'avant le suivi : on redemande
    const dit = bilanPlan(appliquer(a, p)); sauver({ plan: p.maj }); rafraichir(); return dit || 'Ton plan est à jour.';
  } finally { enCours = false; }
}
const verifier = () => avant().then(() => actualiser()).then((dit) => { if (/^Plan mis/.test(dit)) message(dit); }).catch((e) => console.warn('Plan non vérifié', e));
export function demarrerSuivi(dessiner, confirmer, attendre = avant) {
  rafraichir = dessiner; confirmerSuivi = confirmer; avant = attendre; setTimeout(verifier, 800);
  addEventListener('online', verifier); document.addEventListener('visibilitychange', () => { if (!document.hidden) verifier(); });
}
