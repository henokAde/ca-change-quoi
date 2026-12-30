import {norm} from './model.js';
import {own,MAX_STORY,MAX_TERMS} from './security.js';
import {queryIssues,queryTextForSearch,matchMeasure,effectFor,issueLabel} from './impact.js';
// Each query is evaluated against every source record. No candidate whitelist,
// no ranking on the user's political interest. Search relevance is record-level.
const stop=new Set('je suis j ai un une de du des la le les en et ou avec sans pour mon ma mes nous vous on il elle ils elles est etre a au aux par sur dans ce ces cette que qui quoi comme moi me ne pas plus tres depuis maintenant actuellement travaille travailleur travaillee touche touchent vis vivant habite habiter habitees fais situation recherche veux voudrais souhaite peux quel quelle quels quelles comment fait france euros euro brut net mois an ans age gagne salaire zero deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt trente quarante cinquante soixante cent mille'.split(' '));
function tokenise(text){
 return norm(text).replace(/’/g,"'").match(/[a-z][a-z0-9-]+/g)||[];
}
function clean(s){return norm(s).replace(/’/g,"'")}
// Do not present substrings within unrelated words as literal evidence.
function wordMatch(text,word){
 if(!word)return false;
 let at=text.indexOf(word);
 while(at>=0){
  const end=at+word.length;
  if((at===0||!/[a-z0-9]/.test(text[at-1]))&&(end===text.length||!/[a-z0-9]/.test(text[end])))return true;
  at=text.indexOf(word,at+1);
 }
 return false;
}
function termVariants(t,idx){
 let exact=own(idx.terms,t)|| (own(idx.vocab,t)?[t]:[]); 
 if(exact.length)return {lemmas:exact,mode:'exact'};
 let candidates=[t.replace(/s$/,''),t.replace(/es$/,''),t.replace(/e$/,''),t.replace(/iere$/,'ier'),t.replace(/euse$/,'eur'),t.replace(/trice$/,'teur'),t.replace(/aux$/,'al')];
 for(let k of candidates){if(k!==t&&(own(idx.terms,k)||own(idx.vocab,k)))return {lemmas:own(idx.terms,k)||[k],mode:'forme'}}
 // Do not broaden an unknown word to an arbitrary substring (livret/livre,
 // transport/sport). Use the indexed lemmata and explicit inflections only.
 return {lemmas:[],mode:'absent'};
}
export function identifyContexts(text,index){
 if(String(text).length>MAX_STORY)return {lexical:[],topics:[],equalitySubject:false,error:'Texte trop long. Limite : '+MAX_STORY+' caractères.'};
 const s=queryTextForSearch(text);
 // A query with racial identity terms gets public issue information on discrimination;
 // it does not produce a demographic record, political score or assumptions about citizenship.
 const equalitySubject=/\b(?:je suis|j'ai la peau|personne)\s+(?:un |une )?(?:noir|noire|noirs|noires)\b|\bcouleur de peau\b/.test(s);
 const terms=[...new Set(tokenise(s).filter(w=>w.length>=3&&!stop.has(w)&&!/^\d+$/.test(w)))];
 if(/\bsalaire\b|\bsalarie[e]?s?\b|\bbrut\b|\bnet\b|\bgagne\b/.test(s))terms.unshift('salaire');
 const termsFiltered=[...new Set(terms)].filter(t=>!(equalitySubject&&/^(noir|noire|noirs|noires|peau|couleur)$/.test(t)));
 if(termsFiltered.length>MAX_TERMS)return {lexical:[],topics:[],equalitySubject,error:'Trop de termes distincts. Raccourcis ton texte ou recherche par sujet.'};
 const lexical=termsFiltered.map(t=>({key:'term:'+t,label:t,...termVariants(t,index)}));
 const allTopics=queryIssues(text).filter(id=>id!=='search');
 let topics=allTopics;
 // When a specific topic is present, general aliases are still accessible in
 // the topic picker but don't flood the result with adjacent unrelated sectors.
 if(allTopics.includes('police'))topics=topics.filter(x=>x!=='security'&&x!=='safety');
 if(allTopics.includes('pharmacy'))topics=topics.filter(x=>x!=='health'&&x!=='healthcost');
 if(allTopics.includes('nursing')||allTopics.includes('medicine'))topics=topics.filter(x=>x!=='health');
 if(allTopics.includes('teacher')||allTopics.includes('students'))topics=topics.filter(x=>x!=='education');
 if(allTopics.includes('children')||allTopics.includes('familybenefit'))topics=topics.filter(x=>x!=='family');
 if(allTopics.includes('tenant')||allTopics.includes('owner'))topics=topics.filter(x=>x!=='housing');
 if(allTopics.includes('unemployment'))topics=topics.filter(x=>x!=='jobs');
 if(allTopics.includes('housingenergy'))topics=topics.filter(x=>x!=='energy'); 
 if(equalitySubject&&!topics.includes('discrimination'))topics.unshift('discrimination');
 return {lexical,topics:[...new Set(topics)],equalitySubject};
}
export function searchCorpus(candidates,index,text){
 const plan=identifyContexts(text,index);
 if(plan.error)return {plan,facets:[],records:[],suggestions:[],groups:candidates.map(c=>({...c,matched:[]}))};
 const lookup=new Map(candidates.map(c=>[c.id,c]));
 const records=[];
 const counts=new Map();
 for(const r of index.records){
  const c=lookup.get(r.candidate),m=c?.measures[r.i];
  if(!m||m.title!==r.title||m.source!==r.source)continue; // stale index isn't trusted.
  const lex=[];
  const terms=r.terms||[],surface=r.surface||[];
  for(let t of plan.lexical){
   if(t.lemmas.some(l=>terms.includes(l))||surface.includes(t.label)){
    lex.push(t);counts.set(t.key,(counts.get(t.key)||0)+1);
   }
  }
  const topics=[];for(const id of plan.topics)if(matchMeasure(m,id,text)){topics.push(id);const key='topic:'+id;counts.set(key,(counts.get(key)||0)+1)}
  if(!lex.length&&!topics.length)continue;
  const evidenceKeys=[...lex.map(t=>t.key),...topics.map(t=>'topic:'+t)];
  let effect=effectFor(c,r.i,m,'search');
  for(const id of topics){const e=effectFor(c,r.i,m,id);if(e.confirmed){effect=e;break}}
  // Only rank matches *within* a source list by text match quality.
  // Never infer that a candidate or proposal favours the visitor.
  const literal=clean(r.title);
  if(!effect.confirmed){
   const evidenceWords=[...new Set(lex.flatMap(t=>[t.label,...t.lemmas]))];
   const sentences=String(m.detail||'').split(/(?<=[.!?;])\s+/).filter(Boolean);
   const detailMatch=sentences.find(x=>evidenceWords.some(w=>wordMatch(clean(x),w)));
   // Prefer exact language from the source rather than an unrelated description.
   // Always include original action title in the UI for context.
   if(detailMatch)effect={...effect,effect:detailMatch};
   else if(lex.length&&evidenceWords.some(w=>wordMatch(literal,w)))effect={...effect,effect:m.title};
  }
  const titleHits=lex.filter(t=>wordMatch(literal,t.label)||t.lemmas.some(l=>wordMatch(literal,l))).length;
  const relevance=lex.filter(t=>t.mode!=='proche').length*5+titleHits*4+topics.length+Number(effect.confirmed)*2;
  records.push({...m,...effect,i:r.i,doc:r,matchKeys:evidenceKeys,relevance,
   evidence:lex.map(t=>t.label),contextLabels:[...topics.map(issueLabel),...lex.map(t=>t.mode==='proche'?'terme voisin : '+t.label:t.label)],matchMode:lex.some(t=>t.mode!=='proche')?'mention textuelle':topics.length?'sujet associé':'proximité lexicale'});
 }
 const facets=[
  ...plan.topics.map(id=>({key:'topic:'+id,label:issueLabel(id),count:counts.get('topic:'+id)||0,topic:id})),
  ...plan.lexical.map(t=>({...t,count:counts.get(t.key)||0})),
 ].filter((f,i,a)=>a.findIndex(x=>x.label===f.label)===i);
 // Group candidates alphabetically in the application, not by an interest score.
 const byCandidate=new Map(candidates.map(c=>[c.id,[]]));
 for(const r of records)byCandidate.get(r.doc.candidate)?.push(r);
 const suggestions=[];const used=new Set(plan.lexical.flatMap(t=>[t.label,...t.lemmas]));
 for(const term of plan.lexical)for(const l of term.lemmas)for(const [word,support] of own(index.related,l)||[]){if(!used.has(word)){used.add(word);suggestions.push({word,support,from:term.label})}}
 return {plan,facets,records,suggestions:suggestions.slice(0,12),groups:candidates.map(c=>({...c,matched:byCandidate.get(c.id).sort((a,b)=>b.relevance-a.relevance||a.i-b.i)}))};
}
export function coverage(index,corpus){
 const total=corpus.candidates.reduce((n,c)=>n+c.measures.length,0);
 const map=new Map(corpus.candidates.map(c=>[c.id,c]));
 const valid=index.records.filter(r=>{const m=map.get(r.candidate)?.measures[r.i];return m&&m.title===r.title&&m.source===r.source});
 return {total,valid:valid.length,unique:new Set(valid.map(r=>r.id)).size};
}
