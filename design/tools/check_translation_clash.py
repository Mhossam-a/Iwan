"""Make sure Iwan's Arabic rows never change a word in Frappe or ERPNext.

Frappe merges every app's translations into one table, and the app installed
last wins. A row like "Clear" -> "واضح" in iwan/translations/ar.csv would turn
Frappe's own "Clear" button into "واضح" everywhere. Rows for words Frappe or
ERPNext already translate must carry the context "Iwan" (third column), and the
code must call __(text, null, "Iwan") for them.

    python design/tools/check_translation_clash.py <frappe ar.po> <erpnext ar.po>

The .po files are frappe/locale/ar.po and erpnext/locale/ar.po on version-16.
"""

import ast
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read_po(path):
	out, cur, field = {}, {}, None
	for line in Path(path).read_text(encoding="utf-8").splitlines() + [""]:
		line = line.strip()
		if not line:
			if cur.get("msgid") and not cur.get("msgctxt"):
				out[cur["msgid"]] = cur.get("msgstr", "")
			cur, field = {}, None
			continue
		if line.startswith("#"):
			continue
		for key in ("msgctxt", "msgid", "msgstr"):
			if line.startswith(key + " "):
				field = key
				cur[key] = ast.literal_eval(line[len(key) + 1 :])
				break
		else:
			if line.startswith('"') and field:
				cur[field] += ast.literal_eval(line)
	return out


known = {}
for po in sys.argv[1:]:
	known.update(read_po(po))
if not known:
	sys.exit("give the Frappe and ERPNext ar.po files")

clash = 0
with open(ROOT / "iwan" / "translations" / "ar.csv", encoding="utf-8") as f:
	for row in csv.reader(f):
		if not row or (len(row) > 2 and row[2]):
			continue  # has a context: only Iwan's own calls use it
		src, ar = row[0], row[1]
		if src in known and known[src] and known[src] != ar:
			clash += 1
			print(f"CLASH  {src!r}: Frappe/ERPNext say {known[src]!r}, Iwan says {ar!r}")
print(f"{clash} clash(es) among Iwan's context-free rows ({len(known)} Frappe/ERPNext strings checked)")
sys.exit(1 if clash else 0)
