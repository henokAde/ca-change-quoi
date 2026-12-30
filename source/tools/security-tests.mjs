import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {searchCorpus,coverage} from '../src/corpus-search.js';
import {safeSource,boundedAmount,MAX_STORY,MAX_TERMS} from '../src/security.js';
import manifest from '../src/data-manifest.js';
function file(spec){const bytes=readFileSync('dist/'+spec.file);assert.equal('sha384-'+createHash('sha384').update(bytes).digest('base64'),spec.integrity);return JSON.parse(bytes)}
const corpus=file(manifest.corpus),index=file(manifest.index);assert.deepEqual(coverage(index,corpus),{total:2719,valid:2719,unique:2719});
for(const c of corpus.candidates)for(const m of c.measures)assert(safeSource(m.source));
for(const invalid of ['javascript:alert(1)','data:text/html,test','http://example.com','//example.org','https://user:pass@example.org','file:///tmp/test','mailto:x@example.org'])assert.equal(safeSource(invalid),null);
assert.equal(safeSource('https://example.org/programme'), 'https://example.org/programme');
for(const invalid of ['Infinity','NaN','-1','1e9999','99999999999999999999999'])assert.equal(boundedAmount(invalid),null);assert.equal(boundedAmount('2300'),2300);
const texts=['constructor','__proto__','prototype','hasOwnProperty','toString','valueOf','__defineGetter__','<script>alert(1)</script>','<img src=x onerror=alert(1)>','"\'><svg onload=alert(1)>','javascript:alert(1)','/^(a+)+$/','a'.repeat(MAX_STORY),'a'.repeat(MAX_STORY+1),'\\'.repeat(1000),'🧪'.repeat(1000),'\u202Etexte\u202C','\0\n\r\t','1234567890'.repeat(300),'a'.repeat(3000)+'!'];
for(let i=0;i<200;i++){const letters='abcdefghijklmnopqrstuvwxyz';let q='';for(let j=0;j<(i%50)+1;j++)q+=letters[(i*7+j*19)%26]+letters[(i*11+j*5)%26]+letters[(i+j*3)%26]+' ';texts.push(q);}
let max=0;for(const q of texts){const t=performance.now();const r=searchCorpus(corpus.candidates,index,q);assert(Array.isArray(r.records));max=Math.max(max,performance.now()-t)}
assert(searchCorpus(corpus.candidates,index,'x'.repeat(MAX_STORY+1)).plan.error);
const tooManyTerms=Array.from({length:MAX_TERMS+1},(_,i)=>'terme'+i).join(' ');assert(searchCorpus(corpus.candidates,index,tooManyTerms).plan.error);
const html=readFileSync('dist/index.html','utf8');assert(html.includes('Content-Security-Policy'));assert(html.includes("object-src 'none'"));assert(html.includes("form-action 'none'"));assert(html.includes('name="referrer" content="no-referrer"'));let integrity=0;for(const m of html.matchAll(/(?:src|href)="\.\/([^"?]+)"[^>]+integrity="(sha384-[^"]+)"/g)){assert.equal('sha384-'+createHash('sha384').update(readFileSync('dist/'+m[1])).digest('base64'),m[2]);integrity++}assert.equal(integrity,2);assert(!readdirSync('dist').includes('data.js'));
console.log(JSON.stringify({cases:texts.length,allPassed:true,maximumQueryMs:+max.toFixed(2),dataIntegrity:'2/2',assetIntegrity:integrity,coverage:2719,links:2719},null,2));
