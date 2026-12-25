// Catalogue complet des mouvements 3D. L'ordre est celui de la planche d'images (appli/vignettes.webp) : toujours ajouter à la fin.
import { BASE } from './exercices_base.js';
import { SUITE } from './exercices_suite.js';
import { FIGURES } from './figures.js';
import { KINE } from './kine.js';

export const EXERCICES = [...BASE, ...SUITE, ...FIGURES, ...KINE];
