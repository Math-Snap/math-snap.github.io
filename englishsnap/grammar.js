/* English Snap grammar engine: verb forms (V1/V2/V3), every tense, active and passive, conditionals,
   reported speech, comparatives, and exercise makers. Exercises are made fresh each time from these rules,
   and the right answer is worked out by the same rules, so it's never typed in by hand. */
(function(root){
"use strict";

// ---------- irregular verbs: V1, V2, V3, Hebrew ----------
const IRR = `be|was/were|been|להיות
become|became|become|להפוך ל-
begin|began|begun|להתחיל
bite|bit|bitten|לנשוך
blow|blew|blown|לנשוב
break|broke|broken|לשבור
bring|brought|brought|להביא
build|built|built|לבנות
burn|burnt/burned|burnt/burned|לשרוף
buy|bought|bought|לקנות
catch|caught|caught|לתפוס
choose|chose|chosen|לבחור
come|came|come|לבוא
cost|cost|cost|לעלות (מחיר)
cut|cut|cut|לחתוך
deal|dealt|dealt|להתמודד
dig|dug|dug|לחפור
do|did|done|לעשות
draw|drew|drawn|לצייר
dream|dreamt/dreamed|dreamt/dreamed|לחלום
drink|drank|drunk|לשתות
drive|drove|driven|לנהוג
eat|ate|eaten|לאכול
fall|fell|fallen|ליפול
feed|fed|fed|להאכיל
feel|felt|felt|להרגיש
fight|fought|fought|להילחם
find|found|found|למצוא
fly|flew|flown|לעוף, לטוס
forbid|forbade|forbidden|לאסור
forget|forgot|forgotten|לשכוח
forgive|forgave|forgiven|לסלוח
freeze|froze|frozen|לקפוא
get|got|got/gotten|לקבל, להשיג
give|gave|given|לתת
go|went|gone|ללכת
grow|grew|grown|לגדול, לגדל
hang|hung|hung|לתלות
have|had|had|שיש ל-
hear|heard|heard|לשמוע
hide|hid|hidden|להסתיר, להתחבא
hit|hit|hit|להכות, לפגוע
hold|held|held|להחזיק
hurt|hurt|hurt|לפגוע, לכאוב
keep|kept|kept|לשמור
know|knew|known|לדעת, להכיר
lay|laid|laid|להניח
lead|led|led|להוביל
learn|learnt/learned|learnt/learned|ללמוד
leave|left|left|לעזוב
lend|lent|lent|להשאיל
let|let|let|להרשות
lie|lay|lain|לשכב
light|lit|lit|להדליק
lose|lost|lost|לאבד, להפסיד
make|made|made|לעשות, להכין
mean|meant|meant|להתכוון
meet|met|met|לפגוש
pay|paid|paid|לשלם
put|put|put|לשים
quit|quit|quit|להפסיק, לעזוב
read|read|read|לקרוא
ride|rode|ridden|לרכוב
ring|rang|rung|לצלצל
rise|rose|risen|לעלות, לקום
run|ran|run|לרוץ
say|said|said|לומר
see|saw|seen|לראות
seek|sought|sought|לחפש
sell|sold|sold|למכור
send|sent|sent|לשלוח
set|set|set|לקבוע, להציב
shake|shook|shaken|לנער
shine|shone|shone|לזרוח
shoot|shot|shot|לירות
show|showed|shown|להראות
shut|shut|shut|לסגור
sing|sang|sung|לשיר
sink|sank|sunk|לשקוע
sit|sat|sat|לשבת
sleep|slept|slept|לישון
slide|slid|slid|להחליק
speak|spoke|spoken|לדבר
spend|spent|spent|לבזבז, לבלות
spread|spread|spread|להפיץ
stand|stood|stood|לעמוד
steal|stole|stolen|לגנוב
stick|stuck|stuck|להדביק
sting|stung|stung|לעקוץ
strike|struck|struck|להכות
swear|swore|sworn|להישבע
sweep|swept|swept|לטאטא
swim|swam|swum|לשחות
take|took|taken|לקחת
teach|taught|taught|ללמד
tear|tore|torn|לקרוע
tell|told|told|לספר
think|thought|thought|לחשוב
throw|threw|thrown|לזרוק
understand|understood|understood|להבין
wake|woke|woken|להתעורר
wear|wore|worn|ללבוש
win|won|won|לנצח, לזכות
write|wrote|written|לכתוב`.split("\n").map(l => { const [v1, v2, v3, he] = l.split("|"); return { v1, v2, v3, he }; });
const IRR_BY = Object.fromEntries(IRR.map(v => [v.v1, v]));
const first = s => s.split("/")[0];

// ---------- spelling rules ----------
const VOW = /[aeiou]/;
const DOUBLE = new Set(["begin", "prefer", "admit", "occur", "refer", "regret", "forget", "permit", "control", "commit", "plan", "stop", "shop", "drop", "chat", "hug", "rob", "jog", "swim", "run", "sit", "get", "put", "cut", "hit", "win", "dig", "travel"]);
function doubles(v){
  if (DOUBLE.has(v)) return true;
  // one syllable, consonant-vowel-consonant at the end (not w, x, y): stop → stopped
  const m = v.match(/^[^aeiou]*[aeiou][^aeiouwxy]$/);
  return !!m && v.length <= 4 && !/^(open|visit|listen|happen|enter|answer)$/.test(v);
}
function s3(v){
  if (v === "be") return "is"; if (v === "have") return "has";
  if (/(s|x|z|ch|sh|o)$/.test(v)) return v + "es";
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ies";
  return v + "s";
}
function ing(v){
  if (v === "be") return "being";
  if (/ie$/.test(v)) return v.slice(0, -2) + "ying";
  if (/[^aeiouy]e$/.test(v) && !/(ee|ye|oe)$/.test(v) && v !== "be") return v.slice(0, -1) + "ing";
  if (doubles(v)) return v + v.slice(-1) + "ing";
  return v + "ing";
}
function ed(v){
  if (/e$/.test(v)) return v + "d";
  if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + "ied";
  if (doubles(v)) return v + v.slice(-1) + "ed";
  return v + "ed";
}
const V2 = v => IRR_BY[v] ? first(IRR_BY[v].v2) : ed(v);
const V3 = v => IRR_BY[v] ? first(IRR_BY[v].v3.replace("got/gotten", "got")) : ed(v);
const isIrregular = v => !!IRR_BY[v];

// ---------- subjects ----------
// p: person 1/2/3, n: s(ingular)/p(lural)
const SUBJ = {
  I: { p: 1, n: "s", obj: "me", poss: "my", he: "אני" }, you: { p: 2, n: "p", obj: "you", poss: "your", he: "אתה/את" },
  he: { p: 3, n: "s", obj: "him", poss: "his", he: "הוא" }, she: { p: 3, n: "s", obj: "her", poss: "her", he: "היא" }, it: { p: 3, n: "s", obj: "it", poss: "its", he: "זה" },
  we: { p: 1, n: "p", obj: "us", poss: "our", he: "אנחנו" }, they: { p: 3, n: "p", obj: "them", poss: "their", he: "הם" },
};
const PLURAL = /^(people|children|police|men|women|teeth|feet|mice|sheep|fish)$/i;
function subj(s){
  const k = s === "I" ? "I" : s.toLowerCase(); if (SUBJ[k]) return Object.assign({ text: s }, SUBJ[k]);
  // plural: "A and B", a last word like phones/children, or "millions of …"
  const last = s.trim().split(/\s+/).pop(), firstW = s.trim().split(/\s+/)[0].toLowerCase();
  const plural = /\band\b/.test(s) || PLURAL.test(last) || (/s$/i.test(last) && !/(ss|us|is|ics|news)$/i.test(last) && !NAMES.has(s.trim())) || /^(millions|thousands|hundreds|both|these|those|many)$/.test(firstW);
  return { text: s, p: 3, n: plural ? "p" : "s", obj: s, poss: s + "'s" };
}
const third = S => S.p === 3 && S.n === "s";
function beNow(S){ return S.text === "I" ? "am" : third(S) ? "is" : "are"; }
function bePast(S){ return S.text === "I" || third(S) ? "was" : "were"; }
function haveNow(S){ return third(S) ? "has" : "have"; }

// ---------- tenses ----------
const TENSES = {
  presS: { he: "הווה פשוט", en: "Present simple" }, presP: { he: "הווה מתמשך", en: "Present progressive" },
  pastS: { he: "עבר פשוט", en: "Past simple" }, pastP: { he: "עבר מתמשך", en: "Past progressive" },
  presPerf: { he: "הווה מושלם", en: "Present perfect" }, pastPerf: { he: "עבר מושלם", en: "Past perfect" },
  will: { he: "עתיד (will)", en: "Future (will)" }, going: { he: "עתיד (going to)", en: "Future (going to)" },
};
/** The verb part for a subject, verb and tense. opts: { neg, q (question), passive, modal } → { pre, main, text } */
function conj(S, v, tense, opts){
  opts = opts || {}; S = typeof S === "string" ? subj(S) : S;
  const neg = !!opts.neg, q = !!opts.q, pas = !!opts.passive;
  let aux = [], main;
  if (opts.modal) { aux = [opts.modal]; main = pas ? ["be", V3(v)] : [v]; }
  else if (pas) {
    switch (tense) {
      case "presS": aux = [beNow(S)]; main = [V3(v)]; break;
      case "presP": aux = [beNow(S)]; main = ["being", V3(v)]; break;
      case "pastS": aux = [bePast(S)]; main = [V3(v)]; break;
      case "pastP": aux = [bePast(S)]; main = ["being", V3(v)]; break;
      case "presPerf": aux = [haveNow(S)]; main = ["been", V3(v)]; break;
      case "pastPerf": aux = ["had"]; main = ["been", V3(v)]; break;
      case "will": aux = ["will"]; main = ["be", V3(v)]; break;
      case "going": aux = [beNow(S)]; main = ["going to be", V3(v)]; break;
    }
  } else {
    switch (tense) {
      case "presS":
        if (v === "be") { aux = [beNow(S)]; main = []; break; }
        if (neg || q) { aux = [third(S) ? "does" : "do"]; main = [v]; } else { aux = []; main = [third(S) ? s3(v) : v]; }
        break;
      case "pastS":
        if (v === "be") { aux = [bePast(S)]; main = []; break; }
        if (neg || q) { aux = ["did"]; main = [v]; } else { aux = []; main = [V2(v)]; }
        break;
      case "presP": aux = [beNow(S)]; main = [ing(v)]; break;
      case "pastP": aux = [bePast(S)]; main = [ing(v)]; break;
      case "presPerf": aux = [haveNow(S)]; main = [V3(v)]; break;
      case "pastPerf": aux = ["had"]; main = [V3(v)]; break;
      case "will": aux = ["will"]; main = [v]; break;
      case "going": aux = [beNow(S)]; main = ["going to", v]; break;
    }
  }
  if (neg) { if (aux.length) aux = [aux[0] + " not"].concat(aux.slice(1)); }
  const words = aux.concat(main);
  return { aux, main, text: words.join(" ").replace(/\s+/g, " ").trim(), first: aux[0] || null };
}
function sentence(subject, v, rest, tense, opts){
  const S = subj(subject); const c = conj(S, v, tense, opts);
  let s;
  if (opts && opts.q) { const [a, ...more] = c.text.split(" "); s = cap(a) + " " + (S.text === "I" ? "I" : low(S.text)) + " " + more.join(" ") + (rest ? " " + rest : "") + "?"; }
  else s = cap(S.text) + " " + c.text + (rest ? " " + rest : "") + ".";
  return s.replace(/\s+/g, " ").replace(/ ([?.])$/, "$1");
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
// names keep their capital letter in the middle of a sentence; other words don't
const NAMES = new Set(["I", "Dana", "Tom", "Maya", "Shakespeare", "Hamlet", "English", "London", "Paris", "Rome", "China", "Asia", "Haifa", "Eilat", "Tel", "Israel"]);
const low = s => NAMES.has(s.split(" ")[0]) ? s : s.charAt(0).toLowerCase() + s.slice(1);

// ---------- comparatives ----------
const ADJ_IRR = { good: ["better", "the best"], bad: ["worse", "the worst"], far: ["farther", "the farthest"], many: ["more", "the most"], much: ["more", "the most"], little: ["less", "the least"] };
const ADJ_LONG = new Set(["beautiful", "expensive", "interesting", "important", "dangerous", "difficult", "comfortable", "famous", "popular", "modern", "careful", "boring", "exciting", "delicious", "intelligent", "useful", "polite", "honest", "patient", "crowded", "tired", "bored", "surprised", "interested"]);
function comp(a){
  if (ADJ_IRR[a]) return ADJ_IRR[a][0];
  if (ADJ_LONG.has(a)) return "more " + a;
  if (/[^aeiou]y$/.test(a)) return a.slice(0, -1) + "ier";
  if (/e$/.test(a)) return a + "r";
  if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(a)) return a + a.slice(-1) + "er";
  return a + "er";
}
function sup(a){
  if (ADJ_IRR[a]) return ADJ_IRR[a][1];
  if (ADJ_LONG.has(a)) return "the most " + a;
  if (/[^aeiou]y$/.test(a)) return "the " + a.slice(0, -1) + "iest";
  if (/e$/.test(a)) return "the " + a + "st";
  if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(a)) return "the " + a + a.slice(-1) + "est";
  return "the " + a + "est";
}

// ---------- word banks for exercises ----------
const ACTS = [ // verb + rest, for tense practice
  ["play", "football"], ["eat", "breakfast"], ["write", "a letter"], ["watch", "TV"], ["read", "a book"], ["go", "to school"], ["study", "for the test"], ["drink", "coffee"],
  ["swim", "in the pool"], ["buy", "new shoes"], ["take", "the bus"], ["make", "a cake"], ["do", "homework"], ["visit", "my grandparents"], ["clean", "the room"], ["cook", "dinner"],
  ["run", "in the park"], ["fly", "to London"], ["see", "a movie"], ["travel", "abroad"], ["listen", "to music"], ["work", "in the garden"], ["sleep", "late"], ["ride", "a bike"],
  ["sing", "a song"], ["draw", "a picture"], ["wash", "the dishes"], ["call", "a friend"], ["teach", "English"], ["try", "a new game"], ["carry", "the bags"], ["stop", "the car"],
];
const SUBJS = ["I", "you", "he", "she", "we", "they", "Dana", "My brother", "The students", "Tom and Maya", "Our teacher", "My parents"];
const MARK = {
  presS: ["every day", "every morning", "on Sundays", "twice a week", "usually"], presP: ["now", "at the moment", "right now"],
  pastS: ["yesterday", "last week", "two days ago", "last summer", "in 2020"], pastP: ["at 8 o'clock last night", "when the phone rang", "all evening yesterday"],
  presPerf: ["already", "just", "since Monday", "for three years", "this week"], pastPerf: ["before the guests arrived", "by the time we came", "before lunch"],
  will: ["tomorrow", "next year", "one day", "soon"], going: ["tomorrow", "next week", "this weekend"],
};
// active sentences that can become passive: [agent, verb, object, rest]
const PAS = [
  ["The chef", "cook", "dinner", ""], ["Shakespeare", "write", "Hamlet", ""], ["The police", "catch", "the thief", ""], ["My mother", "bake", "the cake", ""], ["Workers", "build", "the bridge", ""],
  ["The teacher", "check", "the tests", ""], ["Millions of people", "watch", "the game", ""], ["Someone", "steal", "my bike", ""], ["The children", "break", "the window", ""], ["The company", "make", "these phones", "in China"],
  ["They", "speak", "English", "in many countries"], ["The students", "clean", "the classroom", ""], ["A dog", "bite", "the boy", ""], ["The doctor", "examine", "the patients", ""], ["People", "grow", "rice", "in Asia"],
  ["The mayor", "open", "the new library", ""], ["Dana", "paint", "this picture", ""], ["The wind", "blow", "the leaves", "away"], ["My grandfather", "plant", "those trees", ""], ["The manager", "send", "the emails", ""],
  ["Thousands of tourists", "visit", "the museum", ""], ["The judge", "punish", "the criminal", ""], ["Somebody", "find", "the keys", ""], ["The boy", "eat", "the cookies", ""], ["They", "sell", "fresh bread", "here"],
];
const GENERIC = new Set(["someone", "somebody", "people", "they", "nobody"]);
const ADJS = [["big", "Tel Aviv", "Eilat"], ["tall", "my brother", "me"], ["cold", "winter", "autumn"], ["expensive", "a car", "a bike"], ["easy", "this test", "the last one"], ["good", "your idea", "mine"], ["bad", "the traffic today", "yesterday"], ["interesting", "this book", "that movie"], ["fast", "a plane", "a train"], ["happy", "Dana", "yesterday"], ["hot", "August", "May"], ["beautiful", "the sea", "the city"], ["heavy", "my bag", "yours"], ["dangerous", "a lion", "a cat"], ["young", "Maya", "her sister"], ["far", "London", "Rome"]];

// ---------- exercise makers ----------
const R = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s || "").toLowerCase().replace(/[’`]/g, "'").replace(/[.?!,]+/g, " ").replace(/\bwon't\b/g, "will not").replace(/\bdon't\b/g, "do not").replace(/\bdoesn't\b/g, "does not").replace(/\bdidn't\b/g, "did not").replace(/\bisn't\b/g, "is not").replace(/\baren't\b/g, "are not").replace(/\bwasn't\b/g, "was not").replace(/\bweren't\b/g, "were not").replace(/\bhaven't\b/g, "have not").replace(/\bhasn't\b/g, "has not").replace(/\bhadn't\b/g, "had not").replace(/\bcan't\b/g, "cannot").replace(/\bcan not\b/g, "cannot").replace(/\bi'm\b/g, "i am").replace(/\b(he|she|it)'s\b/g, "$1 is").replace(/\b(we|you|they)'re\b/g, "$1 are").replace(/\s+/g, " ").trim();
const same = (a, b) => norm(a) === norm(b);

/** An exercise: { kind: "fill"|"choice"|"write", q: {he,en} instructions, prompt (the sentence with ___), answer (or answers[]), options?, why: {he,en} } */
function exTense(tenses){
  const tense = R(tenses), [v, rest] = R(ACTS), sj = R(SUBJS);
  const neg = tense !== "pastPerf" && Math.random() < 0.2, q = !neg && Math.random() < 0.15 && tense !== "pastPerf";
  const mk = R(MARK[tense].filter(m => !(neg && /one day|soon/.test(m)))); const S = subj(sj); const c = conj(S, v, tense, { neg, q });
  let prompt, answer;
  if (tense === "pastPerf") { const [v2, rest2] = R(ACTS.filter(a => a[0] !== v)); prompt = cap(S.text) + " ___ (" + v + ") " + rest + " " + mk + "."; answer = c.text; }
  else if (q) { prompt = "___ " + low(S.text) + " ___ (" + v + ") " + rest + " " + mk + "?"; const [a, ...more] = c.text.split(" "); answer = [cap(a), more.join(" ")]; }
  else { prompt = cap(S.text) + " ___ (" + v + (neg ? ", not" : "") + ") " + rest + " " + mk + "."; answer = c.text; }
  const why = { he: TENSES[tense].he + ": " + whyTense(tense, S, v, true), en: TENSES[tense].en + ": " + whyTense(tense, S, v, false) };
  return { kind: "fill", topic: tense, prompt, answer, why, full: q ? sentence(sj, v, rest + " " + mk, tense, { q }) : sentence(sj, v, rest + " " + mk, tense, { neg }) };
}
function whyTense(t, S, v, he){
  const th = third(S);
  switch (t) {
    case "presS": return he ? "דבר שקורה באופן קבוע (כל יום, בדרך כלל)." + (th ? " עם he/she/it מוסיפים s לפועל, ובשלילה/שאלה does." : " עם I/you/we/they הפועל בצורה הבסיסית, ובשלילה/שאלה do.") : "Something that happens regularly (every day, usually)." + (th ? " With he/she/it add s to the verb; in negatives/questions use does." : " With I/you/we/they the verb is in its base form; in negatives/questions use do.");
    case "presP": return he ? "קורה עכשיו: am/is/are + V-ing (" + ing(v) + ")." : "Happening now: am/is/are + V-ing (" + ing(v) + ").";
    case "pastS": return he ? "קרה והסתיים בעבר: V2 (" + V2(v) + "). בשלילה ובשאלה: did + V1." : "Happened and finished in the past: V2 (" + V2(v) + "). In negatives and questions: did + V1.";
    case "pastP": return he ? "היה באמצע לקרות ברגע בעבר: was/were + V-ing." : "Was in the middle of happening at a moment in the past: was/were + V-ing.";
    case "presPerf": return he ? "מהעבר ועד עכשיו, או עם already/just/since/for: has/have + V3 (" + V3(v) + ")." : "From the past until now, or with already/just/since/for: has/have + V3 (" + V3(v) + ").";
    case "pastPerf": return he ? "קרה לפני דבר אחר בעבר: had + V3 (" + V3(v) + ")." : "Happened before another past event: had + V3 (" + V3(v) + ").";
    case "will": return he ? "עתיד, החלטה או ניבוי: will + V1." : "Future, a decision or a prediction: will + V1.";
    case "going": return he ? "תוכנית לעתיד: am/is/are going to + V1." : "A plan for the future: am/is/are going to + V1.";
  }
  return "";
}
function passiveOf(item, tense){
  const [agent, v, object, rest] = item;
  const objS = subj(object.replace(/^(him|her|them|me|us)$/, m => ({ him: "he", her: "she", them: "they", me: "I", us: "we" })[m]));
  const c = conj(objS, v, tense, { passive: true });
  const by = GENERIC.has(agent.toLowerCase()) ? "" : " by " + low(agent);
  return { text: cap(objS.text) + " " + c.text + (rest ? " " + rest : "") + by + ".", noBy: cap(objS.text) + " " + c.text + (rest ? " " + rest : "") + ".", generic: !by };
}
function exPassive(tenses){
  const tense = R(tenses), item = R(PAS);
  const active = sentence(item[0], item[1], item[2] + (item[3] ? " " + item[3] : ""), tense);
  const p = passiveOf(item, tense);
  const pv = conj(subj(item[2]), item[1], tense, { passive: true }).text;
  return { kind: "write", topic: "passive", prompt: active, answer: p.text, alt: p.generic ? [] : [p.noBy], full: p.text,
    why: { he: "סביל ב" + TENSES[tense].he + ": המושא (" + item[2] + ") עובר להתחלה, ואחריו " + pv + " (be בזמן הנכון + V3)." + (p.generic ? " כשמי שעשה הוא כללי (someone/people/they) לא כותבים by." : " את מי שעשה כותבים בסוף עם by."), en: "Passive in the " + TENSES[tense].en.toLowerCase() + ": the object (" + item[2] + ") moves to the start, then " + pv + " (be in the right tense + V3)." + (p.generic ? " When the doer is general (someone/people/they) we leave out by." : " The doer comes at the end with by.") } };
}
function exPassiveFill(tenses){
  const tense = R(tenses), item = R(PAS); const p = passiveOf(item, tense);
  const objS = subj(item[2]); const c = conj(objS, item[1], tense, { passive: true });
  const prompt = cap(objS.text) + " ___ (" + item[1] + ")" + (item[3] ? " " + item[3] : "") + (p.generic ? "" : " by " + low(item[0])) + " " + R(MARK[tense]) + ".";
  return { kind: "fill", topic: "passive", prompt, answer: c.text, full: p.text.replace(/\.$/, "") + ".", why: { he: "סביל: be בזמן " + TENSES[tense].he + " + V3 (" + V3(item[1]) + ").", en: "Passive: be in the " + TENSES[tense].en.toLowerCase() + " + V3 (" + V3(item[1]) + ")." } };
}
function exVerbForm(){
  const v = R(IRR); const ask = R(["v2", "v3"]);
  return { kind: "fill", topic: "verbs", prompt: v.v1 + " → " + (ask === "v2" ? "V2: ___" : "V3: ___"), answer: v[ask].split("/"), why: { he: v.v1 + " – " + v.v2 + " – " + v.v3 + " (" + v.he + ")", en: v.v1 + " – " + v.v2 + " – " + v.v3 } };
}
function exVerbChoice(){
  const v = R(IRR); const wrong = shuffle(IRR.filter(x => x !== v)).slice(0, 2).map(x => first(x.v3));
  const opts = shuffle([first(v.v3), ed(v.v1), ...wrong.slice(0, 1)]).filter((x, i, a) => a.indexOf(x) === i);
  if (!opts.includes(first(v.v3))) opts[0] = first(v.v3);
  return { kind: "choice", topic: "verbs", prompt: "V3 of \"" + v.v1 + "\"", answer: first(v.v3), options: shuffle(opts), why: { he: v.v1 + " – " + v.v2 + " – " + v.v3 + " (" + v.he + ")", en: v.v1 + " – " + v.v2 + " – " + v.v3 } };
}
const COND = [["it rain", "we stay at home"], ["you study hard", "you pass the test"], ["I have money", "I buy a new phone"], ["she be late", "she miss the bus"], ["they eat too much", "they feel sick"], ["I see him", "I tell him"], ["we wake up early", "we catch the train"], ["you heat ice", "it melt"], ["he practise every day", "he win the game"], ["you mix blue and yellow", "you get green"]];
function splitVP(s){ const [sj, ...rest] = s.split(" "); return { sj, v: rest[0], rest: rest.slice(1).join(" ") }; }
function exCond(types){
  const type = R(types || [0, 1, 2, 3]); const [a, b] = R(COND); const A = splitVP(a), B = splitVP(b);
  const SA = subj(A.sj), SB = subj(B.sj);
  let ifp, res;
  if (type === 0) { ifp = conj(SA, A.v, "presS").text; res = conj(SB, B.v, "presS").text; }
  if (type === 1) { ifp = conj(SA, A.v, "presS").text; res = "will " + B.v; }
  if (type === 2) { ifp = A.v === "be" ? "were" : V2(A.v); res = "would " + B.v; }
  if (type === 3) { ifp = "had " + V3(A.v); res = "would have " + V3(B.v); }
  const prompt = "If " + A.sj + " ___ (" + A.v + ")" + (A.rest ? " " + A.rest : "") + ", " + B.sj + " ___ (" + B.v + ")" + (B.rest ? " " + B.rest : "") + ".";
  const names = { 0: ["תנאי 0: עובדה כללית. if + הווה, הווה.", "Conditional 0: a general fact. if + present, present."], 1: ["תנאי 1: אפשרי במציאות. if + הווה פשוט, will + V1.", "Conditional 1: possible in real life. if + present simple, will + V1."], 2: ["תנאי 2: דמיוני בהווה. if + V2 (were), would + V1.", "Conditional 2: imaginary now. if + V2 (were), would + V1."], 3: ["תנאי 3: דמיוני בעבר (לא קרה). if + had V3, would have V3.", "Conditional 3: imaginary past (didn't happen). if + had V3, would have V3."] }[type];
  return { kind: "fill", topic: "cond" + type, prompt, answer: [ifp, res], why: { he: names[0], en: names[1] }, full: "If " + A.sj + " " + ifp + (A.rest ? " " + A.rest : "") + ", " + B.sj + " " + res + (B.rest ? " " + B.rest : "") + "." };
}
const REP = [["I", "be", "tired", "presS"], ["I", "like", "pizza", "presS"], ["I", "watch", "TV", "presP"], ["I", "finish", "my homework", "presPerf"], ["I", "come", "tomorrow", "will"], ["I", "see", "the movie", "pastS"], ["I", "live", "in Haifa", "presS"], ["I", "read", "a good book", "presP"], ["I", "lose", "my keys", "presPerf"], ["I", "call", "you later", "will"]];
const BACK = { presS: "pastS", presP: "pastP", presPerf: "pastPerf", pastS: "pastPerf", will: "would", going: "pastGoing" };
function exReported(){
  const [, v, rest, tense] = R(REP); const who = R([["she", "her"], ["he", "his"]]);
  const direct = sentence("I", v, rest, tense).replace(/\.$/, "");
  let rep;
  const S = subj(who[0]);
  if (BACK[tense] === "would") rep = "would " + v; else rep = conj(S, v, BACK[tense]).text;
  const rest2 = rest.replace(/\bmy\b/, who[1]).replace(/\byou\b/, "me").replace(/\btomorrow\b/, "the next day");
  const prompt = "\"" + direct + ",\" " + who[0] + " said. → " + cap(who[0]) + " said that " + who[0] + " ___ (" + v + ") " + rest2 + ".";
  return { kind: "fill", topic: "reported", prompt, answer: rep, full: cap(who[0]) + " said that " + who[0] + " " + rep + " " + rest2 + ".", why: { he: "בדיבור עקיף הזמן \"זז אחורה\": " + TENSES[tense].he + " ← " + (BACK[tense] === "would" ? "would" : TENSES[BACK[tense]].he) + ". גם I הופך ל-" + who[0] + ".", en: "In reported speech the tense \"moves back\": " + TENSES[tense].en + " → " + (BACK[tense] === "would" ? "would" : TENSES[BACK[tense]].en) + ". I also becomes " + who[0] + "." } };
}
function exComp(){
  const [a, x, y] = R(ADJS); const supQ = Math.random() < 0.4;
  if (supQ) return { kind: "fill", topic: "comp", prompt: cap(x) + " is ___ (" + a + ") of all.", answer: sup(a), why: { he: "השוואה עליונה (הכי): " + sup(a) + ". מילה קצרה: the + est; מילה ארוכה: the most.", en: "Superlative (the most): " + sup(a) + ". Short word: the + est; long word: the most." } };
  return { kind: "fill", topic: "comp", prompt: cap(x) + " is ___ (" + a + ") than " + y + ".", answer: comp(a), why: { he: "השוואה (יותר): " + comp(a) + " than. מילה קצרה: er; מילה ארוכה: more.", en: "Comparative (more): " + comp(a) + " than. Short word: er; long word: more." } };
}
const GER = ["enjoy", "finish", "avoid", "mind", "keep", "suggest", "practise", "give up", "miss", "stop"], INF = ["want", "decide", "hope", "plan", "agree", "refuse", "promise", "need", "learn", "would like"];
const GI_ACT = [["read", "books"], ["swim", "in the sea"], ["play", "the guitar"], ["cook", "for friends"], ["travel", "alone"], ["study", "at night"], ["watch", "horror movies"], ["eat", "fast food"], ["drive", "to work"], ["learn", "Spanish"]];
function exGerInf(){
  const g = Math.random() < 0.5; const verb = R(g ? GER : INF); const [v, rest] = R(GI_ACT); const sj = R(["I", "We", "They", "My friends"]);
  const vv = verb === "would like" ? "would like" : verb;
  return { kind: "fill", topic: "gerinf", prompt: sj + " " + vv + " ___ (" + v + ") " + rest + ".", answer: g ? ing(v) : "to " + v, why: g ? { he: "אחרי " + verb + " בא פועל עם ing (gerund).", en: "After " + verb + " comes a verb with ing (gerund)." } : { he: "אחרי " + verb + " בא to + V1 (infinitive).", en: "After " + verb + " comes to + V1 (infinitive)." } };
}
const REL = [["The girl ___ won the prize is my cousin.", "who"], ["This is the book ___ I told you about.", "which"], ["That's the man ___ car was stolen.", "whose"], ["This is the town ___ I was born.", "where"], ["I have a friend ___ speaks five languages.", "who"], ["The phone ___ I bought last week is broken.", "which"], ["Do you know the boy ___ father is a pilot?", "whose"], ["We visited the museum ___ the famous painting is.", "where"], ["The teacher ___ helped me is very kind.", "who"], ["The cake ___ she made was delicious.", "which"], ["She's the singer ___ songs I love.", "whose"], ["That's the restaurant ___ we met.", "where"]];
function exRel(){ const [p, a] = R(REL); return { kind: "choice", topic: "rel", prompt: p, answer: a, options: ["who", "which", "whose", "where"], why: { he: { who: "who – לאנשים", which: "which – לדברים ולבעלי חיים", whose: "whose – של מי (שייכות)", where: "where – למקום" }[a], en: { who: "who – for people", which: "which – for things and animals", whose: "whose – belonging (of whom)", where: "where – for a place" }[a] } }; }
const CONN = [
  ["however", "אולם, עם זאת", "contrast"], ["although", "למרות ש-", "contrast"], ["despite", "למרות (+ שם עצם)", "contrast"], ["on the other hand", "מצד שני", "contrast"], ["while", "בעוד ש-", "contrast"], ["but", "אבל", "contrast"],
  ["therefore", "לכן", "result"], ["as a result", "כתוצאה מכך", "result"], ["so", "אז, לכן", "result"], ["consequently", "כתוצאה מכך", "result"],
  ["because", "מפני ש-", "cause"], ["because of", "בגלל (+ שם עצם)", "cause"], ["since", "מאחר ש-", "cause"], ["due to", "עקב", "cause"],
  ["in addition", "בנוסף", "addition"], ["moreover", "יתרה מזאת", "addition"], ["furthermore", "יתר על כן", "addition"], ["also", "גם", "addition"],
  ["for example", "למשל", "example"], ["such as", "כגון", "example"], ["in order to", "כדי ל-", "purpose"], ["so that", "כדי ש-", "purpose"],
  ["unless", "אלא אם כן", "condition"], ["in conclusion", "לסיכום", "summary"], ["finally", "לבסוף", "time"], ["meanwhile", "בינתיים", "time"],
];
const CONN_SENT = [["It was raining. ___, we went to the beach.", "However"], ["___ it was raining, we went to the beach.", "Although"], ["We went to the beach ___ the rain.", "despite"], ["He studied very hard. ___, he passed the test.", "As a result"], ["She stayed home ___ she was sick.", "because"], ["The game was cancelled ___ the storm.", "because of"], ["The hotel is cheap. ___, it's close to the beach.", "In addition"], ["I eat a lot of fruit, ___ apples and bananas.", "such as"], ["She saved money ___ buy a car.", "in order to"], ["You won't pass ___ you study.", "unless"]];
function exConn(){
  if (Math.random() < 0.5) { const [s, a] = R(CONN_SENT); const c = CONN.find(x => x[0].toLowerCase() === a.toLowerCase()); const others = shuffle(CONN_SENT.map(x => x[1]).filter(x => x.toLowerCase() !== a.toLowerCase())).slice(0, 3); return { kind: "choice", topic: "conn", prompt: s, answer: a, options: shuffle([a, ...others]), why: { he: a + " = " + (c ? c[1] : ""), en: a + " – " + (c ? c[2] : "") } }; }
  const c = R(CONN); const others = shuffle(CONN.filter(x => x[2] !== c[2])).slice(0, 3).map(x => x[1]);
  return { kind: "choice", topic: "conn", prompt: "\"" + c[0] + "\" = ?", answer: c[1], options: shuffle([c[1], ...others]), why: { he: c[0] + " = " + c[1], en: c[0] + " = " + c[1] } };
}
const MODALS = [["can", "יכול (יכולת)"], ["could", "יכול היה / אולי"], ["must", "חייב"], ["have to", "צריך (חובה)"], ["should", "כדאי, רצוי"], ["may", "אולי, מותר"], ["might", "אולי (פחות בטוח)"], ["mustn't", "אסור"], ["don't have to", "לא חייב"]];
const MODAL_SENT = [["You ___ wear a seatbelt. It's the law.", "must"], ["You ___ smoke in the hospital. It's forbidden.", "mustn't"], ["It's Saturday, so you ___ get up early.", "don't have to"], ["You look tired. You ___ go to bed.", "should"], ["I ___ swim when I was five.", "could"], ["Take an umbrella. It ___ rain later.", "might"], ["___ I open the window, please?", "May"], ["She ___ speak three languages.", "can"]];
function exModal(){ const [s, a] = R(MODAL_SENT); const m = MODALS.find(x => x[0].toLowerCase() === a.toLowerCase()); const others = shuffle(MODALS.map(x => x[0]).filter(x => x !== a.toLowerCase())).slice(0, 3); return { kind: "choice", topic: "modal", prompt: s, answer: a, options: shuffle([a, ...others.map(x => /^May$/.test(a) ? cap(x) : x)]), why: { he: a + " = " + (m ? m[1] : ""), en: a } }; }
const ART = [["I saw ___ elephant at the zoo.", "an"], ["She is ___ teacher.", "a"], ["___ sun is very hot today.", "The"], ["He wants to be ___ engineer.", "an"], ["Can you close ___ door, please?", "the"], ["We have ___ hour before the test.", "an"], ["It's ___ university in Jerusalem.", "a"], ["I bought ___ new phone. ___ phone is black.", ["a", "The"]]];
function exArt(){ const [s, a] = R(ART); if (Array.isArray(a)) return { kind: "fill", topic: "art", prompt: s, answer: a, why: { he: "a/an כשמזכירים משהו בפעם הראשונה, the כשכבר יודעים על מה מדובר.", en: "a/an the first time something is mentioned, the when we already know which one." } }; return { kind: "choice", topic: "art", prompt: s, answer: a, options: /^[A-Z]/.test(a) ? ["A", "An", "The"] : ["a", "an", "the"], why: { he: "an לפני צליל של תנועה (an hour, an elephant), a לפני עיצור (a university), the לדבר מסוים או יחיד.", en: "an before a vowel sound (an hour, an elephant), a before a consonant sound (a university), the for a specific or unique thing." } }; }
function exWord(){ // word order / question making with do/does/did
  const [v, rest] = R(ACTS), sj = R(["you", "he", "she", "they", "Dana"]); const tense = R(["presS", "pastS"]);
  const st = sentence(sj, v, rest, tense); const q = sentence(sj, v, rest, tense, { q: true });
  return { kind: "write", topic: "questions", prompt: st, answer: q, alt: [], full: q, why: { he: "שאלה: " + (tense === "pastS" ? "Did" : third(subj(sj)) ? "Does" : "Do") + " + נושא + V1 + ... ?", en: "Question: " + (tense === "pastS" ? "Did" : third(subj(sj)) ? "Does" : "Do") + " + subject + V1 + ... ?" }, task: { he: "הפכו לשאלה (כן/לא)", en: "Make it a yes/no question" } };
}

function check(ex, input){
  // fill with several blanks: input is an array
  if (Array.isArray(ex.answer)) { const ins = Array.isArray(input) ? input : [input]; return ex.answer.every((a, i) => alts(a).some(x => same(x, ins[i] || ""))); }
  if (ex.kind === "write") { if (same(ex.answer, input)) return true; return (ex.alt || []).some(a => same(a, input)) ? "almost" : false; }
  return alts(ex.answer).some(x => same(x, input));
}
const alts = a => Array.isArray(a) ? a : String(a).split("/").length > 1 && !/\s/.test(a) ? a.split("/") : [a];

// ---------- lessons ----------
const T = (he, en) => ({ he, en });
const lessons = [
  { id: "verbs", icon: "🔤", title: T("V1, V2, V3: צורות הפועל", "V1, V2, V3: verb forms"), gen: [exVerbForm, exVerbChoice],
    body: T("לכל פועל באנגלית יש שלוש צורות:\n\n- **V1** – הצורה הבסיסית: go, play\n- **V2** – עבר פשוט: went, played\n- **V3** – צורה שלישית, לזמנים המושלמים ולסביל: gone, played\n\nבפועל **רגיל** V2 ו-V3 מקבלים **ed**: play – played – played. שימו לב לכתיב: study → studied, stop → stopped, like → liked.\n\nפעלים **לא רגילים** צריך לזכור בעל פה: go – went – gone, eat – ate – eaten. בלשונית **פעלים** יש את הטבלה המלאה ותרגול.",
      "Every English verb has three forms:\n\n- **V1** – the base form: go, play\n- **V2** – past simple: went, played\n- **V3** – the third form, for the perfect tenses and the passive: gone, played\n\nA **regular** verb adds **ed** for V2 and V3: play – played – played. Watch the spelling: study → studied, stop → stopped, like → liked.\n\n**Irregular** verbs have to be learned by heart: go – went – gone, eat – ate – eaten. The **Verbs** tab has the full table and practice.") },
  { id: "present", icon: "⏱️", title: T("הווה פשוט והווה מתמשך", "Present simple and progressive"), gen: [() => exTense(["presS", "presP"])],
    body: T("**Present simple** – דברים קבועים, הרגלים ועובדות: I **play** football every Tuesday. עם **he/she/it** מוסיפים **s**: She **plays**. בשלילה ובשאלה: **do/does** + V1: She **doesn't play**. **Does** she **play**?\n\nמילות זמן: every day, usually, always, often, never, on Sundays.\n\n**Present progressive** – קורה **עכשיו**: am/is/are + V-ing: I **am reading** now. They **are playing**.\n\nמילות זמן: now, at the moment, right now, Look!",
      "**Present simple** – regular things, habits and facts: I **play** football every Tuesday. With **he/she/it** add **s**: She **plays**. Negatives and questions: **do/does** + V1: She **doesn't play**. **Does** she **play**?\n\nTime words: every day, usually, always, often, never, on Sundays.\n\n**Present progressive** – happening **now**: am/is/are + V-ing: I **am reading** now. They **are playing**.\n\nTime words: now, at the moment, right now, Look!") },
  { id: "past", icon: "⏪", title: T("עבר פשוט ועבר מתמשך", "Past simple and progressive"), gen: [() => exTense(["pastS", "pastP"])],
    body: T("**Past simple** – קרה והסתיים בעבר: V2. I **visited** Rome last year. She **went** home. בשלילה ושאלה: **did** + V1: I **didn't go**. **Did** you **see** it?\n\nמילות זמן: yesterday, last week, ago, in 2019.\n\n**Past progressive** – היה **באמצע** לקרות ברגע מסוים בעבר: was/were + V-ing: At 8 pm I **was watching** TV. לרוב עם when/while: I **was sleeping** when the phone **rang**.",
      "**Past simple** – happened and finished in the past: V2. I **visited** Rome last year. She **went** home. Negatives and questions: **did** + V1: I **didn't go**. **Did** you **see** it?\n\nTime words: yesterday, last week, ago, in 2019.\n\n**Past progressive** – was **in the middle** of happening at a past moment: was/were + V-ing: At 8 pm I **was watching** TV. Often with when/while: I **was sleeping** when the phone **rang**.") },
  { id: "perfect", icon: "🔗", title: T("הווה מושלם ועבר מושלם", "Present and past perfect"), gen: [() => exTense(["presPerf", "pastPerf", "pastS"])],
    body: T("**Present perfect** – has/have + V3. מחבר עבר להווה: משהו שקרה ויש לו קשר לעכשיו, או שנמשך עד עכשיו: I **have lost** my keys (ועדיין אין לי). She **has lived** here **since** 2015 / **for** ten years.\n\nמילות זמן: already, just, yet, ever, never, since, for, this week.\n\n⚠️ עם זמן מוגדר בעבר (yesterday, in 2019) משתמשים ב-**past simple**, לא ב-present perfect.\n\n**Past perfect** – had + V3: קרה **לפני** דבר אחר בעבר: When we arrived, the movie **had** already **started**.",
      "**Present perfect** – has/have + V3. Links the past to now: something that happened and matters now, or has lasted until now: I **have lost** my keys (I still don't have them). She **has lived** here **since** 2015 / **for** ten years.\n\nTime words: already, just, yet, ever, never, since, for, this week.\n\n⚠️ With a definite past time (yesterday, in 2019) use the **past simple**, not the present perfect.\n\n**Past perfect** – had + V3: happened **before** another past event: When we arrived, the movie **had** already **started**.") },
  { id: "future", icon: "🚀", title: T("עתיד: will ו-going to", "Future: will and going to"), gen: [() => exTense(["will", "going"])],
    body: T("**will + V1** – ניבוי, הבטחה או החלטה של הרגע: I think it **will rain**. I**'ll help** you!\n\n**am/is/are going to + V1** – תוכנית שכבר החלטנו עליה, או משהו שרואים שעומד לקרות: We **are going to visit** Paris next month. Look at the clouds! It **is going to rain**.\n\nבשלילה: won't (will not), am not / isn't / aren't going to.",
      "**will + V1** – a prediction, a promise or an on-the-spot decision: I think it **will rain**. I**'ll help** you!\n\n**am/is/are going to + V1** – a plan already decided, or something we see is about to happen: We **are going to visit** Paris next month. Look at the clouds! It **is going to rain**.\n\nNegatives: won't (will not), am not / isn't / aren't going to.") },
  { id: "passive", icon: "🔁", title: T("סביל ופעיל (Passive / Active)", "Passive and active voice"), gen: [() => exPassive(["presS", "pastS", "presPerf", "will", "presP", "pastPerf"]), () => exPassiveFill(["presS", "pastS", "presPerf", "will", "presP", "pastP", "pastPerf", "going"])],
    body: T("**פעיל (Active)**: מי שעושה את הפעולה בהתחלה: **Shakespeare** wrote Hamlet.\n**סביל (Passive)**: מה **שקרה לו** בהתחלה, כשמי שעשה פחות חשוב: **Hamlet** was written by Shakespeare.\n\n**הנוסחה: be (בזמן של המשפט) + V3**\n\n- הווה פשוט: am/is/are + V3 → English **is spoken** here.\n- הווה מתמשך: am/is/are **being** + V3 → The road **is being repaired**.\n- עבר פשוט: was/were + V3 → The window **was broken**.\n- עבר מתמשך: was/were **being** + V3\n- הווה מושלם: has/have **been** + V3 → The tests **have been checked**.\n- עבר מושלם: had **been** + V3\n- עתיד: will **be** + V3 → The bridge **will be built**.\n- going to: am/is/are going to **be** + V3\n- עם מודאלים: can/must/should **be** + V3 → It **must be done** today.\n\n**איך הופכים מפעיל לסביל:** 1. המושא עובר להתחלה. 2. be בזמן של הפועל המקורי + V3. 3. מי שעשה בסוף עם **by** (אם הוא חשוב). כשהעושה הוא someone/people/they, לא כותבים by.",
      "**Active**: the one who does the action comes first: **Shakespeare** wrote Hamlet.\n**Passive**: what **it happened to** comes first, when the doer matters less: **Hamlet** was written by Shakespeare.\n\n**The formula: be (in the sentence's tense) + V3**\n\n- Present simple: am/is/are + V3 → English **is spoken** here.\n- Present progressive: am/is/are **being** + V3 → The road **is being repaired**.\n- Past simple: was/were + V3 → The window **was broken**.\n- Past progressive: was/were **being** + V3\n- Present perfect: has/have **been** + V3 → The tests **have been checked**.\n- Past perfect: had **been** + V3\n- Future: will **be** + V3 → The bridge **will be built**.\n- going to: am/is/are going to **be** + V3\n- With modals: can/must/should **be** + V3 → It **must be done** today.\n\n**From active to passive:** 1. The object moves to the start. 2. be in the original verb's tense + V3. 3. The doer goes at the end with **by** (if it matters). When the doer is someone/people/they, leave out by.") },
  { id: "modals", icon: "🧭", title: T("פעלים מודאליים", "Modal verbs"), gen: [exModal],
    body: T("מודאל + **V1** (בלי to ובלי s): She **can swim**. You **should go**.\n\n- **can** – יכול. **could** – יכולתי (עבר) / אולי\n- **must** – חייב. **mustn't** – **אסור**!\n- **have to** – צריך. **don't have to** – **לא חייב** (מותר אבל לא צריך)\n- **should** – כדאי, רצוי\n- **may / might** – אולי. **May I...?** – מותר לי?\n\nסביל עם מודאל: modal + **be** + V3: The work **must be finished** today.",
      "A modal + **V1** (no to and no s): She **can swim**. You **should go**.\n\n- **can** – able to. **could** – was able to (past) / maybe\n- **must** – have to. **mustn't** – **not allowed**!\n- **have to** – need to. **don't have to** – **not necessary** (allowed but not needed)\n- **should** – a good idea\n- **may / might** – maybe. **May I...?** – am I allowed?\n\nPassive with a modal: modal + **be** + V3: The work **must be finished** today.") },
  { id: "cond", icon: "🔀", title: T("משפטי תנאי (0, 1, 2, 3)", "Conditionals (0, 1, 2, 3)"), gen: [() => exCond([0, 1, 2, 3])],
    body: T("- **תנאי 0** – עובדה תמיד נכונה: If + הווה פשוט, הווה פשוט. If you **heat** ice, it **melts**.\n- **תנאי 1** – אפשרי במציאות: If + הווה פשוט, **will** + V1. If it **rains**, we **will stay** home.\n- **תנאי 2** – דמיוני / לא סביר בהווה: If + **V2**, **would** + V1. If I **had** a million dollars, I **would travel**. עם be: **were** לכולם (If I **were** you...).\n- **תנאי 3** – דמיוני על העבר, משהו שלא קרה: If + **had V3**, **would have** V3. If she **had studied**, she **would have passed**.\n\n⚠️ אחרי if לא שמים will.",
      "- **Conditional 0** – always true: If + present simple, present simple. If you **heat** ice, it **melts**.\n- **Conditional 1** – possible in real life: If + present simple, **will** + V1. If it **rains**, we **will stay** home.\n- **Conditional 2** – imaginary / unlikely now: If + **V2**, **would** + V1. If I **had** a million dollars, I **would travel**. With be: **were** for everyone (If I **were** you...).\n- **Conditional 3** – imaginary past, something that didn't happen: If + **had V3**, **would have** V3. If she **had studied**, she **would have passed**.\n\n⚠️ No will after if.") },
  { id: "reported", icon: "💬", title: T("דיבור עקיף (Reported speech)", "Reported speech"), gen: [exReported],
    body: T("כשמספרים מה מישהו **אמר**, הזמן \"זז צעד אחורה\" והגוף מתחלף:\n\n- am/is/are → was/were: \"I **am** tired\" → She said that she **was** tired.\n- הווה פשוט → עבר פשוט: \"I **like** it\" → he **liked** it\n- הווה מתמשך → עבר מתמשך: \"I'm **watching**\" → she **was watching**\n- הווה מושלם / עבר פשוט → עבר מושלם: \"I **have finished**\" → he **had finished**\n- will → **would**, can → **could**\n\nגם מילות זמן משתנות: tomorrow → the next day, yesterday → the day before, here → there.",
      "When you tell what someone **said**, the tense \"moves one step back\" and the person changes:\n\n- am/is/are → was/were: \"I **am** tired\" → She said that she **was** tired.\n- Present simple → past simple: \"I **like** it\" → he **liked** it\n- Present progressive → past progressive: \"I'm **watching**\" → she **was watching**\n- Present perfect / past simple → past perfect: \"I **have finished**\" → he **had finished**\n- will → **would**, can → **could**\n\nTime words change too: tomorrow → the next day, yesterday → the day before, here → there.") },
  { id: "comp", icon: "📏", title: T("השוואות: er / est, more / most", "Comparatives and superlatives"), gen: [exComp],
    body: T("- מילה **קצרה**: + **er** than / the + **est**: tall → taller → the tallest. big → bigger (מכפילים עיצור), easy → easier (y → i).\n- מילה **ארוכה**: **more** ... than / **the most**: more interesting, the most beautiful.\n- **לא רגילים**: good – better – the best, bad – worse – the worst, far – farther – the farthest.\n\nשוויון: as tall **as**. לא שווה: not as tall as.",
      "- A **short** word: + **er** than / the + **est**: tall → taller → the tallest. big → bigger (double the consonant), easy → easier (y → i).\n- A **long** word: **more** ... than / **the most**: more interesting, the most beautiful.\n- **Irregular**: good – better – the best, bad – worse – the worst, far – farther – the farthest.\n\nEqual: as tall **as**. Not equal: not as tall as.") },
  { id: "gerinf", icon: "🧩", title: T("V-ing או to + V1", "Gerund or infinitive"), gen: [exGerInf],
    body: T("אחרי חלק מהפעלים בא פועל עם **ing**, ואחרי אחרים **to + V1**:\n\n- **ing**: enjoy, finish, avoid, mind, keep, suggest, practise, give up, miss, stop → I **enjoy reading**.\n- **to + V1**: want, decide, hope, plan, agree, refuse, promise, need, learn, would like → She **decided to leave**.\n- **שניהם**: like, love, hate, start, begin → I **like swimming** / **to swim**.\n\nגם אחרי מילת יחס בא ing: I'm good **at drawing**. Thank you **for helping**.",
      "Some verbs are followed by a verb with **ing**, others by **to + V1**:\n\n- **ing**: enjoy, finish, avoid, mind, keep, suggest, practise, give up, miss, stop → I **enjoy reading**.\n- **to + V1**: want, decide, hope, plan, agree, refuse, promise, need, learn, would like → She **decided to leave**.\n- **Both**: like, love, hate, start, begin → I **like swimming** / **to swim**.\n\nAfter a preposition use ing too: I'm good **at drawing**. Thank you **for helping**.") },
  { id: "rel", icon: "🪢", title: T("משפטי זיקה: who, which, whose, where", "Relative clauses"), gen: [exRel],
    body: T("מחברים שני משפטים בעזרת מילת זיקה:\n\n- **who** – לאנשים: The girl **who** sings is my sister.\n- **which** – לדברים ולבעלי חיים: The book **which** I read was great.\n- **that** – אפשר במקום who או which.\n- **whose** – שייכות (של מי): The boy **whose** bag was lost.\n- **where** – מקום: The city **where** I live.",
      "Join two sentences with a relative word:\n\n- **who** – for people: The girl **who** sings is my sister.\n- **which** – for things and animals: The book **which** I read was great.\n- **that** – can replace who or which.\n- **whose** – belonging: The boy **whose** bag was lost.\n- **where** – a place: The city **where** I live.") },
  { id: "conn", icon: "🌉", title: T("מילות קישור (חשוב לבגרות!)", "Connectors (key for the bagrut!)"), gen: [exConn],
    body: T("מילות קישור מראות את הקשר בין רעיונות. בבגרות שואלים עליהן כל הזמן:\n\n- **ניגוד**: however (אולם), although (למרות ש-), despite (למרות + שם עצם), on the other hand, while, but\n- **תוצאה**: therefore (לכן), as a result, so, consequently\n- **סיבה**: because, because of / due to (+ שם עצם), since\n- **הוספה**: in addition, moreover, furthermore, also\n- **דוגמה**: for example, such as\n- **מטרה**: in order to, so that\n- **תנאי**: unless (אלא אם כן)\n\n⚠️ although + משפט שלם; despite + שם עצם או V-ing.",
      "Connectors show how ideas relate. The bagrut asks about them all the time:\n\n- **Contrast**: however, although, despite, on the other hand, while, but\n- **Result**: therefore, as a result, so, consequently\n- **Cause**: because, because of / due to (+ a noun), since\n- **Addition**: in addition, moreover, furthermore, also\n- **Example**: for example, such as\n- **Purpose**: in order to, so that\n- **Condition**: unless\n\n⚠️ although + a full clause; despite + a noun or V-ing.") },
  { id: "questions", icon: "❓", title: T("שאלות ושלילה עם do / does / did", "Questions and negatives with do / does / did"), gen: [exWord, () => exTense(["presS", "pastS"])],
    body: T("בהווה פשוט ובעבר פשוט צריך פועל עזר כדי לשאול או לשלול:\n\n- הווה: **Do** you like tea? **Does** she play? – I **don't** know. He **doesn't** eat meat.\n- עבר: **Did** you see it? – We **didn't** go.\n\nאחרי do/does/did הפועל תמיד **V1**: Does she **play**? (לא plays). Did you **go**? (לא went).\n\nמילות שאלה באות לפני: **Where** do you live? **What** did she say?",
      "In the present simple and past simple you need a helper verb to ask or say no:\n\n- Present: **Do** you like tea? **Does** she play? – I **don't** know. He **doesn't** eat meat.\n- Past: **Did** you see it? – We **didn't** go.\n\nAfter do/does/did the verb is always **V1**: Does she **play**? (not plays). Did you **go**? (not went).\n\nQuestion words come first: **Where** do you live? **What** did she say?") },
  { id: "articles", icon: "🅰️", title: T("a, an, the", "a, an, the"), gen: [exArt],
    body: T("- **a** – לפני צליל של עיצור: a book, a **u**niversity (נשמע \"יו\").\n- **an** – לפני צליל של תנועה: an apple, an **h**our (ה-h שקטה).\n- **the** – כשמדובר בדבר מסוים שכבר ידוע, או יחיד מסוגו: **the** sun, **the** book I told you about.\n\nבלי מילית: דברים כלליים ברבים: I like **dogs**.",
      "- **a** – before a consonant sound: a book, a **u**niversity (sounds like \"you\").\n- **an** – before a vowel sound: an apple, an **h**our (silent h).\n- **the** – for a specific thing we already know, or the only one: **the** sun, **the** book I told you about.\n\nNo article: general things in the plural: I like **dogs**.") },
];
const MIXED = () => R([() => exTense(Object.keys(TENSES)), () => exPassive(["presS", "pastS", "presPerf", "will"]), exVerbForm, () => exCond([1, 2, 3]), exReported, exComp, exGerInf, exRel, exConn, exModal])();

const api = { IRR, IRR_BY, V2, V3, ing, ed, s3, isIrregular, conj, sentence, subj, comp, sup, TENSES, lessons, MIXED, check, norm, same, passiveOf, PAS, ACTS, CONN, shuffle,
  gen: { exTense, exPassive, exPassiveFill, exVerbForm, exVerbChoice, exCond, exReported, exComp, exGerInf, exRel, exConn, exModal, exArt, exWord } };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Grammar = api;
})(typeof window !== "undefined" ? window : globalThis);
