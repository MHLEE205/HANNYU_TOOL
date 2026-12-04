# ✦ Powered by LEENAI Automation System — v0.3.98 (R12Y98 · エンジン v0.5.218 input_diff_recreate_group) 「枠の作り直し（n 本）」 묶음 카드
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 R1 시험 카드 = 엔진 queue 스키마 (recreate_group · slot.recreate · input_vals · new_vals) 오류 0
 R2 같은 recreate_group 3줄 = 카드 1장 · 목록 「枠の作り直し（3 本）」 · 入力後の差異 칩 수 = 묶음 1
 R3 펼침 = 줄 3 (CT · 새 枠) · 줄마다 6칸 (入力値 / 新しい枠 · 다른 칸 0) · 줄 단추 (COMPASSの配置を正とする · 再入力) 없음 · 항목 칩 없음 · 큰 단추 「まとめて COMPASS の配置を正とする（3 本）」
 R4 확인 창 1번 (취소 = 기록 0) → input_slot_take 3 (줄마다 queue_id · field · value null) · 엔진 action 스키마
 R5 끝난 묶음 = 줄마다 「元に戻す」 3 → 1개 누름 = undo 1 (그 줄 action)
 R6 일부 실패 (2줄 중 1줄 저장 못 함) → 저장된 1 + 실패 줄 = 1 本ずつ カード (c: 키) · 그 카드 「COMPASSの配置を正とする」
 R7 엔진 키 끔 (recreate_group 없음) = 지금과 같음 (줄마다 카드 · 묶음 표 없음)
 R8 카드 셈 = PROD 카드 셈 도구 규칙 (cards_tool_r9e · r: 키) 의 入力後の差異 수와 같음 · 콘솔 오류 0
사용: python tests/test_rc_r12y98.py [--engine C:/LEENAI_C01_PROD/code] [--cards-tool …/cards_tool_r9e.py]"""
import argparse
import hashlib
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
IDIFF = "入力後の差異"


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


def prep(root):
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    jp, qp = root / "_data" / "jikkyou.json", root / "_data" / "queue.json"
    j, q = json.loads(jp.read_text(encoding="utf-8")), json.loads(qp.read_text(encoding="utf-8"))
    qcid = {x.get("container_id") for x in q["items"]}
    el = lambda iv_: [r for r in iv_["rows"] if r.get("ct") and r.get("slot_guid") and r["container_id"] not in qcid and not r.get("human")]   # noqa: E731
    ivs = [x for x in j["ivs"] if len(el(x)) >= 2 and len(x.get("slots") or []) >= 2]
    pick = [(ivs[0], 3), (ivs[1 % len(ivs)], 2), (ivs[2 % len(ivs)], 2)]
    used, groups = set(), []
    for gi, (iv_, n) in enumerate(pick):
        rows = [r for r in el(iv_) if r["container_id"] not in used][:n]
        used |= {r["container_id"] for r in rows}
        key = hashlib.sha256(f"recreate|{iv_['iv_no']}|{gi}".encode()).hexdigest()[:16]
        items = []
        for k, r in enumerate(rows):
            new_slot = next(s_["slot_guid"] for s_ in iv_["slots"] if s_["slot_guid"] != r["slot_guid"])
            vals = {"ct": r["ct"], "seal": r.get("seal"), "n_w": r.get("n_w"), "g_w": r.get("n_w"), "t_w": r.get("t_w"), "bales": r.get("bales")}
            r.update({"status": "確認済", "engine_status": "自動OK", "reasons": [], "info": list(r.get("info") or []) + ["INPUT_FROZEN"],
                      "input_frozen": {"at": "2026-11-08T10:00:00+09:00", "done_at": "2026-11-08T09:58:00+09:00", "action_id": f"r12y98cd{gi}{k:03d}", "src": "apply"}})
            slot = {"input": r["slot_guid"], "new": new_slot, "why": "compass_slot"}
            if gi < 2:                                            # gi 2 = 엔진 키 끔 (묶음 없음)
                slot.update({"recreate": True, "input_vals": dict(vals), "new_vals": dict(vals, ct=str(vals["ct"]).lower() if k == 0 else vals["ct"])})
            items.append({"queue_id": f"9898{gi}{k:03d}aabbccdd"[:16], "kind": IDIFF, "iv_no": iv_["iv_no"], "ct": r["ct"], "field": None, "container_id": r["container_id"],
                          "values": {}, "candidates": [], "files": [], "note": "slot", "resolved": None, "superseded": [], "cy_cut": iv_.get("cy_cut"),
                          "cy_open": iv_.get("cy_open"), "issuer": None, "field_sources": {}, "field_source_text": {}, "input_diff": {"slot": slot}})
        if gi < 2:
            info = {"key": key, "iv": iv_["iv_no"], "n": len(items), "qids": [x["queue_id"] for x in items]}
            for x in items:
                x["recreate_group"] = info
        groups.append(items)
    q["items"] += [x for g in groups for x in g]
    q["kinds"] = list(dict.fromkeys(list(q.get("kinds") or []) + [IDIFF]))
    q.setdefault("count", {})[IDIFF] = sum(len(g) for g in groups)
    jp.write_text(dump(j), encoding="utf-8")
    qp.write_text(dump(q), encoding="utf-8")
    return j, q, groups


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
    page.evaluate("() => { if (!C01.state.me) C01.state.me = {code: 'STAFF_A', name: 'Staff A', email: '" + BY + "'}; window.__cf = []; window.confirm = m => { window.__cf.push(m); return true; }; }")
    return page


def open_card(page, qid, kind="all"):
    page.evaluate("a => { C01.state.view = 'input'; C01.state.qkind = a[1]; C01.state.qiv = null; C01.state.qsel = a[0]; C01.app.render(); }", [qid, kind])
    page.wait_for_selector("#q-submit", timeout=10000)


def card_info(page, qid):
    return page.evaluate("""q => { var cd = C01.state.cards.filter(function (c) { return c.items.some(function (y) { return y.queue_id === q; }); })[0];
        return cd ? {key: cd.key, n: cd.items.length, open: cd.open.length, done: cd.done} : null; }""", qid)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_PROD\code")
    ap.add_argument("--cards-tool", default=r"C:\LEENAI_C01_PROD\run\cards_tool_r9e.py")
    a = ap.parse_args()
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y98_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(src, root)
    j, q, groups = prep(root)
    g1, g2, g3 = groups
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    sch = {nm: json.loads((Path(a.engine) / "engine" / "output" / "schema" / f"{nm}.schema.json").read_text(encoding="utf-8")) for nm in ("queue", "action")}
    er = SC.errors({**q, "items": g1 + g2 + g3}, sch["queue"])
    ok("R1 시험 카드 = 엔진 queue 스키마 (recreate_group · recreate · input_vals · new_vals) 오류 0", not er and "recreate_group" in json.dumps(sch["queue"]), er[:4])
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    shots = TOOL / "tests" / "_shots"
    shots.mkdir(exist_ok=True)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = open_page(br, port)
            # R2
            open_card(page, g1[1]["queue_id"])
            ci = card_info(page, g1[0]["queue_id"])
            same = all(card_info(page, x["queue_id"]) == ci for x in g1)
            ok("R2 같은 recreate_group 3줄 = 카드 1장 (키 r:) · 줄 3", ci and ci["key"].startswith("r:") and ci["n"] == 3 and same, ci)
            li = page.locator(f".c01-item[data-card='{ci['key']}']").inner_text() if ci else ""
            ok("R2 목록 글 = 「枠の作り直し（3 本）」 · 1줄", "枠の作り直し（3 本）" in li and page.locator(f".c01-item[data-card='{ci['key']}']").count() == 1, li[:120])
            idiff_cards = page.evaluate("() => C01.state.cards.filter(function (c) { return !c.done && c.open.some(function (y) { return y.kind === '入力後の差異'; }); }).length")
            chip = page.locator(".c01-chip[data-kind='入力後の差異']").inner_text()
            ok("R2 入力後の差異 칩 수 = 묶음 2 + 키 끔 2 = 4 (줄 7)", idiff_cards == 4 and chip.endswith(" 4"), [idiff_cards, chip])
            # R3
            rows = page.locator("#q-rc details.c01-rcrow")
            trs = page.locator("#q-rc details.c01-rcrow").first.locator("tbody tr")
            ok("R3 펼침 = 줄 3 · 줄마다 6칸 · 다른 칸 0 (CT 대소문자 · 수 꼴 = 같음)", rows.count() == 3 and trs.count() == 6 and page.locator("#q-rc tr.d").count() == 0,
               [rows.count(), trs.count(), page.locator("#q-rc tr.d").count()])
            page.evaluate("() => document.querySelectorAll('#q-rc details').forEach(function (d) { d.open = true; })")
            t = page.locator("#q-rc").inner_text()
            ok("R3 표 글 = 入力値 · 新しい枠 · 総重量 · CT 3개", "入力値" in t and "新しい枠" in t and "総重量" in t and all(x["ct"] in t for x in g1), t[:160])
            sub = page.locator("#q-submit").inner_text()
            ok("R3 큰 단추 = 「まとめて COMPASS の配置を正とする（3 本）」 · 줄 단추 · 항목 칩 · 카드 元に戻す 없음",
               sub == "まとめて COMPASS の配置を正とする（3 本）" and page.locator("#q-idslot").count() == 0 and page.locator("#q-idtake").count() == 0
               and page.locator(".c01-csecs").count() == 0 and page.locator("#q-undo").count() == 0, sub)
            page.screenshot(path=str(shots / "r12y98_rc_card.png"))
            # R4
            ids0 = {x["action_id"] for x in actions(adir)}
            page.evaluate("() => { window.confirm = m => { window.__cf.push(m); return false; }; }")
            page.click("#q-submit")
            page.wait_for_timeout(300)
            n_cancel = len([x for x in actions(adir) if x["action_id"] not in ids0])
            page.evaluate("() => { window.confirm = m => { window.__cf.push(m); return true; }; }")
            page.click("#q-submit")
            page.wait_for_timeout(1500)
            cf = page.evaluate("() => window.__cf")
            new = [x for x in actions(adir) if x["action_id"] not in ids0]
            se = [e for x in new for e in SC.errors(x, sch["action"])]
            ok("R4 확인 창 1번 (취소 = 기록 0) → input_slot_take 3 · 줄마다 queue_id · field · value null · 엔진 스키마",
               n_cancel == 0 and len(cf) == 2 and "3 本" in cf[0] and len(new) == 3 and all(x["action"] == "input_slot_take" and x["field"] is None and x["value"] is None for x in new)
               and sorted(x["queue_id"] for x in new) == sorted(x["queue_id"] for x in g1) and all(x["iv"] == g1[0]["iv_no"] for x in new) and not se,
               [n_cancel, len(cf), [(x["action"], x["queue_id"]) for x in new], se[:2]])
            ok("R4 묶음 카드 = 완료", (card_info(page, g1[0]["queue_id"]) or {}).get("done") is True, card_info(page, g1[0]["queue_id"]))
            # R5
            open_card(page, g1[0]["queue_id"], "done")
            ub = page.locator("#q-rc [data-rcundo]")
            ok("R5 끝난 묶음 = 줄마다 「元に戻す」 3", ub.count() == 3, ub.count())
            ids1 = {x["action_id"] for x in actions(adir)}
            ub.first.click()
            page.wait_for_timeout(900)
            nu = [x for x in actions(adir) if x["action_id"] not in ids1]
            ok("R5 「元に戻す」 1개 = undo 1 (그 줄의 input_slot_take)", len(nu) == 1 and nu[0]["action"] == "undo" and nu[0]["value"]["action_id"] in {x["action_id"] for x in new},
               [(x["action"], x.get("value")) for x in nu])
            # R6 일부 실패
            bad = g2[1]["queue_id"]
            page.evaluate("""b => { var s = C01.state.src, w = s.writeAction.bind(s); window.__w0 = s.writeAction;
                s.writeAction = function (a) { return a.queue_id === b ? Promise.reject(new Error('test')) : w(a); }; }""", bad)
            open_card(page, g2[0]["queue_id"])
            ids2 = {x["action_id"] for x in actions(adir)}
            page.click("#q-submit")
            page.wait_for_timeout(1500)
            n2 = [x for x in actions(adir) if x["action_id"] not in ids2]
            cb = card_info(page, bad)
            sel = page.evaluate("() => C01.state.qsel")
            ok("R6 일부 실패 = 저장 1 (다른 줄) · 실패 줄 = 1 本ずつ カード (c: 키) · 그 카드가 열림",
               [x["queue_id"] for x in n2] == [g2[0]["queue_id"]] and cb and cb["key"].startswith("c:") and cb["n"] == 1 and sel == bad, [[x["queue_id"] for x in n2], cb, sel])
            page.evaluate("() => { C01.state.src.writeAction = window.__w0; }")
            open_card(page, bad)
            ok("R6 실패 줄 카드 = 「COMPASSの配置を正とする」 (지금과 같은 1 本 카드)", page.locator("#q-idslot").count() == 1 and page.locator("#q-rc").count() == 0)
            # R7 키 끔
            open_card(page, g3[0]["queue_id"])
            c3 = [card_info(page, x["queue_id"]) for x in g3]
            ok("R7 recreate_group 없음 = 줄마다 카드 (c: 키 2) · 묶음 표 없음 · 「入力値のまま」",
               all(c and c["key"].startswith("c:") and c["n"] == 1 for c in c3) and len({c["key"] for c in c3}) == 2 and page.locator("#q-rc").count() == 0
               and page.locator("#q-submit").inner_text() == "入力値のまま", c3)
            # R8 셈 도구 대조 (시작 상태 = 처리 전 queue)
            ct = subprocess.run([sys.executable, a.cards_tool, str(root / "_data" / "queue.json"), str(root / "_data" / "jikkyou.json"), "2026-11-08"], capture_output=True, text=True, encoding="utf-8")
            cto = json.loads(ct.stdout.strip().splitlines()[-1]) if ct.returncode == 0 else {}
            ok("R8 PROD 카드 셈 도구 入力後の差異 = TOOL 처음 셈 4 (묶음 = 1장)", (cto.get("by_kind") or {}).get(IDIFF) == 4, cto.get("by_kind"))
            errs = [e for e in RES["console_errors"] if not ("Failed to load resource" in e and "404" in e)]
            ok("R8 콘솔 오류 0", not errs, errs[:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    ng = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(ng)}, ensure_ascii=False))
    sys.exit(1 if ng else 0)


if __name__ == "__main__":
    main()
