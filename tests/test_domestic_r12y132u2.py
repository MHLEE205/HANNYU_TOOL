# ✦ Powered by LEENAI Automation System — v0.3.103 (R12Y132U2 · 決定 #470) 国内販売 「搬入リスト・写真送付」
"""Playwright · 가명 fixtures (tools/make_test_data.py) 에 가명 L IV 1 개 + 가짜 JPEG (EXIF · GPS · 메모) · serve_local — 실제 메일 · SharePoint · COMPASS 호출 0. 확인:
 D1 meta.domestic_send (act) 있음 = L IV 머리 「✉ 搬入リスト・写真送付（国内販売）」 · 다른 IV = 통관 그대로 / 없음 = 灰色 「国内販売（通関書類は買い手側）」
 D2 확인 창 = 지난 송부 받는 사람 (To · CC + 사내 CC) · 件名 [搬入リスト＆写真送付_BKG#…]RE: … · 添付 이름 · 바닝 주소 1곳 · 서류 사진 뺌 · 放射線 포함
 D3 막힘: CC 에 매입처 주소 · 본문에 매입처 이름 · 전화 · 바닝 줄 지움 · 매수처 아닌 社外 = 送信 막힘 (下書き 됨) · 초기 = 막힘 0
 D4 送信 (가짜 domesticSend) = 첨부 2 (xlsx · {CT}.zip) · zip 이름 {CT}_NN.jpg · {CT}_RR_NN.jpg · EXIF 향만 · Excel 검사 통과 · _actions domestic_sent (엔진 스키마 0 오류)
 D5 반영 대기 = 머리 「✓ 搬入リスト送付済」
 D6 처음 보는 매수처 (thread 없음) = To 빈칸 · 送信 막힘 · To 넣으면 下書き 됨
 D7 Excel 검사: 시트 2 · docProps · 다른 IV 글자 = 실패 · openpyxl = 1 시트 · 숨김 0 · 이름 정의 0 · 작성자 0 / 사진: PIL = 향 6 만 · GPS · 메모 0
 D8 source.js domesticSend (가짜 _fetch): 시험 = 나 1 명 · [test] 아님 = 거부 · 첨부 이름 틀림 = 거부 · 下書き 첨부 빠짐 = send 0 · 下書き 만 = 진짜 받는 사람 · send 0
 v0.3.104 (R12Y132U4 · #471): sendTest false = D4 실제 송부 (매수처 To · CC · [test] 없음 · test false) · D7 M3 = 1 CT 40 · 합계 · 틀린 M3 = 검사 실패
 D9 sendTest 를 true 로 되돌리면 = 「試験中」 · 送信 = [test] · D8b source.js 실제 = 받는 사람 그대로 · 첨부 틀림 거부 그대로
사용: python tests/test_domestic_r12y132u2.py [--engine C:/LEENAI_C01_V2/engine]"""
import argparse
import base64
import io
import json
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": [], "console_errors": []}
OURS = "example.invalid"
ME = "tst-me@" + OURS
BOX = "box@" + OURS
BUY = "buyer.example.invalid"
PK = "packer.example.invalid"
IV = "LTST0001-1"
BKG = "BKG-TEST-0091"
VAN = "架空県架空市二丁目2-2"


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def jpeg(color, orient=6):
    im = Image.new("RGB", (64, 48), color)
    ex = Image.Exif()
    ex[0x0112] = orient
    ex[0x013B] = "Packer Artist"
    g = ex.get_ifd(0x8825)
    g[1] = "N"
    g[2] = (35.0, 1.0, 2.0)
    b = io.BytesIO()
    im.save(b, "JPEG", exif=ex.tobytes(), comment=b"packer note")
    return b.getvalue()


def prep(root, mode):
    """mode = on · off (meta 없음) · unknown (thread 없음)."""
    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1) + "\n"   # noqa: E731
    d = root / "_data"
    j = json.loads((d / "jikkyou.json").read_text(encoding="utf-8"))
    m = json.loads((d / "meta.json").read_text(encoding="utf-8"))
    base = json.loads(json.dumps(j["ivs"][0]))
    base.update(iv_no=IV, bkg_no=BKG, item="PAPER CORE", compass_input=[])
    for k in ("customs_sent", "customs_draft", "customs_mail", "customs_done"):
        base.pop(k, None)
    base["rows"] = base["rows"][:1]
    r = base["rows"][0]
    r.update(container_id="dom-c1", status="自動OK", engine_status="自動OK", human=None, n_w=20000, t_w=2200, bales=20, item="PAPER CORE")
    ct = r["ct"]
    j["ivs"].insert(0, base)
    (d / "jikkyou.json").write_text(dump(j), encoding="utf-8")
    pdir = root / IV / ct
    pdir.mkdir(parents=True, exist_ok=True)
    (pdir / "01_a.jpg").write_bytes(jpeg((200, 100, 50)))
    (pdir / "02_b.jpg").write_bytes(jpeg((50, 100, 200), orient=1))
    (pdir / "03_doc.jpg").write_bytes(jpeg((10, 10, 10)))
    rr = root / IV / "_RR" / "20261201_1000_abcd1234"
    rr.mkdir(parents=True, exist_ok=True)
    (rr / "bg1.jpg").write_bytes(jpeg((1, 2, 3)))
    (root / IV / "_RR" / "_kinds.json").write_text(json.dumps({"schema_version": 1, "iv_no": IV, "kind": "rr", "sets": [{"set": "20261201_1000_abcd1234", "photos": [{"file": "bg1.jpg", "rr_kind": "bg"}]}]}), encoding="utf-8")
    ph = {"schema_version": 1, "iv_no": IV, "containers": [{"container_id": "dom-c1", "ct": ct, "photos": [
        {"path": f"{IV}/{ct}/01_a.jpg", "no": 1, "label": "cargo", "size": 900, "sha16": "a" * 16},
        {"path": f"{IV}/{ct}/02_b.jpg", "no": 2, "label": "seal", "size": 900, "sha16": "b" * 16},
        {"path": f"{IV}/{ct}/03_doc.jpg", "no": 3, "label": "doc_weight", "size": 900, "sha16": "c" * 16}]}], "unassigned": [], "docs": []}
    (d / "photos" / f"{IV}.json").write_text(dump(ph), encoding="utf-8")
    th = {"how": "prev_send", "conv": "c" * 16, "subject": "成約 PAPER CORE 12月", "subject_raw": "RE: 成約 PAPER CORE 12月", "n": 3,
          "last": {"k": "k" * 16, "at": "2026-12-01T11:00:00", "from": "ta@" + BUY, "from_name": "Taro Buyer", "to": [], "cc": []},
          "ks": ["k" * 16], "to": [{"a": "ta@" + BUY, "n": "Taro Buyer"}], "cc": [{"a": "tc@" + BUY, "n": ""}], "buyer_doms": [BUY], "buyer_known": True}
    dom = {"schema_version": 1, "kind": "domestic", "built_at": "2026-12-08T12:00:00+09:00", "cc_ours": [BOX], "photo_labels": ["cargo", "interior", "door", "seal", "side_ct", "tare_plate"],
           "n": {"l_ivs": 1}, "ivs": {IV: {"iv": IV, "bkg": BKG, "cy_cut": base.get("cy_cut"), "packers": ["TSTP"], "thread": None if mode == "unknown" else th,
                                         "thread_why": "buyer_unknown" if mode == "unknown" else "ok",
                                         "vanning": {"addr": VAN, "n_places": 2, "n_ct": 1, "src": "packer_addr", "has_name": []},
                                         "forbid": {"names": ["テスト圧縮株式会社", "テスト圧縮", "第一工場"], "tels": ["0000000001"], "addrs": ["info@" + PK], "doms": [PK]},
                                         "wl": [{"container_id": "dom-c1", "ct": ct, "seal": r["seal"], "item": "PAPER CORE", "type": "45GP", "bales": 20, "n_w": 20000, "t_w": 2200, "g_w": 22200, "status": "自動OK"}],
                                         "sent_seen": []}}}
    if mode == "off":
        m.pop("domestic_send", None)
    else:
        m["domestic_send"] = {"file": "domestic.json", "act": True, "l_ivs": 1}
        (d / "domestic.json").write_text(dump(dom), encoding="utf-8")
    (d / "meta.json").write_text(dump(m), encoding="utf-8")
    return ct, dom


def serve(root, adir):
    port = free_port()
    srv = subprocess.Popen([sys.executable, str(TOOL / "tools" / "serve_local.py"), "--root", str(root), "--actions", str(adir), "--port", str(port), "--today", "2026-11-08"],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return port, srv


STUB = """([me, ours]) => {
  const a = C01.app._api(), S = a.S;
  S.info = Object.assign({}, S.info || {}, {mode: 'graph'});
  try { Object.defineProperty(LEENAI, 'user', {value: {code: 'STAFF_A', name: 'Staff A', email: me}, configurable: true, writable: true}); } catch (e) { LEENAI.user = {code: 'STAFF_A', name: 'Staff A', email: me}; }
  if (!S.me) S.me = {code: 'STAFF_A', name: 'Staff A', email: me};
  C01.CUSTOMS.ourDomain = ours; C01.state.port = 'all'; window.confirm = () => true; window.__sent = []; window.__open = [];
  window.open = (u) => { window.__open.push(u); return null; };
  S.src.customsFileBytes = (rel) => fetch(S.src.fileUrl(rel)).then(r => { if (!r.ok) throw new Error('404'); return r.arrayBuffer(); }).then(b => new Uint8Array(b));
  S.src.domesticFind = () => Promise.resolve(null);
  S.src.domesticSend = (m) => { window.__sent.push(m); const t = C01.DOMESTIC.sendTest !== false && !m.draftOnly; return Promise.resolve({ok: true, test: t, draft: !!m.draftOnly, to: t ? [me] : m.to, cc: !t ? m.cc : [], internet_message_id: '<x@' + ours + '>', web_link: m.draftOnly ? 'https://outlook.invalid/d' : ''}); };
  C01.app.render();
}"""


def open_page(br, port):
    page = br.new_context(viewport={"width": 1700, "height": 1000}).new_page()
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
    page.evaluate(STUB, [ME, OURS])
    page.wait_for_timeout(600)
    page.evaluate("C01.app.render()")
    return page


def actions(d):
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted(Path(d).rglob("*.json")) if "_rejected" not in p.parts] if Path(d).exists() else []


def opened(page):
    page.click(f"tbody[data-iv='{IV}'] [data-dsend]")
    page.wait_for_selector("#c01-modal [data-dbody]", timeout=10000)
    page.wait_for_function("() => { const s = C01.domestic._st(); return s && s.step === '完了'; }", timeout=10000)


def close(page):
    page.evaluate("() => { const b = document.querySelector('#c01-modal [data-dclose]'); if (b) b.click(); }")


def setv(page, sel, v):
    page.evaluate("([s, v]) => { const e = document.querySelector('#c01-modal ' + s); e.value = v; e.dispatchEvent(new Event('change')); }", [sel, v])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default=r"C:\LEENAI_C01_V2\engine")
    a = ap.parse_args()
    src = TOOL / "fixtures"
    if not (src / "_data" / "jikkyou.json").is_file():
        sys.exit("fixtures/_data 없음 — 먼저 python tools/make_test_data.py")
    sys.path.insert(0, a.engine)
    from engine.output import schema_check as SC  # noqa: E402
    tmp = Path(tempfile.mkdtemp(prefix="c01_r12y132u2_"))
    roots = {k: (tmp / ("data_" + k), tmp / ("acts_" + k)) for k in ("on", "off", "unknown", "test")}
    preps = {}
    for k, (root, _) in roots.items():
        shutil.copytree(src, root)
        preps[k] = prep(root, "on" if k == "test" else k)
    ct, dom = preps["on"]
    srvs = []
    try:
        ports = {}
        for k, (root, adir) in roots.items():
            ports[k], s = serve(root, adir)
            srvs.append(s)
        with sync_playwright() as p:
            br = p.chromium.launch()
            # ── D1 ──
            page = open_page(br, ports["on"])
            hd = page.locator(f"tbody[data-iv='{IV}'] .c01-ivhead").inner_text()
            ok("D1 L IV 머리 = 「✉ 搬入リスト・写真送付（国内販売）」 · 통관 회색 버튼 0", "搬入リスト・写真送付（国内販売）" in hd and "国内販売（通関書類は買い手側）" not in hd, hd)
            other = page.evaluate("() => C01.app._api().S.jik.ivs[1].iv_no")
            ok("D1 다른 IV = 搬入リスト 버튼 0", page.locator(f"tbody[data-iv='{other}'] [data-dsend]").count() == 0)
            p2 = open_page(br, ports["off"])
            hd2 = p2.locator(f"tbody[data-iv='{IV}'] .c01-ivhead").inner_text()
            ok("D1 meta 없음 = 灰色 「国内販売（通関書類は買い手側）」 · 搬入リスト 0", "国内販売（通関書類は買い手側）" in hd2 and p2.locator("[data-dsend]").count() == 0, hd2)
            p2.close()
            # ── D2 ──
            opened(page)
            to = page.locator("#c01-modal [data-dto]").input_value()
            cc = page.locator("#c01-modal [data-dcc]").input_value()
            subj = page.locator("#c01-modal [data-dsubj]").input_value()
            body = page.locator("#c01-modal [data-dbody]").input_value()
            plan = page.evaluate("() => C01.domestic._plan()")
            ok("D2 To = 지난 송부 받는 사람 · CC = 매수처 CC + 사내", to == "ta@" + BUY and cc == f"tc@{BUY}, {BOX}", [to, cc])
            ok("D2 件名 = [搬入リスト＆写真送付_BKG#…]RE: 대화 제목", subj == f"[搬入リスト＆写真送付_BKG#{BKG}]RE: 成約 PAPER CORE 12月", subj)
            ok("D2 本文 = 이름 様 · 本件… · BKG# · バンニング場所：주소 1줄 · ✦", body.startswith("Taro Buyer 様") and "本件、重量リストおよび写真を添付にて送付いたします。" in body and f"BKG#{BKG}" in body
               and f"バンニング場所：{VAN}" in body and body.rstrip().endswith("✦ Powered by LEENAI Automation System"), body[:200])
            ok("D2 사진 계획 = 컨테이너 2 (서류 사진 1 뺌) · 放射線 1 · zip = {CT}.zip", plan["photos"] == 2 and plan["skip"]["kind"] == 1 and plan["rr"] == 1 and plan["zipName"] == ct + ".zip"
               and sorted(f["name"] for f in plan["files"]) == sorted([ct + "_01.jpg", ct + "_02.jpg", ct + "_RR_01.jpg"]), plan)
            live = page.evaluate("() => [C01.DOMESTIC.sendTest, !!document.querySelector('#c01-modal [data-dtest]'), document.querySelector('#c01-modal [data-dgo]').textContent, document.querySelector('#c01-modal').textContent.indexOf('【実際に買い手へ送ります】') >= 0]")
            ok("D2 sendTest false = 「【実際に買い手へ送ります】」 · 「送信（買い手へ）」 · 試験中 글 0 · 통관 sendTest 그대로 false", live == [False, False, "送信（買い手へ）", True]
               and page.evaluate("() => C01.CUSTOMS.sendTest") is False, live)
            b0 = page.evaluate("() => [C01.domestic._blockers(false), C01.domestic._blockers(true)]")
            ok("D3 처음 = 막힘 0 (送信 · 下書き)", b0 == [[], []], b0)
            # ── D3 ──
            setv(page, "[data-dcc]", f"tc@{BUY}, info@{PK}")
            b1 = page.evaluate("() => C01.domestic._blockers(true)")
            ok("D3 CC 에 매입처 주소 = 下書き 도 막힘", any("仕入先（業者）のアドレス" in x for x in b1) and page.locator("#c01-modal [data-ddraft]").is_disabled(), b1)
            setv(page, "[data-dcc]", f"tc@{BUY}, x@other.example.invalid")
            b2 = page.evaluate("() => [C01.domestic._blockers(true), C01.domestic._blockers(false)]")
            ok("D3 매수처 아닌 社外 = 送信 만 막힘 (下書き 됨)", b2[0] == [] and any("買い手" in x and "以外" in x for x in b2[1]), b2)
            setv(page, "[data-dcc]", f"tc@{BUY}, {BOX}")
            setv(page, "[data-dbody]", body.replace("宜しく", "テスト圧縮 より 宜しく"))
            b3 = page.evaluate("() => C01.domestic._blockers(true)")
            ok("D3 본문에 매입처 이름 = 막힘", any("本文に 仕入先" in x and "テスト圧縮" in x for x in b3), b3)
            setv(page, "[data-dbody]", body.replace("宜しく", "TEL 000-000-0001 宜しく"))
            b4 = page.evaluate("() => C01.domestic._blockers(true)")
            ok("D3 본문에 매입처 전화 = 막힘", any("電話" in x for x in b4), b4)
            setv(page, "[data-dbody]", body.replace(f"バンニング場所：{VAN}", "バンニング場所："))
            b5 = page.evaluate("() => C01.domestic._blockers(true)")
            ok("D3 바닝 주소 빈칸 = 막힘", any("バンニング場所" in x for x in b5), b5)
            setv(page, "[data-dbody]", body.replace(f"バンニング場所：{VAN}", f"バンニング場所：{VAN} 第一工場"))
            b6 = page.evaluate("() => C01.domestic._blockers(true)")
            ok("D3 바닝 줄 = 이름 검사 밖 (주소 줄 예외 #470)", b6 == [], b6)
            setv(page, "[data-dbody]", body)
            # ── D4 ──
            page.click("#c01-modal [data-dgo]")
            page.wait_for_function("() => window.__sent.length === 1 && !document.querySelector('#c01-modal [data-dbody]')", timeout=15000)
            sent = page.evaluate("""() => { const m = window.__sent[0], D = C01.domestic;
                const dec = (b) => Uint8Array.from(atob(b), c => c.charCodeAt(0));
                const x = m.files.filter(f => /\\.xlsx$/.test(f.name))[0], z = m.files.filter(f => /\\.zip$/.test(f.name))[0];
                const es = D._readZip(dec(z.b64));
                return {names: m.files.map(f => f.name), subject: m.subject, to: m.to, cc: m.cc, draft: m.draftOnly, newMail: m.newMail, bkg: m.bkg,
                        zip: es.map(e => e.name), jchk: es.map(e => D._jpegCheck(e.data)), xchk: D._xlsxCheck(dec(x.b64), {bkg: m.bkg, rows: [{ct: '%s', seal: '%s', item: 'PAPER CORE', type: '45GP'}], others: []}),
                        xb64: x.b64, zb64: z.b64}; }""" % (ct, dom["ivs"][IV]["wl"][0]["seal"]))
            ok("D4 실제 送信 = 첨부 重量リスト (BKG).xlsx + {CT}.zip · 새 메일 · 件名 [test] 없음 · To 매수처 · CC 매수처 + 사내", sent["names"] == [f"重量リスト ({BKG}).xlsx", ct + ".zip"] and sent["newMail"] is True
               and sent["subject"] == f"[搬入リスト＆写真送付_BKG#{BKG}]RE: 成約 PAPER CORE 12月" and sent["draft"] is not True and sent["to"] == [to]
               and sent["cc"] == [x.strip() for x in cc.split(",")] and BOX in sent["cc"], [sent["names"], sent["subject"], len(sent["to"]), len(sent["cc"])])
            ok("D4 zip 안 = {CT}_01 · _02 · _RR_01 · 서류 사진 0", sorted(sent["zip"]) == sorted([ct + "_01.jpg", ct + "_02.jpg", ct + "_RR_01.jpg"]), sent["zip"])
            ok("D4 사진 EXIF = 향만 (검사 통과)", sent["jchk"] == ["", "", ""], sent["jchk"])
            ok("D4 Excel 검사 통과", sent["xchk"]["ok"], sent["xchk"])
            time.sleep(0.8)
            acts = [x for x in actions(roots["on"][1]) if x.get("action") == "domestic_sent"]
            errs = SC.check_obj(acts[0], "action") if acts else ["없음"]
            ok("D4 _actions domestic_sent 1 · 엔진 스키마 오류 0 · test false · draft false · files 2", len(acts) == 1 and errs == [] and acts[0]["value"]["test"] is False
               and acts[0]["value"].get("draft") is not True and len(acts[0]["value"]["files"]) == 2
               and acts[0]["iv"] == IV, errs)
            # ── D7 (파이썬 쪽) ──
            from openpyxl import load_workbook  # noqa: E402
            import zipfile  # noqa: E402
            xb = base64.b64decode(sent["xb64"])
            wb = load_workbook(io.BytesIO(xb))
            vals = [c.value for row in wb.worksheets[0].iter_rows() for c in row if c.value is not None]
            ok("D7 openpyxl = 시트 1 · 숨김 0 · 이름 정의 0 · 문서 속성 (docProps) 0 · BKG · CT · 합계", len(wb.worksheets) == 1 and wb.worksheets[0].sheet_state == "visible" and not list(wb.defined_names)
               and not [n for n in zipfile.ZipFile(io.BytesIO(xb)).namelist() if "docProps" in n] and BKG in vals and ct in vals and 22200 in vals and "TOTAL" in vals, [len(wb.worksheets), wb.properties.creator])
            ws = wb.worksheets[0]
            m3 = [ws["F6"].value, ws["F7"].value, ws["A8"].value, ws["F8"].value]
            ok("D7 M3 = 머리 MEASUREMENT (M3) · CT 줄 40 · TOTAL 40 (1 대 × 40)", m3 == ["MEASUREMENT (M3)", 40, "TOTAL", 40], m3)
            m3b = page.evaluate("""([bkg]) => { const D = C01.domestic, r = (n) => Array.from({length: n}, (_, i) => ({ct: 'TSTU00000' + i, seal: 'S' + i, item: 'X', type: '45GP', bales: 1, n_w: 1, t_w: 1, m3: 40}));
                const x3 = D._xlsx({bkg: bkg, rows: r(3)}), z = D._readZip(x3), sh = new TextDecoder().decode(z.filter(e => e.name === 'xl/worksheets/sheet1.xml')[0].data);
                const tam = (from, to) => C01.zipStore(z.map(e => ({name: e.name, data: e.name === 'xl/worksheets/sheet1.xml' ? new TextEncoder().encode(sh.replace(from, to)) : e.data})));
                return [D._xlsxCheck(x3, {bkg: bkg, rows: r(3)}).ok, (sh.match(/<c r="F10"[^>]*><v>([^<]*)<\\/v>/) || [])[1],
                        D._xlsxCheck(tam('<c r="F8" s="4"><v>40</v>', '<c r="F8" s="4"><v>41</v>'), {bkg: bkg, rows: r(3)}).ok,
                        D._xlsxCheck(tam('<c r="F10" s="6"><v>120</v>', '<c r="F10" s="6"><v>80</v>'), {bkg: bkg, rows: r(3)}).ok,
                        D._xlsxCheck(D._xlsx({bkg: bkg, rows: r(3).map(x => Object.assign({}, x, {m3: null}))}), {bkg: bkg, rows: r(3)}).ok]; }""", [BKG])
            ok("D7 M3 3 대 = 합계 120 · 검사 통과 / 한 줄 41 · 합계 80 · M3 빈칸 = 검사 실패", m3b == [True, "120", False, False, False], m3b)
            zf = zipfile.ZipFile(io.BytesIO(base64.b64decode(sent["zb64"])))
            im = Image.open(io.BytesIO(zf.read(ct + "_01.jpg")))
            im.load()
            ex = im.getexif()
            im2 = Image.open(io.BytesIO(zf.read(ct + "_02.jpg")))
            ok("D7 사진 PIL = 향 6 만 · GPS · 작성자 · 메모 0 · 향 1 사진 = EXIF 0", dict(ex) == {274: 6} and not ex.get_ifd(0x8825) and "comment" not in im.info
               and len(im2.getexif()) == 0 and im.size == (64, 48), [dict(ex), im.info.keys()])
            bad = page.evaluate("""() => { const D = C01.domestic, dec = (b) => Uint8Array.from(atob(b), c => c.charCodeAt(0));
                const z = D._readZip(dec('%s'));
                const mk = (extra, drop) => C01.zipStore(z.filter(e => e.name !== drop).map(e => ({name: e.name, data: e.data})).concat(extra));
                const wbx = new TextEncoder().encode('<workbook><sheets><sheet name="A"/><sheet name="Data" state="hidden"/></sheets></workbook>');
                const o = {bkg: '%s', rows: [{ct: '%s', seal: '%s', item: 'PAPER CORE', type: '45GP'}]};
                return [D._xlsxCheck(mk([{name: 'docProps/core.xml', data: new Uint8Array([60])}]), o).ok,
                        D._xlsxCheck(mk([{name: 'xl/workbook.xml', data: wbx}], 'xl/workbook.xml'), o).ok,
                        D._xlsxCheck(D._xlsx(Object.assign({}, o, {rows: [{ct: '%s', seal: 'S', item: 'X', type: 'T', bales: 1, n_w: 1, t_w: 1}], mark: 'NO MARK'})), Object.assign({}, o, {others: ['%s']})).ok,
                        D._xlsxCheck(D._xlsx({bkg: '%s', rows: [{ct: 'OTHER-IV-9999', seal: 'S', item: 'X', type: 'T'}]}), {bkg: '%s', rows: [], others: ['OTHER-IV-9999']}).ok]; }"""
                                % (sent["xb64"], BKG, ct, dom["ivs"][IV]["wl"][0]["seal"], ct, ct, BKG, BKG))
            ok("D7 Excel 검사: docProps · 숨김 시트 · 다른 IV 글자 = 실패", bad == [False, False, False, False], bad)
            # ── D5 ──
            page.evaluate("C01.app.render()")
            hd3 = page.locator(f"tbody[data-iv='{IV}'] .c01-ivhead").inner_text()
            ok("D5 실제 송부 뒤 = 머리 「✓ 搬入リスト送付済」 (반영 대기)", "✓ 搬入リスト送付済" in hd3, hd3)
            page.evaluate("""([iv, ours]) => { const S = C01.app._api().S; S.mine = (S.mine || []).concat([{action: {action_id: 'ds-live-1', action: 'domestic_sent', iv: iv, by: 'tst-me@' + ours,
                at: '2026-12-08T13:00:00+09:00', value: {test: false, draft: false, to: [], cc: [], files: []}}, pending: true}]); C01.app.render(); }""", [IV, OURS])
            hd4 = page.locator(f"tbody[data-iv='{IV}'] .c01-ivhead").inner_text()
            ok("D5 실제 송부 기록 = 머리 「✓ 搬入リスト送付済」", "✓ 搬入リスト送付済" in hd4, hd4)
            page.close()
            # ── D6 ──
            pu = open_page(br, ports["unknown"])
            opened(pu)
            to_u = pu.locator("#c01-modal [data-dto]").input_value()
            bu = pu.evaluate("() => [C01.domestic._blockers(false), C01.domestic._blockers(true)]")
            ok("D6 처음 매수처 = To 빈칸 · 件名 RE 없음 · 送信 「初めての買い手」 막힘", to_u == "" and any("初めての買い手" in x for x in bu[0]) and any("宛先 (To)" in x for x in bu[1])
               and pu.locator("#c01-modal [data-dsubj]").input_value() == f"[搬入リスト＆写真送付_BKG#{BKG}]", bu)
            setv(pu, "[data-dto]", "new@" + BUY)
            bu2 = pu.evaluate("() => [C01.domestic._blockers(false), C01.domestic._blockers(true)]")
            ok("D6 To 넣음 = 下書き 됨 · 送信 은 그대로 막힘", bu2[1] == [] and any("初めての買い手" in x for x in bu2[0]), bu2)
            pu.click("#c01-modal [data-ddraft]")
            pu.wait_for_function("() => window.__sent.length === 1", timeout=15000)
            pu.wait_for_selector("#c01-modal [data-ddraftlink]", timeout=10000)
            dm = pu.evaluate("() => { const m = window.__sent[0], l = document.querySelector('#c01-modal [data-ddraftlink]'); return {d: m.draftOnly, to: m.to, s: m.subject, open: [l ? l.getAttribute('href') : '']}; }")
            ok("D6 下書き = 진짜 받는 사람 · [test] 없음 · 「Outlook で開く」 링크", dm["d"] is True and dm["to"] == ["new@" + BUY] and not dm["s"].startswith("[test]") and dm["open"] == ["https://outlook.invalid/d"], dm)
            # ── D8 source.js domesticSend (가짜 _fetch) ──
            r8 = pu.evaluate("""async ([me, bkg, ct]) => {
                const mk = (opts) => { const g = new C01.sources.Graph(), log = {calls: [], sends: 0, atts: []};
                  g._fetch = (url, o) => { const u = new URL(url), p = decodeURIComponent(u.pathname).replace('/v1.0/', ''), m = (o && o.method) || 'GET'; log.calls.push(m + ' ' + p);
                    const J = (st, b) => Promise.resolve(new Response(b == null ? null : JSON.stringify(b), {status: st, headers: {'Content-Type': 'application/json'}}));
                    if (m === 'POST' && p === 'me/messages') { log.draft = JSON.parse(o.body); return J(201, {id: 'D1'}); }
                    if (m === 'POST' && p === 'me/messages/D1/attachments') { log.atts.push(JSON.parse(o.body).name); return J(201, {id: 'A'}); }
                    if (m === 'GET' && p === 'me/messages/D1' && u.search.indexOf('webLink') >= 0) return J(200, {webLink: 'https://outlook.invalid/w'});
                    if (m === 'GET' && p === 'me/messages/D1') return J(200, {subject: log.draft.subject, toRecipients: log.draft.toRecipients, ccRecipients: log.draft.ccRecipients, bccRecipients: [], internetMessageId: '<i>', conversationId: 'C'});
                    if (m === 'GET' && p === 'me/messages/D1/attachments') return J(200, {value: (opts.drop ? log.atts.slice(1) : log.atts).map(n => ({name: n, isInline: false}))});
                    if (m === 'POST' && p === 'me/messages/D1/send') { log.sends += 1; return Promise.resolve(new Response(null, {status: 202})); }
                    return J(404, {}); };
                  return [g, log]; };
                const files = [{name: '重量リスト (' + bkg + ').xlsx', b64: 'QUJD', type: 'x'}, {name: ct + '.zip', b64: 'QUJD', type: 'application/zip'}];
                const base = {newMail: true, subject: '[test] [搬入リスト＆写真送付_BKG#' + bkg + ']RE: x', html: 'x', to: ['ta@buyer.example.invalid'], cc: ['tc@buyer.example.invalid'], files: files, bkg: bkg};
                const run = async (m, opts) => { const [g, log] = mk(opts || {}); try { const r = await g.domesticSend(m); return {r: r, log: log}; } catch (e) { return {e: e.message, log: log}; } };
                C01.DOMESTIC.sendTest = true;
                const a = await run(base);
                const b = await run(Object.assign({}, base, {subject: '[搬入リスト＆写真送付_BKG#' + bkg + ']RE: x'}));
                const c = await run(Object.assign({}, base, {files: files.concat([{name: 'other.pdf', b64: 'QUJD', type: 'x'}])}));
                const d = await run(base, {drop: true});
                const e = await run(Object.assign({}, base, {draftOnly: true, subject: '[搬入リスト＆写真送付_BKG#' + bkg + ']RE: x'}));
                const f = await run(Object.assign({}, base, {subject: '[test] [搬入リスト＆写真送付_BKG#OTHER]RE: x'}));
                return {a: [a.r && a.r.to, a.r && a.r.cc, a.log.sends, a.log.atts], b: b.e || 'sent', c: c.e || 'sent', d: [d.e || 'sent', d.log.sends], e: [e.r && e.r.to, e.r && e.r.web_link, e.log.sends], f: f.e || 'sent',
                        g: (await (async () => { C01.DOMESTIC.sendTest = false; const live = Object.assign({}, base, {subject: '[搬入リスト＆写真送付_BKG#' + bkg + ']RE: x'});
                          const g = await run(live), h = await run(Object.assign({}, live, {files: files.concat([{name: 'other.pdf', b64: 'QUJD', type: 'x'}])})),
                                i = await run(Object.assign({}, live, {subject: '[搬入リスト＆写真送付_BKG#OTHER]RE: x'}));
                          return {to: !!g.r && JSON.stringify(g.r.to) === JSON.stringify(base.to), cc: !!g.r && JSON.stringify(g.r.cc) === JSON.stringify(base.cc), test: g.r && g.r.test, sends: g.log.sends,
                                  subj: g.log.draft && g.log.draft.subject, h: [h.e || 'sent', h.log.sends], i: [i.e || 'sent', i.log.sends]}; })())}; }""",
                             [ME, BKG, ct])
            ok("D8 시험 送信 = 나 1 명 · CC 0 · send 1 · 첨부 2", r8["a"][0] == [ME] and r8["a"][1] == [] and r8["a"][2] == 1 and len(r8["a"][3]) == 2, r8["a"])
            ok("D8 시험인데 [test] 없음 = 거부 · 첨부 이름 틀림 = 거부 · BKG 다름 = 거부", "試験モード" in r8["b"] and "添付が" in r8["c"] and "BKG" in r8["f"], [r8["b"], r8["c"], r8["f"]])
            ok("D8 下書き 첨부 빠짐 = send 0", "添付ファイル" in r8["d"][0] and r8["d"][1] == 0, r8["d"])
            ok("D8 下書き 만 = 진짜 받는 사람 · webLink · send 0", r8["e"][0] == ["ta@buyer.example.invalid"] and r8["e"][1] == "https://outlook.invalid/w" and r8["e"][2] == 0, r8["e"])
            g8 = r8["g"]
            ok("D8b 실제 (sendTest false) = 받는 사람 그대로 To · CC · test false · send 1 · 件名 [test] 없음", g8["to"] is True and g8["cc"] is True and g8["test"] is False and g8["sends"] == 1
               and not str(g8["subj"]).startswith("[test]"), {k: g8[k] for k in ("to", "cc", "test", "sends")})
            ok("D8b 실제여도 첨부 틀림 · BKG 다름 = 거부 · send 0", "添付が" in g8["h"][0] and g8["h"][1] == 0 and "BKG" in g8["i"][0] and g8["i"][1] == 0, [g8["h"], g8["i"]])
            pu.close()
            # ── D9 sendTest 를 true 로 되돌림 = 시험 모드 그대로 동작 ──
            pt = open_page(br, ports["test"])
            pt.evaluate("() => { C01.DOMESTIC.sendTest = true; }")
            opened(pt)
            t9 = pt.evaluate("() => [!!document.querySelector('#c01-modal [data-dtest]'), document.querySelector('#c01-modal [data-dgo]').textContent]")
            pt.click("#c01-modal [data-dgo]")
            pt.wait_for_function("() => window.__sent.length === 1", timeout=20000)
            s9 = pt.evaluate("() => window.__sent[0].subject")
            time.sleep(0.8)
            a9 = [x for x in actions(roots["test"][1]) if x.get("action") == "domestic_sent"]
            ok("D9 sendTest true = 「試験中」 · 「送信（試験 · 自分だけ）」 · 件名 [test] · 기록 test true", t9 == [True, "送信（試験 · 自分だけ）"] and s9.startswith("[test] ")
               and len(a9) == 1 and a9[0]["value"]["test"] is True, [t9, s9[:8], len(a9)])
            pt.close()
            br.close()
        errs = [e for e in RES["console_errors"] if "favicon" not in e and "404" not in e and not ("Failed to load resource" in e)]
        ok("콘솔 오류 0", not errs, errs[:3])
    finally:
        for s in srvs:
            s.terminate()
        shutil.rmtree(tmp, ignore_errors=True)
    n = len(RES["checks"])
    good = sum(1 for c in RES["checks"] if c["ok"])
    print(f"== {good}/{n} OK")
    sys.exit(0 if good == n else 1)


if __name__ == "__main__":
    main()
