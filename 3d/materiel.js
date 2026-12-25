// Matériel de la salle : barre, disques, haltères, banc plat ou incliné, barre fixe, barres parallèles, poulie haute.
import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- Matériel (barre, banc, barre fixe) ----------
const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.85, roughness: 0.35, envMapIntensity: 0.7 }),
  disque: new THREE.MeshStandardMaterial({ color: 0x3d4654, roughness: 0.55, transparent: true, opacity: 0.5, depthWrite: false }),
  banc: new THREE.MeshStandardMaterial({ color: 0x5a3b2e, roughness: 0.7 }),
  haltere: new THREE.MeshStandardMaterial({ color: 0x3d4654, roughness: 0.55, metalness: 0.2 }),
  tapis: new THREE.MeshStandardMaterial({ color: 0x35506b, roughness: 0.95 }),
  mur: new THREE.MeshStandardMaterial({ color: 0x6b7687, roughness: 0.9, transparent: true, opacity: 0.45, depthWrite: false }),
  bois: new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.7 }),
  elastique: new THREE.MeshStandardMaterial({ color: 0xe0603f, roughness: 0.6 }),
  ballon: new THREE.MeshStandardMaterial({ color: 0x3f8fd0, roughness: 0.5 }),
  serviette: new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 1 }),
  pied_banc: new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.5, roughness: 0.4 }),
};


export class Materiel {
  constructor(scene, liste) {
    this.g = new THREE.Group();
    scene.add(this.g);
    this.barre = null;
    for (const m of liste || []) {
      if (m.type === 'barre' || m.type === 'barre_fixe' || m.type === 'poulie' || (m.type === 'cable' && m.tige)) {
        const grp = new THREE.Group();
        const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, m.type === 'barre' ? m.nu || 2.0 : m.demi ? 2 * m.demi + 0.1 : m.type === 'poulie' ? 1.05 : m.tige || 1.3, 16), m.nu ? MAT.bois : MAT.metal);
        tige.rotation.z = Math.PI / 2; tige.castShadow = true; grp.add(tige);
        if (m.type === 'barre' && !m.nu) {   // nu : simple bâton de cette longueur
          for (const x of [-0.8, 0.8]) {
            const d = new THREE.Mesh(new THREE.CylinderGeometry(m.disque || 0.225, m.disque || 0.225, 0.05, 32), MAT.disque);
            d.rotation.z = Math.PI / 2; d.position.x = x; d.castShadow = true; grp.add(d);
          }
        }
        this.g.add(grp);
        this.barre = grp;
        if (m.type === 'poulie') this.poulie(m);
        if (m.type === 'cable') this.colonne(m);
        if (m.type === 'barre_fixe') {
          for (const x of [-(m.demi || 0.65), m.demi || 0.65]) {
            const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, m.hauteur, 12), MAT.pied_banc);
            pied.position.set(x, m.hauteur / 2, m.z || 0); pied.castShadow = true; this.g.add(pied);
          }
        }
      } else if (m.type === 'cable') { this.colonne(m);
      } else if (m.type === 'roulette') {   // roue abdominale : la roue touche le sol, une poignée de chaque côté
        const grp = new THREE.Group(), cyl = (r, l, mat, x = 0) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 32), mat); o.rotation.z = Math.PI / 2; o.position.x = x; o.castShadow = true; grp.add(o); };
        cyl(0.014, 0.40, MAT.metal); cyl(m.rayon, 0.035, MAT.haltere, -0.022); cyl(m.rayon, 0.035, MAT.haltere, 0.022); cyl(0.045, 0.085, MAT.metal);
        this.g.add(grp); this.barre = grp;
      } else if (m.type === 'coussins_genoux') {   // machine à adducteurs : un coussin contre l'intérieur de chaque genou, repose-pied, bras qui s'ouvrent
        this.coussins = {};
        for (const c of ['g', 'd']) {
          const f = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; this.g.add(o); return o; };
          this.coussins[c] = { pad: f(new THREE.BoxGeometry(0.05, 0.16, 0.20), MAT.banc), bras: f(new THREE.CylinderGeometry(0.018, 0.018, 1, 12), MAT.pied_banc), pied: f(new THREE.BoxGeometry(0.11, 0.02, 0.27), MAT.pied_banc), axe: f(new THREE.CylinderGeometry(0.018, 0.018, 1, 12), MAT.pied_banc), d: m.recul || 0.095 };
        }
      } else if (m.type === 'rouleau') {   // boudin de machine : contre l'arrière des chevilles (suit la jambe) ou fixe
        const r = new THREE.Mesh(new THREE.CylinderGeometry(m.rayon || 0.05, m.rayon || 0.05, m.long || 0.42, 24), MAT.banc); r.rotation.z = Math.PI / 2; r.castShadow = true; this.g.add(r);
        if (m.fixe) {
          r.position.set(...m.fixe);
          for (const x of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, m.fixe[1], 12), MAT.pied_banc); q.position.set(m.fixe[0] + x * ((m.long || 0.42) / 2 + 0.01), m.fixe[1] / 2, m.fixe[2]); q.castShadow = true; this.g.add(q); }
        } else {
          const bras = [-1, 1].map(() => { const q = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.045), MAT.pied_banc); q.castShadow = true; this.g.add(q); return q; });
          this.rouleau = { r, bras, d: m.recul || 0.095, demi: (m.long || 0.42) / 2 + 0.02 };
        }
      } else if (m.type === 'boite') {   // pièce simple, inclinée ou non : coussin, plaque, rail
        const o = new THREE.Mesh(new THREE.BoxGeometry(...m.taille), MAT[m.mat || 'pied_banc']); o.position.set(...m.centre); o.rotation.x = (m.angle || 0) * Math.PI / 180; o.castShadow = o.receiveShadow = true; this.g.add(o);
      } else if (m.type === 'tube') {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(m.rayon, m.rayon, m.long, 24), MAT[m.mat || 'pied_banc']); if (m.axe === 'x') o.rotation.z = Math.PI / 2; if (m.axe === 'z') o.rotation.x = Math.PI / 2; o.position.set(...m.centre); o.castShadow = true; this.g.add(o);
      } else if (m.type === 'platine') {   // plateau de presse : reste sous les pieds
        this.platine = new THREE.Mesh(new THREE.BoxGeometry(...m.taille), MAT.pied_banc); this.platine.castShadow = true; this.demiPlatine = m.taille[1] / 2; this.g.add(this.platine);
      } else if (m.type === 'boudin') {   // boudin mobile (genoux ou poitrine), tenu par deux bras autour d'un axe fixe : pivot [y, z]
        const f = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; this.g.add(o); return o; }, demi = m.long / 2 + 0.02, r = f(new THREE.CylinderGeometry(m.rayon, m.rayon, m.long, 24), MAT.banc); r.rotation.z = Math.PI / 2;
        this.boudin = { r, bras: [-1, 1].map(() => f(new THREE.BoxGeometry(0.03, 1, 0.04), MAT.pied_banc)), demi, suit: m.suit, d: m.d, pivot: m.pivot };
      } else if (m.type === 'haltere_mains') {   // un seul haltère, vertical, tenu à deux mains contre la poitrine
        const grp = new THREE.Group(); grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 12), MAT.metal));
        for (const y of [-0.12, 0.12]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(m.rayon || 0.07, m.rayon || 0.07, 0.08, 6), MAT.haltere); t.position.y = y; t.castShadow = true; grp.add(t); }
        this.g.add(grp); (this.halteres ||= {}).m = grp;
      } else if (m.type === 'ballon') {   // ballon souple entre deux points du corps
        const o = new THREE.Mesh(new THREE.SphereGeometry(m.rayon, 32, 24), MAT.ballon); o.castShadow = true; this.g.add(o); (this.ballons ||= []).push({ o, entre: m.entre, d: v3(...(m.d || [0, 0, 0])) });
      } else if (m.type === 'elastique') {   // élastique ou sangle tendu entre deux points : [x, y, z] fixe, main 'g' ou 'd', ou point du corps
        const o = new THREE.Mesh(new THREE.CylinderGeometry(m.rayon || 0.007, m.rayon || 0.007, 1, 10), MAT[m.mat || 'elastique']); o.castShadow = true; this.g.add(o); (this.elastiques ||= []).push({ o, de: m.de, vers: m.vers });
      } else if (m.type === 'boucle') {   // élastique en boucle autour des deux jambes (genoux, chevilles ou pieds)
        const n = 28, l = Array.from({ length: n }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), MAT.elastique); o.castShadow = true; this.g.add(o); return o; }); (this.boucles ||= []).push({ l, autour: m.autour, large: m.large || 0.05 });
      } else if (m.type === 'tapis') {
        const o = new THREE.Mesh(new THREE.BoxGeometry(...m.taille), MAT.tapis); o.position.set(...m.centre); o.receiveShadow = true; this.g.add(o);
      } else if (m.type === 'mur') {
        const o = new THREE.Mesh(new THREE.BoxGeometry(m.largeur || 1.6, m.hauteur, 0.06), MAT.mur); o.position.set(0, m.hauteur / 2, m.z - 0.03); o.receiveShadow = true; this.g.add(o);
      } else if (m.type === 'halteres') {
        this.halteres ||= {};
        for (const c of m.cotes || ['g', 'd']) {
          const grp = new THREE.Group(), poignee = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), MAT.metal);
          poignee.rotation.z = Math.PI / 2; grp.add(poignee);
          for (const x of [-0.105, 0.105]) {
            const t = new THREE.Mesh(new THREE.CylinderGeometry(m.rayon || 0.062, m.rayon || 0.062, 0.075, 6), MAT.haltere);
            t.rotation.z = Math.PI / 2; t.position.x = x; t.castShadow = true; grp.add(t);
          }
          this.g.add(grp); this.halteres[c] = grp;
        }
      } else if (m.type === 'banc_incline') {   // charniere : [y, z] du pli entre assise et dossier (dessus du coussin) ; angle du dossier avec l'horizontale
        const [y, z] = m.charniere, a = m.angle * Math.PI / 180;
        const plan = (l, lon, ang, mat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, 0.06, lon), mat); o.position.set(0, y + Math.sin(ang) * lon / 2 - 0.03 * Math.cos(ang), z - Math.cos(ang) * lon / 2 - 0.03 * Math.sin(ang)); o.rotation.x = ang; o.castShadow = o.receiveShadow = true; this.g.add(o); };
        plan(0.29, m.dossier, a, MAT.banc);
        const as = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.06, m.assise), MAT.banc); as.position.set(0, y - 0.03, z + m.assise / 2); as.castShadow = as.receiveShadow = true; this.g.add(as);
        const pied = (py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.06, py, 0.06), MAT.pied_banc); o.position.set(0, py / 2, pz); o.castShadow = true; this.g.add(o); };
        pied(y - 0.06, z + m.assise * 0.7); pied(y + Math.sin(a) * m.dossier * 0.55 - 0.07, z - Math.cos(a) * m.dossier * 0.55);
        const socle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, m.dossier * Math.cos(a) * 0.55 + m.assise * 0.7), MAT.pied_banc); socle.position.set(0, 0.025, z + (m.assise * 0.7 - Math.cos(a) * m.dossier * 0.55) / 2); this.g.add(socle);
      } else if (m.type === 'paralleles') {
        for (const x of [-m.x, m.x]) {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, m.long, 16), MAT.metal); b.rotation.x = Math.PI / 2; b.position.set(x, m.hauteur, m.z || 0); b.castShadow = true; this.g.add(b);
          for (const dz of [-m.long / 2 + 0.05, m.long / 2 - 0.05]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, m.hauteur, 12), MAT.pied_banc); q.position.set(x, m.hauteur / 2, (m.z || 0) + dz); q.castShadow = true; this.g.add(q); }
        }
      } else if (m.type === 'banc') {
        const [lx, ly, lz] = m.taille, [cx, cy, cz] = m.centre;
        const dessus = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.07, lz), MAT.banc);
        dessus.position.set(cx, cy + ly / 2 - 0.035, cz); dessus.castShadow = dessus.receiveShadow = true; this.g.add(dessus);
        for (const dz of [-lz / 2 + 0.08, lz / 2 - 0.08]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(lx * 0.7, ly - 0.07, 0.05), MAT.pied_banc);
          p.position.set(cx, (ly - 0.07) / 2, cz + dz); p.castShadow = true; this.g.add(p);
        }
      }
    }
  }
  // Colonne à câble : poulie réglable (poulie : [x, y, z]), pile de poids, câble vers la barre ou une main (vers : 'barre', 'g' ou 'd').
  colonne(m) {
    const [px, py, pz] = m.poulie, [cx, cz] = m.colonne, h = m.hauteur || 2.1;
    const ajoute = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; this.g.add(o); return o; };
    const boite = (l, ht, p, x, y, z, mat) => ajoute(new THREE.BoxGeometry(l, ht, p), mat, x, y, z);
    const lat = Math.abs(cx - px) > Math.abs(cz - pz), d = (e) => lat ? [cx, cz + e] : [cx + e, cz];   // les deux montants encadrent la pile, face au pratiquant
    for (const e of [-0.17, 0.17]) { const [x, z] = d(e); ajoute(new THREE.CylinderGeometry(0.018, 0.018, h, 16), MAT.pied_banc, x, h / 2, z); }
    boite(lat ? 0.05 : 0.40, 0.05, lat ? 0.40 : 0.05, cx, h, cz, MAT.pied_banc); boite(lat ? 0.30 : 0.44, 0.05, lat ? 0.44 : 0.30, cx, 0.025, cz, MAT.pied_banc);
    boite(Math.abs(cx - px) + 0.05, 0.05, Math.abs(cz - pz) + 0.05, (cx + px) / 2, Math.min(h, py + 0.07), (cz + pz) / 2, MAT.pied_banc);
    const roue = ajoute(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24), MAT.metal, px, py, pz); if (lat) roue.rotation.x = Math.PI / 2; else roue.rotation.z = Math.PI / 2;
    const l = lat ? 0.10 : 0.28, p = lat ? 0.28 : 0.10, pile = new THREE.Group(); this.g.add(pile);
    for (let i = 0; i < 4; i++) boite(l, 0.045, p, cx, 0.09 + i * 0.05, cz, MAT.pied_banc);
    for (let i = 0; i < 5; i++) pile.add(boite(l, 0.045, p, cx, 0.29 + i * 0.05, cz, MAT.metal));
    const fil = () => ajoute(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 8), MAT.metal, cx, 1, cz);
    (this.cables ||= []).push({ depart: v3(px, py, pz), vers: m.vers || 'barre', cable: fil(), tirant: fil(), pile, repos: m.repos, sommet: h });
    if (m.corde) this.cables.push({ depart: v3(px, py, pz), vers: m.corde, cable: fil() });   // second brin de la corde, sans pile
  }
  // Poulie haute : siège, boudins qui calent les cuisses, poteau, bras, roue, câble et pile de poids (dimensions choisies pour le corps, sans source).
  poulie(m) {
    const [bx, by, bz] = m.boudin, zp = m.colonne, h = m.hauteur;
    const boite = (l, ht, p, x, y, z, mat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, ht, p), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; };
    const tube = (r, l, x, y, z, axe, mat) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 24), mat); if (axe === 'x') o.rotation.z = Math.PI / 2; if (axe === 'z') o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; this.g.add(o); return o; };
    const [sx, sy, sz] = m.siege;
    boite(sx, 0.07, sz, 0, sy - 0.035, m.siegeZ, MAT.banc); boite(0.06, sy - 0.07, 0.06, 0, (sy - 0.07) / 2, m.siegeZ, MAT.pied_banc);
    boite(0.07, 0.05, zp - m.siegeZ + 0.35, 0, 0.025, (zp + m.siegeZ) / 2, MAT.pied_banc); boite(0.6, 0.05, 0.07, 0, 0.025, zp + 0.1, MAT.pied_banc);
    for (const s of [-1, 1]) tube(0.055, 0.2, s * bx, by, bz, 'x', MAT.banc);
    tube(0.014, 2 * bx, 0, by, bz, 'x', MAT.metal); boite(0.045, by, 0.045, 0, by / 2, bz + 0.07, MAT.pied_banc);
    for (const s of [-1, 1]) tube(0.018, h, s * 0.17, h / 2, zp, 'y', MAT.pied_banc);
    boite(0.40, 0.05, 0.06, 0, h, zp, MAT.pied_banc); boite(0.05, 0.05, zp - m.z + 0.05, 0, h, (zp + m.z) / 2, MAT.pied_banc);
    tube(0.055, 0.03, 0, h - 0.07, m.z + 0.055, 'x', MAT.metal);
    this.cable = tube(0.0045, 1, 0, 1, m.z, 'y', MAT.metal); this.haut = v3(0, h - 0.07, m.z);
    for (let i = 0; i < 5; i++) boite(0.28, 0.045, 0.10, 0, 0.09 + i * 0.05, zp, MAT.pied_banc);
    this.pile = new THREE.Group(); this.g.add(this.pile);
    for (let i = 0; i < 5; i++) { const o = boite(0.28, 0.045, 0.10, 0, 0.34 + i * 0.05, zp, MAT.metal); this.pile.add(o); }
    this.tirant = tube(0.0045, 1, 0, 1, zp, 'y', MAT.metal); this.repos = m.repos; this.sommet = h;
  }
  maj({ M, J, D, P }) {
    if (this.platine) { this.platine.quaternion.copy(D.foot_l); this.platine.position.copy(J.cheville_g).add(J.cheville_d).multiplyScalar(0.5).add(v3(0, -0.076 - this.demiPlatine, 0.05).applyQuaternion(D.foot_l)); }
    if (this.boudin) {
      const B = this.boudin, p = B.suit === 'genoux' ? J.genou_g.clone().add(J.genou_d).multiplyScalar(0.5).add(v3(...B.d)) : P.spine_03.clone().add(v3(...B.d).applyQuaternion(D.spine_03)); p.x = 0; B.r.position.copy(p);
      const g = v3(0, ...B.pivot), d = p.clone().sub(g); B.bras.forEach((q, i) => { q.position.copy(g).addScaledVector(d, 0.5); q.position.x = (i ? 1 : -1) * B.demi; q.scale.y = d.length(); q.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()); });
    }
    if (this.halteres?.m && M.tenu?.g && M.tenu?.d) this.halteres.m.position.copy(M.tenu.g.centre).add(M.tenu.d.centre).multiplyScalar(0.5);
    const point = (q) => Array.isArray(q) ? v3(...q) : (M.tenu?.[q]?.centre || J[q]).clone();
    const tendre = (o, a, b) => { const d = b.clone().sub(a), L = d.length(); o.position.copy(a).addScaledVector(d, 0.5); o.scale.y = L; o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
    for (const b of this.ballons || []) b.o.position.copy(point(b.entre[0])).add(point(b.entre[1])).multiplyScalar(0.5).add(b.d);
    for (const e of this.elastiques || []) tendre(e.o, point(e.de), point(e.vers));
    for (const b of this.boucles || []) {   // tour des deux jambes : deux demi-cercles reliés, dans le plan perpendiculaire aux segments
      const pied = b.autour === 'pieds', suit = (c) => { const g = J['genou_' + c], ch = J['cheville_' + c], os = c === 'g' ? 'l' : 'r', q = pied ? D['foot_' + os] : D[(b.autour === 'genoux' ? 'thigh_' : 'calf_') + os];
        const axe = pied ? v3(0, 0, 1).applyQuaternion(q) : b.autour === 'genoux' ? J['hanche_' + c].clone().sub(g).normalize() : g.clone().sub(ch).normalize();
        return { axe, p: pied ? J['pointe_' + c].clone().add(v3(0, 0.022, -0.035).applyQuaternion(q)) : (b.autour === 'genoux' ? g : ch).clone().addScaledVector(axe, b.autour === 'genoux' ? 0.10 : 0.075) }; };
      const G = suit('g'), R = suit('d'), axe = G.axe.clone().add(R.axe).normalize(), u = G.p.clone().sub(R.p); u.addScaledVector(axe, -u.dot(axe)).normalize(); const w = u.clone().cross(axe).normalize();
      const [ru, rw] = pied ? [0.058, 0.040] : b.autour === 'genoux' ? [0.082, 0.088] : [0.056, 0.060], n = b.l.length, tour = (i) => { const k = i % n, dem = n / 2, g = k < dem, t = -Math.PI / 2 + (g ? k : k - dem) / (dem - 1) * Math.PI, sg = g ? 1 : -1; return (g ? G : R).p.clone().addScaledVector(u, sg * ru * Math.cos(t)).addScaledVector(w, sg * rw * Math.sin(t)); };
      b.l.forEach((o, i) => { const p = tour(i), q = tour(i + 1); tendre(o, p, q); o.scale.x = 0.010; o.scale.z = b.large; const y = q.sub(p).normalize(), z = axe.clone().addScaledVector(y, -axe.dot(y)).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); });
    }
    for (const [c, k] of Object.entries(this.coussins || {})) {
      const s = c === 'g' ? 1 : -1, g = J['genou_' + c], h = J['hanche_' + c], ch = J['cheville_' + c], a = Math.atan2(g.x - h.x, g.z - h.z);
      const dans = v3(-s * Math.cos(a), 0, s * Math.sin(a)), relie = (o, p, q) => { const d = q.clone().sub(p); o.position.copy(p).addScaledVector(d, 0.5); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); };
      k.pad.position.copy(g).addScaledVector(dans, k.d).add(v3(0, 0.01, 0)); k.pad.position.x -= Math.sin(a) * 0.05; k.pad.position.z -= Math.cos(a) * 0.05; k.pad.rotation.y = a;
      k.pied.position.set(ch.x + Math.sin(a) * 0.06, ch.y - 0.088, ch.z + Math.cos(a) * 0.06); k.pied.rotation.y = a;
      const bas = k.pied.position.clone().addScaledVector(dans, 0.055); relie(k.bras, k.pad.position, bas); relie(k.axe, bas, v3(s * 0.10, bas.y, h.z + 0.18));
    }
    if (this.rouleau) {   // le bras de la machine tourne autour des genoux
      const g = J.genou_g.clone().add(J.genou_d).multiplyScalar(0.5), c = J.cheville_g.clone().add(J.cheville_d).multiplyScalar(0.5), u = c.clone().sub(g).normalize();
      const R = this.rouleau, p = c.clone().addScaledVector(u, -0.05).add(v3(0, -u.z, u.y).multiplyScalar(R.d)); R.r.position.copy(p);
      R.bras.forEach((q, i) => { const s = i ? 1 : -1, d = p.clone().sub(g); q.position.copy(g).addScaledVector(d, 0.5); q.position.x = s * R.demi; q.scale.y = d.length(); q.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(0, d.y, d.z).normalize()); });
    }
    for (const c of this.cables || []) {
      const b = c.vers === 'barre' ? M.barre?.centre : M.tenu?.[c.vers]?.centre; if (!b) continue;
      const d = c.depart.clone().sub(b), L = d.length(), leve = Math.max(0, L - c.repos), y = 0.52 + leve;
      c.cable.position.copy(b).addScaledVector(d, 0.5); c.cable.scale.y = L; c.cable.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
      if (!c.pile) continue;
      c.pile.position.y = leve; c.tirant.position.y = (y + c.sommet) / 2; c.tirant.scale.y = c.sommet - y;
    }
    for (const [c, h] of Object.entries(this.halteres || {})) if (M.tenu?.[c]) { h.position.copy(M.tenu[c].centre); h.quaternion.setFromUnitVectors(v3(1, 0, 0), M.tenu[c].axe.clone().normalize()); }
    if (this.barre && M.barre) {
      this.barre.position.copy(M.barre.centre);
      this.barre.quaternion.setFromUnitVectors(v3(1, 0, 0), M.barre.axe.clone().normalize());
      if (this.cable) {
        const b = M.barre.centre, d = this.haut.clone().sub(b);
        this.cable.position.copy(b).addScaledVector(d, 0.5); this.cable.scale.y = d.length(); this.cable.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize());
        const leve = Math.max(0, this.repos - b.y + 0.02), y = 0.56 + leve; this.pile.position.y = leve;
        this.tirant.position.y = (y + this.sommet) / 2; this.tirant.scale.y = this.sommet - y;
      }
    }
  }
}
