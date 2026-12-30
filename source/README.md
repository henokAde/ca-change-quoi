# Ça change quoi ? — V4.3 React

Comparateur civique des propositions de la présidentielle française 2027, sans compte ni envoi de données personnelles. Corpus statique : 37 candidatures suivies, 2 719 mesures indexées, daté du 28–30 décembre 2026.

## Démarrer
```sh
npm ci
npm run dev
npm run build
```

Le dossier `dist/` est autonome : déposer son contenu à la racine d'un dépôt GitHub Pages et activer Pages (Deploy from a branch, main, /root). Les chemins relatifs fonctionnent sur un sous-chemin de dépôt. Pour rééditer, conserver aussi le code React, le fichier package.json et public/data.js.

## Principes de comparaison
- Texte libre traité uniquement en local : sujets et montants explicitement reconnus. Les montants des cas types sont visibles et modifiables.
- Comparaison par indicateur : écarts salariaux de plancher brut/net distincts, APL, plafonds de carburant, TVA énergie. Les gains annoncés non comparables ne sont pas cumulés. Aucun montant ne prédit le revenu disponible.
- La suppression d'une allocation est évaluée sur cette ligne seulement ; les mesures compensatoires restent explicites dans le détail.
- Les annonces ne sont pas des lois. Un programme absent ou un effet non calculé ne signifie pas zéro.
- Le corpus n'est pas le bulletin définitif ni une validation indépendante de tous les programmes. Les sources directes et conditions des exemples numériques sont visibles au clic.

Sources : data.gouv.fr, jeux de données Swipe Your President et Ratio 2027 (Licence Ouverte 2.0) ; pages des candidats citées par chaque mesure. Base SMIC au 1er décembre 2026 : Service Public, 1 501,94 € net indicatif et 1 897,35 € brut à 35 h.

## V3 : moteur de recherche par conséquences concrètes

Le récit libre ouvre directement les sujets publics correspondants. Les métiers et mesures sociales sont recherchables séparément. 64 sujets prédéfinis couvrent 2 374 entrées distinctes du corpus ; toutes les entrées restent interrogeables par texte libre. Les 152 mesures contextualisées au 30 décembre 2026 sont épinglées au titre et à la source dans `src/impact-pins.json` pour éviter le décalage d'index lors d'une actualisation des données. Les autres résultats reprennent le titre ou la description du corpus, sans prétendre avoir calculé leur conséquence individuelle. Les sources sont accessibles dans chaque fiche. Les comptages incluent les propositions potentiellement redondantes ; le corpus n'est pas une liste électorale définitive.

Les recherches d'identité ne créent pas un profil d'électeur : le thème public des discriminations présente les mêmes documents à tous. Aucune recommandation politique ou note agrégée n'est déduite d'une caractéristique personnelle. Les montants ne sont comparés que sur un indicateur homogène.

## V4 : index intégral du corpus, non sélection par cas

Les 2 719 lignes sources sont toutes traitées par le pipeline d'extraction français (spaCy 3.8.11, modèle fr_core_news_sm 3.8.0). Le résultat est un index de 5 302 lemmes, 9 178 expressions nominales et 40 959 liens de co-mention. Par ligne : identifiant stable vérifié, titre, source, thème, mécanismes reconnus (ou non classés), mentions et objets textuels, clauses détectées, nombres cités, termes de recherche. Les nombres ne sont pas automatiquement interprétés comme des gains. Les calculs V2 restent des cas mathématiques explicites.

La recherche principale balaie les 2 719 entrées, pas un sous-ensemble présélectionné. Elle combine termes exacts, variantes lexicales, mots proches signalés, et sujets explicitement identifiés. Les contextes associés sont extraits des co-occurrences et proposés comme élargissement optionnel, sans inférer une éligibilité ni un effet individuel. Aucun classement de candidats n'est établi à partir de caractéristiques personnelles.

### Reproduire et auditer
```sh
python -m pip install spacy==3.8.11
python -m pip install https://github.com/explosion/spacy-models/releases/download/fr_core_news_sm-3.8.0/fr_core_news_sm-3.8.0-py3-none-any.whl
python tools/index_corpus.py
npm run build
```

- `tools/index-audit.csv`: les 2 719 entrées, mécanismes et extraits, source par ligne.
- `tools/index-audit.json`: compteurs et SHA-256 du corpus de départ.
- `tools/query-tests.json`: résultats vérifiés du moteur sur 14 expressions, y compris contextes combinés et absence de correspondance.
- `public/impact-index.js`: index statique livré au navigateur, nul besoin d'API ni de serveur.

L'index ne valide pas les programmes à la place du législateur. Les clauses repérées sont automatiques, les personnes ou objets cités ne sont pas nécessairement les bénéficiaires, et les effets non documentés restent inconnus. La couverture 100 % concerne seulement les entrées du corpus daté, pas toutes les conséquences imaginables.

## V4.2 : performance et publication

L'accueil ne charge plus les deux blocs de données en amont : ils sont chargés à la première interaction, puis conservés en mémoire et mis en cache normalement par le navigateur. Recherche sans appels réseaux ni calcul serveur, normalisation des mesures réutilisée et préparation des comparaisons uniquement lorsque nécessaire. La recherche conserve exactement les résultats V4.1 dans les 17 cas du banc (empreinte SHA-256 du résultat complet).

Tests du 30 décembre 2026 : `node tools/perf-bench.mjs` (17 cas et huit exécutions par cas), `python tools/load-test.py` (serveur HTTP local, 200 visites de l'accueil puis 200 visites complètes, jusqu'à 40 simultanées, contrôle des données transférées). Les mesures locales ne sont pas un test de capacité des serveurs GitHub. Poids gzip estimé de l'accueil : 92 Ko, visite complète : 1,07 Mo. GitHub Pages impose une limite souple de bande passante de 100 Go/mois ; le débit effectif et la compression sont à vérifier après déploiement. Aucun suivi publicitaire ni envoi du texte saisi.

### Données ouvertes
- Swipe Your President : https://www.data.gouv.fr/datasets/programmes-presidentielle-2027-qui-a-publie-son-programme-quand-et-les-mesures-par-theme-swipe-your-president (Licence Ouverte 2.0, mise à jour 28 décembre 2026).
- Ratio 2027 : https://www.data.gouv.fr/datasets/programmes-de-lelection-presidentielle-francaise-2027 (Licence Ouverte 2.0, mise à jour 27 décembre 2026).
- Registre des candidatures Swipe Your President : https://www.data.gouv.fr/datasets/candidats-a-lelection-presidentielle-2027-liste-statut-date-de-chaque-candidature-parti-et-famille-politique (Licence Ouverte 2.0).

Ces données décrivent les propositions recensées au 28–30 décembre 2026. Vérifier les sources primaires, les dates et les conditions lorsqu'une conséquence individuelle est recherchée.

## V4.3 : audit de sécurité (30 décembre 2026)

- Correctif du plantage reproductible sur `constructor` : accès aux dictionnaires limité à leurs propriétés propres, tests des autres clés réservées et de textes arbitraires. Entrées limitées à 4 000 caractères et 128 termes distincts (message clair au-delà) ; valeurs numériques bornées. Les liens externes sont validés en HTTPS, sans identifiants intégrés, et s'ouvrent sans référent ni accès à la fenêtre d'origine.
- Les corpus ne sont plus exécutés comme JavaScript. Deux documents JSON locaux sont adressés par leur empreinte et vérifiés via Subresource Integrity (`fetch` avec SHA-384). Les scripts et la feuille CSS du build ont également une empreinte SRI. Un fichier altéré provoque un message de reprise, sans résultat partiel ; le bouton réessaie sans réutiliser une réponse potentiellement corrompue.
- CSP par balise meta : pas de scripts tiers ou inline, pas de formulaires, de cadres internes, d'objets, de requêtes vers une autre origine, ni de balise base. Référent désactivé. Les en-têtes HTTP personnalisés, dont `frame-ancestors`, ne sont pas configurables sur GitHub Pages ; la CSP meta n'est pas une défense contre le contrôle du dépôt lui-même ou une prise de compte.
- React et React DOM 19.3.1, Vite 7.3.8, versions exactes dans le lockfile. Onze avis npm concernant la version Vite précédente (outil de développement, absent du site public) sont corrigés ; `npm audit` et `npm audit --omit=dev` ne signalent aucune vulnérabilité connue au contrôle. Les failles React Server Components de 2026 ne concernent pas ce site sans serveur React. Le serveur dev n'écoute désormais que sur la boucle locale.
- 220 cas locaux de sécurité, 2 719 entrées et liens HTTPS vérifiés, 17 recherches de non-régression identiques, 200 visites complètes locales sans erreur à 40 simultanées. Vérification navigateur de la récupération après rejet d'un JSON dont un octet a été modifié. Les tests ne constituent pas une garantie absolue de sécurité ni un test de saturation de GitHub. Les limites de la plateforme et la protection du compte restent distinctes de la sécurité du code.
- Code complet rééditable et tests dans `source-react.zip`. Aucun identifiant personnel, token ou fichier de configuration privé dans l'archive publiée. Pour reproduire : extraire le zip, `npm ci`, `npm run build`, `node tools/security-tests.mjs`.


Pour reconstruire depuis GitHub : cloner le dépôt, cd source, npm ci, npm run build. Les données JSON à la racine du dépôt sont utilisées comme entrées de reconstruction.
