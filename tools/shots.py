"""لقطات وفحوص بمتصفح Chrome بدون واجهة.

  python tools/shots.py shots   -> صور PNG في screenshots/
  python tools/shots.py audit   -> فحص تباين النص الفعلي في الصفحة (لكل وضع ومقاس)
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "screenshots"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PROFILE = Path(tempfile.gettempdir()) / "rewaq-chrome-profile"


def url(page, **params):
    q = "&".join(f"{k}={quote(str(v))}" for k, v in params.items())
    return (ROOT / f"{page}.html").as_uri() + ("?" + q if q else "")


def framed(width, height, page_url):
    """Chrome بدون واجهة لا ينزل عن ~500px عرض، فالمقاسات الضيقة تتعرض داخل iframe بالعرض المطلوب."""
    frame = (ROOT / "tools" / "frame.html").as_uri()
    return frame + f"?w={width}&h={height}&src=" + quote(page_url, safe="")


def target(page, width, height, **params):
    """يرجع (عرض النافذة، الرابط)."""
    u = url(page, **params)
    if width < 600:
        return 600, framed(width, height, u)
    return width, u


def chrome(*args):
    base = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
            "--no-default-browser-check", f"--user-data-dir={PROFILE}", "--virtual-time-budget=8000"]
    return subprocess.run(base + list(args), capture_output=True, text=True, encoding="utf-8", timeout=120)


def crop(path, scale, width):
    """يقص لعرض الصفحة، وبعدين الفراغ اللي تحتها (لون الخلفية نفسه) ويسيب هامش صغير."""
    im = Image.open(path).convert("RGB")
    im = im.crop((0, 0, int(width * scale), im.size[1]))
    w, h = im.size
    bg = im.getpixel((w - 2, h - 2))
    px = im.load()
    bottom = h
    for y in range(h - 1, 0, -1):
        if any(px[x, y] != bg for x in range(0, w, 3)):
            bottom = y
            break
    im.crop((0, 0, w, min(h, bottom + int(24 * scale)))).save(path, optimize=True)


def shot(name, page, width, height, scale=1, **params):
    OUT.mkdir(exist_ok=True)
    path = OUT / f"{name}.png"
    win, u = target(page, width, height, shot=1, **params)
    chrome(f"--window-size={win},{height}", f"--force-device-scale-factor={scale}", f"--screenshot={path}", u)
    crop(path, scale, width)
    print("shot", path.name, Image.open(path).size)


SHOTS = [
    # مساحة العمل: فاتح وغامق، مكتب وموبايل
    ("workspace-1440-light", "workspace-selling", 1440, 2000, 1, dict(theme="light")),
    ("workspace-1440-dark", "workspace-selling", 1440, 2000, 1, dict(theme="dark")),
    ("workspace-390-light", "workspace-selling", 390, 4200, 2, dict(theme="light")),
    ("workspace-390-dark", "workspace-selling", 390, 4200, 2, dict(theme="dark")),
    ("workspace-1440-light-unavailable", "workspace-selling", 1440, 2000, 1, dict(theme="light", state="unavailable")),
    ("workspace-1440-dark-filter", "workspace-selling", 1440, 2000, 1, dict(theme="dark", q="سعر")),
    # مساحة الحسابات
    ("accounting-1440-light", "workspace-accounting", 1440, 2000, 1, dict(theme="light")),
    ("accounting-1440-dark", "workspace-accounting", 1440, 2000, 1, dict(theme="dark")),
    ("accounting-390-light", "workspace-accounting", 390, 4800, 2, dict(theme="light")),
    ("accounting-390-dark", "workspace-accounting", 390, 4800, 2, dict(theme="dark")),
    ("accounting-1440-light-unavailable", "workspace-accounting", 1440, 2000, 1, dict(theme="light", state="unavailable")),
    ("accounting-1440-dark-filter", "workspace-accounting", 1440, 2000, 1, dict(theme="dark", q="ضريبة")),
    # مساحة المخزون
    ("stock-1440-light", "workspace-stock", 1440, 2000, 1, dict(theme="light")),
    ("stock-1440-dark", "workspace-stock", 1440, 2000, 1, dict(theme="dark")),
    ("stock-390-light", "workspace-stock", 390, 5200, 2, dict(theme="light")),
    ("stock-390-dark", "workspace-stock", 390, 5200, 2, dict(theme="dark")),
    ("stock-1440-light-clear", "workspace-stock", 1440, 2000, 1, dict(theme="light", state="clear")),
    ("stock-1440-dark-unavailable", "workspace-stock", 1440, 2000, 1, dict(theme="dark", state="unavailable")),
    # «الممر»: قايمة «انتقل إلى» مفتوحة
    ("corridor-1440-light", "workspace-selling", 1440, 900, 1, dict(theme="light", open="path")),
    ("corridor-1440-dark", "sales-invoice", 1440, 900, 1, dict(theme="dark", open="path2")),
    ("corridor-390-light", "workspace-stock", 390, 844, 2, dict(theme="light", open="path")),
    # إعدادات رواق
    ("settings-1440-light", "rewaq-settings", 1440, 900, 1, dict(theme="light")),
    ("settings-1440-dark", "rewaq-settings", 1440, 900, 1, dict(theme="dark")),
    ("settings-390-light", "rewaq-settings", 390, 844, 2, dict(theme="light")),
    ("settings-390-dark", "rewaq-settings", 390, 844, 2, dict(theme="dark")),
    ("settings-390-text-xl", "rewaq-settings", 390, 844, 2, dict(theme="light", text="xl")),
    ("settings-broken-1440-light", "rewaq-settings", 1440, 900, 1, dict(theme="light", **{"break": "corridor"})),
    ("settings-off-1440-light", "rewaq-settings", 1440, 900, 1, dict(theme="light", rewaq="off")),
    ("dock-icons-1440-light", "workspace-selling", 1440, 900, 1, dict(theme="light", dock="icons")),
    ("workspace-1440-text-xl", "workspace-selling", 1440, 900, 1, dict(theme="light", text="xl")),
    # مساحة المشاريع
    ("projects-1440-light", "workspace-projects", 1440, 2000, 1, dict(theme="light")),
    ("projects-1440-dark", "workspace-projects", 1440, 2000, 1, dict(theme="dark")),
    ("projects-390-light", "workspace-projects", 390, 6000, 2, dict(theme="light")),
    ("projects-390-dark", "workspace-projects", 390, 6000, 2, dict(theme="dark")),
    ("projects-1440-light-clear", "workspace-projects", 1440, 2000, 1, dict(theme="light", state="clear")),
    ("projects-1440-dark-unavailable", "workspace-projects", 1440, 2000, 1, dict(theme="dark", state="unavailable")),
    # مساحة الأصول
    ("assets-1440-light", "workspace-assets", 1440, 2000, 1, dict(theme="light")),
    ("assets-1440-dark", "workspace-assets", 1440, 2000, 1, dict(theme="dark")),
    ("assets-390-light", "workspace-assets", 390, 5600, 2, dict(theme="light")),
    ("assets-390-dark", "workspace-assets", 390, 5600, 2, dict(theme="dark")),
    ("assets-1440-light-clear", "workspace-assets", 1440, 2000, 1, dict(theme="light", state="clear")),
    ("assets-1440-dark-unavailable", "workspace-assets", 1440, 2000, 1, dict(theme="dark", state="unavailable")),
    # مساحة المشتريات
    ("buying-1440-light", "workspace-buying", 1440, 2000, 1, dict(theme="light")),
    ("buying-1440-dark", "workspace-buying", 1440, 2000, 1, dict(theme="dark")),
    ("buying-390-light", "workspace-buying", 390, 5200, 2, dict(theme="light")),
    ("buying-390-dark", "workspace-buying", 390, 5200, 2, dict(theme="dark")),
    ("buying-1440-light-clear", "workspace-buying", 1440, 2000, 1, dict(theme="light", state="clear")),
    ("buying-1440-dark-unavailable", "workspace-buying", 1440, 2000, 1, dict(theme="dark", state="unavailable")),
    # الفاتورة
    ("invoice-1440-light-other-company", "sales-invoice", 1440, 2000, 1, dict(theme="light", co="other")),
    ("invoice-1440-dark-other-company", "sales-invoice", 1440, 2000, 1, dict(theme="dark", co="other")),
    ("invoice-390-light-other-company", "sales-invoice", 390, 3200, 2, dict(theme="light", co="other")),
    ("invoice-1440-light", "sales-invoice", 1440, 2000, 1, dict(theme="light")),
    ("invoice-1440-dark", "sales-invoice", 1440, 2000, 1, dict(theme="dark")),
    ("invoice-390-light", "sales-invoice", 390, 3200, 2, dict(theme="light")),
    ("invoice-390-dark", "sales-invoice", 390, 3200, 2, dict(theme="dark")),
    ("invoice-1440-light-unknown-permission", "sales-invoice", 1440, 2000, 1, dict(theme="light", state="unknown")),
    ("invoice-1440-light-paid", "sales-invoice", 1440, 2000, 1, dict(theme="light", state="paid")),
    ("invoice-1440-dark-unavailable", "sales-invoice", 1440, 2000, 1, dict(theme="dark", state="unavailable")),
    # المظهر: نافذة منبثقة + ألوان تمييز
    ("appearance-1440-light", "workspace-selling", 1440, 900, 1, dict(theme="light", open="appearance")),
    ("appearance-390-dark", "workspace-selling", 390, 844, 2, dict(theme="dark", open="appearance")),
    ("workspace-1440-light-walnut", "workspace-selling", 1440, 2000, 1, dict(theme="light", accent="walnut")),
    ("workspace-1440-dark-graphite", "workspace-selling", 1440, 2000, 1, dict(theme="dark", accent="graphite")),
    ("invoice-1440-light-custom-pale", "sales-invoice", 1440, 2000, 1, dict(theme="light", custom="7FC4F0")),
    # شارة ومبدّل Company Indicator بشكل رواق
    ("company-1440-light", "workspace-accounting", 1440, 900, 1, dict(theme="light", open="company")),
    ("company-1440-dark", "workspace-accounting", 1440, 900, 1, dict(theme="dark", open="company")),
    ("company-390-light", "workspace-accounting", 390, 844, 2, dict(theme="light", open="company")),
    # الانتقال السريع والقائمة على الموبايل
    ("quick-jump-1440-light", "workspace-selling", 1440, 900, 1, dict(theme="light", open="cmd")),
    ("menu-390-dark", "workspace-selling", 390, 844, 2, dict(theme="dark", open="menu")),
]

AUDITS = []
for page, states in (("sales-invoice", ["overdue", "unknown", "paid", "unavailable"]), ("workspace-selling", ["ok", "unavailable"]), ("workspace-accounting", ["ok", "unavailable"]), ("workspace-stock", ["ok", "clear", "unavailable"]), ("workspace-buying", ["ok", "clear", "unavailable"]), ("workspace-assets", ["ok", "clear", "unavailable"]), ("workspace-projects", ["ok", "clear", "unavailable"])):
    for theme in ("light", "dark"):
        for accent in ("lapis", "walnut", "graphite"):
            for width in (1440, 390):
                for st in states:
                    AUDITS.append((page, width, dict(theme=theme, accent=accent, state=st, audit=1)))
# ألوان شركة مخصصة صعبة: فاتح جدًا، أصفر، غامق جدًا
for custom in ("7FC4F0", "F2D600", "0A0F1F"):
    for theme in ("light", "dark"):
        AUDITS.append(("workspace-selling", 1440, dict(theme=theme, custom=custom, audit=1)))
        AUDITS.append(("workspace-accounting", 1440, dict(theme=theme, custom=custom, audit=1)))
for theme in ("light", "dark"):
    AUDITS.append(("workspace-selling", 1440, dict(theme=theme, open="cmd", audit=1)))
    AUDITS.append(("workspace-selling", 1440, dict(theme=theme, open="appearance", audit=1)))
    AUDITS.append(("workspace-selling", 1440, dict(theme=theme, q="سعر", audit=1)))
    AUDITS.append(("workspace-selling", 390, dict(theme=theme, open="menu", audit=1)))
    for accent in ("lapis", "walnut", "graphite"):
        for width in (1440, 390):
            AUDITS.append(("rewaq-settings", width, dict(theme=theme, accent=accent, audit=1)))
    for width in (1440, 390):
        AUDITS.append(("rewaq-settings", width, dict(theme=theme, text="xl", audit=1)))
        AUDITS.append(("workspace-selling", width, dict(theme=theme, text="xl", audit=1)))
    AUDITS.append(("workspace-selling", 1440, dict(theme=theme, dock="icons", audit=1)))
    AUDITS.append(("rewaq-settings", 1440, dict(theme=theme, rewaq="off", audit=1)))
    AUDITS.append(("rewaq-settings", 1440, dict(theme=theme, audit=1, **{"break": "corridor"})))
    AUDITS.append(("workspace-selling", 1440, dict(theme=theme, open="path", audit=1)))
    AUDITS.append(("sales-invoice", 1440, dict(theme=theme, open="path2", audit=1)))
    AUDITS.append(("workspace-stock", 390, dict(theme=theme, open="path", audit=1)))
    AUDITS.append(("workspace-accounting", 1440, dict(theme=theme, open="company", audit=1)))
    AUDITS.append(("workspace-accounting", 390, dict(theme=theme, open="company", audit=1)))
    AUDITS.append(("sales-invoice", 1440, dict(theme=theme, co="other", audit=1)))
    AUDITS.append(("sales-invoice", 390, dict(theme=theme, co="other", audit=1)))


def audit():
    results, worst = [], 99
    for page, width, params in AUDITS:
        win, u = target(page, width, 1000, **params)
        r = chrome(f"--window-size={win},1000", "--dump-dom", u)
        m = re.search(r'<pre id="rw-audit" hidden="">(.*?)</pre>', r.stdout, re.S)
        if not m:
            print("NO AUDIT", page, width, params)
            continue
        data = json.loads(m.group(1).replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"'))
        data["params"] = params
        results.append(data)
        worst = min(worst, data["minRatio"])
        ring = min(data["focusRing"].values())
        flag = "FAIL" if data["failures"] or ring < 3 else "ok"
        label = " ".join(f"{k}={v}" for k, v in params.items() if k != "audit")
        print(f"{flag:4} {page:14} {width:5} {label:40} text={data['checked']:3} min={data['minRatio']:5} ring>={ring:5} font={data['fontLoaded']}")
        for f in data["failures"]:
            print("      ", f)
    (ROOT / "tools" / "audit-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding="utf-8")
    print("runs", len(results), "worst text ratio", worst)


if __name__ == "__main__":
    if sys.argv[1:] == ["shots"]:
        for name, page, w, h, s, p in SHOTS:
            shot(name, page, w, h, s, **p)
    elif sys.argv[1:] == ["audit"]:
        audit()
    else:
        print(__doc__)
