// 練習卷：在畫布上排 A4，預覽與 PDF 用同一套排版（單位 mm）
const PK = { A: ['看注音寫國字', '直式國字格'], B: ['筆順描紅', '分解筆順＋描寫'], W: ['看國字寫注音', '直式注音格'], C: ['部首與筆畫', '查部首、數筆畫、造詞'], D: ['多音字', '寫出正確讀音'], E: ['同音字', '寫出正確的字'], G: ['成語填空', '附意思'], H: ['空白稿紙', '大格、中格、小格'], K: ['自編筆順', '輸入名字或任何字'], I: ['自編語詞', '貼上老師出的語詞'], J: ['自編照樣造句', '貼上例句'] };
const O = S.sh = Object.assign({ k: 'A', nm: '王小明', src: 'range', per: 2, all: false, ans: false, sz: 'm', txt: '氣候 閃電 烏雲\n長大 校長 音樂 快樂', fix: {}, off: {}, inv: false, sen: '難過……的時候，我會……。\n天空一會兒……，一會兒……。', lines: 3 }, S.sh);
const RED = '#d5341c', INK = '#1f1a16', GL = '#7f9fc4', GD = '#e7a498', FT = '"Chiron GoRound TC","PingFang TC","Microsoft JhengHei",sans-serif', FK = 'Iansui,"BiauKai","DFKai-SB",serif';

class Pen {
  constructor(c, k) { this.c = c; this.k = k; c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 210, 297); }
  line(x, y, X, Y, col = GL, w = .25, dash = []) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.setLineDash([]); }
  box(x, y, w, h, col = GL, lw = .3) { const c = this.c; c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  text(t, x, y, s, { col = INK, al = 'left', f = FT, b = 500 } = {}) { const c = this.c; c.fillStyle = col; c.font = `${b} ${s}px ${f}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); return c.measureText(t).width; }
  ch(t, x, y, s, col = INK, n, m = .06) {   // 字：有筆順就用標準字形，可只畫前 n 筆
    const st = ST[t], c = this.c; if (!st) return this.text(t, x + s / 2, y + s * .52, s * .88, { col, al: 'center', f: FK, b: 400 });
    c.save(); c.translate(x + s * m, y + s * m); const q = s * (1 - 2 * m) / 2048; c.scale(q, q); st.forEach((p, i) => { if (n !== undefined && i > n) return; c.fillStyle = n !== undefined && i === n ? RED : col; c.fill(new Path2D(p.d)); }); c.restore();
  }
  cell(x, y, s, col = GL) { this.line(x + s / 2, y, x + s / 2, y + s, GD, .15, [.9, .9]); this.line(x, y + s / 2, x + s, y + s / 2, GD, .15, [.9, .9]); this.box(x, y, s, s, col); }
  zy(z, x, y, w, h, col = INK) {   // 直排注音放進 w×h
    if (!z) return; const n = z[0] === '˙', t = 'ˊˇˋ'.includes(z.at(-1)) ? z.at(-1) : '', b = [...z.replace(/[˙ˊˇˋ]/g, '')], s = Math.min(w * .62, h / 3.5), top = y + h / 2 - b.length * s / 2, cx = x + w * (t ? .4 : .45), o = { col, al: 'center', f: FK, b: 400 };
    b.forEach((c, i) => this.text(c, cx, top + s * (i + .52), s, o)); if (n) this.text('˙', cx, top - s * .22, s, o); if (t) this.text(t, cx + s * .74, top + s * (b.length - .62), s, o);
  }
}
const head = (p, t, pg, n) => {
  p.text(t, 14, 15, 6, { b: 900 }); p.text('HIJK'.includes(O.k) ? '' : O.src === 'bad' ? '常錯的字' : `${rangeHead()} ${rangeText()}`, 14, 22.5, 3.9);
  p.text('姓名', 112, 15, 4); p.line(122, 17.5, 147, 17.5, INK); p.text('日期', 151, 15, 4); p.line(161, 17.5, 196, 17.5, INK); p.text(n > 1 ? `${pg + 1} / ${n}` : '', 196, 22.5, 3.6, { al: 'right' });
};
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

// ---------- 題目 ----------
async function source() {
  if (O.src !== 'bad') return R.filter(r => !r.zy);
  const ix = await J('index'); return Object.entries(kid().c).filter(([c, r]) => r.m && ix[c]).sort((a, b) => b[1].m - a[1].m).slice(0, 60).map(([c]) => R.find(r => r.c === c) || { c, z: ix[c][0], b: ix[c][1], n: ix[c][2], w: ix[c][3] ? [ix[c][3]] : [] });
}
const minWords = (rs, per) => { const seen = {}, out = []; for (const r of rs) { let n = 0; for (const w of [...r.w].sort((a, b) => (a[0].length > 3) - (b[0].length > 3))) if (!seen[w[0]] && n < per) { seen[w[0]] = 1; n++; out.push(w); } if (!n && !r.w.length) out.push([r.c, [r.z]]); } return out; };
const sandhi = (w, z) => z.map((s, i) => { const n = z[i + 1]; if (!n || !'一不'.includes(w[i])) return s; const four = n.endsWith('ˋ') || n[0] === '˙'; if (w[i] === '不') return n.endsWith('ˋ') ? 'ㄅㄨˊ' : 'ㄅㄨˋ'; if ('第十月日'.includes(w[i - 1] || '?') || '二三四五六七八九十月日'.includes(w[i + 1])) return 'ㄧ'; return four ? 'ㄧˊ' : 'ㄧˋ'; });
async function customWords() {
  const rd = await J('readings');
  return uniq(O.txt.split(/[^\p{Script=Han}]+/u).filter(Boolean).map(w => w.slice(0, 14))).slice(0, 120).map(w => {
    let z = Array(w.length); for (let i = 0; i < w.length;) { let n = 0; for (let l = Math.min(4, w.length - i); l > 1; l--) { const h = rd.w[w.slice(i, i + l)]; if (h) { h.split('.').forEach((s, j) => z[i + j] = s); n = l; break; } } if (!n) { z[i] = (rd.r[w[i]] || '').split('.')[0]; n = 1; } i += n; }
    z = sandhi(w, z); z = z.map((s, i) => O.fix[w + i] || s); return [w, z, [...w].map((c, i) => !O.off[w + i]), [...w].map((c, i) => { const a = uniq([...(rd.r[c] || '').split('.'), z[i]]).filter(Boolean); return a.length > 1 ? a[(a.indexOf(z[i]) + 1) % a.length] : ''; })];
  });
}
// ---------- 版面：回傳每頁一個畫圖函式 ----------
function vertical(ws, inv, title) {   // ws: [詞, 注音[], 要不要挖空[]]
  const cs = 14.5, zw = 6.5, cw = cs + zw, cols = 8, rows = 17, x0 = (210 - cols * cw) / 2, y0 = 30, pages = [[]]; let c = 0, r = 0;
  for (const w of ws) { const n = w[0].length; if (r + n > rows) { c++; r = 0; } if (c >= cols) { pages.push([]); c = 0; } pages.at(-1).push([w, c, r]); r += n + 1; if (r >= rows) { c++; r = 0; } }
  return pages.map((it, pg) => (p, ans) => {
    head(p, title, pg, pages.length);
    for (let i = 0; i < cols; i++) { const x = x0 + (cols - 1 - i) * cw; p.c.fillStyle = '#eef4fb'; p.c.fillRect(x + cs, y0, zw, rows * cs); for (let j = 0; j < rows; j++) { p.cell(x, y0 + j * cs, cs); p.box(x + cs, y0 + j * cs, zw, cs); } }
    for (const [[w, z, m], c, r] of it) { const x = x0 + (cols - 1 - c) * cw; [...w].forEach((ch, i) => { const y = y0 + (r + i) * cs; if (inv) { p.ch(ch, x, y, cs); if (!m[i]) p.zy(z[i], x + cs, y, zw, cs); else if (ans) p.zy(z[i], x + cs, y, zw, cs, RED); } else { p.zy(z[i], x + cs, y, zw, cs); if (!m[i]) p.ch(ch, x, y, cs); else if (ans) p.ch(ch, x, y, cs, RED); } }); if (r + w.length < rows) p.text('○', x + cs / 2, y0 + (r + w.length + .5) * cs, 3.6, { col: '#9aa9ba', al: 'center' }); }
  });
}
const BUILD = {
  async A() { const rs = await source(), set = new Set(rs.map(r => r.c)); return vertical(minWords(rs, O.per).map(([w, z]) => [w, z, [...w].map(c => O.all || set.has(c))]), false, '看注音寫國字'); },
  async W() { const rs = await source(), set = new Set(rs.map(r => r.c)); return vertical(minWords(rs, O.per).map(([w, z]) => [w, z, [...w].map(c => O.all || set.has(c))]), true, '看國字寫注音'); },
  async I() { const ws = await customWords(); return ws.length ? vertical(ws, O.inv, O.inv ? '看國字寫注音' : '看注音寫國字') : []; },
  async K() {
    const cs = uniq([...O.nm].filter(c => /\p{Script=Han}/u.test(c))).slice(0, 40), rd = await J('readings'), ix = await J('index'); await Promise.all(cs.map(c => strokes(c).catch(() => null)));
    return BUILD.B(cs.map(c => ({ c, z: (rd.r[c] || '').split('.')[0], b: ix[c]?.[1], n: ST[c]?.length || ix[c]?.[2] })));
  },
  async B(own) {
    const rs = own || (S.zy ? R : await source()); await Promise.all(rs.map(r => strokes(r.c).catch(() => null)));
    const pages = []; let y = 999; for (const r of rs) { const n = ST[r.c]?.length || 0, h = 31 + (n > 18 ? 9 : 0); if (y + h > 287) { pages.push([]); y = 30; } pages.at(-1).push([r, y, n]); y += h; }
    return pages.map((it, pg) => p => {
      head(p, '筆順練習', pg, pages.length);
      for (const [r, y, n] of it) {
        p.cell(14, y, 20, RED); p.ch(r.c, 14, y, 20); if (!r.zy) p.zy(r.z, 34.5, y, 6.5, 20); if (r.b) p.text(`${r.b}部 ${r.n}畫`, 14, y + 23.4, 3.4);
        for (let i = 0; i < n; i++) { const x = 43 + (i % 18) * 8.5, Y = y + (i / 18 | 0) * 9; p.box(x, Y, 8, 8, '#cbbfa9', .2); p.ch(r.c, x, Y, 8, '#4c443c', i); }
        const Y = y + (n > 18 ? 18.5 : 9.5); for (let i = 0; i < 8; i++) { p.cell(43 + i * 19.1, Y, 18.5); if (i < 4) p.ch(r.c, 43 + i * 19.1, Y, 18.5, i ? '#e3e0dc' : '#c9c4be'); }
      }
    });
  },
  async C() {
    const pages = chunk((await source()).filter(r => r.n), 28); return pages.map((it, pg) => (p, ans) => {
      head(p, '部首、筆畫與造詞', pg, pages.length);
      it.forEach((r, i) => { const x = 14 + (i / 14 | 0) * 93, y = 30 + (i % 14) * 18.2; p.cell(x, y, 15); p.ch(r.c, x, y, 15); p.text('部首', x + 18, y + 4, 3.8); p.line(x + 27, y + 7, x + 40, y + 7, INK); p.text('筆畫', x + 44, y + 4, 3.8); p.line(x + 53, y + 7, x + 66, y + 7, INK); p.text('造詞', x + 18, y + 12, 3.8); p.line(x + 27, y + 15, x + 86, y + 15, INK); if (ans) { p.ch(r.b, x + 30, y - .4, 7, RED); p.text(String(r.n), x + 59.5, y + 4, 5, { col: RED, al: 'center' }); p.text(r.w.slice(0, 2).map(w => w[0]).join('　'), x + 28, y + 11.5, 5, { col: RED, f: FK, b: 400 }); } });
    });
  },
  async D() {
    const it = []; for (const r of R.filter(r => r.o)) { const all = [...r.w.slice(0, 2).map(w => [w[0], r.z]), ...r.o.flatMap(([z, w]) => w.slice(0, 2).map(x => [x, z]))].filter(w => w[0].length <= 4); if (uniq(all.map(a => a[1])).length > 1) it.push([r, all.slice(0, 6).sort((a, b) => a[0] < b[0] ? -1 : 1)]); }
    const pages = []; let y = 999; for (const [r, ws] of it) { const h = Math.ceil(ws.length / 3) * 16 + 5; if (y + h > 285) { pages.push([]); y = 30; } pages.at(-1).push([r, ws, y]); y += h; }
    return pages.map((it, pg) => (p, ans) => { head(p, '多音字：寫出紅字的注音', pg, pages.length); for (const [r, ws, y] of it) { p.cell(14, y, 14, RED); p.ch(r.c, 14, y, 14); ws.forEach(([w, z], i) => { const x = 34 + (i % 3) * 56, Y = y + (i / 3 | 0) * 16; let X = x; for (const c of w) { p.ch(c, X, Y + 1.5, 9, c === r.c ? RED : INK); X += 9; if (c === r.c) { p.box(X, Y, 7, 13); if (ans) p.zy(z, X, Y, 7, 13, RED); X += 8; } } }); } });
  },
  async E() {
    const ix = await J('index'), it = [], used = {}, g = S.g * 10 + S.s;
    for (const r of await source()) { const mine = r.w.find(w => w[0].length < 4); if (used[r.z] || !mine) continue; const h = Object.entries(ix).filter(([c, x]) => c !== r.c && x[0] === r.z && x[3] && x[3][0].length < 4 && minG(x) <= g).sort((a, b) => minG(b[1]) - minG(a[1])).slice(0, 3); if (!h.length) continue; used[r.z] = 1; it.push([r.z, shuffle([[r.c, mine], ...h.map(([c, x]) => [c, x[3]])])]); }
    const pages = chunk(it, 11); return pages.map((it, pg) => (p, ans) => { head(p, '同音字：寫出正確的國字', pg, pages.length); it.forEach(([z, ws], i) => { const y = 31 + i * 23; p.c.fillStyle = '#eef4fb'; p.c.fillRect(14, y, 9, 16); p.zy(z, 14, y, 9, 16); let x = 28; ws.forEach(([c, [w, q]]) => { const len = 15 + (w.length - 1) * 13; if (x + len > 197) return; const end = x + Math.max(43, len + 6); [...w].forEach((ch, k) => { if (ch === c) { p.cell(x, y + 1, 14); if (ans) p.ch(ch, x, y + 1, 14, RED); x += 15; } else { p.ch(ch, x, y + 3, 9.5); p.zy(q[k], x + 9, y + 3, 4, 9.5); x += 13; } }); x = end; }); if (i) p.line(14, y - 3.500, 196, y - 3.500, '#e5ddcf', .2); }); });
  },
  async G() {
    const idm = await J('idioms'); IX = await J('index'); const g = allowed(), used = {}, it = [], rs = await source();
    for (const r of rs) { const l = idm.filter(x => !used[x[0]] && x[0].split(r.c).length === 2).map(x => [x, [...x[0]].filter(g).length]).sort((a, b) => b[1] - a[1]); if (l[0] && l[0][1] >= 3) { used[l[0][0][0]] = 1; it.push([r.c, l[0][0]]); } }
    const wrap = t => { const o = []; for (let i = 0; i < t.length; i += 27) o.push(t.slice(i, i + 27)); return o.slice(0, 4); }, pages = chunk(it, 10);
    return pages.map((it, pg) => (p, ans) => { head(p, '成語填空', pg, pages.length); it.forEach(([c, x], i) => { const y = 31 + i * 25.4, z = x[1].split('.'); p.text(`${pg * 10 + i + 1}.`, 14, y + 7.500, 4.6); [...x[0]].forEach((ch, j) => { const X = 23 + j * 17; if (ch === c) { p.cell(X, y, 12.5); if (ans) p.ch(ch, X, y, 12.5, RED); } else p.ch(ch, X, y, 12.5); p.zy(z[j], X + 12.3, y, 4.6, 12.5); }); wrap(x[2].replace(/\s*＆/g, '　也')).forEach((t, j) => p.text(t, 94, y + 2.6 + j * 5, 3.75)); }); });
  },
  async H() { const s = { l: 20, m: 15, s: 11 }[O.sz], z = s * .42, cw = s + z, cols = Math.floor(186 / cw), rows = Math.floor(256 / s), x0 = (210 - cols * cw) / 2; return [p => { head(p, '', 0, 1); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { p.cell(x0 + i * cw, 28 + j * s, s); p.box(x0 + i * cw + s, 28 + j * s, z, s); } }]; },
  async J() {
    const l = O.sen.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 40), pages = []; let y = 999;
    const cx = document.createElement('canvas').getContext('2d'); cx.font = `400 7px ${FK}`; l.forEach((t, i) => { const ls = ['']; for (const c of t) { if (cx.measureText(ls.at(-1) + c).width > 168) ls.push(''); ls[ls.length - 1] += c; } const h = ls.length * 10 + O.lines * 13 + 12; if (y + h > 290) { pages.push([]); y = 32; } pages.at(-1).push([i, ls, y]); y += h; });
    return pages.map((it, pg) => p => { head(p, '照樣造句', pg, pages.length); for (const [i, ls, y] of it) { p.text(`${i + 1}.`, 14, y + 4, 5.500); ls.forEach((t, j) => p.text(t, 24, y + 4 + j * 10, 7, { f: FK, b: 400 })); for (let k = 0; k < O.lines; k++) p.line(24, y + ls.length * 10 + 11 + k * 13, 196, y + ls.length * 10 + 11 + k * 13, '#8d8274', .25); } });
  }
};
// ---------- 選項與預覽 ----------
const HASANS = 'AWICDEG';
let pages = [], pn = 0, tt;
const btns = (id, o, cur) => `<div class="seg" id="${id}" role="group">${o.map(([k, n]) => `<button data-v="${k}" aria-pressed="${k == cur}">${n}</button>`).join('')}</div>`, ck = (id, on, t) => `<label class="ck"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}>${t}</label>`;
function opts() {
  const k = O.k; $('pKinds').innerHTML = Object.entries(PK).map(([i, [n, d]]) => `<button data-k="${i}" aria-pressed="${i === k}">${n}<small>${d}</small></button>`).join('');
  const bad = Object.values(kid().c).some(r => r.m); let h = '';
  if ('AWCBEG'.includes(k) && bad) h += btns('oSrc', [['range', '選到的課'], ['bad', '常錯的字']], O.src); else if ('AWCBEGD'.includes(k)) O.src = 'range';
  if ('AW'.includes(k)) h += `<div class="fl"><b>每個生字出幾個語詞</b>${btns('oPer', [[1, '1 個'], [2, '2 個'], [3, '3 個'], [6, '全部']], O.per)}</div>` + ck('oAll', O.all, '整個語詞都空出來（不勾只空這次選到的生字）');
  if (k === 'H') h += btns('oSz', [['l', '大格'], ['m', '中格'], ['s', '小格']], O.sz);
  if (k === 'I') h += `<label class="fl"><b>語詞（用空格或換行分開）</b><textarea id="oTxt">${esc(O.txt)}</textarea></label>${btns('oInv', [[0, '寫國字'], [1, '寫注音']], O.inv ? 1 : 0)}<p class="mut">黃色是要空出來的字，點一下切換。多音字會多一顆「換音」。</p><div class="chw" id="oW"></div>`;
  if (k === 'K') h += `<label class="fl"><b>要練的字</b><input class="t" id="oNm" value="${esc(O.nm)}" autocomplete="off"></label><p class="mut">不在標準字體資料裡的字，只會印格子和字，沒有分解筆順。</p>`;
  if (k === 'J') h += `<label class="fl"><b>例句（一行一題）</b><textarea id="oSen">${esc(O.sen)}</textarea></label><div class="fl"><b>每題留幾行</b>${btns('oLn', [[2, '2 行'], [3, '3 行'], [4, '4 行'], [6, '6 行']], O.lines)}</div>`;
  if (HASANS.includes(k)) h += ck('oAns', O.ans, '後面附解答'); $('pOpt').innerHTML = h;
}
async function drawW() {
  const e = $('oW'); if (!e) return; const ws = await customWords(); if (!$('oW')) return;
  $('oW').innerHTML = ws.map(([w, z, m, a]) => `<span>${[...w].map((c, i) => `<button class="k ${m[i] ? 'm' : ''}" data-x="${esc(w + i)}" aria-pressed="${m[i]}">${esc(c)}${zy(z[i])}</button>${a[i] ? `<button data-z="${esc(w + i)}" data-n="${esc(a[i])}" style="font-size:14px;min-width:40px;font-weight:700" aria-label="${esc(c)} 換讀音">換音</button>` : ''}`).join('')}</span>`).join('');
}
async function preview() {
  const n = ++pn, k = O.k; save(); $('pSave').disabled = true;
  let ps; try { ps = await BUILD[k](); if (k !== 'B' && 'AWICDEG'.includes(k)) await Promise.all((k === 'I' ? [] : R.filter(r => !r.zy)).map(r => strokes(r.c).catch(() => null))); } catch { if (n === pn) $('pv').innerHTML = '<p>練習卷沒有排好，請檢查網路後再試一次。</p>'; return; }
  if (n !== pn) return; pages = ps.map(f => [f, false]); if (O.ans && HASANS.includes(k)) pages.push(...ps.map(f => [f, true]));
  if (!pages.length) { $('pv').innerHTML = `<p>${S.zy && 'AWCDEG'.includes(k) ? '注音符號只能做「筆順描紅」，要出生字請先在上面選課本。' : 'IJK'.includes(k) ? '先輸入內容，這裡就會排好。' : `這幾課沒有適合「${PK[k][0]}」的字，多選幾課試試。`}</p>`; return; }
  await fonts(); if (n !== pn) return; const show = pages.slice(0, 4);
  $('pv').innerHTML = show.map((_, i) => `<canvas width="1050" height="1485" aria-label="第 ${i + 1} 頁預覽"></canvas>`).join('') + `<b>共 ${pages.length} 頁${pages.length > 4 ? '，這裡先顯示前 4 頁' : ''}</b>`;
  $('pv').querySelectorAll('canvas').forEach((c, i) => render(c, show[i], 5)); $('pSave').disabled = false; $('pSave').textContent = `存成 PDF（${pages.length} 頁）`;
}
const render = (c, [f, ans], k) => { const p = new Pen(c.getContext('2d'), k); f(p, ans); if (ans) p.text('解答', 105, 15, 5.500, { col: RED, al: 'right', b: 900 }); };
async function fonts() {   // 先把用到的字載好，畫布才畫得出來
  let t = ZORD + 'ˊˇˋ˙□'; const fake = { fillText: s => t += s, measureText: () => ({ width: 1 }) }, c = new Proxy(fake, { get: (o, k) => o[k] || (() => {}), set: () => true });
  for (const [f, a] of pages.slice(0, 60)) { const p = new Pen(c, 1); f(p, a); }
  try { await Promise.race([Promise.all([document.fonts.load('20px Iansui', t), document.fonts.load('500 20px "Chiron GoRound TC"', t), document.fonts.load('900 20px "Chiron GoRound TC"', t)]), new Promise(r => setTimeout(r, 6000))]); } catch {}
}
// 把每頁 JPEG 包成 PDF
function pdf(imgs) {
  const te = new TextEncoder(), parts = [], off = []; let len = 0; const add = x => { const b = typeof x === 'string' ? te.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, f) => { off[n] = len; add(n + ' 0 obj\n'); f(); add('\nendobj\n'); };
  add('%PDF-1.4\n'); obj(1, () => add('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => add(`<</Type/Pages/Count ${imgs.length}/Kids[${imgs.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
  imgs.forEach(({ d, w, h }, i) => { const n = 3 + i * 3, s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'; obj(n, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`)); obj(n + 1, () => add(`<</Length ${s.length}>>stream\n${s}\nendstream`)); obj(n + 2, () => { add(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${d.length}>>stream\n`); add(d); add('\nendstream'); }); });
  const x = len, n = 3 + imgs.length * 3; add(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
}
async function makePDF(tick) {
  const c = document.createElement('canvas'); c.width = 1680; c.height = 2376; const out = [];
  for (let i = 0; i < pages.length; i++) { tick?.(i); render(c, pages[i], 8); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); out.push({ d: new Uint8Array(await b.arrayBuffer()), w: 1680, h: 2376 }); }
  return pdf(out);
}
$('pSave').onclick = async () => {
  const b = $('pSave'), t = b.textContent; b.disabled = true; const name = `${PK[O.k][0]}${'HIJK'.includes(O.k) ? '' : O.src === 'bad' ? ' 常錯的字' : ` ${rangeHead()} ${rangeText()}`}.pdf`.replace(/[\\/:*?"<>|？！]/g, '').replace(/\s+/g, '_');
  try {
    const f = await makePDF(i => b.textContent = `正在排第 ${i + 1} / ${pages.length} 頁`);
    if (window.claude?.use) { const d = await claude.use('downloads'); if (!d) throw { code: 'unavailable' }; await d.save({ filename: name, data: f }); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    toast('PDF 已存好，可以拿去列印');
  } catch (e) { if (e?.code !== 'declined') toast(e?.code === 'rate_limited' ? '請稍等一下再存一次' : '這裡不能存檔，請用電腦或手機瀏覽器開啟本頁再試'); }
  b.disabled = false; b.textContent = t;
};
$('pKinds').onclick = e => { const b = e.target.closest('button'); if (b) { O.k = b.dataset.k; opts(); drawW(); preview(); if (innerWidth < 860) $('pOpt').scrollIntoView({ block: 'nearest' }); } };
$('pOpt').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const g = b.parentElement.id, v = b.dataset.v;
  if (b.dataset.x) { O.off[b.dataset.x] ? delete O.off[b.dataset.x] : O.off[b.dataset.x] = 1; drawW(); return preview(); } if (b.dataset.z) { O.fix[b.dataset.z] = b.dataset.n; drawW(); return preview(); }
  if (g === 'oSrc') O.src = v; if (g === 'oPer') O.per = +v; if (g === 'oSz') O.sz = v; if (g === 'oInv') O.inv = v === '1'; if (g === 'oLn') O.lines = +v; opts(); drawW(); preview();
};
$('pOpt').oninput = e => { const { id, value, checked } = e.target; if (id === 'oTxt') O.txt = value; if (id === 'oSen') O.sen = value; if (id === 'oNm') O.nm = value; if (id === 'oAll') O.all = checked; if (id === 'oAns') O.ans = checked; clearTimeout(tt); tt = setTimeout(() => { if (id === 'oTxt') drawW(); preview(); }, id === 'oTxt' || id === 'oSen' || id === 'oNm' ? 450 : 0); };
PANES.sheets = () => { opts(); drawW(); preview(); };

// ---------- 開始 ----------
drawKid(); navBadge(); drawRange(); ready();
