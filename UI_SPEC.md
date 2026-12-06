# UI_SPEC.md — Spécification UI du clone (basée sur la doc publique de Breww)

> Source de vérité pour toute l'UI. On imite l'ergonomie et les concepts,
pas les textes, le logo ni le nom. Aucune donnée en dur côté client.

## 1. Navigation globale
- Modules : Production, Stock, Ventes, Livraisons, Containers, Finance,
  Dashboard, Paramètres. Sidebar gauche + onglets contextuels par dashboard.
- Onglets de site en haut quand plusieurs sites.
- Les permissions pilotent l'AFFICHAGE des boutons, pas seulement l'accès.
## 3. Badges de statut des relevés (palette exacte)
| Statut | Couleur | Signification |
|---|---|---|
| En retard | rouge | échéance passée, relevés manquants |
| En cours | bleu | dus aujourd'hui, partiellement faits |
| À faire | ambre | dus aujourd'hui, rien de fait |
| Fait | vert | tous les relevés de la fenêtre faits |
| Pas dû | gris | planifiés mais rien d'échu |
| Désactivé | gris | relevés off pour cette cuve |

## 4. Dashboard Production — onglets
| Onglet | Contenu |
|---|---|
| Vue d'ensemble | Cuves groupées (systèmes de brassage, cuves primaires, secondaires), clic sur cuve → panneau de données clés ; brassins en cours avec LA PROCHAINE ÉTAPE affichée (déduite des actions cochées de la brew sheet) |
| Brassins | Liste des brassins en cours avec snapshots (jour de fermentation, dernière SG, volume, cuve), filtres par statut |
| Relevés | Une TUILE par cuve remplie : cuve, brassin, planning en langage naturel, coches par relevé fait/manquant, ligne « Encore nécessaire », badge de statut, bouton « Saisir le relevé » (SG, pH, temp, pression, adjonctions, dry hop, diacétyle) |
| Transferts | Transferts planifiés du jour (source → destination, approbations pré/post : Approuvé vert / En attente ambre / N/A gris), non planifiés du jour, aperçu demain, récap 14 jours, badge compteur d'incomplets, « Assigné à » |
| Conditionnements | Conditionnements prévus aujourd'hui/demain + approbations |
| CIP & maintenance | Enregistrements dus, sélectionnables pour complétion |
| Alertes | Badge compteur rouge ; tableau des relevés hors seuil (brassin, étape, tour, variable, mesuré vs cible, écart), lien vers le brassin |

## 5. Visualisation des cuves
- Groupes : systèmes de brassage primaires, cuves primaires, secondaires.
- Clic cuve → détail. Option plan d'étage (v2) : canvas + glisser-déposer,
  formes (rectangles/lignes/cercles/texte) DERRIÈRE les cuves, image de fond
  (scan de la brasserie), snap-to-grid, badge « Modifications non enregistrées »,
  sidebar « cuves non placées », un plan par site.
- Statut de cuve = icône + couleur configurable, visible sur le dashboard.

## 6. Brassins — concepts
- Statuts : Planifié → Brassage (tag « En cours ») → Fermentation → Conditionné → Archivé.
- TURNS multiples : Turn 1, Turn 2… affichés dans la brew sheet.
- Vessel plans : choix des cuves à la création (fermenteur(s) → cuve de garde),
  multi-cuve si volume > capacité ; transferts avec approbation pré/post.
- Coûts utilities affectés au brassin ; traçabilité ingrédient → produit fini.

## 7. Brew sheet (cœur du jour de brassage)
- Onglets par étape de la recette (Empâtage, Ébullition, Collecte…) + bascule
  « Étapes post-brassage » (Fermentation, Garde).
- Ligne d'action « Ajouter » par ingrédient : consomme le stock (allocation auto
  au démarrage ou ajout manuel).
- Case « Terminé » par action ; avertissement « Marqué comme terminé sans
  utiliser de stock » si on coche sans consommation.
- « Terminer toutes les actions » par étape : liste par type avec compteurs,
  décochable type par type.
- Les relevés fermentation/post-fermentation alimentent l'onglet « Analyse »
  du brassin. Comparaison cible vs réel colorée.

## 8. Recettes
- Étapes/stages dupliquables d'une recette à l'autre ; volumes recette vs
  brassin avec pertes attendues.
- Ajustement automatique des houblons par alpha acide du lot utilisé.
- Pre-brew stock check : vérifie le stock futur contre les brassins planifiés
  et génère les bons de commande.
- Cycle de vie : suppression OU marquage « obsolète » (si utilisée) ;
  remplacement en masse d'un ingrédient ; import/export BeerXML.

## 9. Containers (fûts, casks, smallpack)
- Types définissables, capacité brute vs capacité TAXABLE séparées (accise).
- Un type peut réserver des articles de stock à chaque conditionnement,
  confirmé à l'opérateur.
- Smallpack à l'unité de base (« Canette 330ml ») ; le pack (24 canettes) est
  un Produit composé. Formats de multipack réutilisables (plateau 24,
  clip strip 6), synchronisés sur les produits liés.
- Tracking individuel : localisation (chez quel client, à la brasserie,
  affecté à quelle commande), étiquettes code-barres, scan.
- Owned vs Rented/Non-retournables ; upl/ullage (collecte vides et pertes) ;
  cautions (consignes).

## 10. Checklist de conception (règles transversales)
1. Sidebar + onglets contextuels.
2. Badges pleine couleur + résumé en langage naturel.
3. Tuile de cuve : nom, brassin, % remplissage, badge relevé, « Encore
  nécessaire », bouton d'action primaire.
4. Brew sheet à étapes cochables + bascule post-brassage.
5. Prochaine étape du brassin sur le dashboard, déduite des cases cochées.
6. Planning des cuves à la création du brassin + approbations de transfert.
7. Éditeur de plan d'étage (v2).
8. Turns multiples dès la modélisation du brassin.
9. Container types avec capacité taxable, smallpack unité de base.
10. Permissions qui pilotent l'affichage des boutons.
10. Français, ton direct et concret, statuts en mots.
"""
## 2. Design system
- Palette : fond crème/ivoire chaud (#faf7f0), surfaces blanches, denim/bleu
  profond (#2c4a6e) en primaire, accent bleu vif (liens/actions secondaires).
  Statuts pleine couleur : rouge #c0392b (en retard/alerte), bleu (en cours),
  ambre #d08a14 (à faire aujourd'hui), vert #4a7c3f (fait/ok), gris neutre (N/A).
- Dark mode : bascule manuelle + prefers-color-scheme, fond sombre chaud.
- Typo : Inter ou équivalent, 14-15px, titres 20px.
- Cartes arrondies (10-12px), ombres légères, badges en pilule PLEINE couleur.
10. Français, ton direct et concret, statuts en mots.
- Copy française, directe, statuts en mots ("En retard", "3 relevés attendus
  aujourd'hui", "Libre le 12/12"), jamais de codes.