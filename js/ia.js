// « Faire faire par l'IA », sans clé ni abonnement en plus : l'appli prépare la demande, le coach la colle dans son IA habituelle, puis colle la réponse ici.
import { EXERCICES } from '../3d/exercices.js';
import { ZONES, allureTexte } from './course.js';
import { verifierSeance } from './seances.js';
import { id } from './outils.js';
import { PARCOURS } from './parcours.js';

const EXEMPLE = { seances: [
  { sport: 'course', date: '2027-01-05', heure: '11:30', titre: 'Seuil 3 × 1600 m', prioritaire: true, note: 'Régulier, jamais à fond', blocs: [
    { nom: 'Échauffement', fois: 1, etapes: [{ mesure: 'temps', valeur: 900, cible: { genre: 'fc', zone: 2 }, lap: true }] },
    { nom: 'Seuil', fois: 3, etapes: [{ mesure: 'distance', valeur: 1600, cible: { genre: 'zone', zone: 'T' } }, { mesure: 'temps', valeur: 90, cible: { genre: 'fc', zone: 1 } }] }] },
  { sport: 'muscu', date: '2027-01-06', titre: 'Haut du corps', blocs: [{ nom: 'Tour 1', exos: [{ exo: 'developpe-couche', series: 3, reps: '6-10', rir: '1-2', repos: 90, charge: '', note: '' }] }] }] };

export function demande({ athlete, du, au, objectif, contraintes, seancesPassees = [] }) {
  const a = athlete.allures || {}, zones = Object.entries(ZONES).map(([k, z]) => `- ${k} : ${z.nom} (${z.aide})${a[k] ? ' = ' + (Array.isArray(a[k]) ? a[k].map(allureTexte).join(' à ') : allureTexte(a[k])) + '/km' : ''}`);
  return [`Tu es un entraîneur de course à pied et de musculation. Prépare les séances du ${du} au ${au} (dates au format AAAA-MM-JJ).`, '',
    `Objectif : ${objectif || 'non précisé'}`, `Contraintes : ${contraintes || 'aucune'}`, ...(athlete.notes ? [`À savoir sur l’athlète : ${athlete.notes}`] : []), '',
    ...(seancesPassees.length ? ['Dernières séances et ressentis :', ...seancesPassees, ''] : []),
    'Règles : jamais de jambes lourdes la veille d’une séance de course rapide ; au moins un jour facile entre deux séances rapides ; reste prudent sur le volume.', '',
    'Zones d’allure (« genre » : « zone ») :', ...zones, '',
    'Exercices disponibles (« exo »), chacun avec son équivalent sans machine :', ...EXERCICES.filter((e) => e.famille === 'salle').map((e) => { const c = EXERCICES.find((x) => x.id === e.paire); return `- ${e.id} (${e.nom}) = ${c.id} (${c.nom})`; }), '',
    'Figures de calisthénie et leurs étapes, sans équivalent en salle (seulement si l’objectif le demande ; les figures tenues se prescrivent en secondes, ex. « 8-12 s ») :', ...PARCOURS.map((p) => `- ${p.nom} : ${p.etapes.map((x) => x.exo).join(' → ')}`),
    `- Autres : ${EXERCICES.filter((e) => !e.paire && e.famille !== 'kine' && !PARCOURS.some((p) => p.etapes.some((x) => x.exo === e.id))).map((e) => e.id).join(', ') || 'aucune'}`, '',
    'Mouvements de kiné, à utiliser pour la récupération, la souplesse ou une reprise après blessure (dose conseillée entre parenthèses, « rir » vide) :', EXERCICES.filter((e) => e.famille === 'kine').map((e) => `${e.id} (${e.kine.dose[0]} × ${e.kine.dose[1]})`).join(', '), '',
    'Réponds UNIQUEMENT avec un bloc JSON de cette forme, sans commentaire. Durées en secondes, distances en mètres. « lap: true » = l’athlète appuie sur LAP pour finir l’étape. Autres cibles possibles : {"genre":"fc","zone":2}, {"genre":"allure","min":230,"max":236} (secondes par km), {"genre":"effort","niveau":8} (effort sur 10, pour les côtes et le fartlek), {"genre":"libre"}. Séries de répétitions : ajoute au bloc "series":2 et "pause":180 (secondes entre les séries), par exemple "fois":10,"series":2 pour 2 × 10 × 30/30.', '',
    JSON.stringify(EXEMPLE, null, 1)].join('\n');
}

export function lireReponse(texte) {
  const m = /```(?:json)?\s*([\s\S]*?)```/i.exec(texte), brut = m ? m[1] : texte.slice(texte.indexOf('{'), texte.lastIndexOf('}') + 1);
  let o; try { o = JSON.parse(brut); } catch { throw new Error('Réponse illisible : copie bien toute la réponse de l’IA, y compris les accolades.'); }
  const l = Array.isArray(o) ? o : o.seances; if (!Array.isArray(l) || !l.length) throw new Error('Aucune séance dans cette réponse.');
  if (l.length > 200) throw new Error('Trop de séances d’un coup (200 au maximum).');
  return l.map((s, i) => { try { return verifierSeance({ ...s, id: id() }); } catch (e) { throw new Error(`Séance ${i + 1} (${String(s?.titre || 'sans titre').slice(0, 60)}) : ${e.message}`); } });
}
