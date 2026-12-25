# -*- coding: utf-8 -*-
"""把生日礼物运行所需的文件打包成可直接发给寿星的 zip。"""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent.parent
NAME = "鎏金星穹-十日生辰纪"
OUT = ROOT / "exports" / f"{NAME}.zip"
FILES = [
    "index.html", "打开生日世界.bat", "使用说明.md", "祝福寄语-可复制.md",
    "styles/base.css", "styles/pages.css", "styles/experiences.css", "styles/refine.css", "styles/rites.css",
    "scripts/rites.js", "scripts/content.js", "scripts/content2.js", "scripts/games-data.js",
    "scripts/codex.js", "scripts/audio.js", "scripts/art.js", "scripts/experiences.js",
    "scripts/experiences2.js", "scripts/experiences3.js", "scripts/app.js",
    "assets/noise.svg",
]
OUT.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for rel in FILES:
        p = ROOT / rel
        if not p.exists():
            raise SystemExit(f"missing: {rel}")
        z.write(p, f"{NAME}/{rel}")
with zipfile.ZipFile(OUT) as z:
    bad = z.testzip()
    if bad:
        raise SystemExit(f"zip integrity failed: {bad}")
    print(f"zip: {OUT}  ({OUT.stat().st_size/1024/1024:.2f} MB, {len(z.namelist())} files)")
    for n in z.namelist():
        print(" ", n)
