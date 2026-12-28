// Masques du mannequin. Chaque masque épouse la tête : on mesure le rayon de la tête dans chaque direction, on le lisse, on l'écarte un peu.
// Coordonnées : az (0° devant, positif vers la gauche du pratiquant), el (hauteur). Formes et motifs dessinés ici, aucun fichier extérieur.
import * as THREE from 'three';

const C = new THREE.Vector3(0, 1.695, 0.055), NA = 72, NE = 48, R2 = Math.PI / 180;
let tables = null;
function mesurer(pos) {
  if (tables) return tables;
  let g = new Float32Array(NA * NE); const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); if (v.y < 1.52 || Math.abs(v.x) > 0.12) continue;
    v.sub(C); const r = v.length(), el = Math.asin(v.y / r), az = Math.atan2(v.x, v.z);
    if (el < -65 * R2 || Math.abs(Math.abs(v.x) - 0.075) < 0.012 && Math.abs(v.z) < 0.035 && Math.abs(v.y) < 0.045) continue;   // sans le cou ni les oreilles
    const a = Math.round((az / (2 * Math.PI) + 0.5) * NA) % NA, e = Math.min(NE - 1, Math.round((el / Math.PI + 0.5) * (NE - 1)));
    if (r < 0.16) g[e * NA + a] = Math.max(g[e * NA + a], r);
  }
  for (let k = 0; k < 40; k++) { const o = g.slice(); for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) if (!o[e * NA + a]) {   // trous comblés de proche en proche
    let s = 0, n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = o[Math.min(NE - 1, Math.max(0, e + i)) * NA + (a + j + NA) % NA]; if (q) { s += q; n++; } } if (n) g[e * NA + a] = s / n; } }
  const flou = (h, n) => { for (let k = 0; k < n; k++) { const o = h.slice(); for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) {
    let s = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) s += o[Math.min(NE - 1, Math.max(0, e + i)) * NA + (a + j + NA) % NA]; h[e * NA + a] = s / 9; } } return h; };
  const fin = flou(g.slice(), 1), lisse = flou(g.slice(), 14), couvre = lisse.slice();
  for (let k = 0; k < 14; k++) { flou(couvre, 1); for (let i = 0; i < couvre.length; i++) couvre[i] = Math.max(couvre[i], g[i]); }   // passe au-dessus du nez et du menton
  return (tables = { fin, lisse, couvre: flou(couvre, 5) });
}
const lire = (T, az, el) => {
  const x = ((az / 360 + 0.5) * NA + NA) % NA, y = Math.min(NE - 1.001, Math.max(0, (el / 180 + 0.5) * (NE - 1))), a = Math.floor(x), e = Math.floor(y), u = x - a, w = y - e, q = (i, j) => T[i * NA + (j % NA)];
  return (q(e, a) * (1 - u) + q(e, a + 1) * u) * (1 - w) + (q(e + 1, a) * (1 - u) + q(e + 1, a + 1) * u) * w;
};
const point = (az, el, r) => new THREE.Vector3(Math.sin(az * R2) * Math.cos(el * R2), Math.sin(el * R2), Math.cos(az * R2) * Math.cos(el * R2)).multiplyScalar(r).add(C);

// Surface arrondie : (u, v) dans un carré aux coins ronds -> direction ; rayon(az, el, bord) en mètres.
export function coque(contour, rayon, nu = 96, nr = 40) {
  const p = [], uv = [], id = [];
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= nu; j++) {
    const r = i / nr, a = (j / nu) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), [az, el] = contour(r * x, r * y, r);
    p.push(...point(az, el, rayon(az, el, r))); uv.push(0.5 + 0.5 * r * x, 0.5 + 0.5 * r * y);
    if (i < nr && j < nu) { const k = i * (nu + 1) + j, l = k + nu + 1; id.push(k, l, k + 1, k + 1, l, l + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
  const n = g.attributes.normal, m = new THREE.Vector3(), q = new THREE.Vector3(); for (let j = 0; j < nu; j++) m.add(q.fromBufferAttribute(n, nu + 1 + j)); m.normalize();   // centre et couture lisses
  for (let j = 0; j <= nu; j++) n.setXYZ(j, m.x, m.y, m.z);
  for (let i = 1; i <= nr; i++) { const a = i * (nu + 1), b = a + nu; q.fromBufferAttribute(n, a); m.fromBufferAttribute(n, b).add(q).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(b, m.x, m.y, m.z); }
  return g;
}
const carre = (x, y, n) => { const r = Math.hypot(x, y); if (r < 1e-9) return [0, 0]; const c = x / r, s = y / r, k = r / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n); return [c * k, s * k]; };
const mat = (o) => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, envMapIntensity: 0.7, ...o });
const maille = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.frustumCulled = false; return o; };
export function toile(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t }; }

// Yeux lumineux : deux paupières courbes par oeil, dessinées d'après le regard du moment (regards.js) ; ils clignent quand ils sont ouverts.
export function yeux(ecran, couleur, taille, ecart, haut) {
  const { c, g, t } = ecran, sourire = { h: 0.26, w: 0.74, arc: 0.42 }; let avant = '';
  return (effort, temps, r) => {
    if (!r) return;
    const cligne = r.h > 0.6 && temps % 3.1 < 0.12 ? 0.12 : 1, tr = r.tremble * Math.sin(temps * 70) * 0.03;
    const cle = [r.h, r.w, r.arc, r.pente, r.dx, r.dy, r.clin, tr].map((v) => Math.round(v * 60)).join() + cligne; if (cle === avant) return; avant = cle;
    g.shadowBlur = 0; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = g.shadowColor = couleur; g.shadowBlur = taille * (0.3 + 0.25 * r.tremble);
    for (const s of [-1, 1]) {
      const m = s > 0 ? r.clin : 0, mix = (k) => r[k] + ((sourire[k] ?? 0) - r[k]) * m, h = mix('h') * cligne * taille, w = mix('w') * taille, arc = mix('arc') * taille;
      g.save(); g.translate(c.width / 2 + s * ecart + r.dx * taille, haut + (r.dy + tr) * taille); g.rotate(-s * mix('pente')); g.beginPath();
      const N = 28, bord = (x, q) => q * 0.5 * h * (1 - Math.abs(x) ** 3.2) ** 0.45 - arc * (1 - x * x) + arc * 0.4;
      for (let i = 0; i <= N; i++) { const x = -Math.cos((i / N) * Math.PI); g.lineTo(x * w, bord(x, -1)); }
      for (let i = N; i >= 0; i--) { const x = -Math.cos((i / N) * Math.PI); g.lineTo(x * w, bord(x, 1)); }
      g.closePath(); g.fill(); g.restore();
    }
    t.needsUpdate = true;
  };
}

// Ligne de lumière : courte au repos, elle s'étire et s'épaissit avec l'effort.
function ligne({ c, g, t }, couleur) {
  let avant = -1;
  return (effort) => {
    const e = Math.round(effort * 24) / 24; if (e === avant) return; avant = e; const l = c.width * (0.10 + 0.27 * e), h = 14 + 22 * e;
    g.shadowBlur = 0; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = g.shadowColor = couleur; g.shadowBlur = 30;
    g.beginPath(); g.roundRect(c.width / 2 - l, c.height / 2 - h / 2, 2 * l, h, h / 2); g.fill(); g.fill(); t.needsUpdate = true;
  };
}

const FABRIQUES = {
  visiere(T, couleur = '#39e6ff') {
    const g = new THREE.Group();
    // Casque lisse, puis visière noire brillante avec les yeux.
    const casque = coque((x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, y); return [a / R2, 90 - r * (90 + 40 + 9 * Math.cos(a))]; }, (az, el, r) => lire(T.couvre, az, el) + 0.006 - 0.006 * r ** 14, 128, 64);
    g.add(maille(casque, mat({ color: 0xa9a7a3, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.12 })));
    const vis = (dA, dE, d) => coque((x, y) => { const [a, b] = carre(x, y, 4); return [a * (72 + dA), -4 + b * (25 + dE) - 5 * (1 - a * a) * (b < 0 ? -b : 0)]; }, (az, el, r) => lire(T.couvre, az, el) + d - 0.004 * r ** 10);
    g.add(maille(vis(3, 3, 0.0085), mat({ color: 0xd9a441, metalness: 1, roughness: 0.25 })));
    const e = toile(1024, 512), peindre = yeux(e, couleur, 118, 185, 215);
    g.add(maille(vis(0, 0, 0.011), mat({ color: 0x05070a, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0xffffff, emissiveMap: e.t, emissiveIntensity: 1.4 })));
    return { g, maj: peindre };
  },
  bandeau(T, couleur = '#ff8a2b') {
    const g = new THREE.Group();
    const b = (h, d, a0) => coque((x, y) => { const [a, c] = carre(x, y, 6); return [a * a0, 3 + c * h * (1 - 0.25 * a * a)]; }, (az, el, r) => lire(T.fin, az, el) * 0.4 + lire(T.lisse, az, el) * 0.6 + d - 0.004 * r ** 12);
    const e = toile(1024, 256), peindre = ligne(e, couleur);
    g.add(maille(b(11.5, 0.010, 100), mat({ color: 0x07090c, roughness: 0.07, clearcoat: 1, emissive: 0xffffff, emissiveMap: e.t, emissiveIntensity: 1.4 })));
    g.add(maille(b(13, 0.008, 102), mat({ color: 0xff7a1a, roughness: 0.35, metalness: 0.3 })));
    return { g, maj: peindre };
  },
  renard(T) {
    // Origami : peu de facettes, museau pointu, deux oreilles.
    const bosse = (az, el, a, e, s) => Math.exp(-(((az - a) / s) ** 2) - ((el - e) / s) ** 2);
    const R = (az, el) => lire(T.lisse, az, el) + 0.009 + 0.052 * bosse(az, el, 0, -14, 19) + 0.012 * (bosse(az, el, 42, 0, 16) + bosse(az, el, -42, 0, 16)) - 0.004 * (bosse(az, el, 24, 6, 9) + bosse(az, el, -24, 6, 9));
    const lignes = [[52, [0, 38, 70]], [30, [0, 20, 48, 84]], [13, [0, 14, 34, 58, 88]], [-1, [0, 11, 27, 52, 84]], [-14, [0, 9, 24, 48, 76]], [-28, [0, 14, 38, 62]], [-44, [0, 24]]];
    const p = [], c = [], orange = new THREE.Color(0xf26a1b), fonce = new THREE.Color(0xcf4f10), blanc = new THREE.Color(0xb9b4aa), noir = new THREE.Color(0x15171b);
    const tri = (A, B, D, col) => { for (const q of [A, B, D]) { p.push(...q); c.push(col.r, col.g, col.b); } };
    const teinte = (a, e) => (a < 10 && e > -20 && e < -8 ? noir : e < -9 || (a > 34 && e < 4) ? blanc : a < 13 && e > 0 ? blanc : e > 30 ? fonce : orange);
    for (const s of [-1, 1]) for (let i = 0; i < lignes.length - 1; i++) {
      const [e1, h] = lignes[i], [e2, b] = lignes[i + 1]; let x = 0, y = 0; const P = (a, e) => point(s * a, e, R(s * a, e));
      while (x < h.length - 1 || y < b.length - 1) {
        const avH = y >= b.length - 1 || (x < h.length - 1 && h[x + 1] / h[h.length - 1] <= b[y + 1] / b[b.length - 1]);
        const t = avH ? [[h[x], e1], [b[y], e2], [h[x + 1], e1]] : [[h[x], e1], [b[y], e2], [b[y + 1], e2]];
        tri(...t.map(([a, e]) => P(a, e)), teinte((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3)); if (avH) x++; else y++;
      }
    }
    for (const s of [-1, 1]) {   // oreilles
      const b = [[16, 50], [52, 40], [46, 66], [20, 72]].map(([a, e]) => point(s * a, e, R(s * a, e) - 0.004)), h = point(s * 33, 60, 0.188), m = b[0].clone().lerp(b[1], 0.5).lerp(h, 0.12);
      tri(b[0], b[1], h, orange); tri(b[1], b[2], h, fonce); tri(b[2], b[3], h, fonce); tri(b[3], b[0], h, orange);
      const n = new THREE.Vector3(0, 0.1, 1).multiplyScalar(0.003); tri(b[0].clone().lerp(m, 0.3).add(n), b[1].clone().lerp(m, 0.3).add(n), h.clone().lerp(m, 0.3).add(n), blanc);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const g = new THREE.Group(); g.add(maille(geo, mat({ vertexColors: true, flatShading: true, roughness: 0.5 })));
    const oeil = (s) => { const o = maille(coque((x, y) => [s * (25 + 9.5 * x), 5.5 + 3.4 * y * (1 - 0.55 * x) + 3.5 * x], (az, el, r) => R(az, el) + 0.0035 - 0.003 * r ** 4, 40, 8), mat({ color: 0x0b0d10, emissive: 0xffc64a, emissiveIntensity: 1.1, roughness: 0.2 })); g.add(o); return o; };
    const o = [oeil(1), oeil(-1)];
    return { g, maj: (effort, t) => o.forEach((q) => { q.material.emissiveIntensity = t % 3.7 < 0.13 ? 0 : 0.7 + 1.3 * effort; }) };
  },
  kintsugi(T) {
    // Porcelaine blanche, fêlures réparées à l'or (« on se casse, on se répare, on est plus beau »).
    const g = new THREE.Group(), R = (az, el, r) => lire(T.fin, az, el) * 0.72 + lire(T.lisse, az, el) * 0.28 + 0.007 - 0.004 * r ** 12;
    const con = (x, y) => { const [a, b] = carre(x, y, 2.6); return [a * (78 - 14 * Math.max(0, -b)), b < 0 ? b * 50 : b * 47]; };
    const k = toile(1024, 1024), or = toile(1024, 1024); k.g.fillStyle = '#bdbab4'; k.g.fillRect(0, 0, 1024, 1024); or.g.fillStyle = '#000'; or.g.fillRect(0, 0, 1024, 1024);
    let gr = 7; const h = () => (gr = (gr * 16807) % 2147483647) / 2147483647;
    const trait = (x, y, a, n, l) => { for (let i = 0; i < n; i++) { const x2 = x + Math.cos(a) * 34, y2 = y + Math.sin(a) * 34; for (const [q, coul, w] of [[k.g, '#c8962e', l], [or.g, '#fff', l]]) { q.strokeStyle = coul; q.lineWidth = w; q.lineCap = 'round'; q.beginPath(); q.moveTo(x, y); q.lineTo(x2, y2); q.stroke(); }
      if (h() < 0.13 && n > 5) trait(x2, y2, a + (h() < 0.5 ? 1 : -1) * (0.6 + 0.5 * h()), Math.floor(n * 0.5), l * 0.7); x = x2; y = y2; a += (h() - 0.5) * 0.9; l *= 0.97; } };
    trait(700, 40, 1.8, 13, 17); trait(735, 420, 0.75, 9, 12); trait(250, 900, -1.0, 8, 13);
    g.add(maille(coque(con, R, 128, 56), mat({ map: k.t, metalnessMap: or.t, metalness: 1, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 })));
    for (const s of [-1, 1]) g.add(maille(coque((x, y) => [s * (24 + 10 * x), 1.5 + 3.0 * y * (1 - 0.3 * x * x) + 1.6 * x], (az, el, r) => R(az, el, 0) + 0.0022 - 0.002 * r ** 6, 40, 8), mat({ color: 0x08090b, roughness: 0.15 })));
    return { g, maj() {} };
  },
};
// Visage officiel : le casque. Les autres restent visibles avec ?visage=bandeau, renard, kintsugi ou aucun.
export const VISAGE = 'visiere';
// Rend la mémoire graphique d'un groupe dont rien n'est partagé.
export const vider = (g) => g.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
export const CENTRE = C, fabriquerMasque = (nom, pos, couleur) => (FABRIQUES[nom] ? FABRIQUES[nom](mesurer(pos), couleur) : null);
