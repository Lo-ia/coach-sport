// Icônes au trait, dessinées ici : aucune image ni police à charger.
const TRACES = {
  jour: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8', agenda: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M4 10h16M8 3v4M16 3v4',
  exercices: 'M7 6v12M17 6v12M3.5 9v6M20.5 9v6M7 12h10', athletes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20c0-3.5 2.6-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5c2 .8 3 2.8 3 5.5',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4', course: 'M3 12h4l3-8 4 16 3-8h4', muscu: 'M7 6v12M17 6v12M3.5 9v6M20.5 9v6M7 12h10',
  photo: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.250 3.250 0 1 0 0-6.500 3.250 3.250 0 0 0 0 6.500z',
  avatar: 'M5 13a7 7 0 0 1 14 0v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM5 13h14M8.500 16h2M13.500 16h2M12 6V3M8 7 6.500 4.500M16 7l1.500-2.500', progres: 'M4 19h16M7 16v-4M12 16V5M17 16V9',
  fait: 'M5 12.500l4.5 4.500L19 7.5', menu: 'M5 12h.01M12 12h.01M19 12h.01', gauche: 'M15 5l-7 7 7 7', droite: 'M9 5l7 7-7 7', fermer: 'M6 6l12 12M18 6 6 18', pause: 'M9 5v14M15 5v14', lecture: 'M8 5l11 7-11 7z', angle: 'M4 12a8 8 0 1 0 2.5-5.800M4 4v4.500h4.5',
  moins: 'M6 12h12', plus: 'M12 6v12M6 12h12', chrono: 'M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M12 10v4M10 3h4', echange: 'M4 8h14l-3.5-3.500M20 16H6l3.5 3.5', envoyer: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', coller: 'M9 5H6v15h12V5h-3M9 3.500h6v3H9z', chercher: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4',
};
const SVG = 'http://www.w3.org/2000/svg';
export function icone(nom) {
  const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRACES[nom]); s.append(p); return s;
}
