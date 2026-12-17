/*
  Zusätzliche Ansichten für den Beamer.
  Dockt über window.BeamerExtras an beamer.html an (siehe „Schnittstelle für beamer-extras.js“).
*/
window.BeamerExtras = window.BeamerExtras || [];
window.BeamerExtras.push(function(A, Core){
  const { VIEWS, hooks, $, esc, setMain } = A;
  const S = () => A.S;
  const head = (left, rightId) => `<div class="qhead"><span>${left}</span><span id="${rightId || 'xRight'}"></span></div>`;
  const fmtClock = (ms) => { const s = Math.ceil(Math.max(0, ms) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .xcards{ display:grid; grid-template-columns:repeat(auto-fill, minmax(26vw, 1fr)); gap:1.4vw; margin-top:2vh; overflow:hidden; flex:1; align-content:start; }
    .xcard{ background:var(--panel); border-radius:18px; padding:2vh 1.6vw; font-size:clamp(1rem, 1.9vw, 2.1rem); line-height:1.3; animation:pop .6s both; border:1px solid var(--line); }
    .xcard b{ display:block; color:var(--gold); font-size:0.7em; margin-top:1vh; }
    .xstory{ font-size:clamp(1.3rem, 2.8vw, 3.2rem); line-height:1.45; max-height:62vh; overflow:hidden; display:flex; flex-direction:column; justify-content:flex-end; }
    .xstory span{ transition:color .6s; } .xstory span.new{ color:var(--gold); }
    .xsky{ position:relative; flex:1; margin-top:1vh; border-radius:24px; overflow:hidden; background:radial-gradient(ellipse at 50% 120%, #1d2a5a, #0b0b18 70%); min-height:55vh; }
    .xstar{ position:absolute; transform:translate(-50%,-50%); text-align:center; animation:twinkle 3s ease-in-out infinite; }
    .xstar i{ display:block; font-style:normal; font-size:clamp(1rem, 2vw, 2.2rem); filter:drop-shadow(0 0 10px #ffe9a8); }
    .xstar small{ display:block; max-width:22vw; font-size:clamp(0.75rem, 1.2vw, 1.3rem); color:#f5ecd0; margin-top:4px; }
    @keyframes twinkle{ 50%{ opacity:0.55; } }
    .xslide{ text-align:center; max-width:80vw; margin:0 auto; }
    .xslide .num{ font-family:'Bebas Neue', sans-serif; font-size:clamp(1.4rem, 3vw, 3.4rem); color:var(--neon2); letter-spacing:.15em; }
    .xslide .txt{ font-size:clamp(1.8rem, 4.4vw, 5rem); font-weight:700; line-height:1.2; margin:2vh 0; }
    .xslide .from{ font-size:clamp(1.1rem, 2.2vw, 2.4rem); color:var(--gold); }
    .xletter{ font-family:'Bebas Neue', sans-serif; font-size:min(42vh, 30vw); line-height:0.85; }
    .xcats{ display:flex; flex-wrap:wrap; gap:1vw; margin-top:2vh; }
    .xcats span{ padding:0.4em 1em; border-radius:999px; background:rgba(255,255,255,0.07); font-size:clamp(1rem, 2vw, 2.2rem); font-weight:600; }
    .xgrid{ display:grid; gap:1.2vw; margin-top:2vh; flex:1; min-height:0; overflow:hidden; }
    .xcol{ background:var(--panel); border-radius:14px; padding:1.4vh 1vw; overflow:hidden; }
    .xcol h3{ margin:0 0 1vh; font-size:clamp(1rem, 1.7vw, 1.8rem); color:var(--neon2); }
    .xcol div{ font-size:clamp(0.85rem, 1.4vw, 1.5rem); margin:0.3vh 0; }
    .xcol .bad{ text-decoration:line-through; opacity:.45; }
    .xchips{ display:flex; flex-wrap:wrap; gap:0.8vw; margin-top:2vh; }
    .xchip{ padding:0.5em 1em; border-radius:999px; background:rgba(62,224,143,0.14); border:1px solid rgba(62,224,143,0.4); font-size:clamp(0.9rem, 1.7vw, 1.8rem); font-weight:600; animation:pop .5s both; }
    .xchip.dead{ background:rgba(255,255,255,0.04); border-color:var(--line); text-decoration:line-through; opacity:.5; }
    .xbig{ font-family:'Bebas Neue', sans-serif; font-size:clamp(3rem, 9vw, 10rem); line-height:0.95; }
    .xslot{ display:flex; gap:1.5vw; justify-content:center; margin:3vh 0; }
    .xslot span{ font-family:'Bebas Neue', sans-serif; font-size:min(30vh, 18vw); line-height:1; width:1.1em; text-align:center; background:var(--panel); border-radius:20px; box-shadow:inset 0 0 40px rgba(0,0,0,0.6); color:var(--gold); }
    .xpairs{ display:grid; grid-template-columns:repeat(auto-fill, minmax(28vw, 1fr)); gap:1.4vw; margin-top:3vh; }
    .xpair{ background:var(--panel); border-radius:16px; padding:2vh 1.6vw; font-size:clamp(1.1rem, 2.4vw, 2.6rem); font-weight:700; text-align:center; animation:pop .6s both; }
    .xshow{ position:relative; flex:1; display:flex; align-items:center; justify-content:center; min-height:0; overflow:hidden; border-radius:20px; }
    .xshow img{ max-width:100%; max-height:70vh; border-radius:18px; box-shadow:0 30px 80px rgba(0,0,0,0.55); animation:kenburns 9s ease-out both; }
    @keyframes kenburns{ from{ transform:scale(1.08); opacity:0; } 12%{ opacity:1; } to{ transform:scale(1); } }
    .xcap{ text-align:center; font-size:clamp(1.3rem, 3vw, 3.4rem); font-weight:700; margin-top:2vh; min-height:1.3em; }
    .xprog{ display:flex; flex-direction:column; gap:1.1vh; margin-top:2vh; }
    .xprog div{ display:flex; gap:2vw; align-items:center; padding:1.2vh 1.6vw; border-radius:14px; background:var(--panel); font-size:clamp(1.1rem, 2.3vw, 2.6rem); }
    .xprog b{ font-family:'Bebas Neue', sans-serif; color:var(--neon2); min-width:4.2em; letter-spacing:.05em; }
    .xprog .past{ opacity:.4; } .xprog .next{ background:linear-gradient(90deg, rgba(255,207,92,0.25), var(--panel)); border:2px solid rgba(255,207,92,0.5); }
    .xrecap{ display:grid; grid-template-columns:repeat(auto-fill, minmax(26vw, 1fr)); gap:1.4vw; margin-top:2vh; }
    .xrecap div{ background:var(--panel); border-radius:18px; padding:2.4vh 1.6vw; animation:enter .7s both; }
    .xrecap i{ font-style:normal; font-size:clamp(2rem, 4vw, 4.4rem); display:block; }
    .xrecap small{ display:block; color:var(--muted); font-size:clamp(0.8rem, 1.3vw, 1.4rem); text-transform:uppercase; letter-spacing:.12em; margin-top:1vh; }
    .xrecap b{ display:block; font-size:clamp(1.4rem, 2.8vw, 3.2rem); color:var(--gold); }
    .xrecap span{ display:block; color:var(--text); font-size:clamp(0.85rem, 1.4vw, 1.5rem); margin-top:.5vh; }
    .xmosaic{ display:grid; grid-template-columns:repeat(auto-fill, minmax(15vw, 1fr)); gap:0.8vw; flex:1; min-height:0; overflow:hidden; align-content:start; }
    .xmosaic div{ position:relative; aspect-ratio:1; border-radius:12px; overflow:hidden; background:var(--panel); display:flex; align-items:center; justify-content:center; font-size:3vw; animation:pop .6s both; }
    .xmosaic img{ width:100%; height:100%; object-fit:cover; }
    .xmosaic span{ position:absolute; left:0; right:0; bottom:0; padding:4px 8px; font-size:clamp(0.7rem, 1vw, 1.1rem); background:linear-gradient(transparent, rgba(0,0,0,0.75)); }
    .xtables{ margin-top:3vh; display:flex; flex-wrap:wrap; gap:1vw; }
    .xtables div{ background:var(--panel); border-radius:14px; padding:1vh 1.4vw; font-size:clamp(0.9rem, 1.7vw, 1.8rem); }
    .xtables b{ color:var(--gold); }
    #xTicker{ position:fixed; left:0; right:0; bottom:0; z-index:28; background:linear-gradient(90deg, rgba(255,61,122,0.92), rgba(255,111,61,0.92)); color:#1a0510; font-weight:700; font-size:clamp(1rem, 2vw, 2.2rem); padding:0.5vh 0; overflow:hidden; white-space:nowrap; }
    #xTicker span{ display:inline-block; padding-left:100vw; animation:ticker linear infinite; }
    @keyframes ticker{ to{ transform:translateX(-100%); } }
    #xVipBox{ position:fixed; inset:0; z-index:27; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(13,13,18,0.9); text-align:center; animation:enter .5s both; }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="xTicker" class="hidden"><span id="xTickerText"></span></div><div id="xVipBox" class="hidden"></div>');

  // ---------- Text-Runde ----------
  let slideIdx = -1, slideT = null, slideSig = '';
  VIEWS.text = function(){
    const t = S().text;
    if(!t){ VIEWS.lobby(); return; }
    const key = 'text|' + t.id + '|' + t.mode;
    if(A.shownKey !== key){
      A.shownKey = key;
      const body = t.mode === 'story' ? '<div class="xstory" id="xBody"></div>'
        : t.mode === 'stars' ? '<div class="xsky" id="xBody"></div>'
        : t.mode === 'slides' ? '<div style="flex:1; display:flex; align-items:center; justify-content:center;" id="xBody"></div>'
        : '<div class="xcards" id="xBody"></div>';
      setMain(head('✍️ ' + (t.open ? 'Mitmachen am Handy' : 'Einsendungen geschlossen'), 'xTextCount') + `<div class="qtext" style="margin:1vh 0;">${esc(t.prompt)}</div>${body}`);
      $('xBody').dataset.sig = '';
      slideIdx = -1; slideSig = '';
    }
    $('xTextCount').textContent = t.items.length + (t.items.length === 1 ? ' Beitrag' : ' Beiträge');
    const box = $('xBody'), sig = t.items.map(x => x.id).join(',');
    if(box.dataset.sig === sig && t.mode !== 'slides') return;
    const seen = box.dataset.sig ? box.dataset.sig.split(',') : [];
    box.dataset.sig = sig;
    if(t.mode === 'cards'){
      box.innerHTML = t.items.slice().reverse().slice(0, 12).map(x => `<div class="xcard"${seen.includes(x.id) ? ' style="animation:none"' : ''}>${esc(x.text)}<b>– ${esc(x.name)}</b></div>`).join('') || '<div class="sub">Noch keine Beiträge – schreib den ersten! ✍️</div>';
    }else if(t.mode === 'story'){
      box.innerHTML = t.items.length ? '<div>' + t.items.map(x => `<span class="${seen.includes(x.id) ? '' : 'new'}" title="${esc(x.name)}">${esc(x.text)}</span>`).join(' ') + '</div>' : '<div class="sub">Es war einmal … ✍️</div>';
      setTimeout(() => box.querySelectorAll('span.new').forEach(s => s.classList.remove('new')), 2500);
    }else if(t.mode === 'stars'){
      const newest = t.items.slice(-10).map(x => x.id);
      box.innerHTML = t.items.map(x => {
        const h = Core.hash(x.id), left = 6 + (h % 88), top = 8 + ((h >>> 8) % 78);
        return `<div class="xstar" style="left:${left}%; top:${top}%; animation-delay:${(h % 30) / 10}s"><i>⭐</i>${newest.includes(x.id) ? '<small>' + esc(x.text) + '</small>' : ''}</div>`;
      }).join('') || '<div class="sub" style="padding:4vh; text-align:center;">Schick deinen Wunsch – er wird ein Stern! ✨</div>';
    }else{
      const jump = sig !== slideSig && t.items.length && !slideSig.split(',').includes(t.items[t.items.length - 1].id);
      slideSig = sig;
      if(jump) slideIdx = t.items.length - 1;
      if(slideIdx < 0 || jump) nextSlide(true);
    }
  };
  function nextSlide(stay){
    const t = S() && S().text;
    const box = $('xBody');
    if(!t || !box || S().view !== 'text' || t.mode !== 'slides') return;
    if(!t.items.length){ box.innerHTML = '<div class="sub">Noch keine Beiträge … 💌</div>'; return; }
    if(!stay) slideIdx = (slideIdx + 1) % t.items.length;
    if(slideIdx < 0) slideIdx = 0;
    const x = t.items[slideIdx];
    box.innerHTML = `<div class="xslide enter"><div class="num">Grund Nr. ${slideIdx + 1}</div><div class="txt">„${esc(x.text)}“</div><div class="from">💌 ${esc(x.name)}</div></div>`;
    clearTimeout(slideT);
    slideT = setTimeout(() => nextSlide(false), 7000);
  }

  // ---------- Stadt-Land-Fluss ----------
  let slfStopShown = null;
  VIEWS.slf = function(){
    const s = S().slf;
    if(!s){ VIEWS.lobby(); return; }
    const key = 'slf|' + s.id + '|' + s.phase;
    if(A.shownKey !== key){
      const wasRun = A.shownKey === 'slf|' + s.id + '|run';
      A.shownKey = key;
      if(s.phase === 'run'){
        setMain(`<div style="display:flex; align-items:center; gap:5vw; height:100%;"><div class="xletter gradient-text" id="xLetter">${esc(s.letter)}</div>
          <div style="flex:1; min-width:0;"><div class="muted" style="font-size:clamp(1rem,2vw,2rem); letter-spacing:.2em; text-transform:uppercase;">🔤 Stadt-Land-Fluss</div>
          <div class="big-title" id="xSlfClock" style="font-size:clamp(3rem,8vw,9rem);"></div>
          <div class="xcats">${s.cats.map(c => '<span>' + esc(c) + '</span>').join('')}</div>
          <div class="sub" id="xSlfCount"></div></div></div>`);
      }else{
        const cols = Math.min(4, s.cats.length);
        setMain(head('🔤 Stadt-Land-Fluss · Buchstabe ' + esc(s.letter), 'xSlfCount') + `<div class="xgrid" style="grid-template-columns:repeat(${cols}, 1fr);">${s.cats.map((c, ci) =>
          `<div class="xcol"><h3>${esc(c)}</h3>${(s.review[ci] || []).map(g => `<div class="${g.ok ? '' : 'bad'}">${esc(g.w)}${g.n > 1 ? ' <span class="muted">×' + g.n + '</span>' : ''}</div>`).join('') || '<div class="muted">–</div>'}</div>`).join('')}</div>`
          + (s.phase === 'done' ? `<div class="podium" style="margin-top:2vh;">${Object.entries(s.points || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([pid, p], i) => `<div class="prow">${['🥇', '🥈', '🥉'][i]} <b>${esc(nameOf(pid))}</b><span class="pts">+${p}</span></div>`).join('')}</div>` : ''));
        if(s.phase === 'done'){ A.confetti(); A.fanfare(); }
        if(wasRun) A.beep(440, 0.5, 'sawtooth');
      }
    }
    const c = $('xSlfCount');
    if(c) c.textContent = s.count + (s.count === 1 ? ' Person schreibt mit' : ' Leute schreiben mit');
    tickSlf();
  };
  function nameOf(pid){ const p = (S().players || []).find(x => x.id === pid); return p ? p.name : 'Jemand'; }
  function tickSlf(){
    const s = S() && S().slf, el = $('xSlfClock');
    if(!s || !el || s.phase !== 'run') return;
    const startIn = A.receivedAt + s.startIn - Date.now(), left = A.receivedAt + s.left - Date.now();
    el.textContent = startIn > 0 ? Math.ceil(startIn / 1000) : left > 0 ? fmtClock(left) : 'STOPP!';
    el.className = 'big-title ' + (left <= 0 ? 'gradient-text' : '');
    if(left <= 0 && slfStopShown !== s.id){ slfStopShown = s.id; [0, 200, 400].forEach(d => setTimeout(() => A.beep(880, 0.2, 'sawtooth'), d)); }
  }

  // ---------- Bingo ----------
  VIEWS.bingo = function(){
    const g = S().bingo;
    if(!g){ VIEWS.lobby(); return; }
    const key = 'bingo|' + g.id + '|' + g.called.join(',') + '|' + g.winners.length;
    if(A.shownKey === key) return;
    const prev = A.shownKey && A.shownKey.startsWith('bingo|' + g.id) ? A.shownKey.split('|')[3] : null;
    A.shownKey = key;
    const last = g.called.length ? g.terms[g.called[g.called.length - 1]] : null;
    setMain(head('🎯 Bingo · ' + g.called.length + ' von ' + g.terms.length) + `
      ${g.winners.length ? `<div class="center" style="text-align:center;"><div class="sub">🏆 BINGO!</div><div class="xbig gradient-text">${g.winners.map(w => esc(w.name)).join(' · ')}</div></div>` : ''}
      <div class="qtext" style="margin:2vh 0 1vh;">${last ? '✅ ' + esc(last) : 'Schau auf deine Karte am Handy!'}</div>
      <div class="xchips">${g.called.slice(0, -1).reverse().map(i => '<span class="xchip" style="animation:none">' + esc(g.terms[i]) + '</span>').join('')}</div>`);
    if(prev != null && parseInt(prev, 10) < g.winners.length){ A.confetti(); A.fanfare(); }
  };

  // ---------- Lotterie ----------
  let lottoSeen = null;
  VIEWS.lotto = function(){
    const L = S().lotto;
    if(!L){ VIEWS.lobby(); return; }
    const last = L.draws[L.draws.length - 1];
    const key = 'lotto|' + L.id + '|' + (last ? last.id : '');
    if(A.shownKey === key) return;
    A.shownKey = key;
    const n = Object.keys(L.tickets).length;
    if(!last){
      setMain(`<div class="center" style="display:flex; flex-direction:column;"><div class="sub">🎟️ Die Lose sind verteilt!</div><h1 class="big-title gradient-text">Glücksspirale</h1><div class="sub">${n} Lose im Topf – schau auf dein Handy, welche Nummer du hast.</div></div>`);
      lottoSeen = L.id + '|';
      return;
    }
    const older = L.draws.slice(0, -1).reverse().map(d => `<span class="xchip" style="animation:none">${d.n} · ${esc(d.name)}</span>`).join('');
    const reveal = () => `<div class="center" style="display:flex; flex-direction:column;"><div class="sub">🎉 Gezogen wurde</div>
      <div class="xslot">${String(last.n).split('').map(c => '<span>' + c + '</span>').join('')}</div>
      <div class="xbig gradient-text">${esc(last.name)}</div>${last.prize ? '<div class="sub" style="color:var(--text)">🎁 ' + esc(last.prize) + '</div>' : ''}
      <div class="xchips" style="justify-content:center;">${older}</div></div>`;
    if(lottoSeen === null){ lottoSeen = key; setMain(reveal()); return; }   // nach Neuladen nicht nochmal drehen
    lottoSeen = key;
    setMain(`<div class="center" style="display:flex; flex-direction:column;"><div class="sub">🎰 Die Glücksspirale dreht sich …</div><div class="xslot" id="xSlot"><span>0</span><span>0</span><span>0</span></div></div>`);
    const digits = String(last.n).split('');
    const t0 = Date.now();
    const iv = setInterval(() => {
      const el = $('xSlot');
      if(!el){ clearInterval(iv); return; }
      const el2 = el.querySelectorAll('span');
      const t = Date.now() - t0;
      el2.forEach((sp, i) => { sp.textContent = t > 1400 + i * 700 ? digits[i] : Math.floor(Math.random() * 10); });
      if(t % 300 < 60) A.beep(900 + Math.random() * 300, 0.03, 'square');
      if(t > 1400 + digits.length * 700){ clearInterval(iv); setTimeout(() => { if(A.shownKey === key){ setMain(reveal()); A.confetti(); A.fanfare(); } }, 600); }
    }, 60);
  };

  // ---------- Sitznachbarn ----------
  VIEWS.pairs = function(){
    const P = S().pairs;
    if(!P){ VIEWS.lobby(); return; }
    const key = 'pairs|' + P.id;
    if(A.shownKey === key) return;
    A.shownKey = key;
    setMain(`<h1 class="big-title gradient-text">👫 Neue Sitznachbarn!</h1><div class="xpairs">${P.groups.map((g, i) => `<div class="xpair" style="animation-delay:${i * 0.15}s">${g.map(x => esc(x.name)).join(' <span class="muted">&amp;</span> ')}</div>`).join('')}</div>`);
  };

  // ---------- Werwolf ----------
  const ROLES = { wolf: '🐺 Werwolf', seer: '🔮 Seherin', witch: '🧪 Hexe', hunter: '🏹 Jäger', villager: '🧑‍🌾 Dorfbewohner' };
  VIEWS.wolf = function(){
    const W = S().wolf;
    if(!W){ VIEWS.lobby(); return; }
    const key = 'wolf|' + W.id + '|' + W.night + '|' + W.reveal + '|' + W.dead.join(',');
    if(A.shownKey === key) return;
    const prevNight = A.shownKey && A.shownKey.startsWith('wolf|' + W.id) ? A.shownKey.split('|')[2] : null;
    A.shownKey = key;
    const ids = Object.keys(W.roles);
    const chips = ids.map(pid => `<span class="xchip${W.dead.includes(pid) ? ' dead' : ''}" style="animation:none">${W.dead.includes(pid) ? '☠ ' : ''}${esc(W.names[pid])}${W.reveal ? ' · ' + ROLES[W.roles[pid]] : ''}</span>`).join('');
    setMain(`<div class="center" style="display:flex; flex-direction:column;">
      <div style="font-size:min(22vh, 14vw); line-height:1;">${W.reveal ? '🎭' : W.night ? '🌙' : '☀️'}</div>
      <h1 class="big-title gradient-text">${W.reveal ? 'Die Rollen' : W.night ? 'Die Nacht bricht herein …' : 'Das Dorf erwacht!'}</h1>
      <div class="sub">${W.reveal ? '' : W.night ? 'Alle Augen zu! Nur wer gerufen wird, wacht auf.' : 'Wer ist der Werwolf? Diskutiert und stimmt ab!'}</div>
      <div class="xchips" style="justify-content:center;">${chips}</div></div>`);
    if(prevNight != null && prevNight !== String(W.night)) A.beep(W.night ? 220 : 660, 0.6, 'sine');
  };

  // ---------- Diashow ----------
  let showIdx = 0, showT = null;
  VIEWS.show = function(){
    const D = S().show;
    if(!D){ VIEWS.lobby(); return; }
    const key = 'show|' + D.id;
    if(A.shownKey === key) return;
    A.shownKey = key;
    setMain('<div class="xshow" id="xShow"></div><div class="xcap" id="xCap"></div>');
    showIdx = -1;
    nextPhoto();
  };
  function nextPhoto(){
    const D = S() && S().show, box = $('xShow');
    if(!D || !box || S().view !== 'show') return;
    showIdx = (showIdx + 1) % D.items.length;
    const it = D.items[showIdx];
    A.conn.image(it.img).then(d => {
      if(!box.isConnected) return;
      box.innerHTML = d ? '<img src="' + d + '" alt="">' : '<div class="sub">Foto lädt … (in der Regie „Fotos an Beamer senden“)</div>';
      $('xCap').textContent = it.cap || '';
    });
    clearTimeout(showT);
    showT = setTimeout(nextPhoto, D.sec * 1000);
  }

  // ---------- Programm ----------
  function progTimes(){
    const now = new Date();
    return (S().program || []).map(p => {
      if(!p.t) return Object.assign({ at: null }, p);
      const [h, m] = p.t.split(':').map(Number);
      const at = new Date(now); at.setHours(h, m, 0, 0);
      // Nach Mitternacht: frühe Uhrzeiten gehören zum nächsten Tag
      if(now.getHours() >= 12 && h < 8) at.setDate(at.getDate() + 1);
      return Object.assign({ at: at.getTime() }, p);
    });
  }
  VIEWS.program = function(){
    const key = 'program|' + JSON.stringify(S().program);
    if(A.shownKey !== key){
      A.shownKey = key;
      setMain(`<h1 class="big-title gradient-text">📅 Programm</h1><div class="sub" id="xNext"></div><div class="xprog" id="xProg"></div>`);
    }
    tickProgram();
  };
  function tickProgram(){
    const box = $('xProg');
    if(!box || !S() || S().view !== 'program') return;
    const list = progTimes(), now = Date.now();
    const next = list.find(p => p.at && p.at > now);
    box.innerHTML = list.map(p => `<div class="${p === next ? 'next' : p.at && p.at < now ? 'past' : ''}"><b>${esc(p.t || '')}</b>${esc(p.title)}</div>`).join('');
    const left = next ? next.at - now : 0;
    const txt = left >= 3600000 ? Math.floor(left / 3600000) + ' Std. ' + Math.floor(left % 3600000 / 60000) + ' Min.' : fmtClock(left);
    $('xNext').textContent = next ? '⏳ Noch ' + txt + ' bis „' + next.title + '“' : '';
  }

  // ---------- Mitfahrbörse ----------
  VIEWS.rides = function(){
    const R = S().rides || [];
    const key = 'rides|' + JSON.stringify(R);
    if(A.shownKey === key) return;
    A.shownKey = key;
    const col = (type, title) => `<div class="xcol"><h3>${title}</h3>${R.filter(r => r.type === type).map(r => `<div>${type === 'offer' ? '🚗' : '🙋'} <b>${esc(r.name)}</b> → ${esc(r.to)}${type === 'offer' ? ' · ' + r.seats + ' frei' : ''}${r.time ? ' · ' + esc(r.time) : ''}</div>`).join('') || '<div class="muted">Noch niemand.</div>'}</div>`;
    setMain(`<h1 class="big-title gradient-text">🚕 Mitfahrbörse</h1><div class="sub">Am Handy im Menü „🚕 Mitfahren“ eintragen.</div>
      <div class="xgrid" style="grid-template-columns:1fr 1fr;">${col('offer', 'Biete Plätze')}${col('need', 'Suche Mitfahrt')}</div>`);
  };

  // ---------- Rückblick ----------
  VIEWS.recap = function(){
    const R = S().recap;
    if(!R){ VIEWS.lobby(); return; }
    const key = 'recap|' + R.id;
    if(A.shownKey === key) return;
    A.shownKey = key;
    setMain(`<h1 class="big-title gradient-text">📊 Unser Abend</h1><div class="xrecap">${R.cards.map((c, i) => `<div style="animation-delay:${0.4 + i * 0.5}s"><i>${c.i}</i><small>${esc(c.l)}</small><b>${esc(c.v)}</b><span>${esc(c.s || '')}</span></div>`).join('')}</div>`);
    setTimeout(() => { if(A.shownKey === key){ A.confetti(); A.fanfare(); } }, 0.5 * R.cards.length * 1000 + 600);
  };

  // ---------- Grüße als Mosaik ----------
  const wallSlides = VIEWS.wall;
  VIEWS.wall = function(){
    if(S().wallMode !== 'mosaic'){ wallSlides(); return; }
    const items = (S().wall || []).slice().reverse();
    const key = 'mosaic|' + items.map(w => w.id).join(',');
    if(A.shownKey === key) return;
    A.shownKey = key;
    setMain(`<div class="qhead"><span>💌 Glückwünsche für ${esc(A.party().name)}</span><span>${items.length} Grüße</span></div>
      <div class="xmosaic" style="margin-top:1.5vh;">${items.slice(0, 40).map((w, i) => `<div style="animation-delay:${Math.min(i, 20) * 0.05}s" data-img="${w.hasImg ? esc(w.id) : ''}">${w.hasImg ? '' : w.hasVideo ? '🎥' : '💌'}<span>${esc(w.name)}${w.text && !w.hasImg ? ': ' + esc(w.text.slice(0, 40)) : ''}</span></div>`).join('')}</div>`);
    document.querySelectorAll('.xmosaic div[data-img]').forEach(el => {
      if(!el.dataset.img) return;
      A.conn.image(el.dataset.img).then(d => { if(d && el.isConnected) el.insertAdjacentHTML('afterbegin', '<img src="' + d + '" alt="">'); });
    });
  };

  // ---------- Rangliste mit Tischen ----------
  const scoresPlain = VIEWS.scores;
  VIEWS.scores = function(){
    scoresPlain();
    const T = S().tableScores;
    if(!T || $('xTables')) return;
    document.querySelector('#main .scores') && document.querySelector('#main .scores').insertAdjacentHTML('afterend',
      `<div class="xtables" id="xTables">${T.map((t, i) => `<div>${i < 3 ? ['🥇', '🥈', '🥉'][i] : '🪑'} ${esc(t.t)} <b>${t.score}</b></div>`).join('')}</div>`);
  };

  // ---------- Laufband ----------
  let tickerSig = '';
  function tickerText(){
    const T = S().ticker;
    if(!T) return '';
    const parts = [];
    if(T.text) parts.push(T.text);
    if(T.next){
      const next = progTimes().find(p => p.at && p.at > Date.now());
      if(next) parts.push('Gleich: ' + next.t + ' ' + next.title);
    }
    if(T.top && S().players.length) parts.push('🏆 ' + S().players.slice(0, 3).map((p, i) => ['🥇', '🥈', '🥉'][i] + ' ' + p.name + ' ' + p.score).join('   '));
    parts.push('📱 Mitspielen mit Code ' + Core.fmtCode(S().code || ''));
    return parts.join('     ✦     ');
  }
  function paintTicker(){
    const T = S() && S().ticker;
    $('xTicker').classList.toggle('hidden', !T);
    if(!T) return;
    const txt = tickerText();
    if(txt === tickerSig) return;
    tickerSig = txt;
    const el = $('xTickerText');
    el.textContent = txt;
    el.style.animationDuration = Math.max(12, txt.length * 0.18) + 's';
  }

  // ---------- Ehrengast-Fernbedienung ----------
  let vipLast = 0, vipT = null;
  hooks.input.push((name, d) => {
    if(name !== 'vip' || !S() || !S().vip || S().vip.pid !== d.pid || Date.now() - vipLast < 1500) return;
    vipLast = Date.now();
    const who = esc(S().vip.name);
    const box = $('xVipBox');
    const overlay = (html, ms) => { box.innerHTML = html; box.classList.remove('hidden'); clearTimeout(vipT); vipT = setTimeout(() => box.classList.add('hidden'), ms); };
    if(d.act === 'confetti'){ A.confetti(); A.fanfare(); }
    else if(d.act === 'fanfare') A.fanfare();
    else if(d.act === 'hearts'){ for(let i = 0; i < 24; i++) setTimeout(() => A.spawnReaction('❤️', i === 0 ? S().vip.name : ''), i * 90); }
    else if(d.act === 'quiet') overlay(`<div style="font-size:min(26vh,16vw);">🤫</div><h1 class="big-title gradient-text">Ruhe bitte!</h1><div class="sub">${who} möchte etwas sagen.</div>`, 8000);
    else if(d.act === 'cheers'){ overlay(`<div style="font-size:min(26vh,16vw);">🥂</div><h1 class="big-title gradient-text">Prost!</h1><div class="sub">${who} stößt mit allen an!</div>`, 6000); for(let i = 0; i < 12; i++) setTimeout(() => A.spawnReaction('🥂', ''), i * 120); }
  });

  hooks.render.push(paintTicker);
  hooks.tick.push(() => {
    if(!S()) return;
    if(S().view === 'slf') tickSlf();
    if(S().view === 'program') tickProgram();
    if(Date.now() % 5000 < 110) paintTicker();
  });
});
