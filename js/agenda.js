// Fichier d'agenda (.ics) : Google Agenda, Apple Calendrier, Outlook. Heures « locales » : 11:30 reste 11:30 là où se trouve l'athlète.
import { cibleTexte, foisTexte, mesureTexte, nomComplet, pauseTexte, total } from './course.js';
import { dureeMuscu, nomExo } from './muscu.js';
import { plusJours } from './outils.js';

const echap = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plier(l) { const o = new TextEncoder(), sortie = []; let c = '', n = 0; for (const x of l) { const t = o.encode(x).length; if (n + t > 74) { sortie.push(c); c = ' '; n = 1; } c += x; n += t; } sortie.push(c); return sortie.join('\r\n'); }
export const dureeSeance = (s, allures) => s.sport === 'course' ? total(s, allures).s : dureeMuscu(s);
export function detailTexte(s, allures) {
  const l = s.blocs.flatMap((b) => s.sport === 'course'
    ? [[b.nom, foisTexte(b)].filter(Boolean).join(' : '), ...b.etapes.map((e) => `  ${mesureTexte(e)}, ${cibleTexte(e.cible, allures)}${e.lap ? ' (bouton LAP pour finir)' : ''}`), ...(pauseTexte(b) ? [`  ${pauseTexte(b)}`] : [])]
    : [b.nom, ...b.exos.map((x) => `  ${nomExo(x)} : ${x.series} × ${x.reps}${x.charge ? ', ' + x.charge : ''}${x.rir ? `, ${x.rir} en réserve` : ''}`)]);
  return [...(s.note ? [s.note, ''] : []), ...l].join('\n');
}
export function fichierIcs(seances, allures, nom = 'Entraînement', maintenant = new Date()) {
  const compact = (d) => d.replace(/-/g, ''), timbre = maintenant.toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Appli sport//FR', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${echap(nom)}`];
  for (const s of seances) {
    L.push('BEGIN:VEVENT', `UID:${s.id}@appli-sport`, `DTSTAMP:${timbre}`);
    if (s.heure) L.push(`DTSTART:${compact(s.date)}T${s.heure.replace(':', '')}00`, `DURATION:PT${Math.max(5, Math.round(dureeSeance(s, allures) / 60))}M`);
    else L.push(`DTSTART;VALUE=DATE:${compact(s.date)}`, `DTEND;VALUE=DATE:${compact(plusJours(s.date, 1))}`);
    L.push(`SUMMARY:${echap((s.sport === 'course' ? '🏃 ' : '💪 ') + nomComplet(s, allures))}`, `DESCRIPTION:${echap(detailTexte(s, allures))}`, 'END:VEVENT');
  }
  return [...L, 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
}
