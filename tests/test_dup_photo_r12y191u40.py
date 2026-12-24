# ✦ Powered by LEENAI Automation System — v0.3.127 (R12Y191U40 Part 0) 受信中 「写真待ち」 + 「同じ写真が別IVで登録済み（業者に再送依頼）」
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 D1 rows[].dup_photo 가 있는 受信中 줄 = 「写真待ち · 同じ写真が別IVで登録済み（業者に再送依頼）」 (그 IV 에서 1 번)
 D2 같은 IV 의 다른 受信中 줄 (dup_photo 없음) · 다른 IV = 표시 없음
 D3 RULES.dupPhotoNote = false → 표시 없음
사용: python tests/test_dup_photo_r12y191u40.py"""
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
NOTE = "同じ写真が別IVで登録済み（業者に再送依頼）"


def prep(root):
    p = root / "_data" / "jikkyou.json"
    jd = json.loads(p.read_text(encoding="utf-8"))
    ivs = [x for x in jd["ivs"] if len(x.get("rows") or []) >= 2]
    iv = ivs[0]
    r0, r1 = iv["rows"][0], iv["rows"][1]
    for r in (r0, r1):
        r.update({"status": "受信中", "engine_status": "受信中", "has_docs": True, "has_photos": False, "photos": 0, "reasons": [], "reason_text": []})
    r0["dup_photo"] = {"n": 8, "text": NOTE}
    p.write_text(json.dumps(jd, ensure_ascii=False), encoding="utf-8")
    other = [x["iv_no"] for x in jd["ivs"] if x["iv_no"] != iv["iv_no"]]
    return iv["iv_no"], other[0] if other else None


def count(page, iv):
    return page.evaluate("""([iv, t]) => { const b = document.querySelector("tbody[data-iv='" + iv + "']");
      return b ? b.textContent.split(t).length - 1 : -1; }""", [iv, NOTE])


def wait_count(page, iv):
    return page.evaluate("""(iv) => { const b = document.querySelector("tbody[data-iv='" + iv + "']");
      return b ? b.textContent.split('写真待ち').length - 1 : -1; }""", iv)


def run(br, off):
    root = Path(tempfile.mkdtemp(prefix="c01_r12y191u40_")) / "r"
    shutil.copytree(TOOL / "fixtures", root)
    iv_no, other = prep(root)
    port = TGR.free_port()
    s = T68.serve(root, port)
    try:
        ctx, page = T68.open_page(br, port)
        if off:
            page.evaluate("() => { C01.RULES.dupPhotoNote = false; }")
        page.evaluate("() => C01.app.render()")
        page.wait_for_timeout(300)
        res = (count(page, iv_no), wait_count(page, iv_no), count(page, other) if other else 0)
        ctx.close()
        return res
    finally:
        s.terminate()


def main():
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    with sync_playwright() as p:
        br = p.chromium.launch()
        n, w, o = run(br, False)
        ok("D1 dup_photo 줄 = 표시 1 번", n == 1, n)
        ok("D2 같은 IV 受信中 두 줄 = 写真待ち 2 (다른 줄에는 표시 없음)", w == 2 and n == 1, (w, n))
        ok("D2 다른 IV 표시 없음", o == 0, o)
        n2, w2, _ = run(br, True)
        ok("D3 RULES.dupPhotoNote=false → 표시 없음 · 写真待ち 그대로", n2 == 0 and w2 == 2, (n2, w2))
        br.close()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"])}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
