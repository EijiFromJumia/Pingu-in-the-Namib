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

  let finGlisse = 0;
  PG.afficherPingu = function (S, cases = 1, marche = false) {
    const p = $('pingu');
    p.style.transitionDuration = cases ? `${Math.min(110 * cases, 600)}ms` : '0ms';
    p.style.transform = `translate(calc(${S.px} * var(--t)), calc(${S.py} * var(--t)))`;
    p.dataset.dir = S.dir;
    p.classList.toggle('porte', !!S.charge.firstElementChild);
    // Pose « à plat ventre » seulement pendant la glissade, puis Pingu se relève.
    const duree = cases ? Math.min(110 * cases, 600) : 0;
    const glisse = marche && !!S.glisse;
    clearTimeout(finGlisse);
    p.classList.toggle('glisse', glisse);
    if (glisse) finGlisse = setTimeout(() => p.classList.remove('glisse'), duree);
    if (marche && !glisse && !reduit.matches) {
      // dandinement de pingouin (propriété rotate, indépendante de l'orientation)
      p.querySelector('.sprite').animate(
        [{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '9deg' }, { rotate: '0deg' }],
        { duration: 110 * cases, easing: 'ease-in-out' }
      );
    }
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

  /** Texte → HTML sûr ; les noms de balises (<ul>, <details open>…) deviennent des puces <code>.
   *  (Bug corrigé : injecter « <ul> » tel quel créait un vrai élément et coupait la phrase.) */
  PG.formater = (s) => esc(s).replace(/&lt;.*?&gt;/g, (m) => `<code>${m}</code>`);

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
    // chaque ligne garde sa marque à part : la clé (s) sert à repérer les lignes nouvelles
    const push = (s, m = marque) => out.push({ s, m });
    if (t === 'pre') return push(`${ind}<b class="t">&lt;pre</b> <b class="a">class</b>=<b class="v">"terrain"</b><b class="t">&gt;</b>…${fer}`);
    if (t === 'input') return push(ind + ouv);
    if (t === 'colgroup') return push(`${ind}${ouv}<b class="x">${enf.length} × &lt;col&gt;</b>${fer}`);
    if (!enf.length) return push(ind + ouv + `<b class="x">${esc(el.textContent.trim())}</b>` + fer);
    push(ind + ouv);
    for (const k of enf) lignes(k, prof + 1, ctx, out);
    push(ind + fer, '');
  }

  let anciennes = null; // lignes affichées au tour précédent (null = nouveau niveau)

  PG.oublierArbre = () => (anciennes = null);

  PG.afficherArbre = function (S) {
    const { p } = PG.cible(S);
    const ctx = { cible: p && p.el, porte: S.charge.firstElementChild };
    const out = [];
    for (const k of S.niveau.children) lignes(k, 0, ctx, out);
    out.push({ s: '', m: '' });
    out.push({ s: '<b class="c">&lt;!-- Pingu (hors du flux) --&gt;</b>', m: '' });
    out.push({ s: '<b class="t">&lt;div</b> <b class="a">id</b>=<b class="v">"pingu"</b><b class="t">&gt;</b>', m: '' });
    if (ctx.porte) lignes(ctx.porte, 1, ctx, out);
    out.push({ s: '<b class="t">&lt;/div&gt;</b>', m: '' });

    // Les lignes apparues depuis le dernier rendu clignotent : on voit la mutation du DOM.
    const reste = new Map();
    if (anciennes) for (const l of anciennes) reste.set(l, (reste.get(l) || 0) + 1);
    const html = out.map(({ s, m }) => {
      let neuf = false;
      if (anciennes && s) {
        const n = reste.get(s) || 0;
        if (n) reste.set(s, n - 1);
        else neuf = true;
      }
      const cls = [m, neuf && 'neuf'].filter(Boolean).join(' ');
      return cls ? `<span class="${cls}">${s}</span>` : s;
    });
    anciennes = out.map((l) => l.s);
    const arbre = $('arbre');
    arbre.innerHTML = html.join('\n');
    const c = arbre.querySelector('.neuf') || arbre.querySelector('.cible, .porte');
    if (c && !document.body.classList.contains('sans-tablette')) {
      // défilement du seul panneau (scrollIntoView pourrait faire défiler la page entière)
      const haut = c.offsetTop;
      const bas = haut + c.offsetHeight;
      if (haut < arbre.scrollTop) arbre.scrollTop = haut - 8;
      else if (bas > arbre.scrollTop + arbre.clientHeight) arbre.scrollTop = bas - arbre.clientHeight + 8;
    }
  };

  /* ---------- HUD, KPS-Bot, cartes ---------- */

  let coupsAffiches = -1;
  PG.afficherHUD = function (S) {
    const th = $('thermo');
    if (!th.firstElementChild) {
      th.innerHTML = '<span class="tube"><span></span></span> <span class="nb"></span> <small></small>';
    }
    const par = S.par || 0;
    const ratio = par ? Math.min(S.coups / (par * 2), 1) : 0;
    th.querySelector('.tube span').style.height = `${Math.round(ratio * 100)}%`;
    th.querySelector('.nb').textContent = `${S.coups} coup${S.coups > 1 ? 's' : ''}`;
    th.querySelector('small').textContent = `· par ${par}`;
    th.classList.toggle('chaud', par > 0 && S.coups > par);
    if (S.coups > coupsAffiches && coupsAffiches >= 0 && !reduit.matches) {
      th.querySelector('.nb').animate([{ scale: '1.25' }, { scale: '1' }], { duration: 220, easing: 'ease-out' });
    }
    coupsAffiches = S.coups;
  };

  let minuterie;
  PG.bot = function (msg, type = '') {
    const b = $('bot');
    const html = PG.formater(msg);
    const change = b.innerHTML !== html || type === 'refus';
    b.innerHTML = html;
    b.className = type;
    clearTimeout(minuterie);
    if (type === 'refus') minuterie = setTimeout(() => (b.className = ''), 1800);
    if (change && !reduit.matches) {
      b.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], {
        duration: 220,
        easing: 'ease-out',
      });
      document.querySelector('.bot-avatar').animate(
        [{ translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }],
        { duration: 260, easing: 'ease-out' }
      );
    }
  };

  PG.rendre = function (S, cases = 1, marche = false) {
    PG.afficherPingu(S, cases, marche);
    PG.afficherUI(S);
    PG.afficherArbre(S);
    PG.afficherHUD(S);
  };

  /* Cartes : apparition (CSS, rejouée car .carte-corps est recréé) et disparition animée. */
  let jetonCarte = 0;
  PG.carte = function (S, html, suite) {
    const c = $('carte');
    jetonCarte++;
    c.classList.remove('sortie');
    c.innerHTML = `<div class="carte-corps">${html}<p class="continuer">Entrée pour continuer</p></div>`;
    c.hidden = false;
    S.mode = 'carte';
    S.suite = suite;
  };

  PG.fermerCarte = function (S) {
    const c = $('carte');
    S.mode = 'jeu';
    if (reduit.matches) {
      c.hidden = true;
      return;
    }
    const jeton = ++jetonCarte;
    c.classList.add('sortie');
    setTimeout(() => {
      if (jeton !== jetonCarte) return; // une autre carte s'est ouverte entre-temps
      c.hidden = true;
      c.classList.remove('sortie');
    }, 200);
  };

  /** Entrée du plateau à chaque niveau (opacité seulement après le premier scan). */
  PG.entreePlateau = function () {
    if (reduit.matches) return;
    $('plateau').animate(
      [
        { opacity: 0, scale: '.97' },
        { opacity: 1, scale: '1' },
      ],
      { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  };
})();
