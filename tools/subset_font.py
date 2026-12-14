"""重切中文標題字型子集 web/src/assets/fonts/e7-display-tc.woff2（D10）。

字集＝現有子集已收的字＋--add 給的字。要補哪些字看 tests/display-font.test.mjs 的失敗訊息（它會列出缺的字）。
需要：pip install fonttools brotli；Noto Sans CJK TC Black，路徑用 E7_NOTO_BLACK 指定（沒設就找使用者字型資料夾）。
用法：python tools/subset_font.py --add 缺的字 [--out 輸出路徑]
"""
import argparse
import os
import pathlib
import subprocess
import sys
import tempfile

from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT = ROOT / "web" / "src" / "assets" / "fonts" / "e7-display-tc.woff2"
DEFAULT_NOTO = pathlib.Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "Windows" / "Fonts" / "NotoSansCJKtc-Black.otf"

ap = argparse.ArgumentParser()
ap.add_argument("--add", default="", help="要補進子集的字")
ap.add_argument("--out", default=str(FONT), help="輸出路徑（預設覆寫網站用的那份）")
args = ap.parse_args()

noto = pathlib.Path(os.environ.get("E7_NOTO_BLACK") or DEFAULT_NOTO)
if not noto.exists():
    sys.exit(f"找不到 Noto Sans CJK TC Black：{noto}（用 E7_NOTO_BLACK 指定路徑）")

have = {chr(c) for c in TTFont(FONT).getBestCmap()}
chars = "".join(sorted((have | set(args.add)) - set("\t\r\n")))
with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as f:
    f.write(chars)
try:
    subprocess.run([sys.executable, "-m", "fontTools.subset", str(noto), f"--text-file={f.name}", "--flavor=woff2",
                    f"--output-file={args.out}", "--layout-features=*", "--no-hinting"], check=True)
finally:
    os.unlink(f.name)
got = {chr(c) for c in TTFont(args.out).getBestCmap()}
skipped = "".join(sorted(set(chars) - got))
print("chars", len(got), "（新增", len(got - have), "）bytes", pathlib.Path(args.out).stat().st_size)
if skipped:
    print("Noto 沒有這些字，沒切進去：", skipped)
