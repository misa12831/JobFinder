# Architecture

## Backend

The application exposes a JSON REST API. Spring Security handles authentication, sessions and CSRF protection. Controllers obtain the authenticated identity from the session; saved jobs and profiles are scoped to that user.

| Package | Responsibility |
| --- | --- |
| auth | Registration, login and access control |
| jobs | JobTech searches, saved listings and application status |
| profiles | Saved search profiles |
| reminders | iCalendar generation and optional SMTP |
| common | Shared API error handling |

The jobs feature has a service and a repository; some smaller features still access JDBC directly. The project uses package-by-feature and will evolve with automated tests.

## Frontend

React components are written in TypeScript with strict type checking. Pages coordinate state and API calls. Leaflet renders job locations; shared types describe API responses; display helpers handle optional listing fields.

## Persistence

PostgreSQL stores users, saved jobs and search profiles. Passwords are BCrypt hashes. Saved jobs use a composite key (user ID, external job ID), a status constraint and a JSONB snapshot. Foreign keys maintain referential integrity.

## Save a listing

1. The dashboard sends a POST request to /api/saved with CSRF protection.
2. Spring Security authenticates the session.
3. JobController delegates persistence to JobRepository.
4. JDBC executes a parameterized SQL statement.
5. The frontend refreshes the saved list.

## Limitations

This is a local development application. A wider automated test suite, stronger production security controls and database migrations are planned.
