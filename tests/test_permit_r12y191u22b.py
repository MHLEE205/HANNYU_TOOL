# ✦ Powered by LEENAI Automation System — v0.3.123 (R12Y191U22B) 「許可なし」 の横に 「ZIPの中身はACL/DRのみ（許可書はまだ）」 (エンジン iv.zip_no_permit · 表示だけ)
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 Z0 함수: 許可なし (CUT 지남 · CUT 当日 17:00) + zip_no_permit = 한 줄 붙음 · 칸 없음 = 그대로 (글 바이트 같음)
 Z1 다른 상태 (許可あり · 許可書 確認 · 許可待ち · 本日CUT 전 · 送付前) 는 zip_no_permit 이 있어도 글 그대로
 Z2 실제 머리줄 (CUT 当日 17:30): 許可なし IV 만 한 줄 · 경로 · 내부 코드 0   콘솔 오류 0
사용: python tests/test_permit_r12y191u22b.py [--shots 폴더]"""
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
A, B = "TST2611-01", "TST2611-02"
NOTE = "ZIPの中身はACL/DRのみ（許可書はまだ）"
SENT = [{"at": "2026-11-01T10:00:00+09:00", "from": "staff_a@example.invalid", "test": False}]
ok = T68.ok


def prep(root):
    jp = root / "_data" / "jikkyou.json"
    jd = json.loads(jp.read_text(encoding="utf-8"))
    by = {x["iv_no"]: x for x in jd["ivs"]}
    for iv in (A, B):
        by[iv]["customs_mail"] = SENT
        by[iv]["cy_cut"] = "2026-11-08"          # serve_local today 2026-11-08 · 17:00 뒤 = 許可なし (CUT 지난 IV 는 実況表 기본 보기 밖)
        by[iv].pop("permit", None)
    by[A]["zip_no_permit"] = True
    jp.write_text(json.dumps(jd, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    mp = root / "_data" / "meta.json"
    m = json.loads(mp.read_text(encoding="utf-8"))
    m["permit"] = {"on": True, "since": "2026-10-09", "check": "shadow", "kubun": "shadow", "staff": False, "none_hour": "17:00"}
    mp.write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y191u22b_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    root = Path(tempfile.mkdtemp(prefix="c01_r12y191u22b_")) / "r"
    shutil.copytree(TOOL / "fixtures", root)
    prep(root)
    port = TGR.free_port()
    s1 = T68.serve(root, port)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            ctx, page = T68.open_page(br, port)
            r = page.evaluate("""(sent) => { const f = C01.customs.permitBadge, o = {};
              const iv = (x) => Object.assign({ iv_no: 'TST2611-79', cy_cut: '2026-11-07', customs_mail: sent }, x || {});
              window.__hm = '10:00';
              o.none0 = f({ iv: iv() }); o.none1 = f({ iv: iv({ zip_no_permit: true }) });
              window.__hm = '17:00';
              o.today0 = f({ iv: iv({ cy_cut: '2026-11-08' }) }); o.today1 = f({ iv: iv({ cy_cut: '2026-11-08', zip_no_permit: true }) });
              window.__hm = '16:59';
              o.cut0 = f({ iv: iv({ cy_cut: '2026-11-08' }) }); o.cut1 = f({ iv: iv({ cy_cut: '2026-11-08', zip_no_permit: true }) });
              window.__hm = '10:00';
              o.wait0 = f({ iv: iv({ cy_cut: '2026-11-09' }) }); o.wait1 = f({ iv: iv({ cy_cut: '2026-11-09', zip_no_permit: true }) });
              const pk = { kind: 'PERMIT', received_at: '2026-11-07T10:00:00+09:00', change: [], need_human: [] };
              o.ok0 = f({ iv: iv({ permit: pk }) }); o.ok1 = f({ iv: iv({ permit: pk, zip_no_permit: true }) });
              const pc = { kind: null, change: [], need_human: [{ why: 'zip_password', received_at: '2026-11-07T09:00:00+09:00' }] };
              o.chk0 = f({ iv: iv({ cy_cut: '2026-11-09', permit: pc }) }); o.chk1 = f({ iv: iv({ cy_cut: '2026-11-09', permit: pc, zip_no_permit: true }) });
              o.nosend0 = f({ iv: iv({ cy_cut: '2026-11-09', customs_mail: [] }) }); o.nosend1 = f({ iv: iv({ cy_cut: '2026-11-09', customs_mail: [], zip_no_permit: true }) });
              return o; }""", SENT)
            add = ' <small class="c01-permit-zipnote" data-permit-zipnote>' + NOTE + '</small>'
            ok("Z0 許可なし (CUT 지남) + zip_no_permit = 한 줄만 붙음", r["none1"] == r["none0"] + add and ">許可なし<" in r["none0"], r["none1"])
            ok("Z0 許可なし (CUT 当日 17:00) + zip_no_permit = 한 줄만 붙음", r["today1"] == r["today0"] + add and "data-permit-today" in r["today0"], r["today1"])
            ok("Z1 本日CUT 16:59 = 그대로", r["cut1"] == r["cut0"] and "許可待ち（本日CUT）" in r["cut0"], r["cut1"])
            ok("Z1 許可待ち = 그대로", r["wait1"] == r["wait0"] and "許可待ち" in r["wait0"], r["wait1"])
            ok("Z1 許可あり = 그대로", r["ok1"] == r["ok0"] and "c01-permit-ok" in r["ok0"], r["ok1"])
            ok("Z1 許可書 確認 (受信・未確認) = 그대로", r["chk1"] == r["chk0"] and "許可書 確認" in r["chk0"], r["chk1"])
            ok("Z1 送付前 = 그대로 (빈 글)", r["nosend1"] == r["nosend0"] == "", r["nosend1"])
            page.evaluate("() => { window.__hm = '17:30'; C01.app.render(); }")
            ha, hb = T68.head(page, A), T68.head(page, B)
            na = page.evaluate("(iv) => [...document.querySelectorAll(\"tbody[data-iv='\" + iv + \"'] .c01-ivhead [data-permit-zipnote]\")].map(e => e.textContent)", A)
            nb = page.evaluate("(iv) => document.querySelectorAll(\"tbody[data-iv='\" + iv + \"'] .c01-ivhead [data-permit-zipnote]\").length", B)
            ok("Z2 머리줄: 플래그 IV = 許可なし + 한 줄", "許可なし" in T68.texts(ha) and na == [NOTE], [T68.texts(ha), na])
            ok("Z2 머리줄: 플래그 없는 IV = 許可なし 만", "許可なし" in T68.texts(hb) and nb == 0, [T68.texts(hb), nb])
            ok("Z2 글에 경로 · 내부 코드 · 비밀번호 낱말 0", not any(w in NOTE for w in ("\\", "zip_", "_no_", "_permit", "pass", "パスワード", "PHOTO", ".json")), NOTE)
            page.locator(f"tbody[data-iv='{A}'] tr.c01-ivrow").screenshot(path=str(shots / "r12y191u22b_zipnote.png"))
            ctx.close()
            br.close()
    finally:
        s1.terminate()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"]), "shots": str(shots)}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
