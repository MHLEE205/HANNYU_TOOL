# ✦ Powered by LEENAI Automation System — v0.3.108 (R12Y141 · D-262 (나) 「写真を移す」 · Part 1-2 スロット変更 の並び)
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 M1 「⋯」 = 写真を移す 버튼 (CT · 사진 있음 · 같은 IV 다른 CT 줄 있음)
 M2 창 = 작은 사진 · 체크 · 옮길 곳 = 같은 IV 다른 CT 줄 (자기 줄 없음 · No 표시)
 M3 「移す」 = _actions assign_photos {paths} (엔진 schema 그대로 · 몇 장 = paths 수 · 어디서 = 경로 폴더 CT · 어디로 = ct) · by · at · 엔진 schema 통과 · 확인창 「要確認」
 M4 「移した記録」 → 元に戻す = undo {action_id}
 M5 엔진 쪽 = 이 꼴 (CT 줄 폴더 경로) 을 받는 키 (act_assign_from_row) · 두 줄 再確認 키 (s3_photo_move_recheck) 가 엔진 config 에 있음
 S1 スロット変更 창 = 실황표 줄 순 (seq) · 배열 순서와 다르게 만들어 대조 · 「No n」 = 실황표 No
 S2 空き = 제자리 · 색 (c01-slotfree) · 「枠n」 작게 · いまの枠 표시
 S3 IVに連結 · スロット変更 = 같은 순서 함수 (slotOrder) · 실황표 = slotSeq (slotOrder 의 바탕)
사용: python tests/test_r12y141.py [--engine 엔진 레포]"""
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
IV = "TST2611-01"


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


def prep(root):
    jp = root / "_data" / "jikkyou.json"
    j = json.loads(jp.read_text(encoding="utf-8"))
    iv = next(x for x in j["ivs"] if x["iv_no"] == IV)
    # 실황표 순 (seq) 을 slots 배열 순서와 다르게: 배열 = 원래 · seq = 거꾸로
    n = len(iv["slots"])
    for i, s in enumerate(iv["slots"]):
        s["seq"] = n - i
    jp.write_text(json.dumps(j, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return iv


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y141_"))
    root = tmp / "data"
    shutil.copytree(TOOL / "fixtures", root)
    iv = prep(root)
    rows = [r for r in iv["rows"] if r.get("ct")]
    seq_order = [s["slot_guid"] for s in sorted(iv["slots"], key=lambda s: s["seq"])]
    used = {r.get("slot_guid") for r in iv["rows"]}
    cfg = (Path(a.engine) / "engine" / "config.py").read_text(encoding="utf-8")
    ok("M5 엔진 config: act_assign_from_row · s3_photo_move_recheck 키", '"act_assign_from_row"' in cfg and '"s3_photo_move_recheck"' in cfg)
    app = (TOOL / "js" / "app.js").read_text(encoding="utf-8")
    ok("S3 IVに連結 · スロット変更 = slotOrder (같은 함수) · slotOrder 바탕 = slotSeq (실황표와 같음)",
       "var sl = slotOrder(iv);" in app and "return slotOrder(iv).map(function (s)" in app and "var seq = slotSeq(iv);\n    return (iv.slots || [])" in app.replace("\r\n", "\n"))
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
            ok("판 0.3.108", page.title().endswith("v" + CFG_VER), page.title())
            ok("S1 slotOrder = seq 순 (배열 순서와 다름)", page.evaluate("ivn => C01.slotOrder(C01.state.jik.ivs.find(x => x.iv_no === ivn)).map(s => s.slot_guid)", IV) == seq_order
               and seq_order != [s["slot_guid"] for s in iv["slots"]], seq_order)
            keyjs = 'ct => [...document.querySelectorAll("tbody[data-iv=\'%s\'] tr.c01-row")].map(t => t.getAttribute("data-key")).find(k => k && k.includes(ct))' % IV
            # ── スロット変更 창 ──
            r0 = rows[0]
            page.evaluate("() => { window.confirm = () => true; }")
            k0 = page.evaluate(keyjs, r0["ct"])
            sb = page.locator(f"tr.c01-row[data-key='{k0}'] [data-slot]").first
            if sb.count():
                sb.click()
                page.wait_for_selector("[data-slotpick]", timeout=5000)
                btns = page.evaluate("() => [...document.querySelectorAll('[data-slotpick]')].map(b => [b.getAttribute('data-slotpick'), b.className, b.innerText, b.disabled])")
                ok("S1 창 순서 = 실황표 순 (seq)", [b[0] for b in btns] == seq_order, [b[0][:6] for b in btns])
                free = [b for b in btns if b[0] not in used]
                ok("S2 空き = 제자리 · c01-slotfree · 「空き」", bool(free) and all("c01-slotfree" in b[1] and "空き" in b[2] for b in free), free)
                ok("S2 「枠n」 작게 (모든 칸)", all("枠" in b[2] for b in btns))
                cur = [b for b in btns if b[3]]
                ok("S2 いまの枠 = 지금 줄 칸 (눌리지 않음 · 문구)", len(cur) == 1 and cur[0][0] == r0["slot_guid"] and "いまの枠" in cur[0][2], cur)
                tno = page.evaluate("ivn => { const iv = C01.state.jik.ivs.find(x => x.iv_no === ivn); return C01.slotTableNo(iv, null); }", IV)
                ok("S1 「No n」 = 실황표 No (slotTableNo)", all((f"No {tno[b[0]]}" in b[2]) for b in btns if b[0] in tno) and len(tno) >= 1, tno)
                page.click("#c01-modal [data-close]")
            else:
                ok("S1 スロット変更 버튼 찾음", False, "slot button 없음")
            # ── 写真を移す ──
            ids0 = {x.get("action_id") for x in actions(root)}
            page.locator(f"[data-rowmenu='{k0}']").click()
            page.wait_for_selector("#rm-otherct")
            ok("M1 「⋯」 = 写真を移す 버튼", page.locator("#rm-movephotos").count() == 1)
            page.click("#rm-movephotos")
            page.wait_for_selector("#mv-go", timeout=10000)
            n_ph = page.locator("[data-mvchk]").count()
            tg = page.evaluate("() => [...document.querySelectorAll('input[name=\"mv-to\"]')].map(x => [x.value, x.closest('label').innerText])")
            ok("M2 작은 사진 · 체크 (사진 수)", n_ph == r0["photos"], [n_ph, r0["photos"]])
            ok("M2 옮길 곳 = 같은 IV 다른 CT 줄 (자기 줄 없음 · No 표시)", sorted(t[0] for t in tg) == sorted(r["container_id"] for r in rows[1:]) and all("No " in t[1] for t in tg), tg)
            ok("M2 「移す」 처음 = 눌리지 않음", page.locator("#mv-go").is_disabled())
            page.locator("[data-mvchk='0']").check()
            page.locator("[data-mvchk='2']").check()
            page.locator(f"input[name='mv-to'][value='{rows[1]['container_id']}']").check()
            ok("M2 2 장 고름 = 「2枚を移す」", page.locator("#mv-go").inner_text() == "2枚を移す" and not page.locator("#mv-go").is_disabled(), page.locator("#mv-go").inner_text())
            page.evaluate("() => { if (!C01.state.me) C01.state.me = {code: 'STAFF_A', email: 'staff_a@example.invalid', name: 'STAFF_A'}; window.__cf = []; window.confirm = m => { window.__cf.push(m); return true; }; }")
            page.click("#mv-go")
            page.wait_for_timeout(700)
            new = [x for x in actions(root) if x.get("action_id") not in ids0]
            cf = page.evaluate("() => window.__cf")
            sys.path.insert(0, a.engine)
            from engine.output import schema_check as SC  # noqa: E402
            v = (new[0].get("value") if new else {}) or {}
            ok("M3 _actions assign_photos (누가 · 언제 · 몇 장 · 어디 → 어디) · 엔진 schema 통과",
               len(new) == 1 and new[0]["action"] == "assign_photos" and new[0]["iv"] == IV and new[0]["ct"] == rows[1]["ct"] and list(v) == ["paths"]
               and len(v.get("paths") or []) == 2 and all(x.split("/")[:2] == [IV, r0["ct"]] for x in v["paths"])
               and new[0].get("by") and new[0].get("at") and SC.check_obj(new[0], "action") == [], [new, SC.check_obj(new[0], "action") if new else None])
            ok("M3 확인창 = 「要確認」 안내", len(cf) == 1 and "要確認" in cf[0], cf)
            # ── 元に戻す ──
            page.locator(f"[data-rowmenu='{k0}']").click()
            page.wait_for_selector("#rm-movephotos")
            page.click("#rm-movephotos")
            page.wait_for_selector("[data-mvundo]", timeout=10000)
            rec = page.locator("#mv-recs").inner_text()
            ok("M4 「移した記録」 = 2枚 · from → to", "2枚" in rec and r0["ct"] in rec and rows[1]["ct"] in rec, rec)
            ids1 = {x.get("action_id") for x in actions(root)}
            page.click("[data-mvundo='0']")
            page.wait_for_timeout(700)
            un = [x for x in actions(root) if x.get("action_id") not in ids1]
            ok("M4 元に戻す = undo {action_id}", len(un) == 1 and un[0]["action"] == "undo" and un[0]["value"] == {"action_id": new[0]["action_id"]} and SC.check_obj(un[0], "action") == [], un)
            page.wait_for_timeout(300)
            page.locator(f"[data-rowmenu='{k0}']").click()
            page.wait_for_selector("#rm-movephotos")
            page.click("#rm-movephotos")
            page.wait_for_selector("#mv-go", timeout=10000)
            ok("M4 되돌린 뒤 「移した記録」 없음", page.locator("#mv-recs").count() == 0)
            br.close()
    finally:
        srv.terminate()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    n_ok = sum(1 for c in RES["checks"] if c["ok"])
    print(f"== {n_ok}/{len(RES['checks'])} OK")
    sys.exit(0 if n_ok == len(RES["checks"]) else 1)


if __name__ == "__main__":
    main()
