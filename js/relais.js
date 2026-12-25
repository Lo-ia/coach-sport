// Un seul lien par athlète : son programme est déposé CHIFFRÉ dans un dépôt public à part, puis relu par son appli à chaque ouverture.
// Côté athlète : rien à régler. Côté coach : une clé GitHub limitée à ce seul dépôt, gardée sur l'appareil. Sans la clé du lien, le fichier est illisible.
import { message } from './commun.js';
import { geler } from './course.js';
import { decoder, paquetSeances, verifierPaquet } from './partage.js';
import { bilanPlan, chiffrer, commencee, nomFichier, nouvelleCle, occupe, ouvrirTexte } from './suivi.js';
import { athlete, cleEnvoi, etat, recu, sauver } from './stockage.js';
import { aujourdhui, lundiDe, plusJours } from './outils.js';

export const DEPOT = 'Lo-ia/coach-sport-plans';
const API = `https://api.github.com/repos/${DEPOT}/contents/`, BRUT = `https://raw.githubusercontent.com/${DEPOT}/main/`;
export const lireCleAthlete = (t) => /^(?:.*#\/recevoir\/)?a-([\w-]{43})$/s.exec(String(t || '').trim())?.[1] || null;
export const lienAthlete = (a, base) => `${base}#/recevoir/a-${a.lien}`;
async function ouvrir(texte, cle) {
  let p; try { p = await decoder(await ouvrirTexte(texte, cle, 'coach-sport-plan-1')); } catch { throw new Error('Tes séances n’ont pas pu être ouvertes avec ce lien.'); }
  p = verifierPaquet(p); if (p.type !== 'seances' || !p.maj) throw new Error('Ce programme est incomplet.'); return p;
}

// ---------- Coach : dépôt ----------
const hache = (o) => { const t = JSON.stringify(o); let a = 5381; for (let i = 0; i < t.length; i++) a = ((a * 33) ^ t.charCodeAt(i)) >>> 0; return a.toString(36); };
// Depuis la semaine dernière, jusqu'au bout. Pas d'objectif, ni de notes du coach, ni de compte Intervals dedans.
export function programme(a, jour = aujourdhui()) { const du = plusJours(lundiDe(jour), -7), l = etat.coach.seances.filter((s) => s.athlete === a.id && s.date >= du).sort((x, y) => (x.date + x.heure + x.id < y.date + y.heure + y.id ? -1 : 1)).slice(0, 400); return verifierPaquet(paquetSeances(a, l, etat.coach.nom, du)); }
const contenu = ({ maj, ...p }) => hache(p), depots = () => cleEnvoi.lire().depots || {}, noterDepot = (i, d) => { const r = cleEnvoi.lire(); cleEnvoi.ecrire({ ...r, depots: { ...r.depots, [i]: d } }); };
export const etatDepot = (a) => { const d = depots()[a.id]; return !a.lien ? '' : d?.lien === a.lien && d.h === contenu(programme(a)) ? 'fait' : 'attente'; };
export const dernierDepot = (a) => depots()[a.id]?.le || '';
async function github(chemin, o = {}, jeton = cleEnvoi.lire().jeton) {
  let r; try { r = await fetch(chemin, { ...o, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${jeton}`, ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch { throw Object.assign(new Error('GitHub ne répond pas : vérifie ta connexion internet.'), { reseau: true }); }
  if (r.ok || r.status === 404) return r;
  throw Object.assign(new Error({ 401: 'Clé GitHub refusée ou expirée : refais-en une dans les réglages.', 403: 'Cette clé GitHub n’a pas le droit d’écrire dans le dépôt des programmes.' }[r.status] || `GitHub a répondu « erreur ${r.status} ».`), { statut: r.status });
}
export async function verifierJeton(jeton) {
  if (!/^[\x21-\x7e]{20,300}$/.test(jeton)) throw new Error('Cette clé est incomplète : recopie-la depuis GitHub.'); const r = await github(API.replace(/\/contents\/$/, ''), {}, jeton);
  if (!r.ok) throw new Error('Cette clé ne voit pas le dépôt des programmes.'); if (!(await r.json()).permissions?.push) throw new Error('Cette clé peut lire mais pas écrire : il lui faut « Contents : Read and write ».');
}
const enTexte = (t) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
export async function deposer(a) {
  for (let essai = 0; ; essai++) {
    const p = programme(a), url = API + (await nomFichier(a.lien)).replace('plans/', ''), r = await github(url); let sha, avant = null;
    if (r.ok) { const f = await r.json(); sha = f.sha; try { avant = await ouvrir(enTexte(f.content), a.lien); } catch { /* fichier illisible : on le remplace */ } }
    const h = contenu(p), fini = (le) => { noterDepot(a.id, { h, le, lien: a.lien }); return true; }; if (avant && contenu(avant) === h) return fini(avant.maj);   // déjà déposé, par exemple par l'autre appareil
    const maj = new Date(Math.max(Date.now(), avant ? Date.parse(avant.maj) + 1 : 0)).toISOString();
    try { const q = await github(url, { method: 'PUT', body: JSON.stringify({ message: 'Programme mis à jour', content: btoa(await chiffrer({ ...p, maj }, a.lien)), ...(sha ? { sha } : {}) }) }); if (q.status === 404) throw new Error('Cette clé GitHub n’a pas le droit d’écrire dans le dépôt des programmes.'); return fini(maj); } catch (e) { if (![409, 422].includes(e.statut) || essai > 1) throw e; }   // l'autre appareil a écrit entre-temps : on relit
  }
}
// Premier envoi : crée la clé du lien, dépose, et ne garde la clé que si le dépôt a réussi.
export async function creerLien(a) { if (a.lien) return deposer(a); const lien = nouvelleCle(); await deposer({ ...a, lien }); const x = athlete(a.id); if (x) { x.lien = lien; sauver(); } return true; }

let avant = () => Promise.resolve(true), enCours = false, minuterie = 0, derniereErreur = '';
async function deposerTout() {
  if (enCours) return planifier(3000); const chercher = () => (cleEnvoi.lire().jeton ? etat.coach.athletes.filter((a) => etatDepot(a) === 'attente') : []); if (!chercher().length || navigator.onLine === false) return; if (occupe()) return planifier(5000);
  enCours = true; const faits = [];
  try { if (!(await avant())) { planifier(5000); return; } for (const a of chercher()) { await deposer(a); faits.push(a.nom); } derniereErreur = ''; } catch (e) { if (e.message !== derniereErreur) message(`Programme pas encore envoyé. ${e.message}`, true); derniereErreur = e.message; } finally { enCours = false; }
  if (faits.length) { message(`Programme envoyé : ${faits.join(', ')}.`); dispatchEvent(new Event('programme-depose')); }
}
// On attend quelques secondes après le dernier changement : l'athlète ne voit pas un programme à moitié fait.
function planifier(delai = 10000) { clearTimeout(minuterie); minuterie = setTimeout(deposerTout, delai); }

// ---------- Athlète : lecture ----------
export async function chercherProgramme(cle, frais = false) {
  const nom = (await nomFichier(cle)).replace('plans/', ''); let r = null;
  if (frais) try { r = await fetch(API + nom, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } }); } catch { /* on essaie l'autre adresse */ }   // toute dernière version, nombre de lectures limité par heure
  if (!r?.ok) try { r = await fetch(`${BRUT}${nom}?v=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' }); } catch { throw new Error('Pas de connexion : tes séances seront vérifiées plus tard.'); }
  if (!r.ok) throw new Error(r.status === 404 ? 'Ce programme n’est plus en ligne : demande un nouveau lien à ton coach.' : 'Le site ne répond pas : réessaie plus tard.'); return ouvrir(await r.text(), cle);
}
// Le coach décide des séances à venir. Passées, commencées ou faites : jamais touchées.
export function fusionnerCoach(anciennes, p, jour = aujourdhui()) {
  const ici = new Map(anciennes.map((s) => [s.id, s])), prevues = new Set(p.seances.map((s) => s.id)), b = { changees: 0, ajoutees: 0, retirees: 0, gardees: 0, surIntervals: 0 }, texte = ({ retour, ...s }) => JSON.stringify(s);
  for (const s of p.seances) { const x = ici.get(s.id); if (!x) { ici.set(s.id, s); b.ajoutees++; } else if (!commencee(x) && x.date >= jour && texte(x) !== texte(s)) { ici.set(s.id, { ...s, ...(x.retour ? { retour: x.retour } : {}) }); b.changees++; } }
  for (const x of anciennes) if (!prevues.has(x.id) && x.date >= jour && !commencee(x)) { ici.delete(x.id); b.retirees++; }
  return { bilan: b, seances: [...ici.values()].sort((x, y) => x.date.localeCompare(y.date)) };
}
export function appliquerProgramme(m, p, jour = aujourdhui()) {
  const allures = !!m.seances.length && JSON.stringify(m.allures) !== JSON.stringify(p.allures); if (allures) m.seances.forEach((s) => { if (s.sport === 'course' && (s.date < jour || s.retour?.fait)) s.blocs = geler(s.blocs, m.allures); });
  const { bilan, seances } = fusionnerCoach(m.seances, p, jour); Object.assign(m, { athlete: p.athlete, coach: p.coach, allures: p.allures, seances }); return { ...bilan, allures };
}
let lecture = false, dernier = 0, rafraichir = () => {};
export async function relire(demande = false) {
  const lu = recu.lire(); if (!lu || etat.coach.athletes.some((a) => a.moi)) return ''; if (lecture) return demande ? 'Vérification déjà en cours.' : ''; if (!demande && (navigator.onLine === false || Date.now() - dernier < 300000)) return '';
  lecture = true;
  try {
    const p = await chercherProgramme(lu.cle, demande); if (recu.lire()?.cle !== lu.cle) return ''; dernier = Date.now(); const vu = new Date().toISOString(); if (p.maj <= lu.maj) { recu.ecrire({ ...lu, vu }); return 'Tes séances sont à jour.'; }
    if (occupe() && !demande) { dernier = 0; setTimeout(verifier, 30000); return ''; }
    const dit = bilanPlan(appliquerProgramme(etat.moi, p)).replace('Plan mis', 'Programme mis'); sauver(); recu.ecrire({ cle: lu.cle, maj: p.maj, vu }); rafraichir(); return dit || 'Tes séances sont à jour.';
  } finally { lecture = false; }
}
const verifier = () => relire().then((dit) => { if (/^Programme mis/.test(dit)) message(dit); }).catch((e) => console.warn('Séances non vérifiées', e.message));
export function demarrerRelais(dessiner, attendre = avant) {
  rafraichir = dessiner; avant = attendre; setTimeout(verifier, 800); planifier(4000);
  addEventListener('appli-enregistree', () => planifier()); addEventListener('online', () => { verifier(); planifier(3000); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { verifier(); planifier(3000); } });
}
