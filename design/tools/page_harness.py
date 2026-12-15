"""Write design/iwan-page-preview.html: the real Iwan page script and CSS running
against a stub `frappe` with mock data, so the page can be checked in a browser
without a site. Nothing here is shipped in the app.

python design/tools/page_harness.py
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "iwan" / "iwan" / "page" / "iwan"

# Same keys Frappe builds: "text:context" when a row has a context.
tr = {(r[0] + ":" + r[2] if len(r) > 2 and r[2] else r[0]): r[1] for r in csv.reader((ROOT / "iwan" / "translations" / "ar.csv").open(encoding="utf-8")) if r}
# Arabic that ERPNext itself ships for these names (mock copy for the preview only).
tr.update({
	"Settings": "الإعدادات", "Save": "حفظ",
	"Selling": "المبيعات", "Buying": "المشتريات", "Stock": "المخزون", "Accounting": "الحسابات",
	"Assets": "الأصول", "Projects": "المشاريع",
	"Customer": "العميل", "Quotation": "عرض سعر", "Sales Order": "أمر البيع", "Delivery Note": "إذن تسليم",
	"Sales Invoice": "فاتورة مبيعات", "Supplier": "المورد", "Material Request": "طلب مواد",
	"Request for Quotation": "طلب عرض سعر", "Supplier Quotation": "عرض سعر مورد", "Purchase Order": "أمر الشراء",
	"Purchase Receipt": "إيصال استلام مشتريات", "Purchase Invoice": "فاتورة مشتريات", "Item": "الصنف",
	"Warehouse": "المستودع", "Stock Entry": "حركة مخزنية", "Stock Reconciliation": "جرد المخزون",
	"Account": "الحساب", "Journal Entry": "قيد يومية", "Payment Entry": "سند قبض / صرف",
	"Asset": "الأصل", "Asset Category": "فئة الأصل", "Asset Movement": "حركة أصل", "Asset Maintenance": "صيانة الأصول",
	"Project": "المشروع", "Task": "مهمة", "Timesheet": "سجل الوقت",
	"Sales Analytics": "تحليلات المبيعات", "Accounts Receivable": "الذمم المدينة", "Purchase Analytics": "تحليلات المشتريات",
	"Accounts Payable": "الذمم الدائنة", "Stock Balance": "رصيد المخزون", "Stock Ledger": "دفتر أستاذ المخزون",
	"General Ledger": "دفتر الأستاذ العام", "Trial Balance": "ميزان المراجعة", "Fixed Asset Register": "سجل الأصول الثابتة",
	"Balance Sheet": "الميزانية العمومية", "Profit and Loss Statement": "قائمة الأرباح والخسائر", "Cash Flow": "التدفق النقدي",
	"Trial Balance for Party": "ميزان مراجعة الأطراف", "Customer Ledger Summary": "ملخص دفتر العملاء", "Supplier Ledger Summary": "ملخص دفتر الموردين",
	"Accounts Receivable Summary": "ملخص الذمم المدينة", "Accounts Payable Summary": "ملخص الذمم الدائنة", "Sales Register": "سجل المبيعات",
	"Purchase Register": "سجل المشتريات", "Gross Profit": "مجمل الربح", "Budget Variance Report": "تقرير انحراف الميزانية",
	"Bank Reconciliation Statement": "كشف التسوية البنكية", "Bank Transaction": "معاملة بنكية", "Cost Center": "مركز التكلفة",
	"Budget": "الميزانية", "Period Closing Voucher": "قيد إقفال الفترة",
})

STUB = """
window.__ = function (s, args, ctx) {
	var t = (ctx && window.IWAN_TR[s + ":" + ctx]) || window.IWAN_TR[s] || s;
	(args || []).forEach(function (a, i) { t = t.replace("{" + i + "}", a); });
	return t;
};
var params = new URLSearchParams(location.search);
var noRead = (params.get("noread") || "").split(",");
window.IWAN_LOG = [];
window.frappe = {
	pages: { iwan: {} }, // Desk creates this object before it runs the page script
	get_route: function () { return (window.IWAN_ROUTE || "iwan").split("/"); },
	msgprint: function (m) { IWAN_LOG.push(["msgprint", m]); },
	ui: {
	ThemeSwitcher: function () { this.show = function () {
		IWAN_LOG.push(["theme-switcher"]);
		var h = document.documentElement; h.setAttribute("data-theme", h.getAttribute("data-theme") === "dark" ? "light" : "dark");
	}; },
	make_app_page: function (o) {
		o.parent.innerHTML = '<div class="page-head"><h1>' + o.title + '</h1></div><div class="layout-main-section"></div>';
		var m = o.parent.querySelector(".layout-main-section");
		return { main: { get: function () { return m; } } };
	} },
	utils: {
		escape_html: function (s) { return s.replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); },
		shorten_number: function (n) { return n >= 1000 ? (n / 1000).toFixed(1) + "K" : String(n); },
	},
	model: {
		can_read: function (dt) { return params.get("noread") === "all" ? false : noRead.indexOf(dt) < 0; },
		can_create: function (dt) { return ["Sales Invoice", "Quotation", "Customer", "Journal Entry", "Payment Entry", "Task", "Purchase Order"].indexOf(dt) > -1; },
	},
	boot: { allowed_reports: Object.fromEntries(["Sales Analytics","Accounts Receivable","General Ledger","Trial Balance","Stock Balance","Accounts Payable","Balance Sheet","Profit and Loss Statement","Cash Flow","Trial Balance for Party","Customer Ledger Summary","Supplier Ledger Summary","Accounts Receivable Summary","Accounts Payable Summary","Sales Register","Purchase Register","Gross Profit","Bank Reconciliation Statement","Stock Ledger","Fixed Asset Register"].map(function (r) { return [r, 1]; })) },
	defaults: { get_user_default: function () { return "Premium Aluminium & Glazing Systems"; } },
	router: { slug: function (d) { return d.toLowerCase().replace(/ /g, "-"); } },
	route_history: params.get("norecent") ? [] : [
		["Workspaces", "Selling"], ["Form", "Sales Invoice", "INV/2026/00021"], ["List", "Customer"],
		["Form", "Customer", "CUST-2025-00056"], ["Form", "Purchase Order", "PUR-ORD-2026-00318"],
		["Form", "Sales Invoice", "new-sales-invoice-1"], ["Form", "Sales Invoice", "INV/2026/00019"],
	],
	db: { count: function (dt, a) {
		var COUNTS = { "Sales Invoice": 7, "Sales Order": 12, "Quotation": 0, "Purchase Order": 5, "Material Request": 3, "Purchase Invoice": 2,
			"Stock Entry": 4, "Delivery Note": 1, "Bank Transaction": 23, "Journal Entry": 9, "Payment Entry": 0, "Asset": 1, "Project": 6, "Task": 14, "Timesheet": 2 };
		IWAN_LOG.push(["count", dt, a.filters]);
		return new Promise(function (ok, no) {
			setTimeout(function () { (params.get("fail") === dt) ? no(new Error("mock")) : ok(COUNTS[dt] || 0); }, params.get("shot") ? 0 : 450);
		});
	} },
	set_route: function () { IWAN_LOG.push(["route"].concat([].slice.call(arguments))); },
	new_doc: function (dt) { IWAN_LOG.push(["new", dt]); },
};
"""

# Frappe v16 workspace widget rules (desktop.scss, flattened by hand; colours as in Desk light).
FRAPPE_WIDGETS = """
:root { --card-bg: #fff; --surface-base: #fff; --outline-gray-1: #ededed; --outline-gray-3: #c7c7c7; --border-color: #ededed;
  --ink-gray-5: #7c7c7c; --ink-gray-6: #525252; --ink-gray-8: #171717; --ink-gray-9: #0f0f0f; --invert-neutral: #171717; }
.widget { display: flex; flex-direction: column; padding: 7px; border-radius: 12px; background-color: var(--card-bg); }
.widget .widget-title { font-size: 14px; font-weight: 500; color: var(--ink-gray-8); }
.widget.shortcut-widget-box { padding: 6px 10px; border: 1px solid var(--border-color); border-radius: 8px; cursor: pointer; }
.widget.shortcut-widget-box:hover { border-color: var(--invert-neutral); }
.widget.links-widget-box { padding: 16px 8px 0; background-color: transparent; }
.widget.links-widget-box .widget-head .widget-label .widget-title { font-size: 13px; color: var(--ink-gray-9); }
.widget.links-widget-box .link-item { padding-block: 3px; font-size: 13px; color: var(--ink-gray-6); }
.widget.number-widget-box { gap: 6px; padding: 12px 16px; border: 1px solid var(--outline-gray-1); background-color: var(--surface-base); }
.widget.number-widget-box .widget-title { font-size: 13px; color: var(--ink-gray-5); }
.widget.number-widget-box .widget-body .widget-content .number { font-size: 20px; font-weight: 600; color: var(--ink-gray-8); }
"""

html = f"""<!DOCTYPE html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>معاينة صفحة إيوان (بيانات وهمية)</title>
<script>
(function () {{ var p = new URLSearchParams(location.search);
  if (p.get("theme") === "dark") document.documentElement.setAttribute("data-theme", "dark");
  if (p.get("motion") === "none") document.documentElement.classList.add("no-motion"); }})();
</script>
<style>
  body {{ margin: 0; font-family: "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif; background: #fff; color: #171717; }}
  [data-theme="dark"] body {{ background: #171717; color: #f8f8f8; }}
  .preview-note {{ padding: 6px 16px; background: #262b33; color: #eef1f5; font-size: 13px; }}
  .page-head {{ padding: 12px 24px; }} .page-head h1 {{ margin: 0; font-size: 20px; }}
  .layout-main-section {{ padding: 0 24px 24px; }}
  @media (max-width: 767.98px) {{ .layout-main-section {{ padding: 0 8px 16px; }} }}
  html.no-motion * {{ animation: none !important; transition: none !important; }}
</style>
<style>{FRAPPE_WIDGETS}</style>
<style>{(ROOT / "iwan" / "public" / "css" / "iwan.css").read_text(encoding="utf-8")}</style>
<style>{(PAGE / "iwan.css").read_text(encoding="utf-8")}</style>
<script>{(ROOT / "iwan" / "public" / "js" / "iwan.js").read_text(encoding="utf-8")}</script>
</head>
<body>
<div class="preview-note">معاينة لصفحة إيوان ببيانات وهمية، من غير ERPNext. نفس ملفات الصفحة اللي في التطبيق.</div>
<div id="wrapper"></div>
<script>window.IWAN_TR = {json.dumps(tr, ensure_ascii=False)};</script>
<script>{STUB}</script>
<script>{(PAGE / "iwan.js").read_text(encoding="utf-8")}</script>
<script>
frappe.pages.iwan.on_page_load(document.getElementById("wrapper"));
</script>
</body>
</html>
"""
out = ROOT / "design" / "iwan-page-preview.html"
out.write_text(html, encoding="utf-8")
print("wrote", out.relative_to(ROOT))
