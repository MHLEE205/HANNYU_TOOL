# ✦ Powered by LEENAI Automation System — v0.3.121 (R12Y191U11) 国内販売 下書きで保存 — 3 MB 넘는 사진 zip = SharePoint 링크 · 새 판 알림
"""v0.3.120 뒤에도 L IV 2건 (zip 3.2 MB · 5.4 MB) 下書き 실패 → Outlook 3 MB 넘는 첨부 (업로드 세션) 길은 실전 성공 기록 0 →
2.9 MB 까지만 첨부 · 넘으면 통관과 같은 SharePoint 링크 (실적 있음).
확인 (Playwright · js 만 읽음 · 실제 메일 · SharePoint 호출 0 · 가명):
 U1 linkOverBytes = min(linkOverMB, attachMaxMB) · attachMaxMB 0 = 지금까지 (20 MB)
 U2 본문 「写真を添付」 → 「写真は下記リンク」 (직원이 고친 본문 = 그대로)
 U3 source.js domesticSend: 2.8 MB = POST 1 회 · 3.0 MB = 업로드 세션 · 업로드 실패 = 「途中の下書き … 削除」 문구 · send 0
 U4 새 판 알림 줄: 공개 판 ≠ 화면 판 = 빨간 줄 · 같으면 없음
 U5 (R12Y132U2 하네스 · 실제 화면) 下書きで保存 · zip 이 상한보다 큼 = 첨부 xlsx 1 개 · 링크 1 개 (PHOTO.zip · 7 日) · 본문 「下記リンク」 · 기록 share
사용: python tests/test_domestic_r12y191u11.py [--engine 엔진 레포]"""
import argparse
import shutil
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": []}
ENGINE = [r"C:\LEENAI_C01_V2\engine"]
ME = "staff_a@example.invalid"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def u5(br):
    sys.path.insert(0, str(TOOL / "tests"))
    import test_domestic_r12y132u2 as H  # noqa: E402
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        ok("U5 fixtures 있음", False, "python tools/make_test_data.py 먼저")
        return
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y191u11_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(src, root)
    H.prep(root, "on")
    port, srv = H.serve(root, adir)
    try:
        page = H.open_page(br, port)
        page.evaluate("""() => { window.__share = [];
            C01.app._api().S.src.customsShareUpload = (iv, stamp, zips, exp) => { window.__share.push({iv: iv, n: zips.length, name: zips[0].name, len: zips[0].bytes.length});
              return Promise.resolve([{name: 'PHOTO.zip', item_id: 'I', path: '_customs_share/' + iv + '/' + stamp + '/PHOTO.zip', size: zips[0].bytes.length, n: zips[0].n, url: 'https://sp.example.invalid/l', expires: exp, perm_id: 'P'}]); }; }""")
        H.opened(page)
        b0 = page.locator("#c01-modal [data-dbody]").input_value()
        # 窓を開いた時の見積もり = 添付 (本文 「写真を添付」) → 実際の zip が上限より大きい (放射線の大きさ不明と同じ形) を 上限を小さくして再現
        page.evaluate("() => { C01.DOMESTIC.attachMaxMB = 0.00001; }")
        page.click("#c01-modal [data-ddraft]")
        page.wait_for_function("() => window.__sent.length === 1", timeout=20000)
        m = page.evaluate("() => { const m = window.__sent[0]; return {files: m.files.map(f => f.name), html: m.html, draft: m.draftOnly, share: window.__share}; }")
        ok("U5 상한 넘음 = 첨부 xlsx 1 개만 · SharePoint 에 PHOTO.zip 1 개", len(m["files"]) == 1 and m["files"][0].endswith(".xlsx") and len(m["share"]) == 1 and m["share"][0]["name"] == "PHOTO.zip"
           and m["share"][0]["len"] > 0 and m["draft"] is True, {k: m[k] for k in ("files", "share", "draft")})
        ok("U5 본문 = 「写真は下記リンクにて」 + 링크 · 「写真を添付」 0 (처음 본문은 添付)", "写真を添付" in b0 and "写真は下記リンクにて" in m["html"] and "写真を添付" not in m["html"]
           and "https://sp.example.invalid/l" in m["html"], m["html"][:300])
        time.sleep(0.8)
        acts = [x for x in H.actions(adir) if x.get("action") == "domestic_sent"]
        v = (acts[0].get("value") or {}) if acts else {}
        ok("U5 기록 domestic_sent = draft · share (PHOTO_V2/_customs_share) · files = xlsx 만", len(acts) == 1 and v.get("draft") is True and (v.get("share") or {}).get("root") == "PHOTO_V2/_customs_share"
           and len(v.get("files") or []) == 1, v.get("files"))
        try:
            sys.path.insert(0, ENGINE[0])
            from engine.output import schema_check as SC  # noqa: E402
            errs = SC.check_obj(acts[0], "action") if acts else ["없음"]
        except Exception as e:  # noqa: BLE001
            errs = ["import " + type(e).__name__]
        ok("U5 기록 = 엔진 스키마 오류 0 (share 포함)", errs == [], errs)
        page.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=ENGINE[0])
    ENGINE[0] = ap.parse_args().engine
    rd = lambda f: (TOOL / "js" / f).read_text(encoding="utf-8")  # noqa: E731
    with sync_playwright() as p:
        br = p.chromium.launch()
        page = br.new_page()
        page.set_content("<html><body></body></html>")
        page.add_script_tag(content="window.LEENAI = {user: {email: '%s'}, SP: {DRIVE_ID: 'X'}};" % ME)
        for f in ("config.js", "zipstore.js", "source.js", "domestic.js", "boot.js"):
            page.add_script_tag(content=rd(f))
        # U1
        u1 = page.evaluate("""() => { const D = C01.domestic, c = C01.DOMESTIC, keep = c.attachMaxMB, out = [];
            out.push(D._linkOverBytes()); c.attachMaxMB = 0; out.push(D._linkOverBytes()); c.attachMaxMB = 50; out.push(D._linkOverBytes()); c.attachMaxMB = keep; return [keep, out]; }""")
        ok("U1 attachMaxMB 2.9 = 2.9 MB 넘으면 링크 · 0 / 50 = linkOverMB (20 MB)", u1[0] == 2.9 and u1[1] == [int(2.9 * 1048576), 20 * 1048576, 20 * 1048576], u1)
        # U2
        u2 = page.evaluate("""() => { const D = C01.domestic;
            const a = D._linkBody('様\\n\\n本件、重量リストおよび写真を添付にて送付いたします。\\n\\nBKG#X');
            const b = D._linkBody('様\\n\\n職員が書いた本文\\n\\nBKG#X'); return [a, b]; }""")
        ok("U2 본문 1 줄 바꿈 (添付 → 下記リンク) · 고친 본문 = 그대로", "写真は下記リンクにて" in u2[0] and "写真を添付" not in u2[0] and u2[1] == "様\n\n職員が書いた本文\n\nBKG#X", u2)
        # U3
        u3 = page.evaluate("""async ([me]) => {
            const mk = (opts) => { const g = new C01.sources.Graph(), log = {calls: [], sends: 0, atts: [], sess: 0, puts: 0};
              g._fetch = (url, o) => { const u = new URL(url), p = decodeURIComponent(u.pathname).replace('/v1.0/', ''), m = (o && o.method) || 'GET'; log.calls.push(m + ' ' + p);
                const J = (st, b) => Promise.resolve(new Response(b == null ? null : JSON.stringify(b), {status: st, headers: {'Content-Type': 'application/json'}}));
                if (m === 'POST' && p === 'me/messages') { log.draft = JSON.parse(o.body); return J(201, {id: 'D1'}); }
                if (m === 'POST' && p === 'me/messages/D1/attachments') { log.atts.push(JSON.parse(o.body).name); return J(201, {id: 'A'}); }
                if (m === 'POST' && p === 'me/messages/D1/attachments/createUploadSession') { log.sess += 1; log.atts.push(JSON.parse(o.body).AttachmentItem.name); return J(201, {uploadUrl: 'https://upload.example.invalid/s'}); }
                if (m === 'GET' && p === 'me/messages/D1' && u.search.indexOf('webLink') >= 0) return J(200, {webLink: 'https://outlook.invalid/w'});
                if (m === 'GET' && p === 'me/messages/D1') return J(200, {subject: log.draft.subject, toRecipients: log.draft.toRecipients, ccRecipients: log.draft.ccRecipients, bccRecipients: [], internetMessageId: '<i>', conversationId: 'C'});
                if (m === 'GET' && p === 'me/messages/D1/attachments') return J(200, {value: log.atts.map(n => ({name: n, isInline: false}))});
                if (m === 'POST' && p === 'me/messages/D1/send') { log.sends += 1; return Promise.resolve(new Response(null, {status: 202})); }
                return J(404, {}); };
              window.fetch = (url, o) => { log.puts += 1; return Promise.resolve(new Response(null, {status: opts.putFail ? 500 : 200})); };
              return [g, log]; };
            const b64n = (n) => btoa(String.fromCharCode.apply(null, new Uint8Array(3))).repeat(Math.ceil(n / 3));
            const bkg = 'TSTB0001';
            const base = (zb) => ({newMail: true, subject: '[搬入リスト＆写真送付_BKG#' + bkg + ']RE: x', html: 'x', to: ['ta@buyer.example.invalid'], cc: [], bkg: bkg, draftOnly: true,
              files: [{name: '重量リスト (' + bkg + ').xlsx', b64: 'QUJD', type: 'x'}, {name: 'PHOTO.zip', b64: b64n(zb), type: 'application/zip'}]});
            const run = async (m, opts) => { const [g, log] = mk(opts || {}); try { const r = await g.domesticSend(m); return {r: !!r, log: log}; } catch (e) { return {e: e.message, log: log}; } };
            const a = await run(base(2800000)), b = await run(base(3000000)), c = await run(base(3000000), {putFail: true});
            return {a: [a.e || 'ok', a.log.sess, a.log.atts.length], b: [b.e || 'ok', b.log.sess, b.log.puts], c: [c.e || 'ok', c.log.sends]}; }""", [ME])
        ok("U3 2.8 MB zip = POST 1 회 (세션 0)", u3["a"] == ["ok", 0, 2], u3["a"])
        ok("U3 3.0 MB zip = 업로드 세션 (2.9 MB 넘음)", u3["b"][0] == "ok" and u3["b"][1] == 1 and u3["b"][2] >= 1, u3["b"])
        ok("U3 업로드 실패 = 「途中の下書き … 削除」 · send 0", "途中の下書き" in u3["c"][0] and "削除" in u3["c"][0] and u3["c"][1] == 0, u3["c"])
        # U4
        u4 = page.evaluate("""() => { const v = C01.TOOL_INFO.version, out = [];
            C01._verShow('9.9.9'); const e = document.getElementById('c01-newver'); out.push(!!e, e ? e.textContent : '');
            C01._verShow(v); out.push(!!document.getElementById('c01-newver')); return [v, out]; }""")
        ok("U4 공개 판 다름 = 빨간 줄 (Ctrl+F5) · 같으면 없음", u4[1][0] is True and "Ctrl+F5" in u4[1][1] and "v9.9.9" in u4[1][1] and ("v" + u4[0]) in u4[1][1] and u4[1][2] is False, u4)
        u5(br)
        br.close()
    n_ok = sum(1 for x in RES["checks"] if x["ok"])
    print(f"{n_ok}/{len(RES['checks'])} OK")
    return 0 if n_ok == len(RES["checks"]) else 1


if __name__ == "__main__":
    sys.exit(main())
