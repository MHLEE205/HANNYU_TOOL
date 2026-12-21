# ✦ Powered by LEENAI Automation System — v0.3.124 (R12Y191U26B Part 0-6) 「いまの枠」 = エンジンが付けた枠変更 だけ (前の行の記録で選べなくなるのを防ぐ)
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 S0 함수 slotAct: 옛 기록 (데이터보다 15분 넘게 앞) + 엔진 줄에 그 기록 없음 = null (엔진 칸) · 엔진이 붙인 기록 (r.slot_change.action_id 같음) = 기록 ·
    아직 엔진이 안 읽은 새 기록 (데이터 15분 안 · 뒤) = 기록 · meta.generated_at 없음 = 기록 (지금처럼)
 S1 화면: 옛 줄 (書類だけ) 의 枠変更 기록 + 엔진 줄 칸 없음 → スロット変更 창 「いまの枠」 = 枠なし · 그 칸 버튼 누를 수 있음
 S2 화면: 엔진이 이어 붙인 줄 (slot_change.carried) → 그 칸 = いまの枠 (disabled) · 기록 글에 「前の行での枠変更を引き継ぎ」
사용: python tests/test_slot_carry_r12y191u26b.py [--shots 폴더]"""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_graph as TGR   # noqa: E402
import test_permit_r12y68 as T68   # noqa: E402

TOOL = Path(__file__).resolve().parent.parent
RES = T68.RES
ok = T68.ok
GEN = "2026-11-08T13:00:00+09:00"
OLD_AT = "2026-11-08T10:28:00+09:00"
CARRY = "前の行での枠変更を引き継ぎ"


def pick(jd):
    for iv in jd["ivs"]:
        ss = [s for s in iv.get("slots") or [] if s.get("slot_guid")]
        rs = [r for r in iv.get("rows") or [] if r.get("ct")]
        if len(ss) >= 2 and rs:
            return iv, rs[0], ss
    return None, None, None


def prep(root, carried):
    jp = root / "_data" / "jikkyou.json"
    jd = json.loads(jp.read_text(encoding="utf-8"))
    iv, r, ss = pick(jd)
    target = ss[-1]["slot_guid"]
    others = [x for x in iv["rows"] if x is not r]
    for x in others:                                   # 그 칸에 다른 줄 없게 (空き)
        if x.get("slot_guid") == target:
            x["slot_guid"] = None
    aid = "carry0001"
    if carried:
        r["slot_guid"] = target
        r["slot_change"] = {"action_id": aid, "by": "staff_a@example.invalid", "at": OLD_AT, "before": None, "after": target, "swap_ct": None, "carried": True}
    else:
        r["slot_guid"] = None
        r.pop("slot_change", None)
    jp.write_text(json.dumps(jd, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    mp = root / "_data" / "meta.json"
    m = json.loads(mp.read_text(encoding="utf-8"))
    m["generated_at"] = GEN
    mp.write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    act = {"schema_version": 1, "action_id": aid, "action": "slot_change", "iv": iv["iv_no"], "ct": r["ct"], "field": None, "source": None,
           "by": "staff_a@example.invalid", "at": OLD_AT, "queue_id": None, "value": {"slot_guid": target, "slot_before": None, "swap_ct": None}}
    d = root / "_actions" / "2026-11-08"
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{aid}.json").write_text(json.dumps(act, ensure_ascii=False), encoding="utf-8")
    return iv["iv_no"], r["ct"], target


def modal(page, iv_no, ct, target):
    page.evaluate("() => { const r = C01.RULES || (C01.RULES = {}); r.slotChange = 'all'; C01.app.render(); }")
    page.wait_for_timeout(200)
    btns = page.locator(f"tbody[data-iv='{iv_no}'] [data-slot]")
    key = None
    for i in range(btns.count()):
        b = btns.nth(i)
        row = b.locator("xpath=ancestor::tr[1]")
        if ct in row.inner_text():
            key = b
            break
    if key is None:
        return None
    key.click()
    page.wait_for_selector("#slot-cur", timeout=5000)
    out = page.evaluate("""(t) => { const b = document.querySelector('[data-slotpick="' + t + '"]');
      const h = document.querySelector('#slot-hist');
      return { cur: document.querySelector('#slot-cur').textContent, disabled: b ? b.disabled : null, hist: h ? h.textContent : '' }; }""", target)
    page.evaluate("() => { const c = document.querySelector('[data-close]'); if (c) c.click(); }")
    return out


def run_case(br, carried, shots):
    root = Path(tempfile.mkdtemp(prefix="c01_r12y191u26b_")) / "r"
    shutil.copytree(TOOL / "fixtures", root)
    iv_no, ct, target = prep(root, carried)
    port = TGR.free_port()
    s1 = T68.serve(root, port)
    try:
        ctx, page = T68.open_page(br, port)
        res = modal(page, iv_no, ct, target)
        if shots:
            page.screenshot(path=str(Path(shots) / f"r12y191u26b_slot_{'carried' if carried else 'old'}.png"))
        ctx.close()
        return res
    finally:
        s1.terminate()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y191u26b_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch()
        root = Path(tempfile.mkdtemp(prefix="c01_r12y191u26b_f_")) / "r"
        shutil.copytree(TOOL / "fixtures", root)
        prep(root, False)
        port = TGR.free_port()
        s1 = T68.serve(root, port)
        try:
            ctx, page = T68.open_page(br, port)
            r = page.evaluate("""(x) => { const f = C01.slotAct, o = {};
              const iv = { iv_no: 'TST2611-79' }, ct = 'TSTU1000006';
              const a = (at, id) => ({ action_id: id || 'a1', action: 'slot_change', at: at, value: { slot_guid: 's-4', slot_before: null } });
              const ov = (act) => ({ bySlot: { 'TST2611-79|TSTU1000006': act } });
              o.old = f(iv, { ct: ct, slot_guid: null }, ov(a(x.old)));
              o.attached = f(iv, { ct: ct, slot_guid: 's-4', slot_change: { action_id: 'a1' } }, ov(a(x.old)));
              o.otherAttached = f(iv, { ct: ct, slot_guid: 's-2', slot_change: { action_id: 'zz' } }, ov(a(x.old)));
              o.pending = f(iv, { ct: ct, slot_guid: null }, ov(a('2026-11-08T12:50:00+09:00')));
              o.after = f(iv, { ct: ct, slot_guid: null }, ov(a('2026-11-08T13:05:00+09:00')));
              o.none = f(iv, { ct: ct, slot_guid: null }, { bySlot: {} });
              return { old: o.old, attached: !!o.attached, otherAttached: o.otherAttached, pending: !!o.pending, after: !!o.after, none: o.none }; }""",
                              {"old": OLD_AT})
            ok("S0 옛 기록 · 엔진이 안 붙임 = 엔진 칸 (null)", r["old"] is None, r)
            ok("S0 엔진이 붙인 기록 = 기록", r["attached"] is True, r)
            ok("S0 엔진 줄에 다른 기록 · 이 기록 옛 것 = 엔진 칸", r["otherAttached"] is None, r)
            ok("S0 데이터 15분 안 새 기록 = 기록 (아직 반영 전)", r["pending"] is True, r)
            ok("S0 데이터 뒤 기록 = 기록", r["after"] is True, r)
            ok("S0 기록 없음 = null", r["none"] is None, r)
            ctx.close()
        finally:
            s1.terminate()
        m1 = run_case(br, False, shots)
        ok("S1 옛 줄 기록 · 엔진 칸 없음 → いまの枠 = 枠なし", bool(m1) and "枠なし" in m1["cur"], m1)
        ok("S1 그 칸 버튼 누를 수 있음 (disabled 아님)", bool(m1) and m1["disabled"] is False, m1)
        m2 = run_case(br, True, shots)
        ok("S2 이어 붙인 줄 → 그 칸 = いまの枠 (disabled)", bool(m2) and m2["disabled"] is True and "枠なし" not in m2["cur"], m2)
        ok("S2 기록 글에 「" + CARRY + "」", bool(m2) and CARRY in m2["hist"], m2)
        br.close()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"]), "shots": str(shots)}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
