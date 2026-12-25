# ✦ Powered by LEENAI Automation System — v0.3.122 (R12Y191U12) 写真後送 「開かない理由」 + 「この値で確認」 · 国内販売 下書き 失敗の記録
"""Playwright · 가명 fixtures (tools/make_test_data.py) · serve_local (127.0.0.1 · --actions 사본) — 실제 SharePoint · Graph · COMPASS · 메일 0.
 W1 막힌 IV (엔진 photo_later.why) = 「写真後送できない理由: {CT} — {그 줄 이유 글}」 + 「この値で確認」 (OTHER_RECHECK · 사진 0)
 W2 why 없음 (옛 엔진) = 아무것도 안 보임 (지금 그대로) · waiting_n 0 = 안 보임 · 열린 IV 의 버튼 그대로
 W3 여러 CT = 최대 3 줄 + 「ほか n 行」 · 다른 이유 = WHY 글 · 사진 있는 OTHER_RECHECK = 버튼 없음
 W4 「この値で確認」 → 확인창 (5 항목 · 이유) → 「確認済にする」 = confirm_value 5 (ct · seal · n_w · t_w · bales · 搬入票 · 행 값) · 엔진 스키마 0 · 그 뒤 「確認済（反映待ち）」
 W5 (엔진 레포) TOOL 이 쓴 confirm_value 5 를 엔진 Applier 로 반영 → 写真後送 열림 (엔진 시험 test_v05286 과 같은 판단)
 D1 国内販売 下書き 성공 = domestic_fail 0 · domestic_sent 1
 D2 실패 길마다 domestic_fail 1 (build · check · link · attach · verify · send) · stage · msg ≤ 300 · ver · 엔진 스키마 0
 C  콘솔 오류 0
사용: python tests/test_r12y191u12.py [--engine 엔진 레포]"""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOL / "tests"))
import test_plater_r12y130u2 as P  # noqa: E402
import test_domestic_r12y132u2 as H  # noqa: E402

RES = {"checks": [], "console_errors": []}
TXT = "重量の計算が合いません"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def prep_block(root):
    j, m, iv, cts = P.prep(root, "on")
    jp = root / "_data" / "jikkyou.json"
    b = iv["rows"][0]
    b.update(status="受信中", engine_status="受信中", has_photos=False, photos=0, reasons=["MIN_SOURCES", "WEIGHT_MISMATCH"],
             reason_text=["値を確かめる資料が足りません", TXT], human=None)
    iv["photo_later"] = {"eligible": False, "reason": "OTHER_RECHECK", "opens_at": P.OPEN, "cts": [], "waiting_n": 1,
                         "why": [{"container_id": b["container_id"], "ct": b["ct"], "reason": "OTHER_RECHECK", "codes": ["WEIGHT_MISMATCH"], "text": [TXT]}]}
    i1 = j["ivs"][1]
    i1["photo_later"] = {"eligible": False, "reason": "OTHER_RECHECK", "opens_at": P.OPEN, "cts": [], "waiting_n": 1}        # 옛 엔진 (why 없음)
    i2 = j["ivs"][2]
    r2 = i2["rows"][0]
    r2.update(has_photos=True)
    i2["photo_later"] = {"eligible": False, "reason": "SEAL_MISSING", "opens_at": P.OPEN, "cts": [], "waiting_n": 2, "why": [
        {"container_id": "zz-1", "ct": "TSTU0000011", "reason": "SEAL_MISSING", "codes": [], "text": []},
        {"container_id": r2["container_id"], "ct": r2["ct"], "reason": "OTHER_RECHECK", "codes": ["AUTO_CORRECTED"], "text": ["CT を直しました"]},
        {"container_id": "zz-2", "ct": None, "reason": "NO_SLOT", "codes": [], "text": []},
        {"container_id": "zz-3", "ct": "TSTU0000012", "reason": "DOC_CONFLICT", "codes": [], "text": []}]}
    i3 = j["ivs"][3]
    i3["photo_later"] = {"eligible": False, "reason": "OTHER_RECHECK", "opens_at": P.OPEN, "cts": [], "waiting_n": 0,
                         "why": [{"container_id": "zz-4", "ct": "TSTU0000013", "reason": "OTHER_RECHECK", "codes": ["X"], "text": ["x"]}]}
    jp.write_text(json.dumps(j, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return j, iv, b


def plater_part(br, engine):
    src = TOOL / "fixtures"
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y191u12_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(src, root)
    j, iv, b = prep_block(root)
    port, srv = P.serve(root, adir)
    sys.path.insert(0, engine)
    from engine.output import schema_check as SC  # noqa: E402
    try:
        page = P.open_page(br, port, "2026-11-06T13:30:00+09:00")
        tb = P.ivbody(page, iv["iv_no"])
        w = tb.locator("[data-plater-why]")
        t = w.first.inner_text() if w.count() else ""
        ok("W1 막힌 IV = 「写真後送できない理由: {CT} — 重量の計算が合いません」 1 줄", w.count() == 1 and t == "写真後送できない理由: " + b["ct"] + " — " + TXT, t)
        ok("W1 「この値で確認」 버튼 · 「写真後送で確認」 버튼 0", tb.locator("[data-plater-keep]").count() == 1 and tb.locator("button[data-plater]").count() == 0)
        ok("W2 why 없음 (옛 엔진) = 표시 0", P.ivbody(page, j["ivs"][1]["iv_no"]).locator("[data-plater-whys],[data-plater-why]").count() == 0)
        ok("W2 waiting_n 0 = 표시 0", P.ivbody(page, j["ivs"][3]["iv_no"]).locator("[data-plater-whys]").count() == 0)
        t2 = P.ivbody(page, j["ivs"][2]["iv_no"])
        ws = t2.locator("[data-plater-why]")
        txt = [ws.nth(i).inner_text() for i in range(ws.count())]
        ok("W3 4 줄 = 3 줄 + 「ほか 1 行」", ws.count() == 3 and "ほか 1 行" in t2.locator("[data-plater-whys]").inner_text(), txt)
        ok("W3 SEAL_MISSING = WHY 글 · CT 없음 = （CT 不明）", len(txt) == 3 and "TSTU0000011 — 搬入票にシール番号がありません" in txt[0] and "（CT 不明） — 枠が決まっていない行があります" in txt[2], txt)
        ok("W3 OTHER_RECHECK 이유 글 · 사진 있는 줄 = 버튼 0", len(txt) == 3 and txt[1].endswith("— CT を直しました") and t2.locator("[data-plater-keep]").count() == 0, txt)
        page.screenshot(path=str(TOOL / "tests" / "_shots" / "r12y191u12_why.png"))
        tb.locator("[data-plater-keep]").click()
        page.wait_for_selector("[data-plater-keeptbl]", timeout=5000)
        mt = page.locator("#c01-modal").inner_text()
        ok("W4 확인창 = 이유 + 5 항목 값", TXT in page.locator("[data-plater-keepwhy]").inner_text() and b["ct"] in mt and str(b["seal"]) in mt and str(b["bales"]) in mt
           and page.locator("#plater-keep-go").is_enabled(), mt[:200])
        page.screenshot(path=str(TOOL / "tests" / "_shots" / "r12y191u12_keep.png"))
        page.click("#plater-keep-go")
        page.wait_for_timeout(1500)
        cv = [x for x in P.actions(adir) if x.get("action") == "confirm_value"]
        got = sorted((x["field"], x["value"], x["source"], x["ct"], x["iv"]) for x in cv)
        want = sorted((f, (str(b[f]) if f == "ct" else b[f]), "搬入票", b["ct"], iv["iv_no"]) for f in ("ct", "seal", "n_w", "t_w", "bales"))
        ok("W4 confirm_value 5 (ct · seal · n_w · t_w · bales · 搬入票 · 행 값)", got == want, got)
        errs = [e for x in cv for e in SC.check_obj(x, "action")]
        ok("W4 엔진 action 스키마 오류 0 · queue_id 5 다름", not errs and len({x["queue_id"] for x in cv}) == 5, errs[:3])
        ok("W4 그 뒤 = 「確認済（反映待ち）」 · 버튼 0", P.ivbody(page, iv["iv_no"]).locator("[data-plater-kept]").count() == 1
           and P.ivbody(page, iv["iv_no"]).locator("[data-plater-keep]").count() == 0)
        page.close()
        w5(engine, cv)
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)


def w5(engine, cv):
    """TOOL 이 쓴 confirm_value 5 의 꼴 (field · source · queue_id) 그대로 엔진에 반영 → 写真後送 열림."""
    try:
        import pytest  # noqa: F401
        sys.path.insert(0, engine)
        from engine import config
        from engine.actions.apply import Applier
        from engine.output import photo_later as PLT
        import importlib
        T = importlib.import_module("tests.test_v0231_r12y130u2")
        real = config.setting
        fl = {"out_photo_later": True, "act_photo_later": True, "cut_sweep_holidays": []}
        config.setting = lambda k: fl[k] if k in fl else real(k)
        tmp = Path(tempfile.mkdtemp(prefix="c01_w5_"))
        try:
            d = T._docs(T.CT2, "SA2")
            c, _ = T._db(tmp, [("c1", T.CT1, "受信中", ["MIN_SOURCES"], 0, 1, T._docs(T.CT1, "SA1"), None),
                               ("c2", T.CT2, "受信中", ["MIN_SOURCES", "WEIGHT_MISMATCH"], 0, 1, d, None)])
            root = T._root(tmp)
            before = PLT.judge_db(c, T.IV)[0]["reason"]
            res = []
            for i, x in enumerate(sorted(cv, key=lambda y: y["field"])):
                a = dict(x, iv=T.IV, ct=T.CT2, value=(T.CT2 if x["field"] == "ct" else d[x["field"]]), by=T.BY, action_id=f"w5-{i:07d}", at=f"2026-12-11T13:0{i}:00+09:00")
                res.append(Applier(c, root, admins=[], now=f"2026-12-11T13:0{i}:01+09:00").one(a["action_id"], json.dumps(a), a)["result"])
            c.commit()
            j = PLT.judge_db(c, T.IV)[0]
            ok("W5 엔진 반영: 막힘 (OTHER_RECHECK) → confirm_value 5 applied → 열림", before == "OTHER_RECHECK" and res == ["applied"] * 5 and j["eligible"], (before, res, j.get("reason")))
            c.close()
        finally:
            config.setting = real
            shutil.rmtree(tmp, ignore_errors=True)
    except Exception as e:  # noqa: BLE001
        ok("W5 엔진 반영", False, f"{type(e).__name__}: {e}")


def domestic_part(br, engine):
    src = TOOL / "fixtures"
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y191u12d_"))
    root, adir = tmp / "data", tmp / "acts"
    shutil.copytree(src, root)
    H.prep(root, "on")
    port, srv = H.serve(root, adir)
    sys.path.insert(0, engine)
    from engine.output import schema_check as SC  # noqa: E402
    fails = lambda: [x for x in H.actions(adir) if x.get("action") == "domestic_fail"]  # noqa: E731
    try:
        page = H.open_page(br, port)
        page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
        H.opened(page)
        page.click("#c01-modal [data-ddraft]")
        page.wait_for_function("() => window.__sent.length === 1", timeout=20000)
        page.wait_for_timeout(800)
        ok("D1 下書き 성공 = domestic_fail 0 · domestic_sent 1", not fails() and len([x for x in H.actions(adir) if x.get("action") == "domestic_sent"]) == 1)
        page.evaluate("() => C01.app._api().closeModal()")
        cases = [
            ("build", "() => { window.__k = C01.app._api().S.src.customsFileBytes; C01.app._api().S.src.customsFileBytes = () => Promise.reject(new Error('404 写真')); }",
             "() => { C01.app._api().S.src.customsFileBytes = window.__k; }"),
            ("check", "() => { window.__z = C01.zipStore; C01.zipStore = () => new Uint8Array([1, 2, 3]); }", "() => { C01.zipStore = window.__z; }"),
            ("link", "() => { window.__m = C01.DOMESTIC.attachMaxMB; C01.DOMESTIC.attachMaxMB = 0.00001; C01.app._api().S.src.customsShareUpload = () => Promise.reject(new Error('SharePoint の権限がありません (403)')); }",
             "() => { C01.DOMESTIC.attachMaxMB = window.__m; }"),
            ("attach", "() => { window.__s = C01.app._api().S.src.domesticSend; C01.app._api().S.src.domesticSend = () => Promise.reject(new Error('添付を付けられません: 添付のアップロード失敗 (500)' + 'x'.repeat(400))); }",
             "() => { C01.app._api().S.src.domesticSend = window.__s; }"),
            ("verify", "() => { window.__s = C01.app._api().S.src.domesticSend; C01.app._api().S.src.domesticSend = () => Promise.reject(new Error('下書きの件名が違います — 送信しません')); }",
             "() => { C01.app._api().S.src.domesticSend = window.__s; }"),
            ("send", "() => { window.__s = C01.app._api().S.src.domesticSend; C01.app._api().S.src.domesticSend = () => Promise.reject(new Error('メールの権限がありません (403 · Mail.ReadWrite / Mail.Send)')); }",
             "() => { C01.app._api().S.src.domesticSend = window.__s; }"),
        ]
        for stage, pre, post in cases:
            n0 = len(fails())
            H.opened(page)
            page.evaluate(pre)
            page.click("#c01-modal [data-ddraft]")
            page.wait_for_function("() => { const s = C01.domestic._st(); return s && !s.busy && s.sendErr; }", timeout=20000)
            page.wait_for_timeout(800)
            page.evaluate(post)
            new = fails()[n0:]
            v = (new[0].get("value") or {}) if new else {}
            ok(f"D2 {stage} 실패 = domestic_fail 1 · stage {stage}:draft · ver 0.3.128", len(new) == 1 and v.get("stage") == stage + ":draft" and v.get("ver") == "0.3.128"
               and 0 < len(v.get("msg") or "") <= 300 and new[0].get("iv"), v)
            errs = SC.check_obj(new[0], "action") if new else ["없음"]
            ok(f"D2 {stage} 엔진 스키마 오류 0", errs == [], errs[:3])
            H.close(page)
        page.close()
    finally:
        srv.terminate()
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    (TOOL / "tests" / "_shots").mkdir(exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch()
        plater_part(br, a.engine)
        domestic_part(br, a.engine)
        br.close()
    errs = [e for e in RES["console_errors"] + P.RES["console_errors"] + H.RES["console_errors"] if "favicon" not in e and "404" not in e and "403" not in e and "500" not in e]
    ok("C 콘솔 오류 0", not errs, errs[:3])
    bad = [c for c in RES["checks"] if not c["ok"]]
    print(f"{len(RES['checks']) - len(bad)}/{len(RES['checks'])}")
    (TOOL / "tests" / "_shots" / "r12y191u12_result.json").write_text(json.dumps(RES, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
