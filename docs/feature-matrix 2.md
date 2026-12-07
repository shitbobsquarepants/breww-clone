# Feature Matrix — Breww Clone


## Recipes (Recettes)

| Fonctionnalité | État | Commentaire |
|---|---|---|
| Liste des recettes | ⚠️ Partiel | Onglet créé mais vide, besoin connexion API |
| Création recette | ⚠️ Partiel | Formel existe, données mock |
| Versionnage | ✅Implémenté | createRecipeVersion avec version incrémentée |
| Ajustement houblons alpha acide | ⚠️ Partiel | Selon UI_SPEC.md, à vérifier |
| Pertes attendues | ❌ Absent | Champ manquant entity |
| Stages/étapes dupliquables | ⚠️ Partiel | "Implémentée" en gris dans PROGRESS.md |
| Cycle de vie (draft/active/obsolete/archived) | ❌ Non finalisé | suppression/marquage "obsolète" non fini |

## Batches (Brassins)

| Fonctionnalité | État | Commentaire |
|---|---|---|
| Liste des brassins | ⚠️ Partiel | Données Mock, besoin API réelle |
| Création brassin | ⚠️ Partiel | Status planned, validation DTO manquante |
| Démarrage brassin | ⚠️ Partiel | Logique serveur ok, workflow complet à tester |

## Vessels (Cuves)

| Fonctionnalité | État | Commentaire |

## Containers (Fûts/Conditionnements)

| Fonctionnalité | État | Commentaire |

## Readings (Relevés)

| Fonctionnalité | État | Commentaire |

## Alertes (Alertes)

| Fonctionnalité | État | Commentaire |

## Customers (Clients)

| Fonctionnalité | État | Commentaire |

## Finance (Finance)

| Fonctionnalité | État | Commentaire |

## Auth (Authentification)

| Fonctionnalité | État | Commentaire |
|---|---|---|
| Login JWT comtenant_id | ✅ Connecté | POST /api/v1/auth/login avec JWT + tenantId |
| RBAC roles (owner, brewer, sales, etc.) | ✅ Connecté | Guards et décorateurs actifs |
| 2FA TOTP | ⚠️ Partiel | Framework otplib existant, UI non connecté |
| Session & déconnexion | ✅ Connecté | sessionStorage, redirection /login |
|---|---|---|
| BatchCost moving average | ✅ Connecté | 13 endpoints dont batch-cost |
| Tax engine (TVA EU/France) | ✅ Connecté | Taux par pays, catégorie |
| Duty engine (France/EU) | ✅ Connecté | Taux France/EU (pas UK) |
| Profitability analysis | ✅ Connecté | Métriques et rapports |
|---|---|---|
| CRUD clients avec hierarchy | ✅ Connecté | GET/POST /api/v1/customers fonctionne |
| Mother/child company | ✅ Connecté | parentCustomerId, isMotherCompany |
|---|---|---|
| Badge compteur rouge | ✅ Connecté | Affiche compteur relevés hors seuil |
| Tableau relevés hors seuil | ⚠️ Partiel | Affiché mais seuils non configurables |
| Seuils configurables | ❌ Absent | Non implémenté côté API/UI |
|---|---|---|
| Saisir relevé (SG, pH, temp) | ✅ Connecté | Tuile avec cases, bouton "Saisir" |
| Cases faites/non faites | ⚠️ Partiel | UI only, pas validation serveur |
| Badge statut (rouge/bleu/ambre/vert/gris) | ✅ Connecté | Logique couleur implémentée |
| Champs manquants (pression, adjonctions, dry hop, diacétyle) | ❌ Absent | Non dans entity ni UI |
|---|---|---|
| Liste conteneurs | ⚠️ Partiel | Non affiché dashboard, API OK |
| Scan QR/RFID | ❌ Absent | Fonctionnalité non implémentée |
| Consignes (deposit) | ❌ Absent | Non implémenté |
|---|---|---|
| Liste des cuves | ✅ Connecté | GET /production/vessels renvoie données réelles |
| Création cuve | ✅ Connecté | POST /production/vessels fonctionne |
| Statut cuve (available/occupied) | ✅ Connecté | Badge couleur selon status |
| Conflit vessel | ⚠️ Service existe | checkVesselConflict pas appelé UI |
| Brew sheet étapes cochables | ⚠️ Partiel | Étapes en Mode Mock, stock non consommé |
| Terminer action + avertissement | ⚠️ UI only | Warning côté UI pas de validation serveur |
| Relevés fermentation/post-fermentation | ⚠️ Partiel | SG/pH/temp ok, manque pression/adhonctions/dry hop/diacétyle |
| Passage relevés → analyse | ❌ Absent | Non connecté dashboard |
| Import BeerXML | ❌ Absent | À créer service DTO route interface |
| Export BeerXML | ❌ Absent | À créer service DTO route interface |
Legend: ✅ = Implemented & connected, ⚠️ = Partial, ❌ = Absent, MOCK = Hardcoded data, ⛔ = Blocked
