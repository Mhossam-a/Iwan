// Iwan: puts this browser's Iwan settings on <html>, before Desk draws.
// No timers, no observers, no server calls. Settings are saved in this browser
// only (localStorage), so nothing is written to ERPNext.
// ?iwan=off turns the theme off in this browser, ?iwan=on turns it back on.
(function () {
	var VERSION = "0.4.0";
	// Same list as design/tools/build_theme_css.py (the build checks it).
	var ACCENTS = {
		lapis: "#22508f",
		petrol: "#1f5d74",
		copper: "#a5482a",
		walnut: "#6b4628",
		amber: "#8a5a0b",
		graphite: "#323a45",
	};
	var DEFAULTS = { accent: "lapis", custom: "", tone: "cool", strength: "clear", ws_cards: "raised", ws_accent: "on" };
	var KEY = "iwan-prefs", OFF = "iwan-off";
	var html = document.documentElement;

	// Colour maths, identical to build_theme_css.py: a colour the user picks gets
	// the same contrast floors as the presets (5:1 light, 7.5:1 dark).
	function hexRgb(h) {
		h = String(h).replace("#", "");
		return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
	}
	function rgbHex(c) {
		return "#" + c.map(function (v) {
			v = Math.round(Math.max(0, Math.min(1, v)) * 255);
			return (v < 16 ? "0" : "") + v.toString(16);
		}).join("");
	}
	function lum(h) {
		var c = hexRgb(h).map(function (v) { return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
		return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
	}
	function contrast(a, b) {
		var x = lum(a), y = lum(b);
		return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
	}
	function hsl(h, s, l) {
		if (s === 0) return rgbHex([l, l, l]);
		var m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s, m1 = 2 * l - m2;
		function v(t) {
			t = ((t % 1) + 1) % 1;
			if (t < 1 / 6) return m1 + (m2 - m1) * t * 6;
			if (t < 0.5) return m2;
			if (t < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - t) * 6;
			return m1;
		}
		return rgbHex([v(h + 1 / 3), v(h), v(h - 1 / 3)]);
	}
	function toHsl(hx) {
		var c = hexRgb(hx), mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), l = (mx + mn) / 2;
		if (mx === mn) return [0, 0, l];
		var d = mx - mn, s = l <= 0.5 ? d / (mx + mn) : d / (2 - mx - mn);
		var rc = (mx - c[0]) / d, gc = (mx - c[1]) / d, bc = (mx - c[2]) / d, h;
		if (c[0] === mx) h = bc - gc; else if (c[1] === mx) h = 2 + rc - bc; else h = 4 + gc - rc;
		return [(((h / 6) % 1) + 1) % 1, s, l];
	}
	var DARK_INK = "#14171c";
	function derive(base) {
		var p = toHsl(base), h = p[0], s = Math.min(p[1], 0.85), l = p[2];
		var L = l;
		while (contrast("#ffffff", hsl(h, s, L)) < 5.0 && L > 0.05) L -= 0.01;
		var soft = hsl(h, Math.min(s, 0.5), 0.935);
		var Li = L;
		while (contrast(hsl(h, s, Li), soft) < 6.0 && Li > 0.05) Li -= 0.01;
		var ds = Math.min(s, 0.62), D = Math.max(l, 0.55);
		while (contrast(hsl(h, ds, D), DARK_INK) < 7.5 && D < 0.95) D += 0.01;
		var dsoft = hsl(h, Math.min(s, 0.38), 0.17);
		var Di = 0.6;
		while (contrast(hsl(h, ds, Di), dsoft) < 6.5 && Di < 0.97) Di += 0.01;
		return {
			"L-solid": hsl(h, s, L), "L-hover": hsl(h, s, L * 0.84), "L-active": hsl(h, s, L * 0.7),
			"L-soft": soft, "L-line": hsl(h, Math.min(s, 0.4), 0.78), "L-ink": hsl(h, s, Li),
			"L-tint": hsl(h, Math.min(s, 0.4), 0.955),
			"D-solid": hsl(h, ds, D), "D-hover": hsl(h, ds, Math.min(D + 0.06, 0.95)),
			"D-active": hsl(h, ds, Math.min(D + 0.12, 0.97)), "D-soft": dsoft,
			"D-line": hsl(h, Math.min(s, 0.3), 0.32), "D-ink": hsl(h, ds, Di),
			"D-tint": hsl(h, Math.min(s, 0.3), 0.135),
		};
	}

	function valid_hex(v) { return /^#[0-9a-f]{6}$/i.test(String(v || "")); }
	function pick(v, allowed, dflt) { return allowed.indexOf(v) > -1 ? v : dflt; }
	function clean(p) {
		p = p || {};
		return {
			accent: p.accent === "custom" && valid_hex(p.custom) ? "custom" : pick(p.accent, Object.keys(ACCENTS), DEFAULTS.accent),
			custom: valid_hex(p.custom) ? String(p.custom).toLowerCase() : "",
			tone: pick(p.tone, ["cool", "warm", "neutral"], DEFAULTS.tone),
			strength: pick(p.strength, ["clear", "calm"], DEFAULTS.strength),
			ws_cards: pick(p.ws_cards, ["raised", "flat"], DEFAULTS.ws_cards),
			ws_accent: pick(p.ws_accent, ["on", "off"], DEFAULTS.ws_accent),
		};
	}
	function storage(fn, fallback) { try { return fn(); } catch (e) { return fallback; } }
	// If the browser blocks storage (private mode), choices still hold in this tab.
	var memo = null, memo_off = null;
	function read() {
		var raw = storage(function () { return localStorage.getItem(KEY); }, null);
		var p = storage(function () { return JSON.parse(raw); }, null);
		if (!p && memo) return memo;
		if (!p) {
			// 0.1/0.2 kept a page-only accent; carry it over once.
			var old = storage(function () { return localStorage.getItem("iwan-accent"); }, null);
			p = old ? { accent: old } : {};
		}
		return clean(p);
	}
	var CUSTOM_VARS = Object.keys(derive(ACCENTS.lapis));
	function apply(p) {
		p = clean(p);
		html.setAttribute("data-iwan-accent", p.accent);
		html.setAttribute("data-iwan-tone", p.tone);
		html.setAttribute("data-iwan-strength", p.strength);
		html.setAttribute("data-iwan-ws-cards", p.ws_cards);
		html.setAttribute("data-iwan-ws-accent", p.ws_accent);
		var d = p.accent === "custom" ? derive(p.custom) : null;
		CUSTOM_VARS.forEach(function (k) {
			if (d) html.style.setProperty("--iw-" + k, d[k]);
			else html.style.removeProperty("--iw-" + k);
		});
		return p;
	}
	function is_off() {
		var v = storage(function () { return localStorage.getItem(OFF); }, undefined);
		return v === undefined ? !!memo_off : v === "1";
	}
	function set_off(off) {
		memo_off = !!off;
		storage(function () { if (off) localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF); });
		if (off) { html.setAttribute("data-iwan-off", ""); html.removeAttribute("data-iwan"); }
		else { html.removeAttribute("data-iwan-off"); html.setAttribute("data-iwan", VERSION); }
	}

	try {
		var param = new URLSearchParams(window.location.search).get("iwan");
		if (param === "off" || param === "on") set_off(param === "off");
		else set_off(is_off());
		apply(read());
		// Another tab saved new settings: follow them here too.
		window.addEventListener("storage", function (e) {
			if (e.key === KEY) apply(read());
			if (e.key === OFF) set_off(is_off());
		});
	} catch (e) {
		// Something unexpected: leave Desk as it is and say why in the console.
		if (window.console) console.warn("[iwan] settings not applied:", e);
	}

	window.iwan = {
		version: VERSION,
		accents: ACCENTS,
		defaults: DEFAULTS,
		read: read,
		apply: apply,
		save: function (p) {
			p = memo = apply(p);
			storage(function () { localStorage.setItem(KEY, JSON.stringify(p)); localStorage.removeItem("iwan-accent"); });
			return p;
		},
		reset: function () {
			memo = null;
			storage(function () { localStorage.removeItem(KEY); localStorage.removeItem("iwan-accent"); });
			return apply(DEFAULTS);
		},
		is_off: is_off,
		set_off: set_off,
		derive: derive,
		contrast: contrast,
	};
})();
