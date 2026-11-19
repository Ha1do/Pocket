pluginManagement {
    repositories {
        gradlePluginPortal()
        // The plugin portal no longer proxies Maven Central, so plugin
        // dependencies (e.g. jackson for node-gradle) must come from here
        mavenCentral()
    }
}

rootProject.name = "Pocket"
include("backend")
include("frontend")
include("shared")
include("desktop")
include("android")
