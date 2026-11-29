// Full lessons: the geometry theorems, the question makers, and lessons that switch between Hebrew and English.
const C = require("../app/src/main/assets/courses.js");
const TH = require("../app/src/main/assets/theorems.js");
const CG = require("../app/src/main/assets/classgen.js");
let bad = 0; const fail = (...a) => { bad++; console.error("FAIL", ...a); };
const HEB = /[֐-׿]/;
// theorems: every shape teaches at least 5, each complete in both languages
let nThm = 0;
for (const [id, s] of Object.entries(TH.SHAPES)) {
  if (!s.list || s.list.length < 5) fail("too few theorems", id);
  for (const t of s.list || []) { nThm++;
    if (!t.he || !t.en || HEB.test(t.en) || !t.says || !t.says.en || HEB.test(t.says.en) || !t.fig || !t.q || !t.q.en || HEB.test(t.q.en)) fail("theorem fields", id, t.en);
    if (!t.steps || !t.steps.length || t.steps.some(x => x.length < 3 || HEB.test(x[2]) || HEB.test(TH.claimEn(x[0])))) fail("theorem steps", id, t.en);
    const a = typeof t.a === "object" ? t.a : null; if (a ? !(a.he && a.en && a.v !== undefined) : !(isFinite(t.a) || (typeof t.a === "string" && !HEB.test(t.a)))) fail("theorem answer", id, t.en);
  }
}
if (nThm < 60) fail("theorems total", nThm);
const thm = C.COURSES.find(c => c.id === "thm");
if (!thm || thm.lessons.length !== Object.keys(TH.SHAPES).length) fail("theorems course");
// the question makers give answerable questions in both languages
for (const id of ["system", "angles", "quads", "circle", "midpoint", "deriv", "ohm", "mole", "congruence"]) {
  if (!CG.has(id)) { fail("no maker", id); continue; }
  for (const L of ["he", "en"]) {
    const qs = CG.make(id, L, 12);
    if (!qs.length) fail("no questions", id, L);
    for (const q of qs) if (!q.q || q.a === undefined || !q.steps || !q.steps.length || (L === "en" && HEB.test(q.q))) fail("question", id, L, q.q);
  }
}
// language switch: English has no Hebrew left in what the lesson says, and switching back restores the Hebrew
const said = l => [l.title, ...(l.idea || []), ...(l.rules || []), ...(l.video || []).map(s => s.cap || ""), l.mistake && l.mistake.why].filter(Boolean).join(" ");
const he0 = C.all().map(said);
C.setLang("en");
C.all().forEach(l => { if (HEB.test(said(l))) fail("Hebrew left in English", l.id); });
C.COURSES.forEach(c => { if (HEB.test(c.blurb)) fail("course blurb", c.id); });
C.setLang("he");
C.all().forEach((l, i) => { if (said(l) !== he0[i]) fail("Hebrew not restored", l.id); });
console.log(bad ? `${bad} failures` : `classes ok: ${nThm} theorems, ${C.all().length} lessons, switching works`);
process.exit(bad ? 1 : 0);
