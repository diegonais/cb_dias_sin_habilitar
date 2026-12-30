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
const stamp=new Intl.DateTimeFormat('es-BO',{...zone,dateStyle:'short',timeStyle:'short'});
async function refresh(){
 try{
  const r=await fetch('./estado.json',{cache:'no-store'});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(!Number.isFinite(Date.parse(data.checked)))throw Error();
  state=data;
 }catch{state.error=true}
 const date=state.checked?stamp.format(new Date(state.checked)):'';
 const stale=state.error||Date.now()-Date.parse(state.checked)>9*3600000;
 const label=state.ended?'Ya no figura en la lista':state.missing?'Ausencia pendiente de confirmar':'Sanción en la lista';
 document.querySelector('#status').textContent=date?(stale?'Sin actualizar · ':'')+label:'Sin verificar';
 document.querySelector('#checked').textContent=date||'No disponible';
 document.querySelector('#lead').textContent=state.ended?'Bolívar estuvo':'Bolívar lleva';
 document.querySelector('#start').textContent=state.ended?'Del 18/11/2026 a la primera ausencia registrada el '+stamp.format(new Date(state.missing)):'Desde el 18 de noviembre de 2026';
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

