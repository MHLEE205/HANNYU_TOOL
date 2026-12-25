# ✦ Powered by LEENAI Automation System — v0.3.129 (R12Y191U56A · 改善依頼 11 · 12) 写真・IV未定 カードにも 「搬入票ではない」
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 P1 写真・IV未定 (業者・IV未定 + photo_card) 카드 = 「搬入票ではない」 1 · 「当社の積込写真ではない」 1 · 搬入票 이유 단추 (data-nhq) 0
 P2 보통 業者・IV未定 카드 = 「搬入票ではない」 1 · 이유 단추 그대로 · 「当社の積込写真ではない」 0 (전과 같음)
 P3 写真・IV未定 카드에서 「搬入票ではない」 → 이유 창 → 누름 = action not_hannyuhyo 1 · value.sha16 = 카드 파일 sha16 · kind 없음 (보통 꼴)
사용: python tests/test_photo_notours_r12y191u56a.py"""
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
SHA_A, SHA_B = "aa00000000000001", "aa00000000000002"


def prep(root):
    p = root / "_data" / "queue.json"
    q = json.loads(p.read_text(encoding="utf-8"))
    base = [i for i in q["items"] if i["kind"] == "業者・IV未定"][0]
    ph = json.loads(json.dumps(base))
    ph.update({"queue_id": "ph00000000000001", "note": "UNREGISTERED_SENDER", "hold_code": "UNREGISTERED_SENDER",
               "files": [{"path": "_hold/0a1b2c3d4e5f/HOLD_0001.svg", "name": "image.png", "page": None, "bbox": None, "sha16": SHA_A},
                         {"path": "_hold/0a1b2c3d4e5f/HOLD_0001.svg", "name": "image.png", "page": None, "bbox": None, "sha16": SHA_B}],
               "photo_card": {"kind": "写真・IV未定", "cts": [], "cands": [], "photos": 2}})
    q["items"].append(ph)
    p.write_text(json.dumps(q, ensure_ascii=False), encoding="utf-8")
    return base["queue_id"], ph["queue_id"]


def show(page, qid):
    page.evaluate("q => { const S = C01.app._api().S; if (!S.me) S.me = { code: 'T1', name: 'T1', email: 'staff_a@fake' };"
                  " C01.state.view = 'input'; C01.state.qkind = 'all'; C01.state.qsel = q; C01.app.render(); }", qid)
    page.wait_for_selector("#q-skip")
    return {"notours": page.locator("#q-notours").count(), "notphoto": page.locator("#q-notphoto").count(),
            "nhq": page.locator("[data-nhq]").count(), "nphq": page.locator("[data-nphq]").count()}


def actions(root):
    out = []
    for f in sorted((root / "_actions").rglob("*.json")):
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        out.append(d)
    return out


def main():
    if not (TOOL / "fixtures" / "_data" / "queue.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    root = Path(tempfile.mkdtemp(prefix="c01_r12y191u56a_")) / "r"
    shutil.copytree(TOOL / "fixtures", root)
    normal, photo = prep(root)
    port = TGR.free_port()
    s = T68.serve(root, port)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            ctx, page = T68.open_page(br, port)
            a = show(page, photo)
            ok("P1 写真・IV未定 = 搬入票ではない 1 · 当社の積込写真ではない 1 · 搬入票 이유 단추 0 · 사진 이유 6",
               a == {"notours": 1, "notphoto": 1, "nhq": 0, "nphq": 6}, a)
            b = show(page, normal)
            ok("P2 보통 業者・IV未定 = 搬入票ではない 1 · 이유 단추 있음 · 사진 단추 0", b["notours"] == 1 and b["nhq"] > 0 and b["notphoto"] == 0 and b["nphq"] == 0, b)
            show(page, photo)
            n0 = len(actions(root))
            page.click("#q-notours")
            page.wait_for_selector("#c01-nhok")
            page.click("#c01-nhok")
            page.wait_for_timeout(800)
            new = [x for x in actions(root)[n0:] if x.get("action") == "not_hannyuhyo"]
            v = (new[0].get("value") or {}) if new else {}
            ok("P3 누름 = not_hannyuhyo 1 · sha16 = 카드 파일 · kind 없음 · queue_id 같음",
               len(new) == 1 and sorted(v.get("sha16") or []) == [SHA_A, SHA_B] and "kind" not in v and new[0].get("queue_id") == photo,
               new[:1])
            ctx.close()
            br.close()
    finally:
        s.terminate()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"])}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
