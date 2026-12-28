// Corps humain réaliste : peau et squelette (corps.glb, corps CC0 fait avec MPFB), muscles sollicités peints sur la peau.
import * as THREE from 'three';
import { squelette } from './mouvement.js';
import { fabriquerMasque, vider } from './masques.js';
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

// Distance au bord de la brassière : même dessin que sur l'avatar (TISSU, avatar3d.js).
const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const brassiere = (x, y, z) => Math.min(y - 1.235, 1.375 + (z > 0.02 ? 0 : 0.03) + 0.20 * pente(0.045, 0.080, x) - 0.24 * pente(0.112, 0.150, x) - y, 0.170 - x);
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

// Corps de femme (outils/corps_femme.py) : mêmes points de peau que l'homme, autres positions et autre squelette au repos.
let femme = null;
export const chargerFemme = () => (femme ||= Promise.all(['./corps_femme.json', './corps_femme.bin'].map((f) => fetch(new URL(f, import.meta.url)).then((r) => { if (!r.ok) throw new Error('Corps absent'); return r; })))
  .then(async ([j, b]) => { const { pas, os } = await j.json(); return { os, pos: Float32Array.from(new Int16Array(await b.arrayBuffer()), (x) => x * pas) }; }).catch((e) => { femme = null; throw e; }));
// La même femme pour les exercices, dont les prises et les appuis sont réglés sur le mannequin : épaules à sa hauteur, bras et mains à sa longueur. Sans cela, ses mains n'atteignent pas la barre.
let aLaTaille = null;
export function femmeExercice(f) {
  if (aLaTaille) return aLaTaille; const h = (n) => (modele.os[n].homme || modele.os[n]).w0, k = h('upperarm_l').y / f.os.upperarm_l[1], b = (n) => new THREE.Vector3(...f.os[n]).multiplyScalar(k), E = b('upperarm_l'), C = b('lowerarm_l'), M = b('hand_l');
  const lb = E.distanceTo(C), la = C.distanceTo(M), rb = h('upperarm_l').distanceTo(h('lowerarm_l')) / lb - 1, ra = h('lowerarm_l').distanceTo(h('hand_l')) / la - 1, rm = h('hand_l').distanceTo(h('middle_01_l')) / M.distanceTo(b('middle_01_l')) - 1;
  const u = C.clone().sub(E).divideScalar(lb), w = M.clone().sub(C).divideScalar(la), p = new THREE.Vector3(), d = new THREE.Vector3(), v = new THREE.Vector3();
  const poser = (x, y, z) => {   // chaque point suit l'allongement du bras, d'autant plus qu'il est loin de l'épaule ; le buste ne bouge pas
    const s = x < 0 ? -1 : 1; p.set(x * s * k, y * k, z * k); const t = Math.min(lb, Math.max(0, v.copy(p).sub(E).dot(u))), loin = v.addScaledVector(u, -t).length();
    const part = p.x > 0.32 ? 1 : 1 - pente(0.07, 0.12, loin), q = Math.min(la, Math.max(0, v.copy(p).sub(C).dot(w))); d.copy(u).multiplyScalar(t * rb).addScaledVector(w, q * ra); if (v.copy(p).sub(M).dot(w) > 0) d.addScaledVector(v, rm);
    p.addScaledVector(d, part); return [p.x * s, p.y, p.z];
  };
  const pos = new Float32Array(f.pos.length); for (let i = 0; i < pos.length; i += 3) pos.set(poser(f.pos[i], f.pos[i + 1], f.pos[i + 2]), i);
  return (aLaTaille = { exos: true, pos, os: Object.fromEntries(Object.entries(f.os).map(([n, a]) => [n, poser(...a)])) });
}
// Ombres refaites d'après la forme, sans couture entre les morceaux de peau : q donne le numéro du point de chaque sommet.
export function ombrer(p, n, q, id) {
  const nb = q.reduce((a, b) => Math.max(a, b), 0) + 1, s = new Float32Array(nb * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < id.length; i += 3) { a.fromArray(p, id[i] * 3); b.fromArray(p, id[i + 1] * 3).sub(a); c.fromArray(p, id[i + 2] * 3).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const k = q[id[i + j]] * 3; s[k] += b.x; s[k + 1] += b.y; s[k + 2] += b.z; } }
  for (let i = 0; i < q.length; i++) { const k = q[i] * 3, l = Math.hypot(s[k], s[k + 1], s[k + 2]) || 1; for (let j = 0; j < 3; j++) n[i * 3 + j] = s[k + j] / l; }
}

const PEAU = new THREE.Color(0.40, 0.39, 0.385);   // gris du mannequin
export class Humain {
  constructor(scene) {
    this.g = modele.gltf.scene; scene.add(this.g);
    this.uni = { uEffort: { value: 0 }, uSouffle: { value: 0 }, uBase: { value: PEAU.clone() } };
    this.peaux = [];
    if (!modele.pret) {
      this.g.updateMatrixWorld(true);
      modele.os = {};
      this.g.traverse((o) => {
        if (o.isBone) modele.os[o.name] = { o, q0: o.getWorldQuaternion(new THREE.Quaternion()), p0: o.position.clone(), w0: o.getWorldPosition(new THREE.Vector3()), inv: o.matrixWorld.clone().invert() };
        if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; }
      });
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
          float tissuE = smoothstep(0.0, 0.004, champ.w) * 0.0025;   // épaisseur du tissu
          transformed += objectNormal * (tissuE + bombe * uEffort + cage * 0.0045 * uSouffle);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec4 vChamp; varying float vHaut; uniform float uEffort; uniform vec3 uBase;
          float bord(float d) { float w = max(fwidth(d), 0.0012); return smoothstep(-w, w, d); }
          float lisere(float d) { return exp(-pow(d / 0.0026, 2.0)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 c = uBase;
          c = mix(c, vec3(0.80, 0.52, 0.06), bord(vChamp.z) * 0.9);
          c = mix(c, vec3(0.86, 0.27, 0.03), bord(vChamp.y));
          c = mix(c, vec3(0.74, 0.035, 0.022), bord(vChamp.x));
          float l = max(lisere(vChamp.x), max(lisere(vChamp.y), lisere(vChamp.z)));
          c *= 1.0 - 0.45 * l;
          float short_ = bord(vChamp.w);
          // Boxer toujours entier : le muscle qui travaille dessous se voit à travers le tissu, en plus sombre ; ceinture et ourlets plus clairs.
          vec3 tissu = mix(vec3(0.035, 0.04, 0.052), c, 0.30 * max(bord(vChamp.x), bord(vChamp.y)));
          tissu = mix(tissu, vec3(0.11, 0.12, 0.145), max(smoothstep(1.010, 1.013, vHaut) * (1.0 - smoothstep(1.262, 1.265, vHaut)), 1.0 - smoothstep(0.803, 0.806, vHaut)));
          c = mix(c, tissu, short_);
          diffuseColor.rgb = c;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(0.85, 0.05, 0.02) * bord(vChamp.x) * (1.0 - 0.8 * short_) * (0.02 + 0.16 * uEffort)
            + vec3(0.8, 0.25, 0.02) * bord(vChamp.y) * (1.0 - 0.8 * short_) * (0.01 + 0.06 * uEffort);`);
    };
    return m;
  }
  allumer(spec) {
    const niv = {};
    const poser = (l, n) => (l || []).forEach((id) => { const k = ALIAS[id] || id; if (!(k in niv)) niv[k] = n; });
    poser(spec?.primaires, 0); poser(spec?.secondaires, 1); poser(spec?.stabilisateurs, 2);
    const actifs = Object.entries(niv).map(([k, n]) => [modele.zones[k], n]).filter(([z]) => z);
    for (const o of this.peaux) {
      const { position: p, _point: num, champ: ch } = o.geometry.attributes, v = [0, 0, 0];
      for (let i = 0; i < p.count; i++) {
        const k = Math.round(num.getX(i)); v.fill(-0.032);
        for (const [z, n] of actifs) v[n] = Math.max(v[n], z[k] * 0.00025);
        const x = Math.abs(p.getX(i)), y = p.getY(i);
        let short_ = Math.min(1.04 - y, y - 0.795, 0.30 - x);   // boxer : de la taille au haut des cuisses, sans les mains
        if (modele.silhouette) short_ = Math.max(short_, brassiere(x, y, p.getZ(i)));
        ch.setXYZW(i, v[0], v[1], v[2], short_);
      }
      ch.needsUpdate = true;
    }
  }
  // Couleur du corps ; sans rien, le gris du mannequin.
  teinter(couleur = null) { this.uni.uBase.value.copy(couleur || PEAU); }
  // Donne au corps la silhouette f (chargerFemme) ou, sans f, celle de l'homme : peau, ombres et squelette au repos.
  silhouette(f = null) {
    if ((modele.silhouette || null) === f) return; modele.silhouette = f; squelette(f?.os); const os = modele.os, un = new THREE.Vector3(1, 1, 1);
    for (const [nom, r] of Object.entries(os)) {
      r.homme ||= { w0: r.w0, p0: r.p0, inv: r.inv }; Object.assign(r, r.homme); const w = f?.os[nom], pere = f?.os[r.o.parent?.name];
      if (w && pere) { r.w0 = new THREE.Vector3(...w); r.p0 = r.w0.clone().sub(new THREE.Vector3(...pere)).applyQuaternion(os[r.o.parent.name].q0.clone().invert()); r.inv = new THREE.Matrix4().compose(r.w0, r.q0, un).invert(); }
      r.o.position.copy(r.p0);
    }
    this.g.traverse((o) => {
      if (!o.isSkinnedMesh) return; const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, num = g.attributes._point;
      const nu = o === this.peaux[0] ? this.origine : null, H = (o.userData.homme ||= { p: (nu?.p || p.array).slice(), n: (nu?.n || n.array).slice(), q: Uint32Array.from({ length: p.count }, (_, i) => Math.round(num.getX(i))) }), sq = o.skeleton; sq.homme ||= sq.boneInverses;   // nu : la peau d'avant toute musculature ; squelette partagé par plusieurs morceaux de peau
      if (f) { for (let i = 0; i < p.count; i++) for (let j = 0; j < 3; j++) p.array[i * 3 + j] = f.pos[H.q[i] * 3 + j]; ombrer(p.array, n.array, H.q, g.index.array); } else { p.array.set(H.p); n.array.set(H.n); }
      sq.boneInverses = f ? sq.bones.map((b) => os[b.name].inv) : sq.homme; p.needsUpdate = n.needsUpdate = true;
      if (o === this.peaux[0]) this.origine = { p: p.array.slice(), n: n.array.slice(), q: H.q };
    });
  }
  get os() { return modele.os; }
  get masque() { return modele.masque; }
  get zones() { return modele.zones; }
  // Masque posé sur la tête (masques.js) ; « aucun » laisse le visage nu.
  masquer(nom, couleur) {
    if (modele.masque) { modele.os.head.o.remove(modele.masque.g); vider(modele.masque.g); modele.masque = null; }
    const peau = this.peaux.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
    const m = fabriquerMasque(nom, peau.geometry.attributes.position, couleur); if (!m) return;
    m.g.matrixAutoUpdate = false; m.g.matrix.copy(modele.os.head.inv); modele.os.head.o.add(m.g); modele.masque = m;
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
