// Moteur de mouvement du corps humain (24/12/2026).
// Chaque exercice donne quelques positions clés (bassin, dos, omoplates, prises, appuis). Le moteur place le reste sur le
// vrai squelette : coudes et genoux par cinématique inverse, poignets alignés sur la prise, doigts fermés sur la barre.
// D[os] = rotation (monde) de l'os par rapport au corps au repos ; P[os] = position (monde) de l'os.
import * as THREE from 'three';
import { regardAuTemps } from './regards.js';

const D2R = Math.PI / 180;
const repos = await (await fetch(new URL('./corps_repos.json', import.meta.url))).json();
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const V = (a) => v3(a[0], a[1], a[2]);
const R0 = Object.fromEntries(Object.entries(repos).map(([k, a]) => [k, V(a)]));
const ecart = (a, b) => R0[b].clone().sub(R0[a]);
const eul = (x, y, z, ordre = 'XZY') => new THREE.Quaternion().setFromEuler(new THREE.Euler((x || 0) * D2R, (y || 0) * D2R, (z || 0) * D2R, ordre));
const tourne = (q, v) => v.clone().applyQuaternion(q);
const autour = (axe, a) => new THREE.Quaternion().setFromAxisAngle(axe, a);
const COTE = { g: { s: 1, x: 'l' }, d: { s: -1, x: 'r' } };

// Rotation qui amène le repère (a0, b0) sur (a, b) ; a est exact, b est redressé perpendiculairement.
function repere(a, b) {
  const y = a.clone().normalize(), z = b.clone().addScaledVector(y, -b.dot(y)).normalize();
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z);
}
const amener = (a0, b0, a, b) => new THREE.Quaternion().setFromRotationMatrix(repere(a, b).multiply(repere(a0, b0).transpose()));

function ik(S, T, a, b, pole) {
  const st = T.clone().sub(S), dir = st.clone().normalize();
  const d = Math.min(Math.max(st.length(), Math.abs(a - b) + 1e-4), (a + b) * 0.9985);
  const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const mil = S.clone().addScaledVector(dir, a * cosA).addScaledVector(perp, a * sinA);
  return { mil, fin: S.clone().addScaledVector(dir, d), charniere: perp.clone().cross(dir) };
}

// ---------- Repères du corps au repos ----------
const REP = {};
function reperer() { for (const [c, { s, x }] of Object.entries(COTE)) {
  const u0 = ecart('upperarm_' + x, 'lowerarm_' + x), w0 = ecart('lowerarm_' + x, 'hand_' + x);
  const f0 = ecart('hand_' + x, 'middle_01_' + x).normalize();
  const k0 = ecart('index_01_' + x, 'pinky_01_' + x); k0.addScaledVector(f0, -k0.dot(f0)).normalize();
  const n0 = k0.clone().cross(f0).multiplyScalar(s);
  const t0 = ecart('thigh_' + x, 'calf_' + x), m0 = ecart('calf_' + x, 'foot_' + x);
  REP[c] = {
    s, x, u0, w0, lu: u0.length(), lw: w0.length(), h0: u0.clone().cross(w0).normalize(), f0, k0, n0,
    pli0: f0.clone().cross(n0).normalize(), t0, m0, lt: t0.length(), lm: m0.length(), hj: v3(0, 0, 1).cross(t0.clone().add(m0).normalize()).normalize(),
  };
} }
reperer();
// Change de squelette au repos (corps de femme), ou revient à celui de l'homme.
export function squelette(os) { for (const [k, v] of Object.entries(R0)) v.set(...(os?.[k] || repos[k])); reperer(); }

// Mains : flexion cumulée des trois phalanges (degrés) par doigt, et directions du pouce dans le repère (doigts, vers l'auriculaire, paume).
const MAINS = {
  barre: { doigts: { index: [46, 68, 56], middle: [50, 66, 56], ring: [50, 66, 56], pinky: [46, 70, 56] },
    pouce: [[0.42, -0.62, 0.66], [0.55, 0.12, 0.83], [0.45, 0.75, 0.5]] },
  sol: { doigts: { index: [-14, -4, -2], middle: [-14, -4, -2], ring: [-14, -4, -2], pinky: [-14, -4, -2] },
    pouce: [[0.62, -0.77, 0.1], [0.72, -0.69, 0.0], [0.8, -0.6, 0.0]] },
  creux: { doigts: { index: [16, 20, 14], middle: [18, 22, 14], ring: [18, 22, 14], pinky: [16, 22, 14] },   // main posée en creux autour d'une cuisse, du casque ou des orteils
    pouce: [[0.66, -0.70, 0.28], [0.80, -0.45, 0.4], [0.86, -0.25, 0.45]] },
  libre: { doigts: { index: [-6, 2, 2], middle: [-3, 4, 3], ring: [0, 6, 4], pinky: [2, 8, 5] }, pouce: [[0.72, -0.62, 0.32], [0.86, -0.42, 0.3], [0.93, -0.28, 0.25]] },
};
// Main relâchée : les doigts se replient d'eux-mêmes, de plus en plus vers l'auriculaire.
MAINS.repos = { doigts: { index: [14, 26, 14], middle: [22, 32, 18], ring: [28, 36, 20], pinky: [32, 38, 22] }, pouce: [[0.74, -0.50, 0.45], [0.88, -0.18, 0.44], [0.90, 0.02, 0.43]] };
// Mélange de plusieurs mains : { repos: 0.4, barre: 0.6 }.
const melangerMains = (m) => { const l = Object.entries(m).map(([k, w]) => [MAINS[k], w]), total = l.reduce((s, x) => s + x[1], 0), moyenne = (lire) => l.reduce((s, [x, w]) => s + lire(x) * w, 0) / total; return { doigts: Object.fromEntries(Object.keys(MAINS.barre.doigts).map((d) => [d, [0, 1, 2].map((i) => moyenne((x) => x.doigts[d][i]))])), pouce: [0, 1, 2].map((i) => [0, 1, 2].map((j) => moyenne((x) => x.pouce[i][j]))) }; };
const PAUME = { long: 0.096, epais: 0.03 }; // centre de la barre dans la main : distance au poignet, et devant la paume

// ---------- Matériel ----------
function placerMateriel(liste, P, D, p) {
  const M = {};
  for (const m of liste || []) {
    if (m.type === 'roulette') M.barre = { centre: V(p.barre.d), axe: v3(1, 0, 0) };
    else if (m.type === 'barre' && m.mode === 'dos') {
      M.barre = { centre: P.spine_03.clone().add(tourne(D.spine_03, v3(0, 0.286, -0.080))), axe: tourne(D.spine_03, v3(1, 0, 0)) };
    } else if (m.type === 'barre' || (m.type === 'cable' && m.tige)) {
      M.barre = { centre: p.barre.rel ? P[p.barre.rel].clone().add(V(p.barre.d)) : V(p.barre.d), axe: v3(1, 0, 0) };
    } else if (m.type === 'poulie') { M.barre = { centre: V(p.barre.d), axe: v3(1, 0, 0) };
    } else if (m.type === 'barre_fixe') M.barre = { centre: v3(0, m.hauteur, m.z || 0), axe: v3(1, 0, 0) };
  }
  return M;
}

// ---------- Bras : omoplate, bras, avant-bras, main ----------
function poserBras(c, p, P, D, M) {
  const r = REP[c], { s, x } = r, br = p['bras_' + c] || {}, om = p.omoplate || {};
  const Qt = D.spine_03;
  P['clavicle_' + x] = P.spine_03.clone().add(tourne(Qt, ecart('spine_03', 'clavicle_' + x)));
  let leve = 40, epaule, sol, f, k, n, poignet;
  for (let tour = 0; tour < 5; tour++) {
    // Rythme scapulo-huméral simplifié : l'omoplate accompagne le bras quand il monte.
    const haut = (om.haut || 0) + (om['haut_' + c] || 0) + Math.max(0, leve - 40) * 0.17;
    D['clavicle_' + x] = Qt.clone().multiply(eul(0, -s * (om.avant || 0), s * haut, 'YZX'));
    epaule = P['clavicle_' + x].clone().add(tourne(D['clavicle_' + x], ecart('clavicle_' + x, 'upperarm_' + x)));
    const pole = V(br.pole || [s, -1, -0.5]);
    if (br.poleTorse) pole.applyQuaternion(Qt);
    if (br.prise !== undefined || br.tient) {   // main fermée sur la barre, ou sur une poignée fixe (tient : centre et axe)
      const b = br.tient ? { centre: V(br.tient.d), axe: V(br.tient.axe).normalize() } : M.barre, centre = b.centre.clone().addScaledVector(b.axe, s * (br.prise || 0));
      const vise = sol ? sol.fin.clone().sub(sol.mil).normalize() : centre.clone().sub(epaule).normalize();
      k = b.axe.clone().multiplyScalar(br.supination ? -s : s);
      f = vise.addScaledVector(k, -vise.dot(k)).normalize();
      n = k.clone().cross(f).multiplyScalar(s);
      const e = (br.extension ?? 10) * D2R, f2 = f.clone().multiplyScalar(Math.cos(e)).addScaledVector(n, -Math.sin(e));
      n = n.multiplyScalar(Math.cos(e)).addScaledVector(f, Math.sin(e)); f = f2;
      poignet = centre.clone().addScaledVector(f, -PAUME.long).addScaledVector(n, -PAUME.epais);
    } else if (br.sol) {                        // main à plat au sol, ou contre un appui (normale : sens dans lequel la paume appuie)
      n = V(br.normale || [0, -1, 0]).normalize(); f = V(br.doigts || [0, 0, 1]); f.addScaledVector(n, -f.dot(n)).normalize();
      k = f.clone().cross(n).multiplyScalar(s); poignet = V(br.sol);
    } else {                                    // main libre : décalage par rapport à l'épaule
      const dv = V(br.vers || [0.08 * s, -0.5, 0.05]);
      poignet = epaule.clone().add(br.buste ? dv.applyQuaternion(Qt) : dv);   // buste : la main suit le tronc
    }
    sol = ik(epaule, poignet, r.lu, r.lw, pole);
    if (br.prise === undefined && !br.tient && !br.sol) {
      f = sol.fin.clone().sub(sol.mil).normalize();
      n = V(br.paume || [-s, 0, 0]); if (br.buste) n.applyQuaternion(Qt); n.addScaledVector(f, -n.dot(f)).normalize();
      k = f.clone().cross(n).multiplyScalar(s);
      if (br.extension) {                       // poignet cassé vers l'arrière, comme pour se rattraper au sol
        const e = br.extension * D2R, f2 = f.clone().multiplyScalar(Math.cos(e)).addScaledVector(n, -Math.sin(e));
        n = n.multiplyScalar(Math.cos(e)).addScaledVector(f, Math.sin(e)); f = f2;
      }
      (M.tenu ||= {})[c] = { centre: sol.fin.clone().addScaledVector(f, PAUME.long).addScaledVector(n, PAUME.epais), axe: k.clone() };   // place de l'haltère dans la main
    }
    leve = tourne(Qt, v3(0, -1, 0)).angleTo(sol.mil.clone().sub(epaule)) / D2R;
  }
  const u = sol.mil.clone().sub(epaule), w = sol.fin.clone().sub(sol.mil);
  P['upperarm_' + x] = epaule; P['lowerarm_' + x] = sol.mil; P['hand_' + x] = sol.fin;
  // Bras : la rotation autour de l'os se répartit sur la longueur (os de torsion).
  const plein = amener(r.u0, r.h0, u, sol.charniere), Dc = D['clavicle_' + x];
  const u0c = r.u0.clone().normalize(), rel = Dc.clone().invert().multiply(plein);
  const direct = new THREE.Quaternion().setFromUnitVectors(u0c, tourne(rel, u0c));
  const tors = direct.clone().invert().multiply(rel);
  D['upperarm_' + x] = Dc.clone().multiply(direct).multiply(new THREE.Quaternion().slerp(tors, 0.45));
  D['upperarm_demi_' + x] = Dc.clone().multiply(new THREE.Quaternion().slerp(direct, 0.5));   // épaule : à mi-chemin, sans la torsion du bras
  D['upperarm_tors_' + x] = plein;
  D['lowerarm_' + x] = amener(r.w0, r.h0, w, sol.charniere);
  const Dh = D['hand_' + x] = amener(r.f0, r.k0, f, k);
  // Torsion de l'avant-bras : part de la rotation de la main autour de l'axe de l'avant-bras.
  const relM = D['lowerarm_' + x].clone().invert().multiply(Dh), ax = r.w0.clone().normalize();
  const proj = ax.dot(v3(relM.x, relM.y, relM.z)); let a = 2 * Math.atan2(proj, relM.w);
  if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
  D['lowerarm_tors_' + x] = D['lowerarm_' + x].clone().multiply(autour(ax, a * 0.92));
  P['_torsion_' + c] = a / D2R;
  // Doigts.
  const main = typeof br.main === 'object' ? melangerMains(br.main) : MAINS[br.main || (br.prise !== undefined || br.tient ? 'barre' : br.sol ? 'sol' : 'libre')];
  for (const [doigt, angles] of Object.entries(main.doigts)) {
    let cumul = 0;
    angles.forEach((g, i) => { cumul += g; D[`${doigt}_0${i + 1}_${x}`] = Dh.clone().multiply(autour(r.pli0, cumul * D2R)); });
  }
  for (let i = 0; i < 3; i++) {
    const os = `thumb_0${i + 1}_${x}`, d0 = ecart(os, i < 2 ? `thumb_0${i + 2}_${x}` : os + '_bout').normalize();
    if (!main.pouce) { D[os] = Dh.clone(); continue; }
    const [a1, a2, a3] = main.pouce[i];
    const but = r.f0.clone().multiplyScalar(a1).addScaledVector(r.k0, a2).addScaledVector(r.n0, a3).normalize();
    D[os] = Dh.clone().multiply(new THREE.Quaternion().setFromUnitVectors(d0, but));
  }
}

function poserJambe(c, p, P, D) {
  const r = REP[c], { s, x } = r, jb = p['jambe_' + c] || {}, pd = p['pied_' + c] || {};
  const hanche = P['thigh_' + x] = P.pelvis.clone().add(tourne(D.pelvis, ecart('pelvis', 'thigh_' + x)));
  const lacet = eul(0, s * (pd.lacet || 0), 0);
  if (jb.cible || jb.pointe) {
    // pointe : avant du pied fixe (marche, sol) ; la cheville monte et descend avec l'angle du talon.
    const cible = jb.pointe ? V(jb.pointe).sub(tourne(lacet.clone().multiply(eul(pd.talon || 0, 0, 0)), ecart('foot_' + x, 'ball_' + x))) : V(jb.cible);
    const av = tourne(lacet, v3(0, 0, 1)), pole = jb.pole ? V(jb.pole) : av;
    const q = ik(hanche, cible, r.lt, r.lm, pole);
    P['calf_' + x] = q.mil; P['foot_' + x] = q.fin;
    D['thigh_' + x] = amener(r.t0, r.hj, q.mil.clone().sub(hanche), q.charniere);
    D['calf_' + x] = amener(r.m0, r.hj, q.fin.clone().sub(q.mil), q.charniere);
    D['foot_' + x] = pd.suitJambe !== undefined ? D['calf_' + x].clone().multiply(eul(pd.suitJambe, 0, 0)) : lacet.clone().multiply(eul(pd.talon || 0, 0, 0));
  } else {
    D['thigh_' + x] = D.pelvis.clone().multiply(eul(-(jb.flex || 0), s * (jb.rot || 0), s * (jb.abd || 0)));
    P['calf_' + x] = hanche.clone().add(tourne(D['thigh_' + x], r.t0));
    D['calf_' + x] = D['thigh_' + x].clone().multiply(eul(jb.genou || 0, 0, 0));
    P['foot_' + x] = P['calf_' + x].clone().add(tourne(D['calf_' + x], r.m0));
    D['foot_' + x] = D['calf_' + x].clone().multiply(eul(pd.extension || 0, s * (pd.tourne || 0), s * (pd.eversion || 0)));   // eversion : plante du pied tournée vers l'extérieur ; tourne : pointe vers l'extérieur
  }
  // Hanche : la rotation de la cuisse autour de l'os se répartit sur la longueur, et une articulation à mi-chemin arrondit la fesse et l'aine.
  const plein = D['thigh_' + x], relC = D.pelvis.clone().invert().multiply(plein), t0c = r.t0.clone().normalize();
  const direct = new THREE.Quaternion().setFromUnitVectors(t0c, tourne(relC, t0c)), tors = direct.clone().invert().multiply(relC);
  D['thigh_tors_' + x] = plein;
  D['thigh_' + x] = D.pelvis.clone().multiply(direct).multiply(new THREE.Quaternion().slerp(tors, 0.4));
  D['thigh_demi_' + x] = D.pelvis.clone().multiply(new THREE.Quaternion().slerp(direct, 0.5));
  P['ball_' + x] = P['foot_' + x].clone().add(tourne(D['foot_' + x], ecart('foot_' + x, 'ball_' + x)));
  D['ball_' + x] = pd.orteilsAuSol ? lacet : D['foot_' + x].clone().multiply(eul(pd.orteils || 0, 0, 0));
}

function poseBrute(p, materiel) {
  const P = {}, D = {}, b = p.bassin, lo = p.lombaire || {}, th = p.thorax || {}, te = p.tete || {};
  P.pelvis = V(b.pos);
  D.pelvis = new THREE.Quaternion().setFromEuler(new THREE.Euler((b.tangage || 0) * D2R, (b.lacet || 0) * D2R, (b.roulis || 0) * D2R, 'YXZ')).multiply(eul(0, b.vrille, 0));   // vrille : rotation autour de la colonne
  const ql = eul(lo.flex, lo.rot, lo.incl), qh = eul(te.flex, te.rot, te.incl), I = new THREE.Quaternion();
  D.spine_01 = D.pelvis.clone().multiply(I.clone().slerp(ql, 0.5));
  D.spine_02 = D.pelvis.clone().multiply(ql);
  D.spine_03 = D.spine_02.clone().multiply(eul(th.flex, th.rot, th.incl));
  D.neck_01 = D.spine_03.clone().multiply(I.clone().slerp(qh, 0.5));
  D.head = D.spine_03.clone().multiply(qh);
  for (const [a, e] of [['pelvis', 'spine_01'], ['spine_01', 'spine_02'], ['spine_02', 'spine_03'], ['spine_03', 'neck_01'], ['neck_01', 'head']]) {
    P[e] = P[a].clone().add(tourne(D[a], ecart(a, e)));
  }
  P.epaules = P.spine_03.clone().add(tourne(D.spine_03, v3(0, R0.upperarm_l.y - R0.spine_03.y, R0.upperarm_l.z - R0.spine_03.z)));
  const M = placerMateriel(materiel, P, D, p);
  for (const c of ['g', 'd']) { poserBras(c, p, P, D, M); poserJambe(c, p, P, D); }
  // Noms français utilisés par les points d'attention et les ancres.
  const J = { bassin: P.pelvis, lombaire: P.spine_01, nuque: P.neck_01, tete: P.head.clone().add(tourne(D.head, v3(0, 0.07, 0.05))), epaules: P.epaules };
  for (const c of ['g', 'd']) {
    const x = COTE[c].x;
    Object.assign(J, { ['epaule_' + c]: P['upperarm_' + x], ['coude_' + c]: P['lowerarm_' + x], ['main_' + c]: P['hand_' + x],
      ['hanche_' + c]: P['thigh_' + x], ['genou_' + c]: P['calf_' + x], ['cheville_' + c]: P['foot_' + x], ['pointe_' + c]: P['ball_' + x],
      ['talon_' + c]: P['foot_' + x].clone().add(tourne(D['foot_' + x], v3(0, -0.06, -0.045))) });
  }
  if (M.barre) J.barre = M.barre.centre.clone();
  J.dos = P.spine_03.clone().add(tourne(D.spine_03, v3(0, 0.10, -0.061)));   // peau du dos, sous les omoplates
  J.talons = J.talon_g.clone().add(J.talon_d).multiplyScalar(0.5);
  J.pointes = J.pointe_g.clone().add(J.pointe_d).multiplyScalar(0.5);
  J.milieu_pied = J.pointes.clone().add(J.talon_g.clone().add(J.talon_d).multiplyScalar(0.5)).multiplyScalar(0.5);
  return { P, D, J, M };
}

// Debout : hauteur du bassin pour que les deux pieds restent au sol, la jambe la plus sollicitée presque tendue (le corps monte et descend de lui-même quand le poids se déplace).
export function hauteurDebout(p, tendu = 0.994) {
  const b = p.bassin, Q = new THREE.Quaternion().setFromEuler(new THREE.Euler((b.tangage || 0) * D2R, (b.lacet || 0) * D2R, (b.roulis || 0) * D2R, 'YXZ')); let s = 0;
  for (const c of ['g', 'd']) { const r = REP[c], h = tourne(Q, ecart('pelvis', 'thigh_' + r.x)), [x, y, z] = p['jambe_' + c].cible, l = (r.lt + r.lm) * tendu; s += Math.exp(-(y + Math.sqrt(Math.max(0.01, l * l - (b.pos[0] + h.x - x) ** 2 - (b.pos[2] + h.z - z) ** 2)) - h.y) / 0.004); }
  return -0.004 * Math.log(s);
}
export const longueurBras = () => REP.g.lu + REP.g.lw;
// Levier : point à la distance l d'un centre [y, z], angle a depuis la verticale basse, positif vers l'avant. Sert aux épaules bras tendus autour d'une barre ou des mains.
const levier = ({ c, a, l }) => v3(0, c[0] - l * Math.cos(a * D2R), c[1] + l * Math.sin(a * D2R));
// Ancres : on déplace le bassin pour qu'un point (pointes des pieds, barre) reste sur sa cible.
export function calculerPose(p, materiel, ancres) {
  let R = poseBrute(p, materiel);
  for (const a of ancres || []) {
    const ax = a.axes || [1, 1, 1];
    for (let i = 0; i < 4; i++) {
      const but = a.vers === 'levier' ? levier(p.levier) : typeof a.vers === 'string' ? R.J[a.vers] : V(a.vers), e = but.clone().sub(R.J[a.point]);
      const d = [e.x * ax[0], e.y * ax[1], e.z * ax[2]];
      if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-5) break;
      p = { ...p, bassin: { ...p.bassin, pos: p.bassin.pos.map((q, j) => q + d[j]) } };
      R = poseBrute(p, materiel);
    }
  }
  return R;
}

// ---------- Temps ----------
export function fusionner(base, ajout) {
  if (!ajout || typeof ajout !== 'object' || Array.isArray(ajout)) return ajout === undefined ? base : ajout;
  const o = { ...(base || {}) };
  for (const k of Object.keys(ajout)) o[k] = fusionner(base ? base[k] : undefined, ajout[k]);
  return o;
}
// Courbe cubique monotone (sans dépassement) : le mouvement ne s'arrête pas à chaque position clé, seulement aux vraies pauses.
function courbe(vals, ts, i, t) {
  const n = vals.length - 1, pente = (j) => (vals[j + 1] - vals[j]) / (ts[j + 1] - ts[j]);
  const m = (j) => {
    const g = j > 0 ? pente(j - 1) : pente(n - 1), d = j < n ? pente(j) : pente(0);
    if (g * d <= 0) return 0;
    const hg = j > 0 ? ts[j] - ts[j - 1] : ts[n] - ts[n - 1], hd = j < n ? ts[j + 1] - ts[j] : ts[1] - ts[0];
    const w1 = 2 * hd + hg, w2 = hd + 2 * hg;
    return (w1 + w2) / (w1 / g + w2 / d);
  };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vals[i] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * vals[i + 1] + (u3 - u2) * h * m(i + 1);
}
function melanger(poses, ts, i, t) {
  const a = poses[i];
  if (typeof a === 'number') return courbe(poses, ts, i, t);
  if (Array.isArray(a)) return a.map((_, j) => melanger(poses.map((q) => q[j]), ts, i, t));
  if (a && typeof a === 'object') return Object.fromEntries(Object.keys(a).map((k) => [k, melanger(poses.map((q) => q[k]), ts, i, t)]));
  return a;
}
// Toutes les poses reçoivent les mêmes réglages (un angle absent vaut 0).
function completer(poses) {
  const objets = poses.filter((q) => q && typeof q === 'object' && !Array.isArray(q));
  if (!objets.length) { const def = poses.find((q) => q !== undefined); return poses.map((q) => (q !== undefined ? q : typeof def === 'number' ? 0 : def)); }
  const cles = new Set(objets.flatMap((q) => Object.keys(q))), sortie = poses.map(() => ({}));
  for (const k of cles) completer(poses.map((q) => (q || {})[k])).forEach((val, i) => { sortie[i][k] = val; });
  return sortie;
}
const cache = new Map();
export function poseAuTemps(ex, t) {
  if (!cache.has(ex)) cache.set(ex, { ts: ex.cles.map((k) => k.t), poses: completer(ex.cles.map((k) => fusionner(ex.base, k.pose))) });
  const { ts, poses } = cache.get(ex), duree = ts[ts.length - 1], abs = t;
  t = ((t % duree) + duree) % duree;
  let i = 0; while (i < ts.length - 2 && t >= ts[i + 1]) i++;
  const pose = melanger(poses, ts, i, t);
  // Vie du corps : respiration lente, léger balancement de la tête (choix d'animation, pas une mesure).
  const souffle = Math.sin(abs * 2 * Math.PI / 3.7) * (1 - 0.7 * (pose.effort || 0));
  pose.thorax = { ...(pose.thorax || {}), flex: ((pose.thorax || {}).flex || 0) - 0.7 * souffle };
  pose.tete = { ...(pose.tete || {}), flex: ((pose.tete || {}).flex || 0) + 0.7 * souffle, rot: ((pose.tete || {}).rot || 0) + 0.8 * Math.sin(abs * 0.9) };
  pose.souffle = souffle; pose.regard = regardAuTemps(ex, t, duree);
  return { pose, phase: ex.cles[i].phase, duree };
}
