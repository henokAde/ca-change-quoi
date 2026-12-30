import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {queryIssues,queryTextForSearch,matchMeasure,effectFor} from '../src/impact.js';
import {identifyContexts,searchCorpus,coverage} from '../src/corpus-search.js';
import {norm} from '../src/model.js';
const corpus=JSON.parse(readFileSync(new URL('../public/corpus-4daae787edfed8ee.json',import.meta.url)));
const index=JSON.parse(readFileSync(new URL('../public/index-cb71831b627a5fa7.json',import.meta.url)));
const measure=(title,detail='')=>({title,detail});
// Each audit collision must be rejected when it is the only apparent evidence.
const collisions=[
 ['environment','Niveau de qualification'], ['environment','Nouveau dispositif'], ['environment','Renforcer le réseau de soins'],
 ['train','Sanctionner les abus'], ['train','La métropole lyonnaise'], ['train','Réduire le travail administratif'],
 ['media','Créer un livret d’épargne'], ['media','Réformer le transport routier'], ['media','Développer l’agriculture'],
 ['health','Satisfaire les besoins des travailleurs'], ['jobs','Créer une usine de réemploi des matériaux'], ['tax','Un projet de syntaxe judiciaire'],
 ['children','Rendre les décisions transparentes'], ['children','Des règles transparentes de nomination'], ['children','Un parenthèse institutionnelle'],
];
for(const [id,title] of collisions) assert.equal(matchMeasure(measure(title),id),false,`${id} : ${title}`);
const positives=[
 ['environment','Préserver l’eau potable et les eaux souterraines'], ['environment','Agir contre les dérèglements climatiques'],
 ['train','Rendre les bus et les métros plus accessibles'], ['train','Développer le réseau ferroviaire'], ['train','Investir dans les tramways et minibus'],
 ['media','Réduire la TVA du livre'], ['media','Promouvoir la pratique sportive'], ['media','Soutenir la culture et le cinéma'],
 ['children','Renforcer les aides aux parents'], ['children','Soutenir les familles monoparentales'], ['children','Ouvrir des crèches et protéger l’enfance'],
];
for(const [id,title] of positives)assert.equal(matchMeasure(measure(title),id),true,`${id} : ${title}`);
for(const [q,negative] of [['célibataire sans enfant','children'],['je n’ai pas de voiture','roads'],['je ne suis pas propriétaire','owner'],['je n’ai plus de voiture','roads'],['je n’ai pas d’enfant','children'],['sans aucun enfant','children'],['0 enfant','children']]){
 const p=identifyContexts(q,index);assert(!p.topics.includes(negative),`${q}: ${negative}`);
 if(negative==='children'){assert(!p.topics.includes('family'));assert(!p.lexical.some(x=>x.label.startsWith('enfant')))}
 if(negative==='roads'){assert(!p.topics.includes('fuel'));assert(!p.lexical.some(x=>x.label.startsWith('voiture')))}
 if(negative==='owner'){assert(!p.topics.includes('housing'));assert(!p.lexical.some(x=>x.label.startsWith('proprietaire')))}
}
assert(queryIssues('sans emploi').includes('unemployment'));
assert(queryIssues('je suis mère célibataire').includes('children'));
assert(queryIssues('je suis père de famille').includes('children'));
assert(queryIssues('pas de voiture mais je prends le bus').includes('train'));
assert(queryIssues('sans enfant, je dirige une crèche').includes('children'));
assert(queryIssues('je suis propriétaire').includes('owner'));
assert(queryIssues('j’ai une voiture').includes('roads'));
const classify=title=>effectFor({id:'synthetic'},0,{title},'search').kind;
for(const title of ['Répartition du travail pour une semaine de 28h sans baisse de salaire','Ne pas baisser les dépenses de santé, mais miser sur la prévention','Prix du carbone sans hausse des impôts','Ne pas augmenter la TVA','N’augmente pas la TVA','Ne baisse pas la TVA','Aucune baisse du pouvoir d’achat','Sans aucune diminution des retraites'])assert(!/Hausse|Baisse/.test(classify(title)),`${title}: ${classify(title)}`);
assert.equal(classify('Réduire les impôts'),'Baisse / réduction');
assert.equal(classify('Augmenter les salaires'),'Hausse / renforcement');
assert.equal(classify('Hausse du SMIC sans hausse d’impôt'),'Hausse / renforcement');
assert.equal(classify('Augmenter les impôts et baisser la TVA'),'Mesures combinées');
const measures=corpus.candidates.flatMap(c=>c.measures);
const old={train:/trains?|metro|tram|bus|transport[s]? collectifs?|\bsncf\b|rail|ferroviaire/,environment:/climat|ecologie|nature|pollution|eau|environnement|biodiversite|transition ecologique/,media:/culture|medias|sport|cinema|livre|musique|audiovisuel|patrimoine culturel/,children:/enfant|creche|parent|maternite|paternite|garde d.enfant|monoparental|allocations familiales/};
const counts={};for(const id of Object.keys(old)){
 const before=new Set(measures.filter(m=>old[id].test(norm(m.title)+' '+norm(m.detail))));const after=new Set(measures.filter(m=>matchMeasure(m,id)));
 counts[id]={before:before.size,after:after.size,removed:[...before].filter(m=>!after.has(m)).length,added:[...after].filter(m=>!before.has(m)).length};
}
assert(counts.train.after<counts.train.before);
assert(counts.environment.after<counts.environment.before);
assert(counts.media.after<counts.media.before);
assert(counts.children.removed>=12); // legitimate explicit 'enfance' terms can increase the net count.
assert.deepEqual(coverage(index,corpus),{total:2719,valid:2719,unique:2719});
const queries=['célibataire sans enfant','je n’ai pas de voiture','je ne suis pas propriétaire','eau','bus','métro','livre','sport','parent','je suis policier','je suis pharmacien'];
const results=queries.map(q=>{const t=performance.now();const r=searchCorpus(corpus.candidates,index,q);return {query:q,matches:r.records.length,ms:+(performance.now()-t).toFixed(2),topics:r.plan.topics}});
assert(results.find(x=>x.query==='je suis policier').matches>=70);
assert(results.find(x=>x.query==='je suis pharmacien').matches>=22);
console.log(JSON.stringify({tests:'pass',scope:'whole-word topic relevance; negation syntax only, not eligibility; original corpus intact',counts,results},null,2));
