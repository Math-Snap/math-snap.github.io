package com.mathsnap

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import androidx.appcompat.app.AppCompatActivity
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseNetworkException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException
import com.google.firebase.auth.FirebaseAuthInvalidUserException
import com.google.firebase.auth.FirebaseAuthRecentLoginRequiredException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import com.google.firebase.auth.FirebaseAuthWeakPasswordException
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.UserProfileChangeRequest
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.Query
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/**
 * Accounts and saved problems.
 *
 * Data use is kept small on purpose:
 *  - Solving never touches the internet.
 *  - Only short text is saved (the problem, the answer, a star, a note). Never photos.
 *  - Firestore keeps everything in a local cache and sends changes in the background,
 *    grouped together. Offline changes wait and go out later.
 *  - "Wi-Fi only" turns the network off for syncing whenever the phone is on mobile data.
 */
class Account(private val activity: AppCompatActivity, private val js: (String) -> Unit) {
    companion object {
        const val GOOGLE_CLIENT = "852289270633-6g5o34au64bqqr7kv2b3m190tdv0ijsr.apps.googleusercontent.com"
    }


    private val auth = FirebaseAuth.getInstance(Firebases.main(activity))
    private val db = FirebaseFirestore.getInstance(Firebases.main(activity))
    // the old project: only to bring saved problems over to the new one
    private val oldAuth = FirebaseAuth.getInstance(Firebases.legacy(activity))
    private val oldDb = FirebaseFirestore.getInstance(Firebases.legacy(activity))
    private val prefs = activity.getSharedPreferences("mathsnap", Context.MODE_PRIVATE)
    private var history: ListenerRegistration? = null
    private var unmetered = true
    private var networkOn = true

    fun start() {
        auth.addAuthStateListener {
            pushAuth()
            if (it.currentUser != null) { listenHistory(); checkCode(); countMember(); moveOld() } else { stopHistory(); js("window.onCodePro && onCodePro(false)") }
        }
        watchNetwork()
        countPhone()
    }

    // ---------- counting phones: one anonymous ID per phone, sent at most once a day ----------
    // The ID is a scrambled code made on the phone. No name, email or anything personal is sent.
    private fun countPhone() {
        try {
            val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
            if (prefs.getString("pingDay", "") == today) return
            val raw = android.provider.Settings.Secure.getString(activity.contentResolver, android.provider.Settings.Secure.ANDROID_ID)
                ?: prefs.getString("installId", null)
                ?: java.util.UUID.randomUUID().toString().also { prefs.edit().putString("installId", it).apply() }
            val id = "a" + java.security.MessageDigest.getInstance("SHA-256").digest(("mathsnap:" + raw).toByteArray())
                .joinToString("") { "%02x".format(it) }.take(32)
            @Suppress("DEPRECATION")
            val version = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: ""
            val data = hashMapOf<String, Any>("platform" to "android", "version" to version,
                "last" to FieldValue.serverTimestamp(), "opens" to FieldValue.increment(1))
            if (!prefs.getBoolean("installSent", false)) data["first"] = FieldValue.serverTimestamp()
            db.collection("installs").document(id).set(data, SetOptions.merge())
                .addOnSuccessListener { prefs.edit().putString("pingDay", today).putBoolean("installSent", true).apply() }
        } catch (e: Exception) { /* counting must never get in the way */ }
    }

    // ---------- the account list for the owner: email, name, the day it was made, last seen (never the password) ----------
    private fun countMember() {
        try {
            val u = auth.currentUser ?: return
            // once a day: so the owner's list shows when each account was last seen
            val today = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
            val key = "memberDay_" + u.uid
            if (prefs.getString(key, "") == today) return
            val made = u.metadata?.creationTimestamp ?: System.currentTimeMillis()
            val data = hashMapOf<String, Any>("created" to com.google.firebase.Timestamp(java.util.Date(made)),
                "platform" to "android", "at" to FieldValue.serverTimestamp(),
                "email" to (u.email ?: ""), "name" to (u.displayName ?: "").take(80))
            db.collection("members").document(u.uid).set(data)
                .addOnSuccessListener { prefs.edit().putString(key, today).apply() }
        } catch (e: Exception) { /* counting must never get in the way */ }
    }

    // ---------- moving to the new project: saved problems come along, once ----------
    private fun oldUser() = try { oldAuth.currentUser?.takeIf { !prefs.getBoolean("moved_" + it.uid, false) } } catch (e: Exception) { null }

    private fun moveOld() {
        val ou = oldUser() ?: return
        val dest = col() ?: return
        val src = oldDb.collection("users").document(ou.uid).collection("problems")
        val found = LinkedHashMap<String, Map<String, Any>>()
        fun write() {
            if (found.isEmpty()) { prefs.edit().putBoolean("moved_" + ou.uid, true).apply(); return }
            val batches = found.entries.chunked(400)
            for (part in batches) {
                val b = db.batch()
                for ((id, data) in part) b.set(dest.document(id), data, com.google.firebase.firestore.SetOptions.merge())
                b.commit()   // offline it waits and goes out later, like any save
            }
            prefs.edit().putBoolean("moved_" + ou.uid, true).apply()
            js("window.onMoved && onMoved(" + found.size + ")")
        }
        // what the phone already has (also problems that never reached the old server), then the old server if it answers
        src.get(com.google.firebase.firestore.Source.CACHE)
            .addOnCompleteListener { c ->
                if (c.isSuccessful) c.result?.documents?.forEach { d -> d.data?.let { found[d.id] = it } }
                src.get(com.google.firebase.firestore.Source.SERVER)
                    .addOnSuccessListener { q -> q.documents.forEach { d -> d.data?.let { found[d.id] = it } }; write() }
                    .addOnFailureListener { write() }
            }
    }

    /** The page finished loading: send it the current account, history and sync state. */
    fun ready() {
        pushAuth()
        if (auth.currentUser != null) listenHistory()
        pushSync(-1, null)
    }

    // ---------- sign in ----------

    // a short-lived sign-in token, so the smart-reading server knows the request comes from a real account
    fun idToken() {
        val u = auth.currentUser ?: return js("onIdToken('')")
        u.getIdToken(false)
            .addOnSuccessListener { r -> js("onIdToken(" + JSONObject.quote(r.token ?: "") + ")") }
            .addOnFailureListener { js("onIdToken('')") }
    }

    // "this was wrong": the exercise's text and the app's answer (never a photo or a name), only when the user sends it
    fun report(json: String) {
        try {
            val o = JSONObject(json)
            @Suppress("DEPRECATION")
            val version = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: ""
            val data = hashMapOf<String, Any>(
                "problem" to o.optString("problem").take(2000), "answer" to o.optString("answer").take(2000),
                "note" to o.optString("note").take(500), "tab" to o.optString("tab").take(12),
                "platform" to "android", "version" to version.take(20), "lang" to o.optString("lang").take(4),
                "at" to FieldValue.serverTimestamp())
            db.collection("reports").add(data)
                .addOnSuccessListener { js("window.onReportSent && onReportSent(true)") }
                .addOnFailureListener { js("window.onReportSent && onReportSent(false)") }
        } catch (e: Exception) { js("window.onReportSent && onReportSent(false)") }
    }

    fun state(): String {
        val u = auth.currentUser ?: return JSONObject().put("signedIn", false)
            .put("oldEmail", oldUser()?.email ?: "").toString()
        return JSONObject()
            .put("signedIn", true)
            .put("uid", u.uid)
            .put("email", u.email ?: "")
            .put("name", u.displayName ?: "")
            .put("provider", u.providerData.map { it.providerId }.firstOrNull { it != "firebase" } ?: "password")
            .put("verified", u.isEmailVerified)
            .put("oldEmail", oldUser()?.email ?: "")
            .toString()
    }

    // ---------- Pro codes: each code works once, for one account ----------
    // proCodes/{hash} = { uid, at }. The Firestore rules only let an account create a code's document if the
    // hash is on the list and nobody has it yet, and never change or delete it, so a code can't be used twice.
    fun redeemCode(hash: String) {
        val u = auth.currentUser ?: return js("onCodeResult('signin')")
        if (!Regex("^[0-9a-f]{32}$").matches(hash)) return js("onCodeResult('invalid')")
        val ref = db.collection("proCodes").document(hash)
        ref.get(com.google.firebase.firestore.Source.SERVER)
            .addOnSuccessListener { d ->
                if (d.exists()) { js(if (d.getString("uid") == u.uid) "onCodeResult('ok')" else "onCodeResult('used')"); return@addOnSuccessListener }
                ref.set(mapOf("uid" to u.uid, "at" to FieldValue.serverTimestamp()))
                    .addOnSuccessListener { js("onCodeResult('ok')") }
                    .addOnFailureListener { e -> js("onCodeResult('" + (if (denied(e)) "invalid" else "offline") + "')") }
            }
            .addOnFailureListener { e -> js("onCodeResult('" + (if (denied(e)) "used" else "offline") + "')") }
    }

    fun checkCode() {
        val u = auth.currentUser ?: return js("window.onCodePro && onCodePro(false)")
        db.collection("proCodes").whereEqualTo("uid", u.uid).limit(1).get()
            .addOnSuccessListener { q -> js("window.onCodePro && onCodePro(" + (!q.isEmpty) + ")") }
    }

    private fun denied(e: Exception) =
        e is com.google.firebase.firestore.FirebaseFirestoreException && e.code == com.google.firebase.firestore.FirebaseFirestoreException.Code.PERMISSION_DENIED

    private fun pushAuth() = js("window.onAuth && onAuth(" + state() + ")")

    private fun fail(e: Exception?) {
        val code = when (e) {
            is FirebaseAuthWeakPasswordException -> "weak_password"
            is FirebaseAuthUserCollisionException -> "email_in_use"
            is FirebaseAuthInvalidUserException -> "no_user"
            is FirebaseAuthInvalidCredentialsException -> if (e.errorCode == "ERROR_INVALID_EMAIL") "bad_email" else "bad_password"
            is FirebaseNetworkException -> "network"
            else -> "other"
        }
        js("window.onAuthError && onAuthError(" + JSONObject.quote(code) + "," + JSONObject.quote(e?.message ?: "") + ")")
    }

    // ---------- confirming the email: the account works only after the link in the email is opened ----------
    fun sendVerify() {
        val u = auth.currentUser ?: return
        u.sendEmailVerification()
            .addOnSuccessListener { js("window.onVerifyInfo && onVerifyInfo('sent')") }
            .addOnFailureListener { js("window.onVerifyInfo && onVerifyInfo('wait')") }
    }

    fun reloadUser() {
        val u = auth.currentUser ?: return
        u.reload().addOnCompleteListener {
            val v = auth.currentUser?.isEmailVerified == true
            if (v) { auth.currentUser?.getIdToken(true) }
            pushAuth()
            if (!v) js("window.onVerifyInfo && onVerifyInfo('notyet')")
        }
    }

    fun signInEmail(email: String, password: String) {
        auth.signInWithEmailAndPassword(email.trim(), password)
            .addOnFailureListener { fail(it) }
    }

    fun signUpEmail(email: String, password: String, name: String) {
        auth.createUserWithEmailAndPassword(email.trim(), password)
            .addOnSuccessListener { res ->
                res.user?.sendEmailVerification()
                if (name.isNotBlank()) {
                    res.user?.updateProfile(UserProfileChangeRequest.Builder().setDisplayName(name.trim()).build())
                        ?.addOnCompleteListener { pushAuth() }
                }
            }
            .addOnFailureListener { fail(it) }
    }

    fun resetPassword(email: String) {
        auth.sendPasswordResetEmail(email.trim())
            .addOnSuccessListener { js("window.onAuthInfo && onAuthInfo('reset_sent')") }
            .addOnFailureListener { fail(it) }
    }

    fun signInGoogle() {
        // The app's signature is already tied to the OLD project's Google sign-in (Google allows it in one project only),
        // so the app asks Google for a sign-in for the old project's web client, and the new project accepts it:
        // Firebase → Authentication → Google → "Safelist client IDs from external projects" has this ID.
        val option = GetSignInWithGoogleOption.Builder(GOOGLE_CLIENT).build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        activity.lifecycleScope.launch {
            try {
                val result = CredentialManager.create(activity).getCredential(activity, request)
                val cred = result.credential
                if (cred is CustomCredential && cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                    val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                    auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null))
                        .addOnFailureListener { fail(it) }
                } else fail(null)
            } catch (e: GetCredentialCancellationException) {
                js("window.onAuthInfo && onAuthInfo('cancelled')")
            } catch (e: GetCredentialException) {
                js("window.onAuthError && onAuthError('google'," + JSONObject.quote(e.message ?: "") + ")")
            } catch (e: Exception) {
                fail(e)
            }
        }
    }

    fun signOut() {
        stopHistory()
        auth.signOut()
        activity.lifecycleScope.launch {
            try { CredentialManager.create(activity).clearCredentialState(androidx.credentials.ClearCredentialStateRequest()) } catch (_: Exception) {}
        }
    }

    /** Deletes the account for good: all saved problems first, then the sign-in itself. */
    fun deleteAccount() {
        val u = auth.currentUser ?: return
        val c = col() ?: return
        stopHistory()
        c.get().addOnCompleteListener { t ->
            val batch = db.batch()
            t.result?.documents?.forEach { batch.delete(it.reference) }
            batch.delete(db.collection("users").document(u.uid))
            batch.commit().addOnCompleteListener {
                u.delete()
                    .addOnSuccessListener {
                        activity.lifecycleScope.launch {
                            try { CredentialManager.create(activity).clearCredentialState(androidx.credentials.ClearCredentialStateRequest()) } catch (_: Exception) {}
                        }
                        js("window.onAuthInfo && onAuthInfo('deleted')")
                    }
                    .addOnFailureListener { e ->
                        if (e is FirebaseAuthRecentLoginRequiredException) {
                            auth.signOut()
                            js("window.onAuthError && onAuthError('relogin','')")
                        } else { listenHistory(); fail(e) }
                    }
            }
        }
    }

    // ---------- saved problems ----------

    private fun col() = auth.currentUser?.let { db.collection("users").document(it.uid).collection("problems") }

    /** Saves one problem. Returns its id right away; the upload happens later in the background. */
    fun save(json: String): String {
        val c = col() ?: return ""
        val o = JSONObject(json)
        val ref = c.document()
        val data = hashMapOf<String, Any>(
            "kind" to o.optString("kind", "solve").take(10),
            "input" to o.optString("input").take(2000),
            "answer" to o.optString("answer").take(1000),
            "tool" to o.optString("tool").take(40),
            "vals" to o.optString("vals").take(500),
            "fav" to o.optBoolean("fav", false),
            "note" to o.optString("note").take(2000),
            "created" to System.currentTimeMillis(),
        )
        ref.set(data)
        return ref.id
    }

    fun update(id: String, json: String) {
        val c = col() ?: return
        val o = JSONObject(json)
        val data = hashMapOf<String, Any>()
        if (o.has("fav")) data["fav"] = o.getBoolean("fav")
        if (o.has("note")) data["note"] = o.getString("note").take(2000)
        if (data.isNotEmpty()) c.document(id).update(data)
    }

    fun delete(id: String) { col()?.document(id)?.delete() }

    private fun listenHistory() {
        stopHistory()
        val c = col() ?: return
        history = c.orderBy("created", Query.Direction.DESCENDING).limit(300)
            .addSnapshotListener(MetadataChanges.INCLUDE) { snap, err ->
                if (err != null || snap == null) return@addSnapshotListener
                val arr = JSONArray()
                var pending = 0
                for (d in snap.documents) {
                    val p = d.metadata.hasPendingWrites()
                    if (p) pending++
                    arr.put(JSONObject()
                        .put("id", d.id)
                        .put("kind", d.getString("kind") ?: "solve")
                        .put("input", d.getString("input") ?: "")
                        .put("answer", d.getString("answer") ?: "")
                        .put("tool", d.getString("tool") ?: "")
                        .put("vals", d.getString("vals") ?: "")
                        .put("fav", d.getBoolean("fav") ?: false)
                        .put("note", d.getString("note") ?: "")
                        .put("created", d.getLong("created") ?: 0L)
                        .put("pending", p))
                }
                js("window.onHistory && onHistory(" + arr.toString() + ")")
                pushSync(pending, snap.metadata.isFromCache)
            }
    }

    private fun stopHistory() {
        history?.remove(); history = null
        js("window.onHistory && onHistory([])")
    }

    // ---------- saving data: Wi-Fi only ----------

    fun wifiOnly() = prefs.getBoolean("wifiOnly", false)

    fun setWifiOnly(on: Boolean) {
        prefs.edit().putBoolean("wifiOnly", on).apply()
        applyNetwork()
    }

    private fun applyNetwork() {
        val allow = !wifiOnly() || unmetered
        if (allow != networkOn) {
            networkOn = allow
            if (allow) db.enableNetwork() else db.disableNetwork()
        }
        pushSync(-1, null)
    }

    private fun pushSync(pending: Int, fromCache: Boolean?) {
        val o = JSONObject().put("paused", !networkOn).put("wifiOnly", wifiOnly())
        if (pending >= 0) o.put("pending", pending)
        if (fromCache != null) o.put("offline", fromCache)
        js("window.onSync && onSync(" + o.toString() + ")")
    }

    private fun watchNetwork() {
        val cm = activity.getSystemService(ConnectivityManager::class.java) ?: return
        cm.activeNetwork?.let { n -> cm.getNetworkCapabilities(n)?.let { unmetered = it.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) } }
        applyNetwork()
        cm.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
                unmetered = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)
                activity.runOnUiThread { applyNetwork() }
            }
        })
    }
}
