// Corps humain réaliste : peau et squelette (corps.glb, corps CC0 fait avec MPFB), muscles sollicités peints sur la peau.
import * as THREE from 'three';
import { fabriquerMasque } from './masques.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const NIVEAUX = {
  primaire: { nom: 'Moteur principal', css: '#e5352a' },
  secondaire: { nom: 'Secondaire', css: '#f28c28' },
  stabilisateur: { nom: 'Stabilisateur', css: '#e8c547' },
};
// Noms des fiches -> muscle sculpté (outils/muscles_relief.py), quand le nom diffère.
const ALIAS = {
  transverse_abdominal: 'abdominaux', grand_droit: 'abdominaux', trapeze_inferieur: 'trapeze', trapeze_moyen: 'trapeze', trapeze_superieur: 'trapeze', rhomboides: 'trapeze',
  vaste_lateral: 'quadriceps', vaste_medial: 'quadriceps', droit_femoral: 'quadriceps', grand_rond: 'grand_dorsal',
};
const NOMS = {
  quadriceps: 'Quadriceps', ischio_jambiers: 'Ischio-jambiers', adducteurs: 'Adducteurs', triceps_sural: 'Mollets',
  grand_fessier: 'Grand fessier', moyen_fessier: 'Moyen fessier', erecteurs_du_rachis: 'Lombaires (érecteurs du rachis)',
  abdominaux: 'Abdominaux', obliques: 'Obliques', grand_pectoral: 'Pectoraux', grand_dorsal: 'Grand dorsal',
  trapeze: 'Trapèzes', rhomboides: 'Rhomboïdes', deltoide_anterieur: 'Deltoïde avant', deltoide_lateral: 'Deltoïde côté',
  deltoide_posterieur: 'Deltoïde arrière', biceps_brachial: 'Biceps', triceps_brachial: 'Triceps', avant_bras: 'Avant-bras',
  transverse_abdominal: 'Gainage abdominal (transverse)', brachial: 'Brachial', trapeze_inferieur: 'Trapèze inférieur', trapeze_moyen: 'Trapèze moyen', trapeze_superieur: 'Trapèze supérieur',
  grand_rond: 'Grand rond', coiffe_des_rotateurs: 'Coiffe des rotateurs', dentele_anterieur: 'Dentelé antérieur', grand_droit: 'Abdominaux (grand droit)',
};
export const nomMuscle = (id) => NOMS[id] || id.replace(/_/g, ' ');

// Iris et pupille : les points de l'oeil qui regardent droit devant.
function peindreYeux(o) {
  const geo = o.geometry, p = geo.attributes.position, c = new Float32Array(p.count * 3), b = [new THREE.Box3(), new THREE.Box3()], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); b[v.x > 0 ? 1 : 0].expandByPoint(v); }
  const m = b.map((q) => q.getCenter(new THREE.Vector3()));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const k = v.sub(m[v.x > 0 ? 1 : 0]).normalize().z;
    c.set(k > 0.965 ? [0.01, 0.01, 0.012] : k > 0.84 ? [0.09, 0.06, 0.04] : [0.55, 0.54, 0.53], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  o.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.4 });
}

let modele = null;
export async function chargerCorps() {
  const lien = (f) => new URL(f, import.meta.url).href;
  const [gltf, liste, octets] = await Promise.all([
    new GLTFLoader().loadAsync(lien('./corps.glb')),
    fetch(lien('./corps_muscles.json')).then((r) => r.json()),
    fetch(lien('./corps_muscles.bin')).then((r) => r.arrayBuffer()),
  ]);
  // Pour chaque muscle, la distance de chaque point de peau au bord du muscle (positive dedans, pas de 0,25 mm).
  const zones = Object.fromEntries(liste.zones.map((z, i) => [z, new Int8Array(octets, i * liste.points, liste.points)]));
  modele = { gltf, zones };
}

export class Humain {
  constructor(scene) {
    this.g = modele.gltf.scene; scene.add(this.g);
    this.uni = { uEffort: { value: 0 }, uSouffle: { value: 0 } };
    this.peaux = [];
    if (!modele.pret) {
      this.g.updateMatrixWorld(true);
      modele.os = {};
      this.g.traverse((o) => {
        if (o.isBone) modele.os[o.name] = { o, q0: o.getWorldQuaternion(new THREE.Quaternion()), p0: o.position.clone(), w0: o.getWorldPosition(new THREE.Vector3()) };
        if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; }
      });
      modele.teteInv = modele.os.head.o.matrixWorld.clone().invert();
      modele.pret = true;
    }
    this.g.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const n = o.geometry.attributes.position.count;
      if (n < 5000) { peindreYeux(o); return; }
      this.peaux.push(o);
      if (!o.geometry.attributes.champ) o.geometry.setAttribute('champ', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
      o.material = this.matierePeau();
    });
  }
  matierePeau() {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.58, sheen: 0.25, sheenRoughness: 0.6, envMapIntensity: 0.2 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 champ; varying vec4 vChamp; varying float vHaut; uniform float uEffort; uniform float uSouffle;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vChamp = champ; vHaut = position.y;
          // Le muscle qui travaille se contracte un peu ; la cage thoracique se soulève à l'inspiration.
          float bombe = smoothstep(0.0, 0.03, champ.x) * 0.006 + smoothstep(0.0, 0.03, champ.y) * 0.003;
          float cage = smoothstep(1.12, 1.24, position.y) * (1.0 - smoothstep(1.32, 1.42, position.y)) * (1.0 - smoothstep(0.13, 0.19, abs(position.x)));
          transformed += objectNormal * (bombe * uEffort + cage * 0.0045 * uSouffle);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec4 vChamp; varying float vHaut; uniform float uEffort;
          float bord(float d) { float w = max(fwidth(d), 0.0012); return smoothstep(-w, w, d); }
          float lisere(float d) { return exp(-pow(d / 0.0026, 2.0)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 c = vec3(0.40, 0.39, 0.385);
          c = mix(c, vec3(0.80, 0.52, 0.06), bord(vChamp.z) * 0.9);
          c = mix(c, vec3(0.86, 0.27, 0.03), bord(vChamp.y));
          c = mix(c, vec3(0.74, 0.035, 0.022), bord(vChamp.x));
          float l = max(lisere(vChamp.x), max(lisere(vChamp.y), lisere(vChamp.z)));
          c *= 1.0 - 0.45 * l;
          float short_ = bord(vChamp.w);
          c = mix(c, vec3(0.035, 0.04, 0.052), short_);
          diffuseColor.rgb = c;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(0.85, 0.05, 0.02) * bord(vChamp.x) * (1.0 - short_) * (0.02 + 0.16 * uEffort)
            + vec3(0.8, 0.25, 0.02) * bord(vChamp.y) * (1.0 - short_) * (0.01 + 0.06 * uEffort);`);
    };
    return m;
  }
  allumer(spec) {
    const niv = {};
    const poser = (l, n) => (l || []).forEach((id) => { const k = ALIAS[id] || id; if (!(k in niv)) niv[k] = n; });
    poser(spec?.primaires, 0); poser(spec?.secondaires, 1); poser(spec?.stabilisateurs, 2);
    const actifs = Object.entries(niv).map(([k, n]) => [modele.zones[k], n]).filter(([z]) => z);
    const jambes = niv.quadriceps === 0 || niv.grand_fessier === 0;
    for (const o of this.peaux) {
      const { position: p, _point: num, champ: ch } = o.geometry.attributes, v = [0, 0, 0];
      for (let i = 0; i < p.count; i++) {
        const k = Math.round(num.getX(i)); v.fill(-0.032);
        for (const [z, n] of actifs) v[n] = Math.max(v[n], z[k] * 0.00025);
        // Short moulant ; réduit à un slip quand les cuisses travaillent, pour laisser voir fessiers et quadriceps.
        const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
        if (z > 0.03 && x < 0.14) v[2] = Math.min(v[2], y - 1.03);
        const short_ = jambes
          ? Math.min(1.035 - y, y - 0.87 - 0.75 * Math.max(0, x - 0.04), Math.max(z, Math.min(0.07 - x, 0.93 - y)), 0.14 - x, -Math.max(v[0], v[1]) - 0.012)
          : Math.min(1.04 - y, y - 0.80, 0.30 - x, -Math.max(v[0], v[1]));
        ch.setXYZW(i, v[0], v[1], v[2], short_);
      }
      ch.needsUpdate = true;
    }
  }
  // Masque posé sur la tête (masques.js) ; « aucun » laisse le visage nu.
  masquer(nom) {
    if (modele.masque) { modele.os.head.o.remove(modele.masque.g); modele.masque = null; }
    const peau = this.peaux.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
    const m = fabriquerMasque(nom, peau.geometry.attributes.position); if (!m) return;
    m.g.matrixAutoUpdate = false; m.g.matrix.copy(modele.teteInv); modele.os.head.o.add(m.g); modele.masque = m;
  }
  maj({ P, D }, pose) {
    modele.masque?.maj(pose.effort || 0, this.temps ?? performance.now() / 1000, pose.regard);
    this.uni.uEffort.value = pose.effort || 0; this.uni.uSouffle.value = pose.souffle || 0;
    const monde = {};
    const ordre = (this.ordre ||= (() => { const l = []; modele.os.Root.o.traverse((o) => o.isBone && l.push(o)); return l; })());
    const q = new THREE.Quaternion();
    for (const o of ordre) {
      const r = modele.os[o.name], w = (monde[o.name] = (D[o.name] ? D[o.name].clone() : new THREE.Quaternion()).multiply(r.q0));
      if (o.name === 'Root') continue;
      o.quaternion.copy(q.copy(monde[o.parent.name]).invert().multiply(w));
    }
    const r = modele.os.pelvis;
    r.o.position.copy(P.pelvis).sub(r.w0).applyQuaternion(modele.os.Root.q0.clone().invert()).add(r.p0);
  }
}
