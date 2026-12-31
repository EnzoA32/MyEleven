# My Eleven — Architecture de navigation hybride v3

## Principe
La navigation est organisée par grands espaces métier, et non par une liste plate de fonctionnalités. La sidebar conserve le bleu nuit officiel de la marque (#071F35) avec le cyan lumineux (#00A6E2) pour les états actifs.

## Navigation coach
- **Accueil** — tableau de bord et priorités.
- **Préparer & suivre** — Matchs, Calendrier.
- **Gérer l'effectif** — Effectif, Présences, Mon profil.
- **Faire progresser** — Statistiques, Séances, Préparation physique, Défis.
- **Vie du groupe** — Actualités, Objectif collectif, Absences.
- **Espace club** — Paramètres.

## Navigation joueur
- **Accueil** — tableau de bord personnel.
- **Matchs & rendez-vous** — Matchs, Calendrier.
- **Ma progression** — Ma progression, Préparation physique, Défis.
- **Vie du groupe** — Actualités, Objectif collectif, Mes disponibilités.

## Interaction sidebar
- Accueil est un accès direct.
- Les autres espaces sont des groupes repliables.
- Le groupe contenant la page active s'ouvre automatiquement.
- Un seul groupe peut être ouvert à la fois.
- Les sous-pages conservent leurs identifiants internes existants afin de préserver les composants, données et permissions.
- La navigation mobile conserve les raccourcis principaux en barre inférieure et les autres destinations dans le menu.

## Parcours clés
### Préparer un match
Accueil → Matchs → sélectionner un match → convocation → composition → sauvegarder/publier → suivi du résultat.
La convocation et la composition restent des étapes du contexte match, pas des modules indépendants dans le menu principal.

### Organiser la semaine
Accueil → Calendrier → consulter les séances et matchs → ouvrir une séance → gérer les présences.
Le module Présences reste accessible dans Gérer l'effectif pour les suivis globaux.

### Suivre les joueurs
Gérer l'effectif → Effectif → fiche joueur → statistiques / progression.
Faire progresser regroupe les outils de suivi collectif et individuel.

## Périmètre technique
Cette itération modifie les libellés, les groupes et l'interaction de navigation côté interface. Elle réutilise les identifiants de pages existants. Aucun changement de schéma Supabase ni de politique d'accès n'est requis. Les vues de détail et les parcours internes des pages restent à approfondir dans les prochaines itérations.

## À valider
- Contrôle visuel sur desktop et mobile.
- Vérification des pages coach/joueur.
- Vérification des groupes qui contiennent des destinations conditionnelles.
- Vérification du build Vite et du déploiement Preview.
