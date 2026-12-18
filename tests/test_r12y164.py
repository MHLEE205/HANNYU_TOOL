# ✦ Powered by LEENAI Automation System — v0.3.112 (R12Y164: 業者・IV未定 の添付が .xls だけ = 「ファイル準備中」 ではなく 「表示できません」 + 「搬入票ではない」)
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 U1 엔진 files_unshown + files [path null · unshown] 카드 = 안내 「Excel（.xls）は画面に表示できません」 · 「ファイル準備中」 없음
 U2 원본 자리 = 「このファイルは画面に表示できません（이름）」 (「原本ファイルがありません」 아님)
 U3 「搬入票ではない」 버튼이 보임 (파일 sha16 있음)
 U4 files_pending 카드 (옛 꼴) = 「ファイル準備中」 그대로 · 안내 없음
 U5 console error 0
사용: python tests/test_r12y164.py"""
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
QID_X, QID_P = "f0e1a0000000164a", "f0e1a0000000164b"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def card(qid, unshown):
    q = {"queue_id": qid, "kind": "業者・IV未定", "iv_no": None, "ct": None, "field": None, "container_id": None, "values": {}, "candidates": [],
         "files": [], "note": "BKG_MULTI", "resolved": None, "superseded": [], "cy_cut": None, "cy_open": None, "issuer": None,
         "field_sources": {}, "field_source_text": {}, "received_at": "2026-11-08T09:10:00+09:00", "hold_code": "BKG_MULTI", "packer_guess": None,
         "files_total": 1, "more_files": 0, "files_pending": not unshown,
         "mail_info": {"subject": "DMY subject", "from": "dmy@example.invalid", "attach": ["DMY_list.xls"]}}
    if unshown:
        q["files"] = [{"path": None, "name": "DMY_list.xls", "page": None, "bbox": None, "sha16": "0123456789abcdef", "unshown": True}]
        q["files_unshown"] = ["xls"]
    return q


def main():
    if not (TOOL / "fixtures" / "_data" / "queue.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y164_"))
    root = tmp / "data"
    shutil.copytree(TOOL / "fixtures", root)
    qp = root / "_data" / "queue.json"
    q = json.loads(qp.read_text(encoding="utf-8"))
    q["items"] += [card(QID_X, True), card(QID_P, False)]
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
            page.on("response", lambda r: RES.setdefault("r404", []).append(r.url) if r.status == 404 else None)
            page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#c01-open-server", timeout=20000)
            page.click("#c01-open-server")
            page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
            if page.locator("[data-port='all']").count():
                page.click("[data-port='all']")
            page.wait_for_timeout(400)
            ok("판 0.3.114", page.title().endswith("v" + CFG_VER), page.title())
            page.evaluate("q => { C01.state.view = 'input'; C01.state.qkind = 'all'; C01.state.qsel = q; C01.app.render(); }", QID_X)
            page.wait_for_timeout(300)
            main = page.locator("#c01-main").inner_text()
            ok("U1 안내 Excel 表示できません · 準備中 없음", page.locator("#q-filesunshown").count() == 1 and "Excel（.xls）" in main and "表示できません" in main
               and page.locator("#q-filespending").count() == 0, main[:400])
            ok("U2 원본 자리 = 表示できません（이름）", page.locator("#q-unshownfile").count() == 1 and "DMY_list.xls" in page.locator("#q-unshownfile").inner_text()
               and "原本ファイルがありません" not in main, main[:300])
            ok("U3 搬入票ではない 버튼", page.locator("#q-notours").count() == 1)
            page.evaluate("q => { C01.state.qsel = q; C01.app.render(); }", QID_P)
            page.wait_for_timeout(300)
            ok("U4 옛 꼴 = ファイル準備中 그대로 · 안내 없음", page.locator("#q-filespending").count() == 1 and page.locator("#q-filesunshown").count() == 0)
            # fixtures 에 packers.json 이 없음 (業者登録 칸이 읽음 · 이 판과 무관 · 옛 판도 같음) = 그 404 만 셈 밖
            other404 = [u for u in RES.get("r404", []) if not u.endswith("/_data/packers.json")]
            errs = [e for e in RES["console_errors"] if not (e.startswith("Failed to load resource") and not other404)]
            ok("U5 console error 0 (packers.json 404 밖)", not errs and not other404, (errs + other404)[:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(bad)}, ensure_ascii=False))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
