import {norm,pattern,topics} from './model.js';
import pins from './impact-pins.json' with {type:'json'};
// Public issue index. A word in a query routes to the relevant policy subject,
// not to a demographic segment, inferred political views or a vote recommendation.
// Match roots only at a word start. Most older patterns deliberately use French
// roots (infirmie-, gendarm-, pharmaci-), so the explicit suffix can extend to
// the end of that word; never enter a different word in the middle. Audited
// ambiguous roots (eau, bus, parent, sport, livre etc.) have exact whole-word
// forms below and cannot pick arbitrary prefixes either.
const wordRoot=rx=>new RegExp('(?:^|[^a-z0-9])(?:'+rx.source+')[a-z]*(?=$|[^a-z0-9])',rx.flags);
const domain=[
 ['police','Police et gendarmerie',/\bpoliciers?\b|\bpolice\b|gendarm|forces? de l.ordre|\bbac\b|brav.m|\bigpn\b|\biggn\b/,/\bpoliciers?\b|\bpolice\b|gendarm|forces? de l.ordre|\bbac\b|brav.m|\bigpn\b|\biggn\b/],
 ['discrimination','Racisme et discriminations',/racis|discrimin|antisémit|antisemit|islamophob|xenophob|controle au facies|faci[eè]s|couleur de peau|\bnoir[e]?s?\b/,/racis|discrimin|antisemit|islamophob|xenophob|controle[ s]+d.identite|controle[s]? au facies|faci[eè]s|defenseur des droits/],
 ['pharmacy','Pharmacie et médicaments',/pharmacien|pharmacie|officine|preparateur en pharmacie|medicaments?/,/pharmacien|pharmacie|officine|medicaments?|dispensation|deserts? pharmaceutiques/],
 ['medicine','Médecins et soins',/medecin|generaliste|specialiste|interne en medecine/,/medecins?|medecine|deserts? medicaux|installation|tarifs? des consultations|numerus clausus|convention medicale/],
 ['nursing','Soignants et infirmiers',/infirmie|aide.soign|soignants?|sage.femme/,/infirmie|aide.soign|soignants?|sage.femme|personnels? hospitalier|personnels? de sante/],
 ['teacher','Enseignants et professeurs',/\bprofs?\b|professeurs?|enseignant|instituteur|prof des ecoles|education nationale/,/\bprofs?\b|professeurs?|enseignant|instituteur|prof des ecoles|education nationale/],
 ['farm','Agriculteurs',/agriculteur|paysan|eleveur|exploitation agricole|viticulteur|maraicher/,/agriculteur|paysan|eleveur|exploitation agricole|prix agricoles|pac\b|agriculture/],
 ['military','Militaires',/militaire|soldat|armees?|\bmarin\b/,/militaire|soldat|armees?|reserviste militaire|personnels? de la defense/],
 ['fire','Pompiers et secours',/pompiers?|sapeur.pompier|secouriste/,/pompiers?|sapeur.pompier|securite civile|secours d.urgence/],
 ['publicworker','Fonction publique',/fonctionnaire|agent public|fonction publique|agent territorial/,/fonctionnaire|agent[s]? publics?|fonction publique|point d.indice|statut public|agent[s]? territoria/],
 ['transportjob','Chauffeurs et transporteurs',/chauffeur|routier|transporteur|livreur|taxi|\bvtc\b/,/chauffeur|routier|transporteur|livreur|taxi|\bvtc\b|fret routier|transport routier/],
 ['shop','Commerçants et artisans',/commercant|artisan|boulanger|restaurateur|coiffeur|petit commerce/,/commercant|artisan|boulanger|restaurateur|coiffeur|petits? commerce|commerce de proximite/],
 ['hospital','Hôpital et personnel hospitalier',/hopital|hospitalier|\bchu\b|\buch\b/,/hopital|hospitalier|\bchu\b|personnels? de sante/],
 ['legal','Justice et professions juridiques',/avocat|juriste|magistrat|notaire|greffier/,/avocat|juriste|magistrat|notaire|greffier|justice/],
 ['tech','Numérique, ingénierie et recherche',/developpeur|informaticien|ingenieur|chercheur|technicien|data scientist|informatique/,/developpeur|informaticien|ingenieur|chercheur|technicien|numerique|recherche|informatique|intelligence artificielle/],
 ['culturejob','Culture et intermittence',/artiste|musicien|intermittent|com[eé]dien|cinema|spectacle/,/artiste|musicien|intermittent|comedien|cinema|spectacle|culture/],
 ['industry','Industrie et ouvriers',/ouvrier|usine|industrie|mecanicien|soudeur|metallurg/,/ouvrier|usine|industrie|mecanicien|soudeur|metallurg|emplois? industriels?/],
 ['construction','Bâtiment et construction',/\bbtp\b|macon|electricien|plombier|batiment|construction/,/\bbtp\b|macon|electricien|plombier|batiment|construction|chantiers?/],
 ['students','Étudiants et apprentis',/etudiant|apprenti|alternant|universite|bourse etudiante/,/etudiant|apprenti|alternant|universite|bourses? d.etudes|enseignement superieur/],
 ['unemployment','Assurance chômage',/chomeur|chomage|sans emploi|france travail|licenciement|\bare\b|rupture conventionnelle/,/chomeur|chomage|france travail|licenciement|allocations? chomage|rupture conventionnelle/],
 ['disabled','Handicap et accessibilité',/handicap|\baah\b|invalidite|autisme|accessibilite|aidant/,/handicap|\baah\b|invalidite|autisme|accessibilite|aidants?/],
 ['pensioner','Pensions et retraités',/retraite|retraites|retraite[e]?|pension|trimestre|seniors?/,/retraites?|pensions?|trimestres?|minimum vieillesse|\baspa\b|annuite/],
 ['tenant','Locataires et loyers',/\blocataires?\b|loyer|loue|\bbail\b|hlm|logement social/,/\blocataires?\b|\bloyers?\b|\bbaux?\b|\bbailleurs?\b|logements? sociaux|logement social|\bhlm\b|expulsion locative|\bapl\b/],
 ['owner','Propriétaires immobiliers',/proprietaire|bailleur|patrimoine immobilier|taxe fonciere|residence secondaire/,/proprietaire|bailleur|taxe fonciere|patrimoine immobilier|logements? vacants?|location meublee|residence secondaire/],
 ['children','Enfants et parentalité',/\b(?:enfants?|enfances?|creches?|parents?|meres?|peres?|mamans?|papas?|parental(?:e?s?|ite)|maternites?|paternites?|gardes? d[' ]enfants?|monoparental(?:e?s?|ite)|allocations? familiales?)\b/,/\b(?:enfants?|enfances?|creches?|parents?|parental(?:e?s?|ite)|maternites?|paternites?|gardes? d[' ]enfants?|monoparental(?:e?s?|ite)|allocations? familiales?)\b/],
 ['rsa','RSA et minima sociaux',/\brsa\b|minima sociaux|revenu de solidarite/,/\brsa\b|minima sociaux|revenu de solidarite|minimum social|revenu minimum/],
 ['activitybenefit','Prime d’activité',/prime d.activite/,/prime d.activite/],
 ['familybenefit','Allocations familiales',/allocations? familiales|\bcaf\b/,/allocations? familiales|prestations? familiales|quotient familial/],
 ['taxincome','Impôt sur le revenu',/impot sur le revenu|\bir\b|revenu imposable|tranche fiscale|fiscalite/,/impot sur le revenu|revenu imposable|tranches? d.impot|bareme fiscal|quotient familial/],
 ['inheritance','Successions et donations',/heritage|succession|donation|herite|heritier/,/heritage|succession|donation|droits? de mutation|heritier/],
 ['housingenergy','Rénovation et chauffage',/isolation|renovation|ma prime renov|maprimerenov|fioul|pompe a chaleur|chauffage/,/isolation|renovation energetique|maprimerenov|ma prime renov|fioul|pompes? a chaleur|chauffage/],
 ['healthcost','Remboursements et reste à charge',/mutuelle|remboursement|reste a charge|securite sociale|medicaments?|franchise medicale/,/mutuelle|remboursement|reste a charge|franchise medicale|securite sociale integrale|ticket moderateur/],
 ['rightsstatus','Nationalité et titres de séjour',/nationalite|titre de sejour|naturalisation|etranger|immigration|asile|droit du sol/,/nationalite|titres? de sejour|naturalisation|etranger|immigration|asile|droit du sol|priorite nationale/],
 ['rural','Ruralité et services de proximité',/rural|campagne|village|commune|outre.mer|territoire/,/rural|campagne|village|commune|outre.mer|territoire|deserts? medicaux/],
 ['entrepreneur','Indépendants et entreprises',/independant|auto.entrepreneur|micro.entrepreneur|freelance|entreprise|liberal|societe|\bsasu\b|\bsarl\b|\bpme\b/,/independant|auto.entrepreneur|micro.entrepreneur|entreprises?|professions? liberales|pme\b|tpe\b|cotisations patronales/],
 ['hours','Horaires, congés et travail',/heures? supplementaires?|temps partiel|temps plein|horaires?|conges?|cdd|cdi|contrat de travail/,/heures? supplementaires?|temps partiel|temps plein|horaires?|conges?|cdd|cdi|contrat[s]? de travail|temps de travail|semaine de \d+ heures/],
 ['food','Alimentation et courses',/alimentation|courses|nourriture|alimentaire/,/alimentation|alimentaire|produits de premiere necessite|prix agricoles|cantines?/],
 ['train','Transports collectifs',/\b(?:trains?|metros?|trams?|tramways?|bus|autobus|minibus|trolleybus|autocars?|transports? (?:collectifs?|en commun|publics?)|sncf|rails?|ferroviaires?)\b/,/\b(?:trains?|metros?|trams?|tramways?|bus|autobus|minibus|trolleybus|autocars?|transports? (?:collectifs?|en commun|publics?)|sncf|rails?|ferroviaires?)\b/],
 ['roads','Péages et routes',/peage|autoroute|route|voiture/,/peages?|autoroutes?|routes?|voiture|transport individuel/],
 ['institutions','Institutions et démocratie',/constitution|institutions|referendum|parlement|vote|election|democratie/,/constitution|institutions|referendum|parlement|vote|election|democratie|assemblee nationale|senat|representativite/],
 ['foreign','Europe et relations internationales',/europe|otan|diplomatie|international|frontieres|politique etrangere/,/europe|otan|diplomatie|international|frontieres|politique etrangere|traite|union europeenne/],
 ['publicfin','Dépenses, dette et budget',/dette|budget|depenses publiques|deficit/,/dette|budget|depenses publiques|deficit|finances publiques|administration/],
 ['media','Culture, médias et sport',/\b(?:cultures?|culturels?|culturelles?|medias?|sports?|sportifs?|sportives?|cinemas?|cinematographiques?|livres?|litteratures?|musiques?|musicaux?|musicales?|audiovisuels?|audiovisuelles?|patrimoine culturel)\b/,/\b(?:cultures?|culturels?|culturelles?|medias?|sports?|sportifs?|sportives?|cinemas?|cinematographiques?|livres?|litteratures?|musiques?|musicaux?|musicales?|audiovisuels?|audiovisuelles?|patrimoine culturel)\b/],
 ['environment','Climat, nature et eau',/\b(?:climats?|climatiques?|ecologies?|ecologiques?|ecologistes?|nature|naturels?|naturelles?|pollutions?|polluants?|eau|eaux|environnements?|environnementaux?|environnementales?|biodiversite|transition ecologique)\b/,/\b(?:climats?|climatiques?|ecologies?|ecologiques?|ecologistes?|nature|naturels?|naturelles?|pollutions?|polluants?|eau|eaux|environnements?|environnementaux?|environnementales?|biodiversite|transition ecologique)\b/],
 ['justice','Justice et procédure',/justice|avocat|magistrat|tribunal|prison|peines/,/justice|avocat|magistrat|tribunal|prison|peines|procedure|penal/],
 ['safety','Sécurité et justice',/securite|justice|delinquance|victime|prison|magistrat/,/securite|justice|delinquance|victime|prison|magistrat/],
].map(([id,label,query,measure])=>[id,label,wordRoot(query),wordRoot(measure)]);
export const issueTopics=[...domain.map(([id,label])=>[id,label,'']),...topics.filter(t=>t[0]!=='other')];
const config=Object.fromEntries(domain.map(([id,label,query,measure])=>[id,{label,query,measure}]));
const topicPattern=Object.fromEntries(Object.entries({...pattern,family:/\b(?:enfants?|enfances?|creches?|familles?|parents?|parental(?:e?s?|ite)|natalite|allocations? familiales?)\b/}).map(([id,rx])=>[id,id==='other'?rx:wordRoot(rx)]));
export const issueLabel=id=>issueTopics.find(t=>t[0]===id)?.[1]||'Recherche libre';
const common=/\b(?:je|suis|un|une|des|du|de|la|le|les|et|ou|en|mon|ma|mes|j|ai|avec|pour|ans|euros|par|mois|a|me|moi|qui|quoi|que|sur|dans|personne|situation|france|fait|travaille)\b/g;
// Suppress the explicitly absent entities in a personal-context query. This is
// NOT an eligibility decision: users can still explicitly choose any public topic.
// Keep positive mentions in other clauses and don't strip public subjects such as
// "sans emploi", "sans domicile" or an open question about absence of benefits.
export function queryTextForSearch(text){
 return norm(text).replace(/’/g,"'")
  .replace(/\b(?:je\s+n[' ]ai|n[' ](?:ai|a)|je\s+ne\s+(?:possede|conduis))\s+plus\s+(?:de\s+|d'\s*)(?:enfants?|voitures?|automobiles?|vehicules?)\b/g,' ')
  .replace(/\b(?:sans|sans aucun(?:e|s|es)?|aucun(?:e|s|es)?|zero|0|pas\s+(?:de\s+|d'\s*))\s*(?:enfants?|voitures?|automobiles?|vehicules?|proprietaires?)\b/g,' ')
  .replace(/\b(?:ne\s+suis\s+pas|n'\s*est\s+pas|pas)\s+(?:un\s+|une\s+)?proprietaires?\b/g,' ');
}
export function queryIssues(text){
 const s=queryTextForSearch(text);
 // Specific policy domains first. No personal score or preferred candidate.
 const specific=domain.filter(x=>x[2].test(s)).map(x=>x[0]);
 const usual=topics.filter(([id])=>id!=='other'&&topicPattern[id]?.test(s)).map(t=>t[0]);
 if(/\bsmic\b/.test(s))usual.unshift('smic');
 if(/\b(?:voitures?|trajets?|conduit|conduis|conduire|carburants?|essence|gazole|diesel)\b/.test(s))usual.push('fuel');
 if(/\bsalarie|\bbrut\b|\bnet\b|\bsalaire/.test(s))usual.push('wage');
 if(/\bapl\b/.test(s))usual.push('apl');
 const ids=[...new Set([...specific,...usual])];
 // General security is redundant for a direct police query; the user can still inspect that tab.
 return ids.length?ids:['search'];
}
export function normalizeSearch(text){return queryTextForSearch(text).replace(common,' ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!/^\d+$/.test(x))}
const normalizedMeasures=new WeakMap();
function normalizedMeasure(m){let text=normalizedMeasures.get(m);if(text===undefined){text=(norm(m.title)+' '+norm(m.detail)).replace(/’/g,"'");normalizedMeasures.set(m,text)}return text}
export function matchMeasure(m,id,query=''){
 const text=normalizedMeasure(m);
 if(id==='search'){const terms=normalizeSearch(query);return terms.length>0&&terms.some(t=>new RegExp('(?:^|[^a-z])'+t.replace(/[^a-z0-9]/g,'')+'(?:s|es)?(?:[^a-z]|$)').test(text))}
 if(id==='overview')return false;
 if(id==='discrimination'){
   // Prevent unrelated health-status and gender-only announcements from being treated as racial-specific.
   if(/statut medical|discrimination basee sur le statut medical/.test(text))return false;
 }
 const r=config[id]?.measure||topicPattern[id];
 return Boolean(r?.test(text));
}
// Hand-audited direct implications for the two requested examples; indices refer to dated corpus.
const police={
 'gabriel-attal':{
  54:['Moyens','Budgets de l’Intérieur protégés des économies annoncées.'],
  108:['Organisation','Les fichiers police, gendarmerie, justice et école seraient interconnectés.'],
  119:['Effectifs','47 000 réservistes mobilisés en priorité sur la voie publique.'],
  120:['Police municipale','Police municipale armée et formée obligatoire dans les villes de plus de 10 000 habitants.'],
  121:['Affectation','Objectif de diviser par deux les affectations aux tâches de bureau et de redéployer des agents sur le terrain.'],
  236:['Compétences','Pouvoirs de police des maires renforcés.']
 },
 'olivier-becht':{
  118:['Conditions de travail','Objectif : 70 % du temps de travail des policiers et gendarmes sur le terrain, procédures simplifiées.'],
  119:['Effectifs','10 000 recrutements municipaux/intercommunaux annoncés ; périmètre à confirmer.'],
  120:['Affectation','Possibilité de créer une police des transports intercommunale.'],
  122:['Moyens','Renforcement des moyens d’enquête de la police judiciaire.'],
  137:['Protection juridique','Protection accrue proposée pour les policiers qui agissent en légitime défense.'],
  140:['Missions','Assistance policière automatique prévue pour l’expulsion des squatteurs.'],
  151:['Effectifs','10 000 policiers supplémentaires affectés aux frontières, selon le programme.'],
  167:['Missions','Création d’une police spécialisée dans la surveillance d’internet et de chaînes satellitaires.'],
  174:['Renforts','Engagement citoyen de dix mois pouvant inclure la police ou la gendarmerie.'],
  218:['Organisation','Projet de police européenne des frontières et d’agence européenne d’enquête.']
 },
 'juan-branco':{
  21:['Hiérarchie','Remplacement prévu de dirigeants de la police et du renseignement.'],
  47:['Organisation','Police nationale placée sous autorité communale, hors police judiciaire et maintien de l’ordre.'],
  48:['Affectation et primes','Suppression des BAC, redéploiement vers la proximité et fin des primes à la performance.'],
  50:['Procédures','Récépissé à chaque contrôle, enregistrement des interventions, port du matricule et inspection indépendante.'],
  51:['Droits professionnels','Dissolution puis refonte des syndicats de police et modification de la gestion des carrières.']
 },
 'clara-egger':{
  63:['Relations au public','Objectif de renforcer la confiance avec les citoyens ; modalités non chiffrées.'],
  67:['Missions','Les citoyens pourraient fixer les missions et les règles de conduite via une initiative citoyenne.']
 },
 'anasse-kazib':{18:['Organisation','Dissolution des corps spéciaux de police proposée ; devenir de chaque agent non précisé.']},
 'francis-lalanne':{5:['Procédures','Enregistrement des interventions par caméra, accessible aux huissiers selon le projet.']},
 'david-lisnard':{
  4:['Moyens','Réorientation d’une partie des dépenses publiques vers police, justice et défense.'],
  122:['Moyens','Plan décennal de remise à niveau de la police nationale.'],
  123:['Conditions de travail','Au moins 50 % du temps de travail sur le terrain ; simplification administrative et modernisation des outils.'],
  124:['Compétences','Communes volontaires autorisées à armer leurs agents municipaux et à leur donner davantage de compétences.'],
  125:['Organisation','Police territoriale décentralisée avec pouvoirs de police judiciaire.']
 },
 'jean-luc-melenchon':{
  201:['Affectation','Rétablissement de la police de proximité, démantèlement des BAC et BRAV-M ; devenir individuel à préciser.'],
  202:['Organisation','Intégration progressive des polices municipales à une police de proximité, nouvelle hiérarchie.'],
  203:['Discipline','Inspection indépendante rattachée au Défenseur des droits, dotée d’un pouvoir disciplinaire.'],
  204:['Conditions d’intervention','Modification des équipements autorisés dans la police du quotidien et le maintien de l’ordre.'],
  206:['Cadre juridique','Abrogation de la loi sur le refus d’obtempérer ; pas de présomption de légitime défense.'],
  207:['Procédures','Récépissé à remettre lors des contrôles d’identité.'],
  210:['Moyens','Renfort des effectifs spécialisés et doublement annoncé des moyens de la police scientifique.']
 },
 'marine-le-pen':{
  87:['Protection juridique','Poursuites et exécution des peines renforcées, notamment en cas d’agression d’un policier.'],
  144:['Affectation','Renforts spécialisés annoncés aux Antilles pour lutter contre le narcotrafic.']
 },
 'edouard-philippe':{
  0:['Missions','Pouvoirs d’intervention accrus envisagés dans des zones et périodes définies ; mesures d’exception.'],
  12:['Conditions d’exercice','Contrôle systématique des fonctions sensibles et réforme des habilitations de sécurité.'],
  15:['Protection juridique','Peines minimales pour les atteintes les plus graves aux policiers et gendarmes.'],
  108:['Missions','Possibilité pour les parents de faire vérifier certains antécédents par la police.']
 },
 'florian-philippot':{47:['Affectation','Police de proximité visible et permanente rétablie.'],48:['Missions','Recentrage des missions ; détail non précisé.']},
 'natacha-polony':{58:['Formation','Formation des policiers au repérage des violences envers les enfants et au recueil de leur parole.'],115:['Moyens','Renforcement des moyens de police et de douane aux Antilles.']},
 'bruno-retailleau':{61:['Protection juridique','Élargissement proposé des cas de déchéance de nationalité notamment pour l’assassinat de policiers.'],88:['Protection juridique','Proposition visant surtout les enseignants, par rapprochement avec la protection des policiers.'],148:['Missions','Police de l’environnement hors chasse transférée à la gendarmerie.']},
 'fabien-roussel':{15:['Affectation','Rétablissement de la police de proximité annoncé.']},
 'dominique-de-villepin':{147:['Organisation','Secrétariat d’État à la police judiciaire créé ; quatre priorités pénales.'],150:['Effectifs','Environ 1 000 policiers expérimentés répartis dans 75 brigades spécialisées, selon le programme.'],154:['Compétences','Contrats pluriannuels de renfort et extension possible des pouvoirs judiciaires municipaux.']}
};
const equality={
 'gabriel-attal':{248:['Emploi et logement','Tests de discrimination dans les entreprises et l’accès au logement, résultats publiés, sanctions renforcées.'],249:['Recrutement','Audit anti-discrimination annoncé pour les algorithmes de sélection des CV.']},
 'juan-branco':{50:['Contrôles d’identité','Récépissé lors des contrôles, enregistrement des interventions et inspection indépendante.']},
 'anasse-kazib':{22:['Cadre juridique','Abrogation proposée de lois qualifiées de racistes ou islamophobes, notamment la loi de 2004 ; texte juridique exact à préciser.']},
 'jean-luc-melenchon':{207:['Contrôles d’identité','Récépissé obligatoire destiné à lutter contre les contrôles au faciès.'],229:['Moyens et recours','Plan antiraciste doté d’un milliard d’euros et création d’un commissariat à l’égalité.'],230:['Emploi, logement, études','Testing généralisé, sanctions possibles et expérimentation de candidatures anonymes.'],287:['Sport','Nouvelle autorité indépendante pour les signalements, sanctions et accompagnement des victimes.']},
 'dominique-de-villepin':{214:['Cadre juridique','Commission chargée de proposer des réformes contre le racisme, l’antisémitisme et l’islamophobie.'],215:['Recours','Défenseur des droits autorisé à infliger des amendes pour discrimination, notamment dans l’accès à l’emploi, au logement et aux soins.']}
};
const curated={
 pharmacy:{
  'gabriel-attal':{74:['Missions en officine','Élargissement annoncé des soins simples aux pharmaciens, infirmiers et kinés ; périmètre réglementaire à préciser.'],77:['Coordination','Participation des pharmaciens aux équipes de premier recours, réponse en 48 h visée.']},
  'olivier-becht':{65:['Rémunération et missions','Pharmacien traitant rémunéré au forfait par patient, renouvellement de certaines ordonnances et délivrance à la dose.'],60:['Maillage territorial','Objectif d’une pharmacie accessible en moins de 30 minutes.']},
  'juan-branco':{161:['Industrie pharmaceutique','Création d’une industrie publique, participations forcées dans des laboratoires de recherche.'],162:['Information professionnelle','Interdiction des visiteurs médicaux et de la publicité pour les médicaments.']},
  'jean-luc-melenchon':{18:['Industrie pharmaceutique','Relocalisation de 80 principes actifs en cinq ans.'],56:['Approvisionnement','Pôle public pour médicaments, production de vaccins et stocks de produits essentiels.']},
  'edouard-philippe':{122:['Missions en officine','Suivi de maladies chroniques, prévention, renouvellements et dépistage de l’hypertension en officine.'],123:['Coordination','Pharmacien intégré à l’équipe de soins pour les personnes âgées ou handicapées.'],136:['Industrie pharmaceutique','Prime annoncée aux médicaments produits dans l’UE ; modalités à préciser.']},
  'natacha-polony':{50:['Coordination','500 maisons de santé créées ou labellisées ; association accrue des pharmaciens et infirmiers.']},
  'david-lisnard':{48:['Approvisionnement','Consortium pharmaceutique européen : achats regroupés, production relocalisée et prix garantis.']}
 },
 teacher:{
  'gabriel-attal':{6:['Rémunération','+200 € nets par mois, pouvant aller jusqu’à +500 € selon les modalités annoncées.'],2:['Conditions de travail','Objectif de remplacer tous les professeurs absents.'],14:['Recrutement','Accès de professionnels du privé au métier d’enseignant.']},
  'olivier-becht':{77:['Rémunération','1,8 SMIC pour un professeur des écoles débutant.'],76:['Formation','Rétablissement d’écoles normales pour la formation initiale.'],78:['Recrutement','Établissements autorisés à recruter leurs enseignants.']},
  'juan-branco':{151:['Conditions de travail','Uniforme prévu pour les professeurs des écoles.']},
  'raphael-glucksmann':{54:['Rémunération','Revalorisation annoncée de tous les enseignants, jusqu’à 25 % en milieu de carrière.']},
  'david-lisnard':{52:['Rémunération','Hausse annoncée de 20 % du salaire enseignant en cinq ans.'],51:['Recrutement','Chefs d’établissement responsables du recrutement.'],53:['Statut','Création d’un corps unique d’enseignants contractuels.']},
  'edouard-philippe':{86:['Rémunération','Hausse moyenne de 20 % des rémunérations enseignantes, pas une hausse uniforme.'],95:['Formation','Rétablissement des écoles normales.']},
  'natacha-polony':{22:['Rémunération','Revalorisation annoncée d’au moins 20 %.'],21:['Formation','100 h de formation par an pour chaque professeur.'],45:['Mobilité','Modification des règles de mutation des enseignants.']},
  'bruno-retailleau':{79:['Rémunération','+135 € nets par mois en début de carrière.'],98:['Formation','Recrutement dès la licence et suppression des INSPE.'],88:['Protection juridique','Agressions d’enseignants sanctionnées comme celles des policiers.']},
  'fabien-roussel':{20:['Effectifs','Recrutement annoncé de 90 000 enseignants.'],23:['Effectifs','Objectif de 90 000 recrutements enseignants sur cinq ans (même engagement).']},
  'dominique-de-villepin':{82:['Rémunération','Revalorisation d’au moins 10 % des métiers de l’enseignement.'],83:['Conditions de travail','Deux enseignants par classe, groupes plus petits et tutorat.']}
 },
 unemployment:{
  'gabriel-attal':{28:['Durée et ouverture des droits','Indemnisation au plus 15 mois ; au moins 8 mois travaillés pour ouvrir les droits.'],52:['Prestations','Pas de revalorisation pendant l’année blanche prévue en 2028 ; exemptions annoncées.']},
  'olivier-becht':{23:['Remplacement du dispositif','CDI universel à la place du chômage, du RSA et des aides au logement ; pas d’autre prestation en cas de rupture ou faute grave selon le projet.']},
  'juan-branco':{129:['Montant et durée','Dégressivité dès la première année ; démission ouvrant trois mois de droits une fois tous les cinq ans.']},
  'jean-luc-melenchon':{40:['Reprise d’activité','Emploi proposé aux chômeurs de longue durée volontaires, au moins au SMIC.'],41:['Droits','Rétablissement des règles de calcul et durée d’avant les réformes ; suppression de l’obligation d’activité du RSA.']},
  'edouard-philippe':{50:['Durée','Maximum de 12 mois pour les moins de 50 ans, contre 18 mois dans la situation de référence du programme.'],52:['Rupture conventionnelle','Délai de 3 à 6 mois après un arrêt maladie.']},
  'bruno-retailleau':{19:['Durée et montant','Arrêt après trois offres raisonnables refusées ; dégressivité accélérée au-dessus de 3 000 € nets.'],20:['Rupture conventionnelle','Plafond de six mois d’indemnisation après rupture conventionnelle.']},
  'dominique-de-villepin':{33:['Remplacement du dispositif','Revenu de transition dans une sécurité sociale professionnelle avec droit à la reconversion.']}
 },
 nursing:{
  'gabriel-attal':{74:['Missions','Transfert de certains soins simples vers infirmiers, pharmaciens et kinés.'],77:['Coordination','Équipes de premier recours chargées de trouver une réponse aux soins non urgents sous 48 h.']},
  'olivier-becht':{58:['Logement','Priorité de logement près du travail pour les soignants et pompiers travaillant de nuit.'],72:['Rémunération','Actes de prévention aussi bien payés que les soins ; un infirmier par collège et lycée à terme.']},
  'david-lisnard':{37:['Missions','Accès direct à un infirmier compétent, remboursé, sans passer par le médecin traitant.'],41:['Rémunération','Augmentation des salaires des soignants selon expérience et responsabilité, montant non publié.'],42:['Cotisations','Exonération des cotisations des soignants libéraux retraités en cumul emploi-retraite.']},
  'marine-le-pen':{77:['Effectifs','Une infirmière scolaire par établissement, de l’école au lycée.']},
  'edouard-philippe':{120:['Effectifs','10 000 infirmiers en pratique avancée supplémentaires annoncés.'],122:['Missions','Suivi des maladies chroniques, prévention et renouvellement de traitements élargis.'],124:['Obligation','Vaccination grippe obligatoire proposée pour les soignants.']},
  'florian-philippot':{19:['Choix individuel','Liberté vaccinale annoncée pour les soignants et les citoyens.']},
  'natacha-polony':{51:['Conditions de travail','Suppression de tâches administratives jugées inutiles et meilleure orientation des soins non urgents.']},
  'fabien-roussel':{8:['Effectifs','100 000 recrutements de personnels de santé annoncés.']}
 },
 activitybenefit:{
  'juan-branco':{128:['Suppression','Prime d’activité supprimée ; aucun montant individuel de compensation calculable ici.']},
  'raphael-glucksmann':{3:['Recalibrage','Prime d’activité recalibrée pour neutraliser les effets négatifs de sa réforme salariale, à coût global constant.']},
  'bruno-retailleau':{15:['Remplacement','RSA, prime d’activité et ASS remplacés par un revenu d’incitation à l’activité ; règles et montant changeraient.']}
 },
 tenant:{
  'gabriel-attal':{63:['Garantie','État caution de tous les locataires.'],62:['Impayés','Recouvrement des loyers impayés pris en charge par l’État.']},
  'juan-branco':{221:['Aide au logement','APL supprimées, accompagnées d’un plan anti-spéculation ; impact net sur loyer inconnu.'],222:['Bail HLM','Bail limité à 5 ans renouvelable une fois.']},
  'jean-luc-melenchon':{77:['Protection du logement','Interdiction des expulsions sans relogement ; abrogation de la loi Kasbarian.'],79:['Loyer','Gel puis encadrement général des loyers.'],81:['Garantie','Création d’une garantie universelle des loyers.']},
  'marine-le-pen':{48:['Conditions d’accès','Priorité nationale en matière de logement social et APL réservées aux Français selon le projet.'],50:['Accession','Locataires HLM autorisés à acheter leur logement avec les loyers comptés comme apport.']},
  'edouard-philippe':{145:['Loyer','Décision d’encadrement confiée aux maires.'],151:['Loyer HLM','Suppression de la réduction de loyer de solidarité.'],152:['Loyer HLM','Application systématique des surloyers dans le logement social.']},
  'natacha-polony':{16:['Loyer','Loyer maximal calculé nationalement par points selon caractéristiques du logement.'],17:['Loyer','Gel pendant cinq ans des loyers plafonnés, hors amélioration du bien.']},
  'bruno-retailleau':{139:['Loyer','Suppression de l’encadrement des loyers.'],135:['Accession','Vente annoncée de près de 86 000 pavillons HLM à leurs locataires.']}
 },
 disabled:{
  'jean-luc-melenchon':{226:['Allocation','AAH portée au niveau du SMIC ; modalités de calcul à préciser.'],67:['Accompagnement','AESH intégrés à la fonction publique.']},
  'edouard-philippe':{158:['Allocation et emploi','Cumul de l’AAH et du salaire pendant un an après la reprise d’activité.'],157:['Aidants','Quinze jours de répit par an garantis aux proches aidants.']},
  'natacha-polony':{75:['Allocation et emploi','Conserver une part de l’AAH en travaillant, montant non chiffré.'],76:['Aidants','Congé handicap rémunéré de 16 semaines pour les parents et proches.']},
  'juan-branco':{171:['Démarches','Guichet unique et recentralisation de la politique du handicap.'],173:['Aidants','Création d’un statut de l’aidant.']},
  'bruno-retailleau':{18:['Allocation','Plafond des aides sociales à 70 % du SMIC par adulte, handicap exclu du plafonnement annoncé.']},
  'dominique-de-villepin':{73:['Accès aux aides','Suppression de la barrière d’âge de 60 ans pour l’aide au handicap.']},
 },
 familybenefit:{
  'olivier-becht':{43:['Allocation','Allocations familiales dès le premier enfant, plafonnées au-delà du cinquième.']},
  'bruno-retailleau':{104:['Allocation','Revenu familial annoncé de 240 € par mois et par enfant dès le premier ; dispositifs remplacés à examiner.']},
  'marine-le-pen':{85:['Condition d’accès','Suppression des allocations familiales des familles de récidivistes selon la proposition.']},
  'eric-zemmour':{0:['Condition d’accès','Prestations sociales non contributives, allocations familiales et logement social réservés aux Français selon le projet.']}
 }
};
const mechanisms=[
 ['Suppression',/\b(supprim|abrog|abol|dissou|demantel|fin d[eu'])/],
 ['Création',/\b(creer|creation|instaur|mettre en place|nouveau droit|nouvelle autorite)/],
 ['Hausse / renforcement',/\b(augment|revaloris|doubl|renforc|recrut|major|hausse)/],
 ['Baisse / réduction',/\b(baiss|diminu|reduc|reduir|plafonn|gel[er ]|exoner)/],
 ['Condition d’accès',/\b(conditionner|reserver|priorite|eligib|exclur|criteres|acces)/],
 ['Organisation / réforme',/\b(reform|reorganis|fusion|transfer|decentrali|simplifi|remplac|rattacher)/],
 ['Obligation / contrôle',/\b(oblig|impos|interdi|controle|sanction|punir|autoriser)/],
 ['Financement',/\b(financ|budget|investir|investissement|dotation|milliard)/],
];
// Mechanism extraction is a description, never an impact/eligibility verdict.
// Do not label a negated proposal as the corresponding positive action.
function affirmedMechanism(title,rx){
 for(const hit of title.matchAll(new RegExp(rx.source,'g'))){
  const left=title.slice(Math.max(0,hit.index-70),hit.index);
  const right=title.slice(hit.index+hit[0].length);
  // Negation ends at punctuation, a new clause, or a lexical action. This
  // conservative local scope prevents "sans baisse de salaire" becoming Baisse.
  if(/\b(?:sans|ni|non|pas|jamais|aucun(?:e|s|es)?|absence d[eu'])(?:\s+(?:de|d'|du|des|la|le|les|une?|aucun(?:e)?|jamais|plus|reelle?|nouvelle?|forte?|totale?|significative?|immediate?|supplementaire?)){0,4}\s*['-]?\s*$/.test(left))continue;
  if(/(?:\bn[' ]|\bne\s+)$/.test(left)&&/^[a-z]*(?:\s+[a-z]+){0,2}\s+(?:pas|plus|jamais|guere|point)\b/.test(right))continue;
  return true;
 }
 return false;
}
export function effectFor(c,i,m,issue){
 const direct=issue==='police'?police[c.id]?.[i]:issue==='discrimination'?equality[c.id]?.[i]:curated[issue]?.[c.id]?.[i];
 if(direct&&pins[c.id+':'+i]?.[0]===m.title&&pins[c.id+':'+i]?.[1]===m.source)return {kind:direct[0],effect:direct[1],confirmed:true,source:m.source};
 const text=m.title||'',normalizedTitle=norm(text).replace(/’/g,"'");
 const found=mechanisms.filter(([,r])=>affirmedMechanism(normalizedTitle,r));
 const kind=found.some(([k])=>k==='Hausse / renforcement')&&found.some(([k])=>k==='Baisse / réduction')?'Mesures combinées':found[0]?.[0]||'Mesure annoncée';
 // For unreviewed records, faithfully surface the recorded title/description rather
 // than inventing individual implications or a probability of success.
 const detail=m.detail||'';
 const effect=detail&&detail.length<350&&!/proposition hors programme.*le detail figure/i.test(detail)?detail:text;
 return {kind,effect,confirmed:false,source:m.source};
}
export function buildIssue(candidates,issue,query){
 return candidates.map(c=>({...c,matched:c.measures.map((m,i)=>({m,i})).filter(({m})=>matchMeasure(m,issue,query)).map(({m,i})=>({...m,...effectFor(c,i,m,issue),i})).sort((a,b)=>Number(b.confirmed)-Number(a.confirmed)||a.i-b.i)}));
}
