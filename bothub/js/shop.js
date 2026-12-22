// Prize shop: spend Game Corner tickets on cosmetics for your robot. Owned + worn items save on this device.
import { COSMETICS } from './robots.js';
import { show } from './ui.js';
const $ = (id) => document.getElementById(id);
export function cosState(S) { S.cos = S.cos || { owned: [], worn: {} }; return S.cos; }
export function wornIds(S) { const c = cosState(S); return Object.values(c.worn).filter(Boolean); }
export function openShop(S, save, onChange) { show('shopOv'); const c = cosState(S);
  const render = () => { $('shopBody').innerHTML = '<p class="note">You have <b>' + S.tickets + ' 🎟️</b>. Win tickets at the Game Corner cabinets. One item per slot (hat, face, neck, buddy, paint).</p><div class="shopg">' + COSMETICS.map((it) => { const own = c.owned.includes(it.id), on = c.worn[it.slot] === it.id;
      return '<div class="sitem' + (on ? ' on' : '') + '"><span class="se">' + it.emoji + '</span><b>' + it.name + '</b><small>' + it.slot + '</small>' + (own ? '<button class="go' + (on ? ' alt' : '') + '" data-wear="' + it.id + '">' + (on ? 'Take off' : 'Wear') + '</button>' : '<button class="go" data-buy="' + it.id + '"' + (S.tickets < it.price ? ' disabled' : '') + '>' + it.price + ' 🎟️</button>') + '</div>'; }).join('') + '</div>';
    $('shopBody').querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => { const it = COSMETICS.find((x) => x.id === b.dataset.buy); if (S.tickets < it.price || c.owned.includes(it.id)) return; S.tickets -= it.price; c.owned.push(it.id); c.worn[it.slot] = it.id; save(); onChange(); render(); });
    $('shopBody').querySelectorAll('[data-wear]').forEach((b) => b.onclick = () => { const it = COSMETICS.find((x) => x.id === b.dataset.wear); c.worn[it.slot] = c.worn[it.slot] === it.id ? null : it.id; save(); onChange(); render(); }); };
  render(); }
