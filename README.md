# Pocket

[![CI](https://github.com/Ha1do/Pocket/actions/workflows/ci.yml/badge.svg)](https://github.com/Ha1do/Pocket/actions/workflows/ci.yml)

A personal planner that combines the things I kept juggling in different apps:

- **Tasks.** Plan tasks on a day's timeline or keep them in a priority-sorted backlog, with deadlines and locations.
- **Weekly schedule.** University classes, work shifts and workouts with times, duration and place. They appear on every day's timeline automatically.
- **Study.** Subjects with their lectures and exercises, tests and assignments with deadlines (a test written at a class is due at that class), points towards the zápočet and the exam, and absences against the allowed limit. An overview of the next two weeks shows every deadline, so time can be set aside early.
- **Inventory.** What I bought, where it's stored, whether it's mine or shared with roommates, and when it expires.

## Stack

| Layer    | Tech |
|----------|------|
| Backend  | Java 21, Spring Boot 4, Spring Data JPA, Bean Validation, Flyway, PostgreSQL |
| Frontend | React 19, TypeScript, Vite, TanStack Query, React Router, CSS Modules |
| Ops      | Docker multi-stage build, docker-compose, Spring Actuator health check |

The API returns errors as RFC 9457 `problem+json`, with per-field messages that the UI shows next to the inputs.
The UI is available in English and Russian. You can switch languages in the navbar. Dictionaries are typed (`frontend/src/i18n`), so a missing translation is a compile error.
The UI is built from small reusable components in `frontend/src/components/ui` (Button, Field, Modal, Segmented, Badge, Toast…).

## Project layout

```
backend/    Spring Boot API   (task/, schedule/, inventory/, common/)
frontend/   React app         (api/, components/, features/, lib/)
```

## Running locally

Requirements: JDK 21+ and a PostgreSQL database. **Node does not need to be installed**: Gradle downloads it into `frontend/.gradle`.

1. Create `backend/src/main/resources/application-local.properties` (it is git-ignored):
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/pocket_db
   spring.datasource.username=postgres
   spring.datasource.password=your_password
   ```
   Flyway creates the `pocket` schema and its tables on first start.
2. Start the API: `./gradlew :backend:bootRun` (runs on http://localhost:8080)
3. Start the UI: `./gradlew :frontend:npm_run_dev` (runs on http://localhost:5173, and proxies `/api` to the backend)

### Single jar

```
./gradlew :backend:bootJar -PwithFrontend
java -jar backend/build/libs/backend-0.1.0.jar
```

### Docker

```
docker compose up --build      # http://localhost:8080
```

## API

| Method | Path | |
|---|---|---|
| GET/POST | `/api/tasks` | list / create |
| GET/PUT/DELETE | `/api/tasks/{id}` | |
| PATCH | `/api/tasks/{id}/status` | `{ "status": "DONE" }` |
| GET/POST | `/api/schedule` | weekly recurring entries |
| PUT/DELETE | `/api/schedule/{id}` | |
| GET | `/api/schedule/cancellations` | cancelled occurrences ("no class this day") |
| PUT/DELETE | `/api/schedule/{id}/cancellations/{date}` | cancel / restore one occurrence; cancelling all of a subject's classes that day removes its absence |
| GET/PUT | `/api/semester` | `{ "startDate": "2026-09-21", "weeks": 13 }`; classes of subjects run inside it (204 until set) |
| GET/POST | `/api/inventory` | `?includeConsumed=true` to see used-up items |
| PUT/DELETE | `/api/inventory/{id}` | |
| POST | `/api/inventory/{id}/consume` · `/restore` | mark used up / undo |
| GET/POST | `/api/subjects` | subjects with grading (credit + exam split, or classified) and absence limit |
| PUT/DELETE | `/api/subjects/{id}` | deleting removes its assessments and absences, keeps its classes |
| GET/POST | `/api/assessments` | tests, assignments, projects, exams with deadlines and points |
| PUT/DELETE | `/api/assessments/{id}` | |
| PATCH | `/api/assessments/{id}/completed` | `{ "completed": true }` |
| GET/POST | `/api/absences` | one per subject and day; POST is idempotent |
| DELETE | `/api/absences/{id}` | |

## Known issues

- `npm audit` reports 4 high-severity issues: a ReDoS in `picomatch`, pulled in by Vite. It only affects the dev server, not the production build, and no patched version exists yet. I'll update Vite once a fix is released.
