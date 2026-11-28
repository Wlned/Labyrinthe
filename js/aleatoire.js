"use strict";
// ----------------------------------------------------------------------
// COULEURS : mélanges et palettes pour la lumière dégradée
// ----------------------------------------------------------------------
function melangerCouleurs(c1, c2, t) {
  return [0, 1, 2].map(i => Math.round(c1[i] + (c2[i] - c1[i]) * t));
}
function assombrir(couleur, facteur) {
  return [Math.round(couleur[0] * facteur), Math.round(couleur[1] * facteur),
          Math.round(couleur[2] * facteur)];
}

const NB_PALIERS = 16;
function fabriquerPalette(ombre, lumiere) {
  const palette = [];
  for (let i = 0; i <= NB_PALIERS; i++) palette.push(melangerCouleurs(ombre, lumiere, i / NB_PALIERS));
  return palette;
}
const PALETTE_MUR_SANS = fabriquerPalette(NOIR, MUR_VISIBLE);
const PALETTE_SOL_SANS = fabriquerPalette(NOIR, SOL_VISIBLE);
const PALETTE_MUR_AVEC = fabriquerPalette(MUR_MEMOIRE, MUR_VISIBLE);
const PALETTE_SOL_AVEC = fabriquerPalette(SOL_MEMOIRE, SOL_VISIBLE);
const PALETTE_MUR = MEMOIRE_DU_LABYRINTHE ? PALETTE_MUR_AVEC : PALETTE_MUR_SANS;
const PALETTE_SOL = MEMOIRE_DU_LABYRINTHE ? PALETTE_SOL_AVEC : PALETTE_SOL_SANS;

function css(couleur) { return "rgb(" + couleur[0] + "," + couleur[1] + "," + couleur[2] + ")"; }

// ----------------------------------------------------------------------
// GÉNÉRATEUR DE HASARD : portage exact du Mersenne Twister de Python
// (random.Random(graine)) — c'est ce qui rend les numéros compatibles.
// ----------------------------------------------------------------------
class Aleatoire {
  constructor(graine) {
    this.mt = new Array(624);
    this.index = 625;
    this.initGenrand(19650218);   // la constante utilisée par Python (pas 19650210)
    const cle = graine === 0 ? [0] : [graine >>> 0];   // graines < 2^32 : un seul mot
    this.initParTableau(cle);
  }
  initGenrand(s) {
    this.mt[0] = s >>> 0;
    for (let i = 1; i < 624; i++) {
      this.mt[i] = (Math.imul(1812433253, this.mt[i - 1] ^ (this.mt[i - 1] >>> 30)) + i) >>> 0;
    }
    this.index = 624;
  }
  initParTableau(cle) {
    let i = 1, j = 0;
    let k = Math.max(624, cle.length);
    for (; k; k--) {
      this.mt[i] = ((this.mt[i] ^ Math.imul(this.mt[i - 1] ^ (this.mt[i - 1] >>> 30), 1664525)) + cle[j] + j) >>> 0;
      i++; j++;
      if (i >= 624) { this.mt[0] = this.mt[623]; i = 1; }
      if (j >= cle.length) j = 0;
    }
    for (k = 623; k; k--) {
      this.mt[i] = ((this.mt[i] ^ Math.imul(this.mt[i - 1] ^ (this.mt[i - 1] >>> 30), 1566083941)) - i) >>> 0;
      i++;
      if (i >= 624) { this.mt[0] = this.mt[623]; i = 1; }
    }
    this.mt[0] = 0x80000000;
  }
  genrandInt32() {
    if (this.index >= 624) {
      for (let i = 0; i < 624; i++) {
        const y = ((this.mt[i] & 0x80000000) | (this.mt[(i + 1) % 624] & 0x7fffffff)) >>> 0;
        const suivant = this.mt[(i + 397) % 624];
        this.mt[i] = (suivant ^ (y >>> 1) ^ ((y & 1) ? 0x9908b0df : 0)) >>> 0;
      }
      this.index = 0;
    }
    let y = this.mt[this.index++];
    y = (y ^ (y >>> 11)) >>> 0;
    y = (y ^ (((y << 7) >>> 0) & 0x9d2c5680)) >>> 0;
    y = (y ^ (((y << 15) >>> 0) & 0xefc60000)) >>> 0;
    y = (y ^ (y >>> 18)) >>> 0;
    return y;
  }
  random() {
    const a = this.genrandInt32() >>> 5;
    const b = this.genrandInt32() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }
}

