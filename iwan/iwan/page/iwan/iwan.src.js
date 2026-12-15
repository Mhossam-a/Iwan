// Iwan: its own page in Desk (/desk/iwan). It only shows links into the
// standard ERPNext lists and reports. It reads nothing from the server beyond
// what Desk already has in frappe.boot, and it never creates or changes data:
// "New" opens the normal empty form, and only when the user may create it.
// Built from iwan.src.js by design/tools/build_page.py (inlines the icons).

frappe.pages["iwan"].on_page_load = function (wrapper) {
	var page = frappe.ui.make_app_page({ parent: wrapper, title: __("Iwan"), single_column: true });
	var main = page.main && page.main.get ? page.main.get(0) : page.main;
	try {
		iwan_render(main);
	} catch (e) {
		console.warn("[iwan] page failed, showing plain links instead:", e);
		main.innerHTML =
			'<p class="iwan-failed">' +
			__("Iwan could not draw this page. Desk itself is not affected; use the sidebar as usual.") +
			"</p>";
	}
};

frappe.pages["iwan"].on_page_show = function () {
	if (window.iwan_refresh_recent) window.iwan_refresh_recent();
};

var IWAN_SPRITE = "/*SPRITE*/";

// Standard ERPNext names only. A list is shown when this user can read it,
// a report when Desk lists it as allowed for this user, and "New" when the
// user can create that document. Anything else is left out.
var IWAN_MODULES = [
	{
		key: "selling", cards: [["Overdue sales invoices", "Sales Invoice", { status: "Overdue", docstatus: 1 }], ["Sales orders to deliver", "Sales Order", { status: "To Deliver and Bill", docstatus: 1 }], ["Open quotations", "Quotation", { status: "Open", docstatus: 1 }]],
		label: "Selling", icon: "m-selling",
		lists: [["Customer", "i-user"], ["Quotation", "i-quote"], ["Sales Order", "i-order"], ["Delivery Note", "i-truck"], ["Sales Invoice", "i-invoice"]],
		reports: [["Sales", ["Sales Analytics", "Sales Order Analysis", "Sales Register", "Gross Profit"]], ["Customers", ["Accounts Receivable", "Customer Ledger Summary"]]],
	},
	{
		key: "buying", cards: [["Purchase orders to receive", "Purchase Order", { status: "To Receive and Bill", docstatus: 1 }], ["Pending material requests", "Material Request", { status: "Pending", docstatus: 1 }], ["Overdue purchase invoices", "Purchase Invoice", { status: "Overdue", docstatus: 1 }]],
		label: "Buying", icon: "m-buying",
		lists: [["Supplier", "i-users"], ["Material Request", "i-inbox"], ["Request for Quotation", "i-quote"], ["Supplier Quotation", "i-quote"], ["Purchase Order", "i-order"], ["Purchase Receipt", "i-truck"], ["Purchase Invoice", "i-invoice"]],
		reports: [["Purchases", ["Purchase Analytics", "Purchase Order Analysis", "Purchase Register"]], ["Suppliers", ["Accounts Payable", "Supplier Ledger Summary"]]],
	},
	{
		key: "stock", cards: [["Draft stock entries", "Stock Entry", { docstatus: 0 }], ["Draft delivery notes", "Delivery Note", { docstatus: 0 }], ["Pending material requests", "Material Request", { status: "Pending", docstatus: 1 }]],
		label: "Stock", icon: "m-stock",
		lists: [["Item", "i-box"], ["Warehouse", "i-warehouse"], ["Stock Entry", "i-swap"], ["Stock Reconciliation", "i-scale"], ["Delivery Note", "i-truck"], ["Purchase Receipt", "i-truck"]],
		reports: [["Stock", ["Stock Balance", "Stock Ledger", "Stock Projected Qty", "Stock Ageing"]]],
	},
	{
		key: "accounting", cards: [["Overdue sales invoices", "Sales Invoice", { status: "Overdue", docstatus: 1 }], ["Overdue purchase invoices", "Purchase Invoice", { status: "Overdue", docstatus: 1 }], ["Unreconciled bank transactions", "Bank Transaction", { status: "Unreconciled", docstatus: 1 }], ["Draft journal entries", "Journal Entry", { docstatus: 0 }], ["Draft payment entries", "Payment Entry", { docstatus: 0 }]],
		label: "Accounting", icon: "m-accounting",
		lists: [["Account", "i-tree"], ["Journal Entry", "i-journal"], ["Payment Entry", "i-pay"], ["Sales Invoice", "i-invoice"], ["Purchase Invoice", "i-invoice"], ["Bank Transaction", "i-bank"], ["Cost Center", "i-tree"], ["Budget", "i-scale"], ["Period Closing Voucher", "i-lock"]],
		reports: [
			["Financial statements", ["Balance Sheet", "Profit and Loss Statement", "Cash Flow", "Trial Balance"]],
			["Ledgers", ["General Ledger", "Trial Balance for Party", "Customer Ledger Summary", "Supplier Ledger Summary"]],
			["Receivables and payables", ["Accounts Receivable", "Accounts Receivable Summary", "Accounts Payable", "Accounts Payable Summary"]],
			["Registers and profit", ["Sales Register", "Purchase Register", "Gross Profit", "Budget Variance Report"]],
			["Bank", ["Bank Reconciliation Statement"]],
		],
	},
	{
		key: "assets", cards: [["Draft assets", "Asset", { docstatus: 0 }], ["Assets in maintenance", "Asset", { status: "In Maintenance" }], ["Assets out of order", "Asset", { status: "Out of Order" }]],
		label: "Assets", icon: "m-assets",
		lists: [["Asset", "i-building"], ["Asset Category", "i-tag"], ["Asset Movement", "i-swap"], ["Asset Maintenance", "i-wrench"]],
		reports: [["Assets", ["Fixed Asset Register", "Asset Depreciation Ledger", "Asset Depreciations and Balances"]]],
	},
	{
		key: "projects", cards: [["Open projects", "Project", { status: "Open" }], ["Overdue tasks", "Task", { status: "Overdue" }], ["Draft timesheets", "Timesheet", { docstatus: 0 }]],
		label: "Projects", icon: "m-projects",
		lists: [["Project", "i-flag"], ["Task", "i-check"], ["Timesheet", "i-clock"]],
		reports: [["Projects", ["Project Summary", "Daily Timesheet Summary"]]],
	},
];

function iwan_render(root) {
	var store = {
		get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
		set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
	};
	var esc = function (s) { return frappe.utils.escape_html(String(s == null ? "" : s)); };
	var icon = function (id, cls) {
		return '<svg class="iwan-icon ' + (cls || "") + '" aria-hidden="true" focusable="false"><use href="#' + id + '"></use></svg>';
	};
	var can = function (fn, dt) {
		try { return !!(frappe.model[fn] && frappe.model[fn](dt)); } catch (e) { return false; }
	};
	var reports_allowed = (frappe.boot && (frappe.boot.allowed_reports || (frappe.boot.user && frappe.boot.user.all_reports))) || null;
	var slug = function (dt) {
		return frappe.router && frappe.router.slug ? frappe.router.slug(dt) : dt.toLowerCase().replace(/ /g, "-");
	};

	// What this user may see, decided once.
	var modules = IWAN_MODULES.map(function (m) {
		return {
			key: m.key, label: __(m.label), icon: m.icon,
			lists: m.lists.filter(function (l) { return can("can_read", l[0]); }).map(function (l) {
				return { dt: l[0], label: __(l[0]), icon: l[1], create: can("can_create", l[0]) };
			}),
			cards: (m.cards || []).filter(function (c) { return can("can_read", c[1]); }),
			report_groups: (m.reports || []).map(function (g) {
				return [g[0], reports_allowed ? g[1].filter(function (r) { return !!reports_allowed[r]; }) : []];
			}).filter(function (g) { return g[1].length; }),
		};
	}).map(function (m) {
		var flat = [];
		m.report_groups.forEach(function (g) { g[1].forEach(function (r) { if (flat.indexOf(r) < 0) flat.push(r); }); });
		m.reports = flat;
		return m;
	}).filter(function (m) { return m.lists.length || m.reports.length; });

	// The company in this session (Company Indicator or the user default).
	var company = null;
	try { company = frappe.defaults.get_user_default("Company") || frappe.defaults.get_default("company") || null; } catch (e) { company = null; }
	var with_company = function (f) {
		var out = {};
		Object.keys(f).forEach(function (k) { out[k] = f[k]; });
		if (company) out.company = company;
		return out;
	};
	var load_token = 0;

	var accent = store.get("iwan-accent") || "lapis";
	var current = store.get("iwan-module");
	if (!modules.some(function (m) { return m.key === current; })) current = modules.length ? modules[0].key : null;

	root.innerHTML =
		'<div class="iwan-root" data-accent="' + esc(accent) + '">' +
		'<div class="iwan-sprite" hidden>' + IWAN_SPRITE + "</div>" +
		'<nav class="iwan-dock" aria-label="' + esc(__("Modules")) + '"></nav>' +
		'<section class="iwan-panel">' +
		'<header class="iwan-head">' +
		'<div class="iwan-head__title"><span class="iwan-head__mark"></span><h2></h2></div>' +
		'<label class="iwan-search">' + icon("i-search") +
		'<span class="iwan-vh">' + esc(__("Find a list or report")) + "</span>" +
		'<input type="search" autocomplete="off" placeholder="' + esc(__("Find a list or report")) + '">' +
		"</label>" +
		'<div class="iwan-accent" role="group" aria-label="' + esc(__("Iwan accent colour")) + '">' +
		["lapis", "walnut", "graphite"].map(function (a) {
			return '<button type="button" class="iwan-swatch" data-accent="' + a + '" aria-pressed="' + (a === accent) + '"><span class="iwan-vh">' + esc(__({ lapis: "Lapis", walnut: "Walnut", graphite: "Graphite" }[a])) + "</span></button>";
		}).join("") +
		"</div></header>" +
		'<div class="iwan-body"><div class="iwan-main"></div>' +
		'<aside class="iwan-recent" hidden><h3>' + icon("i-history") + esc(__("Recently opened")) + "</h3><ul></ul></aside>" +
		"</div></section></div>";

	var el = root.querySelector(".iwan-root");
	var dock = el.querySelector(".iwan-dock");
	var mainEl = el.querySelector(".iwan-main");
	var title = el.querySelector(".iwan-head h2");
	var mark = el.querySelector(".iwan-head__mark");
	var search = el.querySelector(".iwan-search input");

	dock.innerHTML = modules.map(function (m) {
		return '<button type="button" class="iwan-dock__btn" data-key="' + m.key + '">' +
			'<span class="iwan-dock__tile">' + icon(m.icon) + "</span>" +
			'<span class="iwan-dock__label">' + esc(m.label) + "</span></button>";
	}).join("");

	var list_tile = function (l) {
		var href = "/desk/" + slug(l.dt);
		return '<li class="iwan-tile">' +
			'<a class="iwan-tile__open" href="' + esc(href) + '" data-dt="' + esc(l.dt) + '">' +
			'<span class="iwan-tile__icon">' + icon(l.icon) + "</span>" +
			'<span class="iwan-tile__text"><span class="iwan-tile__name">' + esc(l.label) + "</span>" +
			(l.label !== l.dt ? '<bdi class="iwan-tile__en" dir="ltr">' + esc(l.dt) + "</bdi>" : "") +
			"</span></a>" +
			(l.create ? '<button type="button" class="iwan-tile__new" data-new="' + esc(l.dt) + '" aria-label="' + esc(__("New {0}", [l.label])) + '">' + icon("i-plus-small") + "<span>" + esc(__("New")) + "</span></button>" : "") +
			"</li>";
	};
	var report_link = function (r) {
		return '<li><a class="iwan-report" href="' + esc("/desk/query-report/" + encodeURIComponent(r)) + '" data-report="' + esc(r) + '">' + icon("i-chart") + "<span>" + esc(__(r)) + "</span></a></li>";
	};

	function show_module(key) {
		var m = modules.filter(function (x) { return x.key === key; })[0];
		dock.querySelectorAll(".iwan-dock__btn").forEach(function (b) {
			var on = b.getAttribute("data-key") === key;
			b.setAttribute("aria-pressed", on ? "true" : "false");
			if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
		});
		if (!m) {
			title.textContent = __("Iwan");
			mark.innerHTML = icon("i-arch");
			mainEl.innerHTML = '<div class="iwan-empty">' + icon("i-lock") + "<p>" + esc(__("None of the lists Iwan shows are open to your account. Ask your administrator for access, or use the Desk sidebar.")) + "</p></div>";
			return;
		}
		title.textContent = m.label;
		mark.innerHTML = icon(m.icon);
		var token = ++load_token;
		mainEl.innerHTML =
			(m.cards.length ? '<h3 class="iwan-sub">' + esc(__("Needs attention")) + (company ? ' <span class="iwan-sub__note">' + esc(__("in {0}", ["%COMPANY%"])).replace("%COMPANY%", '<bdi dir="auto">' + esc(company) + "</bdi>") + "</span>" : "") + '</h3><ul class="iwan-cards">' +
				m.cards.map(function (c, i) {
					return '<li><a class="iwan-card" href="/desk/' + esc(slug(c[1])) + '" data-card="' + i + '" aria-busy="true">' +
						'<span class="iwan-card__num" aria-hidden="true"><span class="iwan-skel"></span></span>' +
						'<span class="iwan-card__label">' + esc(__(c[0])) + "</span>" +
						'<span class="iwan-card__dt">' + esc(__(c[1])) + "</span></a></li>";
				}).join("") + "</ul>" : "") +
			(m.lists.length ? '<h3 class="iwan-sub">' + esc(__("Lists")) + '</h3><ul class="iwan-tiles">' + m.lists.map(list_tile).join("") + "</ul>" : "") +
			(m.report_groups.length ? '<h3 class="iwan-sub">' + esc(__("Reports")) + '</h3><div class="iwan-report-groups">' +
				m.report_groups.map(function (g) {
					return '<section class="iwan-report-group"><h4>' + esc(__(g[0])) + '</h4><ul class="iwan-reports">' + g[1].map(report_link).join("") + "</ul></section>";
				}).join("") + "</div>" : "");
		store.set("iwan-module", key);
		m.cards.forEach(function (c, i) {
			var a = mainEl.querySelector('[data-card="' + i + '"]');
			var done = function (n, ok) {
				if (token !== load_token || !a) return; // the user moved on
				a.removeAttribute("aria-busy");
				var num = a.querySelector(".iwan-card__num");
				if (ok) {
					num.textContent = (frappe.utils && frappe.utils.shorten_number) ? frappe.utils.shorten_number(n) : String(n);
					num.removeAttribute("aria-hidden");
					a.classList.toggle("is-zero", n === 0);
					a.classList.add("is-in");
				} else {
					num.innerHTML = icon("i-unavailable");
					a.classList.add("is-unavailable");
					a.querySelector(".iwan-card__dt").textContent = __("Number unavailable");
				}
			};
			try {
				frappe.db.count(c[1], { filters: with_company(c[2]) }).then(function (n) { done(Number(n) || 0, true); }, function () { done(0, false); });
			} catch (e) { done(0, false); }
		});
	}

	function show_results(q) {
		var needle = q.trim().toLowerCase();
		var seen = {}, lists = [], reports = [];
		modules.forEach(function (m) {
			m.lists.forEach(function (l) {
				if (!seen[l.dt] && (l.label.toLowerCase().indexOf(needle) > -1 || l.dt.toLowerCase().indexOf(needle) > -1)) { seen[l.dt] = 1; lists.push(l); }
			});
			m.reports.forEach(function (r) {
				if (!seen["r:" + r] && (__(r).toLowerCase().indexOf(needle) > -1 || r.toLowerCase().indexOf(needle) > -1)) { seen["r:" + r] = 1; reports.push(r); }
			});
		});
		title.innerHTML = esc(__("Results for {0}", ["%Q%"])).replace("%Q%", '<bdi dir="auto">' + esc(q.trim()) + "</bdi>");
		mark.innerHTML = icon("i-search");
		dock.querySelectorAll(".iwan-dock__btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); b.removeAttribute("aria-current"); });
		mainEl.innerHTML = lists.length || reports.length
			? (lists.length ? '<ul class="iwan-tiles">' + lists.map(list_tile).join("") + "</ul>" : "") +
			  (reports.length ? '<h3 class="iwan-sub">' + esc(__("Reports")) + '</h3><ul class="iwan-reports">' + reports.map(report_link).join("") + "</ul>" : "")
			: '<div class="iwan-empty">' + icon("i-search") + "<p>" + esc(__("No list or report in Iwan matches this. Desk search (Ctrl+K) looks through everything.")) + "</p></div>";
	}

	dock.addEventListener("click", function (e) {
		var b = e.target.closest(".iwan-dock__btn");
		if (!b) return;
		search.value = "";
		show_module(b.getAttribute("data-key"));
	});
	// Arrow keys move between modules (right-to-left aware), Home and End jump.
	dock.addEventListener("keydown", function (e) {
		var btns = Array.prototype.slice.call(dock.querySelectorAll(".iwan-dock__btn"));
		var i = btns.indexOf(document.activeElement);
		if (i < 0) return;
		var next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
		if (next === undefined) return;
		e.preventDefault();
		btns[(next + btns.length) % btns.length].focus();
	});
	mainEl.addEventListener("click", function (e) {
		var card = e.target.closest("a[data-card]");
		if (card && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
			e.preventDefault();
			var m = modules.filter(function (x) { return x.key === current_or_first_shown(); })[0];
			var c = m && m.cards[Number(card.getAttribute("data-card"))];
			if (c) frappe.set_route("List", c[1], with_company(c[2]));
			return;
		}
		var n = e.target.closest("[data-new]");
		if (n) { frappe.new_doc(n.getAttribute("data-new")); return; }
		if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // let the browser open a new tab
		var a = e.target.closest("a[data-dt]");
		if (a) { e.preventDefault(); frappe.set_route("List", a.getAttribute("data-dt")); return; }
		var r = e.target.closest("a[data-report]");
		if (r) { e.preventDefault(); frappe.set_route("query-report", r.getAttribute("data-report")); }
	});
	search.addEventListener("input", function () {
		if (search.value.trim()) show_results(search.value); else show_module(current_or_first());
	});
	search.addEventListener("keydown", function (e) {
		if (e.key === "Enter") {
			var first = mainEl.querySelector("a[data-dt], a[data-report]");
			if (first) first.click();
		} else if (e.key === "Escape" && search.value) {
			search.value = "";
			show_module(current_or_first());
		}
	});
	function current_or_first_shown() {
		var b = dock.querySelector('.iwan-dock__btn[aria-pressed="true"]');
		return b ? b.getAttribute("data-key") : current_or_first();
	}
	function current_or_first() {
		var k = store.get("iwan-module");
		return modules.some(function (m) { return m.key === k; }) ? k : (modules[0] && modules[0].key);
	}
	el.querySelector(".iwan-accent").addEventListener("click", function (e) {
		var b = e.target.closest(".iwan-swatch");
		if (!b) return;
		var a = b.getAttribute("data-accent");
		el.setAttribute("data-accent", a);
		store.set("iwan-accent", a);
		el.querySelectorAll(".iwan-swatch").forEach(function (s) { s.setAttribute("aria-pressed", s === b ? "true" : "false"); });
	});

	// Recently opened: from Desk's own history in this tab, documents only.
	var recentBox = el.querySelector(".iwan-recent");
	var recentList = recentBox.querySelector("ul");
	window.iwan_refresh_recent = function () {
		var hist = Array.isArray(frappe.route_history) ? frappe.route_history : [];
		var seen = {}, items = [];
		for (var i = hist.length - 1; i >= 0 && items.length < 6; i--) {
			var r = hist[i];
			if (!Array.isArray(r) || r[0] !== "Form" || !r[1] || !r[2] || String(r[2]).indexOf("new-") === 0) continue;
			var k = r[1] + "/" + r[2];
			if (seen[k] || !can("can_read", r[1])) continue;
			seen[k] = 1;
			items.push(r);
		}
		recentBox.hidden = !items.length;
		recentList.innerHTML = items.map(function (r) {
			return '<li><a href="' + esc("/desk/" + slug(r[1]) + "/" + encodeURIComponent(r[2])) + '" data-form="' + esc(r[1]) + '" data-name="' + esc(r[2]) + '">' +
				'<bdi class="iwan-recent__id" dir="auto">' + esc(r[2]) + "</bdi>" +
				'<span class="iwan-recent__dt">' + esc(__(r[1])) + "</span></a></li>";
		}).join("");
	};
	recentList.addEventListener("click", function (e) {
		var a = e.target.closest("a[data-form]");
		if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
		e.preventDefault();
		frappe.set_route("Form", a.getAttribute("data-form"), a.getAttribute("data-name"));
	});

	show_module(current);
	window.iwan_refresh_recent();
}
