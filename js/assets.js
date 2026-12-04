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
    pingu_haut: null,
    pingu_bas: null,
    pingu_gauche: null,
    pingu_droite: null,
    pingu_glisse: null, // à plat ventre sur une dune (optionnel)

    // Terrain (tuiles carrées, raccordables)
    sable: null,
    dune: null,
    roche: null,
    crevasse: null,

    // Objets
    caisse: null,
    rocher: null,
    epave: null, // texture horizontale répétée
    mot: null, // texture de bloc de grès, répétée par lettre
    mot_grave: null,
    tente: null, // <summary> fermé
    tente_ouverte: null, // <summary> ouvert
    toile: null,
    pont: null,
    planche: null,
    console: null,
    capteur: null,
    capteur_actif: null,
    piste: null, // bouton d'extraction
    glacon: null,
    kps_bot: null,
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
  const st = document.createElement('style');
  st.id = 'assets-png';
  st.textContent = css.join('\n');
  document.head.append(st);
})();
