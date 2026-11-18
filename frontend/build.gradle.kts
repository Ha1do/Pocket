plugins {
    id("com.github.node-gradle.node") version "7.1.0"
}

// Node is downloaded into the project, so no global install is needed:
//   ./gradlew :frontend:npm_run_dev     - dev server on http://localhost:5173
//   ./gradlew :frontend:npm_run_build   - production build into frontend/dist
node {
    download = true
    version = "24.11.0"
}

tasks.named("npm_run_build") {
    dependsOn(tasks.npmInstall)
    inputs.dir("src")
    inputs.files("package.json", "package-lock.json", "index.html", "vite.config.ts", "tsconfig.json")
    outputs.dir("dist")
}
