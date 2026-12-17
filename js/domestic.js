/* ✦ Powered by LEENAI Automation System — 国内販売 搬入リスト・写真送付 (v0.3.103 · v0.3.104 送信 有効 · M3 40 · R12Y132U2 · 決定 #470 · エンジン v0.5.232 out_domestic_send · act_domestic_sent)
   - L インボイス (国内販売 · #218) の IV 見出し (通関書類送付 の場所) に 「搬入リスト・写真送付（国内販売）」 — 全台 自動OK / 確認済 の時 (Compass入力 と同じ条件)
   - 宛先 = エンジン domestic.json の 買い手の会話 (前に 搬入リスト を送った 同じ買い手 = prev_send · 無ければ 会話の買い手側) · 初めての買い手 = 宛先 空 (下書き だけ)
   - 添付 = 重量リスト ({BKG}).xlsx (この TOOL が作る 1 シート · 隠しシート · 名前の定義 · メモ · 文書のプロパティ 0) + 写真 zip ({CT}.zip / PHOTO.zip ·
     コンテナの写真だけ · 名前 {CT}_{番号}.jpg · EXIF の 撮影場所 · メモ · 作成者 を消す (向きだけ残す) · 放射線 {CT}_RR_{番号}.jpg)
   - 送る直前の検査 (1 つでも当たれば 送らない · 下書き も作らない · 赤い理由): 仕入先 (その IV の業者) の アドレス · ドメイン · 名前 · 電話 が
     宛先 · 件名 · 本文 · 添付の名前 · Excel · zip の中の名前 に 0 (バンニング場所 の 1 行 = 住所だけ 例外 · 決定 #470) · 送信 は 宛先の社外 = 買い手のドメインだけ
   - meta.domestic_send が無いエンジン = 今までどおり (灰色の 「国内販売（通関書類は買い手側）」) */
'use strict';
window.C01 = window.C01 || {};

C01.domestic = (function () {
  var A = null, st = null;
  function api() { return A || (A = C01.app._api()); }
  function cfg() { return C01.DOMESTIC || {}; }
  function meta() { var m = api().S.meta; return m && m.domestic_send && m.domestic_send.file ? m.domestic_send : null; }
  function on() { return !!meta() && cfg().enabled !== false; }
  function actOn() { var m = meta(); return !!(m && m.act); }
  function testMode() { return cfg().sendTest !== false; }
  function isL(iv) {
    var pre = (C01.CUSTOMS && C01.CUSTOMS.domesticPrefix) || 'L';
    return String((iv && iv.iv_no) || iv || '').toUpperCase().indexOf(pre) === 0;
  }
  var SUBJ_HEAD = function (bkg) { return '[搬入リスト＆写真送付_BKG#' + bkg + ']'; };
  var LINE_MAIN = '本件、重量リストおよび写真を添付にて送付いたします。';
  var LINE_LINK = '本件、重量リストを添付にて、写真は下記リンクにて送付いたします。';
  var VAN = 'バンニング場所：';

  /* ── domestic.json (エンジン) ── */
  var loading = false;
  function load() {
    var a = api(), m = meta();
    if (!m || loading) return;
    loading = true;
    a.S.src.getJson(String(m.file)).then(function (x) { a.S.domestic = x || null; }, function () { a.S.domestic = null; }).then(function () { loading = false; a.render(); });
  }
  function data() { var S = api().S; if (S.domestic === undefined && on()) load(); return S.domestic || null; }
  function ivd(ivNo) { var d = data(); return (d && d.ivs && d.ivs[ivNo]) || null; }

  /* ── 記録 ── */
  function records(iv) {
    var S = api().S, seen = {}, out = [], undone = {};
    (S.actions || []).concat(S.mine || []).forEach(function (x) { var a = x.action || x; if (a && a.action === 'undo' && a.value) undone[a.value.action_id] = 1; });
    ((iv && iv.domestic_sent) || []).forEach(function (x) { seen[x.action_id] = 1; out.push({ action_id: x.action_id, by: x.by, at: x.at, value: x.value || {} }); });
    (S.actions || []).concat(S.mine || []).forEach(function (x) {
      var a = x.action || x;
      if (a && a.action === 'domestic_sent' && a.iv === (iv && iv.iv_no) && !seen[a.action_id]) { seen[a.action_id] = 1; out.push({ action_id: a.action_id, by: a.by, at: a.at, value: a.value || {}, pending: true }); }
    });
    return out.filter(function (x) { return !undone[x.action_id]; }).sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); });
  }
  function lastLive(iv) { return records(iv).filter(function (x) { return !x.value.test && !x.value.draft; })[0] || null; }
  function lastDraft(iv) { return records(iv).filter(function (x) { return !x.value.test && x.value.draft; })[0] || null; }
  function seenMail(ivNo) { var d = ivd(ivNo); var s = (d && d.sent_seen) || []; return s.length ? s[s.length - 1] : null; }

  /* ── 見出しのボタン ── */
  function lacks(g) {
    var rows = (g.rows || []).filter(function (x) { return x.kind !== 'missing'; });
    var out = [];
    var notOk = rows.filter(function (x) { return !(x.st === '自動OK' || x.st === '確認済'); }).length;
    if (!rows.length) out.push('CT なし');
    if (notOk) out.push('未完了 ' + notOk + '台');
    if (!(g.iv && g.iv.bkg_no)) out.push('BKG なし');
    return out;
  }
  function headerBtn(g) {
    var a = api(), iv = g.iv, esc = a.esc;
    if (!on() || !actOn() || !isL(iv)) return null;
    a.S.domesticG = a.S.domesticG || {};
    a.S.domesticG[iv.iv_no] = g;
    var l = lastLive(iv), sm = seenMail(iv.iv_no), dr = lastDraft(iv);
    var who = function (x) { return a.staffName(x) || x || ''; };
    if (l || sm) {
      var at = l ? l.at : sm.at, by = l ? l.by : sm.from;
      return '<button class="c01-done c01-dsent" data-dsend="' + esc(iv.iv_no) + '" title="' + esc('搬入リスト・写真 送付済 ' + String(at).slice(0, 16).replace('T', ' ') + ' · ' + who(by) +
        (l ? '' : '（エンジンが受信したメール）') + ' — 押すと もう一度送れます') + '">✓ 搬入リスト送付済 ' + esc(a.md(String(at).slice(0, 10))) + ' · ' + esc(who(by)) + '</button>';
    }
    var dmark = dr ? ' <small class="c01-cdraftmark" data-ddraftmark title="' + esc('下書きを保存 ' + String(dr.at).slice(0, 16).replace('T', ' ') + ' · ' + who(dr.by) + ' — Outlook で送ると 送付済 になります') + '">下書き作成済 ' + esc(a.md(String(dr.at).slice(0, 10))) + '</small>' : '';
    var miss = lacks(g);
    if (miss.length) return '<button class="c01-blocked c01-dsend-off" data-dsend="' + esc(iv.iv_no) + '" data-dsend-off="1" title="' + esc('まだ送れません: ' + miss.join(' · ')) + '">搬入リスト・写真送付（国内販売）</button>' + dmark;
    return '<button class="c01-btn-pri c01-dsend" data-dsend="' + esc(iv.iv_no) + '" title="買い手へ 重量リスト（Excel）と コンテナの写真を 返信で送ります（送る前に確認窓 · 仕入先の情報は入りません）">✉ 搬入リスト・写真送付（国内販売）</button>' + dmark;
  }

  /* ── 小さな道具 ── */
  function u8(s) { return new TextEncoder().encode(String(s)); }
  function xe(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function b64(u) { var s = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(s); }
  function domOf(a) { a = String(a || '').trim().toLowerCase(); var i = a.lastIndexOf('@'); return i >= 0 ? a.slice(i + 1) : ''; }
  function ourDom() { return String((C01.CUSTOMS && C01.CUSTOMS.ourDomain) || '').toLowerCase(); }
  var ADDR_RE = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;
  function parseAddrs(t) { return String(t || '').split(/[\s,;、，]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }

  /* ── 重量リスト (xlsx · 1 シート · 隠しシート · 名前の定義 · メモ · 文書のプロパティ 0) ── */
  var X_HEAD = ['No', 'CONTAINER NUMBERS', 'SEAL NUMBERS', 'DESCRIPTION OF PACKAGES AND GOODS', 'TYPE', 'MEASUREMENT (M3)', 'QUANTITY', '', 'NET WEIGHT (KG)', 'TARE WEIGHT (KG)', 'GROSS WEIGHT (KG)'];
  var X_LABELS = ['CONTAINER LOADING PLAN', 'BOOKING NO :', 'SHIPPING MARK :', 'NO MARK', 'TOTAL', 'BALES'].concat(X_HEAD);
  var X_PARTS = ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/worksheets/sheet1.xml'];
  var SHEET = 'LOADING PLAN';
  function colName(i) { var s = ''; i += 1; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function numOk(v) { return typeof v === 'number' && isFinite(v); }
  /* v0.3.104 (決定 #471): MEASUREMENT (M3) = 1 CT 40 · 合計 = CT 数 × 40 (si_excel.js · 今の手作りの重量リストと同じ) */
  function m3Per() { var v = Number(cfg().m3PerCt); return v > 0 ? v : 40; }
  function xlsxRows(o) {
    var rows = [], wl = o.rows || [];
    rows.push([{ v: 'CONTAINER LOADING PLAN', s: 2 }]);
    rows.push([]);
    rows.push([{ v: 'BOOKING NO :', s: 1 }, { v: o.bkg || '', s: 1 }]);
    rows.push([{ v: 'SHIPPING MARK :', s: 1 }, { v: o.mark || 'NO MARK' }]);
    rows.push([]);
    rows.push(X_HEAD.map(function (h) { return { v: h, s: 3 }; }));
    var sum = { q: 0, n: 0, t: 0, g: 0, m: 0 };
    wl.forEach(function (r, i) {
      var g = numOk(r.g_w) ? r.g_w : (numOk(r.n_w) && numOk(r.t_w) ? r.n_w + r.t_w : null);
      if (numOk(r.m3)) sum.m += r.m3; if (numOk(r.bales)) sum.q += r.bales; if (numOk(r.n_w)) sum.n += r.n_w; if (numOk(r.t_w)) sum.t += r.t_w; if (numOk(g)) sum.g += g;
      rows.push([{ v: i + 1, s: 4 }, { v: r.ct || '', s: 4 }, { v: r.seal || '', s: 4 }, { v: r.item || '', s: 4 }, { v: r.type || '', s: 4 }, { v: numOk(r.m3) ? r.m3 : '', s: 4 },
        { v: numOk(r.bales) ? r.bales : '', s: 5 }, { v: 'BALES', s: 4 }, { v: numOk(r.n_w) ? r.n_w : '', s: 5 }, { v: numOk(r.t_w) ? r.t_w : '', s: 5 }, { v: numOk(g) ? g : '', s: 5 }]);
    });
    rows.push([{ v: 'TOTAL', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: '', s: 3 }, { v: sum.m, s: 6 }, { v: sum.q, s: 6 }, { v: 'BALES', s: 3 }, { v: sum.n, s: 6 }, { v: sum.t, s: 6 }, { v: sum.g, s: 6 }]);
    return rows;
  }
  function xlsx(o) {
    var rows = xlsxRows(o);
    var sd = rows.map(function (r, ri) {
      return '<row r="' + (ri + 1) + '">' + r.map(function (c, ci) {
        var ref = colName(ci) + (ri + 1), s = c.s ? ' s="' + c.s + '"' : '';
        if (c.v === '' || c.v == null) return c.s ? '<c r="' + ref + '"' + s + '/>' : '';
        if (typeof c.v === 'number') return '<c r="' + ref + '"' + s + '><v>' + c.v + '</v></c>';
        return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t>' + xe(c.v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    var W = [5, 18, 15, 30, 8, 12, 10, 7, 14, 14, 15];
    var cols = '<cols>' + W.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    var X = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var parts = {
      '[Content_Types].xml': H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels': H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': H + '<workbook ' + X + ' ' + R + '><sheets><sheet name="' + SHEET + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': H + '<styleSheet ' + X + '><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>' +
        '<fonts count="3"><font><sz val="11"/><name val="Meiryo UI"/></font><font><b/><sz val="11"/><name val="Meiryo UI"/></font><font><b/><sz val="20"/><name val="Meiryo UI"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
        '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
        '<xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      'xl/worksheets/sheet1.xml': H + '<worksheet ' + X + ' ' + R + '><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="18"/>' + cols +
        '<sheetData>' + sd + '</sheetData><pageMargins left="0.5" right="0.5" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>'
    };
    var d = new Date(2026, 0, 1);
    return C01.zipStore(X_PARTS.map(function (n) { return { name: n, data: u8(parts[n]), date: d }; }));
  }
  /* 無圧縮 ZIP (この TOOL の zipStore が作るもの) を読む — 中央ディレクトリ → [{name, data}] (圧縮されたものは 読めない = 失敗) */
  function readZip(z) {
    var dv = new DataView(z.buffer, z.byteOffset, z.byteLength), e = -1;
    for (var i = z.length - 22; i >= Math.max(0, z.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('ZIP の終わりがありません');
    var n = dv.getUint16(e + 10, true), off = dv.getUint32(e + 16, true), out = [], td = new TextDecoder();
    for (var k = 0; k < n; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) throw new Error('ZIP の目次が壊れています');
      var meth = dv.getUint16(off + 10, true), size = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), xl = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lo = dv.getUint32(off + 42, true);
      var name = td.decode(z.subarray(off + 46, off + 46 + nl));
      if (meth !== 0) throw new Error('圧縮された中身 (' + name + ')');
      var lnl = dv.getUint16(lo + 26, true), lxl = dv.getUint16(lo + 28, true), st0 = lo + 30 + lnl + lxl;
      out.push({ name: name, data: z.subarray(st0, st0 + size) });
      off += 46 + nl + xl + cl;
    }
    return out;
  }
  /* 作った Excel を読み直して検査 — o = {bkg, others: [ほかの IV · BKG], forbid} → {ok, why: [], text} */
  function xlsxCheck(z, o) {
    var why = [], text = '';
    try {
      var es = readZip(z), names = es.map(function (x) { return x.name; }).sort();
      if (names.join('|') !== X_PARTS.slice().sort().join('|')) why.push('Excel の中身が決まった形ではありません（' + names.filter(function (n) { return X_PARTS.indexOf(n) < 0; }).join(' / ') + '）');
      var get = function (n) { var e = es.filter(function (x) { return x.name === n; })[0]; return e ? new TextDecoder().decode(e.data) : ''; };
      var wb = get('xl/workbook.xml'), sh = get('xl/worksheets/sheet1.xml');
      if ((wb.match(/<sheet\s/g) || []).length !== 1) why.push('Excel のシートが 1 つではありません');
      if (/state="(hidden|veryHidden)"/.test(wb) || /definedName/.test(wb)) why.push('Excel に 隠しシート · 名前の定義 があります');
      if (names.some(function (n) { return /docProps|comments|vmlDrawing|customXml|externalLink|threadedComment/i.test(n); })) why.push('Excel に 文書のプロパティ · メモ があります');
      if (/<f>/.test(sh)) why.push('Excel に 式 があります');
      var ts = [], re = /<t>([\s\S]*?)<\/t>/g, m;
      while ((m = re.exec(sh))) ts.push(m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
      text = ts.join('\n');
      var allowed = X_LABELS.concat([o.bkg || '', o.mark || 'NO MARK']).concat((o.rows || []).reduce(function (s, r) { return s.concat([r.ct, r.seal, r.item, r.type]); }, []).filter(Boolean).map(String));
      var odd = ts.filter(function (t) { return allowed.indexOf(t) < 0; });
      if (odd.length) why.push('Excel に 項目の外の文字があります（' + odd.slice(0, 3).join(' / ') + '）');
      var alnum = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      var all = alnum(text);
      var hitO = (o.others || []).filter(function (x) { var k = alnum(x); return k.length >= 5 && k !== alnum(o.bkg) && all.indexOf(k) >= 0; });
      if (hitO.length) why.push('Excel に ほかの IV · BKG の文字があります');
      /* v0.3.104: M3 (F 列) = 行ごとに 40 · TOTAL = CT 数 × 40 · ほかの数字 0 */
      if (o.rows) {
        var fv = {}, rf = /<c r="F(\d+)"[^>]*><v>([^<]*)<\/v><\/c>/g, mf, nR = o.rows.length, per = m3Per(), want = {};
        while ((mf = rf.exec(sh))) fv[mf[1]] = Number(mf[2]);
        for (var ri = 0; ri < nR; ri++) want[7 + ri] = per;
        want[7 + nR] = nR * per;
        var fk = Object.keys(fv).sort().join('|'), wk = Object.keys(want).sort().join('|');
        if (fk !== wk || Object.keys(want).some(function (k) { return fv[k] !== want[k]; })) why.push('Excel の MEASUREMENT (M3) が 1 CT ' + per + ' · 合計 ' + (nR * per) + ' ではありません');
      }
    } catch (e) { why.push('Excel を読み直せません: ' + e.message); }
    return { ok: !why.length, why: why, text: text };
  }

  /* ── 写真の情報を消す (JPEG = APP1〜APP15 · COM を消し 向き (Orientation) だけの小さな EXIF を残す · PNG = 文字 · EXIF の塊を消す) ── */
  function exifOrient(seg) {
    /* seg = APP1 の中身 ("Exif\0\0" + TIFF) → Orientation (1〜8) か 0 */
    if (seg.length < 14 || String.fromCharCode(seg[0], seg[1], seg[2], seg[3]) !== 'Exif') return 0;
    var t = seg.subarray(6), le = t[0] === 0x49, dv = new DataView(t.buffer, t.byteOffset, t.byteLength);
    var g16 = function (o) { return dv.getUint16(o, le); }, g32 = function (o) { return dv.getUint32(o, le); };
    try {
      var ifd = g32(4), n = g16(ifd);
      for (var i = 0; i < n; i++) { var e = ifd + 2 + i * 12; if (g16(e) === 0x0112) { var v = g16(e + 8); return v >= 1 && v <= 8 ? v : 0; } }
    } catch (x) { return 0; }
    return 0;
  }
  function orientApp1(v) {
    /* "Exif\0\0" + II*\0 + IFD0 (1 項目 Orientation) + 次の IFD 0 */
    var b = new Uint8Array(6 + 8 + 2 + 12 + 4), dv = new DataView(b.buffer);
    b.set([0x45, 0x78, 0x69, 0x66, 0, 0, 0x49, 0x49, 0x2A, 0]);
    dv.setUint32(10, 8, true); dv.setUint16(14, 1, true);
    dv.setUint16(16, 0x0112, true); dv.setUint16(18, 3, true); dv.setUint32(20, 1, true); dv.setUint16(24, v, true); dv.setUint32(28, 0, true);
    return b;
  }
  function jpegClean(d) {
    if (!(d[0] === 0xFF && d[1] === 0xD8)) throw new Error('JPEG ではありません');
    var parts = [d.subarray(0, 2)], p = 2, orient = 0, removed = 0;
    while (p + 4 <= d.length) {
      if (d[p] !== 0xFF) throw new Error('JPEG の形が違います');
      var mk = d[p + 1];
      if (mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)) { parts.push(d.subarray(p, p + 2)); p += 2; continue; }
      if (mk === 0xFF) { p += 1; continue; }
      var len = (d[p + 2] << 8) | d[p + 3];
      if (mk === 0xDA) { parts.push(d.subarray(p)); p = d.length; break; }          /* 画像の本体 (SOS 以降) はそのまま */
      var seg = d.subarray(p, p + 2 + len);
      if ((mk >= 0xE1 && mk <= 0xEF) || mk === 0xFE) {
        if (mk === 0xE1 && !orient) orient = exifOrient(seg.subarray(4));
        removed += 1;
      } else parts.push(seg);
      p += 2 + len;
    }
    if (orient && orient !== 1) {
      var ex = orientApp1(orient), hd = new Uint8Array(4);
      hd[0] = 0xFF; hd[1] = 0xE1; hd[2] = ((ex.length + 2) >> 8) & 0xFF; hd[3] = (ex.length + 2) & 0xFF;
      var at = parts[1] && parts[1][1] === 0xE0 ? 2 : 1;                           /* APP0 (JFIF) の後ろ */
      parts.splice(at, 0, hd, ex);
    }
    var n = parts.reduce(function (s, x) { return s + x.length; }, 0), out = new Uint8Array(n), q = 0;
    parts.forEach(function (x) { out.set(x, q); q += x.length; });
    return { data: out, orient: orient, removed: removed };
  }
  /* 検査: APP1 = 向きだけの EXIF (1 項目 0x0112) か 無し · APP2〜15 · COM 0 */
  function jpegCheck(d) {
    var p = 2;
    while (p + 4 <= d.length) {
      var mk = d[p + 1];
      if (mk === 0xDA) return '';
      if (mk === 0xD8 || mk === 0x01 || (mk >= 0xD0 && mk <= 0xD7)) { p += 2; continue; }
      var len = (d[p + 2] << 8) | d[p + 3];
      if (mk === 0xFE || (mk >= 0xE2 && mk <= 0xEF)) return '写真に 情報 (メモ · 作成者 など) が残っています';
      if (mk === 0xE1) {
        var s = d.subarray(p + 4, p + 2 + len);
        if (s.length !== 32 || String.fromCharCode(s[0], s[1], s[2], s[3]) !== 'Exif' || s[14] !== 1 || s[15] !== 0 || s[16] !== 0x12 || s[17] !== 0x01) return '写真に EXIF (撮影場所など) が残っています';
      }
      p += 2 + len;
    }
    return '';
  }
  var PNG_DROP = ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'];
  function pngClean(d) {
    var sig = [0x89, 0x50, 0x4E, 0x47];
    if (sig.some(function (x, i) { return d[i] !== x; })) throw new Error('PNG ではありません');
    var parts = [d.subarray(0, 8)], p = 8, removed = 0, dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
    while (p + 12 <= d.length) {
      var len = dv.getUint32(p), type = String.fromCharCode(d[p + 4], d[p + 5], d[p + 6], d[p + 7]);
      if (PNG_DROP.indexOf(type) >= 0) removed += 1; else parts.push(d.subarray(p, p + 12 + len));
      p += 12 + len;
      if (type === 'IEND') break;
    }
    var n = parts.reduce(function (s, x) { return s + x.length; }, 0), out = new Uint8Array(n), q = 0;
    parts.forEach(function (x) { out.set(x, q); q += x.length; });
    return { data: out, orient: 0, removed: removed };
  }
  function cleanPhoto(name, d) {
    var ext = String(name).toLowerCase().split('.').pop();
    if (ext === 'jpg' || ext === 'jpeg') return { ext: 'jpg', r: jpegClean(d) };
    if (ext === 'png') return { ext: 'png', r: pngClean(d) };
    return null;                                                    /* HEIC など = 消せない → 入れない */
  }

  /* ── 仕入先の文字の検査 (名前 · 電話 · アドレス · ドメイン) ── */
  function digitsRuns(t) {
    var out = [], re = /[0-9０-９][0-9０-９\-－ー‐()（）\s.+]{7,}[0-9０-９]/g, m;
    while ((m = re.exec(String(t || '')))) {
      var d = m[0].replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\D/g, '');
      if (d.length >= 9) out.push(d);
    }
    return out;
  }
  function textHits(t, fb, noNames) {
    var s = String(t || ''), low = s.toLowerCase(), hits = [];
    if (!noNames) (fb.names || []).forEach(function (n) { if (n && n.length >= 2 && low.indexOf(String(n).toLowerCase()) >= 0) hits.push('名前「' + n + '」'); });
    var runs = digitsRuns(s);
    (fb.tels || []).forEach(function (tel) { if (runs.some(function (r) { return r.indexOf(tel) >= 0 || (tel.length >= 9 && tel.indexOf(r) >= 0 && r.length >= 9); })) hits.push('電話「' + tel + '」'); });
    (fb.addrs || []).forEach(function (a) { if (a && low.indexOf(String(a).toLowerCase()) >= 0) hits.push('アドレス「' + a + '」'); });
    (fb.doms || []).forEach(function (d) { if (d && low.indexOf('@' + String(d).toLowerCase()) >= 0 || (d && new RegExp('(^|[^a-z0-9.-])' + String(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9-])', 'i').test(s))) hits.push('ドメイン「' + d + '」'); });
    return hits.filter(function (x, i, xs) { return xs.indexOf(x) === i; });
  }
  /* 本文の検査: バンニング場所 の 1 行は 名前の検査だけ外す (住所 · 決定 #470) — 電話 · アドレス は その行も */
  function bodyHits(body, fb) {
    var lines = String(body || '').split(/\r?\n/), hits = [];
    lines.forEach(function (l) { textHits(l, fb, l.indexOf(VAN) === 0).forEach(function (h) { if (hits.indexOf(h) < 0) hits.push(h); }); });
    return hits;
  }
  /* 宛先の検査 → {send: [理由], draft: [理由]} */
  function recipWhy(rc, d) {
    var draft = [], send = [], fb = (d && d.forbid) || {}, th = d && d.thread, our = ourDom();
    var all = rc.to.concat(rc.cc);
    if (!rc.to.length) draft.push('宛先 (To) がありません');
    var bad = all.filter(function (a) { return !ADDR_RE.test(a); });
    if (bad.length) draft.push('アドレスの形が違います: ' + bad.join(' / '));
    var ven = all.filter(function (a) { return (fb.addrs || []).indexOf(a) >= 0 || (fb.doms || []).indexOf(domOf(a)) >= 0; });
    if (ven.length) draft.push('宛先に 仕入先（業者）のアドレスがあります: ' + ven.join(' / '));
    if (!th || !th.buyer_known) send.push('初めての買い手です — 宛先を確かめて 「下書きで保存」 → Outlook で送ってください');
    else {
      var ok = th.buyer_doms || [];
      var ext = all.filter(function (a) { return domOf(a) !== our && ok.indexOf(domOf(a)) < 0 && ok.indexOf(a) < 0; });   /* 無料メールの買い手 = エンジンが アドレスそのまま */
      if (ext.length) send.push('宛先に 買い手（' + ok.join(' · ') + '）以外の 社外アドレスがあります: ' + ext.join(' / '));
    }
    return { draft: draft, send: send };
  }

  /* ── 確認窓 ── */
  function recips() {
    var me = String((LEENAI.user || {}).email || '').toLowerCase(), seen = {};
    var pick = function (xs) { return xs.filter(function (a) { if (!a || a === me || seen[a]) return false; seen[a] = 1; return true; }); };
    return { to: pick(parseAddrs(st.editTo)), cc: pick(parseAddrs(st.editCc)) };
  }
  function subject() {
    var d = st.d || {}, th = d.thread, head = SUBJ_HEAD(d.bkg || st.iv.bkg_no || '');
    var s = st.editSubj != null ? st.editSubj : (th ? head + 'RE: ' + th.subject : head);
    return s;
  }
  function fullSubject(forDraft) { return (testMode() && !forDraft ? '[test] ' : '') + subject(); }
  function fill(t, o) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function defaultBody(link) {
    var d = st.d || {}, th = d.thread, me = LEENAI.user || {};
    var nm = th && th.to && th.to[0] && th.to[0].n ? th.to[0].n : '';
    var sig = fill((C01.CUSTOMS || {}).signature || '', { name: me.name || '', email: me.email || '' });
    return (nm ? nm + ' 様' : '○○ 様') + '\n\n' + (link ? LINE_LINK : LINE_MAIN) + '\n\n' + 'BKG#' + (d.bkg || '') + '\n' + VAN + ((d.vanning && d.vanning.addr) || '') + '\n\n' +
      '宜しくお願い致します。\n\n' + sig + '\n\n' + ((C01.CUSTOMS || {}).footer || '✦ Powered by LEENAI Automation System');
  }
  function bodyHtml(t) {
    var esc = api().esc;
    return '<div style="font-family:\'Meiryo\',\'Yu Gothic\',sans-serif;font-size:10.5pt">' + esc(String(t || '')).replace(/\n/g, '<br>') + '</div>';
  }
  function linkOverBytes() {
    var m = Number(cfg().linkOverMB), x = Number(cfg().attachMaxMB), b = (m > 0 ? m : 20) * 1048576;
    return x > 0 ? Math.min(b, Math.floor(x * 1048576)) : b;    /* v0.3.121: 添付は 1 回で送れる大きさまで (attachMaxMB) */
  }
  /* v0.3.121: 放射線の写真は 大きさが一覧に無い (0) → 窓の見積もりより 実際の zip が大きいことがある */
  function linkBody(t) { t = String(t || ''); return t.indexOf(LINE_MAIN) >= 0 ? t.replace(LINE_MAIN, LINE_LINK) : t; }
  function sizeUnknown(plan) { return !!(plan && plan.files.some(function (f) { return !f.size; })); }
  function others(ivNo) {
    var out = [];
    (((api().S.jik || {}).ivs) || []).forEach(function (x) { if (x.iv_no !== ivNo) { out.push(x.iv_no); if (x.bkg_no) out.push(x.bkg_no); } });
    return out;
  }
  function wlRows() {
    var d = st.d || {}, g = st.g || {}, byCid = {};
    (d.wl || []).forEach(function (w) { byCid[w.container_id] = w; });
    /* 画面 (実況表) の行 · 値 (人の値 · 確認済 も入る) = 送る値 · 型 · 品目 は エンジンの行から */
    return (g.rows || []).filter(function (x) { return x.kind !== 'missing' && !x.over && x.r; }).map(function (x) {
      var w = byCid[x.r.container_id] || {}, v = x.vals || {};
      var n = function (k) { var y = v[k] != null ? v[k] : x.r[k]; return y === '' || y == null ? null : Number(y); };
      var nw = n('n_w'), tw = n('t_w');
      return { container_id: x.r.container_id, ct: v.ct || x.r.ct || '', seal: v.seal || x.r.seal || '', item: w.item || x.r.item || (st.iv.item || ''), type: w.type || '',
        bales: n('bales'), n_w: nw, t_w: tw, g_w: numOk(nw) && numOk(tw) ? nw + tw : null, m3: m3Per(), st: x.st };
    });
  }
  /* 写真の一覧 (エンジンの photos/{IV}.json · コンテナの写真の種類だけ) */
  function photoPlan() {
    var d = st.d || {}, ph = st.ph || {}, labels = (api().S.domestic || {}).photo_labels || ['cargo', 'interior', 'door', 'seal', 'side_ct', 'tare_plate'];
    var rows = wlRows(), cts = {}, out = [], skip = { kind: 0, ext: 0 }, noPhoto = [];
    rows.forEach(function (r) { cts[r.container_id] = r.ct; });
    (ph.containers || []).forEach(function (c) {
      if (!cts[c.container_id]) return;
      var n = 0;
      (c.photos || []).forEach(function (p) {
        if (labels.indexOf(p.label) < 0) { skip.kind += 1; return; }
        var ext = String(p.path || '').toLowerCase().split('.').pop();
        if (['jpg', 'jpeg', 'png'].indexOf(ext) < 0) { skip.ext += 1; return; }
        n += 1;
        out.push({ ct: cts[c.container_id], path: p.path, size: p.size || 0, ext: ext === 'png' ? 'png' : 'jpg', no: n });
      });
      if (!n) noPhoto.push(cts[c.container_id]);
    });
    var one = rows.length === 1 ? rows[0].ct : '';
    var rr = (st.rr || []).map(function (p, i) { return { ct: one, path: p.path, size: p.size || 0, ext: String(p.path).toLowerCase().split('.').pop() === 'png' ? 'png' : 'jpg', no: i + 1, rr: true }; });
    var all = out.concat(rr);
    all.forEach(function (x) { x.name = (x.rr ? (x.ct ? x.ct + '_RR_' : 'RR_') : x.ct + '_') + (x.no < 10 ? '0' : '') + x.no + '.' + x.ext; });
    return { files: all, photos: out.length, rr: rr.length, skip: skip, noPhoto: noPhoto, zipName: one ? one + '.zip' : 'PHOTO.zip', bytes: all.reduce(function (s, x) { return s + x.size; }, 0) };
  }
  function xlsxName() { return '重量リスト (' + ((st.d && st.d.bkg) || '') + ').xlsx'; }

  function open(ivNo, off) {
    var a = api(), iv = a.ivById(ivNo), g = (a.S.domesticG || {})[ivNo], d = ivd(ivNo);
    if (!on() || !iv || !g) return;
    if (off) { a.toast('まだ送れません: ' + lacks(g).join(' · '), 'error'); return; }
    if (!d) { a.toast('エンジンの 国内販売 の情報 (domestic.json) に この IV がありません — 改善依頼 で連絡してください', 'error'); return; }
    var th = d.thread, ours = (api().S.domestic || {}).cc_ours || [];
    st = { iv: iv, g: g, d: d, step: '準備中', ph: null, rr: [], err: [], busy: false, reply: null, sendErr: '', again: false, built: null,
      editTo: th ? th.to.map(function (x) { return x.a; }).join(', ') : '', editCc: (th ? th.cc.map(function (x) { return x.a; }) : []).concat(ours).join(', '), editSubj: null, body: null };
    st.body = defaultBody(false);
    a.S.modal = { kind: 'domestic', iv: ivNo };
    draw();
    var src = a.S.src;
    var pPh = src.getJson('photos/' + ivNo + '.json').then(function (x) { return x; }, function () { return null; });
    var pRr = typeof src.customsFileBytes === 'function' ? src.customsFileBytes(ivNo + '/_RR/_kinds.json').then(function (b) {
      var k = JSON.parse(new TextDecoder().decode(b));
      return (k.sets || []).reduce(function (s, x) { return s.concat((x.photos || []).map(function (p) { return { path: ivNo + '/_RR/' + x.set + '/' + p.file, size: p.size || 0 }; })); }, []);
    }).catch(function () { return []; }) : Promise.resolve([]);
    var pRe = th && a.graphMode() && typeof src.domesticFind === 'function' ? src.domesticFind(d.bkg, ivNo, th.ks || []).catch(function (e) { st.err.push('会話の検索: ' + e.message); return null; }) : Promise.resolve(null);
    Promise.all([pPh, pRr, pRe]).then(function (r) {
      if (!st || st.iv.iv_no !== ivNo) return;
      st.ph = r[0]; st.rr = r[1] || []; st.reply = r[2];
      st.step = '完了';
      st.plan = photoPlan();
      if (st.plan.bytes > linkOverBytes()) st.body = defaultBody(true);
      draw();
    });
  }
  /* 添付を作る (写真を読む · 情報を消す · zip · Excel) — 送る · 下書き の時だけ */
  function build() {
    var a = api(), src = a.S.src, plan = st.plan, ivNo = st.iv.iv_no;
    if (!plan || !plan.files.length) return Promise.reject(new Error('写真がありません'));
    if (typeof src.customsFileBytes !== 'function') return Promise.reject(new Error('この画面では写真を読めません'));
    var got = [], i = 0, cleaned = 0, drop = [];
    var next = function () {
      if (i >= plan.files.length) return Promise.resolve();
      var f = plan.files[i++];
      st.step = '写真を読んでいます ' + i + '/' + plan.files.length; draw();
      return src.customsFileBytes(f.path).then(function (b) {
        var c = cleanPhoto(f.name, b);
        if (!c) { drop.push(f.name); return next(); }
        cleaned += c.r.removed ? 1 : 0;
        got.push({ name: f.name, data: c.r.data });
        return next();
      });
    };
    return next().then(function () {
      st.step = 'zip · Excel を作っています'; draw();
      var zip = C01.zipStore(got.map(function (x) { return { name: x.name, data: x.data }; }));
      var rows = wlRows();
      var xs = xlsx({ bkg: st.d.bkg, rows: rows });
      return { zip: zip, zipName: plan.zipName, xlsx: xs, xlsxName: xlsxName(), entries: got.map(function (x) { return x.name; }), cleaned: cleaned, drop: drop, rows: rows, iv: ivNo };
    });
  }
  /* zip の中の名前の検査 → 決まった形でない名前 ({CT}_NN · {CT}_RR_NN · RR_NN (CT が 2 つ以上の時の 放射線) · .jpg / .png だけ · フォルダ · .. は 不可)
     v0.3.120 (R12Y191U8): CT が 2 つ以上 + 放射線 の時 「RR_01.jpg」 の RR を CT と読んで 止めていた → RR_ + 数字 は CT と読まない */
  var ZIP_NAME_RE = /^(?:(?!RR_\d)([A-Z0-9]+)_)?(RR_)?\d{2,3}\.(jpg|png)$/;
  function zipNameBad(names, cts) {
    return (names || []).filter(function (n) { var m = ZIP_NAME_RE.exec(String(n)); return !m || (m[1] && (cts || []).indexOf(m[1]) < 0); });
  }
  /* 作ったものの検査 (送る直前) → 理由 */
  function builtWhy(b) {
    var why = [], fb = st.d.forbid || {};
    var xc = xlsxCheck(b.xlsx, { bkg: st.d.bkg, rows: b.rows, others: others(st.iv.iv_no) });
    why = why.concat(xc.why);
    var xh = textHits(xc.text, fb);
    if (xh.length) why.push('Excel に 仕入先の ' + xh.join(' · ') + ' があります');
    try {
      var es = readZip(b.zip), cts = b.rows.map(function (r) { return r.ct; });
      var bad = zipNameBad(es.map(function (e) { return e.name; }), cts);
      if (bad.length) why.push('zip の中の名前が決まった形ではありません: ' + bad.slice(0, 3).join(' / '));
      es.forEach(function (e) { if (/\.jpg$/.test(e.name)) { var w = jpegCheck(e.data); if (w && why.indexOf(w) < 0) why.push(w); } });
      if (!es.length) why.push('zip に写真がありません');
    } catch (e) { why.push('zip を読み直せません: ' + e.message); }
    var nh = textHits([b.xlsxName, b.zipName].concat(b.entries).join('\n'), fb);
    if (nh.length) why.push('添付の名前に 仕入先の ' + nh.join(' · ') + ' があります');
    return why;
  }
  function textWhy() {
    var why = [], fb = st.d.forbid || {}, van = st.d.vanning || {};
    var sh = textHits(subject(), fb);
    if (sh.length) why.push('件名に 仕入先の ' + sh.join(' · ') + ' があります');
    var bh = bodyHits(st.body, fb);
    if (bh.length) why.push('本文に 仕入先の ' + bh.join(' · ') + ' があります');
    var vl = String(st.body || '').split(/\r?\n/).filter(function (l) { return l.indexOf(VAN) === 0; });
    if (vl.length !== 1 || !vl[0].slice(VAN.length).trim()) why.push('本文の 「' + VAN + '」 の住所がありません（1 行 · 1 か所）');
    if ((van.has_name || []).length && vl.length && (van.has_name || []).some(function (n) { return vl[0].indexOf(n) >= 0; })) why.push('バンニング場所の住所に 会社の名前があります — 住所だけにしてください');
    if (String(st.body || '').indexOf('BKG#' + st.d.bkg) < 0) why.push('本文に BKG#' + st.d.bkg + ' がありません');
    return why;
  }
  function commonWhy() {
    var why = lacks(st.g).map(function (x) { return 'まだ送れません: ' + x; });
    var p = st.plan;
    if (!p) why.push('写真の一覧を読めません');
    else if (!p.photos) why.push('コンテナの写真がありません');
    else if (p.noPhoto.length) why.push('写真の無い CT があります: ' + p.noPhoto.join(' / '));
    var miss = wlRows().filter(function (r) { return !r.ct || !numOk(r.n_w) || !numOk(r.t_w) || !numOk(r.bales); });
    if (miss.length) why.push('重量リストの値が足りません: ' + miss.map(function (r) { return r.ct || '?'; }).join(' / '));
    return why.concat(textWhy());
  }
  function blockers(forDraft) {
    var a = api(), why = [];
    if (!a.graphMode() || !(LEENAI.user && LEENAI.user.email) || typeof a.S.src.domesticSend !== 'function') why.push('Microsoft 365 でログインした職員だけ 送信 · 下書き ができます');
    if (st.step !== '完了') why.push('準備中です');
    var rw = recipWhy(recips(), st.d);
    return why.concat(commonWhy(), rw.draft, forDraft ? [] : rw.send);
  }

  function draw() {
    var a = api(), esc = a.esc;
    if (!st) return;
    var d = st.d, th = d.thread, rc = recips(), plan = st.plan;
    var bS = blockers(false), bD = blockers(true);
    var row = function (k, v) { return '<tr><th>' + esc(k) + '</th><td>' + v + '</td></tr>'; };
    var how = th ? (th.how === 'prev_send' ? '前に 搬入リスト を送った 同じ買い手の宛先（' + esc(a.md(String((th.last || {}).at || '').slice(0, 10))) + ' の会話）' : '買い手との会話の 一番新しい 買い手のメール') :
      '<b class="c01-red">初めての買い手です（前に 搬入リスト を送った記録がありません）— 宛先を入れて 「下書きで保存」 → Outlook で確かめて送ってください</b>';
    var where = st.reply ? '自分のメールの会話に 返信' : (th ? '新しいメール（会話は 自分のメールボックスにありません · 件名 RE:）' : '新しいメール');
    var ph = plan ? 'コンテナの写真 ' + plan.photos + ' 枚' + (plan.rr ? ' · 放射線 ' + plan.rr + ' 枚' : '') + ' · ' + (Math.round(plan.bytes / 104857.6) / 10) + ' MB' +
      (plan.skip.kind ? ' · 書類 · 検査 · 分類なし の写真 ' + plan.skip.kind + ' 枚は 入れません' : '') + (plan.skip.ext ? ' · JPEG / PNG 以外 ' + plan.skip.ext + ' 枚は 入れません' : '') : '読んでいます…';
    var big = plan && plan.bytes > linkOverBytes();
    var html = '<div class="c01-mh"><b>搬入リスト・写真送付（国内販売）</b><span class="mono">' + esc(st.iv.iv_no) + '</span><span class="t2">BKG ' + esc(d.bkg || '') + '</span>' +
      '<button class="c01-x" data-dclose>×</button></div><div class="c01-mbody">' +
      (testMode() ? '<p class="c01-warn2" data-dtest>試験中: 「送信」 は あなた 1 人だけに [test] で送ります（買い手には届きません） · 「下書きで保存」 は 本当の宛先で 下書き を作ります（送りません）</p>' :
        '<p class="c01-warn2">【実際に買い手へ送ります】 あなたのメールから送信</p>') +
      '<table class="c01-same"><tbody>' +
      row('宛先の出どころ', how) + row('送り方', esc(where)) +
      row('To', '<input data-dto style="width:100%" value="' + esc(st.editTo) + '">') +
      row('CC', '<input data-dcc style="width:100%" value="' + esc(st.editCc) + '">') +
      row('件名', '<input data-dsubj style="width:100%" value="' + esc(subject()) + '">') +
      row('添付', esc(xlsxName()) + '（1 シート · エンジンの値 · ' + wlRows().length + ' CT）<br>' + esc(plan ? (big ? 'PHOTO.zip（大きいので SharePoint のリンク · 7 日）' : plan.zipName) : '') + ' — ' + esc(ph)) +
      row('バンニング場所', esc((d.vanning && d.vanning.addr) || '（マスターに住所がありません — 本文に入れてください）') + (d.vanning && d.vanning.n_places > 1 ? ' <small>（作業場所 ' + d.vanning.n_places + ' か所のうち CT の多い 1 か所）</small>' : '')) +
      '</tbody></table>' +
      '<p class="t2">本文（直せます · 仕入先の 名前 · 電話 · メール は 入れないでください）</p><textarea data-dbody rows="14" style="width:100%">' + esc(st.body || '') + '</textarea>' +
      (st.err.length ? '<p class="c01-warn2">' + esc(st.err.join(' · ')) + '</p>' : '') +
      (bD.length ? '<div class="c01-red" data-dwhy><b>送れません（下書きも作りません）:</b><ul>' + bD.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' :
        (bS.length ? '<div class="c01-red" data-dwhy-send><b>送信はできません（下書きは作れます）:</b><ul>' + bS.filter(function (w) { return bD.indexOf(w) < 0; }).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '')) +
      (st.sendErr ? '<p class="c01-red" data-dsenderr>' + esc(st.sendErr) + '</p>' : '') +
      '<p class="t2">' + esc(st.busy ? st.step : (st.step === '完了' ? '' : st.step)) + '</p>' +
      '</div><div class="c01-mfoot"><button class="c01-btn-ghost2" data-ddraft' + (bD.length || st.busy ? ' disabled' : '') + '>下書きで保存</button> ' +
      '<button class="c01-btn-pri" data-dgo' + (bS.length || st.busy ? ' disabled' : '') + '>' + (testMode() ? '送信（試験 · 自分だけ）' : '送信（買い手へ）') + '</button></div>';
    a.showModal(html, 'c01-domestic', true);
    bind();
  }
  function bind() {
    var m = document.getElementById('c01-modal');
    if (!m) return;
    var q = function (s) { return m.querySelector(s); };
    var x = q('[data-dclose]'); if (x) x.onclick = function () { st = null; api().closeModal(); };
    var chg = function (sel, k) { var e = q(sel); if (e) e.onchange = function () { st[k] = e.value; draw(); }; };
    chg('[data-dto]', 'editTo'); chg('[data-dcc]', 'editCc'); chg('[data-dsubj]', 'editSubj'); chg('[data-dbody]', 'body');
    var go = q('[data-dgo]'); if (go) go.onclick = function () { run(false); };
    var dr = q('[data-ddraft]'); if (dr) dr.onclick = function () { run(true); };
  }
  function run(forDraft) {
    var a = api();
    if (blockers(forDraft).length || st.busy) return;
    var rc = recips(), subj = fullSubject(forDraft), ivNo = st.iv.iv_no, test = testMode() && !forDraft;
    var again = !!lastLive(st.iv) || !!seenMail(ivNo);
    var msg = (forDraft ? '下書きを作ります（送りません）。' : test ? '【試験】 あなた (' + LEENAI.user.email + ') だけに送ります。' : '【実際に買い手へ送ります】 宛先 ' + rc.to.length + ' 件 · CC ' + rc.cc.length + ' 件') +
      '\n件名: ' + subj + '\n添付: ' + xlsxName() + ' · ' + (st.plan.bytes > linkOverBytes() ? 'PHOTO.zip（リンク）' : st.plan.zipName + (sizeUnknown(st.plan) ? '（大きい時は リンク）' : '')) + '\nよろしいですか？';
    if (!window.confirm(msg)) return;
    if (again && !forDraft && !test && !window.confirm('この IV は もう送付済みです。本当にもう一度送りますか？')) return;
    st.busy = true; st.sendErr = ''; draw();
    var share = null, built = null, stage = 'build';     /* v0.3.122 (R12Y191U12): 失敗した段 (_actions domestic_fail) */
    build().then(function (b) {
      built = b;
      stage = 'check';
      var why = builtWhy(b);
      if (why.length) throw new Error(why.join(' · '));
      if (b.zip.length <= linkOverBytes()) return null;
      stage = 'link';
      /* v0.3.121: 見積もりでは添付だったが 実際の zip が大きい → 本文の 「写真を添付」 を 「写真は下記リンク」 に (直していない本文の時だけ 1 行入れ替え) */
      st.body = linkBody(st.body);
      st.step = 'SharePoint に置いて リンクを作っています'; draw();
      var src = a.S.src, days = 7, exp = new Date(Date.now() + days * 864e5).toISOString();
      if (typeof src.customsShareUpload !== 'function') throw new Error('写真が大きく リンクを作れません');
      var p = function (n) { return (n < 10 ? '0' : '') + n; }, j = new Date(Date.now() + 9 * 36e5);
      var stamp = j.getUTCFullYear() + p(j.getUTCMonth() + 1) + p(j.getUTCDate()) + '-' + p(j.getUTCHours()) + p(j.getUTCMinutes()) + p(j.getUTCSeconds());
      return src.customsShareUpload(ivNo, stamp, [{ name: 'PHOTO.zip', bytes: b.zip, n: b.entries.length }], exp).then(function (files) {
        share = { place: 'sp', root: 'PHOTO_V2/_customs_share', iv: ivNo, stamp: stamp, days: days, expires: exp, files: files };
        return share;
      });
    }).then(function () {
      stage = 'send';
      st.step = forDraft ? '下書きを作っています' : 'メールを送っています'; draw();
      var html = bodyHtml(st.body) + (share ? '<div data-dshare>写真: ' + share.files.map(function (f) { return '<a href="' + api().esc(f.url) + '">' + api().esc(f.name) + '</a>'; }).join(' ') + '（7 日間 有効）</div>' : '');
      var files = [{ name: built.xlsxName, b64: b64(built.xlsx), type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }];
      if (!share) files.push({ name: built.zipName, b64: b64(built.zip), type: 'application/zip' });
      return a.S.src.domesticSend({ replyToId: st.reply ? st.reply.id : null, newMail: !st.reply, conv: st.reply ? st.reply.conv : null, subject: subj, html: html,
        to: rc.to, cc: rc.cc, files: files, bkg: st.d.bkg, draftOnly: !!forDraft });
    }).then(function (res) {
      stage = 'record';
      return a.writeAction(a.mkAction('domestic_sent', { iv: ivNo, ct: null, field: null, source: null,
        value: { test: !!res.test, draft: !!forDraft, again: again, subject: subj, to: res.to, cc: res.cc, files: [built.xlsxName].concat(share ? [] : [built.zipName]),
          internet_message_id: res.internet_message_id || '', route: st.reply ? 'reply' : 'new', buyer_how: (st.d.thread || {}).how || 'none',
          photos_n: st.plan.photos, rr_n: st.plan.rr, skip_n: st.plan.skip.kind + st.plan.skip.ext, cleaned_n: built.cleaned, zip_bytes: built.zip.length,
          wl_n: built.rows.length, share: share || undefined, web_link: res.web_link || undefined } })).then(function () { return res; });
    }).then(function (res) {
      st = null;
      if (forDraft) {
        /* 下書き = まだ送っていない — Outlook で開くリンク (通関の 下書きで保存 と同じ) */
        var esc = a.esc;
        a.showModal('<div class="c01-mh"><b>下書きを保存しました</b><span class="mono">' + esc(ivNo) + '</span><button class="c01-x" data-dclose>×</button></div><div class="c01-mbody">' +
          '<p>まだ送られていません — Outlook の 下書き で 宛先 · 添付 を確かめて送ってください。</p>' +
          (res.web_link ? '<p><a href="' + esc(res.web_link) + '" target="_blank" rel="noopener" data-ddraftlink>Outlook で開く</a></p>' : '') + '</div>', 'c01-domestic');
        var x = document.querySelector('#c01-modal [data-dclose]'); if (x) x.onclick = function () { a.closeModal(); };
        a.render();
        return;
      }
      a.toast((res.test ? '試験送信しました（あなた宛て）' : '送信しました') + ' — ' + ivNo, 'ok');
      a.closeModal(); a.render();
    }).catch(function (e) {
      if (st) { st.busy = false; st.step = '完了'; st.sendErr = (forDraft ? '下書きを作れませんでした: ' : '送れませんでした: ') + e.message; draw(); }
      if (stage !== 'record') failRec(ivNo, failStage(stage, e && e.message), e && e.message, forDraft, test);
    });
  }
  /* v0.3.122 (R12Y191U12 · U11 「リナイへ」 3): 失敗を _actions domestic_fail に残す (エンジンは記録だけ · 判定 · 催促 影響 0) — 段 · 理由の文 (先頭 300 字) · 版。
     段 = build (写真を読む) · check (作ったものの検査) · link (SharePoint リンク) · attach (下書きへの添付) · verify (下書きの読み直し) · send (下書き · 送信 その他)。
     記録の失敗は 画面を止めない */
  function failStage(stage, msg) {
    if (stage !== 'send') return stage;
    var m = String(msg || '');
    if (/^添付を付けられません/.test(m)) return 'attach';
    if (/下書きの件名|下書きの宛先|添付ファイルが|買い手との会話ではありません/.test(m)) return 'verify';
    return 'send';
  }
  function failRec(ivNo, stage, msg, forDraft, test) {
    var a = api();
    try {
      var v = { stage: String(stage || 'send').slice(0, 40) + (forDraft ? ':draft' : test ? ':test' : ''), msg: String(msg || '').slice(0, 300), ver: String((C01.TOOL_INFO || {}).version || '').slice(0, 20) };
      return a.writeAction(a.mkAction('domestic_fail', { iv: ivNo, ct: null, field: null, source: null, value: v })).catch(function () { return null; });
    } catch (x) { return null; }
  }

  return { on: on, headerBtn: headerBtn, open: open, isL: isL, records: records,
    _xlsx: xlsx, _xlsxCheck: xlsxCheck, _readZip: readZip, _jpegClean: jpegClean, _jpegCheck: jpegCheck, _pngClean: pngClean, _textHits: textHits, _bodyHits: bodyHits,
    _recipWhy: recipWhy, _digitsRuns: digitsRuns, _zipNameBad: zipNameBad, _linkOverBytes: linkOverBytes, _linkBody: linkBody, _st: function () { return st; }, _blockers: function (f) { return st ? blockers(!!f) : null; }, _plan: function () { return st ? st.plan : null; },
    _build: function () { return st ? build() : null; }, _failStage: failStage, _builtWhy: function (b) { return st ? builtWhy(b) : null; }, _subject: function () { return st ? subject() : null; } };
})();
