// Les objets de l'avatar. Une place par objet ; « modele » : objet 3D rangé dans 3d/objets/ (outils/avatar/) ; sinon il est dessiné par le code (3d/avatar3d.js).
export const RARETES = { commun: { nom: 'Commun', css: '#9fb0c3' }, rare: { nom: 'Rare', css: '#4aa8ff' }, epique: { nom: 'Épique', css: '#b46bff' }, legendaire: { nom: 'Légendaire', css: '#ffb930' }, unique: { nom: 'Unique', css: '#ff5d8f' } };
export const PLACES = { tete: 'Tête', yeux: 'Regard', torse: 'Torse', epaules: 'Épaules', bras: 'Bras', pieds: 'Pieds', dos: 'Dos', corps: 'Matière', aura: 'Aura', decor: 'Décor' };
const D = { depart: true }, M = { modele: true };
const L = (rarete, l) => l.map(([id, place, nom, plus]) => ({ id, place, nom, rarete, ...plus }));
export const COLLECTION = [
  ...L('commun', [
    ['visiere', 'tete', 'Casque d’origine', D], ['regard-cyan', 'yeux', 'Regard cyan', { ...D, couleur: '#39e6ff' }], ['corps-ardoise', 'corps', 'Ardoise', D], ['decor-atelier', 'decor', 'Atelier', D],
    ['casque-foulee', 'tete', 'Casque Foulée', M], ['casque-carbone', 'tete', 'Casque Carbone', M], ['bandeau', 'tete', 'Bandeau de lumière'], ['torse-foulee', 'torse', 'Plastron Foulée', M], ['epaules-foulee', 'epaules', 'Épaulières Foulée', M],
    ['bras-foulee', 'bras', 'Brassards Foulée', M], ['pieds-foulee', 'pieds', 'Chaussures Foulée', M], ['regard-vert', 'yeux', 'Regard menthe', { couleur: '#4dffa0' }], ['regard-ambre', 'yeux', 'Regard ambre', { couleur: '#ffb43d' }],
    ['corps-bronze', 'corps', 'Bronze'], ['aura-vapeur', 'aura', 'Vapeur'], ['decor-piste', 'decor', 'La piste']]),
  ...L('rare', [
    ['casque-braise', 'tete', 'Casque Braise', M], ['casque-glacier', 'tete', 'Casque Glacier', M], ['renard', 'tete', 'Renard de papier'], ['torse-braise', 'torse', 'Plastron Braise', M], ['epaules-braise', 'epaules', 'Épaulières Braise', M],
    ['bras-glacier', 'bras', 'Brassards Glacier', M], ['pieds-braise', 'pieds', 'Chaussures Braise', M], ['dos-fusees', 'dos', 'Fusées dorsales', M], ['regard-rose', 'yeux', 'Regard néon', { couleur: '#ff5ccf' }], ['corps-marine', 'corps', 'Marine profond'],
    ['aura-flamme', 'aura', 'Flamme'], ['decor-crete', 'decor', 'La crête à l’aube']]),
  ...L('epique', [
    ['casque-foudre', 'tete', 'Casque Foudre', M], ['kintsugi', 'tete', 'Masque kintsugi'], ['torse-foudre', 'torse', 'Plastron Foudre', M], ['epaules-foudre', 'epaules', 'Épaulières Foudre', M], ['bras-foudre', 'bras', 'Brassards Foudre', M],
    ['pieds-foudre', 'pieds', 'Bottes Foudre', M], ['dos-foudre', 'dos', 'Ailes de foudre', M], ['regard-or', 'yeux', 'Regard d’or', { couleur: '#ffe27a' }], ['corps-obsidienne', 'corps', 'Obsidienne fêlée'], ['aura-eclairs', 'aura', 'Éclairs'], ['decor-orage', 'decor', 'Cœur de l’orage']]),
  ...L('legendaire', [
    ['casque-nova', 'tete', 'Casque Nova', M], ['torse-nova', 'torse', 'Plastron Nova', M], ['epaules-nova', 'epaules', 'Épaulières Nova', M], ['pieds-nova', 'pieds', 'Bottes ailées Nova', M], ['dos-nova', 'dos', 'Ailes Nova', M],
    ['corps-kintsugi', 'corps', 'Porcelaine et or'], ['aura-nova', 'aura', 'Aura Nova'], ['decor-espace', 'decor', 'Au-dessus des nuages']]),
  ...L('unique', [['couronne', 'tete', 'Couronne', M]]),
];
const PAR_ID = new Map(COLLECTION.map((x) => [x.id, x]));
export const objet = (id) => PAR_ID.get(id) || null, depart = (place) => COLLECTION.find((x) => x.place === place && x.depart) || null;
