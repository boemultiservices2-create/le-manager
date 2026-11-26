# BOÉ MULTI-SERVICES — Espace Manager

Projet React + Vite préparé pour un déploiement statique sur **Cloudflare Pages**.

## Déploiement Cloudflare Pages

1. Décompressez ce projet et envoyez son contenu dans un dépôt GitHub.
2. Dans Cloudflare, ouvrez **Workers & Pages → Create → Pages → Connect to Git**.
3. Choisissez le dépôt GitHub.
4. Configurez :
   - Framework preset : **Vite**
   - Build command : `npm run build`
   - Build output directory : `dist`
5. Cliquez sur **Save and Deploy**.

## Connexion Supabase (nécessaire pour les données partagées)

Dans Cloudflare Pages → Settings → Environment variables, ajoutez :

- `VITE_SUPABASE_URL` : URL de votre projet Supabase
- `VITE_SUPABASE_ANON_KEY` : clé publique/anon de Supabase

Ajoutez ces variables pour Production (et Preview si nécessaire), puis relancez un déploiement.

Le composant contient déjà le script SQL de création de la table `properties` et du bucket `property-media` dans son interface. Exécutez ce SQL dans Supabase avant d'utiliser le stockage partagé.

## Important — authentification

Le mode local de démonstration n'est pas une authentification sécurisée : il permet uniquement une prévisualisation et stocke les annonces dans le navigateur. Pour un usage réel, configurez Supabase Auth et créez un utilisateur administrateur dans Supabase. Ne placez jamais la clé `service_role` dans les variables publiques du site.

## Exécution locale

```bash
npm install
npm run dev
```

Puis ouvrez l'adresse locale indiquée par Vite.
