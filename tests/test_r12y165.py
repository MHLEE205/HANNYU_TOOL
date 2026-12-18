# ✦ Powered by LEENAI Automation System — v0.3.112 (R12Y165: 改善依頼 No.1 「🖨 印刷」 · No.2 拡大したまま移動 — 📄 書類ページ doc.html)
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 Z1 📄 書類ページ = 拡大 ボタン (− · % · ＋ · 全体表示) · 「🖨 印刷」 (원본이 오면 켜짐)
 Z2 휠 = 확대 (#dv-stage data-zoom > 1 · #dv-doc transform scale) · 끌기 = 이동 (위치 바뀜) · 원본의 회전 (img data-rot · rotate) 그대로
 Z3 확대 중 다음 서류 (‹ › · 탭) = 배율 · 위치 그대로 · 「全体表示」 = 1 배
 Z4 1 배 → 키 = 다음 서류 · 확대 중 → 키 = 이동 (서류 그대로)
 P1 인쇄 화면 (media print) = 머리 · 단추 줄 · ‹ › · 바닥글 숨김 · 원본만 보임 · 확대 transform 없음
 P2 「🖨 印刷」 = window.print 1 번 · 인쇄 결과 (page.pdf) = 1 쪽
 P3 console error 0
사용: python tests/test_r12y165.py [--shots 폴더]"""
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


def watch(pg, tag):
    pg.on("console", lambda m: RES["console_errors"].append(f"{tag} {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: RES["console_errors"].append(f"{tag} pageerror {e}"))
    pg.on("response", lambda r: RES.setdefault("r404", []).append(r.url) if r.status == 404 else None)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y165_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y165_"))
    root = tmp / "data"
    shutil.copytree(TOOL / "fixtures", root)
    jp = root / "_data" / "jikkyou.json"
    j = json.loads(jp.read_text(encoding="utf-8"))
    iv1 = next(x for x in j["ivs"] if x["iv_no"] == "TST2611-01")
    r0 = next(r for r in iv1["rows"] if r.get("ct"))
    dd = [q.relative_to(root).as_posix() for q in sorted((root / "TST2611-01" / "搬入票").glob("*.svg"))]
    r0["docs"] = [{"path": dd[0], "name": dd[0].split("/")[-1], "page": None, "sha16": "a" * 16, "fields": ["n_w", "seal"], "doc_type": "hannyuhyo"},
                  {"path": dd[1], "name": "EIR_" + dd[1].split("/")[-1], "page": None, "sha16": "e" * 16, "fields": ["t_w"], "doc_type": "eir"}]
    jp.write_text(json.dumps(j, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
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
            ctx = br.new_context(viewport={"width": 1440, "height": 1000})
            page = ctx.new_page()
            watch(page, "A")
            page.goto(f"http://127.0.0.1:{port}/")
            page.wait_for_selector("#c01-open-server", timeout=20000)
            page.click("#c01-open-server")
            page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
            if page.locator("[data-port='all']").count():
                page.click("[data-port='all']")
            page.wait_for_timeout(400)
            ok("판 0.3.114", page.title().endswith("v" + CFG_VER), page.title())
            btns = page.locator(".c01-docbtn")
            pick = None
            for j in range(btns.count()):
                m = re.search(r"(\d+)", btns.nth(j).inner_text())
                if m and int(m.group(1)) >= 2:
                    pick = btns.nth(j)
                    break
            ok("📄 서류 2 개 이상인 줄 있음 (fixtures)", pick is not None, btns.count())
            with ctx.expect_page(timeout=10000) as pi:
                pick.click()
            tab = pi.value
            watch(tab, "DOC")
            tab.wait_for_selector(".c01-dv-tabs", timeout=10000)
            tab.wait_for_function("() => { const i = document.querySelector('#dv-doc .c01-pv-img'); return i && (i.tagName === 'CANVAS' || (i.complete && i.naturalWidth > 0)); }", timeout=10000)
            tab.wait_for_timeout(200)
            ok("Z1 拡大 ボタン (− · % · ＋ · 全体表示) · 「🖨 印刷」 켜짐",
               all(tab.locator("#dv-z-" + s).count() == 1 for s in ("out", "v", "in", "fit")) and tab.locator("#dv-print").count() == 1
               and not tab.locator("#dv-print").is_disabled() and "印刷" in tab.locator("#dv-print").inner_text(), tab.locator(".c01-dv-tabs").inner_text()[:200])
            rot0 = tab.evaluate("(() => { const i = document.querySelector('#dv-doc .c01-pv-img'); return [i.getAttribute('data-rot'), i.style.transform]; })()")
            box = tab.locator("#dv-stage").bounding_box()
            cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            tab.mouse.move(cx, cy)
            for _ in range(6):
                tab.mouse.wheel(0, -120)
                tab.wait_for_timeout(30)
            z = float(tab.get_attribute("#dv-stage", "data-zoom") or 0)
            tf = tab.evaluate("document.getElementById('dv-doc').style.transform")
            rot1 = tab.evaluate("(() => { const i = document.querySelector('#dv-doc .c01-pv-img'); return [i.getAttribute('data-rot'), i.style.transform]; })()")
            ok("Z2 휠 = 확대 (data-zoom > 1 · #dv-doc scale) · 원본 회전 그대로", z > 1.5 and "scale(" in tf and rot1 == rot0 and tab.locator("#dv-z-v").inner_text() != "100%", [z, tf, rot0, rot1])
            tab.mouse.move(cx, cy)
            tab.mouse.down()
            tab.mouse.move(cx + 80, cy + 120, steps=6)
            tab.mouse.up()
            tf2 = tab.evaluate("document.getElementById('dv-doc').style.transform")
            ok("Z2 끌기 = 이동 (위치 바뀜 · 배율 그대로)", tf2 != tf and float(tab.get_attribute("#dv-stage", "data-zoom")) == z, [tf, tf2])
            tab.screenshot(path=str(shots / "r12y165_zoom.png"))
            tab.click("#pv-next")
            tab.wait_for_timeout(300)
            tf3 = tab.evaluate("document.getElementById('dv-doc').style.transform")
            on1 = "on" in (tab.locator(".c01-dv-tabs [data-go='1']").get_attribute("class") or "")
            ok("Z3 다음 서류 (›) = 배율 · 위치 그대로", on1 and tf3 == tf2 and float(tab.get_attribute("#dv-stage", "data-zoom")) == z, [on1, tf2, tf3])
            tab.click(".c01-dv-tabs [data-go='0']")
            tab.wait_for_timeout(300)
            ok("Z3 탭으로 돌아가도 그대로", tab.evaluate("document.getElementById('dv-doc').style.transform") == tf2)
            tab.keyboard.press("ArrowRight")
            tab.wait_for_timeout(200)
            on0 = "on" in (tab.locator(".c01-dv-tabs [data-go='0']").get_attribute("class") or "")
            tf4 = tab.evaluate("document.getElementById('dv-doc').style.transform")
            ok("Z4 확대 중 → 키 = 이동 (서류 그대로)", on0 and tf4 != tf2, [on0, tf2, tf4])
            tab.click("#dv-z-fit")
            tab.wait_for_timeout(100)
            ok("Z3 「全体表示」 = 1 배 (transform 없음)", tab.get_attribute("#dv-stage", "data-zoom") == "1.00" and tab.evaluate("document.getElementById('dv-doc').style.transform") == "")
            tab.keyboard.press("ArrowRight")
            tab.wait_for_timeout(300)
            ok("Z4 1 배 → 키 = 다음 서류", "on" in (tab.locator(".c01-dv-tabs [data-go='1']").get_attribute("class") or ""))
            tab.keyboard.press("ArrowLeft")
            tab.wait_for_timeout(300)
            tab.wait_for_function("() => { const i = document.querySelector('#dv-doc .c01-pv-img'); return i && (i.tagName === 'CANVAS' || (i.complete && i.naturalWidth > 0)); }", timeout=10000)
            # 확대한 채로 인쇄 → 인쇄에는 확대 없음
            tab.mouse.move(cx, cy)
            for _ in range(4):
                tab.mouse.wheel(0, -120)
            tab.emulate_media(media="print")
            vis = tab.evaluate("""(() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
                return { top: v('.c01-pv-top'), bar: v('.c01-pv-bar'), nav: v('.c01-pv-nav'), foot: v('.c01-pv-foot'), img: v('#dv-doc .c01-pv-img'),
                         tf: getComputedStyle(document.getElementById('dv-doc')).transform }; })()""")
            ok("P1 인쇄 화면 = 원본만 (머리 · 단추 · ‹ › · 바닥글 숨김) · 확대 없음",
               vis["img"] and not (vis["top"] or vis["bar"] or vis["nav"] or vis["foot"]) and vis["tf"] in ("none", ""), vis)
            tab.screenshot(path=str(shots / "r12y165_print_media.png"), full_page=True)
            pdf = tab.pdf(path=str(shots / "r12y165_print.pdf"), format="A4")
            npages = len(re.findall(rb"/Type\s*/Page[^s]", pdf))
            ok("P2 인쇄 결과 = 1 쪽", npages == 1, npages)
            tab.emulate_media(media="screen")
            tab.evaluate("() => { window.__pc = 0; window.print = function () { window.__pc++; }; }")
            tab.click("#dv-print")
            ok("P2 「🖨 印刷」 = window.print 1 번", tab.evaluate("window.__pc") == 1, [tab.evaluate("window.__pc"), tab.locator("#dv-print").is_disabled()])
            tab.close()
            other404 = [u for u in RES.get("r404", []) if not u.endswith("/_data/packers.json")]
            errs = [e for e in RES["console_errors"] if not ("Failed to load resource" in e and not other404)]
            ok("P3 console error 0 (packers.json 404 밖)", not errs and not other404, (errs + other404)[:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(bad), "shots": str(shots)}, ensure_ascii=False))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
