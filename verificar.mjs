import {readFileSync,writeFileSync} from 'node:fs';
const path='docs/estado.json';
const old=JSON.parse(readFileSync(path));
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toUpperCase();
try {
 const res=await fetch('https://jurisprudence.fifa.com/api/fkmpdatahub/fifadatahubtransfer/registrationBans',{signal:AbortSignal.timeout(45000)});
 if(!res.ok) throw Error('FIFA HTTP '+res.status);
 const list=await res.json();
 if(!Array.isArray(list)||list.length<500||!list.some(x=>x.association==='Bolivia')||
 !list.every(x=>typeof x.club_in==='string' && x.association && x.applicable_to && x.start_of_registration_ban)) throw Error('Lista incompleta');
 const matches=list.filter(x=>x.association==='Bolivia' && x.applicable_to==='Male' && [x.club_in,x.club_ln||''].some(n=>normalize(n)==='BOLIVAR'));
 const record=matches.find(x=>x.start_of_registration_ban==='2026-11-18');
 const active=Boolean(record);
 if(!active && matches.length) throw Error('Otra fecha para Bolívar. Revisar manualmente.');
 const checked=new Date().toISOString();
 const missing=active?null:old.missing||checked;
 const ended=!!missing && Date.parse(checked)-Date.parse(missing)>=5*3600000;
 writeFileSync(path,JSON.stringify({checked,missing,ended,error:false,record:record??null,telegram:old.telegram},null,2)+'\n');
} catch(e){
 console.error(e.message);
 writeFileSync(path,JSON.stringify({...old,error:true},null,2)+'\n');
 process.exitCode=1;
}
