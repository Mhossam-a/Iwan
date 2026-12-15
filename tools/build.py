"""يبني ملفات HTML مستقلة من src: يضمّن CSS وJS والأجزاء المشتركة داخل كل ملف."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

css = (SRC / "rewaq.css").read_text(encoding="utf-8")
boot = (SRC / "boot.js").read_text(encoding="utf-8")
js = (SRC / "rewaq.js").read_text(encoding="utf-8")
parts = {}
for m in re.finditer(r"<!-- @@(\w+) -->\n(.*?)(?=\n<!-- @@|\Z)", (SRC / "partials.html").read_text(encoding="utf-8"), re.S):
    parts[m.group(1)] = m.group(2).strip()


# «الممر»: الوحدات وروابط قائمة كل وحدة. في Desk دي بتيجي من بيانات v16 نفسها (الـDock وقائمة الوحدة)، هنا ثابتة للمثال.
import html as _html
import json as _json

MOCK = 'data-mock="مثال تصميم: هذه القائمة غير مصممة بعد."'
MODULES = {
    "selling": ("المبيعات", "Selling", "m-selling", [("فاتورة مبيعات", "Sales Invoice", 0), ("أمر بيع", "Sales Order", 0), ("عرض سعر", "Quotation", 0), ("عميل", "Customer", 0), ("إذن تسليم", "Delivery Note", 0), ("تحليل المبيعات", "Sales Analytics", 1)]),
    "accounting": ("الحسابات", "Accounting", "m-accounting", [("قيد يومية", "Journal Entry", 0), ("سند دفع", "Payment Entry", 0), ("فاتورة مبيعات", "Sales Invoice", 0), ("فاتورة مشتريات", "Purchase Invoice", 0), ("دليل الحسابات", "Chart of Accounts", 0), ("دفتر الأستاذ العام", "General Ledger", 1), ("ميزان المراجعة", "Trial Balance", 1)]),
    "buying": ("المشتريات", "Buying", "m-buying", [("أمر شراء", "Purchase Order", 0), ("فاتورة مشتريات", "Purchase Invoice", 0), ("طلب مواد", "Material Request", 0), ("طلب عرض سعر", "Request for Quotation", 0), ("مورد", "Supplier", 0), ("تحليلات المشتريات", "Purchase Analytics", 1)]),
    "stock": ("المخزون", "Stock", "m-stock", [("صنف", "Item", 0), ("حركة مخزون", "Stock Entry", 0), ("إذن تسليم", "Delivery Note", 0), ("إيصال استلام", "Purchase Receipt", 0), ("رصيد المخزون", "Stock Balance", 1), ("دفتر المخزون", "Stock Ledger", 1)]),
    "assets": ("الأصول", "Assets", "m-assets", [("أصل", "Asset", 0), ("حركة أصل", "Asset Movement", 0), ("سجل صيانة الأصل", "Asset Maintenance Log", 0), ("إصلاح أصل", "Asset Repair", 0), ("سجل الأصول الثابتة", "Fixed Asset Register", 1)]),
    "projects": ("المشاريع", "Projects", "m-projects", [("مشروع", "Project", 0), ("مهمة", "Task", 0), ("سجل الوقت", "Timesheet", 0), ("ملخص المشاريع", "Project Summary", 1)]),
}
# آخر ما فتحته: في Desk من سجل التنقل بتاع المستخدم (لازم يتأكد مصدره في v16)
RECENT = [("ACC-SINV-2026-00042", "sales-invoice.html", "فاتورة مبيعات", True), ("شركة الأفق العقارية", None, "عميل", False), ("PUR-ORD-2026-00318", None, "أمر شراء", True)]
# كل صفحة: (الوحدة، نوع المستند لو الصفحة مستند، اسم المستند)
PAGES = {"workspace-selling": ("selling", None, None), "workspace-accounting": ("accounting", None, None), "workspace-buying": ("buying", None, None),
         "workspace-stock": ("stock", None, None), "workspace-assets": ("assets", None, None), "workspace-projects": ("projects", None, None),
         "sales-invoice": ("selling", "Sales Invoice", "ACC-SINV-2026-00042"),
         "rewaq-settings": (None, None, None)}
# صفحة الإعدادات مش وحدة: قائمتها أقسام الصفحة نفسها
SETTINGS = ("إعدادات رواق", [("المظهر", "set-look"), ("القراءة", "set-read"), ("التنقل", "set-nav"), ("الحركة", "set-motion"), ("الأمان", "set-safety"), ("إعدادات الموقع", "set-site")])
E = _html.escape


def icon(name):
    return f'<svg class="rw-icon" aria-hidden="true"><use href="#{name}"/></svg>'


def corridor(page):
    mod, dt, doc = PAGES[page]
    dock = []
    for key, (label, en, ic, _links) in MODULES.items():
        cur = (' aria-current="page"' if not dt else ' aria-current="true"') if key == mod else ""
        dock.append(f'      <li><a class="rw-dock__link" href="workspace-{key}.html" data-label="{E(label)}"{cur}><span class="rw-dock__tile">{icon(ic)}</span><span class="rw-dock__label">{E(label)}</span></a></li>')
    if mod is None:
        label = SETTINGS[0]
        items = [f'      <li><a class="rw-modnav__link" href="#{a}">{E(t)}</a></li>' for t, a in SETTINGS[1]]
        links = []
    else:
        label, en, ic, links = MODULES[mod]
        here = ' aria-current="page"' if not dt else ""
        items = [f'      <li><a class="rw-modnav__link" href="workspace-{mod}.html"{here}>نظرة عامة</a></li>']
    for ar, en_dt, report in links:
        cur = ' aria-current="true"' if en_dt == dt else ""
        tag = '<span class="rw-modnav__tag">تقرير</span>' if report else ""
        items.append(f'      <li><a class="rw-modnav__link" href="#" {MOCK}{cur} data-dt="{E(en_dt)}">{E(ar)}{tag}</a></li>')
    recent = []
    for name, href, kind, ltr in RECENT:
        nm = f'<bdi dir="ltr">{E(name)}</bdi>' if ltr else E(name)
        attrs = f'href="{href}"' if href else f'href="#" {MOCK}'
        cur = ' aria-current="page"' if href and href == page + ".html" else ""
        recent.append(f'      <li><a class="rw-modnav__link rw-modnav__link--recent" {attrs}{cur}><span class="rw-recent__name">{nm}</span><span class="rw-recent__kind">{E(kind)}</span></a></li>')
    return (f'''<nav class="rw-dock" aria-label="وحدات ERPNext">
    <ul>
{chr(10).join(dock)}
    </ul>
  </nav>
  <nav class="rw-modnav" aria-labelledby="modnav-h">
    <h2 class="rw-modnav__title" id="modnav-h">{E(label)}</h2>
    <ul>
{chr(10).join(items)}
    </ul>
    <div class="rw-modnav__recent">
      <h3 class="rw-modnav__group" id="recent-h">{icon("i-history")}آخر ما فتحته</h3>
      <ul aria-labelledby="recent-h">
{chr(10).join(recent)}
      </ul>
    </div>
  </nav>''')


def path(page):
    mod, dt, doc = PAGES[page]
    if mod is None:
        data = {"current": SETTINGS[0], "modules": [{"label": l, "href": f"workspace-{k}.html", "icon": ic, "current": False} for k, (l, e, ic, _x) in MODULES.items()], "links": []}
        js = _json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
        return (f'<nav class="rw-path" aria-label="مكانك في النظام"><ol><li data-menu="modules"><span class="rw-path__here" aria-current="page">{E(SETTINGS[0])}</span></li></ol></nav>\n'
                f'  <script type="application/json" id="rw-modules">{js}</script>')
    label = MODULES[mod][0]
    here = "" if dt else ' aria-current="page"'
    segs = [f'<li data-menu="modules"><a class="rw-path__link" href="workspace-{mod}.html"{here}>{E(label)}</a></li>']
    if dt:
        ar = next(a for a, e, r in MODULES[mod][3] if e == dt)
        segs.append(f'<li data-menu="links"><a class="rw-path__link" href="#" {MOCK}>{E(ar)}</a></li>')
        segs.append(f'<li><span class="rw-path__here" aria-current="page"><bdi dir="ltr">{E(doc)}</bdi></span></li>')
    data = {"current": label,
            "modules": [{"label": l, "href": f"workspace-{k}.html", "icon": ic, "current": k == mod} for k, (l, e, ic, _x) in MODULES.items()],
            "links": [{"label": a, "report": bool(r), "current": e == dt} for a, e, r in MODULES[mod][3]]}
    js = _json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return (f'<nav class="rw-path" aria-label="مكانك في النظام"><ol>{"".join(segs)}</ol></nav>\n'
            f'  <script type="application/json" id="rw-modules">{js}</script>')


for name in ("sales-invoice", "workspace-selling", "workspace-accounting", "workspace-stock", "workspace-buying", "workspace-assets", "workspace-projects", "rewaq-settings"):
    page = (SRC / f"{name}.src.html").read_text(encoding="utf-8")
    page = page.replace("<!-- @boot -->", f"<script>\n{boot}</script>")
    page = page.replace("<!-- @css -->", f"<style>\n{css}</style>")
    page = page.replace("<!-- @icons -->", parts["icons"])
    page = page.replace("<!-- @topbar -->", parts["topbar"].replace("{{path}}", path(name)))
    page = re.sub(r"<!-- @sidebar:(\w+) -->", lambda m: parts["sidebar"].replace("{{corridor}}", corridor(name)), page)
    page = page.replace("<!-- @cmd -->", parts["cmd"])
    page = page.replace("<!-- @company -->", parts["company"])
    page = page.replace("<!-- @badge -->", parts["badge"])
    page = page.replace("<!-- @js -->", f"<script>\n{js}</script>")
    leftover = re.findall(r"<!-- @[\w:]+ -->|\{\{[\w:]+\}\}", page)
    assert not leftover, (name, leftover)
    (ROOT / f"{name}.html").write_text(page, encoding="utf-8")
    print("built", name + ".html", len(page.encode("utf-8")) // 1024, "KB")

# نسخة التوكنز والمكونات للمرحلة اللاحقة (مرجع، مش ملف تحميل للثيم)
(ROOT / "rewaq-tokens.css").write_text(css, encoding="utf-8")
print("built rewaq-tokens.css")

(ROOT / "rewaq-frappe-fixes.css").write_text((SRC / "frappe-fixes.css").read_text(encoding="utf-8"), encoding="utf-8")
print("built rewaq-frappe-fixes.css")

# جلد Company Indicator لوحده: يتحمّل جنب التطبيق في المرحلة الجاية (محتاج توكنز رواق قبله)
skin = re.search(r"/\* @ci-skin:start.*?/\* @ci-skin:end \*/", css, re.S).group(0)
(ROOT / "rewaq-company-indicator.css").write_text(skin + "\n", encoding="utf-8")
print("built rewaq-company-indicator.css")
