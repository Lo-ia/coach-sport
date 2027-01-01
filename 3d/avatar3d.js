// L'avatar en 3D : même corps que les exercices, avec sa musculature du moment, sa matière, ses objets, son aura et son décor.
// Tout est dessin : la musculature suit l'énergie gagnée, ce n'est pas une mesure du corps de la personne.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { calculerPose, hauteurDebout, longueurBras } from './mouvement.js';
import { chargerFemme, femmeExercice, ombrer } from './humain.js';
import { CENTRE, VISAGE, coque, toile, vider, yeux } from './masques.js';
import { EXPRESSIONS } from './regards.js';
import { Attente, Souplesse } from './attente.js';
import { DEBOUT, GESTES, lisse, mel, meler, regardDe } from './gestes.js';
import { POSES_OBJETS } from './objets.js';

export const COULEURS_FORMES = ['#7fd6ff', '#7ff0ff', '#ff8a2b', '#ffd84a', '#8f7bff', '#fff3d0'];   // une par forme, de l'Éveil à la Nova

// ---------- Musculature ----------
// Épaisseur gagnée au plus haut, en mètres : choix de dessin.
const JAMBES = { quadriceps: 0.016, ischio_jambiers: 0.012, triceps_sural: 0.013, grand_fessier: 0.012, adducteurs: 0.008, moyen_fessier: 0.008 };
const HAUT = { grand_pectoral: 0.016, deltoide_lateral: 0.018, deltoide_anterieur: 0.014, deltoide_posterieur: 0.014, trapeze: 0.012, grand_dorsal: 0.017, biceps_brachial: 0.014, brachial: 0.007, triceps_brachial: 0.014, avant_bras: 0.007, abdominaux: 0.005, obliques: 0.003, dentele_anterieur: 0.005, coiffe_des_rotateurs: 0.006 };
const bosse = (z, k) => lisse(-0.004, 0.026, z[k] * 0.00025);
function muscler(H, jambes, haut) {
  const o = H.peaux[0], g = o.geometry, p = g.attributes.position, n = g.attributes.normal, num = g.attributes._point, N = p.count;
  const B = (H.origine ||= { p: p.array.slice(), n: n.array.slice(), q: Uint32Array.from({ length: N }, (_, i) => Math.round(num.getX(i))) }), nb = B.q.reduce((a, b) => Math.max(a, b), 0) + 1;
  if (jambes === null) { p.array.set(B.p); n.array.set(B.n); p.needsUpdate = n.needsUpdate = true; return; }
  const e = new Float32Array(nb), ajouter = (table, k) => { for (const [m, max] of Object.entries(table)) { const z = H.zones[m]; if (z) for (let i = 0; i < nb; i++) { const b = bosse(z, i); if (b) e[i] = Math.max(e[i], b * max * k); } } };
  ajouter(JAMBES, mel(-0.35, 1, jambes)); ajouter(HAUT, mel(-0.35, 1, haut)); const fin = (table, k) => { if (k < 0) for (const [m, max] of Object.entries(table)) { const z = H.zones[m]; if (z) for (let i = 0; i < nb; i++) { const b = bosse(z, i); if (b && !e[i]) e[i] = b * max * k; } } }; fin(JAMBES, mel(-0.35, 1, jambes)); fin(HAUT, mel(-0.35, 1, haut));
  for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) p.array[i * 3 + c] = B.p[i * 3 + c] + B.n[i * 3 + c] * e[B.q[i]];
  ombrer(p.array, n.array, B.q, g.index.array);
  p.needsUpdate = n.needsUpdate = true;
}

// ---------- Matière du corps ----------
const BRUIT = `
#ifndef BRUIT_LA
#define BRUIT_LA
float h31(vec3 p){ p = fract(p * vec3(127.1, 311.7, 74.7)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ return vec3(h31(p), h31(p + 7.7), h31(p + 13.3)); }
float b3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return 0.5*b3(p) + 0.25*b3(p*2.03+3.1) + 0.125*b3(p*4.1+9.2) + 0.0625*b3(p*8.3+1.7); }
float fissure(vec3 p){ p += 0.35*vec3(b3(p*2.1), b3(p*2.1+5.0), b3(p*2.1+9.0)); vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++) { vec3 g = vec3(x,y,z), d = g + h33(i+g) - f; float l = dot(d,d); if (l<a) { b = a; a = l; } else if (l<b) b = l; } return sqrt(b)-sqrt(a); }
#endif
`;
export const MATIERES = {
  'corps-ardoise': { c: '#474d57', r: 0.46, m: 0.25 }, 'corps-bronze': { c: '#8a5a2e', r: 0.34, m: 0.85 }, 'corps-marine': { c: '#1b2f52', r: 0.38, m: 0.35 },
  'corps-obsidienne': { c: '#17151a', r: 0.22, m: 0.2, f: 1, fc: '#ff6a1e' }, 'corps-kintsugi': { c: '#e4e0d8', r: 0.24, f: 2, fc: '#d9a02c' },
};
// Tissu : distance au bord du short, et chez la femme de la brassière (bande, bretelles, emmanchures).
const TISSU = `uniform float uFemme;
float tissuA(vec3 p){ float x = abs(p.x), s = min(min(1.04 - p.y, p.y - 0.795), 0.30 - x); if (uFemme < 0.5) return s;
  float h = 1.375 + (p.z > 0.02 ? 0.0 : 0.03) + 0.20 * smoothstep(0.045, 0.080, x) - 0.24 * smoothstep(0.112, 0.150, x); return max(s, min(min(p.y - 1.235, h - p.y), 0.170 - x)); }`;
function matiere(uni) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.5, envMapIntensity: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRepos; uniform float uSouffle;' + TISSU)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRepos = position; float short_ = tissuA(position);
        float cage = smoothstep(1.12, 1.24, position.y) * (1.0 - smoothstep(1.32, 1.42, position.y)) * (1.0 - smoothstep(0.13, 0.19, abs(position.x)));
        transformed += objectNormal * (smoothstep(0.0, 0.004, short_) * 0.0025 + cage * 0.0045 * uSouffle);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRepos; uniform float uTemps, uLueur, uFissure; uniform vec3 uCorps, uFendu, uAura; float gFente = 0.0, gShort = 0.0;${BRUIT}${TISSU}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gShort = smoothstep(-0.0012, 0.0012, tissuA(vRepos));
        vec3 c = uCorps * (0.93 + 0.14 * b3(vRepos * 40.0));
        if (uFissure > 0.5) gFente = 1.0 - smoothstep(0.012, 0.045, fissure(vRepos * 7.0));
        c = mix(c, uFendu, gFente * (1.0 - gShort));
        vec3 tissu = mix(vec3(0.012, 0.014, 0.020), vec3(0.09, 0.10, 0.125), max(smoothstep(1.010, 1.013, vRepos.y) * (1.0 - smoothstep(1.262, 1.265, vRepos.y)), 1.0 - smoothstep(0.803, 0.806, vRepos.y)));
        diffuseColor.rgb = mix(c, tissu, gShort);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.75, gShort);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(mix(metalnessFactor, uFissure > 1.5 ? 1.0 : metalnessFactor, gFente), 0.0, gShort);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rebord = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        totalEmissiveRadiance += uAura * rebord * uLueur * (1.0 - 0.75 * gShort) * (0.75 + 0.25 * sin(uTemps * 5.0 + vRepos.y * 9.0));
        if (uFissure > 0.5 && uFissure < 1.5) totalEmissiveRadiance += uFendu * gFente * (1.0 - gShort) * (0.55 + 0.45 * sin(uTemps * 1.7 + vRepos.y * 5.0));`);
  };
  return m;
}

// ---------- Aura : flammes face caméra, devant et derrière le corps, étincelles et éclairs ----------
const PLAN = new THREE.PlaneGeometry(1, 1);
function voile(uni, devant) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: devant ? false : true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...uni, uDevant: { value: devant ? 1 : 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = vec2(position.x * 2.0, position.y + 0.5); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uTemps, uForce, uDevant, uEclairs, uFlash, uVapeur; uniform vec3 uAura, uAura2;${BRUIT}
      float trait(vec2 p, float g){ float x = 0.0, y = p.y * 7.0; float a = b3(vec3(floor(y), g, 1.0)), b = b3(vec3(floor(y) + 1.0, g, 1.0)); x = mix(a, b, fract(y)) - 0.5 + 0.35 * (b3(vec3(p.y * 26.0, g, 4.0)) - 0.5); return abs(p.x - (b3(vec3(g, 2.0, 8.0)) - 0.5) * 1.1 - x * 0.75); }
      void main(){
        float x = vP.x, y = vP.y, t = uTemps * mix(1.9, 0.6, uVapeur), k = uForce;
        float n = fbm(vec3(x * 3.4, y * 3.2 - t * 1.5, t * 0.35)), m = fbm(vec3(x * 7.5 + 4.0, y * 5.0 - t * 2.6, 3.0 + t * 0.5));
        float yy = clamp((y + (0.5 - n) * 0.42) / (0.80 + 0.14 * k), 0.0, 1.0);
        float large = (0.36 + 0.14 * smoothstep(0.0, 0.22, y)) * (0.74 + 0.5 * k) * pow(1.0 - yy * yy, 0.75) + 0.004;
        float ferme = smoothstep(0.02, 0.12, large);
        float d = abs(x) / large + (0.47 - m) * mix(1.15, 0.5, uVapeur) * smoothstep(0.0, 0.45, y);
        float fl = (1.0 - smoothstep(0.55, 1.05, d)), bord = (1.0 - smoothstep(0.92, 1.12, d)) * smoothstep(0.62, 0.92, d);
        float bas = smoothstep(0.02, 0.24, y), a = (fl * 0.10 + bord * 0.80) * bas * (1.0 - smoothstep(0.86, 1.0, y)) * ferme;
        vec3 c = mix(uAura2, uAura, smoothstep(0.35, 1.0, d));
        a *= mix(1.0, 0.30 * smoothstep(0.7, 0.98, d), uDevant) * k * mix(1.0, 0.55, uVapeur);
        vec3 s = c * a; float al = a * 0.55;
        if (uEclairs > 0.0) for (int i = 0; i < 3; i++) { float g = floor(uTemps * 9.0 + float(i) * 0.37) + float(i) * 31.0, vit = step(1.0 - 0.55 * uEclairs, h31(vec3(g, 5.0, float(i)))), q = trait(vec2(x, y), g), z = smoothstep(0.02, 0.2, y) * (1.0 - smoothstep(0.75, 1.0, y)); s += vit * z * (mix(uAura, vec3(1.0), 0.7) * (1.0 - smoothstep(0.0, 0.012, q)) * 1.6 + uAura * 0.02 / (q + 0.03)) * mix(1.0, 0.55, uDevant); }
        s += uFlash * uAura2 * exp(-2.2 * length(vec2(x, (y - 0.42) * 1.7))) * 2.2;
        s *= (1.0 - smoothstep(0.72, 1.0, abs(x))) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.90, 1.0, y));   // aucun bord de voile visible quand il s'incline
        gl_FragColor = vec4(s, 1.0);
      }` });
  const o = new THREE.Mesh(PLAN, m); o.frustumCulled = false; o.renderOrder = devant ? 5 : 1; return o;
}
const NB = 90;
function etincelles(uni) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(NB * 3), s = new Float32Array(NB); for (let i = 0; i < NB; i++) { const a = i * 2.39996, r = 0.22 + 0.5 * ((i * 0.618) % 1); p.set([Math.cos(a) * r, (i * 0.7548) % 1, Math.sin(a) * r], i * 3); s[i] = (i * 0.5698) % 1; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('graine', new THREE.BufferAttribute(s, 1));
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni,
    vertexShader: 'attribute float graine; uniform float uTemps, uPoints, uTaille; varying float vA; void main(){ float v = fract(position.y + uTemps * (0.10 + 0.22 * graine)); vec3 p = vec3(position.x * (1.0 - 0.35 * v), v * 2.3, position.z * (1.0 - 0.35 * v)); p.x += 0.05 * sin(uTemps * 2.0 + graine * 40.0); vA = step(graine, uPoints) * smoothstep(0.0, 0.1, v) * (1.0 - smoothstep(0.55, 1.0, v)); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = uTaille * (0.010 + 0.016 * fract(graine * 7.0)) / -q.z; }',
    fragmentShader: 'uniform vec3 uAura, uAura2; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(uAura2, uAura, d) * vA * (1.0 - smoothstep(0.1, 1.0, d)) * 1.3, 1.0); }' })); o.frustumCulled = false; o.renderOrder = 4; return o;
}
// Crinière d'énergie : mèches de lumière qui jaillissent du haut du casque dans les grandes formes.
function criniere(uni) {
  const p = [], h = [], id = [], N = 7, M = 5; let base = 0;
  for (const [az, el, l, e] of [[0, 62, 1, 0.030], [28, 60, 0.85, 0.028], [-28, 60, 0.85, 0.028], [60, 58, 0.7, 0.026], [-60, 58, 0.7, 0.026], [0, 86, 1.1, 0.032], [100, 62, 0.75, 0.026], [-100, 62, 0.75, 0.026], [140, 60, 0.85, 0.028], [-140, 60, 0.85, 0.028], [180, 62, 0.95, 0.030]]) {
    const A = az * Math.PI / 180, E = el * Math.PI / 180, d = new THREE.Vector3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), o = d.clone().multiplyScalar(0.118).add(CENTRE), u = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0.3, 0, 1)).normalize(), w = new THREE.Vector3().crossVectors(d, u);
    for (let i = 0; i <= N; i++) { const s = i / N, c = o.clone().addScaledVector(d, 0.10 * l * s).add(new THREE.Vector3(0, 0.17 * l * s * s, -0.13 * l * s * s)), r = e * (1 - s) ** 0.8 * (1 + 0.5 * s); for (let j = 0; j < M; j++) { const a = (j / M) * 2 * Math.PI; p.push(...c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r)); h.push(s); if (i < N) { const a0 = base + i * M + j, a1 = base + i * M + ((j + 1) % M); id.push(a0, a0 + M, a1, a1, a0 + M, a1 + M); } } }
    base += (N + 1) * M;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('haut', new THREE.Float32BufferAttribute(h, 1)); g.setIndex(id); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: uni,
    vertexShader: 'attribute float haut; uniform float uTemps, uCrins; varying float vH; varying vec3 vN, vV; void main(){ vH = haut; vec3 p = position; p.y += haut * haut * (0.02 * sin(uTemps * 9.0 + position.x * 30.0) + 0.07 * (uCrins - 1.0)); p.x += haut * haut * 0.014 * sin(uTemps * 7.0 + position.z * 40.0); vec4 q = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -q.xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: 'uniform vec3 uAura, uAura2; uniform float uCrins; varying float vH; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(mix(uAura2, uAura, clamp(vH * 1.1 + 0.35 * (1.0 - f), 0.0, 1.0)) * (0.35 + 0.65 * f) * (1.0 - 0.55 * vH) * min(1.0, uCrins), 1.0); }' })); o.frustumCulled = false; o.renderOrder = 3; return o;
}

// ---------- Décors : un ciel et un sol dessinés, sans fichier ----------
const DECORS = { 'decor-atelier': 0, 'decor-piste': 1, 'decor-crete': 2, 'decor-orage': 3, 'decor-espace': 4 };
function decor(uni) {
  const u = { ...uni, uDecor: { value: 0 } };
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform float uTemps; uniform int uDecor;${BRUIT}
      float mont(float a, float g, float h){ return h * (0.35 + 0.65 * fbm(vec3(cos(a) * g, sin(a) * g, g))) ; }
      void main(){ vec3 d = normalize(vD); float y = d.y, a = atan(d.x, d.z); vec3 c;
        if (uDecor == 0) c = mix(vec3(0.050, 0.075, 0.110), vec3(0.010, 0.014, 0.024), smoothstep(-0.1, 0.75, y)) + vec3(0.03, 0.09, 0.13) * exp(-5.0 * abs(y - 0.02)) * (0.75 + 0.25 * cos(a * 24.0));
        else if (uDecor == 1) { c = mix(vec3(0.62, 0.25, 0.10), vec3(0.035, 0.05, 0.14), smoothstep(-0.02, 0.42, y)); float s = mont(a, 6.0, 0.05) + 0.045; c = mix(vec3(0.018, 0.020, 0.034), c, smoothstep(s, s + 0.004, y)); for (int i = 0; i < 4; i++) { float q = abs(a - (float(i) * 1.5708 - 2.356)); c += vec3(1.0, 0.9, 0.7) * (0.0012 / (q * q + (y - 0.30) * (y - 0.30) + 0.0008)); } }
        else if (uDecor == 2) { c = mix(vec3(0.95, 0.42, 0.20), vec3(0.10, 0.18, 0.42), smoothstep(-0.02, 0.5, y)); float q = length(vec2(a, (y - 0.10) * 1.1)); c += vec3(1.0, 0.75, 0.4) * (0.02 / (q * q + 0.012)); for (int i = 0; i < 4; i++) { float f = float(i), s = mont(a + f * 2.0, 3.0 + f * 1.7, 0.30 - 0.06 * f) - 0.02 * f; c = mix(mix(vec3(0.42, 0.22, 0.24), vec3(0.030, 0.035, 0.070), f / 3.0), c, smoothstep(s, s + 0.004, y)); } }
        else if (uDecor == 3) { float n = fbm(vec3(d.xz * 3.0 / (abs(y) + 0.35), uTemps * 0.06)); c = mix(vec3(0.030, 0.022, 0.062), vec3(0.20, 0.16, 0.34), smoothstep(0.25, 0.75, n)); float g = floor(uTemps * 1.3), e = step(0.72, h31(vec3(g, 3.0, 9.0))) * exp(-9.0 * fract(uTemps * 1.3)); c += vec3(0.45, 0.42, 0.85) * e * smoothstep(0.35, 0.8, n); }
        else { c = mix(vec3(0.10, 0.09, 0.26), vec3(0.004, 0.005, 0.018), smoothstep(-0.05, 0.4, y)); vec3 q = d * 90.0, i = floor(q); float s = h31(i); c += step(0.985, s) * (1.0 - smoothstep(0.0, 0.35, length(fract(q) - 0.5))) * (0.5 + 0.5 * sin(uTemps * 2.0 + s * 900.0)); c += vec3(0.16, 0.08, 0.26) * smoothstep(0.45, 0.8, fbm(d * 3.0 + 2.0)); float nu = fbm(vec3(a * 3.0, y * 14.0, uTemps * 0.03)); c = mix(mix(vec3(0.55, 0.45, 0.75), vec3(0.95, 0.80, 0.75), nu), c, smoothstep(-0.06, 0.05, y - 0.07 * nu)); }
        gl_FragColor = vec4(c, 1.0); }` }));
  const sol = new THREE.Mesh(new THREE.CircleGeometry(3.4, 72), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...u, uSol: { value: 0 } }, vertexShader: 'varying vec2 vS; void main(){ vS = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vS; uniform float uTemps, uForce; uniform int uDecor; uniform vec3 uAura;${BRUIT}
      void main(){ float r = length(vS), n = fbm(vec3(vS * 5.0, 1.0)); vec3 c;
        if (uDecor == 0) { c = vec3(0.040, 0.056, 0.082) * (0.8 + 0.4 * n); float l = min(min(abs(r - 1.0), abs(r - 1.06)), abs(r - 2.2)); c += vec3(0.05, 0.16, 0.22) * (1.0 - smoothstep(0.002, 0.008, l)); }
        else if (uDecor == 1) { c = vec3(0.30, 0.055, 0.030) * (0.65 + 0.55 * n) ; float l = abs(fract(vS.x / 0.9 + 0.5) - 0.5) * 0.9; c = mix(vec3(0.55), c, smoothstep(0.018, 0.024, l)); }
        else if (uDecor == 2) c = mix(vec3(0.050, 0.040, 0.045), vec3(0.16, 0.10, 0.09), n);
        else if (uDecor == 3) { c = vec3(0.028, 0.026, 0.045) * (0.6 + n); float f = 1.0 - smoothstep(0.01, 0.05, fissure(vec3(vS * 2.6, 0.5))); c += vec3(0.16, 0.13, 0.38) * f; }
        else c = mix(vec3(0.30, 0.26, 0.42), vec3(0.65, 0.58, 0.70), n);
        c *= 1.0 - 0.72 * exp(-9.0 * r * r); float onde = 0.5 + 0.5 * sin(r * 16.0 - uTemps * 5.0); c += uAura * uForce * (0.55 * exp(-2.2 * r * r) + 0.30 * onde * (1.0 - smoothstep(0.5, 1.3, r)) * smoothstep(0.25, 0.6, r));   // ombre sous les pieds, lumière de l'aura
        gl_FragColor = vec4(c, (1.0 - smoothstep(1.7, 3.4, r))); }` })); sol.rotation.x = -Math.PI / 2; sol.position.y = 0.002; sol.renderOrder = -1; ciel.renderOrder = -2;
  const g = new THREE.Group(); g.add(ciel, sol); return { g, choisir(id) { u.uDecor.value = sol.material.uniforms.uDecor.value = DECORS[id] ?? 0; } };
}

// ---------- Objets 3D ----------
const lus = new Map();
// lueur : les couleurs vives d'un modèle (lignes de lumière) éclairent d'elles-mêmes, les gris restent éteints. lave : mêmes fissures que sur le corps, à la même échelle.
const TEMPS = { value: 0 };
const briller = (m, P) => {
  const v = P.t.map((x) => x.toFixed(3)).join(', ');
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = TEMPS; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjet;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvObjet = position * vec3(${v});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vObjet; uniform float uTemps;${P.lave ? BRUIT : ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { vec3 q = ${P.or ? 'diffuseColor.rgb / max(diffuse, vec3(0.001))' : 'diffuseColor.rgb'}; float h = max(q.r, max(q.g, q.b)), b = min(q.r, min(q.g, q.b)), v = h > 0.0 ? (h - b) / h : 0.0, k = ${P.or && P.lave ? '0.0' : `smoothstep(0.40, 0.75, v) * smoothstep(${P.or && (P.dore || !P.lueur) ? '0.12, 0.30' : '0.02, 0.12'}, h)`}; ${P.or && !P.lave ? `diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * (0.45 + 0.55 * h), max(${(P.dore || 0).toFixed(2)}, smoothstep(0.30, 0.60, v)) * (1.0 - k));` : ''}
      ${P.lave ? `float f = (1.0 - smoothstep(0.012, 0.050, fissure(vObjet * 13.0))) * smoothstep(0.012, 0.030, h + 0.01); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), max(f, k)); totalEmissiveRadiance += vec3(1.0, 0.20, 0.03) * max(f, k) * ${P.lave.toFixed(2)} * (0.55 + 0.45 * sin(uTemps * 1.7 + vObjet.y * 5.0));` : `totalEmissiveRadiance += pow(q / max(h, 0.001), vec3(1.5)) * k * ${(P.lueur || 0).toFixed(2)};`} }`);
  }; m.customProgramCacheKey = () => `objet ${P.lave || 0} ${P.lueur || 0} ${P.or ? `or ${P.dore || 0}` : ''} ${v}`;
};
export function charger(id) { if (!lus.has(id)) lus.set(id, new GLTFLoader().loadAsync(new URL(`./objets/${id}.glb`, import.meta.url).href).then((g) => { const P = POSES_OBJETS[id] || {}; g.scene.traverse((x) => { if (!x.isMesh) return; if (P.teinte) x.material.color.setScalar(P.teinte); if (P.lueur || P.lave) briller(x.material, P); }); return g.scene; }).catch((e) => { lus.delete(id); throw e; })); return lus.get(id); }
// État d'un objet, de 0 (dégradé) à 4 (parfait) : poussière, rayures jusqu'au métal, fissures et éclats manquants ; parfait, un reflet le parcourt. Dessin, posé par-dessus la matière de l'objet.
const uses = new Map(), USURE = [[0.40, 0.70, 0.050, 0.665], [0.47, 0.75, 0.030, 0.74], [0.54, 0.79, 0, 2], [0.66, 0.82, 0, 2]];   // seuils : saleté, rayures, largeur des fissures, éclats
function user(m, P, n, neuf = false) {
  if (!m.isMeshStandardMaterial || n === undefined) return m; const cle = m.uuid + n; if (!neuf && uses.has(cle)) return uses.get(cle);
  const d = m.clone(), avant = m.onBeforeCompile, nom = m.customProgramCacheKey(), v = (P?.t || [1, 1, 1]).map((x) => x.toFixed(4)).join(', '), f = (x) => x.toFixed(3), [sale, raye, fend, trou] = USURE[n] || [];
  d.onBeforeCompile = (s, r) => {
    avant?.call(d, s, r); s.uniforms.uInstant = TEMPS; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUse;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvUse = position * vec3(${v});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vUse; uniform float uInstant;${BRUIT}`).replace('#include <metalnessmap_fragment>', n >= 4 ? '#include <metalnessmap_fragment>\nroughnessFactor *= 0.6;' : `#include <metalnessmap_fragment>
    float saleU = smoothstep(${f(sale)}, ${f(sale + 0.16)}, fbm(vUse * 13.0 + 2.0));
    { vec3 p = vUse; ${trou < 1 ? `float eclat = fbm(p * 17.0 + 11.0); if (eclat > ${f(trou)}) discard; float cassure = smoothstep(${f(trou - 0.035)}, ${f(trou - 0.012)}, eclat);` : 'float cassure = 0.0;'}
      vec3 a = vec3(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6, p.z), b = vec3(p.x * 0.94 - p.y * 0.34, p.y * 0.94 + p.x * 0.34, p.z + p.x * 0.3);
      float ou = smoothstep(0.38, 0.60, fbm(p * 9.0 + 5.0)), ligne = max(smoothstep(${f(raye)}, ${f(raye + 0.10)}, b3(a * vec3(260.0, 8.0, 14.0))), smoothstep(${f(raye + 0.03)}, ${f(raye + 0.13)}, b3(b * vec3(340.0, 11.0, 14.0)))) * ou;
      vec3 terre = mix(vec3(0.105, 0.092, 0.076), vec3(0.045, 0.040, 0.034), b3(p * 60.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, terre, saleU * ${f([0.86, 0.74, 0.55, 0.30][n])}); roughnessFactor = mix(roughnessFactor, 0.95, saleU); metalnessFactor *= 1.0 - 0.8 * saleU;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.49, 0.47), ligne * ${f([0.85, 0.8, 0.7, 0.55][n])}); roughnessFactor = mix(roughnessFactor, 0.38, ligne); metalnessFactor = mix(metalnessFactor, 0.55, ligne);
      ${fend ? `float fente = (1.0 - smoothstep(${f(fend * 0.35)}, ${f(fend)}, fissure(p * 9.0))) * smoothstep(0.42, 0.56, fbm(p * 6.0 + 21.0)); cassure = max(cassure, fente);` : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), cassure); roughnessFactor = mix(roughnessFactor, 1.0, cassure); metalnessFactor *= 1.0 - cassure; }`)
      .replace('#include <lights_physical_fragment>', (n >= 4 ? `{ float ici = vUse.x * 0.8 + vUse.y * 1.2 + vUse.z * 0.3, onde = fract(uInstant * 0.16) * 3.4 - 1.7, bande = exp(-pow((fract(ici + 0.5) - 0.5 - onde * 0.5) * 16.0, 2.0)); totalEmissiveRadiance += vec3(0.75, 0.88, 1.0) * bande * 0.34; }` : `totalEmissiveRadiance *= 1.0 - ${f([0.8, 0.55, 0.3, 0.1][n])} * max(saleU, ${f([0.5, 0.25, 0, 0][n])});`) + '\n#include <lights_physical_fragment>');
  }; d.customProgramCacheKey = () => `${nom} état ${n} ${v}`; if (!neuf) uses.set(cle, d); return d;
}
// Flammes de réacteur : deux cônes emboîtés, pointe en bas, communs à tous les objets (rien à libérer).
const JET = new THREE.CylinderGeometry(1, 0.12, 1, 28, 12, true).translate(0, -0.5, 0), jet = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTemps: TEMPS },
  vertexShader: `uniform float uTemps; varying float vB; varying vec3 vN, vV; void main(){ vB = -position.y; vec3 p = position; float o = sin(uTemps * 23.0 + position.y * 9.0) * 0.5 + sin(uTemps * 37.0 + position.y * 5.0) * 0.5; p.xz *= 1.0 + 0.10 * o * vB; p.y *= 1.0 + 0.09 * sin(uTemps * 29.0) + 0.06 * sin(uTemps * 11.0); vec4 q = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z)); vV = normalize(-q.xyz); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `varying float vB; varying vec3 vN, vV; void main(){ float coeur = pow(abs(dot(normalize(vN), normalize(vV))), 1.6), a = coeur * pow(1.0 - vB, 1.3); vec3 c = mix(vec3(1.0, 0.85, 0.55), vec3(1.0, 0.25, 0.04), smoothstep(0.0, 0.6, vB)); gl_FragColor = vec4(c * a * 1.1, a); }` });
const feu = ([x, y, z, r, l]) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const [a, b] of [[1, 1], [0.55, 0.6]]) { const o = new THREE.Mesh(JET, jet); o.scale.set(r * a, l * b, r * a); o.frustumCulled = false; o.renderOrder = 3; g.add(o); } return g; };
// Objets au corps de femme : chaque point suit le déplacement de la peau toute proche, de l'homme (sur qui l'objet est réglé) à la femme.
const adaptes = new Map(), poserSource = (o, P) => { o.scale.set(...P.t); o.rotation.set(...(P.r || [0, 0, 0])); if (P.dir) o.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...P.dir).normalize())); return o; };
const ZONES = { tete: (x, y) => y > 1.5, torse: (x, y) => x < 0.24 && y > 0.98 && y < 1.56, dos: (x, y) => x < 0.24 && y > 0.98 && y < 1.56, epaules: (x, y) => x > 0.10 && y > 1.2 && y < 1.56, bras: (x, y) => x > 0.33 && y > 0.9, pieds: (x, y) => y < 0.22 };
function adapter(H, F, id, place) {
  const cle = id + (F.exos ? ':exos' : ''); if (!adaptes.has(cle)) adaptes.set(cle, charger(id).then((source) => {
    const P = POSES_OBJETS[id], h = H.peaux[0].userData.homme, A = [], D = [], vus = new Set(), paire = PAIRES.has(place);
    for (let i = 0; i < h.q.length; i++) { const k = h.q[i], x = h.p[i * 3], y = h.p[i * 3 + 1], z = h.p[i * 3 + 2]; if (vus.has(k) || (paire && x < 0) || !ZONES[place](Math.abs(x), y)) continue; vus.add(k); A.push(x, y, z); D.push(F.pos[k * 3] - x, F.pos[k * 3 + 1] - y, F.pos[k * 3 + 2] - z); }
    const copie = source.clone(true), g = new THREE.Group(); g.position.set(...P.p); g.add(poserSource(copie, P)); g.updateMatrixWorld(true); const v = new THREE.Vector3(), saut = Math.max(1, Math.floor(A.length / 3 / 900)), tri = (l) => Float32Array.from(l.filter((_, i) => Math.floor(i / 3) % saut === 0)), a = tri(A), d = tri(D);   // 900 repères de peau suffisent, et restent rapides sur un téléphone
    copie.traverse((m) => {
      if (!m.isMesh) return; m.geometry = m.geometry.clone(); const p = m.geometry.attributes.position, inv = m.matrixWorld.clone().invert(), neuf = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); let s = 0, dx = 0, dy = 0, dz = 0;
        for (let k = 0; k < a.length; k += 3) { const x = v.x - a[k], y = v.y - a[k + 1], z = v.z - a[k + 2], q = x * x + y * y + z * z + 0.0006, w = 1 / (q * q * q); s += w; dx += w * d[k]; dy += w * d[k + 1]; dz += w * d[k + 2]; }
        v.x += dx / s; v.y += dy / s; v.z += dz / s; v.applyMatrix4(inv).toArray(neuf, i * 3);
      }
      m.geometry.setAttribute('position', new THREE.BufferAttribute(neuf, 3)); m.geometry.computeBoundingSphere(); m.geometry.boundingBox = null;
    });
    g.remove(copie); return copie;
  }).catch((e) => { adaptes.delete(cle); throw e; })); return adaptes.get(cle);
}
const PAIRES = new Set(['epaules', 'bras', 'pieds']), OS = { tete: 'head', torse: 'spine_03', dos: 'spine_03', epaules: 'upperarm_l', bras: 'lowerarm_tors_l', pieds: 'foot_l' };
const dorees = new Map(), dorer = (m, P) => { if (!dorees.has(m)) { const d = m.clone(); d.color.set('#ffc44d'); d.metalness = 1; d.metalnessMap = null; d.roughness = 0.62; d.envMapIntensity = 1.3; briller(d, { ...P, or: true }); dorees.set(m, d); } return dorees.get(m); };
// Yeux posés sur la visière d'un casque : la surface est mesurée depuis le centre de la tête. vitre : visière ouverte, fermée par un verre noir tendu d'un bord à l'autre.
function yeuxSur(modele, couleur, r) {
  const d = new THREE.Vector3(), R2 = Math.PI / 180, e = toile(1024, 512), peindre = yeux(e, couleur, 118, 185, 215), C = r.centre ? new THREE.Vector3(...r.centre) : CENTRE;
  // Relevé en az et el sur [-la, la] x [bas, h2], trous comblés de proche en proche depuis les bords. Chaque facette n'est comparée qu'aux directions qu'elle couvre.
  const releve = (la, bas, h2, nx, ny) => {
    const G = new Array((nx + 1) * (ny + 1)).fill(0), S3 = [0, 1, 2].map(() => new THREE.Vector3()), ray = new THREE.Ray(), touche = new THREE.Vector3(), zero = new THREE.Vector3();
    modele.traverse((m) => {
      if (!m.isMesh) return; const p = m.geometry.attributes.position, id = m.geometry.index, recto = m.material.side === THREE.FrontSide;
      for (let k = 0; k < (id ? id.count : p.count); k += 3) {
        const A = [], E = []; for (let c = 0; c < 3; c++) { const v = S3[c].fromBufferAttribute(p, id ? id.getX(k + c) : k + c).applyMatrix4(m.matrixWorld).sub(C); A.push(Math.atan2(v.x, v.z) / R2); E.push(Math.atan2(v.y, Math.hypot(v.x, v.z)) / R2); }
        const i0 = Math.max(0, Math.floor((Math.min(...A) / la + 1) / 2 * nx) - 1), i1 = Math.min(nx, Math.ceil((Math.max(...A) / la + 1) / 2 * nx) + 1), j0 = Math.max(0, Math.floor((Math.min(...E) - bas) / (h2 - bas) * ny) - 1), j1 = Math.min(ny, Math.ceil((Math.max(...E) - bas) / (h2 - bas) * ny) + 1);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const az = (i / nx * 2 - 1) * la * R2, el = (bas + (j / ny) * (h2 - bas)) * R2; d.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); ray.origin.copy(zero).addScaledVector(d, 0.6); ray.direction.copy(d).negate();
          if (ray.intersectTriangle(...S3, recto, touche)) { const loin = touche.dot(d), g = j * (nx + 1) + i; if (loin > G[g]) G[g] = loin; }
        }
      }
    });
    const tri = [...G].filter(Boolean).sort((a, b) => a - b), med = tri[tri.length >> 1] || 0.16, trou = G.map((x) => !x || x < med - 0.045 || (!r.vitre && x > med + 0.05)); G.forEach((x, k) => { if (trou[k]) G[k] = med; });
    for (let n = 0; n < 160; n++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i; if (trou[k]) G[k] = (G[j * (nx + 1) + Math.max(0, i - 1)] + G[j * (nx + 1) + Math.min(nx, i + 1)] + G[Math.max(0, j - 1) * (nx + 1) + i] + G[Math.min(ny, j + 1) * (nx + 1) + i]) / 4; }
    return (az, el) => { const x = Math.min(nx - 1e-4, Math.max(0, (az / la + 1) / 2 * nx)), y = Math.min(ny - 1e-4, Math.max(0, (el - bas) / (h2 - bas) * ny)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, q = (m, n) => G[n * (nx + 1) + m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  };
  const h = (r.haut ?? 0) - 4, la = r.large ?? 56, G = new THREE.Group(), dec = r.vitre ? -(r.vitre) : 0.0025, V = r.vitre ? [80, h - 48, h + 34] : [la, h - la / 2.6, h + la / 2.6], lire = releve(...V, 40, 24);
  const plan = (surface, matiere) => { const m = new THREE.Mesh(surface, matiere); m.position.subVectors(C, CENTRE); G.add(m); return m; };
  if (r.vitre) plan(coque((x, y) => [x * 80, h - 7 + y * 41], (az, el) => lire(az, el) + dec, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x05070a, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }));
  plan(coque((x, y) => [x * la, h + y * la / 2.6], (az, el) => lire(az, el) + dec + (r.vitre ? 0.0015 : 0), 64, 24), new THREE.MeshBasicMaterial({ map: e.t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  return { o: G, maj: peindre };
}

// ---------- Poses ----------
const deux = (nom, f) => ({ [nom + '_g']: f(1), [nom + '_d']: f(-1) });
const CHARGE = { effort: 1, bassin: { pos: [0, 0.83, -0.06], tangage: 14 }, thorax: { flex: 6 }, tete: { flex: -4 }, omoplate: { avant: 6, haut: 4 }, ...deux('jambe', (s) => ({ cible: [0.27 * s, 0.075, 0] })), ...deux('pied', () => ({ lacet: 26 })), ...deux('bras', (s) => ({ vers: [0.27 * s, -0.33, 0.20], pole: [1 * s, -0.5, -0.8], paume: [0, 0.7, -0.6], main: 'barre' })) };
const ECLAT = { effort: 1, bassin: { pos: [0, 0.955, 0], tangage: -3 }, thorax: { flex: -12 }, tete: { flex: -12 }, omoplate: { avant: -8 }, ...deux('jambe', (s) => ({ cible: [0.25 * s, 0.075, 0] })), ...deux('pied', () => ({ lacet: 24 })), ...deux('bras', (s) => ({ vers: [0.40 * s, -0.34, -0.10], pole: [0.6 * s, -0.4, -1], paume: [0, 0, 1], main: 'barre' })) };
const FIER = { ...DEBOUT, ...deux('bras', (s) => (s > 0 ? { vers: [0.21, -0.47, 0.03], pole: [0.8, -0.1, -1], paume: [-1, 0, -0.25], main: 'barre' } : { vers: [-0.17, 0.46, 0.06], pole: [-1, 0.1, 0.3], paume: [0.3, 0, 1], main: 'barre' })), tete: { flex: -8, rot: -8 } };

export class Avatar {
  constructor(scene, humain) {
    this.scene = scene; this.H = humain; this.t = 0; this.pieces = {}; this.corps = new Attente(); this.souplesse = new Souplesse(); this.yeux = { ...EXPRESSIONS.calme }; this.demande = {}; this.visage = null;
    const c = () => ({ value: new THREE.Color() }); this.u = { uTemps: { value: 0 }, uSouffle: { value: 0 }, uLueur: { value: 0 }, uFissure: { value: 0 }, uCorps: c(), uFendu: c(), uAura: c(), uAura2: c(), uForce: { value: 0 }, uEclairs: { value: 0 }, uFlash: { value: 0 }, uVapeur: { value: 0 }, uPoints: { value: 0 }, uCrins: { value: 0 }, uTaille: { value: 900 }, uFemme: { value: 0 } };
    this.avant = humain.peaux[0].material; humain.peaux[0].material = this.peau = matiere(this.u);
    this.arriere = voile(this.u, false); this.devant = voile(this.u, true); this.points = etincelles(this.u); this.crins = criniere(this.u); this.crins.matrixAutoUpdate = false; this.crins.matrix.copy(humain.os.head.inv); humain.os.head.o.add(this.crins);
    this.decor = decor(this.u); this.lampe = new THREE.PointLight(0xffffff, 0, 4, 1.6); this.lampe.position.set(0, 1.1, 0.9); scene.add(this.arriere, this.devant, this.points, this.decor.g, this.lampe);
  }
  // e : { tenue: {place: id}, forme: 0 à 5, jambes, haut, chaud }
  async habiller({ femme = false, tenue, forme, jambes, haut, chaud, couleur, dores = [], etats = {} }) {
    this.vise = femme; const f0 = femme ? await chargerFemme().catch((e) => { console.warn(e); return null; }) : null; if (this.ferme || this.vise !== femme) return;
    if (!!f0 !== !!this.femme) { this.femme = f0; this.H.silhouette(f0); this.u.uFemme.value = f0 ? 1 : 0; this.muscles = null; }
    const m = MATIERES[tenue.corps] || MATIERES['corps-ardoise'], u = this.u; u.uCorps.value.set(m.c); u.uFissure.value = m.f || 0; if (m.fc) u.uFendu.value.set(m.fc); this.peau.roughness = m.r; this.peau.metalness = m.m || 0;
    this.decor.choisir(tenue.decor); const cle = `${jambes.toFixed(2)},${haut.toFixed(2)}`; if (cle !== this.muscles) { this.muscles = cle; muscler(this.H, jambes, haut); }
    const A = { 'aura-vapeur': ['#8fd8ff', '#dff4ff', { vapeur: 1 }], 'aura-flamme': ['#ff5a1a', '#ffd27a', {}], 'aura-eclairs': ['#ffd23a', '#fff6c8', { eclairs: 1 }], 'aura-nova': ['#b26bff', '#fff0ff', { eclairs: 0.7, points: 1 }] }[tenue.aura], f = COULEURS_FORMES[forme];
    u.uAura.value.set(A ? A[0] : f); u.uAura2.value.set(A ? A[1] : f).lerp(new THREE.Color('#ffffff'), A ? 0 : 0.55); const o = A?.[2] || {}, k = [0.0, 0.34, 0.55, 0.74, 0.9, 1][forme];
    this.repos = { force: (A ? Math.max(0.42, k) : k) * (chaud ? 0.45 : 1), eclairs: Math.max(o.eclairs || 0, [0, 0, 0, 0.45, 0.8, 0.6][forme]) * (chaud ? 0.3 : 1), points: Math.max(o.points || 0, [0.12, 0.3, 0.45, 0.6, 0.8, 1][forme]), crins: [0, 0, 0, 0.8, 1.15, 1.5][forme] * (chaud ? 0.5 : 1) }; u.uVapeur.value = o.vapeur || 0; this.lampe.color.set(u.uAura.value); this.chaud = chaud;
    await Promise.all(Object.entries(OS).map(([place, os]) => this.poser(place, os, tenue[place] || '', couleur, dores.includes(tenue[place]), etats[place])));
    if (femme && !f0) throw new Error('Corps de femme absent');   // sans internet la première fois : la tenue est posée sur l'homme, et l'écran le dit
  }
  async poser(place, os, id, couleur, dore, etat) {
    const cle = (this.femme ? 'f:' : '') + id + (place === 'tete' ? couleur : '') + (dore ? '+' : '') + (etat ?? ''); if (this.demande[place] === cle) return; this.demande[place] = cle;
    const P = POSES_OBJETS[id], neuf = []; let visage = null, erreur = null;
    if (P) try {
      const source = await (this.femme ? adapter(this.H, this.femme, id, place) : charger(id)); if (this.demande[place] !== cle || this.ferme) return;
      for (const s of PAIRES.has(place) ? [1, -1] : [1]) {
        const o = source.clone(true), g = new THREE.Group(), cote = new THREE.Group(); g.add(poserSource(o, P)); g.position.set(...P.p); cote.add(g); cote.scale.x = s; o.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.frustumCulled = false; if (dore) x.material = dorer(x.material, P); x.material = user(x.material, P, etat); } }); P.feux?.forEach((x) => g.add(feu(x)));
        const nom = s > 0 ? os : os.replace(/_l$/, '_r'); cote.updateMatrixWorld(true); if (place === 'tete') { visage = yeuxSur(g, couleur, P); cote.add(visage.o); }
        const porte = new THREE.Group(); porte.matrixAutoUpdate = false; porte.matrix.copy(this.H.os[nom].inv); porte.add(cote); neuf.push([this.H.os[nom].o, porte]);
      }
    } catch (e) { erreur = e; }
    if (this.demande[place] !== cle || this.ferme) return; this.pieces[place]?.forEach(([o, g]) => o.remove(g)); this.pieces[place] = neuf; neuf.forEach(([o, g]) => o.add(g));
    if (place === 'tete') { if (this.visage) vider(this.visage.o); this.visage = visage; const main = { bandeau: 'bandeau', renard: 'renard', kintsugi: 'kintsugi' }[id]; this.H.masquer(visage ? 'aucun' : main || VISAGE, main ? undefined : couleur); if (main && etat !== undefined) this.H.masque?.g.traverse((x) => { if (x.material?.isMeshStandardMaterial) { const vieux = x.material; x.material = user(vieux, null, etat, true); vieux.dispose(); } }); this.mainCasque = !!visage && P.crete; }
    if (erreur) { this.demande[place] = null; throw erreur; }
  }
  // Vrai pendant une figure au sol ou en l'air, qu'on ne coupe pas en route.
  get figure() { const S = this.scenette, G = S?.parti && GESTES[S.quoi]; return !!G && !G.souple; }
  jouer(quoi) { this.scenette = { quoi, t: 0, attend: 0 }; }
  // Gestes joués tout seuls, l'un après l'autre, avec un temps calme entre deux.
  repertoire(l) { this.gestes = l.filter((id) => GESTES[id]); this.attente = 1.6; }
  suivant() { if (!this.gestes?.length || this.scenette) return; this.rang = ((this.rang ?? -1) + 1) % this.gestes.length; this.jouer(this.gestes[this.rang]); }
  maj(dt, camera) {
    const t = (this.t += dt), u = this.u, R = this.repos || { force: 0, eclairs: 0, points: 0, crins: 0 }; let plus = 0, tour = 0, recul = 0, eclats = 0, flash = 0, tremble = 0, geste = null, melange = 0, net = false, regard = EXPRESSIONS[this.chaud ? 'souffle' : 'calme'];
    if (!this.scenette && !this.immobile && this.gestes?.length && !this.chaud && (this.attente -= dt) <= 0) this.suivant();
    // Un geste attend que la personne se soit remise droite, les deux pieds en place ; il s'enchaîne ensuite sans coupure, à l'aller comme au retour.
    const S = this.scenette, C0 = this.corps, face = Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI, attente = C0.maj(dt, face, { calme: !!S || !!this.immobile, chaud: this.chaud, doux: this.doux, effort: this.effort || 0, bras: longueurBras() / 0.570 }); attente.bassin.pos[1] = hauteurDebout(attente);
    if (!this.chaud) { const c = t % 23; if (c > 7 && c < 7.7) regard = EXPRESSIONS.clin; else if (c > 14 && c < 16.5) regard = EXPRESSIONS.content; }
    if (S && (this.immobile || S.fin)) { if (!S.parti) this.scenette = null; else if (GESTES[S.quoi] && !GESTES[S.quoi].souple) S.vite = Math.min(0.8, (S.vite || 0) + dt * 2); else S.fin = (S.fin || 0) + dt; }   // gros plan sur une partie du corps : le geste en cours s'efface et il se remet droit ; au sol ou en l'air, il le finit plus vite (le salto, déjà bref, à sa vitesse)
    if (S && !S.parti && this.scenette) { S.attend += dt; S.parti = C0.droit || S.attend > 1.4; }
    if (S?.parti) { S.t += dt * (1 + (S.quoi === 'salto' ? 0 : S.vite || 0)); const x = S.t, G = GESTES[S.quoi];
      if (G) { const k = lisse(0, 0.5, x) * (1 - lisse(G.duree - 0.5, G.duree, x)); geste = G.pose(Math.min(x, G.duree)); melange = lisse(0, 0.4, x) * (1 - lisse(G.duree - 0.45, G.duree, x)); net = !G.souple || !!G.humain; tour = G.tour?.(x) || 0; recul = (G.recul || 0) * k; this.centre = (G.centre || 0) * k; plus = (G.plus || 0) * k; eclats = -plus; if (k > 0.3) regard = regardDe(S.quoi); if (x >= G.duree) { this.scenette = null; this.attente = 5; } }
      else if (S.quoi === 'transformer') { const c = lisse(0, 0.7, x), e = lisse(2.1, 2.3, x), f = lisse(3.8, 4.7, x); geste = f ? meler(ECLAT, DEBOUT, f) : e ? meler(CHARGE, ECLAT, e) : meler(DEBOUT, CHARGE, c); melange = lisse(0, 0.4, x) * (1 - lisse(4.3, 4.8, x)); tremble = c * (1 - f) * (e ? 0.35 : 1); plus = c * lisse(0.2, 2.1, x) * 0.7 * (1 - f) + e * (1 - f) * 0.6; flash = x > 2.05 ? Math.exp(-2.6 * (x - 2.05)) * 1.5 : 0.25 * lisse(1.2, 2.05, x); regard = EXPRESSIONS[f > 0.5 ? 'content' : 'force']; if (x > 4.8) this.scenette = null; }
      else { const c = lisse(0, 0.35, x), f = lisse(2.2, 2.7, x); geste = meler(DEBOUT, FIER, c * (1 - f)); melange = lisse(0, 0.3, x) * (1 - lisse(2.4, 2.8, x)); plus = 0.35 * c * (1 - f); flash = 0.5 * Math.exp(-3 * x); regard = EXPRESSIONS.content; if (x > 2.8) this.scenette = null; } }
    if (S?.fin) { const k = 1 - lisse(0, 0.8, S.fin); melange *= k; tour *= k; recul *= k; plus *= k; eclats *= k; flash *= k; tremble *= k; this.centre = (this.centre || 0) * k; if (k <= 0) { this.scenette = null; this.attente = 5; } }
    this.effort = geste?.effort || 0; let pose = melange > 0 ? meler(attente, geste, melange) : attente; const souffle = attente.souffle * melange, v = tremble * 0.004;
    pose = { ...pose, bassin: { ...pose.bassin, pos: pose.bassin.pos.map((p, i) => p + v * Math.sin(t * (61 + i * 13))) }, thorax: { ...pose.thorax, flex: (pose.thorax?.flex || 0) - 1.2 * souffle }, omoplate: { ...pose.omoplate, haut: (pose.omoplate?.haut || 0) + 1.5 * souffle } }; pose = this.souplesse.passer(pose, dt, net ? melange : 0);
    { const k = 1 - Math.exp(-dt * 13), vise = { ...regard, dx: regard.dx + attente.yeux[0] * (1 - melange), dy: regard.dy + attente.yeux[1] * (1 - melange) }; for (const q in vise) this.yeux[q] = mel(this.yeux[q] ?? vise[q], vise[q], q === 'dx' || q === 'dy' ? Math.min(1, k * 2.2) : k); regard = pose.regard = { ...this.yeux }; }
    TEMPS.value = u.uTemps.value = t; u.uSouffle.value = attente.air; const s = 2 * attente.air - 1;
    { const a = tour * Math.PI / 180, c = S?.parti ? this.centre || 0 : 0; this.H.g.rotation.y = a; this.H.g.position.set(-c * Math.sin(a), 0, -c * Math.cos(a)); } const C = calculerPose(pose, [], []); this.H.maj(C, pose); this.suivreCorps(C.P, dt, camera); this.visage?.maj(pose.effort || 0, t, regard);
    const k = Math.min(1.35, R.force * (1 + 0.06 * s) + plus); u.uForce.value = k; u.uLueur.value = 0.10 + 0.55 * k; u.uEclairs.value = Math.min(1, R.eclairs + plus + eclats); u.uPoints.value = Math.min(1, R.points + plus); u.uCrins.value = this.mainCasque ? 0 : Math.min(1.8, R.crins + (R.crins || plus > 0.4 ? plus : 0)); u.uFlash.value = flash; this.lampe.intensity = 1.6 * k + 5 * flash; this.crins.visible = u.uCrins.value > 0.02;
    const E = this.enveloppe, h = E.long + (0.565 + 0.35 * k) * mel(0.4, 1, (E.u.y + 1) / 2), pied = E.bassin.clone().addScaledVector(E.u, E.bas - 0.06).addScaledVector(E.cote, E.c).addScaledVector(E.face, E.n), sens = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(E.cote, E.u, E.face)), milieu = pied.clone().addScaledVector(E.u, h / 2);
    for (const [o, z] of [[this.arriere, -0.22], [this.devant, 0.32]]) { o.position.copy(milieu).addScaledVector(E.face, z); o.quaternion.copy(sens); o.scale.set(2.2 * E.l, h, 1); }
    this.points.position.copy(pied); this.points.quaternion.copy(sens); this.points.scale.set(E.l, h / 2.7, E.l); this.lampe.position.copy(E.bassin).addScaledVector(E.face, 0.9).addScaledVector(E.u, 0.15);
    return { tremble, flash, recul };
  }
  // L'aura est attachée au torse : même axe, même inclinaison. Sa taille vient du corps entier, mesuré le long de cet axe ; les voiles tournent autour de lui pour rester face à la caméra.
  suivreCorps(P, dt, camera) {
    const place = (n) => P[n].clone().applyEuler(this.H.g.rotation).add(this.H.g.position), bassin = place('pelvis'), u = place('clavicle_l').add(place('clavicle_r')).multiplyScalar(0.5).sub(bassin).normalize();
    const n = camera.position.clone().sub(bassin), cote = new THREE.Vector3().crossVectors(u, n); if (cote.lengthSq() < 1e-6) cote.set(1, 0, 0); cote.normalize(); n.crossVectors(cote, u);
    const m = { u: [9, -9], c: [9, -9], n: [9, -9] }; let bas = 9;
    for (const [nom, r] of [['head', 0.13], ['spine_03', 0.16], ['pelvis', 0.16], ...['l', 'r'].flatMap((c) => [['calf_' + c, 0.06], ['foot_' + c, 0.07], ['ball_' + c, 0.02], ['lowerarm_' + c, 0.05]])]) {
      const v = place(nom); bas = Math.min(bas, v.y - r); v.sub(bassin); for (const [k, a] of [['u', u], ['c', cote], ['n', n]]) { const x = v.dot(a), q = k === 'n' ? 0 : r; m[k][0] = Math.min(m[k][0], x - q); m[k][1] = Math.max(m[k][1], x + q); } }
    const vise = { bas: m.u[0], long: m.u[1] - m.u[0], c: (m.c[0] + m.c[1]) / 2, n: (m.n[0] + m.n[1]) / 2, l: Math.max(0.85, m.c[1] - m.c[0] + 0.12), sol: Math.max(0, bas) }, E = this.enveloppe, k = Math.min(1, dt * 10);
    if (E) for (const q in vise) E[q] = mel(E[q], vise[q], k); else this.enveloppe = vise; Object.assign(this.enveloppe, { u, cote, face: n, bassin });
  }
  fermer() {
    this.ferme = true; this.H.g.rotation.y = 0; this.H.g.position.set(0, 0, 0); for (const l of Object.values(this.pieces)) l.forEach(([o, g]) => o.remove(g)); this.scene.remove(this.arriere, this.devant, this.points, this.decor.g, this.lampe); this.H.os.head.o.remove(this.crins); for (const g of [this.arriere, this.devant, this.points, this.decor.g, this.crins, this.visage?.o]) if (g) vider(g);
    this.H.peaux[0].material = this.avant; this.peau.dispose(); muscler(this.H, null); this.H.silhouette(null); this.H.masquer(VISAGE);
  }
}

// ---------- La tenue de l'avatar sur le personnage des exercices ----------
// Sans aura, ni décor, ni objet dans le dos (il traverserait un banc ou le sol). Une pièce qui cacherait un muscle principal de l'exercice est retirée : l'exercice doit rester lisible.
const CACHE = { torse: /pectoral|abdom|grand_droit|oblique|dentele|dorsal|trapeze|rhomboides|erecteurs|grand_rond/, epaules: /deltoide|coiffe|trapeze/, bras: /avant_bras/ };
export class TenueExercice {
  constructor(humain) { this.H = humain; this.pieces = {}; this.demande = {}; this.visage = null; }
  async habiller({ femme = false, tenue, jambes, haut, couleur, dores = [], etats = {} }, muscles) {
    const f0 = femme ? await chargerFemme().catch((e) => { console.warn(e); return null; }) : null; if (this.ferme) return; const l = muscles?.primaires || [];
    this.femme = f0 && femmeExercice(f0); this.H.silhouette(this.femme); muscler(this.H, jambes, haut); const c = new THREE.Color((MATIERES[tenue.corps] || MATIERES['corps-ardoise']).c); this.H.teinter(c.lerp(new THREE.Color(0.40, 0.39, 0.385), 0.35));
    const r = await Promise.allSettled(Object.entries(OS).filter(([place]) => place !== 'dos').map(([place, os]) => this.poser(place, os, l.some((m) => CACHE[place]?.test(m)) ? '' : tenue[place] || '', couleur, dores.includes(tenue[place]), etats[place])));
    r.forEach((x) => { if (x.status === 'rejected') console.warn('Objet non affiché', x.reason); });   // sans internet : l'exercice se montre avec ce qui est déjà là
  }
  maj(effort, t) { TEMPS.value = t; this.visage?.maj(effort, t, EXPRESSIONS[effort > 0.6 ? 'force' : 'calme']); }
  fermer() {
    if (this.ferme) return; this.ferme = true; for (const l of Object.values(this.pieces)) l.forEach(([o, g]) => o.remove(g)); if (this.visage) vider(this.visage.o);
    muscler(this.H, null); this.H.silhouette(null); this.H.teinter(); this.H.masquer(VISAGE);
  }
}
TenueExercice.prototype.poser = Avatar.prototype.poser;
