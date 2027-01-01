# Notifications My Eleven

## Fonctionnement
- Les messages du staff créent une notification pour les joueuses.
- Les messages des joueuses créent une notification pour le staff.
- Un nouvel entraînement ou une modification importante crée une notification pour les joueuses.
- Une nouvelle annonce crée une notification pour les joueuses.
- À H-24, seules les joueuses sans ligne de présence reçoivent un rappel individuel.
- À H-2, le staff reçoit un bilan collectif : nombre de joueuses ayant répondu « Présente », nombre de réponses manquantes, ou « Tout le monde a répondu », puis « Bonne séance ! ».
- Les statuts « Absente » et « Excusée » sont des réponses et ne sont donc pas comptés comme manquants.
- Le staff ne reçoit jamais de notification individuelle sur une joueuse qui n'a pas répondu.

## Installation
1. Ouvrir Supabase > SQL Editor.
2. Copier et exécuter le contenu de `supabase/migrations/202701010010_my11_notifications.sql`.
3. Vérifier que la table `my11_notifications` existe.
4. Vérifier que le job `my11-training-reminders` est présent dans `cron.job` (Extensions > Cron / SQL Editor).

La migration tente de créer automatiquement le job pg_cron toutes les 5 minutes. Si l'extension pg_cron n'est pas activée ou si le projet refuse sa création, activer pg_cron dans Supabase puis programmer `select public.my11_process_training_reminders();` toutes les 5 minutes avec Supabase Cron.

## Déploiement
- Le centre de notifications est intégré dans `App.jsx`.
- Les notifications sont visibles dans l'application et le compteur se rafraîchit toutes les 30 secondes.
- Les événements et rappels sont générés côté base de données. Le navigateur n'a pas besoin de rester ouvert pour que le cron crée les notifications.
- Les notifications push natives (bannières téléphone/ordinateur lorsque l'application est fermée) ne sont pas incluses dans cette première version.

## Contrôles
- Vérifier l'heure et la date des séances : elles sont interprétées dans le fuseau `Europe/Brussels`.
- Faire un test sur une séance de test à venir : le rappel H-24 est créé uniquement pour les joueuses sans statut.
- Le bilan H-2 compte comme réponses les statuts Présente, Absente et Excusée.
