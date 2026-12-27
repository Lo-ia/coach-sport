// Mode hors connexion : l'appli entière (3D comprise) est gardée sur l'appareil. VERSION est recalculée par « node outils/qualite/version_appli.js --ecrire ».
const VERSION = '30f64ff88f88';
// FICHIERS : sans eux l'appli ne marche pas. LOURDS : images et tout ce qui ne sert qu'à la 3D, gardés à part pour qu'un seul raté n'empêche pas le reste.
const FICHIERS = [
  './index.html', './style.css', './manifest.webmanifest',
  './js/agenda.js', './js/appareils.js', './js/appli.js', './js/athlete.js', './js/biblio-course.js', './js/coach.js', './js/commun.js', './js/course.js', './js/courses.js', './js/editeur.js', './js/guide.js', './js/icones.js', './js/ia.js', './js/intervals.js', './js/kine.js', './js/muscu.js', './js/notes.js', './js/outils.js', './js/parcours.js', './js/partage.js', './js/progres.js', './js/relais.js', './js/seances-course.js', './js/seances.js', './js/stockage.js', './js/suivi.js', './js/synchro.js', './js/vma.js',
  './3d/exercices.js', './3d/exercices_base.js', './3d/exercices_suite.js', './3d/figures.js', './3d/sources.js', './3d/kine.js',
];
const LOURDS = ['./js/vue3d.js', './3d/mouvement.js', './3d/regards.js', './3d/materiel.js', './3d/humain.js', './3d/masques.js', './vignettes.webp', './icones/casque-192.png', './icones/casque-512.png', './3d/corps_repos.json', './3d/corps_muscles.json', './3d/corps_muscles.bin', './3d/corps.glb'];
const TROIS = 'https://unpkg.com/three@0.160.0/', MODULES = ['build/three.module.js', 'examples/jsm/controls/OrbitControls.js', 'examples/jsm/environments/RoomEnvironment.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js'].map((f) => TROIS + f);
const CACHE = 'coach-sport-' + VERSION;

const neuf = (f) => new Request(f, { cache: 'reload' });
const EN_TOUT = FICHIERS.length + LOURDS.length + MODULES.length;
// Ce qui manque dans la réserve. Un fichier lourd introuvable n'arrête rien : il sera redemandé à l'ouverture suivante, et les réserves d'avant, gardées jusque-là, dépannent sans internet.
async function remplir() {
  const c = await caches.open(CACHE), la = new Set((await c.keys()).map((r) => r.url)), manque = (l) => l.filter((f) => !la.has(new URL(f, location.href).href));
  await c.addAll(manque(FICHIERS).map(neuf));
  await Promise.all(manque([...LOURDS, ...MODULES]).map((f) => c.add(f.startsWith('.') ? neuf(f) : f).catch(() => {})));
}
async function ranger() { if ((await (await caches.open(CACHE)).keys()).length >= EN_TOUT) await Promise.all((await caches.keys()).filter((k) => k.startsWith('coach-sport-') && k !== CACHE).map((k) => caches.delete(k))); }
self.addEventListener('install', (e) => e.waitUntil(remplir().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(ranger().then(() => self.clients.claim())));
// Fichiers de l'appli : ceux gardés sur l'appareil. Tout le reste, dont Intervals, passe directement par internet et n'est jamais gardé.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url);
  if (u.origin !== location.origin && !u.href.startsWith(TROIS)) return;
  // Une autre appli à la même adresse peut vider cette réserve : on la refait à l'ouverture suivante avec internet.
  if (e.request.mode === 'navigate') e.waitUntil(caches.open(CACHE).then((c) => c.keys()).then((l) => (l.length < EN_TOUT ? remplir().then(ranger) : null)).catch(() => {}));
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true })) || fetch(e.request).catch(async (x) => { const vieux = await caches.match(e.request, { ignoreSearch: true }); if (vieux) return vieux; throw x; })));
});
