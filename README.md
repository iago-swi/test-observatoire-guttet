# [test] Observatoire de Guttet

L'Observatoire de Guttet est un observatoire public **fictif**, situé à Lätzi Tolu, au bord de l'étang de Guttet, en Valais. Ce dépôt est un essai : il montre ce que donne un site de plusieurs pages, en trois langues, construit avec Claude Code et le modèle d'images Nano Banana 3.

L'observatoire, son télescope, ses tarifs et ses horaires sont inventés. Les formulaires n'envoient rien. Le lieu, lui, existe : Lätzi Tolu est un point de vue au-dessus du village de Guttet.

## Ce que contient le dépôt

| Dossier | Contenu |
|---|---|
| `site/` | Le site. C'est le seul dossier à mettre en ligne. |
| `site/fr/`, `site/de/`, `site/en/` | Les mêmes quatre pages dans chaque langue : l'accueil (`index.html`), les soirées publiques (`nights.html`), la location de matériel (`equipment.html`) et l'accès (`access.html`). |
| `site/css/`, `site/js/`, `site/images/`, `site/fonts/` | La feuille de style, les scripts, les images réduites et les polices, communs aux trois langues. |
| `assets/generated/images/` | Les 26 images originales en pleine taille : 15 plans pour les tableaux de l'accueil et 11 images de matériel. |

Le rangement des dossiers est décrit dans [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md).

## Voir le site sur son ordinateur

Tout est en HTML, CSS et JavaScript, sans étape de construction. Lancer un petit serveur sur le dossier `site/` :

```
python -m http.server 8124 --directory site
```

puis ouvrir `http://localhost:8124/`. La page d'entrée envoie vers la langue du navigateur.

## Comment le site est fait

- **L'accueil** est une scène fixe pilotée par le défilement. Chaque tableau est fait de deux ou trois images superposées (le fond, un plan moyen, un premier plan) qui bougent à des vitesses différentes. Les transitions se font derrière un objet opaque qui traverse l'écran, jamais par un fondu entre deux photos.
- **Les pages intérieures** reprennent une photo de l'accueil en plein cadre ; elle s'assombrit au défilement et le texte continue par-dessus.
- **Les textes** sont écrits directement dans les pages de chaque langue. Seules les phrases que les scripts composent (dates, phases de la Lune, remarques du compositeur de matériel) sont dans `site/js/i18n.js`.
- **Le matériel**, ses prix et les chiffres qui servent aux calculs sont dans `site/js/gear.js`.
- **Les polices** (Archivo et JetBrains Mono, sous licence SIL Open Font) sont dans `site/fonts/` : le site ne charge rien depuis un autre serveur.

## À savoir avant de réutiliser quoi que ce soit

- Les images des tableaux sont générées avec Nano Banana 3. Le sommet de la couverture ressemble au Cervin, qu'on ne voit pas depuis Guttet.
- Les images du matériel sont elles aussi générées, en prenant pour modèle les photos officielles des fabricants, dont elles sont très proches. Les marques et les noms de produits appartiennent à leurs propriétaires (ZWO, William Optics, Sky-Watcher, Celestron). Pour un usage réel, il faut l'accord des marques ou ses propres photos.
- Les données techniques ont été vérifiées sur les sites des fabricants quand c'était possible ; quelques poids viennent de revendeurs.
- Les prix de location sont des propositions, fixées à environ 4 % du prix neuf par nuit.
- Le plan d'accès est un schéma dessiné à la main d'après la position du lieu ; ce n'est pas une carte à l'échelle.

## Versions

Le projet porte un seul numéro de version, au format MAJEUR.MINEUR.CORRECTIF. Chaque version a une entrée dans [CHANGELOG.md](CHANGELOG.md), une étiquette `vX.Y.Z` et une publication GitHub. Les changements passent par une demande de fusion ; les changements de documentation seule ne créent pas de version.

Le numéro figure dans le pied de chaque page de `site/fr/`, `site/de/` et `site/en/`, sous la forme « Observatoire de Guttet vX.Y.Z, AAAA » (« Sternwarte Guttet » en allemand, « Guttet Observatory » en anglais). À chaque version, il se change dans les douze pages.
