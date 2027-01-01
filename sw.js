// Mode hors connexion : l'appli entière (3D comprise) est gardée sur l'appareil. VERSION est recalculée par « node outils/qualite/version_appli.js --ecrire ».
const VERSION = 'b878c71a05e8';
// FICHIERS : sans eux l'appli ne marche pas. LOURDS : images et tout ce qui ne sert qu'à la 3D, gardés à part pour qu'un seul raté n'empêche pas le reste.
const FICHIERS = [
  './index.html', './style.css', './manifest.webmanifest',
  './js/agenda.js', './js/appareils.js', './js/appli.js', './js/athlete.js', './js/avatar.js', './js/biblio-course.js', './js/carnet.js', './js/coach.js', './js/collection.js', './js/commun.js', './js/course.js', './js/courses.js', './js/double.js', './js/ecran-avatar.js', './js/editeur.js', './js/guide.js', './js/icones.js', './js/ia.js', './js/intervals.js', './js/kine.js', './js/muscu.js', './js/notes.js', './js/outils.js', './js/parcours.js', './js/partage.js', './js/progres.js', './js/quetes.js', './js/relais.js', './js/seances-course.js', './js/seances.js', './js/stockage.js', './js/suivi.js', './js/synchro.js', './js/vma.js',
  './3d/exercices.js', './3d/exercices_base.js', './3d/exercices_suite.js', './3d/figures.js', './3d/sources.js', './3d/kine.js',
];
// Programmes de la 3D : ils s'appellent entre eux, donc gardés tous ensemble ou pas du tout. Sans eux, ceux de la version d'avant dépannent, eux aussi au complet.
const PROGRAMMES_3D = ['./js/vue3d.js', './3d/mouvement.js', './3d/regards.js', './3d/materiel.js', './3d/humain.js', './3d/masques.js', './3d/avatar3d.js', './3d/attente.js', './3d/gestes.js', './3d/humains.js', './3d/objets.js'];
const LOURDS = ['./vignettes.webp', './avatar.webp', './gestes.webp', './icones/casque-192.png', './icones/casque-512.png', './3d/corps_repos.json', './3d/corps_muscles.json', './3d/corps_muscles.bin', './3d/corps.glb', './3d/corps_femme.json', './3d/corps_femme.bin'];
const TROIS = 'https://unpkg.com/three@0.160.0/', MODULES = ['build/three.module.js', 'examples/jsm/controls/OrbitControls.js', 'examples/jsm/environments/RoomEnvironment.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js'].map((f) => TROIS + f);
// Objets de l'avatar : chacun n'est gardé qu'une fois porté, dans une réserve à part que les mises à jour de l'appli ne vident pas. OBJETS donne la version de chacun, écrite par le même outil que VERSION.
const OBJETS = {"bras-foudre.glb":"831f01f2","bras-foulee.glb":"b1618705","bras-glacier.glb":"a112f9e9","casque-braise.glb":"55396cab","casque-carbone.glb":"709b8146","casque-foudre.glb":"73e0425f","casque-foulee.glb":"37e9857b","casque-glacier.glb":"094b3b2c","casque-nova.glb":"54e152f4","couronne.glb":"6e79f1b5","dos-foudre.glb":"189b7e94","dos-fusees.glb":"df99a262","dos-nova.glb":"1e6504ca","epaules-braise.glb":"d073464e","epaules-foudre.glb":"60a4ffd4","epaules-foulee.glb":"e52d4391","epaules-nova.glb":"1f228c95","pieds-braise.glb":"ebc1443b","pieds-foudre.glb":"ec19da4c","pieds-foulee.glb":"20e9cab4","pieds-nova.glb":"718ca380","torse-braise.glb":"a5791945","torse-foudre.glb":"9725af70","torse-foulee.glb":"54a59290","torse-nova.glb":"4e050d06"};
const CACHE = 'coach-sport-' + VERSION, CACHE_OBJETS = 'coach-sport-objets';

const neuf = (f) => new Request(f, { cache: 'reload' });
const EN_TOUT = FICHIERS.length + PROGRAMMES_3D.length + LOURDS.length + MODULES.length;
// Ce qui manque dans la réserve. Un fichier lourd introuvable n'arrête rien : il sera redemandé à l'ouverture suivante, et les réserves d'avant, gardées jusque-là, dépannent sans internet.
async function remplir() {
  const c = await caches.open(CACHE), la = new Set((await c.keys()).map((r) => r.url)), manque = (l) => l.filter((f) => !la.has(new URL(f, location.href).href));
  await c.addAll(manque(FICHIERS).map(neuf));
  await c.addAll(manque(PROGRAMMES_3D).map(neuf)).catch(() => {});
  await Promise.all(manque([...LOURDS, ...MODULES]).map((f) => c.add(f.startsWith('.') ? neuf(f) : f).catch(() => {})));
}
// Réserve d'où viennent les programmes de la 3D : celle de cette version si elle les a tous, sinon une réserve d'avant complète, jamais deux versions mêlées. Aucune : internet.
const choisies = new Map(), DANS_3D = new Set(PROGRAMMES_3D.map((f) => new URL(f, location.href).href)); let rate = -Infinity;
// Complète : chaque programme de la 3D gardé y trouve tous ceux de la 3D qu'il appelle ; les autres sont servis à part.
async function complete(x) {
  let vue = false; for (const f of PROGRAMMES_3D) { const r = await x.match(f); if (!r) continue; vue ||= f === './js/vue3d.js'; const ici = new URL(f, location.href); for (const [, g] of (await r.clone().text()).matchAll(/(?:from |import\()'(\.[^']+\.js)'/g)) { const u = new URL(g, ici).href; if (DANS_3D.has(u) && !(await x.match(u))) return false; } } return vue;
}
async function reserve3d() {
  const c = await caches.open(CACHE), la = new Set((await c.keys()).map((r) => r.url)), manque = PROGRAMMES_3D.filter((f) => !la.has(new URL(f, location.href).href));
  // Après un échec, pas de nouvel essai groupé pendant 20 secondes : chaque programme part seul sur internet.
  if (!manque.length || (Date.now() - rate > 20000 && await c.addAll(manque.map(neuf)).then(() => true, () => { rate = Date.now(); return false; }))) return c;
  for (const k of (await caches.keys()).reverse()) if (k.startsWith('coach-sport-') && k !== CACHE && k !== CACHE_OBJETS) { const x = await caches.open(k); if (await complete(x)) return x; } return null;
}
// Une page garde la réserve choisie à son premier programme ; sans réserve, on cherche de nouveau à chaque fois. Les 100 dernières pages sont retenues.
async function programme3d(r, page) {
  let p = page && choisies.get(page); if (!p) { p = reserve3d().catch(() => null); if (page) { choisies.set(page, p); if (choisies.size > 100) choisies.delete(choisies.keys().next().value); } }
  const c = await p, la = await c?.match(r, { ignoreSearch: true }); if (la) return la; if (choisies.get(page) === p) choisies.delete(page); return fetch(neuf(r.url));
}
async function ranger() { if ((await (await caches.open(CACHE)).keys()).length >= EN_TOUT) await Promise.all((await caches.keys()).filter((k) => k.startsWith('coach-sport-') && k !== CACHE && k !== CACHE_OBJETS).map((k) => caches.delete(k))); }
async function porter(r) {
  const c = await caches.open(CACHE_OBJETS), chemin = r.url.split('?')[0], ici = `${chemin}?v=${OBJETS[chemin.split('/').pop()] || VERSION}`, la = await c.match(ici); if (la) return la;
  const vieux = (await c.keys()).filter((k) => k.url.split('?')[0] === chemin);
  try { const n = await fetch(ici); if (n.ok) await c.put(ici, n.clone()).then(() => Promise.all(vieux.map((k) => c.delete(k)))).catch(() => {}); return n; } catch (x) { if (vieux[0]) return c.match(vieux[0]); throw x; }
}
self.addEventListener('install', (e) => e.waitUntil(remplir().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(ranger().then(() => self.clients.claim())));
// Fichiers de l'appli : ceux gardés sur l'appareil. Tout le reste, dont Intervals, passe directement par internet et n'est jamais gardé.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url);
  if (u.origin !== location.origin && !u.href.startsWith(TROIS)) return;
  if (u.origin === location.origin && u.pathname.includes('/3d/objets/')) return e.respondWith(porter(e.request));
  if (DANS_3D.has(u.origin + u.pathname)) return e.respondWith(programme3d(e.request, e.clientId));
  // Une autre appli à la même adresse peut vider cette réserve : on la refait à l'ouverture suivante avec internet.
  if (e.request.mode === 'navigate') e.waitUntil(caches.open(CACHE).then((c) => c.keys()).then((l) => (l.length < EN_TOUT ? remplir().then(ranger) : null)).catch(() => {}));
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true })) || fetch(e.request).then(async (n) => (n.status >= 500 && await caches.match(e.request, { ignoreSearch: true })) || n, async (x) => { const vieux = await caches.match(e.request, { ignoreSearch: true }); if (vieux) return vieux; throw x; })));
});
