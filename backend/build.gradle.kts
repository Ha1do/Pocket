plugins {
    java
    id("org.springframework.boot") version "4.1.0"
    id("io.spring.dependency-management") version "1.1.7"
}

group = "com.pocket"
version = "0.1.0"

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.flywaydb:flyway-database-postgresql")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<JavaCompile> {
    // Build with any JDK >= 21, target the 21 LTS runtime (see Dockerfile)
    options.release = 21
    options.compilerArgs.add("-parameters")
}

tasks.test {
    useJUnitPlatform()
}

// The production jar bundles the compiled React app as static resources,
// so one `java -jar` serves both the API and the UI.
tasks.bootJar {
    if (project.hasProperty("withFrontend")) {
        dependsOn(":frontend:npm_run_build")
        from(project(":frontend").layout.projectDirectory.dir("dist")) {
            into("BOOT-INF/classes/static")
        }
    }
}
