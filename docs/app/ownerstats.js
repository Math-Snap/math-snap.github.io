// The owner's numbers, inside the app: how many downloads and how many new accounts.
// Shown only in the owner's own profile. The database rules also let only that account read the numbers.
(function(){
  const OWNER = "eitandror2012@gmail.com";
  const DOCS = "https://firestore.googleapis.com/v1/projects/math-snap-529bc/databases/(default)/documents";
  const RULES = `    match /members/{uid} {
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['created', 'platform', 'at'])
        && request.resource.data.created is timestamp
        && request.resource.data.platform in ['android', 'ios', 'web', 'windows']
        && request.resource.data.at == request.time;
      allow read: if request.auth != null && request.auth.token.email_verified == true
        && request.auth.token.email == '${OWNER}';
    }`;
  const css = document.createElement("style");
  css.textContent = `.ostatsapp{display:flex;flex-direction:column;gap:14px}
.ostatsapp .head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ostatsapp h2{margin:0;font-size:18px}
.ostatsapp .grp{display:flex;flex-direction:column;gap:8px}
.ostatsapp .grp>b{font-size:14px;color:var(--muted)}
.ostatsapp .tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.ostatsapp .tile{background:var(--pen-soft);border-radius:14px;padding:10px 8px;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.ostatsapp .tile.main{background:var(--pen);color:var(--on-pen)}
.ostatsapp .tile strong{font:700 22px/1.1 var(--mono)}
.ostatsapp .tile small{font-size:12px;opacity:.85;text-align:center}
.ostatsapp .note{font-size:13px;color:var(--muted);margin:0}
.ostatsapp pre{direction:ltr;font-variant-ligatures:none;text-align:left;font:12px/1.45 var(--mono);background:var(--surface-2,#f4f5f8);border-radius:10px;padding:10px;overflow-x:auto;margin:0}
@media (max-width:380px){.ostatsapp .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  document.head.append(css);

  const isStatsOwner = () => typeof account !== "undefined" && account && String(account.email || "").toLowerCase() === OWNER;
  const tokenOf = () => window.SmartRead && SmartRead.token ? SmartRead.token() : Promise.resolve("");

  async function count(tok, coll, field, since){
    const q = { from: [{ collectionId: coll }] };
    if (since) q.where = { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: since.toISOString() } } };
    const r = await fetch(DOCS + ":runAggregationQuery", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok },
      body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: q, aggregations: [{ alias: "n", count: {} }] } }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error((j && j.error && j.error.status) || "HTTP " + r.status); e.status = j && j.error && j.error.status; throw e; }
    return +((j && j[0] && j[0].result && j[0].result.aggregateFields.n.integerValue) || 0);
  }
  const starts = () => { const d = new Date(); d.setHours(0, 0, 0, 0); const ago = n => new Date(d.getTime() - n * 864e5); return [null, d, ago(6), ago(29)]; };
  const nf = n => n.toLocaleString(lang === "he" ? "he-IL" : "en-US");

  function tiles(nums){
    const names = [pick("Total", "סה״כ"), pick("Today", "היום"), pick("7 days", "7 ימים"), pick("30 days", "30 יום")];
    const t = el("div", "tiles");
    nums.forEach((n, i) => { const x = el("div", "tile" + (i === 0 ? " main" : "")); x.append(el("strong", null, n == null ? "—" : nf(n)), el("small", null, names[i])); t.append(x); });
    return t;
  }

  function card(){
    if (!isStatsOwner()) return null;
    const sec = el("section", "panel ostatsapp"); sec.dir = lang === "he" ? "rtl" : "ltr";
    const head = el("div", "head"); head.append(el("h2", null, "📊 " + pick("Your app's numbers", "המספרים של האפליקציה")));
    const again = el("button", "linkbtn", pick("Refresh", "רענון")); again.type = "button"; head.append(again);
    const body = el("div", "grp"); body.append(el("p", "note", pick("Loading…", "טוען…")));
    sec.append(head, body, el("p", "note", pick("Only you can see this.", "רק את/ה רואה את זה.")));
    async function load(){
      body.innerHTML = ""; body.append(el("p", "note", pick("Loading…", "טוען…")));
      const tok = await tokenOf();
      if (!tok) { body.innerHTML = ""; body.append(el("p", "note", pick("Couldn't connect. Check the internet and tap Refresh.", "אין חיבור. בדקו את האינטרנט ולחצו רענון."))); return; }
      const S = starts();
      const run = (coll, field) => Promise.all(S.map(s => count(tok, coll, field, s)));
      const [dl, ac] = await Promise.allSettled([run("installs", "first"), run("members", "created")]);
      body.innerHTML = "";
      const g1 = el("div", "grp"); g1.append(el("b", null, "📲 " + pick("Downloads (devices that opened the app)", "הורדות (מכשירים שפתחו את האפליקציה)")));
      g1.append(dl.status === "fulfilled" ? tiles(dl.value) : el("p", "note", pick("Couldn't load downloads.", "לא הצלחתי לטעון הורדות.")));
      const g2 = el("div", "grp"); g2.append(el("b", null, "👤 " + pick("New accounts", "חשבונות חדשים")));
      if (ac.status === "fulfilled") { g2.append(tiles(ac.value)); g2.append(el("p", "note", pick("Accounts are counted from the moment someone signs in with the new version (with the date the account was made).", "חשבון נספר מהרגע שמישהו נכנס עם הגרסה החדשה (לפי התאריך שבו החשבון נפתח)."))); }
      else if (ac.reason && ac.reason.status === "PERMISSION_DENIED") {
        g2.append(el("p", "note", pick("One step left: in console.firebase.google.com → math-snap → Firestore Database → Rules, paste this block right after the installs block (before the last two } lines), then Publish. Keep everything that's already there.",
          "נשאר צעד אחד: ב-console.firebase.google.com ← math-snap ← Firestore Database ← Rules, הדביקו את הבלוק הזה מיד אחרי הבלוק של installs (לפני שתי שורות ה-} האחרונות), ולחצו Publish. אל תמחקו שום דבר שכבר יש שם.")));
        const pre = el("pre"); pre.textContent = RULES; g2.append(pre);
        const cp = el("button", "linkbtn", pick("Copy the block", "העתקת הבלוק")); cp.type = "button";
        cp.onclick = () => { const done = () => { cp.textContent = pick("Copied ✓", "הועתק ✓"); }; try { navigator.clipboard.writeText(RULES).then(done, () => { const r = document.createRange(); r.selectNodeContents(pre); const se = getSelection(); se.removeAllRanges(); se.addRange(r); }); } catch (e) {}};
        g2.append(cp);
      } else g2.append(el("p", "note", pick("Couldn't load accounts.", "לא הצלחתי לטעון חשבונות.")));
      body.append(g1, g2);
    }
    again.onclick = load; load();
    return sec;
  }
  window.OwnerStats = { card, RULES };
})();
