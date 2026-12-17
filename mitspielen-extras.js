/*
  Zusätzliche Ansichten und Menüpunkte für die Handy-Seite.
  Dockt über window.PlayExtras an mitspielen.html an (siehe „Schnittstelle für mitspielen-extras.js“).
*/
window.PlayExtras = window.PlayExtras || [];
window.PlayExtras.push(function(A, Core){
  const { VIEWS, $, esc, setView, waitMsg, vibrate, fmtTime } = A;
  const S = () => A.S;
  const me = () => A.me;
  const send = (name, data) => { if(A.conn) A.conn.input(name, Object.assign({ pid: me().pid }, data)); };
  const meta = (left, rightId) => `<div class="qmeta"><span>${left}</span><span id="${rightId || 'xRight'}"></span></div>`;
  const myEntry = () => S() && S().players.find(p => p.id === me().pid);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .xcard{ background:var(--panel); border-radius:16px; padding:14px; }
    .bingo{ display:grid; grid-template-columns:repeat(5, 1fr); gap:4px; }
    .bingo div{ aspect-ratio:1; border-radius:8px; background:var(--panel); display:flex; align-items:center; justify-content:center; text-align:center; font-size:clamp(0.55rem, 2.6vw, 0.8rem); font-weight:600; line-height:1.1; padding:3px; overflow:hidden; word-break:break-word; hyphens:auto; }
    .bingo div.on{ background:var(--green); color:#062414; }
    .bingo div.free{ background:linear-gradient(135deg, var(--neon), var(--gold)); color:#1a0510; font-size:1.3rem; }
    .bingo div.line{ box-shadow:0 0 0 2px var(--gold) inset; }
    .slf-letter{ font:7rem 'Bebas Neue', sans-serif; line-height:0.9; text-align:center; }
    .slf label{ display:block; font-size:0.8rem; color:var(--muted); margin:10px 0 4px; text-transform:uppercase; letter-spacing:0.1em; }
    .role{ border-radius:20px; padding:26px 18px; text-align:center; user-select:none; -webkit-user-select:none; touch-action:none; cursor:pointer; background:repeating-linear-gradient(45deg, #241a33, #241a33 12px, #2c2040 12px, #2c2040 24px); border:1px solid var(--line); min-height:180px; display:flex; flex-direction:column; justify-content:center; }
    .role .term{ font:2.8rem 'Bebas Neue', sans-serif; }
    .prog div{ display:flex; gap:12px; padding:10px 12px; border-radius:12px; background:var(--panel); margin-top:6px; }
    .prog b{ color:var(--neon2); min-width:3.4em; font-family:'Bebas Neue', sans-serif; font-size:1.2rem; }
    .prog .past{ opacity:.45; } .prog .next{ border:1px solid rgba(255,207,92,0.6); }
    .chips{ display:flex; flex-wrap:wrap; gap:8px; }
    .chips button{ padding:10px 14px; border-radius:999px; border:1px solid var(--line); background:var(--panel); color:var(--text); font:600 1rem 'Space Grotesk', sans-serif; cursor:pointer; }
    .chips button.on{ border-color:var(--neon2); background:rgba(77,227,255,0.14); }
    .vip{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .vip button{ padding:20px 8px; font-size:1.1rem; }
    .ride{ display:flex; gap:8px; align-items:center; padding:8px 10px; border-radius:10px; background:rgba(255,255,255,0.04); margin-top:6px; font-size:0.95rem; }
    .ride button{ margin-left:auto; }
  </style>`);

  // ======================================================================
  // Startbild: Tisch wählen, Ehrengast
  // ======================================================================
  const lobbyPlain = VIEWS.lobby;
  VIEWS.lobby = function(){
    const s = S(), mine = myEntry();
    const needTable = s && (s.tables || []).length && mine && !mine.table;
    const isVip = s && s.vip && s.vip.pid === me().pid;
    if(!needTable && !isVip){ lobbyPlain(); return; }
    const key = 'lobby|' + needTable + '|' + isVip + '|' + (needTable ? s.tables.join(',') : '');
    if(A.shownKey === key) return;
    A.shownKey = key;
    let h = waitMsg('🎉', 'Du bist dabei!', 'Gleich geht\'s los. Schau auf den Beamer.');
    if(needTable) h += `<div class="xcard" style="margin-top:18px;"><div class="msg" style="font-size:1rem; margin-bottom:10px;">🪑 An welchem Tisch sitzt du?</div><div class="chips" id="xTables">${s.tables.map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
    if(isVip) h += `<button class="btn primary block" id="xVipOpen" style="margin-top:18px; padding:15px;">👑 Ehrengast-Fernbedienung</button>`;
    setView(h);
    if(needTable) document.querySelectorAll('#xTables button').forEach(b => b.addEventListener('click', () => { send('table', { table: b.dataset.t }); vibrate(30); b.classList.add('on'); }));
    if(isVip) $('xVipOpen').addEventListener('click', openVip);
  };

  // ======================================================================
  // Text-Runde
  // ======================================================================
  const textSent = {};
  VIEWS.text = function(){
    const t = S().text;
    if(!t){ VIEWS.lobby(); return; }
    const n = Math.max((t.mine || {})[me().pid] || 0, (textSent[t.id] || []).length);
    const full = n >= t.max;
    const key = 'text|' + t.id + '|' + t.open + '|' + full + '|' + n;
    if(A.shownKey === key) return;
    A.shownKey = key;
    const label = { cards: '✍️ Text-Runde', story: '📖 Fortsetzungsgeschichte', stars: '⭐ Wunschsterne', slides: '💌 Gründe, warum …' }[t.mode] || '✍️ Text-Runde';
    let h = meta(label) + `<div class="q">${esc(t.prompt)}</div>`;
    if(t.mode === 'story' && t.items.length) h += `<div class="xcard" style="margin-bottom:12px; font-size:0.95rem;"><span class="muted">Bisher: </span>… ${esc(t.items.slice(-2).map(x => x.text).join(' '))}</div>`;
    if(!t.open) h += waitMsg('🔒', 'Einsendungen geschlossen', 'Schau auf den Beamer!');
    else if(full) h += waitMsg('✅', 'Danke!', 'Dein Beitrag ist auf dem Weg zum Beamer.');
    else{
      h += `<textarea id="xText" maxlength="280" placeholder="${t.mode === 'story' ? 'Wie geht es weiter? Ein Satz …' : 'Dein Text …'}" style="min-height:110px;"></textarea>
        <button class="btn primary block" id="xTextSend" style="margin-top:12px; padding:15px;">Abschicken ✍️</button>
        <div class="status" style="color:var(--muted)">${t.max > 1 ? (n + ' von ' + t.max + ' Beiträgen') : ''}</div>`;
    }
    const draft = $('xText') ? $('xText').value : '';
    setView(h);
    const ta = $('xText');
    if(ta){
      ta.value = draft;
      $('xTextSend').addEventListener('click', () => {
        const text = ta.value.trim();
        if(!text) return;
        (textSent[t.id] = textSent[t.id] || []).push(text);
        send('text', { id: t.id, text, cid: Core.uid('c_') });
        vibrate(40);
        A.shownKey = null; A.render();
      });
    }
  };

  // ======================================================================
  // Stadt-Land-Fluss
  // ======================================================================
  let slfT = null;
  VIEWS.slf = function(){
    const s = S().slf;
    if(!s){ VIEWS.lobby(); return; }
    const key = 'slf|' + s.id + '|' + s.phase;
    if(A.shownKey !== key){
      A.shownKey = key;
      const saved = Core.store.get('spiele_slf', {});
      const mineA = (saved.id === s.id && saved.a) || [];
      if(s.phase === 'run'){
        setView(meta('🔤 Stadt-Land-Fluss', 'xSlfLeft') + `<div class="slf-letter gradient-text">${esc(s.letter)}</div>
          <div class="slf">${s.cats.map((c, i) => `<label for="slf${i}">${esc(c)}</label><input type="text" id="slf${i}" data-i="${i}" maxlength="30" autocomplete="off" autocapitalize="words" value="${esc(mineA[i] || '')}" placeholder="${esc(s.letter)} …">`).join('')}</div>
          <div class="status ok" id="xSlfSaved"></div>`);
        document.querySelectorAll('.slf input').forEach(inp => inp.addEventListener('input', () => {
          clearTimeout(slfT);
          slfT = setTimeout(slfSend, 600);
        }));
      }else{
        const pts = (s.points || {})[me().pid] || 0;
        const mineR = (s.mine || {})[me().pid] || mineA;
        setView(meta('🔤 Stadt-Land-Fluss · ' + esc(s.letter)) + `<div class="result${pts ? ' good' : ''}"><div class="msg">${s.phase === 'done' ? 'Deine Punkte' : 'Die Antworten werden geprüft …'}</div>${s.phase === 'done' ? `<div class="pts">+${pts}</div>` : '<div class="big-emoji">🧐</div>'}</div>
          <div style="margin-top:14px;">${s.cats.map((c, i) => `<div class="vbar"><span class="muted">${esc(c)}</span><span class="n" style="color:var(--text)">${esc(mineR[i] || '–')}</span></div>`).join('')}</div>`);
        if(pts && s.phase === 'done') vibrate([60, 60, 120]);
      }
    }
    tickSlf();
  };
  function slfSend(){
    const s = S() && S().slf;
    if(!s || s.phase !== 'run') return;
    const answers = s.cats.map((_, i) => { const el = $('slf' + i); return el ? el.value.trim() : ''; });
    Core.store.set('spiele_slf', { id: s.id, a: answers });
    send('slf', { id: s.id, answers });
    const el = $('xSlfSaved'); if(el) el.textContent = 'Gespeichert ✓';
  }
  function tickSlf(){
    const s = S() && S().slf, el = $('xSlfLeft');
    if(!s || s.phase !== 'run' || !el) return;
    const startIn = A.receivedAt + s.startIn - Date.now(), left = A.receivedAt + s.left - Date.now();
    const lock = startIn > 0 || left <= 0;
    document.querySelectorAll('.slf input').forEach(i => { if(i.disabled !== lock) i.disabled = lock; });
    el.textContent = startIn > 0 ? 'Start in ' + Math.ceil(startIn / 1000) : left > 0 ? '⏱️ ' + fmtTime(left) : 'STOPP!';
    if(left <= 0 && !tickSlf.done){ tickSlf.done = s.id; slfSend(); vibrate([200, 80, 200]); }
    if(left > 0 && tickSlf.done === s.id) tickSlf.done = null;
  }

  // ======================================================================
  // Bingo
  // ======================================================================
  const bingoCalled = {};
  VIEWS.bingo = function(){
    const g = S().bingo;
    if(!g){ VIEWS.lobby(); return; }
    const won = g.winners.find(w => w.pid === me().pid);
    const key = 'bingo|' + g.id + '|' + g.called.join(',') + '|' + g.winners.length + '|' + !!bingoCalled[g.id];
    if(A.shownKey === key) return;
    A.shownKey = key;
    const card = Core.bingoCard(g.terms.length, g.id + '|' + me().pid);
    const on = (c) => card[c] === null || g.called.includes(card[c]);
    const lines = Core.bingoLines().filter(L => L.every(on));
    const inLine = new Set(lines.flat());
    let h = meta('🎯 Bingo', '') + `<div class="bingo">${card.map((ti, c) => ti === null ? '<div class="free">⭐</div>' : `<div class="${on(c) ? 'on' : ''}${inLine.has(c) ? ' line' : ''}">${esc(g.terms[ti])}</div>`).join('')}</div>`;
    if(won) h += `<div class="result good" style="margin-top:14px;"><div class="msg">🏆 BINGO!</div><div class="pts">+${won.pts}</div></div>`;
    else if(lines.length) h += `<button class="buzz" id="xBingo" style="width:min(50vw,200px); font-size:2rem; margin-top:18px;"${bingoCalled[g.id] ? ' disabled' : ''}>BINGO!</button>`;
    else h += `<div class="msg" style="margin-top:12px;"><small>Felder werden automatisch markiert, sobald sie auf dem Beamer erscheinen. Eine volle Reihe = BINGO!</small></div>`;
    if(g.winners.length && !won) h += `<div class="msg" style="margin-top:8px;"><small>Schon Bingo: ${g.winners.map(w => esc(w.name)).join(', ')}</small></div>`;
    setView(h);
    if(lines.length && !won && !bingoCalled[g.id]) vibrate([80, 40, 80]);
    const b = $('xBingo');
    if(b) b.addEventListener('click', () => { bingoCalled[g.id] = true; send('bingo', { id: g.id }); vibrate(100); b.disabled = true; setTimeout(() => { bingoCalled[g.id] = false; A.shownKey = null; A.render(); }, 5000); });
  };

  // ======================================================================
  // Lotterie, Sitznachbarn
  // ======================================================================
  VIEWS.lotto = function(){
    const L = S().lotto;
    if(!L){ VIEWS.lobby(); return; }
    const mine = L.tickets[me().pid];
    const won = L.draws.filter(d => d.pid === me().pid);
    const last = L.draws[L.draws.length - 1];
    const key = 'lotto|' + L.id + '|' + mine + '|' + L.draws.length;
    if(A.shownKey === key) return;
    A.shownKey = key;
    let h = meta('🎟️ Glücksspirale') + `<div class="secret"><div class="muted">Dein Los</div><div class="term gradient-text">${mine ? 'Nr. ' + mine : '…'}</div></div>`;
    if(won.length) h += `<div class="result good" style="margin-top:14px;"><div class="big-emoji">🎉</div><div class="msg">Du hast gewonnen!</div>${won.map(d => d.prize ? '<div class="muted">🎁 ' + esc(d.prize) + '</div>' : '').join('')}</div>`;
    else if(last) h += waitMsg('🎰', 'Zuletzt gezogen: Nr. ' + last.n, 'Leider nicht deins – vielleicht beim nächsten Mal!');
    else h += waitMsg('🎰', 'Gleich wird gezogen!', 'Schau auf den Beamer.');
    setView(h);
    if(won.length && last && last.pid === me().pid) vibrate([100, 60, 100, 60, 200]);
  };

  VIEWS.pairs = function(){
    const P = S().pairs;
    if(!P){ VIEWS.lobby(); return; }
    const key = 'pairs|' + P.id;
    if(A.shownKey === key) return;
    A.shownKey = key;
    const g = P.groups.find(x => x.some(p => p.pid === me().pid));
    const others = g ? g.filter(p => p.pid !== me().pid) : [];
    setView(meta('👫 Sitznachbarn') + (others.length
      ? waitMsg('👫', 'Dein neuer Nachbar: ' + others.map(p => '<b style="color:var(--gold)">' + esc(p.name) + '</b>').join(' &amp; '), 'Sucht euch und setzt euch zusammen!')
      : waitMsg('🪑', 'Bleib, wo du bist!', 'Diesmal bist du nicht dabei.')));
    if(others.length) vibrate(150);
  };

  // ======================================================================
  // Werwolf
  // ======================================================================
  const ROLE = {
    wolf: ['🐺', 'Werwolf', 'Nachts wachst du mit den anderen Wölfen auf und wählt ein Opfer. Tagsüber: Tarnen!'],
    seer: ['🔮', 'Seherin', 'Nachts darfst du die Rolle einer Person erfahren.'],
    witch: ['🧪', 'Hexe', 'Du hast einen Heiltrank und einen Gifttrank – je einmal.'],
    hunter: ['🏹', 'Jäger', 'Wenn du stirbst, nimmst du jemanden mit.'],
    villager: ['🧑‍🌾', 'Dorfbewohner', 'Finde die Werwölfe und stimme sie raus!']
  };
  VIEWS.wolf = function(){
    const W = S().wolf;
    if(!W){ VIEWS.lobby(); return; }
    const r = W.roles[me().pid], dead = W.dead.includes(me().pid);
    const key = 'wolf|' + W.id + '|' + r + '|' + dead + '|' + W.night + '|' + W.reveal;
    if(A.shownKey === key) return;
    A.shownKey = key;
    if(!r){ setView(meta('🐺 Werwolf') + waitMsg('👀', 'Du schaust diesmal zu', 'Schau auf den Beamer!')); return; }
    const R = ROLE[r] || ROLE.villager;
    const mates = r === 'wolf' ? Object.keys(W.roles).filter(pid => W.roles[pid] === 'wolf' && pid !== me().pid).map(pid => W.names[pid]) : [];
    setView(meta('🐺 Werwolf', '') + `<div class="msg" style="margin-bottom:12px;">${dead ? '☠️ Du bist raus – bitte nicht mehr mitreden!' : W.night ? '🌙 Nacht – Augen zu!' : '☀️ Tag – diskutiert!'}</div>
      <div class="role" id="xRole"><div class="muted" id="xRoleHint">👆 Gedrückt halten, um deine Rolle zu sehen</div>
      <div id="xRoleBody" class="hidden"><div style="font-size:3.4rem;">${R[0]}</div><div class="term gradient-text">${R[1]}</div><div class="muted" style="margin-top:6px;">${R[2]}</div>
      ${mates.length ? '<div style="margin-top:8px;">Mitwölfe: <b>' + mates.map(esc).join(', ') + '</b></div>' : ''}</div></div>
      <div class="msg" style="margin-top:10px;"><small>Niemandem zeigen! 🤫</small></div>`);
    const el = $('xRole');
    const show = (on) => { $('xRoleBody').classList.toggle('hidden', !on); $('xRoleHint').classList.toggle('hidden', on); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); show(true); vibrate(20); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => show(false)));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };

  // ======================================================================
  // Beamer-Ansichten, die am Handy nur kurz begleitet werden
  // ======================================================================
  VIEWS.show = function(){
    const key = 'show|' + (S().show && S().show.id);
    if(A.shownKey === key) return;
    A.shownKey = key;
    setView(waitMsg('🖼️', 'Diashow auf dem Beamer', 'Lehn dich zurück und genieß die Fotos!'));
  };
  VIEWS.program = function(){
    const key = 'program|' + JSON.stringify(S().program);
    if(A.shownKey === key) return;
    A.shownKey = key;
    setView(meta('📅 Programm') + programHtml());
  };
  VIEWS.rides = function(){
    const key = 'rides|' + JSON.stringify(S().rides);
    if(A.shownKey === key) return;
    A.shownKey = key;
    setView(meta('🚕 Mitfahrbörse') + ridesHtml() + (S().features && S().features.rides ? '<button class="btn primary block" id="xRideOpen" style="margin-top:14px; padding:15px;">➕ Eintragen</button>' : ''));
    bindRides();
    const b = $('xRideOpen'); if(b) b.addEventListener('click', openRides);
  };
  VIEWS.recap = function(){
    const key = 'recap|' + (S().recap && S().recap.id);
    if(A.shownKey === key) return;
    A.shownKey = key;
    const idx = S().players.findIndex(p => p.id === me().pid);
    setView(waitMsg('📊', 'Rückblick auf den Abend', idx >= 0 ? 'Du bist auf Platz ' + (idx + 1) + ' von ' + S().players.length + ' mit ' + S().players[idx].score + ' Punkten. Danke fürs Mitspielen! 💛' : 'Danke fürs Mitspielen! 💛'));
  };

  // ======================================================================
  // Menü „Mehr“
  // ======================================================================
  function progTimes(){
    const now = new Date();
    return (S().program || []).map(p => {
      if(!p.t) return Object.assign({ at: null }, p);
      const [h, m] = p.t.split(':').map(Number);
      const at = new Date(now); at.setHours(h, m, 0, 0);
      if(now.getHours() >= 12 && h < 8) at.setDate(at.getDate() + 1);
      return Object.assign({ at: at.getTime() }, p);
    });
  }
  function programHtml(){
    const list = progTimes(), now = Date.now();
    const next = list.find(p => p.at && p.at > now);
    return `<div class="prog">${list.map(p => `<div class="${p === next ? 'next' : p.at && p.at < now ? 'past' : ''}"><b>${esc(p.t || '')}</b><span>${esc(p.title)}</span></div>`).join('') || '<div class="muted">Noch kein Programm eingetragen.</div>'}</div>`;
  }
  function closeBtn(){ return '<button class="btn block" id="xClose" style="margin-top:12px;">Schließen</button>'; }
  function bindClose(){ $('xClose').addEventListener('click', A.closeSheet); }

  A.menu.push({ label: '📅 Programm', show: () => !!(S() && (S().program || []).length), open(){ A.openSheet('<h2 class="gradient-text">📅 Programm</h2>' + programHtml() + closeBtn()); bindClose(); } });

  A.menu.push({ label: '📸 Foto-Challenge', show: () => !!(S() && S().features && S().features.photoch), open(){ A.closeSheet(); A.openGreet(); } });

  // Getränke-Bestellung
  A.menu.push({
    label: '🍹 Getränk bestellen', show: () => !!(S() && S().features && S().features.drinks),
    open(){
      const list = S().features.drinks;
      let pick = null;
      A.openSheet(`<h2 class="gradient-text">🍹 Getränk bestellen</h2><p class="muted" style="margin:0 0 10px;">Das Service-Team bringt es dir an den Platz.</p>
        <div class="chips" id="xDrinks">${list.map(d => `<button data-d="${esc(d)}">${esc(d)}</button>`).join('')}</div>
        <input type="text" id="xDrinkNote" maxlength="80" placeholder="Wo sitzt du? / Sonderwunsch" style="margin-top:12px;" autocomplete="off">
        <button class="btn primary block" id="xDrinkSend" style="margin-top:12px; padding:14px;" disabled>Bestellen</button><div class="status" id="xDrinkSt"></div>${closeBtn()}`);
      bindClose();
      document.querySelectorAll('#xDrinks button').forEach(b => b.addEventListener('click', () => {
        pick = b.dataset.d;
        document.querySelectorAll('#xDrinks button').forEach(x => x.classList.toggle('on', x === b));
        $('xDrinkSend').disabled = false;
      }));
      $('xDrinkSend').addEventListener('click', () => {
        if(!pick) return;
        const mine = myEntry();
        const note = ($('xDrinkNote').value.trim() + (mine && mine.table ? ' (' + mine.table + ')' : '')).trim();
        send('drink', { id: Core.uid('dr_'), drink: pick, note });
        vibrate(40);
        $('xDrinkSt').textContent = 'Bestellt ✓ Kommt gleich!'; $('xDrinkSt').className = 'status ok';
        $('xDrinkSend').disabled = true;
        setTimeout(A.closeSheet, 1300);
      });
    }
  });

  // Mitfahrbörse
  function ridesHtml(){
    const R = S().rides || [];
    const row = (r) => `<div class="ride">${r.type === 'offer' ? '🚗' : '🙋'} <span><b>${esc(r.name)}</b> → ${esc(r.to)}${r.type === 'offer' ? ' · ' + r.seats + ' frei' : ''}${r.time ? ' · ' + esc(r.time) : ''}</span>${r.pid === me().pid ? `<button class="btn" data-del="${esc(r.id)}" style="padding:4px 10px;">✕</button>` : ''}</div>`;
    return `<div class="muted" style="margin-top:6px;">Biete Plätze</div>${R.filter(r => r.type === 'offer').map(row).join('') || '<div class="muted" style="font-size:0.9rem;">– noch niemand –</div>'}
      <div class="muted" style="margin-top:12px;">Suche Mitfahrt</div>${R.filter(r => r.type === 'need').map(row).join('') || '<div class="muted" style="font-size:0.9rem;">– noch niemand –</div>'}`;
  }
  function bindRides(){
    document.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { send('ride', { del: b.dataset.del }); b.disabled = true; }));
  }
  function openRides(){
    A.openSheet(`<h2 class="gradient-text">🚕 Mitfahren</h2><div id="xRideList">${ridesHtml()}</div>
      <div class="chips" style="margin-top:14px;"><button data-type="offer" class="on">🚗 Ich biete Plätze</button><button data-type="need">🙋 Ich suche</button></div>
      <input type="text" id="xRideTo" maxlength="40" placeholder="Wohin? (Ort / Stadtteil)" style="margin-top:10px;" autocomplete="off">
      <div class="row" style="margin-top:8px;"><input type="number" id="xRideSeats" min="1" max="8" value="3" style="width:90px;" aria-label="Freie Plätze"><input type="text" id="xRideTime" maxlength="20" placeholder="Wann? z. B. 23:30" class="grow" autocomplete="off"></div>
      <button class="btn primary block" id="xRideSend" style="margin-top:12px; padding:14px;">Eintragen</button>${closeBtn()}`);
    bindClose(); bindRides();
    let type = 'offer';
    document.querySelectorAll('[data-type]').forEach(b => b.addEventListener('click', () => {
      type = b.dataset.type;
      document.querySelectorAll('[data-type]').forEach(x => x.classList.toggle('on', x === b));
      $('xRideSeats').style.display = type === 'offer' ? '' : 'none';
    }));
    $('xRideSend').addEventListener('click', () => {
      const to = $('xRideTo').value.trim();
      if(!to){ $('xRideTo').focus(); return; }
      send('ride', { id: Core.uid('ri_'), type, to, seats: $('xRideSeats').value, time: $('xRideTime').value.trim() });
      vibrate(40);
      $('xRideTo').value = ''; $('xRideTime').value = '';
    });
  }
  A.menu.push({ label: '🚕 Mitfahren', show: () => !!(S() && S().features && S().features.rides), open: openRides });
  // Offenes Mitfahr-Fenster live aktualisieren
  A.hooks.render.push(() => {
    const l = $('xRideList');
    if(!l) return;
    const h = ridesHtml();
    if(l.dataset.h === h) return;
    l.dataset.h = h; l.innerHTML = h; bindRides();
  });

  // Kinderfoto hochladen
  A.menu.push({
    label: '👶 Kinderfoto schicken', show: () => !!(S() && S().features && S().features.baby),
    open(){
      A.openSheet(`<h2 class="gradient-text">👶 Kinderfoto</h2><p class="muted" style="margin:0 0 10px;">Schick ein Foto von dir als Kind – später raten alle, wer das ist! Es wird nur im Quiz gezeigt.</p>
        <label class="btn file-btn block">📷 Foto auswählen<input type="file" id="xBabyFile" accept="image/*"></label>
        <div class="preview hidden" id="xBabyPrev"></div><div class="status" id="xBabySt"></div>${closeBtn()}`);
      bindClose();
      $('xBabyFile').addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if(!f) return;
        const st = $('xBabySt');
        st.textContent = 'Foto wird vorbereitet …'; st.className = 'status';
        try{
          const img = await Core.compressImage(f, 1000, 0.72);
          $('xBabyPrev').innerHTML = '<img src="' + img + '" alt="">'; $('xBabyPrev').classList.remove('hidden');
          const id = Core.uid('baby_');
          await A.conn.sendFile(id, img, (i, n) => { st.textContent = 'Wird gesendet … ' + Math.round(i / n * 100) + ' %'; });
          send('baby', { id });
          st.textContent = 'Danke! Dein Kinderfoto ist angekommen 👶'; st.className = 'status ok';
          vibrate(60);
        }catch(err){
          st.textContent = 'Das hat nicht geklappt, bitte nochmal versuchen.'; st.className = 'status err';
        }
        e.target.value = '';
      });
    }
  });

  // Tisch wählen
  A.menu.push({
    label: '🪑 Mein Tisch', show: () => !!(S() && (S().tables || []).length),
    open(){
      const mine = myEntry();
      A.openSheet(`<h2 class="gradient-text">🪑 Mein Tisch</h2><p class="muted" style="margin:0 0 10px;">Für Tisch-Duelle und die Tisch-Rangliste.</p>
        <div class="chips" id="xTablePick">${S().tables.map(t => `<button data-t="${esc(t)}" class="${mine && mine.table === t ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>${closeBtn()}`);
      bindClose();
      document.querySelectorAll('#xTablePick button').forEach(b => b.addEventListener('click', () => {
        send('table', { table: b.dataset.t }); vibrate(30);
        document.querySelectorAll('#xTablePick button').forEach(x => x.classList.toggle('on', x === b));
      }));
    }
  });

  // Ehrengast-Fernbedienung
  function openVip(){
    A.openSheet(`<h2 class="gradient-text">👑 Fernbedienung</h2><p class="muted" style="margin:0 0 12px;">Nur du hast diese Knöpfe! Sie lösen etwas auf dem Beamer aus.</p>
      <div class="vip">
        <button class="btn primary" data-act="confetti">🎉 Konfetti</button><button class="btn" data-act="fanfare">🎺 Fanfare</button>
        <button class="btn" data-act="hearts">❤️ Herzen</button><button class="btn" data-act="cheers">🥂 Prost!</button>
        <button class="btn" data-act="quiet" style="grid-column:1/-1;">🤫 Ruhe bitte – ich will was sagen</button>
      </div>${closeBtn()}`);
    bindClose();
    document.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      send('vip', { act: b.dataset.act }); vibrate(50);
      b.disabled = true; setTimeout(() => { b.disabled = false; }, 1600);
    }));
  }
  A.menu.push({ label: '👑 Ehrengast-Fernbedienung', show: () => !!(S() && S().vip && S().vip.pid === me().pid), open: openVip });

  A.hooks.tick.push(() => { if(S().view === 'slf') tickSlf(); });
});
