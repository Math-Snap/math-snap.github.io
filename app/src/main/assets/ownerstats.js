// The owner's numbers, inside the app: how many downloads and how many new accounts.
// Shown only in the owner's own profile. The database rules also let only that account read the numbers.
(function(){
  const OWNER = "eitandror2012@gmail.com";
  const DOCS = "https://firestore.googleapis.com/v1/projects/math-snap-49bf0/databases/(default)/documents";
  const ME = "request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == '" + OWNER + "'";
  const RULES = `    match /members/{uid} {
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['created', 'platform', 'at', 'email', 'name'])
        && request.resource.data.created is timestamp
        && request.resource.data.platform in ['android', 'ios', 'web', 'windows']
        && request.resource.data.get('email', '') == request.auth.token.get('email', '')
        && request.resource.data.get('name', '') is string && request.resource.data.get('name', '').size() <= 80
        && request.resource.data.at == request.time;
      allow read: if ${ME};
    }
    match /grants/{email} {
      allow read: if request.auth != null && (request.auth.token.email == email || (${ME}));
      allow create, update: if ${ME}
        && request.resource.data.keys().hasOnly(['pro', 'at']) && request.resource.data.pro is bool;
      allow delete: if ${ME};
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
.ostatsapp .accq{width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font:inherit;background:var(--surface);color:var(--ink)}
.ostatsapp .acclist{display:flex;flex-direction:column;gap:6px;max-height:60vh;overflow:auto}
.ostatsapp .acc{display:flex;align-items:center;gap:10px;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px}
.ostatsapp .acc .who{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.ostatsapp .acc .who b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ostatsapp .acc .who span{font-size:12px;color:var(--muted)}
.ostatsapp .acc .pro{display:flex;flex-direction:column;align-items:center;gap:2px}
.ostatsapp .acc .pro small{font-size:11px;font-weight:700;color:var(--pen)}
.ostatsapp .give{display:flex;gap:8px}.ostatsapp .give .btn{flex:none;padding-inline:16px}
.ostatsapp .given{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ostatsapp .chip{display:inline-flex;align-items:center;gap:6px;background:var(--pen-soft);color:var(--pen);border-radius:999px;padding:4px 6px 4px 12px;font-size:13px;font-weight:600;max-width:100%}
.ostatsapp .chip span{overflow:hidden;text-overflow:ellipsis}
.ostatsapp .chip button{border:0;background:none;color:inherit;cursor:pointer;font:inherit;padding:2px 6px}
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
    if (!r.ok) { const er = (j && j.error) || (Array.isArray(j) && j[0] && j[0].error) || {}; const e = new Error(er.status || "HTTP " + r.status); e.status = er.status || "HTTP " + r.status; throw e; }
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
      g1.append(dl.status === "fulfilled" ? tiles(dl.value) : el("p", "note", pick("Couldn't load downloads", "לא הצלחתי לטעון הורדות") + " (" + (dl.reason && (dl.reason.status || dl.reason.message)) + ")"));
      const g2 = el("div", "grp"); g2.append(el("b", null, "👤 " + pick("New accounts", "חשבונות חדשים")));
      if (ac.status === "fulfilled") { g2.append(tiles(ac.value)); g2.append(el("p", "note", pick("Accounts are counted from the moment someone signs in with the new version (with the date the account was made).", "חשבון נספר מהרגע שמישהו נכנס עם הגרסה החדשה (לפי התאריך שבו החשבון נפתח)."))); }
      else if ((ac.reason && ac.reason.status === "PERMISSION_DENIED") || (dl.reason && dl.reason.status === "PERMISSION_DENIED")) {
        g2.append(el("p", "note", pick("One step left: in console.firebase.google.com → math-snap → Firestore Database → Rules, paste this right after the installs block (before the last two } lines), then Publish. If you already added a members block before, delete that old one first. Keep everything else.",
          "נשאר צעד אחד: ב-console.firebase.google.com ← math-snap ← Firestore Database ← Rules, הדביקו את זה מיד אחרי הבלוק של installs (לפני שתי שורות ה-} האחרונות), ולחצו Publish. אם כבר הוספתם קודם בלוק של members, מחקו קודם את הישן. את כל השאר משאירים.")));
        const pre = el("pre"); pre.textContent = RULES; g2.append(pre);
        const cp = el("button", "linkbtn", pick("Copy the block", "העתקת הבלוק")); cp.type = "button";
        cp.onclick = () => { const done = () => { cp.textContent = pick("Copied ✓", "הועתק ✓"); }; try { navigator.clipboard.writeText(RULES).then(done, () => { const r = document.createRange(); r.selectNodeContents(pre); const se = getSelection(); se.removeAllRanges(); se.addRange(r); }); } catch (e) {}};
        g2.append(cp);
      } else g2.append(el("p", "note", pick("Couldn't load accounts", "לא הצלחתי לטעון חשבונות") + " (" + (ac.reason && (ac.reason.status || ac.reason.message)) + ")"));
      body.append(g1, g2, accountsBox());
    }
    again.onclick = load; load();
    return sec;
  }
  // ---------- the account list: email, name, made, last seen, and a Pro switch (never passwords) ----------
  const val = f => f ? (f.stringValue ?? f.timestampValue ?? f.booleanValue ?? f.integerValue ?? null) : null;
  async function members(tok){
    const r = await fetch(DOCS + ":runQuery", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "members" }], orderBy: [{ field: { fieldPath: "created" }, direction: "DESCENDING" }], limit: 1000 } }) });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const er = (j && j.error) || (Array.isArray(j) && j[0] && j[0].error) || {}; const e = new Error("members"); e.status = er.status || "HTTP " + r.status; throw e; }
    return (j || []).filter(x => x.document).map(x => { const f = x.document.fields || {}; return { uid: x.document.name.split("/").pop(), email: val(f.email) || "", name: val(f.name) || "", platform: val(f.platform) || "", created: val(f.created) ? new Date(val(f.created)) : null, seen: val(f.at) ? new Date(val(f.at)) : null }; });
  }
  async function grants(tok){
    const out = {}; let page = "";
    do {
      const r = await fetch(DOCS + "/grants?pageSize=300" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: { Authorization: "Bearer " + tok } });
      const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error("grants"); e.status = j.error && j.error.status; throw e; }
      (j.documents || []).forEach(d => { if (val((d.fields || {}).pro)) out[decodeURIComponent(d.name.split("/").pop())] = true; }); page = j.nextPageToken || "";
    } while (page);
    return out;
  }
  async function setGrant(tok, email, on){
    const name = "projects/math-snap-49bf0/databases/(default)/documents/grants/" + String(email).trim().toLowerCase();
    const w = on ? { update: { name, fields: { pro: { booleanValue: true } } }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }] } : { delete: name };
    const r = await fetch(DOCS + ":commit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ writes: [w] }) });
    return r.ok;
  }
  const when = d => d ? d.toLocaleDateString(lang === "he" ? "he-IL" : "en-GB", { day: "numeric", month: "numeric", year: "2-digit" }) : "—";
  function accountsBox(){
    const box = el("div", "grp accs");
    const top = el("div", "head"); top.append(el("b", null, "🗂 " + pick("Accounts", "החשבונות")));
    const live = el("span", "note"); top.append(live);
    const q = document.createElement("input"); q.type = "search"; q.className = "accq"; q.placeholder = pick("Search email or name", "חיפוש מייל או שם"); q.dir = "auto";
    const list = el("div", "acclist");
    // any account, also one that isn't on the list yet
    const give = el("div", "give"); const ge = document.createElement("input"); ge.type = "email"; ge.className = "accq"; ge.placeholder = pick("Give Pro to an email…", "לתת Pro למייל…"); ge.dir = "ltr";
    const gb = el("button", "btn", pick("Give Pro", "לתת Pro")); gb.type = "button"; const gmsg = el("span", "note");
    gb.onclick = async () => { const m = ge.value.trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { gmsg.textContent = pick("Check the email.", "בדקו את המייל."); return; }
      gb.disabled = true; const tok = await tokenOf(); const ok = tok && await setGrant(tok, m, true).catch(() => false); gb.disabled = false;
      gmsg.textContent = ok ? pick("Done ✓ Pro turns on in their app within a few minutes.", "בוצע ✓ ה-Pro יידלק אצלם תוך כמה דקות.") : pick("Didn't work. Add the rules block first.", "לא הצליח. קודם מוסיפים את בלוק החוקים.");
      if (ok) { G[m] = true; ge.value = ""; draw(); } };
    give.append(ge, gb); const given = el("div", "given");
    function drawGiven(){ given.innerHTML = ""; const ems = Object.keys(G).filter(k => G[k]).sort(); if (!ems.length) return;
      given.append(el("small", "note", pick("Have Pro from you:", "קיבלו ממך Pro:")));
      ems.forEach(m => { const c = el("span", "chip"); const t = el("span", null, m); t.dir = "ltr"; const x = el("button", null, "✕"); x.type = "button"; x.setAttribute("aria-label", pick("Remove Pro from ", "להסיר Pro מ-") + m);
        x.onclick = async () => { const tok = await tokenOf(); if (tok && await setGrant(tok, m, false).catch(() => false)) { delete G[m]; draw(); } }; c.append(t, x); given.append(c); }); }
    const allNote = el("p", "note", pick("The list shows accounts from the moment they open the new version. To see every account that ever signed up: console.firebase.google.com → math-snap → Authentication → Users. You can give Pro to any of them with the box above.",
      "ברשימה מופיעים חשבונות מהרגע שהם פותחים את הגרסה החדשה. כדי לראות את כל החשבונות שאי פעם נרשמו: console.firebase.google.com ← math-snap ← Authentication ← Users. לכל אחד מהם אפשר לתת Pro בתיבה למעלה."));
    box.append(top, give, gmsg, given, q, list, allNote, el("p", "note", pick("Pro you give turns on in their app within a few minutes, without updating the app. Passwords are never stored or shown.", "Pro שנותנים נדלק אצלם תוך כמה דקות, בלי לעדכן את האפליקציה. סיסמאות אף פעם לא נשמרות ולא מוצגות.")));
    let rows = [], G = {}, timer = null;
    function draw(){
      drawGiven(); const k = q.value.trim().toLowerCase(); list.innerHTML = "";
      const shown = rows.filter(r => !k || r.email.toLowerCase().includes(k) || r.name.toLowerCase().includes(k));
      shown.slice(0, 300).forEach(r => {
        const row = el("div", "acc");
        const who = el("div", "who"); const em = el("b", null, r.email || pick("(no email)", "(בלי מייל)")); em.dir = "ltr"; who.append(em);
        who.append(el("span", null, [r.name, pick("made ", "נפתח ") + when(r.created), pick("seen ", "נראה ") + when(r.seen), r.platform].filter(Boolean).join(" · ")));
        const sw = el("label", "switch"); const inp = document.createElement("input"); inp.type = "checkbox"; inp.checked = !!G[r.email.toLowerCase()]; inp.disabled = !r.email; inp.setAttribute("aria-label", "Pro " + r.email);
        inp.onchange = async () => { inp.disabled = true; const tok = await tokenOf(); const ok = tok && await setGrant(tok, r.email, inp.checked).catch(() => false); if (ok) { G[r.email.toLowerCase()] = inp.checked; drawGiven(); } else inp.checked = !inp.checked; inp.disabled = false; };
        sw.append(inp, el("span", "track"));
        const pro = el("div", "pro"); pro.append(el("small", null, "Pro"), sw);
        row.append(who, pro); list.append(row);
      });
      if (!shown.length) list.append(el("p", "note", rows.length ? pick("No match.", "אין תוצאות.") : pick("No accounts yet.", "עוד אין חשבונות.")));
    }
    q.oninput = draw;
    async function load(){
      if (!box.isConnected && timer) { clearInterval(timer); timer = null; return; }
      const tok = await tokenOf(); if (!tok) return;
      try { G = await grants(tok); } catch (e) {}
      try { rows = await members(tok); live.textContent = pick("updated ", "עודכן ") + new Date().toLocaleTimeString(lang === "he" ? "he-IL" : "en-GB", { hour: "2-digit", minute: "2-digit" }); draw(); }
      catch (e) { list.innerHTML = ""; list.append(el("p", "note", e.status === "PERMISSION_DENIED" ? pick("Add the rules block above first.", "קודם מוסיפים את בלוק החוקים.") : pick("Couldn't load the accounts", "לא הצלחתי לטעון את החשבונות") + " (" + (e.status || e.message) + ")")); drawGiven(); }
    }
    load(); timer = setInterval(load, 30000);   // stays up to date while it's open
    return box;
  }
  window.OwnerStats = { card, RULES };
})();
