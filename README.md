# JobFinder

A full-stack job search and application tracking project, built with Java, Spring Boot, PostgreSQL and React with TypeScript. The project is a web-based redesign of an earlier Java desktop application.

## Features

- Search Swedish job listings through the JobTech API.
- Filter results by location and experience; explore listings on a map.
- Save jobs and track application status.
- Save reusable search profiles.
- Download iCalendar reminders and optionally send reminders via SMTP.
- Register and sign in using a session-based account.

The interface is in Swedish. Demo mode uses ten fictional listings and does not require the external job search API.

## Architecture

```mermaid
flowchart LR
    UI[React + TypeScript] -->|REST / JSON| API[Spring Boot]
    API -->|Spring JDBC| DB[(PostgreSQL)]
    API --> JOB[JobTech API]
    API --> MAIL[SMTP - optional]
```

The backend is organized by feature: auth, jobs, profiles, reminders and shared error handling. The frontend separates pages, reusable components, API access, types and utility functions.

- **Backend:** Java 21+, Spring Boot, Spring Security, Spring JDBC, Maven
- **Frontend:** React, TypeScript (strict mode), Vite, Leaflet
- **Data:** PostgreSQL 17, Docker Compose, JSONB snapshots
- **Testing:** JUnit 5; wider automated test coverage is planned

## Run locally

Requirements: Java 21+, Maven, Node.js 20+ (24 recommended), npm and Docker with Compose.

From the repository root, start the database:

```powershell
docker compose up -d postgres
```

In a second terminal:

```powershell
cd backend
$env:JOBFINDER_DEMO_MODE = "true"
mvn spring-boot:run
```

In a third terminal:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:5173 and register an account.

Remove the demo-mode environment variable or set it to false to use live JobTech results. The backend listens on 127.0.0.1:8080, and PostgreSQL on 127.0.0.1:5433.

## Tests and builds

Backend (from backend/):

```powershell
mvn test
mvn package
```

Frontend (from frontend/):

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
```

## Repository layout

```text
backend/       Spring Boot application and JUnit tests
frontend/      React and TypeScript application
docs/          Architecture and roadmap
compose.yaml   Local PostgreSQL service
```

See [architecture notes](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md).

## Configuration and security

The default database credentials are disposable local-development defaults. Override DB_PASSWORD (in both the backend and Compose environment), DB_URL and DB_USER where needed. Never commit actual credentials. Optional SMTP configuration uses SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD and JOBFINDER_MAIL_TO; see application.properties.

This is a local development project, not a production-ready public service. A deployment needs HTTPS, secure cookies, rate limiting, database migrations, appropriate mail controls and additional security testing. Search filters apply to the currently loaded result page. External map tiles and live search require an internet connection.

## Data sources

Live listings: JobTech / Arbetsförmedlingen. Map data: OpenStreetMap contributors. The bundled demo listings are fictional, and external demo links are placeholders.
