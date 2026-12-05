# Master Biotechnologie & Qualité (B&Q) — Système Intelligent de Gestion de Présence

Plateforme complète de gestion des présences pour la **20ème Promotion (2025-2026)** du **Master B&Q — Faculté des Sciences Ben M'Sick (Université Hassan II de Casablanca)**.

## Fonctionnalités incluses
- **QR Code Dynamique (TOTP)** rotatif toutes les 10s / 15s / 30s + **Code Manuel à 6 chiffres** avec période de grâce (Grace Period).
- **Protection Anti-Triche Triple Couche :** Empreinte matérielle (`FingerprintJS`), Cookie `HttpOnly` par appareil, Rate Limiting Serverless (PostgreSQL), et détection des comportements suspects (IP + User-Agent + résolution écran en < 20s).
- **Promotion Pré-chargée :** Les 30 étudiants officiels du Master B&Q (CNE + possibilité d'ajouter Code Apogée) avec recherche instantanée à la saisie.
- **Mode Projecteur Haute Visibilité :** Logos officiels FSBM & Master B&Q, QR grand format, compteur en direct et flux des derniers inscrits.
- **Gestion des Séances :** Liste des Présents, Absents par nom, marquage manuel en 1 clic, statut **Absence Justifiée (certificat médical)** et **Feuille Officielle Imprimable (PDF)**.
- **Matrice d'Assiduité par Module :** Vue P / J / A par étudiant, taux de présence, alerte risque d'exclusion et export Excel (`.xlsx`).
- **Espace Professeur Sécurisé :** Authentification JWT + Cookies `HttpOnly`, gestion multi-professeurs et changement de mot de passe.

## Installation rapide (Local)

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer les variables d'environnement
cp .env.example .env
# -> Mettre votre DATABASE_URL (Supabase ou Neon PostgreSQL) et un JWT_SECRET

# 3. Synchroniser la base de données et importer les 30 étudiants + compte admin
npx prisma db push
npm run db:seed

# 4. Lancer le serveur de développement
npm run dev
```

## Identifiants par défaut (après `npm run db:seed`)
- **URL Étudiant :** `http://localhost:3000/checkin`
- **URL Professeur :** `http://localhost:3000/admin` (redirige vers `/login`)
- **Email :** `admin@master-bq.ma`
- **Mot de passe :** `MasterBQ2026!` *(à changer dans Paramètres dès la première connexion)*

## Déploiement sur Vercel (Recommandé pour HTTPS & Caméra mobile)
1. Poussez ce dossier sur GitHub.
2. Importez le dépôt dans [Vercel](https://vercel.com).
3. Ajoutez `DATABASE_URL` et `JWT_SECRET` dans *Settings > Environment Variables*.
4. Déployez : le `HTTPS` est activé automatiquement pour permettre le scan QR sur iOS (Safari) et Android (Chrome).
