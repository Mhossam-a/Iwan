"""Build a child-table test page from Frappe's own desk CSS, to check Iwan against it.

Frappe's styles are compiled from source (a branch of frappe/frappe, Bootstrap
4.6.2 as Frappe pins it), then cut down to the rules a form and its child table
use, and inlined with Iwan's CSS and JS into one page with mock data. The page
builds rows the way grid_row.js does and has checks you call from the console:

    await T.scenario(true)   add two rows, widen two columns, add three more;
                             reports cells out of line with the heading
    T.alignment(), T.overlaps(), T.cell_overlaps(), T.currency_overlaps()

Open it with ?iwan=off for plain Frappe, ?full=1 for a full-width form.

    pip install libsass                       (once, into any Python)
    python design/tools/grid_test.py fetch <cache dir> [--branch version-16]
    python design/tools/grid_test.py build <cache dir>
    -> <cache dir>/test.html   (serve the folder over http and open it)

The cache stays outside the repo: it holds Frappe's and Bootstrap's sources.
"""

import argparse
import json
import os
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEMPLATE = ROOT / "design" / "grid-test" / "table.html"
BOOTSTRAP = "v4.6.2"


def get(url):
	with urllib.request.urlopen(url, timeout=60) as r:
		return r.read()


def fetch(cache, branch):
	tree = json.loads(get(f"https://api.github.com/repos/frappe/frappe/git/trees/{branch}?recursive=1"))
	paths = [i["path"] for i in tree["tree"] if i["type"] == "blob"
		and i["path"].startswith(("frappe/public/scss/", "frappe/public/css/"))
		and i["path"].endswith((".scss", ".css"))]
	bs = json.loads(get(f"https://api.github.com/repos/twbs/bootstrap/git/trees/{BOOTSTRAP}?recursive=1"))
	bs_paths = [i["path"] for i in bs["tree"] if i["path"].startswith("scss/") and i["path"].endswith(".scss")]
	jobs = [(f"https://raw.githubusercontent.com/frappe/frappe/{branch}/{p}", cache / p) for p in paths]
	jobs += [(f"https://raw.githubusercontent.com/twbs/bootstrap/{BOOTSTRAP}/{p}", cache / "node_modules/bootstrap" / p) for p in bs_paths]

	def one(job):
		url, out = job
		out.parent.mkdir(parents=True, exist_ok=True)
		out.write_bytes(get(url))

	with ThreadPoolExecutor(16) as ex:
		list(ex.map(one, jobs))
	(cache / "branch.txt").write_text(branch, encoding="utf-8")
	print(f"{len(paths)} Frappe and {len(bs_paths)} Bootstrap files from {branch}")


def css_functions(src):
	# libsass reads min()/max()/clamp() as Sass functions; Frappe means the CSS ones.
	out, i = [], 0
	for m in re.finditer(r"(?<![\w$-])(min|max|clamp)\(", src):
		if m.start() < i:
			continue
		depth, j = 1, m.end()
		while j < len(src) and depth:
			depth += {"(": 1, ")": -1}.get(src[j], 0)
			j += 1
		args = src[m.end():j - 1]
		if "$" not in args and "#{" not in args:
			out += [src[i:m.start()], m.group(1).capitalize() + "("]
			i = m.end()
	out.append(src[i:])
	return "".join(out)


def compile_desk(cache):
	import sass

	bs = cache / "node_modules" / "bootstrap"

	def find(path, prev):
		bases = [Path(prev).parent] if prev and prev != "stdin" else []
		bases.append(cache)
		if path.startswith("~bootstrap/"):
			bases, path = [bs], path[len("~bootstrap/"):]
		for b in bases:
			p = (b / path).resolve()
			for c in (p, p.with_name(p.name + ".scss"), p.with_name(p.name + ".css"),
				p.with_name("_" + p.name + ".scss"), p / "index.scss", p / "_index.scss"):
				if c.is_file():
					return c
		return None

	def importer(path, prev=None):
		if (path.startswith("~") and not path.startswith("~bootstrap/")) or "node_modules/highlight" in path or "fonts/inter" in path:
			return [(path, "")]  # charts, video player, code colours, font files: not used by a form
		f = find(path, prev)
		if not f:
			return None
		src = f.read_text(encoding="utf-8")
		return [(str(f), src if bs in f.parents else css_functions(src))]

	entry = cache / "frappe/public/scss/desk.bundle.scss"
	return sass.compile(string=css_functions(entry.read_text(encoding="utf-8")),
		include_paths=[str(cache / "frappe/public/scss")], importers=[(0, importer)], output_style="expanded")


def prune(css, page):
	used = set(re.findall(r"[\w-]+", " ".join(re.findall(r'class="([^"]*)"', page))))
	used |= {"editable-row", "hidden", "grid-row-open", "full-width", "has-error", "invalid", "awesomplete",
		"input-sm", "bold", "grid-currency-has-value", "grid-currency-symbol-right", "form-in-grid",
		"sticky-grid-col", "grid-data-last", "dark"}
	css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)

	def blocks(s):
		i, n = 0, len(s)
		while i < n:
			j = s.find("{", i)
			if j < 0:
				return
			depth, k = 1, j + 1
			while k < n and depth:
				depth += {"{": 1, "}": -1}.get(s[k], 0)
				k += 1
			yield s[i:j].strip(), s[j + 1:k - 1]
			i = k

	def keep(sel):
		return any(all(c in used for c in re.findall(r"\.([\w-]+)", re.sub(r":not\([^)]*\)", "", part)))
			for part in sel.split(","))

	def walk(s):
		out = []
		for pre, body in blocks(s):
			if pre.startswith(("@media", "@supports", "@layer")):
				inner = walk(body)
				if inner.strip():
					out.append(f"{pre}{{{inner}}}")
			elif pre.startswith(("@font-face", "@import")):
				continue
			elif pre.startswith("@") or keep(pre):
				out.append(f"{pre}{{{body}}}")
		return "\n".join(out)

	return walk(css)


def build(cache):
	page = TEMPLATE.read_text(encoding="utf-8")
	desk = prune(compile_desk(cache), page)
	iwan_css = (ROOT / "iwan/public/css/iwan.css").read_text(encoding="utf-8")
	iwan_js = (ROOT / "iwan/public/js/iwan.js").read_text(encoding="utf-8")
	page = (page.replace("<!-- FRAPPE_DESK_CSS -->", f'<style id="frappe-desk">{desk}</style>')
		.replace("<!-- IWAN_CSS -->", f'<style id="iwan">{iwan_css}</style>')
		.replace("<!-- IWAN_JS -->", f"<script>{iwan_js}</script>"))
	out = cache / "test.html"
	out.write_text(page, encoding="utf-8")
	branch = (cache / "branch.txt").read_text(encoding="utf-8") if (cache / "branch.txt").exists() else "?"
	print(f"{out} ({len(page) // 1000} KB; Frappe {branch}, {len(desk) // 1000} KB of its CSS kept)")


def main():
	ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
	ap.add_argument("command", choices=["fetch", "build"])
	ap.add_argument("cache", type=Path)
	ap.add_argument("--branch", default="version-16")
	a = ap.parse_args()
	cache = a.cache.resolve()
	if ROOT in cache.parents or cache == ROOT:
		sys.exit("Keep the cache outside the repo.")
	cache.mkdir(parents=True, exist_ok=True)
	fetch(cache, a.branch) if a.command == "fetch" else build(cache)


if __name__ == "__main__":
	main()
