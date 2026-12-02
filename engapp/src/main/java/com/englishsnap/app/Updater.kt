package com.englishsnap.app

import android.app.Activity
import android.app.AlertDialog
import android.app.ProgressDialog
import android.content.Intent
import android.os.Build
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

/**
 * Updates for the English Snap APK from the website, like Math Snap's: each GitHub release has
 * englishsnap-version.json ({"versionCode": 1, "versionName": "1.0"}) next to EnglishSnap.apk. If it's newer,
 * the app asks, downloads it and opens Android's installer. Every build has the same signing key, so it
 * installs over the old app and keeps the saved code and progress. A copy from Google Play is updated by Play.
 */
class Updater(private val activity: Activity) {
    private val base = "https://github.com/Math-Snap/math-snap.github.io/releases/latest/download/"
    @Volatile private var busy = false
    private val he = Locale.getDefault().language.let { it == "iw" || it == "he" }
    private fun t(h: String, e: String) = if (he) h else e

    private fun info() = activity.packageManager.getPackageInfo(activity.packageName, 0)
    private fun currentCode(): Long = if (Build.VERSION.SDK_INT >= 28) info().longVersionCode else @Suppress("DEPRECATION") info().versionCode.toLong()
    fun currentName(): String = info().versionName ?: ""

    fun fromPlay(): Boolean = try {
        val who = if (Build.VERSION.SDK_INT >= 30) activity.packageManager.getInstallSourceInfo(activity.packageName).installingPackageName
                  else @Suppress("DEPRECATION") activity.packageManager.getInstallerPackageName(activity.packageName)
        who == "com.android.vending"
    } catch (e: Exception) { false }

    private fun open(url: String): HttpURLConnection {
        var u = URL(url); var hops = 0
        while (true) {   // GitHub sends release files through a redirect
            val c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = false
            c.connectTimeout = 15000; c.readTimeout = 30000
            c.setRequestProperty("User-Agent", "EnglishSnap-Android")
            val code = c.responseCode
            if (code in 300..399 && hops < 6) {
                val next = c.getHeaderField("Location") ?: throw Exception("redirect")
                c.disconnect(); u = URL(u, next); hops++
                if (u.protocol != "https") throw Exception("not https")
                continue
            }
            if (code != 200) { c.disconnect(); throw Exception("http $code") }
            return c
        }
    }

    /** quiet: checked by itself when the app opens, so it only speaks up when there's an update */
    fun check(quiet: Boolean) {
        if (busy) return
        if (fromPlay()) { if (!quiet) toast(t("האפליקציה מתעדכנת דרך Google Play.", "This app updates through Google Play.")); return }
        Thread {
            try {
                val c = open(base + "englishsnap-version.json")
                val j = JSONObject(c.inputStream.bufferedReader().readText()); c.disconnect()
                val newer = j.optLong("versionCode") > currentCode()
                activity.runOnUiThread {
                    if (newer) ask(j.optString("versionName"))
                    else if (!quiet) toast(t("יש לך את הגרסה הכי חדשה (" + currentName() + ").", "You have the newest version (" + currentName() + ")."))
                }
            } catch (e: Exception) { if (!quiet) activity.runOnUiThread { toast(t("לא הצלחתי לבדוק עדכונים. בדקו את האינטרנט.", "Couldn't check for updates. Check the internet.")) } }
        }.start()
    }

    private fun ask(version: String) {
        if (activity.isFinishing) return
        AlertDialog.Builder(activity)
            .setTitle(t("גרסה חדשה של English Snap", "A new version of English Snap"))
            .setMessage(t("גרסה $version מוכנה. לעדכן עכשיו? הקוד וההתקדמות שלך נשמרים.", "Version $version is ready. Update now? Your code and progress are kept."))
            .setPositiveButton(t("עדכון", "Update")) { _, _ -> install() }
            .setNegativeButton(t("אחר כך", "Later"), null)
            .show()
    }

    @Suppress("DEPRECATION")
    private fun install() {
        if (busy) return
        busy = true
        val pd = ProgressDialog(activity).apply {
            setTitle(t("מוריד את העדכון…", "Downloading the update…")); setProgressStyle(ProgressDialog.STYLE_HORIZONTAL); max = 100; setCancelable(false); show()
        }
        Thread {
            try {
                val dir = File(activity.cacheDir, "updates").apply { mkdirs() }
                val apk = File(dir, "EnglishSnap.apk"); val part = File(dir, "EnglishSnap.apk.part")
                val c = open(base + "EnglishSnap.apk")
                val total = c.contentLengthLong
                var got = 0L
                c.inputStream.use { input -> part.outputStream().use { o ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        val n = input.read(buf); if (n < 0) break
                        o.write(buf, 0, n); got += n
                        if (total > 0) { val pc = (got * 100 / total).toInt(); activity.runOnUiThread { pd.progress = pc } }
                    }
                } }
                c.disconnect()
                if (total > 0 && got != total) throw Exception("short")
                apk.delete(); part.renameTo(apk)
                activity.runOnUiThread {
                    pd.dismiss()
                    val uri = FileProvider.getUriForFile(activity, activity.packageName + ".files", apk)
                    val i = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                    try { activity.startActivity(i) } catch (e: Exception) { toast(t("לא הצלחתי לפתוח את ההתקנה.", "Couldn't open the installer.")) }
                }
            } catch (e: Exception) {
                activity.runOnUiThread { pd.dismiss(); toast(t("ההורדה לא הצליחה. נסו שוב אחר כך.", "The download failed. Try again later.")) }
            }
            busy = false
        }.start()
    }

    private fun toast(s: String) = Toast.makeText(activity, s, Toast.LENGTH_LONG).show()
}
