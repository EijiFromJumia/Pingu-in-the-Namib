/* monde.js — lecture du terrain, scan du DOM vers la grille, règles de validité.
 * Principe : le DOM est la source de vérité de la structure du niveau.
 * On ne lit la mise en page (getBoundingClientRect) qu'UNE fois par action
 * structurelle, jamais à chaque image, puis on raisonne sur une grille de tuiles. */
(() => {
  'use strict';
  const PG = (window.PG = window.PG || {});

  // Les « pièces » : les éléments feuilles qui occupent des tuiles.
  PG.SEL_PIECES =
    '.caisse, .rocher, .mot, summary, .toile, .pont, .planche, .console, .capteur, .decoller';
  // Les « conteneurs » : là où l'on peut insérer une pièce.
  PG.SEL_CONTENEURS = 'ul, p.texte, table, .zone.flux, .contenu';

  PG.DIRS = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };

  PG.estSolide = (el) => !el.matches('.pont, .planche'); // ponts et planches = sol praticable
  PG.estMobile = (el) =>
    el.matches('.caisse, .mot, .planche') && !el.classList.contains('ancre');

  /** Lit le <pre class="terrain"> du niveau : # roche, . sable, = dune, ~ crevasse, P départ. */
  PG.lireTerrain = function (niveau) {
    const pre = niveau.querySelector('pre.terrain');
    const lignes = pre.textContent
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = lignes.length;
    const cols = Math.max(...lignes.map((l) => l.length));
    let depart = { x: 1, y: 1 };
    const terrain = lignes.map((l, y) =>
      [...l.padEnd(cols, '#')].map((c, x) => {
        if (c === 'P') {
          depart = { x, y };
          return '.';
        }
        return c;
      })
    );
    return { terrain, rows, cols, depart };
  };

  /** Vrai si l'élément est dans le contenu d'un <details> fermé (donc non rendu). */
  function cache(el) {
    const c = el.closest('.contenu');
    return !!(c && c.parentElement.tagName === 'DETAILS' && !c.parentElement.open);
  }
  PG.estCache = cache;

  function tuiles(r, o, T, el) {
    const fx = (r.left - o.left) / T;
    const fy = (r.top - o.top) / T;
    const x = Math.round(fx);
    const y = Math.round(fy);
    const w = Math.max(1, Math.round(r.width / T));
    const h = Math.max(1, Math.round(r.height / T));
    if (el && (Math.abs(fx - x) > 0.15 || Math.abs(fy - y) > 0.15)) {
      console.warn('[Pingu] pièce hors grille (erreur de niveau ?)', el, fx, fy);
    }
    return { x, y, w, h };
  }
  PG.tuiles = tuiles;

  /* Une transformation en cours (FLIP, secousse, entrée du plateau) fausserait
   * getBoundingClientRect : on termine tout avant de mesurer. Les animations
   * infinies (respiration de Pingu, curseur) ne déplacent rien et sont ignorées. */
  PG.finirAnimations = function () {
    const plateau = document.getElementById('plateau');
    if (!plateau || !plateau.getAnimations) return;
    for (const a of plateau.getAnimations({ subtree: true })) {
      try {
        if (a.effect && a.effect.getComputedTiming().iterations !== Infinity) a.finish();
      } catch {
        /* animation non terminable : sans effet sur la mise en page */
      }
    }
  };

  /** Mesure le DOM une fois et construit la grille logique. */
  PG.scanner = function (S) {
    PG.finirAnimations(S);
    const o = S.niveau.getBoundingClientRect();
    const T = o.width / S.cols;
    const vide = () => Array.from({ length: S.rows }, () => Array(S.cols).fill(null));
    const W = {
      T,
      solide: vide(),
      sol: vide(),
      pieces: [],
      conflits: [],
      horsCadre: [],
      conteneurs: [],
      zones: new Map(),
      parEl: new Map(),
    };

    for (const el of S.niveau.querySelectorAll(PG.SEL_PIECES)) {
      if (cache(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      const t = tuiles(r, o, T, el);
      const p = { el, ...t, solide: PG.estSolide(el) };
      W.pieces.push(p);
      W.parEl.set(el, p);
      for (let y = t.y; y < t.y + t.h; y++) {
        for (let x = t.x; x < t.x + t.w; x++) {
          if (y < 0 || x < 0 || y >= S.rows || x >= S.cols) {
            W.horsCadre.push(p);
            continue;
          }
          const g = p.solide ? W.solide : W.sol;
          if (g[y][x] && p.solide) W.conflits.push([g[y][x], p]);
          g[y][x] = p;
        }
      }
    }

    for (const el of S.niveau.querySelectorAll(PG.SEL_CONTENEURS)) {
      if (cache(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      W.conteneurs.push({ el, ...tuiles(r, o, T) });
    }
    for (const el of S.niveau.querySelectorAll('.zone')) {
      W.zones.set(el, tuiles(el.getBoundingClientRect(), o, T));
    }
    return W;
  };

  /** Règles du jeu : la mise en page doit rester « légale ». Renvoie un message ou null. */
  PG.valider = function (S, W) {
    if (W.conflits.length) return 'Reflow refusé : deux objets se chevaucheraient.';
    if (W.horsCadre.length) return 'Débordement : un élément sortirait de la carte.';
    for (const p of W.pieces) {
      const z = p.el.closest('.zone');
      if (!z) continue;
      const r = W.zones.get(z);
      if (p.x < r.x || p.y < r.y || p.x + p.w > r.x + r.w || p.y + p.h > r.y + r.h) {
        return `Débordement : plus de place dans ce <${z.tagName.toLowerCase()}>.`;
      }
    }
    for (const t of S.niveau.querySelectorAll('table.zone')) {
      const max = parseInt(t.style.getPropertyValue('--zw'), 10);
      for (const tr of t.rows) {
        let n = 0;
        for (const td of tr.cells) n += td.colSpan;
        if (n > max) return 'Débordement : cette rangée de l’échafaudage est pleine.';
      }
    }
    if (W.solide[S.py][S.px]) return 'Reflow refusé : Pingu serait écrasé.';
    if (S.terrain[S.py][S.px] === '~' && !W.sol[S.py][S.px]) {
      return 'Reflow refusé : Pingu tomberait dans la crevasse.';
    }
    return null;
  };

  PG.dansCarte = (S, x, y) => y >= 0 && x >= 0 && y < S.rows && x < S.cols;

  PG.passable = function (S, x, y) {
    if (!PG.dansCarte(S, x, y)) return false;
    const t = S.terrain[y][x];
    const W = S.monde;
    if (t === '#') return false;
    if (W.solide[y][x]) return false;
    if (t === '~' && !W.sol[y][x]) return false;
    return true;
  };

  PG.pieceEn = (S, x, y) =>
    (PG.dansCarte(S, x, y) && (S.monde.solide[y][x] || S.monde.sol[y][x])) || null;

  /** Le plus petit conteneur dont la boîte couvre la tuile (x, y). */
  PG.conteneurEn = function (S, x, y) {
    let best = null;
    for (const c of S.monde.conteneurs) {
      if (x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h) {
        if (!best || c.w * c.h < best.w * best.h) best = c;
      }
    }
    return best;
  };

  PG.zoneEn = function (S, x, y) {
    for (const [el, r] of S.monde.zones) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return el;
    }
    return null;
  };
})();
