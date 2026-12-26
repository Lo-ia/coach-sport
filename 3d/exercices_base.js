// Exercices du prototype 3D (24/12/2026). Positions clés écrites à la main d'après des vidéos d'exécution regardées image
// par image (références de geste, pas des preuves) : traction youtube.com/shorts/xNN9Sha2SAM (profil) et 9rckBLbVe8c (dos) ;
// squat barre youtube.com/watch?v=txnwoJz-Rno ; pompe watch?v=IODxDxX7oi4 ; développé couché watch?v=CzlCLkDT1nE (animation).
// Bas du squat barre : genou 51-57°, hanche 51-56°, cheville 83-87° (Giustino et al. 2024, doi 10.3389/fspor.2024.1454309, tableau 1).
// Prise du développé couché : environ 1,4 fois la largeur des épaules (doi 10.3389/fspor.2020.637066, prise « medium »).
// Points d'attention : « src » renvoie aux références d'une fiche de bibliotheque/ ; sinon « a_sourcer: true ».
// Coordonnées : y vers le haut, z vers l'avant du pratiquant debout, x vers sa gauche (« g » = +x).

export const S = (c) => (c === 'g' ? 1 : -1);
export const membres = (prefixe, f) => { const o = {}; for (const c of ['g', 'd']) o[prefixe + '_' + c] = f(c, S(c)); return o; };

const basPDC = (y, z, buste) => ({
  bassin: { pos: [0, y, z], tangage: buste }, lombaire: { flex: 1 }, thorax: { flex: 1 }, tete: { flex: -22 }, omoplate: { avant: 6 },
  ...membres('bras', (c, s) => ({ vers: [-0.05 * s, -0.03, 0.545], pole: [0.8 * s, -0.7, -0.3], paume: [-0.5 * s, -1, 0] })),
});
// ---------- Squat poids du corps (calisthénie) ----------
const squatPDC = {
  id: 'squat-pdc', nom: 'Squat poids du corps', famille: 'calisthenie', paire: 'squat-barre',
  muscles: { primaires: ['quadriceps', 'grand_fessier'], secondaires: ['ischio_jambiers', 'adducteurs', 'triceps_sural'],
    stabilisateurs: ['erecteurs_du_rachis', 'transverse_abdominal', 'moyen_fessier'], fiche: 'bibliotheque/squat-poids-du-corps.json' },
  materiel: [],
  base: {
    effort: 0.1,
    bassin: { pos: [0, 0.986, -0.005], tangage: 1 },
    ...membres('jambe', (c, s) => ({ cible: [0.17 * s, 0.075, 0] })),
    ...membres('pied', () => ({ lacet: 18 })),
    ...membres('bras', (c, s) => ({ vers: [0.10 * s, -0.555, 0.05], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] })),
  },
  regards: [[0, 'calme'], [0.45, 'concentre', { dy: 0.12 }], [1.7, 'determine'], [2.6, 'force'], [3.35, 'souffle'], [3.75, 'clin']],   // Regarde ses genoux descendre, pousse, puis un clin d'oeil.
  cles: [
    { t: 0, phase: 'Debout', pose: {} },
    { t: 0.5, phase: 'Descente', pose: {} },
    { t: 1.4, phase: 'Descente', pose: { effort: 0.6,
      bassin: { pos: [0, 0.73, -0.15], tangage: 24 }, lombaire: { flex: -2 }, thorax: { flex: -1 }, tete: { flex: -12 }, omoplate: { avant: 4 },
      ...membres('bras', (c, s) => ({ vers: [-0.02 * s, -0.20, 0.51], pole: [0.8 * s, -0.7, -0.4], paume: [-0.6 * s, -1, 0] })) } },
    { t: 2.3, phase: 'Bas de la descente', pose: { effort: 1, ...basPDC(0.442, -0.19, 34) } },
    { t: 2.65, phase: 'Remontée', pose: { effort: 1, ...basPDC(0.448, -0.188, 34) } },
    { t: 3.3, phase: 'Remontée', pose: { effort: 0.8,
      bassin: { pos: [0, 0.72, -0.155], tangage: 27 }, lombaire: { flex: -2 }, thorax: { flex: -1 }, tete: { flex: -14 }, omoplate: { avant: 4 },
      ...membres('bras', (c, s) => ({ vers: [-0.02 * s, -0.22, 0.50], pole: [0.8 * s, -0.7, -0.4], paume: [-0.6 * s, -1, 0] })) } },
    { t: 4.1, phase: 'Debout', pose: {} },
  ],
  attention: [
    { point: 'genou_g', texte: 'Genoux dans l’axe des pieds, ils ne rentrent pas vers l’intérieur', src: ['straub2024'], fiche: 'bibliotheque/squat-poids-du-corps.json' },
    { point: 'lombaire', texte: 'Dos droit en bas : arrêter la descente avant que le bas du dos s’arrondisse', src: ['technique_nsca', 'straub2024'], fiche: 'bibliotheque/squat-poids-du-corps.json' },
    { point: 'talon_g', texte: 'Talons au sol ; s’ils décollent, une cale dessous aide à descendre', src: ['frontiers2025_pied'], fiche: 'bibliotheque/squat-poids-du-corps.json' },
  ],
};

// ---------- Squat barre (salle) ----------
const squatBarre = {
  id: 'squat-barre', nom: 'Squat barre sur le dos', famille: 'salle', paire: 'squat-pdc',
  muscles: { primaires: ['quadriceps', 'grand_fessier'], secondaires: ['adducteurs', 'ischio_jambiers', 'triceps_sural'],
    stabilisateurs: ['erecteurs_du_rachis', 'grand_droit'], src: ['kubo2019', 'park2026', 'lee2026'] },
  materiel: [{ type: 'barre', mode: 'dos' }],
  ancres: [{ point: 'barre', vers: 'milieu_pied', axes: [0, 0, 1] }],
  base: {
    effort: 0.12,
    bassin: { pos: [0, 0.980, 0], tangage: 5 }, omoplate: { avant: -16, haut: 0 }, thorax: { flex: -2 },
    ...membres('jambe', (c, s) => ({ cible: [0.18 * s, 0.075, 0] })),
    ...membres('pied', () => ({ lacet: 18 })),
    ...membres('bras', (c, s) => ({ prise: 0.36, pole: [0.35 * s, -1, -0.45], poleTorse: true, extension: 22 })),
    tete: { flex: -3 },
  },
  regards: [[0, 'calme'], [0.4, 'concentre'], [1.5, 'determine'], [2.35, 'surpris'], [2.75, 'force'], [3.8, 'souffle'], [4.15, 'content']],   // « C'est lourd » en bas, serre fort en remontant, sourit en haut.
  cles: [
    { t: 0, phase: 'Debout, barre sur les trapèzes', pose: {} },
    { t: 0.6, phase: 'Descente', pose: {} },
    { t: 1.6, phase: 'Descente', pose: { effort: 0.6, bassin: { pos: [0, 0.73, -0.15], tangage: 27 }, tete: { flex: -14 } } },
    { t: 2.5, phase: 'Bas de la descente', pose: { effort: 1, bassin: { pos: [0, 0.438, -0.2], tangage: 38 }, tete: { flex: -23 } } },
    { t: 2.75, phase: 'Remontée', pose: { effort: 1, bassin: { pos: [0, 0.444, -0.2], tangage: 38 }, tete: { flex: -23 } } },
    { t: 3.55, phase: 'Remontée', pose: { effort: 1, bassin: { pos: [0, 0.70, -0.16], tangage: 32 }, tete: { flex: -18 } } },
    { t: 4.5, phase: 'Debout', pose: {} },
  ],
  attention: [
    { point: 'barre', texte: 'Barre à l’aplomb du milieu du pied pendant tout le mouvement', src: ['alqahtani2026'] },
    { point: 'genou_g', texte: 'Genoux dans l’axe des pieds', src: ['straub2024'] },
    { point: 'lombaire', texte: 'Dos gainé et neutre, pas d’arrondi en bas', src: ['technique_nsca', 'straub2024'] },
  ],
};

// ---------- Pompe (calisthénie) ----------
const pompe = {
  id: 'pompe', nom: 'Pompe', famille: 'calisthenie', paire: 'developpe-couche',
  muscles: { primaires: ['grand_pectoral', 'triceps_brachial'], secondaires: ['deltoide_anterieur', 'dentele_anterieur'],
    stabilisateurs: ['grand_droit'], src: ['kowalski2022', 'vandentillaar2019'] },
  materiel: [],
  ancres: [{ point: 'pointes', vers: [0, 0.016, -1.08] }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.4, -0.4], tangage: 69.1 }, lombaire: { flex: 1 }, thorax: { flex: 2 }, tete: { flex: -14 },
    omoplate: { avant: 14, haut: -4 },
    ...membres('jambe', () => ({ flex: 0, genou: 1, abd: -5 })),
    ...membres('pied', () => ({ extension: 4, orteilsAuSol: true })),
    ...membres('bras', (c, s) => ({ sol: [0.215 * s, 0.032, 0.20], doigts: [0.12 * s, 0, 1], pole: [0.85 * s, 0.25, -1] })),
  },
  regards: [[0, 'determine'], [0.5, 'concentre', { dy: 0.15 }], [1.55, 'surpris', { dy: 0.22 }], [2.1, 'force'], [3.0, 'content']],   // Voit le sol arriver, pousse, content.
  cles: [
    { t: 0, phase: 'Bras tendus, corps gainé', pose: {} },
    { t: 0.4, phase: 'Descente', pose: {} },
    { t: 1.9, phase: 'Poitrine près du sol', pose: { effort: 1, bassin: { tangage: 87 }, tete: { flex: -20 }, omoplate: { avant: -14, haut: -4 }, thorax: { flex: -1 } } },
    { t: 2.15, phase: 'Poussée', pose: { effort: 1, bassin: { tangage: 86.6 }, tete: { flex: -20 }, omoplate: { avant: -13, haut: -4 }, thorax: { flex: -1 } } },
    { t: 2.8, phase: 'Poussée', pose: { effort: 1, bassin: { tangage: 79 }, tete: { flex: -17 }, omoplate: { avant: 0, haut: -4 }, thorax: { flex: 0 } } },
    { t: 3.4, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Bassin neutre : ni creusé, ni levé', src: ['kowalski2022'] },
    { point: 'main_g', texte: 'Mains juste sous les épaules', src: ['kowalski2022'] },
    { point: 'genou_g', texte: 'Genoux tendus', src: ['kowalski2022'] },
  ],
};

// ---------- Développé couché (salle) ----------
const couche = { bassin: { pos: [0, 0.584, 0.36], tangage: -88 }, lombaire: { flex: -7 }, thorax: { flex: -7 }, tete: { flex: 12 }, omoplate: { avant: -16, haut: -8 } };
const developpe = {
  id: 'developpe-couche', nom: 'Développé couché', famille: 'salle', paire: 'pompe',
  muscles: { primaires: ['grand_pectoral', 'triceps_brachial'], secondaires: ['deltoide_anterieur'],
    stabilisateurs: ['biceps_brachial'], src: ['stastny2017'] },
  materiel: [{ type: 'banc', centre: [0, 0.215, 0.12], taille: [0.30, 0.43, 1.25] }, { type: 'barre', disque: 0.225 }],
  base: {
    effort: 0.2,
    ...couche,
    barre: { rel: 'epaules', d: [0, 0.618, 0.03] },
    ...membres('jambe', (c, s) => ({ cible: [0.30 * s, 0.075, 0.74], pole: [0.35 * s, 0.6, 1] })),
    ...membres('pied', () => ({ lacet: 15 })),
    ...membres('bras', (c, s) => ({ prise: 0.295, pole: [0.45 * s, -0.65, 0.65], extension: 14 })),
  },
  regards: [[0, 'calme', { dy: -0.22 }], [0.45, 'concentre', { dy: 0.30, fondu: 1.6 }], [2.12, 'surpris', { dy: 0.25 }], [2.4, 'force'], [3.25, 'clin']],   // Les yeux suivent la barre jusqu'à la poitrine, puis il pousse.
  cles: [
    { t: 0, phase: 'Bras tendus au-dessus des épaules', pose: {} },
    { t: 0.4, phase: 'Descente contrôlée', pose: {} },
    { t: 1.4, phase: 'Descente contrôlée', pose: { effort: 0.6, barre: { d: [0, 0.40, 0.09] } } },
    { t: 2.2, phase: 'Barre au bas de la poitrine', pose: { effort: 1, barre: { d: [0, 0.188, 0.125] } } },
    { t: 2.45, phase: 'Poussée', pose: { effort: 1, barre: { d: [0, 0.19, 0.124] } } },
    { t: 3.0, phase: 'Poussée', pose: { effort: 1, barre: { d: [0, 0.385, 0.07] } } },
    { t: 3.7, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'epaule_g', texte: 'Omoplates serrées, posées sur le banc', src: ['noteboom2024'] },
    { point: 'main_g', texte: 'Prise moyenne : moins d’une fois et demie la largeur des épaules', src: ['noteboom2024'] },
    { point: 'pointe_g', texte: 'Pieds posés au sol, fessiers sur le banc', src: ['bartolomei2024'] },
  ],
};

// ---------- Traction pronation (calisthénie) ----------
const suspendu = { ...membres('jambe', (c, s) => ({ flex: 6, genou: 4, abd: -9 })), ...membres('pied', () => ({ extension: 32, orteils: 8 })) };
const hautTraction = (y) => ({ bassin: { pos: [0, y, -0.02], tangage: -14 }, lombaire: { flex: -4 }, thorax: { flex: -8 }, tete: { flex: -2 },
  omoplate: { haut: -16, avant: -12 }, ...membres('jambe', () => ({ flex: 7, genou: 4, abd: -9 })) });
const traction = {
  id: 'traction', nom: 'Traction pronation', famille: 'calisthenie', paire: 'tirage-vertical',
  muscles: { primaires: ['grand_dorsal', 'grand_rond', 'biceps_brachial'],
    secondaires: ['trapeze_inferieur', 'rhomboides', 'deltoide_posterieur', 'brachial', 'grand_pectoral'],
    stabilisateurs: ['coiffe_des_rotateurs', 'transverse_abdominal', 'erecteurs_du_rachis'], fiche: 'bibliotheque/traction-pronation.json' },
  materiel: [{ type: 'barre_fixe', hauteur: 2.35, z: 0.03 }],
  base: {
    effort: 0.12,
    bassin: { pos: [0, 1.120, 0.0], tangage: -1 }, omoplate: { haut: 12, avant: 4 }, tete: { flex: -6 }, ...suspendu,
    ...membres('bras', (c, s) => ({ prise: 0.29, pole: [0.75 * s, -0.5, 0.75], extension: 2 })),
  },
  regards: [[0, 'calme', { dy: -0.28 }], [0.4, 'determine', { dy: -0.18 }], [0.95, 'force'], [1.95, 'content'], [2.5, 'concentre'], [3.7, 'souffle']],   // Regarde la barre, force, joie quand le menton passe.
  cles: [
    { t: 0, phase: 'Suspendu bras tendus', pose: {} },
    { t: 0.4, phase: 'Les épaules s’abaissent d’abord', pose: {} },
    { t: 0.9, phase: 'Montée', pose: { effort: 0.7, bassin: { pos: [0, 1.225, -0.02], tangage: -5 }, omoplate: { haut: -8, avant: -4 }, thorax: { flex: -3 }, tete: { flex: -10 } } },
    { t: 1.5, phase: 'Montée', pose: { effort: 1, bassin: { pos: [0, 1.53, -0.03], tangage: -12 }, omoplate: { haut: -12, avant: -8 }, lombaire: { flex: -3 }, thorax: { flex: -6 }, tete: { flex: -10 } } },
    { t: 2.15, phase: 'Menton au-dessus de la barre', pose: { effort: 1, ...hautTraction(1.785) } },
    { t: 2.4, phase: 'Descente contrôlée', pose: { effort: 1, ...hautTraction(1.782) } },
    { t: 3.5, phase: 'Descente contrôlée', pose: { effort: 0.6, bassin: { pos: [0, 1.48, -0.03], tangage: -9 }, omoplate: { haut: -8, avant: -6 }, lombaire: { flex: -2 }, thorax: { flex: -4 }, tete: { flex: -8 } } },
    { t: 4.4, phase: 'Suspendu bras tendus', pose: {} },
  ],
  attention: [
    { point: 'epaule_g', texte: 'Abaisser les épaules loin des oreilles avant de plier les coudes', src: ['technique_nsca'], fiche: 'bibliotheque/traction-pronation.json' },
    { point: 'coude_g', texte: 'Revenir bras tendus à chaque répétition', src: ['technique_nsca'], fiche: 'bibliotheque/traction-pronation.json' },
    { point: 'bassin', texte: 'Pas de balancement : gainage et fessiers serrés', src: ['technique_nsca'], fiche: 'bibliotheque/traction-pronation.json' },
  ],
};

// ---------- Tirage vertical à la poulie haute (salle) ----------
// Prise 0,29 m de l'axe = 1,5 fois la largeur des épaules (Andersen 2014, prise moyenne) ; barre du haut au milieu de la poitrine (Padovan 2024).
const tirage = {
  id: 'tirage-vertical', nom: 'Tirage vertical poulie haute', famille: 'salle', paire: 'traction',
  muscles: { primaires: ['grand_dorsal', 'biceps_brachial'], secondaires: ['trapeze_moyen', 'trapeze_inferieur', 'deltoide_posterieur', 'coiffe_des_rotateurs', 'grand_pectoral'],
    stabilisateurs: ['grand_droit', 'erecteurs_du_rachis'], src: ['doma2013', 'padovan2024', 'buonsenso2025'] },
  materiel: [{ type: 'poulie', hauteur: 2.25, z: 0.17, colonne: 0.95, siege: [0.34, 0.455, 0.36], siegeZ: 0.03, boudin: [0.15, 0.688, 0.34], repos: 1.75 }],
  base: {
    effort: 0.12,
    bassin: { pos: [0, 0.550, 0.0], tangage: -4 }, thorax: { flex: -2 }, tete: { flex: -8 }, omoplate: { haut: 10, avant: 2 },
    barre: { d: [0, 1.75, 0.13] },
    ...membres('jambe', (c, s) => ({ cible: [0.17 * s, 0.075, 0.42], pole: [0.1 * s, 1, 0.6] })),
    ...membres('pied', () => ({ lacet: 10 })),
    ...membres('bras', (c, s) => ({ prise: 0.29, pole: [0.75 * s, -0.6, 0.35], extension: 2 })),
  },
  regards: [[0, 'calme', { dy: -0.28 }], [0.4, 'determine', { dy: -0.15 }], [0.95, 'force'], [2.05, 'content'], [2.45, 'concentre', { dy: -0.12, fondu: 0.6 }], [3.7, 'souffle']],   // Fixe la barre, serre fort, sourit quand elle touche la poitrine.
  cles: [
    { t: 0, phase: 'Assis, bras tendus', pose: {} },
    { t: 0.4, phase: 'Les épaules s’abaissent d’abord', pose: {} },
    { t: 0.85, phase: 'Tirage', pose: { effort: 0.7, bassin: { tangage: -7 }, thorax: { flex: -4 }, omoplate: { haut: -8, avant: -4 }, barre: { d: [0, 1.63, 0.15] } } },
    { t: 1.4, phase: 'Tirage', pose: { effort: 1, bassin: { tangage: -10 }, thorax: { flex: -6 }, tete: { flex: -4 }, omoplate: { haut: -12, avant: -8 }, barre: { d: [0, 1.29, 0.155] } } },
    { t: 1.95, phase: 'Barre au milieu de la poitrine', pose: { effort: 1, bassin: { tangage: -12 }, thorax: { flex: -8 }, tete: { flex: 2 }, omoplate: { haut: -16, avant: -12 }, barre: { d: [0, 0.970, 0.055] } } },
    { t: 2.2, phase: 'Retour contrôlé', pose: { effort: 1, bassin: { tangage: -12 }, thorax: { flex: -8 }, tete: { flex: 2 }, omoplate: { haut: -16, avant: -12 }, barre: { d: [0, 0.975, 0.055] } } },
    { t: 3.3, phase: 'Retour contrôlé', pose: { effort: 0.6, bassin: { tangage: -8 }, thorax: { flex: -5 }, tete: { flex: -5 }, omoplate: { haut: -6, avant: -5 }, barre: { d: [0, 1.38, 0.155] } } },
    { t: 4.3, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'genou_g', texte: 'Cuisses calées sous les boudins, fessiers sur le siège', src: ['padovan2024'] },
    { point: 'barre', texte: 'Barre devant la tête, jusqu’au milieu de la poitrine', src: ['padovan2024'] },
    { point: 'main_g', texte: 'Prise moyenne : environ une fois et demie la largeur des épaules', src: ['andersen2014'] },
    { point: 'epaules', texte: 'Buste presque immobile, sans élan', src: ['padovan2024'] },
  ],
};

// ---------- Rowing barre buste penché (salle) ----------
const rowing = {
  id: 'rowing-barre', nom: 'Rowing barre buste penché', famille: 'salle', paire: 'rowing-inverse',
  muscles: { primaires: ['grand_dorsal', 'trapeze_moyen'], secondaires: ['deltoide_posterieur', 'biceps_brachial'],
    stabilisateurs: ['erecteurs_du_rachis'], src: ['fenwick2009', 'fischer2025'] },
  materiel: [{ type: 'barre' }],
  base: {
    effort: 0.25,
    bassin: { pos: [0, 0.885, -0.20], tangage: 56 }, lombaire: { flex: -3 }, thorax: { flex: -3 }, tete: { flex: -24 }, omoplate: { avant: 10 },
    barre: { d: [0, 0.475, 0.16] },
    ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0] })),
    ...membres('pied', () => ({ lacet: 12 })),
    ...membres('bras', (c, s) => ({ prise: 0.29, pole: [0.6 * s, 0.9, -0.6], extension: 2 })),
  },
  regards: [[0, 'determine', { dy: 0.12 }], [0.45, 'force'], [1.25, 'surpris'], [1.65, 'concentre', { dy: 0.15, fondu: 0.6 }], [2.6, 'souffle']],   // Fixe le sol, arrache, yeux ronds quand la barre touche le ventre.
  cles: [
    { t: 0, phase: 'Bras tendus, dos plat', pose: {} },
    { t: 0.35, phase: 'Les omoplates se serrent d’abord', pose: {} },
    { t: 0.8, phase: 'Tirage', pose: { effort: 1, omoplate: { avant: -4 }, barre: { d: [0, 0.73, 0.15] } } },
    { t: 1.25, phase: 'Barre au ventre', pose: { effort: 1, bassin: { tangage: 54.5 }, omoplate: { avant: -15, haut: -4 }, barre: { d: [0, 0.948, 0.134] } } },
    { t: 1.55, phase: 'Descente contrôlée', pose: { effort: 1, bassin: { tangage: 54.5 }, omoplate: { avant: -15, haut: -4 }, barre: { d: [0, 0.944, 0.134] } } },
    { t: 2.4, phase: 'Descente contrôlée', pose: { effort: 0.6, omoplate: { avant: 0 }, barre: { d: [0, 0.68, 0.155] } } },
    { t: 3.1, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'Dos plat et gainé : c’est le rowing qui charge le plus le bas du dos', src: ['fenwick2009'] },
    { point: 'barre', texte: 'Monter la barre jusqu’au bout : le grand dorsal travaille le plus dans la moitié haute', src: ['fischer2025'] },
  ],
};

// ---------- Rowing inversé (calisthénie) ----------
const rowingInverse = {
  id: 'rowing-inverse', nom: 'Rowing inversé', famille: 'calisthenie', paire: 'rowing-barre',
  muscles: { primaires: ['grand_dorsal', 'trapeze_moyen'], secondaires: ['deltoide_posterieur', 'biceps_brachial', 'trapeze_inferieur'],
    stabilisateurs: ['erecteurs_du_rachis', 'grand_droit'], src: ['fenwick2009', 'youdas2016'] },
  materiel: [{ type: 'barre_fixe', hauteur: 0.90, z: 0 }],
  ancres: [{ point: 'talon_g', vers: [0, 0.012, 1.03], axes: [0, 1, 1] }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.3, 0.1], tangage: -82 }, tete: { flex: 6 }, omoplate: { avant: 10 },
    ...membres('jambe', () => ({ flex: 0, genou: 1, abd: -6 })), ...membres('pied', () => ({ extension: 6 })),
    ...membres('bras', (c, s) => ({ prise: 0.29, pole: [0.75 * s, -0.8, 0.1], extension: 2 })),
  },
  regards: [[0, 'calme', { dy: -0.1 }], [0.4, 'determine'], [0.8, 'force'], [1.35, 'clin'], [1.8, 'concentre', { fondu: 0.6 }], [2.7, 'souffle']],   // Vise la barre, serre fort, clin d'oeil quand la poitrine touche.
  cles: [
    { t: 0, phase: 'Suspendu, corps droit', pose: {} },
    { t: 0.35, phase: 'Les omoplates se serrent d’abord', pose: {} },
    { t: 0.85, phase: 'Tirage', pose: { effort: 1, bassin: { tangage: -68 }, omoplate: { avant: -6 } } },
    { t: 1.4, phase: 'Poitrine à la barre', pose: { effort: 1, bassin: { tangage: -58.9 }, omoplate: { avant: -16, haut: -4 } } },
    { t: 1.7, phase: 'Descente contrôlée', pose: { effort: 1, bassin: { tangage: -58.9 }, omoplate: { avant: -16, haut: -4 } } },
    { t: 2.6, phase: 'Descente contrôlée', pose: { effort: 0.6, bassin: { tangage: -70 }, omoplate: { avant: -2 } } },
    { t: 3.4, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'epaules', texte: 'Serrer les omoplates en tirant', src: ['youdas2020'] },
    { point: 'lombaire', texte: 'Le rowing qui ménage le plus le bas du dos', src: ['fenwick2009'] },
    { point: 'bassin', texte: 'Corps droit des talons à la tête', a_sourcer: true },
  ],
};

// ---------- Développé militaire (salle) ----------
const militaire = {
  id: 'developpe-militaire', nom: 'Développé militaire', famille: 'salle', paire: 'pompe-pike',
  muscles: { primaires: ['deltoide_anterieur', 'triceps_brachial'], secondaires: ['deltoide_lateral', 'grand_pectoral', 'trapeze_superieur'],
    stabilisateurs: ['deltoide_posterieur'], src: ['padovan2026'] },
  materiel: [{ type: 'barre' }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.980, 0], tangage: -2 }, lombaire: { flex: -2 }, thorax: { flex: -3 }, tete: { flex: -3 }, omoplate: { haut: 0, avant: 2 },
    barre: { d: [0, 1.505, 0.130] },
    ...membres('jambe', (c, s) => ({ cible: [0.15 * s, 0.075, 0] })), ...membres('pied', () => ({ lacet: 12 })),
    ...membres('bras', (c, s) => ({ prise: 0.30, pole: [0.65 * s, -1, 0.45], extension: 22 })),
  },
  regards: [[0, 'determine'], [0.4, 'force', { dy: -0.12 }], [1.55, 'content', { dy: -0.18 }], [2.05, 'concentre', { dy: -0.12, fondu: 0.6 }], [3.0, 'souffle']],   // Suit la barre des yeux, force, joie bras tendus.
  cles: [
    { t: 0, phase: 'Barre en haut de la poitrine', pose: {} },
    { t: 0.35, phase: 'Poussée', pose: {} },
    { t: 0.85, phase: 'La tête recule, la barre passe devant', pose: { effort: 1, bassin: { tangage: -4 }, tete: { flex: -10 }, omoplate: { haut: 2 }, barre: { d: [0, 1.72, 0.165] } } },
    { t: 1.6, phase: 'Bras tendus au-dessus de la tête', pose: { effort: 0.9, bassin: { tangage: 1 }, tete: { flex: 2 }, omoplate: { haut: 8, avant: 0 }, barre: { d: [0, 2.20, 0.0] } } },
    { t: 2.0, phase: 'Descente contrôlée', pose: { effort: 0.8, bassin: { tangage: 1 }, tete: { flex: 2 }, omoplate: { haut: 8, avant: 0 }, barre: { d: [0, 2.197, 0.0] } } },
    { t: 2.85, phase: 'Descente contrôlée', pose: { effort: 0.8, bassin: { tangage: -3 }, tete: { flex: -9 }, omoplate: { haut: 2 }, barre: { d: [0, 1.73, 0.163] } } },
    { t: 3.7, phase: 'Barre en haut de la poitrine', pose: {} },
  ],
  attention: [
    { point: 'barre', texte: 'Barre devant la tête, du haut de la poitrine aux bras tendus', src: ['padovan2026'] },
  ],
};

// ---------- Pompe pike (calisthénie) ----------
// Jambes tendues, pointes fixes : cheville et levée du talon calculées depuis la hanche.
export const pike = (y, z, tangage, pz = -0.52) => {
  const by = 0.016, r = 0.1476, L = 0.899, a0 = Math.atan2(0.0663, 0.1318); let best = null;
  for (let a = 0; a < 80; a += 0.25) { const g = a0 + a * Math.PI / 180, cy = by + r * Math.sin(g), cz = pz - r * Math.cos(g), e = Math.abs(Math.hypot(y - cy, z - cz) - L); if (!best || e < best.e) best = { e, a, cy, cz }; }
  return { bassin: { pos: [0, y, z], tangage }, ...membres('jambe', (c, s) => ({ cible: [0.13 * s, best.cy, best.cz] })), ...membres('pied', () => ({ talon: best.a, orteilsAuSol: true })) };
};
const pompePike = {
  id: 'pompe-pike', nom: 'Pompe pike', famille: 'calisthenie', paire: 'developpe-militaire',
  muscles: { primaires: ['deltoide_anterieur', 'triceps_brachial'], secondaires: ['deltoide_lateral', 'grand_pectoral', 'trapeze_superieur'],
    stabilisateurs: ['grand_droit'], a_sourcer: true },
  materiel: [],
  base: {
    effort: 0.2, ...pike(0.90, -0.06, 146), tete: { flex: 6 }, omoplate: { haut: 6 },
    ...membres('bras', (c, s) => ({ sol: [0.25 * s, 0.032, 0.655], doigts: [0.12 * s, 0, 1], pole: [0.9 * s, 0.2, -0.6] })),
  },
  regards: [[0, 'determine'], [0.45, 'concentre'], [1.5, 'surpris'], [1.95, 'force'], [2.8, 'content']],
  cles: [
    { t: 0, phase: 'Fesses hautes, bras tendus', pose: {} },
    { t: 0.4, phase: 'Descente', pose: {} },
    { t: 1.7, phase: 'Tête près du sol, devant les mains', pose: { effort: 1, ...pike(0.76, 0.17, 141), tete: { flex: -4 }, omoplate: { haut: -6 } } },
    { t: 1.95, phase: 'Poussée', pose: { effort: 1, ...pike(0.765, 0.165, 141), tete: { flex: -4 }, omoplate: { haut: -6 } } },
    { t: 3.1, phase: 'Fesses hautes, bras tendus', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Fesses hautes : plus le buste est vertical, plus les épaules travaillent', a_sourcer: true },
    { point: 'tete', texte: 'La tête descend devant les mains, en triangle', a_sourcer: true },
  ],
};

// ---------- Soulevé de terre roumain (salle) ----------
const roumain = {
  id: 'souleve-roumain', nom: 'Soulevé de terre roumain', famille: 'salle', paire: 'souleve-une-jambe',
  muscles: { primaires: ['ischio_jambiers', 'grand_fessier'], secondaires: ['erecteurs_du_rachis'], stabilisateurs: [], src: ['yona2026'] },
  materiel: [{ type: 'barre' }],
  base: {
    effort: 0.15,
    bassin: { pos: [0, 0.980, 0], tangage: 3 }, tete: { flex: -3 }, omoplate: { avant: -4 },
    barre: { d: [0, 0.795, 0.158] },
    ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0] })), ...membres('pied', () => ({ lacet: 8 })),
    ...membres('bras', (c, s) => ({ prise: 0.27, pole: [0.8 * s, 0.1, -1], extension: 0 })),
  },
  regards: [[0, 'calme'], [0.4, 'concentre', { dy: 0.12 }], [1.7, 'surpris', { dy: 0.1 }], [2.2, 'force'], [3.1, 'content']],   // Suit la barre, sent l'étirement, serre les fessiers, sourit debout.
  cles: [
    { t: 0, phase: 'Debout, barre contre les cuisses', pose: {} },
    { t: 0.4, phase: 'Les hanches reculent', pose: {} },
    { t: 1.2, phase: 'Descente, dos plat', pose: { effort: 0.6, bassin: { pos: [0, 0.945, -0.15], tangage: 42 }, tete: { flex: -14 }, barre: { d: [0, 0.60, 0.082] } } },
    { t: 2.0, phase: 'Barre sous les genoux', pose: { effort: 1, bassin: { pos: [0, 0.908, -0.215], tangage: 74 }, tete: { flex: -26 }, barre: { d: [0, 0.385, 0.066] } } },
    { t: 2.25, phase: 'Remontée par les hanches', pose: { effort: 1, bassin: { pos: [0, 0.909, -0.214], tangage: 73.5 }, tete: { flex: -26 }, barre: { d: [0, 0.39, 0.066] } } },
    { t: 3.0, phase: 'Remontée par les hanches', pose: { effort: 1, bassin: { pos: [0, 0.945, -0.145], tangage: 40 }, tete: { flex: -14 }, barre: { d: [0, 0.61, 0.082] } } },
    { t: 3.8, phase: 'Debout', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'Dos plat du début à la fin', src: ['yona2026'] },
    { point: 'genou_g', texte: 'Genoux à peine pliés : ce sont les hanches qui reculent', src: ['yona2026'] },
    { point: 'barre', texte: 'Barre tout près des jambes', a_sourcer: true },
  ],
};

// ---------- Soulevé de terre une jambe sans charge (calisthénie) ----------
const jambeArriere = (tangage, y, z) => ({ bassin: { pos: [0.045, y, z], tangage }, tete: { flex: -tangage * 0.33 },
  jambe_g: { cible: [0.075, 0.075, 0] }, pied_g: { lacet: 4 }, jambe_d: { flex: -2, genou: 6, abd: -7 }, pied_d: { extension: 14 } });
const souleveUneJambe = {
  id: 'souleve-une-jambe', nom: 'Soulevé de terre une jambe', famille: 'calisthenie', paire: 'souleve-roumain',
  muscles: { primaires: ['ischio_jambiers', 'moyen_fessier', 'grand_fessier'], secondaires: ['erecteurs_du_rachis'], stabilisateurs: [], src: ['diamant2021'] },
  materiel: [],
  base: {
    effort: 0.15, ...jambeArriere(4, 0.972, -0.01), jambe_d: { flex: 22, genou: 62, abd: -7 }, pied_d: { extension: 26 },
    ...membres('bras', (c, s) => ({ vers: [0.08 * s, -0.555, 0.05], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2] })),
  },
  regards: [[0, 'calme'], [0.4, 'concentre', { dy: 0.15 }], [1.5, 'surpris', { dx: 0.12 }], [1.9, 'surpris', { dx: -0.12 }], [2.3, 'force'], [3.4, 'clin']],   // Cherche l'équilibre des yeux, puis clin d'oeil.
  cles: [
    { t: 0, phase: 'Debout sur une jambe', pose: {} },
    { t: 0.4, phase: 'Le buste descend, la jambe monte', pose: {} },
    { t: 0.8, phase: 'Le buste descend, la jambe monte', pose: { effort: 0.35, ...jambeArriere(20, 0.962, -0.045), jambe_d: { flex: 6, genou: 42, abd: -7 }, pied_d: { extension: 20 } } },
    { t: 1.3, phase: 'Le buste descend, la jambe monte', pose: { effort: 0.6, ...jambeArriere(42, 0.945, -0.085), ...membres('bras', (c, s) => ({ vers: [0.06 * s, -0.56, 0.03] })) } },
    { t: 2.1, phase: 'Buste et jambe sur une ligne', pose: { effort: 1, ...jambeArriere(80, 0.925, -0.125), ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.565, -0.02] })) } },
    { t: 2.45, phase: 'Remontée par les hanches', pose: { effort: 1, ...jambeArriere(79, 0.925, -0.125), ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.565, -0.02] })) } },
    { t: 3.3, phase: 'Remontée par les hanches', pose: { effort: 0.9, ...jambeArriere(38, 0.95, -0.075), ...membres('bras', (c, s) => ({ vers: [0.06 * s, -0.56, 0.03] })) } },
    { t: 3.7, phase: 'Remontée par les hanches', pose: { effort: 0.5, ...jambeArriere(18, 0.963, -0.04), jambe_d: { flex: 7, genou: 44, abd: -7 }, pied_d: { extension: 20 } } },
    { t: 4.1, phase: 'Debout', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Bassin de face, il ne s’ouvre pas sur le côté', a_sourcer: true },
    { point: 'genou_g', texte: 'Genou d’appui à peine plié', a_sourcer: true },
  ],
};

// ---------- Hip thrust barre (salle) ----------
const hipThrust = {
  id: 'hip-thrust', nom: 'Hip thrust barre', famille: 'salle', paire: 'pont-une-jambe',
  muscles: { primaires: ['grand_fessier'], secondaires: ['ischio_jambiers'], stabilisateurs: ['erecteurs_du_rachis'], src: ['kimjeon2026', 'plotkin2023'] },
  materiel: [{ type: 'banc', centre: [0, 0.20, -0.09], taille: [1.1, 0.40, 0.32] }, { type: 'barre' }],
  ancres: [{ point: 'dos', vers: [0, 0.395, 0.065], axes: [0, 1, 1] }],
  base: {
    effort: 0.25,
    bassin: { pos: [0, 0.25, 0.4], tangage: -56 }, tete: { flex: 18 },
    barre: { rel: 'pelvis', d: [0, 0.255, 0.100] },
    ...membres('jambe', (c, s) => ({ cible: [0.17 * s, 0.075, 0.82], pole: [0.12 * s, 1, 0.3] })), ...membres('pied', () => ({ lacet: 12 })),
    ...membres('bras', (c, s) => ({ prise: 0.38, pole: [1 * s, -0.2, -0.4], extension: 6 })),
  },
  regards: [[0, 'determine'], [0.35, 'force'], [1.0, 'content'], [1.75, 'concentre', { fondu: 0.6 }], [2.6, 'souffle']],   // Pousse fort, fier quand les hanches sont en haut.
  cles: [
    { t: 0, phase: 'Fesses basses', pose: {} },
    { t: 0.3, phase: 'Poussée dans les talons', pose: {} },
    { t: 0.7, phase: 'Poussée dans les talons', pose: { effort: 0.8, bassin: { tangage: -73 }, tete: { flex: 26 }, barre: { d: [0, 0.178, 0.074] } } },
    { t: 1.05, phase: 'Hanches tendues, fessiers serrés', pose: { effort: 1, bassin: { tangage: -89 }, tete: { flex: 34 }, barre: { d: [0, 0.138, 0.02] } } },
    { t: 1.65, phase: 'Hanches tendues, fessiers serrés', pose: { effort: 1, bassin: { tangage: -89 }, tete: { flex: 34 }, barre: { d: [0, 0.138, 0.02] } } },
    { t: 2.3, phase: 'Descente contrôlée', pose: { effort: 0.7, bassin: { tangage: -73 }, tete: { flex: 26 }, barre: { d: [0, 0.178, 0.074] } } },
    { t: 2.9, phase: 'Fesses basses', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'En haut : cuisses parallèles au sol, tibias verticaux', src: ['plotkin2023'] },
    { point: 'epaules', texte: 'Haut du dos calé sur le banc', a_sourcer: true },
  ],
};

// ---------- Pont fessier une jambe (calisthénie) ----------
const pontUneJambe = {
  id: 'pont-une-jambe', nom: 'Pont fessier une jambe', famille: 'calisthenie', paire: 'hip-thrust',
  muscles: { primaires: ['grand_fessier', 'moyen_fessier'], secondaires: ['ischio_jambiers'], stabilisateurs: ['triceps_sural'], src: ['kims2026', 'elias2024'] },
  materiel: [],
  ancres: [{ point: 'epaules', vers: [0, 0.106, -0.35], axes: [0, 1, 1] }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.12, 0.1], tangage: -91 }, tete: { flex: -6 },
    jambe_g: { cible: [0.11, 0.075, 0.50], pole: [0.05, 1, 0.2] }, pied_g: { lacet: 4 }, jambe_d: { flex: 48, genou: 4, abd: -4 }, pied_d: { extension: 4 },
    ...membres('bras', (c, s) => ({ sol: [0.33 * s, 0.032, 0.17], doigts: [0.1 * s, 0, 1], pole: [1 * s, 0.3, 0] })),
  },
  regards: [[0, 'calme'], [0.35, 'force'], [1.05, 'clin'], [1.7, 'concentre', { fondu: 0.6 }], [2.5, 'souffle']],
  cles: [
    { t: 0, phase: 'Dos au sol, une jambe tendue', pose: {} },
    { t: 0.3, phase: 'Poussée dans le talon', pose: {} },
    { t: 1.05, phase: 'Épaules, hanches et genou alignés', pose: { effort: 1, bassin: { tangage: -115 }, tete: { flex: 37 }, jambe_d: { flex: 0 } } },
    { t: 1.6, phase: 'Épaules, hanches et genou alignés', pose: { effort: 1, bassin: { tangage: -115 }, tete: { flex: 37 }, jambe_d: { flex: 0 } } },
    { t: 2.8, phase: 'Dos au sol', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Bassin horizontal : les deux hanches à la même hauteur', a_sourcer: true },
    { point: 'talon_g', texte: 'Appui sur le talon : l’arrière de la cuisse travaille plus', src: ['elias2024'] },
  ],
};

// ---------- Fente bulgare (salle : haltères ; calisthénie : sans charge) ----------
const fenteBulgare = (salle) => ({
  id: salle ? 'fente-bulgare-halteres' : 'fente-bulgare', nom: salle ? 'Fente bulgare haltères' : 'Fente bulgare sans charge',
  famille: salle ? 'salle' : 'calisthenie', paire: salle ? 'fente-bulgare' : 'fente-bulgare-halteres',
  muscles: { primaires: ['quadriceps', 'grand_fessier'], secondaires: ['ischio_jambiers'], stabilisateurs: ['moyen_fessier', 'erecteurs_du_rachis'], src: ['aygun2025', 'topcu2025'] },
  materiel: [{ type: 'banc', centre: [0, 0.20, -0.72], taille: [0.95, 0.40, 0.30] }, ...(salle ? [{ type: 'halteres' }] : [])],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.905, 0.02], tangage: 6 }, tete: { flex: -5 },
    jambe_g: { cible: [0.10, 0.075, 0.13] }, pied_g: { lacet: 5 },
    jambe_d: { cible: [-0.10, 0.444, -0.60], pole: [-0.05, -0.6, 1] }, pied_d: { talon: 172 },
    ...membres('bras', (c, s) => salle ? { vers: [0.09 * s, -0.555, 0.03], pole: [0.4 * s, -0.2, -1], paume: [-s, 0, 0], main: 'barre' }
      : { vers: [0.20 * s, -0.515, 0.06], pole: [0.5 * s, -0.2, -1], paume: [-s, 0, -0.2], main: 'libre' }),
  },
  regards: salle ? [[0, 'determine'], [0.45, 'concentre', { dy: 0.1 }], [1.7, 'surpris'], [2.1, 'force'], [3.1, 'souffle']]
    : [[0, 'calme'], [0.45, 'concentre', { dy: 0.1 }], [1.7, 'surpris', { dx: 0.1 }], [2.1, 'force'], [3.1, 'content']],
  cles: [
    { t: 0, phase: 'Debout, pied arrière sur le banc', pose: {} },
    { t: 0.4, phase: 'Descente à la verticale', pose: {} },
    { t: 1.2, phase: 'Descente à la verticale', pose: { effort: 0.6, bassin: { pos: [0, 0.74, -0.04], tangage: 11 } } },
    { t: 2.0, phase: 'Cuisse avant parallèle au sol', pose: { effort: 1, bassin: { pos: [0, 0.545, -0.10], tangage: 15 }, jambe_d: { cible: [-0.10, 0.462, -0.585] }, tete: { flex: -10 } } },
    { t: 2.25, phase: 'Poussée dans le pied avant', pose: { effort: 1, bassin: { pos: [0, 0.548, -0.10], tangage: 15 }, jambe_d: { cible: [-0.10, 0.462, -0.585] }, tete: { flex: -10 } } },
    { t: 2.9, phase: 'Poussée dans le pied avant', pose: { effort: 1, bassin: { pos: [0, 0.75, -0.035], tangage: 11 } } },
    { t: 3.6, phase: 'Debout', pose: {} },
  ],
  attention: [
    { point: 'pointe_g', texte: 'Le pied avant porte presque tout le poids (environ 84 %)', src: ['helme2022'] },
    { point: 'epaules', texte: 'Buste un peu penché : plus de travail des fessiers', src: ['aygun2025'] },
    { point: 'genou_g', texte: 'Genou avant dans l’axe du pied', a_sourcer: true },
  ],
});
const bulgareHalteres = fenteBulgare(true), bulgare = fenteBulgare(false);

// ---------- Développé incliné haltères (salle) ----------
const incline = {
  id: 'developpe-incline', nom: 'Développé incliné haltères', famille: 'salle', paire: 'pompe-pieds-sureleves',
  muscles: { primaires: ['grand_pectoral', 'deltoide_anterieur'], secondaires: ['triceps_brachial'], stabilisateurs: [], src: ['ridao2020'] },
  materiel: [{ type: 'banc_incline', angle: 30, charniere: [0.46, -0.03], assise: 0.31, dossier: 0.88 }, { type: 'halteres' }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 0.545, 0.03], tangage: -60 }, tete: { flex: 6 }, omoplate: { avant: -10, haut: -4 },
    ...membres('jambe', (c, s) => ({ cible: [0.27 * s, 0.075, 0.52], pole: [0.35 * s, 0.6, 1] })), ...membres('pied', () => ({ lacet: 15 })),
    ...membres('bras', (c, s) => ({ vers: [-0.02 * s, 0.555, 0.08], pole: [0.8 * s, -0.6, 0.2], paume: [0, 0.1, 1], main: 'barre' })),
  },
  regards: [[0, 'calme', { dy: -0.15 }], [0.45, 'concentre', { dx: 0.12 }], [1.3, 'concentre', { dx: -0.12 }], [2.1, 'force'], [3.2, 'content']],   // Surveille un haltère puis l'autre.
  cles: [
    { t: 0, phase: 'Bras tendus au-dessus des épaules', pose: {} },
    { t: 0.4, phase: 'Descente contrôlée', pose: {} },
    { t: 1.3, phase: 'Descente contrôlée', pose: { effort: 0.6, ...membres('bras', (c, s) => ({ vers: [0.12 * s, 0.36, 0.09] })) } },
    { t: 2.1, phase: 'Haltères à hauteur de poitrine', pose: { effort: 1, ...membres('bras', (c, s) => ({ vers: [0.25 * s, 0.15, 0.10] })) } },
    { t: 2.35, phase: 'Poussée', pose: { effort: 1, ...membres('bras', (c, s) => ({ vers: [0.25 * s, 0.155, 0.10] })) } },
    { t: 3.0, phase: 'Poussée', pose: { effort: 1, ...membres('bras', (c, s) => ({ vers: [0.12 * s, 0.37, 0.09] })) } },
    { t: 3.7, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'epaules', texte: 'Dossier à 30° : le haut des pectoraux travaille le plus', src: ['ridao2020'] },
    { point: 'epaule_g', texte: 'Pas plus de 45° : l’épaule prendrait le relais', src: ['ridao2020'] },
  ],
};

// ---------- Pompe pieds surélevés (calisthénie) ----------
const pompeHaute = {
  id: 'pompe-pieds-sureleves', nom: 'Pompe pieds surélevés', famille: 'calisthenie', paire: 'developpe-incline',
  muscles: { primaires: ['deltoide_anterieur', 'grand_pectoral', 'triceps_brachial'], secondaires: ['trapeze_superieur', 'dentele_anterieur'], stabilisateurs: [], src: ['lin2026'] },
  materiel: [{ type: 'banc', centre: [0, 0.20, -1.10], taille: [0.95, 0.40, 0.30] }],
  ancres: [{ point: 'pointes', vers: [0, 0.418, -1.05] }],
  base: {
    ...pompe.base,
    bassin: { pos: [0, 0.55, -0.4], tangage: 86 }, tete: { flex: -16 },
    ...membres('bras', (c, s) => ({ sol: [0.23 * s, 0.032, 0.295], doigts: [0.12 * s, 0, 1], pole: [0.85 * s, 0.4, -1] })),
  },
  regards: [[0, 'determine'], [0.5, 'concentre', { dy: 0.15 }], [1.55, 'surpris', { dy: 0.22 }], [2.1, 'force'], [3.0, 'souffle']],
  cles: [
    { t: 0, phase: 'Pieds sur le banc, corps gainé', pose: {} },
    { t: 0.4, phase: 'Descente', pose: {} },
    { t: 1.9, phase: 'Poitrine près du sol', pose: { effort: 1, bassin: { tangage: 102 }, tete: { flex: -22 }, omoplate: { avant: -12, haut: -2 }, thorax: { flex: -1 } } },
    { t: 2.15, phase: 'Poussée', pose: { effort: 1, bassin: { tangage: 101.6 }, tete: { flex: -22 }, omoplate: { avant: -11, haut: -2 }, thorax: { flex: -1 } } },
    { t: 2.8, phase: 'Poussée', pose: { effort: 1, bassin: { tangage: 96 }, tete: { flex: -19 }, omoplate: { avant: 0, haut: -4 }, thorax: { flex: 0 } } },
    { t: 3.4, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'pointes', texte: 'Pieds plus hauts que les mains : épaules et triceps travaillent plus', src: ['lin2026'] },
    { point: 'bassin', texte: 'Bassin neutre : ni creusé, ni levé', src: ['kowalski2022'] },
  ],
};

// ---------- Extension triceps à la poulie (salle) ----------
export const debout = { bassin: { pos: [0, 0.978, 0], tangage: 3 }, ...membres('jambe', (c, s) => ({ cible: [0.13 * s, 0.075, 0] })), ...membres('pied', () => ({ lacet: 8 })) };
// Avant-bras qui tourne autour d'un coude fixe : a = angle depuis la verticale (0 = bras tendu).
const avantBras = (a) => ({ barre: { d: [0, -0.312 - 0.370 * Math.cos(a * Math.PI / 180), 0.03 + 0.370 * Math.sin(a * Math.PI / 180)] } });
const tricepsPoulie = {
  id: 'triceps-poulie', nom: 'Extension triceps à la poulie', famille: 'salle', paire: 'dips',
  muscles: { primaires: ['triceps_brachial'], secondaires: [], stabilisateurs: [], src: ['maeo2023'] },
  materiel: [{ type: 'cable', tige: 0.55, poulie: [0, 2.02, 0.44], colonne: [0, 0.62], repos: 0.80 }],
  base: {
    effort: 0.2, ...debout, bassin: { pos: [0, 0.972, -0.03], tangage: 10 }, tete: { flex: -4 }, omoplate: { haut: -8 },
    barre: { rel: 'epaules', ...avantBras(98).barre },
    ...membres('bras', (c, s) => ({ prise: 0.19, pole: [0.5 * s, -0.5, -1], extension: 0 })),
  },
  regards: [[0, 'calme'], [0.35, 'concentre', { dy: 0.12 }], [0.75, 'force'], [1.3, 'content'], [1.75, 'concentre', { fondu: 0.6 }]],
  cles: [
    { t: 0, phase: 'Coudes au corps, avant-bras à l’horizontale', pose: {} },
    { t: 0.3, phase: 'Pousser vers le bas', pose: {} },
    { t: 0.6, phase: 'Pousser vers le bas', pose: { effort: 0.8, ...avantBras(66) } },
    { t: 0.9, phase: 'Pousser vers le bas', pose: { effort: 1, ...avantBras(33) } },
    { t: 1.2, phase: 'Bras tendus, triceps contracté', pose: { effort: 1, ...avantBras(11) } },
    { t: 1.6, phase: 'Bras tendus, triceps contracté', pose: { effort: 1, ...avantBras(11) } },
    { t: 2.1, phase: 'Remontée contrôlée', pose: { effort: 0.8, ...avantBras(40) } },
    { t: 2.6, phase: 'Remontée contrôlée', pose: { effort: 0.6, ...avantBras(72) } },
    { t: 3.1, phase: 'Avant-bras à l’horizontale', pose: {} },
  ],
  attention: [
    { point: 'coude_g', texte: 'Coudes immobiles, collés au corps', a_sourcer: true },
    { point: 'main_g', texte: 'Aller-retour complet : de l’angle droit au bras tendu', src: ['maeo2023'] },
  ],
};

// ---------- Dips aux barres parallèles (calisthénie) ----------
const dips = {
  id: 'dips', nom: 'Dips', famille: 'calisthenie', paire: 'triceps-poulie',
  muscles: { primaires: ['triceps_brachial'], secondaires: ['grand_pectoral', 'deltoide_anterieur'], stabilisateurs: [], src: ['mckenzie2022'] },
  materiel: [{ type: 'paralleles', x: 0.29, hauteur: 1.20, long: 1.0, z: 0 }],
  base: {
    effort: 0.2,
    bassin: { pos: [0, 1.410, -0.07], tangage: 8 }, tete: { flex: -4 }, omoplate: { haut: -12, avant: 4 },
    ...membres('jambe', () => ({ flex: 12, genou: 62, abd: -6 })), ...membres('pied', () => ({ extension: 30 })),
    ...membres('bras', (c, s) => ({ tient: { d: [0.29 * s, 1.20, 0], axe: [0, 0, -s] }, pole: [0.35 * s, 0, -1], extension: 4 })),
  },
  regards: [[0, 'determine'], [0.45, 'concentre', { dy: 0.1 }], [1.7, 'surpris', { dy: 0.1 }], [2.1, 'force'], [2.95, 'content']],
  cles: [
    { t: 0, phase: 'Bras tendus, épaules basses', pose: {} },
    { t: 0.4, phase: 'Descente, buste un peu penché', pose: {} },
    { t: 1.2, phase: 'Descente, buste un peu penché', pose: { effort: 0.7, bassin: { pos: [0, 1.255, -0.05], tangage: 18 }, omoplate: { haut: -6, avant: 2 }, tete: { flex: -10 } } },
    { t: 1.95, phase: 'Bras parallèles au sol', pose: { effort: 1, bassin: { pos: [0, 1.095, -0.02], tangage: 26 }, omoplate: { haut: -2, avant: 0 }, tete: { flex: -16 } } },
    { t: 2.2, phase: 'Poussée', pose: { effort: 1, bassin: { pos: [0, 1.098, -0.02], tangage: 26 }, omoplate: { haut: -2, avant: 0 }, tete: { flex: -16 } } },
    { t: 2.8, phase: 'Poussée', pose: { effort: 1, bassin: { pos: [0, 1.265, -0.05], tangage: 17 }, omoplate: { haut: -6, avant: 2 }, tete: { flex: -10 } } },
    { t: 3.4, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'epaule_g', texte: 'Épaule déjà douloureuse : prudence avec les dips', src: ['mckenzie2022'] },
    { point: 'epaules', texte: 'Épaules basses, loin des oreilles', a_sourcer: true },
  ],
};

// ---------- Curl haltères (salle) ----------
const rad = Math.PI / 180;
// Départ haltères le long des cuisses, paumes face à face ; la paume tourne vers l'avant au début de la montée.
const curlBras = (a) => { const q = Math.min(1, Math.max(0, (a - 26) / 44)), x = 0.135 - 0.09 * q; return membres('bras', (c, s) => ({ vers: [x * s, -0.287 - 0.268 * Math.cos(a * rad), -0.005 + 0.272 * Math.sin(a * rad)], paume: [-s * (1 - q), q * Math.sin(a * rad), q * Math.cos(a * rad)] })); };
const curlBase = curlBras(10);
const curl = {
  id: 'curl-halteres', nom: 'Curl haltères', famille: 'salle', paire: 'traction-supination',
  muscles: { primaires: ['biceps_brachial'], secondaires: ['avant_bras'], stabilisateurs: ['deltoide_anterieur'], src: ['coratella2023'] },
  materiel: [{ type: 'halteres' }],
  base: { effort: 0.15, ...debout, tete: { flex: -2 }, omoplate: { avant: -4 },
    ...membres('bras', (c, s) => ({ ...curlBase['bras_' + c], pole: [0.1 * s, -1, -0.9], main: 'barre' })) },
  regards: [[0, 'calme'], [0.35, 'concentre', { dx: 0.14, dy: 0.12 }], [0.9, 'force'], [1.45, 'clin'], [2.0, 'concentre', { dx: -0.14, dy: 0.12 }], [2.9, 'content']],   // Regarde un biceps, clin d'oeil en haut, puis l'autre.
  cles: [
    { t: 0, phase: 'Bras tendus, haltères le long du corps', pose: {} },
    { t: 0.3, phase: 'Montée', pose: {} },
    { t: 0.65, phase: 'Montée', pose: { effort: 0.7, ...curlBras(52) } },
    { t: 1.0, phase: 'Montée', pose: { effort: 1, ...curlBras(95) } },
    { t: 1.35, phase: 'Biceps contracté', pose: { effort: 1, ...curlBras(134) } },
    { t: 1.7, phase: 'Biceps contracté', pose: { effort: 1, ...curlBras(134) } },
    { t: 2.25, phase: 'Descente contrôlée', pose: { effort: 0.8, ...curlBras(95) } },
    { t: 2.8, phase: 'Descente contrôlée', pose: { effort: 0.5, ...curlBras(52) } },
    { t: 3.3, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'main_g', texte: 'Paumes vers le haut : le biceps travaille le plus', src: ['coratella2023'] },
    { point: 'coude_g', texte: 'Coudes immobiles, dos droit, sans élan', a_sourcer: true },
  ],
};

// ---------- Traction supination (calisthénie) ----------
const tractionSup = {
  ...traction,
  id: 'traction-supination', nom: 'Traction supination', paire: 'curl-halteres',
  muscles: { primaires: ['grand_dorsal', 'biceps_brachial'], secondaires: ['coiffe_des_rotateurs', 'grand_pectoral', 'trapeze_inferieur'], stabilisateurs: ['erecteurs_du_rachis', 'obliques'], src: ['youdas2010'] },
  base: { ...traction.base, ...membres('bras', (c, s) => ({ prise: 0.20, supination: true, pole: [0.25 * s, -0.5, 1], extension: 2 })) },
  regards: [[0, 'calme', { dy: -0.28 }], [0.4, 'determine', { dy: -0.2 }], [0.95, 'force'], [1.95, 'clin'], [2.6, 'concentre'], [3.7, 'souffle']],
  attention: [
    { point: 'main_g', texte: 'Paumes vers soi : biceps et pectoraux travaillent plus qu’en pronation', src: ['youdas2010'] },
    { point: 'coude_g', texte: 'Revenir bras tendus à chaque répétition', src: ['technique_nsca'], fiche: 'bibliotheque/traction-pronation.json' },
    { point: 'bassin', texte: 'Pas de balancement : gainage et fessiers serrés', src: ['technique_nsca'], fiche: 'bibliotheque/traction-pronation.json' },
  ],
};

// ---------- Élévation latérale haltères (salle) ----------
const ecarteBras = (b) => membres('bras', (c, s) => ({ vers: [0.556 * Math.sin(b * rad) * s, -0.556 * Math.cos(b * rad), 0.07], paume: [-s * Math.cos(b * rad), -Math.sin(b * rad), 0] }));
const lateraleBase = ecarteBras(9);
const laterale = {
  id: 'elevation-laterale', nom: 'Élévation latérale haltères', famille: 'salle', paire: 'equilibre-mur',
  muscles: { primaires: ['deltoide_lateral'], secondaires: ['deltoide_anterieur', 'deltoide_posterieur', 'trapeze_superieur'], stabilisateurs: [], src: ['coratella2020'] },
  materiel: [{ type: 'halteres', rayon: 0.052 }],
  base: { effort: 0.15, ...debout, tete: { flex: -2 },
    ...membres('bras', (c, s) => ({ ...lateraleBase['bras_' + c], pole: [0, -0.35, -1], main: 'barre' })) },
  regards: [[0, 'calme'], [0.35, 'determine'], [0.8, 'force', { dx: 0.14 }], [1.4, 'force', { dx: -0.14 }], [1.9, 'concentre'], [2.9, 'souffle']],
  cles: [
    { t: 0, phase: 'Bras le long du corps', pose: {} },
    { t: 0.3, phase: 'Montée sur les côtés', pose: {} },
    { t: 0.75, phase: 'Montée sur les côtés', pose: { effort: 0.7, ...ecarteBras(48) } },
    { t: 1.2, phase: 'Bras à hauteur d’épaules', pose: { effort: 1, ...ecarteBras(87) } },
    { t: 1.55, phase: 'Bras à hauteur d’épaules', pose: { effort: 1, ...ecarteBras(87) } },
    { t: 2.35, phase: 'Descente contrôlée', pose: { effort: 0.6, ...ecarteBras(45) } },
    { t: 3.1, phase: 'Bras le long du corps', pose: {} },
  ],
  attention: [
    { point: 'main_g', texte: 'Paumes vers le sol, coudes presque tendus : le côté de l’épaule travaille le plus', src: ['coratella2020'] },
    { point: 'epaules', texte: 'S’arrêter à hauteur d’épaules', a_sourcer: true },
  ],
};

// ---------- Équilibre au mur (calisthénie) ----------
const equilibre = {
  id: 'equilibre-mur', nom: 'Équilibre au mur', famille: 'calisthenie', paire: 'elevation-laterale',
  muscles: { primaires: ['trapeze_superieur', 'avant_bras'], secondaires: ['deltoide_anterieur', 'triceps_brachial'], stabilisateurs: [], src: ['kochanowicz2018'] },
  materiel: [{ type: 'mur', z: -0.284, hauteur: 2.2 }],
  base: {
    effort: 0.5,
    bassin: { pos: [0, 1.143, -0.05], tangage: 174 }, tete: { flex: -16 }, omoplate: { haut: 2 },
    ...membres('jambe', () => ({ flex: 0, genou: 1, abd: -7 })), ...membres('pied', () => ({ extension: 40, orteils: 0 })),
    ...membres('bras', (c, s) => ({ sol: [0.21 * s, 0.032, 0.015], doigts: [0.1 * s, 0, 1], pole: [1 * s, 0, 0.5] })),
  },
  regards: [[0, 'determine'], [0.6, 'force'], [1.4, 'surpris', { dx: 0.12 }], [1.9, 'surpris', { dx: -0.12 }], [2.5, 'content'], [3.4, 'concentre']],
  cles: [
    { t: 0, phase: 'Ventre face au mur, pieds en appui', pose: {} },
    { t: 0.5, phase: 'Pousser le sol, épaules hautes', pose: {} },
    { t: 1.2, phase: 'Pousser le sol, épaules hautes', pose: { effort: 1, bassin: { pos: [0, 1.175, -0.048], tangage: 174.5 }, omoplate: { haut: 16 } } },
    { t: 1.9, phase: 'Décoller les pieds, tenir l’équilibre', pose: { effort: 1, bassin: { pos: [0, 1.179, -0.012], tangage: 179 }, omoplate: { haut: 16 } } },
    { t: 2.9, phase: 'Décoller les pieds, tenir l’équilibre', pose: { effort: 1, bassin: { pos: [0, 1.179, -0.015], tangage: 178.4 }, omoplate: { haut: 16 } } },
    { t: 3.6, phase: 'Reposer les pieds au mur', pose: { effort: 0.8, bassin: { pos: [0, 1.166, -0.05], tangage: 174 }, omoplate: { haut: 12 } } },
    { t: 4.3, phase: 'Pieds en appui', pose: {} },
  ],
  attention: [
    { point: 'main_g', texte: 'L’équilibre se règle avec les poignets et les doigts', src: ['kochanowicz2018'] },
    { point: 'epaules', texte: 'Pousser le sol, épaules vers les oreilles', a_sourcer: true },
    { point: 'bassin', texte: 'Corps gainé, dos sans creux', a_sourcer: true },
  ],
};

// ---------- Oiseau à la poulie (salle) ----------
const ouvreBras = (b) => membres('bras', (c, s) => ({ vers: [0.535 * Math.sin(b * rad) * s, b < 0 ? 0.055 * s : -0.01, 0.535 * Math.cos(b * rad)], paume: [-s * Math.cos(b * rad), 0, Math.sin(b * rad)] }));
const oiseauBase = ouvreBras(-24);
const oiseau = {
  id: 'oiseau-poulie', nom: 'Oiseau à la poulie', famille: 'salle', paire: 'ytw',
  muscles: { primaires: ['deltoide_posterieur'], secondaires: ['coiffe_des_rotateurs', 'deltoide_lateral'], stabilisateurs: [], src: ['schoenfeld2013', 'franke2015'] },
  materiel: [{ type: 'cable', vers: 'g', poulie: [-1.0, 1.46, 0.60], colonne: [-1.16, 0.60], repos: 0.98 }, { type: 'cable', vers: 'd', poulie: [1.0, 1.46, 0.60], colonne: [1.16, 0.60], repos: 0.98 }],
  base: { effort: 0.2, ...debout, tete: { flex: -2 }, omoplate: { avant: 6 },
    ...membres('bras', (c, s) => ({ ...oiseauBase['bras_' + c], pole: [0.5 * s, -1, -0.2], main: 'barre' })) },
  regards: [[0, 'calme'], [0.35, 'determine', { dx: 0.12 }], [0.9, 'force'], [1.4, 'content'], [1.9, 'concentre', { fondu: 0.6 }]],
  cles: [
    { t: 0, phase: 'Mains croisées devant soi', pose: {} },
    { t: 0.3, phase: 'Ouvrir les bras', pose: {} },
    { t: 0.8, phase: 'Ouvrir les bras', pose: { effort: 0.8, omoplate: { avant: 0 }, ...ouvreBras(30) } },
    { t: 1.3, phase: 'Bras ouverts, à hauteur d’épaules', pose: { effort: 1, omoplate: { avant: -10 }, ...ouvreBras(84) } },
    { t: 1.65, phase: 'Bras ouverts, à hauteur d’épaules', pose: { effort: 1, omoplate: { avant: -10 }, ...ouvreBras(84) } },
    { t: 2.4, phase: 'Retour contrôlé', pose: { effort: 0.6, omoplate: { avant: 0 }, ...ouvreBras(32) } },
    { t: 3.1, phase: 'Mains croisées devant soi', pose: {} },
  ],
  attention: [
    { point: 'main_g', texte: 'Paumes face à face : l’arrière de l’épaule travaille plus', src: ['schoenfeld2013'] },
    { point: 'coude_g', texte: 'Coudes presque tendus, toujours au même angle', a_sourcer: true },
  ],
};

// ---------- Y-T-W au sol (calisthénie) ----------
const lettre = (y, t, w) => ({ Y: [0.27, y, 0.47], T: [0.545, t, 0.02], W: [0.30, w, 0.13] });
const pose_ = (l, h, pole = [0.2, 1, -0.4]) => membres('bras', (c, s) => ({ vers: [lettre(h, h, h)[l][0] * s, h, lettre(h, h, h)[l][2]], pole: [pole[0] * s, pole[1], pole[2]], paume: [-0.15 * s, -1, 0] }));
const ytw = {
  id: 'ytw', nom: 'Y-T-W au sol', famille: 'calisthenie', paire: 'oiseau-poulie',
  muscles: { primaires: ['trapeze_inferieur', 'trapeze_moyen'], secondaires: ['deltoide_posterieur'], stabilisateurs: ['erecteurs_du_rachis'], src: ['yukang2023', 'lim2015'] },
  materiel: [{ type: 'tapis', centre: [0, 0.0125, -0.15], taille: [0.75, 0.025, 1.95] }],
  base: {
    effort: 0.2, bassin: { pos: [0, 0.156, 0], tangage: 89 }, lombaire: { flex: -3 }, thorax: { flex: -4 }, tete: { flex: -4 }, omoplate: { avant: -4 },
    ...membres('jambe', () => ({ flex: 0, genou: 2, abd: -6 })), ...membres('pied', () => ({ extension: 62 })),
    ...pose_('Y', -0.076),
  },
  regards: [[0, 'calme'], [0.3, 'force'], [1.2, 'determine'], [2.2, 'force', { dx: 0.12 }], [3.4, 'content'], [4.2, 'souffle']],
  cles: [
    { t: 0, phase: 'À plat ventre, bras en Y', pose: {} },
    { t: 0.3, phase: 'Y : pouces décollés', pose: {} },
    { t: 0.8, phase: 'Y : pouces décollés', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -12 }, ...pose_('Y', 0.07) } },
    { t: 1.3, phase: 'Y : pouces décollés', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -12 }, ...pose_('Y', 0.07) } },
    { t: 1.9, phase: 'T : bras en croix', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -14 }, ...pose_('T', 0.07) } },
    { t: 2.4, phase: 'T : bras en croix', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -14 }, ...pose_('T', 0.07) } },
    { t: 3.0, phase: 'W : coudes vers les côtes', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -16, haut: -8 }, ...pose_('W', 0.05, [0.6, 0, -1]) } },
    { t: 3.5, phase: 'W : coudes vers les côtes', pose: { effort: 1, thorax: { flex: -12 }, omoplate: { avant: -16, haut: -8 }, ...pose_('W', 0.05, [0.6, 0, -1]) } },
    { t: 4.2, phase: 'Retour bras en Y', pose: { effort: 0.5, thorax: { flex: -8 }, ...pose_('Y', 0.03) } },
    { t: 4.7, phase: 'Repos', pose: {} },
  ],
  attention: [
    { point: 'epaule_g', texte: 'Basculer l’omoplate vers l’arrière : le bas du trapèze travaille plus', src: ['yukang2023'] },
    { point: 'nuque', texte: 'Regard au sol, nuque longue', a_sourcer: true },
  ],
};

// ---------- Leg curl allongé (salle) ----------
const legCurl = {
  id: 'leg-curl', nom: 'Leg curl allongé', famille: 'salle', paire: 'nordic',
  muscles: { primaires: ['ischio_jambiers'], secondaires: ['triceps_sural'], stabilisateurs: [], src: ['marchetti2021', 'cadeo2023'] },
  materiel: [{ type: 'banc', centre: [0, 0.275, 0.15], taille: [0.40, 0.55, 1.08] }, { type: 'rouleau', long: 0.49 }, { type: 'paralleles', x: 0.27, hauteur: 0.44, long: 0.18, z: 0.60 }],
  base: {
    effort: 0.2, bassin: { pos: [0, 0.702, 0], tangage: 90 }, tete: { flex: -23 },
    ...membres('jambe', () => ({ flex: 0, genou: 6, abd: -2 })), ...membres('pied', () => ({ extension: 4 })),
    ...membres('bras', (c, s) => ({ tient: { d: [0.27 * s, 0.44, 0.60], axe: [0, 0, -s] }, pole: [1 * s, 0.1, -0.2], extension: 0 })),
  },
  regards: [[0, 'calme'], [0.3, 'force'], [1.2, 'content'], [1.7, 'concentre', { fondu: 0.6 }], [2.9, 'souffle']],
  cles: [
    { t: 0, phase: 'Jambes tendues', pose: {} },
    { t: 0.3, phase: 'Ramener les talons vers les fessiers', pose: {} },
    { t: 1.15, phase: 'Talons près des fessiers', pose: { effort: 1, ...membres('jambe', () => ({ genou: 112 })) } },
    { t: 1.45, phase: 'Talons près des fessiers', pose: { effort: 1, ...membres('jambe', () => ({ genou: 112 })) } },
    { t: 3.0, phase: 'Retour lent', pose: {} },
  ],
  attention: [
    { point: 'pointe_g', texte: 'Pointe tirée ou relevée : même progrès, choisis le plus confortable', src: ['cadeo2023'] },
    { point: 'bassin', texte: 'Bassin collé au banc', a_sourcer: true },
  ],
};

// ---------- Nordic hamstring (calisthénie) ----------
const penche = (a) => ({ bassin: { tangage: a }, ...membres('jambe', () => ({ flex: 4, genou: 99 - a, abd: -4 })) });
const nordic = {
  id: 'nordic', nom: 'Nordic (ischios)', famille: 'calisthenie', paire: 'leg-curl',
  muscles: { primaires: ['ischio_jambiers'], secondaires: ['grand_fessier', 'triceps_sural'], stabilisateurs: ['erecteurs_du_rachis'], src: ['yagiz2026', 'sano2026'] },
  materiel: [{ type: 'tapis', centre: [0, 0.03, -0.03], taille: [0.6, 0.06, 0.34] }, { type: 'rouleau', fixe: [0, 0.264, -0.408], long: 0.55 }],
  ancres: [{ point: 'genou_g', vers: [0, 0.104, 0], axes: [0, 1, 1] }],
  base: {
    effort: 0.3, ...penche(3), bassin: { pos: [0, 0.55, 0], tangage: 3 }, tete: { flex: -4 },
    ...membres('pied', () => ({ extension: 48 })),
    ...membres('bras', (c, s) => ({ vers: [0.0 * s, -0.24, 0.24], pole: [0.8 * s, -0.6, -0.8], paume: [-0.3 * s, -0.8, 0.2], extension: 0 })),
  },
  regards: [[0, 'determine'], [0.5, 'concentre'], [1.6, 'force'], [2.7, 'surpris', { dy: 0.2 }], [3.3, 'force'], [4.2, 'souffle']],   // Résiste, voit le sol arriver, repousse.
  cles: [
    { t: 0, phase: 'À genoux, corps droit', pose: {} },
    { t: 0.4, phase: 'Descendre le plus lentement possible', pose: {} },
    { t: 1.5, phase: 'Descendre le plus lentement possible', pose: { effort: 0.8, ...penche(26) } },
    { t: 2.5, phase: 'Freiner jusqu’au bout', pose: { effort: 1, ...penche(48), ...membres('bras', (c, s) => ({ vers: [0.02 * s, -0.34, 0.20], paume: [-0.3 * s, -0.8, -0.5], extension: 20 })) } },
    { t: 3.0, phase: 'Les mains amortissent', pose: { effort: 0.7, ...penche(66), ...membres('bras', (c, s) => ({ vers: [0.05 * s, -0.385, 0.10], paume: [-0.1 * s, -0.4, -1], extension: 70 })) } },
    { t: 3.3, phase: 'Pousser pour remonter', pose: { effort: 0.5, ...penche(66), ...membres('bras', (c, s) => ({ vers: [0.05 * s, -0.385, 0.10], paume: [-0.1 * s, -0.4, -1], extension: 70 })) } },
    { t: 4.3, phase: 'À genoux', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Corps droit des genoux aux épaules : on ne casse pas aux hanches', a_sourcer: true },
    { point: 'genou_g', texte: 'Freiner la descente : c’est là que les ischios travaillent', src: ['pedersen2021'] },
  ],
};

// ---------- Mollets debout (salle : haltères, deux pieds ; calisthénie : un pied) ----------
const surPointe = (y, talon, un) => ({ bassin: { pos: [un ? 0.045 : 0, y, -0.055] }, pied_g: { talon }, jambe_g: { pointe: [un ? 0.075 : 0.12, 0.146, 0] }, ...(un ? {} : { pied_d: { talon }, jambe_d: { pointe: [-0.12, 0.146, 0] } }) });
const mollets = (un) => ({
  id: un ? 'mollets-un-pied' : 'mollets-halteres', nom: un ? 'Mollets sur un pied' : 'Mollets debout haltères',
  famille: un ? 'calisthenie' : 'salle', paire: un ? 'mollets-halteres' : 'mollets-un-pied',
  muscles: { primaires: ['triceps_sural'], secondaires: [], stabilisateurs: [], src: ['kinoshita2023'] },
  materiel: [{ type: 'banc', centre: [0, 0.07, 0.13], taille: [0.75, 0.14, 0.32] }, un ? { type: 'barre_fixe', hauteur: 1.24, z: 0.40 } : { type: 'halteres' }],
  base: {
    effort: 0.2, tete: { flex: -3 },
    bassin: { pos: [un ? 0.045 : 0, 1.095, -0.055], tangage: 3 },
    jambe_g: { pointe: [un ? 0.075 : 0.12, 0.156, 0] }, pied_g: { lacet: 5, talon: -14, orteilsAuSol: true },
    ...(un ? { jambe_d: { flex: 12, genou: 70, abd: -4 }, pied_d: { extension: 24 } } : { jambe_d: { pointe: [-0.12, 0.156, 0] }, pied_d: { lacet: 5, talon: -14, orteilsAuSol: true } }),
    ...membres('bras', (c, s) => un ? { prise: 0.21, pole: [0.4 * s, -1, -0.4], extension: 0 } : { vers: [0.09 * s, -0.555, 0.02], pole: [0.4 * s, -0.2, -1], paume: [-s, 0, 0], main: 'barre' }),
  },
  regards: un ? [[0, 'calme'], [0.35, 'force'], [1.0, 'clin'], [1.6, 'concentre', { fondu: 0.6 }], [2.6, 'souffle']] : [[0, 'determine'], [0.35, 'force'], [1.0, 'content'], [1.6, 'concentre', { fondu: 0.6 }], [2.6, 'souffle']],
  cles: [
    { t: 0, phase: 'Talons sous la marche, mollets étirés', pose: {} },
    { t: 0.3, phase: 'Monter sur la pointe', pose: {} },
    { t: 0.95, phase: 'Tout en haut', pose: { effort: 1, ...surPointe(1.189, 36, un) } },
    { t: 1.4, phase: 'Tout en haut', pose: { effort: 1, ...surPointe(1.189, 36, un) } },
    { t: 2.5, phase: 'Descente lente', pose: {} },
    { t: 2.9, phase: 'Talons sous la marche, mollets étirés', pose: {} },
  ],
  attention: [
    { point: 'genou_g', texte: 'Genou tendu : le mollet se développe plus que genou plié', src: ['kinoshita2023'] },
    { point: 'talon_g', texte: 'Descendre le talon sous la marche, puis monter tout en haut', a_sourcer: true },
  ],
});
const molletsHalteres = mollets(false), molletsUnPied = mollets(true);

// ---------- Crunch à la poulie (salle) ----------
const enroule = (tangage, l, th, t) => ({ bassin: { tangage }, lombaire: { flex: l }, thorax: { flex: th }, tete: { flex: t }, ...membres('jambe', () => ({ flex: tangage + 14, genou: 110, abd: -5 })) });
const crunchPoulie = {
  id: 'crunch-poulie', nom: 'Crunch à la poulie', famille: 'salle', paire: 'releve-jambes',
  muscles: { primaires: ['abdominaux'], secondaires: ['obliques'], stabilisateurs: [], src: ['escamilla2010'] },
  materiel: [{ type: 'cable', vers: 'g', corde: 'd', poulie: [0, 1.95, 0.62], colonne: [0, 0.86], repos: 0.83 }, { type: 'tapis', centre: [0, 0.03, -0.02], taille: [0.6, 0.06, 0.42] }],
  ancres: [{ point: 'genou_g', vers: [0, 0.101, 0], axes: [0, 1, 1] }],
  base: {
    effort: 0.2, ...enroule(6, 2, 4, 6), bassin: { pos: [0, 0.55, -0.1], tangage: 6 },
    ...membres('pied', () => ({ extension: 48 })),
    ...membres('bras', (c, s) => ({ vers: [-0.022 * s, 0.18, 0.18], buste: true, pole: [0.5 * s, -1, 0.5], poleTorse: true, paume: [-s, 0, 0], main: 'barre' })),
  },
  regards: [[0, 'calme'], [0.35, 'force', { dy: 0.1 }], [1.3, 'surpris', { dy: 0.15 }], [1.7, 'concentre', { fondu: 0.6 }], [2.7, 'souffle']],
  cles: [
    { t: 0, phase: 'À genoux, corde près de la tête', pose: {} },
    { t: 0.3, phase: 'Enrouler le dos', pose: {} },
    { t: 1.2, phase: 'Côtes vers le bassin', pose: { effort: 1, ...enroule(24, 36, 24, 10) } },
    { t: 1.55, phase: 'Côtes vers le bassin', pose: { effort: 1, ...enroule(24, 36, 24, 10) } },
    { t: 2.8, phase: 'Dérouler lentement', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'C’est le dos qui s’enroule, pas les bras qui tirent', a_sourcer: true },
    { point: 'bassin', texte: 'Hanches immobiles', a_sourcer: true },
  ],
};

// ---------- Relevé de jambes suspendu (calisthénie) ----------
const releveJambes = {
  id: 'releve-jambes', nom: 'Relevé de jambes suspendu', famille: 'calisthenie', paire: 'crunch-poulie',
  muscles: { primaires: ['abdominaux', 'obliques'], secondaires: ['grand_dorsal', 'quadriceps'], stabilisateurs: [], src: ['escamilla2006'] },
  materiel: [{ type: 'barre_fixe', hauteur: 2.35, z: 0.03 }],
  ancres: [{ point: 'epaules', vers: [0, 1.605, 0.01], axes: [0, 1, 1] }],
  base: { ...traction.base, effort: 0.2, ...membres('bras', (c, s) => ({ prise: 0.25, pole: [0.75 * s, -0.5, 0.75], extension: 2 })) },
  regards: [[0, 'determine'], [0.35, 'force', { dy: 0.1 }], [1.3, 'content'], [1.8, 'concentre', { fondu: 0.6 }], [3.0, 'souffle']],
  cles: [
    { t: 0, phase: 'Suspendu, corps immobile', pose: {} },
    { t: 0.3, phase: 'Monter les jambes sans élan', pose: {} },
    { t: 1.2, phase: 'Jambes à l’horizontale, bassin enroulé', pose: { effort: 1, bassin: { tangage: -26 }, lombaire: { flex: 24 }, tete: { flex: 4 }, ...membres('jambe', () => ({ flex: 72, genou: 8, abd: -4 })) } },
    { t: 1.6, phase: 'Jambes à l’horizontale, bassin enroulé', pose: { effort: 1, bassin: { tangage: -26 }, lombaire: { flex: 24 }, tete: { flex: 4 }, ...membres('jambe', () => ({ flex: 72, genou: 8, abd: -4 })) } },
    { t: 3.1, phase: 'Descente lente', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Enrouler le bassin en haut, pas seulement plier les hanches', a_sourcer: true },
    { point: 'main_g', texte: 'Un des exercices où tous les abdominaux travaillent le plus', src: ['escamilla2006'] },
  ],
};

// ---------- Pallof à la poulie (salle) ----------
const pousse = (z, y) => membres('bras', (c, s) => ({ vers: [-0.155 * s, y + 0.045 * s, z] }));
const pallof = {
  id: 'pallof', nom: 'Pallof à la poulie', famille: 'salle', paire: 'planche-laterale',
  muscles: { primaires: ['obliques'], secondaires: ['abdominaux'], stabilisateurs: ['moyen_fessier'], a_sourcer: true },
  materiel: [{ type: 'cable', vers: 'g', poulie: [1.05, 1.22, 0.30], colonne: [1.21, 0.30], repos: 0.96 }],
  base: { effort: 0.3, ...debout, tete: { flex: -2 }, omoplate: { avant: 6 },
    ...membres('bras', (c, s) => ({ ...pousse(0.17, -0.17)['bras_' + c], pole: [0.8 * s, -0.8, -0.4], paume: [-s, 0, 0], main: 'barre' })) },
  regards: [[0, 'determine'], [0.4, 'force'], [1.1, 'surpris', { dx: 0.2 }], [1.7, 'force', { dx: 0.15 }], [2.4, 'content'], [3.2, 'calme']],   // Le câble veut le faire tourner : il le surveille du coin de l'oeil.
  cles: [
    { t: 0, phase: 'Mains contre la poitrine', pose: {} },
    { t: 0.35, phase: 'Pousser droit devant', pose: {} },
    { t: 1.1, phase: 'Tenir sans tourner', pose: { effort: 1, omoplate: { avant: 16 }, ...pousse(0.50, -0.12) } },
    { t: 2.2, phase: 'Tenir sans tourner', pose: { effort: 1, omoplate: { avant: 16 }, ...pousse(0.50, -0.12) } },
    { t: 3.0, phase: 'Ramener lentement', pose: {} },
    { t: 3.4, phase: 'Mains contre la poitrine', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'Le câble tire sur le côté : le buste ne tourne pas', a_sourcer: true },
    { point: 'milieu_pied', texte: 'Trop facile ? Un support instable demande plus de contrôle', src: ['juanrecio2025'] },
  ],
};

// ---------- Planche latérale (calisthénie) ----------
const surCoude = { bras_g: { sol: [0.505, 0.057, 0.265], doigts: [0, 0, 1], pole: [0, -1, -0.9] }, bras_d: { vers: [-0.090, -0.315, -0.02], buste: true, pole: [-1, 0, -0.5], poleTorse: true, paume: [0, 0.6, -0.8], extension: 65 } };   // main du dessus posée sur la hanche
const mainHanche = { bras_d: { vers: [-0.038, -0.385, -0.02] } };
const plancheLaterale = {
  id: 'planche-laterale', nom: 'Planche latérale', famille: 'calisthenie', paire: 'pallof',
  muscles: { primaires: ['obliques'], secondaires: ['abdominaux'], stabilisateurs: ['moyen_fessier'], src: ['choi2020'] },
  materiel: [{ type: 'tapis', centre: [-0.2, 0.0125, 0.05], taille: [1.95, 0.025, 0.75] }],
  base: {
    effort: 0.3, bassin: { pos: [0, 0.285, 0], roulis: -84 }, lombaire: { incl: 24.7 }, thorax: { incl: 6 }, tete: { incl: -8 },
    jambe_g: { flex: 2, genou: 1, abd: -6 }, jambe_d: { flex: -2, genou: 1, abd: -6 }, ...membres('pied', () => ({ extension: 2 })), ...surCoude,
  },
  regards: [[0, 'calme'], [0.35, 'force'], [1.3, 'determine'], [2.0, 'surpris', { dx: 0.15 }], [2.5, 'force'], [3.4, 'souffle']],
  cles: [
    { t: 0, phase: 'Hanches basses', pose: {} },
    { t: 0.3, phase: 'Monter les hanches', pose: {} },
    { t: 1.1, phase: 'Corps droit, tenir', pose: { effort: 1, bassin: { pos: [0, 0.420, 0], roulis: -75.6 }, lombaire: { incl: 0 }, thorax: { incl: 0 }, tete: { incl: 0 }, ...mainHanche } },
    { t: 2.7, phase: 'Corps droit, tenir', pose: { effort: 1, bassin: { pos: [0, 0.418, 0], roulis: -75.7 }, lombaire: { incl: 0 }, thorax: { incl: 0 }, tete: { incl: 0 }, ...mainHanche } },
    { t: 3.7, phase: 'Descente contrôlée', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Hanches hautes : une ligne droite des pieds à la tête', a_sourcer: true },
    { point: 'epaule_g', texte: 'Épaule fragile ? Même travail en levant les deux jambes, allongé sur le côté', src: ['choi2020'] },
    { point: 'coude_g', texte: 'Coude juste sous l’épaule', a_sourcer: true },
  ],
};

// ---------- Roulette abdominale (salle) ----------
const roule = (tangage, flex, z) => ({ bassin: { tangage }, ...membres('jambe', () => ({ flex, genou: 95 + flex - tangage, abd: -5 })), barre: { d: [0, 0.09, z] } });
const roulette = {
  id: 'roulette', nom: 'Roulette abdominale', famille: 'salle', paire: 'planche',
  muscles: { primaires: ['abdominaux', 'obliques'], secondaires: ['grand_dorsal'], stabilisateurs: ['quadriceps'], src: ['escamilla2006'] },
  materiel: [{ type: 'roulette', rayon: 0.09 }, { type: 'tapis', centre: [0, 0.0125, -0.50], taille: [0.6, 0.025, 0.55] }],
  ancres: [{ point: 'genou_g', vers: [0, 0.067, -0.40], axes: [0, 1, 1] }],
  base: {
    effort: 0.3, ...roule(56, 56, 0.30), bassin: { pos: [0, 0.5, -0.4], tangage: 56 }, lombaire: { flex: 10 }, thorax: { flex: 8 }, tete: { flex: -14 }, omoplate: { avant: 12 },
    ...membres('pied', () => ({ extension: 48 })),
    ...membres('bras', (c, s) => ({ prise: 0.125, pole: [0.8 * s, -0.4, -1], extension: 0 })),
  },
  regards: [[0, 'determine'], [0.4, 'concentre'], [1.3, 'force'], [2.0, 'surpris', { dy: 0.15 }], [2.4, 'force'], [3.4, 'content'], [4.0, 'souffle']],
  cles: [
    { t: 0, phase: 'À genoux, roue sous les épaules', pose: {} },
    { t: 0.35, phase: 'Rouler loin devant', pose: {} },
    { t: 1.2, phase: 'Rouler loin devant', pose: { effort: 0.8, ...roule(72, 38, 0.865), lombaire: { flex: 8 }, thorax: { flex: 4 } } },
    { t: 2.0, phase: 'Corps allongé, abdos serrés', pose: { effort: 1, ...roule(82, 10, 1.205), lombaire: { flex: 4 }, thorax: { flex: 0 }, tete: { flex: -10 } } },
    { t: 2.3, phase: 'Corps allongé, abdos serrés', pose: { effort: 1, ...roule(82, 10, 1.205), lombaire: { flex: 4 }, thorax: { flex: 0 }, tete: { flex: -10 } } },
    { t: 3.1, phase: 'Revenir avec les abdos', pose: { effort: 1, ...roule(72, 38, 0.865), lombaire: { flex: 8 }, thorax: { flex: 4 } } },
    { t: 4.0, phase: 'À genoux', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'Ne jamais creuser le bas du dos : s’arrêter avant', a_sourcer: true },
    { point: 'main_g', texte: 'Un des exercices où tous les abdominaux travaillent le plus', src: ['escamilla2006'] },
  ],
};

// ---------- Planche (calisthénie) ----------
const planche = {
  id: 'planche', nom: 'Planche', famille: 'calisthenie', paire: 'roulette',
  muscles: { primaires: ['abdominaux', 'obliques'], secondaires: [], stabilisateurs: ['erecteurs_du_rachis', 'dentele_anterieur'], src: ['cortell2017', 'schoenfeld2014'] },
  materiel: [{ type: 'tapis', centre: [0, 0.0125, -0.25], taille: [0.75, 0.025, 1.95] }],
  base: {
    effort: 0.3, bassin: { pos: [0, 0.235, -0.25], tangage: 71.2 }, lombaire: { flex: 0 }, thorax: { flex: 2 }, tete: { flex: -12 }, omoplate: { avant: 8 },
    ...membres('jambe', (c, s) => ({ cible: [0.10 * s, 0.179, -1.125], pole: [0, -1, 0.15] })), ...membres('pied', () => ({ talon: 80, orteilsAuSol: true })),
    ...membres('bras', (c, s) => ({ sol: [0.17 * s, 0.067, 0.50], doigts: [-0.1 * s, 0, 1], pole: [0.2 * s, -1, -0.9] })),
  },
  regards: [[0, 'calme'], [0.35, 'force'], [1.4, 'determine'], [2.2, 'concentre', { dy: 0.12 }], [2.8, 'force'], [3.6, 'souffle']],
  cles: [
    { t: 0, phase: 'Genoux au sol', pose: {} },
    { t: 0.3, phase: 'Décoller les genoux', pose: {} },
    { t: 1.0, phase: 'Corps droit, fessiers serrés', pose: { effort: 1, bassin: { pos: [0, 0.310, -0.232], tangage: 81 }, lombaire: { flex: 2 }, omoplate: { avant: 2 } } },
    { t: 1.5, phase: 'Rentrer le bassin, serrer les omoplates', pose: { effort: 1, bassin: { pos: [0, 0.278, -0.225], tangage: 76 }, lombaire: { flex: 10 }, thorax: { flex: -2 }, omoplate: { avant: -8 } } },
    { t: 3.0, phase: 'Rentrer le bassin, serrer les omoplates', pose: { effort: 1, bassin: { pos: [0, 0.278, -0.225], tangage: 76 }, lombaire: { flex: 10 }, thorax: { flex: -2 }, omoplate: { avant: -8 } } },
    { t: 3.9, phase: 'Reposer les genoux', pose: {} },
  ],
  attention: [
    { point: 'bassin', texte: 'Rentrer le bassin et serrer les omoplates : les abdominaux travaillent plus', src: ['cortell2017'] },
    { point: 'coude_g', texte: 'Plus dur : avancer les coudes devant les épaules', src: ['schoenfeld2014'] },
  ],
};

// ---------- Adducteurs à la machine (salle) ----------
const ecarteJambes = (a) => membres('jambe', () => ({ flex: 78, genou: 80, abd: a }));
const adducteurs = {
  id: 'adducteurs-machine', nom: 'Adducteurs à la machine', famille: 'salle', paire: 'copenhagen',
  muscles: { primaires: ['adducteurs'], secondaires: [], stabilisateurs: [], a_sourcer: true },
  materiel: [{ type: 'banc_incline', angle: 80, charniere: [0.56, -0.083], assise: 0.35, dossier: 0.72 }, { type: 'coussins_genoux', recul: 0.108 }, { type: 'paralleles', x: 0.33, hauteur: 0.62, long: 0.20, z: -0.07 }],
  base: {
    effort: 0.2, bassin: { pos: [0, 0.655, 0], tangage: -9 }, tete: { flex: 6 },
    ...ecarteJambes(34), ...membres('pied', () => ({ extension: 0 })),
    ...membres('bras', (c, s) => ({ tient: { d: [0.33 * s, 0.62, -0.05], axe: [0, 0, -s] }, pole: [0.6 * s, 0, -1], extension: 0 })),
  },
  regards: [[0, 'calme'], [0.3, 'force'], [1.2, 'content'], [1.6, 'concentre', { fondu: 0.6 }], [2.8, 'souffle']],
  cles: [
    { t: 0, phase: 'Jambes écartées', pose: {} },
    { t: 0.3, phase: 'Serrer les cuisses', pose: {} },
    { t: 1.1, phase: 'Genoux rapprochés', pose: { effort: 1, ...ecarteJambes(2) } },
    { t: 1.5, phase: 'Genoux rapprochés', pose: { effort: 1, ...ecarteJambes(2) } },
    { t: 2.9, phase: 'Ouvrir lentement', pose: {} },
  ],
  attention: [
    { point: 'genou_g', texte: 'Pousser avec les genoux, pas avec les pieds', a_sourcer: true },
    { point: 'bassin', texte: 'Dos et bassin collés au dossier', a_sourcer: true },
  ],
};

// ---------- Copenhagen (calisthénie) ----------
const copenhagen = {
  id: 'copenhagen', nom: 'Planche Copenhagen', famille: 'calisthenie', paire: 'adducteurs-machine',
  muscles: { primaires: ['adducteurs'], secondaires: ['obliques'], stabilisateurs: ['moyen_fessier'], src: ['serner2014', 'schaber2021'] },
  materiel: [{ type: 'banc', centre: [-0.90, 0.205, 0], taille: [0.28, 0.41, 0.95] }, { type: 'tapis', centre: [0.2, 0.0125, 0.05], taille: [1.0, 0.025, 0.75] }],
  base: {
    effort: 0.3, bassin: { pos: [0, 0.345, 0], roulis: -86 }, lombaire: { incl: 19 }, thorax: { incl: 4 }, tete: { incl: -8 },
    jambe_d: { cible: [-0.895, 0.474, 0], pole: [0, 0, 1] }, pied_d: { suitJambe: 25 },
    jambe_g: { flex: 4, genou: 2, abd: 0 }, pied_g: { extension: 5 }, ...surCoude,
  },
  regards: [[0, 'determine'], [0.35, 'force'], [1.2, 'surpris'], [1.6, 'force'], [2.2, 'concentre', { fondu: 0.6 }], [3.2, 'souffle']],
  cles: [
    { t: 0, phase: 'Pied du haut sur le banc, hanches basses', pose: {} },
    { t: 0.3, phase: 'Monter en serrant les cuisses', pose: {} },
    { t: 1.1, phase: 'Corps droit, jambes serrées', pose: { effort: 1, bassin: { pos: [0, 0.475, 0], roulis: -82.2 }, lombaire: { incl: 0 }, thorax: { incl: 0 }, tete: { incl: 0 }, ...mainHanche, jambe_g: { abd: 1 } } },
    { t: 1.8, phase: 'Corps droit, jambes serrées', pose: { effort: 1, bassin: { pos: [0, 0.475, 0], roulis: -82.2 }, lombaire: { incl: 0 }, thorax: { incl: 0 }, tete: { incl: 0 }, ...mainHanche, jambe_g: { abd: 1 } } },
    { t: 3.2, phase: 'Descente lente', pose: {} },
  ],
  attention: [
    { point: 'genou_d', texte: 'Plus facile : le genou sur le banc plutôt que le pied', src: ['marusic2026'] },
    { point: 'hanche_d', texte: 'Très intense pour les adducteurs : commencer par peu de répétitions', src: ['serner2014'] },
  ],
};

// ---------- Rowing un bras haltère (salle) ----------
const rowingUnBras = {
  id: 'rowing-un-bras', nom: 'Rowing un bras haltère', famille: 'salle', paire: 'rowing-archer',
  muscles: { primaires: ['grand_dorsal', 'trapeze_moyen'], secondaires: ['deltoide_posterieur', 'biceps_brachial'], stabilisateurs: ['obliques', 'erecteurs_du_rachis'], src: ['fenwick2009', 'saeterbakken2015'] },
  materiel: [{ type: 'banc', centre: [0.15, 0.240, 0.20], taille: [0.30, 0.48, 1.20] }, { type: 'halteres', cotes: ['d'] }],
  base: {
    effort: 0.25, bassin: { pos: [0.03, 0.955, -0.05], tangage: 84 }, lombaire: { flex: -3 }, thorax: { flex: -2 }, tete: { flex: -18 }, omoplate: { avant: 8 },
    jambe_g: { flex: 84, genou: 96, abd: -2 }, pied_g: { extension: 48 }, jambe_d: { cible: [-0.20, 0.075, -0.13] }, pied_d: { lacet: 10 },
    bras_g: { sol: [0.19, 0.512, 0.46], doigts: [0.1, 0, 1], pole: [1, 0, -0.6] },
    bras_d: { vers: [0, -0.55, 0.03], pole: [-0.35, 0.6, -1], paume: [1, 0, 0], main: 'barre' },
  },
  regards: [[0, 'determine', { dy: 0.1 }], [0.4, 'force'], [1.15, 'clin'], [1.6, 'concentre', { fondu: 0.6 }], [2.6, 'souffle']],
  cles: [
    { t: 0, phase: 'Bras tendu, dos plat', pose: {} },
    { t: 0.35, phase: 'Tirer le coude vers la hanche', pose: {} },
    { t: 0.75, phase: 'Tirer le coude vers la hanche', pose: { effort: 1, omoplate: { avant: 0 }, bras_d: { vers: [-0.06, -0.41, -0.10] } } },
    { t: 1.15, phase: 'Haltère à la hanche', pose: { effort: 1, omoplate: { avant: -10 }, bras_d: { vers: [-0.10, -0.235, -0.22] } } },
    { t: 1.5, phase: 'Haltère à la hanche', pose: { effort: 1, omoplate: { avant: -10 }, bras_d: { vers: [-0.10, -0.235, -0.22] } } },
    { t: 2.8, phase: 'Descente contrôlée', pose: {} },
  ],
  attention: [
    { point: 'lombaire', texte: 'Un seul bras : les obliques travaillent plus pour empêcher de tourner', src: ['saeterbakken2015'] },
    { point: 'coude_d', texte: 'Le coude longe le corps et monte vers la hanche', a_sourcer: true },
  ],
};

// ---------- Rowing archer (calisthénie) ----------
const rowingArcher = {
  ...rowingInverse, id: 'rowing-archer', nom: 'Rowing archer', paire: 'rowing-un-bras',
  materiel: [{ type: 'barre_fixe', hauteur: 0.90, z: 0, demi: 0.95 }],
  ancres: [{ point: 'talons', vers: [0, 0.012, 1.03] }],   // pieds fixes : le corps pivote autour des talons
  base: { ...rowingInverse.base, ...membres('bras', (c, s) => ({ prise: 0.53, pole: [0.75 * s, -0.8, 0.1], extension: 2 })), bassin: { pos: [0, 0.3, 0.1], tangage: -80 } },
  regards: [[0, 'calme', { dy: -0.1 }], [0.4, 'determine', { dx: 0.2 }], [0.8, 'force'], [1.4, 'clin'], [1.8, 'concentre', { fondu: 0.6 }], [2.7, 'souffle']],
  cles: [
    { t: 0, phase: 'Bras tendus, prise très large', pose: {} },
    { t: 0.35, phase: 'Tirer vers une seule main', pose: {} },
    { t: 0.9, phase: 'Tirer vers une seule main', pose: { effort: 1, bassin: { lacet: -5.3, tangage: -69 }, omoplate: { avant: -4 } } },
    { t: 1.45, phase: 'Poitrine à la main, l’autre bras tendu', pose: { effort: 1, bassin: { lacet: -10.7, tangage: -59.4 }, omoplate: { avant: -12, haut: -4 } } },
    { t: 1.8, phase: 'Poitrine à la main, l’autre bras tendu', pose: { effort: 1, bassin: { lacet: -10.7, tangage: -59.4 }, omoplate: { avant: -12, haut: -4 } } },
    { t: 2.7, phase: 'Descente contrôlée', pose: { effort: 0.6, bassin: { lacet: -4.1, tangage: -71 }, omoplate: { avant: -2 } } },
    { t: 3.5, phase: 'Bras tendus', pose: {} },
  ],
  attention: [
    { point: 'coude_d', texte: 'L’autre bras reste tendu : il aide, il ne tire pas', a_sourcer: true },
    { point: 'epaules', texte: 'Serrer les omoplates en tirant', src: ['youdas2020'] },
    { point: 'bassin', texte: 'Corps droit des talons à la tête, puis changer de côté', a_sourcer: true },
  ],
};

export const BASE = [squatBarre, squatPDC, developpe, pompe, tirage, traction, rowing, rowingInverse, militaire, pompePike, roumain, souleveUneJambe, hipThrust, pontUneJambe, bulgareHalteres, bulgare, incline, pompeHaute, tricepsPoulie, dips, curl, tractionSup, laterale, equilibre, oiseau, ytw, legCurl, nordic, molletsHalteres, molletsUnPied, crunchPoulie, releveJambes, pallof, plancheLaterale, roulette, planche, adducteurs, copenhagen, rowingUnBras, rowingArcher];
export { hautTraction, traction, pompe, rowingInverse, developpe, couche, suspendu, squatPDC, equilibre, dips, releveJambes };
