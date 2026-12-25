/* ✦ Powered by LEENAI Automation System — C-01 搬入票 TOOL 本体 (実況表 · 確認・入力 · 写真)
   画面の基準 = 試案 (relay\design\試案_実況表_Main / 試案_確認入力_Input)。データは C01.sources から読む (HTML・JS にデータなし)。 */
'use strict';
window.C01 = window.C01 || {};

(function () {
  var FIELD_LABEL = { ct: 'CT番号', seal: 'シール番号', n_w: '正味重量', t_w: '風袋重量', bales: 'ベール数', work_date: '作業日' };
  var FIELD_SHORT = { ct: 'CT', seal: 'シール', n_w: '正味', t_w: '風袋', bales: 'ベール', work_date: '作業日' };
  var REASON_SHORT = { SOURCE_MISMATCH: '値の違い', RANGE: '範囲外', MISSING_FIELD: '未読', NO_SLOT: '枠なし', SLOT_VANISHED: '枠なし',
    SLOT_CANDIDATES: '枠候補', SAME_COND_NOT_ELIGIBLE: '枠候補', UNIT_PRICE_DIFF: '単価', AUTO_CORRECTED: '自動補正', GROUP_HOLD: '写真', CT_INVALID: 'CT', SEAL_FORMAT: 'シール',
    WORK_DATE: '作業日', MIN_SOURCES: '確認1つ', SAME_CT_TWO_CONTAINERS: 'CT重複', BALES_UNSEEN: 'ベール数', WEIGHT_MISMATCH: '重量', TW_MISSING: '風袋',
    SLOT_CONFLICT: '枠の重なり', NEAR_DUP: '似たCT', NOT_IN_LIST: 'リスト外', LAYOUT_UNAPPROVED: '新しい書式', FIELD_RULE_NO_AUTO: '手確認', BKG_CONFLICT: 'BKG',
    UNREGISTERED_SENDER: '送信元', 'CUT後受信': 'CUT後',   /* v0.3.24 (R7X Part B · #212): 理由文言 v0.1 の短い表 */
    CONTRACT_MONTH_CONFLICT: '契約月', NW_OVER_LIMIT: '重量',   // R6M7: 사유 코드 27 (#115) · 28 (#125) — 문장은 엔진 reason_text
    PHOTO_SET_INCOMPLETE: '写真不足', PACKER_AUTOSTOP: '停止中' };   // R6M11: 사유 코드 29 (#129·#131) · 30 (#118) — 문장은 엔진 reason_text
  // R6M11 (#129 「実況表 行に足りない写真の種類」): 사유 29 줄의 빠진 종류 (엔진 row.photo_missing) — 문장의 {없는 종류} 를 바꿈
  function reasonTexts(r) {
    var miss = r.photo_missing || '';
    return (r.reason_text || []).map(function (t) { return String(t).split('{없는 종류}').join(miss || '—'); });
  }
  /* v0.3.24 (R7X Part B · #212 · relay/design/理由文言_v0_1.md): 説明 1 行 (見える) · やること 1 行 (hover / クリック) — {A}{B} = 写真・搬入票・FAX・Excel・EIR・計量票・納品書 · {項目} = 項目名 */
  var REASON_TEXT = {
    SOURCE_MISMATCH: ['{A}と{B}で{項目}が違います。', '原本を見て正しい方を選んでください。'],
    MIN_SOURCES: ['{項目}を確かめた書類が{A}の1つだけです。', '{A}を見て値が合っていれば「確認する」。'],
    BALES_UNSEEN: ['ベール数がいつもの数と大きく違います。', '搬入票のベール数を確認してください。'],
    WEIGHT_MISMATCH: ['正味＋風袋が総重量と合いません。', '搬入票の3つの重量を確認してください。'],
    NW_OVER_LIMIT: ['正味重量が26,000kgを超えています。', '総重量を正味に書いた可能性 — 搬入票を確認。'],
    TW_MISSING: ['風袋重量が読めませんでした。', '搬入票か写真の風袋を入力してください。'],
    MISSING_FIELD: ['{項目}が読めませんでした。', '原本を見て入力してください。'],
    RANGE: ['{項目}がいつもの範囲の外です。', '原本の値を確認してください。'],
    CT_INVALID: ['CT番号の最後の数字（チェック）が合いません。', '写真のCTを見て直してください。'],
    SEAL_FORMAT: ['シール番号の形がこの船会社と違います。', '写真のシールを見て確認してください。'],
    AUTO_CORRECTED: ['読み違いを自動で直した値があります。', '直した値が原本と合うか見てください。'],
    WORK_DATE: ['作業日が受信日と大きく離れています。', '原本の作業日を見て ✎ 修正。'],
    NO_SLOT: ['この行が入る COMPASS 枠が見つかりません。', 'COMPASS の枠を確認してください。'],
    SLOT_CANDIDATES: ['入る枠の候補が2つ以上あります。', '「スロット変更」で枠を選んでください。'],
    SAME_COND_NOT_ELIGIBLE: ['同じ条件の枠が2つ以上あり選べません。', '「スロット変更」で枠を選んでください。'],
    SLOT_VANISHED: ['入っていた COMPASS 枠がなくなりました。', 'COMPASS の枠を確認してください。'],
    SLOT_CONFLICT: ['同じ枠に別のコンテナも入りそうです。', 'どちらの枠か選んでください。'],
    UNIT_PRICE_DIFF: ['同じ条件で単価・契約が違う枠があります。', '正しい契約の枠を選んでください。'],
    CONTRACT_MONTH_CONFLICT: ['メール件名の月とExcelの契約月が違います。', '契約月を確認して枠を選んでください。'],
    SAME_CT_TWO_CONTAINERS: ['同じCTの行が2つあります。', '同じコンテナなら「合わせる」。'],
    NEAR_DUP: ['1字だけ違うCTの行があります。', '写真のCTを見て確認してください。'],
    NOT_IN_LIST: ['業者のExcelにないCTです。', '写真のCTを確認してください。'],
    GROUP_HOLD: ['写真のまとまりがはっきりしません。', '写真を見て同じコンテナか確認。'],
    PHOTO_SET_INCOMPLETE: ['通関用写真が足りません（{ない種類}）。', '写真を見て「写真OK」か催促。'],
    PACKER_AUTOSTOP: ['この業者は自動OKを一時止めています。', '値を原本で確認してください。'],
    LAYOUT_UNAPPROVED: ['まだ確認していない書式の書類です。', '値を原本で確認してください。'],
    FIELD_RULE_NO_AUTO: ['この項目は人が確認する設定です。', '原本で確認してください。'],
    BKG_CONFLICT: ['書類によってBKG番号が違います。', '正しいBKGを確認してください。'],
    UNREGISTERED_SENDER: ['登録されていない送信元のメールです。', '当社の書類か確認してください。'],
    'CUT後受信': ['CYカット後の受信です。船会社に確認してください。', '']
  };
  /* 理由コード → {code, short, desc, todo} ({A}{B}{項目} を その行 · 項目の出典で埋める — 分からない時は 「書類」 「値」) */
  function reasonInfo(code, r, qs) {
    var t = REASON_TEXT[code];
    if (!t) return null;
    var item = '', A = '', B = '';
    (qs || []).forEach(function (q) {
      if (!item && q.field && FIELD_LABEL[q.field]) item = FIELD_LABEL[q.field];
      if (!A && q.values) { var ks = Object.keys(q.values); if (ks.length >= 2) { A = ks[0]; B = ks[1]; } else if (ks.length === 1) { A = B = ks[0]; } }
      if (code === 'MIN_SOURCES' && q.field_sources) {
        var one = [];
        Object.keys(q.field_sources).forEach(function (f) {
          var ag = (q.field_sources[f] || []).filter(function (x) { return x.agree; });
          if (ag.length === 1 && ['seal', 'n_w', 't_w', 'bales'].indexOf(f) >= 0) { one.push(FIELD_LABEL[f]); if (!A) A = ag[0].src; }
        });
        if (one.length && !item) item = one.join('・');
      }
    });
    var fill = function (x) { return String(x).split('{A}').join(A || '書類').split('{B}').join(B || '別の書類').split('{項目}').join(item || '値').split('{ない種類}').join((r && r.photo_missing) || '—'); };
    return { code: code, short: REASON_SHORT[code] || code, desc: fill(t[0]), todo: fill(t[1]) };
  }
  /* v0.3.28 (R8F · #233 D-142 · エンジン row.link_single): 連結した書類 (人 = IVに連結 · rot = 向きを直して読んだ FAX) の値が その項目の唯一の出典 → 確認が必要 */
  function linkSingleInfo(r) {
    var ls = r && r.link_single;
    if (!ls || !(ls.fields || []).length) return null;
    var item = ls.fields.map(function (f) { return FIELD_LABEL[f] || f; }).join('・');
    var who = ls.by === 'rot' ? '向きを直して読んだ FAX' : '連結した書類';
    return { code: 'MIN_SOURCES', short: REASON_SHORT.MIN_SOURCES || 'MIN_SOURCES', link: true,
      desc: who + 'だけの値です（' + item + '）。確認が必要です。', todo: '原本を見て値が合っていれば「確認する」。違えば ✎ 修正。' };
  }
  /* v0.3.117 (R12Y181 Part 1 · エンジン v0.5.270 out_price_weight_mixed_info): 品名が違う · 書類に品名が無い ため 重さで単価を決めなかった行 = 理由の欄に 1 行 */
  var MIXED_GRADE = { code: 'PRICE_WEIGHT_SKIPPED_MIXED_GRADE', short: '単価', desc: '品名が違う（または書類に品名が無い）ため、重さで単価を決めていません。',
    todo: '原本の品名と枠の契約を確認して枠を選ぶ' };
  function reasonInfos(r, qs) {
    var rt = reasonTexts(r);
    var ls = linkSingleInfo(r);
    var out = (r.reasons || []).map(function (c, i) { return (c === 'MIN_SOURCES' && ls) || reasonInfo(c, r, qs) || { code: c, short: REASON_SHORT[c] || c, desc: rt[i] || c, todo: '' }; });
    if ((r.info || []).indexOf(MIXED_GRADE.code) >= 0) {
      var at = (r.reasons || []).indexOf('UNIT_PRICE_DIFF');
      out.splice(at >= 0 ? at + 1 : out.length, 0, MIXED_GRADE);
    }
    return out;
  }
  /* 説明 1 行 + 「?」 (やること: hover = title · クリック / タッチ = その横に 1 行) */
  function reasonLine(ri) {
    return '<span class="c01-rdesc" data-rcode="' + esc(ri.code) + '">' + esc(ri.desc) + (ri.todo ? ' <button class="c01-rq" type="button" data-todo="' + esc(ri.todo) + '" title="' + esc(ri.todo) + '" aria-label="やること">?</button>' : '') + '</span>';
  }
  function reasonTitle(ris) { return ris.map(function (x) { return x.desc + (x.todo ? ' → ' + x.todo : ''); }).join('\n'); }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.c01-rq') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var nx = b.parentNode.querySelector('.c01-rtodo');
    if (nx) { nx.parentNode.removeChild(nx); return; }
    var sp = document.createElement('span'); sp.className = 'c01-rtodo'; sp.textContent = '→ ' + b.getAttribute('data-todo');
    b.parentNode.appendChild(sp);
  }, true);
  var KIND = {
    '値の違い': { key: 'diff', color: 'var(--c-diff)' },
    '手入力': { key: 'manual', color: 'var(--c-manual)' },
    '写真のCT': { key: 'photo', color: 'var(--c-photo)', label: '写真の CT' },
    '未分類FAX': { key: 'fax', color: 'var(--c-fax)', label: '未分類 FAX' },
    '写真不足': { key: 'photo', color: 'var(--c-photo)' },    /* R6M13 (エンジン out_queue_photo_set): 理由 29 の行 — 写真を見て 確認する */
    '業者・IV未定': { key: 'hold', color: 'var(--c-fax)', label: '業者・IV 未定' },
    '写真・IV未定': { key: 'hold', color: 'var(--c-photo)', label: '写真・IV 未定' },   /* v0.3.116 (R12Y178U2 · #493 · エンジン out_hold_photo_card): 業者・IV未定 のうち 業者ファイルが全部写真 (表示だけ · queue の kind は 業者・IV未定) */   /* v0.3.11 (R7J Part C · エンジン out_queue_hold): 保留中のメールの書類 */
    '他社搬入票候補': { key: 'foreign', color: 'var(--c-fax)', label: '他社搬入票候補' },   /* v0.3.20 (R7U Part D · 決定 #202 · エンジン s3_foreign_doc_v2): 他の会社の書類らしい */
    '同一候補': { key: 'same', color: 'var(--c-photo)', label: '同一コンテナ候補' },   /* v0.3.12 (R7K Part C · 決定 #150): FAX の行 ↔ 写真の行 (エンジン same_cand) */
    '確認済の見直し': { key: 'diff', color: 'var(--c-diff)', label: '確認済の見直し' },
    '入力後の差異': { key: 'diff', color: 'var(--c-diff)', label: '入力後の差異' },   /* v0.3.52 (R10W · #307 · エンジン out_input_diff_card): Compass入力 の後で 値 · 枠 が違う行 */   /* v0.3.47 (R9Y Part 0-2 · エンジン out_review_card): 確認済の行の根拠が合わない (確認の後で 同じ CT の書類が 「搬入票ではない」) */
    '書類のダウンロード失敗': { key: 'hold', color: 'var(--c-diff)', label: '書類のダウンロード失敗' },   /* v0.3.119 (R12Y191U3 · #497 ② · エンジン out_dl_fail_cut_card): CUT 当日の書類リンクが 2 回続けて取れない (表示だけ · queue の kind は 業者・IV未定) */
    '値の確認': { key: 'diff', color: 'var(--c-diff)', label: '値の確認' }   /* v0.3.24 (R7X Part A · エンジン out_queue_value_check): 再確認 なのに他の項目が無い行 — 値を見て 確認する */
  };
  var VCHK = '値の確認';
  var SAME = '同一候補';
  var HOLD = '業者・IV未定';
  var PHOTO_HOLD = '写真・IV未定';
  function photoHold(q) { return !!(q && q.kind === HOLD && q.photo_card && q.photo_card.kind === PHOTO_HOLD); }
  var DL_FAIL = '書類のダウンロード失敗';
  function dlFail(q) { return !!(q && q.kind === HOLD && q.dl_card && q.dl_card.kind === DL_FAIL); }
  function qkind(q) { return photoHold(q) ? PHOTO_HOLD : dlFail(q) ? DL_FAIL : q.kind; }
  C01.dlFail = dlFail;                  /* 試験用 */
  C01.qkindOf = function (q) { return qkind(q); };   /* 試験用 */
  C01.photoHold = photoHold;            /* 試験用 */
  var FOREIGN = '他社搬入票候補';
  var REVIEW = '確認済の見直し';
  /* v0.3.52 (R10W · #307): 「入力後の差異」 = Compass入力 で固定した行 (エンジン input_frozen) の 入力値 と 新しい値 を並べる · 2 つのボタン
     「入力値のまま」 = _actions input_keep · 「新しい値でCompass再入力」 = input_diff_take → Compass入力 の画面 (エンジンの設定が off なら このカードは出ない) */
  var IDIFF = '入力後の差異';
  var IDIFF_WHY = { record: 'Compass入力の記録と、今の行の値・枠が違います', new_doc: 'Compass入力の後で届いた書類・写真の値が、入力した値と違います',
    compass_slot: 'Compass入力の後で、COMPASS ではこの CT が別の枠に入っています',
    merge_undo: 'まとめを元に戻しました — Compass 入力値は そのまま（入力済）',   /* v0.3.67 (R12Y5 · 決定 #365 · エンジン act_merge_undo_keep_freeze) */
    compass_edited: 'Compass入力の後で、COMPASS の画面で直接 直されています',   /* v0.3.69 (R12Y9 · #370 · エンジン cycle_input_value_check) */
    rebook: 'IV変更 · 入力した枠が 新しいブッキングに無い' };   /* v0.3.82 (R12Y53 · D-223 (나) 受け側 · エンジン out_input_diff_rebook · why rebook) */
  var IDIFF_FIELDS = [['slot', '枠'], ['ct', 'CT番号'], ['seal', 'シール番号'], ['n_w', '正味重量'], ['t_w', '風袋重量'], ['bales', 'ベール数']];
  var FROZEN_LABEL = '入力済';   /* v0.3.60 (R11R · #334): 絞り込みの名前 = 入力済 (自動OK · 確認済 の両方) · 行は 「自動OK ✓入力済」 / 「確認済 ✓入力済」 */
  /* v0.3.60 (R11R · 決定 #334): 自動OK (エンジン = 緑) と 確認済 (人の手 = 青) を 画面全体で分ける — 規則はこの 1 か所だけ。
     固定の行 (Compass入力 済み · エンジン input_frozen) は エンジンの出力 status が 確認済 になるので、固定の前の判定で分ける:
     エンジン判定 (engine_status) が 自動OK · 人の値が 1 つも無い (✎ 修正 · 値を修正 · 確認・入力 の値 · 作業日 も含む) · AUTO_OK_EDITED / CT_CHECKDIGIT_OVERRIDE 無し = auto (エンジン)。
     それ以外の 確認済 (再確認 · 受信中 から人が確認 · 人の値あり) = human。Compass入力 は全部の行が 自動OK / 確認済 の時だけ = 固定の前に 再確認 · 受信中 だった行は 必ず人の値がある。 */
  function dispKind(r, x) {
    if (x.st === '自動OK') return 'auto';
    if (x.st !== '確認済') return '';
    if (!x.frozen) return 'human';
    var info = (r && r.info) || [];
    var flagged = info.some(function (s) { return /^AUTO_OK_EDITED\(/.test(s) || s === 'CT_CHECKDIGIT_OVERRIDE'; });
    return r && r.engine_status === '自動OK' && !Object.keys(x.human || {}).length && !flagged ? 'auto' : 'human';
  }
  C01.dispKind = dispKind;
  function idiffSlotText(iv, g) {
    if (!g) return '（なし）';
    var s = ((iv && iv.slots) || []).filter(function (x) { return x.slot_guid === g; })[0];
    if (!s) return '別の枠';
    var seq = slotSeq(iv), order = Object.keys(seq).sort(function (a, b) { return seq[a] - seq[b]; }).indexOf(g);
    return (order >= 0 ? (order + 1) + '番目の枠' : '枠') + (s.work_date ? ' · 予定 ' + md(s.work_date) : '') + (s.type ? ' · ' + s.type : '');
  }
  function idiffWhoText(d) {   /* v0.3.69 (R12Y9 · #370): COMPASS で直した人 · 時刻 (エンジン input_diff[f].by · at) */
    var x = Object.keys(d).map(function (f) { return d[f]; }).filter(function (v) { return v && v.why === 'compass_edited'; })[0];
    if (!x) return '';
    var t = x.at ? new Date(x.at) : null, ok = t && !isNaN(t.getTime());
    var ts = ok ? new Date(t.getTime() + 9 * 3600 * 1000).toISOString().slice(5, 16).replace('-', '/').replace('T', ' ') : '';
    return '（' + [x.by || '', ts].filter(Boolean).join(' ') + '）';
  }
  function idiffRebookText(d) {   /* v0.3.82 (R12Y53 · D-223 (나)): 前の IV → 新しい IV (エンジン input_diff.slot.old_iv · new_iv) */
    var x = Object.keys(d).map(function (f) { return d[f]; }).filter(function (v) { return v && v.why === 'rebook'; })[0];
    if (!x || !(x.old_iv || x.new_iv)) return '';
    return '（' + (x.old_iv || '?') + ' → ' + (x.new_iv || '?') + '）';
  }
  function idiffCompassOnly(q) {   /* v0.3.69 (R12Y9 · #370): 違いが 「COMPASS で直接 直された値」 (why compass_edited) だけのカード */
    var d = q.input_diff || {}, ks = Object.keys(d);
    return ks.length > 0 && ks.every(function (k) { return (d[k] || {}).why === 'compass_edited'; });
  }
  C01.idiffCompassOnly = idiffCompassOnly;
  function idiffHtml(q, iv, row) {
    var d = q.input_diff || {}, whys = [];
    Object.keys(d).forEach(function (f) { var w = (d[f] || {}).why; if (w && whys.indexOf(w) < 0) whys.push(w); });
    var cur = function (f) { return row ? (f === 'slot' ? row.slot_guid : row[f]) : null; };
    var show = function (f, v) { return f === 'slot' ? idiffSlotText(iv, v) : (v == null || v === '' ? '（空）' : String(v)); };
    var h = '<div class="c01-hold c01-idiff">' + (q.cut_passed ? '<div class="c01-cutpast-note"><span class="c01-cutpast">CUT 経過</span> CY CUT（' + esc(md(q.cut_passed)) + '）が過ぎた IV です。COMPASS の値が確定値と違う間、7 日までこのカードを残します。COMPASS を直すと消えます。</div>' : '') +   /* v0.3.110 (R12Y155 · D-269 · 決定 #484) */
      '<div><span class="k">理由</span> ' + esc(whys.map(function (w) { return (IDIFF_WHY[w] || w) + (w === 'compass_edited' ? idiffWhoText(d) : '') + (w === 'rebook' ? idiffRebookText(d) : ''); }).join(' · ') || '入力値と新しい値が違います') + '</div>' +
      '<table class="c01-same c01-idtab" id="q-idtab"><thead><tr><th></th><th>Compass入力値</th><th>新しい値</th></tr></thead><tbody>';
    IDIFF_FIELDS.forEach(function (fl) {
      var f = fl[0], x = d[f];
      var a = x ? x.input : cur(f), b = x ? x.new : cur(f);
      if (!x && (a == null || a === '')) return;
      h += '<tr' + (x ? ' class="d" data-idf="' + f + '"' : '') + '><th>' + esc(fl[1]) + '</th><td class="mono">' + esc(show(f, a)) + '</td><td class="mono">' + esc(show(f, b)) + '</td></tr>';
    });
    h += '</tbody></table><p class="c01-note2">' + (idiffCompassOnly(q) ?
      '原本（書類 · 写真）を見てください。COMPASS で直した値が正しければ 「COMPASSの値を正とする」（この行の値を COMPASS の値にします · 写真フォルダ名も CT に合わせます · 元に戻せます）、Compass に入れた値が正しければ 「入力値のまま」（COMPASS は直しません — 必要なら COMPASS の画面で戻してください）。' :
      '原本（書類 · 写真）を見てください。Compass に入れた値で良ければ 「入力値のまま」、新しい値が正しければ 「新しい値でCompass再入力」（Compass入力 の画面が開きます）。') + '</p>';
    if (row && iv) {
      var nd = rowDocList(row).length;
      h += '<div class="row">' + (nd ? '<button class="c01-btn-sub" id="q-iddocs" title="この行の値の出典書類を新しいタブで表示">📄 原本の書類 ' + nd + '</button>' : '<span class="t2">出典書類なし</span>') +
        ((row.photos || 0) > 0 ? ' <button class="c01-btn-sub" id="q-idphotos" title="この行の写真を新しいタブで表示">写真 ' + row.photos + '枚</button>' : '') + '</div>';
    }
    return h + '</div>';
  }
  function reviewText(q) {     /* v0.3.47 (R9Y Part 0-2): 確認 → 後で 「搬入票ではない」 (時刻) · 他社の根拠 */
    var rv = q.review || {}, t = function (s) { return String(s || '').slice(0, 16).replace('T', ' '); };
    return '確認済（' + t(rv.confirmed_at) + '）の後で、この CT の書類が 「搬入票ではない」 になりました（' + t(rv.excluded_at) + '）— 確認した値の根拠が合いません' +
      ((rv.why || []).length ? ' · ' + rv.why.map(function (k) { return OTHER_WHY[k] || k; }).join(' · ') : '');
  }
  var FOREIGN_WHY = { '荷主': '荷主がリニアではない', '船社': '船社がこのブッキングと違う', '品目': '品目が古紙ではない', 'シール形式': 'シールの形がこの船社と違う' };
  function foreignWhy(q) {
    var s = String(q.note || ''), i = s.indexOf(':');
    var ws = (i >= 0 ? s.slice(i + 1) : s).split('・').filter(Boolean);
    return 'BKG が当社のどのブッキングにもない' + (ws.length ? ' · ' + ws.map(function (w) { return FOREIGN_WHY[w] || w; }).join(' · ') : '');
  }
  var HOLD_TEXT = { PACKER_MISMATCH: '業者が合いません', PACKER_MULTI: '業者が複数', BKG_MULTI: 'BKG が複数', BKG_UNKNOWN: 'BKG が見つかりません',
    NO_BKG: 'BKG が読めません', UNREGISTERED_SENDER: '送信元が未登録' };
  /* v0.3.11 (R7J Part A): 確認・入力 = コンテナ 1 台 = 1 枚 (CT が分からない項目は 書類 1 つ = 1 枚) */
  var VALUE_KINDS = { '値の違い': 1, '手入力': 1 };
  var DOC_KINDS = { '値の違い': 1, '手入力': 1, '未分類FAX': 1, '業者・IV未定': 1, '他社搬入票候補': 1 };
  var PHOTO_SET = '写真不足';
  function photoSetAction(q, ct) {     /* R6M13: 値はそのまま (CT を確認) — エンジンが「写真不足 OK」実績を記録 (#131 ③) */
    return mkAction('confirm_value', { iv: q.iv_no, ct: ct, field: 'ct', value: ct, source: '写真', queue_id: q.queue_id });
  }
  var VALUE_FIELDS = ['seal', 'n_w', 't_w', 'bales'];

  var S = {
    src: null, info: null, jik: null, queue: null, photos: {}, staff: null, me: null,
    view: 'main', port: 'mine', ports: [], filter: 'all', showUnarrived: true,
    sel: null, picks: {}, panelInput: '', lb: null,
    actions: [], mine: [], lastPoll: null, lastLoad: null,
    qkind: 'all', qiv: null, qsel: null, qvals: {}, qchoice: {}, qfocus: null, zoom: 100, rot: 0, qmsg: {}, pdfPage: {}, showOldFax: false, qfile: {},
    timer: null, remind: null, modal: null,
    asks: [], askOpen: {}, askDraft: {}, askTimer: null,    /* v0.3.25 (R7Z Part A): AI 相談 */
    askDr: false,                                           /* v0.3.36 (R9F · #267): AIに相談 ドロアー (カードを替えても開いたまま · 中身 = 今のカード) */
    gDr: false, gTab: 'chat', gDraft: '', gReqAll: false, reqs: null   /* v0.3.39 (R9L · #273): 右上 「AI 相談」 (画面全体) · 依頼一覧 */
  };
  C01.state = S;

  /* ── ユーティリティ ── */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(v) { return v == null || v === '' ? '' : (typeof v === 'number' ? v.toLocaleString('en-US') : esc(v)); }
  function md(d) { return d ? String(d).slice(5).replace('-', '/') : ''; }
  /* v0.3.12 (R7K Part G · 決定 #153): 作業日 — 搬入票の値はそのまま (黒) · 無い時 (メール未着の枠 · 搬入票待ちの行) は 枠の COMPASS 予定日を 灰色 ·
     今日以前は 太字の赤 (旧 実況表と同じ)。予定日は表示だけ — Compass入力 · 判定 · 値の比較には使わない (#103) */
  function slotPlan(iv, guid) { var sl = (iv.slots || []).filter(function (x) { return guid && x.slot_guid === guid; })[0]; return sl && sl.work_date ? sl.work_date : null; }
  /* v0.3.22 (R7V F-2 · 決定 #188): エンジン info 「作業日要確認」 = 枠は作業日なしで決まった行 — 作業日はカードにせず 灰色 「?」 だけ */
  function rebookHead(iv) {   /* v0.3.82 (R12Y53 · D-223 (가)): IV 見出し — info INPUT_REBOOK の行がある時だけ (無い = 今までどおり) */
    var n = (iv.rows || []).filter(function (r) { return ((r.info || []).indexOf('INPUT_REBOOK') >= 0); }).length;
    return n ? '<span class="c01-rbhead" data-rebookhead title="' + esc('IV変更 · 新しい枠は Compass 未入力 → Compass入力 をもう一度してください — ' + n + ' 行（情報だけ · Compass入力 は止めません）') + '">IV変更 · Compass入力 再度必要 ' + n + '</span>' : '';
  }
  function wdDoubt(r) { return ((r && r.info) || []).filter(function (x) { return String(x).indexOf('作業日要確認') === 0; })[0] || ''; }
  /* v0.3.32 (R8W Part A · 決定 #256): エンジン work_date_src = 'slot_plan' (枠が決まった行の作業日 = 枠の予定作業日) — 値の横に小さく 「予定」 ·
     読んだ作業日 (work_date_read) が違う時はカードに小さく 「読取: MM/DD」 だけ (警告の色なし · 枚数に入らない)。人の値の作業日がある行は今まで通り */
  function wdSrc(r, human) { return !human && r && r.work_date_src === 'slot_plan' ? 'slot_plan' : ''; }
  function wdReadDiff(r, human) { return wdSrc(r, human) && r.work_date_read && r.work_date_read !== r.work_date ? r.work_date_read : ''; }
  /* v0.3.35 (R9D Part B · 決定 #262 · #153 回帰の修正): slot_plan の予定日も 搬入票がまだ無い行 (受信中 · 書類なし = wait) で 今日以前なら 太字の赤 (旧 実況表と同じ) ·
     搬入票がある行 (自動OK · 再確認 など) は 灰色 「予定」 のまま。WD_SRC_KNOWN = エンジン data_json の work_date_src の値 (エンジン側と同じ一覧を試験で比べる) */
  var WD_SRC_KNOWN = ['slot_plan'];
  C01.WD_SRC_KNOWN = WD_SRC_KNOWN;
  function wdPast(d) { var today = (S.info && S.info.today) || jstNow().slice(0, 10); return String(d).slice(0, 10) <= today; }
  function wdCell(v, plan, doubt, src, wait) {
    if (v && src === 'slot_plan') {
      var red = !!wait && wdPast(v);
      return '<td><span class="c01-wdplan' + (red ? ' past' : '') + '" title="' + esc('COMPASS 枠の予定作業日（枠を合わせるための日付 · 入力・判定には使いません）' + (red ? ' · 予定日を過ぎています（搬入票まだ）' : '')) + '">' + esc(md(v)) + '</span> <small class="c01-wdsrc" title="' + esc('COMPASS 枠の予定作業日（枠を合わせるための日付 · 入力・判定には使いません）') + '">予定</small></td>';
    }
    if (v && doubt) return '<td><span class="c01-wddoubt" title="' + esc('作業日が読み違いの可能性があります（枠は作業日なしで決まっています · 入力・判定には使いません） · ' + doubt) + '">' + esc(md(v)) + '?</span></td>';
    if (v) return '<td>' + esc(md(v)) + '</td>';
    if (!plan) return '<td></td>';
    var past = wdPast(plan);
    return '<td><span class="c01-wdplan' + (past ? ' past' : '') + '" title="' + esc('COMPASS の予定日（表示のみ · 入力・判定には使いません）' + (past ? ' · 予定日を過ぎています' : '')) + '">' + esc(md(plan)) + '</span></td>';
  }
  function $(id) { return document.getElementById(id); }
  /* v0.3.21 (R7V F-1): 상단 공통 바 (.ln-header · sticky z-index 50) 높이 → 옆 패널 top · height. 바가 없으면 0 */
  function setHdrH() {
    var h = document.querySelector('.ln-header'), b = 0;
    if (h) { var rc = h.getBoundingClientRect(); b = Math.max(0, Math.round(rc.bottom)); }
    document.documentElement.style.setProperty('--c01-hdr-h', b + 'px');
    return b;
  }
  window.addEventListener('resize', function () { if (document.querySelector('.c01-side')) setHdrH(); });
  function jstNow() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 19) + '+09:00';
  }
  function actionId() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function rowKey(iv, r) { return iv.iv_no + '|' + (r.ct || r.container_id) + '|' + (r.packer || iv.packer || ''); }
  function addDays(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  /* 写真・原本を非同期で読む読み先 (local フォルダ選択 · graph) は data-rel + resolveUrl で表示 */
  function isFolder() { return !!(S.src && typeof S.src.resolveUrl === 'function'); }
  function imgTag(rel, cls, alt) {
    if (!rel) return '';
    if (isFolder()) return '<img class="' + cls + '" data-rel="' + esc(rel) + '" alt="' + esc(alt || '') + '">';
    return '<img class="' + cls + '" src="' + esc(S.src.fileUrl(rel)) + '" alt="' + esc(alt || '') + '">';
  }
  /* v0.3.3 (R7C): 読めなかった理由 (graph) → 画面の文 (空白のままにしない) */
  function fileErrText(rel) {
    var e = S.src && typeof S.src.fileError === 'function' ? S.src.fileError(rel) : '';
    if (e === 'notfound') return 'SharePoint にまだありません';
    if (e === 'forbidden') return '見る権限がありません (403)';
    if (e === 'network') return '通信できませんでした';
    return '読めませんでした' + (e ? ' (' + e.replace('http', '') + ')' : '');
  }
  /* v0.3.15 (R7N Part F): 描き直し = 変わった所だけ差し替え (スクロール位置 · 開いたカード · 描いた PDF · 読んだ画像はそのまま)。
     要素ごとに 元の HTML (_h) と 開始タグ (_a) を覚え、新しい HTML と同じなら残す · 開始タグが同じなら中だけ比べる (depth 段まで) · 違えば差し替え */
  function markH(el, depth) {
    el._h = el.outerHTML;
    el._a = el.cloneNode(false).outerHTML;
    if (depth > 0) for (var c = el.firstElementChild; c; c = c.nextElementSibling) markH(c, depth - 1);
  }
  function patchKids(oldP, newP, depth) {
    var ok = [].slice.call(oldP.childNodes), nk = [].slice.call(newP.childNodes);
    var same = ok.length === nk.length && ok.every(function (o, i) {
      var n = nk[i];
      return o.nodeType === n.nodeType && (o.nodeType !== 1 || (o.tagName === n.tagName && o._h !== undefined));
    });
    if (!same) {
      nk.forEach(function (n) { if (n.nodeType === 1) markH(n, Math.max(0, depth - 1)); });
      while (oldP.firstChild) oldP.removeChild(oldP.firstChild);
      nk.forEach(function (n) { oldP.appendChild(n); });
      return;
    }
    nk.forEach(function (n, i) {
      var o = ok[i];
      if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
      var nh = n.outerHTML;
      if (o._h === nh) return;
      if (depth > 1 && o._a === n.cloneNode(false).outerHTML) { patchKids(o, n, depth - 1); o._h = nh; return; }
      markH(n, Math.max(0, depth - 1));
      oldP.replaceChild(n, o);
    });
  }
  function setHtml(root, html, depth) {
    var t = document.createElement('template');
    t.innerHTML = html;
    patchKids(root, t.content, depth || 5);
  }
  function hydrate(root) {
    (root || document).querySelectorAll('[data-pdf]').forEach(function (el) { if (el._hyd) return; el._hyd = 1; drawPdf(el); });
    (root || document).querySelectorAll('.c01-doc.img').forEach(function (box) {        /* v0.3.18: 読み済みの画像 (キャッシュ) は今 合わせる */
      var im = box.querySelector('img.c01-docimg');
      if (im && im.complete && im.naturalWidth) docFit(box);
    });
    if (!isFolder()) return;
    (root || document).querySelectorAll('[data-rel]').forEach(function (el) {
      if (el._hyd) return;
      el._hyd = 1;
      var rel = el.getAttribute('data-rel');
      S.src.resolveUrl(rel).then(function (u) {
        if (u) { el.src = u; return; }
        el.setAttribute('data-missing', '1');                       /* 画像の代わりに理由を出す */
        var sp = document.createElement('span');
        sp.className = 'c01-filemiss';
        sp.textContent = fileErrText(rel);
        if (el.parentNode) el.parentNode.insertBefore(sp, el);
        el.style.display = 'none';
      });
    });
  }

  /* ── v0.3.2 (R7B): PDF は pdf.js で画面の中に描く (ブラウザの PDF ビューアーが無効でも見える) ──
     読み先 = graph / フォルダ選択 は blob URL · ローカルサーバーは URL。pdf.js が読めない時は従来の iframe に戻る。 */
  var PDF = { lib: null, docs: {} };
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (PDF.lib) return PDF.lib;
    PDF.lib = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = C01.PDF.lib;
      sc.onload = function () {
        if (!window.pdfjsLib) return rej(new Error('pdf.js なし'));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = C01.PDF.worker;
        res(window.pdfjsLib);
      };
      sc.onerror = function () { rej(new Error('pdf.js を読めませんでした')); };
      document.head.appendChild(sc);
    });
    PDF.lib.catch(function () { PDF.lib = null; });
    return PDF.lib;
  }
  function pdfUrl(rel) { return isFolder() ? S.src.resolveUrl(rel) : Promise.resolve(S.src.fileUrl(rel)); }
  /* v0.3.3 (R7C): 「別タブで開く」 — クリックの中で先に空のタブを開く (ポップアップブロック対策 · 旧版は読み込み後に window.open で止められていた)
     graph = SharePoint の表示画面 (webUrl) · ローカル = ファイル URL。開けない時はタブを閉じて理由を出す */
  function openTab(rel) {
    if (!rel) return;
    var w = window.open('about:blank', '_blank');
    if (!w) { toast('ブラウザがポップアップを止めました — このサイトのポップアップを許可してください', 'warn'); return; }
    try { w.opener = null; w.document.title = '開いています…'; w.document.body.textContent = '開いています…'; } catch (e) { /* 別オリジンなら何もしない */ }
    var p = (S.src && typeof S.src.webUrl === 'function') ? S.src.webUrl(rel) : pdfUrl(rel);
    p.then(function (u) {
      if (u) { w.location.href = u; return; }
      try { w.close(); } catch (e) { /* なし */ }
      toast('開けませんでした: ' + fileErrText(rel), 'error');
    });
  }
  function pdfDoc(rel) {
    if (PDF.docs[rel]) return PDF.docs[rel];
    var p = Promise.all([loadPdfJs(), pdfUrl(rel)]).then(function (x) {
      if (!x[1]) throw new Error('原本を読めませんでした');
      return x[0].getDocument({ url: x[1] }).promise;
    });
    PDF.docs[rel] = p;
    p.catch(function () { delete PDF.docs[rel]; });
    return p;
  }
  /* v0.3.15 (R7N Part G-3): エンジンが判読の時に見つけた ページの向き (時計回り 0 · 90 · 180 · 270) — 最初から正しい向きで表示
     形 (どちらでも): files[] / docs[] の rotation = 数 (その項目の page のページ · page が無い = 全ページ · 画像) または { "ページ番号": 角度 } */
  /* v0.3.24 (R7X Part G-3 · 형님 18:0x): 人が ⟳ で回した角度を覚える (ファイル sha16 + ページ · このブラウザ) — エンジンの向きに足す · 確認・入力 · 📄 タブ */
  var ROTMEM_KEY = 'c01_rotmem';
  function rotMemAll() { try { return JSON.parse(localStorage.getItem(ROTMEM_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function rotMemKey(sha, page) { return sha ? String(sha) + '#' + (page || 1) : null; }
  function rotMemGet(k) { var m = rotMemAll(); return k && m[k] ? (+m[k] || 0) % 360 : 0; }
  function rotMemSet(k, v) {
    if (!k) return;
    var m = rotMemAll();
    if (v % 360) m[k] = v % 360; else delete m[k];
    var ks = Object.keys(m);
    if (ks.length > 500) ks.slice(0, ks.length - 500).forEach(function (x) { delete m[x]; });
    try { localStorage.setItem(ROTMEM_KEY, JSON.stringify(m)); } catch (e) { /* 保存できない時は覚えない */ }
  }
  function normRot(v) { v = Math.round(+v || 0); v = ((v % 360) + 360) % 360; return v % 90 === 0 ? v : 0; }
  /* v0.3.29 (R8G Part A ④ · 決定 #234 · エンジン out_hold_fax_read): 業者・IV未定 = エンジンが FAX の各ページで読んだ値 (向き · BKG · CT · シール · 重量 · ベール数 · 発行 · FAX 送信元) — 表示だけ */
  var DOC_JA = { hannyuhyo: '搬入票', keiryo: '計量票', eir: 'EIR', vanning_list: 'バンニング表', inspection: '検査', fax_cover: 'FAX 送付状', other: 'その他' };
  function holdReadTable(q) {
    var pg = (q.fax_read && q.fax_read.pages) || [];
    if (!pg.length) return '';
    var v = function (x) { return x == null || x === '' ? '—' : String(x); };
    var tr = function (k, x, mono) { return '<tr><th>' + k + '</th><td' + (mono ? ' class="mono"' : '') + '>' + esc(v(x)) + '</td></tr>'; };
    return '<div class="c01-holdread"><div><span class="k">エンジンが読んだ値</span> <span class="t2">（判定には使っていません）</span></div>' + pg.map(function (p) {
      var rows = (p.rows && p.rows.length) ? p.rows : [{}];
      return '<table class="c01-same"><thead><tr><th colspan="2">p.' + esc(v(p.page)) + ' · ' + esc(DOC_JA[p.doc_type] || v(p.doc_type)) + (p.rotation ? ' · 向き ' + esc(p.rotation) + '°' : '') + '</th></tr></thead><tbody>' +
        tr('発行', p.issuer) + tr('FAX 送信元', p.fax_from) + tr('BKG', (p.bkg || []).join(' / '), true) +
        rows.map(function (r, k) {
          return (rows.length > 1 ? '<tr><th colspan="2">' + (k + 1) + '行目</th></tr>' : '') + tr('CT番号', r.ct, true) + tr('シール番号', r.seal, true) + tr('正味重量', r.n_w, true) +
            tr('風袋重量', r.t_w, true) + tr('ベール数', r.bales, true);
        }).join('') + '</tbody></table>';
    }).join('') + '</div>';
  }
  function rotMap(f) {
    var r = f && f.rotation, m = {};
    if (r == null) return m;
    if (typeof r === 'object') { Object.keys(r).forEach(function (k) { var v = normRot(r[k]); if (v) m[String(k)] = v; }); return m; }
    var v = normRot(r);
    if (v) m[f.page ? String(f.page) : '*'] = v;
    return m;
  }
  function rotOf(m, page) { return m[String(page || 1)] !== undefined ? m[String(page || 1)] : (m['*'] || 0); }
  /* v0.3.18 (R7S #1 · #2): 見ているページの記憶 = 項目 + ファイル + 項目のページ ごと (前は ファイルごと → 1 つの PDF に何台もある搬入票で
     別のコンテナの項目を開いても 前に見たページ (1 ページ目) のまま)。項目のページ (files[].page) で開き、ほかのページも ‹ › で見られる */
  function pdfKey(q, f) { return (q && q.queue_id ? q.queue_id : '') + '|' + (f && f.path || '') + '#' + (f && f.page || ''); }
  /* v0.3.18 (R7S #3): 画像の回転 (左上を軸に回して 箱の左上へ戻す) — 0 · 90 · 180 · 270 */
  var DOC_TF = { 0: 'none', 90: 'rotate(90deg) translateY(-100%)', 180: 'rotate(180deg) translate(-100%, -100%)', 270: 'rotate(270deg) translateX(-100%)' };
  function docFit(box) {
    if (!box || !box.classList || !box.classList.contains('img')) return;
    var inner = box.querySelector('.c01-docrot'), img = box.querySelector('img.c01-docimg');
    if (!inner || !img) return;
    var r = +box.getAttribute('data-rot') || 0, w = +box.getAttribute('data-w') || inner.offsetWidth;
    var h = img.style.display === 'none' ? 0 : inner.offsetHeight;      /* 回す前の高さ (transform は offset に入らない) */
    if (!h) return;
    if (r % 180) { box.style.width = h + 'px'; box.style.height = w + 'px'; } else { box.style.width = w + 'px'; box.style.height = h + 'px'; }
    box.setAttribute('data-fit', r + ':' + w + 'x' + h);
  }
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.classList.contains('c01-docimg')) docFit(t.closest('.c01-doc'));
  }, true);
  function pdfTag(rel, page, thumb, rots, pkey, bw) {
    var rj = rots && Object.keys(rots).length ? JSON.stringify(rots) : '';
    return '<div class="c01-pdf' + (thumb ? ' thumb' : '') + '" data-pdf="' + esc(rel) + '" data-page="' + (+page || 1) + '"' + (thumb ? ' data-thumb="1"' : '') +
      (pkey ? ' data-pkey="' + esc(pkey) + '"' : '') + (bw && bw !== 640 ? ' data-bw="' + (+bw) + '"' : '') +
      (rj ? ' data-rots="' + esc(rj) + '"' : '') + (thumb ? '' : ' data-view="' + S.zoom + ':' + S.rot + '"') +
      '><canvas></canvas><span class="c01-pdfmsg">' + (thumb ? '' : '読み込み中…') + '</span></div>';
  }
  function drawPdf(el) {
    var rel = el.getAttribute('data-pdf'), thumb = el.getAttribute('data-thumb') === '1';
    var evw = el.getAttribute('data-ev') === '1';                  /* v0.3.57 (R11F): 根拠の窓 = 回転 · 倍率なし (エンジンの枠と同じ向き) · 頁の表示を変えない */
    var want = +el.getAttribute('data-page') || 1;
    var rots = {};
    try { rots = JSON.parse(el.getAttribute('data-rots') || '{}') || {}; } catch (e) { rots = {}; }
    pdfDoc(rel).then(function (doc) {
      var n = doc.numPages, pg = Math.min(Math.max(1, want), n);
      el.setAttribute('data-pages', n);
      if (!thumb && !evw) { S.pdfPage[el.getAttribute('data-pkey') || rel] = pg; var lab = $('pdf-pg'); if (lab) lab.textContent = 'p.' + pg + ' / ' + n; }
      return doc.getPage(pg).then(function (page) {
        var base = rotOf(rots, pg);
        var rot = (thumb || evw ? 0 : S.rot) + base;
        el.setAttribute('data-base-rot', base);
        var r = (page.rotate + rot) % 360;
        var v1 = page.getViewport({ scale: 1, rotation: r });
        var cssW = thumb ? 150 : Math.round((+el.getAttribute('data-bw') || 640) * (evw ? 100 : S.zoom) / 100);
        var dpr = window.devicePixelRatio || 1;
        var vp = page.getViewport({ scale: cssW / v1.width * dpr, rotation: r });
        var cv = el.querySelector('canvas');
        cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
        cv.style.width = cssW + 'px'; cv.style.height = Math.round(vp.height / dpr) + 'px';
        return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () {
          el.setAttribute('data-drawn', pg + ':' + rot);
          var m = el.querySelector('.c01-pdfmsg'); if (m) m.remove();
        });
      });
    }).catch(function () {
      /* pdf.js が使えない → 従来の iframe (ブラウザの PDF ビューアー)。v0.3.3: ファイル自体が読めない時は iframe にせず理由を出す */
      pdfUrl(rel).then(function (u) {
        if (!u) {
          el.setAttribute('data-missing', '1');
          el.innerHTML = thumb ? '<span class="c01-pdfmsg">PDF ' + esc(fileErrText(rel)) + '</span>' : '<p class="c01-filemiss big">原本: ' + esc(fileErrText(rel)) + '</p>';
          return;
        }
        if (thumb) { el.innerHTML = '<span class="c01-pdfmsg">PDF</span>'; return; }
        el.setAttribute('data-fallback', '1');
        el.innerHTML = '<iframe class="c01-docpdf" src="' + esc(u) + (want > 1 ? '#page=' + want : '') + '" title="原本"></iframe>';
      });
    });
  }
  function toast(msg, type) {
    if (window.LEENAI && LEENAI.toast) LEENAI.toast(msg, type || 'info');
    else console.log(msg);
  }

  /* ── 担当港 (決定 #95: pol_staff の 担当・補助、マスターにない港 = '*' 行) ── */
  function staffList() {
    var m = S.staff || {};
    return m.staff || [];
  }
  /* v0.3.18 (R7S #16): pol_staff の 担当・補助 の値 = 職員コード · メール · 名前 (name_ja) のどれでも · 1 つの欄に複数 (; , 、 / 改行 空白) でも合う。
     比べる形 = NFKC (全角 → 半角) · 空白 (全角空白も) を除く · 大文字小文字を区別しない */
  function normWho(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFKC');
    return s.replace(/[\s\u3000]+/g, '').toLowerCase();
  }
  function whoTokens(v) {
    var out = {};
    var add = function (x) { var n = normWho(x); if (n) out[n] = 1; };
    [].concat(v == null ? [] : v).forEach(function (cell) {
      if (cell == null || typeof cell === 'object') return;
      var s = String(cell);
      if (s.normalize) s = s.normalize('NFKC');
      add(s);                                                          /* 欄全体 (名前の中の空白は除いて比べる) */
      s.split(/[;,、，；\/／\r\n]+/).forEach(function (part) {
        add(part);
        var w = part.split(/[\s\u3000]+/).filter(Boolean);
        w.forEach(add);                                                /* 空白区切りの複数 */
        for (var i = 0; i + 1 < w.length; i++) add(w[i] + w[i + 1]);   /* 姓 名 の間に空白がある名前 */
      });
    });
    return out;
  }
  function isAdmin() {
    if (!S.me) return false;
    if (S.me.admin) return true;
    var me = S.me;
    return staffList().some(function (s) { return s.admin && ((me.code && s.code === me.code) || (me.email && String(s.email || '').toLowerCase() === String(me.email).toLowerCase())); });
  }
  function myIds() {
    var ids = {};
    var add = function (x) { var n = normWho(x); if (n && n !== normWho('職員マスター未登録')) ids[n] = 1; };
    var me = S.me || {};
    add(me.code); add(me.email); if (!me.unregistered) add(me.name);
    var em = String(me.email || '').toLowerCase();
    staffList().forEach(function (s) {
      if ((me.code && s.code === me.code) || (em && String(s.email || '').toLowerCase() === em)) { add(s.code); add(s.email); add(s.name); add(s.name_ja); add(s.name_en); }
    });
    ((window.LEENAI && LEENAI.STAFF) || []).forEach(function (s) {               /* 共通ファイルの職員一覧の名前でも */
      if (s && ((me.code && s.staffCode === me.code) || (em && String(s.email || '').toLowerCase() === em))) { add(s.name); add(s.staffCode); add(s.email); }
    });
    return ids;
  }
  function myPorts() {
    if (!S.me) return null;
    /* v0.3.20 (R7U Part F-1 · 決定 #201): 管理者 (職員マスター portal_admin) = 「自分の担当」 の代わりに全港 · 職員は今までどおり */
    if (isAdmin()) return { ports: [], star: false, known: [], why: '', all: true, admin: true };
    if (!S.staff || S.staff.polError) return { ports: [], star: false, known: [], why: 'read', all: true };   /* 読めない = これまでどおり全港 */
    var items = S.staff.items || [];
    var mine = [], star = false, ids = myIds();
    items.forEach(function (it) {
      /* v0.3.16 (R7O Part D): 共通マスター pol_staff の列 = staff (担当) · assist (補助) — 前は main/sub だけ見ていて 「自分の担当（なし）」 */
      var who = whoTokens([].concat(it.staff || it.main || it['担当'] || [], it.assist || it.sub || it['補助'] || []));
      var hit = Object.keys(who).some(function (x) { return ids[x]; });
      if (!hit) return;
      if (it.pol === '*') star = true; else if (mine.indexOf(it.pol) < 0) mine.push(it.pol);
    });
    return { ports: mine, star: star, known: items.map(function (it) { return it.pol; }).filter(function (p) { return p !== '*'; }),
      why: mine.length || star ? '' : (items.length ? 'nohit' : 'empty') };
  }
  /* v0.3.7 (R7D Part U-2): 担当港 = 複数選択 (港ボタンをトグル) · 「全港」 = 全部 · 「自分の担当」 = マスター 担当・補助 ·
     選んだ組み合わせはブラウザに記憶 (localStorage c01_ports · 使えない環境では記憶しないだけ) */
  var PORT_KEY = 'c01_ports';
  function savePorts() {
    try { localStorage.setItem(PORT_KEY, JSON.stringify({ port: S.port, ports: S.ports || [] })); } catch (e) { /* なし */ }
  }
  function loadPorts() {
    var j = null;
    try { j = JSON.parse(localStorage.getItem(PORT_KEY) || 'null'); } catch (e) { j = null; }
    if (!j || ['mine', 'all', 'set'].indexOf(j.port) < 0) return false;
    if (j.port === 'mine' && !S.me) return false;
    S.port = j.port;
    S.ports = Array.isArray(j.ports) ? j.ports.filter(function (x) { return typeof x === 'string'; }) : [];
    if (S.port === 'set' && !S.ports.length) S.port = 'all';
    return true;
  }
  function pickPort(p) {
    if (p === 'all' || p === 'mine') { S.port = p; S.ports = []; }
    else {
      var cur = S.port === 'set' ? (S.ports || []).slice() : [];
      var i = cur.indexOf(p);
      if (i >= 0) cur.splice(i, 1); else cur.push(p);
      S.ports = cur;
      S.port = cur.length ? 'set' : 'all';
    }
    savePorts();
  }
  function portOn(p) { return p === 'all' || p === 'mine' ? S.port === p : (S.port === 'set' && (S.ports || []).indexOf(p) >= 0); }
  function portOk(pol) {
    if (S.port === 'all') return true;
    if (S.port === 'set') return (S.ports || []).indexOf(pol) >= 0;
    if (S.port === 'mine') {
      var mp = myPorts();
      if (!mp || mp.all) return true;
      if (mp.ports.indexOf(pol) >= 0) return true;
      return mp.star && mp.known.indexOf(pol) < 0;
    }
    return pol === S.port;
  }

  /* ── _actions 重ね表示 (他の人 = 30 秒ごと · 自分 = すぐ) ── */
  function allActions() {
    var seen = {}, out = [];
    S.actions.concat(S.mine).forEach(function (x) {
      var a = x.action || x;
      if (!a || !a.action_id || seen[a.action_id]) return;
      seen[a.action_id] = 1;
      out.push(a);
    });
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    return out;
  }
  function overlay() {
    var byQueue = {}, byCell = {}, rejected = {}, bySlot = {}, excl = {}, other = {}, take = {};
    var qById = {};
    ((S.queue && S.queue.items) || []).forEach(function (q) { qById[q.queue_id] = q; });
    /* v0.3.11 (R7J Part B): 「元に戻す」 (undo) された 「搬入票ではない」 は無かったことに */
    var undone = {};
    allActions().forEach(function (a) { if (a.action === 'undo' && a.value && a.value.action_id) undone[a.value.action_id] = a; });
    allActions().forEach(function (a) {
      if (a.action === 'undo' || undone[a.action_id]) return;
      if (a.action === 'not_hannyuhyo' && a.value && a.value.sha16) a.value.sha16.forEach(function (h) { excl[h] = { queue_id: a.queue_id, action_id: a.action_id }; });
      if (a.action === 'other_ct' && a.value && a.value.container_id) other[a.value.container_id] = a;    /* v0.3.27 (R8C Part F): 他社のコンテナ */
      var q = a.queue_id ? qById[a.queue_id] : null;
      if (a.action === 'input_diff_take' && q && q.container_id && q.input_diff) take[q.container_id] = { a: a, d: q.input_diff };   /* v0.3.52 (R10W · #307) */
      if (a.queue_id) {
        if (!byQueue[a.queue_id]) byQueue[a.queue_id] = { win: a, later: [] };
        else if (a.action === 'link_iv' && q && q.kind === '未分類FAX' && (byQueue[a.queue_id].win.action === 'confirm_value' || byQueue[a.queue_id].win.action === 'manual_input')) {
          byQueue[a.queue_id].later.push(byQueue[a.queue_id].win); byQueue[a.queue_id].win = a;     /* v0.3.46 (R9X 00-2): 「連結して確認」 = 完了は 連結 (同じ秒) */
        } else byQueue[a.queue_id].later.push(a);
      }
      if (a.action === 'slot_change' && a.value && a.value.slot_guid) {
        bySlot[a.iv + '|' + a.ct] = a;                 /* #109 ②: 同じ CT の後の変更が上書き */
        if (a.value.swap_ct) bySlot[a.iv + '|' + a.value.swap_ct] = { action_id: a.action_id, action: a.action, iv: a.iv, ct: a.value.swap_ct, by: a.by, at: a.at,
          value: { slot_guid: a.value.slot_before, slot_before: a.value.slot_guid, swap_ct: a.ct } };   /* 入れ替え相手 = 前の枠へ (1 件の記録で 2 台) */
      }
      if (a.action === 'confirm_value' || a.action === 'manual_input') {
        var cid = q && q.container_id ? q.container_id : null;
        var key = (cid || (a.iv + '|' + a.ct)) + '|' + a.field;
        if (!byCell[key] || a.mode === 'edit') byCell[key] = a;           /* v0.3.23 (R7W Part A): 修正 (mode edit) = 後の値が勝つ */
        else if (a.queue_id && byQueue[a.queue_id] && byQueue[a.queue_id].win !== a) rejected[a.action_id] = 1;
      }
    });
    return { byQueue: byQueue, byCell: byCell, bySlot: bySlot, excl: excl, undone: undone, other: other, take: take };
  }
  function sameDone(pid, ov) { var w = ov && ov.byQueue ? ov.byQueue[pid] : null; return !!(w && !(ov.undone && ov.undone[w.win.action_id])); }
  function queueState(q, ov) {
    /* → {done, by, mineLost, engine, act, aid} (act · aid = 完了にした処理 — 「元に戻す」 に使う) */
    if (q.resolved && !(ov.undone && ov.undone[q.resolved.action_id])) return { done: true, by: q.resolved.by, engine: true, act: q.resolved.action, aid: q.resolved.action_id,
      mineLost: q.superseded && S.me && q.superseded.some(function (x) { return x.by === S.me.email; }) && q.resolved.by !== S.me.email };
    var w = ov.byQueue[q.queue_id];
    if (!w) return { done: false };
    var lost = S.me && w.win.by !== S.me.email && w.later.some(function (a) { return a.by === S.me.email; });
    return { done: true, by: w.win.by, engine: false, mineLost: lost, act: w.win.action, aid: w.win.action_id };
  }
  /* v0.3.11 (R7J Part B): 「搬入票ではない」 を押したファイルだけの別の項目は出さない (押した項目は 完了 に残る) */
  /* v0.3.27 (R8C Part F): 「他社のコンテナ」 にした行の 他の カード は出さない (押したカードは 完了 に残る · 元に戻す) */
  function otherHidden(q, ov) {
    var a = q.container_id && ov.other ? ov.other[q.container_id] : null;
    return !!(a && a.queue_id !== q.queue_id);
  }
  function pnFiles(qs, ov) {     /* v0.3.27: 横の窓の 「搬入票ではない」 = この行のまだ開いている確認カードのうち 書類ファイル (sha) のあるもの */
    return (qs || []).filter(function (q) { return !queueState(q, ov).done && (q.files || []).some(function (x) { return x.sha16; }); });
  }
  function otherCtOn() { return !!(C01.RULES || {}).otherCt; }
  /* v0.3.27 (R8C Part G): 「候補書類あり (n)」 = まだ処理していない 業者・IV 未定 だけ数える (処理済み = 0 ならボタンを出さない) */
  function holdOpenN(ivNo, ov) {
    return ((S.queue && S.queue.items) || []).filter(function (q) {
      return q.kind === HOLD && (q.candidates || []).indexOf(ivNo) >= 0 && !queueState(q, ov).done && !exclHidden(q, ov);
    }).length;
  }
  function exclHidden(q, ov) {
    var fs = (q.files || []).filter(function (f) { return f && f.sha16; });
    if (!fs.length || !ov.excl) return false;
    return fs.every(function (f) { return ov.excl[f.sha16] && ov.excl[f.sha16].queue_id !== q.queue_id; });
  }
  /* v0.3.98 (R12Y98 · エンジン v0.5.218 input_diff_recreate_group): COMPASS で枠が作り直された IV の 「入力後の差異」 = 1 枚 (queue recreate_group.key) ·
     まとめて押して 保存できなかった行 (S.rcSplit) は 1 本ずつのカードに戻す · エンジンの設定が off なら recreate_group が無い = 今と同じ */
  function rcKey(q) { return q.kind === IDIFF && q.recreate_group && q.recreate_group.key && !(S.rcSplit || {})[q.queue_id] ? q.recreate_group.key : null; }
  function cardKey(q) {
    if (rcKey(q)) return 'r:' + rcKey(q);
    if (q.kind === FOREIGN) return 'q:' + q.queue_id;
    if (q.container_id) return 'c:' + q.container_id;
    if (q.kind === '未分類FAX' || q.kind === HOLD) return 'q:' + q.queue_id;
    var f0 = (q.files || [])[0];
    return 'f:' + ((f0 && f0.sha16) || q.queue_id);
  }
  function buildCards(items, ov) {
    var by = {}, out = [];
    items.forEach(function (q) {
      var k = cardKey(q);
      if (!by[k]) { by[k] = { key: k, items: [] }; out.push(by[k]); }
      by[k].items.push(q);
    });
    out.forEach(function (cd) {
      cd.kinds = [];
      cd.items.forEach(function (q) { if (cd.kinds.indexOf(q.kind) < 0) cd.kinds.push(q.kind); });
      cd.open = cd.items.filter(function (q) { return !queueState(q, ov).done; });
      cd.done = cd.open.length === 0;
    });
    return out;
  }
  function cardOf(cards, qid) { return (cards || []).filter(function (cd) { return cd.items.some(function (q) { return q.queue_id === qid; }); })[0] || null; }
  function cardIv(cd) {
    var s = {};
    cd.items.forEach(function (q) { if (q.iv_no) s[q.iv_no] = 1; (q.kind === HOLD ? q.candidates || [] : []).forEach(function (x) { s[x] = 1; }); });
    return Object.keys(s);
  }
  /* 確認・入力 の項目 (港 · 古い FAX · 搬入票ではない を除く) と カード */
  /* v0.3.12 (R7K Part C · 決定 #150): 実況表の same_cand (FAX の行 ↔ 写真の行) = 確認・入力 の 1 枚 (queue_id = pair_id) · 自動では合わせない */
  function sameItems() {
    var out = [];
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) {
      iv.rows.forEach(function (r) {
        var sc = r.same_cand;
        if (!sc || sc.role !== 'fax') return;
        var p = iv.rows.filter(function (y) { return y.container_id === sc.partner; })[0];
        if (!p) return;
        out.push({ queue_id: sc.pair_id, kind: SAME, iv_no: iv.iv_no, ct: p.ct, field: null, container_id: null, files: [], cy_cut: iv.cy_cut,
          same: { fax: r, photo: p, ct_diff: sc.ct_diff, seal_diff: sc.seal_diff } });
      });
    });
    return out;
  }
  /* v0.3.31 (R8V Part B · 決定 #254): 実況表 「受信中・候補あり」 を押した時だけ その候補ファイルのカード (業者・IV未定 と同じ操作 · IVに連結 / 搬入票ではない)
     — 押す前は 確認・入力 の枚数に入らない · エンジン cand.files (SharePoint にあるファイルだけ) · cand.qid */
  function candItems() {
    var out = [];
    if (!S.candOpen) return out;
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) {
      (iv.rows || []).forEach(function (r) {
        var cd = r.cand;
        if (!cd || cd.qid !== S.candOpen || !(cd.files || []).length) return;
        out.push({ queue_id: cd.qid, kind: HOLD, cand: true, iv_no: iv.iv_no, ct: r.ct || null, field: null, container_id: null, values: {},
          candidates: [iv.iv_no], files: cd.files, note: (cd.where || []).join(','), hold_code: '', cy_cut: iv.cy_cut, cy_open: iv.cy_open,
          issuer: null, received_at: (cd.recv || [])[0] || null, resolved: null, superseded: [], packer_guess: r.packer || null, cand_need: cd.need || null });
      });
    });
    return out;
  }
  /* v0.3.15 (R7N Part G): IV · 行 を引く (データが変わった時だけ作り直す) */
  function ivIndex() {
    if (S._ivIdxFor !== S.jik) {
      var m = {}, rm = {};
      ((S.jik && S.jik.ivs) || []).forEach(function (iv) { m[iv.iv_no] = iv; (iv.rows || []).forEach(function (r) { if (r.container_id) rm[r.container_id] = { iv: iv, r: r }; }); });
      S._ivIdx = m; S._rowIdx = rm; S._ivIdxFor = S.jik;
    }
    return S._ivIdx;
  }
  function rowByCid(cid) { ivIndex(); return cid ? S._rowIdx[cid] || null : null; }
  function qItems() { return (S.queue && S.queue.items) || []; }
  /* G-2: この行と結び付いた書類 = 項目のファイル + 同じコンテナの別の項目のファイル (IV の書類全部は出さない — G-2-0) */
  function linkedFiles(q) {
    var out = [], seen = {};
    var add = function (f, sib) {
      if (!f || !f.path) return;
      var k = f.path + '#' + (f.page || '');
      if (seen[k]) return;
      seen[k] = 1;
      out.push(sib ? Object.assign({}, f, { sib: true }) : f);
    };
    (q.files || []).forEach(function (f) { add(f, false); });
    if (q.container_id) qItems().forEach(function (y) { if (y !== q && y.container_id === q.container_id && DOC_KINDS[y.kind]) (y.files || []).forEach(function (f) { add(f, true); }); });
    return out;
  }
  /* G-1: 搬入票がまだ届いていない行 (受信中 · has_docs なし · 書類なし) の 手入力 は カードにしない — 実況表 「搬入票待ち」 · 催促の対象だけ。
     同一候補がある行は 「同一コンテナ候補」 のカードで案内 (sameItems) */
  function noDocWait(q) {
    if (q.kind !== '手入力') return false;
    if (linkedFiles(q).length) return false;
    var x = rowByCid(q.container_id);
    if (!x) return true;                                   /* 行も書類も無い 手入力 = 原本を見られない */
    return x.r.status === '受信中' && (x.r.has_docs === false || x.r.has_docs === 0);
  }
  function queueCards(ov) {
    var all = qItems().concat(sameItems()).concat(candItems()).filter(function (q) { return queuePortOk(q) && !faxHidden(q) && !exclHidden(q, ov) && !otherHidden(q, ov) && !noDocWait(q); });
    return { all: all, cards: buildCards(all, ov) };
  }

  /* ── 実況表のデータ組み立て ── */
  function statusOf(r, iv, ov) {
    var st = r.status;
    var human = Object.assign({}, r.human || {});
    var edited = false;
    VALUE_FIELDS.concat(['ct', 'work_date']).forEach(function (f) {
      if (human[f] && ov.undone && ov.undone[human[f].action_id]) delete human[f];     /* v0.3.23 (R7W): 元に戻した値 (エンジン反映前) */
      var a = ov.byCell[r.container_id + '|' + f] || ov.byCell[iv.iv_no + '|' + r.ct + '|' + f];
      var newer = a && human[f] && a.mode === 'edit' && a.action_id !== human[f].action_id && String(a.at || '') > String(human[f].at || '');
      if (a && (!human[f] || newer)) human[f] = { value: a.value, source: a.source, by: a.by, at: a.at, action_id: a.action_id, overlay: true, override: a.override || null, mode: a.mode || null };
      if (human[f] && human[f].overlay && human[f].source === '手入力' && String(human[f].value) !== String(r[f] == null ? '' : r[f])) edited = true;
    });
    if (st === '自動OK' && (edited || (r.info || []).some(function (s) { return /^AUTO_OK_EDITED\(/.test(s); }))) st = '確認済';   /* v0.3.23 (R7W Part A): 自動OK を人が修正 = 確認済（手入力） */
    if (st === '再確認') {
      var open = ((S.queue && S.queue.items) || []).filter(function (q) { return q.container_id === r.container_id && !queueState(q, ov).done; });
      var had = ((S.queue && S.queue.items) || []).some(function (q) { return q.container_id === r.container_id; });
      /* v0.3.69 (R12Y9 · #370 · エンジン out_confirm_all_fields): 行の need_fields (再確認の理由の項目) が全部 人の値になってから 確認済 (1 項目だけの確認で Compass入力 にならない) */
      var needLeft = (r.need_fields || []).filter(function (f) { return !human[f]; });
      /* v0.3.93 (R12Y81U1): カードの無い行でも need_fields が全部 人の値 = 確認済 (エンジン: 人の値 + 開いたカード 0 = 確認済 と同じ) */
      if ((had || (r.need_fields || []).length) && !open.length && Object.keys(human).length && !needLeft.length) st = '確認済';
    }
    /* v0.3.102 (R12Y130U2 · #465): 写真後送 — エンジン反映 (rows[].photo_later) = 確認済 · 自分 · 他の人の確認 (反映待ち) も 確認済 · 元に戻した = エンジンの判定へ */
    var plS = C01.photoLater ? C01.photoLater.rowState(r, iv) : null;
    if (plS === 'undone' && st === '確認済') st = r.engine_status || st;
    else if (plS === 'pending' && (st === '受信中' || st === '再確認')) st = '確認済';
    return { st: st, human: human, pl: (plS === 'engine' || plS === 'pending') && st === '確認済' };
  }
  C01.statusOf = statusOf;   /* v0.3.69 (R12Y9): 試験用 (行の表示状態 · overlay と一緒に) */
  C01.overlay = function () { return overlay(); };
  /* v0.3.9: 枠 GUID → 並び順 (COMPASS seq が全部あれば seq · 無ければ slots の並び) */
  function slotSeq(iv) {
    var m = {}, sl = iv.slots || [];
    var allSeq = sl.length > 0 && sl.every(function (s) { return typeof s.seq === 'number'; });
    sl.forEach(function (s, i) { if (s.slot_guid) m[s.slot_guid] = allSeq ? s.seq : i; });
    (iv.mail_missing || []).forEach(function (mm, i) { if (mm.slot_guid && m[mm.slot_guid] === undefined) m[mm.slot_guid] = typeof mm.seq === 'number' ? mm.seq : 1e6 + i; });
    return m;
  }
  /* v0.3.108 (R12Y141 Part 1-2 · 형님 12/10): 枠の並び = 実況表の その IV の行の順 (slotSeq と同じ · 同じ順位は slots の並び) — スロット変更 · IVに連結 の窓で共通 */
  function slotOrder(iv) {
    var seq = slotSeq(iv);
    return (iv.slots || []).map(function (s, i) { return { s: s, i: i, k: seq[s.slot_guid] }; })
      .sort(function (a, b) { var ka = a.k === undefined ? 1e9 : a.k, kb = b.k === undefined ? 1e9 : b.k; return ka - kb || a.i - b.i; })
      .map(function (e) { return e.s; });
  }
  /* 実況表の No (buildGroups と同じ数え方: 枠のある行 + 表示中の メール未着 を枠の順に 1 から) → {slot_guid: No} · 表に出ていない枠は無し */
  function slotTableNo(iv, ov) {
    var seq = slotSeq(iv), ent = [];
    var rows = (iv.rows || []).filter(function (r) { return !(ov && ov.other && ov.other[r.container_id]); });
    rows.forEach(function (r) { if (r.slot_guid && seq[r.slot_guid] !== undefined) ent.push({ g: r.slot_guid, k: seq[r.slot_guid] }); });
    if (S.showUnarrived) (iv.mail_missing || []).forEach(function (m) { ent.push({ g: m.slot_guid, k: seq[m.slot_guid] }); });
    ent = ent.map(function (e, i) { e.i = i; return e; })
      .sort(function (a, b) { var ka = a.k === undefined ? 1e9 : a.k, kb = b.k === undefined ? 1e9 : b.k; return ka - kb || a.i - b.i; });
    var no = {};
    ent.forEach(function (e, n) { if (no[e.g] === undefined) no[e.g] = n + 1; });
    return no;
  }
  C01.slotOrder = slotOrder;
  C01.slotTableNo = slotTableNo;
  /* v0.3.43 (R9P Part 0-4b · #281): エンジンの 枠外 原因の推定 (jikkyou ivs[].waku.causes · 無ければ空) → 見出し 「枠外 n」 の説明に足す */
  var WAKU_CAUSE = { packer_short: '業者の受信台数が枠より多い（COMPASS の PLANT 未入力 · 経由業者の枠?）', dup_ct: '同じ CT · シールが 2 行', non_hannyu_doc: '搬入票ではない書類（配送報告書など）から作られた行',
    unit_price: '単価・契約の違う枠 — どの契約か不明', other_booking_ct: '他のブッキングの CT',
    ct_unread_photo: 'CTが読めない写真 · 候補あり' };   /* v0.3.45 (R9W 0-4b · #292): エンジン v0.5.109 の新しい原因コード */
  function wakuWhy(iv) {
    var cs = ((iv && iv.waku) || {}).causes || [];
    return cs.length ? '\n推定: ' + cs.map(function (c) { return (WAKU_CAUSE[c.code] || c.code) + (c.text ? '（' + c.text + '）' : ''); }).join(' / ') : '';
  }

  function buildGroups() {
    var ov = overlay();
    var out = [], cnt = { check: 0, compass: 0, remind: 0, frozen: 0, auto: 0, human: 0, pwait: 0, pcheck: 0, pl: 0 }, no = 0;
    var today = (S.info && S.info.today) || '';
    var ivs = ((S.jik && S.jik.ivs) || []).filter(function (iv) { return portOk(iv.pol) && ivLive(iv); })
      .slice().sort(function (a, b) { return (a.cy_cut || '') < (b.cy_cut || '') ? -1 : (a.cy_cut || '') > (b.cy_cut || '') ? 1 : (a.iv_no < b.iv_no ? -1 : 1); });
    ivs.forEach(function (iv) {
      var ivUndo = (function () { var l = compassRecords(iv)[0]; return !!(l && l.value.undo_of); })();   /* v0.3.52 (R10W · #307): Compass入力 を 「元に戻す」 した IV = 固定の表示なし (エンジン反映前) */
      var rows = iv.rows.filter(function (r) { return !(ov.other && ov.other[r.container_id]); }).map(function (r) {   /* v0.3.27 (R8C Part F): 他社のコンテナ = 表から外す */
        var x = statusOf(r, iv, ov);
        var vals = {};
        ['ct', 'seal', 'n_w', 't_w', 'bales', 'work_date'].forEach(function (f) { vals[f] = x.human[f] ? x.human[f].value : r[f]; });
        var openQ = ((S.queue && S.queue.items) || []).filter(function (q) { return q.container_id === r.container_id && !queueState(q, ov).done; });
        var short = openQ.length && openQ[0].field ? FIELD_SHORT[openQ[0].field] : (REASON_SHORT[(r.reasons || [])[0]] || (r.reasons || [])[0] || '');
        var rTitle = x.st === '再確認' ? reasonTitle(reasonInfos(r, openQ)) : '';    /* v0.3.24 (R7X Part B): 説明 → やること (hover) */
        var photoMiss = (r.reasons || []).indexOf('PHOTO_SET_INCOMPLETE') >= 0 && r.photo_missing ? r.photo_missing : '';
        if (photoMiss && !(openQ.length && openQ[0].field)) short = REASON_SHORT.PHOTO_SET_INCOMPLETE + '（' + photoMiss + '）';
        /* v0.3.43 (R9P Part 0-1b ②): 単価・契約の違う枠 (UNIT_PRICE_DIFF) = 候補の枠の数 (エンジン unit_price_cands) を出す */
        var upd = (r.reasons || []).indexOf('UNIT_PRICE_DIFF') >= 0 && !r.slot_guid ? '単価・契約の違う枠' + (r.unit_price_cands ? ' ' + r.unit_price_cands + ' 個' : '') + ' — どの契約か不明' : '';
        if (upd && x.st === '再確認' && !(openQ.length && openQ[0].field)) short = upd;
        var wait = '';
        if (x.st === '受信中') {
          wait = r.has_docs === false ? '搬入票待ち' : r.has_photos === false ? '写真待ち' : photoMiss ? '写真待ち（' + photoMiss + '）' : '受信待ち';
          if (r.work_date && today && r.work_date < today) wait += ' · ' + Math.round((Date.parse(today) - Date.parse(r.work_date)) / 86400000) + '日';
        }
        /* v0.3.10 (R7I Part D): 足りない半分が受信済みメール (保留 · 対象外 · 別の束) にありそう = 「受信中・候補あり」 (本当に未着とは分けて表示 · 催促しない) */
        var cand = x.st === '受信中' && r.cand ? r.cand : null;
        if (cand) wait = '受信中・候補あり' + (cand.level === 'bkg' ? '（BKG）' : '') + ' · ' + wait;
        if (upd && x.st === '受信中') wait += ' · ' + upd;
        /* v0.3.127 (R12Y191U40 Part 0 · エンジン tool_dup_photo_note · rows[].dup_photo): 写真が全部 別IVで登録済みの写真と同じ (業者が前の写真を再送) = 写真待ちの理由 1 行 (表示だけ) */
        if (x.st === '受信中' && r.dup_photo && (C01.RULES || {}).dupPhotoNote !== false) wait = (wait ? wait + ' · ' : '') + (r.dup_photo.text || '同じ写真が別IVで登録済み（業者に再送依頼）');
        /* v0.3.96 (R12Y89 · #449): ▲ 書類作成中 に職員が入れた写真 (エンジン写真 0 の CT · エンジン rows[].manual_photo · 表示だけ) */
        /* v0.3.97 (R12Y91): リレー記録 (エンジン iv.customs_sent_manual.manual_photo · 枚数なし) も同じ表示 · 両方ある時は ▲ 枚数を優先 (一つだけ) */
        var relayMp = iv.customs_sent_manual && iv.customs_sent_manual.manual_photo;
        if ((r.manual_photo || relayMp) && !r.has_photos) { var mph = r.manual_photo ? '手動写真あり（' + r.manual_photo + '枚）' : '手動写真あり'; if (x.st === '受信中') wait = wait ? wait + ' · ' + mph : mph; else short = short ? short + ' · ' + mph : mph; }
        var candTitle = cand ? (cand.level === 'ct' ? '同じ CT' : '同じ BKG') + 'の' + (r.has_docs === false ? '搬入票' : '写真') + 'らしいファイルが受信済みメールにあります（' +
          (cand.where || []).join(' / ') + (cand.recv && cand.recv.length ? ' · ' + cand.recv.join(' / ') : '') + '）— 未着ではない可能性 · 催促の対象外' : '';
        var candQid = cand && cand.qid && (cand.files || []).length ? cand.qid : null;    /* v0.3.31 (R8V #254): 候補ファイルがある時だけ押せる */
        var frozen = !!r.input_frozen && x.st === '確認済' && !ivUndo && !(ov.take && ov.take[r.container_id]);   /* v0.3.52 (R10W · #307): エンジン input_frozen = 確認済（入力済） */
        var row = { kind: 'row', key: rowKey(iv, r), r: r, st: x.st, human: x.human, vals: vals, short: short, rTitle: rTitle, wait: wait, openQ: openQ, candTitle: candTitle, candQid: candQid, frozen: frozen, pl: !!x.pl };
        row.dk = dispKind(r, row);                            /* v0.3.60 (R11R · #334): auto (緑) / human (青) / '' */
        return row;
      });
      var unarr = (iv.mail_missing || []).map(function (m) {
        return { kind: 'missing', key: iv.iv_no + '|missing|' + m.slot_guid, m: m, st: 'メール未着', vals: { work_date: m.work_date }, wait: 'メール未着' };
      });
      var isOk = function (x) { return x.st === '自動OK' || x.st === '確認済'; };
      var allOk = rows.length > 0 && rows.filter(isOk).length === rows.length && !unarr.length;
      var hasCheck = rows.some(function (x) { return x.st === '再確認'; });
      /* v0.2.0: 催促 = エンジンの催促下書き (remind.json — 現行リマインダーの基準) がある IV。remind.json が無い時は R5 と同じ (受信中・メール未着) */
      var remind = S.remind ? (remindsOf(iv.iv_no).length > 0 || !!((S.remind.cand || {})[iv.iv_no])) : (rows.some(function (x) { return x.st === '受信中'; }) || unarr.length > 0);
      var compassDone = compassIsDone(iv);                  /* v0.3.19: 最後の記録が「元に戻す」なら未入力 */
      cnt.check += rows.filter(function (x) { return x.st === '再確認'; }).length;
      if (allOk && !compassDone) cnt.compass += 1;
      if (remind) cnt.remind += 1;
      cnt.frozen += rows.filter(function (x) { return x.frozen; }).length;
      cnt.auto += rows.filter(function (x) { return x.dk === 'auto'; }).length;     /* v0.3.60 (R11R · #334): 入力済 を含む · エンジン判定で分ける */
      cnt.human += rows.filter(function (x) { return x.dk === 'human' && !x.pl; }).length;
      cnt.pl += rows.filter(function (x) { return x.pl; }).length;        /* v0.3.102 (R12Y130U2 · #465): 確認済（写真後送）= 別に数える (自動OK · 確認済 に入れない) */
      /* v0.3.88 (R12Y67 · #411): 輸出許可書 — 許可待ち (送付済 · 未着 + CUT 過ぎ 許可なし) · 許可書 確認 (エンジンが決められない) */
      var pst = C01.customs && C01.customs.permitState ? C01.customs.permitState(iv) : null;
      var pWait = !!(pst && (pst.st === 'wait' || pst.st === 'wait_cut' || pst.st === 'none')), pChk = !!(pst && (pst.st === 'check' || pst.check));   /* wait_cut = v0.3.89 (R12Y68 · #413) */
      if (pWait) cnt.pwait += 1;
      if (pChk) cnt.pcheck += 1;
      var onlyUn = rows.length === 0 && unarr.length > 0;
      if (onlyUn && !S.showUnarrived) return;
      if (S.filter === 'check' && !hasCheck) return;
      if (S.filter === 'compass' && !(allOk && !compassDone)) return;
      if (S.filter === 'remind' && !remind) return;
      if (S.filter === 'frozen' && !rows.some(function (x) { return x.frozen; })) return;
      if (S.filter === 'pwait' && !pWait) return;
      if (S.filter === 'pcheck' && !pChk) return;
      /* v0.3.9 (R7E 형님 ②): 行の順 = COMPASS 枠の順 (slots[].seq · 無ければ slots の並び)。枠が決まった行はその枠の位置 · メール未着の枠も同じ位置 ·
         枠のない行 (未割当) はそのブッキングの一番下。台数 = 枠の数 (未割当の行を別に数えない · 二重に数えない)。No = ブッキングごとに 1 から (D-42) */
      var seqOf = slotSeq(iv);
      var slotted = [], free = [];
      rows.forEach(function (x) { (x.r.slot_guid && seqOf[x.r.slot_guid] !== undefined ? slotted : free).push(x); });
      free.forEach(function (x) { x.unassigned = true; });
      /* v0.3.15 (R7N Part H-4 · 決定 #166): 台数 N = COMPASS の枠の数そのまま (エンジン slots = booking_cache の枠 · TOOL で増やさない)。
         v0.3.18 (R7S #15 · 決定 #182): 表示する行 (枠のある行 + 枠のない行) が COMPASS の枠の数より多い = 枠のない行 (未割当) を 全部 「COMPASS 枠外」 (赤) ·
         空き枠が残っていても同じ (前の 「空き枠があれば 未割当 は赤にしない · 超えた数だけ赤」 はやめた)。行 ≤ 枠 = 枠外なし */
      /* v0.3.20 (R7U Part A-3 · 決定 #195): 同じ IV で同じ CT · 同じシールの行 = 赤 「CT重複」 · 「シール重複」 (人の値を含む · 空は数えない) */
      var dupOf = function (f) {
        var m = {};
        rows.forEach(function (x) { var k = String(x.vals[f] || '').replace(/[\s-]/g, '').toUpperCase(); if (k) (m[k] = m[k] || []).push(x); });
        Object.keys(m).forEach(function (k) { if (m[k].length > 1) m[k].forEach(function (x) { x['dup_' + f] = m[k].filter(function (y) { return y !== x; }); }); });
      };
      dupOf('ct'); dupOf('seal');
      var nSlots = (iv.slots && iv.slots.length) || iv.slots_n || 0;
      /* v0.3.43 (R9P Part 0-3 · 決定 #166 · #182): 表示する行 = 枠のある行 + 空き枠 (メール未着) + 枠のない行 →
         枠のない行が 1 行でもあれば COMPASS の枠の数を超える = 枠のない行 全部 「COMPASS 枠外」 (前の 「値のある行の数 > 枠の数」 では空き枠を数えず赤にならなかった) */
      /* v0.3.45 (R9W 0-4b · #292): エンジン waku_skip (CT が読めない写真の束の行 = 行ではなく「候補」) = 枠外の数に入れない · 赤にしない */
      free.forEach(function (x) { if (x.r.waku_skip) x.wakuSkip = x.r.waku_skip; });
      var freeCnt = free.filter(function (x) { return !x.wakuSkip; });
      var over = nSlots ? freeCnt.length : 0;
      if (over) freeCnt.forEach(function (x) { x.over = true; });
      /* v0.3.65 (R12Y Part 1 · 구멍 6 · 형님 #354): エンジン rows[].waku_ab (out_waku_ab) — A = 本当の枠外 (業者の空き枠なし · 合う枠なし) /
         B = 枠未定 (空き枠はある · 枠がまだ決まらない)。エンジンに無い = 前のまま (全部 COMPASS 枠外) */
      var overB = over ? freeCnt.filter(function (x) { return x.r.waku_ab === 'B'; }) : [];
      overB.forEach(function (x) { x.wakuB = true; });
      var overA = over - overB.length;
      var freeIn = free.filter(function (x) { return !x.over; }), freeOver = free.filter(function (x) { return x.over; });
      /* v0.3.11 (R7J Part C-2): 同じブッキングに枠の決まっていない行があれば、空き枠は「未着」ではなく「割当待ち」 (行の数まで · 枠外の行は数えない) */
      unarr.slice(0, freeIn.length).forEach(function (x) { x.st = '割当待ち'; x.wait = '割当待ち'; x.waitTitle = 'このブッキングに枠の決まっていない行（未割当）があります — メールは届いている可能性'; });
      var shownUn = S.showUnarrived ? unarr : [];
      var bySeq = slotted.concat(shownUn).map(function (x, i) { return { x: x, k: seqOf[x.kind === 'missing' ? x.m.slot_guid : x.r.slot_guid], i: i }; })
        .sort(function (a, b) { var ka = a.k === undefined ? 1e9 : a.k, kb = b.k === undefined ? 1e9 : b.k; return ka - kb || a.i - b.i; })
        .map(function (e) { return e.x; });
      var list = bySeq.concat(freeIn).concat(freeOver);
      var ivNo = 0;
      list.forEach(function (x) { ivNo += 1; x.no = ivNo; no += 1; });
      var okN = rows.filter(function (x) { return isOk(x) && !x.over; }).length;
      var total = nSlots || rows.length + unarr.length;
      out.push({ iv: iv, rows: list, okN: okN, total: total, over: over, overA: overA, overB: overB.length, nFree: free.length, allOk: allOk, onlyUn: onlyUn, remind: remind, compassDone: compassDone });
    });
    return { groups: out, cnt: cnt, ov: ov };
  }

  /* v0.3.44 (R9U Part 1-1): 自動処理の状態の帯 (画面の上に固定)。
     赤 = エンジン meta.cycle_stop (周期が STOP) → 「自動処理が停止しています（最終更新 HH:MM）· 表示は最終更新時点の内容です」 (最終更新 = meta.generated_at)。
     黄 = エンジン heartbeat.json (失敗のない 10 分周期ごとの時刻) が 07:00〜20:00 の間に 30 分を超えて変わらない (今日 07:00 より前の時刻は 07:00 として数える)
          → 「データ更新が遅れています（最終更新 HH:MM）」。heartbeat.json が無い (古いエンジン · ローカル) = 黄の帯なし。どちらでもない = 帯なし。 */
  function hhmm(iso) { var m = /T(\d{2}:\d{2})/.exec(String(iso || '')); return m ? m[1] : '--:--'; }
  function alertState(nowIso) {
    var m = S.meta || {};
    if (m.cycle_stop) return { kind: 'stop', text: '自動処理が停止しています（最終更新 ' + hhmm(m.generated_at) + '）· 表示は最終更新時点の内容です', title: m.cycle_stop.text || '' };
    var at = S.hb && S.hb.at;
    if (!at) return null;
    var now = String(nowIso || jstNow());
    var hm = now.slice(11, 16);
    if (hm < '07:00' || hm > '20:00') return null;
    var day0 = now.slice(0, 10) + 'T07:00:00+09:00';
    var base = String(at) < day0 ? day0 : String(at);
    var lagMin = (Date.parse(now) - Date.parse(base)) / 60000;
    if (!(lagMin > 30)) return null;
    return { kind: 'late', text: 'データ更新が遅れています（最終更新 ' + hhmm(at) + '）', title: '自動処理の最後の正常な実行: ' + String(at).slice(0, 16).replace('T', ' ') };
  }
  C01.alertState = alertState;
  function renderAlert() {
    var el = $('c01-alert');
    if (!el) return;
    var a = alertState();
    var html = a ? '<div class="c01-alert c01-alert-' + a.kind + '" role="alert" data-alert="' + a.kind + '" title="' + esc(a.title) + '">' + (a.kind === 'stop' ? '⛔ ' : '⚠ ') + esc(a.text) + '</div>' : '';
    if (el.getAttribute('data-k') !== html) { el.innerHTML = html; el.setAttribute('data-k', html); }
    el.hidden = !a;
    var hd = document.querySelector('.ln-header');
    if (a) el.style.top = (hd && getComputedStyle(hd).position === 'sticky' ? hd.offsetHeight : 0) + 'px';
  }

  /* ── 描画: ナビ ── */
  function renderNav() {
    var open = queueCards(overlay()).cards.filter(function (cd) { return !cd.done; }).length;     /* v0.3.11: 枚数 (コンテナ 1 台 = 1 枚) */
    var t = (S.info && S.info.today) || '';
    var upd = S.lastLoad ? S.lastLoad.toTimeString().slice(0, 5) : '--:--';
    var staffOpts = '<option value="">担当者を選ぶ</option>' + staffList().map(function (s) {
      return '<option value="' + esc(s.code) + '"' + (S.me && S.me.code === s.code ? ' selected' : '') + '>' + esc(s.name || s.code) + '</option>';
    }).join('');
    setHtml($('c01-nav'),
      '<nav class="c01-tabs" aria-label="画面">' +
      '<button id="tab-main" class="c01-tab' + (S.view === 'main' ? ' on' : '') + '">実況表</button>' +
      '<button id="tab-input" class="c01-tab' + (S.view === 'input' ? ' on' : '') + '">確認・入力 <span class="c01-badge" id="badge-open">' + open + '</span>' +
      (sndShow() ? '<span class="c01-sndtab" id="badge-snd" title="登録されていない送信元 (確認・入力 の枚数とは別)"> · 発信者未登録 ' + sndBadgeN() + '</span>' : '') + '</button>' +   /* v0.3.40 (R9M Part A · #271) */
      '</nav>' +
      '<span class="c01-sub">' + esc(t) + ' 時点 · 最終更新 <span id="c01-upd">' + upd + '</span>（自動更新）</span>' +
      '<span class="c01-flex"></span>' +
      '<button id="help-open" class="c01-btn-sub c01-helpbtn" title="この TOOL の使い方">使い方</button>' +
      (gaskOn() ? '<button id="gask-open" class="c01-btn-sub c01-gaskbtn' + (S.gDr ? ' on' : '') + '" aria-expanded="' + (S.gDr ? 'true' : 'false') + '" aria-controls="gask-box" title="カードと関係ない質問 · 「メールが来ているのに出ない」 などの改善依頼 (画面全体)">AI 相談</button>' : '') +   /* v0.3.39 (R9L · #273) */
      (graphMode()
        ? '<span class="c01-local c01-sp" title="SharePoint ドキュメント / ' + esc(C01.SOURCE.spLabel || C01.SOURCE.spRoot) + ' から読んでいます (ログインした人の権限)">SharePoint · ' + esc(C01.SOURCE.spLabel || C01.SOURCE.spRoot) + '</span>' +
          '<span class="c01-me' + (S.me && S.me.unregistered ? ' c01-warn' : '') + '" id="me-name"' + (S.me && S.me.unregistered ? ' title="ログインしたメール (' + esc(S.me.email) + ') が職員マスター (staff) にありません — マスターの確認が必要"' : '') + '>担当者 ' + esc(S.me ? S.me.name : '?') + '</span>'
        : '<span class="c01-local" title="データは選んだフォルダから読んでいます (SharePoint には接続しません)">ローカルプレビュー · ' + esc(S.info ? S.info.label : '') + '</span>' +
          '<label class="c01-me">担当者 <select id="me-select" aria-label="担当者">' + staffOpts + '</select></label>'), 3);
    $('tab-main').onclick = function () { S.view = 'main'; render(); };
    $('tab-input').onclick = function () { S.view = 'input'; if (!S.qsel) { var f = openQueue()[0]; S.qsel = f ? f.queue_id : null; } render(); };
    $('help-open').onclick = openHelp;
    if ($('gask-open')) $('gask-open').onclick = function () { gaskToggle(!S.gDr); };
    if ($('me-select')) $('me-select').onchange = function (e) {
      var s = staffList().filter(function (x) { return x.code === e.target.value; })[0] || null;
      S.me = s ? { code: s.code, name: s.name || s.code, email: s.email } : null;
      try { localStorage.setItem('c01_local_me', S.me ? S.me.code : ''); } catch (er) { /* なし */ }
      S.port = S.me ? 'mine' : 'all';
      S.ports = [];
      savePorts();
      updateUserChip();
      render();
    };
  }
  function graphMode() { return !!(S.info && S.info.mode === 'graph'); }
  function updateUserChip() {
    if (graphMode()) return;                                         /* graph: ヘッダーは LEENAI_COMMON (ログインした人) */
    var un = $('ln-username'), av = $('ln-avatar');
    if (un) un.textContent = S.me ? S.me.name : '（担当者未選択）';
    if (av) av.textContent = S.me ? S.me.code.slice(0, 2) : '--';
  }

  /* ── 描画: 実況表 ── */
  function renderMain() {
    var b = buildGroups();
    var ov = overlay();                                            /* v0.3.27 (R8C): 候補書類あり · 他社のコンテナ の数 */
    var mp = myPorts();
    var ports = [['mine', '自分の担当' + (mp ? (mp.admin ? '（全港 · 管理者）' : '（' + (mp.ports.join(' · ') || 'なし') + (mp.star ? ' · *' : '') + '）') : '（担当者未選択）')], ['all', '全港']];
    /* v0.3.18 (R7S #16): 「なし」 の理由 (小さく) — マスターに該当なし / マスターを読めない (この時は これまでどおり全港を表示) */
    var MP_WHY = { nohit: '担当港マスターに該当なし', empty: '担当港マスターが空です', read: '担当港マスターを読めません（全港を表示）' };
    var mpWhy = mp && mp.why ? MP_WHY[mp.why] : '';
    var pols = {};
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) { if (iv.pol) pols[iv.pol] = 1; });
    /* 港チップの順: pol_staff に順番の列 (order) があればその順、無ければ名前順 (v0.2.0 — 今のマスターには順番の列なし) */
    var ord = {};
    (((S.staff && S.staff.items) || [])).forEach(function (it) { if (it.order !== undefined && it.order !== null && it.order !== '') ord[it.pol] = +it.order; });
    Object.keys(pols).sort(function (a, b) {
      var oa = ord[a] !== undefined ? ord[a] : Infinity, ob = ord[b] !== undefined ? ord[b] : Infinity;
      return oa !== ob ? oa - ob : (a < b ? -1 : a > b ? 1 : 0);
    }).forEach(function (p) { ports.push([p, p]); });
    var html = '<div class="c01-bar">' +
      '<span class="c01-lab">担当港</span>' +
      ports.map(function (p) {
        return '<button class="c01-chip' + (portOn(p[0]) ? ' on' : '') + '" data-port="' + esc(p[0]) + '" aria-pressed="' + (portOn(p[0]) ? 'true' : 'false') + '">' + esc(p[1]) +
          (p[0] === 'mine' && mpWhy ? ' <small class="c01-mpwhy" id="mp-why" title="' + esc(mpWhy + ' — ⚙ マスター「POL 担当」の 担当・補助 に 職員コード · メール · 名前 のどれかが必要') + '">' + esc(mpWhy) + '</small>' : '') + '</button>';
      }).join('') +
      '<span class="c01-hint">（港は複数選べます · 自分の担当 = ⚙ マスター「POL 担当」の 担当・補助 · 選んだ組み合わせは記憶）</span>' +
      '<span class="c01-flex"></span>' +
      '<div class="c01-filters">' +
      '<button class="c01-f c01-f-check' + (S.filter === 'check' ? ' on' : '') + '" data-filter="check">要確認 ' + b.cnt.check + '台</button>' +
      '<button class="c01-f c01-f-compass' + (S.filter === 'compass' ? ' on' : '') + '" data-filter="compass">Compass入力待ち ' + b.cnt.compass + '件</button>' +
      '<button class="c01-f c01-f-remind' + (S.filter === 'remind' ? ' on' : '') + '" data-filter="remind">催促候補 ' + b.cnt.remind + '件</button>' +
      (b.cnt.frozen || S.filter === 'frozen' ? '<button class="c01-f c01-f-frozen' + (S.filter === 'frozen' ? ' on' : '') + '" data-filter="frozen" title="Compass入力 の時の値 · 枠で固定した行（自動OK · 確認済 の両方 · エンジンが後で値を変えても そのまま · 違いは 確認・入力 「入力後の差異」）">' +
        FROZEN_LABEL + ' ' + b.cnt.frozen + '台</button>' : '') +      /* v0.3.52 (R10W · #307): 固定の行がある時だけ · v0.3.60 (R11R): 名前 = 入力済 */
      (C01.customs && C01.customs.permitOn && C01.customs.permitOn() ?                 /* v0.3.88 (R12Y67 · #411): エンジンが許可書を見ている時だけ */
        '<button class="c01-f c01-f-pwait' + (S.filter === 'pwait' ? ' on' : '') + '" data-filter="pwait" title="通関書類は送付済 · 輸出許可書がまだ届いていない IV（CY CUT を過ぎた 「許可なし」 も含む）">許可待ち ' + b.cnt.pwait + '件</button>' +
        '<button class="c01-f c01-f-pcheck' + (S.filter === 'pcheck' ? ' on' : '') + '" data-filter="pcheck" title="輸出許可書らしい書類をエンジンが決められない IV（zip のパスワード · IV が違う · 読み取り不確か）">許可書 確認 ' + b.cnt.pcheck + '件</button>' : '') +
      '<span class="c01-kcnt" id="kind-count" title="入力済 の行も含む · エンジンの判定で分けた数（緑 = エンジンの自動OK · 青 = 人が確認）">' +
        '<span class="st-ok">自動OK ' + b.cnt.auto + '</span> · <span class="st-hum">確認済 ' + b.cnt.human + '</span>' +
        (b.cnt.pl ? ' · <span class="st-hum c01-plcnt" id="pl-count" title="搬入票の値で人が確認（写真は後から）">写真後送 ' + b.cnt.pl + '</span>' : '') + '</span>' +      /* v0.3.60 (R11R · #334) */
      '<label class="c01-chk"><input type="checkbox" id="show-unarrived"' + (S.showUnarrived ? ' checked' : '') + '>メール未着も表示</label>' +
      '</div></div>';
    /* v0.3.2 (R7B): 横スクロール 0 — 列幅は colgroup (table-layout: fixed) · 長い列 (品目・圧縮業者・Plant) は 2 行まで + title で全文 */
    html += '<div class="c01-tablewrap" id="jikkyou-wrap"><table class="c01-table" id="jikkyou-table"><colgroup>' +
      '<col class="w-no"><col class="w-cy"><col class="w-iv"><col class="w-item"><col class="w-ct"><col class="w-seal"><col class="w-nw"><col class="w-tw"><col class="w-bl">' +
      '<col class="w-wd"><col class="w-inc"><col class="w-pk"><col class="w-pl"><col class="w-ph"><col class="w-st"></colgroup><thead><tr>' +
      '<th class="c-no">No</th><th>CYカット</th><th>Invoice番号</th><th>品目</th><th>CT番号</th><th>シール番号</th>' +
      '<th class="r">正味重量</th><th class="r">風袋重量</th><th class="r">ベール数</th><th>作業日</th><th>条件</th><th>圧縮業者</th><th>Plant</th><th>写真</th><th>状況</th>' +
      '</tr></thead>';
    b.groups.forEach(function (g) {
      var iv = g.iv;
      html += '<tbody data-iv="' + esc(iv.iv_no) + '"><tr class="c01-ivrow"><td colspan="15"><div class="c01-ivhead">' +
        '<span class="b">▼ CY ' + cyDate(iv.cy_cut) + '</span>' +      /* v0.3.91 (R12Y73 · #417) */
        '<span class="pol">' + esc(iv.pol || '') + '</span>' +
        '<span class="mono">' + esc(iv.iv_no) + '</span>' +
        '<span class="t2">BKG ' + esc(iv.bkg_no || '') + '</span>' +
        '<span class="t2">' + (g.onlyUn ? '0/' + g.total + '台 · メール未着' : g.okN + '/' + g.total + '台') + '</span>' +
        (g.overA ? '<span class="c01-overhead" title="' + esc('行が COMPASS の枠 ' + g.total + ' を超える — 枠のない行 ' + g.overA + ' 行 = 間違って作られた行 · 割り当ての間違い · COMPASS の入力漏れの可能性（赤の行）' + wakuWhy(g.iv)) + '">枠外 ' + g.overA + '</span>' : '') +
        (g.overB ? '<span class="c01-wakumi-head" title="' + esc('空き枠はありますが、まだ枠が決まっていない行 ' + g.overB + ' 行（品目 · 営業所などで枠を選べない — 写真 · 書類が届くと決まることがあります。急ぐ時は 「枠変更」 で枠を選んでください）') + '">枠未定 ' + g.overB + '</span>' : '') +
        rebookHead(iv) +                                          /* v0.3.82 (R12Y53 · D-223 (가) 受け側) */
        '<span class="c01-flex"></span>' +
        (holdOpenN(iv.iv_no, ov) ? '<button class="c01-btn-sub c01-holdlink" data-holdiv="' + esc(iv.iv_no) + '" title="保留中のメールにこの IV の書類らしいファイルがあります（確認・入力「業者・IV 未定」）">候補書類あり (' + holdOpenN(iv.iv_no, ov) + ')</button>' : '') +
        (otherList(iv, ov).length ? '<button class="c01-btn-sub c01-otherct" data-otherct="' + esc(iv.iv_no) + '" title="「他社のコンテナ」にした行（写真・書類をこの IV から外しています · 元に戻せます）">他社のコンテナ ' + otherList(iv, ov).length + '</button>' : '') +
        (linkList(iv, ov).length ? '<button class="c01-btn-sub c01-linked" data-linkediv="' + esc(iv.iv_no) + '" title="「IVに連結」した書類（今日 · 前日の記録 · 元に戻せます）">追加書類 ' + linkList(iv, ov).length + '</button>' : '') +   /* v0.3.126 (R12Y191U36 Part 0-a) */
        /* v0.3.26 (R8B Part E-2 · 決定 #219): 通関書類 (D/R · E/D · 輸出許可書) = 参考 · 値には使わない (エンジン customs_docs) */
        ((iv.customs_docs || []).length ? '<button class="c01-btn-sub c01-customs" data-customs="' + esc(iv.iv_no) + '" title="通関業者から届いた書類（参考 · 値には使いません）">通関書類 ' + iv.customs_docs.length + '</button>' : '') +
        remindRoundHtml(iv) +                                     /* v0.3.40 (R9M Part B-2) */
        (g.remind ? '<button class="c01-btn-sub" data-remind="' + esc(iv.iv_no) + '">✉ 催促</button>' : '') +
        (C01.photoLater && !g.onlyUn ? C01.photoLater.headHtml(g) : '') +   /* v0.3.102 (R12Y130U2 · #465): 写真後送 (Compass入力 の前) */
        (g.compassDone ? '<button class="c01-done" data-compass="' + esc(iv.iv_no) + '" title="Compass入力の記録 · 元に戻す">✓ 入力済</button>' :
          g.allOk ? '<button class="c01-btn-pri" data-compass="' + esc(iv.iv_no) + '">⬇ Compass入力</button>' :
            (!g.onlyUn ? '<button class="c01-blocked" data-compass="' + esc(iv.iv_no) + '" title="全台が 自動OK / 確認済 になると入力できます（比較表だけ見られます）">Compass入力（未完了あり）</button>' : '')) +
        (C01.customs && !g.onlyUn ? C01.customs.headerBtn(g) : '') +            /* v0.3.63 (決定 #359): 通関書類送付 (Compass入力 の横) */
        (C01.customs && C01.customs.permitBadge && !g.onlyUn ? C01.customs.permitBadge(g) : '') +   /* v0.3.88 (R12Y67 · #411): 輸出許可書 (送付済 の横 · 表示だけ) */
        (C01.customs && C01.customs.permitCheckBadge && !g.onlyUn ? C01.customs.permitCheckBadge(g) : '') +   /* v0.3.89 (R12Y68 · #412): 許可書の内容 · 区分 (12/03 まで 管理者だけ) */
        '</div></td></tr>';
      g.rows.forEach(function (x) {
        var cls = x.dk === 'human' ? 'ok hum' : x.st === '自動OK' || x.st === '確認済' ? 'ok' : x.st === '再確認' ? 'check' : 'wait';   /* v0.3.60 (R11R): 人の確認 = 青 (hum) */
        if (S.sel === x.key) cls += ' sel';
        if (x.kind === 'missing') {
          html += '<tr class="c01-row wait missing" data-key="' + esc(x.key) + '"><td class="c-no">' + x.no + '</td><td>' + esc(iv.cy_cut || '') + '</td>' + c1(iv.iv_no, 'mono') +
            cv(rowVal(iv, x.m, 'item')) + '<td></td><td></td><td></td><td></td><td></td>' + wdCell(null, x.m.work_date) + cv(rowVal(iv, x.m, 'incoterms'), true) +
            cv(rowVal(iv, x.m, 'packer')) + cv(rowVal(iv, x.m, 'plant')) + '<td></td><td class="c-st"><span class="st-wait"' + (x.waitTitle ? ' title="' + esc(x.waitTitle) + '"' : '') + '>' + esc(x.wait || 'メール未着') + '</span></td></tr>';
          return;
        }
        var r = x.r, v = x.vals;
        var photos = r.photos || 0;
        var ctCell = photos > 0 ? '<button class="c01-ctlink" data-photos="' + esc(x.key) + '" title="クリックで写真を新しいタブに表示 (Shift+クリック = この画面で表示)">' + esc(v.ct || '') + '</button>' : '<span class="mono">' + esc(v.ct || '') + '</span>';
        var hmark = function (f) { return x.human[f] ? ' <span class="c01-hm" title="確認済 ' + esc(x.human[f].by || '') + '">✓</span>' : ''; };
        /* v0.3.60 (R11R · #334): 状況 = 自動OK (緑) / 確認済 (青) · 固定の行は後ろに小さく 「✓入力済」 (色が見えなくても 文字で分かる) */
        var hum = x.dk === 'human';
        var stK = hum ? 'st-hum' : 'st-ok';
        var stLab = (hum ? (x.pl ? '確認済（写真後送）' : '確認済') : x.dk === 'auto' ? '自動OK' : esc(x.st)) + (x.frozen ? ' <small class="c01-inmark">✓入力済</small>' : '');
        var frzT = x.frozen ? 'Compass入力 の時の値 · 枠で固定（' + String((r.input_frozen || {}).done_at || '').slice(5, 16).replace('T', ' ') + ' 入力）— 元に戻す = Compass入力 の 「元に戻す」' : '';
        var dkT = x.dk === 'auto' ? 'エンジンの自動OK' + (x.frozen ? '（Compass入力 済み）' : '') : x.dk === 'human' ? '人が確認した行' + (x.frozen ? '（Compass入力 済み）' : '') : '';
        var stCell = (x.st === '自動OK' || x.st === '確認済') && valueEditOn() ? '<button class="' + stK + ' c01-okedit' + (x.frozen ? ' c01-frozen' : '') + '" data-okedit="' + esc(x.key) + '" data-dk="' + esc(x.dk) + '" title="' + esc(dkT + ' · ' + (frzT ? frzT + ' · ' : '') + 'クリックで値を修正（確認済（手入力）に変わります）') + '">' + stLab + '</button>' :
          x.st === '自動OK' || x.st === '確認済' ? '<span class="' + stK + (x.frozen ? ' c01-frozen' : '') + '" data-dk="' + esc(x.dk) + '" title="' + esc(dkT + (frzT ? ' · ' + frzT : '')) + '">' + stLab + '</span>' :
          x.st === '再確認' ? '<button class="c01-checkbtn" data-sel="' + esc(x.key) + '"' + (x.rTitle ? ' title="' + esc(x.rTitle) + '"' : '') + '>⚠ 要確認 · ' + esc(x.short) + '</button>' :
            (x.candQid ? '<button class="st-wait c01-cand c01-candbtn" data-cand="' + esc(x.candQid) + '" title="' + esc(x.candTitle + ' — クリックで候補のファイルを開く（IVに連結 / 搬入票ではない）') + '">' + esc(x.wait) + ' ▸</button>' :
            '<span class="st-wait' + (x.candTitle ? ' c01-cand' : '') + '"' + (x.candTitle ? ' title="' + esc(x.candTitle) + '"' : '') + '>' + esc(x.wait) + '</span>');
        if (x.dup_seal) stCell = '<span class="c01-over" title="' + esc('同じシール番号の行があります（' + x.dup_seal.map(function (y) { return y.no + '行目'; }).join(' · ') + '）— 入力の間違い · 読み違いの可能性') + '">シール重複</span> ' + stCell;
        if (x.dup_ct) stCell = '<span class="c01-over" title="' + esc('同じ CT 番号の行があります（' + x.dup_ct.map(function (y) { return y.no + '行目'; }).join(' · ') + '）— 同じコンテナの再送 · 読み違いの可能性') + '">CT重複</span> ' + stCell;
        if (x.over && x.wakuB) stCell = '<span class="c01-wakumi" title="空き枠はありますが、この行の枠がまだ決まっていません（品目 · 営業所などで選べない）— 写真 · 書類が届くと決まることがあります · 急ぐ時は 「枠変更」（台数には数えません）">枠未定</span> ' + stCell;   /* v0.3.65 (R12Y Part 1) */
        else if (x.over) stCell = '<span class="c01-over" title="行が COMPASS の枠の数より多く、この行には枠がありません — 間違って作られた行・割り当ての間違いの可能性があります（台数には数えません）">COMPASS 枠外</span> ' + stCell;
        else if (x.wakuSkip) stCell = '<span class="c01-unassigned c01-wakuskip" title="CT が読めない写真の束です（行ではなく候補 · 枠外には数えません）— 確認・入力 の 「写真の CT」 でどのコンテナか選んでください">CTが読めない写真 · 候補あり</span> ' + stCell;   /* v0.3.45 (R9W 0-4b) */
        else if (x.unassigned) stCell = '<span class="c01-unassigned" title="COMPASS の枠がまだ決まっていない行（台数は枠の数で数えます）">未割当</span> ' + stCell;
        if (r.confirmed_suspect && x.st === '確認済') stCell += ' ' + suspectBadge(r);
        if (C01.photoLater) stCell += C01.photoLater.rowBadge(r);          /* v0.3.102 (R12Y130U2 · #465): 写真が届いた後 (違う = 赤 · 一致) */      /* v0.3.47 (R9Y Part 0-1): 確認済 でも 他社の疑い (値 · 状態は そのまま) */
        if (r.same_cand && !sameDone(r.same_cand.pair_id, b.ov)) stCell += ' <button class="c01-samebadge" data-same="' + esc(r.same_cand.pair_id) + '" title="' +
          esc(r.same_cand.role === 'fax' ? '写真の行と同じコンテナかもしれません（FAX の CT・シールの読み違い）— クリックで確認' : 'FAX の行と同じコンテナかもしれません — クリックで確認') + '">同一候補</button>';
        stCell += rowInfo(iv, r, x, b.ov) + (canSlotChange() && r.ct ? ' <button class="c01-slotbtn" data-slot="' + esc(x.key) + '" title="スロット変更">⇄</button>' : '') +
          (otherCtOn() && r.container_id ? ' <button class="c01-slotbtn c01-rowmenu" data-rowmenu="' + esc(x.key) + '" title="この行の操作（他社のコンテナ など）" aria-label="この行の操作">⋯</button>' : '');   /* v0.3.45 (R9W 0-3 · #290): 全ての行 (自動OK · 確認済 · 再確認 · 受信中) */
        html += '<tr class="c01-row ' + cls + (x.unassigned ? ' unassigned' : '') + (x.over && !x.wakuB ? ' over' : '') + (x.wakuB ? ' wakumi' : '') + '" data-key="' + esc(x.key) + '" data-status="' + esc(x.st) + '"' + (x.frozen ? ' data-frozen="1"' : '') + '><td class="c-no">' + x.no + '</td><td>' + esc(iv.cy_cut || '') +
          '</td>' + c1(iv.iv_no, 'mono') + cv(rowVal(iv, r, 'item')) + '<td class="c-cut">' + ctCell + '</td><td class="mono c-cut" title="' + esc(v.seal || '') + '">' + esc(v.seal || '') + hmark('seal') +
          '</td><td class="r num">' + num(v.n_w) + hmark('n_w') + '</td><td class="r num">' + num(v.t_w) + hmark('t_w') + '</td><td class="r num">' + num(v.bales) + hmark('bales') +
          '</td>' + wdCell(v.work_date, x.st === '受信中' && r.has_docs === false ? slotPlan(iv, slotOf(iv, r, b.ov) || r.slot_guid) : null, x.human.work_date ? '' : wdDoubt(r), wdSrc(r, x.human.work_date), x.st === '受信中' && r.has_docs === false) +
          cv(rowVal(iv, r, 'incoterms'), true) + cv(rowVal(iv, r, 'packer')) + cv(rowVal(iv, r, 'plant')) + '<td' +
          (photoAlert(photos, rowVal(iv, r, 'packer').v) ? ' class="c-ph c01-ph-alert" title="' + esc(photoAlertText(photos, rowVal(iv, r, 'packer').v)) + '"' : ' class="c-ph"') + '>' +
          (photos > 0 ? '<button class="c01-phbtn" data-photos="' + esc(x.key) + '" title="新しいタブで写真を表示 (Shift+クリック = この画面で表示)">📷 ' + photos + '枚</button>' : '0枚') +
          (r.elim ? ' <span class="c01-ibadge c01-elim" title="' + esc('消去法で付けた写真' + (r.elim.evidence ? ' — ' + (Array.isArray(r.elim.evidence) ? r.elim.evidence.join(' · ') : r.elim.evidence) : '')) + '">消去法</span>' : '') +   /* v0.3.45 (R9W 0-4a · エンジン elim) */
          docCell(r, x.key) + '</td><td class="c-st">' + stCell + '</td></tr>';
      });
      html += '</tbody>';
    });
    if (!b.groups.length) html += '<tbody><tr><td colspan="15" class="c01-empty">表示する IV がありません（担当港・絞り込みを確認してください）</td></tr></tbody>';
    html += '</table></div>';
    html += '<div class="c01-legend"><span><i class="lg ok"></i>自動OK（エンジン）</span><span><i class="lg hum"></i>確認済（人が確認）</span><span><small class="c01-inmark">✓入力済</small> = Compass入力 済み</span><span><i class="lg check"></i>要確認</span><span><i class="lg wait"></i>受信待ち · メール未着</span>' +
      (b.groups.some(function (g) { return g.overA; }) ? '<span><i class="lg over"></i>COMPASS 枠外（枠のない行 · 業者の空き枠なし）</span>' : '') +
      (b.groups.some(function (g) { return g.overB; }) ? '<span><i class="lg wakumi"></i>枠未定（空き枠あり · 枠がまだ決まらない）</span>' : '') +
      '<span class="c01-flex"></span><span>✦ Powered by LEENAI Automation System</span></div>';
    setHtml($('c01-main'), html, 5);                               /* v0.3.15 (R7N F): 変わった行だけ差し替え (スクロール位置そのまま) */
    var root = $('c01-main');
    root.querySelectorAll('[data-port]').forEach(function (el) { el.onclick = function () { pickPort(el.getAttribute('data-port')); render(); }; });
    root.querySelectorAll('[data-filter]').forEach(function (el) { el.onclick = function () { var f = el.getAttribute('data-filter'); S.filter = S.filter === f ? 'all' : f; render(); }; });
    $('show-unarrived').onchange = function () { S.showUnarrived = !S.showUnarrived; render(); };
    root.querySelectorAll('[data-photos]').forEach(function (el) { el.onclick = function (ev) { openPhotos(ev, el.getAttribute('data-photos'), 0); }; });
    root.querySelectorAll('[data-docs]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openDocs(el.getAttribute('data-docs')); }; });
    root.querySelectorAll('[data-compass]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openCompass(el.getAttribute('data-compass')); }; });
    root.querySelectorAll('[data-plater]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.photoLater) C01.photoLater.open(el.getAttribute('data-plater')); }; });   /* v0.3.102 */
    root.querySelectorAll('[data-plater-keep]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.photoLater) C01.photoLater.keep(el.getAttribute('data-plater-keep')); }; });   /* v0.3.122 (R12Y191U12) */
    root.querySelectorAll('[data-remind]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openRemind(el.getAttribute('data-remind')); }; });
    root.querySelectorAll('[data-csend]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.customs) C01.customs.open(el.getAttribute('data-csend'), el.hasAttribute('data-csend-off')); }; });   /* v0.3.63 */
    root.querySelectorAll('[data-dsend]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.domestic) C01.domestic.open(el.getAttribute('data-dsend'), el.hasAttribute('data-dsend-off')); }; });   /* v0.3.103 (R12Y132U2 · #470) */
    root.querySelectorAll('[data-customs]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openCustoms(el.getAttribute('data-customs')); }; });
    root.querySelectorAll('[data-permit]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.customs) C01.customs.openPermit(el.getAttribute('data-permit')); }; });   /* v0.3.88 (R12Y67) */
    root.querySelectorAll('[data-csdocs]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.customs) C01.customs.openSentDocs(el.getAttribute('data-csdocs')); }; });   /* v0.3.105 (R12Y137U1) */
    root.querySelectorAll('[data-permitck]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); if (C01.customs) C01.customs.openPermitCheck(el.getAttribute('data-permitck')); }; });   /* v0.3.89 (R12Y68) */
    root.querySelectorAll('[data-otherct]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openOtherCts(el.getAttribute('data-otherct')); }; });
    root.querySelectorAll('[data-linkediv]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openLinked(el.getAttribute('data-linkediv')); }; });   /* v0.3.126 */
    root.querySelectorAll('[data-same]').forEach(function (el) {
      el.onclick = function (ev) { ev.stopPropagation(); S.view = 'input'; S.qkind = SAME; S.qiv = null; S.qsel = el.getAttribute('data-same'); render(); };
    });
    root.querySelectorAll('[data-holdiv]').forEach(function (el) {
      el.onclick = function (ev) { ev.stopPropagation(); S.view = 'input'; S.qkind = HOLD; S.qiv = el.getAttribute('data-holdiv'); S.qsel = null; render(); };
    });
    root.querySelectorAll('[data-sel]').forEach(function (el) { el.onclick = function () { S.sel = el.getAttribute('data-sel'); S.editRow = null; S.picks = {}; S.panelInput = ''; render(); }; });
    root.querySelectorAll('[data-cand]').forEach(function (el) {       /* v0.3.31 (R8V #254): 候補あり → その候補のカード */
      el.onclick = function (ev) { ev.stopPropagation(); S.candOpen = el.getAttribute('data-cand'); S.view = 'input'; S.qkind = 'all'; S.qiv = null; S.qsel = S.candOpen; render(); };
    });
    root.querySelectorAll('[data-okedit]').forEach(function (el) {
      el.onclick = function (ev) {
        ev.stopPropagation();
        var f = findRow(el.getAttribute('data-okedit'));
        if (f) okEditConfirm(f.iv, f.r, el.textContent);
      };
    });
    root.querySelectorAll('[data-slot]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openSlot(el.getAttribute('data-slot')); }; });
    root.querySelectorAll('[data-rowmenu]').forEach(function (el) { el.onclick = function (ev) { ev.stopPropagation(); openRowMenu(el.getAttribute('data-rowmenu')); }; });
    renderPanel(b);
    fitTable();
  }
  /* v0.3.2 (R7B): 実況表の箱 = 窓の高さに合わせる (見出し固定 · 箱の下端が窓の外に出ない) */
  function fitTable() {
    var w = $('jikkyou-wrap');
    if (!w) return;
    var lg = w.nextElementSibling;
    var top = w.getBoundingClientRect().top + (window.scrollY || 0);
    var below = (lg ? lg.getBoundingClientRect().height + 12 : 0) + 16;
    w.style.maxHeight = Math.max(240, Math.floor(window.innerHeight - top - below)) + 'px';
  }
  window.addEventListener('resize', function () { if (S.view === 'main') fitTable(); });

  /* ── v0.2.0 Compass入力 DRY 窓 (設計 §6 · 決定 #1~#3 · #91) — 比較表だけ。送信は無効「DRY — 送信しません」 ── */
  var STATE_LABEL = { SAME: '同じ', FILL: '空欄→入力', DIFF: '違う値', KEEP: '値なし（そのまま）', PLAN: '予定値 → 入力（CT が空の枠 · 前の値は記録）', NOINPUT: '入力しない（保留）',
    KEEPNOW: '値あり（そのまま）', CHOOSE: '選んでください（自動では入れません）' };   /* v0.3.65 (R12Y · #361) */
  var WARN_LABEL = { PACKER_DIFF: '業者が違う', ITEM_DIFF: '品目が違う', OFFICE_DIFF: '営業所が違う', EXISTING_DIFF: 'COMPASS に別の値', CT_DUP: 'CT が別の枠にもある',
    TYPE_42_22: 'タイプ 42GP/22GP — 担当者が判断', NUM_INVALID: '数字にできない — この行は入力しない',
    /* v0.2.1 (D-11 (가) 準備 · C01.COMPASS.follow_same_cond_slot · 既定オフ) */
    SLOT_FOLLOWED: '同じ CT がある同一条件の枠で比較', CT_DUP_OTHER_COND: '同じ CT が条件の違う枠にある', CT_DUP_MULTI: '同じ CT が 2 つ以上の枠にある',
    OTHER_CT_IN_SLOT: '枠に別の CT が入っている',
    TYPE_CHOOSE: 'タイプを選んでください（45GP / 45R / 42GP）',   /* v0.3.65 (R12Y · #361) */
    CT_FORMAT: 'CT 番号の形が違う（英字4 + 数字7）' };   /* v0.3.99 (R12Y104 · #451) */
  var SKIP_LABEL = { NO_CT_ID: '枠 (ct_id) なし — 入力しない', NOT_FOUND: 'COMPASS の枠が見つからない', NOT_OK: '対象外（自動OK・確認済 以外）', NUM_INVALID: '数字にできない値がある',
    CT_DUP_OTHER_COND: '同じ CT が条件の違う枠にある — 入力しない', CT_DUP_MULTI: '同じ CT が 2 つ以上の枠にある — 入力しない',
    OTHER_CT_IN_SLOT: '枠に別の CT が入っている — 上書きしない',
    CT_FORMAT: 'CT 番号の形が違う（英字4 + 数字7）— この行は入力しない' };   /* v0.3.99 (R12Y104): COMPASS 画面の 「保存」 と同じ検査 */
  /* v0.3.65 (R12Y · #361): COMPASS の 「形態」 = crcf9_form (BALES) · 「タイプ」 = crcf9_type (45GP 等) — 前は タイプ を 「形態」 と表示していた */
  var CF_LABEL = { ct: 'CT', seal: 'シール', n_w: '正味', g_w: '総重量(=正味)', t_w: '風袋', bales: 'ベール', type: 'タイプ', form: '形態' };
  function compassCols() { return C01.compass.FIELDS.map(function (f) { return f[0]; }).concat((C01.COMPASS || {}).form_bales ? ['form'] : []); }
  function ivById(ivNo) { return ((S.jik && S.jik.ivs) || []).filter(function (x) { return x.iv_no === ivNo; })[0] || null; }
  function compassInput(iv) {
    var ov = overlay();
    return iv.rows.map(function (r) {
      var x = statusOf(r, iv, ov);
      var tk = r.input_frozen && ov.take && ov.take[r.container_id] ? ov.take[r.container_id].d : null;     /* v0.3.52 (R10W · #307): 「新しい値でCompass再入力」 */
      var v = function (f) { return x.human[f] ? x.human[f].value : tk && tk[f] ? tk[f].new : r[f]; };
      return { container_id: r.container_id, ct: v('ct'), seal: v('seal'), n_w: v('n_w'), t_w: v('t_w'), bales: v('bales'), status: x.st,
        packer: r.packer, plant: r.plant, item: r.item, ct_id: (tk && tk.slot ? tk.slot.new : r.slot_guid) || null };
    });
  }
  function closeModal() { var m = $('c01-modal'); if (m) { m.hidden = true; m.innerHTML = ''; } S.modal = null; }
  /* v0.3.74 (R12Y18 Part 1): keep = 同じ窓を描き直す時 — 本文のスクロール位置 · 押していた項目のフォーカスを戻す
     (通関書類送付 の確認窓 · Compass入力 の タイプ選択 で 選ぶたびに一番上へ戻っていた)。押していた項目が 作り直し中で押せない = 次の描き直しで戻す */
  function modalFocusKey(el) {
    if (!el || !el.attributes) return null;
    for (var i = 0; i < el.attributes.length; i++) {
      var at = el.attributes[i];
      if (at.name.indexOf('data-') === 0) return '[' + at.name + (at.value ? '="' + (window.CSS && CSS.escape ? CSS.escape(at.value) : at.value) + '"' : '') + ']';
    }
    return el.id ? '#' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) : null;
  }
  function showModal(html, cls, keep) {
    var m = $('c01-modal');
    var y = 0, fk = null;
    if (keep && !m.hidden) {
      var b0 = m.querySelector('.c01-mb, .c01-mbody');
      if (b0) y = b0.scrollTop;
      var ae = document.activeElement;
      fk = ae && ae !== document.body && m.contains(ae) ? modalFocusKey(ae) : S.modalFocus;
    }
    S.modalFocus = null;
    m.innerHTML = '<div class="c01-mbg" id="m-bg"></div><div class="c01-modal' + (cls ? ' ' + cls : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    m.hidden = false;
    $('m-bg').onclick = closeModal;
    m.querySelectorAll('[data-close]').forEach(function (el) { el.onclick = closeModal; });
    if (keep) {
      var b1 = m.querySelector('.c01-mb, .c01-mbody');
      if (b1 && y) b1.scrollTop = y;
      if (fk) {
        var fe = null;
        try { fe = m.querySelector(fk); } catch (e) { fe = null; }
        if (fe && !fe.disabled) { try { fe.focus({ preventScroll: true }); } catch (e) { /* 古いブラウザ */ } } else if (fe) S.modalFocus = fk;
      }
    }
  }
  /* ── v0.3.19 (R7T 決定 #190): Compass入力 = 実際に入力 (ログインした人の権限 · 試験運用中)。
     graph モード + C01.SEND.compass + C01.COMPASS.dvUrl の時だけ COMPASS (Dataverse) を職員トークンで GET → 比較表 → チェックした行だけ
     If-Match PATCH → もう一度 GET で確認 (js/compass.js Writer) → _actions に compass_done (前の値 · 後の値 · 誰 · いつ)。
     「元に戻す」 = その IV の最後の入力を 前の値 に戻す (今の値 = その時入れた値 の項目だけ · 他の人が変えた項目は戻さない)。
     警告のある行は最初チェックなし。失敗 (412 他の人が先に変更 · エラー · 読み直しが違う) は その行だけ赤 · 他の行は続ける。作業日は入れない。 ── */
  function compassLiveOn() {
    var C = C01.COMPASS || {};
    return graphMode() && !!(C01.SEND && C01.SEND.compass) && !!C.dvUrl && !!(window.LEENAI && LEENAI.auth && LEENAI.auth.token);
  }
  function dvFetch(url, opt) {
    return LEENAI.auth.token('dataverse').then(function (tok) {
      if (!tok) throw new Error('COMPASS のトークンがありません (再ログインしてください)');
      var o = Object.assign({ cache: 'no-store' }, opt || {});
      o.headers = Object.assign({ 'OData-MaxVersion': '4.0', 'OData-Version': '4.0' }, (opt && opt.headers) || {}, { Authorization: 'Bearer ' + tok });
      return fetch(url, o);
    });
  }
  function dvBase() { return String((C01.COMPASS || {}).dvUrl || '').replace(/\/$/, ''); }
  /* v0.3.65 (R12Y · #361): ブッキングの船社 (GET だけ · 表示名) — 45R を使う船社なら タイプ を選ばせる。読めない = null (選ばせる側) */
  function compassCarrier(iv) {
    var C = C01.COMPASS || {};
    if (C.type_mode !== 'fill_empty') return Promise.resolve({});
    return dvFetch(dvBase() + '/api/data/v9.2/cr49f_bookings(' + iv.booking_guid + ')?$select=_cr49f_carrier_id_value',
      { method: 'GET', headers: { Accept: 'application/json', Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (b) {
      var name = String(b['_cr49f_carrier_id_value' + '@' + 'OData.Community.Display.V1.FormattedValue'] || '').trim();
      var list = (C.type45rCarriers || []).map(function (x) { return String(x).toUpperCase(); });
      return { carrier: name, carrier45r: name ? list.indexOf(name.toUpperCase()) >= 0 : false };
    }).catch(function () { return { carrier: '', carrier45r: null }; });
  }
  function compassLive(iv) {
    var sel = 'crcf9_container_informationid,' + C01.compass.FIELDS.map(function (f) { return f[1]; }).join(',') + ',' + C01.compass.FORM_DV;
    var url = dvBase() + '/api/data/v9.2/crcf9_container_informations?$select=' + sel + '&$filter=' + encodeURIComponent('_crcf9_booking_id_value eq ' + iv.booking_guid);
    return dvFetch(url, { method: 'GET', headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('COMPASS を読めません (' + r.status + ')');
      return r.json();
    }).then(function (j) {
      var sl = {};
      (iv.slots || []).forEach(function (s) { if (s.slot_guid) sl[s.slot_guid] = s; });
      var cells = {};
      (j.value || []).forEach(function (r) {
        var s = sl[r.crcf9_container_informationid] || {};
        r._packer = s.packer || null; r._item = s.item || null; r._plant = s.plant || null;
        cells[r.crcf9_container_informationid] = r;
      });
      var dups = {};
      Object.keys(cells).forEach(function (g) {
        dups[g] = Object.keys(cells).filter(function (h) { return h !== g; }).map(function (h) { return C01.compass.normText(cells[h].crcf9_container_no); }).filter(Boolean);
      });
      return compassCarrier(iv).then(function (car) { return { cells: cells, dups: dups, live: true, carrier: car }; });
    });
  }
  /* v0.3.65 (R12Y · #361): 行ごとの タイプ の選ばせる理由 · 担当者が選んだ値 (S.modal.typePick) */
  function compassRows(iv, snap, picks) {
    var rows = compassInput(iv), C = C01.COMPASS || {};
    if (C.type_mode !== 'fill_empty') return rows;
    var cells = (snap && snap.cells) || {};
    rows.forEach(function (r) {
      var ot = [];
      Object.keys(cells).forEach(function (g) { var t = String((cells[g] || {}).crcf9_type || '').trim().toUpperCase(); if (g !== r.ct_id && t && ot.indexOf(t) < 0) ot.push(t); });
      r.type_hint = C01.compass.typeHint(r, { carrier: ((snap || {}).carrier || {}).carrier, carrier45r: ((snap || {}).carrier || {}).carrier45r, otherTypes: ot.sort() });
      if (picks && picks[r.container_id]) r.type_pick = picks[r.container_id];
    });
    return rows;
  }
  /* v0.3.50 (R10Q · #176): compass_done 記録の trial — C01.COMPASS.trialUntil (JST) まで true · その後 false */
  function compassTrial() { return C01.compass.trialAt(C01.COMPASS, Date.now()); }
  /* v0.3.99 (R12Y104 · #451): 想定重量 (ブッキング詳細) も実績に — C01.COMPASS.net_sync: true = 全員 · 'admin' = 管理者だけ (管理者の 1 IV 実入力試験まで) · false = しない */
  function compassNetOn() {
    var v = (C01.COMPASS || {}).net_sync;
    return v === true || (v === 'admin' && isAdmin());
  }
  function compassWriter() {
    return new C01.compass.Writer({ baseUrl: dvBase(), enabled: true, fetchFn: function (url, opt) { return dvFetch(url, opt); } });
  }
  /* その IV の Compass入力 記録 (エンジン反映済 + 自分の画面の未反映) — 新しい順 */
  function compassRecords(iv) {
    var xs = (iv.compass_input || []).map(function (x) { return { action_id: x.action_id, by: x.by, at: x.at, value: x.value || {} }; });
    (S.mine || []).forEach(function (m) {
      var a = m.action;
      if (a.action === 'compass_done' && a.iv === iv.iv_no && !xs.some(function (x) { return x.action_id === a.action_id; })) xs.push({ action_id: a.action_id, by: a.by, at: a.at, value: a.value || {} });
    });
    /* v0.3.68 (R12Y7): 同じ時刻 (秒) = 元に戻した記録 (undo_of) を新しい方に (確認 → すぐ取り消し で 入力済 が残らない) */
    return xs.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)) || ((b.value.undo_of === a.action_id) - (a.value.undo_of === b.action_id)); });
  }
  function compassIsDone(iv) {
    var last = compassRecords(iv)[0];
    return !!last && !last.value.undo_of;
  }
  function openCompass(ivNo, reuse) {
    var iv = ivById(ivNo);
    if (!iv) return;
    var prev = reuse && S.modal && S.modal.kind === 'compass' && S.modal.iv === ivNo ? S.modal : null;   /* v0.3.65: タイプを選んだ時 = 読み直さず描き直す */
    S.modal = { kind: 'compass', iv: ivNo, typePick: prev ? prev.typePick : {} };
    var live = prev ? prev.live : compassLiveOn();
    var getSnap = prev ? Promise.resolve(prev.snap) : live ? compassLive(iv).catch(function (e) { return { error: e.message }; })
      : S.src.getJson('compass_now/' + ivNo + '.json').then(function (snap) { return snap; }).catch(function () { return null; });
    getSnap.then(function (snap) {
      if (!S.modal || S.modal.iv !== ivNo) return;
      var html = '<div class="c01-mh"><b>Compass入力' + (live ? '' : ' — 比較表') + '</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv.bkg_no || '') + ' · CY ' + esc(md(iv.cy_cut)) + '</span>' +
        (live ? (compassTrial() && (C01.COMPASS || {}).badge !== false ? '<span class="c01-trial" data-trial>試験運用中</span>' : '')
          : '') +           /* v0.3.48 (R10B · #298): 比較表 だけの時の 試験表示 は出さない (入力しない動作は そのまま) */
        '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div>';
      if (!snap || snap.error) {
        html += '<div class="c01-mb"><p class="c01-err">' + (snap && snap.error ? esc(snap.error) : 'COMPASS の今の値がありません（ローカルプレビュー: compass_now/' + esc(ivNo) + '.json なし）') + '</p></div>';
        showModal(html);
        return;
      }
      var res = C01.compass.compareIv(ivNo, compassRows(iv, snap, S.modal.typePick), snap.cells || {}, snap.dups || {}, C01.COMPASS || null);
      S.modal.res = res; S.modal.live = live; S.modal.cells = snap.cells || {}; S.modal.snap = snap;
      S.modal.pick = {};
      res.rows.forEach(function (r) {
        if (!r.skip && Object.keys(r.patch).length) S.modal.pick[r.ct_id] = prev && prev.pick && prev.pick[r.ct_id] !== undefined ? prev.pick[r.ct_id] : r.warnings.length === 0;
      });
      if (prev) res.rows.forEach(function (r) { if (r.container_id && S.modal.typePick[r.container_id] && !r.skip && Object.keys(r.patch).length) S.modal.pick[r.ct_id] = true; });
      html += '<div class="c01-mb"><div class="c01-csum">' +
        '<span class="c01-cst SAME">同じ ' + res.count.cells.SAME + '</span><span class="c01-cst FILL">空欄→入力 ' + res.count.cells.FILL + '</span>' +
        (res.count.cells.PLAN !== undefined ? '<span class="c01-cst PLAN">予定値→入力 ' + res.count.cells.PLAN + '</span>' : '') +
        '<span class="c01-cst DIFF">違う値 ' + res.count.cells.DIFF + '</span><span class="c01-cst KEEP">値なし ' + res.count.cells.KEEP + '</span>' +
        (res.count.cells.NOINPUT !== undefined ? '<span class="c01-cst NOINPUT">タイプは入力しない</span>' : '') +
        (res.count.cells.KEEPNOW !== undefined ? '<span class="c01-cst KEEPNOW">値あり(そのまま) ' + res.count.cells.KEEPNOW + '</span>' : '') +
        (res.count.cells.CHOOSE ? '<span class="c01-cst CHOOSE" id="cmp-choose">タイプを選ぶ ' + res.count.cells.CHOOSE + '</span>' : '') +
        '<span class="t2">PATCH 対象 ' + res.count.patch_rows + '行 · 作業日は入れません</span></div>' +
        (res.all_ok ? '' : '<p class="c01-warnline" id="cmp-reason">' + esc(res.button.reason || '') + (live ? ' — 自動OK・確認済 の行だけ入力できます' : ' — 比較表だけ表示します') + '</p>') +
        '<table class="c01-ctable" id="compass-table"><thead><tr>' + (live ? '<th title="入力する行"><label class="c01-call" title="警告のない行を全て選ぶ（警告のある行は 1 行ずつ確認して選ぶ）"><input type="checkbox" id="compass-all"> 全て選択</label></th>' : '') + '<th>CT</th>' +
        compassCols().map(function (f) { return '<th>' + CF_LABEL[f] + '</th>'; }).join('') + '<th>警告・理由</th></tr></thead><tbody>';
      res.rows.forEach(function (r) {
        var can = !r.skip && Object.keys(r.patch).length > 0;
        html += '<tr data-crow="' + esc(r.container_id || '') + '"' + (r.ct_id ? ' data-ctid="' + esc(r.ct_id) + '"' : '') + '>' +
          (live ? '<td class="c01-cpick">' + (can ? '<input type="checkbox" data-cpick="' + esc(r.ct_id) + '"' + (S.modal.pick[r.ct_id] ? ' checked' : '') + ' title="' + (r.warnings.length ? '警告あり — 確認して入れる時だけチェック' : 'この行を入力') + '">' : '') + '</td>' : '') +
          '<td class="mono">' + esc(r.ct || '—') + '</td>';
        if (r.skip) {
          html += '<td colspan="' + compassCols().length + '" class="c01-skip">' + esc(SKIP_LABEL[r.skip] || r.skip) + '</td>';
        } else {
          r.cells.forEach(function (c) {
            if (c.state === 'CHOOSE') {      /* v0.3.65 (#361): 黄色 · 45GP / 45R / 42GP から選ぶ (選ぶまで入れない) */
              html += '<td class="c01-cell CHOOSE' + (c.in_patch ? ' in' : '') + '" title="' + esc(STATE_LABEL.CHOOSE + ' — ' + (c.hint || '')) + '" data-state="CHOOSE" data-field="' + c.field + '">' +
                '<div class="now">（空）</div><select data-tpick="' + esc(r.container_id || '') + '"><option value="">選ぶ</option>' +
                ((C01.COMPASS || {}).type_choices || ['45GP', '45R', '42GP']).map(function (t) { return '<option value="' + esc(t) + '"' + (c.put === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') +
                '</select><div class="t2 c01-thint">' + esc(c.hint || '') + '</div></td>';
              return;
            }
            html += '<td class="c01-cell ' + c.state + (c.in_patch ? ' in' : '') + '" title="' + esc(STATE_LABEL[c.state]) + '" data-state="' + c.state + '" data-field="' + c.field + '">' +
              (c.state === 'NOINPUT' ? '<div class="now">' + esc(c.now == null ? '（空）' : c.now) + '</div><div class="t2">入力しない</div>' :
              '<div class="now">' + (c.state === 'PLAN' ? '<span class="t2">予定 </span>' : '') + esc(c.now == null ? '（空）' : c.now) + '</div>' + (c.state === 'SAME' || c.state === 'KEEP' ? '' : '<div class="put">→ ' + esc(c.put == null ? '' : c.put) + '</div>')) + '</td>';
          });
        }
        html += '<td>' + r.warnings.map(function (w) { return '<span class="c01-wchip" data-warn="' + w + '">' + esc(WARN_LABEL[w] || w) + '</span>'; }).join('') +
          '<span class="c01-cres" data-cres="' + esc(r.ct_id || '') + '"></span></td></tr>';
      });
      html += '</tbody></table>' + (live && compassNetOn() ? '<p class="c01-netline t2" id="compass-net">想定重量 (ブッキング詳細) も実績に更新します（入力した行の明細 · N/W 合計 ÷ 1000）</p>' : '') +
        '<details class="c01-patch"><summary>PATCH 本文' + (live ? '' : '（送りません）') + '</summary><pre id="compass-patch">' +
        esc(JSON.stringify(res.patches, null, 1)) + '</pre></details>';
      var recs = live ? compassRecords(iv) : [];
      var last = recs[0];
      if (recs.length) {
        html += '<div class="c01-chist" id="compass-hist"><b>入力の記録</b>' + recs.slice(0, 5).map(function (x) {
          return '<div>' + esc(String(x.at || '').slice(5, 16).replace('T', ' ')) + ' · ' + esc(staffName(x.by)) + ' · ' + (x.value.verify_only ? (x.value.undo_of ? '一致の確認を取り消した' : 'COMPASS と一致を確認 ' + ((x.value.checked || []).length) + '行') : (x.value.undo_of ? '元に戻した ' : '入力 ') +
            ((x.value.cells || []).length) + '行') + (x.value.failed && x.value.failed.length ? ' · 失敗 ' + x.value.failed.length + '行' : '') +
            ((x.value.booking_detail || []).length ? ' · ' + esc(C01.compass.netText(x.value.booking_detail)) : '') + '</div>';   /* v0.3.99 (R12Y104) */
        }).join('') + '</div>';
      }
      html += '</div><div class="c01-mf">';
      /* v0.3.68 (R12Y7 · #367 Part 0): 全部 COMPASS と同じ (PATCH 0 · 警告 0 · 違い 0) で 入力済 の記録が無い = 「COMPASS と一致を確認（入力済にする）」 */
      var vp = live && !compassIsDone(iv) ? C01.compass.verifyPlan(res) : { ok: false };
      S.modal.verify = vp.ok ? vp : null;
      if (live) {
        html += '<span class="t2">' + (vp.ok ? 'COMPASS の値は 実況表と全部同じです（入力する値なし）— 確認すると 入力済 になり 行が固定されます · 確認する人 = ' + esc((S.me && S.me.name) || '')
          : 'チェックした行を COMPASS に入力（If-Match → もう一度読んで確認 → 記録）· 入力する人 = ' + esc((S.me && S.me.name) || '')) + '</span><span class="c01-flex"></span>' +
          (last && !last.value.undo_of && ((last.value.cells || []).length || last.value.verify_only) ? '<button id="compass-undo" class="c01-btn-ghost2" title="' + (last.value.verify_only ? 'この IV の 一致の確認 を取り消します（COMPASS は変えません）' : 'この IV の最後の入力を 前の値 に戻します') + '">元に戻す</button>' : '') +
          (vp.ok ? '<button id="compass-verify" class="c01-btn-pri" data-cverify>COMPASS と一致を確認（入力済にする）</button>'
            : '<button id="compass-send" class="c01-btn-pri">Compass に入力 (<span id="compass-n">0</span>行)</button>');
      } else {
        html += '<span class="t2">If-Match (etag) 付きで入力 → もう一度読んで確認 → compass_done を記録（R7 以降・職員ログイン）</span><span class="c01-flex"></span>' +
          '<button id="compass-send" class="c01-btn-pri" disabled aria-disabled="true" title="R6 はローカル DRY">DRY — 送信しません</button>';
      }
      html += '</div>';
      showModal(html, 'c01-compass', !!prev);              /* v0.3.74 (R12Y18 Part 1): タイプを選んで描き直す時 = スクロール位置 · フォーカスそのまま */
      if (!live) return;
      if (vp.ok) {
        $('compass-verify').onclick = function () { compassVerify(ivNo); };
        if ($('compass-undo')) $('compass-undo').onclick = function () { compassUndo(ivNo, last); };
        return;
      }
      var upd = function () {
        var n = Object.keys(S.modal.pick).filter(function (k) { return S.modal.pick[k]; }).length;
        $('compass-n').textContent = n;
        var b = $('compass-send'); b.disabled = n === 0 || !!S.modal.busy; b.setAttribute('aria-disabled', b.disabled ? 'true' : 'false');
      };
      document.querySelectorAll('[data-cpick]').forEach(function (el) {
        el.onchange = function () { S.modal.pick[el.getAttribute('data-cpick')] = el.checked; upd(); };
      });
      document.querySelectorAll('[data-tpick]').forEach(function (el) {      /* v0.3.65: タイプを選ぶ → 比較を作り直す (COMPASS は読み直さない) */
        el.onchange = function () { var k = el.getAttribute('data-tpick'); if (el.value) S.modal.typePick[k] = el.value; else delete S.modal.typePick[k]; openCompass(ivNo, true); };
      });
      /* v0.3.24 (R7X Part D-3): 全て選択 = 警告のない行だけ (CT が別の枠にもある · COMPASS に別の値 (予定値でない) 等の行は外す — 1 行ずつ確認) */
      var noWarn = {};
      res.rows.forEach(function (r) { if (!r.skip && Object.keys(r.patch).length && !r.warnings.length) noWarn[r.ct_id] = 1; });
      if ($('compass-all')) $('compass-all').onchange = function () {
        var on = $('compass-all').checked;
        document.querySelectorAll('[data-cpick]').forEach(function (el) {
          var id = el.getAttribute('data-cpick');
          if (noWarn[id]) { el.checked = on; S.modal.pick[id] = on; }
        });
        upd();
      };
      $('compass-send').onclick = function () { compassSend(ivNo); };
      if ($('compass-undo')) $('compass-undo').onclick = function () { compassUndo(ivNo, last); };
      upd();
    });
  }
  function cres(ctId, text, cls) {
    var el = document.querySelector('[data-cres="' + (window.CSS && CSS.escape ? CSS.escape(ctId) : ctId) + '"]');
    if (el) { el.textContent = text; el.className = 'c01-cres ' + (cls || ''); }
  }
  var CRES_LABEL = { OK: '入力済 ✓', PRECONDITION_FAILED: '他の人が先に変更 — 入力していません', REREAD_DIFF: '読み直した値が違う — 確認してください', ERROR: 'エラー — 入力できませんでした' };
  function compassSend(ivNo) {
    var m = S.modal;
    if (!m || m.kind !== 'compass' || !m.live || m.busy) return;
    var pick = m.res.patches.filter(function (p) { return m.pick[p.ct_id]; });
    if (!pick.length) return;
    var netOn = compassNetOn();
    if (!window.confirm('COMPASS に ' + pick.length + ' 行を入力します（' + ((S.me && S.me.name) || '') + '）。' +
      (netOn ? '\n想定重量 (ブッキング詳細) も実績に更新します（N/W 合計 ÷ 1000 · COMPASS 画面の 「保存」 と同じ）。' : '') + 'よろしいですか？')) return;
    m.busy = true;
    $('compass-send').disabled = true;
    var w = compassWriter(), results = [], chain = Promise.resolve();
    pick.forEach(function (p) {
      chain = chain.then(function () {
        cres(p.ct_id, '入力中…', '');
        return w.apply(p).catch(function (e) { return { result: 'ERROR', ct_id: p.ct_id, error: e.message }; }).then(function (r) {
          results.push(r);
          cres(p.ct_id, (CRES_LABEL[r.result] || r.result) + (r.error ? ' (' + r.error + ')' : ''), r.result === 'OK' ? 'ok' : 'ng');
        });
      });
    });
    chain.then(function () {
      var ok = results.filter(function (r) { return r.result === 'OK'; });
      var bad = results.filter(function (r) { return r.result !== 'OK'; }).map(function (r) { return { ct_id: r.ct_id, result: r.result, error: r.error || null }; });
      if (!ok.length && !bad.length) return;
      var a = C01.compass.compassDoneAction(actionId(), ivNo, S.me.email, jstNow(), ok.map(function (r) { return r.cell; }));
      a.value.failed = bad;
      a.value.trial = compassTrial();               /* v0.3.50 (R10Q · #176): trialUntil (JST) から false */
      var ivx = ivById(ivNo);
      /* v0.3.99 (R12Y104 · #451): 想定重量 — 失敗しても コンテナの入力は成功のまま (記録 booking_detail · 黄色の 1 行) */
      var nt = netOn && ok.length ? w.syncNet(results).catch(function (e) { return [{ id: null, result: 'ERROR', before: null, after: null, skip_reason: 'ERROR', error: e.message }]; })
        .then(function (recs) { a.value.booking_detail = recs; }) : Promise.resolve();
      var ft = (C01.COMPASS || {}).form_bales && ivx && ok.length ? compassLive(ivx).then(function (sn) { a.value.formtype_blank = C01.compass.formTypeBlank(sn.cells); }, function () { a.value.formtype_blank = null; })
        : Promise.resolve();                         /* v0.3.65 (#361): 入力の後 形態 · タイプ が空欄の枠 (通関書類送付 の条件) */
      return nt.then(function () { return ft; }).then(function () { return ok.length ? writeAction(a) : null; }).then(function () {
        m.busy = false;
        var ntx = C01.compass.netText(a.value.booking_detail || []);
        var nwarn = (a.value.booking_detail || []).some(function (r) { return r.result !== 'OK' && r.result !== 'SAME'; });
        if (ntx && $('compass-net')) { $('compass-net').textContent = ntx; $('compass-net').className = 'c01-netline ' + (nwarn ? 'c01-warnline' : 't2'); }
        toast('COMPASS 入力: 成功 ' + ok.length + '行' + (bad.length ? ' · 失敗 ' + bad.length + '行（赤の行）' : '') + (ntx ? ' · ' + ntx : ''), bad.length || nwarn ? 'warn' : 'success');
        if (!bad.length && !nwarn) { closeModal(); render(); } else if (!bad.length && $('compass-send')) $('compass-send').disabled = true;   /* 想定重量 だけ黄色 = 窓を残して読ませる (入力は済み · もう一度押さない) */
      });
    }).catch(function (e) { m.busy = false; toast('COMPASS 入力: ' + e.message, 'error'); });
  }
  /* v0.3.68 (R12Y7 · #367 Part 0): COMPASS と一致を確認 = PATCH なし · compass_done (cells [] · verify_only · checked · その時 GET した値の sha · 押した人) */
  function compassVerify(ivNo) {
    var m = S.modal;
    if (!m || m.kind !== 'compass' || !m.live || m.busy || !m.verify) return;
    var checked = m.verify.checked;
    if (!window.confirm('COMPASS の値は 実況表と全部同じです（' + checked.length + ' 行）。COMPASS は変えずに 入力済 にします（' + ((S.me && S.me.name) || '') + '）。よろしいですか？')) return;
    m.busy = true;
    $('compass-verify').disabled = true;
    var ivx = ivById(ivNo);
    C01.compass.shaText(JSON.stringify(checked)).then(function (sha) {
      var a = C01.compass.verifyAction(actionId(), ivNo, S.me.email, jstNow(), checked, sha);
      a.value.trial = compassTrial();
      if ((C01.COMPASS || {}).form_bales && ivx) a.value.formtype_blank = C01.compass.formTypeBlank(m.cells || {});   /* #361: 通関書類送付 の条件 (読んだ値のまま) */
      return writeAction(a);
    }).then(function () {
      m.busy = false;
      toast('COMPASS と一致を確認しました — ' + ivNo + ' 入力済', 'success');
      closeModal(); render();
    }).catch(function (e) { m.busy = false; toast('一致の確認: ' + e.message, 'error'); });
  }
  function compassUndo(ivNo, last) {
    var m = S.modal;
    if (!m || m.busy || !last) return;
    if (last.value.verify_only) {                    /* v0.3.68: 一致の確認 の取り消し = 記録だけ (COMPASS は変えない) */
      if (!window.confirm('この IV の 一致の確認 (' + staffName(last.by) + ') を取り消します（COMPASS は変えません）。よろしいですか？')) return;
      m.busy = true;
      var u = C01.compass.compassDoneAction(actionId(), ivNo, S.me.email, jstNow(), []);
      u.value.verify_only = true; u.value.undo_of = last.action_id;
      writeAction(u).then(function () { m.busy = false; toast('一致の確認を取り消しました', 'success'); closeModal(); render(); },
        function (e) { m.busy = false; toast('元に戻す: ' + e.message, 'error'); });
      return;
    }
    var cells = last.value.cells || [];
    var netRecs = (last.value.booking_detail || []).filter(function (r) { return r && r.id && r.result === 'OK'; });   /* v0.3.99 (R12Y104): 入れた 想定重量 */
    if (!window.confirm('この IV の最後の入力 (' + cells.length + '行 · ' + staffName(last.by) + ') を 前の値 に戻します。' +
      (netRecs.length ? '\n想定重量 (ブッキング詳細) も前の値に戻します（' + netRecs.length + ' 件）。' : '') + 'よろしいですか？')) return;
    m.busy = true;
    var w = compassWriter(), done = [], bad = [], chain = Promise.resolve();
    var names = {};
    C01.compass.FIELDS.forEach(function (f) { names[f[1]] = f[0]; });
    cells.forEach(function (c) {
      chain = chain.then(function () {
        return w.getCell(c.ct_id).then(function (now) {
          if (!now) { bad.push({ ct_id: c.ct_id, result: 'ERROR', error: 'GET 失敗' }); return; }
          var body = {}, clearForm = false, FD = C01.compass.FORM_DV;
          Object.keys(c.after || {}).forEach(function (dv) {
            if (dv === FD) {                         /* v0.3.65 (#361): 形態 (Lookup) — 今 = 入れた BALES の時だけ · 前が空 = 参照を外す (DELETE $ref) */
              if (String(now[FD] || '').toLowerCase() === String(c.after[FD] || '').toLowerCase()) {
                if (c.before && c.before[FD]) body[C01.compass.FORM_BIND] = C01.compass.formBind(c.before[FD]); else clearForm = true;
              }
              return;
            }
            var f = names[dv];
            if (C01.compass.nowValue(f, now[dv]) === C01.compass.nowValue(f, c.after[dv])) body[dv] = c.before ? c.before[dv] : null;   /* 今 = 入れた値 の項目だけ戻す */
          });
          if (!Object.keys(body).length && !clearForm) { bad.push({ ct_id: c.ct_id, result: 'CHANGED', error: '他の値に変わっています — 戻しません' }); return; }
          var cell = { ct_id: c.ct_id, fields: [], before: {}, after: {} };
          var merge = function (r) { r.cell.fields.forEach(function (k) { if (cell.fields.indexOf(k) < 0) cell.fields.push(k); }); Object.assign(cell.before, r.cell.before); Object.assign(cell.after, r.cell.after); };
          var p1 = Object.keys(body).length ? w.apply({ ct_id: c.ct_id, if_match: now['@odata.etag'] || null, body: body }) : Promise.resolve(null);
          return p1.then(function (r) {
            if (r && r.result !== 'OK') return r;
            if (r) merge(r);
            return clearForm ? w.clearForm(c.ct_id).then(function (r2) { if (r2.result === 'OK') merge(r2); return r2; }) : r;
          }).then(function (r) {
            if (r.result === 'OK') { cell.fields.sort(); done.push(cell); } else bad.push({ ct_id: c.ct_id, result: r.result, error: r.error || null });
          });
        }).catch(function (e) { bad.push({ ct_id: c.ct_id, result: 'ERROR', error: e.message }); });
      });
    });
    var netBack = null;
    chain.then(function () {
      /* v0.3.99 (R12Y104): コンテナを戻した後 想定重量 も before へ (今 = 入れた値 の時だけ) */
      return netRecs.length ? w.restoreNet(netRecs).then(function (x) { netBack = x; }, function (e) { netBack = [{ id: null, result: 'ERROR', before: null, after: null, skip_reason: 'ERROR', error: e.message }]; }) : null;
    }).then(function () {
      var a = C01.compass.compassDoneAction(actionId(), ivNo, S.me.email, jstNow(), done);
      a.value.undo_of = last.action_id;
      a.value.failed = bad;
      if (netBack) a.value.booking_detail = netBack;
      var nbad = (netBack || []).filter(function (r) { return r.result !== 'OK'; }).length;
      return (done.length ? writeAction(a) : Promise.resolve()).then(function () {   /* 戻せた行が 0 = 記録しない (エンジン schema: cells 1 行以上) */
        m.busy = false;
        toast('元に戻しました: ' + done.length + '行' + (bad.length ? ' · 戻せなかった ' + bad.length + '行' : '') +
          (netBack ? ' · 想定重量 ' + (netBack.length - nbad) + ' 件戻した' + (nbad ? ' · 戻せなかった ' + nbad + ' 件' : '') : ''), bad.length || nbad ? 'warn' : 'success');
        closeModal(); render();
      });
    }).catch(function (e) { m.busy = false; toast('元に戻す: ' + e.message, 'error'); });
  }
  /* ── v0.2.0 催促 プレビュー窓 (設計 §7 · 決定 #97) — 下書きだけ。送信は無効「下書きのみ」 ── */
  /* ── #109 行の情報表示 · スロット変更 (全職員 · 入れ替え確認 · _actions に 誰・いつ・前→後 · 元に戻す) ── */
  var INFO_TEXT = { CT_CHECKDIGIT_OVERRIDE: 'チェックディジット不一致を確認して保存（確認済 · 自動OK にしない）',
    AI_GROUP_DIFF: 'AI 区分が異なる — 写真はフォルダ · ファイル名 · 業者ルールでまとめました（AI の写真の区分とは違います · 情報だけ）',
    INPUT_REBOOK: 'IV変更 · 新しい枠は Compass 未入力 → Compass入力 をもう一度してください（ブッキングの IV 番号が変わり、Compass入力 の固定を外して 新しい枠に置きました · 値はそのまま · 情報だけ）',   /* v0.3.82 (R12Y53 · D-223 (가) 受け側) */
    AUTO_SENDER: '自動推薦発信者（人確認）— 自動推薦（仮登録）の送信元 または 「登録しない」 にした送信元の書類 · 写真がある行です。確認・入力 の 「発信者未登録」 で 業者本人 か確かめてください（それまで 自動OK にしません）' };
  function rebookRow(r) { return ((r && r.info) || []).indexOf('INPUT_REBOOK') >= 0; }
  C01.rebookRow = rebookRow;
  function canSlotChange() {
    var R = C01.RULES || {};
    if (R.slotChange === 'all') return true;
    return !!(S.me && (R.adminUsers || []).indexOf(S.me.email) >= 0);
  }
  /* v0.3.124 (R12Y191U26B Part 0-6): 枠変更 の記録 (IV|CT) を 「いまの枠」 に使うのは エンジンがその記録をこの行に付けた時 (r.slot_change.action_id が同じ) か
     まだエンジンが読んでいない新しい記録 (meta.generated_at の 15 分前より後) だけ。それ以外 (前の行 = 書類だけの行 に付いた記録 · 付かなかった記録) は
     エンジンの行の枠 (r.slot_guid) — 付いていない枠が 「いまの枠」 になって選べなくなるのを防ぐ。 */
  var SLOT_PENDING_MS = 15 * 60 * 1000;
  function slotAct(iv, r, ov) {
    var a = ov.bySlot[iv.iv_no + '|' + r.ct];
    if (!a) return null;
    if (r.slot_change && r.slot_change.action_id === a.action_id) return a;
    var gen = S.meta && S.meta.generated_at ? Date.parse(S.meta.generated_at) : NaN;
    var at = Date.parse(a.at || '');
    if (isNaN(gen) || isNaN(at) || at > gen - SLOT_PENDING_MS) return a;
    return null;
  }
  C01.slotAct = slotAct;
  function slotOf(iv, r, ov) { var a = slotAct(iv, r, ov); return a ? a.value.slot_guid : (r.slot_guid || null); }
  function slotLabel(iv, guid) {
    var ss = iv.slots || [];
    for (var i = 0; i < ss.length; i++) {
      if (ss[i].slot_guid === guid) return '枠' + (i + 1) + ' · ' + [ss[i].packer, ss[i].plant, ss[i].item, ss[i].type].filter(Boolean).join(' ');
    }
    return guid ? '（一覧にない枠）' : '（枠なし）';
  }
  function slotInfo(iv, r, ov) {
    var a = slotAct(iv, r, ov);
    var carried = !!(r.slot_change && r.slot_change.carried);
    if (a) return { action_id: a.action_id, by: a.by, at: a.at, before: a.value.slot_before || null, after: a.value.slot_guid, swap_ct: a.value.swap_ct || null, carried: carried };
    return r.slot_change || null;
  }
  function staffName(email) { var s = staffList().filter(function (x) { return x.email === email; })[0]; return s ? (s.name || s.code) : (email || ''); }
  function slotInfoText(iv, si) {
    return 'スロット変更 · ' + staffName(si.by) + ' · ' + String(si.at || '').slice(0, 16).replace('T', ' ') + ' · ' + slotLabel(iv, si.before) + ' → ' + slotLabel(iv, si.after) +
      (si.swap_ct ? ' · 入れ替え ' + si.swap_ct : '') + (si.carried ? ' · 前の行での枠変更を引き継ぎ' : '');
  }
  function c2(v, t) { return '<td class="c-wrap"><span class="c01-clamp" title="' + esc(t !== undefined ? t : (v || '')) + '">' + esc(v || '') + '</span></td>'; }
  function c1(v, cls, t) { return '<td class="c-cut' + (cls ? ' ' + cls : '') + '" title="' + esc(t !== undefined ? t : (v || '')) + '">' + esc(v || '') + '</td>'; }
  /* v0.3.7 (R7D Part U-1): 行の 品目 · 条件 · 圧縮業者 · Plant — IV の候補枠を「・」で全部つなげない。
     枠に割り当て済み = その枠 (slot_guid) の値 1 つ · 未割り当て = コンテナの値 → 候補枠の値が 1 種類ならそれ → それ以外「—」(マウスで候補一覧) */
  function slotOfRow(iv, r) {
    var ss = (iv && iv.slots) || [], g = r && r.slot_guid;
    if (!g) return null;
    for (var i = 0; i < ss.length; i++) if (ss[i].slot_guid === g) return ss[i];
    return null;
  }
  function rowVal(iv, r, key) {
    var s = slotOfRow(iv, r);
    var own = r ? r[key] : null;
    if (key === 'packer' && own) return { v: own, t: own };              /* 圧縮業者 = エンジンのコンテナ値が先 (rowKey と同じ) */
    /* v0.3.24 (R7X Part C · 형님 16:5x): 枠が決まった行 = その枠の値だけ (枠に無ければ 行の値 · どちらも無ければ空欄) — IV の他の枠の値で埋めない */
    if (s) { var sv = s[key] || own || ''; return { v: sv, t: sv }; }
    if (own) return { v: own, t: own };
    var u = [];
    ((iv && iv.slots) || []).forEach(function (x) { if (x[key] && u.indexOf(x[key]) < 0) u.push(x[key]); });
    if (u.length) return { v: '—', t: '枠が未定 · 候補: ' + u.join(' / ') };   /* 候補が 1 つでも埋めない (枠が決まってから) */
    var f = (iv && iv[key]) || '';
    return f ? { v: '—', t: '枠が未定 · 候補: ' + String(f).split('・').join(' / ') } : { v: '', t: '' };
  }
  var ACT_MARK = '<!--c01-acts-->';
  function qAiDiff(q, iv) {
    var row = iv && q.container_id ? (iv.rows || []).filter(function (r) { return r.container_id === q.container_id; })[0] : null;
    return !!(row && (row.info || []).indexOf('AI_GROUP_DIFF') >= 0);
  }
  function qPackerPlant(q, iv) {
    var row = q.container_id ? (iv.rows || []).filter(function (r) { return r.container_id === q.container_id; })[0] : null;
    return rowVal(iv, row, 'packer').v + ' ' + rowVal(iv, row, 'plant').v;
  }
  function cv(o, one, cls) { return one ? c1(o.v, cls, o.t) : c2(o.v, o.t); }
  /* ── v0.3.15 (R7N Part G-4): 値の 「修正」 (✎) — 写真だけで決まった値 (写真のみ) も含め すべての値の欄。
     保存 = _actions manual_input (source 手入力) → エンジンが human_value に入れる (決定 #109: 人の値が優先)。
     queue_id = この行 · 項目から作る 16 桁 (queue に無い id → エンジンは IV + CT で行を探す · apply.py container_by)。
     すでに人の値がある欄 = エンジンは先に入った人の値を残す (apply.py: 同じ行 · 項目の human_value が先勝ち) → ここでは押せない (理由を表示) */
  var EDIT_FIELDS = ['ct', 'seal', 'n_w', 't_w', 'bales', 'work_date'];
  /* v0.3.23 (R7W Part A · 형님 15:3x): 自動OK · 確認済 の行も 修正 (警告 1 回 → 修正フォーム) · 人の値があっても新しい値 (mode edit) · 元に戻す */
  function valueEditOn() { return !!(C01.RULES || {}).valueEdit; }
  function okEditConfirm(iv, r, st) {
    var cdone = compassIsDone(iv);
    var html = '<h3>この行は ' + esc(st) + ' です</h3>' +
      '<p>値を変えると <b>確認済（手入力）</b>に変わり、記録されます。修正しますか？</p>' +
      (cdone ? '<p class="c01-warn2">COMPASS には入力済み — 修正後に Compass入力 をもう一度</p>' : '') +
      '<p class="t2 mono">' + esc((r.ct || '（CT 不明）') + ' · ' + iv.iv_no) + '</p>' +
      '<div class="c01-mbtns"><button class="c01-btn-pri" id="okedit-go">修正する</button><button class="c01-btn-ghost2" data-close>やめる</button></div>';
    showModal(html, 'c01-modal-okedit');
    $('okedit-go').onclick = function () { closeModal(); S.sel = rowKey(iv, r); S.editRow = rowKey(iv, r); S.picks = {}; S.panelInput = ''; render(); };
  }
  /* v0.3.24 (R7X Part A · 형님 17:1x): 再確認 の行 = 「このまま確認（OK）」 — 値は変えずに 確認済 (今の値で confirm_value · queue_id = その項目 ·
     元に戻す = 各項目の 「元に戻す」)。空欄 · CT 不明 · 他の種類の項目が残っている時は できない理由を出す */
  var KEEP_SRC = { '搬入票': 1, '写真': 1, 'Excel': 1 };
  /* v0.3.71 (R12Y11): action の出所 = エンジン meta.sources.action (エンジンが受け取る出所の名前 · 一か所) · 無い (古いエンジン) = KEEP_SRC (0.3.70 のまま) ·
     手入力 は いつも 可 · 名前に無い出所 (業者フォルダ名 · 配送報告書（参考…） など) = 呼ぶ側で 手入力 */
  function actSrcOk(s) {
    if (s === '手入力') return true;
    var a = S.meta && S.meta.sources && S.meta.sources.action;
    return Array.isArray(a) && a.length ? a.indexOf(s) >= 0 : !!KEEP_SRC[s];
  }
  C01.actSrc = function (s) { return actSrcOk(s) ? s : '手入力'; };
  /* v0.3.72 (R12Y12 0-A): エンジン meta.sources.action がある時 — 値のある出所のうち 一覧にあるもの (先頭) · 一覧に無い出所 (業者フォルダ名 など) にしか
     値が無い = 手入力 (人の値 · 「搬入票」 と書かない) · 値の出所が分からない = 搬入票 (0.3.71 のまま)。一覧が無い (古いエンジン) = 0.3.71 のまま */
  function keepSrc(q, fd, val) {
    var a = S.meta && S.meta.sources && S.meta.sources.action;
    var hasList = Array.isArray(a) && a.length > 0;
    var hit = [];
    Object.keys((q && q.values) || {}).forEach(function (k) { if ((q.values[k] || []).some(function (v) { return String(v) === String(val); })) hit.push(k); });
    if (!hit.length) (((q && q.field_sources) || {})[fd] || []).forEach(function (x) { if (x.agree && (hasList || !hit.length)) hit.push(x.src); });
    if (!hasList) {
      var s0 = hit[0] || null;
      return (s0 && s0 !== '手入力' && actSrcOk(s0)) ? s0 : '搬入票';
    }
    var ok = hit.filter(function (s) { return s && s !== '手入力' && actSrcOk(s); });
    if (ok.length) return ok[0];
    return hit.some(function (s) { return s && s !== '手入力'; }) ? '手入力' : '搬入票';
  }
  C01.keepSrc = keepSrc;
  function keepPlan(iv, r, ov) {
    var x = statusOf(r, iv, ov), acts = [], block = [];
    var cur = function (fd) { return x.human[fd] ? x.human[fd].value : r[fd]; };
    var open = qItems().filter(function (q) { return q.container_id === r.container_id && !queueState(q, ov).done; });
    var ctq = function (q, qid) {
      var v = cur('ct');
      if (!v) { block.push('CT が分かりません — 先に CT を確認してください'); return; }
      acts.push({ iv: iv.iv_no, ct: r.ct, field: 'ct', value: String(v), source: q ? keepSrc(q, 'ct', v) : (r.photos ? '写真' : '搬入票'), queue_id: qid });
    };
    /* v0.3.93 (R12Y81U1 · #423): 残りの項目 (エンジン 値の確認 fields_left · 無い = 行の need_fields) を 1 項目ずつ confirm_value。
       人の値がある項目は送らない (CT だけ送ると 先の人の値に負けて superseded · 残りが永久に埋まらなかった)。
       値 = カードの final (無ければ 行の値)。queue_id = 最初の 1 項目だけ カード · ほかは 項目ごと (エンジンは 同じ queue_id の 2 つ目を superseded にする) */
    var leftq = function (q) {
      var fl = q && (q.fields_left || []).length ? q.fields_left : (r.need_fields || []);
      var fq = q || qItems().filter(function (y) { return y.container_id === r.container_id && y.field_sources; })[0] || null;
      var first = !!q;
      fl.forEach(function (fd) {
        if (x.human[fd]) return;
        var fv = q && q.final ? q.final[fd] : null;
        var v = fv != null && fv !== '' ? fv : r[fd];
        if (v == null || v === '') { block.push(FIELD_LABEL[fd] + ' が空欄 — ✎ 修正で入力してください'); return; }
        if (fd === 'ct') v = String(v);
        acts.push({ iv: iv.iv_no, ct: r.ct, field: fd, value: v, source: fq ? keepSrc(fq, fd, v) : (fd === 'ct' && r.photos ? '写真' : '搬入票'), queue_id: first ? q.queue_id : editQid(r, fd) });
        first = false;
      });
    };
    var needLeft = (r.need_fields || []).filter(function (fd) { return !x.human[fd]; });
    open.forEach(function (q) {
      if (q.kind === '値の違い' && q.field) {
        var v = cur(q.field);
        if (v == null || v === '') { block.push(FIELD_LABEL[q.field] + ' が空欄 — 値を選ぶか入力してください'); return; }
        acts.push({ iv: iv.iv_no, ct: r.ct, field: q.field, value: v, source: keepSrc(q, q.field, v), queue_id: q.queue_id });
      } else if (q.kind === '手入力') block.push(FIELD_LABEL[q.field] + ' が空欄 — 原本を見て ✎ 修正で入力してください');
      else if (q.kind === '写真のCT') block.push('写真の CT が分かりません — 確認・入力 で選んでください');
      else if (q.kind === VCHK && (q.fields_left || []).length) leftq(q);
      else if (q.kind === PHOTO_SET || q.kind === VCHK) ctq(q, q.queue_id);
      else block.push(kindLabel(q.kind) + ' を先に処理してください');
    });
    if (!open.length) { if (needLeft.length) leftq(null); else ctq(null, editQid(r, 'ct')); }
    return { acts: acts, block: block };
  }
  /* v0.3.93 (R12Y81U1 · #423): 値の確認 (fields_left) = 「確認する」 で確認する項目を 値 · 出典 と一緒に表で (人の値がある項目は 「確認済」)。
     シール + 理由 SEAL_FORMAT = シールの段を 橙 + 理由の文 */
  function vchkLeftHtml(q, iv, r, ov) {
    var fl = q.fields_left || [];
    if (!fl.length) return '';
    var x = statusOf(r, iv, ov), fst = q.field_source_text || {};
    var sf = (q.reason_codes || r.reasons || []).indexOf('SEAL_FORMAT') >= 0;
    return '<table class="c01-vleft" data-vleft="' + esc(fl.join(',')) + '"><thead><tr><th colspan="3">「確認する」 で確認する項目 ' + fl.length + '</th></tr></thead><tbody>' +
      fl.map(function (fd) {
        var h = x.human[fd], fv = q.final ? q.final[fd] : null, v = h ? h.value : (fv != null && fv !== '' ? fv : r[fd]);
        var warn = fd === 'seal' && sf && !h;
        return '<tr data-vlf="' + fd + '"' + (warn ? ' class="w" data-sealfmt' : '') + '><th>' + FIELD_LABEL[fd] + '</th><td class="mono">' + (v == null || v === '' ? '<span class="t2">—</span>' : num(v)) + '</td><td class="t2">' +
          (h ? '確認済（' + esc(staffName(h.by)) + '）' : esc(fst[fd] || '')) +
          (warn ? '<br><span class="c01-vlw">' + esc(REASON_TEXT.SEAL_FORMAT[0] + REASON_TEXT.SEAL_FORMAT[1]) + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function keepRow(iv, r, after) {
    if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
    var pl = keepPlan(iv, r, overlay());
    if (pl.block.length || !pl.acts.length) { toast('このままでは確認できません: ' + (pl.block[0] || '確認する項目がありません'), 'warn'); return; }
    var vals = EDIT_FIELDS.map(function (fd) { var v = statusOf(r, iv, overlay()).human[fd]; v = v ? v.value : r[fd]; return FIELD_SHORT[fd] + ' ' + (v == null || v === '' ? '—' : (typeof v === 'number' ? v.toLocaleString('en-US') : v)); });
    var html = '<h3>このまま確認（OK）</h3><p>値を変えずに <b>確認済</b> にします（記録されます · 各項目の 「元に戻す」 で戻せます）。</p>' +
      '<p class="t2 mono">' + esc((r.ct || '（CT 不明）') + ' · ' + iv.iv_no) + '</p><p class="mono c01-keepvals">' + esc(vals.join(' · ')) + '</p>' +
      '<p class="c01-keepleft" data-keepleft="' + esc(pl.acts.map(function (f) { return f.field; }).join(',')) + '">確認する項目: ' + esc(pl.acts.map(function (f) { return FIELD_SHORT[f.field]; }).join(' · ')) + '</p>' +   /* v0.3.93 (R12Y81U1) */
      (compassIsDone(iv) ? '<p class="c01-warn2">COMPASS には入力済み</p>' : '') +
      '<div class="c01-mbtns"><button class="c01-btn-pri" id="keep-go">確認済にする</button><button class="c01-btn-ghost2" data-close>やめる</button></div>';
    showModal(html, 'c01-modal-keep');
    $('keep-go').onclick = function () {
      closeModal();
      var chain = Promise.resolve();
      pl.acts.forEach(function (f) { chain = chain.then(function () { return writeAction(mkAction('confirm_value', f)); }); });
      chain.then(function () { toast('このまま確認しました（確認済）', 'success'); if (after) after(); else render(); });
    };
  }
  /* 修正した値の 「元に戻す」 (manual_input · confirm_value の undo — エンジンが前の人の値 · エンジンの値に戻す) */
  function undoValue(iv, row, fd, h) {
    if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
    if (!window.confirm(FIELD_LABEL[fd] + ' の修正（' + String(h.value) + '）を元に戻しますか？')) return;
    var a = mkAction('undo', { iv: iv.iv_no, ct: row.ct || null, field: null, value: { action_id: h.action_id }, source: null, queue_id: null });
    writeAction(a).then(function () { render(); toast(FIELD_LABEL[fd] + ' を元に戻しました', 'success'); });
  }
  function editKey(row, fd) { return row.container_id + '|' + fd; }
  function editQid(row, fd) { var k = 'edit|' + row.container_id + '|' + fd; return hkey(k) + hkey(k + '|2'); }
  /* v0.3.75 (R12Y22 Part 1): エンジン v0.5.168 (out_diff_skip_not_counted) が 値の違い から外した値 (判定に使わない値 · 形式に合わない手書き など) —
     消さずに 行の値の下へ 折りたたみ 「判定に使わない値 n」 (開くと 出所 · 値 · 理由)。行に unused_vals が無い = 何も出さない (今までどおり) */
  /* v0.3.114 (R12Y170): body_sibling_ct (エンジン v0.5.261) · seal_format_only (v0.5.262) の理由を追加 · 知らない理由は今までどおり 「判定に使わない」 */
  var UNUSED_WHY = { seal_pattern_unresolved_not_counted: '船会社のシール番号の形式に合わない', seal_confusable_not_counted: '似た字だけ一致',
    body_sibling_ct: '同じブッキングの別の行の CT', seal_format_only: '区切り記号（空白・ハイフン）だけ違う' };
  function unusedHtml(row, fd) {
    var xs = ((row && row.unused_vals) || []).filter(function (u) { return u && u.field === fd; });
    if (!xs.length) return '';
    return '<details class="c01-unused" data-unused="' + fd + '"><summary>判定に使わない値 ' + xs.length + '</summary><ul>' + xs.map(function (u) {
      return '<li><span class="t2">' + esc(u.src || '') + '</span> <span class="mono">' + esc(u.value == null ? '' : String(u.value)) + '</span> <small class="t2">' + esc(UNUSED_WHY[u.why] || '判定に使わない') + '</small></li>';
    }).join('') + '</ul></details>';
  }
  function editCell(iv, row, fd, src, ov) {
    var x = statusOf(row, iv, ov);
    var h = x.human[fd];
    var v = h ? h.value : row[fd];
    var ed = S.qedit && S.qedit.key === editKey(row, fd);
    var why = h && !valueEditOn() ? 'すでに人が確認した値です（' + staffName(h.by) + '）— エンジンは先に入った人の値を残すため、ここからは直せません' :
      !row.ct ? 'CT が分からない行は 先に CT を確認・入力してください' : '';
    var lab = '<label><b>' + FIELD_LABEL[fd] + '</b><span class="c01-flex"></span>' +
      (src ? '<span class="c01-src" data-src-field="' + fd + '">' + esc(src) + '</span>' : '') +
      (h ? '<span class="c01-hm2" title="' + esc('人の値 · ' + staffName(h.by) + ' · ' + String(h.at || '').slice(0, 16).replace('T', ' ')) + '">✓ ' + (h.source === '手入力' ? '修正' : '確認') + '</span>' : '') +
      (ed ? '' : '<button class="c01-edit" data-edit="' + esc(editKey(row, fd)) + '"' + (why ? ' disabled title="' + esc(why) + '"' : ' title="この値を修正（人の値が優先 · 決定 #109）"') + '>✎ 修正</button>') +
      (!ed && h && valueEditOn() && h.action_id && !h.pending ? '<button class="c01-undo2" data-vundo="' + esc(fd) + '" title="この人の値を取り消して前の値に戻す（記録が残ります）">元に戻す</button>' : '') + '</label>';
    if (!ed) return '<div class="c01-field ro" data-ef="' + fd + '">' + lab + '<div class="mono rov">' + (v == null || v === '' ? '<span class="t2">—</span>' : num(v)) + '</div>' + unusedHtml(row, fd) + '</div>';
    return '<div class="c01-field ro editing" data-ef="' + fd + '">' + lab + '<div class="c01-editrow"><input id="edit-in" class="q-in" value="' + esc(S.qedit.value) + '" placeholder="正しい値" aria-label="' + FIELD_LABEL[fd] + ' を修正">' +
      '<button class="c01-btn-pri" id="edit-save">保存</button><button class="c01-btn-ghost2" id="edit-cancel">やめる</button></div>' +
      (S.qedit.err ? '<p class="c01-err" id="edit-err">' + esc(S.qedit.err) + '</p>' : '') + '<span class="hint">' + esc(hintOf(fd)) + ' · 人の値が優先（決定 #109）</span></div>';
  }
  function bindEdits(root, iv, row) {
    root.querySelectorAll('[data-edit]').forEach(function (b) {
      b.onclick = function () {
        var key = b.getAttribute('data-edit'), fd = key.split('|').pop();
        var h = statusOf(row, iv, overlay()).human[fd];
        var v = h ? h.value : row[fd];
        S.qedit = { key: key, value: v == null ? '' : String(v), err: '' };
        render();
        var i = $('edit-in');
        if (i) { i.focus(); i.select(); }
      };
    });
    root.querySelectorAll('[data-vundo]').forEach(function (b) {
      b.onclick = function () { var fd = b.getAttribute('data-vundo'); var h = statusOf(row, iv, overlay()).human[fd]; if (h) undoValue(iv, row, fd, h); };
    });
    var ei = $('edit-in');
    if (ei) {
      ei.oninput = function () { if (S.qedit) S.qedit.value = ei.value; };
      ei.onkeydown = function (e) { if (e.key === 'Enter') saveEdit(iv, row); if (e.key === 'Escape') { S.qedit = null; render(); } };
    }
    if ($('edit-save')) $('edit-save').onclick = function () { saveEdit(iv, row); };
    if ($('edit-cancel')) $('edit-cancel').onclick = function () { S.qedit = null; render(); };
  }
  /* v0.3.20 (R7U Part A-4): 入れる CT が同じ IV の別の行にある → 保存前に 「このCTは n行目にあります」 (止めない · OK で保存) */
  function ctDupWarn(ivNo, ct, selfCid) {
    var k = String(ct || '').replace(/[\s-]/g, '').toUpperCase();
    if (!k) return true;
    var b = buildGroups(), hit = null;
    b.groups.forEach(function (g) {
      if (g.iv.iv_no !== ivNo) return;
      g.rows.forEach(function (x) { if (!hit && x.kind === 'row' && x.r.container_id !== selfCid && String(x.vals.ct || '').toUpperCase() === k) hit = x; });
    });
    if (!hit) {
      var iv = ((S.jik && S.jik.ivs) || []).filter(function (y) { return y.iv_no === ivNo; })[0];
      var r2 = iv && iv.rows.filter(function (y) { return y.container_id !== selfCid && String(y.ct || '').toUpperCase() === k; })[0];
      if (!r2) return true;
      return window.confirm('このCTは同じ IV の別の行にあります（' + (r2.packer || '') + '）。同じコンテナの再送かもしれません。このまま保存しますか？');
    }
    return window.confirm('このCTは' + hit.no + '行目にあります（' + (hit.r.packer || '') + ' · ' + hit.st + '）。同じコンテナの再送かもしれません。このまま保存しますか？');
  }
  function mergeRowsOn() { return !!(C01.RULES || {}).mergeRows; }
  /* 同じ IV (= 同じ BKG) の別の行で CT が同じ行 (まとめる先) — まとめる行 = 書類だけの行 (写真なし) の時だけ */
  function mergeTarget(iv, row, ctv) {
    var k = String(ctv || '').replace(/[\s-]/g, '').toUpperCase();
    if (!k || row.photos || row.has_photos || !row.has_docs) return null;
    var ov = overlay(), hit = null, no = 0;
    (iv.rows || []).forEach(function (y, i) {
      if (hit || y.container_id === row.container_id) return;
      var x = statusOf(y, iv, ov), c = x.human.ct ? x.human.ct.value : y.ct;
      if (String(c || '').toUpperCase() === k) { hit = y; no = y.no || (i + 1); }
    });
    return hit ? { r: hit, no: no } : null;
  }
  var MERGE_FIELDS = ['seal', 'n_w', 't_w', 'bales'];
  function mergeAsk(iv, row, v, mt) {
    var ov = overlay();
    var val = function (r, fd) { var x = statusOf(r, iv, ov); var h = x.human[fd]; var y = h ? h.value : r[fd]; return y == null || y === '' ? '' : String(y); };
    var diff = MERGE_FIELDS.filter(function (fd) { var a = val(row, fd), b = val(mt.r, fd); return a && b && a.replace(/[,\s]/g, '') !== b.replace(/[,\s]/g, ''); });
    var td = function (r, fd) { var y = val(r, fd); return '<td class="mono' + (diff.indexOf(fd) >= 0 ? ' c01-mdiff' : '') + '">' + (y ? esc(fd === 'seal' ? y : num(y)) : '<span class="t2">—</span>') + '</td>'; };
    var html = '<div class="c01-mh"><b>' + esc(mt.no + '番の行にまとめる') + '</b><span class="mono">' + esc(iv.iv_no) + '</span><span class="c01-flex"></span>' +
      '<button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p>入れた CT <b class="mono">' + esc(v.value) + '</b> は 同じ BKG の ' + esc(mt.no + '番の行') + '（' + esc(statusOf(mt.r, iv, ov).st) + '）にあります。同じ搬入票の再送なら まとめます' +
      '（この行の書類は 参考 になり、' + esc(mt.no + '番の行') + ' の値はそのまま · 記録されます · 「⋯」 から元に戻せます）。</p>' +
      '<table class="c01-mtable"><tr><th></th><th>この行</th><th>' + esc(mt.no + '番の行') + '</th></tr>' +
      MERGE_FIELDS.map(function (fd) { return '<tr><th>' + esc(FIELD_LABEL[fd]) + '</th>' + td(row, fd) + td(mt.r, fd) + '</tr>'; }).join('') + '</table>' +
      (diff.length ? '<p class="c01-warn2">値が違います（' + esc(diff.map(function (fd) { return FIELD_LABEL[fd]; }).join('・')) + '）— 本当に同じコンテナですか？</p>' +
        '<label class="c01-mcheck"><input type="checkbox" id="merge-sure"> 値が違っても 同じコンテナです（もう一度確認しました）</label>' : '') +
      '<div class="c01-mbtns"><button class="c01-btn-pri" id="merge-go"' + (diff.length ? ' disabled' : '') + '>' + esc(mt.no + '番の行にまとめる') + '</button>' +
      '<button class="c01-btn-ghost2" id="merge-keep">まとめずに保存（別の行）</button><button class="c01-btn-ghost2" data-close>やめる</button></div></div>';
    showModal(html, 'c01-modal-merge');
    if ($('merge-sure')) $('merge-sure').onchange = function () { $('merge-go').disabled = !$('merge-sure').checked; };
    $('merge-go').onclick = function () {
      if (diff.length && !($('merge-sure') && $('merge-sure').checked)) return;
      closeModal();
      var a = mkAction('merge_rows', { iv: iv.iv_no, ct: mt.r.ct || null, field: null, source: null, queue_id: null,
        value: { from_container_id: row.container_id, into_container_id: mt.r.container_id, into_no: mt.no, values_differ: diff } });
      S.qedit = null;
      writeAction(a).then(function () { render(); toast(mt.no + '番の行にまとめました（次の判定で反映 · 「⋯」 から元に戻せます）', 'success'); });
    };
    $('merge-keep').onclick = function () {
      closeModal();
      var x = statusOf(row, iv, overlay());
      var a = mkAction('manual_input', { iv: iv.iv_no, ct: row.ct, field: 'ct', value: v.value, source: '手入力', queue_id: editQid(row, 'ct'), override: v.override,
        mode: valueEditOn() ? 'edit' : null });
      S.qedit = null;
      writeAction(a).then(function () { render(); toast('CT を修正しました（別の行のまま）', 'success'); });
      return x;
    };
  }
  /* まとめた記録 (元に戻していない merge_rows) — この行が まとめ先 */
  function mergesInto(r) {
    var ov = overlay();
    return allActions().filter(function (a) { return a.action === 'merge_rows' && !(ov.undone && ov.undone[a.action_id]) && a.value && a.value.into_container_id === r.container_id; });
  }
  /* v0.3.80 (R12Y51 · 決定 #399): 「他の行とまとめる」 — 枠外 · SLOT_CONFLICT · 受信中 · 書類だけ · 写真だけ の行から 相手の行を選んで まとめる
     (エンジン merge_rows · 計算 = js/mergepick.js · エンジン meta.merge_pick (out_merge_pick) が無い = 出さない) */
  function mergePickOn() { return mergeRowsOn() && !!(S.meta && S.meta.merge_pick) && !!C01.mergePick; }
  function mpOpts(iv, ov) {
    return {
      st: function (r) { return statusOf(r, iv, ov).st; },
      vals: function (r) { var x = statusOf(r, iv, ov), o = {}; C01.mergePick.FIELDS.forEach(function (f) { o[f] = x.human[f] ? x.human[f].value : r[f]; }); return o; },
      frozen: function (r) { return !!r.input_frozen; },
      hidden: function (r) { return !!(ov.other && ov.other[r.container_id]); },
      allow: ((S.meta && S.meta.merge_pick) || {}).allow || {}
    };
  }
  function mergePickEligible(iv, r) {
    if (!mergePickOn() || !iv || !r) return false;
    var ov = overlay();
    return C01.mergePick.eligible(r, mpOpts(iv, ov)) && C01.mergePick.candidates(iv, r, mpOpts(iv, ov)).length > 0;
  }
  var MP_BLOCK = { photos_both: '写真のある行どうしは まとめられません（改善依頼 で連絡してください）', frozen: '入力済（Compass入力 で固定）の行は まとめられません — 先に Compass入力 の記録を確認してください',
    no_ct: 'まとめ先の行に CT がありません — 先に CT を確認してください' };
  var MP_AFTER = { auto: 'まとめ先は 自動OK です — 自動OK のまま（値はまとめ先の値 · 違う値は 情報として表示）',
    human: 'まとめ先は 確認済 です — 確認した値のまま（違う値は 情報として表示）',
    check: 'まとめ先は 再確認 です — まとめた行の値と一緒に 「値の確認」 で 1 枚で確認します（選んだ値 = 確認済）',
    wait: 'まとめ先は 受信中 です — 足りないものが届いた後に判定します' };
  function openMergePick(ivNo, cid, selCid) {
    var iv = ivById(ivNo), ov = overlay();
    var r = iv && iv.rows.filter(function (y) { return y.container_id === cid; })[0];
    if (!r) return;
    var o = mpOpts(iv, ov), MPk = C01.mergePick, cs = MPk.candidates(iv, r, o);
    var sel = cs.filter(function (c) { return c.r.container_id === selCid; })[0] || cs[0];
    S.modal = { kind: 'mergepick', iv: ivNo, cid: cid };
    var no = function (y) { var i = iv.rows.indexOf(y); return y.no || (i + 1); };
    var list = cs.map(function (c) {
      var v = o.vals(c.r);
      return '<label class="c01-mpcand' + (c === sel ? ' on' : '') + '"><input type="radio" name="mp-cand" value="' + esc(c.r.container_id) + '"' + (c === sel ? ' checked' : '') + '> ' +
        '<b>' + esc(no(c.r) + '番') + '</b> <span class="mono">' + esc(v.ct || '（CT 不明）') + '</span> <span class="t2">' + esc(o.st(c.r) + (c.r.packer ? ' · ' + c.r.packer : '') + (c.r.slot_guid ? '' : ' · 枠なし')) + '</span>' +
        (c.marks.length ? ' <small class="c01-mpmark">' + esc(c.marks.map(function (m) { return MPk.MARK_TEXT[m] || m; }).join(' · ')) + '</small>' : '') + '</label>';
    }).join('');
    var p = sel ? MPk.plan(r, sel.r, o) : null;
    var tbl = '';
    if (p) {
      var va = o.vals(r), vb = o.vals(sel.r);
      var td = function (vv, fd) { var y = vv[fd]; y = y == null || y === '' ? '' : String(y);
        return '<td class="mono' + (p.diff.indexOf(fd) >= 0 ? ' c01-mdiff' : '') + '">' + (y ? esc(fd === 'seal' || fd === 'ct' || fd === 'work_date' ? y : num(y)) : '<span class="t2">—</span>') + '</td>'; };
      tbl = '<table class="c01-mtable"><tr><th></th><th>この行（' + esc(no(r) + '番 · ' + o.st(r)) + '）</th><th>' + esc(no(sel.r) + '番 · ' + o.st(sel.r)) + '</th></tr>' +
        MPk.FIELDS.map(function (fd) { return '<tr><th>' + esc(FIELD_LABEL[fd]) + '</th>' + td(va, fd) + td(vb, fd) + '</tr>'; }).join('') +
        '<tr><th>写真 · 書類</th><td>' + esc((r.photos ? '写真 ' + r.photos : '写真なし') + ' · ' + (r.has_docs ? '書類あり' : '書類なし')) + '</td><td>' +
        esc((sel.r.photos ? '写真 ' + sel.r.photos : '写真なし') + ' · ' + (sel.r.has_docs ? '書類あり' : '書類なし')) + '</td></tr></table>';
    }
    var html = '<div class="c01-mh"><b>他の行とまとめる</b><span class="mono">' + esc(iv.iv_no) + '</span><span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p>同じコンテナの 2 行（再送 · 読み違い）を 1 行にまとめます。書類だけの行が もう 1 つの行に 参考 として付きます（ファイルは消えません · 記録されます · 「⋯」 から 「まとめを元に戻す」）。</p>' +
      (cs.length ? '<div class="c01-mplist">' + list + '</div>' : '<p class="c01-warn2">まとめられる行がありません（同じ IV · 同じ業者）</p>') + tbl +
      (p && p.block.length ? '<p class="c01-warn2">' + esc(p.block.map(function (b) { return MP_BLOCK[b] || b; }).join(' / ')) + '</p>' : '') +
      (p && !p.block.length ? '<p class="c01-note2">' + esc((p.from === r ? 'この行' : no(p.from) + '番の行') + ' を ' + (p.into === r ? 'この行' : no(p.into) + '番の行') + ' にまとめます。') + esc(MP_AFTER[p.after] || '') + '</p>' : '') +
      (p && !p.block.length && p.warn.length ? '<p class="c01-warn2 c01-mpwarn">別のコンテナかもしれません（' + esc(p.warn.map(function (fd) { return FIELD_LABEL[fd]; }).join('・')) + ' が違う）</p>' +
        '<label class="c01-mcheck"><input type="checkbox" id="mp-sure"> 値が違っても 同じコンテナです（原本でもう一度確認しました）</label>' : '') +
      '<div class="c01-mbtns"><button class="c01-btn-pri" id="mp-go"' + (!p || p.block.length || p.warn.length ? ' disabled' : '') + '>まとめる</button>' +
      '<button class="c01-btn-ghost2" data-close>やめる</button></div></div>';
    showModal(html, 'c01-modal-merge');
    document.querySelectorAll('input[name="mp-cand"]').forEach(function (el) { el.onchange = function () { openMergePick(ivNo, cid, el.value); }; });
    if ($('mp-sure')) $('mp-sure').onchange = function () { $('mp-go').disabled = !$('mp-sure').checked; };
    if ($('mp-go')) $('mp-go').onclick = function () {
      if (!p || p.block.length || (p.warn.length && !($('mp-sure') && $('mp-sure').checked))) return;
      if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
      closeModal();
      var a = mkAction('merge_rows', { iv: iv.iv_no, ct: p.into.ct || null, field: null, source: null, queue_id: null,
        value: { from_container_id: p.from.container_id, into_container_id: p.into.container_id, into_no: no(p.into), values_differ: p.diff, via: 'pick', into_status: p.intoSt } });
      S.sel = null; S.editRow = null;
      writeAction(a).then(function () { render(); toast(no(p.into) + '番の行にまとめました（次の判定で反映 · 「⋯」 から元に戻せます）', 'success'); });
    };
  }
  function saveEdit(iv, row) {
    if (!S.qedit || S.qedit.key.indexOf(row.container_id + '|') !== 0) return;
    if (!S.me) { S.qedit.err = '担当者を選んでください（右上）'; render(); return; }
    var fd = S.qedit.key.split('|').pop();
    var v = C01.validate.field(fd, S.qedit.value);
    if (!v.ok) { S.qedit.err = FIELD_LABEL[fd] + ': ' + v.error; render(); return; }
    if (v.warn && !window.confirm(v.warn)) { S.qedit.err = v.warn; render(); return; }   /* #109 ③ と同じ確認窓 */
    if (fd === 'ct' && mergeRowsOn()) {                    /* v0.3.49 (R10H Part 1 · #305 ③): 同じ BKG の別の行と同じ CT → 「{n}番の行にまとめる」 */
      var mt = mergeTarget(iv, row, v.value);
      if (mt) { mergeAsk(iv, row, v, mt); return; }
    }
    if (fd === 'ct' && !ctDupWarn(iv.iv_no, v.value, row.container_id)) { S.qedit.err = 'このCTは同じ IV の別の行にあります'; render(); return; }
    var x = statusOf(row, iv, overlay());
    var old = x.human[fd] ? x.human[fd].value : row[fd];
    if (String(old == null ? '' : old) === String(v.value)) {
      S.qedit = null;
      if (x.st === '再確認') { keepRow(iv, row); return; }              /* v0.3.24 (R7X Part A ③): 変更なしで保存 = このまま確認 */
      render(); toast('値は変わっていません', 'info'); return;
    }
    /* v0.3.109 (R12Y145): この行 · この項目の まだ開いている 手入力 カードがあれば そのカードの queue_id で保存 (カードで入力したのと同じ · カードもすぐ 完了) */
    var mq = ((S.queue && S.queue.items) || []).filter(function (q) { return q.kind === '手入力' && q.container_id === row.container_id && q.field === fd && !queueState(q, overlay()).done; })[0] || null;
    var a = mkAction('manual_input', { iv: iv.iv_no, ct: row.ct, field: fd, value: v.value, source: '手入力', queue_id: mq ? mq.queue_id : editQid(row, fd), override: v.override,
      mode: mq ? null : (valueEditOn() ? 'edit' : null) });
    S.qedit = null;
    writeAction(a).then(function () { render(); toast(FIELD_LABEL[fd] + ' を修正しました（人の値が優先）', 'success'); });
  }
  var REREAD_TEXT = { '再判読(CT):候補外': 'CT を原本からもう一度読みました — 候補のどれとも違います',
    '再判読(CT):読めず': 'CT を原本からもう一度読みましたが読めませんでした', '再判読(CT):候補重複': 'CT をもう一度読みました — 同じ候補に 2 行が当たるため合わせていません',
    'REREAD_MERGE(写真のみ行)': '搬入票の CT をもう一度読み、写真の行と同じ CT だったので 1 行に合わせました',
    'REREAD_SEAL(搬入票シール→写真シール)': '搬入票のシールをもう一度読むと写真のシールと同じでした（値はそのまま — シールを確認してください）',
    'REREAD_MERGE(CT重複・再送)': '再送の搬入票（同じ CT · シール · 正味）を 1 行に合わせました（値は変わりません）' };
  function rereadText(s) {
    if (REREAD_TEXT[s]) return REREAD_TEXT[s];
    if (/^CT重複候補/.test(s)) return 'CT が同じ行の再送かもしれません — もう一度読んだ ' + (s.indexOf('seal') >= 0 ? 'シール' : '正味重量') + ' が違うため合わせていません';
    if (/^再判読\(写真CT\)/.test(s)) return '写真の CT をもう一度読みました — ' + (s.slice(-1) === '≠' ? '違う番号' : '読めず');
    if (/^再判読\(書類CT\)/.test(s)) return '搬入票の CT をもう一度読みました — ' + (s.slice(-1) === '≠' ? '違う番号' : '読めず');
    return s;
  }
  function rowInfo(iv, r, x, ov) {
    var out = '';
    var diffs = (r.info || []).filter(function (s) { return /^human_vs_engine_diff\(/.test(s); });
    if (diffs.length && (C01.RULES || {}).humanVsEngine === 'keep_info') {
      out += ' <span class="c01-ibadge" data-info="human_vs_engine" title="確認した値を表示しています（エンジンの判定し直しの値と違います: ' +
        esc(diffs.map(function (s) { return FIELD_LABEL[s.slice(22, -1)] || s; }).join('・')) + '）">ⓘ</span>';
    }
    var ovr = (r.info || []).indexOf('CT_CHECKDIGIT_OVERRIDE') >= 0 || Object.keys(x.human || {}).some(function (f) { return (x.human[f].override || []).indexOf('CT_CHECKDIGIT_OVERRIDE') >= 0; });
    if (ovr) out += ' <span class="c01-ibadge" data-info="CT_CHECKDIGIT_OVERRIDE" title="' + esc(INFO_TEXT.CT_CHECKDIGIT_OVERRIDE) + '">CD</span>';
    if ((r.info || []).indexOf('AI_GROUP_DIFF') >= 0)        /* v0.3.8 (R7D Part A · 決定 #139 ①): 構造 (フォルダ · ファイル名 · 業者ルール) でまとめた写真 — AI の写真区分とは違う (情報だけ) */
      out += ' <span class="c01-ibadge" data-info="AI_GROUP_DIFF" title="' + esc(INFO_TEXT.AI_GROUP_DIFF) + '">AI区分</span>';
    /* v0.3.20 (R7U Part A · F-2): エンジンの再判読 (候補から選ぶ) の結果 · 合わせた行 */
    var rr = (r.info || []).filter(function (s) { return /^(再判読|REREAD_MERGE|REREAD_SEAL|CT重複候補)/.test(s); });
    if (rr.length) out += ' <span class="c01-ibadge" data-info="reread" title="' + esc(rr.map(rereadText).join(' / ')) + '">再判読</span>';
    var si = slotInfo(iv, r, ov);
    if (si) out += ' <span class="c01-ibadge" data-info="slot_change" title="' + esc(slotInfoText(iv, si)) + '">⇄ 枠変更</span>';
    /* v0.3.77 (R12Y38 · #381 (가) · エンジン v0.5.172 out_slot_from_human): 人の 枠変更 で 残りの枠が一つに決まった行 (同一条件の空き枠) — 表示だけ (判定に影響なし) */
    var sfh = r.slot_from_human;
    if (sfh && !si) out += ' <span class="c01-ibadge c01-sfhbadge" data-info="slot_from_human" title="' + esc((staffName(sfh.by) || '担当者') + ' が ' + (sfh.ct || '（CT 不明）') +
      ' の枠を変更 → 残りの枠が一つに決まりました' + (sfh.at ? '（' + String(sfh.at).slice(0, 16).replace('T', ' ') + '）' : '')) + '">人の枠変更から</span>';
    /* v0.3.41 (R9O · R9N 리나이에게 1): 自動推薦（仮登録）の送信元 · 「登録しない」 にした送信元の書類 · 写真の行 = 自動OK にしない理由 */
    var ap = (r.info || []).filter(function (s) { return /^(自動推薦発信者|登録しない発信者の写真)/.test(s); });
    /* v0.3.44 (R9U Part 1-2): エンジン cancel_regroup = COMPASS で取消になったブッキングの写真を 新しいブッキングの同じ CT へ まとめた行 (表示だけ) */
    var cg = r.cancel_regroup;
    if (cg && cg.from_iv) out += ' <span class="c01-ibadge c01-cgbadge" data-info="cancel_regroup" title="' + esc('統合した日 ' + (cg.at || '?') + ' · 写真 ' + (cg.photos == null ? '?' : cg.photos) + ' 枚 — 取消になったブッキング ' + cg.from_iv + ' の写真を このブッキングの同じ CT にまとめました') + '">取消BKG（' + esc(cg.from_iv) + '）から統合</span>';
    if (ap.length) out += ' <span class="c01-ibadge" data-info="auto_sender" title="' + esc(INFO_TEXT.AUTO_SENDER) + '">自動推薦</span>';
    /* v0.3.54 (R10X · #311 · エンジン v0.5.127 out_resend_photo_cand): 搬入票が届いた後も CT · シール が空の行 = 「再送依頼候補」 (表示だけ · 業者への送信なし) */
    var rs = (r.resend_cand || []).filter(function (f) { return f === 'ct' || f === 'seal'; });
    if (rs.length) out += ' <span class="c01-ibadge c01-rsbadge" data-info="resend_cand" title="' + esc('搬入票は届きましたが、' + rs.map(function (f) { return f === 'ct' ? 'CT番号' : 'シール番号'; }).join(' · ') +
      ' を写真から読めず、ほかの出処もありません — 読める写真の再送をお願いするか、担当者が判断してください（自動では送りません）') + '">再送依頼候補</span>';
    /* v0.3.82 (R12Y53 · D-223 (가) 受け側 · エンジン s3_input_freeze_rebook_release): info INPUT_REBOOK = リブッキングで固定を外した行 — 新しい枠は Compass 未入力 (情報だけ · 止めない) */
    if (rebookRow(r)) out += ' <span class="c01-ibadge c01-rbbadge" data-info="input_rebook" title="' + esc(INFO_TEXT.INPUT_REBOOK) + '">IV変更 · Compass入力 再度必要</span>';
    var mg = mergeBadge(r);
    if (mg) out += mg;
    var ib = inspRefBadge(r);
    if (ib) out += ib;
    return out;
  }
  /* v0.3.73 (R12Y14 Part 0 · エンジン v0.5.165 s3_inspection_weight_ref): info 「検査書類=参考(N/W,G/W…)」 = 検査書類 (COTECNA など) の重量は
     値の出どころに数えていない行 — 灰色の小さい 「検査書類は参考」 (表示だけ · 判定 · 確認・入力 は変わりません) */
  function inspRefBadge(r) {
    var hit = ((r && r.info) || []).filter(function (s) { return /^検査書類=参考\(/.test(String(s)); });
    if (!hit.length) return '';
    var fs = [];
    hit.forEach(function (s) { String(s).replace(/^検査書類=参考\(/, '').replace(/\)$/, '').split(',').forEach(function (f) { f = f.trim(); if (f && fs.indexOf(f) < 0) fs.push(f); }); });
    var order = ['N/W', 'T/W', 'G/W'];
    fs.sort(function (a, b) { var i = order.indexOf(a), j = order.indexOf(b); return (i < 0 ? 9 : i) - (j < 0 ? 9 : j); });
    return ' <span class="c01-ibadge c01-inspref" data-info="insp_ref" title="' + esc('検査書類の ' + (fs.length ? fs.join('・') : 'N/W・G/W') + ' は値の出どころに数えません') + '">検査書類は参考</span>';
  }
  C01.inspRefBadge = inspRefBadge;
  C01.unusedHtml = unusedHtml;          /* v0.3.75 (R12Y22 Part 1) 試験用 */
  /* v0.3.49 (R10H Part 1 · #305 ③): エンジンが 2 行を 1 行にまとめた行 (同一seal統合 · 同一搬入票(再送) · 行まとめ(人)) = 「2行→1行」 (表示だけ) */
  var MERGE_TEXT = { '同一seal統合': '同じシールの 書類の行 と 写真の行 を 1 行にまとめました（写真の CT · 書類の CT は参考）',
    '同一搬入票(再送)': '同じ搬入票の再送（同じ絵 · 同じ重量）— 新しい行を作らず この行に参考としてまとめました（値は変わりません）',
    '行まとめ(人)': '担当者が 「まとめる」 で この行にまとめました（値は変わりません · 「⋯」 から元に戻せます）' };
  function mergeBadge(r) {
    var ks = (r.merge && r.merge.kinds) || (r.info || []).filter(function (s) { return /^(同一seal統合|同一搬入票\(再送\)|行まとめ\(人\))/.test(s); });
    if (!ks.length) return '';
    var tx = ks.map(function (s) { var k = Object.keys(MERGE_TEXT).filter(function (x) { return s.indexOf(x) === 0; })[0]; return k ? (k + ' — ' + MERGE_TEXT[k]) : s; });
    var docs = (r.merge && r.merge.docs) || [];
    if (docs.length) tx.push('まとめた書類: ' + docs.join(', '));
    var dif = (r.merge && r.merge.differ) || [];   /* v0.3.80 (R12Y51 · #399 · エンジン out_merge_pick): まとめた書類の値が この行と違う項目 = 情報だけ (値 · 状態はそのまま) */
    if (dif.length) tx.push('まとめた書類の値が違う項目（情報）: ' + dif.map(function (f) { return FIELD_LABEL[f] || f; }).join('・'));
    return ' <span class="c01-ibadge c01-mergebadge" data-info="merge" title="' + esc(tx.join(' / ')) + '">2行→1行' + (dif.length ? '（値の違い 情報）' : '') + '</span>';
  }
  function openSlot(key) {
    var f = findRow(key);
    if (!f) return;
    var iv = f.iv, r = f.r, ov = overlay();
    var cur = slotOf(iv, r, ov);
    S.modal = { kind: 'slot', key: key, pick: null };
    var si = slotInfo(iv, r, ov);
    var html = '<div class="c01-mh"><b>スロット変更</b><span class="mono">' + esc(r.ct) + '</span><span class="t2">' + esc(iv.iv_no) + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p class="t2">いまの枠: <b id="slot-cur">' + esc(slotLabel(iv, cur)) + '</b></p>' +
      '<p class="t2">並び = 実況表の行の順（No は 実況表の No · 空き = 黄色）</p><div class="c01-slotlist" id="slot-list">' +
      (function () {
        /* v0.3.108 (R12Y141 Part 1-2): 実況表の行の順 · 1 行 = 表 No · 予定作業日 · 圧縮業者 · Plant · 品目 · 今の CT (または 空き) · 「枠n」 は小さく */
        var tno = slotTableNo(iv, ov), idx = {};
        (iv.slots || []).forEach(function (s, i) { idx[s.slot_guid] = i + 1; });
        return slotOrder(iv).map(function (s) {
          var occ = iv.rows.filter(function (y) { return y.container_id !== r.container_id && y.ct && slotOf(iv, y, ov) === s.slot_guid; }).map(function (y) { return y.ct; });
          var isCur = s.slot_guid === cur, free = !isCur && !occ.length;
          var line = [tno[s.slot_guid] ? 'No ' + tno[s.slot_guid] : 'No —', md(s.work_date || '') || '予定日なし', s.packer, s.plant, [s.item, s.type].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
          return '<button class="c01-choice' + (isCur ? ' on' : '') + (free ? ' c01-slotfree' : '') + '" data-slotpick="' + esc(s.slot_guid) + '"' + (isCur ? ' disabled' : '') + '>' +
            '<span>' + esc(line) + ' <small class="t2">枠' + idx[s.slot_guid] + '</small></span><span class="s mono">' + esc(isCur ? 'いまの枠（' + (r.ct || '') + '）' : occ.length ? occ.join(', ') : '空き') + '</span></button>';
        }).join('');
      })() + '</div>' +
      (si ? '<div class="c01-rpast" id="slot-hist"><b>変更の記録</b><p>' + esc(slotInfoText(iv, si)) + '</p>' +
        (si.before ? '<button class="c01-btn-ghost2" id="slot-undo">元に戻す</button>' : '') + '</div>' : '') +
      '</div><div class="c01-mf"><span class="t2">記録: ' + esc(S.me ? S.me.name : '（担当者を選んでください）') + ' · 誰・いつ・前→後 を _actions に記録</span><span class="c01-flex"></span>' +
      '<button id="slot-apply" class="c01-btn-pri" disabled>この枠に変更</button></div>';
    showModal(html);
    var m = $('c01-modal');
    var onEl = m.querySelector('#slot-list .c01-choice.on');            /* v0.3.108: いまの枠 が見える位置へ */
    if (onEl && onEl.scrollIntoView) { try { onEl.scrollIntoView({ block: 'nearest' }); } catch (e) { /* なし */ } }
    m.querySelectorAll('[data-slotpick]').forEach(function (el) {
      el.onclick = function () {
        S.modal.pick = el.getAttribute('data-slotpick');
        m.querySelectorAll('[data-slotpick]').forEach(function (e2) { e2.classList.toggle('on', e2 === el); });
        $('slot-apply').disabled = false;
      };
    });
    $('slot-apply').onclick = function () { if (S.modal && S.modal.pick) changeSlot(iv, r, S.modal.pick); };
    var u = $('slot-undo');
    if (u) u.onclick = function () { changeSlot(iv, r, si.before, true); };
  }
  function changeSlot(iv, r, target, undo) {
    if (!S.me) { toast('担当者を選んでください', 'warn'); return; }
    var ov = overlay();
    var cur = slotOf(iv, r, ov);
    if (!target || target === cur) return;
    var occ = iv.rows.filter(function (y) { return y.container_id !== r.container_id && y.ct && slotOf(iv, y, ov) === target; })[0] || null;
    if (occ) {
      if (!cur) { toast('入れ替え先の枠がありません（いまの枠なし）', 'error'); return; }
      if (!window.confirm(occ.ct + ' が入っています。入れ替えますか')) return;
    }
    /* 入れ替えは 1 件 (swap_ct) — エンジンが 2 台を一度に反映 (片方だけ反映されることはない) */
    var act = mkAction('slot_change', { iv: iv.iv_no, ct: r.ct, field: null, value: { slot_guid: target, slot_before: cur, swap_ct: occ ? occ.ct : null }, source: null, queue_id: null });
    writeAction(act).then(function () { closeModal(); render(); toast(undo ? '元に戻しました' : (occ ? '入れ替えました' : 'スロットを変更しました'), 'success'); });
  }

  var SIGN_PLACEHOLDER = '(送信者のメールアドレス)';   /* エンジン engine/notify/remind.py SIGN_PLACEHOLDER と同じ (#112) */
  function signed(t) { return S.me && S.me.email ? String(t).split(SIGN_PLACEHOLDER).join(S.me.email) : t; }
  function remindsOf(ivNo) { return ((S.remind && S.remind.ivs) || {})[ivNo] || []; }
  function openRemind(ivNo) {
    var iv = ivById(ivNo);
    var ds = remindsOf(ivNo);
    S.modal = { kind: 'remind', iv: ivNo };
    var STAGE = { d2: 'CY カット 2 営業日前', d1: 'CY カット 前営業日', workdate_passed: '作業日を過ぎて未着', overdue: '期限超過' };
    var html = '<div class="c01-mh"><b>催促メール — プレビュー</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv ? iv.bkg_no : '') + '</span>' +
      (remindLive() ? '<span class="c01-trial c01-live" data-live>本番送信（押した職員のメールから業者へ送ります）</span>' :
        remindTest() ? '<span class="c01-trial" data-trial>試験送信（[test] · 試験用アドレスだけ · 業者には送りません）</span>' :
        '') +           /* v0.3.48 (R10B · #298): 送信ボタンが無い時の 試験表示 は出さない (送らない動作は そのまま) */
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">';
    var cand = ((S.remind && S.remind.cand) || {})[ivNo] || {};
    Object.keys(cand).forEach(function (pk) {
      var m = cand[pk];
      html += '<p class="c01-note2 c01-rcand">候補書類あり — 催促前に確認（' + esc(pk) + ' · ' + ((m.ct || 0) + (m.bkg || 0)) + '台' +
        (m.bkg ? ' · うち BKG だけ一致 ' + m.bkg + '台' : '') + '）— 受信済みのメールに書類・写真らしいファイルがあるため この行は催促の対象外</p>';
    });
    if (!ds.length) html += '<p class="c01-note2">催促の対象はありません</p>';
    ds.forEach(function (d, i) {
      html += '<section class="c01-rmd" data-rmd="' + i + '"><div class="c01-rmeta">' +
        '<div><span class="k">宛先</span><span class="mono">' + esc((d.to || []).join(', ') || (remindNoTo(d) ? '（宛先なし — 担当者が確認）' : '（送信先未登録）')) + '</span></div>' +
        '<div><span class="k">CC</span><span class="mono">' + remindCcHtml(d) + '</span>' +
        ((d.cc_fixed || []).length ? '<span class="t2 c01-ccfixed-note">（🔒 固定 CC — 削除できません）</span>' : '') + '</div>' +
        /* v0.3.26 (R8B Part E-1 · 決定 #216): 受け取ったことのないアドレス = 別の行 · 担当者が確認してチェックしないと宛先に入らない */
        (remindUnrec(d).length ? '<div class="c01-runrec"><span class="k">未受信</span><span class="mono">' + esc(remindUnrec(d).join(', ')) +
          '</span><span class="t2">（このアドレスからメールを受け取ったことがありません — 確認して送信）</span></div>' : '') +
        (d.reply_to ? '<div class="c01-rreply"><span class="k">返信</span><span>同じ BKG の受信メール（' + esc(String(d.reply_to.received_at || '').slice(0, 16).replace('T', ' ')) +
          ' 受信）への返信として送ります</span></div>' : '') +
        '<div><span class="k">差出人</span><span>' + esc(S.me ? S.me.email || S.me.name : '（ログイン者）') + '</span></div>' +
        '<div><span class="k">件名</span><span class="rsub">' + esc(d.subject) + '</span></div>' +
        '<div><span class="k">回数</span><span>' + esc(d.round) + ' 回目 · ' + esc(STAGE[d.stage] || d.stage) + ' · ' + esc(d.packer) + '</span></div>' + remindRecentHtml(d) + '</div>' +
        /* v0.3.12 (R7K Part D ② · D-55 (나)): BKG だけ合う候補がある行も催促の対象 — 送る前に確認 */
        (d.cand_note ? '<p class="c01-note2 c01-rcand c01-rcand-bkg">' + esc(d.cand_note) + '（BKG ' + (+d.cand_bkg || 0) + '台）</p>' : '') +
        remindTodayHtml(iv, d) + '<pre class="c01-rbody">' + esc(signed(d.body_text || '')) + '</pre>' + remindSendRow(iv, d, i) + '</section>';
    });
    var past = (iv && iv.reminders) || [];
    html += '<div class="c01-rpast"><b>これまでの催促</b>' + (past.length ? '<ul>' + past.map(function (p) {
      return '<li>' + esc(String(p.at || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(p.by || '') + (p.value && p.value.round ? ' · ' + esc(p.value.round) + '回目' : '') + '</li>';
    }).join('') + '</ul>' : '<span class="t2"> なし</span>') + '</div></div>' +
      '<div class="c01-mf"><span class="t2">送信は押した職員本人のメールから（決定 #97）· 回数・送信者を記録</span><span class="c01-flex"></span>' +
      (remindLive() ? '<span class="c01-live-note" id="remind-livemode">' + esc(REMIND_LIVE_NOTE) + '</span>' :
        remindTest() ? '<span class="c01-trial" id="remind-testmode">試験モード: 件名に [test] · 宛先は試験用アドレスだけ（業者 · CC には送りません）</span>' :
        '<button id="remind-send" class="c01-btn-pri" disabled aria-disabled="true" title="試験モードではありません — 送信できません">送信できません</button>') + '</div>';
    showModal(html);
    $('c01-modal').querySelectorAll('[data-rsend]').forEach(function (b) {
      b.onclick = function () {
        var un = $('c01-modal').querySelector('[data-runrec="' + b.getAttribute('data-rsend') + '"]');
        (remindLive() ? sendRemindLive : sendRemindTest)(ivNo, ds[+b.getAttribute('data-rsend')], b, !!(un && un.checked));
      };
    });
    function upd(i) {
      var md = $('c01-modal'), b = md.querySelector('[data-rsend="' + i + '"]'), d = ds[+i];
      if (!b || b.hasAttribute('data-done')) return;
      var skip = md.querySelector('[data-rskip="' + i + '"]'), un = md.querySelector('[data-runrec="' + i + '"]');
      var needUn = remindUnrec(d).length > 0 && !(d.to || []).length && !(un && un.checked);
      var ready = !d.ready_at || jstNow() >= d.ready_at;
      var bad = remindLive() ? remindCheck(d, !!(un && un.checked)) : [];
      b.disabled = (skip && skip.checked) || !remindCanSend() || !ready || needUn || remindNoTo(d) || bad.length > 0;
      var w = md.querySelector('[data-rwhy="' + i + '"]');
      if (w && remindCanSend() && ready) w.textContent = needUn ? '未受信アドレスを確認してチェックすると送信できます' : bad.length ? '送信できません: ' + bad[0] : '';
    }
    $('c01-modal').querySelectorAll('[data-rskip]').forEach(function (c) { c.onchange = function () { upd(c.getAttribute('data-rskip')); }; });
    $('c01-modal').querySelectorAll('[data-runrec]').forEach(function (c) { c.onchange = function () { upd(c.getAttribute('data-runrec')); }; });
  }
  /* ── v0.3.22 (R7V Part B · 決定 #191 · #135): 催促 = エンジンの下書き → 担当者が「送信」。
     試験モード (11/16〜22 · 2 重の鍵): ① C01.SEND.remindTest (この画面のコード) ② エンジン remind.json send_mode.test。
     どちらかが試験でなければ 送信ボタンは出さない (実際の宛先へ送るコードはこの版に無い)。試験の宛先 = send_mode.to 1 件だけ · 件名の前に [test] · CC 0。
     送ったら _actions reminder_sent (誰 · いつ · 業者 · 回数 · 試験) · 同じ IV · 業者 · 回数 はもう送れない */
  function remindMode() { return (S.remind && S.remind.send_mode) || null; }
  function remindTest() {
    var m = remindMode();
    return !!(C01.SEND && C01.SEND.remind && C01.SEND.remindTest !== false && m && m.test === true && typeof m.to === 'string' && /^[^@\s]+@[^@\s]+$/.test(m.to));
  }
  /* v0.3.37 (R9K Part B-0 · 決定 #270 · 形式 = エンジン send_mode {test: false, live: true}): 本番送信 — 押した職員の Graph トークン (/me/sendMail) で
     下書きの To · CC (元請 · 固定 CC) へ。エンジンが本番を出し (notify_test_mode false + 元請だけ + 固定 CC)、この画面の C01.SEND.remindLive も true の時だけ。
     エンジン · THOR からは送らない (送るのは職員がこのボタンを押した時だけ) */
  function remindLive() {
    var m = remindMode();
    return !!(C01.SEND && C01.SEND.remind && C01.SEND.remindLive === true && m && m.test === false && m.live === true);
  }
  function remindCanSend() { return (remindTest() || remindLive()) && graphMode() && !!(S.me && S.me.email); }
  var REMIND_LIVE_NOTE = '送信前に宛先・未着の内容を確認してください。本人のメールから送信されます。';
  /* v0.3.37 (R9K Part A-1 · 決定 #263 · #264): 送信の直前にもう一度 — エンジン remind_guard と同じ決まり (C01.remindCheck · source.js も同じ関数で二重に確かめる)。
     戻り = 送れない理由の配列 (空 = 送れる) */
  function remindCheck(d, unOk) { return C01.remindCheck(d, unOk); }
  function remindRecips(d, unOk) {
    var to = [].concat(d.to || []), cc = [].concat(d.cc || []);
    if (unOk) { to = to.concat(d.to_unreceived || []); cc = cc.concat(d.cc_unreceived || []); }
    var low = function (xs) { var o = []; xs.forEach(function (a) { a = String(a || '').trim().toLowerCase(); if (a && o.indexOf(a) < 0) o.push(a); }); return o; };
    to = low(to);
    cc = low(cc).filter(function (a) { return to.indexOf(a) < 0; });
    return { to: to, cc: cc };
  }
  /* v0.3.37 (R9K Part A-2): 同じ IV · 業者 に今日もう送った (本番) = 「本日送信済み（誰 HH:MM）」 · もう一度は確認の窓 */
  function remindToday(iv, d) {
    var today = jstNow().slice(0, 10), xs = [];
    ((iv && iv.reminders) || []).forEach(function (x) { xs.push({ v: x.value || {}, by: x.by, at: x.at }); });
    (S.actions || []).concat(S.mine || []).forEach(function (x) { var a = x.action || x; if (a.action === 'reminder_sent' && a.iv === d.iv_no) xs.push({ v: a.value || {}, by: a.by, at: a.at }); });
    return xs.filter(function (x) { return x.v.packer === d.packer && !x.v.test && String(x.at || '').slice(0, 10) === today; })
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })[0] || null;
  }
  function remindTodayHtml(iv, d) {
    var t = remindToday(iv, d);
    return t ? '<p class="c01-note2 c01-rtoday" data-rtoday>本日送信済み（' + esc(staffName(t.by)) + ' ' + esc(String(t.at || '').slice(11, 16)) + '）</p>' : '';
  }
  /* v0.3.40 (R9M Part B-1 · R9K A-3): エンジン recent_mail = この業者 (元請 + その元請のメールを送った下請のアドレス) から最近 7 日のメール · 保留 · 最後の受信。
     判断は担当者 (送信は止めない) · 無いエンジン = 出さない */
  function remindRecentHtml(d) {
    var r = d && d.recent_mail;
    if (!r || typeof r.n !== 'number') return '';
    var last = r.last_at ? md(String(r.last_at).slice(0, 10)) + ' ' + String(r.last_at).slice(11, 16) : '—';
    return '<div class="c01-rrecent" data-rrecent><span class="k">最近</span><span>この業者から最近' + (r.days || 7) + '日のメール ' + r.n + '通 · 保留 ' + (r.held || 0) + '通' +
      (r.unsorted ? ' · 未分類 ' + r.unsorted + '通' : '') + ' · 最後の受信 ' + esc(last) + '</span></div>';
  }
  /* v0.3.40 (R9M Part B-2 · R9K A-4): 実況表 IV 見出しの小さな表示 「催促 n回目（MM/DD）」 — 本番の送信記録 (reminder_sent · test でない) だけ数える
     (試験送信は数えない · エンジンの回数と同じ) · 業者 2 つ以上 = 業者ごと · 行の高さ · 列の幅は変えない (#193) */
  function remindRounds(iv) {
    var seen = {}, by = {};
    var add = function (a) {
      var v = (a && a.value) || {};
      if (!v.packer || v.test || (a.action_id && seen[a.action_id])) return;
      if (a.action_id) seen[a.action_id] = 1;
      var x = by[v.packer] || (by[v.packer] = { n: 0, last: '' });
      x.n += 1;
      if (String(a.at || '') > x.last) x.last = String(a.at || '');
    };
    ((iv && iv.reminders) || []).forEach(add);
    (S.actions || []).concat(S.mine || []).forEach(function (x) { var a = x.action || x; if (a.action === 'reminder_sent' && iv && a.iv === iv.iv_no) add(a); });
    return by;
  }
  function remindRoundHtml(iv) {
    var by = remindRounds(iv), ks = Object.keys(by).sort();
    if (!ks.length) return '';
    return '<span class="c01-rround" data-rround title="催促メールを送った回数（本番の送信だけ · 最後に送った日）">' + ks.map(function (k) {
      return '催促' + (ks.length > 1 ? ' ' + esc(k) : '') + ' ' + by[k].n + '回目（' + esc(md(by[k].last.slice(0, 10))) + '）';
    }).join(' · ') + '</span>';
  }
  function remindUnrec(d) { return [].concat((d && d.to_unreceived) || [], (d && d.cc_unreceived) || []); }
  /* v0.3.35 (R9D Part C · 決定 #263): 催促の宛先 = 元請 packer の会社アドレスだけ。元請のアドレスが 0 = エンジン no_recipient → 「宛先なし — 担当者が確認」 · 送信ボタンは押せない (no_recipient の無い 「送信先未登録」 は今まで通り) */
  function remindNoTo(d) { return !!(d && d.no_recipient); }
  /* v0.3.36 (R9E Part B · 決定 #264): CC 固定 = エンジン cc_fixed (cc の先頭と同じアドレス) → 鍵の印 · 削除ボタンは無い (CC は表示だけ)。
     cc_fixed が無い下書き (古いエンジン) = 今までどおり文字だけ */
  function remindCcHtml(d) {
    var fx = {};
    ((d && d.cc_fixed) || []).forEach(function (a) { fx[String(a).toLowerCase()] = 1; });
    return ((d && d.cc) || []).map(function (a) {
      return fx[String(a).toLowerCase()] ? '<span class="c01-ccfixed" data-ccfixed title="固定 CC（削除できません）">🔒 ' + esc(a) + '</span>' : esc(a);
    }).join(', ');
  }
  function remindSent(iv, d) {
    var xs = ((iv && iv.reminders) || []).map(function (x) { return x.value || {}; });
    (S.actions || []).concat(S.mine || []).forEach(function (x) { var a = x.action || x; if (a.action === 'reminder_sent' && a.iv === d.iv_no) xs.push(a.value || {}); });
    return xs.filter(function (v) { return v.packer === d.packer && +v.round === +d.round; })[0] || null;
  }
  function remindSendRow(iv, d, i) {
    if (!remindTest() && !remindLive()) return '';
    if (remindLive()) return remindLiveRow(iv, d, i);
    var sent = remindSent(iv, d);
    var ready = !d.ready_at || jstNow() >= d.ready_at;
    var why = sent ? '送信済（' + (sent.test ? '試験 · ' : '') + d.round + '回目）' : !ready ? String(d.ready_at).slice(11, 16) + ' から送信できます' :
      !remindCanSend() ? 'ログインした職員だけ送信できます' : '';
    var un = remindUnrec(d).length > 0;
    var needUn = un && !(d.to || []).length;           /* 宛先が未受信アドレスだけ = 確認のチェックが必要 */
    if (!why && needUn) why = '未受信アドレスを確認してチェックすると送信できます';
    var noTo = remindNoTo(d);
    if (!sent && noTo) why = '宛先なし — 担当者が確認';          /* 宛先なし = 他の理由より先に出す */
    return '<div class="c01-rsendrow"><label class="t2"><input type="checkbox" data-rskip="' + i + '"' + (sent ? ' disabled' : '') + '> この業者には送らない</label>' +
      (un ? '<label class="t2 c01-runrec-ok"><input type="checkbox" data-runrec="' + i + '"' + (sent ? ' disabled' : '') + '> 未受信アドレスを確認した（宛先に入れる）</label>' : '') +
      '<span class="c01-flex"></span><span class="t2" data-rwhy="' + i + '">' + esc(why) + '</span>' +
      '<button class="c01-btn-pri" data-rsend="' + i + '"' + (sent ? ' data-done disabled' : (!ready || !remindCanSend() || needUn || noTo ? ' disabled' : '')) + '>送信（試験）</button></div>';
  }
  /* v0.3.37 (R9K Part B-0 · A-1 · A-2): 本番の送信行 — 送れない理由 (直前の確認) を出してボタンを止める · 今日もう送った = 「もう一度送信」 (確認の窓) */
  function remindLiveRow(iv, d, i) {
    var ready = !d.ready_at || jstNow() >= d.ready_at;
    var un = remindUnrec(d).length > 0;
    var needUn = un && !(d.to || []).length;
    var bad = remindCheck(d, false);
    var noTo = remindNoTo(d);
    var today = remindToday(iv, d);
    var why = noTo ? '宛先なし — 担当者が確認' : !ready ? String(d.ready_at).slice(11, 16) + ' から送信できます' :
      !remindCanSend() ? 'ログインした職員だけ送信できます' : needUn ? '未受信アドレスを確認してチェックすると送信できます' : bad.length ? '送信できません: ' + bad[0] : '';
    return '<div class="c01-rsendrow"><label class="t2"><input type="checkbox" data-rskip="' + i + '"> この業者には送らない</label>' +
      (un ? '<label class="t2 c01-runrec-ok"><input type="checkbox" data-runrec="' + i + '"> 未受信アドレスを確認した（宛先に入れる）</label>' : '') +
      '<span class="c01-flex"></span><span class="t2" data-rwhy="' + i + '">' + esc(why) + '</span>' +
      '<button class="c01-btn-pri" data-rsend="' + i + '" data-live="1"' + (!ready || !remindCanSend() || needUn || noTo || bad.length ? ' disabled' : '') + '>' +
      (today ? 'もう一度送信' : '送信') + '</button></div>';
  }
  function sendRemindLive(ivNo, d, btn, unOk) {
    var iv = ivById(ivNo);
    if (!remindLive() || !remindCanSend() || !d || remindNoTo(d)) return;
    var nUn = remindUnrec(d).length;
    if (nUn && !(d.to || []).length && !unOk) return;
    var bad = remindCheck(d, unOk);
    if (bad.length) { toast('送信できません: ' + bad[0], 'error'); return; }
    var rc = remindRecips(d, unOk);
    var today = remindToday(iv, d);
    if (today && !window.confirm('本日すでに送信済みです（' + staffName(today.by) + ' ' + String(today.at || '').slice(11, 16) + '）。'+'\n' + 'もう一度送信しますか？')) return;
    if (!today && !window.confirm(d.packer + ' に催促メールを送信します（宛先 ' + rc.to.length + '件 · CC ' + rc.cc.length + '件 · あなたのメールから）。よろしいですか？')) return;
    var subj = (d.reply_to ? 'RE: ' : '') + d.subject;
    var html = signed(d.body_html || ('<pre>' + esc(d.body_text || '') + '</pre>'));
    btn.disabled = true;
    btn.textContent = '送信中…';
    S.src.sendMailLive({ subject: subj, html: html, to: rc.to, cc: rc.cc, draft: d, unOk: !!unOk }).then(function () {
      return writeAction(mkAction('reminder_sent', { iv: ivNo, ct: null, field: null, source: null,
        value: { packer: d.packer, round: +d.round, stage: d.stage, subject: subj, to: rc.to, cc: rc.cc, to_n: rc.to.length, cc_n: rc.cc.length, test: false,
          again: !!today, unreceived: nUn, unreceived_ok: !!(nUn && unOk), reply: !!d.reply_to } }));
    }).then(function () {
      toast('送信しました（' + d.packer + ' · ' + d.round + '回目 · 宛先 ' + rc.to.length + '件 · CC ' + rc.cc.length + '件）', 'ok');
      openRemind(ivNo);
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = today ? 'もう一度送信' : '送信';
      toast('送信できませんでした: ' + e.message, 'error');
    });
  }
  function sendRemindTest(ivNo, d, btn, unOk) {
    var m = remindMode();
    var iv = ivById(ivNo);
    if (!remindCanSend() || !d || remindSent(iv, d) || remindNoTo(d)) return;
    var nUn = remindUnrec(d).length;
    if (nUn && !(d.to || []).length && !unOk) return;          /* 未受信アドレスだけの宛先 = 確認のチェックなしでは送らない (#216) */
    var subj = '[test] ' + (d.reply_to ? 'RE: ' : '') + d.subject;
    var orig = '[test] 実際の宛先 To ' + (d.to || []).length + '件 · CC ' + (d.cc || []).length + '件' +
      (nUn ? ' · 未受信 ' + nUn + '件（' + (unOk ? '確認済' : '入れない') + '）' : '') + (d.reply_to ? ' · 返信（同じ BKG の受信メール）' : '') +
      '（試験送信 · 業者には送っていません）';
    var html = '<p style="color:#888">' + esc(orig) + '</p>' + signed(d.body_html || ('<pre>' + esc(d.body_text || '') + '</pre>'));
    btn.disabled = true;
    btn.textContent = '送信中…';
    S.src.sendMailTest({ subject: subj, html: html, to: m.to }).then(function () {
      return writeAction(mkAction('reminder_sent', { iv: ivNo, ct: null, field: null, source: null,
        value: { packer: d.packer, round: +d.round, stage: d.stage, subject: subj, to: [m.to], cc: [], test: true,
          unreceived: nUn, unreceived_ok: !!(nUn && unOk), reply: !!d.reply_to } }));
    }).then(function () {
      toast('試験送信しました（' + d.packer + ' · ' + d.round + '回目 · 試験用アドレス）', 'ok');
      openRemind(ivNo);
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = '送信（試験）';
      toast('送信できませんでした: ' + e.message, 'error');
    });
  }

  /* ── v0.3.26 (R8B Part E-2 · 決定 #219): 通関書類 (参考) — 通関業者のメール (D/R · E/D · 輸出許可書) · 値には使わない · 開くだけ ── */
  /* ── v0.3.27 (R8C Part F · 決定 #226): 「他社のコンテナ」 — 他の会社のコンテナ 1 台 (写真 + 書類) が当社のメールに混ざった時。
     その CT の写真と書類だけ この IV から外す (同じメールの他の CT はそのまま · 原本は消さない · 元に戻す · 次の判定で枠が空く) ── */
  /* v0.3.126 (R12Y191U36 Part 0-a): 「IVに連結」 した書類 — カードは処理すると確認・入力から消える (カードの 「元に戻す」 が出ない) ので
     IV の見出し 「追加書類 n」 からも 元に戻す。読むのは _actions の記録 (今日 · 前日 = 30 秒ごとに読む範囲) だけ · 元に戻すと 押す記録 (undo) は
     カードの 「元に戻す」 と同じ (undoLinkChain · 「連結して確認」 の値も両方) · 判定の決まりは変えない (エンジンの undo と同じ記録) */
  function linkList(iv, ov) {
    if ((C01.RULES || {}).linkUndoList === false) return [];
    return allActions().filter(function (a) { return a.action === 'link_iv' && a.iv === iv.iv_no && a.action_id && !(ov.undone && ov.undone[a.action_id]); });
  }
  function undoLinkChain(aid, qid, ivNo, ct) {
    var ov0 = overlay();
    var more = qid ? allActions().filter(function (x) {
      return x.queue_id === qid && (x.action === 'confirm_value' || x.action === 'manual_input') && !(ov0.undone && ov0.undone[x.action_id]);
    }) : [];
    var chain = writeAction(mkAction('undo', { iv: ivNo || null, ct: ct || null, field: null, value: { action_id: aid }, source: null, queue_id: null }));
    more.forEach(function (x) {
      chain = chain.then(function () { return writeAction(mkAction('undo', { iv: x.iv || null, ct: x.ct || null, field: null, value: { action_id: x.action_id }, source: null, queue_id: null })); });
    });
    return chain.then(function () { return more.length; });
  }
  function linkModeText(v) {
    v = v || {};
    return v.mode === 'attach' ? '既にある行の追加書類' : v.move_to_slot ? '今の行を移して連結' : v.scope === 'packer_all' ? '業者の空き枠すべて' : '枠に連結';
  }
  function openLinked(ivNo) {
    var iv = ivById(ivNo), ov = overlay();
    var xs = iv ? linkList(iv, ov) : [];
    S.modal = { kind: 'linked', iv: ivNo };
    var html = '<div class="c01-mh"><b>追加書類（IVに連結）</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv ? iv.bkg_no : '') + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p class="c01-note2">この IV に 「IVに連結」 した書類です（今日 · 前日の記録）。間違いなら 「元に戻す」 — 次の判定で 連結の前に戻ります。</p><ul class="c01-customs-list" id="linked-list">' +
      xs.map(function (x, i) {
        var v = x.value || {}, nm = (v.names || []).slice(0, 3).join(' · ') + ((v.names || []).length > 3 ? ' …' : '');
        return '<li><span>' + esc(nm || '（ファイル名なし）') + '</span> <span class="t2">' + esc(linkModeText(v)) + ' · ' + esc(staffName(x.by)) + ' · ' +
          esc(String(x.at || '').slice(0, 16).replace('T', ' ')) + '</span> <button class="c01-btn-sub" data-lnkundo="' + i + '">元に戻す</button></li>';
      }).join('') + '</ul></div>';
    showModal(html);
    $('c01-modal').querySelectorAll('[data-lnkundo]').forEach(function (b) {
      b.onclick = function () {
        if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
        var x = xs[+b.getAttribute('data-lnkundo')];
        if (!window.confirm('この連結を元に戻しますか？\n（次の判定で 連結の前に戻ります · 書類は 確認・入力 に戻ります）')) return;
        undoLinkChain(x.action_id, x.queue_id, ivNo, x.ct).then(function (n) { closeModal(); render(); toast(n ? '元に戻しました（連結 + 確認した値 ' + n + '）' : '元に戻しました（次の判定で反映）', 'success'); });
      };
    });
  }
  function otherList(iv, ov) {
    var out = (iv.other_cts || []).filter(function (x) { return !(ov.undone && ov.undone[x.action_id]); });
    var seen = {};
    out.forEach(function (x) { seen[x.container_id] = 1; });
    Object.keys(ov.other || {}).forEach(function (cid) {
      var a = ov.other[cid];
      if (!seen[cid] && a.iv === iv.iv_no) out.push({ container_id: cid, ct: a.ct, action_id: a.action_id, by: a.by, at: a.at, pending: true });
    });
    return out;
  }
  function otherCtAction(iv, r, qid) {
    if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return null; }
    var st0 = statusOf(r, iv, overlay()).st;                       /* v0.3.45 (R9W 0-3): 確認済 · 自動OK の行 = 一言 */
    if (!window.confirm((st0 === '確認済' || st0 === '自動OK' ? '確認済 / 自動OK の行です — この IV から外します（元に戻せる）\n\n' : '') +
      'この行（' + (r.ct || 'CT 不明') + '）を「他社のコンテナ」にしますか？\n' +
      '（この CT の写真と書類だけ この IV から外します · 同じメールの他の CT はそのまま · ファイルは消しません · 次の判定で枠が空きます · 元に戻せます）')) return null;
    var a = mkAction('other_ct', { iv: iv.iv_no, ct: r.ct || null, field: null, value: { container_id: r.container_id }, source: null, queue_id: qid || null });
    return writeAction(a).then(function () { toast('「他社のコンテナ」にしました（次の判定で反映 · 元に戻す = IV の「他社のコンテナ」）', 'success'); return a; });
  }
  /* v0.3.45 (R9W Part 0-3 · #290): 実況表の行の 「⋯」 = この行の操作。自動OK · 確認済 の行も 「他社のコンテナ」 を押せる
     (前は 横の窓の 編集モード でない時だけ → 確認済 · 自動OK の行では出なかった)。「搬入票ではない」 = 今まで通り この行の開いている確認カードに書類がある時だけ */
  function openRowMenu(key) {
    var f = findRow(key);
    if (!f) return;
    var iv = f.iv, r = f.r, ov = overlay();
    var qs = ((S.queue && S.queue.items) || []).filter(function (q) { return q.container_id === r.container_id; });
    var pn = pnFiles(qs, ov);
    var st0 = statusOf(r, iv, ov).st;
    S.modal = { kind: 'rowmenu', key: key };
    var html = '<div class="c01-mh"><b>この行の操作</b><span class="mono">' + esc((r.ct || '（CT 不明）') + ' · ' + iv.iv_no) + '</span><span class="t2">' + esc(st0) + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<div class="c01-side-btns c01-side-other">' +
      '<button id="rm-otherct" class="c01-btn-ghost2 danger" title="他の会社のコンテナです — この CT の写真と書類だけ この IV から外します（ファイルは消しません · 元に戻せます）">他社のコンテナ</button>' +
      (pn.length ? '<button id="rm-notours" class="c01-btn-ghost2 danger" title="この行の書類は搬入票ではありません（ファイルは消しません · 元に戻せます）">搬入票ではない</button>' : '') +
      (mergePickEligible(iv, r) ? '<button id="rm-mergepick" class="c01-btn-ghost2" title="同じコンテナの別の行（再送 · 読み違い）と 1 行にまとめます（記録 · 元に戻せます）">他の行とまとめる</button>' : '') +   /* v0.3.80 (R12Y51 · #399) */
      (mergeRowsOn() && mergesInto(r).length ? '<button id="rm-mergeundo" class="c01-btn-ghost2" title="「まとめる」 を取り消して 元の 2 行に戻します（次の判定で反映）">まとめを元に戻す</button>' : '') +
      (movePhotosOk(iv, r) ? '<button id="rm-movephotos" class="c01-btn-ghost2" title="この行の写真を選んで 同じ IV の別の CT の行へ移します（2 台分が 1 通で来た時 · 記録 · 元に戻せます）">写真を移す</button>' : '') + '</div>' +   /* v0.3.108 (R12Y141 · D-262 (나)) */
      '<p class="c01-note2">他社のコンテナ = この CT の写真と書類だけ この IV から外します（ファイルは消えません · 元に戻す = IV の 「他社のコンテナ」）。' +
      (st0 === '確認済' || st0 === '自動OK' ? '<br>確認済 / 自動OK の行です — この IV から外します（元に戻せる）' : '') + '</p></div>';
    showModal(html, 'c01-modal-rowmenu');
    $('rm-otherct').onclick = function () {
      var oq = qs.filter(function (q) { return !queueState(q, ov).done; })[0];
      var p = otherCtAction(iv, r, oq ? oq.queue_id : null);
      if (p) p.then(function () { closeModal(); render(); });
    };
    if ($('rm-notours')) $('rm-notours').onclick = function () { closeModal(); notHannyuhyo(pn[0], null); };
    if ($('rm-mergepick')) $('rm-mergepick').onclick = function () { openMergePick(iv.iv_no, r.container_id); };   /* v0.3.80 (R12Y51 · #399) */
    if ($('rm-movephotos')) $('rm-movephotos').onclick = function () { openMovePhotos(key); };   /* v0.3.108 (R12Y141 · D-262 (나)) */
    if ($('rm-mergeundo')) $('rm-mergeundo').onclick = function () {
      if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
      var ms = mergesInto(r);
      if (!window.confirm('「まとめる」 を元に戻しますか？（' + ms.length + ' 件 · 次の判定で 2 行に戻ります）')) return;
      var chain = Promise.resolve();
      ms.forEach(function (m) { chain = chain.then(function () { return writeAction(mkAction('undo', { iv: iv.iv_no, ct: r.ct || null, field: null, value: { action_id: m.action_id }, source: null, queue_id: null })); }); });
      chain.then(function () { closeModal(); render(); toast('まとめを元に戻しました（次の判定で反映）', 'success'); });
    };
  }
  /* ── v0.3.108 (R12Y141 Part 1 · D-262 (나) · #479 · #482): 「写真を移す」 — 1 通に 2 台分の写真が来た時など、この行の写真を選んで
     同じ IV の 別の CT の行へ移す (_actions assign_photos · 誰 · いつ · 何枚 · どこ → どこ)。エンジン act_assign_from_row (CT の行の写真も受け付ける) ·
     s3_photo_move_recheck (移した 2 行 = 要確認)。元に戻す = この窓の 「移した記録」。別の IV へは移せない (同じ IV の行だけ) ── */
  function movePhotosOn() { return !!(C01.RULES || {}).movePhotos; }
  function moveTargets(iv, r, ov) {
    return (iv.rows || []).filter(function (y) { return y.container_id !== r.container_id && y.ct && !(ov.other && ov.other[y.container_id]); });
  }
  function movePhotosOk(iv, r) { return movePhotosOn() && !!r.ct && (r.photos || 0) > 0 && moveTargets(iv, r, overlay()).length > 0; }
  /* 移した元の CT = 写真の パスの フォルダ (IV/CT/ファイル) — _actions の value は エンジン schema どおり {paths} だけ (何枚 = paths の数 · 先 = ct) */
  function moveFromCt(a) {
    var cs = {};
    ((a.value && a.value.paths) || []).forEach(function (p) { var q = String(p).split('/'); cs[q.length >= 3 && q[0] === a.iv && q[1].charAt(0) !== '_' ? q[1] : '?'] = 1; });
    var k = Object.keys(cs);
    return k.length === 1 && k[0] !== '?' && k[0] !== a.ct ? k[0] : null;
  }
  function moveRecords(ivNo) {
    var undone = {};
    allActions().forEach(function (a) { if (a.action === 'undo' && a.value && a.value.action_id) undone[a.value.action_id] = 1; });
    return allActions().filter(function (a) { return a.action === 'assign_photos' && a.iv === ivNo && !!moveFromCt(a) && !undone[a.action_id]; });
  }
  function openMovePhotos(key) {
    var f = findRow(key);
    if (!f) return;
    var iv = f.iv, r = f.r;
    var go = function () {
      var ov = overlay(), d = photosOf(key) || { list: [] }, list = d.list || [], tg = moveTargets(iv, r, ov), tno = {};
      (buildGroups().groups || []).forEach(function (g) { if (g.iv.iv_no === iv.iv_no) g.rows.forEach(function (x) { if (x.r) tno[x.r.container_id] = x.no; }); });
      S.modal = { kind: 'movephotos', key: key, pick: {}, to: null };
      var recs = moveRecords(iv.iv_no);
      var html = '<div class="c01-mh"><b>写真を移す</b><span class="mono">' + esc((r.ct || '') + ' · ' + iv.iv_no) + '</span><span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
        '<p class="c01-note2">1. 移す写真を押して選ぶ（何枚でも）　2. 移す先の行を選ぶ　3. 「移す」。移した 2 行は 次の判定で 要確認 になります（同じ IV の行だけ · 元に戻せます）。</p>' +
        (list.length ? '<div class="c01-mvgrid" id="mv-grid">' + list.map(function (p, i) {
          return '<label class="c01-mvph" data-mvi="' + i + '"><img alt="" data-mvimg="' + i + '"><span><input type="checkbox" data-mvchk="' + i + '"> ' + esc(String(p.no || i + 1)) + ' · ' + esc(p.label || p.kind || '') + '</span></label>';
        }).join('') + '</div>' : '<p class="c01-warn2">この行の写真の一覧がありません（実況表を再読み込みしてください）</p>') +
        '<div class="c01-mvto" id="mv-to"><b>移す先の行</b>' + tg.map(function (y) {
          return '<label class="c01-choice"><span><input type="radio" name="mv-to" value="' + esc(y.container_id) + '"> ' + esc((tno[y.container_id] ? 'No ' + tno[y.container_id] + ' · ' : '') + y.ct) + '</span>' +
            '<span class="s">' + esc(statusOf(y, iv, ov).st + ' · 写真 ' + (y.photos || 0) + '枚') + '</span></label>';
        }).join('') + '</div>' +
        (recs.length ? '<div class="c01-rpast" id="mv-recs"><b>移した記録</b>' + recs.map(function (a, i) {
          return '<p>' + esc(staffName(a.by) + ' · ' + String(a.at || '').slice(0, 16).replace('T', ' ') + ' · ' + (a.value.paths || []).length + '枚 · ' + moveFromCt(a) + ' → ' + a.ct) +
            ' <button class="c01-btn-sub" data-mvundo="' + i + '">元に戻す</button></p>';
        }).join('') + '</div>' : '') +
        '</div><div class="c01-mf"><span class="t2">記録: ' + esc(S.me ? S.me.name : '（担当者を選んでください）') + ' · 誰 · いつ · 何枚 · どこ → どこ を _actions に記録</span><span class="c01-flex"></span>' +
        '<button id="mv-go" class="c01-btn-pri" disabled>移す</button></div>';
      showModal(html);
      var m = $('c01-modal');
      var upd = function () {
        var n = Object.keys(S.modal.pick).length;
        $('mv-go').disabled = !(n && S.modal.to);
        $('mv-go').textContent = n ? n + '枚を移す' : '移す';
      };
      m.querySelectorAll('[data-mvchk]').forEach(function (el) {
        el.onchange = function () {
          var i = el.getAttribute('data-mvchk');
          if (el.checked) S.modal.pick[i] = 1; else delete S.modal.pick[i];
          var lb = m.querySelector('[data-mvi="' + i + '"]');
          if (lb) lb.classList.toggle('on', el.checked);
          upd();
        };
      });
      m.querySelectorAll('input[name="mv-to"]').forEach(function (el) { el.onchange = function () { S.modal.to = el.value; upd(); }; });
      m.querySelectorAll('[data-mvundo]').forEach(function (b) {
        b.onclick = function () {
          if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
          var a0 = recs[+b.getAttribute('data-mvundo')];
          if (!window.confirm('写真の移動（' + (a0.value.paths || []).length + '枚 · ' + moveFromCt(a0) + ' → ' + a0.ct + '）を元に戻しますか？（次の出力で 元の行に戻ります）')) return;
          writeAction(mkAction('undo', { iv: iv.iv_no, ct: a0.ct, field: null, value: { action_id: a0.action_id }, source: null, queue_id: null }))
            .then(function () { closeModal(); render(); toast('元に戻しました（次の出力で反映）', 'success'); });
        };
      });
      $('mv-go').onclick = function () {
        if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
        var to = tg.filter(function (y) { return y.container_id === S.modal.to; })[0];
        var paths = Object.keys(S.modal.pick).map(function (i) { return list[+i] && list[+i].path; }).filter(Boolean);
        if (!to || !paths.length) return;
        if (!window.confirm(paths.length + '枚を ' + r.ct + ' → ' + to.ct + ' の行へ移します。\n移した 2 行は 次の判定で 要確認 になります（元に戻せます）。')) return;
        var a = mkAction('assign_photos', { iv: iv.iv_no, ct: to.ct, field: null, value: { paths: paths }, source: null, queue_id: null });
        writeAction(a).then(function () { closeModal(); render(); toast(paths.length + '枚を移しました（次の出力で反映 · 2 行とも 要確認）', 'success'); });
      };
      /* 小さい写真: このタブが読む (写真ページと同じ · 2 枚ずつ) */
      var next = 0;
      var one = function () {
        var i = next++;
        if (i >= list.length || !S.modal || S.modal.kind !== 'movephotos') return Promise.resolve();
        var rel = list[i].path;
        var pu = isFolder() ? S.src.resolveUrl(rel) : Promise.resolve(S.src.fileUrl(rel));
        return pu.then(function (u) { return u ? fetch(u).then(function (x) { if (!x.ok) throw new Error('http' + x.status); return x.blob(); }) : null; })
          .then(function (b) { var im = m.querySelector('[data-mvimg="' + i + '"]'); if (b && im) im.src = URL.createObjectURL(b); })
          .catch(function () { /* 読めない写真 = 番号だけ */ }).then(one);
      };
      Promise.all([one(), one()]);
    };
    if (!S.photos[iv.iv_no]) loadPhotos(iv.iv_no).then(go); else go();
  }
  C01.moveTargets = moveTargets;
  C01.moveRecords = moveRecords;

  function openOtherCts(ivNo) {
    var iv = ivById(ivNo), ov = overlay();
    var xs = iv ? otherList(iv, ov) : [];
    S.modal = { kind: 'otherct', iv: ivNo };
    var html = '<div class="c01-mh"><b>他社のコンテナ</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv ? iv.bkg_no : '') + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p class="c01-note2">この IV から外した他社のコンテナです（写真・書類は消していません）。間違いなら「元に戻す」— 次の判定で行に戻ります。</p><ul class="c01-customs-list">' +
      xs.map(function (x, i) {
        return '<li><span class="mono">' + esc(x.ct || 'CT 不明') + '</span> <span class="t2">' + esc(staffName(x.by)) + ' · ' + esc(String(x.at || '').slice(0, 16).replace('T', ' ')) +
          (x.pending ? ' · 反映待ち' : '') + '</span> <button class="c01-btn-sub" data-othundo="' + i + '">元に戻す</button></li>';
      }).join('') + '</ul></div>';
    showModal(html);
    $('c01-modal').querySelectorAll('[data-othundo]').forEach(function (b) {
      b.onclick = function () {
        if (!S.me) { toast('担当者を選んでください（右上）', 'warn'); return; }
        var x = xs[+b.getAttribute('data-othundo')];
        var a = mkAction('undo', { iv: ivNo, ct: x.ct || null, field: null, value: { action_id: x.action_id }, source: null, queue_id: null });
        writeAction(a).then(function () { closeModal(); render(); toast('元に戻しました（次の判定で行に戻ります）', 'success'); });
      };
    });
  }
  function suspectBadge(r) {
    var cs = r.confirmed_suspect || {}, ws = (cs.why || []).map(function (k) { return OTHER_WHY[k] || k; });
    if (cs.contradict) ws.push('確認（' + String(cs.contradict.confirmed_at || '').slice(0, 16).replace('T', ' ') + '）の後で この CT の書類が 「搬入票ではない」（' +
      String(cs.contradict.excluded_at || '').slice(0, 16).replace('T', ' ') + '）');
    return '<span class="c01-suspect" title="' + esc('他社のコンテナの疑い — ' + ws.join(' · ') + '（確認済のまま · 他の会社のコンテナなら 「⋯」 → 「他社のコンテナ」）') + '">他社の疑い</span>';
  }
  function otherCandNote(r) {
    var w = r && r.other_ct_cand;
    return w && w.length ? '<p class="c01-note2 c01-othcand">他社のコンテナ候補 — ' + esc(w.map(function (k) { return OTHER_WHY[k] || k; }).join(' · ')) +
      '（他の会社のコンテナなら「他社のコンテナ」）</p>' : '';
  }
  var OTHER_WHY = { 'シール形式': 'シールの形がこのブッキングの船社と違う', '他社搬入票候補': '書類の宛名・荷主が他の会社', '搬入票ではない(人)': 'この CT の書類が「搬入票ではない」になっている' };
  function openCustoms(ivNo) {
    var iv = ivById(ivNo);
    var xs = (iv && iv.customs_docs) || [];
    S.modal = { kind: 'customs', iv: ivNo };
    var html = '<div class="c01-mh"><b>通関書類（参考）</b><span class="mono">' + esc(ivNo) + '</span><span class="t2">BKG ' + esc(iv ? iv.bkg_no : '') + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb">' +
      '<p class="c01-note2">通関業者から届いた書類です。搬入票の値（seal · 重量など）には使いません。</p><ul class="c01-customs-list">' +
      xs.map(function (x, i) {
        return '<li><button class="c01-btn-sub" data-cusopen="' + i + '">開く</button> <span>' + esc(x.name) + '</span> <span class="t2">' +
          esc(String(x.received_at || '').slice(0, 16).replace('T', ' ')) + ' 受信</span></li>';
      }).join('') + '</ul></div>';
    showModal(html);
    $('c01-modal').querySelectorAll('[data-cusopen]').forEach(function (b) { b.onclick = function () { openTab(xs[+b.getAttribute('data-cusopen')].path); }; });
  }

  /* ── v0.3.17 (R7P · 決定 #175 · #176): 使い方 (1 画面) — 職員向け。人の名前・メールは書かない · v0.3.48 (R10B · #298): 期間 · 切り替えの文 · 試験表示 を外す ── */
  function openHelp(sid) {
    sid = typeof sid === 'string' ? sid : '';                                       /* v0.3.58 (R11G · #320): 章 id (「？」 · AI の参考) */
    if (S.manual && (S.manual.sections || []).length) { openManual(sid); return; }
    manLoad(sid);
    S.modal = { kind: 'help' };
    var html = '<div class="c01-mh"><b>使い方</b>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div><div class="c01-mb c01-help" id="help-body">' + manLeadHtml() +
      '<p class="c01-help-lead">この TOOL の画面は <b>「見る」（実況表）</b> と <b>「確認・入力」</b> です。<br>' +
      (remindLive() ? '<span class="c01-live">本番</span> 「催促」 の 「送信」 は <b>押した職員のメールから業者へ</b> 送ります（エンジンからは送りません）。' + esc(REMIND_LIVE_NOTE) + ' ' :
        (remindTest() ? '「催促」 の 「送信（試験）」 は試験用アドレスにだけ届きます（業者には送りません）。 ' : '「催促」 は下書きの表示です（この画面からは送りません）。 ')) +
      '「Compass入力」 は ボタンを押すと COMPASS に入力します（ログインした人の権限）。</p>' +
      '<div class="c01-help-grid">' +
      '<section><h4>1. 自分の担当を見る</h4><p>実況表の 「担当港」 で <b>「自分の担当」</b> を押すと、自分の港の IV だけが出ます。「全港」 = 全部。港の名前を押すとその港だけ（複数選べます）。</p></section>' +
      '<section><h4>2. 状況の意味</h4><ul>' +
      '<li><span class="st-ok">自動OK</span> — エンジンの値がそろっています（手で確かめる必要なし）</li>' +
      '<li><span class="st-hum">確認済</span> — 人が確認した値です（青）</li>' +
      '<li><span class="st-ok">自動OK</span> <small class="c01-inmark">✓入力済</small> / <span class="st-hum">確認済</span> <small class="c01-inmark">✓入力済</small> — Compass入力 済みの行（固定 · 色は入力の前の判定のまま）</li>' +
      '<li><span class="c01-help-chk">再確認</span> — 「⚠ 要確認」 を押して値を確かめてください</li>' +
      '<li><span class="st-wait">受信中</span> / <span class="st-wait">メール未着</span> — 書類・写真がまだそろっていません（待ち）</li></ul></section>' +
      (S.guide && (S.guide.items || []).length ? guideHtml() : '<section><h4>3. 確認・入力</h4><ul>' +
      '<li>タブの数字 = 残りの枚数（コンテナ 1 台 = 1 枚）。原本を見て正しい値を選び 「確認して次へ」。</li>' +
      '<li>どの値も違う時は <b>「✎ 修正」</b> で入力 — 人が入れた値が優先されます。</li>' +
      '<li>搬入票でない書類は <b>「搬入票ではない」</b>（ファイルは消えません）。</li>' +
      '<li>他の会社のコンテナが混ざった時は 実況表の行の <b>「⋯」 → 「他社のコンテナ」</b>（自動OK · 確認済 の行も · ファイルは消えません · 元に戻せる = IV の 「他社のコンテナ」）。削除はありません。</li>' +
      '<li><span class="c01-trial" data-regsender-help>業者登録</span> 「業者・IV未定」 の送信元が未登録の時は <b>「業者登録」</b> で業者（・営業所）を選ぶと、約 1 分で その送信元のメールを分類し直します（間違えた時は 「元に戻す」）。</li>' +
      '<li>間違えた時は <b>「元に戻す」</b>。わからない時は 「スキップ（あとで）」。</li></ul></section>') +
      '<section><h4>4. 更新・困った時</h4><ul>' +
      '<li>データは 30 秒ごとに自動で更新されます。TOOL が新しくなった時は <b>Ctrl+Shift+R</b> で読み直してください。</li>' +
      '<li>気づいた点は担当の管理者へ（画面の写真と IV 番号）。</li></ul></section>' +
      '</div></div>';
    showModal(html, 'c01-modal-help');
    if (!S.guide && !manOn() && S.meta && S.meta.tool_guide && !(S.guideMiss && Date.now() - S.guideMiss < 300000) && S.src && S.src.getJson) {   /* エンジンが言った時だけ (無い = 404 なし) · v0.3.58: マニュアルがある時は そちら */
      S.src.getJson(S.meta.tool_guide).then(function (x) { S.guide = x; if (S.modal && S.modal.kind === 'help') openHelp(); })
        .catch(function () { S.guideMiss = Date.now(); });
    }
  }
  /* ── v0.3.58 (R11G · 決定 #320): 使い方マニュアル = エンジン _data/manual.json (engine/ask/manual_ja.md · AI 相談と同じ原本 · ここでは書かない)。
     目次 · 検索 · 章リンク · 「？」 (data-man) → その章へ · 画像 = docs/img (仮名データの画面) · 無い (エンジン 切) = 今までの 使い方 ── */
  var MAN_ID = /^\d+(-\d+)?$/;
  /* v0.3.64 (R12X Part 01 · 決定 #360): 使い方 の一番上 = AI 相談 の案内 (右上 「AI 相談」 ボタンがある時だけ)。
     文 = エンジン manual.json lead (engine/ask/manual_ja.md · AI 相談と同じ原本) · 無い (古いエンジン) = 下の同じ文 */
  var MAN_LEAD = 'わからないことは、画面右上の [btn:AI 相談] にそのまま聞いてください。使える言語：日本語・韓国語・英語・中国語・インドネシア語 など';
  function manLeadHtml() {
    if (!gaskOn()) return '';
    var t = (S.manual && S.manual.lead) || MAN_LEAD;
    return '<p class="c01-man-lead" id="man-lead" role="note">💬 ' + manInline(esc(t)) + '</p>';
  }
  function manOn() { return !!(S.meta && S.meta.manual); }
  function manLoad(sid) {
    if (S.manual || !manOn() || (S.manMiss && Date.now() - S.manMiss < 300000) || !S.src || !S.src.getJson || S.manBusy) return;
    S.manBusy = true;
    S.src.getJson(S.meta.manual).then(function (x) {
      S.manBusy = false;
      if (x && (x.sections || []).length) { S.manual = x; if (S.modal && S.modal.kind === 'help') openManual(sid || ''); }
    }).catch(function () { S.manBusy = false; S.manMiss = Date.now(); });
  }
  function manInline(s) {
    return s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[btn:([^\]]+)\]/g, '<span class="c01-man-btn">$1</span>');
  }
  function manMd(text) {
    var out = [], list = null, para = [];
    function flushP() { if (para.length) { out.push('<p>' + para.join('<br>') + '</p>'); para = []; } }
    function flushL() { if (list) { out.push('</' + list + '>'); list = null; } }
    String(text || '').split('\n').forEach(function (ln) {
      var l = ln.replace(/\s+$/, ''), m;
      if (!l.trim() || /^<!--/.test(l.trim())) { flushP(); flushL(); return; }
      if ((m = l.match(/^!\[([^\]]*)\]\((img\/[a-z0-9_\-]+\.png)\)$/))) {
        flushP(); flushL();
        out.push('<figure class="c01-man-fig"><img src="docs/' + m[2] + '" alt="' + esc(m[1]) + '" loading="lazy"><figcaption>' + esc(m[1]) + '（画面の例 · 仮名データ）</figcaption></figure>');
        return;
      }
      if ((m = l.match(/^\s*-\s+(.*)$/)) || (m = l.match(/^\s*\d+\.\s+(.*)$/))) {
        flushP();
        var kind = /^\s*-\s/.test(l) ? 'ul' : 'ol';
        if (list !== kind) { flushL(); out.push('<' + kind + '>'); list = kind; }
        out.push('<li>' + manInline(esc(m[1])) + '</li>');
        return;
      }
      flushL();
      para.push(manInline(esc(l)));
    });
    flushP(); flushL();
    return out.join('');
  }
  function manQ(sid, label) {
    if (!manOn() || !MAN_ID.test(String(sid || ''))) return '';
    return '<button type="button" class="c01-manq" data-man="' + esc(sid) + '" title="使い方 ' + esc(sid) + (label ? ' ' + esc(label) : '') + ' を開く" aria-label="使い方 ' + esc(sid) + '">？</button>';
  }
  var MANQ_KIND = { '値の違い': '3-2', '値の確認': '3-2', '手入力': '3-3', '写真のCT': '3-8', '写真不足': '2-3', '未分類FAX': '3-7', '業者・IV未定': '3-7',
    '他社搬入票候補': '3-6', '同一候補': '3-4', '確認済の見直し': '2-3', '入力後の差異': '3-11' };
  function manRefs(r) {
    var hid = {};
    ((S.manual && S.manual.sections) || []).forEach(function (s) { if (!manVis(s)) hid[s.id] = 1; });
    var xs = ((r && r.manual_refs) || []).filter(function (x) { return x && MAN_ID.test(String(x.id || '')) && !hid[x.id]; });
    if (!xs.length) return '';
    return '<div class="c01-ask-ref">' + xs.map(function (x) {
      return '<button type="button" class="c01-linkbtn" data-man="' + esc(x.id) + '">参考: 使い方 ' + esc(x.id) + ' ' + esc(x.title || '') + '</button>';
    }).join(' ') + '</div>';
  }
  function manAnswer(r) {
    var t = String((r && r.answer) || '');
    return ((r && r.manual_refs) || []).length ? t.replace(/\n?参考: 使い方 [^\n]*/g, '') : t;
  }
  function manNorm(s) { return String(s || '').normalize('NFKC').toLowerCase(); }
  /* v0.3.90 (R12Y71): エンジン manual.json の admin 章 (8. 許可書の内容確認 · 試行中) = 管理者ログインだけ */
  function manVis(s) { return !(s && s.admin) || isAdmin(); }
  function openManual(sid) {
    var M = S.manual, secs = (M.sections || []).filter(manVis);
    S.modal = { kind: 'help', man: true };
    var toc = secs.filter(function (s) { return s.level === 2; }).map(function (c) {
      var subs = secs.filter(function (s) { return s.level === 3 && s.chapter === c.id; });
      return '<li><a href="#" data-mango="' + esc(c.id) + '">' + esc(c.id) + '. ' + esc(c.title) + '</a>' + (subs.length ? '<ul>' + subs.map(function (s) {
        return '<li><a href="#" data-mango="' + esc(s.id) + '">' + esc(s.id) + ' ' + esc(s.title) + '</a></li>'; }).join('') + '</ul>' : '') + '</li>';
    }).join('');
    var body = secs.map(function (s) {
      var h = s.level === 2 ? '<h3>' + esc(s.id) + '. ' + esc(s.title) + '</h3>' : '<h4>' + esc(s.id) + ' ' + esc(s.title) + '</h4>';
      return '<section class="c01-man-sec lv' + s.level + '" id="man-' + esc(s.id) + '" data-mansec="' + esc(s.id) + '">' + h + manMd(s.text) + '</section>';
    }).join('');
    var html = '<div class="c01-mh"><b>使い方</b> <span class="t2">' + esc(M.title || '') + ' · ' + esc(M.version || '') + ' · ' + esc(M.date || '') + '</span>' +
      '<span class="c01-flex"></span><button class="c01-btn-ghost2" data-close>閉じる</button></div>' +
      '<div class="c01-mb c01-help c01-man" id="help-body">' + manLeadHtml() + '<div class="c01-man-search"><input id="man-q" type="search" placeholder="使い方を検索（例: まとめる · 催促 · 他社）" aria-label="使い方を検索">' +
      '<span class="t2" id="man-n"></span></div><div class="c01-man-wrap"><nav class="c01-man-toc" aria-label="目次"><b>目次</b><ul>' + toc + '</ul></nav>' +
      '<div class="c01-man-body" id="man-body">' + body + '<p class="c01-powered">✦ Powered by LEENAI Automation System</p></div></div></div>';
    showModal(html, 'c01-modal-help');
    var box = $('c01-modal');
    box.querySelectorAll('[data-mango]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); manGo(a.getAttribute('data-mango')); }; });
    $('man-q').oninput = function () { manFilter(this.value); };
    if (sid) manGo(sid);
  }
  function manGo(sid) {
    var el = $('man-' + sid);
    if (!el) return;
    if ($('man-q') && $('man-q').value) { $('man-q').value = ''; manFilter(''); }
    document.querySelectorAll('.c01-man-sec.hit').forEach(function (x) { x.classList.remove('hit'); });
    el.classList.add('hit');
    if (el.scrollIntoView) el.scrollIntoView({ block: 'start' });
  }
  function manFilter(q) {
    var w = manNorm(q).trim().split(/\s+/).filter(Boolean), n = 0, M = S.manual || {};
    (M.sections || []).forEach(function (s) {
      var el = $('man-' + s.id);
      if (!el) return;
      var hay = manNorm(s.title + ' ' + s.text + ' ' + (s.keys || []).join(' '));
      var hit = !w.length || w.every(function (x) { return hay.indexOf(x) >= 0; });
      el.hidden = !hit;
      if (hit && w.length && s.level === 3) n += 1;
    });
    if (w.length) (M.sections || []).forEach(function (s) {                      /* 章の見出し = 中に当たりがあれば出す */
      if (s.level !== 2) return;
      var any = (M.sections || []).some(function (x) { return x.level === 3 && x.chapter === s.id && $('man-' + x.id) && !$('man-' + x.id).hidden; });
      if (any && $('man-' + s.id)) $('man-' + s.id).hidden = false;
    });
    if ($('man-n')) $('man-n').textContent = w.length ? n + ' 件' : '';
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-man]') : null;
    if (!b) return;
    e.preventDefault();
    openHelp(b.getAttribute('data-man'));
  });
  /* v0.3.46 (R9W Part 1 · #290): 操作の一覧 = エンジン _data/tool_guide.json (AI 相談に渡す表と同じ原本 · ここでは書かない) */
  function guideHtml() {
    var g = S.guide;
    return '<section class="c01-guide"><h4>3. 確認・入力 · 操作</h4><ul>' + (g.items || []).map(function (x) {
      return '<li><b>「' + esc(x.button) + '」</b> — ' + esc(x.when) + '<div class="t2">場所: ' + esc(x.where) + (x.undo ? ' · 戻す: ' + esc(x.undo) : '') + '</div></li>';
    }).join('') + (g.delete_note ? '<li class="c01-guide-del">' + esc(g.delete_note) + '</li>' : '') + '</ul></section>';
  }

  function findRow(key) {
    var found = null;
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) { iv.rows.forEach(function (r) { if (rowKey(iv, r) === key) found = { iv: iv, r: r }; }); });
    return found;
  }

  /* ── 要確認 横パネル ── */
  function renderPanel(b) {
    var el = $('c01-panel');
    if (!S.sel) { el.innerHTML = ''; el.hidden = true; return; }
    var f = findRow(S.sel);
    if (!f) { S.sel = null; el.hidden = true; return; }
    var iv = f.iv, r = f.r, ov = b.ov;
    var qs = ((S.queue && S.queue.items) || []).filter(function (q) { return q.container_id === r.container_id; });
    var diffQ = {};
    qs.forEach(function (q) { if (q.field) diffQ[q.field] = q; });
    var doc = qs.map(function (q) { return (q.files || [])[0]; }).filter(Boolean)[0] ||
      rowDocs(r).slice().sort(function (a, b) { return DOC_KIND[docKind(a)][1] - DOC_KIND[docKind(b)][1]; })[0];     /* v0.3.23 (R7W Part B): 搬入票 が先 */     /* v0.3.18 (R7S #13): 項目が無くても 行の書類 (rows[].docs) */
    var ph = (S.photos[iv.iv_no] && (S.photos[iv.iv_no].containers || []).filter(function (c) { return c.container_id === r.container_id; })[0]) || null;
    var firstPhoto = ph && ph.photos && ph.photos[0];
    var editMode = S.editRow === S.sel;
    var fields = editMode ? EDIT_FIELDS.map(function (fd) { return '<div class="c01-pf c01-pf-edit">' + editCell(iv, r, fd, '', ov) + '</div>'; }).join('') : VALUE_FIELDS.map(function (fd) {
      var q = diffQ[fd];
      var st = q ? queueState(q, ov) : null;
      if (q && q.kind === '値の違い' && !st.done) {
        var alts = [];
        Object.keys(q.values || {}).forEach(function (src) { (q.values[src] || []).forEach(function (v) { alts.push([src, v]); }); });
        var pick = S.picks[fd];
        return '<div class="c01-pf"><span class="c01-pl">' + FIELD_LABEL[fd] + '</span><div class="c01-alts">' + alts.map(function (a, i) {
          var on = pick && pick[0] === a[0] && String(pick[1]) === String(a[1]);
          return '<button class="c01-alt' + (on ? ' on' : '') + '" data-pick="' + fd + '" data-i="' + i + '"><span class="s">' + esc(a[0]) + '</span><span class="mono v">' + esc(typeof a[1] === 'number' ? a[1].toLocaleString('en-US') : a[1]) + '</span></button>';
        }).join('') + '</div></div>';
      }
      if (q && q.kind === '手入力' && !st.done) {
        /* v0.3.109 (R12Y145 · 職員の問い合わせ): 読めなかった値 = ここでも ✎ 修正 で入力 (保存 = 確認・入力 の カード と同じ manual_input · 同じ queue_id) */
        return '<div class="c01-pf c01-pf-edit">' + editCell(iv, r, fd, '読めませんでした', ov) + '<div class="c01-note2">原本を見て ✎ 修正 で入力してください（確認・入力 からも入力できます）</div></div>';
      }
      var note = st && st.done ? '確認済' + (st.by ? ' · ' + st.by : '') : '';
      return '<div class="c01-pf c01-pf-edit">' + editCell(iv, r, fd, note, ov) + '</div>';     /* v0.3.15 (R7N G-4): ✎ 修正 */
    }).join('');
    /* v0.3.22 (R7V F-2): 作業日の理由 (WORK_DATE) がある行 · 作業日要確認 の行 = 作業日 ✎ 修正 (他の値と同じ · 人の値が優先 #109 · 学習の記録) */
    var wdNeed = !editMode && ((r.reasons || []).indexOf('WORK_DATE') >= 0 || !!wdDoubt(r));
    if (wdNeed) fields += '<div class="c01-pf c01-pf-edit">' + editCell(iv, r, 'work_date', '', ov) + '</div>';
    /* v0.3.32 (R8W Part A · #256): 作業日 = 枠の予定日 · 読んだ日付が違う時だけ 小さく 「読取: MM/DD」 (警告ではない) */
    var wdRd = !editMode && !wdNeed ? wdReadDiff(r, (r.human || {}).work_date) : '';
    if (wdRd) fields += '<div class="c01-pf c01-wdline"><span class="c01-pl">' + FIELD_LABEL.work_date + '</span><span>' + esc(md(r.work_date)) +
      ' <small class="c01-wdsrc">予定</small> <small class="c01-wdread" title="' + esc('書類・写真から読んだ作業日（表示のみ · 入力・判定には使いません）') + '">読取: ' + esc(md(wdRd)) + '</small></span></div>';
    var needPick = Object.keys(diffQ).filter(function (fd) { return diffQ[fd].kind === '値の違い' && !queueState(diffQ[fd], ov).done; });
    var psQ = qs.filter(function (q) { return q.kind === PHOTO_SET && !queueState(q, ov).done && r.ct; })[0] || null;
    var ready = needPick.length > 0 ? (needPick.every(function (fd) { return S.picks[fd]; }) || (needPick.length === 1 && S.panelInput.trim())) : !!psQ;
    var lostMsg = qs.some(function (q) { var s = queueState(q, ov); return s.mineLost; }) ? '<p class="c01-lost">他の人が先に確認しました</p>' : '';
    el.hidden = false;
    setHdrH();                                                    /* v0.3.21 (R7V F-1): 패널 = 상단 공통 바 밑에서 시작 */
    var phtml = '<div class="c01-overlay" id="panel-bg"></div><aside class="c01-side" role="dialog" aria-label="要確認の詳細">' +
      '<div class="c01-side-h"><div><div class="k">' + (editMode ? '修正（' + esc(statusOf(r, iv, ov).st) + '）' : '要確認') + '</div><div class="mono big">' + esc(r.ct || '（CT 不明）') + '</div><div class="t2">' +
      esc(iv.iv_no + ' · ' + (iv.pol || '') + ' · ' + rowVal(iv, r, 'packer').v + ' ' + rowVal(iv, r, 'plant').v) + '</div></div>' +
      '<button class="c01-x" id="panel-close" aria-label="閉じる">✕</button></div>' +
      '<div class="c01-side-b">' + lostMsg +
      (editMode ? '<p class="c01-reason">値を変えると 確認済（手入力）に変わり、記録されます（✎ 修正 · 元に戻す）' + (compassIsDone(iv) ? ' — <b>COMPASS には入力済み — 修正後に Compass入力 をもう一度</b>' : '') + '</p>' :
        '<p class="c01-reason">' + (reasonInfos(r, qs).map(reasonLine).join('<br>') || esc((r.reasons || []).join(' / '))) + '</p>') +
      '<div class="c01-thumbs"><button id="panel-doc" class="c01-thumb"' + (doc ? '' : ' disabled') + '>' + (doc ? (/\.pdf$/i.test(doc.path || '') ? pdfTag(doc.path, doc.page, true, rotMap(doc)) : imgTag(doc.path, 'c01-thimg', '原本')) : '') + '<span>' + (doc ? esc('原本 ' + (doc.name || '') + (doc.page ? ' p' + doc.page : '')) : '原本なし') + '</span></button>' +
      '<button id="panel-photo" class="c01-thumb"' + (firstPhoto ? '' : ' disabled') + '>' + (firstPhoto ? imgTag(firstPhoto.path, 'c01-thimg', '写真') : '') + '<span>' + (firstPhoto ? esc('写真 ' + (firstPhoto.label || '')) : '写真なし') + '</span></button></div>' +
      fields +
      (needPick.length === 1 ? '<label class="c01-direct">どちらも違う場合は直接入力<input id="panel-input" type="text" placeholder="正しい値" value="' + esc(S.panelInput) + '"></label>' : '') +
      (needPick.length || psQ || editMode ? '' : wdNeed ? '<p class="c01-note2">作業日を原本で確認し、違っていれば ✎ 修正 で直してください</p>' :
          statusOf(r, iv, ov).st === '再確認' ? '<p class="c01-note2">値が合っていれば 「このまま確認（OK）」 · 違っていれば ✎ 修正</p>' : '<p class="c01-note2">ここで確認できる項目はありません — 確認・入力 で処理してください</p>') +
      (!editMode && statusOf(r, iv, ov).st === '再確認' ? '<button id="panel-keep" class="c01-btn-ghost2 c01-keep" title="値を変えずに 確認済 にします（記録 · 元に戻す）">このまま確認（OK）</button>' : '') +
      otherCandNote(r) +
      /* v0.3.27 (R8C Part F · #226): 実況表の横の窓にも 「搬入票ではない」 (この行の 確認 カードの書類) · 「他社のコンテナ」 */
      ((pnFiles(qs, ov).length && !editMode) || otherCtOn() ? '<div class="c01-side-btns c01-side-other">' +     /* v0.3.45 (R9W 0-3): 他社のコンテナ = 修正（編集モード）でも */
        (pnFiles(qs, ov).length && !editMode ? '<button id="panel-notours" class="c01-btn-ghost2 danger" title="この行の書類は搬入票ではありません（ファイルは消しません · 元に戻せます）">搬入票ではない</button>' : '') +
        (otherCtOn() ? '<button id="panel-otherct" class="c01-btn-ghost2 danger" title="他の会社のコンテナです — この CT の写真と書類だけ この IV から外します（ファイルは消しません · 元に戻せます）">他社のコンテナ</button>' : '') + '</div>' : '') +
      (mergePickEligible(iv, r) ? '<div class="c01-side-btns"><button id="panel-mergepick" class="c01-btn-ghost2" title="同じコンテナの別の行（再送 · 読み違い）と 1 行にまとめます（記録 · 元に戻せます）">他の行とまとめる</button></div>' : '') +   /* v0.3.80 (R12Y51 · #399) */
      (rowAskOn() ? '<div class="c01-side-btns"><button id="panel-ask" class="c01-btn-ghost2 c01-askbtn" title="この行について AI に質問します（右横に開きます · カードが無い行も）">AIに相談</button></div>' : '') +
      '<div class="c01-side-btns"><button id="panel-ok" class="c01-btn-big' + (ready ? ' ready' : '') + '"' + (ready ? '' : ' disabled') + (editMode ? ' hidden' : '') + '>' + (ready ? '確認する' : '正しい値を選んでください') + '</button>' +
      '<button id="panel-later" class="c01-btn-ghost2">' + (editMode ? '閉じる' : 'あとで') + '</button></div>' +
      '<p class="c01-foot">記録: ' + esc(S.me ? S.me.name : '（担当者を選んでください）') + '</p>' +
      '</div></aside>';
    setHtml(el, phtml, 6);                                        /* v0.3.15 (R7N F): 変わった所だけ */
    hydrate(el);
    bindEdits(el, iv, r);
    $('panel-close').onclick = $('panel-later').onclick = $('panel-bg').onclick = function () { S.sel = null; S.editRow = null; S.qedit = null; render(); };
    if (doc) $('panel-doc').onclick = function () {
      if (!qs.length) { openTab(doc.path); return; }                 /* 確認・入力 の項目が無い行 = 原本を別タブで */
      S.view = 'input'; S.qsel = qs[0].queue_id; S.sel = null; render();
    };
    if (firstPhoto) $('panel-photo').onclick = function (ev) { openPhotos(ev, S.sel, 0); };
    if ($('panel-ask')) $('panel-ask').onclick = function () { S.rowAsk = { iv_no: iv.iv_no, ct: r.ct || null, container_id: r.container_id }; S.sel = null; S.gDr = false; render(); };
    if ($('panel-keep')) $('panel-keep').onclick = function () { keepRow(iv, r, function () { S.sel = null; S.picks = {}; S.panelInput = ''; render(); }); };
    if ($('panel-notours')) $('panel-notours').onclick = function () { var pq = pnFiles(qs, ov)[0]; if (pq) notHannyuhyo(pq, null); };
    if ($('panel-mergepick')) $('panel-mergepick').onclick = function () { openMergePick(iv.iv_no, r.container_id); };   /* v0.3.80 (R12Y51 · #399) */
    if ($('panel-otherct')) $('panel-otherct').onclick = function () {
      var oq = qs.filter(function (q) { return !queueState(q, ov).done; })[0];
      var p = otherCtAction(iv, r, oq ? oq.queue_id : null);
      if (p) p.then(function () { S.sel = null; render(); });
    };
    el.querySelectorAll('[data-pick]').forEach(function (b2) {
      b2.onclick = function () {
        var fd = b2.getAttribute('data-pick'), i = +b2.getAttribute('data-i');
        var q = diffQ[fd], alts = [];
        Object.keys(q.values || {}).forEach(function (src) { (q.values[src] || []).forEach(function (v) { alts.push([src, v]); }); });
        S.picks[fd] = alts[i];
        S.panelInput = '';
        render();
      };
    });
    var pin = $('panel-input');
    if (pin) pin.oninput = function () { S.panelInput = pin.value; var btn = $('panel-ok'); var ok = !!pin.value.trim() || needPick.every(function (fd) { return S.picks[fd]; }); btn.disabled = !ok; btn.className = 'c01-btn-big' + (ok ? ' ready' : ''); btn.textContent = ok ? '確認する' : '正しい値を選んでください'; };
    $('panel-ok').onclick = function () {
      if (!S.me) { toast('担当者を選んでください', 'warn'); return; }
      var acts = [];
      for (var k = 0; k < needPick.length; k++) {
        var fd = needPick[k], q = diffQ[fd];
        var typed = needPick.length === 1 ? S.panelInput.trim() : '';
        var val = typed || S.picks[fd][1], src = typed ? '手入力' : S.picks[fd][0];
        if (!actSrcOk(src)) src = '手入力';      /* v0.3.71 (R12Y11): 名前の一覧 = エンジン meta.sources.action · v0.3.70 (R12Y10): 「業者フォルダ名」 · 「配送報告書（参考…）」 などは エンジンの出所の名前に無い → 手入力 (人の値) */
        var v = C01.validate.field(fd, val);
        if (!v.ok) { toast(FIELD_LABEL[fd] + ': ' + v.error, 'error'); return; }
        acts.push(mkAction('confirm_value', { iv: iv.iv_no, ct: r.ct, field: fd, value: v.value, source: src, queue_id: q.queue_id }));
      }
      if (psQ) acts.push(photoSetAction(psQ, r.ct));
      Promise.all(acts.map(writeAction)).then(function () { S.sel = null; S.picks = {}; S.panelInput = ''; render(); toast('確認しました', 'success'); });
    };
  }

  /* ── 写真 (大きく · 左右 · サムネイル帯) ── */
  function photosOf(key) {
    var f = findRow(key);
    if (!f) return null;
    var p = S.photos[f.iv.iv_no];
    var c = p && (p.containers || []).filter(function (x) { return x.container_id === f.r.container_id; })[0];
    return { title: f.iv.iv_no + ' / ' + (f.r.ct || ''), list: (c && c.photos) || [] };
  }
  function openLightbox(key, idx) {
    var f = findRow(key);
    var go = function () { S.lb = { key: key, idx: idx || 0 }; renderLightbox(); };
    if (f && !S.photos[f.iv.iv_no]) loadPhotos(f.iv.iv_no).then(go); else go();
  }
  /* ── v0.3.13 (R7L Part E · D-65): 写真 = 同じウィンドウの新しいタブ (photo.html) ──
     - クリックの中で window.open('', 名前) (ポップアップ窓にしない = 3 番目の引数なし · openTab と同じくクリックの中で先に開く)。
       名前 = 'c01-photo-' + 行キーのハッシュ (CT そのものは タブ名 · アドレスに入れない) → 同じコンテナをもう一度押すと そのタブへ (新しいタブを作らない)
     - 新しいタブはログインしない: LEENAI_COMMON のトークンはこのタブのメモリだけ (保存しない) → 写真はこのタブが読み (今と同じ Graph GET)、
       Blob を postMessage で渡す (トークンは渡さない · 同じオリジンの photo.html だけに答える)
     - Shift+クリック = これまでのライトボックス (この画面の上) */
  function hkey(s) {
    var h = 0x811c9dc5;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function photoTabName(key) { return 'c01-photo-' + hkey(key); }
  function keyByHash(h) {
    var out = null;
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) { (iv.rows || []).forEach(function (r) { var k = rowKey(iv, r); if (!out && hkey(k) === h) out = k; }); });
    return out;
  }
  /* ── v0.3.23 (R7W Part B · 형님 15:2x): 「📄」 = その行の値の出典書類 (rows[].docs) を 同じウィンドウの新しいタブ (doc.html · photo.html と同じ方式) ──
     並び: 搬入票 → 計量伝票 → 納品書 · その他 → EIR → Excel (エンジン doc_type · 無ければファイル名で) · 書類が無い行 = 「—」 */
  var DOC_KIND = { hannyuhyo: ['搬入票', 0], keiryo: ['計量伝票', 1], eir: ['EIR', 2], excel: ['Excel', 3], nouhin: ['納品書', 4], vanning_list: ['バンニング表', 4],
    other: ['書類', 5], inspection: ['検査', 9] };   /* v0.3.24 (R7X Part H ②): 検査書類 (COTECNA 等) は最後 · 📄 の数 = 開ける書類 (path あり) */
  function docKind(d) {
    var t = d.doc_type, n = String(d.name || d.path || '');
    if (!t || !DOC_KIND[t]) {
      if (/\.(xlsx|xlsm|xls|csv)$/i.test(n)) t = 'excel';
      else if (/計量/.test(n)) t = 'keiryo';
      else if (/納品/.test(n)) t = 'nouhin';
      else if (/EIR|機器受渡/i.test(n)) t = 'eir';
      else t = 'hannyuhyo';
    }
    return t;
  }
  function rowDocList(r) {
    var src = Array.isArray(r.docs) && r.docs.length ? r.docs : rowDocs(r);
    var seen = {}, out = [];
    src.forEach(function (d) {
      if (!d || !d.path) return;
      var k = d.path + '#' + (d.page || '');
      if (seen[k]) return;
      seen[k] = 1;
      var t = docKind(d), name = d.name || String(d.path).split('/').pop();
      var ext = (String(name).match(/\.([a-z0-9]+)$/i) || [])[1] || '';
      var rot = rotMap(d), pg = d.page || 1;
      out.push({ path: d.path, name: name, page: d.page || null, kind: t, kindText: DOC_KIND[t][0], order: DOC_KIND[t][1], ext: ext.toLowerCase(),
        rot: ((rot[String(pg)] || rot['*'] || 0) + rotMemGet(rotMemKey(d.sha16, pg))) % 360, fields: (d.fields || []).map(function (f) { return FIELD_LABEL[f] || f; }),
        sha16: d.sha16 || '', baseRot: rot[String(pg)] || rot['*'] || 0, docType: d.doc_type || '' });     /* v0.3.77 (R12Y38): 向き = エンジン (baseRot) + 人 (sha16 + ページ) */
    });
    return out.sort(function (a, b) { return a.order - b.order; });
  }
  function docCell(r, key) {
    var n = rowDocList(r).length;
    return n ? ' <button class="c01-docbtn" data-docs="' + esc(key) + '" title="この行の値の出典書類 ' + n + ' 件を新しいタブで表示（搬入票が先）">📄' + n + '</button>' : ' <span class="t2" title="出典書類なし">—</span>';
  }
  function openDocs(key) {
    var h = hkey(key);
    var w = window.open('', 'c01-doc-' + h);
    if (!w) { toast('ブラウザがポップアップを止めました — このサイトのポップアップを許可してください', 'warn'); return; }
    var same = false;
    try { same = /doc\.html$/.test(w.location.pathname) && w.location.search.indexOf('k=' + h) >= 0; } catch (e) { same = false; }
    if (!same) w.location.href = new URL('doc.html?k=' + h, location.href).href;
    try { w.focus(); } catch (e) { /* なし */ }
  }
  function serveDocs(win, h) {
    var send = function (m) { m.k = h; try { win.postMessage(m, msgOrigin()); } catch (e) { /* タブが閉じた */ } };
    if (!S.jik) { send({ t: 'c01-doc-wait' }); return; }
    var key = keyByHash(h);
    if (!key) { send({ t: 'c01-doc-err', msg: 'このコンテナは今の実況表にありません — 実況表から開き直してください' }); return; }
    var f = findRow(key);
    var list = rowDocList(f.r);
    send({ t: 'c01-doc-head', head: { iv: f.iv.iv_no, ct: f.r.ct || '', packer: rowVal(f.iv, f.r, 'packer').v || '', plant: rowVal(f.iv, f.r, 'plant').v || '',
      docs: list.map(function (d) { return { name: d.name, page: d.page, kind: d.kind, kindText: d.kindText, ext: d.ext, rot: d.rot, fields: d.fields, sha16: d.sha16, baseRot: d.baseRot }; }) } });
    var next = 0;
    function one() {
      var i = next++;
      if (i >= list.length) return Promise.resolve();
      var rel = list[i].path;
      var web = /^(xlsx|xlsm|xls|csv)$/.test(list[i].ext) && S.src && typeof S.src.webUrl === 'function' ? S.src.webUrl(rel).catch(function () { return ''; }) : Promise.resolve('');
      var pu = isFolder() ? S.src.resolveUrl(rel) : Promise.resolve(S.src.fileUrl(rel));
      return Promise.all([pu, web]).then(function (x) {
        if (!x[0]) return send({ t: 'c01-doc-file', i: i, err: fileErrText(rel), web: x[1] || '' });
        return fetch(x[0]).then(function (r) { if (!r.ok) throw new Error('http' + r.status); return r.blob(); })
          .then(function (b) { send({ t: 'c01-doc-file', i: i, blob: b, web: x[1] || '' }); });
      }).catch(function () { send({ t: 'c01-doc-file', i: i, err: fileErrText(rel) }); }).then(one);
    }
    return Promise.all([one(), one()]);
  }
  function openPhotos(ev, key, idx) {
    if (ev && ev.shiftKey) { if (ev.preventDefault) ev.preventDefault(); openLightbox(key, idx); return; }
    var h = hkey(key);
    var url = new URL('photo.html?k=' + h + (idx ? '&i=' + idx : ''), location.href).href;
    var w = window.open('', photoTabName(key));
    if (!w) { toast('ブラウザがポップアップを止めました — このサイトのポップアップを許可してください (この画面で表示します)', 'warn'); openLightbox(key, idx); return; }
    var same = false;
    try { same = /photo\.html$/.test(w.location.pathname) && w.location.search.indexOf('k=' + h) >= 0; } catch (e) { same = false; }
    if (same) { try { w.postMessage({ t: 'c01-photo-go', k: h, i: idx || 0 }, msgOrigin()); } catch (e) { /* なし */ } }
    else w.location.href = url;
    try { w.focus(); } catch (e) { /* なし */ }
    if (!S.photoTabs) S.photoTabs = {};
    S.photoTabs[h] = w;
  }
  function msgOrigin() { return location.origin && location.origin !== 'null' ? location.origin : '*'; }
  /* 写真タブ (photo.html) からの要求 → 見出し + 写真 (Blob) を順に返す */
  function photoKindSrc(p) { return { label: p.label || '', fill: p.fill || '', kind: p.kind || '' }; }
  /* v0.3.51 (R10V · #308): 写真ページ 「拡大・補正」 の値の並び — エンジンの値 (行の値) + この行のカードの出処ごとの値 (field_sources) · CT · シール だけ */
  function photoVals(f) {
    var out = {};
    ['ct', 'seal'].forEach(function (fd) {
      var srcs = [];
      qItems().forEach(function (q) {
        if (!f.r.container_id || q.container_id !== f.r.container_id || !q.field_sources || !q.field_sources[fd]) return;
        (q.field_sources[fd] || []).forEach(function (s, i) {
          var nm = srcName(q, fd, i, s);
          if (s && s.value && !srcs.some(function (x) { return x.src === nm && x.value === String(s.value); })) srcs.push({ src: nm, value: String(s.value) });
        });
      });
      out[fd] = { engine: String(f.r[fd] || ''), srcs: srcs };
    });
    return out;
  }
  C01.photoVals = photoVals;
  /* v0.3.118 (R12Y187 Part 1 · エンジン v0.5.274 out_src_name_list): 値の並びの 出処の名前 — エンジンの field_source_names (field_sources と同じ順 ·
     名前が src と違う欄だけ · 例 メール本文) があればその名前 · 無い時 (数が合わない時も) は今までどおり src。src (= 押した時の出処) は変えない */
  function srcName(q, fd, i, s) {
    var ns = q && q.field_source_names && q.field_source_names[fd];
    var fs = (q && q.field_sources && q.field_sources[fd]) || [];
    if (ns && ns.length === fs.length && typeof ns[i] === 'string' && ns[i]) return ns[i];
    return String((s && s.src) || '');
  }
  C01.srcName = srcName;
  /* v0.3.128 (R12Y191U56 Part 0 · エンジン v0.5.322 out_src_name_doc_type): カードの値ボタンの 出処の名前 — values の (出処, 値) と同じ field_sources 項目の
     srcName (例 EIR · 計量票) · 見つからない時は今までどおり values の出処。押した時の出処 (src) は変えない */
  function altName(y, fd, src, v) {
    var fs = (y && y.field_sources && y.field_sources[fd]) || [];
    for (var i = 0; i < fs.length; i++) if (fs[i] && fs[i].src === src && String(fs[i].value) === String(v)) return srcName(y, fd, i, fs[i]);
    return String(src || '');
  }
  C01.altName = altName;
  function servePhotos(win, h) {
    var send = function (m) { m.k = h; try { win.postMessage(m, msgOrigin()); } catch (e) { /* タブが閉じた */ } };
    if (!S.jik) { send({ t: 'c01-photo-wait' }); return; }
    var key = keyByHash(h);
    if (!key) { send({ t: 'c01-photo-err', msg: 'このコンテナは今の実況表にありません — 実況表から開き直してください' }); return; }
    var f = findRow(key);
    var d0 = S.photos[f.iv.iv_no] ? (photosOf(key) || { list: [] }) : null;
    var stale = !d0 || ((f.r.photos || 0) > 0 && (d0.list || []).length !== (f.r.photos || 0));     /* v0.3.24 (R7X Part E ③) */
    (stale ? loadPhotos(f.iv.iv_no, f.iv.photos_sig || undefined) : Promise.resolve()).then(function () {
      var d = photosOf(key) || { list: [] };
      var list = d.list || [];
      var sd = photoSideDocs(f.r);
      send({ t: 'c01-photo-head', head: { iv: f.iv.iv_no, ct: f.r.ct || '', packer: rowVal(f.iv, f.r, 'packer').v || '', plant: rowVal(f.iv, f.r, 'plant').v || '',
        n: list.length, vals: photoVals(f), docs: sd.docs, docsOther: sd.other,
        photos: list.map(function (p, i) { var o = photoKindSrc(p); o.no = p.no || i + 1; o.name = String(p.path || '').split('/').pop(); if (p.box) o.box = p.box; return o; }) } });
      var next = 0;
      function one() {
        var i = next++;
        if (i >= list.length) return Promise.resolve();
        var rel = list[i].path;
        var pu = isFolder() ? S.src.resolveUrl(rel) : Promise.resolve(S.src.fileUrl(rel));
        return pu.then(function (u) {
          if (!u) return send({ t: 'c01-photo-img', i: i, err: fileErrText(rel) });
          return fetch(u).then(function (r) { if (!r.ok) throw new Error('http' + r.status); return r.blob(); })
            .then(function (b) { send({ t: 'c01-photo-img', i: i, blob: b }); });
        }).catch(function () { send({ t: 'c01-photo-img', i: i, err: fileErrText(rel) }); }).then(one);
      }
      return Promise.all([one(), one(), one()]);
    });
  }
  /* ── v0.3.77 (R12Y38 · #382 朴 改善依頼 ①): 写真ページの右 = その CT の 搬入票 (PDF のその行のページ · FAX のページ · Excel) ──
     rows[].docs のうち 搬入票 (エンジン doc_type · 無ければファイル名) と Excel だけ · 複数 = 写真ページの上のタブ · ほかの書類の数 = 「📄 で」 の案内だけ。
     ファイルは 写真ページが見る時に 1 件ずつ頼む (c01-photo-docreq) — 写真と同じく このタブが読み Blob を渡す (写真ページはログインしない · Graph 0) */
  function photoSideDocs(r) {
    var list = rowDocList(r);
    var docs = list.filter(function (d) { return d.kind === 'hannyuhyo' || d.kind === 'excel'; });
    return { docs: docs.map(function (d) {
      return { name: d.name, page: d.page, kind: d.kind, kindText: d.kindText, ext: d.ext, sha16: d.sha16, baseRot: d.baseRot, docType: d.docType, fields: d.fields };
    }), other: list.length - docs.length };
  }
  function servePhotoDoc(win, h, i) {
    var send = function (m) { m.k = h; try { win.postMessage(m, msgOrigin()); } catch (e) { /* タブが閉じた */ } };
    var key = S.jik ? keyByHash(h) : null;
    var f = key ? findRow(key) : null;
    var list = f ? rowDocList(f.r).filter(function (d) { return d.kind === 'hannyuhyo' || d.kind === 'excel'; }) : [];
    var d = list[i];
    if (!d) { send({ t: 'c01-photo-doc', i: i, err: 'この書類は今の実況表にありません — 実況表から開き直してください' }); return; }
    var web = /^(xlsx|xlsm|xls|csv)$/.test(d.ext) && S.src && typeof S.src.webUrl === 'function' ? S.src.webUrl(d.path).catch(function () { return ''; }) : Promise.resolve('');
    var pu = isFolder() ? S.src.resolveUrl(d.path) : Promise.resolve(S.src.fileUrl(d.path));
    Promise.all([pu, web]).then(function (x) {
      if (!x[0]) return send({ t: 'c01-photo-doc', i: i, err: fileErrText(d.path), web: x[1] || '' });
      return fetch(x[0]).then(function (r) { if (!r.ok) throw new Error('http' + r.status); return r.blob(); })
        .then(function (b) { send({ t: 'c01-photo-doc', i: i, blob: b, web: x[1] || '' }); });
    }).catch(function () { send({ t: 'c01-photo-doc', i: i, err: fileErrText(d.path) }); });
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object' || (d.t !== 'c01-photo-req' && d.t !== 'c01-doc-req' && d.t !== 'c01-photo-docreq') || !e.source) return;
    if (e.origin !== location.origin) return;                         /* 同じオリジン (この TOOL) の photo.html · doc.html だけ */
    var h = String(d.k || '').replace(/[^0-9a-f]/g, '').slice(0, 8);
    if (d.t === 'c01-photo-docreq') { servePhotoDoc(e.source, h, Math.max(0, +d.i || 0)); return; }
    (d.t === 'c01-doc-req' ? serveDocs : servePhotos)(e.source, h);
  });
  function openLightboxList(title, list, idx) { S.lb = { title: title, list: list, idx: idx || 0 }; renderLightbox(); }
  function renderLightbox() {
    var el = $('c01-lb');
    if (!S.lb) { el.hidden = true; el.innerHTML = ''; return; }
    var d = S.lb.list ? { title: S.lb.title, list: S.lb.list } : photosOf(S.lb.key);
    if (!d || !d.list.length) { S.lb = null; el.hidden = true; el.innerHTML = ''; toast('このコンテナの写真はまだありません', 'warn'); return; }  /* v0.3.3: 何も起きないのをやめる */
    var n = d.list.length, i = ((S.lb.idx % n) + n) % n;
    S.lb.idx = i;
    var p = d.list[i];
    el.hidden = false;
    el.innerHTML = '<div class="c01-lb" role="dialog" aria-label="写真">' +
      '<div class="c01-lb-h"><span class="mono">' + esc(d.title) + '</span><span class="c">' + (i + 1) + ' / ' + n + ' · ' + esc(p.label || ('写真 ' + (i + 1))) + '</span>' +
      '<span class="c01-flex"></span>' + (C01.zoomBar ? C01.zoomBar('lb-z') : '') + '<button class="c01-lb-x" id="lb-close" aria-label="閉じる">✕</button></div>' +
      '<div class="c01-lb-m"><button class="c01-lb-nav" id="lb-prev" aria-label="前の写真">‹</button>' +
      '<div class="c01-lb-img" id="lb-stage">' + imgTag(p.path, 'c01-lbimg', p.label) + '</div>' +
      '<button class="c01-lb-nav" id="lb-next" aria-label="次の写真">›</button></div>' +
      '<div class="c01-lb-strip">' + d.list.map(function (q, k) {
        return '<button class="c01-lb-th' + (k === i ? ' on' : '') + '" data-go="' + k + '" title="' + esc(q.label || '') + '">' + imgTag(q.path, 'c01-thimg', q.label) + '</button>';
      }).join('') + '</div></div>';
    hydrate(el);
    $('lb-close').onclick = function () { S.lb = null; renderLightbox(); };
    $('lb-prev').onclick = function () { S.lb.idx -= 1; renderLightbox(); };
    $('lb-next').onclick = function () { S.lb.idx += 1; renderLightbox(); };
    el.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { S.lb.idx = +b.getAttribute('data-go'); renderLightbox(); }; });
    /* v0.3.55 (R10Y · ZHAN 提案 · #313): 写真タブと同じ 拡大 · 移動 (js/zoompan.js) — 次の写真 · 閉じる = 元の大きさ (描き直すたびに 1 倍) */
    var img = el.querySelector('.c01-lbimg');
    S.lbzp = null;
    if (C01.ZoomPan && img) S.lbzp = C01.zoomBind(new C01.ZoomPan($('lb-stage'), [img], { onSwipe: function (d) { S.lb.idx += d; renderLightbox(); } }), 'lb-z');
  }
  document.addEventListener('keydown', function (e) {
    if (!S.lb && e.key === 'Escape' && S.askDr && S.view === 'input' && !S.qedit) { askToggle(false); return; }   /* v0.3.36 (R9F · #267): Esc = ドロアーを閉じる */
    if (!S.lb && e.key === 'Escape' && S.gDr && !S.modal) { gaskToggle(false); return; }                              /* v0.3.39 (R9L): 全体の AI 相談も Esc で閉じる */
    if (!S.lb) return;
    if (S.lbzp && S.lbzp.keyHandled(e)) return;                                                                        /* v0.3.55: 拡大中の矢印 = 移動 */
    if (e.key === 'ArrowLeft') { S.lb.idx -= 1; renderLightbox(); }
    if (e.key === 'ArrowRight') { S.lb.idx += 1; renderLightbox(); }
    if (e.key === 'Escape') { S.lb = null; renderLightbox(); }
  });

  /* ── 確認・入力 ── */
  function openQueue() {
    var ov = overlay();
    return qItems().filter(function (q) { return !queueState(q, ov).done && queuePortOk(q) && !faxHidden(q) && !exclHidden(q, ov) && !otherHidden(q, ov) && !noDocWait(q); });
  }
  /* v0.3.2 (R7B): 未分類 FAX — 受信から C01.QUEUE.faxHideAfterDays 日を過ぎたものは既定で隠す (隠すだけ · 消さない) */
  function faxOld(q) {
    var n = (C01.QUEUE && +C01.QUEUE.faxHideAfterDays) || 0;
    var today = (S.info && S.info.today) || (S.jik && S.jik.today);
    if (!n || q.kind !== '未分類FAX' || !q.received_at || !today) return false;
    return addDays(String(q.received_at).slice(0, 10), n) < today;
  }
  function faxHidden(q) { return !S.showOldFax && faxOld(q); }
  function queuePortOk(q) {
    if (!q.iv_no) return true;
    var iv = ((S.jik && S.jik.ivs) || []).filter(function (x) { return x.iv_no === q.iv_no; })[0];
    return !iv || (portOk(iv.pol) && ivLive(iv));
  }
  /* v0.3.22 (R7V Part 0-2 · 決定 #194): 実況表 · 確認・入力 · 件数 = CY CUT ≥ 今日 (JST) の IV だけ (過ぎた IV は隠すだけ · データはそのまま)。
     今日 = _data info.today (エンジンが書いた日) · 無ければ この端末の JST 日付。旧 phase4_report.py:569 (cy_cut < today → 表示しない) と同じ。
     CY CUT が無い IV は表示 (旧は外す — 作業が残っている行を隠さないため) */
  function todayJst() {
    var t = (S.info && S.info.today) || (S.jik && S.jik.today);
    if (t) return String(t).slice(0, 10);
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function ivLive(iv) {
    var c = iv && iv.cy_cut ? String(iv.cy_cut).slice(0, 10) : '';
    return !c || c >= todayJst();
  }
  /* v0.3.91 (R12Y73 · #417): 実況表 IV 見出しの 「CY MM/DD」 — CY CUT ≤ 次の営業日 (今日 CUT を含む) = 急ぎ (日付の文字だけ 色 + 太字 · 表示だけ)。
     営業日 = 土 · 日 · 日本の祝日 (C01.JP_HOLIDAYS = エンジン 催促 is_biz と同じ) 以外。今日 = エンジンの日 と この端末の JST 日付 の 遅い方 (0 時を過ぎたらすぐ 次の日)。
     通関書類の 送付 · 許可 とは関係なく 同じ基準。 */
  function ymdAdd(d, n) { var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  function isBizDay(d) {
    var w = new Date(d + 'T00:00:00Z').getUTCDay();
    if (w === 0 || w === 6) return false;
    var h = C01.JP_HOLIDAYS;
    return !(h && h.days && h.days.indexOf(d) >= 0);
  }
  function nextBizDay(d) { var r = ymdAdd(d, 1); while (!isBizDay(r)) r = ymdAdd(r, 1); return r; }
  function urgentToday() {
    var dev = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10), t = todayJst();
    return dev > t ? dev : t;
  }
  function cyUrgent(cut, today) {
    var c = cut ? String(cut).slice(0, 10) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c)) return false;
    return c <= nextBizDay(today || urgentToday());
  }
  function cyDate(cut) {
    var t = esc(md(cut));
    return cyUrgent(cut) ? '<span class="c01-cyurgent" title="次の営業日までの CUT">' + t + '</span>' : t;
  }
  C01.bizday = { isBizDay: isBizDay, nextBizDay: nextBizDay, cyUrgent: cyUrgent, urgentToday: urgentToday };
  /* 写真枚数の色 (v0.3.10 · 決定 #143 · 表示だけ): 業者ごとの通常範囲 (エンジン meta.photo_range = 10〜90% の 下 −2 · 上 +3 · 週 1 回計算) の外。
     範囲のない業者 (台数 10 未満) · meta がない時 = 旧 実況表 (phase4_report.py · photo_count < 6 or >= 15) と同じ基準 */
  function photoRange(pk) {
    var pr = S.meta && S.meta.photo_range;
    var r = pr && pr.packers && pk ? pr.packers[String(pk).toUpperCase()] : null;
    return r && typeof r.lo === 'number' && typeof r.hi === 'number' ? r : null;
  }
  function photoAlert(n, pk) {
    n = +n || 0;
    var r = photoRange(pk);
    if (r) return n < r.lo || n > r.hi;
    return n <= 5 || n >= 15;
  }
  function photoRangeText(pk) {
    var r = photoRange(pk);
    return r ? 'この業者の通常 ' + r.lo + '〜' + r.hi + '枚の外' : '5枚以下・15枚以上';
  }
  function photoAlertText(n, pk) { return '写真 ' + (+n || 0) + '枚（' + photoRangeText(pk) + '）'; }
  function kindLabel(k) { return (KIND[k] && KIND[k].label) || k; }
  /* v0.3.3 (R7C) → v0.3.15 (R7N Part G-2 · G-2-0): 確認・入力 の原本 = この行と結び付いた書類だけ (項目のファイル + 同じコンテナの別の項目のファイル)。
     「この項目の原本の指定がないため IV の書類を表示」 (IV の書類全部) は やめた — 別の CT の搬入票が出て紛らわしいため。
     ほかの 自動OK · 確認済 の行に使われた書類 · ページは 外す。結び付いた書類が無い時だけ、どの行にも使われていない IV の書類を 「候補」 で 1〜2 件
     (エンジンが 行ごとの書類 rows[].doc_sha16 を出している IV だけ — 無いと 自動OK の行の書類が分からないので候補は出さない)。どれも無い = 「搬入票なし（待ち）」 */
  var CAND_MAX = 2;
  function okRowStatus(iv, r, ov) { var st = statusOf(r, iv, ov).st; return st === '自動OK' || st === '確認済'; }
  function usedByOthers(q, ov) {
    var used = {};
    var mine = q.container_id || null;
    qItems().forEach(function (y) {
      if (!y.container_id || y.container_id === mine) return;
      var x = rowByCid(y.container_id);
      if (!x || !okRowStatus(x.iv, x.r, ov)) return;
      (y.files || []).forEach(function (f) { if (f.sha16) used[f.sha16 + '#' + (f.page || '')] = 1; });     /* ページ単位 (page なし = ファイル全体) */
    });
    var iv = q.iv_no ? ivIndex()[q.iv_no] : null;
    ((iv && iv.rows) || []).forEach(function (r) {
      if (r.container_id === mine || !Array.isArray(r.doc_sha16) || !okRowStatus(iv, r, ov)) return;
      r.doc_sha16.forEach(function (h) { used[h + '#'] = 1; });
    });
    return used;
  }
  function docCands(q, ov) {
    var iv = q.iv_no ? ivIndex()[q.iv_no] : null;
    if (!iv || !(iv.rows || []).some(function (r) { return Array.isArray(r.doc_sha16); })) return { list: [], n: 0 };
    var ph = S.photos[q.iv_no];
    if (!ph) {
      if (!S.qload) S.qload = {};
      if (!S.qload[q.iv_no]) { S.qload[q.iv_no] = 1; loadPhotos(q.iv_no).then(function () { render(); }); }
      return { list: [], n: 0 };
    }
    var used = {};
    (iv.rows || []).forEach(function (r) { (r.doc_sha16 || []).forEach(function (h) { used[h] = 1; }); });
    qItems().forEach(function (y) { if (y.container_id) (y.files || []).forEach(function (f) { if (f.sha16) used[f.sha16] = 1; }); });
    var excl = (ov && ov.excl) || {};
    var left = (ph.docs || []).filter(function (d) {
      return d && d.path && d.sha16 && !used[d.sha16] && !excl[d.sha16] && !/(^|\/)thumbs\.db$|\.db$/i.test(d.path);
    });
    var list = left.length <= CAND_MAX ? left.map(function (d) {
      return { path: d.path, name: String(d.path).split('/').pop(), page: 1, sha16: d.sha16, rotation: d.rotation, cand: true,
        candWhy: 'この IV のどの行にも使われていない書類（' + left.length + '件）' };
    }) : [];
    return { list: list, n: left.length };
  }
  /* v0.3.18 (R7S #1 · #5 · #13): 行の書類 — エンジンの rows[].docs (次の版 · [{path, name, page, sha16, rotation}]) があればそれ ·
     無ければ その行 (container_id) の 確認・入力 項目のファイル。同一コンテナ候補 · 要確認の横パネル · 実況表の 「原本」 で使う */
  function rowDocs(r) {
    var out = [], seen = {};
    var add = function (f) {
      if (!f || !f.path) return;
      var k = f.path + '#' + (f.page || '');
      if (seen[k]) return;
      seen[k] = 1;
      out.push(f.name ? f : Object.assign({}, f, { name: String(f.path).split('/').pop() }));
    };
    if (!r) return out;
    (Array.isArray(r.docs) ? r.docs : []).forEach(add);
    if (r.container_id) qItems().forEach(function (y) { if (y.container_id === r.container_id && DOC_KINDS[y.kind]) (y.files || []).forEach(add); });
    return out;
  }
  /* 同一コンテナ候補の 写真の行 の写真から 扉 · 側面 CT · シール を (無ければ先頭から) 最大 4 枚 */
  var SAME_PH = [[/^(door|closed|door_closed)$|扉|ドア/i, '扉'], [/^side_ct$|側面/i, '側面 CT'], [/^seal$|シール|seal/i, 'シール']];
  function samePhotos(q) {
    var ph = q && q.same && S.photos[q.iv_no];
    if (!ph) return [];
    var c = (ph.containers || []).filter(function (x) { return x.container_id === q.same.photo.container_id; })[0];
    var list = (c && c.photos) || [];
    var out = [];
    SAME_PH.forEach(function (k) {
      list.forEach(function (p, i) {
        if (out.length >= 4 || out.some(function (o) { return o.i === i; })) return;
        if (k[0].test(String(p.kind || p.label || '')) || (k[1] === '扉' && /^door_closed$/.test(String(p.fill || '')))) out.push({ p: p, i: i, kind: k[1] });
      });
    });
    if (!out.length) list.slice(0, 3).forEach(function (p, i) { out.push({ p: p, i: i, kind: '' }); });
    return out;
  }
  function qFilesInfo(q) {
    if (q.kind === SAME) return { files: q.same ? rowDocs(q.same.fax) : [], cands: 0 };
    var own = (q.files || []).filter(function (f) { return f && f.path; });
    if (q.kind === '写真のCT' || q.kind === PHOTO_SET || q.kind === '未分類FAX' || q.kind === HOLD || !q.iv_no) return { files: own, cands: 0 };
    var ov = overlay();
    var used = usedByOthers(q, ov);
    var fs = linkedFiles(q).filter(function (f) { return !f.sib || !(f.sha16 && (used[f.sha16 + '#' + (f.page || '')] || used[f.sha16 + '#'])); });
    if (fs.length) return { files: fs, cands: 0 };
    var c = docCands(q, ov);
    return { files: c.list, cands: c.n };
  }
  function qFiles(q) { return qFilesInfo(q).files; }
  /* 選んでいなければ 画面に出せるファイル (PDF · 画像) を先に — 名前に「搬入」があればそれ (Excel などが先頭だと「表示できません」になるため) */
  function curFileIdx(q) {
    var fs = qFiles(q), n = fs.length;
    if (!n) return 0;
    if (S.qfile[q.queue_id] !== undefined) return Math.min(Math.max(0, +S.qfile[q.queue_id] || 0), n - 1);
    var showable = function (f) { return /\.(pdf|png|jpe?g|gif|svg|webp|bmp)$/i.test(f.path || ''); };
    for (var k = 0; k < n; k++) if (showable(fs[k]) && /搬入/.test(fs[k].name || fs[k].path || '')) return k;
    for (var j = 0; j < n; j++) if (showable(fs[j])) return j;
    return 0;
  }
  function renderInput() {
    var ov = overlay();
    if (S.qkind === SND && !(sndOn() && S.snd)) S.qkind = 'all';   /* v0.3.40 (R9M Part A): 発信者未登録 が無いエンジン = すべて */
    var all0 = ((S.queue && S.queue.items) || []).filter(queuePortOk);
    var oldFaxN = all0.filter(faxOld).length;
    var qc = queueCards(ov);
    var all = qc.all, cards = qc.cards;
    S.cards = cards;
    /* v0.3.11 (R7J Part A · B): 一覧 = カード (コンテナ 1 台 = 1 枚) · 終わったカードは一覧から外れる (「完了」で見られる) · 進み具合 = 枚数 */
    var doneN = cards.filter(function (cd) { return cd.done; }).length;
    var ivOk = function (cd) { return !S.qiv || cardIv(cd).indexOf(S.qiv) >= 0; };
    var counts = { all: cards.filter(function (cd) { return !cd.done && ivOk(cd); }).length, done: doneN };
    Object.keys(KIND).forEach(function (k) { counts[k] = cards.filter(function (cd) { return ivOk(cd) && cd.open.some(function (q) { return qkind(q) === k; }); }).length; });
    var vis = cards.filter(function (cd) {
      if (!ivOk(cd)) return false;
      if (S.qkind === 'done') return cd.done;
      if (S.qkind === SND) return false;                         /* v0.3.40 (R9M Part A): 発信者未登録 = 別の一覧 (確認・入力 のカードは出さない) */
      return !cd.done && (S.qkind === 'all' || cd.open.some(function (q) { return qkind(q) === S.qkind; }));
    });
    var firstOf = function (cd) { return (cd.open[0] || cd.items[0]).queue_id; };
    var inVis = function (id) { return vis.some(function (cd) { return cd.items.some(function (q) { return q.queue_id === id; }); }); };
    if (!S.qsel || !inVis(S.qsel)) { S.qsel = vis.length ? firstOf(vis[0]) : null; }
    var q = all.filter(function (x) { return x.queue_id === S.qsel; })[0] || null;
    var card = q ? cardOf(cards, q.queue_id) : null;
    var iv = q && q.iv_no ? ((S.jik && S.jik.ivs) || []).filter(function (x) { return x.iv_no === q.iv_no; })[0] : null;
    var askDr = !!(q && askOn() && S.askDr && q.kind !== '写真のCT');      /* v0.3.36 (R9F · #267): AIに相談 ドロアー (右横 · 막 없음) */
    var html = '<div class="c01-input' + (askDr ? ' c01-askon' : '') + '">';
    var kindKeys = Object.keys(KIND).filter(function (k) {
      if (k === FOREIGN) return all.some(function (y) { return y.kind === FOREIGN; });     /* v0.3.20: 他社搬入票候補 = ある時だけ */
      if (k === REVIEW) return all.some(function (y) { return y.kind === REVIEW; });       /* v0.3.47 (R9Y): 確認済の見直し = ある時だけ */
      if (k === IDIFF) return all.some(function (y) { return y.kind === IDIFF; });         /* v0.3.52 (R10W): 入力後の差異 = ある時だけ */
      if (k === PHOTO_HOLD) return all.some(photoHold);                                    /* v0.3.116 (R12Y178U2): 写真・IV未定 = ある時だけ */
      if (k === DL_FAIL) return all.some(dlFail);                                          /* v0.3.119 (R12Y191U3): 書類のダウンロード失敗 = ある時だけ */
      return (k !== PHOTO_SET && k !== HOLD && k !== SAME && k !== VCHK) || ((S.queue && S.queue.kinds) || []).indexOf(k) >= 0 || (k === SAME && all.some(function (y) { return y.kind === SAME; }));
    });
    html += '<aside class="c01-list" aria-label="作業リスト"><div class="c01-kinds">' +
      [['all', 'すべて']].concat(kindKeys.map(function (k) { return [k, kindLabel(k)]; })).concat([['done', '完了']]).map(function (k) {
        return '<button class="c01-chip' + (S.qkind === k[0] ? ' on' : '') + (k[0] === 'done' ? ' c01-chip-done' : '') + '" data-kind="' + esc(k[0]) + '">' + esc(k[1]) + ' ' + (counts[k[0]] || 0) + '</button>';
      }).join('') + (sndShow() ? '<button class="c01-chip c01-chip-snd' + (S.qkind === SND ? ' on' : '') + '" data-kind="' + esc(SND) + '" title="登録されていない送信元 (確認・入力 の枚数とは別)">' + esc(SND) + ' ' + sndBadgeN() + '</button>' : '') + '</div>' +
      (S.qiv ? '<div class="c01-qiv"><span class="t2">IV で絞り込み:</span> <span class="mono">' + esc(S.qiv) + '</span> <button class="c01-btn-ghost2" id="qiv-clear">解除</button></div>' : '') +
      (oldFaxN ? '<label class="c01-chk" id="fax-old-lab"><input type="checkbox" id="fax-old"' + (S.showOldFax ? ' checked' : '') + '>古い未分類 FAX も表示（受信 ' +
        C01.QUEUE.faxHideAfterDays + '日超 · ' + oldFaxN + '件）</label>' : '') +
      '<div class="c01-prog"><div class="bar"><div style="width:' + (cards.length ? Math.round(doneN / cards.length * 100) : 0) + '%"></div></div><span>' + doneN + ' / ' + cards.length + ' 完了</span></div>' +
      '<div class="c01-items">' + (S.qkind === SND ? sndListHtml() : vis.map(function (cd) {
        var x = cd.open[0] || cd.items[0];
        var on = cd.items.some(function (y) { return y.queue_id === S.qsel; });
        var flds = [];
        cd.items.forEach(function (y) { if (y.field && VALUE_KINDS[y.kind] && flds.indexOf(FIELD_LABEL[y.field]) < 0) flds.push(FIELD_LABEL[y.field]); });
        var last = cd.items.map(function (y) { return queueState(y, ov); }).filter(function (st) { return st.done; })[0] || {};
        return '<button class="c01-item' + (on ? ' on' : '') + (cd.done ? ' done' : '') + '" data-q="' + esc(x.queue_id) + '" data-card="' + esc(cd.key) + '">' +
          '<span class="r1">' + cd.kinds.map(function (k) { k = (k === HOLD && photoHold(x)) ? PHOTO_HOLD : (k === HOLD && dlFail(x)) ? DL_FAIL : k; return '<span class="k" style="color:' + KIND[k].color + '">' + esc(kindLabel(k)) + '</span>'; }).join('<span class="t2"> · </span>') +
          '<span class="c01-flex"></span>' + (x.cut_passed ? '<span class="c01-cutpast" title="CY CUT が過ぎた IV です（COMPASS の値が確定値と違う間 7 日まで表示）">CUT 経過</span>' : '') + '<span class="cy">CY ' + esc(md(x.cy_cut) || '—') + '</span></span>' +   /* v0.3.110 (R12Y155 · D-269 · エンジン queue cut_passed) */
          '<span class="mono t">' + esc(rcCard(cd) ? rcTitle(cd) : dlFail(x) ? dlTitle(x) : x.kind === '写真のCT' ? 'CT 不明の写真 ' + (x.files || []).length + '枚' : (x.kind === '未分類FAX' || x.kind === HOLD) ? ((x.files || [])[0] || {}).name || 'FAX' : (x.ct || '（CT 不明）')) + '</span>' +
          '<span class="s">' + esc((x.iv_no ? x.iv_no + ' · ' : (x.kind === HOLD && (x.candidates || []).length ? '候補 ' + x.candidates.join(' / ') + ' · ' : '')) + flds.join('・') + (x.issuer ? ' · ' + x.issuer : '') +
            ((x.kind === '未分類FAX' || x.kind === HOLD) && x.received_at ? '受信 ' + md(String(x.received_at).slice(0, 10)) : '') + (cd.items.length > 1 && !rcCard(cd) ? ' · ' + cd.items.length + '項目' : '')) + '</span>' +
          (cd.done ? '<span class="d">' + (last.mineLost ? '他の人が先に確認しました' : (last.act === 'not_hannyuhyo' || last.act === 'not_ours' ? (photoHold(x) ? '当社の積込写真ではない' : '搬入票ではない') : last.act === 'other_ct' ? '他社のコンテナ' : last.act === 'dl_auto_done' ? '再試行で取得 · 完了' : '完了') + (last.by ? ' · ' + esc(last.by) : '')) + '</span>' : '') + '</button>';
      }).join('') + (vis.length ? '' : '<p class="c01-empty">' + (S.qkind === 'done' ? '完了した作業はまだありません' : '作業はありません') + '</p>')) + '</div></aside>';
    /* 原本 */
    html += '<section class="c01-orig" aria-label="原本">';
    var curF = null;
    if (q) {
      var isPhotos = q.kind === '写真のCT' || q.kind === PHOTO_SET;
      var fInfo = isPhotos ? { files: q.files || [], cands: 0 } : qFilesInfo(q);
      var files = fInfo.files;
      var fIdx = isPhotos ? 0 : curFileIdx(q);
      var f = files[fIdx] || {};
      curF = isPhotos ? null : f;
      var qrow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
      var qph = qrow ? (qrow.photos || 0) : null;
      var isPdfF = !isPhotos && /\.pdf$/i.test(f.path || '');
      var pdfPg = isPdfF ? (S.pdfPage[pdfKey(q, f)] || f.page || 1) : 0;
      var rots = isPhotos ? {} : rotMap(f);
      var rk = !isPhotos && f.sha16 ? rotMemKey(f.sha16, isPdfF ? pdfPg : f.page) : null;     /* v0.3.24 G-3: 別のファイル · ページに移った時 = 覚えた角度 (無ければ 0) */
      if (rk !== S.rotKey) { S.rotKey = rk; if (rk) S.rot = rotMemGet(rk); }
      var baseRot = isPhotos ? 0 : rotOf(rots, isPdfF ? pdfPg : f.page);
      html += '<div class="c01-orig-h"><span class="t2">' + (isPhotos ? '写真' : q.kind === '未分類FAX' ? 'FAX' : q.kind === HOLD ? '保留中の書類' : q.kind === SAME ? 'FAX の行の搬入票' : '搬入票') + '</span><span class="mono">' + esc(isPhotos ? files.length + '枚' : (f.name || '')) + '</span>' +
        (qph !== null ? '<span class="c01-phcount' + (photoAlert(qph, rowVal(iv, qrow, 'packer').v) ? ' c01-ph-alert' : '') + '" title="' + esc('このコンテナの写真枚数（' + photoRangeText(rowVal(iv, qrow, 'packer').v) + 'は色付き）') + '">写真 ' + qph + '枚</span>' : '') + '<span class="c01-flex"></span>' +
        (baseRot ? '<span class="c01-autorot" id="q-autorot" title="エンジンが判読の時に見つけたページの向きで表示しています（⟳ でさらに回せます）">向き補正 ' + baseRot + '°</span>' : '') +
        (!isPhotos && f.path ? '<button class="c01-tool" id="z-out" aria-label="縮小">−</button><span class="z">' + S.zoom + '%</span><button class="c01-tool" id="z-in" aria-label="拡大">+</button>' +
          '<button class="c01-tool" id="rot-l" aria-label="左に回転" title="左に 90° 回す（画面だけ · 原本は変えない）">⟲</button>' +
          '<button class="c01-tool" id="rot" aria-label="回転" title="右に 90° 回す（画面だけ · 原本は変えない）">⟳</button>' +
          '<button class="c01-tool" id="rot-180" aria-label="180°回転" title="180° 回す（上下逆さまの時 · 画面だけ）">180°</button>' +
          (isPdfF ? '<button class="c01-tool" id="pdf-prev" aria-label="前のページ">‹</button><span class="t2" id="pdf-pg">p.' + pdfPg + '</span><button class="c01-tool" id="pdf-next" aria-label="次のページ">›</button>' +
            '' : '<span class="t2">' + (f.page ? 'p.' + f.page : '') + '</span>') : '') +
        (!isPhotos && f.path ? '<button class="c01-btn-sub" id="pdf-open" title="SharePoint で開く（別タブ）">別タブで開く</button>' : '') + '</div>';
      var anyCand = files.some(function (x) { return x.cand; });
      if (!isPhotos && (files.length > 1 || anyCand)) {
        html += '<div class="c01-qfiles" role="tablist" aria-label="原本ファイル">' + (anyCand ? '<span class="t2">この行の搬入票がまだ決まっていません — 候補:</span>' : '') + files.map(function (x, k) {
          return '<button class="c01-chip' + (k === fIdx ? ' on' : '') + (x.cand ? ' c01-candchip' : '') + '" data-qf="' + k + '"' + (x.cand ? ' data-cand="1"' : '') + ' title="' + esc((x.cand ? '候補 — ' + x.candWhy + ' · ' : '') + (x.name || '')) + '">' +
            (x.cand ? '候補 ' : (k + 1) + '. ') + esc(String(x.name || '').slice(0, 28)) + (x.page && !x.cand ? ' p' + x.page : '') + '</button>';
        }).join('') + '</div>';
      }
      if (!isPhotos && f.cand) html += '<p class="c01-candnote" id="q-candnote">候補 — ' + esc(f.candWhy) + '。この行の書類とは決まっていません。違う時は 「スキップ」 で 搬入票を待ってください。</p>';
      var isSame = q.kind === SAME && q.same;
      html += (isSame ? '<div class="c01-samerow">' : '') + '<div class="c01-orig-b">';
      if (isPhotos) {
        html += '<div class="c01-grid">' + files.map(function (pf, k) { return '<button class="c01-gph" data-gph="' + k + '">' + imgTag(pf.path, 'c01-gimg', pf.name) + '<span>' + esc(pf.name || '') + '</span></button>'; }).join('') + '</div>';
      } else if (f.path) {
        var isPdf = /\.pdf$/i.test(f.path), isImg = /\.(png|jpe?g|gif|svg|webp|bmp)$/i.test(f.path);
        var bw = isSame ? 440 : 640;                                  /* 同一候補 = 右に写真の列があるので 原本は少し小さく */
        var w = Math.round(bw * S.zoom / 100);
        if (isImg) {
          /* v0.3.18 (R7S #3): 画像の回転 — 前は 箱ごと CSS rotate だけで 90° · 270° の時 箱が回す前の大きさのまま (上が切れてスクロールできない · 下が空く)。
             いまは 箱 = 回した後の大きさ (90° · 270° = 幅 ↔ 高さ · 画像を読んだ後に合わせる docFit) · 中の画像 = 左上を軸に回して箱の中へ (translate) ·
             エンジンの向き (data-base-rot) + ⟳ · 拡大縮小も同じ */
          var tr = (S.rot + baseRot) % 360;
          html += '<div class="c01-doc img" data-base-rot="' + baseRot + '" data-rot="' + tr + '" data-w="' + w + '" style="width:' + w + 'px' + (tr % 180 ? ';height:' + w + 'px' : '') + '">' +
            '<div class="c01-docrot r' + tr + '" style="width:' + w + 'px;transform:' + DOC_TF[tr] + '">' + imgTag(f.path, 'c01-docimg', f.name);
          if (f.bbox && f.bbox.length === 4) {
            var bb = f.bbox;
            html += '<div class="c01-bbox" style="left:' + (bb[0] * 100) + '%;top:' + (bb[1] * 100) + '%;width:' + ((bb[2] - bb[0]) * 100) + '%;height:' + ((bb[3] - bb[1]) * 100) + '%"></div>';
          }
          html += '</div></div>';
        } else if (isPdf) {
          html += '<div class="c01-doc pdf">' + pdfTag(f.path, pdfPg, false, rots, pdfKey(q, f), bw) + '</div>';   /* v0.3.2: 回転・拡大は pdf.js の描画で (CSS 回転なし) · v0.3.15: エンジンの向き */
        } else {
          html += '<div class="c01-doc"><p class="c01-note2">このファイルは画面に表示できません（' + esc(f.name || '') + '）— 上の「別タブで開く」で SharePoint で開けます' + (/\.xls[xm]?$/i.test(f.path) ? ' (Excel)' : '') + '</p></div>';
        }
      } else if (q.kind === SAME) {
        html += '<p class="c01-note2 c01-nodoc" id="q-samenodoc">FAX の行の原本がまだ分かりません（エンジンの出力に この行の書類がありません）— 写真と 下の値で確認してください</p>';
      } else if (DOC_KINDS[q.kind] && q.kind !== '未分類FAX' && q.kind !== HOLD) {
        html += '<p class="c01-note2 c01-nodoc" id="q-nodoc">搬入票なし（待ち）' + (fInfo.cands > CAND_MAX ? ' — この IV に行の決まっていない書類が ' + fInfo.cands + '件あります（候補にしません）' : '') + '</p>';
      } else if ((q.files_unshown || []).length) {                     /* v0.3.111 (R12Y164): .xls 等 = 画面に出さない形式 (エンジン files_unshown · files[].unshown) */
        html += '<p class="c01-note2" id="q-unshownfile">このファイルは画面に表示できません（' +
          esc((q.files || []).filter(function (x) { return x && x.unshown; }).map(function (x) { return x.name || ''; }).join(' · ')) + '）</p>';
      } else {
        html += '<p class="c01-note2">原本ファイルがありません</p>';
      }
      /* v0.3.18 (R7S #5): 同一コンテナ候補 = 左 FAX の原本 (そのページ) · 右 写真の行の 扉 · 側面 CT · シール の写真 (並べて見る) */
      if (isSame) {
        html += '</div>';                                           /* 原本 (スクロール) の右に 写真の列 (いつも見える) */
        if (!S.photos[q.iv_no]) { if (!S.qload) S.qload = {}; if (!S.qload[q.iv_no]) { S.qload[q.iv_no] = 1; loadPhotos(q.iv_no).then(function () { render(); }); } }
        var sps = samePhotos(q);
        html += '<div class="c01-samephs" id="q-samephs" aria-label="写真の行の写真"><div class="t2">写真の行 · ' + esc(q.same.photo.ct || '') + '</div>' +
          (sps.length ? sps.map(function (e) {
            return '<button class="c01-sameph" data-sameph="' + e.i + '" title="' + esc((e.kind || e.p.label || '写真') + ' — クリックで大きく') + '">' + imgTag(e.p.path, 'c01-samephimg', e.kind || e.p.label || '') +
              '<span>' + esc(e.kind || e.p.label || '') + '</span></button>';
          }).join('') : '<p class="c01-note2">写真がありません</p>') + '</div>';
      }
      html += '</div>';                                             /* .c01-orig-b (同一候補 = .c01-samerow) */
    } else if (S.qkind === SND) {
      html += sndPanelHtml();                                      /* v0.3.40 (R9M Part A): 発信者未登録 = 真ん中の広い所 */
    }
    html += '</section>';
    /* 入力 */
    html += '<section class="c01-form" aria-label="入力">';
    var vItems = [];
    if (q) {
      var st = queueState(q, ov);
      var KC = KIND[qkind(q)];
      /* カードの中の項目 (値の確認 = 値の違い・手入力 をまとめて 1 つ · ほかは 1 つずつ) */
      var secs = [], seenV = false;
      card.items.forEach(function (y) {
        if (VALUE_KINDS[y.kind]) { if (!seenV) { seenV = true; secs.push({ id: y.queue_id, value: true }); } }
        else secs.push({ id: y.queue_id, value: false, q: y });
      });
      vItems = VALUE_KINDS[q.kind] ? card.items.filter(function (y) { return VALUE_KINDS[y.kind]; }) : [];
      var vOpen = vItems.filter(function (y) { return !queueState(y, ov).done; });
      if (VALUE_KINDS[q.kind]) st = vOpen.length ? { done: false } : queueState(vItems[0], ov);
      var isRc = rcCard(card), rcOpen = isRc ? card.items.filter(function (y) { return !queueState(y, ov).done; }) : [];   /* v0.3.98 (R12Y98) */
      if (isRc) st = rcOpen.length ? { done: false } : queueState(card.items[0], ov);
      html += '<div class="c01-form-h"><span class="k" style="color:' + KC.color + '">' + esc(VALUE_KINDS[q.kind] ? card.kinds.filter(function (k) { return VALUE_KINDS[k]; }).map(kindLabel).join('・') : kindLabel(qkind(q))) + '</span>' + manQ(MANQ_KIND[q.kind] || '2-3', kindLabel(q.kind)) + '<span class="mono big">' +
        esc(rcCard(card) ? rcTitle(card) : dlFail(q) ? dlTitle(q) : q.kind === '写真のCT' ? 'CT 不明の写真 ' + (q.files || []).length + '枚' : (q.kind === '未分類FAX' || q.kind === HOLD) ? ((q.files || [])[0] || {}).name || '' : (q.ct || '（CT 不明）')) + '</span>' +
        (qAiDiff(q, iv) ? '<span class="c01-ibadge" data-info="AI_GROUP_DIFF" title="' + esc(INFO_TEXT.AI_GROUP_DIFF) + '">AI 区分が異なる</span>' : '') +
        '<span class="t2">' + esc(q.kind === '未分類FAX' ? '送信元 ' + (q.issuer || '不明') + (q.received_at ? ' · 受信 ' + md(String(q.received_at).slice(0, 10)) : '') :
          q.kind === HOLD ? (q.packer_guess ? '業者候補 ' + q.packer_guess + ' · ' : '') + (q.received_at ? '受信 ' + md(String(q.received_at).slice(0, 10)) : '') :
            (q.iv_no || '') + ' · ' + (iv ? qPackerPlant(q, iv) : '') + ' · CY ' + (md(q.cy_cut) || '—')) + '</span></div>';
      if (secs.length > 1 && !isRc) {
        html += '<div class="c01-csecs" role="tablist" aria-label="このカードの項目">' + secs.map(function (sc) {
          var y = sc.value ? null : sc.q;
          var on = sc.value ? !!VALUE_KINDS[q.kind] : y.queue_id === q.queue_id;
          var dn = sc.value ? vItems.length && card.items.filter(function (z) { return VALUE_KINDS[z.kind]; }).every(function (z) { return queueState(z, ov).done; }) : queueState(y, ov).done;
          var lab = sc.value ? '値の確認 ' + card.items.filter(function (z) { return VALUE_KINDS[z.kind]; }).length : kindLabel(y.kind);
          return '<button class="c01-chip' + (on ? ' on' : '') + (dn ? ' done' : '') + '" data-sec="' + esc(sc.id) + '">' + (dn ? '✓ ' : '') + esc(lab) + '</button>';
        }).join('') + '</div>';
      }
      html += ACT_MARK + '<div class="c01-form-b">';
      if (q.kind === HOLD && !dlFail(q)) html += photoHold(q) ? photoRowHtml(q, st) : bkgHintHtml(q, st);   /* v0.3.116 (R12Y178U2): 写真・IV未定 = 行を選ぶ (BKG 1 文字違いの候補も中に) · v0.3.115 BKG 1 文字違い */
      if (st.done) html += '<p class="' + (st.mineLost || (st.by && S.me && st.by !== S.me.email) ? 'c01-lost' : 'c01-okmsg') + '">' + (st.mineLost || (st.by && S.me && st.by !== S.me.email) ? '他の人が先に確認しました' :
        (st.act === 'not_hannyuhyo' || st.act === 'not_ours' ? '「搬入票ではない」にしました' : st.act === 'merge_same' ? '同じコンテナとして合わせました（次の判定で反映）' :
          st.act === 'not_same' ? '別のコンテナにしました' : st.act === 'other_ct' ? '「他社のコンテナ」にしました（次の判定で反映）' : st.act === 'link_iv' ? 'IV に連結しました（次の判定で反映 · 10 分ほど）' : st.act === 'register_sender' ? '業者を登録しました（1 分ほどで分類し直します）' : st.act === 'insp_doc' ? '検査書類（COTECNA）に入れました（次の出力で反映 · 10 分ほど）' : st.act === 'review_keep' ? 'このまま（確認済）にしました' :
          st.act === 'input_keep' ? '入力値のままにしました（次の判定で反映）' : st.act === 'input_slot_take' ? 'COMPASS の枠を正としました（次の判定で反映）' : st.act === 'input_diff_take' ? '新しい値で Compass 再入力にしました — Compass入力 の画面で入力してください' : st.act === 'dl_auto_done' ? '次の自動再試行でダウンロードできました（自動で完了）' : '完了しました')) + (st.by ? '（' + esc(st.by) + '）' : '') + '</p>';
      html += '<p class="c01-qnote k-' + KC.key + '">' + esc(isRc ? 'COMPASS で枠が作り直されました。値は 新しい枠と同じです — 表を見て、まとめて COMPASS の枠を正としてください。' : noteOf(q, vItems.length, vItems)) + '</p>';   /* v0.3.98 (R12Y98) */
      if (q.container_id) { var ocx = rowByCid(q.container_id); if (ocx && ocx.r) html += otherCandNote(ocx.r); }    /* v0.3.27 (R8C Part F ③) */
      var msg = S.qmsg[q.queue_id];
      if (msg) html += '<p class="c01-err" id="q-err">' + esc(msg) + '</p>';
      if (VALUE_KINDS[q.kind]) {
        var editing = {};
        (vOpen.length ? vOpen : vItems).forEach(function (y, yi) {
          var fd = y.field;
          editing[fd] = 1;
          var alts = [];
          Object.keys(y.values || {}).forEach(function (src) { (y.values[src] || []).forEach(function (v) { alts.push([src, v]); }); });
          /* v0.3.18 (R7S #4): シール = 形式に合う候補を先 · 合わない候補は灰色 「形式不一致」 · 合う候補が 1 つだけなら 最初から選んでおく (_auto = 人が触っていない) */
          var sa = y.kind === '値の違い' ? sealAlts(y, alts) : { list: alts.map(function (a, i) { return { a: a, i: i, ok: null }; }), fmt: false, pick: null };
          if (sa.pick && S.qvals[y.queue_id] === undefined && !queueState(y, ov).done) {
            S.qvals[y.queue_id] = { _src: sa.pick.a[0], _auto: 1 };
            S.qvals[y.queue_id][fd] = String(sa.pick.a[1]);
          }
          var vals = S.qvals[y.queue_id] || {};
          var cur = vals[fd] !== undefined ? vals[fd] : '';
          html += '<div class="c01-field' + (queueState(y, ov).done ? ' ro' : '') + '" data-vq="' + esc(y.queue_id) + '"><label for="q-in-' + yi + '"><b>' + FIELD_LABEL[fd] + '</b> <span class="t2">' + esc(kindLabel(y.kind)) + '</span><span class="c01-flex"></span><span class="hint">' + esc(hintOf(fd)) + '</span></label>' +
            '<input id="q-in-' + yi + '" data-vin="' + esc(y.queue_id) + '" class="q-in' + (cur ? '' : ' need') + '" value="' + esc(cur) + '" placeholder="' + (y.kind === '手入力' ? '原本を見て入力' : '選ぶか入力') + '" aria-label="' + FIELD_LABEL[fd] + '">' +
            (alts.length && y.kind === '値の違い' ? '<div class="c01-alts2">' + sa.list.map(function (e) {
              var a = e.a, i = e.i;
              var bad = fd === 'ct' && C01.validate && !C01.validate.ctCheckOk(String(a[1]).replace(/[\s-]/g, '').toUpperCase());
              var ng = e.ok === false;
              return '<button class="c01-alt2' + (String(cur) === String(a[1]) ? ' on' : '') + (ng ? ' c01-fmtng' : e.ok === true ? ' c01-fmtok' : '') + '" data-alt="' + esc(y.queue_id) + '|' + i + '"' +
                (bad ? ' title="チェックデジットが合いません"' : ng ? ' title="船会社のシール番号の形式に合いません"' : '') + '>' + esc(altName(y, fd, a[0], a[1])) + ' <span class="mono">' + esc(a[1]) + '</span>' +
                (bad ? ' <span class="c01-bad">✗</span>' : '') + (ng ? ' <span class="c01-fmttag">形式不一致</span>' : '') + '</button>';
            }).join('') + (sa.pick && String(cur) === String(sa.pick.a[1]) && (S.qvals[y.queue_id] || {})._auto ? '<span class="c01-fmtpick t2" data-fmtpick="1">形式に合う候補が 1 つ — 選んであります（確かめてから確認）</span>' : '') + '</div>' : '') +
            '</div>';
        });
        var row = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
        if (row) {
          var fst = q.field_source_text || {};      /* v0.2.0: エンジンの項目別出典一致 (field_sources) の文 — 無い時は値だけ */
          html += EDIT_FIELDS.filter(function (x) { return !editing[x]; }).map(function (x) { return editCell(iv, row, x, fst[x], ov); }).join('');
        }
      } else if (q.kind === '写真のCT') {
        var cands = photoCands(q, iv);
        html += '<fieldset class="c01-choices"><legend>どのコンテナの写真ですか</legend>' + cands.map(function (ct, i) {
          var r = iv ? iv.rows.filter(function (x) { return x.ct === ct; })[0] : null;
          return '<button class="c01-choice' + (S.qchoice[q.queue_id] === i ? ' on' : '') + '" data-choice="' + i + '"><span class="mono">' + esc(ct) + '</span><span class="s">' +
            esc(r ? (r.photos ? '写真あり ' + r.photos + '枚（重複の可能性）' : '写真待ち') + (r.seal ? ' · ' + r.seal : '') + (r.work_date ? ' · ' + md(r.work_date) : '') : '') + '</span></button>';
        }).join('') + (cands.length ? '' : '<p class="c01-note2">候補がありません</p>') +
          '<label class="c01-direct">CT 番号を入力して指定<input id="q-ct" placeholder="CT 番号" value="' + esc((S.qvals[q.queue_id] || {}).ct || '') + '"></label>' +
          '<p class="c01-note2 c01-bundlemove">この束の写真 ' + (q.files || []).length + ' 枚をまとめて移します</p></fieldset>';     /* v0.3.45 (R9W 0-4e · #292): 束の写真 全部 (カードの files 全部 = paths) */
      } else if (faxLinkOn(q)) {
        /* v0.3.28 (R8D Part A · 決定 #227): 未分類 FAX = 「IVに連結」 と同じ (BKG / IV → 枠 · 印刷 BKG の候補が上 · FAX の CT と同じ枠に印) */
        html += '<div class="c01-hold">' + (q.fax_read && (q.fax_read.ct || []).length ? '<div><span class="k">FAX の CT</span> <span class="mono">' + esc(q.fax_read.ct.join(' / ')) + '</span></div>' : '') +
          (!st.done ? linkIvForm(q) : '') + (inspDocOn(q) && !st.done ? inspDocForm(q) : '') + '</div>';
      } else if (q.kind === '未分類FAX') {
        var ivc = q.candidates || [];
        html += '<fieldset class="c01-choices"><legend>どのインボイスに連結しますか</legend>' + ivc.map(function (c, i) {
          return '<button class="c01-choice' + (S.qchoice[q.queue_id] === i ? ' on' : '') + '" data-choice="' + i + '"><span class="mono">' + esc(c) + '</span></button>';
        }).join('') + '<label class="c01-direct">IV 番号を入力して指定<input id="q-iv" placeholder="IV 番号" value="' + esc((S.qvals[q.queue_id] || {}).iv || '') + '"></label></fieldset>' +
          (inspDocOn(q) && !st.done ? inspDocForm(q) : '');
      } else if (q.kind === SAME && q.same) {
        var sf = q.same.fax, sp = q.same.photo;
        var dif = function (a, b) { return String(a == null ? '' : a) !== String(b == null ? '' : b); };
        html += '<table class="c01-same"><thead><tr><th></th><th>FAX（搬入票）</th><th>写真</th></tr></thead><tbody>' +
          [['ct', 'CT番号'], ['seal', 'シール番号'], ['n_w', '正味重量'], ['t_w', '風袋重量'], ['bales', 'ベール数'], ['work_date', '作業日']].map(function (fl) {
            var a = sf[fl[0]], b = sp[fl[0]];
            return '<tr' + (a != null && b != null && dif(a, b) ? ' class="d"' : '') + '><th>' + fl[1] + '</th><td class="mono">' + esc(a == null ? '—' : a) + '</td><td class="mono">' + esc(b == null ? '—' : b) + '</td></tr>';
          }).join('') +
          '<tr><th>写真</th><td>0枚</td><td>' + (sp.photos ? '<button class="c01-phbtn" id="same-ph">📷 ' + sp.photos + '枚</button>' : '0枚') + '</td></tr></tbody></table>' +
          '<p class="c01-note2">CT ' + (+q.same.ct_diff) + '字 · シール ' + (+q.same.seal_diff) + '字の違い。合わせると 写真の行の CT を使い、FAX の値は搬入票の出典になります（エンジンが次の判定で値をもう一度確かめます · 確認済にはなりません）。</p>';
      } else if (q.kind === VCHK) {
        /* v0.3.24 (R7X Part A ②): 値の確認 = 理由 (説明 1 行 + ?) · 今の値と出典 (✎ 修正可) · 「確認する」 = このまま確認 */
        var vrow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
        html += '<div class="c01-vchk"><p class="c01-reason">' + (vrow ? reasonInfos(vrow, [q]).map(reasonLine).join('<br>') : esc(q.note || '')) + '</p>' + (vrow ? vchkLeftHtml(q, iv, vrow, ov) : '') + '</div>';
        if (vrow) { var fsv = q.field_source_text || {}; html += EDIT_FIELDS.map(function (x) { return editCell(iv, vrow, x, fsv[x], ov); }).join(''); }
      } else if (q.kind === IDIFF) {
        /* v0.3.52 (R10W · #307): 入力後の差異 = 入力値 · 新しい値 を並べる (違う所だけ赤) · 原本の書類 · 写真 */
        var idrow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
        html += isRc ? rcHtml(card, iv, ov) : idiffHtml(q, iv, idrow);
      } else if (q.kind === REVIEW) {
        /* v0.3.47 (R9Y Part 0-2): 確認済の見直し = 値を選ぶカードではない — 「このまま（確認済）」 · 「他社のコンテナ」 · 値の 「✎ 修正」 (元に戻せる) */
        var rvrow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
        html += '<div class="c01-hold c01-review"><div><span class="k">理由</span> ' + esc(reviewText(q)) + '</div>' +
          '<p class="c01-note2">原本（「搬入票ではない」にした書類）と行の値を見てください。値が合っていれば 「このまま（確認済）」、他の会社のコンテナなら 「他社のコンテナ」、値が違えば 下の値の 「✎ 修正」。どれも元に戻せます。</p></div>';
        if (rvrow) { var fsr = q.field_source_text || {}; html += EDIT_FIELDS.map(function (x) { return editCell(iv, rvrow, x, fsr[x], ov); }).join(''); }
      } else if (q.kind === FOREIGN) {
        html += '<div class="c01-hold"><div><span class="k">根拠</span> ' + esc(foreignWhy(q)) + '</div>' +
          '<p class="c01-note2">他の会社の搬入票なら「他社の書類」（この書類の値を使いません · ファイルは消しません · 元に戻せます）。当社の書類なら「当社の書類」（値をもう一度使います）。写真はそのままです。</p></div>';
      } else if (dlFail(q)) {
        html += dlCardHtml(q, st);                                /* v0.3.119 (R12Y191U3 · #497 ②): 書類のダウンロード失敗 = 情報だけ (IVに連結 · 搬入票ではない は出さない) */
      } else if (q.kind === HOLD) {
        html += '<div class="c01-hold"><div><span class="k">保留の理由</span> ' + esc(String(q.hold_code || q.note || '').split(',').map(function (c) { return HOLD_TEXT[c] || c; }).join(' · ')) + '</div>' +
          '<div><span class="k">候補の IV</span> <span class="mono">' + esc((q.candidates || []).join(' / ') || '—') + '</span></div>' + holdReadTable(q) +
          holdMailInfo(q) +
          (linkIvOn() && !st.done ? linkIvForm(q) :
            linkIvOn() ? '' : '<p class="c01-note2">IV への連結はエンジン側の次の版で入ります。今は 原本を確認して、搬入票でなければ「搬入票ではない」、あとで見るなら「スキップ」。</p>') +
          (regSenderOn() && !st.done ? regSenderForm(q) : '') + (inspDocOn(q) && !st.done ? inspDocForm(q) : '') + '</div>';
      }
      if (askOn() && q.kind !== '写真のCT') html += askLink(q);           /* v0.3.25 (R7Z Part A · #210) · v0.3.36 (R9F · #267): 一番下 = 同じドロアーを開くリンク (入力欄は ドロアーの 1 つだけ) */
      html += '</div>';
      html += '<div class="c01-form-f"><span class="c01-foot">確認した内容は実況表にすぐ反映 · 記録: ' + esc(S.me ? S.me.name : '（担当者を選んでください）') + '</span></div>';
      /* v0.3.7 (R7D Part U-3): 判断ボタン = 右パネルの一番上 · v0.3.11 (R7J Part B): 「搬入票ではない」 = 書類のある全種類 · 完了 = 「元に戻す」 */
      var ready = readyOf(q);
      /* v0.3.27 (R8C Part F · #226): 「搬入票ではない」 = 書類ファイルのある全てのカード (値の確認 · 写真不足 なども) */
      var canNot = !st.done && (q.kind === '未分類FAX' || (curF && curF.sha16) || (q.files || []).some(function (x) { return x.sha16; }));
      var canUndo = st.done && !st.mineLost && (st.act === 'not_hannyuhyo' || st.act === 'not_ours' || st.act === 'merge_same' || st.act === 'not_same' || st.act === 'ours_doc' || st.act === 'link_iv' || st.act === 'other_ct' || st.act === 'register_sender' || st.act === 'review_keep' || st.act === 'insp_doc'
        || (inputUndoOn() && (st.act === 'input_keep' || st.act === 'input_slot_take' || st.act === 'input_diff_take'))) && st.aid;   /* v0.3.56 (R10Z Part 3): 入力後の差異 の 3 つも 元に戻す */
      if (q.kind === FOREIGN || q.kind === REVIEW || q.kind === IDIFF) canNot = false;     /* v0.3.47: 確認済の見直し の書類は もう 「搬入票ではない」 */              /* v0.3.20: 他社搬入票候補 = 「他社の書類」 · 「当社の書類」 の 2 つだけ */
      if (isRc) canUndo = false;                                  /* v0.3.98 (R12Y98): 元に戻す = 表の 1 本ずつ */
      var krow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
      var canOther = otherCtOn() && !st.done && krow && q.kind !== SAME && q.kind !== IDIFF;
      var canMp = !st.done && krow && q.kind !== SAME && q.kind !== IDIFF && mergePickEligible(iv, krow);   /* v0.3.80 (R12Y51 · #399) */    /* v0.3.27 (R8C Part F): 他社のコンテナ = 行のある全てのカード */
      var canKeep = !st.done && krow && q.kind !== VCHK && q.kind !== FOREIGN && q.kind !== SAME && q.kind !== REVIEW && q.kind !== IDIFF && statusOf(krow, iv, ov).st === '再確認' && !keepPlan(iv, krow, ov).block.length;   /* v0.3.24 (R7X Part A ①) */
      var acts = '<div class="c01-form-a"><button id="q-submit" class="c01-btn-big' + (ready || st.done ? ' ready' : '') + '"' + (ready || st.done ? '' : ' disabled') + '>' +
        (st.done ? '完了しました — 次へ' : q.kind === SAME ? '同じコンテナとして合わせる' : q.kind === FOREIGN ? '他社の書類' : q.kind === REVIEW ? 'このまま（確認済）' : q.kind === IDIFF ? (isRc ? 'まとめて COMPASS の配置を正とする（' + rcOpen.length + ' 本）' : '入力値のまま') : ready ? '確認して次へ' : submitLabel(q)) + '</button>' +
        '<div class="row"><button id="q-skip" class="c01-btn-ghost2">スキップ（あとで）</button>' +
        (q.kind === FOREIGN && !st.done ? '<button id="q-ours" class="c01-btn-ghost2" title="当社の書類です（値をもう一度使います · 元に戻せます）">当社の書類</button>' : '') +
        (q.kind === IDIFF && !isRc && !st.done && idiffSlotOnly(q) ? '<button id="q-idslot" class="c01-btn-ghost2" title="COMPASS で今入っている枠を正しいとして この行の枠を変えます（値は そのまま）">COMPASSの配置を正とする</button>' : '') +   /* v0.3.53 (R10X · #309) */
        (q.kind === IDIFF && !isRc && !st.done && idiffCompassOnly(q) ? '<button id="q-idcedit" class="c01-btn-ghost2" title="COMPASS の画面で直した値を正しいとして この行の値を変えます（手入力 · 元に戻せます）">COMPASSの値を正とする</button>' : '') +   /* v0.3.69 (R12Y9 · #370) */
        (q.kind === IDIFF && !isRc && !st.done && !idiffSlotOnly(q) && !idiffCompassOnly(q) ? '<button id="q-idtake" class="c01-btn-ghost2" title="この行の固定を外して 新しい値で Compass に入れ直します（Compass入力 の画面が開きます）">新しい値でCompass再入力</button>' : '') +
        (q.kind === IDIFF && st.done && st.act === 'input_diff_take' && q.iv_no ? '<button id="q-idcompass" class="c01-btn-ghost2">Compass入力 を開く</button>' : '') +
        (q.kind === SAME && !st.done ? '<button id="q-notsame" class="c01-btn-ghost2" title="この 2 行は別のコンテナです（候補を出さなくなります · 元に戻せます）">別のコンテナ</button>' : '') +
        /* v0.3.129 (R12Y191U56A · 改善依頼 11 · 12): 写真・IV未定 は 拡張子 (png · jpg …) だけで決まる (画像で届いた PICK UP ORDER などの書類も入る) →
           「搬入票ではない」 も 出す (理由の窓 · 同じ not_hannyuhyo · 元に戻せます)。理由ボタン 5 つは 写真の理由 6 つ と重なるので 出さない */
        (canNot ? '<button id="q-notours" class="c01-btn-ghost2 danger" title="この書類は搬入票ではありません（ファイルは消しません · 元に戻せます）">搬入票ではない</button>' : '') +
        (canNot && !photoHold(q) ? nhQuickHtml() : '') +
        (canNot && photoHold(q) ? photoNotHtml() : '') +   /* v0.3.116 (R12Y178U2 · #493) */
        (inspDocOn(q) && !st.done ? '<button id="q-inspdoc" class="c01-btn-ghost2" title="検査会社の検査書類 · 検査写真です — 選んだ IV の COTECNA フォルダに入れます（値 · 行は変わりません · 元に戻せます）">検査書類（COTECNA）</button>' : '') +   /* v0.3.94 (R12Y84U4 · #425) */
        (canMp ? '<button id="q-mergepick" class="c01-btn-ghost2" title="同じコンテナの別の行（再送 · 読み違い）と 1 行にまとめます（記録 · 元に戻せます）">他の行とまとめる</button>' : '') +
        (canOther ? '<button id="q-otherct" class="c01-btn-ghost2 danger" title="他の会社のコンテナです — この CT の写真と書類だけ この IV から外します（ファイルは消しません · 元に戻せます）">他社のコンテナ</button>' : '') +
        (canUndo ? '<button id="q-undo" class="c01-btn-ghost2">元に戻す</button>' : '') +
        (canKeep ? '<button id="q-keep" class="c01-btn-ghost2 c01-keep" title="値を変えずに 確認済 にします（記録 · 元に戻す）">このまま確認（OK）</button>' : '') +
        (askOn() && q.kind !== '写真のCT' ? '<button id="q-ask" class="c01-btn-ghost2 c01-askbtn' + (askDr ? ' on' : '') + '" aria-expanded="' + (askDr ? 'true' : 'false') + '" aria-controls="ask-box" title="このカードと開いている原本について AI に質問します（右横に開きます）">AIに相談</button>' : '') + '</div></div>';   /* v0.3.36 (R9F · #267) */
      html = html.replace(ACT_MARK, acts);
    } else {
      html += S.qkind === SND ? '<p class="c01-note2 c01-sndhelp">「業者登録」 = このアドレスを業者として登録 (次から自動で分類) · 「登録しない」 = 業者ではない (次から推定しない)。どちらも 「登録した · 登録しない」 から元に戻せます。</p>' :
        '<p class="c01-empty">作業はありません</p>';      /* v0.3.40 (R9M Part A) */
    }
    html += '</section>' + (askDr ? askDrawer(q) : '') + '</div><p class="c01-powered">✦ Powered by LEENAI Automation System</p>';
    setHtml($('c01-main'), html, 5);                               /* v0.3.15 (R7N F): 変わった所だけ (原本 · 入力中の値 · 一覧のスクロールはそのまま) */
    hydrate($('c01-main'));
    var root = $('c01-main');
    if ($('fax-old')) $('fax-old').onchange = function () { S.showOldFax = !S.showOldFax; render(); };
    if ($('qiv-clear')) $('qiv-clear').onclick = function () { S.qiv = null; S.qsel = null; render(); };
    root.querySelectorAll('[data-kind]').forEach(function (el) { el.onclick = function () { S.qkind = el.getAttribute('data-kind'); S.qsel = null; render(); }; });
    root.querySelectorAll('[data-q]').forEach(function (el) { el.onclick = function () { S.qsel = el.getAttribute('data-q'); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); }; });
    root.querySelectorAll('[data-sec]').forEach(function (el) { el.onclick = function () { S.qsel = el.getAttribute('data-sec'); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); }; });
    if (S.qkind === SND) bindSenders(root);                       /* v0.3.40 (R9M Part A) */
    if (!q) return;
    var zi = $('z-in'), zo = $('z-out'), ro = $('rot');
    if (zi) zi.onclick = function () { S.zoom = Math.min(200, S.zoom + 20); render(); };
    if (zo) zo.onclick = function () { S.zoom = Math.max(60, S.zoom - 20); render(); };
    if (ro) ro.onclick = function () { S.rot = (S.rot + 90) % 360; rotMemSet(S.rotKey, S.rot); render(); };
    /* v0.3.77 (R12Y38 · #382 朴 改善依頼 ②): ⟲ 90° · 180° (⟳ と同じ記憶 · 画面だけ) */
    var rol = $('rot-l'), ro2 = $('rot-180');
    if (rol) rol.onclick = function () { S.rot = (S.rot + 270) % 360; rotMemSet(S.rotKey, S.rot); render(); };
    if (ro2) ro2.onclick = function () { S.rot = (S.rot + 180) % 360; rotMemSet(S.rotKey, S.rot); render(); };
    var pel = root.querySelector('.c01-orig [data-pdf]');
    if (pel) {
      var prel = pel.getAttribute('data-pkey') || pel.getAttribute('data-pdf');
      var turn = function (d) {
        var n = +pel.getAttribute('data-pages') || 1, cur = S.pdfPage[prel] || +pel.getAttribute('data-page') || 1, nx = Math.min(Math.max(1, cur + d), n);
        if (nx !== cur) { S.pdfPage[prel] = nx; render(); }
      };
      if ($('pdf-prev')) $('pdf-prev').onclick = function () { turn(-1); };
      if ($('pdf-next')) $('pdf-next').onclick = function () { turn(1); };
    }
    if ($('pdf-open')) $('pdf-open').onclick = function () { openTab((qFiles(q)[curFileIdx(q)] || {}).path || ''); };
    root.querySelectorAll('[data-qf]').forEach(function (el) { el.onclick = function () { S.qfile[q.queue_id] = +el.getAttribute('data-qf'); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); }; });
    root.querySelectorAll('[data-gph]').forEach(function (el) {
      el.onclick = function () { openLightboxList('CT 不明の写真', (q.files || []).map(function (pf) { return { path: pf.path, label: pf.name }; }), +el.getAttribute('data-gph')); };
    });
    root.querySelectorAll('[data-vin]').forEach(function (el) {
      var qid = el.getAttribute('data-vin');
      var y = vItems.filter(function (z) { return z.queue_id === qid; })[0];
      el.oninput = function () { var o = {}; o[y.field] = el.value; S.qvals[qid] = Object.assign({}, S.qvals[qid], o); delete S.qvals[qid]._auto; delete S.qmsg[q.queue_id]; refreshSubmit(q); };
    });
    root.querySelectorAll('[data-alt]').forEach(function (el) {
      el.onclick = function () {
        var pr = el.getAttribute('data-alt').split('|');
        var y = vItems.filter(function (z) { return z.queue_id === pr[0]; })[0];
        if (!y) return;
        var alts = [];
        Object.keys(y.values || {}).forEach(function (src) { (y.values[src] || []).forEach(function (v) { alts.push([src, v]); }); });
        var a = alts[+pr[1]];
        var o = {}; o[y.field] = String(a[1]); o._src = a[0];
        S.qvals[y.queue_id] = o; delete S.qmsg[q.queue_id];
        render();
      };
    });
    root.querySelectorAll('[data-choice]').forEach(function (el) { el.onclick = function () { S.qchoice[q.queue_id] = +el.getAttribute('data-choice'); render(); }; });
    var qct = $('q-ct');
    if (qct) qct.oninput = function () { S.qvals[q.queue_id] = { ct: qct.value }; if (qct.value) delete S.qchoice[q.queue_id]; delete S.qmsg[q.queue_id]; refreshSubmit(q); };
    var qiv = $('q-iv');
    if (qiv) qiv.oninput = function () { S.qvals[q.queue_id] = { iv: qiv.value }; if (qiv.value) delete S.qchoice[q.queue_id]; refreshSubmit(q); };
    $('q-skip').onclick = function () { S.qsel = nextQueueId(q); render(); };
    var no = $('q-notours');
    if (no) no.onclick = function () { notHannyuhyo(q, photoHold(q) ? null : curF); };   /* v0.3.129 (R12Y191U56A): 写真・IV未定 = 「当社の積込写真ではない」 と同じく カードのファイル全部 */
    document.querySelectorAll('[data-nhq]').forEach(function (b) {                /* v0.3.38 (R9K 0-5 d · #272): 理由ボタン = その理由で すぐ 「搬入票ではない」 */
      b.onclick = function () { notHannyuhyo(q, curF, { code: b.getAttribute('data-nhq'), text: null }); };
    });
    if ($('q-notphoto')) $('q-notphoto').onclick = function () { notOursPhoto(q, null); };              /* v0.3.116 (R12Y178U2) */
    document.querySelectorAll('[data-nphq]').forEach(function (b) { b.onclick = function () { notOursPhoto(q, b.getAttribute('data-nphq')); }; });
    document.querySelectorAll('[data-photorow]').forEach(function (b) { b.onclick = function () { photoPick(q, +b.getAttribute('data-photorow')); }; });
    if ($('q-mergepick')) $('q-mergepick').onclick = function () { openMergePick(q.iv_no, q.container_id); };   /* v0.3.80 (R12Y51 · #399) */
    var oc = $('q-otherct');
    if (oc) oc.onclick = function () {
      var ivx = ivById(q.iv_no), kr = ivx && ivx.rows.filter(function (r) { return r.container_id === q.container_id; })[0];
      if (!ivx || !kr) return;
      var p = otherCtAction(ivx, kr, q.queue_id);
      if (p) p.then(function () { S.qsel = nextQueueId(q); render(); });
    };
    var ud = $('q-undo');
    if (ud) ud.onclick = function () { undoAction(q); };
    root.querySelectorAll('[data-rcundo]').forEach(function (el) {         /* v0.3.98 (R12Y98): 枠の作り直し = 1 本ずつ 元に戻す */
      el.onclick = function (ev) { ev.preventDefault(); var y = qItems().filter(function (x) { return x.queue_id === el.getAttribute('data-rcundo'); })[0]; if (y) undoAction(y); };
    });
    if ($('q-inspdoc')) $('q-inspdoc').onclick = function () { inspDocAction(q); };          /* v0.3.94 (R12Y84U4 · #425) */
    root.querySelectorAll('[data-inspiv]').forEach(function (el) { el.onclick = function () { S.inspIv[q.queue_id] = el.getAttribute('data-inspiv'); delete S.qmsg[q.queue_id]; render(); }; });
    var qii = $('q-inspiv');
    if (qii) qii.oninput = function () { S.inspIv[q.queue_id] = qii.value; delete S.qmsg[q.queue_id]; };
    var qo = $('q-ours');
    if (qo) qo.onclick = function () { foreignAction(q, 'ours_doc'); };
    var qk = $('q-keep');
    if (qk) qk.onclick = function () { var kr = iv && iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0]; if (kr) keepRow(iv, kr, function () { S.qsel = nextQueueId(q); render(); }); };
    var ns = $('q-notsame');
    if (ns) ns.onclick = function () { sameAction(q, 'not_same'); };
    var ids = $('q-idslot');                                         /* v0.3.53 (R10X · #309) */
    if (ids) ids.onclick = function () { idiffAction(q, 'input_slot_take'); };
    var ice = $('q-idcedit');                                        /* v0.3.69 (R12Y9 · #370) */
    if (ice) ice.onclick = function () { idiffCompassTake(q); };
    var idt = $('q-idtake');                                         /* v0.3.52 (R10W · #307) */
    if (idt) idt.onclick = function () { idiffAction(q, 'input_diff_take'); };
    var idc = $('q-idcompass');
    if (idc) idc.onclick = function () { openCompass(q.iv_no); };
    var idd = $('q-iddocs'), idp = $('q-idphotos');
    var idr = iv && q.kind === IDIFF ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
    if (idd && idr) idd.onclick = function () { openDocs(rowKey(iv, idr)); };
    if (idp && idr) idp.onclick = function (ev) { openPhotos(ev, rowKey(iv, idr), 0); };
    root.querySelectorAll('[data-sameph]').forEach(function (el) {
      el.onclick = function (ev) { var ivx = ivById(q.iv_no); if (ivx && q.same) openPhotos(ev, rowKey(ivx, q.same.photo), +el.getAttribute('data-sameph')); };
    });
    var sph = $('same-ph');
    if (sph && q.same) sph.onclick = function (ev) { var ivx = ivById(q.iv_no); if (ivx) openPhotos(ev, rowKey(ivx, q.same.photo), 0); };
    $('q-submit').onclick = function () {
      var rcd = cardOf(S.cards, q.queue_id);                                 /* v0.3.98 (R12Y98): 枠の作り直し = まとめて */
      if (rcCard(rcd)) { if (rcd.open.length) rcBulk(rcd); else { S.qsel = nextQueueId(q); render(); } return; }
      if (queueState(q, overlay()).done && !(VALUE_KINDS[q.kind] && openValueItems(q).length)) { S.qsel = nextQueueId(q); render(); } else submitQueue(q); };
    if (askOn()) askBind(q);
    if ($('q-ask')) $('q-ask').onclick = function () { askToggle(!S.askDr); };
    if ($('ask-link')) $('ask-link').onclick = function () { askToggle(true); };
    if ((q.kind === HOLD && !dlFail(q)) || faxLinkOn(q)) bindLinkIv(q);           /* v0.3.23 (R7W Part D) · v0.3.28 (R8D Part A): 未分類 FAX も */
    if (q.kind === HOLD && !dlFail(q) && regSenderOn()) bindRegSender(q);       /* v0.3.33 (R8Z Part B · #258): 業者登録 */
    var erow = q.container_id && iv ? iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0] : null;
    if (erow && (VALUE_KINDS[q.kind] || q.kind === VCHK)) bindEdits(root, iv, erow);
  }
  /* 写真の CT の候補: エンジンの candidates → 無ければ同じ IV の CT がある行 (この行を除く) */
  /* v0.3.114 (R12Y176 Part 1 · 改善依頼 No.8·9): エンジン weak_hint (out_weak_group_hint · v0.5.264) = 同じブッキングの別の行 (CT あり) の写真と同じ時間帯 (EXIF · 前後 10 分 · 候補 1 つ) —
     カードは今までどおり (人が写真を見て決める) · 文 1 行 + その CT を選択肢に足すだけ。無い時 = null */
  /* v0.3.115 (R12Y178U1 · #492 · エンジン out_hold_f1x_hint · v0.5.265): 業者・IV未定 の bkg_hint = 件名 · 本文 · 添付名の BKG が 1 文字違いで
     ブッキング 1 つだけに当たる時 — 黄色の 1 行 + 候補 IV ボタン (押すと 「IVに連結」 の欄に入る · 連結は人が押す) · 「IVに連結」 の初期値 · 「搬入票ではない」 確認窓。
     bkg_hint が無い = 今までどおり */
  var BKG_WHERE = { subject: '件名', body: '本文', name: '添付ファイル名' };
  function bkgHintOf(q) { var h = q && q.kind === HOLD && q.bkg_hint && typeof q.bkg_hint === 'object' ? q.bkg_hint : null; return h && h.iv_no ? h : null; }
  function bkgHintText(q) {
    var h = bkgHintOf(q);
    if (!h) return null;
    var w = (h.where || []).map(function (x) { return BKG_WHERE[x] || x; })[0] || '件名';
    var rd = (h.read || [])[0] || '';
    return w + 'の BKG に 1 文字違い（' + rd + ' → ' + (h.bkg_no || '') + '）';
  }
  C01.bkgHintText = bkgHintText;      /* 試験用 */
  C01.reasonInfos = reasonInfos;      /* 試験用 (v0.3.117) */
  /* v0.3.119 (R12Y191U3 · 形式 = エンジン v0.5.280 queue dl_card): 書類のダウンロード失敗 — 業者 · BKG · メール受信 · 失敗 n / 最大 · 次の再試行 · 最後の失敗の理由。
     次の再試行で取れたら エンジンが 完了 にする (元に戻す 無し) · 最大回数 失敗 = 「自動取得を停止しました」 */
  function jstHm(s) {
    if (!s) return '—';
    var t = Date.parse(s);
    if (isNaN(t)) return String(s);
    var d = new Date(t + 9 * 3600 * 1000).toISOString();
    return d.slice(5, 7) + '/' + d.slice(8, 10) + ' ' + d.slice(11, 16);
  }
  function dlTitle(q) { var dc = q.dl_card || {}; return 'BKG ' + ((dc.bkg || []).join(' / ') || '—'); }
  function dlCardHtml(q, st) {
    var dc = q.dl_card || {};
    var row = function (k, v, cls) { return '<div><span class="k">' + k + '</span> <span class="' + (cls || '') + '">' + esc(v) + '</span></div>'; };
    var done = !!(st && st.done);
    return '<div class="c01-hold c01-dlfail">' +
      row('業者', dc.packer || q.packer_guess || '—') + row('BKG', (dc.bkg || []).join(' / ') || '—', 'mono') +
      row('メール受信', jstHm(dc.received_at || q.received_at), 'mono') +
      row('失敗', (dc.attempts || 0) + ' / ' + (dc.max_tries || '—') + ' 回', 'mono') +
      (done ? '' : row('次の自動再試行', dc.stopped ? '停止しました' : jstHm(dc.next_try), 'mono')) +
      (dc.reason_ja ? row('最後の失敗の理由', dc.reason_ja) : '') +
      (done ? '' : '<p class="c01-note2' + (dc.stopped ? ' c01-err' : '') + '">' + (dc.stopped ? '自動取得を停止しました — 手動でダウンロードしてください。' :
        '自動で再試行しています。取得できれば このカードは自動で 完了 になります。急ぎの時は 手動でダウンロードしてください。') + '</p>') + '</div>';
  }
  C01.dlCardHtml = function (q, st) { return dlCardHtml(q, st); };   /* 試験用 */
  C01.dlTitle = function (q) { return dlTitle(q); };
  C01.dlNote = function (q) { return noteOf(q, 0, []); };
  C01.dlSubmit = function (q) { return [readyOf(q), submitLabel(q)]; };
  function bkgHintHtml(q, st) {
    var h = bkgHintOf(q);
    if (!h || (st && st.done)) return '';
    return '<div class="c01-bkghint">⚠ ' + esc(bkgHintText(q)) + ' — 候補 IV ' +
      (linkIvOn() ? '<button type="button" class="c01-chip" data-linkiv="' + esc(h.iv_no) + '" title="「IVに連結」の欄に入れます（連結はまだしません）">' + esc(h.iv_no) + '</button>' : '<span class="mono">' + esc(h.iv_no) + '</span>') + '</div>';
  }
  /* v0.3.116 (R12Y178U2 · #493 · エンジン out_hold_photo_card · v0.5.266): 写真・IV未定 — 主ボタン 「この写真の行を選ぶ」:
     候補 ① 写真で読んだ CT (チェックデジット ✓ / ✗) と同じ CT の行 ② 件名の BKG 1 文字違いの IV の 写真 0 の行 ③ 下の 「IVに連結」 に BKG / IV を直接。
     候補を押す = 「IVに連結」 に IV · 行 (または枠) が入る (連結は人が押す · 元に戻せます)。「搬入票ではない」 の代わりに 「当社の積込写真ではない」 + 理由 */
  var PH_REASONS = [['claim', 'クレーム'], ['sample', 'サンプル'], ['rr', '放射線（RR）'], ['cotecna', '検査（COTECNA）'], ['other_packer', '別の業者'], ['other', 'その他']];
  var PH_SRC = { photo_ct: '写真の CT と同じ', bkg_hint: '件名の BKG（1 文字違い）の 写真なしの行' };
  function photoRowCands(q) { return (photoHold(q) && q.photo_card.cands) || []; }
  function photoRowHtml(q, st) {
    if (st && st.done) return '';
    var pc = q.photo_card, cs = photoRowCands(q), lk = linkIvOn();
    var reads = (pc.cts || []).map(function (x) { return '<span class="mono">' + esc(x.ct) + '</span> ' + (x.ct_ok ? '✓' : '✗（チェックデジット違い）'); }).join(' · ');
    return '<div class="c01-photorow" id="photo-row"><div class="k">この写真の行を選ぶ</div>' +
      '<div class="t2">写真 ' + (pc.photos || 0) + ' 枚 · 写真で読んだ CT: ' + (reads || 'なし') + '</div>' +
      (cs.length ? cs.map(function (x, i) {
        return '<button type="button" class="c01-chip" data-photorow="' + i + '"' + (lk ? '' : ' disabled') + ' title="「IVに連結」の欄に入れます（連結はまだしません）">' +
          esc(x.iv_no) + ' · ' + esc(x.ct || '（CT 不明）') + (x.ct_ok === true ? ' ✓' : x.ct_ok === false ? ' ✗' : '') + ' · ' + esc(PH_SRC[x.src] || x.src) + '</button>';
      }).join('') : '<p class="c01-note2">候補の行がありません — 下の 「IVに連結」 に BKG / IV を入れてください</p>') + '</div>';
  }
  C01.photoRowHtml = photoRowHtml;      /* 試験用 */
  function photoPick(q, i) {
    var x = photoRowCands(q)[i];
    if (!x) return;
    var iv = ((S.jik && S.jik.ivs) || []).filter(function (y) { return y.iv_no === x.iv_no; })[0];
    var r = iv ? (iv.rows || []).filter(function (y) { return y.container_id === x.container_id; })[0] : null;
    var v = { iv: x.iv_no, slot: (r && r.slot_guid) || null, row: null, move: null };
    if (linkAbOn() && r && r.ct) { v.ab = 'a'; v.row = r.container_id; }   /* 同じ CT の行 = その行の写真として (a) */
    else if (linkAbOn()) v.ab = 'b';
    S.qvals[q.queue_id] = v;
    render();
  }
  function photoNotHtml() {
    return '<button id="q-notphoto" class="c01-btn-ghost2 danger" title="当社の積込写真ではありません（ファイルは消しません · 元に戻せます）">当社の積込写真ではない</button>' +
      '<div class="c01-nhquick"><span class="t2">理由:</span>' + PH_REASONS.map(function (x) {
        return '<button type="button" class="c01-nhr" data-nphq="' + x[0] + '" title="この理由で 「当社の積込写真ではない」 にします（元に戻せます）">' + esc(x[1]) + '</button>';
      }).join('') + '</div>';
  }
  function notOursPhoto(q, code) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var hs = (q.files || []).filter(function (x) { return x.sha16; }).map(function (x) { return x.sha16; });
    if (!hs.length) return;
    var c0 = photoRowCands(q)[0];
    if (c0 && !window.confirm('この写真は ' + c0.iv_no + ' ' + (c0.ct || '') + ' の候補です。本当に対象外ですか？')) return;
    var v = { sha16: hs.filter(function (h, i) { return hs.indexOf(h) === i; }), kind: 'not_ours_photo' };
    if (code) v.reason_code = code;
    var a = mkAction('not_hannyuhyo', { iv: q.iv_no || null, ct: null, field: null, value: v, source: null, queue_id: q.queue_id });
    writeAction(a).then(function () { S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); toast('「当社の積込写真ではない」にしました（完了 から 元に戻せます）', 'success'); });
  }
  C01.notOursPhoto = notOursPhoto;      /* 試験用 */
  function bkgHintDefault(q) {
    var h = bkgHintOf(q);
    if (h && !S.qvals[q.queue_id]) S.qvals[q.queue_id] = { iv: h.iv_no };
  }
  function weakHintText(q) {
    var h = q && q.kind === '写真のCT' && q.weak_hint && typeof q.weak_hint === 'object' ? q.weak_hint : null;
    var t = h ? String(h.ct_tail || String(h.ct || '').slice(-4)) : '';
    return t ? '同じブッキングの別の行（CT …' + t + '）の写真かもしれません。写真を見て、同じならその CT を選んで移してください。' : null;
  }
  C01.weakHintText = weakHintText;      /* 試験用 */
  function photoCands(q, iv) {
    var wh = q && q.weak_hint && q.weak_hint.ct ? String(q.weak_hint.ct) : '';
    if ((q.candidates || []).length) return wh && q.candidates.indexOf(wh) < 0 ? q.candidates.concat([wh]) : q.candidates;
    if (!iv) return [];
    /* 安定キー IV + CT + 業者: この写真の行と同じ業者の行だけ (エンジン apply.container_by と同じ) */
    var me = iv.rows.filter(function (r) { return r.container_id === q.container_id; })[0];
    var pk = me ? (me.packer || iv.packer) : null;
    var l = iv.rows.filter(function (r) { return r.ct && r.container_id !== q.container_id && (!pk || (r.packer || iv.packer) === pk); }).map(function (r) { return r.ct; });
    return wh && l.indexOf(wh) < 0 ? l.concat([wh]) : l;
  }
  /* v0.3.11 (R7J Part A): 同じカードの 値の違い・手入力 で まだ終わっていない項目 */
  function openValueItems(q) {
    var cd = cardOf(S.cards, q.queue_id);
    if (!cd) return VALUE_KINDS[q.kind] ? [q] : [];
    var ov = overlay();
    return cd.items.filter(function (y) { return VALUE_KINDS[y.kind] && !queueState(y, ov).done; });
  }
  function submitLabel(q) {
    if (dlFail(q)) return q.dl_card.stopped ? '手動でダウンロードしてください' : '自動で再試行しています';   /* v0.3.119 (R12Y191U3) */
    if (VALUE_KINDS[q.kind]) return '未入力の項目があります';
    if ((q.kind === HOLD || faxLinkOn(q)) && linkIvOn() && linkAbOn() && linkIvOf(q)) {     /* v0.3.67 (R12Y5) */
      var lp = linkPlanOf(q, linkIvOf(q));
      if (lp.block) return 'この枠には連結できません';
      if (lp.need === 'ab') return 'この書類は どれ？ を選んでください';
      if (lp.need === 'row') return '追加書類を付ける行を選んでください';
      if (lp.need === 'move') return '今の行を移す空き枠を選んでください';
    }
    if (q.kind === HOLD || faxLinkOn(q)) return linkIvOn() ? 'IV と枠を選んでください' : 'IV 連結は準備中';
    return '選んでください';
  }
  function refreshSubmit(q) {
    var b = $('q-submit');
    var r = readyOf(q);
    b.disabled = !r;
    b.className = 'c01-btn-big' + (r ? ' ready' : '');
    b.textContent = r ? '確認して次へ' : submitLabel(q);
  }
  function readyOf(q) {
    if (dlFail(q)) return false;                                   /* v0.3.119 (R12Y191U3): 押すボタンは無い (情報だけ) */
    var v = S.qvals[q.queue_id] || {};
    if (VALUE_KINDS[q.kind]) {
      var its = openValueItems(q);
      return its.length > 0 && its.every(function (y) { return !!String((S.qvals[y.queue_id] || {})[y.field] || '').trim(); });
    }
    if (q.kind === '写真のCT') return S.qchoice[q.queue_id] !== undefined || !!String(v.ct || '').trim();
    if (q.kind === PHOTO_SET) return !!q.ct;
    if (q.kind === VCHK) { var vr = rowByCid(q.container_id); return !!(vr && vr.r && (vr.r.ct || q.ct)); }
    if (faxLinkOn(q)) return linkReady(q);                       /* v0.3.67 (R12Y5): (a)/(b) も同じ判断 (linkPlanOf) */
    if (q.kind === '未分類FAX') return S.qchoice[q.queue_id] !== undefined || !!String(v.iv || '').trim();
    if (q.kind === SAME) return !!q.same;
    if (q.kind === FOREIGN) return (q.files || []).some(function (f) { return f.sha16; });
    if (q.kind === REVIEW) return !!q.container_id;
    if (q.kind === IDIFF) return !!q.container_id;
    if (q.kind === HOLD) return linkIvOn() && linkReady(q);
    return false;
  }
  /* v0.3.100 (R12Y107): エンジンが 値の違い 項目に付けた原因 (cause_label · 今は T/W の 写真の板読み疑い だけ) — 無い時 = null (画面の文はこれまでどおり) */
  function causeOf(items) {
    var y = (items || []).filter(function (z) { return z && z.kind === '値の違い' && z.cause_label; })[0];
    return y ? y.cause_label + ' — 写真の重量プレートの読み取りが怪しいため、搬入票の ' + (FIELD_LABEL[y.field] || y.field) + ' を確認してください。' : null;
  }
  function noteOf(q, nv, items) {
    var cz = VALUE_KINDS[q.kind] ? causeOf(items && items.length ? items : [q]) : null;
    if (VALUE_KINDS[q.kind] && nv > 1) return 'このコンテナの ' + nv + ' 項目をまとめて確認します。原本を見て、正しい値を選ぶか入力してください。' + (cz ? ' ' + cz : '');
    if (q.kind === '値の違い' && cz) return cz;
    if (q.kind === '値の違い') return FIELD_LABEL[q.field] + ' が出典によって違います。原本を見て、正しい方を選ぶか入力してください。';
    if (q.kind === '手入力') return FIELD_LABEL[q.field] + ' が読めませんでした。原本を見て入力してください。';
    if (q.kind === '写真のCT') return '写真から CT 番号が読めませんでした。写真を見て、どのコンテナか選んでください。' + (weakHintText(q) ? ' ' + weakHintText(q) : '');   /* v0.3.114 (R12Y176) */
    if (q.kind === PHOTO_SET) return q.reason_text || '通関用写真が不足しています';     /* エンジンの既存理由文 (reason_text) をそのまま */
    if (q.kind === REVIEW) return '確認済の行ですが、根拠が合いません — 原本を見て、このままで良いか確かめてください。';
    if (q.kind === IDIFF) return 'Compass入力 の後で 値 · 枠 が違っています — 原本を見て、入力値のままで良いか、新しい値で入れ直すかを選んでください。';
    if (q.kind === VCHK) return '値に確かめ切れていない所があります。原本と写真を見て、合っていれば「確認する」（値はそのまま）· 違っていれば ✎ 修正。';
    if (dlFail(q)) return q.dl_card.stopped ? '自動取得を停止しました — 手動でダウンロードしてください' : '書類のダウンロードに続けて失敗しています — 自動で再試行しています（CUT 当日）';   /* v0.3.119 (R12Y191U3) */
    if (q.kind === HOLD && q.cand) return '実況表の「受信中・候補あり」の候補ファイルです — この行の搬入票なら「IVに連結」、違えば「搬入票ではない」。';   /* v0.3.31 (R8V #254) */
    if (q.kind === HOLD) return '受信したメールの書類ですが、どの業者・インボイスか判定できず保留になっています。';
    if (q.kind === SAME) return '写真のない FAX の行と、搬入票のない写真の行が 同じコンテナかもしれません（CT・シールの読み違い）。原本と写真を見て決めてください。';
    return 'どのインボイスの搬入票か判定できませんでした。';
  }
  /* v0.3.18 (R7S #4): シール候補の 船会社の形式 — エンジンが項目に付けた時だけ (無い時は これまでどおり)。
     ① seal_fmt_ok = { "候補の値": true | false } (エンジン Rules.seal_ok の結果そのまま · あればこれを使う)
     ② seal_format = { regex, prefixes: [..] または "A;B", digits: 8 または "6~7", prefix_required } (carrier マスターの列 · エンジン seal_ok と同じ規則で TOOL が判定)
     戻り = 関数 (値 → true 合う · false 合わない · null 分からない) · 形式の情報が無い = null */
  function sealFmtOf(y) {
    if (!y || y.field !== 'seal') return null;
    var mp = y.seal_fmt_ok && typeof y.seal_fmt_ok === 'object' ? y.seal_fmt_ok : null;
    var sf = y.seal_format && typeof y.seal_format === 'object' ? y.seal_format : null;
    if (!mp && !sf) return null;
    return function (v) {
      var raw = String(v == null ? '' : v);
      if (mp && Object.prototype.hasOwnProperty.call(mp, raw)) return mp[raw] === true ? true : mp[raw] === false ? false : null;
      if (!sf) return null;
      var t = raw.toUpperCase().replace(/[\s\-]/g, '');
      if (!t) return null;
      if (sf.regex) {
        try { return new RegExp('^(?:' + sf.regex + ')').test(t); } catch (e) { return null; }
      }
      var pre = (Array.isArray(sf.prefixes) ? sf.prefixes : String(sf.prefixes || '').split(/[;\/]/))
        .map(function (x) { return String(x || '').replace(/-/g, '').toUpperCase(); }).filter(Boolean);
      var dig = String(sf.digits == null ? '' : sf.digits);
      if (!pre.length && !dig) return null;
      var onlyDigits = /^\d+$/.test(t);
      if (pre.length && !pre.some(function (x) { return t.indexOf(x) === 0; }) && !(onlyDigits && sf.prefix_required === false)) return false;
      var nd = t.replace(/\D/g, '').length;
      if (/^\d+$/.test(dig) && nd !== +dig) return false;
      var m = /^(\d+)~(\d+)$/.exec(dig);
      if (m && !(+m[1] <= nd && nd <= +m[2])) return false;
      return true;
    };
  }
  /* 候補の並び (形式に合うものを先 · 同じなら元の順) と 印 — 元の番号 (i) はそのまま (クリックの data-alt · data-i) */
  function sealAlts(y, alts) {
    var fm = sealFmtOf(y);
    var list = alts.map(function (a, i) { return { a: a, i: i, ok: fm ? fm(a[1]) : null }; });
    if (!fm) return { list: list, fmt: false, pick: null };
    list.sort(function (p, q2) { var sp = p.ok === true ? 0 : p.ok === false ? 2 : 1, sq = q2.ok === true ? 0 : q2.ok === false ? 2 : 1; return sp - sq || p.i - q2.i; });
    var okVals = {};
    list.forEach(function (e) { if (e.ok === true) okVals[String(e.a[1])] = okVals[String(e.a[1])] || e; });
    var ks = Object.keys(okVals);
    return { list: list, fmt: true, pick: ks.length === 1 ? okVals[ks[0]] : null };
  }
  function hintOf(fd) {
    return fd === 'ct' ? '英字4 + 数字7 · チェックデジット' : fd === 'seal' ? '英数字（空白なし）' : fd === 'work_date' ? 'YYYY-MM-DD' : '正の整数';
  }
  /* v0.3.11: 次 = 同じカードのまだの項目 → 一覧の次のカード (終わっていないもの) */
  function nextQueueId(q) {
    var ov = overlay();
    var cards = queueCards(ov).cards;
    var cd = cardOf(cards, q.queue_id);
    if (cd) {
      var rest = cd.items.filter(function (y) { return y.queue_id !== q.queue_id && !queueState(y, ov).done && !(VALUE_KINDS[q.kind] && VALUE_KINDS[y.kind]); });
      if (rest.length) return rest[0].queue_id;
    }
    var i = cards.indexOf(cd);
    var after = cards.slice(i + 1).concat(cards.slice(0, Math.max(i, 0)));
    var n = after.filter(function (c) { return !c.done && c !== cd && (!S.qiv || cardIv(c).indexOf(S.qiv) >= 0); })[0];
    return n ? (n.open[0] || n.items[0]).queue_id : q.queue_id;
  }
  /* v0.3.11 (R7J Part B): 「搬入票ではない」 — ファイルは消さない · エンジンが その書類を出典から外す · 元に戻せる */
  /* v0.3.20 (R7U Part D): 他社搬入票候補 — 「他社の書類」 = not_hannyuhyo (その書類だけ使わない) · 「当社の書類」 = ours_doc (値をもう一度使う · 学習の記録) */
  /* v0.3.53 (R10X · #309 · エンジン v0.5.125 cycle_input_slot_check): 違いが 「COMPASS で別の枠」 (why compass_slot) だけのカード */
  function idiffSlotOnly(q) {
    var d = q.input_diff || {}, ks = Object.keys(d);
    return ks.length > 0 && ks.every(function (k) { return (d[k] || {}).why === 'compass_slot'; });
  }
  /* v0.3.98 (R12Y98 · エンジン v0.5.218): 「枠の作り直し（n 本）」 — 1 枚 · 行ごとに 入力値 / 新しい枠 の 6 項目 · ボタン 1 つ + 確認 1 回 → 今と同じ input_slot_take を 1 本ずつ順に
     (旧 TOOL の 一括送信 と同じ形) · 保存できなかった行は 1 本ずつのカードに戻る · 元に戻す = 1 本ずつ */
  function rcCard(cd) { return !!(cd && cd.key && cd.key.indexOf('r:') === 0); }
  function rcTitle(cd) { return '枠の作り直し（' + cd.items.length + ' 本）'; }
  var RC_FIELDS = [['ct', 'CT番号'], ['seal', 'シール番号'], ['n_w', '正味重量'], ['g_w', '総重量'], ['t_w', '風袋重量'], ['bales', 'ベール数']];
  function rcSame(f, a, b) {
    var e = function (x) { return x == null || String(x).trim() === ''; };
    if (e(a) && e(b)) return true;
    if (f === 'ct' || f === 'seal') return String(a == null ? '' : a).toUpperCase().replace(/[^A-Z0-9]/g, '') === String(b == null ? '' : b).toUpperCase().replace(/[^A-Z0-9]/g, '');
    var na = parseFloat(String(a).replace(/,/g, '')), nb = parseFloat(String(b).replace(/,/g, ''));
    return !isNaN(na) && !isNaN(nb) ? Math.abs(na - nb) < 1e-6 : String(a) === String(b);
  }
  function rcHtml(cd, iv, ov) {
    var show = function (v) { return v == null || v === '' ? '（空）' : String(v); };
    var h = '<div class="c01-hold c01-idiff c01-rc" id="q-rc"><div><span class="k">理由</span> ' +
      esc('COMPASS で枠が作り直されています（入力した枠は COMPASS にもうありません）。CT · シール · 重量 · ベール数 は 新しい枠と同じです。') + '</div>';
    cd.items.forEach(function (y) {
      var s = (y.input_diff || {}).slot || {}, st = queueState(y, ov);
      h += '<details class="c01-rcrow" data-rcq="' + esc(y.queue_id) + '"><summary><span class="mono">' + esc(y.ct || '（CT 不明）') + '</span> <span class="t2">→ ' + esc(idiffSlotText(iv, s.new)) + '</span>' +
        (st.done ? ' <span class="c01-rcdone">✓ ' + esc(st.by || '') + '</span>' : '') +
        (st.done && inputUndoOn() && st.aid && !st.mineLost ? ' <button class="c01-btn-ghost2" data-rcundo="' + esc(y.queue_id) + '">元に戻す</button>' : '') + '</summary>' +
        '<table class="c01-same c01-idtab"><thead><tr><th></th><th>入力値</th><th>新しい枠</th></tr></thead><tbody>' +
        RC_FIELDS.map(function (fl) {
          var a = (s.input_vals || {})[fl[0]], b = (s.new_vals || {})[fl[0]];
          return '<tr' + (rcSame(fl[0], a, b) ? '' : ' class="d"') + '><th>' + esc(fl[1]) + '</th><td class="mono">' + esc(show(a)) + '</td><td class="mono">' + esc(show(b)) + '</td></tr>';
        }).join('') + '</tbody></table></details>';
    });
    return h + '<p class="c01-note2">' + esc('「まとめて COMPASS の配置を正とする」 = 全部の行の枠を COMPASS の新しい枠にします（値は そのまま · 1 本ずつ 元に戻せます）。保存できなかった行は 1 本ずつのカードに戻ります。') + '</p></div>';
  }
  function rcBulk(cd) {
    var q0 = cd.items[0];
    if (!S.me) { S.qmsg[q0.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var ov = overlay(), open = cd.items.filter(function (y) { return !queueState(y, ov).done; });
    if (!open.length) return;
    if (!window.confirm('COMPASS で枠が作り直されています。' + open.length + ' 本 すべて、COMPASS で今入っている枠を正しいとして 行の枠を変えます（値は そのまま · 1 本ずつ 元に戻せます）。よろしいですか？')) return;
    S.rcSplit = S.rcSplit || {};
    var okN = 0, fail = [], chain = Promise.resolve();
    open.forEach(function (y) {
      chain = chain.then(function () {
        return writeAction(mkAction('input_slot_take', { iv: y.iv_no || null, ct: y.ct || null, field: null, value: null, source: null, queue_id: y.queue_id }))
          .then(function () { okN++; }, function () { fail.push(y.queue_id); S.rcSplit[y.queue_id] = 1; });
      });
    });
    chain.then(function () {
      S.qsel = fail.length ? fail[0] : nextQueueId(q0); S.zoom = 100; S.rot = 0; S.rotKey = null; render();
      toast(fail.length ? 'COMPASS の枠を正としました ' + okN + ' 本 · 保存できなかった ' + fail.length + ' 本は 1 本ずつのカードに戻しました' : 'COMPASS の枠を正としました（' + okN + ' 本 · 次の判定で反映）', fail.length ? 'error' : 'success');
    });
  }
  C01.rcCard = rcCard;
  function idiffAction(q, act) {   /* v0.3.52 (R10W · #307): input_keep / input_diff_take · v0.3.53 (R10X · #309): input_slot_take (値 null · field null · queue_id) */
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    if (act === 'input_diff_take' && !window.confirm('この行の 「入力済」 の固定を外して、新しい値で Compass に入れ直します（Compass入力 の画面が開きます）。よろしいですか？')) return;
    if (act === 'input_slot_take' && !window.confirm('COMPASS で今入っている枠を正しいとして、この行の枠を変えます（値は そのまま）。よろしいですか？')) return;
    var a = mkAction(act, { iv: q.iv_no || null, ct: q.ct || null, field: null, value: null, source: null, queue_id: q.queue_id });
    writeAction(a).then(function () {
      if (act === 'input_diff_take') {
        toast('新しい値で Compass 再入力 — Compass入力 の画面で入力してください', 'success');
        if (q.iv_no) openCompass(q.iv_no);
        return;
      }
      S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render();
      toast(act === 'input_slot_take' ? 'COMPASS の枠を正としました（次の判定で反映）' : '入力値のままにしました（次の判定で反映）', 'success');
    });
  }
  /* v0.3.69 (R12Y9 · #370): 「COMPASSの値を正とする」 = 違う項目ごとに 手入力 (mode edit · 同じ queue_id) — エンジン actions_value_edit · 元に戻す = 各項目の 「元に戻す」 */
  function idiffCompassTake(q) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var d = q.input_diff || {}, fs = Object.keys(d).filter(function (f) { return f !== 'slot' && (d[f] || {}).why === 'compass_edited'; });
    if (!fs.length) return;
    var txt = fs.map(function (f) { return (IDIFF_FIELDS.filter(function (x) { return x[0] === f; })[0] || [f, f])[1] + ': ' + String(d[f].input == null ? '（空）' : d[f].input) + ' → ' + String(d[f].new); }).join('\n');
    if (!window.confirm('COMPASS の画面で直した値を正しいとして、この行の値を変えます。\n' + txt + '\nよろしいですか？')) return;
    var acts = [];
    for (var i = 0; i < fs.length; i++) {
      var v = C01.validate.field(fs[i], d[fs[i]].new);
      if (!v.ok) { S.qmsg[q.queue_id] = FIELD_LABEL[fs[i]] + ': ' + v.error; render(); return; }
      acts.push(mkAction('manual_input', { iv: q.iv_no, ct: q.ct, field: fs[i], value: v.value, source: '手入力', queue_id: q.queue_id, mode: 'edit', override: v.override }));
    }
    var chain = Promise.resolve();
    acts.forEach(function (a) { chain = chain.then(function () { return writeAction(a); }); });
    chain.then(function () { S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); toast('COMPASS の値を正としました（次の判定で反映）', 'success'); });
  }
  function reviewKeep(q) {      /* v0.3.47 (R9Y Part 0-2): 「このまま（確認済）」 = _actions review_keep (値 · 判定は そのまま · 元に戻す) */
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var a = mkAction('review_keep', { iv: q.iv_no || null, ct: q.ct || null, field: null, value: null, source: null, queue_id: q.queue_id });
    writeAction(a).then(function () {
      S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render();
      toast('このまま（確認済）にしました（完了 から 元に戻せます）', 'success');
    });
  }
  function foreignAction(q, act) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var hs = (q.files || []).filter(function (x) { return x.sha16; }).map(function (x) { return x.sha16; });
    if (!hs.length) return;
    var a = mkAction(act, { iv: q.iv_no || null, ct: q.ct || null, field: null, value: { sha16: hs.filter(function (h, i) { return hs.indexOf(h) === i; }) }, source: null, queue_id: q.queue_id });
    writeAction(a).then(function () {
      S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render();
      toast(act === 'ours_doc' ? '「当社の書類」にしました（完了 から 元に戻せます）' : '「他社の書類」にしました — この書類の値を使いません（完了 から 元に戻せます）', 'success');
    });
  }
  /* v0.3.31 (R8V Part C · 決定 #255): 「搬入票ではない」 の 理由 (任意 · どの言語でも · ひとことでOK) → _actions value.reason_code · reason_text
     → エンジンが学習の例として残す (判定には使わない) · 理由なしでも押せる (空 = 記録だけ) */
  var NH_REASONS = [['other_doc', '別の書類（請求書など）'], ['own_blank_form', '当社の書式（空欄）'], ['other_packer', '別の業者・別の案件'],
    ['duplicate', '重複・同じもの'], ['other', 'その他']];
  var NH_TEXT_MAX = 300;
  /* v0.3.38 (R9K 0-5 d · 決定 #272): 「搬入票ではない」 の横に よく使う理由 5 つ (ひとことでOK) — 押すと その理由で すぐ記録。
     本ボタン 「搬入票ではない」 = 今までどおり 理由の窓 (空でも押せる) */
  function nhQuickHtml() {
    return '<div class="c01-nhquick" data-nhquick><span class="t2">理由（ひとことでOK）:</span>' + NH_REASONS.map(function (x) {
      return '<button type="button" class="c01-nhr" data-nhq="' + x[0] + '" title="この理由で 「搬入票ではない」 にします（元に戻せます）">' + esc(x[1]) + '</button>';
    }).join('') + '</div>';
  }
  function reasonDialog(done) {
    var old = $('c01-nhdlg');
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.id = 'c01-nhdlg';
    box.className = 'c01-nhdlg';
    box.innerHTML = '<div class="c01-nhbox" role="dialog" aria-label="搬入票ではない">' +
      '<div class="t">この書類を「搬入票ではない」にしますか？</div>' +
      '<div class="s">ファイルは消しません · 同じファイルは確認リストに出なくなります · 完了 から 元に戻せます</div>' +
      '<div class="r">理由 <span class="ok">ひとことでOK（簡単で大丈夫です）</span></div>' +
      '<div class="b">' + NH_REASONS.map(function (x) { return '<button type="button" class="c01-nhr" data-nhr="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<textarea id="c01-nhtext" maxlength="' + NH_TEXT_MAX + '" rows="2" placeholder="自由に（どの言語でも · 書かなくても押せます）"></textarea>' +
      '<div class="f"><button type="button" id="c01-nhok" class="c01-btn-ghost2 danger">搬入票ではない</button> <button type="button" id="c01-nhno" class="c01-btn-ghost2">やめる</button></div>' +
      '<div class="c01-foot">✦ Powered by LEENAI Automation System</div></div>';
    document.body.appendChild(box);
    var code = null;
    box.querySelectorAll('[data-nhr]').forEach(function (el) {
      el.onclick = function () {
        code = code === el.getAttribute('data-nhr') ? null : el.getAttribute('data-nhr');
        box.querySelectorAll('[data-nhr]').forEach(function (y) { y.classList.toggle('on', y.getAttribute('data-nhr') === code); });
      };
    });
    var close = function () { if (box.parentNode) box.parentNode.removeChild(box); };
    $('c01-nhno').onclick = close;
    $('c01-nhok').onclick = function () {
      var t = String($('c01-nhtext').value || '').trim().slice(0, NH_TEXT_MAX);
      close();
      done({ code: code, text: t || null });
    };
  }
  function notHannyuhyo(q, f, preset) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var ask = preset ? function (done) { done(preset); } : reasonDialog;             /* v0.3.38 (R9K 0-5 d): 理由ボタンから = 窓なし */
    if (q.kind === '未分類FAX') {
      /* v0.3.37 (R9K 0-5 f · 決定 #272): 未分類FAX も 理由の窓 (同じ理由ボタン · ひとことでOK · 空でも押せる)。action 名は not_ours のまま (エンジンの反映の道は同じ)
         value = 理由 + sha16 (理由も sha16 も無い = null = 今までと同じ形) → エンジンが学習の例として残す (判定には使わない) */
      ask(function (why) {
        var fh = (q.files || []).filter(function (x) { return x.sha16; }).map(function (x) { return x.sha16; });
        var v0 = {};
        if (why.code) v0.reason_code = why.code;
        if (why.text) v0.reason_text = why.text;
        if (fh.length) v0.sha16 = fh.filter(function (h, i) { return fh.indexOf(h) === i; });
        var a0 = mkAction('not_ours', { iv: null, ct: null, field: null, value: Object.keys(v0).length ? v0 : null, source: null, queue_id: q.queue_id });
        writeAction(a0).then(function () { S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); toast('「搬入票ではない」にしました（完了 から 元に戻せます）', 'success'); });
      });
      return;
    }
    var hs = f && f.sha16 ? [f.sha16] : (q.files || []).filter(function (x) { return x.sha16; }).map(function (x) { return x.sha16; });
    if (!hs.length) return;
    var bh = bkgHintOf(q);                                          /* v0.3.115 (R12Y178U1 · #492): 押し間違いを防ぐ */
    if (bh && (bh.photos || 0) > 0 && !window.confirm('この写真は ' + bh.iv_no + ' の候補です。本当に搬入票ではないですか？')) return;
    ask(function (why) {
      var v = { sha16: hs.filter(function (h, i) { return hs.indexOf(h) === i; }) };
      if (why.code) v.reason_code = why.code;
      if (why.text) v.reason_text = why.text;
      if (q.cand) v.source = 'cand';
      var a = mkAction('not_hannyuhyo', { iv: q.iv_no || null, ct: q.ct || null, field: null, value: v, source: null, queue_id: q.queue_id });
      writeAction(a).then(function () { S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); toast('「搬入票ではない」にしました（完了 から 元に戻せます）', 'success'); });
    });
  }
  /* v0.3.12 (R7K Part C): 「同じコンテナとして合わせる」 (merge_same) · 「別のコンテナ」 (not_same) — 2 行の container_id を記録 · エンジンが次の判定で合わせる */
  function sameAction(q, act) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    if (!q.same) return;
    if (act === 'merge_same' && !window.confirm('この 2 行を同じコンテナとして合わせますか？\n（写真の行の CT を使います · 完了 から 元に戻せます）')) return;
    var a = mkAction(act, { iv: q.iv_no, ct: q.same.photo.ct || null, field: null,
      value: { pair_id: q.queue_id, fax_container_id: q.same.fax.container_id, photo_container_id: q.same.photo.container_id }, source: null, queue_id: q.queue_id });
    writeAction(a).then(function () { S.qsel = nextQueueId(q); render(); toast(act === 'merge_same' ? '合わせました（次の判定で反映 · 完了 から 元に戻せます）' : '別のコンテナにしました', 'success'); });
  }
  function undoAction(q) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var st = queueState(q, overlay());
    if (!st.aid) return;
    /* v0.3.46 (R9X Part 00-2): 「連結して確認」 = 同じ queue の値の確認も 元に戻す (両方) · v0.3.126: 見出し 「追加書類」 と同じ関数 */
    undoLinkChain(st.aid, st.act === 'link_iv' ? q.queue_id : null, q.iv_no, q.ct).then(function (n) {
      render(); toast(n ? '元に戻しました（連結 + 確認した値 ' + n + '）' : '元に戻しました', 'success');
    });
  }
  /* ── v0.3.23 (R7W Part D · 決定 #206): 業者・IV 未定 = 「IVに連結」 — 担当者が BKG / IV を入れ (候補 · 前に連結した IV が上) → そのブッキングの枠を選ぶ (必須)
     安全: 無い BKG / IV = 選べない · 書類の業者 ≠ 枠の業者 = 確認窓 · もう行がある枠 = 確認窓 · 元に戻す · 人が選んだ枠 = エンジンが固定 (s2_human_link_iv) ── */
  /* ── v0.3.94 (R12Y84U4 · #425 · エンジン act_insp_doc → meta.insp_doc): 「検査書類（COTECNA）」 — 業者・IV未定 · 未分類FAX カードのファイルを
     選んだ IV の COTECNA フォルダ (書類 = _COTECNA/_書類 · 写真 = _COTECNA/_BALING/{メール}) に入れる。判定 · 値 · 行は変わらない (エンジンの出力だけ) ·
     同じ内容が その IV の COTECNA に もうある時は 入れない (エンジン) · 元に戻す = 入れたファイルだけ 外す。IV の候補 = 同じ送信元が最近送った IV (エンジン insp_iv_recent) → 候補の IV ── */
  function inspDocOn(q) { return !!(C01.RULES || {}).inspDoc && !!(S.meta && S.meta.insp_doc) && !!q && ((q.kind === HOLD && !dlFail(q)) || q.kind === '未分類FAX'); }
  function inspIvCands(q) {
    var out = [];
    (q.insp_iv_recent || []).concat(q.candidates || []).forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function inspDocForm(q) {
    S.inspIv = S.inspIv || {};
    var cs = inspIvCands(q), v = S.inspIv[q.queue_id] || '', nr = (q.insp_iv_recent || []).length;
    return '<details class="c01-inspdoc" id="q-inspbox"' + (v ? ' open' : '') + '><summary>検査書類（COTECNA）として入れる IV</summary>' +
      (cs.length ? '<div class="c01-choices">' + cs.map(function (x, i) {
        return '<button class="c01-choice' + (v === x ? ' on' : '') + '" data-inspiv="' + esc(x) + '"><span class="mono">' + esc(x) + '</span><span class="s">' + (i < nr ? '同じ送信元の最近の IV' : '候補の IV') + '</span></button>';
      }).join('') + '</div>' : '') +
      '<label class="c01-direct">IV 番号を入力<input id="q-inspiv" placeholder="IV 番号" value="' + esc(v) + '"></label>' +
      '<p class="c01-note2">IV を選んで 下の 「検査書類（COTECNA）」。その IV の COTECNA フォルダ（書類 = _書類 · 写真 = _BALING）に入れます。値 · 行 · 判定は変わりません。同じ内容が もうある時は 入れません。元に戻せます。</p></details>';
  }
  function inspDocAction(q) {
    S.inspIv = S.inspIv || {};
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var t = String(S.inspIv[q.queue_id] || '').trim().toUpperCase().replace(/\s/g, '');
    if (!t) { S.qmsg[q.queue_id] = '検査書類を入れる IV を選んでください（「検査書類（COTECNA）として入れる IV」）'; render(); var bx = $('q-inspbox'); if (bx) bx.open = true; return; }
    var hit = ivByAny(t), cand = inspIvCands(q).filter(function (x) { return String(x).toUpperCase() === t; })[0];
    var ivNo = hit ? hit.iv_no : cand;
    if (!ivNo) { S.qmsg[q.queue_id] = 'その IV が見つかりません — 実況表の IV か 候補から選んでください'; render(); return; }
    var hs = [];
    (q.files || []).forEach(function (f) { if (f.sha16 && hs.indexOf(f.sha16) < 0) hs.push(f.sha16); });
    if (!hs.length) { S.qmsg[q.queue_id] = 'ファイルがまだありません（ファイル準備中）'; render(); return; }
    if (!window.confirm('この ' + hs.length + ' ファイルを ' + ivNo + ' の 検査書類（COTECNA）に入れますか？\n（値 · 行は変わりません · 完了 から 元に戻せます）')) return;
    var pick = (q.insp_iv_recent || []).indexOf(ivNo) >= 0 ? 'recent' : (q.candidates || []).indexOf(ivNo) >= 0 ? 'candidate' : 'input';
    var a = mkAction('insp_doc', { iv: ivNo, ct: null, field: null, source: null, queue_id: q.queue_id,
      value: { sha16: hs, names: (q.files || []).map(function (f) { return f.name; }).filter(Boolean), pick: pick } });
    writeAction(a).then(function () { S.qsel = nextQueueId(q); render(); toast('検査書類（COTECNA）に入れました（次の出力で反映 · 完了 から 元に戻せます）', 'success'); });
  }
  function linkIvOn() { return !!(C01.RULES || {}).linkIv; }
  function inputUndoOn() { return !!(C01.RULES || {}).inputUndo; }   /* v0.3.56 (R10Z Part 3): エンジン actions_input_undo */
  function ivByAny(t) {
    t = String(t || '').trim().toUpperCase().replace(/\s/g, '');
    if (!t) return null;
    return ((S.jik && S.jik.ivs) || []).filter(function (iv) {
      return String(iv.iv_no || '').toUpperCase() === t || String(iv.bkg_no || '').toUpperCase().replace(/\s/g, '') === t;
    })[0] || null;
  }
  /* v0.3.28 (R8D Part A · 決定 #227): 未分類 FAX カードも 「IVに連結」 — エンジン out_fax_link_iv (q.link_iv) と RULES.faxLinkIv が両方 on の時だけ */
  function faxLinkOn(q) { return !!(q && q.kind === '未分類FAX' && q.link_iv && linkIvOn() && (C01.RULES || {}).faxLinkIv); }
  function targetIv(q, t) {
    /* 終わったブッキング (実況表にない) = エンジンが渡した候補の枠 (q.link_target) */
    var lt = q.link_target;
    t = String(t || '').trim().toUpperCase().replace(/\s/g, '');
    if (!lt || !t || (String(lt.iv_no || '').toUpperCase() !== t && String(lt.bkg_no || '').toUpperCase().replace(/\s/g, '') !== t)) return null;
    return { iv_no: lt.iv_no, bkg_no: lt.bkg_no, state: lt.state, packer: null, fromTarget: true,
      slots: (lt.slots || []).map(function (x) { return { slot_guid: x.slot_guid, packer: x.packer, plant: x.plant, item: x.item, work_date: x.work_date, seq: x.seq }; }),
      rows: (lt.slots || []).filter(function (x) { return x.row_ct; }).map(function (x) { return { slot_guid: x.slot_guid, ct: x.row_ct }; }) };
  }
  function linkIvOf(q) { var t = (S.qvals[q.queue_id] || {}).iv; return ivByAny(t) || (q.kind === '未分類FAX' ? targetIv(q, t) : null); }
  function slotMatch(q, iv, s, r) {
    /* FAX の CT と同じ CT の行がある枠 — 表示だけ (エンジン link_target.match · 実況表の IV は行の CT) */
    var lt = q.link_target && iv && iv.fromTarget ? (q.link_target.slots || []).filter(function (x) { return x.slot_guid === s.slot_guid; })[0] : null;
    if (lt) return lt.match || [];
    var cts = (q.fax_read && q.fax_read.ct) || [];
    return r && r.ct && cts.indexOf(r.ct) >= 0 ? ['CT'] : [];
  }
  function linkIvRecs(q) {
    /* 前に連結した IV (同じファイル名 · 同じ業者候補) — 学習の記録 (_actions link_iv) */
    var names = (q.files || []).map(function (f) { return f.name; }).filter(Boolean);
    var out = [];
    allActions().forEach(function (a) {
      if (a.action !== 'link_iv' || !a.iv || out.indexOf(a.iv) >= 0) return;
      var v = a.value || {};
      if ((v.names || []).some(function (n) { return names.indexOf(n) >= 0; }) || (q.packer_guess && v.packer_guess === q.packer_guess)) out.push(a.iv);
    });
    return out;
  }
  function slotRows(iv) {
    var m = {};
    (iv.rows || []).forEach(function (r) { if (r.slot_guid) m[r.slot_guid] = r; });
    return m;
  }
  /* v0.3.33 (R8Z Part A · #258): 業者・IV 未定 = メールの件名 · 送信元 · 添付 · ファイル準備中 · 他 n 枚 · ZIP の中身 (エンジン out_hold_card_all) */
  function holdMailInfo(q) {
    var mi = q.mail_info || {};
    var h = '';
    if (mi.subject || mi.from) h += '<div class="c01-holdmail" id="q-holdmail"><div><span class="k">件名</span> ' + esc(mi.subject || '—') + '</div>' +
      '<div><span class="k">送信元</span> <span class="mono">' + esc(mi.from || '—') + '</span></div>' +
      ((mi.attach || []).length ? '<div><span class="k">添付</span> ' + esc(mi.attach.slice(0, 8).join(' · ') + (mi.attach.length > 8 ? ' …' : '')) + '</div>' : '') + '</div>';
    if (q.files_pending) h += '<p class="c01-warn2" id="q-filespending">ファイル準備中 — エンジンが次の出力でファイルを置きます（件名 · 添付名で判断できる時は そのまま連結 · 登録できます）</p>';
    /* v0.3.111 (R12Y164): 添付が 画面に出さない形式 (.xls 等 · エンジン files_unshown) だけ = 「準備中」 ではない */
    if ((q.files_unshown || []).length) {
      var ux = q.files_unshown.map(function (e) { return '.' + String(e); });
      var xl = q.files_unshown.every(function (e) { return e === 'xls'; });
      h += '<p class="c01-note2" id="q-filesunshown">' + (xl ? 'Excel（.xls）' : esc(ux.join(' · '))) + ' は画面に表示できません — 搬入票ではない可能性があります' +
        '（添付名で確認 · 搬入票でなければ 「搬入票ではない」 を押してください）</p>';
    }
    if (q.more_files) h += '<p class="c01-note2" id="q-morefiles">ほか ' + (+q.more_files) + ' 枚（全部で ' + (+q.files_total || 0) + '）— 連結 · 登録すると 全部を読みます</p>';
    if (q.zip_entries_n) h += '<details class="c01-zipents" id="q-zipents"><summary>ZIP の中身 ' + (+q.zip_entries_n) + ' 件（まだ読んでいません · 見るだけ）</summary><ul>' +
      (q.zip_entries || []).map(function (e) { return '<li>' + esc(e.name || '') + ' <span class="t2">' + esc(e.kind || '') + '</span></li>'; }).join('') + '</ul>' +
      (q.zip_note ? '<p class="c01-note2">' + esc(q.zip_note) + '</p>' : '') + '</details>';
    return h;
  }
  /* v0.3.33 (R8Z Part B · #258 補足): 「業者登録」 — この送信元アドレスを業者 (· 営業所) として登録 → エンジンが 1 分ほどで このアドレスの保留メールを分類し直す
     (次から自動) · アドレス 1 つだけ (ドメインごとはしない) · 元に戻す。エンジン actions_register_sender が on の時だけ (RULES.registerSender) */
  function regSenderOn() { return !!(C01.RULES || {}).registerSender; }
  function regPackers() { return ((S.packers && S.packers.packers) || []); }
  function regSenderForm(q) {
    var from = (q.mail_info || {}).from;
    if (!from) return '';
    var v = S.qvals[q.queue_id] || {};
    var pk = regPackers().filter(function (p) { return p.code === v.regPacker; })[0];
    var h = '<div class="c01-regsender" id="q-regsender"><div class="k">業者登録</div>' +
      '<p class="t2">送信元 <span class="mono">' + esc(from) + '</span> をこの業者として登録します（このアドレスだけ · 次から自動で分類）</p>';
    if (!regPackers().length) return h + '<p class="c01-note2">業者の一覧がまだありません（エンジンの次の出力で出ます）</p></div>';
    h += '<label class="c01-direct">業者<input id="reg-packer" type="text" list="reg-packer-list" placeholder="業者コード · 名前で検索" value="' + esc(v.regPacker || '') + '" autocomplete="off"></label>' +
      '<datalist id="reg-packer-list">' + regPackers().map(function (p) { return '<option value="' + esc(p.code) + '">' + esc(p.name || '') + '</option>'; }).join('') + '</datalist>';
    if (v.regPacker && !pk) h += '<p class="c01-err">この業者はマスターにありません（一覧から選んでください）</p>';
    if (pk) {
      h += '<label class="c01-direct">営業所<select id="reg-plant"><option value="">（指定しない）</option>' +
        (pk.plants || []).map(function (x) { return '<option value="' + esc(x) + '"' + (v.regPlant === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
    }
    return h + '<button class="c01-btn-sub" id="reg-btn"' + (pk ? '' : ' disabled') + '>業者登録</button>' +
      '<p class="c01-note2">1 分ほどで このアドレスの保留メールを分類し直します（ZIP もこの時に開きます）。「IVに連結」 と一緒に使えます。元に戻せます。</p></div>';
  }
  function bindRegSender(q) {
    var inp = $('reg-packer');
    if (!inp) return;
    var v = function () { return S.qvals[q.queue_id] || (S.qvals[q.queue_id] = {}); };
    var setPk = function (t) { var x = v(); t = String(t || '').trim(); if (x.regPacker === t) return; x.regPacker = t; x.regPlant = null; setTimeout(render, 0); };
    inp.onchange = function () { setPk(inp.value); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') setPk(inp.value); };
    var sel = $('reg-plant');
    if (sel) sel.onchange = function () { v().regPlant = sel.value || null; };
    var b = $('reg-btn');
    if (b) b.onclick = function () { regSenderAction(q); };
  }
  function regSenderAction(q) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var v = S.qvals[q.queue_id] || {};
    var pk = regPackers().filter(function (p) { return p.code === v.regPacker; })[0];
    var from = (q.mail_info || {}).from;
    if (!pk || !from) { S.qmsg[q.queue_id] = '業者を一覧から選んでください'; render(); return; }
    if (!window.confirm(from + ' を ' + pk.code + (v.regPlant ? ' · ' + v.regPlant : '') + ' として登録します。よろしいですか？')) return;
    var a = mkAction('register_sender', { iv: null, ct: null, field: null, source: null, queue_id: q.queue_id,
      value: { address: from, packer: pk.code, plant: v.regPlant || null } });
    writeAction(a).then(function () { toast('業者を登録しました（1 分ほどで分類し直します）', 'success'); S.qsel = nextQueueId(q); render(); });
  }
  /* ── v0.3.40 (R9M Part A · 決定 #271 · #272 c): 「発信者未登録」 — 登録されていない送信元のメール (業者の書類 · 写真 · ZIP がある) をアドレスごとに 1 枚。
     確認・入力 の枚数とは別に数える (見出し 「確認・入力 n · 発信者未登録 m」)。並び = 推定 強 → 弱 → 推定なし (推定なしは最初は閉じる 「他 n件（推定なし）」)。
     「業者登録」 = 今までと同じ register_sender (1 分で分類し直し) · 「登録しない」 = sender_decline (理由はひとことでOK · 空でも押せる · 次から推定しない ·
     同じドメイン 2 件 = ドメインごと推定しない) · 元に戻す = undo。エンジン out_sender_cards が on の時だけ (RULES.senderCards · _data/senders.json) */
  var SND = '発信者未登録';
  var SND_REASONS = ['運送会社・ドレージ', '通関・船会社', '当社と関係ない', '一回だけ・個人', 'その他'];
  var SND_SRC = { bkg: 'メールの BKG / IV の業者', sig: '署名の会社名', dom: '同じドメインの登録' };
  var SND_ST = { strong: ['推定（強）', '#1F7A3A'], weak: ['推定（弱）', '#A15C00'], none: ['推定なし', '#777'] };
  function sndOn() { return !!(C01.RULES || {}).senderCards; }
  /* この画面で 登録 · 登録しない にしたアドレス (元に戻したものは除く) — エンジンの次の出力までカードを隠す */
  function sndLocal() {
    var undone = {}, out = {};
    allActions().forEach(function (a) { if (a.action === 'undo' && a.value && a.value.action_id) undone[a.value.action_id] = 1; });
    allActions().forEach(function (a) {
      if ((a.action === 'register_sender' || a.action === 'sender_decline') && a.value && a.value.address && !undone[a.action_id]) {
        out[String(a.value.address).trim().toLowerCase()] = a;
      }
    });
    return { done: out, undone: undone };
  }
  function sndCards() {
    if (!sndOn() || !S.snd || !S.snd.cards) return [];
    var loc = sndLocal().done, rank = { strong: 0, weak: 1, none: 2 };
    return S.snd.cards.filter(function (c) { return !loc[String(c.address || '').toLowerCase()]; }).slice().sort(function (a, b) {
      var ra = rank[(a.guess || {}).strength] === undefined ? 2 : rank[(a.guess || {}).strength], rb = rank[(b.guess || {}).strength] === undefined ? 2 : rank[(b.guess || {}).strength];
      if (ra !== rb) return ra - rb;
      if ((b.mails || 0) !== (a.mails || 0)) return (b.mails || 0) - (a.mails || 0);
      return String(b.last_at || '').localeCompare(String(a.last_at || ''));
    });
  }
  /* 登録しない · 登録した (元に戻せる) = エンジンの declined + この画面の操作 (エンジン反映前) */
  function sndDoneList() {
    var L = sndLocal(), seen = {}, out = [];
    ((S.snd && S.snd.declined) || []).forEach(function (d) {
      if (L.undone[d.action_id]) return;
      seen[d.action_id] = 1;
      out.push({ act: 'sender_decline', address: d.address, domain: d.domain, action_id: d.action_id, by: d.by, at: d.at, reason: d.reason_text });
    });
    Object.keys(L.done).forEach(function (k) {
      var a = L.done[k];
      if (seen[a.action_id]) return;
      out.push({ act: a.action, address: a.value.address, domain: String(a.value.address).split('@')[1] || '', action_id: a.action_id, by: a.by, at: a.at,
        reason: a.value.reason_text || null, packer: a.value.packer || null, relay: !!a.value.relay, mine: true });
    });
    return out.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
  }
  /* v0.3.61 (R12A Part 1 · 決定 #339): 件名で対象外 — その送信元のメールが全部 「件名の語」 に合い · 写真 0 · 搬入票 0 · CT 0 = カードを出さない (エンジン excluded reason subject_words)。
     件名の語 = エンジンの skip_words + この画面の追加 / 削除 (エンジン反映前) · 追加 · 削除 = 管理者だけ (sender_skip_word) · 人が足した / 消した語は 元に戻す (undo) */
  function sndSkipOn() { return !!(S.snd && S.snd.skip_words); }
  function sndSkipWords() {
    if (!sndSkipOn()) return [];
    var undone = sndLocal().undone, nz = function (w) { return String(w || '').replace(/\s+/g, '').toUpperCase(); };
    var out = {};
    (S.snd.skip_words || []).forEach(function (w) { out[nz(w.word)] = { word: w.word, src: w.src, by: w.by, at: w.at, action_id: w.action_id }; });
    allActions().forEach(function (a) {
      if (a.action !== 'sender_skip_word' || !a.value || undone[a.action_id]) return;
      var k = nz(a.value.word);
      if (a.value.op === 'remove') { delete out[k]; } else if (!out[k]) { out[k] = { word: a.value.word, src: 'human', by: a.by, at: a.at, action_id: a.action_id, mine: true }; }
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function sndSkipRemoved() {
    var undone = sndLocal().undone;
    return allActions().filter(function (a) { return a.action === 'sender_skip_word' && a.value && a.value.op === 'remove' && !undone[a.action_id]; });
  }
  function sndSkipExcl() { return ((S.snd && S.snd.excluded) || []).filter(function (x) { return x.reason === 'subject_words'; }); }
  function sndSkipHtml() {
    if (!sndSkipOn()) return '';
    var ex = sndSkipExcl(), ws = sndSkipWords(), rm = sndSkipRemoved(), adm = isAdmin();
    var h = '<button class="c01-btn-ghost2 c01-sndnone" id="snd-skip" aria-expanded="' + (S.sndSkipOpen ? 'true' : 'false') + '">' + (S.sndSkipOpen ? '▾ ' : '▸ ') +
      '件名で対象外 ' + ex.length + '件 · 件名の語 ' + ws.length + '</button>';
    if (!S.sndSkipOpen) return h;
    h += '<div class="c01-snddone" id="snd-skipbox"><p class="t2">メールが全部 下の語の件名で、写真 · 搬入票 · コンテナ番号がない送信元はカードを出しません（メールは保存 · 判定はそのまま）。1 通でも違えば今までどおりカードが出ます。</p>' +
      ex.map(function (x) {
        return '<div class="c01-snddrow"><span class="k">対象外</span> <span class="mono">' + esc(x.domain || '') + '</span> <span class="t2">メール ' + (x.mails || 0) + '通' +
          (x.last_at ? ' · 受信 ' + esc(md(String(x.last_at).slice(0, 10))) : '') + '</span></div>';
      }).join('') +
      '<div class="c01-snddrow"><span class="k">件名の語</span></div>' +
      ws.map(function (w) {
        return '<div class="c01-snddrow c01-skipword"><span class="mono">' + esc(w.word) + '</span> <span class="t2">' + (w.src === 'human' ? esc(staffName(w.by) + ' ' + md(String(w.at || '').slice(0, 10))) : '最初の語') + '</span>' +
          (adm ? ' <button class="c01-btn-ghost2" data-sndskipdel="' + esc(w.word) + '">削除</button>' : '') +
          (S.me && w.src === 'human' && w.action_id ? ' <button class="c01-btn-ghost2" data-sndundo="' + esc(w.action_id) + '">元に戻す</button>' : '') + '</div>';
      }).join('') +
      rm.map(function (a) {
        return '<div class="c01-snddrow"><span class="t2">削除した語</span> <span class="mono">' + esc(a.value.word) + '</span> <span class="t2">' + esc(staffName(a.by) + ' ' + md(String(a.at || '').slice(0, 10))) + '</span>' +
          (S.me ? ' <button class="c01-btn-ghost2" data-sndundo="' + esc(a.action_id) + '">元に戻す</button>' : '') + '</div>';
      }).join('') +
      (adm ? '<div class="c01-snddrow"><input id="snd-skip-word" class="c01-input" maxlength="40" placeholder="件名の語（3文字以上）"> <button class="c01-btn-ghost2" id="snd-skip-add">追加</button></div>'
        : '<p class="t2">語の追加 · 削除は管理者だけです</p>') + '</div>';
    return h;
  }
  function sndBadgeN() { return sndCards().length; }
  /* 見出し · 칩 = カードがある時 (または 元に戻せる記録 · この一覧を見ている時) だけ — 0 件の日は出さない */
  function sndShow() { return sndOn() && !!S.snd && (sndBadgeN() > 0 || sndDoneList().length > 0 || S.qkind === SND); }
  function sndItemHtml(c) {
    var g = c.guess || {}, st = SND_ST[g.strength] || SND_ST.none;
    return '<button class="c01-item c01-snditem' + (S.sndSel === c.queue_id ? ' on' : '') + '" data-snd="' + esc(c.queue_id) + '">' +
      '<span class="r1"><span class="k" style="color:' + st[1] + '">' + esc(st[0]) + (g.packer ? ' ' + esc(g.packer) : '') + '</span><span class="c01-flex"></span>' +
      (c.auto ? '<span class="c01-sndauto" title="エンジンが強い推定で仮に登録しました（人の確認待ち）">自動推薦（仮登録）</span>' : '') +
      '<span class="cy">メール ' + (c.mails || 0) + '通</span></span>' +
      '<span class="mono t">' + esc(c.domain || '') + '</span>' +
      '<span class="s">' + esc((c.name ? c.name + ' · ' : '') + ((c.ivs || []).length ? (c.ivs || []).slice(0, 2).join(' / ') + ((c.ivs || []).length > 2 ? ' 他' : '') + ' · ' : '') +
        (c.last_at ? '受信 ' + md(String(c.last_at).slice(0, 10)) : '')) + '</span></button>';
  }
  function sndListHtml() {
    var cs = sndCards();
    var none = cs.filter(function (c) { return ((c.guess || {}).strength || 'none') === 'none'; });
    var top = cs.filter(function (c) { return ((c.guess || {}).strength || 'none') !== 'none'; });
    var h = '<p class="t2 c01-sndhead">登録されていない送信元です（確認・入力 の枚数とは別）。業者なら 「業者登録」、違えば 「登録しない」。</p>' + top.map(sndItemHtml).join('');
    if (none.length) {
      h += '<button class="c01-btn-ghost2 c01-sndnone" id="snd-none" aria-expanded="' + (S.sndNoneOpen ? 'true' : 'false') + '">' +
        (S.sndNoneOpen ? '▾ ' : '▸ ') + '他 ' + none.length + '件（推定なし）</button>' + (S.sndNoneOpen ? none.map(sndItemHtml).join('') : '');
    }
    if (!cs.length) h += '<p class="c01-empty">発信者未登録はありません</p>';
    var dl = sndDoneList();
    if (dl.length) {
      h += '<button class="c01-btn-ghost2 c01-sndnone" id="snd-done" aria-expanded="' + (S.sndDoneOpen ? 'true' : 'false') + '">' + (S.sndDoneOpen ? '▾ ' : '▸ ') +
        '登録した · 登録しない ' + dl.length + '件</button>' + (S.sndDoneOpen ? '<div class="c01-snddone">' + dl.map(function (d) {
          return '<div class="c01-snddrow"><span class="k">' + (d.act === 'register_sender' ? (d.relay ? '代わりに送る所 ' : '登録 ') + esc(d.packer || '') : '登録しない') + '</span> <span class="mono">' + esc(d.domain || '') + '</span>' +
            (d.reason ? ' <span class="t2">' + esc(d.reason) + '</span>' : '') + ' <span class="t2">' + esc(staffName(d.by) + ' ' + md(String(d.at || '').slice(0, 10))) + '</span>' +
            (S.me ? ' <button class="c01-btn-ghost2" data-sndundo="' + esc(d.action_id) + '">元に戻す</button>' : '') + '</div>';
        }).join('') + '</div>' : '');
    }
    h += sndSkipHtml();
    return h;
  }
  function sndOf(id) { return ((S.snd && S.snd.cards) || []).filter(function (c) { return c.queue_id === id; })[0] || null; }
  function sndPanelHtml() {
    var cs = sndCards();
    var c = sndOf(S.sndSel);
    if (!c || cs.indexOf(c) < 0) { c = cs[0] || null; S.sndSel = c ? c.queue_id : null; }
    if (!c) return '<p class="c01-empty">発信者未登録はありません</p>';
    var g = c.guess || {}, st = SND_ST[g.strength] || SND_ST.none;
    var v = S.qvals['snd:' + c.queue_id] || {};
    var pkCode = v.regPacker !== undefined ? v.regPacker : (g.packer || '');
    var pk = regPackers().filter(function (p) { return p.code === pkCode; })[0];
    var src = (g.sources || []).map(function (s) { return SND_SRC[s] || s; });
    var h = '<div class="c01-sndpanel" id="snd-panel"><div class="c01-orig-h"><span class="t2">' + esc(SND) + '</span><span class="mono">' + esc(c.domain || '') + '</span></div>' +
      '<table class="c01-sndtbl"><tbody>' +
      '<tr><th>送信元</th><td><span class="mono">' + esc(c.address || '') + '</span>' + (c.name ? ' （' + esc(c.name) + '）' : '') + '</td></tr>' +
      '<tr><th>メール</th><td>' + (c.mails || 0) + '通' + (c.hold_mails ? ' · 保留 ' + c.hold_mails + '通' : '') + (c.zip_pending ? ' · 開いていない ZIP ' + c.zip_pending + '件' : '') +
        (c.last_at ? ' · 最後の受信 ' + esc(md(String(c.last_at).slice(0, 10)) + ' ' + String(c.last_at).slice(11, 16)) : '') + '</td></tr>' +
      '<tr><th>IV</th><td class="mono">' + esc((c.ivs || []).join(' / ') || '—') + '</td></tr>' +
      '<tr><th>推定の業者</th><td><span style="color:' + st[1] + ';font-weight:700">' + esc(st[0]) + '</span>' + (g.packer ? ' <span class="mono">' + esc(g.packer) + '</span>' : '') +
        (src.length ? ' — 根拠: ' + esc(src.join(' · ')) : '') + (g.other_packers_n ? ' · 他の業者の根拠 ' + g.other_packers_n + '件' : '') +
        (g.note === 'domain_declined' ? '<br><span class="t2">同じドメインを 2 件 「登録しない」 にしたので推定しません</span>' : '') +
        (g.note === 'sig_mismatch' ? '<br><span class="t2">署名の会社名が推定の業者と違うので 「強」 にしません</span>' : '') + '</td></tr>' +
      '</tbody></table>';
    if (c.auto) h += '<p class="c01-sndautonote" id="snd-autonote"><b>自動推薦（仮登録）</b> — エンジンが強い推定で <span class="mono">' + esc(c.auto.packer || '') +
      '</span> として仮に登録しました。この送信元の書類 · 写真の行は 自動OK にしません（確認・入力 「自動推薦発信者（人確認）」）。下を見て 業者本人 なら 「① 業者本人」、違えば 「③ 登録しない」。</p>';
    h += sndEvidenceHtml(c) + sndMailsHtml(c);
    if (!S.me) return h + '<p class="c01-note2">担当者を選んでください（右上）</p></div>';
    h += '<div class="c01-sndask" id="snd-ask"><b>このアドレスは？</b> ① 業者本人 ② 業者の代わりに 搬入票 · 写真を送る所（港運 · 倉庫 · 下請） ③ 船会社 · 運送 · その他（登録しない）</div>';
    h += '<div class="c01-regsender" id="snd-reg"><div class="k">業者登録</div>';
    if (!regSenderOn() || !regPackers().length) {
      h += '<p class="c01-note2">' + (regSenderOn() ? '業者の一覧がまだありません（エンジンの次の出力で出ます）' : '業者登録はまだ使えません') + '</p>';
    } else {
      h += '<label class="c01-direct">業者<input id="snd-packer" type="text" list="snd-packer-list" placeholder="業者コード · 名前で検索" value="' + esc(pkCode) + '" autocomplete="off"></label>' +
        '<datalist id="snd-packer-list">' + regPackers().map(function (p) { return '<option value="' + esc(p.code) + '">' + esc(p.name || '') + '</option>'; }).join('') + '</datalist>';
      if (pkCode && !pk) h += '<p class="c01-err">この業者はマスターにありません（一覧から選んでください）</p>';
      if (pk) {
        h += '<label class="c01-direct">営業所<select id="snd-plant"><option value="">（指定しない）</option>' +
          (pk.plants || []).map(function (x) { return '<option value="' + esc(x) + '"' + (v.regPlant === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
      }
      h += '<button class="c01-btn-sub" id="snd-regbtn"' + (pk ? '' : ' disabled') + '>① 業者本人</button>' +
        (sndRelayOn() ? ' <button class="c01-btn-sub" id="snd-relaybtn"' + (pk ? '' : ' disabled') + ' title="この業者の代わりに搬入票 · 写真を送る所（港運 · 倉庫 · 下請）— 分類は業者本人と同じ · 催促の宛先にはしません">② 代わりに送る所</button>' : '') +
        '<p class="c01-note2">このアドレスだけ登録します（1 分ほどでこのアドレスの保留メールを分類し直し · ZIP も開きます · 元に戻せます）。推定は参考です — 上のメール · 署名 · 添付を見て確認してください。</p>';
    }
    h += '</div><div class="c01-form-a"><div class="row"><button id="snd-skip" class="c01-btn-ghost2">スキップ（あとで）</button>' +
      '<button id="snd-decline" class="c01-btn-ghost2 danger" title="業者ではない送信元です（次からこのアドレスを推定しません · 元に戻せます）">③ 登録しない</button></div></div></div>';
    return h;
  }
  /* v0.3.41 (R9O Part 00 · #277): 判断の根拠 — 何が合っていて (○) 何が合っていないか (×) · 分からない (?) + そのアドレスのメール一覧 (本文の頭 · 署名 · 添付の表示) */
  function sndRelayOn() { return !!(C01.RULES || {}).senderRelay; }
  var SND_MARK = { '○': 'var(--ok)', '×': 'var(--danger)', '?': 'var(--text3)' };
  function sndEvidenceHtml(c) {
    var ev = c.evidence || [];
    if (!ev.length) return '';
    return '<div class="c01-sndev" id="snd-ev"><div class="k">根拠</div>' + ev.map(function (e) {
      return '<div class="c01-sndevrow"><span class="m" style="color:' + (SND_MARK[e.mark] || '#777') + '">' + esc(e.mark) + '</span> ' + esc(e.text) + '</div>';
    }).join('') + '</div>';
  }
  function sndMailIdx(c) { var k = (S.sndMail || {})[c.queue_id]; return k === undefined ? 0 : k; }
  function sndMailsHtml(c) {
    var ms = c.mail_list || [];
    if (!ms.length) return '';
    var k = Math.min(sndMailIdx(c), ms.length - 1), m = ms[k] || {};
    var h = '<div class="c01-sndmails" id="snd-mails"><div class="k">メール（' + ms.length + (c.mails > ms.length ? ' / ' + c.mails : '') + '通 · 新しい順）</div>' + ms.map(function (x, i) {
      return '<button class="c01-sndmail' + (i === k ? ' on' : '') + '" data-sndm="' + i + '"><span class="t">' + esc(md(String(x.received_at || '').slice(0, 10)) + ' ' + String(x.received_at || '').slice(11, 16)) + '</span>' +
        '<span class="s">' + esc(String(x.subject || '（件名なし）').slice(0, 60)) + '</span>' +
        '<span class="a">' + (x.attach_n || (x.attach || []).length ? '添付 ' + (x.attach_n || (x.attach || []).length) : '添付なし') + (x.photos ? ' · 写真 ' + x.photos : '') +
        (x.hannyu ? ' · <b>搬入票</b>' : '') + ((x.ivs || []).length ? ' · ' + esc(x.ivs.slice(0, 2).join(' / ')) : '') + '</span></button>';
    }).join('');
    h += '<div class="c01-sndmailb" id="snd-mailbody"><div class="r"><span class="t2">件名</span> ' + esc(m.subject || '') + '</div>' +
      ((m.bkgs || []).length || (m.ivs || []).length ? '<div class="r"><span class="t2">BKG / IV</span> <span class="mono">' + esc((m.bkgs || []).concat(m.ivs || []).join(' / ')) + '</span></div>' : '') +
      ((m.attach || []).length ? '<div class="r"><span class="t2">添付</span> ' + esc(m.attach.join(' · ')) + '</div>' : '') +
      '<div class="r"><span class="t2">本文（引用は除く · 頭の部分）</span><pre class="c01-sndpre">' + esc((m.body_head || []).join('\n') || '（本文なし）') + '</pre></div>' +
      '<div class="r"><span class="t2">署名</span><pre class="c01-sndpre">' + esc((m.sig_lines || []).join('\n') || '（署名に会社名がありません）') + '</pre></div>';
    var fs = m.files || [];
    if (fs.length) {
      var fk = Math.min((S.sndFile || {})[c.queue_id + ':' + k] || 0, fs.length - 1), f = fs[fk] || {};
      h += '<div class="c01-qfiles">' + fs.map(function (x, i) {
        return '<button class="c01-chip' + (i === fk ? ' on' : '') + '" data-sndf="' + i + '" title="' + esc(x.name || '') + '">' + (i + 1) + '. ' + esc(String(x.name || '').slice(0, 24)) + '</button>';
      }).join('') + ' <button class="c01-btn-sub" data-sndopen="' + esc(f.path || '') + '" title="SharePoint で開く（別タブ）">別タブで開く</button></div>';
      if (/\.(png|jpe?g|gif|svg|webp|bmp)$/i.test(f.path || '')) h += '<div class="c01-sndprev">' + imgTag(f.path, 'c01-sndimg', f.name) + '</div>';
      else if (/\.pdf$/i.test(f.path || '')) h += '<div class="c01-sndprev">' + pdfTag(f.path, 1, false, {}, 'snd:' + f.path, 520) + '</div>';
      else h += '<p class="c01-note2">このファイルは画面に表示できません（' + esc(f.name || '') + '）— 「別タブで開く」で開けます</p>';
    } else {
      h += '<p class="c01-note2">表示できる添付はありません' + ((m.attach || []).length ? '（添付はまだ出力されていません · ZIP は登録後に開きます）' : '') + '</p>';
    }
    return h + '</div></div>';
  }
  function sndDeclineDialog(c, done) {
    var old = $('c01-nhdlg');
    if (old) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.id = 'c01-nhdlg';
    box.className = 'c01-nhdlg';
    box.innerHTML = '<div class="c01-nhbox" role="dialog" aria-label="登録しない">' +
      '<div class="t">この送信元を「登録しない」にしますか？</div>' +
      '<div class="s">' + esc(c.domain || '') + ' · メールは消しません · 次からこのアドレスを推定しません（同じドメイン 2 件でドメインごと）· 元に戻せます</div>' +
      '<div class="r">理由 <span class="ok">ひとことでOK（簡単で大丈夫です）</span></div>' +
      '<div class="b">' + SND_REASONS.map(function (x, i) { return '<button type="button" class="c01-nhr" data-sndr="' + i + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<textarea id="c01-nhtext" maxlength="' + NH_TEXT_MAX + '" rows="2" placeholder="自由に（どの言語でも · 書かなくても押せます）"></textarea>' +
      '<div class="f"><button type="button" id="c01-nhok" class="c01-btn-ghost2 danger">登録しない</button> <button type="button" id="c01-nhno" class="c01-btn-ghost2">やめる</button></div>' +
      '<div class="c01-foot">✦ Powered by LEENAI Automation System</div></div>';
    document.body.appendChild(box);
    var pick = null;
    box.querySelectorAll('[data-sndr]').forEach(function (el) {
      el.onclick = function () {
        var i = +el.getAttribute('data-sndr');
        pick = pick === i ? null : i;
        box.querySelectorAll('[data-sndr]').forEach(function (y) { y.classList.toggle('on', +y.getAttribute('data-sndr') === pick); });
      };
    });
    var close = function () { if (box.parentNode) box.parentNode.removeChild(box); };
    $('c01-nhno').onclick = close;
    $('c01-nhok').onclick = function () {
      var t = String($('c01-nhtext').value || '').trim();
      var r = [pick === null ? '' : SND_REASONS[pick], t].filter(function (x) { return x; }).join(' · ').slice(0, NH_TEXT_MAX);
      close();
      done(r || null);
    };
  }
  function sndNext(c) {
    var cs = sndCards(), i = cs.indexOf(c);
    var n = cs.filter(function (x) { return x !== c; })[Math.max(0, i)] || null;
    return n ? n.queue_id : null;
  }
  function bindSenders(root) {
    root.querySelectorAll('[data-snd]').forEach(function (el) { el.onclick = function () { S.sndSel = el.getAttribute('data-snd'); render(); }; });
    if ($('snd-none')) $('snd-none').onclick = function () { S.sndNoneOpen = !S.sndNoneOpen; render(); };
    if ($('snd-done')) $('snd-done').onclick = function () { S.sndDoneOpen = !S.sndDoneOpen; render(); };
    if ($('snd-skip')) $('snd-skip').onclick = function () { S.sndSkipOpen = !S.sndSkipOpen; render(); };     /* v0.3.61 R12A Part 1 */
    root.querySelectorAll('[data-sndskipdel]').forEach(function (el) {
      el.onclick = function () {
        if (!isAdmin()) return;
        var w = el.getAttribute('data-sndskipdel');
        writeAction(mkAction('sender_skip_word', { iv: null, ct: null, field: null, source: null, queue_id: null, value: { op: 'remove', word: w } }))
          .then(function () { toast('件名の語を削除しました（次の出力で カードがまた出ることがあります）', 'success'); render(); });
      };
    });
    if ($('snd-skip-add')) $('snd-skip-add').onclick = function () {
      if (!isAdmin()) return;
      var w = String(($('snd-skip-word') || {}).value || '').trim();
      if (w.replace(/\s+/g, '').length < 3 || w.length > 40) { toast('3文字以上 · 40文字以下で入れてください', 'error'); return; }
      var nz = function (x) { return String(x || '').replace(/\s+/g, '').toUpperCase(); };
      if (sndSkipWords().some(function (x) { return nz(x.word) === nz(w); })) { toast('もうあります', 'error'); return; }
      writeAction(mkAction('sender_skip_word', { iv: null, ct: null, field: null, source: null, queue_id: null, value: { op: 'add', word: w } }))
        .then(function () { toast('件名の語を追加しました（次の出力で 対象外 になります）', 'success'); render(); });
    };
    root.querySelectorAll('[data-sndundo]').forEach(function (el) {
      el.onclick = function () {
        if (!S.me) return;
        var aid = el.getAttribute('data-sndundo');
        writeAction(mkAction('undo', { iv: null, ct: null, field: null, value: { action_id: aid }, source: null, queue_id: null }))
          .then(function () { toast('元に戻しました（次の出力で カードがまた出ます）', 'success'); render(); });
      };
    });
    var c = sndOf(S.sndSel);
    if (!c) return;
    root.querySelectorAll('[data-sndm]').forEach(function (el) {
      el.onclick = function () { S.sndMail = S.sndMail || {}; S.sndMail[c.queue_id] = +el.getAttribute('data-sndm'); render(); };
    });
    root.querySelectorAll('[data-sndf]').forEach(function (el) {
      el.onclick = function () { S.sndFile = S.sndFile || {}; S.sndFile[c.queue_id + ':' + sndMailIdx(c)] = +el.getAttribute('data-sndf'); render(); };
    });
    root.querySelectorAll('[data-sndopen]').forEach(function (el) { el.onclick = function () { if (el.getAttribute('data-sndopen')) openTab(el.getAttribute('data-sndopen')); }; });
    var key = 'snd:' + c.queue_id;
    var v = function () { return S.qvals[key] || (S.qvals[key] = {}); };
    var inp = $('snd-packer');
    if (inp) {
      var setPk = function (t) { var x = v(); t = String(t || '').trim(); if (x.regPacker === t) return; x.regPacker = t; x.regPlant = null; setTimeout(render, 0); };
      inp.onchange = function () { setPk(inp.value); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') setPk(inp.value); };
    }
    if ($('snd-plant')) $('snd-plant').onchange = function () { v().regPlant = $('snd-plant').value || null; };
    if ($('snd-skip')) $('snd-skip').onclick = function () { S.sndSel = sndNext(c); render(); };
    var regAs = function (relay) {
      var g = c.guess || {}, x = S.qvals[key] || {};
      var code = x.regPacker !== undefined ? x.regPacker : (g.packer || '');
      var pk = regPackers().filter(function (p) { return p.code === code; })[0];
      if (!S.me || !pk) return;
      if (!window.confirm(c.address + ' を ' + pk.code + (x.regPlant ? ' · ' + x.regPlant : '') + (relay ? ' の「代わりに送る所」（港運 · 倉庫 · 下請）' : '') + ' として登録します。よろしいですか？')) return;
      var nx = sndNext(c);
      var val = { address: c.address, packer: pk.code, plant: x.regPlant || null };
      if (relay) val.relay = true;                                  /* v0.3.41 (R9O 00-3): ② 代わりに送る所 = human_sender relay (催促の宛先にしない) */
      writeAction(mkAction('register_sender', { iv: null, ct: null, field: null, source: null, queue_id: c.queue_id, value: val }))
        .then(function () { S.sndSel = nx; toast((relay ? '「代わりに送る所」として' : '業者を') + '登録しました（1 分ほどで分類し直します · 「登録した · 登録しない」 から元に戻せます）', 'success'); render(); });
    };
    if ($('snd-regbtn')) $('snd-regbtn').onclick = function () { regAs(false); };
    if ($('snd-relaybtn')) $('snd-relaybtn').onclick = function () { regAs(true); };
    if ($('snd-decline')) $('snd-decline').onclick = function () {
      if (!S.me) return;
      sndDeclineDialog(c, function (why) {
        var nx = sndNext(c);
        writeAction(mkAction('sender_decline', { iv: null, ct: null, field: null, source: null, queue_id: c.queue_id, value: { address: c.address, reason_text: why } }))
          .then(function () { S.sndSel = nx; toast('「登録しない」にしました（「登録した · 登録しない」 から元に戻せます）', 'success'); render(); });
      });
    };
  }
  function linkIvForm(q) {
    bkgHintDefault(q);                                              /* v0.3.115 (R12Y178U1): 候補が 1 つ = 「IVに連結」 の初期値 */
    var v = S.qvals[q.queue_id] || {};
    var recs = linkIvRecs(q), cands = (q.candidates || []).filter(function (x) { return recs.indexOf(x) < 0; });
    var live = ((S.jik && S.jik.ivs) || []).filter(function (iv) { return ivLive(iv); });
    var iv = linkIvOf(q);
    var h = '<div class="c01-linkiv"><div class="k">IVに連結</div>' +
      '<label class="c01-direct">BKG または IV<input id="link-iv" type="text" list="link-iv-list" placeholder="例: BKG 番号 / IV 番号" value="' + esc(v.iv || '') + '" autocomplete="off"></label>' +
      '<datalist id="link-iv-list">' + live.map(function (x) { return '<option value="' + esc(x.iv_no) + '">' + esc((x.bkg_no || '') + ' · ' + (x.packer || '')) + '</option>'; }).join('') + '</datalist>' +
      (recs.length || cands.length ? '<div class="c01-linkrec">' + recs.map(function (x) { return '<button class="c01-chip on" data-linkiv="' + esc(x) + '" title="前に同じファイル名 · 業者で連結した IV">★ ' + esc(x) + '</button>'; }).join('') +
        cands.map(function (x) { return '<button class="c01-chip" data-linkiv="' + esc(x) + '" title="エンジンの候補">' + esc(x) + '</button>'; }).join('') + '</div>' : '');
    if (v.iv && !iv) h += '<p class="c01-err">この BKG / IV は進行中のブッキングにありません（選べません）' + (q.kind === '未分類FAX' && q.link_target ? ' · 終わったブッキングは 候補の IV だけ選べます' : '') + '</p>';
    if (iv) {
      var used = slotRows(iv), seq = slotSeq(iv), ab = linkAbOn();
      var sl = slotOrder(iv);                                       /* v0.3.108 (R12Y141 Part 1-2): 実況表 · スロット変更 と同じ並び (共通) */
      var sel = sl.filter(function (s) { return s.slot_guid === v.slot; })[0];
      if (ab) h += linkAskHtml(v);                                  /* v0.3.67 (R12Y5 · #356 穴 3): 枠の前に 「この書類は どれ？」 */
      if (ab && v.ab === 'a') h += linkRowsHtml(q, iv, v, sl);
      if (!ab || v.ab === 'b') {
        h += '<div class="c01-linkslots"><div class="t2">' + esc(iv.iv_no + ' · BKG ' + (iv.bkg_no || '') + ' · 枠 ' + sl.length) + ' — 枠を選んでください（必須）</div>' +
          sl.map(function (s, i) {
            var r = used[s.slot_guid];
            var on = v.slot === s.slot_guid;
            var mt = q.kind === '未分類FAX' ? slotMatch(q, iv, s, r) : [];
            var cd = ab && sel && s !== sel ? C01.linkAb.condDiff(sel, s) : [];
            return '<label class="c01-slotopt' + (r ? ' used' : ' free') + (on ? ' on' : '') + (mt.length ? ' match' : '') + '"><input type="radio" name="link-slot" value="' + esc(s.slot_guid) + '"' + (on ? ' checked' : '') + '>' +
              '<span>' + (i + 1) + '</span><span>' + esc(s.packer || '') + ' ' + esc(s.plant || '') + '</span><span class="t2">' + esc((s.item || '') + ' · ' + md(s.work_date || '')) + '</span>' +
              '<span class="' + (r ? 'c01-over' : 'c01-free') + '">' + (r ? (ab ? esc(linkRowState(iv, r)) : '使用中 ' + esc(r.ct || '（CT 不明）')) : '空き') + '</span>' +
              (cd.length ? '<span class="c01-conddiff" title="選んだ枠と条件が違います">違い: ' + esc(cd.join(' · ')) + '</span>' : '') +
              (mt.length ? '<span class="c01-match" title="この枠の今の行の CT が FAX の CT と同じ">★ FAX の CT と同じ</span>' : '') + '</label>';
          }).join('') + '</div>';
        if (sel && q.packer_guess && sel.packer && q.packer_guess.split('・').indexOf(sel.packer) < 0) h += '<p class="c01-warn2">書類の業者（' + esc(q.packer_guess) + '）と枠の業者（' + esc(sel.packer) + '）が違います</p>';
        var all = sel && linkScopeOn() && v.scope === 'packer_all';
        if (sel && used[sel.slot_guid] && !all && !ab) h += '<p class="c01-warn2">この枠にはもう行があります（' + esc(used[sel.slot_guid].ct || 'CT 不明') + '）</p>';
        if (sel && linkScopeOn()) h += linkScopeHtml(sl, used, sel, v);   /* v0.3.62 (R12B · 決定 #347) */
        if (ab && sel && !all) h += linkMoveHtml(q, iv, v, sl, sel);
      }
      if (faxCmpOn(q)) h += faxCmpHtml(q, iv);
    }
    return h + '<p class="c01-note2">連結すると この書類は選んだ IV · 枠のものとして次の判定（10 分ほど）で読みます。元に戻せます。</p></div>';
  }
  /* ── v0.3.67 (R12Y5 · 決定 #356 穴 3 · エンジン act_link_iv_ab → meta.link_iv_ab): 「この書類は どれ？」
     (a) 既にある行の追加書類 = 行を選ぶ (書類で読んだ CT · シール · 重量が近い順 · ★ おすすめ) → その行の 参考の書類 (値 · 枠 · 判定は変わらない · 新しい行 0)
     (b) 新しいコンテナ = 枠を選ぶ · 使用中の枠なら 今の行を移す空き枠を選ぶ (必須 · 連結 + 移動 = 1 つの記録 · 元に戻す = 両方) ·
         入力済 (Compass入力 で固定) の行は動かせない · 空き枠が無ければ連結しない。計算 = js/linkab.js (C01.linkAb · node で試験)。
     エンジン meta に link_iv_ab が無い (設定 off · 古いエンジン) = 今までの画面のまま ── */
  function linkAbOn() { var m = (S.meta && S.meta.link_iv_ab) || []; return !!C01.linkAb && m.indexOf('attach') >= 0 && m.indexOf('move_to_slot') >= 0; }
  function linkReads(q) {
    var out = [];
    (((q && q.fax_read) || {}).pages || []).forEach(function (p) { (p.rows || []).forEach(function (r) { out.push(r); }); });
    return out;
  }
  function linkFrozen(iv) { var m = {}; (iv.rows || []).forEach(function (r) { if (r.input_frozen) m[r.container_id] = 1; }); return m; }
  function linkPlanOf(q, iv) {
    var v = S.qvals[q.queue_id] || {};
    return C01.linkAb.plan({ ab: v.ab, rowId: v.row, slot: v.slot, move: v.move, scopeAll: linkScopeOn() && v.scope === 'packer_all',
      slots: iv.slots || [], used: slotRows(iv), rows: iv.rows || [], frozen: linkFrozen(iv) });
  }
  /* 枠の行の状態: 使用中 CT · 自動OK / 確認済 / 再確認 / 受信中 · 入力済 (エンジン input_frozen) */
  function linkRowState(iv, r) {
    var st = r.input_frozen ? FROZEN_LABEL : statusOf(r, iv, overlay()).st;
    return '使用中 ' + (r.ct || '（CT 不明）') + ' · ' + st;
  }
  function linkAskHtml(v) {
    return '<div class="c01-linkab" id="link-ab"><div class="k">この書類は どれ？</div>' +
      '<label><input type="radio" name="link-ab" value="a"' + (v.ab === 'a' ? ' checked' : '') + '> (a) 既にある行の追加書類（同じコンテナの書類）</label>' +
      '<label><input type="radio" name="link-ab" value="b"' + (v.ab === 'b' ? ' checked' : '') + '> (b) 新しいコンテナ（枠を選ぶ）</label>' +
      (v.ab ? '' : '<p class="c01-note2">先に どちらか選んでください</p>') + '</div>';
  }
  function linkSlotNo(sl, g) { for (var i = 0; i < sl.length; i++) if (sl[i].slot_guid === g) return i + 1; return null; }
  function linkRowsHtml(q, iv, v, sl) {
    var reads = linkReads(q), rk = C01.linkAb.rank(reads, iv.rows || []);
    if (!rk.length) return '<p class="c01-note2" id="link-rows">CT のある行がありません — 新しいコンテナなら (b)</p>';
    var p = linkPlanOf(q, iv);
    return '<div class="c01-linkrows" id="link-rows"><div class="t2">どの行の追加書類ですか？' + (reads.length ? '（書類で読んだ CT · シール · 重量が近い順）' : '（書類の値が読めていないので 行の順）') + '</div>' +
      rk.map(function (x) {
        var r = x.row, on = v.row === r.container_id, no = linkSlotNo(sl, r.slot_guid);
        var vals = [r.seal, r.n_w != null && r.n_w !== '' ? 'N/W ' + r.n_w : '', r.t_w != null && r.t_w !== '' ? 'T/W ' + r.t_w : ''].filter(Boolean).join(' · ');
        return '<label class="c01-slotopt' + (on ? ' on' : '') + (x.rec ? ' match' : '') + '" data-rowct="' + esc(r.container_id) + '"><input type="radio" name="link-row" value="' + esc(r.container_id) + '"' + (on ? ' checked' : '') + '>' +
          '<span>' + (no ? '枠 ' + no : '枠なし') + '</span><span class="mono">' + esc(r.ct) + '</span><span class="t2">' + esc(vals) + '</span>' +
          '<span class="c01-over">' + esc(r.input_frozen ? FROZEN_LABEL : statusOf(r, iv, overlay()).st) + '</span>' +
          (x.rec ? '<span class="c01-match" title="書類で読んだ値に近い行">★ おすすめ' + (x.why.length ? '（' + esc(x.why.join(' · ')) + '）' : '') + '</span>' :
            x.why.length ? '<span class="t2">' + esc(x.why.join(' · ')) + '</span>' : '') + '</label>';
      }).join('') + (p.block ? '<p class="c01-err" id="link-block">' + esc(p.block) + '</p>' : '') +
      '<p class="c01-note2">選んだ行の 参考の書類 として付けます（新しい行は作りません · 枠 · 値 · 判定は変わりません）。元に戻せます。</p></div>';
  }
  function linkMoveHtml(q, iv, v, sl, sel) {
    var u = slotRows(iv)[sel.slot_guid];
    if (!u) return '';
    var p = linkPlanOf(q, iv);
    if (p.block) return '<p class="c01-err" id="link-block">' + esc(p.block) + '</p>';
    var tg = p.targets || [];
    var pick = tg.filter(function (s) { return s.slot_guid === v.move; })[0];
    var cdp = pick ? C01.linkAb.condDiff(sel, pick) : [];
    return '<div class="c01-linkmove" id="link-move"><p class="c01-warn2">この枠には ' + esc(u.ct || 'CT 不明の行') + ' が入っています。' + esc(u.ct || 'この行') + ' をどの枠に移しますか？（必須）</p>' +
      tg.map(function (s) {
        var on = v.move === s.slot_guid, cd = C01.linkAb.condDiff(sel, s);
        return '<label class="c01-slotopt free' + (on ? ' on' : '') + '"><input type="radio" name="link-move" value="' + esc(s.slot_guid) + '"' + (on ? ' checked' : '') + '>' +
          '<span>' + (linkSlotNo(sl, s.slot_guid) || '') + '</span><span>' + esc(s.packer || '') + ' ' + esc(s.plant || '') + '</span><span class="t2">' + esc((s.item || '') + ' · ' + md(s.work_date || '')) + '</span>' +
          '<span class="c01-free">空き</span>' + (cd.length ? '<span class="c01-conddiff">違い: ' + esc(cd.join(' · ')) + '</span>' : '') + '</label>';
      }).join('') +
      (cdp.indexOf('作業予定日') >= 0 ? '<p class="c01-warn2">作業予定日の違う枠です — エンジンが移さないことがあります（その時は 枠変更 で）</p>' : '') +
      '<p class="c01-note2">連結と 枠の移動を 1 つの記録にします（元に戻す = 両方）。</p></div>';
  }
  /* v0.3.62 (R12B Part 2 · 決定 #347 · エンジン s2_link_iv_all → meta.link_iv_scopes): 範囲 = 「この枠だけ」 (今まで) / 「業者の空き枠すべて」
     (選んだ枠の業者 · そのブッキングの空き枠 全部 → エンジンが 1 台ずつ いつもの枠の決め方で入れる · 残った台 = 確認)。値は原本のまま (人は範囲だけ) */
  function linkScopeOn() { return !!(S.meta && (S.meta.link_iv_scopes || []).indexOf('packer_all') >= 0); }
  function linkFreeSlots(sl, used, pk) { return sl.filter(function (s) { return s.packer === pk && !used[s.slot_guid]; }); }
  function linkScopeHtml(sl, used, sel, v) {
    var fr = linkFreeSlots(sl, used, sel.packer), all = v.scope === 'packer_all';
    return '<div class="c01-linkscope" id="link-scope"><div class="t2">範囲</div>' +
      '<label><input type="radio" name="link-scope" value="one"' + (all ? '' : ' checked') + '> この枠だけ</label>' +
      '<label' + (fr.length ? '' : ' class="dis"') + '><input type="radio" name="link-scope" value="packer_all"' + (all ? ' checked' : '') + (fr.length ? '' : ' disabled') + '> 業者の空き枠すべて（' +
      esc(sel.packer || '') + ' · 空き ' + fr.length + '）</label>' +
      (all ? '<p class="c01-note2">この書類 · 写真のコンテナを ' + esc(sel.packer || '') + ' の空き枠 ' + fr.length + ' つに 1 台ずつ入れます（いつもの枠の決め方 · 余った台 · 他の業者の行と同じ CT は入れない = 確認）。値は原本のまま。元に戻せます。</p>' :
        (fr.length ? '' : '<p class="c01-note2">' + esc(sel.packer || '') + ' の空き枠がありません</p>')) + '</div>';
  }
  function bindLinkIv(q) {
    var inp = $('link-iv');
    if (!inp) return;
    var setIv = function (t) {
      var v = S.qvals[q.queue_id] || (S.qvals[q.queue_id] = {});
      if (v.iv === t) return;                                      /* Enter → blur の change で 2 回描かない */
      v.iv = t; v.slot = null; v.row = null; v.move = null;
      setTimeout(render, 0);
    };
    inp.onchange = function () { setIv(inp.value); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') setIv(inp.value); };
    if (faxCmpOn(q)) bindFaxCmp(q);                                /* v0.3.46 (R9X Part 00-2) */
    document.querySelectorAll('[data-linkiv]').forEach(function (b) { b.onclick = function () { setIv(b.getAttribute('data-linkiv')); }; });
    document.querySelectorAll('input[name="link-slot"]').forEach(function (r) {
      r.onchange = function () { var x = S.qvals[q.queue_id] || (S.qvals[q.queue_id] = {}); x.slot = r.value; x.move = null; render(); };
    });
    document.querySelectorAll('input[name="link-scope"]').forEach(function (r) {   /* v0.3.62 (R12B · #347) */
      r.onchange = function () { (S.qvals[q.queue_id] || (S.qvals[q.queue_id] = {})).scope = r.value; render(); };
    });
    /* v0.3.67 (R12Y5 · #356 穴 3): (a)/(b) · 行 · 移す枠 */
    var qv = function () { return S.qvals[q.queue_id] || (S.qvals[q.queue_id] = {}); };
    document.querySelectorAll('input[name="link-ab"]').forEach(function (r) { r.onchange = function () { var x = qv(); x.ab = r.value; x.move = null; render(); }; });
    document.querySelectorAll('input[name="link-row"]').forEach(function (r) { r.onchange = function () { qv().row = r.value; render(); }; });
    document.querySelectorAll('input[name="link-move"]').forEach(function (r) { r.onchange = function () { qv().move = r.value; render(); }; });
  }
  /* ── v0.3.46 (R9X Part 00-2 · #295 · 형님 「IV 連結 をすると 同じ画面で値まで」): FAX で読んだ値 ↔ 選んだ IV の同じ CT の行の値 ──
     同じ = ✓ (確認する) · 違う = FAX / 行 / 直接入力 を選ぶ · 「連結して確認（OK）」 = link_iv + 確認した値 (confirm_value · 同じ queue_id) · 元に戻す = 両方。
     その IV にその CT の行が無い = 「新しい行（次の判定で）」 だけ。搬入票ではない · 他社 · スキップ は今まで通り */
  var FXF = ['seal', 'n_w', 't_w', 'bales', 'work_date'];
  function faxCmpOn(q) { return !!(q && q.kind === '未分類FAX' && (C01.RULES || {}).faxLinkConfirm && q.fax_read && (q.fax_read.pages || []).length); }
  function nz(f, v) {
    if (v == null || v === '') return '';
    var t = String(v).trim().toUpperCase().replace(/\s/g, '');
    if (f === 'n_w' || f === 't_w' || f === 'bales') t = t.replace(/[,，]/g, '').replace(/KG$/, '').replace(/\.0+$/, '');
    if (f === 'work_date') t = t.replace(/[\/.]/g, '-');
    return t;
  }
  function faxRows(q) {
    var out = [], seen = {};
    (q.fax_read.pages || []).forEach(function (p) {
      (p.rows || []).forEach(function (r) {
        var ct = nz('ct', r.ct);
        if (!ct || seen[ct]) return;
        seen[ct] = 1;
        out.push({ ct: ct, page: p.page, v: r });
      });
    });
    return out;
  }
  function faxCmp(q, iv) {
    var rows = (iv.rows || []);
    var fx = S.fxc[q.queue_id] || (S.fxc[q.queue_id] = {});
    return faxRows(q).map(function (x) {
      var r = rows.filter(function (y) { return nz('ct', y.ct) === x.ct; })[0] || null;
      var cells = r ? FXF.filter(function (f) { return nz(f, x.v[f]) !== ''; }).map(function (f) {
        var k = x.ct + '|' + f, fv = x.v[f], rv = r[f], same = nz(f, fv) === nz(f, rv);
        var c = fx[k] || (fx[k] = same ? { pick: 'fax' } : { pick: null });
        return { f: f, k: k, fv: fv, rv: rv, same: same, c: c };
      }) : [];
      return { ct: x.ct, page: x.page, r: r, cells: cells };
    });
  }
  function faxCmpHtml(q, iv) {
    var cm = faxCmp(q, iv);
    if (!cm.length) return '';
    var h = '<div class="c01-fxcmp"><div class="k">FAX の値 ↔ ' + esc(iv.iv_no) + ' の行の値</div><table><thead><tr><th>CT</th><th>項目</th><th>FAX</th><th>行</th><th>確認</th></tr></thead><tbody>';
    cm.forEach(function (x) {
      if (!x.r) { h += '<tr class="nw"><td class="mono">' + esc(x.ct) + '</td><td colspan="4">この IV にこの CT の行はありません — 新しい行（次の判定で）</td></tr>'; return; }
      if (!x.cells.length) { h += '<tr><td class="mono">' + esc(x.ct) + '</td><td colspan="4" class="t2">FAX で読めた値がありません</td></tr>'; return; }
      x.cells.forEach(function (c, i) {
        h += '<tr' + (c.same ? '' : ' class="d"') + '>' + (i === 0 ? '<td class="mono" rowspan="' + x.cells.length + '">' + esc(x.ct) + (x.page ? '<div class="t2">p' + esc(String(x.page)) + '</div>' : '') + '</td>' : '') +
          '<th>' + FIELD_LABEL[c.f] + '</th><td class="mono">' + esc(String(c.fv)) + '</td><td class="mono">' + esc(c.rv == null || c.rv === '' ? '—' : String(c.rv)) + '</td><td>' +
          (c.same ? '<label class="c01-fxok"><input type="checkbox" data-fxchk="' + esc(c.k) + '"' + (c.c.pick ? ' checked' : '') + '> ✓ 同じ</label>' :
            '<label><input type="radio" name="fx-' + esc(c.k) + '" data-fxpick="' + esc(c.k) + '" value="fax"' + (c.c.pick === 'fax' ? ' checked' : '') + '> FAX</label> ' +
            (c.rv == null || c.rv === '' ? '' : '<label><input type="radio" name="fx-' + esc(c.k) + '" data-fxpick="' + esc(c.k) + '" value="row"' + (c.c.pick === 'row' ? ' checked' : '') + '> 行</label> ') +
            '<label><input type="radio" name="fx-' + esc(c.k) + '" data-fxpick="' + esc(c.k) + '" value="in"' + (c.c.pick === 'in' ? ' checked' : '') + '> 入力</label>' +
            (c.c.pick === 'in' ? ' <input class="c01-fxin" data-fxin="' + esc(c.k) + '" value="' + esc(c.c.val || '') + '" size="10">' : '')) + '</td></tr>';
      });
    });
    return h + '</tbody></table><div class="c01-fxbtns"><button id="q-linkok" class="c01-btn-ghost2 c01-keep" title="IV に連結して 確かめた値を 確認済 にします（記録 · 元に戻す = 両方）">連結して確認（OK）</button>' +
      '<span class="t2">「IVに連結」 だけ = 下の大きいボタン（値は 次の判定のあと 確認・入力 で）</span></div></div>';
  }
  function bindFaxCmp(q) {
    var fx = S.fxc[q.queue_id] || (S.fxc[q.queue_id] = {});
    document.querySelectorAll('[data-fxchk]').forEach(function (el) { el.onchange = function () { fx[el.getAttribute('data-fxchk')] = { pick: el.checked ? 'fax' : null }; }; });
    document.querySelectorAll('[data-fxpick]').forEach(function (el) {
      el.onchange = function () { var k = el.getAttribute('data-fxpick'); fx[k] = { pick: el.value, val: (fx[k] || {}).val }; render(); };
    });
    document.querySelectorAll('[data-fxin]').forEach(function (el) { el.oninput = function () { var k = el.getAttribute('data-fxin'); fx[k] = { pick: 'in', val: el.value }; }; });
    if ($('q-linkok')) $('q-linkok').onclick = function () { linkIvAction(q, true); };
  }
  /* 「連結して確認」 の値 → confirm_value (検査 · 違う値は選んだ時だけ) — 戻り = {acts, err} */
  function faxConfirmActs(q, iv) {
    var acts = [], miss = 0;
    faxCmp(q, iv).forEach(function (x) {
      x.cells.forEach(function (c) {
        if (!c.c.pick) { if (!c.same) miss++; return; }
        var raw = c.c.pick === 'fax' ? c.fv : c.c.pick === 'row' ? c.rv : c.c.val;
        var v = C01.validate.field(c.f, raw);
        if (!v.ok) { acts.err = FIELD_LABEL[c.f] + ' (' + x.ct + '): ' + v.error; return; }
        acts.push(mkAction('confirm_value', { iv: iv.iv_no, ct: x.r.ct, field: c.f, value: v.value, source: c.c.pick === 'fax' ? '搬入票' : '手入力', queue_id: q.queue_id }));
      });
    });
    acts.miss = miss;
    return acts;
  }
  var LINK_NEED = { ab: 'この書類は どれ？ — (a) か (b) を選んでください', row: '追加書類を付ける行を選んでください', move: '今の行を移す空き枠を選んでください' };
  function linkReady(q) {
    var v = S.qvals[q.queue_id] || {}, iv = linkIvOf(q);
    if (!iv || !(q.files || []).some(function (f) { return f.sha16; })) return false;
    if (!linkAbOn()) return !!v.slot;
    var p = linkPlanOf(q, iv);
    return !p.block && !p.need && !!p.slot_guid;
  }
  function linkIvAction(q, withConfirm) {
    var v = S.qvals[q.queue_id] || {};
    var iv = linkIvOf(q);
    if (!iv) { S.qmsg[q.queue_id] = 'この BKG / IV は進行中のブッキングにありません'; render(); return; }
    var ab = linkAbOn(), p = ab ? linkPlanOf(q, iv) : null;          /* v0.3.67 (R12Y5 · #356 穴 3) */
    if (p && (p.block || p.need === 'ab' || p.need === 'row' || p.need === 'move')) {
      S.qmsg[q.queue_id] = p.block || LINK_NEED[p.need]; render(); return;
    }
    var sl = (iv.slots || []).filter(function (s) { return s.slot_guid === (p && p.slot_guid ? p.slot_guid : v.slot); })[0];
    if (!sl) { S.qmsg[q.queue_id] = '枠を選んでください'; render(); return; }
    var warn = [];
    if (q.packer_guess && sl.packer && q.packer_guess.split('・').indexOf(sl.packer) < 0) {
      if (!window.confirm('書類の業者（' + q.packer_guess + '）と枠の業者（' + sl.packer + '）が違います。この枠に連結しますか？')) return;
      warn.push('packer');
    }
    var all = linkScopeOn() && v.scope === 'packer_all' && !(p && p.mode === 'attach');   /* v0.3.62 (R12B · #347): 業者の空き枠すべて */
    if (all && !linkFreeSlots(iv.slots || [], slotRows(iv), sl.packer).length) { S.qmsg[q.queue_id] = sl.packer + ' の空き枠がありません'; render(); return; }
    var used = slotRows(iv)[sl.slot_guid];
    if (used && !all && !ab) {
      if (!window.confirm('この枠にはもう行があります（' + (used.ct || 'CT 不明') + '）。この枠に連結しますか？')) return;
      warn.push('slot_used');
    }
    var hs = (q.files || []).map(function (f) { return f.sha16; }).filter(function (h, i, a) { return h && a.indexOf(h) === i; });
    var a = mkAction('link_iv', { iv: iv.iv_no, ct: null, field: null, source: null, queue_id: q.queue_id,
      value: { sha16: hs, slot_guid: sl.slot_guid, bkg: iv.bkg_no || null, names: (q.files || []).map(function (f) { return f.name; }).filter(Boolean),
        packer_guess: q.packer_guess || null, warn: warn, scope: all ? 'packer_all' : undefined,
        mode: p ? p.mode : undefined, container_id: p && p.container_id ? p.container_id : undefined, move_to_slot: p && p.move_to_slot ? p.move_to_slot : undefined,
        fax: q.kind === '未分類FAX' ? { issuer: q.issuer || null, ct: (q.fax_read && q.fax_read.ct) || [], engine_cand: (q.candidates || []).indexOf(iv.iv_no) >= 0, past: !!iv.fromTarget } : null } });
    var cacts = [];
    if (withConfirm) {
      cacts = faxConfirmActs(q, iv);
      if (cacts.err) { S.qmsg[q.queue_id] = cacts.err; render(); return; }
      if (cacts.miss && !window.confirm('値が違う項目のうち 選んでいないものが ' + cacts.miss + ' つあります（その項目は確認しません）。連結して確認しますか？')) return;
    }
    var chain = writeAction(a);
    cacts.forEach(function (x) { chain = chain.then(function () { return writeAction(x); }); });
    chain.then(function () {
      toast(cacts.length ? 'IV に連結して 値を ' + cacts.length + ' つ確認しました（元に戻す = 両方）' : all ? 'IV に連結しました（業者の空き枠すべて · 次の判定で反映）' :
        p && p.mode === 'attach' ? 'IV に連結しました（追加書類 · 次の判定で反映）' : p && p.move_to_slot ? 'IV に連結しました（' + (p.move_ct || '今の行') + ' を移す · 次の判定で反映 · 元に戻す = 両方）' :
        'IV に連結しました（次の判定で反映）', 'success');
      S.qsel = nextQueueId(q); render();
    });
  }
  function submitQueue(q, special) {
    if (!S.me) { S.qmsg[q.queue_id] = '担当者を選んでください（右上）'; render(); return; }
    var acts = [];
    if (special === 'not_ours') { notHannyuhyo(q, null); return; }
    if (q.kind === SAME) { sameAction(q, 'merge_same'); return; }
    if (q.kind === FOREIGN) { foreignAction(q, 'not_hannyuhyo'); return; }
    if (q.kind === REVIEW) { reviewKeep(q); return; }                /* v0.3.47 (R9Y Part 0-2) */
    if (q.kind === IDIFF) { idiffAction(q, 'input_keep'); return; }   /* v0.3.52 (R10W · #307) */
    if (dlFail(q)) return;                                         /* v0.3.119 (R12Y191U3) */
    if (q.kind === HOLD) { if (linkIvOn()) linkIvAction(q); return; }
    if (faxLinkOn(q)) { linkIvAction(q); return; }                 /* v0.3.28 (R8D Part A · #227) */
    if (q.kind === VCHK) {                                       /* v0.3.24 (R7X Part A ②): 値の確認 = このまま確認 */
      var vx = rowByCid(q.container_id);
      if (vx && vx.r) keepRow(vx.iv, vx.r, function () { S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render(); });
      return;
    }
    if (VALUE_KINDS[q.kind]) {
      var its = openValueItems(q);
      for (var k = 0; k < its.length; k++) {
        var y = its[k];
        var vals = S.qvals[y.queue_id] || {};
        var v = C01.validate.field(y.field, vals[y.field]);
        if (!v.ok) { S.qmsg[q.queue_id] = FIELD_LABEL[y.field] + ': ' + v.error; render(); return; }
        if (v.warn && !window.confirm(v.warn)) { S.qmsg[q.queue_id] = v.warn; render(); return; }   /* #109 ③ 確認窓 (文言そのまま) → OK なら保存 */
        if (y.field === 'ct' && !ctDupWarn(y.iv_no, v.value, y.container_id)) { S.qmsg[q.queue_id] = 'このCTは同じ IV の別の行にあります'; render(); return; }
        var src = y.kind === '手入力' ? '手入力' : (vals._src && String(vals[y.field]) === String(((y.values || {})[vals._src] || []).filter(function (x) { return String(x) === String(vals[y.field]); })[0]) ? vals._src : '手入力');
        acts.push(mkAction(y.kind === '手入力' ? 'manual_input' : 'confirm_value', { iv: y.iv_no, ct: y.ct, field: y.field, value: v.value, source: src, queue_id: y.queue_id, override: v.override }));
      }
    } else if (q.kind === '写真のCT') {
      var typedCt = String((S.qvals[q.queue_id] || {}).ct || '').trim();
      var ct = typedCt ? null : photoCands(q, ((S.jik && S.jik.ivs) || []).filter(function (x) { return x.iv_no === q.iv_no; })[0])[S.qchoice[q.queue_id]];
      if (typedCt) {
        var vc = C01.validate.field('ct', typedCt);
        if (!vc.ok) { S.qmsg[q.queue_id] = vc.error; render(); return; }
        if (vc.warn && !window.confirm(vc.warn)) { S.qmsg[q.queue_id] = vc.warn; render(); return; }
        ct = vc.value;
      }
      acts.push(mkAction('assign_photos', { iv: q.iv_no, ct: ct, field: null, value: { paths: (q.files || []).map(function (f) { return f.path; }) }, source: null, queue_id: q.queue_id }));
    } else if (q.kind === PHOTO_SET) {
      if (!q.ct) return;
      acts.push(photoSetAction(q, q.ct));
    } else if (q.kind === '未分類FAX') {
      var typed = String((S.qvals[q.queue_id] || {}).iv || '').trim().toUpperCase();
      var ivn = typed || (q.candidates || [])[S.qchoice[q.queue_id]];
      acts.push(mkAction('link_fax', { iv: ivn, ct: null, field: null, value: null, source: null, queue_id: q.queue_id }));
    }
    if (!acts.length) return;
    var chain = Promise.resolve();
    acts.forEach(function (a) { chain = chain.then(function () { return writeAction(a); }); });
    chain.then(function () {
      var lost = queueState(q, overlay()).mineLost;
      if (lost) { toast('他の人が先に確認しました', 'warn'); render(); return; }
      S.qsel = nextQueueId(q); S.zoom = 100; S.rot = 0; S.rotKey = null; render();
    });
  }

  /* ── v0.3.25 (R7Z Part A · 決定 #207 · #209 · #210 · #211): その他（AIに相談）
     質問 = {base}/ask/{日付}/{ask_id}.json (カード: IV · CT · 行 · 項目 · 今開いている原本と頁) → RPA PC のエンジンが答える ({base}/ask_reply/) ·
     会話はカード単位 (他の担当者も見える) · 答えのボタン = この画面の今のボタン (押すのは担当者 · 記録 · 元に戻す は今のまま) ·
     Compass入力 · 催促 送信 = 案内の文だけ · 業者 · 別名 · 連絡先の登録 = 「管理者の承認依頼」 だけ · 削除 · 原本の移動 = できない */
  var ASK_QUICK = ['どの値が正しい？', 'この書類は違う', '写真が見えない'];
  var ASK_ACT = { pick_value: 1, fix_value: 1, merge_same: 1, not_same: 1, link_iv: 1, not_hannyuhyo: 1, not_ours: 1, reload_view: 1 };
  /* v0.3.46 (R9X Part 0 · #291 ②): AI が準備した操作 (エンジンが 調べて確かめたものだけ) — 「この操作をしますか？」 → 実行 = 担当者 (今のボタンと同じ記録 · 元に戻す) */
  var PROP_ACT = { other_ct: 1, not_hannyuhyo: 1, link_iv: 1, register_sender: 1 };
  function propOn() { return !!(C01.ASK && C01.ASK.propose); }
  function propList(r) { return propOn() ? (r.proposed_actions || []).filter(function (p) { return PROP_ACT[p.action] && p.key; }) : []; }
  function propState(p) {
    var ov = overlay();
    if (p.action === 'other_ct' && p.container_id && ov.other && ov.other[p.container_id]) return 'done';
    if (S.propDone && S.propDone[p.key]) return 'done';
    if ((S.actions || []).concat(S.mine || []).some(function (x) { var a = x.action || x; return a.origin && a.origin.key === p.key && !(ov.undone && ov.undone[a.action_id]); })) return 'done';
    return S.propDrop && S.propDrop[p.key] ? 'drop' : '';
  }
  function propCan(p, q) {
    if (p.action === 'other_ct') return otherCtOn() && !!p.container_id;
    if (!q || q.queue_id !== p.queue_id) return false;
    if (p.action === 'not_hannyuhyo') return !!$('q-notours');
    if (p.action === 'link_iv') return !!$('link-iv') || !!$('q-iv');
    return p.action === 'register_sender' && regSenderOn() && !!$('reg-packer');
  }
  function propTarget(p) {
    return p.action === 'other_ct' ? (p.ct || '') + (p.iv ? '（' + p.iv + '）' : '') : p.action === 'link_iv' ? p.iv : p.action === 'register_sender' ? p.packer : '';
  }
  function propBox(a, r, q) {
    return propList(r).map(function (p, i) {
      var st = propState(p), t = propTarget(p);
      var h = '<div class="c01-prop"><div class="k">この操作をしますか？</div><div class="ttl">' + esc(p.label || p.action) + (t ? ' — <span class="mono">' + esc(t) + '</span>' : '') + '</div>' +
        (p.reason ? '<div class="t2">' + esc(p.reason) + '</div>' : '');
      if (st === 'done') h += '<div class="c01-imp-ok">実行しました（元に戻せます）</div>';
      else if (st === 'drop') h += '<div class="t2">やめました</div>';
      else h += '<div class="c01-imp-b"><button class="c01-btn-ghost2" data-propgo="' + esc(a.ask_id) + '|' + i + '"' + (propCan(p, q) ? '' : ' disabled title="この画面では使えません（その カードを開いてください）"') + '>実行</button>' +
        '<button class="c01-btn-sub" data-propdrop="' + esc(p.key) + '">やめる</button></div>';
      return h + '</div>';
    }).join('');
  }
  function propGo(p, aid, q) {
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    if (propState(p) === 'done') return;                                    /* 同じ提案を 2 回 = 1 回 */
    S.propOrigin = { action: p.action, ask_id: aid, key: p.key, until: Date.now() + 120000 };
    if (p.action === 'other_ct') {
      var f = null;
      ((S.jik && S.jik.ivs) || []).forEach(function (iv) { (iv.rows || []).forEach(function (r) { if (r.container_id === p.container_id) f = { iv: iv, r: r }; }); });
      if (!f) { S.propOrigin = null; toast('この行は もう実況表にありません', 'warn'); return; }
      var pr = otherCtAction(f.iv, f.r, null);
      if (!pr) S.propOrigin = null; else pr.then(function () { render(); });
      return;
    }
    if (p.action === 'not_hannyuhyo') { $('q-notours').click(); return; }
    if (p.action === 'link_iv') {
      var el = $('link-iv') || $('q-iv');
      if (el) { el.value = p.iv; el.dispatchEvent(new Event('change')); el.dispatchEvent(new Event('input')); toast('IV を入れました — 枠を選んで 「IVに連結」', 'success'); }
      return;
    }
    if (p.action === 'register_sender') {
      var pk = $('reg-packer');
      if (pk) { pk.value = p.packer; pk.dispatchEvent(new Event('input')); pk.dispatchEvent(new Event('change')); toast('業者を入れました — 確かめて 「業者登録」', 'success'); }
    }
  }
  function propBind(box, q) {
    box.querySelectorAll('[data-propgo]').forEach(function (el) {
      el.onclick = function () {
        var pr = el.getAttribute('data-propgo').split('|');
        var x = (S.asks || []).filter(function (y) { return y.ask.ask_id === pr[0]; })[0];
        var p = x && x.reply && propList(x.reply)[+pr[1]];
        if (p) propGo(p, pr[0], q);
      };
    });
    box.querySelectorAll('[data-propdrop]').forEach(function (el) {
      el.onclick = function () { S.propDrop = S.propDrop || {}; S.propDrop[el.getAttribute('data-propdrop')] = 1; render(); };
    });
    box.querySelectorAll('[data-fb]').forEach(function (el) {
      el.onclick = function () { var pr = el.getAttribute('data-fb').split('|'); fbSend(pr[0], pr[1] === '1'); };
    });
  }
  /* v0.3.46 (R9X Part 2 · #291 ④): 答えの評価 — 「立たなかった」 = エンジンが 自動の改善依頼 (依頼一覧 「自動」) */
  function fbOn() { return !!(C01.ASK && C01.ASK.feedback); }
  function fbState(aid) {
    var me = ((S.me && S.me.email) || '').toLowerCase(), v = null;
    (S.actions || []).concat(S.mine || []).forEach(function (x) {
      var a = x.action || x;
      if (a.action === 'ask_feedback' && a.value && a.value.ask_id === aid && String(a.by || '').toLowerCase() === me) v = a.value.good;
    });
    return v;
  }
  function fbBox(a, r) {
    if (!fbOn() || !r || r.status !== 'ok') return '';
    var v = fbState(a.ask_id);
    if (v === true) return '<div class="c01-fb t2">評価: 役に立った</div>';
    if (v === false) return '<div class="c01-fb t2">評価: 役に立たなかった（改善依頼として受け付けます）</div>';
    return '<div class="c01-fb"><button class="c01-chip" data-fb="' + esc(a.ask_id) + '|1">役に立った</button><button class="c01-chip" data-fb="' + esc(a.ask_id) + '|0">役に立たなかった</button></div>';
  }
  function fbSend(aid, good) {
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    if (fbState(aid) !== null) return;
    writeAction(mkAction('ask_feedback', { value: { ask_id: aid, good: !!good } }))
      .then(function () { toast(good ? 'ありがとうございます' : '改善依頼として受け付けます（依頼一覧 「自動」）', 'success'); render(); }).catch(function () {});
  }
  /* ── v0.3.57 (R11F · 決定 #317 急ぎの修正 道 C): AI 相談の答え 「値を B に修正」 (今の値 · 新しい値 · 根拠 · その所の拡大) ·
     押す = 担当者 (✎ 修正 と同じ _actions manual_input · 記録 · 元に戻す · origin ai_proposal) · ボタンが無い答え = 「急ぎで依頼」 · 「改善依頼（一般）」 ·
     全体の 改善依頼の案 = 「一般（1日以上）」 / 「急ぎ（今日中）」 (_actions urgent_request · エンジン ask_urgent_request) — AI は値を変えない (押すのは担当者) */
  function fixOn() { return !!(C01.ASK && C01.ASK.fixButton); }
  function urgOn() { return !!(C01.ASK && C01.ASK.urgentReq); }
  var FIX_SRC = { document: '搬入票', photo: '写真' };
  var FIX_CMP = { same_as_reread: '原本の拡大読み直しと同じ値です', same_as_candidate: 'エンジンが原本から読んだ候補と同じ値です',
    no_original: 'エンジンの原本の読み取りがありません — 原本で確かめてから押してください' };
  function rowByCid(cid) {
    var f = null;
    if (!cid) return null;
    ((S.jik && S.jik.ivs) || []).forEach(function (iv) { (iv.rows || []).forEach(function (r) { if (!f && r.container_id === cid) f = { iv: iv, r: r }; }); });
    return f;
  }
  function fixNorm(v) { return String(v == null ? '' : v).replace(/[\s,]/g, '').toUpperCase(); }
  function fixKey(aid, s) { var k = aid + '|' + s.field + '|' + s.value; return 'fix-' + hkey(k) + hkey(k + '|2'); }
  function fixCur(f, fd) {
    if (!f) return null;
    var h = statusOf(f.r, f.iv, overlay()).human[fd];
    var v = h ? h.value : f.r[fd];
    return v == null ? '' : String(v);
  }
  /* この案から書いた manual_input (origin.key) — 元に戻した = undone */
  function fixAct(key) {
    var ov = overlay(), hit = null;
    (S.actions || []).concat(S.mine || []).forEach(function (x) {
      var a = x.action || x;
      if (a.action === 'manual_input' && a.origin && a.origin.key === key) hit = { a: a, pending: !!x.pending, undone: !!(ov.undone && ov.undone[a.action_id]) };
    });
    return hit;
  }
  function fixWhy(f, s) {
    if (!S.me || !S.me.email) return '担当者を選んでください（右上）';
    if (!f) return 'この行は 実況表にありません';
    if (!f.r.ct) return 'CT が分からない行は 先に CT を確認・入力してください';
    var v = C01.validate.field(s.field, s.value);
    if (!v.ok) return FIELD_LABEL[s.field] + ': ' + v.error;
    var h = statusOf(f.r, f.iv, overlay()).human[s.field];
    if (h && !valueEditOn()) return 'すでに人が確認した値です — ここからは直せません';
    if (fixNorm(fixCur(f, s.field)) === fixNorm(v.value)) return '今の値と同じです';
    return '';
  }
  /* 根拠の原本 = sha16 が同じ _data のファイル (queue · photos · 実況表) — エンジン ask_fix_ref が無い答え = 見つからない (文だけ) */
  function evRef(ev) {
    if (!ev || !ev.sha16) return null;
    S.evCache = S.evCache || {};
    var ck = ev.sha16 + '@' + String(S.lastLoad && S.lastLoad.getTime());
    if (S.evCache[ck] !== undefined) return S.evCache[ck] ? { path: S.evCache[ck].path, name: S.evCache[ck].name || '', page: ev.page || null, box: ev.box || null } : null;
    var hit = null;
    var walk = function (o, d) {
      if (hit || !o || typeof o !== 'object' || d > 7) return;
      if (Array.isArray(o)) { for (var i = 0; i < o.length && !hit; i++) walk(o[i], d + 1); return; }
      if (o.sha16 === ev.sha16 && o.path) { hit = o; return; }
      Object.keys(o).forEach(function (k) { if (!hit && o[k] && typeof o[k] === 'object') walk(o[k], d + 1); });
    };
    walk(S.queue, 0); walk(S.photos, 0); walk(S.jik, 0);
    S.evCache[ck] = hit ? { path: hit.path, name: hit.name || '' } : null;
    return hit ? { path: hit.path, name: hit.name || '', page: ev.page || null, box: ev.box || null } : null;
  }
  function evText(ev) {
    var out = [];
    if (ev.origin === 'question') out.push('根拠: 質問の文' + (ev.staff_text ? '「' + ev.staff_text + '」' : ''));
    else if (ev.origin === 'reread') out.push('根拠: 原本' + (FIX_SRC[ev.source] ? '（' + FIX_SRC[ev.source] + (ev.page ? ' p.' + ev.page : '') + '）' : '') + 'を拡大して読み直し → ' + (ev.read_text || ''));
    if (FIX_CMP[ev.compare]) out.push(FIX_CMP[ev.compare]);
    return out;
  }
  /* 根拠の窓 — 原本 (PDF の頁 · 写真) + 赤い枠 (エンジンが読んだ所 · 0..1000) · 拡大・補正 と同じ 拡大 · 移動 (js/zoompan.js) · 「その所へ」 = 枠を真ん中に拡大 */
  function evOpen(ref, label) {
    var b = (ref.box && ref.box.length === 4) ? ref.box.map(function (n) { return Math.max(0, Math.min(1000, +n || 0)); }) : null;
    var pct = function (n) { return (n / 10).toFixed(2) + '%'; };
    var isPdf = /\.pdf$/i.test(ref.path || '');
    var inner = isPdf ? '<div class="c01-pdf" data-pdf="' + esc(ref.path) + '" data-page="' + (+ref.page || 1) + '" data-bw="' + Math.max(280, Math.min(900, Math.round((window.innerWidth || 900) * 0.92) - 48)) + '" data-ev="1"><canvas></canvas><span class="c01-pdfmsg">読み込み中…</span></div>'
      : imgTag(ref.path, 'c01-evimg', label);
    var html = '<div class="c01-mh"><b>根拠 — ' + esc(label) + '</b><span class="t2 mono">' + esc((ref.name || '') + (isPdf && ref.page ? ' · p.' + ref.page : '')) + '</span><span class="c01-flex"></span>' +
      (C01.zoomBar ? C01.zoomBar('ev-z') : '') + (b ? '<button class="c01-btn-ghost2" id="ev-focus">その所へ</button>' : '') + '<button class="c01-btn-ghost2" data-close>閉じる</button></div>' +
      '<div class="c01-mb"><div class="c01-evstage" id="ev-stage"><div class="c01-evwrap" id="ev-wrap">' + inner +
      (b ? '<div class="c01-evbox" style="left:' + pct(b[0]) + ';top:' + pct(b[1]) + ';width:' + pct(b[2] - b[0]) + ';height:' + pct(b[3] - b[1]) + '"></div>' : '') + '</div></div>' +
      '<p class="t2">' + (b ? '赤い枠 = エンジンが その値を読んだ所 · ' : '') + 'ホイール · ダブルクリック · 指 2 本で拡大 · 引っ張って移動（原本は変えません）</p></div>';
    showModal(html, 'c01-modal-ev');
    hydrate($('c01-modal'));
    var wrap = $('ev-wrap'), zp = (C01.ZoomPan && wrap) ? C01.zoomBind(new C01.ZoomPan($('ev-stage'), [wrap], {}), 'ev-z') : null;
    S.evzp = zp;
    var focus = function () {
      if (!zp || !b) return;
      var w = (b[2] - b[0]) / 1000, h = (b[3] - b[1]) / 1000, s = Math.max(1, Math.min(C01.ZoomPan.MAX, 0.5 / Math.max(w, h, 0.02)));
      zp.s = s; zp.fx = 0.5 - ((b[0] + b[2]) / 2000) * s; zp.fy = 0.5 - ((b[1] + b[3]) / 2000) * s; zp.apply();
    };
    if ($('ev-focus')) $('ev-focus').onclick = focus;
    var im = wrap && wrap.querySelector('img');
    if (im) im.addEventListener('load', focus, { once: true });
    setTimeout(focus, 900);                                        /* PDF = 描き終わる頃 · 画像 (キャッシュ済み) */
  }
  function fixBox(a, s, i, q) {
    var ev = s.evidence || {}, fd = s.field, key = fixKey(a.ask_id, s);
    var f = rowByCid(q && q.container_id), act = fixAct(key), lab = FIELD_LABEL[fd] || fd;
    var done = act && !act.undone;
    var before = done ? ((S.fixBefore && S.fixBefore[key]) || ev.before || '') : fixCur(f, fd);
    var h = '<div class="c01-fix" data-fixkey="' + esc(key) + '"><div class="k">値の修正（AI の案 · 押すのは担当者）</div>' +
      '<div class="c01-fixvals"><span class="t2">' + esc(lab) + '</span><span class="c01-fixcol"><span class="t2">今の値</span><span class="mono old">' + (before ? esc(before) : '—') + '</span></span>' +
      '<span class="c01-fixarrow">→</span><span class="c01-fixcol"><span class="t2">新しい値</span><span class="mono new">' + esc(s.value) + '</span></span></div>' +
      evText(ev).map(function (t) { return '<div class="t2">' + esc(t) + '</div>'; }).join('');
    var ref = evRef(ev);
    if (ref) h += '<div><button class="c01-btn-sub" data-evopen="' + esc(a.ask_id) + '|' + i + '">根拠を見る（その所を拡大）</button></div>';
    if (done) {
      var refl = !act.pending && f && fixNorm(f.r[fd]) === fixNorm(act.a.value);
      h += '<div class="c01-imp-ok">修正しました（元: ' + esc(before || '—') + '）。' + (refl ? '画面に反映しました' : '画面に反映まで 1〜2 分') + '</div>' +
        (!act.pending ? '<div><button class="c01-undo2" data-fixundo="' + esc(key) + '|' + esc((q && q.container_id) || '') + '">元に戻す</button></div>' : '');
    } else {
      var why = fixWhy(f, s);
      h += '<div class="c01-imp-b"><button class="c01-btn-pri c01-fixgo" data-fixgo="' + esc(a.ask_id) + '|' + i + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' +
        '値を <span class="mono">' + esc(s.value) + '</span> に修正</button></div>' + (why ? '<div class="t2">' + esc(why) + '</div>' : '') +
        (act && act.undone ? '<div class="t2">前の修正は元に戻しました</div>' : '');
    }
    return h + '</div>';
  }
  function fixGo(aid, s, q) {
    var f = rowByCid(q && q.container_id), why = fixWhy(f, s), fd = s.field, key = fixKey(aid, s);
    if (why) { toast(why, 'warn'); return; }
    if (fixAct(key) && !fixAct(key).undone) return;                 /* 2 回押し = 1 回 */
    var v = C01.validate.field(fd, s.value);
    if (v.warn && !window.confirm(v.warn)) return;                    /* #109 ③ と同じ確認窓 */
    if (fd === 'ct') {
      if (mergeRowsOn() && mergeTarget(f.iv, f.r, v.value)) { toast('同じ BKG の別の行に この CT があります — 行の ✎ 修正 から 「まとめる」 を選んでください', 'warn'); return; }
      if (!ctDupWarn(f.iv.iv_no, v.value, f.r.container_id)) return;
    }
    var st0 = statusOf(f.r, f.iv, overlay()).st;                     /* ✎ 修正 と同じ: 自動OK · 確認済 の行 = 1 回確かめる */
    if ((st0 === '自動OK' || st0 === '確認済') && !window.confirm('この行は ' + st0 + ' です。値を変えると 確認済（手入力）に変わり、記録されます。修正しますか？')) return;
    if (compassIsDone(f.iv) && !window.confirm('COMPASS には入力済みです — 修正後に Compass入力 をもう一度。修正しますか？')) return;
    var before = fixCur(f, fd);
    S.fixBefore = S.fixBefore || {}; S.fixBefore[key] = before;
    S.fixWait = S.fixWait || {}; S.fixWait[key] = { cid: f.r.container_id, fd: fd, value: v.value, at: Date.now() };
    S.propOrigin = { action: 'manual_input', ask_id: aid, key: key, until: Date.now() + 120000 };
    var a = mkAction('manual_input', { iv: f.iv.iv_no, ct: f.r.ct, field: fd, value: v.value, source: '手入力', queue_id: editQid(f.r, fd), override: v.override,
      mode: valueEditOn() ? 'edit' : null });
    writeAction(a).then(function () { toast('修正しました（元: ' + (before || '—') + '）。画面に反映まで 1〜2 分', 'success'); render(); }).catch(function () { delete S.fixWait[key]; });
  }
  function fixUndo(key, cid) {
    var act = fixAct(key), f = rowByCid(cid);
    if (!act || act.undone || act.pending || !f) { toast('元に戻せません（行が見つかりません）', 'warn'); return; }
    undoValue(f.iv, f.r, act.a.field, { action_id: act.a.action_id, value: act.a.value });
  }
  /* 反映された (エンジンの実況表の値 = 修正した値) → トースト 1 回 + 実況表のその行を 1 回 強調 (今 見えていなければ 見えた時 · 10 分まで) */
  function fixReflect() {
    if (!S.fixWait) return;
    Object.keys(S.fixWait).forEach(function (key) {
      var w = S.fixWait[key], act = fixAct(key), f = rowByCid(w.cid);
      if (!act || act.undone || Date.now() - w.at > 600000) { delete S.fixWait[key]; return; }
      if (act.pending || !f || fixNorm(f.r[w.fd]) !== fixNorm(w.value)) return;
      if (!w.toasted) { w.toasted = 1; toast((FIELD_LABEL[w.fd] || w.fd) + ' の修正が画面に反映されました', 'success'); }
      var rk = rowKey(f.iv, f.r), tr = null;
      document.querySelectorAll('tr.c01-row[data-key]').forEach(function (el) { if (!tr && el.getAttribute('data-key') === rk) tr = el; });
      if (!tr) return;
      tr.classList.remove('c01-flash'); void tr.offsetWidth; tr.classList.add('c01-flash');
      setTimeout(function () { tr.classList.remove('c01-flash'); }, 2600);
      delete S.fixWait[key];
    });
  }
  /* ボタンが無い答え — 「急ぎで依頼」 (CUT 今日・明日の IV = 赤) · 「改善依頼（一般）」 */
  function reqSent(aid) {
    var out = null;
    (S.actions || []).concat(S.mine || []).forEach(function (x) {
      var a = x.action || x;
      if (a.value && a.value.ask_id === aid && (a.action === 'urgent_request' || a.action === 'improve_request')) out = out && out.action === 'urgent_request' ? out : a;
    });
    return out;
  }
  function reqBox(a, r) {
    if (!urgOn()) return '';
    var sent = reqSent(a.ask_id);
    if (sent && sent.action === 'urgent_request') {
      var ue = urgEngine().filter(function (x) { return x.action_id === sent.action_id; })[0];       /* v0.3.59 (R11J): 状態 (エンジンの行があれば) */
      return '<div class="c01-req"><div class="c01-imp-ok">急ぎで依頼しました' + (ue ? '（急ぎ No.' + esc(String(ue.no)) + '） · ' + esc(ue.status || '') : '（今日中に対応 · 右上 AI 相談 → 依頼一覧）') + '</div></div>';
    }
    if (sent) {
      var st = impState(a.ask_id);
      return '<div class="c01-req"><div class="c01-imp-ok">' + (st && st.no ? '改善依頼（一般）を受け付けました（No.' + esc(String(st.no)) + '） · ' + esc(st.status || '') : '改善依頼（一般）を送りました（受付番号は まもなく）') + '</div></div>';
    }
    var red = !!(r && r.urgent === 1);
    return '<div class="c01-req"><div class="k">ボタンで直せない時</div><div class="c01-imp-b">' +
      '<button class="c01-btn-ghost2 c01-urg' + (red ? ' red' : '') + '" data-urg="' + esc(a.ask_id) + '"' + (red ? ' title="CUT が今日・明日の IV です"' : '') + '>急ぎで依頼' + (red ? '（CUT 今日・明日）' : '') + '</button>' +
      '<button class="c01-btn-sub" data-reqgen="' + esc(a.ask_id) + '">改善依頼（一般）</button></div>' +
      '<div class="t2">急ぎ = 今日中に対応 · 一般 = 1日以上（右上 AI 相談 → 依頼一覧 で状態を見られます）</div></div>';
  }
  function askById(aid) { return (S.asks || []).filter(function (y) { return y.ask && y.ask.ask_id === aid; })[0]; }
  function urgSend(aid) {
    var x = askById(aid);
    if (!x) return;
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    if (reqSent(aid) && reqSent(aid).action === 'urgent_request') return;          /* 2 回押し = 1 件 */
    if (!window.confirm('急ぎ（今日中）で依頼しますか？\n担当（リナイ · トール）が 今日中に確認します。')) return;
    var c = x.ask.card || {}, r = x.reply || {}, im = r.improve || null;
    var note = im ? [im.title, im.summary].filter(Boolean).join(' / ') : ('カード: ' + (c.kind ? kindLabel(c.kind) : '') + ' · 答え: ' + String(r.answer || '').split('\n')[0]);
    var v = { ask_id: aid, question: String(x.ask.question || '').slice(0, 1000), row: c.container_id ? String(c.container_id).slice(0, 80) : null,
      by_name: S.me.name ? String(S.me.name).slice(0, 80) : null, note: note ? note.slice(0, 600) : null };
    var a = mkAction('urgent_request', { iv: c.iv || null, ct: c.ct || null, field: null, value: v, source: null, queue_id: c.queue_id || null });
    writeAction(a).then(function () { toast('急ぎで依頼しました（今日中に対応）', 'success'); render(); }).catch(function () {});
  }
  function genSend(aid) {
    var x = askById(aid);
    if (!x) return;
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    if (reqSent(aid)) return;
    var c = x.ask.card || {}, r = x.reply || {};
    var v = { ask_id: aid, question: String(x.ask.question || '').slice(0, 1000),
      title: ('AI 相談で直せなかった: ' + (c.kind ? kindLabel(c.kind) : '') + (c.iv ? ' ' + c.iv : '')).slice(0, 200),
      summary: ('質問: ' + String(x.ask.question || '') + '\n答え: ' + String(r.answer || '')).slice(0, 1200), cause: null,
      mail_ids: [], ivs: c.iv ? [String(c.iv)] : [], bkgs: [], by_name: S.me.name || null };
    var a = mkAction('improve_request', { iv: c.iv || null, value: v });
    S.impWait = S.impWait || {}; S.impWait[aid] = 1;
    writeAction(a).then(function () { toast('改善依頼（一般）を送りました（受付番号は まもなく）', 'success'); render(); }).catch(function () { delete S.impWait[aid]; });
  }
  function fixBind(box, q) {
    var sugOf = function (attr, el) {
      var pr = el.getAttribute(attr).split('|'), x = askById(pr[0]);
      return { aid: pr[0], s: x && x.reply && (x.reply.suggestions || []).filter(function (z) { return ASK_ACT[z.action]; })[+pr[1]] };
    };
    box.querySelectorAll('[data-fixgo]').forEach(function (el) { el.onclick = function () { var o = sugOf('data-fixgo', el); if (o.s) fixGo(o.aid, o.s, q); }; });
    box.querySelectorAll('[data-evopen]').forEach(function (el) {
      el.onclick = function () { var o = sugOf('data-evopen', el), ref = o.s && evRef(o.s.evidence); if (ref) evOpen(ref, (FIELD_LABEL[o.s.field] || o.s.field) + ' ' + o.s.value); };
    });
    box.querySelectorAll('[data-evchk]').forEach(function (el) {
      el.onclick = function () {
        var pr = el.getAttribute('data-evchk').split('|'), x = askById(pr[0]), ck = x && x.reply && (x.reply.fix_check || [])[+pr[1]], ref = ck && evRef(ck);
        if (ref) evOpen(ref, (FIELD_LABEL[ck.field] || ck.field) + ' ' + ck.read_value);
      };
    });
    box.querySelectorAll('[data-fixundo]').forEach(function (el) { el.onclick = function () { var pr = el.getAttribute('data-fixundo').split('|'); fixUndo(pr[0], pr[1]); }; });
    box.querySelectorAll('[data-urg]').forEach(function (el) { el.onclick = function () { urgSend(el.getAttribute('data-urg')); }; });
    box.querySelectorAll('[data-reqgen]').forEach(function (el) { el.onclick = function () { genSend(el.getAttribute('data-reqgen')); }; });
  }
  /* 原本と違う (エンジンが fix_check) = ボタンなし · 「原本では A に見えます」 + その所 */
  function fixChkBox(a, r) {
    if (!fixOn()) return '';
    return (r.fix_check || []).map(function (ck, i) {
      var ref = evRef(ck);
      return '<div class="c01-fixchk"><div class="k">原本と違います — ボタンは出しません</div><div>' + esc(FIELD_LABEL[ck.field] || ck.field) + ': 原本では <b class="mono">' + esc(ck.read_value) + '</b> に見えます' +
        (ck.staff_value ? '（質問の値 <span class="mono">' + esc(ck.staff_value) + '</span>）' : '') + '</div>' +
        '<div class="t2">原本をもう一度見てください' + (ref ? '' : '') + '</div>' + (ref ? '<div><button class="c01-btn-sub" data-evchk="' + esc(a.ask_id) + '|' + i + '">原本のその所を見る</button></div>' : '') + '</div>';
    }).join('');
  }
  function askOn() { return !!(C01.ASK && C01.ASK.enabled && S.src && typeof S.src.listAsks === 'function'); }
  function askKey(q) { return (q.iv_no || '') + '|' + cardKey(q); }
  function askId() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function loadAsks(days) {
    return S.src.listAsks(days).then(function (xs) {
      var mine = (S.asks || []).filter(function (x) { return x.local && !xs.some(function (y) { return y.ask && y.ask.ask_id === x.ask.ask_id; }); });
      var sig = function (l) { return (l || []).map(function (x) { return x.ask.ask_id + (x.reply ? '+' : '-'); }).sort().join(','); };
      var changed = sig(S.asks) !== sig(xs.concat(mine));
      S.asks = xs.concat(mine);
      askSchedule();
      if (changed && (S.view === 'input' || S.gDr) && !busy()) render({ auto: true });     /* 答えが来た · 他の人の質問 = 描き直す (入力中は後で) · v0.3.39: 全体ドロアーも */
    }).catch(function () { /* 読めない時は次回 */ });
  }
  function askPending() { return (S.asks || []).some(function (x) { return !x.reply; }); }
  function askSchedule() {
    if (S.askTimer || !askPending()) return;
    S.askTimer = setTimeout(function () {
      S.askTimer = null;
      var t = jstNow().slice(0, 10);
      loadAsks([addDays(t, -1), t]).then(function () { render(); });
    }, (C01.ASK && C01.ASK.pollMs) || 10000);
  }
  function askThread(q) {
    var k = askKey(q);
    return (S.asks || []).filter(function (x) { return x.ask && x.ask.card && x.ask.card.key === k; })
      .sort(function (a, b) { return String(a.ask.at) < String(b.ask.at) ? -1 : 1; });
  }
  /* v0.3.36 (R9F · #267): 一番下 = ドロアーを開くリンクだけ (件数 · 試験表示) */
  function askLink(q) {
    var th = askThread(q);
    return '<div class="c01-ask" id="ask-foot"><button type="button" id="ask-link" class="c01-asklink">その他（AIに相談）</button>' +
      (C01.ASK.trial ? ' <span class="c01-trialtag">試験表示</span>' : '') + (th.length ? ' <span class="t2">' + th.length + '件</span>' : '') + '</div>';
  }
  function askToggle(on) {
    if (!on && S.rowAsk) { S.rowAsk = null; render(); return; }     /* v0.3.46: 行の AI 相談を閉じる */
    S.askDr = !!on;
    if (S.askDr) S.gDr = false;                                    /* v0.3.39 (R9L): 右横は 1 つ (全体の AI 相談を閉じる) */
    render();
    if (on) { var inp = $('ask-in'); if (inp) inp.focus(); }
  }
  /* v0.3.36 (R9F · #267): 右横のドロアー (カード · 原本は そのまま操作できる · 막 없음) · 会話 = askKey (カード単位) · 送る道 = askSend (今まで通り) */
  function askDrawer(q) {
    var th = askThread(q), k = askKey(q);
    var h = '<aside class="c01-askdr" id="ask-box" role="complementary" aria-label="AIに相談">' +
      '<div class="c01-askdr-h"><div><b>AIに相談</b>' + manQ('5-1', 'カードの AIに相談') + (C01.ASK.trial ? ' <span class="c01-trialtag">試験表示</span>' : '') +
      '<span class="t2 mono">' + esc((q.iv_no || '') + (q.ct ? ' · ' + q.ct : '')) + '</span></div>' +
      '<button type="button" class="c01-x" id="ask-close" title="閉じる (Esc)" aria-label="閉じる">✕</button></div>';
    h += '<div class="c01-ask-log">' + (th.length ? '' : '<p class="t2 c01-ask-empty">このカードの質問はまだありません。今見ているカードと開いている原本 (ファイル · 頁) が一緒に送られます。</p>') + th.map(function (x) {
      var a = x.ask, r = x.reply;
      var who = esc(a.by_name || a.by || '') + ' · ' + esc(String(a.at || '').slice(11, 16));
      var body = '<div class="c01-ask-q"><span class="t2">' + who + '</span> ' + esc(a.question) + '</div>';
      if (!r) return body + '<div class="c01-ask-a wait">回答待ち…</div>';
      var sug = (r.suggestions || []).filter(function (s) { return ASK_ACT[s.action]; });
      /* v0.3.57 (R11F): fix_value = 「値を B に修正」 の箱 (今の値 · 新しい値 · 根拠) — 行 (container_id) がある時だけ · 他のボタンは今のまま */
      var isFix = function (s) { return fixOn() && s.action === 'fix_value' && !!(q && q.container_id); };
      var fixes = [], rest = [];
      sug.forEach(function (s, i) { (isFix(s) ? fixes : rest).push({ s: s, i: i }); });
      var nBtn = rest.length + fixes.length + propList(r).length + (r.improve ? 1 : 0);
      return body + '<div class="c01-ask-a"><div class="c01-ask-txt">' + esc(manAnswer(r)) + '</div>' + manRefs(r) +
        (r.approval_request ? '<div class="c01-ask-apr">管理者の承認依頼として記録しました: ' + esc(r.approval_request) + '</div>' : '') +
        fixes.map(function (o) { return fixBox(a, o.s, o.i, q); }).join('') + fixChkBox(a, r) +
        (rest.length ? '<div class="c01-ask-sug">' + rest.map(function (o) {
          var s = o.s, i = o.i;
          var ok = askCan(q, s);
          return '<button class="c01-btn-ghost2" data-asksug="' + esc(a.ask_id) + '|' + i + '"' + (ok ? '' : ' disabled title="この画面では使えません"') + '>' +
            esc(s.label || s.action) + (s.value ? ' <span class="mono">' + esc(s.value) + '</span>' : '') + (s.iv ? ' <span class="mono">' + esc(s.iv) + '</span>' : '') + '</button>';
        }).join('') + '<span class="t2">押すと この画面の今のボタンと同じ (記録 · 元に戻す)</span></div>' : '') + propBox(a, r, q) + (nBtn ? '' : reqBox(a, r)) + fbBox(a, r) + '</div>';
    }).join('') + '</div>';
    h += '<div class="c01-askdr-f"><div class="c01-ask-quick">' + ASK_QUICK.map(function (t, i) { return '<button class="c01-chip" data-askq="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    h += '<div class="c01-ask-in"><textarea id="ask-in" rows="2" placeholder="質問を入力 (日本語 · 한국어) — Enter で送信 · Shift+Enter で改行" aria-label="AI への質問">' + esc(S.askDraft[k] || '') + '</textarea>' +
      '<button id="ask-send" class="c01-btn-ghost2">送信</button></div></div></aside>';
    return h;
  }
  /* 答えのボタンが この画面で使えるか (今の画面にそのボタン · 欄があるか) */
  function askCan(q, s) {
    if (s.action === 'pick_value' || s.action === 'fix_value') return VALUE_KINDS[q.kind] && openValueItems(q).some(function (y) { return y.field === s.field; });
    if (s.action === 'merge_same') return q.kind === SAME;
    if (s.action === 'not_same') return !!$('q-notsame');
    if (s.action === 'not_hannyuhyo') return !!$('q-notours');
    if (s.action === 'not_ours') return q.kind === FOREIGN || !!$('q-notours');
    if (s.action === 'link_iv') return !!$('q-iv') || q.kind === HOLD;
    return s.action === 'reload_view';
  }
  function askApply(q, s) {
    if (!askCan(q, s)) { toast('この画面では使えません', 'warn'); return; }
    if (s.action === 'pick_value' || s.action === 'fix_value') {
      var y = openValueItems(q).filter(function (z) { return z.field === s.field; })[0];
      var src = null;
      if (s.action === 'pick_value') Object.keys(y.values || {}).forEach(function (k) { (y.values[k] || []).forEach(function (v) { if (String(v) === String(s.value)) src = src || k; }); });
      var o = {}; o[y.field] = String(s.value); if (src) o._src = src;
      S.qvals[y.queue_id] = o; delete S.qmsg[q.queue_id];
      render(); toast('値を入れました — 原本で確かめてから「確認して次へ」', 'success'); return;
    }
    if (s.action === 'merge_same') { $('q-submit').click(); return; }
    if (s.action === 'not_same') { $('q-notsame').click(); return; }
    if (s.action === 'not_hannyuhyo') { $('q-notours').click(); return; }
    if (s.action === 'not_ours') { (q.kind === FOREIGN ? $('q-submit') : $('q-notours')).click(); return; }
    if (s.action === 'link_iv') {
      var el = $('q-iv');
      if (el) { el.value = s.iv; el.dispatchEvent(new Event('input')); toast('IV を入れました — 確かめてから連結', 'success'); }
      return;
    }
    if (s.action === 'reload_view') { S.photoSig = {}; loadAll().then(function () { render(); toast('画面を作り直しました', 'success'); }); }
  }
  function askSend(q, text) {
    text = String(text || '').trim();
    if (!text) return;
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    var f = (q.kind === '写真のCT' || q.kind === PHOTO_SET) ? null : qFiles(q)[curFileIdx(q)];
    var a = { schema_version: 1, ask_id: askId(), at: jstNow(), by: S.me.email, by_name: S.me.name || '', lang: /[가-힣]/.test(text) ? 'ko' : 'ja', question: text.slice(0, 1000),
      card: { key: askKey(q), queue_id: q.queue_id, iv: q.iv_no || null, ct: q.ct || null, container_id: q.container_id || null, kind: q.kind, field: q.field || null,
        open: f && f.path ? { file: f.path, page: S.pdfPage[f.path] || 1 } : {} } };
    S.asks.push({ ask: a, reply: null, local: true });
    S.askDraft[askKey(q)] = '';
    S.askOpen[askKey(q)] = true;
    S.askDr = true;
    render();
    S.src.writeAsk(a).then(function () { askSchedule(); }).catch(function (e) {
      S.asks = S.asks.filter(function (x) { return x.ask.ask_id !== a.ask_id; });
      toast('送信できませんでした: ' + e.message, 'error'); render();
    });
  }
  /* v0.3.105 (R12Y137U1 · 職員の要望): AI 相談の入力欄 = 複数行 (2〜6 行 · 自動の高さ · 長い文は折り返し) ·
     Enter = 送信 · Shift+Enter = 改行 · 日本語 / 한국어 の変換中の Enter は送らない (isComposing · keyCode 229) ·
     ほかの所を押した後 · 描き直しの後も カーソルの位置は そのまま (S.askCaret · 下書き askDraft · gDraft は今まで通り) */
  function askInFit(el) {
    if (!el) return;
    var cs = window.getComputedStyle(el), f = function (x) { return parseFloat(cs[x]) || 0; };
    var lh = f('lineHeight') || 18, bd = f('borderTopWidth') + f('borderBottomWidth'), pad = f('paddingTop') + f('paddingBottom');   /* CSS = border-box */
    el.style.height = 'auto';
    var want = el.scrollHeight + bd, lo = lh * 2 + pad + bd, hi = lh * 6 + pad + bd;
    el.style.height = Math.ceil(Math.min(Math.max(want, lo), hi)) + 'px';
    el.style.overflowY = want > hi + 1 ? 'auto' : 'hidden';
  }
  function askInBind(el, key, onInput, onSend, getDraft) {
    S.askCaret = S.askCaret || {};
    var save = function () { S.askCaret[key] = [el.selectionStart, el.selectionEnd]; };
    var put = function () {
      var c = S.askCaret[key], n = el.value.length;
      if (c && typeof el.setSelectionRange === 'function') { try { el.setSelectionRange(Math.min(c[0], n), Math.min(c[1], n)); } catch (e) { /* なし */ } }
    };
    el.oninput = function () { onInput(); save(); askInFit(el); };
    el.onkeyup = save;
    el.onmouseup = save;
    el.onselect = save;
    el.onblur = save;
    el.onfocus = function () { if (!S.askMouse) put(); };          /* マウスで押した = 押した所 (ブラウザ) · キーボード · 描き直し = 前の位置 */
    el.onmousedown = function () { S.askMouse = true; setTimeout(function () { S.askMouse = false; }, 0); };
    el.onkeydown = function (ev) {
      if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;    /* Shift+Enter = 改行 · 変換中 = 送らない */
      ev.preventDefault();
      S.askCaret[key] = [0, 0];
      onSend();
      askInSent(el, getDraft);
    };
    askInFit(el);
    if (document.activeElement === el) put();
  }
  /* 送った後 = 下書きが空なら 欄も空に (描き直しで 同じ HTML = 欄が差し替わらない時も) */
  function askInSent(el, getDraft) {
    if (el && getDraft && !getDraft()) { el.value = ''; askInFit(el); }
  }
  function askBind(q) {
    var box = $('ask-box');
    if (!box) return;
    var k = askKey(q);
    if ($('ask-close')) $('ask-close').onclick = function () { askToggle(false); };
    var lg = box.querySelector('.c01-ask-log'), n = askThread(q).length;
    if (lg && S.askLogN !== k + '#' + n) { S.askLogN = k + '#' + n; lg.scrollTop = lg.scrollHeight; }   /* 新しい質問 · 答え · カード替え = 一番下へ */
    var inp = $('ask-in');
    if (inp) {
      askInBind(inp, 'c:' + k, function () { S.askDraft[k] = inp.value; }, function () { askSend(q, inp.value); }, function () { return S.askDraft[k]; });
    }
    if ($('ask-send')) $('ask-send').onclick = function () { askSend(q, inp && inp.value); askInSent(inp, function () { return S.askDraft[k]; }); };
    box.querySelectorAll('[data-askq]').forEach(function (el) { el.onclick = function () { askSend(q, ASK_QUICK[+el.getAttribute('data-askq')]); }; });
    propBind(box, q);                                              /* v0.3.46 (R9X Part 0 · 2) */
    fixBind(box, q);                                               /* v0.3.57 (R11F) */
    box.querySelectorAll('[data-asksug]').forEach(function (el) {
      el.onclick = function () {
        var pr = el.getAttribute('data-asksug').split('|');
        var x = (S.asks || []).filter(function (y) { return y.ask.ask_id === pr[0]; })[0];
        var s = x && x.reply && (x.reply.suggestions || []).filter(function (z) { return ASK_ACT[z.action]; })[+pr[1]];
        if (s) askApply(q, s);
      };
    });
  }

  /* ── v0.3.39 (R9L · #273): 右上 「AI 相談」 = 画面全体の質問 (カードと関係ない質問 · 改善依頼) ──
     会話 = 'global:{担当者}' (カードの会話と混ざらない) · 質問 = 今までと同じ {base}/ask/{日付}/{ask_id}.json (scope 'global') ·
     答えに 「改善依頼の案」 があれば 「この内容で依頼」 / 「やめる」 → _actions improve_request (エンジンは受付だけ) ·
     「依頼一覧」 = エンジン _data/requests.json (見るだけ · 状態はリナイ · トールが変える) */
  var GASK_QUICK = ['メールが来ているのに写真がない', 'このメールが保留なのはなぜ？', '今日の FAX は正常？'];
  function gaskOn() { return askOn() && !!(C01.ASK && C01.ASK.global); }
  function gaskKey() { return 'global:' + ((S.me && S.me.email) || ''); }
  function gaskBox() {
    var el = $('c01-gask');
    if (!el) {
      el = document.createElement('div');
      el.id = 'c01-gask';
      ($('app') || document.body).appendChild(el);
    }
    return el;
  }
  function gaskThread() {
    var k = gaskKey();
    return (S.asks || []).filter(function (x) { return x.ask && x.ask.card && x.ask.card.key === k; })
      .sort(function (a, b) { return String(a.ask.at) < String(b.ask.at) ? -1 : 1; });
  }
  function gaskToggle(on) {
    S.gDr = !!on;
    if (S.gDr) S.askDr = false;                                    /* カードのドロアーと 同時に開かない (右横は 1 つ) */
    render();
    if (S.gDr && S.gTab !== 'reqs') { var inp = $('gask-in'); if (inp) inp.focus(); }
  }
  /* 依頼を送ったか (エンジンが受け付けた No · 送信中) — _actions improve_request の value.ask_id · requests.json の ask_id */
  function impState(aid) {
    var it = ((S.reqs && S.reqs.items) || []).filter(function (x) { return x.ask_id === aid; })[0];
    if (it) return { no: it.no, status: it.status };
    var sent = (S.actions || []).concat(S.mine || []).some(function (x) {
      var a = x.action || x;
      return a.action === 'improve_request' && a.value && a.value.ask_id === aid;
    });
    if (sent) return { sent: true };
    if (urgOn() && reqSent(aid) && reqSent(aid).action === 'urgent_request') return { urg: true };     /* v0.3.57 (R11F): 急ぎ（今日中）で依頼した */
    return S.impDrop && S.impDrop[aid] ? { dropped: true } : null;
  }
  function impBox(a, r) {
    var im = r.improve;
    if (!im) return '';
    var st = impState(a.ask_id);
    var h = '<div class="c01-imp"><div class="k">改善依頼の案</div><div class="ttl">' + esc(im.title || '') + '</div>' +
      '<div class="t2">' + esc(im.summary || '') + '</div>' + (im.cause ? '<div class="t2">推定原因: ' + esc(im.cause) + '</div>' : '') +
      ((im.mail_ids || []).length || (im.ivs || []).length ? '<div class="t2 mono">' + esc([(im.mail_ids || []).length ? 'mail ' + im.mail_ids.join(', ') : '',
        (im.ivs || []).length ? 'IV ' + im.ivs.join(', ') : ''].filter(Boolean).join(' · ')) + '</div>' : '');
    if (st && st.no) h += '<div class="c01-imp-ok">依頼を受け付けました（No.' + esc(String(st.no)) + '） · ' + esc(st.status || '') + '</div>';
    else if (st && st.sent) h += '<div class="c01-imp-ok">依頼を送りました（受付番号は まもなく）</div>';
    else if (st && st.urg) h += '<div class="c01-imp-ok">急ぎ（今日中）で依頼しました · 依頼一覧</div>';
    else if (st && st.dropped) h += '<div class="t2">依頼しませんでした</div>';
    else if (urgOn()) h += '<div class="c01-imp-b"><button class="c01-btn-ghost2" data-impsend="' + esc(a.ask_id) + '">一般で依頼（1日以上）</button>' +
      '<button class="c01-btn-ghost2 c01-urg" data-impurg="' + esc(a.ask_id) + '">急ぎで依頼（今日中）</button>' +
      '<button class="c01-btn-sub" data-impdrop="' + esc(a.ask_id) + '">やめる</button></div>';     /* v0.3.57 (R11F · #317): 一般 / 急ぎ */
    else h += '<div class="c01-imp-b"><button class="c01-btn-ghost2" data-impsend="' + esc(a.ask_id) + '">この内容で依頼</button>' +
      '<button class="c01-btn-sub" data-impdrop="' + esc(a.ask_id) + '">やめる</button></div>';
    return h + '</div>';
  }
  /* v0.3.57 (R11F · #317): 急ぎ（今日中）の依頼 = _actions urgent_request — 送った記録から 行を作る (状態 = 受付 · 送信中)
     v0.3.59 (R11J · #317): エンジンが requests.json に 急ぎ の行 (kind urgent · 状態 受付 → 対応中 → 反映済 / 対応しない) を出していれば その行を使う
     (同じ action_id の 送った記録の行は出さない) · 出していなければ 今まで通り */
  function urgEngine() {
    return ((S.reqs && S.reqs.items) || []).filter(function (x) { return x.kind === 'urgent'; });
  }
  function urgRows() {
    if (!urgOn()) return [];
    var out = [], seen = {};
    urgEngine().forEach(function (x) { if (x.action_id) seen[x.action_id] = 1; });
    (S.actions || []).concat(S.mine || []).forEach(function (x) {
      var a = x.action || x;
      if (a.action !== 'urgent_request' || seen[a.action_id]) return;
      seen[a.action_id] = 1;
      var v = a.value || {};
      out.push({ urg: true, no: '急', at: a.at, by: a.by, by_name: v.by_name, title: String(v.question || '').slice(0, 120) + (a.iv ? ' (' + a.iv + ')' : ''),
        status: x.pending ? '送信中' : '受付', plan: '今日中に対応' });
    });
    return out.sort(function (p, q) { return String(p.at) < String(q.at) ? 1 : -1; });
  }
  function reqsHtml() {
    var all = (S.reqs && S.reqs.items) || null;
    if (all) all = all.map(function (x) { return x.kind === 'urgent' ? Object.assign({ urg: true }, x) : x; });     /* v0.3.59 (R11J): エンジンの 急ぎ 行 */
    if (urgOn() && urgRows().length) all = urgRows().concat(all || []);
    if (!all) return '<p class="t2 c01-ask-empty">依頼一覧はまだありません（エンジンの一覧なし）。</p>';
    var me = ((S.me && S.me.email) || '').toLowerCase();
    var mine = S.gReqAll ? all : all.filter(function (x) { return String(x.by || '').toLowerCase() === me; });
    var h = '<div class="c01-reqsw"><button class="c01-chip' + (S.gReqAll ? '' : ' on') + '" data-reqall="0">自分の依頼</button>' +
      '<button class="c01-chip' + (S.gReqAll ? ' on' : '') + '" data-reqall="1">全体</button></div>';
    if (!mine.length) return h + '<p class="t2 c01-ask-empty">依頼はまだありません。</p>';
    var kd = urgOn();                                              /* v0.3.57 (R11F): 区分 (一般 · 急ぎ) — 切 = 今までの表 */
    return h + '<table class="c01-reqs"><thead><tr><th>No</th>' + (kd ? '<th>区分</th>' : '') + '<th>日付</th><th>内容</th><th>状態</th></tr></thead><tbody>' + mine.map(function (x) {
      return '<tr' + (x.urg ? ' class="c01-requrg"' : '') + '><td class="mono">' + esc(String(x.no)) + '</td>' +
        (kd ? '<td>' + (x.urg ? '<span class="c01-reqkd urg" title="今日中に対応">急ぎ</span>' : '<span class="c01-reqkd" title="1日以上">一般</span>') + '</td>' : '') +
        '<td class="mono">' + esc(String(x.at || '').slice(5, 16).replace('T', ' ')) + '</td>' +
        '<td>' + (x.source === 'auto' ? '<span class="c01-trialtag c01-auto" title="AI 相談で解決できなかった質問を 自動で受け付けました">自動</span> ' : '') +
        esc(x.title || '') + (S.gReqAll && x.by_name ? ' <span class="t2">(' + esc(x.by_name) + ')</span>' : '') +
        (x.memo ? '<div class="t2">' + esc(x.memo) + '</div>' : '') + '</td>' +
        '<td><span class="c01-reqst s-' + esc(x.status || '') + '">' + esc(x.status || '') + '</span><div class="t2">' + esc(x.plan || '') + '</div></td></tr>';
    }).join('') + '</tbody></table>';
  }
  function gaskDrawer() {
    var th = gaskThread(), tab = S.gTab === 'reqs' ? 'reqs' : 'chat';
    var h = '<aside class="c01-askdr c01-gdr" id="gask-box" role="complementary" aria-label="AI 相談（全体）">' +
      '<div class="c01-askdr-h"><div><b>AI 相談（全体）</b>' + manQ('5-2', '全体の AI 相談') + (C01.ASK.trial ? ' <span class="c01-trialtag">試験表示</span>' : '') +
      '<span class="t2">カードと関係ない質問 · 「来ているのに出ない」 などの改善依頼</span></div>' +
      '<button type="button" class="c01-x" id="gask-close" title="閉じる (Esc)" aria-label="閉じる">✕</button></div>' +
      '<div class="c01-gtabs"><button class="c01-tab' + (tab === 'chat' ? ' on' : '') + '" data-gtab="chat">相談</button>' +
      '<button class="c01-tab' + (tab === 'reqs' ? ' on' : '') + '" data-gtab="reqs">依頼一覧</button>' + manQ(tab === 'reqs' ? '5-4' : '4-1', tab === 'reqs' ? '依頼一覧' : '急ぎの修正') + '</div>';
    if (tab === 'reqs') return h + '<div class="c01-ask-log">' + reqsHtml() + '</div><p class="c01-powered">✦ Powered by LEENAI Automation System</p></aside>';
    h += '<div class="c01-ask-log">' + (th.length ? '' : '<p class="t2 c01-ask-empty">画面全体についての質問はまだありません。例: 「〇〇 から BKG △△ のメールが来ているのに写真がない」。AI がメール · ブッキングを調べて 原因を答えます (データは変えません)。</p>') + th.map(function (x) {
      var a = x.ask, r = x.reply;
      var who = esc(a.by_name || a.by || '') + ' · ' + esc(String(a.at || '').slice(11, 16));
      var body = '<div class="c01-ask-q"><span class="t2">' + who + '</span> ' + esc(a.question) + '</div>';
      if (!r) return body + '<div class="c01-ask-a wait">回答待ち…</div>';
      return body + '<div class="c01-ask-a"><div class="c01-ask-txt">' + esc(manAnswer(r)) + '</div>' + manRefs(r) +
        (r.approval_request ? '<div class="c01-ask-apr">管理者の承認依頼として記録しました: ' + esc(r.approval_request) + '</div>' : '') + impBox(a, r) + propBox(a, r, null) + (r.improve || propList(r).length ? '' : reqBox(a, r)) + fbBox(a, r) + '</div>';
    }).join('') + '</div>';
    h += '<div class="c01-askdr-f"><div class="c01-ask-quick">' + GASK_QUICK.map(function (t, i) { return '<button class="c01-chip" data-gaskq="' + i + '">' + esc(t) + '</button>'; }).join('') + '</div>';
    h += '<div class="c01-ask-in"><textarea id="gask-in" rows="2" placeholder="質問を入力 (日本語 · 한국어) — Enter で送信 · Shift+Enter で改行" aria-label="AI への質問（全体）">' + esc(S.gDraft || '') + '</textarea>' +
      '<button id="gask-send" class="c01-btn-ghost2">送信</button></div><p class="c01-powered">✦ Powered by LEENAI Automation System</p></div></aside>';
    return h;
  }
  function gaskSend(text) {
    text = String(text || '').trim();
    if (!text) return;
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    var a = { schema_version: 1, ask_id: askId(), at: jstNow(), by: S.me.email, by_name: S.me.name || '', lang: /[가-힣]/.test(text) ? 'ko' : 'ja',
      question: text.slice(0, 1000), scope: 'global', card: { key: gaskKey(), kind: 'global', queue_id: null, iv: null, ct: null, open: {} } };
    S.asks.push({ ask: a, reply: null, local: true });
    S.gDraft = '';
    render();
    S.src.writeAsk(a).then(function () { askSchedule(); }).catch(function (e) {
      S.asks = S.asks.filter(function (x) { return x.ask.ask_id !== a.ask_id; });
      toast('送信できませんでした: ' + e.message, 'error'); render();
    });
  }
  function impSend(aid) {
    var x = (S.asks || []).filter(function (y) { return y.ask.ask_id === aid; })[0];
    var im = x && x.reply && x.reply.improve;
    if (!im) return;
    if (!S.me || !S.me.email) { toast('担当者を選んでください', 'warn'); return; }
    if (impState(aid)) return;                                     /* 2 回押し = 1 件 */
    var v = { ask_id: aid, question: String(x.ask.question || '').slice(0, 1000), title: String(im.title || '').slice(0, 200),
      summary: String(im.summary || '').slice(0, 1200), cause: im.cause ? String(im.cause).slice(0, 600) : null,
      mail_ids: (im.mail_ids || []).filter(function (n) { return typeof n === 'number'; }).slice(0, 20),
      ivs: (im.ivs || []).map(String).slice(0, 20), bkgs: (im.bkgs || []).map(String).slice(0, 20), by_name: S.me.name || null };
    var a = mkAction('improve_request', { value: v });
    S.impWait = S.impWait || {};
    S.impWait[aid] = 1;
    writeAction(a).then(function () { toast('依頼を送りました（受付番号は まもなく）', 'success'); }).catch(function () { delete S.impWait[aid]; });
  }
  /* エンジンが受け付けた (requests.json に ask_id が出た) = トースト 「依頼を受け付けました（No.xx）」 (1 回だけ) */
  function impToasts() {
    if (!S.impWait) return;
    Object.keys(S.impWait).forEach(function (aid) {
      var st = impState(aid);
      if (st && st.no) { delete S.impWait[aid]; toast('依頼を受け付けました（No.' + st.no + '）', 'success'); }
    });
  }
  function gaskBind() {
    var box = $('gask-box');
    if (!box) return;
    if ($('gask-close')) $('gask-close').onclick = function () { gaskToggle(false); };
    box.querySelectorAll('[data-gtab]').forEach(function (el) { el.onclick = function () { S.gTab = el.getAttribute('data-gtab'); render(); }; });
    box.querySelectorAll('[data-reqall]').forEach(function (el) { el.onclick = function () { S.gReqAll = el.getAttribute('data-reqall') === '1'; render(); }; });
    var lg = box.querySelector('.c01-ask-log'), n = gaskThread().length + (S.gTab === 'reqs' ? 1000 : 0);
    if (lg && S.gLogN !== n) { S.gLogN = n; lg.scrollTop = S.gTab === 'reqs' ? 0 : lg.scrollHeight; }
    var inp = $('gask-in');
    if (inp) {
      askInBind(inp, 'g', function () { S.gDraft = inp.value; }, function () { gaskSend(inp.value); }, function () { return S.gDraft; });
    }
    if ($('gask-send')) $('gask-send').onclick = function () { gaskSend(inp && inp.value); askInSent(inp, function () { return S.gDraft; }); };
    box.querySelectorAll('[data-gaskq]').forEach(function (el) { el.onclick = function () { S.gDraft = GASK_QUICK[+el.getAttribute('data-gaskq')] + ' : '; S.askCaret = S.askCaret || {}; S.askCaret.g = [S.gDraft.length, S.gDraft.length]; render(); var i2 = $('gask-in'); if (i2) i2.focus(); }; });
    box.querySelectorAll('[data-impsend]').forEach(function (el) { el.onclick = function () { impSend(el.getAttribute('data-impsend')); }; });
    propBind(box, null);                                           /* v0.3.46 (R9X Part 0 · 2) */
    fixBind(box, null);                                            /* v0.3.57 (R11F): 急ぎで依頼 · 改善依頼（一般） */
    box.querySelectorAll('[data-impurg]').forEach(function (el) { el.onclick = function () { urgSend(el.getAttribute('data-impurg')); }; });
    box.querySelectorAll('[data-impdrop]').forEach(function (el) {
      el.onclick = function () { S.impDrop = S.impDrop || {}; S.impDrop[el.getAttribute('data-impdrop')] = 1; render(); };
    });
  }
  function renderGask() {
    var el = gaskBox();
    var on = gaskOn() && S.gDr;
    document.body.classList.toggle('c01-gdr-on', !!on);           /* 本文の右に 余白 = ドロアーが カード · 原本 · 表を隠さない */
    if (!on) { if (el.innerHTML) el.innerHTML = ''; return; }
    setHtml(el, gaskDrawer(), 6);
    gaskBind();
  }
  C01.gask = { key: gaskKey, thread: gaskThread, imp: impState };

  /* ── v0.3.46 (R9W Part 1-2 · #290): 実況表の行の 「AIに相談」 — カードの無い行 (確認済 → 再確認 に戻した行 など) も 行の会話 (カードと同じ c:{container_id}) ── */
  function rowAskOn() { return askOn() && !!(C01.ASK && C01.ASK.rowAsk); }
  function rowAskQ() {
    var x = S.rowAsk;
    return x ? { queue_id: null, kind: '行', iv_no: x.iv_no, ct: x.ct, container_id: x.container_id, field: null, files: [] } : null;
  }
  function renderRowAsk() {
    var el = $('c01-rask');
    if (!el) { el = document.createElement('div'); el.id = 'c01-rask'; ($('app') || document.body).appendChild(el); }
    var on = rowAskOn() && S.rowAsk && S.view !== 'input' && !S.gDr;
    document.body.classList.toggle('c01-rdr-on', !!on);
    if (!on) { if (el.innerHTML) el.innerHTML = ''; return; }
    var q = rowAskQ();
    setHtml(el, askDrawer(q).replace('class="c01-askdr"', 'class="c01-askdr c01-gdr c01-rdr"'), 6);
    askBind(q);
  }

  /* ── _actions 書き込み (設計 §5 の形) ── */
  function mkAction(action, f) {
    var a = { schema_version: 1, action_id: actionId(), action: action, iv: f.iv == null ? null : f.iv, ct: f.ct == null ? null : f.ct,
      field: f.field == null ? null : f.field, value: f.value === undefined ? null : f.value, source: f.source == null ? null : f.source,
      by: S.me.email, at: jstNow(), queue_id: f.queue_id || null };
    if (f.override) a.override = [f.override];                 /* #109 ③ CT_CHECKDIGIT_OVERRIDE */
    if (f.mode) a.mode = f.mode;                               /* v0.3.23 (R7W Part A): 'edit' = 人の値があっても新しい値 (エンジン actions_value_edit) */
    var po = S.propOrigin;                                     /* v0.3.46 (R9X Part 0): AI の提案から開いた操作 = 記録に origin (誰が押したかは by のまま) */
    if (po && po.action === action && Date.now() < po.until) {
      a.origin = { kind: 'ai_proposal', ask_id: po.ask_id, key: po.key };
      S.propDone = S.propDone || {};
      S.propDone[po.key] = 1;
      S.propOrigin = null;
    }
    return a;
  }
  function writeAction(a) {
    S.mine.push({ action: a, pending: true });          /* 本人の画面はすぐ反映 (決定 #100) */
    render();
    return S.src.writeAction(a).then(function () { return a; }).catch(function (e) {
      S.mine = S.mine.filter(function (x) { return x.action.action_id !== a.action_id; });
      toast('保存できませんでした: ' + e.message, 'error');
      render();
      throw e;
    });
  }

  /* ── 読み込み · 30 秒ごとの更新 ── */
  /* v0.3.24 (R7X Part E · 형님 17:4x): 写真の一覧 — 読めなかった時は 前の一覧をそのまま (前は空にして 「0枚」 が一瞬出た) · 失敗コードはコンソール ·
     エンジンの指紋 (iv.photos_sig) が前と同じ IV は読まない (30 秒ごとの GET ≈ 0) */
  S.photoSig = {}; S.photoStat = { get: 0, fail: 0, codes: {} };
  S.fxc = {};                                                      /* v0.3.46 (R9X Part 00-2): FAX 値の確認の選択 (queue_id → CT|項目 → {pick, val}) */
  function loadPhotos(iv, sig) {
    S.photoStat.get++;
    return S.src.getJson('photos/' + iv + '.json').then(function (p) { S.photos[iv] = p; if (sig !== undefined) S.photoSig[iv] = sig; }).catch(function (e) {
      S.photoStat.fail++;
      var code = String((e && (e.status || e.message)) || 'error');
      S.photoStat.codes[code] = (S.photoStat.codes[code] || 0) + 1;
      if (window.console && console.warn) console.warn('[C01] 写真一覧を読めませんでした (前の一覧のまま):', iv, code);
      if (!S.photos[iv]) S.photos[iv] = { containers: [], unassigned: [], docs: [], _failed: true };
    });
  }
  function loadAll() {
    return Promise.all([S.src.getJson('jikkyou.json'), S.src.getJson('queue.json').catch(function () { return { items: [] }; }),
      S.src.getJson('remind.json').catch(function () { return null; }), S.src.getJson('meta.json').catch(function () { return null; })]).then(function (r) {
      S.jik = r[0]; S.queue = r[1]; S.remind = r[2]; S.meta = r[3]; S.lastLoad = new Date();
      /* v0.3.44 (R9U Part 1-1): 周期の時刻 heartbeat.json = エンジンが書くと言った時 (meta.heartbeat) だけ読む (古いエンジン · 切 = 読まない = 404 なし · 遅延の帯なし) */
      var hbP = (S.meta && S.meta.heartbeat) ? S.src.getJson(S.meta.heartbeat).then(function (x) { S.hb = x; }).catch(function () { S.hb = null; }) : (S.hb = null);
      var seen = {};
      /* v0.3.33 (R8Z Part B): 業者登録 の一覧 = エンジン packers.json — 送信元のある 業者・IV 未定 カードがある時だけ読む (無いエンジンに 404 を出さない) */
      var needPk = regSenderOn() && ((S.queue && S.queue.items) || []).some(function (q) { return q.kind === HOLD && q.mail_info && q.mail_info.from; });
      var pkP = needPk ? S.src.getJson('packers.json').then(function (x) { S.packers = x; }).catch(function () { S.packers = null; }) : null;
      /* v0.3.39 (R9L · #273): 依頼一覧 = エンジン requests.json (全体の AI 相談がある時だけ · 無い = 「一覧なし」) */
      var rqP = gaskOn() && !(S.reqsMiss && Date.now() - S.reqsMiss < 300000)            /* 無い (404) = 5 分は読まない */
        ? S.src.getJson('requests.json').then(function (x) { S.reqs = x; S.reqsMiss = 0; }).catch(function () { S.reqs = null; S.reqsMiss = Date.now(); }) : null;
      /* v0.3.40 (R9M Part A · #271): 発信者未登録 = エンジン senders.json (RULES.senderCards の時だけ · 無い (404) = 5 分は読まない) */
      var sdP = sndOn() && !(S.sndMiss && Date.now() - S.sndMiss < 300000)
        ? S.src.getJson('senders.json').then(function (x) {
          S.snd = x; S.sndMiss = 0;
          /* カードがある時だけ 業者の一覧 (packers.json) も読む (上で読まなかった時 · 無いエンジンに 404 を出さない) */
          if (!needPk && regSenderOn() && x && (x.cards || []).length) return S.src.getJson('packers.json').then(function (y) { S.packers = y; }).catch(function () { S.packers = null; });
        }).catch(function () { S.snd = null; S.sndMiss = Date.now(); }) : null;
      return Promise.all([pkP, rqP, sdP, hbP].concat(((S.jik && S.jik.ivs) || []).map(function (iv) {
        if (seen[iv.iv_no]) return null;
        seen[iv.iv_no] = 1;
        var sig = iv.photos_sig;
        if (sig && S.photos[iv.iv_no] && !S.photos[iv.iv_no]._failed && S.photoSig[iv.iv_no] === sig) return null;   /* 指紋が同じ = 読まない */
        return loadPhotos(iv.iv_no, sig || undefined);
      })));
    });
  }
  C01.photoStat = function () { return S.photoStat; };
  function poll() {
    var t = (S.info && S.info.today) || new Date().toISOString().slice(0, 10);
    var days = [addDays(t, -1), t];
    var nowDay = jstNow().slice(0, 10);
    if (days.indexOf(nowDay) < 0) days.push(nowDay);
    if (askOn()) loadAsks(days);                       /* v0.3.25 (R7Z Part A): AI 相談 (失敗しても他は続ける) */
    return S.src.listActions(days).then(function (items) {
      S.actions = items;
      var ids = {};
      items.forEach(function (x) { ids[x.action.action_id] = 1; });
      S.mine = S.mine.filter(function (x) { return !ids[x.action.action_id]; });
      S.lastPoll = new Date();
    }).catch(function () { /* 読めない時は次回 */ });
  }
  /* v0.3.15 (R7N Part F): 30 秒ごとの更新 — データ (実況表 · queue · 催促 · meta · 写真 · _actions) が変わらなければ 描き直さない (「最終更新」 の時刻だけ)。
     入力中 (入力欄にカーソル · 書きかけの値 · ✎ 修正中 · 選んだ候補) なら 描き直しを後に回す (入力欄から出た時 · 次の更新で)。
     描き直す時も 変わった行 · 欄だけ差し替え (setHtml) — スクロール位置 · 開いたカード · 入力中の値はそのまま */
  function dataSig() {
    try {
      return JSON.stringify([S.jik, S.queue, S.remind, S.meta, S.hb, S.photos, (S.actions || []).map(function (x) { return (x.action || x).action_id; }).sort()]);
    } catch (e) { return String(Date.now()); }
  }
  function updateStamp() {
    var el = $('c01-upd');
    if (el && S.lastLoad) el.textContent = S.lastLoad.toTimeString().slice(0, 5);
  }
  function typingNow() {
    var a = document.activeElement;
    if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || /^(checkbox|radio|button)$/i.test(a.type || '')) return false;
    if ((a.id === 'ask-in' || a.id === 'gask-in') && !a.value) return false;     /* v0.3.36 (R9F · #267): 空の質問欄に カーソルがあるだけ = 答えを待っている (描き直してよい) */
    return !!(a.closest && a.closest('#c01-main, #c01-panel, #c01-gask'));
  }
  function unsavedNow() {
    if (S.qedit) return true;
    if (S.sel && (String(S.panelInput || '').trim() || Object.keys(S.picks || {}).length)) return true;
    if (S.view !== 'input' || !S.qsel) return false;
    var ov = overlay();
    var cd = cardOf(S.cards, S.qsel);
    var its = cd ? cd.items : qItems().filter(function (y) { return y.queue_id === S.qsel; });
    return its.some(function (y) {
      if (queueState(y, ov).done) return false;
      var v = S.qvals[y.queue_id];
      if (v && v._auto) return false;                         /* v0.3.18: TOOL が選んでおいただけ (人の入力ではない) */
      return S.qchoice[y.queue_id] !== undefined || !!(v && Object.keys(v).some(function (k) { return k !== '_src' && String(v[k] == null ? '' : v[k]).trim(); }));
    });
  }
  function busy() { return typingNow() || unsavedNow(); }
  function tick() {
    /* v0.3.105 (R12Y137U1): 前の更新がまだ終わっていない (混雑で自動やり直し中など) = 同時には読まない · 終わったら もう 1 回だけ (変更を取りこぼさない) ·
       2 分を超えて終わらない更新 (通信が止まった) は 待たずに 新しく始める */
    if (S.ticking && Date.now() - S.ticking < 120000) { S.tickAgain = true; return S.tickWait || Promise.resolve(); }
    S.ticking = Date.now();
    S.tickAgain = false;
    var end = function () { S.ticking = 0; if (S.tickAgain) { S.tickAgain = false; return tick(); } };
    S.tickWait = Promise.all([poll(), loadAll().catch(function () {})]).then(function () {
      var sg = dataSig();
      if (sg !== S.sig) { S.sig = sg; S.dirty = true; }
      updateStamp();
      renderAlert();                             /* v0.3.44: 時間がたてば 遅延 になる (データが同じでも) */
      if (!S.dirty) return;                      /* 変わっていない = 描き直さない */
      if (busy()) { S.held = (S.held || 0) + 1; return; }    /* 入力中 = 後で */
      render({ auto: true });
    }).then(end, end);
    return S.tickWait;
  }
  /* v0.3.105 (R12Y137U1): SharePoint が混雑 (429 · 503) で 自動でやり直している間の 帯 (source.js の c01-busy) */
  window.addEventListener('c01-busy', function (ev) {
    var on = !!(ev && ev.detail && ev.detail.on), el = $('c01-busy');
    if (!el && on) {
      el = document.createElement('div');
      el.id = 'c01-busy';
      el.className = 'c01-busy';
      el.setAttribute('role', 'status');
      el.textContent = '一時的に混雑しています。自動で再読み込みします';
      document.body.appendChild(el);
    }
    if (el) el.hidden = !on;
  });
  document.addEventListener('focusout', function () {
    setTimeout(function () { if (S.dirty && S.jik && !busy()) render({ auto: true }); }, 0);
  });

  function render(opt) {
    if (!S.jik) return;
    var auto = !!(opt && opt.auto);
    S.dirty = false;
    var keep = {};
    ['jikkyou-wrap'].forEach(function (id) { var e = $(id); if (e) keep[id] = [e, e.scrollTop, e.scrollLeft]; });
    var lst = document.querySelector('.c01-items'), ob = document.querySelector('.c01-orig-b');
    var lstY = lst ? lst.scrollTop : 0, obY = ob ? ob.scrollTop : 0, obX = ob ? ob.scrollLeft : 0;
    var wy = window.scrollY || 0, view0 = S.lastView;
    renderAlert();                                                 /* v0.3.44 (R9U Part 1-1) */
    renderNav();
    if (S.view === 'main') renderMain(); else { $('c01-panel').hidden = true; renderInput(); }
    renderGask();                                                  /* v0.3.39 (R9L · #273): 右上 「AI 相談」 (全体) — どの画面でも */
    renderRowAsk();                                                /* v0.3.46 (R9W Part 1-2): 実況表の行の AI 相談 */
    impToasts();
    fixReflect();                                                  /* v0.3.57 (R11F): 修正が反映 = その行を 1 回強調 */
    /* 差し替えで箱が新しくなった時も 同じ画面ならスクロール位置を戻す */
    if (view0 === S.view) {
      Object.keys(keep).forEach(function (id) { var e = $(id); if (e && e !== keep[id][0]) { e.scrollTop = keep[id][1]; e.scrollLeft = keep[id][2]; } });
      var l2 = document.querySelector('.c01-items'), o2 = document.querySelector('.c01-orig-b');
      if (lst && l2 && l2 !== lst) l2.scrollTop = lstY;
      if (ob && o2 && o2 !== ob) { o2.scrollTop = obY; o2.scrollLeft = obX; }
      if ((window.scrollY || 0) !== wy) window.scrollTo(window.scrollX || 0, wy);
    }
    S.lastView = S.view;
    if (!(auto && S.lb)) renderLightbox();                /* 自動更新では 開いている写真を描き直さない */
    S.renders = (S.renders || 0) + 1;
    document.body.setAttribute('data-c01-ready', '1');
  }

  /* ── 開始 ── */
  function start(src) {
    S.src = src;
    return src.init().then(function (info) {
      S.info = info;
      return src.getStaff().then(function (s) { S.staff = s; }).catch(function () { S.staff = null; });
    }).then(function () {
      var saved = null;
      try { saved = localStorage.getItem('c01_local_me'); } catch (e) { /* なし */ }
      var s = staffList().filter(function (x) { return x.code === saved; })[0];
      S.me = s ? { code: s.code, name: s.name || s.code, email: s.email } : null;
      if (typeof src.me === 'function') S.me = src.me(S.staff);          /* graph: ログインした人 (選ばない) */
      S.port = S.me ? 'mine' : 'all';
      S.ports = [];
      loadPorts();                                                        /* v0.3.7: 記憶した 担当港 の組み合わせ (なければ既定) */
      updateUserChip();
      return loadAll();
    }).then(poll).then(function () {
      S.sig = dataSig();
      render();
      if (S.timer) clearInterval(S.timer);
      S.timer = setInterval(tick, C01.SOURCE.pollMs);
      if (C01.clearance && graphMode()) C01.clearance.start();          /* v0.3.83 (R12Y55 · #401): 通関依頼済 の記録 (開いた時 · 10 分ごと · エンジン meta.clearance がある時だけ) */
    }).catch(function (e) {
      /* v0.3.105 (R12Y137U1): 「フォルダを選んでください」 = ローカルのフォルダで開いた時だけ (SharePoint = 混雑で 3 回やり直しても だめな時 · 再読み込みの案内) */
      var local = !(C01.sources && C01.sources.Graph && src instanceof C01.sources.Graph);
      $('c01-main').innerHTML = '<div class="c01-fatal"><b>データを読めませんでした</b><p>' + esc(e.message) + '</p><p>' +
        (local ? '_data フォルダ (jikkyou.json · queue.json) があるフォルダを選んでください。' : 'しばらく待ってから ページを再読み込みしてください。') + '</p></div>';
    });
  }
  /* v0.3.63 (決定 #359): 通関書類送付 (js/customs.js) が使う内部の関数 — 画面の部品 · 記録の書き方は 他のボタンと同じ */
  function customsApi() {
    return { S: S, esc: esc, md: md, toast: toast, showModal: showModal, closeModal: closeModal, writeAction: writeAction, mkAction: mkAction,
      ivById: ivById, jstNow: jstNow, render: render, staffName: staffName, graphMode: graphMode, compassRecords: compassRecords, todayJst: todayJst, openTab: openTab,
      isAdmin: isAdmin, manRefs: manRefs, editQid: editQid, humanOf: function (r, iv) { return statusOf(r, iv, overlay()).human; }, nowHm: function () { return C01.PERMIT && C01.PERMIT.nowHm ? C01.PERMIT.nowHm() : jstNow().slice(11, 16); } };   /* isAdmin · nowHm = v0.3.89 (R12Y68) */   /* todayJst · openTab = v0.3.88 (R12Y67) */   /* compassRecords = v0.3.65 (#361) */
  }
  C01.app = { _api: customsApi, start: start, render: render, tick: tick, poll: poll, photoTabName: photoTabName, busy: busy, _rot: rotMap, ctDupWarn: ctDupWarn, _compassInput: function (ivNo) { var iv = ivById(ivNo); return iv ? compassInput(iv) : null; } };
})();
