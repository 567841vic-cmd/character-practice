// 田字格：狀態、資料載入、字形與筆順、學生字、選課、查字、小朋友
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VN = { n: '南一', k: '康軒', h: '翰林' }, GN = ['', '一', '二', '三', '四', '五', '六'], SN = { 1: '上', 2: '下' };
const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDay = n => { const d = new Date(); d.setDate(d.getDate() + n); return day(d); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = a => [...new Set(a)];
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- 儲存 ----------
const KEY = 'tianzi-1';
const S = Object.assign({ v: 'h', g: 2, s: 1, ls: [1], zy: false, tab: 'learn', at: 0, wm: 'trace', snd: true, kid: 'k1', kids: { k1: { n: '小朋友', c: {}, d: {}, t: 0 } }, sh: {} },
  (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
let pushT;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const kid = () => S.kids[S.kid] || (S.kid = Object.keys(S.kids).find(k => !S.kids[k].x) || 'k1', S.kids[S.kid] ||= { n: '小朋友', c: {}, d: {}, t: 0 });
const kidSave = () => { kid().t = Date.now(); save(); clearTimeout(pushT); pushT = setTimeout(push, 4000); navBadge(); };
// 每個字：b 熟練度 0–5、u 下次複習日、m 答錯次數、s 筆順星星、t 更新時間
const rec = c => kid().c[c] || {};
function mark(c, ok, stars) {
  const k = kid(), r = { ...rec(c) };
  if (stars) r.s = Math.max(r.s || 0, stars);
  r.b = ok ? Math.min(5, (r.b || 0) + 1) : Math.max(0, (r.b || 0) - 2);
  if (!ok) r.m = (r.m || 0) + 1;
  r.u = addDay(ok ? [0, 1, 3, 7, 14, 30][r.b] : 0); r.t = Date.now();
  k.c[c] = r; k.d[day()] = (k.d[day()] || 0) + 1; kidSave();
}
const level = c => { const b = rec(c).b; return b === undefined ? 0 : b >= 4 ? 3 : b >= 2 ? 2 : 1; };
const dueList = () => Object.entries(kid().c).filter(([, r]) => r.m && r.b < 5 && r.u <= day()).sort((a, b) => b[1].m - a[1].m).map(e => e[0]);
const navBadge = () => { const e = $('dueN'), n = dueList().length; if (e) { e.textContent = n > 99 ? '99+' : n; e.hidden = !n; } };

// ---------- 同步（登入 Claude 時存到自己的私人空間） ----------
let col = null, pushing = false; const sent = {};
const merge = (a, b) => {
  const c = { ...a.c }; for (const k in b.c) if (!c[k] || (b.c[k].t || 0) > (c[k].t || 0)) c[k] = b.c[k];
  const d = { ...a.d }; for (const k in b.d) d[k] = Math.max(d[k] || 0, b.d[k]);
  const n = (b.t || 0) > (a.t || 0) ? b : a; return { ...n, c, d, t: Math.max(a.t || 0, b.t || 0) };
};
async function push() {
  if (!col || pushing) return; pushing = true;
  for (const [id, k] of Object.entries(S.kids)) if (k.t && sent[id] !== k.t) { const t = k.t; try { await col.doc(id).set({ j: JSON.stringify(k) }); sent[id] = t; } catch {} }
  pushing = false;
}
(async () => {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const c = db.collection('data/users/' + id), snap = await c.get();
    for (const d of snap.docs) { try { const k = JSON.parse(d.data().j); S.kids[d.id] = S.kids[d.id] ? merge(S.kids[d.id], k) : k; } catch {} }
    if (snap.metadata?.fromCache) return;
    col = c; kid(); save(); drawKid(); navBadge(); if (S.tab === 'log') show('log'); push();
  } catch {}
})();

// ---------- 資料 ----------
const files = {};
const J = p => files[p] ||= fetch('data/' + p + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete files[p]; throw e; });
const ST = {};
let L = [], R = [];              // 目前年級的課、目前選到的字
const rkey = () => S.v + S.g + S.s;
const ZY = '包子ㄅㄠ.˙ㄗ 葡萄ㄆㄨˊ.ㄊㄠˊ 貓咪ㄇㄠ.ㄇㄧ 飛機ㄈㄟ.ㄐㄧ 大象ㄉㄚˋ.ㄒㄧㄤˋ 兔子ㄊㄨˋ.˙ㄗ 牛奶ㄋㄧㄡˊ.ㄋㄞˇ 老虎ㄌㄠˇ.ㄏㄨˇ 鴿子ㄍㄜ.˙ㄗ 卡片ㄎㄚˇ.ㄆㄧㄢˋ 花朵ㄏㄨㄚ.ㄉㄨㄛˇ 剪刀ㄐㄧㄢˇ.ㄉㄠ 鉛筆ㄑㄧㄢ.ㄅㄧˇ 西瓜ㄒㄧ.ㄍㄨㄚ 桌子ㄓㄨㄛ.˙ㄗ 車子ㄔㄜ.˙ㄗ 書包ㄕㄨ.ㄅㄠ 熱水ㄖㄜˋ.ㄕㄨㄟˇ 走路ㄗㄡˇ.ㄌㄨˋ 草莓ㄘㄠˇ.ㄇㄟˊ 三角ㄙㄢ.ㄐㄧㄠˇ 衣服ㄧ.ㄈㄨˊ 烏龜ㄨ.ㄍㄨㄟ 雨傘ㄩˇ.ㄙㄢˇ 沙發ㄕㄚ.ㄈㄚ 玻璃ㄅㄛ.ㄌㄧˊ 河馬ㄏㄜˊ.ㄇㄚˇ 姊姊ㄐㄧㄝˇ.˙ㄐㄧㄝ 白菜ㄅㄞˊ.ㄘㄞˋ 杯子ㄅㄟ.˙ㄗ 帽子ㄇㄠˋ.˙ㄗ 猴子ㄏㄡˊ.˙ㄗ 山羊ㄕㄢ.ㄧㄤˊ 門口ㄇㄣˊ.ㄎㄡˇ 糖果ㄊㄤˊ.ㄍㄨㄛˇ 風車ㄈㄥ.ㄔㄜ 耳朵ㄦˇ.˙ㄉㄨㄛ'.split(' ');
const ZSAY = '玻坡摸佛得特訥勒哥科喝基欺希知癡詩日資雌思衣烏迂啊喔鵝耶哀欸凹歐安恩骯鞥兒';
const ZORD = 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ';
const zyRecs = [...ZORD].map((c, i) => ({ c, z: c, zy: 1, l: i < 21 ? 1 : 2, w: [[ZY[i].slice(0, 2), ZY[i].slice(2).split('.')]] }));

async function loadRange() {
  if (S.zy) { L = [{ l: 1, num: '', t: '聲母', c: zyRecs.slice(0, 21) }, { l: 2, num: '', t: '介母與韻母', c: zyRecs.slice(21) }]; }
  else {
    if (!TOC[rkey()]) S.ls = [1];
    L = await J('g/' + rkey());
  }
  const ok = L.map(x => x.l); S.ls = S.ls.filter(l => ok.includes(l)); if (!S.ls.length) S.ls = [ok[0]];
  const seen = {}; R = [];
  for (const x of L) if (S.ls.includes(x.l)) for (const c of x.c) if (!seen[c.c]) { seen[c.c] = 1; R.push({ ...c, l: x.l }); }
  if (S.at >= R.length) S.at = 0;
}
async function strokes(c) {
  if (c in ST) return ST[c];
  const r = R.find(x => x.c === c); let p = 'k/' + (c.codePointAt(0) >> 10).toString(16).padStart(2, '0');
  if (r && !r.zy) p = 's/' + rkey();
  try { const d = await J(p); for (const k in d) ST[k] ||= d[k].map(dec); } catch (e) { if (r) throw e; }
  return ST[c] ||= null;
}
// 筆畫壓縮格式：每個座標兩個字元（64 進位，+512）
const A64 = {}; [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].forEach((c, i) => A64[c] = i);
const num = (s, i) => A64[s[i]] * 64 + A64[s[i + 1]] - 512;
function dec([o, t]) {
  let d = ''; for (let i = 0; i < o.length;) { const k = o[i++], n = { M: 2, L: 2, Q: 4, C: 6 }[k]; d += k; for (let j = 0; j < n; j++, i += 2) d += num(o, i) + ' '; }
  const m = []; for (let i = 0; i < t.length; i += 4) m.push([num(t, i), num(t, i + 2)]);
  return { d, m };
}

// ---------- 注音 ----------
function zy(z) {
  if (!z) return '';
  const n = z[0] === '˙', t = 'ˊˇˋ'.includes(z.at(-1)) ? z.at(-1) : '', b = z.replace(/[˙ˊˇˋ]/g, '');
  return `<span class="zy" aria-label="${esc(z)}"><span>${n ? '<span class="d">˙</span>' : ''}${[...b].map(c => `<span>${c}</span>`).join('')}</span><i>${t}</i></span>`;
}
const word = (w, r, hit) => `<span class="w k">${[...w].map((c, i) => `<span class="${c === hit ? 'hit' : ''}">${esc(c)}</span>${zy(r?.[i])}`).join('')}</span>`;
let voice; const synth = window.speechSynthesis;
const pickV = () => { const v = synth?.getVoices() || []; voice = v.find(x => /zh[-_]TW/i.test(x.lang)) || v.find(x => /^(zh|cmn)/i.test(x.lang)) || voice; };
if (synth) { pickV(); synth.addEventListener?.('voiceschanged', pickV); }
function say(t) {
  if (!synth) return toast('這台裝置不能朗讀');
  pickV(); synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; if (voice) u.voice = voice; u.rate = .8;
  u.onerror = e => { if (!/cancel|interrupt/.test(e.error)) toast('這台裝置沒有中文語音'); }; synth.speak(u);
}
const sayRec = r => say(r.zy ? ZSAY[ZORD.indexOf(r.c)] + '，' + r.w[0][0] : r.w[0] ? `${r.w[0][0]}的，${r.c}` : r.c);
let toastT; function toast(t) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 2600); }

// ---------- 田字格 ----------
const NS = 'http://www.w3.org/2000/svg';
const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const GRID = '<g class="g"><rect x="-30" y="-30" width="2108" height="2108" rx="70" stroke-width="34"/><path d="M1024 0V2048M0 1024H2048" stroke-width="12" stroke-dasharray="52 40"/></g>';
let uid = 0;
class Glyph {
  constructor(svg) { this.svg = svg; this.tok = 0; }
  set(c, st, ghost = true) {
    this.tok++; this.c = c; this.st = st; this.svg.innerHTML = GRID;
    if (!st) { const t = mk('text', { x: 1024, y: 1700, 'text-anchor': 'middle', 'font-size': 1850, fill: 'var(--ink)', class: 'k' }, this.svg); t.textContent = c; return; }
    this.gh = mk('g', { fill: 'var(--ink)', opacity: ghost ? .13 : 0 }, this.svg); this.on = mk('g', { fill: 'var(--ink)' }, this.svg); this.top = mk('g', {}, this.svg);
    st.forEach(s => mk('path', { d: s.d }, this.gh));
  }
  full() { this.tok++; if (!this.st) return; this.clear(); this.st.forEach(s => mk('path', { d: s.d }, this.on)); }
  clear() { this.on.innerHTML = ''; this.top.innerHTML = ''; }
  fill(i) { mk('path', { d: this.st[i].d }, this.on); }
  async stroke(i, color = 'var(--red)', keep = true) {   // 用中線遮罩畫出一筆
    const s = this.st[i], tok = this.tok, id = 'c' + (++uid), g = mk('g', {}, this.top);
    mk('path', { d: s.d }, mk('clipPath', { id }, g));
    const m = s.m, a = m[0], b = m[1] || a, h = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x = [a[0] + (a[0] - b[0]) / h * 90, a[1] + (a[1] - b[1]) / h * 90];
    const p = mk('polyline', { points: [x, ...m].join(' '), fill: 'none', stroke: color, 'stroke-width': 330, 'stroke-linejoin': 'round', 'clip-path': `url(#${id})` }, g);
    const len = p.getTotalLength() + 120; p.style.strokeDasharray = len + ' ' + len;
    if (!RM) await p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 200 + len * .42, easing: 'ease-in-out' }).finished.catch(() => {});
    else await new Promise(r => setTimeout(r, 350));
    g.remove(); if (tok !== this.tok) return false; if (keep) this.fill(i); return true;
  }
  async play(from = 0) {
    if (!this.st) return; const tok = ++this.tok; this.clear(); for (let i = 0; i < from; i++) this.fill(i);
    for (let i = from; i < this.st.length; i++) {
      if (!await this.stroke(i)) return false;
      await new Promise(r => setTimeout(r, 130)); if (tok !== this.tok) return false;
    }
    return true;
  }
}

// ---------- 學生字 ----------
const strip = (el, at, go) => {
  el.innerHTML = R.map((r, i) => `<button class="k ${r.r ? 'rd' : ''}" data-i="${i}" aria-current="${i === at}" ${r.r ? 'title="認讀字"' : ''}>${esc(r.c)}${level(r.c) === 3 ? '<u title="已經會了"></u>' : ''}</button>`).join('');
  el.onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  const c = el.children[at]; if (c) el.scrollLeft = c.offsetLeft - el.offsetLeft - el.clientWidth / 2 + 23;
};
const lG = new Glyph($('lG'));
const sec = (h, b) => `<section class="sec"><h3>${h}</h3>${b}</section>`;
async function learn(i = S.at, play = false) {
  S.at = (i + R.length) % R.length; save(); const r = R[S.at], at = S.at;
  strip($('lStrip'), S.at, i => learn(i, true));
  $('lZ').outerHTML = zy(r.z).replace('<span class="zy"', '<span class="zy" id="lZ" style="font-size:38px"');
  $('lPos').textContent = `${S.at + 1} / ${R.length}`;
  const wb = (w, q) => `<button data-say="${esc(w)}" aria-label="聽 ${esc(w)}">${word(w, q, r.c)}</button>`;
  $('lMeta').innerHTML = r.zy ? `<div><span>種類</span><b>${ZORD.indexOf(r.c) < 21 ? '聲母' : ZORD.indexOf(r.c) < 24 ? '介母' : '韻母'}</b></div>` : `<div><span>部首</span><b class="k">${esc(r.b)}</b></div><div><span>筆畫</span><b>${r.n}</b></div>` + (r.r ? '<div><span>要求</span><b>會認就好</b></div>' : '');
  let h = r.w.length ? sec(r.zy ? '例子' : '造詞', `<div class="words">${r.w.map(([w, q]) => wb(w, q)).join('')}</div>`) : '';
  if (r.o) h += sec('還有別的讀音', `<div class="words">${r.o.map(([z, w]) => `<button data-say="${esc(w[0] || r.c)}"><span class="w k"><span class="hit">${esc(r.c)}</span>${zy(z)}</span>　<span class="k" style="font-size:20px">${w.map(esc).join('、')}</span></button>`).join('')}</div>`);
  h += '<div id="lHomo"></div>';
  if (r.d) h += sec('字義', r.d.map(([z, l]) => `<dl class="def">${r.d.length > 1 ? `<dt>${esc(z)}</dt>` : ''}${l.map((x, i) => `<dd data-n="${i + 1}">${esc(x)}</dd>`).join('')}</dl>`).join('') + `<p class="mut" style="font-size:14px">出自教育部《${r.dr ? '重編國語辭典修訂本' : '國語小字典'}》</p>`);
  if (r.h) h += '<p class="mut" style="font-size:14px">這個字教育部筆順資料沒有收錄，筆順改用 hanzi-writer 資料，請以老師教的為準。</p>';
  $('lInfo').innerHTML = h;
  if (!r.zy) J('index').then(ix => {
    if (at !== S.at || !$('lHomo')) return;
    const hs = Object.entries(ix).filter(([c, x]) => x[0] === r.z && c !== r.c && x[3]).sort((a, b) => minG(a[1]) - minG(b[1])).slice(0, 5);
    if (hs.length) $('lHomo').innerHTML = sec('同音字', `<div class="words">${hs.map(([c, x]) => `<button data-say="${esc(x[3][0])}">${word(x[3][0], x[3][1], c)}</button>`).join('')}</div>`);
  }).catch(() => {});
  $('lG').innerHTML = GRID;
  const st = await strokes(r.c).catch(() => null); if (at !== S.at || R[at] !== r) return;
  lG.set(r.c, st); $('lPlay').disabled = $('lWrite').disabled = !st;
  if (play && st) lG.play(); else lG.full();
}
const minG = x => Math.min(...x[4].map(a => +a[1] * 10 + +a[2]));
$('lInfo').onclick = e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); };
$('lPrev').onclick = () => learn(S.at - 1, true); $('lNext').onclick = () => learn(S.at + 1, true);
$('lPlay').onclick = $('lG').onclick = () => lG.play();
$('lSay').onclick = () => sayRec(R[S.at]);
$('lWrite').onclick = () => show('write');

// ---------- 分頁 ----------
const TABS = [['learn', '學生字', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6"/>'], ['write', '寫筆順', '<path d="M4 20l1.200-5L16 4.200 19.800 8 9 18.800z"/>'], ['quiz', '小測驗', '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12.300l2.500 2.500 4.500-5"/>'], ['sheets', '練習卷', '<path d="M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z"/>'], ['log', '紀錄', '<path d="M5 20V11M12 20V4M19 20v-6"/>']];
$('nav').innerHTML = TABS.map(([k, n, p]) => `<button role="tab" data-t="${k}" aria-controls="${k}"><svg class="ic" viewBox="0 0 24 24">${p}</svg>${n}${k === 'log' ? '<em id="dueN" title="該複習的字" hidden></em>' : ''}</button>`).join('');
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) { show(b.dataset.t); scrollTo(0, 0); } };
const PANES = {};
function show(t) {
  S.tab = t; save(); synth?.cancel(); lG.tok++;
  for (const b of $('nav').children) b.setAttribute('aria-selected', b.dataset.t === t);
  for (const [k] of TABS) $(k).hidden = k !== t;
  PANES[t]?.();
}
PANES.learn = () => learn(S.at);
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea') || document.querySelector('dialog[open]')) return;
  if (S.tab === 'learn' && e.key === 'ArrowRight') learn(S.at + 1, true); else if (S.tab === 'learn' && e.key === 'ArrowLeft') learn(S.at - 1, true);
  else if (S.tab === 'quiz' && /^[1-4]$/.test(e.key)) document.querySelectorAll('#qBox .as button')[e.key - 1]?.click();
});
{ let x0 = null, y0; const f = $('lG').closest('.sheet'); f.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  f.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) learn(S.at + (dx < 0 ? 1 : -1), true); }, { passive: true }); }

// ---------- 選範圍 ----------
const lname = x => (x[1] ? `第${x[1]}課 ` : '') + x[2];
const tocNow = () => S.zy ? [[1, '', '聲母', 21], [2, '', '介母與韻母', 16]] : TOC[rkey()];
const rangeText = () => { const t = tocNow().filter(x => S.ls.includes(x[0])); if (t.length === 1) return lname(t[0]); return t.length === tocNow().length ? (S.zy ? '全部 37 個' : `全部 ${t.length} 課`) : `${lname(t[0]).split(' ')[0]}等 ${t.length} 課`; };
const rangeHead = () => S.zy ? '注音符號' : `${VN[S.v]} ${GN[S.g]}${SN[S.s]}`;
function drawRange() {
  $('rgA').textContent = rangeHead(); $('rgB').textContent = rangeText();
  const sg = (el, o, cur, f) => { el.innerHTML = o.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k == cur}">${n}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); }; };
  sg($('rV'), [...Object.entries(VN), ['zy', '注音符號']], S.zy ? 'zy' : S.v, k => { S.zy = k === 'zy'; if (!S.zy) S.v = k; S.ls = [1]; pick(); });
  sg($('rG'), [1, 2, 3, 4, 5, 6].map(g => [g, GN[g] + '年級']), S.g, k => { S.g = +k; S.ls = [1]; pick(); });
  sg($('rS'), [[1, '上學期'], [2, '下學期']], S.s, k => { S.s = +k; S.ls = [1]; pick(); });
  $('rG').hidden = $('rS').hidden = S.zy;
  const t = tocNow();
  $('rL').innerHTML = t.map(x => `<button data-l="${x[0]}" aria-pressed="${S.ls.includes(x[0])}"><u></u><span>${esc(lname(x))}</span><i style="text-align:right">${x[3]} 字</i></button>`).join('');
  $('rL').onclick = e => { const b = e.target.closest('button'); if (!b) return; const l = +b.dataset.l; S.ls = S.ls.includes(l) ? S.ls.filter(x => x !== l) : [...S.ls, l].sort((a, b) => a - b); if (!S.ls.length) S.ls = [l]; pick(); };
  const all = S.ls.length === t.length; $('rAll').textContent = all ? '只選第一課' : '全選'; $('rAll').onclick = () => { S.ls = all ? [t[0][0]] : t.map(x => x[0]); pick(); };
  $('rC').textContent = `${S.ls.length} 課，${t.filter(x => S.ls.includes(x[0])).reduce((a, x) => a + x[3], 0)} 字`;
}
let picked = 0;
async function pick() { const p = ++picked; if (!S.zy && !tocNow().some(x => S.ls.includes(x[0]))) S.ls = [tocNow()[0][0]]; S.at = 0; save(); drawRange(); await ready(p); }
async function ready(p = picked) {
  try { await loadRange(); } catch { if (p === picked) toast('資料沒有載入，請檢查網路後再試一次'); return; }
  if (p !== picked) return; drawRange(); Q.on = false; show(S.tab);
}
$('range').onclick = () => $('dRange').showModal();
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });

// ---------- 查字 ----------
$('findB').onclick = () => { $('dFind').showModal(); $('fIn').focus(); find(); };
$('fIn').oninput = () => find();
let findN = 0;
async function find() {
  const n = ++findN, cs = uniq([...$('fIn').value].filter(c => /\p{Script=Han}/u.test(c))).slice(0, 12), o = $('fOut');
  if (!cs.length) { o.innerHTML = '<p class="mut">可以一次輸入好幾個字，會列出讀音、部首、筆畫，和它出現在哪一課。</p>'; return; }
  let ix, rd; try { [ix, rd] = await Promise.all([J('index'), J('readings')]); } catch { o.textContent = '資料沒有載入，請再試一次。'; return; }
  if (n !== findN) return;
  o.innerHTML = cs.map(c => {
    const x = ix[c], z = (rd.r[c] || x?.[0] || '').split('.').filter(Boolean);
    const at = (x?.[4] || []).map(a => { const [k, l] = a.split('-'), t = TOC[k].find(y => y[0] == l); return `<button data-go="${a}" data-c="${esc(c)}" style="padding:4px 12px;border-radius:12px;background:var(--soft);min-height:44px;font-weight:700">${VN[k[0]]} ${GN[k[1]]}${SN[k[2]]} ${esc(lname(t))}</button>`; });
    return `<div class="fr"><span class="k">${esc(c)}</span><div style="display:grid;gap:8px;flex:1"><div class="row" style="font-size:15px">${z.map(s => `<span style="font-size:20px">${zy(s)}</span>`).join('') || '查不到讀音'}${x ? `<span class="mut">部首 ${esc(x[1])}　${x[2]} 畫</span>` : ''}</div><div class="row">${at.join('') || '<span class="mut">三個版本的生字表都沒有這個字</span>'}</div></div></div>`;
  }).join('');
}
$('fOut').onclick = async e => {
  const b = e.target.closest('[data-go]'); if (!b) return; const [k, l] = b.dataset.go.split('-');
  Object.assign(S, { zy: false, v: k[0], g: +k[1], s: +k[2], ls: [+l], tab: 'learn' }); $('dFind').close(); await pick(); const i = R.findIndex(r => r.c === b.dataset.c); if (i >= 0) learn(i, true); scrollTo(0, 0);
};

// ---------- 小朋友 ----------
let delT = 0;
function drawKid() {
  $('kidN').textContent = kid().n; $('kN').value = kid().n;
  const l = Object.entries(S.kids).filter(([, k]) => !k.x);
  $('kL').innerHTML = l.map(([id, k]) => `<button data-k="${esc(id)}" aria-pressed="${id === S.kid}"><u></u><span>${esc(k.n)}</span><i style="text-align:right">練過 ${Object.keys(k.c).length} 字</i></button>`).join('');
  $('kDel').disabled = l.length < 2; $('kAdd').disabled = l.length >= 6; $('kDel').textContent = '刪除目前這位'; delT = 0;
}
$('kidB').onclick = () => { drawKid(); $('dKid').showModal(); };
const swap = id => { S.kid = id; save(); drawKid(); navBadge(); show(S.tab); };
$('kL').onclick = e => { const b = e.target.closest('button'); if (b) swap(b.dataset.k); };
$('kN').oninput = e => { kid().n = e.target.value.trim() || '小朋友'; $('kidN').textContent = kid().n; kidSave(); };
$('kN').onchange = drawKid;
$('kAdd').onclick = () => { const id = 'k' + Date.now().toString(36); S.kids[id] = { n: '小朋友 ' + (Object.values(S.kids).filter(k => !k.x).length + 1), c: {}, d: {}, t: Date.now() }; swap(id); kidSave(); $('kN').select(); };
$('kDel').onclick = () => { if (!delT) { delT = 1; $('kDel').textContent = '紀錄會一起刪除，再按一次確定'; return; } const k = kid(); Object.assign(k, { x: 1, c: {}, d: {} }); kidSave(); swap(Object.keys(S.kids).find(i => !S.kids[i].x)); };
