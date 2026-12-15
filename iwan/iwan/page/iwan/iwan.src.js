// Iwan: its own page in Desk (/desk/iwan). It only shows links into the
// standard ERPNext lists and reports. It reads nothing from the server beyond
// what Desk already has in frappe.boot, and it never creates or changes data:
// "New" opens the normal empty form, and only when the user may create it.
// Built from iwan.src.js by design/tools/build_page.py (inlines the icons).

frappe.pages["iwan"].on_page_load = function (wrapper) {
	var page = frappe.ui.make_app_page({ parent: wrapper, title: __("Iwan", null, "Iwan"), single_column: true });
	var main = page.main && page.main.get ? page.main.get(0) : page.main;
	try {
		iwan_render(main);
	} catch (e) {
		console.warn("[iwan] page failed, showing plain links instead:", e);
		main.innerHTML =
			'<p class="iwan-failed">' +
			__("Iwan could not draw this page. Desk itself is not affected; use the sidebar as usual.", null, "Iwan") +
			"</p>";
	}
};

frappe.pages["iwan"].on_page_show = function () {
	if (window.iwan_refresh_recent) window.iwan_refresh_recent();
	// /desk/iwan/settings opens the settings straight away.
	var route = (frappe.get_route && frappe.get_route()) || [];
	if (route[1] === "settings" && window.iwan_show_settings) window.iwan_show_settings();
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
	// Iwan page choices (Settings > Iwan page): hidden modules, and whether the
	// "needs attention" numbers are counted at all. Saved in this browser.
	var page_prefs = (function () {
		try {
			var v = JSON.parse(store.get("iwan-page") || "{}") || {};
			return { hidden: Array.isArray(v.hidden) ? v.hidden : [], counts: v.counts !== false };
		} catch (e) { return { hidden: [], counts: true }; }
	})();
	var all_modules = IWAN_MODULES.map(function (m) {
		return {
			key: m.key, label: __(m.label, null, "Iwan"), icon: m.icon,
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
	var modules = all_modules.filter(function (m) { return page_prefs.hidden.indexOf(m.key) < 0; });
	if (!modules.length) modules = all_modules;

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

	var current = store.get("iwan-module");
	if (!modules.some(function (m) { return m.key === current; })) current = modules.length ? modules[0].key : null;

	root.innerHTML =
		'<div class="iwan-root">' +
		'<div class="iwan-sprite" hidden>' + IWAN_SPRITE + "</div>" +
		'<nav class="iwan-dock" aria-label="' + esc(__("Modules", null, "Iwan")) + '"></nav>' +
		'<section class="iwan-panel">' +
		'<header class="iwan-head">' +
		'<div class="iwan-head__title"><span class="iwan-head__mark"></span><h2></h2></div>' +
		'<label class="iwan-search">' + icon("i-search") +
		'<span class="iwan-vh">' + esc(__("Find a list or report", null, "Iwan")) + "</span>" +
		'<input type="search" autocomplete="off" placeholder="' + esc(__("Find a list or report", null, "Iwan")) + '">' +
		"</label>" +
		'<button type="button" class="iwan-gear" data-key="settings" aria-pressed="false">' + icon("i-gear") + "<span>" + esc(__("Settings")) + "</span></button>" +
		"</header>" +
		'<div class="iwan-body"><div class="iwan-main"></div>' +
		'<aside class="iwan-recent" hidden><h3>' + icon("i-history") + esc(__("Recently opened", null, "Iwan")) + "</h3><ul></ul></aside>" +
		"</div></section></div>";

	var el = root.querySelector(".iwan-root");
	var dock = el.querySelector(".iwan-dock");
	var mainEl = el.querySelector(".iwan-main");
	var title = el.querySelector(".iwan-head h2");
	var mark = el.querySelector(".iwan-head__mark");
	var search = el.querySelector(".iwan-search input");

	var dock_btn = function (key, ic, label) {
		return '<button type="button" class="iwan-dock__btn" data-key="' + key + '">' +
			'<span class="iwan-dock__tile">' + icon(ic) + "</span>" +
			'<span class="iwan-dock__label">' + esc(label) + "</span></button>";
	};
	dock.innerHTML = modules.map(function (m) { return dock_btn(m.key, m.icon, m.label); }).join("") +
		'<span class="iwan-dock__sep" aria-hidden="true"></span>' + dock_btn("settings", "i-gear", __("Settings"));
	var gear = el.querySelector(".iwan-gear");
	function mark_dock(key) {
		dock.querySelectorAll(".iwan-dock__btn").forEach(function (b) {
			var on = b.getAttribute("data-key") === key;
			b.setAttribute("aria-pressed", on ? "true" : "false");
			if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
		});
		gear.setAttribute("aria-pressed", key === "settings" ? "true" : "false");
	}

	var list_tile = function (l) {
		var href = "/desk/" + slug(l.dt);
		return '<li class="iwan-tile">' +
			'<a class="iwan-tile__open" href="' + esc(href) + '" data-dt="' + esc(l.dt) + '">' +
			'<span class="iwan-tile__icon">' + icon(l.icon) + "</span>" +
			'<span class="iwan-tile__text"><span class="iwan-tile__name">' + esc(l.label) + "</span>" +
			(l.label !== l.dt ? '<bdi class="iwan-tile__en" dir="ltr">' + esc(l.dt) + "</bdi>" : "") +
			"</span></a>" +
			(l.create ? '<button type="button" class="iwan-tile__new" data-new="' + esc(l.dt) + '" aria-label="' + esc(__("New {0}", [l.label], "Iwan")) + '">' + icon("i-plus-small") + "<span>" + esc(__("New", null, "Iwan")) + "</span></button>" : "") +
			"</li>";
	};
	var report_link = function (r) {
		return '<li><a class="iwan-report" href="' + esc("/desk/query-report/" + encodeURIComponent(r)) + '" data-report="' + esc(r) + '">' + icon("i-chart") + "<span>" + esc(__(r)) + "</span></a></li>";
	};

	function show_module(key) {
		if (key === "settings") { show_settings(); return; }
		el.classList.remove("is-settings");
		var m = modules.filter(function (x) { return x.key === key; })[0];
		mark_dock(key);
		if (!m) {
			title.textContent = __("Iwan", null, "Iwan");
			mark.innerHTML = icon("i-arch");
			mainEl.innerHTML = '<div class="iwan-empty">' + icon("i-lock") + "<p>" + esc(__("None of the lists Iwan shows are open to your account. Ask your administrator for access, or use the Desk sidebar.", null, "Iwan")) + "</p></div>";
			return;
		}
		title.textContent = m.label;
		mark.innerHTML = icon(m.icon);
		var token = ++load_token;
		mainEl.innerHTML =
			(page_prefs.counts && m.cards.length ? '<h3 class="iwan-sub">' + esc(__("Needs attention", null, "Iwan")) + (company ? ' <span class="iwan-sub__note">' + esc(__("in {0}", ["%COMPANY%"], "Iwan")).replace("%COMPANY%", '<bdi dir="auto">' + esc(company) + "</bdi>") + "</span>" : "") + '</h3><ul class="iwan-cards">' +
				m.cards.map(function (c, i) {
					return '<li><a class="iwan-card" href="/desk/' + esc(slug(c[1])) + '" data-card="' + i + '" aria-busy="true">' +
						'<span class="iwan-card__num" aria-hidden="true"><span class="iwan-skel"></span></span>' +
						'<span class="iwan-card__label">' + esc(__(c[0], null, "Iwan")) + "</span>" +
						'<span class="iwan-card__dt">' + esc(__(c[1])) + "</span></a></li>";
				}).join("") + "</ul>" : "") +
			(m.lists.length ? '<h3 class="iwan-sub">' + esc(__("Lists", null, "Iwan")) + '</h3><ul class="iwan-tiles">' + m.lists.map(list_tile).join("") + "</ul>" : "") +
			(m.report_groups.length ? '<h3 class="iwan-sub">' + esc(__("Reports", null, "Iwan")) + '</h3><div class="iwan-report-groups">' +
				m.report_groups.map(function (g) {
					return '<section class="iwan-report-group"><h4>' + esc(__(g[0], null, "Iwan")) + '</h4><ul class="iwan-reports">' + g[1].map(report_link).join("") + "</ul></section>";
				}).join("") + "</div>" : "");
		store.set("iwan-module", key);
		(page_prefs.counts ? m.cards : []).forEach(function (c, i) {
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
					a.querySelector(".iwan-card__dt").textContent = __("Number unavailable", null, "Iwan");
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
		title.innerHTML = esc(__("Results for {0}", ["%Q%"], "Iwan")).replace("%Q%", '<bdi dir="auto">' + esc(q.trim()) + "</bdi>");
		mark.innerHTML = icon("i-search");
		mark_dock(null);
		el.classList.remove("is-settings");
		mainEl.innerHTML = lists.length || reports.length
			? (lists.length ? '<ul class="iwan-tiles">' + lists.map(list_tile).join("") + "</ul>" : "") +
			  (reports.length ? '<h3 class="iwan-sub">' + esc(__("Reports", null, "Iwan")) + '</h3><ul class="iwan-reports">' + reports.map(report_link).join("") + "</ul>" : "")
			: '<div class="iwan-empty">' + icon("i-search") + "<p>" + esc(__("No list or report in Iwan matches this. Desk search (Ctrl+K) looks through everything.", null, "Iwan")) + "</p></div>";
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
	gear.addEventListener("click", function () { search.value = ""; show_settings(); });

	// Settings: every choice applies to all of Desk at once (iwan.js puts it on
	// <html>) and is saved in this browser. Nothing is sent to the server.
	var ACCENT_NAMES = { lapis: "Lapis", petrol: "Petrol blue", copper: "Copper", walnut: "Walnut", amber: "Amber", graphite: "Graphite" };
	function show_settings() {
		mark_dock("settings");
		el.classList.add("is-settings");
		title.textContent = __("Iwan settings", null, "Iwan");
		mark.innerHTML = icon("i-gear");
		var api = window.iwan;
		if (!api || !api.read) {
			mainEl.innerHTML = '<div class="iwan-empty">' + icon("i-unavailable") + "<p>" + esc(__("Iwan's settings did not load in this tab. Reload the page with Ctrl+Shift+R.", null, "Iwan")) + "</p></div>";
			return;
		}
		var p = api.read();
		var section = function (key, head, note, body) {
			return '<section class="iwan-set" aria-labelledby="iwan-set-' + key + '"><div class="iwan-set__text"><h3 id="iwan-set-' + key + '">' + esc(head) + "</h3><p>" + esc(note) + '</p></div><div class="iwan-set__ctl">' + body + "</div></section>";
		};
		var choices = function (group, items, cur) {
			return '<div class="iwan-choices" role="radiogroup" aria-labelledby="iwan-set-' + group + '">' + items.map(function (it) {
				return '<label class="iwan-choice"><input type="radio" name="iwan-' + group + '" value="' + it[0] + '"' + (cur === it[0] ? " checked" : "") + ">" +
					'<span class="iwan-choice__swatch iwan-choice__swatch--' + it[0] + '" aria-hidden="true"></span>' +
					'<span class="iwan-choice__text"><strong>' + esc(it[1]) + "</strong><span>" + esc(it[2]) + "</span></span></label>";
			}).join("") + "</div>";
		};
		var custom = p.custom || "#22508f";
		mainEl.innerHTML = '<div class="iwan-settings">' +
			section("on", __("Iwan theme", null, "Iwan"), __("Colours all of ERPNext. Turned off, ERPNext looks exactly as it does without Iwan.", null, "Iwan"),
				'<label class="iwan-switch"><input type="checkbox" role="switch" data-set="on"' + (api.is_off() ? "" : " checked") + '><span class="iwan-switch__track" aria-hidden="true"></span><span class="iwan-switch__text"></span></label>') +
			section("accent", __("Main colour", null, "Iwan"), __("Buttons, the sidebar and links. Any colour is adjusted so text on it stays easy to read.", null, "Iwan"),
				'<div class="iwan-swatches" role="radiogroup" aria-labelledby="iwan-set-accent">' +
				Object.keys(api.accents).map(function (a) {
					return '<label class="iwan-sw"><input type="radio" name="iwan-accent" value="' + a + '"' + (p.accent === a ? " checked" : "") + ">" +
						'<span class="iwan-sw__dot" style="background:' + api.derive(api.accents[a])["L-solid"] + '" aria-hidden="true"></span><span class="iwan-sw__name">' + esc(__(ACCENT_NAMES[a], null, "Iwan")) + "</span></label>";
				}).join("") +
				'<label class="iwan-sw"><input type="radio" name="iwan-accent" value="custom"' + (p.accent === "custom" ? " checked" : "") + ">" +
				'<span class="iwan-sw__dot iwan-sw__dot--custom" style="background:' + api.derive(custom)["L-solid"] + '" aria-hidden="true"></span><span class="iwan-sw__name">' + esc(__("Your colour", null, "Iwan")) + "</span></label></div>" +
				'<div class="iwan-custom"' + (p.accent === "custom" ? "" : " hidden") + '><label>' + esc(__("Pick a colour", null, "Iwan")) +
				' <input type="color" data-set="custom" value="' + esc(custom) + '"></label><span class="iwan-custom__note">' + esc(__("Too light or too bright colours are darkened a little on buttons.", null, "Iwan")) + "</span></div>") +
			section("tone", __("Backgrounds", null, "Iwan"), __("The grey of pages, cards and the sidebar. Every option keeps ERPNext's own contrast.", null, "Iwan"),
				choices("tone", [["cool", __("Cool stone", null, "Iwan"), __("Grey with a touch of blue. Calm on the eyes.", null, "Iwan")], ["warm", __("Warm sand", null, "Iwan"), __("Grey with a touch of sand. Softer in the evening.", null, "Iwan")], ["neutral", __("ERPNext grey", null, "Iwan"), __("ERPNext's own grey, unchanged.", null, "Iwan")]], p.tone)) +
			section("strength", __("How much colour", null, "Iwan"), __("Where the main colour shows.", null, "Iwan"),
				choices("strength", [["calm", __("Calm", null, "Iwan"), __("Main buttons and links only.", null, "Iwan")], ["clear", __("Clear", null, "Iwan"), __("Also the sidebar, the page you are on in it, and checkboxes.", null, "Iwan")]], p.strength)) +
			section("ws_cards", __("Workspace cards", null, "Iwan"), __("Shortcuts, number cards and charts on ERPNext's workspace pages.", null, "Iwan"),
				choices("ws_cards", [["raised", __("Raised", null, "Iwan"), __("A soft shadow lifts each card off the page.", null, "Iwan")], ["flat", __("Flat", null, "Iwan"), __("Like ERPNext: a thin line around each card.", null, "Iwan")]], p.ws_cards)) +
			section("ws_accent", __("Workspace colour", null, "Iwan"), __("Where the main colour shows on workspace pages.", null, "Iwan"),
				choices("ws_accent", [["on", __("Coloured", null, "Iwan"), __("Numbers, link headings and the shortcut under the pointer.", null, "Iwan")], ["off", __("No colour", null, "Iwan"), __("Workspaces stay grey.", null, "Iwan")]], p.ws_accent)) +
			section("page", __("Iwan page", null, "Iwan"), __("The modules in Iwan's dock. Lists your account cannot open stay hidden either way.", null, "Iwan"),
				'<div class="iwan-checks" role="group" aria-labelledby="iwan-set-page">' + all_modules.map(function (m) {
					return '<label class="iwan-check"><input type="checkbox" data-page-module="' + m.key + '"' + (page_prefs.hidden.indexOf(m.key) < 0 ? " checked" : "") + ">" +
						'<span class="iwan-check__box" aria-hidden="true"></span>' + icon(m.icon) + "<span>" + esc(m.label) + "</span></label>";
				}).join("") + "</div>" +
				'<p class="iwan-checks__note" aria-live="polite"></p>' +
				'<label class="iwan-switch"><input type="checkbox" role="switch" data-set="counts"' + (page_prefs.counts ? " checked" : "") + '><span class="iwan-switch__track" aria-hidden="true"></span><span class="iwan-switch__text"></span></label>') +
			section("mode", __("Light or dark", null, "Iwan"), __("ERPNext's own setting, saved with your account. Iwan has light and dark colours for every option above.", null, "Iwan"),
				'<button type="button" class="iwan-btn" data-set="mode">' + icon("i-contrast") + "<span>" + esc(__("Choose light, dark or automatic", null, "Iwan")) + "</span></button>") +
			section("preview", __("Preview", null, "Iwan"), __("How the main colour looks now.", null, "Iwan"),
				'<div class="iwan-preview__row" aria-hidden="true"><span class="iwan-preview__btn">' + esc(__("Save")) + '</span>' +
				'<span class="iwan-preview__nav">' + icon("i-invoice") + esc(__("Sales Invoice")) + '</span><span class="iwan-preview__link">' + esc(__("Open the document", null, "Iwan")) + "</span></div>" +
				'<p class="iwan-preview__ratio" aria-live="polite"></p>' +
				// Real Desk widget classes: on a Desk page Frappe's own workspace styles and
				// Iwan's draw these exactly as they draw the workspace.
				'<div class="iwan-ws-preview" aria-hidden="true">' +
				'<div class="widget shortcut-widget-box"><div class="widget-head"><div class="widget-label"><div class="widget-title"><span class="ellipsis">' + esc(__("Sales Invoice")) + "</span></div></div></div></div>" +
				'<div class="widget number-widget-box"><div class="widget-head"><div class="widget-label"><div class="widget-title"><span class="ellipsis">' + esc(__("Sales this month", null, "Iwan")) + '</span></div></div></div><div class="widget-body"><div class="widget-content"><div class="number"><bdi dir="ltr">1.2M</bdi></div></div></div></div>' +
				'<div class="widget links-widget-box"><div class="widget-head"><div class="widget-label"><div class="widget-title">' + esc(__("Accounting", null, "Iwan")) + '</div></div></div><div class="widget-body"><span class="link-item">' + esc(__("General Ledger")) + '</span><span class="link-item">' + esc(__("Trial Balance")) + "</span></div></div>" +
				"</div>") +
			'<footer class="iwan-settings__foot"><p>' + esc(__("Saved in this browser only. Iwan writes nothing to ERPNext.", null, "Iwan")) + "</p>" +
			'<button type="button" class="iwan-btn iwan-btn--quiet" data-set="reset">' + icon("i-refresh") + "<span>" + esc(__("Back to Iwan's defaults", null, "Iwan")) + "</span></button></footer>" +
			"</div>";
		refresh_settings();
	}
	function refresh_settings() {
		var api = window.iwan, box = mainEl.querySelector(".iwan-settings");
		if (!api || !box) return;
		var p = api.read(), on = !api.is_off();
		var sw_text = function (k) { return box.querySelector('input[data-set="' + k + '"]').parentNode.querySelector(".iwan-switch__text"); };
		sw_text("on").textContent = on ? __("Iwan is on", null, "Iwan") : __("Iwan is off", null, "Iwan");
		sw_text("counts").textContent = page_prefs.counts ? __("Needs attention numbers shown", null, "Iwan") : __("Needs attention numbers hidden", null, "Iwan");
		box.querySelector(".iwan-custom").hidden = p.accent !== "custom";
		var d = api.derive(p.accent === "custom" ? p.custom : api.accents[p.accent]);
		var fmt = function (n) { return '<bdi dir="ltr">' + n.toFixed(1) + ":1</bdi>"; };
		var vals = [
			api.contrast(d["L-solid"], "#ffffff"), api.contrast(d["L-ink"], d["L-soft"]),
			api.contrast(d["D-solid"], "#14171c"), api.contrast(d["D-ink"], d["D-soft"]), 4.5,
		];
		var text = esc(__("Contrast in light: buttons {0}, coloured text {1}. In dark: buttons {2}, coloured text {3}. Easy reading needs at least {4}.", ["%0%", "%1%", "%2%", "%3%", "%4%"], "Iwan"));
		vals.forEach(function (v, i) { text = text.replace("%" + i + "%", fmt(v)); });
		box.querySelector(".iwan-preview__ratio").innerHTML = on ? text : esc(__("Iwan is off: ERPNext shows its own colours.", null, "Iwan"));
	}
	function save_from_form() {
		var box = mainEl.querySelector(".iwan-settings");
		var val = function (n) { var i = box.querySelector('input[name="' + n + '"]:checked'); return i ? i.value : null; };
		var picker = box.querySelector('input[data-set="custom"]');
		window.iwan.save({
			accent: val("iwan-accent"), custom: picker.value, tone: val("iwan-tone"), strength: val("iwan-strength"),
			ws_cards: val("iwan-ws_cards"), ws_accent: val("iwan-ws_accent"),
		});
		var dot = box.querySelector(".iwan-sw__dot--custom");
		if (dot) dot.style.background = window.iwan.derive(picker.value)["L-solid"];
		refresh_settings();
	}
	// Iwan page choices change the dock and the cards: save, then draw the page again.
	function save_page_prefs(target) {
		var box = mainEl.querySelector(".iwan-settings");
		var hidden = Array.prototype.slice.call(box.querySelectorAll("input[data-page-module]"))
			.filter(function (i) { return !i.checked; }).map(function (i) { return i.getAttribute("data-page-module"); });
		if (hidden.length >= all_modules.length) {
			target.checked = true;
			box.querySelector(".iwan-checks__note").textContent = __("Keep at least one module.", null, "Iwan");
			return;
		}
		var counts = box.querySelector('input[data-set="counts"]').checked;
		store.set("iwan-page", JSON.stringify({ hidden: hidden, counts: counts }));
		var focus_sel = target.hasAttribute("data-page-module") ? 'input[data-page-module="' + target.getAttribute("data-page-module") + '"]' : 'input[data-set="counts"]';
		root.setAttribute("data-iwan-open", "settings"); // open straight on Settings, no counting first
		iwan_render(root);
		var again = root.querySelector(focus_sel);
		if (again) again.focus();
	}
	mainEl.addEventListener("change", function (e) {
		if (!e.target.closest(".iwan-settings")) return;
		if (e.target.hasAttribute("data-page-module") || e.target.getAttribute("data-set") === "counts") { save_page_prefs(e.target); return; }
		if (e.target.getAttribute("data-set") === "on") window.iwan.set_off(!e.target.checked);
		save_from_form();
	});
	mainEl.addEventListener("input", function (e) {
		if (e.target.getAttribute && e.target.getAttribute("data-set") === "custom") {
			var r = mainEl.querySelector('input[name="iwan-accent"][value="custom"]');
			if (r) r.checked = true;
			save_from_form();
		}
	});
	mainEl.addEventListener("click", function (e) {
		var b = e.target.closest && e.target.closest('.iwan-settings [data-set="mode"], .iwan-settings [data-set="reset"]');
		if (!b) return;
		if (b.getAttribute("data-set") === "reset") {
			window.iwan.reset();
			window.iwan.set_off(false);
			show_settings();
			return;
		}
		if (frappe.ui && frappe.ui.ThemeSwitcher) new frappe.ui.ThemeSwitcher().show();
		else frappe.msgprint(__("Use Toggle Theme in your user menu to switch between light and dark.", null, "Iwan"));
	});
	window.iwan_show_settings = function () { search.value = ""; show_settings(); };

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

	var route = (frappe.get_route && frappe.get_route()) || [];
	var open_settings = route[1] === "settings" || root.getAttribute("data-iwan-open") === "settings";
	root.removeAttribute("data-iwan-open");
	show_module(open_settings ? "settings" : current);
	window.iwan_refresh_recent();
}
