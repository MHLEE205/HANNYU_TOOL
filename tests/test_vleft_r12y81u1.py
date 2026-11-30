# ✦ Powered by LEENAI Automation System — v0.3.93 (R12Y81U1 · #423) 「値の確認」 (fields_left) 확인 = 남은 칸마다 confirm_value
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 V1 카드 = 「「確認する」 で確認する項目 4」 표 (シール · 正味 · 風袋 · ベール数 · 값 · 출처) · SEAL_FORMAT = シール 줄 주황 + 이유 문
 V2 「確認して次へ」 → 확인 창 「確認する項目: シール · 正味 · 風袋 · ベール」 → 확인 1번 = confirm_value 4 (사람 값 있는 CT · 作業日 0)
    값 = 카드 final · queue_id = 첫 칸만 카드 · 나머지 칸마다 다름 (엔진 apply: 같은 queue_id 2번째 = superseded)
 V3 엔진 apply 규칙 재생 (같은 칸 사람 값 또는 같은 queue_id 반영 = superseded) → superseded 0 · 줄 確認済 (TOOL 화면)
 V4 담당자가 シール 을 ✎ 修正 한 뒤 확인 = 3 칸만 (シール 안 보냄) · 첫 칸 = 카드 queue_id
 V5 열린 카드 없는 줄 (need_fields 남음) 「このまま確認（OK）」 = 남은 칸마다 (CT 다시 보냄 0)
 V6 버튼 이름 = 엔진 manual_ja.md 의 [btn:…] (確認して次へ · このまま確認（OK）) · 확인 창 「確認済にする」 글
 V7 시험 카드 · 줄 = 엔진 queue · jikkyou 스키마 오류 0 · 콘솔 오류 0
사용: python tests/test_vleft_r12y81u1.py [--engine C:/LEENAI_C01_PROD/code]"""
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
QID = "81a1b1c1d1e1f101"
LEFT = ["seal", "n_w", "t_w", "bales"]
FINAL = {"seal": "TS123456", "n_w": 20480, "t_w": 3700, "bales": 21}
BY = "staff_a@fake"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def hkey(s):
    h = 0x811c9dc5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xffffffff
    return "%08x" % h


def edit_qid(cid, fd):
    k = f"edit|{cid}|{fd}"
    return hkey(k) + hkey(k + "|2")


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def actions(d):
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted(Path(d).rglob("*.json")) if "_rejected" not in p.parts] if Path(d).exists() else []


def hv(val, src="搬入票", aid="r12y81hv0001"):
    return {"value": val, "source": src, "by": BY, "at": "2026-11-08T12:54:00+09:00", "action_id": aid}


def prep(root):
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    jp, qp = root / "_data" / "jikkyou.json", root / "_data" / "queue.json"
    j, q = json.loads(jp.read_text(encoding="utf-8")), json.loads(qp.read_text(encoding="utf-8"))
    qcid = {x.get("container_id") for x in q["items"]}
    el = lambda iv_: [r for r in iv_["rows"] if r.get("ct") and r.get("slot_guid") and r["container_id"] not in qcid and not r.get("human")]   # noqa: E731
    iv1 = next(x for x in j["ivs"] if len(el(x)) >= 3)
    ra, rb, rc = el(iv1)[:3]
    need = ["ct"] + LEFT
    for i, r in enumerate((ra, rb, rc)):
        r.update({"status": "再確認", "engine_status": "再確認", "reasons": ["FIELD_RULE_NO_AUTO", "SEAL_FORMAT"] if i == 0 else ["FIELD_RULE_NO_AUTO"],
                  "need_fields": need, "seal": "TS12345" + str(6 + i), "n_w": FINAL["n_w"] + i, "t_w": FINAL["t_w"], "bales": FINAL["bales"],
                  "human": {"ct": hv(r["ct"], aid=f"r12y81hvct0{i}"), "work_date": hv(r.get("work_date") or "2026-11-08", aid=f"r12y81hvwd0{i}")}})
    fs = {"ct": [{"src": "搬入票", "value": ra["ct"], "agree": True}], "seal": [{"src": "写真", "value": ra["seal"], "agree": True}, {"src": "搬入票", "value": ra["seal"], "agree": True}],
          "n_w": [{"src": "搬入票", "value": ra["n_w"], "agree": True}], "t_w": [{"src": "搬入票", "value": ra["t_w"], "agree": True}],
          "bales": [{"src": "搬入票", "value": ra["bales"], "agree": True}]}
    fst = {"ct": "搬入票 のみ", "seal": "写真・搬入票 と一致", "n_w": "搬入票 のみ", "t_w": "搬入票 のみ", "bales": "搬入票 のみ"}

    def card(qid, r, codes):
        return {"queue_id": qid, "kind": "値の確認", "iv_no": iv1["iv_no"], "ct": r["ct"], "field": None, "container_id": r["container_id"], "values": {},
                "candidates": [], "files": [], "note": ",".join(codes), "field_sources": fs, "field_source_text": fst, "cy_cut": iv1.get("cy_cut"),
                "cy_open": iv1.get("cy_open"), "issuer": None, "fields_left": list(LEFT),
                "final": {"ct": r["ct"], "seal": r["seal"], "n_w": r["n_w"], "t_w": r["t_w"], "bales": r["bales"], "work_date": r.get("work_date")},
                "reason_codes": codes, "resolved": None, "superseded": []}
    qa = card(QID, ra, ra["reasons"])
    qb = card(QID[:-2] + "02", rb, rb["reasons"])
    q["items"] += [qa, qb]                       # rc = 카드 없음 (V5)
    q["kinds"] = list(dict.fromkeys(list(q.get("kinds") or []) + ["値の確認"]))
    jp.write_text(dump(j), encoding="utf-8")
    qp.write_text(dump(q), encoding="utf-8")
    return j, q, iv1, ra, rb, rc, qa, qb


def engine_replay(acts, rows):
    """엔진 apply.resolve (VALUE_ACTIONS · mode edit 아님) 규칙: win = 같은 줄 · 칸 사람 값 또는 같은 queue_id 의 반영된 action → superseded."""
    human = {(r["container_id"], f) for r in rows for f in (r.get("human") or {})}
    by_q = set()
    res = []
    for a in acts:
        cid = a["_cid"]
        if a.get("mode") != "edit" and ((cid, a["field"]) in human or a["queue_id"] in by_q):
            res.append("superseded")
            continue
        human.add((cid, a["field"]))
        by_q.add(a["queue_id"])
        res.append("applied")
    return res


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


def open_card(page, qid):
    page.evaluate("q => { C01.state.view = 'input'; C01.state.qkind = 'all'; C01.state.qiv = null; C01.state.qsel = q; C01.app.render(); }", qid)
    page.wait_for_selector(".c01-vchk", timeout=10000)


def row_status(page, cid):
    return page.evaluate("""c => { var iv = C01.state.jik.ivs.filter(function (x) { return x.rows.some(function (r) { return r.container_id === c; }); })[0];
        var r = iv.rows.filter(function (r) { return r.container_id === c; })[0]; return C01.statusOf(r, iv, C01.overlay()).st; }""", cid)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_PROD\code")
    a = ap.parse_args()
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y81u1_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(src, root)
    j, q, iv1, ra, rb, rc, qa, qb = prep(root)
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    sch = {nm: json.loads((Path(a.engine) / "engine" / "output" / "schema" / f"{nm}.schema.json").read_text(encoding="utf-8")) for nm in ("queue", "jikkyou", "action")}
    er = SC.errors({**q, "items": [qa, qb]}, sch["queue"]) + SC.errors({**j, "ivs": [iv1]}, sch["jikkyou"])
    ok("V7 시험 카드 · 줄 = 엔진 queue · jikkyou 스키마 (fields_left · final · reason_codes · need_fields) 오류 0", not er, er[:4])
    man = (Path(a.engine) / "engine" / "ask" / "manual_ja.md").read_text(encoding="utf-8")
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    shots = TOOL / "tests" / "_shots"
    shots.mkdir(exist_ok=True)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = open_page(br, port)
            # V1
            open_card(page, QID)
            tb = page.locator(".c01-vchk table.c01-vleft")
            fl = [x.get_attribute("data-vlf") for x in page.locator(".c01-vleft tr[data-vlf]").all()]
            ok("V1 「確認する」 で確認する項目 표 = シール · 正味 · 風袋 · ベール数 (순서 = fields_left)", tb.count() == 1 and fl == LEFT and "確認する項目 4" in tb.inner_text(), fl)
            t = tb.inner_text() if tb.count() else ""
            ok("V1 값 · 출처 보임 (シール 값 · 正味 20,480 · 写真・搬入票 と一致 · 搬入票 のみ)", ra["seal"] in t and "20,480" in t and "写真・搬入票 と一致" in t and "搬入票 のみ" in t, t)
            sw = page.locator(".c01-vleft tr[data-vlf='seal']")
            bgc = sw.locator("td").first.evaluate("e => getComputedStyle(e).backgroundColor") if sw.count() else ""
            ok("V1 SEAL_FORMAT = シール 줄 주황 (class w · 바탕색) + 「シール番号の形がこの船会社と違います。」",
               sw.get_attribute("class") == "w" and "シール番号の形がこの船会社と違います。" in sw.inner_text() and "240, 140, 30" in bgc
               and page.locator(".c01-vleft tr.w").count() == 1, [sw.get_attribute("class"), bgc])
            page.screenshot(path=str(shots / "r12y81u1_vleft_card.png"))
            open_card(page, qb["queue_id"])
            ok("V1 SEAL_FORMAT 없는 카드 = 주황 줄 0", page.locator(".c01-vleft tr.w").count() == 0 and page.locator(".c01-vleft tr[data-vlf]").count() == 4)
            # V2 · V3
            open_card(page, QID)
            sub = page.locator("#q-submit")
            ok("V6 카드 버튼 = 「確認して次へ」 · 매뉴얼 [btn:確認して次へ]", sub.inner_text() == "確認して次へ" and "[btn:確認して次へ]" in man, sub.inner_text())
            ids0 = {x["action_id"] for x in actions(adir)}
            sub.click()
            page.wait_for_selector(".c01-modal-keep", timeout=5000)
            mt = page.locator(".c01-modal-keep").inner_text()
            ok("V2 확인 창 = 「確認する項目: シール · 正味 · 風袋 · ベール」 · 「確認済にする」 (매뉴얼 글과 같음)",
               "確認する項目: シール · 正味 · 風袋 · ベール" in mt and page.locator("#keep-go").inner_text() == "確認済にする" and "「確認済にする」" in man, mt[:200])
            page.screenshot(path=str(shots / "r12y81u1_keep_modal.png"))
            page.click("#keep-go")
            page.wait_for_timeout(900)
            new = [x for x in actions(adir) if x["action_id"] not in ids0]
            ok("V2 확인 1번 = confirm_value 4 (シール · 正味 · 風袋 · ベール数 · CT · 作業日 0)",
               len(new) == 4 and all(x["action"] == "confirm_value" for x in new) and [x["field"] for x in new] == LEFT, [(x["action"], x["field"]) for x in new])
            ok("V2 값 = 카드 final", all(x["value"] == qa["final"][x["field"]] for x in new), [(x["field"], x["value"]) for x in new])
            qids = [x["queue_id"] for x in new]
            ok("V2 queue_id = 첫 칸 카드 · 나머지 칸마다 (edit|줄|칸) · 모두 다름",
               len(new) == 4 and qids[0] == QID and qids[1:] == [edit_qid(ra["container_id"], f) for f in LEFT[1:]] and len(set(qids)) == 4, qids)
            ok("V2 출처 = 카드 출처 (シール 写真 · 나머지 搬入票) · by · iv · ct", len(new) == 4 and new[0]["source"] == "写真" and all(x["source"] == "搬入票" for x in new[1:])
               and all(x["by"] == BY and x["iv"] == iv1["iv_no"] and x["ct"] == ra["ct"] for x in new), [x["source"] for x in new])
            se = [e for x in new for e in SC.errors(x, sch["action"])]
            ok("V2 action = 엔진 action 스키마 오류 0", not se, se[:3])
            rp = engine_replay([dict(x, _cid=ra["container_id"]) for x in new], [ra])
            ok("V3 엔진 apply 규칙 재생 = applied 4 · superseded 0", rp == ["applied"] * 4, rp)
            old = engine_replay([{"field": "ct", "queue_id": QID, "_cid": ra["container_id"]}], [ra])
            naive = engine_replay([dict(x, queue_id=QID, _cid=ra["container_id"]) for x in new], [ra])
            ok("V3 비교: 옛 방식 (CT 만) = superseded 1 · 4칸 같은 queue_id = superseded 3 (그래서 칸마다 다른 queue_id)", old == ["superseded"] and naive.count("superseded") == 3, [old, naive])
            st = row_status(page, ra["container_id"])
            ok("V3 줄 = 確認済 (엔진 반영 전에도 바로 · 남은 칸 0)", st == "確認済", st)
            # V4 담당자가 シール 을 ✎ 修正 → 확인
            open_card(page, qb["queue_id"])
            page.click(".c01-field[data-ef='seal'] .c01-edit")
            page.fill("#edit-in", "TS654321")
            page.click("#edit-save")
            page.wait_for_timeout(700)
            open_card(page, qb["queue_id"])
            sr = page.locator(".c01-vleft tr[data-vlf='seal']").inner_text()
            ok("V4 ✎ 修正 한 シール = 표에 고친 값 + 確認済", "TS654321" in sr and "確認済" in sr, sr)
            ids1 = {x["action_id"] for x in actions(adir)}
            page.click("#q-submit")
            page.wait_for_selector(".c01-modal-keep", timeout=5000)
            page.click("#keep-go")
            page.wait_for_timeout(900)
            new2 = [x for x in actions(adir) if x["action_id"] not in ids1]
            ok("V4 확인 = 3 칸 (正味 · 風袋 · ベール数 · シール 안 보냄) · 첫 칸 = 카드 queue_id",
               [x["field"] for x in new2] == ["n_w", "t_w", "bales"] and new2[0]["queue_id"] == qb["queue_id"] and len({x["queue_id"] for x in new2}) == 3, [(x["field"], x["queue_id"]) for x in new2])
            ok("V4 줄 = 確認済", row_status(page, rb["container_id"]) == "確認済")
            # V5 카드 없는 줄 · 옆 창 「このまま確認（OK）」
            page.keyboard.press("Escape")
            page.evaluate("() => { C01.state.view = 'main'; C01.state.filter = 'all'; C01.app.render(); }")
            page.click("#tab-main")
            k = page.evaluate("c => { var t = [...document.querySelectorAll('tr.c01-row')].find(x => (x.getAttribute('data-key') || '').indexOf(c) >= 0); return t ? t.getAttribute('data-key') : null; }", rc["ct"])
            page.evaluate("k => { C01.state.sel = k; C01.app.render(); }", k)
            page.wait_for_selector("#panel-keep", timeout=5000)
            ok("V6 옆 창 버튼 = 「このまま確認（OK）」 · 매뉴얼 [btn:このまま確認（OK）]", page.locator("#panel-keep").inner_text() == "このまま確認（OK）" and "[btn:このまま確認（OK）]" in man)
            ids2 = {x["action_id"] for x in actions(adir)}
            page.click("#panel-keep")
            page.wait_for_selector(".c01-modal-keep", timeout=5000)
            page.click("#keep-go")
            page.wait_for_timeout(900)
            new3 = [x for x in actions(adir) if x["action_id"] not in ids2]
            ok("V5 카드 없는 줄 = need_fields 남은 4 칸 (CT 다시 보냄 0) · queue_id 칸마다 (edit|줄|칸)",
               [x["field"] for x in new3] == LEFT and [x["queue_id"] for x in new3] == [edit_qid(rc["container_id"], f) for f in LEFT], [(x["field"], x["queue_id"]) for x in new3])
            rp3 = engine_replay([dict(x, _cid=rc["container_id"]) for x in new3], [rc])
            ok("V5 엔진 규칙 재생 = superseded 0 · 줄 確認済", rp3 == ["applied"] * 4 and row_status(page, rc["container_id"]) == "確認済", rp3)
            errs = [e for e in RES["console_errors"] if not ("Failed to load resource" in e and "404" in e)]
            ok("V7 콘솔 오류 0", not errs, errs[:3])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    ng = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(ng)}, ensure_ascii=False))
    sys.exit(1 if ng else 0)


if __name__ == "__main__":
    main()
