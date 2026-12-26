// Envoi des séances à l'athlète, et retour vers le coach, par un simple lien : tout est dans la partie après « # », que le navigateur n'envoie à aucun serveur.
import { completer } from './course.js';
import { dateValide } from './outils.js';
import { MAX_SEANCES, commencee, verifierAllures, verifierRetour, verifierSeance, verifierTests } from './seances.js';

export const versTexte = (o) => { let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const versOctets = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const passer = async (octets, flux) => new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(flux)).arrayBuffer());
export const LIMITE = 1500000, DEPLIE = 15000000;
// Ce que l'appli ne saurait pas relire n'est jamais envoyé.
export async function coder(o) {
  const clair = new TextEncoder().encode(JSON.stringify(o)), t = clair.length > DEPLIE ? null : versTexte(await passer(clair, new CompressionStream('deflate-raw')));
  if (!t || t.length > LIMITE) throw new Error('Trop de séances pour un seul envoi : retire d’anciennes séances.'); return t;
}
export async function decoder(t) {
  if (!/^[\w-]+$/.test(t) || t.length > LIMITE) throw new Error('Lien incomplet ou abîmé.');
  try {
    // Lecture par morceaux, avec une limite : un petit lien ne doit pas se déplier en fichier géant.
    const lecteur = new Blob([versOctets(t)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), morceaux = []; let n = 0;
    for (;;) { const { done, value } = await lecteur.read(); if (done) break; n += value.length; if (n > DEPLIE) { lecteur.cancel(); throw new Error('trop gros'); } morceaux.push(value); }
    return JSON.parse(await new Blob(morceaux).text());
  } catch { throw new Error('Lien incomplet ou abîmé.'); }
}

// Programme complet d'une personne qui se coache elle-même : pour le passer d'un appareil à l'autre. Il va dans l'espace coach et s'affiche aussi dans l'espace athlète.
export const paquetProgramme = (a, seances) => ({ ...paquetSeances(a, seances, '', seances.map((s) => s.date).sort()[0] || '', seances.map((s) => s.date).sort().at(-1) || ''), type: 'programme', objectif: a.objectif || '', tests: a.tests || [] });   // « maj » s'y ajoute pour un plan suivi (suivi.js)
const propre = ({ id, sport, date, heure, titre, note, prioritaire, blocs }) => ({ id, sport, date, heure, titre, note, prioritaire, blocs });
export const paquetSeances = (athlete, seances, coach = '', du = '', au = '') => ({ v: 1, type: 'seances', coach, du, au, athlete: { id: athlete.id, prenom: athlete.nom }, allures: athlete.allures || {}, seances: seances.map(propre) });
// Exercice présent deux fois dans la séance : le retour emporte aussi ce qui était demandé, pour que chaque charge retrouve sa place si le coach a réorganisé depuis.
const repetee = (s) => { const l = s.sport === 'muscu' ? s.blocs.flatMap((b) => b.exos.map((x) => x.exo || x.nom)) : []; return new Set(l).size < l.length; };
const blocsLus = (r) => { try { return r.blocs ? { blocs: verifierSeance({ id: 'x', sport: 'muscu', date: r.date, titre: 'x', blocs: r.blocs }).blocs } : {}; } catch { return {}; } };
export const paquetRetour = (athlete, seances) => ({ v: 1, type: 'retour', athlete: { id: athlete.id, prenom: athlete.prenom }, retours: seances.filter((s) => s.retour).map((s) => ({ id: s.id, date: s.date, titre: s.titre, retour: s.retour, ...(repetee(s) ? { blocs: s.blocs } : {}) })) });
const compter = (p) => { if ([p.seances, p.retours].some((l) => l?.length > MAX_SEANCES)) throw new Error(`Trop de séances d’un coup : ${MAX_SEANCES} au plus.`); };
export function verifierPaquet(p) {
  if (p?.v !== 1) throw new Error('Ce lien vient d’une autre version de l’appli.'); compter(p);
  const t = (x, n) => String(x ?? '').slice(0, n), athlete = { id: t(p.athlete?.id, 40), prenom: t(p.athlete?.prenom, 60) };
  if (p.type === 'seances' || p.type === 'programme') return { type: p.type, maj: /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(p.maj) ? p.maj : '', ...(p.type === 'programme' ? { objectif: t(p.objectif, 300), tests: verifierTests(p.tests, p.chrono5) } : {}), coach: t(p.coach, 60), du: dateValide(p.du) ? p.du : '', au: dateValide(p.au) ? p.au : '', athlete, allures: completer(verifierAllures(p.allures), verifierTests(p.tests, p.chrono5).at(-1)), seances: (Array.isArray(p.seances) ? p.seances : []).map(verifierSeance) };
  if (p.type === 'retour') return { type: 'retour', athlete, retours: (Array.isArray(p.retours) ? p.retours : []).map((r) => ({ id: t(r.id, 40), date: t(r.date, 10), titre: t(r.titre, 120), retour: verifierRetour(r.retour), ...blocsLus(r) })).filter((r) => r.id && r.retour) };
  throw new Error('Lien non reconnu : ferme l’appli, rouvre-la pour la mettre à jour, puis réessaie.');
}
export const lien = async (paquet, base) => { compter(paquet); return `${base}#/recevoir/${await coder(paquet)}`; };   // jamais un lien que l'appli refuserait d'ouvrir
export const lireLien = async (t) => verifierPaquet(await decoder((/#\/recevoir\/([\w-]+)/.exec(t) || [, t.trim()])[1]));
// Séances reçues : elles remplacent celles de la même période ; ce que l'athlète a déjà noté est toujours gardé, et une séance commencée ou faite reste telle qu'elle est.
export function fusionner(anciennes, p) {
  const recues = new Map(p.seances.map((s) => [s.id, s])), dedans = (s) => p.du && p.au && s.date >= p.du && s.date <= p.au;
  const gardees = anciennes.filter((s) => !recues.has(s.id) && (s.retour || !dedans(s))), envois = new Map(anciennes.filter((s) => s.intervals).map((s) => [s.id, s.intervals])), notes = new Map(anciennes.filter((s) => s.retour).map((s) => [s.id, s.retour]));
  const faites = new Map(anciennes.filter((s) => commencee(s) && s.blocs).map((s) => [s.id, s]));
  return [...gardees, ...p.seances.map((s) => { if (faites.has(s.id)) return faites.get(s.id); const x = envois.get(s.id); return { ...s, ...(notes.has(s.id) ? { retour: notes.get(s.id) } : {}), ...(x ? { intervals: x } : {}) }; })].sort((a, b) => a.date.localeCompare(b.date));
}
