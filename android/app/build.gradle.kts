import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "fr.jarvis.led"
    compileSdk = 35

    defaultConfig {
        applicationId = "fr.jarvis.led"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0"
        // Téléphones récents (64 bits) et plus anciens (32 bits)
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
    }

    signingConfigs {
        // Clé de test incluse dans le dépôt (comme une clé « debug ») : elle permet d'installer
        // les mises à jour par-dessus l'ancienne version. Ce n'est pas un secret.
        create("jarvis") {
            storeFile = file("jarvis-debug.keystore")
            storePassword = "jarvis-led"
            keyAlias = "jarvis"
            keyPassword = "jarvis-led"
        }
    }

    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("jarvis") }
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("jarvis")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
        unitTests.isIncludeAndroidResources = true
    }
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

dependencies {
    // Reconnaissance vocale hors ligne (Vosk) et sa dépendance native
    implementation("net.java.dev.jna:jna:5.18.1@aar")
    implementation("com.alphacephei:vosk-android:0.3.75@aar")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.18.1")
}

tasks.withType<Test>().configureEach {
    // Capture d'écran de l'appli pendant le test de l'écran (facultatif)
    providers.gradleProperty("shot").orNull?.let { systemProperty("shot", it) }
    providers.gradleProperty("catalog").orNull?.let { systemProperty("catalog", it) }
}
