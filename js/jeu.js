/* jeu.js — état, chargement des niveaux, entrées clavier, progression. */
(() => {
  'use strict';
  const PG = (window.PG = window.PG || {});
  const $ = (id) => document.getElementById(id);

  const S = (PG.S = {
    i: 0,
    mode: 'carte',
    niveau: null,
    charge: $('charge'),
    historique: [],
    coups: 0,
    occupe: 0,
    tampon: null,
  });

  PG.NIVEAUX = [...document.querySelectorAll('template[data-titre]')];
  const params = new URLSearchParams(location.search);
  const DEV = params.has('dev');

  /* ---------- Progression (localStorage, facultatif) ---------- */
  function lireProgres() {
    try {
      return Math.max(0, parseInt(localStorage.getItem('pingu-progres') || '0', 10));
    } catch {
      return 0;
    }
  }
  function ecrireProgres(n) {
    try {
      if (n > lireProgres()) localStorage.setItem('pingu-progres', String(n));
    } catch {}
  }
  const debloque = (i) => DEV || i <= lireProgres();

  /* ---------- Taille des tuiles : 1ch de la police monospace = 1 tuile ---------- */
  let ratioCh = 0.6;
  function mesurerCh(fontSize) {
    const s = document.createElement('span');
    s.textContent = '0'.repeat(20);
    s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:var(--mono);font-size:${fontSize}px`;
    document.body.append(s);
    const w = s.getBoundingClientRect().width / 20;
    s.remove();
    return w;
  }

  function dimensionner() {
    const wrap = $('plateau-wrap');
    const w = wrap.clientWidth - 110; // marge pour le cadre décoratif
    const h = wrap.clientHeight - 110;
    const T0 = Math.max(20, Math.min(80, Math.floor(Math.min(w / S.cols, h / S.rows))));
    const fs = T0 / ratioCh;
    const T = mesurerCh(fs); // la tuile vaut exactement l'avance d'un caractère
    const pl = $('plateau');
    pl.style.setProperty('--t', T + 'px');
    pl.style.setProperty('--fs', fs + 'px');
    pl.style.setProperty('--cols', S.cols);
    pl.style.setProperty('--rows', S.rows);
  }

  /* ---------- Niveaux ---------- */
  PG.charger = function (i, { sansCarte = false } = {}) {
    S.i = i;
    S.chargement = (S.chargement || 0) + 1; // invalide une carte de victoire encore en attente
    const tpl = PG.NIVEAUX[i];
    const niv = document.createElement('section');
    niv.className = 'niveau';
    niv.append(tpl.content.cloneNode(true));
    if (S.niveau) S.niveau.replaceWith(niv);
    else $('plateau').insertBefore(niv, $('calque-ui'));
    S.niveau = niv;

    const { terrain, rows, cols, depart } = PG.lireTerrain(niv);
    Object.assign(S, {
      terrain,
      rows,
      cols,
      px: depart.x,
      py: depart.y,
      dir: 'bas',
      coups: 0,
      historique: [],
      gagne: false,
      par: parseInt(tpl.dataset.par || '0', 10),
    });
    S.charge.replaceChildren();
    $('pingu').classList.remove('decolle');
    // Le joueur ne contrôle que Pingu : pas de focus ni de clic sur les éléments du niveau.
    niv.querySelectorAll('button, input, summary').forEach((e) => (e.tabIndex = -1));
    // texte affiché par .mot::after (le vrai texte sert à la mise en page)
    niv.querySelectorAll('.mot').forEach((m) => (m.dataset.t = m.textContent.trim()));

    PG.dessinerTerrain(S);
    dimensionner();
    S.monde = PG.scanner(S);
    S.depart = PG.snapshot(S);
    PG.oublierArbre();
    PG.rendre(S, 0);
    PG.entreePlateau();

    $('lieu').textContent = `Jour ${i + 1} · ${tpl.dataset.lieu}`;
    $('nom-niveau').textContent = tpl.dataset.titre;
    PG.bot(tpl.dataset.bot || '');
    if (!sansCarte) {
      PG.carte(
        S,
        // dataset.bot contient « <ul> » en clair : on le formate (échappé), jamais en HTML brut
        `<p class="sur">Jour ${i + 1} · ${PG.formater(tpl.dataset.lieu)}</p>
         <h1>${PG.formater(tpl.dataset.titre)}</h1><p>${PG.formater(tpl.dataset.bot || '')}</p>`,
        () => PG.fermerCarte(S)
      );
    } else {
      $('carte').hidden = true;
      S.mode = 'jeu';
    }
  };

  PG.victoire = function () {
    if (S.gagne) return;
    S.gagne = true;
    ecrireProgres(S.i + 1);
    const cubes = S.coups <= S.par ? 3 : S.coups <= Math.ceil(S.par * 1.5) ? 2 : 1;
    const glacons = '<i class="glacon"></i>'.repeat(cubes) + '<i class="glacon eteint"></i>'.repeat(3 - cubes);
    $('pingu').classList.add('decolle');
    const dernier = S.i === PG.NIVEAUX.length - 1;
    const chargement = S.chargement;
    setTimeout(
      () =>
        chargement === S.chargement &&
        PG.carte(
          S,
          `<p class="sur">Extraction réussie</p><h1>${dernier ? 'Mission accomplie !' : 'Pingu est à l’abri'}</h1>
           <p class="glacons">${glacons}</p>
           <p>${S.coups} coups · par ${S.par}${cubes === 3 ? ' — Pingu reste bien au frais.' : ' — un peu chaud, tout ça.'}</p>
           ${dernier ? '<p>Pingu a pris la page. Merci pour l’expédition !</p>' : ''}`,
          () => {
            $('pingu').classList.remove('decolle');
            if (dernier) PG.ouvrirMenu();
            else PG.charger(S.i + 1);
          }
        ),
      450
    );
  };

  document.addEventListener(
    'submit',
    (e) => {
      e.preventDefault(); // pas de navigation : la soumission EST la fin du niveau
      if (e.target.id === 'extraction') PG.victoire();
    },
    true
  );

  /* ---------- Exécution d'une commande ---------- */
  PG.agir = function (cmd) {
    if (S.gagne) return 0;
    let r = {};
    let duree = 90;
    if (cmd.aller) {
      const m = PG.deplacer(S, cmd.aller);
      if (m.bump) {
        PG.bump();
        duree = 80;
      } else {
        PG.rendre(S, m.cases, true);
        duree = 95 * m.cases;
        return duree;
      }
    } else if (cmd.tourner) {
      S.dir = cmd.tourner;
    } else if (cmd.prendre) {
      r = S.charge.firstElementChild ? PG.poser(S) : PG.prendre(S);
      duree = 200;
    } else if (cmd.utiliser) {
      r = PG.utiliser(S);
      duree = 200;
    } else if (cmd.annuler) {
      const snap = S.historique.pop();
      if (snap) {
        PG.restaurer(S, snap);
        r = { msg: 'Annulé.' };
      }
    } else if (cmd.recommencer) {
      PG.restaurer(S, S.depart);
      S.historique = [];
      r = { msg: 'Niveau recommencé.' };
    }
    if (r.refus) {
      PG.bot(r.refus, 'refus');
      PG.secouer();
    } else if (r.msg) {
      PG.bot(r.msg);
    }
    PG.rendre(S, cmd.aller ? 0 : 1);
    return duree;
  };

  // Pour les tests et le débogage : PG.exec("RRDT lT E") — majuscules = aller,
  // minuscules = se tourner, T = prendre/poser, E = utiliser, Z = annuler.
  PG.exec = function (suite) {
    const D = { U: 'haut', D: 'bas', L: 'gauche', R: 'droite' };
    for (const c of suite.replace(/\s/g, '')) {
      if (D[c]) PG.agir({ aller: D[c] });
      else if (D[c.toUpperCase()]) PG.agir({ tourner: D[c.toUpperCase()] });
      else if (c === 'T') PG.agir({ prendre: true });
      else if (c === 'E') PG.agir({ utiliser: true });
      else if (c === 'Z') PG.agir({ annuler: true });
    }
    return { gagne: S.gagne, coups: S.coups, x: S.px, y: S.py, bot: $('bot').textContent };
  };

  /* ---------- Clavier (QWERTY et AZERTY via event.code) ---------- */
  const TOUCHES = {
    ArrowUp: 'haut', KeyW: 'haut',
    ArrowDown: 'bas', KeyS: 'bas',
    ArrowLeft: 'gauche', KeyA: 'gauche',
    ArrowRight: 'droite', KeyD: 'droite',
  };

  function planifier(cmd) {
    const maintenant = performance.now();
    if (maintenant < S.occupe) {
      S.tampon = cmd; // une seule commande en attente
      return;
    }
    S.occupe = maintenant + PG.agir(cmd);
    setTimeout(() => {
      const t = S.tampon;
      S.tampon = null;
      if (t && S.mode === 'jeu') planifier(t);
    }, Math.max(0, S.occupe - maintenant));
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (S.mode === 'menu') {
      if (e.code === 'Escape') PG.fermerMenu();
      return;
    }
    if (S.mode === 'carte') {
      if (['Enter', 'NumpadEnter', 'Space'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat && S.suite) S.suite();
      }
      return;
    }
    let cmd = null;
    const dir = TOUCHES[e.code];
    if (dir) cmd = e.shiftKey ? { tourner: dir } : { aller: dir };
    else if (e.code === 'Space') cmd = { prendre: true };
    else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter') cmd = { utiliser: true };
    else if (e.code === 'Backspace' || e.code === 'KeyU') cmd = { annuler: true };
    else if (e.code === 'KeyR') cmd = { recommencer: true };
    else if (e.code === 'KeyI') {
      e.preventDefault();
      PG.basculerTablette();
      return;
    }
    else if (e.code === 'Escape') {
      e.preventDefault();
      PG.ouvrirMenu();
      return;
    }
    if (!cmd) return;
    e.preventDefault();
    if ((cmd.prendre || cmd.utiliser || cmd.recommencer) && e.repeat) return;
    planifier(cmd);
  });

  /* ---------- Menu des niveaux ---------- */
  PG.ouvrirMenu = function () {
    const items = PG.NIVEAUX.map((t, i) => {
      const ok = debloque(i);
      return `<li style="--i:${i}"><button type="button" data-i="${i}" ${ok ? '' : 'disabled'}>
        <span>${i + 1}. ${PG.formater(t.dataset.titre)}</span><small>${ok ? PG.formater(t.dataset.lieu) : 'verrouillé'}</small></button></li>`;
    }).join('');
    const c = $('carte');
    c.innerHTML = `<div class="carte-corps menu"><h1>Carnet d’expédition</h1><ol class="niveaux">${items}</ol>
      <p class="continuer">Échap pour revenir</p></div>`;
    c.hidden = false;
    S.mode = 'menu';
    const b = c.querySelector(`button[data-i="${S.i}"]`) || c.querySelector('button:not([disabled])');
    if (b) b.focus();
  };
  PG.fermerMenu = function () {
    $('carte').hidden = true;
    S.mode = 'jeu';
  };
  $('carte').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (b) PG.charger(+b.dataset.i);
  });
  $('bouton-menu').addEventListener('click', (e) => {
    e.currentTarget.blur();
    PG.ouvrirMenu();
  });

  /* ---------- Tablette de terrain : afficher / masquer ---------- */
  PG.basculerTablette = function (visible = document.body.classList.contains('sans-tablette')) {
    document.body.classList.toggle('sans-tablette', !visible);
    const b = $('bouton-tablette');
    b.setAttribute('aria-pressed', String(visible));
    b.title = (visible ? 'Masquer' : 'Afficher') + ' la tablette de terrain (I)';
    try {
      localStorage.setItem('pingu-tablette', visible ? '1' : '0');
    } catch {}
  };
  $('bouton-tablette').addEventListener('click', (e) => {
    PG.basculerTablette();
    e.currentTarget.blur(); // sinon Espace/Entrée réactiveraient le bouton au lieu de jouer
  });
  try {
    if (localStorage.getItem('pingu-tablette') === '0') PG.basculerTablette(false);
  } catch {}

  /* ---------- Démarrage ---------- */
  // La zone de jeu change de taille (fenêtre, tablette masquée…) : on recalcule les tuiles
  // une fois la taille stabilisée, puis on re-scanne le DOM.
  let attenteTaille;
  new ResizeObserver(() => {
    clearTimeout(attenteTaille);
    attenteTaille = setTimeout(() => {
      if (!S.niveau) return;
      dimensionner();
      S.monde = PG.scanner(S);
      PG.rendre(S, 0);
    }, 120);
  }).observe($('plateau-wrap'));

  async function demarrer() {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    ratioCh = mesurerCh(100) / 100;
    const demande = parseInt(params.get('niveau') || '0', 10) - 1;
    const i = demande >= 0 && demande < PG.NIVEAUX.length && debloque(demande)
      ? demande
      : Math.min(lireProgres(), PG.NIVEAUX.length - 1);
    PG.charger(i, { sansCarte: params.has('direct') });
    PG.pret = true;
  }
  demarrer();
})();
