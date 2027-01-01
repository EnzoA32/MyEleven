# Module Documents — mise en service

Le module ajoute :
- une bibliothèque de PDF partagés par toute l'équipe, avec épinglage ;
- des casiers privés par joueur ;
- les états « À compléter », « Complété par le club » et « Finalisé » ;
- une file coach triée par activité récente.

## 1. Appliquer la migration Supabase

Dans Supabase > SQL Editor, exécuter le contenu de :
`supabase/migrations/202701010005_player_document_lockers.sql`

La migration crée les tables de métadonnées et les clés privées de casier, active RLS sans accès direct aux tables et crée le bucket privé `my11-private-documents` (PDF uniquement, 15 Mo max).

## 2. Déployer l'Edge Function

Depuis la racine du dépôt, avec Supabase CLI connecté au bon projet :

```bash
supabase link --project-ref ofuaupksihcaalnlbavx
supabase functions deploy my11-documents
```

La fonction utilise les variables Supabase gérées côté Edge Function, notamment `SUPABASE_SERVICE_ROLE_KEY`. Ne jamais mettre cette clé dans le frontend ou dans Vercel.

## 3. Utilisation

- Le coach crée un dossier pour un joueur, puis génère un code personnel de casier.
- Le code personnel est affiché une seule fois : le transmettre directement au joueur. En cas de perte, en générer un nouveau (l'ancien est invalidé).
- Le joueur ouvre Documents, entre ce code et peut déposer son PDF.
- Le coach retrouve le dépôt dans « Documents à traiter », ajoute le document final et le dossier passe à « Finalisé ».
- Les PDF partagés par le coach sont accessibles à tous les membres disposant du code d'équipe.

## Sécurité

Les fichiers sont dans un bucket privé. Les tables et le bucket ne sont pas directement accessibles depuis le navigateur ; l'Edge Function vérifie le membre du staff ou le code individuel du casier, puis remet des URL signées de courte durée. Le code individuel est stocké sous forme de hash.

Les documents de mutuelle ou autres documents sensibles doivent être transmis uniquement aux personnes concernées. Prévoir une durée de conservation et supprimer les dossiers devenus inutiles.
