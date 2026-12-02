pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        maven { url = uri("https://jitpack.io") }   // Tesseract (Hebrew text on the phone)
    }
}
rootProject.name = "MathSnap"
include(":app")
include(":codeapp")   // Code Snap (computer science), its own app
include(":engapp")    // English Snap, its own app
