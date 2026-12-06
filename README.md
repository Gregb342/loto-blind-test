# Loto Blind Test

Générateur de cartons de loto « blind test » : les numéros sont remplacés par des titres de morceaux et des noms d'artistes tirés d'une playlist. Le MJ lance la musique hors de l'appli, les joueurs marquent les cases qu'ils reconnaissent, et on joue à la quine, à la double quine puis au carton plein.

La bêta est un site statique (GitHub Pages, aucun serveur) qui produit des cartons à imprimer en PDF. Tout se passe dans le navigateur.

- Spécifications : [`docs/specs.md`](docs/specs.md)
- Consignes pour Claude et conventions : [`CLAUDE.md`](CLAUDE.md)

## Démarrer

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
npm run dev        # serveur de développement sur http://localhost:5173
npm test           # tests unitaires (Vitest)
npm run test:watch # tests en continu
npm run check      # vérification des types (svelte-check + tsc)
npm run build      # build de production dans dist/
```

## Stack

| Besoin | Choix | Équivalent .NET |
| --- | --- | --- |
| Langage | TypeScript (strict) | C# |
| Build | Vite | `dotnet build` / MSBuild |
| Interface | Svelte 5 | Composants Razor |
| Tests | Vitest + fast-check (tests par propriétés) | xUnit + FsCheck |
| PDF | pdf-lib + @pdf-lib/fontkit | QuestPDF |
| Paquets | npm (`package-lock.json`) | NuGet |

## Structure

```
src/
  import/     analyseurs et connecteurs → liste { title, artist }
  generator/  génération des cartons, logique pure et testée
  render/     aperçu à l'écran et export PDF
  ui/         écrans Svelte du parcours
docs/specs.md spécifications de la bêta
```

## Déploiement

Chaque push sur `main` lance `.github/workflows/deploy.yml` : vérification des types, tests, build, puis publication sur GitHub Pages. Les pull requests passent par `.github/workflows/ci.yml` (mêmes vérifications, sans publication).

Mise en place, une seule fois : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
