/* MENPHIS — Minigames: 5 jogos rápidos (sem conta). Recordes salvos só neste aparelho; não dão XP nem tarjas. */
(function(){
'use strict';
const $ = (s,r=document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const key = () => (location.hash.replace(/^#\/?/, '') || '').split('?')[0];
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const best = id => { try { return +(JSON.parse(localStorage.getItem('menphis-mg') || '{}')[id] || 0); } catch(e){ return 0; } };
const saveBest = (id, v) => { try { const o = JSON.parse(localStorage.getItem('menphis-mg') || '{}'); o[id] = v; localStorage.setItem('menphis-mg', JSON.stringify(o)); } catch(e){} };
window.MENPHIS_MG = true; window.MENPHIS_MG_TEST = {};
let cleanup = null, current = null;

/* ================= 1) Memória das Runas ================= */
function memoria(st, api){
  const syms = ['🔥', '💧', '🌪️', '🪨', '⚡', '🌙', '☀️', '❄️'], cards = shuffle(syms.concat(syms));
  let first = null, lock = false, moves = 0, found = 0; const t0 = Date.now();
  st.innerHTML = '<div class="mg-mem">' + cards.map((s, i) => '<button class="mg-c" data-i="' + i + '" aria-label="Carta"><span class="f">ᚱ</span><span class="b">' + s + '</span></button>').join('') + '</div>';
  const tick = () => api.info('Jogadas: <b>' + moves + '</b> · Tempo: <b>' + Math.floor((Date.now() - t0) / 1000) + 's</b> · Pares: <b>' + found + '/8</b>');
  const timer = setInterval(tick, 500); tick();
  st.onclick = e => {
    const b = e.target.closest('.mg-c'); if(!b || lock || b.classList.contains('open') || b.classList.contains('ok')) return;
    b.classList.add('open'); if(first == null){ first = b; return; }
    moves++; const a = first;
    if(cards[a.dataset.i] === cards[b.dataset.i]){ a.classList.add('ok'); b.classList.add('ok'); first = null; found++; tick();
      if(found === 8){ clearInterval(timer); const sec = Math.floor((Date.now() - t0) / 1000); api.end(Math.max(50, 1000 - moves * 25 - sec * 6), 'Você encontrou todos os pares em ' + moves + ' jogadas e ' + sec + 's.'); } }
    else { lock = true; setTimeout(() => { a.classList.remove('open'); b.classList.remove('open'); first = null; lock = false; }, 750); }
    tick();
  };
  return () => clearInterval(timer);
}

/* ================= 2) Quiz de Quanti (perguntas geradas) ================= */
const STATS = [['strength', 'Força'], ['speed', 'Velocidade'], ['intelligence', 'Inteligência'], ['magic_capacity', 'Capacidade de Mana'], ['physical_resistance', 'Resistência Física'], ['magic_resistance', 'Resistência Mágica'], ['weapon_mastery', 'Maestria com Armas']];
function genQ(){
  const names = Object.keys(CLANS), t = Math.random();
  if(t < .32){                                                       // qual clã tem o maior atributo (entre 4)
    for(let tries = 0; tries < 40; tries++){
      const [k, lb] = pick(STATS), sel = []; const seen = new Set();
      shuffle(names).forEach(n => { const v = CLANS[n][k]; if(typeof v === 'number' && !seen.has(v) && sel.length < 4){ seen.add(v); sel.push(n); } });
      if(sel.length === 4){ const win = sel.reduce((a, b) => CLANS[a][k] >= CLANS[b][k] ? a : b); return {q: 'Entre estes clãs, qual tem a maior ' + lb + ' base?', opts: sel, ans: win, why: win + ' tem ' + CLANS[win][k] + ' de ' + lb + '.'}; }
    }
  }
  if(t < .52){                                                       // valor base de um atributo
    const n = pick(names), [k, lb] = pick(STATS), v = CLANS[n][k];
    if(typeof v === 'number'){ const set = new Set([v]); while(set.size < 4) set.add(Math.max(0, v + (rnd(13) - 6) * 5)); return {q: 'Qual é a ' + lb + ' base do clã ' + n + '?', opts: shuffle([...set]).map(String), ans: String(v), why: n + ' tem ' + v + ' de ' + lb + '.'}; }
  }
  if(t < .66){                                                       // clã pelo ícone
    const seen = new Set(), sel = []; shuffle(names).forEach(n => { if(!seen.has(CLANS[n].icon) && sel.length < 4){ seen.add(CLANS[n].icon); sel.push(n); } });
    const a = pick(sel); return {q: 'Qual clã é representado por ' + CLANS[a].icon + '?', opts: sel, ans: a, why: 'O ícone de ' + a + ' é ' + CLANS[a].icon + '.'};
  }
  if(t < .83){                                                       // fórmula de mana
    const cap = (2 + rnd(11)) * 10, bonus = pick([0, 75, 150]), ans = 150 + bonus + Math.floor(cap / 10) * 25; const set = new Set([ans]); [25, -25, 50, -50, 75].forEach(d => { if(set.size < 4 && ans + d > 0) set.add(ans + d); });
    return {q: 'Mana máxima = 150 + bônus de casta + 25 a cada 10 de Capacidade de Mana. Com Capacidade ' + cap + ' e casta de bônus +' + bonus + ', quanta mana?', opts: shuffle([...set]).map(String), ans: String(ans), why: '150 + ' + bonus + ' + ' + Math.floor(cap / 10) + '×25 = ' + ans + '.'};
  }
  const rf = (1 + rnd(10)) * 10, rm = (1 + rnd(10)) * 10, ans = 100 + Math.floor((rf + rm) / 10) * 25; const set = new Set([ans]); [25, -25, 50, -50, 75].forEach(d => { if(set.size < 4 && ans + d > 0) set.add(ans + d); });
  return {q: 'EP máximo = 100 + 25 a cada 10 pontos somados de Resistência Física e Mágica. Com Res. Física ' + rf + ' e Res. Mágica ' + rm + ', qual o EP?', opts: shuffle([...set]).map(String), ans: String(ans), why: '100 + ' + Math.floor((rf + rm) / 10) + '×25 = ' + ans + '.'};
}
window.MENPHIS_MG_TEST.genQ = genQ;
function quiz(st, api){
  let n = 0, hits = 0, dead = false;
  const next = () => {
    if(dead) return; if(n >= 10){ api.end(hits * 100, 'Você acertou ' + hits + ' de 10 perguntas.'); return; }
    const q = genQ(); n++; api.info('Pergunta <b>' + n + '/10</b> · Acertos: <b>' + hits + '</b>');
    st.innerHTML = '<div class="mg-q"><p>' + esc(q.q) + '</p><div class="mg-opts">' + q.opts.map(o => '<button class="mg-opt" data-v="' + esc(o) + '">' + esc(o) + '</button>').join('') + '</div><div class="mg-why"></div></div>';
    st.onclick = async e => { const b = e.target.closest('.mg-opt'); if(!b || st.dataset.lock) return; st.dataset.lock = 1; const ok = b.dataset.v === q.ans; if(ok) hits++;
      $$('.mg-opt', st).forEach(x => { x.disabled = true; if(x.dataset.v === q.ans) x.classList.add('good'); }); if(!ok) b.classList.add('bad'); $('.mg-why', st).textContent = (ok ? '✅ Certo! ' : '❌ Errou. ') + q.why;
      await sleep(1500); delete st.dataset.lock; next(); };
  };
  delete st.dataset.lock; next(); return () => { dead = true; delete st.dataset.lock; };
}

/* ================= 3) Caça aos Goblins ================= */
function goblins(st, api){
  const holes = 12; let score = 0, left = 30, alive = true; const timers = [];
  st.innerHTML = '<div class="mg-grid">' + Array.from({length: holes}, () => '<button class="mg-hole" aria-label="Buraco"><span></span></button>').join('') + '</div><p class="tiny muted" style="text-align:center;margin-top:10px">Toque nos 👺 (+1). Cuidado com as 🧚 (−2).</p>';
  const hs = $$('.mg-hole', st), info = () => api.info('Tempo: <b>' + left + 's</b> · Pontos: <b>' + score + '</b>');
  const spawn = () => { if(!alive) return; const free = hs.filter(h => !h.dataset.k); if(free.length){ const h = pick(free), f = Math.random() < .2; h.dataset.k = f ? 'f' : 'g'; h.firstChild.textContent = f ? '🧚' : '👺'; h.classList.add('up');
    timers.push(setTimeout(() => { h.classList.remove('up'); delete h.dataset.k; }, Math.max(450, 950 - (30 - left) * 14))); } timers.push(setTimeout(spawn, Math.max(260, 620 - (30 - left) * 10))); };
  st.onclick = e => { const h = e.target.closest('.mg-hole'); if(!h || !h.dataset.k || !alive) return; score += h.dataset.k === 'g' ? 1 : -2; h.classList.remove('up'); h.classList.add(h.dataset.k === 'g' ? 'hit' : 'oops'); setTimeout(() => h.classList.remove('hit', 'oops'), 260); delete h.dataset.k; info(); };
  const clock = setInterval(() => { left--; info(); if(left <= 0){ alive = false; clearInterval(clock); timers.forEach(clearTimeout); api.end(Math.max(0, score), 'Você fez ' + Math.max(0, score) + ' pontos em 30 segundos.'); } }, 1000);
  info(); spawn();
  return () => { alive = false; clearInterval(clock); timers.forEach(clearTimeout); };
}

/* ================= 4) Duelo de Dados ================= */
const FACE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], d6 = () => 1 + rnd(6);
function dados(st, api){
  let pw = 0, aw = 0, rerolls = 2, mine = null, ai = null, busy = false, dead = false, round = 0;
  const show = (reveal) => {
    api.info('Você <b>' + pw + '</b> × <b>' + aw + '</b> Mestre Sombrio · Rerrolagens: <b>' + rerolls + '</b>');
    st.innerHTML = '<div class="mg-duel"><div class="mg-side"><small>Você</small><div class="mg-dice">' + (mine ? mine.map(v => '<span>' + FACE[v - 1] + '</span>').join('') : '<span>🎲</span><span>🎲</span>') + '</div><b>' + (mine ? mine[0] + mine[1] : '') + '</b></div><div class="mg-vs">VS</div>' +
      '<div class="mg-side"><small>Mestre Sombrio</small><div class="mg-dice">' + (ai ? (reveal ? ai.map(v => '<span>' + FACE[v - 1] + '</span>').join('') : '<span>❔</span><span>❔</span>') : '<span>🎲</span><span>🎲</span>') + '</div><b>' + (ai && reveal ? ai[0] + ai[1] : '') + '</b></div></div>' +
      '<div class="mg-actions">' + (mine && !busy ? '<button class="btn btn-primary" id="mgKeep">Manter (' + (mine[0] + mine[1]) + ')</button><button class="btn" id="mgRe"' + (rerolls ? '' : ' disabled') + '>🔁 Rolar de novo</button>' : (!busy ? '<button class="btn btn-primary" id="mgRoll">🎲 Rolar dados</button>' : '')) + '</div><p class="mg-msg" id="mgMsg"></p>';
  };
  const msg = t => { const m = $('#mgMsg'); if(m) m.textContent = t; };
  const resolve = async () => {
    busy = true; ai = [d6(), d6()]; show(true); await sleep(600); if(dead) return; const a = ai[0] + ai[1], p = mine[0] + mine[1]; round++;
    if(p > a){ pw++; msg('✅ Você venceu a rodada ' + round + '! (' + p + ' × ' + a + ')'); } else if(a > p){ aw++; msg('❌ O Mestre Sombrio venceu a rodada ' + round + '. (' + p + ' × ' + a + ')'); } else msg('🤝 Empate (' + p + ' × ' + a + ').');
    api.info('Você <b>' + pw + '</b> × <b>' + aw + '</b> Mestre Sombrio · Rerrolagens: <b>' + rerolls + '</b>'); await sleep(1400); if(dead) return;
    if(pw >= 3 || aw >= 3){ const win = pw > aw; api.end(win ? 100 + (pw - aw) * 25 : 0, win ? 'Vitória por ' + pw + ' a ' + aw + '!' : 'Derrota por ' + aw + ' a ' + pw + '. Tente de novo!'); return; }
    mine = null; ai = null; busy = false; show(false);
  };
  st.onclick = e => { if(busy) return; if(e.target.closest('#mgRoll')){ mine = [d6(), d6()]; ai = [0, 0]; show(false); }
    else if(e.target.closest('#mgRe') && rerolls){ rerolls--; mine = [d6(), d6()]; show(false); } else if(e.target.closest('#mgKeep')) resolve(); };
  show(false); return () => { dead = true; };
}

/* ================= 5) Espada, Magia e Escudo ================= */
function elemento(st, api){
  const OP = [['espada', '⚔️', 'Espada'], ['magia', '✨', 'Magia'], ['escudo', '🛡️', 'Escudo']], BEATS = {espada: 'magia', magia: 'escudo', escudo: 'espada'}; let pw = 0, aw = 0, busy = false, dead = false, round = 0;
  const draw = (mid) => { api.info('Você <b>' + pw + '</b> × <b>' + aw + '</b> Mestre Sombrio · primeiro a 3'); st.innerHTML = '<div class="mg-duel"><div class="mg-side"><small>Você</small><div class="mg-dice big"><span>' + (mid ? mid[0] : '❔') + '</span></div></div><div class="mg-vs">VS</div><div class="mg-side"><small>Mestre Sombrio</small><div class="mg-dice big"><span>' + (mid ? mid[1] : '❔') + '</span></div></div></div><p class="tiny muted" style="text-align:center">Espada vence Magia · Magia vence Escudo · Escudo vence Espada</p><div class="mg-actions">' + OP.map(o => '<button class="btn mg-pick" data-k="' + o[0] + '"' + (busy ? ' disabled' : '') + '>' + o[1] + ' ' + o[2] + '</button>').join('') + '</div><p class="mg-msg" id="mgMsg"></p>'; };
  st.onclick = async e => { const b = e.target.closest('.mg-pick'); if(!b || busy) return; busy = true; const me = b.dataset.k, ia = pick(OP)[0], ic = k => OP.find(o => o[0] === k)[1]; round++; draw([ic(me), ic(ia)]);
    let m; if(me === ia) m = '🤝 Empate!'; else if(BEATS[me] === ia){ pw++; m = '✅ Você venceu a rodada ' + round + '!'; } else { aw++; m = '❌ O Mestre Sombrio venceu a rodada ' + round + '.'; }
    const mm = $('#mgMsg'); if(mm) mm.textContent = m; api.info('Você <b>' + pw + '</b> × <b>' + aw + '</b> Mestre Sombrio · primeiro a 3'); await sleep(1300); if(dead) return;
    if(pw >= 3 || aw >= 3){ const win = pw > aw; api.end(win ? 100 + (pw - aw) * 25 : 0, win ? 'Vitória por ' + pw + ' a ' + aw + '!' : 'Derrota por ' + aw + ' a ' + pw + '. Tente de novo!'); return; } busy = false; draw(null); };
  draw(null); return () => { dead = true; };
}

/* ================= menu e execução ================= */
const GAMES = [
  {id: 'memoria', icon: '🧩', title: 'Memória das Runas', desc: 'Encontre os 8 pares de runas elementais com o mínimo de jogadas e de tempo.', g: ['#7c3aed', '#1a0b33'], run: memoria, unit: 'pts'},
  {id: 'quiz', icon: '🧠', title: 'Quiz de Quanti', desc: '10 perguntas geradas na hora com os clãs e as fórmulas do livro. Nunca repete.', g: ['#0f766e', '#04201d'], run: quiz, unit: 'pts'},
  {id: 'goblins', icon: '👺', title: 'Caça aos Goblins', desc: 'Acerte os goblins em 30 segundos e não toque nas fadas!', g: ['#15803d', '#04210f'], run: goblins, unit: 'pts'},
  {id: 'dados', icon: '🎲', title: 'Duelo de Dados', desc: 'Dois dados contra o Mestre Sombrio. Você pode rerrolar 2 vezes. Primeiro a 3 vence.', g: ['#b20710', '#2a0507'], run: dados, unit: 'pts'},
  {id: 'elemento', icon: '⚔️', title: 'Espada, Magia e Escudo', desc: 'Leia o Mestre Sombrio e vença 3 rodadas antes dele.', g: ['#1d4ed8', '#07122e'], run: elemento, unit: 'pts'}
];
function home(){
  const h = $('#mgHome'); if(!h) return;
  h.innerHTML = '<div class="mg-cards">' + GAMES.map(g => '<button class="mg-card" data-g="' + g.id + '" style="--g1:' + g.g[0] + ';--g2:' + g.g[1] + '"><div class="mg-ic">' + g.icon + '</div><div class="mg-tx"><b>' + esc(g.title) + '</b><small>' + esc(g.desc) + '</small><span class="mg-rec">🏆 Recorde: ' + (best(g.id) || '—') + '</span></div><span class="mg-play">▶ Jogar</span></button>').join('') + '</div>';
}
function stop(){ if(cleanup){ try { cleanup(); } catch(e){} } cleanup = null; const st = $('#mgStage'); if(st){ st.onclick = null; st.innerHTML = ''; delete st.dataset.lock; } }
function menu(){ stop(); current = null; $('#mgPlay').style.display = 'none'; $('#mgHome').style.display = ''; $('#mgResult').style.display = 'none'; home(); }
function play(id){
  const g = GAMES.find(x => x.id === id); if(!g) return; stop(); current = g;
  $('#mgHome').style.display = 'none'; $('#mgPlay').style.display = ''; $('#mgResult').style.display = 'none'; $('#mgStage').style.display = ''; $('#mgTitle').textContent = g.icon + ' ' + g.title; $('#mgInfo').innerHTML = '';
  const api = {info: h => { $('#mgInfo').innerHTML = h; }, end: (score, text) => {
    const old = best(g.id), rec = score > old; if(rec) saveBest(g.id, score); cleanup = null;
    $('#mgStage').style.display = 'none'; const r = $('#mgResult'); r.style.display = '';
    r.innerHTML = '<h3>' + (score > 0 ? '🏁 Fim de jogo' : '💀 Fim de jogo') + '</h3><div class="mg-score">' + score + ' <small>pts</small></div><p>' + esc(text) + '</p>' + (rec && score > 0 ? '<p class="mg-newrec">🏆 Novo recorde!</p>' : '<p class="tiny muted">Recorde: ' + Math.max(old, score) + '</p>') + '<div class="mg-actions"><button class="btn btn-primary" id="mgAgain" type="button">🔁 Jogar de novo</button><button class="btn" id="mgMenu" type="button">Outros jogos</button></div>'; }};
  cleanup = g.run($('#mgStage'), api);
}
document.addEventListener('click', e => {
  if(!$('#view-minigames') || key() !== 'minigames') return;
  const c = e.target.closest('.mg-card'); if(c) return play(c.dataset.g);
  if(e.target.closest('#mgBack') || e.target.closest('#mgMenu')) return menu();
  if(e.target.closest('#mgAgain') && current) return play(current.id);
});
function route(){ if(key() === 'minigames') menu(); else stop(); }
window.addEventListener('hashchange', route); document.addEventListener('DOMContentLoaded', route); if(document.readyState !== 'loading') route();
})();
