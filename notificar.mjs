import {readFileSync, writeFileSync} from 'node:fs';
import {notice, send} from './telegram.mjs';

const path = 'docs/estado.json';
const state = JSON.parse(readFileSync(path));
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) throw Error('Falta TELEGRAM_BOT_TOKEN en Actions.');
const message = notice(state, process.env.MIDNIGHT === 'true');
await send(token, message);
if (message) {
  state.telegram = {...state.telegram, [message.key]:message.value};
  writeFileSync(path, JSON.stringify(state, null, 2) + '\n');
  console.log('Aviso publicado:', message.key, message.value);
} else {
  console.log('Bot y canal verificados. Sin aviso pendiente.');
}
