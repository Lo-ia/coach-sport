// Mode hors connexion : l'appli entière (3D comprise) est gardée sur l'appareil. VERSION est recalculée par « node outils/qualite/version_appli.js --ecrire ».
const VERSION = 'a0e4ab0ec3f7';
const FICHIERS = [
  './index.html', './style.css', './vignettes.webp', './manifest.webmanifest', './icones/icone-192.png', './icones/icone-512.png',
  './js/agenda.js', './js/appareils.js', './js/appli.js', './js/athlete.js', './js/biblio-course.js', './js/coach.js', './js/commun.js', './js/course.js', './js/editeur.js', './js/guide.js', './js/icones.js', './js/ia.js', './js/intervals.js', './js/kine.js', './js/muscu.js', './js/outils.js', './js/parcours.js', './js/partage.js', './js/relais.js', './js/seances-course.js', './js/seances.js', './js/stockage.js', './js/suivi.js', './js/synchro.js', './js/vma.js', './js/vue3d.js',
  './3d/exercices.js', './3d/exercices_base.js', './3d/exercices_suite.js', './3d/figures.js', './3d/sources.js', './3d/mouvement.js', './3d/regards.js', './3d/materiel.js', './3d/humain.js', './3d/kine.js', './3d/masques.js', './3d/corps_repos.json', './3d/corps_muscles.json', './3d/corps_muscles.bin', './3d/corps.glb',
];
const TROIS = 'https://unpkg.com/three@0.160.0/', MODULES = ['build/three.module.js', 'examples/jsm/controls/OrbitControls.js', 'examples/jsm/environments/RoomEnvironment.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js'].map((f) => TROIS + f);
const CACHE = 'coach-sport-' + VERSION;

const remplir = () => caches.open(CACHE).then((c) => c.addAll([...FICHIERS.map((f) => new Request(f, { cache: 'reload' })), ...MODULES]));
self.addEventListener('install', (e) => e.waitUntil(remplir().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('coach-sport-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Fichiers de l'appli : ceux gardés sur l'appareil. Tout le reste, dont Intervals, passe directement par internet et n'est jamais gardé.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url);
  if (u.origin !== location.origin && !u.href.startsWith(TROIS)) return;
  // Une autre appli à la même adresse peut vider cette réserve : on la refait à l'ouverture suivante avec internet.
  if (e.request.mode === 'navigate') e.waitUntil(caches.open(CACHE).then((c) => c.keys()).then((l) => (l.length < FICHIERS.length + MODULES.length ? remplir() : null)).catch(() => {}));
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
