// 寫筆順、小測驗、紀錄

// ---------- 寫筆順 ----------
const WM = { watch: ['看示範', '看紅筆怎麼寫，看完換你寫。'], trace: ['描紅', '照著淡淡的字，一筆一筆寫。寫錯筆順或方向會馬上告訴你。'], blind: ['默寫', '格子裡沒有提示，靠記憶寫。同一筆錯兩次才會示範。'] };
const wG = new Glyph($('wG'));
let W = null, pen = false, allRun = 0;
const STAR = '<path d="M12 3l2.700 5.800 6.300.700-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.700z"/>';
const stars = n => `<span class="stars" role="img" aria-label="${n} 顆星">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'f' : ''}">${STAR}</svg>`).join('')}</span>`;
const msg = h => $('wMsg').innerHTML = h;
let AC; function beep(f, t = .09, ty = 'sine', w = 0) {
  if (!S.snd) return; try { AC ||= new (window.AudioContext || webkitAudioContext)(); AC.resume(); const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + w; o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(.13, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + t); } catch {}
}
const chime = () => [523, 659, 784].forEach((f, i) => beep(f, .22, 'sine', i * .1));
async function write(i = S.at, keepAll) {
  if (!keepAll) allRun++;
  S.at = (i + R.length) % R.length; save(); const r = R[S.at], at = S.at;
  strip($('wStrip'), S.at, i => write(i));
  $('wC').textContent = S.wm === 'blind' && !r.zy ? '？' : r.c; $('wZ').outerHTML = zy(r.z).replace('<span class="zy"', '<span class="zy" id="wZ"'); $('wN').textContent = '';
  $('wMode').innerHTML = Object.entries(WM).map(([k, [n]]) => `<button data-m="${k}" aria-pressed="${k === S.wm}">${n}</button>`).join(''); $('wTip').textContent = WM[S.wm][1]; $('oSnd').checked = S.snd;
  if (S.wm === 'blind' && !r.zy) { $('wStrip').children[S.at].textContent = '？'; }
  W = null; $('wG').innerHTML = GRID; msg('');
  const st = await strokes(r.c).catch(() => undefined); if (at !== S.at || R[at] !== r || S.tab !== 'write') return;
  if (st === undefined) return msg('筆順沒有載入，請檢查網路後再試一次。');
  if (!st) { wG.set(r.c, null); return msg('這個字目前沒有筆順資料，先練下一個字吧。'); }
  start(r, st); if (S.wm === 'watch' && !keepAll) demo();
}
function start(r, st) {
  wG.set(r.c, st, S.wm !== 'blind'); W = { r, st, i: 0, miss: 0, bad: 0, helped: false, done: false }; ink = null; count();
  msg(S.wm === 'blind' ? `${r.zy ? '' : r.w[0] ? word(r.w[0][0].replaceAll(r.c, '□'), r.w[0][1]) + '　' : ''}從第一筆開始寫` : '從第一筆開始寫');
}
const count = () => W && ($('wN').textContent = `${Math.min(W.i + 1, W.st.length)} / ${W.st.length} 畫`);
async function demo() {
  if (!W) return; const w = W, st = W.st; w.lock = true; msg('仔細看筆順'); if (S.wm === 'blind') w.helped = true;
  const ok = await wG.play(); if (W !== w || !ok) return; await new Promise(r => setTimeout(r, 500)); if (W !== w) return;
  start(w.r, st); W.helped = w.helped; msg('換你寫寫看');
}
const pos = e => { const m = $('wG').getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
let ink = null;
$('wG').addEventListener('pointerdown', e => {
  if (e.pointerType === 'pen') pen = true; if (pen && e.pointerType === 'touch') return;   // 用觸控筆時忽略手掌
  if (!W || W.done || W.lock || ink) return; e.preventDefault(); $('wG').setPointerCapture(e.pointerId);
  ink = { id: e.pointerId, p: [pos(e)], el: mk('polyline', { fill: 'none', stroke: 'var(--red)', 'stroke-width': 88, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, wG.top) };
});
$('wG').addEventListener('pointermove', e => {
  if (!ink || e.pointerId !== ink.id) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = pos(c), q = ink.p.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 12) ink.p.push(p); }
  ink.el.setAttribute('points', ink.p.join(' '));
});
const up = e => { if (!ink || e.pointerId !== ink.id) return; const k = ink; ink = null; k.el.remove(); if (e.type === 'pointerup' && W && !W.done && !W.lock) judge(k.p); };
$('wG').addEventListener('pointerup', up); $('wG').addEventListener('pointercancel', up);

// 把一筆等距取樣成 n 點，和標準中線比位置、方向、長度
function sample(p, n = 20) {
  const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = d.at(-1), o = []; let j = 0; for (let i = 0; i < n; i++) { const t = L * i / (n - 1); while (j < p.length - 2 && d[j + 1] < t) j++; const s = p.length < 2 ? 0 : (t - d[j]) / ((d[j + 1] - d[j]) || 1), a = p[j], b = p[j + 1] || a; o.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); }
  o.len = L; return o;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function score(user, m) {   // 越小越像；Infinity＝不像
  const u = sample(user), s = sample(m), dir = (p, i, j) => [p[j][0] - p[i][0], p[j][1] - p[i][1]], cos = (a, b) => (a[0] * b[0] + a[1] * b[1]) / ((Math.hypot(...a) * Math.hypot(...b)) || 1);
  const avg = u.reduce((t, p, i) => t + dist(p, s[i]), 0) / u.length, short = s.len < 420, ratio = u.len / (s.len || 1);
  if (u.len < 40) return Infinity;
  const c = cos(dir(u, 0, 19), dir(s, 0, 19)), c1 = cos(dir(u, 0, 9), dir(s, 0, 9)), c2 = cos(dir(u, 10, 19), dir(s, 10, 19));
  if (ratio < (short ? .25 : .45) || ratio > (short ? 4 : 2)) return Infinity;
  if (c < (short ? .2 : .55) || (!short && (c1 < .1 || c2 < -.1))) return Infinity;
  if (avg > 330 || dist(u[0], s[0]) > 520 || dist(u[19], s[19]) > 560) return Infinity;
  return avg + (1 - c) * 150;
}
async function judge(p) {
  const w = W, s = score(p, w.st[w.i].m), left = w.st.map((x, i) => i > w.i ? score(p, x.m) : Infinity), k = left.indexOf(Math.min(...left));
  if (s < Infinity && s <= left[k] + 90) {
    wG.fill(w.i++); w.miss = 0; beep(440 + w.i * 18, .07, 'triangle');
    if (w.i < w.st.length) { count(); return msg(''); }
    w.done = true; const n = w.helped || w.bad > 2 ? 1 : w.bad ? 2 : 3; $('wC').textContent = w.r.c; chime(); mark(w.r.c, n > 1, n);
    return msg(`${stars(n)}　${n === 3 ? '筆順全對' : n === 2 ? `錯 ${w.bad} 次，再寫一次拿三顆星` : '多看一次示範再試試'}`);
  }
  w.miss++; w.bad++; beep(170, .16, 'square');
  const rev = score([...p].reverse(), w.st[w.i].m) < Infinity;
  if (rev) msg(`方向反了，第 ${w.i + 1} 筆${way(w.st[w.i].m)}`); else if (left[k] < Infinity) msg(`這是第 ${k + 1} 筆，要先寫第 ${w.i + 1} 筆`); else msg(`再試一次第 ${w.i + 1} 筆`);
  if (w.miss >= 2 || S.wm !== 'blind') { w.lock = true; await wG.stroke(w.i, 'var(--red)', false); if (W === w) w.lock = false; }
}
const way = m => { const a = m[0], b = m.at(-1), x = b[0] - a[0], y = b[1] - a[1]; return Math.abs(x) > 1.8 * Math.abs(y) ? (x > 0 ? '從左往右' : '從右往左') : Math.abs(y) > 1.8 * Math.abs(x) ? (y > 0 ? '從上往下' : '從下往上') : (y > 0 ? '從上' : '從下') + (x > 0 ? '往右' : '往左') + (y > 0 ? '下寫' : '上寫'); };
$('wPrev').onclick = () => write(S.at - 1); $('wNext').onclick = () => write(S.at + 1);
$('wAgain').onclick = () => { allRun++; if (W) { const w = W; start(w.r, w.st); if (S.wm === 'blind' && !w.r.zy) $('wC').textContent = '？'; } }; $('wShow').onclick = () => { allRun++; demo(); };
$('wMode').onclick = e => { const b = e.target.closest('button'); if (b) { S.wm = b.dataset.m; write(S.at); } };
$('oSnd').onchange = e => { S.snd = e.target.checked; save(); };
$('wAll').onclick = async () => {
  const run = ++allRun, n = R.length; $('wG').scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' });
  if (S.wm === 'blind') S.wm = 'watch';
  for (let i = S.at; i < n; i++) { await write(i, true); if (run !== allRun || !W) { if (run !== allRun) return; continue; } W.lock = true; msg('整課連續播放，按「重寫」可以停下來寫'); await wG.play(); if (run !== allRun || S.tab !== 'write') return; await new Promise(r => setTimeout(r, 700)); if (run !== allRun) return; }
  if (W) { start(W.r, W.st); msg('這一輪播完了'); }
};
PANES.write = () => write(S.at);

// ---------- 小測驗 ----------
const QK = { mix: '綜合', yin: '看字選注音', zi: '看注音選字', bu: '選部首', hua: '數筆畫', duo: '多音字', cy: '成語填空' };
const Q = { on: false, k: 'mix', list: [], i: 0, ok: 0, bad: [], src: null };
let IX = null, SY = null, IDM = null;
const allowed = () => { const g = S.g * 10 + S.s; return c => IX[c] && minG(IX[c]) <= g + 10; };
const pickN = (a, n, not) => uniq(shuffle(a).filter(x => !not.includes(x))).slice(0, n);
const base = z => z.replace(/[˙ˊˇˋ]/g, '');
function nearZ(z) {   // 容易混淆、而且真的存在的讀音
  const b = base(z), sw = [['ㄓ', 'ㄗ'], ['ㄔ', 'ㄘ'], ['ㄕ', 'ㄙ'], ['ㄖ', 'ㄌ'], ['ㄋ', 'ㄌ'], ['ㄏ', 'ㄈ'], ['ㄣ', 'ㄥ'], ['ㄢ', 'ㄤ'], ['ㄅ', 'ㄆ'], ['ㄉ', 'ㄊ'], ['ㄍ', 'ㄎ'], ['ㄐ', 'ㄑ'], ['ㄛ', 'ㄡ'], ['ㄝ', 'ㄟ'], ['ㄨ', 'ㄩ']];
  const bs = [b]; for (const [x, y] of sw) { if (b.includes(x)) bs.push(b.replace(x, y)); else if (b.includes(y)) bs.push(b.replace(y, x)); }
  const t = z[0] === '˙' ? '' : 'ˊˇˋ'.includes(z.at(-1)) ? z.at(-1) : '', near = [];
  const same = ['', 'ˊ', 'ˇ', 'ˋ'].map(x => b + x).filter(x => x !== z && SY.has(x)), conf = bs.slice(1).map(x => x + t).filter(x => SY.has(x)), far = bs.slice(1).flatMap(x => ['', 'ˊ', 'ˇ', 'ˋ'].map(q => x + q)).filter(x => SY.has(x));
  near.push(...shuffle(same).slice(0, 2), ...shuffle(conf), ...shuffle(far), ...same); return near;
}
const opt4 = (ans, near, pool) => shuffle([ans, ...uniq(near.filter(x => x !== ans)).slice(0, 3), ...pickN(pool, 4, [ans, ...near])].slice(0, 4));
const allZ = () => Object.values(IX).map(x => x[0]);
const MAKE = {
  yin: r => ({ q: `<span class="big1 k">${esc(r.c)}</span>${r.w[0] ? `<span class="mut">「${esc(r.w[0][0])}」的「${esc(r.c)}」</span>` : ''}`, t: '怎麼讀？', a: r.z, o: opt4(r.z, nearZ(r.z), allZ()), f: zy }),
  zi: r => {
    const w = shuffle(r.w).find(w => w[0].split(r.c).length === 2); if (!w) return;
    const g = allowed(), es = Object.entries(IX).filter(([c]) => c !== r.c && g(c)), near = [...shuffle(es.filter(([, x]) => x[0] === r.z)), ...shuffle(es.filter(([, x]) => base(x[0]) === base(r.z) && x[0] !== r.z)), ...shuffle(es.filter(([, x]) => x[1] === r.b && Math.abs(x[2] - r.n) < 4))].map(e => e[0]);
    return { q: `<span class="w k">${[...w[0]].map((c, i) => (c === r.c ? '<span class="blank">？</span>' : `<span>${esc(c)}</span>`) + zy(w[1][i])).join('')}</span>`, t: '空格是哪個字？', a: r.c, o: opt4(r.c, near, es.map(e => e[0])), f: c => `<span class="k">${esc(c)}</span>` };
  },
  bu: r => ({ q: `<span class="big1 k">${esc(r.c)}</span>`, t: '部首是什麼？', a: r.b, o: opt4(r.b, pickN(R.map(x => x.b).concat(Object.values(IX).slice(0, 900).map(x => x[1])), 3, [r.b]), [...'人口手水木心火土言糸']), f: c => `<span class="k">${esc(c)}</span>` }),
  hua: r => ({ q: `<span class="big1 k">${esc(r.c)}</span>`, t: '一共幾畫？', a: r.n, o: opt4(r.n, shuffle([r.n - 1, r.n + 1, r.n + 2, r.n - 2].filter(x => x > 0)), []).sort((a, b) => a - b), f: n => n + ' 畫', n: 1 }),
  duo: r => {
    if (!r.o) return; const it = [...r.w.map(w => [w[0], r.z]), ...r.o.flatMap(([z, ws]) => ws.map(w => [w, z]))].filter(w => w[0].length < 5 && w[0].split(r.c).length === 2); if (!it.length) return;
    const zs = uniq(it.map(x => x[1])), z = shuffle(zs)[0], [w] = shuffle(it.filter(x => x[1] === z))[0];
    return { q: `<span class="big1 k" style="font-size:64px">${[...w].map(c => c === r.c ? `<span style="color:var(--red)">${esc(c)}</span>` : esc(c)).join('')}</span>`, t: `「${esc(r.c)}」在這裡怎麼讀？`, a: z, o: opt4(z, [...[r.z, ...r.o.map(x => x[0])].filter(x => x !== z), ...nearZ(z)], allZ()), f: zy };
  },
  cy: r => {
    const g = allowed(), l = IDM.filter(x => x[0].split(r.c).length === 2); if (!l.length) return; const know = x => [...x[0]].filter(g).length;
    const x = shuffle(l).sort((a, b) => know(b) - know(a))[Math.random() * Math.min(3, l.length) | 0], i = x[0].indexOf(r.c), z = x[1].split('.');
    const es = Object.entries(IX).filter(([c]) => c !== r.c && !x[0].includes(c) && g(c)), near = [...shuffle(es.filter(([, y]) => base(y[0]) === base(z[i]))), ...shuffle(R.map(y => y.c).filter(c => !x[0].includes(c)))].map(e => Array.isArray(e) ? e[0] : e);
    return { q: `<span class="w k" style="font-size:42px">${[...x[0]].map((c, j) => j === i ? '<span class="blank">？</span>' : `<span>${esc(c)}</span>` + zy(z[j])).join('')}</span><span style="max-width:30em">${esc(x[2].replace(/\s*＆/g, '　也'))}</span>`, t: '缺了哪個字？', a: r.c, o: opt4(r.c, near, es.map(e => e[0])), f: c => `<span class="k">${esc(c)}</span>`, say: x[0] };
  },
  sym: r => { const [w, z] = r.w[0], j = Math.max(0, z.findIndex(s => base(s).includes(r.c))), sibs = [...ZORD].filter(c => (ZORD.indexOf(c) < 21) === (ZORD.indexOf(r.c) < 21));
    return { q: `<span class="w k" style="font-size:60px">${[...w].map((c, i) => `<span>${esc(c)}</span>` + zy(i === j ? z[i].replace(r.c, '□') : z[i])).join('')}</span>`, t: '□ 是哪個注音？', a: r.c, o: opt4(r.c, [], sibs), f: c => `<span class="k">${c}</span>`, say: w }; }
};
async function quiz(src) {
  const box = $('qBox'); $('qKinds').hidden = S.zy && !src; $('qKinds').innerHTML = Object.entries(QK).map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === Q.k}">${n}</button>`).join('');
  if (Q.on && !src) return;
  Object.assign(Q, { i: 0, ok: 0, bad: [], src: src || null, list: [], on: true }); box.innerHTML = '<p>正在出題…</p>';
  try { IX = await J('index'); SY ||= new Set(allZ()); if (Q.k === 'cy' || Q.k === 'mix') IDM = await J('idioms'); } catch { Q.on = false; box.innerHTML = '<p>題目沒有載入，請檢查網路後再按一次題型。</p>'; return; }
  const pool = src ? src.map(c => R.find(r => r.c === c) || (IX[c] ? { c, z: IX[c][0], b: IX[c][1], n: IX[c][2], w: IX[c][3] ? [IX[c][3]] : [] } : ZORD.includes(c) ? zyRecs[ZORD.indexOf(c)] : null)).filter(Boolean) : R;
  // 還不熟的字先出
  const ord = shuffle(pool).sort((a, b) => (rec(a.c).b ?? 1) - (rec(b.c).b ?? 1) + (Math.random() - .5) * 3), kinds = Q.k === 'mix' ? ['yin', 'zi', 'zi', 'bu', 'yin', 'cy', 'hua', 'duo'] : [Q.k];
  const N = 10; let k = 0;
  for (let pass = 0; pass < 3 && Q.list.length < N; pass++) for (const r of ord) {
    if (Q.list.length >= N) break; let q;
    if (r.zy) q = MAKE.sym(r); else for (let t = 0; t < kinds.length && !q; t++) { const kk = kinds[k++ % kinds.length]; if ((r.r && (kk === 'bu' || kk === 'hua')) || (kk === 'cy' && !IDM)) continue; q = MAKE[kk](r); }
    if (q && q.o.length > 1 && !Q.list.some(x => x.q === q.q && x.t === q.t)) Q.list.push({ ...q, r });
  }
  Q.list.length ? ask() : box.innerHTML = `<p>這幾課沒有適合「${QK[Q.k]}」的字，換個題型或多選幾課。</p>`;
}
function ask() {
  const q = Q.list[Q.i]; if (!q) return result(); q.done = false;
  $('qBox').innerHTML = `<div class="row" style="justify-content:space-between"><b>${Q.i + 1} / ${Q.list.length}</b><span class="mut">答對 ${Q.ok}</span></div><div class="pg"><i style="width:${Q.i / Q.list.length * 100}%"></i></div><div class="qs">${q.q}</div><h3 style="text-align:center">${q.t}</h3><div class="as">${q.o.map((o, i) => `<button class="${q.n ? 'n' : ''}" data-i="${i}">${q.f(o)}</button>`).join('')}</div><div id="qF" role="status"></div>`;
}
$('qBox').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'qNext') { Q.i++; return ask(); } if (b.id === 'qAgain') { Q.on = false; return quiz(Q.src); } if (b.id === 'qBad') return quiz(uniq(Q.bad)); if (b.id === 'qSay') return b.dataset.s ? say(b.dataset.s) : 0;
  const q = Q.list[Q.i]; if (b.dataset.i === undefined || q.done) return; q.done = true;
  const ok = q.o[b.dataset.i] === q.a; [...document.querySelectorAll('.as button')].forEach((x, i) => { if (q.o[i] === q.a) x.className += ' r'; else if (x === b) x.className += ' x'; x.disabled = true; });
  mark(q.r.c, ok); if (ok) { Q.ok++; chime(); } else { Q.bad.push(q.r.c); beep(170, .2, 'square'); }
  const s = q.say || (q.r.w[0] || [q.r.c])[0];
  $('qF').innerHTML = `<span>${ok ? '答對了' : '紅框是你選的，綠框才對，這個字會排進複習'}</span><span class="row"><button class="b o" id="qSay" data-s="${esc(s)}">聽「${esc(s)}」</button><button class="b" id="qNext">${Q.i + 1 < Q.list.length ? '下一題' : '看結果'}</button></span>`; $('qNext').focus({ preventScroll: true });
};
function result() {
  const b = uniq(Q.bad), n = Q.list.length;
  $('qBox').innerHTML = `<div class="qs"><span class="res">${Q.ok} / ${n}</span><b>${Q.ok === n ? '全部答對' : `${b.length} 個字要再練`}</b>${b.length ? `<div class="words" style="justify-content:center">${b.map(c => `<span class="k" style="font-size:36px;padding:0 8px">${esc(c)}</span>`).join('')}</div>` : ''}</div><div class="row" style="justify-content:center">${b.length ? '<button class="b" id="qBad">再練答錯的</button>' : ''}<button class="b ${b.length ? 'o' : ''}" id="qAgain">再來一回</button></div>`;
}
$('qKinds').onclick = e => { const b = e.target.closest('button'); if (b) { Q.k = b.dataset.k; Q.on = false; quiz(Q.src); } };
PANES.quiz = () => quiz();

// ---------- 紀錄 ----------
PANES.log = () => {
  const k = kid(), due = dueList(), days = Array.from({ length: 14 }, (_, i) => addDay(i - 13)), mx = Math.max(10, ...days.map(d => k.d[d] || 0));
  const bad = Object.entries(k.c).filter(([, r]) => r.m).sort((a, b) => b[1].m - a[1].m).slice(0, 40), cnt = [0, 0, 0, 0]; R.forEach(r => cnt[level(r.c)]++);
  $('log').innerHTML = `<div class="due full"><div>${Object.keys(k.c).length ? `<b>${due.length}</b>` : ''}<p>${due.length ? '個字今天該複習' : Object.keys(k.c).length ? '個字要複習，今天可以學新的' : '還沒有紀錄，做一回測驗或寫幾個字就會開始累積'}</p></div>${due.length ? '<button class="b" data-a="due">開始複習</button>' : '<button class="b" data-a="quiz">去做測驗</button>'}</div>
  <section class="sec"><h2>${esc(k.n)}最近兩週</h2><div class="bars">${days.map(d => `<div title="${d}：${k.d[d] || 0} 次">${k.d[d] ? `<b>${k.d[d]}</b>` : ''}<i style="height:${(k.d[d] || 0) / mx * 74}%"></i>${+d.slice(8)}</div>`).join('')}</div><p class="mut" style="font-size:14px">數字是當天答題與寫完字的次數</p></section>
  <section class="sec"><h2>常錯的字</h2>${bad.length ? `<div class="map">${bad.map(([c, r]) => `<button class="k" data-c="${esc(c)}" title="錯 ${r.m} 次">${esc(c)}</button>`).join('')}</div><div><button class="b o" data-a="sheet">把這些字做成練習卷</button></div>` : '<p class="mut">答錯或寫錯的字會出現在這裡，隔 1、3、7、14 天再考一次。</p>'}</section>
  <section class="sec full"><h2>${rangeHead()} ${esc(rangeText())}</h2><div class="key"><span><i style="background:var(--soft)"></i>還沒練 ${cnt[0]}</span><span><i style="background:var(--y2)"></i>剛開始 ${cnt[1]}</span><span><i style="background:var(--mid)"></i>快會了 ${cnt[2]}</span><span><i style="background:var(--ok)"></i>會了 ${cnt[3]}</span></div><div class="map">${R.map((r, i) => `<button class="k m${level(r.c)}" data-i="${i}">${esc(r.c)}</button>`).join('')}</div></section>`;
};
$('log').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const { a, c, i } = b.dataset;
  if (a === 'due') { const d = dueList().slice(0, 10); Q.k = 'mix'; Q.on = true; show('quiz'); quiz(d); } else if (a === 'quiz') { Q.on = false; show('quiz'); } else if (a === 'sheet') { S.sh.src = 'bad'; if (!'AWCB'.includes(S.sh.k)) S.sh.k = 'A'; show('sheets'); }
  else if (i !== undefined) { S.at = +i; show('learn'); } else if (c) { $('dFind').showModal(); $('fIn').value = c; find(); }
  scrollTo(0, 0);
};
