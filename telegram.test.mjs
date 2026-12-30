import test from 'node:test';
import assert from 'node:assert/strict';
import {notice,send} from './telegram.mjs';
const active={checked:'2026-12-30T04:03:00Z',record:{start_of_registration_ban:'2026-11-18'}};
const pending={...active,record:null,missing:active.checked};
const ended={...pending,ended:true,checked:'2026-12-30T10:00:00Z'};

test('La medianoche de La Paz suma un día y evita repetir el aviso',()=>{
  assert.match(notice(active,true).text,/42 días/);
  assert.equal(notice(active,false),undefined);
  assert.equal(notice({...active,telegram:{daily:'2026-12-30'}},true),undefined);
});
test('Errores y ausencias pendientes no generan publicaciones',()=>{
  for(const data of [pending,{...active,error:true},{...ended,error:true},{...pending,ended:true}])
    assert.equal(notice(data,true),undefined);
});
test('El cierre sustituye el aviso diario y se recuerda en consultas posteriores',()=>{
  for(const midnight of [true,false])assert.equal(notice(ended,midnight).key,'final');
  assert.equal(notice({...ended,telegram:{final:'2026-12-30'}},true),undefined);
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
  await send('simulado',notice(active,true),mock);
  assert.equal(calls.at(-1),'sendMessage');
  await assert.rejects(send('simulado',undefined,async()=>{throw Error('simulado')}),e=>!e.message.includes('simulado'));
});

test('No envía si el bot carece del permiso para publicar',async()=>{
  const results=[{id:1,username:'ContadorCelesteBot'},{title:'Contador Celeste',type:'channel',id:-1},{status:'administrator',can_post_messages:false}];
  let calls=0;
  await assert.rejects(send('simulado',notice(active,true),async()=>({ok:true,json:async()=>({ok:true,result:results[calls++]})})),/permiso para publicar/);
  assert.equal(calls,3);
});
