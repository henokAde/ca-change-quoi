export const MAX_STORY=4000;
export const MAX_TERMS=128;
export const MAX_NUMBER=1_000_000_000;
export function own(obj,key){return obj&&Object.prototype.hasOwnProperty.call(obj,key)?obj[key]:undefined}
export function safeSource(value){
 try{const u=new URL(String(value));if(u.protocol!=='https:'||u.username||u.password||!u.hostname)return null;return u.href}catch{return null}
}
export function boundedAmount(value){const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=MAX_NUMBER?n:null}
