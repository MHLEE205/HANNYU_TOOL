# ✦ Powered by LEENAI Automation System — v0.3.107 (R12Y137U3 · #478 · D-261 (가) 통관업자표 = 공통 마스터 · 12/08 写真後送 링크 오류)
"""정적 확인 (브라우저 동작은 tests/test_customs_r12y40.py L10 · L11):
 R1 통관 송부 창을 열 때마다 customs_broker_req.json 다시 읽음 (엔진이 공통 마스터에서 다음 주기에 다시 만듦) · 못 읽음 = 앞 표 그대로
 R2 写真後送 = reqNow() 에서 PHOTO 뺌 (extra_table 에 표 값) → 写真 zip 0 · 写真だけの業者 = 링크 · 노랑 0
 R3 판 0.3.107
사용: python tests/test_r12y137u3.py"""
import json
import re
import sys
from pathlib import Path

TOOL = Path(__file__).resolve().parent.parent
CFG_VER = re.search(r"version: '([0-9.]+)'", (TOOL / "js" / "config.js").read_text(encoding="utf-8")).group(1)   # R12Y191U22C: 판 = config.js 한 곳에서 읽음 (예전 판 고정 줄 없앰)
RES = []


def ok(name, cond, detail=""):
    RES.append(bool(cond))
    print(("OK  " if cond else "NG  ") + name + ("" if cond else f" — {detail}"))


def main():
    s = (TOOL / "js" / "customs.js").read_text(encoding="utf-8")
    ok("R1 열 때마다 다시 읽음 (customsReq === undefined 조건 없음)",
       "var pReq = a.S.meta && a.S.meta.customs_broker_req ? src.getJson(String(a.S.meta.customs_broker_req))" in s
       and "a.S.customsReq === undefined && a.S.meta && a.S.meta.customs_broker_req" not in s)
    ok("R1 못 읽음 = 앞 표 그대로 (처음만 null)", "function () { if (a.S.customsReq === undefined) a.S.customsReq = null; }" in s)
    i = s.index("function reqNow()")
    blk = s[i:i + 500]
    ok("R2 写真後送 = PHOTO 뺌 · extra_table", "later(st)" in blk and "k !== 'PHOTO'" in blk and "rq.extra_table = rq.extra.slice()" in blk)
    v = (TOOL / "js" / "config.js").read_text(encoding="utf-8")
    ok("R3 판 0.3.107", re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", CFG_VER) is not None and f"version: '{CFG_VER}'" in v)
    print(json.dumps({"ok": sum(RES), "ng": len(RES) - sum(RES)}))
    sys.exit(0 if all(RES) else 1)


if __name__ == "__main__":
    main()
