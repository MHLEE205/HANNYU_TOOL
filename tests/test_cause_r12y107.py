# ✦ Powered by LEENAI Automation System — v0.3.100 (R12Y107 · エンジン v0.5.222 p3t_lb_crosscheck) 値の違い カードの 原因 (cause_label) 1 行
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS 호출 0. 확인:
 C1 시험 항목 = 엔진 queue 스키마 (cause_label) 오류 0
 C2 cause_label 없음 = 카드 글 바이트 같음 (지금 글 「… が出典によって違います …」 · 항목 2 = 「まとめて確認」 그대로)
 C3 t_w 항목 1 + cause_label = 그 원인 글 (搬入票の 風袋重量 を確認)
 C4 항목 2 (seal + t_w) + t_w cause_label = 「まとめて確認」 글 뒤에 원인 글 · 카드 수 · 칩 · 단추 그대로 · 콘솔 오류 0
사용: python tests/test_cause_r12y107.py [--engine C:/LEENAI_C01_PROD/code]"""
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
CAUSE = "写真の板読み疑い（搬入票を確認）"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def prep(root, with_cause):
    """가명 fixtures 의 줄 2개에 値の違い 항목을 더함: A = t_w 하나 · B = seal + t_w 둘 (with_cause 면 t_w 항목에 cause_label)."""
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    jp, qp = root / "_data" / "jikkyou.json", root / "_data" / "queue.json"
    j, q = json.loads(jp.read_text(encoding="utf-8")), json.loads(qp.read_text(encoding="utf-8"))
    qcid = {x.get("container_id") for x in q["items"]}
    rows = [(iv_, r) for iv_ in j["ivs"] for r in iv_["rows"] if r.get("ct") and r["container_id"] not in qcid and not r.get("human")][:2]
    items = []
    for k, (iv_, r) in enumerate(rows):
        for f in (("t_w",) if k == 0 else ("seal", "t_w")):
            v = r.get(f) or ("4000" if f == "t_w" else "SL0001")
            it = {"queue_id": f"10710{k}{'a' if f == 'seal' else 'b'}aabbccddeeff"[:16], "kind": "値の違い", "iv_no": iv_["iv_no"], "ct": r["ct"], "field": f, "container_id": r["container_id"],
                  "values": {"写真": [str(v) + "0"], "搬入票": [str(v)]}, "candidates": [str(v) + "0", str(v)], "files": [], "note": "SOURCE_MISMATCH", "resolved": None,
                  "superseded": [], "cy_cut": iv_.get("cy_cut"), "cy_open": iv_.get("cy_open"), "issuer": None, "field_sources": {}, "field_source_text": {}}
            if with_cause and f == "t_w":
                it["cause_label"] = CAUSE
            items.append(it)
    q["items"] += items
    q["kinds"] = list(dict.fromkeys(list(q.get("kinds") or []) + ["値の違い"]))
    jp.write_text(dump(j), encoding="utf-8")
    qp.write_text(dump(q), encoding="utf-8")
    return items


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
    page.evaluate("() => { if (!C01.state.me) C01.state.me = {code: 'STAFF_A', name: 'Staff A', email: '" + BY + "'}; }")
    return page


def card_view(page, qid):
    page.evaluate("a => { C01.state.view = 'input'; C01.state.qkind = 'all'; C01.state.qiv = null; C01.state.qsel = a; C01.app.render(); }", qid)
    page.wait_for_selector("#q-submit", timeout=10000)
    n_cards = page.evaluate("() => C01.state.cards.filter(function (c) { return !c.done; }).length")
    return {"note": page.locator(".c01-qnote").first.inner_text(), "cards": n_cards, "submit": page.locator("#q-submit").inner_text(),
            "chips": page.locator(".c01-csecs .c01-chip").count()}


def run(with_cause, eng):
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y107_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(TOOL / "fixtures", root)
    items = prep(root, with_cause)
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            page = open_page(br, port)
            a = card_view(page, items[0]["queue_id"])
            b = card_view(page, items[1]["queue_id"])
            br.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    return items, a, b


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_PROD\code")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    sch = json.loads((Path(a.engine) / "engine" / "output" / "schema" / "queue.schema.json").read_text(encoding="utf-8"))
    items1, a1, b1 = run(True, a.engine)
    er = SC.errors({"items": items1, "kinds": ["値の違い"], "count": {"値の違い": len(items1)}}, sch)
    er = [e for e in er if "items" in str(e) or "cause_label" in str(e)]
    ok("C1 시험 항목 = 엔진 queue 스키마 (cause_label) 오류 0 · 스키마에 cause_label 있음", not er and "cause_label" in json.dumps(sch), er[:4])
    items0, a0, b0 = run(False, a.engine)
    ok("C2 cause_label 없음 = 지금 글 (항목 1 = 出典によって違います · 항목 2 = まとめて確認)",
       a0["note"] == "風袋重量 が出典によって違います。原本を見て、正しい方を選ぶか入力してください。"
       and b0["note"] == "このコンテナの 2 項目をまとめて確認します。原本を見て、正しい値を選ぶか入力してください。", [a0["note"], b0["note"]])
    ok("C3 t_w 항목 1 + cause_label = 원인 글", a1["note"] == CAUSE + " — 写真の重量プレートの読み取りが怪しいため、搬入票の 風袋重量 を確認してください。", a1["note"])
    ok("C4 항목 2 + t_w cause_label = 「まとめて確認」 뒤에 원인 글",
       b1["note"] == b0["note"] + " " + CAUSE + " — 写真の重量プレートの読み取りが怪しいため、搬入票の 風袋重量 を確認してください。", b1["note"])
    ok("C4 카드 수 · 단추 · 칩 그대로 (cause_label 있음 = 없음)", (a1["cards"], a1["submit"], a1["chips"], b1["cards"], b1["submit"], b1["chips"]) ==
       (a0["cards"], a0["submit"], a0["chips"], b0["cards"], b0["submit"], b0["chips"]), [a0, a1, b0, b1])
    errs = [e for e in RES["console_errors"] if not ("Failed to load resource" in e and "404" in e)]
    ok("C4 콘솔 오류 0", not errs, errs[:3])
    ng = [c for c in RES["checks"] if not c["ok"]]
    print(json.dumps({"checks": len(RES["checks"]), "ng": len(ng)}, ensure_ascii=False))
    sys.exit(1 if ng else 0)


if __name__ == "__main__":
    main()
