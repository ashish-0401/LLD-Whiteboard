#!/usr/bin/env python3
"""Regenerates content/bundle.js so the site also works when index.html is opened directly (file://).
Run from the site folder after editing anything in content/ or assets/diagrams/:  python3 tools/build.py
On GitHub Pages the live files are fetched, so this only matters for double clicking index.html."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
files = {}
meta = json.loads((root / "content/guides.json").read_text(encoding="utf-8"))
paths = ["content/guides.json", "content/pain-map.json", "content/tracker.json"]
paths += [g["file"] for g in meta["guides"]]
paths += sorted(str(p.relative_to(root)) for p in (root / "assets/diagrams").glob("*.svg"))
for p in paths:
    files[p] = (root / p).read_text(encoding="utf-8")
out = "window.__WB = " + json.dumps(files, ensure_ascii=False).replace("</", "<\\/") + ";\n"
(root / "content/bundle.js").write_text(out, encoding="utf-8")
print(f"bundled {len(files)} files, {len(out) // 1024} KB")
