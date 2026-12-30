import { privateAlert } from './telegram.mjs';

const env = process.env;
const token = env.TELEGRAM_BOT_TOKEN;
if (!token) throw Error('Falta el secreto de Telegram.');
const problems = [];
if (env.VERIFY !== 'success') problems.push('recuperación o verificación de datos');
if (env.FIFA === 'failure') problems.push('consulta a la FIFA');
if (env.PUBLIC === 'failure') problems.push('avisos del canal');
if (env.DEPLOY === 'failure') problems.push('publicación en GitHub Pages');
if (!problems.length && env.PUBLISH !== 'success') problems.push('flujo de publicación');

const run = 'https://github.com/' + env.GITHUB_REPOSITORY + '/actions/runs/' + env.GITHUB_RUN_ID;
let text;
if (problems.length) {
  text = '🔴 Contador Celeste · Fallo en ' + problems.join(', ') + '.';
} else {
  const response = await fetch(env.GITHUB_API_URL + '/repos/' + env.GITHUB_REPOSITORY +
    '/actions/workflows/fifa.yml/runs?branch=main&status=completed&per_page=5', {
    headers: {Authorization:'Bearer ' + env.GITHUB_TOKEN}, signal:AbortSignal.timeout(15000)
  });
  if (!response.ok) throw Error('No se pudo consultar el historial de Actions.');
  const previous = (await response.json()).workflow_runs.find(r => String(r.id) !== env.GITHUB_RUN_ID);
  if (previous?.conclusion === 'failure') text = '🟢 Contador Celeste · La verificación y la publicación vuelven a funcionar.';
}
await privateAlert(token, text && text + '\n' + run);
console.log(text ? 'Aviso privado entregado.' : 'Chat privado verificado. Sin incidencias.');
