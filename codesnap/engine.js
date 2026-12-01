/* Code Snap engine: runs the Java and C# taught for the Israeli computer science bagrut, step by step.
   It records every step (line, variables, output, conditions, calls, memory), so the app can show an exact
   trace table, explain each line, draw arrays / lists / trees, and go back and forth in time.
   No server and no AI: the program really runs here, so every answer is the true answer. */
(function(root){
"use strict";

// ---------- errors ----------
class CSError extends Error {
  constructor(kind, line, he, en){ super(en); this.kind = kind; this.line = line; this.he = he; this.en = en; }
}
const perr = (line, he, en) => new CSError("syntax", line, he, en);
const rerr = (line, he, en) => new CSError("runtime", line, he, en);

// ---------- values ----------
let IDS = 0;
class D { constructor(v){ this.v = v; } }                      // double
class Ch { constructor(c){ this.c = c; } }                     // char (its code)
class Arr { constructor(et, a){ this.et = et; this.a = a; this.id = ++IDS; } }
class Obj { constructor(cls){ this.cls = cls; this.f = Object.create(null); this.id = ++IDS; } }

// ---------- lexer ----------
const KW = new Set(("abstract boolean bool break byte case catch char class const continue default do double else extends final finally " +
  "float for foreach if implements import instanceof int interface long namespace new null override package private protected " +
  "public readonly return sealed short static string super switch this throw true try using var virtual void while false").split(" "));
// soft words: names in Java, words in C# (in, is, base, out, params) — the parser checks them by spelling
const SOFT = new Set(["in", "is", "base", "out", "params", "throws", "get", "set"]);
const PRIM = new Set(["int", "long", "short", "byte", "double", "float", "boolean", "bool", "char", "string", "var", "void", "decimal"]);
const OPS = [">>>=", "<<=", ">>=", ">>>", "...", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "==", "!=", "<=", ">=", "&&", "||", "->", "=>", "<<", "??",
  "+", "-", "*", "/", "%", "=", "<", ">", "!", "~", "?", ":", ".", ",", ";", "(", ")", "{", "}", "[", "]", "&", "|", "^", "@"];

function lex(src){
  const T = []; let i = 0, line = 1; const n = src.length;
  const push = (t, v, s, extra) => { const o = { t, v, line, s, e: i }; if (extra) Object.assign(o, extra); T.push(o); };
  while (i < n) {
    const c = src[i];
    if (c === "\n") { line++; i++; continue; }
    if (c === " " || c === "\t" || c === "\r" || c === " " || c === "‏" || c === "‎") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { i += 2; while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; } i += 2; continue; }
    const s = i;
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
      let num = "", dbl = false;
      if (c === "0" && /[xX]/.test(src[i + 1] || "")) { i += 2; while (/[0-9a-fA-F_]/.test(src[i] || "")) num += src[i++]; push("num", parseInt(num.replace(/_/g, ""), 16), s, { dbl: false }); if (/[lL]/.test(src[i] || "")) i++; continue; }
      while (/[0-9_]/.test(src[i] || "")) num += src[i++];
      if (src[i] === "." && /[0-9]/.test(src[i + 1] || "")) { dbl = true; num += src[i++]; while (/[0-9_]/.test(src[i] || "")) num += src[i++]; }
      else if (src[i] === "." && !/[a-zA-Z_]/.test(src[i + 1] || "")) { dbl = true; i++; }
      if (/[eE]/.test(src[i] || "") && /[-+0-9]/.test(src[i + 1] || "")) { dbl = true; num += src[i++]; if (/[-+]/.test(src[i])) num += src[i++]; while (/[0-9]/.test(src[i] || "")) num += src[i++]; }
      let lng = false;
      if (/[fFdDmM]/.test(src[i] || "")) { dbl = true; i++; } else if (/[lL]/.test(src[i] || "")) { lng = true; i++; }
      push("num", Number(num.replace(/_/g, "")), s, { dbl, lng });
      continue;
    }
    if (/[A-Za-z_À-￿]/.test(c) && !/[֐-׿]/.test(c) || c === "$" && src[i + 1] !== '"') {
      let w = ""; while (i < n && /[A-Za-z0-9_$]/.test(src[i])) w += src[i++];
      push(KW.has(w) ? "kw" : "id", w, s); continue;
    }
    if (/[֐-׿]/.test(c)) throw perr(line, "יש אותיות בעברית בתוך הקוד (לא בתוך מרכאות). שמות משתנים כותבים באנגלית.", "There are Hebrew letters in the code (outside quotes). Variable names are written in English.");
    if (c === '"' || (c === "@" && src[i + 1] === '"') || (c === "$" && src[i + 1] === '"') || (c === "$" && src[i + 1] === "@" && src[i + 2] === '"')) {
      let interp = false, verbatim = false;
      if (c === "$") { interp = true; i++; if (src[i] === "@") { verbatim = true; i++; } }
      else if (c === "@") { verbatim = true; i++; }
      i++; let str = ""; const parts = []; let depth = 0, code = "", codeLine = line;
      while (true) {
        if (i >= n || (src[i] === "\n" && !verbatim)) throw perr(line, "מחרוזת לא נסגרה: חסר \" בסוף.", 'A string was not closed: a " is missing at the end.');
        let ch = src[i];
        if (interp && depth > 0) {
          if (ch === "{") depth++;
          if (ch === "}") { depth--; if (depth === 0) { parts.push({ code, line: codeLine }); code = ""; i++; continue; } }
          if (ch === '"') { // a string inside {...}
            code += ch; i++; while (i < n && src[i] !== '"') { if (src[i] === "\\") code += src[i++]; code += src[i++]; } code += '"'; i++; continue;
          }
          code += ch; i++; continue;
        }
        if (ch === '"') { if (verbatim && src[i + 1] === '"') { str += '"'; i += 2; continue; } i++; break; }
        if (interp && ch === "{") { if (src[i + 1] === "{") { str += "{"; i += 2; continue; } if (str) parts.push({ s: str }); str = ""; depth = 1; codeLine = line; i++; continue; }
        if (interp && ch === "}" && src[i + 1] === "}") { str += "}"; i += 2; continue; }
        if (ch === "\\" && !verbatim) { i++; const e = src[i++]; str += e === "n" ? "\n" : e === "t" ? "\t" : e === "r" ? "\r" : e === "0" ? "\0" : e === "u" ? String.fromCharCode(parseInt(src.substr(i, 4), 16)) + ((i += 4), "") : e; continue; }
        if (ch === "\n") line++;
        str += ch; i++;
      }
      if (interp) { if (str) parts.push({ s: str }); push("istr", parts, s); } else push("str", str, s);
      continue;
    }
    if (c === "'") {
      i++; let ch = src[i++];
      if (ch === "\\") { const e = src[i++]; ch = e === "n" ? "\n" : e === "t" ? "\t" : e === "0" ? "\0" : e === "r" ? "\r" : e === "u" ? String.fromCharCode(parseInt(src.substr(i, 4), 16)) + ((i += 4), "") : e; }
      if (src[i] !== "'") throw perr(line, "תו (char) כותבים בין גרשיים, תו אחד בלבד, למשל 'a'.", "A char is written between single quotes, one character only, like 'a'.");
      i++; push("chr", ch.charCodeAt(0), s); continue;
    }
    const op = OPS.find(o => src.startsWith(o, i));
    if (!op) throw perr(line, "תו לא מוכר בקוד: " + c, "Unknown character in the code: " + c);
    i += op.length; push("op", op, s);
  }
  T.push({ t: "eof", v: "", line, s: n, e: n });
  return T;
}

// ---------- parser ----------
function parse(src, lang){
  const T = lex(src); let p = 0;
  const peek = (k = 0) => T[Math.min(p + k, T.length - 1)];
  const at = (v, k = 0) => { const t = peek(k); return (t.t === "op" || t.t === "kw" || (t.t === "id" && SOFT.has(v))) && t.v === v; };
  const atId = (k = 0) => peek(k).t === "id";
  const next = () => T[p++];
  const prevLine = () => T[Math.max(0, p - 1)].line;
  function expect(v){
    if (at(v)) return next();
    const t = peek(), where = t.t === "eof" ? prevLine() : t.line;
    if (v === ";") throw perr(prevLine(), "חסר ; (נקודה-פסיק) בסוף השורה.", "A ; (semicolon) is missing at the end of the line.");
    if (v === ")") throw perr(where, "חסר סוגר ) .", "A closing ) is missing.");
    if (v === "}") throw perr(where, "חסר סוגר מסולסל } .", "A closing } is missing.");
    if (v === "]") throw perr(where, "חסר סוגר ] .", "A closing ] is missing.");
    throw perr(where, "ציפיתי ל-" + v + " ומצאתי " + (t.v || "סוף הקוד") + ".", "Expected " + v + " but found " + (t.v || "the end of the code") + ".");
  }
  function ident(){
    const t = peek();
    if (t.t === "id" || (t.t === "kw" && (t.v === "string" || t.v === "var"))) { p++; return t.v; }
    throw perr(t.line, "ציפיתי לשם (של משתנה, פעולה או מחלקה) ומצאתי " + (t.v || "סוף הקוד") + ".", "Expected a name (of a variable, method or class) but found " + (t.v || "the end of the code") + ".");
  }
  const src2 = (a, b) => src.slice(T[a].s, T[b - 1] ? T[b - 1].e : T[a].e).trim();
  const MODS = new Set(["public", "private", "protected", "static", "final", "abstract", "readonly", "const", "override", "virtual", "sealed"]);
  function mods(){ const m = new Set(); while (peek().t === "kw" && MODS.has(peek().v)) m.add(next().v); return m; }

  // types: int, String, Node<Integer>, int[], int[][], List<string>
  function tryType(){
    const s = p; const t = peek();
    let name;
    if (t.t === "kw" && PRIM.has(t.v)) { name = next().v; }
    else if (t.t === "id") { name = next().v; while (at(".") && atId(1)) { next(); name = next().v; } }
    else return null;
    let gen = null;
    if (at("<")) {
      const g = p; next(); gen = [];
      while (true) { const ty = tryType(); if (!ty) { p = g; gen = null; break; } gen.push(ty); if (at(",")) { next(); continue; } if (at(">")) { next(); break; } if (at(">>")) { T[p] = Object.assign({}, T[p], { v: ">" }); break; } p = g; gen = null; break; }
      if (gen === null && p === g) { /* not generic, e.g. a < b */ }
    }
    if (at("?") && (atId(1) || at(">", 1) || at(",", 1))) next(); // C# nullable int?
    let dims = 0;
    while (at("[") && at("]", 1)) { next(); next(); dims++; }
    return { n: normType(name), gen, dims, s };
  }
  function normType(n){ return n === "Integer" ? "int" : n === "Double" ? "double" : n === "Boolean" || n === "bool" ? "boolean" : n === "Character" ? "char" : n === "string" || n === "String" ? "String" : n === "float" || n === "decimal" ? "double" : n === "short" || n === "byte" ? "int" : n; }
  function isDeclHere(){
    const s = p; const t = peek();
    if (!(t.t === "id" || (t.t === "kw" && PRIM.has(t.v)))) return false;
    if (t.t === "kw" && t.v === "var" && atId(1)) return true;
    const ty = tryType(); if (!ty) { p = s; return false; }
    const ok = (atId() || (peek().t === "kw" && peek().v === "var")) && (at("=", 1) || at(";", 1) || at(",", 1) || at(":", 1) || at("in", 1) || at("[", 1));
    p = s; return ok;
  }

  // ---- program ----
  const classes = [];
  function program(){
    while (at("using") || at("import") || at("package")) { while (!at(";") && peek().t !== "eof") next(); expect(";"); }
    const hasClass = T.some(t => t.t === "kw" && (t.v === "class" || t.v === "interface"));
    if (!hasClass) return snippet();
    while (peek().t !== "eof") {
      if (at("namespace")) { next(); ident(); while (at(".")) { next(); ident(); } if (at(";")) { next(); continue; } expect("{"); continue; }
      if (at("}")) { next(); continue; }
      if (at("using") || at("import")) { while (!at(";")) next(); next(); continue; }
      const m = mods();
      if (at("class") || at("interface")) { classDecl(m); continue; }
      const t = peek(); throw perr(t.line, "כאן צריכה להיות הגדרה של מחלקה (class).", "A class definition (class) should be here.");
    }
    return finish();
  }
  function snippet(){
    // code without a class: methods and statements, run as if inside main
    const cls = { name: "Program", base: null, fields: [], methods: Object.create(null), line: 1, synthetic: true };
    const body = []; const startLine = peek().line;
    while (peek().t !== "eof") {
      const s = p; const m = mods(); const ty = tryType();
      if (ty && atId() && at("(", 1)) { const name = ident(); addMethod(cls, methodRest(name, ty, m.has("static") || true, peek().line, false)); continue; }
      p = s; body.push(statement());
    }
    addMethod(cls, { name: "main", params: [], ret: { n: "void", dims: 0 }, body: { k: "block", body, line: startLine, end: prevLine() }, isStatic: true, line: startLine });
    classes.push(cls);
    return finish();
  }
  function addMethod(cls, m){ (cls.methods[m.name] = cls.methods[m.name] || []).push(m); m.cls = cls.name; }
  function classDecl(m){
    const line = next().line; const name = ident(); let base = null;
    if (at("<")) { while (!at(">")) next(); next(); }
    if (at("extends") || at(":")) { next(); base = ident(); if (at("<")) { while (!at(">")) next(); next(); } while (at(",")) { next(); ident(); } }
    if (at("implements")) { next(); ident(); while (at(",")) { next(); ident(); } }
    const cls = { name, base, fields: [], methods: Object.create(null), line, isAbstract: m.has("abstract") };
    expect("{");
    while (!at("}")) {
      if (peek().t === "eof") throw perr(prevLine(), "חסר סוגר מסולסל } בסוף המחלקה " + name + ".", "A closing } is missing at the end of the class " + name + ".");
      const mm = mods(); const ln = peek().line;
      if (at("class")) { classDecl(mm); continue; }
      if (atId() && peek().v === name && at("(", 1)) { next(); addMethod(cls, methodRest(name, null, false, ln, true)); continue; }
      const ty = tryType(); if (!ty) throw perr(ln, "לא הבנתי את השורה הזו בתוך המחלקה.", "I didn't understand this line inside the class.");
      const fname = ident();
      if (at("(")) { addMethod(cls, methodRest(fname, ty, mm.has("static") || mm.has("const"), ln, false, mm.has("abstract"))); continue; }
      if (at("{")) { // C# property { get; set; }
        next(); let depth = 1; while (depth) { if (at("{")) depth++; if (at("}")) depth--; next(); }
        cls.fields.push({ name: fname, type: ty, init: null, isStatic: mm.has("static"), line: ln });
        if (at("=")) { next(); cls.fields[cls.fields.length - 1].init = expr(); expect(";"); }
        continue;
      }
      let f = { name: fname, type: ty, init: null, isStatic: mm.has("static") || mm.has("const"), line: ln };
      while (true) {
        let dims = 0; while (at("[")) { next(); expect("]"); dims++; }
        if (dims) f.type = Object.assign({}, f.type, { dims: f.type.dims + dims });
        if (at("=")) { next(); f.init = at("{") ? arrInit() : expr(); }
        cls.fields.push(f);
        if (at(",")) { next(); f = { name: ident(), type: ty, init: null, isStatic: f.isStatic, line: ln }; continue; }
        break;
      }
      expect(";");
    }
    next(); classes.push(cls);
  }
  function methodRest(name, ret, isStatic, line, isCtor, isAbstract){
    expect("(");
    const params = [];
    while (!at(")")) {
      mods(); if (at("params") ) next();
      const ty = tryType(); if (!ty) throw perr(peek().line, "בפרמטר צריך לכתוב סוג ושם, למשל int n.", "A parameter needs a type and a name, like int n.");
      const pn = ident(); let dims = 0; while (at("[")) { next(); expect("]"); dims++; }
      params.push({ type: dims ? Object.assign({}, ty, { dims: ty.dims + dims }) : ty, name: pn });
      if (at(",")) next(); else break;
    }
    expect(")");
    if (at("throws")) { next(); ident(); while (at(",")) { next(); ident(); } }
    let superCall = null;
    if (isCtor && at(":")) { next(); const which = next().v; expect("("); const args = argsList(); superCall = { which, args, line }; }
    if (at(";")) { next(); return { name, params, ret, body: null, isStatic, line, isCtor, isAbstract: true }; }
    if (at("=>")) { next(); const e = expr(); expect(";"); return { name, params, ret, body: { k: "block", line, body: [ret && ret.n === "void" ? { k: "expr", e, line } : { k: "ret", e, line }] }, isStatic, line, isCtor }; }
    const body = block();
    return { name, params, ret, body, isStatic, line, isCtor, superCall };
  }
  function finish(){
    if (!classes.length) throw perr(1, "לא מצאתי קוד להריץ.", "I didn't find code to run.");
    let main = null;
    for (const c of classes) { const m = c.methods.main || c.methods.Main; if (m && m.some(x => x.isStatic)) { main = c; break; } }
    if (!main) {
      // no main: run the first static method with no parameters, or say what's missing
      throw perr(classes[0].line, lang === "cs" ? "חסרה פעולה ראשית: static void Main()" : "חסרה פעולה ראשית: public static void main(String[] args)",
        lang === "cs" ? "The main method is missing: static void Main()" : "The main method is missing: public static void main(String[] args)");
    }
    return { classes, main: main.name };
  }

  // ---- statements ----
  function block(){ const line = expect("{").line; const body = []; while (!at("}")) { if (peek().t === "eof") throw perr(prevLine(), "חסר סוגר מסולסל } .", "A closing } is missing."); body.push(statement()); } const end = next().line; return { k: "block", body, line, end }; }
  function statement(){
    const t = peek(), line = t.line, s0 = p;
    const done = n => { n.line = n.line || line; n.src = src2(s0, p); return n; };
    if (at("{")) return block();
    if (at(";")) { next(); return { k: "empty", line }; }
    if (at("if")) { next(); expect("("); const c = expr(); expect(")"); const th = statement(); let el = null; if (at("else")) { next(); el = statement(); } return { k: "if", c, t: th, e: el, line, src: src2(s0, s0 + 1) + " (" + c.src + ")" }; }
    if (at("while")) { next(); expect("("); const c = expr(); expect(")"); const b = statement(); return { k: "while", c, b, line, src: "while (" + c.src + ")" }; }
    if (at("do")) { next(); const b = statement(); const wl = peek().line; if (!at("while")) throw perr(wl, "אחרי do { ... } צריך לבוא while (תנאי);", "After do { ... } there must be while (condition);"); next(); expect("("); const c = expr(); expect(")"); expect(";"); return { k: "do", b, c, line, cline: wl, src: "do ... while (" + c.src + ")" }; }
    if (at("for") || at("foreach")) {
      const isFe = next().v === "foreach"; expect("(");
      // foreach: for (int x : arr) / foreach (int x in arr)
      const sv = p; mods(); const ty = (at("var") ? (next(), { n: "var", dims: 0 }) : tryType());
      if (ty && atId() && (at(":", 1) || at("in", 1))) { const name = ident(); next(); const e = expr(); expect(")"); const b = statement(); return { k: "foreach", type: ty, name, e, b, line, src: (isFe ? "foreach" : "for") + " (" + name + (isFe ? " in " : " : ") + e.src + ")" }; }
      p = sv;
      const init = [];
      if (!at(";")) { if (isDeclHere()) init.push(varDecl(false)); else { init.push({ k: "expr", e: expr(), line }); while (at(",")) { next(); init.push({ k: "expr", e: expr(), line }); } } }
      expect(";");
      const c = at(";") ? null : expr(); expect(";");
      const upd = []; if (!at(")")) { upd.push(expr()); while (at(",")) { next(); upd.push(expr()); } }
      expect(")"); const b = statement();
      return { k: "for", init, c, upd, b, line, src: "for (" + init.map(x => x.src || (x.e && x.e.src) || "").join(", ") + "; " + (c ? c.src : "") + "; " + upd.map(u => u.src).join(", ") + ")" };
    }
    if (at("return")) { next(); const e = at(";") ? null : expr(); expect(";"); return done({ k: "ret", e }); }
    if (at("break")) { next(); expect(";"); return done({ k: "brk" }); }
    if (at("continue")) { next(); expect(";"); return done({ k: "cont" }); }
    if (at("throw")) { next(); const e = expr(); expect(";"); return done({ k: "throw", e }); }
    if (at("switch")) {
      next(); expect("("); const e = expr(); expect(")"); expect("{");
      const cases = [];
      while (!at("}")) {
        const cl = peek().line; let vals;
        if (at("case")) { next(); vals = [expr()]; while (at(",")) { next(); vals.push(expr()); } }
        else if (at("default")) { next(); vals = null; }
        else throw perr(cl, "בתוך switch כל חלק מתחיל ב-case או default.", "Inside a switch every part starts with case or default.");
        if (at("->")) { next(); const st = at("{") ? block() : statement(); cases.push({ vals, body: [st, { k: "brk", line: cl }], line: cl }); continue; }
        expect(":");
        const body = []; while (!at("case") && !at("default") && !at("}")) body.push(statement());
        cases.push({ vals, body, line: cl });
      }
      next(); return { k: "switch", e, cases, line, src: "switch (" + e.src + ")" };
    }
    if (at("try")) { next(); const b = block(); let cb = null; while (at("catch")) { next(); if (at("(")) { next(); while (!at(")")) next(); next(); } cb = block(); } if (at("finally")) { next(); block(); } return { k: "try", b, cb, line }; }
    if (at("final") || at("const")) { next(); }
    if (isDeclHere()) { const d = varDecl(true); return d; }
    const e = expr(); expect(";");
    return done({ k: "expr", e });
  }
  function varDecl(semi){
    const s0 = p, line = peek().line;
    const ty = at("var") ? (next(), { n: "var", dims: 0 }) : tryType();
    const decls = [];
    while (true) {
      const name = ident(); let dims = 0; while (at("[")) { next(); expect("]"); dims++; }
      let init = null; if (at("=")) { next(); init = at("{") ? arrInit() : expr(); }
      decls.push({ name, dims, init });
      if (at(",")) { next(); continue; } break;
    }
    if (semi) expect(";");
    return { k: "var", type: ty, decls, line, src: src2(s0, p) };
  }
  function arrInit(){ const line = expect("{").line; const items = []; while (!at("}")) { items.push(at("{") ? arrInit() : expr()); if (at(",")) next(); else break; } expect("}"); return { k: "arrinit", items, line }; }

  // ---- expressions ----
  function expr(){ const s0 = p; const e = assign(); e.src = src2(s0, p); return e; }
  function assign(){
    const l = ternary();
    if (peek().t === "op" && ["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="].includes(peek().v)) {
      const op = next().v, line = prevLine();
      if (!["name", "member", "index"].includes(l.k)) throw perr(line, "בצד שמאל של " + op + " צריך להיות משתנה.", "The left side of " + op + " must be a variable.");
      const r = at("{") ? arrInit() : assign(); return { k: "assign", op, l, r, line };
    }
    return l;
  }
  function ternary(){ const c = binary(0); if (at("?")) { const line = next().line; const a = assign(); expect(":"); const b = assign(); return { k: "cond", c, a, b, line }; } if (at("??")) { next(); const b = ternary(); return { k: "bin", op: "??", l: c, r: b, line: c.line }; } return c; }
  const PREC = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">=", "instanceof", "is"], ["<<", ">>", ">>>"], ["+", "-"], ["*", "/", "%"]];
  function binary(lv){
    if (lv >= PREC.length) return unary();
    let l = binary(lv + 1);
    while ((peek().t === "op" || peek().t === "kw" || (lang === "cs" && peek().t === "id" && peek().v === "is")) && PREC[lv].includes(peek().v)) {
      const op = next().v, line = prevLine();
      if (op === "instanceof" || op === "is") { const ty = tryType(); l = { k: "inst", e: l, type: ty, line }; continue; }
      const r = binary(lv + 1); l = { k: "bin", op, l, r, line };
    }
    return l;
  }
  function unary(){
    const t = peek(), line = t.line;
    if (t.t === "op" && (t.v === "!" || t.v === "-" || t.v === "+" || t.v === "~")) { next(); return { k: "un", op: t.v, e: unary(), line }; }
    if (t.t === "op" && (t.v === "++" || t.v === "--")) { next(); const e = unary(); return { k: "pre", op: t.v, e, line }; }
    if (at("(")) { // cast: (int) x, (double) a / b
      const s = p; next(); const ty = tryType();
      if (ty && at(")") && (PRIM.has(ty.n) || ty.n === "String" || ty.n === "int" || ty.n === "double" || ty.n === "char" || ty.n === "boolean" || (/^[A-Z]/.test(ty.n) && (atId(1) || at("(", 1) || at("this", 1))))) {
        const nx = peek(1);
        if (nx.t !== "op" || nx.v === "(" || nx.v === "-" || nx.v === "!" || nx.v === "+" || nx.v === "~") { next(); return { k: "cast", type: ty, e: unary(), line }; }
      }
      p = s;
    }
    return postfix(primary());
  }
  function argsList(){ const a = []; while (!at(")")) { a.push(expr()); if (at(",")) next(); else break; } expect(")"); return a; }
  function postfix(e){
    while (true) {
      const line = peek().line;
      if (at(".")) { next(); const n = ident(); if (at("<")) { const s = p; next(); let ok = true; while (!at(">")) { if (!tryType()) { ok = false; break; } if (at(",")) next(); } if (ok && at(">")) next(); else p = s; } e = at("(") ? (next(), { k: "call", o: e, n, args: argsList(), line }) : { k: "member", o: e, n, line }; continue; }
      if (at("[")) { next(); const i = expr(); expect("]"); e = { k: "index", o: e, i, line }; continue; }
      if (at("++") || at("--")) { const op = next().v; e = { k: "post", op, e, line }; continue; }
      if (at("(") && e.k === "name") { next(); e = { k: "call", o: null, n: e.n, args: argsList(), line }; continue; }
      return e;
    }
  }
  function primary(){
    const t = peek(), line = t.line;
    if (t.t === "num") { next(); return { k: "lit", v: t.dbl ? new D(t.v) : t.v, line, lng: t.lng }; }
    if (t.t === "str") { next(); return { k: "lit", v: t.v, line }; }
    if (t.t === "chr") { next(); return { k: "lit", v: new Ch(t.v), line }; }
    if (t.t === "istr") { next(); return { k: "istr", parts: t.v.map(pt => pt.s !== undefined ? pt : interpPart(pt, line)), line }; }
    if (at("true") || at("false")) { next(); return { k: "lit", v: t.v === "true", line }; }
    if (at("null")) { next(); return { k: "lit", v: null, line }; }
    if (at("this")) { next(); if (at("(")) { next(); return { k: "ctorcall", which: "this", args: argsList(), line }; } return { k: "this", line }; }
    if (at("super") || (lang === "cs" && at("base"))) { next(); if (at("(")) { next(); return { k: "ctorcall", which: "super", args: argsList(), line }; } return { k: "super", line }; }
    if (at("(")) { next(); const e = expr(); expect(")"); return e; }
    if (at("new")) {
      next(); const s = p;
      let name = (peek().t === "kw" && PRIM.has(peek().v)) ? next().v : ident(); while (at(".")) { next(); name = ident(); }
      name = normType(name);
      if (at("<")) { next(); let d = 1; while (d) { if (at("<")) d++; if (at(">")) d--; if (at(">>")) d -= 2; next(); } }
      if (at("[")) {
        const dims = []; let extra = 0;
        while (at("[")) { next(); if (at("]")) { next(); extra++; continue; } dims.push(expr()); expect("]"); }
        const init = at("{") ? arrInit() : null;
        if (!dims.length && !init) throw perr(line, "במערך חדש צריך לכתוב גודל, למשל new int[5].", "A new array needs a size, like new int[5].");
        return { k: "newarr", type: { n: name, dims: 0 }, dims, extra, init, line };
      }
      if (at("(")) { next(); return { k: "new", cls: name, args: argsList(), line }; }
      if (at("{")) { const init = arrInit(); return { k: "newarr", type: { n: name, dims: 0 }, dims: [], extra: 1, init, line }; }
      throw perr(line, "אחרי new צריך לבוא ( או [ .", "After new there must be ( or [ .");
    }
    if (t.t === "id" || (t.t === "kw" && PRIM.has(t.v))) { next(); return { k: "name", n: t.v, line }; }
    if (t.t === "eof") throw perr(prevLine(), "הקוד נגמר באמצע. אולי חסר משהו בסוף?", "The code ends in the middle. Is something missing at the end?");
    throw perr(line, "לא ציפיתי ל-" + t.v + " כאן.", "I didn't expect " + t.v + " here.");
  }
  function interpPart(pt, line){
    let code = pt.code, fmt = null;
    const m = code.match(/^(.*?)(?::([A-Za-z]\d*|0[.#0]*))$/); if (m && !/[?]/.test(m[1])) { code = m[1]; fmt = m[2]; }
    const sub = parse.expression(code, lang, line);
    return { e: sub, fmt };
  }
  const ast = program();
  return ast;
}
parse.expression = function(code, lang, line){
  // a small parser for code inside $"...{x}..." strings
  const wrapped = parse("int __x = " + code + ";", lang);
  const e = wrapped.classes[0].methods.main[0].body.body[0].decls[0].init;
  const fix = n => { if (n && typeof n === "object") { if (n.line) n.line = line; for (const k in n) if (k !== "line" && typeof n[k] === "object") fix(n[k]); } };
  fix(e); return e;
};

// ---------- formatting ----------
function fmtDouble(v, lang){
  if (Number.isNaN(v)) return "NaN";
  if (!isFinite(v)) return lang === "cs" ? (v > 0 ? "∞" : "-∞") : (v > 0 ? "Infinity" : "-Infinity");
  if (lang === "cs") { let s = String(v); if (/e/.test(s)) s = s.replace("e", "E"); return s; }
  const a = Math.abs(v);
  if (v === 0) return Object.is(v, -0) ? "-0.0" : "0.0";
  if (a >= 1e-3 && a < 1e7) { const s = String(v); return /[.e]/.test(s) ? s : s + ".0"; }
  let s = v.toExponential(); let [mant, ex] = s.split("e"); if (!/\./.test(mant)) mant += ".0";
  // shortest mantissa like Java
  return mant + "E" + (ex[0] === "+" ? ex.slice(1) : ex);
}
function typeName(v){
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return "int";
  if (v instanceof D) return "double";
  if (v instanceof Ch) return "char";
  if (typeof v === "boolean") return "boolean";
  if (typeof v === "string") return "String";
  if (v instanceof Arr) return v.et + "[]";
  if (v instanceof Obj) return v.cls;
  return "?";
}

// ---------- the run ----------
const BUILTIN_CLASSES = new Set(["Node", "BinNode", "Stack", "Queue", "Scanner", "Random", "Math", "System", "Console", "Integer", "Double", "Character", "Char", "String", "string", "Arrays", "Convert", "int", "double", "char", "Int32", "Boolean", "bool", "Array", "StringBuilder"]);

function run(source, opts){
  opts = opts || {};
  const lang = opts.lang || detect(source);
  const MAX_STEPS = opts.maxSteps || 3000000, MAX_REC = opts.maxRec || 6000, MAX_OUT = 50000, MAX_DEPTH = opts.maxDepth || 900;
  IDS = 0;
  const result = { lang, steps: [], out: "", error: null, calls: [], stepCount: 0, truncated: false, lineHits: Object.create(null) };
  let ast;
  try { ast = parse(source, lang); } catch (e) { if (e instanceof CSError) { result.error = e; return result; } throw e; }
  result.ast = ast;
  const CLS = Object.create(null); for (const c of ast.classes) CLS[c.name] = c;
  const statics = Object.create(null);
  const isCS = lang === "cs";
  // input
  const input = String(opts.input || "");
  let inLines = input.split(/\r?\n/), inLine = 0, tokBuf = [];
  function readLine(line){ if (inLine >= inLines.length || (inLine === inLines.length - 1 && inLines[inLine] === "" && input.endsWith("\n"))) throw rerr(line, "התוכנית ביקשה קלט ואין עוד קלט. כתבו אותו בתיבה \"קלט\".", "The program asked for input and there is no more. Write it in the \"Input\" box."); return inLines[inLine++]; }
  function readTok(line){ while (!tokBuf.length) { const l = readLine(line); tokBuf = l.split(/\s+/).filter(Boolean); } return tokBuf.shift(); }
  // seeded random, so a run is the same every time
  let seed = opts.seed || 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };

  const frames = []; let out = ""; let steps = 0, lastHit = 0; let callId = 0; const callStack = [];
  class Brk {} class Cont {} class Ret { constructor(v){ this.v = v; } }
  const BRK = new Brk(), CONT = new Cont();

  function emit(s){ out += s; if (out.length > MAX_OUT) throw rerr(cur.line, "התוכנית הדפיסה יותר מדי. אולי יש לולאה אינסופית?", "The program printed too much. Is there an infinite loop?"); }
  const cur = { line: 1 };

  // ---- show values ----
  function show(v, depth = 0){
    if (v === null || v === undefined) return "null";
    if (typeof v === "number") return String(v);
    if (v instanceof D) return fmtDouble(v.v, lang);
    if (v instanceof Ch) return String.fromCharCode(v.c);
    if (typeof v === "boolean") return isCS ? (v ? "True" : "False") : String(v);
    if (typeof v === "string") return v;
    if (v instanceof Arr) return isCS ? "System." + (v.et === "int" ? "Int32" : v.et === "double" ? "Double" : v.et === "String" ? "String" : v.et) + "[]" : "[" + ({ int: "I", double: "D", char: "C", boolean: "Z" }[v.et] || "L" + v.et + ";") + "@" + (0x1b6d3586 + v.id * 977).toString(16);
    if (v instanceof Obj) return objToString(v, depth);
    return String(v);
  }
  function objToString(o, depth){
    const m = findMethod(o.cls, isCS ? "ToString" : "toString", 0) || findMethod(o.cls, isCS ? "toString" : "ToString", 0);
    if (m && depth < 20) return show(callMethod(m, o, [], cur.line), depth + 1);
    if (o.cls === "Node") return show(o.f.value, depth + 1);
    if (o.cls === "BinNode") return show(o.f.value, depth + 1);
    if (o.cls === "Stack" || o.cls === "Queue") { const a = o.f.items.a; return "[" + (o.cls === "Stack" ? a.slice().reverse() : a).map(x => show(x, depth + 1)).join(", ") + "]"; }
    if (o.cls === "StringBuilder") return o.f.s;
    return isCS ? o.cls : o.cls + "@" + (0x1b6d3586 + o.id * 977).toString(16);
  }
  // short form for the trace table and the variables view
  function brief(v){
    if (v instanceof Arr) return "{" + v.a.slice(0, 12).map(x => x instanceof Arr ? "{…}" : brief(x)).join(", ") + (v.a.length > 12 ? ", …" : "") + "}";
    if (v instanceof Obj) {
      if (v.cls === "Node") { const parts = []; let n = v, k = 0; const seen = new Set(); while (n instanceof Obj && n.cls === "Node" && k < 8 && !seen.has(n)) { seen.add(n); parts.push(brief(n.f.value)); n = n.f.next; k++; } return parts.join(" → ") + (n instanceof Obj ? " → …" : " → null"); }
      if (v.cls === "Stack" || v.cls === "Queue" || v.cls === "StringBuilder") return objToString(v, 0);
      if (v.cls === "BinNode") return "(" + brief(v.f.value) + ")";
      if (v.cls === "Scanner" || v.cls === "Random") return v.cls;
      return v.cls + "#" + v.id;
    }
    if (typeof v === "string") return '"' + v + '"';
    if (v instanceof Ch) return "'" + String.fromCharCode(v.c) + "'";
    return show(v);
  }

  // ---- memory snapshot for drawing arrays, lists and trees ----
  function heapOf(roots){
    const H = {}; const q = []; const seen = new Set();
    const ref = v => { if (v instanceof Arr || v instanceof Obj) { if (!seen.has(v.id) && seen.size < 80) { seen.add(v.id); q.push(v); } return { ref: v.id }; } return { v: v === undefined ? null : brief(v), raw: v instanceof D ? v.v : v instanceof Ch ? String.fromCharCode(v.c) : (typeof v === "object" ? null : v) }; };
    const rs = roots.map(ref);
    while (q.length) {
      const o = q.shift();
      if (o instanceof Arr) H[o.id] = { kind: "arr", et: o.et, items: o.a.slice(0, 40).map(ref), len: o.a.length };
      else if (o.cls === "Stack" || o.cls === "Queue") H[o.id] = { kind: o.cls, items: o.f.items.a.slice(0, 30).map(ref) };
      else if (o.cls === "Scanner" || o.cls === "Random") H[o.id] = { kind: "obj", cls: o.cls, fields: {} };
      else { const f = {}; for (const k in o.f) f[k] = ref(o.f[k]); H[o.id] = { kind: o.cls === "Node" ? "node" : o.cls === "BinNode" ? "bin" : "obj", cls: o.cls, fields: f }; }
    }
    return { roots: rs, H };
  }
  function snapshot(node, ev){
    const fr = frames.map(f => {
      const vars = [];
      const seen = new Set();
      for (let i = f.scopes.length - 1; i >= 0; i--) for (const [k, slot] of f.scopes[i]) { if (seen.has(k) || (f.isMain && i === 0 && slot.type && slot.type.n === "String" && slot.type.dims === 1)) continue; seen.add(k); vars.unshift([k, slot.init ? brief(slot.v) : "?", slot.type ? tn(slot.type) : typeName(slot.v), slot.init ? slot.v : undefined]); }
      if (f.self) for (const k in f.self.f) vars.push(["this." + k, brief(f.self.f[k]), typeName(f.self.f[k]), f.self.f[k]]);
      return { name: f.name, call: f.callId, vars };
    });
    const top = fr[fr.length - 1];
    const heap = heapOf(top ? top.vars.map(v => v[3]) : []);
    if (top) top.vars.forEach((v, i) => { v[3] = heap.roots[i]; });
    return { line: node.line, node, frames: fr, out: out.length, ev: ev || null, call: callStack.length ? callStack[callStack.length - 1] : null, heap: heap.H, n: steps };
  }
  const tn = t => t.n + "[]".repeat(t.dims || 0);
  function step(node, ev){
    steps++; cur.line = node.line;
    result.lineHits[node.line] = (result.lineHits[node.line] || 0) + 1;
    if (steps > MAX_STEPS) {
      let top = 0, tl = node.line; for (const l in result.lineHits) if (result.lineHits[l] > top) { top = result.lineHits[l]; tl = +l; }
      throw rerr(tl, "נראה שיש לולאה אינסופית: שורה " + tl + " רצה יותר מ-" + top.toLocaleString() + " פעמים. בדקו שהתנאי של הלולאה נהיה בסוף false (למשל שהמשתנה גדל או קטן).",
        "It looks like an infinite loop: line " + tl + " ran more than " + top.toLocaleString() + " times. Check that the loop's condition becomes false in the end (for example, that the variable grows or shrinks).");
    }
    if (result.steps.length < MAX_REC) result.steps.push(snapshot(node, ev)); else result.truncated = true;
  }

  // ---- variables ----
  const frame = () => frames[frames.length - 1];
  function lookup(name){
    const f = frame(); for (let i = f.scopes.length - 1; i >= 0; i--) { const s = f.scopes[i].get(name); if (s) return s; } return null;
  }
  function declare(name, type, v, init, line){
    const sc = frame().scopes[frame().scopes.length - 1];
    if (lookupForDecl(name)) throw rerr(line, "המשתנה " + name + " כבר הוגדר קודם. אי אפשר להגדיר אותו פעמיים.", "The variable " + name + " was already declared. You can't declare it twice.");
    sc.set(name, { type, v, init });
  }
  function lookupForDecl(name){ const f = frame(); for (let i = f.scopes.length - 1; i >= 0; i--) if (f.scopes[i].has(name)) return true; return false; }
  function defaultOf(t){ if (t.dims) return null; switch (t.n) { case "int": case "long": return 0; case "double": return new D(0); case "boolean": return false; case "char": return new Ch(0); default: return null; } }

  // conversions on assignment
  function coerce(v, t, line, what){
    if (!t || t.n === "var") return v;
    if (t.dims) { if (v === null || v instanceof Arr) return v; throw rerr(line, "אי אפשר לשים " + typeName(v) + " במשתנה שהוא מערך" + (what ? " (" + what + ")" : "") + ".", "You can't put a " + typeName(v) + " in an array variable" + (what ? " (" + what + ")" : "") + "."); }
    switch (t.n) {
      case "int": case "long":
        if (typeof v === "number") return v;
        if (v instanceof Ch) return v.c;
        if (v instanceof D) throw rerr(line, "אי אפשר לשים מספר עשרוני (double) בתוך int" + (what ? " (" + what + ")" : "") + " בלי המרה. אפשר לכתוב (int) לפניו.", "You can't put a decimal number (double) into an int" + (what ? " (" + what + ")" : "") + " without a cast. Write (int) before it.");
        break;
      case "double":
        if (v instanceof D) return v; if (typeof v === "number") return new D(v); if (v instanceof Ch) return new D(v.c); break;
      case "char":
        if (v instanceof Ch) return v; if (typeof v === "number" && v >= 0 && v < 65536) return new Ch(v); break;
      case "boolean":
        if (typeof v === "boolean") return v; break;
      case "String":
        if (typeof v === "string" || v === null) return v; break;
      default: return v; // classes and generics: trust the code
    }
    throw rerr(line, "אי אפשר לשים ערך מסוג " + typeName(v) + " במשתנה מסוג " + tn(t) + (what ? " (" + what + ")" : "") + ".", "You can't put a value of type " + typeName(v) + " into a variable of type " + tn(t) + (what ? " (" + what + ")" : "") + ".");
  }
  function narrow(v, t){ // compound assignment: x += 1.5 on an int keeps it int
    if (!t || t.dims) return v;
    if ((t.n === "int" || t.n === "long") && v instanceof D) return Math.trunc(v.v) | 0;
    if (t.n === "char" && typeof v === "number") return new Ch(v & 0xffff);
    if (t.n === "char" && v instanceof D) return new Ch(Math.trunc(v.v) & 0xffff);
    return coerce(v, t, cur.line);
  }

  // ---- numbers ----
  const num = v => typeof v === "number" ? v : v instanceof D ? v.v : v instanceof Ch ? v.c : NaN;
  const isNum = v => typeof v === "number" || v instanceof D || v instanceof Ch;
  const isD = v => v instanceof D;
  const wrap = x => x | 0;
  function arith(op, a, b, line){
    if (op === "+" && (typeof a === "string" || typeof b === "string")) return show(a) + show(b);
    if (!isNum(a) || !isNum(b)) {
      if (op === "+" && (a === null || b === null)) throw rerr(line, "חיבור עם null: אחד הערכים ריק (null).", "Adding with null: one of the values is empty (null).");
      throw rerr(line, "אי אפשר לעשות " + op + " בין " + typeName(a) + " ל-" + typeName(b) + ".", "You can't do " + op + " between " + typeName(a) + " and " + typeName(b) + ".");
    }
    const x = num(a), y = num(b);
    if (isD(a) || isD(b)) {
      switch (op) { case "+": return new D(x + y); case "-": return new D(x - y); case "*": return new D(x * y); case "/": return new D(x / y); case "%": return new D(x % y); }
    }
    switch (op) {
      case "+": return wrap(x + y);
      case "-": return wrap(x - y);
      case "*": return Math.imul(x, y);
      case "/": if (y === 0) throw rerr(line, "חלוקה באפס! אי אפשר לחלק מספר שלם ב-0.", "Division by zero! You can't divide a whole number by 0."); return wrap(Math.trunc(x / y));
      case "%": if (y === 0) throw rerr(line, "שארית מחלוקה באפס (% 0) אסורה.", "Remainder of division by zero (% 0) is not allowed."); return wrap(x % y);
      case "&": return x & y; case "|": return x | y; case "^": return x ^ y; case "<<": return x << y; case ">>": return x >> y; case ">>>": return x >>> y;
    }
  }
  function equals(a, b){
    if (isNum(a) && isNum(b)) return num(a) === num(b);
    return a === b;
  }
  function truthy(v, line, what){
    if (typeof v !== "boolean") throw rerr(line, "התנאי " + (what ? "(" + what + ") " : "") + "צריך להיות true או false, אבל יצא " + typeName(v) + ". אולי כתבתם = במקום == ?", "The condition " + (what ? "(" + what + ") " : "") + "must be true or false, but it is " + typeName(v) + ". Did you write = instead of == ?");
    return v;
  }

  // ---- classes and methods ----
  function findMethod(cls, name, argc, wantStatic){
    let c = CLS[cls];
    while (c) { const ms = c.methods[name]; if (ms) { const m = ms.find(x => x.params.length === argc && !x.isCtor) || null; if (m) return m; } c = c.base ? CLS[c.base] : null; }
    return null;
  }
  function pickOverload(ms, args){
    const same = ms.filter(m => m.params.length === args.length);
    if (same.length <= 1) return same[0] || null;
    const score = m => m.params.reduce((s, p, i) => { const v = args[i], t = p.type; if (t.dims) return s + (v instanceof Arr ? 2 : 0); if (t.n === "int") return s + (typeof v === "number" ? 2 : 0); if (t.n === "double") return s + (v instanceof D ? 2 : isNum(v) ? 1 : 0); if (t.n === "String") return s + (typeof v === "string" ? 2 : 0); if (t.n === "char") return s + (v instanceof Ch ? 2 : 0); if (t.n === "boolean") return s + (typeof v === "boolean" ? 2 : 0); return s + 1; }, 0);
    return same.slice().sort((a, b) => score(b) - score(a))[0];
  }
  function fieldOwner(cls, name){ let c = CLS[cls]; while (c) { if (c.fields.some(f => f.name === name)) return c; c = c.base ? CLS[c.base] : null; } return null; }
  function staticKey(c, n){ return c + "." + n; }
  function initStatics(){
    for (const c of ast.classes) for (const f of c.fields) if (f.isStatic) statics[staticKey(c.name, f.name)] = { type: f.type, v: defaultOf(f.type) };
    for (const c of ast.classes) for (const f of c.fields) if (f.isStatic && f.init) { frames.push({ name: c.name, scopes: [new Map()], cls: c.name, self: null }); statics[staticKey(c.name, f.name)].v = coerce(evalInit(f.init, f.type, f.line), f.type, f.line, f.name); frames.pop(); }
  }
  function staticSlot(cls, name){ let c = CLS[cls]; while (c) { const s = statics[staticKey(c.name, name)]; if (s) return s; c = c.base ? CLS[c.base] : null; } return null; }

  function instantiate(cname, args, line){
    if (BUILTIN_CLASSES.has(cname) && !CLS[cname]) return newBuiltin(cname, args, line);
    const c = CLS[cname];
    if (!c) throw rerr(line, "אין מחלקה בשם " + cname + ".", "There's no class named " + cname + ".");
    if (c.isAbstract) throw rerr(line, "אי אפשר ליצור עצם ממחלקה מופשטת (abstract) " + cname + ".", "You can't create an object of the abstract class " + cname + ".");
    const o = new Obj(cname);
    const chain = []; let k = c; while (k) { chain.unshift(k); k = k.base ? CLS[k.base] : null; }
    for (const cc of chain) for (const f of cc.fields) if (!f.isStatic) o.f[f.name] = defaultOf(f.type);
    construct(c, o, args, line);
    return o;
  }
  function construct(c, o, args, line){
    const ctors = (c.methods[c.name] || []).filter(m => m.isCtor);
    const ctor = ctors.length ? pickOverload(ctors, args) : null;
    if (ctors.length && !ctor) throw rerr(line, "למחלקה " + c.name + " אין בנאי שמקבל " + args.length + " ערכים.", "The class " + c.name + " has no constructor that takes " + args.length + " values.");
    if (!ctor && args.length) throw rerr(line, "למחלקה " + c.name + " אין בנאי שמקבל ערכים.", "The class " + c.name + " has no constructor that takes values.");
    // field initializers run first
    const initFields = () => { for (const f of c.fields) if (!f.isStatic && f.init) { frames.push({ name: c.name, scopes: [new Map()], cls: c.name, self: o }); o.f[f.name] = coerce(evalInit(f.init, f.type, f.line), f.type, f.line, f.name); frames.pop(); } };
    if (!ctor) { if (c.base && CLS[c.base]) construct(CLS[c.base], o, [], line); initFields(); return; }
    const body = ctor.body ? ctor.body.body : [];
    const first = body[0];
    const explicitSuper = ctor.superCall || (first && first.k === "expr" && first.e.k === "ctorcall" ? first.e : null);
    callMethod(ctor, o, args, line, { before: () => {
      if (explicitSuper) {
        const a = explicitSuper.args.map(x => ev(x));
        if (explicitSuper.which === "this") { construct(c, o, a, line); return "skipFirst"; }
        if (c.base && CLS[c.base]) construct(CLS[c.base], o, a, line);
        initFields(); return ctor.superCall ? null : "skipFirst";
      }
      if (c.base && CLS[c.base]) construct(CLS[c.base], o, [], line);
      initFields(); return null;
    } });
  }
  function callMethod(m, self, args, line, hooks){
    if (frames.length > MAX_DEPTH) throw rerr(line, "יותר מדי קריאות בתוך קריאות (רקורסיה בלי סוף?). בדקו שיש מקרה בסיס (תנאי עצירה) שמגיעים אליו.", "Too many calls inside calls (endless recursion?). Check there's a base case (stop condition) that is reached.");
    if (!m.body) throw rerr(line, "לפעולה " + m.name + " אין גוף.", "The method " + m.name + " has no body.");
    const id = ++callId; const parent = callStack.length ? callStack[callStack.length - 1] : 0;
    const rec = { id, parent, name: (m.isCtor ? "new " : "") + m.name, args: hooks && hooks.isMain ? [] : args.map(brief), ret: null, depth: callStack.length, line, start: result.steps.length, end: null };
    result.calls.push(rec); callStack.push(id);
    const f = { name: m.name, scopes: [new Map()], cls: m.cls, self: m.isStatic ? null : self, callId: id, m, isMain: !!(hooks && hooks.isMain) };
    frames.push(f);
    m.params.forEach((pp, i) => f.scopes[0].set(pp.name, { type: pp.type, v: coerce(args[i], pp.type, line, pp.name), init: true }));
    let skip = null;
    try {
      if (hooks && hooks.before) skip = hooks.before();
      const body = m.body.body;
      for (let i = skip === "skipFirst" ? 1 : 0; i < body.length; i++) exec(body[i]);
      if (hooks && hooks.isMain) step({ line: m.body.end || m.line, k: "end" });
      if (m.ret && m.ret.n !== "void" && !m.isCtor) throw rerr(m.line, "הפעולה " + m.name + " הגיעה לסוף בלי return. פעולה שמחזירה " + tn(m.ret) + " חייבת להחזיר ערך בכל מסלול.", "The method " + m.name + " reached its end without return. A method that returns " + tn(m.ret) + " must return a value on every path.");
      rec.ret = ""; rec.end = result.steps.length;
      return undefined;
    } catch (e) {
      if (e instanceof Ret) {
        if (hooks && hooks.isMain) step({ line: m.body.end || m.line, k: "end" });
        if (m.ret && m.ret.n === "void" && e.v !== undefined) throw rerr(line, "פעולה void לא מחזירה ערך.", "A void method doesn't return a value.");
        const v = m.ret && e.v !== undefined ? coerce(e.v, m.ret, line, "return") : e.v; rec.ret = v === undefined ? "" : brief(v); rec.end = result.steps.length; return v;
      }
      if (e === BRK || e === CONT) throw rerr(cur.line, "break או continue מחוץ ללולאה.", "break or continue outside a loop.");
      throw e;
    } finally { frames.pop(); callStack.pop(); }
  }

  // ---- built-in classes: Node, BinNode, Stack, Queue (the bagrut's unit4), Scanner, Random, StringBuilder ----
  function newBuiltin(name, args, line){
    const o = new Obj(name);
    if (name === "Node") { if (args.length < 1) throw rerr(line, "new Node צריך ערך, למשל new Node<Integer>(5).", "new Node needs a value, like new Node<Integer>(5)."); o.f.value = args[0]; o.f.next = args.length > 1 ? args[1] : null; return o; }
    if (name === "BinNode") { if (args.length === 3) { o.f.left = args[0]; o.f.value = args[1]; o.f.right = args[2]; } else { o.f.left = null; o.f.value = args[0]; o.f.right = null; } return o; }
    if (name === "Stack" || name === "Queue") { o.f.items = new Arr("Object", []); return o; }
    if (name === "StringBuilder") { o.f.s = args.length ? show(args[0]) : ""; return o; }
    if (name === "Scanner" || name === "Random") return o;
    throw rerr(line, "אי אפשר ליצור עצם מסוג " + name + ".", "You can't create an object of type " + name + ".");
  }
  const lc = n => n.charAt(0).toLowerCase() + n.slice(1);
  function callBuiltinMethod(o, n, args, line){
    const name = lc(n);
    const need = k => { if (args.length !== k) throw rerr(line, "הפעולה " + n + " מקבלת " + k + " ערכים.", "The method " + n + " takes " + k + " values."); };
    const empty = what => rerr(line, what === "Stack" ? "המחסנית ריקה, אי אפשר להוציא או להציץ." : "התור ריק, אי אפשר להוציא או להציץ.", what === "Stack" ? "The stack is empty: you can't pop or peek." : "The queue is empty: you can't remove or peek.");
    switch (o.cls) {
      case "Node":
        switch (name) { case "getValue": return o.f.value; case "getNext": return o.f.next; case "setValue": need(1); o.f.value = args[0]; return; case "setNext": need(1); o.f.next = args[0]; return; case "hasNext": return o.f.next !== null; case "toString": return objToString(o, 0); }
        break;
      case "BinNode":
        switch (name) { case "getValue": return o.f.value; case "getLeft": return o.f.left; case "getRight": return o.f.right; case "setValue": o.f.value = args[0]; return; case "setLeft": o.f.left = args[0]; return; case "setRight": o.f.right = args[0]; return; case "hasLeft": return o.f.left !== null; case "hasRight": return o.f.right !== null; case "toString": return objToString(o, 0); }
        break;
      case "Stack": { const a = o.f.items.a;
        switch (name) { case "push": need(1); a.push(args[0]); return; case "pop": if (!a.length) throw empty("Stack"); return a.pop(); case "top": case "peek": if (!a.length) throw empty("Stack"); return a[a.length - 1]; case "isEmpty": return a.length === 0; case "toString": return objToString(o, 0); }
        break; }
      case "Queue": { const a = o.f.items.a;
        switch (name) { case "insert": case "enqueue": case "add": need(1); a.push(args[0]); return; case "remove": case "dequeue": case "poll": if (!a.length) throw empty("Queue"); return a.shift(); case "head": case "peek": if (!a.length) throw empty("Queue"); return a[0]; case "isEmpty": return a.length === 0; case "toString": return objToString(o, 0); }
        break; }
      case "StringBuilder":
        switch (name) { case "append": o.f.s += show(args[0]); return o; case "toString": return o.f.s; case "length": return o.f.s.length; case "reverse": o.f.s = o.f.s.split("").reverse().join(""); return o; case "charAt": return new Ch(o.f.s.charCodeAt(num(args[0]))); case "insert": o.f.s = o.f.s.slice(0, num(args[0])) + show(args[1]) + o.f.s.slice(num(args[0])); return o; }
        break;
      case "Scanner":
        switch (name) {
          case "nextInt": { const t = readTok(line); if (!/^[-+]?\d+$/.test(t)) throw rerr(line, "התוכנית ציפתה למספר שלם בקלט וקיבלה \"" + t + "\".", 'The program expected a whole number in the input and got "' + t + '".'); return parseInt(t, 10); }
          case "nextDouble": { const t = readTok(line); const v = Number(t); if (isNaN(v)) throw rerr(line, "התוכנית ציפתה למספר בקלט וקיבלה \"" + t + "\".", 'The program expected a number in the input and got "' + t + '".'); return new D(v); }
          case "next": return readTok(line);
          case "nextLine": { if (tokBuf.length) { const r = tokBuf.join(" "); tokBuf = []; return r; } return readLine(line); }
          case "nextBoolean": return readTok(line) === "true";
          case "hasNext": case "hasNextInt": case "hasNextLine": return tokBuf.length > 0 || inLine < inLines.length && inLines.slice(inLine).some(l => l.trim());
          case "close": return;
        }
        break;
      case "Random":
        switch (name) {
          case "nextInt": return args.length ? Math.floor(rnd() * num(args[0])) : Math.floor(rnd() * 2147483647);
          case "next": if (args.length === 2) return num(args[0]) + Math.floor(rnd() * (num(args[1]) - num(args[0]))); if (args.length === 1) return Math.floor(rnd() * num(args[0])); return Math.floor(rnd() * 2147483647);
          case "nextDouble": return new D(rnd());
          case "nextBoolean": return rnd() < 0.5;
        }
        break;
    }
    throw rerr(line, "לעצם מסוג " + o.cls + " אין פעולה בשם " + n + ".", "An object of type " + o.cls + " has no method named " + n + ".");
  }
  function strMethod(s, n, args, line){
    const name = n, a0 = args[0], a1 = args[1];
    const idx = (i, len) => { if (i < 0 || i >= len) throw rerr(line, "אינדקס " + i + " מחוץ למחרוזת (האורך הוא " + len + ", אז האינדקסים הם 0 עד " + (len - 1) + ").", "Index " + i + " is outside the string (its length is " + len + ", so the indexes are 0 to " + (len - 1) + ")."); return i; };
    switch (name) {
      case "length": return s.length;
      case "charAt": return new Ch(s.charCodeAt(idx(num(a0), s.length)));
      case "substring": { const a = num(a0), b = args.length > 1 ? num(a1) : s.length; if (a < 0 || b > s.length || a > b) throw rerr(line, "substring(" + a + (args.length > 1 ? ", " + b : "") + ") מחוץ למחרוזת באורך " + s.length + ".", "substring(" + a + (args.length > 1 ? ", " + b : "") + ") is outside the string of length " + s.length + "."); return s.substring(a, b); }
      case "Substring": { const a = num(a0), len = args.length > 1 ? num(a1) : s.length - a; if (a < 0 || len < 0 || a + len > s.length) throw rerr(line, "Substring(" + a + (args.length > 1 ? ", " + len : "") + ") מחוץ למחרוזת באורך " + s.length + ". ב-C# הערך השני הוא האורך, לא המקום של הסוף.", "Substring(" + a + (args.length > 1 ? ", " + len : "") + ") is outside the string of length " + s.length + ". In C# the second value is the length, not the end position."); return s.substr(a, len); }
      case "indexOf": case "IndexOf": return s.indexOf(show(a0), args.length > 1 ? num(a1) : 0);
      case "lastIndexOf": case "LastIndexOf": return s.lastIndexOf(show(a0));
      case "equals": case "Equals": return typeof a0 === "string" && s === a0;
      case "equalsIgnoreCase": return typeof a0 === "string" && s.toLowerCase() === a0.toLowerCase();
      case "compareTo": case "CompareTo": { const b = String(a0); if (lang === "cs") return s < b ? -1 : s > b ? 1 : 0; for (let i = 0; i < Math.min(s.length, b.length); i++) if (s[i] !== b[i]) return s.charCodeAt(i) - b.charCodeAt(i); return s.length - b.length; }
      case "toUpperCase": case "ToUpper": return s.toUpperCase();
      case "toLowerCase": case "ToLower": return s.toLowerCase();
      case "contains": case "Contains": return s.includes(show(a0));
      case "startsWith": case "StartsWith": return s.startsWith(show(a0));
      case "endsWith": case "EndsWith": return s.endsWith(show(a0));
      case "trim": case "Trim": return s.trim();
      case "isEmpty": return s.length === 0;
      case "replace": case "Replace": return s.split(show(a0)).join(show(a1));
      case "split": case "Split": { const sep = a0 instanceof Ch ? String.fromCharCode(a0.c) : String(a0); const parts = name === "split" ? s.split(new RegExp(sep)) : s.split(sep); if (name === "split") while (parts.length && parts[parts.length - 1] === "") parts.pop(); return new Arr("String", parts); }
      case "toCharArray": case "ToCharArray": return new Arr("char", Array.from(s, c => new Ch(c.charCodeAt(0))));
      case "concat": return s + show(a0);
      case "toString": case "ToString": return s;
      case "hashCode": { let h = 0; for (const c of s) h = Math.imul(31, h) + c.charCodeAt(0) | 0; return h; }
    }
    throw rerr(line, "למחרוזת אין פעולה בשם " + n + ".", "A string has no method named " + n + ".");
  }
  function format(f, args, line){
    let i = 0;
    return f.replace(/%([-0+ ,]*)(\d+)?(?:\.(\d+))?([dfsScbxn%])/g, (m, flags, w, prec, c) => {
      if (c === "n") return "\n"; if (c === "%") return "%";
      const v = args[i++]; let s;
      if (c === "d") s = String(num(v)); else if (c === "f") s = num(v).toFixed(prec === undefined ? 6 : +prec); else if (c === "c") s = v instanceof Ch ? String.fromCharCode(v.c) : String.fromCharCode(num(v)); else if (c === "x") s = (num(v) >>> 0).toString(16); else if (c === "b") s = String(!!v); else s = show(v);
      if (c === "S") s = s.toUpperCase();
      if (flags.includes(",") && (c === "d" || c === "f")) { const [a, b] = s.split("."); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : ""); }
      if (w) s = flags.includes("-") ? s.padEnd(+w) : s.padStart(+w, flags.includes("0") ? "0" : " ");
      return s;
    });
  }
  function csFormat(f, args){
    return f.replace(/\{(\d+)(?:,(-?\d+))?(?::([^}]+))?\}/g, (m, k, w, spec) => { let s = csSpec(args[+k], spec); if (w) s = +w < 0 ? s.padEnd(-w) : s.padStart(+w); return s; });
  }
  function csSpec(v, spec){
    if (!spec) return show(v);
    const m = spec.match(/^([FfNnDd])(\d*)$/);
    if (m) { const pr = m[2] === "" ? 2 : +m[2]; const x = num(v); if (/[Dd]/.test(m[1])) return String(Math.trunc(x)).padStart(pr, "0"); let s = x.toFixed(pr); if (/[Nn]/.test(m[1])) { const [a, b] = s.split("."); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? "." + b : ""); } return s; }
    if (/^0(\.0+)?$/.test(spec)) return num(v).toFixed((spec.split(".")[1] || "").length);
    if (/^0\.#+$/.test(spec)) return String(+num(v).toFixed(spec.split(".")[1].length));
    return show(v);
  }

  // static built-ins: Math, Integer, Character, Console, System, Arrays, Convert
  function callStatic(cls, n, args, line){
    const a = args, x = () => num(a[0]), y = () => num(a[1]);
    const anyD = () => a.some(isD);
    const keepType = r => anyD() ? new D(r) : r;
    const M = lc(n);
    if (cls === "Math") {
      switch (M) {
        case "abs": return isD(a[0]) ? new D(Math.abs(x())) : Math.abs(x());
        case "max": return keepType(Math.max(x(), y()));
        case "min": return keepType(Math.min(x(), y()));
        case "pow": return new D(Math.pow(x(), y()));
        case "sqrt": return new D(Math.sqrt(x()));
        case "cbrt": return new D(Math.cbrt(x()));
        case "floor": return new D(Math.floor(x()));
        case "ceil": case "ceiling": return new D(Math.ceil(x()));
        case "round": return lang === "cs" ? new D(roundEven(x(), a.length > 1 ? y() : 0)) : Math.floor(x() + 0.5);
        case "random": return new D(rnd());
        case "sin": return new D(Math.sin(x())); case "cos": return new D(Math.cos(x())); case "tan": return new D(Math.tan(x()));
        case "log": return new D(Math.log(x())); case "log10": return new D(Math.log10(x())); case "exp": return new D(Math.exp(x()));
        case "sign": case "signum": return Math.sign(x());
        case "truncate": return new D(Math.trunc(x()));
      }
    }
    if (cls === "Integer" || cls === "int" || cls === "Int32" || cls === "Convert") {
      switch (n) {
        case "parseInt": case "Parse": case "ToInt32": case "valueOf": { const s = String(show(a[0])).trim(); if (cls === "Convert" && isNum(a[0])) return isD(a[0]) ? roundEven(x(), 0) : x(); if (!/^[-+]?\d+$/.test(s)) throw rerr(line, "אי אפשר להפוך את \"" + s + "\" למספר שלם.", 'Can\'t turn "' + s + '" into a whole number.'); return parseInt(s, 10); }
        case "toString": case "ToString": return show(a[0]);
        case "ToDouble": return new D(Number(show(a[0])));
        case "ToChar": return new Ch(x());
        case "ToString2": break;
      }
    }
    if ((cls === "Double" || cls === "double") && (n === "parseDouble" || n === "Parse" || n === "valueOf")) return new D(Number(show(a[0])));
    if (cls === "String" || cls === "string") {
      if (n === "valueOf") return show(a[0]);
      if (n === "format" || n === "Format") return lang === "cs" ? csFormat(show(a[0]), a.slice(1)) : format(show(a[0]), a.slice(1), line);
      if (n === "IsNullOrEmpty") return a[0] === null || a[0] === "";
      if (n === "join" || n === "Join") { const parts = a[1] instanceof Arr ? a[1].a : a.slice(1); return parts.map(show).join(show(a[0])); }
    }
    if (cls === "Character" || cls === "char" || cls === "Char") {
      const c = a[0] instanceof Ch ? String.fromCharCode(a[0].c) : String.fromCharCode(x());
      switch (M) {
        case "isDigit": return /[0-9]/.test(c); case "isLetter": return /\p{L}/u.test(c); case "isLetterOrDigit": return /[\p{L}0-9]/u.test(c);
        case "isUpperCase": case "isUpper": return c !== c.toLowerCase(); case "isLowerCase": case "isLower": return c !== c.toUpperCase();
        case "isWhitespace": case "isWhiteSpace": return /\s/.test(c);
        case "toUpperCase": case "toUpper": return new Ch(c.toUpperCase().charCodeAt(0)); case "toLowerCase": case "toLower": return new Ch(c.toLowerCase().charCodeAt(0));
        case "getNumericValue": return /[0-9]/.test(c) ? +c : -1;
      }
    }
    if (cls === "Arrays" || cls === "Array") {
      const arr = a[0];
      if (!(arr instanceof Arr)) throw rerr(line, n + " צריך מערך.", n + " needs an array.");
      if (M === "toString") return "[" + arr.a.map(show).join(", ") + "]";
      if (M === "sort") { arr.a.sort((p, q) => isNum(p) ? num(p) - num(q) : String(p) < String(q) ? -1 : 1); return; }
      if (M === "fill") { arr.a.fill(a[1]); return; }
      if (M === "reverse") { arr.a.reverse(); return; }
      if (M === "copyOf") { return new Arr(arr.et, arr.a.slice(0, y()).concat(Array(Math.max(0, y() - arr.a.length)).fill(defaultOf({ n: arr.et, dims: 0 })))); }
    }
    if (cls === "Boolean" && (n === "parseBoolean" || n === "Parse")) return /^true$/i.test(show(a[0]));
    throw rerr(line, "לא מכיר את " + cls + "." + n + ".", "I don't know " + cls + "." + n + ".");
  }
  function roundEven(v, d){ const f = Math.pow(10, d); const z = v * f; const r = Math.round(z); return (Math.abs(z % 1) === 0.5 ? (r % 2 === 0 ? r : r - 1) : r) / f; }

  // ---- evaluate ----
  function evalInit(init, type, line){
    if (init.k === "arrinit") return buildArr(init, type.n, type.dims, line);
    return ev(init);
  }
  function buildArr(init, et, dims, line){
    if (dims < 1) throw rerr(line, "סוגריים מסולסלים { } עם ערכים מתאימים רק למערך.", "Curly braces { } with values only fit an array.");
    return new Arr(dims > 1 ? et + "[]".repeat(dims - 1) : et, init.items.map(it => it.k === "arrinit" ? buildArr(it, et, dims - 1, line) : (dims > 1 ? ev(it) : coerce(ev(it), { n: et, dims: 0 }, line))));
  }
  function makeArr(et, sizes, extra, line){
    const n0 = sizes[0];
    if (n0 < 0) throw rerr(line, "גודל של מערך לא יכול להיות שלילי (" + n0 + ").", "An array's size can't be negative (" + n0 + ").");
    if (n0 > 1e7) throw rerr(line, "המערך גדול מדי.", "The array is too big.");
    if (sizes.length === 1) return new Arr(extra ? et + "[]".repeat(extra) : et, Array.from({ length: n0 }, () => extra ? null : defaultOf({ n: et, dims: 0 })));
    return new Arr(et + "[]".repeat(sizes.length - 1 + extra), Array.from({ length: n0 }, () => makeArr(et, sizes.slice(1), extra, line)));
  }
  function ev(e){
    switch (e.k) {
      case "lit": return e.v;
      case "istr": return e.parts.map(p => p.s !== undefined ? p.s : (p.fmt ? csSpec(ev(p.e), p.fmt) : show(ev(p.e)))).join("");
      case "name": return readName(e);
      case "this": { const f = frame(); if (!f.self) throw rerr(e.line, "אין this בפעולה סטטית (static).", "There's no this in a static method."); return f.self; }
      case "assign": return doAssign(e);
      case "cond": return truthy(ev(e.c), e.line, e.c.src) ? ev(e.a) : ev(e.b);
      case "bin": {
        if (e.op === "&&") return truthy(ev(e.l), e.line) && truthy(ev(e.r), e.line);
        if (e.op === "||") return truthy(ev(e.l), e.line) || truthy(ev(e.r), e.line);
        if (e.op === "??") { const l = ev(e.l); return l !== null ? l : ev(e.r); }
        const l = ev(e.l), r = ev(e.r);
        switch (e.op) {
          case "==": return equals(l, r); case "!=": return !equals(l, r);
          case "<": case ">": case "<=": case ">=": {
            if (!isNum(l) || !isNum(r)) throw rerr(e.line, "אפשר להשוות " + e.op + " רק בין מספרים (או תווים). למחרוזות משתמשים ב-compareTo.", "You can compare with " + e.op + " only between numbers (or chars). For strings use compareTo.");
            const x = num(l), y = num(r); return e.op === "<" ? x < y : e.op === ">" ? x > y : e.op === "<=" ? x <= y : x >= y;
          }
          case "&": case "|": case "^": if (typeof l === "boolean") return e.op === "&" ? l && r : e.op === "|" ? l || r : l !== r; return arith(e.op, l, r, e.line);
          default: return arith(e.op, l, r, e.line);
        }
      }
      case "un": {
        const v = ev(e.e);
        if (e.op === "!") return !truthy(v, e.line);
        if (e.op === "-") { if (isD(v)) return new D(-v.v); if (!isNum(v)) throw rerr(e.line, "מינוס עובד רק על מספרים.", "Minus works only on numbers."); return wrap(-num(v)); }
        if (e.op === "~") return ~num(v);
        return typeof v === "number" ? v : isD(v) ? v : num(v);
      }
      case "pre": case "post": {
        const old = ev(e.e);
        if (!isNum(old)) throw rerr(e.line, e.op + " עובד רק על מספרים.", e.op + " works only on numbers.");
        const nv = old instanceof D ? new D(old.v + (e.op === "++" ? 1 : -1)) : old instanceof Ch ? new Ch(old.c + (e.op === "++" ? 1 : -1)) : wrap(old + (e.op === "++" ? 1 : -1));
        store(e.e, nv, true);
        return e.k === "pre" ? nv : old;
      }
      case "cast": {
        const v = ev(e.e), t = e.type.n;
        if (t === "int" || t === "long") { if (isD(v)) { if (!isFinite(v.v)) return v.v > 0 ? 2147483647 : -2147483648; return Math.trunc(v.v) | 0; } if (v instanceof Ch) return v.c; if (typeof v === "number") return v; }
        if (t === "double") { if (isNum(v)) return new D(num(v)); }
        if (t === "char") { if (isNum(v)) return new Ch(num(v) & 0xffff); }
        if (t === "String") return v === null ? null : show(v);
        if (t === "boolean" && typeof v === "boolean") return v;
        if (v instanceof Obj) { if (!isA(v.cls, t) && CLS[t]) throw rerr(e.line, "אי אפשר להמיר עצם מסוג " + v.cls + " ל-" + t + ".", "Can't cast an object of type " + v.cls + " to " + t + "."); return v; }
        if (v === null) return null;
        throw rerr(e.line, "אי אפשר להמיר " + typeName(v) + " ל-" + t + ".", "Can't convert " + typeName(v) + " to " + t + ".");
      }
      case "inst": { const v = ev(e.e); return v instanceof Obj && isA(v.cls, e.type.n); }
      case "index": {
        const o = ev(e.o), i = ev(e.i);
        if (typeof o === "string") { const k = num(i); if (k < 0 || k >= o.length) throw rerr(e.line, "אינדקס " + k + " מחוץ למחרוזת באורך " + o.length + ".", "Index " + k + " is outside the string of length " + o.length + "."); return new Ch(o.charCodeAt(k)); }
        return arrGet(o, i, e);
      }
      case "member": return readMember(e);
      case "call": return doCall(e);
      case "new": return instantiate(e.cls, e.args.map(ev), e.line);
      case "newarr": {
        if (e.init) return buildArr(e.init, e.type.n, e.dims.length + e.extra || 1, e.line);
        const sizes = e.dims.map(d => { const v = ev(d); if (typeof v !== "number") throw rerr(e.line, "גודל של מערך חייב להיות מספר שלם.", "An array's size must be a whole number."); return v; });
        return makeArr(e.type.n, sizes, e.extra, e.line);
      }
      case "arrinit": throw rerr(e.line, "{ } עם ערכים כותבים רק כשמגדירים מערך.", "{ } with values is written only when declaring an array.");
      case "ctorcall": throw rerr(e.line, (e.which === "this" ? "this(...)" : "super(...)") + " אפשר לכתוב רק בשורה הראשונה של בנאי.", (e.which === "this" ? "this(...)" : "super(...)") + " can only be in a constructor's first line.");
      case "super": return frame().self;
    }
    throw rerr(e.line, "לא הבנתי את הביטוי הזה.", "I didn't understand this expression.");
  }
  function isA(cls, t){ let c = cls; while (c) { if (c === t) return true; c = CLS[c] && CLS[c].base; } return false; }
  function arrGet(o, i, e){
    if (o === null) throw rerr(e.line, "המערך " + (e.o.src || "") + " הוא null (עוד לא נוצר עם new).", "The array " + (e.o.src || "") + " is null (not created with new yet).");
    if (!(o instanceof Arr)) throw rerr(e.line, (e.o.src || "זה") + " אינו מערך, אי אפשר לכתוב [ ] אחריו.", (e.o.src || "This") + " is not an array, you can't write [ ] after it.");
    const k = num(i);
    if (!Number.isInteger(k)) throw rerr(e.line, "אינדקס של מערך חייב להיות מספר שלם.", "An array index must be a whole number.");
    if (k < 0 || k >= o.a.length) throw rerr(e.line, "אינדקס מחוץ למערך: ניסיתם להגיע ל-" + (e.o.src || "arr") + "[" + k + "], אבל באורך " + o.a.length + " האינדקסים הם 0 עד " + (o.a.length - 1) + ".",
      "Index out of bounds: you tried to reach " + (e.o.src || "arr") + "[" + k + "], but with length " + o.a.length + " the indexes are 0 to " + (o.a.length - 1) + ".");
    return o.a[k];
  }
  function readName(e){
    const s = lookup(e.n);
    if (s) { if (!s.init) throw rerr(e.line, "המשתנה " + e.n + " עוד לא קיבל ערך. צריך לתת לו ערך לפני שמשתמשים בו.", "The variable " + e.n + " hasn't been given a value yet. Give it a value before using it."); return s.v; }
    const f = frame();
    if (f.self && e.n in f.self.f) return f.self.f[e.n];
    const st = staticSlot(f.cls, e.n); if (st) return st.v;
    if (CLS[e.n] || BUILTIN_CLASSES.has(e.n)) return { $cls: e.n };
    throw rerr(e.line, "לא מכיר את " + e.n + ". אולי יש שגיאת כתיב, או שהמשתנה הוגדר בתוך בלוק אחר?", "I don't know " + e.n + ". Maybe a typo, or the variable was declared inside another block?");
  }
  function readMember(e){
    const path = memberPath(e);
    if (path === "Integer.MAX_VALUE" || path === "int.MaxValue" || path === "Int32.MaxValue") return 2147483647;
    if (path === "Integer.MIN_VALUE" || path === "int.MinValue" || path === "Int32.MinValue") return -2147483648;
    if (path === "Math.PI") return new D(Math.PI); if (path === "Math.E") return new D(Math.E);
    if (path === "Double.MAX_VALUE" || path === "double.MaxValue") return new D(Number.MAX_VALUE);
    if (path === "System.out" || path === "System.in") return { $cls: path };
    const o = ev(e.o);
    if (o && o.$cls) { const st = staticSlot(o.$cls, e.n); if (st) return st.v; throw rerr(e.line, "ל-" + o.$cls + " אין שדה סטטי בשם " + e.n + ".", o.$cls + " has no static field named " + e.n + "."); }
    if (o instanceof Arr) { if (e.n === "length" || e.n === "Length") return o.a.length; throw rerr(e.line, "למערך יש רק " + (isCS ? "Length" : "length") + ".", "An array only has " + (isCS ? "Length" : "length") + "."); }
    if (typeof o === "string") { if (e.n === "Length") return o.length; if (e.n === "length") throw rerr(e.line, "במחרוזת ב-Java כותבים length() עם סוגריים.", "For a string in Java write length() with parentheses."); }
    if (o === null) throw rerr(e.line, (e.o.src || "העצם") + " הוא null, אין לו " + e.n + ".", (e.o.src || "The object") + " is null, it has no " + e.n + ".");
    if (o instanceof Obj) { if (e.n in o.f) return o.f[e.n]; if (o.cls === "StringBuilder" && e.n === "Length") return o.f.s.length; }
    throw rerr(e.line, "אין " + e.n + " ב-" + (e.o.src || typeName(o)) + ".", "There's no " + e.n + " in " + (e.o.src || typeName(o)) + ".");
  }
  function memberPath(e){ if (e.k === "name") return e.n; if (e.k === "member") { const p = memberPath(e.o); return p ? p + "." + e.n : null; } return null; }
  function store(target, v, isIncDec){
    if (target.k === "name") {
      const s = lookup(target.n);
      if (s) { s.v = isIncDec ? v : coerce(v, s.type, target.line, target.n); s.init = true; return; }
      const f = frame();
      if (f.self && target.n in f.self.f) { const owner = fieldOwner(f.self.cls, target.n); const fd = owner && owner.fields.find(x => x.name === target.n); f.self.f[target.n] = fd ? coerce(v, fd.type, target.line, target.n) : v; return; }
      const st = staticSlot(f.cls, target.n); if (st) { st.v = coerce(v, st.type, target.line, target.n); return; }
      throw rerr(target.line, "המשתנה " + target.n + " לא הוגדר. צריך להגדיר אותו עם סוג, למשל int " + target.n + " = ...", "The variable " + target.n + " wasn't declared. Declare it with a type, like int " + target.n + " = ...");
    }
    if (target.k === "index") {
      const o = ev(target.o), i = ev(target.i); arrGet(o, i, target);
      const et = o.et; o.a[num(i)] = /\[\]$/.test(et) || et === "Object" ? v : coerce(v, { n: et, dims: 0 }, target.line, "תא במערך");
      return;
    }
    if (target.k === "member") {
      const o = ev(target.o);
      if (o && o.$cls) { const st = staticSlot(o.$cls, target.n); if (st) { st.v = coerce(v, st.type, target.line); return; } }
      if (o === null) throw rerr(target.line, (target.o.src || "העצם") + " הוא null.", (target.o.src || "The object") + " is null.");
      if (o instanceof Obj) { const owner = fieldOwner(o.cls, target.n); const fd = owner && owner.fields.find(x => x.name === target.n); o.f[target.n] = fd ? coerce(v, fd.type, target.line, target.n) : v; return; }
    }
    throw rerr(target.line, "אי אפשר לשים ערך כאן.", "You can't assign a value here.");
  }
  function typeOfTarget(target){
    if (target.k === "name") { const s = lookup(target.n); if (s) return s.type; const f = frame(); if (f.self) { const owner = fieldOwner(f.self.cls, target.n); if (owner) return owner.fields.find(x => x.name === target.n).type; } const st = staticSlot(f.cls, target.n); if (st) return st.type; }
    if (target.k === "index") { const o = ev(target.o); if (o instanceof Arr && !/\[\]$/.test(o.et)) return { n: o.et, dims: 0 }; }
    return null;
  }
  function doAssign(e){
    if (e.op === "=") {
      let v;
      if (e.r.k === "arrinit") { const t = typeOfTarget(e.l); v = buildArr(e.r, t ? t.n : "int", t ? t.dims || 1 : 1, e.line); } else v = ev(e.r);
      store(e.l, v); return v;
    }
    const op = e.op.slice(0, -1), old = ev(e.l), r = ev(e.r);
    let v = arith(op, old, r, e.line);
    v = narrow(v, typeOfTarget(e.l) || { n: typeName(old), dims: 0 });
    store(e.l, v, true); return v;
  }
  function doCall(e){
    const args = () => e.args.map(ev);
    if (!e.o) {
      // a method of this class (or the one it extends)
      const f = frame();
      const cls = f.self ? f.self.cls : f.cls;
      let c = CLS[cls], m = null;
      const a = args();
      while (c && !m) { const ms = c.methods[e.n]; if (ms) m = pickOverload(ms.filter(x => !x.isCtor), a); c = c.base ? CLS[c.base] : null; }
      if (!m && f.cls !== cls) { const ms = CLS[f.cls] && CLS[f.cls].methods[e.n]; if (ms) m = pickOverload(ms, a); }
      if (!m) { const any = Object.values(CLS).some(k => k.methods[e.n]); throw rerr(e.line, any ? "לפעולה " + e.n + " אין גרסה שמקבלת " + a.length + " ערכים." : "אין פעולה בשם " + e.n + ". אולי שגיאת כתיב?", any ? "The method " + e.n + " has no version taking " + a.length + " values." : "There's no method named " + e.n + ". A typo?"); }
      if (!m.isStatic && !f.self) throw rerr(e.line, "אי אפשר לקרוא לפעולה " + e.n + " (שאינה static) מתוך פעולה static. הוסיפו static להגדרה שלה.", "You can't call the method " + e.n + " (not static) from a static method. Add static to its definition.");
      return callMethod(m, m.isStatic ? null : f.self, a, e.line);
    }
    const path = memberPath(e.o);
    if (path === "System.out" || path === "Console") {
      const a = args(); const N = e.n;
      if (N === "println" || N === "WriteLine") { emit((a.length ? (N === "WriteLine" && a.length > 1 ? csFormat(show(a[0]), a.slice(1)) : show(a[0])) : "") + "\n"); return; }
      if (N === "print" || N === "Write") { if (!a.length) throw rerr(e.line, N + " צריך ערך להדפיס.", N + " needs a value to print."); emit(N === "Write" && a.length > 1 ? csFormat(show(a[0]), a.slice(1)) : show(a[0])); return; }
      if (N === "printf" || N === "format") { emit(format(show(a[0]), a.slice(1), e.line)); return; }
      if (N === "ReadLine") { return readLine(e.line); }
      if (N === "Read") { const l = readLine(e.line); return l.length ? l.charCodeAt(0) : -1; }
      throw rerr(e.line, "לא מכיר את " + path + "." + N + ".", "I don't know " + path + "." + N + ".");
    }
    if (e.o.k === "super") {
      const f = frame(); const base = CLS[f.cls] && CLS[f.cls].base;
      const m = base && findMethod(base, e.n, e.args.length);
      if (!m) throw rerr(e.line, "אין פעולה " + e.n + " במחלקת הבסיס.", "There's no method " + e.n + " in the base class.");
      return callMethod(m, f.self, args(), e.line);
    }
    const o = ev(e.o);
    if (o && o.$cls) {
      const cn = o.$cls;
      if (CLS[cn]) { const ms = CLS[cn].methods[e.n]; const a = args(); const m = ms && pickOverload(ms, a); if (!m) throw rerr(e.line, "למחלקה " + cn + " אין פעולה " + e.n + ".", "The class " + cn + " has no method " + e.n + "."); return callMethod(m, null, a, e.line); }
      return callStatic(cn, e.n, args(), e.line);
    }
    if (o === null || o === undefined) throw rerr(e.line, (e.o.src || "העצם") + " הוא null, ולכן אי אפשר לקרוא ל-" + e.n + "(). (NullPointerException)", (e.o.src || "The object") + " is null, so you can't call " + e.n + "(). (NullPointerException)");
    const a = args();
    if (typeof o === "string") return strMethod(o, e.n, a, e.line);
    if (o instanceof Arr) { if (e.n === "clone" || e.n === "Clone") return new Arr(o.et, o.a.slice()); if (e.n === "length") throw rerr(e.line, "ל-מערך כותבים length בלי סוגריים.", "For an array write length without parentheses."); }
    if (isNum(o) || typeof o === "boolean") { if (e.n === "ToString" || e.n === "toString") return show(o); if (e.n === "equals" || e.n === "Equals") return equals(o, a[0]); if (e.n === "compareTo" || e.n === "CompareTo") return Math.sign(num(o) - num(a[0])); }
    if (o instanceof Obj) {
      if (CLS[o.cls]) { const m = findMethod(o.cls, e.n, a.length); if (m) return callMethod(m, o, a, e.line); if (e.n === "equals" || e.n === "Equals") return o === a[0]; if (e.n === "toString" || e.n === "ToString") return objToString(o, 0); if (e.n === "getClass") return o.cls; throw rerr(e.line, "לעצם מסוג " + o.cls + " אין פעולה " + e.n + " שמקבלת " + a.length + " ערכים.", "An object of type " + o.cls + " has no method " + e.n + " taking " + a.length + " values."); }
      return callBuiltinMethod(o, e.n, a, e.line);
    }
    throw rerr(e.line, "אי אפשר לקרוא ל-" + e.n + " על " + typeName(o) + ".", "You can't call " + e.n + " on " + typeName(o) + ".");
  }

  // ---- statements ----
  function exec(s){
    switch (s.k) {
      case "block": { frame().scopes.push(new Map()); try { for (const x of s.body) exec(x); } finally { frame().scopes.pop(); } return; }
      case "empty": return;
      case "var": {
        step(s);
        for (const d of s.decls) {
          const t = d.dims ? Object.assign({}, s.type, { dims: (s.type.dims || 0) + d.dims }) : s.type;
          if (d.init) { let v = d.init.k === "arrinit" ? buildArr(d.init, t.n, t.dims, s.line) : ev(d.init); if (t.n === "var") { declare(d.name, { n: typeName(v).replace("[]", ""), dims: v instanceof Arr ? 1 : 0 }, v, true, s.line); continue; } declare(d.name, t, coerce(v, t, s.line, d.name), true, s.line); }
          else declare(d.name, t, defaultOf(t), false, s.line);
        }
        return;
      }
      case "expr": step(s); ev(s.e); return;
      case "if": { const c = truthy(ev(s.c), s.line, s.c.src); step(s, { cond: s.c.src, val: c }); if (c) exec(s.t); else if (s.e) exec(s.e); return; }
      case "while": {
        while (true) { const c = truthy(ev(s.c), s.line, s.c.src); step(s, { cond: s.c.src, val: c }); if (!c) break; try { exec(s.b); } catch (x) { if (x === BRK) break; if (x === CONT) continue; throw x; } }
        return;
      }
      case "do": {
        while (true) { try { exec(s.b); } catch (x) { if (x === BRK) break; if (x !== CONT) throw x; } const c = truthy(ev(s.c), s.cline, s.c.src); step({ line: s.cline, k: "dowhile", src: "while (" + s.c.src + ")", c: s.c }, { cond: s.c.src, val: c }); if (!c) break; }
        return;
      }
      case "for": {
        frame().scopes.push(new Map());
        try {
          for (const i of s.init) { if (i.k === "var") exec(i); else ev(i.e); }
          while (true) {
            const c = s.c ? truthy(ev(s.c), s.line, s.c.src) : true; step(s, s.c ? { cond: s.c.src, val: c } : null); if (!c) break;
            try { exec(s.b); } catch (x) { if (x === BRK) break; if (x !== CONT) throw x; }
            if (s.upd.length) step({ line: s.line, k: "forupd", src: s.upd.map(u => u.src).join(", "), upd: s.upd });
            for (const u of s.upd) ev(u);
          }
        } finally { frame().scopes.pop(); }
        return;
      }
      case "foreach": {
        const coll = ev(s.e);
        let items;
        if (coll instanceof Arr) items = coll.a; else if (typeof coll === "string") items = Array.from(coll, c => new Ch(c.charCodeAt(0))); else if (coll === null) throw rerr(s.line, "אי אפשר לעבור בלולאה על null.", "You can't loop over null."); else throw rerr(s.line, "בלולאת foreach עוברים על מערך או מחרוזת.", "A foreach loop goes over an array or a string.");
        for (let i = 0; i < items.length; i++) {
          frame().scopes.push(new Map());
          try {
            const t = s.type.n === "var" ? { n: typeName(items[i]), dims: 0 } : s.type;
            declare(s.name, t, coerce(items[i], t, s.line, s.name), true, s.line);
            step(s, { cond: s.name + " = " + brief(items[i]), val: true });
            try { exec(s.b); } catch (x) { if (x === BRK) break; if (x !== CONT) throw x; }
          } finally { frame().scopes.pop(); }
        }
        return;
      }
      case "ret": step(s); throw new Ret(s.e ? ev(s.e) : undefined);
      case "brk": step(s); throw BRK;
      case "cont": step(s); throw CONT;
      case "throw": { step(s); const v = ev(s.e); const msg = v instanceof Obj ? v.cls : show(v); throw rerr(s.line, "התוכנית זרקה חריגה: " + msg, "The program threw an exception: " + msg); }
      case "switch": {
        const v = ev(s.e); step(s, { cond: s.e.src, val: brief(v) });
        let start = s.cases.findIndex(c => c.vals && c.vals.some(x => equals(ev(x), v)));
        if (start < 0) start = s.cases.findIndex(c => !c.vals);
        if (start < 0) return;
        frame().scopes.push(new Map());
        try { for (let i = start; i < s.cases.length; i++) for (const x of s.cases[i].body) exec(x); } catch (x) { if (x !== BRK) throw x; } finally { frame().scopes.pop(); }
        return;
      }
      case "try": { try { exec(s.b); } catch (x) { if (x instanceof CSError && x.kind === "runtime" && s.cb) exec(s.cb); else throw x; } return; }
    }
    throw rerr(s.line, "לא הבנתי את השורה הזו.", "I didn't understand this line.");
  }

  // ---- go ----
  try {
    frames.push({ name: "static", scopes: [new Map()], cls: ast.main, self: null });
    initStatics();
    frames.pop();
    const mc = CLS[ast.main]; const mm = (mc.methods.main || mc.methods.Main).find(x => x.isStatic);
    const argv = mm.params.length ? [new Arr("String", [])] : [];
    callMethod(mm, null, argv, mm.line, { isMain: true });
  } catch (e) {
    if (e instanceof CSError) result.error = e;
    else if (e instanceof RangeError) result.error = rerr(cur.line, "יותר מדי קריאות בתוך קריאות (רקורסיה בלי סוף?). בדקו שיש מקרה בסיס.", "Too many calls inside calls (endless recursion?). Check there's a base case.");
    else throw e;
  }
  result.out = out; result.stepCount = steps;
  if (result.error) { result.error.line = result.error.line || cur.line; if (result.steps.length < MAX_REC + 1) result.steps.push(Object.assign(snapshotSafe(), { err: true })); }
  return result;
  function snapshotSafe(){ try { return snapshot({ line: result.error.line, k: "error" }, null); } catch (e) { return { line: result.error.line, frames: [], out: out.length, heap: {} }; } }
}

function detect(src){
  if (/\bConsole\s*\.|\busing\s+System\b|static\s+void\s+Main\s*\(|\bnamespace\b|\bstring\b(?!\s*\[\s*\]\s*args)|\.Length\b|\bforeach\s*\(/.test(src)) return "cs";
  return "java";
}

// ---------- the trace table: one row each time a variable or the output changes ----------
function traceTable(res, opts){
  opts = opts || {};
  const steps = res.steps; if (!steps.length) return { cols: [], rows: [] };
  // which method's variables: main by default (the outermost frame), or a method by name
  const want = s => { if (!s.frames.length) return null; if (opts.frame) { for (let k = s.frames.length - 1; k >= 0; k--) if (s.frames[k].name === opts.frame) return k === s.frames.length - 1 ? s.frames[k] : null; return null; } return s.frames.length === 1 ? s.frames[0] : null; };
  const cols = [], colSet = new Set(), rows = [];
  let prev = {}, prevOut = 0, last = -1, pending = null;
  const out = res.out;
  const condOf = st => st && st.ev && st.ev.cond !== undefined && st.node && /^(while|for|if|dowhile|foreach|switch)$/.test(st.node.k) ? { text: st.ev.cond, val: st.ev.val } : null;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i], f = want(s);
    if (!f) continue;
    const vals = {}; for (const [k, v] of f.vars) if (v !== "?" && !/^this\./.test(k)) vals[k] = v;
    const changed = {}; let any = false;
    for (const k in vals) if (prev[k] !== vals[k]) { changed[k] = vals[k]; any = true; if (!colSet.has(k)) { colSet.add(k); cols.push(k); } }
    const printed = s.out > prevOut ? out.slice(prevOut, s.out) : "";
    if (last >= 0) add(last, changed, printed, condOf(steps[last]), any);
    prev = vals; prevOut = s.out; last = i;
  }
  if (last >= 0) add(last, {}, "", condOf(steps[last]), false);
  if (pending) rows.push(pending);
  // every row also carries the values of all the columns at that moment
  const cur = {}; for (const r of rows) { Object.assign(cur, r.changed); r.vals = Object.assign({}, cur); }
  return { cols, rows };
  // a condition that changed nothing waits and joins the next row (like a row of a trace table on paper)
  function add(st, changed, printed, cond, any){
    if (cond && !any && !printed) { if (pending) rows.push(pending); pending = { step: st, line: steps[st].line, changed: {}, printed: "", cond }; return; }
    if (!any && !printed) return;
    if (pending) { const r = pending; pending = null; r.changed = changed; r.printed = printed; r.step2 = st; rows.push(r); return; }
    rows.push({ step: st, line: steps[st].line, changed, printed, cond: null });
  }
}

const api = { run, parse, lex, detect, traceTable, fmtDouble, D, Ch, Arr, Obj, CSError };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CodeEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
