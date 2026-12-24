// Parcours de progression vers les figures. Chaque étape : un mouvement 3D et le repère pour passer à la suivante.
// Les repères sont des usages d'entraîneurs, choisis prudents : aucune étude ne valide ces seuils (« src » = ce qui est réellement étudié).
export const PARCOURS = [
  { id: 'pompes', nom: 'Pompe à une main', src: ['kotarsky2018'], etapes: [
    ['pompe-inclinee', '3 × 15'], ['pompe-genoux', '3 × 15'], ['pompe', '3 × 15'], ['pompe-diamant', '3 × 12'], ['pompe-archer', '3 × 8 par bras'], ['pompe-une-main', '3 × 3 par bras']] },
  { id: 'muscle-up', nom: 'Muscle-up', src: ['walker2023'], etapes: [
    ['traction-scapulaire', '3 × 10'], ['traction-negative', '3 × 5, descente de 5 s'], ['traction', '3 × 8'], ['dips', '3 × 10'], ['traction-poitrine', '3 × 5'], ['dips-barre', '3 × 8'], ['muscle-up', '3 × 3']] },
  { id: 'traction-un-bras', nom: 'Traction à un bras', etapes: [
    ['traction', '3 × 12'], ['traction-poitrine', '3 × 6'], ['traction-archer', '3 × 6 par bras'], ['traction-un-bras', '3 × 1 par bras']] },
  { id: 'front-lever', nom: 'Front lever', etapes: [
    ['hollow', '3 × 40 s'], ['traction', '3 × 8'], ['front-lever-groupe', '3 × 15 s'], ['front-lever-groupe-avance', '3 × 12 s'], ['front-lever-une-jambe', '3 × 10 s par jambe'], ['front-lever-ecart', '3 × 8 s'], ['front-lever', '3 × 5 s']] },
  { id: 'back-lever', nom: 'Back lever', etapes: [
    ['traction', '3 × 5'], ['skin-the-cat', '3 × 5'], ['back-lever-groupe', '3 × 15 s'], ['back-lever', '3 × 5 s']] },
  { id: 'planche', nom: 'Planche complète', src: ['wang2023'], etapes: [
    ['pompe', '3 × 15'], ['planche-inclinee', '3 × 20 s'], ['pompe-pseudo-planche', '3 × 8'], ['grenouille', '3 × 30 s'], ['planche-groupee', '3 × 15 s'], ['planche-ecart', '3 × 8 s'], ['full-planche', '3 × 3 s']] },
  { id: 'equilibre', nom: 'Pompe en équilibre', src: ['kochanowicz2018'], etapes: [
    ['pompe-pike', '3 × 10'], ['equilibre-mur', '3 × 45 s'], ['pompe-pike-surelevee', '3 × 8'], ['equilibre-libre', '3 × 15 s'], ['pompe-equilibre', '3 × 5']] },
  { id: 'pistol', nom: 'Pistol squat', etapes: [
    ['squat-pdc', '3 × 20'], ['fente-bulgare', '3 × 12 par jambe'], ['pistol-banc', '3 × 8 par jambe'], ['pistol', '3 × 5 par jambe']] },
  { id: 'l-sit', nom: 'L-sit', etapes: [
    ['releve-genoux', '3 × 12'], ['l-sit-groupe', '3 × 20 s'], ['l-sit-une-jambe', '3 × 15 s par jambe'], ['l-sit', '3 × 10 s']] },
  { id: 'dragon-flag', nom: 'Dragon flag', etapes: [
    ['hollow', '3 × 40 s'], ['releve-genoux', '3 × 12'], ['releve-jambes', '3 × 10'], ['pointes-barre', '3 × 8'], ['dragon-flag-groupe', '3 × 8'], ['dragon-flag', '3 × 5']] },
  { id: 'drapeau', nom: 'Drapeau humain', etapes: [
    ['traction', '3 × 10'], ['planche-laterale', '3 × 45 s par côté'], ['pompe-pike-surelevee', '3 × 8'], ['drapeau-groupe', '3 × 10 s par côté'], ['drapeau', '3 × 3 s par côté']] },
].map((p) => ({ src: [], ...p, etapes: p.etapes.map(([exo, but]) => ({ exo, but })) }));

// Progression gardée sur l'appareil : { identifiant du parcours : nombre d'étapes réussies }.
export const verifierProgres = (o) => Object.fromEntries(PARCOURS.map((p) => [p.id, Math.min(p.etapes.length, Math.floor(+o?.[p.id]) || 0)]).filter(([, n]) => n > 0));
export const reussies = (progres, p) => Math.min(p.etapes.length, progres?.[p.id] || 0);
