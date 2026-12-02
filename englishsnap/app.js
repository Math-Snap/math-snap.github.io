/* English Snap app: word lists and practice, grammar lessons with endless exercises, the verb table,
   the photo/text reader with tap-to-translate, and progress. */
(function(){
"use strict";
const G = window.Grammar, V = window.Vocab;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = { get(k, d){ try { const v = localStorage.getItem("es." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v){ try { localStorage.setItem("es." + k, JSON.stringify(v)); } catch (e) {} } };
const S = { ui: store.get("ui", "he"), tab: "words", list: null, imp: null, sess: null, lesson: null, prog: store.get("prog", { xp: 0, days: [], lessons: {}, best: {} }), voice: store.get("voice", "us"), rate: store.get("rate", 0.9) };
const he = () => S.ui === "he"; const t = (h, e) => he() ? h : e; const pick = o => o ? (he() ? o.he : o.en) || o.he || "" : "";
function setUi(u){ S.ui = u; store.set("ui", u); document.documentElement.lang = u; document.documentElement.dir = u === "he" ? "rtl" : "ltr"; render(); }
document.documentElement.dir = he() ? "rtl" : "ltr"; document.documentElement.lang = S.ui;
let toastT; function toast(m){ document.querySelectorAll(".toast").forEach(x => x.remove()); const b = el("div", "toast", m); document.body.append(b); clearTimeout(toastT); toastT = setTimeout(() => b.remove(), 2600); }
const today = () => new Date().toISOString().slice(0, 10);
function addXp(n){ S.prog.xp += n; const d = today(); if (!S.prog.days.includes(d)) S.prog.days.push(d); store.set("prog", S.prog); }
function streak(){ const D = new Set(S.prog.days); let n = 0; const d = new Date(); if (!D.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1); while (D.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); } return n; }
// English inside Hebrew text: each English stretch is kept left-to-right, so its words and full stop stay in order
const ltr = h => h.replace(/[(*"]*[A-Za-z][A-Za-z0-9 '’,!?.()\/+→\-:…"*=&;]*[A-Za-z0-9.?!)"*]|[(*"]*[A-Za-z]/g, m => /[A-Za-z]/.test(m) ? "<bdi>" + m + "</bdi>" : m);
const rich = x => (he() ? ltr(esc(x)) : esc(x)).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
function md(s){ const inl = rich; return String(s).split(/\n{2,}/).map(p => /^\s*- /.test(p) ? "<ul>" + p.split("\n").map(l => "<li>" + inl(l.replace(/^\s*- /, "")) + "</li>").join("") + "</ul>" : "<p>" + inl(p).replace(/\n/g, "<br>") + "</p>").join(""); }

// ---------- speech ----------
let voices = []; try { const lv = () => { voices = speechSynthesis.getVoices() || []; }; lv(); speechSynthesis.onvoiceschanged = lv; } catch (e) {}
function speak(text){
  if (!text) return;
  if (window.EnglishSnapAndroid && EnglishSnapAndroid.speak) { try { EnglishSnapAndroid.speak(text, S.voice, S.rate); return; } catch (e) {} }
  try {
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = S.voice === "uk" ? "en-GB" : "en-US"; u.rate = S.rate;
    const v = voices.find(v => v.lang === u.lang) || voices.find(v => /^en/.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u);
  } catch (e) { toast(t("אין קול בדפדפן הזה", "No voice in this browser")); }
}
const sayBtn = text => { const b = el("button", "say", "🔊"); b.type = "button"; b.title = t("השמעה", "Listen"); b.onclick = e => { e.stopPropagation(); speak(text); }; return b; };

// ---------- rail ----------
function rail(){
  const r = $("#rail"); r.querySelectorAll(".nav,.sp").forEach(x => x.remove());
  for (const [id, ic, lb] of [["words", "📚", t("מילים", "Words")], ["grammar", "✏️", t("דקדוק", "Grammar")], ["verbs", "🔤", t("פעלים", "Verbs")], ["snap", "📷", t("קורא", "Reader")], ["me", "⭐", t("אני", "Me")]]) {
    const b = el("button", "nav" + (S.tab === id && !S.sess ? " on" : "")); b.type = "button"; b.append(el("span", "i", ic), el("span", null, lb));
    b.onclick = () => { S.tab = id; S.sess = null; S.list = id === "words" ? S.list : null; S.lesson = null; render(); scrollTo(0, 0); }; r.append(b);
  }
  r.append(el("div", "sp"));
  const u = el("button", "nav"); u.type = "button"; u.append(el("span", "i", "🌐"), el("span", null, he() ? "EN" : "עב")); u.onclick = () => setUi(he() ? "en" : "he"); r.append(u);
}

// ---------- WORDS ----------
function renderWords(m){
  if (S.imp) return renderImport(m);
  if (S.list) return renderList(m, S.list);
  const hero = el("div", "hero"); const h = el("h1"); h.innerHTML = t("המילים <em>שלך</em>, לבחן", "<em>Your</em> words, for the test"); hero.append(h, el("p", null, t("העלו את רשימת המילים מהמורה (PDF, Word, Excel, טקסט או תמונה), והאפליקציה תמצא את המילים והתרגומים ותתרגל אתכם עד שתדעו את כולן.", "Upload your teacher's word list (PDF, Word, Excel, text or a photo). The app finds the words and translations and practises them with you until you know them all."))); m.append(hero);
  const add = el("div", "add"); add.append(el("h3", null, "➕ " + t("רשימה חדשה", "New list")));
  const r = el("div", "row");
  const f = el("button", "btn red", "📄 " + t("מקובץ", "From a file")); f.type = "button"; f.onclick = () => $("#file").click();
  const p = el("button", "btn", "📷 " + t("מצילום", "From a photo")); p.type = "button"; p.onclick = () => { S._photoFor = "list"; $("#photo").click(); };
  const tx = el("button", "btn", "⌨️ " + t("הדבקת טקסט", "Paste text")); tx.type = "button"; tx.onclick = () => { S.imp = { stage: "paste" }; render(); };
  r.append(f, p, tx); add.append(r, el("div", "muted", t("למשל: \"achieve – להשיג\" בכל שורה, טבלה של מילה ותרגום, או רק מילים באנגלית.", "For example \"achieve – להשיג\" on each line, a table of word and translation, or just English words.")));
  // drag and drop
  add.ondragover = e => { e.preventDefault(); add.style.borderColor = "var(--red)"; }; add.ondragleave = () => { add.style.borderColor = ""; }; add.ondrop = e => { e.preventDefault(); add.style.borderColor = ""; const fl = e.dataTransfer.files && e.dataTransfer.files[0]; if (fl) importFile(fl); };
  m.append(add);
  const lists = V.all();
  m.append(el("div", "sub", t("הרשימות שלי", "My lists")));
  const g = el("div", "grid");
  for (const l of lists) g.append(listCard(l));
  if (!lists.length) g.append(el("div", "muted", t("עוד אין רשימות. התחילו מקובץ, או מרשימה מוכנה:", "No lists yet. Start from a file, or a ready list:")));
  m.append(g);
  m.append(el("div", "sub", t("רשימות מוכנות", "Ready lists")));
  const g2 = el("div", "grid");
  const ready = [
    [t("מילות קישור לבגרות", "Connectors for the bagrut"), G.CONN.map(c => ({ en: c[0], he: c[1] }))],
    [t("פעלים חריגים (V1 + תרגום)", "Irregular verbs (V1 + meaning)"), G.IRR.map(v => ({ en: v.v1, he: v.he }))],
  ];
  for (const [name, words] of ready) { const b = el("button", "card lcard"); b.type = "button"; b.append(el("div", "ring", ""), (() => { const d = el("div"); d.append(el("h3", null, name), el("div", "m", words.length + t(" מילים · לחצו להוספה", " words · tap to add"))); return d; })()); b.querySelector(".ring").append(el("span", null, "＋")); b.onclick = () => { const l = V.newList(name, words); S.list = l.id; render(); toast(t("נוספה הרשימה", "List added")); }; g2.append(b); }
  m.append(g2);
}
function listCard(l){
  const b = el("button", "card lcard"); b.type = "button";
  const ring = el("div", "ring"); const pc = V.mastery(l); ring.style.setProperty("--p", pc); ring.append(el("span", null, pc + "%"));
  const d = el("div"); d.append(el("h3", null, l.name), el("div", "m", l.words.length + t(" מילים", " words") + " · " + new Date(l.created).toLocaleDateString(he() ? "he-IL" : "en-GB")));
  b.append(ring, d); b.onclick = () => { S.list = l.id; render(); scrollTo(0, 0); }; return b;
}
$("#file").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) importFile(f); });
$("#photo").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; if (S._photoFor === "reader") readerFromFile(f); else importFile(f); });
async function importFile(f){
  S.tab = "words"; S.list = null; S.imp = { stage: "reading", name: f.name.replace(/\.[^.]+$/, ""), msg: t("קורא את הקובץ…", "Reading the file…") }; render();
  try {
    const text = await V.readFile(f, (a, b) => { S.imp.msg = /image/.test(f.type) ? t("קורא את התמונה… ", "Reading the photo… ") + a + "%" : t("קורא עמוד ", "Reading page ") + a + "/" + b; const s = $("#impmsg"); if (s) s.textContent = S.imp.msg; });
    const pairs = V.parsePairs(text);
    S.imp = { stage: "review", name: S.imp.name, pairs, text }; render();
  } catch (err) {
    S.imp = { stage: "error", msg: String(err && err.message) === "old-doc" ? t("קובץ .doc ישן לא נתמך. שמרו אותו כ-.docx או PDF ונסו שוב.", "Old .doc files aren't supported. Save it as .docx or PDF and try again.") : t("לא הצלחתי לקרוא את הקובץ. בדקו שיש אינטרנט (לקריאת PDF/Word/תמונה), או נסו קובץ אחר.", "I couldn't read the file. Check the internet (needed for PDF/Word/photos), or try another file.") }; render();
  }
}
function renderImport(m){
  const I = S.imp;
  const back = el("button", "btn ghost sm", t("→ ביטול", "← Cancel")); back.type = "button"; back.onclick = () => { S.imp = null; render(); }; m.append(back);
  if (I.stage === "reading") { const c = el("div", "card"); c.style.cssText = "padding:30px;text-align:center;display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:12px"; c.append(el("span", "spin")); const s = el("div", null, I.msg); s.id = "impmsg"; c.append(s); m.append(c); return; }
  if (I.stage === "error") { const c = el("div", "card fb no"); c.style.marginTop = "12px"; c.append(el("b", null, "⚠️ " + I.msg)); m.append(c); return; }
  if (I.stage === "paste") {
    const h = el("div", "hero"); h.style.marginTop = "12px"; h.append(el("h1", null, t("הדביקו את המילים", "Paste the words")), el("p", null, t("מילה ותרגום בכל שורה, בכל סדר וכל סימן: \"achieve - להשיג\", \"להשיג achieve\", טבלה מ-Word…", "A word and translation on each line, any order or mark: \"achieve - להשיג\", \"להשיג achieve\", a table from Word…"))); m.append(h);
    const ta = el("textarea", "paste"); ta.placeholder = "achieve - להשיג\nancient - עתיק\nbehaviour - התנהגות"; m.append(ta);
    const go = el("button", "btn red", t("מצא את המילים", "Find the words")); go.type = "button"; go.style.marginTop = "12px"; go.onclick = () => { S.imp = { stage: "review", name: t("רשימה חדשה", "New list"), pairs: V.parsePairs(ta.value), text: ta.value }; render(); }; m.append(go); return;
  }
  // review the pairs before saving
  const pairs = I.pairs;
  const h = el("div", "hero"); h.style.marginTop = "12px"; h.append(el("h1", null, t("מצאתי ", "I found ") + pairs.length + t(" מילים", " words")), el("p", null, t("בדקו ותקנו אם צריך: אפשר לשנות כל מילה, למחוק שורה או להוסיף. מילים בלי תרגום אפשר לתרגם אוטומטית אחר כך.", "Check and fix if needed: change any word, delete a line or add one. Words with no translation can be translated automatically later."))); m.append(h);
  const nm = el("input", "inp"); nm.value = I.name || ""; nm.placeholder = t("שם הרשימה", "List name"); nm.style.cssText = "width:100%;font-size:18px;font-weight:700;margin-bottom:12px"; m.append(nm);
  const c = el("div", "card"); c.style.overflow = "auto"; const tb = el("table", "wt"); const hd = el("tr"); hd.append(el("th", null, "English"), el("th", null, t("תרגום", "Translation")), el("th", null, "")); tb.append(hd);
  const draw = () => { tb.querySelectorAll("tr.w").forEach(x => x.remove()); pairs.forEach((p, i) => { const tr = el("tr", "w"); const a = el("input", "e"); a.value = p.en; a.oninput = () => p.en = a.value; const b = el("input"); b.value = p.he; b.dir = "rtl"; b.oninput = () => p.he = b.value; const x = el("button", "btn ghost sm", "✕"); x.type = "button"; x.onclick = () => { pairs.splice(i, 1); draw(); }; const td1 = el("td"), td2 = el("td"), td3 = el("td"); td1.append(a); td2.append(b); td3.append(x); tr.append(td1, td2, td3); tb.append(tr); }); };
  draw(); c.append(tb); m.append(c);
  const r = el("div", "row"); r.style.marginTop = "12px";
  const addB = el("button", "btn", "➕ " + t("שורה", "Line")); addB.type = "button"; addB.onclick = () => { pairs.push({ en: "", he: "" }); draw(); };
  const save = el("button", "btn red", "✓ " + t("שמירת הרשימה", "Save the list")); save.type = "button"; save.onclick = () => { const ok = pairs.filter(p => p.en.trim()); if (!ok.length) return toast(t("אין מילים לשמור", "No words to save")); const l = V.newList(nm.value.trim() || t("רשימה חדשה", "New list"), ok); S.imp = null; S.list = l.id; render(); toast(t("נשמר! ", "Saved! ") + ok.length + t(" מילים", " words")); };
  r.append(save, addB); m.append(r);
  if (!pairs.length) { const n = el("div", "card fb mid"); n.style.marginTop = "12px"; n.append(el("b", null, t("לא מצאתי מילים בקובץ. אם זו תמונה סרוקה בתוך PDF, צלמו אותה עם \"מצילום\". או הדביקו את הטקסט.", "I found no words in the file. If it's a scanned picture inside a PDF, use \"From a photo\". Or paste the text."))); m.append(n); }
}
function renderList(m, id){
  const l = V.getList(id); if (!l) { S.list = null; return renderWords(m); }
  const back = el("button", "btn ghost sm", t("→ כל הרשימות", "← All lists")); back.type = "button"; back.onclick = () => { S.list = null; render(); }; m.append(back);
  const h = el("div", "hero"); h.style.marginTop = "10px"; const title = el("h1", null, l.name); h.append(title);
  const withHe = l.words.filter(w => w.he).length; const pc = V.mastery(l);
  const meta = el("div", "row"); meta.append(el("span", "pill teal", pc + "% " + t("שולט", "known")), el("span", "pill", l.words.length + t(" מילים", " words")));
  if (withHe < l.words.length) meta.append(el("span", "pill red", (l.words.length - withHe) + t(" בלי תרגום", " without translation")));
  h.append(meta); m.append(h);
  // practice modes
  const modes = el("div", "modes");
  const M = [["cards", "🃏", t("כרטיסיות", "Flashcards"), t("הופכים ובודקים את עצמכם", "Flip and check yourself")], ["choice", "✅", t("בחירה", "Choose"), t("4 תשובות, בשני הכיוונים", "4 answers, both ways")], ["write", "✍️", t("כתיבה", "Write"), t("רואים בעברית, כותבים באנגלית", "See Hebrew, write English")], ["listen", "🎧", t("הכתבה", "Dictation"), t("שומעים וכותבים", "Listen and spell")], ["match", "🧩", t("התאמה", "Match"), t("מחברים זוגות", "Connect the pairs")], ["test", "📝", t("מבחן", "Test"), t("20 שאלות, ציון בסוף", "20 questions, a grade at the end")]];
  for (const [k, ic, nm, ds] of M) { const b = el("button", "mode"); b.type = "button"; b.append(el("span", "i", ic), el("b", null, nm), el("span", null, ds)); b.onclick = () => startVocab(l, k); modes.append(b); }
  m.append(modes);
  // tools
  const tools = el("div", "row"); tools.style.marginTop = "14px";
  if (withHe < l.words.length) { const tr = el("button", "btn", "🌐 " + t("לתרגם את מה שחסר", "Translate what's missing")); tr.type = "button"; tr.onclick = () => autoTranslate(l, tr); tools.append(tr); }
  const ren = el("button", "btn ghost sm", "✏️ " + t("שינוי שם", "Rename")); ren.type = "button"; ren.onclick = () => { const n = window.prompt ? null : null; const inp = el("input", "inp"); inp.value = l.name; title.replaceWith(inp); inp.focus(); inp.onblur = inp.onchange = () => { l.name = inp.value.trim() || l.name; V.putList(l); render(); }; };
  const add = el("button", "btn ghost sm", "➕ " + t("מילה", "Word")); add.type = "button"; add.onclick = () => { l.words.push({ en: "", he: "", pos: "", box: 0, right: 0, wrong: 0, last: 0 }); V.putList(l); render(); setTimeout(() => { const ins = document.querySelectorAll(".wt input.e"); ins[ins.length - 1] && ins[ins.length - 1].focus(); }, 0); };
  const reset = el("button", "btn ghost sm", "↺ " + t("איפוס התקדמות", "Reset progress")); reset.type = "button"; reset.onclick = () => { if (reset.dataset.sure) { l.words.forEach(w => { w.box = 0; w.right = 0; w.wrong = 0; }); V.putList(l); render(); } else { reset.dataset.sure = 1; reset.textContent = t("בטוח? לחצו שוב", "Sure? Tap again"); } };
  const del = el("button", "btn ghost sm", "🗑 " + t("מחיקה", "Delete")); del.type = "button"; del.onclick = () => { if (del.dataset.sure) { V.delList(l.id); S.list = null; render(); } else { del.dataset.sure = 1; del.textContent = t("למחוק? לחצו שוב", "Delete? Tap again"); } };
  tools.append(add, ren, reset, del); m.append(tools);
  // the words
  const c = el("div", "card"); c.style.cssText = "margin-top:14px;overflow:auto"; const tb = el("table", "wt"); const hd = el("tr"); hd.append(el("th", null, ""), el("th", null, "English"), el("th", null, t("תרגום", "Translation")), el("th", null, t("ידע", "Known")), el("th", null, "")); tb.append(hd);
  l.words.forEach((w, i) => {
    const tr = el("tr"); const s = el("td"); s.append(sayBtn(w.en));
    const a = el("input", "e"); a.value = w.en; a.onchange = () => { w.en = a.value.trim(); V.putList(l); };
    const b = el("input"); b.value = w.he; b.dir = "rtl"; b.placeholder = "—"; b.onchange = () => { w.he = b.value.trim(); V.putList(l); };
    const d = el("span", "dots"); for (let k = 0; k < 5; k++) d.append(el("i", k < w.box ? "on" : ""));
    const x = el("button", "btn ghost sm", "✕"); x.type = "button"; x.onclick = () => { l.words.splice(i, 1); V.putList(l); render(); };
    const td1 = el("td"), td2 = el("td"), td3 = el("td"), td4 = el("td"); td1.append(a); td2.append(b); td3.append(d); td4.append(x);
    tr.append(s, td1, td2, td3, td4); tb.append(tr);
  });
  c.append(tb); m.append(c);
}
async function autoTranslate(l, btn){
  const miss = l.words.map((w, i) => i).filter(i => !l.words[i].he && l.words[i].en);
  btn.disabled = true; let done = 0, fail = 0;
  for (const i of miss) {
    btn.textContent = t("מתרגם… ", "Translating… ") + (done + 1) + "/" + miss.length;
    try { l.words[i].he = await V.translate(l.words[i].en, "en", "he"); } catch (e) { fail++; if (fail > 3) break; }
    done++;
  }
  V.putList(l); render();
  toast(fail ? t("חלק מהמילים לא תורגמו (צריך אינטרנט)", "Some words weren't translated (needs internet)") : t("תורגם ✓ כדאי לבדוק שהתרגום מתאים", "Translated ✓ check that it fits"));
}

// ---------- practice sessions ----------
function startVocab(l, mode){
  const usable = l.words.map((w, i) => i).filter(i => l.words[i].en && (mode === "listen" || mode === "cards" || l.words[i].he));
  if (usable.length < (mode === "match" ? 3 : 2)) return toast(t("צריך לפחות כמה מילים עם תרגום. נסו \"לתרגם את מה שחסר\".", "You need a few words with translations. Try \"Translate what's missing\"."));
  const n = mode === "test" ? 20 : mode === "match" ? 15 : 12;
  const idx = V.pick(l, Math.min(n, usable.length), usable);
  let qs = [];
  if (mode === "match") { for (let i = 0; i < idx.length; i += 5) qs.push({ t: "match", group: idx.slice(i, i + 5) }); qs = qs.filter(q => q.group.length >= 2); }
  else for (const i of idx) {
    let k = mode;
    if (mode === "choice") k = Math.random() < 0.5 ? "en2he" : "he2en";
    if (mode === "test") k = G.shuffle(["en2he", "he2en", "write", "write"])[0];
    qs.push({ t: k, i });
  }
  // in a test of a short list, repeat words to reach the count
  if (mode === "test" && qs.length < 10) qs = qs.concat(qs.map(q => ({ t: q.t === "write" ? "en2he" : "write", i: q.i }))).slice(0, 20);
  S.sess = { kind: "vocab", list: l.id, mode, test: mode === "test", qs, i: 0, right: 0, wrong: [], title: l.name };
  render(); scrollTo(0, 0);
}
function startGrammar(gens, title, n, test){
  const qs = []; for (let k = 0; k < (n || 10); k++) { const g = gens[k % gens.length]; qs.push({ t: "g", ex: g() }); }
  S.sess = { kind: "grammar", qs: G.shuffle(qs), i: 0, right: 0, wrong: [], title, test: !!test, lesson: S.lesson };
  render(); scrollTo(0, 0);
}
function renderSession(m){
  const s = S.sess, q = s.qs[s.i];
  const p = el("div", "play");
  const top = el("div", "row"); const x = el("button", "btn ghost sm", "✕ " + t("יציאה", "Quit")); x.type = "button"; x.onclick = () => { S.sess = null; render(); };
  top.append(x, el("b", null, s.title), el("span", "muted", (s.i + 1) + " / " + s.qs.length)); p.append(top);
  const bar = el("div", "pbar"); const bi = el("i"); bi.style.width = (s.i / s.qs.length * 100) + "%"; bar.append(bi); p.append(bar);
  if (!q) { p.append(resultCard()); m.append(p); return; }
  const l = s.kind === "vocab" ? V.getList(s.list) : null;
  const next = () => { s.i++; render(); };
  const done = (ok, info) => {
    if (ok) s.right++; else s.wrong.push(info);
    if (l && q.i !== undefined) { V.mark(l, q.i, !!ok); V.putList(l); }
    if (ok) addXp(2);
  };
  const card = el("div", "card qcard");
  if (q.t === "card") {
    const w = l.words[q.i]; const f = el("div", "flip"); const inn = el("div", "in"); const fr = el("div", "f"), bk = el("div", "b");
    fr.append(el("div", "qtask", t("מה זה אומר? לחצו כדי להפוך", "What does it mean? Tap to flip")), el("div", "qword en", w.en)); fr.append(sayBtn(w.en));
    bk.append(el("div", "qword", w.he || "—"), el("div", "en", w.en));
    inn.append(fr, bk); f.append(inn); f.onclick = () => { f.classList.toggle("on"); if (f.classList.contains("on")) btns.hidden = false; };
    card.append(f); setTimeout(() => speak(w.en), 150);
    const btns = el("div", "row"); btns.hidden = true; btns.style.justifyContent = "center";
    const no = el("button", "btn", "😕 " + t("לא ידעתי", "Didn't know")); no.type = "button"; no.onclick = () => { done(false, { q: w.en, a: w.he }); next(); };
    const yes = el("button", "btn red", "😎 " + t("ידעתי", "Knew it")); yes.type = "button"; yes.onclick = () => { done(true); next(); };
    btns.append(no, yes); card.append(btns);
  } else if (q.t === "en2he" || q.t === "he2en") {
    const w = l.words[q.i]; const toHe = q.t === "en2he";
    card.append(el("div", "qtask", toHe ? t("מה התרגום?", "What's the translation?") : t("איך אומרים באנגלית?", "How do you say it in English?")));
    const word = el("div", "qword" + (toHe ? " en" : ""), toHe ? w.en : w.he); card.append(word);
    if (toHe) { const r = el("div", "row"); r.style.justifyContent = "center"; r.append(sayBtn(w.en)); card.append(r); setTimeout(() => speak(w.en), 150); }
    const pool = l.words.filter((x, j) => j !== q.i && x.he && x.en && (toHe ? x.he !== w.he : x.en !== w.en));
    const opts = G.shuffle([w, ...G.shuffle(pool).slice(0, 3)]);
    const box = el("div", "opts");
    opts.forEach(o => { const b = el("button", "opt" + (toHe ? "" : " en"), toHe ? o.he : o.en); b.type = "button"; b.onclick = () => { if (card.dataset.done) return; card.dataset.done = 1; const ok = o === w; done(ok, { q: toHe ? w.en : w.he, a: toHe ? w.he : w.en }); if (s.test) return next(); b.classList.add(ok ? "ok" : "no"); box.querySelectorAll(".opt").forEach((x, k) => { if (opts[k] === w) x.classList.add("ok"); }); if (!toHe) speak(w.en); setTimeout(next, ok ? 650 : 1500); }; box.append(b); });
    card.append(box);
  } else if (q.t === "write" || q.t === "listen") {
    const w = l.words[q.i]; const listen = q.t === "listen";
    card.append(el("div", "qtask", listen ? t("הקשיבו וכתבו את המילה", "Listen and write the word") : t("כתבו באנגלית", "Write it in English")));
    if (listen) { const r = el("div", "row"); r.style.justifyContent = "center"; const b = el("button", "btn red", "🔊 " + t("השמעה", "Play")); b.type = "button"; b.onclick = () => speak(w.en); r.append(b); card.append(r); setTimeout(() => speak(w.en), 200); if (w.he) card.append(el("div", "muted", "(" + w.he + ")")); }
    else card.append(el("div", "qword", w.he));
    const ans = el("div", "ans"); const inp = el("input"); inp.autocomplete = "off"; inp.setAttribute("autocapitalize", "off"); inp.spellcheck = false; inp.placeholder = "English…";
    const go = el("button", "btn ink", t("בדיקה", "Check")); go.type = "button"; ans.append(inp, go); card.append(ans);
    const fb = el("div"); card.append(fb);
    const submit = () => {
      if (card.dataset.done) return next(); card.dataset.done = 1;
      const r = gradeWord(inp.value, w.en); done(r === true, { q: w.he || w.en, a: w.en, got: inp.value });
      if (s.test) return next();
      inp.className = r === true ? "ok" : "no"; go.textContent = t("הבא ←", "Next →");
      fb.className = "fb " + (r === true ? "ok" : r === "almost" ? "mid" : "no"); fb.innerHTML = "";
      fb.append(el("b", null, r === true ? t("נכון! 🎉", "Correct! 🎉") : r === "almost" ? t("כמעט! שימו לב לאיות:", "Almost! Watch the spelling:") : t("התשובה:", "The answer:")));
      if (r !== true) fb.append(el("div", "corr", w.en)); speak(w.en);
    };
    go.onclick = submit; inp.onkeydown = e => { if (e.key === "Enter") submit(); };
    setTimeout(() => inp.focus(), 50);
  } else if (q.t === "match") {
    card.append(el("div", "qtask", t("חברו כל מילה לתרגום שלה", "Match each word to its translation")));
    const words = q.group.map(i => l.words[i]); const L1 = G.shuffle(words), L2 = G.shuffle(words);
    const grid = el("div", "match"); const c1 = el("div", "col"), c2 = el("div", "col"); let sel = null, left = words.length, miss = 0;
    const mk = (w, side) => { const b = el("button", "mt" + (side ? "" : " en"), side ? w.he : w.en); b.type = "button"; b.dataset.side = side; b.onclick = () => {
      if (!sel || sel.dataset.side === String(side)) { if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); b._w = w; if (!side) speak(w.en); return; }
      if (sel._w === w) { sel.classList.add("done"); b.classList.add("done"); sel.classList.remove("sel"); sel = null; left--; const i = q.group[words.indexOf(w)]; V.mark(l, i, true); if (!left) { V.putList(l); s.right += miss ? 0 : 1; if (miss) s.wrong.push({ q: t("התאמה", "Match"), a: miss + t(" טעויות", " mistakes") }); addXp(4); setTimeout(next, 500); } }
      else { miss++; b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 400); }
    }; b._w = w; return b; };
    L1.forEach(w => c1.append(mk(w, 0))); L2.forEach(w => c2.append(mk(w, 1))); grid.append(c1, c2); card.append(grid);
  } else if (q.t === "g") {
    renderGrammarQ(card, q.ex, s, done, next);
  }
  p.append(card); m.append(p);
}
function gradeWord(input, answer){
  const n = x => String(x || "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").replace(/[.!?]+$/, "").trim();
  const a = n(answer), b = n(input); if (!b) return false;
  const opts = a.split(/\s*[\/,;]\s*/).concat([a]); const strip = x => x.replace(/^to /, "");
  if (opts.some(o => o === b || strip(o) === strip(b))) return true;
  if (opts.some(o => lev(strip(o), strip(b)) === 1 && o.length > 3)) return "almost";
  return false;
}
function lev(a, b){ const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
function renderGrammarQ(card, ex, s, done, next){
  const task = ex.task ? pick(ex.task) : ex.kind === "write" ? t("כתבו את המשפט בסביל (Passive)", "Write the sentence in the passive") : ex.kind === "choice" ? t("בחרו את התשובה הנכונה", "Choose the right answer") : t("השלימו בצורה הנכונה", "Fill in the right form");
  const qt = el("div", "qtask"); qt.innerHTML = rich(task); card.append(qt);
  const fb = el("div");
  const show = (ok, correctText) => {
    if (s.test) return next();
    fb.className = "fb " + (ok === true ? "ok" : ok === "almost" ? "mid" : "no"); fb.innerHTML = "";
    fb.append(el("b", null, ok === true ? t("נכון! 🎉", "Correct! 🎉") : ok === "almost" ? t("כמעט! חסר החלק עם by:", "Almost! The by part is missing:") : t("לא בדיוק. התשובה:", "Not quite. The answer:")));
    if (ok !== true) fb.append(el("div", "corr", correctText));
    else if (ex.full) fb.append(el("div", "corr", ex.full));
    const wy = el("div"); wy.innerHTML = rich(pick(ex.why)); fb.append(wy);
    const nx = el("button", "btn ink sm", t("הבא ←", "Next →")); nx.type = "button"; nx.style.alignSelf = "flex-start"; nx.style.marginTop = "6px"; nx.onclick = next; fb.append(nx); setTimeout(() => nx.focus(), 30);
    if (ex.full) speak(ex.full);
  };
  const ansText = () => Array.isArray(ex.answer) ? ex.answer.map(a => String(a).split("/")[0]).join(" … ") : String(ex.answer);
  if (ex.kind === "choice") {
    const sent = el("div", "qsent"); sent.innerHTML = esc(ex.prompt).replace(/___/g, '<span class="blank"></span>'); card.append(sent);
    const box = el("div", "opts");
    ex.options.forEach(o => { const b = el("button", "opt", o); b.type = "button"; b.dir = /[֐-׿]/.test(o) ? "rtl" : "ltr"; b.onclick = () => { if (card.dataset.done) return; card.dataset.done = 1; const ok = o === ex.answer; done(ok, { q: ex.prompt, a: ex.answer }); b.classList.add(ok ? "ok" : "no"); box.querySelectorAll(".opt").forEach(x => { if (x.textContent === ex.answer) x.classList.add("ok"); }); show(ok, ex.answer); }; box.append(b); });
    card.append(box, fb); return;
  }
  if (ex.kind === "write") {
    const sent = el("div", "qsent", ex.prompt); card.append(sent);
    const ans = el("div", "ans"); const inp = el("input"); inp.autocomplete = "off"; inp.spellcheck = false; inp.placeholder = "…"; const go = el("button", "btn ink", t("בדיקה", "Check")); go.type = "button"; ans.append(inp, go); card.append(ans, fb);
    const submit = () => { if (card.dataset.done) return; card.dataset.done = 1; const r = G.check(ex, inp.value); done(r === true, { q: ex.prompt, a: ex.answer, got: inp.value }); inp.className = r === true ? "ok" : "no"; show(r, ex.answer); };
    go.onclick = submit; inp.onkeydown = e => { if (e.key === "Enter") submit(); }; setTimeout(() => inp.focus(), 50); return;
  }
  // fill: one input per blank, inside the sentence
  const sent = el("div", "qsent"); const parts = ex.prompt.split("___"); const ins = [];
  parts.forEach((pt, i) => { sent.append(document.createTextNode(pt)); if (i < parts.length - 1) { const inp = el("input"); inp.className = "fill"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.style.cssText = "font:inherit;width:9.5em;max-width:60vw;border:0;border-bottom:2.5px solid var(--red);background:var(--card2);padding:0 6px;outline:none;direction:ltr"; ins.push(inp); sent.append(inp); } });
  card.append(sent);
  const go = el("button", "btn ink", t("בדיקה", "Check")); go.type = "button"; go.style.alignSelf = "flex-start"; card.append(go, fb);
  const submit = () => { if (card.dataset.done) return; card.dataset.done = 1; const vals = ins.map(x => x.value); const r = G.check(ex, ins.length > 1 ? vals : vals[0]); done(r === true, { q: ex.prompt, a: ansText(), got: vals.join(" … ") }); ins.forEach(x => x.style.background = r === true ? "var(--tealS)" : "var(--redS)"); go.hidden = true; show(r, ex.full || ansText()); };
  go.onclick = submit; ins.forEach((x, i) => x.onkeydown = e => { if (e.key === "Enter") { if (ins[i + 1] && !ins[i + 1].value) ins[i + 1].focus(); else submit(); } });
  setTimeout(() => ins[0] && ins[0].focus(), 50);
}
function resultCard(){
  const s = S.sess; const n = s.qs.length; const pc = Math.round(s.right / n * 100);
  addXp(10); if (s.kind === "grammar" && s.lesson) { S.prog.best[s.lesson] = Math.max(S.prog.best[s.lesson] || 0, pc); if (pc >= 70) S.prog.lessons[s.lesson] = true; store.set("prog", S.prog); }
  const c = el("div", "card result");
  c.append(el("div", null, pc >= 90 ? "🏆" : pc >= 70 ? "🎉" : pc >= 50 ? "💪" : "📚"), el("div", "big", pc + (s.test ? "" : "%")), el("b", null, s.test ? t("הציון שלך במבחן", "Your test grade") : s.right + "/" + n + t(" נכון", " correct")));
  c.firstChild.style.fontSize = "44px";
  if (s.wrong.length) { c.append(el("div", "sub", t("כדאי לחזור על:", "Worth reviewing:"))); const rv = el("div", "review"); s.wrong.slice(0, 20).forEach(w => { const d = el("div"); const a = el("span", null, w.q); a.dir = "auto"; const b = el("b", "en", Array.isArray(w.a) ? w.a.join(" … ") : w.a); d.append(a, b); rv.append(d); }); c.append(rv); }
  const r = el("div", "row"); r.style.justifyContent = "center";
  const again = el("button", "btn red", "↻ " + t("עוד סבב", "Another round")); again.type = "button";
  again.onclick = () => { if (s.kind === "vocab") { const l = V.getList(s.list); if (l) startVocab(l, s.mode); } else { const L = G.lessons.find(x => x.id === s.lesson); startGrammar(L ? L.gen : [G.MIXED], s.title, s.qs.length, s.test); } };
  const back = el("button", "btn", t("סיום", "Done")); back.type = "button"; back.onclick = () => { S.sess = null; render(); };
  r.append(again, back); c.append(r); return c;
}

// ---------- GRAMMAR ----------
function renderGrammar(m){
  if (S.lesson) return renderLesson(m);
  const hero = el("div", "hero"); const h = el("h1"); h.innerHTML = t("כל ה<em>דקדוק</em> לבגרות", "All the <em>grammar</em> for the bagrut"); hero.append(h, el("p", null, t("הסבר קצר וברור לכל נושא, ואחריו תרגילים בלי סוף: כל פעם משפטים חדשים, עם הסבר למה התשובה נכונה.", "A short, clear explanation of each topic, then endless exercises: new sentences every time, with why the answer is right."))); m.append(hero);
  const mix = el("button", "btn red", "📝 " + t("מבחן מסכם על הכל (20 שאלות)", "A final test on everything (20 questions)")); mix.type = "button"; mix.onclick = () => { S.lesson = null; startGrammar([G.MIXED], t("מבחן דקדוק", "Grammar test"), 20, true); }; m.append(mix);
  const g = el("div", "grid"); g.style.marginTop = "16px";
  for (const L of G.lessons) { const b = el("button", "card les"); b.type = "button"; const best = S.prog.best[L.id]; b.append(el("div", "ic", L.icon), (() => { const d = el("div"); const h3 = el("h3"); h3.innerHTML = rich(pick(L.title)); d.append(h3, el("div", "m", best !== undefined ? (S.prog.lessons[L.id] ? "✓ " : "") + t("הכי טוב: ", "best: ") + best + "%" : t("עוד לא תרגלתם", "Not practised yet"))); return d; })()); b.onclick = () => { S.lesson = L.id; render(); scrollTo(0, 0); }; g.append(b); }
  m.append(g);
}
function renderLesson(m){
  const L = G.lessons.find(x => x.id === S.lesson);
  const box = el("div", "lesson");
  const back = el("button", "btn ghost sm", t("→ כל הנושאים", "← All topics")); back.type = "button"; back.style.alignSelf = "flex-start"; back.onclick = () => { S.lesson = null; render(); }; box.append(back);
  const h2 = el("h2"); h2.innerHTML = rich(pick(L.title)); box.append(el("div", "ic", L.icon), h2);
  box.firstChild.nextSibling.style.fontSize = "40px";
  const pr = el("div", "card prose"); pr.style.padding = "20px 22px"; pr.innerHTML = md(pick(L.body)); box.append(pr);
  // three example sentences made by the same rules as the exercises
  const ex = el("div", "card"); ex.style.cssText = "padding:16px 18px;display:flex;flex-direction:column;gap:8px"; ex.append(el("b", null, t("דוגמאות (כל פעם חדשות):", "Examples (new each time):")));
  for (let k = 0; k < 3; k++) { const e = L.gen[k % L.gen.length](); const line = el("div", "row"); const txt = e.full || (e.prompt.replace("___", Array.isArray(e.answer) ? e.answer[0] : String(e.answer).split("/")[0])); const s = el("span", "en", txt); s.style.cssText = "font:600 17px var(--serif)"; line.append(sayBtn(txt), s); ex.append(line); }
  box.append(ex);
  const r = el("div", "row");
  const go = el("button", "btn red", "✏️ " + t("לתרגל (10 תרגילים)", "Practise (10 exercises)")); go.type = "button"; go.onclick = () => startGrammar(L.gen, pick(L.title), 10);
  const tst = el("button", "btn", "📝 " + t("מבחן (20)", "Test (20)")); tst.type = "button"; tst.onclick = () => startGrammar(L.gen, pick(L.title), 20, true);
  r.append(go, tst); box.append(r);
  if (L.id === "verbs") { const v = el("button", "btn ghost", "🔤 " + t("לטבלת הפעלים", "To the verb table")); v.type = "button"; v.onclick = () => { S.tab = "verbs"; S.lesson = null; render(); }; r.append(v); }
  m.append(box);
}

// ---------- VERBS ----------
function renderVerbs(m){
  const hero = el("div", "hero"); const h = el("h1"); h.innerHTML = t("פעלים חריגים: <em>V1 V2 V3</em>", "Irregular verbs: <em>V1 V2 V3</em>"); hero.append(h, el("p", null, G.IRR.length + t(" הפעלים החשובים, עם תרגום והשמעה. פעלים רגילים פשוט מקבלים ed.", " key verbs, with meaning and sound. Regular verbs just add ed."))); m.append(hero);
  const r = el("div", "row"); r.style.marginBottom = "12px";
  const q1 = el("button", "btn red", "✏️ " + t("תרגול V2/V3", "Practise V2/V3")); q1.type = "button"; q1.onclick = () => { S.lesson = "verbs"; startGrammar([G.gen.exVerbForm, G.gen.exVerbChoice], t("פעלים חריגים", "Irregular verbs"), 15); };
  const q2 = el("button", "btn", "📝 " + t("מבחן פעלים (20)", "Verb test (20)")); q2.type = "button"; q2.onclick = () => { S.lesson = "verbs"; startGrammar([G.gen.exVerbForm], t("מבחן פעלים", "Verb test"), 20, true); };
  const sr = el("input", "inp"); sr.placeholder = "🔍 " + t("חיפוש (go, went, ללכת…)", "Search (go, went, ללכת…)"); sr.style.flex = "1"; sr.dir = "auto";
  r.append(q1, q2, sr); m.append(r);
  const w = el("div", "vtw"); const tb = el("table", "vt"); const hd = el("tr"); ["", "V1", "V2", "V3", t("תרגום", "Meaning")].forEach(x => hd.append(el("th", null, x))); tb.append(hd);
  const rows = G.IRR.map(v => { const tr = el("tr"); const s = el("td"); s.append(sayBtn(v.v1 + ", " + v.v2.replace("/", ", ") + ", " + v.v3.replace("/", ", "))); tr.append(s, el("td", "v1", v.v1), el("td", null, v.v2), el("td", null, v.v3), el("td", null, v.he)); tb.append(tr); return [tr, (v.v1 + " " + v.v2 + " " + v.v3 + " " + v.he).toLowerCase()]; });
  sr.oninput = () => { const k = sr.value.trim().toLowerCase(); rows.forEach(([tr, s]) => tr.hidden = !!k && !s.includes(k)); };
  w.append(tb); m.append(w);
}

// ---------- READER (snap a text, tap a word) ----------
function renderSnap(m){
  const hero = el("div", "hero"); const h = el("h1"); h.innerHTML = t("<em>מצלמים</em> טקסט, נוגעים במילה", "<em>Snap</em> a text, tap a word"); hero.append(h, el("p", null, t("צלמו קטע מהספר או מהמבחן, או הדביקו טקסט. נגיעה במילה מראה תרגום, הגייה והסבר, ואפשר להוסיף אותה לרשימה. (צריך אינטרנט לתרגום.)", "Photograph a passage from the book or the test, or paste text. Tapping a word shows its translation, pronunciation and meaning, and you can add it to a list. (Translation needs the internet.)"))); m.append(hero);
  const r = el("div", "row");
  const ph = el("button", "btn red", "📷 " + t("צילום טקסט", "Photo of text")); ph.type = "button"; ph.onclick = () => { S._photoFor = "reader"; $("#photo").click(); };
  r.append(ph); m.append(r);
  const ta = el("textarea", "paste"); ta.style.marginTop = "12px"; ta.placeholder = t("או הדביקו כאן טקסט באנגלית…", "Or paste English text here…"); ta.dir = "ltr"; ta.value = S.readerText || "";
  m.append(ta);
  const go = el("button", "btn ink", t("להציג לקריאה", "Show for reading")); go.type = "button"; go.style.marginTop = "10px"; go.onclick = () => { S.readerText = ta.value; render(); }; m.append(go);
  if (S.readerMsg) { const n = el("div", "muted", S.readerMsg); n.style.marginTop = "10px"; m.append(n); }
  if (S.readerText && S.readerText.trim()) {
    const rd = el("div", "card reader"); rd.style.marginTop = "16px";
    S.readerText.split(/(\s+)/).forEach(tok => { if (/^\s+$/.test(tok)) { rd.append(document.createTextNode(tok.includes("\n") ? "\n" : " ")); if (tok.includes("\n")) rd.append(el("br")); return; } const m2 = tok.match(/^([^A-Za-z']*)([A-Za-z][A-Za-z'’-]*)([^A-Za-z]*)$/); if (!m2) { rd.append(document.createTextNode(tok)); return; } rd.append(document.createTextNode(m2[1])); const w = el("span", "w", m2[2]); w.onclick = e => wordPop(w, m2[2]); rd.append(w, document.createTextNode(m2[3])); });
    m.append(rd);
    const r2 = el("div", "row"); r2.style.marginTop = "10px";
    const all = el("button", "btn", "🌐 " + t("תרגום כל הטקסט", "Translate the whole text")); all.type = "button";
    const out = el("div", "card prose"); out.hidden = true; out.style.cssText += ";padding:16px;margin-top:10px"; out.dir = "rtl";
    all.onclick = async () => { all.disabled = true; all.textContent = t("מתרגם…", "Translating…"); try { const chunks = S.readerText.match(/[^.!?]+[.!?]*\s*/g) || [S.readerText]; let buf = "", res = []; for (const c of chunks) { if ((buf + c).length > 450) { res.push(await V.translate(buf, "en", "he")); buf = ""; } buf += c; } if (buf.trim()) res.push(await V.translate(buf, "en", "he")); out.textContent = res.join(" "); out.hidden = false; } catch (e) { toast(t("התרגום לא הצליח (צריך אינטרנט)", "Translation failed (needs internet)")); } all.disabled = false; all.textContent = "🌐 " + t("תרגום כל הטקסט", "Translate the whole text"); };
    const sp = el("button", "btn", "🔊 " + t("להקריא", "Read aloud")); sp.type = "button"; sp.onclick = () => speak(S.readerText.slice(0, 3000));
    r2.append(all, sp); m.append(r2, out);
  }
}
async function readerFromFile(f){
  S.tab = "snap"; S.readerMsg = t("קורא את התמונה…", "Reading the photo…"); render();
  try { const text = await V.readFile(f, a => { S.readerMsg = t("קורא את התמונה… ", "Reading the photo… ") + a + "%"; const n = document.querySelector("main .muted"); if (n) n.textContent = S.readerMsg; }); S.readerText = text.replace(/[֐-׿]+/g, "").replace(/[ \t]+/g, " ").trim(); S.readerMsg = t("✓ נקרא. נגעו במילה כדי לתרגם.", "✓ Read. Tap a word to translate it."); }
  catch (e) { S.readerMsg = t("לא הצלחתי לקרוא את התמונה. נסו שוב (צריך אינטרנט).", "Couldn't read the photo. Try again (needs internet)."); }
  render();
}
const trCache = {};
async function wordPop(span, word){
  document.querySelectorAll(".pop").forEach(x => x.remove()); document.querySelectorAll(".reader .w.sel").forEach(x => x.classList.remove("sel")); span.classList.add("sel");
  const p = el("div", "card pop"); const hd = el("div", "row"); hd.append(el("div", "hw", word), sayBtn(word)); const x = el("button", "btn ghost sm", "✕"); x.type = "button"; x.style.marginInlineStart = "auto"; x.onclick = () => { p.remove(); span.classList.remove("sel"); }; hd.append(x); p.append(hd);
  const ph = el("div", "ph"), tr = el("div", "tr", "…"), df = el("div", "df"); p.append(ph, tr, df);
  const lists = V.all();
  const addRow = el("div", "row"); const sel = el("select", "inp"); lists.forEach(l => { const o = el("option", null, l.name); o.value = l.id; sel.append(o); }); const o2 = el("option", null, t("+ רשימה חדשה: מהקורא", "+ New list: from the reader")); o2.value = "_new"; sel.append(o2);
  const add = el("button", "btn red sm", "➕ " + t("לרשימה", "To a list")); add.type = "button";
  add.onclick = () => { let l = sel.value === "_new" ? V.newList(t("מילים מהקורא", "Words from the reader"), []) : V.getList(sel.value); if (!l) return; l.words.push({ en: word.toLowerCase(), he: tr.textContent === "…" ? "" : tr.textContent, pos: "", box: 0, right: 0, wrong: 0, last: 0 }); V.putList(l); toast(t("נוסף ל-", "Added to ") + l.name); p.remove(); };
  addRow.append(sel, add); p.append(addRow);
  document.body.append(p);
  const r = span.getBoundingClientRect(); const top = r.bottom + 8 + 260 > innerHeight ? Math.max(8, r.top - 268) : r.bottom + 8; p.style.top = top + "px"; p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + "px";
  speak(word);
  const key = word.toLowerCase();
  try { tr.textContent = trCache[key] || (trCache[key] = await V.translate(key, "en", "he")); } catch (e) { tr.textContent = t("(אין תרגום – צריך אינטרנט)", "(no translation – needs internet)"); }
  try { const d = await V.define(key); if (d) { ph.textContent = [d.phonetic, d.pos].filter(Boolean).join(" · "); df.textContent = d.def + (d.example ? " — \"" + d.example + "\"" : ""); } } catch (e) {}
}
addEventListener("click", e => { const p = document.querySelector(".pop"); if (p && !p.contains(e.target) && !e.target.classList.contains("w")) { p.remove(); document.querySelectorAll(".reader .w.sel").forEach(x => x.classList.remove("sel")); } });

// ---------- ME ----------
function renderMe(m){
  const hero = el("div", "hero"); hero.append(el("h1", null, t("ההתקדמות שלי", "My progress"))); m.append(hero);
  const lists = V.all(); const words = lists.reduce((a, l) => a + l.words.length, 0); const known = lists.reduce((a, l) => a + l.words.filter(w => w.box >= 4).length, 0);
  const st = el("div", "stats");
  for (const [v, lb] of [[S.prog.xp, "XP"], [streak() + " 🔥", t("ימים ברצף", "day streak")], [known + "/" + words, t("מילים שאתם יודעים", "words you know")], [Object.keys(S.prog.lessons).length + "/" + G.lessons.length, t("נושאי דקדוק", "grammar topics")]]) { const c = el("div", "card stat"); c.append(el("b", null, String(v)), el("span", null, lb)); st.append(c); }
  m.append(st);
  const set = el("div", "card"); set.style.cssText = "margin-top:14px;padding:18px;display:flex;flex-direction:column;gap:14px";
  const row = (label, opts, cur, fn) => { const r = el("div", "row"); r.append(el("b", null, label)); const s = el("div", "seg"); s.dir = "ltr"; opts.forEach(([k, lb]) => { const b = el("button", cur === k ? "on" : "", lb); b.type = "button"; b.onclick = () => fn(k); s.append(b); }); r.append(s); return r; };
  set.append(row(t("שפת האפליקציה", "App language"), [["he", "עברית"], ["en", "English"]], S.ui, setUi));
  set.append(row(t("מבטא", "Accent"), [["us", "🇺🇸 US"], ["uk", "🇬🇧 UK"]], S.voice, k => { S.voice = k; store.set("voice", k); speak("Hello! This is how I sound."); render(); }));
  set.append(row(t("מהירות דיבור", "Speaking speed"), [[0.7, t("איטי", "Slow")], [0.9, t("רגיל", "Normal")], [1.1, t("מהיר", "Fast")]], S.rate, k => { S.rate = k; store.set("rate", k); speak("This is the speed."); render(); }));
  if (window.EnglishSnapAndroid) { const r = el("div", "row"); let v = ""; try { v = EnglishSnapAndroid.version(); } catch (e) {} r.append(el("b", null, t("גרסה ", "Version ") + v)); const up = el("button", "btn sm", t("בדיקת עדכונים", "Check for updates")); up.type = "button"; up.onclick = () => { try { EnglishSnapAndroid.checkUpdate(); } catch (e) {} }; r.append(up); set.append(r); }
  else { const dl = el("a", "btn red", "📲 " + t("להורדת האפליקציה לאנדרואיד", "Get the Android app")); dl.href = "https://github.com/Math-Snap/math-snap.github.io/releases/latest/download/EnglishSnap.apk"; dl.style.alignSelf = "flex-start"; set.append(dl); }
  const about = el("p", "muted", t("הרשימות וההתקדמות נשמרות במכשיר שלכם. תרגום והסבר של מילים עובדים דרך שירותי תרגום ומילון חינמיים ברשת (נשלחת רק המילה). מאותם יוצרים של Math Snap ו-Code Snap.", "Your lists and progress are kept on your device. Word translation and meanings use free online translation and dictionary services (only the word is sent). From the makers of Math Snap and Code Snap."));
  about.style.cssText = "margin:0;font-size:13.5px"; set.append(about);
  m.append(set);
}

// ---------- render ----------
function render(){
  document.querySelectorAll(".pop").forEach(x => x.remove());
  rail(); const m = $("#main"); m.innerHTML = "";
  if (S.sess) return renderSession(m);
  if (S.tab === "words") renderWords(m); else if (S.tab === "grammar") renderGrammar(m); else if (S.tab === "verbs") renderVerbs(m); else if (S.tab === "snap") renderSnap(m); else renderMe(m);
}
function back(){
  if (document.querySelector(".pop")) { document.querySelectorAll(".pop").forEach(x => x.remove()); return true; }
  if (S.sess) { S.sess = null; render(); return true; }
  if (S.imp) { S.imp = null; render(); return true; }
  if (S.list) { S.list = null; render(); return true; }
  if (S.lesson) { S.lesson = null; render(); return true; }
  if (S.tab !== "words") { S.tab = "words"; render(); return true; }
  return false;
}
window.EnglishSnap = { S, render, back, importText: txt => { S.tab = "words"; S.imp = { stage: "review", name: "Test", pairs: V.parsePairs(txt), text: txt }; render(); } };
render();
})();
