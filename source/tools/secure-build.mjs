import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file='dist/index.html';let html=readFileSync(file,'utf8');
// SRI for compiled code and styles, even on a static host. These hashes are
// regenerated at every build. The data manifests are hashed into the JS bundle.
html=html.replace(/(<script\b[^>]*\bsrc="\.\/([^"?]+)"[^>]*)(>)/g,(_,tag,path,close)=>tag+' integrity="sha384-'+createHash('sha384').update(readFileSync('dist/'+path)).digest('base64')+'"'+close);
html=html.replace(/(<link\b[^>]*\bhref="\.\/([^"?]+\.css)"[^>]*)(>)/g,(_,tag,path,close)=>tag+' integrity="sha384-'+createHash('sha384').update(readFileSync('dist/'+path)).digest('base64')+'"'+close);
writeFileSync(file,html);for(const n of ['data.js','impact-index.js'])unlinkSync('dist/'+n);writeFileSync('dist/.nojekyll','');
