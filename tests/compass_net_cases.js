// ✦ Powered by LEENAI Automation System — v0.3.99 (R12Y104 · #451) 想定重量 (ブッキング詳細 cr49f_net) 試験 (node · 偽 HTTP · 実際の呼び出し 0)
// 明細 1 つ · 2 つ (同じ販売明細に複数の明細) · 一部だけ入力 (本数 ≠ 繋がった数 → 書かない) · N/W 空欄 · If-Match 412 · 元に戻す · CT 番号の形
'use strict';
const path = require('path');
const C = require(path.join(__dirname, '..', 'js', 'compass.js'));

const D1 = '00000000-0000-0000-0000-0000000000d1', D2 = '00000000-0000-0000-0000-0000000000d2', D3 = '00000000-0000-0000-0000-0000000000d3';
function world() {
  return {
    details: { [D1]: { cr49f_net: 46, cr49f_count: 2, etag: 1 }, [D2]: { cr49f_net: 23, cr49f_count: 1, etag: 1 }, [D3]: { cr49f_net: 69, cr49f_count: 3, etag: 1 } },
    cts: { c1: { d: D1, nw: 22900 }, c2: { d: D1, nw: 22890 }, c3: { d: D2, nw: 21550 }, c4: { d: D3, nw: 20000 }, c5: { d: D3, nw: 20000 } },
    reqs: [], fail412: false, patchCode: 204, readFail: false, roundTo: null,
  };
}
function resp(status, obj) { return Promise.resolve({ status: status, ok: status >= 200 && status < 300, json: () => Promise.resolve(obj) }); }
function fakeFetch(W) {
  return function (url, opt) {
    const u = decodeURIComponent(url), m = opt.method;
    W.reqs.push([m, u.replace(/^.*\/v9\.2\//, ''), (opt.headers || {})['If-Match'] || null]);
    let x;
    if ((x = /cr49f_booking_details\(([^)]+)\)/.exec(u))) {
      const d = W.details[x[1]];
      if (!d) return resp(404, {});
      if (m === 'GET') return W.readFail ? resp(403, {}) : resp(200, { cr49f_net: d.cr49f_net, cr49f_count: d.cr49f_count, '@odata.etag': 'W/"' + d.etag + '"' });
      if (m === 'PATCH') {
        if (W.fail412 || opt.headers['If-Match'] !== 'W/"' + d.etag + '"') return resp(412, {});
        if (W.patchCode !== 204) return resp(W.patchCode, {});
        const v = JSON.parse(opt.body).cr49f_net;
        d.cr49f_net = W.roundTo === null ? v : Math.round(v * 100) / 100; d.etag += 1;
        return resp(204, {});
      }
      return resp(405, {});
    }
    if ((x = /crcf9_container_informations\?.*_crcf9_booking_detail_id_value eq (\S+)$/.exec(u)) && m === 'GET') {
      return resp(200, { value: Object.keys(W.cts).filter(k => W.cts[k].d === x[1]).map(k => ({ crcf9_container_informationid: k, crcf9_n_w: W.cts[k].nw })) });
    }
    return resp(400, {});
  };
}
function writer(W) { return new C.Writer({ baseUrl: 'https://dv.example.invalid', enabled: true, fetchFn: fakeFetch(W) }); }
const ok = (ct, d) => ({ result: 'OK', ct_id: ct, detail_id: d });

const checks = [];
function check(name, cond, info) { checks.push({ name, ok: !!cond, info: cond ? undefined : info }); }

(async function () {
  // 1) 明細 1 つ · 2 行入力 → 46 → 45.79 · PATCH は If-Match 付き 1 回 · 読み直し
  let W = world(), w = writer(W);
  let r = await w.syncNet([ok('c1', D1), ok('c2', D1.toUpperCase())]);
  check('1 detail: 1 record', r.length === 1, r);
  check('1 detail: OK 46 → 45.79', r[0].result === 'OK' && r[0].before === 46 && r[0].after === 45.79 && r[0].n === 2 && r[0].sum_nw === 45790, r);
  check('1 detail: COMPASS value', W.details[D1].cr49f_net === 45.79, W.details[D1]);
  const p1 = W.reqs.filter(q => q[0] === 'PATCH');
  check('1 detail: PATCH 1 with If-Match', p1.length === 1 && p1[0][2] === 'W/"1"', p1);
  check('1 detail: only GET/PATCH', W.reqs.every(q => q[0] === 'GET' || q[0] === 'PATCH'), W.reqs);
  check('text', C.netText(r) === '想定重量 (ブッキング詳細) も実績に更新: 46 → 45.79', C.netText(r));

  // 2) 明細 2 つ (同じ販売明細に複数の明細) → 2 記録 · 各 1 PATCH
  W = world(); w = writer(W);
  r = await w.syncNet([ok('c1', D1), ok('c2', D1), ok('c3', D2)]);
  check('2 details: 2 records OK', r.length === 2 && r.every(x => x.result === 'OK'), r);
  check('2 details: values', W.details[D1].cr49f_net === 45.79 && W.details[D2].cr49f_net === 21.55, W.details);
  check('2 details: text', C.netText(r) === '想定重量 (ブッキング詳細) も実績に更新: 46 → 45.79 · 23 → 21.55', C.netText(r));

  // 3) 一部だけ入力 (本数 3 · 繋がった数 2) → 書かない COUNT_DIFF
  W = world(); w = writer(W);
  r = await w.syncNet([ok('c4', D3)]);
  check('count diff: SKIP COUNT_DIFF', r[0].result === 'SKIP' && r[0].skip_reason === 'COUNT_DIFF' && r[0].before === 69 && r[0].after === null, r);
  check('count diff: no PATCH', !W.reqs.some(q => q[0] === 'PATCH') && W.details[D3].cr49f_net === 69, W.reqs);
  check('count diff: yellow text', /更新しなかった明細 1 件（明細の本数と繋がったコンテナの数が違う）/.test(C.netText(r)), C.netText(r));

  // 4) N/W 空欄 → NW_BLANK
  W = world(); W.cts.c2.nw = null; w = writer(W);
  r = await w.syncNet([ok('c1', D1)]);
  check('nw blank: SKIP NW_BLANK', r[0].result === 'SKIP' && r[0].skip_reason === 'NW_BLANK' && !W.reqs.some(q => q[0] === 'PATCH'), r);

  // 5) If-Match 412 → PRECONDITION_FAILED (コンテナは別 · ここでは記録だけ)
  W = world(); W.fail412 = true; w = writer(W);
  r = await w.syncNet([ok('c1', D1)]);
  check('412: PRECONDITION_FAILED', r[0].result === 'PRECONDITION_FAILED' && r[0].skip_reason === 'PRECONDITION_FAILED' && W.details[D1].cr49f_net === 46, r);

  // 6) 明細なし · 読めない · 同じ値 · 失敗行 (OK 以外) は見ない
  W = world(); w = writer(W);
  r = await w.syncNet([{ result: 'OK', ct_id: 'c9', detail_id: null }, { result: 'ERROR', ct_id: 'c1', detail_id: D1 }]);
  check('no detail: NO_DETAIL · error row ignored', r.length === 1 && r[0].skip_reason === 'NO_DETAIL' && W.reqs.length === 0, r);
  W = world(); W.readFail = true; w = writer(W);
  r = await w.syncNet([ok('c1', D1)]);
  check('read fail: READ_FAIL', r[0].skip_reason === 'READ_FAIL' && !W.reqs.some(q => q[0] === 'PATCH'), r);
  W = world(); W.details[D1].cr49f_net = 45.795; w = writer(W);
  r = await w.syncNet([ok('c1', D1)]);
  check('same within 0.01: SAME no PATCH', r[0].result === 'SAME' && !W.reqs.some(q => q[0] === 'PATCH') && C.netText(r) === '', r);
  W = world(); W.patchCode = 403; w = writer(W);
  r = await w.syncNet([ok('c1', D1)]);
  check('PATCH 403: ERROR recorded', r[0].result === 'ERROR' && r[0].error === 'PATCH 403' && W.details[D1].cr49f_net === 46, r);

  // 7) 元に戻す: 今 = 入れた値 → before へ · 違う値 = CHANGED (戻さない)
  W = world(); w = writer(W);
  r = await w.syncNet([ok('c1', D1), ok('c3', D2)]);
  W.details[D2].cr49f_net = 22; W.details[D2].etag += 1;              // 他の人が明細 2 を変えた
  let b = await writer(W).restoreNet(r);
  const b1 = b.find(x => x.id === D1), b2 = b.find(x => x.id === D2);
  check('undo: D1 back to 46', b1 && b1.result === 'OK' && b1.before === 45.79 && b1.after === 46 && W.details[D1].cr49f_net === 46, b);
  check('undo: D2 CHANGED kept', b2 && b2.result === 'SKIP' && b2.skip_reason === 'CHANGED' && W.details[D2].cr49f_net === 22, b);
  check('undo: skip non-OK records', (await writer(W).restoreNet([{ id: D3, result: 'SKIP', before: 69, after: null }])).length === 0);

  // 8) netPlan · CT 番号の形 (opts.ct_format の時だけ)
  check('plan count null = COUNT_DIFF', C.netPlan({ cr49f_count: null }, [{ crcf9_n_w: 1 }]).skip_reason === 'COUNT_DIFF');
  check('plan no container', C.netPlan({ cr49f_count: 0 }, []).skip_reason === 'NO_CONTAINER');
  check('ct format', C.ctFormatOk('TSTU0000015') && !C.ctFormatOk('TSTU000001-5') && !C.ctFormatOk('TSTU000001') && C.ctFormatOk(null));
  const row = { container_id: 'x', ct: 'TSTU 000001-5', ct_id: 'g1', status: '自動OK', n_w: 1000, t_w: 100, bales: 3, seal: 'S1' };
  const cell = { '@odata.etag': 'W/"1"', crcf9_container_no: null };
  const on = C.compareRow(row, cell, [], { ct_format: true }), off = C.compareRow(row, cell, [], null);
  check('compareRow ct_format on: skip CT_FORMAT', on.skip === 'CT_FORMAT' && on.warnings.indexOf('CT_FORMAT') >= 0 && !Object.keys(on.patch).length, on);
  check('compareRow ct_format off: unchanged', off.skip === null, off);
  const good = C.compareRow(Object.assign({}, row, { ct: 'tstu0000015' }), cell, [], { ct_format: true });
  check('compareRow ct_format on: good CT passes', good.skip === null && good.patch.crcf9_container_no === 'TSTU0000015', good);

  const bad = checks.filter(c => !c.ok);
  console.log(JSON.stringify({ checks: checks.length, ok: checks.length - bad.length, bad: bad }));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
