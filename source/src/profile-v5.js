/**
 * Deterministic local reader of explicitly stated facts, not an eligibility
 * service. Unknown or contradictory data stays null; no demographic inference.
 */
import {MAX_STORY,boundedAmount} from './security.js';

const plain=value=>String(value??'').slice(0,MAX_STORY).normalize('NFD')
 .replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[\u00a0\u202f]/g,' ')
 .toLowerCase().replace(/\s+/g,' ').trim();
const NUMBER=String.raw`(?<![\d.,-])(\d{1,3}(?:[ .]\d{3})+|\d+)(?:([,.]\d{1,2}))?(?![\d.,])`;
const CURRENCY=String.raw`(?:\s*(?:€|euros?))?`;
const PERIOD=String.raw`(?:\s*(?:/\s*|par\s+)(mois|an|annee|heure|semaine)|\s*(mensuels?|mensuelles?|annuels?|annuelles?|horaires?|hebdomadaires?))?`;
const NAMES={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12};
const periodOf=(...parts)=>{let p=parts.find(Boolean)||'';return /^(?:mois|mensuel)/.test(p)?'month':/^(?:an|annuel)/.test(p)?'year':/^(?:heure|horaire)/.test(p)?'hour':/^(?:semaine|hebdomadaire)/.test(p)?'week':null};
const valueOf=(a,b)=>boundedAmount(a.replace(/[ .]/g,'')+(b?'.'+b.slice(1):''));
const re=(s,flags='g')=>new RegExp(s,flags);
const matchAll=(s,rx)=>[...s.matchAll(rx)];
const boundary=p=>new RegExp('(?:^|[^a-z0-9])(?:'+p+')(?=$|[^a-z0-9])','i');
const negatives=[
 ['hasChildren',false,/\b(?:sans(?:\s+aucun)?|aucun(?:e|s|es)?|pas\s+d[e']|n[' ]ai\s+pas\s+d[e']|n[' ]avons\s+pas\s+d[e']|ne\s+veux\s+pas\s+d[e'])\s*(?:d[' ]\s*)?enfants?\b/g],
 ['hasChildren',false,/\b(?:zero|0)\s+enfants?\b/g],
 ['car',false,/\b(?:sans(?:\s+aucun(?:e)?)?|aucun(?:e)?|pas\s+d[e']|n[' ]ai\s+pas\s+d[e']|n[' ]avons\s+pas\s+d[e'])\s*(?:d[' ]\s*)?(?:une?\s+)?(?:voitures?|automobiles?|vehicules?)\b/g],
 ['car',false,/\bne\s+possede\s+pas\s*(?:de|d[' ]|une?\s+)\s*(?:voiture|vehicule|automobile)\b/g],
 ['owner',false,/\b(?:ni\s+proprietaires?|non[-\s]+proprietaires?|pas\s+proprietaires?|sans\s+(?:etre\s+)?proprietaires?|ne\s+suis\s+pas\s+proprietaires?)\b/g],
 ['tenant',false,/\b(?:ni\s+locataires?|non[-\s]+locataires?|pas\s+locataires?|sans\s+(?:etre\s+)?locataires?|ne\s+suis\s+pas\s+locataires?)\b/g],
 ['receivesApl',false,/\b(?:zero|0)\s+apl\b/g],
 ['receivesApl',false,/\b(?:sans(?:\s+aucune)?|aucune?|pas\s+d[e']|n[' ]ai\s+pas\s+d[e']|ne\s+touche\s+pas(?:\s+d[e'])?|ne\s+percois\s+pas(?:\s+d[e'])?|ne\s+recois\s+pas(?:\s+d[e'])?)\s*(?:d[' ]\s*|l[' ]\s*)?(?:apl|aides?\s+(?:au\s+|pour\s+le\s+)?logement)\b/g],
 ['working',false,/\b(?:ne\s+suis\s+pas|pas)\s+(?:un\s+|une\s+)?salarie(?:e|s|es)?\b/g],
 ['working',false,/\b(?:ne\s+travaille\s+pas|sans\s+emploi|sans\s+travail)\b/g],
 ['retired',false,/\b(?:ne\s+suis\s+pas|pas)\s+(?:encore\s+)?(?:a\s+la\s+retraite|retraite(?:e)?)\b/g],
 ['student',false,/\b(?:ne\s+suis\s+pas|pas)\s+(?:un\s+|une\s+)?etudiant(?:e)?\b/g],
];
const professions=[
 ['pharmacien',/\bpharmacien(?:ne)?s?\b/],['préparateur en pharmacie',/\bpreparat(?:eur|rice)\s+en\s+pharmacie\b/],
 ['médecin',/\bmedecins?\b/],['infirmier',/\binfirmi(?:er|ere)s?\b/],['policier',/\bpolici(?:er|ere)s?\b/],
 ['enseignant',/\b(?:enseignant(?:e)?s?|professeur(?:e)?s?|institut(?:eur|rice)s?)\b/],
 ['ingénieur',/\bingenieurs?\b/],['agriculteur',/\bagricult(?:eur|rice)s?\b/],['artisan',/\bartisan(?:e)?s?\b/],
 ['commerçant',/\bcommercant(?:e)?s?\b/],['chauffeur',/\bchauffeur(?:se)?s?\b/],['ouvrier',/\bouvri(?:er|ere)s?\b/],
 ['développeur',/\bdevelopp(?:eur|euse)s?\b/],['boulanger',/\bboulang(?:er|ere)s?\b/],['aide-soignant',/\baide[- ]soignant(?:e)?s?\b/]
];
const topicPatterns={
 wage:'salaires?|remunerations?|cotisations?|csg|brut|net',
 smic:'smic|salaires? minimum',
 apl:'apl|aides? (?:au |pour le )?logement',
 fuel:'carburants?|gazole|essence|diesel|voitures?|automobiles?|vehicules?|pompe',
 energy:'electricite|energies?|fioul|chauffage|nucleaire|gaz',
 retirement:'retraites?|pensions?|annuites?|trimestres?|dependance',
 health:'sante|soins?|hopit(?:al|aux)|medecins?|pharmacien(?:ne)?s?|pharmacies?|remboursements?|mutuelles?|infirmi(?:er|ere)s?',
 family:'enfants?|creches?|familles?|parents?|parental(?:e)?|monoparental(?:e)?|natalite|allocations familiales',
 jobs:'fonctionnaires?|agents? publics?|emplois?|chomage|travail|licenciements?|contrats?|interim|interimaires?|salarie(?:e)?s?|formation professionnelle',
 housing:'logements?|loyers?|locataires?|immobiliers?|proprietaires?|hlm',
 tax:'impots?|fiscale?|taxes?|successions?|patrimoines?',
 education:'ecoles?|universites?|etudiant(?:e)?s?|enseignement|colleges?|lycees?|bourses?',
 rights:'droits?|nationalite|droit du sol|titre de sejour|immigration|asile|priorite nationale',
 equality:'discriminations?|racisme|sexisme|egalite|violences faites aux femmes',
 business:'entreprises?|independant(?:e)?s?|artisans?|pme|commerce',
 security:'police|justice|prisons?|delinquance|securite|polici(?:er|ere)s?',
 climate:'climat|ecologie|ecologique|environnement|biodiversite|eau|nature',
 public:'fonctionnaires?|agents? publics?|services? publics?|territoires?|communes?|ruralite|fonction publique',
 transport:'bus|metros?|trains?|tram(?:s|ways?)?|transports? collectifs?|transports? en commun',
 culture:'culture|medias?|sports?|livres?|spectacles?|arts?',
};
export function topicsFromText(text){
 const s=plain(text);
 return Object.entries(topicPatterns).filter(([,p])=>boundary(p).test(s)).map(([key])=>key);
}
/** Keep negative statements out of topic lookup without deleting other clauses. */
export function parseProfile(text){
 const raw=plain(text);
 const p={salary:null,income:null,rent:null,apl:null,receivesApl:null,
   fuelLitres:null,fuelPeriod:null,fuelPrice:null,energyBill:null,energyPeriod:null,energyType:null,
   children:null,hasChildren:null,car:null,owner:null,tenant:null,age:null,
   familyStatus:null,status:null,profession:null,working:null,retired:null,student:null,workTime:null,contract:null,
   searchText:'',topics:[],evidence:{},conflicts:[]};
 const seen=new Set(), conflicted=new Set();
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const set=(key,v,evidence)=>{
  if(v===null||v===undefined||conflicted.has(key))return;
  if(seen.has(key)&&!same(p[key],v)){p[key]=null;conflicted.add(key);p.conflicts.push(key);p.evidence[key]+=' | '+evidence;return;}
  seen.add(key);p[key]=v;p.evidence[key]=evidence;
 };
 let positive=raw;
 for(const [key,v,rx] of negatives){for(const m of matchAll(positive,rx)){
  set(key,v,m[0]);if(key==='hasChildren')set('children',0,m[0]);if(key==='receivesApl')set('apl',0,m[0]);
 }
 positive=positive.replace(rx,' ');
 }
 // A negated exact number does not establish zero or that number.
 positive=positive.replace(/\b(?:n[' ]ai|n[' ]avons|ne\s+suis)\s+pas\s+(?:exactement\s+)?(?:\d{1,2}|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+enfants?\b/g,' ');
 // Exclude other explicit negations of relevant nouns, without discarding the
 // whole sentence or matching substrings. Unknown factual values stay null.
 positive=positive.replace(/\b(?:sans|pas\s+d[e']|aucun(?:e|s|es)?|ne\s+suis\s+pas)\s*(?:l[' ]|d[' ]|un(?:e)?\s+)?(?:bus|metros?|trains?|retraites?|pensions?|aides?|mutuelles?|loyers?|impots?|salarie(?:e)?s?|independant(?:e)?s?|fonctionnaires?|enfants?|proprietaires?|locataires?|voitures?|apl|etudiants?)\b/g,' ');
 const searchPositive=positive.replace(/\s+/g,' ').trim();
 // A partner/child's explicitly described personal circumstances are not
 // attributed to the visitor. Their text remains available for topical lookup.
 const normalizedPositive=searchPositive.replace(/\b(?:mon|ma|mes|son|sa|ses|notre|nos)\s+(?:mari|femme|epoux|epouse|conjoint(?:e)?|partenaire|p[eè]re|m[eè]re|parents?|fils|fille|enfants?)\s+(?:est|sont|a|ont|gagne(?:nt)?|touche(?:nt)?|percoi[ts](?:vent)?|travaille(?:nt)?|possede(?:nt)?)\s+[^,;.!?]*(?=$|[,;.!?])/g,' ');

 // Salary: money unit can be omitted but brut or net has to be present;
 // a bare receipt does not identify a salary or imply a monthly basis.
 const salaryRXs=[
  re(NUMBER+CURRENCY+PERIOD+String.raw`\s*(?:en\s+)?(brut|net)(?:te|s|tes)?\b`+PERIOD),
  re(String.raw`\b(?:salaire|remuneration|revenue?\s+salarial(?:e)?)(?:\s*[:=]|\s+(?:de|est\s+de))?\s+(brut|net)(?:te|s|tes)?\s*[:=]?\s*`+NUMBER+CURRENCY+PERIOD),
 ];
 for(const m of matchAll(normalizedPositive,salaryRXs[0])){
  const pre=normalizedPositive.slice(Math.max(0,m.index-35),m.index);
  if(/\b(?:loyer|apl|pension|allocation|retraite|bourse)\s*(?:[:=]|de|est de)?\s*$/.test(pre))continue;
  const amount=valueOf(m[1],m[2]);if(amount!==null)set('salary',{amount,unit:m[5],period:periodOf(m[3],m[4],m[6],m[7])},m[0]);
 }
 for(const m of matchAll(normalizedPositive,salaryRXs[1])){
  const amount=valueOf(m[2],m[3]);if(amount!==null)set('salary',{amount,unit:m[1],period:periodOf(m[4],m[5])},m[0]);
 }
 // Named monetary items. Either orientation accepted; explicit amount and
 // currency, but labels such as "APL 210" are also sufficient.
 function labelledAmount(key,label){
  for(const rx of [
   re(String.raw`\b(?:`+label+String.raw`)\b\s*(?:[:=]|(?:de|est\s+de|a)\s+)?\s*`+NUMBER+CURRENCY+PERIOD),
   re(NUMBER+CURRENCY+PERIOD+String.raw`\s+(?:d[e']\s*|pour\s+|de\s+mon\s+)?(?:`+label+String.raw`)\b`)
  ])for(const m of matchAll(normalizedPositive,rx)){
   const value=valueOf(m[1],m[2]), period=periodOf(m[3],m[4]);if(value===null)continue;set(key,value,m[0]);
   if(key==='apl')set('receivesApl',value>0,m[0]);
   if(key==='energyBill')set('energyPeriod',period,m[0]);
  }
 }
 labelledAmount('rent','loyer');
 labelledAmount('apl','apl|aides? (?:au |pour le )?logement');
 labelledAmount('energyBill',"factures?\\s+(?:d[e']\\s*|de\\s+l'\\s*)?(?:electricite|gaz|energie|chauffage)|budget\\s+(?:energie|chauffage|electricite|gaz)");
 if(/\b(?:touche|percois|recois|beneficie|j[' ]ai|nous\s+avons)\s+(?:de\s+l[' ]|l[' ]|des\s+|une?\s+)?(?:apl|aides? (?:au |pour le )?logement)\b/.test(normalizedPositive))set('receivesApl',true,'APL explicitement perçue');
 const genericRX=re(String.raw`\b(?:je\s+(?:touche|gagne|percois|recois)|revenus?\s*(?:de|:|=)?)\s+`+NUMBER+CURRENCY+PERIOD);
 for(const m of matchAll(normalizedPositive,genericRX)){
  const after=normalizedPositive.slice(m.index+m[0].length,m.index+m[0].length+25);
  if(/^\s*(?:(?:en|d[e'])\s*)?(?:brut|net|apl|loyer|litres?|euros?\s+d[' ]apl|pension|retraite|aides?)\b/.test(after))continue;
  const v=valueOf(m[1],m[2]);if(v!==null)set('income',{amount:v,period:periodOf(m[3],m[4])},m[0]);
 }
 for(const m of matchAll(normalizedPositive,re(NUMBER+String.raw`\s*(?:litres?|l)\b`+String.raw`(?:\s+d(?:e\s+|')\s*(?:carburant|essence|gazole|diesel|fioul))?`+PERIOD))){
  const before=normalizedPositive.slice(Math.max(0,m.index-40),m.index),after=normalizedPositive.slice(m.index+m[0].length,m.index+m[0].length+45);
  // Litres of water/milk and other household items are not motor fuel.
  if(/^(?:\s+d(?:e\s+|')\s*)(?:eau|lait|huile|jus|biere|vin)\b/.test(after))continue;
  if(!/\b(?:roule|carburants?|essence|gazole|diesel|plein|voitures?|automobiles?|vehicules?)\b/.test(before+' '+m[0]+' '+after)&&!/^\s+a\s+\d[\d,. ]*\s*(?:€|euros?)\s*(?:\/\s*l\b|le\s+litre|par\s+litre)/.test(after)&&!/\b(?:litres?|l)\b\s*(?:\/\s*mois|par\s+mois)\s+a\s+\d[\d,. ]*\s*(?:€|euros?)/.test(m[0]+after))continue;
  const v=valueOf(m[1],m[2]);if(v!==null){set('fuelLitres',v,m[0]);set('fuelPeriod',periodOf(m[3],m[4]),m[0]);}
 }
 for(const m of matchAll(normalizedPositive,re(NUMBER+String.raw`\s*(?:€|euros?)?\s*(?:/\s*(?:l|litre)\b|(?:le|par)\s+litre\b)`))){
  const v=valueOf(m[1],m[2]);if(v!==null)set('fuelPrice',v,m[0]);
 }
 // "60 L à 1,85 €" states a contextual unit price without repeating "/L".
 for(const m of matchAll(normalizedPositive,re(String.raw`\b(?:litres?|l)\b(?:\s+(?:d[' ]?essence|de\s+gazole|de\s+carburant))?(?:\s*/\s*mois|\s+par\s+mois)?\s+a\s+`+NUMBER+String.raw`\s*(?:€|euros?)`))){
  const v=valueOf(m[1],m[2]);if(v!==null)set('fuelPrice',v,m[0]);
 }
 const childCount=re(String.raw`\b(\d{1,2}|`+Object.keys(NAMES).join('|')+String.raw`)\s+(?:jeunes?\s+)?enfants?\b`);
 for(const m of matchAll(normalizedPositive,childCount)){const n=Number.isFinite(+m[1])?+m[1]:NAMES[m[1]];set('children',n,m[0]);set('hasChildren',n>0,m[0]);}
 if(!seen.has('hasChildren')&&/\b(?:mes enfants|j[' ]ai\s+(?:des|un|une)\s+enfants?|parent(?:e)?\s+(?:d[' ]|de\s+)|pere\s+d[' ]|mere\s+d[' ]|monoparental(?:e)?|mere celibataire|pere celibataire)\b/.test(normalizedPositive))set('hasChildren',true,'enfant(s) à charge mentionné(s)');
 if(/\b(?:j[' ]ai|je\s+possede|ma|notre)\s+(?:une?\s+|la\s+)?(?:voiture|automobile|vehicule)\b|\b(?:je\s+conduis|je\s+roule\s+en\s+voiture)\b/.test(normalizedPositive))set('car',true,'usage ou possession explicite');
 if(/\bproprietaires?\b(?!\s+(?:de|d[' ]|du|des)\s*(?:ma\s+|une?\s+|mon\s+)?(?:voitures?|automobiles?|vehicules?))/.test(normalizedPositive))set('owner',true,'propriétaire immobilier ou sans précision mentionné');
 if(/\b(?:locataire|locataires)\b|\bje\s+(?:loue|paie\s+(?:un|mon)\s+loyer)\b/.test(normalizedPositive)||p.rent!==null)set('tenant',true,'location ou loyer mentionné');
 const ageMatch=/\b(?:j[' ]ai\s+|age\s*[:=]?\s*|age\s+de\s+)(\d{1,3})\s+ans?\b|^\s*(\d{1,3})\s+ans?\b/.exec(normalizedPositive);
 if(ageMatch){const n=Number(ageMatch[1]||ageMatch[2]);if(n>=0&&n<=130)set('age',n,ageMatch[0]);}
 for(const [label,rx] of [['celibataire',/\bcelibataire\b/],['en couple',/\ben\s+couple\b/],['marie',/\bmarie(?:e)?\b/],['pacse',/\bpacse(?:e)?\b/],['divorce',/\bdivorce(?:e)?\b/],['veuf',/\bveu(?:f|ve)\b/]])if(rx.test(normalizedPositive))set('familyStatus',label,rx.exec(normalizedPositive)[0]);
 const statusDefs=[
 ['fonctionnaire',/\bfonctionnaires?\b|\bagent(?:e)?\s+public(?:que)?\b/],
 ['interimaire',/\binterimaires?\b|\ben\s+interim\b/],
 ['apprenti',/\bapprenti(?:e)?s?\b|\ben\s+alternance\b/],
 ['salarie',/\bsalarie(?:e|s|es)?\b|\ben\s+c(?:di|dd)\b/],
 ['independant',/\bindependant(?:e)?s?\b|\bauto[- ]entrepreneur(?:se)?\b|\bmicro[- ]entrepreneur(?:se)?\b|\bfreelance\b/],
 ['chomeur',/\bchomeur(?:se)?s?\b|\bau\s+chomage\b/],
 ['retraite',/\b(?:je\s+suis\s+(?:a\s+la\s+)?retraite(?:e)?|pensionne(?:e)?)\b|(?:^|[,;])\s*retraite(?:e)?(?=$|[,;.])/],
 ['etudiant',/\betudiant(?:e)?s?\b/],
 ];
 for(const [label,rx] of statusDefs)if(rx.test(normalizedPositive))set('status',label,rx.exec(normalizedPositive)[0]);
 if(/\btemps\s+plein\b/.test(normalizedPositive))set('workTime','plein','temps plein');
 if(/\b(?:temps\s+partiel|mi[- ]temps)\b/.test(normalizedPositive))set('workTime','partiel','temps partiel');
 for(const k of ['cdi','cdd','interim','alternance'])if(boundary(k).test(normalizedPositive))set('contract',k,k);
 if(p.status==='salarie'||p.status==='fonctionnaire'||p.status==='interimaire'||p.status==='independant'||p.status==='apprenti')set('working',true,p.status);
 if(p.status==='retraite')set('retired',true,p.status);
 if(p.status==='etudiant')set('student',true,p.status);
 if(p.status==='chomeur')set('working',false,p.status);
 for(const [label,rx] of professions)if(rx.test(normalizedPositive))set('profession',label,rx.exec(normalizedPositive)[0]);
 for(const x of ['electricite','gaz','fioul','bois'])if(boundary(x).test(normalizedPositive))set('energyType',x,x);
 p.searchText=searchPositive.replace(/\s*[,;]+\s*[,;]+\s*/g,', ').trim();
 p.topics=topicsFromText(p.searchText);
 // A contradictory/no-child input must not trigger parent-only matches; do
 // not add an unrelated topic on the basis of missing information.
 if(p.hasChildren===false&&!/\b(?:allocations familiales|creches?|familles?|parents?|parental(?:e)?)\b/.test(p.searchText))p.topics=p.topics.filter(x=>x!=='family');
 if(p.car===false&&!/\b(?:carburants?|gazole|essence|diesel|pompe)\b/.test(p.searchText))p.topics=p.topics.filter(x=>x!=='fuel');
 if(p.salary&&!p.topics.includes('wage'))p.topics.push('wage');
 if(p.rent!==null&&!p.topics.includes('housing'))p.topics.push('housing');
 if(p.fuelLitres!==null&&!p.topics.includes('fuel'))p.topics.push('fuel');
 if(p.apl!==null&&p.apl>0&&!p.topics.includes('apl'))p.topics.push('apl');
 return p;
}
