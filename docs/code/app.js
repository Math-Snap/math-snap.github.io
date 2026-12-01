/* Code Snap app: the editor, the step-by-step debugger, the trace table, memory drawings, lessons and challenges. */
(function(){
"use strict";
const E = window.CodeEngine, X = window.CodeExplain, C = window.CS_COURSE;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d){ try { const v = localStorage.getItem("cs." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v){ try { localStorage.setItem("cs." + k, JSON.stringify(v)); } catch (e) {} } };

// ---------- state ----------
const S = {
  ui: store.get("ui", (navigator.language || "he").startsWith("he") ? "he" : "he"),
  lang: store.get("lang", "java"),
  tab: "ide",
  code: store.get("code", null),
  input: store.get("input", ""),
  prog: store.get("prog", { lessons: {}, chal: {}, xp: 0, days: [] }),
  res: null, idx: 0, ptab: "out", playing: null, mission: null, ttFrame: "",
};
if (!S.code) S.code = { java: C.examples[0].java, cs: C.toCS(C.examples[0].java) };
const he = () => S.ui === "he";
const t = (h, e) => he() ? h : e;
const pick = o => o ? (he() ? o.he : o.en) || o.he || "" : "";
const save = () => { store.set("code", S.code); store.set("input", S.input); };
function setUi(u){ S.ui = u; store.set("ui", u); document.documentElement.lang = u; document.documentElement.dir = u === "he" ? "rtl" : "ltr"; render(); }
document.documentElement.dir = S.ui === "he" ? "rtl" : "ltr"; document.documentElement.lang = S.ui;

// ---------- xp and streak ----------
const LEVELS = [0, 60, 150, 300, 500, 800, 1200, 1700, 2400, 3200, 4200, 5500];
const levelOf = xp => { let l = 0; while (l + 1 < LEVELS.length && xp >= LEVELS[l + 1]) l++; return l + 1; };
const today = () => new Date().toISOString().slice(0, 10);
function award(kind, id, xp, msg){
  const P = S.prog; const bag = kind === "lesson" ? P.lessons : P.chal;
  if (bag[id]) return false;
  bag[id] = Date.now(); P.xp += xp; const d = today(); if (!P.days.includes(d)) P.days.push(d);
  store.set("prog", P); toast("+" + xp + " XP · " + msg, "xp"); return true;
}
function streak(){ const D = new Set(S.prog.days); let n = 0; const d = new Date(); if (!D.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1); while (D.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); } return n; }
let toastT = null;
function toast(msg, cls){ document.querySelectorAll(".toast").forEach(x => x.remove()); const b = el("div", "toast " + (cls || ""), msg); document.body.append(b); clearTimeout(toastT); toastT = setTimeout(() => b.remove(), 2600); }

// ---------- icons ----------
const ICON = {
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.5 12 4l10 4.5-10 4.5z"/><path d="M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5M22 8.5V14"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  steps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M4 12h7M4 18h4"/><path d="m15 14 3 3 3-3M18 8v9"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>',
  first: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM19 5v14L9 12z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5v14L6 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l10-7z"/></svg>',
  last: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM5 5v14l10-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};
const ic = (name, extra) => { const s = document.createElement("span"); s.innerHTML = ICON[name]; const svg = s.firstChild; if (extra) svg.setAttribute("class", extra); return svg; };

// ---------- rail ----------
function renderRail(){
  const r = $("#rail"); r.querySelectorAll(".nav,.sp,.uiL").forEach(x => x.remove());
  const items = [["ide", "code", t("קוד", "Code")], ["learn", "learn", t("לימוד", "Learn")], ["practice", "target", t("אתגרים", "Practice")], ["me", "me", t("אני", "Me")]];
  for (const [id, icn, label] of items) {
    const b = el("button", "nav" + (S.tab === id ? " on" : "")); b.type = "button"; b.append(ic(icn), el("span", null, label));
    b.onclick = () => { S.tab = id; if (id !== "ide") stopPlay(); render(); scrollTo(0, 0); }; r.append(b);
  }
  r.append(el("div", "sp"));
  const u = el("button", "nav uiL"); u.type = "button"; u.append(el("span", null, he() ? "EN" : "עב")); u.title = t("English", "עברית"); u.onclick = () => setUi(he() ? "en" : "he"); r.append(u);
}

// ---------- syntax colors ----------
const KWS = new Set("abstract break case catch class const continue default do else extends final finally for foreach if implements import in instanceof interface is namespace new null override private protected public readonly return sealed static super base switch this throw true try using virtual while false var out".split(" "));
const TYS = new Set("int long short byte double float boolean bool char String string void Integer Double Character Boolean Node BinNode Stack Queue Scanner Random Math System Console Arrays Convert StringBuilder object Object".split(" "));
function hlLine(line){
  let out = "", i = 0;
  const re = /(\/\/.*$)|("(?:\\.|[^"\\])*"?)|('(?:\\.|[^'\\])*'?)|(\b\d+(?:\.\d+)?[fFdDlLmM]?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g; let m;
  while ((m = re.exec(line))) {
    if (m[1]) out += '<span class="t-com">' + esc(m[1]) + "</span>";
    else if (m[2] || m[3]) out += '<span class="t-str">' + esc(m[2] || m[3]) + "</span>";
    else if (m[4]) out += '<span class="t-num">' + m[4] + "</span>";
    else if (m[5]) { const w = m[5]; const after = line.slice(re.lastIndex).match(/^\s*\(/); out += KWS.has(w) ? '<span class="t-kw">' + w + "</span>" : TYS.has(w) ? '<span class="t-ty">' + w + "</span>" : after ? '<span class="t-fn">' + w + "</span>" : w; }
    else if (m[6]) out += m[6];
    else out += '<span class="t-op">' + esc(m[7]) + "</span>";
  }
  return out;
}
function highlight(code){
  // block comments across lines
  const lines = code.split("\n"); let inC = false;
  return lines.map(l => {
    if (inC) { const k = l.indexOf("*/"); if (k < 0) return '<span class="t-com">' + esc(l) + "</span>"; inC = false; return '<span class="t-com">' + esc(l.slice(0, k + 2)) + "</span>" + hlLine(l.slice(k + 2)); }
    const s = l.indexOf("/*"); if (s >= 0 && l.indexOf("//") !== 0 && !/"[^"]*\/\*/.test(l)) { const e = l.indexOf("*/", s + 2); if (e < 0) { inC = true; return hlLine(l.slice(0, s)) + '<span class="t-com">' + esc(l.slice(s)) + "</span>"; } return hlLine(l.slice(0, s)) + '<span class="t-com">' + esc(l.slice(s, e + 2)) + "</span>" + hlLine(l.slice(e + 2)); }
    return hlLine(l);
  });
}

// ---------- the editor ----------
function makeEditor(value, onChange){
  const root = el("div", "ed"); const gut = el("div", "gut"); const w = el("div", "edw");
  const pre = el("pre"); pre.setAttribute("aria-hidden", "true"); const ta = el("textarea");
  ta.spellcheck = false; ta.setAttribute("autocapitalize", "off"); ta.setAttribute("autocomplete", "off"); ta.setAttribute("autocorrect", "off"); ta.setAttribute("aria-label", t("עורך הקוד", "Code editor")); ta.wrap = "off";
  ta.value = value; w.append(pre, ta); root.append(gut, w);
  let marks = {};
  function paint(){
    const lines = highlight(ta.value);
    pre.innerHTML = lines.map((h, i) => '<span class="l' + (marks[i + 1] ? " " + marks[i + 1] : "") + '">' + (h || " ") + "</span>").join("");
    gut.innerHTML = lines.map((_, i) => '<div class="' + (marks[i + 1] || "") + '">' + (i + 1) + "</div>").join("");
    sync();
  }
  function sync(){ pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; }
  ta.addEventListener("scroll", sync);
  ta.addEventListener("input", () => { paint(); onChange(ta.value); });
  function insert(txt, back){ const s = ta.selectionStart, e = ta.selectionEnd; ta.setRangeText(txt, s, e, "end"); if (back) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - back; ta.dispatchEvent(new Event("input")); ta.focus(); }
  ta.addEventListener("keydown", ev => {
    if (ev.key === "Tab") { ev.preventDefault(); if (ev.shiftKey) { const s = ta.selectionStart, ls = ta.value.lastIndexOf("\n", s - 1) + 1; const m = ta.value.slice(ls).match(/^ {1,4}/); if (m) { ta.setRangeText("", ls, ls + m[0].length, "end"); ta.dispatchEvent(new Event("input")); } } else insert("    "); return; }
    if (ev.key === "Enter") {
      ev.preventDefault(); const s = ta.selectionStart; const ls = ta.value.lastIndexOf("\n", s - 1) + 1; const ind = ta.value.slice(ls, s).match(/^\s*/)[0];
      const before = ta.value.slice(ls, s).trimEnd(); const after = ta.value.slice(ta.selectionEnd, ta.selectionEnd + 1);
      if (/[{(\[]$/.test(before) && /[})\]]/.test(after)) { insert("\n" + ind + "    \n" + ind, ind.length + 1); return; }
      insert("\n" + ind + (/[{]$/.test(before) ? "    " : "")); return;
    }
    if (ev.key === "}" ) { const s = ta.selectionStart, ls = ta.value.lastIndexOf("\n", s - 1) + 1; const pre2 = ta.value.slice(ls, s); if (/^\s{4,}$/.test(pre2)) { ev.preventDefault(); ta.setRangeText(pre2.slice(4) + "}", ls, s, "end"); ta.dispatchEvent(new Event("input")); } return; }
    const pairs = { "(": ")", "[": "]", '"': '"' };
    if (pairs[ev.key] && !ev.ctrlKey && !ev.metaKey) { const nx = ta.value[ta.selectionEnd] || ""; if (!nx || /[\s)\];,]/.test(nx)) { ev.preventDefault(); insert(ev.key + pairs[ev.key], 1); } return; }
    if ((ev.key === ")" || ev.key === "]" || ev.key === '"') && ta.value[ta.selectionStart] === ev.key && ta.selectionStart === ta.selectionEnd) { ev.preventDefault(); ta.selectionStart = ta.selectionEnd = ta.selectionStart + 1; return; }
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") { ev.preventDefault(); root.dispatchEvent(new CustomEvent("run")); }
  });
  paint();
  return {
    root, ta, insert,
    get: () => ta.value,
    set(v){ ta.value = v; marks = {}; paint(); },
    mark(m){ marks = m || {}; paint(); },
    reveal(line){ const top = (line - 1) * parseFloat(getComputedStyle(ta).lineHeight); if (top < ta.scrollTop + 10 || top > ta.scrollTop + ta.clientHeight - 60) ta.scrollTop = Math.max(0, top - ta.clientHeight / 3); sync(); },
  };
}
const SYMS = ["⇥", "{", "}", "(", ")", ";", "[", "]", "=", "\"", "<", ">", "+", "-", "*", "/", "%", "!", "&", "|", ".", ",", "'"];
function symbolBar(ed){
  const b = el("div", "keys");
  for (const s of SYMS) { const k = el("button", null, s); k.type = "button"; k.onmousedown = e => e.preventDefault(); k.onclick = () => ed.insert(s === "⇥" ? "    " : s); b.append(k); }
  return b;
}

// ---------- running ----------
function runCode(){
  stopPlay();
  const code = S.code[S.lang];
  const r = E.run(code, { lang: S.lang, input: S.input, maxSteps: 2500000 });
  S.res = r; S.idx = 0;
  return r;
}

// ---------- IDE ----------
let ED = null;
function renderIDE(main){
  const top = el("div", "top");
  const h = el("h1"); h.innerHTML = '<span class="c">code_snap</span>'; top.append(h);
  top.append(el("div", "grow"));
  const seg = el("div", "seg"); seg.dir = "ltr"; for (const [k, lb] of [["java", "Java"], ["cs", "C#"]]) { const b = el("button", S.lang === k ? "on" : "", lb); b.type = "button"; b.onclick = () => switchLang(k); seg.append(b); }
  top.append(seg);
  main.append(top);
  if (S.mission) main.append(missionCard());
  const ide = el("div", "ide");
  // editor
  const card = el("div", "card edcard");
  const bar = el("div", "bar");
  const file = el("div", "file"); file.append(el("span", "dot"), el("span", null, S.lang === "cs" ? "Program.cs" : "Main.java")); bar.append(file, el("div", "grow"));
  const run = el("button", "btn go"); run.type = "button"; run.append(ic("play"), el("span", null, t("הרצה", "Run"))); run.onclick = () => { runCode(); S.ptab = S.res.error ? "out" : "out"; paintRun(); };
  const dbg = el("button", "btn vio"); dbg.type = "button"; dbg.append(ic("steps"), el("span", null, t("צעד אחר צעד", "Step by step"))); dbg.onclick = () => { runCode(); S.ptab = "dbg"; paintRun(); };
  const more = el("button", "btn ghost sm"); more.type = "button"; more.append(ic("book"), el("span", null, t("דוגמאות", "Examples"))); more.onclick = e => examplesMenu(more);
  const cam = el("button", "btn ghost sm"); cam.type = "button"; cam.append(ic("cam"), el("span", null, t("צילום", "Photo"))); cam.onclick = () => $("#photo").click();
  bar.append(more, cam, dbg, run);
  ED = makeEditor(S.code[S.lang], v => { S.code[S.lang] = v; save(); if (S.res) { S.res = null; paintRun(); } });
  ED.root.addEventListener("run", () => run.click());
  const inb = el("div", "inbox"); const il = el("label", null, t("קלט", "Input")); const it = el("textarea"); it.value = S.input; it.placeholder = t("מה שהתוכנית תקרא (שורה לכל ערך)", "What the program will read (a line per value)"); it.spellcheck = false;
  it.oninput = () => { S.input = it.value; save(); }; inb.append(il, it);
  card.append(bar, ED.root, symbolBar(ED), inb);
  // results
  const panel = el("div", "card"); panel.id = "rp";
  ide.append(card, panel); main.append(ide);
  paintRun();
}
function switchLang(k){
  if (k === S.lang) return;
  // bring the code over when the other language is still the starting example
  const other = S.code[k];
  if (!other || other === C.toCS(C.examples[0].java) || other === C.examples[0].java) S.code[k] = k === "cs" ? C.toCS(S.code.java) : S.code[k];
  S.lang = k; store.set("lang", k); S.res = null; save(); render();
}
function examplesMenu(anchor){
  closeMenus();
  const m = el("div", "menu"); m.id = "exm";
  let unit = null;
  for (const ex of C.examples) {
    if (ex.unit !== unit) { unit = ex.unit; m.append(el("div", "mh", pick(C.unitName(unit)))); }
    const b = el("button", null, pick(ex.title)); b.type = "button";
    b.onclick = () => { closeMenus(); loadCode(ex.java, ex.cs, ex.input || ""); toast(t("נטען: ", "Loaded: ") + pick(ex.title)); };
    m.append(b);
  }
  document.body.append(m);
  const r = anchor.getBoundingClientRect(); m.style.top = (scrollY + r.bottom + 6) + "px";
  const left = Math.min(Math.max(8, r.left + r.width / 2 - 130), innerWidth - 270); m.style.left = left + "px";
  setTimeout(() => addEventListener("click", closeMenus, { once: true }), 0);
}
function closeMenus(){ document.querySelectorAll(".menu").forEach(x => x.remove()); }
function loadCode(java, cs, input){
  S.code.java = java; S.code.cs = cs || C.toCS(java); S.input = input || ""; S.res = null; save();
  if (S.tab !== "ide") { S.tab = "ide"; }
  render(); scrollTo(0, 0);
}

// ---- the results panel ----
function paintRun(){
  const p = $("#rp"); if (!p) return; p.innerHTML = "";
  const r = S.res;
  if (!r) { ED && ED.mark({}); const b = el("div", "pbody"); const e = el("div", "empty"); e.append(el("span", "big", "⌘"), el("div", null, t("לוחצים \"הרצה\" כדי לראות מה התוכנית מדפיסה, או \"צעד אחר צעד\" כדי לראות כל שורה, טבלת מעקב וציור של הזיכרון.", "Press \"Run\" to see what the program prints, or \"Step by step\" to see every line, a trace table and a drawing of memory."))); b.append(e); p.append(b); return; }
  const tabs = el("div", "tabs");
  const tt = r.steps.length ? E.traceTable(r, { frame: S.ttFrame || null }) : { rows: [] };
  const defs = [["out", t("פלט", "Output")], ["dbg", t("צעד אחר צעד", "Step by step"), r.steps.length], ["tt", t("טבלת מעקב", "Trace table"), tt.rows.length], ["mem", t("זיכרון", "Memory")], ["calls", t("קריאות", "Calls"), r.calls.length]];
  for (const [k, lb, n] of defs) { const b = el("button", S.ptab === k ? "on" : ""); b.type = "button"; b.append(el("span", null, lb)); if (n !== undefined) b.append(el("span", "n", String(n))); b.onclick = () => { stopPlay(); S.ptab = k; paintRun(); }; tabs.append(b); }
  const body = el("div", "pbody");
  p.append(tabs, body);
  if (S.mission && S.ptab === "out") body.append(missionResults());
  if (S.ptab === "out") paintOut(body, r);
  else if (S.ptab === "dbg") paintDbg(body, r);
  else if (S.ptab === "tt") paintTT(body, r, tt);
  else if (S.ptab === "mem") paintMemTab(body, r);
  else paintCalls(body, r);
  markEditor();
}
function errCard(err){
  const c = el("div", "errc"); c.append(el("div", "ic", err.kind === "syntax" ? "🧩" : "💥"));
  const d = el("div"); d.append(el("b", null, err.kind === "syntax" ? t("שגיאה בכתיבת הקוד", "A mistake in how the code is written") : t("שגיאה בזמן ריצה", "An error while running")));
  d.append(el("p", null, he() ? err.he : err.en)); const ln = el("span", "ln", t("שורה ", "line ") + err.line); d.append(ln); c.append(d); return c;
}
function paintOut(body, r){
  if (r.error) body.append(errCard(r.error));
  else body.append(okLine(t("התוכנית רצה עד הסוף", "The program ran to the end") + " · " + r.stepCount.toLocaleString() + t(" צעדים", " steps")));
  const con = el("div", "console"); con.textContent = r.out || ""; if (!r.out) { const s = el("span", "ps", t("(התוכנית לא הדפיסה כלום)", "(the program printed nothing)")); con.append(s); }
  if (r.error) body.append(el("div", null, "")); body.append(con);
  if (r.steps.length) { const go = el("button", "btn vio sm"); go.type = "button"; go.style.marginTop = "12px"; go.append(ic("steps"), el("span", null, t("לראות צעד אחר צעד", "See it step by step"))); go.onclick = () => { S.ptab = "dbg"; S.idx = r.error ? r.steps.length - 1 : 0; paintRun(); }; body.append(go); }
}
function okLine(txt){ const d = el("div", "okc"); d.append(ic("check"), el("span", null, txt)); return d; }

// ---- debugger ----
function stepAt(){ const r = S.res; return r && r.steps[Math.min(S.idx, r.steps.length - 1)]; }
function markEditor(){
  if (!ED) return; const r = S.res; if (!r) { ED.mark({}); return; }
  const m = {};
  if ((S.ptab === "dbg" || S.ptab === "mem" || S.ptab === "tt" || S.ptab === "calls") && r.steps.length) { const s = stepAt(); if (s) { m[s.line] = s.err ? "bad" : "cur"; ED.mark(m); ED.reveal(s.line); return; } }
  if (r.error) m[r.error.line] = "bad";
  ED.mark(m); if (r.error) ED.reveal(r.error.line);
}
function paintDbg(body, r){
  if (!r.steps.length) { if (r.error) body.append(errCard(r.error)); else body.append(el("div", "empty", t("אין צעדים להראות.", "No steps to show."))); return; }
  const n = r.steps.length; S.idx = Math.min(S.idx, n - 1);
  const s = stepAt(), prev = r.steps[S.idx - 1];
  const wrap = el("div", "dbg");
  // controls
  const ctl = el("div", "ctl");
  const B = (icn, title, fn) => { const b = el("button", "btn sm"); b.type = "button"; b.title = title; b.setAttribute("aria-label", title); b.append(ic(icn)); b.onclick = fn; return b; };
  const range = el("input"); range.type = "range"; range.min = 0; range.max = n - 1; range.value = S.idx; range.oninput = () => { stopPlay(); S.idx = +range.value; paintRun(); };
  const cnt = el("span", "cnt", (S.idx + 1) + " / " + n + (r.truncated ? "+" : ""));
  const playB = B(S.playing ? "pause" : "play", t("נגן", "Play"), () => { if (S.playing) stopPlay(); else startPlay(); paintRun(); });
  ctl.append(B("first", t("להתחלה", "To the start"), () => go(0)), B("prev", t("צעד אחורה", "Step back"), () => go(S.idx - 1)), playB, B("next", t("צעד קדימה", "Step forward"), () => go(S.idx + 1)), B("last", t("לסוף", "To the end"), () => go(n - 1)), range, cnt);
  wrap.append(ctl);
  // what this line does
  const ex = el("div", "expl"); ex.append(el("span", "ln", "L" + s.line));
  const exd = el("div"); exd.append(el("p", null, s.err ? (he() ? r.error.he : r.error.en) : X.explain(s, S.ui)));
  if (s.ev && s.ev.cond !== undefined && typeof s.ev.val === "boolean") { const c = el("span", "cond " + (s.ev.val ? "t" : "f"), s.ev.cond + " → " + s.ev.val); exd.append(c); }
  ex.append(exd); if (s.err) ex.style.borderColor = "rgba(255,107,139,.5)"; wrap.append(ex);
  // calls stack
  if (s.frames.length > 1) { wrap.append(el("div", "sub", t("מחסנית הקריאות", "Call stack"))); const fr = el("div", "frames"); s.frames.forEach(f => fr.append(el("span", null, f.name + "()"))); wrap.append(fr); }
  // variables
  const top = s.frames[s.frames.length - 1];
  const pf = prev && prev.frames.length === s.frames.length ? prev.frames[prev.frames.length - 1] : null;
  const pmap = pf ? Object.fromEntries(pf.vars.map(v => [v[0], v[1]])) : {};
  const vh = el("div", "sub", t("משתנים", "Variables")); if (top) { vh.append(" · "); const fn = el("bdi", "mono", top.name + "()"); vh.append(fn); } wrap.append(vh);
  const vs = el("div", "vars");
  if (!top || !top.vars.length) vs.append(el("div", "empty", t("עוד אין משתנים", "No variables yet")));
  else for (const [k, v, ty] of top.vars) { const c = el("div", "var" + (pf && pmap[k] !== v ? " ch" : "")); const nm = el("div", "nm"); nm.append(el("span", null, k), el("span", null, ty)); c.append(nm, el("div", "vl", v)); c.title = k + " = " + v; vs.append(c); }
  wrap.append(vs);
  // memory drawing when there are arrays or objects
  const memv = memView(s); if (memv) { wrap.append(el("div", "sub", t("זיכרון", "Memory"))); wrap.append(memv); }
  // output so far
  wrap.append(el("div", "sub", t("פלט עד עכשיו", "Output so far")));
  const con = el("div", "console"); con.style.minHeight = "50px"; con.textContent = r.out.slice(0, s.out);
  if (prev && s.out > prev.out) { con.textContent = r.out.slice(0, prev.out); const nw = el("span", "now", r.out.slice(prev.out, s.out)); con.append(nw); }
  if (!s.out) con.append(el("span", "ps", "…"));
  wrap.append(con);
  if (s.err) wrap.append(errCard(r.error));
  body.append(wrap);
  function go(i){ stopPlay(); S.idx = Math.max(0, Math.min(n - 1, i)); paintRun(); }
}
function startPlay(){ stopPlay(); const r = S.res; if (!r) return; if (S.idx >= r.steps.length - 1) S.idx = 0; S.playing = setInterval(() => { if (!S.res || S.idx >= S.res.steps.length - 1) { stopPlay(); paintRun(); return; } S.idx++; paintRun(); }, 650); }
function stopPlay(){ if (S.playing) { clearInterval(S.playing); S.playing = null; } }
addEventListener("keydown", e => {
  if (S.tab !== "ide" || !S.res || !S.res.steps.length || document.activeElement && /TEXTAREA|INPUT/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const fwd = (e.key === "ArrowRight") !== (he() && false); stopPlay(); S.idx = Math.max(0, Math.min(S.res.steps.length - 1, S.idx + (fwd ? 1 : -1))); if (S.ptab === "out") S.ptab = "dbg"; paintRun(); e.preventDefault(); }
});

// ---- memory drawings ----
function memView(s){
  const top = s.frames[s.frames.length - 1]; if (!top) return null;
  const H = s.heap || {};
  const refs = top.vars.filter(v => v[3] && v[3].ref);
  if (!refs.length) return null;
  const wrap = el("div", "mem"); const drawn = new Set();
  for (const [name, , , r] of refs) {
    const row = el("div", "mrow"); row.append(el("div", "mname", name));
    row.append(drawRef(r.ref, H, drawn, 0));
    wrap.append(row);
  }
  return wrap;
}
function valOf(x, H){ if (!x) return "null"; if (x.ref !== undefined) { const o = H[x.ref]; if (!o) return "…"; if (o.kind === "node") return "Node"; if (o.kind === "bin") return "BinNode"; if (o.kind === "arr") return "[" + o.len + "]"; return o.cls || o.kind; } return x.v === null ? "null" : x.v; }
function drawRef(id, H, drawn, depth){
  const o = H[id];
  if (!o) return el("span", "null", "…");
  if (o.kind === "arr") {
    const a = el("div", "arr"); const cells = el("div", "cells"), idx = el("div", "idx");
    const nested = o.items.some(x => x && x.ref !== undefined && H[x.ref] && H[x.ref].kind === "arr");
    if (nested && depth < 2) { const g = el("div"); g.style.display = "flex"; g.style.flexDirection = "column"; g.style.gap = "6px"; o.items.forEach((x, i) => { const r = el("div", "mrow"); r.append(el("div", "mname", "[" + i + "]")); r.append(x && x.ref !== undefined ? drawRef(x.ref, H, drawn, depth + 1) : el("span", "null", "null")); g.append(r); }); return g; }
    o.items.forEach((x, i) => { cells.append(el("div", "cell", valOf(x, H))); idx.append(el("span", null, String(i))); });
    if (o.len > o.items.length) { cells.append(el("div", "cell", "…")); idx.append(el("span", null, "")); }
    if (!o.len) cells.append(el("div", "cell", "∅"));
    a.append(cells, idx); return a;
  }
  if (o.kind === "node") {
    const ch = el("div", "chain"); let cur = id, k = 0; const seen = new Set();
    while (cur !== null && H[cur] && H[cur].kind === "node" && k < 14) {
      if (seen.has(cur)) { ch.append(el("span", "null", "↺")); break; } seen.add(cur);
      const nd = H[cur]; const b = el("div", "nd"); b.append(el("div", "v", valOf(nd.fields.value, H)), el("div", "p", "•")); ch.append(b);
      const nx = nd.fields.next; ch.append(el("span", "arrow", "→"));
      if (!nx || nx.ref === undefined) { ch.append(el("span", "null", "null")); break; }
      cur = nx.ref; k++;
    }
    return ch;
  }
  if (o.kind === "bin") return drawTree(id, H);
  if (o.kind === "Stack") { const st = el("div", "stk"); o.items.forEach(x => st.append(el("div", "it", valOf(x, H)))); if (!o.items.length) st.append(el("div", "lb", t("ריקה", "empty"))); else { const lb = el("div", "lb", "↑ top"); st.append(lb); } return st; }
  if (o.kind === "Queue") { const q = el("div", "que"); q.append(el("span", "lb", "head →")); o.items.forEach(x => q.append(el("div", "it", valOf(x, H)))); if (!o.items.length) q.append(el("span", "lb", t("ריק", "empty"))); else q.append(el("span", "lb", "← tail")); return q; }
  const c = el("div", "objc"); c.append(el("div", "h", o.cls));
  for (const k in o.fields) { const f = el("div", "f"); f.append(el("span", null, k), el("span", null, valOf(o.fields[k], H))); c.append(f); }
  return c;
}
function drawTree(id, H){
  // lay the tree out: in-order position across, depth down
  const pos = []; let x = 0;
  (function walk(i, d){ const o = H[i]; if (!o || o.kind !== "bin" || d > 7) return; const L = o.fields.left, R = o.fields.right; const me = { i, d, v: valOf(o.fields.value, H) }; if (L && L.ref !== undefined) { me.l = L.ref; walk(L.ref, d + 1); } me.x = x++; pos.push(me); if (R && R.ref !== undefined) { me.r = R.ref; walk(R.ref, d + 1); } })(id, 0);
  const W = 46, Hh = 58, maxD = Math.max(...pos.map(p => p.d));
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "tree");
  const w = Math.max(1, pos.length) * W + 10, h = (maxD + 1) * Hh + 10; svg.setAttribute("viewBox", "0 0 " + w + " " + h); svg.setAttribute("width", Math.min(w, 560)); svg.style.maxWidth = "100%";
  const at = {}; pos.forEach(p => at[p.i] = { x: p.x * W + W / 2 + 5, y: p.d * Hh + 24 });
  const mk = (tag, attrs, txt) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (txt !== undefined) e.textContent = txt; return e; };
  pos.forEach(p => { for (const c of [p.l, p.r]) if (c !== undefined && at[c]) svg.append(mk("line", { x1: at[p.i].x, y1: at[p.i].y, x2: at[c].x, y2: at[c].y })); });
  pos.forEach(p => { svg.append(mk("circle", { cx: at[p.i].x, cy: at[p.i].y, r: 18 })); svg.append(mk("text", { x: at[p.i].x, y: at[p.i].y + 4.5, "text-anchor": "middle" }, String(p.v).slice(0, 4))); });
  return svg;
}
function paintMemTab(body, r){
  if (!r.steps.length) { body.append(el("div", "empty", t("אין מה להראות.", "Nothing to show."))); return; }
  if (S.idx === 0 && !S._memPicked) S.idx = r.steps.length - 1;
  const s = stepAt();
  body.append(miniCtl(r));
  const m = memView(s);
  if (!m) { const e = el("div", "empty"); e.append(el("span", "big", "▦"), el("div", null, t("בשלב הזה אין מערכים או עצמים בזיכרון. מערכים, רשימות (Node), עצים (BinNode), מחסניות ותורים יצוירו כאן.", "At this step there are no arrays or objects in memory. Arrays, lists (Node), trees (BinNode), stacks and queues are drawn here."))); body.append(e); }
  else body.append(m);
}
function miniCtl(r){
  const n = r.steps.length; const ctl = el("div", "ctl"); ctl.style.marginBottom = "14px";
  const B = (icn, fn) => { const b = el("button", "btn sm"); b.type = "button"; b.append(ic(icn)); b.onclick = fn; return b; };
  const range = el("input"); range.type = "range"; range.min = 0; range.max = n - 1; range.value = S.idx; range.oninput = () => { S._memPicked = true; S.idx = +range.value; paintRun(); };
  ctl.append(B("prev", () => { S._memPicked = true; S.idx = Math.max(0, S.idx - 1); paintRun(); }), B("next", () => { S._memPicked = true; S.idx = Math.min(n - 1, S.idx + 1); paintRun(); }), range, el("span", "cnt", "L" + stepAt().line + " · " + (S.idx + 1) + "/" + n));
  return ctl;
}

// ---- trace table ----
function paintTT(body, r, tt){
  if (!r.steps.length) { body.append(el("div", "empty", t("אין צעדים.", "No steps."))); return; }
  // which method's variables
  const names = [...new Set(r.calls.map(c => c.name).filter(n => !/^new /.test(n)))];
  if (names.length > 1) {
    const row = el("div", "ctl"); row.style.marginBottom = "10px"; row.style.direction = he() ? "rtl" : "ltr";
    row.append(el("span", "sub", t("המשתנים של", "Variables of")));
    const sel = el("select", "btn sm"); names.forEach(n => { const o = el("option", null, n + "()"); o.value = n === names[0] ? "" : n; if ((S.ttFrame || "") === o.value) o.selected = true; sel.append(o); });
    sel.onchange = () => { S.ttFrame = sel.value; paintRun(); }; row.append(sel); body.append(row);
  }
  if (!tt.rows.length) { body.append(el("div", "empty", t("אין שינויים להראות בפעולה הזו.", "No changes to show in this method."))); return; }
  const hasCond = tt.rows.some(x => x.cond), hasOut = tt.rows.some(x => x.printed);
  const w = el("div", "ttw"); const tb = el("table", "tt"); const thead = el("thead"); const hr = el("tr");
  hr.append(el("th", null, t("שורה", "line"))); tt.cols.forEach(c => hr.append(el("th", null, c))); if (hasCond) hr.append(el("th", null, t("תנאי", "condition"))); if (hasOut) hr.append(el("th", null, t("פלט", "output")));
  thead.append(hr); tb.append(thead); const tbody = el("tbody");
  let nowRow = null;
  tt.rows.forEach((row, i) => {
    const tr = el("tr"); const isNow = row.step <= S.idx && (i === tt.rows.length - 1 || tt.rows[i + 1].step > S.idx);
    if (isNow) { tr.className = "now"; nowRow = tr; }
    tr.append(el("td", "ln", String(row.line)));
    tt.cols.forEach(c => { const ch = c in row.changed; const td = el("td", ch ? "ch" : "fade", row.vals[c] !== undefined ? row.vals[c] : ""); tr.append(td); });
    if (hasCond) { const td = el("td"); if (row.cond) { td.append(el("span", null, row.cond.text + " ")); td.append(el("span", row.cond.val === true ? "T" : row.cond.val === false ? "F" : "", typeof row.cond.val === "boolean" ? (row.cond.val ? "T" : "F") : String(row.cond.val))); } tr.append(td); }
    if (hasOut) tr.append(el("td", "o", row.printed.replace(/\n/g, "⏎")));
    tr.onclick = () => { S.idx = row.step2 !== undefined ? row.step2 : row.step; S.ptab = "dbg"; paintRun(); };
    tbody.append(tr);
  });
  tb.append(tbody); w.append(tb); body.append(w);
  const note = el("p", null, t("כל שורה בטבלה היא שינוי: בצהוב מה שהשתנה, באפור מה שנשאר. לחיצה על שורה מראה את הרגע הזה בקוד.", "Each row is a change: yellow is what changed, grey is what stayed. Tap a row to see that moment in the code."));
  note.style.cssText = "color:var(--mut);font-size:13px;margin:10px 0 0"; body.append(note);
  if (nowRow) setTimeout(() => nowRow.scrollIntoView({ block: "nearest" }), 0);
}

// ---- calls (recursion tree) ----
function paintCalls(body, r){
  const calls = r.calls.filter(c => c.depth > 0 || true);
  if (calls.length <= 1) { const e = el("div", "empty"); e.append(el("span", "big", "↳"), el("div", null, t("כאן רואים כל קריאה לפעולה ומה היא החזירה. זה הכי שימושי ברקורסיה.", "Here you see every method call and what it returned. Most useful for recursion."))); body.append(e); return; }
  if (S.idx === 0 && !S._callPicked) S.idx = r.steps.length - 1;
  body.append(miniCtl(r));
  const s = stepAt(); const active = new Set(); let a = s && s.call; const byId = {}; calls.forEach(c => byId[c.id] = c); while (a) { active.add(a); a = byId[a] && byId[a].parent; }
  const box = el("div", "calls");
  const shown = calls.filter(c => c.start <= S.idx).slice(0, 400);
  for (const c of shown) {
    const row = el("div", "call" + (active.has(c.id) ? " act" : "") + (c.end !== null && c.end <= S.idx + 1 ? " done" : ""));
    row.append(el("span", "gd", "│ ".repeat(Math.max(0, c.depth - 1)) + (c.depth ? "├─ " : "")));
    row.append(el("span", "bx", c.name + "(" + c.args.join(", ") + ")"));
    if (c.end !== null && c.end <= S.idx + 1 && c.ret !== "" && c.ret !== null) row.append(el("span", "ret", "→ " + c.ret));
    row.onclick = () => { S._callPicked = true; S.idx = c.start; paintRun(); };
    box.append(row);
  }
  if (calls.length > 400) box.append(el("div", "null", "…"));
  body.append(box);
}

// ---------- missions (challenges) ----------
function missionCard(){
  const ch = S.mission; const c = el("div", "card mission");
  const h = el("div", "mh"); h.append(el("span", "lvl", "★".repeat(ch.level) + "☆".repeat(3 - ch.level)), el("h3", null, pick(ch.title)));
  const x = el("button", "btn ghost sm", t("סגירה", "Close")); x.type = "button"; x.onclick = () => { S.mission = null; render(); }; h.append(x);
  c.append(h);
  const task = el("div", "task prose"); task.innerHTML = md(pick(ch.task)); c.append(task);
  const row = el("div"); row.style.cssText = "display:flex;gap:8px;flex-wrap:wrap";
  const chk = el("button", "btn go"); chk.type = "button"; chk.append(ic("check"), el("span", null, t("בדיקה", "Check"))); chk.onclick = () => checkMission();
  row.append(chk);
  if (ch.hints && ch.hints.length) { const hb = el("button", "btn ghost sm", t("רמז", "Hint")); hb.type = "button"; let k = 0; const hint = el("div", "hint"); hb.onclick = () => { hint.innerHTML = "💡 " + md(pick(ch.hints[Math.min(k, ch.hints.length - 1)])); k++; }; row.append(hb); c.append(row, hint); }
  else c.append(row);
  return c;
}
function checkMission(){
  const ch = S.mission; const code = S.code[S.lang];
  const results = ch.tests.map(tc => { const r = E.run(code, { lang: S.lang, input: tc.in, maxSteps: 1500000, maxRec: 50 }); const want = expected(ch, tc); const got = (r.out || "").replace(/\s+$/g, ""); return { tc, r, want, got, ok: !r.error && norm(got) === norm(want) }; });
  S.mres = results; S.res = E.run(code, { lang: S.lang, input: ch.tests[0].in }); S.ptab = "out"; S.idx = 0;
  paintRun();
  if (results.every(x => x.ok)) { const first = award("chal", ch.id, 20 + ch.level * 15, t("אתגר הושלם!", "Challenge done!")); if (!first) toast(t("✓ כל הבדיקות עברו", "✓ All checks passed"), "xp"); }
}
const norm = s => String(s).replace(/\r/g, "").split("\n").map(l => l.replace(/\s+$/, "")).join("\n").trim();
const expCache = new Map();
function expected(ch, tc){
  // the right output: run the reference solution in the same language (so true/True and 5.0/5 match)
  const k = ch.id + "|" + S.lang + "|" + tc.in; if (tc.out !== undefined) return tc.out; if (expCache.has(k)) return expCache.get(k);
  const r = E.run(S.lang === "cs" ? C.toCS(ch.ref) : ch.ref, { lang: S.lang, input: tc.in, maxRec: 10 }); const o = (r.out || "").replace(/\s+$/, ""); expCache.set(k, o); return o;
}
function missionResults(){
  const box = el("div", "tests"); box.style.marginBottom = "14px";
  if (!S.mres) return box;
  S.mres.forEach((x, i) => {
    const row = el("div", "test " + (x.ok ? "ok" : "no")); row.append(el("span", null, x.ok ? "✅" : "❌"));
    const d = el("div"); d.append(el("b", null, t("בדיקה ", "Check ") + (i + 1) + (x.tc.in ? t(" · קלט: ", " · input: ") + x.tc.in.replace(/\n/g, " ") : "")));
    if (!x.ok) { const p = el("pre"); p.textContent = x.r.error ? (he() ? x.r.error.he : x.r.error.en) : t("ציפינו ל:\n", "Expected:\n") + x.want + t("\nקיבלנו:\n", "\nGot:\n") + (x.got || t("(כלום)", "(nothing)")); d.append(p); }
    row.append(d); box.append(row);
  });
  if (S.mres.every(x => x.ok)) { box.prepend(okLine(t("כל הבדיקות עברו. כל הכבוד!", "All checks passed. Well done!"))); }
  return box;
}
function openChallenge(id){
  const ch = C.challenges.find(c => c.id === id); if (!ch) return;
  S.mission = ch; S.mres = null; S.res = null;
  const starter = ch.starter || { java: "" };
  S.code.java = starter.java; S.code.cs = starter.cs || C.toCS(starter.java); S.input = ch.tests[0].in || ""; save();
  S.tab = "ide"; render(); scrollTo(0, 0);
}

// ---------- tiny markdown: **bold**, `code`, lists, paragraphs ----------
function md(s){
  const inl = x => esc(x).replace(/`([^`]+)`/g, (m, c) => "<code>" + c + "</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  return String(s).split(/\n{2,}/).map(par => { if (/^\s*[-•] /.test(par)) return "<ul>" + par.split(/\n/).map(l => "<li>" + inl(l.replace(/^\s*[-•] /, "")) + "</li>").join("") + "</ul>"; return "<p>" + inl(par).replace(/\n/g, "<br>") + "</p>"; }).join("");
}

// ---------- learn ----------
function renderLearn(main){
  if (S.lesson) return renderLesson(main, S.lesson);
  const hero = el("div", "hero"); hero.append(el("h2", null, t("מדעי המחשב, מההתחלה ועד הבגרות", "Computer science, from the start to the bagrut")), el("p", null, t("כל שיעור: הסבר, קוד שאפשר להריץ צעד אחר צעד, שאלות ואתגר. בחרו שפה למעלה בלשונית קוד: Java או C#.", "Every lesson: an explanation, code you can run step by step, questions and a challenge. Choose Java or C# in the Code tab.")));
  main.append(hero);
  const g = el("div", "units");
  for (const u of C.units) {
    const ls = u.lessons.map(id => C.lessons[id]).filter(Boolean); const done = ls.filter(l => S.prog.lessons[l.id]).length;
    const card = el("div", "card unit"); const h = el("div", "uh"); const icn = el("div", "ui", u.icon); const tx = el("div"); tx.append(el("h3", null, pick(u.title)), el("div", "um", done + "/" + ls.length + t(" שיעורים", " lessons"))); h.append(icn, tx); card.append(h);
    const pr = el("div", "prog"); const bar = el("i"); bar.style.width = (ls.length ? done / ls.length * 100 : 0) + "%"; pr.append(bar); card.append(pr);
    for (const l of ls) { const b = el("button", "lsn" + (S.prog.lessons[l.id] ? " done" : "")); b.type = "button"; b.append(el("span", "ck", S.prog.lessons[l.id] ? "✓" : ""), el("span", "tl", pick(l.title)), el("span", "mn", l.min + t(" דק׳", " min"))); b.onclick = () => { S.lesson = l.id; render(); scrollTo(0, 0); }; card.append(b); }
    g.append(card);
  }
  main.append(g);
}
function snippetFor(part){ return S.lang === "cs" ? (part.cs || C.toCS(part.java)) : part.java; }
function renderLesson(main, id){
  const l = C.lessons[id]; const u = C.units.find(x => x.lessons.includes(id));
  const box = el("div", "lesson");
  const back = el("button", "btn ghost sm", t("→ כל השיעורים", "← All lessons")); back.type = "button"; back.onclick = () => { S.lesson = null; render(); }; back.style.alignSelf = "flex-start"; box.append(back);
  box.append(el("div", "kick", pick(u.title) + " · " + l.min + t(" דק׳", " min")), el("h2", null, pick(l.title)));
  const langRow = el("div", "seg"); langRow.dir = "ltr"; langRow.style.alignSelf = "flex-start"; for (const [k, lb] of [["java", "Java"], ["cs", "C#"]]) { const b = el("button", S.lang === k ? "on" : "", lb); b.type = "button"; b.onclick = () => { S.lang = k; store.set("lang", k); render(); }; langRow.append(b); } box.append(langRow);
  let answered = 0, quizzes = 0;
  for (const part of l.parts) {
    if (part.t === "text") { const d = el("div", "prose"); d.innerHTML = md(pick(part)); box.append(d); }
    else if (part.t === "code") {
      const code = snippetFor(part);
      const c = el("div", "card snip"); const pre = el("pre"); pre.innerHTML = highlight(code).join("\n"); c.append(pre);
      if (part.note) { const n = el("div", "note"); n.innerHTML = md(pick(part.note)); c.append(n); }
      const sb = el("div", "sb"); const res = el("div", "res");
      const rb = el("button", "btn go sm"); rb.type = "button"; rb.append(ic("play"), el("span", null, t("הרצה", "Run"))); rb.onclick = () => { const r = E.run(code, { lang: S.lang, input: part.input || "", maxRec: 10 }); res.innerHTML = ""; if (r.error) res.append(errCard(r.error)); const con = el("div", "console"); con.textContent = r.out || t("(אין פלט)", "(no output)"); res.append(con); };
      const db = el("button", "btn vio sm"); db.type = "button"; db.append(ic("steps"), el("span", null, t("צעד אחר צעד", "Step by step"))); db.onclick = () => { S.code[S.lang] = code; if (S.lang === "java") S.code.cs = part.cs || C.toCS(part.java); else S.code.java = part.java; S.input = part.input || ""; save(); S.tab = "ide"; S.mission = null; runCode(); S.ptab = "dbg"; render(); scrollTo(0, 0); };
      sb.append(rb, db); if (part.input) sb.append(el("span", "chip", t("קלט: ", "input: ") + part.input.replace(/\n/g, " ")));
      c.append(sb, res); box.append(c);
    }
    else if (part.t === "choice") {
      quizzes++;
      const c = el("div", "card quiz"); c.append(el("div", "qh", "❓ " + pick(part.q)));
      if (part.java) { const pre = el("pre"); pre.className = "console"; pre.style.whiteSpace = "pre"; pre.innerHTML = highlight(snippetFor(part)).join("\n"); c.append(pre); }
      const opts = el("div", "opts"); const why = el("div", "why"); why.hidden = true;
      part.opts.forEach((o, i) => { const b = el("button", "opt", pick(o)); b.type = "button"; b.onclick = () => { if (c.dataset.done) return; const ok = i === part.a; b.classList.add(ok ? "ok" : "no"); if (ok) { c.dataset.done = 1; answered++; why.hidden = false; why.innerHTML = md(pick(part.why)); maybeFinish(); } }; opts.append(b); });
      c.append(opts, why); box.append(c);
    }
    else if (part.t === "predict") {
      quizzes++;
      const code = snippetFor(part); const r = E.run(code, { lang: S.lang, input: part.input || "", maxRec: 5 }); const want = norm(r.out || "");
      const c = el("div", "card quiz"); c.append(el("div", "qh", "🔮 " + pick(part.q || { he: "מה התוכנית תדפיס?", en: "What will the program print?" })));
      const pre = el("pre"); pre.className = "console"; pre.style.whiteSpace = "pre"; pre.innerHTML = highlight(code).join("\n"); c.append(pre);
      const row = el("div", "pred"); const ta = el("textarea"); ta.placeholder = t("כתבו את הפלט בדיוק (כל שורה בשורה)", "Write the output exactly (each line on its own line)"); ta.spellcheck = false;
      const b = el("button", "btn vio", t("בדיקה", "Check")); b.type = "button"; const fb = el("div", "why"); fb.hidden = true;
      b.onclick = () => { const ok = norm(ta.value) === want; fb.hidden = false; if (ok) { fb.innerHTML = "✅ " + t("נכון!", "Correct!") + (part.why ? " " + md(pick(part.why)) : ""); if (!c.dataset.done) { c.dataset.done = 1; answered++; maybeFinish(); } } else { fb.innerHTML = "❌ " + t("לא בדיוק. אפשר לנסות שוב, או לראות צעד אחר צעד:", "Not quite. Try again, or watch it step by step:"); const s = el("button", "btn sm", t("להראות את התשובה", "Show the answer")); s.type = "button"; s.onclick = () => { const con = el("div", "console"); con.textContent = r.out; fb.append(con); s.remove(); if (!c.dataset.done) { c.dataset.done = 1; answered++; maybeFinish(); } }; fb.append(" ", s); } };
      row.append(ta, b); c.append(row, fb); box.append(c);
    }
    else if (part.t === "challenge") {
      const ch = C.challenges.find(x => x.id === part.id); if (!ch) continue;
      const c = el("div", "card mission"); const h = el("div", "mh"); h.append(el("span", "lvl", "★".repeat(ch.level)), el("h3", null, "🎯 " + pick(ch.title))); c.append(h);
      const task = el("div", "task prose"); task.innerHTML = md(pick(ch.task)); c.append(task);
      const b = el("button", "btn go", t("לפתור באתגר", "Solve it")); b.type = "button"; b.style.alignSelf = "flex-start"; b.onclick = () => openChallenge(ch.id); c.append(b); box.append(c);
    }
  }
  // finish
  const nav = el("div", "lnav"); const all = C.units.flatMap(x => x.lessons); const k = all.indexOf(id);
  const fin = el("button", "btn go"); fin.type = "button"; fin.append(ic("check"), el("span", null, S.prog.lessons[id] ? t("השיעור הושלם", "Lesson done") : t("סיימתי את השיעור", "I finished the lesson"))); fin.onclick = () => { finish(); if (all[k + 1]) { S.lesson = all[k + 1]; render(); scrollTo(0, 0); } else { S.lesson = null; render(); } };
  nav.append(fin); if (all[k + 1]) { const nx = el("button", "btn ghost", t("לשיעור הבא ←", "Next lesson →")); nx.type = "button"; nx.onclick = () => { S.lesson = all[k + 1]; render(); scrollTo(0, 0); }; nav.append(nx); }
  box.append(nav); main.append(box);
  function finish(){ award("lesson", id, 25 + quizzes * 5, t("שיעור הושלם", "Lesson done")); }
  function maybeFinish(){ if (quizzes && answered >= quizzes && !S.prog.lessons[id]) finish(); }
}

// ---------- practice ----------
function renderPractice(main){
  const hero = el("div", "hero"); hero.append(el("h2", null, t("אתגרים", "Challenges")), el("p", null, t("כותבים קוד, לוחצים \"בדיקה\", והאפליקציה מריצה אותו על כמה קלטים ומשווה לפלט הנכון.", "Write code, press \"Check\", and the app runs it on a few inputs and compares to the right output.")));
  main.append(hero);
  for (const u of C.units) {
    const list = C.challenges.filter(c => c.unit === u.id); if (!list.length) continue;
    const h = el("h3", null, u.icon + "  " + pick(u.title)); h.style.margin = "22px 0 10px"; main.append(h);
    const g = el("div", "chs");
    for (const ch of list) { const b = el("button", "card chal" + (S.prog.chal[ch.id] ? " done" : "")); b.type = "button"; b.append(el("span", "lvl", "★".repeat(ch.level) + "☆".repeat(3 - ch.level)), el("h4", null, pick(ch.title)), el("p", null, pick(ch.task).replace(/[`*]/g, ""))); b.onclick = () => openChallenge(ch.id); g.append(b); }
    main.append(g);
  }
}

// ---------- me ----------
function renderMe(main){
  const P = S.prog, lv = levelOf(P.xp), cur = LEVELS[lv - 1], nxt = LEVELS[lv] || cur + 1000;
  const hero = el("div", "hero"); hero.append(el("h2", null, t("ההתקדמות שלי", "My progress"))); main.append(hero);
  const lb = el("div", "card lvlbar"); const row = el("div"); row.style.cssText = "display:flex;justify-content:space-between;font-weight:700"; row.append(el("span", null, t("רמה ", "Level ") + lv), el("span", "mono", P.xp + " XP")); lb.append(row);
  const pr = el("div", "prog"); const bar = el("i"); bar.style.width = Math.min(100, (P.xp - cur) / (nxt - cur) * 100) + "%"; pr.append(bar); lb.append(pr, el("span", "um", (nxt - P.xp) + t(" XP לרמה הבאה", " XP to the next level"))); main.append(lb);
  const st = el("div", "stats"); st.style.marginTop = "14px";
  const total = C.units.reduce((a, u) => a + u.lessons.length, 0);
  for (const [v, l] of [[streak() + " 🔥", t("ימים ברצף", "day streak")], [Object.keys(P.lessons).length + "/" + total, t("שיעורים", "lessons")], [Object.keys(P.chal).length + "/" + C.challenges.length, t("אתגרים", "challenges")]]) { const c = el("div", "card stat"); c.append(el("b", null, v), el("span", null, l)); st.append(c); }
  main.append(st);
  const set = el("div", "card"); set.style.cssText = "margin-top:14px;padding:16px;display:flex;flex-direction:column;gap:12px";
  const r1 = el("div"); r1.style.cssText = "display:flex;align-items:center;gap:12px;flex-wrap:wrap"; r1.append(el("b", null, t("שפת האפליקציה", "App language"))); const s1 = el("div", "seg"); for (const [k, lb2] of [["he", "עברית"], ["en", "English"]]) { const b = el("button", S.ui === k ? "on" : "", lb2); b.type = "button"; b.onclick = () => setUi(k); s1.append(b); } r1.append(s1);
  const r2 = el("div"); r2.style.cssText = "display:flex;align-items:center;gap:12px;flex-wrap:wrap"; r2.append(el("b", null, t("שפת תכנות", "Programming language"))); const s2 = el("div", "seg"); s2.dir = "ltr"; for (const [k, lb2] of [["java", "Java"], ["cs", "C#"]]) { const b = el("button", S.lang === k ? "on" : "", lb2); b.type = "button"; b.onclick = () => { S.lang = k; store.set("lang", k); render(); }; s2.append(b); } r2.append(s2);
  set.append(r1, r2);
  // inside the Android app: the version and a button to check for updates
  if (window.CodeSnapAndroid) {
    const row = el("div"); row.style.cssText = "display:flex;align-items:center;gap:12px;flex-wrap:wrap";
    let v = ""; try { v = CodeSnapAndroid.version(); } catch (e) {}
    row.append(el("b", null, t("גרסה ", "Version ") + v));
    const up = el("button", "btn sm", t("בדיקת עדכונים", "Check for updates")); up.type = "button"; up.onclick = () => { try { CodeSnapAndroid.checkUpdate(); } catch (e) {} };
    row.append(up); set.append(row);
  }
  // on the website: a button to get the Android app (inside the app itself there's no need)
  if (location.host !== "appassets.androidplatform.net") {
    const dl = el("a", "btn go", t("📲 להורדת האפליקציה לאנדרואיד", "📲 Get the Android app")); dl.href = "https://github.com/Math-Snap/math-snap.github.io/releases/latest/download/CodeSnap.apk"; dl.style.cssText = "align-self:flex-start;text-decoration:none";
    set.append(dl);
  }
  const about = el("p", null, t("Code Snap מריץ את הקוד שלכם בתוך האפליקציה עצמה, בלי שרת. בגלל זה טבלת המעקב וההסברים תמיד מדויקים. מאותם יוצרים של Math Snap.", "Code Snap runs your code inside the app itself, with no server. That's why the trace table and the explanations are always exact. From the makers of Math Snap."));
  about.style.cssText = "color:var(--mut);font-size:13.5px;margin:0"; set.append(about);
  main.append(set);
}

// ---------- photo of code → editor ----------
$("#photo").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  S.tab = "ide"; render();
  const bn = el("div", "banner"); bn.append(el("div", "spin"), el("span", null, t("קורא את הקוד מהתמונה…", "Reading the code from the photo…"))); const card = $(".edcard"); card && card.prepend(bn);
  try {
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    const w = await Tesseract.createWorker("eng"); await w.setParameters({ preserve_interword_spaces: "1" });
    const { data } = await w.recognize(f); await w.terminate();
    const code = cleanOcr(data.text || "");
    if (!code.trim()) throw new Error("empty");
    S.code[S.lang] = code; S.res = null; save(); render();
    const b2 = el("div", "banner"); b2.append(el("span", null, "📷 " + t("זה הקוד שקראתי מהתמונה. בדקו שאין טעויות (במיוחד ; { } ו-l/1), ואז לחצו הרצה.", "This is the code I read from the photo. Check for mistakes (especially ; { } and l/1), then press Run."))); $(".edcard").prepend(b2);
  } catch (err) { bn.innerHTML = ""; bn.append(el("span", null, "⚠️ " + t("לא הצלחתי לקרוא קוד מהתמונה. נסו תמונה חדה יותר, ישרה ומקרוב.", "I couldn't read code from the photo. Try a sharper, straight, closer photo."))); }
});
function cleanOcr(s){
  let x = s.replace(/[“”„]/g, '"').replace(/[‘’`]/g, "'").replace(/—|–/g, "-").replace(/\u00a0/g, " ").replace(/[|](?=\s*\w)/g, "l");
  x = x.replace(/\bSystem\s*\.\s*out\s*\.\s*print1n\b/g, "System.out.println").replace(/\bprint1n\b/g, "println").replace(/\bSystern\b/g, "System").replace(/\b1nt\b/g, "int").replace(/\bStrinq\b/g, "String");
  // fix indentation from braces
  const lines = x.split(/\r?\n/).map(l => l.trim()).filter((l, i, a) => l || (a[i - 1] && a[i - 1].trim()));
  let d = 0; return lines.map(l => { if (/^[}\]]/.test(l)) d = Math.max(0, d - 1); const r = "    ".repeat(d) + l; d += (l.match(/{/g) || []).length - (l.match(/}/g) || []).length + (/^[}\]]/.test(l) ? 1 : 0); d = Math.max(0, d); return r; }).join("\n");
}

// ---------- render ----------
function render(){
  stopPlay(); closeMenus();
  renderRail(); const main = $("#main"); main.innerHTML = ""; ED = null;
  if (S.tab === "ide") renderIDE(main); else if (S.tab === "learn") renderLearn(main); else if (S.tab === "practice") renderPractice(main); else renderMe(main);
}
render();
// the phone's back button: close what's open, step by step
function back(){
  if (document.querySelector(".menu")) { closeMenus(); return true; }
  if (S.tab === "learn" && S.lesson) { S.lesson = null; render(); return true; }
  if (S.tab !== "ide") { S.tab = "ide"; render(); return true; }
  if (S.mission) { S.mission = null; render(); return true; }
  return false;
}
window.CodeSnap = { S, render, loadCode, openChallenge, back };
})();
