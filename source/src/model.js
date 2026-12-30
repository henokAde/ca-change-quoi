import {boundedAmount} from './security.js';
export const source={
 baseline:'https://www.service-public.gouv.fr/particuliers/actualites/A17008',
 apl:'https://melenchon2027.fr/programme/livre/une-economie-au-service-des-besoins/chapitre2/',
 polony:'https://www.npolony.fr/projet/mesures',
 roussel:'https://www.fabienroussel2027.fr/pages/29YrHRICZrr1AB76d5s0Bj/plafonnement-a-1-60-eur-du-litre-de-carburant'.replace('Hr','Hr').replace('HRIC','HrIC'),
 melenchon:'https://melenchon2027.fr/plans-thematiques/pauvrete/',
 attal:'https://attalpresident.fr/programme/mesures/droit-au-brut',
 kazib:'https://anasse2027.fr/programme',
 glucksmann:'https://monsalaire.glucks2027.fr/methodologie',
 smicR:'https://www.fabienroussel2027.fr/pages/1rwsiNi7SAI0XvTGq0MO4N/nos-propositions',
 arthaud:'https://journal.lutte-ouvriere.org/portail/brochures/meeting-26-septembre-2026-discours-nathalie-arthaud-197446.html',
 lepen:'https://marinelepen.com/actualites/deplacement-a-bruxelles-pour-une-renaissance-europeenne',
};
source.roussel='https://www.fabienroussel2027.fr/pages/29YrHrICZrr1AB76d5s0Bj/plafonnement-a-1-60-eur-du-litre-de-carburant';
const euroFormat=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2});
export const money=n=>euroFormat.format(n)+' €';
export const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const topics=[
 ['smic','Salaire minimum','€'],['wage','Salaires','€'],['apl','APL','⌂'],['fuel','Carburant','⛽'],['energy','Énergie','⚡'],['retirement','Retraites','◷'],['health','Santé','+'],['family','Famille','○'],['jobs','Emploi','◇'],['housing','Logement','⌂'],['tax','Impôts','%'],['education','Éducation','▤'],['rights','Droits','§'],['equality','Égalité','≡'],['business','Entreprises','□'],['security','Sécurité','◇'],['climate','Climat','☀'],['public','Services publics','▣'],['other','Autres thèmes','…']
];
const first=(id,num,headline,url,note)=>({id,num,headline,url,note});
export function calculations(key,state){
 let {basis,unit,apl,litres,price,bill}=state;
 if(key==='smic'){
 const rows=unit==='net'?[
 first('nathalie-arthaud',2200,'Plancher salarial revendiqué',source.arthaud,'Revendication de campagne ; mise en œuvre non garantie.'),
 first('anasse-kazib',2000,'SMIC net annoncé',source.kazib,'Temps plein.'),
 first('raphael-glucksmann',1700,'SMIC net annoncé',source.glucksmann,'Hausse du brut et baisse de CSG ; méthode annoncée pour une personne seule sans enfant.'),
 first('jean-luc-melenchon',1700,'SMIC net annoncé',source.apl,'Temps plein.')]:
 [first('fabien-roussel',2200,'SMIC brut annoncé',source.smicR,'Temps plein.')];
 const ref=basis===''?null:Number(basis);return {title:'Salaire minimum mensuel',unit:'€/mois',rows:rows.map(r=>({...r,value:ref===null?null:Math.max(0,r.num-ref),display:ref===null?money(r.num):(Math.max(0,r.num-ref)>0?'+':'')+money(Math.max(0,r.num-ref)),sub:money(r.num)+' '+unit+'/mois · plancher'})),condition:'Temps plein · comparaison du plancher annoncé, pas du revenu disponible.'};
 }
 if(key==='apl')return {title:'Aide au logement',unit:'€/mois',rows:[{...first('jean-luc-melenchon',10,'APL revalorisée de 10 %',source.apl,'À droit et assiette inchangés ; les effets des autres mesures ne sont pas inclus.'),value:apl===''?null:Number(apl)*.1,display:apl===''?'+10 %':'+'+money(Number(apl)*.1),sub:apl===''?'Montant non renseigné':money(Number(apl))+' → '+money(Number(apl)*1.1)}, {id:'juan-branco',headline:'Suppression des APL',url:'https://ruches.org/le-projet#sec-energie',note:'Le projet prévoit également une lutte contre la spéculation et une garantie universelle des loyers. Leur effet ne peut pas être chiffré ici.',value:apl===''?null:-Number(apl),display:apl===''?'Suppression':'−'+money(Number(apl)),sub:apl===''?'Montant non renseigné':money(Number(apl))+' → 0 € sur la ligne APL'}],condition:'Effet sur la seule ligne APL, pas le coût total du logement.'};
 if(key==='fuel')return {title:'Prix à la pompe',unit:'€/mois',rows:[first('fabien-roussel',1.6,'Plafond annoncé',source.roussel,'Gazole et sans-plomb.'),first('jean-luc-melenchon',1.7,'Objectif de prix à la pompe',source.melenchon,'Première étape annoncée.')].map(r=>{let v=litres!==''&&price!==''?Math.max(0,Number(price)-r.num)*Number(litres):null;return {...r,value:v,display:v===null?money(r.num)+'/L':v>0?'+'+money(v):money(0),sub:money(r.num)+'/L · '+(v===null?'économie non calculée':'économie / mois')}}),condition:'Hypothèse : plafond appliqué, consommation constante.'};
 if(key==='energy')return {title:'TVA énergie',unit:'€/mois',rows:[{...first('marine-le-pen',5.5,'TVA réduite à 5,5 %',source.lepen,'Illustration sur une dépense taxée à 20 %, assiette HT inchangée et baisse intégralement répercutée.'),value:bill===''?null:Number(bill)*(1-1.055/1.2),display:bill===''?'5,5 %':'+'+money(Number(bill)*(1-1.055/1.2)),sub:bill===''?'Taux annoncé':money(Number(bill))+' → '+money(Number(bill)*1.055/1.2)}],condition:'Uniquement sur une base TTC à 20 %, répercussion intégrale.'};
 if(key==='wage')return {title:'Mesures sur le salaire net',unit:'',rows:[
 {id:'gabriel-attal',headline:'Retrait de CSG sur les 3 000 premiers € bruts',display:'Jusqu’à +270 €',sub:'net / mois annoncé',url:source.attal,note:'Financement par économies incluant chômage et prestations sociales. Le revenu disponible complet ne peut pas être déduit.'},
 {id:'anasse-kazib',headline:'Augmentation générale des salaires',display:'+500 €',sub:'hausse annoncée, assiette non précisée',url:source.kazib,note:'La proposition ne précise pas ici la conversion brut/net ni les modalités.'},
 {id:'bruno-retailleau',headline:'Baisse des cotisations au salaire médian',display:'≈ +42 €',sub:'net/mois au salaire médian',url:'https://www.avecretailleau.fr/projet/mesure/rendre-30-milliards-d-euros-aux-salaries-et-aux-entreprises',note:'500 € par an au salaire médian. Financement proposé par réformes du chômage, compte social unique et recettes attendues.'},
 {id:'natacha-polony',headline:'Hausse annoncée jusqu’à 4 500 € brut',display:'+250 €',sub:'net / mois annoncé',url:source.polony,note:'Refonte des cotisations vers la CSG ; conditions et financement à vérifier.'}],condition:'Dispositifs différents · conditions au clic.'};
 return null;
}
export const qualitative={
 retirement:[
  ['anasse-kazib','60 ans / 55 ans pénibilité','Départ plus tôt sans condition d’annuités annoncée.','https://anasse2027.fr/programme/depliant-anasse-2027.pdf'],
  ['jean-luc-melenchon','60 ans','Retour à la retraite à 60 ans proposé.','https://melenchon2027.fr/programme/livre/mettre-en-securite-sociale/chapitre1'],
  ['fabien-roussel','60 ans','Retour à la retraite à 60 ans proposé.','https://www.fabienroussel2027.fr/'],
  ['gabriel-attal','Âge légal supprimé','Départ selon un autre mécanisme ; âge individuel indéterminé.','https://doc.parti.re/2026/Un%20temps%20d%27avance.pdf']
 ],health:[['fabien-roussel','100 % des soins','Remboursement intégral annoncé ; périmètre à préciser.','https://www.fabienroussel2027.fr/']],
 rights:[['jean-luc-melenchon','Droit du sol','Rétablissement intégral proposé.','https://melenchon2027.fr/programme/livre/mettre-en-securite-sociale/chapitre4'],['marine-le-pen','Priorité nationale','Accès à certains droits lié à la nationalité ; modalités légales à préciser.','https://marinelepen.com/actualites/discours-de-marine-le-pen-a-orleans']]
};
export const pattern={
 smic:/\bsmic\b|salaire minimum/,wage:/salaire|remuneration|cotisation|\bcsg\b/,apl:/\bapl\b|aides? (?:au |pour le )?logement/,fuel:/carburant|gazole|essence|pompe|diesel/,energy:/electricite|energie|fioul|chauffage|nucleaire|gaz\b/,retirement:/retraite|pension|annuite|dependance/,health:/sante|soin|hopital|hopitaux|medecin|pharmacie|remboursement|mutuelle/,family:/enfant|creche|famille|parental|natalite|allocations familiales/,jobs:/emploi|chomage|travail|licenciement|contrat|formation professionnelle/,housing:/logement|loyer|locataire|immobilier|proprietaire|hlm/,tax:/impot|fiscal|taxe|succession|patrimoine/,education:/ecole|universite|etudiant|enseignement|college|lycee|bourse/,rights:/nationalite|droit du sol|titre de sejour|immigration|asile|priorite nationale/,equality:/discrimination|racisme|sexisme|egalite|violences faites aux femmes/,business:/entreprise|independant|artisan|pme|commerce/,security:/police|justice|prison|delinquance|securite/,climate:/climat|ecolog|environnement|biodiversite/,public:/service public|territoire|commune|ruralite|fonction publique/,other:/.*/
};
export function amountsFromText(text){
 const s=norm(text).replace(/[\u00a0\u202f]/g,' ');
 const n='(\\d{1,3}(?:[ .]\\d{3})+|\\d+)(?:[,.](\\d{1,2}))?';
 const val=m=>boundedAmount(m[1].replace(/[ .]/g,'')+(m[2]?'.'+m[2]:''));
 let out={};let sal=new RegExp(n+'\\s*(?:€|euros?)\\s*(brut|net)\\b').exec(s);
 if(sal&&val(sal)!==null){out.basis=val(sal);out.unit=sal[3]}
 let a=new RegExp(n+'\\s*(?:€|euros?)\\s*(?:d[’\']?\\s*|d[’\']?\\s*de\\s*|de\\s*)?apl\\b').exec(s)||new RegExp('apl\\s*(?:de|:|=)?\\s*'+n+'\\s*(?:€|euros?)').exec(s);
 if(a&&val(a)!==null)out.apl=val(a);
 let l=new RegExp(n+'\\s*(?:litres?|l)\\b').exec(s);if(l&&val(l)!==null)out.litres=val(l);
 let p=new RegExp(n+'\\s*(?:€|euros?)\\s*(?:/\\s*l\\b|le litre|par litre)').exec(s);if(p&&val(p)!==null)out.price=val(p);
 return out;
}
