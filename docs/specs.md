# Loto Blind Test — Spécifications de la bêta

Dec 6, 2026 · @Gregoire

## Contexte et vision

Loto Blind Test est une appli web qui génère des cartons de loto où les numéros sont remplacés par des titres de morceaux et des noms d'artistes, à partir d'une playlist.

- **Porteurs du projet :** Léa (à l'initiative, rôle de PO) et Grégoire (développement).
- **Origine :** une version alpha réalisée par Léa avec Gemini pour les 40 ans de Grégoire : une cinquantaine de cartons de 4 × 6 cases sans case vide, titres et artistes mélangés, liste de morceaux saisie à la main.
- **Principe :** un MJ lance une playlist depuis Spotify, Deezer, YouTube Music ou Apple Music. Quand un joueur reconnaît un morceau ou un artiste présent sur son carton, il marque la case. Exemple : *Starlight* de Muse passe, on peut marquer la case « Starlight » ou la case « Muse ».
- **Public visé :** soirées entre amis pour la bêta ; à terme, une appli que tout le monde peut télécharger et utiliser.
- **Feuille de route :** appli web d'abord, avec une bêta testable sur GitHub Pages ; jeu sur mobile dans une version suivante ; éventuellement une appli Android/iOS plus tard.

## Périmètre de la bêta

La bêta sert uniquement à générer des cartons à imprimer ; l'appli ne joue pas de musique et ne gère pas la partie.

**Parcours utilisateur :**

1. Importer une playlist (50 à 65 morceaux maximum).
2. Relire et corriger la liste titre / artiste.
3. Régler les paramètres : format de grille, cases vides, nombre de cartons, esthétique, couleur, titre de l'occasion, pictogrammes et règles.
4. Générer les cartons, les prévisualiser.
5. Exporter le PDF des cartons et la feuille MJ.

| Dans la bêta | Hors bêta |
| --- | --- |
| Import de playlists (fichiers, liens, connecteurs) | Diffusion de la musique (jamais dans l'appli) |
| Génération de cartons uniques et équilibrés | Jeu sur téléphone (marquage des cases dans l'appli) |
| Personnalisation visuelle | Vérification automatique des gagnants |
| Visionneuse et export PDF | Applis Android / iOS |
| Feuille MJ, durée estimée | Comptes utilisateurs, sauvegarde en ligne |

## Règles du jeu

Les trois manches s'enchaînent sur une seule playlist, comme au loto classique où le tirage continue après chaque gain.

1. **Quine :** le premier joueur qui complète une ligne gagne.
2. **Double quine :** le premier joueur qui complète deux lignes du même carton gagne.
3. **Carton plein :** le premier joueur qui complète toutes les lignes d'un carton gagne.

- **Marquage :** une case titre se marque quand ce morceau passe ; une case artiste se marque quand un morceau de cet artiste passe. Un même morceau peut marquer deux cases d'un carton (son titre et son artiste).
- **Rôle du MJ :** il lance la musique hors de l'appli, vérifie les cartons gagnants et tranche les cas litigieux : égalités, noms à double sens (« Kiss » titre de Prince ou groupe KISS), featurings (*Under Pressure* de Queen et David Bowie).
- **Encart de règles :** quand les pictogrammes sont activés, un petit encart modifiable peut être imprimé sur les cartons pour annoncer les règles maison (tolérance sur les doubles sens, égalités).

## Import de la playlist

L'import de fichier est le cœur de l'appli : c'est la seule voie qui marche pour tout le monde, sans compte ni abonnement. Les connecteurs servent de raccourcis.

| Source | Priorité bêta | Fonctionnement | Limites |
| --- | --- | --- | --- |
| Texte collé (« Artiste - Titre » par ligne) | Haute | Saisie libre, comme l'alpha | Découpage à vérifier |
| Fichiers CSV / JSON | Haute | Choix des colonnes artiste et titre | — |
| Fichiers M3U/M3U8, PLS, XSPF, WPL | Haute | Lecture des métadonnées de la playlist | Parfois seulement des noms de fichiers |
| Export Apple Music / iTunes (texte ou XML) | Haute | Remplace l'API Apple Music | — |
| Deezer (lien de playlist publique) | Haute | API publique, sans clé ni compte | Appels depuis le navigateur (CORS) à valider |
| YouTube Music (lien de playlist) | Moyenne | API YouTube Data avec une clé gratuite | Playlist publique ou non répertoriée ; titres de vidéos à découper |
| Spotify (connexion au compte) | Moyenne | Mode développement de l'API, compte Premium de Grégoire | 5 utilisateurs autorisés maximum ; seulement les playlists possédées ou collaboratives |
| Apple Music (API) | Reportée | Jeton développeur | Apple Developer Program payant (99 $/an) |

**Contournement Spotify :** pour la playlist de quelqu'un d'autre, copier tous ses morceaux dans une nouvelle playlist à soi, ou l'exporter en CSV avec un service tiers de conversion.

**Étape de relecture obligatoire :** toutes les sources aboutissent au même tableau titre / artiste modifiable. On y nettoie les mentions parasites (« Remastered 2011 », « Official Video »), on corrige le découpage, on gère les featurings et on supprime les doublons. L'appli refuse de générer au-delà de 65 morceaux.

## Génération des cartons

Les cartons reprennent la logique des vrais cartons de loto : même nombre de cases remplies sur chaque ligne et distribution des éléments par séries, dans la limite de 100 cartons.

**Formats de grille (bêta) :**

| Format | Sans cases vides | Avec cases vides (option) |
| --- | --- | --- |
| 3 × 9 (loto classique) | 27 éléments | 5 éléments par ligne, 4 cases vides par ligne (règle officielle : 12 cases vides sur 27) |
| 4 × 6 (alpha de Léa) | 24 éléments | 4 éléments par ligne, 2 cases vides par ligne (1 sur 3) |

- **Cases vides :** option à cocher. Chaque ligne a toujours le même nombre de cases remplies, pour que toutes les lignes soient également difficiles. Chaque colonne contient au moins une case remplie.
- **Éléments :** chaque morceau donne deux éléments, son titre et son artiste. Un artiste présent sur plusieurs morceaux ne compte qu'une fois. Le titre et l'artiste d'un même morceau peuvent tomber sur le même carton.
- **Distribution par séries :** comme les bandes de 6 cartons qui couvrent les 90 numéros, chaque élément apparaît le même nombre de fois (à une près) sur l'ensemble des cartons. Le placement dans la grille reste aléatoire.
- **Unicité :** aucun carton en double ; contrôle systématique après génération.
- **Numérotation :** chaque carton porte un numéro (« Carton n° 12 »).
- **Nombre de cartons :** au choix, 100 au maximum pour la bêta (environ 30 joueurs à 3 cartons chacun). Limite à revoir pour la version grand public.
- **Reproductibilité :** la génération part d'une graine aléatoire enregistrée, pour pouvoir régénérer exactement les mêmes cartons.

## Personnalisation et rendu

L'utilisateur choisit l'apparence des cartons avant la génération ; tous les cartons d'une génération partagent les mêmes réglages.

- **Esthétiques :** 3 styles de grille différents (à définir avec Léa).
- **Couleurs :** choix parmi quelques couleurs prédéfinies.
- **Titre de l'occasion :** texte libre en tête de carton (par défaut « Loto Blind Test »), par exemple « Les 40 ans de Grégoire ».
- **Pictogrammes (option) :** 🎵 devant les titres, 🎤 devant les artistes, pour distinguer « Kiss » titre et « Kiss » artiste. Désactivés, titres et artistes restent mélangés sans indication, comme dans l'alpha.
- **Encart de règles (option, si pictogrammes activés) :** court texte modifiable imprimé en bas des cartons.
- **Lisibilité :** le texte s'adapte à la taille de sa case pour que les titres longs (« La Rioule des compagnons du monde ») restent lisibles, même à 3 cartons par page.

## Sorties

L'appli produit une prévisualisation à l'écran, un PDF des cartons prêt à imprimer et une feuille MJ.

- **Visionneuse :** aperçu des cartons générés, page par page, tel qu'ils seront imprimés.
- **PDF des cartons :** format A4, 1, 2 ou 3 cartons par page au choix, traits de coupe en option. Généré dans le navigateur. Avec 100 cartons à 3 par page : 34 pages.
- **Feuille MJ :** titre de l'occasion et nombre de cartons en en-tête ; liste numérotée des morceaux (titre et artiste) avec une case à cocher par morceau passé ; index « carton n° X → ses éléments » pour vérifier un gagnant sans récupérer son carton.
- **Durée estimée :** affichée selon un extrait d'environ 30 s ou 1 min par morceau, pour la playlist entière et pour chaque palier (première quine, double quine, carton plein), à partir des simulations ci-dessous. Exemple : 60 morceaux à 30 s font 30 min, la première quine tombe vers 10 min.

## Contraintes techniques

La bêta est un site statique hébergé sur GitHub Pages, sans serveur : tout se passe dans le navigateur.

- **Pas de secret côté client :** la connexion Spotify utilise le flux OAuth avec PKCE, qui ne demande pas de clé secrète. La clé d'API YouTube est visible dans le code, donc restreinte au domaine du site dans la console Google.
- **Spotify, mode développement :** l'appli s'arrête si l'abonnement Premium du propriétaire expire ; chaque utilisateur doit être ajouté à la main dans le tableau de bord développeur (5 maximum). Ce connecteur ne pourra pas servir une version grand public, faute d'accès élargi, réservé par Spotify aux grandes applis.
- **Données :** aucune donnée envoyée à un serveur ; la playlist et les réglages peuvent être gardés dans le navigateur pour reprendre plus tard.
- **PDF :** généré côté client, avec des polices intégrées pour un rendu identique à l'impression.

## Équilibrage des parties

Avec 60 morceaux, des cases vides et une distribution par séries, le carton plein est toujours atteint avant la fin de la playlist, et la première quine tombe entre le 10e et le 24e morceau.

Médianes sur 200 parties simulées (60 morceaux, environ 45 artistes), en nombre de morceaux passés avant le premier gagnant :

| Cartons | Quine 3×9 | Double quine 3×9 | Carton plein 3×9 | Quine 4×6 | Double quine 4×6 | Carton plein 4×6 |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | 24 | 38 | 48 | 18 | 31 | 48 |
| 50 | 20 | 35 | 45 | 14 | 28 | 46 |
| 100 | 18 | 33 | 43 | 12 | 25 | 44 |
| 200 | 15 | 30 | 41 | 10 | 24 | 42 |

- Plus il y a de cartons, plus la quine tombe tôt ; la durée totale change peu.
- Il y a plusieurs gagnants au même morceau dans 10 à 20 % des cas : la règle d'égalité relève du MJ.
- Sans cases vides, en 4 × 6, le carton plein tombe vers le 50e morceau et peut ne pas être atteint avec une playlist courte.

## Versions suivantes et questions ouvertes

**Versions suivantes :**

- Jeu sur téléphone : chaque joueur reçoit son carton par QR code (graine et numéro), marque ses cases dans l'appli ; mode MJ pour suivre les morceaux passés et valider un gagnant.
- Formats de grille supplémentaires (jusqu'à 5) ou grille entièrement réglable.
- Version grand public : import de fichier comme voie principale, connecteur Spotify à repenser.
- Applis Android / iOS.
- Connecteur Apple Music si l'abonnement développeur se justifie.

**Questions ouvertes :**

- [ ] Quelles sont les 3 esthétiques de grille ? (Léa)
- [ ] Quelle palette de couleurs propose-t-on ?
- [ ] Quelle stack technique pour le site (framework, bibliothèque PDF) ?
- [ ] Faut-il afficher les deux artistes d'un featuring, ou seulement le principal ?
- [ ] Les appels à l'API Deezer passent-ils depuis le navigateur ? (à tester au prototype)

## Arbitrages du 6 décembre 2026

Décisions prises par Grégoire lors du cadrage, qui complètent ou modifient la spec ci-dessus.

- **Libellés identiques :** deux cases au libellé identique (« Kiss » titre et « KISS » artiste) peuvent figurer sur le même carton.
- **Équité :** on équilibre le nombre d'apparitions des éléments, pas les chances entre cartons (un artiste à plusieurs morceaux reste plus facile à marquer).
- **Featurings :** laissés tels quels ; c'est à la relecture que le créateur des planches les nettoie. *(question ouverte fermée)*
- **Moins de 50 morceaux :** autorisé, avec un avertissement. Le plafond de 65 reste bloquant.
- **Feuille MJ supprimée.** À la place, le MJ saisit le numéro d'un carton dans l'appli pour afficher son contenu. Faute de serveur, cela ne fonctionne que dans le navigateur qui a généré les cartons. Ce n'est pas une vérification automatique des gagnants, qui reste hors bêta.
- **Durée estimée :** affichée sur l'écran de génération (elle figurait sur la feuille MJ).
- **Priorités d'import :** Spotify, YouTube Music et import manuel (texte collé et fichiers). Deezer et Apple Music passent après la bêta.
- **Stack :** Vite + TypeScript + Svelte 5, PDF avec pdf-lib, tests Vitest + fast-check. *(question ouverte fermée)*

## Jalons de la bêta

1. **J1 — Parcours minimal :** texte collé « Artiste - Titre », relecture, génération 4×6 sans case vide, aperçu, PDF A4 à 2 cartons par page.
2. **J2 — Génération complète et outils du MJ :** cases vides, 3×9, règle des colonnes, contrôle de faisabilité, sauvegarde locale, affichage d'un carton par son numéro, durée estimée.
3. **J3 — Connecteurs :** Spotify (OAuth PKCE) et YouTube Music (API YouTube Data).
4. **J4 — Import par fichier :** CSV, JSON, M3U/M3U8, PLS, XSPF, WPL, exports Apple Music.
5. **J5 — Personnalisation et rendu final :** esthétiques, couleurs, titre de l'occasion, pictogrammes, encart de règles, 1 à 3 cartons par page, traits de coupe, visionneuse.
