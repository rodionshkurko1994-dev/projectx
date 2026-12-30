#!/usr/bin/env python3
"""Перевірка data/*.json перед пушем. Код 1 — є помилки."""
import glob, json, re, sys

CATS = {"tech", "business", "ai", "politics", "war", "society"}
LEVELS = {"confirmed", "partial", "claim"}
ARTS = {"city", "chip", "robot", "chart", "capitol", "shield", "drone", "globe", "energy", "phone", "people", "court", "train"}
errors, seen = [], set()
for path in sorted(glob.glob("data/*.json")):
    for s in json.load(open(path, encoding="utf-8"))["stories"]:
        i = s.get("id", "?")
        def bad(m): errors.append(f"{path} {i}: {m}")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}-[a-z0-9-]{3,60}", i): bad("поганий id")
        if i in seen: bad("повтор id")
        seen.add(i)
        if s.get("cat") not in CATS: bad("рубрика")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00[+-]\d{2}:\d{2}", s.get("time", "")): bad("time")
        if not 20 <= len(s.get("title", "")) <= 100: bad("заголовок 20–100 символів")
        if not 60 <= len(s.get("lead", "")) <= 240: bad("лід 60–240 символів")
        n = sum(map(len, s.get("body", [])))
        if not 400 <= n <= 1600: bad(f"текст {n} символів, треба 400–1600")
        c = s.get("check", {})
        if c.get("level") not in LEVELS: bad("check.level")
        links = [c.get("primary", {})] + c.get("sources", [])
        if not all(l.get("name") and str(l.get("url", "")).startswith("https://") for l in links): bad("джерела: name + https url")
        if not c.get("confirmed") or not c.get("open"): bad("check.confirmed / check.open")
        if c.get("level") == "confirmed" and len(c.get("sources", [])) < 2: bad("confirmed потребує 2+ незалежних джерел крім першоджерела")
        img = s.get("image", {})
        if img.get("art") not in ARTS: bad("image.art обов'язковий (запасна ілюстрація)")
        if img.get("commons") and not img["commons"].startswith("File:"): bad("image.commons має починатися з File:")
print("\n".join(errors) or f"ок: {len(seen)} новин")
sys.exit(1 if errors else 0)
