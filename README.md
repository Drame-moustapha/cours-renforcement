# Cours de renforcement – Application Angular

## Démarrer (Node.js ≥ 22.12 recommandé)
```bash
npm install
npm start        # http://localhost:4200
```
Sans configuration Firebase, l’application tourne en **mode local** (démonstration, données dans le navigateur).

## Connexions
| Profil | Identifiant |
|---|---|
| Administrateur (Sékou Sylla) | le code administrateur communiqué |
| Professeur | initiale du prénom + initiale du nom + téléphone (ex. `SS771599784`) |
| Élève | identifiant `AC1`, `AC2`… (initiales + numéro incrémenté) **ou** numéro de téléphone |

Les élèves qui partagent le même numéro de téléphone doivent utiliser leur identifiant.

## Passer à la base en ligne (Firebase)
1. Console Firebase → créer un projet → **Authentication** → activer *E-mail / Mot de passe*.
2. **Firestore Database** → créer la base → onglet *Règles* → coller le contenu de `firestore.rules` → Publier.
3. *Paramètres du projet → Vos applications → Web* → copier la config dans `src/environments/environment.ts`.
4. **Créer l’administrateur** (une seule fois, à la main) :
   - Authentication → *Ajouter un utilisateur* : e-mail `<code admin en minuscules>@cours-renforcement.app`, mot de passe `cr#<code admin en minuscules>`.
   - Copier son UID, puis Firestore → collection `users` → document `<UID>` avec `role: "admin"`, `refId: "admin"`, `name: "Sékou Sylla"`.
5. `npm start`, connectez-vous en administrateur → **Paramètres → Base en ligne** :
   « Envoyer la base initiale », puis « Créer les comptes » (élèves et professeurs).
   Ensuite, chaque élève ou professeur ajouté reçoit automatiquement son compte.

## Tableaux et graphiques
- Tous les tableaux sont paginés (10, 25, 50 ou 100 lignes) via `app-pager` ; la logique de découpage est dans `pageOf()`.
- Page **Statistiques** : évolution mensuelle, statut par mois, avancement des paiements, encaissé par classe et détail par classe. La page **Paiements** affiche aussi les graphiques du niveau choisi.

## Cours, messagerie et WhatsApp
- **Cours** (admin) : matières par niveau, professeur, horaires (tirés de l’emploi du temps) et supports (liens). Les élèves voient les cours de leur niveau, les professeurs les leurs.
- **Messagerie** : canal par classe (écriture réservée à l’administrateur et aux professeurs) et conversation « Équipe pédagogique » pour chaque élève. Messages temps réel avec Firebase.
- **WhatsApp** (Paramètres) : numéro de l’administration, modèle de message de relance (`{prenom} {nom} {reste} {mois}`) et liens d’invitation des groupes de classe. Les boutons ouvrent WhatsApp avec le message prêt (liens « click-to-chat »).
  Un envoi automatique depuis un serveur nécessite l’API WhatsApp Business (Meta) et un backend.
- Après mise à jour, **republiez `firestore.rules`** (nouvelles collections `courses` et `messages`).

## Sécurité – à lire
L’identifiant sert de seul secret : quiconque le connaît peut se connecter. Les règles Firestore limitent chaque profil à ses données
(l’élève ne lit que sa fiche, le professeur ne modifie rien), mais ne remplacent pas un mot de passe. Pour renforcer, ajoutez un mot de passe par compte.
