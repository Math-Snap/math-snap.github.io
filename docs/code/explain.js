/* Code Snap: explains, in plain words, what the line that's about to run does (Hebrew and English). */
(function(root){
"use strict";
const q = s => "⁦" + s + "⁩"; // keep code left-to-right inside Hebrew text

function callWords(e, he){
  const path = pathOf(e.o);
  const arg = e.args && e.args[0] ? q(e.args[0].src || "") : "";
  if (path === "System.out" || path === "Console") {
    if (/^(println|WriteLine)$/.test(e.n)) return he ? (arg ? "מדפיסים את " + arg + " ויורדים שורה." : "מדפיסים שורה ריקה.") : (arg ? "Print " + arg + " and go to a new line." : "Print an empty line.");
    if (/^(print|Write)$/.test(e.n)) return he ? "מדפיסים את " + arg + " בלי לרדת שורה." : "Print " + arg + " without a new line.";
    if (e.n === "printf") return he ? "מדפיסים לפי תבנית (printf): כל %d / %f / %s מוחלף בערך הבא." : "Print with a pattern (printf): each %d / %f / %s is replaced by the next value.";
    if (e.n === "ReadLine") return he ? "קוראים שורה מהקלט." : "Read a line from the input.";
  }
  const m = { nextInt: ["קוראים מספר שלם מהקלט.", "Read a whole number from the input."], nextDouble: ["קוראים מספר עשרוני מהקלט.", "Read a decimal number from the input."], nextLine: ["קוראים שורה מהקלט.", "Read a line from the input."], next: ["קוראים מילה מהקלט.", "Read a word from the input."],
    push: ["דוחפים ערך לראש המחסנית.", "Push a value onto the top of the stack."], Push: ["דוחפים ערך לראש המחסנית.", "Push a value onto the top of the stack."], pop: ["מוציאים את הערך שבראש המחסנית.", "Pop the value at the top of the stack."], Pop: ["מוציאים את הערך שבראש המחסנית.", "Pop the value at the top of the stack."],
    insert: ["מכניסים ערך לסוף התור.", "Insert a value at the end of the queue."], Insert: ["מכניסים ערך לסוף התור.", "Insert a value at the end of the queue."], remove: ["מוציאים את הערך שבראש התור.", "Remove the value at the front of the queue."], Remove: ["מוציאים את הערך שבראש התור.", "Remove the value at the front of the queue."],
    setNext: ["מחברים את החוליה לחוליה אחרת (משנים את next).", "Link the node to another node (change next)."], SetNext: ["מחברים את החוליה לחוליה אחרת (משנים את next).", "Link the node to another node (change next)."],
    setValue: ["משנים את הערך שבחוליה.", "Change the value in the node."], SetValue: ["משנים את הערך שבחוליה.", "Change the value in the node."] };
  if (m[e.n]) return he ? m[e.n][0] : m[e.n][1];
  return he ? "קוראים לפעולה " + q(e.n + "(" + (e.args || []).map(a => a.src).join(", ") + ")") + "." : "Call the method " + q(e.n + "(" + (e.args || []).map(a => a.src).join(", ") + ")") + ".";
}
function pathOf(e){ if (!e) return null; if (e.k === "name") return e.n; if (e.k === "member") { const p = pathOf(e.o); return p ? p + "." + e.n : null; } return null; }

function exprWords(e, he){
  if (!e) return "";
  if (e.k === "assign") {
    const L = q(e.l.src || ""), R = q(e.r.src || "");
    const ops = { "+=": ["מוסיפים", "add", "ל-", "to"], "-=": ["מחסירים", "subtract", "מ-", "from"], "*=": ["כופלים את", "multiply", "פי", "by"], "/=": ["מחלקים את", "divide", "ב-", "by"], "%=": ["שמים ב-", "put in", "את השארית מחלוקה ב-", "the remainder of dividing by"] };
    if (e.op === "=") {
      if (e.r.k === "call" || e.r.k === "new") return (he ? "מחשבים את " + R + " ושמים את התוצאה ב-" + L + "." : "Work out " + R + " and put the result in " + L + ".") + (e.r.k === "new" ? (he ? " (new יוצר עצם חדש בזיכרון)" : " (new creates a new object in memory)") : "");
      return he ? "שמים ב-" + L + " את הערך של " + R + "." : "Put the value of " + R + " into " + L + ".";
    }
    if (e.op === "+=") return he ? "מוסיפים " + R + " ל-" + L + " (כמו " + q(e.l.src + " = " + e.l.src + " + " + e.r.src) + ")." : "Add " + R + " to " + L + " (like " + q(e.l.src + " = " + e.l.src + " + " + e.r.src) + ").";
    if (e.op === "-=") return he ? "מחסירים " + R + " מ-" + L + "." : "Subtract " + R + " from " + L + ".";
    if (e.op === "*=") return he ? "כופלים את " + L + " ב-" + R + "." : "Multiply " + L + " by " + R + ".";
    if (e.op === "/=") return he ? "מחלקים את " + L + " ב-" + R + "." : "Divide " + L + " by " + R + ".";
    if (e.op === "%=") return he ? "שמים ב-" + L + " את השארית שלו בחלוקה ב-" + R + "." : "Put in " + L + " its remainder when divided by " + R + ".";
    return he ? "משנים את " + L + "." : "Change " + L + ".";
  }
  if (e.k === "post" || e.k === "pre") return e.op === "++" ? (he ? "מגדילים את " + q(e.e.src) + " ב-1." : "Increase " + q(e.e.src) + " by 1.") : (he ? "מקטינים את " + q(e.e.src) + " ב-1." : "Decrease " + q(e.e.src) + " by 1.");
  if (e.k === "call") return callWords(e, he);
  return he ? "מחשבים את " + q(e.src || "") + "." : "Work out " + q(e.src || "") + ".";
}

function explain(step, lang){
  const he = lang !== "en"; const n = step && step.node; if (!n) return "";
  const ev = step.ev;
  switch (n.k) {
    case "var": {
      const d = n.decls[0], t = n.type.n + "[]".repeat(n.type.dims || 0);
      const many = n.decls.length > 1;
      if (!d.init) return he ? "מגדירים משתנה " + q(d.name) + " מסוג " + q(t) + " (עוד בלי ערך)." : "Declare a variable " + q(d.name) + " of type " + q(t) + " (no value yet).";
      if (d.init.k === "newarr") return he ? "יוצרים מערך חדש בזיכרון ו-" + q(d.name) + " מצביע עליו." + (d.init.dims && d.init.dims.length ? " כל התאים מתחילים ב" + (n.type.n === "int" || n.type.n === "double" ? "-0" : n.type.n === "boolean" ? "-false" : "-null") + "." : "") : "Create a new array in memory; " + q(d.name) + " points to it." + (d.init.dims && d.init.dims.length ? " All cells start at " + (n.type.n === "int" || n.type.n === "double" ? "0" : n.type.n === "boolean" ? "false" : "null") + "." : "");
      if (d.init.k === "arrinit") return he ? "יוצרים מערך עם הערכים " + q(d.init.src || "{…}") + "." : "Create an array with the values " + q(d.init.src || "{…}") + ".";
      if (d.init.k === "new") return he ? "יוצרים עצם חדש מסוג " + q(d.init.cls) + " (הבנאי רץ), ו-" + q(d.name) + " מצביע עליו." : "Create a new " + q(d.init.cls) + " object (its constructor runs); " + q(d.name) + " points to it.";
      if (d.init.k === "call" && /^(nextInt|nextDouble|nextLine|next|ReadLine)$/.test(d.init.n)) return he ? "קוראים ערך מהקלט ושומרים אותו ב-" + q(d.name) + "." : "Read a value from the input and keep it in " + q(d.name) + ".";
      return (he ? "מגדירים " + q(d.name) + " מסוג " + q(t) + " ושמים בו " + q(d.init.src || "") + "." : "Declare " + q(d.name) + " of type " + q(t) + " and put " + q(d.init.src || "") + " in it.") + (many ? (he ? " (ועוד משתנים באותה שורה)" : " (and more variables on the same line)") : "");
    }
    case "expr": return exprWords(n.e, he);
    case "if": return he ? "בודקים את התנאי " + q(n.c.src) + ": " + (ev && ev.val ? "אמת (true), אז נכנסים לחלק של ה-if." : "שקר (false), אז " + (n.e ? "הולכים ל-else." : "מדלגים על הבלוק.")) : "Check the condition " + q(n.c.src) + ": " + (ev && ev.val ? "true, so we go into the if part." : "false, so " + (n.e ? "we go to the else." : "we skip the block."));
    case "while": return he ? "תנאי הלולאה " + q(n.c.src) + " הוא " + (ev && ev.val ? "true: עוד סיבוב בלולאה." : "false: יוצאים מהלולאה.") : "The loop condition " + q(n.c.src) + " is " + (ev && ev.val ? "true: one more round." : "false: we leave the loop.");
    case "dowhile": return he ? "בסוף הסיבוב בודקים " + q(n.c.src) + ": " + (ev && ev.val ? "true, חוזרים להתחלה." : "false, יוצאים.") : "At the end of the round check " + q(n.c.src) + ": " + (ev && ev.val ? "true, back to the start." : "false, we leave.");
    case "for": return n.c ? (he ? "לולאת for: בודקים " + q(n.c.src) + ": " + (ev && ev.val ? "true, נכנסים לסיבוב." : "false, הלולאה נגמרת.") : "for loop: check " + q(n.c.src) + ": " + (ev && ev.val ? "true, run a round." : "false, the loop ends.")) : (he ? "לולאת for בלי תנאי." : "A for loop without a condition.");
    case "forupd": return he ? "סוף הסיבוב: מבצעים " + q(n.src) + " ואז חוזרים לבדוק את התנאי." : "End of the round: do " + q(n.src) + " and go back to check the condition.";
    case "foreach": return he ? "הסיבוב הבא בלולאה: " + q(ev ? ev.cond : n.name) + "." : "Next round of the loop: " + q(ev ? ev.cond : n.name) + ".";
    case "ret": return n.e ? (he ? "מחזירים את " + q(n.e.src) + " למי שקרא לפעולה, והפעולה נגמרת." : "Return " + q(n.e.src) + " to whoever called the method; the method ends.") : (he ? "יוצאים מהפעולה." : "Leave the method.");
    case "brk": return he ? "break: יוצאים מיד מהלולאה (או מה-switch)." : "break: leave the loop (or the switch) right now.";
    case "cont": return he ? "continue: מדלגים לסיבוב הבא של הלולאה." : "continue: skip to the next round of the loop.";
    case "switch": return he ? "בודקים את הערך של " + q(n.e.src) + " (" + (ev ? ev.val : "") + ") וקופצים ל-case המתאים." : "Check the value of " + q(n.e.src) + " (" + (ev ? ev.val : "") + ") and jump to the matching case.";
    case "throw": return he ? "זורקים חריגה: התוכנית נעצרת עם שגיאה." : "Throw an exception: the program stops with an error.";
    case "end": return he ? "התוכנית הגיעה לסוף." : "The program reached its end.";
    case "error": return he ? "כאן התוכנית נעצרה בגלל שגיאה." : "Here the program stopped because of an error.";
  }
  return "";
}

const api = { explain };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CodeExplain = api;
})(typeof window !== "undefined" ? window : globalThis);
