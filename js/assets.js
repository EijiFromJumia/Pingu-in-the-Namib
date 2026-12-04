/* assets.js — branchement des PNG.
 * Chaque clé vaut null tant que l'image n'existe pas : le jeu affiche alors un
 * placeholder dessiné en CSS. Pour brancher une image, déposez-la dans /assets
 * et remplacez null par son chemin, ex. caisse: 'assets/caisse.png'.
 * Aucune requête n'est faite pour les clés à null (pas d'erreurs 404). */
(() => {
  'use strict';
  const PG = (window.PG = window.PG || {});

  PG.ASSETS = {
    // Pingu, vu de dessus, une image par direction
    pingu_haut: 'assets/pingu_haut.png',
    pingu_bas: 'assets/pingu_bas.png',
    pingu_gauche: 'assets/pingu_gauche.png',
    pingu_droite: 'assets/pingu_droite.png',
    pingu_glisse: 'assets/pingu_glisse.png', // à plat ventre sur une dune (optionnel)

    // Terrain (tuiles carrées, raccordables)
    sable: 'assets/sable.png',
    dune: 'assets/dune.png',
    roche: 'assets/roche.png',
    crevasse: 'assets/crevasse.png',

    // Objets
    caisse: 'assets/caisse.png',
    rocher: 'assets/rocher.png',
    epave: 'assets/epave.png', // texture horizontale répétée
    mot: 'assets/mot.png', // texture de bloc de grès, répétée par lettre
    mot_grave: 'assets/mot_grave.png',
    tente: 'assets/tente.png', // <summary> fermé
    tente_ouverte: 'assets/tente_ouverte.png', // <summary> ouvert
    toile: 'assets/toile.png',
    pont: 'assets/pont.png',
    planche: 'assets/planche.png',
    console: 'assets/console.png',
    capteur: 'assets/capteur.png',
    capteur_actif: 'assets/capteur_actif.png',
    piste: 'assets/piste.png', // bouton d'extraction
    glacon: 'assets/glacon.png',
    kps_bot: 'assets/kps_bot.png',
  };

  const SEL = {
    pingu_haut: '#pingu[data-dir="haut"] .sprite',
    pingu_bas: '#pingu[data-dir="bas"] .sprite',
    pingu_gauche: '#pingu[data-dir="gauche"] .sprite',
    pingu_droite: '#pingu[data-dir="droite"] .sprite',
    pingu_glisse: '#pingu.glisse .sprite',
    sable: '.t-sable',
    dune: '.t-dune',
    roche: '.t-roche',
    crevasse: '.t-crevasse',
    caisse: '.caisse',
    rocher: '.rocher:not(.epave)',
    epave: '.epave',
    mot: '.mot',
    mot_grave: '.mot.ancre',
    tente: 'details > summary',
    tente_ouverte: 'details[open] > summary',
    toile: '.toile',
    pont: '.pont',
    planche: '.planche',
    console: '.console',
    capteur: '.capteur',
    capteur_actif: '.capteur:checked',
    piste: '.decoller',
    glacon: '.glacon',
    kps_bot: '.bot-avatar',
  };

  // Textures répétées plutôt qu'étirées
  const REPETE = {
    epave: 'repeat-x',
    mot: 'repeat-x',
    mot_grave: 'repeat-x',
  };

  const css = [];
  let pingu = false;
  for (const [cle, url] of Object.entries(PG.ASSETS)) {
    if (!url) continue;
    const s = SEL[cle];
    const taille = REPETE[cle] ? `left top / var(--t) 100% ${REPETE[cle]}` : 'center / 100% 100% no-repeat';
    css.push(
      `${s} { background: url("${url}") ${taille} !important; border: 0 !important; box-shadow: none !important; }`,
      // les lettres des mots sont dessinées par ::after : on les garde
      cle.startsWith('mot') ? '' : `${s}::before, ${s}::after { display: none !important; }`
    );
    if (cle.startsWith('pingu')) pingu = true;
  }
  if (pingu) css.push('#pingu .sprite { transform: none !important; border-radius: 0 !important; }');
  // L'image de glissade a la tête vers le bas : on la tourne selon la direction.
  if (PG.ASSETS.pingu_glisse) {
    css.push(
      '#pingu.glisse[data-dir="haut"] .sprite { transform: rotate(180deg) !important; }',
      '#pingu.glisse[data-dir="droite"] .sprite { transform: rotate(-90deg) !important; }',
      '#pingu.glisse[data-dir="gauche"] .sprite { transform: rotate(90deg) !important; }'
    );
  }
  const st = document.createElement('style');
  st.id = 'assets-png';
  st.textContent = css.join('\n');
  document.head.append(st);
})();
