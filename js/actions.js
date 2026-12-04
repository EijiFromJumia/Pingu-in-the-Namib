/* actions.js — ce que Pingu fait au DOM : se déplacer, prendre, poser, utiliser.
 * Toute action structurelle passe par transaction() : on modifie le vrai DOM,
 * on mesure une fois, on valide, et on annule avant l'affichage si c'est illégal. */
(() => {
  'use strict';
  const PG = (window.PG = window.PG || {});

  /* ---------- Historique (annuler) ---------- */

  // cloneNode(true) conserve l'état des contrôles (checked, value) et l'attribut open.
  PG.snapshot = (S) => ({
    niveau: S.niveau.cloneNode(true),
    charge: [...S.charge.childNodes].map((n) => n.cloneNode(true)),
    px: S.px,
    py: S.py,
    dir: S.dir,
    coups: S.coups,
  });

  PG.restaurer = function (S, snap) {
    const n = snap.niveau.cloneNode(true);
    S.niveau.replaceWith(n);
    S.niveau = n;
    S.charge.replaceChildren(...snap.charge.map((c) => c.cloneNode(true)));
    Object.assign(S, { px: snap.px, py: snap.py, dir: snap.dir, coups: snap.coups });
    S.monde = PG.scanner(S);
  };

  function transaction(S, muter) {
    PG.finirAnimations(S);
    const avant = PG.snapshot(S);
    const premiers = PG.mesurer(S);
    try {
      muter();
    } catch (e) {
      console.error(e);
      PG.restaurer(S, avant);
      return 'Erreur interne (voir la console).';
    }
    const W = PG.scanner(S);
    S.monde = W;
    const err = PG.valider(S, W);
    if (err) {
      PG.restaurer(S, avant);
      return err;
    }
    S.historique.push(avant);
    S.coups++;
    PG.flip(S, premiers);
    return null;
  }
  PG.transaction = transaction;

  /* ---------- Utilitaires DOM ---------- */

  function tag(el) {
    return '<' + el.tagName.toLowerCase() + '>';
  }

  /** Un <p> de jeu contient des <span class="mot"> séparés par exactement une espace. */
  function respace(p) {
    [...p.childNodes].forEach((n) => n.nodeType === Node.TEXT_NODE && n.remove());
    [...p.children].forEach((s, i) => i > 0 && p.insertBefore(document.createTextNode(' '), s));
  }

  function nettoyer(el) {
    el.classList.remove('libre');
    el.style.removeProperty('--x');
    el.style.removeProperty('--y');
    if (!el.getAttribute('style')) el.removeAttribute('style');
  }

  function detacher(el) {
    const parent = el.parentElement;
    el.remove();
    if (parent.tagName === 'LI') parent.remove(); // le <li> n'était qu'un emplacement
    if (parent.matches('p.texte')) respace(parent);
    nettoyer(el);
  }

  function inserer(cont, el, ref) {
    nettoyer(el);
    if (cont.matches('ul, ol')) {
      const li = document.createElement('li'); // HTML valide : un <ul> ne contient que des <li>
      li.append(el);
      cont.insertBefore(li, ref);
    } else if (cont.matches('p.texte')) {
      cont.insertBefore(el, ref);
      respace(cont);
    } else {
      cont.insertBefore(el, ref);
    }
  }

  function accepte(cont, el) {
    if (cont.matches('ul, ol')) return el.matches('.caisse');
    if (cont.matches('p.texte')) return el.matches('.mot');
    if (cont.tagName === 'TR') return el.matches('.planche');
    if (cont.matches('.contenu')) return true; // un <details> sert de sac
    if (cont.matches('.zone.flux')) return el.matches('.caisse');
    return false;
  }

  function nomPiece(el) {
    if (el.matches('.mot')) return `le mot « ${el.textContent} »`;
    if (el.matches('.planche')) return 'une planche';
    return 'une caisse';
  }

  /** Où insérer dans un conteneur quand on vise une tuile vide (règle du curseur). */
  function pointInsertion(S, c, f) {
    const el = c.el;
    const W = S.monde;
    if (el.tagName === 'TABLE') {
      const tr = el.rows[f.y - c.y];
      if (!tr) return null;
      const ref = [...tr.cells].find((td) => (W.parEl.get(td) || {}).x > f.x) || null;
      return { cont: tr, ref };
    }
    if (el.matches('p.texte')) {
      // ordre de lecture : premier mot situé après la tuile visée
      const ref =
        [...el.children].find((w) => {
          const p = W.parEl.get(w);
          return p && (p.y > f.y || (p.y === f.y && p.x > f.x));
        }) || null;
      return { cont: el, ref };
    }
    if (el.matches('.zone.flux')) {
      const h = el.classList.contains('h');
      const o = S.niveau.getBoundingClientRect();
      const ref =
        [...el.children].find((k) => {
          const r = k.getBoundingClientRect();
          const pos = h ? Math.round((r.left - o.left) / W.T) : Math.round((r.top - o.top) / W.T);
          return pos > (h ? f.x : f.y);
        }) || null;
      return { cont: el, ref };
    }
    return { cont: el, ref: null }; // ul, contenu de details : à la fin
  }

  PG.devant = (S) => {
    const [dx, dy] = PG.DIRS[S.dir];
    return { x: S.px + dx, y: S.py + dy };
  };

  /* ---------- Les verbes ---------- */

  PG.deplacer = function (S, dir) {
    S.dir = dir;
    const [dx, dy] = PG.DIRS[dir];
    if (!PG.passable(S, S.px + dx, S.py + dy)) return { bump: true };
    S.historique.push(PG.snapshot(S));
    let n = 1;
    S.px += dx;
    S.py += dy;
    // Toboggan : sur une dune, Pingu glisse sur le ventre jusqu'au prochain obstacle.
    while (S.terrain[S.py][S.px] === '=' && PG.passable(S, S.px + dx, S.py + dy)) {
      S.px += dx;
      S.py += dy;
      n++;
    }
    S.coups++;
    // Le rendu en a besoin : on peut finir sur du sable après avoir glissé, ou
    // s'arrêter sur une dune contre un obstacle. Seul le trajet compte.
    S.glisse = n > 1 || S.terrain[S.py][S.px] === '=';
    return { cases: n, glisse: S.glisse };
  };

  PG.prendre = function (S) {
    const f = PG.devant(S);
    const p = PG.pieceEn(S, f.x, f.y);
    if (!p) return { msg: 'Rien à prendre ici.' };
    if (!PG.estMobile(p.el)) {
      if (p.el.matches('summary, .console, .capteur, .decoller'))
        return { msg: 'Ça, on l’utilise (E), on ne le prend pas.' };
      return { refus: 'Ancré : Pingu ne peut pas soulever ça. Mais la mise en page, si…' };
    }
    const parent = p.el.parentElement;
    const depuis = parent.tagName === 'LI' ? parent.parentElement : parent;
    const err = transaction(S, () => {
      detacher(p.el);
      S.charge.append(p.el);
    });
    if (err) return { refus: err };
    let msg = 'Ramassé.';
    if (depuis.matches('ul, ol')) msg = '<li> retiré du <ul> : les suivants remontent pour combler le trou.';
    else if (depuis.matches('p.texte')) msg = 'Mot retiré : le paragraphe se ré-enroule.';
    else if (depuis.tagName === 'TR') msg = '<td> retirée : la rangée se resserre.';
    else if (depuis.matches('.contenu')) msg = 'Sorti du <details>.';
    else if (depuis.matches('.zone.flux')) msg = 'Retiré du flux : la suite recule.';
    return { msg };
  };

  PG.poser = function (S) {
    const el = S.charge.firstElementChild;
    const f = PG.devant(S);
    if (!PG.dansCarte(S, f.x, f.y)) return { msg: 'Pas ici.' };
    const p = PG.pieceEn(S, f.x, f.y);
    let plan;
    let msg;

    if (p) {
      if (p.el.tagName === 'SUMMARY') {
        const d = p.el.parentElement;
        const c = d.querySelector(':scope > .contenu');
        plan = () => inserer(c, el, null);
        msg = d.open
          ? 'Ajouté au <details> ouvert : il pousse ce qui suit.'
          : 'Rangé dans le <details> fermé : ça ne prend plus aucune place… pour l’instant.';
      } else if (p.el.matches('.console, .capteur, .decoller')) {
        return { msg: 'On ne pose rien sur une commande.' };
      } else {
        const slot = p.el.parentElement.tagName === 'LI' ? p.el.parentElement : p.el;
        const cont = slot.parentElement;
        if (cont === S.niveau) return { msg: 'C’est occupé.' };
        if (!accepte(cont, el))
          return { refus: `Impossible : ${nomPiece(el)} n’a rien à faire dans ${tag(cont)}.` };
        plan = () => inserer(cont, el, slot);
        msg = `Inséré avant ${tag(p.el)} : tout ce qui suit est poussé (reflow).`;
      }
    } else {
      const c = PG.conteneurEn(S, f.x, f.y);
      if (c) {
        const pi = pointInsertion(S, c, f);
        if (!pi) return { msg: 'Pas ici.' };
        if (!accepte(pi.cont, el))
          return { refus: `Impossible : ${nomPiece(el)} n’a rien à faire dans ${tag(pi.cont)}.` };
        plan = () => inserer(pi.cont, el, pi.ref);
        msg = pi.cont.matches('p.texte')
          ? 'Mot inséré : le texte se ré-enroule.'
          : `Inséré dans ${tag(pi.cont)}.`;
      } else {
        if (PG.zoneEn(S, f.x, f.y)) return { msg: 'Pas ici.' };
        if (!el.matches('.caisse'))
          return { refus: `${nomPiece(el)[0].toUpperCase() + nomPiece(el).slice(1)} ne tient pas seul sur le sable.` };
        const t = S.terrain[f.y][f.x];
        if (t === '#') return { msg: 'Il y a de la roche.' };
        if (t === '~') return { refus: 'Elle tomberait dans la crevasse.' };
        plan = () => {
          el.classList.add('libre');
          el.style.setProperty('--x', f.x);
          el.style.setProperty('--y', f.y);
          S.niveau.append(el);
        };
        msg = 'Posé sur le sable (position absolue).';
      }
    }
    const err = transaction(S, plan);
    return err ? { refus: err } : { msg };
  };

  PG.SUPPORTE_COMMANDFOR = 'commandForElement' in HTMLButtonElement.prototype;

  PG.utiliser = function (S) {
    const f = PG.devant(S);
    const p = PG.pieceEn(S, f.x, f.y);
    if (!p) return { msg: 'Rien à utiliser ici.' };
    const el = p.el;

    if (el.tagName === 'SUMMARY') {
      // Comportement natif : cliquer un <summary> ouvre/ferme son <details>.
      const err = transaction(S, () => el.click());
      if (err) return { refus: err };
      return {
        msg: el.parentElement.open
          ? '<details open> : le contenu se déploie et pousse ses voisins.'
          : '<details> refermé : son contenu quitte le flux.',
      };
    }
    if (el.matches('.console')) {
      const cible = document.getElementById(el.getAttribute('commandfor'));
      const err = transaction(S, () => {
        el.click(); // commandfor/command : le navigateur envoie l'événement « command » à la cible
        if (!PG.SUPPORTE_COMMANDFOR && cible) cible.open = !cible.open; // vieux navigateurs
      });
      if (err) return { refus: err };
      return { msg: `<button commandfor="${el.getAttribute('commandfor')}"> : commande envoyée.` };
    }
    if (el.matches('.capteur')) {
      const err = transaction(S, () => el.click()); // vraie case à cocher
      if (err) return { refus: err };
      return { msg: el.checked ? 'Capteur activé ✓' : 'Capteur désactivé.' };
    }
    if (el.matches('.decoller')) {
      const form = el.form;
      if (!form.checkValidity()) {
        // Validation native : required, :invalid…
        const manquants = [...form.elements].filter((e) => !e.validity.valid);
        manquants.forEach((m) => {
          m.classList.add('signal');
          setTimeout(() => m.classList.remove('signal'), 1600);
        });
        return {
          refus: `Formulaire invalide : ${manquants.length} capteur${manquants.length > 1 ? 's' : ''} requis non activé${manquants.length > 1 ? 's' : ''}.`,
        };
      }
      S.coups++;
      form.requestSubmit(el); // déclenche l'événement submit (intercepté dans jeu.js)
      return { msg: 'Extraction !' };
    }
    return { msg: 'Rien à utiliser ici.' };
  };

  // Les boutons-consoles utilisent une commande personnalisée « --basculer ».
  document.addEventListener(
    'command',
    (e) => {
      if (e.command === '--basculer' && e.target.tagName === 'DETAILS') {
        e.target.open = !e.target.open;
      }
    },
    true
  );
})();
