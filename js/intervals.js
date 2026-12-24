// Envoi vers Intervals.icu, qui transmet aux montres reliées. Documentation officielle : https://intervals.icu/api/v1/docs
// Connexion « basic » : utilisateur API_KEY, mot de passe = la clé du coach. Course seulement : la muscu reste dans l'appli.
import { texteIntervals, total } from './course.js';

export const BASE = 'https://intervals.icu/api/v1';
const MESSAGES = { 401: 'Clé refusée par Intervals : vérifie-la dans les réglages.', 403: 'Intervals refuse : cet athlète ne t’a pas donné le droit de modifier son calendrier.', 404: 'Introuvable chez Intervals (athlète ou séance).', 429: 'Trop de demandes à Intervals : réessaie dans une minute.' };
export function evenement(s, allures) {
  const t = total(s, allures);
  return { category: 'WORKOUT', type: 'Run', start_date_local: `${s.date}T${s.heure || '00:00'}:00`, name: `${s.titre}${s.prioritaire ? ' (prioritaire)' : ''}`, description: texteIntervals(s, allures), moving_time: t.s, target: 'PACE', external_id: `appli-${s.id}` };
}
// Ce qui partira, réduit à une empreinte : dit si la séance a changé depuis le dernier envoi.
export const empreinte = (s, allures) => { const { start_date_local, name, description } = evenement(s, allures), t = [start_date_local, name, description].join('|'); let a = 5381; for (let i = 0; i < t.length; i++) a = ((a * 33) ^ t.charCodeAt(i)) >>> 0; return a.toString(36); };
export function etatEnvoi(s, allures, compte) { if (s.sport !== 'course') return 'appli'; if (!s.intervals || (compte && s.intervals.athlete !== compte)) return 'a_envoyer'; try { return empreinte(s, allures) === s.intervals.empreinte ? 'envoyee' : 'modifiee'; } catch { return 'modifiee'; } }

export class Intervals {
  constructor(cle, chercher = (...a) => fetch(...a)) { if (!/^[\x21-\x7e]+$/.test(cle)) throw new Error('Cette clé contient des caractères inattendus : recopie-la depuis Intervals.'); this.auth = 'Basic ' + btoa('API_KEY:' + cle); this.chercher = chercher; }
  async demander(chemin, methode = 'GET', corps) {
    let r; try { r = await this.chercher(BASE + chemin, { method: methode, headers: { Authorization: this.auth, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps && JSON.stringify(corps) }); } catch { throw new Error('Intervals ne répond pas : vérifie ta connexion internet.'); }
    if (!r.ok) throw Object.assign(new Error(MESSAGES[r.status] || `Intervals a répondu « erreur ${r.status} ».`), { statut: r.status });
    return r.json();
  }
  athletes() { return this.demander('/athletes'); }
  prevues(athlete, du, au) { return this.demander(`/athlete/${encodeURIComponent(athlete)}/events?oldest=${du}&newest=${au}`); }
  // Séance déjà envoyée : on modifie la même. Si l'appli ne le sait plus (connexion coupée pendant l'envoi, sauvegarde ancienne), on la retrouve par son external_id. Disparue chez Intervals : on la recrée. Rien n'est jamais supprimé.
  async envoyer(athlete, s, allures) {
    const e = evenement(s, allures), racine = `/athlete/${encodeURIComponent(athlete)}/events`; let r;
    if (s.intervals?.id && s.intervals.athlete === athlete) { try { r = await this.demander(`${racine}/${s.intervals.id}`, 'PUT', e); } catch (x) { if (x.statut !== 404) throw x; } }
    if (!r) { const jumelle = (await this.prevues(athlete, s.date, s.date)).find?.((x) => x.external_id === e.external_id); r = jumelle ? await this.demander(`${racine}/${jumelle.id}`, 'PUT', e) : await this.demander(racine, 'POST', e); }
    return { id: r.id, athlete, empreinte: empreinte(s, allures), le: new Date().toISOString() };
  }
}
