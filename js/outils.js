// Petits outils communs : dates, textes, éléments de page. Le texte passe toujours par textContent (jamais de HTML venu d'un lien ou d'un fichier).
export const deux = (n) => String(n).padStart(2, '0');
export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const iso = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const lireDate = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
export const plusJours = (s, n) => { const d = lireDate(s); d.setDate(d.getDate() + n); return iso(d); };
export const aujourdhui = () => iso(new Date());
export const lundiDe = (s) => { const d = lireDate(s); return plusJours(s, -((d.getDay() + 6) % 7)); };
export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const jourTexte = (s) => { const d = lireDate(s); return `${JOURS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
export const dureeTexte = (s) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? (m === 60 ? `${h + 1} h` : `${h} h${m ? ' ' + deux(m) : ''}`) : s < 60 ? `${s} s` : s % 60 && s < 600 ? `${Math.floor(s / 60)} min ${deux(s % 60)}` : `${m} min`; };
export const dateValide = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(lireDate(s)) === s;
export const heureValide = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

// h('div', { class: 'carte', onclick }, 'texte', autre) : crée un élément.
export function h(nom, att, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(att || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const x of enfants.flat(Infinity)) if (x !== undefined && x !== null && x !== false) e.append(x instanceof Node ? x : String(x));
  return e;
}
