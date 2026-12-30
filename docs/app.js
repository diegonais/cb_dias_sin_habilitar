const start=Date.UTC(2026,10,18);
const zone={timeZone:'America/La_Paz'};
const calendar=new Intl.DateTimeFormat('sv-SE',zone);
const clock=new Intl.DateTimeFormat('es-BO',{...zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function days(now){return Math.max(0,(Date.parse(calendar.format(now)+'T00:00:00Z')-start)/86400000)}
function update(){
 const now=new Date(),n=days(state.ended?new Date(state.missing):now),score=document.querySelector('#score');
 document.querySelector('time').textContent=clock.format(now);
 score.textContent=n;
 score.parentElement.style.fontSize=n>=1000?'1.88em':n>=100?'2.4em':'';
 document.querySelector('#unit').textContent=n===1?'día':'días';
}
let state={};
const demo=['localhost','127.0.0.1'].includes(location.hostname) &&
 new URLSearchParams(location.search).get('vista')==='cierre';
const demoTime=Date.now();
const shares=[...document.querySelectorAll('.social a')].map(a=>[a,a.href]);
const shortDate=new Intl.DateTimeFormat('es-BO',{...zone,day:'numeric',month:'short',year:'numeric'});
function showClosing(){
 const closed=state.ended===true;
 const changed=document.body.classList.contains('closed')!==closed;
 document.body.classList.toggle('closed',closed);
 document.querySelector('#active').hidden=closed;
 document.querySelector('#closing').hidden=!closed;
 document.querySelector('#open').textContent=closed?'Ver resumen FIFA':'Ver registro FIFA';
 if(!closed){
  if(changed)for(const [link,url] of shares)link.href=url;
  return;
 }
 const first=new Date(state.missing);
 const n=days(first);
 const count=n+(n===1?' día':' días');
 document.querySelector('#duration').textContent='Después de '+count;
 document.querySelector('#period').textContent='18 nov 2026 — '+shortDate.format(first)+' · Primera ausencia detectada';
 const message='La sanción de Bolívar ya no figura en la lista de la FIFA. El contador se detuvo en '+count+'.';
 for(const [link,url] of shares){
  const target=new URL(url);
  if(!demo && target.searchParams.has('text')){
   target.searchParams.set('text',message+(target.hostname==='wa.me'?'\nhttps://diegonais.github.io/cb_dias_sin_habilitar/':''));
   link.href=target.href;
  }
 }
 if(changed&&!state.error&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const layer=document.createElement('div');
  layer.className='confetti';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  for(let i=0;i<95;i++){
   const piece=document.createElement('i');
   piece.style.left=Math.random()*100+'%';
   layer.append(piece);
   const drift=Math.random()*180-90;
   piece.animate([
    {transform:'translateY(0) rotate(0)',opacity:1},
    {transform:'translate('+drift+'px,45vh) rotateX(450deg) rotate(240deg)',opacity:1,offset:.55},
    {transform:'translate('+drift*.5+'px,110vh) rotateX(900deg) rotate(500deg)',opacity:0}
   ],{duration:2200+Math.random()*1400,delay:Math.random()*700});
  }
  setTimeout(()=>layer.remove(),4500);
 }
}
const stamp=new Intl.DateTimeFormat('es-BO',{...zone,dateStyle:'short',timeStyle:'short'});
async function refresh(){
 try{
  const r=await fetch('./estado.json',{cache:'no-store'});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(!Number.isFinite(Date.parse(data.checked)))throw Error();
  if(demo){
   const now=new Date(demoTime);
   Object.assign(data,{ended:true,missing:new Date(now-6*3600000).toISOString(),record:null,checked:now.toISOString(),error:false});
   document.body.classList.add('demo');
  }
  if(data.ended && (!data.missing || data.record || !Number.isFinite(Date.parse(data.missing)) ||
     Date.parse(data.checked)-Date.parse(data.missing)<5*3600000))throw Error();
  state=data;
 }catch{state.error=true}
 const date=state.checked?stamp.format(new Date(state.checked)):'';
 const stale=state.error||Date.now()-Date.parse(state.checked)>9*3600000;
 const label=state.ended?'Ya no figura en la lista':state.missing?'Ausencia pendiente de confirmar':'Sanción en la lista';
 document.querySelector('#status').textContent=date?(stale?'Sin actualizar · ':'')+label:'Sin verificar';
 document.querySelector('#checked').textContent=date||'No disponible';
 showClosing();
 if(modal.open)renderRecord();
 update();
}
refresh();setInterval(refresh,300000);
update();setInterval(update,1000);

const modal=document.querySelector('dialog');
const hint=document.querySelector('#hint');
const instructions=hint.textContent;
function renderRecord(){
 const r=state.record;
 const list=modal.querySelector('dl');
 list.replaceChildren();
 document.querySelector('#summary').textContent=r?((state.error||Date.now()-Date.parse(state.checked)>9*3600000)?'Prohibición de registro · Sin actualizar':'Prohibición de registro'):document.querySelector('#status').textContent;
 document.querySelector('#asof').textContent='Última consulta · '+document.querySelector('#checked').textContent+' · La Paz';
 if(state.ended){
  for(const [key,value] of [['Inicio','18/11/2026'],['Primera ausencia',stamp.format(new Date(state.missing))],['Conteo final',days(new Date(state.missing))+' días']]){
   const term=document.createElement('dt'),detail=document.createElement('dd');
   term.textContent=key;
   detail.textContent=value;
   list.append(term,detail);
  }
  document.querySelector('#asof').textContent+='. La primera ausencia observada puede diferir de la fecha oficial del levantamiento.';
  return;
 }
 if(!r)return;
 for(const [label,value] of [
  ['Asociación',r.association],['Confederación',r.confederation],
  ['Categoría',r.applicable_to==='Male'?'Masculino':r.applicable_to],
  ['Inicio',r.start_of_registration_ban.split('-').reverse().join('/')],
  ['Duración',r.number_of_registration_periods==='Until lifted'?'Hasta que se levante':r.number_of_registration_periods+' períodos']
 ]){
  const term=document.createElement('dt'),detail=document.createElement('dd');
  term.textContent=label;
  detail.textContent=value;
  list.append(term,detail);
 }
}
document.querySelector('#open').onclick=()=>{
 hint.textContent=instructions;
 renderRecord();
 modal.showModal();
};
document.querySelector('#copy').onclick=async()=>{
 try{
  await navigator.clipboard.writeText('BOLIVAR');
  hint.textContent='Nombre copiado. '+instructions;
 }catch{
  hint.textContent='No se pudo copiar. Escribe BOLIVAR en el buscador de la FIFA.';
 }
};
