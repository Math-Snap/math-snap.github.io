// English Snap for Android: the English Snap app (englishsnap/) in a phone app of its own.
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.englishsnap.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.englishsnap.app"
        minSdk = 24
        targetSdk = 36
        // raise both when Code Snap changes, so the app offers the update
        versionCode = 2
        versionName = "1.1"
    }

    // the app's screens are the files in englishsnap/, packed inside the app so it works offline
    sourceSets["main"].assets.srcDirs("../englishsnap")

    signingConfigs {
        create("stable") {
            storeFile = file("../app/mathsnap.keystore")
            storePassword = "mathsnap"
            keyAlias = "mathsnap"
            keyPassword = "mathsnap"
        }
        val uploadStore = System.getenv("UPLOAD_KEYSTORE_FILE")
        if (uploadStore != null && file(uploadStore).exists()) {
            create("play") {
                storeFile = file(uploadStore)
                storePassword = System.getenv("UPLOAD_KEY_PASSWORD")
                keyAlias = "upload"
                keyPassword = System.getenv("UPLOAD_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        debug { signingConfig = signingConfigs.getByName("stable") }
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("play") ?: signingConfigs.getByName("stable")
        }
    }
    lint { checkReleaseBuilds = false; abortOnError = false }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.webkit:webkit:1.12.1")
}
