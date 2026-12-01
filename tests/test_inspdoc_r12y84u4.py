# ✦ Powered by LEENAI Automation System — v0.3.94 (R12Y84U4 · #425) 「検査書類（COTECNA）」 카드 선택
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 I1 meta.insp_doc 있음 = 業者・IV未定 · 未分類FAX 카드에 「検査書類（COTECNA）」 버튼 + IV 고르기 (같은 送信元 최근 IV 가 위 · 候補)
 I2 IV 안 고르고 누름 = 안내 글 · action 0
 I3 추천 IV 고르고 누름 = insp_doc 1 (iv · queue_id · value.sha16 = 카드 파일 · names · pick recent) · 엔진 action 스키마 오류 0
 I4 완료 뒤 「元に戻す」 = undo (value.action_id) · 직접 입력 IV (실황표 IV) = pick input · 없는 IV = 안내 · action 0
 I5 meta.insp_doc 없음 = 버튼 · 고르기 안 보임 (예전 화면 그대로)
 I6 버튼 이름 = 엔진 manual_ja.md [btn:検査書類（COTECNA）] = tool_guide button · 콘솔 오류 0
사용: python tests/test_inspdoc_r12y84u4.py [--engine C:/LEENAI_C01_V2/engine]"""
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
BY = "staff_a@fake"
BTN = "検査書類（COTECNA）"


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


def prep(root, meta_on=True):
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    jp, qp, mp = root / "_data" / "jikkyou.json", root / "_data" / "queue.json", root / "_data" / "meta.json"
    j, q, m = (json.loads(p.read_text(encoding="utf-8")) for p in (jp, qp, mp))
    hold = next(x for x in q["items"] if x["kind"] == "業者・IV未定")
    fax = next(x for x in q["items"] if x["kind"] == "未分類FAX")
    ivs = [x["iv_no"] for x in j["ivs"]]
    other = next(x for x in ivs if x not in (hold.get("candidates") or []))
    hold["insp_iv_recent"] = [other]
    fax["insp_iv_recent"] = []
    if meta_on:
        m["insp_doc"] = True
    else:
        m.pop("insp_doc", None)
    for p, o in ((qp, q), (mp, m)):
        p.write_text(dump(o), encoding="utf-8")
    return j, q, m, hold, fax, other, ivs


def open_page(br, port):
    page = br.new_context(viewport={"width": 1600, "height": 1000}).new_page()
    page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.2).close()
            break
        except OSError:
            time.sleep(0.1)
    page.goto(f"http://127.0.0.1:{port}/")
    page.wait_for_selector("#c01-open-server", timeout=20000)
    page.click("#c01-open-server")
    page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
    page.evaluate("() => { if (!C01.state.me) C01.state.me = {code: 'STAFF_A', name: 'Staff A', email: '" + BY + "'}; window.confirm = () => true; }")
    return page


def open_card(page, qid, kind="all"):
    page.evaluate("([q, k]) => { C01.state.view = 'input'; C01.state.qkind = k; C01.state.qiv = null; C01.state.qsel = q; C01.app.render(); }", [qid, kind])
    page.wait_for_selector("#q-skip", timeout=10000)


def serve(root, adir):
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return port, srv


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y84u4_"))
    root, adir, root2, adir2 = tmp / "data", tmp / "acts", tmp / "data2", tmp / "acts2"
    shutil.copytree(src, root)
    shutil.copytree(src, root2)
    j, q, m, hold, fax, other, ivs = prep(root)
    prep(root2, meta_on=False)
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    from engine.ask import tool_guide as TG  # noqa: E402
    sch = {nm: json.loads((Path(a.engine) / "engine" / "output" / "schema" / f"{nm}.schema.json").read_text(encoding="utf-8")) for nm in ("queue", "action", "meta")}
    er = [e for e in SC.errors({**q, "items": [hold, fax]}, sch["queue"]) + SC.errors(m, sch["meta"]) if "insp" in e]   # fixtures 의 옛 칸 (rotation) 은 이 시험 밖
    ok("I0 시험 카드 · meta = 엔진 queue · meta 스키마 (insp_iv_recent · insp_doc) 오류 0", not er, er[:4])
    man = (Path(a.engine) / "engine" / "ask" / "manual_ja.md").read_text(encoding="utf-8")
    port, srv = serve(root, adir)
    port2, srv2 = serve(root2, adir2)
    shots = TOOL / "tests" / "_shots"
    shots.mkdir(exist_ok=True)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = open_page(br, port)
            open_card(page, hold["queue_id"])
            b = page.locator("#q-inspdoc")
            ok("I1 業者・IV未定 카드 = 「検査書類（COTECNA）」 버튼", b.count() == 1 and b.inner_text() == BTN, b.count())
            chips = [x.get_attribute("data-inspiv") for x in page.locator("[data-inspiv]").all()]
            ok("I1 IV 고르기 = 같은 送信元 최근 IV 먼저 · 그다음 候補", chips == [other] + [c for c in (hold.get("candidates") or []) if c != other], chips)
            ok("I1 고르기 글 = 「同じ送信元の最近の IV」 · 「候補の IV」", "同じ送信元の最近の IV" in page.locator("#q-inspbox").text_content()
               and "候補の IV" in page.locator("#q-inspbox").text_content())
            n0 = len(actions(adir))
            b.click()
            page.wait_for_timeout(300)
            ok("I2 IV 안 고르고 누름 = 안내 · action 0", len(actions(adir)) == n0 and "IV を選んでください" in page.locator("#c01-main").inner_text())
            page.locator(f"[data-inspiv='{other}']").click()
            page.screenshot(path=str(shots / "r12y84u4_inspdoc_card.png"))
            page.locator("#q-inspdoc").click()
            page.wait_for_timeout(900)
            new = [x for x in actions(adir) if x.get("action") == "insp_doc"]
            x = new[0] if new else {}
            fh = list(dict.fromkeys(f["sha16"] for f in hold["files"] if f.get("sha16")))
            ok("I3 insp_doc 1 = iv (최근 IV) · queue_id · sha16 = 카드 파일 · names · pick recent",
               len(new) == 1 and x["iv"] == other and x["queue_id"] == hold["queue_id"] and x["value"]["sha16"] == fh
               and x["value"]["pick"] == "recent" and x["value"]["names"] == [f["name"] for f in hold["files"] if f.get("name")] and x["by"] == BY, x)
            se = SC.errors(x, sch["action"]) if x else ["없음"]
            ok("I3 엔진 action 스키마 오류 0", not se, se[:3])
            open_card(page, hold["queue_id"], "done")
            ud = page.locator("#q-undo")
            ok("I4 완료 카드 = 「元に戻す」 · 「検査書類（COTECNA）」 버튼 없음", ud.count() == 1 and page.locator("#q-inspdoc").count() == 0
               and "検査書類（COTECNA）に入れました" in page.locator("#c01-main").inner_text())
            ud.click()
            page.wait_for_timeout(900)
            un = [y for y in actions(adir) if y.get("action") == "undo"]
            ok("I4 元に戻す = undo (value.action_id = insp_doc)", len(un) == 1 and un[0]["value"]["action_id"] == x.get("action_id")
               and not SC.errors(un[0], sch["action"]), un)
            # 未分類FAX: 없는 IV = 안내 · 실황표 IV 직접 입력 = pick input
            open_card(page, fax["queue_id"])
            ok("I1 未分類FAX 카드에도 버튼", page.locator("#q-inspdoc").count() == 1)
            page.evaluate("() => { var d = document.getElementById('q-inspbox'); if (d) d.open = true; }")
            n1 = len(actions(adir))
            page.fill("#q-inspiv", "NOSUCH-IV-0")
            page.locator("#q-inspdoc").click()
            page.wait_for_timeout(300)
            ok("I4 없는 IV = 안내 · action 0", len(actions(adir)) == n1 and "その IV が見つかりません" in page.locator("#c01-main").inner_text())
            page.evaluate("() => { var d = document.getElementById('q-inspbox'); if (d) d.open = true; }")
            page.fill("#q-inspiv", ivs[0].lower())
            page.locator("#q-inspdoc").click()
            page.wait_for_timeout(900)
            f2 = [y for y in actions(adir) if y.get("action") == "insp_doc" and y["queue_id"] == fax["queue_id"]]
            ok("I4 직접 입력 (소문자) = 실황표 IV 로 · pick input", len(f2) == 1 and f2[0]["iv"] == ivs[0] and f2[0]["value"]["pick"] == "input", f2)
            # I5 meta 없음
            page2 = open_page(br, port2)
            open_card(page2, hold["queue_id"])
            ok("I5 meta.insp_doc 없음 = 버튼 · 고르기 안 보임", page2.locator("#q-inspdoc").count() == 0 and page2.locator("#q-inspbox").count() == 0)
            # I6
            tg = [g for g in TG.GUIDE if g.get("key") == "insp_doc"]
            ok("I6 버튼 이름 3곳 같음 (화면 = manual [btn:] = tool_guide)", f"[btn:{BTN}]" in man and tg and tg[0]["button"] == BTN)
            br.close()
    finally:
        srv.terminate()
        srv2.terminate()
    errs = [e for e in RES["console_errors"] if "favicon" not in e]
    ok("I6 콘솔 오류 0", not errs, errs[:3])
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(f"{len(RES['checks']) - len(bad)}/{len(RES['checks'])}")
    (TOOL / "tests" / "_shots" / "r12y84u4_result.json").write_text(json.dumps(RES, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
