"""Build iwan/iwan/page/iwan/iwan.js from iwan.src.js: inline only the icons it uses.

Run from anywhere: python design/tools/build_page.py
"""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "iwan" / "iwan" / "page" / "iwan"
PARTIALS = ROOT / "design" / "src" / "partials.html"

EXTRA = {
	"i-plus-small": '<symbol id="i-plus-small" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>',
}

src = (PAGE / "iwan.src.js").read_text(encoding="utf-8")
partials = PARTIALS.read_text(encoding="utf-8")
symbols = {m.group(1): m.group(0) for m in re.finditer(r'<symbol id="([^"]+)".*?</symbol>', partials, re.S)}
symbols.update(EXTRA)

used = sorted(set(re.findall(r'"((?:i|m)-[a-z-]+)"', src)) & set(symbols))
missing = sorted(set(re.findall(r'"((?:i|m)-[a-z-]+)"', src)) - set(symbols) - {"i-icon"})
sprite = '<svg xmlns="http://www.w3.org/2000/svg">' + "".join(symbols[i] for i in used) + "</svg>"

out = src.replace('"/*SPRITE*/"', json.dumps(sprite, ensure_ascii=False))
assert out != src, "sprite placeholder not found"
(PAGE / "iwan.js").write_text(
	"// Generated from iwan.src.js by design/tools/build_page.py. Edit the source, then rebuild.\n" + out,
	encoding="utf-8",
)
print("icons:", len(used), "missing:", missing)
