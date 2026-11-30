"""3.0: «сходинки» лаб — кроки з інструкції чи steps.json, «Крок готовий», CHAT.md з поточним кроком, «Наступний крок»."""
import json
from datetime import date, datetime, timedelta

from fixture import _w

LAB = "2026-11-16_0730_so_step1"
PLAN = """# SO — Lab 4 (instrukcja)

## Cel w 1 zdaniu
Skrypt liczący pliki.

## Krok po kroku
**1. Przeczytaj zadanie (≈ 5 min).** Wypisz argumenty.

**2. Szkielet skryptu (≈ 15 min)** — `#!/bin/bash`:
1. pętla for
2. warunek if

**3.** (≈ 10 min) Testy na *katalogu testowym*. Wynik: lista plików.

## Do oddania
- skrypt
"""


def _lab(data_dir, lid=LAB, due_days=3):
    d = data_dir / "lectures" / lid
    now = datetime.now().astimezone().isoformat(timespec="seconds")
    _w(d / "meta.json", {"id": lid, "subject_id": "so", "type": "L", "date": date.today().isoformat(), "time": "07:30", "title": "Lab 4",
                         "files": [], "claude": {"requested": False}, "created_at": now})
    _w(d / "output" / "plan.md", PLAN)
    _w(d / "output" / "plan.json", {"completed_at": now, "checklist": [{"text": "Skrypt na ePortal", "due": (date.today() + timedelta(days=due_days)).isoformat()}]})
    return d


def test_steps_parsed_from_plan(client, data_dir):
    _lab(data_dir)
    st = client.get(f"/api/lectures/{LAB}").json()["steps"]
    assert st["source"] == "plan.md" and st["total"] == 3 and st["current"] == 1
    t = [s["title"] for s in st["steps"]]
    assert t[0] == "Przeczytaj zadanie" and t[1] == "Szkielet skryptu" and t[2].startswith("Testy na katalogu testowym")
    assert st["steps"][0]["minutes"] == 5 and "pętla for" in st["steps"][1]["body"]  # «1. pętla for» — підпункт, а не новий крок


def test_step_done_and_undo(client, data_dir):
    _lab(data_dir)
    st = client.post(f"/api/lectures/{LAB}/steps/1/done", json={"done": True}).json()
    assert st["current"] == 2 and st["done"] == 1
    st = client.post(f"/api/lectures/{LAB}/steps/1/done", json={"done": False}).json()
    assert st["current"] == 1 and st["done"] == 0


def test_steps_json_with_results_wins(client, data_dir):
    d = _lab(data_dir)
    _w(d / "output" / "steps.json", {"steps": [
        {"n": 1, "title": "Zadanie", "todo": ["przeczytaj"], "result": "Argumenty: katalog, rozszerzenie"},
        {"n": 2, "title": "Skrypt", "todo": ["pętla"], "check": "bash skrypt.sh test"}]})
    st = client.get(f"/api/lectures/{LAB}").json()["steps"]
    assert st["source"] == "steps.json" and st["total"] == 2
    assert st["steps"][0]["done"] and st["current"] == 2  # result від Claude = крок пройдено
    C = client.post(f"/api/chat/lecture/{LAB}", json={}).json()
    md = (d / "CHAT.md").read_text(encoding="utf-8")
    assert C["exists"] and "## Кроки (сходинки)" in md and "Поточний крок: **2. Skrypt**" in md
    assert "✓ **1. Zadanie** — зроблено: Argumenty" in md
    (d / "output" / "steps.json").unlink()


def test_today_next_step(client, data_dir):
    _lab(data_dir, due_days=1)
    t = client.get("/api/today").json()
    nx = t["next"]
    assert nx and nx["kind"] == "lab" and nx["id"] == LAB and nx["step"]["n"] == 1 and nx["total"] == 3
    old = "2026-09-01_0730_so_old1"
    _lab(data_dir, old, due_days=-30)  # давно прострочена — не «наступний крок»
    assert client.get("/api/today").json()["next"]["id"] != old


def test_lecture_related_and_protocol():
    from pathlib import Path
    root = Path(__file__).resolve().parent.parent / "app"
    m = (root / "protocol" / "M_chat.md").read_text(encoding="utf-8")
    f = (root / "protocol" / "F_plan.md").read_text(encoding="utf-8")
    assert "output/steps.json" in m and "result" in m and "steps.json" in f
    en = json.loads((root / "static" / "i18n" / "en.json").read_text(encoding="utf-8"))
    assert en["Працювати з Claude"] == "Work with Claude" and en["Крок {0} з {1} — {2}"].startswith("Step")
