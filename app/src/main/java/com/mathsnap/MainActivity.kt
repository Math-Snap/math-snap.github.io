package com.mathsnap

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * Math Snap: the screen is a local web page (assets/index.html) with an offline math engine.
 * This activity adds the camera and Google's on-device text scanner (ML Kit), both offline,
 * and the optional account (sign-in, saved history, favorites) in Account.kt.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private var cameraUri: Uri? = null
    private lateinit var account: Account
    private lateinit var pro: Pro
    private lateinit var updater: Updater
    private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }

    // raw = send the photo itself to the page (to crop and clean it there) instead of reading it right away
    private var raw = false
    private val takePicture =
        registerForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
            val uri = cameraUri
            if (ok && uri != null) { if (raw) sendPhoto(uri) else readText(uri) } else js("onPhotoCancelled()")
        }

    private val pickImage =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
            if (uri != null) { if (raw) sendPhoto(uri) else readText(uri) } else js("onPhotoCancelled()")
        }

    // <input type="file"> in the page (study mode: PDFs and photos of pages)
    private var fileCallback: android.webkit.ValueCallback<Array<Uri>>? = null
    private val pickFiles =
        registerForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
            fileCallback?.onReceiveValue(uris.toTypedArray())
            fileCallback = null
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.paper))
        web.settings.javaScriptEnabled = true
        web.settings.allowFileAccess = false
        web.settings.domStorageEnabled = true
        web.settings.cacheMode = android.webkit.WebSettings.LOAD_NO_CACHE
        web.clearCache(true)
        web.addJavascriptInterface(Bridge(), "Android")
        web.webChromeClient = object : android.webkit.WebChromeClient() {
            override fun onShowFileChooser(view: WebView?, callback: android.webkit.ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                val types = params?.acceptTypes?.flatMap { it.split(",") }?.map { it.trim() }?.filter { it.isNotEmpty() }?.toTypedArray()
                return try {
                    pickFiles.launch(if (types.isNullOrEmpty()) arrayOf("*/*") else types); true
                } catch (e: Exception) { fileCallback = null; false }
            }
        }
        // Android 15+ draws apps under the status and navigation bars, so the page sits inside
        // a frame padded by the bars (and by the keyboard when it is open).
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val root = android.widget.FrameLayout(this)
        root.setBackgroundColor(getColor(R.color.paper))
        root.addView(web, android.widget.FrameLayout.LayoutParams(-1, -1))
        setContentView(root)
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }
        WindowCompat.getInsetsController(window, root).apply {
            val light = resources.getBoolean(R.bool.light_bars)
            isAppearanceLightStatusBars = light
            isAppearanceLightNavigationBars = light
        }
        // Back button: first let the page close its pop-ups, then go back, then leave.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.onBack && window.onBack()) ? 'y' : 'n'") { r ->
                    if (r != null && r.contains("y")) return@evaluateJavascript
                    if (web.canGoBack()) web.goBack() else finish()
                }
            }
        })
        cameraUri = savedInstanceState?.getString("cameraUri")?.let { Uri.parse(it) }
        account = Account(this) { code -> js(code) }
        account.start()
        pro = Pro(this) { code -> js(code) }
        updater = Updater(this, pro.fromPlay) { code -> js(code) }
        pro.start()
        web.loadUrl("file:///android_asset/index.html")
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        cameraUri?.let { outState.putString("cameraUri", it.toString()) }
    }

    inner class Bridge {
        @JavascriptInterface
        fun takePhoto() = runOnUiThread { raw = false; openCamera() }
        // the photo comes back to the page as a picture, to be cropped and cleaned before it's read
        @JavascriptInterface fun takePhotoRaw() = runOnUiThread { raw = true; openCamera() }
        @JavascriptInterface fun pickPhotoRaw() = runOnUiThread { raw = true; pickImage.launch("image/*") }

        @JavascriptInterface
        fun pickPhoto() = runOnUiThread { raw = false; pickImage.launch("image/*") }

        // ---- account ----
        @JavascriptInterface fun ready() = runOnUiThread { account.ready() }
        @JavascriptInterface fun authState(): String = account.state()
        @JavascriptInterface fun signInEmail(email: String, password: String) = runOnUiThread { account.signInEmail(email, password) }
        @JavascriptInterface fun sendVerify() = runOnUiThread { account.sendVerify() }
        @JavascriptInterface fun reloadUser() = runOnUiThread { account.reloadUser() }
        @JavascriptInterface fun signUpEmail(email: String, password: String, name: String) = runOnUiThread { account.signUpEmail(email, password, name) }
        @JavascriptInterface fun resetPassword(email: String) = runOnUiThread { account.resetPassword(email) }
        @JavascriptInterface fun signInGoogle() = runOnUiThread { account.signInGoogle() }
        @JavascriptInterface fun signOut() = runOnUiThread { account.signOut() }
        @JavascriptInterface fun deleteAccount() = runOnUiThread { account.deleteAccount() }
        @JavascriptInterface fun redeemCode(hash: String) = runOnUiThread { account.redeemCode(hash) }
        @JavascriptInterface fun checkCode() = runOnUiThread { account.checkCode() }
        @JavascriptInterface fun idToken() = runOnUiThread { account.idToken() }
        @JavascriptInterface fun report(json: String) = runOnUiThread { account.report(json) }
        @JavascriptInterface fun startAds() = runOnUiThread { ads.start() }
        @JavascriptInterface fun showAd() = runOnUiThread { ads.show() }

        // ---- Pro key (bought on the web): asks the Lemon Squeezy license service ----
        @JavascriptInterface fun licenseRequest(id: String, action: String, json: String) {
            if (action !in listOf("activate", "validate", "deactivate")) return
            Thread {
                val out = try {
                    val p = JSONObject(json)
                    val form = p.keys().asSequence().filter { p.optString(it).isNotEmpty() }
                        .joinToString("&") { java.net.URLEncoder.encode(it, "UTF-8") + "=" + java.net.URLEncoder.encode(p.optString(it), "UTF-8") }
                    val c = java.net.URL("https://api.lemonsqueezy.com/v1/licenses/$action").openConnection() as java.net.HttpURLConnection
                    c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 15000; c.readTimeout = 15000
                    c.setRequestProperty("Accept", "application/json")
                    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
                    c.outputStream.use { it.write(form.toByteArray()) }
                    val stream = if (c.responseCode < 400) c.inputStream else c.errorStream
                    stream?.bufferedReader()?.use { it.readText() } ?: "{\"error\":\"offline\"}"
                } catch (e: Exception) { "{\"error\":\"offline\"}" }
                js("window.onLicense && onLicense(" + JSONObject.quote(id) + "," + JSONObject.quote(out) + ")")
            }.start()
        }

        // ---- Pro ----
        // updates for the APK from the website (Google Play updates its own copy)
        // study mode: read the text in a picture the page already has (a data: URL)
        @JavascriptInterface fun scanData(dataUrl: String) = runOnUiThread {
            try {
                val bytes = android.util.Base64.decode(dataUrl.substringAfter(","), android.util.Base64.DEFAULT)
                val bmp = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: throw Exception("image")
                recognize(InputImage.fromBitmap(bmp, 0), bmp)
            } catch (e: Exception) { js("onOcrError('open')") }
        }
        @JavascriptInterface fun canSelfUpdate(): Boolean = updater.canUpdate()
        @JavascriptInterface fun checkUpdate(quiet: Boolean) = updater.check(quiet)
        @JavascriptInterface fun installUpdate() = updater.install()
        @JavascriptInterface fun proState(): String = pro.state()
        @JavascriptInterface fun buyPro() = runOnUiThread { pro.buy() }
        @JavascriptInterface fun managePro() = runOnUiThread { pro.manage() }
        @JavascriptInterface fun openStore() = runOnUiThread { pro.openStore() }
        @JavascriptInterface fun openUrl(url: String) = runOnUiThread { if (url.startsWith("https://")) pro.open(url) }
        /** Opens Android's print screen for the page (people pick "Save as PDF" there). */
        @JavascriptInterface fun printPage(title: String) = runOnUiThread {
            try {
                val pm = getSystemService(android.content.Context.PRINT_SERVICE) as android.print.PrintManager
                pm.print(title, web.createPrintDocumentAdapter(title), android.print.PrintAttributes.Builder().build())
            } catch (e: Exception) {}
        }
        @JavascriptInterface fun saveProblem(json: String): String = account.save(json)
        @JavascriptInterface fun updateProblem(id: String, json: String) = account.update(id, json)
        @JavascriptInterface fun deleteProblem(id: String) = account.delete(id)
        @JavascriptInterface fun wifiOnly(): Boolean = account.wifiOnly()
        @JavascriptInterface fun setWifiOnly(on: Boolean) = runOnUiThread { account.setWifiOnly(on) }

        // ---- look: the status and navigation bars follow the theme chosen in the app ----
        @JavascriptInterface fun setBars(bg: String, nav: String, lightIcons: Boolean) = runOnUiThread {
            try {
                window.statusBarColor = android.graphics.Color.parseColor(bg)
                window.navigationBarColor = android.graphics.Color.parseColor(nav)
                web.setBackgroundColor(android.graphics.Color.parseColor(bg))
                val c = androidx.core.view.WindowInsetsControllerCompat(window, window.decorView)
                c.isAppearanceLightStatusBars = lightIcons
                c.isAppearanceLightNavigationBars = lightIcons
            } catch (_: Exception) { }
        }
    }

    private fun openCamera() {
        try {
            val dir = File(cacheDir, "photos").apply { mkdirs() }
            dir.listFiles()?.forEach { it.delete() }
            val file = File(dir, "problem_${System.currentTimeMillis()}.jpg")
            val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
            cameraUri = uri
            takePicture.launch(uri)
        } catch (e: Exception) {
            js("onOcrError('camera')")
        }
    }

    // the photo, the right way up and no bigger than 2200 px, as a data: URL for the page
    private fun sendPhoto(uri: Uri) {
        js("onPhotoStart()")
        Thread {
            try {
                val bounds = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
                contentResolver.openInputStream(uri)?.use { android.graphics.BitmapFactory.decodeStream(it, null, bounds) }
                var sample = 1
                while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= 2200) sample *= 2
                val opts = android.graphics.BitmapFactory.Options().apply { inSampleSize = sample }
                var bmp = contentResolver.openInputStream(uri)?.use { android.graphics.BitmapFactory.decodeStream(it, null, opts) } ?: throw Exception("image")
                val turn = try {
                    contentResolver.openInputStream(uri)?.use {
                        when (android.media.ExifInterface(it).getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1)) {
                            android.media.ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                            android.media.ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                            android.media.ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                            else -> 0f
                        }
                    } ?: 0f
                } catch (e: Exception) { 0f }
                val k = minOf(1f, 2200f / maxOf(bmp.width, bmp.height))
                if (turn != 0f || k < 1f) {
                    val m = android.graphics.Matrix().apply { postScale(k, k); postRotate(turn) }
                    bmp = android.graphics.Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, m, true)
                }
                val out = java.io.ByteArrayOutputStream()
                bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 90, out)
                val url = "data:image/jpeg;base64," + android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP)
                js("onPhotoImage(" + JSONObject.quote(url) + ")")
            } catch (e: Exception) {
                js("onOcrError('open')")
            }
        }.start()
    }

    private fun readText(uri: Uri) {
        val image = try {
            InputImage.fromFilePath(this, uri)
        } catch (e: Exception) {
            js("onOcrError('open')")
            return
        }
        recognize(image)
    }

    // Hebrew words with their place in the photo (Tesseract, on the phone, one at a time)
    private val tessRun = java.util.concurrent.Executors.newSingleThreadExecutor()
    private var tess: com.googlecode.tesseract.android.TessBaseAPI? = null
    private fun hebrewWords(bmp: android.graphics.Bitmap): JSONArray {
        val out = JSONArray()
        try {
            val api = tess ?: run {
                val dir = java.io.File(filesDir, "tess"); val td = java.io.File(dir, "tessdata"); td.mkdirs()
                val f = java.io.File(td, "heb.traineddata")
                if (!f.exists() || f.length() < 1000L) assets.open("tessdata/heb.traineddata").use { i -> f.outputStream().use { o -> i.copyTo(o) } }
                val t = com.googlecode.tesseract.android.TessBaseAPI()
                if (!t.init(dir.absolutePath, "heb")) { t.recycle(); return out }
                tess = t; t
            }
            api.setPageSegMode(com.googlecode.tesseract.android.TessBaseAPI.PageSegMode.PSM_AUTO)
            api.setImage(bmp)
            api.getUTF8Text()
            val level = com.googlecode.tesseract.android.TessBaseAPI.PageIteratorLevel.RIL_WORD
            val heb = Regex("[\\u05D0-\\u05EA]")
            val ri = api.getResultIterator()
            if (ri != null) {
                ri.begin()
                do {
                    val t = ri.getUTF8Text(level) ?: continue
                    if (!heb.containsMatchIn(t) || ri.confidence(level) < 5f) continue
                    val r = ri.getBoundingRect(level)
                    out.put(JSONObject().put("t", t.trim()).put("x", r.exactCenterX().toDouble()).put("y", r.exactCenterY().toDouble())
                        .put("h", r.height()).put("w", r.width()).put("he", true).put("c", ri.confidence(level).toDouble()))
                } while (ri.next(level))
                ri.delete()
            }
            api.clear()
        } catch (e: Throwable) { }
        return out
    }

    private fun recognize(image: InputImage, hebrewFrom: android.graphics.Bitmap? = null) {
        js("onPhotoStart()")
        recognizer.process(image)
            .addOnSuccessListener { result ->
                // Every word with its position in the photo, so a drawing's labels can be matched to vertices
                val items = JSONArray()
                result.textBlocks.forEachIndexed { bi, block ->
                    block.lines.forEachIndexed { li, line ->
                        for (word in line.elements) {
                            val box = word.boundingBox ?: continue
                            items.put(JSONObject()
                                .put("t", word.text)
                                .put("x", box.exactCenterX().toDouble())
                                .put("y", box.exactCenterY().toDouble())
                                .put("h", box.height())
                                .put("w", box.width())
                                .put("line", line.text)
                                .put("id", "$bi.$li"))
                        }
                    }
                }
                if (hebrewFrom == null) { js("onOcr(" + JSONObject.quote(result.text) + "," + items.toString() + ")"); return@addOnSuccessListener }
                tessRun.execute {
                    val he = hebrewWords(hebrewFrom)
                    for (i in 0 until he.length()) items.put(he.get(i))
                    runOnUiThread { js("onOcr(" + JSONObject.quote(result.text) + "," + items.toString() + ")") }
                }
            }
            .addOnFailureListener {
                js("onOcrError('read')")
            }
    }

    override fun onResume() {
        super.onResume()
        if (::pro.isInitialized) pro.refresh()
    }

    override fun onDestroy() {
        if (::pro.isInitialized) pro.end()
        super.onDestroy()
    }

    private fun js(code: String) = web.post { web.evaluateJavascript(code, null) }
    private val ads by lazy { Ads(this) { code -> js(code) } }
}
