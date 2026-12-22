/* Grok Arcade - bonus game #53: Key Courier (Bothub tie-in).
   Steer the courier bot left/right and catch the gold bot keys (+1). Dodge the glitch bugs: each hit costs a heart (3 hearts).
   Lightning bolts fix your bot (+1 heart, or +3 keys when you already have 3). */
(function () {
  'use strict';
  var U = GA.MG.U;
  GA.MG.register({
    id: 'keycourier', name: 'Key Courier', ticketDiv: 1,
    howTouch: 'Bothub needs its bot keys! DRAG left/right to steer the courier bot and catch the gold keys (+1). Glitch bugs cost a heart, lightning bolts fix one. 3 hearts.',
    howKeys: 'Bothub needs its bot keys! Use \u2190 \u2192 (or A / D) to steer the courier bot and catch the gold keys (+1). Glitch bugs cost a heart, lightning bolts fix one. 3 hearts.',
    create: function (api) {
      var t, items, hearts, cx, left, right, drag, flash, msg, msgT, stars, hurt;
      function say(s, c) { msg = [s, c]; msgT = 1; }
      function reset() { t = 0; items = []; hearts = 3; cx = api.W / 2; left = right = false; drag = null; flash = 0; msg = null; msgT = 0; hurt = 0;
        stars = []; for (var i = 0; i < 36; i++) stars.push({ x: Math.random() * api.W, y: Math.random() * api.H, s: 0.5 + Math.random() }); }
      function spawn() { var r = Math.random(), k = r < 0.62 ? 'key' : r < 0.94 ? 'bug' : 'bolt';
        items.push({ x: 24 + Math.random() * (api.W - 48), y: -30, v: (150 + Math.random() * 60) * (1 + t / 25), k: k }); }
      var spawnT;
      function drawBot(c, x, y) { c.save(); c.translate(x, y);
        U.rr(c, -30, -14, 60, 34, 14); c.fillStyle = hurt > 0 ? '#ef4444' : '#e2e8f0'; c.fill();
        U.rr(c, -20, -8, 40, 14, 6); c.fillStyle = '#0b1020'; c.fill(); c.fillStyle = '#38bdf8'; c.fillRect(-13, -4, 7, 7); c.fillRect(6, -4, 7, 7);
        U.rr(c, -34, -22, 68, 8, 4); c.fillStyle = '#db2777'; c.fill(); c.restore(); }
      return {
        reset: function () { reset(); spawnT = 0.5; },
        resize: function () { cx = U.clamp(cx || api.W / 2, 28, api.W - 28); },
        update: function (dt) {
          stars.forEach(function (f) { f.y += 40 * f.s * dt; if (f.y > api.H) { f.y = -4; f.x = Math.random() * api.W; } });
          if (!api.playing) return; t += dt; if (msgT > 0) msgT -= dt; if (flash > 0) flash -= dt; if (hurt > 0) hurt -= dt;
          var acc = (right ? 1 : 0) - (left ? 1 : 0); cx += acc * 460 * dt;
          if (drag != null) cx += (drag - cx) * Math.min(1, dt * 14);
          cx = U.clamp(cx, 28, api.W - 28);
          spawnT -= dt; if (spawnT <= 0) { spawnT = Math.max(0.32, 0.9 - t * 0.008); spawn(); }
          var py = api.H - 70;
          for (var i = items.length - 1; i >= 0; i--) { var it = items[i]; it.y += it.v * dt;
            if (it.y > py - 30 && it.y < py + 26 && Math.abs(it.x - cx) < 36) { items.splice(i, 1);
              if (it.k === 'key') { api.addScore(1); api.sfx('point'); }
              else if (it.k === 'bolt') { if (hearts < 3) { hearts++; api.sfx('perfect'); say('Repaired! +1 heart', '#7dd3fc'); } else { api.addScore(3); api.sfx('perfect'); say('Full charge! +3', '#fde047'); } }
              else { hearts--; flash = 0.3; hurt = 0.5; api.sfx('lifelost'); say('Glitch bug! \uD83D\uDC1B', '#fca5a5'); if (hearts <= 0) api.gameOver(); }
              continue; }
            if (it.y > api.H + 40) items.splice(i, 1); } },
        draw: function (c) { var W = api.W, H = api.H;
          var gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#831843'); gr.addColorStop(1, '#1e1b4b'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
          c.fillStyle = 'rgba(255,255,255,.35)'; stars.forEach(function (f) { c.fillRect(f.x, f.y, 2.2 * f.s, 2.2 * f.s); });
          c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '30px system-ui, sans-serif';
          for (var i = 0; i < items.length; i++) { var it = items[i]; c.fillText(it.k === 'key' ? '\uD83D\uDD11' : it.k === 'bug' ? '\uD83D\uDC1B' : '\u26A1', it.x, it.y); }
          drawBot(c, cx, H - 70);
          for (var h = 0; h < 3; h++) U.heart(c, 22 + h * 26, 66, 22, h < hearts ? '#ff4f8b' : 'rgba(255,255,255,.2)');
          if (msg && msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); U.text(c, msg[0], W / 2, H * 0.36, 22, msg[1], 'center', '#fff'); c.globalAlpha = 1; }
          if (flash > 0) { c.fillStyle = 'rgba(239,68,68,' + (flash * 1.2) + ')'; c.fillRect(0, 0, W, H); } c.textBaseline = 'alphabetic'; },
        onDown: function (x) { drag = x; }, onMove: function (x, y, down) { if (down !== false) drag = x; }, onUp: function () { drag = null; },
        onKey: function (k, down) { if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'KeyA') left = down; if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'KeyD') right = down; }
      };
    }
  });
})();
