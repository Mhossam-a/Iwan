"""Build iwan/public/css/iwan.css: the colours Iwan gives all of Desk.

Run from anywhere: python design/tools/build_theme_css.py

Everything it writes is a CSS variable that Desk v16 already reads (Espresso
tokens), plus colour-only rules for the active sidebar row and solid buttons.
No layout, size or visibility is touched.

- Accents: six presets. Each one is run through derive(), the same function
  iwan.js uses for a colour the user picks, so every accent meets the same
  contrast floors in light and dark.
- Tones: "cool" (default) and "warm" tint Frappe's grey scale; every step keeps
  the brightness of Frappe's own grey, so contrast in Desk stays as designed.
  "neutral" leaves Frappe's greys alone.
- Strength: "clear" (default) also colours the sidebar, the active row and
  checkboxes; "calm" keeps the accent to buttons and links.
- Workspaces: "raised" cards (soft shadow) or Frappe's "flat" ones, and the
  main colour on numbers, link headings and the hovered shortcut, or "off".
- Links always use the accent ink: Frappe's own link blue is 3.4:1 on white,
  under the 4.5:1 floor for text.
"""

import colorsys
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "iwan" / "public" / "css" / "iwan.css"
SHARED = ROOT / "design" / "src" / "iwan-desk-shared.css"
FIXES = ROOT / "design" / "src" / "iwan-frappe-fixes.css"
JS = ROOT / "iwan" / "public" / "js" / "iwan.js"

# --- colour maths (kept identical to iwan.js) ------------------------------


def hex_rgb(h):
	h = h.lstrip("#")
	return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def rgb_hex(rgb):
	return "#" + "".join(f"{round(max(0, min(1, c)) * 255):02x}" for c in rgb)


def lum(h):
	def ch(c):
		return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

	r, g, b = hex_rgb(h)
	return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
	la, lb = lum(a), lum(b)
	return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def hsl(h, s, l):
	return rgb_hex(colorsys.hls_to_rgb(h, l, s))


def to_hsl(hx):
	h, l, s = colorsys.rgb_to_hls(*hex_rgb(hx))
	return h, s, l


DARK_INK = "#14171c"  # Desk's --ink-base in dark (our gray-950): text on light solids


def derive(base):
	"""One accent colour -> every shade Desk needs, light and dark."""
	h, s, l = to_hsl(base)
	s = min(s, 0.85)
	L = l
	while contrast("#ffffff", hsl(h, s, L)) < 5.0 and L > 0.05:
		L -= 0.01
	soft = hsl(h, min(s, 0.5), 0.935)
	Li = L
	while contrast(hsl(h, s, Li), soft) < 6.0 and Li > 0.05:
		Li -= 0.01
	ds = min(s, 0.62)
	D = max(l, 0.55)
	while contrast(hsl(h, ds, D), DARK_INK) < 7.5 and D < 0.95:
		D += 0.01
	dsoft = hsl(h, min(s, 0.38), 0.17)
	Di = 0.6
	while contrast(hsl(h, ds, Di), dsoft) < 6.5 and Di < 0.97:
		Di += 0.01
	return {
		"L-solid": hsl(h, s, L),
		"L-hover": hsl(h, s, L * 0.84),
		"L-active": hsl(h, s, L * 0.7),
		"L-soft": soft,
		"L-line": hsl(h, min(s, 0.4), 0.78),
		"L-ink": hsl(h, s, Li),
		"L-tint": hsl(h, min(s, 0.4), 0.955),
		"D-solid": hsl(h, ds, D),
		"D-hover": hsl(h, ds, min(D + 0.06, 0.95)),
		"D-active": hsl(h, ds, min(D + 0.12, 0.97)),
		"D-soft": dsoft,
		"D-line": hsl(h, min(s, 0.3), 0.32),
		"D-ink": hsl(h, ds, Di),
		"D-tint": hsl(h, min(s, 0.3), 0.135),
	}


def match_grey(grey, hue, sat):
	"""A tinted colour with the same relative luminance as Frappe's grey."""
	target = lum(grey)
	lo, hi = 0.0, 1.0
	for _ in range(40):
		mid = (lo + hi) / 2
		if lum(hsl(hue, sat, mid)) < target:
			lo = mid
		else:
			hi = mid
	return hsl(hue, sat, (lo + hi) / 2)


# --- inputs -----------------------------------------------------------------

# Frappe v16 espresso/colors.css
FRAPPE_L = {"50": "#f8f8f8", "100": "#f3f3f3", "200": "#ededed", "300": "#e2e2e2", "400": "#c7c7c7", "500": "#999999",
	"600": "#7c7c7c", "700": "#525252", "800": "#383838", "900": "#171717", "950": "#0f0f0f"}
FRAPPE_D = {"50": "#f8f8f8", "100": "#d9d9d9", "200": "#afafaf", "300": "#999999", "400": "#7a7a7a", "450": "#575757",
	"500": "#424242", "600": "#383838", "700": "#292929", "800": "#242424", "900": "#1f1f1f", "950": "#171717"}

# Shipped in 0.2.0 (hue 214); kept exactly so nothing shifts for current users.
COOL_L = {"50": "#f8f8fa", "100": "#f2f3f6", "200": "#ebedf1", "300": "#dfe2e8", "400": "#c0c7d1", "500": "#919aa5",
	"600": "#727e8c", "700": "#4b525c", "800": "#34393f", "900": "#15171a", "950": "#0e1011"}
COOL_D = {"50": "#f7f8f9", "100": "#d6d9de", "200": "#a9afb8", "300": "#919aa5", "400": "#717b8a", "450": "#4c5869",
	"500": "#39424f", "600": "#303943", "700": "#242a31", "800": "#1f242b", "900": "#1b1f25", "950": "#14171c"}

WARM_HUE = 34 / 360
WARM_L = {k: match_grey(v, WARM_HUE, 0.16 if int(k) <= 400 else 0.08) for k, v in FRAPPE_L.items()}
WARM_D = {k: match_grey(v, WARM_HUE, 0.12 if int(k) >= 500 else 0.07) for k, v in FRAPPE_D.items()}

# Presets: no green, no purple. Order is the order in Settings.
ACCENTS = {
	"lapis": "#22508f",
	"petrol": "#1f5d74",
	"copper": "#a5482a",
	"walnut": "#6b4628",
	"amber": "#8a5a0b",
	"graphite": "#323a45",
}

# iwan.js carries the same list for the Settings swatches: keep them in step.
js = JS.read_text(encoding="utf-8")
js_list = dict(re.findall(r'(\w+): "(#[0-9a-f]{6})"', js[js.index("ACCENTS = {") : js.index("};", js.index("ACCENTS = {"))]))
assert js_list == ACCENTS, f"iwan.js ACCENTS differ: {js_list}"

# --- CSS --------------------------------------------------------------------

ON = "html:not([data-iwan-off])"
LIGHT = f'{ON}:not([data-theme="dark"]):not(.dark)'
DARK_SEL = [f'{ON}[data-theme="dark"]', f"{ON}.dark"]
NOT_TONE = ':not([data-iwan-tone="warm"]):not([data-iwan-tone="neutral"])'
CLEAR = ':not([data-iwan-strength="calm"])'


def dark(suffix="", tail=""):
	return ",\n".join(f"{s}{suffix}{tail}" for s in DARK_SEL)


def block(sel, props):
	body = "\n".join(f"\t{k}: {v};" for k, v in props.items())
	return f"{sel} {{\n{body}\n}}\n"


def accent_vars(base):
	return {f"--iw-{k}": v for k, v in derive(base).items()}


parts = [
	"""/* Iwan: the calm look for all of Desk. Generated by design/tools/build_theme_css.py.

   Safe by construction:
   - Only colour variables Desk v16 already uses (Espresso tokens), plus
     colour-only rules for solid buttons and the active sidebar row. Nothing
     moves, hides or changes size.
   - Tinted greys keep the brightness of Frappe's own greys, so every text and
     background pair keeps Frappe's contrast.
   - Settings live on <html> (data-iwan-accent, data-iwan-tone,
     data-iwan-strength), set by iwan.js from this browser's saved choice.
   - Off switch: ?iwan=off in any Desk URL, or Iwan > Settings.
*/
"""
]

parts.append("/* ---- Accent shades (light L-*, dark D-*) --------------------------- */\n")
parts.append(block(ON, accent_vars(ACCENTS["lapis"])))
for name, base in ACCENTS.items():
	if name != "lapis":
		parts.append(block(f'{ON}[data-iwan-accent="{name}"]', accent_vars(base)))

parts.append("\n/* ---- Tones: tinted grey scales ------------------------------------- */\n")
parts.append(block(LIGHT + NOT_TONE, {**{f"--gray-{k}": v for k, v in COOL_L.items()}, "--surface-base": "#fafbfc"}))
parts.append(block(LIGHT + '[data-iwan-tone="warm"]', {**{f"--gray-{k}": v for k, v in WARM_L.items()}, "--surface-base": match_grey("#fafafa", WARM_HUE, 0.3)}))
parts.append(block(dark(NOT_TONE), {f"--gray-{k}": v for k, v in COOL_D.items()}))
parts.append(block(dark('[data-iwan-tone="warm"]'), {f"--gray-{k}": v for k, v in WARM_D.items()}))
parts.append(block(LIGHT + ':not([data-iwan-tone="neutral"])', {
	"--surface-elevation-1": "#ffffff", "--surface-elevation-2": "#ffffff", "--surface-elevation-3": "#ffffff"}))

# Muted text (--ink-gray-5: number card labels, placeholders, sidebar group
# headings) is 4.17:1 on white in Frappe itself, under the 4.5:1 floor. Iwan gives
# it a grey of the tone's hue that reaches 4.6:1 on the lightest surface it sits on
# in dark and the darkest in light (gray-100 light, gray-800 dark).
def muted(bg, hue, sat, dark_mode):
	lo, hi = 0.0, 1.0
	for _ in range(40):
		mid = (lo + hi) / 2
		ok = contrast(hsl(hue, sat, mid), bg) >= 4.6
		if dark_mode:
			hi, lo = (mid, lo) if ok else (hi, mid)
		else:
			lo, hi = (mid, hi) if ok else (lo, mid)
	return hsl(hue, sat, hi if dark_mode else lo)


COOL_HUE = 214 / 360
MUTED = {
	"cool": (muted(COOL_L["100"], COOL_HUE, 0.10, False), muted(COOL_D["800"], COOL_HUE, 0.10, True)),
	"warm": (muted(WARM_L["100"], WARM_HUE, 0.08, False), muted(WARM_D["800"], WARM_HUE, 0.07, True)),
	"neutral": (muted(FRAPPE_L["100"], 0, 0, False), muted(FRAPPE_D["800"], 0, 0, True)),
}
parts.append("\n/* ---- Readable muted text (Frappe's is 4.17:1) ----------------------- */\n")
parts.append(block(LIGHT + NOT_TONE, {"--ink-gray-5": MUTED["cool"][0]}))
parts.append(block(LIGHT + '[data-iwan-tone="warm"]', {"--ink-gray-5": MUTED["warm"][0]}))
parts.append(block(LIGHT + '[data-iwan-tone="neutral"]', {"--ink-gray-5": MUTED["neutral"][0]}))
parts.append(block(dark(NOT_TONE), {"--ink-gray-5": MUTED["cool"][1]}))
parts.append(block(dark('[data-iwan-tone="warm"]'), {"--ink-gray-5": MUTED["warm"][1]}))
parts.append(block(dark('[data-iwan-tone="neutral"]'), {"--ink-gray-5": MUTED["neutral"][1]}))

parts.append("\n/* ---- Accent in use ------------------------------------------------- */\n")
parts.append(block(LIGHT, {
	"--primary": "var(--iw-L-solid)", "--primary-color": "var(--iw-L-solid)", "--btn-primary": "var(--iw-L-solid)",
	"--iw-accent": "var(--iw-L-solid)", "--iw-accent-soft": "var(--iw-L-soft)", "--iw-accent-line": "var(--iw-L-line)",
	"--iw-accent-ink": "var(--iw-L-ink)",
	# Frappe's own link blue is 3.4:1 on white; the accent ink is at least 6:1.
	"--ink-blue-link": "var(--iw-L-ink)",
	"--iw-warn-fg": "#774700", "--iw-warn-bg": "#f5ead1", "--iw-warn-line": "#e0c893",
}))
parts.append(block(f'{LIGHT} .es-button:not([data-theme="red"])', {
	"--bt-solid-bg": "var(--iw-L-solid)", "--bt-solid-bg-hover": "var(--iw-L-hover)", "--bt-solid-bg-active": "var(--iw-L-active)"}))
parts.append("/* Dark: --primary is left to Desk (frappe/frappe#48467). Solid buttons are a\n   light accent with Desk's own dark text on them. */\n")
parts.append(block(dark(), {
	"--btn-primary": "var(--iw-D-solid)",
	"--iw-accent": "var(--iw-D-solid)", "--iw-accent-soft": "var(--iw-D-soft)", "--iw-accent-line": "var(--iw-D-line)",
	"--iw-accent-ink": "var(--iw-D-ink)",
	"--ink-blue-link": "var(--iw-D-ink)",
	"--iw-warn-fg": "#eac47c", "--iw-warn-bg": "#33280f", "--iw-warn-line": "#5a4720",
}))
parts.append(block(dark("", ' .es-button:not([data-theme="red"])'), {
	"--bt-solid-bg": "var(--iw-D-solid)", "--bt-solid-bg-hover": "var(--iw-D-hover)", "--bt-solid-bg-active": "var(--iw-D-active)"}))

parts.append("\n/* ---- Strength \"clear\": sidebar, active row, checkboxes ------------- */\n")
parts.append(block(LIGHT + CLEAR, {"--desk-sidebar-bg": "var(--iw-L-tint)", "--checkbox-color": "var(--iw-L-solid)"}))
parts.append(block(dark(CLEAR), {"--desk-sidebar-bg": "var(--iw-D-tint)"}))
parts.append(block(f"{ON}{CLEAR} .body-sidebar .active-sidebar", {"background": "var(--iw-accent-soft)"}))
parts.append(block(f"{ON}{CLEAR} .body-sidebar .active-sidebar .item-anchor", {"color": "var(--iw-accent-ink)"}))

# Workspaces (frappe/public/scss/desk/desktop.scss on version-16). Only colour,
# border colour, shadow and background: no padding, size or border width changes,
# so no card moves. A colour set on a number card by the user (inline style) wins.
RAISED = ':not([data-iwan-ws-cards="flat"])'
WS_ACCENT = ':not([data-iwan-ws-accent="off"])'
CARDS = [".widget.shortcut-widget-box", ".widget.number-widget-box", ".widget.dashboard-widget-box", ".widget.quick-list-widget-box"]
parts.append("\n/* ---- Workspaces: raised cards (default; \"flat\" = Frappe's own) ------- */\n")
parts.append(block(",\n".join(f"{ON}{RAISED} {c}" for c in CARDS), {
	"background-color": "var(--surface-elevation-1, var(--card-bg))",
	"border-color": "var(--outline-gray-1)",
	"box-shadow": "0 1px 2px rgb(16 24 40 / .05), 0 4px 12px -6px rgb(16 24 40 / .10)",
	"transition": "box-shadow 160ms ease, border-color 160ms ease",
}))
parts.append(block(",\n".join(f"{ON}{RAISED} {c}:hover" for c in CARDS[:2]), {
	"box-shadow": "0 2px 4px rgb(16 24 40 / .06), 0 10px 24px -10px rgb(16 24 40 / .18)",
}))
parts.append(block(",\n".join(f"{s}{RAISED} {c}" for s in DARK_SEL for c in CARDS), {
	"box-shadow": "0 1px 2px rgb(0 0 0 / .35), 0 6px 16px -8px rgb(0 0 0 / .5)",
}))
parts.append("\n/* ---- Workspaces: main colour (default; \"off\" = grey) --------------- */\n")
parts.append(block(f"{ON}{WS_ACCENT} .widget.number-widget-box .widget-content .number", {"color": "var(--iw-accent-ink)"}))
parts.append(block(f"{ON}{WS_ACCENT} .widget.number-widget-box", {
	"background-image": "linear-gradient(var(--iw-accent), var(--iw-accent))",
	"background-size": "3px 100%", "background-repeat": "no-repeat", "background-position": "left top",
}))
parts.append(block(f'{ON}{WS_ACCENT}[dir="rtl"] .widget.number-widget-box', {"background-position": "right top"}))
parts.append(block(f"{ON}{WS_ACCENT} .widget.links-widget-box .widget-head .widget-label .widget-title", {"color": "var(--iw-accent-ink)"}))
parts.append(block(f"{ON}{WS_ACCENT} .widget.shortcut-widget-box:hover", {
	"--icon-stroke": "var(--iw-accent-ink)", "border-color": "var(--iw-accent)"}))
parts.append(block(f"{ON}{WS_ACCENT} .widget.shortcut-widget-box:hover .widget-label .widget-title", {"color": "var(--iw-accent-ink)"}))

parts.append("\n")
parts.append(SHARED.read_text(encoding="utf-8"))
parts.append(FIXES.read_text(encoding="utf-8"))
OUT.write_text("".join(parts), encoding="utf-8")

# --- report -----------------------------------------------------------------
print("wrote", OUT.relative_to(ROOT))
worst = 99
for name, base in ACCENTS.items():
	d = derive(base)
	r = {
		"white on L-solid": contrast("#ffffff", d["L-solid"]),
		"L-ink on L-soft": contrast(d["L-ink"], d["L-soft"]),
		"L-ink on white": contrast(d["L-ink"], "#ffffff"),
		"dark ink on D-solid": contrast(DARK_INK, d["D-solid"]),
		"D-ink on D-soft": contrast(d["D-ink"], d["D-soft"]),
	}
	worst = min(worst, *r.values())
	print(f"{name:9}", "  ".join(f"{k} {v:.2f}" for k, v in r.items()))
print("worst accent pair: %.2f" % worst)
for k, (l, d) in MUTED.items():
	print(f"muted {k}: light {l} ({contrast(l, '#ffffff'):.2f} on white), dark {d}")
drift = 0
for scale, ref in ((WARM_L, FRAPPE_L), (WARM_D, FRAPPE_D), (COOL_L, FRAPPE_L), (COOL_D, FRAPPE_D)):
	for k in ref:
		# contrast against white and against black moves by under 2%
		for edge in ("#ffffff", "#000000"):
			d = abs(contrast(scale[k], edge) / contrast(ref[k], edge) - 1)
			drift = max(drift, d)
assert drift < 0.02, drift
print("tinted greys: contrast within %.1f%% of Frappe's own greys" % (drift * 100))
