"""Fail if Iwan could change the layout of ERPNext screens.

Iwan's promise is that it only recolours Desk. This check holds it to that, so a
future rule cannot move or resize a form field, a child-table cell or a button:

1. Global CSS (loaded on every Desk page): a rule may set sizes, spacing,
   position or fonts only on Iwan's own elements or the Company Indicator skin.
   Everywhere else only colour, background, border colour, shadow and transition.
2. Global CSS may override Frappe variables only if they are colours, never
   sizes such as --text-base, --padding-md or --btn-height.
3. Page CSS (stays in the page head after the Iwan page is visited): every
   selector must stay inside Iwan's own classes.
4. Global JS: may touch only the <html> element (attributes and colour
   variables), never other elements, Frappe classes or the router.

The one exception is FRAPPE_FIXES: a layout rule that corrects a Frappe bug
(design/src/iwan-frappe-fixes.css). Each is listed here by exact selector and
property, so a new one cannot slip in unnoticed.

Run: python -I design/tools/check_layout_safety.py
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GLOBAL_CSS = ROOT / "iwan/public/css/iwan.css"
GLOBAL_JS = ROOT / "iwan/public/js/iwan.js"
PAGE_CSS = ROOT / "iwan/iwan/page/iwan/iwan.css"

PAINT_ONLY = {
	"color", "background", "background-color", "background-image", "background-position",
	"background-repeat", "background-size", "border-color", "box-shadow", "outline-color",
	"transition", "fill", "stroke",
}
OWN = re.compile(r"\.ci-|#company-indicator-badge|\.iwan-")
COLOUR_VAR = re.compile(
	r"^--(gray|ink|surface|primary|btn-primary|bt-solid|checkbox-color|desk-sidebar-bg|icon-stroke)"
)
FRAPPE_FIXES = {
	# Child-table columns shift after a column is widened (grid.js setup_column_resize).
	('html:not([data-iwan-off]) .form-grid .grid-static-col[data-fieldname]', "flex-grow"),
}
JS_FORBIDDEN = [
	"querySelector", "getElementsBy", "getElementById", "document.body", "$(", "jQuery",
	"frappe.ui.form", "frappe.router", "history.", "MutationObserver", ".prototype.",
	"innerHTML", "appendChild", "insertAdjacent",
]


def rules(css):
	css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
	for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
		sel = " ".join(m.group(1).split())
		if sel.startswith("@"):
			continue
		decls = [d.strip() for d in m.group(2).split(";") if ":" in d]
		yield sel, [(d.split(":", 1)[0].strip(), d.split(":", 1)[1].strip()) for d in decls]


def main():
	problems = []
	counts = {"global rules": 0, "page rules": 0}

	for sel, decls in rules(GLOBAL_CSS.read_text(encoding="utf-8")):
		counts["global rules"] += 1
		parts = [s.strip() for s in sel.split(",")]
		own = all(OWN.search(p) for p in parts)
		for prop, _ in decls:
			if (sel, prop) in FRAPPE_FIXES:
				counts["Frappe fixes"] = counts.get("Frappe fixes", 0) + 1
				continue
			if prop.startswith("--"):
				if not prop.startswith("--iw-") and not COLOUR_VAR.match(prop):
					problems.append(f"global CSS overrides a non-colour Frappe variable {prop} in: {sel[:100]}")
			elif prop not in PAINT_ONLY and not own:
				problems.append(f"global CSS sets {prop} on ERPNext elements: {sel[:100]}")

	for sel, _ in rules(PAGE_CSS.read_text(encoding="utf-8")):
		counts["page rules"] += 1
		for part in sel.split(","):
			part = part.strip()
			if part in ("from", "to") or part.endswith("%"):
				continue
			if ".iwan-" not in part:
				problems.append(f"page CSS reaches outside the Iwan page: {part[:100]}")

	js = GLOBAL_JS.read_text(encoding="utf-8")
	for word in JS_FORBIDDEN:
		if word in js:
			problems.append(f"global JS uses {word!r}: it must touch only the <html> element")

	for p in problems:
		print("FAIL", p)
	print(f"{len(problems)} problem(s); {counts['global rules']} global rules, "
		f"{counts['page rules']} page rules and the global JS checked; "
		f"{counts.get('Frappe fixes', 0)} listed Frappe fix(es)")
	return 1 if problems else 0


if __name__ == "__main__":
	sys.exit(main())
