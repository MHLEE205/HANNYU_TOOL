# ✦ Powered by LEENAI Automation System — v0.3.126 (R12Y191U36 Part 0-a) IV 見出し 「追加書類 n」 = 「IVに連結」 した書類を 元に戻す
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 L1 queue 에 그 카드가 없는 link_iv 기록 (_actions) → IV 견출 「追加書類 1」 버튼 · 다른 IV 에는 없음
 L2 버튼 → 창 1 줄 (파일 이름 · 방식 글) · 「元に戻す」 → 확인 창 → undo 기록 2 (link + 같은 queue 의 confirm_value) · value.action_id 같음
 L3 되돌린 뒤 버튼 사라짐 (overlay undone) · _actions 폴더에 undo 파일 2
 L4 RULES.linkUndoList = false → 버튼 없음
사용: python tests/test_link_undo_r12y191u36.py [--shots 폴더]"""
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
DAY = "2026-11-08"
AID = "lnk0001"
CID = "cfm0001"
QID = "q-gone-0001"


def prep(root):
    jd = json.loads((root / "_data" / "jikkyou.json").read_text(encoding="utf-8"))
    iv = [x for x in jd["ivs"] if [s for s in x.get("slots") or [] if s.get("slot_guid")]][0]
    sl = [s for s in iv["slots"] if s.get("slot_guid")][0]
    q = json.loads((root / "_data" / "queue.json").read_text(encoding="utf-8"))
    assert not [x for x in q.get("items") or [] if x.get("queue_id") == QID]
    d = root / "_actions" / DAY
    d.mkdir(parents=True, exist_ok=True)
    base = {"schema_version": 1, "by": "t1@example.invalid", "at": DAY + "T10:20:00+09:00", "field": None, "source": None}
    link = dict(base, action_id=AID, action="link_iv", iv=iv["iv_no"], ct=None, queue_id=QID,
                value={"sha16": ["0123456789abcdef"], "slot_guid": sl["slot_guid"], "bkg": iv.get("bkg_no"), "names": ["relay_dummy.xlsx"],
                       "packer_guess": None, "warn": [], "mode": "attach"})
    cfm = dict(base, action_id=CID, action="confirm_value", iv=iv["iv_no"], ct="TSTU1000006", field="n_w", queue_id=QID,
               value="1000", at=DAY + "T10:20:01+09:00")
    for a in (link, cfm):
        (d / f"{a['action_id']}.json").write_text(json.dumps(a, ensure_ascii=False), encoding="utf-8")
    other = [x["iv_no"] for x in jd["ivs"] if x["iv_no"] != iv["iv_no"]]
    return iv["iv_no"], other[0] if other else None


def btn(page, iv):
    return page.evaluate("""(iv) => { const b = document.querySelector("tbody[data-iv='" + iv + "'] [data-linkediv]");
      return b ? b.textContent.trim() : null; }""", iv)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y191u36_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        br = p.chromium.launch()
        root = Path(tempfile.mkdtemp(prefix="c01_r12y191u36_")) / "r"
        shutil.copytree(TOOL / "fixtures", root)
        iv_no, other = prep(root)
        port = TGR.free_port()
        s1 = T68.serve(root, port)
        try:
            ctx, page = T68.open_page(br, port)
            page.on("dialog", lambda d: d.accept())
            page.evaluate("() => { const S = C01.app._api().S; if (!S.me) S.me = { code: 'T1', name: 'T1', email: 't1@example.invalid' }; C01.app.render(); }")
            page.wait_for_timeout(300)
            b = btn(page, iv_no)
            ok("L1 연결한 IV 견출 = 「追加書類 1」", b == "追加書類 1", b)
            ok("L1 다른 IV 에는 버튼 없음", other is None or btn(page, other) is None, other)
            page.click(f"tbody[data-iv='{iv_no}'] [data-linkediv]")
            page.wait_for_selector("#linked-list", timeout=5000)
            li = page.evaluate("() => [...document.querySelectorAll('#linked-list li')].map(e => e.textContent)")
            ok("L2 창 1 줄 · 파일 이름 · 방식 글", len(li) == 1 and "relay_dummy.xlsx" in li[0] and "既にある行の追加書類" in li[0], li)
            page.screenshot(path=str(shots / "r12y191u36_linked_modal.png"))
            page.click("[data-lnkundo='0']")
            page.wait_for_timeout(1500)
            und = page.evaluate("""() => { const S = C01.app._api().S; return S.mine.concat(S.actions).map(x => x.action || x)
              .filter(a => a.action === 'undo').map(a => a.value.action_id); }""")
            ok("L2 undo 기록 = link + 같은 queue 의 confirm_value", sorted(set(und)) == sorted([AID, CID]), und)
            page.evaluate("() => C01.app.render()")
            page.wait_for_timeout(300)
            ok("L3 되돌린 뒤 버튼 사라짐", btn(page, iv_no) is None, btn(page, iv_no))
            files = []
            for f in (root / "_actions").rglob("*.json"):
                try:
                    x = json.loads(f.read_text(encoding="utf-8"))
                except ValueError:
                    continue
                if x.get("action") == "undo":
                    files.append(x["value"]["action_id"])
            ok("L3 _actions 에 undo 파일 2 (link · confirm_value)", sorted(files) == sorted([AID, CID]), files)
            ctx.close()
        finally:
            s1.terminate()
        root2 = Path(tempfile.mkdtemp(prefix="c01_r12y191u36_off_")) / "r"
        shutil.copytree(TOOL / "fixtures", root2)
        iv2, _ = prep(root2)
        port2 = TGR.free_port()
        s2 = T68.serve(root2, port2)
        try:
            ctx, page = T68.open_page(br, port2)
            page.evaluate("() => { C01.RULES.linkUndoList = false; C01.app.render(); }")
            page.wait_for_timeout(300)
            ok("L4 RULES.linkUndoList=false → 버튼 없음", btn(page, iv2) is None, btn(page, iv2))
            ctx.close()
        finally:
            s2.terminate()
        br.close()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"]), "shots": str(shots)}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
