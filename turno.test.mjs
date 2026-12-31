import assert from 'node:assert/strict';
import test from 'node:test';
import {covered} from './turno.mjs';

test('Turnos de Bolivia y recuperación de avisos', () => {
  const state = {checked:'2026-12-31T04:01Z', record:{start_of_registration_ban:'2026-11-18'}, telegram:{daily:'2026-12-31'}};
  const now = Date.parse('2026-12-31T04:30Z');
  assert(covered(state, now));
  assert(!covered({...state,error:true}, now));
  assert(!covered({...state,telegram:{}}, now));
  assert(!covered({...state,checked:'2026-12-31T03:59Z'}, now));
  assert(!covered({...state,ended:true,record:null,missing:'2026-12-30T21:00Z'}, now));
  assert(!covered(state, Date.parse('2026-12-31T10:00Z')));
});
