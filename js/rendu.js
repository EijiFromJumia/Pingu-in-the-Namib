/* rendu.js — tout ce qui est purement visuel : terrain, Pingu, animations FLIP,
 * surbrillance façon DevTools, étiquettes de zones, tablette (arbre DOM), KPS-Bot.
 * Rien ici ne modifie l'état logique du jeu. */
(() => {
  'use strict';
  const PG = (window.PG = window.PG || {});
  const $ = (id) => document.getElementById(id);
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');

  const CLASSES_TERRAIN = { '#': 't-roche', '.': 't-sable', '=': 't-dune', '~': 't-crevasse' };

  PG.dessinerTerrain = function (S) {
    const calque = $('terrain');
    calque.replaceChildren();
    for (let y = 0; y < S.rows; y++) {
      for (let x = 0; x < S.cols; x++) {
        const i = document.createElement('i');
        i.className = CLASSES_TERRAIN[S.terrain[y][x]] || 't-roche';
        calque.append(i);
      }
    }
  };

  /* ---------- FLIP : on voit le reflow se produire ---------- */

  function piecesVisibles(S) {
    return [...S.niveau.querySelectorAll(PG.SEL_PIECES), ...S.charge.children].filter(
      (el) => !PG.estCache(el)
    );
  }

  PG.mesurer = function (S) {
    const m = new Map();
    for (const el of piecesVisibles(S)) m.set(el, el.getBoundingClientRect());
    return m;
  };

  PG.flip = function (S, premiers) {
    if (reduit.matches) return;
    for (const el of piecesVisibles(S)) {
      const apres = el.getBoundingClientRect();
      if (apres.width < 1 && apres.height < 1) continue;
      const avant = premiers.get(el);
      if (avant) {
        const dx = avant.left - apres.left;
        const dy = avant.top - apres.top;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) continue;
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: 240,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        });
      } else {
        el.animate(
          [
            { opacity: 0, transform: 'scale(.5)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 220, easing: 'ease-out' }
        );
      }
    }
  };

  /* ---------- Pingu ---------- */

  PG.afficherPingu = function (S, cases = 1) {
    const p = $('pingu');
    p.style.transitionDuration = cases ? `${Math.min(110 * cases, 600)}ms` : '0ms';
    p.style.transform = `translate(calc(${S.px} * var(--t)), calc(${S.py} * var(--t)))`;
    p.dataset.dir = S.dir;
    p.classList.toggle('porte', !!S.charge.firstElementChild);
    p.classList.toggle('glisse', S.terrain[S.py][S.px] === '=');
  };

  PG.bump = function () {
    const s = document.querySelector('#pingu .sprite');
    if (!reduit.matches) s.animate([{ scale: '1' }, { scale: '.85' }, { scale: '1' }], { duration: 140 });
  };

  PG.secouer = function () {
    if (reduit.matches) return;
    $('plateau').animate(
      [
        { translate: '0' },
        { translate: '-4px 0' },
        { translate: '4px 0' },
        { translate: '-2px 0' },
        { translate: '0' },
      ],
      { duration: 260 }
    );
  };

  /* ---------- Surbrillance DevTools + étiquettes de zones ---------- */

  function boite(x, y, w, h) {
    return `left:calc(${x} * var(--t));top:calc(${y} * var(--t));width:calc(${w} * var(--t));height:calc(${h} * var(--t))`;
  }

  function libelle(el) {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = [...el.classList].filter((c) => c !== 'libre');
    if (cls.length) s += '.' + cls.join('.');
    return s;
  }

  PG.cible = function (S) {
    const f = PG.devant(S);
    const p = PG.pieceEn(S, f.x, f.y);
    return { f, p };
  };

  PG.afficherUI = function (S) {
    const ui = $('calque-ui');
    const html = [];
    for (const [el, r] of S.monde.zones) {
      let t = el.tagName.toLowerCase();
      if (el.matches('.flux')) t = 'div · flux';
      html.push(`<span class="etiquette" style="${boite(r.x, r.y, 1, 1)}">&lt;${t}&gt;</span>`);
    }
    const { f, p } = PG.cible(S);
    if (p) {
      html.push(
        `<div class="survol" style="${boite(p.x, p.y, p.w, p.h)}"><span>${libelle(p.el)}<em>${p.w}×${p.h}</em></span></div>`
      );
    } else if (S.charge.firstElementChild && PG.dansCarte(S, f.x, f.y) && S.terrain[f.y][f.x] !== '#') {
      const c = PG.conteneurEn(S, f.x, f.y);
      const quoi = c ? `insérer dans &lt;${c.el.tagName.toLowerCase()}&gt;` : 'poser ici';
      html.push(
        `<div class="survol vide" style="${boite(f.x, f.y, 1, 1)}"><i class="caret"></i><span>${quoi}</span></div>`
      );
    }
    ui.innerHTML = html.join('');
  };

  /* ---------- Tablette de terrain : l'arbre DOM en direct ---------- */

  const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function attributs(el) {
    const out = [];
    if (el.id) out.push(['id', el.id]);
    const cls = [...el.classList].join(' ');
    if (cls) out.push(['class', cls]);
    for (const a of ['type', 'colspan', 'commandfor', 'command', 'form']) {
      if (el.hasAttribute(a)) out.push([a, el.getAttribute(a)]);
    }
    for (const b of ['open', 'required']) if (el.hasAttribute(b)) out.push([b, null]);
    if (el.type === 'checkbox' && el.checked) out.push(['checked', null]); // propriété, pas attribut
    if (el.classList.contains('libre')) {
      out.push(['style', `--x:${el.style.getPropertyValue('--x')}; --y:${el.style.getPropertyValue('--y')}`]);
    }
    return out
      .map(([k, v]) =>
        v === null ? ` <b class="a">${k}</b>` : ` <b class="a">${k}</b>=<b class="v">"${esc(v)}"</b>`
      )
      .join('');
  }

  function lignes(el, prof, ctx, out) {
    const t = el.tagName.toLowerCase();
    const ind = '  '.repeat(prof);
    const marque = el === ctx.cible ? 'cible' : el === ctx.porte ? 'porte' : '';
    const ouv = `<b class="t">&lt;${t}</b>${attributs(el)}<b class="t">&gt;</b>`;
    const fer = `<b class="t">&lt;/${t}&gt;</b>`;
    const enf = [...el.children];
    const push = (s, m = marque) => out.push(m ? `<span class="${m}">${s}</span>` : s);
    if (t === 'pre') return push(`${ind}<b class="t">&lt;pre</b> <b class="a">class</b>=<b class="v">"terrain"</b><b class="t">&gt;</b>…${fer}`);
    if (t === 'input') return push(ind + ouv);
    if (t === 'colgroup') return push(`${ind}${ouv}<b class="x">${enf.length} × &lt;col&gt;</b>${fer}`);
    if (!enf.length) return push(ind + ouv + `<b class="x">${esc(el.textContent.trim())}</b>` + fer);
    if (t === 'p' && enf.length) {
      push(ind + ouv, '');
      for (const k of enf) lignes(k, prof + 1, ctx, out);
      return push(ind + fer, '');
    }
    push(ind + ouv);
    for (const k of enf) lignes(k, prof + 1, ctx, out);
    push(ind + fer, '');
  }

  PG.afficherArbre = function (S) {
    const { p } = PG.cible(S);
    const ctx = { cible: p && p.el, porte: S.charge.firstElementChild };
    const out = [];
    for (const k of S.niveau.children) lignes(k, 0, ctx, out);
    out.push('');
    out.push('<b class="c">&lt;!-- Pingu (hors du flux) --&gt;</b>');
    out.push('<b class="t">&lt;div</b> <b class="a">id</b>=<b class="v">"pingu"</b><b class="t">&gt;</b>');
    if (ctx.porte) lignes(ctx.porte, 1, ctx, out);
    out.push('<b class="t">&lt;/div&gt;</b>');
    $('arbre').innerHTML = out.join('\n');
    const c = $('arbre').querySelector('.cible, .porte');
    if (c) c.scrollIntoView({ block: 'nearest' });
  };

  /* ---------- HUD, KPS-Bot, cartes ---------- */

  PG.afficherHUD = function (S) {
    const par = S.par || 0;
    const ratio = par ? Math.min(S.coups / (par * 2), 1) : 0;
    $('thermo').innerHTML = `<span class="tube"><span style="height:${Math.round(ratio * 100)}%"></span></span> ${S.coups} coup${S.coups > 1 ? 's' : ''} <small>· par ${par}</small>`;
  };

  let minuterie;
  PG.bot = function (msg, type = '') {
    const b = $('bot');
    b.textContent = msg;
    b.className = type;
    clearTimeout(minuterie);
    if (type === 'refus') minuterie = setTimeout(() => (b.className = ''), 1800);
  };

  PG.rendre = function (S, cases = 1) {
    PG.afficherPingu(S, cases);
    PG.afficherUI(S);
    PG.afficherArbre(S);
    PG.afficherHUD(S);
  };

  PG.carte = function (S, html, suite) {
    const c = $('carte');
    c.innerHTML = `<div class="carte-corps">${html}<p class="continuer">Entrée pour continuer</p></div>`;
    c.hidden = false;
    S.mode = 'carte';
    S.suite = suite;
  };

  PG.fermerCarte = function (S) {
    $('carte').hidden = true;
    S.mode = 'jeu';
  };
})();
