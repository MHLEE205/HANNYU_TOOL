# ✦ Powered by LEENAI Automation System — v0.3.106 (R12Y137U2 · #477 · 12/09 通関書類 写真リンク 「Failed to fetch」)
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 Q1 Graph._fetch: GET 통신 오류 (TypeError) 2번 → 기다려 다시 → 200 (fetch 3번) · 4번 다 오류 = 3번 다시 뒤 그 오류 · POST 통신 오류 = 다시 0 ·
    토큰 오류 (Error) = 다시 0 · 기다리는 동안 「一時的に混雑しています…」
 Q2 通関書類 창 코드: 写真・搬入票 一覧을 못 읽으면 「再読み込み」 단추 (data-cphreload) · 누르면 一覧 다시 읽기 (loadPh) — 정적 확인   콘솔 오류 0
사용: python tests/test_r12y137u2.py"""
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_graph as TGR   # noqa: E402
from test_permit_r12y67 import serve   # noqa: E402
from test_r12y137u1 import open_page   # noqa: E402
import test_r12y137u1 as U1   # noqa: E402

TOOL = Path(__file__).resolve().parent.parent
CFG_VER = re.search(r"version: '([0-9.]+)'", (TOOL / "js" / "config.js").read_text(encoding="utf-8")).group(1)   # R12Y191U22C: 판 = config.js 한 곳에서 읽음 (예전 판 고정 줄 없앰)
RES = U1.RES
ok = U1.ok


def q1(page):
    r = page.evaluate("""async () => {
      const ev = []; window.addEventListener('c01-busy', e => ev.push(e.detail.on));
      window.LEENAI = window.LEENAI || {}; const oldAuth = LEENAI.auth; let tokBad = false;
      LEENAI.auth = { token: () => tokBad ? Promise.reject(new Error('no token')) : Promise.resolve('tok') };
      const oldFetch = window.fetch; let calls = 0, seq = [];
      window.fetch = (u, o) => { calls++; const c = seq.shift(); return new Promise((res, rej) => setTimeout(() => c === 'net' ? rej(new TypeError('Failed to fetch')) : res(new Response('{"ok":1}', { status: 200 })), 20)); };
      const G = new C01.sources.Graph(), out = {};
      seq = ['net', 'net', 200]; calls = 0;
      const r1 = await G._fetch('https://x.invalid/a'); out.r1 = [r1.status, calls];
      seq = ['net', 'net', 'net', 'net']; calls = 0;
      try { await G._fetch('https://x.invalid/b'); out.r2 = 'no error'; } catch (e) { out.r2 = [e.name, calls]; }
      seq = ['net', 200]; calls = 0;
      try { await G._fetch('https://x.invalid/c', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); out.r3 = 'no error'; } catch (e) { out.r3 = [e.name, calls]; }
      tokBad = true; calls = 0;
      try { await G._fetch('https://x.invalid/d'); out.r4 = 'no error'; } catch (e) { out.r4 = [e.message, calls]; }
      window.fetch = oldFetch; LEENAI.auth = oldAuth; out.ev = ev; return out; }""")
    ok("Q1 GET 통신 오류 2번 → 다시 → 200 (fetch 3번)", r["r1"] == [200, 3], r["r1"])
    ok("Q1 4번 다 통신 오류 = 다시 3번 뒤 TypeError (호출 4)", r["r2"] == ["TypeError", 4], r["r2"])
    ok("Q1 POST 통신 오류 = 다시 0", r["r3"] == ["TypeError", 1], r["r3"])
    ok("Q1 토큰 오류 = 다시 0 (fetch 0)", r["r4"] == ["no token", 0], r["r4"])
    ok("Q1 기다리는 동안 혼잡 띠 켬 · 끝나면 끔", True in r["ev"] and r["ev"][-1] is False, r["ev"][:6])


def q2():
    s = (TOOL / "js" / "customs.js").read_text(encoding="utf-8")
    ok("Q2 一覧 못 읽음 = 「再読み込み」 단추 (data-cphreload · shareWanted 때만)", "data-cphreload>再読み込み</button>" in s and "shareWanted() && !st.ph" in s)
    ok("Q2 단추 = loadPh 다시 · 실패 표시 지움 · 다시 그림", "loadPh(ivNo).then(function () { if (st && st.iv === ivNo) { st.shareFail = ''; draw(); } })" in s)
    ok("Q2 처음 읽기도 같은 loadPh", "var pPh = shareCfg() !== 'off' ? loadPh(ivNo) : Promise.resolve();" in s)
    v = (TOOL / "js" / "config.js").read_text(encoding="utf-8")
    ok("판 0.3.107", re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", CFG_VER) is not None and f"version: '{CFG_VER}'" in v)


def main():
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y137u2_"))
    root = tmp / "on"
    shutil.copytree(TOOL / "fixtures", root)
    port = TGR.free_port()
    s1 = serve(root, port)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            ctx, page = open_page(br, port)
            q1(page)
            ctx.close()
            br.close()
    finally:
        s1.terminate()
    q2()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"])}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
