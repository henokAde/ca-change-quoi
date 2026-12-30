import manifest from './data-manifest.js';
// Public data is deliberately JSON, not executable scripts. Same-origin only,
// no credentials or referrer, and integrity is verified against the build.
let pending, retry=false;
async function loadAsset(spec){
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),60000);
 try{
  const url=new URL(spec.file,document.baseURI);if(url.origin!==location.origin)throw Error('Origine non autorisée');
  const response=await fetch(url,{integrity:spec.integrity,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal,cache:retry?'reload':'default'});
  if(!response.ok)throw Error('Données indisponibles');return await response.json();
 }finally{clearTimeout(timeout)}
}
export function loadData(){
 if(!pending)pending=Promise.all([loadAsset(manifest.corpus),loadAsset(manifest.index)]).then(([corpus,index])=>{
  if(!Array.isArray(corpus?.candidates)||!Array.isArray(index?.records)||!index.audit)throw Error('Données invalides');return {corpus,index};
 }).catch(e=>{pending=undefined;retry=true;throw e});
 return pending;
}
