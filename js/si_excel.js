/* ✦ Powered by LEENAI Automation System
   S/I Excel (LOTOS マクロ用 · 1 シート) — si_excel v1.0 (TOOL v0.3.95 · R12Y84U12 · #444 · #445 · #446)
   目的: D-03 S/I PDF (renderSI) に書かれる「すべての項目 · 同じ値 · 同じ規則」を 1 シートの Excel に。
   作り方: TOOL が既に開いている D-03 iframe (customs.js d03()) の中の S · currentSi · aggregateItems · computeTotals ·
           podLines · getPol · substituteBlText1 · itemNameForContainer · BL_TEXT を そのまま呼ぶ (D-03 の変更 0)。
           SheetJS は D-03 iframe の中の XLSX を使う (TOOL に新しいライブラリ 0)。
   形: 1 シート 「SI」 · 上 = 「項目 · 内容」 2 列 (PDF の順 · PDF のラベル) · 空き行 · 下 = コンテナ表 + TOTAL 行 · 結合 0 ·
       数字は数字のセル · DESCRIPTION OF GOODS は PDF と同じ改行で 1 セル · 最後の行 ✦。
   注意: descBlock (DESCRIPTION OF GOODS) の組み立ては renderSI 5240~5261 と同じ式を写したもの (renderSI が値を外に出さないため)。
         D-03 側でこの式が変わったら ここも合わせる (試験 = PDF の文字と突き合わせ)。
   v1.0 (#445): 通関業者の表 (customs_broker_req.json) の si_excel (港の一覧 · 今は LOTOS = TOKYO だけ) に IV の POL が入る時だけ
       送付 · 下書き に いつも添付 (職員の選択なし)。送る直前に check() — シート 1 つ · 項目の名前 = S/I の項目の表 (LABELS) だけ ·
       S/I の外の言葉 (FORBID: 単価 · 金額 · CIF · FOB · 保険 · 支払 · 契約 · Partial · ETD · ETA · 通貨) 0 · 違えば 添付しない (PDF だけ + 黄色)。 */
(function (root) {
  'use strict';
  var FOOT = '✦ Powered by LEENAI Automation System';

  /* D-03 iframe の中で動く (文字列にして frame の eval で作る → D-03 のグローバル const / 関数がそのまま見える) */
  function SIX_INNER(o) {
    o = o || {};
    var si = currentSi(S.siSino);
    var items = aggregateItems(si.cr49f_s_iid);
    var t = computeTotals(items);
    var b = S.booking || {};
    var blIn = document.querySelector('input[name="blType"]:checked');
    var blType = o.bl || (blIn && blIn.value) || 'original';
    /* ── renderSI 5240~5261 と同じ ── */
    var descBlock = '';
    var bl1 = si.crcf9_bl_text1 || '';
    var siDetails = S.siDetailCache[si.cr49f_s_iid] || [];
    var prodItems = items.length > 0
      ? items.map(function (i) { return { productName: i.productName, hsCode: i.hsCode }; })
      : siDetails.map(function (d) {
          return { productName: buildProductNameMap()[d['_crcf9_sale_detail_id_value'] || d.crcf9_sale_detail_id] || d.crcf9_productname || '',
                   hsCode: d.crcf9_hs_code || '' };
        });
    if (bl1.indexOf('XX') >= 0) {
      descBlock += substituteBlText1(bl1, t.totalBales, t.totalWeightMt * 1000,
        S.containers.reduce(function (s, c) { return s + (c.crcf9_g_w || 0); }, 0)) + '\n\n';
      if (prodItems[0] && prodItems[0].productName) descBlock += prodItems[0].productName + '\n\n';
      if (prodItems[0] && prodItems[0].hsCode) descBlock += prodItems[0].hsCode + '\n\n';
      descBlock += (si.cr49f_lc_no ? 'L/C NO.: ' + si.cr49f_lc_no + '\n\n' : '');
      if (si.crcf9_bl_text2) descBlock += si.crcf9_bl_text2 + '\n\n';
    } else {
      prodItems.forEach(function (i) { if (i.productName) descBlock += i.productName + '\n'; });
      prodItems.forEach(function (i) { if (i.hsCode) descBlock += i.hsCode + '\n'; });
      descBlock += (si.cr49f_lc_no ? 'L/C NO.: ' + si.cr49f_lc_no + '\n' : '');
      if (bl1) descBlock += bl1 + '\n';
      if (si.crcf9_bl_text2) descBlock += si.crcf9_bl_text2 + '\n';
    }
    descBlock += 'FREIGHT PREPAID AS ARRANGED';
    /* ── 値 (renderSI と同じ式) ── */
    var podText = podLines(si, S.siPod, true) || podLines(si, S.siPod, false);
    var dischargeText = S.importer === 'CAS_PAPER' ? 'LAEM CHABANG, THAILAND' : podText;
    var nCt = S.containers.length;
    var totalTw = S.containers.reduce(function (s, c) { return s + (c.crcf9_t_w || 0); }, 0) / 1000;
    var pol = getPol(b);
    var after = function (s) { return String(s).replace(/^\s*:\s*/, '').trim(); };   // PDF の 「:      (PREPAID)」 → 「(PREPAID)」
    var N = function (v, z) { return { n: Number(v) || 0, z: z }; };
    /* 自社の既定値 · 固定文字 = renderSI の原文から読む (このファイル · レポに自社情報を書かない · D-03 が変えたら自動で同じ)
       読めない = 例外 → build は ok:false → attach は PDF だけ + 黄色の案内 */
    var src = String(renderSI);
    var lit = function (re, what) {
      var m = src.match(re);
      if (!m) throw new Error('renderSI の固定文字を読めません（' + what + '）');
      return m[1];
    };
    var DEF = {
      shipper: lit(/si\.crcf9_shipper\s*\|\|\s*'([^']*)'/, 'SHIPPER'),
      addr: lit(/si\.crcf9_shipper_address\s*\|\|\s*'([^']*)'/, 'SHIPPER ADDRESS'),
      tel: lit(/si\.crcf9_shipper_tel\s*\|\|\s*'([^']*)'/, 'SHIPPER TEL'),
      fax: lit(/si\.crcf9_shipper_fax\s*\|\|\s*'([^']*)'/, 'SHIPPER FAX'),
      faxNo: lit(/'FAX NUMBER:'\);\s*p1\s*\+=\s*T\([^']*'([^']*)'\)/, 'FAX NUMBER'),
      mail: lit(/'メールアドレス'[^;]*;\s*p1\s*\+=\s*T\([^']*'([^']*)'\)/, 'メールアドレス')
    };
    /* [PDF ラベル (Excel 項目) , 値 , 頁] — 順 = renderSI の T(...) の順 (見出し · 値 を 1 行に) */
    var F = [
      ['SHIPPER', si.crcf9_shipper || DEF.shipper, 1],
      ['SHIPPER (ADDRESS)', si.crcf9_shipper_address || DEF.addr, 1],
      ['SHIPPER (TEL)', si.crcf9_shipper_tel || DEF.tel, 1],
      ['SHIPPER (FAX)', si.crcf9_shipper_fax || DEF.fax, 1],
      ['BOOKING NUMBER', b.cr49f_booking_no || '', 1],
      ['キャリアコード', b.crcf9_carrier_code || '', 1],
      ['B/L NUMBER', b.cr49f_bl_number || '', 1],
      ['CONSIGNEE', si.crcf9_consignee || '', 1],
      ['FORWARDING AGENT', '', 1],
      ['NOTIFY PARTY/INTERMEDIATE CONSIGNEE', si.crcf9_notify_party || '', 1],
      ['NOTIFY PARTY/INTERMEDIATE CONSIGNEE (ADDRESS)', si.crcf9_address || '', 1],
      ['NOTIFY PARTY/INTERMEDIATE CONSIGNEE (TEL)', si.crcf9_tel || '', 1],
      ['NOTIFY PARTY/INTERMEDIATE CONSIGNEE (FAX)', si.crcf9_fax || '', 1],
      ['FAX NUMBER:', DEF.faxNo, 1],
      ['メールアドレス', after(DEF.mail), 1],
      ['ALSO NOTIFY/DOMESTIC ROUTING/', si.crcf9_local_agent_note ? '現地Agent記載' : '', 1],
      ['INITIAL CARRIAGE (MODE)', '', 1],
      ['PLACE OF RECEIPT', pol, 1],
      ['EXPORT CARRIER (Vessel, voyage)', b.cr49f_main_ship_name || '', 1],
      ['PORT OF LOADING', pol, 1],
      ['PORT OF DISCHARGE', dischargeText, 1],
      ['PLACE OF DELIVERY', podText, 1],
      ['DESCRIPTION OF PACKAGES AND GOODS (INVOICE NO)', b.cr49f_invoice_no || '', 1],
      ['SHIPPING MARK', si.crcf9_shipping_mark || 'NO MARK', 1],
      ['DESCRIPTION OF GOODS', descBlock, 1],
      ['MEASUREMENT (M3)', N(nCt * 40, '0'), 1],
      ['QUANTITY', N(t.totalBales, '0'), 1],
      ['QUANTITY (単位)', 'BALES', 1],
      ['GROSS WEIGHT (MT)', N(t.totalWeightMt, '#,##0.00'), 1],
      ['TARE WEIGHT (MT)', N(Math.round(totalTw * 1000) / 1000, '#,##0.000'), 1],
      ['Ocean Freight', after(':      (PREPAID)'), 1],
      ['Loading Terminal Handling Charge / Container Handling Charge', after(':      (PREPAID)'), 1],
      ['Destination Terminal Handling Charge / Container Handling Charge', after(':      (PREPAID)'), 1],
      ['Place of issue / Prepaid at', after(':      (TOKYO,JAPAN)'), 1],
      ['Bill(s) of Lading', String(BL_TEXT[blType].split(':')[1]).trim(), 1],
      ['Booking NO', b.cr49f_booking_no || '', 2],
      ['Invoice NO', b.cr49f_invoice_no || '', 2],
      ['SHIPPING MARK (CONTAINER LOADING PLAN)', si.crcf9_shipping_mark || 'NO MARK', 2]
    ];
    var rows = S.containers.map(function (c, i) {
      return [N(i + 1, '0'), c.crcf9_container_no || '', c.crcf9_seal_no || '', itemNameForContainer(c), c.crcf9_type || '',
        N(40, '0'), N(c.crcf9_quantity || 0, '0'), 'BALES', N(Math.round(c.crcf9_n_w || 0), '#,##0'), N(Math.round(c.crcf9_t_w || 0), '#,##0')];
    });
    var total = ['TOTAL', '', '', '', '', N(nCt * 40, '0'), N(t.totalBales, '0'), 'BALES',
      N(Math.round(t.totalWeightMt * 1000), '#,##0'), N(Math.round(totalTw * 1000), '#,##0')];
    return { iv: S.invoiceNo || b.cr49f_invoice_no || '', si_sino: si.crcf9_sino, bl: blType, fields: F, rows: rows, total: total,
             importer: S.importer || '', bl1_xx: bl1.indexOf('XX') >= 0, agent: !!si.crcf9_local_agent_note, n_items: prodItems.length, n_ct: nCt };
  }

  var HEAD = ['No', 'CONTAINER NUMBERS', 'SEAL NUMBERS', 'DESCRIPTION OF PACKAGES AND GOODS', 'TYPE', 'MEASUREMENT (M3)', 'QUANTITY', '単位',
    'GROSS WEIGHT (KG)', 'TARE WEIGHT (KG)'];

  function cell(v) {
    if (v && typeof v === 'object' && 'n' in v) return { t: 'n', v: v.n, z: v.z };
    return { t: 's', v: v == null ? '' : String(v) };
  }

  /* frame = D-03 iframe (customs.js d03() のもの) · o = { bl } (無ければ D-03 画面の B/L 形態) → { ok, name, b64, data } */
  function build(frame, o) {
    var w = frame && frame.contentWindow;
    if (!w || !w.XLSX) return { ok: false, error: 'D-03 の画面または XLSX がありません' };
    var d;
    try { d = w.eval('(' + (root.C01 && root.C01.SIX && root.C01.SIX._inner || SIX_INNER).toString() + ')')(o || {}); }
    catch (e) { return { ok: false, error: 'S/I の値を読めません（' + (e && e.message || e) + '）' }; }
    var X = w.XLSX, ws = {}, r = 0;
    function put(row) { row.forEach(function (v, c) { ws[X.utils.encode_cell({ r: r, c: c })] = cell(v); }); r++; }
    put(['SHIPPING INSTRUCTION', '']);
    put(['項目', '内容']);
    d.fields.forEach(function (f) { put([f[0], f[1]]); });
    r++;
    put(['CONTAINER LOADING PLAN']);
    put(HEAD);
    d.rows.forEach(put);
    put(d.total);
    r++;
    put([FOOT]);
    ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: r - 1, c: HEAD.length - 1 } });
    ws['!cols'] = [{ wch: 44 }, { wch: 60 }, { wch: 14 }, { wch: 36 }, { wch: 8 }, { wch: 10 }, { wch: 10 }, { wch: 7 }, { wch: 12 }, { wch: 12 }];
    var wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, ws, 'SI');
    var b64 = X.write(wb, { type: 'base64', bookType: 'xlsx' });
    return { ok: true, name: (d.iv || 'SI') + '_SI.xlsx', b64: b64, data: d };
  }

  /* ── S/I の外の情報 0 の検査 (送る直前 · 作った xlsx を読み直して見る) ── */
  var TITLE = 'SHIPPING INSTRUCTION';
  /* 項目の表 = relay staged genso_444 si_fields.md (renderSI の T 97 個) と同じ 38 項目 · 同じ順 */
  var LABELS = ['SHIPPER', 'SHIPPER (ADDRESS)', 'SHIPPER (TEL)', 'SHIPPER (FAX)', 'BOOKING NUMBER', 'キャリアコード', 'B/L NUMBER', 'CONSIGNEE',
    'FORWARDING AGENT', 'NOTIFY PARTY/INTERMEDIATE CONSIGNEE', 'NOTIFY PARTY/INTERMEDIATE CONSIGNEE (ADDRESS)', 'NOTIFY PARTY/INTERMEDIATE CONSIGNEE (TEL)',
    'NOTIFY PARTY/INTERMEDIATE CONSIGNEE (FAX)', 'FAX NUMBER:', 'メールアドレス', 'ALSO NOTIFY/DOMESTIC ROUTING/', 'INITIAL CARRIAGE (MODE)', 'PLACE OF RECEIPT',
    'EXPORT CARRIER (Vessel, voyage)', 'PORT OF LOADING', 'PORT OF DISCHARGE', 'PLACE OF DELIVERY', 'DESCRIPTION OF PACKAGES AND GOODS (INVOICE NO)', 'SHIPPING MARK',
    'DESCRIPTION OF GOODS', 'MEASUREMENT (M3)', 'QUANTITY', 'QUANTITY (単位)', 'GROSS WEIGHT (MT)', 'TARE WEIGHT (MT)', 'Ocean Freight',
    'Loading Terminal Handling Charge / Container Handling Charge', 'Destination Terminal Handling Charge / Container Handling Charge', 'Place of issue / Prepaid at',
    'Bill(s) of Lading', 'Booking NO', 'Invoice NO', 'SHIPPING MARK (CONTAINER LOADING PLAN)'];
  var FORBID = [/\bUNIT\s*PRICE\b/i, /\bAMOUNT\b/i, /\bCIF\b/i, /\bFOB\b/i, /\bINSURANCE\b/i, /\bPAYMENT\b/i, /\bCONTRACT\b/i, /\bPARTIAL\b/i,
    /\bETD\b/i, /\bETA\b/i, /単価/, /金額/, /US\$/i, /\bJPY\b/i];
  function forbidHit(t) {
    t = String(t == null ? '' : t);
    for (var i = 0; i < FORBID.length; i++) { var m = t.match(FORBID[i]); if (m) return m[0]; }
    return '';
  }
  /* X = SheetJS · b64 = 作った xlsx · → { ok, why } (why = 職員に見せる短い理由 · 値は出さない) */
  function check(X, b64) {
    var wb;
    try { wb = X.read(b64, { type: 'base64' }); } catch (e) { return { ok: false, why: 'Excel を読み直せません' }; }
    if (!wb || wb.SheetNames.length !== 1 || wb.SheetNames[0] !== 'SI') return { ok: false, why: 'シートが 1 つ (SI) ではありません' };
    var ws = wb.Sheets.SI, rg = X.utils.decode_range(ws['!ref'] || 'A1');
    if (rg.e.c > HEAD.length - 1) return { ok: false, why: '列が多すぎます' };
    if ((ws['!merges'] || []).length) return { ok: false, why: '結合セルがあります' };
    var v = function (r, c) { var x = ws[X.utils.encode_cell({ r: r, c: c })]; return x ? x.v : undefined; };
    var hit = '';
    Object.keys(ws).forEach(function (k) { if (k.charAt(0) !== '!' && !hit) hit = forbidHit(ws[k].v); });
    if (hit) return { ok: false, why: 'S/I に無い言葉があります（' + hit + '）' };
    if (v(0, 0) !== TITLE || v(1, 0) !== '項目' || v(1, 1) !== '内容') return { ok: false, why: '見出しが違います' };
    var r = 2, i;
    for (i = 0; i < LABELS.length; i++, r++) {
      if (v(r, 0) !== LABELS[i]) return { ok: false, why: 'S/I の項目の表に無い項目です（' + (r + 1) + ' 行）' };
      for (var c = 2; c <= rg.e.c; c++) if (v(r, c) !== undefined) return { ok: false, why: '項目の行に余分な値があります（' + (r + 1) + ' 行）' };
    }
    if (v(r, 0) !== undefined || v(r, 1) !== undefined) return { ok: false, why: '項目の後に余分な行があります' };
    r++;
    if (v(r, 0) !== 'CONTAINER LOADING PLAN') return { ok: false, why: 'コンテナ表がありません' };
    r++;
    for (i = 0; i < HEAD.length; i++) if (v(r, i) !== HEAD[i]) return { ok: false, why: 'コンテナ表の見出しが違います' };
    r++;
    var n = 0;
    while (typeof v(r, 0) === 'number') { if (v(r, 0) !== n + 1) return { ok: false, why: 'コンテナ表の番号が違います' }; n++; r++; }
    if (!n || v(r, 0) !== 'TOTAL') return { ok: false, why: 'コンテナ表の TOTAL がありません' };
    r += 2;
    if (v(r, 0) !== FOOT || r !== rg.e.r) return { ok: false, why: '表の後に余分な行があります' };
    return { ok: true, why: '', n_ct: n };
  }
  /* 通関業者の表の si_excel (港の一覧) に この IV の POL が入るか — ports = customs.js reqOf の six */
  function wantFor(ports, pol) {
    var p = String(pol || '').trim().toUpperCase();
    return !!p && (ports || []).some(function (x) { return String(x || '').trim().toUpperCase() === p; });
  }
  /* 送付 · 下書き の添付を作る: build → IV · POL (S/I の PORT OF LOADING) を確かめる → check → { ok, name, b64, bytes, why } */
  function make(frame, o, iv, pol) {
    var r = build(frame, o);
    if (!r.ok) return { ok: false, why: r.error };
    if (r.name !== String(iv) + '_SI.xlsx' || r.data.iv !== String(iv)) return { ok: false, why: 'D-03 の IV が違います' };
    var lp = '';
    r.data.fields.forEach(function (f) { if (f[0] === 'PORT OF LOADING') lp = String(f[1] || ''); });
    var P = String(pol || '').trim().toUpperCase();
    if (!P || lp.trim().toUpperCase().indexOf(P) !== 0) return { ok: false, why: 'S/I の PORT OF LOADING が ' + (P || '?') + ' ではありません' };
    var ck = check(frame.contentWindow.XLSX, r.b64);
    if (!ck.ok) return { ok: false, why: ck.why };
    return { ok: true, name: r.name, b64: r.b64, bytes: Math.floor(r.b64.length * 3 / 4), n_ct: ck.n_ct, why: '' };
  }
  var WARN = 'S/I Excel を作れませんでした — PDF だけ送ります';
  var MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  var api = { build: build, check: check, make: make, wantFor: wantFor, forbidHit: forbidHit, LABELS: LABELS, HEAD: HEAD, WARN: WARN, MIME: MIME, _inner: SIX_INNER, version: 'si_excel v1.0' };
  root.C01 = root.C01 || {};
  root.C01.SIX = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
/* ✦ Powered by LEENAI Automation System */
