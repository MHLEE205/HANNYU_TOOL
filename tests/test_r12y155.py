# ✦ Powered by LEENAI Automation System — v0.3.110 (R12Y155 · D-269 · 決定 #484: CY CUT が過ぎた IV の 「入力後の差異」 = 「CUT 経過」 表示)
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 C1 엔진 queue 의 cut_passed 가 있는 「入力後の差異」 카드 (IV 가 実況表 밖) = 確認・入力 목록에 보임 + 「CUT 経過」 표시
 C2 카드 본문 = 「CUT 経過」 안내 1줄 (CY CUT 날짜) + 입력값 · 새 값 표 그대로
 C3 cut_passed 없는 카드 = 「CUT 経過」 없음 (전과 같은 꼴)
 C4 console error 0
사용: python tests/test_r12y155.py"""
import json
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
CFG_VER = re.search(r"version: '([0-9.]+)'", (TOOL / "js" / "config.js").read_text(encoding="utf-8")).group(1)   # R12Y191U22C: 판 = config.js 한 곳에서 읽음 (예전 판 고정 줄 없앰)
RES = {"checks": [], "console_errors": []}
IV_PAST = "FAK9901-01"                      # 가명 IV (実況表 에 없음)
QID_PAST, QID_NOW = "f0e1a0000000155a", "f0e1a0000000155b"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def card(qid, iv, cut_passed):
    q = {"queue_id": qid, "kind": "入力後の差異", "iv_no": iv, "ct": "TSTU1234565", "field": None, "container_id": "C-" + qid, "values": {},
         "candidates": [], "files": [], "note": "seal", "field_sources": {}, "field_source_text": {}, "cy_cut": cut_passed or "2026-11-20", "cy_open": None,
         "issuer": None, "resolved": None, "superseded": [],
         "input_diff": {"seal": {"input": "SL1", "new": "SL1X", "why": "compass_edited", "by": "Staff A", "at": "2026-11-06T01:00:00Z"}}}
    if cut_passed:
        q["cut_passed"] = cut_passed
    return q


def main():
    if not (TOOL / "fixtures" / "_data" / "queue.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y155_"))
    root = tmp / "data"
    shutil.copytree(TOOL / "fixtures", root)
    qp = root / "_data" / "queue.json"
    q = json.loads(qp.read_text(encoding="utf-8"))
    j = json.loads((root / "_data" / "jikkyou.json").read_text(encoding="utf-8"))
    iv_now = j["ivs"][0]["iv_no"]
    q["items"] += [card(QID_PAST, IV_PAST, "2026-11-05"), card(QID_NOW, iv_now, None)]
    qp.write_text(json.dumps(q, ensure_ascii=False), encoding="utf-8")
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = br.new_context(viewport={"width": 1440, "height": 1000}).new_page()
            page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#c01-open-server", timeout=20000)
            page.click("#c01-open-server")
            page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
            if page.locator("[data-port='all']").count():
                page.click("[data-port='all']")
            page.wait_for_timeout(400)
            ok("판 0.3.110", page.title().endswith("v" + CFG_VER), page.title())
            page.evaluate("q => { C01.state.view = 'input'; C01.state.qkind = 'all'; C01.state.qsel = q; C01.app.render(); }", QID_PAST)
            page.wait_for_timeout(300)
            item = page.locator(".c01-item[data-q='%s']" % QID_PAST)
            ok("C1 CUT 지난 IV 카드 = 목록에 보임 + 「CUT 経過」", item.count() == 1 and "CUT 経過" in item.inner_text(), item.inner_text() if item.count() else "없음")
            body = page.locator(".c01-idiff").inner_text() if page.locator(".c01-idiff").count() else ""
            ok("C2 본문 = 「CUT 経過」 안내 (CY CUT 11/05) + 입력값 표", "CUT 経過" in body and "11/05" in body and "SL1X" in body and "Compass入力値" in body, body[:300])
            page.evaluate("q => { C01.state.qsel = q; C01.app.render(); }", QID_NOW)
            page.wait_for_timeout(300)
            item2 = page.locator(".c01-item[data-q='%s']" % QID_NOW)
            body2 = page.locator(".c01-idiff").inner_text() if page.locator(".c01-idiff").count() else ""
            ok("C3 cut_passed 없는 카드 = 「CUT 経過」 없음", item2.count() == 1 and "CUT 経過" not in item2.inner_text() and "CUT 経過" not in body2 and "SL1X" in body2,
               (item2.inner_text() if item2.count() else "없음") + " | " + body2[:200])
            ok("C4 console error 0", not RES["console_errors"], RES["console_errors"][:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(bad)}, ensure_ascii=False))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
