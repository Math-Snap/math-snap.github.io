package com.mathsnap

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions

/**
 * Two Firebase projects:
 *  - "main": the app's database and accounts from now on (google-services.json, project math-snap-49bf0).
 *  - [DEFAULT]: the old project (math-snap-529bc), kept only to bring people's saved problems over.
 *    It stays the default app on purpose: that's where the phone already keeps the old sign-in and saved problems.
 */
object Firebases {
    private val LEGACY = FirebaseOptions.Builder()
        .setApiKey("AIzaSyAb526ddpk8T8R66COOSfpVuIa_zYrtplI")
        .setApplicationId("1:852289270633:android:f609a3a48822fb02b043f8")
        .setProjectId("math-snap-529bc")
        .setStorageBucket("math-snap-529bc.firebasestorage.app")
        .setGcmSenderId("852289270633")
        .build()

    fun legacy(ctx: Context): FirebaseApp {
        FirebaseApp.getApps(ctx).firstOrNull { it.name == FirebaseApp.DEFAULT_APP_NAME }?.let { return it }
        return FirebaseApp.initializeApp(ctx, LEGACY)
    }

    fun main(ctx: Context): FirebaseApp {
        legacy(ctx)
        FirebaseApp.getApps(ctx).firstOrNull { it.name == "main" }?.let { return it }
        return FirebaseApp.initializeApp(ctx, FirebaseOptions.fromResource(ctx)!!, "main")
    }
}
