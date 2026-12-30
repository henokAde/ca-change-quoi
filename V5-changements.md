# V5 — phrases retirées et emplacement

Écran principal des résultats : plus de bandeau ou de liste explicative. Candidat, sujets, tuiles, chiffre/signe/couleur, ou « ? ». Les informations indispensables au calcul sont dans la fiche de la mesure. La rubrique ⓘ est limitée à cinq lignes.

| Formulation V4.3 retirée | Ancien emplacement |
|---|---|
| « Projet ≠ loi en vigueur » | Pied des résultats |
| « mention textuelle » | Sous les lignes de mesures de la recherche |
| « sujet associé » | Même sous-titre des lignes de mesures |
| « proximité lexicale » | Même sous-titre des lignes de mesures |
| « conditions dans le texte » | Même sous-titre, après le mode de recherche |
| « terme voisin : … » | Étiquettes de contexte / détail de correspondance |
| « Mesure annoncée » | Filtre d'effets et badge automatique |
| « Couverture 2719/2719 » | Bloc de contexte en tête des résultats |
| « Contextes retrouvés dans le corpus » | Titre de ce bloc |
| « Aucun terme direct retrouvé : … » | Sous les filtres de contexte |
| « + Contextes associés dans les textes » | Lien sous les filtres de contexte |
| « Tous les effets » et la barre des catégories d'effets | Sous le bloc de contexte |
| « N mesures · N candidatures documentées » | Sous le titre Mesures retrouvées |
| « N mesures sur ce sujet » | Cartes de candidats |
| « Tout voir » (ancienne liste de résultats) | Carte de candidat, remplacée par le clic sur tuile |
| « Aucune mesure retrouvée sur ce sujet. » | État vide des résultats |
| « Essaie un terme plus précis ou un domaine ci-dessus. Aucun résultat n’est remplacé par un exemple financier. » | État vide des résultats |
| « N autres candidatures · aucune mesure retrouvée sur cette recherche » | Fin des résultats |
| « N autres candidatures · données non chiffrées ici » | Fin de la vue Exemples chiffrés |
| « Les mesures sur les discriminations sont des informations publiques, identiques pour tous les visiteurs. » | Bandeau de résultats Discriminations |
| « Effet non chiffré ici » / « Non calculé » | Ligne de candidat dans l'ancienne comparaison |
| « Aucune mesure correspondante recensée. » | État vide dans les anciens écrans chiffrés |
| « N candidatures sans mesure recensée sur ce critère · Voir le détail » | Fin des anciens écrans chiffrés |
| « Exemples chiffrés » / « Choisis un critère pour comparer les écarts. » | Vue d'ensemble, auparavant séparée de la recherche |
| « Écart calculé sur ce scénario » / « Montants annoncés » | Sous-titre des écrans chiffrés |
| « Conséquence directe de la mesure annoncée, pas un effet garanti. » | Fiche de détail |
| « Description du corpus ; effet individuel non établi. » | Fiche de détail |
| « Modalités à préciser ; effet annoncé. » | Fiche de détail générique |
| « Aucune clause explicite repérée automatiquement. » | Bloc de preuve dans le détail |
| « Aucune mesure indexée sur ce sujet. Cela ne signifie pas un effet nul. » | Fin du détail |
| « Éléments retrouvés dans le texte », « Publics / objets cités », « Clauses et conditions repérées », « Chiffres cités (pas un gain net) » | Ancienne fiche de preuve automatique ; remplacée par calcul, règle et source |
| « Entrées indexées et reliées à leur source », compteurs thèmes, expressions, co-mentions, actions, clauses, chiffres et descriptions | Ancienne fenêtre Couverture |
| « L’index inclut chaque entrée, y compris les propositions non classées… » | Ancienne fenêtre Couverture |
| « Corpus du … · chaque proposition possède une source déclarée. Le relevé n’est pas encore une validation juridique ou une prévision exhaustive. » | Ancienne fenêtre Couverture |
| « Expressions présentes dans les mêmes propositions du corpus… aucune association ne présume qu’une mesure s’applique. » | Ancienne fenêtre Contextes associés |
| « Une mesure annoncée n’est pas une loi. Les écarts ne cumulent pas les dispositifs et ne préjugent pas du revenu disponible. Une donnée absente ne vaut pas zéro. Les cas types sont modifiables ; ils ne constituent pas une recommandation de vote. » | Ancienne fenêtre ⓘ |
| « Chaque sujet est une recherche publique dans le corpus ; aucun classement global ni résultat politique inféré de l’identité. Chaque proposition est indexée avec mentions, mécanismes, clauses et chiffres extraits. Les données manquantes ne sont pas inventées. » | Ancienne fenêtre ⓘ |
| « Corpus du … · N candidatures suivies · N propositions indexées » | Ancienne fenêtre ⓘ |

## État de la refonte

- Texte libre → pastilles modifiables et une question facultative à la fois. Aucun salaire, loyer, APL, prix de carburant ou facture inventé. Les valeurs sont saisies ou validées par la personne.
- 49 tests de profil, régression des limites de mots et négations, 220 cas sécurité, 25 assertions de calcul. 51 règles de mesures vérifiées indépendamment, plus inventaire sourcé de toutes les 2 719 lignes importées. Les mesures sans formule fiable restent « ? ». Voir `source/tools/policy-v5-results.json` et `source/tools/measure-inventory-v5.json.gz`.
- 37 candidatures, affichage alphabétique, 11 sans données distinguées ; comparaison et tri du montant mensuel sur un même indicateur (pas de score agrégeant des montants, droits et services incomparables), curseurs ordonnant les sujets. Les chiffres de référence de Villepin/Retailleau ne sont pas déguisés en montants individuels. Calcul Attal 207,897 € sur un brut mensuel confirmé de 2 300 € ; cas essence 60 L à 1,85 € : 24 €, 15 €, 13,41 €, 9 €, 0 € selon les mécanismes. Les montants ne sont pas additionnés entre mesures.
- Sources, conditions matérielles et financement au clic. Partage PNG local des propositions publiques uniquement, sans texte du récit ni montants personnels.
- Retour navigateur, fermeture Échap, focus du dialogue ; favicon SVG. Protections et contrôle des ressources de V4.3 maintenus.
