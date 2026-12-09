# ✦ Powered by LEENAI Automation System — v0.3.105 (R12Y137U1 · 決定 #476 · 職員の要望): 送付書類 · AI 相談 複数行 · 429 自動やり直し
"""Playwright · 가명 fixtures · serve_local (실제 메일 · SharePoint · COMPASS 호출 0). 확인:
 P1 「✓ 通関書類 送付済」 옆 「送付書類 n」 (엔진 meta.customs_sent_docs + iv.customs_sent_docs 때만) → 창 (이름 · 보낸 시각) → 「開く」 = 새 탭 (_通関書類 사본) ·
    送付済 단추 (기록 · 재송부) 그대로 · meta 없음 = 단추 0
 P2 #gask-in · #ask-in = textarea · Shift+Enter = 줄바꿈 (보내기 0) · 변환 중 Enter = 보내기 0 · Enter = 보내기 (질문에 줄바꿈 그대로) · 높이 2~6줄 ·
    다른 곳 누른 뒤 · 다시 그린 뒤 커서 자리 그대로
 P3 Graph._fetch: 429 (Retry-After) → 기다려 다시 (최대 3번) · 그 사이 「一時的に混雑しています。自動で再読み込みします」 · 4번째도 429 = 429 그대로 · POST 503 = 다시 0 ·
    같은 GET 동시 2번 = fetch 1번 (둘 다 내용 읽힘) · tick 겹침 = 건너뜀   콘솔 오류 0
사용: python tests/test_r12y137u1.py [--shots 폴더]"""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_graph as TGR   # noqa: E402
from test_permit_r12y67 import serve   # noqa: E402

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": [], "console_errors": []}
A, C = "TST2611-01", "TST2611-03"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def prep(root, meta_on=True):
    jp = root / "_data" / "jikkyou.json"
    jd = json.loads(jp.read_text(encoding="utf-8"))
    by = {x["iv_no"]: x for x in jd["ivs"]}
    sent = [{"at": "2026-11-06T10:00:00+09:00", "from": "staff_a@example.invalid", "test": False}]
    by[A]["customs_mail"] = sent
    by[A]["customs_sent_docs"] = [{"name": f"{A}_IV_PL_SI.pdf", "path": f"{A}/_通関書類/{A}_IV_PL_SI.pdf", "at": "2026-11-06T10:01:00+09:00"},
                                  {"name": f"{A}_SI_REV.pdf", "path": f"{A}/_通関書類/{A}_SI_REV.pdf", "at": "2026-11-07T11:00:00+09:00"}]
    by[C]["customs_mail"] = sent                                  # 送付済 · 보낸 서류 없음 = 단추 0
    jp.write_text(json.dumps(jd, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    mp = root / "_data" / "meta.json"
    m = json.loads(mp.read_text(encoding="utf-8"))
    if meta_on:
        m["customs_sent_docs"] = {"on": True}
    else:
        m.pop("customs_sent_docs", None)
    mp.write_text(json.dumps(m, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    d = root / A / "_通関書類"
    d.mkdir(parents=True, exist_ok=True)
    TGR.make_pdf(d / f"{A}_IV_PL_SI.pdf")
    TGR.make_pdf(d / f"{A}_SI_REV.pdf")


def open_page(br, port):
    ctx = br.new_context(viewport={"width": 1600, "height": 900})
    page = ctx.new_page()
    page.on("console", lambda m: RES["console_errors"].append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: RES["console_errors"].append(f"pageerror {e}"))
    page.goto(f"http://127.0.0.1:{port}/")
    page.wait_for_selector("#c01-open-server", timeout=20000)
    page.click("#c01-open-server")
    page.wait_for_selector("body[data-c01-ready='1']", timeout=20000)
    page.wait_for_timeout(300)
    return ctx, page


def head_btns(page, iv):
    return page.evaluate("""(iv) => { const t = document.querySelector("tbody[data-iv='" + iv + "'] .c01-ivhead"); if (!t) return null;
      return [...t.querySelectorAll('[data-csend],[data-csdocs]')].map(e => ({ t: e.textContent.trim(), k: e.hasAttribute('data-csdocs') ? 'docs' : 'send' })); }""", iv)


def p1(page, shots):
    hb = head_btns(page, A)
    ok("P1 ✓ 送付済 바로 뒤 「送付書類 2」", hb and len(hb) == 2 and hb[0]["k"] == "send" and hb[0]["t"].startswith("✓ 通関書類 送付済") and hb[1] == {"t": "送付書類 2", "k": "docs"}, hb)
    hc = head_btns(page, C)
    ok("P1 보낸 서류 없음 = 「送付書類」 0 (送付済 그대로)", hc and [x["k"] for x in hc] == ["send"], hc)
    page.locator(f"tbody[data-iv='{A}'] tr.c01-ivrow").screenshot(path=str(shots / "r12y137u1_head.png"))
    page.click(f"tbody[data-iv='{A}'] [data-csdocs]")
    page.wait_for_selector("[data-csdocs-list]", timeout=5000)
    li = page.evaluate("() => [...document.querySelectorAll('[data-csdocs-list] li')].map(x => x.textContent)")
    ok("P1 창: 이름 2 · 보낸 시각", len(li) == 2 and f"{A}_IV_PL_SI.pdf" in li[0] and "送信" in li[0] and f"{A}_SI_REV.pdf" in li[1], li)
    ok("P1 창 = 통관 송부 창 아님 (customs 창 안 열림)", page.evaluate("() => !document.querySelector('.c01-cbody')"))
    page.screenshot(path=str(shots / "r12y137u1_docs_modal.png"))
    page.evaluate("""() => { window.__opened = []; window.open = function () { const o = { opener: 1, document: { title: '', body: {} }, location: {}, close() {} };
      window.__opened.push(o); return o; }; }""")
    page.click("[data-csdocopen='1']")
    page.wait_for_function("() => window.__opened.length && window.__opened[0].location.href", timeout=10000)
    u = page.evaluate("() => decodeURIComponent(window.__opened[0].location.href)")
    ok("P1 「開く」 = 새 탭 · _通関書類 의 보낸 PDF", u.endswith(f"{A}/_通関書類/{A}_SI_REV.pdf"), u[-60:])
    page.click("#c01-modal [data-close]")
    page.wait_for_timeout(200)


def p2(page, shots):
    page.evaluate("() => { C01.state.me = { code: 'TA', name: 'STAFF A', email: 'staff_a@example.invalid' }; }")
    page.click("#gask-open")
    page.wait_for_selector("#gask-in", timeout=5000)
    tag = page.evaluate("() => document.getElementById('gask-in').tagName")
    ok("P2 #gask-in = textarea", tag == "TEXTAREA", tag)
    h0 = page.evaluate("() => document.getElementById('gask-in').getBoundingClientRect().height")
    n0 = page.evaluate("() => (C01.state.asks || []).length")
    page.click("#gask-in")
    page.keyboard.type("一行目")
    page.keyboard.press("Shift+Enter")
    page.keyboard.type("二行目")
    v = page.evaluate("() => document.getElementById('gask-in').value")
    n1 = page.evaluate("() => (C01.state.asks || []).length")
    ok("P2 Shift+Enter = 줄바꿈 · 보내기 0", v == "一行目\n二行目" and n1 == n0, [v, n0, n1])
    for i in range(8):
        page.keyboard.press("Shift+Enter")
        page.keyboard.type(f"行{i}")
    hs = page.evaluate("""() => { const e = document.getElementById('gask-in'), cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight);
      return { h: e.getBoundingClientRect().height, lh: lh, ov: e.style.overflowY }; }""")
    ok("P2 높이 2줄 이상 · 6줄 상한 (넘으면 스크롤)", h0 >= hs["lh"] * 2 and hs["h"] <= hs["lh"] * 6 + 30 and hs["h"] > h0 and hs["ov"] == "auto", [h0, hs])
    page.screenshot(path=str(shots / "r12y137u1_gask_multiline.png"))
    # 커서: 5번째 자리 → 다른 곳 누름 → 다시 그림 → 키보드로 돌아옴 = 같은 자리
    page.evaluate("() => { const e = document.getElementById('gask-in'); e.focus(); e.setSelectionRange(2, 2); e.dispatchEvent(new Event('keyup')); }")
    page.click("#c01-main", position={"x": 5, "y": 5})
    page.evaluate("() => C01.app.render()")
    page.wait_for_timeout(200)
    cp = page.evaluate("() => { const e = document.getElementById('gask-in'); e.focus(); return [e.selectionStart, e.selectionEnd, e.value.length]; }")
    ok("P2 다른 곳 누른 뒤 · 다시 그린 뒤 커서 자리 그대로 (2)", cp[0] == 2 and cp[1] == 2 and cp[2] > 10, cp)
    # 변환 중 Enter = 보내기 0
    page.evaluate("""() => { const e = document.getElementById('gask-in');
      e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
      e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true })); }""")
    n2 = page.evaluate("() => (C01.state.asks || []).length")
    ok("P2 변환 중 Enter (isComposing · 229) = 보내기 0", n2 == n0, [n0, n2])
    page.evaluate("() => { const e = document.getElementById('gask-in'); e.value = 'A\\nB'; e.dispatchEvent(new Event('input')); e.focus(); e.setSelectionRange(3, 3); }")
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    last = page.evaluate("() => { const a = C01.state.asks || []; return a.length ? a[a.length - 1].ask.question : null; }")
    ok("P2 Enter = 보내기 · 질문 줄바꿈 그대로 · 입력칸 비움", last == "A\nB" and page.evaluate("() => document.getElementById('gask-in').value") == "", last)
    qtxt = page.evaluate("() => { const q = [...document.querySelectorAll('#gask-box .c01-ask-q')].pop(); return q ? getComputedStyle(q).whiteSpace : null; }")
    ok("P2 질문 표시 = 줄바꿈 보임 (pre-wrap)", qtxt == "pre-wrap", qtxt)
    page.keyboard.press("Escape")


def p3(page):
    r = page.evaluate("""async () => {
      const ev = []; window.addEventListener('c01-busy', e => ev.push([e.detail.on, document.getElementById('c01-busy') ? document.getElementById('c01-busy').textContent : null]));
      window.LEENAI = window.LEENAI || {}; const oldAuth = LEENAI.auth; LEENAI.auth = { token: () => Promise.resolve('tok') };
      const oldFetch = window.fetch; let calls = [];
      const mk = (code, ra) => new Response(code === 200 ? '{"ok":1}' : 'busy', { status: code, headers: ra == null ? {} : { 'Retry-After': String(ra) } });
      let seq = [];
      window.fetch = (u, o) => { calls.push([u, (o && o.method) || 'GET']); const c = seq.shift(); return new Promise(res => setTimeout(() => res(mk(c[0], c[1])), 30)); };
      const G = new C01.sources.Graph(), out = {};
      seq = [[429, 0], [429, 0], [200]]; calls = [];
      const t0 = Date.now(); const r1 = await G._fetch('https://x.invalid/a'); out.r1 = [r1.status, await r1.json(), calls.length, Date.now() - t0];
      out.banner_after = document.getElementById('c01-busy') ? document.getElementById('c01-busy').hidden : 'none';
      seq = [[429, 0], [429, 0], [429, 0], [429, 0]]; calls = [];
      const r2 = await G._fetch('https://x.invalid/b'); out.r2 = [r2.status, calls.length];
      seq = [[503, 0], [200]]; calls = [];
      const r3 = await G._fetch('https://x.invalid/c', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); out.r3 = [r3.status, calls.length];
      seq = [[503, 0], [200]]; calls = [];
      const r4 = await G._fetch('https://x.invalid/d'); out.r4 = [r4.status, calls.length];
      seq = [[200], [200]]; calls = [];
      const [a, b] = await Promise.all([G._fetch('https://x.invalid/e'), G._fetch('https://x.invalid/e')]);
      out.share = [calls.length, (await a.json()).ok, (await b.json()).ok];
      seq = [[429, null], [200]]; calls = [];
      const t1 = Date.now(); await G._fetch('https://x.invalid/f'); out.nora_ms = Date.now() - t1;
      window.fetch = oldFetch; LEENAI.auth = oldAuth;
      out.ev = ev; return out; }""")
    ok("P3 429 2번 → 다시 → 200 (fetch 3번)", r["r1"][0] == 200 and r["r1"][1] == {"ok": 1} and r["r1"][2] == 3, r["r1"])
    ok("P3 기다리는 동안 「一時的に混雑しています。自動で再読み込みします」 · 끝나면 숨김",
       any(e[0] and e[1] == "一時的に混雑しています。自動で再読み込みします" for e in r["ev"]) and r["banner_after"] is True, [r["ev"][:3], r["banner_after"]])
    ok("P3 4번 다 429 = 다시 3번 뒤 429 그대로 (호출 4)", r["r2"] == [429, 4], r["r2"])
    ok("P3 POST 503 = 다시 0 (보낸 것인지 모름)", r["r3"] == [503, 1], r["r3"])
    ok("P3 GET 503 = 다시 → 200", r["r4"] == [200, 2], r["r4"])
    ok("P3 같은 GET 동시 2번 = fetch 1번 · 둘 다 읽힘", r["share"] == [1, 1, 1], r["share"])
    ok("P3 Retry-After 없음 = 2초 기다림", 1900 <= r["nora_ms"] <= 4000, r["nora_ms"])
    tk = page.evaluate("""async () => { const s = C01.state; let n = 0; const f0 = window.fetch; window.fetch = function () { n++; return f0.apply(this, arguments); };
      let rel; s.ticking = Date.now(); s.tickWait = new Promise(r => { rel = r; }); const p2 = C01.app.tick(); const again = s.tickAgain, n0 = n;
      s.ticking = 0; rel(); await p2; s.tickAgain = false; const t2 = C01.app.tick(); await t2;
      s.ticking = Date.now() - 200000; const t3 = C01.app.tick(); const fresh = s.ticking > Date.now() - 5000; await t3; window.fetch = f0;
      return [again, n0, fresh, s.ticking]; }""")
    ok("P3 앞 갱신 중 = 같이 읽지 않음 (fetch 0) · 끝나면 한 번 더 · 2분 넘게 멈춘 갱신 = 새로 시작", tk == [True, 0, True, 0], tk)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots")
    a = ap.parse_args()
    if not (TOOL / "fixtures" / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    shots = Path(a.shots) if a.shots else Path(tempfile.mkdtemp(prefix="c01_r12y137u1_shots_"))
    shots.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y137u1_"))
    root, root2 = tmp / "on", tmp / "off"
    shutil.copytree(TOOL / "fixtures", root)
    shutil.copytree(TOOL / "fixtures", root2)
    prep(root, True)
    prep(root2, False)
    port, port2 = TGR.free_port(), TGR.free_port()
    s1, s2 = serve(root, port), serve(root2, port2)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            ctx, page = open_page(br, port)
            p1(page, shots)
            p2(page, shots)
            p3(page)
            ctx.close()
            ctx2, page2 = open_page(br, port2)
            n = page2.evaluate("() => document.querySelectorAll('[data-csdocs]').length")
            ok("P1 meta.customs_sent_docs 없음 = 단추 0", n == 0, n)
            ctx2.close()
            br.close()
    finally:
        s1.terminate()
        s2.terminate()
    ok("콘솔 오류 0", not RES["console_errors"], RES["console_errors"][:3])
    print(json.dumps({"ok": sum(c["ok"] for c in RES["checks"]), "ng": sum(not c["ok"] for c in RES["checks"]), "shots": str(shots)}, ensure_ascii=False))
    sys.exit(0 if all(c["ok"] for c in RES["checks"]) else 1)


if __name__ == "__main__":
    main()
