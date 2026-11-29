#!/usr/bin/env python3
"""Builds app/src/main/assets/lessons_en.js from tools/en/*.json (English for every Hebrew text in courses.js, by path)."""
import json, glob, os
here = os.path.dirname(os.path.abspath(__file__))
EN = {}
for f in sorted(glob.glob(os.path.join(here, "en", "*.json"))): EN.update(json.load(open(f, encoding="utf-8")))
out = os.path.join(here, "..", "app", "src", "main", "assets", "lessons_en.js")
with open(out, "w", encoding="utf-8") as w:
    w.write("// English for the lessons: every Hebrew text in courses.js, by its path (lesson.field.index…).\n")
    w.write("// Made by tools/build_lessons_en.py from tools/en/*.json. Courses.setLang('en') swaps these in.\n")
    w.write("(function (root) {\n  const EN = ")
    w.write(json.dumps(EN, ensure_ascii=False, indent=0))
    w.write(";\n  if (typeof module !== \"undefined\" && module.exports) module.exports = EN; else root.LESSONS_EN = EN;\n})(this);\n")
print(len(EN), "texts ->", os.path.relpath(out))
