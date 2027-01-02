// Mêmes séances et mêmes athlètes sur tous les appareils d'un coach. Rangement commun : des notes CHIFFRÉES dans son propre calendrier Intervals.
// Il faut deux choses sur chaque appareil : son lien personnel (il donne la clé de chiffrement, jamais envoyée) et sa clé Intervals.
// Chaque élément est une fiche datée. La plus récente gagne ; une séance faite n'est jamais effacée par un appareil qui ne le savait pas.
import { message } from './commun.js';
import { Intervals } from './intervals.js';
import { coder, decoder, versTexte } from './partage.js';
import { recaler, unirRetours } from './muscu.js';
import { chiffrerTexte, marque, occupe, ouvrirTexte } from './suivi.js';
import { renommerCarnet, sansAnnulations, unirCarnets, verifierCarnet } from './carnet.js';
import { aNoter, appareils, cle, etat, planSuivi, poser, verifierEtat } from './stockage.js';

// ---------- Fiches : a: athlète, v: allures et tests, p: repères du plan, s: séance, r: ce qui a été noté, i: envoi vers la montre, g figures, n prénom, x avatar ----------
const canon = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));   // même texte quel que soit l'ordre des champs
const hache = (o) => { const t = canon(o); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = ((a * 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; } return a.toString(36) + b.toString(36); };
export function fiches(e) {
  const { coach, progres, avatar } = verifierEtat(e), l = {};
  for (const { id, tests, allures, plan, ...a } of coach.athletes) { l['a:' + id] = a; l['v:' + id] = { allures, tests }; if (plan) l['p:' + id] = plan; if (avatar?.[id]) l['x:' + id] = avatar[id]; }
  for (const { id, retour, intervals, ...s } of coach.seances) { l['s:' + id] = s; if (retour) l['r:' + id] = retour; if (intervals) l['i:' + id] = intervals; }
  if (Object.keys(progres).length) l.g = progres; if (coach.nom) l.n = coach.nom; return l;
}
function assembler(tout) {
  const vif = (k) => tout[k]?.v ?? undefined, de = (p) => Object.keys(tout).filter((k) => k.startsWith(p) && tout[k].v !== null).map((k) => k.slice(2));
  const rang = new Map(etat.coach.athletes.map((a, i) => [a.id, i])), place = (i) => rang.get(i) ?? 1e6;
  return verifierEtat({ ...etat, progres: vif('g') || {}, avatar: { ...etat.avatar, ...Object.fromEntries(de('x:').map((id) => [id, vif('x:' + id)])) }, coach: { nom: vif('n') || '', choisi: etat.coach.choisi,
    athletes: de('a:').sort((x, y) => place(x) - place(y) || (x < y ? -1 : 1)).map((id) => ({ id, ...vif('a:' + id), ...vif('v:' + id), plan: vif('p:' + id) })),
    seances: de('s:').map((id) => ({ id, ...vif('s:' + id), retour: vif('r:' + id), intervals: vif('i:' + id) })).sort((x, y) => String(x.date).localeCompare(String(y.date)) || (x.id < y.id ? -1 : 1)) } });
}

// ---------- Journal : quand chaque fiche a changé sur cet appareil ----------
// Date = « moment du changement fait par la personne | version du plan suivi ». Un changement de la personne passe donc toujours devant une mise à jour du plan.
const apres = (d) => { const p = Date.parse(String(d).split('|')[0]), n = Date.now(); return new Date(p >= n ? p + 1 : n).toISOString(); };
function depart(l) {   // premier passage : ce qui a été changé avant la mise en commun est reconnu grâce aux repères du plan
  const j = {}, plans = Object.fromEntries(etat.coach.athletes.map((a) => [a.id, a.plan]));
  for (const [k, v] of Object.entries(l)) { const p = plans[k[0] === 's' ? v.athlete : k.slice(2)], sien = k[0] === 's' ? p && p.base[k.slice(2)] !== marque({ id: k.slice(2), ...v }) : k[0] === 'a' && (v.auto || v.intervals || v.notes); j[k] = [hache(v), `${sien ? 1 : 0}|${p?.maj || ''}`]; }
  for (const p of Object.values(plans)) for (const i of Object.keys(p?.base || {})) if (!l['s:' + i]) j['s:' + i] = [0, '1|' + p.maj];
  return j;
}
// plan : version du plan qui vient d'être appliquée. sansAbsences : ce qui manque n'est pas une suppression (sauvegarde restaurée). relecture : rien n'a été changé par la personne. retrouves : fiches reprises d'une ancienne sauvegarde, sans date connue (« ! »).
export function noter({ plan, sansAbsences, relecture, retrouves } = {}) {
  const R = appareils.lire(), l = fiches(etat); if (!R.j && !etat.coach.athletes.length) return aNoter.ecrire(null);
  if (!R.j) { appareils.ecrire({ ...R, j: depart(l) }); return aNoter.ecrire(null); }
  const j = R.j, reprise = new Set(retrouves), date = (k) => { const d = j[k]?.[1] || '0|'; if (reprise.has(k)) return j[k]?.[0] ? d + '+' : '!'; return relecture ? d : plan ? `${d.split('|')[0]}|${plan}` : apres(d) + '|'; };
  for (const [k, v] of Object.entries(l)) { const h = hache(v), fait = k[0] === 'r' && v.fait; if (j[k]?.[0] === h) continue; j[k] = [h, k[0] === 'p' ? '0|' + v.maj : date(k), ...(k[0] !== 'r' ? [] : fait ? ['fait'] : j[k]?.[2] && !relecture ? ['defait'] : [])]; }
  for (const k of Object.keys(j)) if (!l[k] && j[k][0]) { if (sansAbsences || relecture || k[0] === 'p') delete j[k]; else j[k] = [0, date(k), ...(j[k][2] ? ['defait'] : [])]; }
  appareils.ecrire({ ...R, j }); aNoter.ecrire(null);
}
// Changement enregistré sans que le journal ait pu suivre : c'est bien un changement de la personne, pas une simple relecture.
export const rattraper = () => noter(aNoter.lire() || { relecture: true });

// ---------- Mise en commun de deux jeux de fiches { clé: { d: date, v: contenu ou null si retiré, f } } ----------
// Carnets semblables à leurs annulations près. Un appareil pas encore à jour les ignore : les lui renvoyer chaque fois ferait écrire les deux sans fin. Elles partent avec le prochain vrai changement.
const pareils = (a, b) => canon(sansAnnulations(a)) === canon(sansAnnulations(b)), leger = (l) => canon(Object.fromEntries(Object.entries(l || {}).map(([k, x]) => [k, k.startsWith('x:') && x.v ? { ...x, v: sansAnnulations(x.v) } : x])));
export function fusionnerFiches(ici, la) {
  const tout = {}, faite = (x) => !!x?.v?.fait, vif = (x) => !!x && x.v !== null, plus = (d, e) => ((d || '') > (e || '') ? d : e);
  // Fiche retrouvée dans une sauvegarde : elle revient si l'autre l'avait retirée, mais ne remplace jamais une version encore là, même si elle dit la séance faite. Un avatar retrouvé, lui, se réunit toujours à l'autre.
  const origine = ici, ancienne = (k) => origine[k]?.d === '!';
  ici = Object.fromEntries(Object.entries(ici).filter(([k]) => !ancienne(k) || !vif(la[k]) || k.startsWith('x:')).map(([k, x]) => [k, x.d === '!' ? { ...x, d: vif(la[k]) ? '0|' : la[k] ? la[k].d + '+' : '0|' } : x]));
  for (const k of new Set([...Object.keys(ici), ...Object.keys(la)])) {
    const a = ici[k], b = la[k]; if (!a || !b) { tout[k] = a || b; continue; }
    if (k[0] === 'r' && faite(a) !== faite(b)) { const [oui, non] = faite(a) ? [a, b] : [b, a]; tout[k] = non.f === 'defait' && non.d > oui.d ? non : oui; } else tout[k] = a.d > b.d ? a : b;
  }
  for (const k of Object.keys(tout)) if (k[0] === 'r' && faite(tout[k])) {   // séance faite : son contenu est celui de l'appareil où elle a été faite, et elle revient si l'autre l'avait retirée
    const s = 's:' + k.slice(2), x = ici[s], y = la[s], source = ancienne(k) || faite(ici[k]) === faite(la[k]) ? null : faite(ici[k]) ? x : y;
    if (vif(source)) tout[s] = { ...source, d: plus(x?.d || '', y?.d || '') }; else if (!vif(tout[s])) { const z = vif(x) ? x : vif(y) ? y : null; if (z) tout[s] = { ...z, d: plus(x.d, y.d) + '+' }; }
  }
  for (const k of Object.keys(tout)) if (k[0] === 's' && vif(tout[k])) {   // athlète retiré d'un côté, séance faite ou ajoutée de l'autre : il revient
    const id = tout[k].v.athlete, a = 'a:' + id; if (vif(tout[a])) continue; const retour = tout['r:' + k.slice(2)];
    for (const c of ['a:', 'v:', 'p:', 'x:']) { const x = ici[c + id], y = la[c + id], z = vif(x) ? x : vif(y) ? y : null; if (z) tout[c + id] = { ...z, d: x && y ? plus(x.d, y.d) + '+' : z.d }; }
    if (!vif(tout[a])) { tout[k] = { d: tout[k].d + '+', v: null }; if (retour) tout['r:' + k.slice(2)] = { d: retour.d + '+', v: null }; }
  }
  for (const k of Object.keys(tout)) { const m = { r: 's:', i: 's:', v: 'a:', p: 'a:', x: 'a:' }[k[0]]; if (m && vif(tout[k]) && !vif(tout[m + k.slice(2)])) tout[k] = { d: tout[k].d + '+', v: null }; }
  // Séries notées des deux côtés : chaque retour est d'abord rangé sur la séance retenue, puis on garde toutes les séries faites. Refaire la même mise en commun ne change plus rien.
  for (const k of Object.keys(tout)) if (k[0] === 'r' && vif(tout[k])) {
    const s = 's:' + k.slice(2), fin = tout[s].v, a = ici[k], b = la[k], ranger = (x, cote) => (vif(x) ? recaler(x.v, cote[s]?.v || fin, fin) : null), x = ranger(a, origine), y = ranger(b, la), [garde, autre] = tout[k] === a ? [x, y] : [y, x], v = autre ? unirRetours(garde, autre) : garde;
    if (canon(v) !== canon(tout[k].v)) tout[k] = { ...tout[k], d: plus(a?.d, b?.d) + '+', v };
  }
  // Avatar : le plus récent donne les valeurs, et rien de ce que l'autre avait gagné ou ouvert ne se perd.
  for (const k of Object.keys(tout)) if (k.startsWith('x:') && vif(tout[k]) && vif(ici[k]) && vif(la[k])) { const [vieux, neuf] = ici[k].d > la[k].d ? [la[k], ici[k]] : [ici[k], la[k]], sien = (x) => { const c = verifierCarnet(x.v); return c?.de === k.slice(2) ? c : null; }, v = verifierCarnet(unirCarnets(sien(vieux), sien(neuf))); if (v) tout[k] = canon(v) === canon(neuf.v) ? neuf : { d: neuf.d + (pareils(v, neuf.v) ? '' : '+'), v }; }
  return tout;
}
// Même plan suivi, mais athlète créé séparément sur chaque appareil : on garde un seul identifiant.
function memeMoi(id) {
  const lu = planSuivi.lire(); if (!id || !lu || lu.athlete === id || etat.coach.athletes.some((a) => a.id === id)) return; const vieux = lu.athlete, R = appareils.lire();
  if (!etat.coach.athletes.some((a) => a.id === vieux)) return;
  const C = structuredClone(etat.coach); C.athletes.forEach((a) => { if (a.id === vieux) a.id = id; }); C.seances.forEach((s) => { if (s.athlete === vieux) s.athlete = id; }); if (C.choisi === vieux) C.choisi = id; const E = etat, J = appareils.lire();
  try {
    poser(C, etat.progres, renommerCarnet(etat.avatar, vieux, id));
    for (const c of ['a:', 'v:', 'p:', 'x:']) if (R.j[c + vieux]) { R.j[c + id] = R.j[c + vieux]; delete R.j[c + vieux]; }
    const l = fiches(etat); for (const [k, v] of Object.entries(l)) if (R.j[k]) R.j[k][0] = hache(v); appareils.ecrire(R); planSuivi.ecrire({ ...lu, athlete: id });
  } catch (e) { appareils.ecrire(J); planSuivi.ecrire(lu); poser(E.coach, E.progres, E.avatar); throw e; }   // mémoire pleine : tout le changement, ou rien
}
// Tout se fait d'un trait, sans attente : rien ne peut changer entre la lecture et l'écriture. la : contenu des notes, ou null. ecrit : ce que contient la note la plus récente, si « la » vient de deux notes réunies.
// seul : une séance ou une saisie est ouverte. Ce qui a été noté ici part quand même, mais rien ne change sur cet appareil : ce qui vient des autres sera pris après.
export function integrer(la, ecrit = la?.fiches, seul = false) {
  rattraper(); if (!seul) memeMoi(la?.moi); noter({ relecture: true });
  const R = appareils.lire(), avant = fiches(etat), ici = {}; for (const [k, [, d, f]] of Object.entries(R.j || {})) ici[k] = { d, v: avant[k] ?? null, ...(f ? { f } : {}) };
  let aEcrire; const loin = la?.fiches || {}, tout = fusionnerFiches(ici, loin), paquet = { v: 1, type: 'appareils', moi: planSuivi.lire()?.athlete || la?.moi || '', fiches: tout }; aEcrire = !la || leger(tout) !== leger(ecrit);
  // Seul l'avatar diffère, et la même chose a déjà été envoyée deux fois en réponse à la même note : l'autre appareil la défait à chaque fois. On s'arrête là, elle repartira avec le prochain vrai changement.
  const avatar = (l) => Object.fromEntries(Object.entries(l || {}).filter(([k]) => k.startsWith('x:')).map(([k, x]) => [k, x.v ? sansAnnulations(x.v) : null])), reste = (l) => canon(Object.fromEntries(Object.entries(l || {}).filter(([k]) => !k.startsWith('x:'))));
  const echo = aEcrire && la && reste(tout) === reste(ecrit) ? hache([avatar(tout), avatar(ecrit)]) : ''; if (echo && (R.echos || []).filter((x) => x === echo).length > 1) aEcrire = false;
  if (seul) return { recu: false, change: false, aEcrire, echo, paquet };
  const neuf = assembler(tout), mis = fiches(neuf), differe = [...new Set([...Object.keys(avant), ...Object.keys(mis)])].filter((k) => canon(avant[k]) !== canon(mis[k]));
  if (differe.length) poser(neuf.coach, neuf.progres, neuf.avatar);
  appareils.ecrire({ ...appareils.lire(), j: Object.fromEntries(Object.entries(tout).filter(([k, x]) => x.v === null || mis[k]).map(([k, x]) => [k, [x.v === null ? 0 : hache(mis[k]), x.d, ...(x.f ? [x.f] : [])]])) });
  return { recu: differe.some((k) => !/^[ipx]:/.test(k)), change: differe.length > 0, aEcrire, echo, paquet };
}

// ---------- Notes dans Intervals ----------
// Chaque appareil lit tout, mais n'écrit que dans ses deux rangements à lui, à tour de rôle : il ne peut ni effacer ce qu'un autre écrit au même moment, ni perdre sa dernière version complète si l'écriture est coupée.
const JOUR = '2026-01-01', TAILLES = [60000, 20000, 8000, 3000], ETIQUETTE = 'coach-sport-appareils-1', TROP = [400, 413, 422, 500];
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); }), empreinte = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
async function cleCommune() { const p = planSuivi.lire()?.cle, R = appareils.lire(); if (!p) return R.cle || ''; const k = versTexte(await empreinte('appareils ' + p)); if (k !== R.cle) appareils.ecrire({ ...appareils.lire(), cle: k }); return k; }
export async function ouvrirNotes(texte, k) {
  let p; try { p = await decoder(await ouvrirTexte(texte, k, ETIQUETTE)); } catch { throw Object.assign(new Error('La note commune est abîmée. Supprime les notes « Coach sport » du 1er janvier 2026 sur Intervals, puis réessaie.'), { abimee: true }); }
  if (p?.v !== 1 || p.type !== 'appareils' || !p.fiches) throw new Error('Tes appareils n’ont pas la même version de l’appli : ferme-la et rouvre-la partout.');
  return { n: Number.isSafeInteger(p.n) ? p.n : 0, parents: Array.isArray(p.parents) ? p.parents.slice(0, 60).map(String) : [], moi: String(p.moi || '').slice(0, 40), fiches: Object.fromEntries(Object.entries(p.fiches).filter(([k, x]) => /^([avpsrix]:.{1,40}|g|n)$/.test(k) && typeof x?.d === 'string' && x.v !== undefined).map(([c, x]) => [c, { d: x.d.slice(0, 80), v: x.v, ...(['fait', 'defait'].includes(x.f) ? { f: x.f } : {}) }])) };
}
// « » et « b » : rangements des versions d'avant, encore lus.
function miens() { const R = appareils.lire(); if (!/^[a-z]{6}$/.test(R.ici || '')) { R.ici = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => String.fromCharCode(97 + (x % 26))).join(''); appareils.ecrire(R); } return [R.ici + 'a-', R.ici + 'b-']; }
async function lireNotes(api, compte, nom, siens) {
  const l = (await api.prevues(compte, JOUR, JOUR)).filter((x) => x?.id).sort((a, b) => a.id - b.id), noms = new Set(siens);
  for (const x of l) { const e = String(x.external_id || ''), m = e.startsWith(nom) && /^(|b|[a-z]{6}[ab]-)\d+$/.exec(e.slice(nom.length)); if (m) noms.add(m[1]); }
  return new Map([...noms].map((r) => [r, lireRangement(l, nom + r)]));
}
function lireRangement(toutes, nom) {
  const notes = new Map(), morceaux = new Map(), maj = toutes.map((x) => (String(x.external_id || '').startsWith(nom) ? String(x.updated || '') : '')).sort().at(-1) || '', l = toutes.filter((x) => String(x.external_id || '').startsWith(nom) && /^\d+$/.test(x.external_id.slice(nom.length)));
  for (const x of l) { const n = +x.external_id.slice(nom.length); if (notes.has(n)) continue; notes.set(n, x.id); const m = /cs1:([\w-]{8}):(\d+):(\d+):([\w-]*)/.exec(x.description || ''); if (m) morceaux.set(n, { envoi: m[1], sur: +m[2], entier: m[4].length === +m[3], texte: m[4] }); }
  if (!notes.size) return { notes, texte: '', maj: '' }; const un = morceaux.get(0), suite = un ? Array.from({ length: un.sur }, (_, n) => morceaux.get(n)) : [];
  return suite.length && suite.every((m) => m?.entier && m.envoi === un.envoi && m.sur === un.sur) ? { notes, maj, texte: suite.map((m) => m.texte).join(''), envoi: un.envoi } : { notes, maj, texte: '', envoi: un?.envoi, partiel: true };
}
async function ecrireNotes(api, compte, nom, notes, texte, envoi, taille) {
  const sur = Math.ceil(texte.length / taille);
  for (let n = 0; n < sur; n++) {
    const t = texte.slice(n * taille, (n + 1) * taille), e = { category: 'NOTE', start_date_local: `${JOUR}T00:00:00`, name: 'Coach sport : ne pas supprimer', description: `Données chiffrées de l’appli Coach sport. Elles relient tes appareils.\n\ncs1:${envoi}:${sur}:${t.length}:${t}`, external_id: nom + n }, racine = `/athlete/${compte}/events`;
    if (notes.has(n)) await api.demander(`${racine}/${notes.get(n)}`, 'PUT', e); else await api.demander(racine, 'POST', e);
  }
}
let compteLu = '0';   // « 0 » : le compte à qui appartient la clé
async function echanger(demande, laCle) {
  const k = await cleCommune(), nom = `coach-sport-${versTexte((await empreinte('note ' + k)).slice(0, 6))}-`, api = new Intervals(laCle), siens = miens(); let envoi = '', ou = siens[0], attentes = 0, recu = false;
  for (let tour = 0; tour < 8; tour++) {
    let lu; try { lu = await lireNotes(api, compteLu, nom, siens); } catch (e) { const moi = etat.coach.athletes.find((a) => a.moi)?.intervals; if (compteLu === '0' && moi && [403, 404].includes(e.statut)) { compteLu = moi; continue; } throw e; }
    const coupee = !!envoi && lu.get(ou).partiel && lu.get(ou).envoi === envoi, vues = appareils.lire().coupees || [], cours = [...lu].filter(([i, x]) => x.partiel && !siens.includes(i)).map(([i, x]) => i + (x.envoi || '')).filter((x) => !vues.includes(x));
    if (coupee) reduire(); else if (cours.length) { if (attentes < 3) { attentes++; tour--; await pause(2500); continue; } appareils.ecrire({ ...appareils.lire(), coupees: [...vues, ...cours].slice(-20) }); }   // notre note est revenue coupée ; ou un autre appareil est en train d'écrire : on l'attend un peu, une seule fois
    const lues = []; let souci = null; for (const [i, x] of lu) if (x.texte) try { lues.push({ i, envoi: x.envoi, ...(await ouvrirNotes(x.texte, k)) }); } catch (e) { if (!e.abimee) throw e; souci = e; }
    const ailleurs = (i) => i.length > 1 && !siens.includes(i), autres = lues.filter((x) => ailleurs(x.i)).map((x) => lu.get(x.i).maj).sort(); if (autres.length || ![...lu].some(([i, x]) => ailleurs(i) && x.partiel)) appareils.ecrire({ ...appareils.lire(), autre: autres.length ? { le: autres.at(-1) } : null });   // pour dire si un autre appareil a déjà écrit, et quand
    if (!lues.length && souci) throw souci; const seul = occupe(); if (seul && demande) throw new Error('Termine d’abord ce que tu as ouvert.');
    const neuve = lues.sort((a, b) => b.n - a.n || (a.envoi < b.envoi ? -1 : 1))[0]; let fiches = neuve?.fiches;   // même ordre sur tous les appareils
    for (const x of lues) if (x !== neuve && !neuve.parents.includes(x.envoi)) fiches = fusionnerFiches(x.fiches, fiches);   // écrite sans avoir vu l'autre : on réunit les deux
    const moi = lues.find((x) => x.moi)?.moi || '', suivi = planSuivi.lire()?.athlete; if (seul && moi && suivi && moi !== suivi) return { reporte: true };   // premier branchement : attend que rien ne soit ouvert
    const r = integrer(neuve ? { moi, fiches } : null, neuve?.fiches, seul); recu ||= r.recu; if (r.change) rafraichir();
    const signale = siens.some((i) => lu.get(i).notes.size);   // chaque appareil écrit au moins une fois, même sans rien de nouveau : l'autre sait ainsi qu'il est relié
    if (!r.aEcrire && !coupee && signale) return seul ? { recu, reporte: true } : { recu };   // relu à l'identique : c'est bien enregistré
    if (!coupee) ou = siens.find((i) => !lues.some((y) => y.i === i)) || lues.findLast((y) => siens.includes(y.i)).i;   // jamais sur notre version complète la plus récente
    envoi = versTexte(crypto.getRandomValues(new Uint8Array(6))); const texte = await chiffrerTexte(await coder({ ...r.paquet, n: (neuve?.n || 0) + 1, parents: lues.map((x) => x.envoi) }), k, ETIQUETTE);
    try { await ecrireNotes(api, compteLu, nom + ou, lu.get(ou).notes, texte, envoi, TAILLES[rang()]); if (r.echo) appareils.ecrire({ ...appareils.lire(), echos: [...(appareils.lire().echos || []), r.echo].slice(-12) }); } catch (e) { if (!TROP.includes(e.statut)) throw e; reduire(); }
  }
  throw new Error('Tes appareils n’arrivent pas à se mettre d’accord : réessaie dans une minute.');
}
const rang = () => Math.min(appareils.lire().taille || 0, TAILLES.length - 1);
function reduire() { const t = rang() + 1; if (t >= TAILLES.length) { appareils.ecrire({ ...appareils.lire(), taille: 0 }); throw new Error('Intervals refuse la note commune.'); } appareils.ecrire({ ...appareils.lire(), taille: t }); }

// ---------- Quand ----------
let rafraichir = () => {}, enCours = null, minuterie = 0, aJour = false, dernier = 0, souci = '', aPartir = true, essaye = 0, geste = 0, rates = 0, attendre = 0, cleRatee = '';   // aPartir : quelque chose a changé ici et n'est pas encore envoyé
export const etatAppareils = () => { const R = appareils.lire(); return { lien: !!(planSuivi.lire()?.cle || R.cle), cle: !!cle.lire(), arret: !!R.arret, vu: R.vu || '', autre: R.autre || null, souci }; };
// Même marque sur tous les appareils reliés entre eux ; rien si celui-ci ne l'est pas.
export const groupe = async () => (relies() ? versTexte((await empreinte('groupe ' + (await cleCommune()))).slice(0, 9)) : '');
export const relies = () => { const e = etatAppareils(); return e.lien && e.cle && !e.arret; };
export function mettreEnCommun(demande = false) {
  if (!relies()) return Promise.resolve({ inactif: true }); if (enCours) return enCours; clearTimeout(minuterie); minuterie = 0; aJour = true; aPartir = false; essaye = Date.now(); let k = cle.lire();
  const agir = () => { k = cle.lire(); return echanger(demande, k); };   // la clé peut changer pendant l'attente du verrou
  enCours = (navigator.locks ? navigator.locks.request('coach-sport-appareils', agir) : agir()).then((r) => { if (r.reporte) { aJour = false; planifier(3000); return r; } dernier = Date.now(); souci = ''; rates = attendre = 0; appareils.ecrire({ ...appareils.lire(), vu: new Date().toISOString() }); if (r.recu && !demande) message('Mis à jour depuis ton autre appareil.'); return r; }, (e) => { aJour = false; aPartir = true; attendre = Date.now() + delaiApresEchec(e, ++rates); cleRatee = k; if (!e.reseau && e.message !== souci && !demande) message(`Appareils pas à jour. ${e.message}`, true); souci = e.message; throw e; }).finally(() => { enCours = null; dispatchEvent(new Event('appareils-a-jour')); });
  return enCours;
}
// Clé refusée : plus d'essai tout seul tant que la clé ne change pas ou que la personne n'agit pas.
const suspendu = () => attendre === Infinity && cle.lire() === cleRatee;
function planifier(delai = 1500, seul = false) {
  if (!relies() || (seul && suspendu())) return; clearTimeout(minuterie); minuterie = setTimeout(() => { minuterie = 0; if (navigator.onLine === false || (seul && suspendu())) return; if (occupe() && !aPartir) return planifier(3000); mettreEnCommun().then((r) => { if (!r.reporte && !aJour) planifier(); }).catch((e) => {
    console.warn('Appareils non reliés', e.message); const d = cle.lire() === cleRatee ? Math.max(1000, attendre - Date.now()) : 1000;
    if (d < Infinity && !minuterie && (rates < 8 || (!document.hidden && Date.now() - geste < 3600000))) planifier(d, true);
  }); }, delai);
}
// Réseau coupé : on réessaie de moins en moins souvent. Clé refusée : on attend que la personne agisse.
export const delaiApresEchec = (e, n) => ([401, 403].includes(e.statut) ? Infinity : e.reseau ? Math.min(15000 * 2 ** (n - 1), 600000) : Math.min(120000 * 2 ** (n - 1), 1800000));
// Avant d'envoyer vers la montre : on part toujours de la dernière version. Renvoie faux s'il faut attendre. frais : relire maintenant, même si on vient de le faire.
export async function avantMontre(frais = false) { if (!relies()) return true; if (occupe()) return false; if (!frais && !enCours && suspendu()) throw Object.assign(new Error(souci), { statut: 401 }); if (frais && enCours) await enCours.catch(() => {}); if (!frais && aJour && !enCours && Date.now() - dernier < 60000) return true; return !(await mettreEnCommun()).reporte; }
// Avant de relire le plan suivi, à l'ouverture : l'autre appareil l'a peut-être déjà fait.
export const avantPlan = () => (relies() && navigator.onLine !== false && !occupe() && !suspendu() ? mettreEnCommun().catch(() => {}) : Promise.resolve());
export function arreter(oui) { appareils.ecrire({ ...appareils.lire(), arret: oui }); if (!oui) planifier(50); }
export function demarrerAppareils(dessiner) {
  const suivre = (f) => { try { f(); } catch (e) { console.warn('Journal des appareils non écrit', e); message('Mémoire du navigateur pleine : fais une sauvegarde puis retire d’anciennes séances.', true); } };
  rafraichir = dessiner; suivre(rattraper);
  addEventListener('appli-enregistree', (e) => { if (e.detail?.commun) return; suivre(() => noter(aNoter.lire() || e.detail || {})); aJour = false; aPartir = true; planifier(); });
  addEventListener('online', () => planifier(300, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden ? minuterie && (aPartir || !occupe()) : Date.now() - dernier > 20000) planifier(document.hidden ? 0 : 200); });
  // Appli laissée ouverte et visible : on regarde toutes les 30 secondes si l'autre appareil a noté quelque chose, pendant l'heure qui suit la dernière action.
  const agi = () => { geste = Date.now(); }; agi(); for (const e of ['pointerdown', 'keydown']) addEventListener(e, agi, { passive: true }); addEventListener('focus', () => { agi(); if (Date.now() - dernier > 10000) planifier(200); });
  setInterval(() => { if (!document.hidden && !enCours && !minuterie && !occupe() && Date.now() - geste < 3600000 && Date.now() - essaye > 25000 && (Date.now() >= attendre || cle.lire() !== cleRatee)) planifier(0); }, 30000);
  planifier(200, true);
}
