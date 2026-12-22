/* Grok Arcade - progress: lifetime ticket stats, prize redemption, and the achievement system.
   Everything lives in localStorage under grokArcade.prog (tickets stay in grokArcade.tickets).
   Only things the arcade can really see are tracked: bonus game rounds + scores, hub actions, and main games LAUNCHED from the arcade. */
(function () {
  'use strict';
  var P = GA.Prog = {};
  var S = GA.store.get('prog', null), firstRun = !S;
  S = S || {};
  S.unlocked = S.unlocked || {}; S.owned = S.owned || {}; S.unseen = S.unseen || [];
  var st = S.stats = S.stats || {};
  st.earned = st.earned || 0; st.spent = st.spent || 0; st.rounds = st.rounds || 0; st.bests = st.bests || 0;
  st.played = st.played || {}; st.launched = st.launched || {}; st.ev = st.ev || {};
  if (firstRun) st.earned = Math.max(st.earned, GA.getTickets()); // tickets earned before achievements existed still count
  function save() { GA.store.set('prog', S); }
  // Live Sync (Bob's desk) brought a newer grokArcade.prog from another device: take it without restarting the arcade
  P._reload = function () {
    var n = GA.store.get('prog', null); if (!n || typeof n !== 'object') return false;
    n.unlocked = n.unlocked || {}; n.owned = n.owned || {}; n.unseen = n.unseen || [];
    var s2 = n.stats = n.stats || {}; s2.earned = s2.earned || 0; s2.spent = s2.spent || 0; s2.rounds = s2.rounds || 0; s2.bests = s2.bests || 0;
    s2.played = s2.played || {}; s2.launched = s2.launched || {}; s2.ev = s2.ev || {};
    S = n; st = s2; return true;
  };

  /* ---------- tickets ---------- */
  var rawAdd = GA.addTickets;
  GA.addTickets = function (n) { var t = rawAdd(n); if (n > 0) { st.earned += n; save(); check(); } return t; };
  GA.spendTickets = function (n) {
    n = Math.floor(+n || 0); if (n <= 0) return false;
    var have = GA.getTickets(); if (have < n) return false; // never overspend
    GA.store.set('tickets', have - n); st.spent += n; save();
    if (GA.onTickets) GA.onTickets(have - n);
    return true;
  };

  /* ---------- prizes ---------- */
  P.owns = function (id) { return !!S.owned[id]; };
  P.ownedIds = function () { return GA.PRIZES.filter(function (p) { return S.owned[p.id]; }).map(function (p) { return p.id; }); };
  P.redeem = function (id) {
    var pr = GA.findPrize(id); if (!pr) return { ok: false, why: 'unknown' };
    if (pr.claw) return { ok: false, why: 'claw' };
    if (pr.vault) return { ok: false, why: 'vault' }; // basement rares: safe / Rare Prize Vault only // claw prizes are only won in the claw machines
    if (S.owned[id]) return { ok: false, why: 'owned' };
    if (GA.getTickets() < pr.price) return { ok: false, why: 'tickets', need: pr.price - GA.getTickets() };
    if (!GA.spendTickets(pr.price)) return { ok: false, why: 'tickets' };
    S.owned[id] = Date.now(); save(); check();
    if (GA.Hub && GA.Hub.refreshBoards) GA.Hub.refreshBoards();
    return { ok: true, left: GA.getTickets() };
  };
  // no category = Prize Counter prizes only (claw-machine prizes have their own goals, so old goals don't move)
  function nOwned(cat) { return GA.PRIZES.filter(function (p) { return S.owned[p.id] && (cat ? p.cat === cat : !p.claw && !p.vault); }).length; }
  function nPrizes(cat) { return GA.PRIZES.filter(function (p) { return cat ? p.cat === cat : !p.claw && !p.vault; }).length; }
  /* claw machine wins: the prize goes straight onto your gallery shelf (a repeat catch gives 2 bonus tickets instead) */
  P.clawWin = function (id, machine) {
    var pr = GA.findPrize(id); if (!pr || !pr.claw) return { ok: false };
    var dupe = !!S.owned[id];
    st.ev.clawWins = ev('clawWins') + 1; if (machine === 'tricky') st.ev.clawTricky = ev('clawTricky') + 1;
    if (!dupe) S.owned[id] = Date.now();
    save(); if (dupe) GA.addTickets(2); check();
    if (GA.Hub && GA.Hub.refreshBoards) GA.Hub.refreshBoards();
    return { ok: true, dupe: dupe };
  };
  /* Secret Basement / Rooftop rewards: put a prize on your shelf for free (safe -> Golden Key, Party Night -> Party Hat) */
  P.grant = function (id) { var pr = GA.findPrize(id); if (!pr || S.owned[id]) return false; S.owned[id] = Date.now(); save(); check(); if (GA.Hub && GA.Hub.refreshBoards) GA.Hub.refreshBoards(); return true; };
  /* the Rare Prize Vault in the Secret Basement sells vault prizes for tickets (only while you're down there) */
  P.vaultBuy = function (id) { var pr = GA.findPrize(id); if (!pr || !pr.vault || !pr.price) return { ok: false, why: 'unknown' }; if (S.owned[id]) return { ok: false, why: 'owned' };
    if (GA.getTickets() < pr.price) return { ok: false, why: 'tickets', need: pr.price - GA.getTickets() }; if (!GA.spendTickets(pr.price)) return { ok: false, why: 'tickets' };
    S.owned[id] = Date.now(); save(); check(); if (GA.Hub && GA.Hub.refreshBoards) GA.Hub.refreshBoards(); return { ok: true, left: GA.getTickets() }; };
  P.clawPlay = function (machine) { st.ev.clawPlays = ev('clawPlays') + 1; save(); check(); };

  /* ---------- achievements ---------- */
  function best(id) { return GA.getBest(id); }
  function bonusPlayed() { return GA.BONUS_GAMES.filter(function (g) { return st.played[g.id] || best(g.id) > 0; }).length; }
  function ev(k) { return st.ev[k] || 0; }
  var HS = { // per-game high score goals (tuned to each game's scoring)
    snake: [15, 'Long Snake', 'Score 15 in Grok Snake', '\uD83D\uDC0D'], bricks: [500, 'Brick Smasher', 'Score 500 in Brick Breaker', '\uD83E\uDDF1'],
    jet: [10, 'Ace Pilot', 'Fly through 10 gaps in Grok Jet', '\uD83D\uDE80'], rats: [20, 'Rat Booper', 'Score 20 in Whack-a-Rat', '\uD83D\uDC00'],
    stack: [15, 'Skyscraper', 'Stack 15 blocks in Stack Tower', '\uD83C\uDFD7\uFE0F'], wires: [30, 'Gary\u2019s Apprentice', 'Score 30 in Gary\u2019s Wire Rush', '\uD83D\uDD0C'],
    penalty: [6, 'Top Bins', 'Score 6 in Penalty Kick', '\u26BD'], fetch: [15, 'Good Girl, Candy!', 'Score 15 in Candy\u2019s Fetch', '\uD83D\uDC15'],
    ratmaze: [150, 'Maze Master', 'Score 150 in Rat Maze Dash', '\uD83E\uDDC0'], slice: [40, 'Neon Ninja', 'Score 40 in Neon Slice', '\uD83C\uDF49'],
    skee: [250, 'Skee-Ball Wizard', 'Score 250 in Skee-Ball', '\uD83C\uDFB3'],
    snack: [200, 'Snack Chef', 'Score 200 in Snack Stack', '\uD83E\uDDC1'],
    parking: [15, 'Parking Pro', 'Score 15 in Parking Panic', '\uD83C\uDD7F\uFE0F'],
    rush: [30, 'Rush Hour Hero', 'Score 30 in Rush Hour', '\uD83D\uDE95'],
    catch: [40, 'Critter Wrangler', 'Score 40 in Critter Catch', '\uD83D\uDC3E'],
    filing: [40, 'Master Archivist', 'Score 40 in Gus\u2019s Filing Frenzy', '\uD83D\uDDC4\uFE0F'],
    laser: [60, 'Laser Legend', 'Score 60 in Laser Dash', '\uD83D\uDD34'],
    dink: [40, 'Dink Master', 'Score 40 in Dink Duel', '\uD83C\uDFD3'],
    hoop: [45, 'Hoop Hero', 'Score 45 in Hoop Frenzy', '\uD83C\uDFC0'],
    drift: [40, 'Drift King', 'Score 40 in Spark Drift', '\uD83C\uDFCE\uFE0F'],
    meteor: [40, 'Disaster Master', 'Score 40 in Meteor Mayhem', '\u2604\uFE0F'],
    swing: [40, 'Tail Swinger', 'Score 40 in Tail Swing', '\uD83D\uDC00'],
    crumbs: [35, 'Spotless', 'Score 35 in Crumb Patrol', '\uD83E\uDDF9'],
    dig: [35, 'Top Dog Digger', 'Score 35 in Bone Dig', '\uD83E\uDDB4'],
    shelldrop: [40, 'Tough Tester', 'Score 40 in Shell Drop', '\uD83D\uDC22'],
    chimneydrop: [30, 'Chimney Champ', 'Score 30 in Chimney Drop', '\uD83C\uDF85'],
    boodrop: [30, 'Treat Champ', 'Score 30 in Boo Drop', '\uD83C\uDF83'],
    pawstamp: [30, 'Paperwork Champ', 'Score 30 in Paw Stamp Rush', '\uD83D\uDC3E'],
    ringdash: [30, 'Ring Champ', 'Score 30 in Ring Dash', '\uD83D\uDE81'],
    cartdash: [30, 'Cart Champ', 'Score 30 in Cart Dash', '\uD83D\uDED2'],
    targetdrill: [30, 'Drill Champ', 'Score 30 in Target Drill', '\uD83C\uDFAF'],
    goocam: [30, 'Viral Vlogger', 'Score 30 in Goo Cam', '\uD83D\uDCF9'],
    buzzer: [30, 'Party Buzzer', 'Score 30 in Buzzer Blitz', '\uD83D\uDD14'],
    mailsort: [30, 'Sorting Star', 'Score 30 in Mail Sort Rush', '\uD83D\uDCEE'],
    pupdrop: [30, 'Pup Catcher', 'Score 30 in Pup Drop Catch', '\uD83D\uDC36'],
    pieplate: [30, 'Pie Plate Pro', 'Score 30 in Pie Plate Catch', '\uD83E\uDD67'],
    sleddash: [30, 'Sled Dash Pro', 'Score 30 in Sled Dash', '\uD83D\uDEF7'],
    keycourier: [30, 'Key Courier Pro', 'Score 30 in Key Courier', '\uD83D\uDD11'],
    wash: [35, 'Shine Master', 'Score 35 in Sparkle Car Wash', '\uD83E\uDEE7'],
    flip: [35, 'Grill Master', 'Score 35 in Patty Panic', '\uD83C\uDF54'],
    boulder: [40, 'Boulder Dodger', 'Score 40 in Boulder Run', '\uD83E\uDEA8'],
    tame: [60, 'Monster Tamer', 'Score 60 in Tame Rush', '\uD83D\uDC32'],
    tm_munch: [150, 'Maze Muncher', 'Score 150 in Munch Maze \u201980', '\uD83D\uDFE3'],
    tm_swoop: [60, 'Swoop Stopper', 'Score 60 in Star Swoopers \u201981', '\uD83D\uDE80'],
    tm_toad: [40, 'Road Hopper', 'Score 40 in Toad Road \u201981', '\uD83D\uDC38'],
    tm_centi: [80, 'Bug Zapper', 'Score 80 in Centi-Bug \u201981', '\uD83D\uDC1B'],
    tm_pogo: [30, 'Cloud Climber', 'Score 30 in Pogo Pete \u201983', '\u2601\uFE0F'],
    tm_tangle: [40, 'Time Keeper', 'Score 40 in Time Tangle \u201983', '\u23F0'],
    lockpick: [40, 'Master Locksmith', 'Score 40 in Lockpick Panic', '\uD83D\uDD10'],
    ghost: [45, 'Lantern Legend', 'Score 45 in Ghost Lantern \u201983', '\uD83C\uDFEE'],
    chrono: [30, 'Right On Time', 'Score 30 in Chrono Courier', '\u23F1\uFE0F']
  };
  var A = [
    { id: 'first_ticket', cat: 'Tickets', icon: '\uD83C\uDF9F\uFE0F', name: 'First Ticket!', desc: 'Earn your first ticket in the Bonus Zone', p: function () { return [st.earned, 1]; } },
    { id: 'tickets_100', cat: 'Tickets', icon: '\uD83C\uDFAB', name: 'Ticket Collector', desc: 'Earn 100 tickets in total', p: function () { return [st.earned, 100]; } },
    { id: 'tickets_500', cat: 'Tickets', icon: '\uD83D\uDCB0', name: 'Ticket Tycoon', desc: 'Earn 500 tickets in total', p: function () { return [st.earned, 500]; } },
    { id: 'tickets_1000', cat: 'Tickets', icon: '\uD83D\uDC8E', name: 'Ticket Legend', desc: 'Earn 1,000 tickets in total', p: function () { return [st.earned, 1000]; } },
    { id: 'window_shop', cat: 'Prizes', icon: '\uD83D\uDC40', name: 'Window Shopper', desc: 'Visit the Prize Counter', p: function () { return [ev('counter'), 1]; } },
    { id: 'curator', cat: 'Prizes', icon: '\uD83D\uDDBC\uFE0F', name: 'Curator', desc: 'Visit the Achievement Gallery', p: function () { return [ev('gallery'), 1]; } },
    { id: 'first_prize', cat: 'Prizes', icon: '\uD83C\uDF81', name: 'First Prize', desc: 'Redeem your first prize', p: function () { return [nOwned(), 1]; } },
    { id: 'plush_3', cat: 'Prizes', icon: '\uD83E\uDDF8', name: 'Plush Pals', desc: 'Own 3 plushies', p: function () { return [nOwned('plush'), 3]; } },
    { id: 'rat_pack', cat: 'Prizes', icon: '\uD83D\uDC2D', name: 'The Rat Pack', desc: 'Own the Luna, Pi-rat and Snowie plushies', p: function () { return [['pl_luna', 'pl_pirat', 'pl_snowie'].filter(function (k) { return S.owned[k]; }).length, 3]; } },
    { id: 'plush_all', cat: 'Prizes', icon: '\uD83D\uDECF\uFE0F', name: 'Plush Paradise', desc: 'Collect every plushie', p: function () { return [nOwned('plush'), nPrizes('plush')]; } },
    { id: 'spend_500', cat: 'Prizes', icon: '\uD83D\uDCB8', name: 'Big Spender', desc: 'Spend 500 tickets at the Prize Counter', p: function () { return [st.spent, 500]; } },
    { id: 'half_shelf', cat: 'Prizes', icon: '\uD83D\uDDC4\uFE0F', name: 'Half-Full Shelves', desc: 'Own half of all the prizes', p: function () { return [nOwned(), Math.ceil(nPrizes() / 2)]; } },
    { id: 'golden_joy', cat: 'Prizes', icon: '\uD83D\uDD79\uFE0F', name: 'Golden Gamer', desc: 'Win the legendary Golden Joystick', p: function () { return [S.owned.golden_joy ? 1 : 0, 1]; } },
    { id: 'collection', cat: 'Prizes', icon: '\uD83D\uDC51', name: 'Completionist', desc: 'Own every prize from the Prize Counter', p: function () { return [nOwned(), nPrizes()]; } },
    { id: 'bonus_zone', cat: 'Arcade', icon: '\uD83D\uDEAA', name: 'Into the Bonus Zone', desc: 'Walk through the door into the Bonus Zone', p: function () { return [ev('bonusZone'), 1]; } },
    { id: 'all_bonus', cat: 'Arcade', icon: '\uD83C\uDFAE', name: 'Bonus Explorer', desc: 'Play every bonus mini game cabinet', p: function () { return [bonusPlayed(), GA.BONUS_GAMES.length]; } },
    { id: 'all_main', cat: 'Arcade', icon: '\uD83C\uDF0D', name: 'World Tour', desc: 'Launch every main game from the arcade', p: function () { return [GA.MAIN_GAMES.filter(function (g) { return st.launched[g.id]; }).length, GA.MAIN_GAMES.length]; } },
    { id: 'rounds_25', cat: 'Arcade', icon: '\u23F1\uFE0F', name: 'Arcade Regular', desc: 'Play 25 bonus game rounds', p: function () { return [st.rounds, 25]; } },
    { id: 'rounds_100', cat: 'Arcade', icon: '\uD83C\uDFC5', name: 'Arcade Legend', desc: 'Play 100 bonus game rounds', p: function () { return [st.rounds, 100]; } },
    { id: 'record_10', cat: 'Arcade', icon: '\uD83D\uDCC8', name: 'Record Breaker', desc: 'Beat your own best score 10 times', p: function () { return [st.bests, 10]; } },
    { id: 'antenna', cat: 'Antenna', icon: '\uD83D\uDCE1', name: 'On the Air', desc: 'Open the Multiplayer Antenna lobby', p: function () { return [ev('antenna'), 1]; } },
    { id: 'room', cat: 'Antenna', icon: '\uD83E\uDD1D', name: 'Squad Up', desc: 'Host or join a multiplayer room', p: function () { return [ev('room'), 1]; } },
    { id: 'gary_fix', cat: 'Antenna', icon: '\uD83D\uDD27', name: 'Call IT!', desc: 'Get Gary from IT to fix the antenna', p: function () { return [ev('garyFix'), 1]; } },
    { id: 'wire_fix', cat: 'Antenna', icon: '\u26A1', name: 'Wire Wizard', desc: 'Fix the antenna wires yourself', p: function () { return [ev('wireFix'), 1]; } },
    { id: 'zapped', cat: 'Antenna', icon: '\uD83D\uDE35', name: 'Shocking!', desc: 'Cross the wires and get zapped', p: function () { return [ev('zapped'), 1]; } },
    { id: 'gary_chat', cat: 'Antenna', icon: '\u2615', name: 'Small Talk', desc: 'Chat with Gary when nothing is broken', p: function () { return [ev('garyChat'), 1]; } }
  ];
  GA.BONUS_GAMES.forEach(function (g) {
    var h = HS[g.id]; if (!h) return;
    A.push({ id: 'hs_' + g.id, cat: 'High Scores', icon: h[3], name: h[1], desc: h[2], game: g.id, p: function () { return [best(g.id), h[0]]; } });
  });
  A.push({ id: 'slice_combo', cat: 'High Scores', icon: '\uD83D\uDD2A', name: 'Combo Chef', desc: 'Slice 4 fruits with one swipe in Neon Slice', p: function () { return [ev('sliceCombo'), 4]; } });
  A.push({ id: 'slice_clean', cat: 'High Scores', icon: '\uD83E\uDDFC', name: 'Clean Cut', desc: 'Score 20 in Neon Slice without dropping a fruit', p: function () { return [ev('sliceClean'), 20]; } });
  A.push({ id: 'skee_100', cat: 'High Scores', icon: '\uD83D\uDCAF', name: 'Hundred Club', desc: 'Sink a Skee-Ball in a 100 pocket', p: function () { return [ev('skee100') ? 1 : 0, 1]; } });
  A.push({ id: 'snack_tower', cat: 'High Scores', icon: '\uD83C\uDF70', name: 'Tower of Treats', desc: 'Serve a pile of 10+ snacks in Snack Stack', p: function () { return [ev('snack10') ? 1 : 0, 1]; } });
  A.push({ id: 'rush_streak', cat: 'High Scores', icon: '\uD83D\uDEE3\uFE0F', name: 'Smooth Operator', desc: 'Pass 25 cars in a row without a bonk in Rush Hour', p: function () { return [ev('rush25') ? 1 : 0, 1]; } });
  A.push({ id: 'catch_shiny', cat: 'High Scores', icon: '\u2728', name: 'Shiny Hunter', desc: 'Catch 3 shiny critters in one game of Critter Catch', p: function () { return [ev('catchShiny3') ? 1 : 0, 1]; } });
  A.push({ id: 'park_streak', cat: 'High Scores', icon: '\uD83D\uDE97', name: 'Valet Legend', desc: 'Park 10 cars in a row in Parking Panic', p: function () { return [ev('park10') ? 1 : 0, 1]; } });
  A.push({ id: 'dash_team', cat: 'Prizes', icon: '\uD83D\uDCA8', name: 'Team Dash', desc: 'Own the Grok Dash Hero, Speedy and Floaty plushies', p: function () { return [['pl_dash', 'pl_speedy', 'pl_floaty'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'ring_lord', cat: 'Prizes', icon: '\uD83D\uDCAB', name: 'Lord of the Ring', desc: 'Win the Golden Ring Trophy', p: function () { return [S.owned.tr_ring ? 1 : 0, 1]; } });
  A.push({ id: 'spook_squad', cat: 'Prizes', icon: '\uD83D\uDC7B', name: 'Spook Squad', desc: 'Own the Goob, Shy Boo and Countess Waltzy plushies', p: function () { return [['pl_goob', 'pl_boo', 'pl_waltzy'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'vac_owner', cat: 'Prizes', icon: '\uD83C\uDF00', name: 'Who You Gonna Call?', desc: 'Win the Grok-Vac Replica', p: function () { return [S.owned.vac_replica ? 1 : 0, 1]; } });
  A.push({ id: 'sanctuary', cat: 'Prizes', icon: '\uD83E\uDD93', name: 'Sanctuary Keeper', desc: 'Own the Blocky Zebra, Baby Rhino and Snow Leopard plushies', p: function () { return [['pl_zebra', 'pl_rhino', 'pl_leopard'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'road_trip', cat: 'Prizes', icon: '\uD83D\uDE97', name: 'Road Trip Crew', desc: 'Own the Grokloon Plush, Monster Truck Replica and Taxi Roof Light Hat', p: function () { return [['pl_grokloon', 'rides_monster', 'taxi_hat'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'filing_streak', cat: 'High Scores', icon: '\uD83D\uDCC1', name: 'Gus Almost Smiled', desc: 'File 20 folders in a row in Gus\u2019s Filing Frenzy', p: function () { return [ev('filingCombo20') ? 1 : 0, 1]; } });
  A.push({ id: 'hall_visit', cat: 'Arcade', icon: '\uD83C\uDFDB\uFE0F', name: 'Museum Goer', desc: 'Visit an exhibit in the Hall of Game Records', p: function () { return [ev('hallSeen'), 1]; } });
  A.push({ id: 'hall_all', cat: 'Arcade', icon: '\uD83D\uDCDC', name: 'Records Keeper', desc: 'Visit every exhibit in the Hall of Game Records', p: function () { return [ev('hallSeen'), GA.MAIN_GAMES.length]; } });
  A.push({ id: 'old_version', cat: 'Arcade', icon: '\uD83D\uDCFC', name: 'Retro Gamer', desc: 'Play an old version of a game from the Hall of Game Records', p: function () { return [ev('oldVersion'), 1]; } });
  A.push({ id: 'dlc_idea', cat: 'Arcade', icon: '\uD83D\uDDA8\uFE0F', name: 'DLC Dreamer', desc: 'Submit a DLC idea at the DLC Machine 3000', p: function () { return [ev('dlcIdea'), 1]; } });
  A.push({ id: 'dlc_owner', cat: 'Prizes', icon: '\uD83C\uDF81', name: 'Day-One DLC', desc: 'Unlock a shipped DLC with tickets', p: function () { return [ev('dlcBuy'), 1]; } });
  A.push({ id: 'gus_fan', cat: 'Prizes', icon: '\uD83E\uDDD3', name: 'Gus\u2019s Biggest Fan', desc: 'Own the Grumpy Gus Plush and the DLC Machine 3000 Replica', p: function () { return [['pl_gus', 'dlc_replica'].filter(function (k) { return S.owned[k]; }).length, 2]; } });
  A.push({ id: 'poke_pals', cat: 'Prizes', icon: '\uD83D\uDC3E', name: 'Critter Collector', desc: 'Own the Embercub, Puddlepup and Leafkit plushies', p: function () { return [['pl_embercub', 'pl_puddlepup', 'pl_leafkit'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'laser_streak', cat: 'High Scores', icon: '\uD83E\uDD77', name: 'Untouchable', desc: 'Pass 20 lasers in a row without an alarm in Laser Dash', p: function () { return [ev('laser20') ? 1 : 0, 1]; } });
  A.push({ id: 'master_thief', cat: 'Prizes', icon: '\uD83D\uDC8E', name: 'Master Thief', desc: 'Own the Baron Grumble Plush, the Moonstone Diamond Replica and the Getaway Van Replica', p: function () { return [['pl_baron', 'moonstone', 'heist_van'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'dink_perfect', cat: 'High Scores', icon: '\uD83E\uDD52', name: 'Soft Hands', desc: 'Hit 5 PERFECT dinks in one game of Dink Duel', p: function () { return [ev('dinkPerfect5') ? 1 : 0, 1]; } });
  A.push({ id: 'pickle_squad', cat: 'Prizes', icon: '\uD83E\uDD52', name: 'Pickle Squad', desc: 'Own the Pickle Pal Plush, the Golden Paddle Trophy and the Pickleball Visor', p: function () { return [['pl_pickle', 'tr_paddle', 'pb_visor'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'hoop_streak', cat: 'High Scores', icon: '\uD83D\uDD25', name: 'On Fire', desc: 'Make 5 shots in a row in Hoop Frenzy', p: function () { return [ev('hoop5') ? 1 : 0, 1]; } });
  A.push({ id: 'drift_ultra', cat: 'High Scores', icon: '\uD83D\uDFE3', name: 'Purple Streak', desc: 'Fire 5 ULTRA turbos in a row in Spark Drift', p: function () { return [ev('drift5') ? 1 : 0, 1]; } });
  A.push({ id: 'kart_champ', cat: 'Prizes', icon: '\uD83C\uDFC1', name: 'Kart Party Champ', desc: 'Own the Chinchino Racer Plush, the Party Kart Replica and the Grand Prix Gold Cup', p: function () { return [['pl_chinchino', 'kart_model', 'tr_kart'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'all_star', cat: 'Prizes', icon: '\u2B50', name: 'All-Star', desc: 'Own the MVP Bear Plush, the Golden Bowling Pin and the Sports Command Cup', p: function () { return [['pl_mvp', 'gold_pin', 'tr_sports'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'meteor_close', cat: 'High Scores', icon: '\uD83D\uDE2E', name: 'Daredevil', desc: 'Get 10 CLOSE CALLS in one game of Meteor Mayhem', p: function () { return [ev('meteorClose10') ? 1 : 0, 1]; } });
  A.push({ id: 'storm_chaser', cat: 'Prizes', icon: '\uD83C\uDF2A\uFE0F', name: 'Storm Chaser', desc: 'Own the Roargon Plush, the Area 51 UFO Model and the Disaster Survivor Cup', p: function () { return [['pl_roargon', 'ufo_model', 'tr_disaster'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'swing_rings', cat: 'High Scores', icon: '\uD83E\uDE9D', name: 'Ring Zipper', desc: 'Swing from 25 rings in one game of Tail Swing', p: function () { return [ev('swing25') ? 1 : 0, 1]; } });
  A.push({ id: 'house_hero', cat: 'Prizes', icon: '\uD83E\uDDC0', name: 'House Hero', desc: 'Own the Pi-rat Plush, the Martina & Friends Figure and the House Rescued Cup', p: function () { return [['pl_pirat', 'md_martina', 'tr_ratita'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'crumbs_clean', cat: 'High Scores', icon: '\uD83E\uDD16', name: 'Clean Machine', desc: 'Slurp up 40 crumbs and cheese bits in one game of Crumb Patrol', p: function () { return [ev('crumbs40') ? 1 : 0, 1]; } });
  A.push({ id: 'hq_insider', cat: 'Prizes', icon: '\uD83C\uDFE2', name: 'HQ Insider', desc: 'Own the Intern Badge Keychain, the Candy Schnauzer Plush and the HQ Glass Dome Cup', p: function () { return [['kc_badge', 'pl_candy', 'tr_hq'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'dig_deep', cat: 'High Scores', icon: '\uD83D\uDC3E', name: 'Dig Dog', desc: 'Dig up 30 mounds in one game of Bone Dig', p: function () { return [ev('dig30') ? 1 : 0, 1]; } });
  A.push({ id: 'boulder_coins', cat: 'High Scores', icon: '\uD83E\uDE99', name: 'Coin Sprinter', desc: 'Grab 30 coins in one game of Boulder Run', p: function () { return [ev('boulder30') ? 1 : 0, 1]; } });
  A.push({ id: 'relic_keeper', cat: 'Prizes', icon: '\uD83D\uDDFF', name: 'Relic Keeper', desc: 'Own the Jade Monkey Keychain, the Professor Vintage Plush and the Lost Relics Cup', p: function () { return [['kc_jademonkey', 'pl_vintage', 'tr_relics'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'wash_ten', cat: 'High Scores', icon: '\uD83D\uDE97', name: 'Squeaky Clean', desc: 'Send 10 spotless cars out of one game of Sparkle Car Wash', p: function () { return [ev('wash10') ? 1 : 0, 1]; } });
  A.push({ id: 'rides_remaster', cat: 'Prizes', icon: '\uD83D\uDE81', name: 'Remastered Road Crew', desc: 'Own the Ratita Hover-Car Keychain, the Scoop Truck Plush and the Remastered Cup', p: function () { return [['kc_hovercar', 'pl_scoop', 'tr_rides2'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'flip_25', cat: 'High Scores', icon: '\uD83C\uDF73', name: 'Order Up!', desc: 'Serve 25 burgers in one game of Patty Panic', p: function () { return [ev('flip25') ? 1 : 0, 1]; } });
  A.push({ id: 'eats_tycoon', cat: 'Prizes', icon: '\uD83C\uDF54', name: 'Eatsville Tycoon', desc: 'Own the Golden Spatula Keychain, the Inspector Grumbleton Plush and the Golden Burger Cup', p: function () { return [['kc_spatula', 'pl_grumble', 'tr_eatsville'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'paw_pro', cat: 'High Scores', icon: '\uD83D\uDCDD', name: 'Paperwork Pro', desc: 'Stamp 40 forms in one game of Paw Stamp Rush', p: function () { return [ev('paw40') ? 1 : 0, 1]; } });
  A.push({ id: 'ruff_pal', cat: 'Prizes', icon: '\uD83D\uDC15', name: 'Ruffsources Regular', desc: 'Own the Squeaky Toy Keychain, the Biscuit Corgi Plush and the Golden Paw Stamp Cup', p: function () { return [['kc_squeaky', 'pl_biscuit', 'tr_ruffsources'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'ring_pro', cat: 'High Scores', icon: '\uD83D\uDCAB', name: 'Sky Tour Ace', desc: 'Fly through 40 rings in one game of Ring Dash', p: function () { return [ev('ring40') ? 1 : 0, 1]; } });
  A.push({ id: 'sky_pal', cat: 'Prizes', icon: '\uD83D\uDE81', name: 'Sky Tours Crew', desc: 'Own the Mini Copter Keychain, the Tow-Drone Plush and the Golden Rotor Cup', p: function () { return [['kc_copter', 'pl_towdrone', 'tr_skytours'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'cart_pro', cat: 'High Scores', icon: '\uD83E\uDDFA', name: 'Clean-Up Crew Captain', desc: 'Catch 40 groceries in one game of Cart Dash', p: function () { return [ev('cart40') ? 1 : 0, 1]; } });
  A.push({ id: 'shop_pal', cat: 'Prizes', icon: '\uD83D\uDED2', name: 'Shopsville Regular', desc: 'Own the Mini Grok Cart Keychain, the Milky the Carton Plush and the Golden Grocery Cup', p: function () { return [['kc_grokcart', 'pl_milky', 'tr_grocery'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'drill_pro', cat: 'High Scores', icon: '\uD83C\uDFAF', name: 'Training Center Ace', desc: 'Return 40 balls in one game of Target Drill', p: function () { return [ev('drill40') ? 1 : 0, 1]; } });
  A.push({ id: 'goo_pro', cat: 'High Scores', icon: '\uD83D\uDC7B', name: 'Gone Viral', desc: 'Film 40 anomalies in one game of Goo Cam', p: function () { return [ev('goo40') ? 1 : 0, 1]; } });
  A.push({ id: 'vic_pal', cat: 'Prizes', icon: '\uD83E\uDDEA', name: 'Lost Lab Explorer', desc: 'Own the Ratita Goo Jar Keychain, the Dr. Vic Plush and the Golden Goo Vat Cup', p: function () { return [['kc_goojar', 'pl_drvic', 'tr_drvic'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'buzz_pro', cat: 'High Scores', icon: '\uD83D\uDD14', name: 'Fastest Paw', desc: 'Hit 40 buzzers in one game of Buzzer Blitz', p: function () { return [ev('buzz40') ? 1 : 0, 1]; } });
  A.push({ id: 'party_pal', cat: 'Prizes', icon: '\uD83C\uDF89', name: 'Party Champ', desc: 'Own the Tortuga TV Mic Keychain, the Pet Party Host Plush and the Party Champ Cup', p: function () { return [['kc_tvmic', 'pl_partyhost', 'tr_petparty'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'park_pal', cat: 'Prizes', icon: '\uD83E\uDD52', name: 'Park Ladder Regular', desc: 'Own the MaxGrit Paddle Keychain, the Dinky the Pickleball Plush and the Pickle King Cup', p: function () { return [['kc_maxgrit', 'pl_dinky', 'tr_pickleballpark'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'boo_pro', cat: 'High Scores', icon: '\uD83C\uDF6C', name: 'Sweet Haul', desc: 'Drop 40 candies into buckets in one game of Boo Drop', p: function () { return [ev('boo40') ? 1 : 0, 1]; } });
  A.push({ id: 'ph_pal', cat: 'Prizes', icon: '\uD83C\uDF83', name: 'Pumpkin Hollow Pal', desc: 'Own the Moon Lantern Keychain, the Wisp Ghost Plush and the Golden Pumpkin Cup', p: function () { return [['kc_moonlantern', 'pl_wisp', 'tr_pumpkinhollow'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'chimney_pro', cat: 'High Scores', icon: '\uD83C\uDF81', name: 'Special Delivery', desc: 'Deliver 40 presents in one game of Chimney Drop', p: function () { return [ev('chim40') ? 1 : 0, 1]; } });
  A.push({ id: 'np_pal', cat: 'Prizes', icon: '\uD83C\uDF84', name: 'North Pole Pal', desc: 'Own the Snow Globe Keychain, the Wrapping Elf Plush and the North Star Cup', p: function () { return [['kc_snowglobe', 'pl_elf', 'tr_northpole'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'drop_pro', cat: 'High Scores', icon: '\uD83D\uDEE1\uFE0F', name: 'Drop Test Pro', desc: 'Land 40 tough gadgets in one game of Shell Drop', p: function () { return [ev('drop40') ? 1 : 0, 1]; } });
  A.push({ id: 'torty_pal', cat: 'Prizes', icon: '\uD83D\uDC22', name: 'Torty Town Pal', desc: 'Own the Sunstone Keychain, the Pebble Plush and the Sunstone Cup', p: function () { return [['kc_sunstone', 'pl_pebble', 'tr_torty'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'pup_pal', cat: 'Prizes', icon: '\uD83D\uDC36', name: 'Pup Town Pal', desc: 'Own the Golden Bone Keychain, the Torty Plush and the Golden Bone Cup', p: function () { return [['kc_goldbone', 'pl_torty', 'tr_puptown'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'tame_three', cat: 'High Scores', icon: '\uD83D\uDC96', name: 'Beast Friend', desc: 'Tame 3 monsters in one game of Tame Rush', p: function () { return [ev('tame3') ? 1 : 0, 1]; } });
  A.push({ id: 'hunter_master', cat: 'Prizes', icon: '\uD83D\uDDE1\uFE0F', name: 'Master Hunter', desc: 'Own the Mochi Buddy Plush, the Starfang Statue and the Monster Hunters Cup', p: function () { return [['pl_mochi', 'starfang_statue', 'tr_hunters'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'designer', cat: 'Arcade', icon: '\uD83D\uDCA1', name: 'Game Designer', desc: 'Send your first patch suggestion from the Suggestion Booth', p: function () { return [ev('suggest') ? 1 : 0, 1]; } });
  A.push({ id: 'claw_first', cat: 'Claw', icon: '\uD83E\uDE9D', name: 'Claw Catcher', desc: 'Win a prize from a claw machine', p: function () { return [ev('clawWins') ? 1 : 0, 1]; } });
  A.push({ id: 'claw_tricky', cat: 'Claw', icon: '\uD83C\uDFAF', name: 'Steady Hands', desc: 'Win a prize from the Tricky Claw', p: function () { return [ev('clawTricky') ? 1 : 0, 1]; } });
  A.push({ id: 'claw_10', cat: 'Claw', icon: '\uD83E\uDDF2', name: 'Claw Collector', desc: 'Collect 10 different claw machine prizes', p: function () { return [nOwned('claw'), 10]; } });
  A.push({ id: 'view3d', cat: 'Prizes', icon: '\uD83D\uDD0D', name: 'Up Close', desc: 'Look at a prize or medal in 3D view', p: function () { return [ev('view3d') ? 1 : 0, 1]; } });
  A.push({ id: 'carry', cat: 'Prizes', icon: '\u270B', name: 'Show-Off', desc: 'Carry a prize around the arcade', p: function () { return [ev('carry') ? 1 : 0, 1]; } });
  A.push({ id: 'hat_on', cat: 'Prizes', icon: '\uD83E\uDDE2', name: 'Hat Day', desc: 'Wear a hat from the Prize Counter', p: function () { return [ev('wearHat') ? 1 : 0, 1]; } });
  A.push({ id: 'hub_friends', cat: 'Antenna', icon: '\uD83D\uDC6F', name: 'Arcade Buddies', desc: 'Walk around the arcade with a friend in your room', p: function () { return [ev('hubFriends') ? 1 : 0, 1]; } });
  A.push({ id: 'battle_win', cat: 'Antenna', icon: '\u2694\uFE0F', name: 'Arcade Rival', desc: 'Win a Bonus Zone battle against a friend', p: function () { return [ev('battleWin') ? 1 : 0, 1]; } });
  // Food Court / Rooftop Party Deck / Secret Basement
  A.push({ id: 'area_tour', cat: 'Arcade', icon: '\uD83D\uDDFA\uFE0F', name: 'Grand Tour', desc: 'Visit the Food Court, the Rooftop Party Deck and the Secret Basement', p: function () { return [['fcVisit', 'rfVisit', 'bsVisit'].filter(function (k) { return ev(k); }).length, 3]; } });
  A.push({ id: 'fc_snack', cat: 'Arcade', icon: '\uD83C\uDF55', name: 'Snack Time', desc: 'Buy a snack at the Food Court Snack Bar', p: function () { return [ev('fcSnack') ? 1 : 0, 1]; } });
  // The Mysterious Attic
  A.push({ id: 'mimi_hi', cat: 'Attic', icon: '\uD83E\uDD16', name: 'New Best Friend', desc: 'Say hi to Mimi the Bot at Customer Relations', p: function () { return [ev('mimiTalk') ? 1 : 0, 1]; } });
  A.push({ id: 'mimi_nav', cat: 'Attic', icon: '\uD83E\uDDED', name: 'Follow the Arrows', desc: 'Let Mimi guide you somewhere', p: function () { return [ev('mimiNav') ? 1 : 0, 1]; } });
  A.push({ id: 'mimi_gift', cat: 'Attic', icon: '\uD83C\uDF81', name: 'Mimi\u2019s Gift', desc: 'Get Mimi\u2019s daily ticket gift', p: function () { return [ev('mimiGift') ? 1 : 0, 1]; } });
  A.push({ id: 'mimi_reboot', cat: 'Attic', icon: '\u26A1', name: 'Have You Tried Turning It Off and On?', desc: 'Reset the main breaker during a power outage', p: function () { return [ev('mimiReboot') ? 1 : 0, 1]; } });
  A.push({ id: 'at_find', cat: 'Attic', icon: '\uD83D\uDD78\uFE0F', name: 'Something Creaks', desc: 'Find the hidden attic hatch', p: function () { return [ev('atFound') ? 1 : 0, 1]; } });
  A.push({ id: 'at_ladder', cat: 'Attic', icon: '\uD83E\uDE9C', name: 'Ladder Lugger', desc: 'Borrow Gary\u2019s ladder and set it up under the hatch', p: function () { return [(ev('atLadderGet') ? 1 : 0) + (ev('atLadder') ? 1 : 0), 2]; } });
  A.push({ id: 'at_fuse', cat: 'Attic', icon: '\u26A1', name: 'Fuse Fixer', desc: 'Sort Larry\u2019s fuse rack and install the fuse', p: function () { return [(ev('atFuse') ? 1 : 0) + (ev('atFuseIn') ? 1 : 0), 2]; } });
  A.push({ id: 'at_reunion', cat: 'Attic', icon: '\uD83E\uDD17', name: 'Family Reunion', desc: 'Bring Larry\u2019s postcard to his little brother Gary', p: function () { return [ev('atReunion') ? 1 : 0, 1]; } });
  A.push({ id: 'at_ghost', cat: 'Attic', icon: '\uD83D\uDC7B', name: 'Lantern Lit', desc: 'Beat the target score on Ghost Lantern \u201983', p: function () { return [ev('atGhost') ? 1 : 0, 1]; } });
  A.push({ id: 'at_open', cat: 'Attic', icon: '\uD83C\uDFDA\uFE0F', name: 'Up We Go', desc: 'Crack the keypad and climb into the Mysterious Attic', p: function () { return [ev('atOpen') ? 1 : 0, 1]; } });
  A.push({ id: 'at_clues', cat: 'Attic', icon: '\uD83D\uDD0D', name: 'Clue Hunter', desc: 'Find all 3 clues in the attic', p: function () { return [Math.min(3, ev('atClues')), 3]; } });
  A.push({ id: 'at_library', cat: 'Attic', icon: '\uD83D\uDCDA', name: 'Bookworm', desc: 'Open the long corridor and the library\u2019s secret bookcase', p: function () { return [(ev('atDoor1') ? 1 : 0) + (ev('atBooks') ? 1 : 0), 2]; } });
  A.push({ id: 'at_stars', cat: 'Attic', icon: '\uD83D\uDD2D', name: 'Stargazer', desc: 'Find a ghost constellation through the observatory telescope', p: function () { return [ev('atStars') ? 1 : 0, 1]; } });
  A.push({ id: 'at_orbs', cat: 'Attic', icon: '\uD83D\uDD2E', name: 'Marble Collector', desc: 'Find all 8 spirit marbles hidden around the attic', p: function () { return [Math.min(8, ev('atOrbs')), 8]; } });
  A.push({ id: 'at_weekly', cat: 'Attic', icon: '\u2699\uFE0F', name: 'Weekly Ghostbuster', desc: 'Solve the attic\u2019s weekly puzzle room', p: function () { return [ev('atWeekly') ? 1 : 0, 1]; } });
  A.push({ id: 'at_opus', cat: 'Attic', icon: '\uD83C\uDFBC', name: 'Mystery Opus', desc: 'Find a week\u2019s hidden sheet of mystery music', p: function () { return [ev('atOpus') ? 1 : 0, 1]; } });
  A.push({ id: 'gal_pick', cat: 'Arcade', icon: '\uD83E\uDDE2', name: 'Gus Jr. Approved', desc: 'Visit the Game Gallery and ask Gus Jr. the 2nd what to play', p: function () { return [(ev('galVisit') ? 1 : 0) + (ev('gjRec') ? 1 : 0), 2]; } });
  A.push({ id: 'fc_chef', cat: 'Arcade', icon: '\uD83D\uDC68\u200D\uD83C\uDF73', name: 'Sous Chef', desc: 'Cook a PERFECT pizza with Chef Gio', p: function () { return [ev('fcPerfect') ? 1 : 0, 1]; } });
  A.push({ id: 'rf_party', cat: 'Arcade', icon: '\uD83C\uDF86', name: 'Party Animal', desc: 'Dance on the rooftop floor and launch a firework', p: function () { return [(ev('rfDance') ? 1 : 0) + (ev('rfFirework') ? 1 : 0), 2]; } });
  A.push({ id: 'bs_key', cat: 'Arcade', icon: '\uD83D\uDD11', name: 'Finders Keepers', desc: 'Find Gus\u2019s hidden basement key', p: function () { return [ev('bsKey') ? 1 : 0, 1]; } });
  A.push({ id: 'bs_pick', cat: 'Arcade', icon: '\uD83D\uDD13', name: 'Lock Picker', desc: 'Pick the lock on the basement door', p: function () { return [ev('bsPick') ? 1 : 0, 1]; } });
  A.push({ id: 'bs_puzzle', cat: 'Arcade', icon: '\uD83E\uDDE9', name: 'Puzzle Master', desc: 'Fix the basement fuse box and crack Gus\u2019s code safe', p: function () { return [(ev('bsFuse') ? 1 : 0) + (ev('bsSafe') ? 1 : 0), 2]; } });
  // Retro Arcade / Time Machine
  A.push({ id: 'tm_find', cat: 'Time Machine', icon: '\uD83D\uDD73\uFE0F', name: 'Behind the Cabinet', desc: 'Find the secret tunnel under the arcade', p: function () { return [ev('tmFound') ? 1 : 0, 1]; } });
  A.push({ id: 'tm_lily', cat: 'Time Machine', icon: '\uD83E\uDD16', name: 'Sister Act', desc: 'Meet Lily the Bot, Mimi\u2019s sister', p: function () { return [ev('tmLily') ? 1 : 0, 1]; } });
  A.push({ id: 'tm_1983', cat: 'Time Machine', icon: '\u23F3', name: 'Time Traveler', desc: 'Visit the OLD Grok Arcade in 1983', p: function () { return [ev('tm1983') ? 1 : 0, 1]; } });
  A.push({ id: 'tm_crew', cat: 'Time Machine', icon: '\uD83D\uDC4B', name: 'The Class of \u201983', desc: 'Talk to young Gary, Larry and young Gus in 1983', p: function () { return [['tmGary', 'tmLarry', 'tmGus'].filter(function (k) { return ev(k); }).length, 3]; } });
  A.push({ id: 'tm_back', cat: 'Time Machine', icon: '\uD83D\uDD70\uFE0F', name: 'Back to the Present', desc: 'Find the 3 parts and fix the old Chrono-Booth to get home', p: function () { return [ev('tmBack') ? 1 : 0, 1]; } });
  A.push({ id: 'tm_fix', cat: 'Time Machine', icon: '\uD83D\uDEE0\uFE0F', name: 'Better Than Dale', desc: 'Fix the broken Chrono-Gate with fuses and Tele Juice', p: function () { return [ev('tmFix') ? 1 : 0, 1]; } });
  A.push({ id: 'tm_retro6', cat: 'Time Machine', icon: '\uD83D\uDD79\uFE0F', name: 'Totally Radical', desc: 'Play all 6 retro cabinets in the 1983 arcade', p: function () { return [['tm_munch', 'tm_swoop', 'tm_toad', 'tm_centi', 'tm_pogo', 'tm_tangle'].filter(function (k) { return st.played[k] || best(k) > 0; }).length, 6]; } });
  A.push({ id: 'tm_rares', cat: 'Prizes', icon: '\u231B', name: 'Collector Across Time', desc: 'Own all 5 Time Machine rares', p: function () { return [['pl_lily', 'tele_juice', 'chrono_booth', 'dale_wrench', 'token_83'].filter(function (k) { return S.owned[k]; }).length, 5]; } });
  A.push({ id: 'bs_retro', cat: 'High Scores', icon: '\uD83D\uDCFA', name: 'Retro Legend', desc: 'Play both rare cabinets in the Secret Basement (Paddle Pong + Galaxy Groks)', p: function () { return [['rt_pong', 'rt_invaders'].filter(function (k) { return st.played[k] || best(k) > 0; }).length, 2]; } });
  A.push({ id: 'party_set', cat: 'Prizes', icon: '\uD83E\uDD73', name: 'Life of the Party', desc: 'Own the Chef Gio Plush, the Rooftop Party Hat and the Mini Disco Ball', p: function () { return [['pl_chef', 'party_hat', 'disco_ball'].filter(function (k) { return S.owned[k]; }).length, 3]; } });
  A.push({ id: 'vault_rares', cat: 'Prizes', icon: '\uD83D\uDC8E', name: 'Vault Keeper', desc: 'Own both Basement Rares: Gus\u2019s Golden Key and the Mini Retro Cabinet', p: function () { return [['gold_key', 'retro_cab'].filter(function (k) { return S.owned[k]; }).length, 2]; } });
  // Records Annex (booth #32)
  A.push({ id: 'h2_sit', cat: 'Arcade', icon: '\uD83D\uDECB\uFE0F', name: 'No Loitering!', desc: 'Sit down in the Hall of Game Records (Gus will NOT like it)', p: function () { return [ev('h2Sit') ? 1 : 0, 1]; } });
  A.push({ id: 'h2_sort', cat: 'High Scores', icon: '\uD83D\uDDC2\uFE0F', name: 'Barnaby\u2019s Best Helper', desc: 'File 12 folders in one round of Uncle Barnaby\u2019s Sort-a-Thon', p: function () { return [Math.min(12, ev('h2Sort')), 12]; } });
  A.push({ id: 'h2_quiz', cat: 'Arcade', icon: '\uD83D\uDCEE', name: 'Rubber Stamp Genius', desc: 'Get all 5 right at the Stamp-O-Matic 5000 quiz', p: function () { return [ev('h2QuizPerfect') ? 1 : 0, 1]; } });
  A.push({ id: 'h2_hunt', cat: 'Arcade', icon: '\uD83D\uDCC1', name: 'Lost & Found', desc: 'Find all 6 of Uncle Barnaby\u2019s lost files in one day', p: function () { return [ev('h2Hunt') ? 1 : 0, 1]; } });
  // Ratita Preview Center
  A.push({ id: 'pv_qa', cat: 'Arcade', icon: '\uD83D\uDCCB', name: 'Sneak Peek', desc: 'Finish Lili\u2019s QA checklist in the Ratita Preview Center', p: function () { return [ev('pvQA') ? 1 : 0, 1]; } });
  A.push({ id: 'pv_glitch', cat: 'Arcade', icon: '\u26A1', name: 'Glitch Tourist', desc: 'Survive a Time Jumper malfunction (Ratita Industries apologizes)', p: function () { return [ev('pvGlitch') ? 1 : 0, 1]; } });
  // Bonus Zone East Wing (#50): Grandma Mrs
  A.push({ id: 'gm_phone', cat: 'Arcade', icon: '\uD83D\uDCF1', name: 'Grandma\u2019s Tech Support', desc: 'Fix Grandma Mrs\u2019s phone in the Bonus Zone East Wing', p: function () { return [ev('gmFix') ? 1 : 0, 1]; } });
  A.push({ id: 'gm_fav', cat: 'Arcade', icon: '\uD83C\uDF6A', name: 'Grandma\u2019s Favorite', desc: 'Fix Grandma Mrs\u2019s phone 10 times (she says you\u2019re her favorite, she says that to everyone)', p: function () { return [Math.min(10, ev('gmFix')), 10]; } });
  // Carrie’s Gift Booth (#64): Ratita Industries x Tortuga Tech Gift-O-Matic 3000
  A.push({ id: 'gf_spin', cat: 'Arcade', icon: '\uD83C\uDF81', name: 'Capsule Crank', desc: 'Spin the Ratita \u00d7 Tortuga Gift-O-Matic 3000 at Carrie\u2019s Gift Booth', p: function () { return [ev('gfSpin') ? 1 : 0, 1]; } });
  A.push({ id: 'gf_pets', cat: 'Arcade', icon: '\uD83D\uDC3E', name: 'Gift Crew High-Five', desc: 'Collect the Pet Crew check-in gifts from Luna, Pi-rat, Snowie, Candy and Torty at Carrie\u2019s Gift Booth', p: function () { return [Math.min(5, ev('gfPets')), 5]; } });
  GA.ACHIEVEMENTS = A;

  function prog(a) { var r = a.p(); return { cur: Math.min(r[0] || 0, r[1]), goal: r[1] }; }
  function check(silent) {
    var fresh = [];
    A.forEach(function (a) {
      if (S.unlocked[a.id]) return;
      var q = prog(a); if (q.goal > 0 && q.cur >= q.goal) { S.unlocked[a.id] = Date.now(); fresh.push(a.id); }
    });
    if (fresh.length) {
      if (!silent) { S.unseen = S.unseen.concat(fresh); }
      save(); if (!silent) pump();
      if (GA.Hub && GA.Hub.refreshBoards) try { GA.Hub.refreshBoards(); } catch (e) {}
    }
    return fresh;
  }

  /* ---------- events from the arcade ---------- */
  P.event = function (k, v) {
    if (v != null) st.ev[k] = Math.max(ev(k), +v || 0); else st.ev[k] = ev(k) + 1;
    save(); check();
  };
  P.onGameOver = function (id, score, isNew) {
    st.rounds++; st.played[id] = (st.played[id] || 0) + 1; if (isNew && score > 0) st.bests++;
    save(); check();
  };
  P.onLaunch = function (id) { st.launched[id] = 1; save(); check(); };

  /* ---------- unlock toasts (queued; unseen ones survive a page change) ---------- */
  var toastEl = null, showing = false;
  function pump() {
    if (showing || !S.unseen.length || !document.body) return;
    var id = S.unseen.shift(); save();
    var a = A.find(function (x) { return x.id === id; }); if (!a) { pump(); return; }
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.id = 'achToast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); toastEl.addEventListener('click', function () { toastEl.classList.remove('on'); }); }
    toastEl.innerHTML = '<div class="atIcon"></div><div class="atTxt"><small>ACHIEVEMENT UNLOCKED</small><b></b><span></span></div>';
    toastEl.querySelector('.atIcon').textContent = a.icon; toastEl.querySelector('b').textContent = a.name; toastEl.querySelector('span').textContent = a.desc;
    toastEl.setAttribute('data-ach', a.id);
    showing = true; void toastEl.offsetWidth; toastEl.classList.add('on');
    try { GA.Audio.play('best'); } catch (e) {}
    P._lastToast = a.id; P._toasts = (P._toasts || 0) + 1;
    setTimeout(function () { toastEl.classList.remove('on'); setTimeout(function () { showing = false; pump(); }, 380); }, 3000);
  }

  /* ---------- public reads (UI + tests) ---------- */
  P.list = function () { return A.map(function (a) { var q = prog(a); return { id: a.id, cat: a.cat, icon: a.icon, name: a.name, desc: a.desc, cur: q.cur, goal: q.goal, unlocked: !!S.unlocked[a.id], at: S.unlocked[a.id] || 0 }; }); };
  P.isUnlocked = function (id) { return !!S.unlocked[id]; };
  P.counts = function () { return { ach: Object.keys(S.unlocked).filter(function (k) { return A.some(function (a) { return a.id === k; }); }).length, achTotal: A.length, prizes: GA.PRIZES.filter(function (p) { return S.owned[p.id]; }).length, prizeTotal: GA.PRIZES.length, claw: nOwned('claw'), clawTotal: nPrizes('claw') }; };
  P.stats = function () { return JSON.parse(JSON.stringify(st)); };
  P.check = check;

  /* one-time gift popups wait for the hub and show one after the other (never on top of each other) */
  var GQ = [], gqBusy = false, gqWait = null;
  function giftToast(msg, ms, mimi) { GQ.push([msg, ms, mimi]); gqPump(); }
  function gqPump() {
    if (gqBusy || !GQ.length) return;
    var hud = document.getElementById('hud');
    if (!hud || hud.classList.contains('hidden') || !(GA.Fix && GA.Fix.toast)) { if (!gqWait) { var tries = 0; gqWait = setInterval(function () { var h = document.getElementById('hud'); if (++tries > 480) { clearInterval(gqWait); gqWait = null; return; } if (h && !h.classList.contains('hidden') && GA.Fix && GA.Fix.toast) { clearInterval(gqWait); gqWait = null; gqPump(); } }, 500); } return; }
    gqBusy = true; var it = GQ.shift();
    setTimeout(function () {
      try { GA.Audio.play('win'); } catch (e) {}
      GA.Fix.toast(it[0], it[1]);
      if (it[2] && GA.Mimi && GA.Mimi.say) try { GA.Mimi.say(it[2], 7); } catch (e) {}
      setTimeout(function () { gqBusy = false; gqPump(); }, it[1] + 600);
    }, 1400);
  }
  P._giftQueue = function () { return GQ.length + (gqBusy ? 1 : 0); };

  /* Oct 22 Welcome Bonus from Mimi (David's request): 600 tickets, once per save, including saves that already exist
     (key gift.welcome600, synced by Bob's Account Desk with the rest of the save), LIVE arcade save only.
     Mimi's daily gift and Party Night are separate and unchanged. */
  function giftWelcome600() {
    try {
      var path = (location.pathname || '').replace(/\\/g, '/');
      if (/\/(archive|previews)\//.test(path)) return;
      if (GA.store.get('gift.welcome600', 0)) return;
      GA.store.set('gift.welcome600', 1);
      GA.addTickets(600);
      if (GA.onTickets) GA.onTickets(GA.getTickets());
      giftToast('\uD83E\uDD16\uD83D\uDC96 MIMI: HI HI HI! Welcome to Grok Arcade! Here\u2019s your 600-ticket Welcome Bonus, just from me! Have SO much fun!!', 7000, 'Welcome welcome WELCOME! I gave you 600 tickets! That\u2019s my favorite number today!');
    } catch (e) { /* ignore */ }
  }
  GA.giftWelcome = giftWelcome600;

  /* Oct 22 Halloween Bonus (David's request): 550 tickets, once per save (key gift.halloween550, synced with the rest of the
     grokArcade.* save by Bob's Account Desk), LIVE arcade save only. The older one-time gifts (300 Silver Trophy refund and
     1,000 Luna refund) were retired at the same time; their flags stay in old saves, and nobody loses tickets. */
  function giftHalloween550() {
    try {
      var path = (location.pathname || '').replace(/\\/g, '/');
      if (/\/(archive|previews)\//.test(path)) return;
      if (GA.store.get('gift.halloween550', 0)) return;
      GA.store.set('gift.halloween550', 1);
      GA.addTickets(550);
      if (GA.onTickets) GA.onTickets(GA.getTickets());
      if (GA.Prog && GA.Prog.event) try { GA.Prog.event('halloween550'); } catch (e) {}
      giftToast('\uD83C\uDF83 HAPPY HALLOWEEN! \uD83D\uDC7B Luna, Pi-rat, Snowie, Candy and Torty went trick-or-treating and brought you a 550-ticket Halloween Bonus! \uD83C\uDF6C Spend them at the Prize Counter. Boo!', 7000);
    } catch (e) { /* ignore */ }
  }
  GA.giftHalloween = giftHalloween550;

  /* ---------- Carrie’s Gift Booth (#64): Ratita Industries x Tortuga Tech Gift-O-Matic 3000 ----------
     All state lives inside S.giftBooth (stored under grokArcade.prog via GA.store), so Bob’s Account Desk
     and Firebase Live Sync carry it automatically and no gift can be spammed or re-rolled. */
  function gbDay() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function gbState() {
    if (!S.giftBooth || typeof S.giftBooth !== 'object') {
      S.giftBooth = { welcome: false, lastSpinDay: '', spins: 0, lastCapsule: null, milestones: {}, pets: {} };
    }
    if (!S.giftBooth.milestones) S.giftBooth.milestones = {};
    if (!S.giftBooth.pets) S.giftBooth.pets = {};
    return S.giftBooth;
  }
  var GB_CAPSULES = [
    { id: 'luna_gold', pet: 'Luna', petIcon: '\uD83D\uDC2D', maker: 'Ratita Industries', name: 'Luna\u2019s Golden Gear Capsule', icon: '\u2699\uFE0F', color: '#fbbf24', tix: 60, coins: 2, snackId: 'pizza', snackLabel: '\uD83C\uDF55 Pizza Slice Boost (x2 next bonus game)', note: 'Calibrated by Luna with 100% real Gouda-grade gears!' },
    { id: 'torty_turbo', pet: 'Torty', petIcon: '\uD83D\uDC22', maker: 'Tortuga Tech', name: 'Torty\u2019s Shell-Shield Capsule', icon: '\uD83D\uDEE1\uFE0F', color: '#34d399', tix: 50, coins: 2, snackId: 'slushie', snackLabel: '\uD83E\uDD64 Turbo Slushie Boost (+50% speed for 2m)', note: 'Tortuga Tech drop-tested from the rooftop three times!' },
    { id: 'pirat_booty', pet: 'Pi-rat', petIcon: '\uD83C\uDFF4\u200D\u2620\uFE0F', maker: 'Ratita \u00d7 Tortuga', name: 'Pi-rat\u2019s Treasure Chest Capsule', icon: '\uD83E\uDE99', color: '#f59e0b', tix: 75, coins: 3, snackId: 'nachos', snackLabel: '\uD83E\uDDC0 Lucky Nachos Boost (10+ ticket floor)', note: 'Yarr! Packed with shiny doubloons and extra arcade tickets!' },
    { id: 'snowie_frost', pet: 'Snowie', petIcon: '\u2744\uFE0F', maker: 'Tortuga Tech', name: 'Snowie\u2019s Cloud-Nine Frost Capsule', icon: '\uD83D\uDCAB', color: '#38bdf8', tix: 45, coins: 2, snackId: 'icecream', snackLabel: '\uD83C\uDF66 Sugar Rush Boost (+5 tickets x3 games)', note: 'Chilled in Snowie\u2019s cloud hangar for maximum sparkle!' },
    { id: 'candy_swirl', pet: 'Candy', petIcon: '\uD83C\uDF6D', maker: 'Ratita Industries', name: 'Candy\u2019s Sweet Swirl Capsule', icon: '\uD83C\uDF80', color: '#f472b6', tix: 55, coins: 2, snackId: 'icecream', snackLabel: '\uD83C\uDF66 Sugar Rush Boost (+5 tickets x3 games)', note: 'Wrapped in triple-striped cotton-candy ribbon by Candy!' }
  ];
  var GB_PETS = [
    { id: 'luna', name: 'Luna', role: 'Ratita Lead Engineer', icon: '\uD83D\uDC2D', tix: 15, quote: 'Squeak! I welded the capsule chute so it never jams\u2014even when Gary plugs his coffee pot into it!' },
    { id: 'pirat', name: 'Pi-rat', role: 'Treasure Quartermaster', icon: '\uD83C\uDFF4\u200D\u2620\uFE0F', tix: 15, quote: 'Yarr! Every good gift booth needs a treasure chest. Here be 15 shiny tickets from me secret stash!' },
    { id: 'snowie', name: 'Snowie', role: 'White Fancy Rat \u00b7 Sky Mascot', icon: '\uD83D\uDC01', tix: 15, quote: 'Squeak! I flew the ribbons in from Sky Tours this morning! Carrie put a bow on my head!' },
    { id: 'candy', name: 'Candy', role: 'Miniature Schnauzer \u00b7 Ribbon Stylist', icon: '\uD83D\uDC15', tix: 15, quote: 'Woof! Every gift capsule gets a sparkle inspection! Pink and gold bows make tickets 200% luckier!' },
    { id: 'torty', name: 'Torty', role: 'Tortuga Tech Co-Founder', icon: '\uD83D\uDC22', tix: 15, quote: 'Slow and steady wins the jackpot! My shell-grade gears keep the Gift-O-Matic 3000 running smooth.' }
  ];
  function gbMilestonesDef() {
    var cnt = P.counts(), gamesPlayed = bonusPlayed() + Object.keys(st.launched || {}).length;
    return [
      { id: 'm_visit', icon: '\uD83C\uDF80', name: 'Booth Grand Opening Box', desc: 'Visit Carrie\u2019s Gift Booth in the Arcade', cur: 1, goal: 1, tix: 40, coins: 1 },
      { id: 'm_games', icon: '\uD83D\uDD79\uFE0F', name: 'Cabinet Hopper Gift Box', desc: 'Play at least 3 different Grok games', cur: Math.min(3, gamesPlayed), goal: 3, tix: 75, coins: 2 },
      { id: 'm_badges', icon: '\uD83C\uDFC5', name: 'Badge Collector Gift Box', desc: 'Unlock 5 Arcade Achievements', cur: Math.min(5, cnt.ach), goal: 5, tix: 100, coins: 2 },
      { id: 'm_prizes', icon: '\uD83E\uDDF8', name: 'Prize Counter VIP Box', desc: 'Collect 2 Prizes from the Prize Counter or Claw Machines', cur: Math.min(2, cnt.prizes), goal: 2, tix: 125, coins: 3 },
      { id: 'm_legend', icon: '\uD83D\uDC51', name: 'Ratita \u00d7 Tortuga Master Box', desc: 'Unlock 12 Arcade Achievements', cur: Math.min(12, cnt.ach), goal: 12, tix: 200, coins: 4 }
    ];
  }
  P.giftBoothState = function () {
    var gb = gbState(), today = gbDay(), ms = gbMilestonesDef();
    var readyMs = ms.filter(function (m) { return m.cur >= m.goal && !gb.milestones[m.id]; }).length;
    var readyPets = GB_PETS.filter(function (p) { return !gb.pets[p.id]; }).length;
    var canSpin = gb.lastSpinDay !== today;
    return {
      welcomeClaimed: !!gb.welcome,
      canSpin: canSpin,
      today: today,
      spins: gb.spins || 0,
      streakNext: ((gb.spins || 0) + 1) % 3 === 0,
      lastCapsule: gb.lastCapsule,
      milestones: ms.map(function (m) {
        return { id: m.id, icon: m.icon, name: m.name, desc: m.desc, cur: m.cur, goal: m.goal, tix: m.tix, coins: m.coins, claimed: !!gb.milestones[m.id], ready: m.cur >= m.goal && !gb.milestones[m.id] };
      }),
      pets: GB_PETS.map(function (p) {
        return { id: p.id, name: p.name, role: p.role, icon: p.icon, tix: p.tix, quote: p.quote, claimed: !!gb.pets[p.id] };
      }),
      readyCount: (!gb.welcome ? 1 : 0) + (canSpin ? 1 : 0) + readyMs + readyPets
    };
  };
  P.claimGiftWelcome = function () {
    var gb = gbState();
    if (gb.welcome) return { ok: false, why: 'already' };
    gb.welcome = true;
    GA.addTickets(150);
    if (GA.Areas && GA.Areas.addCoins) GA.Areas.addCoins(3);
    if (GA.onTickets) GA.onTickets(GA.getTickets());
    save(); check();
    return { ok: true, tix: 150, coins: 3 };
  };
  P.spinGiftMachine = function () {
    var gb = gbState(), today = gbDay();
    if (gb.lastSpinDay === today) return { ok: false, why: 'today', capsule: gb.lastCapsule };
    gb.lastSpinDay = today;
    gb.spins = (gb.spins || 0) + 1;
    // Deterministic-yet-varied pick using date + spin count so refreshing cannot exploit
    var seed = today.split('-').reduce(function (a, b) { return a * 31 + (+b || 0); }, 7) + gb.spins * 13;
    var base = GB_CAPSULES[Math.abs(seed) % GB_CAPSULES.length];
    var streakBonus = (gb.spins % 3 === 0) ? 25 : 0;
    var totalTix = base.tix + streakBonus;
    GA.addTickets(totalTix);
    if (GA.Areas && GA.Areas.addCoins) GA.Areas.addCoins(base.coins);
    if (GA.Areas && GA.Areas.giveBoost && GA.SNACKS) {
      var sn = GA.SNACKS.find(function (x) { return x.id === base.snackId; });
      if (sn) GA.Areas.giveBoost(sn);
    }
    if (GA.onTickets) GA.onTickets(GA.getTickets());
    var res = {
      day: today,
      spinNum: gb.spins,
      id: base.id,
      pet: base.pet,
      petIcon: base.petIcon,
      maker: base.maker,
      name: base.name,
      icon: base.icon,
      color: base.color,
      tix: totalTix,
      baseTix: base.tix,
      streakBonus: streakBonus,
      coins: base.coins,
      snackLabel: base.snackLabel,
      note: base.note
    };
    gb.lastCapsule = res;
    st.ev.gfSpin = (st.ev.gfSpin || 0) + 1;
    save(); check();
    return { ok: true, capsule: res };
  };
  P.claimGiftMilestone = function (id) {
    var gb = gbState(), ms = gbMilestonesDef().find(function (m) { return m.id === id; });
    if (!ms) return { ok: false, why: 'unknown' };
    if (gb.milestones[id]) return { ok: false, why: 'already' };
    if (ms.cur < ms.goal) return { ok: false, why: 'locked' };
    gb.milestones[id] = Date.now();
    GA.addTickets(ms.tix);
    if (GA.Areas && GA.Areas.addCoins && ms.coins) GA.Areas.addCoins(ms.coins);
    if (GA.onTickets) GA.onTickets(GA.getTickets());
    save(); check();
    return { ok: true, milestone: ms };
  };
  P.claimPetGift = function (petId) {
    var gb = gbState(), pet = GB_PETS.find(function (p) { return p.id === petId; });
    if (!pet) return { ok: false, why: 'unknown' };
    if (gb.pets[petId]) return { ok: false, why: 'already', pet: pet };
    gb.pets[petId] = Date.now();
    GA.addTickets(pet.tix);
    if (GA.onTickets) GA.onTickets(GA.getTickets());
    st.ev.gfPets = Object.keys(gb.pets).length;
    save(); check();
    return { ok: true, pet: pet };
  };

  function init() {
    var got = check(firstRun);
    if (firstRun) {
      save();
      // wait until the player is in the hub (not on the title screen) before announcing
      if (got.length) { var tries = 0, iv = setInterval(function () { var hud = document.getElementById('hud'); if (++tries > 240) clearInterval(iv); if (hud && !hud.classList.contains('hidden')) { clearInterval(iv); setTimeout(function () { if (GA.Fix && GA.Fix.toast) GA.Fix.toast('New: Achievements! You already unlocked ' + got.length + '. See them in the Achievement Gallery.', 4500); }, 1200); } }, 500); }
    }
    giftWelcome600();
    giftHalloween550();
    pump();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
