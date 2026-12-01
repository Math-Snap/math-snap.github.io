package com.codesnap.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.provider.MediaStore
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.io.File

/**
 * Code Snap for Android. The whole app (editor, Java/C# engine, lessons) is packed inside, so it works
 * with no internet. It's served from a fixed https address inside the app, so saved code and progress stay.
 */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private var pickCallback: ValueCallback<Array<Uri>>? = null
    private var photoUri: Uri? = null
    private val home = "https://appassets.androidplatform.net/assets/index.html"
    private lateinit var updater: Updater

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val box = FrameLayout(this)
        box.setBackgroundColor(Color.parseColor("#0A0D14"))
        web = WebView(this)
        web.setBackgroundColor(Color.parseColor("#0A0D14"))
        box.addView(web, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        setContentView(box)
        // keep the page clear of the status bar, the navigation bar and the keyboard
        ViewCompat.setOnApplyWindowInsetsListener(box) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            WindowInsetsCompat.CONSUMED
        }

        val assets = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = true
            cacheMode = WebSettings.LOAD_DEFAULT
            textZoom = 100
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                assets.shouldInterceptRequest(request.url)
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                if (u.host == "appassets.androidplatform.net") return false
                // other websites open in the browser
                try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: ActivityNotFoundException) {}
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            // "Photo": take a picture or pick one, for reading code from a photo
            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                pickCallback?.onReceiveValue(null)
                pickCallback = callback
                val pick = Intent(Intent.ACTION_GET_CONTENT).apply { type = "image/*"; addCategory(Intent.CATEGORY_OPENABLE) }
                val extra = mutableListOf<Intent>()
                try {
                    val dir = File(cacheDir, "photos").apply { mkdirs() }
                    val f = File(dir, "code.jpg")
                    photoUri = FileProvider.getUriForFile(this@MainActivity, "$packageName.files", f)
                    val cam = Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    if (cam.resolveActivity(packageManager) != null) extra.add(cam)
                } catch (_: Exception) { photoUri = null }
                val chooser = Intent.createChooser(pick, null).putExtra(Intent.EXTRA_INITIAL_INTENTS, extra.toTypedArray())
                return try { startActivityForResult(chooser, PICK); true } catch (_: ActivityNotFoundException) { pickCallback = null; false }
            }
        }
        // the page can ask: which version am I, and is there an update (the "Me" screen)
        updater = Updater(this)
        web.addJavascriptInterface(object {
            @JavascriptInterface fun version(): String = updater.currentName()
            @JavascriptInterface fun checkUpdate() = runOnUiThread { updater.check(false) }
        }, "CodeSnapAndroid")
        if (savedInstanceState != null) web.restoreState(savedInstanceState) else web.loadUrl(home)
        if (savedInstanceState == null) web.postDelayed({ updater.check(true) }, 2500)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != PICK) return
        val cb = pickCallback ?: return
        pickCallback = null
        if (resultCode != RESULT_OK) { cb.onReceiveValue(null); return }
        val picked = data?.data
        val uri = picked ?: photoUri?.takeIf { u -> try { contentResolver.openInputStream(u)?.use { it.available() > 0 } == true } catch (_: Exception) { false } }
        cb.onReceiveValue(if (uri != null) arrayOf(uri) else null)
    }

    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); web.saveState(outState) }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        // the page decides first (close a lesson, go back to the editor); if it has nowhere to go, the app closes
        web.evaluateJavascript("window.CodeSnap && CodeSnap.back ? CodeSnap.back() : false") { r ->
            if (r != "true") { @Suppress("DEPRECATION") super.onBackPressed() }
        }
    }

    companion object { private const val PICK = 7 }
}
