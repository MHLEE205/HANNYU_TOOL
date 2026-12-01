/* ✦ Powered by LEENAI Automation System
   S/I Excel (LOTOS マクロ用 · 1 シート) — 試案 si_excel v0.1 (2026-12-02 genso · #444 · 켜기 0)
   目的: D-03 S/I PDF (renderSI) に書かれる「すべての項目 · 同じ値 · 同じ規則」を 1 シートの Excel に。
   作り方: TOOL が既に開いている D-03 iframe (customs.js d03()) の中の S · currentSi · aggregateItems · computeTotals ·
           podLines · getPol · substituteBlText1 · itemNameForContainer · BL_TEXT を そのまま呼ぶ (D-03 の変更 0)。
           SheetJS は D-03 iframe の中の XLSX を使う (TOOL に新しいライブラリ 0)。
   形: 1 シート 「SI」 · 上 = 「項目 · 内容」 2 列 (PDF の順 · PDF のラベル) · 空き行 · 下 = コンテナ表 + TOTAL 行 · 結合 0 ·
       数字は数字のセル · DESCRIPTION OF GOODS は PDF と同じ改行で 1 セル · 最後の行 ✦。
   注意: descBlock (DESCRIPTION OF GOODS) の組み立ては renderSI 5240~5261 と同じ式を写したもの (renderSI が値を外に出さないため)。
         D-03 側でこの式が変わったら ここも合わせる (試験 = PDF の文字と突き合わせ)。
   켜기: 이 파일은 index.html 에 넣지 않음 (시안). 붙이는 길 = C01.SIX.forBroker / C01.SIX.attach (송부 흐름에서 부르지 않음). */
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
    try { d = w.eval('(' + SIX_INNER.toString() + ')')(o || {}); }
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

  /* ── 붙이는 길 시안 (켜기 0 · 송부 흐름에서 부르지 않음) ──
     forBroker(req): 통관업자 표 customs_broker 의 si_excel 칸이 true 일 때만 (처음 = LOTOS 만)
     attach(frame, o, files): PDF 첨부 목록 files 에 Excel 을 더함. 실패 = PDF 만 + 노랑 안내.
     (S/I 고르기: PDF 와 같은 S.siSino 를 씀 → D-03 「Excel ダウンロード」 (S/I① 고정) 와 달리 PDF 와 늘 같은 S/I) */
  function forBroker(req) { return !!(req && req.si_excel === true); }
  function attach(frame, o, files) {
    var r = build(frame, o);
    if (!r.ok) return { files: files, warn: 'S/I Excel を作れませんでした — PDF だけ送ります（' + r.error + '）' };
    return { files: files.concat([{ name: r.name, b64: r.b64, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }]), warn: '' };
  }

  var api = { build: build, forBroker: forBroker, attach: attach, _inner: SIX_INNER, HEAD: HEAD, version: 'si_excel v0.1' };
  root.C01 = root.C01 || {};
  root.C01.SIX = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
/* ✦ Powered by LEENAI Automation System */
