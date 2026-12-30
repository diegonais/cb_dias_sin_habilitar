import test from 'node:test';
import assert from 'node:assert/strict';
import {notice,send} from './telegram.mjs';
const active={checked:'2026-12-30T04:03:00Z',record:{start_of_registration_ban:'2026-11-18'}};
const pending={...active,record:null,missing:active.checked};
const ended={...pending,ended:true,checked:'2026-12-30T10:00:00Z'};

test('La medianoche de La Paz suma un día y evita repetir el aviso',()=>{
  assert.match(notice(active).text,/42 días/);
  const later={...active,checked:'2026-12-30T10:10:00Z'};
  assert.equal(notice(later).value,'2026-12-30');
  assert.equal(notice({...later,telegram:{daily:'2026-12-30'}}),undefined);
  const yesterday={telegram:{daily:'2026-12-29'}};
  assert.equal(notice({...active,...yesterday,checked:'2026-12-30T03:59:59Z'}),undefined);
  assert.equal(notice({...active,...yesterday,checked:'2026-12-30T04:00:00Z'}).value,'2026-12-30');
  assert.equal(notice({...active,telegram:{daily:'2026-12-30'}}),undefined);
});
test('Errores y ausencias pendientes no generan publicaciones',()=>{
  for(const data of [pending,{...active,error:true},{...ended,error:true},{...pending,ended:true}])
    assert.equal(notice(data),undefined);
});
test('El cierre sustituye el aviso diario y se recuerda en consultas posteriores',()=>{
  assert.equal(notice(ended).key,'final');
  assert.equal(notice({...ended,telegram:{final:'2026-12-30'}}),undefined);
});
test('Valida bot y canal antes de enviar y no publica durante la prueba de conexión',async()=>{
  const calls=[];
  const mock=async url=>{
    const method=url.split('/').pop();
    calls.push(method);
    const result={getChatMember:{status:'administrator',can_post_messages:true},getMe:{id:1,username:'ContadorCelesteBot'},getChat:{title:'Contador Celeste',type:'channel',id:-1},sendMessage:{message_id:1}};
    return {ok:true,json:async()=>({ok:true,result:result[method]})};
  };
  await send('simulado',undefined,mock);
  assert.deepEqual(calls,['getMe','getChat','getChatMember']);
  await send('simulado',notice(active),mock);
  assert.equal(calls.at(-1),'sendMessage');
  await assert.rejects(send('simulado',undefined,async()=>({status:401,ok:false,json:async()=>({description:'simulado'})})),e=>!e.message.includes('simulado'));
});

test('No envía si el bot carece del permiso para publicar',async()=>{
  const results=[{id:1,username:'ContadorCelesteBot'},{title:'Contador Celeste',type:'channel',id:-1},{status:'administrator',can_post_messages:false}];
  let calls=0;
  await assert.rejects(send('simulado',notice(active),async()=>({ok:true,json:async()=>({ok:true,result:results[calls++]})})),/permiso para publicar/);
  assert.equal(calls,3);
});

import {privateAlert} from './telegram.mjs';
test('Las alertas solo llegan al chat privado del propietario',async()=>{
  for(const target of [{type:'channel',id:-10},{type:'group',id:-9},{type:'private',id:22},{type:'private',id:11}]){
    const sent=[];
    const mock=async(url,options)=>{
      const {chat_id}=JSON.parse(options.body);
      const method=url.split('/').pop();
      if(method==='sendMessage') sent.push(chat_id);
      const data={getMe:{username:'ContadorCelesteBot'},
        getChat:chat_id===11?target:{type:'channel',title:'Contador Celeste',id:-10},
        getChatAdministrators:[{status:'administrator',user:{id:22}},{status:'creator',user:{id:11,is_bot:false}}]};
      return {ok:true,json:async()=>({ok:true,result:data[method]})};
    };
    const action=privateAlert('simulado','fallo',mock);
    if(target.id===11){await action;assert.deepEqual(sent,[11]);}
    else{await assert.rejects(action,/Destino privado/);assert.deepEqual(sent,[]);}
  }
});

test('Un fallo transitorio de consulta no duplica el envío',async()=>{
  let lookups=0,posts=0;
  const mock=async url=>{
    const method=url.split('/').pop();
    if(method==='getChat' && ++lookups===1) throw Error('red');
    if(method==='sendMessage'){posts++;throw Error('red');}
    const data={getMe:{username:'ContadorCelesteBot',id:1},getChat:{type:'channel',title:'Contador Celeste',id:-10},getChatMember:{status:'administrator',can_post_messages:true}};
    return {ok:true,json:async()=>({ok:true,result:data[method]})};
  };
  await assert.rejects(send('simulado',notice(active),mock),/sendMessage/);
  assert.equal(lookups,2);
  assert.equal(posts,1);
});
