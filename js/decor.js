/* decor.js — l'ambiance autour du plateau : sable soufflé, traînées de vent,
 * rafales et virevoltants. Un <canvas> derrière le plateau, purement décoratif :
 * il ne touche jamais au DOM du puzzle. Respecte prefers-reduced-motion. */
(() => {
  'use strict';
  const wrap = document.getElementById('plateau-wrap');
  if (!wrap) return;
  const cv = document.createElement('canvas');
  cv.className = 'decor-sable';
  cv.setAttribute('aria-hidden', 'true');
  wrap.prepend(cv);
  const ctx = cv.getContext('2d');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const COULEURS = ['#f3d29a', '#e6bb7e', '#d99a5a', '#fff0cf', '#c98549'];

  let W = 0, H = 0, dpr = 1;
  let grains = [], traits = [], virevoltants = [];
  let rafale = 0, prochaineRafale = 4, prochainVirevoltant = 6;

  const rnd = (a, b) => a + Math.random() * (b - a);

  function grain(x) {
    return {
      x: x ?? rnd(0, W), y: rnd(0, H),
      r: rnd(.5, 1.9), v: rnd(30, 110), ph: rnd(0, 6.28),
      a: rnd(.3, .8), c: COULEURS[(Math.random() * COULEURS.length) | 0],
    };
  }
  function trait(x) {
    return { x: x ?? rnd(0, W), y: rnd(H * .1, H * .95), l: rnd(60, 220), v: rnd(220, 420), a: rnd(.04, .11), ph: rnd(0, 6.28) };
  }

  function taille() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = wrap.clientWidth; H = wrap.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((W * H) / 3800);
    grains = Array.from({ length: n }, () => grain());
    traits = Array.from({ length: 14 }, () => trait());
  }

  function dessinerVirevoltant(t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);
    ctx.strokeStyle = 'rgba(120, 78, 40, .85)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, t.r * (.55 + (i % 3) * .2), t.r * (.35 + (i % 4) * .17), i * .7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // ombre au sol
    ctx.fillStyle = 'rgba(0, 0, 0, .25)';
    ctx.beginPath();
    ctx.ellipse(t.x, t.sol + t.r * .9, t.r * .8, t.r * .18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(dt, temps) {
    ctx.clearRect(0, 0, W, H);

    // rafales : le vent forcit puis retombe
    prochaineRafale -= dt;
    if (prochaineRafale <= 0) { rafale = 1; prochaineRafale = rnd(7, 14); }
    rafale = Math.max(0, rafale - dt * .35);
    const vent = 1 + rafale * 1.8;

    // traînées de vent
    ctx.lineCap = 'round';
    for (const s of traits) {
      s.x += s.v * vent * dt;
      if (s.x - s.l > W) Object.assign(s, trait(-rnd(0, 200)));
      const y = s.y + Math.sin(temps * 1.3 + s.ph) * 6;
      const g = ctx.createLinearGradient(s.x - s.l, 0, s.x, 0);
      g.addColorStop(0, 'rgba(255, 230, 190, 0)');
      g.addColorStop(1, `rgba(255, 230, 190, ${s.a * (1 + rafale)})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(s.x - s.l, y + 4);
      ctx.quadraticCurveTo(s.x - s.l / 2, y - 3, s.x, y);
      ctx.stroke();
    }

    // grains de sable
    for (const p of grains) {
      p.x += p.v * vent * dt;
      p.y += Math.sin(temps * 2 + p.ph) * 12 * dt + 4 * dt;
      if (p.x > W + 4) Object.assign(p, grain(-4));
      if (p.y > H + 4) p.y = -4;
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // virevoltants qui roulent sur les dunes
    prochainVirevoltant -= dt;
    if (prochainVirevoltant <= 0 && virevoltants.length < 2) {
      const r = rnd(10, 18);
      const sol = H - rnd(H * .04, H * .18);
      virevoltants.push({ x: -r * 2, y: sol, sol, r, vx: rnd(90, 150), vy: 0, rot: 0 });
      prochainVirevoltant = rnd(10, 22);
    }
    virevoltants = virevoltants.filter((t) => t.x < W + 60);
    for (const t of virevoltants) {
      t.x += t.vx * vent * dt;
      t.vy += 600 * dt;
      t.y += t.vy * dt;
      if (t.y > t.sol) { t.y = t.sol; t.vy = -rnd(120, 260); }
      t.rot += (t.vx * vent * dt) / t.r;
      dessinerVirevoltant(t);
    }
  }

  let avant = 0, boucle = 0;
  function tick(ms) {
    const t = ms / 1000;
    const dt = Math.min(.05, avant ? t - avant : 0);
    avant = t;
    frame(dt, t);
    boucle = requestAnimationFrame(tick);
  }

  function demarrer() {
    cancelAnimationFrame(boucle);
    taille();
    if (reduit.matches) { frame(0, 0); return; } // image fixe
    avant = 0;
    boucle = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => { taille(); if (reduit.matches) frame(0, 0); }).observe(wrap);
  reduit.addEventListener?.('change', demarrer);
  demarrer();
})();
