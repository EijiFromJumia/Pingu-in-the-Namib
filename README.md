# Le pingouin prend la page !

Jeu de puzzle en vue de dessus pour **KPS (Kernel Panic Systems, ESIEA Paris)** — Nuit de l'Info, thème
*Expédition scientifique extrême dans le désert du Namib*.

Pingu, le pingouin de KPS, doit rejoindre la piste d'extraction de chaque niveau. Le niveau **est** une page
HTML : les murs sont des `<li>`, des mots d'un `<p>`, des `<td>`… et c'est en modifiant la structure du DOM
(retirer, insérer, ouvrir un `<details>`) que la mise en page se recalcule (*reflow*) et ouvre — ou ferme — le
chemin.

## Lancer le jeu

HTML/CSS/JS natifs, sans dépendance ni build. Ouvrez simplement `index.html`, ou servez le dossier :

```bash
python3 -m http.server   # puis http://localhost:8000
```

Paramètres d'URL utiles : `?dev` (tous les niveaux débloqués), `?niveau=7` (aller au niveau 7),
`?direct` (sans carte de titre).

## Contrôles

| Touche | Action |
|---|---|
| Flèches / ZQSD (AZERTY) / WASD | se déplacer |
| Maj + direction | se tourner sans avancer |
| Espace | prendre / poser — poser **insère avant** l'élément visé |
| E / Entrée | utiliser (`<summary>`, `<button>`, capteur, piste) |
| U / Retour arrière | annuler |
| R | recommencer |
| I | masquer / afficher la tablette de terrain |
| Échap | carnet des niveaux |

## Les mécaniques HTML

| Élément | Rôle | Comportement réel du navigateur | Règle ajoutée par le jeu |
|---|---|---|---|
| `<ul>` / `<li>` | rail de caisses | flux de blocs : retirer un `<li>` fait remonter les suivants, en insérer un les pousse | capacité = taille de la zone ; `.ancre` = insoulevable |
| `<p>` / `<span>` | murs de texte | vrai retour à la ligne ; la hauteur du `<p>` dépend du nombre de lignes | 1 caractère = 1 tuile (monospace) ; mots gravés fixes |
| `<details>` / `<summary>` | équipement dépliable | ouverture/fermeture natives ; contenu fermé non rendu ; contenu ouvert pousse ses voisins | ranger dans un `<details>` fermé = taille nulle |
| `<button commandfor command>` | console à distance | l'API Invoker Commands envoie un événement `command` à la cible | `--basculer` ouvre/ferme le `<details>` ciblé |
| `<form>` + `<input required form="…">` | piste d'extraction et capteurs | validation native (`checkValidity`, `requestSubmit`, `:invalid`) | — |
| `<table>` / `<td colspan>` | échafaudage au-dessus d'une crevasse | une rangée plus courte laisse un vide ; `colspan` élargit une planche | les `<td>` sont du sol praticable |

Trois principes :

1. **Un élément se comporte selon son parent.** Une caisse sur le sable est positionnée en coordonnées ; dans
   un `<ul>`, elle suit le flux ; dans un `<details>` fermé, elle n'occupe rien ; portée, elle est enfant de
   `#pingu`.
2. **Ce qui est ancré ne bouge que par le reflow.**
3. **La mise en page doit rester légale** : si un reflow écrase Pingu, le fait tomber, fait déborder une zone
   ou superpose deux objets, il est annulé avant d'être affiché.

## Architecture

```
index.html        page + 12 niveaux en <template>
css/jeu.css       styles et placeholders dessinés en CSS
js/assets.js      branchement des PNG (null = placeholder)
js/monde.js       terrain, scan DOM → grille, règles de validité
js/actions.js     déplacer / prendre / poser / utiliser, transactions, annulation
js/rendu.js       terrain, Pingu, animations FLIP, surbrillance DevTools, tablette (arbre DOM), KPS-Bot
js/jeu.js         état, chargement des niveaux, clavier, progression
tests/solutions.py  joue la solution de chaque niveau dans Chromium headless
```

- **Le DOM est la source de vérité** de la structure. Une action structurelle = une *transaction* :
  snapshot (`cloneNode`) → vraie mutation du DOM → **une** mesure (`getBoundingClientRect`) convertie en
  tuiles → validation → validation ou retour arrière avant l'affichage.
- **Déplacements et collisions** se font uniquement sur la grille issue du dernier scan : on ne mesure
  jamais la mise en page à chaque image.
- **L'animation est purement décorative** (FLIP via Web Animations API) : la logique est déjà validée quand
  les éléments glissent.
- **Annuler = restaurer le HTML** d'avant (`cloneNode` conserve `open`, `checked`, etc.).
- **Texte** : la police monospace est dimensionnée pour que `1ch` = 1 tuile ; les lettres visibles sont
  redessinées par `.mot::after` en plus petit.

## Créer un niveau

```html
<template id="niveau-13" data-titre="Titre" data-lieu="Lieu" data-par="20" data-bot="Message de KPS-Bot">
  <pre class="terrain">
##########
#P....=..#
##########
  </pre>
  <!-- placement en tuiles -->
  <div class="caisse libre" style="--x:3; --y:1"></div>
  <!-- zone de flux : --zw / --zh en tuiles ; .h = flux horizontal -->
  <ul class="zone h" style="--x:4; --y:1; --zw:3; --zh:1"><li><div class="rocher ancre"></div></li></ul>
  <form id="extraction" class="extraction" style="--x:8; --y:1"><button type="submit" class="decoller">Décoller</button></form>
</template>
```

Terrain : `#` roche · `.` sable · `=` dune (toboggan) · `~` crevasse · `P` départ.
Ajoutez la solution dans `tests/solutions.py` puis lancez `python3 tests/solutions.py`
(nécessite `pip install playwright`).

## Assets attendus (PNG)

Tant qu'un PNG manque, un placeholder CSS s'affiche. Pour en brancher un : déposez-le dans `assets/` puis
renseignez son chemin dans `js/assets.js`. Format conseillé : **128 × 128 px, fond transparent, vue de dessus**
(une tuile).

| Clé (`js/assets.js`) | Fichier suggéré | Contenu |
|---|---|---|
| `pingu_haut` / `_bas` / `_gauche` / `_droite` | `pingu_haut.png`… | Pingu vu de dessus, regard dans chaque direction |
| `pingu_glisse` | `pingu_glisse.png` | Pingu à plat ventre (sur les dunes) — optionnel |
| `sable` · `dune` · `roche` · `crevasse` | `sable.png`… | tuiles de terrain raccordables (opaques) |
| `caisse` | `caisse.png` | caisse de ravitaillement (eau) |
| `rocher` | `rocher.png` | rocher ancré |
| `epave` | `epave.png` | segment d'épave, répété horizontalement |
| `mot` · `mot_grave` | `mot.png`, `mot_grave.png` | texture de bloc de grès (mobile / gravé), répétée par lettre — sans lettre dessus |
| `tente` · `tente_ouverte` | `tente.png`… | le `<summary>` : console/sac fermé et ouvert |
| `toile` · `pont` · `planche` | `toile.png`… | segment de toile de tente, de pont télescopique, planche d'échafaudage |
| `console` | `console.png` | console de commande (bouton) |
| `capteur` · `capteur_actif` | `capteur.png`… | capteur éteint / activé |
| `piste` | `piste.png` | piste d'extraction (drone / hélipad) |
| `glacon` | `glacon.png` | glaçon du score (64 × 64 suffit) |
| `kps_bot` | `kps_bot.png` | avatar de KPS-Bot (80 × 80) |
