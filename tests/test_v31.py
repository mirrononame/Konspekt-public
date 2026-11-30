"""3.1: код і малюнки в конспектах (SVG → PDF без залежностей, noteslint, сторінка лекції), безпечна видача SVG,
малюнки в пакеті для однокурсника, перегляд коду «як в IDE»."""
import json
import subprocess
import sys
import zipfile
from datetime import datetime
from pathlib import Path

from fixture import _w

ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / "tools"
SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 160">
  <rect width="680" height="160" fill="#ffffff"/>
  <rect x="40" y="30" width="200" height="90" rx="6" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
  <text x="140" y="54" text-anchor="middle" font-size="14" font-weight="bold">Czytelnik łódź</text>
  <line x1="240" y1="75" x2="440" y2="75" stroke="#334155" stroke-width="2" stroke-dasharray="6 4"/>
  <polygon points="440,75 428,69 428,81" fill="#334155"/>
  <path d="M 40 140 C 200 100, 400 160, 600 140 Z" fill="none" stroke="#dc2626"/>
  <g transform="translate(10,5)"><circle cx="600" cy="40" r="10" fill="#15803d"/><ellipse cx="560" cy="40" rx="12" ry="6"/></g>
</svg>"""
NOTES = """# IO — Diagram klas

**Przedmiot:** IO · **Data:** 24.11.2026

Tekst.

![Rys. 1. Czytelnik i wypożyczenie](rys/klasy.svg)

```java
class Czytelnik { int nrKarty; }
```
"""


def _tool(name, *args, cwd=None):
    return subprocess.run([sys.executable, str(TOOLS / name), *args], capture_output=True, text=True, encoding="utf-8", cwd=cwd)


def test_svgmini_draws_subset(tmp_path):
    sys.path.insert(0, str(TOOLS))
    from svgmini import svg_drawing
    p = tmp_path / "a.svg"
    p.write_text(SVG, encoding="utf-8")
    d = svg_drawing(str(p), 400)
    assert round(d.width) == 400 and round(d.height) == round(160 * 400 / 680)


def test_mkpdf_embeds_figure(tmp_path):
    (tmp_path / "rys").mkdir()
    (tmp_path / "rys" / "klasy.svg").write_text(SVG, encoding="utf-8")
    (tmp_path / "notes.md").write_text(NOTES, encoding="utf-8")
    r = _tool("mkpdf.py", str(tmp_path / "notes.md"), str(tmp_path / "notes.pdf"), "stopka", "Tytuł")
    assert r.returncode == 0, r.stderr
    assert "pominięty" not in r.stderr
    from pypdf import PdfReader
    text = PdfReader(str(tmp_path / "notes.pdf")).pages[0].extract_text()
    assert "Czytelnik" in text and "Rys. 1." in text


def test_noteslint_checks_figures(tmp_path):
    (tmp_path / "notes.md").write_text(NOTES, encoding="utf-8")
    r = _tool("noteslint.py", str(tmp_path / "notes.md"), "--type", "note")
    assert r.returncode == 1 and "немає файлу малюнка rys/klasy.svg" in r.stdout
    (tmp_path / "rys").mkdir()
    (tmp_path / "rys" / "klasy.svg").write_text(SVG.replace("<rect width", '<marker id="m"/><rect width'), encoding="utf-8")
    r = _tool("noteslint.py", str(tmp_path / "notes.md"), "--type", "note")
    assert "заборонені елементи marker" in r.stdout
    (tmp_path / "rys" / "klasy.svg").write_text(SVG, encoding="utf-8")
    r = _tool("noteslint.py", str(tmp_path / "notes.md"), "--type", "note")
    assert r.returncode == 0, r.stdout


def test_noteslint_code_not_counted(tmp_path):
    sys.path.insert(0, str(TOOLS))
    import noteslint
    big = "# T\n\n**Przedmiot:** X\n\n```python\n" + "x = 1\n" * 3000 + "```\n"
    assert not any("задовгий" in m for _, m in noteslint.lint(big, "W"))


def _lec(data_dir, lid):
    d = data_dir / "lectures" / lid
    now = datetime.now().astimezone().isoformat(timespec="seconds")
    _w(d / "meta.json", {"id": lid, "subject_id": "so", "type": "W", "date": "2026-11-20", "time": "09:15", "title": "",
                         "files": [], "claude": {"requested": False}, "created_at": now})
    _w(d / "output" / "notes.md", NOTES)
    (d / "output" / "notes.pdf").write_bytes(b"%PDF-1.4\n%%EOF\n")
    _w(d / "output" / "rys" / "klasy.svg", SVG)
    _w(d / "output" / "result.json", {"status": "done", "completed_at": now, "title": "Diagram klas"})
    return d


def test_svg_served_sandboxed(client, data_dir):
    lid = "2026-11-20_0915_so_rys1"
    _lec(data_dir, lid)
    r = client.get(f"/api/lectures/{lid}/output/rys/klasy.svg")
    assert r.status_code == 200 and "svg" in r.headers["content-type"]
    assert "sandbox" in r.headers.get("content-security-policy", "")
    r = client.get(f"/api/lectures/{lid}/output/notes.md")
    assert "sandbox" not in r.headers.get("content-security-policy", "")


def test_share_pack_includes_figures(client, data_dir):
    from app import share
    lid = "2026-11-20_0915_so_rys2"
    _lec(data_dir, lid)
    z = zipfile.ZipFile(share.export(["so"]))
    names = z.namelist()
    al = json.loads(z.read("share.json")).get("aliases", {}) if "share.json" in names else {}
    assert any(n.endswith(f"{lid}/output/rys/klasy.svg") for n in list(names) + list(al)), names


def test_codeview_and_assets_wired():
    st = ROOT / "app" / "static"
    idx = (st / "index.html").read_text(encoding="utf-8")
    sw = (st / "sw.js").read_text(encoding="utf-8")
    assert "/static/codeview.js?v=" in idx
    ver = idx.split("/static/codeview.js?v=")[1].split('"')[0]
    assert f"/static/codeview.js?v={ver}" in sw
    js = (st / "codeview.js").read_text(encoding="utf-8")
    assert "vhd:" in js and "java:" in js and "download" in js
    for lang in ("en", "ru"):
        d = json.loads((st / "i18n" / f"{lang}.json").read_text(encoding="utf-8"))
        assert "{0} рядків" in d and "Перенос рядків" in d


def test_protocol_mentions_code_and_figures():
    core = (ROOT / "app" / "CLAUDE.md").read_text(encoding="utf-8")
    assert "W kodzie" in core and "R_rysunki.md" in core
    assert len(core.encode("utf-8")) < 32000
    r = (ROOT / "app" / "protocol" / "R_rysunki.md").read_text(encoding="utf-8")
    assert "<marker>" in r and "viewBox" in r
