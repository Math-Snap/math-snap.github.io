/* Math Snap web bridge.
   The Android app gives the page a native `Android` object (camera, text scanner, account).
   In a browser (iPhone, computer) this file provides the same object with web tools:
   - photos: the phone's own camera / photo picker
   - text scanner: Tesseract.js (downloaded once, then cached for offline use)
   - account: Firebase in the browser, with an offline cache of saved problems */
(function () {
  "use strict";
  if (window.Android) return; // inside the Android app: the native bridge is already here

  const call = (name, ...args) => { try { typeof window[name] === "function" && window[name](...args); } catch (e) { console.error(e); } };
  const loadScript = src => new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Error("load " + src)); document.head.appendChild(s);
  });
  const B = { isWeb: true, noWifiSetting: true };
  // the Windows app (Electron) adds window.MathSnapDesktop: files, printing to PDF, opening links
  const D = window.MathSnapDesktop || null;
  if (D) {
    B.isDesktop = true;
    if (D.checkUpdates && !D.store) B.checkUpdates = () => D.checkUpdates();
    if (D.onUpdate) D.onUpdate(s => call("onUpdateStatus", s));
  }

  // ---------------- photos + text scanner ----------------
  function pickImage(useCamera) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*";
    if (useCamera) inp.setAttribute("capture", "environment");
    inp.style.display = "none";
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (f) scan(f); else call("onPhotoCancelled");
    };
    document.body.appendChild(inp);
    inp.click();
  }
  // the photo itself, to crop and clean in the page before it's read
  function pickRaw(useCamera) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*";
    if (useCamera) inp.setAttribute("capture", "environment");
    inp.style.display = "none";
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (f) call("onPhotoImage", f); else call("onPhotoCancelled");
    };
    document.body.appendChild(inp);
    inp.click();
  }
  B.takePhotoRaw = () => pickRaw(!D);
  B.pickPhotoRaw = () => pickRaw(false);
  B.takePhoto = () => pickImage(!D);
  B.pickPhoto = () => pickImage(false);

  async function shrink(file, max) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return c;
    } catch (e) { return file; }
  }

  B.appVersion = "__APPVER__";
  B.appPlatform = D ? "windows" : (/iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "web");
  let worker = null, hebWorker = null;
  async function scan(file) {
    call("onPhotoStart");
    try {
      // the Windows app carries the text scanner with it, so it works without internet
      const local = D ? (p => new URL(p, location.href).href) : null;
      if (!window.Tesseract) await loadScript(local ? local("ocr/tesseract.min.js") : "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js");
      if (!worker) {
        worker = await Tesseract.createWorker("eng", 1, local ? { workerPath: local("ocr/worker.min.js"), corePath: local("ocr/core"), langPath: local("ocr/lang"), workerBlobURL: false } : {});
        await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1", tessedit_char_whitelist: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+-=*/:().,%<>|^°√π²³×÷−∢∥ " });
      }
      const img = await shrink(file, 1800);
      const { data } = await worker.recognize(img);
      const items = [];
      (data.lines || []).forEach((line, li) => (line.words || []).forEach(w => items.push({
        t: w.text, x: (w.bbox.x0 + w.bbox.x1) / 2, y: (w.bbox.y0 + w.bbox.y1) / 2, h: w.bbox.y1 - w.bbox.y0, w: w.bbox.x1 - w.bbox.x0,
        line: String(line.text || "").trim(), id: "0." + li,
      })));
      // Hebrew words (a second reader, with Hebrew): the page puts them in place between the math
      try {
        if (!hebWorker) hebWorker = await Tesseract.createWorker("heb", 1, local ? { workerPath: local("ocr/worker.min.js"), corePath: local("ocr/core"), langPath: local("ocr/lang"), workerBlobURL: false } : {});
        const hd = (await hebWorker.recognize(img)).data;
        (hd.words || []).forEach(w => { if (/[\u05D0-\u05EA]/.test(w.text) && w.confidence >= 5) items.push({
          t: w.text, x: (w.bbox.x0 + w.bbox.x1) / 2, y: (w.bbox.y0 + w.bbox.y1) / 2, h: w.bbox.y1 - w.bbox.y0, w: w.bbox.x1 - w.bbox.x0, he: true, c: w.confidence }); });
      } catch (e) { console.warn("hebrew", e); }
      call("onOcr", data.text || "", items);
    } catch (e) {
      console.error(e);
      call("onOcrError", navigator.onLine ? "read" : "offline");
    }
  }

  // look: the browser's top bar follows the theme chosen in the app
  B.setBars = (bg) => {
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    m.content = bg;
  };

  // ---------------- account (only when the Firebase web settings are filled in) ----------------
  const cfg = window.MATHSNAP_FIREBASE;
  if (cfg && cfg.apiKey) {
    const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
    let auth = null, db = null, user = null, unsub = null, oldAuth = null, oldDb = null, oldUser = null;
    const oldLeft = () => oldUser && !localStorage.getItem("moved_" + oldUser.uid) ? oldUser : null;
    // moving to the new project: saved problems come along, once
    async function moveOld(){
      const ou = oldLeft(); if (!ou || !user || !oldDb) return;
      const src = oldDb.collection("users").doc(ou.uid).collection("problems"), found = {};
      try { (await src.get({ source: "cache" })).docs.forEach(d => { found[d.id] = d.data(); }); } catch (e) {}
      try { (await src.get({ source: "server" })).docs.forEach(d => { found[d.id] = d.data(); }); } catch (e) {}
      const ids = Object.keys(found), dest = db.collection("users").doc(user.uid).collection("problems");
      for (let i = 0; i < ids.length; i += 400) { const b = db.batch(); ids.slice(i, i + 400).forEach(id => b.set(dest.doc(id), found[id], { merge: true })); b.commit().catch(() => {}); }
      try { localStorage.setItem("moved_" + ou.uid, "1"); } catch (e) {}
      if (ids.length) call("onMoved", ids.length);
    }
    const boot = (async () => {
      await loadScript(FB + "firebase-app-compat.js");
      await loadScript(FB + "firebase-auth-compat.js");
      await loadScript(FB + "firebase-firestore-compat.js");
      // the old project stays the default app: that's where the browser keeps the old sign-in and saved problems
      const { legacy, ...mainCfg } = cfg;
      if (legacy) { try { firebase.initializeApp(legacy); oldAuth = firebase.auth(); oldDb = firebase.firestore(); try { await oldDb.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
        await new Promise(r => { const off = oldAuth.onAuthStateChanged(u => { oldUser = u; off(); r(); }); setTimeout(r, 4000); }); } catch (e) { oldAuth = null; } }
      const app = firebase.initializeApp(mainCfg, "main");
      auth = app.auth(); db = app.firestore();
      try { await db.enablePersistence({ synchronizeTabs: true }); } catch (e) { /* private mode etc. */ }
      auth.onAuthStateChanged(u => { user = u; pushAuth(); if (u) { listen(); B.checkCode(); countMember(u); moveOld(); } else { stop(); call("onCodePro", false); } });
      try { await auth.getRedirectResult(); } catch (e) { fail(e); }
    })().catch(e => { console.error(e); });

    const state = () => user
      ? { signedIn: true, uid: user.uid, email: user.email || "", name: user.displayName || "", provider: (user.providerData[0] || {}).providerId || "password", verified: !!user.emailVerified, oldEmail: (oldLeft() || {}).email || "" }
      : { signedIn: false, oldEmail: (oldLeft() || {}).email || "" };
    const pushAuth = () => call("onAuth", state());
    B.idToken = () => { boot.then(() => user ? user.getIdToken(false) : "").then(t => call("onIdToken", t || ""), () => call("onIdToken", "")); };
    const CODES = {
      "auth/invalid-email": "bad_email", "auth/wrong-password": "bad_password", "auth/invalid-credential": "bad_password",
      "auth/invalid-login-credentials": "bad_password", "auth/user-not-found": "no_user", "auth/email-already-in-use": "email_in_use",
      "auth/weak-password": "weak_password", "auth/network-request-failed": "network",
    };
    function fail(e) {
      const code = e && e.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || code === "auth/user-cancelled") return call("onAuthInfo", "cancelled");
      if (code && code.startsWith("auth/popup") ) return call("onAuthError", "google", e.message || "");
      call("onAuthError", CODES[code] || "other", (e && e.message) || "");
    }

    // the account list for the owner: email, name, the day it was made, last seen (never the password)
    function countMember(u){
      try {
        const today = new Date().toISOString().slice(0, 10), key = "memberDay_" + u.uid; if (localStorage.getItem(key) === today) return;
        const made = u.metadata && u.metadata.creationTime ? new Date(u.metadata.creationTime) : new Date();
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        db.collection("members").doc(u.uid).set({ created: firebase.firestore.Timestamp.fromDate(made), platform: D ? "windows" : ios ? "ios" : "web",
          at: firebase.firestore.FieldValue.serverTimestamp(), email: u.email || "", name: String(u.displayName || "").slice(0, 80) })
          .then(() => { try { localStorage.setItem(key, today); } catch (e) {} }, () => {});
      } catch (e) {}
    }
    B.sendVerify = () => boot.then(() => user && user.sendEmailVerification()).then(() => call("onVerifyInfo", "sent"), () => call("onVerifyInfo", "wait"));
    B.reloadUser = () => boot.then(async () => { if (!user) return; await user.reload(); user = auth.currentUser; if (user.emailVerified) await user.getIdToken(true); pushAuth(); if (!user.emailVerified) call("onVerifyInfo", "notyet"); });
    B.authState = () => JSON.stringify(state());
    // Pro codes: each code works once, for one account (see the Firestore rules for proCodes)
    const denied = e => e && e.code === "permission-denied";
    B.redeemCode = hash => boot.then(async () => {
      if (!user) return call("onCodeResult", "signin");
      if (!/^[0-9a-f]{32}$/.test(hash)) return call("onCodeResult", "invalid");
      const ref = db.collection("proCodes").doc(hash);
      let d; try { d = await ref.get({ source: "server" }); } catch (e) { return call("onCodeResult", denied(e) ? "used" : "offline"); }
      if (d.exists) return call("onCodeResult", d.data().uid === user.uid ? "ok" : "used");
      try { await ref.set({ uid: user.uid, at: firebase.firestore.FieldValue.serverTimestamp() }); call("onCodeResult", "ok"); }
      catch (e) { call("onCodeResult", denied(e) ? "invalid" : "offline"); }
    });
    B.checkCode = () => boot.then(async () => {
      if (!user) return call("onCodePro", false);
      try { const q = await db.collection("proCodes").where("uid", "==", user.uid).limit(1).get(); call("onCodePro", !q.empty); } catch (e) {}
    });
    B.ready = () => { boot.then(() => { pushAuth(); if (user) listen(); call("onSync", { paused: false }); }); };
    B.signInEmail = (email, pass) => boot.then(() => auth.signInWithEmailAndPassword(String(email).trim(), pass)).catch(fail);
    B.signUpEmail = (email, pass, name) => boot.then(async () => {
      const cred = await auth.createUserWithEmailAndPassword(String(email).trim(), pass);
      try { await cred.user.sendEmailVerification(); } catch (e) {}
      if (name && String(name).trim()) { await cred.user.updateProfile({ displayName: String(name).trim() }); pushAuth(); }
    }).catch(fail);
    B.resetPassword = email => boot.then(() => auth.sendPasswordResetEmail(String(email).trim())).then(() => call("onAuthInfo", "reset_sent")).catch(fail);
    // Windows: Google doesn't allow signing in inside an app window, so it happens in the normal browser
    // (on math-snap.github.io), which hands the sign-in back to the app through the app's own local address.
    let gState = "";
    if (D && D.onGoogleToken) D.onGoogleToken(async ({ state, idToken }) => {
      if (!gState || state !== gState || !idToken) return; gState = "";
      try { await boot; await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken)); } catch (e) { fail(e); }
    });
    B.signInGoogle = () => boot.then(() => {
      if (D) {
        gState = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
        D.openExternal("https://math-snap.github.io/google-signin.html?port=" + encodeURIComponent(location.port) + "&state=" + gState + "&lang=" + (window.lang || "he"));
        return call("onAuthInfo", "google_browser");
      }
      const p = new firebase.auth.GoogleAuthProvider();
      const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
      return standalone ? auth.signInWithRedirect(p) : auth.signInWithPopup(p);
    }).catch(fail);
    B.signOut = () => boot.then(() => { stop(); return auth.signOut(); });
    B.deleteAccount = () => boot.then(async () => {
      const me = auth.currentUser; if (!me) return;
      stop();
      try {
        const c = db.collection("users").doc(me.uid).collection("problems"), snap = await c.get(), batch = db.batch();
        snap.docs.forEach(d => batch.delete(d.ref)); batch.delete(db.collection("users").doc(me.uid));
        await batch.commit();
      } catch (e) { console.error(e); }
      try { await me.delete(); call("onAuthInfo", "deleted"); }
      catch (e) { if (e && e.code === "auth/requires-recent-login") { await auth.signOut(); call("onAuthError", "relogin", ""); } else fail(e); }
    });

    const col = () => user && db ? db.collection("users").doc(user.uid).collection("problems") : null;
    B.saveProblem = json => {
      const c = col(); if (!c) return "";
      const o = JSON.parse(json), ref = c.doc();
      ref.set({
        kind: String(o.kind || "solve").slice(0, 10), input: String(o.input || "").slice(0, 2000), answer: String(o.answer || "").slice(0, 1000),
        tool: String(o.tool || "").slice(0, 40), vals: String(o.vals || "").slice(0, 500), fav: !!o.fav, note: String(o.note || "").slice(0, 2000),
        created: Date.now(),
      }).catch(e => console.error(e));
      return ref.id;
    };
    B.updateProblem = (id, json) => {
      const c = col(); if (!c) return;
      const o = JSON.parse(json), data = {};
      if ("fav" in o) data.fav = !!o.fav;
      if ("note" in o) data.note = String(o.note).slice(0, 2000);
      if (Object.keys(data).length) c.doc(id).update(data).catch(e => console.error(e));
    };
    B.deleteProblem = id => { const c = col(); if (c) c.doc(id).delete().catch(e => console.error(e)); };
    B.wifiOnly = () => false;
    B.setWifiOnly = () => {};

    function listen() {
      stop(false);
      const c = col(); if (!c) return;
      unsub = c.orderBy("created", "desc").limit(300).onSnapshot({ includeMetadataChanges: true }, snap => {
        let pending = 0;
        const list = snap.docs.map(d => {
          const x = d.data(), p = d.metadata.hasPendingWrites; if (p) pending++;
          return { id: d.id, kind: x.kind || "solve", input: x.input || "", answer: x.answer || "", tool: x.tool || "", vals: x.vals || "",
                   fav: !!x.fav, note: x.note || "", created: x.created || 0, pending: p };
        });
        call("onHistory", list);
        call("onSync", { pending, offline: snap.metadata.fromCache, paused: false });
      }, e => console.error(e));
    }
    function stop(clear) {
      if (unsub) { unsub(); unsub = null; }
      if (clear !== false) call("onHistory", []);
    }
  }

  // Pro outside the Google Play app comes from a Pro key (entered in the app); there is no store to open here
  B.proState = () => JSON.stringify({ pro: false, price: "", play: false, ready: false, web: true });
  B.buyPro = () => {};
  B.openStore = () => {};
  B.managePro = () => {};
  B.openUrl = url => { if (/^https:\/\//.test(url)) try { D ? D.openExternal(url) : window.open(url, "_blank", "noopener"); } catch (e) {} };
  B.printPage = title => { try { D ? D.savePdf(title || "Math Snap") : window.print(); } catch (e) {} };
  // Pro keys (Lemon Squeezy license service). The Windows app calls it from Windows itself.
  B.license = (action, params) => {
    if (!/^(activate|validate|deactivate)$/.test(action)) return Promise.resolve({ error: "bad" });
    if (D && D.license) return D.license(action, params).catch(() => ({ error: "offline" }));
    const body = new URLSearchParams(); Object.entries(params || {}).forEach(([k, v]) => { if (v !== "" && v != null) body.append(k, v); });
    return fetch("https://api.lemonsqueezy.com/v1/licenses/" + action, { method: "POST", headers: { Accept: "application/json" }, body })
      .then(r => r.json()).catch(() => ({ error: "offline" }));
  };
  // a picture pasted or dropped onto the page
  B.scanImage = file => scan(file);
  window.Android = B;

  // counting phones: one anonymous ID per installed copy, sent at most once a day (no personal details)
  try {
    const installed = !!D || navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    const day = new Date().toISOString().slice(0, 10);
    if (installed && navigator.onLine && localStorage.getItem("pingDay") !== day) {
      let id = localStorage.getItem("installId");
      if (!id) { id = "w" + (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, "").slice(0, 32); localStorage.setItem("installId", id); }
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const base = "projects/math-snap-49bf0/databases/(default)/documents";
      const tr = [{ fieldPath: "last", setToServerValue: "REQUEST_TIME" }, { fieldPath: "opens", increment: { integerValue: "1" } }];
      if (!localStorage.getItem("installSent")) tr.push({ fieldPath: "first", setToServerValue: "REQUEST_TIME" });
      fetch("https://firestore.googleapis.com/v1/" + base + ":commit", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ writes: [{ update: { name: base + "/installs/" + id, fields: { platform: { stringValue: D ? "windows" : ios ? "ios" : "web" }, version: { stringValue: "__APPVER__" } } },
          updateMask: { fieldPaths: ["platform", "version"] }, updateTransforms: tr }] }) })
        .then(r => { if (r.ok) { localStorage.setItem("pingDay", day); localStorage.setItem("installSent", "1"); } }).catch(() => {});
    }
  } catch (e) { /* counting must never get in the way */ }
})();
