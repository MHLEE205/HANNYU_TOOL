# ✦ Powered by LEENAI Automation System — v0.3.95 (R12Y84U12 · #444 · #445) 통관 송부 S/I Excel 첨부 (LOTOS TOKYO 만 · 항상) 시험
"""Playwright · 가명 fixtures · 가짜 Graph · 가짜 D-03 (SheetJS = D-03 과 같은 CDN 0.18.5) — 실제 메일 · SharePoint · COMPASS 호출 0. 확인:
 X1 LOTOS (표 si_excel ["TOKYO"]) + IV POL TOKYO = 확인 창 「S/I Excel 添付: {IV}_SI.xlsx」 · 送信 확인 글에 한 줄 · 첨부 2 (PDF + xlsx) · 다시 읽기 = 우리 목록과 같음 ·
    send 1 · xlsx = 시트 1 「SI」 · 항목 = 목록 · _actions customs_sent si_excel.file
 X2 下書きで保存 = 첨부 2 · send 0 · customs_draft si_excel.file
 X3 LOTOS 다른 지점 (POL KOBE) = Excel 없음 · 첨부 1
 X4 다른 통관업자 (si_excel 칸 없음) = Excel 없음 · 첨부 1
 X5 Excel 못 만듦 (S/I 값 못 읽음) = 노랑 「S/I Excel を作れませんでした — PDF だけ送ります」 · 송부는 됨 (PDF 만) · 기록 si_excel.error
 X6 금지 낱말 (UNIT PRICE · US$ · ETA …) = 첨부 안 함 + 노랑 · S/I PORT OF LOADING 이 TOKYO 아님 = 첨부 안 함
 X7 check() 단위: 시트 2 · 목록에 없는 항목 · 표 뒤 남는 줄 · 결합 = 거부 / 바른 꼴 = 통과
 X8 설정 siExcel 'off' = Excel 없음
 X9 下書き 다시 읽기에서 xlsx 가 빠짐 = send 0 (「添付ファイルが … ではありません」)
사용: python tests/test_customs_r12y84u12.py [--shots 폴더]"""
import argparse
import base64
import io
import json
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_graph as TGR   # noqa: E402
import test_customs as TC  # noqa: E402
import test_customs_r12y37 as T37  # noqa: E402

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": [], "console_errors": []}
OURS = TC.OURS
ME = TC.ME
IV = TC.IV
XLSX_CDN = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"   # D-03 index.html 과 같은 판
REQ = {"kind": "customs_broker_req", "version": "v1.1", "base": ["IV", "PL", "SI"], "unknown": "要確認",
       "domains": {"broker.invalid": {"broker": "LOTOS", "extra": [], "si_excel": ["TOKYO"]}}, "addrs": {}}
REQ_OTHER = {"kind": "customs_broker_req", "version": "v1.1", "base": ["IV", "PL", "SI"], "unknown": "要確認",
             "domains": {"broker.invalid": {"broker": "テスト通関", "extra": []}}, "addrs": {}}
WARN = "S/I Excel を作れませんでした — PDF だけ送ります"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


class Mail(T37.Mail):
    """drop_xlsx = 下書き 다시 읽기에서 xlsx 가 안 보임 (X9)"""
    drop_xlsx = False

    def handle(self, route, request):
        path = unquote(urlparse(request.url).path)
        if self.drop_xlsx and request.method == "GET" and path == "/v1.0/me/messages/D1/attachments":
            v = [{"name": a["name"], "size": 10, "isInline": False, "contentType": a.get("contentType")} for a in self.atts if not a["name"].endswith(".xlsx")]
            return route.fulfill(status=200, body=json.dumps({"value": v}), headers={"Content-Type": "application/json"})
        return super().handle(route, request)


# 가짜 S/I 값 (D-03 iframe 안에서 돎 · si_excel.js SIX_INNER 와 같은 꼴) — L = 항목 목록 · window.__six = 바꿀 값
FAKE_INNER = r"""
var L = __LABELS__;
var x = window.__six || {};
if (x.fail) throw new Error('S/I がありません');
var iv = window.__runs[window.__runs.length - 1].iv;
var F = L.map(function (l) {
  if (l === 'PORT OF LOADING' || l === 'PLACE OF RECEIPT') return [l, x.pol || 'TOKYO, JAPAN', 1];
  if (l === 'DESCRIPTION OF GOODS') return [l, x.desc || 'WASTE PAPER\nFREIGHT PREPAID AS ARRANGED', 1];
  if (l === 'Bill(s) of Lading') return [l, o.bl || '', 1];
  return [l, 'V-' + l.length, 1];
});
var N = function (v, z) { return { n: v, z: z }; };
var rows = [[N(1, '0'), 'TSTU0000001', 'SEAL1', 'ITEM A', '40HC', N(40, '0'), N(10, '0'), 'BALES', N(20000, '#,##0'), N(3800, '#,##0')],
            [N(2, '0'), 'TSTU0000002', 'SEAL2', 'ITEM A', '40HC', N(40, '0'), N(12, '0'), 'BALES', N(21000, '#,##0'), N(3810, '#,##0')]];
return { iv: x.iv || iv, si_sino: 1, bl: o.bl, fields: F, rows: rows,
         total: ['TOTAL', '', '', '', '', N(80, '0'), N(22, '0'), 'BALES', N(41000, '#,##0'), N(7610, '#,##0')] };
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y84u12_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y84u12_"))
    root = tmp / "HANNYU_TOOL"
    shutil.copytree(TOOL / "fixtures", root)
    staff = json.loads((root / "_masters" / "pol_staff.json").read_text(encoding="utf-8"))
    jp = root / "_data" / "jikkyou.json"
    jd = json.loads(jp.read_text(encoding="utf-8"))
    t4 = next(x for x in jd["ivs"] if x["iv_no"] == IV)
    used = {r["slot_guid"] for r in t4["rows"] if r.get("slot_guid")}
    free = [x["slot_guid"] for x in t4["slots"] if x["slot_guid"] not in used]
    for r in t4["rows"]:
        if not r.get("slot_guid"):
            r["slot_guid"] = free.pop(0)
        r["status"] = "自動OK"; r["engine_status"] = "自動OK"; r["reasons"] = []; r["reason_text"] = ""
    t4["mail_missing"] = []
    t4["pol"] = "TOKYO"
    t4["compass_input"] = [{"action_id": "acompasst4", "by": ME, "at": "2026-11-08T09:00:00+09:00", "value": {"cells": []}}]
    jp.write_text(json.dumps(jd, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    containers = [{"ct": r["ct"], "seal": r["seal"], "nw": r["n_w"], "tw": r["t_w"], "bales": r["bales"]} for r in t4["rows"]]
    pdfp = tmp / "x.pdf"
    TGR.make_pdf(pdfp)
    pdf_b64 = base64.b64encode(pdfp.read_bytes()).decode()
    fake = TC.fake_d03(pdf_b64, containers).replace("<script>", '<script src="' + XLSX_CDN + '"></script><script>', 1)
    port = TGR.free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(TOOL / "fixtures"), "--actions", str(tmp / "local_actions"),
                            "--port", str(port), "--today", "2026-11-08"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    mail = Mail()
    sp = TGR.make_handler(root)

    def graph(route, request):
        if "/v1.0/me/" in request.url:
            return mail.handle(route, request)
        return sp(route, request)

    def acts(kind):
        cs = [json.loads(f.read_text(encoding="utf-8")) for f in (root / "_actions").rglob("*.json")] if (root / "_actions").exists() else []
        return [x for x in cs if x.get("action") == kind]

    try:
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
                break
            except OSError:
                time.sleep(0.1)
        with sync_playwright() as p:
            br = p.chromium.launch()
            ctx = br.new_context(viewport={"width": 1440, "height": 1000})
            page = ctx.new_page()
            page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
            dlg = []
            page.on("dialog", lambda d: (dlg.append(d.message), d.accept()))
            page.route("https://graph.microsoft.com/**", graph)
            page.route(f"http://127.0.0.1:{port}/__d03fake.html*", lambda r: r.fulfill(status=200, body=fake, headers={"Content-Type": "text/html; charset=utf-8"}))

            def dvx(r):
                if "crcf9_container_informations" in r.request.url:
                    cs = [{"crcf9_container_no": f"TSTU{i:07d}", "crcf9_type": "45GP", "_crcf9_form_value": "64f45d9f-383c-f011-8c4e-6045bd62e122"} for i in range(3)]
                    return r.fulfill(status=200, body=json.dumps({"value": cs}), headers={"Content-Type": "application/json"})
                if "cr49f_s_is" in r.request.url:
                    return r.fulfill(status=500, body="{}")
                return r.fulfill(status=200, body=json.dumps({"value": [{"_cr49f_sale_contract_id_value": "SC1"}], "_cr49f_buyer_id_value": "BUYER-T"}),
                                 headers={"Content-Type": "application/json"})
            page.route("https://orgde512c6f.crm7.dynamics.com/**", dvx)
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#ln-splash", timeout=20000)
            ok("탭 제목 v0.3.95", page.title() == "LEENAI C-01 搬入票 v0.3.110", page.title())
            ok("설정: siExcel = on · C01.SIX = si_excel v1.0 · index.html 에 si_excel.js", page.evaluate("C01.CUSTOMS.siExcel === 'on' && !!C01.SIX && C01.SIX.version === 'si_excel v1.0'"))
            page.evaluate("C01.CUSTOMS.sendTest = true")
            page.evaluate(TGR.STUB, staff)
            page.evaluate(f"C01.CUSTOMS.d03Url = '/__d03fake.html'; C01.CUSTOMS.ourDomain = '{OURS}'; localStorage.setItem('c01_ports', JSON.stringify({{port: 'all', ports: []}}));")
            labels = page.evaluate("C01.SIX.LABELS")
            ok("항목 목록 38 개 (si_fields.md 와 같은 수)", len(labels) == 38, len(labels))
            page.evaluate("(src) => { C01.SIX._inner = new Function('o', src); }", FAKE_INNER.replace("__LABELS__", json.dumps(labels, ensure_ascii=False)))
            page.evaluate("document.getElementById('ln-splash').style.display='none'; document.getElementById('app').style.display=''; C01.app.start(new C01.sources.Graph())")
            page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)

            def setreq(x):
                page.evaluate("(x) => { C01.app._api().S.customsReq = x; }", x)

            def six(x):
                page.evaluate("(x) => { const f = document.getElementById('c01-d03auto'); if (f) f.contentWindow.__six = x; window.__sixWant = x; }", x)

            def openw():
                mail.reset()
                dlg.clear()
                page.locator(f'tbody[data-iv="{IV}"] [data-csend]').click()
                page.wait_for_function("() => document.querySelector('.c01-customs') && !document.querySelector('.c01-customs .c01-cstep')", timeout=30000)
                # iframe 이 처음 생긴 뒤에도 같은 값 (six() 를 먼저 불렀을 때)
                page.evaluate("() => { const f = document.getElementById('c01-d03auto'); if (f && window.__sixWant !== undefined) f.contentWindow.__six = window.__sixWant; }")

            def ready():
                page.select_option("[data-cbl]", "waybill")
                page.wait_for_function("() => !document.querySelector('.c01-customs .c01-cstep')", timeout=20000)
                if page.locator("[data-cack]").count():
                    page.check("[data-cack]")
                if page.locator("[data-cagain]").count():
                    page.check("[data-cagain]")
                t = page.locator("[data-cbody]").input_value().replace("（通関業者の会社名）", "TEST BROKER CORPORATION").replace("（担当者名）", "BROKERA")
                page.fill("[data-cbody]", t)
                page.wait_for_timeout(150)

            def close():
                if page.locator(".c01-customs [data-close]").count():
                    page.click(".c01-customs [data-close]")
                    page.wait_for_timeout(200)

            def att_names():
                return [x["name"] for x in mail.atts]

            def xlsx_of():
                xs = [x for x in mail.atts if x["name"].endswith(".xlsx")]
                return base64.b64decode(xs[0]["contentBytes"]) if xs else None

            # 처음 열기 = iframe 생김 → 그 뒤 값
            six({})
            # ── X1 LOTOS TOKYO · 送信 ──
            setreq(REQ)
            openw(); ready()
            sx = page.locator("[data-csix]")
            ok("X1 확인 창 「S/I Excel 添付: TST2611-04_SI.xlsx」 (초록 아님 · 한 줄)", sx.count() == 1 and sx.get_attribute("data-csix") == "ok" and f"S/I Excel 添付: {IV}_SI.xlsx" in sx.inner_text(),
               sx.inner_text() if sx.count() else page.evaluate("C01.customs._req ? JSON.stringify(C01.customs._req()) : ''"))
            page.screenshot(path=str(shots / "x1_confirm.png"), full_page=False)
            page.click("[data-csendgo]")
            page.wait_for_function("() => !document.querySelector('.c01-customs')", timeout=20000)
            ok("X1 送信 확인 글에 「S/I Excel 添付: TST2611-04_SI.xlsx」", any(f"S/I Excel 添付: {IV}_SI.xlsx" in d for d in dlg), dlg[:1])
            ok("X1 첨부 2 = PDF + xlsx (이름 · 종류) · send 1", att_names() == [f"{IV}_IV_PL_SI.pdf", f"{IV}_SI.xlsx"] and mail.sends == 1
               and mail.atts[1]["contentType"] == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", att_names())
            try:
                import openpyxl
                wb = openpyxl.load_workbook(io.BytesIO(xlsx_of()))
                ws = wb["SI"]
                colA = [ws.cell(row=i, column=1).value for i in range(3, 3 + 38)]
                ok("X1 xlsx 열림 · 시트 1 「SI」 · 항목 = 목록 · 결합 0 · 숫자 칸", wb.sheetnames == ["SI"] and colA == labels and not ws.merged_cells.ranges
                   and isinstance(ws.cell(row=45, column=7).value, (int, float)), [wb.sheetnames, ws.cell(row=45, column=7).value])
            except Exception as e:      # noqa: BLE001
                ok("X1 xlsx 열림", False, e)
            cs = acts("customs_sent")
            ok("X1 _actions customs_sent si_excel.file", len(cs) == 1 and (cs[0]["value"].get("si_excel") or {}).get("file") == f"{IV}_SI.xlsx", [c["value"].get("si_excel") for c in cs])
            # ── X2 下書きで保存 ──
            openw(); ready()
            page.click("[data-cdraftgo]")
            page.wait_for_selector("[data-cdraftok]", timeout=20000)
            ok("X2 下書き = 첨부 2 · send 0 · 확인 글 한 줄", att_names() == [f"{IV}_IV_PL_SI.pdf", f"{IV}_SI.xlsx"] and mail.sends == 0 and any("S/I Excel 添付" in d for d in dlg), [att_names(), dlg[:1]])
            cd = acts("customs_draft")
            ok("X2 _actions customs_draft si_excel.file", len(cd) == 1 and (cd[0]["value"].get("si_excel") or {}).get("file") == f"{IV}_SI.xlsx", [c["value"].get("si_excel") for c in cd])
            close()
            # ── X3 LOTOS 다른 지점 (POL KOBE) ──
            page.evaluate("(iv) => { C01.app._api().ivById(iv).pol = 'KOBE'; }", IV)
            openw(); ready()
            ok("X3 POL KOBE = Excel 줄 없음", page.locator("[data-csix]").count() == 0)
            page.click("[data-csendgo]")
            page.wait_for_function("() => !document.querySelector('.c01-customs')", timeout=20000)
            ok("X3 첨부 1 (PDF 만) · 확인 글에 Excel 없음", att_names() == [f"{IV}_IV_PL_SI.pdf"] and mail.sends == 1 and not any("S/I Excel" in d for d in dlg), att_names())
            page.evaluate("(iv) => { C01.app._api().ivById(iv).pol = 'TOKYO'; }", IV)
            # ── X4 다른 통관업자 ──
            setreq(REQ_OTHER)
            openw(); ready()
            ok("X4 다른 통관업자 (si_excel 칸 없음) = Excel 줄 없음", page.locator("[data-csix]").count() == 0)
            page.click("[data-csendgo]")
            page.wait_for_function("() => !document.querySelector('.c01-customs')", timeout=20000)
            ok("X4 첨부 1 (PDF 만)", att_names() == [f"{IV}_IV_PL_SI.pdf"] and mail.sends == 1, att_names())
            setreq(REQ)
            # ── X5 못 만듦 ──
            six({"fail": True})
            openw(); ready()
            sx = page.locator("[data-csix]")
            ok("X5 노랑 「S/I Excel を作れませんでした — PDF だけ送ります」 + 이유 · 送信 막지 않음", sx.count() == 1 and sx.get_attribute("data-csix") == "fail" and WARN in sx.inner_text()
               and "S/I がありません" in sx.inner_text() and page.locator("[data-csendgo]").is_enabled(), sx.inner_text() if sx.count() else "")
            page.screenshot(path=str(shots / "x5_fail.png"), full_page=False)
            page.click("[data-csendgo]")
            page.wait_for_function("() => !document.querySelector('.c01-customs')", timeout=20000)
            cs = acts("customs_sent")
            ok("X5 PDF 만 송부 · 확인 글에 노랑 문구 · 기록 si_excel.error", att_names() == [f"{IV}_IV_PL_SI.pdf"] and mail.sends == 1 and any(WARN in d for d in dlg)
               and "error" in (cs[-1]["value"].get("si_excel") or {}), [att_names(), cs[-1]["value"].get("si_excel")])
            # ── X6 금지 낱말 · POL 다름 ──
            for case, val, why in [("UNIT PRICE", {"desc": "WASTE PAPER\nUNIT PRICE 10"}, "UNIT PRICE"), ("US$", {"desc": "TOTAL US$ 100"}, "US$"),
                                   ("ETA", {"desc": "ETA 12/20"}, "ETA"), ("単価", {"desc": "単価 10"}, "単価"),
                                   ("POL", {"pol": "YOKOHAMA, JAPAN"}, "PORT OF LOADING"), ("IV", {"iv": "TST2611-99"}, "IV")]:
                six(val)
                openw(); ready()
                sx = page.locator("[data-csix]")
                n = sx.count()
                t = sx.inner_text() if n else ""
                page.click("[data-csendgo]")
                page.wait_for_function("() => !document.querySelector('.c01-customs')", timeout=20000)
                ok(f"X6 {case} = 첨부 안 함 (PDF 만) + 노랑 ({why})", n == 1 and WARN in t and why in t and att_names() == [f"{IV}_IV_PL_SI.pdf"] and mail.sends == 1, [t, att_names()])
            six({})
            # ── X7 check() 단위 ──
            r7 = page.evaluate("""(L) => {
              const X = document.getElementById('c01-d03auto').contentWindow.XLSX, H = C01.SIX.HEAD, F = '✦ Powered by LEENAI Automation System';
              const mk = (o) => { o = o || {}; const rows = [['SHIPPING INSTRUCTION'], ['項目', '内容']].concat((o.labels || L).map(l => [l, 'v'])).concat([[], ['CONTAINER LOADING PLAN'], H, [1, 'TSTU0000001'], ['TOTAL']]);
                rows.push([]); rows.push([F]);
                if (o.extraRow) rows.push(['UNEXPECTED']);
                const ws = X.utils.aoa_to_sheet(rows); if (o.merge) ws['!merges'] = [{s: {r: 0, c: 0}, e: {r: 0, c: 1}}];
                const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'SI'); if (o.sheet2) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['x']]), 'X');
                return X.write(wb, {type: 'base64', bookType: 'xlsx'}); };
              const c = (o) => C01.SIX.check(X, mk(o));
              return [c().ok, c({sheet2: true}).ok, c({labels: L.slice(0, 10).concat(['CONTRACT NO']).concat(L.slice(11))}).ok, c({labels: L.slice(0, 10).concat(['REMARK']).concat(L.slice(11))}).ok,
                      c({extraRow: true}).ok, c({merge: true}).ok, C01.SIX.forbidHit('INSURANCE PREMIUM'), C01.SIX.forbidHit('DETAIL ETAL'), C01.SIX.forbidHit('FREIGHT PREPAID AS ARRANGED'),
                      C01.SIX.wantFor(['TOKYO'], 'tokyo'), C01.SIX.wantFor(['TOKYO'], 'KOBE'), C01.SIX.wantFor([], 'TOKYO')]; }""", labels)
            ok("X7 check: 바른 꼴 통과 · 시트 2 / 금지 항목 / 목록 밖 항목 / 표 뒤 줄 / 결합 = 거부 · 금지 낱말 단어 단위 · wantFor", r7 == [True, False, False, False, False, False, "INSURANCE", "", "", True, False, False], r7)
            # ── X8 off ──
            page.evaluate("C01.CUSTOMS.siExcel = 'off'")
            openw(); ready()
            ok("X8 siExcel off = Excel 줄 없음", page.locator("[data-csix]").count() == 0)
            close()
            page.evaluate("C01.CUSTOMS.siExcel = 'on'")
            # ── X9 下書き 다시 읽기에서 xlsx 빠짐 ──
            Mail.drop_xlsx = True
            openw(); ready()
            page.click("[data-csendgo]")
            page.wait_for_selector("#c01-cerr", timeout=20000)
            er = page.locator("#c01-cerr").inner_text()
            ok("X9 xlsx 가 下書き 에 없음 = send 0 · 「添付ファイルが … ではありません」 · 이름", mail.sends == 0 and "ではありません" in er and f"{IV}_SI.xlsx がありません" in er, er)
            Mail.drop_xlsx = False
            close()
            page.evaluate("() => { const e = document.getElementById('c01-cerr'); if (e) e.remove(); }")
            # source.js 지킴: 다른 이름 xlsx = 거부
            r9 = page.evaluate("""(iv) => C01.app._api().S.src.customsSend({replyToId: 'M2', subject: '[test] 【通関書類送付_' + iv + '】Re: x', html: 'x', pdf_b64: 'QUJD', file: iv + '_IV_PL_SI.pdf',
                to: ['a@example.invalid'], cc: [], extra_files: [{name: 'other.xlsx', b64: 'QUJD', type: 'x'}]}).then(() => 'sent', e => e.message)""", IV)
            ok("X9 customsSend: IV_SI.xlsx 아닌 첨부 = 거부", "S/I Excel の添付が違います" in r9, r9)
            errs = [e for e in RES["console_errors"] if "favicon" not in e and "404" not in e and not ("500" in e and "Failed to load resource" in e)]
            ok("콘솔 오류 0", not errs, errs[:3])
            br.close()
    finally:
        srv.terminate()
    n_ng = sum(1 for c in RES["checks"] if not c["ok"])
    print(json.dumps({"checks": len(RES["checks"]), "ng": n_ng, "shots": str(shots)}, ensure_ascii=False))
    sys.exit(1 if n_ng else 0)


if __name__ == "__main__":
    main()
