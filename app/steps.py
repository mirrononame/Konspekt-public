"""3.0: «Сходинки» — лаба чи вправа як послідовні кроки, де кожен наступний знає, що зроблено в попередніх.

output/steps.json (пише Claude, розділ M/F протоколу):
  {"updated_at": "...", "steps": [{"n": 1, "title": "...", "minutes": 10, "todo": ["..."], "check": "...", "result": "..."}]}
  result — що зроблено на кроці (файли, рішення); його бачить наступний крок і наступний чат.
Якщо steps.json немає — кроки береться з розділу «Krok po kroku» в output/plan.md (рядки «**N. …**»).
meta.json → steps_done: [n, …] — які кроки студент позначив «готово» (пише застосунок).

today() — «Наступний крок» і «Що далі» для головної.
"""
from __future__ import annotations

import re
from datetime import date, datetime, timedelta

from . import course, lectures, project, storage

STEP_RX = re.compile(r"^\s*(?:#{2,4}\s*)?(?:\*\*)?\s*(?:Krok\s+)?(\d{1,2})[.)]\s*(.+)$", re.I)
MIN_RX = re.compile(r"\(?\s*[≈~]\s*(\d{1,3})\s*min\s*\)?", re.I)


def _clean(s: str) -> str:
    s = re.sub(r"\*\*|__|(?<!\w)[*_`]|[*_`](?!\w)", "", s)  # розмітка Markdown у назві кроку не потрібна
    s = MIN_RX.sub("", s)
    s = re.sub(r"\s+([.,:;])", r"\1", s)
    return s.strip(" :—-.").strip()


def _first_sentence(s: str) -> str:
    s = _clean(s)
    m = re.search(r"[.:;!?](\s|$)", s)
    s = s[:m.start()] if m and m.start() > 8 else s
    return s if len(s) <= 90 else s[:87].rsplit(" ", 1)[0] + "…"


def parse_plan(md: str) -> list[dict]:
    """Кроки з розділу «… krok po kroku» інструкції (plan.md)."""
    m = re.search(r"^##\s+[^\n]*krok\s+po\s+kroku[^\n]*$", md, re.I | re.M)
    if not m:
        return []
    nxt = re.search(r"^##\s", md[m.end():], re.M)
    block = md[m.end(): m.end() + nxt.start()] if nxt else md[m.end():]
    steps, cur, in_code = [], None, False
    # якщо кроки позначені жирним («**1. …**»), то звичайні «1. …» усередині — це підпункти кроку, а не нові кроки
    marked = any(re.match(r"^\s*(\*\*|#{2,4}\s)\s*(Krok\s+)?\d{1,2}[.)]", ln, re.I) for ln in block.splitlines())
    for line in block.splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
        hit = None if in_code else STEP_RX.match(line)
        if hit and marked and not line.lstrip().startswith(("**", "#")):
            hit = None
        if hit and (marked or not steps or int(hit.group(1)) == len(steps) + 1):
            head = hit.group(2)
            mins = MIN_RX.search(head)
            if head.lstrip().startswith("**"):  # «**1.** (≈ 10 min) Текст…» — у жирному лише номер
                rest = head.lstrip()[2:]
                title = _first_sentence(rest)
            else:
                bold_end = head.find("**")
                title, rest = (head[:bold_end], head[bold_end + 2:]) if bold_end >= 0 else (_first_sentence(head), head)
                title = _clean(title)
            rest = MIN_RX.sub("", rest).strip(" :—.")
            cur = {"n": int(hit.group(1)), "title": title[:160] or f"Krok {hit.group(1)}",
                   "minutes": int(mins.group(1)) if mins else None, "body": [rest] if rest else []}
            steps.append(cur)
        elif cur is not None:
            cur["body"].append(line)
    for s in steps:
        s["body"] = "\n".join(s["body"]).strip()
    return steps


def info(lid: str, meta: dict | None = None) -> dict:
    meta = meta or lectures.read_meta(lid)
    out = lectures.lecture_dir(lid) / "output"
    raw = storage.read_json(out / "steps.json", {}) if (out / "steps.json").exists() else {}
    items, source = [], "none"
    if isinstance(raw, dict) and isinstance(raw.get("steps"), list) and raw["steps"]:
        source = "steps.json"
        for i, s in enumerate(raw["steps"], 1):
            if not isinstance(s, dict):
                continue
            todo = s.get("todo") if isinstance(s.get("todo"), list) else []
            items.append({"n": int(s.get("n") or i), "title": str(s.get("title") or f"Krok {i}")[:160],
                          "minutes": s.get("minutes"), "body": "\n".join(f"- {t}" for t in todo) or str(s.get("body") or ""),
                          "check": str(s.get("check") or ""), "result": str(s.get("result") or "")})
    elif (out / "plan.md").exists():
        source = "plan.md"
        items = [{**s, "check": "", "result": ""} for s in parse_plan((out / "plan.md").read_text(encoding="utf-8", errors="replace"))]
    done = set(meta.get("steps_done") or [])
    for s in items:
        tick = s["title"].lstrip().startswith("✓")  # Claude позначає зроблене в інструкції «✓» (розділ F)
        s["title"] = s["title"].lstrip("✓ ").strip() or s["title"]
        s["done"] = s["n"] in done or tick or bool(s.get("result"))  # Claude записав, що зроблено, — крок пройдено
    cur = next((s["n"] for s in items if not s["done"]), None)
    return {"source": source, "steps": items, "current": cur, "done": sum(s["done"] for s in items), "total": len(items)}


def set_done(lid: str, n: int, done: bool = True) -> dict:
    def fn(m):
        s = set(m.get("steps_done") or [])
        (s.add if done else s.discard)(int(n))
        m["steps_done"] = sorted(s)
    lectures.mutate(lid, fn)
    return info(lid)


def related(m: dict, items: list[dict]) -> list[dict]:
    """«Знадобиться»: для лаби — останні лекції предмета й попередня лаба; для лекції — лаби з карти курсу."""
    sid, out = m.get("subject_id"), []
    if not sid:
        return out
    if m.get("type") in course.PLAN_TYPES:
        ws = [x for x in items if x.get("subject_id") == sid and x.get("type") == "W" and (x.get("date") or "") <= (m.get("date") or "9")
              and x["output"].get("pdf")]
        ws.sort(key=lambda x: x.get("date") or "")
        for x in ws[-2:][::-1]:
            out.append({"id": x["id"], "kind": "W", "date": x.get("date"), "title": x.get("display_title") or ""})
        prev = [x for x in items if x.get("subject_id") == sid and x.get("type") == m.get("type") and x["id"] != m["id"]
                and (x.get("date") or "") < (m.get("date") or "9")]
        prev.sort(key=lambda x: x.get("date") or "")
        if prev:
            out.append({"id": prev[-1]["id"], "kind": prev[-1].get("type"), "date": prev[-1].get("date"),
                        "title": prev[-1].get("display_title") or ""})
    else:
        cmap = course.course_map(sid).get("items") or []
        for it in cmap:
            if it.get("lecture_id") != m["id"]:
                continue
            for lab in it.get("labs") or []:
                out.append({"id": lab.get("lecture_id") or "", "kind": lab.get("type") or "L", "date": "", "title": lab.get("title") or ""})
    return out[:4]


def _due(m: dict) -> str | None:
    dues = [str(c.get("due")) for c in course.checklist(m) if isinstance(c, dict) and c.get("due") and not c.get("done")]
    res = (m.get("output") or {}).get("result") or {}
    dues += [str(t.get("due")) for t in res.get("todos") or [] if isinstance(t, dict) and t.get("due")]
    return min(dues) if dues else None


def today() -> dict:
    """Головна: один «Наступний крок» і спільний список «Що далі» (кроки лаб, етапи проєктів, дедлайни, нові конспекти)."""
    items = lectures.list_all()
    now = date.today()
    cands = []
    for m in items:
        if m.get("type") not in course.PLAN_TYPES or m.get("submitted_at") or project.is_project_meeting(m):
            continue
        st = info(m["id"], m)
        has_task = any(f.get("kind") == "task" for f in m.get("files", []))
        if (st["total"] and st["current"] is None) or (not st["total"] and not has_task):
            continue
        due = _due(m)
        if (not due and (m.get("date") or "") < (now - timedelta(days=28)).isoformat()) or \
                (due and due[:10] < (now - timedelta(days=2)).isoformat()):
            continue  # давня лаба без терміну чи давно прострочена (найчастіше здана, але не позначена) — не на головну
        cur = next((s for s in st["steps"] if s["n"] == st["current"]), None)
        cands.append({"kind": "lab", "id": m["id"], "subject_id": m.get("subject_id"), "subject": (m.get("subject") or {}).get("short", ""),
                      "title": m.get("display_title") or "", "due": _due(m), "done": st["done"], "total": st["total"],
                      "step": {"n": cur["n"], "title": cur["title"]} if cur else None, "href": f"#/lecture/{m['id']}"})
    for sid in project.all_projects():
        P = project.info(sid)
        stg = [s for s in P.get("stages") or [] if s.get("status") != "done"]
        if not stg:
            continue
        cur = next((s for s in stg if s["id"] == P.get("current_stage")), stg[0])
        cands.append({"kind": "project", "id": sid, "subject_id": sid, "subject": sid.upper(), "title": P.get("title") or "Projekt",
                      "due": cur.get("due"), "done": len(P["stages"]) - len(stg), "total": len(P["stages"]),
                      "step": {"n": None, "title": cur.get("title") or cur["id"]}, "href": f"#/subject/{sid}?tab=project"})
    stale = (now - timedelta(days=2)).isoformat()
    for c in cands:
        c["overdue"] = bool(c["due"] and c["due"][:10] < stale)  # етап, який, найімовірніше, здали, але не позначили
    cands.sort(key=lambda c: (c["overdue"], c["due"] or "9999", c["kind"] != "lab"))
    nxt = cands[0] if cands and not cands[0]["overdue"] else None
    upcoming = [{"when": c["due"], "title": f"{c['subject']} · {c['title']}".strip(" ·"),
                 "sub": ("прострочено · " if c["overdue"] else "") + (f"крок {c['step']['n']}/{c['total']}" if c["step"] and c["step"]["n"] else (c["step"] or {}).get("title", "")),
                 "href": c["href"], "kind": c["kind"]} for c in cands if c is not nxt][:6]
    try:
        from . import eportal
        horizon = (now + timedelta(days=14)).isoformat()
        for d in eportal.list_deadlines():
            if d.get("done") or not d.get("due") or d["due"][:10] > horizon or d["due"][:10] < now.isoformat():
                continue
            if any(u["title"].endswith(d.get("title", "")) for u in upcoming):
                continue
            upcoming.append({"when": d["due"], "title": d.get("title", ""), "sub": d.get("what", "") or "дедлайн",
                             "href": d.get("url") or "#/", "kind": "deadline"})
    except Exception:
        pass
    fresh = (datetime.now() - timedelta(days=3)).timestamp()
    for m in items:
        res = (m.get("output") or {}).get("result") or {}
        if m.get("type") == "W" and m["output"].get("pdf") and lectures._ts(res.get("completed_at")) >= fresh:
            upcoming.append({"when": None, "title": f"{(m.get('subject') or {}).get('short', '')} · {m.get('display_title') or ''}".strip(" ·"),
                             "sub": "новий конспект", "href": f"#/lecture/{m['id']}", "kind": "notes"})
    upcoming.sort(key=lambda u: (u["when"] is None, u["when"] or ""))
    return {"next": nxt, "upcoming": upcoming[:8]}
