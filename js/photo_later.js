/* ✦ Powered by LEENAI Automation System — 写真後送 (v0.3.102 · 決定 #465 · エンジン v0.5.231 out_photo_later · act_photo_later)
   - 搬入票 は全部届いていて 写真だけ無い IV (エンジン iv.photo_later.eligible) = CY CUT の前の営業日 13:00 (iv.photo_later.opens_at) から
     IV 見出しに 「写真後送で確認」。押すと確認窓 (CT ごとの 搬入票の値 5 項目) → 「確認しました」 = _actions photo_later_confirm (誰 · いつ)
   - エンジン反映 = その行が 「確認済（写真後送）」 (自動OK の数に入れない) → Compass入力 · 通関書類送付 が開く (今の条件 = 全行 自動OK / 確認済)
   - 「元に戻す」 = undo (Compass入力 · 通関書類 送付 の前まで · エンジンも同じ検査)
   - 写真が届いた後: エンジン rows[].photo_later.check — differ = 赤 「写真と確認値が違います」 · match = 「写真 着 · 一致」 · waiting = IV に 「写真 後送 待ち」
   - meta.photo_later が無いエンジン = 何も出さない (今の画面のまま) */
'use strict';
window.C01 = window.C01 || {};

C01.photoLater = (function () {
  var A = null;
  function api() { return A || (A = C01.app._api()); }
  var MSG = '写真は未着です。搬入票の値で COMPASS 入力・通関書類送付を進めます。';
  var BODY_LINE = '写真は入手次第送付いたします。';
  var WHY = { NO_HANNYU: '搬入票が届いていない CT があります', SEAL_MISSING: '搬入票にシール番号がありません（写真でしか読めない業者）', FIELD_MISSING: '搬入票に足りない項目があります',
    DOC_CONFLICT: '書類どうしで値が違います', CT_CHECKDIGIT: 'CT のチェックディジットが合いません', NO_SLOT: '枠が決まっていない行があります',
    OTHER_RECHECK: '写真以外の理由で要確認の行があります', HAS_PHOTOS: '写真は届いています（写真以外の理由）', NOTHING_WAITING: '待っている写真はありません' };
  function meta() { var m = api().S.meta; return (m && m.photo_later) || null; }
  function on() { return !!meta(); }
  function actOn() { var m = meta(); return !!(m && m.act); }
  function nowIso() { return (C01.PHOTO_LATER && C01.PHOTO_LATER.now) || api().jstNow(); }
  function acts() { var S = api().S, out = []; (S.actions || []).concat(S.mine || []).forEach(function (x) { var a = x.action || x; if (a && a.action_id) out.push({ a: a, pending: !!x.pending }); }); return out; }
  function undone() { var u = {}; acts().forEach(function (x) { if (x.a.action === 'undo' && x.a.value && x.a.value.action_id) u[x.a.value.action_id] = x.a; }); return u; }
  /* 確認の記録 (エンジン iv.photo_later.confirmed · まだ反映されていない _actions) — 元に戻したものは除く */
  function confirmRec(iv) {
    if (!iv) return null;
    var u = undone(), p = iv.photo_later || {}, c = p.confirmed;
    if (c && !u[c.action_id]) return { action_id: c.action_id, by: c.by, at: c.at, engine: true, cts: (iv.rows || []).filter(function (r) { return r.photo_later && r.photo_later.action_id === c.action_id; }).map(function (r) { return { container_id: r.container_id }; }) };
    var mine = acts().filter(function (x) { return x.a.action === 'photo_later_confirm' && x.a.iv === iv.iv_no && !u[x.a.action_id] && !(c && x.a.action_id === c.action_id); })
      .sort(function (x, y) { return String(y.a.at).localeCompare(String(x.a.at)); })[0];
    return mine ? { action_id: mine.a.action_id, by: mine.a.by, at: mine.a.at, pending: true, cts: (mine.a.value && mine.a.value.cts) || [] } : null;
  }
  /* 行の状態: 'engine' (エンジン反映済み) · 'pending' (反映待ち) · 'undone' (元に戻した · 反映待ち) · null */
  function rowState(r, iv) {
    if (!on() || !r) return null;
    if (r.photo_later) return undone()[r.photo_later.action_id] ? 'undone' : 'engine';
    var c = confirmRec(iv);
    return c && c.pending && c.cts.some(function (x) { return x.container_id === r.container_id; }) ? 'pending' : null;
  }
  /* 通関書類送付: 本文に 「写真は入手次第」 · 写真 zip を作らない (この IV に 写真後送 の行がある) */
  function ivLater(iv) {
    if (!on() || !iv) return false;
    return (iv.rows || []).some(function (r) { var s = rowState(r, iv); return (s === 'engine' || s === 'pending') && !r.has_photos; });
  }
  function sentLive(iv) {
    return !!((iv.customs_sent || []).some(function (x) { return !(x.value || {}).test; }) ||
      acts().some(function (x) { return x.a.action === 'customs_sent' && x.a.iv === iv.iv_no && !((x.a.value || {}).test); }));
  }
  function compassDone(iv) { var l = api().compassRecords(iv)[0]; return !!l && !l.value.undo_of; }
  function md16(s) { return String(s || '').slice(5, 16).replace('T', ' ').replace('-', '/'); }
  function checkState(iv) { var p = iv.photo_later || {}; return (p.check && p.check.state) || null; }
  var FJA = { ct: 'CT', seal: 'シール', n_w: '正味重量', t_w: '風袋重量', bales: 'ベール数' };
  /* 違う時の文: 写真 = 「写真と確認値が違います」 · 後から届いた書類だけ = 「書類と確認値が違います」 (エンジン check.src) */
  function differWord(srcs) { return (srcs || []).indexOf('photo') >= 0 || !(srcs || []).length ? '写真と確認値が違います' : '書類と確認値が違います'; }
  function ivSrcs(iv) { var o = []; (iv.rows || []).forEach(function (r) { var k = r.photo_later && r.photo_later.check; if (k && k.state === 'differ') (k.src || []).forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); }); return o; }

  /* ── 実況表 IV 見出し ── */
  function headHtml(g) {
    var a = api(), esc = a.esc, iv = g.iv, p = iv.photo_later;
    if (!on() || !p) return '';
    var c = confirmRec(iv), st = checkState(iv), done = compassDone(iv) || sentLive(iv);
    if (c) {
      var who = esc(a.staffName(c.by) || c.by || '');
      var h = '<button class="c01-plater c01-plater-ok" data-plater="' + esc(iv.iv_no) + '" title="' + esc('写真後送で確認 ' + md16(c.at) + ' · ' + (a.staffName(c.by) || c.by || '') + (c.pending ? '（反映待ち）' : '') + ' — 押すと記録 · 元に戻す') + '">写真後送 確認済 · ' + who + '</button>';
      if (c.engine && st === 'differ') h += ' <span class="c01-plater-differ" data-plater-differ title="後から届いた 写真 · 書類の値が 確認した 搬入票の値 と違います — 担当に確認してください">' +
        esc(differWord(ivSrcs(iv)) + (done ? '（COMPASS・通関 送付済）' : '')) + '</span>';
      else if (c.engine && st === 'match') h += ' <small class="c01-plater-match" data-plater-match title="写真が届き、確認した値と一致しました">写真 着 · 一致</small>';
      else h += ' <small class="c01-cphotolater" data-plater-wait title="写真はまだです — 写真の催促は続きます。届いたら通関業者に写真を送ってください">写真 後送 待ち</small>';
      return h;
    }
    if (!p.eligible && !compassDone(iv)) return whyHtml(iv, p);       /* v0.3.122 (R12Y191U12): 開かない理由 (止めている CT) */
    if (!p.eligible || compassDone(iv)) return '';
    var t = String(p.opens_at || ''), open = !!t && Date.parse(nowIso()) >= Date.parse(t);
    if (!open || !actOn()) return ' <small class="c01-plater-soon" data-plater-soon title="' + esc('搬入票は全部届いています · 写真だけ未着 — ' + md16(t) + ' から 「写真後送で確認」 で Compass入力 · 通関書類送付 ができます') + '">写真後送 可（' + esc(md16(t)) + '〜）</small>';
    return '<button class="c01-btn-sub c01-plater" data-plater="' + esc(iv.iv_no) + '" title="搬入票は全部届いています · 写真だけ未着 — 確認すると Compass入力 · 通関書類送付 ができます">写真後送で確認</button>';
  }
  /* ── v0.3.122 (R12Y191U12 · 職員の問い合わせ): 「写真後送で確認」 が開かない IV — 止めている CT と理由 (エンジン iv.photo_later.why · 最大 3 行) ──
     写真だけ待つ行がある IV (waiting_n ≥ 1) だけ · OTHER_RECHECK = その行の理由の文 (写真以外) · ほか = WHY の文 · why が無い (古いエンジン) = 今までどおり 何も出さない。
     OTHER_RECHECK の行 (写真 0 · 搬入票の 5 項目は そろって一致 = エンジンが確かめ済み) = 「この値で確認」 → 5 項目を confirm_value (エンジン: 5 項目 全部 人の値 = その行は待たない) */
  var KEEP_F = ['ct', 'seal', 'n_w', 't_w', 'bales'];
  function rowOf(iv, cid) { return (iv.rows || []).filter(function (r) { return r.container_id === cid; })[0] || null; }
  function keepLeft(iv, r) { var h = api().humanOf(r, iv) || {}; return KEEP_F.filter(function (f) { return !h[f]; }); }
  function whyText(w) { return w.reason === 'OTHER_RECHECK' && (w.text || []).length ? String(w.text[0]) : (WHY[w.reason] || w.reason || ''); }
  function whyHtml(iv, p) {
    var esc = api().esc, ws = p.why || [];
    if (!ws.length || !(p.waiting_n > 0)) return '';
    var lines = ws.slice(0, 3).map(function (w) {
      var r = rowOf(iv, w.container_id), btn = '';
      if (w.reason === 'OTHER_RECHECK' && r && !r.has_photos && actOn()) {
        btn = keepLeft(iv, r).length ? ' <button class="c01-btn-ghost2 c01-plater-keep" data-plater-keep="' + esc(iv.iv_no + '|' + w.container_id) + '" title="業者 · 原本で確かめて 5 項目が正しい時だけ">この値で確認</button>'
          : ' <small class="t2" data-plater-kept>確認済（反映待ち）</small>';
      }
      return '<span class="c01-plater-why" data-plater-why="' + esc(w.container_id) + '">' + esc('写真後送できない理由: ' + (w.ct || (r && r.ct) || '（CT 不明）') + ' — ' + whyText(w)) + '</span>' + btn;
    });
    if (ws.length > 3) lines.push('<span class="c01-plater-why t2">ほか ' + (ws.length - 3) + ' 行</span>');
    return ' <span class="c01-plater-whys" data-plater-whys>' + lines.join('<br>') + '</span>';
  }
  function keep(key) {
    var a = api(), esc = a.esc, k = String(key || '').split('|'), iv = a.ivById(k[0]), r = iv && rowOf(iv, k[1]);
    var w = iv && ((iv.photo_later || {}).why || []).filter(function (x) { return x.container_id === k[1]; })[0];
    if (!iv || !r || !w) return;
    var left = keepLeft(iv, r), h = a.humanOf(r, iv) || {};
    var val = function (f) { return h[f] ? h[f].value : r[f]; };
    var miss = left.filter(function (f) { var v = val(f); return v == null || v === ''; });
    var tbl = '<table class="c01-permit-tbl c01-plater-tbl" data-plater-keeptbl><tr><th>CT番号</th><th>シール番号</th><th>正味重量</th><th>風袋重量</th><th>ベール数</th></tr><tr>' +
      KEEP_F.map(function (f) { var v = val(f); return '<td class="' + (f === 'ct' || f === 'seal' ? 'mono' : 'r') + '">' + esc(v == null ? '' : v) + (h[f] ? ' <small class="t2">確認済</small>' : '') + '</td>'; }).join('') + '</tr></table>';
    var html = '<div class="c01-mh"><b>この値で確認</b><span class="mono">' + esc(iv.iv_no) + '</span><span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p class="c01-cbox c01-cy" data-plater-keepwhy><b>' + esc('写真後送できない理由: ' + (r.ct || '') + ' — ' + (w.text || []).join(' · ')) + '</b></p>' +
      '<p>業者 · 原本で確かめて、下の 5 項目が正しい時だけ 「確認済にする」 を押してください。違う値は 行の ✎ 修正 で直してください。</p>' + tbl +
      (miss.length ? '<p class="c01-warn2" data-plater-keepmiss>空欄の項目があります — ✎ 修正 で入力してください</p>' : '') +
      '<p class="t2">確認する人: <b>' + esc((a.S.me && a.S.me.name) || '') + '</b> · 数分後の反映で 「写真後送で確認」 が出ます。</p>' +
      '<p><button class="c01-btn-pri" id="plater-keep-go"' + (miss.length || !left.length ? ' disabled' : '') + '>確認済にする</button></p></div>';
    a.showModal(html);
    var m = document.getElementById('c01-modal'), go = m && m.querySelector('#plater-keep-go');
    if (go) go.onclick = function () {
      if (!a.S.me || !a.S.me.email) { a.toast('担当者を選んでください', 'error'); return; }
      var chain = Promise.resolve();
      left.forEach(function (f) {
        var v = val(f);
        chain = chain.then(function () { return a.writeAction(a.mkAction('confirm_value', { iv: iv.iv_no, ct: r.ct, field: f, value: f === 'ct' ? String(v) : v, source: C01.actSrc('搬入票'), queue_id: a.editQid(r, f) })); });
      });
      chain.then(function () { a.toast('確認しました — 数分後に 「写真後送で確認」 が出ます · ' + (r.ct || ''), 'ok'); a.closeModal(); a.render(); })
        .catch(function () { /* writeAction が知らせる */ });
    };
  }
  /* 行の 状況 の後ろ (写真が届いて値が違う · 一致) */
  function rowBadge(r) {
    var pl = r && r.photo_later, s = pl && pl.check && pl.check.state;
    if (!on() || !s) return '';
    if (s === 'differ') return ' <span class="c01-plater-differ" data-plater-rowdiffer title="' + api().esc((pl.check.fields || []).map(function (f) { return FJA[f] || f; }).join('・') + ' が 確認した値 と違います（' +
      ((pl.check.src || []).map(function (x) { return x === 'doc' ? '後から届いた書類' : '写真'; }).join('・') || '写真') + '）') + '">' + differWord(pl.check.src) + '</span>';
    if (s === 'match') return ' <small class="c01-plater-match" data-plater-rowmatch>写真 着 · 一致</small>';
    return '';
  }

  /* ── 確認窓 ── */
  function open(ivNo) {
    var a = api(), esc = a.esc, iv = a.ivById(ivNo);
    if (!iv || !iv.photo_later) return;
    var p = iv.photo_later, c = confirmRec(iv), done = compassDone(iv) || sentLive(iv);
    var cts = c ? (c.engine ? (iv.rows || []).filter(function (r) { return r.photo_later && r.photo_later.action_id === c.action_id; }).map(function (r) { return Object.assign({ container_id: r.container_id }, r.photo_later.values); }) : c.cts) : (p.cts || []);
    var tbl = '<table class="c01-permit-tbl c01-plater-tbl" data-plater-tbl><tr><th>CT番号</th><th>シール番号</th><th>正味重量</th><th>風袋重量</th><th>ベール数</th><th>出所</th></tr>' +
      cts.map(function (x) { return '<tr><td class="mono">' + esc(x.ct || '') + '</td><td class="mono">' + esc(x.seal || '') + '</td><td class="r">' + esc(x.n_w == null ? '' : x.n_w) + '</td><td class="r">' + esc(x.t_w == null ? '' : x.t_w) + '</td><td class="r">' + esc(x.bales == null ? '' : x.bales) +
        '</td><td data-plater-src>' + esc((x.src || []).join('・')) + '</td></tr>'; }).join('') + '</table>';
    var head = '<div class="c01-mh"><b>写真後送で確認</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv.bkg_no || '') + ' · CY ' + esc(a.md(iv.cy_cut)) + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">';
    var body;
    if (c) {
      body = '<p data-plater-rec>' + esc(md16(c.at)) + ' · ' + esc(a.staffName(c.by) || c.by || '') + ' が確認しました' + (c.pending ? '（反映待ち）' : '') + '</p>' + tbl +
        (done ? '<p class="c01-note2" data-plater-noundo>Compass入力 · 通関書類送付 の後は 元に戻せません。</p>' :
          '<p><button class="c01-btn-ghost2" id="plater-undo">元に戻す</button></p>');
    } else {
      body = '<p class="c01-cbox c01-cy" data-plater-msg><b>' + esc(MSG) + '</b></p>' + tbl +
        '<p class="t2">確認する人: <b data-plater-me>' + esc((a.S.me && a.S.me.name) || '') + '</b> · 写真の催促は続きます。写真が届いたら エンジンが 写真と この値を見比べます。</p>' +
        '<p><button class="c01-btn-pri" id="plater-ok">確認しました</button></p>';
    }
    a.showModal(head + body + '</div>');
    var m = document.getElementById('c01-modal');
    var okb = m && m.querySelector('#plater-ok'), ub = m && m.querySelector('#plater-undo');
    if (okb) okb.onclick = function () {
      if (!a.S.me || !a.S.me.email) { a.toast('担当者を選んでください', 'error'); return; }
      var v = { cts: cts.map(function (x) { return { container_id: x.container_id, ct: x.ct, seal: x.seal, n_w: x.n_w, t_w: x.t_w, bales: x.bales }; }), opens_at: p.opens_at || null };
      a.writeAction(a.mkAction('photo_later_confirm', { iv: ivNo, ct: null, field: null, source: null, value: v })).then(function () {
        a.toast('写真後送で確認しました — Compass入力 · 通関書類送付 ができます · ' + ivNo, 'ok');
        a.closeModal(); a.render();
      }).catch(function () { /* writeAction が知らせる */ });
    };
    if (ub) ub.onclick = function () {
      a.writeAction(a.mkAction('undo', { iv: ivNo, ct: null, field: null, source: null, value: { action_id: c.action_id } })).then(function () {
        a.toast('元に戻しました · ' + ivNo, 'ok');
        a.closeModal(); a.render();
      }).catch(function () { /* writeAction が知らせる */ });
    };
  }
  return { on: on, actOn: actOn, rowState: rowState, ivLater: ivLater, headHtml: headHtml, rowBadge: rowBadge, open: open, confirmRec: confirmRec, keep: keep, whyText: whyText,
    MSG: MSG, BODY_LINE: BODY_LINE, WHY: WHY, LABEL: '確認済（写真後送）' };
})();
