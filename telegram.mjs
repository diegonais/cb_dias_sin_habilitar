const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' });
const localDay = instant => date.format(new Date(instant));
const elapsed = day => (Date.parse(day) - Date.parse('2026-11-18')) / 86400000;
const site = 'https://diegonais.github.io/cb_dias_sin_habilitar/';

export function notice(state, midnight) {
  if (state.error || !Number.isFinite(Date.parse(state.checked))) return;
  const day = localDay(state.checked);
  if (state.ended) {
    if (state.record || !state.missing || state.telegram?.final ||
        !(Date.parse(state.checked) - Date.parse(state.missing) >= 5 * 3600000)) return;
    const first = localDay(state.missing);
    return {
      key: 'final', value: first,
      text: [
        'Bolívar ya no figura en la lista de la FIFA',
        'Dos consultas confirmaron la ausencia del registro del 18/11/2026. El contador se detuvo en ' + elapsed(first) + ' días.',
        'Primera ausencia observada el ' + first.split('-').reverse().join('/') + ' (Bolivia). La fecha oficial del levantamiento puede ser distinta.',
        'Consultar la lista en https://knowledge.fifa.com/registration-bans'
      ].join('\n\n')
    };
  }
  if (!midnight || state.missing || state.telegram?.daily === day ||
      state.record?.start_of_registration_ban !== '2026-11-18' || elapsed(day) < 1) return;
  return {
    key: 'daily', value: day,
    text: 'Un día más, Academia.\n\nBolívar lleva ' + elapsed(day) +
      (elapsed(day) === 1 ? ' día' : ' días') +
      ' sin poder habilitar jugadores. La sanción sigue en la lista de la FIFA.\n\n' + site
  };
}

async function connect(token, request) {
  const api = async (method, data) => {
    // Reintentar solo lecturas. Repetir sendMessage podría duplicar un aviso.
    const attempts = method === 'sendMessage' ? 1 : 4;
    let status;
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
      try {
        const response = await request('https://api.telegram.org/bot' + token + '/' + method, {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
          headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)
        });
        status = response.status;
        const body = await response.json();
        if (response.ok && body.ok) return body.result;
        if ([401,403].includes(status)) break;
      } catch { /* Evitar exponer la URL con el token en los registros. */ }
    }
    throw Error('Telegram no confirmó ' + method + ' (' + (status || 'red') + '). Revisa el secreto y los permisos del bot.');
  };
  const bot = await api('getMe', {});
  if (bot.username !== 'ContadorCelesteBot') throw Error('El token corresponde a otro bot.');
  const channel = await api('getChat', {chat_id:'@ContadorCeleste'});
  if (channel.type !== 'channel' || channel.title !== 'Contador Celeste') throw Error('Canal inesperado.');
  return {bot,channel,api};
}

export async function privateAlert(token, text, request = fetch) {
  const {channel,api} = await connect(token, request);
  const admins = await api('getChatAdministrators', {chat_id:channel.id});
  const owner = admins.find(a => a.status === 'creator' && a.user.is_bot === false)?.user.id;
  if (!Number.isSafeInteger(owner) || owner <= 0) throw Error('No se pudo identificar al propietario.');
  const chat = await api('getChat', {chat_id:owner});
  if (chat.type !== 'private' || chat.id !== owner) throw Error('Destino privado no verificado.');
  if (text) await api('sendMessage', {
    chat_id:owner, text, link_preview_options:{is_disabled:true}
  });
}

export async function send(token, message, request = fetch) {
  const {bot,channel,api} = await connect(token, request);
  const member = await api('getChatMember', {chat_id:channel.id, user_id:bot.id});
  if (member.status !== 'administrator' || member.can_post_messages !== true) {
    throw Error('El bot necesita permiso para publicar en Contador Celeste.');
  }
  if (message) await api('sendMessage', {
    chat_id: channel.id, text: message.text, link_preview_options: {is_disabled:true}
  });
}
