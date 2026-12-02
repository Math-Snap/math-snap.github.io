// English Snap: verb forms, tenses, passive, exercise makers, and finding word pairs in lists.
const path = require("path");
const G = require(path.join(__dirname, "../englishsnap/grammar.js"));
const V = require(path.join(__dirname, "../englishsnap/vocab.js"));
let bad = 0, n = 0;
const eq = (a, b, what) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.error("FAIL", what || "", JSON.stringify(a), "!=", JSON.stringify(b)); } };
// spelling
eq([G.ing("swim"), G.ing("make"), G.ing("lie"), G.ing("see"), G.ing("visit"), G.ing("play")], ["swimming", "making", "lying", "seeing", "visiting", "playing"], "ing");
eq([G.ed("stop"), G.ed("study"), G.ed("play"), G.ed("like"), G.ed("visit"), G.ed("open"), G.ed("rain")], ["stopped", "studied", "played", "liked", "visited", "opened", "rained"], "ed");
eq([G.s3("watch"), G.s3("go"), G.s3("study"), G.s3("play"), G.s3("have")], ["watches", "goes", "studies", "plays", "has"], "s3");
eq([G.V2("go"), G.V3("go"), G.V2("write"), G.V3("write"), G.V3("cook")], ["went", "gone", "wrote", "written", "cooked"], "V2 V3");
// tenses
eq(G.sentence("she", "play", "football", "presS"), "She plays football.");
eq(G.sentence("they", "go", "home", "pastS", { neg: true }), "They did not go home.");
eq(G.sentence("Dana", "write", "a letter", "presPerf"), "Dana has written a letter.");
eq(G.sentence("The students", "study", "", "presP"), "The students are studying.");
eq(G.sentence("he", "eat", "lunch", "presS", { q: true }), "Does he eat lunch?");
eq(G.sentence("Tom and Maya", "play", "tennis", "presS", { q: true }), "Do Tom and Maya play tennis?");
eq(G.sentence("I", "be", "tired", "presS"), "I am tired.");
eq(G.sentence("we", "travel", "abroad", "going"), "We are going to travel abroad.");
// passive
eq(G.passiveOf(["Shakespeare", "write", "Hamlet", ""], "pastS").text, "Hamlet was written by Shakespeare.");
eq(G.passiveOf(["Someone", "steal", "my bike", ""], "presPerf").text, "My bike has been stolen.");
eq(G.passiveOf(["The teacher", "check", "the tests", ""], "presP").text, "The tests are being checked by the teacher.");
eq(G.passiveOf(["They", "speak", "English", "in many countries"], "presS").text, "English is spoken in many countries.");
eq(G.passiveOf(["The company", "make", "these phones", "in China"], "going").text, "These phones are going to be made in China by the company.");
eq(G.passiveOf(["Workers", "build", "the bridge", ""], "will").text, "The bridge will be built by workers.");
// comparatives
eq([G.comp("big"), G.sup("easy"), G.comp("interesting"), G.comp("good"), G.sup("bad")], ["bigger", "the easiest", "more interesting", "better", "the worst"], "comparatives");
// every exercise maker: its own answer is accepted, the options include it, nothing undefined
const g = G.gen, makers = [() => g.exTense(Object.keys(G.TENSES)), () => g.exPassive(["presS", "pastS", "presPerf", "will", "presP", "pastPerf"]), () => g.exPassiveFill(["presS", "pastS", "presPerf", "will", "presP", "pastP", "pastPerf", "going"]), g.exVerbForm, g.exVerbChoice, () => g.exCond([0, 1, 2, 3]), g.exReported, g.exComp, g.exGerInf, g.exRel, g.exConn, g.exModal, g.exArt, g.exWord, G.MIXED];
for (let i = 0; i < 3000; i++) {
  const e = makers[i % makers.length](); n++;
  const a = Array.isArray(e.answer) ? e.answer.map(x => String(x).split("/")[0]) : e.kind === "fill" ? String(e.answer).split("/")[0] : e.answer;
  if (G.check(e, a) !== true || (e.kind === "choice" && !e.options.includes(e.answer)) || /undefined|NaN/.test(JSON.stringify(e))) { bad++; console.error("EXERCISE", JSON.stringify(e).slice(0, 220)); }
}
eq(G.check(G.gen.exPassive(["pastS"]), "wrong answer") === true, false, "a wrong answer isn't accepted");
// lessons all have text in both languages and makers
for (const L of G.lessons) { n++; if (!L.body.he || !L.body.en || !L.title.he || !L.title.en || !L.gen.length) { bad++; console.error("LESSON", L.id); } }
// word lists
eq(V.parsePairs("1. achieve - להשיג\n2. ancient – עתיק\n3. (n) behaviour : התנהגות").map(p => [p.en, p.he, p.pos]), [["achieve", "להשיג", ""], ["ancient", "עתיק", ""], ["behaviour", "התנהגות", "n"]], "pairs with marks");
eq(V.parsePairs("Word | Translation\nreliable | אמין\nsurvive | לשרוד").map(p => p.en), ["reliable", "survive"], "table with header");
eq(V.parsePairs("rely on\nלסמוך על\nsuggest\nלהציע").map(p => [p.en, p.he]), [["rely on", "לסמוך על"], ["suggest", "להציע"]], "word and translation on separate lines");
eq(V.parsePairs("advantage יתרון   disadvantage חיסרון").map(p => p.en), ["advantage", "disadvantage"], "two pairs in a line");
eq(V.parsePairs("Unit 5 – Environment\npollution - זיהום").map(p => p.en), ["pollution"], "titles are skipped");
eq(V.parsePairs("environment\npollution").map(p => [p.en, p.he]), [["environment", ""], ["pollution", ""]], "English only");
eq(V.fixHebrewOrder("ןולח - window\nםולש - peace"), "חלון - window\nשלום - peace", "reversed Hebrew from PDFs");
console.log(bad ? bad + " failures of " + n : "english snap ok: " + n + " checks");
process.exit(bad ? 1 : 0);
