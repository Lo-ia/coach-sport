// Envoi vers Intervals.icu, qui transmet aux montres reliées. Documentation officielle : https://intervals.icu/api/v1/docs
// Connexion « basic » : utilisateur API_KEY, mot de passe = la clé du coach. Course seulement : la muscu reste dans l'appli.
import { nomComplet, texteIntervals, total } from './course.js';

export const BASE = 'https://intervals.icu/api/v1';
const MESSAGES = { 401: 'Clé refusée par Intervals : vérifie-la dans les réglages.', 403: 'Intervals refuse : cet athlète ne t’a pas donné le droit de modifier son calendrier.', 404: 'Introuvable chez Intervals (athlète ou séance).', 429: 'Trop de demandes à Intervals : réessaie dans une minute.' };
export function evenement(s, allures) {
  const t = total(s, allures);
  return { category: 'WORKOUT', type: 'Run', start_date_local: `${s.date}T${s.heure || '00:00'}:00`, name: `${nomComplet(s, allures)}${s.prioritaire ? ' (prioritaire)' : ''}`, description: texteIntervals(s, allures), moving_time: t.s, target: 'PACE', external_id: `appli-${s.id}` };
}
// Ce qui partira, réduit à une empreinte : dit si la séance a changé depuis le dernier envoi.
export const empreinte = (s, allures) => { const { start_date_local, name, description } = evenement(s, allures), t = [start_date_local, name, description].join('|'); let a = 5381; for (let i = 0; i < t.length; i++) a = ((a * 33) ^ t.charCodeAt(i)) >>> 0; return a.toString(36); };
export function etatEnvoi(s, allures, compte) { if (s.sport !== 'course') return 'appli'; if (!s.intervals || (compte && s.intervals.athlete !== compte)) return 'a_envoyer'; try { return empreinte(s, allures) === s.intervals.empreinte ? 'envoyee' : 'modifiee'; } catch { return 'modifiee'; } }

// Courses du même jour qui ne viennent pas de l'appli.
const dAilleurs = (l, date) => l.filter((x) => !String(x.external_id || '').startsWith('appli-') && x.category === 'WORKOUT' && (!x.type || x.type === 'Run') && String(x.start_date_local || '').startsWith(date));
// Exactement ce qu'on allait écrire : la reprendre ne change rien pour la personne. Un nom qui ressemble ne suffit pas.
const pareille = (x, e) => [x.name, x.description].every((t, i) => String(t || '').trim() === [e.name, e.description][i].trim());

export class Intervals {
  constructor(cle, chercher = (...a) => fetch(...a)) { if (!/^[\x21-\x7e]+$/.test(cle)) throw new Error('Cette clé contient des caractères inattendus : recopie-la depuis Intervals.'); this.auth = 'Basic ' + btoa('API_KEY:' + cle); this.chercher = chercher; }
  async demander(chemin, methode = 'GET', corps) {
    let r; try { r = await this.chercher(BASE + chemin, { method: methode, headers: { Authorization: this.auth, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps && JSON.stringify(corps) }); } catch { throw Object.assign(new Error('Intervals ne répond pas : vérifie ta connexion internet.'), { reseau: true }); }
    if (!r.ok) throw Object.assign(new Error(MESSAGES[r.status] || `Intervals a répondu « erreur ${r.status} ».`), { statut: r.status });
    return r.json();
  }
  athletes() { return this.demander('/athletes'); }
  prevues(athlete, du, au) { return this.demander(`/athlete/${encodeURIComponent(athlete)}/events?oldest=${du}&newest=${au}`); }
  // Courses faites, en lecture seule. Celles venues de Strava arrivent vides : Strava interdit de les redonner.
  faites(athlete, du, au) { return this.demander(`/athlete/${encodeURIComponent(athlete)}/activities?oldest=${du}&newest=${au}&fields=id,start_date_local,type,distance,moving_time,elapsed_time,average_heartrate,paired_event_id,source`); }
  detaillees(athlete, ids) { return this.demander(`/athlete/${encodeURIComponent(athlete)}/activities/${ids.map(encodeURIComponent).join(',')}?intervals=true`); }
  // Séance déjà envoyée : on modifie la même. Si l'appli ne le sait plus (connexion coupée pendant l'envoi, sauvegarde ancienne), on la retrouve par son external_id. Disparue chez Intervals : on la recrée. Rien n'est jamais supprimé.
  // Séance du même jour saisie à la main chez Intervals : on renvoie { conflit } et rien n'est écrit tant que la personne n'a pas choisi (remplacer ou ajouter), sauf si elle est identique.
  async envoyer(athlete, s, allures, { prevues, remplacer, ajouter } = {}) {
    const e = evenement(s, allures), partie = empreinte(s, allures), racine = `/athlete/${encodeURIComponent(athlete)}/events`; let r;
    if (s.intervals?.id && s.intervals.athlete === athlete) { try { r = await this.demander(`${racine}/${s.intervals.id}`, 'PUT', e); } catch (x) { if (x.statut !== 404) throw x; } }
    if (!r) {
      const l = [prevues || (await this.prevues(athlete, s.date, s.date))].flat().filter((x) => x?.id), a = remplacer ? { id: remplacer } : l.find((x) => x.external_id === e.external_id) || (!ajouter && dAilleurs(l, s.date).find((x) => !x.external_id && pareille(x, e)));
      if (!a && !ajouter) { const conflit = dAilleurs(l, s.date); if (conflit.length) return { conflit }; }
      r = a ? await this.demander(`${racine}/${a.id}`, 'PUT', e) : await this.demander(racine, 'POST', e); if (prevues) { const i = prevues.findIndex((x) => x.id === (a?.id ?? r.id)), vu = { ...e, id: r.id }; if (i < 0) prevues.push(vu); else prevues[i] = vu; }
    }
    return { id: r.id, athlete, empreinte: partie, le: new Date().toISOString() };
  }
}
