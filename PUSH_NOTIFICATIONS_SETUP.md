# Notifications push — My Eleven

Cette fonctionnalité complète les notifications in-app existantes. Les abonnements sont enregistrés par appareil et par destinataire (joueuse ou compte staff). Les notifications déjà créées restent visibles dans l'application ; les push sont envoyées uniquement aux appareils qui ont activé les notifications.

## 1. Appliquer la migration

Dans Supabase → SQL Editor, exécuter intégralement :

`supabase/migrations/202701010012_my11_web_push.sql`

La migration crée la table privée des abonnements et un trigger qui appelle la fonction Edge à chaque nouvelle ligne de `my11_notifications`. Elle utilise pg_net et Vault.

## 2. Générer les clés VAPID

Dans un terminal avec Node.js :

```powershell
npx --yes web-push generate-vapid-keys
```

Conserver les deux valeurs retournées :
- Public Key : exposée au navigateur via la variable Vite.
- Private Key : secret serveur uniquement. Ne jamais la mettre dans Git ou dans une variable `VITE_...`.

Générer également un secret de dispatch aléatoire :

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 3. Configurer Supabase

Depuis la racine du dépôt local, lier le projet si nécessaire puis enregistrer les secrets (remplacer les valeurs entre guillemets) :

```powershell
npx supabase link --project-ref ofuaupksihcaalnlbavx
npx supabase secrets set VAPID_PUBLIC_KEY="PUBLIC_KEY" VAPID_PRIVATE_KEY="PRIVATE_KEY" VAPID_SUBJECT="mailto:ADRESSE_EMAIL_DU_CLUB" MY11_PUSH_DISPATCH_SECRET="SECRET_DISPATCH" --project-ref ofuaupksihcaalnlbavx
npx supabase functions deploy my11-push --no-verify-jwt
```

Le flag `--no-verify-jwt` est nécessaire car l'appel automatique provenant du trigger PostgreSQL est authentifié par le secret de dispatch. La fonction vérifie elle-même l'identité staff pour les abonnements coach et le code équipe + PIN pour les joueuses.

Dans Supabase → SQL Editor, enregistrer le même secret de dispatch dans Vault (une seule fois) :

```sql
select vault.create_secret('SECRET_DISPATCH', 'my11_push_dispatch_secret', 'Secret interne pour déclencher les push My Eleven');
```

Ne pas publier ce secret ni le saisir dans le navigateur.

## 4. Configurer Vercel

Dans le projet Vercel → Settings → Environment Variables, ajouter :

- Name : `VITE_VAPID_PUBLIC_KEY`
- Value : la Public Key VAPID générée à l'étape 2.
- Environments : Production et Preview (si les deux sont utilisées).

Relancer un déploiement après l'ajout de cette variable.

## 5. Activer sur chaque appareil

Après le déploiement :
1. Ouvrir My Eleven sur l'appareil.
2. Se connecter comme joueuse ou staff.
3. Ouvrir la cloche en bas à droite.
4. Cliquer sur « Activer les notifications sur cet appareil » et accepter la demande du navigateur.

Chaque appareil doit faire cette activation une fois. Sur iPhone/iPad, ouvrir My Eleven depuis son icône sur l'écran d'accueil (site ajouté à l'écran d'accueil) ; les notifications web push sont prises en charge sur les versions iOS/iPadOS compatibles.

## 6. Tester

- Activer les push sur un appareil joueuse et sur un appareil staff.
- Envoyer un message depuis le compte staff : le téléphone joueuse doit recevoir un push.
- Envoyer un message depuis la joueuse : l'appareil staff doit recevoir un push.
- Ajouter une annonce ou un entraînement : les joueuses abonnées doivent recevoir un push.
- Les rappels H-24 et le bilan staff H-2 sont envoyés en push au moment où leurs lignes sont créées dans `my11_notifications`.

Si une permission a été refusée, la réactiver dans les réglages de notifications du navigateur ou de l'appareil. Le bouton de la cloche permet aussi de désactiver l'abonnement sur l'appareil courant.
