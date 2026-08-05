# 🏴‍☠️ Skull King — Compteur de points

Une application web pour compter les points du jeu de société **Skull King**, sans plateau ni carnet — juste vos téléphones autour de la table.

**👉 [Jouer en ligne](https://fret0lol.github.io/skull-king-scorer/)**

## Fonctionnalités

- **Modes de jeu** : Classique, Pas d'impair, Prêt au combat, Attaque éclair, Tir de barrage, Tourbillon, L'heure du dodo — chacun avec sa propre séquence de manches.
- **Saisie en deux étapes** : les annonces sont verrouillées avant de saisir les résultats, pour éviter de tricher en ajustant sa mise après coup.
- **Bonus détaillés** : 14 de couleur, 14 noir, captures du Roi Pirate et de la Sirène, 7/8 de couleur, cartes Butin, Casier de Davy Jones, pouvoir de Pascal le Flambeur — chaque bonus est calculé et tracé individuellement.
- **Règle du Kraken** : les plis annulés sont pris en compte dans le calcul du total requis.
- **Tableau des scores en direct**, consultable à tout moment sans interrompre la saisie.
- **Graphique de progression** du score cumulé de chaque joueur, manche par manche.
- **Écran de victoire animé** (confettis, feux d'artifice, petits pirates et perroquets 🦜).
- **Sauvegarde automatique** : la partie en cours (y compris une manche non terminée) survit à un rechargement de page.
- **Installable en PWA** : ajoutez l'appli à l'écran d'accueil de votre téléphone pour un usage hors-ligne, plein écran.

## Stack technique

- [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`)
- [Vite](https://vite.dev/)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) pour le mode hors-ligne et l'installation
- Aucune dépendance backend : tout tourne côté client, l'état est persisté dans le `localStorage`

## Démarrage local

```bash
npm install
npm run dev
```

L'application est disponible sur `http://localhost:5173`.

## Build de production

```bash
npm run build
npm run preview   # pour tester le build localement
```

## Déploiement

Le site est automatiquement construit et publié sur **GitHub Pages** à chaque push sur `main`, via le workflow `.github/workflows/deploy.yml`.

## Structure du projet

```
src/
├── App.vue                    # Orchestration des écrans (accueil, manche, fin de partie)
├── components/
│   ├── PlayerSetup.vue        # Écran de configuration (joueurs, mode, options)
│   ├── RoundEntry.vue         # Saisie d'une manche (annonces puis résultats)
│   ├── ScoreTable.vue         # Tableau des scores avec détail des bonus au survol
│   ├── RoundChart.vue         # Graphique du score cumulé par manche
│   └── WinnerCelebration.vue  # Animation de victoire
├── modes.js                   # Définition des modes de jeu et séquences de manches
├── bonuses.js                 # Catégories de bonus et calcul des totaux
└── scoring.js                 # Calcul du score d'une manche (annonce vs plis remportés)
```
