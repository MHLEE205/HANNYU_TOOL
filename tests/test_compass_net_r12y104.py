# ✦ Powered by LEENAI Automation System — C-01 搬入票 TOOL v0.3.99 (R12Y104 · #451) Compass入力 + 想定重量 (ブッキング詳細) 화면 시험 (가짜 Dataverse · 실제 호출 0)
"""graph 모드 · 가명 fixtures · COMPASS 요청은 page.route 가짜 서버 (test_compass_live.dv_handler + 명세 cr49f_booking_details).
확인: 0) node 시험 (compass_net_cases.js) · 1) config net_sync 'admin' · 관리자 아님 = 명세 요청 0 (지금 그대로) ·
      2) net_sync 켬 = 확인창 문구 · 입력 뒤 명세 GET → 연결 컨테이너 GET → If-Match PATCH (cr49f_net 만) → 다시 GET · 값 = ΣN/W ÷ 1000 ·
         기록 booking_detail [{id, result OK, before, after}] · 엔진 action.schema.json · 기록 표시 · 「元に戻す」 = 想定重量 도 전 값 ·
      3) 본수 ≠ 연결 수 = 쓰지 않음 (노랑 줄 · 창 남음 · 다시 보내기 막음 · 컨테이너 입력은 성공 기록) · 4) 요청 = GET · PATCH · DELETE($ref) 만 · 콘솔 오류 0.
사용: python tests/test_compass_net_r12y104.py"""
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
import test_graph as G  # noqa: E402
import test_compass_live as L  # noqa: E402

TOOL = G.TOOL
DV = L.DV
D1 = "00000000-0000-0000-0000-0000000000d1"
D2 = "00000000-0000-0000-0000-0000000000d2"


def net_handler(cells, details, state, inner):
    def handle(route, request):
        u = urlparse(request.url)
        path, q = unquote(u.path), unquote(u.query)
        md = path.startswith("/api/data/v9.2/cr49f_booking_details(")
        if md or (request.method == "GET" and path == "/api/data/v9.2/crcf9_container_informations" and "_crcf9_booking_detail_id_value eq " in q):
            L.REQ.append((request.method, path, dict(request.headers), request.post_data or "", q))
            hj = {"Content-Type": "application/json"}
            if not md:
                did = q.split("_crcf9_booking_detail_id_value eq ")[1].strip()
                return route.fulfill(status=200, headers=hj, body=json.dumps({"value": [{"crcf9_container_informationid": k, "crcf9_n_w": c.get("crcf9_n_w")}
                                                                                       for k, c in cells.items() if c.get("_crcf9_booking_detail_id_value") == did]}))
            did = path.split("(")[1].rstrip(")")
            d = details.get(did)
            if not d:
                return route.fulfill(status=404, body="{}")
            if request.method == "GET":
                return route.fulfill(status=200, headers=hj, body=json.dumps({"cr49f_booking_detailid": did, "cr49f_net": d["net"], "cr49f_count": d["count"],
                                                                              "@odata.etag": 'W/"%d"' % d["etag"]}))
            if request.method == "PATCH":
                if request.headers.get("if-match") != 'W/"%d"' % d["etag"]:
                    return route.fulfill(status=412, body="{}")
                body = json.loads(request.post_data or "{}")
                if set(body) != {"cr49f_net"}:
                    return route.fulfill(status=400, body="{}")
                d["net"] = body["cr49f_net"]
                d["etag"] += 1
                state["detail_patch"] += 1
                return route.fulfill(status=204, body="")
            return route.fulfill(status=405, body="{}")
        return inner(route, request)
    return handle


def main():
    ok = G.ok
    node = str(Path(__import__("playwright").__file__).parent / "driver" / "node.exe")
    r = subprocess.run([node, str(TOOL / "tests" / "compass_net_cases.js")], capture_output=True, text=True, encoding="utf-8")
    ok("node 시험 compass_net_cases.js (명세 1 · 2 · 일부 입력 · N/W 빈칸 · 412 · 되돌리기 · CT 형식)", r.returncode == 0, (r.stdout or r.stderr)[-400:])
    tmp = Path(tempfile.mkdtemp(prefix="c01_net_"))
    root = tmp / "HANNYU_TOOL"
    shutil.copytree(TOOL / "fixtures", root)
    staff = json.loads((root / "_masters" / "pol_staff.json").read_text(encoding="utf-8"))
    snap = json.loads((root / "_data" / "compass_now" / "TST2611-01.json").read_text(encoding="utf-8"))
    cells = {k: {kk: vv for kk, vv in v.items() if not kk.startswith("_") or kk == "_crcf9_form_value"} for k, v in snap["cells"].items()}
    ids = sorted(cells)
    for k in ids:                       # 모든 칸 = 명세 D1 (본수 = 칸 수) · 처음 N/W 빈칸은 예정값 23000 (가명)
        cells[k]["_crcf9_booking_detail_id_value"] = D1
        if cells[k].get("crcf9_n_w") in (None, ""):
            cells[k]["crcf9_n_w"] = 23000
    details = {D1: {"net": 23.0 * len(ids), "count": len(ids), "etag": 1}, D2: {"net": 5.0, "count": 1, "etag": 1}}
    state = {"n": 0, "carrier": "CARRIERX", "detail_patch": 0}
    port = G.free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(TOOL / "fixtures"), "--actions", str(tmp / "la"),
                            "--port", str(port), "--today", "2026-11-08"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    dialogs = []
    try:
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
                break
            except OSError:
                time.sleep(0.1)
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = br.new_context(viewport={"width": 1440, "height": 1000}).new_page()
            page.on("console", lambda m: G.RES["console_errors"].append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: G.RES["console_errors"].append(f"pageerror {e}"))

            def on_dialog(d):
                dialogs.append(d.message)
                d.accept()
            page.on("dialog", on_dialog)
            page.route("https://graph.microsoft.com/**", G.make_handler(root))
            page.route(DV + "/**", net_handler(cells, details, state, L.dv_handler(cells, state)))
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#ln-splash", timeout=20000)
            ok("config: ct_format true · net_sync true (R12Y130U1 · #460 직원 전원)", page.evaluate("C01.COMPASS.ct_format === true && C01.COMPASS.net_sync === true"))
            page.evaluate(G.STUB, staff)
            page.evaluate("document.getElementById('ln-splash').style.display='none'; document.getElementById('app').style.display=''; "
                          "C01.app.start(new C01.sources.Graph())")
            page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
            # 1) 관리자 아님 + 'admin' = 想定重量 안 함 (창 안내 줄 없음) — v0.3.101 기본 true 라 이 칸만 'admin' 으로 바꿔 봄
            page.evaluate("C01.COMPASS.net_sync = 'admin'")
            page.locator('[data-compass="TST2611-01"]').first.click()
            page.wait_for_selector("#compass-table", timeout=15000)
            ok("'admin' · 관리자 아님 = 想定重量 줄 없음", page.locator("#compass-net").count() == 0)
            page.locator("[data-close]").first.click()
            # 2) 켬 (true) — 경고 행도 체크해 모든 칸 입력 (본수 = 연결 수)
            page.evaluate("C01.COMPASS.net_sync = true")
            page.locator('[data-compass="TST2611-01"]').first.click()
            page.wait_for_selector("#compass-table", timeout=15000)
            ok("켬 = 창에 「想定重量 (ブッキング詳細) も実績に更新します」 줄", "想定重量 (ブッキング詳細) も実績に更新します" in page.locator("#compass-net").inner_text())
            page.evaluate("document.querySelectorAll('[data-cpick]').forEach(b => { if (!b.checked) b.click(); })")
            n_chk = page.locator("[data-cpick]:checked").count()
            n0 = len(L.REQ)
            page.locator("#compass-send").click()
            page.wait_for_function("() => !document.getElementById('compass-table')", timeout=20000)
            sent = L.REQ[n0:]
            want = sum(int(c["crcf9_n_w"]) for c in cells.values()) / 1000
            ok("확인창 문구 = 想定重量 도 실적으로", any("想定重量 (ブッキング詳細) も実績に更新します" in d for d in dialogs), dialogs[-1:])
            dreq = [(r[0], r[1].split("/v9.2/")[1][:22], r[4][:40]) for r in sent if "cr49f_booking_details" in r[1] or "_crcf9_booking_detail_id_value eq " in r[4]]
            ok("명세 순서 = GET 명세 → GET 연결 컨테이너 → PATCH (If-Match) → GET 명세", [x[0] for x in dreq] == ["GET", "GET", "PATCH", "GET"] and state["detail_patch"] == 1, dreq)
            pd = [r for r in sent if r[0] == "PATCH" and "cr49f_booking_details" in r[1]]
            ok("명세 PATCH = cr49f_net 만 · If-Match · 직원 토큰", len(pd) == 1 and set(json.loads(pd[0][3])) == {"cr49f_net"} and pd[0][2].get("if-match") == 'W/"1"'
               and pd[0][2].get("authorization") == "Bearer test-token", pd[0][3] if pd else None)
            ok("서버 想定重量 = ΣN/W ÷ 1000 (반올림 없음)", abs(details[D1]["net"] - want) < 1e-9 and details[D2]["net"] == 5.0, (details[D1]["net"], want))
            ok("요청 = GET · PATCH 만 (POST · PUT 0)", {r[0] for r in sent} <= {"GET", "PATCH"}, sorted({r[0] for r in sent}))
            acts = sorted((root / "_actions").rglob("*.json"), key=lambda x: x.stat().st_mtime)
            a = json.loads(acts[-1].read_text(encoding="utf-8"))
            bd = (a.get("value") or {}).get("booking_detail") or []
            ok("기록 compass_done booking_detail = [{id D1 · OK · before · after}] · cells = 입력 행", a.get("action") == "compass_done" and len(bd) == 1 and bd[0]["id"] == D1
               and bd[0]["result"] == "OK" and bd[0]["before"] == 23.0 * len(ids) and abs(bd[0]["after"] - want) < 1e-9 and len(a["value"]["cells"]) == n_chk, bd)
            sys.path.insert(0, r"C:/LEENAI_C01_V2/engine")
            from engine.output import schema_check  # noqa: E402
            sch = schema_check.load("action")
            ok("기록 = 엔진 action.schema.json (오류 0)", not schema_check.errors(a, sch), schema_check.errors(a, sch))
            # 기록 표시 · 元に戻す
            page.locator('tbody[data-iv="TST2611-01"] .c01-done[data-compass]').first.click()
            page.wait_for_selector("#compass-table", timeout=15000)
            hist = page.locator("#compass-hist").inner_text()
            ok("기록 표시 = 「想定重量 (ブッキング詳細) も実績に更新: 92 → …」", "想定重量 (ブッキング詳細) も実績に更新: " in hist, hist[-160:])
            n1 = len(L.REQ)
            page.locator("#compass-undo").click()
            page.wait_for_function("() => !document.getElementById('compass-table')", timeout=20000)
            ok("元に戻す 확인창 = 想定重量 도 전 값으로", "想定重量 (ブッキング詳細) も前の値に戻します（1 件）" in dialogs[-1], dialogs[-1:])
            ok("元に戻す: 想定重量 = 전 값 · 명세 PATCH 1 (If-Match)", details[D1]["net"] == 23.0 * len(ids) and state["detail_patch"] == 2
               and all(r[2].get("if-match") for r in L.REQ[n1:] if r[0] == "PATCH"), details[D1])
            acts = sorted((root / "_actions").rglob("*.json"), key=lambda x: x.stat().st_mtime)
            u = json.loads(acts[-1].read_text(encoding="utf-8"))
            ub = (u.get("value") or {}).get("booking_detail") or []
            ok("元に戻す 기록 = undo_of · booking_detail [{OK · before 실적 · after 전 값}] · schema 오류 0", u["value"].get("undo_of") == a["action_id"] and len(ub) == 1
               and ub[0]["result"] == "OK" and ub[0]["after"] == 23.0 * len(ids) and not schema_check.errors(u, sch), ub)
            # 3) 본수 ≠ 연결 수 (명세 본수 +1) = 쓰지 않음 · 노랑 · 창 남음
            details[D1]["count"] = len(ids) + 1
            p0 = state["detail_patch"]
            page.locator('[data-compass="TST2611-01"]').first.click()
            page.wait_for_selector("#compass-table", timeout=15000)
            page.evaluate("document.querySelectorAll('[data-cpick]').forEach(b => { if (!b.checked) b.click(); })")
            page.locator("#compass-send").click()
            page.wait_for_function("() => /更新しなかった/.test((document.getElementById('compass-net') || {}).textContent || '')", timeout=20000)
            line = page.locator("#compass-net")
            ok("본수 다름 = 명세 PATCH 0 · 노랑 줄 「想定重量を更新しなかった明細 1 件（明細の本数と繋がったコンテナの数が違う）」",
               state["detail_patch"] == p0 and "c01-warnline" in (line.get_attribute("class") or "") and "明細の本数と繋がったコンテナの数が違う" in line.inner_text(), line.inner_text())
            ok("창 남음 · 다시 보내기 막음", page.locator("#compass-table").count() == 1 and page.locator("#compass-send").is_disabled())
            acts = sorted((root / "_actions").rglob("*.json"), key=lambda x: x.stat().st_mtime)
            a3 = json.loads(acts[-1].read_text(encoding="utf-8"))
            b3 = (a3.get("value") or {}).get("booking_detail") or []
            ok("컨테이너 입력은 성공 기록 · booking_detail SKIP COUNT_DIFF", a3["action_id"] != u["action_id"] and len(a3["value"]["cells"]) >= 1 and len(b3) == 1
               and b3[0]["result"] == "SKIP" and b3[0]["skip_reason"] == "COUNT_DIFF" and not a3["value"].get("undo_of"), b3)
            errs = [e for e in G.RES["console_errors"] if not ("Failed to load resource" in e and ("404" in e or "409" in e or "500" in e or "ERR_FAILED" in e))]
            ok("콘솔 오류 0 (가짜 서버 404 빼고)", not errs, errs[:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    n_ok = sum(1 for x in G.RES["checks"] if x["ok"])
    print(f"{n_ok}/{len(G.RES['checks'])} OK")
    sys.exit(0 if n_ok == len(G.RES["checks"]) else 1)


if __name__ == "__main__":
    main()
