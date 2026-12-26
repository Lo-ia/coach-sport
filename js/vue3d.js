// Affichage 3D d'un exercice dans l'appli. Une seule scène, déplacée d'une fiche à l'autre : le corps n'est chargé qu'une fois.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { calculerPose, poseAuTemps } from '../3d/mouvement.js';
import { Materiel } from '../3d/materiel.js';
import { Humain, chargerCorps } from '../3d/humain.js';
import { VISAGE } from '../3d/masques.js';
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
  return { renderer, scene, camera, controles, humain, materiel: null };
}

// Affiche l'exercice dans la zone. Rend { vue, vitesse, pause, points, temps, fermer }. Les numéros sont cachés au départ : points([0, 2]) montre le 1 et le 3.
let enCours = null;
export async function montrer(zone, idExo) {
  enCours?.fermer();
  S ||= preparer().catch((e) => { S = null; throw e; });
  const { renderer, scene, camera, controles, humain } = await S, s = await S, ex = exercice(idExo);
  if (!zone.isConnected) return null;   // fiche refermée pendant le chargement
  enCours?.fermer();
  if (s.materiel) { scene.remove(s.materiel.g); s.materiel.g.traverse((o) => { o.geometry?.dispose(); }); }
  s.materiel = new Materiel(scene, ex.materiel); humain.allumer(ex.muscles); zone.prepend(renderer.domElement);
  const phase = document.createElement('div'); phase.className = 'phase'; zone.append(phase);
  const pastilles = ex.attention.map((_, i) => { const p = document.createElement('div'); p.className = 'pastille'; p.textContent = i + 1; zone.append(p); return p; });

  const boite = new THREE.Box3(), centre = new THREE.Vector3(), fin = ex.cles[ex.cles.length - 1].t;
  for (let i = 0; i <= 12; i++) { const { J } = calculerPose(poseAuTemps(ex, (i / 12) * fin).pose, ex.materiel, ex.ancres); for (const k in J) boite.expandByPoint(J[k]); }
  boite.getCenter(centre); const grandeur = boite.getSize(new THREE.Vector3()).length();
  let t = 0, vitesse = 1, pause = false, redessiner = true, points = new Set(), vivant = true, avant = performance.now(), vueActuelle = 'trois_quarts'; controles.addEventListener('change', () => { redessiner = true; });
  const cadrer = () => { camera.position.copy(centre).addScaledVector(new THREE.Vector3(...(vueActuelle === 'trois_quarts' && ex.angle || VUES[vueActuelle][1])).normalize(), Math.max(2.9, grandeur * 1.9) * Math.max(1, 0.95 / camera.aspect)); controles.target.copy(centre); controles.update(); };
  const taille = () => { const l = zone.clientWidth, h = zone.clientHeight; if (!l || !h) return; renderer.setSize(l, h); camera.aspect = l / h; camera.updateProjectionMatrix(); redessiner = true; };
  taille(); cadrer(); const suivi = new ResizeObserver(taille); suivi.observe(zone);
  const v = new THREE.Vector3();
  function boucle(maintenant) {
    if (!vivant) return;
    requestAnimationFrame(boucle);
    const dt = Math.min(0.05, Math.max(0, (maintenant - avant) / 1000)); avant = maintenant; if (!pause) t += dt * vitesse;
    controles.update(); if (pause && !redessiner) return; redessiner = false;   // en pause, l'image n'est refaite que si quelque chose change
    const p = poseAuTemps(ex, t), R = calculerPose(p.pose, ex.materiel, ex.ancres); humain.maj(R, p.pose); s.materiel.maj(R); phase.textContent = p.phase;
    pastilles.forEach((e, i) => { v.copy(R.J[ex.attention[i].point] || R.J.bassin).project(camera); e.style.display = points.has(i) && v.z < 1 ? '' : 'none'; e.style.transform = `translate(${((v.x + 1) / 2) * zone.clientWidth}px, ${((1 - v.y) / 2) * zone.clientHeight}px) translate(-50%, -50%)`; });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(boucle);
  return enCours = {
    vue(k) { vueActuelle = k; cadrer(); redessiner = true; }, tourner() { const l = Object.keys(VUES); vueActuelle = l[(l.indexOf(vueActuelle) + 1) % l.length]; cadrer(); redessiner = true; return VUES[vueActuelle][0]; }, vitesse(x) { vitesse = x; }, pause(x) { pause = x; redessiner = true; }, points(l) { points = new Set(l); redessiner = true; }, temps(x) { t = x * fin; redessiner = true; }, cadre(k) { camera.position.sub(controles.target).multiplyScalar(k).add(controles.target); redessiner = true; },
    fermer() { if (!vivant) return; vivant = false; suivi.disconnect(); renderer.domElement.remove(); phase.remove(); pastilles.forEach((e) => e.remove()); if (enCours === this) enCours = null; },
  };
}
