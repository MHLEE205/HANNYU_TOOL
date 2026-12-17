# ✦ Powered by LEENAI Automation System — v0.3.120 (R12Y191U8) 国内販売 zip の中の名前 검사
"""CT 가 2개 이상 + 放射線 (RR) 사진 = zip 안 이름 「RR_01.jpg」 → v0.3.119 까지 정규식 첫 묶음이 「RR_」 를 CT 로 읽어 「zip の中の名前が決まった形ではありません」 으로 下書き · 送信 이 막힘.
확인 (Playwright · js/domestic.js 만 읽음 · 실제 메일 · SharePoint 호출 0 · 가명 CT):
 Z1 CT 1개: {CT}_01.jpg · {CT}_02.png · {CT}_RR_01.jpg = 통과 (지금까지와 같음)
 Z2 CT 2개 이상: {CT1}_01.jpg · {CT2}_03.jpg · RR_01.jpg · RR_14.jpg = 통과 (이번 고침)
 Z3 나쁜 이름은 그대로 막힘: ../ · 절대 경로 · 폴더 · 목록 밖 CT · 소문자 CT · .JPG · .heic · 번호 1자리 / 4자리 · RR_RR_01 · 빈 이름 · 「RR」 CT 아님
사용: python tests/test_domestic_r12y191u8.py"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

TOOL = Path(__file__).resolve().parent.parent
RES = {"checks": []}


def ok(name, cond, detail=""):
    RES["checks"].append({"name": name, "ok": bool(cond), "detail": str(detail)[:300]})
    print(("OK  " if cond else "NG  ") + name + (f" — {detail}" if detail and not cond else ""), flush=True)


def ct(n):
    """가명 CT = TSTU + 숫자 6 + 체크디짓 (ISO 6346)."""
    base = "TSTU%06d" % n
    vals, v = {}, 10
    for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
        if v % 11 == 0:
            v += 1
        vals[ch] = v
        v += 1
    s = sum((vals[c] if c.isalpha() else int(c)) * (2 ** i) for i, c in enumerate(base))
    return base + str(s % 11 % 10)


def main():
    js = (TOOL / "js" / "domestic.js").read_text(encoding="utf-8")
    a, b, c = ct(101), ct(202), ct(303)
    with sync_playwright() as p:
        br = p.chromium.launch()
        page = br.new_page()
        page.set_content("<html><body></body></html>")
        page.add_script_tag(content=js)
        bad = lambda names, cts: page.evaluate("([n, c]) => C01.domestic._zipNameBad(n, c)", [names, cts])
        z1 = [a + "_01.jpg", a + "_02.png", a + "_RR_01.jpg", a + "_100.jpg"]
        r = bad(z1, [a])
        ok("Z1 CT 1개 = 막힘 0", r == [], r)
        z2 = [a + "_01.jpg", b + "_03.jpg", c + "_11.png", "RR_01.jpg", "RR_14.jpg", "RR_02.png"]
        r = bad(z2, [a, b, c])
        ok("Z2 CT 3개 + RR_NN = 막힘 0 (v0.3.119 = RR 6 막힘)", r == [], r)
        r = bad([a + "_RR_01.jpg"], [a, b])
        ok("Z2b CT 2개 + {CT}_RR_NN 도 통과", r == [], r)
        worse = ["../" + a + "_01.jpg", "/" + a + "_01.jpg", "x/" + a + "_01.jpg", a + "/01.jpg", "..\\" + a + "_01.jpg",
                 ct(999) + "_01.jpg", a.lower() + "_01.jpg", a + "_01.JPG", a + "_01.heic", a + "_1.jpg", a + "_1000.jpg",
                 "RR_RR_01.jpg", "", "RR_01.jpg/..", "RR_.jpg", "_01.jpg", a + "_RR_01.jpg.exe"]
        r = bad(worse, [a, b])
        ok("Z3 나쁜 이름 " + str(len(worse)) + " = 모두 막힘", sorted(r) == sorted(worse), [w for w in worse if w not in r])
        r = bad(["RR_01.jpg"], [])
        ok("Z3b CT 목록 비어도 RR_NN = 통과 (CT 로 읽지 않음)", r == [], r)
        br.close()
    n_ok = sum(1 for x in RES["checks"] if x["ok"])
    print(f"{n_ok}/{len(RES['checks'])} OK")
    return 0 if n_ok == len(RES["checks"]) else 1


if __name__ == "__main__":
    sys.exit(main())
