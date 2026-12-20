import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// Fait tourner l'écoute de Jarvis (le même code que dans l'appli) sur ordinateur,
// avec les vrais modèles Vosk et des fichiers audio. Lancer avec :
// ./gradlew :voicetest:test -PvoskModels=<dossier des modèles> -PvoskAudio=<dossier audio>
plugins {
    id("org.jetbrains.kotlin.jvm")
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
    sourceSets["main"].kotlin.srcDir("../app/src/main/java/fr/jarvis/led/core")
}

dependencies {
    testImplementation("com.alphacephei:vosk:0.3.45")
    testImplementation("junit:junit:4.13.2")
}

tasks.test {
    val models = providers.gradleProperty("voskModels").orNull
    val audio = providers.gradleProperty("voskAudio").orNull
    systemProperty("models", models ?: "")
    systemProperty("audio", audio ?: "")
    onlyIf { models != null && audio != null }
    outputs.upToDateWhen { false }
    testLogging { showStandardStreams = true; events("passed", "failed") }
}
