/* English Snap vocabulary: reads word lists from files (PDF, Word, Excel, text, photos), finds the
   English–Hebrew pairs, keeps the lists, and decides which words to practise (spaced repetition). */
(function(root){
"use strict";

// ---------- reading files ----------
const CDN = {
  pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  pdfWorker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  mammoth: "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js",
  xlsx: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  tess: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js",
};
const loaded = {};
function load(src){ return loaded[src] || (loaded[src] = new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; no(new Error("load " + src)); }; document.head.append(s); })); }

async function readFile(file, onStep){
  const name = (file.name || "").toLowerCase(), type = file.type || "";
  if (/\.(txt|csv|tsv|md)$/.test(name) || /^text\//.test(type)) return await file.text();
  if (/\.pdf$/.test(name) || type === "application/pdf") return await readPdf(file, onStep);
  if (/\.docx$/.test(name)) { await load(CDN.mammoth); const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return r.value; }
  if (/\.(xlsx|xls|ods)$/.test(name)) { await load(CDN.xlsx); const wb = window.XLSX.read(await file.arrayBuffer()); return wb.SheetNames.map(n => window.XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1 }).map(r => r.filter(c => c !== undefined && c !== null && String(c).trim()).join(" | ")).join("\n")).join("\n"); }
  if (/^image\//.test(type) || /\.(png|jpe?g|webp|heic)$/.test(name)) return await readImage(file, onStep);
  if (/\.doc$/.test(name)) throw new Error("old-doc");
  return await file.text();
}
async function readPdf(file, onStep){
  await load(CDN.pdf); const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 60); p++) {
    if (onStep) onStep(p, pdf.numPages);
    const page = await pdf.getPage(p); const tc = await page.getTextContent();
    // group the pieces of text into lines by their height on the page, then left to right
    const rows = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || 10;
      let row = rows.find(r => Math.abs(r.y - y) < h * 0.45);
      if (!row) { row = { y, items: [] }; rows.push(row); }
      row.items.push({ x, w: it.width || 0, s: it.str, h });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) { r.items.sort((a, b) => a.x - b.x); let line = "", end = null; for (const it of r.items) { if (end !== null && it.x - end > it.h * 0.25) line += "   "; else if (end !== null) line += ""; line += it.s; end = it.x + it.w; } lines.push(line); }
  }
  return fixHebrewOrder(lines.join("\n"));
}
// Many PDFs give Hebrew letters in reverse order. Final letters (ם ן ץ ף ך) tell: they belong at the END of a word.
function fixHebrewOrder(text){
  const words = text.match(/[א-ת]{2,}/g) || [];
  let start = 0, end = 0; for (const w of words) { if (/^[ךםןףץ]/.test(w)) start++; if (/[ךםןףץ]$/.test(w)) end++; }
  if (start <= end || start < 2) return text;
  return text.replace(/[֐-׿][֐-׿\s'"׳״\-]*[֐-׿]|[֐-׿]/g, run => run.split("").reverse().join(""));
}
async function readImage(file, onStep){
  await load(CDN.tess);
  const w = await window.Tesseract.createWorker(["eng", "heb"], 1, { logger: m => { if (onStep && m.status === "recognizing text") onStep(Math.round(m.progress * 100), 100); } });
  const { data } = await w.recognize(file); await w.terminate();
  return data.text || "";
}

// ---------- finding the pairs ----------
const isL = c => /[A-Za-z]/.test(c), isH = c => /[א-ת]/.test(c);
const HEADER = /^(words?|vocabulary|translation|english|hebrew|unit\s*\d*|lesson\s*\d*|page\s*\d*|list\s*\d*|מילה|מילים|תרגום|פירוש|אנגלית|עברית|רשימת מילים|יחידה\s*\d*)$/i;
function runs(line){
  // split a line into English and Hebrew stretches; spaces and marks stick to the stretch they're in
  const out = []; let cur = null;
  for (const ch of line) {
    const k = isL(ch) ? "L" : isH(ch) ? "H" : "N";
    if (k === "N") { if (cur) cur.s += ch; continue; }
    if (!cur || cur.k !== k) { cur = { k, s: ch }; out.push(cur); } else cur.s += ch;
  }
  // a separator like - : = | between two stretches belongs to neither
  return out.map(r => ({ k: r.k, s: clean(r.s) })).filter(r => r.s);
}
function clean(s){
  return s.replace(/\s{2,}/g, " ").replace(/^[\s\-–—:=|,;.•*·]+|[\s\-–—:=|,;•*·]+$/g, "").replace(/\s*\d+\s*$/, "").trim();
}
function splitPos(en){
  const pre = en.match(/^\(?(n|v|adj|adv|prep|conj|pron)\.?\)\s*(.+)$/i);
  if (pre) return { en: pre[2].trim(), pos: pre[1].toLowerCase() };
  const m = en.match(/^(.*?)\s*\((n|v|adj|adv|prep|conj|phr\.?\s*v|pron|n\.|v\.|adj\.|adv\.)\.?\)\s*$/i);
  return m ? { en: m[1].trim(), pos: m[2].replace(/\./g, "").toLowerCase() } : { en, pos: "" };
}
function parsePairs(text){
  const lines = String(text || "").replace(/\r/g, "").split("\n").map(l => l.replace(/^\s*(\(?\d{1,3}[.)\-]|[•*●▪■◦‣\-–])\s+/, "").trim()).filter(Boolean);
  const pairs = []; const seen = new Set(); let pendingEn = null, pendingHe = null;
  const add = (en, he) => {
    const p = splitPos(en.replace(/\s*[-–:=]\s*$/, "").trim()); let e = p.en, h = (he || "").trim();
    if (!e || e.length > 70 || h.length > 90 || HEADER.test(e) || (h && HEADER.test(h))) return;
    if (/^(unit|lesson|chapter|page|part|list|module|week|test|quiz)\b.*\d/i.test(e)) return;   // "Unit 5 – Environment" is a title
    if (/\|/.test(e) && e.split("|").every(x => HEADER.test(x.trim()) || /^(meaning|definition)$/i.test(x.trim()))) return;
    e = e.replace(/\s*\|\s*$/, "").replace(/^\s*\|\s*/, "");
    if (!/[a-z]/i.test(e) || /^[a-z]$/i.test(e)) return;
    if (e.split(/\s+/).length > 8) return;              // a whole sentence, not a word
    const k = e.toLowerCase(); if (seen.has(k)) { if (h) { const old = pairs.find(x => x.en.toLowerCase() === k); if (old && !old.he) old.he = h; } return; }
    seen.add(k); pairs.push({ en: e, he: h, pos: p.pos });
  };
  for (const line of lines) {
    const rs = runs(line);
    if (!rs.length) continue;
    if (rs.length === 1) {
      // a line with only English or only Hebrew: pair it with the line next to it (word lists in two columns, or a table)
      if (rs[0].k === "L") { if (pendingHe) { add(rs[0].s, pendingHe); pendingHe = null; } else { if (pendingEn) add(pendingEn, ""); pendingEn = rs[0].s; } }
      else { if (pendingEn) { add(pendingEn, rs[0].s); pendingEn = null; } else pendingHe = rs[0].s; }
      continue;
    }
    if (pendingEn) { add(pendingEn, ""); pendingEn = null; } pendingHe = null;
    // English–Hebrew–English–Hebrew… in one line: pair them in order
    for (let i = 0; i < rs.length; i++) {
      const a = rs[i], b = rs[i + 1];
      if (b && a.k !== b.k) { add(a.k === "L" ? a.s : b.s, a.k === "H" ? a.s : b.s); i++; }
      else if (a.k === "L") add(a.s, "");
    }
  }
  if (pendingEn) add(pendingEn, "");
  return pairs;
}

// ---------- lists and practice ----------
const KEY = "es.lists";
const store = { all(){ try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }, save(l){ try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} } };
function newList(name, pairs){
  const l = { id: "l" + Date.now().toString(36), name: name || "My words", created: Date.now(), words: pairs.map(p => ({ en: p.en, he: p.he || "", pos: p.pos || "", box: 0, right: 0, wrong: 0, last: 0 })) };
  const all = store.all(); all.unshift(l); store.save(all); return l;
}
function getList(id){ return store.all().find(l => l.id === id) || null; }
function putList(l){ const all = store.all(); const i = all.findIndex(x => x.id === l.id); if (i >= 0) all[i] = l; else all.unshift(l); store.save(all); }
function delList(id){ store.save(store.all().filter(l => l.id !== id)); }
const mastery = l => l.words.length ? Math.round(l.words.reduce((a, w) => a + Math.min(5, w.box), 0) / (l.words.length * 5) * 100) : 0;
function mark(l, idx, ok){ const w = l.words[idx]; if (!w) return; if (ok) { w.box = Math.min(5, w.box + 1); w.right++; } else { w.box = 0; w.wrong++; } w.last = Date.now(); }
/** which words to practise now: the least known first, a little random so it doesn't repeat the same order */
function pick(l, n, onlyIdx){
  let idx = onlyIdx || l.words.map((_, i) => i);
  idx = idx.map(i => ({ i, k: l.words[i].box * 10 + Math.random() * 6 - (Date.now() - (l.words[i].last || 0)) / 8.64e7 }));
  idx.sort((a, b) => a.k - b.k);
  return idx.slice(0, n).map(x => x.i);
}

// ---------- online helpers (need internet): translation and dictionary ----------
async function translate(text, from, to){
  const r = await fetch("https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=" + from + "|" + to);
  const j = await r.json(); const t = j && j.responseData && j.responseData.translatedText;
  if (!t || /MYMEMORY WARNING|QUERY LENGTH/i.test(t)) throw new Error("translate");
  return t;
}
async function define(word){
  const r = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(word.toLowerCase()));
  if (!r.ok) return null; const j = await r.json(); const e = j && j[0]; if (!e) return null;
  const m = (e.meanings || [])[0] || {}; const d = (m.definitions || [])[0] || {};
  return { phonetic: e.phonetic || ((e.phonetics || []).find(p => p.text) || {}).text || "", pos: m.partOfSpeech || "", def: d.definition || "", example: d.example || "" };
}

const api = { readFile, parsePairs, fixHebrewOrder, newList, getList, putList, delList, all: store.all, mastery, mark, pick, translate, define };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Vocab = api;
})(typeof window !== "undefined" ? window : globalThis);
