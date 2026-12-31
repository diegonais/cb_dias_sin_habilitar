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
refresh().then(()=>document.querySelector("#image-open").disabled=false);setInterval(refresh,300000);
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


const preview=document.querySelector('#image-dialog');
const canvas=preview.querySelector('canvas');
const actions=preview.querySelector('.image-actions');
const feedback=preview.querySelector('[role=status]');
const download=actions.querySelector('a');
let png;

function drawCard(now,badge){
 const ctx=canvas.getContext('2d');
 const final=state.ended;
 const n=days(final?new Date(state.missing):now);
 const count=n+(n===1?' DÍA':' DÍAS');
 const date=new Intl.DateTimeFormat('es-BO',{...zone,dateStyle:'long'}).format(now);
 const navy='#052f4c',blue='#006093';
 function label(text,x,y,size,width,color=navy){
  ctx.fillStyle=color;
  ctx.font=size+'px Anton, Impact, sans-serif';
  ctx.fillText(text,x,y,width);
 }
 ctx.fillStyle='#faf9f2';
 ctx.fillRect(0,0,1200,900);
 ctx.fillStyle='#60d9f8';
 ctx.fill(new Path2D('M955 0H1200V900H600Z'));
 ctx.fillStyle=navy;
 ctx.fillRect(55,112,1090,4);
 ctx.fillRect(55,785,1090,4);
 label('CONTADOR CELESTE',55,82,42,450);
 label(demo?'SIMULACIÓN':'LA PAZ / BOLIVIA',865,82,36,280);
 label(final?'CONTEO FINAL':'BOLÍVAR LLEVA',55,255,108,680);
 label(count,48,538,246,690,blue);
 label(final?'LA SANCIÓN DE BOLÍVAR':'SIN PODER HABILITAR',55,650,83,635);
 label(final?'YA NO FIGURA EN LA LISTA FIFA':'JUGADORES',55,748,83,620);
 const scale=Math.min(370/badge.naturalWidth,500/badge.naturalHeight);
 const w=badge.naturalWidth*scale,h=badge.naturalHeight*scale;
 ctx.drawImage(badge,946-w/2,442-h/2,w,h);
 label(date.toUpperCase(),55,855,42,480);
 label('diegonais.github.io/cb_dias_sin_habilitar/',590,855,32,555);
 canvas.setAttribute('aria-label',(final?'Conteo final de Bolívar: ':'Bolívar lleva ')+count+' sin poder habilitar jugadores. '+date);
}

document.querySelector('#image-open').onclick=async()=>{
 preview.showModal();
 feedback.textContent='Generando imagen…';
 const badge=document.querySelector('main > img');
 try{
  await Promise.all([badge.decode(),document.fonts.load('42px Anton')]);
  if(!preview.open)return;
  const now=new Date();
  drawCard(now,badge);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!preview.open)return; if(!blob)throw Error();
  png=blob;
  download.href=URL.createObjectURL(blob);
  download.download='contador-celeste-'+calendar.format(now)+'.png';
  canvas.hidden=actions.hidden=false;
  feedback.textContent='Copiá la imagen y pegala en el comentario, o descargala para adjuntarla como foto.';
 }catch{
  feedback.textContent='No se pudo generar la imagen. Recargá la página e intentá de nuevo.';
 }
};
preview.onclose=()=>{
 URL.revokeObjectURL(download.href);
 download.removeAttribute('href');
 canvas.hidden=actions.hidden=true;
 png=null;
};
actions.querySelector('button').onclick=async()=>{
 try{
  await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
  feedback.textContent='Imagen copiada. Pegala en el comentario de Facebook.';
 }catch{
  feedback.textContent='El navegador no permitió copiar. Descargá el PNG y adjuntalo como foto.';
 }
};
