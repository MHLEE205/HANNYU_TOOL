# ✦ Powered by LEENAI Automation System — v0.3.109 (R12Y145 · 職員の問い合わせ: 読めなかった値 (手入力 カード) の行で 実況表の横の窓に 「✎ 修正」 が無かった)
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 P1 열린 手入力 카드가 있는 칸 (bales) = 옆 창에 「✎ 修正」 버튼 (눌림) + 「読めませんでした」 + 안내 1줄
 P2 ✎ 修正 → 입력 → 保存 = _actions manual_input · source 手入力 · queue_id = 그 카드 (確認・入力 카드로 넣은 것과 같은 꼴) · mode 없음 · 엔진 schema 통과
 P3 저장 직후 그 카드 = 완료 (TOOL overlay · 確認・入力 탭 수 −1)
 P4 다른 칸 (手入力 카드 없는 칸) ✎ 修正 = 전과 같음 (queue_id = editQid · 'edit|' 꼴)
 P5 옆 창의 다른 줄 (카드 없는 줄) 화면 = 이 고침 전과 같은 꼴 (「読めませんでした」 없음)
사용: python tests/test_r12y145.py [--engine 엔진 레포]"""
import argparse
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


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def actions(root):
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted((root / "_actions").rglob("*.json")) if "_rejected" not in p.parts and "ask" not in p.parts]


def hkey(s):
    x = 0x811C9DC5
    for ch in str(s):
        x ^= ord(ch)
        x = (x * 0x01000193) & 0xFFFFFFFF
    return "%08x" % x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "queue.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y145_"))
    root = tmp / "data"
    shutil.copytree(TOOL / "fixtures", root)
    q = json.loads((root / "_data" / "queue.json").read_text(encoding="utf-8"))
    card = next(x for x in q["items"] if x["kind"] == "手入力" and x["field"] == "bales" and not x.get("resolved"))
    cid = card["container_id"]
    other_fd = next(f for f in ("seal", "n_w", "t_w") if not any(y["kind"] == "手入力" and y["container_id"] == cid and y["field"] == f for y in q["items"]))
    j = json.loads((root / "_data" / "jikkyou.json").read_text(encoding="utf-8"))
    plain = next((r["container_id"] for iv in j["ivs"] for r in iv["rows"]
                  if r.get("ct") and not any(y["container_id"] == r["container_id"] for y in q["items"])), None)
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
            page.evaluate("() => { if (!C01.state.me) C01.state.me = {code: 'STAFF_A', email: 'staff_a@example.invalid', name: 'STAFF_A'}; window.confirm = () => true; }")
            keyof = "cid => { let k = null; C01.state.jik.ivs.forEach(iv => iv.rows.forEach(r => { if (r.container_id === cid) k = document.querySelector('tr.c01-row[data-key*=\"' + r.ct + '\"]') ? document.querySelector('tr.c01-row[data-key*=\"' + r.ct + '\"]').getAttribute('data-key') : null; })); return k; }"
            k = page.evaluate(keyof, cid)
            ok("줄 찾음 (가명 手入力 bales 카드 줄)", bool(k), cid)
            page.evaluate("k => { C01.state.view = 'main'; C01.state.sel = k; C01.app.render(); }", k)
            page.wait_for_selector(".c01-side", timeout=5000)
            bf = page.locator(".c01-side [data-ef='bales']")
            btn = page.locator(".c01-side [data-ef='bales'] .c01-edit")
            side = page.locator(".c01-side").inner_text()
            ok("P1 bales = 「✎ 修正」 (눌림) · 「読めませんでした」 · 안내", bf.count() == 1 and btn.count() == 1 and not btn.is_disabled()
               and "読めませんでした" in side and "✎ 修正 で入力してください" in side, side[:300])
            ids0 = {x.get("action_id") for x in actions(root)}
            btn.click()
            page.wait_for_selector("#edit-in", timeout=5000)
            page.fill("#edit-in", "20")
            page.click("#edit-save")
            page.wait_for_timeout(700)
            new = [x for x in actions(root) if x.get("action_id") not in ids0]
            sys.path.insert(0, a.engine)
            from engine.output import schema_check as SC  # noqa: E402
            ok("P2 manual_input · 手入力 · queue_id = 카드 · mode 없음 · 엔진 schema 통과",
               len(new) == 1 and new[0]["action"] == "manual_input" and new[0]["field"] == "bales" and str(new[0]["value"]) == "20"
               and new[0]["source"] == "手入力" and new[0]["queue_id"] == card["queue_id"] and not new[0].get("mode")
               and SC.check_obj(new[0], "action") == [], [new, SC.check_obj(new[0], "action") if new else None])
            side2 = page.locator(".c01-side [data-ef='bales']").inner_text() if page.locator(".c01-side [data-ef='bales']").count() else ""
            ok("P3 저장 직후 bales 칸 = 사람 값 (確認済 · ✓ 修正 · 값 20 · 「読めませんでした」 없음 · 카드 완료)", "読めませんでした" not in side2 and "✓ 修正" in side2 and "確認済" in side2 and "20" in side2, side2[:400].replace("\n", " | "))
            # P4 다른 칸 ✎ 修正 = editQid
            ids1 = {x.get("action_id") for x in actions(root)}
            ob = page.locator(f".c01-side [data-ef='{other_fd}'] .c01-edit")
            if ob.count() and not ob.is_disabled():
                ob.click()
                page.wait_for_selector("#edit-in", timeout=5000)
                page.fill("#edit-in", "TSTS123456" if other_fd == "seal" else "12345")
                page.click("#edit-save")
                page.wait_for_timeout(700)
                n2 = [x for x in actions(root) if x.get("action_id") not in ids1]
                kk = "edit|" + cid + "|" + other_fd
                ok("P4 카드 없는 칸 = 전과 같음 (queue_id = editQid)", len(n2) == 1 and n2[0]["queue_id"] == hkey(kk) + hkey(kk + "|2") and n2[0]["field"] == other_fd, n2)
            else:
                ok("P4 다른 칸 ✎ 修正 버튼", False, other_fd)
            # P5 카드 없는 줄 = 「読めませんでした」 없음
            if plain:
                kp = page.evaluate(keyof, plain)
                page.evaluate("k => { C01.state.sel = k; C01.app.render(); }", kp)
                page.wait_for_selector(".c01-side", timeout=5000)
                ok("P5 카드 없는 줄 옆 창 = 「読めませんでした」 없음", "読めませんでした" not in page.locator(".c01-side").inner_text())
            br.close()
    finally:
        srv.terminate()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    n_ok = sum(1 for c in RES["checks"] if c["ok"])
    print(f"== {n_ok}/{len(RES['checks'])} OK")
    sys.exit(0 if n_ok == len(RES["checks"]) else 1)


if __name__ == "__main__":
    main()
