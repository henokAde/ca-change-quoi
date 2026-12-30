# Ça change quoi ? — V5

[Ouvrir le comparateur](https://henokade.github.io/ca-change-quoi/)

Propositions publiques de la présidentielle française 2027, texte traité uniquement sur l'appareil. Corpus importé du 28–30 décembre 2026 : 37 candidatures suivies, dont 26 possédant des mesures, 2 719 lignes. Les candidatures et propositions restent datées et liées à leurs sources.

## Utiliser

Décrire sa situation → confirmer les pastilles → ouvrir les tuiles. Comparaison par candidat ou par sujet ; les montants comparables peuvent être triés dans le même sujet. Les curseurs ordonnent les sujets. Au clic : formule, conditions matérielles, financement identifié et lien primaire. Un montant manquant reste « ? » et n'est jamais substitué par une valeur par défaut.

## Développer

```sh
git clone https://github.com/henokAde/ca-change-quoi.git
cd ca-change-quoi/source
npm ci
npm run build
node tools/profile-v5-tests.mjs
node tools/search-quality-tests.mjs
node tools/policy-v5-tests.mjs
node tools/security-tests.mjs
python tools/load-test.py
```

Les données JSON de la racine du dépôt sont utilisées pour reconstruire les fichiers source du corpus. `source/tools/build-inventory-v5.mjs` reconstruit l'inventaire structuré des 2 719 lignes, ses extraits et conditions repérées, les 51 règles documentées, et les sujets. `source/tools/measure-inventory-v5.json.gz` contient l'inventaire comprimé. Les autres lignes restent des propositions consultables, sans calcul inventé. `source/src/policy-v5.js` contient les règles et leurs sources.

## Audit et sécurité

- [Liste des formulations retirées et modifications V5](../V5-changements.md)
- [Licence ouverte des données et sources](../DATA-LICENSE.md)
- 49 tests de profil, tests de pertinence lexicale, 25 assertions de calcul, 220 cas sécurité ; données et ressources vérifiées par empreintes SHA-384. Pas d'API, de compte visiteur ni de données personnelles envoyées. Vite dev lié à 127.0.0.1. React 19.3.1, Vite 7.3.8.
- 400 visites simulées en local (200 accueil, 200 complètes, 40 simultanées), sans erreur ; pas une mesure de capacité de GitHub Pages.
- Dependabot, alertes malware, CodeQL et protection des secrets actifs ; protection contre suppression et force push sur la branche principale. Aucun service supplémentaire payant configuré.

Les règles et la couverture sont vérifiables sans connaître la situation d'un visiteur. Une absence de données n'est pas un effet nul. Les ressources et montants de bases différentes ne sont pas cumulés.
