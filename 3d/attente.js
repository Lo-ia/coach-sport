// Le corps au repos : ce que fait une personne debout qui attend. Choix d'animation, pas des mesures.
// Le poids passe d'une jambe à l'autre, le bassin s'incline et les épaules compensent, le pied libre se replace en se levant, les bras suivent avec un léger retard, les yeux partent avant la tête, le souffle ne s'arrête jamais.
// maj(dt, face, o) rend une pose pour mouvement.js ; face : direction de la personne qui regarde (degrés, vers la gauche du personnage) ; o : { calme : revenir droit et y rester, chaud : essoufflé, doux : sans déplacement }.
import { DEBOUT, lisse, mel } from './gestes.js';

const R = Math.PI / 180, borne = (x, a, b) => Math.min(b, Math.max(a, x)), COTES = [['g', 1], ['d', -1]];
const onde = (t, f, g) => (Math.sin(t * f + g) + 0.6 * Math.sin(t * f * 1.73 + 2.1 * g) + 0.35 * Math.sin(t * f * 2.91 + 0.7 * g)) / 1.95;   // jamais deux fois pareil
// Ressort : rejoint sa cible sans à-coup ; z < 1 dépasse un peu avant de s'arrêter, comme un bras qui pend.
const ressort = (x = 0) => ({ x, v: 0, vers(c, dt, w, z = 1) { const n = Math.max(1, Math.ceil(dt * w / 0.25)), d = dt / n; for (let i = 0; i < n; i++) { this.v += (w * w * (c - this.x) - 2 * z * w * this.v) * d; this.x += this.v * d; } return this.x; } });
const NEUTRE = { g: { x: DEBOUT.jambe_g.cible[0], z: DEBOUT.jambe_g.cible[2], l: DEBOUT.pied_g.lacet }, d: { x: -DEBOUT.jambe_d.cible[0], z: DEBOUT.jambe_d.cible[2], l: DEBOUT.pied_d.lacet } }, SOL = DEBOUT.jambe_g.cible[1];

// Petits gestes : k va de 0 à 1 puis revient, t en secondes. Chacun ajoute sa part à la pose ; « regard » : où vont les yeux (degrés, gauche puis bas).
const tenir = (t, d, l = 0.7) => lisse(0, l, t) * (1 - lisse(d - l, d, t));
const versBras = (p, c, k, vers, pole, paume, main) => { const b = p['bras_' + c]; p['bras_' + c] = { vers: b.vers.map((x, i) => mel(x, vers[i], k)), pole: b.pole.map((x, i) => mel(x, pole[i], k)), paume: b.paume.map((x, i) => mel(x, paume[i], k)), main: k > 0 ? { repos: 1 - k, [main]: k } : 'repos' }; };
export const PETITS = {
  // Regarde sa montre.
  montre: { duree: 3.4, regard: (t) => (t > 0.35 && t < 2.7 ? [16, 34] : null), pose(p, t) { const k = tenir(t, 3.4, 0.75); versBras(p, 'g', k, [-0.10, -0.17, 0.30], [0.9, -0.6, -0.2], [0, -0.85, -0.5], 'repos'); p.bras_g.vers[2] += 0.36 * k * (1 - k); p.thorax.rot += 3 * k; p.thorax.flex += 2 * k; } },
  // Une main sur la hanche, un moment.
  hanche: { duree: 7.5, pose(p, t, s) { const c = s > 0 ? 'g' : 'd', k = tenir(t, 7.5, 0.9); versBras(p, c, k, [0.045 * s, -0.395, 0.045], [1 * s, 0.05, -0.55], [-0.75 * s, -0.55, 0.25], 'creux'); p.omoplate['haut_' + c] = (p.omoplate['haut_' + c] || 0) + 2 * k; } },
  // Fait rouler ses épaules vers l'arrière.
  epaules: { duree: 3.2, pose(p, t) { const k = tenir(t, 3.2, 0.5), a = 2 * Math.PI * t / 1.5; p.omoplate.haut += 9 * k * (0.5 - 0.5 * Math.cos(a)); p.omoplate.avant += 9 * k * Math.sin(a); p.thorax.flex -= 3 * k * (0.5 - 0.5 * Math.cos(a)); } },
  // Étire son cou, d'un côté puis de l'autre.
  cou: { duree: 4.4, regard: (t) => (t > 0.3 && t < 3.9 ? [0, 8] : null), pose(p, t, s) { const k = tenir(t, 2.2, 0.8) - tenir(t - 2.2, 2.2, 0.8); p.tete.incl += 17 * s * k; p.tete.flex += 4 * Math.abs(k); p.omoplate.haut -= 2 * Math.abs(k); } },
  // Secoue les bras pour les détendre.
  bras: { duree: 2.6, regard: (t) => (t > 0.2 && t < 1.6 ? [0, 22] : null), pose(p, t) { const k = tenir(t, 2.6, 0.5); for (const [c, s] of COTES) { const b = p['bras_' + c], a = t * 21 + (s > 0 ? 0 : 1.9); b.vers = [b.vers[0] + s * k * (0.05 + 0.016 * Math.sin(a)), b.vers[1] + k * 0.012 * Math.sin(a + 1), b.vers[2] + k * 0.02 * Math.cos(a)]; b.paume = [b.paume[0], b.paume[1], b.paume[2] + 0.5 * k * Math.sin(a)]; } p.omoplate.haut += 1.5 * k; } },
  // Monte sur la pointe des pieds et redescend.
  pointes: { duree: 2.4, pose(p, t) { const k = tenir(t, 2.4, 0.8); p.monte = k; p.thorax.flex -= 2 * k; for (const [c, s] of COTES) p['bras_' + c].vers[0] += 0.02 * s * k; } },
  // Grande inspiration, épaules ouvertes, puis tout se relâche.
  soupir: { duree: 4.2, pose(p, t) { const k = lisse(0, 1.7, t) * (1 - lisse(1.9, 3.4, t)), f = tenir(t - 1.9, 2.3, 0.9); p.thorax.flex += -4.5 * k + 2.5 * f; p.omoplate.haut += 4 * k - 1.5 * f; p.omoplate.avant -= 5 * k; p.tete.flex += -3 * k + 4 * f; p.souffleEnPlus = k; } },
};

export class Attente {
  constructor(alea = Math.random) {
    this.alea = alea; this.t = 100 * alea(); this.poids = ressort(); this.vise = 0; this.reste = 2.5 + 2 * alea(); this.pieds = { g: { ...NEUTRE.g }, d: { ...NEUTRE.d } }; this.pas = null; this.geste = null; this.avantGeste = 3.5 + 3 * alea(); this.dernier = '';
    this.phase = 0; this.rythme = 1; this.fatigue = 0; this.but = [0, 0]; this.finRegard = 1.5; this.tete = [ressort(), ressort()]; this.buste = ressort(); this.pendule = { g: [ressort(), ressort()], d: [ressort(), ressort()] };
  }
  entre(a, b) { return a + (b - a) * this.alea(); }
  // Les deux pieds à leur place de départ, le poids au milieu : un geste peut commencer (un petit geste en cours s'efface pendant la transition).
  get droit() { return !this.pas && Math.abs(this.poids.x) < 0.12 && COTES.every(([c]) => Math.hypot(this.pieds[c].x - NEUTRE[c].x, this.pieds[c].z - NEUTRE[c].z) < 0.004); }
  poser(c, vers, duree) { const p = this.pieds[c]; if (this.pas || Math.hypot(p.x - vers.x, p.z - vers.z) + Math.abs(p.l - vers.l) / 200 < 0.004) return; this.pas = { c, de: { ...p }, vers, t: 0, duree }; }
  maj(dt, face = 0, { calme = false, chaud = false, doux = false, effort = 0, bras = 1 } = {}) {
    const t = (this.t += dt);
    // Le souffle : inspirer est plus court qu'expirer, puis une petite pause. Il s'accélère après un effort et se calme tout seul.
    this.fatigue = effort > this.fatigue ? mel(this.fatigue, effort, Math.min(1, dt * 0.8)) : Math.max(0, this.fatigue - dt / 14); const vite = Math.max(chaud ? 0.85 : 0, this.fatigue);
    this.phase += dt * this.rythme * mel(1 / 4.6, 1 / 1.9, vite); if (this.phase >= 1) { this.phase %= 1; this.rythme = this.entre(0.9, 1.1); }
    const f = this.phase, air = f < 0.38 ? lisse(0, 0.38, f) : 1 - lisse(0.38, mel(0.86, 1, vite), f), ample = mel(1, 1.9, vite), souffle = (air - 0.4) * ample;
    // Le poids du corps : d'un côté, puis de l'autre, rarement au milieu.
    if (calme) { this.vise = 0; this.reste = Math.min(this.reste, 1.2); } else if (!doux && (this.reste -= dt) <= 0 && !this.pas && this.geste?.quoi !== 'pointes') { const cote = Math.abs(this.vise) < 0.3 ? (this.alea() < 0.5 ? 1 : -1) : -Math.sign(this.vise); this.vise = this.alea() < 0.16 ? 0 : cote * this.entre(0.7, 1); this.reste = this.entre(5.5, 12); this.replacer = this.alea() < 0.75; }
    const w = this.poids.vers(this.vise, dt, calme ? 7 : 2.9, 0.95);
    // Le pied libre se replace quand il ne porte plus.
    if (calme) { const c = COTES.map(([x]) => x).find((x) => Math.hypot(this.pieds[x].x - NEUTRE[x].x, this.pieds[x].z - NEUTRE[x].z) >= 0.004); if (c) this.poser(c, { ...NEUTRE[c] }, 0.26); }
    else if (this.replacer && this.vise && Math.abs(w) > 0.55 && Math.sign(w) === Math.sign(this.vise)) { this.replacer = false; const c = w > 0 ? 'd' : 'g', porte = w > 0 ? 'g' : 'd'; this.poser(c, { x: this.entre(0.135, 0.19), z: borne(this.pieds[porte].z * 0.5 + this.entre(-0.05, 0.065), -0.08, 0.08), l: this.entre(16, 36) }, this.entre(0.42, 0.55)); }
    let leve = null; if (this.pas) { const P = this.pas, k = Math.min(1, (P.t += dt) / P.duree), a = lisse(0.12, 0.92, k), p = this.pieds[P.c]; for (const q of ['x', 'z', 'l']) p[q] = mel(P.de[q], P.vers[q], a); leve = { c: P.c, y: 0.034 * Math.sin(Math.PI * k) ** 1.4, talon: 13 * Math.sin(Math.PI * Math.min(1, k * 1.5)) }; if (k >= 1) this.pas = null; }
    // Un petit geste de temps en temps, jamais deux fois le même de suite.
    if (this.geste) { this.geste.t += dt * (calme ? 2.5 : 1); if (this.geste.t >= PETITS[this.geste.quoi].duree) { this.geste = null; this.avantGeste = this.entre(4, 10); } }
    else if (!calme && !doux && (this.avantGeste -= dt) <= 0) { const l = Object.keys(PETITS).filter((x) => x !== this.dernier && !(chaud && x === 'pointes')); this.faire(l[Math.floor(this.alea() * l.length)]); }
    const G = this.geste && PETITS[this.geste.quoi];
    // Le regard : les yeux sautent sur un point, la tête suit, puis un peu les épaules.
    if ((this.finRegard -= dt) <= 0) { const h = this.alea(), devant = Math.abs(face) < 75 ? borne(face, -48, 48) : 0; this.but = doux || h < 0.52 ? [devant + this.entre(-3, 3), this.entre(-2, 3)] : h < 0.9 ? [borne(devant + this.entre(18, 42) * (this.alea() < 0.5 ? 1 : -1), -58, 58), this.entre(-8, 9)] : [this.entre(-18, 18), this.entre(16, 26)]; this.finRegard = h < 0.52 ? this.entre(2.4, 6) : this.entre(0.9, 2.6); }
    const but = G?.regard?.(this.geste.t) || (calme ? [0, 0] : this.but), rot = this.tete[0].vers(but[0], dt, 6.2, 0.92), bas = this.tete[1].vers(but[1], dt, 6.2, 0.95), tourne = this.buste.vers(but[0], dt, 2.2);
    // Assemblage. Le bassin monte du côté qui porte ; le dos et les épaules penchent dans l'autre sens pour garder l'équilibre.
    const P = this.pieds, part = 0.5 + 0.19 * w, milieu = { x: P.g.x * part - P.d.x * (1 - part), z: P.g.z * part + P.d.z * (1 - part) }, bx = 0.004 * onde(t, 0.61, 1.3), bz = 0.006 * onde(t, 0.47, 4.1), lache = Math.abs(w);
    const p = { effort: 0, souffle, bassin: { pos: [milieu.x + bx, DEBOUT.bassin.pos[1], milieu.z + bz], tangage: 1 + 1.5 * lache - 60 * bz, roulis: 4.6 * w, lacet: 4.5 * w + 0.10 * tourne + 0.8 * onde(t, 0.33, 2) },
      lombaire: { flex: -0.6 * souffle, rot: -2 * w + 0.03 * tourne, incl: -5.4 * w }, thorax: { flex: DEBOUT.thorax.flex + 2 * lache - 1.5 * souffle + 90 * bz + 1.5 * vite, rot: -4 * w + 0.09 * tourne + 1.1 * onde(t, 0.41, 5), incl: -2.6 * w - 160 * bx }, omoplate: { avant: DEBOUT.omoplate.avant + 2 * lache - 0.8 * souffle, haut: 1.9 * souffle, haut_g: -0.8 * w, haut_d: 0.8 * w }, tete: { flex: DEBOUT.tete.flex + bas * 0.8 + 0.5 * souffle - lache + 0.6 * onde(t, 0.9, 3), rot: rot * 0.76 + 0.6 * onde(t, 0.7, 1), incl: 3 * w - 0.05 * rot + 0.9 * onde(t, 0.37, 6) } };
    for (const [c, s] of COTES) {
      const q = P[c], l = leve?.c === c ? leve : null, genou = q.l * 0.9 * R; p['jambe_' + c] = { cible: [q.x * s, SOL + (l ? l.y : 0), q.z], pole: [Math.sin(genou) * s, 0, Math.cos(genou)] }; p['pied_' + c] = { lacet: q.l, talon: l ? l.talon : 0 };
      // Bras relâché : il pend sous l'épaule et finit son balancement après le corps. Du côté qui porte, il s'écarte pour passer la hanche.
      const b = { ...DEBOUT['bras_' + c], vers: DEBOUT['bras_' + c].vers.map((x) => x * bras) }, ex = milieu.x + bx + 0.03 * w, ez = -0.18 * s * Math.sin((p.bassin.lacet + p.thorax.rot + p.lombaire.rot) * R) + 0.004 * (p.thorax.flex + 3), rx = borne(this.pendule[c][0].vers(ex, dt, 5.6, 0.32) - ex, -0.05, 0.05), rz = borne(this.pendule[c][1].vers(ez, dt, 5.2, 0.32) - ez, -0.06, 0.06);
      p['bras_' + c] = { vers: [b.vers[0] + s * 0.018 * Math.max(0, w * s) + rx + s * 0.004 * souffle + 0.004 * onde(t, 0.53, 2 + s), b.vers[1], b.vers[2] + rz + (s > 0 ? 0.012 : 0) + 0.007 * onde(t, 0.39, 7 + 2 * s)], pole: [...b.pole], paume: [b.paume[0], b.paume[1], b.paume[2] + 0.12 * onde(t, 0.29, 9 + s)], main: 'repos' };
    }
    G?.pose(p, this.geste.t, this.geste.cote); p.air = borne(air + (p.souffleEnPlus || 0) * 0.6, 0, 1.5);
    if (p.monte) for (const [c] of COTES) { p['jambe_' + c].cible[1] += 0.055 * p.monte; p['jambe_' + c].cible[2] += 0.012 * p.monte; p['pied_' + c].talon += 24 * p.monte; }
    p.yeux = [borne((but[0] - rot) / 60, -0.24, 0.24), borne((but[1] - bas) / 55 + bas / 260, -0.2, 0.25)]; return p;
  }
  faire(quoi) { this.geste = { quoi, t: 0, cote: Math.abs(this.vise) > 0.3 ? -Math.sign(this.vise) : this.alea() < 0.5 ? 1 : -1 }; this.dernier = quoi; if (quoi === 'pointes') this.vise = 0; }
}

// Suite du mouvement : bras, buste et tête arrivent un peu après le bassin et finissent en souplesse. « net », de 0 à 1 : part du mouvement passée telle quelle (mains au sol, corps en l'air).
export class Souplesse {
  constructor() { this.l = {}; }
  passer(p, dt, net = 0) {
    net = 1 - (1 - net) ** (dt * 60);   // même effet quel que soit le nombre d'images par seconde
    const f = (cle, x, w, z) => { const r = (this.l[cle] ||= ressort(x)); if (!dt) return r.x; r.vers(x, dt, w, z); r.x += (x - r.x) * net; r.v *= 1 - net; return r.x; }, q = { ...p };
    for (const [nom, w, z] of [['thorax', 21, 0.75], ['tete', 15, 0.78]]) { q[nom] = { ...p[nom] }; for (const k of ['flex', 'rot', 'incl']) q[nom][k] = f(nom + k, p[nom]?.[k] || 0, w, z); }
    for (const [c] of COTES) { const b = p['bras_' + c]; if (!b?.vers || !b.pole || !b.paume) { for (const n of ['vers', 'pole', 'paume']) for (let i = 0; i < 3; i++) delete this.l[n + c + i]; continue; } q['bras_' + c] = { ...b }; for (const n of ['vers', 'pole', 'paume']) q['bras_' + c][n] = b[n].map((x, i) => f(n + c + i, x, n === 'vers' ? 17 : 14, n === 'vers' ? 0.62 : 0.9)); }
    return q;
  }
}
