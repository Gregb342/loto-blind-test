# CLAUDE.md — Loto Blind Test

## Projet
Appli web qui génère des cartons de loto « blind test » : les cases contiennent des titres de morceaux et des noms d'artistes tirés d'une playlist. La bêta est un site statique (GitHub Pages, aucun serveur) qui produit des cartons à imprimer en PDF ; le MJ peut afficher un carton dans l'appli à partir de son numéro (la feuille MJ a été abandonnée). Le jeu sur téléphone viendra dans une version suivante.

Spécifications complètes : `docs/specs.md` (source de vérité). Toute divergence avec la spec doit être signalée, pas décidée en silence.

## Conventions
- Code, identifiants et commits en anglais ; interface utilisateur en français.
- Réponses et explications en français.
- Petits lots livrables : une fonctionnalité = une branche = une PR avec une description de ce qui est testable.

## Règles non négociables
- **Aucun secret dans le dépôt.** Spotify via OAuth PKCE (pas de client secret) ; clé d'API YouTube restreinte au domaine du site ; pas de fichier `.env` commité.
- **Aucune donnée utilisateur envoyée à un serveur.** Le stockage local du navigateur est le seul stockage.
- **Génération déterministe :** tout aléa passe par un générateur pseudo-aléatoire à graine. Même graine + mêmes entrées = mêmes cartons.
- **Algorithme de génération testé :** chaque règle (distribution par séries à ±1, même nombre de cases remplies par ligne, au moins une case remplie par colonne, aucun carton en double, maximum 100 cartons, maximum 65 morceaux) a son test automatisé.

## Architecture visée
- `import/` : analyseurs (texte collé, CSV, JSON, M3U/M3U8, PLS, XSPF, WPL, exports Apple Music) et connecteurs (Spotify et YouTube Music pour la bêta ; Deezer et Apple Music plus tard). Tous produisent la même liste `{ title, artist }`.
- `generator/` : logique pure, sans dépendance à l'interface ; c'est là que vivent les tests.
- `render/` : aperçu à l'écran et export PDF (A4, 1 à 3 cartons par page, texte auto-ajusté).
- `ui/` : parcours import → relecture → réglages → génération → export.

## Jalons
J1 parcours minimal (texte collé → relecture → 4×6 → aperçu → PDF), J2 génération complète et outils du MJ, J3 Spotify + YouTube Music, J4 imports par fichier, J5 personnalisation et rendu final. Détail dans `docs/specs.md`.

## Déploiement
Build et publication automatiques sur GitHub Pages à chaque push sur `main` (GitHub Actions).

## Stack (validée le 6 décembre 2026)
- Vite + TypeScript strict + Svelte 5 (runes). PDF : pdf-lib + @pdf-lib/fontkit. Tests : Vitest + fast-check.
- Node 22 (`.nvmrc`). Gestionnaire de paquets : npm, `package-lock.json` commité.
- `base: './'` dans `vite.config.ts` : le build fonctionne quel que soit le nom du dépôt sur GitHub Pages.
- Grégoire est développeur .NET : quand une notion TypeScript/Svelte n'a rien d'évident, faire le parallèle avec C#/.NET dans les explications.

## Commandes
- `npm run dev` : serveur de développement.
- `npm test` : tests unitaires ; `npm run test:watch` en continu.
- `npm run check` : vérification des types (svelte-check + tsc).
- `npm run build` : build de production dans `dist/`.
- Avant chaque PR : `npm run check && npm test && npm run build`.

## Conventions de code
- Les tests sont à côté du code : `foo.ts` → `foo.test.ts`.
- Tout aléa passe par `src/generator/random.ts` (`createRandom(seed)`) ; jamais de `Math.random()` dans `generator/`.
- `generator/` n'importe rien de `ui/` ni de `render/`, ni de Svelte.
- Le module PDF est chargé à la demande (`import()` dynamique) pour garder la page légère.
