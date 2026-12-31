import {notice} from './telegram.mjs';

export function covered(state, now = Date.now()) {
  const sixHours = 6 * 3600000;
  const slot = t => Math.floor((t - 4 * 3600000) / sixHours);
  const checked = Date.parse(state.checked);
  return !state.error && checked <= now && slot(checked) === slot(now) && !notice(state);
}
