# ✦ Powered by LEENAI Automation System — v0.3.102 (R12Y130U2 · #465) 「写真後送」
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 P1 opens_at 전 = 「写真後送 可（MM/DD HH:MM〜）」 표시만 · 버튼 0
 P2 opens_at 뒤 = 「写真後送で確認」 · 행 = 受信中 · Compass入力 잠김
 P3 확인창 = CT 별 搬入票 5칸 + 문구 + 확인하는 사람 → 「確認しました」 = photo_later_confirm 1 (iv · cts · by) · 엔진 action 스키마 오류 0
 P4 반영 대기 = 행 「確認済（写真後送）」 · 「写真後送 1」 셈 · Compass入力 열림 · 「写真 後送 待ち」
 P5 「元に戻す」 = undo (value.action_id) · 행 = 受信中 으로
 P6 엔진 반영 + 사진 다름 + Compass入力 끝 = 빨강 「写真と確認値が違います（COMPASS・通関 送付済）」 · 元に戻す 없음 · 一致 = 「写真 着 · 一致」
 P7 通関 본문 = 「写真は入手次第送付いたします。」 (宜しく 앞) · 다른 IV = 그대로
 P8 meta.photo_later 없음 = 아무것도 안 보임 · 콘솔 오류 0
사용: python tests/test_plater_r12y130u2.py [--engine C:/LEENAI_C01_V2/engine]"""
import argparse
import json
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": [], "console_errors": []}
BY = "tst1@example.invalid"
OPEN = "2026-11-06T13:00:00+09:00"
MSG = "写真は未着です。搬入票の値で COMPASS 入力・通関書類送付を進めます。"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def actions(d):
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted(Path(d).rglob("*.json")) if "_rejected" not in p.parts] if Path(d).exists() else []


def prep(root, mode):
    """mode = on (확인 전) · off (meta 없음) · applied (엔진 반영 + 사진 다름 + Compass入力 끝)."""
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    jp, mp = root / "_data" / "jikkyou.json", root / "_data" / "meta.json"
    j, m = (json.loads(p.read_text(encoding="utf-8")) for p in (jp, mp))
    iv = j["ivs"][0]
    iv["compass_input"] = []
    for r in iv["rows"]:
        if r["status"] == "確認済":
            r["status"] = "自動OK"
            r["engine_status"] = "自動OK"
            r["human"] = None
    r = iv["rows"][-1]
    r.update(status="受信中", engine_status="受信中", has_photos=False, photos=0, reasons=["MIN_SOURCES"], human=None)
    cts = [{"container_id": r["container_id"], "ct": r["ct"], "seal": r["seal"], "n_w": r["n_w"], "t_w": r["t_w"], "bales": r["bales"]}]
    iv["photo_later"] = {"eligible": True, "reason": None, "opens_at": OPEN, "cts": [dict(cts[0], src=["搬入票", "Excel"])], "waiting_n": 1}
    other = j["ivs"][1]
    other["photo_later"] = {"eligible": False, "reason": "NO_HANNYU", "opens_at": OPEN, "cts": [], "waiting_n": 0}
    if mode == "off":
        for x in j["ivs"]:
            x.pop("photo_later", None)
        m.pop("photo_later", None)
    else:
        m["photo_later"] = {"on": True, "open_hour": "13:00", "act": True, "eligible": 1, "confirmed": 0, "rows_confirmed": 0, "waiting": 0, "match": 0, "differ": 0, "by_reason": {}}
    if mode == "applied":
        r.update(status="確認済", has_photos=True, photos=3,
                 photo_later={"action_id": "plater-0001", "by": BY, "at": "2026-11-06T13:10:00+09:00", "values": {k: cts[0][k] for k in ("ct", "seal", "n_w", "t_w", "bales")},
                              "check": {"state": "differ", "fields": ["seal"], "src": ["photo"]}})
        iv["photo_later"]["confirmed"] = {"action_id": "plater-0001", "by": BY, "at": "2026-11-06T13:10:00+09:00", "n": 1}
        iv["photo_later"]["check"] = {"state": "differ", "differ_n": 1}
        iv["compass_input"] = [{"action_id": "cd-0001", "by": BY, "at": "2026-11-06T13:20:00+09:00", "value": {"cells": [], "verify_only": True}}]
        iv2 = j["ivs"][3]
        r2 = iv2["rows"][1]
        r2.update(photo_later={"action_id": "plater-0002", "by": BY, "at": "2026-11-06T13:10:00+09:00", "values": {"ct": r2["ct"], "seal": r2["seal"]}, "check": {"state": "match", "fields": []}})
    for p, o in ((jp, j), (mp, m)):
        p.write_text(dump(o), encoding="utf-8")
    return j, m, iv, cts


def open_page(br, port, now):
    page = br.new_context(viewport={"width": 1700, "height": 1000}).new_page()
    page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    page.goto(f"http://127.0.0.1:{port}/")
    page.wait_for_selector("#c01-open-server", timeout=15000)
    page.click("#c01-open-server")
    page.wait_for_selector("body[data-c01-ready='1']", timeout=15000)
    page.evaluate("([by, now]) => { C01.PHOTO_LATER = {now: now}; if (!C01.state.me) C01.state.me = {code: 'STAFF_A', name: 'Staff A', email: by}; C01.state.port = 'all'; window.confirm = () => true; C01.app.render(); }", [BY, now])
    return page


def serve(root, adir):
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return port, srv


def ivbody(page, ivno):
    return page.locator(f"tbody[data-iv='{ivno}']")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y130u2_"))
    roots = {k: (tmp / ("data_" + k), tmp / ("acts_" + k)) for k in ("on", "off", "applied")}
    preps = {}
    for k, (root, _) in roots.items():
        shutil.copytree(src, root)
        preps[k] = prep(root, k)
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    sch = json.loads((Path(a.engine) / "engine" / "output" / "schema" / "action.schema.json").read_text(encoding="utf-8"))
    man = (Path(a.engine) / "engine" / "ask" / "manual_ja.md").read_text(encoding="utf-8")
    j, m, iv, cts = preps["on"]
    ivno = iv["iv_no"]
    srvs = []
    shots = TOOL / "tests" / "_shots"
    shots.mkdir(exist_ok=True)
    try:
        ports = {}
        for k, (root, adir) in roots.items():
            ports[k], s = serve(root, adir)
            srvs.append(s)
        adir = roots["on"][1]
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = open_page(br, ports["on"], "2026-11-06T12:30:00+09:00")
            tb = ivbody(page, ivno)
            ok("P1 13:00 전 = 「写真後送 可（11/06 13:00〜）」 · 버튼 0", tb.locator("[data-plater-soon]").count() == 1 and "写真後送 可（11/06 13:00〜）" in tb.locator("[data-plater-soon]").inner_text()
               and tb.locator("button[data-plater]").count() == 0, tb.locator(".c01-ivhead").inner_text())
            page.evaluate("() => { C01.PHOTO_LATER.now = '2026-11-06T13:30:00+09:00'; C01.app.render(); }")
            btn = tb.locator("button[data-plater]")
            ok("P2 13:00 뒤 = 「写真後送で確認」 버튼", btn.count() == 1 and btn.inner_text() == "写真後送で確認", btn.count())
            ok("P2 행 = 受信中 · Compass入力 잠김 (未完了あり)", tb.locator("tr.c01-row").last.get_attribute("data-status") == "受信中"
               and tb.locator("button.c01-blocked[data-compass]").count() == 1)
            ok("P2 다른 IV (eligible false) = 표시 0", ivbody(page, j["ivs"][1]["iv_no"]).locator("[data-plater],[data-plater-soon]").count() == 0)
            page.screenshot(path=str(shots / "r12y130u2_head.png"))
            btn.click()
            page.wait_for_selector("[data-plater-tbl]", timeout=5000)
            mt = page.locator("#c01-modal").inner_text()
            ok("P3 확인창 = CT · シール · 正味 · 風袋 · ベール + 문구 + 확인하는 사람", MSG in mt and cts[0]["ct"] in mt and str(cts[0]["seal"]) in mt
               and str(cts[0]["n_w"]) in mt and page.locator("[data-plater-me]").inner_text() == "Staff A"
               and page.locator("[data-plater-src]").inner_text() == "搬入票・Excel", mt[:200])
            page.screenshot(path=str(shots / "r12y130u2_modal.png"))
            page.click("#plater-ok")
            page.wait_for_timeout(900)
            new = [x for x in actions(adir) if x.get("action") == "photo_later_confirm"]
            x = new[0] if new else {}
            ok("P3 photo_later_confirm 1 (iv · cts = 搬入票 값 · by)", len(new) == 1 and x["iv"] == ivno and x["value"]["cts"] == cts and x["by"] == BY
               and x["value"]["opens_at"] == OPEN, x)
            se = SC.errors(x, sch) if x else ["없음"]
            ok("P3 엔진 action 스키마 오류 0", not se, se[:3])
            tb = ivbody(page, ivno)
            last = tb.locator("tr.c01-row").last
            ok("P4 행 = 確認済（写真後送）", last.get_attribute("data-status") == "確認済" and "確認済（写真後送）" in last.locator(".c-st").inner_text(), last.locator(".c-st").inner_text())
            ok("P4 셈 「写真後送 1」 (自動OK · 確認済 과 따로)", page.locator("#pl-count").count() == 1 and page.locator("#pl-count").inner_text() == "写真後送 1")
            ok("P4 Compass入力 열림 (⬇ Compass入力)", tb.locator("button.c01-btn-pri[data-compass]").count() == 1)
            ok("P4 IV 머리 = 「写真後送 確認済 · …」 + 「写真 後送 待ち」", tb.locator("button.c01-plater-ok").count() == 1 and tb.locator("[data-plater-wait]").count() == 1)
            page.screenshot(path=str(shots / "r12y130u2_after.png"))
            body = "通関業者 御中\n\nいつもお世話になっております。\n\n宜しくお願い致します。"
            lb = "([b, iv]) => C01.customs._laterBody(b, {iv: iv})"
            t1 = page.evaluate(lb, [body, ivno])
            ok("P7 확인 뒤 (사진 0) 본문 = 「写真は入手次第送付いたします。」 宜しく 앞 1줄 · 두 번 넣지 않음",
               t1 == body.replace("宜しく", "写真は入手次第送付いたします。\n宜しく") and page.evaluate(lb, [t1, ivno]) == t1, t1)
            ok("P7 다른 IV = 본문 그대로", page.evaluate(lb, [body, j["ivs"][1]["iv_no"]]) == body)
            tb.locator("button.c01-plater-ok").click()
            page.wait_for_selector("#plater-undo", timeout=5000)
            page.click("#plater-undo")
            page.wait_for_timeout(900)
            un = [y for y in actions(adir) if y.get("action") == "undo"]
            ok("P5 元に戻す = undo (value.action_id = 확인) · 스키마 0", len(un) == 1 and un[0]["value"]["action_id"] == x.get("action_id") and not SC.errors(un[0], sch), un)
            ok("P5 행 = 受信中 으로 · 버튼 다시", ivbody(page, ivno).locator("tr.c01-row").last.get_attribute("data-status") == "受信中"
               and ivbody(page, ivno).locator("button[data-plater]").inner_text() == "写真後送で確認")
            page.evaluate("() => { C01.app.render(); }")
            t0 = page.evaluate(lb, [body, ivno])
            ok("P7 확인 전 (취소 뒤) = 본문 그대로", t0 == body, t0)
            page.close()
            # 엔진 반영 화면
            pg = open_page(br, ports["applied"], "2026-11-06T13:30:00+09:00")
            jA = preps["applied"][0]
            tb = ivbody(pg, ivno)
            d = tb.locator(".c01-ivhead [data-plater-differ]")
            ok("P6 사진 다름 + Compass入力 끝 = 빨강 「写真と確認値が違います（COMPASS・通関 送付済）」", d.count() == 1 and d.inner_text() == "写真と確認値が違います（COMPASS・通関 送付済）", d.count())
            ok("P6 행 = 確認済（写真後送） + 행 빨강", "確認済（写真後送）" in tb.locator("tr.c01-row").last.inner_text() and tb.locator("[data-plater-rowdiffer]").count() == 1)
            ok("P6 一致 행 = 「写真 着 · 一致」", ivbody(pg, jA["ivs"][3]["iv_no"]).locator("[data-plater-rowmatch]").count() == 1)
            t3 = pg.evaluate(lb, [body, ivno])
            ok("P7 사진 도착 뒤 = 본문 그대로 (「入手次第」 없음)", t3 == body, t3)
            pg.screenshot(path=str(shots / "r12y130u2_applied.png"))
            tb.locator("button.c01-plater-ok").click()
            pg.wait_for_selector("[data-plater-rec]", timeout=5000)
            ok("P6 Compass入力 뒤 = 元に戻す 없음 · 안내", pg.locator("#plater-undo").count() == 0 and pg.locator("[data-plater-noundo]").count() == 1)
            pg.close()
            # meta 없음
            p3 = open_page(br, ports["off"], "2026-11-06T13:30:00+09:00")
            ok("P8 meta.photo_later 없음 = 표시 0 · 셈 0", p3.locator("[data-plater],[data-plater-soon],#pl-count").count() == 0)
            ok("P8 버튼 이름 = 엔진 manual_ja.md [btn:写真後送で確認]", "[btn:写真後送で確認]" in man)
            br.close()
    finally:
        for s in srvs:
            s.terminate()
    errs = [e for e in RES["console_errors"] if "favicon" not in e]
    ok("P8 콘솔 오류 0", not errs, errs[:3])
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(f"{len(RES['checks']) - len(bad)}/{len(RES['checks'])}")
    (TOOL / "tests" / "_shots" / "r12y130u2_result.json").write_text(json.dumps(RES, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
