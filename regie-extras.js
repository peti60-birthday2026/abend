/*
  Zusätzliche Spiele und Funktionen für die Regie.
  Dockt über window.RegieExtras an regie.html an (siehe „Schnittstelle für regie-extras.js“).
*/
window.RegieExtras = window.RegieExtras || [];
window.RegieExtras.push(function(A, Core){
  const { $, esc, sub, toast, pub, hooks } = A;
  const H = () => A.H;
  const lines = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  const live = (v) => A.H.view !== v ? ' · <b>nicht auf dem Beamer</b>' : '';
  const show = (v) => { A.H.view = v; pub(); };
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9äöüß]+/g, ' ').trim();
  function playerOptions(sel, withEmpty){
    const ps = A.playersSorted().slice().sort((a, b) => a.name.localeCompare(b.name));
    const sig = ps.map(p => p.id + p.name).join('|');
    if(sel.dataset.sig === sig) return;
    sel.dataset.sig = sig;
    const cur = sel.value;
    sel.innerHTML = (withEmpty ? '<option value="">– niemand –</option>' : '') + ps.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    sel.value = cur;
  }

  Object.assign(A.VIEW_NAMES, {
    text: 'Text-Runde', slf: 'Stadt-Land-Fluss', bingo: 'Bingo', lotto: 'Lotterie', pairs: 'Sitznachbarn',
    wolf: 'Werwolf', show: 'Diashow', program: 'Programm', rides: 'Mitfahrbörse', recap: 'Rückblick'
  });

  // ======================================================================
  // Tische (Einstellungen) + Ehrengast (Start)
  // ======================================================================
  A.addCard('settings', `
    <h3>🪑 Tische</h3>
    <p class="hint">Ein Tischname pro Zeile (z. B. „Tisch 1“ oder „Familie“). Die Gäste wählen am Handy ihren Tisch. Dann gibt es eine Tisch-Rangliste und Duelle „Tische gegeneinander“.</p>
    <textarea id="xTables" style="min-height:110px;"></textarea>
    <button class="btn small" id="xTablesSave" style="margin-top:8px;">Tische speichern</button>`);
  A.addCard('start', `
    <h3>⭐ Ehrengast-Modus</h3>
    <p class="hint">Das Handy des Geburtstagskinds bekommt eine eigene Fernbedienung: Konfetti, Fanfare, Herzregen, „Ruhe bitte!“ und „Prost!“ direkt auf den Beamer.</p>
    <select id="xVip"></select>`);
  $('xTablesSave').addEventListener('click', () => {
    A.settings.tables = lines($('xTables').value).slice(0, 20);
    A.saveAll(); toast('Tische gespeichert ✓'); pub();
  });
  $('xVip').addEventListener('change', () => { A.H.vip = $('xVip').value || null; pub(); });

  // ======================================================================
  // Text-Runde (Reim-Battle, Lexikon, Geschichte, Sternenhimmel, Dankes-Countdown)
  // ======================================================================
  const TEXT_PRESETS = [
    { l: '🎤 Reim-Battle', p: 'Dichte einen Zweizeiler auf {name}!', m: 'cards', n: 1 },
    { l: '📖 Peti-Lexikon', p: 'Was bedeutet das Wort „petig“? Schreib eine Definition!', m: 'cards', n: 1 },
    { l: '📜 Gemeinsame Geschichte', p: 'Schreib den nächsten Satz unserer Geschichte über {name}!', m: 'story', n: 3 },
    { l: '✨ Wünsche-Sternenhimmel', p: 'Was wünschst du {name}?', m: 'stars', n: 3 },
    { l: '💌 Dankes-Countdown', p: 'Warum magst du {name}? Ein Grund pro Nachricht!', m: 'slides', n: 3 },
    { l: '✏️ Eigene Frage', p: '', m: 'cards', n: 1 }
  ];
  A.addTab('text', '✍️ Text-Runde', `<div class="card">
    <h2>Text-Runde</h2>
    <p class="hint">Alle schreiben am Handy einen kurzen Text. Der Beamer zeigt die Einsendungen als Karten, Geschichte, Sternenhimmel oder Diashow. Danach kannst du darüber abstimmen lassen.</p>
    <label class="lbl" for="xTextPreset">Vorlage</label><select id="xTextPreset"></select>
    <label class="lbl" for="xTextPrompt">Aufgabe</label><input type="text" id="xTextPrompt" maxlength="140">
    <div class="two">
      <div><label class="lbl" for="xTextMode">Anzeige</label><select id="xTextMode">
        <option value="cards">🃏 Karten</option><option value="story">📜 Fortlaufende Geschichte</option>
        <option value="stars">✨ Sternenhimmel</option><option value="slides">💌 Einzeln nacheinander</option></select></div>
      <div><label class="lbl" for="xTextMax">Texte pro Person</label><input type="number" id="xTextMax" min="1" max="10" value="1"></div>
    </div>
    <div class="row" style="margin-top:12px;">
      <button class="btn primary grow" id="xTextStart">✍️ Neue Runde starten</button>
      <button class="btn grow" id="xTextToggle">🔒 Einsendungen schließen</button>
      <button class="btn grow" id="xTextVote">🗳️ Abstimmen lassen</button>
    </div>
    <div class="live" id="xTextLive"></div></div>`);
  $('xTextPreset').innerHTML = TEXT_PRESETS.map((p, i) => `<option value="${i}">${esc(p.l)}</option>`).join('');
  $('xTextPreset').addEventListener('change', () => {
    const p = TEXT_PRESETS[$('xTextPreset').value];
    $('xTextPrompt').value = sub(p.p); $('xTextMode').value = p.m; $('xTextMax').value = p.n;
  });
  $('xTextStart').addEventListener('click', () => {
    const prompt = $('xTextPrompt').value.trim();
    if(!prompt){ toast('Bitte eine Aufgabe eintragen.'); return; }
    A.H.text = { id: Core.uid('tx_'), prompt: sub(prompt), mode: $('xTextMode').value, max: Math.max(1, Math.min(10, parseInt($('xTextMax').value, 10) || 1)), open: true, items: [] };
    show('text');
  });
  $('xTextToggle').addEventListener('click', () => { if(!A.H.text) return toast('Es läuft keine Text-Runde.'); A.H.text.open = !A.H.text.open; pub(); });
  $('xTextMode').addEventListener('change', () => { if(A.H.text){ A.H.text.mode = $('xTextMode').value; pub(); } });
  $('xTextVote').addEventListener('click', () => {
    const t = A.H.text;
    const items = t ? t.items.filter(x => !x.hidden) : [];
    if(items.length < 2){ toast('Dafür braucht es mindestens 2 Einsendungen.'); return; }
    if(t) t.open = false;
    const pick = items.length > 12 ? Core.shuffle(items).slice(0, 12) : items;
    A.startVote('Welcher Beitrag ist der beste?', pick.map(x => (x.text.length > 70 ? x.text.slice(0, 68) + '…' : x.text) + ' (' + x.name + ')'));
    toast('Abstimmung gestartet – „Ergebnis zeigen“ im Reiter Abstimmung.');
  });
  $('xTextLive').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tx]');
    if(!b || !A.H.text) return;
    const it = A.H.text.items.find(x => x.id === b.dataset.tx);
    if(it){ it.hidden = !it.hidden; pub(); }
  });
  function renderText(){
    const t = A.H.text;
    $('xTextToggle').textContent = t && !t.open ? '🔓 Wieder öffnen' : '🔒 Einsendungen schließen';
    if(!t){ $('xTextLive').innerHTML = ''; return; }
    $('xTextLive').innerHTML = `<div class="muted">${t.open ? 'offen' : 'geschlossen'} · ${t.items.length} Texte${live('text')}</div><div class="big">${esc(t.prompt)}</div>
      <div class="list">${t.items.slice().reverse().map(x => `<div class="item"${x.hidden ? ' style="opacity:.45"' : ''}><div class="grow"><b>${esc(x.name)}</b><br>${esc(x.text)}</div>
      <button class="btn small" data-tx="${esc(x.id)}">${x.hidden ? '↩' : '✕'}</button></div>`).join('') || '<div class="muted">Noch nichts eingegangen.</div>'}</div>`;
  }

  // ======================================================================
  // Stadt-Land-Fluss
  // ======================================================================
  const SLF_LETTERS = 'ABDEFGHIKLMNOPRSTUW';
  A.addTab('slf', '🔤 Stadt-Land-Fluss', `<div class="card">
    <h2>Stadt-Land-Fluss</h2>
    <p class="hint">Ein Buchstabe wird gewürfelt, alle füllen am Handy die Kategorien aus. Danach prüfst du die Antworten (ungültige antippen) und vergibst Punkte: allein in der Kategorie 20, einzigartig 10, doppelt 5.</p>
    <label class="lbl" for="xSlfCats">Kategorien (mit Komma getrennt, max. 8)</label>
    <input type="text" id="xSlfCats">
    <div class="row" style="margin-top:10px;">
      <label class="muted" for="xSlfTime" style="font-size:.85rem;">Zeit</label>
      <select id="xSlfTime" style="width:auto;"><option value="60">60 s</option><option value="90" selected>90 s</option><option value="120">120 s</option><option value="180">180 s</option></select>
    </div>
    <div class="row" style="margin-top:12px;">
      <button class="btn primary grow" id="xSlfStart">🎲 Buchstabe würfeln &amp; los</button>
      <button class="btn grow" id="xSlfStop">⏹ Stopp!</button>
      <button class="btn good grow" id="xSlfScore">✅ Punkte vergeben</button>
    </div>
    <div class="live" id="xSlfLive"></div></div>`);
  $('xSlfCats').value = (A.settings.slfCats || 'Stadt, Land, Fluss, Name, Beruf, Tier, Song oder Band, Typisch {name}');
  $('xSlfCats').addEventListener('input', () => { A.settings.slfCats = $('xSlfCats').value; A.saveAll(); });
  $('xSlfStart').addEventListener('click', () => {
    const cats = $('xSlfCats').value.split(',').map(s => sub(s.trim())).filter(Boolean).slice(0, 8);
    if(cats.length < 2){ toast('Bitte mindestens 2 Kategorien eintragen.'); return; }
    const used = (A.H.slf && A.H.slf.used) || [];
    let pool = SLF_LETTERS.split('').filter(l => !used.includes(l));
    if(!pool.length) pool = SLF_LETTERS.split('');
    const letter = pool[Math.floor(Math.random() * pool.length)];
    const dur = parseInt($('xSlfTime').value, 10) * 1000;
    A.H.slf = { id: Core.uid('slf_'), letter, cats, phase: 'run', startsAt: Date.now() + 3500, endsAt: Date.now() + 3500 + dur, answers: {}, invalid: [], points: {}, used: used.concat(letter) };
    show('slf');
  });
  $('xSlfStop').addEventListener('click', () => {
    const s = A.H.slf;
    if(!s || s.phase !== 'run') return toast('Es läuft keine Runde.');
    s.endsAt = Math.min(s.endsAt, Date.now()); pub();
  });
  $('xSlfScore').addEventListener('click', () => {
    const s = A.H.slf;
    if(!s || s.phase !== 'review') return toast('Erst nach Ablauf der Zeit (Prüfen-Phase).');
    s.points = {};
    slfGroups().forEach(cat => {
      const valid = cat.filter(g => g.ok);
      const people = valid.reduce((n, g) => n + g.pids.length, 0);
      valid.forEach(g => g.pids.forEach(pid => { s.points[pid] = (s.points[pid] || 0) + (people === 1 ? 20 : g.pids.length === 1 ? 10 : 5); }));
    });
    Object.entries(s.points).forEach(([pid, p]) => A.addPoints(pid, p));
    s.phase = 'done';
    pub();
  });
  $('xSlfLive').addEventListener('click', (e) => {
    const b = e.target.closest('[data-slf]');
    if(!b || !A.H.slf || A.H.slf.phase !== 'review') return;
    const k = b.dataset.slf, inv = A.H.slf.invalid;
    A.H.slf.invalid = inv.includes(k) ? inv.filter(x => x !== k) : inv.concat(k);
    pub();
  });
  // Antworten je Kategorie gruppieren: [{ w, key, pids, ok }]
  function slfGroups(){
    const s = A.H.slf;
    return s.cats.map((_, ci) => {
      const groups = {};
      Object.entries(s.answers).forEach(([pid, list]) => {
        const w = (list[ci] || '').trim();
        if(!w) return;
        const k = norm(w);
        const g = groups[k] || (groups[k] = { w, key: ci + '|' + k, pids: [] });
        g.pids.push(pid);
      });
      return Object.values(groups).map(g => {
        const startsOk = norm(g.w).startsWith(norm(s.letter)) || (s.letter === 'A' && /^ä/i.test(g.w)) || (s.letter === 'O' && /^ö/i.test(g.w)) || (s.letter === 'U' && /^ü/i.test(g.w));
        return Object.assign(g, { ok: startsOk && !s.invalid.includes(g.key), auto: !startsOk });
      }).sort((a, b) => b.pids.length - a.pids.length || a.w.localeCompare(b.w));
    });
  }
  function renderSlf(){
    const s = A.H.slf;
    if(!s){ $('xSlfLive').innerHTML = ''; return; }
    const left = Math.max(0, Math.ceil((s.endsAt - Date.now()) / 1000));
    let h = `<div class="muted">Buchstabe <b style="font-size:1.3rem;color:var(--gold)">${esc(s.letter)}</b> · ${s.phase === 'run' ? 'läuft, noch ' + left + ' s' : s.phase === 'review' ? 'Antworten prüfen (antippen = ungültig)' : 'Punkte vergeben'} · ${Object.keys(s.answers).length} Leute${live('slf')}</div>`;
    if(s.phase !== 'run'){
      const groups = slfGroups();
      h += s.cats.map((c, ci) => `<div style="margin-top:8px;"><b>${esc(c)}</b><div class="row" style="margin-top:4px;">${groups[ci].map(g =>
        `<button class="btn small${g.ok ? '' : ' bad'}" data-slf="${esc(g.key)}" ${g.auto ? 'disabled title="falscher Anfangsbuchstabe"' : ''}>${esc(g.w)} · ${g.pids.length}</button>`).join('') || '<span class="muted">–</span>'}</div></div>`).join('');
      if(s.phase === 'done') h += '<div style="margin-top:8px;">Punkte: ' + Object.entries(s.points).sort((a, b) => b[1] - a[1]).map(([pid, p]) => esc(A.playerName(pid)) + ' +' + p).join(', ') + '</div>';
    }
    $('xSlfLive').innerHTML = h;
  }
  setInterval(() => {
    const s = A.H.slf;
    if(s && s.phase === 'run'){
      if(Date.now() > s.endsAt + 2500){ s.phase = 'review'; pub(); }
      else renderSlf();
    }
  }, 500);

  // ======================================================================
  // Bingo digital
  // ======================================================================
  A.addTab('bingo', '🎯 Bingo', `<div class="card">
    <h2>Bingo digital</h2>
    <p class="hint">Jedes Handy bekommt eine eigene 5×5-Karte. Wenn ${esc(A.settings.name || 'Peti')} etwas davon sagt oder tut, tippst du es hier an. Die Handys markieren mit, wer eine volle Reihe hat, drückt „BINGO!“. Punkte: 100 / 60 / 30.</p>
    <div class="row"><button class="btn primary grow" id="xBingoStart">🎯 Neue Bingo-Runde</button><button class="btn grow" id="xBingoShow">📺 Auf den Beamer</button></div>
    <div class="live" id="xBingoLive"></div>
    <details style="margin-top:12px;"><summary class="muted" style="cursor:pointer;">Begriffe bearbeiten (mind. 24, einer pro Zeile)</summary>
      <textarea id="xBingoTerms" style="min-height:200px; margin-top:8px;"></textarea></details></div>`);
  $('xBingoTerms').value = sub(A.lists.bingo);
  $('xBingoTerms').addEventListener('input', () => { A.lists.bingo = $('xBingoTerms').value; A.saveLists(); });
  $('xBingoStart').addEventListener('click', () => {
    const terms = lines($('xBingoTerms').value).map(sub);
    if(terms.length < 24){ toast('Bitte mindestens 24 Begriffe eintragen (' + terms.length + ' bisher).'); return; }
    A.H.bingo = { id: Core.uid('b_'), terms: terms.slice(0, 60), called: [], winners: [] };
    show('bingo');
  });
  $('xBingoShow').addEventListener('click', () => { if(!A.H.bingo) return toast('Erst eine Runde starten.'); show('bingo'); });
  $('xBingoLive').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-term]');
    if(!b || !A.H.bingo) return;
    const i = parseInt(b.dataset.term, 10), c = A.H.bingo.called;
    A.H.bingo.called = c.includes(i) ? c.filter(x => x !== i) : c.concat(i);
    pub();
  });
  function renderBingo(){
    const g = A.H.bingo;
    if(!g){ $('xBingoLive').innerHTML = ''; return; }
    $('xBingoLive').innerHTML = `<div class="muted">${g.called.length} von ${g.terms.length} abgehakt${live('bingo')}</div>
      ${g.winners.length ? '<div class="big">🏆 ' + g.winners.map(w => esc(A.playerName(w.pid)) + ' +' + w.pts).join(', ') + '</div>' : ''}
      <div class="row" style="margin-top:8px;">${g.terms.map((t, i) => `<button class="btn small${g.called.includes(i) ? ' good' : ''}" data-term="${i}">${esc(t)}</button>`).join('')}</div>`;
  }

  // ======================================================================
  // Zufall: Lotterie (Glücksspirale) & Sitznachbarn
  // ======================================================================
  A.addTab('zufall', '🎟️ Zufall', `<div class="card">
    <h2>Lotterie</h2>
    <p class="hint">Jedes Handy bekommt ein Los mit Nummer. Bei der Ziehung rattert auf dem Beamer die Glücksspirale, dann steht der Gewinner fest.</p>
    <label class="lbl" for="xLottoPrize">Preis (optional)</label><input type="text" id="xLottoPrize" maxlength="60" placeholder="z. B. Flasche Sekt">
    <label class="check"><input type="checkbox" id="xLottoPts" checked> Gewinner bekommen +100 Punkte</label>
    <div class="row" style="margin-top:12px;"><button class="btn grow" id="xLottoStart">🎟️ Lose verteilen</button><button class="btn primary grow" id="xLottoDraw">🎰 Ziehen!</button></div>
    <div class="live" id="xLottoLive"></div></div>
    <div class="card"><h2>Sitznachbarn auslosen</h2>
    <p class="hint">Bildet zufällige Paare (bei ungerader Zahl ein Dreier-Team), zum Beispiel für die nächste Runde, ein Tanzpaar oder einen Platzwechsel.</p>
    <button class="btn primary block" id="xPairs">👫 Paare auslosen</button><div class="live" id="xPairsLive"></div></div>`);
  function lottoAssign(){
    const L = A.H.lotto;
    if(!L) return;
    const used = new Set(Object.values(L.tickets));
    Object.keys(A.H.players).forEach(pid => {
      if(L.tickets[pid]) return;
      let n; do{ n = 100 + Math.floor(Math.random() * 900); }while(used.has(n));
      used.add(n); L.tickets[pid] = n;
    });
  }
  $('xLottoStart').addEventListener('click', () => {
    A.H.lotto = { id: Core.uid('l_'), tickets: {}, draws: [] };
    lottoAssign(); show('lotto');
  });
  $('xLottoDraw').addEventListener('click', () => {
    const L = A.H.lotto;
    if(!L) return toast('Erst Lose verteilen.');
    lottoAssign();
    const won = new Set(L.draws.map(d => d.pid));
    const pool = Object.keys(L.tickets).filter(pid => A.H.players[pid] && !won.has(pid));
    if(!pool.length) return toast('Alle Lose wurden schon gezogen.');
    const pid = pool[Math.floor(Math.random() * pool.length)];
    const pts = $('xLottoPts').checked ? 100 : 0;
    L.draws.push({ id: Core.uid('d_'), pid, n: L.tickets[pid], prize: $('xLottoPrize').value.trim(), pts });
    A.addPoints(pid, pts);
    show('lotto');
  });
  $('xPairs').addEventListener('click', () => {
    const ids = Core.shuffle(Object.keys(A.H.players));
    if(ids.length < 2) return toast('Dafür braucht es mindestens 2 Mitspieler.');
    const groups = [];
    for(let i = 0; i + 1 < ids.length; i += 2) groups.push([ids[i], ids[i + 1]]);
    if(ids.length % 2) groups[groups.length - 1].push(ids[ids.length - 1]);
    A.H.pairs = { id: Core.uid('p_'), groups };
    show('pairs');
  });
  function renderZufall(){
    const L = A.H.lotto;
    $('xLottoLive').innerHTML = L ? `<div class="muted">${Object.keys(L.tickets).length} Lose verteilt${live('lotto')}</div>` + (L.draws.length ? '<div class="big">' + L.draws.map(d => '🎉 ' + d.n + ' · ' + esc(A.playerName(d.pid)) + (d.prize ? ' – ' + esc(d.prize) : '')).join('<br>') + '</div>' : '') : '';
    const P = A.H.pairs;
    $('xPairsLive').innerHTML = P ? P.groups.map(g => g.map(pid => esc(A.playerName(pid))).join(' & ')).join('<br>') + `<div class="muted">${live('pairs').replace(' · ', '')}</div>` : '';
  }

  // ======================================================================
  // Werwolf
  // ======================================================================
  const ROLES = { wolf: '🐺 Werwolf', seer: '🔮 Seherin', witch: '🧪 Hexe', hunter: '🏹 Jäger', villager: '🧑‍🌾 Dorfbewohner' };
  A.addTab('wolf', '🐺 Werwolf', `<div class="card">
    <h2>Werwolf</h2>
    <p class="hint">Jedes Handy bekommt geheim eine Rolle. Du moderierst: Nacht und Tag umschalten, Ausgeschiedene markieren, am Ende alle Rollen auflösen. Ab etwa 6 Leuten.</p>
    <div class="two"><div><label class="lbl" for="xWolfN">Werwölfe</label><input type="number" id="xWolfN" min="1" max="6" value="2"></div>
      <div><label class="lbl">Sonderrollen</label>
      <label class="check" style="margin-top:4px;"><input type="checkbox" id="xWolfSeer" checked> 🔮 Seherin</label>
      <label class="check" style="margin-top:4px;"><input type="checkbox" id="xWolfWitch" checked> 🧪 Hexe</label>
      <label class="check" style="margin-top:4px;"><input type="checkbox" id="xWolfHunter"> 🏹 Jäger</label></div></div>
    <div class="row" style="margin-top:12px;"><button class="btn primary grow" id="xWolfStart">🃏 Rollen verteilen</button><button class="btn grow" id="xWolfNight">🌙 Nacht / ☀️ Tag</button><button class="btn grow" id="xWolfReveal">🎭 Auflösen</button></div>
    <div class="live" id="xWolfLive"></div></div>`);
  $('xWolfStart').addEventListener('click', () => {
    const ids = Core.shuffle(Object.keys(A.H.players));
    const n = Math.max(1, parseInt($('xWolfN').value, 10) || 1);
    if(ids.length < n + 2) return toast('Zu wenige Mitspieler für ' + n + ' Werwölfe.');
    const deck = Array(n).fill('wolf');
    if($('xWolfSeer').checked) deck.push('seer');
    if($('xWolfWitch').checked) deck.push('witch');
    if($('xWolfHunter').checked) deck.push('hunter');
    const roles = {};
    ids.forEach((pid, i) => { roles[pid] = deck[i] || 'villager'; });
    A.H.wolf = { id: Core.uid('w_'), roles, dead: [], night: true, reveal: false };
    show('wolf');
  });
  $('xWolfNight').addEventListener('click', () => { if(!A.H.wolf) return toast('Erst Rollen verteilen.'); A.H.wolf.night = !A.H.wolf.night; show('wolf'); });
  $('xWolfReveal').addEventListener('click', () => { if(!A.H.wolf) return; A.H.wolf.reveal = !A.H.wolf.reveal; show('wolf'); });
  $('xWolfLive').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dead]');
    if(!b || !A.H.wolf) return;
    const d = A.H.wolf.dead, pid = b.dataset.dead;
    A.H.wolf.dead = d.includes(pid) ? d.filter(x => x !== pid) : d.concat(pid);
    pub();
  });
  function renderWolf(){
    const W = A.H.wolf;
    if(!W){ $('xWolfLive').innerHTML = ''; return; }
    const alive = Object.keys(W.roles).filter(pid => !W.dead.includes(pid));
    const wolves = alive.filter(pid => W.roles[pid] === 'wolf').length;
    $('xWolfLive').innerHTML = `<div class="muted">${W.night ? '🌙 Nacht' : '☀️ Tag'} · ${alive.length} leben noch, davon ${wolves} ${wolves === 1 ? 'Werwolf' : 'Werwölfe'}${wolves === 0 ? ' → <b>Das Dorf gewinnt!</b>' : wolves >= alive.length - wolves ? ' → <b>Die Werwölfe gewinnen!</b>' : ''}${live('wolf')}</div>
      <div class="list">${Object.keys(W.roles).map(pid => `<div class="item"${W.dead.includes(pid) ? ' style="opacity:.45"' : ''}><div class="grow"><b>${esc(A.playerName(pid))}</b> · ${ROLES[W.roles[pid]]}</div>
      <button class="btn small" data-dead="${esc(pid)}">${W.dead.includes(pid) ? '↩ lebt' : '☠ raus'}</button></div>`).join('')}</div>`;
  }

  // ======================================================================
  // Diashow (Lebenslauf)
  // ======================================================================
  A.addTab('show', '🖼️ Diashow', `<div class="card">
    <h2>Lebenslauf-Diashow</h2>
    <p class="hint">Nimmt die Fotos aus dem Quiz-Reiter („Fotos für Foto-Fragen“). Trag zu jedem Foto eine Bildunterschrift ein, z. B. „1972 – Einschulung“. Sortiert wird nach der Bildunterschrift, Jahreszahlen vorne sortieren also chronologisch.</p>
    <div class="row"><label class="muted" for="xShowSec" style="font-size:.85rem;">Sekunden pro Foto</label><input type="number" id="xShowSec" value="7" min="3" max="30" style="width:90px;"></div>
    <label class="check"><input type="checkbox" id="xShowWall"> Fotos von der Grüße-Wand mitzeigen</label>
    <div class="row" style="margin-top:12px;"><button class="btn grow" id="xShowSend">📤 Fotos an Beamer senden</button><button class="btn primary grow" id="xShowStart">▶ Diashow starten</button></div>
    <div class="list" id="xShowList"></div></div>`);
  function caps(){ return A.settings.showCaps || (A.settings.showCaps = {}); }
  function renderShowList(){
    const el = $('xShowList');
    const sig = A.photos.join('|');
    if(el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = A.photos.map(n => `<div class="item"><img data-img="${esc(n)}" alt=""><div class="grow"><div class="muted" style="font-size:.78rem;">${esc(n)}</div>
      <input type="text" data-cap="${esc(n)}" value="${esc(caps()[n] || '')}" placeholder="z. B. 1975 – Urlaub in Italien"></div></div>`).join('') || '<div class="muted">Noch keine Fotos. Lade sie im Reiter „Quiz“ unten hoch.</div>';
    el.querySelectorAll('img[data-img]').forEach(im => A.thumb('img:' + im.dataset.img, im));
  }
  $('xShowList').addEventListener('input', (e) => {
    const i = e.target.closest('input[data-cap]');
    if(i){ caps()[i.dataset.cap] = i.value; A.saveAll(); }
  });
  $('xShowSend').addEventListener('click', () => $('photoSend').click());
  $('xShowStart').addEventListener('click', () => {
    let items = A.photos.map(n => ({ img: 'img:' + n, cap: caps()[n] || '' }))
      .sort((a, b) => a.cap.localeCompare(b.cap, 'de', { numeric: true }));
    if($('xShowWall').checked) items = items.concat(A.H.wall.filter(w => w.hasImg).map(w => ({ img: w.id, cap: (w.text ? '„' + w.text + '“ – ' : '') + w.name })));
    if(!items.length) return toast('Keine Fotos vorhanden.');
    A.H.show = { id: Core.uid('s_'), items: items.slice(0, 120), sec: Math.max(3, parseInt($('xShowSec').value, 10) || 7) };
    show('show');
  });

  // ======================================================================
  // Programm & Laufband
  // ======================================================================
  A.addTab('program', '📅 Programm', `<div class="card">
    <h2>Abendprogramm</h2>
    <p class="hint">Eine Zeile pro Programmpunkt: <code class="mono">19:00 Sektempfang</code>. Der Beamer zeigt das Programm mit Countdown bis zum nächsten Punkt, die Gäste sehen es im Handy-Menü.</p>
    <textarea id="xProgram" style="min-height:150px;"></textarea>
    <button class="btn primary block" id="xProgramShow" style="margin-top:10px;">📺 Programm auf den Beamer</button></div>
    <div class="card"><h2>Laufband</h2>
    <p class="hint">Ein Laufband unten auf dem Beamer, egal welches Spiel läuft.</p>
    <label class="check"><input type="checkbox" id="xTickOn"> Laufband einschalten</label>
    <label class="lbl" for="xTickText">Eigener Text</label><input type="text" id="xTickText" maxlength="200" placeholder="z. B. Das Buffet ist eröffnet!">
    <label class="check"><input type="checkbox" id="xTickNext" checked> Nächsten Programmpunkt zeigen</label>
    <label class="check"><input type="checkbox" id="xTickTop" checked> Top 3 der Rangliste zeigen</label></div>`);
  $('xProgram').value = A.settings.program || '19:00 Sektempfang 🥂\n19:30 Begrüßung\n20:00 Buffet 🍽️\n21:00 Spiele 🎲\n22:00 Tanzfläche frei 💃\n00:00 Mitternachtssnack';
  $('xProgram').addEventListener('input', () => { A.settings.program = $('xProgram').value; A.saveAll(); pub(); });
  $('xProgramShow').addEventListener('click', () => { A.settings.program = $('xProgram').value; show('program'); });
  ['xTickOn', 'xTickNext', 'xTickTop'].forEach(id => $(id).addEventListener('change', tickerSave));
  $('xTickText').addEventListener('input', tickerSave);
  function tickerSave(){
    A.H.ticker = { on: $('xTickOn').checked, text: $('xTickText').value.trim(), next: $('xTickNext').checked, top: $('xTickTop').checked };
    pub();
  }
  function programList(){
    return lines(A.settings.program).map(l => {
      const m = l.match(/^(\d{1,2})[:.](\d{2})\s*(.*)$/);
      return m ? { t: m[1].padStart(2, '0') + ':' + m[2], title: m[3] } : { t: '', title: l };
    }).slice(0, 20);
  }

  // ======================================================================
  // Service: Getränke & Mitfahrbörse
  // ======================================================================
  A.addTab('service', '🍹 Service', `<div class="card">
    <h2>Getränke-Wünsche</h2>
    <p class="hint">Gäste bestellen am Handy ein Getränk, es erscheint hier, z. B. für die Helfer an der Theke. Antippen = erledigt.</p>
    <label class="check"><input type="checkbox" id="xDrinksOn"> 🍹 Getränke-Bestellung am Handy anbieten</label>
    <details><summary class="muted" style="cursor:pointer; margin-top:8px;">Getränkeliste bearbeiten</summary><textarea id="xDrinkList" style="margin-top:8px;"></textarea></details>
    <div class="list" id="xDrinks"></div></div>
    <div class="card"><h2>Mitfahrbörse</h2>
    <p class="hint">Gäste bieten freie Plätze an oder suchen eine Mitfahrt nach Hause. Die Liste sehen alle am Handy und auf Wunsch auf dem Beamer.</p>
    <label class="check"><input type="checkbox" id="xRidesOn"> 🚕 Mitfahrbörse am Handy anbieten</label>
    <button class="btn block" id="xRidesShow" style="margin-top:10px;">📺 Mitfahrbörse auf den Beamer</button>
    <div class="list" id="xRides"></div></div>`);
  $('xDrinkList').value = A.lists.drinks;
  $('xDrinkList').addEventListener('input', () => { A.lists.drinks = $('xDrinkList').value; A.saveLists(); pub(); });
  $('xDrinksOn').addEventListener('change', () => { A.H.drinksOn = $('xDrinksOn').checked; pub(); });
  $('xRidesOn').addEventListener('change', () => { A.H.ridesOn = $('xRidesOn').checked; pub(); });
  $('xRidesShow').addEventListener('click', () => show('rides'));
  $('xDrinks').addEventListener('click', (e) => {
    const it = e.target.closest('[data-drink]');
    if(!it) return;
    A.H.drinks = (A.H.drinks || []).filter(d => d.id !== it.dataset.drink); pub();
  });
  $('xRides').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-ride]');
    if(!b) return;
    A.H.rides = (A.H.rides || []).filter(r => r.id !== b.dataset.ride); pub();
  });
  let drinkCount = -1;
  function renderService(){
    $('xDrinksOn').checked = !!A.H.drinksOn; $('xRidesOn').checked = !!A.H.ridesOn;
    const d = A.H.drinks || [];
    if(drinkCount >= 0 && d.length > drinkCount) toast('🍹 Neue Getränke-Bestellung!');
    drinkCount = d.length;
    $('xDrinks').innerHTML = d.map(x => `<div class="item" data-drink="${esc(x.id)}" style="cursor:pointer;"><div class="grow"><b>${esc(x.drink)}</b> für ${esc(x.name)}${x.note ? ' · <span class="muted">' + esc(x.note) + '</span>' : ''}</div><span class="btn small good">✓</span></div>`).join('') || '<div class="muted">Keine offenen Bestellungen.</div>';
    $('xRides').innerHTML = (A.H.rides || []).map(r => `<div class="item"><div class="grow">${r.type === 'offer' ? '🚗 <b>' + esc(r.name) + '</b> fährt nach ' + esc(r.to) + ' · ' + r.seats + ' Plätze frei' : '🙋 <b>' + esc(r.name) + '</b> sucht Mitfahrt nach ' + esc(r.to)}${r.time ? ' · ' + esc(r.time) : ''}</div><button class="btn small" data-ride="${esc(r.id)}">✕</button></div>`).join('') || '<div class="muted">Noch keine Einträge.</div>';
  }

  // ======================================================================
  // Kinderfoto-Raten
  // ======================================================================
  A.addTab('baby', '👶 Kinderfotos', `<div class="card">
    <h2>Kinderfoto-Raten</h2>
    <p class="hint">Gäste schicken ein Kinderfoto von sich (nur du siehst es vorher). Dann fragst du: „Wer ist das?“ – alle raten am Handy, die Person selbst setzt aus.</p>
    <label class="check"><input type="checkbox" id="xBabyOn"> 👶 Kinderfoto-Einsendung am Handy anbieten</label>
    <label class="check"><input type="checkbox" id="xBabyPuzzle" checked> 🧩 Foto als Puzzle nach und nach aufdecken</label>
    <button class="btn primary block" id="xBabyRandom" style="margin-top:12px;">🎲 Zufälliges Kinderfoto fragen</button>
    <div class="photos" id="xBabyList"></div></div>`);
  $('xBabyOn').addEventListener('change', () => { A.H.babyOn = $('xBabyOn').checked; pub(); });
  function babyAsk(b){
    const others = Core.shuffle(A.playersSorted().map(p => p.name).filter(n => Core.nameKey(n) !== Core.nameKey(b.name))).slice(0, 3);
    if(!others.length) return toast('Dafür braucht es mindestens 2 Mitspieler.');
    b.used = true;
    const list = A.H.babies || [];
    A.quizAsk({ type: 'mc', text: 'Wer ist das? 👶', options: [b.name].concat(others), correct: 0, imgId: b.id, puzzle: $('xBabyPuzzle').checked },
      { mode: 'baby', title: 'Kinderfoto-Raten', idx: list.filter(x => x.used).length - 1, total: list.length, excludeName: b.name });
  }
  $('xBabyRandom').addEventListener('click', () => {
    const list = A.H.babies || [];
    const pool = list.filter(b => !b.used);
    if(!list.length) return toast('Noch keine Kinderfotos eingegangen.');
    babyAsk((pool.length ? pool : list)[Math.floor(Math.random() * (pool.length || list.length))]);
  });
  $('xBabyList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-baby]'), del = e.target.closest('button[data-babydel]');
    const list = A.H.babies || [];
    if(del){ A.H.babies = list.filter(x => x.id !== del.dataset.babydel); pub(); return; }
    if(b){ const x = list.find(x => x.id === b.dataset.baby); if(x) babyAsk(x); }
  });
  function renderBaby(){
    $('xBabyOn').checked = !!A.H.babyOn;
    const el = $('xBabyList'), list = A.H.babies || [];
    const sig = list.map(b => b.id + b.used).join(',');
    if(el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = list.map(b => `<div class="photo"><img data-img="${esc(b.id)}" alt=""><div>${b.used ? '✓ ' : ''}${esc(b.name)}</div>
      <button data-babydel="${esc(b.id)}" title="Löschen">✕</button><button data-baby="${esc(b.id)}" style="left:4px; right:auto;">❓</button></div>`).join('') || '<div class="muted">Noch keine Einsendungen.</div>';
    el.querySelectorAll('img[data-img]').forEach(im => A.thumb(im.dataset.img, im));
  }

  // ======================================================================
  // Grüße-Wand: Mosaik, Foto-Challenges, Video, Download
  // ======================================================================
  A.addCard('wall', `
    <h3>Mehr für die Grüße-Wand</h3>
    <label class="lbl" for="xWallMode">Anzeige auf dem Beamer</label>
    <select id="xWallMode"><option value="slides">🖼️ Diashow (ein Gruß nach dem anderen)</option><option value="mosaic">🧩 Mosaik (alle Fotos auf einmal)</option></select>
    <label class="check"><input type="checkbox" id="xPhotochOn"> 📸 Foto-Challenges am Handy anbieten</label>
    <details><summary class="muted" style="cursor:pointer; margin-top:8px;">Foto-Challenges bearbeiten</summary><textarea id="xPhotoch" style="margin-top:8px;"></textarea></details>
    <p class="hint" style="margin-top:10px;">🎥 Gäste können auch kurze Video-Grüße schicken (max. 6 MB, etwa 10–15 Sekunden). Sie laufen auf der Wand mit Ton.</p>
    <button class="btn block" id="xZip">📦 Alle Fotos &amp; Videos als ZIP herunterladen</button>
    <div class="muted" id="xZipStatus" style="font-size:.85rem; margin-top:6px;"></div>`);
  $('xWallMode').addEventListener('change', () => { A.H.wallMode = $('xWallMode').value; pub(); });
  $('xPhotoch').value = sub(A.lists.photoch);
  $('xPhotoch').addEventListener('input', () => { A.lists.photoch = $('xPhotoch').value; A.saveLists(); pub(); });
  $('xPhotochOn').addEventListener('change', () => { A.H.photochOn = $('xPhotochOn').checked; pub(); });
  function loadJSZip(){
    if(window.JSZip) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  $('xZip').addEventListener('click', async () => {
    const st = $('xZipStatus');
    try{
      st.textContent = 'Lade ZIP-Funktion …';
      await loadJSZip();
      const zip = new JSZip();
      const items = A.H.wall.filter(w => w.hasImg || w.hasVideo).map(w => ({ id: w.id, name: 'gruesse/' + w.name }))
        .concat((A.H.babies || []).map(b => ({ id: b.id, name: 'kinderfotos/' + b.name })));
      let n = 0;
      for(const it of items){
        const d = await Core.fileGet(it.id);
        if(!d) continue;
        const m = d.match(/^data:([^;]+);base64,(.*)$/);
        if(!m) continue;
        const ext = (m[1].split('/')[1] || 'bin').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '');
        zip.file(it.name.replace(/[^\wäöüÄÖÜß/ -]/g, '_') + '_' + (++n) + '.' + ext, m[2], { base64: true });
        st.textContent = n + ' Dateien gepackt …';
      }
      if(!n){ st.textContent = 'Keine Fotos auf diesem Gerät gefunden.'; return; }
      const blob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (A.settings.name || 'Party') + '-Fotos.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      st.textContent = n + ' Dateien heruntergeladen ✓';
    }catch(e){
      st.textContent = 'Download hat nicht geklappt (Internet nötig für die ZIP-Funktion).';
    }
  });

  // ======================================================================
  // Rückblick
  // ======================================================================
  A.addTab('recap', '📊 Rückblick', `<div class="card">
    <h2>Rückblick des Abends</h2>
    <p class="hint">Sammelt die Highlights: Rangliste, Rekorde aus den Duellen, meistgenanntes Wort, Grüße, Wunschliste und mehr – als Show zum Abschluss.</p>
    <button class="btn primary block" id="xRecap">📊 Rückblick erstellen &amp; zeigen</button>
    <div class="live" id="xRecapLive"></div></div>`);
  $('xRecap').addEventListener('click', () => { A.H.recap = buildRecap(); show('recap'); });
  function buildRecap(){
    const S = A.H, cards = [];
    const top = A.playersSorted().slice(0, 3);
    if(top.length) cards.push({ i: '🏆', l: 'Sieger des Abends', v: top[0].name, s: top.map((p, k) => ['🥇', '🥈', '🥉'][k] + ' ' + p.name + ' (' + p.score + ')').join('  ') });
    cards.push({ i: '🎉', l: 'Mitspieler', v: String(Object.keys(S.players).length), s: 'am Handy dabei' });
    const imgs = S.wall.filter(w => w.hasImg).length, vids = S.wall.filter(w => w.hasVideo).length;
    if(S.wall.length) cards.push({ i: '💌', l: 'Grüße an der Wand', v: String(S.wall.length), s: imgs + (imgs === 1 ? ' Foto' : ' Fotos') + (vids ? ', ' + vids + (vids === 1 ? ' Video' : ' Videos') : '') });
    if(S.stats && S.stats.questions) cards.push({ i: '❓', l: 'Quizfragen', v: String(S.stats.questions), s: 'gestellt und beantwortet' });
    Object.entries(S.records || {}).forEach(([k, r]) => {
      const D = Core.DUEL[k];
      if(D) cards.push({ i: D.icon, l: 'Rekord ' + D.name, v: r.name, s: Core.fmtDuel(k, r.v) });
    });
    if(S.cloud){
      const cnt = {};
      Object.values(S.cloud.words).forEach(list => list.forEach(k => { if(!S.cloud.hidden.includes(k)) cnt[k] = (cnt[k] || 0) + 1; }));
      const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
      if(best) cards.push({ i: '☁️', l: 'Wort des Abends', v: S.cloud.disp[best[0]] || best[0], s: best[1] + '× genannt' });
    }
    const w = A.wishes.filter(t => t && t.title);
    if(w.length){
      const byGuest = {}, byArtist = {};
      w.forEach(t => { byGuest[t.guestName] = (byGuest[t.guestName] || 0) + 1; if(t.artist) byArtist[t.artist] = (byArtist[t.artist] || 0) + 1; });
      const g = Object.entries(byGuest).sort((a, b) => b[1] - a[1])[0];
      const ar = Object.entries(byArtist).sort((a, b) => b[1] - a[1])[0];
      cards.push({ i: '🎶', l: 'Songwünsche', v: String(w.length), s: (g ? 'die meisten von ' + g[0] : '') + (ar && ar[1] > 1 ? ' · beliebt: ' + ar[0] : '') });
    }
    if(S.bingo && S.bingo.winners.length) cards.push({ i: '🎯', l: 'Bingo-König', v: A.playerName(S.bingo.winners[0].pid), s: 'als Erstes eine volle Reihe' });
    if(S.lotto && S.lotto.draws.length) cards.push({ i: '🎟️', l: 'Glückspilz', v: A.playerName(S.lotto.draws[0].pid), s: 'Los ' + S.lotto.draws[0].n });
    return { id: Core.uid('r_'), cards };
  }

  // ======================================================================
  // Eingaben von den Handys
  // ======================================================================
  hooks.input.push((name, d) => {
    const S = A.H;
    if(name === 'table'){
      if(!S.players[d.pid] || !(A.settings.tables || []).includes(d.table)) return true;
      S.players[d.pid].table = d.table; pub(); return true;
    }
    if(name === 'text'){
      const t = S.text;
      if(!t || !t.open || d.id !== t.id || !S.players[d.pid]) return true;
      const text = String(d.text || '').trim().slice(0, 280);
      if(!text || t.items.filter(x => x.pid === d.pid).length >= t.max || t.items.some(x => x.cid === d.cid)) return true;
      t.items.push({ id: Core.uid('ti_'), cid: d.cid, pid: d.pid, name: A.playerName(d.pid), text, ts: Date.now() });
      pub(); return true;
    }
    if(name === 'slf'){
      const s = S.slf;
      if(!s || s.phase !== 'run' || d.id !== s.id || !S.players[d.pid] || Date.now() > s.endsAt + 2500 || !Array.isArray(d.answers)) return true;
      s.answers[d.pid] = s.cats.map((_, i) => String(d.answers[i] || '').trim().slice(0, 30));
      pub(); return true;
    }
    if(name === 'bingo'){
      const g = S.bingo;
      if(!g || d.id !== g.id || !S.players[d.pid] || g.winners.some(w => w.pid === d.pid)) return true;
      const card = Core.bingoCard(g.terms.length, g.id + '|' + d.pid);
      const ok = Core.bingoLines().some(L => L.every(c => card[c] === null || g.called.includes(card[c])));
      if(!ok) return true;
      const pts = [100, 60, 30][g.winners.length] || 10;
      g.winners.push({ pid: d.pid, pts, ts: Date.now() });
      A.addPoints(d.pid, pts);
      toast('🎯 BINGO von ' + A.playerName(d.pid) + '!');
      pub(); return true;
    }
    if(name === 'drink'){
      if(!S.drinksOn || !S.players[d.pid]) return true;
      S.drinks = S.drinks || [];
      if(S.drinks.some(x => x.id === d.id)) return true;
      S.drinks.push({ id: String(d.id).slice(0, 40), name: A.playerName(d.pid), drink: String(d.drink || '').slice(0, 40), note: String(d.note || '').slice(0, 80), ts: Date.now() });
      pub(); return true;
    }
    if(name === 'ride'){
      if(!S.ridesOn || !S.players[d.pid]) return true;
      S.rides = S.rides || [];
      if(d.del){ S.rides = S.rides.filter(r => !(r.id === d.del && r.pid === d.pid)); pub(); return true; }
      if(S.rides.some(x => x.id === d.id)) return true;
      const to = String(d.to || '').trim().slice(0, 40);
      if(!to) return true;
      S.rides.push({ id: String(d.id).slice(0, 40), pid: d.pid, name: A.playerName(d.pid), type: d.type === 'offer' ? 'offer' : 'need', to, seats: Math.max(1, Math.min(8, parseInt(d.seats, 10) || 1)), time: String(d.time || '').slice(0, 20), ts: Date.now() });
      pub(); return true;
    }
    if(name === 'baby'){
      if(!S.babyOn || !S.players[d.pid] || !d.id) return true;
      S.babies = S.babies || [];
      if(S.babies.some(b => b.id === d.id)) return true;
      S.babies = S.babies.filter(b => b.pid !== d.pid); // ein Foto pro Person, das neueste zählt
      S.babies.push({ id: String(d.id).slice(0, 40), pid: d.pid, name: A.playerName(d.pid), ts: Date.now(), used: false });
      pub(); return true;
    }
    return false;
  });

  // ======================================================================
  // Öffentlicher Spielstand
  // ======================================================================
  hooks.state.push(() => {
    const S = A.H;
    if(S.lotto) lottoAssign();
    const out = {
      vip: S.vip && S.players[S.vip] ? { pid: S.vip, name: A.playerName(S.vip) } : null,
      program: programList(),
      ticker: S.ticker && S.ticker.on ? S.ticker : null,
      features: {
        drinks: S.drinksOn ? lines(A.lists.drinks) : null,
        rides: !!S.ridesOn,
        baby: !!S.babyOn,
        photoch: S.photochOn ? lines(sub(A.lists.photoch)) : null
      },
      rides: S.ridesOn || S.view === 'rides' ? (S.rides || []).map(r => ({ id: r.id, pid: r.pid, name: r.name, type: r.type, to: r.to, seats: r.seats, time: r.time })) : [],
      text: S.text ? {
        id: S.text.id, prompt: S.text.prompt, mode: S.text.mode, max: S.text.max, open: S.text.open,
        items: S.text.items.filter(x => !x.hidden).slice(-80).map(x => ({ id: x.id, name: x.name, text: x.text })),
        mine: S.text.items.reduce((m, x) => { m[x.pid] = (m[x.pid] || 0) + 1; return m; }, {})
      } : null,
      bingo: S.bingo ? { id: S.bingo.id, terms: S.bingo.terms, called: S.bingo.called, winners: S.bingo.winners.map(w => ({ pid: w.pid, name: A.playerName(w.pid), pts: w.pts })) } : null,
      lotto: S.lotto ? { id: S.lotto.id, tickets: S.lotto.tickets, draws: S.lotto.draws.map(x => ({ id: x.id, pid: x.pid, name: A.playerName(x.pid), n: x.n, prize: x.prize, pts: x.pts })) } : null,
      pairs: S.pairs ? { id: S.pairs.id, groups: S.pairs.groups.map(g => g.map(pid => ({ pid, name: A.playerName(pid) }))) } : null,
      wolf: S.wolf ? { id: S.wolf.id, roles: S.wolf.roles, dead: S.wolf.dead, night: S.wolf.night, reveal: S.wolf.reveal,
        names: Object.keys(S.wolf.roles).reduce((m, pid) => { m[pid] = A.playerName(pid); return m; }, {}) } : null,
      show: S.show || null,
      recap: S.recap || null,
      tableScores: tableScores()
    };
    const s = S.slf;
    if(s){
      const now = Date.now();
      out.slf = { id: s.id, letter: s.letter, cats: s.cats, phase: s.phase, startIn: s.startsAt - now, left: Math.max(0, s.endsAt - now), count: Object.keys(s.answers).length };
      if(s.phase !== 'run'){
        out.slf.review = slfGroups().map(list => list.map(g => ({ w: g.w, n: g.pids.length, ok: g.ok, names: g.pids.map(A.playerName) })));
        out.slf.mine = s.answers;
        out.slf.points = s.points;
      }
    }
    return out;
  });
  function tableScores(){
    const T = A.settings.tables || [];
    if(!T.length) return null;
    const sums = T.map(t => ({ t, score: 0, n: 0 }));
    Object.values(A.H.players).forEach(p => { const i = T.indexOf(p.table); if(i >= 0){ sums[i].score += p.score || 0; sums[i].n++; } });
    return sums.sort((a, b) => b.score - a.score);
  }

  // ======================================================================
  // Darstellung & Start
  // ======================================================================
  hooks.render.push(() => {
    renderText(); renderSlf(); renderBingo(); renderZufall(); renderWolf(); renderShowList(); renderService(); renderBaby();
    playerOptions($('xVip'), true);
    $('xVip').value = A.H.vip || '';
    $('xWallMode').value = A.H.wallMode || 'slides';
    $('xPhotochOn').checked = !!A.H.photochOn;
    const t = A.H.ticker || {};
    $('xTickOn').checked = !!t.on;
    if(document.activeElement !== $('xTickText')) $('xTickText').value = t.text || '';
    const R = A.H.recap;
    $('xRecapLive').innerHTML = R ? R.cards.map(c => `<div>${c.i} <b>${esc(c.l)}:</b> ${esc(c.v)} <span class="muted">${esc(c.s || '')}</span></div>`).join('') + `<div class="muted">${live('recap').replace(' · ', '')}</div>` : '';
  });
  hooks.init.push(() => {
    $('xTables').value = (A.settings.tables || []).join('\n');
    $('xTextPreset').dispatchEvent(new Event('change'));
  });
});
