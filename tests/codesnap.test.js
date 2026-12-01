// Code Snap: the Java/C# engine runs bagrut programs correctly, and every lesson, example and challenge works in both languages.
const E = require(require("path").join(__dirname, "../codesnap/engine.js"));
const cases = [
["java", `public class Main { public static void main(String[] args) { int sum = 0; for (int i = 1; i <= 5; i++) { sum += i; } System.out.println("sum = " + sum); } }`, "", "sum = 15\n"],
["java", `int x = 7 / 2; double d = 7 / 2.0; System.out.println(x); System.out.println(d); System.out.println(10.0); System.out.println(1.0/3);`, "", "3\n3.5\n10.0\n0.3333333333333333\n"],
["cs", `using System; class P { static void Main() { int a = 5; double b = 2.5; Console.WriteLine(a * b); Console.WriteLine($"a={a}, b={b:F2}"); Console.WriteLine(10.0); Console.WriteLine(true); } }`, "", "12.5\na=5, b=2.50\n10\nTrue\n"],
["java", `import java.util.Scanner; public class A { public static void main(String[] args){ Scanner in = new Scanner(System.in); int n = in.nextInt(); int f = 1; while (n > 1) { f *= n; n--; } System.out.println(f); } }`, "5", "120\n"],
["java", `public class R { public static int fib(int n){ if (n <= 1) return n; return fib(n-1) + fib(n-2); } public static void main(String[] a){ System.out.println(fib(10)); } }`, "", "55\n"],
["java", `int[] arr = {5, 3, 8, 1}; for (int i = 0; i < arr.length - 1; i++) for (int j = 0; j < arr.length - 1 - i; j++) if (arr[j] > arr[j+1]) { int t = arr[j]; arr[j] = arr[j+1]; arr[j+1] = t; } for (int v : arr) System.out.print(v + " ");`, "", "1 3 5 8 "],
["java", `int[] a = new int[3]; a[3] = 1;`, "", null, /מחוץ למערך/],
["java", `int i = 0; while (i < 10) { System.out.println(i); }`, "", null, /לולאה אינסופית|יותר מדי/],
["java", `public class L { public static void main(String[] args) { Node<Integer> first = new Node<Integer>(1); first.setNext(new Node<Integer>(2, new Node<Integer>(3))); Node<Integer> p = first; int s = 0; while (p != null) { s += p.getValue(); p = p.getNext(); } System.out.println(s); } }`, "", "6\n"],
["cs", `class P { static void Main() { Stack<int> st = new Stack<int>(); st.Push(1); st.Push(2); st.Push(3); while (!st.IsEmpty()) Console.Write(st.Pop() + " "); Queue<string> q = new Queue<string>(); q.Insert("a"); q.Insert("b"); Console.WriteLine(q.Remove()); } }`, "", "3 2 1 a\n"],
["java", `public class Dog { private String name; private int age; public Dog(String name, int age){ this.name = name; this.age = age; } public String getName(){ return name; } public String toString(){ return name + " (" + age + ")"; } } class Main { public static void main(String[] args){ Dog d = new Dog("Rex", 3); System.out.println(d); System.out.println(d.getName().length()); } }`, "", "Rex (3)\n3\n"],
["java", `class Animal { public String sound(){ return "..."; } } class Cat extends Animal { public String sound(){ return "meow"; } } public class M { public static void main(String[] a){ Animal x = new Cat(); System.out.println(x.sound()); } }`, "", "meow\n"],
["java", `char c = 'a'; c++; System.out.println(c); System.out.println(c + 1); System.out.println((char)(c + 1)); String s = "hello"; System.out.println(s.charAt(1)); System.out.println(s.substring(1, 3)); System.out.println(s.indexOf('l'));`, "", "b\n99\nc\ne\nel\n2\n"],
["java", `int x; System.out.println(x);`, "", null, /לא קיבל ערך/],
["java", `int x = 5 System.out.println(x);`, "", null, /;/],
["java", `int x = 3.5;`, "", null, /double/],
["cs", `class P { static void Main() { string s = "abcdef"; Console.WriteLine(s.Substring(2, 3)); Console.WriteLine(s.Length); int[] a = new int[] {1,2,3}; foreach (int v in a) Console.Write(v); Console.WriteLine(); Console.WriteLine(Math.Max(3, 7)); Console.WriteLine(7 / 2); Console.WriteLine(7 % 3); } }`, "", "cde\n6\n123\n7\n3\n1\n"],
["java", `public class T { public static int sum(BinNode<Integer> t){ if (t == null) return 0; return t.getValue() + sum(t.getLeft()) + sum(t.getRight()); } public static void main(String[] a){ BinNode<Integer> t = new BinNode<Integer>(new BinNode<Integer>(2), 1, new BinNode<Integer>(3)); System.out.println(sum(t)); } }`, "", "6\n"],
["java", `int[][] m = new int[2][3]; m[1][2] = 5; int s = 0; for (int i = 0; i < m.length; i++) for (int j = 0; j < m[i].length; j++) s += m[i][j]; System.out.println(s); System.out.printf("%.2f%n", 3.14159); System.out.println(Math.sqrt(16)); System.out.println(Math.pow(2, 10)); System.out.println(Math.abs(-4));`, "", "5\n3.14\n4.0\n1024.0\n4\n"],
["java", `switch (2) { case 1: System.out.println("one"); break; case 2: System.out.println("two"); case 3: System.out.println("three"); break; default: System.out.println("d"); }`, "", "two\nthree\n"],
["java", `String a = "ab"; String b = "a" + "b"; System.out.println(a.equals(b)); int k = 0; do { k += 2; } while (k < 7); System.out.println(k); boolean f = 5 > 3 && 2 > 1; System.out.println(f);`, "", "true\n8\ntrue\n"],
["java", `public class X { static int count = 0; static void inc(){ count++; } public static void main(String[] a){ inc(); inc(); System.out.println(count); } }`, "", "2\n"],
["java", `public static int f(int n) { if (n == 0) return 0; return f(n - 1) + 1; }  System.out.println(f(3));`, "", "3\n"],
["java", `int n = 1; while (n < 100) n = n * 2; System.out.println(n); long big = 2147483647; int ov = 2147483647; ov++; System.out.println(ov);`, "", "128\n-2147483648\n"],
["cs", `using System;\nnamespace App {\n class Program {\n  static void Main(string[] args) {\n   int n = int.Parse(Console.ReadLine());\n   for (int i = 1; i <= n; i++) Console.Write(i * i + " ");\n  }\n }\n}`, "4", "1 4 9 16 "],
["java", `public class Sh { public static void main(String[] a){ Shape s = new Shape(); } } abstract class Shape { }`, "", null, /abstract|מופשטת/],
["java", `String s = null; System.out.println(s.length());`, "", null, /null/],
];
let ok = 0;
for (const [lang, code, input, want, errRe] of cases) {
  const r = E.run(code, { lang, input });
  const good = want !== null ? (!r.error && r.out === want) : (r.error && errRe.test(r.error.he));
  if (good) ok++; else console.log("FAIL", JSON.stringify(code.slice(0, 70)), "\n  got:", JSON.stringify(r.out), r.error && (r.error.line + " " + r.error.he));
}
console.log("engine " + ok + "/" + cases.length); if (ok !== cases.length) process.exitCode = 1;

// ---- the course ----
{
const E2 = require(require("path").join(__dirname, "../codesnap/engine.js"));
const C2 = require(require("path").join(__dirname, "../codesnap/lessons.js"));
let bad = 0, n = 0;
const fix = s => s.replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false");
function both(java, cs, input, label, expectErr){
  n++;
  const a = E2.run(java, { lang: "java", input }), b = E2.run(cs || C2.toCS(java), { lang: "cs", input });
  if (expectErr) { if (!a.error || !b.error) { bad++; console.log("NOERR", label); } return; }
  if (a.error) { bad++; console.log("JAVA", label, a.error.line, a.error.en, "\n" + java.split("\n").slice(Math.max(0,a.error.line-2), a.error.line+1).join("\n")); return; }
  if (b.error) { bad++; console.log("CS", label, b.error.line, b.error.en, "\n" + (cs || C2.toCS(java)).split("\n").slice(Math.max(0,b.error.line-3), b.error.line+1).join("\n")); return; }
  const jo = a.out, co = fix(b.out);
  if (jo !== co && jo.replace(/(\d)\.0\b/g, "$1") !== co) { bad++; console.log("DIFF", label, JSON.stringify(jo.slice(0,120)), JSON.stringify(co.slice(0,120))); }
}
for (const id in C2.lessons) { const l = C2.lessons[id]; l.parts.forEach((p, i) => { if (p.java && (p.t === "code" || p.t === "predict" || (p.t === "choice" && false))) both(p.java, p.cs, p.input || "", id + "#" + i, /a\[3\]\);$/.test(p.java)); }); }
for (const ex of C2.examples) both(ex.java, ex.cs, ex.input || "", "ex " + ex.title.en);
for (const ch of C2.challenges) {
  for (const tc of ch.tests) both(ch.ref, null, tc.in, "ref " + ch.id);
  // starters must at least parse
  for (const [lg, code] of [["java", ch.starter.java], ["cs", C2.toCS(ch.starter.java)]]) { n++; const r = E2.run(code, { lang: lg, input: ch.tests[0].in }); if (r.error && r.error.kind === "syntax") { bad++; console.log("STARTER", lg, ch.id, r.error.line, r.error.en); } }
}
const units = C2.units.flatMap(u => u.lessons); const missing = units.filter(id => !C2.lessons[id]); if (missing.length) { bad++; console.log("missing lessons", missing); }
const chIds = new Set(C2.challenges.map(c => c.id)); for (const id in C2.lessons) for (const p of C2.lessons[id].parts) if (p.t === "challenge" && !chIds.has(p.id)) { bad++; console.log("missing challenge", p.id); }
if (bad) process.exitCode = 1;
console.log("course " + (n - bad) + "/" + n, "lessons", Object.keys(C2.lessons).length, "challenges", C2.challenges.length, "examples", C2.examples.length);

}
