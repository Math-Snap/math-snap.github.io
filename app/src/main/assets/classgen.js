// ---------- More questions for a full class (30–45 min) ----------
// The lessons whose topic has no question maker in topics.js get one here: new numbers every time, the answer, and
// the steps with their reasons, in Hebrew and English. Same shape as a lesson's own practice items: {q, a, v, steps}.
(function (root) {
  "use strict";
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const one = a => a[Math.floor(Math.random() * a.length)];
  const nz = (a, b) => { let v = 0; while (!v) v = R(a, b); return v; };
  const sg = n => n < 0 ? "− " + Math.abs(n) : "+ " + n;
  const fx = (a, b) => (a === 1 ? "" : a === -1 ? "−" : a) + "x" + (b ? " " + sg(b) : "");
  const r2 = v => Math.round(v * 1000) / 1000;
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const frac = (p, q) => { const g = gcd(p, q); p /= g; q /= g; if (q < 0) { p = -p; q = -q; } return q === 1 ? String(p) : p + "/" + q; };
  // an item: question, shown answer, accepted values, steps [[claim, reason]]
  const it = (q, a, v, steps) => ({ q, a: String(a), v: [].concat(v), steps });

  const G = {
    system: L => { const x = R(1, 9), y = R(1, 9);
      if (Math.random() < .5) { const s = x + y, d = x - y;
        return it(`x + y = ${s}  ,  x − y = ${d}   (${L("מצאו x", "find x")})`, x, x, [[`2x = ${s + d}`, L("מחברים את המשוואות", "Add the equations")], [`x = ${x}`, L("מחלקים ב-2", "Divide by 2")]]); }
      const a = R(2, 4), c = a * x + y;
      return it(`y = ${x}  ,  ${a}x + y = ${c}   (${L("מצאו x", "find x")})`.replace(`y = ${x}`, `y = ${y}`), x, x, [[`${a}x + ${y} = ${c}`, L("מציבים את y", "Substitute y")], [`${a}x = ${c - y}`, L("מעבירים אגף", "Move it across")], [`x = ${x}`, L("מחלקים ב-" + a, "Divide by " + a)]]); },
    angles: L => { const k = R(0, 3), a = R(25, 155);
      if (k === 0) return it(L(`זווית אחת היא ${a}°. מה גודל הזווית הצמודה לה?`, `One angle is ${a}°. What is the angle adjacent to it?`), 180 - a + "°", 180 - a, [[`180° − ${a}° = ${180 - a}°`, L("זוויות צמודות משלימות ל-180°", "Adjacent angles add up to 180°")]]);
      if (k === 1) return it(L(`זווית אחת היא ${a}°. מה גודל הזווית הקודקודית לה?`, `One angle is ${a}°. What is the vertical angle to it?`), a + "°", a, [[`${a}°`, L("זוויות קודקודיות שוות", "Vertical angles are equal")]]);
      if (k === 2) { const b = R(60, 150), c = R(40, 330 - a - b > 40 ? 120 : 60); const x = 360 - a - b - c > 0 ? 360 - a - b - c : null;
        if (x) return it(L(`ארבע זוויות סביב נקודה: ${a}°, ${b}°, ${c}° ו-x. מצאו x.`, `Four angles around a point: ${a}°, ${b}°, ${c}° and x. Find x.`), x + "°", x, [[`x = 360° − ${a}° − ${b}° − ${c}° = ${x}°`, L("סכום הזוויות סביב נקודה 360°", "The angles around a point add up to 360°")]]); }
      return it(L(`בין שני ישרים מקבילים זווית אחת היא ${a}°. מה גודל הזווית החד-צדדית לה?`, `Between two parallel lines one angle is ${a}°. What is the co-interior angle to it?`), 180 - a + "°", 180 - a, [[`180° − ${a}° = ${180 - a}°`, L("זוויות חד-צדדיות משלימות ל-180°", "Co-interior angles add up to 180°")]]); },
    quads: L => { const k = R(0, 4), a = R(40, 140), d = R(5, 20);
      if (k === 0) return it(L(`במקבילית ∠A = ${a}°. מה גודל ∠B?`, `In a parallelogram ∠A = ${a}°. What is ∠B?`), 180 - a + "°", 180 - a, [[`∠B = 180° − ${a}° = ${180 - a}°`, L("זוויות סמוכות במקבילית משלימות ל-180°", "Neighbouring angles in a parallelogram add up to 180°")]]);
      if (k === 1) return it(L(`במקבילית ∠A = ${a}°. מה גודל ∠C?`, `In a parallelogram ∠A = ${a}°. What is ∠C?`), a + "°", a, [[`∠C = ∠A = ${a}°`, L("זוויות נגדיות במקבילית שוות", "Opposite angles in a parallelogram are equal")]]);
      if (k === 2) return it(L(`במלבן אלכסון אחד ${d}. מה אורך האלכסון השני?`, `In a rectangle one diagonal is ${d}. How long is the other?`), d, d, [[`${d}`, L("במלבן האלכסונים שווים", "In a rectangle the diagonals are equal")]]);
      if (k === 3) return it(L(`במעוין צלע ${d}. מה ההיקף?`, `A rhombus has side ${d}. What is the perimeter?`), 4 * d, 4 * d, [[`4 · ${d} = ${4 * d}`, L("במעוין כל הצלעות שוות", "In a rhombus all the sides are equal")]]);
      const p = R(3, 12), q = R(3, 12); return it(L(`במעוין האלכסונים ${2 * p} ו-${2 * q}. מה השטח?`, `A rhombus has diagonals ${2 * p} and ${2 * q}. What is the area?`), 2 * p * q, 2 * p * q, [[`${2 * p} · ${2 * q} / 2 = ${2 * p * q}`, L("שטח מעוין = מכפלת האלכסונים חלקי 2", "Area of a rhombus = product of the diagonals divided by 2")]]); },
    circle: L => { const r = R(2, 12), k = R(0, 3);
      if (k === 0) return it(L(`רדיוס ${r}. מה היקף המעגל? (השאירו π)`, `Radius ${r}. What is the circumference? (leave π)`), 2 * r + "π", 2 * r * Math.PI, [[`P = 2π · ${r} = ${2 * r}π`, L("היקף מעגל 2πr", "Circumference 2πr")]]);
      if (k === 1) return it(L(`רדיוס ${r}. מה שטח העיגול? (השאירו π)`, `Radius ${r}. What is the area? (leave π)`), r * r + "π", r * r * Math.PI, [[`S = π · ${r}² = ${r * r}π`, L("שטח עיגול πr²", "Area πr²")]]);
      if (k === 2) return it(L(`קוטר ${2 * r}. מה שטח העיגול? (השאירו π)`, `Diameter ${2 * r}. What is the area? (leave π)`), r * r + "π", r * r * Math.PI, [[`r = ${2 * r} / 2 = ${r}`, L("הרדיוס חצי מהקוטר", "The radius is half the diameter")], [`S = π · ${r}² = ${r * r}π`, L("שטח עיגול", "Area of a circle")]]);
      return it(L(`שטח עיגול ${r * r}π. מה הרדיוס?`, `A circle's area is ${r * r}π. What is the radius?`), r, r, [[`r² = ${r * r}`, L("מחלקים ב-π", "Divide by π")], [`r = ${r}`, L("שורש", "Square root")]]); },
    midpoint: L => { const ax = R(-8, 8), ay = R(-8, 8), mx = R(-6, 6), my = R(-6, 6), bx = 2 * mx - ax, by = 2 * my - ay, k = R(0, 2);
      if (k === 0) return it(L(`A(${ax}, ${ay}) , B(${bx}, ${by}). מה שיעור ה-x של האמצע?`, `A(${ax}, ${ay}) , B(${bx}, ${by}). What is the x-coordinate of the midpoint?`), mx, mx, [[`(${ax} + ${bx}) / 2 = ${mx}`, L("ממוצע ה-x-ים", "The average of the x's")]]);
      if (k === 1) return it(L(`A(${ax}, ${ay}) , B(${bx}, ${by}). מה שיעור ה-y של האמצע?`, `A(${ax}, ${ay}) , B(${bx}, ${by}). What is the y-coordinate of the midpoint?`), my, my, [[`(${ay} + ${by}) / 2 = ${my}`, L("ממוצע ה-y-ים", "The average of the y's")]]);
      return it(L(`M(${mx}, ${my}) אמצע AB , A(${ax}, ${ay}). מה שיעור ה-x של B?`, `M(${mx}, ${my}) is the midpoint of AB , A(${ax}, ${ay}). What is the x-coordinate of B?`), bx, bx, [[`x_B = 2 · ${mx} − (${ax}) = ${bx}`, L("x_B = 2x_M − x_A", "x_B = 2x_M − x_A")]]); },
    parperp: L => { const p = nz(-5, 5), q = R(1, 5), m = frac(p, q), k = R(0, 1), b = R(-6, 6);
      if (k === 0) return it(L(`ישר מקביל ל-y = ${m}x ${sg(b)}. מה השיפוע שלו?`, `A line parallel to y = ${m}x ${sg(b)}. What is its slope?`), m, p / q, [[`m = ${m}`, L("ישרים מקבילים: אותו שיפוע", "Parallel lines: the same slope")]]);
      const pm = frac(-q, p); return it(L(`ישר מאונך לישר ששיפועו ${m}. מה השיפוע שלו?`, `A line perpendicular to a line with slope ${m}. What is its slope?`), pm, -q / p, [[`m = −1 / (${m}) = ${pm}`, L("ישרים מאונכים: מכפלת השיפועים −1", "Perpendicular lines: the slopes multiply to −1")]]); },
    whatfunc: L => { const a = nz(-5, 5), b = R(-9, 9), k = nz(-4, 4), sq = Math.random() < .4;
      if (sq) { const v = k * k + b; return it(L(`f(x) = x² ${sg(b)}. חשבו f(${k}).`, `f(x) = x² ${sg(b)}. Work out f(${k}).`), v, v, [[`f(${k}) = (${k})² ${sg(b)} = ${v}`, L("מציבים", "Substitute")]]); }
      if (Math.random() < .5) { const v = a * k + b; return it(L(`f(x) = ${fx(a, b)}. חשבו f(${k}).`, `f(x) = ${fx(a, b)}. Work out f(${k}).`), v, v, [[`f(${k}) = ${a}·(${k}) ${sg(b)} = ${v}`, L("מציבים", "Substitute")]]); }
      const x0 = R(-6, 6), c = -a * x0; return it(L(`f(x) = ${fx(a, c)}. איפה הגרף חותך את ציר x? (ערך x)`, `f(x) = ${fx(a, c)}. Where does the graph cross the x axis? (the x value)`), x0, x0, [[`${fx(a, c)} = 0`, L("חיתוך עם ציר x: f(x) = 0", "Crossing the x axis: f(x) = 0")], [`x = ${x0}`, L("פותרים", "Solve")]]); },
    parabola: L => { const h = R(-5, 5), b = -2 * h, c = R(-9, 9), k = R(0, 1);
      if (k === 0) return it(L(`y = x² ${sg(b)}x ${sg(c)}. מה שיעור ה-x של הקודקוד?`, `y = x² ${sg(b)}x ${sg(c)}. What is the x-coordinate of the vertex?`).replace("+ 0x ", "").replace("− 0x ", ""), h, h, [[`x = −(${b}) / 2 = ${h}`, L("x קודקוד = −b / 2a", "vertex x = −b / 2a")]]);
      const y = h * h + b * h + c; return it(L(`y = x² ${sg(b)}x ${sg(c)}. מה שיעור ה-y של הקודקוד?`, `y = x² ${sg(b)}x ${sg(c)}. What is the y-coordinate of the vertex?`), y, y, [[`x = ${h}`, L("x קודקוד = −b / 2a", "vertex x = −b / 2a")], [`y = ${h}² ${sg(b)}·${h} ${sg(c)} = ${y}`, L("מציבים", "Substitute")]]); },
    geom: L => { const a = R(1, 5), q = one([2, 3, -2]), n = R(3, 6), v = a * Math.pow(q, n - 1), qs = q < 0 ? "(−" + (-q) + ")" : String(q), qShow = q < 0 ? "−" + (-q) : String(q);
      if (Math.random() < .6) return it(L(`a₁ = ${a} , q = ${qShow}. מה a${n}?`, `a₁ = ${a} , q = ${qShow}. What is a${n}?`).replace(/a(\d)\?/, (m, d) => "a" + "₀₁₂₃₄₅₆₇₈₉"[d] + "?"), v, v, [[`a${n} = ${a} · ${qs}^${n - 1} = ${v}`, L("aₙ = a₁ · qⁿ⁻¹", "aₙ = a₁ · qⁿ⁻¹")]]);
      const s = a * (Math.pow(q, n) - 1) / (q - 1); return it(L(`a₁ = ${a} , q = ${qShow}. מה סכום ${n} האיברים הראשונים?`, `a₁ = ${a} , q = ${qShow}. What is the sum of the first ${n} terms?`), s, s, [[`S = ${a}(${qs}^${n} − 1) / (${qs} − 1) = ${s}`, L("נוסחת הסכום", "The sum formula")]]); },
    prob: L => { const k = R(0, 3);
      if (k === 0) { const r = R(1, 9), b = R(1, 9), f = frac(r, r + b); return it(L(`בשקית ${r} כדורים אדומים ו-${b} כחולים. מה הסיכוי להוציא אדום?`, `A bag has ${r} red balls and ${b} blue ones. What is the chance of a red one?`), f, r / (r + b), [[`${r} / ${r + b} = ${f}`, L("רצויות חלקי אפשריות", "Wanted over possible")]]); }
      if (k === 1) { const p = R(1, 9) / 10; return it(L(`הסיכוי לגשם ${p}. מה הסיכוי שלא ירד גשם?`, `The chance of rain is ${p}. What is the chance of no rain?`), r2(1 - p), 1 - p, [[`1 − ${p} = ${r2(1 - p)}`, L("משלים", "The complement")]]); }
      if (k === 2) { const n = R(1, 5), f = frac(6 - n, 6); return it(L(`בקובייה: מה הסיכוי לקבל מספר גדול מ-${n}?`, `With a die: what is the chance of more than ${n}?`), f, (6 - n) / 6, [[`${6 - n} / 6 = ${f}`, L("תוצאות רצויות מתוך 6", "Wanted outcomes out of 6")]]); }
      const a = R(1, 3), b = R(1, 3), f = frac(a * b, 36); return it(L(`מטילים קובייה פעמיים. מה הסיכוי לקבל מספר קטן מ-${a + 1} בראשונה ומספר קטן מ-${b + 1} בשנייה?`, `You throw a die twice. What is the chance of less than ${a + 1} on the first and less than ${b + 1} on the second?`), f, a * b / 36, [[`${a}/6 · ${b}/6 = ${f}`, L("בלתי תלויים: כופלים", "Independent: multiply")]]); },
    deriv: L => { const a = nz(-5, 5), n = R(2, 5), k = nz(-3, 3), v = a * n * Math.pow(k, n - 1);
      if (Math.random() < .5) { const b = nz(-6, 6), v2 = 2 * a * k + b; return it(L(`f(x) = ${a}x² ${sg(b)}x. חשבו f'(${k}).`, `f(x) = ${a}x² ${sg(b)}x. Work out f'(${k}).`), v2, v2, [[`f'(x) = ${2 * a}x ${sg(b)}`, L("גוזרים כל איבר", "Differentiate each term")], [`f'(${k}) = ${v2}`, L("מציבים", "Substitute")]]); }
      return it(L(`f(x) = ${a === 1 ? "" : a}x^${n}. חשבו f'(${k}).`, `f(x) = ${a === 1 ? "" : a}x^${n}. Work out f'(${k}).`), v, v, [[`f'(x) = ${a * n}x^${n - 1}`, L("מורידים את החזקה ומקטינים ב-1", "Bring the power down and lower it by 1")], [`f'(${k}) = ${v}`, L("מציבים", "Substitute")]]); },
    tangent: L => { const b = R(-6, 6), k = nz(-4, 4), m = 2 * k + b;
      return it(L(`מה שיפוע המשיק ל-f(x) = x² ${sg(b)}x בנקודה x = ${k}?`, `What is the slope of the tangent to f(x) = x² ${sg(b)}x at x = ${k}?`), m, m, [[`f'(x) = 2x ${sg(b)}`, L("גוזרים", "Differentiate")], [`m = f'(${k}) = ${m}`, L("השיפוע הוא הנגזרת בנקודה", "The slope is the derivative at the point")]]); },
    extrema: L => { const h = nz(-6, 6), b = -2 * h, c = R(-9, 9);
      if (Math.random() < .6) return it(L(`f(x) = x² ${sg(b)}x ${sg(c)}. באיזה x יש מינימום?`, `f(x) = x² ${sg(b)}x ${sg(c)}. At which x is there a minimum?`), h, h, [[`f'(x) = 2x ${sg(b)} = 0`, L("בנקודת קיצון f' = 0", "At an extreme point f' = 0")], [`x = ${h}`, L("פותרים", "Solve")]]);
      const v = -(h * h) + 2 * h * h + c; return it(L(`f(x) = −x² ${sg(-b)}x ${sg(c)}. מה הערך המקסימלי של f?`, `f(x) = −x² ${sg(-b)}x ${sg(c)}. What is the maximum value of f?`), v, v, [[`f'(x) = −2x ${sg(-b)} = 0 ⟹ x = ${h}`, L("בנקודת קיצון f' = 0", "At an extreme point f' = 0")], [`f(${h}) = ${v}`, L("מציבים", "Substitute")]]); },
    speed: L => { const v = R(2, 30), t = R(2, 9), s = v * t, k = R(0, 2);
      if (k === 0) return it(L(`גוף עובר ${s} מ' ב-${t} שניות. מה מהירותו (מ'/ש')?`, `A body covers ${s} m in ${t} seconds. What is its speed (m/s)?`), v, v, [[`v = ${s} / ${t} = ${v}`, L("מהירות = דרך / זמן", "Speed = distance / time")]]);
      if (k === 1) return it(L(`מכונית נוסעת ${v * 4} קמ"ש במשך ${t} שעות. כמה ק"מ עברה?`, `A car drives at ${v * 4} km/h for ${t} hours. How many km did it cover?`), v * 4 * t, v * 4 * t, [[`s = ${v * 4} · ${t} = ${v * 4 * t}`, L("דרך = מהירות · זמן", "Distance = speed · time")]]);
      return it(L(`כמה שניות לוקח לעבור ${s} מ' במהירות ${v} מ'/ש'?`, `How many seconds does it take to cover ${s} m at ${v} m/s?`), t, t, [[`t = ${s} / ${v} = ${t}`, L("זמן = דרך / מהירות", "Time = distance / speed")]]); },
    accel: L => { const a = R(1, 6), t = R(2, 8), v0 = R(0, 10), k = R(0, 2);
      if (k === 0) return it(L(`מהירות עלתה מ-${v0} ל-${v0 + a * t} m/s ב-${t} שניות. מה התאוצה (m/s²)?`, `The speed rose from ${v0} to ${v0 + a * t} m/s in ${t} seconds. What is the acceleration (m/s²)?`), a, a, [[`a = (${v0 + a * t} − ${v0}) / ${t} = ${a}`, L("תאוצה = שינוי המהירות / זמן", "Acceleration = change in speed / time")]]);
      if (k === 1) return it(L(`גוף מתחיל ב-${v0} m/s ומאיץ ב-${a} m/s². מה מהירותו אחרי ${t} שניות?`, `A body starts at ${v0} m/s and accelerates at ${a} m/s². What is its speed after ${t} seconds?`), v0 + a * t, v0 + a * t, [[`v = ${v0} + ${a} · ${t} = ${v0 + a * t}`, L("v = v₀ + at", "v = v₀ + at")]]);
      const x = a * t * t / 2; return it(L(`גוף ממנוחה, a = ${a} m/s². כמה מטרים עבר ב-${t} שניות?`, `A body starts from rest, a = ${a} m/s². How many metres does it cover in ${t} seconds?`), x, x, [[`x = ½ · ${a} · ${t}² = ${x}`, L("x = ½at² (ממנוחה)", "x = ½at² (from rest)")]]); },
    freefall: L => { const t = R(1, 6), k = R(0, 2);
      if (k === 0) return it(L(`גוף נופל ממנוחה ${t} שניות (g = 10). מה מהירותו (m/s)?`, `A body falls from rest for ${t} seconds (g = 10). What is its speed (m/s)?`), 10 * t, 10 * t, [[`v = 10 · ${t} = ${10 * t}`, L("v = gt", "v = gt")]]);
      if (k === 1) return it(L(`גוף נופל ממנוחה ${t} שניות (g = 10). כמה מטרים נפל?`, `A body falls from rest for ${t} seconds (g = 10). How many metres did it fall?`), 5 * t * t, 5 * t * t, [[`h = ½ · 10 · ${t}² = ${5 * t * t}`, L("h = ½gt²", "h = ½gt²")]]);
      return it(L(`גוף נופל ממנוחה מגובה ${5 * t * t} מ' (g = 10). כמה שניות עד הקרקע?`, `A body falls from rest from ${5 * t * t} m (g = 10). How many seconds until the ground?`), t, t, [[`${5 * t * t} = 5t² ⟹ t² = ${t * t}`, L("h = ½gt²", "h = ½gt²")], [`t = ${t}`, L("שורש", "Square root")]]); },
    newton: L => { const m = R(2, 12), a = R(1, 6), k = R(0, 3);
      if (k === 0) return it(L(`כוח של ${m * a} N פועל על גוף של ${m} ק"ג. מה התאוצה (m/s²)?`, `A force of ${m * a} N acts on a ${m} kg body. What is the acceleration (m/s²)?`), a, a, [[`a = ${m * a} / ${m} = ${a}`, L("F = ma", "F = ma")]]);
      if (k === 1) return it(L(`מה המשקל (N) של גוף שמסתו ${m} ק"ג? (g = 10)`, `What is the weight (N) of a ${m} kg body? (g = 10)`), 10 * m, 10 * m, [[`W = ${m} · 10 = ${10 * m}`, L("W = mg", "W = mg")]]);
      if (k === 2) return it(L(`גוף של ${m} ק"ג מאיץ ב-${a} m/s². מה הכוח השקול (N)?`, `A ${m} kg body accelerates at ${a} m/s². What is the net force (N)?`), m * a, m * a, [[`F = ${m} · ${a} = ${m * a}`, L("F = ma", "F = ma")]]);
      const f2 = R(1, 20), f1 = m * a + f2; return it(L(`על גוף של ${m} ק"ג פועלים ${f1} N ימינה ו-${f2} N שמאלה. מה התאוצה (m/s²)?`, `A ${m} kg body has ${f1} N to the right and ${f2} N to the left. What is the acceleration (m/s²)?`), a, a, [[`F = ${f1} − ${f2} = ${m * a} N`, L("כוח שקול", "Net force")], [`a = ${m * a} / ${m} = ${a}`, L("F = ma", "F = ma")]]); },
    energy: L => { const m = R(1, 10), v = R(1, 10), h = R(1, 20), F = R(5, 100), d = R(1, 10), k = R(0, 2);
      if (k === 0) return it(L(`דוחפים בכוח ${F} N לאורך ${d} מ'. מה העבודה (J)?`, `You push with ${F} N over ${d} m. What is the work (J)?`), F * d, F * d, [[`W = ${F} · ${d} = ${F * d}`, L("W = F · d", "W = F · d")]]);
      if (k === 1) return it(L(`גוף של ${m} ק"ג נע ב-${v} m/s. מה האנרגיה הקינטית (J)?`, `A ${m} kg body moves at ${v} m/s. What is its kinetic energy (J)?`), m * v * v / 2, m * v * v / 2, [[`Eₖ = ½ · ${m} · ${v}² = ${m * v * v / 2}`, L("Eₖ = ½mv²", "Eₖ = ½mv²")]]);
      return it(L(`גוף של ${m} ק"ג בגובה ${h} מ' (g = 10). מה האנרגיה הפוטנציאלית (J)?`, `A ${m} kg body at ${h} m (g = 10). What is its potential energy (J)?`), 10 * m * h, 10 * m * h, [[`Eₚ = ${m} · 10 · ${h} = ${10 * m * h}`, L("Eₚ = mgh", "Eₚ = mgh")]]); },
    ohm: L => { const I = R(1, 6), Rr = R(2, 12), V = I * Rr, k = R(0, 2);
      if (k === 0) return it(L(`מתח ${V} V והתנגדות ${Rr} Ω. מה הזרם (A)?`, `Voltage ${V} V and resistance ${Rr} Ω. What is the current (A)?`), I, I, [[`I = ${V} / ${Rr} = ${I}`, L("חוק אוהם: I = V / R", "Ohm's law: I = V / R")]]);
      if (k === 1) return it(L(`זרם ${I} A בנגד של ${Rr} Ω. מה המתח (V)?`, `A current of ${I} A in a ${Rr} Ω resistor. What is the voltage (V)?`), V, V, [[`V = ${I} · ${Rr} = ${V}`, L("V = IR", "V = IR")]]);
      return it(L(`מתח ${V} V וזרם ${I} A. מה ההספק (W)?`, `Voltage ${V} V and current ${I} A. What is the power (W)?`), V * I, V * I, [[`P = ${V} · ${I} = ${V * I}`, L("P = VI", "P = VI")]]); },
    series: L => { const k = R(0, 2);
      if (k === 0) { const a = R(1, 20), b = R(1, 20); return it(L(`נגדים של ${a} Ω ו-${b} Ω בטור. מה ההתנגדות השקולה (Ω)?`, `Resistors of ${a} Ω and ${b} Ω in series. What is the equivalent resistance (Ω)?`), a + b, a + b, [[`R = ${a} + ${b} = ${a + b}`, L("בטור מחברים", "In series, add")]]); }
      if (k === 1) { const [a, b, r] = one([[3, 6, 2], [6, 12, 4], [4, 12, 3], [10, 15, 6], [12, 24, 8], [6, 3, 2], [20, 30, 12], [8, 8, 4]]); return it(L(`נגדים של ${a} Ω ו-${b} Ω במקביל. מה ההתנגדות השקולה (Ω)?`, `Resistors of ${a} Ω and ${b} Ω in parallel. What is the equivalent resistance (Ω)?`), r, r, [[`R = ${a}·${b} / (${a} + ${b}) = ${r}`, L("שניים במקביל: מכפלה חלקי סכום", "Two in parallel: product over sum")]]); }
      const a = R(1, 6), b = R(1, 6), I = R(1, 4); return it(L(`נגדים של ${a} Ω ו-${b} Ω בטור, מתח ${(a + b) * I} V. מה הזרם (A)?`, `Resistors of ${a} Ω and ${b} Ω in series, voltage ${(a + b) * I} V. What is the current (A)?`), I, I, [[`R = ${a + b} Ω`, L("בטור מחברים", "In series, add")], [`I = ${(a + b) * I} / ${a + b} = ${I}`, L("חוק אוהם", "Ohm's law")]]); },
    atom: L => { const E = one([["H", 1, 1], ["He", 2, 4], ["Li", 3, 7], ["C", 6, 12], ["N", 7, 14], ["O", 8, 16], ["F", 9, 19], ["Na", 11, 23], ["Mg", 12, 24], ["Al", 13, 27], ["Si", 14, 28], ["P", 15, 31], ["S", 16, 32], ["Cl", 17, 35], ["K", 19, 39], ["Ca", 20, 40]]), [s, Z, A] = E, k = R(0, 2);
      if (k === 0) return it(L(`ל-${s}: Z = ${Z} , A = ${A}. כמה נויטרונים?`, `${s}: Z = ${Z} , A = ${A}. How many neutrons?`), A - Z, A - Z, [[`${A} − ${Z} = ${A - Z}`, L("נויטרונים = A − Z", "Neutrons = A − Z")]]);
      if (k === 1) return it(L(`ל-${s} Z = ${Z}. כמה אלקטרונים באטום ניטרלי?`, `${s} has Z = ${Z}. How many electrons in a neutral atom?`), Z, Z, [[`${Z}`, L("באטום ניטרלי אלקטרונים = פרוטונים", "In a neutral atom electrons = protons")]]);
      const ion = Z <= 3 || (Z >= 11 && Z <= 13) || Z >= 19 ? 1 : -1, ch = ion > 0 ? (Z % 8 === 3 || Z === 3 || Z === 19 ? 1 : Z === 12 || Z === 20 ? 2 : 3) : (Z === 9 || Z === 17 ? 1 : 2), e = Z - ion * ch;
      return it(L(`ל-${s} Z = ${Z}. כמה אלקטרונים ביון עם מטען ${ion > 0 ? "+" : "−"}${ch}?`, `${s} has Z = ${Z}. How many electrons in its ion with charge ${ion > 0 ? "+" : "−"}${ch}?`), e, e, [[`${Z} ${ion > 0 ? "−" : "+"} ${ch} = ${e}`, ion > 0 ? L("יון חיובי מסר אלקטרונים", "A positive ion gave away electrons") : L("יון שלילי קיבל אלקטרונים", "A negative ion gained electrons")]]); },
    periodic: L => { const Z = R(1, 20), arr = Z <= 2 ? [Z] : Z <= 10 ? [2, Z - 2] : Z <= 18 ? [2, 8, Z - 10] : [2, 8, 8, Z - 18], k = R(0, 2);
      if (k === 0) return it(L(`סידור ${arr.join(", ")}. באיזה מחזור היסוד?`, `Arrangement ${arr.join(", ")}. Which period is the element in?`), arr.length, arr.length, [[`${arr.length}`, L("מחזור = מספר רמות", "Period = number of shells")]]);
      if (k === 1) return it(L(`סידור ${arr.join(", ")}. כמה אלקטרונים ברמה החיצונית?`, `Arrangement ${arr.join(", ")}. How many electrons in the outer shell?`), arr[arr.length - 1], arr[arr.length - 1], [[`${arr[arr.length - 1]}`, L("המספר האחרון בסידור", "The last number in the arrangement")]]);
      return it(L(`מה המספר האטומי של היסוד עם סידור ${arr.join(", ")}?`, `What is the atomic number of the element with arrangement ${arr.join(", ")}?`), Z, Z, [[`${arr.join(" + ")} = ${Z}`, L("מחברים את כל האלקטרונים", "Add all the electrons")]]); },
    mole: L => { const C = one([["H₂O", 18], ["CO₂", 44], ["CH₄", 16], ["NH₃", 17], ["NaCl", 58.5], ["O₂", 32], ["N₂", 28], ["HCl", 36.5]]), [f, M] = C, n = one([0.5, 1, 2, 3, 4]), k = R(0, 1);
      if (k === 0) return it(L(`כמה מול יש ב-${r2(n * M)} גרם ${f}? (M = ${M})`, `How many moles are in ${r2(n * M)} grams of ${f}? (M = ${M})`), n, n, [[`n = ${r2(n * M)} / ${M} = ${n}`, L("n = m / M", "n = m / M")]]);
      return it(L(`מה המסה (גרם) של ${n} מול ${f}? (M = ${M})`, `What is the mass (grams) of ${n} mol of ${f}? (M = ${M})`), r2(n * M), n * M, [[`m = ${n} · ${M} = ${r2(n * M)}`, L("m = n · M", "m = n · M")]]); },
    balance: L => { const [q, a, why, whyEn] = one([["N₂ + _H₂ → 2NH₃", 3, "6 אטומי מימן בצד ימין", "6 hydrogen atoms on the right"], ["_Na + Cl₂ → 2NaCl", 2, "2 אטומי נתרן בצד ימין", "2 sodium atoms on the right"], ["2Mg + O₂ → _MgO", 2, "2 מגנזיום ו-2 חמצן", "2 magnesium and 2 oxygen"],
        ["_H₂ + O₂ → 2H₂O", 2, "4 אטומי מימן בצד ימין", "4 hydrogen atoms on the right"], ["2Al + _Cl₂ → 2AlCl₃", 3, "6 אטומי כלור בצד ימין", "6 chlorine atoms on the right"], ["4Fe + _O₂ → 2Fe₂O₃", 3, "6 אטומי חמצן בצד ימין", "6 oxygen atoms on the right"],
        ["CH₄ + _O₂ → CO₂ + 2H₂O", 2, "4 אטומי חמצן בצד ימין", "4 oxygen atoms on the right"], ["2H₂O₂ → 2H₂O + _O₂", 1, "4 חמצן משמאל, 2 במים", "4 oxygen on the left, 2 in the water"], ["_K + Br₂ → 2KBr", 2, "2 אטומי אשלגן בצד ימין", "2 potassium atoms on the right"],
        ["Zn + _HCl → ZnCl₂ + H₂", 2, "2 כלור ו-2 מימן בצד ימין", "2 chlorine and 2 hydrogen on the right"], ["_N₂ + O₂ → 2NO", 1, "2 אטומי חנקן בצד ימין", "2 nitrogen atoms on the right"], ["C₃H₈ + _O₂ → 3CO₂ + 4H₂O", 5, "10 אטומי חמצן בצד ימין", "10 oxygen atoms on the right"]]);
      return it(L(`${q}. מה המקדם החסר?`, `${q}. What is the missing coefficient?`), a, a, [[`${a}`, L(why, whyEn)]]); },
  };
  // congruence: questions about which theorem
  G.congruence = L => { const k = R(0, 3), names = [["צ.ז.צ", "SAS", "צזצ", "שתי צלעות והזווית שביניהן שוות", "two sides and the angle between them are equal"], ["ז.צ.ז", "ASA", "זצז", "שתי זוויות והצלע שביניהן שוות", "two angles and the side between them are equal"], ["צ.צ.צ", "SSS", "צצצ", "שלוש הצלעות שוות", "all three sides are equal"], ["צ.צ.ז", "SSA", "צצז", "שתי צלעות והזווית מול הגדולה שוות", "two sides and the angle opposite the larger one are equal"]][k];
    return { q: L(`ידוע ש${names[3]}. לפי איזה משפט המשולשים חופפים? (צזצ / זצז / צצצ / צצז)`, `We know ${names[4]}. By which theorem are the triangles congruent? (SAS / ASA / SSS / SSA)`), a: L(names[0], names[1]), v: [names[2], names[1]], steps: [[L(names[0], names[1]), L(names[3], names[4])]] }; };
  const api = { has: id => !!G[id], make: (id, lang, n) => { const L = (he, en) => lang === "he" ? he : en, out = [], seen = new Set(); for (let i = 0; i < n * 4 && out.length < n; i++) { const x = G[id](L); if (!x || seen.has(x.q)) continue; seen.add(x.q); out.push(x); } return out; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ClassGen = api;
})(this);
