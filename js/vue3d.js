// Affichage 3D d'un exercice dans l'appli. Une seule scène, déplacée d'une fiche à l'autre : le corps n'est chargé qu'une fois.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { calculerPose, poseAuTemps } from '../3d/mouvement.js';
import { Materiel } from '../3d/materiel.js';
import { Humain, chargerCorps } from '../3d/humain.js';
import { VISAGE } from '../3d/masques.js';
import { Avatar, TenueExercice } from '../3d/avatar3d.js';
import { exercice } from './muscu.js';

export const VUES = { trois_quarts: ['3/4', [0.8, 0.25, 0.75]], profil: ['Profil', [1, 0, 0]], face: ['Face', [0, 0.05, 1]], dessus: ['Dessus', [0.35, 1, 0.5]] };
let S = null;

async function preparer() {
  await chargerCorps();
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x27313f); scene.fog = new THREE.Fog(0x27313f, 6, 14);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x20262e, 0.22));
  const lumiere = (c, f, ...p) => { const l = new THREE.DirectionalLight(c, f); l.position.set(...p); scene.add(l); return l; };
  lumiere(0xb9d2ff, 1.1, -2.5, 3.5, -3.5); lumiere(0xdfe8ff, 0.35, -3, 1.6, 3);
  const soleil = lumiere(0xfff3e6, 2.5, 3.2, 4.6, 1.8); soleil.castShadow = true;
  Object.assign(soleil.shadow, { bias: -0.0002, normalBias: 0.02, radius: 5, blurSamples: 16 }); soleil.shadow.mapSize.set(2048, 2048); Object.assign(soleil.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1.5 });
  const sol = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshStandardMaterial({ color: 0x2a3442, roughness: 1 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; scene.add(sol);
  const grille = new THREE.GridHelper(8, 16, 0x3a475a, 0x313c4c); grille.position.y = 0.001; scene.add(grille);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50), controles = new OrbitControls(camera, renderer.domElement); controles.enableDamping = true; controles.enablePan = false; controles.minDistance = 1.2; controles.maxDistance = 7;
  const humain = new Humain(scene); humain.masquer(VISAGE);
  return { renderer, scene, camera, controles, humain, sol, grille, materiel: null };
}

// Affiche l'exercice dans la zone. Rend { vue, vitesse, pause, points, temps, fermer }. Les numéros sont cachés au départ : points([0, 2]) montre le 1 et le 3.
// apparence : celle de l'avatar (ecran-avatar.js), ou rien pour le mannequin.
let enCours = null, tenue = null; const deshabiller = () => { tenue?.fermer(); tenue = null; };
export async function montrer(zone, idExo, apparence = null) {
  enCours?.fermer();
  S ||= preparer().catch((e) => { S = null; throw e; });
  const { renderer, scene, camera, controles, humain } = await S, s = await S, ex = exercice(idExo);
  if (!zone.isConnected) return null;   // fiche refermée pendant le chargement
  enCours?.fermer(); deshabiller();
  const T = apparence && (tenue = new TenueExercice(humain)); if (T) { await T.habiller(apparence, ex.muscles).catch((e) => console.warn(e)); if (T.ferme) return null; if (!zone.isConnected) { deshabiller(); return null; } }   // autre fiche ouverte entre-temps
  if (s.materiel) { scene.remove(s.materiel.g); s.materiel.g.traverse((o) => { o.geometry?.dispose(); }); }
  s.materiel = new Materiel(scene, ex.materiel); humain.allumer(ex.muscles); zone.prepend(renderer.domElement);
  const phase = document.createElement('div'); phase.className = 'phase'; zone.append(phase);
  const pastilles = ex.attention.map((_, i) => { const p = document.createElement('div'); p.className = 'pastille'; p.textContent = i + 1; zone.append(p); return p; });

  const boite = new THREE.Box3(), centre = new THREE.Vector3(), fin = ex.cles[ex.cles.length - 1].t;
  for (let i = 0; i <= 12; i++) { const { J } = calculerPose(poseAuTemps(ex, (i / 12) * fin).pose, ex.materiel, ex.ancres); for (const k in J) boite.expandByPoint(J[k]); }
  boite.getCenter(centre); const grandeur = boite.getSize(new THREE.Vector3()).length();
  let t = 0, vitesse = 1, pause = false, redessiner = true, points = new Set(), vivant = true, avant = performance.now(), vueActuelle = 'trois_quarts'; const bouge = () => { redessiner = true; }; controles.addEventListener('change', bouge);
  const cadrer = () => { camera.position.copy(centre).addScaledVector(new THREE.Vector3(...(vueActuelle === 'trois_quarts' && ex.angle || VUES[vueActuelle][1])).normalize(), Math.max(2.9, grandeur * 1.9) * Math.max(1, 0.95 / camera.aspect)); controles.target.copy(centre); controles.update(); };
  const taille = () => { const l = zone.clientWidth, h = zone.clientHeight; if (!l || !h) return; renderer.setSize(l, h); camera.aspect = l / h; camera.updateProjectionMatrix(); redessiner = true; };
  taille(); cadrer(); const suivi = new ResizeObserver(taille); suivi.observe(zone);
  const v = new THREE.Vector3();
  function boucle(maintenant) {
    if (!vivant) return;
    requestAnimationFrame(boucle);
    const dt = Math.min(0.05, Math.max(0, (maintenant - avant) / 1000)); avant = maintenant; if (!pause) t += dt * vitesse;
    controles.update(); if (pause && !redessiner) return; redessiner = false;   // en pause, l'image n'est refaite que si quelque chose change
    const p = poseAuTemps(ex, t), R = calculerPose(p.pose, ex.materiel, ex.ancres); humain.maj(R, p.pose); T?.maj(p.pose.effort || 0, maintenant / 1000); s.materiel.maj(R); phase.textContent = p.phase;
    pastilles.forEach((e, i) => { v.copy(R.J[ex.attention[i].point] || R.J.bassin).project(camera); e.style.display = points.has(i) && v.z < 1 ? '' : 'none'; e.style.transform = `translate(${((v.x + 1) / 2) * zone.clientWidth}px, ${((1 - v.y) / 2) * zone.clientHeight}px) translate(-50%, -50%)`; });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(boucle);
  return enCours = {
    vue(k) { vueActuelle = k; cadrer(); redessiner = true; }, tourner() { const l = Object.keys(VUES); vueActuelle = l[(l.indexOf(vueActuelle) + 1) % l.length]; cadrer(); redessiner = true; return VUES[vueActuelle][0]; }, vitesse(x) { vitesse = x; }, pause(x) { pause = x; redessiner = true; }, points(l) { points = new Set(l); redessiner = true; }, temps(x) { t = x * fin; redessiner = true; }, cadre(k) { camera.position.sub(controles.target).multiplyScalar(k).add(controles.target); redessiner = true; },
    fermer() { if (!vivant) return; vivant = false; suivi.disconnect(); controles.removeEventListener('change', bouge); renderer.domElement.remove(); phase.remove(); pastilles.forEach((e) => e.remove()); if (T && tenue === T) deshabiller(); if (enCours === this) enCours = null; },
  };
}

// Montre l'avatar dans la zone, avec le même corps et la même scène. Rend { habiller(e), jouer(quoi), fermer, manque (ce qui n'a pas pu s'afficher) }.
export async function montrerAvatar(zone, e) {
  enCours?.fermer(); S ||= preparer().catch((x) => { S = null; throw x; }); const s = await S, { renderer, scene, camera, controles, humain } = s; if (!zone.isConnected) return null; enCours?.fermer(); deshabiller();
  if (s.materiel) { scene.remove(s.materiel.g); s.materiel.g.traverse((o) => { o.geometry?.dispose(); }); s.materiel = null; }
  const fond = scene.background, brume = scene.fog, cible = new THREE.Vector3(0, 1.02, 0); scene.background = null; scene.fog = null; s.sol.visible = s.grille.visible = false; humain.allumer({});
  const A = new Avatar(scene, humain), regler = { minDistance: controles.minDistance, maxDistance: controles.maxDistance, minPolarAngle: controles.minPolarAngle, maxPolarAngle: controles.maxPolarAngle }; Object.assign(controles, { minDistance: 1.3, maxDistance: 5.5, minPolarAngle: 0.9, maxPolarAngle: 1.66 });
  let vivant = true, avant = performance.now(), loin = 4, but = null, marge = () => 0; const recul = () => Math.max(3.4, 1.95 / camera.aspect);
  const cadrer = () => { loin = recul(); controles.maxDistance = Math.max(5.5, loin); camera.position.set(0.42, 0.10, 0.9).normalize().multiplyScalar(loin).add(cible); controles.target.copy(cible); controles.update(); };
  const taille = (premier) => { const l = zone.clientWidth, h = zone.clientHeight; if (!l || !h) return; const libre = Math.max(h * 0.4, h - marge()); renderer.setSize(l, h); camera.aspect = l / libre; if (libre < h) camera.setViewOffset(l, libre, 0, 0, l, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); A.u.uTaille.value = libre * renderer.getPixelRatio() * 1.6; if (premier === true) return cadrer(); const n = recul(); camera.position.sub(cible).multiplyScalar(n / loin).add(cible); loin = n; controles.maxDistance = Math.max(5.5, n); controles.update(); };
  // Glisser vers le haut fait défiler la page, sur le côté tourne l'avatar.
  zone.prepend(renderer.domElement); const doigt = renderer.domElement.style.touchAction; // Tourner ou zoomer à la main arrête le déplacement de la caméra ; un simple toucher, ou faire défiler la page, non.
  let pose = null; const main = { pointerdown(e) { if (e.button) return; if (!e.isPrimary) but = null; pose = [e.clientX, e.clientY]; }, pointermove(e) { if (!pose) return; const x = Math.abs(e.clientX - pose[0]), y = Math.abs(e.clientY - pose[1]); if (e.pointerType === 'mouse' ? Math.max(x, y) > 8 : x > 8 && x > y) but = null; }, pointerup() { pose = null; }, pointercancel() { pose = null; }, wheel() { but = null; } }; for (const k in main) renderer.domElement.addEventListener(k, main[k], { passive: true }); renderer.domElement.style.touchAction = 'pan-y'; taille(true); const suivi = new ResizeObserver(() => taille()); suivi.observe(zone);
  function boucle(maintenant) {
    if (!vivant) return; requestAnimationFrame(boucle); if (document.hidden) { avant = maintenant; return; }
    const dt = Math.min(0.05, Math.max(0, (maintenant - avant) / 1000)); avant = maintenant;
    if (but) { const k = but.net ? 1 : 1 - Math.exp(-dt * 5), dir = camera.position.clone().sub(cible), d = dir.length(), large = but.part < 1 && A.figure, vise = loin * (large ? 1 : but.part), haut = large ? 0.93 : but.y; cible.y += (haut - cible.y) * k;   // figure au sol en cours : on attend qu'il soit debout pour s'approcher
      dir.setLength(d + (vise - d) * k); if (but.cote) { const v = new THREE.Vector3(...but.cote).normalize(), a = Math.atan2(dir.x, dir.z), e = Math.atan2(Math.sin(Math.atan2(v.x, v.z) - a), Math.cos(Math.atan2(v.x, v.z) - a)); dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), e * k); but.reste = but.net ? 0 : Math.abs(e); } camera.position.copy(cible).add(dir); controles.target.copy(cible); if (!large && Math.abs(haut - cible.y) < 0.003 && Math.abs(vise - d) < 0.01 && !(but.reste > 0.02)) but = null; }
    controles.update(); const m = A.maj(dt, camera), q = camera.position.clone();
    if (m.recul) camera.position.sub(cible).multiplyScalar(1 + m.recul).add(cible);
    if (m.tremble) camera.position.add(new THREE.Vector3(Math.sin(maintenant / 17), Math.sin(maintenant / 13), 0).multiplyScalar(0.012 * m.tremble)); renderer.render(scene, camera); camera.position.copy(q);
  }
  const ici = { avatar: A, habiller: (x) => A.habiller(x), jouer: (q) => A.jouer(q), // S'approche en douceur d'une partie du corps : y, hauteur visée ; part, distance (1 : corps entier) ; devant ou de dos ; net : tout de suite, sans mouvement de caméra.
    approcher(y = 1.02, part = 1, devant = true, net = false) { controles.minDistance = Math.min(1.3, loin * part * 0.8); but = { y, part, net, cote: devant ? [0.42, 0, 0.9] : [-0.5, 0, -0.9] }; },
    // Bas de la zone caché par un bouton ou un menu : f() en donne la hauteur en pixels, le personnage tient au-dessus.
    degager(f) { marge = f; taille(); },
    // Image à garder ou à envoyer : la scène redessinée au format portrait, sans rien d'autre que ce qu'on voit.
    photo(l, h) {
      const image = document.createElement('canvas'), nette = renderer.getPixelRatio(), q = camera.position.clone(); image.width = l; image.height = h;
      renderer.setPixelRatio(1); renderer.setSize(l, h, false); camera.clearViewOffset(); camera.aspect = l / h; camera.updateProjectionMatrix(); const d = q.sub(cible), garde = camera.position.clone(); camera.position.copy(cible).add(d.setLength(Math.max(4.1, 2.5 / camera.aspect))); camera.position.y -= 0.2; A.maj(0, camera); renderer.render(scene, camera);
      const c = image.getContext('2d'); c.fillStyle = '#070a10'; c.fillRect(0, 0, l, h); c.drawImage(renderer.domElement, 0, 0, l, h); camera.position.copy(garde); renderer.setPixelRatio(nette); taille(); return image;
    },
    viser(y, d, cote) { cible.set(0, y, 0); controles.minDistance = 0.3; controles.target.copy(cible); camera.position.set(...cote).normalize().multiplyScalar(d).add(cible); controles.update(); },
    fermer() { if (!vivant) return; vivant = false; suivi.disconnect(); for (const k in main) renderer.domElement.removeEventListener(k, main[k]); camera.clearViewOffset(); A.fermer(); scene.background = fond; scene.fog = brume; s.sol.visible = s.grille.visible = true; Object.assign(controles, regler); renderer.domElement.style.touchAction = doigt; renderer.domElement.remove(); if (enCours === ici) enCours = null; } };
  enCours = ici; await A.habiller(e).catch((x) => { ici.manque = x; }); if (!vivant) return null; requestAnimationFrame(boucle); return ici;
}
