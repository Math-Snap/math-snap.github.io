package com.mathsnap

import android.app.Activity
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.RequestConfiguration
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback

/**
 * "Pro with ads": a full-screen ad before a Pro tool opens. Only for people who chose that plan.
 * Many users are kids, so ads are never personalized and only "G" (general audiences) ads are allowed.
 */
class Ads(private val activity: Activity, private val js: (String) -> Unit) {
    companion object {
        // ⬇ Google's TEST ad unit. Replace with the real interstitial unit from AdMob before publishing
        // (and the app ID in AndroidManifest.xml).
        const val UNIT = "ca-app-pub-3940256099942544/1033173712"
    }

    private var ad: InterstitialAd? = null
    private var loading = false
    private var started = false

    fun start() {
        if (started) return
        started = true
        MobileAds.setRequestConfiguration(
            RequestConfiguration.Builder()
                .setTagForUnderAgeOfConsent(RequestConfiguration.TAG_FOR_UNDER_AGE_OF_CONSENT_TRUE)
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G)
                .build()
        )
        MobileAds.initialize(activity) { }
        load()
    }

    private fun load() {
        if (loading || ad != null) return
        loading = true
        InterstitialAd.load(activity, UNIT, AdRequest.Builder().build(), object : InterstitialAdLoadCallback() {
            override fun onAdLoaded(a: InterstitialAd) { ad = a; loading = false }
            override fun onAdFailedToLoad(e: LoadAdError) { ad = null; loading = false }
        })
    }

    /** Shows an ad if one is ready, then tells the page to go on (it always goes on, even with no ad). */
    fun show() {
        start()
        val a = ad
        if (a == null) { js("window.onAdDone && onAdDone(false)"); load(); return }
        ad = null
        a.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() { js("window.onAdDone && onAdDone(true)"); load() }
            override fun onAdFailedToShowFullScreenContent(e: AdError) { js("window.onAdDone && onAdDone(false)"); load() }
        }
        a.show(activity)
    }
}
